/* ============================================
   pro/dsp.js:離線音訊合成的數學零件(sfx-library 1.0 專業版)
   ────────────────────────────────────────────
   跟 sound-kit.js 不一樣的地方:這裡不接 Web Audio 的節點,
   而是自己一個樣本一個樣本算出聲音(Float32Array),
   所以可以做 Web Audio 節點做不到的東西:
     · 模態合成(鐘、劍、玻璃、石頭:真的照物體的共振頻率衰減)
     · Karplus-Strong 撥弦(古琴、豎琴、弓弦:真的有一條會振動的弦)
     · 共振峰(號角、合唱、龍吟、獅吼:像人或動物的喉嚨)
     · 氣泡(Minnaert 公式:水、熔鉛、化學反應的冒泡)
     · 回授延遲網路殘響(每個流派自己的空間)
   算好的聲音交給 sound-kit-pro.js 播放(背景執行緒算,不卡畫面)。
   這個檔在瀏覽器、Web Worker、Node 都能跑(QA 工具用同一份算)。
============================================ */
(function (root) {
  'use strict';
  const TAU = Math.PI * 2;

  /* ---------- 亂數:可重現(同一個種子 = 同一個聲音) ---------- */
  function rng(seed) {
    let a = (seed >>> 0) || 1;
    const f = () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    f.range = (lo, hi) => lo + f() * (hi - lo);
    f.pick = arr => arr[Math.floor(f() * arr.length)];
    f.gauss = () => { let u = 0, v = 0; while (u === 0) u = f(); v = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v); };
    f.fork = () => rng(Math.floor(f() * 4294967295));
    return f;
  }

  /* ---------- 緩衝區 ---------- */
  const mono = (sr, sec) => new Float32Array(Math.max(1, Math.ceil(sr * sec)));
  function stereo(sr, sec) { const n = Math.max(1, Math.ceil(sr * sec)); return { sr, n, L: new Float32Array(n), R: new Float32Array(n) }; }
  // 參數可以是數字、陣列(每個樣本一個值)或函式 (秒) → 值
  function sampler(p, sr) {
    if (typeof p === 'function') return i => p(i / sr);
    if (p && p.length != null) return i => p[Math.min(i, p.length - 1)];
    const v = +p; return () => v;
  }
  // 把單聲道放進立體聲:pan -1(左)~ 1(右),可以是函式(隨時間移動)
  function add(dst, x, t0, gain, pan) {
    const off = Math.round((t0 || 0) * dst.sr), g = gain == null ? 1 : gain;
    const P = sampler(pan || 0, dst.sr), G = typeof g === 'number' ? null : sampler(g, dst.sr);
    const panFixed = typeof pan === 'number' || pan == null;
    let gl = 0, gr = 0;
    if (panFixed) { const a = ((pan || 0) + 1) * Math.PI / 4; gl = Math.cos(a) * Math.SQRT2; gr = Math.sin(a) * Math.SQRT2; }
    const end = Math.min(x.length, dst.n - off);
    for (let i = Math.max(0, -off); i < end; i++) {
      const v = x[i] * (G ? G(i) : g);
      if (!panFixed) { const a = (Math.max(-1, Math.min(1, P(i))) + 1) * Math.PI / 4; gl = Math.cos(a) * Math.SQRT2; gr = Math.sin(a) * Math.SQRT2; }
      dst.L[i + off] += v * gl; dst.R[i + off] += v * gr;
    }
    return dst;
  }
  function addST(dst, s, t0, gain) {
    const off = Math.round((t0 || 0) * dst.sr), g = gain == null ? 1 : gain, end = Math.min(s.n, dst.n - off);
    for (let i = Math.max(0, -off); i < end; i++) { dst.L[i + off] += s.L[i] * g; dst.R[i + off] += s.R[i] * g; }
    return dst;
  }
  // 寬度:左右各自一點點不一樣的延遲(Haas),讓單聲道變寬,但壓回單聲道時不會抵消
  function addWide(dst, x, t0, gain, width, pan) {
    const w = width == null ? 0.5 : width, d = Math.max(1, Math.round(dst.sr * 0.012 * w));
    const off = Math.round((t0 || 0) * dst.sr), g = gain == null ? 1 : gain;
    const a = ((pan || 0) + 1) * Math.PI / 4, gl = Math.cos(a) * Math.SQRT2 * g, gr = Math.sin(a) * Math.SQRT2 * g;
    for (let i = 0; i < x.length + d; i++) {
      const j = i + off; if (j < 0) continue; if (j >= dst.n) break;
      const now = i < x.length ? x[i] : 0, late = i >= d ? x[i - d] : 0;
      dst.L[j] += (now * (1 - w * 0.3) + late * w * 0.3) * gl;
      dst.R[j] += (late * (1 - w * 0.3) + now * w * 0.3) * gr;
    }
    return dst;
  }

  /* ---------- 包絡 ---------- */
  // pts = [[秒, 值], ...];段落用指數曲線(值是 0 的地方當作 -80 dB,避免除以零),'lin' 用直線
  function env(sr, n, pts, mode) {
    const e = new Float32Array(n);
    let k = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      while (k < pts.length - 2 && t >= pts[k + 1][0]) k++;
      const [t0, v0] = pts[k], [t1, v1] = pts[Math.min(k + 1, pts.length - 1)];
      if (t <= t0) { e[i] = k === 0 ? v0 : v0; continue; }
      if (t >= t1) { e[i] = v1; continue; }
      const u = (t - t0) / (t1 - t0);
      if (mode === 'lin') e[i] = v0 + (v1 - v0) * u;
      else { const a = Math.max(v0, 1e-4), b = Math.max(v1, 1e-4); e[i] = a * Math.pow(b / a, u); if (v1 === 0 && u > 0.999) e[i] = 0; }
    }
    return e;
  }
  // 撞擊型包絡:起音 a 秒,指數衰減到 -60 dB 用 t60 秒
  function decay(sr, n, a, t60, hold) {
    const e = new Float32Array(n), A = Math.max(1, Math.floor((a || 0.001) * sr)), H = Math.floor((hold || 0) * sr), k = Math.log(1000) / ((t60 || 0.5) * sr);
    for (let i = 0; i < n; i++) e[i] = i < A ? (i / A) * (i / A) * (3 - 2 * i / A) : i < A + H ? 1 : Math.exp(-k * (i - A - H));
    return e;
  }
  function mul(x, e) { const n = Math.min(x.length, e.length); for (let i = 0; i < n; i++) x[i] *= e[i]; for (let i = n; i < x.length; i++) x[i] = 0; return x; }
  function scale(x, g) { for (let i = 0; i < x.length; i++) x[i] *= g; return x; }
  function mix(a, b, g) { g = g == null ? 1 : g; const n = Math.min(a.length, b.length); for (let i = 0; i < n; i++) a[i] += b[i] * g; return a; }
  function fade(x, sr, fin, fout) {
    const a = Math.floor((fin || 0) * sr), b = Math.floor((fout || 0) * sr), n = x.length;
    for (let i = 0; i < a && i < n; i++) x[i] *= Math.sin(i / a * Math.PI / 2) ** 2;
    for (let i = 0; i < b && i < n; i++) x[n - 1 - i] *= Math.sin(i / b * Math.PI / 2) ** 2;
    return x;
  }
  const db = x => Math.pow(10, x / 20);

  /* ---------- 振盪器 ---------- */
  // f:Hz(數字、陣列、函式)。PolyBLEP 鋸齒/方波沒有刺耳的鋸齒失真(aliasing)
  function phaseOsc(sr, n, f, shape, ph0, pw) {
    const F = sampler(f, sr), y = new Float32Array(n); let ph = ph0 || 0; const w = pw == null ? 0.5 : pw;
    const blep = (t, dt) => { if (t < dt) { t /= dt; return t + t - t * t - 1; } if (t > 1 - dt) { t = (t - 1) / dt; return t * t + t + t + 1; } return 0; };
    for (let i = 0; i < n; i++) {
      const dt = Math.min(0.49, Math.max(0, F(i)) / sr);
      let v;
      if (shape === 'sine') v = Math.sin(TAU * ph);
      else if (shape === 'saw') v = 2 * ph - 1 - blep(ph, dt);
      else if (shape === 'square') { v = ph < w ? 1 : -1; v += blep(ph, dt); v -= blep((ph + 1 - w) % 1, dt); }
      else if (shape === 'tri') v = 1 - 4 * Math.abs(ph - 0.5);
      else v = Math.sin(TAU * ph);
      y[i] = v; ph += dt; if (ph >= 1) ph -= 1;
    }
    return y;
  }
  const sine = (sr, n, f, ph) => phaseOsc(sr, n, f, 'sine', ph);
  const saw = (sr, n, f, ph) => phaseOsc(sr, n, f, 'saw', ph);
  const square = (sr, n, f, ph, pw) => phaseOsc(sr, n, f, 'square', ph, pw);
  const tri = (sr, n, f, ph) => phaseOsc(sr, n, f, 'tri', ph);
  // 加法合成:partials = [[倍數, 音量, 衰減t60?], ...],適合有點不整齊的泛音(銅管、合唱的身體)
  function additive(sr, n, f, partials, R) {
    const F = sampler(f, sr), y = new Float32Array(n), ph = partials.map(() => R ? R() : 0);
    const ks = partials.map(p => p[2] ? Math.log(1000) / (p[2] * sr) : 0);
    for (let i = 0; i < n; i++) {
      const f0 = F(i);
      for (let k = 0; k < partials.length; k++) {
        const fr = f0 * partials[k][0]; if (fr > sr * 0.45) continue;
        ph[k] += fr / sr; if (ph[k] > 1) ph[k] -= 1;
        y[i] += Math.sin(TAU * ph[k]) * partials[k][1] * (ks[k] ? Math.exp(-ks[k] * i) : 1);
      }
    }
    return y;
  }
  // FM:載波 fc、調變比 ratio、調變深度 idx(可以隨時間變)
  function fm(sr, n, fc, ratio, idx, R) {
    const F = sampler(fc, sr), I = sampler(idx, sr), y = new Float32Array(n);
    let pc = R ? R() : 0, pm = R ? R() : 0;
    for (let i = 0; i < n; i++) {
      const f = F(i); pm += f * ratio / sr; if (pm > 1) pm -= 1;
      pc += f / sr; if (pc > 1) pc -= 1;   // 相位調變(比改頻率穩)
      y[i] = Math.sin(TAU * pc + I(i) * Math.sin(TAU * pm));
    }
    return y;
  }

  /* ---------- 噪音 ---------- */
  function white(R, n) { const y = new Float32Array(n); for (let i = 0; i < n; i++) y[i] = R() * 2 - 1; return y; }
  function pink(R, n) {
    const y = new Float32Array(n); let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < n; i++) {
      const w = R() * 2 - 1;
      b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852;
      b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
      y[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926;
    }
    return y;
  }
  function brown(R, n) { const y = new Float32Array(n); let v = 0; for (let i = 0; i < n; i++) { v = (v + 0.02 * (R() * 2 - 1)) / 1.02; y[i] = v * 3.5; } return y; }
  // 慢慢亂動的控制訊號(火焰的閃動、風的強弱):每秒 rate 次新目標,平滑過去
  function wander(R, sr, n, rate, lo, hi) {
    const y = new Float32Array(n), step = Math.max(1, Math.floor(sr / Math.max(0.1, rate)));
    let a = R(), b = R();
    for (let i = 0; i < n; i++) {
      const u = (i % step) / step; if (i % step === 0) { a = b; b = R(); }
      const s = u * u * (3 - 2 * u); y[i] = lo + (hi - lo) * (a + (b - a) * s);
    }
    return y;
  }

  /* ---------- 濾波器 ---------- */
  // 狀態變數濾波器(TPT,Zavalishin):截止頻率可以每個樣本動,不會爆掉
  function svf(x, sr, type, fc, q, gainDb) {
    const F = sampler(fc, sr), Q = sampler(q == null ? 0.707 : q, sr), y = new Float32Array(x.length);
    let ic1 = 0, ic2 = 0, g = 0, k = 0, a1 = 0, a2 = 0, a3 = 0;
    const A = gainDb ? Math.pow(10, gainDb / 40) : 1;
    for (let i = 0; i < x.length; i++) {
      if ((i & 15) === 0) {
        const f = Math.min(sr * 0.49, Math.max(10, F(i)));
        g = Math.tan(Math.PI * f / sr); k = 1 / Math.max(0.05, Q(i));
        a1 = 1 / (1 + g * (g + k)); a2 = g * a1; a3 = g * a2;
      }
      const v3 = x[i] - ic2, v1 = a1 * ic1 + a2 * v3, v2 = ic2 + a2 * ic1 + a3 * v3;
      ic1 = 2 * v1 - ic1; ic2 = 2 * v2 - ic2;
      switch (type) {
        case 'lp': y[i] = v2; break;
        case 'bp': y[i] = v1 * k; break;           // 峰值增益 1
        case 'hp': y[i] = x[i] - k * v1 - v2; break;
        case 'notch': y[i] = x[i] - k * v1; break;
        case 'peak': y[i] = x[i] + (A * A - 1) * k * v1; break;
        default: y[i] = v2;
      }
    }
    return y;
  }
  const lp = (x, sr, f, q) => svf(x, sr, 'lp', f, q);
  const hp = (x, sr, f, q) => svf(x, sr, 'hp', f, q);
  const bp = (x, sr, f, q) => svf(x, sr, 'bp', f, q);
  // 架式(shelf):RBJ biquad,固定參數
  function shelf(x, sr, type, f, gainDb, slope) {
    const A = Math.pow(10, gainDb / 40), w = TAU * f / sr, cs = Math.cos(w), sn = Math.sin(w);
    const S = slope || 1, al = sn / 2 * Math.sqrt((A + 1 / A) * (1 / S - 1) + 2), sq = 2 * Math.sqrt(A) * al;
    let b0, b1, b2, a0, a1, a2;
    if (type === 'high') { b0 = A * ((A + 1) + (A - 1) * cs + sq); b1 = -2 * A * ((A - 1) + (A + 1) * cs); b2 = A * ((A + 1) + (A - 1) * cs - sq); a0 = (A + 1) - (A - 1) * cs + sq; a1 = 2 * ((A - 1) - (A + 1) * cs); a2 = (A + 1) - (A - 1) * cs - sq; }
    else { b0 = A * ((A + 1) - (A - 1) * cs + sq); b1 = 2 * A * ((A - 1) - (A + 1) * cs); b2 = A * ((A + 1) - (A - 1) * cs - sq); a0 = (A + 1) + (A - 1) * cs + sq; a1 = -2 * ((A - 1) + (A + 1) * cs); a2 = (A + 1) + (A - 1) * cs - sq; }
    return biq(x, b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0);
  }
  function biq(x, b0, b1, b2, a1, a2) {
    const y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < x.length; i++) { const v = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; }
    return y;
  }
  function onepole(x, sr, f, type) {
    const a = Math.exp(-TAU * f / sr), y = new Float32Array(x.length); let s = 0;
    for (let i = 0; i < x.length; i++) { s = (1 - a) * x[i] + a * s; y[i] = type === 'hp' ? x[i] - s : s; }
    return y;
  }
  // 共振峰:一組平行帶通(像喉嚨、號角的管子)。F = [[頻率, 頻寬, 音量], ...],shift 可整組移動(函式也行)
  function formant(x, sr, F, shift) {
    const S = sampler(shift == null ? 1 : shift, sr), y = new Float32Array(x.length);
    for (const [f, bw, g] of F) {
      const b = svf(x, sr, 'bp', i => f * S(Math.round(i * sr)), f / Math.max(20, bw));
      for (let i = 0; i < x.length; i++) y[i] += b[i] * g;
    }
    return y;
  }
  const VOWEL = {
    a: [[800, 80, 1], [1150, 90, 0.5], [2900, 120, 0.18], [3900, 130, 0.08]],
    o: [[450, 70, 1], [800, 80, 0.45], [2830, 100, 0.1], [3500, 130, 0.05]],
    u: [[325, 50, 1], [700, 60, 0.25], [2530, 170, 0.05]],
    e: [[400, 60, 1], [1600, 80, 0.35], [2700, 120, 0.2], [3300, 150, 0.1]],
    ah: [[650, 90, 1], [1080, 100, 0.55], [2650, 140, 0.16], [3550, 160, 0.06]],   // 低沉的男聲「啊」
    oo: [[320, 115, 1], [800, 130, 0.3], [2240, 170, 0.06]]   // 1.1 起頻寬加大:「嗚」不會變成單一個像嗶聲的泛音
  };

  /* ---------- 非線性 ---------- */
  function sat(x, drive, mixAmt) {
    const d = drive || 2, n = Math.tanh(d), m = mixAmt == null ? 1 : mixAmt;
    for (let i = 0; i < x.length; i++) x[i] = x[i] * (1 - m) + Math.tanh(x[i] * d) / n * m;
    return x;
  }
  // 小喇叭聽得到的低音:把超低音的二、三倍泛音做出來(心理聲學低音),只疊泛音、原本的低音保留
  function bassHarm(x, sr, cut, amt) {
    const low = lp(x, sr, cut || 120, 0.7), h = new Float32Array(x.length);
    for (let i = 0; i < x.length; i++) { const v = low[i] * 3; h[i] = Math.tanh(v) - v * 0.6 + Math.abs(Math.tanh(v)) * 0.25; }
    const band = bp(hp(h, sr, 90), sr, 220, 0.6);
    return mix(x, band, amt == null ? 0.5 : amt);
  }

  /* ---------- 模態合成:物體自己的共振 ---------- */
  // modes = [{ f, t60, a, ph }];一個衝擊(或 exc 激發)讓每個共振模態各自衰減
  function modal(sr, n, modes, o) {
    o = o || {};
    const y = new Float32Array(n), att = Math.max(1, Math.floor((o.attack || 0.0005) * sr));
    for (const m of modes) {
      if (!m || m.f <= 20 || m.f >= sr * 0.47) continue;
      const w = TAU * m.f / sr, r = Math.exp(-Math.log(1000) / (Math.max(0.005, m.t60) * sr));
      // 遞迴正弦:y[n] = 2r cos(w) y[n-1] - r² y[n-2]
      const c = 2 * r * Math.cos(w), r2 = r * r, ph = m.ph || 0;
      let y1 = Math.sin(ph - w) / r, y2 = Math.sin(ph - 2 * w) / r2;
      const a = m.a == null ? 1 : m.a, life = Math.min(n, Math.ceil(Math.max(0.005, m.t60) * 1.1 * sr) + att);
      const bloom = m.bloom ? Math.floor(m.bloom * sr) : 0;   // 鑼:高泛音慢慢「開」出來
      for (let i = 0; i < life; i++) {
        const v = c * y1 - r2 * y2; y2 = y1; y1 = v;
        let g = i < att ? i / att : 1;
        if (bloom) g *= i < bloom ? Math.sin(i / bloom * Math.PI / 2) : 1;
        y[i] += v * a * g;
      }
    }
    return y;
  }
  // 讓任意激發訊號穿過一組共振(搓、刮、冰雹一直打在同一塊冰上)
  function resonate(x, sr, modes, q) {
    const y = new Float32Array(x.length);
    for (const m of modes) {
      if (m.f >= sr * 0.47) continue;
      const Qv = q || Math.max(2, Math.PI * m.f * m.t60 / Math.log(1000));
      const b = svf(x, sr, 'bp', m.f, Math.min(800, Qv));
      for (let i = 0; i < x.length; i++) y[i] += b[i] * (m.a == null ? 1 : m.a);
    }
    return y;
  }
  // 常見物體的模態比例
  const RATIO = {
    bar: [1, 2.756, 5.404, 8.933, 13.34],             // 金屬條、刀身
    plate: [1, 1.594, 2.136, 2.296, 2.653, 2.918, 3.156, 3.501, 3.6, 4.06],
    membrane: [1, 1.594, 2.136, 2.296, 2.653, 2.918],   // 鼓皮(圓膜)
    glass: [1, 2.32, 4.25, 6.63, 9.38],                 // 玻璃杯、燒瓶
    bell: [0.5, 1, 1.183, 1.506, 2, 2.514, 2.662, 3.011, 4.166, 5.433, 6.796],  // 教堂鐘(嗡、主音、小三度、五度、八度…)
    stone: [1, 1.62, 2.31, 3.17, 3.9, 4.7],             // 石頭、符石
    coin: [1, 1.48, 2.11, 2.73, 3.55, 4.43]
  };
  function modesFrom(R, f0, ratios, t60, opt) {
    opt = opt || {};
    return ratios.map((r, k) => ({
      f: f0 * r * (1 + (opt.spread || 0) * (R() - 0.5)),
      t60: t60 * Math.pow(opt.tilt == null ? 0.8 : opt.tilt, k) * (opt.lowLong && k === 0 ? 1.4 : 1),
      a: (opt.amps ? opt.amps[k] : 1 / Math.pow(k + 1, opt.roll == null ? 0.7 : opt.roll)) * (0.75 + 0.5 * R()),
      ph: R() * TAU, bloom: opt.bloom ? opt.bloom * k / ratios.length : 0
    }));
  }

  /* ---------- 撥弦(擴充 Karplus-Strong) ---------- */
  // f 可以隨時間變(古琴的「吟、猱、綽、注」滑音);bright 0~1;pos 撥的位置(0.5 = 中間,泛音感)
  function ks(sr, n, f, o) {
    o = o || {}; const R = o.R || Math.random, F = sampler(f, sr);
    const maxD = Math.ceil(sr / 30) + 4, buf = new Float32Array(maxD);
    const f0 = F(0), D0 = sr / f0;
    // 初始:噪音 + 一點撥的位置梳狀(撥在中間 → 偶次泛音少)
    const L = Math.floor(D0), pos = o.pos == null ? 0.18 : o.pos, pd = Math.max(1, Math.floor(L * pos));
    const tmp = new Float32Array(L);
    for (let i = 0; i < L; i++) tmp[i] = (R() * 2 - 1);
    let lpS = 0; const pre = o.pick == null ? 0.5 : o.pick;   // 撥片硬度:越小越硬越亮
    for (let i = 0; i < L; i++) { lpS = lpS * pre + tmp[i] * (1 - pre); tmp[i] = lpS; }
    for (let i = 0; i < L; i++) buf[i] = tmp[i] - (i >= pd ? tmp[i - pd] : 0) * 0.9;
    const y = new Float32Array(n);
    const bright = o.bright == null ? 0.5 : o.bright, damp = o.t60 ? Math.exp(-Math.log(1000) / (o.t60 * f0)) : 0.996;
    let w = L % maxD, ap = 0, apIn = 0;
    const S = 0.5 + 0.49 * bright;   // 迴路低通:越大越亮、越久
    for (let i = 0; i < n; i++) {
      const D = Math.max(2, Math.min(maxD - 2, sr / Math.max(30, F(i))));
      const di = Math.floor(D), fr = D - di;
      let rd = w - di; if (rd < 0) rd += maxD;
      const rd2 = (rd - 1 + maxD) % maxD;
      // 分數延遲:一階全通,滑音時不會有拉鍊聲
      const c = (1 - fr) / (1 + fr), xin = buf[rd];
      ap = c * (xin - ap) + apIn; apIn = xin;
      const v = (S * ap + (1 - S) * buf[rd2]) * damp;
      const outv = v;
      buf[w] = outv; w = (w + 1) % maxD;
      y[i] = outv;
    }
    return y;
  }

  /* ---------- 氣泡(Minnaert):半徑越大越低、上升時音高往上滑 ---------- */
  function bubble(sr, f, dur, o) {
    o = o || {}; const n = Math.ceil(sr * dur), y = new Float32Array(n), rise = o.rise == null ? 2.5 : o.rise;
    const k = Math.log(1000) / (dur * sr); let ph = 0;
    for (let i = 0; i < n; i++) { const t = i / sr; const fr = f * (1 + rise * t / dur * 0.6 + rise * t * 0.8); ph += fr / sr; y[i] = Math.sin(TAU * ph) * Math.exp(-k * i) * Math.min(1, i / (sr * 0.0006)); }
    return y;
  }

  /* ---------- 散佈:一大堆小事件(雨、碎片、火星、冰雹、金幣) ---------- */
  // fn(i, R) 回傳 { x: Float32Array, t: 秒, g, pan } 或 null
  function scatter(dst, count, fn, R) { for (let i = 0; i < count; i++) { const e = fn(i, R); if (e && e.x) add(dst, e.x, e.t, e.g == null ? 1 : e.g, e.pan || 0); } return dst; }
  // 照密度在時間上撒點(Poisson 過程,密度可以隨時間變)
  function poissonTimes(R, dur, rate) {
    const RT = typeof rate === 'function' ? rate : () => rate, out = []; let t = 0, guard = 0;
    while (t < dur && guard++ < 20000) { const r = Math.max(0.01, RT(t)); t += -Math.log(1 - R()) / r; if (t < dur) out.push(t); }
    return out;
  }

  /* ---------- 時間變形 ---------- */
  // 變速讀取:rate(秒) 倍(< 1 變慢變低,時間停止的「唱盤停下來」)
  function varispeed(x, sr, rate, outSec) {
    const RT = sampler(rate, sr), n = Math.ceil((outSec || x.length / sr) * sr), y = new Float32Array(n); let p = 0;
    for (let i = 0; i < n; i++) { const a = Math.floor(p), f = p - a; if (a + 1 >= x.length) break; y[i] = x[a] * (1 - f) + x[a + 1] * f; p += Math.max(0, RT(i)); }
    return y;
  }
  function reverse(x) { const y = new Float32Array(x.length); for (let i = 0; i < x.length; i++) y[i] = x[x.length - 1 - i]; return y; }
  function delayMix(x, sr, sec, fb, wet, damp) {
    const d = Math.max(1, Math.floor(sec * sr)), y = Float32Array.from(x), line = new Float32Array(d); let w = 0, s = 0;
    for (let i = 0; i < x.length; i++) { const o = line[w]; s = s * (damp || 0.3) + o * (1 - (damp || 0.3)); line[w] = x[i] + s * fb; w = (w + 1) % d; y[i] += o * wet; }
    return y;
  }
  // 鑲邊/相位:隨時間掃動的短延遲(空間扭曲、引力)
  function flange(x, sr, minMs, maxMs, rate, fb, wet) {
    const mx = Math.ceil(maxMs / 1000 * sr) + 2, line = new Float32Array(mx), y = new Float32Array(x.length); let w = 0;
    for (let i = 0; i < x.length; i++) {
      const lfo = 0.5 - 0.5 * Math.cos(TAU * rate * i / sr), d = (minMs + (maxMs - minMs) * lfo) / 1000 * sr;
      let r = w - d; while (r < 0) r += mx; const a = Math.floor(r), f = r - a, v = line[a % mx] * (1 - f) + line[(a + 1) % mx] * f;
      line[w] = x[i] + v * (fb || 0); w = (w + 1) % mx; y[i] = x[i] * (1 - (wet || 0.5)) + v * (wet || 0.5);
    }
    return y;
  }

  /* ---------- 殘響:8 條線的回授延遲網路(FDN),低頻比高頻留得久 ---------- */
  function fdn(inp, o) {
    o = o || {};
    const sr = inp.sr, t60 = o.t60 || 2, pre = Math.floor((o.pre || 0.02) * sr), size = o.size || 1, R = rng(o.seed || 7);
    const base = [1031, 1327, 1523, 1801, 2053, 2311, 2633, 2887].map(v => Math.floor(v * size * sr / 48000));
    const n = inp.n + Math.ceil(t60 * 1.05 * sr) + pre, out = stereo(sr, n / sr);
    const lines = base.map(d => new Float32Array(d + 64)), pos = base.map(() => 0), lpS = base.map(() => 0);
    const g = base.map(d => Math.pow(10, -3 * d / (t60 * sr)));
    const damp = o.damp == null ? 0.35 : o.damp;      // 高頻吸收
    const modD = o.mod ? Math.floor(o.mod * sr / 1000) : 0, modR = (o.modRate || 0.7);
    // 早期反射:幾個稀疏的回聲(石廳、山谷的「回音」)
    const er = (o.er || []).map(([ms, gn, pn]) => [Math.floor(ms * sr / 1000), gn, pn]);
    const inL = inp.L, inR = inp.R, N = 8, h = 1 / Math.sqrt(N);
    const lfoPh = base.map(() => R() * TAU);
    for (let i = 0; i < n; i++) {
      const j = i - pre, xl = j >= 0 && j < inp.n ? inL[j] : 0, xr = j >= 0 && j < inp.n ? inR[j] : 0;
      const o8 = new Array(N);
      for (let k = 0; k < N; k++) {
        const L = lines[k], len = base[k];
        let rdp = pos[k] - len + (modD ? Math.sin(lfoPh[k] + TAU * modR * (1 + k * 0.13) * i / sr) * modD : 0);
        while (rdp < 0) rdp += L.length;
        const a = Math.floor(rdp) % L.length, f = rdp - Math.floor(rdp), v = L[a] * (1 - f) + L[(a + 1) % L.length] * f;
        lpS[k] = v * (1 - damp) + lpS[k] * damp; o8[k] = lpS[k] * g[k];
      }
      // Hadamard 混合(能量守恆)
      const a0 = o8[0] + o8[1], a1 = o8[0] - o8[1], a2 = o8[2] + o8[3], a3 = o8[2] - o8[3], a4 = o8[4] + o8[5], a5 = o8[4] - o8[5], a6 = o8[6] + o8[7], a7 = o8[6] - o8[7];
      const b0 = a0 + a2, b1 = a1 + a3, b2 = a0 - a2, b3 = a1 - a3, b4 = a4 + a6, b5 = a5 + a7, b6 = a4 - a6, b7 = a5 - a7;
      const m = [b0 + b4, b1 + b5, b2 + b6, b3 + b7, b0 - b4, b1 - b5, b2 - b6, b3 - b7];
      for (let k = 0; k < N; k++) { const L = lines[k]; L[pos[k] % L.length] = m[k] * h + (k & 1 ? xr : xl) * 0.5; pos[k] = (pos[k] + 1) % L.length; }
      out.L[i] = (o8[0] - o8[2] + o8[4] - o8[6]) * 0.5; out.R[i] = (o8[1] - o8[3] + o8[5] - o8[7]) * 0.5;
    }
    for (const [d, gn, pn] of er) {
      const a = ((pn || 0) + 1) * Math.PI / 4, gl = Math.cos(a) * gn, gr = Math.sin(a) * gn;
      for (let i = 0; i < inp.n; i++) { const k = i + d + pre; if (k >= n) break; out.L[k] += inL[i] * gl; out.R[k] += inR[i] * gr; }
    }
    return out;
  }

  /* ---------- 量測 ---------- */
  // 真峰值(取樣點之間的峰值,4 倍內插):播放器數位轉類比時真正會到的高度
  function truePeak(s) { let p = 0; for (const ch of [s.L, s.R]) for (let i = 1; i < s.n - 2; i++) { const a = ch[i - 1], b = ch[i], c = ch[i + 1], d = ch[i + 2]; if (Math.abs(b) < 0.7 && Math.abs(c) < 0.7) continue; for (let k = 1; k < 4; k++) { const t = k / 4, v = b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a))); const av = Math.abs(v); if (av > p) p = av; } if (Math.abs(b) > p) p = Math.abs(b); } return p; }
  function peak(s) { let p = 0; for (let i = 0; i < s.n; i++) { const a = Math.abs(s.L[i]), b = Math.abs(s.R[i]); if (a > p) p = a; if (b > p) p = b; } return p; }
  // BS.1770 K 權重(任何取樣率都用雙線性轉換設計)
  function kweight(x, sr) {
    const a = shelf(x, sr, 'high', 1681.97, 4.0, 1);
    // 38 Hz 高通(二階)
    const w = TAU * 38.13 / sr, cs = Math.cos(w), al = Math.sin(w) / (2 * 0.5003), a0 = 1 + al;
    return biq(a, (1 + cs) / 2 / a0, -(1 + cs) / a0, (1 + cs) / 2 / a0, -2 * cs / a0, (1 - al) / a0);
  }
  function loudness(s) {
    const kl = kweight(s.L, s.sr), kr = kweight(s.R, s.sr), W = Math.floor(0.4 * s.sr), hop = Math.floor(0.1 * s.sr), blocks = [];
    for (let i = 0; i + W <= s.n || (i === 0 && s.n > 0); i += hop) {
      let e = 0; const end = Math.min(s.n, i + W);
      for (let j = i; j < end; j++) e += kl[j] * kl[j] + kr[j] * kr[j];
      blocks.push(e / W); if (i + W > s.n) break;
    }
    const L = e => -0.691 + 10 * Math.log10(e + 1e-12);
    const mMax = Math.max(...blocks.map(L));
    const g1 = blocks.filter(e => L(e) > -70); const avg1 = g1.reduce((a, b) => a + b, 0) / Math.max(1, g1.length);
    const g2 = g1.filter(e => L(e) > L(avg1) - 10); const avg2 = g2.reduce((a, b) => a + b, 0) / Math.max(1, g2.length);
    return { momentaryMax: +mMax.toFixed(2), integrated: +L(avg2).toFixed(2) };
  }

  /* ---------- 輸出整理 ---------- */
  // 收尾:去掉 -72 dB 以下的尾巴,最後 fadeSec 秒平滑淡出(不會「啪」一聲斷掉)
  function trim(s, fadeSec, floorDb) {
    const thr = db(floorDb == null ? -72 : floorDb); let last = 0;
    for (let i = s.n - 1; i >= 0; i--) if (Math.abs(s.L[i]) > thr || Math.abs(s.R[i]) > thr) { last = i; break; }
    const keep = Math.min(s.n, last + Math.ceil((fadeSec || 0.03) * s.sr) + 1);
    const o = { sr: s.sr, n: keep, L: s.L.slice(0, keep), R: s.R.slice(0, keep) };
    fade(o.L, s.sr, 0, fadeSec || 0.03); fade(o.R, s.sr, 0, fadeSec || 0.03);
    return o;
  }
  // 降取樣(殘響用一半取樣率就夠,省記憶體)
  function down2(s) {
    const L = lp(s.L, s.sr, s.sr * 0.22, 0.6), R = lp(s.R, s.sr, s.sr * 0.22, 0.6), n = Math.floor(s.n / 2), o = { sr: s.sr / 2, n, L: new Float32Array(n), R: new Float32Array(n) };
    for (let i = 0; i < n; i++) { o.L[i] = L[i * 2]; o.R[i] = R[i * 2]; }
    return o;
  }

  const DSP = {
    TAU, rng, mono, stereo, sampler, add, addST, addWide, env, decay, mul, scale, mix, fade, db,
    sine, saw, square, tri, additive, fm, white, pink, brown, wander,
    svf, lp, hp, bp, shelf, biq, onepole, formant, VOWEL, sat, bassHarm,
    modal, resonate, RATIO, modesFrom, ks, bubble, scatter, poissonTimes,
    varispeed, reverse, delayMix, flange, fdn, peak, truePeak, kweight, loudness, trim, down2
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = DSP;
  else root.SfxDSP = DSP;
})(typeof self !== 'undefined' ? self : this);
