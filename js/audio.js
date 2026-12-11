(() => {
  "use strict";
  const bgMusic = document.getElementById("bgMusic");
  const musicChk = document.getElementById("musicChk");
  const musicVol = document.getElementById("musicVol");
  const musicVolLabel = document.getElementById("musicVolLabel");
  const trackSelect = document.getElementById("musicTrackSelect");
  const prevBtn = document.getElementById("musicPrevBtn");
  const nextBtn = document.getElementById("musicNextBtn");
  const MUSIC_PREF_KEY = "gag-music-preferences-v14";

  const PLAYLIST = [
    { name: "Cena Relaxante (Original)", type: "file" },
    { name: "Manhã na Horta", type: "synth", notes: [261.63, 329.63, 392.00, 493.88, 392.00, 329.63], tempo: 1450 },
    { name: "Brisa de Verão", type: "synth", notes: [293.66, 349.23, 440.00, 523.25, 440.00, 349.23], tempo: 1650 },
    { name: "Chuva Leve no Jardim", type: "synth", notes: [220.00, 261.63, 329.63, 392.00, 329.63, 261.63], tempo: 1900 },
    { name: "Entardecer Tranquilo", type: "synth", notes: [246.94, 293.66, 369.99, 440.00, 369.99, 293.66], tempo: 1550 }
  ];

  let prefs = { enabled: true, volume: 60, track: 0 };
  try {
    const saved = JSON.parse(localStorage.getItem(MUSIC_PREF_KEY) || "null");
    if (saved && typeof saved === "object") {
      prefs.enabled = saved.enabled !== false;
      const v = Number(saved.volume);
      if (Number.isFinite(v)) prefs.volume = Math.max(0, Math.min(100, v));
      if (Number.isInteger(saved.track) && PLAYLIST[saved.track]) prefs.track = saved.track;
    }
  } catch (error) {}

  let started = false, audioCtx = null, synthTimer = null, stepIdx = 0;
  const save = () => { try { localStorage.setItem(MUSIC_PREF_KEY, JSON.stringify(prefs)); } catch (error) {} };
  const stopSynth = () => { if (synthTimer) { clearInterval(synthTimer); synthTimer = null; } };

  function playSynthNote(freq) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const osc2 = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "sine";
    osc2.type = "triangle";
    osc.frequency.setValueAtTime(freq, now);
    osc2.frequency.setValueAtTime(freq * 0.5, now);
    const amp = Math.max(0.0002, (prefs.volume / 100) * 0.065);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(amp, now + 0.4);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.2);
    osc.connect(gain);
    osc2.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc2.start(now);
    osc.stop(now + 2.3);
    osc2.stop(now + 2.3);
  }

  function startSynth(track) {
    stopSynth();
    stepIdx = 0;
    const tick = () => {
      if (!prefs.enabled) return;
      playSynthNote(track.notes[stepIdx++ % track.notes.length]);
    };
    tick();
    synthTimer = setInterval(tick, track.tempo);
  }

  const sync = () => {
    if (bgMusic) { bgMusic.loop = true; bgMusic.volume = prefs.volume / 100; }
    if (musicChk) musicChk.checked = prefs.enabled;
    if (musicVol) musicVol.value = String(prefs.volume);
    if (musicVolLabel) musicVolLabel.textContent = prefs.volume + "%";
    if (trackSelect) trackSelect.value = String(prefs.track);
  };

  const pause = () => { if (bgMusic) bgMusic.pause(); stopSynth(); started = false; };

  const play = () => {
    if (!prefs.enabled) return;
    const track = PLAYLIST[prefs.track] || PLAYLIST[0];
    if (track.type === "file") {
      stopSynth();
      if (!bgMusic || started) return;
      const p = bgMusic.play();
      if (p && typeof p.then === "function") p.then(() => { started = true; }).catch(() => { started = false; });
      else started = true;
    } else {
      if (bgMusic) bgMusic.pause();
      if (!synthTimer) startSynth(track);
      started = true;
    }
  };

  function setTrack(index) {
    prefs.track = (index + PLAYLIST.length) % PLAYLIST.length;
    save(); sync(); pause();
    if (prefs.enabled) play();
  }

  sync();
  document.addEventListener("pointerdown", play, { capture: true, passive: true });
  document.addEventListener("keydown", play, { capture: true });
  if (musicChk) musicChk.addEventListener("change", () => { prefs.enabled = musicChk.checked; save(); if (prefs.enabled) play(); else pause(); });
  if (musicVol) musicVol.addEventListener("input", () => {
    prefs.volume = Math.max(0, Math.min(100, Number(musicVol.value) || 0));
    if (bgMusic) bgMusic.volume = prefs.volume / 100;
    if (musicVolLabel) musicVolLabel.textContent = prefs.volume + "%";
    save();
  });
  trackSelect?.addEventListener("change", () => setTrack(Number(trackSelect.value) || 0));
  prevBtn?.addEventListener("click", () => setTrack(prefs.track - 1));
  nextBtn?.addEventListener("click", () => setTrack(prefs.track + 1));

  window.GAGAudio = { play, pause, setTrack, getPlaylist: () => [...PLAYLIST], getPreferences: () => ({ ...prefs }) };
})();
