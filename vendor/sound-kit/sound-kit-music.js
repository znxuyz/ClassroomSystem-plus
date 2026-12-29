/* ============================================
   sound-kit-music.js:2.0 配樂播放器(sfx-library)
   ────────────────────────────────────────────
   跟舊版 sound-kit.js 的音樂不一樣的地方:
     · 每首曲子是真的編好的管弦樂(主旋律、對位、和聲、低音、節奏),
       在背景執行緒(Web Worker)先算成音軌,播放時只是把音軌排上時間軸 → 主執行緒幾乎不用算
     · 動態配樂(垂直分層):每一段都有四層 L0 探索 / L1 戰鬥 / L2 激烈 / L3 高潮,
       場上越緊張,戰鼓、低音、銅管、合唱一層一層在「下一個小節線」自然加進來,緊張過了慢慢退掉
     · Boss 換階段:在下一個小節線接一段「過場」(鑼、上揚、全團重擊),然後進入高潮段落
     · 大招:音樂讓位(整體壓低 + 中頻挖一點,把空間讓給技能音效),結束後慢慢回來
     · 換場景:兩首交叉淡入淡出(等功率)
     · 長時間播放:每首有好幾個樂段和變奏,順序照曲子的設計輪流,隨機挑變奏,不會一直同一段
   用法:
     SoundKitMusic.init({ ctx, destination, base: 'player/music/', quality: 'high', songs: [...] });
     SoundKitMusic.play('mist');               // 交叉淡入
     SoundKitMusic.setIntensity(0.6);          // 0 探索 ~ 1 最激烈
     SoundKitMusic.setPhase(2);                // Boss 第二階段
     SoundKitMusic.duck(-7, 1.2);              // 大招讓位
     SoundKitMusic.sting('floorClear');
============================================ */
const SoundKitMusic = (() => {
  const S = {
    ctx: null, out: null, worker: null, jobs: new Map(), jobN: 0, cache: new Map(), pending: new Map(), q: 'high', base: 'player/music/',
    cur: null, old: [], timer: null, intensity: 0, state: null, mainThread: false, budget: null, listeners: [], songsFiles: [], ready: null,
    stats: { renderMs: [], late: 0, blocks: 0, evicted: 0 }
  };
  const BUDGET = { low: 40, mid: 70, high: 120 };   // MB(音軌記憶體上限,超過就丟最久沒用、現在沒在響的樂段)
  const LAYERS = ['L0', 'L1', 'L2', 'L3'];
  const songOf = id => (typeof SfxMSongs !== 'undefined' && SfxMSongs.get(id)) || null;
  const emit = (ev, d) => { for (const f of S.listeners) { try { f(ev, d); } catch (e) { } } };

  /* ---------- 建立音訊圖 ---------- */
  function init(o) {
    o = o || {};
    if (o.base) S.base = o.base;
    if (o.quality) S.q = o.quality;
    if (o.songs) S.songsFiles = o.songs;
    if (o.ver != null) S.ver = o.ver;
    if (S.ctx) return api;
    const AC = window.AudioContext || window.webkitAudioContext;
    const c = S.ctx = o.ctx || new AC({ latencyHint: 'playback' });
    const g = v => { const n = c.createGain(); n.gain.value = v == null ? 1 : v; return n; };
    // 音樂總線 → 讓位(整體)→ 讓位(中頻挖洞)→ 音量 → 輸出
    S.bus = g(1); S.duckG = g(1);
    S.duckEQ = c.createBiquadFilter(); S.duckEQ.type = 'peaking'; S.duckEQ.frequency.value = 1700; S.duckEQ.Q.value = 0.8; S.duckEQ.gain.value = 0;
    S.vol = g(o.volume == null ? 0.8 : o.volume);
    S.bus.connect(S.duckG).connect(S.duckEQ).connect(S.vol);
    S.out = S.vol; S.out.connect(o.destination || c.destination);
    S.an = c.createAnalyser(); S.an.fftSize = 2048; S.vol.connect(S.an);
    startWorker();
    return api;
  }
  function startWorker() {
    try {
      S.worker = new Worker(S.base + 'worker.js' + (S.ver || ''));
      S.ready = new Promise(ok => {
        const t = setTimeout(() => ok(false), 8000);
        S.worker.onmessage = e => {
          if (e.data.init) { clearTimeout(t); if (!e.data.ok) { S.mainThread = true; S.worker = null; } ok(e.data.ok); return; }
          const j = S.jobs.get(e.data.job); if (!j) return; S.jobs.delete(e.data.job); e.data.ok ? j.ok(e.data) : j.no(new Error(e.data.error));
        };
        S.worker.onerror = () => { clearTimeout(t); S.mainThread = true; S.worker = null; for (const [k, j] of S.jobs) { S.jobs.delete(k); renderHere(j.msg).then(j.ok, j.no); } ok(false); };
        S.worker.postMessage({ init: S.songsFiles });
      });
    } catch (e) { S.mainThread = true; S.ready = Promise.resolve(false); }
  }
  // 沒有 Worker 時:在主執行緒算(一段一段,中間讓畫面喘口氣)
  function renderHere(m) {
    return new Promise((ok, no) => setTimeout(() => {
      try {
        const r = SfxMRender.render(m.song, m.block, { q: m.q, parts: !!m.parts, part: m.part });
        ok({ song: r.song, block: r.block, q: r.q, sr: r.sr, pre: r.pre, len: r.len, tail: r.tail, total: r.total, bpm: r.bpm, bar: r.bar, bars: r.bars, ms: r.ms, layers: r.layers, parts: r.parts });
      } catch (e) { no(e); }
    }, 0));
  }
  const key = (song, block, q, x) => song + '|' + block + '|' + q + (x ? '|' + x : '');
  // 算一個樂段(有快取):回傳 { layers: { L0: AudioBuffer … }, pre, len, total(秒)… }
  function load(song, block, q, extra) {
    q = q || S.q; const k = key(song, block, q, extra && extra.parts ? 'parts' : '');
    if (S.cache.has(k)) { const it = S.cache.get(k); it.used = S.ctx ? S.ctx.currentTime : 0; return Promise.resolve(it); }
    if (S.pending.has(k)) return S.pending.get(k);
    const msg = { job: ++S.jobN, song, block, q, parts: extra && extra.parts };
    const p = (S.ready || Promise.resolve()).then(() => new Promise((ok, no) => {
      const done = d => {
        const c = S.ctx, toBuf = x => { const b = c.createBuffer(2, Math.max(1, x.L.length), d.sr); b.getChannelData(0).set(x.L); b.getChannelData(1).set(x.R); return b; };
        const it = { song, block, q, sr: d.sr, pre: d.pre / d.sr, len: d.len / d.sr, tail: d.tail / d.sr, total: d.total / d.sr, bpm: d.bpm, bar: d.bar, bars: d.bars, ms: d.ms, layers: {}, parts: null };
        for (const L of Object.keys(d.layers)) it.layers[L] = toBuf(d.layers[L]);
        if (d.parts) { it.parts = {}; for (const L of Object.keys(d.parts)) { it.parts[L] = {}; for (const pn of Object.keys(d.parts[L])) it.parts[L][pn] = toBuf(d.parts[L][pn]); } }
        it.bytes = (Object.keys(d.layers).length + (d.parts ? Object.values(d.parts).reduce((a, x) => a + Object.keys(x).length, 0) : 0)) * d.total * 2 * 4;
        it.used = c.currentTime;
        S.stats.renderMs.push(d.ms);
        S.cache.set(k, it); S.pending.delete(k); trim(k); emit('rendered', it); ok(it);
      };
      if (S.worker && !S.mainThread) { S.jobs.set(msg.job, { ok: done, no: e => { S.pending.delete(k); no(e); }, msg }); S.worker.postMessage(msg); }
      else renderHere(msg).then(done, e => { S.pending.delete(k); no(e); });
    }));
    S.pending.set(k, p);
    return p;
  }
  function trim(keep) {
    const lim = (S.budget || BUDGET[S.q] || 120) * 1048576;
    let tot = 0; for (const it of S.cache.values()) tot += it.bytes;
    if (tot <= lim) return;
    const busy = new Set(); for (const j of [S.cur, ...S.old]) if (j) for (const b of j.sched) busy.add(b.it);
    const want = new Set(S.cur ? S.cur.want : []);
    const list = [...S.cache.entries()].filter(([k, it]) => k !== keep && !busy.has(it)).sort((a, b) => (want.has(a[0]) - want.has(b[0])) || (a[1].used - b[1].used));
    for (const [k, it] of list) { if (tot <= lim) break; S.cache.delete(k); tot -= it.bytes; S.stats.evicted++; }
  }
  const memMB = () => { let t = 0; for (const it of S.cache.values()) t += it.bytes; return t / 1048576; };

  /* ---------- 層的音量 ---------- */
  // 探索 0 → 戰鬥 → 激烈 → 高潮;曲子種類不同,四層的意思不同
  const smooth = (x, a, b) => { const u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
  function mixFor(job) {
    const k = job.song.kind, x = S.intensity, ph = job.phase || 1;
    if (k === 'boss') return { L0: 1, L1: 1, L2: smooth(x, 0.05, 0.5) * 0.4 + 0.6, L3: ph >= 2 ? 1 : 0.55 };
    if (k === 'place' || k === 'sting') return { L0: 1, L1: 1, L2: 1, L3: 1 };
    return { L0: 1, L1: smooth(x, 0.04, 0.32), L2: smooth(x, 0.42, 0.78), L3: smooth(x, 0.88, 1) };
  }
  // 下一個小節線(或拍)的時間
  function nextBoundary(job, unit) {
    const now = S.ctx.currentTime + 0.05, b = job.sched.filter(x => x.start <= now).pop();
    if (!b) return job.sched.length ? job.sched[0].start : now;
    const u = unit === 'beat' ? 60 / b.it.bpm : b.it.bar * 60 / b.it.bpm;
    const k = Math.ceil((now - b.start) / u - 1e-6);
    return b.start + k * u;
  }
  function applyMix(job, when, fast) {
    if (!job) return;
    const m = mixFor(job), t = Math.max(S.ctx.currentTime, when || S.ctx.currentTime);
    for (const L of LAYERS) {
      const p = job.lg[L].gain, cur = job.mix[L] || 0, tgt = m[L];
      if (Math.abs(cur - tgt) < 0.01) continue;
      // 加進來:一小節內進來;退出:慢慢退(兩小節)
      const bar = job.barSec || 2, tc = fast ? 0.15 : (tgt > cur ? bar * 0.35 : bar * 0.7);
      p.cancelScheduledValues(t); p.setTargetAtTime(tgt, t, tc);
      job.mix[L] = tgt;
    }
    emit('mix', { song: job.id, mix: Object.assign({}, m), at: t });
  }

  /* ---------- 播放一首 ---------- */
  function pickNext(job) {
    const f = job.queue; if (!f.length) return null;
    let x = f[job.qi % f.length]; job.qi++;
    if (Array.isArray(x)) { const opts = x.filter(b => b !== job.last); x = opts[Math.floor(Math.random() * opts.length)] || x[0]; }
    return x;
  }
  function plan(job, n) {
    // 往後看 n 段,先請背景算好
    while (job.ahead.length < n) { const b = pickNext(job); if (!b) break; job.ahead.push(b); }
    job.want = job.ahead.map(b => key(job.id, b, S.q));
    for (const b of job.ahead) load(job.id, b, S.q).catch(e => emit('error', e));
  }
  function play(id, o) {
    o = o || {};
    if (!S.ctx) init();
    if (S.ctx.state === 'suspended') S.ctx.resume();
    const song = songOf(id); if (!song) { emit('error', new Error('沒有這首:' + id)); return null; }
    if (S.cur && S.cur.id === id && !o.restart) { if (o.phase) setPhase(o.phase); return S.cur; }
    const fade = o.fade == null ? 2.5 : o.fade;
    // 上一首先別停:新的一首第一段算好、真的排上去那一刻才開始交叉淡出(不然換場景時會安靜幾秒)
    let prev = null;
    if (S.cur) { if (S.cur.started) prev = S.cur; else { prev = S.cur.prev || null; fadeJob(S.cur, 0.05); } }
    const c = S.ctx, mg = c.createGain(); mg.gain.value = 0; mg.connect(S.bus);
    const lg = {}; for (const L of LAYERS) { lg[L] = c.createGain(); lg[L].gain.value = 0; lg[L].connect(mg); }
    const f = song.form || {};
    const job = { id, song, mg, lg, prev, mix: {}, phase: o.phase || 1, sched: [], ahead: [], queue: (f.loop || Object.keys(song.blocks)).slice(), qi: 0, next: null, last: null, want: [], started: false, fade, barSec: null };
    if (o.phase >= 2 && f.p2) { job.queue = (o.phase >= 3 && f.p3 ? f.p3 : f.p2).slice(); }
    else if (f.intro && o.intro !== false) job.ahead.push(f.intro);
    S.cur = job;
    plan(job, 2);
    // Boss:第二階段的過場與第一段也先算好(換階段時不能等)
    if (f.t2) { load(id, f.t2, S.q).catch(() => { }); const p2 = f.p2 && f.p2[0]; if (p2) load(id, Array.isArray(p2) ? p2[0] : p2, S.q).catch(() => { }); }
    if (!S.timer) S.timer = setInterval(tick, 90);
    tick();
    emit('play', { song: id });
    return job;
  }
  function fadeJob(job, sec) {
    if (!job || job.dying) return;
    const t = S.ctx.currentTime, p = job.mg.gain;
    p.cancelScheduledValues(t); p.setValueAtTime(p.value, t);
    // 等功率淡出
    const n = 32, curve = new Float32Array(n); for (let i = 0; i < n; i++) curve[i] = p.value * Math.cos(i / (n - 1) * Math.PI / 2);
    try { p.setValueCurveAtTime(curve, t, Math.max(0.05, sec)); } catch (e) { p.linearRampToValueAtTime(0, t + sec); }
    job.dying = t + sec;
    S.old.push(job);
    setTimeout(() => { for (const b of job.sched) for (const s of b.src) { try { s.stop(); } catch (e) { } } try { job.mg.disconnect(); } catch (e) { } S.old = S.old.filter(x => x !== job); }, (sec + 0.3) * 1000);
  }
  // 把一段排上時間軸
  function schedule(job, it, at) {
    const c = S.ctx;
    const rec = { block: it.block, it, start: at, end: at + it.len, src: [], lgs: [] };
    for (const L of Object.keys(it.layers)) {
      // 音源 → 這一段自己的音量(換階段時收掉用)→ 這首曲子的那一層
      const s = c.createBufferSource(); s.buffer = it.layers[L];
      const lg = c.createGain(); lg.gain.value = 1;
      s.connect(lg); lg.connect(job.lg[L]);
      rec.src.push(s); rec.lgs.push(lg);
      const st = at - it.pre;
      try { if (st >= c.currentTime) s.start(st); else s.start(c.currentTime, c.currentTime - st); } catch (e) { s.start(); }
    }
    job.sched.push(rec); job.last = it.block;
    job.barSec = it.bar * 60 / it.bpm;
    S.stats.blocks++;
    emit('block', { song: job.id, block: it.block, start: at, len: it.len, bpm: it.bpm, bar: it.bar, bars: it.bars });
    return rec;
  }
  function tick() {
    if (!S.ctx) return;
    const now = S.ctx.currentTime;
    for (const j of [S.cur, ...S.old]) if (j) j.sched = j.sched.filter(b => b.end + b.it.tail > now - 0.5);
    const job = S.cur; if (!job) return;
    // 換階段:過場排好了嗎
    if (job.pendingPhase) phaseTick(job);
    const LOOK = 1.2;
    if (job.next == null || job.next - now < LOOK) {
      const b = job.ahead[0];
      if (!b) { plan(job, 2); return; }
      const k = key(job.id, b, S.q), it = S.cache.get(k);
      if (!it) {
        // 還沒算好:如果已經到了該接的時間,就重放剛剛那一段(不要停),之後再接上
        if (job.next != null && job.next - now < 0.15) {
          const lastIt = job.sched.length ? job.sched[job.sched.length - 1].it : null;
          if (lastIt) { S.stats.late++; emit('late', { song: job.id, want: b }); schedule(job, lastIt, job.next); job.next += lastIt.len; }
        }
        return;
      }
      job.ahead.shift();
      const at = job.next == null ? now + 0.1 + it.pre : job.next;
      if (!job.started) {
        job.started = true;
        // 第一段:淡入(等功率)
        const p = job.mg.gain, n = 32, curve = new Float32Array(n); for (let i = 0; i < n; i++) curve[i] = Math.sin(i / (n - 1) * Math.PI / 2);
        try { p.setValueCurveAtTime(curve, now, Math.max(0.05, job.fade)); } catch (e) { p.linearRampToValueAtTime(1, now + job.fade); }
        job.barSec = it.bar * 60 / it.bpm;
        for (const L of LAYERS) { job.lg[L].gain.value = mixFor(job)[L]; job.mix[L] = job.lg[L].gain.value; }
        if (job.prev) { fadeJob(job.prev, job.fade); job.prev = null; }
      }
      schedule(job, it, at);
      job.next = at + it.len;
      plan(job, 2);
    }
  }

  /* ---------- 強度、階段、讓位 ---------- */
  function setIntensity(x) {
    x = Math.max(0, Math.min(1, +x || 0));
    const before = S.cur ? JSON.stringify(mixFor(S.cur)) : null;
    S.intensity = x;
    if (!S.cur || !S.ctx) return;
    if (JSON.stringify(mixFor(S.cur)) === before) return;
    // 在下一個拍點開始(加入戰鼓時對齊拍子,聽起來是「進來」而不是「變大聲」)
    applyMix(S.cur, nextBoundary(S.cur, 'beat'));
  }
  const STATE_X = { explore: 0, combat: 0.5, intense: 0.85, elite: 1, boss: 1 };
  function setState(s) { S.state = s; setIntensity(STATE_X[s] != null ? STATE_X[s] : 0.5); }
  function setPhase(p) {
    const job = S.cur; if (!job || p === job.phase) return;
    const f = job.song.form || {};
    const tKey = p >= 3 ? (f.t3 || f.t2) : f.t2, q = p >= 3 ? (f.p3 || f.p2) : f.p2;
    job.phase = p;
    if (!q) { applyMix(job, nextBoundary(job, 'beat')); return; }
    job.pendingPhase = { p, tKey, q, asked: S.ctx.currentTime };
    if (tKey) load(job.id, tKey, S.q).catch(() => { });
    const first = Array.isArray(q[0]) ? q[0][0] : q[0]; load(job.id, first, S.q).catch(() => { });
    phaseTick(job);
  }
  function phaseTick(job) {
    const pp = job.pendingPhase; if (!pp) return;
    const tIt = pp.tKey ? S.cache.get(key(job.id, pp.tKey, S.q)) : null;
    const first = Array.isArray(pp.q[0]) ? pp.q[0][0] : pp.q[0];
    const fIt = S.cache.get(key(job.id, first, S.q));
    // 過場和第一段都算好了,才在下一個小節線切(最多等 6 秒,等不到就在現在這段結束時切)
    const waited = S.ctx.currentTime - pp.asked;
    if ((pp.tKey && !tIt) || !fIt) { if (waited < 6) return; }
    const at = nextBoundary(job, 'bar');
    if (at - S.ctx.currentTime < 0.12) return;
    job.pendingPhase = null;
    // 現在在響、還沒開始的樂段:在切換點收掉(很短的淡出,被過場的重擊蓋住)
    for (const b of job.sched) {
      if (b.start >= at) { for (const s of b.src) { try { s.stop(); } catch (e) { } } b.end = 0; continue; }
      for (const lg of b.lgs) { lg.gain.setValueAtTime(1, at); lg.gain.setTargetAtTime(0.0001, at, 0.12); }
      for (const s of b.src) { try { s.stop(at + 1.2); } catch (e) { } }
    }
    job.queue = pp.q.slice(); job.qi = 0; job.ahead = [];
    let t = at;
    if (tIt) { schedule(job, tIt, t); t += tIt.len; }
    job.next = t;
    plan(job, 2);
    applyMix(job, at, true);
    emit('phase', { song: job.id, phase: pp.p, at });
  }
  // 讓位:dB(負數)、hold 秒;中頻(人聲 / 技能最清楚的地方)多挖一點
  function duck(dB, hold, delay) {
    if (!S.ctx) return;
    const t = S.ctx.currentTime + (delay || 0), d = dB == null ? -6 : dB, h = hold == null ? 1 : hold, g = Math.pow(10, d / 20);
    const p = S.duckG.gain; p.cancelScheduledValues(t); p.setTargetAtTime(g, t, 0.03); p.setTargetAtTime(1, t + h, 0.5);
    const e = S.duckEQ.gain; e.cancelScheduledValues(t); e.setTargetAtTime(Math.max(-6, d * 0.6), t, 0.03); e.setTargetAtTime(0, t + h, 0.5);
    emit('duck', { dB: d, hold: h, at: t });
  }
  function stop(sec) {
    if (S.cur) { if (S.cur.prev) fadeJob(S.cur.prev, sec == null ? 1.5 : sec); fadeJob(S.cur, sec == null ? 1.5 : sec); }
    S.cur = null;
  }
  // 短樂句:蓋在音樂上面,音樂讓位
  async function sting(id, o) {
    o = o || {};
    if (!S.ctx) init();
    const song = songOf(id); if (!song) return;
    const b = Object.keys(song.blocks)[0];
    const it = await load(id, b, S.q);
    const c = S.ctx, at = c.currentTime + 0.03, g = c.createGain(); g.gain.value = o.vol == null ? 1 : o.vol; g.connect(S.bus);
    for (const L of Object.keys(it.layers)) { const s = c.createBufferSource(); s.buffer = it.layers[L]; s.connect(g); s.start(at); }
    if (S.cur && o.duck !== false) { const p = S.cur.mg.gain; p.cancelScheduledValues(at); p.setTargetAtTime(0.35, at, 0.08); p.setTargetAtTime(1, at + it.len, 0.6); }
    emit('sting', { id, at, len: it.len });
    setTimeout(() => { try { g.disconnect(); } catch (e) { } }, (it.total + 1) * 1000);
  }
  // 先在背景算好一首的開頭(前奏 + 第一段),要換過去時就不用等
  function prefetch(id) {
    const song = songOf(id); if (!song || !S.ctx) return;
    const f = song.form || {}, L = f.loop || Object.keys(song.blocks), first = Array.isArray(L[0]) ? L[0][0] : L[0];
    for (const b of [f.intro, first].filter(Boolean)) load(id, b, S.q).catch(() => { });
  }
  function setQuality(q) { if (!BUDGET[q] || q === S.q) return; S.q = q; trim(); if (S.cur) { S.cur.ahead = S.cur.ahead.slice(0, 0); plan(S.cur, 2); } }

  const api = {
    init, load, prefetch, play, stop, sting, setIntensity, setState, setPhase, duck, setQuality,
    setVolume(v) { if (S.vol) S.vol.gain.setTargetAtTime(v, S.ctx.currentTime, 0.05); },
    on(f) { S.listeners.push(f); return () => { S.listeners = S.listeners.filter(x => x !== f); }; },
    current() { const j = S.cur; if (!j) return null; const now = S.ctx.currentTime; const b = j.sched.filter(x => x.start <= now).pop() || null; return { id: j.id, phase: j.phase, block: b && b.block, blockStart: b && b.start, blockLen: b && b.it.len, mix: Object.assign({}, j.mix), next: j.next, ahead: j.ahead.slice(), sched: j.sched.map(x => ({ block: x.block, start: x.start, end: x.end })) }; },
    get ctx() { return S.ctx; }, get analyser() { return S.an; }, get output() { return S.out; },
    stats: () => ({ renderMs: S.stats.renderMs.slice(), late: S.stats.late, blocks: S.stats.blocks, evicted: S.stats.evicted, memMB: memMB(), worker: !!S.worker && !S.mainThread, q: S.q }),
    usingWorker: () => !!S.worker && !S.mainThread,
    get intensity() { return S.intensity; },
    _S: S
  };
  return api;
})();
if (typeof module !== 'undefined') module.exports = SoundKitMusic;
