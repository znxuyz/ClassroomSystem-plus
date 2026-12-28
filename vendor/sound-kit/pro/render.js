/* ============================================
   pro/render.js:把一個設計算成一組音軌(每段一條乾聲 + 一條空間殘響)
   ────────────────────────────────────────────
   畫質:
     high  原生取樣率(44.1/48 kHz)、細節 100%、殘響 24 kHz 立體聲
     mid   32 kHz、細節 60%、殘響 16 kHz
     low   22.05 kHz、細節 35%、殘響短一點(11 kHz)
   音量:整招混好後量「瞬間響度最大值」(LUFS-M,400 毫秒),對到設計裡的 target,
         再確認峰值不超過 -0.5 dBFS(最後還有播放器的限幅器)。
============================================ */
(function (root) {
  'use strict';
  const D = (typeof SfxDSP !== 'undefined') ? SfxDSP : require('./dsp.js');
  const VV = (typeof SfxVoices !== 'undefined') ? SfxVoices : require('./voices.js');
  const DS = (typeof SfxDesigns !== 'undefined') ? SfxDesigns : require('./designs.js');
  if (typeof module !== 'undefined' && module.exports && typeof require !== 'undefined') DS.SCHOOL_FILES.forEach(f => { try { require('./designs-' + f + '.js'); } catch (e) { if (e.code !== 'MODULE_NOT_FOUND') throw e; } });
  const TL = (typeof SfxTimeline !== 'undefined') ? SfxTimeline : (typeof require !== 'undefined' ? (() => { try { return require('./timeline-data.js'); } catch (e) { return {}; } })() : {});
  const EMPTY = { hits: [], shots: [], zones: [], ticks: [], mech: [], end: 0, btime: 0, heal: [], shield: [], dash: [] };
  const tlOf = id => TL[id] || EMPTY;

  /* 段落跟著遊戲事件放(st.on):
       cast(預設)出手後 t0 秒 · shot 每顆(每一群)子彈生出時,飛多久就響多久(cut)·
       hit 招式每次真的打中(0.05 秒內算一下)· zone 地形生出,持續多久就多長 ·
       tick 地形每一跳 · end 這一招最後一件事 · heal / shield / dash 治療、護盾、衝刺那一刻
     試聽與檢查照引擎量到的時間表排;遊戲裡由真的事件觸發,兩邊是同一套規則。 */
  function placeOf(st, tl) {
    const on = st.on || 'cast', t0 = st.t0 || 0, g2 = st.g2 == null ? 0.7 : st.g2, mx = st.max || 12;
    const L = (a, f) => a.slice(0, mx).map((x, i) => Object.assign({ t: t0 + (Array.isArray(x) ? x[0] : x), g: i ? g2 : 1 }, f ? f(x, i) : {}));
    switch (on) {
      case 'shot': return L(tl.shots, x => ({ dur: x[1], n: x[2] }));
      case 'hit': return L((tl.hits || []).filter(t => t >= (st.from || 0) && t <= (st.until == null ? 99 : st.until)));
      case 'zone': return L(tl.zones, x => ({ dur: x[1], n: x[3] }));
      case 'tick': return L(tl.ticks);
      case 'end': return [{ t: t0 + tl.end, g: 1 }];
      case 'heal': case 'shield': case 'dash': return L(tl[on] || []);
      default: return [{ t: t0, g: 1 }];
    }
  }
  // 這一段要算多長:zone/shot 照遊戲裡最長的那一個
  function nominal(st, tl) {
    if (typeof st.len === 'function') return st.len(tl);
    if (st.len != null) return st.len;
    const on = st.on;
    if (on === 'zone') return Math.max(0.3, ...tl.zones.map(z => z[1])) + (st.tail || 0.8);
    if (on === 'shot') return Math.max(0.2, ...tl.shots.map(x => x[1])) + (st.tail || 0.6);
    return 1.5;
  }

  const QUAL = {
    high: { Q: 1, sr: null, wetDiv: 2, t60k: 1 },
    mid: { Q: 0.6, sr: 32000, wetDiv: 2, t60k: 0.9 },
    low: { Q: 0.35, sr: 22050, wetDiv: 2, t60k: 0.65 }
  };
  function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

  function renderStage(st, key, sr, Q, seed, tl, vi) {
    vi = vi || { i: 0, t: 0 };
    // 緩衝多留 6 秒:長尾巴(大鐘、殘火)自己響完,再把 -75 dB 以下剪掉 → 不會被切斷
    const len = nominal(st, tl || EMPTY);
    const R = D.rng(seed), S = D.stereo(sr, len + 6);
    const V = VV.make(sr, R.fork(), Q);
    const on = st.on, dur = on === 'zone' ? Math.max(0.3, ...(tl || EMPTY).zones.map(z => z[1])) : on === 'shot' ? Math.max(0.15, ...(tl || EMPTY).shots.map(x => x[1])) : len;
    const c = {
      S, V, D, R, sr, Q, len, dur, tl: tl || EMPTY, i: vi.i, t: vi.t,
      n: sec => Math.max(1, Math.ceil(sec * sr)),
      N: k => Math.max(1, Math.round(k * (0.45 + 0.55 * Q))),
      put: (x, t, g, p) => D.add(S, x, t, g, p),
      wide: (x, t, g, w, p) => D.addWide(S, x, t, g, w, p)
    };
    st.fn(c);
    // 收尾處理:30 Hz 以下沒用的超低頻拿掉;超低音補上二、三倍泛音(教室小喇叭也聽得到重量)
    const T = D.trim(S, 0.002, -84);   // 先剪掉後面沒聲音的部分,少算很多
    for (const ch of ['L', 'R']) { let x = D.hp(T[ch], sr, 30, 0.6); x = D.bassHarm(x, sr, 120, 0.45); T[ch] = x; }
    return D.trim(T, 0.04, -75);
  }

  // 回傳 { id, q, sr, stages: [{ key, name, t0, dry, wet }], gain, lufs, peak, ms }
  function render(id, q, o) {
    o = o || {};
    const des = DS.L[id]; if (!des) throw new Error('沒有這個設計: ' + id);
    const cfg = QUAL[q] || QUAL.high, sr = cfg.sr || o.sr || 48000, variant = o.variant || 0;
    const space = DS.SPACES[des.school] || DS.SPACES.dungeon;
    const t0 = Date.now();
    const list = [];
    const defs = Object.assign({}, des.stages, o.extra && des.extra ? { [o.extra]: Object.assign({ t0: 0 }, des.extra[o.extra]) } : {});
    const keys = o.extra ? [o.extra] : DS.STAGE_ORDER.filter(k => defs[k]);
    for (const k of keys) {
      const st = defs[k], tl = tlOf(id);
      const place = o.extra ? [{ t: 0, g: 1 }] : placeOf(st, tl);
      // each:同一段每一次出現各算一個版本(第幾跳、第幾拍聲音不一樣),c.i 是第幾次、c.t 是這一次在招式裡的時間
      const nv = st.each ? Math.max(1, Math.min(st.each, place.length || 1)) : 1;
      const vars = [];
      for (let v = 0; v < nv; v++) {
        const dry = renderStage(st, k, sr, cfg.Q, hash(id + ':' + k + ':' + variant + (v ? ':' + v : '')), tl, { i: v, t: place[v] ? place[v].t - (st.t0 || 0) : 0 });
        const src = cfg.wetDiv === 2 ? D.down2(dry) : dry;
        let wet = D.fdn(src, { t60: space.t60 * cfg.t60k, pre: space.pre, damp: space.damp, size: space.size, mod: q === 'low' ? 0 : space.mod, modRate: space.modRate, er: q === 'low' ? space.er.slice(0, 2) : space.er, seed: hash(des.school) });
        vars.push({ dry, wet: D.trim(wet, 0.15, -70) });
      }
      if (nv > 1) place.forEach((p, i) => { p.v = st.cycle ? i % nv : Math.min(i, nv - 1); });
      list.push({ key: k, name: DS.STAGE_NAME[k] || st.name || k, t0: place.length ? place[0].t : (st.t0 || 0), on: st.on || 'cast', cut: !!st.cut, place, dry: vars[0].dry, wet: vars[0].wet, vars: nv > 1 ? vars : null });
    }
    // 整招混在一起量音量
    const mixd = mixdown(list, sr, space.wet);
    const lu = D.loudness(mixd);
    let gain = D.db((des.target || -14) - lu.momentaryMax);
    const pk = D.peak(mixd) * gain;
    // 尖峰太高時:先用很軟的限幅把少數尖峰圓掉(最多讓 3 dB),響度才不會因為一個尖點整體變小;剩下的再整體壓到 -0.5 dBFS
    const sc = x => { const a = Math.abs(x); return a <= 0.6 ? x : Math.sign(x) * (0.6 + 0.4 * Math.tanh((a - 0.6) / 0.4)); };
    const soft = pk > 0.944;
    const VS = s => s.vars || [s];
    for (const s of list) for (const u of VS(s)) { D.scale(u.dry.L, gain); D.scale(u.dry.R, gain); D.scale(u.wet.L, gain); D.scale(u.wet.R, gain); if (soft) for (const ch of ['L', 'R']) { const x = u.dry[ch]; for (let i = 0; i < x.length; i++) x[i] = sc(x[i]); } }
    const pk2 = D.truePeak(mixdown(list, sr, space.wet));   // 用真峰值檢查:取樣點之間的尖峰也算
    if (pk2 > 0.91) { const k = 0.91 / pk2; for (const s of list) for (const u of VS(s)) { D.scale(u.dry.L, k); D.scale(u.dry.R, k); D.scale(u.wet.L, k); D.scale(u.wet.R, k); } gain *= k; }
    return { id, q, sr, variant, school: des.school, wetDefault: space.wet, stages: list, gain, lufs: +(lu.momentaryMax + 20 * Math.log10(gain)).toFixed(2), rawLufs: lu.momentaryMax, ms: Date.now() - t0 };
  }

  // 把各段放回時間軸上合成一條(QA、試聽頁的波形用);wet 的取樣率比較低,線性內插回來
  function mixdown(list, sr, wetG, opt) {
    opt = opt || {};
    const only = opt.only, gains = opt.gains || {};
    const P = s => s.place && s.place.length ? s.place : [{ t: s.t0 || 0, g: 1 }];
    let end = 0;
    const U = (s, p) => (s.vars && p.v ? s.vars[p.v] : s);
    for (const s of list) for (const p of P(s)) { const u = U(s, p); end = Math.max(end, p.t + u.dry.n / u.dry.sr, p.t + u.wet.n / u.wet.sr); }
    const out = D.stereo(sr, end + 0.01);
    for (const s of list) {
      if (only && only !== s.key) continue;
      for (const p of (only ? [{ t: 0, g: 1 }] : P(s))) {
        const u = U(s, p), dry = u.dry, wet = u.wet;
        const g = (gains[s.key] == null ? 1 : gains[s.key]) * p.g;
        const off = Math.round(p.t * sr);
        // cut:子彈飛行這種「跟著東西走」的聲音,東西不見就 40 毫秒淡掉(殘響照樣留著)
        const stop = s.cut && p.dur != null ? Math.round(p.dur * sr) : Infinity, fadeN = Math.round(0.04 * sr);
        const fk = i => i < stop ? 1 : Math.max(0, 1 - (i - stop) / fadeN);
        const nD = Math.min(dry.n, stop + fadeN);
        for (let i = 0; i < nD && i + off < out.n; i++) { const f = fk(i) * g; out.L[i + off] += dry.L[i] * f; out.R[i + off] += dry.R[i] * f; }
        const k = wet.sr / sr, wg = (wetG == null ? 0.3 : wetG) * g;
        const len = Math.floor(wet.n / k);
        for (let i = 0; i < len && i + off < out.n; i++) {
          const q = i * k, a = Math.floor(q), f = q - a, b = Math.min(wet.n - 1, a + 1);
          out.L[i + off] += (wet.L[a] * (1 - f) + wet.L[b] * f) * wg; out.R[i + off] += (wet.R[a] * (1 - f) + wet.R[b] * f) * wg;
        }
      }
    }
    return out;
  }

  // 舊版(遊戲現在的):引擎錄到這一招實際叫了哪些舊音效;第一個是出手聲,後面只留跟這一招有關的(命中、暴擊、反彈、治療…)
  const SKILL_OLD = /^(hit|crit|tarotCrit|castBounce|trapTrigger|markDetonate|coin|heal|shield|dash)$/;
  function oldSeq(id) {
    if (DS.OLD && DS.OLD[id]) { const o = DS.OLD[id]; return Array.isArray(o) ? o : [o, 0]; }
    const tl = tlOf(id); if (!tl.old || !tl.old.length) return null;
    const seq = [], last = {};
    tl.old.forEach(([n, t], i) => { if (i > 0 && !SKILL_OLD.test(n)) return; if (last[n] != null && t - last[n] < 0.06) return; last[n] = t; seq.push(n, t); });
    return seq.slice(0, 40);
  }
  const API = { render, mixdown, placeOf, nominal, tlOf, oldSeq, QUAL, hash };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.SfxRender = API;
})(typeof self !== 'undefined' ? self : this);
