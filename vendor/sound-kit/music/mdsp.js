/* ============================================
   music/mdsp.js:配樂引擎的數學零件(sfx-library 2.0 配樂)
   ────────────────────────────────────────────
   跟 pro/dsp.js 同一個想法(自己一個樣本一個樣本算),但配樂一首有幾千個音、
   長度以分鐘算,所以這裡全部是「有狀態、不配置記憶體」的快速版本:
     · SVF / Biquad:濾波器物件,一個音從頭到尾用同一個,係數每 16 個樣本才更新
     · Reverb:8 線回授延遲網路(FDN),早期反射 + 調變,低頻留得比高頻久
     · 立體聲緩衝、等功率左右、量測(LUFS、真峰值)
   在瀏覽器、Web Worker、Node 都能跑。
============================================ */
(function (root) {
  'use strict';
  const TAU = Math.PI * 2;
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  const db = x => Math.pow(10, x / 20);

  function rng(seed) {
    let a = (seed >>> 0) || 1;
    const f = () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    f.range = (lo, hi) => lo + f() * (hi - lo);
    f.pick = arr => arr[Math.floor(f() * arr.length)];
    f.bi = () => f() * 2 - 1;
    f.fork = () => rng(Math.floor(f() * 4294967295));
    return f;
  }
  const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

  function stereo(sr, n) { n = Math.max(1, Math.ceil(n)); return { sr, n, L: new Float32Array(n), R: new Float32Array(n) }; }
  // 等功率左右:pan -1 ~ 1
  const panLR = p => { const a = (Math.max(-1, Math.min(1, p || 0)) + 1) * Math.PI / 4; return [Math.cos(a), Math.sin(a)]; };

  /* ---------- 狀態變數濾波器(TPT):可以每 16 個樣本換截止頻率,不會爆 ---------- */
  class SVF {
    constructor(sr) { this.sr = sr; this.ic1 = 0; this.ic2 = 0; this.a1 = 1; this.a2 = 0; this.a3 = 0; this.k = 1.4; }
    set(f, q) {
      f = Math.min(this.sr * 0.46, Math.max(8, f));
      const g = Math.tan(Math.PI * f / this.sr), k = 1 / Math.max(0.05, q);
      this.k = k; this.a1 = 1 / (1 + g * (g + k)); this.a2 = g * this.a1; this.a3 = g * this.a2;
      return this;
    }
    // 回傳 [lp];另外把 bp、hp 存在 this.b、this.h(省一次配置)
    tick(x) {
      const v3 = x - this.ic2, v1 = this.a1 * this.ic1 + this.a2 * v3, v2 = this.ic2 + this.a2 * this.ic1 + this.a3 * v3;
      this.ic1 = 2 * v1 - this.ic1; this.ic2 = 2 * v2 - this.ic2;
      this.b = v1 * this.k; this.h = x - this.k * v1 - v2;
      return v2;
    }
  }
  /* ---------- Biquad(RBJ):固定參數的等化 ---------- */
  class Biquad {
    constructor(sr, type, f, q, gainDb) { this.x1 = this.x2 = this.y1 = this.y2 = 0; this.design(sr, type, f, q, gainDb); }
    design(sr, type, f, q, gainDb) {
      const A = Math.pow(10, (gainDb || 0) / 40), w = TAU * Math.min(f, sr * 0.45) / sr, cs = Math.cos(w), sn = Math.sin(w), al = sn / (2 * (q || 0.707));
      let b0, b1, b2, a0, a1, a2;
      switch (type) {
        case 'lp': b0 = (1 - cs) / 2; b1 = 1 - cs; b2 = b0; a0 = 1 + al; a1 = -2 * cs; a2 = 1 - al; break;
        case 'hp': b0 = (1 + cs) / 2; b1 = -(1 + cs); b2 = b0; a0 = 1 + al; a1 = -2 * cs; a2 = 1 - al; break;
        case 'bp': b0 = al; b1 = 0; b2 = -al; a0 = 1 + al; a1 = -2 * cs; a2 = 1 - al; break;
        case 'peak': b0 = 1 + al * A; b1 = -2 * cs; b2 = 1 - al * A; a0 = 1 + al / A; a1 = -2 * cs; a2 = 1 - al / A; break;
        case 'lowshelf': { const s = 2 * Math.sqrt(A) * al; b0 = A * ((A + 1) - (A - 1) * cs + s); b1 = 2 * A * ((A - 1) - (A + 1) * cs); b2 = A * ((A + 1) - (A - 1) * cs - s); a0 = (A + 1) + (A - 1) * cs + s; a1 = -2 * ((A - 1) + (A + 1) * cs); a2 = (A + 1) + (A - 1) * cs - s; break; }
        case 'highshelf': { const s = 2 * Math.sqrt(A) * al; b0 = A * ((A + 1) + (A - 1) * cs + s); b1 = -2 * A * ((A - 1) + (A + 1) * cs); b2 = A * ((A + 1) + (A - 1) * cs - s); a0 = (A + 1) - (A - 1) * cs + s; a1 = 2 * ((A - 1) - (A + 1) * cs); a2 = (A + 1) - (A - 1) * cs - s; break; }
        default: b0 = 1; b1 = b2 = 0; a0 = 1; a1 = a2 = 0;
      }
      this.b0 = b0 / a0; this.b1 = b1 / a0; this.b2 = b2 / a0; this.a1 = a1 / a0; this.a2 = a2 / a0;
      return this;
    }
    tick(x) { const y = this.b0 * x + this.b1 * this.x1 + this.b2 * this.x2 - this.a1 * this.y1 - this.a2 * this.y2; this.x2 = this.x1; this.x1 = x; this.y2 = this.y1; this.y1 = y; return y; }
    run(buf, from, to) {
      let x1 = this.x1, x2 = this.x2, y1 = this.y1, y2 = this.y2;
      const b0 = this.b0, b1 = this.b1, b2 = this.b2, a1 = this.a1, a2 = this.a2;
      for (let i = from || 0, e = to == null ? buf.length : to; i < e; i++) {
        const x = buf[i], y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
        x2 = x1; x1 = x; y2 = y1; y1 = Math.abs(y) < 1e-25 ? 0 : y; buf[i] = y1;
      }
      this.x1 = x1; this.x2 = x2; this.y1 = y1; this.y2 = y2;
      return buf;
    }
  }
  // 一串等化(兩個聲道各一份):eq = [[type, f, q, dB], ...]
  function eqChain(s, eq, from) {
    if (!eq || !eq.length) return s;
    for (const ch of [s.L, s.R]) for (const [t, f, q, g] of eq) new Biquad(s.sr, t, f, q, g).run(ch, from || 0);
    return s;
  }

  /* ---------- 殘響:8 線 FDN + 早期反射(每一首一個空間) ---------- */
  // o: { t60, lowT60(低頻倍數), damp(0~1 高頻吸收), size, pre(秒), mod(毫秒), er:[[ms, gain, pan]], hp, lp, width }
  function reverb(inp, o, tailSec) {
    o = o || {};
    const sr = inp.sr, t60 = o.t60 || 2.2, size = o.size || 1, pre = Math.floor((o.pre || 0.02) * sr);
    const base = [1031, 1327, 1523, 1801, 2053, 2311, 2633, 2887].map(v => Math.max(32, Math.floor(v * size * sr / 48000)));
    const tail = tailSec == null ? Math.min(6, t60 * 1.1) : tailSec;
    const n = inp.n + Math.ceil(tail * sr), out = stereo(sr, n);
    const N = 8, h = 1 / Math.sqrt(N);
    const lines = base.map(d => new Float32Array(d + 8)), ptr = new Int32Array(N);
    const g = base.map(d => Math.pow(10, -3 * d / (t60 * sr)));
    const damp = Math.max(0, Math.min(0.95, o.damp == null ? 0.4 : o.damp));
    const lp = new Float32Array(N);
    // 輸入先切掉超低與過亮的部分(殘響不要糊、也不要刺)
    const inHP = [new Biquad(sr, 'hp', o.hp || 140, 0.6), new Biquad(sr, 'hp', o.hp || 140, 0.6)];
    const inLP = [new Biquad(sr, 'lp', o.lp || 9000, 0.6), new Biquad(sr, 'lp', o.lp || 9000, 0.6)];
    const modD = (o.mod == null ? 0.6 : o.mod) * sr / 1000, modW = TAU * (o.modRate || 0.45) / sr;
    const ph = base.map((_, k) => k * 0.77);
    const pdl = new Float32Array(pre + 2), pdr = new Float32Array(pre + 2); let pp = 0;
    const o8 = new Float32Array(N), m8 = new Float32Array(N);
    const L = inp.L, R = inp.R;
    for (let i = 0; i < n; i++) {
      let xl = i < inp.n ? L[i] : 0, xr = i < inp.n ? R[i] : 0;
      xl = inLP[0].tick(inHP[0].tick(xl)); xr = inLP[1].tick(inHP[1].tick(xr));
      // 預延遲
      let yl = xl, yr = xr;
      if (pre > 0) { yl = pdl[pp]; yr = pdr[pp]; pdl[pp] = xl; pdr[pp] = xr; pp = (pp + 1) % pre; }
      for (let k = 0; k < N; k++) {
        const buf = lines[k], len = base[k], sz = buf.length;
        let v;
        if (k < 2 && modD > 0) {
          let rp = ptr[k] - len + modD * (1 + Math.sin(ph[k] + modW * i * (1 + k * 0.31)));
          while (rp < 0) rp += sz;
          const a = rp | 0, f = rp - a, b = a + 1 >= sz ? 0 : a + 1;
          v = buf[a % sz] * (1 - f) + buf[b] * f;
        } else { let rp = ptr[k] - len; if (rp < 0) rp += sz; v = buf[rp]; }
        lp[k] = v * (1 - damp) + lp[k] * damp; o8[k] = lp[k] * g[k];
      }
      const a0 = o8[0] + o8[1], a1 = o8[0] - o8[1], a2 = o8[2] + o8[3], a3 = o8[2] - o8[3], a4 = o8[4] + o8[5], a5 = o8[4] - o8[5], a6 = o8[6] + o8[7], a7 = o8[6] - o8[7];
      const b0 = a0 + a2, b1 = a1 + a3, b2 = a0 - a2, b3 = a1 - a3, b4 = a4 + a6, b5 = a5 + a7, b6 = a4 - a6, b7 = a5 - a7;
      m8[0] = b0 + b4; m8[1] = b1 + b5; m8[2] = b2 + b6; m8[3] = b3 + b7; m8[4] = b0 - b4; m8[5] = b1 - b5; m8[6] = b2 - b6; m8[7] = b3 - b7;
      for (let k = 0; k < N; k++) { const buf = lines[k]; buf[ptr[k]] = m8[k] * h + (k & 1 ? yr : yl) * 0.5; ptr[k]++; if (ptr[k] >= buf.length) ptr[k] = 0; }
      out.L[i] = (o8[0] - o8[2] + o8[4] - o8[6]) * 0.5; out.R[i] = (o8[1] - o8[3] + o8[5] - o8[7]) * 0.5;
    }
    // 早期反射(石廳、森林的「回聲」)
    for (const [ms, gn, pn] of (o.er || [])) {
      const d = Math.floor(ms * sr / 1000) + pre, [gl, gr] = panLR(pn || 0);
      for (let i = 0; i < inp.n && i + d < n; i++) { out.L[i + d] += L[i] * gl * gn; out.R[i + d] += R[i] * gr * gn; }
    }
    // 寬度(中間/兩側)
    if (o.width != null && o.width !== 1) { const w = o.width; for (let i = 0; i < n; i++) { const m = (out.L[i] + out.R[i]) * 0.5, s = (out.L[i] - out.R[i]) * 0.5 * w; out.L[i] = m + s; out.R[i] = m - s; } }
    // 低頻留得久(暖):簡單用 lowshelf 補
    if (o.warm) eqChain(out, [['lowshelf', 300, 0.7, o.warm]]);
    return out;
  }

  /* ---------- 柔和限幅(離線:往前看 2 毫秒) ---------- */
  function limit(s, ceilDb, relMs) {
    const c = db(ceilDb == null ? -1 : ceilDb), look = Math.floor(s.sr * 0.002), rel = Math.exp(-1 / (s.sr * (relMs || 120) / 1000));
    const n = s.n; let gr = 1; const gain = new Float32Array(n);
    // 先算每個樣本需要的增益(往前看 look 個樣本取最大)
    let maxGR = 1;
    for (let i = n - 1; i >= 0; i--) {
      const p = Math.max(Math.abs(s.L[i]), Math.abs(s.R[i]));
      const need = p > c ? c / p : 1;
      gain[i] = need;
    }
    // 往前看:從後往前取最小值的滑動視窗(簡化:用遞迴最小)
    let m = 1;
    for (let i = n - 1; i >= 0; i--) { m = Math.min(gain[i], m + (1 - m) * 0.02); gain[i] = m; }
    for (let i = 0; i < n; i++) {
      const tgt = gain[Math.min(n - 1, i + look)];
      gr = tgt < gr ? tgt : gr + (1 - rel) * (tgt - gr);
      if (gr < maxGR) maxGR = gr;
      s.L[i] *= gr; s.R[i] *= gr;
    }
    return 20 * Math.log10(maxGR);
  }

  /* ---------- 量測 ---------- */
  function truePeak(s) {
    let p = 0;
    for (const ch of [s.L, s.R]) for (let i = 1; i < s.n - 2; i++) {
      const b = ch[i], c = ch[i + 1]; const ab = Math.abs(b); if (ab > p) p = ab;
      if (ab < 0.5 && Math.abs(c) < 0.5) continue;
      const a = ch[i - 1], d = ch[i + 2];
      for (let k = 1; k < 4; k++) { const t = k / 4, v = b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a))); const av = Math.abs(v); if (av > p) p = av; }
    }
    return p;
  }
  function kweight(x, sr) {
    const y = Float32Array.from(x);
    new Biquad(sr, 'highshelf', 1681.97, 0.7071, 4.0).run(y);
    new Biquad(sr, 'hp', 38.13, 0.5003).run(y);
    return y;
  }
  // BS.1770:積分響度、最大短時(3 秒)與瞬時(0.4 秒)響度、響度範圍(LRA 近似)
  function loudness(s) {
    const kl = kweight(s.L, s.sr), kr = kweight(s.R, s.sr);
    const blocks = (Wsec, hopSec) => {
      const W = Math.floor(Wsec * s.sr), hop = Math.floor(hopSec * s.sr), out = [];
      if (s.n < W) { let e = 0; for (let j = 0; j < s.n; j++) e += kl[j] * kl[j] + kr[j] * kr[j]; out.push(e / Math.max(1, W)); return out; }
      for (let i = 0; i + W <= s.n; i += hop) { let e = 0; for (let j = i; j < i + W; j++) e += kl[j] * kl[j] + kr[j] * kr[j]; out.push(e / W); }
      return out;
    };
    const L = e => -0.691 + 10 * Math.log10(e + 1e-12);
    const m = blocks(0.4, 0.1);
    const g1 = m.filter(e => L(e) > -70), avg1 = g1.reduce((a, b) => a + b, 0) / Math.max(1, g1.length);
    const g2 = g1.filter(e => L(e) > L(avg1) - 10), avg2 = g2.reduce((a, b) => a + b, 0) / Math.max(1, g2.length);
    const st = blocks(3, 1).map(L).filter(v => v > -70).sort((a, b) => a - b);
    const integ = L(avg2), stG = st.filter(v => v > integ - 20);
    const pct = (a, p) => a.length ? a[Math.min(a.length - 1, Math.floor(p * a.length))] : -70;
    return { integrated: +integ.toFixed(2), momentaryMax: +Math.max(...m.map(L)).toFixed(2), shortMax: +(st.length ? st[st.length - 1] : -70).toFixed(2), lra: +(pct(stG, 0.95) - pct(stG, 0.1)).toFixed(2) };
  }

  const MDSP = { TAU, mtof, db, rng, hash, stereo, panLR, SVF, Biquad, eqChain, reverb, limit, truePeak, kweight, loudness };
  if (typeof module !== 'undefined' && module.exports) module.exports = MDSP;
  else root.SfxMDSP = MDSP;
})(typeof self !== 'undefined' ? self : this);
