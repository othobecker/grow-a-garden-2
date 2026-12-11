/* Grow a Garden — Modo Servidor (hortas e lucro individuais, observação em 3D e alianças) */
(() => {
  "use strict";
  const $s = id => document.getElementById(id);
  const SRV_PREFIX = "gag-srv-";
  let srvRole = "none"; // "none" | "host" | "client"
  let srvPeer = null;
  let srvHostConn = null;
  let srvMyId = "";
  const srvConns = {};
  const srvMembers = {}; // id -> { id, name, color, lv, farm: { w, h, tiles } }
  const alliances = new Set(); // IDs de jogadores com aliança ativa
  const incomingAlliances = new Map(); // fromId -> fromName

  const randCode = () => Array.from({ length: 4 }, () =>
    "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[Math.floor(Math.random() * 32)]
  ).join("");

  function esc(str) {
    return String(str || "").replace(/[&<>"']/g, ch => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[ch]));
  }

  function setSrvStatus(text, cls = "") {
    const el = $s("srvStatus");
    if (!el) return;
    el.textContent = text;
    el.className = "status" + (cls ? " " + cls : "");
  }

  function addSrvChat(name, color, text) {
    const box = $s("srvChat");
    if (!box) return;
    const line = document.createElement("div");
    line.innerHTML = `<b style="color:${esc(color || "#2d6a43")}">${esc(name)}:</b> ${esc(text)}`;
    box.appendChild(line);
    box.scrollTop = box.scrollHeight;
  }

  function getLocalFarmSnapshot() {
    if (typeof ownFarm === "undefined" || !ownFarm) return { w: 3, h: 3, tiles: [] };
    return {
      w: ownFarm.w || 3,
      h: ownFarm.h || 3,
      tiles: (ownFarm.t || []).map(t => ({
        crop: t?.crop || null,
        stage: Number(t?.stage) || 0,
        mut: t?.mut || "normal"
      }))
    };
  }

  function sendToHostOrBroadcast(packet) {
    if (srvRole === "host") {
      Object.values(srvConns).forEach(c => { if (c.open) c.send(packet); });
    } else if (srvRole === "client" && srvHostConn?.open) {
      srvHostConn.send(packet);
    }
  }

  function syncMyFarmToServer() {
    if (srvRole === "none") return;
    const snap = getLocalFarmSnapshot();
    if (srvMembers[srvMyId]) {
      srvMembers[srvMyId].farm = snap;
      srvMembers[srvMyId].lv = Number(S?.level) || 1;
      srvMembers[srvMyId].name = S?.name || srvMembers[srvMyId].name;
    }
    const packet = {
      t: "srvFarmSync",
      id: srvMyId,
      name: S?.name || "Jogador",
      color: S?.color || "#2d6a43",
      lv: Number(S?.level) || 1,
      farm: snap
    };
    sendToHostOrBroadcast(packet);
  }

  let last3DRenderHash = "";

  function renderServerPlayersUI() {
    const list = $s("srvPlayersList");
    const reqBox = $s("srvAllyRequests");
    if (!list) return;

    const others = Object.values(srvMembers).filter(m => m.id !== srvMyId);
    if (!others.length) {
      list.innerHTML = `<li class="hint">Nenhum outro jogador conectado neste servidor ainda.</li>`;
    } else {
      list.innerHTML = others.map(m => {
        const allied = alliances.has(m.id);
        const statusIcon = allied
          ? `<span class="srv-ally-icon is-ally" title="Aliado ativo — horta desbloqueada no Mapa 3D">🤝</span>`
          : `<span class="srv-ally-icon is-neutral" title="Observando — faça aliança para mexer na horta">👤</span>`;
        return `<li class="player-entry srv-player-row ${allied ? "is-allied-row" : ""}" style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin:5px 0">
          <span class="srv-player-ident">${statusIcon}<b style="color:${esc(m.color)}">${esc(m.name)}</b> <small>(Nv ${m.lv || 1})</small> ${allied ? '<span class="ally-badge-pill">Aliado</span>' : ""}</span>
          ${allied
            ? `<button type="button" class="small danger" data-srv-break-ally="${esc(m.id)}">Desfazer aliança</button>`
            : `<button type="button" class="small primary" data-srv-ask-ally="${esc(m.id)}">🤝 Fazer aliança</button>`
          }
        </li>`;
      }).join("");
    }

    if (reqBox) {
      if (!incomingAlliances.size) {
        reqBox.innerHTML = "";
      } else {
        reqBox.innerHTML = Array.from(incomingAlliances.entries()).map(([fromId, fromName]) => `
          <div class="item" style="padding:6px 8px;margin:6px 0;display:flex;justify-content:space-between;align-items:center;gap:6px">
            <span>🤝 <b>${esc(fromName)}</b> quer fazer aliança com você!</span>
            <div style="display:flex;gap:4px">
              <button type="button" class="small primary" data-srv-accept-ally="${esc(fromId)}">Aceitar</button>
              <button type="button" class="small danger" data-srv-reject-ally="${esc(fromId)}">Recusar</button>
            </div>
          </div>
        `).join("");
      }
    }
  }

  // Renderiza as colheitas dos outros jogadores no mapa 3D (distantes da sua horta, com o nick flutuando logo acima)
  function renderServer3DFarms(force = false) {
    const layer = $s("serverFarmsLayer");
    if (!layer) return;
    const is3D = document.body.classList.contains("mode-3d");
    const others = Object.values(srvMembers).filter(m => m.id !== srvMyId && m.farm);

    if (srvRole === "none" || !is3D || !others.length) {
      last3DRenderHash = "";
      layer.classList.add("hidden");
      layer.innerHTML = "";
      return;
    }

    const stateHash = JSON.stringify(others.map(m => ({
      id: m.id,
      name: m.name,
      color: m.color,
      allied: alliances.has(m.id),
      w: m.farm.w,
      tiles: m.farm.tiles
    })));

    if (!force && stateHash === last3DRenderHash && !layer.classList.contains("hidden")) {
      return;
    }
    last3DRenderHash = stateHash;

    layer.classList.remove("hidden");
    layer.innerHTML = others.map((member, idx) => {
      const allied = alliances.has(member.id);
      const w = Math.max(3, member.farm.w || 3);
      const tilesHTML = (member.farm.tiles || []).map((t, tileIdx) => {
        const c = t?.crop && typeof CROPS !== "undefined" ? CROPS[t.crop] : null;
        let inner = "";
        if (c) {
          inner = typeof buildPlant3DHTML === "function"
            ? buildPlant3DHTML(c, t.stage || 1, t.mut || "normal")
            : `<span>${t.stage === 1 ? "🌱" : t.stage === 2 ? "🌿" : c.e}</span>`;
        }
        const tip = allied
          ? `Aliado (${esc(member.name)}): clique para colher ou plantar`
          : `Horta de ${esc(member.name)} (somente observação)`;
        return `<div class="srv-tile ${c && t.stage >= 3 ? "ready" : ""}" data-srv-owner="${esc(member.id)}" data-srv-tile="${tileIdx}" title="${tip}">
          <div class="plant plant-is-3d">${inner}</div>
        </div>`;
      }).join("");

      return `<div class="srv-neighbor-plot ${allied ? "is-allied" : "is-readonly"}" data-plot-slot="${idx}" style="--plot-cols:${w};--owner-color:${esc(member.color)}">
        <div class="srv-farm-nick ${allied ? "nick-allied" : ""}" style="border-color:${esc(member.color)}">
          <span class="srv-nick-badge">${allied ? "🤝" : "👁️"}</span>
          <b style="color:${esc(member.color)}">${esc(member.name)}</b>
          <small>${allied ? "Aliado" : "Observando"}</small>
        </div>
        <div class="srv-farm-grid" style="grid-template-columns:repeat(${w},minmax(0,1fr))">${tilesHTML}</div>
      </div>`;
    }).join("");
  }

  function handleServerPacket(packet, fromConnId = null) {
    if (!packet || typeof packet !== "object") return;

    if (srvRole === "host" && fromConnId) {
      if (["srvFarmSync", "srvChatMsg"].includes(packet.t)) {
        Object.entries(srvConns).forEach(([peerId, conn]) => {
          if (peerId !== fromConnId && conn.open) conn.send(packet);
        });
      }
      if (["srvAllyReq", "srvAllyAccept", "srvAllyBreak", "srvAllyWork"].includes(packet.t) && packet.to) {
        if (packet.to !== "host" && srvConns[packet.to]?.open) {
          srvConns[packet.to].send(packet);
          return;
        }
      }
    }

    switch (packet.t) {
      case "srvRoster":
        Object.keys(srvMembers).forEach(k => delete srvMembers[k]);
        Object.assign(srvMembers, packet.members || {});
        renderServerPlayersUI();
        renderServer3DFarms();
        break;
      case "srvFarmSync":
        if (packet.id && packet.id !== srvMyId) {
          srvMembers[packet.id] = {
            id: packet.id,
            name: packet.name,
            color: packet.color,
            lv: packet.lv,
            farm: packet.farm
          };
          renderServerPlayersUI();
          renderServer3DFarms();
        }
        break;
      case "srvChatMsg":
        addSrvChat(packet.name, packet.color, packet.text);
        break;
      case "srvAllyReq":
        if (packet.to === srvMyId && packet.from) {
          incomingAlliances.set(packet.from, packet.fromName || "Jogador");
          renderServerPlayersUI();
          if (typeof toast === "function") toast(`🤝 ${packet.fromName} pediu aliança com você! Abra a aba Servidor.`);
        }
        break;
      case "srvAllyAccept":
        if (packet.to === srvMyId && packet.from) {
          alliances.add(packet.from);
          incomingAlliances.delete(packet.from);
          renderServerPlayersUI();
          renderServer3DFarms();
          if (typeof toast === "function") toast(`🤝 Aliança confirmada com ${packet.fromName}! Colheita desbloqueada no Modo 3D.`);
        }
        break;
      case "srvAllyBreak":
        if (packet.to === srvMyId && packet.from) {
          alliances.delete(packet.from);
          renderServerPlayersUI();
          renderServer3DFarms();
          if (typeof toast === "function") toast(`💔 Aliança encerrada com ${packet.fromName}.`);
        }
        break;
      case "srvAllyWork":
        if (packet.to === srvMyId && alliances.has(packet.from)) {
          const idx = Number(packet.tileIndex);
          const tile = ownFarm?.t?.[idx];
          if (!tile || typeof act !== "function") break;
          if (packet.work === "harvest" && tile.crop && tile.stage >= 3) {
            act({ t: "harvest", i: idx });
            syncMyFarmToServer();
            if (typeof toast === "function") toast(`🤝 Seu aliado ${packet.fromName} colheu o canteiro #${idx + 1} para você!`);
          } else if (packet.work === "plant" && !tile.crop && packet.crop && typeof CROPS !== "undefined" && CROPS[packet.crop]) {
            S.seeds[packet.crop] = (S.seeds[packet.crop] || 0) + 1;
            act({ t: "plant", i: idx, crop: packet.crop });
            syncMyFarmToServer();
            if (typeof toast === "function") toast(`🤝 Seu aliado ${packet.fromName} plantou ${CROPS[packet.crop].n} no seu canteiro #${idx + 1}!`);
          }
        }
        break;
    }
  }

  function resetServer() {
    try { srvPeer?.destroy(); } catch (e) {}
    srvPeer = null;
    srvHostConn = null;
    srvRole = "none";
    srvMyId = "";
    Object.keys(srvConns).forEach(k => delete srvConns[k]);
    Object.keys(srvMembers).forEach(k => delete srvMembers[k]);
    alliances.clear();
    incomingAlliances.clear();
    ["srvRoomArea", "srvJoinArea", "srvLeaveBtn"].forEach(id => $s(id)?.classList.add("hidden"));
    if ($s("srvCreateBtn")) $s("srvCreateBtn").disabled = false;
    if ($s("srvJoinBtn")) $s("srvJoinBtn").disabled = false;
    setSrvStatus("Fora de servidor");
    renderServerPlayersUI();
    renderServer3DFarms();
  }

  function readSrvNick() {
    const inp = $s("srvNameInput");
    const val = (inp?.value || S?.name || "").trim();
    if (!val || val.length < 2) {
      if (typeof toast === "function") toast("Digite um nick válido antes de entrar no servidor.");
      inp?.focus();
      return null;
    }
    if (typeof S === "object" && S) S.name = val.slice(0, 14);
    if (inp) inp.value = S.name;
    return S.name;
  }

  // Criar servidor (Host)
  $s("srvCreateBtn")?.addEventListener("click", () => {
    if (typeof role !== "undefined" && role !== "solo") {
      if (typeof toast === "function") toast("Saia da sala Multiplayer cooperativa antes de abrir um Servidor.");
      return;
    }
    const nick = readSrvNick();
    if (!nick || typeof Peer === "undefined") return;
    resetServer();
    srvRole = "host";
    srvMyId = "host";
    srvMembers.host = { id: "host", name: nick, color: S.color || "#2d6a43", lv: S.level || 1, farm: getLocalFarmSnapshot() };
    setSrvStatus("Criando servidor...");

    const startHost = () => {
      const code = randCode();
      srvPeer = new Peer(SRV_PREFIX + code);
      srvPeer.on("open", () => {
        if ($s("srvRoomCode")) $s("srvRoomCode").textContent = code;
        $s("srvRoomArea")?.classList.remove("hidden");
        $s("srvLeaveBtn")?.classList.remove("hidden");
        $s("srvCreateBtn").disabled = true;
        $s("srvJoinBtn").disabled = true;
        setSrvStatus(`Servidor ativo (${code}) — hortas e lucro individuais`, "ok");
        renderServerPlayersUI();
        renderServer3DFarms();
      });
      srvPeer.on("error", err => {
        if (err.type === "unavailable-id") { srvPeer.destroy(); startHost(); }
        else setSrvStatus("Erro no servidor: " + err.type, "bad");
      });
      srvPeer.on("connection", conn => {
        conn.on("open", () => { srvConns[conn.peer] = conn; });
        conn.on("data", msg => {
          if (!msg || typeof msg !== "object") return;
          if (msg.t === "srvHello") {
            srvMembers[conn.peer] = {
              id: conn.peer,
              name: String(msg.name || "Jogador").slice(0, 14),
              color: msg.color || "#1e88e5",
              lv: Number(msg.lv) || 1,
              farm: msg.farm || { w: 3, h: 3, tiles: [] }
            };
            const roster = { t: "srvRoster", members: srvMembers };
            Object.values(srvConns).forEach(c => { if (c.open) c.send(roster); });
            renderServerPlayersUI();
            renderServer3DFarms();
            addSrvChat("Servidor", "#666", `${srvMembers[conn.peer].name} entrou no servidor.`);
            return;
          }
          handleServerPacket(msg, conn.peer);
        });
        conn.on("close", () => {
          const left = srvMembers[conn.peer];
          delete srvConns[conn.peer];
          delete srvMembers[conn.peer];
          alliances.delete(conn.peer);
          const roster = { t: "srvRoster", members: srvMembers };
          Object.values(srvConns).forEach(c => { if (c.open) c.send(roster); });
          renderServerPlayersUI();
          renderServer3DFarms();
          if (left) addSrvChat("Servidor", "#666", `${left.name} saiu do servidor.`);
        });
      });
    };
    startHost();
  });

  // Entrar em servidor (Cliente)
  $s("srvJoinBtn")?.addEventListener("click", () => $s("srvJoinArea")?.classList.toggle("hidden"));
  $s("srvConnectBtn")?.addEventListener("click", () => {
    if (typeof role !== "undefined" && role !== "solo") {
      if (typeof toast === "function") toast("Saia da sala Multiplayer cooperativa antes de entrar em um Servidor.");
      return;
    }
    const nick = readSrvNick();
    const code = ($s("srvCodeInput")?.value || "").trim().toUpperCase();
    if (!nick || code.length !== 4 || typeof Peer === "undefined") return;
    resetServer();
    srvRole = "client";
    setSrvStatus("Conectando ao servidor...");
    srvPeer = new Peer();
    srvPeer.on("open", id => {
      srvMyId = id;
      srvHostConn = srvPeer.connect(SRV_PREFIX + code, { reliable: true });
      srvHostConn.on("open", () => {
        srvHostConn.send({
          t: "srvHello",
          name: nick,
          color: S.color || "#e53935",
          lv: S.level || 1,
          farm: getLocalFarmSnapshot()
        });
        setSrvStatus(`Conectado ao servidor ${code} — lucro individual`, "ok");
        $s("srvLeaveBtn")?.classList.remove("hidden");
        $s("srvCreateBtn").disabled = true;
        $s("srvJoinBtn").disabled = true;
        $s("srvJoinArea")?.classList.add("hidden");
      });
      srvHostConn.on("data", msg => handleServerPacket(msg));
      srvHostConn.on("close", () => {
        if (typeof toast === "function") toast("Servidor encerrado pelo host.");
        resetServer();
      });
    });
  });

  $s("srvLeaveBtn")?.addEventListener("click", resetServer);
  $s("srvCopyBtn")?.addEventListener("click", () => {
    navigator.clipboard?.writeText($s("srvRoomCode")?.textContent || "");
    if (typeof toast === "function") toast("Código do servidor copiado!");
  });

  // Chat do servidor
  function sendSrvChat() {
    const inp = $s("srvChatInput");
    const text = (inp?.value || "").trim();
    if (!text || srvRole === "none") return;
    inp.value = "";
    const msg = { t: "srvChatMsg", name: S?.name || "Jogador", color: S?.color || "#2d6a43", text };
    addSrvChat(msg.name, msg.color, msg.text);
    sendToHostOrBroadcast(msg);
  }
  $s("srvChatBtn")?.addEventListener("click", sendSrvChat);
  $s("srvChatInput")?.addEventListener("keydown", e => { if (e.key === "Enter") sendSrvChat(); });

  // Ações de aliança na lista de jogadores
  $s("tab-server")?.addEventListener("click", e => {
    const ask = e.target.closest("[data-srv-ask-ally]");
    if (ask) {
      const targetId = ask.dataset.srvAskAlly;
      sendToHostOrBroadcast({ t: "srvAllyReq", from: srvMyId, fromName: S?.name || "Jogador", to: targetId });
      if (typeof toast === "function") toast("🤝 Pedido de aliança enviado!");
      return;
    }
    const acc = e.target.closest("[data-srv-accept-ally]");
    if (acc) {
      const targetId = acc.dataset.srvAcceptAlly;
      alliances.add(targetId);
      incomingAlliances.delete(targetId);
      sendToHostOrBroadcast({ t: "srvAllyAccept", from: srvMyId, fromName: S?.name || "Jogador", to: targetId });
      renderServerPlayersUI();
      renderServer3DFarms();
      if (typeof toast === "function") toast("🤝 Aliança aceita! Colheita do aliado desbloqueada no Modo 3D.");
      return;
    }
    const rej = e.target.closest("[data-srv-reject-ally]");
    if (rej) {
      incomingAlliances.delete(rej.dataset.srvRejectAlly);
      renderServerPlayersUI();
      return;
    }
    const brk = e.target.closest("[data-srv-break-ally]");
    if (brk) {
      const targetId = brk.dataset.srvBreakAlly;
      alliances.delete(targetId);
      sendToHostOrBroadcast({ t: "srvAllyBreak", from: srvMyId, fromName: S?.name || "Jogador", to: targetId });
      renderServerPlayersUI();
      renderServer3DFarms();
    }
  });

  // Clique nos canteiros vizinhos no Modo 3D: bloqueado se não for aliado; liberado se aliado
  $s("serverFarmsLayer")?.addEventListener("click", e => {
    const tile = e.target.closest(".srv-tile");
    if (!tile) return;
    e.stopPropagation();
    const ownerId = tile.dataset.srvOwner;
    if (!alliances.has(ownerId)) {
      if (typeof toast === "function") toast("👁️ Modo observação: faça aliança com este jogador para mexer na colheita dele.");
      return;
    }
    const tileIndex = Number(tile.dataset.srvTile);
    const member = srvMembers[ownerId];
    const targetTile = member?.farm?.tiles?.[tileIndex];
    if (targetTile && targetTile.crop && targetTile.stage >= 3) {
      sendToHostOrBroadcast({
        t: "srvAllyWork",
        work: "harvest",
        from: srvMyId,
        fromName: S?.name || "Aliado",
        to: ownerId,
        tileIndex
      });
      if (typeof toast === "function") toast(`🤝 Colhendo canteiro #${tileIndex + 1} do aliado ${member.name}!`);
    } else if (targetTile && !targetTile.crop && typeof sel === "string" && sel && S?.seeds?.[sel] > 0) {
      S.seeds[sel]--;
      if (typeof updateUI === "function") updateUI();
      sendToHostOrBroadcast({
        t: "srvAllyWork",
        work: "plant",
        crop: sel,
        from: srvMyId,
        fromName: S?.name || "Aliado",
        to: ownerId,
        tileIndex
      });
      if (typeof toast === "function") toast(`🤝 Plantando ${CROPS?.[sel]?.n || "semente"} na horta do aliado ${member.name}!`);
    } else {
      if (typeof toast === "function") toast("🤝 Canteiro ainda crescendo (ou selecione uma semente sua para plantar em espaço vazio).");
    }
  });

  // Sincronização periódica da própria horta e atualização quando entrar/sair do Modo 3D
  setInterval(syncMyFarmToServer, 1500);
  new MutationObserver(() => renderServer3DFarms()).observe(document.body, {
    attributes: true,
    attributeFilter: ["class"]
  });

  if ($s("srvNameInput") && typeof S === "object" && S?.name) {
    $s("srvNameInput").value = S.name;
  }

  window.GAGServerMode = Object.freeze({
    isActive: () => srvRole !== "none",
    renderUI: renderServerPlayersUI,
    render3DFarms: renderServer3DFarms,
    syncNow: syncMyFarmToServer
  });
})();
