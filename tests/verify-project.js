#!/usr/bin/env node
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const assert = require("node:assert/strict");
const postcss = require("postcss");
const { spawnSync } = require("node:child_process");

const root = path.resolve(__dirname, "..");
const read = p => fs.readFileSync(path.join(root, p), "utf8");
let passed = 0;
function check(name, fn) {
  try { fn(); passed++; console.log(`PASS ${name}`); }
  catch (error) { console.error(`FAIL ${name}: ${error.message}`); process.exitCode = 1; }
}
function parseArray(source, name) {
  const re = new RegExp(`const ${name}\\s*=\\s*(\\[[\\s\\S]*?\\]);`);
  const match = source.match(re); assert.ok(match, `array ${name} not found`); return JSON.parse(match[1]);
}

const html = read("index.html"), configSource = read("js/config.js"), core = read("js/core.js"), systems = read("js/systems.js"), room = read("js/room-enhancements.js"), prefs = read("js/preferences.js");
const scriptFiles = ["js/config.js", "js/audio.js", "js/core.js", "js/systems.js", "js/room-enhancements.js", "js/preferences.js"];
const cssFiles = ["style.css", "menu.css", "biomes.css", "animations.css", "theme-cute.css", "theme-dark.css", "theme-v14.5.css", "layout-v14.5.css"];

check("Sintaxe JavaScript dos seis módulos", () => { for (const file of scriptFiles) new vm.Script(read(file), { filename: file }); });
check("Parsing das folhas CSS", () => { for (const file of cssFiles) postcss.parse(read(file), { from: file }); });
check("HTML sem IDs duplicados", () => { const ids=[...html.matchAll(/\bid=["']([^"']+)["']/g)].map(m=>m[1]);assert.ok(ids.length>=75);assert.equal(new Set(ids).size,ids.length); });
check("Todas as referências locais do HTML existem", () => {
  const refs=[...html.matchAll(/\b(?:src|href)=["']([^"']+)["']/g)].map(m=>m[1]);
  for(const ref of refs){if(/^(?:https?:|data:|#|mailto:|javascript:)/i.test(ref))continue;const clean=decodeURIComponent(ref.split(/[?#]/,1)[0]);assert.ok(fs.existsSync(path.join(root,clean)),`missing ${ref}`);}
});
check("Versão 14.5 e cache uniforme", () => {
  const ctx={window:{}};vm.runInNewContext(configSource,ctx);assert.equal(ctx.window.GAG_CONFIG.VERSION,14.5);assert.equal(ctx.window.GAG_CONFIG.SAVE_KEY,"gag-save");assert.equal(ctx.window.GAG_CONFIG.PREFS_KEY,"gag-prefs-v14.5");
  assert.match(html,/Grow a Garden 2D — v14\.5/);for(const f of cssFiles)assert.ok(html.includes(`${f}?v=14.5`),`missing cache tag ${f}`);for(const f of scriptFiles)assert.ok(html.includes(`${f}?v=14.5`),`missing script cache tag ${f}`);
});

const raw=parseArray(core,"RAW"),endFruits=parseArray(core,"END_FRUITS"),ascended=parseArray(core,"ASCENDED_FRUITS");
const cropIds=[...raw.map(x=>x[0]),...endFruits.map(x=>x[0]),...ascended.map(x=>x[0])],fruitDir=path.join(root,"assets/fruits"),svgFiles=fs.readdirSync(fruitDir).filter(f=>f.toLowerCase().endsWith(".svg"));
check("Catálogo de frutas: 105 IDs únicos e 105 SVGs",()=>{assert.equal(cropIds.length,105);assert.equal(new Set(cropIds).size,105);assert.equal(svgFiles.length,105);const art=new Set(svgFiles.map(f=>f.replace(/\.svg$/i,"")));for(const id of cropIds)assert.ok(art.has(id),`missing art ${id}`);});
check("105 SVGs válidos e áudio de fundo íntegro",()=>{const py=spawnSync("python3",["-c",`import pathlib,xml.etree.ElementTree as ET,sys\np=pathlib.Path(sys.argv[1])\nfor f in p.glob('*.svg'): ET.parse(f)\nprint(len(list(p.glob('*.svg'))))`,fruitDir],{encoding:"utf8"});assert.equal(py.status,0,py.stderr);assert.equal(Number(py.stdout.trim()),105);const audio=spawnSync("file",[path.join(root,"assets/audio/relaxed-scene.mp3")],{encoding:"utf8"});assert.equal(audio.status,0);assert.match(audio.stdout,/MPEG|Audio/i);});

check("Save estável: migra versões antigas sem limpar progresso",()=>{
  assert.match(core,/const candidates=\[KEY,"gag-save-v14\.4","gag-save-v14\.3","gag-save-v14\.2","gag-save-v14\.1","gag-save-v14\.0"/);
  assert.match(core,/if\(key!==KEY\)\{try\{localStorage\.setItem\(KEY,JSON\.stringify\(raw\)\)/);
  assert.match(core,/localStorage\.setItem\(KEY,JSON\.stringify\(snapshot\)\)/);
  assert.doesNotMatch(core,/localStorage\.clear\(/);
});
check("Novo jogo exige confirmação e Cancelar preserva o save",()=>{
  assert.match(html,/id="newGameBtn"/);assert.match(html,/id="newSaveConfirm"/);assert.match(html,/Tem certeza de que deseja excluir este save/);assert.match(html,/id="cancelNewSave"/);assert.match(html,/id="confirmNewSave"/);
  assert.match(core,/newGameBtn[\s\S]*?openNewSaveConfirm/);assert.match(core,/confirmNewSave[\s\S]*?keysToClear/);assert.match(core,/if\(role!=="solo"\).*Saia da fazenda compartilhada/);
  assert.doesNotMatch(prefs,/gag-spotify-embed-v1.*removeItem/);
});
check("Expansão gradual começa em 3×3 e sobe a cada 5 níveis",()=>{
  const ctx={window:{}};vm.runInNewContext(configSource,ctx);const cfg=ctx.window.GAG_CONFIG;
  assert.deepEqual(Array.from(cfg.FARM_STAGES,(r)=>Array.from(r).slice(0,3)),[[3,3,1],[4,4,5],[5,5,10],[6,6,15],[7,7,20],[8,8,25],[9,9,30],[10,10,35],[11,11,40],[12,12,45],[13,13,50],[14,14,55]]);
  assert.equal(cfg.MAX_FARM,14);assert.match(core,/const nx = S\.size\+1, d = DIMS\[nx\]/);
  assert.match(core,/S\.size=Math\.max\(Number\(S\.size\)\|\|0,fitting\)/);
});
check("A página fica fixa; rolagem só ocorre dentro dos painéis e da fazenda",()=>{
  const css=read("layout-v14.5.css");assert.match(css,/html,body\{[^}]*overflow:hidden!important/s);assert.match(css,/\.farm-viewport\{[^}]*overflow:auto/s);assert.match(css,/\.card>\.tab\{[^}]*overflow-y:auto/s);assert.match(css,/\.menu-drawer \.tabs\{[^}]*overflow-y:auto/s);assert.match(css,/@media\(max-width:900px\)/);assert.match(css,/@media\(max-width:520px\)/);assert.match(css,/@media\(max-height:500px\)/);
});
check("Farm usa largura e altura, zoom e modo mover/plantar no toque",()=>{
  assert.match(core,/Math\.min\(availableW-12,availableH-12,920\)/);assert.match(core,/farmZoomOut/);assert.match(html,/id="farmZoomIn"/);assert.match(html,/id="farmPanToggle"/);assert.match(core,/classList\.contains\("pan-mode"\)/);assert.match(core,/pointermove/);assert.match(core,/clickTile\(index\)/);
  assert.match(read("layout-v14.5.css"),/\.farm-viewport\.pan-mode #gameArea/);
});
check("Cada canteiro mostra o tempo restante",()=>{assert.match(core,/tm\.className="tile-time"/);assert.match(core,/updateFarmProgressBars/);assert.match(core,/if\(\+\+tickN%3===0\)\{updateFarmProgressBars\(\);broadcastFarm\(\);\}/);});
check("Aviso de plantas prontas após ausência",()=>{assert.match(core,/lastSeenAt/);assert.match(core,/12\*60\*60\*1000/);assert.match(core,/offlineReadyCount/);assert.match(core,/Enquanto você estava fora/);});
check("XP base usa tempo de espera, sem saltos acima de 3× a cenoura",()=>{assert.match(core,/c\.xpPlant=i===0\?1:i===1\?2/);assert.match(core,/const total=i===0\?4:i===1\?7:Math\.min\(3000,Math\.round\(seconds\*2\)\)/);assert.match(core,/seconds\*1000/);});
check("Sementes são exibidas em pacotinhos e frutas usam SVGs individuais",()=>{assert.match(core,/function seedIcon\(c,size=30\)/);assert.match(core,/class="seed-pack"/);assert.match(core,/assets\/fruits\//);});
check("Encomendas pagam mais que venda individual e aceitam mutações",()=>{assert.match(core,/Math\.ceil\(plan\.directValue\*1\.25\)/);assert.match(core,/const payout=orderPayout\(o\),xp=orderXp\(o\)/);assert.match(core,/plan\.picks/);assert.match(core,/unitValue\(/);});
check("Encomendas progressivamente mais difíceis e compra só itens faltantes",()=>{assert.match(core,/const buy=Math\.max\(0,q-available\)/);assert.match(core,/const ramp=1\+Math\.min\(8/);assert.match(core,/1\+S\.level\/12/);});
check("Missões: dez diárias e setenta semanais, progressão semanal mais exigente",()=>{const daily=systems.match(/const DAILY_MISSION_TEMPLATES=\[([\s\S]*?)\];/);assert.ok(daily);assert.equal([...daily[1].matchAll(/\{id:/g)].length,10);assert.match(systems,/targets:\[250,400,600,850,1100,1400,1750,2100,2500,3000\]/);assert.match(systems,/weeklyMissions\.length/);assert.match(systems,/70 desafios bem mais difíceis/);});
check("Ovo Legends custa 30 milhões e só entrega Cachorro Orelha",()=>{assert.match(systems,/legends:\{cost:30000000,level:56,rebirth:9\}/);assert.match(systems,/const ORELHA_CHANCE=\[\.001,\.005,\.01,\.015,\.02,\.025,\.03,\.035,\.04,\.045,\.05,\.055\]/);assert.match(systems,/const rar=tier==="legends"\?"legends"/);assert.match(systems,/EGG_ODDS\.legends=\[\["legends",1\]\]/);assert.doesNotMatch(systems,/cost:187500000/);});
check("O Cachorro Orelha é categoria Legends e usa habilidades integradas",()=>{assert.match(systems,/PET_CATALOG_TIERS=\[\.\.\.PET_TIERS,"legends"\]/);assert.match(systems,/PETS\.push\(\{id:"orelha"/);assert.match(systems,/p\.kind==="orelha"/);assert.match(systems,/\["harvest","seed","burst","xp","extra","mutation"\]/);});
check("Painel de probabilidades mantém estado ao atualizar",()=>{assert.match(systems,/previouslyOpen=new Set/);assert.match(systems,/dataset\.eggKey/);assert.match(systems,/detailsOpen=previouslyOpen\.has\(t\)/);});
check("Tutorial obrigatório usa 3 segundos e não tem pular",()=>{assert.match(systems,/const TUTORIAL_STEP_MS=3000/);assert.match(systems,/aguarde 3 segundos/);assert.match(systems,/if\(!tutorialReady\)\{toast/);assert.doesNotMatch(html,/tutorialSkip|tutorialClose|Pular tutorial|Fechar tutorial/);});
check("Spotify aceita somente link de música ou playlist e usa embed oficial",()=>{assert.match(prefs,/const match = url\.pathname\.match\(.*\(track\|playlist\)/);assert.match(prefs,/encrypted-media/);assert.match(prefs,/https:\/\/open\.spotify\.com\/embed/);assert.match(prefs,/parseSpotifyLink/);assert.match(html,/somente o link de uma música ou de uma playlist/);});
check("Modo escuro define contraste para texto, cards, inputs, pets, missões e ovos",()=>{const dark=read("theme-dark.css");for(const selector of ["body.dark-mode{","body.dark-mode .card h3","body.dark-mode .item","body.dark-mode input","body.dark-mode .mission-row","body.dark-mode .egg-odds-list","body.dark-mode .pet-egg-legends","body.dark-mode .tx-request-card"])assert.ok(dark.includes(selector),`missing ${selector}`);assert.match(dark,/color:#e8efe9!important/);});
check("Cabeçalho mantém título preto em todos os biomas e temas",()=>{assert.match(read("layout-v14.5.css"),/header h1\{color:#111!important/);assert.match(read("theme-dark.css"),/header h1\{[^}]*color:#111!important/s);});
check("Compra e venda de clientes exigem aprovação do host",()=>{assert.match(room,/transactionRequest/);assert.match(room,/actions\.txAccept/);assert.match(room,/actions\.txReject/);assert.match(room,/actions\.txIgnore/);assert.match(room,/txIgnoreUntil\.set\(request\.from,Date\.now\(\)\+180000\)/);assert.match(room,/txSeenRequests/);assert.match(room,/txQueue\.values\(\)/);});
check("Ignorar pedido é individual por peer e dura 3 minutos",()=>{assert.match(room,/txIgnoreUntil\.get\(from\)/);assert.match(room,/txIgnoreUntil\.set\(request\.from,Date\.now\(\)\+180000\)/);assert.match(room,/3 minutos\. Outros jogadores não foram afetados/);});
check("A validação rejeita quantidades inválidas e revalida moedas/itens",()=>{assert.match(room,/Number\.isSafeInteger\(qty\)/);assert.match(room,/S\.coins<total/);assert.match(room,/available<qty/);assert.match(room,/txMoney\(unitValue\(item\.key\)\)/);});
check("Encomendas não entram no sistema de aprovação",()=>{assert.match(room,/message\?\.action === "transactionRequest"/);assert.match(room,/const before=Number\(S\.coins\)\|\|0, info=purchaseInfo/);assert.doesNotMatch(room,/action === "orderApproval"/);});
check("Expulsão informa participante e fecha conexão",()=>{assert.match(room,/roomKicked/);assert.match(room,/connection\?\.close\(\)/);assert.match(room,/setTimeout\(/);assert.match(room,/delete players\[id\]/);});
check("Fazenda compartilhada e colheita total para todos continuam",()=>{assert.match(room,/actions\.harvestAll/);assert.match(room,/roomRequest\("harvestAll"/);assert.match(core,/const ROOM_SHARED_KEYS = \[/);assert.match(core,/function loadFarm\(/);});
check("Fusão, rankings e trocas continuam removidos",()=>{assert.doesNotMatch(html,/data-tab="lab"|id="tab-lab"/);assert.doesNotMatch([html,...scriptFiles.map(read),...cssFiles.map(read)].join("\n"),/supabase|rankings?|\btrade\b/i);});
check("Pontos críticos não atualizam a página inteira nem deixam rolagem global",()=>{assert.match(core,/renderFarm\(\);/);assert.match(core,/updateFarmProgressBars\(\)/);assert.match(read("layout-v14.5.css"),/overflow:hidden!important/);assert.doesNotMatch(core,/location\.reload\(\).*save\(\)/);});

if(!process.exitCode)console.log(`\n${passed} verificações estáticas/estruturais passaram.`);
