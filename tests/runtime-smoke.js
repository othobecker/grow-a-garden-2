#!/usr/bin/env node
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const assert = require("node:assert/strict");

const root = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
class ClassList {
  constructor(){ this.values = new Set(); }
  add(...xs){ xs.forEach(x=>this.values.add(x)); }
  remove(...xs){ xs.forEach(x=>this.values.delete(x)); }
  contains(x){ return this.values.has(x); }
  toggle(x, force){ const on = force === undefined ? !this.values.has(x) : !!force; on ? this.add(x) : this.remove(x); return on; }
}
class MockStyle { setProperty(k,v){this[k]=v;} removeProperty(k){delete this[k];} }
class MockElement {
  constructor(id="") { this.id=id; this.classList=new ClassList(); this.style=new MockStyle(); this.dataset={}; this.children=[]; this.attributes={}; this.value=""; this.checked=false; this.disabled=false; this.open=false; this.textContent=""; this.innerHTML=""; this.files=[]; this.scrollTop=0; this.clientWidth=900; this.clientHeight=640; this.parentElement=null; this.events={}; this.tagName="DIV"; }
  addEventListener(n,fn){ this.events[n]=fn; }
  removeEventListener(n){ delete this.events[n]; }
  appendChild(x){ this.children.push(x); x.parentElement=this; return x; }
  removeChild(x){ this.children=this.children.filter(y=>y!==x); return x; }
  replaceWith(x){ if(this.parentElement){const a=this.parentElement.children;const i=a.indexOf(this);if(i>=0)a[i]=x;} }
  setAttribute(k,v){this.attributes[k]=String(v);}
  getAttribute(k){return this.attributes[k]??null;}
  querySelectorAll(){return [];}
  querySelector(){return null;}
  closest(){return null;}
  getBoundingClientRect(){return {left:0,top:0,width:500,height:500,right:500,bottom:500};}
  insertAdjacentHTML(_where,html){this.innerHTML+=html;}
  click(){this.events.click?.({target:this,currentTarget:this,preventDefault(){}});}
  focus(){}
  remove(){ if(this.parentElement)this.parentElement.removeChild(this); }
  getContext(){return null;}
}
const elements = new Map();
const get = id => { if(!elements.has(id)) elements.set(id,new MockElement(id)); return elements.get(id); };
for (const m of html.matchAll(/\bid=["']([^"']+)["']/g)) get(m[1]);
const document = {
  hidden:false, body:get("body"), documentElement:get("html"), fullscreenElement:null,
  getElementById:get,
  querySelectorAll:()=>[],
  createElement:t=>{const e=new MockElement(t);e.tagName=String(t).toUpperCase();return e;},
  createTextNode:t=>({textContent:String(t)}),
  addEventListener(){}, removeEventListener(){}, dispatchEvent(){},
};
const storage = new Map();
const localStorage = {getItem:k=>storage.has(k)?storage.get(k):null,setItem:(k,v)=>storage.set(k,String(v)),removeItem:k=>storage.delete(k)};
let randomCursor = .137;
const timerQueue = [];
const math = Object.create(Math); math.random = () => { randomCursor = (randomCursor + .371) % 1; return randomCursor; };
const window = {addEventListener(){},removeEventListener(){},document,localStorage,navigator:{userAgent:"mock-runtime"}};
const context = {
  console, document, window, localStorage,
  location:{href:"file:///index.html",reload(){}}, navigator:window.navigator,
  confirm:()=>false, alert(){}, prompt:()=>null,
  addEventListener(){}, removeEventListener(){},
  setTimeout:(fn)=>{timerQueue.push(fn);return timerQueue.length;}, clearTimeout(){}, setInterval:()=>1, clearInterval(){},
  requestAnimationFrame:()=>1, cancelAnimationFrame(){},
  Blob, URL, FileReader:class { readAsText(){} },
  Math:math, Date, JSON, Map, Set, WeakMap, Promise,
  performance:{now:()=>0}, Audio:class{play(){return Promise.resolve();}pause(){}},
  Peer:undefined,
};
window.window=window; context.globalThis=context; vm.createContext(context);
function run(file){ vm.runInContext(fs.readFileSync(path.join(root,file),"utf8"),context,{filename:file,timeout:5000}); }
function runScoped(file, exposure){
  let source=fs.readFileSync(path.join(root,file),"utf8");
  const close=source.lastIndexOf("})();");
  if(close<0)throw new Error(`Não encontrei fechamento de módulo em ${file}`);
  source=source.slice(0,close)+`\n${exposure}\n`+source.slice(close);
  vm.runInContext(source,context,{filename:file,timeout:5000});
}
const results=[];
function test(name,fn){try{fn();results.push(`PASS ${name}`);}catch(e){results.push(`FAIL ${name}: ${e.stack||e.message}`);}}

run("js/config.js");run("js/audio.js");run("js/core.js");
runScoped("js/systems.js",'window.__testPets={ORELHA_CHANCE,EGG_INFO,EGG_ODDS,EGG_TIERS,PETS,PET_CATALOG_TIERS,hatchEgg};');
runScoped("js/room-enhancements.js",'window.__testTx={txQueue,txIgnoreUntil,txLastRequestAt,txSeenRequests};');
run("js/preferences.js");

test("Inicialização do jogo no DOM simulado",()=>{
  assert.equal(vm.runInContext("VER",context),14.5);
  assert.ok(vm.runInContext("S && F && Array.isArray(F.t)",context));
  assert.ok(vm.runInContext("typeof actions.tab === 'function'",context));
  assert.ok(vm.runInContext("typeof clickTile === 'function'",context));
});

test("Renderização das abas principais e sistemas adicionais",()=>{
  for (const tab of ["shop","bag","orders","market","book","pets","skills","rebirth","biomes","workshop","missions"]) {
    vm.runInContext(`actions.tab({tab:${JSON.stringify(tab)}})`,context);
    const node=get(tab==="cfg"?"stats":`tab-${tab}`);
    assert.ok(node.innerHTML.length>0,`tab ${tab} produced no markup`);
  }
  assert.match(html,/id="tab-mp"[\s\S]*?Multiplayer cooperativo/);
  assert.match(html,/id="tab-cfg"[\s\S]*?Exportar progresso/);
});

test("Bloqueio de sementes acima do nível/rebirth",()=>{
  const allowed=vm.runInContext('cropUnlocked(CROPS.carrot)',context);
  const blocked=vm.runInContext('cropUnlocked(CROPS.aurora_melon)',context);
  assert.equal(allowed,true);
  assert.equal(blocked,false);
});

test("Plantio manual consome semente e cria a planta",()=>{
  vm.runInContext(`S.sfx=0; S.reduce=1; S.level=1; S.rebirths=0; S.activeBiome="garden"; S.unlockedBiomes=["garden"]; S.seeds={carrot:1}; sel="carrot"; F=ownFarm; role="solo"; clickTile(0);`,context);
  assert.equal(vm.runInContext('S.seeds.carrot||0',context),0);
  assert.equal(vm.runInContext('F.t[0].crop==="carrot"',context),true);
  assert.equal(vm.runInContext('S.stats.planted',context)>=1,true);
});

test("Colheita manual adiciona fruta ao inventário",()=>{
  vm.runInContext(`F.t[0].stage=3; F.t[0].prog=F.t[0].grow; F.t[0].rdy=Date.now()-10000; clickTile(0);`,context);
  assert.equal(vm.runInContext('S.stats.harvested>0',context),true);
  assert.equal(vm.runInContext('Object.keys(S.items).some(k=>k.startsWith("carrot|"))',context),true);
});

test("Encomenda calcula prêmio acima da venda direta",()=>{
  vm.runInContext(`S.items={"carrot|normal|1.00":1}; S.seeds={};`,context);
  const values=vm.runInContext(`(()=>{const o={id:"test",need:{carrot:1},coins:0};return {direct:orderPlan(o).directValue,payout:orderPayout(o)}})()`,context);
  assert.ok(values.payout>=Math.ceil(values.direct*1.25));
});

test("Entrega paga o mesmo valor apresentado na encomenda",()=>{
  vm.runInContext(`S.coins=100;S.items={"carrot|normal|1.00":1};S.orders=[{id:"pay-test",need:{carrot:1},coins:0,xp:5}];S.upgrades.orders=0;S.skills.merchant=2;S.skills.logistics=1;`,context);
  const before=vm.runInContext("S.coins",context);
  const shown=vm.runInContext("orderPayout(S.orders[0])",context);
  vm.runInContext("deliver(\"pay-test\")",context);
  const after=vm.runInContext("S.coins",context);
  assert.equal(after-before,shown);
  assert.equal(vm.runInContext("S.stats.orders",context)>=1,true);
});

test("Preços de venda sobem por raridade e cada unidade é inteira",()=>{
  const result=vm.runInContext(`(()=>{
    S.bonus=2; S.skills.tycoon=1; S.skills.harvester=1; S.upgrades.market=2;
    const rarities=["common","uncommon","rare","epic","legendary","mythic","celestial","divine","supreme","secret"];
    return {margins:rarities.map(r=>SELL_MARGIN[r]), common:cropSellPrice(100,"common"),secret:cropSellPrice(100,"secret"),unit:unitValue("carrot|normal|1.00"),money:money(1234.7)};
  })()`,context);
  assert.deepEqual(Array.from(result.margins),[1.5,1.6,1.7,1.8,1.9,2,2.1,2.2,2.3,2.5]);
  assert.equal(result.common,150);
  assert.equal(result.secret,250);
  assert.equal(Number.isInteger(result.unit),true);
  assert.equal(result.money,"1.235");
});

test("XP exige mais trabalho e sementes tiveram aumento de preço",()=>{
  const values=vm.runInContext(`({xp1:xpNeed(1),xp5:xpNeed(5),xp10:xpNeed(10),carrot:CROPS.carrot.seed,carrotBase:CROPS.carrot.baseSeed,level10:CROPS.aurora_melon.seed})`,context);
  assert.equal(values.xp1,80);
  assert.ok(values.xp5>48*Math.pow(5,1.85));
  assert.ok(values.xp10>48*Math.pow(10,1.85));
  assert.equal(values.carrot,Math.ceil(values.carrotBase*1.30));
  assert.ok(values.level10>0);
});

test("Todas as culturas compráveis têm venda inteira e respeitam o multiplicador",()=>{
  const result=vm.runInContext(`(()=>{
    S.bonus=8; S.skills.tycoon=10; S.skills.harvester=10; S.upgrades.market=10; S.rebirths=10; S.activeBiome="desert";
    const crops=Object.values(CROPS).filter(c=>c.seed>0);
    const badCrops=crops.filter(c=>!Number.isInteger(c.seed)||!Number.isInteger(c.sell)||c.sell<Math.ceil(c.seed*SELL_MARGIN[c.r])||c.sell!==cropSellPrice(c.seed,c.r));
    const unitValues=crops.flatMap(c=>Object.keys(MUT).map(m=>unitValue(c.id+"|"+m+"|1.00")));
    const goodsValues=["sauce","jam","chocolate","coffeeDrink"].flatMap(c=>Object.keys(MUT).map(m=>unitValue(c+"|"+m+"|1.00")));
    return {count:crops.length,badCrops:badCrops.map(c=>c.id),badUnits:[...unitValues,...goodsValues].filter(v=>!Number.isInteger(v)).length};
  })()`,context);
  assert.ok(result.count>=90,"expected broad crop catalog, got "+result.count);
  assert.deepEqual(Array.from(result.badCrops),[]);
  assert.equal(result.badUnits,0);
});

test("Saldo de sala é normalizado para moeda inteira",()=>{
  vm.runInContext('applySharedSnapshot({coins: 987.89, level: 1})',context);
  assert.equal(vm.runInContext('S.coins',context),987);
  assert.equal(vm.runInContext('Number.isInteger(S.coins)',context),true);
});

test("Compra de faltantes desconta sementes, crescimento, frutos prontos e estoque",()=>{
  vm.runInContext(`S.level=1;S.rebirths=0;S.activeBiome="garden";S.unlockedBiomes=["garden"];S.coins=100000;S.seeds={carrot:1};S.items={"carrot|normal|1.00":1};F.t[1]={crop:"carrot",stage:1,prog:100,grow:1000};F.t[2]={crop:"carrot",stage:3,prog:1000,grow:1000,rdy:Date.now()};`,context);
  const plan=vm.runInContext('orderSeedPlan({need:{carrot:6}})',context);
  assert.equal(plan.entries[0].ready,1);
  assert.equal(plan.entries[0].growing,1);
  assert.equal(plan.entries[0].ripeOnFarm,1);
  assert.equal(plan.entries[0].owned,1);
  assert.equal(plan.entries[0].buy,2);
});

test("Laboratório de fusão não existe mais",()=>{
  assert.equal(vm.runInContext('typeof actions.fuse',context),"undefined");
  assert.equal(html.includes('id="tab-lab"'),false);
  assert.equal(html.includes('data-tab="lab"'),false);
});

test("Cliente pode solicitar Pegar tudo ao host",()=>{
  const sent=vm.runInContext(`(()=>{let packet=null;role="client";hostConn={open:true,send:m=>packet=m};actions.harvestAll();return packet})()`,context);
  assert.equal(sent.t,"roomCommand");
  assert.equal(sent.action,"harvestAll");
});

test("Host recebe pedido de Pegar tudo e executa a colheita compartilhada",()=>{
  const msg=vm.runInContext(`(()=>{let received=null;role="host";players.peerHarvest={name:"Amigo"};const old=hostApply;hostApply=m=>{received=m;};roomCommandHandler({action:"harvestAll",payload:{}},"peerHarvest");hostApply=old;return received})()`,context);
  assert.equal(msg.t,"harvestAll");
  assert.equal(msg.from,"peerHarvest");
});

test("Cliente não consegue vender pelo botão local",()=>{
  vm.runInContext(`role="client";S.items={"carrot|normal|1.00":2};`,context);
  const before=vm.runInContext("S.stats.sold",context);
  vm.runInContext(`actions.sellAll()`,context);
  assert.equal(vm.runInContext("S.stats.sold",context),before);
  assert.equal(vm.runInContext('S.items["carrot|normal|1.00"]',context),2);
});

test("Host registra quantidade, itens, nome e valor da venda",()=>{
  vm.runInContext(`role="host";S.name="Apollo";players.host={name:"Apollo",color:"#fff"};S.salesHistory=[];S.items={"carrot|normal|1.00":2,"potato|normal|1.00":1};S.stats.sold=0;S.coins=100;`,context);
  vm.runInContext(`sellKeys(["carrot|normal|1.00","potato|normal|1.00"])`,context);
  const record=vm.runInContext("S.salesHistory[0]",context);
  assert.equal(record.seller,"Apollo");
  assert.equal(record.quantity,3);
  assert.equal(record.items.length,2);
  assert.ok(record.total>0);
});

test("Host não redesenha a aba de fusão quando alguém planta",()=>{
  vm.runInContext(`role="host";tab="book";S.level=1;S.rebirths=0;S.activeBiome="garden";S.unlockedBiomes=["garden"];S.seeds={carrot:2};S.items={};F=ownFarm;F.t[0]=mkTile();`,context);
  const updates=vm.runInContext(`(()=>{let count=0;const oldUI=updateUI,oldFarm=renderFarm;updateUI=()=>{count++;};renderFarm=()=>{};try{hostApply({t:"plant",i:0,crop:"carrot",from:"host"});}finally{updateUI=oldUI;renderFarm=oldFarm;}return count})()`,context);
  assert.equal(updates,0);
});

test("Spotify aceita link de playlist e rejeita domínios falsos",()=>{
  const valid=vm.runInContext(`window.GAGPreferences.parseSpotifyLink("https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M")`,context);
  const invalid=vm.runInContext(`window.GAGPreferences.parseSpotifyLink("https://open.spotify.fake/track/123")`,context);
  const track=vm.runInContext(`window.GAGPreferences.parseSpotifyLink("https://open.spotify.com/track/123ABC")`,context);
  const album=vm.runInContext(`window.GAGPreferences.parseSpotifyLink("https://open.spotify.com/album/123ABC")`,context);
  assert.equal(valid.type,"playlist");
  assert.equal(valid.id,"37i9dQZF1DXcBWIGoYBM5M");
  assert.equal(track.type,"track");
  assert.equal(album,null);
  assert.equal(invalid,null);
});

test("Modo escuro aplica classe e salva a preferência",()=>{
  vm.runInContext(`window.GAGPreferences.applyTheme(true)`,context);
  assert.equal(get("body").classList.contains("dark-mode"),true);
  assert.equal(localStorage.getItem("gag-theme-dark-v1"),"dark");
});

test("Painel de vendas fica invisível para clientes e visível só para o host",()=>{
  vm.runInContext(`role="client";players.peerA={name:"Amigo",coins:10,lv:2,hv:1};renderPlayers()`,context);
  assert.equal(get("hostSalesPanel").classList.contains("hidden"),true);
  vm.runInContext(`role="host";renderPlayers()`,context);
  assert.equal(get("hostSalesPanel").classList.contains("hidden"),false);
  assert.match(get("players").innerHTML,/Expulsar/);
});

test("Host consegue expulsar participante e envia aviso antes de fechar conexão",()=>{
  const sent=[];let closed=false;
  vm.runInContext(`role="host";players.peerKick={name:"Visitante",coins:10};book.peerKick={cb:0,hc:0,fz:0};conns.peerKick={open:true,send:m=>globalThis.__kickPacket=m,close:()=>globalThis.__kickClosed=true};`,context);
  const oldConfirm=context.confirm, oldSetTimeout=context.setTimeout;
  context.confirm=()=>true;
  context.setTimeout=fn=>{fn();return 1;};
  try { vm.runInContext(`actions.kick({id:"peerKick"})`,context); } finally { context.confirm=oldConfirm;context.setTimeout=oldSetTimeout; }
  const packet=vm.runInContext('__kickPacket',context);
  closed=vm.runInContext('__kickClosed===true',context);
  assert.equal(packet.t,"roomKicked");
  assert.equal(closed,true);
  assert.equal(vm.runInContext('players.peerKick===undefined && conns.peerKick===undefined',context),true);
});

test("Cliente recebe expulsão e retorna ao modo individual",()=>{
  const resetCalled=vm.runInContext(`(()=>{let called=false;const old=resetNet;resetNet=()=>{called=true;role="solo";};role="client";handle({t:"roomKicked",message:"Removido pelo host"});resetNet=old;return called})()`,context);
  assert.equal(resetCalled,true);
  assert.equal(vm.runInContext('role==="solo"',context),true);
});

test("Host recusa comando remoto de venda mesmo quando enviado manualmente",()=>{
  let response=null;
  vm.runInContext(`role="host";players.peerSale={name:"Tentativa"};conns.peerSale={open:true,send:m=>globalThis.__sellReply=m};roomCommandHandler({action:"sell",payload:{keys:["carrot|normal|1.00"]}},"peerSale")`,context);
  response=vm.runInContext('__sellReply',context);
  assert.equal(response.t,"roomActionError");
  assert.match(response.text,/pedido de venda pela Mochila/);
});

test("Compra remota exige aprovação e registra o histórico privado do host",()=>{
  vm.runInContext(`role="host";players.peerPurchase={name:"Amigo",color:"#fff",coins:0,lv:1,hv:0};conns.peerPurchase={open:true,send:m=>{globalThis.__txBuyReply=m;}};S.purchaseHistory=[];S.level=1;S.rebirths=0;S.activeBiome="garden";S.unlockedBiomes=["garden"];S.coins=100000;S.seeds={};window.__testTx.txLastRequestAt.clear();`,context);
  vm.runInContext(`roomCommandHandler({action:"transactionRequest",payload:{kind:"buy",requestId:"buy-unique-001",items:[{cropId:"carrot",qty:5}]}},"peerPurchase")`,context);
  assert.equal(vm.runInContext('window.__testTx.txQueue.size',context),1);
  const requestId=vm.runInContext('[...window.__testTx.txQueue.keys()][0]',context);
  const quote=vm.runInContext('window.__testTx.txQueue.get([...window.__testTx.txQueue.keys()][0]).total',context);
  assert.equal(vm.runInContext('S.seeds.carrot||0',context),0);
  vm.runInContext(`actions.txAccept({id:${JSON.stringify(requestId)}})`,context);
  const entry=vm.runInContext("S.purchaseHistory[0]",context);
  assert.equal(entry.buyer,"Amigo");
  assert.equal(entry.quantity,5);
  assert.match(entry.product,/Cenoura/);
  assert.equal(entry.total,quote);
  assert.equal(vm.runInContext('S.seeds.carrot',context),5);
  assert.equal(vm.runInContext('window.__testTx.txQueue.size',context),0);
  assert.equal(vm.runInContext('__txBuyReply.status',context),'accepted');
});

test("Venda de vários itens exige aprovação e valida o estoque novamente",()=>{
  vm.runInContext(`role="host";players.peerSaleReq={name:"Vendedor"};conns.peerSaleReq={open:true,send:m=>{globalThis.__txSaleReply=m;}};S.items={"carrot|normal|1.00":3,"potato|giant|1.50":2};S.coins=100;S.salesHistory=[];window.__testTx.txLastRequestAt.clear();`,context);
  vm.runInContext(`roomCommandHandler({action:"transactionRequest",payload:{kind:"sell",requestId:"sell-unique-001",items:[{key:"carrot|normal|1.00",qty:2},{key:"potato|giant|1.50",qty:1}]}},"peerSaleReq")`,context);
  const requestId=vm.runInContext('[...window.__testTx.txQueue.keys()][0]',context);
  const total=vm.runInContext('window.__testTx.txQueue.get([...window.__testTx.txQueue.keys()][0]).total',context);
  assert.equal(vm.runInContext('S.items["carrot|normal|1.00"]',context),3);
  vm.runInContext(`actions.txAccept({id:${JSON.stringify(requestId)}})`,context);
  assert.equal(vm.runInContext('S.items["carrot|normal|1.00"]',context),1);
  assert.equal(vm.runInContext('S.items["potato|giant|1.50"]||0',context),1);
  assert.equal(vm.runInContext('S.salesHistory[0].seller',context),'Vendedor');
  assert.equal(vm.runInContext('S.salesHistory[0].total',context),total);
  assert.equal(vm.runInContext('S.coins',context),100+total);
  assert.equal(vm.runInContext('__txSaleReply.status',context),'accepted');
});

test("Ignorar por 3 minutos bloqueia somente o jogador selecionado",()=>{
  vm.runInContext(`role="host";players.ignoreA={name:"A"};players.ignoreB={name:"B"};conns.ignoreA={open:true,send:m=>{globalThis.__ignoreA=m;}};conns.ignoreB={open:true,send:m=>{globalThis.__ignoreB=m;}};window.__testTx.txQueue.clear();window.__testTx.txIgnoreUntil.clear();window.__testTx.txSeenRequests.clear();window.__testTx.txLastRequestAt.clear();S.seeds={};S.coins=100000;`,context);
  vm.runInContext(`roomCommandHandler({action:"transactionRequest",payload:{kind:"buy",requestId:"ignore-first-A",items:[{cropId:"carrot",qty:1}]}},"ignoreA")`,context);
  const id=vm.runInContext('[...window.__testTx.txQueue.keys()][0]',context);
  vm.runInContext(`actions.txIgnore({id:${JSON.stringify(id)}})`,context);
  vm.runInContext(`window.__testTx.txLastRequestAt.clear();roomCommandHandler({action:"transactionRequest",payload:{kind:"buy",requestId:"ignore-second-A",items:[{cropId:"carrot",qty:1}]}},"ignoreA")`,context);
  assert.equal(vm.runInContext('__ignoreA.status',context),'ignored');
  vm.runInContext(`window.__testTx.txLastRequestAt.clear();roomCommandHandler({action:"transactionRequest",payload:{kind:"buy",requestId:"ignore-first-B",items:[{cropId:"carrot",qty:1}]}},"ignoreB")`,context);
  assert.equal(vm.runInContext('window.__testTx.txQueue.size',context),1);
  assert.equal(vm.runInContext('window.__testTx.txQueue.values().next().value.from',context),'ignoreB');
});

test("Solicitações repetidas com o mesmo identificador são rejeitadas",()=>{
  vm.runInContext(`role="host";players.peerDup={name:"Repetido"};conns.peerDup={open:true,send:m=>{globalThis.__dupReply=m;}};window.__testTx.txQueue.clear();window.__testTx.txSeenRequests.clear();window.__testTx.txLastRequestAt.clear();`,context);
  const packet=`{action:"transactionRequest",payload:{kind:"buy",requestId:"duplicate-id-001",items:[{cropId:"carrot",qty:1}]}}`;
  vm.runInContext(`roomCommandHandler(${packet},"peerDup")`,context);
  const id=vm.runInContext('[...window.__testTx.txQueue.keys()][0]',context);
  vm.runInContext(`actions.txAccept({id:${JSON.stringify(id)}})`,context);
  vm.runInContext(`window.__testTx.txLastRequestAt.clear();roomCommandHandler(${packet},"peerDup")`,context);
  assert.equal(vm.runInContext('window.__testTx.txQueue.size',context),0);
  assert.equal(vm.runInContext('__dupReply.status',context),'duplicate');
});

test("Solicitação rejeita quantidade inválida antes de entrar na fila",()=>{
  vm.runInContext(`role="host";players.peerInvalid={name:"Inválido"};conns.peerInvalid={open:true,send:m=>{globalThis.__invalidReply=m;}};window.__testTx.txQueue.clear();window.__testTx.txLastRequestAt.clear();`,context);
  vm.runInContext(`roomCommandHandler({action:"transactionRequest",payload:{kind:"buy",requestId:"invalid-qty-001",items:[{cropId:"carrot",qty:-2}]}},"peerInvalid")`,context);
  assert.equal(vm.runInContext('window.__testTx.txQueue.size',context),0);
  assert.equal(vm.runInContext('__invalidReply.status',context),'error');
});

test("Erro peer-unavailable devolve jogador ao modo solo e mostra explicação",()=>{
  class FakeConnection {
    constructor(){this.open=false;this.handlers={};}
    on(name,fn){this.handlers[name]=fn;}
    send(){}
    close(){this.open=false;this.handlers.close?.();}
  }
  class FakePeer {
    constructor(){this.handlers={};this.connection=null;this.destroyed=false;FakePeer.last=this;}
    on(name,fn){this.handlers[name]=fn;}
    connect(){this.connection=new FakeConnection();return this.connection;}
    destroy(){this.destroyed=true;}
  }
  context.Peer=FakePeer;
  get("nameInput").value="Visitante";
  get("codeInput").value="ABCD";
  vm.runInContext(`Object.keys(conns).forEach(k=>delete conns[k]);Object.keys(players).forEach(k=>delete players[k]);hostConn=null;peer=null;role="solo";players.host={name:"Visitante",color:"#fff"};`,context);
  const renderOverrides=vm.runInContext(`({buildGrid,renderFarm,updateUI})`,context);
  context.__renderOverrides=renderOverrides;
  vm.runInContext(`buildGrid=()=>{};renderFarm=()=>{};updateUI=()=>{};`,context);
  get("connectBtn").onclick();
  const peer=FakePeer.last;
  assert.ok(peer);
  peer.handlers.open("peer-local");
  assert.ok(peer.connection);
  peer.connection.handlers.error?.({type:"peer-unavailable"});
  assert.equal(vm.runInContext('role==="solo"',context),true);
  assert.match(get("status").textContent,/Host indisponível/);
  assert.equal(peer.destroyed,true);
  vm.runInContext(`buildGrid=__renderOverrides.buildGrid;renderFarm=__renderOverrides.renderFarm;updateUI=__renderOverrides.updateUI;delete globalThis.__renderOverrides;`,context);
  vm.runInContext(`F=ownFarm;`,context);
  context.Peer=undefined;
});

test("Spotify conecta iframe embed e salva link apenas localmente",()=>{
  const input=get("spotifyUrl");
  input.value="https://open.spotify.com/track/123ABC";
  get("spotifyLoadBtn").click();
  const frame=get("spotifyPlayer").children[0];
  assert.ok(frame);
  assert.match(frame.src,/open\.spotify\.com\/embed\/track\/123ABC/);
  assert.equal(localStorage.getItem("gag-spotify-embed-v1"),input.value);
});


test("Renderização da enciclopédia não contém fusões nem híbridas",()=>{
  vm.runInContext('actions.tab({tab:"book"})',context);
  assert.doesNotMatch(get("tab-book").innerHTML,/Fusão|laboratório|híbrida/i);
});

test("Botões da loja usam quantidades x1, x5, x10, x15 e x25",()=>{
  vm.runInContext('S.level=56;S.rebirths=10;S.coins=999999999;S.activeBiome="garden";S.unlockedBiomes=["garden"];actions.tab({tab:"shop"})',context);
  const markup=get("tab-shop").innerHTML;
  for(const quantity of [1,5,10,15,25]) assert.match(markup,new RegExp(`data-n="${quantity}"`));
});

test("Histórico de compras permanece privado ao host e guarda entradas locais",()=>{
  vm.runInContext('role="host";S.purchaseHistory=[];S.name="Apollo";players.host={name:"Apollo"};',context);
  assert.equal(vm.runInContext('Array.isArray(S.purchaseHistory)',context),true);
  vm.runInContext('S.purchaseHistory.unshift({buyer:"Apollo",product:"Sementes",quantity:5,total:100})',context);
  assert.equal(vm.runInContext('S.purchaseHistory[0].quantity',context),5);
});


test("Tabela XP: cenoura 1+3, batata 2+5, teto 3.000 e taxa até 3×",()=>{
  const result=vm.runInContext(`(()=>{const all=Object.values(CROPS);const carrot=CROPS.carrot,potato=CROPS.potato;return {carrot:{grow:carrot.grow/1000,plant:carrot.xpPlant,harvest:carrot.xp,total:carrot.xpPlant+carrot.xp,rate:(carrot.xpPlant+carrot.xp)/(carrot.grow/1000)},potato:{grow:potato.grow/1000,plant:potato.xpPlant,harvest:potato.xp,total:potato.xpPlant+potato.xp},max:Math.max(...all.map(c=>c.xpPlant+c.xp)),maxRate:Math.max(...all.map(c=>(c.xpPlant+c.xp)/(c.grow/1000))),count:all.length,table:all.map(c=>({name:c.n,grow:c.grow/1000,plant:c.xpPlant,harvest:c.xp,total:c.xpPlant+c.xp,rate:Number(((c.xpPlant+c.xp)/(c.grow/1000)).toFixed(3))})).sort((a,b)=>a.grow-b.grow)}})()`,context);
  assert.equal(result.carrot.grow,6);assert.equal(result.carrot.plant,1);assert.equal(result.carrot.harvest,3);assert.equal(result.carrot.total,4);assert.equal(result.carrot.rate,4/6);
  assert.equal(result.potato.grow,8);assert.equal(result.potato.plant,2);assert.equal(result.potato.harvest,5);assert.equal(result.potato.total,7);
  assert.equal(result.max,3000);
  assert.ok(result.maxRate<=result.carrot.rate*3+0.001,`XP/sec máximo ${result.maxRate}, cenoura ${result.carrot.rate}`);
  assert.ok(Math.max(...result.table.map(x=>x.grow))<=1500);
  fs.writeFileSync(path.join(root,"TABELA-XP-v14.5.json"),JSON.stringify(result.table,null,2));
  fs.writeFileSync(path.join(root,"TABELA-XP-v14.5.md"),"# Tabela de XP — Grow a Garden 2D v14.5\n\nXP por plantar + colher; taxa é XP total dividido pelo tempo de crescimento.\n\n| Planta | Tempo (s) | Plantar | Colher | Total | XP/s |\n|---|---:|---:|---:|---:|---:|\n"+result.table.map(x=>`| ${x.name.replace(/\|/g,"/")} | ${x.grow} | ${x.plant} | ${x.harvest} | ${x.total} | ${x.rate} |`).join("\n")+"\n");
});

test("Há pelo menos 10 missões diárias e exatamente 70 semanais mais difíceis",()=>{
  const counts=vm.runInContext(`({daily:S.missions.length,weekly:S.weeklyMissions.length,dailyMax:Math.max(...S.missions.map(m=>m.target)),weeklyMin:Math.min(...S.weeklyMissions.map(m=>m.target)),groups:[...new Set(S.weeklyMissions.map(m=>m.group))].length})`,context);
  assert.ok(counts.daily>=10);
  assert.equal(counts.weekly,70);
  assert.ok(counts.groups>=7);
  const byType=vm.runInContext(`(()=>{const types=[...new Set(S.missions.map(m=>m.type))];return types.map(type=>({type,daily:Math.max(...S.missions.filter(m=>m.type===type).map(m=>m.target)),weekly:Math.min(...S.weeklyMissions.filter(m=>m.type===type).map(m=>m.target))})).filter(x=>Number.isFinite(x.weekly));})()`,context);
  for(const row of byType)assert.ok(row.weekly>row.daily,`meta semanal de ${row.type} (${row.weekly}) deve superar a diária (${row.daily})`);
});

test("12 ovos normais têm chances progressivas e Ovo Legends garante Orelha",()=>{
  const info=vm.runInContext(`({chance:window.__testPets.ORELHA_CHANCE,price:window.__testPets.EGG_INFO.legends.cost,odds:window.__testPets.EGG_ODDS.legends,regular:Object.keys(window.__testPets.EGG_INFO).filter(k=>k!=="legends").length})`,context);
  assert.deepEqual(Array.from(info.chance),[.001,.005,.01,.015,.02,.025,.03,.035,.04,.045,.05,.055]);
  assert.equal(info.regular,12);
  assert.equal(info.price,30000000);
  assert.equal(info.odds[0][0],"legends");
  assert.equal(info.odds[0][1],1);
  vm.runInContext(`S.petEgg={tier:"legends",hatchAt:Date.now()-1000};S.pets=[];window.__testPets.hatchEgg();`,context);
  assert.equal(vm.runInContext('S.pets.some(p=>p.kind==="orelha")',context),true);
});

test("Novo jogo: Cancelar preserva save; confirmar apaga só o save e mantém preferências",()=>{
  storage.set("gag-save",JSON.stringify({coins:54321}));storage.set("gag-save-bak","backup");storage.set("gag-spotify-embed-v1","https://open.spotify.com/track/123ABC");storage.set("gag-theme-dark-v1","dark");
  vm.runInContext(`role="solo"`,context);
  get("newGameBtn").click();
  assert.equal(get("newSaveConfirm").classList.contains("hidden"),false);
  get("cancelNewSave").click();
  assert.ok(storage.has("gag-save"));
  get("newGameBtn").click();
  get("confirmNewSave").click();
  assert.equal(storage.has("gag-save"),false);
  assert.equal(storage.has("gag-save-bak"),false);
  assert.equal(storage.get("gag-spotify-embed-v1"),"https://open.spotify.com/track/123ABC");
  assert.equal(storage.get("gag-theme-dark-v1"),"dark");
});

console.log(results.join("\n"));
const fails=results.filter(x=>x.startsWith("FAIL"));
console.log(`\n${results.length-fails.length}/${results.length} testes de execução simulada passaram.`);
if(fails.length)process.exitCode=1;
