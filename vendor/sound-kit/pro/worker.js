/* pro/worker.js:在背景執行緒算聲音(畫面不會卡)。訊息 { job, id, q, variant, extra, sr } → 回傳各段的乾聲與殘響 */
/* global importScripts, SfxRender */
importScripts('dsp.js', 'voices.js', 'designs.js', 'designs-rune.js', 'designs-tarot.js', 'designs-iching.js', 'designs-astro.js', 'designs-ganzhi.js', 'designs-alchemy.js', 'timeline-data.js', 'render.js');
self.onmessage = e => {
  const m = e.data;
  try {
    const r = SfxRender.render(m.id, m.q, { variant: m.variant || 0, extra: m.extra, sr: m.sr });
    const tr = [];
    const stages = r.stages.map(s => {
      const pk = x => ({ sr: x.sr, L: x.L, R: x.R });
      const o = { key: s.key, name: s.name, t0: s.t0, on: s.on, cut: s.cut, place: s.place, dry: pk(s.dry), wet: pk(s.wet) };
      if (s.vars) o.vars = s.vars.map(u => ({ dry: pk(u.dry), wet: pk(u.wet) }));
      for (const u of (s.vars || [s])) tr.push(u.dry.L.buffer, u.dry.R.buffer, u.wet.L.buffer, u.wet.R.buffer);
      return o;
    });
    self.postMessage({ job: m.job, ok: true, id: r.id, q: r.q, variant: r.variant, extra: m.extra, sr: r.sr, wetDefault: r.wetDefault, lufs: r.lufs, gain: r.gain, ms: r.ms, stages }, tr);
  } catch (err) {
    self.postMessage({ job: m.job, ok: false, error: String(err && err.stack || err) });
  }
};
