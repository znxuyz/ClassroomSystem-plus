/* ============================================
   pro/voices.js:材質與樂器(sfx-library 1.0 專業版)
   ────────────────────────────────────────────
   用 dsp.js 的零件拼出「真的東西」的聲音:
   金屬、石頭、火、冰、水、玻璃、熔鉛、黃金、星空、
   戰鼓、號角、教堂鐘、豎琴、古琴、竹笛、合唱、
   龍吟、鯤、鵬、金烏、不死鳥、獅吼、羊角、弓弦、怪物。
   每個函式回傳單聲道 Float32Array(峰值約 1),位置、左右、遠近由技能設計決定。
   V = SfxVoices.make(sr, R, Q):Q 是細節(高 1、中 0.6、省電 0.35),數量與疊層會跟著少。
============================================ */
(function (root) {
  'use strict';
  const D = (typeof SfxDSP !== 'undefined') ? SfxDSP : require('./dsp.js');
  const TAU = Math.PI * 2;
  const mt = m => 440 * Math.pow(2, (m - 69) / 12);

  function make(sr, R, Q) {
    Q = Q == null ? 1 : Q;
    const N = n => Math.max(1, Math.round(n * Q));
    const len = s => Math.max(1, Math.ceil(s * sr));
    const norm = (x, p) => { let m = 0; for (let i = 0; i < x.length; i++) m = Math.max(m, Math.abs(x[i])); if (m > 0) D.scale(x, (p || 1) / m); return x; };
    const V = { sr, R, Q, N, len, norm, mt };

    /* ═════ 撞擊與爆發 ═════ */
    // 一記打擊:起音(喀)+ 身體(往下掉的音)+ 中段(悶)+ 裂(脆)+ 超低音 + 小喇叭用的泛音
    V.impact = (o) => {
      o = o || {}; const w = o.w || 1, n = len(0.25 + 0.55 * w + (o.tail || 0));
      const y = new Float32Array(n);
      // 起音:2 毫秒寬頻 + 一點高頻模態(像真的東西碰在一起)
      const click = D.hp(D.white(R, len(0.004)), sr, 1800); D.mul(click, D.decay(sr, click.length, 0.0002, 0.004)); D.mix(y, click, 0.5 * (o.click == null ? 1 : o.click));
      // 身體:正弦從高往下掉,加飽和產生泛音
      const f0 = (o.tone || 120) / Math.sqrt(w), body = D.sine(sr, len(0.12 + 0.25 * w), t => f0 * (0.35 + 0.65 * Math.exp(-t * 28 / Math.sqrt(w))) + 30);
      D.mul(body, D.decay(sr, body.length, 0.001, 0.12 + 0.28 * w)); D.sat(body, 1.8 + w * 0.6); D.mix(y, body, 0.62);
      // 中段:低通噪音快速往下關
      const mid = D.svf(D.pink(R, len(0.08 + 0.3 * w)), sr, 'lp', t => 3400 * Math.exp(-t * 9) + 220, 0.9);
      D.mul(mid, D.decay(sr, mid.length, 0.001, 0.08 + 0.28 * w)); D.mix(y, norm(mid), 0.5 * (o.mid == null ? 1 : o.mid));
      // 敲:200~600 Hz 的一記實心「啪」(東西真的撞在一起的身體感,小喇叭也放得出來)
      if (o.knock !== 0) {
        const kn = D.svf(D.pink(R, len(0.05 + 0.08 * w)), sr, 'bp', t => (o.knockF || 420) * (1.3 - 0.5 * Math.min(1, t * 12)), 1.4);
        D.mul(kn, D.decay(sr, kn.length, 0.0008, 0.03 + 0.06 * w)); D.mix(y, norm(kn), 0.7 * (o.knock == null ? 1 : o.knock));
      }
      // 裂:材質感的碎(石、木、冰各自調 crackF)
      if (o.crack !== 0) {
        const ck = D.bp(D.white(R, len(0.05 + 0.03 * w)), sr, o.crackF || 2400, 1.2);
        D.mul(ck, D.decay(sr, ck.length, 0.0005, 0.035 + 0.02 * w)); D.mix(y, ck, 0.35 * (o.crack == null ? 1 : o.crack));
      }
      // 超低音:很重的招才有,拖久一點(地板在震)
      if (w >= 1) {
        const sub = D.sine(sr, len(0.6 * w), t => (o.sub || 48) * (1 + 0.5 * Math.exp(-t * 9)));
        D.mul(sub, D.decay(sr, sub.length, 0.004, 0.45 * w)); D.mix(y, sub, 0.55 * Math.min(1.5, w) * (o.subG == null ? 1 : o.subG));
      }
      // 碎片:命中後零星的小碎塊(石屑、火星)
      if (o.debris && Q > 0.3) {
        const k = N(o.debris);
        for (let i = 0; i < k; i++) {
          const t0 = 0.03 + Math.pow(R(), 1.6) * 0.45 * w, d = 0.015 + R() * 0.03;
          const g = D.bp(D.white(R, len(d)), sr, (o.debrisF || 2200) * (0.6 + R() * 0.9), 2);
          D.mul(g, D.decay(sr, g.length, 0.0005, d)); const off = Math.floor(t0 * sr);
          for (let j = 0; j < g.length && off + j < n; j++) y[off + j] += g[j] * (0.12 + R() * 0.12) * Math.exp(-t0 * 3);
        }
      }
      return norm(D.bassHarm(y, sr, 110, 0.35));
    };
    // 低頻衝擊波(大範圍爆開時「空氣被推開」)
    V.shockwave = (dur, o) => {
      o = o || {}; const n = len(dur), x = D.brown(R, n);
      const y = D.svf(x, sr, 'lp', t => 900 * Math.exp(-t * 5 / dur) + 60, 0.8);
      D.mul(y, D.env(sr, n, [[0, 0], [0.01, 1], [dur * 0.35, 0.35], [dur, 0]]));
      const sub = D.sine(sr, n, t => (o.f || 42) * (1 + 0.8 * Math.exp(-t * 6)));
      D.mul(sub, D.decay(sr, n, 0.006, dur * 0.8)); D.mix(y, sub, 0.7);
      return norm(D.sat(y, 1.4));
    };
    // 長的地鳴(土地、海、重物拖過)
    V.rumble = (dur, o) => {
      o = o || {}; const n = len(dur), y = D.svf(D.brown(R, n), sr, 'lp', D.wander(R, sr, n, 3, (o.lo || 80), (o.hi || 260)), 0.9);
      D.mul(y, D.env(sr, n, o.env || [[0, 0], [dur * 0.2, 1], [dur * 0.7, 0.7], [dur, 0]]));
      return norm(y);
    };

    /* ═════ 風、揮舞 ═════ */
    // 揮過的風聲:帶通掃頻 + 都卜勒(靠近變高、離開變低)
    V.whoosh = (dur, o) => {
      o = o || {}; const n = len(dur), f0 = o.f0 || 400, f1 = o.f1 || 2400, pk = o.peak == null ? 0.55 : o.peak;
      const src = o.noise === 'white' ? D.white(R, n) : D.pink(R, n);
      const fc = t => { const u = t / dur; const b = u < pk ? u / pk : 1 - (u - pk) / (1 - pk); return f0 + (f1 - f0) * Math.pow(Math.max(0, b), 1.2); };
      const y = D.svf(src, sr, 'bp', fc, o.q || 1.6);
      const y2 = D.svf(src, sr, 'lp', t => fc(t) * 0.6, 0.7); D.mix(y, y2, o.body == null ? 0.5 : o.body);
      D.mul(y, D.env(sr, n, [[0, 0], [dur * pk, 1], [dur, 0]]));
      return norm(y);
    };
    // 巨劍揮落:低沉的風壓 + 刀刃劃破空氣的細哨音 + 亂流
    V.swordSwing = (dur, o) => {
      o = o || {}; const n = len(dur), size = o.size || 1;
      const y = V.whoosh(dur, { f0: 180 / size, f1: 1400 / size, peak: 0.6, q: 1.1, body: 0.8 });
      // 刀刃哨音:很窄的帶通噪音(不是正弦),音高跟著速度
      const edge = D.svf(D.white(R, n), sr, 'bp', t => { const u = t / dur; return (2200 + 2600 * Math.sin(Math.PI * Math.min(1, u * 1.2))) / Math.sqrt(size); }, 18);
      D.mul(edge, D.env(sr, n, [[0, 0], [dur * 0.55, 1], [dur * 0.75, 0.4], [dur, 0]])); D.mix(y, norm(edge), 0.22);
      // 亂流:風聲裡忽強忽弱
      const am = D.wander(R, sr, n, 40, 0.65, 1); D.mul(y, am);
      return norm(y);
    };
    V.wind = (dur, o) => {
      o = o || {}; const n = len(dur), y = new Float32Array(n);
      for (let k = 0; k < N(3); k++) {
        const f = D.wander(R, sr, n, 0.8 + k * 0.4, (o.lo || 300) * (1 + k * 0.5), (o.hi || 1400) * (1 + k * 0.4));
        D.mix(y, D.svf(D.pink(R, n), sr, 'bp', f, 3 + k), 1 / (k + 1));
      }
      D.mul(y, D.env(sr, n, [[0, 0], [dur * 0.3, 1], [dur * 0.7, 0.8], [dur, 0]]));
      return norm(y);
    };

    /* ═════ 金屬 ═════ */
    // 金屬條、刀身的鳴響(模態)
    V.metal = (f, t60, o) => {
      o = o || {}; const ratios = o.ratios || D.RATIO.bar, n = len(t60 * 1.1 + 0.02);
      const m = D.modesFrom(R, f, ratios, t60, { spread: 0.03, tilt: o.tilt || 0.7, roll: 0.5 });
      // 成對的模態差一點點 → 拍頻(真的金屬的「嗡嗡」閃動)
      const pairs = m.map(x => Object.assign({}, x, { f: x.f * 1.0021, a: x.a * 0.5, ph: R() * TAU }));
      const y = D.modal(sr, n, m.concat(Q > 0.5 ? pairs : []), { attack: 0.0004 });
      const hit = D.hp(D.white(R, len(0.006)), sr, 3000); D.mul(hit, D.decay(sr, hit.length, 0.0002, 0.006)); D.mix(y, hit, 0.3);
      return norm(D.lp(y, sr, o.lp || 9000, 0.6));
    };
    // 刀劍出鞘 / 飛劍劃過時的金屬細鳴(滑動的激發穿過金屬共振)
    V.metalScrape = (dur, f, o) => {
      o = o || {}; const n = len(dur), m = D.modesFrom(R, f || 1800, D.RATIO.bar, 0.6, { spread: 0.05 });
      const exc = D.svf(D.white(R, n), sr, 'hp', 1500, 0.7); D.mul(exc, D.env(sr, n, [[0, 0], [0.01, 1], [dur * 0.6, 0.6], [dur, 0]]));
      D.mul(exc, D.wander(R, sr, n, 60, 0.3, 1));
      return norm(D.resonate(exc, sr, m, 120));
    };
    // 鐘:教堂大鐘、聖鐘(鐘的泛音比例,很長的尾巴,嗡音慢慢起來)
    V.bell = (f0, t60, o) => {
      o = o || {}; const n = len(t60 * 1.05 + 0.05);
      const amps = o.amps || [0.6, 1, 0.55, 0.35, 0.65, 0.25, 0.2, 0.18, 0.12, 0.08, 0.05];
      const ratios = (o.ratios || D.RATIO.bell).slice(0, N(11));
      const m = D.modesFrom(R, f0, ratios, t60, { spread: 0.006, tilt: o.tilt || 0.78, amps });
      if (Q > 0.5) m.forEach(x => { m.push({ f: x.f * (1 + 0.0016 + R() * 0.001), t60: x.t60 * 0.9, a: x.a * 0.45, ph: R() * TAU }); });
      const y = D.modal(sr, n, m, { attack: 0.0006 });
      // 敲擊:木槌碰到青銅的一下
      const strike = D.bp(D.white(R, len(0.02)), sr, f0 * 5, 1.5); D.mul(strike, D.decay(sr, strike.length, 0.0003, 0.02)); D.mix(y, strike, o.strike == null ? 0.25 : o.strike);
      return norm(D.lp(y, sr, o.lp || 7500, 0.6));
    };
    // 鑼、大鈸:很多不整齊的模態,高頻慢慢「開花」
    V.gong = (f0, t60, o) => {
      o = o || {}; const n = len(t60 * 1.05), k = N(22), m = [];
      for (let i = 0; i < k; i++) m.push({ f: f0 * (1 + i * 0.73 + R() * 0.4 * i), t60: t60 * (0.35 + 0.65 * Math.exp(-i / 9)), a: 1 / Math.sqrt(i + 1), ph: R() * TAU, bloom: i > 3 ? 0.15 + i * 0.02 : 0 });
      const y = D.modal(sr, n, m, { attack: 0.002 });
      return norm(D.lp(y, sr, o.lp || 6000, 0.6));
    };
    // 齒輪:咔、咔(金屬小撞擊 + 一點共鳴),rate 每秒幾下
    V.gears = (dur, rate, o) => {
      o = o || {}; const n = len(dur), y = new Float32Array(n), ts = D.poissonTimes(R, dur, t => rate * (0.6 + 0.8 * (o.accel ? t / dur : 0.5)));
      for (const t of ts) {
        const m = V.metal((o.f || 900) * (0.85 + R() * 0.3), 0.08 + R() * 0.06, { ratios: D.RATIO.plate.slice(0, 5) });
        const off = Math.floor(t * sr); for (let j = 0; j < m.length && off + j < n; j++) y[off + j] += m[j] * (0.4 + R() * 0.4);
      }
      // 大齒輪轉動的低沉摩擦
      const grind = D.svf(D.brown(R, n), sr, 'bp', o.grindF || 140, 3); D.mul(grind, D.wander(R, sr, n, rate, 0.4, 1)); D.mix(y, norm(grind), 0.35);
      D.mul(y, D.env(sr, n, [[0, 0], [0.05, 1], [dur * 0.8, 1], [dur, 0]]));
      return norm(y);
    };

    /* ═════ 石頭與符文 ═════ */
    V.stone = (f, t60, o) => {
      o = o || {}; const n = len(t60 + 0.05), m = D.modesFrom(R, f, D.RATIO.stone, t60, { spread: 0.08, tilt: 0.6, roll: 0.9 });
      const y = D.modal(sr, n, m, { attack: 0.0008 });
      const grit = D.bp(D.white(R, len(0.04)), sr, f * 3, 0.9); D.mul(grit, D.decay(sr, grit.length, 0.0005, 0.04)); D.mix(y, grit, 0.6);
      return norm(y);
    };
    // 符石發光的共鳴:兩個很接近的音互相拍(像石頭裡有東西在嗡),慢慢亮起來
    V.runeHum = (f, dur, o) => {
      o = o || {}; const n = len(dur), y = new Float32Array(n);
      [[1, 1], [1.006, 0.8], [2.01, 0.25], [3.02, 0.12], [0.5, 0.4]].forEach(([r, a]) => D.mix(y, D.sine(sr, n, f * r, R()), a));
      D.mix(y, D.svf(D.pink(R, n), sr, 'bp', f * 2, 6), 0.4);
      D.mul(y, D.env(sr, n, o.env || [[0, 0], [dur * 0.7, 1], [dur, 0]]));
      return norm(D.sat(y, 1.3));
    };

    /* ═════ 火 ═════ */
    // 火焰的呼嘯:棕噪音穿過會亂動的低通,強弱忽閃
    V.fireRoar = (dur, o) => {
      o = o || {}; const n = len(dur), I = o.intensity || 1;
      const y = D.svf(D.brown(R, n), sr, 'lp', D.wander(R, sr, n, 6, 300 * I, 1100 * I), 0.8);
      // 火舌翻捲的中頻(400~1300 Hz 的亂流),火的「呼呼」大多在這裡,小喇叭也放得出來
      const body = D.svf(D.pink(R, n), sr, 'bp', D.wander(R, sr, n, 5, 420, 1300), 0.7); D.mul(body, D.wander(R, sr, n, 14, 0.35, 1));
      D.mix(y, norm(body), 0.32 * I);
      const hiss = D.svf(D.pink(R, n), sr, 'bp', D.wander(R, sr, n, 4, 1800, 4200), 0.9); D.mul(hiss, D.wander(R, sr, n, 12, 0.2, 1));
      D.mix(y, norm(hiss), 0.2 * I);
      D.mul(y, D.wander(R, sr, n, 9, 0.55, 1));
      D.mul(y, D.env(sr, n, o.env || [[0, 0], [Math.min(0.15, dur * 0.2), 1], [dur * 0.75, 0.8], [dur, 0]]));
      return norm(y);
    };
    // 劈啪聲:不規則的小爆裂(木頭裡的水氣、燒裂的石)
    V.crackle = (dur, rate, o) => {
      o = o || {}; const n = len(dur), y = new Float32Array(n), ts = D.poissonTimes(R, dur, t => rate * Q * (o.shape ? o.shape(t / dur) : 1));
      for (const t of ts) {
        const d = 0.002 + Math.pow(R(), 3) * 0.02, f = (o.f || 1800) * (0.5 + R() * 1.3);
        const c = D.bp(D.white(R, len(d)), sr, f, 1.4); D.mul(c, D.decay(sr, c.length, 0.0001, d));
        const off = Math.floor(t * sr), g = Math.pow(R(), 2.2) * (R() < 0.08 ? 2.2 : 1);
        for (let j = 0; j < c.length && off + j < n; j++) y[off + j] += c[j] * g;
      }
      return norm(D.lp(y, sr, 9000, 0.6));
    };
    // 點燃的「呼」:火一下子燒起來(中低頻噪音快速開)
    V.ignite = (dur, o) => {
      o = o || {}; const n = len(dur);
      const y = D.svf(D.pink(R, n), sr, 'lp', t => 300 + 3500 * Math.min(1, t / (dur * 0.25)) * Math.exp(-t * 3 / dur), 1.1);
      D.mul(y, D.env(sr, n, [[0, 0], [dur * 0.12, 1], [dur * 0.45, 0.6], [dur, 0]]));
      const thump = D.sine(sr, len(0.25), t => 90 * Math.exp(-t * 6) + 45); D.mul(thump, D.decay(sr, thump.length, 0.005, 0.22)); D.mix(y, thump, 0.5);
      return norm(D.sat(y, 1.3));
    };
    // 火焰爆炸:衝擊 + 火球膨脹 + 碎火星
    V.fireBlast = (w, o) => {
      o = o || {}; const dur = 0.6 + 0.8 * w, n = len(dur + 0.3), y = new Float32Array(n);
      D.mix(y, V.impact({ w, tone: 110, crackF: 1800, debris: 10 * w, debrisF: 3000, subG: o.subG == null ? 0.6 : o.subG }), 0.9);   // 常常跟主衝擊疊在一起,超低音少一點免得糊成一團
      const ball = V.fireRoar(dur, { intensity: 1.2, env: [[0, 0], [0.04, 1], [dur * 0.4, 0.5], [dur, 0]] }); D.mix(y, ball, 0.55);
      D.mix(y, V.crackle(dur, 70, { shape: u => Math.exp(-u * 3) }), 0.25);
      return norm(y);
    };

    /* ═════ 冰 ═════ */
    // 冰晶:高頻模態、衰減快、泛音不整齊
    V.iceCrystal = (f, o) => {
      o = o || {}; const t60 = o.t60 || 0.35, m = [];
      for (let i = 0; i < N(7); i++) m.push({ f: f * (1 + i * (1.37 + R() * 0.5)), t60: t60 * Math.pow(0.75, i), a: 1 / (i + 1), ph: R() * TAU });
      const y = D.modal(sr, len(t60 + 0.02), m, { attack: 0.0003 });
      return norm(D.lp(y, sr, 9500, 0.6));
    };
    // 冰裂:尖銳的裂縫往外跑(一連串越來越密的小破裂,帶一點低的「咔」)
    V.iceCrack = (dur, o) => {
      o = o || {}; const n = len(dur), y = new Float32Array(n), ts = D.poissonTimes(R, dur, t => 160 * Math.exp(-t * 4 / dur) + 20);
      for (const t of ts) {
        const d = 0.003 + R() * 0.012, c = D.hp(D.white(R, len(d)), sr, 2500 + R() * 2500); D.mul(c, D.decay(sr, c.length, 0.0001, d));
        const off = Math.floor(t * sr); for (let j = 0; j < c.length && off + j < n; j++) y[off + j] += c[j] * (0.3 + R() * 0.7) * Math.exp(-t * 2);
      }
      const body = V.stone(380, 0.15); D.mix(y, body, 0.6);
      return norm(D.lp(y, sr, 9000, 0.6));
    };
    // 冰雹:很多冰塊砸在地上(每顆:冰晶 + 小衝擊),密度先密後疏
    V.hail = (dur, count, o) => {
      o = o || {}; const n = len(dur + 0.4), y = new Float32Array(n), k = N(count);
      for (let i = 0; i < k; i++) {
        const t = Math.pow(R(), o.front || 1.6) * dur, size = 0.3 + Math.pow(R(), 2) * 0.9;
        const c = V.iceCrystal(2200 + R() * 3000, { t60: 0.08 + 0.15 * size });
        const th = D.lp(D.white(R, len(0.04)), sr, 900, 0.7); D.mul(th, D.decay(sr, th.length, 0.0005, 0.035));
        const off = Math.floor(t * sr), g = (0.25 + 0.6 * size) * (0.5 + 0.5 * R());
        for (let j = 0; j < c.length && off + j < n; j++) y[off + j] += c[j] * g * 0.5;
        for (let j = 0; j < th.length && off + j < n; j++) y[off + j] += th[j] * g;
      }
      return norm(y);
    };
    // 結凍的「吱」:物體受冷收縮(黏滑摩擦:越來越快的喀喀)
    V.creak = (dur, o) => {
      o = o || {}; const n = len(dur), y = new Float32Array(n); let t = 0;
      while (t < dur) {
        const rate = (o.r0 || 40) + ((o.r1 || 180) - (o.r0 || 40)) * (t / dur);
        const c = D.bp(D.white(R, len(0.004)), sr, (o.f || 900) * (0.9 + R() * 0.2), 4); D.mul(c, D.decay(sr, c.length, 0.0002, 0.004));
        const off = Math.floor(t * sr); for (let j = 0; j < c.length && off + j < n; j++) y[off + j] += c[j];
        t += (1 / rate) * (0.7 + R() * 0.6);
      }
      D.mul(y, D.env(sr, n, [[0, 0], [dur * 0.2, 1], [dur * 0.8, 1], [dur, 0]]));
      return norm(D.resonate(y, sr, D.modesFrom(R, o.f || 900, D.RATIO.plate.slice(0, 4), 0.05), 30));
    };

    /* ═════ 水與液體 ═════ */
    V.bubbles = (dur, rate, o) => {
      o = o || {}; const n = len(dur + 0.1), y = new Float32Array(n), ts = D.poissonTimes(R, dur, t => rate * Q * (o.shape ? o.shape(t / dur) : 1));
      const lo = o.lo || 400, hi = o.hi || 1600;
      for (const t of ts) {
        const f = lo * Math.pow(hi / lo, Math.pow(R(), o.skew || 1.5)), d = Math.min(0.12, 3 / f * (6 + R() * 10)) * (o.long || 1);
        const b = D.bubble(sr, f, d, { rise: o.rise == null ? 1.8 : o.rise }), off = Math.floor(t * sr), g = 0.3 + R() * 0.7;
        for (let j = 0; j < b.length && off + j < n; j++) y[off + j] += b[j] * g;
      }
      return norm(y);
    };
    V.splash = (size, o) => {
      o = o || {}; const dur = 0.25 + 0.5 * size, n = len(dur + 0.2), y = new Float32Array(n);
      const body = D.svf(D.pink(R, n), sr, 'bp', t => 1800 * Math.exp(-t * 5) + 500, 0.8); D.mul(body, D.decay(sr, n, 0.003, dur)); D.mix(y, body, 1);
      D.mix(y, V.bubbles(dur, 90 * size, { lo: 500 / Math.sqrt(size), hi: 2400, shape: u => Math.exp(-u * 3) }), 0.5);
      const low = D.sine(sr, len(0.2), t => 110 * Math.exp(-t * 8) + 50); D.mul(low, D.decay(sr, low.length, 0.003, 0.18)); D.mix(y, low, 0.4 * size);
      return norm(y);
    };
    // 大浪:往上捲的低頻 + 碎浪的嘶 + 泡沫
    V.wave = (dur, o) => {
      o = o || {}; const n = len(dur), size = o.size || 1, crest = o.crest || 0.45;
      const swell = D.svf(D.brown(R, n), sr, 'lp', t => { const u = t / dur; return 120 + 900 * size * Math.pow(Math.sin(Math.PI * Math.min(1, u / (crest * 2))), 2); }, 0.9);
      const y = norm(swell);
      const foam = D.svf(D.pink(R, n), sr, 'bp', D.wander(R, sr, n, 5, 1500, 4000), 0.7); D.mul(foam, D.env(sr, n, [[0, 0], [dur * crest, 0.2], [dur * (crest + 0.1), 1], [dur, 0]])); D.mix(y, norm(foam), 0.45);
      D.mix(y, V.bubbles(dur * 0.8, 120, { lo: 300, hi: 1800, shape: u => u > crest ? 1 : 0.1 }), 0.25);
      D.mul(y, D.env(sr, n, [[0, 0], [dur * crest, 1], [dur * (crest + 0.15), 0.9], [dur, 0]]));
      return norm(D.sat(y, 1.2));
    };
    // 熔鉛:很黏、很重的液體(低的氣泡、慢、加一點金屬的悶響)
    V.molten = (dur, o) => {
      o = o || {}; const n = len(dur), y = new Float32Array(n);
      D.mix(y, V.bubbles(dur, 14, { lo: 70, hi: 260, long: 2.6, rise: 0.6, skew: 1 }), 1);
      const pour = D.svf(D.brown(R, n), sr, 'bp', D.wander(R, sr, n, 3, 180, 420), 2); D.mix(y, norm(pour), 0.6);
      const sizzle = D.svf(D.white(R, n), sr, 'bp', 3500, 0.8); D.mul(sizzle, D.wander(R, sr, n, 20, 0, 1)); D.mix(y, norm(sizzle), 0.06);
      D.mul(y, D.env(sr, n, o.env || [[0, 0], [0.15, 1], [dur * 0.7, 0.8], [dur, 0]]));
      return norm(D.lp(y, sr, 5000, 0.6));
    };
    // 化學反應的嘶嘶冒泡(很密的小泡 + 嘶聲)
    V.fizz = (dur, o) => {
      o = o || {}; const n = len(dur), y = V.bubbles(dur, 260, { lo: 1500, hi: 6000, long: 0.4, shape: o.shape });
      const h = D.svf(D.white(R, n), sr, 'bp', 6500, 1.5); D.mul(h, D.env(sr, n, [[0, 0], [0.05, 1], [dur, 0]])); D.mix(y, norm(h), 0.25);
      return norm(D.lp(y, sr, 9000, 0.6));
    };

    /* ═════ 玻璃、晶體、黃金 ═════ */
    V.glass = (f, t60, o) => {
      o = o || {}; const m = D.modesFrom(R, f, D.RATIO.glass, t60, { spread: 0.02, tilt: 0.75, roll: 0.8 });
      const y = D.modal(sr, len(t60 + 0.02), m.concat(Q > 0.5 ? m.map(x => Object.assign({}, x, { f: x.f * 1.0013, a: x.a * 0.4 })) : []), { attack: 0.0003 });
      return norm(D.lp(y, sr, 10000, 0.6));
    };
    // 晶體長出來:一串越來越高、越來越亮的叮,最後一顆最長
    V.crystalGrow = (dur, o) => {
      o = o || {}; const n = len(dur + 0.6), y = new Float32Array(n), k = N(o.n || 12), base = o.f || 900;
      for (let i = 0; i < k; i++) {
        const u = i / Math.max(1, k - 1), t = dur * Math.pow(u, 0.8), f = base * Math.pow(2, u * (o.oct || 1.6)) * (1 + (R() - 0.5) * 0.04);
        const g = V.glass(f, 0.2 + 0.4 * u), off = Math.floor(t * sr);
        for (let j = 0; j < g.length && off + j < n; j++) y[off + j] += g[j] * (0.25 + 0.45 * u);
      }
      return norm(D.lp(y, sr, o.lp || 5000, 0.6));
    };
    // 金幣:硬幣模態(高、短)、一枚一枚落地彈跳
    V.coins = (dur, count, o) => {
      o = o || {}; const n = len(dur + 0.5), y = new Float32Array(n), k = N(count);
      for (let i = 0; i < k; i++) {
        const t = Math.pow(R(), o.front || 1.3) * dur, f = (o.f || 2600) * (0.8 + R() * 0.5);
        const bounces = 1 + Math.floor(R() * 3);
        for (let b = 0; b < bounces; b++) {
          const c = D.modal(sr, len(0.25), D.modesFrom(R, f, D.RATIO.coin, 0.18 * Math.pow(0.6, b), { spread: 0.02 }), { attack: 0.0002 });
          const tt = t + b * (0.07 * Math.pow(0.65, b)), off = Math.floor(tt * sr), g = (0.4 + R() * 0.5) * Math.pow(0.5, b);
          for (let j = 0; j < c.length && off + j < n; j++) y[off + j] += c[j] * g;
        }
      }
      return norm(D.lp(y, sr, o.lp || 9000, 0.6));
    };
    // 點化成金的光輝:慢慢升起的明亮和聲 + 金粉閃爍(不是電子嗶,是很多小鈴和合唱)
    V.goldShimmer = (dur, o) => {
      o = o || {}; const n = len(dur), y = new Float32Array(n), root = o.root || 72;
      [0, 4, 7, 11, 14].forEach((s, k) => {
        const f = mt(root + s), v = D.saw(sr, n, t => f * (1 + 0.004 * Math.sin(TAU * (4.5 + k * 0.3) * t + k)));
        const s2 = D.svf(v, sr, 'lp', t => 900 + 4000 * Math.min(1, t / (dur * 0.6)), 0.7); D.mix(y, s2, 0.25 / (1 + k * 0.3));
      });
      D.mul(y, D.env(sr, n, [[0, 0], [dur * 0.5, 1], [dur * 0.8, 0.8], [dur, 0]]));
      const sp = V.sparkle(dur, 40, { lo: 3000, hi: 8000 }); D.mix(y, sp, 0.35);
      return norm(y);
    };
    // 閃爍:很多很小、很短的鈴(星光、金粉、魔法粒子)
    V.sparkle = (dur, rate, o) => {
      o = o || {}; const n = len(dur + 0.3), y = new Float32Array(n), ts = D.poissonTimes(R, dur, t => rate * Q * (o.shape ? o.shape(t / dur) : 1));
      const lo = o.lo || 2500, hi = o.hi || 7000;
      for (const t of ts) {
        const f = lo * Math.pow(hi / lo, R()), m = [{ f, t60: 0.08 + R() * 0.15, a: 1, ph: R() * TAU }, { f: f * 2.76, t60: 0.05, a: 0.3, ph: R() * TAU }];
        const s = D.modal(sr, len(0.25), m, { attack: 0.0005 }), off = Math.floor(t * sr), g = 0.2 + R() * 0.8;
        for (let j = 0; j < s.length && off + j < n; j++) y[off + j] += s[j] * g;
      }
      return norm(y);
    };

    /* ═════ 星空與宇宙 ═════ */
    // 深空的嗡:幾個很低的鋸齒互相拍,經過慢慢掃動的低通(不是單一的電子音)
    V.cosmicDrone = (f, dur, o) => {
      o = o || {}; const n = len(dur), y = new Float32Array(n);
      [1, 1.0045, 0.9962, 1.5, 2.003].slice(0, N(5)).forEach((r, k) => D.mix(y, D.saw(sr, n, f * r, R()), k < 3 ? 0.5 : 0.25));
      const out = D.svf(y, sr, 'lp', D.wander(R, sr, n, 0.6, f * 3, f * (o.open || 10)), 2.5);
      D.mix(out, D.sine(sr, n, f * 0.5, R()), 0.35);
      D.mul(out, D.env(sr, n, o.env || [[0, 0], [dur * 0.3, 1], [dur * 0.75, 0.9], [dur, 0]]));
      return norm(out);
    };
    // 行星的共鳴:一顆星球一個和弦音,慢慢的顫音、左右軌道(用加法合成,有些微不整齊的泛音)
    V.planet = (f, dur, o) => {
      o = o || {}; const n = len(dur);
      const y = D.additive(sr, n, t => f * (1 + 0.003 * Math.sin(TAU * 0.9 * t)), [[1, 1, dur * 1.2], [2.001, 0.35, dur * 0.7], [3.003, 0.18, dur * 0.5], [4.98, 0.08, dur * 0.3]], R);
      D.mul(y, D.env(sr, n, o.env || [[0, 0], [0.03, 1], [dur, 0]]));
      return norm(y);
    };
    // 引力、空間扭曲:很低的東西往下沉,中間的頻率被一個掃動的梳狀濾波「拉彎」
    V.gravityWarp = (dur, o) => {
      o = o || {}; const n = len(dur), src = new Float32Array(n);
      D.mix(src, D.svf(D.pink(R, n), sr, 'bp', t => 1100 * Math.exp(-t * 2 / dur) + 180, 1.2), 1);
      D.mix(src, D.saw(sr, n, t => (o.f || 110) * Math.exp(-t * 0.9 / dur)), 0.25);
      const y = D.flange(src, sr, 0.4, 9, o.rate || 0.6, 0.75, 0.6);
      D.mul(y, D.env(sr, n, o.env || [[0, 0], [dur * 0.25, 1], [dur, 0]]));
      return norm(D.lp(y, sr, 4500, 0.6));
    };
    // 光束的嗡鳴:光束本身是「能量」,用調變過的噪音 + 很低的和弦,不用尖的正弦
    V.beamHum = (dur, f, o) => {
      o = o || {}; const n = len(dur), y = new Float32Array(n);
      [1, 1.5, 2, 3].forEach((r, k) => { const v = D.saw(sr, n, t => f * r * (1 + 0.006 * Math.sin(TAU * 5.5 * t + k))); D.mix(y, v, 0.3 / (k + 1)); });
      const body = D.svf(y, sr, 'lp', D.wander(R, sr, n, 3, f * 5, f * 12), 1.4);
      const crackle = D.svf(D.white(R, n), sr, 'bp', D.wander(R, sr, n, 8, 2500, 5000), 3); D.mul(crackle, D.wander(R, sr, n, 25, 0, 1));
      D.mix(body, norm(crackle), 0.18);
      // 能量流:射線裡一直往前衝的「流」(600~1600 Hz 慢慢掃的氣流 + 一點脈動),讓射線有前進的感覺,不只是低頻嗡嗡
      if (o.stream !== 0) {
        const st = D.svf(D.pink(R, n), sr, 'bp', D.wander(R, sr, n, 2, 600, 1600), 2.2);
        const pulse = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i / sr; pulse[i] = 0.6 + 0.4 * Math.sin(TAU * (9 + 3 * Math.sin(TAU * 0.4 * t)) * t); }
        D.mul(st, pulse); D.mix(body, norm(D.flange(st, sr, 0.5, 4, 0.35, 0.5, 0.5)), o.stream || 0.3);
      }
      D.mul(body, D.wander(R, sr, n, 11, 0.8, 1));
      D.mul(body, D.env(sr, n, o.env || [[0, 0], [0.06, 1], [dur - 0.2, 0.95], [dur, 0]]));
      return norm(body);
    };

    /* ═════ 打擊樂 ═════ */
    // 戰鼓:圓膜模態 + 鼓皮的拍 + 鼓身的低(很大的鼓 → 音高很低、拖很久)
    V.drum = (f0, o) => {
      o = o || {}; const size = o.size || 1, t60 = (o.t60 || 0.7) * size, n = len(t60 + 0.1);
      const m = D.modesFrom(R, f0, D.RATIO.membrane, t60, { spread: 0.03, tilt: 0.55, roll: 0.9 });
      const tone = D.modal(sr, n, m, { attack: 0.001 });
      // 打下去那一瞬間音高高一點(鼓皮被撐緊)
      const bend = D.sine(sr, len(0.25 * size), t => f0 * (1 + 0.6 * Math.exp(-t * 30))); D.mul(bend, D.decay(sr, bend.length, 0.001, 0.25 * size)); D.mix(tone, bend, 0.7);
      const slap = D.svf(D.white(R, len(0.05)), sr, 'bp', o.slap || 1200, 0.9); D.mul(slap, D.decay(sr, slap.length, 0.0005, 0.04)); D.mix(tone, slap, 0.35);
      return norm(D.sat(tone, 1.4));
    };
    // 戰鼓滾奏(越打越快、越來越大聲)
    V.drumRoll = (dur, o) => {
      o = o || {}; const n = len(dur + 0.8), y = new Float32Array(n); let t = 0, k = 0;
      while (t < dur) {
        const u = t / dur, g = 0.35 + 0.65 * Math.pow(u, 1.3), d = V.drum((o.f || 62) * (1 + (k % 2) * 0.06), { size: 0.8, t60: 0.5 });
        const off = Math.floor(t * sr); for (let j = 0; j < d.length && off + j < n; j++) y[off + j] += d[j] * g * (k % 2 ? 0.8 : 1);
        t += (o.gap0 || 0.16) * (1 - 0.75 * u) + 0.02; k++;
      }
      return norm(y);
    };

    /* ═════ 管樂與人聲 ═════ */
    // 北歐號角:鋸齒經過號管的共振峰,先往上「滑」進音,寬寬的顫音,幾支一起吹(合奏)
    V.horn = (f, dur, o) => {
      o = o || {}; const n = len(dur), y = new Float32Array(n), voices = N(o.voices || 3);
      for (let v = 0; v < voices; v++) {
        const det = 1 + (v - (voices - 1) / 2) * 0.006, vibR = 4.6 + R() * 1.2, ph = R() * TAU;
        const fn = t => f * det * (1 - (o.scoop == null ? 0.06 : o.scoop) * Math.exp(-t * 7)) * (1 + 0.006 * Math.min(1, t / 0.6) * Math.sin(TAU * vibR * t + ph));
        D.mix(y, D.saw(sr, n, fn, R()), 1 / voices);
      }
      const bright = D.svf(y, sr, 'lp', t => (o.lpLo || 500) + (o.lpHi || 2200) * Math.min(1, t / (dur * 0.35)), 0.9);
      const voiced = D.formant(bright, sr, o.vowel || [[420, 110, 1], [880, 140, 0.6], [1700, 200, 0.22], [2600, 300, 0.08]]);
      D.mix(voiced, bright, 0.25);
      const breath = D.svf(D.pink(R, n), sr, 'bp', f * 3, 2); D.mix(voiced, norm(breath), 0.05);
      D.mul(voiced, D.env(sr, n, o.env || [[0, 0], [dur * 0.25, 0.85], [dur * 0.6, 1], [dur, 0]]));
      return norm(D.sat(voiced, 1.2));
    };
    // 合唱:幾個人的「啊/喔」(共振峰合成),可以很暗(月蝕)或很亮(神聖)
    V.choir = (notes, dur, o) => {
      o = o || {}; const n = len(dur), y = new Float32Array(n), F = D.VOWEL[o.vowel || 'ah'];
      for (const m of notes) {
        for (let v = 0; v < N(o.voices || 3); v++) {
          const f = mt(m) * (1 + (R() - 0.5) * 0.022), vib = 4.6 + R() * 1.4, ph = R() * TAU;
          const src = D.saw(sr, n, t => f * (1 + 0.007 * Math.min(1, t / 0.5) * Math.sin(TAU * vib * t + ph)), R());
          D.mix(y, src, 1 / notes.length);
        }
      }
      const out = D.formant(y, sr, F, o.shift || 1);
      D.mix(out, D.svf(D.pink(R, n), sr, 'bp', 2800, 1.5), 0.02);
      D.mix(out, D.formant(D.pink(R, n), sr, F, o.shift || 1), 0.05);   // 氣息:真的人聲不會是乾淨的音
      D.mul(out, D.env(sr, n, o.env || [[0, 0], [dur * 0.35, 1], [dur * 0.7, 0.85], [dur, 0]]));
      return norm(D.lp(out, sr, o.lp || 6000, 0.6));
    };
    // 豎琴:明亮的撥弦,琴身一點點共鳴
    V.harp = (m, o) => {
      o = o || {}; const f = mt(m), dur = o.dur || 2.2, n = len(dur);
      const y = D.ks(sr, n, f, { R, t60: o.t60 || 2.4, bright: o.bright || 0.5, pos: 0.13, pick: 0.35 });
      D.mul(y, D.env(sr, n, [[0, 1], [dur * 0.9, 0.7], [dur, 0]], 'lin'));
      // 1.1:琴身(木頭共鳴)+ 高頻收一點,撥弦是溫暖的,不是刺的
      const body = D.formant(y, sr, [[250, 120, 0.6], [700, 250, 0.5], [1800, 600, 0.25]]); D.mix(body, y, 0.7);
      return norm(D.lp(body, sr, Math.min(4200, f * 6), 0.6));
    };
    V.harpGliss = (notes, dur, o) => {
      o = o || {}; const n = len(dur + 2.5), y = new Float32Array(n);
      notes.forEach((m, i) => { const h = V.harp(m, { dur: 2.2, t60: 2 }), off = Math.floor((i / Math.max(1, notes.length - 1)) * dur * sr); for (let j = 0; j < h.length && off + j < n; j++) y[off + j] += h[j] * (0.6 + 0.4 * i / notes.length); });
      return norm(y);
    };
    // 古琴:低沉、溫潤的撥弦,左手按弦滑音(吟猱),有木頭琴身的共振和手指摩擦聲
    V.guqin = (m, dur, o) => {
      o = o || {}; const f = mt(m), n = len(dur), slide = o.slide || 0, vib = o.vib == null ? 0.004 : o.vib;
      const fn = t => f * Math.pow(2, slide * Math.min(1, Math.max(0, (t - (o.slideAt || 0.25)) / (o.slideDur || 0.35))) / 12) * (1 + vib * Math.sin(TAU * 5 * t) * Math.min(1, t / 0.4));
      const s = D.ks(sr, n, fn, { R, t60: o.t60 || 3, bright: 0.35, pos: o.harm ? 0.5 : 0.2, pick: 0.6 });
      // 琴身:木頭的幾個共振峰
      const body = D.formant(s, sr, [[190, 60, 0.8], [420, 90, 0.6], [1050, 200, 0.25], [2400, 400, 0.08]]);
      D.mix(body, s, 0.5);
      // 手指按弦滑動的摩擦
      if (slide) { const fr = D.svf(D.white(R, n), sr, 'bp', 1800, 2.5); D.mul(fr, D.env(sr, n, [[0, 0], [(o.slideAt || 0.25), 0], [(o.slideAt || 0.25) + 0.05, 1], [(o.slideAt || 0.25) + (o.slideDur || 0.35), 0]])); D.mix(body, norm(fr), 0.03); }
      return norm(D.lp(body, sr, 6000, 0.6));
    };
    // 竹笛:氣聲 + 基音和二三倍泛音 + 笛膜的沙沙亮音 + 吐音、倚音
    V.dizi = (seq, o) => {
      o = o || {}; // seq = [[midi, 起點, 長度], ...]
      const total = seq.reduce((a, s) => Math.max(a, s[1] + s[2]), 0) + 0.3, n = len(total), y = new Float32Array(n);
      for (const [m, t0, d] of seq) {
        const f = mt(m), k = len(d + 0.25), vib = 5.5 + R(), ph = R() * TAU;
        const fn = t => f * (1 - 0.03 * Math.exp(-t * 30)) * (1 + 0.009 * Math.min(1, Math.max(0, t - 0.15) / 0.3) * Math.sin(TAU * vib * t + ph));
        const tone = D.additive(sr, k, fn, [[1, 1], [2, 0.42], [3, 0.16], [4, 0.06], [5, 0.03]], R);
        const breath = D.svf(D.pink(R, k), sr, 'bp', fn, 9); D.mix(tone, norm(breath), 0.25);
        const membrane = D.svf(D.white(R, k), sr, 'bp', 3200, 2); D.mul(membrane, D.wander(R, sr, k, 30, 0, 1)); D.mix(tone, norm(membrane), 0.035);
        const chiff = D.bp(D.white(R, len(0.04)), sr, f * 4, 1.5); D.mul(chiff, D.decay(sr, chiff.length, 0.002, 0.035));
        D.mul(tone, D.env(sr, k, [[0, 0], [0.05, 1], [d * 0.8, 0.85], [d + 0.2, 0]]));
        const off = Math.floor(t0 * sr);
        for (let j = 0; j < k && off + j < n; j++) y[off + j] += tone[j] * 0.8 + (j < chiff.length ? chiff[j] * 0.3 : 0);
      }
      return norm(D.lp(y, sr, 7500, 0.6));
    };

    /* ═════ 神獸與怪物的叫聲(共振峰 + 粗糙度) ═════ */
    // 通用的獸吼:聲帶(鋸齒 + 次諧波)→ 喉嚨(共振峰,可以張嘴閉嘴)→ 粗糙(快速顫動)→ 氣息
    V.roar = (dur, o) => {
      o = o || {}; const n = len(dur), f0 = o.f || 90, size = o.size || 1;
      const contour = o.contour || (u => 0.85 + 0.35 * Math.sin(Math.PI * Math.min(1, u * 1.3)) - 0.25 * u);
      const pitch = t => f0 * contour(t / dur) * (1 + 0.02 * Math.sin(TAU * 7 * t));
      const src = D.saw(sr, n, pitch, R()), sub = D.saw(sr, n, t => pitch(t) * 0.5, R()); D.mix(src, sub, o.sub == null ? 0.6 : o.sub);
      // 粗糙:30~70 Hz 的振幅顫動(吼聲的「咕嚕」)
      const ra = o.rough == null ? 0.55 : o.rough, rf = o.roughF || 45; let ph = 0;
      for (let i = 0; i < n; i++) { ph += (rf * (0.8 + 0.4 * Math.sin(i / sr * 3))) / sr; src[i] *= 1 - ra * 0.5 * (1 + Math.sin(TAU * ph)); }
      D.mix(src, D.svf(D.pink(R, n), sr, 'lp', 2500, 0.7), o.breath == null ? 0.35 : o.breath);
      const F = (o.vowel ? D.VOWEL[o.vowel] : [[650, 120, 1], [1100, 160, 0.55], [2400, 260, 0.15]]);
      const mouth = o.mouth || (u => 0.7 + 0.45 * Math.sin(Math.PI * Math.min(1, u * 1.2)));
      const voc = D.formant(src, sr, F, t => mouth(t / dur) / Math.sqrt(size));
      D.mul(voc, D.env(sr, n, o.env || [[0, 0], [dur * 0.15, 1], [dur * 0.6, 0.85], [dur, 0]]));
      return norm(D.sat(D.lp(voc, sr, o.lp || 5000, 0.6), 1.5));
    };
    V.lionRoar = (dur) => V.roar(dur, { f: 95, size: 1.3, vowel: 'ah', rough: 0.65, roughF: 38, contour: u => 0.8 + 0.55 * Math.sin(Math.PI * Math.min(1, u * 1.4)) - 0.35 * u, sub: 0.7 });
    V.dragonRoar = (dur) => V.roar(dur, { f: 70, size: 1.6, vowel: 'o', rough: 0.6, roughF: 32, sub: 0.8, breath: 0.5 });
    // 鯤(大魚)的長鳴:很低、很慢的滑音,像在水裡(低通 + 慢慢的共振峰)
    V.whaleCall = (dur, o) => {
      o = o || {}; const n = len(dur), f0 = o.f || 70;
      const y = D.additive(sr, n, t => { const u = t / dur; return f0 * (1 + 0.9 * Math.sin(Math.PI * u) - 0.3 * u); }, [[1, 1], [2, 0.5], [3, 0.3], [4, 0.15], [5, 0.08]], R);
      const voc = D.formant(y, sr, [[300, 80, 1], [700, 120, 0.5], [1300, 200, 0.2]], t => 0.8 + 0.4 * Math.sin(Math.PI * t / dur));
      D.mix(voc, y, 0.4);
      D.mul(voc, D.env(sr, n, [[0, 0], [dur * 0.3, 1], [dur * 0.7, 0.8], [dur, 0]]));
      return norm(D.lp(voc, sr, 1800, 0.7));
    };
    // 大鳥的長嘯(鵬、不死鳥、金烏):高音快速往下滑、帶顫音,泛音多但上面柔一點(不刺耳)
    V.birdCry = (dur, o) => {
      o = o || {}; const n = len(dur), f0 = o.f || 1200;
      const contour = o.contour || (u => 1 + 0.25 * Math.sin(Math.PI * Math.min(1, u * 2.2)) - 0.35 * u);
      const fn = t => f0 * contour(t / dur) * (1 + (o.trill || 0.035) * Math.sin(TAU * (o.trillF || 28) * t));
      const y = D.additive(sr, n, fn, [[1, 1], [2, 0.55], [3, 0.3], [4, 0.14], [5, 0.07]], R);
      D.mix(y, D.svf(D.pink(R, n), sr, 'bp', fn, 4), o.breath == null ? 0.3 : o.breath);
      D.mul(y, D.env(sr, n, o.env || [[0, 0], [dur * 0.08, 1], [dur * 0.55, 0.7], [dur, 0]]));
      return norm(D.lp(y, sr, o.lp || 5500, 0.6));
    };
    V.crowCaw = (o) => V.birdCry(0.28, Object.assign({ f: 620, trill: 0.08, trillF: 60, breath: 0.55, contour: u => 1 - 0.25 * u, lp: 4500, env: [[0, 0], [0.02, 1], [0.18, 0.7], [0.28, 0]] }, o || {}));
    // 翅膀拍動:大的布料/羽毛推空氣(低頻的「啪、呼」)
    V.wingFlaps = (count, gap, o) => {
      o = o || {}; const size = o.size || 1, n = len(count * gap + 0.6), y = new Float32Array(n);
      for (let i = 0; i < count; i++) {
        const t = i * gap * (0.9 + R() * 0.2), d = 0.22 * size, k = len(d);
        const f = D.svf(D.pink(R, k), sr, 'lp', s => 2200 * Math.exp(-s * 12 / size) + 150, 1.1); D.mul(f, D.env(sr, k, [[0, 0], [d * 0.25, 1], [d, 0]]));
        const thump = D.sine(sr, k, s => 70 / size * (1 + Math.exp(-s * 30))); D.mul(thump, D.decay(sr, k, 0.01, d * 0.6)); D.mix(f, thump, 0.4);
        const off = Math.floor(t * sr); for (let j = 0; j < k && off + j < n; j++) y[off + j] += f[j] * (0.7 + 0.3 * R());
      }
      return norm(y);
    };
    // 怪物的嘶吼、尖叫(小怪用)
    V.growl = (dur, o) => V.roar(dur, Object.assign({ f: 120, size: 0.8, vowel: 'a', rough: 0.7, roughF: 55, breath: 0.4 }, o || {}));
    V.screech = (dur, o) => V.birdCry(dur, Object.assign({ f: 900, trill: 0.06, trillF: 40, breath: 0.5, lp: 4200 }, o || {}));

    /* ═════ 弓弦、箭 ═════ */
    V.bowDraw = (dur) => { const n = len(dur), c = V.creak(dur, { f: 600, r0: 25, r1: 90 }), y = Float32Array.from(c); D.mul(y, D.env(sr, n, [[0, 0], [0.05, 0.6], [dur, 1]])); return norm(y); };
    V.bowTwang = (o) => {
      o = o || {}; const n = len(0.6), s = D.ks(sr, n, t => (o.f || 110) * (1 + 0.15 * Math.exp(-t * 40)), { R, t60: 0.35, bright: 0.6, pos: 0.5, pick: 0.2 });
      const thunk = D.lp(D.white(R, len(0.03)), sr, 1200, 0.8); D.mul(thunk, D.decay(sr, thunk.length, 0.0005, 0.03)); D.mix(s, thunk, 0.8);
      return norm(s);
    };
    // 箭飛過:很窄的風切 + 都卜勒(靠近高、離開低)
    V.arrowFly = (dur, o) => {
      o = o || {}; const n = len(dur), f = o.f || 1700;
      const y = D.svf(D.white(R, n), sr, 'bp', t => f * (1.15 - 0.3 * t / dur), 6);
      D.mix(y, D.svf(D.pink(R, n), sr, 'bp', t => f * 0.4 * (1.15 - 0.3 * t / dur), 2), 0.6);
      D.mul(y, D.env(sr, n, [[0, 0], [dur * 0.15, 1], [dur * 0.8, 0.8], [dur, 0]]));
      return norm(y);
    };

    /* ═════ 時間與儀式 ═════ */
    V.tick = (f, o) => { const m = D.modesFrom(R, f || 2200, D.RATIO.plate.slice(0, 5), 0.06, { spread: 0.05 }); const y = D.modal(sr, len(0.1), m); const c = D.hp(D.white(R, len(0.003)), sr, 2000); D.mix(y, c, 0.5); return norm(y); };
    // 唱盤停下來:任何聲音放慢到停(時間停止)
    V.tapeStop = (x, dur) => D.varispeed(x, sr, t => Math.max(0, 1 - t / dur) ** 1.4, dur + 0.05);
    // 倒放的鐘:時間要「回來」前的吸氣
    V.reverseSwell = (x, sec) => { const k = Math.min(x.length, len(sec)), y = D.reverse(x.slice(0, k)); D.fade(y, sr, 0.05, 0.005); return y; };


    /* ═════ 第二批材質(227 招用)═════ */
    // 雷:一記很近的裂(寬頻、很短)+ 分叉的小裂 + 往遠處滾的低鳴;o.size 越大越遠越長
    V.thunder = (dur, o) => {
      o = o || {}; const n = len(dur), y = new Float32Array(n), sz = o.size || 1;
      const crack = D.svf(D.white(R, len(0.09)), sr, 'hp', 900, 0.7); D.mul(crack, D.decay(sr, crack.length, 0.0003, 0.05)); D.mix(y, D.sat(crack, 2.2), 1);
      for (let k = 0; k < N(5); k++) { const t = 0.006 + R() * 0.06 * sz, c = D.bp(D.white(R, len(0.03)), sr, 1500 + R() * 3500, 1.1); D.mul(c, D.decay(sr, c.length, 0.0002, 0.02)); const off = Math.floor(t * sr); for (let j = 0; j < c.length && off + j < n; j++) y[off + j] += c[j] * (0.3 + R() * 0.4); }
      const roll = D.svf(D.brown(R, n), sr, 'lp', D.wander(R, sr, n, 3, 140, 520), 0.9); D.mul(roll, D.wander(R, sr, n, 7 / sz, 0.35, 1));
      D.mul(roll, D.env(sr, n, [[0, 0], [0.03, 1], [dur * 0.35, 0.6], [dur, 0]])); D.mix(y, norm(roll), o.roll == null ? 0.8 : o.roll);
      return norm(D.bassHarm(y, sr, 110, 0.3));
    };
    // 電弧:嗡嗡的帶通雜訊、很快的開關、尖的火花(o.f 主頻)
    V.zap = (dur, o) => {
      o = o || {}; const n = len(dur), f = o.f || 2200;
      const base = D.saw(sr, n, t => (o.hum || 90) * (1 + 0.04 * Math.sin(TAU * 37 * t)));
      const nz = D.svf(D.white(R, n), sr, 'bp', D.wander(R, sr, n, 20, f * 0.6, f * 1.6), 2.5);
      const y = new Float32Array(n); D.mix(y, D.lp(base, sr, 1800, 0.7), 0.35); D.mix(y, nz, 1);
      const gate = new Float32Array(n); let g = 1; for (let i = 0; i < n; i++) { if (R() < 60 / sr) g = R() < 0.5 ? 0.25 : 1; gate[i] = g; } D.mul(y, D.lp(gate, sr, 400, 0.7));
      D.mix(y, V.crackle(dur, o.sparks || 60, { f: f * 1.4 }), 0.5);
      D.mul(y, D.env(sr, n, o.env || [[0, 0], [0.005, 1], [dur * 0.7, 0.7], [dur, 0]]));
      return norm(D.sat(y, 1.4));
    };
    // 鎖鏈:一串鐵環互相碰撞(每環一個小金屬模態),o.taut 拉緊時最後「錚」一聲
    V.chain = (dur, o) => {
      o = o || {}; const n = len(dur + 0.3), y = new Float32Array(n), ts = D.poissonTimes(R, dur, t => (o.rate || 40) * Q * (o.shape ? o.shape(t / dur) : 1));
      for (const t of ts) {
        const f = (o.f || 1900) * (0.7 + R() * 0.6), m = D.modesFrom(R, f, [1, 2.4, 3.9, 5.3], 0.06 + R() * 0.08, { spread: 0.05, tilt: 0.6 });
        const s = D.modal(sr, len(0.18), m, { attack: 0.0003 }), off = Math.floor(t * sr), g = 0.3 + R() * 0.7;
        for (let j = 0; j < s.length && off + j < n; j++) y[off + j] += s[j] * g;
      }
      if (o.taut) { const m = V.metal(o.f ? o.f * 0.42 : 780, 0.6, { ratios: [1, 2.71, 5.2, 8.4], lp: 7000 }), off = Math.floor(Math.min(dur, o.taut) * sr); for (let j = 0; j < m.length && off + j < n; j++) y[off + j] += m[j] * 0.8; }
      return norm(D.lp(y, sr, 9000, 0.6));
    };
    // 樹葉、草、麥穗:沙沙(帶通雜訊顆粒)+ 偶爾的細枝
    V.rustle = (dur, o) => {
      o = o || {}; const n = len(dur), f = o.f || 2200;
      const y = D.svf(D.pink(R, n), sr, 'bp', D.wander(R, sr, n, 6, f * 0.5, f * 1.15), 1.3);
      const gr = new Float32Array(n); for (let i = 0; i < n; i++) gr[i] = R() < (o.rate || 700) * Q / sr ? 1 : 0;
      D.mul(y, D.mix(D.lp(gr, sr, 90, 0.7).map(v => v * 30), new Float32Array(n).fill(0.25), 1));
      if (o.twig) D.mix(y, V.crackle(dur, o.twig, { f: 1800 }), 0.35);
      D.mul(y, D.env(sr, n, o.env || [[0, 0], [dur * 0.2, 1], [dur * 0.7, 0.7], [dur, 0]]));
      return norm(y);
    };
    // 植物長出來:往上滑的木質吱嘎 + 葉子展開的沙沙
    V.grow = (dur, o) => {
      o = o || {}; const n = len(dur), y = new Float32Array(n);
      D.mix(y, V.creak(dur, { f: o.f || 220 }), 0.6);
      D.mix(y, V.rustle(dur, { f: o.leaf || 2800, rate: 500, env: [[0, 0], [dur * 0.5, 0.4], [dur, 1]] }), 0.7);
      return norm(y);
    };
    // 牌:紙卡翻面/甩出(o.snap 啪一聲的亮度)
    V.card = (o) => {
      o = o || {}; const d = o.dur || 0.09, n = len(d + 0.05);
      const y = D.svf(D.pink(R, n), sr, 'bp', t => (o.f || 2400) * (1 - t / d * 0.4), 1.1); D.mul(y, D.env(sr, n, [[0, 0], [0.006, 1], [d, 0.15], [d + 0.04, 0]]));
      const m = D.modal(sr, len(0.06), [{ f: 1150 * (0.9 + R() * 0.2), t60: 0.04, a: 1, ph: 0 }, { f: 2830, t60: 0.025, a: 0.4, ph: 0 }], { attack: 0.0004 }); D.mix(y, m, o.snap == null ? 0.4 : o.snap);
      return norm(y);
    };
    // 馬蹄、牛蹄:一記悶的蹄落 + 土石
    V.hoof = (o) => {
      o = o || {}; const n = len(0.22);
      const y = D.sine(sr, n, t => (o.f || 120) * (1 + 1.5 * Math.exp(-t * 60))); D.mul(y, D.decay(sr, n, 0.001, 0.07)); D.sat(y, 2);
      const g = D.bp(D.white(R, len(0.05)), sr, o.dirt || 1400, 1); D.mul(g, D.decay(sr, g.length, 0.0005, 0.04)); D.mix(y, g, 0.6);
      return norm(y);
    };
    // 音樂盒 / 鋼片琴:細的金屬簧片(1、4、10 倍泛音),一串音
    V.celesta = (notes, o) => {
      o = o || {}; const gap = o.gap || 0.09, t60 = o.t60 || 1.1, n = len(notes.length * gap + t60 + 0.1), y = new Float32Array(n);
      notes.forEach((m, i) => {
        const f = mt(m), s = D.modal(sr, len(t60 + 0.05), [{ f, t60, a: 1, ph: 0 }, { f: f * 1.0031, t60: t60 * 0.8, a: 0.5, ph: 1 }, { f: f * 2.76, t60: t60 * 0.3, a: 0.25, ph: 0 }, { f: f * 4.07, t60: t60 * 0.2, a: 0.3, ph: 0 }, { f: f * 10.2, t60: t60 * 0.06, a: 0.1, ph: 0 }], { attack: 0.0006 });
        const off = Math.floor(i * gap * sr * (1 + (R() - 0.5) * 0.06)); for (let j = 0; j < s.length && off + j < n; j++) y[off + j] += s[j] * (o.amps ? o.amps[i] : 1);
      });
      return norm(y);
    };
    // 毛筆:一筆帶過的軟雜訊(紙面摩擦),速度決定亮度
    V.brush = (dur, o) => {
      o = o || {}; const n = len(dur);
      const y = D.svf(D.pink(R, n), sr, 'bp', t => (o.f || 1600) * (0.6 + 0.8 * Math.sin(Math.PI * Math.min(1, t / dur))), 0.9);
      D.mul(y, D.env(sr, n, [[0, 0], [dur * 0.15, 1], [dur * 0.6, 0.8], [dur, 0]]));
      return norm(D.lp(y, sr, 6000, 0.6));
    };
    // 竹、木魚、木板:中空木頭的模態
    V.wood = (f, o) => {
      o = o || {}; const m = D.modesFrom(R, f, o.ratios || [1, 2.57, 4.18, 6.1], o.t60 || 0.18, { spread: 0.03, tilt: 0.55, roll: 0.9 });
      const y = D.modal(sr, len((o.t60 || 0.18) + 0.03), m, { attack: 0.0006 });
      const k = D.bp(D.white(R, len(0.01)), sr, f * 4, 1); D.mul(k, D.decay(sr, k.length, 0.0002, 0.008)); D.mix(y, k, 0.4);
      return norm(y);
    };
    // 倒液體:水柱的嘩 + 越來越高的瓶腔共鳴 + 小氣泡
    V.pour = (dur, o) => {
      o = o || {}; const n = len(dur), y = D.svf(D.pink(R, n), sr, 'bp', t => (o.f || 600) * (1 + 1.6 * t / dur), 3);
      D.mul(y, D.wander(R, sr, n, 14, 0.5, 1)); D.mix(y, V.bubbles(dur, o.bub || 30), 0.5);
      D.mul(y, D.env(sr, n, [[0, 0], [0.05, 1], [dur * 0.85, 0.8], [dur, 0]]));
      return norm(y);
    };
    // 魔力旋起來:往上走的帶通雜訊 + 星點(o.down 往下)
    V.swirl = (dur, o) => {
      o = o || {}; const n = len(dur), lo = o.lo || 500, hi = o.hi || 3200;
      const fc = t => { const u = t / dur, v = o.down ? 1 - u : u; return lo * Math.pow(hi / lo, v); };
      const y = D.svf(D.pink(R, n), sr, 'bp', fc, o.q || 4); D.mul(y, D.mix(new Float32Array(n).fill(0.7), D.sine(sr, n, o.rate || 7), 0.3));
      if (o.spark !== 0) D.mix(y, V.sparkle(dur, o.spark || 25, { lo: Math.max(hi * 0.8, 5200), hi: 9500, shape: u => o.down ? 1 - u : u }), 0.2);
      D.mul(y, D.env(sr, n, o.env || [[0, 0], [dur * 0.7, 1], [dur, 0]]));
      return norm(y);
    };
    // 柔和的治療光:五聲音階往上的鐘片 + 空氣(o.root 起音)
    V.healChime = (o) => {
      o = o || {}; const r = o.root || 79, seq = o.seq || [0, 4, 7, 12, 16], n = len(1.8), y = new Float32Array(n);
      seq.forEach((iv, i) => { const g = V.glass(mt(r + iv), 1.2 - i * 0.12), off = Math.floor(i * (o.gap || 0.07) * sr); for (let j = 0; j < g.length && off + j < n; j++) y[off + j] += g[j] * (0.6 + 0.4 * (1 - i / seq.length)); });
      const air = D.svf(D.pink(R, n), sr, 'bp', 5200, 1.2); D.mul(air, D.env(sr, n, [[0, 0], [0.3, 1], [1.6, 0]])); D.mix(y, air, 0.15);
      return norm(D.lp(y, sr, o.lp || 5500, 0.6));
    };
    // 護盾張開:玻璃般的長音群 + 往上的掃頻(o.f 主音)
    V.barrier = (dur, o) => {
      // 護盾:玻璃般的一圈共鳴一次次輕輕被撥亮(不是純正弦,才不會像嗶)+ 表面流動的薄光(帶通雜訊慢慢起伏)
      o = o || {}; const n = len(dur + 0.6), y = new Float32Array(n), f = o.f || 660;
      const k = Math.max(2, Math.round(dur / 0.35));
      for (let i = 0; i < k; i++) { const g = V.glass(f * [1, 1.5, 1.335, 2][i % 4] * (1 + (R() - 0.5) * 0.004), 0.9), off = Math.floor(i * dur / k * sr); for (let j = 0; j < g.length && off + j < n; j++) y[off + j] += g[j] * (i ? 0.45 : 1) * (1 - 0.5 * i / k); }
      const sh = D.svf(D.pink(R, n), sr, 'bp', D.wander(R, sr, n, 2, f * 2, f * 3.2), 3); D.mul(sh, D.env(sr, n, [[0, 0], [0.1, 1], [dur, 0.7], [dur + 0.6, 0]])); D.mul(sh, D.wander(R, sr, n, 3, 0.4, 1)); D.mix(y, norm(sh), 0.35);
      return norm(D.lp(y, sr, 6000, 0.6));
    };
    return V;
  }
  const API = { make, mt };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.SfxVoices = API;
})(typeof self !== 'undefined' ? self : this);
