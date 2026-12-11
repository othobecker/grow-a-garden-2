// ===== Grow a Garden 2D v14.4 — progressão, cooperação e otimização =====
// Os dados abaixo são adicionados ao save existente; nenhum progresso antigo é descartado.
(() => {
  const EXTRA_DEFAULTS = {
    pets: [], petEgg: null, equippedPet: null, equippedPets: [], petLastActions:{}, eggRecords:{}, eventDiscoveries:[], petDiscoveries:[], fertilizers:{growth:0,mutation:0,harvest:0,irrigation:0},
    skills: {alchemist:0, tycoon:0, botanist:0}, skillPoints: 0,
    unlockedBiomes: ["garden"], activeBiome: "garden",
    structures: [], structureItems: {irrigator:0, scarecrow:0, flower:0, fountain:0},
    jobs: [], missions: [], missionDay: "", weeklyMissions: [], missionWeek: "",
    achievements: {}, titles: [], activeTitle: "",
    lastDailySpin: "", roomSeconds: 0, roomRewardsClaimed: 0,
    visitRequests: [], salesHistory: [], purchaseHistory: [], upgrades:{multiPlant:0,harvest:0,mutation:0,orders:0,experience:0,irrigation:0,market:0,growth:0,seedSaver:0,packLuck:0,seedBonus:0,fertilizerSaver:0,weatherBoost:0}, rebirthShards:0
  };
  for (const [k,v] of Object.entries(EXTRA_DEFAULTS)) {
    if (S[k] === undefined || S[k] === null) S[k] = v === null ? null : (Array.isArray(v) ? [...v] : (typeof v === "object" ? {...v} : v));
  }
  S.skills = Object.assign({alchemist:0,tycoon:0,botanist:0,harvester:0,gardener:0,merchant:0,meteorologist:0,petmaster:0,explorer:0,botanistPlus:0,logistics:0,rainDancer:0}, S.skills || {});
  S.structureItems = Object.assign({irrigator:0,scarecrow:0,flower:0,fountain:0}, S.structureItems || {});
  S.unlockedBiomes = Array.isArray(S.unlockedBiomes) ? S.unlockedBiomes : ["garden"];
  if (!S.unlockedBiomes.includes("garden")) S.unlockedBiomes.unshift("garden");
  S.pets = Array.isArray(S.pets) ? S.pets : [];
  S.structures = Array.isArray(S.structures) ? S.structures : [];
  S.jobs = Array.isArray(S.jobs) ? S.jobs : [];
  S.missions = Array.isArray(S.missions) ? S.missions : [];
  S.achievements = S.achievements || {};
  S.titles = Array.isArray(S.titles) ? S.titles : [];
  S.fertilizer = Math.max(0, Number(S.fertilizer)||0);
  S.fertilizers = Object.assign({growth:0,mutation:0,harvest:0,irrigation:0}, S.fertilizers||{});
  S.fertilizers.growth = Math.max(0,Number(S.fertilizers.growth)||0) + (S.fertilizer||0);
  S.fertilizer = 0;
  S.upgrades = Object.assign({multiPlant:0,harvest:0,mutation:0,orders:0,experience:0,irrigation:0,market:0,growth:0,seedSaver:0,packLuck:0,seedBonus:0,fertilizerSaver:0,weatherBoost:0},S.upgrades||{});
  S.rebirthShards = Math.max(0,Number(S.rebirthShards)||0);

  const PETS = [
    {id:"bee",name:"Abelha",emoji:"🐝",rarity:"Comum",weight:45,ability:"Acelera o crescimento em 5% por nível."},
    {id:"dog",name:"Cachorro",emoji:"🐶",rarity:"Comum",weight:30,ability:"Encontra moedas periodicamente."},
    {id:"frog",name:"Sapo",emoji:"🐸",rarity:"Raro",weight:18,ability:"Aumenta a chance de mutação durante a chuva."},
    {id:"owl",name:"Coruja",emoji:"🦉",rarity:"Épico",weight:7,ability:"Concede 20% mais experiência."},
    {id:"cat",name:"Gato",emoji:"🐱",rarity:"Comum",weight:28,ability:"Encontra sementes extras ocasionalmente."},
    {id:"rabbit",name:"Coelho",emoji:"🐰",rarity:"Comum",weight:25,ability:"Aumenta a chance de colheita dupla."},
    {id:"fox",name:"Raposa",emoji:"🦊",rarity:"Raro",weight:16,ability:"Aumenta o valor de venda em 3% por nível."},
    {id:"turtle",name:"Tartaruga",emoji:"🐢",rarity:"Raro",weight:14,ability:"Reduz efeitos negativos do clima."},
    {id:"parrot",name:"Papagaio",emoji:"🦜",rarity:"Épico",weight:9,ability:"Aumenta recompensas de encomendas."},
    {id:"unicorn",name:"Unicórnio",emoji:"🦄",rarity:"Lendário",weight:3,ability:"Aumenta chance de mutações raras."},
    {id:"dragonpet",name:"Dragãozinho",emoji:"🐉",rarity:"Mítico",weight:1,ability:"Acelera crescimento e melhora mutações."},
    {id:"penguin",name:"Pinguim",emoji:"🐧",rarity:"Raro",weight:12,ability:"Melhora mutações congeladas."},
    {id:"hamster",name:"Hamster",emoji:"🐹",rarity:"Comum",weight:22,ability:"Gera pequenas moedas periodicamente."}
  ];
  const SKILLS = {
    alchemist:{name:"Alquimista",emoji:"🧪",desc:"Adiciona 0,1 ponto percentual a cada tipo de mutação especial por nível."},
    tycoon:{name:"Magnata",emoji:"💰",desc:"Aumenta o valor de venda em 5% por nível."},
    botanist:{name:"Botânico",emoji:"🌿",desc:"Acelera o crescimento em 4% por nível."},
    harvester:{name:"Colhedor",emoji:"🧺",desc:"Aumenta em 1% o valor das frutas por nível."},
    gardener:{name:"Jardineiro",emoji:"🪴",desc:"Aumenta em 2% a chance de colheita dupla."},
    merchant:{name:"Comerciante",emoji:"🏪",desc:"Melhora em 4% as recompensas de encomendas."},
    meteorologist:{name:"Meteorologista",emoji:"🌦️",desc:"Aumenta em 0,5% os efeitos de crescimento dos climas por nível."},
    petmaster:{name:"Mestre dos Pets",emoji:"🐾",desc:"Aumenta em 5% a eficiência geral das habilidades dos pets por nível."},
    explorer:{name:"Explorador",emoji:"🧭",desc:"Ganha 3% de chance por nível de encontrar uma semente liberada quando começa uma fruta em alta ou evento (máximo 30%)."},
    botanistPlus:{name:"Geneticista",emoji:"🧬",desc:"Aumenta em 0,2 ponto percentual por nível a chance de cada mutação especial."},
    logistics:{name:"Logística",emoji:"📦",desc:"Aumenta em 2% as recompensas de encomendas por nível."},
    rainDancer:{name:"Dançarino da Chuva",emoji:"💧",desc:"Melhora em 4% o crescimento durante chuva por nível."}
  };
  const BIOMES = {
    garden:{name:"Horta Principal",emoji:"🌻",level:1,cost:0,desc:"Sua fazenda original, clima equilibrado e crescimento padrão."},
    greenhouse:{name:"Estufa",emoji:"🏡",level:15,cost:25000,desc:"Ambiente protegido: chuva não acelera as plantas, mas reduz os efeitos ruins do clima."},
    moon:{name:"Horta Lunar",emoji:"🌙",level:25,cost:150000,desc:"Solo cósmico e frutas lunares exclusivas."},
    desert:{name:"Deserto Dourado",emoji:"🏜️",level:28,cost:230000,desc:"Areia quente, plantas resistentes e +5% no valor das vendas."},
    ocean:{name:"Costa Oceânica",emoji:"🌊",level:32,cost:380000,desc:"Um jardim submerso com frutos marinhos e crescimento favorecido pela chuva."},
    savanna:{name:"Savana Dourada",emoji:"🦒",level:36,cost:620000,desc:"Planícies ensolaradas, frutos selvagens e +3% de chance de colheita extra."},
    volcano:{name:"Vale Vulcânico",emoji:"🌋",level:38,cost:850000,desc:"Terreno vulcânico, colheitas valiosas e mutações de fogo."},
    enchanted:{name:"Floresta Encantada",emoji:"🧚",level:40,cost:1150000,desc:"Cogumelos mágicos, flores raras e maior chance de mutações especiais."},
    crystal:{name:"Caverna de Cristal",emoji:"💎",level:43,cost:1600000,desc:"Cavernas brilhantes com frutos cristalinos e mais mutações douradas."},
    winter:{name:"Vale Invernal",emoji:"❄️",level:45,cost:2100000,desc:"Neve permanente, frutos gelados e mutações congeladas mais frequentes."},
    candy:{name:"Reino dos Doces",emoji:"🍭",level:47,cost:2900000,desc:"Um bioma açucarado com frutas raras e +10% no valor das vendas."},
    sky:{name:"Ilhas Celestes",emoji:"☁️",level:49,cost:4000000,desc:"Ilhas flutuantes, frutos de nuvem e +8% de experiência."},
    jungle:{name:"Selva Ancestral",emoji:"🌴",level:50,cost:5300000,desc:"Uma floresta antiga com plantas resistentes e mais sementes de volta na colheita."},
    marsh:{name:"Pântano Fantasma",emoji:"🪷",level:52,cost:7000000,desc:"Um pântano misterioso com cogumelos sombrios e mais mutações douradas."}
  };
  function applyBiomeTheme(id=S.activeBiome){const ids=Object.keys(BIOMES);document.body.classList.remove(...ids.map(k=>"biome-"+k));document.body.classList.add("biome-"+(ids.includes(id)?id:"garden"));}
  const FERTILIZERS = {
    growth:{name:"Fertilizante de Crescimento",emoji:"⚡",cost:750,desc:"Remove imediatamente 50% do tempo restante da planta."},
    mutation:{name:"Fertilizante de Mutação",emoji:"🌈",cost:2200,desc:"Aplica uma tentativa extra de mutação especial à planta."},
    harvest:{name:"Fertilizante de Colheita",emoji:"🧺",cost:2800,desc:"Concede 35% de chance de colher uma fruta extra desta planta."},
    irrigation:{name:"Fertilizante de Irrigação",emoji:"💧",cost:1800,desc:"Aumenta em 25% a velocidade de crescimento desta planta até a colheita."}
  };
  const STRUCTURES = {
    irrigator:{name:"Irrigador",emoji:"💧",cost:1200,desc:"Acelera as plantas em até duas casas de distância. Pode ser colocado em cima de uma planta."},
    scarecrow:{name:"Espantalho",emoji:"🪶",cost:1800,desc:"Reduz a frequência de eventos de pragas."},
    flower:{name:"Vaso de flores",emoji:"🌷",cost:500,desc:"Decoração para personalizar a fazenda."},
    fountain:{name:"Fonte",emoji:"⛲",cost:2500,desc:"Decoração para personalizar a fazenda."}
  };
  Object.assign(STRUCTURES, {
    fence:{name:"Cerca de madeira",emoji:"🪵",cost:700,desc:"Decoração para marcar os limites da horta."},
    goldenFence:{name:"Cerca dourada",emoji:"🌟",cost:4500,desc:"Uma cerca brilhante para fazendas especiais."},
    stonePath:{name:"Caminho de pedra",emoji:"🪨",cost:900,desc:"Caminho decorativo para sua fazenda."},
    tree:{name:"Árvore decorativa",emoji:"🌳",cost:1100,desc:"Deixa a fazenda mais arborizada."},
    house:{name:"Casinha",emoji:"🏡",cost:6500,desc:"Uma pequena casa decorativa."},
    barn:{name:"Celeiro",emoji:"🏚️",cost:9000,desc:"Um celeiro para completar o visual rural."},
    windmill:{name:"Moinho",emoji:"🌬️",cost:12000,desc:"Um moinho decorativo de fazenda."},
    statue:{name:"Estátua",emoji:"🗿",cost:3500,desc:"Uma estátua para destacar sua horta."},
    lamp:{name:"Lampião",emoji:"🏮",cost:800,desc:"Iluminação decorativa para a fazenda."}
  });
  Object.values(FERTILIZERS).forEach(item=>{item.cost=Math.ceil(item.cost*1.25);});
  for(const k of Object.keys(STRUCTURES))if(k!=="irrigator")delete STRUCTURES[k];
  Object.values(STRUCTURES).forEach(item=>{item.cost=Math.ceil(item.cost*1.25);});
  S.structures=Array.isArray(S.structures)?S.structures.filter(x=>x.type==="irrigator"):[];
  S.structureItems={irrigator:Number(S.structureItems?.irrigator)||0};
  S.weeklyMissions = Array.isArray(S.weeklyMissions) ? S.weeklyMissions : [];
  S.visitRequests = Array.isArray(S.visitRequests) ? S.visitRequests : [];
  S.stats=Object.assign({fruitBought:0,fruitSpend:0,giantHarvests:0,eggsHatched:0,eventsSeen:0},S.stats||{});
  S.equippedPets=Array.isArray(S.equippedPets)?S.equippedPets:(S.equippedPet?[S.equippedPet]:[]);
  S.purchaseHistory=Array.isArray(S.purchaseHistory)?S.purchaseHistory:[];
  S.petLastActions=S.petLastActions||{};


  const GOODS = {
    sauce:{id:"sauce",e:"🥫",n:"Molho de tomate",sell:250},
    jam:{id:"jam",e:"🍯",n:"Geleia de morango",sell:500},
    chocolate:{id:"chocolate",e:"🍫",n:"Chocolate",sell:22000},
    coffeeDrink:{id:"coffeeDrink",e:"☕",n:"Café processado",sell:24000}
  };
  const RECIPES = {
    sauce:{name:"Molho de tomate",emoji:"🥫",inputs:{tomato:5},time:30000,output:"sauce",level:3},
    jam:{name:"Geleia de morango",emoji:"🍯",inputs:{berry:5},time:45000,output:"jam",level:5},
    chocolate:{name:"Chocolate",emoji:"🍫",inputs:{cacao:3},time:90000,output:"chocolate",level:22},
    coffeeDrink:{name:"Café processado",emoji:"☕",inputs:{coffee:5},time:60000,output:"coffeeDrink",level:20}
  };
  const ACHIEVEMENTS = [
    {id:"firstHarvest",name:"Primeira colheita",desc:"Colha sua primeira planta.",title:"Aprendiz da Horta",coins:100,ok:()=>S.stats.harvested>=1},
    {id:"harvest100",name:"Mãos verdes",desc:"Colha 100 plantas.",title:"Mestre Botânico",coins:1000,ok:()=>S.stats.harvested>=100},
    {id:"goldHunter",name:"Caçador de ouro",desc:"Descubra uma planta dourada.",title:"Caçador de Ouro",coins:500,ok:()=>Object.keys(S.disc).some(k=>k.endsWith("|gold"))},
    {id:"millionaire",name:"Milionário",desc:"Tenha 100.000 moedas ao mesmo tempo.",title:"Milionário",coins:2500,ok:()=>S.coins>=100000},
    {id:"petOwner",name:"Melhor amigo",desc:"Choque seu primeiro pet.",title:"Amigo dos Animais",coins:500,ok:()=>S.pets.length>=1},
    {id:"orderPro",name:"Cliente satisfeito",desc:"Complete 10 encomendas.",title:"Fornecedor Oficial",coins:1500,ok:()=>S.stats.orders>=10},
    {id:"moonExplorer",name:"Além da Terra",desc:"Desbloqueie a Horta Lunar.",title:"Explorador Lunar",coins:3000,ok:()=>S.unlockedBiomes.includes("moon")}
  ];
  let placingStructure = null;
  let fertilizerMode = false;
  let lastDogCoin = Date.now() + 60000;
  let communityBank = 0;

  function dayKey(){ const d=new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`; }
  function activePet(){ return S.pets.find(p=>p.id===S.equippedPet) || null; }
  function petLevel(id){ const p=activePet(); return p&&p.kind===id ? Math.max(1,p.level||1) : 0; }
  function hasStructure(type,index){ return S.structures.some(o=>o.type===type && (index===undefined || (o.y*F.w+o.x)===index)); }
  function structureNear(type,index,radius=1){
    const x=index%F.w,y=Math.floor(index/F.w);
    return S.structures.some(o=>o.type===type && Math.abs(o.x-x)+Math.abs(o.y-y)<=radius);
  }
  function progressMission(type,amount=1){
    let changed=false;
    for(const m of S.missions){ if(m.type===type&&!m.claimed){ m.progress=Math.min(m.target,(m.progress||0)+amount); changed=true; } }
    if(changed && tab==="missions") renderMissions();
    updateQuickGoal();
  }
  const DAILY_MISSION_TEMPLATES=[
    {id:"dailyHarvest",type:"harvest",name:"Colheita constante",desc:"Colha 20 plantas hoje.",target:20,reward:650,xp:35,claimed:false},
    {id:"dailySell",type:"sell",name:"Feira do dia",desc:"Venda 15 frutas hoje.",target:15,reward:700,xp:38,claimed:false},
    {id:"dailyOrder",type:"order",name:"Cliente satisfeito",desc:"Conclua 1 encomenda.",target:1,reward:850,xp:45,claimed:false},
    {id:"dailyPlant",type:"plant",name:"Renove a horta",desc:"Plante 12 sementes.",target:12,reward:550,xp:30,claimed:false},
    {id:"dailyMutations",type:"mutation",name:"Toque especial",desc:"Colha 2 frutas com mutação.",target:2,reward:900,xp:50,claimed:false},
    {id:"dailyCraft",type:"craft",name:"Pequena produção",desc:"Conclua 1 produção na oficina.",target:1,reward:750,xp:40,claimed:false},
    {id:"dailyFertilize",type:"fertilize",name:"Solo bem cuidado",desc:"Aplique fertilizante em 2 plantas.",target:2,reward:650,xp:35,claimed:false},
    {id:"dailyHarvestPlus",type:"harvest",name:"Cesto cheio",desc:"Colha 40 plantas no total.",target:40,reward:1200,xp:65,claimed:false},
    {id:"dailySellPlus",type:"sell",name:"Comércio ativo",desc:"Venda 30 frutas no total.",target:30,reward:1300,xp:70,claimed:false},
    {id:"dailyPlantPlus",type:"plant",name:"Plantador dedicado",desc:"Plante 25 sementes no total.",target:25,reward:1000,xp:55,claimed:false}
  ];
  function mergeMissionProgress(templates,existing,reset){
    const previous=new Map((Array.isArray(existing)?existing:[]).map(m=>[m.id,m]));
    return templates.map(template=>{
      const old=reset?null:previous.get(template.id);
      return Object.assign({},template,old?{progress:Math.max(0,Math.min(template.target,Number(old.progress)||0)),claimed:!!old.claimed}:{progress:0,claimed:false});
    });
  }
  function ensureMissions(){
    const today=dayKey(),reset=S.missionDay!==today;
    S.missionDay=today;
    S.missions=mergeMissionProgress(DAILY_MISSION_TEMPLATES,S.missions,reset);
  }
  ensureMissions();
  function weekKey(){
    const d=new Date();
    const monday=new Date(d.getFullYear(),d.getMonth(),d.getDate());
    monday.setDate(monday.getDate()-((monday.getDay()+6)%7));
    return `${monday.getFullYear()}-${String(monday.getMonth()+1).padStart(2,"0")}-${String(monday.getDate()).padStart(2,"0")}`;
  }
  const WEEKLY_MISSION_GROUPS=[
    {type:"harvest",name:"Colheitas",targets:[250,400,600,850,1100,1400,1750,2100,2500,3000],base:4500,xp:130,prefix:"Grande colheita"},
    {type:"sell",name:"Vendas",targets:[150,250,400,550,700,900,1100,1350,1650,2000],base:4800,xp:140,prefix:"Mercado da semana"},
    {type:"order",name:"Encomendas",targets:[10,15,20,25,30,36,42,50,60,75],base:6000,xp:180,prefix:"Clientes exigentes"},
    {type:"mutation",name:"Mutações",targets:[10,20,30,45,60,80,100,130,160,200],base:6500,xp:190,prefix:"Coleção genética"},
    {type:"craft",name:"Oficina",targets:[8,12,18,24,30,38,46,55,65,80],base:5200,xp:170,prefix:"Mestre da oficina"},
    {type:"plant",name:"Plantio",targets:[100,200,350,500,700],base:4000,xp:120,prefix:"Plantador incansável"},
    {type:"fertilize",name:"Fertilização",targets:[10,20,30,45,60],base:4300,xp:125,prefix:"Solo extraordinário"},
    {type:"event",name:"Eventos",targets:[5,8,12,16,22],base:5000,xp:150,prefix:"Presença nos eventos"},
    {type:"visit",name:"Visitas",targets:[3,5,8,12,18],base:3800,xp:110,prefix:"Rede de fazendeiros"}
  ];
  // 70 desafios semanais, em níveis progressivos. Os primeiros são exigentes;
  // os últimos foram pensados para jogadores que mantêm a fazenda ativa por semanas.
  const WEEKLY_MISSION_TEMPLATES=[];
  for(const group of WEEKLY_MISSION_GROUPS){
    group.targets.forEach((target,index)=>{
      const legacyId=({harvest:"weeklyHarvest",sell:"weeklySell",order:"weeklyOrders",mutation:"weeklyMutations",craft:"weeklyCraft",event:"weeklyEvents",visit:"weeklyVisits"})[group.type];
      const id=index===0&&legacyId?legacyId:`weekly-${group.type}-${String(index+1).padStart(2,"0")}`;
      const name=`${group.prefix} ${String(index+1).padStart(2,"0")}`;
      WEEKLY_MISSION_TEMPLATES.push({id,type:group.type,name,desc:`${group.name}: alcance ${target} nesta semana.`,target,reward:Math.round(group.base*(1+index*.34)),xp:Math.round(group.xp*(1+index*.28)),claimed:false,group:group.name});
    });
  }
  function ensureWeeklyMissions(){
    const key=weekKey(),reset=S.missionWeek!==key;
    S.missionWeek=key;
    S.weeklyMissions=mergeMissionProgress(WEEKLY_MISSION_TEMPLATES,S.weeklyMissions,reset);
  }
  ensureWeeklyMissions();
  setInterval(()=>{
    if(role==="client")return;
    const beforeDay=S.missionDay,beforeWeek=S.missionWeek;
    ensureMissions();ensureWeeklyMissions();
    if(beforeDay!==S.missionDay||beforeWeek!==S.missionWeek){updateUI();save();}
  },60000);
  const progressMissionDailyBase=progressMission;
  progressMission=function(type,amount=1){
    progressMissionDailyBase(type,amount);
    let changed=false;
    for(const m of S.weeklyMissions){
      if(m.type===type&&!m.claimed){m.progress=Math.min(m.target,(m.progress||0)+amount);changed=true;}
    }
    if(changed&&tab==="missions") renderMissions();
    updateQuickGoal();
  };

  // A experiência do pet Coruja e os pontos de habilidade são integrados ao XP atual.
  const addXpBase = addXp;
  addXp = function(n,exact){
    const before=S.level, owl=petLevel("owl")>0;
    // Core addXp já aplica o bônus permanente correto de +5% por rebirth.
    addXpBase(exact?n:Math.max(0,Math.round(n*.8*(owl?1.2:1)*(1+(S.activeBiome==="sky"?.08:0)))));
    const gained=S.level-before;
    if(gained>0){ const points=gained*3; S.skillPoints=(S.skillPoints||0)+points; toast(`🌟 Você recebeu ${points} pontos de habilidade!`); }
    checkAchievements();
  };
  const growMultBase = growMult;
  growMult = function(i){
    let mult=growMultBase(i);
    const bee=petLevel("bee"),bot=(S.skills.botanist||0);
    if(bee) mult*=1+Math.min(S.equippedPets?.some(id=>S.pets.some(p=>p.id===id&&p.kind==="orelha"))?.3:.25,bee*.05);
    if(bot) mult*=1+bot*.04;
    if(structureNear("irrigator",i,2+Math.floor((S.upgrades?.irrigation||0)/5))) mult*=1.15+(S.upgrades?.irrigation||0)*0.025;
    mult*=1+(S.upgrades?.growth||0)*0.035;if(wk!=="sun")mult*=1+(S.upgrades?.weatherBoost||0)*0.02;
    if(S.activeBiome==="ocean"&&wk==="rain")mult*=1.2;
    const weatherGrowthBoost={storm:1.10,snow:1.12,fog:1.08,rainbow:1.25,meteor:1.15,summer:1.30,winterfest:1.15,halloween:1.12,christmas:1.20};
    mult*=weatherGrowthBoost[wk]||1;if(wk!=="sun")mult*=1+(S.skills?.meteorologist||0)*.005;if(wk==="rain")mult*=1+(S.skills?.rainDancer||0)*.04;
    const mutationGrowthBoost={gold:1.03,rainbow:1.08,frozen:1.04,electric:1.10,giant:1.02};
    mult*=mutationGrowthBoost[F.t[i]?.mut]||1;
    if(S.activeBiome==="volcano")mult*=1.05;
    if(S.activeBiome==="candy")mult*=.97;
    const owner=F.t[i]&&F.t[i].owner;
    if(S.activeBiome==="greenhouse" && wk==="rain") mult/=2; // estufa não recebe o bônus climático normal
    mult *= Math.max(1, Number(F.t[i]?.fertGrowth) || 1);
    // O bônus de rebirth de crescimento já é aplicado em growMultBase (+2% por renascimento).
    return Math.max(.25,Math.min(GROW_CAP,mult));
  };
  rollMut = function(i){
    const frog=petLevel("frog"), alchemy=(S.skills.alchemist||0), genetics=(S.skills.botanistPlus||0), mutation=S.upgrades?.mutation||0;
    const p={gold:.025,rainbow:.0025,frozen:.008,giant:.012,electric:.008};
    if(wk==="snow"&&S.activeBiome!=="greenhouse")p.frozen+=.035;
    if(wk==="storm"&&S.activeBiome!=="greenhouse")p.electric+=.035;
    if(wk==="rainbow")p.rainbow+=.035;
    if(wk==="christmas"||wk==="winterfest")p.frozen+=.025;
    if(wk==="summer")p.gold+=.022;
    if(wk==="fog")p.gold+=.016;
    if(wk==="meteor"){p.electric+=.016;p.gold+=.006;}
    if(wk==="halloween"){p.gold+=.02;p.electric+=.02;p.rainbow+=.01;}
    if(S.activeBiome==="enchanted")p.rainbow+=.006;
    if(S.activeBiome==="winter")p.frozen+=.025;
    if(S.activeBiome==="volcano")p.electric+=.02;
    if(S.activeBiome==="crystal")p.gold+=.025;
    if(S.activeBiome==="marsh")p.gold+=.015;
    for(const key of Object.keys(p))p[key]+=alchemy*.001+genetics*.002;
    p.gold+=mutation*.0005;
    p.rainbow+=mutation*.0015+(S.activeBiome==="sky"?.006:0);
    if(wk==="rain"&&frog)p.gold+=Math.min(.02,frog*.003);
    const expansionFactor=1+expansionBonus();
    for(const key of Object.keys(p))p[key]*=expansionFactor;
    let r=Math.random(),a=0;
    for(const k of ["rainbow","giant","frozen","electric","gold"]){a+=p[k];if(r<a)return k;}
    return "normal";
  };

  function checkAchievements(){
    for(const a of ACHIEVEMENTS){
      if(!S.achievements[a.id] && a.ok()){
        S.achievements[a.id]=true; awardCoins(a.coins);
        if(!S.titles.includes(a.title)) S.titles.push(a.title);
        toast(`🏆 Conquista: ${a.name}! +💰${money(a.coins)} · Título: ${a.title}`);
        beep(1000,.22,"triangle");
      }
    }
  }
  const handleBase = handle;
  handle = function(m){
    if(m.t==="bankState"){ communityBank=m.amount||0; renderMPExtra(); return; }
    if(m.t==="bankReward"){ toast(`🏗️ Projeto comunitário concluído! A recompensa entrou na carteira da equipe.`); updateUI(); return; }
    handleBase(m);
    if(m.t==="got"){
      progressMission("harvest",1);
      if(m.mut!=="normal") progressMission("mutation",1);
      const pet=activePet(); if(pet){ pet.xp=(pet.xp||0)+5; if(pet.xp>=100){ pet.xp-=100; pet.level=Math.min(5,(pet.level||1)+1); toast(`${PETS.find(p=>p.id===pet.kind)?.emoji||"🐾"} ${pet.name} subiu para o nível ${pet.level}!`); } }
      checkAchievements();
    }
  };
  const sellKeysBase = sellKeys;
  sellKeys = function(keys){
    const before=S.stats.sold; sellKeysBase(keys);
    const sold=S.stats.sold-before; if(sold>0){ progressMission("sell",sold); checkAchievements(); }
  };
  const deliverBase = deliver;
  deliver = function(id){ const before=S.stats.orders; deliverBase(id); if(S.stats.orders>before){ progressMission("order",1); checkAchievements(); } };
  const buySeedBase = buySeed;
  buySeed = function(c,n){
    const crop=CROPS[c];
    if(crop&&crop.biome&&(!S.unlockedBiomes.includes(crop.biome)||S.activeBiome!==crop.biome)){ toast(`Essa semente só pode ser comprada no bioma ${BIOMES[crop.biome]?.name||crop.biome} desbloqueado e selecionado.`); return false; }
    return buySeedBase(c,n);
  };
  function applyFertilizerToTile(type,index,from="host"){
    const tile=F.t[index],definition=FERTILIZERS[type];
    if(!definition||!tile||!tile.crop||tile.stage>=3){toast("Escolha uma planta que ainda esteja crescendo.");return false;}
    if((S.fertilizers?.[type]||0)<1){toast(`Você não tem ${definition.name.toLowerCase()}.`);return false;}
    if(type==="mutation"&&tile.mut!=="normal"){toast("Use o fertilizante de mutação em uma planta que ainda não tenha mutação.");return false;}
    const saver=Math.min(.3,(S.upgrades?.fertilizerSaver||0)*.03);
    if(Math.random()>=saver)S.fertilizers[type]--;else toast("🧪 Composto econômico preservou o fertilizante!");
    if(type==="growth"){
      tile.prog=Math.min(tile.grow,tile.prog+(tile.grow-tile.prog)*.5);
      if(tile.prog>=tile.grow){tile.stage=3;tile.rdy=Date.now();}else tile.stage=tile.prog>=tile.grow/2?2:1;
    }else if(type==="mutation"){
      if(tile.mut==="normal"){
        const candidate=rollMut(index);
        if(candidate!=="normal")tile.mut=candidate;
        else if(Math.random()<.22){tile.mut=wpick([["gold",35],["rainbow",10],["frozen",20],["electric",20],["giant",15]]);}
      }else{toast("A planta já possui uma mutação; o fertilizante foi aplicado sem substituir sua mutação.");}
    }else if(type==="harvest"){
      tile.fertExtraChance=Math.max(Number(tile.fertExtraChance)||0,.35);
    }else if(type==="irrigation"){
      tile.fertGrowth=Math.max(Number(tile.fertGrowth)||1,1.25);
    }
    fertilizerMode=false;
    if(typeof progressMission==="function")progressMission("fertilize",1);
    renderFarm();broadcastFarm();updateHud();updateUI();save();
    toast(`${definition.emoji} ${definition.name} aplicado: ${definition.desc}`);
    return true;
  }
  const clickTileBase = clickTile;
  clickTile = function(i){
    if(fertilizerMode){
      const type=String(fertilizerMode);fertilizerMode=false;
      if(role==="client")return sendRoomCommand("fertilize",{index:i,type});
      applyFertilizerToTile(type,i,"host");return;
    }
    if(placingStructure){
      if(role==="client"){ toast("Estruturas só podem ser colocadas na fazenda do host."); placingStructure=null; return; }
      if(F.t[i]&&F.t[i].crop&&placingStructure!=="irrigator"){ toast("Somente o irrigador pode ficar sobre uma planta."); return; }
      if(S.structures.some(o=>o.x===i%F.w&&o.y===Math.floor(i/F.w))){ toast("Já existe uma estrutura nesse local."); return; }
      S.structures.push({type:placingStructure,x:i%F.w,y:Math.floor(i/F.w)});
      S.structureItems[placingStructure]=Math.max(0,(S.structureItems[placingStructure]||0)-1);
      toast(`${STRUCTURES[placingStructure].name} colocado!`); placingStructure=null; renderFarm(); updateUI(); save(); return;
    }
    const before=S.stats.planted;
    if(F.t[i]&&F.t[i].crop===null&&sel&&CROPS[sel]?.biome&&S.activeBiome!==CROPS[sel].biome){ toast(`Essa planta só cresce no bioma ${BIOMES[CROPS[sel].biome]?.name||CROPS[sel].biome}.`); return; }
    clickTileBase(i);
    if(S.stats.planted>before){ progressMission("plant",1); }
  };
  const clickTileWithPlacement = clickTile;
  clickTile=function(i){
    const x=i%F.w,y=Math.floor(i/F.w);
    if(placingStructure==="remove"){
      const idx=S.structures.findIndex(o=>o.x===x&&o.y===y);
      if(idx<0){toast("Não há irrigador neste canteiro.");return;}
      const [removed]=S.structures.splice(idx,1);
      S.structureItems[removed.type]=(S.structureItems[removed.type]||0)+1;
      placingStructure=null; toast(`${STRUCTURES[removed.type]?.name||"Equipamento"} voltou ao inventário.`); renderFarm(); updateUI(); save(); return;
    }
    if(!placingStructure&&!F.t[i]?.crop&&hasStructureAt(x,y)){toast("Este espaço já possui um irrigador. Remova-o antes de plantar.");return;}
    return clickTileWithPlacement(i);
  };
  function hasStructureAt(x,y){ return S.structures.some(o=>o.x===x&&o.y===y); }
  const renderTileBase = renderTile;
  renderTile = function(i){
    renderTileBase(i);
    const tile=tiles[i]; if(!tile) return;
    const st=S.structures.find(o=>o.x===i%F.w&&o.y===Math.floor(i/F.w));
    if(st){ const icon=document.createElement("span"); icon.className="structure-mark structure-"+st.type; icon.textContent=STRUCTURES[st.type]?.emoji||"🏡"; tile.appendChild(icon); }
  };
  const updateUIBase = updateUI;
  updateUI = function(){
    const current=tab;
    const extras=["pets","skills","biomes","workshop","missions","rebirth"];
    if(extras.includes(tab)) tab="shop";
    updateUIBase();
    tab=current;
    if(current==="pets") renderPets();
    else if(current==="skills") renderSkills();
    else if(current==="rebirth") renderRebirth();
    else if(current==="biomes") renderBiomes();
    else if(current==="workshop") renderWorkshop();
    else if(current==="missions"){renderMissions();}
    if(current==="shop"){$("tab-shop").insertAdjacentHTML("beforeend",`<h3>🔥 Frutas em alta e clima</h3>${$("tab-market").innerHTML}`);}
    if(current==="book"){renderBiomes();$("tab-book").insertAdjacentHTML("beforeend",`<h3>🗺️ Biomas descobertos</h3>${$("tab-biomes").innerHTML}`);}
    if(current==="mp") renderMPExtra();
    const pet=activePet(), buddy=$("petBuddy"); if(buddy){buddy.textContent=pet?(PETS.find(p=>p.id===pet.kind)?.emoji||"🐾"):"";buddy.classList.toggle("hidden",!pet);buddy.title=pet?`${pet.name} · nível ${pet.level||1}`:"";}
  };

  function buyEgg(tier){
    if(S.petEgg){ toast("Você já tem um ovo incubando."); return; }
    const cost=tier==="rare"?2500:500;
    if(S.coins<cost){ toast("Moedas insuficientes!"); return; }
    S.coins-=cost; S.petEgg={tier,hatchAt:Date.now()+(tier==="rare"?60000:30000)};
    toast("🥚 Ovo colocado na incubadora! Volte quando estiver pronto."); beep(500); updateUI(); save();
  }
  function hatchEgg(){
    if(!S.petEgg||Date.now()<S.petEgg.hatchAt) return;
    const pool=PETS.map(p=>[p.id,p.weight*(S.petEgg.tier==="rare"?(p.id==="owl"?4:1):1)]);
    const kind=wpick(pool), def=PETS.find(p=>p.id===kind);
    const pet={id:`pet-${Date.now()}-${Math.floor(Math.random()*9999)}`,kind,name:def.name,level:1,xp:0};
    S.pets.push(pet); S.petEgg=null;
    if(!S.equippedPet) S.equippedPet=pet.id;
    toast(`${def.emoji} Seu ovo chocou: ${def.name}!`); beep(1100,.35,"triangle"); checkAchievements(); updateUI(); save();
  }
  function equipPet(id){
    if(S.equippedPet===id){ S.equippedPet=null; toast("Pet desequipado."); }
    else if(S.pets.some(p=>p.id===id)){ S.equippedPet=id; toast(`${S.pets.find(p=>p.id===id).name} equipado!`); }
    updateUI(); save();
  }
  function renderPets(){
    const egg=S.petEgg?`<div class="item"><span>🥚 Ovo ${S.petEgg.tier==="rare"?"raro":"comum"}<br><small>${Math.max(0,Math.ceil((S.petEgg.hatchAt-Date.now())/1000))}s para chocar</small></span><b>Incubando</b></div>`:"";
    const list=S.pets.map(p=>{ const d=PETS.find(x=>x.id===p.kind); return `<div class="item"><span>${petFace(d)} <b>${esc(p.name)}</b> · Nv ${p.level||1}<br><small>${d.ability} · XP ${p.xp||0}/100</small></span><button class="small" data-a="petEquip" data-id="${p.id}">${S.equippedPet===p.id?"Desequipar":"Equipar"}</button></div>`; }).join("");
    $("tab-pets").innerHTML=`<h3>🐾 Pets ajudantes</h3><p class="hint">Equipe um pet por vez. Pets ganham experiência quando você colhe.</p><div class="item"><span>🥚 Ovo comum<br><small>Abelha, cachorro, sapo ou coruja.</small></span><button class="small" data-a="egg" data-tier="common" ${S.petEgg||S.coins<500?"disabled":""}>Comprar · 💰500</button></div><div class="item"><span>🥚 Ovo raro<br><small>Maior chance de encontrar uma coruja.</small></span><button class="small" data-a="egg" data-tier="rare" ${S.petEgg||S.coins<2500?"disabled":""}>Comprar · 💰2.500</button></div>${egg}<h3>Seus pets (${S.pets.length})</h3>${list||"<p>Você ainda não tem pets.</p>"}`;
  }
  function upgradeSkill(k){
    if(!SKILLS[k]||S.skillPoints<1||S.skills[k]>=10){ toast("Pontos insuficientes ou habilidade no máximo."); return; }
    S.skills[k]++; S.skillPoints--; toast(`${SKILLS[k].name} melhorado para o nível ${S.skills[k]}!`); beep(700); updateUI(); save();
  }
  function resetSkills(){
    const spent=Object.values(S.skills).reduce((a,b)=>a+b,0), cost=spent*1000;
    if(!spent){ toast("Você ainda não gastou pontos."); return; }
    if(S.coins<cost){ toast(`Redefinir custa 💰${money(cost)}.`); return; }
    if(!confirm(`Redefinir habilidades por 💰${money(cost)}?`)) return;
    S.coins-=cost; S.skillPoints+=spent; S.skills=Object.fromEntries(Object.keys(SKILLS).map(k=>[k,0])); updateUI(); save();
  }
  function renderSkills(){
    $("tab-skills").innerHTML=`<h3>🌳 Árvore de habilidades</h3><p>⭐ Pontos disponíveis: <b>${S.skillPoints}</b></p>`+Object.entries(SKILLS).map(([k,v])=>`<div class="item"><span>${v.emoji} <b>${v.name}</b> · Nv ${S.skills[k]}/10<br><small>${v.desc}</small></span><button class="small" data-a="skill" data-k="${k}" ${S.skillPoints<1||S.skills[k]>=10?"disabled":""}>Melhorar</button></div>`).join("")+`<p class="hint">Cada nível do jogador concede 3 pontos, permitindo completar toda a árvore. A redefinição custa 1.000 moedas por ponto já gasto.</p><button class="small danger" data-a="resetSkills">Redefinir habilidades</button>`;
  }
  function rebirthChecks(){
    const count=Math.max(0,Number(S.rebirths)||0);
    const stages=[
      {level:16,size:2,coins:12000,orders:2,biomes:2,skills:1,skillLv:2},
      {level:28,size:3,coins:150000,orders:8,biomes:3,skills:2,skillLv:3},
      {level:38,size:4,coins:600000,orders:18,biomes:5,skills:4,skillLv:5},
      {level:45,size:5,coins:2500000,orders:35,biomes:7,skills:7,skillLv:7},
      {level:56,size:7,coins:10000000,orders:60,biomes:10,skills:10,skillLv:10}
    ];
    const g=count<5?stages[count]:(()=>{const extra=count-5;return {level:56,size:7,coins:Math.round(15000000*Math.pow(1.55,extra)),orders:Math.round(80*Math.pow(1.25,extra)),biomes:10,skills:10,skillLv:10};})();
    const unlocked=(S.unlockedBiomes||[]).length;
    const skillCount=Object.keys(SKILLS).filter(k=>(S.skills[k]||0)>=g.skillLv).length;
    const currentDim=DIMS[Math.min(S.size,DIMS.length-1)];
    const targetDim=DIMS[g.size];
    return [
      {id:"level",label:`Alcançar nível ${g.level}`,ok:S.level>=g.level,progress:`${S.level}/${g.level}`},
      {id:"size",label:`Expandir até ${targetDim[0]}×${targetDim[1]}`,ok:S.size>=g.size,progress:`${currentDim[0]}×${currentDim[1]} / ${targetDim[0]}×${targetDim[1]}`},
      {id:"coins",label:`Ter ${money(g.coins)} moedas`,ok:S.coins>=g.coins,progress:`${money(S.coins)}/${money(g.coins)}`},
      {id:"orders",label:`Completar ${g.orders} encomendas`,ok:S.stats.orders>=g.orders,progress:`${S.stats.orders}/${g.orders}`},
      {id:"biomes",label:`Desbloquear ${g.biomes} biomas`,ok:unlocked>=g.biomes,progress:`${unlocked}/${g.biomes}`},
      {id:"skills",label:`Melhorar ${g.skills} habilidades até nível ${g.skillLv}`,ok:skillCount>=g.skills,progress:`${skillCount}/${g.skills}`}
    ];
  }
  function renderRebirth(){
    const checks=rebirthChecks(),count=Math.max(0,Number(S.rebirths)||0),ready=checks.every(x=>x.ok),pct=Math.round(checks.filter(x=>x.ok).length/checks.length*100);
    const labels=["Primeiro renascimento: objetivo inicial e alcançável; libera sementes épicas.","Segundo: objetivo intermediário; libera sementes lendárias.","Terceiro: objetivo avançado; libera as cinco sementes míticas mais baratas.","Quarto: objetivo difícil; libera as quinze sementes míticas mais baratas.","Quinto: grande objetivo de temporada; libera todas as sementes míticas."];
    const label=count<5?labels[count]:"Todas as sementes míticas estão liberadas. Os próximos renascimentos liberam raridades Celestial, Divina, Suprema e Secreta, com requisitos progressivamente maiores.";
    $("tab-rebirth").innerHTML=`<h3>♻️ Renascimento #${count+1}</h3><div class="rebirth-hero"><div class="rebirth-emblem">♻️</div><div><b>Próximo rebirth #${count+1}</b><small>${label}</small></div></div><div class="rebirth-progress"><i style="width:${pct}%"></i></div><b>${checks.filter(x=>x.ok).length}/${checks.length} requisitos</b>${checks.map(x=>`<div class="item rebirth-check"><span>${x.ok?"✅":"🔒"} ${x.label}</span><small>${x.progress}</small></div>`).join("")}<h4>✨ Bônus permanentes acumulados</h4><div class="rebirth-boosts"><span>💰 +${count*3}% vendas</span><span>⭐ +${count*5}% XP</span><span>🌱 +${count*2}% crescimento</span></div><p class="hint">O rebirth reinicia a partida como um novo jogo: nível, dinheiro, sementes, frutas, plantas, encomendas, pets, biomas e melhorias são apagados. Apenas rebirths e bônus permanentes permanecem. Não existe limite total de renascimentos.</p>${role!=="client"?`<button class="rebirth-button" data-a="rebirth" ${ready?"":"disabled"}>♻️ Fazer rebirth #${count+1}</button>`:'<p class="hint">Somente o host pode fazer o rebirth da fazenda compartilhada.</p>'}`;
  }
  function performRebirth(){
    if(role==="client"){toast("Somente o host pode fazer o rebirth da fazenda compartilhada.");return;}
    const checks=rebirthChecks(),missing=checks.filter(x=>!x.ok);
    if(missing.length){toast("Ainda faltam requisitos para o rebirth.");return;}
    const nextCount=(Number(S.rebirths)||0)+1;
    if(!confirm(`Fazer o REBIRTH #${nextCount}?\n\nToda a temporada será reiniciada. Você manterá apenas o contador de rebirths e os bônus permanentes (+3% venda, +5% XP e +2% crescimento por renascimento).`))return;
    const keep={name:S.name,color:S.color,sfx:S.sfx,reduce:S.reduce,rebirths:nextCount};
    const fresh=defState();
    for(const [k,v] of Object.entries(EXTRA_DEFAULTS))fresh[k]=JSON.parse(JSON.stringify(v));
    fresh.skills=Object.fromEntries(Object.keys(SKILLS).map(k=>[k,0]));fresh.skillPoints=0;
    fresh.structureItems=Object.fromEntries(Object.keys(STRUCTURES).map(k=>[k,0]));
    Object.assign(fresh,keep,{v:VER,tutorialSeen:!!S.tutorialSeen,tut:1});
    for(const key of Object.keys(S))delete S[key];Object.assign(S,fresh);
    F=newFarm(DIMS[0][0],DIMS[0][1]);ownFarm=F;sel=null;
    wk="sun";wLeft=0;nextW=60000;mk={crop:null,left:0};nextM=120000;
    if(activeVendor){activeVendor=null;eventButton?.classList.add("hidden");}
    communityBank=0;nextVendorAt=Date.now()+VENDOR_INTERVAL;lastDogCoin=Date.now()+60000;
    if(role==="host")broadcast({t:"rebirthReset",rebirths:nextCount});
    for(const id of Object.keys(book))delete book[id];
    for(const id of Object.keys(players)){book[id]={cb:0,hc:0,fz:0};players[id]=Object.assign(players[id],{lv:1,coins:S.coins,hv:0,title:""});}
    book.host=book.host||{cb:0,hc:0,fz:0};
    S.orders=[];while(S.orders.length<3)genOrder();ensureMissions();ensureWeeklyMissions();applyBiomeTheme("garden");
    document.body.classList.remove("frenzy","w-rain","w-storm","w-snow","w-fog","w-rainbow","w-meteor");document.body.classList.add("w-sun");
    buildGrid();renderFarm();updateHud();updateUI();if(role==="host")publishSharedState();else save();
    toast(`♻️ Rebirth #${nextCount} concluído! Seus bônus permanentes aumentaram.`);
  }
  actions.rebirth=performRebirth;
  function unlockBiome(id){
    const b=BIOMES[id]; if(!b)return;
    if(S.unlockedBiomes.includes(id)){ S.activeBiome=id; applyBiomeTheme(id); toast(`${b.name} selecionada!`); updateUI(); save(); return; }
    if(S.level<b.level){ toast(`Requer nível ${b.level}.`); return; }
    if(S.coins<b.cost){ toast("Moedas insuficientes!"); return; }
    S.coins-=b.cost; S.unlockedBiomes.push(id); S.activeBiome=id;
    applyBiomeTheme(id);
    toast(`${b.emoji} ${b.name} desbloqueada!`); checkAchievements(); updateUI(); save();
  }
  function renderBiomes(){
    $("tab-biomes").innerHTML=`<h3>🗺️ Biomas</h3><p class="hint">Cada bioma compartilha o progresso do jogador, mas tem vantagens e sementes próprias.</p>`+Object.entries(BIOMES).sort((a,b)=>a[1].level-b[1].level||a[1].cost-b[1].cost).map(([id,b])=>{
      const unlocked=S.unlockedBiomes.includes(id), active=S.activeBiome===id;
      return `<div class="item"><span>${b.emoji} <b>${b.name}</b>${active?" · ATIVO":""}<br><small>${b.desc}<br>Nível ${b.level} · ${unlocked?"Desbloqueado":"💰"+money(b.cost)}</small></span><button class="small" data-a="biome" data-id="${id}" ${!unlocked&&(S.level<b.level||S.coins<b.cost)?"disabled":""}>${active?"Selecionado":unlocked?"Visitar":"Desbloquear"}</button></div>`;
    }).join("")+`<h3>🌱 Dica de exploração</h3><p>Cada bioma tem sementes exclusivas. Desbloqueie-o, selecione-o e visite a Loja para comprar suas plantas especiais.</p>`;
  }
  function buyStructure(type){
    const d=STRUCTURES[type]; if(!d)return;
    if(S.coins<d.cost){ toast("Moedas insuficientes!"); return; }
    S.coins-=d.cost; S.structureItems[type]=(S.structureItems[type]||0)+1;
    toast(type==="irrigator"?`${d.name} comprado! Você pode posicioná-lo sobre uma planta ou em um canteiro vazio.`:`${d.name} comprado! Escolha um canteiro vazio para posicionar.`); placingStructure=type; updateUI(); save();
  }
  function placeStructure(type){ if((S.structureItems[type]||0)<1){toast("Você não possui esse item.");return;} placingStructure=type; toast(type==="irrigator"?"Clique em qualquer canteiro, inclusive em cima de uma planta, para colocar o irrigador.":`Clique em um canteiro vazio para colocar ${STRUCTURES[type].name}.`); }
  function hasItems(c,q){ return have(c)>=q; }
  function consumeItems(c,q){
    const keys=Object.keys(S.items).filter(k=>parseKey(k).c===c).sort((a,b)=>unitValue(a)-unitValue(b));
    let left=q;
    for(const k of keys){ const take=Math.min(left,S.items[k]); S.items[k]-=take; left-=take; if(S.items[k]<=0) delete S.items[k]; if(!left) break; }
    return left===0;
  }
  function startRecipe(id){
    const r=RECIPES[id]; if(!r||S.level<r.level){ toast(`Receita requer nível ${r?.level||1}.`); return; }
    if(!Object.entries(r.inputs).every(([c,q])=>hasItems(c,q))){ toast("Você não possui os ingredientes necessários."); return; }
    Object.entries(r.inputs).forEach(([c,q])=>consumeItems(c,q));
    S.jobs.push({id:`job-${Date.now()}-${Math.random()}`,recipe:id,ends:Date.now()+r.time});
    toast(`${r.name} começou a ser produzido!`); beep(500); updateUI(); save();
  }
  function finishJobs(){
    const now=Date.now(), done=S.jobs.filter(j=>j.ends<=now); if(!done.length)return;
    S.jobs=S.jobs.filter(j=>j.ends>now);
    for(const j of done){ const r=RECIPES[j.recipe]; addItem(r.output,"normal",1); progressMission("craft",1); toast(`✅ Produção concluída: ${r.name}!`); }
    updateUI(); save();
  }
  const unitValueBase=unitValue;
  unitValue=function(k){
    const {c,m,x}=parseKey(k); if(GOODS[c]) return Math.round(GOODS[c].sell*MUT[m].x*x*sellMul());
    return unitValueBase(k);
  };
  // A mochila aceita tanto culturas quanto produtos processados.
  renderBag=function(){
    const ks=Object.keys(S.items).sort((a,b)=>unitValue(b)-unitValue(a));
    const crops=(ks.map(k=>{ const {c,m,x}=parseKey(k), cr=CROPS[c]||GOODS[c]; if(!cr)return "";
      return `<div class="item"><span>${cropIcon(cr,26)}${MUT[m].i} ${esc(cr.n)}${m!=="normal"?" "+MUT[m].n:""} x${S.items[k]}<br><small>${itemFactorLabel(x)} · 💰${money(unitValue(k))} cada</small></span><button class="small" data-a="sell" data-k="${k}">Vender</button></div>`; }).join("")||"<p>Vazia.</p>");
    const seeds=Object.keys(S.seeds).filter(c=>S.seeds[c]>0&&CROPS[c]).sort((a,b)=>CROPS[a].seed-CROPS[b].seed).map(c=>`<div class="item"><span>${seedIcon(CROPS[c],26)} ${esc(CROPS[c].n)} · x${S.seeds[c]}</span><button class="small" data-a="sel" data-c="${c}">Selecionar</button></div>`).join("")||"<p>Nenhuma semente.</p>";
    const fertilizers=Object.entries(FERTILIZERS).map(([type,f])=>{const count=Number(S.fertilizers?.[type])||0;return count>0?`<div class="item"><span>${f.emoji} <b>${f.name}</b> · x${count}<br><small>${f.desc}</small></span><button class="small" data-a="fertilizerMode" data-type="${type}">Usar</button></div>`:"";}).join("")||"<p>Nenhum fertilizante. Compre na Oficina.</p>";
    $("tab-bag").innerHTML=`<h3>🎒 Colheita (${invTotal()})</h3>${crops}<h3>🌰 Sementes</h3>${seeds}<h3>🧪 Fertilizantes</h3>${fertilizers}`;
  };
  function renderWorkshop(){
    const structures=Object.entries(STRUCTURES).map(([k,d])=>`<div class="item"><span>${d.emoji} <b>${d.name}</b> · ${d.desc}<br><small>Em estoque: ${S.structureItems[k]||0} · 💰${money(d.cost)}</small></span><span class="btns"><button class="small" data-a="structureBuy" data-k="${k}" ${S.coins<d.cost?"disabled":""}>Comprar</button><button class="small" data-a="structurePlace" data-k="${k}" ${(S.structureItems[k]||0)<1?"disabled":""}>Colocar</button></span></div>`).join("");
    const removeIrrigator=`<button class="small danger" data-a="structureRemoveMode" ${S.structures.length?"":"disabled"}>🧹 Remover irrigador da fazenda</button>`;
    const recipes=Object.entries(RECIPES).map(([k,r])=>`<div class="item"><span>${r.emoji} <b>${r.name}</b><br><small>${Object.entries(r.inputs).map(([c,q])=>`${CROPS[c].e} x${q}`).join(" + ")} · ${Math.ceil(r.time/1000)}s · requer nv ${r.level}</small></span><button class="small" data-a="recipe" data-k="${k}" ${S.level<r.level||!Object.entries(r.inputs).every(([c,q])=>hasItems(c,q))?"disabled":""}>Produzir</button></div>`).join("");
    const jobs=S.jobs.map(j=>`<div class="item"><span>${RECIPES[j.recipe].emoji} ${RECIPES[j.recipe].name}<br><small>${Math.max(0,Math.ceil((j.ends-Date.now())/1000))}s restantes</small></span><b>Em produção</b></div>`).join("");
    const fertilizerCards=Object.entries(FERTILIZERS).map(([type,f])=>{const count=Number(S.fertilizers?.[type])||0,cost5=f.cost*5;return `<div class="item fertilizer-card"><span>${f.emoji} <b>${f.name}</b> · x${count}<br><small>${f.desc}</small></span><span class="btns"><button class="small" data-a="fertBuy" data-type="${type}" data-qty="1" ${S.coins<f.cost?"disabled":""}>Comprar 1 · 💰${money(f.cost)}</button><button class="small" data-a="fertBuy" data-type="${type}" data-qty="5" ${S.coins<cost5?"disabled":""}>Comprar 5 · 💰${money(cost5)}</button><button class="small" data-a="fertilizerMode" data-type="${type}" ${count<1?"disabled":""}>Usar</button></span></div>`;}).join("");
    $("tab-workshop").innerHTML=`<h3>🏭 Oficina e equipamentos</h3><p class="hint">Todos os produtos da oficina têm efeitos funcionais. Escolha um fertilizante e clique em uma planta em crescimento para aplicá-lo. O irrigador pode ser colocado em um canteiro vazio ou sobre uma planta.</p><h3>🧪 Fertilizantes funcionais</h3>${fertilizerCards}${structures}${removeIrrigator}<h3>⚙️ Máquinas de produção</h3><p class="hint">Transforme colheitas em produtos de maior valor.</p>${recipes}<h3>⏳ Produções ativas</h3>${jobs||"<p>Nenhuma produção em andamento.</p>"}`;
  }
  function claimMission(id){
    const m=S.missions.find(x=>x.id===id)||S.weeklyMissions.find(x=>x.id===id);
    if(!m||m.claimed||m.progress<m.target)return;
    m.claimed=true; awardCoins(m.reward); addXp(m.xp);
    toast(`Missão concluída! +💰${money(m.reward)} +${m.xp} XP`); beep(900,.2); updateUI(); save();
  }
  function spinDaily(){
    if(S.lastDailySpin===dayKey()){ toast("Você já girou a roleta hoje. Volte amanhã!"); return; }
    const rewards=[ ["coins",500,35],["coins",1200,25],["coins",3000,12],["xp",250,15],["fertilizer",1,8],["seed",1,4],["rareSeed",1,1] ];
    const r=wpick(rewards.map(x=>[x,x[2]])); S.lastDailySpin=dayKey();
    if(r[0]==="coins") awardCoins(r[1]);
    else if(r[0]==="xp") addXp(r[1]);
    else if(r[0]==="fertilizer") S.fertilizers.growth=(S.fertilizers.growth||0)+1;
    else if(r[0]==="seed"){ const c=rnd(eligibleCrops()); S.seeds[c.id]=(S.seeds[c.id]||0)+1; }
    else if(r[0]==="rareSeed"){ const eligible=eligibleCrops().filter(c=>c.r==="legendary"); const pool=eligible.length?eligible:eligibleCrops().filter(c=>c.r==="epic"); const c=pool.length?rnd(pool):null; if(c) S.seeds[c.id]=(S.seeds[c.id]||0)+1; }
    const labels={coins:`💰${money(r[1])}`,xp:`⭐${r[1]} XP`,fertilizer:"⚡ Fertilizante de crescimento",seed:"🌱 Semente aleatória",rareSeed:"✨ Semente lendária"};
    toast(`🎡 Roleta diária: ${labels[r[0]]}!`); beep(1100,.35,"triangle"); updateUI(); save();
  }
  function selectTitle(title){
    if(title!==""&&!S.titles.includes(title)){ toast("Você ainda não desbloqueou esse título."); return; }
    S.activeTitle=title; toast(title?`Título equipado: ${title}`:"Título removido."); updateUI(); save();
  }
  function updateQuickGoal(){
    const el=$("quickGoal");if(!el)return;
    const target=(S.missions||[]).find(m=>!m.claimed&&(Number(m.progress)||0)<m.target);
    el.textContent=target?`🎯 Meta de hoje: ${target.name} · ${Math.min(target.target,Number(target.progress)||0)}/${target.target}`:"🎯 Metas diárias concluídas! Continue evoluindo sua fazenda.";
  }
  function renderMissions(){
    const makeMission=m=>`<div class="mission-row"><span><b>${esc(m.name)}</b><br><small>${esc(m.desc)} · ${Math.min(m.target,Number(m.progress)||0)}/${m.target}<br>Recompensa: 💰${money(m.reward)} + ${m.xp} XP</small><span class="prog"><i style="width:${Math.min(100,(Number(m.progress)||0)/m.target*100)}%"></i></span></span><button class="small" data-a="missionClaim" data-id="${m.id}" ${m.claimed||m.progress<m.target?"disabled":""}>${m.claimed?"Resgatada":"Resgatar"}</button></div>`;
    const missionHtml=S.missions.map(makeMission).join("");
    const weeklyHtml=WEEKLY_MISSION_GROUPS.map(group=>{const rows=S.weeklyMissions.filter(m=>m.group===group.name);const complete=rows.filter(m=>m.claimed).length;return `<details class="mission-group"><summary>${esc(group.name)} · ${complete}/${rows.length} resgatadas</summary>${rows.map(makeMission).join("")}</details>`;}).join("");
    const ach=ACHIEVEMENTS.map(a=>`<div class="item"><span><b>${S.achievements[a.id]?"🏆":"🔒"} ${a.name}</b><br><small>${a.desc}${S.achievements[a.id]?" · Título: "+a.title:""}</small></span><b>${S.achievements[a.id]?"Concluída":"Pendente"}</b></div>`).join("");
    const titleOptions=["",...S.titles].map(t=>`<option value="${esc(t)}" ${S.activeTitle===t?"selected":""}>${t?"["+esc(t)+"]":"Sem título"}</option>`).join("");
    $("tab-missions").innerHTML=`<h3>📋 Missões diárias · ${S.missions.length}</h3><p class="hint">Desafios diários de dificuldade moderada. Renovam-se a cada dia.</p>${missionHtml}<h3>🗓️ Missões semanais · ${S.weeklyMissions.length}</h3><p class="hint">70 desafios bem mais difíceis, separados por categoria e com metas crescentes. Renovam-se na segunda-feira.</p>${weeklyHtml}<h3>🎡 Roleta diária</h3><div class="item"><span>Gire uma vez por dia e ganhe moedas, XP, fertilizantes ou sementes.</span><button class="small" data-a="spin" ${S.lastDailySpin===dayKey()?"disabled":""}>${S.lastDailySpin===dayKey()?"Volte amanhã":"Girar grátis"}</button></div><h3>🏆 Conquistas</h3>${ach}<h3>🏷️ Título no chat</h3><div class="item"><span>Escolha um título já desbloqueado.</span><span class="btns"><select id="titleSelect">${titleOptions}</select><button class="small" data-a="titleApply">Aplicar</button></span></div>`;
    const select=$("titleSelect"); if(select) select.value=S.activeTitle||"";updateQuickGoal();
  }
  function renderMPExtra(){const el=$("mpExtra");if(!el)return;const list=Object.values(players).map(p=>`<div class="item"><span>👤 ${esc(p.name||"Jogador")} · Nv ${p.lv||1}</span><b>💰${money(S.coins)}</b></div>`).join("");el.innerHTML=`<h3>👥 Participantes da fazenda</h3>${list||"<p class='hint'>Nenhum participante conectado.</p>"}<p class="hint">Todos compartilham o mesmo saldo, inventário e canteiro. A fazenda compartilhada mantém a mesma progressão para todos os participantes.</p>`;}
  const hostApplyBase=hostApply;
  hostApply=function(m){
    if(m.t==="bank"){
      const amount=Math.max(0,Math.min(500,+m.amount||0)); communityBank+=amount; broadcast({t:"bankState",amount:communityBank});
      if(communityBank>=10000){ communityBank=0; awardCoins(500); for(const [id,c] of Object.entries(conns)){ if(c.open)c.send({t:"bankReward",coins:500}); } broadcast({t:"bankState",amount:communityBank}); toast("🏗️ Meta comunitária concluída! Você recebeu 500 moedas."); }
      return;
    }
    hostApplyBase(m);
  };

  // Ações adicionais conectam as novas abas aos sistemas de jogo.
  actions.egg=d=>buyEgg(d.tier);
  actions.petEquip=d=>equipPet(d.id);
  actions.skill=d=>upgradeSkill(d.k);
  actions.resetSkills=resetSkills;
  actions.biome=d=>unlockBiome(d.id);
  actions.structureBuy=d=>buyStructure(d.k);
  actions.structurePlace=d=>placeStructure(d.k);
  actions.recipe=d=>startRecipe(d.k);
  actions.fertilizerMode=d=>{const type=FERTILIZERS[String(d.type||"")];if(!type)return;if((S.fertilizers?.[String(d.type)]||0)<1){toast(`Você não tem ${type.name.toLowerCase()}.`);return;}fertilizerMode=String(d.type);toast(`Clique em uma planta em crescimento para aplicar ${type.name}.`);};
  actions.missionClaim=d=>claimMission(d.id);
  actions.spin=spinDaily;
  actions.titleApply=()=>selectTitle($("titleSelect")?.value||"");
  actions.contribute=d=>{
    const amount=Math.max(0,Math.min(500,+d.value||0));
    if(S.coins<amount){toast("Moedas insuficientes!");return;}
    if(role==="solo"){toast("Entre em uma sala para contribuir com o banco.");return;}
    S.coins-=amount;
    const m={t:"bank",amount,from:myId};
    if(role==="client"&&hostConn&&hostConn.open) hostConn.send(m); else hostApply(m);
    updateUI(); save();
  };

  // Vendedores itinerantes: intervalo de seis minutos; o host gera uma oferta compartilhada.
  const eventButton=$("randomEvent");const VENDOR_INTERVAL=360000,VENDOR_DURATION=75000;let activeVendor=null,nextVendorAt=Date.now()+VENDOR_INTERVAL;
  function vendorCropPool(){return eligibleCrops();}
  function showVendorButton(){if(!eventButton||!activeVendor)return;eventButton.textContent=activeVendor.evil?"👿 VENDEDOR MALIGNO — clique":"🧙 VENDEDOR MISTERIOSO — clique";eventButton.classList.remove("hidden");eventButton.style.left="50%";eventButton.style.top="12px";eventButton.style.transform="translateX(-50%)";}
  function hideVendorButton(){eventButton?.classList.add("hidden");}
  function despawnVendor(){activeVendor=null;hideVendorButton();if(role==="host")broadcast({t:"vendorGone"});closeVendor();}
  function spawnVendor(){
    if(!eventButton||document.hidden||activeVendor||role==="client")return;
    const pool=vendorCropPool().filter(c=>cropUnlocked(c));
    const prizePool=pool.filter(c=>unitValue(`${c.id}|normal|1.00`)>8000).sort((a,b)=>unitValue(`${a.id}|normal|1.00`)-unitValue(`${b.id}|normal|1.00`));
    const evil=prizePool.length>0&&Math.random()<.25;
    const normalOffers=pool.slice().sort(()=>Math.random()-.5).slice(0,3).map(c=>c.id);
    const good=evil?prizePool[0]:(pool.slice().sort((a,b)=>a.seed-b.seed)[0]||CROPS.carrot);
    activeVendor={id:`vendor-${Date.now()}-${Math.floor(Math.random()*1e6)}`,evil,ends:Date.now()+VENDOR_DURATION,offers:normalOffers,goodCrop:good.id,evilCost:8000};
    showVendorButton();broadcast({t:"vendorSpawn",vendor:activeVendor});toast(evil?"👿 Um vendedor maligno apareceu!":"🧙 Um vendedor misterioso chegou!");
    setTimeout(()=>{if(activeVendor&&Date.now()>=activeVendor.ends)despawnVendor();},VENDOR_DURATION+1500);
  }
  function closeVendor(){$("vendorModal")?.classList.add("hidden");}
  function openVendor(){
    if(!activeVendor||Date.now()>activeVendor.ends){despawnVendor();return;}
    const v=activeVendor,body=$("vendorBody"),modal=$("vendorModal");if(!body||!modal)return;
    if(v.evil){const good=CROPS[v.goodCrop]||CROPS.carrot,cost=8000,prizeValue=unitValue(`${good.id}|normal|1.00`);body.innerHTML=`<div class="vendor-art evil">👿</div><h2>👿 Comerciante das Sombras</h2><p>Ele cobra 💰${money(cost)}. Há 25% de chance de ganhar ${esc(good.n)}, que vale ${money(prizeValue)} (mais de 8.000), e 75% de chance de receber uma fruta comum.</p><button class="primary" data-a="evilDeal" ${S.coins<cost?'disabled':''}>🎲 Aceitar aposta · 💰${money(cost)}</button>`;}
    else{const offers=(v.offers||[]).map(id=>CROPS[id]).filter(c=>c&&cropUnlocked(c));body.innerHTML=`<div class="vendor-art good">🧙</div><h2>🧙 Comerciante Viajante</h2><p>Frutas prontas por 25% abaixo do valor de referência. Para evitar lucro automático, frutas compradas aqui têm valor de revenda reduzido para 65% do valor de referência. Elas vão direto para sua mochila.</p>${offers.map(c=>{const reference=unitValue(`${c.id}|normal|1.00`),cost=Math.max(1,Math.ceil(reference*.75));return `<div class="item"><span>${cropIcon(c,30)} <b>${c.n}</b><br><small>${RAR[c.r][0]} · referência ${money(reference)} · revenda ${money(reference*.65)}</small></span><button class="small" data-a="vendorBuy" data-crop="${c.id}" ${S.coins<cost?'disabled':''}>Comprar fruta · 💰${money(cost)}</button></div>`;}).join("")||'<p>Sem frutas liberadas para seu nível.</p>'}`;}
    modal.classList.remove("hidden");
  }
  eventButton?.addEventListener("click",openVendor);$("vendorClose")?.addEventListener("click",closeVendor);
  function recordVendorPurchase(crop,unitPrice){S.stats.fruitBought=(S.stats.fruitBought||0)+1;S.stats.fruitSpend=(S.stats.fruitSpend||0)+unitPrice;}
  actions.vendorBuy=d=>{
    if(role==="client")return sendRoomCommand("vendorBuy",{crop:String(d.crop||"")});
    const c=CROPS[String(d.crop||"")];if(!activeVendor||activeVendor.evil||!c||!(activeVendor.offers||[]).includes(c.id)||!cropUnlocked(c)){toast("Oferta indisponível ou semente bloqueada.");return;}
    const reference=unitValue(`${c.id}|normal|1.00`),cost=Math.max(1,Math.ceil(reference*.75));if(S.coins<cost){toast("Moedas insuficientes.");return;}
    S.coins-=cost;addItem(c.id,"normal",.65);recordVendorPurchase(c.id,cost,"vendor");toast(`🧙 Você comprou uma fruta ${c.n} com 25% de desconto.`);despawnVendor();updateUI();save();if(role==="host")publishSharedState();
  };
  actions.evilDeal=()=>{
    if(role==="client")return sendRoomCommand("evilDeal",{});
    if(!activeVendor||!activeVendor.evil){toast("O vendedor maligno não está disponível.");return;}
    const good=CROPS[activeVendor.goodCrop]||CROPS.carrot,cost=8000;if(S.coins<cost){toast("Moedas insuficientes.");return;}
    S.coins-=cost;const prizePool=eligibleCrops().filter(c=>unitValue(`${c.id}|normal|1.00`)>8000).sort((a,b)=>unitValue(`${a.id}|normal|1.00`)-unitValue(`${b.id}|normal|1.00`));const prize=prizePool.find(c=>c.id===good.id)||null;const success=Math.random()<.25&&!!prize;if(success){addItem(prize.id,"normal",1);recordVendorPurchase(prize.id,cost,"evil_vendor",prize.id);toast(`👿 Você teve sorte e recebeu ${prize.e} ${prize.n}, que vale mais de 8.000 moedas!`);}else{const common=eligibleCrops().filter(c=>c.r==="common").sort((a,b)=>a.seed-b.seed)[0]||CROPS.carrot;addItem(common.id,"normal",1);recordVendorPurchase(common.id,cost,"evil_vendor",good.id);toast(`👿 O vendedor enganou você: entregou uma fruta comum (${common.n}).`);}despawnVendor();updateUI();save();if(role==="host")publishSharedState();
  };
  function recordSeasonEvent(kind,label){
    S.eventDiscoveries=Array.isArray(S.eventDiscoveries)?S.eventDiscoveries:[];
    const key=`${kind}:${label}`;
    if(!S.eventDiscoveries.includes(key)){S.eventDiscoveries.push(key);S.stats.eventsSeen=(S.stats.eventsSeen||0)+1;}
    if(typeof progressMission==="function")progressMission("event",1);
  }
  function explorerEventDrop(){
    const level=Math.max(0,Number(S.skills?.explorer)||0),chance=Math.min(.30,level*.03);
    if(!level||Math.random()>=chance)return;
    const pool=eligibleCrops().filter(c=>c.seed>0);
    if(!pool.length)return;
    const crop=rnd(pool);S.seeds[crop.id]=(S.seeds[crop.id]||0)+1;
    toast(`🧭 Explorador encontrou uma semente de ${crop.n} durante o acontecimento!`);
  }
  const nextTimer=$("nextTimerPill");
  setInterval(()=>{if(role==="client")return;const now=Date.now();if(mk.left<=0&&wk==="sun"&&now>=timedNext){if(timedPhase==="fruitWait"){const pool=eligibleCrops();if(pool.length){mk={crop:rnd(pool).id,left:90000};recordSeasonEvent("hotfruit",mk.crop);explorerEventDrop();toast(`🔥 ${CROPS[mk.crop].n} em alta por 1 minuto e 30 segundos!`);}timedPhase="weatherWait";timedNext=now+240000;}else{wk=wpick(WPOOL);wLeft=90000;recordSeasonEvent("weather",wk);explorerEventDrop();toast(`🌦️ Evento climático: ${WEATHER[wk]} (1 minuto e 30 segundos)`);timedPhase="fruitWait";timedNext=now+240000;}broadcastFarm();updateHud();}if(wk!=="sun"){wLeft=Math.max(0,wLeft-1000);if(wLeft===0){wk="sun";updateHud();}}if(nextTimer){const sec=Math.max(0,Math.ceil((timedNext-now)/1000));nextTimer.textContent=`⏳ Próximo ${timedPhase==="fruitWait"?"2x em fruta":"evento climático"} em ${String(Math.floor(sec/60)).padStart(2,"0")}:${String(sec%60).padStart(2,"0")}`;}},1000);

  // Tarefas periódicas: incubação, produção, cachorro, eventos e recompensas de sala.
  setInterval(()=>{
    if(role==="client")return;
    hatchEgg(); finishJobs();

    if(Date.now()>=nextVendorAt&&!activeVendor){spawnVendor();nextVendorAt=Date.now()+VENDOR_INTERVAL;}
  },1000);
  setInterval(()=>{
    if(role==="host"&&!document.hidden){
      S.roomSeconds=(S.roomSeconds||0)+1;
      const due=Math.floor(S.roomSeconds/600);
      if(due>(S.roomRewardsClaimed||0)){
        S.roomRewardsClaimed=due; const prize=300+Math.floor(Math.random()*300); awardCoins(prize);
        toast(`⏱️ Bônus de sala por 10 minutos: +💰${money(prize)}!`); addXp(30); updateUI(); save();
      }
    }
    
  },1000);

  // ===== VISITAS ÀS FAZENDAS E MISSÕES SEMANAIS =====

  function sendRoomPacket(target,packet){
    if(role==="solo"){toast("Entre em uma sala multiplayer para usar este recurso.");return false;}
    const msg=Object.assign({},packet,{from:myId,to:target});
    if(role==="host"){
      if(target==="host"){receiveRoomPacket(msg,"host");return true;}
      if(conns[target]&&conns[target].open){conns[target].send({t:"roomRelay",from:"host",packet:msg});return true;}
    }else if(role==="client"&&hostConn&&hostConn.open){hostConn.send({t:"roomRelay",to:target,packet:msg});return true;}
    toast("Jogador desconectado ou não encontrado.");return false;
  }
  function makeVisitSnapshot(){
    const farm=ownFarm||F,tiles=(farm.t||[]).slice(0,900).map(t=>({crop:CROPS[t.crop]?t.crop:null,stage:Math.max(0,Math.min(3,t.stage||0)),mut:MUT[t.mut]?t.mut:"normal"}));
    return {w:Math.max(1,Math.min(30,farm.w||6)),h:Math.max(1,Math.min(30,farm.h||6)),tiles,biome:S.activeBiome||"garden",structures:(S.structures||[]).slice(0,100).filter(o=>STRUCTURES[o.type]&&Number.isInteger(o.x)&&Number.isInteger(o.y)).map(o=>({type:o.type,x:o.x,y:o.y})),name:S.name,level:S.level,title:S.activeTitle||""};
  }
  let visitOverlay=null;
  function closeVisit(){if(visitOverlay){visitOverlay.remove();visitOverlay=null;}}
  function showVisit(snapshot,visitorName){
    closeVisit();
    const snap=snapshot||{},w=Math.max(1,Math.min(30,Math.floor(snap.w)||3)),h=Math.max(1,Math.min(30,Math.floor(snap.h)||3));
    const validTiles=Array.isArray(snap.tiles)?snap.tiles.slice(0,w*h):[];
    const decor=Array.isArray(snap.structures)?snap.structures.slice(0,100):[];
    visitOverlay=document.createElement("div");visitOverlay.className="visit-overlay";
    const biomeName=BIOMES[snap.biome]?.name||"Horta Principal";
    const title=esc(String(snap.name||visitorName||"Jogador").slice(0,20));
    visitOverlay.innerHTML=`<div class="visit-card"><div class="visit-head"><div><b>🏡 Visitando: ${title}</b><small>${biomeName} · Nível ${Math.max(1,Math.floor(snap.level)||1)} ${snap.title?" · ["+esc(String(snap.title).slice(0,30))+"]":""}</small></div><button type="button" class="small" id="closeVisitBtn">Fechar ✕</button></div><div class="visit-grid" style="grid-template-columns:repeat(${w},minmax(0,1fr))"></div><p class="hint">Modo de visita: somente visualização. Você não pode plantar, colher ou alterar esta fazenda.</p></div>`;
    const grid=visitOverlay.querySelector(".visit-grid");
    for(let i=0;i<w*h;i++){
      const t=validTiles[i]||{},crop=CROPS[t.crop],deco=decor.find(o=>o.x===i%w&&o.y===Math.floor(i/w));
      const cell=document.createElement("div");cell.className="visit-tile";
      if(crop){cell.textContent=t.stage>=3?crop.e:t.stage===2?"🌿":"🌱";if(t.mut&&t.mut!=="normal")cell.classList.add("m-"+t.mut);cell.title=crop.n+(MUT[t.mut]?.n?" · "+MUT[t.mut].n:"");}
      else if(deco){cell.textContent=STRUCTURES[deco.type]?.emoji||"🏡";cell.title=STRUCTURES[deco.type]?.name||"Decoração";}
      else cell.textContent="";
      grid.appendChild(cell);
    }
    document.body.appendChild(visitOverlay);visitOverlay.querySelector("#closeVisitBtn").addEventListener("click",closeVisit);
    visitOverlay.addEventListener("click",e=>{if(e.target===visitOverlay)closeVisit();});
  }
  function receiveRoomPacket(packet,senderId){
    if(!packet||typeof packet!=="object"||packet.to!==myId)return;
    const from=String(senderId||packet.from||"");
    if(!from||from===myId)return;
    const known=players[from];
    if(packet.t==="visitRequest"){
      if(!known||S.visitRequests.some(x=>x.from===from))return;
      S.visitRequests.push({from,name:known.name,created:Date.now()});toast(`🏡 ${known.name} quer visitar sua fazenda.`);renderMPExtra();save();return;
    }
    if(packet.t==="visitSnapshot"){
      const snap=packet.snapshot;if(!snap||!Array.isArray(snap.tiles))return;
      S.visitRequests=S.visitRequests.filter(x=>!(x.outgoing&&x.target===from));
      showVisit(snap,known?.name||"Jogador");progressMission("visit",1);save();renderMPExtra();return;
    }
    if(packet.t==="visitDecline"){
      S.visitRequests=S.visitRequests.filter(x=>!(x.outgoing&&x.target===from));
      toast(`${known?.name||"O jogador"} não aceitou a visita.`);renderMPExtra();save();return;
    }
  }
  roomPacketHandler=receiveRoomPacket;

  // Intercepta o envelope encaminhado pelo host sem misturar mensagens sociais com o estado da horta.
  const handleRoomRelayBase=handle;
  handle=function(m){
    if(m&&m.t==="roomRelay"){
      const packet=m.packet||{};receiveRoomPacket(packet,packet.from||m.from);return;
    }
    if(m&&m.t==="rebirthReset"){
      communityBank=0;activeVendor=null;eventButton?.classList.add("hidden");
        // O rebirth da sala também reinicia o save individual dos participantes conectados.
      if(role==="client"&&personalRoomBackup){
        const keep={name:personalRoomBackup.state.name,color:personalRoomBackup.state.color,sfx:personalRoomBackup.state.sfx,reduce:personalRoomBackup.state.reduce};
        const fresh=defState();
        for(const [k,v] of Object.entries(EXTRA_DEFAULTS))fresh[k]=JSON.parse(JSON.stringify(v));
        fresh.skills=Object.fromEntries(Object.keys(SKILLS).map(k=>[k,0]));
        fresh.structureItems=Object.fromEntries(Object.keys(STRUCTURES).map(k=>[k,0]));
        Object.assign(fresh,keep,{rebirths:Math.max(0,Number(m.rebirths)||0),tut:1});
        personalRoomBackup={state:fresh,farm:newFarm(3,3)};
        save();
      }
      renderMPExtra();return;
    }
    handleRoomRelayBase(m);
  };

  function requestVisit(target){
    if(role==="solo"||!target||target===myId||!players[target]){toast("Escolha um amigo conectado para visitar.");return;}
    if(S.visitRequests.some(x=>x.target===target)){toast("Você já enviou um pedido para esse jogador.");return;}
    if(sendRoomPacket(target,{t:"visitRequest"})){S.visitRequests.push({target,name:players[target].name,outgoing:true,created:Date.now()});toast(`Pedido de visita enviado para ${players[target].name}.`);renderMPExtra();save();}
  }
  function acceptVisit(from){
    const req=S.visitRequests.find(x=>x.from===from);if(!req)return;
    S.visitRequests=S.visitRequests.filter(x=>x.from!==from);
    sendRoomPacket(from,{t:"visitSnapshot",snapshot:makeVisitSnapshot()});toast(`Você permitiu que ${req.name} visitasse sua fazenda.`);renderMPExtra();save();
  }
  function declineVisit(from){
    const req=S.visitRequests.find(x=>x.from===from);if(!req)return;
    S.visitRequests=S.visitRequests.filter(x=>x.from!==from);sendRoomPacket(from,{t:"visitDecline"});renderMPExtra();save();
  }

  function renderSocialPanel(){
    const el=$("mpExtra");if(!el)return;
    const connected=Object.entries(players).filter(([id])=>id!==myId);
    const incomingVisits=S.visitRequests.filter(x=>x.from).map(r=>`<div class="item"><span>🏡 <b>${esc(r.name||players[r.from]?.name||"Jogador")}</b><br><small>Quer visitar sua fazenda.</small></span><span class="btns"><button class="small" data-a="visitAccept" data-target="${esc(r.from)}">Permitir</button><button class="small danger" data-a="visitDecline" data-target="${esc(r.from)}">Recusar</button></span></div>`).join("");
    const outgoingVisits=S.visitRequests.filter(x=>x.outgoing).map(r=>`<div class="item"><span>Pedido enviado para ${esc(r.name||"jogador")}</span><b>Aguardando</b></div>`).join("");
    el.insertAdjacentHTML("beforeend",`<h3>🏡 Visitas às fazendas</h3>${connected.map(([id,p])=>`<div class="item"><span>${esc(p.name)}<br><small>Solicite uma visita à fazenda pessoal.</small></span><button class="small" data-a="visitRequest" data-target="${esc(id)}">Pedir visita</button></div>`).join("")||"<p class='hint'>Nenhum amigo conectado no momento.</p>"}<h4>Pedidos recebidos</h4>${incomingVisits||"<p class='hint'>Nenhum pedido de visita.</p>"}${outgoingVisits}`);
  }
  const renderMPExtraSocialBase=renderMPExtra;
  renderMPExtra=function(){renderMPExtraSocialBase();renderSocialPanel();};

  actions.structureRemoveMode=()=>{if(!S.structures.length){toast("Não há irrigadores posicionados para remover.");return;}placingStructure="remove";toast("Clique no irrigador que deseja retirar.");};
  actions.visitRequest=d=>requestVisit(d.target);
  actions.visitAccept=d=>acceptVisit(d.target);
  actions.visitDecline=d=>declineVisit(d.target);
  actions.visitClose=closeVisit;

  // Remove pedidos de visita e propostas antigas que já expiraram; propostas confirmadas permanecem recuperáveis.
  setInterval(()=>{
    const cutoff=Date.now()-10*60*1000;
    S.visitRequests=S.visitRequests.filter(x=>!x.created||x.created>Date.now()-5*60*1000);

  },15000);

  // Botões de navegação para a aba de decoração e controles das novas telas.
  const updateUIDecorBase=updateUI;
  updateUI=function(){
    const current=tab;
    if(current==="decor"){
      tab="shop";updateUIDecorBase();tab=current;renderDecor();
    }else updateUIDecorBase();
  };

  // ===== ECONOMIA COOPERATIVA COMPARTILHADA =====
  // No modo sala, o host é a autoridade do saldo, sementes, inventário e fazenda.
  // Cada cliente guarda seu save solo e recebe temporariamente a cópia compartilhada.
  function sendRoomCommand(action,payload={}){
    if(role!=="client"||!hostConn||!hostConn.open){toast("Você não está conectado à fazenda compartilhada.");return false;}
    hostConn.send({t:"roomCommand",action,payload});
    return true;
  }
  function publishSharedState(){
    if(role!=="host")return;
    for(const id of Object.keys(players))players[id]=Object.assign(players[id],{coins:S.coins,lv:S.level,hv:S.stats.harvested});
    players.host=Object.assign(players.host||{name:S.name,color:S.color},{coins:S.coins,lv:S.level,hv:S.stats.harvested});
    broadcastFarm();pushPlayers();save();refreshHudAndSeeds();
  }
  function capturePersonalRoomState(){
    personalRoomBackup={state:cloneData(S),farm:cloneData(ownFarm)};
  }
  function restorePersonalRoomState(){
    if(!personalRoomBackup)return;
    for(const key of Object.keys(S))delete S[key];
    Object.assign(S,cloneData(personalRoomBackup.state));
    ownFarm=cloneData(personalRoomBackup.farm);F=ownFarm;personalRoomBackup=null;
    buildGrid();renderFarm();updateUI();save();
  }

  function dispatchRoomCommand(message,from){
    if(role!=="host"||!players[from]||!message||typeof message.action!=="string")return;
    const p=message.payload&&typeof message.payload==="object"?message.payload:{};
    const fail=text=>reply(from,{t:"roomActionError",text});
    try{
      switch(message.action){
        case "buySeed": if(!buySeed(String(p.crop||""),Math.max(1,Math.min(25,Math.floor(Number(p.qty)||1))))){fail("A compra não foi concluída. Confira saldo, nível, rebirth e bioma.");return;}break;
        case "harvestAll": hostApply({t:"harvestAll",from});break;
        case "sell": fail("Somente o host pode vender frutas nesta sala.");return;
        case "pack": packRevealTarget=from; openPack();break;
        case "upgrade": {const k=String(p.which||"");if(!["speed","bonus",...Object.keys(EXTRA_UPGRADES)].includes(k)){fail("Melhoria inválida.");return;}if(!buyUpgrade(k)){fail("Saldo insuficiente ou melhoria no máximo.");return;}break;}
        case "expand": doExpand();break;
        case "deliver": {const before=S.stats.orders;deliver(String(p.id||""));if(S.stats.orders===before){fail("Não foi possível entregar: confira se todas as frutas estão no inventário.");return;}break;}
        case "buyOrder": if(!buyOrderMissing(String(p.id||""))){fail("A compra da encomenda não foi concluída. Confira saldo e itens disponíveis.");return;}break;
        case "egg": buyEgg(PET_TIERS.includes(p.tier)?p.tier:"common");break;
        case "biome": unlockBiome(String(p.id||""));break;
        case "structureBuy": buyStructure(String(p.kind||""));break;
        case "recipe": startRecipe(String(p.id||""));break;
        case "missionClaim": claimMission(String(p.id||""));break;
        case "spin": spinDaily();break;
        case "skill": upgradeSkill(String(p.kind||""));break;
        case "resetSkills": resetSkills();break;
        case "petEquip": equipPet(String(p.id||""));break;
        case "bank": actions.contribute({value:Math.max(0,Math.min(500,Number(p.amount)||0))});break;
        case "placeStructure": {
          const kind=String(p.kind||""),i=Math.floor(Number(p.index));
          if(!STRUCTURES[kind]||i<0||i>=F.t.length||(S.structureItems[kind]||0)<1||(F.t[i].crop&&kind!=="irrigator")||S.structures.some(o=>o.x===i%F.w&&o.y===Math.floor(i/F.w))){fail("Não foi possível colocar essa estrutura nesse espaço.");return;}
          S.structureItems[kind]--;S.structures.push({type:kind,x:i%F.w,y:Math.floor(i/F.w)});placingStructure=null;toast(`${STRUCTURES[kind].name} colocada na horta compartilhada!`);renderFarm();break;
        }
        case "removeStructure": {
          const i=Math.floor(Number(p.index));if(i<0||i>=F.t.length){fail("Posição inválida.");return;}
          const x=i%F.w,y=Math.floor(i/F.w),idx=S.structures.findIndex(o=>o.x===x&&o.y===y);if(idx<0){fail("Não há decoração nesse espaço.");return;}
          const [removed]=S.structures.splice(idx,1);S.structureItems[removed.type]=(S.structureItems[removed.type]||0)+1;placingStructure=null;toast("Decoração devolvida ao estoque compartilhado.");renderFarm();break;
        }
        case "fertBuy": if(!buyFertilizer(String(p.type||"growth"),p.qty)){fail("Não foi possível comprar o fertilizante.");return;}break;
        case "vendorOpen": reply(from,{t:"vendorOpen"});break;
        case "vendorBuy": actions.vendorBuy({crop:String(p.crop||"")});break;
        case "evilDeal": actions.evilDeal({});break;
        case "fertilize": {
          const type=String(p.type||"growth"),i=Math.floor(Number(p.index));if(!applyFertilizerToTile(type,i,from)){fail("Não foi possível aplicar o fertilizante. Confira o estoque e a planta selecionada.");return;}break;
        }
        default: fail("Ação cooperativa desconhecida.");return;
      }
      publishSharedState();
    }catch(error){console.error("Ação cooperativa falhou:",error);fail("Não foi possível concluir a ação compartilhada.");}
  }
  roomCommandHandler=dispatchRoomCommand;

  // Encaminha pedidos dos clientes para o host; no host, executa as funções normais.
  const buySeedBeforeCoop=buySeed;
  buySeed=function(c,n){if(role==="client")return sendRoomCommand("buySeed",{crop:c,qty:n});const r=buySeedBeforeCoop(c,n);if(role==="host")publishSharedState();return r;};
  const sellKeysBeforeCoop=sellKeys;
  sellKeys=function(keys){if(role==="client")return sendRoomCommand("sell",{keys:Array.isArray(keys)?keys:[]});const r=sellKeysBeforeCoop(keys);if(role==="host")publishSharedState();return r;};
  const openPackBeforeCoop=openPack;
  openPack=function(){if(role==="client")return sendRoomCommand("pack");const r=openPackBeforeCoop();if(role==="host")publishSharedState();return r;};
  const deliverBeforeCoop=deliver;
  deliver=function(id){if(role==="client")return sendRoomCommand("deliver",{id});const before=S.stats.orders,r=deliverBeforeCoop(id);if(role==="host"&&S.stats.orders!==before)publishSharedState();return r;};
  const buyOrderBeforeCoop=buyOrderMissing;
  buyOrderMissing=function(id){if(role==="client")return sendRoomCommand("buyOrder",{id});const r=buyOrderBeforeCoop(id);if(role==="host"&&r)publishSharedState();return r;};
  const buyEggBeforeCoop=buyEgg;
  buyEgg=function(tier){if(role==="client")return sendRoomCommand("egg",{tier});const r=buyEggBeforeCoop(tier);if(role==="host")publishSharedState();return r;};
  const unlockBiomeBeforeCoop=unlockBiome;
  unlockBiome=function(id){if(role==="client")return sendRoomCommand("biome",{id});const r=unlockBiomeBeforeCoop(id);if(role==="host")publishSharedState();return r;};
  const buyStructureBeforeCoop=buyStructure;
  buyStructure=function(kind){if(role==="client")return sendRoomCommand("structureBuy",{kind});const r=buyStructureBeforeCoop(kind);if(role==="host")publishSharedState();return r;};
  const startRecipeBeforeCoop=startRecipe;
  startRecipe=function(id){if(role==="client")return sendRoomCommand("recipe",{id});const r=startRecipeBeforeCoop(id);if(role==="host")publishSharedState();return r;};
  const claimMissionBeforeCoop=claimMission;
  claimMission=function(id){if(role==="client")return sendRoomCommand("missionClaim",{id});const r=claimMissionBeforeCoop(id);if(role==="host")publishSharedState();return r;};
  const spinDailyBeforeCoop=spinDaily;
  spinDaily=function(){if(role==="client")return sendRoomCommand("spin");const r=spinDailyBeforeCoop();if(role==="host")publishSharedState();return r;};
  const upgradeSkillBeforeCoop=upgradeSkill;
  upgradeSkill=function(k){if(role==="client")return sendRoomCommand("skill",{kind:k});const r=upgradeSkillBeforeCoop(k);if(role==="host")publishSharedState();return r;};
  const equipPetBeforeCoop=equipPet;
  equipPet=function(id){if(role==="client")return sendRoomCommand("petEquip",{id});const r=equipPetBeforeCoop(id);if(role==="host")publishSharedState();return r;};
  const resetSkillsBeforeCoop=resetSkills;
  resetSkills=function(){if(role==="client")return sendRoomCommand("resetSkills");const r=resetSkillsBeforeCoop();if(role==="host")publishSharedState();return r;};

  // Substitui as ações de interface para que todos possam gastar o mesmo saldo.
  const upgActionBeforeCoop=actions.upg;
  actions.upg=d=>{if(role==="client")return sendRoomCommand("upgrade",{which:d.w});const r=upgActionBeforeCoop(d);if(role==="host")publishSharedState();return r;};
  actions.expand=()=>{
    const d=DIMS[S.size+1];if(!d){toast("Fazenda no tamanho máximo!");return;}
    if(S.level<d[2]){toast(`Requer nível ${d[2]}`);return;}
    if(S.coins<d[3]){toast("Moedas insuficientes!");return;}
    if(role==="client")return sendRoomCommand("expand");
    if(confirm(`Expandir para ${d[0]}x${d[1]} por 💰${money(d[3])}?`))doExpand();
  };
  actions.pack=()=>{if(role==="client")return sendRoomCommand("pack");return openPack();};actions.buy=d=>role==="client"?sendRoomCommand("buySeed",{crop:d.c,qty:+d.n}):buySeed(d.c,+d.n);actions.sell=d=>role==="client"?sendRoomCommand("sell",{keys:[d.k]}):sellKeys([d.k]);actions.sellAll=()=>role==="client"?sendRoomCommand("sell",{keys:Object.keys(S.items)}):sellKeys(Object.keys(S.items));actions.buyOrder=d=>role==="client"?sendRoomCommand("buyOrder",{id:d.id}):buyOrderMissing(d.id);
  actions.egg=d=>buyEgg(d.tier);actions.biome=d=>unlockBiome(d.id);actions.structureBuy=d=>buyStructure(d.k);actions.recipe=d=>startRecipe(d.k);
  actions.missionClaim=d=>claimMission(d.id);actions.spin=spinDaily;actions.skill=d=>upgradeSkill(d.k);actions.petEquip=d=>equipPet(d.id);actions.resetSkills=resetSkills;
  actions.contribute=d=>{if(role==="client")return sendRoomCommand("bank",{amount:+d.value||0});if(role==="solo"){toast("Entre em uma sala para contribuir com o banco.");return;}const amount=Math.max(0,Math.min(500,+d.value||0));if(S.coins<amount){toast("Moedas insuficientes!");return;}S.coins-=amount;hostApply({t:"bank",amount,from:"host"});publishSharedState();};

  const clickTileBeforeCoop=clickTile;
  clickTile=function(i){
    if(role==="client"&&fertilizerMode){const type=String(fertilizerMode);fertilizerMode=false;return sendRoomCommand("fertilize",{index:i,type});}
    if(role==="client"&&placingStructure&&placingStructure!=="remove"){const kind=placingStructure;placingStructure=null;return sendRoomCommand("placeStructure",{kind,index:i});}
    if(role==="client"&&placingStructure==="remove"){placingStructure=null;return sendRoomCommand("removeStructure",{index:i});}
    return clickTileBeforeCoop(i);
  };
  actions.fertilizerMode=d=>{const type=FERTILIZERS[String(d.type||"")];if(!type)return;if((S.fertilizers?.[String(d.type)]||0)<1){toast(`Você não tem ${type.name.toLowerCase()}.`);return;}fertilizerMode=String(d.type);toast(`Clique em uma planta em crescimento para aplicar ${type.name}.`);};
  function buyFertilizer(type,n){type=FERTILIZERS[type]?type:"growth";n=Math.max(1,Math.min(5,Math.floor(Number(n)||1)));const cost=FERTILIZERS[type].cost*n;if(S.coins<cost){toast("Moedas insuficientes.");return false;}S.coins-=cost;S.fertilizers[type]=(S.fertilizers[type]||0)+n;toast(`${FERTILIZERS[type].emoji} ${n} ${FERTILIZERS[type].name.toLowerCase()} adicionado(s) ao inventário.`);updateUI();save();return true;}
  actions.fertBuy=d=>role==="client"?sendRoomCommand("fertBuy",{type:String(d.type||"growth"),qty:+d.qty||1}):buyFertilizer(String(d.type||"growth"),+d.qty||1);
  actions.structureRemoveMode=()=>{if(!S.structures.length){toast("Não há irrigadores posicionados para remover.");return;}placingStructure="remove";toast("Clique no irrigador que deseja retirar.");};

  // Recompensas cooperativas são creditadas uma única vez no saldo do host.
  const hostApplyBeforeCoop=hostApply;
  hostApply=function(m){hostApplyBeforeCoop(m);if(role==="host"&&!m.silent&&!(["plant","harvest","harvestAll"].includes(m.t)))publishSharedState();};

  // Cliente conserva o save individual durante a sessão cooperativa.
  const resetNetForPersonalSave=resetNet;
  resetNet=function(){const wasClient=role==="client";resetNetForPersonalSave();if(wasClient)restorePersonalRoomState();const badge=$("roomMode");if(badge)badge.classList.add("hidden");};
  const updateHudForCoop=updateHud;
  updateHud=function(){updateHudForCoop();const badge=$("roomMode");if(badge)badge.classList.toggle("hidden",role==="solo");};

  // Ao conectar, o cliente guarda seus dados locais; depois recebe o inventário e o dinheiro do host.
  $("connectBtn").onclick=function(){
    if(role==="client")resetNet();
    const code=$("codeInput").value.trim().toUpperCase();
    if(code.length!==4){toast("Digite o código de 4 letras");return;}
    if(!readName())return;
    capturePersonalRoomState();resetNet();role="client";setStatus("Procurando a sala...");
    if(typeof Peer==="undefined"){toast("PeerJS não carregou. Confira sua internet e recarregue a página.");role="solo";restorePersonalRoomState();return;}
    let joinFinished=false,connected=false,joinTimeout=null;
    const failJoin=(message)=>{
      if(joinFinished)return;
      joinFinished=true;if(joinTimeout)clearTimeout(joinTimeout);
      resetNet();
      setStatus(message,"bad");toast(message);
      $("createBtn").disabled=false;$("joinBtn").disabled=false;$("joinArea").classList.remove("hidden");
    };
    try{peer=new Peer();}catch(error){failJoin("Não foi possível iniciar a conexão. Tente novamente.");return;}
    peer.on("open",id=>{
      if(joinFinished)return;
      myId=id;
      try{hostConn=peer.connect("gag-"+code,{reliable:true,serialization:"json"});}
      catch(error){failJoin("Não foi possível chamar o host. Confira o código da sala.");return;}
      joinTimeout=setTimeout(()=>failJoin("Host não encontrado: código incorreto, host offline ou sala fechada."),12000);
      hostConn.on("open",()=>{
        if(joinFinished)return;
        joinFinished=true;connected=true;if(joinTimeout)clearTimeout(joinTimeout);
        hostConn.send({t:"hello",name:S.name,version:VER});
        setStatus("Conectado! Fazenda, sementes, inventário e moedas compartilhados.","ok");
        $("leaveBtn").classList.remove("hidden");$("createBtn").disabled=$("joinBtn").disabled=true;$("joinArea").classList.add("hidden");
        const badge=$("roomMode");if(badge)badge.classList.remove("hidden");
      });
      hostConn.on("data",m=>{if(m&&m.t)handle(m);});
      hostConn.on("error",error=>{
        const type=error?.type||"erro de conexão";
        if(type==="peer-unavailable"){
          if(!connected)failJoin("Host indisponível: código incorreto, host offline ou sala fechada.");
          else toast("O host ficou indisponível. A sala foi desconectada.");
        } else if(!connected) failJoin("Não foi possível alcançar o host: "+type);
        else toast("Problema de conexão com a sala: "+type);
      });
      hostConn.on("close",()=>{
        if(!connected){if(!joinFinished)failJoin("A sala não respondeu. O host pode estar offline ou o código incorreto.");return;}
        toast("A conexão com o host foi encerrada.");resetNet();$("createBtn").disabled=false;$("joinBtn").disabled=false;$("joinArea").classList.remove("hidden");
      });
    });
    peer.on("error",error=>{
      const type=error?.type||"erro desconhecido";
      if(type==="peer-unavailable")failJoin("Host indisponível: código incorreto, host offline ou sala fechada.");
      else if(["network","server-error","socket-error","webrtc"].includes(type))failJoin("Erro de rede do PeerJS ("+type+"). Verifique a conexão e tente novamente.");
      else if(!joinFinished)failJoin("Erro ao conectar: "+type);
    });
    peer.on("disconnected",()=>{if(!joinFinished)failJoin("Conexão com o servidor PeerJS perdida. Tente novamente.");});
  };

  const createButtonBeforeCoop=$("createBtn").onclick;
  $("createBtn").onclick=function(){const result=createButtonBeforeCoop.call(this);if(role==="host"){publishSharedState();const badge=$("roomMode");if(badge)badge.classList.remove("hidden");toast("🤝 Sala cooperativa criada! Todos usam a mesma fazenda e o mesmo saldo.");}return result;};

  // O host mantém os saldos de todos iguais no placar. O campo moedas é o saldo da equipe.
  const renderPlayersBeforeCoop=renderPlayers;
  renderPlayers=function(){if(role==="host")for(const id of Object.keys(players)){players[id].coins=S.coins;players[id].lv=S.level;players[id].hv=S.stats.harvested;}return renderPlayersBeforeCoop();};

  // ===== Pets V13: 30 companheiros em dez raridades =====
  const PETS_V13=[
    {id:"bee",name:"Abelha",emoji:"🐝",rarity:"common",ability:"Acelera o crescimento.",type:"grow"},
    {id:"cat",name:"Gato",emoji:"🐱",rarity:"common",ability:"Encontra sementes comuns.",type:"seed"},
    {id:"rabbit",name:"Coelho",emoji:"🐰",rarity:"common",ability:"Chance pequena de colheita extra.",type:"extra"},
    {id:"dog",name:"Cachorro",emoji:"🐶",rarity:"uncommon",ability:"Recolhe uma fruta madura periodicamente.",type:"harvest"},
    {id:"turtle",name:"Tartaruga",emoji:"🐢",rarity:"uncommon",ability:"Acelera uma planta próxima.",type:"grow"},
    {id:"squirrel",name:"Esquilo",emoji:"🐿️",rarity:"uncommon",ability:"Procura sementes na horta.",type:"seed"},
    {id:"fox",name:"Raposa",emoji:"🦊",rarity:"rare",ability:"Encontra sementes incomuns e raras.",type:"seed"},
    {id:"owl",name:"Coruja",emoji:"🦉",rarity:"rare",ability:"Concede mais experiência.",type:"xp"},
    {id:"parrot",name:"Papagaio",emoji:"🦜",rarity:"rare",ability:"Recolhe frutas maduras.",type:"harvest"},
    {id:"penguin",name:"Pinguim",emoji:"🐧",rarity:"epic",ability:"Acelera plantas durante o frio.",type:"grow"},
    {id:"raccoon",name:"Guaxinim",emoji:"🦝",rarity:"epic",ability:"Recolhe frutas maduras com frequência.",type:"harvest"},
    {id:"deer",name:"Cervo",emoji:"🦌",rarity:"epic",ability:"Pode encontrar sementes especiais.",type:"seed"},
    {id:"unicorn",name:"Unicórnio",emoji:"🦄",rarity:"legendary",ability:"Aumenta a chance de mutação.",type:"mutation"},
    {id:"phoenix",name:"Fênix",emoji:"🔥",rarity:"legendary",ability:"Acelera muito uma planta.",type:"burst"},
    {id:"griffin",name:"Grifo",emoji:"🦅",rarity:"legendary",ability:"Procura sementes lendárias liberadas.",type:"seed"},
    {id:"dragonpet",name:"Dragão Cósmico",emoji:"🐉",rarity:"mythic",ability:"Reduz grande parte do crescimento restante.",type:"burst"},
    {id:"celestialwolf",name:"Lobo Celestial",emoji:"🐺",rarity:"mythic",ability:"Recolhe frutas e encontra sementes míticas.",type:"harvest"},
    {id:"cosmiccat",name:"Gato Cósmico",emoji:"🐈‍⬛",rarity:"mythic",ability:"Acelera plantas e encontra sementes raras.",type:"seed"},
    {id:"star_deer",name:"Cervo das Estrelas",emoji:"🦌",rarity:"celestial",ability:"Acelera muito uma planta e concede XP.",type:"burst"},
    {id:"nebula_fox",name:"Raposa Nebulosa",emoji:"🦊",rarity:"celestial",ability:"Encontra sementes celestiais já liberadas.",type:"seed"},
    {id:"aurora_swan",name:"Cisne Aurora",emoji:"🦢",rarity:"celestial",ability:"Colhe frutas prontas e pode gerar uma extra.",type:"harvest"},
    {id:"solar_phoenix",name:"Fênix Solar",emoji:"🌞",rarity:"divine",ability:"Acelera drasticamente uma planta.",type:"burst"},
    {id:"moon_guardian",name:"Guardião Lunar",emoji:"🌙",rarity:"divine",ability:"Ajuda plantas a sofrer mutações.",type:"mutation"},
    {id:"divine_kitsune",name:"Kitsune Divina",emoji:"🦊",rarity:"divine",ability:"Encontra sementes divinas liberadas.",type:"seed"},
    {id:"titan_turtle",name:"Tartaruga Titã",emoji:"🐢",rarity:"supreme",ability:"Acelera várias plantas com grande eficiência.",type:"grow"},
    {id:"royal_griffin",name:"Grifo Real",emoji:"🦅",rarity:"supreme",ability:"Recolhe frutas maduras e pode gerar extras.",type:"harvest"},
    {id:"star_dragon",name:"Dragão das Estrelas",emoji:"🐲",rarity:"supreme",ability:"Encontra sementes supremas liberadas.",type:"seed"},
    {id:"void_cat",name:"Gato do Vazio",emoji:"🐈‍⬛",rarity:"secret",ability:"Recolhe frutas e aumenta a chance de colheita extra.",type:"extra"},
    {id:"chrono_fox",name:"Raposa do Tempo",emoji:"🦊",rarity:"secret",ability:"Acelera uma planta em grande proporção.",type:"burst"},
    {id:"genesis_butterfly",name:"Borboleta Gênesis",emoji:"🦋",rarity:"secret",ability:"Encontra sementes de raridade alta liberadas.",type:"seed"}
  ];
  PETS.splice(0,PETS.length,...PETS_V13);
  const PET_TIERS=["common","uncommon","rare","epic","legendary","mythic","celestial","divine","supreme","secret"];
  const PET_CATALOG_TIERS=[...PET_TIERS,"legends"];
  RAR.legends=["Legends","#ff6a00"];RAR.primordial=["Primordial","#bd6cff"];RAR.eternal=["Eterno","#e5b84d"];rarityRank.legends=11;
  const EGG_TIERS=[...PET_TIERS,"primordial","eternal","legends"];
  const EGG_INFO={
    common:{cost:875,level:1,rebirth:0},uncommon:{cost:5625,level:10,rebirth:0},rare:{cost:22500,level:20,rebirth:0},
    epic:{cost:106250,level:30,rebirth:1},legendary:{cost:437500,level:40,rebirth:2},mythic:{cost:1562500,level:50,rebirth:3},
    celestial:{cost:6250000,level:52,rebirth:6},divine:{cost:10000000,level:53,rebirth:7},supreme:{cost:15000000,level:54,rebirth:8},secret:{cost:20000000,level:55,rebirth:9},
    primordial:{cost:24000000,level:56,rebirth:9},eternal:{cost:28000000,level:56,rebirth:9},legends:{cost:30000000,level:56,rebirth:9}
  };
  const EGG_ODDS=Object.fromEntries(PET_TIERS.map((egg,i)=>[egg,PET_TIERS.map((pet,j)=>[pet,j===i?70:j<i?18*Math.pow(.45,i-j):3*Math.pow(.16,j-i)])]));
  EGG_ODDS.primordial=PET_TIERS.map((pet,j)=>[pet,j===9?88:12*Math.pow(.14,9-j)]);
  EGG_ODDS.eternal=PET_TIERS.map((pet,j)=>[pet,j===9?94:6*Math.pow(.12,9-j)]);
  EGG_ODDS.legends=[["legends",1]];
  const ORELHA_CHANCE=[.001,.005,.01,.015,.02,.025,.03,.035,.04,.045,.05,.055];
  function petSlots(){return S.level>=50?5:S.level>=35?4:S.level>=25?3:S.level>=15?2:S.level>=5?1:0;}
  function activePets(){return (S.equippedPets||[]).map(id=>S.pets.find(p=>p.id===id)).filter(Boolean);}
  activePet=function(){return activePets()[0]||null;};
  const orelha=()=>activePets().find(p=>p.kind==="orelha");
  petLevel=function(id){return activePets().filter(p=>p.kind===id).reduce((n,p)=>Math.max(n,p.level||1),orelha()?(orelha().level||1)+2:0);};
  PETS.push({id:"orelha",name:"Cachorro Orelha",emoji:"🐶",rarity:"legends",ability:"Reúne todas as habilidades dos pets, com atributos superiores.",type:"all"});
  const petFace=d=>d.id==="orelha"?'<span class="orelha">🐶</span>':d.emoji;
  function eggOrelhaChance(tier){const index=EGG_TIERS.indexOf(tier);return index>=0&&index<ORELHA_CHANCE.length?ORELHA_CHANCE[index]:0;}
  hatchEgg=function(){
    if(!S.petEgg||Date.now()<S.petEgg.hatchAt)return;
    const tier=EGG_INFO[S.petEgg.tier]?S.petEgg.tier:"common";
    const rar=tier==="legends"?"legends":(Math.random()<eggOrelhaChance(tier)?"legends":wpick(EGG_ODDS[tier]||EGG_ODDS.common));
    const pool=PETS.filter(p=>p.rarity===rar);if(!pool.length){toast("Não foi possível abrir este ovo. Tente novamente.");return;}
    const d=rnd(pool),pet={id:`pet-${Date.now()}-${Math.floor(Math.random()*999999)}`,kind:d.id,name:d.name,level:1,xp:0};
    S.pets.push(pet);S.petDiscoveries=Array.isArray(S.petDiscoveries)?S.petDiscoveries:[];if(!S.petDiscoveries.includes(d.id))S.petDiscoveries.push(d.id);
    S.eggRecords=S.eggRecords||{};S.eggRecords[tier]=(S.eggRecords[tier]||0)+1;S.stats.eggsHatched=(S.stats.eggsHatched||0)+1;S.petEgg=null;
    if(!S.equippedPets.length&&petSlots()>0)S.equippedPets=[pet.id];S.equippedPet=S.equippedPets[0]||null;
    toast(`${d.emoji} Ovo chocou: ${d.name} (${RAR[rar][0]})!`);beep(1100,.35,"triangle");updateUI();save();
  };
  buyEgg=function(tier){
    const info=EGG_INFO[tier];if(!info)return;
    if(S.petEgg){toast("Você já tem um ovo incubando.");return;}
    if(S.level<info.level||(S.rebirths||0)<(info.rebirth||0)){toast(`Esse ovo exige nível ${info.level} e ${info.rebirth||0} rebirth(s).`);return;}
    if(S.coins<info.cost){toast("Moedas insuficientes.");return;}
    S.coins-=info.cost;S.petEgg={tier,hatchAt:Date.now()+45000+Math.max(0,EGG_TIERS.indexOf(tier))*15000};
    toast(`🥚 Ovo ${RAR[tier][0]} colocado na incubadora!`);updateUI();save();
  };
  equipPet=function(id){const set=new Set(S.equippedPets||[]);if(set.has(id))set.delete(id);else{if(!S.pets.some(p=>p.id===id))return;if(set.size>=petSlots()){toast(`Seu nível libera ${petSlots()} espaço(s) de pet.`);return;}set.add(id);}S.equippedPets=[...set];S.equippedPet=S.equippedPets[0]||null;updateUI();save();};
  renderPets=function(){
    const previouslyOpen=new Set([...document.querySelectorAll("#tab-pets details.egg-probabilities")].filter(el=>el.open).map(el=>el.dataset.eggKey));
    const eggs=EGG_TIERS.map(t=>{
      const v=EGG_INFO[t],weights=EGG_ODDS[t]||[],total=weights.reduce((n,x)=>n+x[1],0),chance=eggOrelhaChance(t);
      const odds=weights.map(([rar,w])=>`<div class="egg-odds-row"><span>${RAR[rar][0]}</span><b>${(w/total*100).toFixed(w/total<.001?3:1)}%</b></div>`).join("");
      const orelhaLine=t==="legends"?`<div class="egg-odds-row egg-orelha-guaranteed"><span>🐶 Cachorro Orelha — garantido</span><b>100%</b></div>`:`<div class="egg-odds-row egg-orelha-row"><span>🐶 Cachorro Orelha</span><b>${(chance*100).toFixed(1)}%</b></div>`;
      const detailsOpen=previouslyOpen.has(t)?" open":"";
      const isLegend=t==="legends";
      return `<article class="item pet-egg-card ${isLegend?"pet-egg-legends":""}"><div class="pet-egg-info"><b>🥚 Ovo ${esc(RAR[t][0])}</b><br><small>${isLegend?"Contém somente o Cachorro Orelha.":`Chance de Cachorro Orelha: ${(chance*100).toFixed(1)}% · Nv ${v.level} · ${v.rebirth||0} rebirth(s)`} · ${S.eggRecords?.[t]||0} chocados</small><details class="egg-probabilities" data-egg-key="${t}"${detailsOpen}><summary>Ver probabilidades</summary><div class="egg-odds-list">${orelhaLine}${isLegend?"":odds}</div></details></div><button class="small" data-a="egg" data-tier="${t}" ${S.petEgg||S.level<v.level||(S.rebirths||0)<(v.rebirth||0)||S.coins<v.cost?"disabled":""}>💰${money(v.cost)}</button></article>`;
    }).join("");
    const active=new Set(S.equippedPets||[]);
    const list=S.pets.map(p=>{const d=PETS.find(x=>x.id===p.kind)||PETS[0];return `<div class="item"><span>${petFace(d)} <b>${esc(p.name)}</b> · Nv ${p.level||1}<br><small>${RAR[d.rarity][0]} · ${esc(d.ability)} · XP ${p.xp||0}/${100*Math.max(1,p.level||1)}</small></span><button class="small" data-a="petEquip" data-id="${esc(p.id)}">${active.has(p.id)?"Desequipar":"Equipar"}</button></div>`;}).join("");
    const egg=S.petEgg?`<div class="item"><span>🥚 Incubando ${esc(RAR[S.petEgg.tier]?.[0]||S.petEgg.tier)}<br><small>${Math.max(0,Math.ceil((S.petEgg.hatchAt-Date.now())/1000))}s</small></span>⏳</div>`:"";
    const catalog=PET_CATALOG_TIERS.map(t=>{const group=PETS.filter(p=>p.rarity===t);return `<details class="pet-catalog-group"><summary>${RAR[t][0]} · ${group.length} companheiros · ${group.filter(p=>(S.petDiscoveries||[]).includes(p.id)).length} descobertos</summary><div class="pet-catalog-grid">${group.map(p=>`<div class="pet-catalog-card"><span class="pet-catalog-emoji">${petFace(p)}</span><b>${(S.petDiscoveries||[]).includes(p.id)?esc(p.name):"???"}</b><small>${RAR[t][0]}</small><small>${(S.petDiscoveries||[]).includes(p.id)?esc(p.ability):"Descubra em ovos desta raridade ou de ovos superiores."}</small></div>`).join("")}</div></details>`;}).join("");
    $("tab-pets").innerHTML=`<h3>🐾 Companheiros</h3><p class="hint">31 pets em 11 raridades. O Cachorro Orelha possui todas as habilidades e um pouco mais de poder. Slots: Nv 5=1 · Nv 15=2 · Nv 25=3 · Nv 35=4 · Nv 50=5. Equipados ${active.size}/${petSlots()}.</p><h4>🥚 Ovos disponíveis</h4>${eggs}${egg}<h4>Seus pets (${S.pets.length})</h4>${list||"<p>Você ainda não tem pets. Abra um ovo para descobrir seu primeiro companheiro.</p>"}<h4>📚 Catálogo de companheiros (${PETS.length})</h4>${catalog}`;
  };
  function renderPetBuddies(){const box=$("petBuddy");if(!box)return;box.innerHTML=activePets().map((p,i)=>{const d=PETS.find(x=>x.id===p.kind)||PETS[0];return `<span class="pet-sprite pet-r-${d.rarity}" style="--pet-index:${i}">${petFace(d)}</span>`;}).join("");box.classList.toggle("hidden",!activePets().length);}
  function animatePetToTile(pet,index,kind="collect"){
    if(S.reduce||!tiles[index])return;
    const wrap=document.querySelector(".farm-wrap"),tile=tiles[index];if(!wrap||!tile)return;
    const wr=wrap.getBoundingClientRect(),tr=tile.getBoundingClientRect();
    const startX=Math.max(22,wr.width-42),startY=36,targetX=tr.left-wr.left+tr.width/2,targetY=tr.top-wr.top+tr.height/2;
    const sprite=document.createElement("span");sprite.className=`pet-action-flight pet-action-${kind}`;sprite.textContent=(PETS.find(x=>x.id===pet.kind)||PETS[0]).emoji;
    sprite.style.left=`${startX}px`;sprite.style.top=`${startY}px`;wrap.appendChild(sprite);
    const dx=targetX-startX,dy=targetY-startY;
    const animation=sprite.animate([
      {transform:"translate(0,0) scale(.7)",opacity:0},
      {transform:"translate(0,0) scale(1)",opacity:1,offset:.12},
      {transform:`translate(${dx}px,${dy}px) scale(1.12)`,opacity:1,offset:.78},
      {transform:`translate(${dx}px,${dy}px) scale(.62)`,opacity:0}
    ],{duration:1050,easing:"cubic-bezier(.2,.72,.25,1)"});
    animation.onfinish=()=>sprite.remove();
  }
  let nextPetAction=Date.now()+10000;function runPetActions(){if(role==="client"||Date.now()<nextPetAction)return;nextPetAction=Date.now()+10000;let changed=false,farmChanged=false;for(const p of activePets()){const d=PETS.find(x=>x.id===p.kind);if(!d)continue;const last=S.petLastActions[p.id]||0;if(Date.now()-last<10000)continue;S.petLastActions[p.id]=Date.now();const petSkillBoost=1+(S.skills?.petmaster||0)*.05;p.xp=(p.xp||0)+Math.round(10*(1+(rarityRank[d.rarity]||0)*.15)*petSkillBoost);changed=true;const need=100*Math.max(1,p.level||1);if(p.xp>=need){p.xp-=need;p.level=(p.level||1)+1;toast(`✨ ${d.name} subiu para o nível ${p.level}!`);changed=true;}for(const type of d.id==="orelha"?["harvest","seed","burst","xp","extra","mutation"]:[d.type])if(type==="harvest"){const i=F.t.findIndex(t=>t.crop&&t.stage===3);if(i>=0){animatePetToTile(p,i,"harvest");const t=F.t[i];addItem(t.crop,t.mut,1);S.stats.harvested++;if(t.mut==="giant")S.stats.giantHarvests=(S.stats.giantHarvests||0)+1;S.disc[t.crop+"|"+t.mut]=1;F.t[i]=mkTile();toast(`${d.emoji} ${p.name} recolheu uma fruta pronta!`);farmChanged=true;changed=true;}}else if(type==="seed"&&Math.random()<Math.min(.18,.025+(rarityRank[d.rarity]||0)*.01+(S.skills?.petmaster||0)*.003)){const pool=eligibleCrops().filter(c=>(rarityRank[c.r]||0)<=(rarityRank[d.rarity]||0));if(pool.length){const tileIndex=F.t.findIndex(t=>!!t.crop);if(tileIndex>=0)animatePetToTile(p,tileIndex,"seed");const c=rnd(pool);S.seeds[c.id]=(S.seeds[c.id]||0)+1;toast(`${d.emoji} ${p.name} encontrou ${c.n}!`);changed=true;}}else if(type==="grow"||type==="burst"){const eligible=F.t.map((t,i)=>({t,i})).filter(x=>x.t.crop&&x.t.stage<3);if(eligible.length){const {t,i}=rnd(eligible);animatePetToTile(p,i,"grow");const remain=Math.max(0,t.grow-t.prog),levelBonus=(1+Math.max(0,(p.level||1)-1)*.04)*petSkillBoost*(d.id==="orelha"?1.15:1),portion=type==="burst"?Math.min(.70,.30+(rarityRank[d.rarity]||0)*.045):Math.min(0.12+(rarityRank[d.rarity]||0)*.012,3000/Math.max(1,t.grow));t.prog=Math.min(t.grow,t.prog+Math.max(3000,remain*portion)*levelBonus);if(t.prog>=t.grow){t.stage=3;t.rdy=Date.now();}farmChanged=true;changed=true;}}else if(type==="xp"){addXp(5+(rarityRank[d.rarity]||0)*2);changed=true;}else if(type==="extra"){const i=F.t.findIndex(t=>t.crop&&t.stage===3);if(i>=0&&Math.random()<Math.min(.55,.12+(rarityRank[d.rarity]||0)*.04+(S.skills?.petmaster||0)*.01)){animatePetToTile(p,i,"extra");const t=F.t[i];addItem(t.crop,t.mut,1);toast(`${d.emoji} ${p.name} encontrou uma fruta extra!`);changed=true;}}else if(type==="mutation"){const i=F.t.findIndex(t=>t.crop&&t.stage<3&&t.mut==="normal");if(i>=0&&Math.random()<Math.min(.48,.08+(rarityRank[d.rarity]||0)*.038+(S.skills?.petmaster||0)*.008)){animatePetToTile(p,i,"mutation");F.t[i].mut=rollMut(i);toast(`${d.emoji} ${p.name} ajudou uma planta a sofrer mutação!`);farmChanged=true;changed=true;}}}if(farmChanged){renderFarm();broadcastFarm();}if(changed){updateUI();save();}}
  setInterval(runPetActions,5000);
  // ===== Pacotes de vendedor e atualização de coleções =====
  actions.vendorBuy=actions.vendorBuy||(()=>{});actions.evilDeal=actions.evilDeal||(()=>{});
  const handleBeforeVendorPackets=handle;
  handle=function(m){
    if(m&&m.t==="vendorSpawn"&&role==="client"){activeVendor=m.vendor||null;showVendorButton();return;}
    if(m&&m.t==="vendorGone"&&role==="client"){activeVendor=null;hideVendorButton();closeVendor();return;}
    if(m&&m.t==="vendorOpen"&&role==="client"){openVendor();return;}
    handleBeforeVendorPackets(m);
  };
  // All rarity eggs and pet slots are controlled by player level; pets grant only currently unlocked seeds.
  const updateUIV9Base=updateUI;updateUI=function(){updateUIV9Base();renderPetBuddies();};

  // Integração visual dos biomas e informações dos novos sistemas.
  applyBiomeTheme(S.activeBiome);

  const renderPlayersBase=renderPlayers;
  renderPlayers=function(){
    const list=Object.entries(players), rich=Math.max(...list.map(([,p])=>p.coins||0));
    $("players").innerHTML=list.map(([,p])=>`<li style="--c:${p.color}">${(p.coins||0)>=rich&&list.length>1?"👑 ":""}${esc(p.name)} ${p.title?`[${esc(p.title)}]`:""} · Nv ${p.lv||1} · 💰${money(p.coins||0)} · 🧺${p.hv||0}</li>`).join("");
  };
  // A cada três segundos, atualiza também o título escolhido no placar.
  ensureMissions(); ensureWeeklyMissions(); checkAchievements(); updateUI(); renderFarm();

  // ===== Tutorial interativo de primeira visita =====
  const TUTORIAL_STEPS=[
    ["🌻 Sua fazenda","Bem-vindo! Sua fazenda começa pequena. Use as setas do teclado para mover o seletor entre os canteiros e pressione ESPAÇO para plantar ou colher. Você também pode clicar com o mouse."],
    ["🌱 Sementes e plantio","Compre sementes na Loja, escolha uma na barra da fazenda, posicione o seletor com as setas e pressione ESPAÇO em um canteiro vazio."],
    ["⏳ Crescimento","Cada planta tem seu próprio tempo. A barra mostra o progresso. Clima, irrigadores, fertilizantes, habilidades e pets podem ajudar no crescimento."],
    ["🧺 Colheita","Quando a planta estiver madura, selecione o canteiro e pressione ESPAÇO. O botão Pegar tudo recolhe todas as plantas prontas da fazenda."],
    ["🛍️ Loja e quantidades","A Loja é organizada por raridade e preço. Os botões x1, x5, x10, x15 e x25 mostram a quantidade e o custo total sem se sobrepor."],
    ["🎒 Mochila","As frutas colhidas ficam na mochila. Na fazenda cooperativa, somente o host pode vender; os demais jogadores podem colher e guardar frutas normalmente."],
    ["📦 Encomendas","As encomendas pagam mais que a venda direta. Comprar faltantes considera frutas, sementes e plantas que já estão na horta."],
    ["🧭 Missões","Missões diárias e semanais oferecem objetivos e recompensas. A experiência foi reequilibrada para a progressão ser gradual."],
    ["🗺️ Biomas","Os biomas aparecem em ordem crescente de nível e custo. Para desbloquear um, você precisa cumprir os dois requisitos exibidos."],
    ["🌦️ Clima e eventos","Climas e eventos alteram crescimento, mutações e valores. O cronômetro do topo informa quando acontece a próxima mudança."],
    ["✨ Mutações","Mutações mudam a aparência e o valor das frutas. A mutação Gigante concede uma fruta especial de maior valor."],
    ["🧙 Comerciante viajante","O vendedor bom oferece frutas por 25% abaixo do valor de referência. As compras têm valor de revenda reduzido para impedir lucro automático."],
    ["👿 Comerciante das Sombras","A aposta custa exatamente 8.000 moedas. A chance de receber uma fruta de valor superior a 8.000 é de 25%; a chance de fruta comum é de 75%."],
    ["🐾 Pets e ovos","Compre ovos, choque pets e equipe-os nos espaços liberados pelo seu nível. As habilidades ajudam a colher, encontrar sementes e acelerar plantas."],
    ["♻️ Rebirth","O rebirth reinicia os itens da temporada e concede bônus permanentes. Os requisitos aumentam gradualmente para não exigir a fazenda máxima no primeiro rebirth."],
    ["👥 Multiplayer","Digite seu nome antes de criar ou entrar numa sala. O host mantém a fazenda compartilhada, registra compras e vendas e pode expulsar participantes."],
    ["⚙️ Configurações","Ajuste a música, efeitos sonoros, modo escuro e tela cheia. Cada jogador pode carregar seu próprio player do Spotify no navegador."],
    ["✅ Tudo pronto!","Você concluiu o guia. As ações de plantio e colheita respondem imediatamente; aproveite a fazenda e construa seu progresso com calma!"]
  ];
  let tutorialIndex=0;
  function renderTutorialStep(){
    const modal=$("tutorialModal"),step=TUTORIAL_STEPS[tutorialIndex];if(!modal||!step)return;
    $("tutorialStepLabel").textContent=`ETAPA ${tutorialIndex+1} DE ${TUTORIAL_STEPS.length}`;
    $("tutorialTitle").textContent=step[0];$("tutorialBody").innerHTML=`<p>${step[1]}</p>`;
    $("tutorialProgress").style.width=`${(tutorialIndex+1)/TUTORIAL_STEPS.length*100}%`;
    const next=$("tutorialNext");next.disabled=false;next.textContent=tutorialIndex===TUTORIAL_STEPS.length-1?"Concluir":"Próxima etapa";
  }
  function closeTutorial(){
    $("tutorialModal")?.classList.add("hidden");S.tutorialSeen=true;save();
  }
  function openTutorial(){const modal=$("tutorialModal");if(!modal)return;tutorialIndex=0;renderTutorialStep();modal.classList.remove("hidden");}
  $("tutorialNext")?.addEventListener("click",()=>{
    if(tutorialIndex<TUTORIAL_STEPS.length-1){tutorialIndex++;renderTutorialStep();}
    else closeTutorial();
  });
  $("tutorialCloseBtn")?.addEventListener("click",closeTutorial);
  $("tutorialSkipBtn")?.addEventListener("click",closeTutorial);
  document.addEventListener("keydown",event=>{const modal=$("tutorialModal");if(modal&&!modal.classList.contains("hidden")&&event.key==="Escape")closeTutorial();});
  actions.tutorial=()=>openTutorial();
})();
