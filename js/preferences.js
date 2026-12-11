/* Grow a Garden 2D — tema escuro, modo simples ultra-clean e player de áudio direto integrado. */
(() => {
  "use strict";
  const $pref = id => document.getElementById(id);
  const THEME_KEY = "gag-theme-dark-v1";
  const SPOTIFY_KEY = "gag-spotify-embed-v1";
  const STREAM_QUEUE_KEY = "gag-streaming-queue-v2";
  const darkToggle = $pref("darkModeChk");
  const spotifyInput = $pref("spotifyUrl");
  const spotifyPlayer = $pref("spotifyPlayer");
  const spotifyStatus = $pref("spotifyStatus");
  const streamQueueList = $pref("streamQueueList");
  const streamSearchResults = $pref("streamSearchResults");

  function escHtml(str) {
    return String(str || "").replace(/[&<>"']/g, ch => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[ch]));
  }

  function formatDuration(seconds) {
    const total = Math.max(0, Math.floor(Number(seconds) || 0));
    if (!total) return "Completa";
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    return h > 0
      ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
      : `${m}:${String(s).padStart(2, "0")}`;
  }

  function applyTheme(enabled, persist = true) {
    document.body.classList.toggle("dark-mode", !!enabled);
    if (darkToggle) darkToggle.checked = !!enabled;
    if (persist) {
      try { localStorage.setItem(THEME_KEY, enabled ? "dark" : "light"); } catch (error) {}
    }
    if (streamState.items.length) renderActiveStream(false);
  }

  function parseMusicStreamLink(raw) {
    const value = String(raw || "").trim();
    if (!value) return null;

    if (value.startsWith("{")) {
      try {
        const obj = JSON.parse(value);
        if (obj && obj.directAudio && obj.url) {
          return {
            service: obj.service || "Player Interno",
            kind: "audio",
            directAudio: true,
            audioUrl: obj.url,
            label: obj.label || "Música Completa"
          };
        }
      } catch (error) {
        return null;
      }
      return null;
    }

    let url;
    try { url = new URL(value); } catch (error) { return null; }
    if (url.protocol !== "https:") return null;
    const host = url.hostname.toLowerCase().replace(/^www\./, "");

    if (/\.(mp3|ogg|wav|m4a|flac)(\?|$)/i.test(url.pathname)) {
      const fileName = decodeURIComponent(url.pathname.split("/").pop() || "Áudio");
      return {
        service: "Áudio Direto",
        kind: "audio",
        directAudio: true,
        audioUrl: value,
        label: fileName
      };
    }

    if (host === "open.spotify.com") {
      const m = url.pathname.match(/^\/(?:intl-[a-z]{2}\/)?(track|playlist|album|artist)\/([A-Za-z0-9]+)/i);
      if (!m) return null;
      const kind = m[1].toLowerCase(), id = m[2];
      const names = { track: "Música", playlist: "Playlist", album: "Álbum", artist: "Artista" };
      return {
        service: "Spotify",
        kind,
        label: `Spotify • ${names[kind] || kind} (${id.slice(0, 6)}…)`,
        height: kind === "track" ? "152" : "352",
        buildUrl: dark => `https://open.spotify.com/embed/${kind}/${id}?utm_source=generator&theme=${dark ? 0 : 1}`
      };
    }

    if (host === "deezer.com" || host === "deezer.page.link") {
      const m = url.pathname.match(/^\/(?:[a-z]{2}\/)?(track|playlist|album)\/(\d+)/i);
      if (!m) return null;
      const kind = m[1].toLowerCase(), id = m[2];
      const names = { track: "Música", playlist: "Playlist", album: "Álbum" };
      return {
        service: "Deezer",
        kind,
        label: `Deezer • ${names[kind] || kind} #${id}`,
        height: kind === "track" ? "152" : "340",
        buildUrl: dark => `https://widget.deezer.com/widget/${dark ? "dark" : "light"}/${kind}/${id}`
      };
    }

    if (host === "music.apple.com") {
      const slug = decodeURIComponent(url.pathname.split("/").filter(Boolean).slice(-2, -1)[0] || "Faixa");
      return {
        service: "Apple Music",
        kind: "playlist",
        label: `Apple Music • ${slug}`,
        height: "320",
        buildUrl: dark => `https://embed.music.apple.com${url.pathname}${url.search}${url.search ? "&" : "?"}theme=${dark ? "dark" : "light"}`
      };
    }

    if (host === "soundcloud.com" || host === "m.soundcloud.com") {
      const slug = decodeURIComponent(url.pathname.split("/").filter(Boolean).pop() || "Faixa");
      return {
        service: "SoundCloud",
        kind: "track",
        label: `SoundCloud • ${slug}`,
        height: "240",
        buildUrl: (_dark, autoplay) => `https://w.soundcloud.com/player/?url=${encodeURIComponent(value)}&auto_play=${autoplay ? "true" : "false"}&show_artwork=true`
      };
    }

    return null;
  }

  function pauseGameMusicForSpotify() {
    try { window.GAGAudio?.pause(); } catch (error) {}
    try {
      const key = "gag-music-preferences-v14";
      const prefs = JSON.parse(localStorage.getItem(key) || "{}");
      prefs.enabled = false;
      localStorage.setItem(key, JSON.stringify(prefs));
      const checkbox = $pref("musicChk");
      if (checkbox) checkbox.checked = false;
    } catch (error) {}
  }

  function resumeGameMusicFallback() {
    try {
      const key = "gag-music-preferences-v14";
      const prefs = JSON.parse(localStorage.getItem(key) || "{}");
      prefs.enabled = true;
      localStorage.setItem(key, JSON.stringify(prefs));
      const checkbox = $pref("musicChk");
      if (checkbox) checkbox.checked = true;
      window.GAGAudio?.play?.();
    } catch (error) {}
  }

  let streamState = { items: [], index: 0 };
  try {
    const saved = JSON.parse(localStorage.getItem(STREAM_QUEUE_KEY) || "null");
    if (saved && Array.isArray(saved.items)) {
      streamState.items = saved.items.filter(u => parseMusicStreamLink(u));
      streamState.index = Math.max(0, Math.min(streamState.items.length - 1, Number(saved.index) || 0));
    } else {
      const legacy = localStorage.getItem(SPOTIFY_KEY);
      if (legacy && parseMusicStreamLink(legacy)) streamState.items = [legacy];
    }
  } catch (error) {}

  function saveStreamState() {
    try { localStorage.setItem(STREAM_QUEUE_KEY, JSON.stringify(streamState)); } catch (error) {}
  }

  function enqueueAndPlay(entry, toastMsg) {
    const existing = streamState.items.indexOf(entry);
    if (existing >= 0) {
      streamState.index = existing;
    } else {
      streamState.items.push(entry);
      streamState.index = streamState.items.length - 1;
    }
    saveStreamState();
    if (streamSearchResults) streamSearchResults.innerHTML = "";
    if (spotifyInput) spotifyInput.value = "";
    renderActiveStream(true);
    if (toastMsg && typeof toast === "function") toast(toastMsg);
  }

  function renderStreamQueue() {
    if (!streamQueueList) return;
    if (!streamState.items.length) {
      streamQueueList.innerHTML = "";
      return;
    }
    streamQueueList.innerHTML = streamState.items.map((raw, idx) => {
      const info = parseMusicStreamLink(raw);
      const active = idx === streamState.index;
      return `<div class="item" style="padding:5px 8px;margin:4px 0;display:flex;justify-content:space-between;align-items:center;gap:6px;${active ? "border-left:4px solid #2d6a43;font-weight:700" : ""}">
        <button type="button" class="small" data-stream-idx="${idx}" style="flex:1;text-align:left;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${active ? "▶️ " : `${idx + 1}. `}${escHtml(info?.label || raw)}</button>
        <button type="button" class="small danger" data-stream-del="${idx}" aria-label="Remover faixa">✕</button>
      </div>`;
    }).join("");
  }

  function renderActiveStream(pauseBg = false) {
    renderStreamQueue();
    if (!spotifyPlayer || !spotifyStatus) return false;
    const raw = streamState.items[streamState.index];
    if (!raw) {
      spotifyPlayer.textContent = "";
      spotifyStatus.textContent = "Busque uma música pelo nome ou use a playlist relaxante acima.";
      return false;
    }
    const parsed = parseMusicStreamLink(raw);
    if (!parsed) return false;

    if (parsed.directAudio) {
      const audio = document.createElement("audio");
      audio.src = parsed.audioUrl;
      audio.controls = true;
      audio.autoplay = !!pauseBg;
      audio.style.width = "100%";
      audio.style.marginTop = "6px";
      audio.addEventListener("error", () => {
        spotifyStatus.textContent = "Faixa indisponível — tocando a trilha relaxante offline do jogo.";
        resumeGameMusicFallback();
      });
      audio.addEventListener("ended", () => {
        if (streamState.items.length > 1) {
          streamState.index = (streamState.index + 1) % streamState.items.length;
          saveStreamState();
          renderActiveStream(true);
        }
      });
      spotifyPlayer.textContent = "";
      spotifyPlayer.appendChild(audio);
      spotifyStatus.textContent = `Tocando direto (${streamState.index + 1}/${streamState.items.length}): ${parsed.label}`;
      if (pauseBg) pauseGameMusicForSpotify();
      return true;
    }

    const dark = document.body.classList.contains("dark-mode");
    const frame = document.createElement("iframe");
    frame.src = parsed.buildUrl(dark, !!pauseBg);
    frame.title = `Player ${parsed.service}`;
    frame.width = "100%";
    frame.height = parsed.height;
    frame.loading = "eager";
    frame.allow = "autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture";
    frame.setAttribute("allowfullscreen", "");
    frame.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
    frame.style.border = "0";
    frame.style.borderRadius = "14px";
    spotifyPlayer.textContent = "";
    spotifyPlayer.appendChild(frame);
    spotifyStatus.textContent = `Tocando (${streamState.index + 1}/${streamState.items.length}): ${parsed.label}.`;
    if (pauseBg) pauseGameMusicForSpotify();
    return true;
  }

  async function fetchJsonWithTimeout(url, ms = 4500) {
    const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), ms) : null;
    try {
      const res = await fetch(url, controller ? { signal: controller.signal } : undefined);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  async function searchAudiusFullTracks(query) {
    const hosts = ["https://api.audius.co", "https://discoveryprovider.audius.co"];
    for (const host of hosts) {
      try {
        const data = await fetchJsonWithTimeout(`${host}/v1/tracks/search?query=${encodeURIComponent(query)}&app_name=GrowAGarden`, 4500);
        const list = Array.isArray(data?.data) ? data.data : [];
        const out = [];
        for (const t of list) {
          const duration = Number(t.duration || 0);
          if (!t.id || duration <= 30) continue;
          const artist = t.user?.name || t.user?.handle || "Artista";
          out.push({
            source: "Áudio Direto",
            title: t.title || "Faixa",
            artist,
            duration,
            artwork: t.artwork?.["150x150"] || t.artwork?.["480x480"] || "",
            entry: JSON.stringify({
              directAudio: true,
              service: "Áudio Direto",
              url: `${host}/v1/tracks/${encodeURIComponent(t.id)}/stream?app_name=GrowAGarden`,
              label: `${t.title || "Faixa"} — ${artist} (${formatDuration(duration)})`
            })
          });
          if (out.length >= 6) break;
        }
        if (out.length) return out;
      } catch (error) {}
    }
    return [];
  }

  async function searchMusicInsideGame(query) {
    if (!spotifyStatus || !streamSearchResults) return;
    spotifyStatus.textContent = `🔎 Buscando áudio direto para "${query}"...`;
    streamSearchResults.innerHTML = "";

    const tracks = await searchAudiusFullTracks(query);

    if (!tracks.length) {
      spotifyStatus.textContent = `Nenhuma faixa encontrada para "${query}". Iniciando a trilha relaxante offline integrada.`;
      resumeGameMusicFallback();
      return;
    }

    spotifyStatus.textContent = "Selecione uma música abaixo para ouvir direto no jogo:";
    streamSearchResults.innerHTML = tracks.map((t, i) => `
      <div class="item" style="padding:6px 8px;margin:4px 0;display:flex;align-items:center;gap:8px">
        ${t.artwork
          ? `<img src="${escHtml(t.artwork)}" alt="" width="36" height="36" style="border-radius:6px;flex:0 0 auto;object-fit:cover">`
          : `<span style="width:36px;height:36px;border-radius:6px;display:inline-flex;align-items:center;justify-content:center;background:#2d6a4322;flex:0 0 auto">🎵</span>`}
        <div style="flex:1;min-width:0;overflow:hidden">
          <div style="font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escHtml(t.title)}</div>
          <small style="opacity:.82;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block">${escHtml(t.artist)} · ${escHtml(formatDuration(t.duration))}</small>
        </div>
        <button type="button" class="small primary" data-pick-track="${i}">▶️ Tocar</button>
      </div>
    `).join("");

    streamSearchResults.querySelectorAll("[data-pick-track]").forEach(btn => {
      btn.addEventListener("click", () => {
        const track = tracks[Number(btn.dataset.pickTrack)];
        if (!track) return;
        enqueueAndPlay(track.entry, `🎵 Tocando: ${track.title}`);
      });
    });
  }

  let darkSaved = false;
  try { darkSaved = localStorage.getItem(THEME_KEY) === "dark"; } catch (error) {}
  applyTheme(darkSaved, false);
  darkToggle?.addEventListener("change", () => applyTheme(darkToggle.checked));

  renderActiveStream(false);

  $pref("spotifyLoadBtn")?.addEventListener("click", () => {
    const raw = String(spotifyInput?.value || "").trim();
    if (!raw) return;
    if (!/^https?:\/\//i.test(raw)) {
      searchMusicInsideGame(raw);
      return;
    }
    const parsed = parseMusicStreamLink(raw);
    if (!parsed) {
      if (spotifyStatus) spotifyStatus.textContent = "Use um link HTTPS do Spotify, Deezer, Apple Music, SoundCloud ou arquivo .mp3/.ogg.";
      return;
    }
    enqueueAndPlay(raw, `🎧 ${parsed.service} conectado!`);
  });

  spotifyInput?.addEventListener("keydown", event => {
    if (event.key === "Enter") $pref("spotifyLoadBtn")?.click();
  });

  $pref("streamPrevBtn")?.addEventListener("click", () => {
    if (!streamState.items.length) return;
    streamState.index = (streamState.index - 1 + streamState.items.length) % streamState.items.length;
    saveStreamState();
    renderActiveStream(true);
  });

  $pref("streamNextBtn")?.addEventListener("click", () => {
    if (!streamState.items.length) return;
    streamState.index = (streamState.index + 1) % streamState.items.length;
    saveStreamState();
    renderActiveStream(true);
  });

  streamQueueList?.addEventListener("click", event => {
    const pick = event.target.closest("[data-stream-idx]");
    if (pick) {
      streamState.index = Number(pick.dataset.streamIdx) || 0;
      saveStreamState();
      renderActiveStream(true);
      return;
    }
    const del = event.target.closest("[data-stream-del]");
    if (del) {
      const idx = Number(del.dataset.streamDel);
      streamState.items.splice(idx, 1);
      streamState.index = Math.max(0, Math.min(streamState.items.length - 1, streamState.index));
      saveStreamState();
      renderActiveStream(false);
    }
  });

  $pref("spotifyClearBtn")?.addEventListener("click", () => {
    streamState = { items: [], index: 0 };
    saveStreamState();
    try { localStorage.removeItem(SPOTIFY_KEY); } catch (error) {}
    if (spotifyInput) spotifyInput.value = "";
    if (streamSearchResults) streamSearchResults.innerHTML = "";
    renderActiveStream(false);
  });

  const SIMPLE_KEY = "gag-simple-mode-v1";
  const simpleToggle = $pref("simpleModeChk");
  function applySimpleMode(enabled, persist = true) {
    const active = !!enabled;
    document.body.classList.toggle("simple-mode", active);
    document.body.classList.toggle("reduce", active);
    if (typeof S === "object" && S) S.reduce = active ? 1 : 0;
    if (simpleToggle) simpleToggle.checked = active;
    if (persist) {
      try { localStorage.setItem(SIMPLE_KEY, active ? "1" : "0"); } catch (error) {}
      if (typeof toast === "function") {
        toast(active ? "🪶 Modo simples ativado!" : "🎨 Modo padrão restaurado!");
      }
    }
    requestAnimationFrame(() => window.dispatchEvent(new Event("resize")));
  }

  document.addEventListener("mousemove", event => {
    if (!document.body.classList.contains("simple-mode")) return;
    const aside = document.querySelector("aside");
    if (!aside) return;
    const nearRightEdge = (window.innerWidth - event.clientX) <= 26;
    if (nearRightEdge) aside.classList.add("edge-open");
    else if (!aside.matches(":hover")) aside.classList.remove("edge-open");
  });

  let simpleSaved = false;
  try { simpleSaved = localStorage.getItem(SIMPLE_KEY) === "1"; } catch (error) {}
  applySimpleMode(simpleSaved, false);
  simpleToggle?.addEventListener("change", () => applySimpleMode(simpleToggle.checked));

  window.GAGPreferences = Object.freeze({ parseSpotifyLink: parseMusicStreamLink, parseMusicStreamLink, applyTheme, applySimpleMode });
})();
