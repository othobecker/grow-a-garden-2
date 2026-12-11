/* Grow a Garden 2D v14.4 — permissões, histórico e moderação da sala. */
(() => {
  "use strict";

  const $room = id => document.getElementById(id);
  const roomRequest = (action, payload = {}) => {
    if (role !== "client" || !hostConn || !hostConn.open) {
      toast("Você não está conectado à fazenda compartilhada.");
      return false;
    }
    hostConn.send({ t: "roomCommand", action, payload });
    return true;
  };

  // Pegar tudo é permitido para todos os participantes. O host valida e executa a colheita.
  actions.harvestAll = () => {
    if (role === "client") return roomRequest("harvestAll", {});
    return hostApply({ t: "harvestAll", from: "host" });
  };

  // Compras feitas por jogadores são registradas somente no histórico privado do host.
  S.purchaseHistory = Array.isArray(S.purchaseHistory) ? S.purchaseHistory : [];
  let purchaseBuyerOverride=null;
  let purchaseLoggedByAction=false;
  const txQueue=new Map();
  const txIgnoreUntil=new Map();
  const txLastRequestAt=new Map();
  const txSeenRequests=new Map();
  let txRequestPending=false;
  let txRequestPendingKind="";
  let buyRequestCart=[];
  let txLocalStatus="";
  function recordPurchase(buyer, product, quantity, total, category="Compra") {
    if (role !== "host" || !(total > 0)) return;
    S.purchaseHistory.unshift({id:`${Date.now()}-${Math.random().toString(36).slice(2,8)}`,at:Date.now(),buyer:String(buyer||"Jogador").slice(0,32),product:String(product||category).slice(0,90),category,quantity:Math.max(1,Math.floor(Number(quantity)||1)),total:Math.max(0,Math.round(total))});
    S.purchaseHistory=S.purchaseHistory.slice(0,120);save();renderHostSalesHistory();
  }
  function purchaseInfo(action,payload){
    const p=payload||{};
    if(action==="buySeed") {const c=CROPS[String(p.crop||"")];return {product:c?`${c.e} ${c.n} (sementes)`:"Sementes",quantity:Math.max(1,Math.floor(Number(p.qty)||1)),category:"Loja"};}
    if(action==="vendorBuy") {const c=CROPS[String(p.crop||"")];return {product:c?`${c.e} ${c.n}`:"Fruta do vendedor",quantity:1,category:"Comerciante bom"};}
    if(action==="evilDeal") return {product:"Aposta do Comerciante das Sombras",quantity:1,category:"Comerciante maligno"};
    if(action==="pack") return {product:"Semente Misteriosa",quantity:1,category:"Loja"};
    if(action==="egg") return {product:`Ovo ${String(p.tier||"comum")}`,quantity:1,category:"Pets"};
    if(action==="biome") return {product:({garden:"Horta Principal",greenhouse:"Estufa",moon:"Horta Lunar",desert:"Deserto Dourado",ocean:"Costa Oceânica",savanna:"Savana Dourada",volcano:"Vale Vulcânico",enchanted:"Floresta Encantada",crystal:"Caverna de Cristal",winter:"Vale Invernal",candy:"Reino dos Doces",sky:"Ilhas Celestes",jungle:"Selva Ancestral",marsh:"Pântano Fantasma"})[String(p.id||"")]||"Bioma",quantity:1,category:"Biomas"};
    if(action==="structureBuy") return {product:({irrigator:"Irrigador"})[String(p.kind||"")]||"Equipamento",quantity:1,category:"Oficina"};
    if(action==="fertBuy") return {product:({growth:"Fertilizante de Crescimento",mutation:"Fertilizante de Mutação",harvest:"Fertilizante de Colheita",irrigation:"Fertilizante de Irrigação"})[String(p.type||"")]||"Fertilizante",quantity:Math.max(1,Math.floor(Number(p.qty)||1)),category:"Oficina"};
    if(action==="upgrade") return {product:`Melhoria ${String(p.which||"")}`,quantity:1,category:"Melhorias"};
    if(action==="buyOrder") return {product:"Itens faltantes de encomenda",quantity:Math.max(1,Math.floor(Number(p.qty)||1)),category:"Encomendas"};
    return null;
  }
  // A venda é exclusiva do host tanto na interface quanto na validação do host.
  const previousRoomCommandHandler = roomCommandHandler;
  roomCommandHandler = (message, from) => {
    if (message?.action === "transactionRequest") {
      receiveTransactionRequest(message.payload || {}, from);
      return;
    }
    if (message?.action === "sellVoteCast" && role === "host") {
      const p = message.payload || {};
      if (!activeSellVote) {
        activeSellVote = { proposer: String(p.voterName || "Jogador").slice(0, 18), expiresAt: Date.now() + 20000, votes: {} };
      }
      activeSellVote.votes[from] = !!p.choice;
      broadcast({ t: "roomCommand", action: "sellVoteSync", payload: { vote: activeSellVote } });
      renderSellVoteWidget();
      resolveSellVote();
      return;
    }
    if (message?.action === "sellVoteSync") {
      activeSellVote = message.payload?.vote || null;
      renderSellVoteWidget();
      return;
    }
    if (message?.action === "sell" || message?.action === "buySeed") {
      reply(from, { t: "roomActionError", text: message.action === "sell" ? "Envie um pedido de venda pela Mochila para o host autorizar." : "Envie um pedido de compra pela Loja para o host autorizar." });
      return;
    }
    const before=Number(S.coins)||0, info=purchaseInfo(message?.action,message?.payload);
    purchaseBuyerOverride=players[from]?.name||"Jogador";purchaseLoggedByAction=false;
    if (typeof previousRoomCommandHandler === "function") previousRoomCommandHandler(message, from);
    const spent=Math.max(0,before-(Number(S.coins)||0));
    if(info&&spent>0&&!purchaseLoggedByAction)recordPurchase(purchaseBuyerOverride,info.product,info.quantity,spent,info.category);
    purchaseBuyerOverride=null;purchaseLoggedByAction=false;
  };

  const previousSellKeys = sellKeys;
  sellKeys = keys => {
    if (role === "client") {
      toast("🔒 Somente o host pode vender frutas nesta sala.");
      return false;
    }

    const beforeSold = Number(S.stats?.sold) || 0;
    const picked = (Array.isArray(keys) ? keys : []).map(key => {
      const qty = Math.max(0, Math.floor(Number(S.items?.[key]) || 0));
      if (!qty) return null;
      const parsed = parseKey(key);
      const crop = CROPS[parsed.c];
      if (!crop) return null;
      return {
        cropId: crop.id,
        name: crop.n,
        emoji: crop.e,
        mutation: MUT[parsed.m]?.n || "Normal",
        mutationIcon: MUT[parsed.m]?.i || "",
        quantity: qty,
        unit: Math.round(unitValue(key))
      };
    }).filter(Boolean);

    const sold = previousSellKeys(keys);
    const afterSold = Number(S.stats?.sold) || 0;
    const quantity = afterSold - beforeSold;

    if (role === "host" && quantity > 0) {
      const total = picked.reduce((sum, item) => sum + item.quantity * item.unit, 0);
      S.salesHistory = Array.isArray(S.salesHistory) ? S.salesHistory : [];
      S.salesHistory.unshift({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        at: Date.now(),
        seller: String(players.host?.name || S.name || "Host").slice(0, 32),
        quantity,
        total: Math.round(total),
        items: picked
      });
      S.salesHistory = S.salesHistory.slice(0, 100);
      save();
      renderHostSalesHistory();
    }
    return sold;
  };

  actions.sell = data => {
    if (role === "client") return toast("🔒 Somente o host pode vender frutas nesta sala.");
    return sellKeys([data.k]);
  };
  actions.sellAll = () => {
    if (role === "client") return toast("🔒 Somente o host pode vender frutas nesta sala.");
    return sellKeys(Object.keys(S.items || {}));
  };

  const txMoney = n => Math.max(0,Math.round(Number(n)||0));
  function transactionRequestToHost(kind,items){
    if(role!=="client"||!hostConn||!hostConn.open){toast("Entre em uma sala para pedir autorização ao host.");return false;}
    if(txRequestPending){toast("Você já tem uma solicitação aguardando resposta.");return false;}
    const clean=Array.isArray(items)?items.slice(0,12):[];
    if(!clean.length){toast("Selecione pelo menos um item.");return false;}
    txRequestPending=true;txRequestPendingKind=kind;txLocalStatus="Pedido enviado ao host. Aguardando autorização.";
    try{hostConn.send({t:"roomCommand",action:"transactionRequest",payload:{kind,items:clean,requestId:`${Date.now()}-${Math.random().toString(36).slice(2,9)}`}});}
    catch(error){txRequestPending=false;txRequestPendingKind="";txLocalStatus="Não foi possível enviar o pedido. Confira sua conexão com a sala.";renderClientTransactionStatus();toast(txLocalStatus);return false;}
    toast("📨 Solicitação enviada ao host.");renderClientTransactionStatus();return true;
  }
  function renderClientTransactionStatus(){
    const bag=$room("txSellStatus"),shop=$room("txBuyStatus");
    [bag,shop].forEach(el=>{if(el)el.textContent=txLocalStatus||(txRequestPending?"Solicitação pendente do host.":"Nenhuma solicitação pendente.");});
  }
  function addBuyCart(cropId,quantity){
    const crop=CROPS[String(cropId||"")],qty=Math.floor(Number(quantity)||0);
    if(!crop||crop.seed<=0||crop.r==="special"||!cropUnlocked(crop)){toast("Semente indisponível ou bloqueada.");return;}
    if(!Number.isInteger(qty)||qty<1||qty>25){toast("Escolha uma quantidade entre 1 e 25.");return;}
    const row=buyRequestCart.find(item=>item.cropId===crop.id);
    if(row)row.qty=Math.min(999,row.qty+qty);else if(buyRequestCart.length<12)buyRequestCart.push({cropId:crop.id,qty});
    else{toast("O pedido pode conter até 12 tipos de item.");return;}
    txLocalStatus="Itens adicionados ao pedido. Confira o total antes de enviar.";
    renderShop();
  }
  function buyCartHtml(){
    const rows=buyRequestCart.map((item,index)=>{const crop=CROPS[item.cropId];return crop?`<div class="tx-cart-row"><span>${crop.e} ${esc(crop.n)} ×${item.qty}</span><b>${money(crop.seed*item.qty)}</b><button class="small" data-a="txRemoveBuy" data-index="${index}" aria-label="Remover item">×</button></div>`:"";}).join("");
    const total=buyRequestCart.reduce((sum,item)=>sum+(CROPS[item.cropId]?.seed||0)*item.qty,0);
    return `<section class="tx-client-box"><h4>🛒 Pedido de compra para o host</h4>${rows||`<p class="hint">Clique nas quantidades das sementes acima para adicionar mais de um item ao pedido.</p>`}<div class="tx-client-total">Total da compra: <b>💰${money(total)}</b></div><div class="tx-client-actions"><button class="small primary" data-a="txSubmitBuy" ${!buyRequestCart.length||txRequestPending?"disabled":""}>Enviar pedido ao host</button><button class="small" data-a="txClearBuy" ${!buyRequestCart.length||txRequestPending?"disabled":""}>Limpar</button></div><small id="txBuyStatus" class="tx-client-status">${esc(txLocalStatus||"O host precisa aceitar a compra.")}</small></section>`;
  }
  function sellRequestHtml(){
    const rows=Object.keys(S.items||{}).filter(key=>(Number(S.items[key])||0)>0).map(key=>{
      const parsed=parseKey(key),crop=CROPS[parsed.c];if(!crop)return "";
      const qty=Number(S.items[key])||0,unit=txMoney(unitValue(key));
      return `<label class="tx-sell-row"><input type="checkbox" class="tx-sell-check" data-key="${esc(key)}"><span>${crop.e} ${esc(crop.n)} ${parsed.m!=="normal"?`· ${esc(MUT[parsed.m]?.n||parsed.m)}`:""}<small>Disponível: ${qty} · ${money(unit)} cada</small></span><input class="tx-sell-qty" data-key="${esc(key)}" type="number" min="1" max="${qty}" value="${qty}" inputmode="numeric" aria-label="Quantidade a vender"></label>`;
    }).join("");
    return `<section class="tx-client-box"><h4>💰 Solicitar venda ao host</h4>${rows||`<p class="hint">Sua mochila está vazia.</p>`}<div class="tx-client-total">Total estimado: <b id="txSellTotal">💰0</b></div><div class="tx-client-actions"><button class="small primary" data-a="txSubmitSell" ${!rows||txRequestPending?"disabled":""}>Enviar pedido de venda</button></div><small id="txSellStatus" class="tx-client-status">${esc(txLocalStatus||"O host precisa aceitar a venda.")}</small></section>`;
  }
  function receiveTransactionRequest(payload,from){
    if(role!=="host"||!from||!conns[from])return;
    const now=Date.now(),ignoredUntil=txIgnoreUntil.get(from)||0;
    if(ignoredUntil>now){reply(from,{t:"transactionStatus",status:"ignored",message:"O host está ignorando seus pedidos temporariamente."});return;}
    if(ignoredUntil)txIgnoreUntil.delete(from);
    if([...txQueue.values()].some(r=>r.from===from)){reply(from,{t:"transactionStatus",status:"pending",message:"Você já possui uma solicitação aguardando o host."});return;}
    if(now-(txLastRequestAt.get(from)||0)<1800){reply(from,{t:"transactionStatus",status:"error",message:"Aguarde um instante antes de enviar outro pedido."});return;}
    txLastRequestAt.set(from,now);
    const requestId=String(payload.requestId||"").slice(0,80),dedupeKey=`${from}:${requestId}`;
    if(!requestId){reply(from,{t:"transactionStatus",status:"error",message:"Pedido sem identificador válido. Reabra a solicitação."});return;}
    if(txSeenRequests.has(dedupeKey)){reply(from,{t:"transactionStatus",status:"duplicate",message:"Este pedido já foi recebido. Não envie a mesma solicitação novamente."});return;}
    const kind=payload.kind;
    if(!["buy","sell"].includes(kind)||!Array.isArray(payload.items)||payload.items.length<1||payload.items.length>12){reply(from,{t:"transactionStatus",status:"error",message:"Solicitação inválida."});return;}
    const seen=new Set(),items=[];let total=0;
    for(const raw of payload.items){
      const qty=Number(raw?.qty);
      if(!Number.isSafeInteger(qty)||qty<1||qty>999){reply(from,{t:"transactionStatus",status:"error",message:"Quantidade inválida no pedido."});return;}
      if(kind==="buy"){
        const crop=CROPS[String(raw.cropId||"")];if(!crop||crop.seed<=0||crop.r==="special"||!cropUnlocked(crop)||seen.has(crop.id)){reply(from,{t:"transactionStatus",status:"error",message:"Uma das sementes não está disponível para compra."});return;}
        seen.add(crop.id);const unit=txMoney(crop.seed);items.push({cropId:crop.id,label:`${crop.e} ${crop.n} (semente)`,qty,unit});total+=unit*qty;
      }else{
        const key=String(raw.key||""),parsed=parseKey(key),crop=CROPS[parsed.c];if(!crop||!MUT[parsed.m]||!Number.isFinite(parsed.x)||seen.has(key)||(Number(S.items?.[key])||0)<qty){reply(from,{t:"transactionStatus",status:"error",message:"Um dos itens não está mais disponível na mochila."});return;}
        seen.add(key);const unit=txMoney(unitValue(key));items.push({key,cropId:crop.id,label:`${crop.e} ${crop.n}${parsed.m!=="normal"?` · ${MUT[parsed.m].n}`:""}`,qty,unit,mutation:parsed.m});total+=unit*qty;
      }
    }
    if(!Number.isSafeInteger(total)||total<=0){reply(from,{t:"transactionStatus",status:"error",message:"O valor total do pedido é inválido."});return;}
    txSeenRequests.set(dedupeKey,now);
    const request={id:`tx-${Date.now()}-${Math.random().toString(36).slice(2,8)}`,requestId,from,playerName:String(players[from]?.name||"Jogador").slice(0,32),kind,items,total,at:now};
    txQueue.set(request.id,request);reply(from,{t:"transactionStatus",status:"pending",message:"Seu pedido chegou ao host e está aguardando aprovação."});
    renderHostSalesHistory();toast(`📨 ${request.playerName} solicitou ${kind==="buy"?"uma compra":"uma venda"}.`);
  }
  function removeTransaction(request){txQueue.delete(request.id);}
  function respondTransaction(request,status,message){reply(request.from,{t:"transactionStatus",status,message});}
  function handleTransactionDecision(requestId,decision){
    if(role!=="host")return;
    const request=txQueue.get(String(requestId||""));if(!request)return;
    if(decision==="reject"){
      removeTransaction(request);respondTransaction(request,"rejected","O host recusou sua solicitação.");renderHostSalesHistory();toast(`Pedido de ${request.playerName} recusado.`);return;
    }
    if(decision==="ignore"){
      removeTransaction(request);txIgnoreUntil.set(request.from,Date.now()+180000);respondTransaction(request,"ignored","O host ignorou suas solicitações por 3 minutos.");renderHostSalesHistory();toast(`Pedidos de ${request.playerName} ignorados por 3 minutos. Outros jogadores não foram afetados.`);return;
    }
    if(decision!=="accept")return;
    let total=0,quantity=0;
    if(request.kind==="buy"){
      const validated=[];
      for(const item of request.items){const crop=CROPS[item.cropId],qty=Number(item.qty);if(!crop||!cropUnlocked(crop)||!Number.isSafeInteger(qty)||qty<1||qty>999){removeTransaction(request);respondTransaction(request,"error","A compra não foi realizada: item ou quantidade inválida.");renderHostSalesHistory();return;}validated.push({crop,qty});total+=crop.seed*qty;quantity+=qty;}
      total=txMoney(total);if(S.coins<total){removeTransaction(request);respondTransaction(request,"error","A fazenda não possui moedas suficientes para aprovar essa compra.");renderHostSalesHistory();toast("Saldo insuficiente para aprovar a compra.");return;}
      S.coins-=total;for(const entry of validated){S.seeds[entry.crop.id]=(S.seeds[entry.crop.id]||0)+entry.qty;S.stats.fruitBought=(S.stats.fruitBought||0)+entry.qty;S.stats.fruitSpend=(S.stats.fruitSpend||0)+entry.crop.seed*entry.qty;}
      if(!sel||!(S.seeds[sel]>0))sel=validated[0]?.crop.id||sel;
      recordPurchase(request.playerName,validated.map(x=>`${x.crop.n} ×${x.qty}`).join(", "),quantity,total,"Compra autorizada");
    }else{
      const validated=[];
      for(const item of request.items){const qty=Number(item.qty),available=Number(S.items?.[item.key])||0,parsed=parseKey(item.key),crop=CROPS[parsed.c];if(!crop||!MUT[parsed.m]||!Number.isSafeInteger(qty)||qty<1||available<qty){removeTransaction(request);respondTransaction(request,"error","A venda não foi realizada: os itens mudaram ou não estão mais disponíveis.");renderHostSalesHistory();return;}const unit=txMoney(unitValue(item.key));validated.push({item,crop,parsed,qty,unit});total+=unit*qty;quantity+=qty;}
      total=txMoney(total);if(!total){removeTransaction(request);respondTransaction(request,"error","O valor da venda ficou inválido.");renderHostSalesHistory();return;}
      const historyItems=[];
      for(const entry of validated){S.items[entry.item.key]-=entry.qty;if(S.items[entry.item.key]<=0)delete S.items[entry.item.key];historyItems.push({cropId:entry.crop.id,name:entry.crop.n,emoji:entry.crop.e,mutation:MUT[entry.parsed.m].n,mutationIcon:MUT[entry.parsed.m].i,quantity:entry.qty,unit:entry.unit});}
      awardCoins(total);S.stats.sold=(S.stats.sold||0)+quantity;if(total>(S.stats.bestSale||0))S.stats.bestSale=total;
      if(typeof addXp==="function")addXp(Math.ceil(quantity/5));if(typeof progressMission==="function")progressMission("sell",quantity);
      S.salesHistory=Array.isArray(S.salesHistory)?S.salesHistory:[];S.salesHistory.unshift({id:request.id,at:Date.now(),seller:request.playerName,quantity,total,items:historyItems});S.salesHistory=S.salesHistory.slice(0,100);
    }
    removeTransaction(request);respondTransaction(request,"accepted",request.kind==="buy"?`Compra autorizada: ${quantity} sementes adicionadas por ${money(total)} moedas.`:`Venda autorizada: você recebeu ${money(total)} moedas.`);
    save();updateUI();updateHud();renderHostSalesHistory();if(typeof publishSharedState==="function")publishSharedState();
    toast(`${request.kind==="buy"?"Compra":"Venda"} de ${request.playerName} aprovada · 💰${money(total)}.`);
  }
  actions.txAccept=d=>handleTransactionDecision(d.id,"accept");
  actions.txReject=d=>handleTransactionDecision(d.id,"reject");
  actions.txIgnore=d=>handleTransactionDecision(d.id,"ignore");
  actions.txRemoveBuy=d=>{const index=Math.floor(Number(d.index));if(index>=0&&index<buyRequestCart.length)buyRequestCart.splice(index,1);renderShop();};
  actions.txClearBuy=()=>{if(txRequestPending)return;buyRequestCart=[];renderShop();};
  actions.txSubmitBuy=()=>{if(txRequestPending)return;transactionRequestToHost("buy",buyRequestCart.map(item=>({cropId:item.cropId,qty:item.qty})));};
  actions.txSubmitSell=()=>{
    if(txRequestPending)return;
    const panel=$room("tab-bag"),items=[];
    panel?.querySelectorAll(".tx-sell-check:checked").forEach(check=>{const key=check.dataset.key,qtyInput=[...panel.querySelectorAll(".tx-sell-qty")].find(input=>input.dataset.key===key),qty=Math.floor(Number(qtyInput?.value)||0);if(qty>0)items.push({key,qty});});
    transactionRequestToHost("sell",items);
  };
  function updateSellEstimate(){
    const panel=$room("tab-bag"),target=$room("txSellTotal");if(!panel||!target)return;
    let total=0;panel.querySelectorAll(".tx-sell-check:checked").forEach(check=>{const key=check.dataset.key,input=[...panel.querySelectorAll(".tx-sell-qty")].find(el=>el.dataset.key===key),qty=Math.floor(Number(input?.value)||0),available=Number(S.items?.[key])||0;if(qty>0&&qty<=available)total+=unitValue(key)*qty;});target.textContent=`💰${money(total)}`;
  }
  const previousHandle = handle;
  handle = message => {
    if(message?.t==="transactionStatus"){
      if(message.status!=="pending"){
        const wasBuy=txRequestPendingKind==="buy";txRequestPending=false;
        if(message.status==="accepted"&&wasBuy)buyRequestCart=[];
        txRequestPendingKind="";
      }
      txLocalStatus=String(message.message||"Solicitação atualizada.");renderClientTransactionStatus();
      if(message.status!=="pending")toast(message.message||"Status do pedido atualizado.");
      if(role==="client"){if(tab==="shop")renderShop();if(tab==="bag")renderBag();}
      return;
    }
    if (message?.t === "roomKicked") {
      toast(message.message || "Você foi removido desta sala pelo host.");
      resetNet();
      setStatus("Você saiu da sala", "bad");
      return;
    }
    previousHandle(message);
  };
  function renderHostSalesHistory() {
    const panel = $room("hostSalesPanel");
    if (!panel) return;
    const isHost = role === "host";
    panel.classList.toggle("hidden", !isHost);
    if (!isHost) {
      panel.innerHTML = "";
      return;
    }

    const history = Array.isArray(S.salesHistory) ? S.salesHistory.slice(0, 25) : [];
    const purchases = Array.isArray(S.purchaseHistory) ? S.purchaseHistory.slice(0, 25) : [];
    const rows = history.map(entry => {
      const when = new Date(Number(entry.at) || Date.now()).toLocaleString("pt-BR");
      const products = (entry.items || []).map(item =>
        `${item.emoji || "🍓"} ${esc(item.name || item.cropId || "Fruta")}${item.mutation && item.mutation !== "Normal" ? ` ${esc(item.mutation)}` : ""} ×${Math.max(0, Number(item.quantity) || 0)}`
      ).join("<br>");
      return `<article class="sale-history-entry"><div class="sale-history-heading"><b>🧾 ${Math.max(0, Number(entry.quantity) || 0)} item(ns) · 💰${money(entry.total || 0)}</b><time>${esc(when)}</time></div><p><b>Vendedor:</b> ${esc(entry.seller || "Host")}</p><p class="sale-history-products">${products || "Itens não detalhados"}</p></article>`;
    }).join("");

    const purchaseRows=purchases.map(entry=>`<article class="sale-history-entry purchase-history-entry"><div class="sale-history-heading"><b>🛒 ${Math.max(1,Number(entry.quantity)||1)} unidade(s) · −💰${money(entry.total||0)}</b><time>${esc(new Date(Number(entry.at)||Date.now()).toLocaleString("pt-BR"))}</time></div><p><b>Comprador:</b> ${esc(entry.buyer||"Jogador")} · <b>Categoria:</b> ${esc(entry.category||"Compra")}</p><p>${esc(entry.product||"Produto")}</p></article>`).join("");
    const requestCards=[...txQueue.values()].sort((a,b)=>a.at-b.at).map(request=>{
      const isBuy=request.kind==="buy";
      const itemRows=request.items.map(item=>`<li>${esc(item.label)} ×${item.qty} · ${money(item.unit)} cada · <b>${money(item.unit*item.qty)}</b></li>`).join("");
      return `<article class="tx-request-card"><div class="tx-request-head"><b>${isBuy?"🛒 Pedido de compra":"💰 Pedido de venda"} — ${esc(request.playerName)}</b><time>${esc(new Date(request.at).toLocaleTimeString("pt-BR"))}</time></div><ul>${itemRows}</ul><div class="tx-request-total">${isBuy?"Total que será cobrado":"Total que será pago"}: <b>💰${money(request.total)}</b></div><div class="tx-request-actions"><button class="small primary" data-a="txAccept" data-id="${esc(request.id)}">Aceitar</button><button class="small danger" data-a="txReject" data-id="${esc(request.id)}">Recusar</button><button class="small tx-ignore" data-a="txIgnore" data-id="${esc(request.id)}">Ignorar este jogador por 3 minutos</button></div></article>`;
    }).join("");
    panel.innerHTML = `<h3>🔐 Histórico da sala — somente host</h3><p class="hint">Somente o host vê o histórico e autoriza compras e vendas dos participantes. Encomendas continuam sem aprovação.</p>${requestCards?`<h4>📨 Solicitações pendentes (${txQueue.size})</h4>${requestCards}`:""}<h4>🛒 Compras</h4>${purchaseRows||`<p class="empty-history">Ainda não houve compras registradas.</p>`}<h4>💰 Vendas</h4>${rows || `<p class="empty-history">Ainda não houve vendas nesta sala.</p>`}`;
  }

  const previousRenderPlayers = renderPlayers;
  renderPlayers = () => {
    const list = Object.entries(players);
    const richest = Math.max(0, ...list.map(([, player]) => Number(player.coins) || 0));
    const listElement = $room("players");
    if (listElement) {
      listElement.innerHTML = list.map(([id, player]) => {
        const host = id === "host";
        const crown = list.length > 1 && (Number(player.coins) || 0) >= richest ? "👑 " : "";
        const kick = role === "host" && !host
          ? `<button type="button" class="small danger kick-player" data-a="kick" data-id="${esc(id)}" title="Remover ${esc(player.name)} da sala">Expulsar</button>`
          : (host && role === "host" ? `<span class="host-label">HOST</span>` : "");
        return `<li class="player-entry" style="--c:${esc(player.color || "#77a77d")}"><span class="player-entry-name">${crown}${esc(player.name || "Jogador")}${player.title ? ` [${esc(player.title)}]` : ""} · Nv ${player.lv || 1} · 💰${money(player.coins || 0)} · 🧺${player.hv || 0}</span>${kick}</li>`;
      }).join("");
    }
    renderHostSalesHistory();
    if (!listElement && typeof previousRenderPlayers === "function") previousRenderPlayers();
  };

  function kickPlayer(peerId) {
    if (role !== "host") {
      toast("Somente o host pode remover participantes.");
      return;
    }
    const id = String(peerId || "");
    if (!id || id === "host" || !players[id]) return;
    const player = players[id];
    if (!confirm(`Remover ${player.name} da sala?`)) return;
    const connection = conns[id];
    if (connection?.open) {
      try { connection.send({ t: "roomKicked", message: "O host removeu você desta sala." }); } catch (error) { console.warn("Não foi possível enviar o aviso de expulsão.", error); }
    }
    addChat("Sala", "#888", `${player.name} foi removido pelo host`);
    delete players[id]; delete book[id]; delete conns[id]; pendingConns.delete(id);
    pushPlayers();
    // Mantém a conexão viva só o suficiente para o aviso de expulsão ser entregue.
    setTimeout(() => { try { connection?.close(); } catch (error) { console.warn("Falha ao fechar a conexão removida.", error); } }, 250);
  }
  actions.kick = data => kickPlayer(data.id);

  // O cliente recebe aviso explícito de expulsão; transações também recebem status no handler acima.

  // Registra também compras iniciadas diretamente pelo host na própria interface.
  function wrapHostPurchase(actionName, describe) {
    const beforeAction=actions[actionName];
    if(typeof beforeAction!=="function")return;
    actions[actionName]=data=>{
      if(role!=="host")return beforeAction(data);
      const before=Number(S.coins)||0;
      const result=beforeAction(data);
      const spent=Math.max(0,before-(Number(S.coins)||0));
      const info=describe(data||{});
      if(spent>0&&info){recordPurchase(purchaseBuyerOverride||players.host?.name||S.name,info.product,info.quantity,spent,info.category);if(purchaseBuyerOverride)purchaseLoggedByAction=true;}
      return result;
    };
  }
  wrapHostPurchase("buy",d=>({product:`${CROPS[String(d.c||"")]?.n||"Semente"} (sementes)`,quantity:Math.max(1,Math.floor(Number(d.n)||1)),category:"Loja"}));
  wrapHostPurchase("vendorBuy",d=>({product:CROPS[String(d.crop||"")]?.n||"Fruta do vendedor",quantity:1,category:"Comerciante bom"}));
  wrapHostPurchase("evilDeal",()=>({product:"Aposta do Comerciante das Sombras",quantity:1,category:"Comerciante maligno"}));
  wrapHostPurchase("pack",()=>({product:"Semente Misteriosa",quantity:1,category:"Loja"}));
  wrapHostPurchase("egg",d=>({product:`Ovo ${String(d.tier||"comum")}`,quantity:1,category:"Pets"}));
  wrapHostPurchase("biome",d=>({product:({garden:"Horta Principal",greenhouse:"Estufa",moon:"Horta Lunar",desert:"Deserto Dourado",ocean:"Costa Oceânica",savanna:"Savana Dourada",volcano:"Vale Vulcânico",enchanted:"Floresta Encantada",crystal:"Caverna de Cristal",winter:"Vale Invernal",candy:"Reino dos Doces",sky:"Ilhas Celestes",jungle:"Selva Ancestral",marsh:"Pântano Fantasma"})[String(d.id||"")]||"Bioma",quantity:1,category:"Biomas"}));
  wrapHostPurchase("structureBuy",d=>({product:({irrigator:"Irrigador"})[String(d.k||"")]||"Equipamento",quantity:1,category:"Oficina"}));
  wrapHostPurchase("fertBuy",d=>({product:({growth:"Fertilizante de Crescimento",mutation:"Fertilizante de Mutação",harvest:"Fertilizante de Colheita",irrigation:"Fertilizante de Irrigação"})[String(d.type||"")]||"Fertilizante",quantity:Math.max(1,Math.floor(Number(d.qty)||1)),category:"Oficina"}));
  wrapHostPurchase("upg",d=>({product:`Melhoria ${String(d.w||"")}`,quantity:1,category:"Melhorias"}));
  wrapHostPurchase("buyOrder",d=>({product:"Itens faltantes de encomenda",quantity:Math.max(1,Math.floor(Number(d.qty)||1)),category:"Encomendas"}));

  // O botão global de venda não fica disponível aos participantes clientes.
  const previousUpdateHud = updateHud;
  updateHud = () => {
    previousUpdateHud();
    const sellAllButton = $room("sellAllBtn");
    if (sellAllButton) {
      sellAllButton.classList.remove("hidden");
      sellAllButton.textContent = role !== "solo" ? "🗳️ Votar Vender Tudo" : "🛒 Vender tudo";
    }
  };

  // Clientes montam pedidos com vários itens. Nenhuma compra/venda é executada localmente.
  const renderShopBeforeTx=renderShop;
  renderShop=()=>{renderShopBeforeTx();if(role==="client"){$room("tab-shop")?.insertAdjacentHTML("beforeend",buyCartHtml());}};
  const renderBagBeforeTx=renderBag;
  renderBag=()=>{renderBagBeforeTx();if(role==="client"){$room("tab-bag").innerHTML=$room("tab-bag").innerHTML.replace(/<p class="readonly-note">[\s\S]*?<\/p>/,"");$room("tab-bag").insertAdjacentHTML("afterbegin",sellRequestHtml());}};
  const shopPanel=$room("tab-shop");
  if(shopPanel&&!shopPanel.dataset.txEstimateBound){shopPanel.dataset.txEstimateBound="true";shopPanel.addEventListener("click",event=>{const b=event.target.closest("[data-a='buy']");if(role==="client"&&b){event.preventDefault();event.stopPropagation();addBuyCart(b.dataset.c,b.dataset.n);}});}
  const bagPanel=$room("tab-bag");
  if(bagPanel&&!bagPanel.dataset.txEstimateBound){bagPanel.dataset.txEstimateBound="true";bagPanel.addEventListener("input",updateSellEstimate);bagPanel.addEventListener("change",updateSellEstimate);}
  const buyActionBeforeTx=actions.buy;
  actions.buy=data=>{if(role==="client"){addBuyCart(data?.c,data?.n);return;}return buyActionBeforeTx(data);};
  actions.sell=data=>{if(role==="client"){toast("Selecione os itens e quantidades na Mochila e envie o pedido ao host.");return;}return sellKeys([data.k]);};
  actions.sellAll=()=>{if(role==="client"){toast("Selecione os itens e quantidades na Mochila e envie o pedido ao host.");return;}return sellKeys(Object.keys(S.items||{}));};
  // O host aprova cada pedido individualmente e a lista expira se a sala ficar sem conexão.
  const resetNetBeforeTransactions=resetNet;
  resetNet=function(){txRequestPending=false;txRequestPendingKind="";buyRequestCart=[];txLocalStatus="Conexão encerrada. Entre em uma sala para enviar novos pedidos.";return resetNetBeforeTransactions();};
  setInterval(()=>{if(role!=="host")return;const now=Date.now();for(const [id,request] of txQueue){if(now-request.at>120000){txQueue.delete(id);respondTransaction(request,"expired","A solicitação expirou. Envie um novo pedido ao host.");}}for(const [id,until] of txIgnoreUntil)if(until<=now)txIgnoreUntil.delete(id);for(const [id,at] of txSeenRequests)if(now-at>10*60*1000)txSeenRequests.delete(id);if(txQueue.size)renderHostSalesHistory();},5000);
  
  let activeSellVote = null;
  let sellVoteTimerId = null;

  function renderSellVoteWidget() {
    const box = $room("sellVoteWidget");
    if (!box) return;
    if (!activeSellVote || role === "solo") {
      box.classList.add("hidden");
      return;
    }
    const totalPlayers = Math.max(1, Object.keys(players || {}).length);
    const yesCount = Object.values(activeSellVote.votes || {}).filter(v => v === true).length;
    const noCount = Object.values(activeSellVote.votes || {}).filter(v => v === false).length;
    const sec = Math.max(0, Math.ceil((activeSellVote.expiresAt - Date.now()) / 1000));
    const st = $room("sellVoteStatus"), tm = $room("sellVoteTimer");
    if (st) st.textContent = `${activeSellVote.proposer}: 👍 ${yesCount} | 👎 ${noCount} (${totalPlayers} na sala)`;
    if (tm) tm.textContent = `${sec}s`;
    box.classList.remove("hidden");
  }

  function resolveSellVote() {
    if (!activeSellVote) return;
    const totalPlayers = Math.max(1, Object.keys(players || {}).length);
    const yesCount = Object.values(activeSellVote.votes || {}).filter(v => v === true).length;
    const noCount = Object.values(activeSellVote.votes || {}).filter(v => v === false).length;
    const expired = Date.now() >= activeSellVote.expiresAt;

    if (yesCount > totalPlayers / 2) {
      activeSellVote = null;
      clearInterval(sellVoteTimerId);
      renderSellVoteWidget();
      if (role === "host") {
        sellKeys(Object.keys(S.items || {}));
        broadcast({ t: "roomCommand", action: "sellVoteSync", payload: { vote: null } });
      }
      toast("🗳️ Votação aprovada! Todas as frutas foram vendidas.");
    } else if (noCount >= Math.ceil(totalPlayers / 2) || expired) {
      activeSellVote = null;
      clearInterval(sellVoteTimerId);
      renderSellVoteWidget();
      if (role === "host") {
        broadcast({ t: "roomCommand", action: "sellVoteSync", payload: { vote: null } });
      }
      toast("🗳️ Votação encerrada: venda cancelada.");
    }
  }

  function castSellVote(choice) {
    if (role === "solo") return false;
    const voterId = myId || "local";
    const voterName = String(players[voterId]?.name || S.name || "Jogador").slice(0, 18);
    if (!activeSellVote) {
      activeSellVote = {
        proposer: voterName,
        expiresAt: Date.now() + 20000,
        votes: { [voterId]: choice }
      };
    } else {
      activeSellVote.votes[voterId] = choice;
    }
    if (role === "client") {
      roomRequest("sellVoteCast", { choice, voterName });
    } else {
      broadcast({ t: "roomCommand", action: "sellVoteSync", payload: { vote: activeSellVote } });
      resolveSellVote();
    }
    clearInterval(sellVoteTimerId);
    sellVoteTimerId = setInterval(() => { renderSellVoteWidget(); resolveSellVote(); }, 500);
    renderSellVoteWidget();
    return true;
  }

  actions.sellAll = () => {
    if (role !== "solo") return castSellVote(true);
    return sellKeys(Object.keys(S.items || {}));
  };

  $room("sellVoteYes")?.addEventListener("click", () => castSellVote(true));
  $room("sellVoteNo")?.addEventListener("click", () => castSellVote(false));

  renderPlayers();
  updateHud();
})();
