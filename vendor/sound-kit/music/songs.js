/* ============================================
   music/songs.js:曲目登記處(sfx-library 2.0 配樂)
   每一首曲子在自己的檔案裡呼叫 SfxMSongs.def(id, 定義)。
   定義:{ name, bpm, bar(每小節幾拍,四分音符一拍), key, space(殘響), lv(音量),
          blocks: { 樂段: { bars, chords, pre, bpm?, arr(S) } },
          form: { intro, loop, p2, p3, t2, t3 }, states(各層在各狀態的音量), kind: 'region'|'boss'|'sting'|'place' }
============================================ */
(function (root) {
  'use strict';
  const L = {}, ORDER = [];
  const API = {
    def(id, s) { s.id = id; if (!L[id]) ORDER.push(id); L[id] = s; return s; },
    get: id => L[id],
    list: () => ORDER.slice(),
    all: L
  };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = API;
    root.SfxMSongs = API;
    // Node:把同一個資料夾裡的曲子都載進來
    const fs = require('fs'), path = require('path');
    for (const f of fs.readdirSync(__dirname).filter(f => /^songs-.*\.js$/.test(f)).sort()) require(path.join(__dirname, f));
  } else root.SfxMSongs = API;
})(typeof self !== 'undefined' ? self : globalThis);
