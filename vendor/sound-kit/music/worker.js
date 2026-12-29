/* music/worker.js:在背景執行緒算配樂(畫面不會卡)。
   第一個訊息 { init: [曲子檔名…] } 載入曲子;之後 { job, song, block, q, parts } → 回傳各層音軌 */
/* global importScripts, SfxMRender */
const Q = (self.location && self.location.search) || '';   // 快取版本(?v=…)跟著主程式
importScripts(...['mdsp.js', 'minst.js', 'mscore.js', 'songs.js', 'songs-00-kit.js', 'levels.js'].map(f => f + Q));
self.onmessage = e => {
  const m = e.data;
  if (m.init) { try { importScripts(...m.init.map(f => f + Q)); self.postMessage({ init: true, ok: true }); } catch (err) { self.postMessage({ init: true, ok: false, error: String(err) }); } return; }
  try {
    if (typeof SfxMRender === 'undefined') importScripts('mrender.js' + Q);
    const r = SfxMRender.render(m.song, m.block, { q: m.q, parts: !!m.parts, part: m.part, layer: m.layer });
    const tr = [], pack = x => { tr.push(x.L.buffer, x.R.buffer); return { L: x.L, R: x.R }; };
    const layers = {}; for (const L of Object.keys(r.layers)) layers[L] = pack(r.layers[L]);
    let parts = null;
    if (r.parts) { parts = {}; for (const L of Object.keys(r.parts)) { parts[L] = {}; for (const p of Object.keys(r.parts[L])) parts[L][p] = pack(r.parts[L][p]); } }
    self.postMessage({ job: m.job, ok: true, song: r.song, block: r.block, q: r.q, sr: r.sr, pre: r.pre, len: r.len, tail: r.tail, total: r.total, bpm: r.bpm, bar: r.bar, bars: r.bars, ms: r.ms, layers, parts }, tr);
  } catch (err) {
    self.postMessage({ job: m.job, ok: false, error: String(err && err.stack || err) });
  }
};
