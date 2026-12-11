(() => {
  "use strict";
  window.GAG_CONFIG = Object.freeze({
    VERSION: 15.4,
    SAVE_KEY: "gag-save",
    PREFS_KEY: "gag-prefs-v15.4",
    MAX_LEVEL: 56,
    MAX_FARM: 14,
    AUDIO_DEFAULT_VOLUME: 60,
    FARM_STAGES: Object.freeze([
      [3, 3, 1, 0],
      [4, 4, 5, 1200],
      [5, 5, 10, 5000],
      [6, 6, 15, 15000],
      [7, 7, 20, 35000],
      [8, 8, 25, 75000],
      [9, 9, 30, 150000],
      [10, 10, 35, 300000],
      [11, 11, 40, 600000],
      [12, 12, 45, 1200000],
      [13, 13, 50, 2400000],
      [14, 14, 55, 4800000]
    ])
  });
})();
