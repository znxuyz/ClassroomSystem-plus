/* ============================================
   sound-kit-pro.js:1.0 專業版播放器(sfx-library)
   ────────────────────────────────────────────
   跟 0.x 的 sound-kit.js 最大的不同:
     · 聲音先在背景執行緒(Web Worker)用 pro/ 裡的合成器「算好」成音軌,
       播放時只是把音軌排上時間軸 → 戰鬥再忙,主執行緒幾乎不用算,不會卡畫面。
     · 每招六段(預備、釋放、移動、命中、持續、殘響)各自一條音軌,可以分開開關、調音量。
     · 空間殘響是事先算好的(每個流派自己的空間),殘響大小只是調一條音軌的音量。
     · 疊很多招時:新的大招「命中」會讓其他招的持續與殘響讓位 -5 dB,背景音樂也讓位;
       同時響的數量有上限(省電 10、中 18、高 28),超過時先收掉最不重要的。
     · 總線:各類 → 音效總線 → 黏合壓縮 → 限幅器 → 安全軟削波 → 輸出模式(耳機 / 教室喇叭)
   用法:
     const P = SoundKitPro.init({ base: 'player/pro/' });
     await P.prepare(['ragnarok'], 'high');
     P.play('ragnarok', { pan: 0.2 });
============================================ */
const SoundKitPro = (() => {
  const S = {
    ctx: null, worker: null, jobs: new Map(), jobN: 0, cache: new Map(), pending: new Map(),
    q: 'high', base: 'player/pro/', wet: 1, active: [], stats: { renderMs: [], dropped: 0, maxVoices: 0, clips: 0 },
    layer: {}, onMusicDuck: null, mainThread: false, budget: null, queue: [], qBusy: false
  };
  // 記憶體上限(MB):超過就把最久沒用、現在沒在響的聲音丟掉,要用時再算(iPad / 學校電腦也撐得住)
  const BUDGET = { low: 24, mid: 48, high: 80 };
  const QCAP = { low: 14, mid: 24, high: 36 };   // 一次出手會分成好幾段小聲音(每次打中各一個),上限比整招一個聲音時高
  const PRI = { impact: 5, release: 4, travel: 3, prep: 3, sustain: 2, tail: 1 };
  const KIND_PRI = { boss: 5, ult: 4, combo: 3.5, card: 3, single: 3, foe: 2 };
  const db = x => Math.pow(10, x / 20);

  /* ---------- 建立音訊圖 ---------- */
  function init(o) {
    o = o || {};
    if (o.base) S.base = o.base;
    if (o.quality) S.q = o.quality;
    if (S.ctx) return api;
    const AC = window.AudioContext || window.webkitAudioContext;
    const c = S.ctx = o.ctx || new AC({ latencyHint: 'interactive' });
    S.dest = o.destination || c.destination;
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { }
    const g = v => { const n = c.createGain(); n.gain.value = v == null ? 1 : v; return n; };
    S.bus = { skill: g(1), foe: g(0.72), ext: g(1) };     // ext:舊版音效與背景音樂從這裡進來
    S.sfx = g(0.65);
    S.bus.skill.connect(S.sfx); S.bus.foe.connect(S.sfx);
    S.pre = g(1);                                          // 量「限幅前」有沒有超過
    S.sfx.connect(S.pre); S.bus.ext.connect(S.pre);
    // 黏合:輕壓縮,讓疊在一起的聲音像同一個空間
    S.glue = c.createDynamicsCompressor(); S.glue.threshold.value = -14; S.glue.knee.value = 8; S.glue.ratio.value = 2.5; S.glue.attack.value = 0.01; S.glue.release.value = 0.18;
    // 限幅:-1 dBFS
    S.lim = c.createDynamicsCompressor(); S.lim.threshold.value = -3; S.lim.knee.value = 0; S.lim.ratio.value = 20; S.lim.attack.value = 0.001; S.lim.release.value = 0.12;
    S.post = g(1);
    // 最後的保險:很軟的削波(真的超過時圓滑地壓住,不會「啪」)
    S.clip = c.createWaveShaper(); const cv = new Float32Array(2048); for (let i = 0; i < cv.length; i++) { const x = i / (cv.length - 1) * 2 - 1; cv[i] = Math.abs(x) < 0.8 ? x : Math.sign(x) * (0.8 + 0.09 * Math.tanh((Math.abs(x) - 0.8) / 0.09)); } S.clip.curve = cv; S.clip.oversample = 'none';   // 頂到 -1 dBFS
    // 輸出模式放在壓縮與限幅「之前」:教室喇叭/模擬喇叭的補償也會被限幅器管住,不會在最後才把聲音推到破
    S.modeIn = g(1); S.pre.connect(S.modeIn);
    buildModes();
    S.modeOut.connect(S.glue).connect(S.lim).connect(S.post).connect(S.clip);
    // 量表
    S.anPre = c.createAnalyser(); S.anPre.fftSize = 2048; S.pre.connect(S.anPre);
    S.splitPost = c.createChannelSplitter(2);
    S.anL = c.createAnalyser(); S.anR = c.createAnalyser(); S.anL.fftSize = S.anR.fftSize = 2048;
    S.anSpec = c.createAnalyser(); S.anSpec.fftSize = 4096; S.anSpec.smoothingTimeConstant = 0.6;
    S.clip.connect(S.splitPost); S.splitPost.connect(S.anL, 0); S.splitPost.connect(S.anR, 1); S.clip.connect(S.anSpec);
    S.clip.connect(S.dest);
    startWorker();
    return api;
  }
  // 耳機:原樣;教室喇叭:立體聲收窄一點、50 Hz 以下拿掉(小喇叭推不動,只會糊)、2 kHz 附近補一點清晰;
  // 模擬:聽聽看在便宜的電腦喇叭上會是什麼樣子(200 Hz 以下沒了、單聲道、高頻少)
  function buildModes() {
    const c = S.ctx, g = v => { const n = c.createGain(); n.gain.value = v; return n; };
    S.modeOut = g(1);
    S.mHead = g(1); S.modeIn.connect(S.mHead).connect(S.modeOut);
    // 教室喇叭
    S.mSpk = g(0);
    const sp = c.createChannelSplitter(2), mg = c.createChannelMerger(2), ll = g(0.8), lr = g(0.2), rr = g(0.8), rl = g(0.2);
    S.modeIn.connect(sp); sp.connect(ll, 0); sp.connect(lr, 0); sp.connect(rr, 1); sp.connect(rl, 1);
    ll.connect(mg, 0, 0); rl.connect(mg, 0, 0); rr.connect(mg, 0, 1); lr.connect(mg, 0, 1);
    const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 55; hp.Q.value = 0.7;
    const pres = c.createBiquadFilter(); pres.type = 'peaking'; pres.frequency.value = 2200; pres.Q.value = 0.8; pres.gain.value = 1.5;
    mg.connect(hp).connect(pres).connect(S.mSpk).connect(S.modeOut);
    // 模擬便宜喇叭
    S.mSim = g(0);
    const h1 = c.createBiquadFilter(), h2 = c.createBiquadFilter(), l1 = c.createBiquadFilter(), pk = c.createBiquadFilter(), mono = g(0.5);
    h1.type = h2.type = 'highpass'; h1.frequency.value = h2.frequency.value = 190; l1.type = 'lowpass'; l1.frequency.value = 7500; pk.type = 'peaking'; pk.frequency.value = 1100; pk.gain.value = 3; pk.Q.value = 1.2;
    const sp2 = c.createChannelSplitter(2); S.modeIn.connect(sp2); sp2.connect(mono, 0); sp2.connect(mono, 1);
    mono.connect(h1).connect(h2).connect(l1).connect(pk).connect(S.mSim).connect(S.modeOut);
    S.mode = 'head';
  }
  function setMode(m) {
    if (!S.ctx) return; const t = S.ctx.currentTime;
    S.mode = m;
    S.mHead.gain.setTargetAtTime(m === 'head' ? 1 : 0, t, 0.02);
    S.mSpk.gain.setTargetAtTime(m === 'speaker' ? 1 : 0, t, 0.02);
    S.mSim.gain.setTargetAtTime(m === 'sim' ? 1.4 : 0, t, 0.02);
  }

  /* ---------- 背景算圖 ---------- */
  function startWorker() {
    try {
      S.worker = new Worker(S.base + 'worker.js');
      S.worker.onmessage = e => { const j = S.jobs.get(e.data.job); if (!j) return; S.jobs.delete(e.data.job); e.data.ok ? j.ok(e.data) : j.no(new Error(e.data.error)); };
      S.worker.onerror = () => { S.mainThread = true; S.worker = null; for (const [k, j] of S.jobs) { S.jobs.delete(k); renderHere(j.msg).then(j.ok, j.no); } };
    } catch (e) { S.mainThread = true; }
  }
  // 沒有 Worker(某些網頁環境不准)時:在主執行緒算,一招一招,中間讓畫面喘口氣
  function renderHere(m) {
    return new Promise((ok, no) => setTimeout(() => {
      try {
        if (typeof SfxRender === 'undefined') throw new Error('主執行緒沒有載入 pro/*.js');
        const r = SfxRender.render(m.id, m.q, { variant: m.variant || 0, extra: m.extra, sr: m.sr });
        ok({ id: r.id, q: r.q, variant: r.variant, extra: m.extra, sr: r.sr, wetDefault: r.wetDefault, lufs: r.lufs, gain: r.gain, ms: r.ms, stages: r.stages.map(s => ({ key: s.key, name: s.name, t0: s.t0, on: s.on, cut: s.cut, place: s.place, dry: s.dry, wet: s.wet, vars: s.vars })) });
      } catch (e) { no(e); }
    }, 0));
  }
  const keyOf = (id, q, v, x) => id + '|' + q + '|' + (v || 0) + (x ? '|' + x : '');
  function load(id, q, variant, extra) {
    q = q || S.q; const k = keyOf(id, q, variant, extra);
    if (S.cache.has(k)) return Promise.resolve(S.cache.get(k));
    if (S.pending.has(k)) return S.pending.get(k);
    const msg = { job: ++S.jobN, id, q, variant: variant || 0, extra, sr: S.ctx ? S.ctx.sampleRate : 48000 };
    const p = new Promise((ok, no) => {
      const done = d => {
        const c = S.ctx;
        const toBuf = x => { const b = c.createBuffer(2, Math.max(1, x.L.length), x.sr); b.getChannelData(0).set(x.L); b.getChannelData(1).set(x.R); return b; };
        const item = { id, q, variant: variant || 0, extra, wetDefault: d.wetDefault, lufs: d.lufs, ms: d.ms,
          stages: d.stages.map(s => ({ key: s.key, name: s.name, t0: s.t0, on: s.on || 'cast', cut: !!s.cut, place: s.place && s.place.length ? s.place : [{ t: s.t0, g: 1 }], dry: toBuf(s.dry), wet: toBuf(s.wet), vars: s.vars ? s.vars.map((u, i) => i ? { dry: toBuf(u.dry), wet: toBuf(u.wet) } : null) : null })) };
        item.stages.forEach(s => { if (s.vars) s.vars[0] = { dry: s.dry, wet: s.wet }; });
        item.bytes = item.stages.reduce((a, s) => a + (s.vars || [s]).reduce((b, u) => b + (u.dry.length * 2 + u.wet.length * 2) * 4, 0), 0);
        item.dur = item.stages.reduce((a, s) => Math.max(a, Math.max(...s.place.map(p => p.t)) + Math.max(s.dry.duration, s.wet.duration)), 0);
        S.stats.renderMs.push(d.ms);
        item.used = S.ctx ? S.ctx.currentTime : 0;
        S.cache.set(k, item); S.pending.delete(k); trim(k); ok(item);
      };
      if (S.worker && !S.mainThread) S.jobs.set(msg.job, { ok: done, no, msg }), S.worker.postMessage(msg);
      else renderHere(msg).then(done, no);
    });
    S.pending.set(k, p);
    return p;
  }
  function trim(keep) {
    const lim = (S.budget || BUDGET[S.q] || 80) * 1048576;
    let tot = 0; for (const it of S.cache.values()) tot += it.bytes;
    if (tot <= lim) return;
    const busy = new Set(S.active.map(a => a.item));
    const old = [...S.cache.entries()].filter(([k, it]) => k !== keep && !busy.has(it)).sort((a, b) => (a[1].used || 0) - (b[1].used || 0));
    for (const [k, it] of old) { if (tot <= lim) break; S.cache.delete(k); tot -= it.bytes; S.stats.evicted = (S.stats.evicted || 0) + 1; }
  }
  // 背景排隊算:一次只算一個,不搶遊戲的時間;已經在排的不重複排
  function request(ids, q) {
    q = q || S.q;
    for (const id of ids) { const k = keyOf(id, q, 0); if (!S.cache.has(k) && !S.pending.has(k) && !S.queue.some(x => x.k === k)) S.queue.push({ id, q, k }); }
    pump();
  }
  function pump() {
    if (S.qBusy || !S.queue.length) return;
    const j = S.queue.shift(); S.qBusy = true;
    load(j.id, j.q, 0).catch(() => { }).then(() => { S.qBusy = false; setTimeout(pump, S.mainThread ? 120 : 0); });
  }
  const ready = (id, q) => S.cache.has(keyOf(id, q || S.q, 0));
  async function prepare(ids, q, variants) {
    for (const id of ids) for (let v = 0; v < (variants || 1); v++) await load(id, q, v);
  }

  /* ---------- 播放 ---------- */
  // o: { q, variant, only(段名), mute{段:true}, gains{段:倍數}, wet(倍數), vol, pan, when(秒後), rate, kind, onEnd }
  async function play(id, o) {
    o = o || {};
    if (!S.ctx) init();
    if (S.ctx.state === 'suspended') S.ctx.resume();
    const q = o.q || S.q;
    const v = o.variant != null ? o.variant : 0;
    const item = await load(id, q, v, o.extra);
    return start(item, o);
  }
  function start(item, o) {
    const c = S.ctx, now = c.currentTime, t = now + 0.02 + (o.when || 0);
    const des = (typeof SfxDesigns !== 'undefined' && SfxDesigns.L[item.id]) || {};
    item.used = now;
    const kind = o.kind || des.kind || 'single';
    // 同時上限:太多時,新來的小怪先略過;大招/Boss 來了就把最舊、最不重要的淡掉
    gc(t);
    const cap = QCAP[o.q || S.q] || 28;
    if (S.active.length >= cap) {
      const kp = KIND_PRI[kind] || 2;
      const victim = S.active.filter(a => (KIND_PRI[a.kind] || 2) < kp).sort((a, b) => a.t - b.t)[0];
      if (victim) fadeOut(victim, 0.08, t); else if (kp <= 2) { S.stats.dropped++; return null; }
    }
    const bus = kind === 'foe' ? S.bus.foe : S.bus.skill;
    const pg = c.createGain(); pg.gain.value = (o.vol == null ? 1 : o.vol);
    let head = pg;
    if (c.createStereoPanner && o.pan) { const p = c.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, o.pan)); pg.connect(p); head = p; }
    head.connect(bus);
    const partDur = o.part ? (() => { const s = item.stages.find(x => x.key === o.part); return s ? Math.max(s.dry.duration, s.wet.duration) : 0.1; })() : 0;
    const h = { id: item.id, item, kind, t, end: t + (o.part ? partDur : item.dur) / (o.rate || 1), pg, stages: [], srcs: [] };
    const wetK = (o.wet == null ? S.wet : o.wet) * item.wetDefault;
    for (const s of item.stages) {
      if (o.only && o.only !== s.key) continue;
      if (o.part && o.part !== s.key) continue;
      if (o.cast && !(s.on === 'cast' || s.on === 'end')) continue;
      if (o.mute && o.mute[s.key]) continue;
      const lg = S.layer[s.key] == null ? 1 : S.layer[s.key];
      const sg = c.createGain(); sg.gain.value = (o.gains && o.gains[s.key] != null ? o.gains[s.key] : 1) * lg; sg.connect(pg);
      // 試聽:照引擎量到的時間表,同一段可能放很多次(每顆子彈、每次打中、地形每一跳);o.part 指定只放一段一次(遊戲事件用)
      const places = o.only || o.part ? [{ t: 0, g: 1, dur: o.dur, v: s.vars ? Math.min(o.vi || 0, s.vars.length - 1) : 0 }] : s.place;
      const wg = c.createGain(); wg.gain.value = wetK; wg.connect(sg);
      let first = null;
      for (const p of places) {
        const st = t + p.t / (o.rate || 1);
        const pgn = c.createGain(); pgn.gain.value = p.g == null ? 1 : p.g; pgn.connect(sg);
        const pw = c.createGain(); pw.gain.value = p.g == null ? 1 : p.g; pw.connect(wg);
        const u = s.vars && p.v ? s.vars[p.v] : s;
        const a = c.createBufferSource(); a.buffer = u.dry; if (o.rate) a.playbackRate.value = o.rate; a.connect(pgn); a.start(st);
        const b = c.createBufferSource(); b.buffer = u.wet; if (o.rate) b.playbackRate.value = o.rate; b.connect(pw); b.start(st);
        if (s.cut && p.dur != null) { const te = st + p.dur / (o.rate || 1); pgn.gain.setValueAtTime(pgn.gain.value, te); pgn.gain.linearRampToValueAtTime(0, te + 0.04); try { a.stop(te + 0.06); } catch (e) { } }
        if (first == null) first = st;
        h.srcs.push(a, b);
      }
      h.stages.push({ key: s.key, g: sg, t: first == null ? t : first, pri: PRI[s.key] || 2 });
    }
    // 讓位:這一招的「命中」那一刻,其他正在響的招的持續與殘響 -5 dB 0.6 秒;大招/Boss 也讓背景音樂讓位
    const imp = h.stages.find(x => x.key === 'impact') || h.stages.find(x => x.key === 'release');
    if (imp && (kind === 'ult' || kind === 'boss')) {
      for (const a of S.active) for (const s of a.stages) if (s.pri <= 2) { const p = s.g.gain, v0 = p.value; p.setTargetAtTime(v0 * db(-5), imp.t, 0.03); p.setTargetAtTime(v0, imp.t + 0.6, 0.25); }
      if (S.onMusicDuck) try { S.onMusicDuck(kind === 'boss' ? -9 : -6, kind === 'boss' ? 2.5 : 1.2, imp.t - now); } catch (e) { }
    }
    // 玩家自己的招「命中」時,怪物的聲音讓位 -4 dB 0.35 秒(自己的打擊感最重要)
    if (imp && kind !== 'foe' && imp.key === 'impact' || (imp && kind !== 'foe' && !h.stages.some(x => x.key === 'impact'))) {
      const fp = S.bus.foe.gain, base = 0.72; fp.setTargetAtTime(base * db(-4), imp.t, 0.01); fp.setTargetAtTime(base, imp.t + 0.35, 0.12);
    }
    h.stop = (sec) => fadeOut(h, sec == null ? 0.06 : sec);
    S.active.push(h);
    S.stats.maxVoices = Math.max(S.stats.maxVoices, S.active.length);
    const last = h.srcs[h.srcs.length - 1];
    if (last) last.onended = () => { if (o.onEnd) o.onEnd(h); };
    return h;
  }
  function fadeOut(h, sec, at) {
    const t = Math.max(S.ctx.currentTime, at || 0); h.pg.gain.cancelScheduledValues(t); h.pg.gain.setValueAtTime(h.pg.gain.value, t); h.pg.gain.linearRampToValueAtTime(0, t + sec);
    h.srcs.forEach(s => { try { s.stop(t + sec + 0.02); } catch (e) { } });
    h.end = Math.min(h.end, t + sec);
  }
  function gc(now) { S.active = S.active.filter(a => a.end > now); }
  function stopAll(sec) { S.active.slice().forEach(a => fadeOut(a, sec == null ? 0.08 : sec)); S.active = []; }

  /* ---------- 量表 ---------- */
  const bufL = new Float32Array(2048), bufR = new Float32Array(2048), bufP = new Float32Array(2048);
  function levels() {
    if (!S.anL) return null;
    S.anL.getFloatTimeDomainData(bufL); S.anR.getFloatTimeDomainData(bufR); S.anPre.getFloatTimeDomainData(bufP);
    let pl = 0, pr = 0, pp = 0, sl = 0, sr = 0, clip = 0;
    for (let i = 0; i < 2048; i++) {
      const a = Math.abs(bufL[i]), b = Math.abs(bufR[i]), c = Math.abs(bufP[i]);
      if (a > pl) pl = a; if (b > pr) pr = b; if (c > pp) pp = c; sl += a * a; sr += b * b; if (a >= 0.995 || b >= 0.995) clip++;
    }
    if (clip) S.stats.clips++;
    gc(S.ctx.currentTime);
    return { peakL: pl, peakR: pr, prePeak: pp, rmsL: Math.sqrt(sl / 2048), rmsR: Math.sqrt(sr / 2048), gr: S.lim.reduction + S.glue.reduction, voices: S.active.length, clipEvents: S.stats.clips };
  }

  /* ---------- 遊戲用:一次出手 ----------
     cast(id) 先放「出手」與「最後一下」這兩種段落;之後遊戲每發生一件事就叫 C.on(事件):
       'hit' 這一招打中(0.05 秒內算同一下)、'shot' 生出子彈(回傳的聲音在子彈消失時 stop)、
       'zone' 地形出現({ dur: 持續秒數 })、'tick' 地形每一跳、'heal' 'shield' 'dash'。
     每一段的 max(最多幾次)、g2(第二次起的音量)、from/until(只在這段時間的命中)、each/cycle(每一次各一版)
     跟試聽頁用的是同一套規則(render.js placeOf)。還沒算好就回傳 ready:false,遊戲照舊放舊音效,並把它排進背景去算。 */
  function cast(id, o) {
    o = o || {};
    const des = typeof SfxDesigns !== 'undefined' && SfxDesigns.L[id];
    const C = { id, ready: false, on: () => [], stop() { } };
    if (!des || !S.ctx) return C;
    const q = o.q || S.q;
    let item = S.cache.get(keyOf(id, q, 0));
    if (!item) {
      if (!o.noLoad) request([id], q);
      // 剛換等級、新的還在算:先用別的等級算好的那一份,不要掉回舊版的聲音
      item = ['high', 'mid', 'low'].map(k => S.cache.get(keyOf(id, k, 0))).find(Boolean);
      if (!item) return C;
    }
    const t0 = S.ctx.currentTime + (o.when || 0), n = {}, hs = [];
    let lastHit = -9;
    const base = { kind: o.kind || des.kind, pan: o.pan || 0, vol: o.vol == null ? 1 : o.vol };
    const h0 = start(item, Object.assign({}, base, { cast: true, when: o.when || 0 }));
    if (h0) hs.push(h0);
    C.ready = true; C.t0 = t0;
    C.on = (ev, info) => {
      info = info || {};
      if (!S.ctx) return [];
      const now = S.ctx.currentTime, t = info.at != null ? info.at : now - t0, out = [];   // info.at:測試時直接指定「出手後第幾秒」
      if (ev === 'hit') { if (t - lastHit < 0.05) return out; lastHit = t; }
      for (const k of Object.keys(des.stages)) {
        const st = des.stages[k];
        if ((st.on || 'cast') !== ev) continue;
        if (ev === 'hit' && (t < (st.from || 0) - 0.03 || t > (st.until == null ? 99 : st.until) + 0.03)) continue;
        const c = n[k] || 0; if (c >= (st.max || 12)) continue; n[k] = c + 1;
        const h = start(item, { kind: base.kind, pan: info.pan != null ? info.pan : base.pan, part: k, when: Math.max(0, t0 + t + (st.t0 || 0) - now), dur: st.cut ? info.dur : undefined,
          vol: base.vol * (c ? (st.g2 == null ? 0.7 : st.g2) : 1), vi: st.each ? (st.cycle ? c % st.each : c) : 0 });
        if (h) { out.push(h); hs.push(h); }
      }
      return out;
    };
    C.stop = sec => hs.forEach(h => h.stop(sec));
    return C;
  }

  const api = {
    init, load, prepare, request, ready, cast, play, stopAll, levels, setMode,
    setBudget(mb) { S.budget = mb; trim(); },
    get ctx() { return S.ctx; }, get inputExt() { return S.bus.ext; }, get stats() { return S.stats; }, get cache() { return S.cache; },
    get spectrum() { return S.anSpec; }, get scope() { return S.anL; },
    // 換等級:還在排隊、等級不對的就不算了
    setQuality(q) { if (QCAP[q] && S.q !== q) { S.q = q; S.queue = S.queue.filter(j => j.q === q); trim(); } }, quality: () => S.q,
    setWet(x) { S.wet = Math.max(0, x); },
    setLayer(key, g) { S.layer[key] = g; },
    setVolume(kind, v) { const n = kind === 'sfx' ? S.sfx : S.bus[kind]; if (n) n.gain.setTargetAtTime(v, S.ctx.currentTime, 0.03); },
    onMusicDuck(fn) { S.onMusicDuck = fn; },
    memoryMB() { let b = 0; for (const it of S.cache.values()) b += it.bytes; return b / 1048576; },
    usingWorker: () => !!S.worker && !S.mainThread,
    VERSION: '1.1.0'
  };
  return api;
})();
if (typeof module !== 'undefined') module.exports = SoundKitPro;
