/* ============================================
   sound-kit-schools.js:六個流派的技能和組合技音效(擴充包)
   ────────────────────────────────────────────
   要先載 sound-kit.js,再載這個檔。載入後就多了:
   · 每個流派幾個新的基本技能音效(煉金倒藥、塔羅洗牌、干支五行…)
   · 108 個組合技音效,名字就是遊戲裡組合的 id(absZero、tGenesis…)
     兩張牌的組合技:流派招牌短句 + 這招本身的聲音
     三張牌的大招:流派大招開場 + 這招本身的聲音,比較長、比較大
   用法:SoundKit.sfx('absZero')、SoundKit.sfx('alcPour')

   每招的聲音由「積木」拼起來:火、冰、水、風、雷、土、刺、劍、毒、聖光、
   暗、金幣、光束、隕石、時停、漩渦…都在下面的 L 裡,想改哪招就改那一行。
============================================ */

const SoundKitSchools = (() => {
  const K = (typeof SoundKit !== 'undefined') ? SoundKit : require('./sound-kit.js');
  const { tn, nz, I, S } = K.kit;
  const R = Math.random;
  const rr = (a, b) => a + R() * (b - a);
  // 0.4.0 粒子一樣的小聲音(火花、冰屑、泡泡)照畫質打折:高 100%、中 60%、省電 30%
  const QK = () => { const q = K.quality ? K.quality() : 'high'; return q === 'high' ? 1 : q === 'mid' ? 0.6 : 0.3; };
  const N = n => Math.max(1, Math.round(n * QK()));

  /* ---------- 積木 ---------- */
  const L = {
    // 重擊落地
    slam(t, o) { const b = (o && o.big) ? 1.4 : 1; tn(t, [140 * b, 38], 0.45 * b, { vol: 0.42, dist: true }); nz(t, 0.012, { f: 'highpass', f0: 3000, vol: 0.25 }); nz(t, 0.5 * b, { f: 'lowpass', f0: 1800, f1: 90, vol: 0.35 }); I('taiko', t, 0, 0, 0.9); },
    boom(t, o) { const b = (o && o.big) ? 1.5 : 1; nz(t, 0.8 * b, { f: 'lowpass', f0: 2600, f1: 70, vol: 0.45 }); tn(t, [110, 30], 0.7 * b, { vol: 0.42, dist: true }); nz(t, 0.015, { f: 'highpass', f0: 2800, vol: 0.25 }); I('taiko', t, 0, 0, 1); if (b > 1) I('gong', t + 0.03, 38, 0, 0.5, { dec: 2.5 }); },
    whoosh(t, d, o) { d = d || 0.35; const up = !(o && o.down); nz(t, d, { f0: up ? 500 : 3500, f1: up ? 3500 : 400, q: 1.3, vol: 0.28, a: d * 0.4 }); },
    charge(t, d) { d = d || 0.6; nz(t, d, { f0: 250, f1: 3500, q: 1.6, vol: 0.2, a: d * 0.8 }); tn(t, [120, 900], d, { type: 'sawtooth', vol: 0.05, lp: 2200, a: d * 0.8, curve: 1.5 }); },
    fire(t, d) { d = d || 0.8; nz(t, d, { f: 'lowpass', f0: 900, f1: 500, vol: 0.28, a: 0.05 }); for (let k = 0; k < N(d * 14); k++) nz(t + R() * d, 0.025, { f0: rr(1500, 5000), q: 2, vol: 0.12 }); tn(t, [90, 60], d, { type: 'sawtooth', vol: 0.06, lp: 400 }); },
    fireball(t) { L.whoosh(t, 0.3); L.boom(t + 0.28); L.fire(t + 0.3, 0.5); },
    ice(t) { [96, 101, 103, 108].forEach((m, k) => I('bell', t + k * 0.03, m, 0.5, 0.35, { dec: 0.7, pan: rr(-0.6, 0.6) })); nz(t, 0.25, { f: 'highpass', f0: 4000, vol: 0.25 }); },
    freeze(t) { tn(t, [2600, 900], 0.5, { type: 'triangle', vol: 0.08 }); for (let k = 0; k < N(10); k++) tn(t + k * 0.03, [rr(2500, 6000)], 0.08, { type: 'triangle', vol: 0.05, pan: rr(-0.8, 0.8) }); nz(t + 0.1, 0.5, { f0: 6000, f1: 2500, q: 4, vol: 0.12 }); I('bell', t + 0.3, 88, 1, 0.4, { dec: 1.5 }); },
    shatter(t) { nz(t, 0.35, { f: 'highpass', f0: 2500, vol: 0.35 }); for (let k = 0; k < N(12); k++) tn(t + R() * 0.25, [rr(2500, 7000)], 0.05, { type: 'triangle', vol: 0.06, pan: rr(-1, 1) }); },
    water(t, d) { d = d || 0.6; nz(t, d, { f: 'lowpass', f0: 600, f1: 1800, vol: 0.3, a: d * 0.3 }); for (let k = 0; k < N(8); k++) { const f = rr(300, 900); tn(t + R() * d, [f, f * 2.5], 0.07, { vol: 0.07 }); } },
    wave(t, d) { d = d || 0.9; nz(t, d, { f: 'lowpass', f0: 300, f1: 2500, vol: 0.4, a: d * 0.5 }); nz(t + d * 0.5, d * 0.7, { f0: 2000, f1: 600, q: 0.8, vol: 0.25 }); L.water(t + d * 0.55, 0.5); },
    splash(t) { nz(t, 0.3, { f0: 1500, f1: 500, q: 0.8, vol: 0.3 }); for (let k = 0; k < N(6); k++) { const f = rr(500, 1200); tn(t + R() * 0.2, [f, f * 2], 0.06, { vol: 0.07 }); } },
    wind(t, d) { d = d || 0.8; for (let k = 0; k < 3; k++) nz(t + k * d * 0.15, d, { f0: rr(500, 900), f1: rr(1500, 2800), q: 2.5, vol: 0.14, a: d * 0.4, pan: [-0.6, 0.6, 0][k] }); },
    tornado(t, d) { d = d || 1.5; for (let k = 0; k < 5; k++) nz(t + k * d * 0.12, d * 0.7, { f0: 300 + k * 200, f1: 1200 + k * 500, q: 3, vol: 0.14, a: d * 0.3, pan: k % 2 ? 0.6 : -0.6 }); tn(t, [60, 110], d, { type: 'sawtooth', vol: 0.05, lp: 300, a: 0.3 }); },
    thunder(t, o) { const p = (o && o.pitch) || 1; nz(t, 0.12, { f: 'highpass', f0: 3000, vol: 0.45 }); tn(t, [3000 * p, 700], 0.1, { type: 'square', vol: 0.05, lp: 7000 }); nz(t + 0.05, 1.1, { f: 'lowpass', f0: 500, f1: 60, vol: 0.4 }); tn(t + 0.05, [80, 35], 1, { vol: 0.25 }); },
    zap(t, o) { const p = (o && o.pitch) || 1; for (let k = 0; k < N(4); k++) tn(t + k * 0.025, [rr(1500, 3500) * p, 600], 0.05, { type: 'square', vol: 0.04, lp: 6000, pan: rr(-0.5, 0.5) }); nz(t, 0.15, { f: 'highpass', f0: 2500, vol: 0.2 }); },
    chain(t, n, o) { n = n || 4; for (let k = 0; k < n; k++) L.zap(t + k * 0.09, { pitch: 1 + k * 0.12 }); },
    earth(t, d) { d = d || 0.7; nz(t, d, { f: 'lowpass', f0: 250, f1: 80, vol: 0.4 }); for (let k = 0; k < N(6); k++) I('tom', t + R() * d * 0.8, 40 + (R() * 8 | 0), 0, 0.5); tn(t, [55, 40], d, { vol: 0.3 }); },
    rocks(t, n) { n = n || 5; for (let k = 0; k < n; k++) { const tt = t + k * 0.06 + R() * 0.03; I('tom', tt, 45 + (R() * 10 | 0), 0, 0.5); nz(tt, 0.08, { f0: rr(600, 1500), q: 1.5, vol: 0.12 }); } },
    spikes(t, n, o) { n = n || 3; const gap = (o && o.gap) || 0.07; for (let k = 0; k < n; k++) { const tt = t + k * gap; nz(tt, 0.1, { f: 'highpass', f0: 1800, vol: 0.22, pan: rr(-0.5, 0.5) }); tn(tt, [300, 120], 0.12, { type: 'triangle', vol: 0.15 }); } },
    blade(t, o) { const p = (o && o.pitch) || 1; nz(t, 0.18, { f0: 2500 * p, f1: 6000 * p, q: 3, vol: 0.2, pan: (o && o.pan) || 0 }); [1, 2.76, 5.4].forEach((r, k) => tn(t + 0.05, 900 * p * r, 0.6 - k * 0.15, { vol: 0.05, type: 'sine', send: 0.3 })); },
    swords(t, n, gap) { n = N(n || 6); gap = gap || 0.06; for (let k = 0; k < n; k++) L.blade(t + k * gap, { pitch: 0.85 + (k % 4) * 0.1, pan: k % 2 ? 0.6 : -0.6 }); },
    slash(t, o) { const big = o && o.big; nz(t, big ? 0.4 : 0.22, { f0: 1200, f1: 7000, q: 1.2, vol: big ? 0.45 : 0.3 }); tn(t + 0.03, [180, 60], big ? 0.5 : 0.25, { vol: big ? 0.35 : 0.2 }); },
    poison(t, d) { d = d || 0.8; for (let k = 0; k < N(d * 12); k++) { const f = rr(120, 380); tn(t + R() * d, [f, f * 1.8], 0.09, { vol: 0.09 }); } tn(t, [70, 55], d, { type: 'sawtooth', vol: 0.06, lp: 250, a: 0.1 }); nz(t, d, { f0: 500, q: 3, vol: 0.06, a: 0.2 }); },
    holy(t, d) { d = d || 1.4; [60, 64, 67, 72].forEach(m => I('choir', t, m, d, 0.5)); [84, 88, 91, 96].forEach((m, k) => I('bell', t + k * 0.06, m, 1, 0.3, { dec: 1.4 })); nz(t, d, { f0: 7000, q: 3, vol: 0.05, a: 0.4 }); },
    dark(t, d) { d = d || 1.4; [41, 48, 53].forEach(m => I('choir', t, m, d, 0.55)); tn(t, [70, 45], d, { type: 'sawtooth', vol: 0.08, lp: 350, a: 0.3 }); nz(t, d, { f: 'lowpass', f0: 200, f1: 1200, vol: 0.18, a: d * 0.8 }); },
    gold(t, n) { n = N(n || 6); for (let k = 0; k < n; k++) { const tt = t + k * 0.06 + R() * 0.03, m = 96 + (R() * 7 | 0); tn(tt, [1568 * (1 + R() * 0.2)], 0.05, { type: 'square', vol: 0.035, lp: 5000, pan: rr(-0.7, 0.7) }); I('bell', tt, m, 0.3, 0.18); } },
    beam(t, d, o) { d = d || 1; const f = (o && o.f) || 220; tn(t, [f, f * 1.02], d, { type: 'sawtooth', vol: 0.08, lp: 2500, a: 0.05 }); tn(t, [f * 2, f * 2.04], d, { type: 'sawtooth', vol: 0.05, lp: 4000, a: 0.05 }); nz(t, d, { f0: 3500, q: 2, vol: 0.12, a: 0.05 }); },
    meteor(t, o) { tn(t, [2200, 300], 0.6, { vol: 0.08, curve: 0.7 }); nz(t, 0.6, { f0: 3000, f1: 400, q: 1.5, vol: 0.2, a: 0.3 }); L.boom(t + 0.6, o); },
    timestop(t) { tn(t, [1200, 120], 0.6, { type: 'sawtooth', vol: 0.07, lp: 2500, curve: 0.5 }); I('bell', t, 81, 0.6, 0.5, { dec: 1.5 }); for (let k = 0; k < 4; k++) I('woodblock', t + 0.4 + k * 0.35, 88, 0, 0.35); nz(t, 0.4, { f: 'highpass', f0: 5000, f1: 1500, vol: 0.1 }); },
    resume(t) { tn(t, [150, 1500], 0.3, { type: 'sawtooth', vol: 0.06, lp: 3000, curve: 2 }); },
    vortex(t, d) { d = d || 1.2; for (let k = 0; k < 6; k++) nz(t + k * d / 8, d * 0.5, { f0: 2500 - k * 300, f1: 400, q: 3, vol: 0.12, pan: k % 2 ? 0.7 : -0.7 }); tn(t, [400, 80], d, { type: 'sawtooth', vol: 0.05, lp: 800 }); },
    taiji(t) { [57, 81, 62, 86].forEach((m, k) => I('bell', t + k * 0.09, m, 0.8, 0.4, { dec: 1, pan: k % 2 ? 0.5 : -0.5 })); },
    hearts(t, n) { n = n || 3; for (let k = 0; k < n; k++) I('musicbox', t + k * 0.12, [84, 88, 91, 96][k % 4], 0.4, 0.5); },
    stars(t) { S.astroStar(t); },
    blind(t) { nz(t, 0.5, { f0: 6000, f1: 9000, q: 3, vol: 0.12, a: 0.05 }); I('bell', t, 100, 0.8, 0.35, { dec: 1 }); },
    vanish(t) { tn(t, [800, 2400], 0.35, { vol: 0.07, type: 'sine' }); nz(t, 0.35, { f0: 4000, f1: 9000, q: 2, vol: 0.1 }); },
    pull(t, d) { d = d || 0.7; nz(t, d, { f0: 3500, f1: 400, q: 2, vol: 0.2, a: d * 0.6 }); tn(t, [900, 150], d, { vol: 0.06, curve: 0.6 }); },
    roar(t, m) { I('brass', t, m || 38, 0.8, 0.8); tn(t, [140, 90], 0.8, { type: 'sawtooth', vol: 0.08, lp: 800, a: 0.05 }); nz(t, 0.8, { f0: 600, q: 1.5, vol: 0.14, a: 0.05 }); },
    bird(t, n) { n = n || 1; for (let k = 0; k < n; k++) { const tt = t + k * 0.12; tn(tt, [2200, 3200, 2600], 0.14, { type: 'sine', vol: 0.06, pan: rr(-0.6, 0.6) }); } },
    clank(t) { [1, 2.4, 3.9].forEach((r, k) => tn(t, 420 * r, 0.5 - k * 0.1, { type: 'triangle', vol: 0.08 })); nz(t, 0.05, { f: 'highpass', f0: 3000, vol: 0.25 }); },
    hammer(t) { L.clank(t); L.slam(t + 0.02); },
    vines(t, d) { d = d || 0.8; for (let k = 0; k < 8; k++) nz(t + k * d / 8, 0.12, { f0: rr(300, 800), f1: rr(900, 1500), q: 4, vol: 0.12 }); I('pluck', t, 50, 0.5, 0.6); },
    heal(t) { S.heal(t); },
    shield(t) { S.shield(t); },
    dash(t) { S.dash(t); },
    clock(t, n) { n = n || 4; for (let k = 0; k < n; k++) I('woodblock', t + k * 0.12, k % 2 ? 84 : 89, 0, 0.5); }
  };

  /* ---------- 流派招牌短句(組合技開頭)和大招開場 ---------- */
  const SIG = {
    rune: t => { S.runeCarve(t); I('brass', t, 43, 0.4, 0.5); },
    tarot: t => { S.tarotFlip(t); [76, 79, 83].forEach((m, k) => I('bell', t + 0.04 + k * 0.04, m, 0.4, 0.3)); },
    iching: t => { I('pluck', t, 67, 0.4, 0.6); I('pluck', t + 0.05, 74, 0.4, 0.5); I('woodblock', t, 81, 0, 0.4); },
    astro: t => { [91, 95, 98, 103].forEach((m, k) => I('musicbox', t + k * 0.03, m, 0.3, 0.4)); nz(t, 0.2, { f0: 7000, q: 4, vol: 0.06 }); },
    ganzhi: t => { I('woodblock', t, 79, 0, 0.7); I('woodblock', t + 0.07, 84, 0, 0.6); I('pluck', t + 0.07, 62, 0.4, 0.5); },
    alchemy: t => { S.alcBubble(t); tn(t + 0.05, [2600], 0.25, { type: 'sine', vol: 0.05 }); tn(t + 0.08, [3500], 0.2, { type: 'sine', vol: 0.04 }); }
  };
  const ULT = {
    rune: t => { I('brass', t, 38, 1.2, 0.8); I('brass', t, 45, 1.2, 0.6); I('taiko', t, 0, 0, 0.8); I('taiko', t + 0.25, 0, 0, 0.7); L.charge(t, 0.6); },
    tarot: t => { [64, 67, 71, 76, 79, 83].forEach((m, k) => I('bell', t + k * 0.05, m + 12, 0.6, 0.35)); I('choir', t, 52, 1.2, 0.5); L.charge(t, 0.6); },
    iching: t => { I('gong', t, 45, 0, 0.6, { dec: 2 }); [62, 67, 69, 74, 79].forEach((m, k) => I('pluck', t + k * 0.06, m, 0.5, 0.6)); L.charge(t + 0.1, 0.5); },
    astro: t => { [79, 84, 88, 91, 96, 100].forEach((m, k) => I('musicbox', t + k * 0.04, m, 0.4, 0.4)); I('pad', t, 55, 1.2, 0.8, { att: 0.2, cut: 1800 }); L.charge(t, 0.6); },
    ganzhi: t => { I('gong', t, 48, 0, 0.7, { dec: 2 }); [67, 69, 72, 74, 76].forEach((m, k) => I('woodblock', t + k * 0.06, m + 12, 0, 0.5)); L.charge(t + 0.1, 0.5); },
    alchemy: t => { S.alcBubble(t); S.alcBubble(t + 0.15); I('choir', t, 57, 1.2, 0.45); L.charge(t, 0.6); }
  };

  /* ---------- 各流派新的基本音效 ---------- */
  const BASIC = {
    // 煉金
    alcPour: t => { for (let k = 0; k < 10; k++) tn(t + k * 0.03, [rr(700, 1200), rr(1300, 1900)], 0.05, { vol: 0.06 }); nz(t, 0.35, { f0: 1200, q: 3, vol: 0.08 }); },
    alcBurn: t => { L.fire(t, 0.35); },
    alcAcid: t => { nz(t, 0.45, { f: 'highpass', f0: 3500, vol: 0.18, a: 0.03 }); for (let k = 0; k < 6; k++) tn(t + R() * 0.35, [rr(200, 400), rr(500, 700)], 0.06, { vol: 0.06 }); },
    alcSpread: t => { for (let k = 0; k < 3; k++) { tn(t + k * 0.11, [300 + k * 120, 700 + k * 200], 0.12, { vol: 0.08, pan: [-0.6, 0, 0.6][k] }); nz(t + k * 0.11, 0.1, { f0: 900, q: 3, vol: 0.08, pan: [-0.6, 0, 0.6][k] }); } },
    alcTransmute: t => { L.clank(t); [79, 84, 88].forEach((m, k) => I('bell', t + 0.1 + k * 0.05, m, 0.6, 0.3)); nz(t + 0.1, 0.4, { f0: 5000, q: 3, vol: 0.06 }); },
    // 塔羅
    tarotShuffle: t => { for (let k = 0; k < 8; k++) nz(t + k * 0.035, 0.03, { f0: rr(3000, 5000), q: 1.2, vol: 0.14 }); },
    tarotDraw: t => { nz(t, 0.12, { f0: 2500, f1: 5000, q: 1, vol: 0.16 }); I('bell', t + 0.08, 88, 0.4, 0.2); },
    tarotMajor: t => { S.tarotFlip(t); [64, 68, 71, 76].forEach((m, k) => I('bell', t + 0.06 + k * 0.05, m + 12, 0.8, 0.35)); I('choir', t + 0.05, 64, 1, 0.35); },
    tarotFinish: t => { [84, 88, 91, 96].forEach((m, k) => I('bell', t + k * 0.04, m, 0.5, 0.4)); L.slash(t + 0.16); },
    // 干支 五行
    gzElWood: t => { I('woodblock', t, 72, 0, 0.6); L.vines(t, 0.4); },
    gzElFire: t => { I('woodblock', t, 74, 0, 0.6); L.fire(t, 0.35); },
    gzElEarth: t => { I('woodblock', t, 76, 0, 0.6); L.rocks(t, 3); },
    gzElMetal: t => { I('woodblock', t, 79, 0, 0.6); L.blade(t); },
    gzElWater: t => { I('woodblock', t, 81, 0, 0.6); L.splash(t); },
    gzCycle: t => { ['gzElWood', 'gzElFire', 'gzElEarth', 'gzElMetal', 'gzElWater'].forEach((n, k) => BASIC[n](t + k * 0.16)); I('gong', t + 0.85, 48, 0, 0.7, { dec: 2.5 }); [67, 69, 72, 74, 76].forEach(m => I('pluck', t + 0.85, m, 1, 0.5)); },
    // 盧恩
    runeChip: t => { nz(t, 0.08, { f0: 1500, q: 2, vol: 0.2 }); tn(t, [700, 500], 0.06, { type: 'triangle', vol: 0.1 }); },
    runeGlow: t => { tn(t, [300, 600], 0.5, { type: 'triangle', vol: 0.08, a: 0.2, send: 0.4 }); I('bell', t + 0.2, 69, 1, 0.35); I('bell', t + 0.25, 76, 1, 0.25); },
    runeStun: t => { for (let k = 0; k < 3; k++) I('bell', t + k * 0.12, [91, 95, 98][k], 0.2, 0.2); },
    runeAfter: t => { L.rocks(t, 6); nz(t, 0.6, { f: 'lowpass', f0: 400, f1: 80, vol: 0.25 }); },
    // 易經
    icTaiji: t => { L.taiji(t); L.vortex(t, 0.6); },
    icTrigram: t => { [57, 62, 69].forEach((m, k) => I('bell', t + k * 0.08, m, 1, 0.45)); I('pad', t + 0.16, 50, 1, 0.8, { att: 0.05, cut: 1500 }); },
    icChange: t => { [69, 64, 57].forEach((m, k) => I('bell', t + k * 0.06, m, 0.6, 0.4)); [57, 64, 69, 76].forEach((m, k) => I('bell', t + 0.25 + k * 0.05, m + 5, 0.8, 0.4)); },
    icYaoBolt: t => { tn(t, [1800, 600], 0.2, { type: 'triangle', vol: 0.1 }); nz(t, 0.15, { f0: 3000, f1: 1200, q: 2, vol: 0.12 }); },
    // 占星
    astroLink: t => { [84, 91, 96].forEach((m, k) => { I('musicbox', t + k * 0.1, m, 0.3, 0.45); tn(t + k * 0.1, [m * 30, m * 40], 0.1, { vol: 0.02 }); }); },
    astroOverheat: t => { L.fire(t, 0.4); nz(t, 0.6, { f0: 6000, f1: 2500, q: 2, vol: 0.18 }); tn(t, [1200, 300], 0.5, { type: 'sawtooth', vol: 0.06, lp: 3000 }); I('gong', t + 0.05, 55, 0, 0.35); },
    astroVent: t => { nz(t, 0.8, { f: 'highpass', f0: 3000, f1: 6000, vol: 0.18, a: 0.02 }); tn(t, [600, 200], 0.6, { vol: 0.04 }); },
    astroMeteor: t => { L.meteor(t); },
    astroOrbit: t => { for (let k = 0; k < 4; k++) I('musicbox', t + k * 0.15, [88, 91, 95, 91][k], 0.3, 0.4, { pan: [-0.8, 0, 0.8, 0][k] }); nz(t, 0.7, { f0: 4000, q: 5, vol: 0.05, a: 0.3 }); }
  };

  /* ---------- 108 個組合技 ----------
     c(school, fn)  兩張牌的組合技:招牌短句,0.12 秒後接這招
     u(school, fn)  三張牌的大招:大招開場,0.45 秒後接這招 */
  const c = (sc, f) => t => { SIG[sc](t); f(t + 0.12); };
  const u = (sc, f) => { const fn = t => { ULT[sc](t); f(t + 0.45); }; fn._sc = sc; fn._f = f; return fn; };
  const COMBOS = {
    /* 盧恩 */
    goldRain: c('rune', t => { L.gold(t, 8); L.gold(t + 0.5, 8); L.gold(t + 1, 6); }),
    wealthField: c('rune', t => { L.gold(t, 5); L.shield(t + 0.1); I('pad', t, 67, 1.2, 0.6, { att: 0.2, cut: 2000 }); }),
    earthDomain: u('rune', t => { L.earth(t, 1); L.slam(t + 0.1, { big: true }); L.shield(t + 0.5); }),
    absZero: c('rune', t => { L.freeze(t); L.shatter(t + 0.45); }),
    frostSpike: c('rune', t => { L.spikes(t, 4); L.ice(t + 0.1); }),
    blizzard: u('rune', t => { L.wind(t, 2); L.ice(t + 0.2); L.ice(t + 0.7); L.ice(t + 1.2); L.freeze(t + 0.4); }),
    fateSpikes: u('rune', t => { L.spikes(t, 8, { gap: 0.03 }); L.spikes(t + 0.6, 8, { gap: 0.03 }); L.charge(t + 0.9, 0.3); L.spikes(t + 1.2, 1); L.slam(t + 1.2, { big: true }); }),
    fireChariot: c('rune', t => { L.dash(t); L.slam(t + 0.15); L.fire(t + 0.2, 0.8); }),
    sunShield: c('rune', t => { L.shield(t); L.blind(t + 0.15); }),
    ragnarok: u('rune', t => { L.charge(t, 0.4); L.slash(t + 0.4, { big: true }); L.boom(t + 0.42, { big: true }); L.fire(t + 0.5, 1); }),
    berserk: u('rune', t => { L.roar(t, 36); I('taiko', t, 0, 0, 1); I('taiko', t + 0.2, 0, 0, 1); I('taiko', t + 0.4, 0, 0, 1); L.fire(t + 0.1, 0.6); }),
    windTrail: c('rune', t => { L.dash(t); L.wind(t + 0.1, 1); }),
    stormSym: u('rune', t => { L.thunder(t, { pitch: 0.9 }); L.chain(t + 0.1, 3); L.thunder(t + 0.7, { pitch: 1 }); L.chain(t + 0.8, 4); L.thunder(t + 1.4, { pitch: 1.2 }); L.chain(t + 1.5, 5); }),
    giantChain: c('rune', t => { L.spikes(t, 5, { gap: 0.05 }); L.clank(t + 0.3); L.clank(t + 0.4); }),
    joyGift: c('rune', t => { L.tornado(t, 0.8); L.pull(t + 0.2, 0.5); L.hit(t + 0.8); }),
    dawnCycle: c('rune', t => { BASIC.tarotDraw(t); BASIC.tarotDraw(t + 0.1); L.heal(t + 0.15); L.shield(t + 0.3); }),
    whiteHorse: c('rune', t => { L.whoosh(t, 0.4); tn(t + 0.05, [700, 1100, 800], 0.3, { type: 'sawtooth', vol: 0.03, lp: 2000 }); L.heal(t + 0.3); L.slam(t + 0.45); }),
    nirvana: u('rune', t => { L.holy(t, 1.6); L.heal(t + 0.2); L.boom(t + 0.4); }),

    /* 塔羅 */
    tScepter: c('tarot', t => { L.slam(t); L.charge(t + 0.25, 0.3); L.wave(t + 0.55, 0.5); }),
    tGarden: c('tarot', t => { L.vines(t, 0.6); L.hearts(t + 0.4, 3); }),
    tGenesis: u('tarot', t => { BASIC.tarotShuffle(t); [72, 76, 79, 84, 88].forEach((m, k) => I('flute', t + 0.1 + k * 0.1, m, 0.3, 0.6)); L.dash(t + 0.6); }),
    tRevelation: c('tarot', t => { L.vanish(t); L.whoosh(t + 0.1, 0.3); BASIC.tarotDraw(t + 0.3); }),
    tCrown: u('tarot', t => { L.shield(t); L.holy(t, 0.8); L.holy(t + 0.7, 1.2); L.boom(t + 0.75); L.hearts(t + 1.4, 4); }),
    tIron: c('tarot', t => { L.clank(t); L.dash(t + 0.05); L.slam(t + 0.15); L.slam(t + 0.6); }),
    tHidden: c('tarot', t => { L.vanish(t); BASIC.tarotShuffle(t + 0.6); }),
    tVow: c('tarot', t => { L.slash(t); L.hearts(t + 0.1, 3); }),
    tReverse: u('tarot', t => { BASIC.tarotShuffle(t); L.vanish(t + 0.2); L.vortex(t + 0.3, 0.6); L.boom(t + 0.8); L.roar(t + 0.85, 48); }),
    tKarma: u('tarot', t => { L.clank(t); L.charge(t, 0.5); L.slam(t + 0.5, { big: true }); L.holy(t + 0.55, 1); L.shield(t + 0.9); }),
    tReaper: c('tarot', t => { L.blade(t, { pitch: 0.7 }); L.whoosh(t, 0.5); L.whoosh(t + 0.5, 0.5, { down: true }); L.blade(t + 0.9, { pitch: 0.7 }); }),
    tBalance: c('tarot', t => { L.shield(t); L.thunder(t + 0.15); L.zap(t + 0.2); }),
    tGallows: c('tarot', t => { L.clank(t); L.pull(t, 0.4); L.slash(t + 0.6); L.slash(t + 0.75); L.slash(t + 0.9, { big: true }); }),
    tBabel: u('tarot', t => { L.shield(t); L.earth(t + 0.1, 1); L.dark(t + 0.2, 1.4); L.fire(t + 0.4, 1.2); L.boom(t + 0.4, { big: true }); }),
    tEclipse: c('tarot', t => { L.dark(t, 0.8); L.fire(t + 0.1, 1); }),
    tStarJudge: c('tarot', t => { L.stars(t); L.meteor(t + 0.05, { big: true }); }),
    tSupernova: u('tarot', t => { L.timestop(t); L.resume(t + 1.5); L.boom(t + 1.7, { big: true }); L.shatter(t + 1.72); L.holy(t + 1.75, 1.2); }),
    tDoom: u('tarot', t => { L.timestop(t); L.dark(t + 0.2, 1.3); L.resume(t + 1.5); L.boom(t + 1.7, { big: true }); L.chain(t + 1.75, 5); }),

    /* 易經 */
    iSplit: c('iching', t => { L.slam(t); L.rocks(t + 0.35, 5); }),
    iShift: u('iching', t => { L.taiji(t); L.vortex(t + 0.1, 1.2); L.pull(t + 0.3, 0.8); L.slam(t + 1.2, { big: true }); }),
    iSteam: c('iching', t => { L.fire(t, 0.3); L.splash(t + 0.1); L.boom(t + 0.25); nz(t + 0.3, 1, { f: 'highpass', f0: 2500, f1: 5000, vol: 0.2 }); }),
    iDual: u('iching', t => { L.ice(t); L.ice(t + 0.2); L.shatter(t + 0.35); L.fire(t + 1, 1.4); L.boom(t + 1); }),
    iRush: c('iching', t => { L.dash(t); L.wind(t, 0.6); L.zap(t + 0.15); L.zap(t + 0.3); }),
    iThunder: u('iching', t => { L.tornado(t, 2); L.thunder(t + 0.3); L.chain(t + 0.8, 3); L.thunder(t + 1.4); }),
    iGravity: c('iching', t => { tn(t, [200, 50], 0.6, { type: 'sawtooth', vol: 0.08, lp: 600 }); L.poison(t + 0.1, 0.8); }),
    iSwamp: u('iching', t => { L.poison(t, 1.6); L.earth(t + 0.1, 0.8); L.slam(t + 0.15, { big: true }); }),
    iTwo: c('iching', t => { L.taiji(t); L.whoosh(t + 0.2, 0.5); }),
    iDayou: c('iching', t => { L.meteor(t); L.fire(t + 0.65, 0.5); }),
    iShi: c('iching', t => { L.earth(t, 0.4); L.shield(t); L.splash(t + 0.5); L.splash(t + 0.62); L.splash(t + 0.74); }),
    iFeng: c('iching', t => { L.zap(t); L.dash(t); L.fire(t + 0.15, 0.8); }),
    iJing: c('iching', t => { L.water(t, 0.8); L.wind(t, 1); }),
    iDaxu: c('iching', t => { L.whoosh(t, 0.35); L.slam(t + 0.35); tn(t + 0.4, [180, 60], 1, { type: 'sawtooth', vol: 0.06, lp: 500 }); }),
    iDaguo: c('iching', t => { L.tornado(t, 1.2); L.poison(t + 0.2, 0.8); }),
    iLiangyi: u('iching', t => { L.taiji(t); L.boom(t + 0.1); I('pad', t + 0.2, 50, 1.5, 0.8, { att: 0.2, cut: 1500 }); L.heal(t + 0.6); }),
    iTaishan: u('iching', t => { L.whoosh(t, 0.6, { down: true }); L.slam(t + 0.6, { big: true }); L.earth(t + 0.65, 1); }),
    iFengyu: u('iching', t => { L.tornado(t, 2); L.water(t + 0.2, 1.6); L.thunder(t + 0.8); }),

    /* 占星 */
    aResFire: c('astro', t => { L.fire(t, 1.2); I('bell', t, 79, 0.6, 0.3); }),
    aResWater: c('astro', t => { L.water(t, 1); I('bell', t, 74, 0.6, 0.3); }),
    aResAir: c('astro', t => { L.wind(t, 1.2); I('bell', t, 83, 0.6, 0.3); }),
    aResEarth: c('astro', t => { L.earth(t, 0.8); I('bell', t, 67, 0.6, 0.3); }),
    aRealmFire: u('astro', t => { L.fire(t, 2); L.boom(t + 0.2); L.boom(t + 0.9); L.boom(t + 1.5); }),
    aRealmWater: u('astro', t => { L.wave(t, 1.2); L.vortex(t + 0.4, 1.4); }),
    aRealmAir: u('astro', t => { L.tornado(t, 2); L.thunder(t + 0.5); L.thunder(t + 1.3, { pitch: 1.2 }); }),
    aRealmEarth: u('astro', t => { L.earth(t, 1.8); L.slam(t + 0.2, { big: true }); L.rocks(t + 0.9, 6); }),
    aSunMoon: c('astro', t => { L.whoosh(t, 0.4); L.blade(t + 0.35, { pitch: 1.2 }); L.whoosh(t + 0.6, 0.4, { down: true }); L.blade(t + 0.95, { pitch: 0.8 }); }),
    aNova: c('astro', t => { L.pull(t, 1); L.vortex(t, 1.2); L.whoosh(t + 0.9, 0.3); L.boom(t + 1.3, { big: true }); L.stars(t + 1.35); }),
    aTide: c('astro', t => { L.wave(t, 0.7); L.beam(t + 0.8, 0.5, { f: 180 }); L.chain(t + 0.85, 4); }),
    aVenusMars: c('astro', t => { for (let k = 0; k < 8; k++) tn(t + k * 0.06, [600, 1400], 0.12, { type: 'triangle', vol: 0.05, pan: k % 2 ? 0.6 : -0.6 }); L.hearts(t + 0.3, 4); }),
    aGreatConj: c('astro', t => { L.roar(t, 36); L.shield(t + 0.1); L.rocks(t + 0.4, 6); }),
    aMercGemini: c('astro', t => { L.vanish(t); L.ice(t + 0.4); L.shatter(t + 0.5); }),
    aPlutoScorp: c('astro', t => { L.beam(t, 0.4, { f: 150 }); L.beam(t + 0.15, 0.4, { f: 165 }); L.poison(t + 0.3, 0.7); }),
    aSunThrone: u('astro', t => { L.holy(t, 1.2); L.boom(t + 0.2, { big: true }); L.fire(t + 0.4, 1.6); }),
    aMoonTide: u('astro', t => { L.wave(t, 1); for (let k = 0; k < 10; k++) L.blade(t + 0.5 + k * 0.1, { pitch: 1 + (k % 3) * 0.1, pan: k % 2 ? 0.5 : -0.5 }); L.heal(t + 1.4); }),
    aNine: u('astro', t => { BASIC.astroLink(t); L.beam(t + 0.3, 1.8, { f: 260 }); L.beam(t + 0.3, 1.8, { f: 390 }); for (let k = 0; k < 6; k++) L.zap(t + 0.3 + k * 0.3, { pitch: 1.3 }); }),

    /* 干支 */
    gzHeEarth: c('ganzhi', t => { L.rocks(t, 5); L.slam(t + 0.2); }),
    gzHeMetal: c('ganzhi', t => { L.swords(t, 8, 0.04); L.clank(t + 0.6); L.clank(t + 0.8); }),
    gzHeWater: c('ganzhi', t => { L.wave(t, 0.7); }),
    gzHeWood: c('ganzhi', t => { L.spikes(t, 3, { gap: 0.04 }); L.spikes(t + 0.35, 3, { gap: 0.04 }); L.spikes(t + 0.7, 5, { gap: 0.04 }); L.vines(t, 1); }),
    gzHeFire: c('ganzhi', t => { L.meteor(t); L.fire(t + 0.65, 1); }),
    gzRatOx: c('ganzhi', t => { L.roar(t, 40); L.dash(t + 0.1); L.slam(t + 0.3); L.gold(t + 0.4, 5); }),
    gzTigerPig: c('ganzhi', t => { L.roar(t, 43); L.shield(t + 0.1); L.slam(t + 0.3); }),
    gzRabbitDog: c('ganzhi', t => { L.vanish(t); for (let k = 0; k < 4; k++) { L.fire(t + 0.2 + k * 0.15, 0.2); tn(t + 0.2 + k * 0.15, [500, 300], 0.15, { type: 'sawtooth', vol: 0.05, lp: 1500 }); } }),
    gzDragonRooster: c('ganzhi', t => { L.roar(t, 48); L.bird(t + 0.1, 2); L.chain(t + 0.3, 5); }),
    gzSnakeMonkey: c('ganzhi', t => { L.vanish(t); L.poison(t + 0.2, 1); }),
    gzHorseGoat: c('ganzhi', t => { L.heal(t); L.holy(t + 0.1, 0.8); }),
    gzSanWater: u('ganzhi', t => { L.wave(t, 1.2); L.water(t + 0.8, 1.2); }),
    gzSanWood: u('ganzhi', t => { L.vines(t, 1.5); for (let k = 0; k < 5; k++) L.spikes(t + 0.2 + k * 0.3, 2, { gap: 0.04 }); L.heal(t + 0.8); }),
    gzSanFire: u('ganzhi', t => { for (let k = 0; k < 10; k++) { L.bird(t + k * 0.13, 1); L.boom(t + 0.3 + k * 0.13); } L.fire(t + 0.3, 1.6); }),
    gzSanMetal: u('ganzhi', t => { L.swords(t, 12, 0.05); L.swords(t + 0.9, 8, 0.02); }),
    gzQiHeaven: u('ganzhi', t => { L.spikes(t, 6, { gap: 0.04 }); L.vines(t, 0.5); L.whoosh(t + 0.5, 0.3, { down: true }); L.slam(t + 0.8, { big: true }); L.slash(t + 1.5, { big: true }); L.swords(t + 1.5, 4, 0.03); }),
    gzQiEarth: u('ganzhi', t => { L.roar(t, 41); L.fire(t + 0.2, 1.8); L.vines(t + 0.3, 1); for (let k = 0; k < 5; k++) { L.bird(t + 0.6 + k * 0.2); L.boom(t + 0.8 + k * 0.2); } }),
    gzQiHuman: u('ganzhi', t => { L.wave(t, 0.7); L.bird(t + 0.9, 3); L.heal(t + 0.9); L.shield(t + 1.1); L.swords(t + 1.5, 6, 0.06); }),

    /* 煉金 */
    alPewter: c('alchemy', t => { L.shield(t); L.charge(t + 0.1, 0.45); L.hammer(t + 0.55); }),
    alSteel: c('alchemy', t => { for (let k = 0; k < 12; k++) { tn(t + k * 0.04, [3000, 1500], 0.06, { type: 'triangle', vol: 0.06, pan: rr(-0.6, 0.6) }); nz(t + k * 0.04, 0.04, { f: 'highpass', f0: 4000, vol: 0.1 }); } }),
    alBronze: c('alchemy', t => { L.clank(t); L.clank(t + 0.15); L.roar(t + 0.1, 36); L.shield(t + 0.3); }),
    alAmalgam: c('alchemy', t => { for (let k = 0; k < 6; k++) { tn(t + k * 0.14, [900 + k * 80, 400], 0.12, { vol: 0.1 }); L.splash(t + k * 0.14); } L.heal(t + 0.8); }),
    alLunar: c('alchemy', t => { I('bell', t, 81, 1, 0.4); L.freeze(t + 0.1); }),
    alElectrum: c('alchemy', t => { L.beam(t, 1.6, { f: 330 }); L.beam(t + 0.05, 1.6, { f: 220 }); L.stars(t + 0.1); }),
    alMidas: c('alchemy', t => { L.beam(t, 0.4, { f: 440 }); L.gold(t + 0.2, 8); }),
    alNigredo2: c('alchemy', t => { L.earth(t, 0.3); BASIC.alcAcid(t + 0.3); L.boom(t + 0.5); L.poison(t + 0.6, 1); }),
    alAlbedo2: c('alchemy', t => { L.heal(t); L.whoosh(t + 0.2, 0.4); L.holy(t + 0.2, 0.8); }),
    alCitrin2: c('alchemy', t => { L.pull(t, 0.6); L.gold(t + 0.3, 4); L.boom(t + 0.65); }),
    alRubedo2: c('alchemy', t => { for (let k = 0; k < 6; k++) { tn(t + k * 0.1, [500, 1200], 0.14, { type: 'triangle', vol: 0.06 }); L.fire(t + 0.15 + k * 0.1, 0.1); } }),
    alStone: u('alchemy', t => { L.heal(t); L.shield(t + 0.2); L.holy(t + 0.3, 1.4); L.boom(t + 0.4, { big: true }); L.gold(t + 0.5, 8); }),
    alNigredo3: u('alchemy', t => { L.dark(t, 1.8); L.poison(t + 0.1, 1.8); L.bird(t + 0.3, 3); }),
    alAlbedo3: u('alchemy', t => { L.holy(t, 1.6); L.bird(t + 0.1, 4); L.freeze(t + 0.3); L.heal(t + 0.8); }),
    alCitrin3: u('alchemy', t => { L.holy(t, 1.2); L.swords(t + 0.2, 8, 0.12); L.gold(t + 1.2, 6); }),
    alRubedo3: u('alchemy', t => { L.bird(t, 3); L.roar(t, 55); L.whoosh(t + 0.1, 0.8); L.fire(t + 0.2, 1.4); L.boom(t + 1.1, { big: true }); }),
    alOpus: u('alchemy', t => { L.slam(t); tn(t, [150, 60], 0.9, { type: 'sawtooth', vol: 0.08, lp: 500 }); L.pull(t + 0.1, 0.7); L.holy(t + 1, 1.2); L.gold(t + 1.1, 10); L.boom(t + 1.05); }),
    alWedding: u('alchemy', t => { [60, 64, 67, 72].forEach((m, k) => I('bell', t + k * 0.1, m + 12, 1.2, 0.4)); for (let k = 0; k < 6; k++) { if (k % 2) L.ice(t + 0.5 + k * 0.2); else L.fire(t + 0.5 + k * 0.2, 0.2); } L.heal(t + 0.3); })
  };
  // 給 c/u 用的一般命中(joyGift 收尾)
  L.hit = t => S.hit(t);

  /* 0.4.0 大招對拍:有載 sound-kit-casts.js 時,大招照特效那一招的演出時間表排「打到」,
     這一招原本的聲音(味道)放在第一爆;沒有載就照舊(開場 0.45 秒後接這招) */
  Object.keys(COMBOS).forEach(id => {
    const orig = COMBOS[id]; if (!orig._sc) return;
    COMBOS[id] = t => { const h = K.hooks && K.hooks.ultScore; if (!(h && h(id, t, SIG[orig._sc], orig._f))) orig(t); };
  });

  const ULTS = new Set(['earthDomain', 'blizzard', 'fateSpikes', 'ragnarok', 'berserk', 'stormSym', 'nirvana', 'tGenesis', 'tCrown', 'tReverse', 'tKarma', 'tBabel', 'tSupernova', 'tDoom', 'iShift', 'iDual', 'iThunder', 'iSwamp', 'iLiangyi', 'iTaishan', 'iFengyu', 'aRealmFire', 'aRealmWater', 'aRealmAir', 'aRealmEarth', 'aSunThrone', 'aMoonTide', 'aNine', 'gzSanWater', 'gzSanWood', 'gzSanFire', 'gzSanMetal', 'gzQiHeaven', 'gzQiEarth', 'gzQiHuman', 'alStone', 'alNigredo3', 'alAlbedo3', 'alCitrin3', 'alRubedo3', 'alOpus', 'alWedding']);

  // 流派招牌也開放出來試聽
  const SIGS = {};
  Object.keys(SIG).forEach(k => { SIGS['sig_' + k] = SIG[k]; SIGS['ult_' + k] = t => ULT[k](t); });

  /* 音量倍數:用 tools/check-loudness.mjs 量出來的(基本音效對齊 -24 dB,組合技 -17,大招 -15) */
  const DURM = /*DUR-START*/{alcPour:0.33,alcBurn:0.39,alcAcid:0.4,alcSpread:0.33,alcTransmute:1.52,tarotShuffle:0.29,tarotDraw:1.4,tarotMajor:2.09,tarotFinish:1.62,gzElWood:0.78,gzElFire:0.39,gzElEarth:1.08,gzElMetal:0.91,gzElWater:0.24,gzCycle:2.41,runeChip:0.07,runeGlow:1.87,runeStun:2.05,runeAfter:1.29,icTaiji:1.6,icTrigram:1.84,icChange:2.21,icYaoBolt:0.15,astroLink:1.5,astroOverheat:2.44,astroVent:0.52,astroMeteor:1.63,astroOrbit:1.76,sig_rune:1.5,ult_rune:1.72,sig_tarot:1.85,ult_tarot:1.95,sig_iching:1.02,ult_iching:1.53,sig_astro:1.59,ult_astro:1.96,sig_ganzhi:0.8,ult_ganzhi:1.55,sig_alchemy:0.25,ult_alchemy:1.96,goldRain:3.03,wealthField:2.18,earthDomain:2.59,absZero:1.36,frostSpike:1.32,blizzard:2.26,fateSpikes:2.56,fireChariot:1.32,sunShield:1.56,ragnarok:1.97,berserk:1.81,windTrail:1.59,stormSym:2.22,giantChain:1.19,joyGift:1.15,dawnCycle:1.92,whiteHorse:1.6,nirvana:2.39,tScepter:1.48,tGarden:1.94,tGenesis:1.86,tRevelation:1.86,tCrown:2.91,tIron:1.7,tHidden:1.72,tVow:1.68,tReverse:2.26,tKarma:2.36,tReaper:1.91,tBalance:1.38,tGallows:1.45,tBabel:2.4,tEclipse:2.1,tStarJudge:2.18,tSupernova:3.94,tDoom:3.19,iSplit:1.36,iShift:2.53,iSteam:1.49,iDual:2.61,iRush:0.87,iThunder:2.34,iGravity:1.06,iSwamp:1.93,iTwo:1.51,iDayou:1.8,iShi:1.26,iFeng:1.1,iJing:1.37,iDaxu:1.5,iDaguo:1.55,iLiangyi:2.58,iTaishan:2.58,iFengyu:2.13,aResFire:1.41,aResWater:1.53,aResAir:1.75,aResEarth:1.5,aRealmFire:2.94,aRealmWater:1.86,aRealmAir:2.25,aRealmEarth:2.73,aSunMoon:1.92,aNova:2.77,aTide:1.38,aVenusMars:2.06,aGreatConj:1.85,aMercGemini:1.41,aPlutoScorp:1.38,aSunThrone:2.32,aMoonTide:2.6,aNine:2.2,gzHeEarth:1.38,gzHeMetal:1.34,gzHeWater:1.03,gzHeWood:1.08,gzHeFire:1.77,gzRatOx:1.83,gzTigerPig:1.49,gzRabbitDog:0.97,gzDragonRooster:1.43,gzSnakeMonkey:1.38,gzHorseGoat:2.37,gzSanWater:2.17,gzSanWood:2.57,gzSanFire:3.02,gzSanMetal:1.98,gzQiHeaven:2.34,gzQiEarth:3.05,gzQiHuman:2.65,alPewter:1.63,alSteel:0.62,alBronze:1.28,alAmalgam:2.07,alLunar:1.82,alElectrum:1.42,alMidas:2.39,alNigredo2:1.78,alAlbedo2:2.23,alCitrin2:1.83,alRubedo2:0.9,alStone:2.77,alNigredo3:2.6,alAlbedo3:2.45,alCitrin3:2.88,alRubedo3:2.8,alOpus:3.3,alWedding:2.22}/*DUR-END*/;
  const LV = /*LV-START*/{alcPour:2.66,alcBurn:1.49,alcAcid:0.95,alcSpread:2.55,alcTransmute:0.95,tarotShuffle:4.18,tarotDraw:3.22,tarotMajor:1.04,tarotFinish:0.59,gzElWood:1.22,gzElFire:1.38,gzElEarth:0.45,gzElMetal:1.29,gzElWater:1.14,gzCycle:0.47,runeChip:2.93,runeGlow:1.23,runeStun:2.34,runeAfter:0.42,icTaiji:1.47,icTrigram:0.61,icChange:0.82,icYaoBolt:1.85,astroLink:1.49,astroOverheat:0.98,astroVent:1.01,astroMeteor:0.17,astroOrbit:1.81,sig_rune:1.03,ult_rune:0.47,sig_tarot:1.54,ult_tarot:1.93,sig_iching:1.45,ult_iching:1.49,sig_astro:1.55,ult_astro:1.74,sig_ganzhi:2,ult_ganzhi:1.72,sig_alchemy:2.04,ult_alchemy:2.53,goldRain:1.84,wealthField:1.82,earthDomain:0.64,absZero:1.43,frostSpike:1.4,blizzard:0.66,fateSpikes:0.65,fireChariot:0.49,sunShield:1.82,ragnarok:0.55,berserk:0.62,windTrail:1.83,stormSym:0.63,giantChain:1.63,joyGift:1.59,dawnCycle:1.82,whiteHorse:0.5,nirvana:0.59,tScepter:0.5,tGarden:2.03,tGenesis:0.64,tRevelation:2.23,tCrown:0.6,tIron:0.5,tHidden:2.21,tVow:1.39,tReverse:0.6,tKarma:0.64,tReaper:2.03,tBalance:0.76,tGallows:0.73,tBabel:0.61,tEclipse:1.87,tStarJudge:0.37,tSupernova:0.61,tDoom:0.52,iSplit:0.51,iShift:0.6,iSteam:0.39,iDual:0.6,iRush:2.59,iThunder:0.65,iGravity:2.55,iSwamp:0.61,iTwo:2.39,iDayou:0.39,iShi:0.72,iFeng:2.4,iJing:2.02,iDaxu:0.49,iDaguo:2.58,iLiangyi:0.63,iTaishan:0.62,iFengyu:0.66,aResFire:1.69,aResWater:1.8,aResAir:2.5,aResEarth:0.67,aRealmFire:0.52,aRealmWater:0.64,aRealmAir:0.64,aRealmEarth:0.6,aSunMoon:2.66,aNova:0.37,aTide:1.35,aVenusMars:2.66,aGreatConj:0.84,aMercGemini:1.37,aPlutoScorp:2.49,aSunThrone:0.61,aMoonTide:0.64,aNine:0.66,gzHeEarth:0.48,gzHeMetal:1.67,gzHeWater:1.43,gzHeWood:1.66,gzHeFire:0.4,gzRatOx:0.5,gzTigerPig:0.48,gzRabbitDog:2.72,gzDragonRooster:1.45,gzSnakeMonkey:2.74,gzHorseGoat:2.28,gzSanWater:0.63,gzSanWood:0.64,gzSanFire:0.52,gzSanMetal:0.65,gzQiHeaven:0.65,gzQiEarth:0.53,gzQiHuman:0.63,alPewter:0.47,alSteel:3.49,alBronze:0.99,alAmalgam:2.18,alLunar:2.77,alElectrum:1.63,alMidas:3.4,alNigredo2:0.4,alAlbedo2:2.17,alCitrin2:0.4,alRubedo2:3.51,alStone:0.61,alNigredo3:0.66,alAlbedo3:0.63,alCitrin3:0.63,alRubedo3:0.55,alOpus:0.6,alWedding:0.64}/*LV-END*/;

  const pri = {}, dur = {}, duck = {};
  Object.keys(COMBOS).forEach(k => { const ult = ULTS.has(k); pri[k] = 3; dur[k] = ult ? 2.4 : 1.4; duck[k] = ult ? [-6, 1.6] : [-3, 0.6]; });
  Object.keys(BASIC).forEach(k => { pri[k] = 2; dur[k] = 0.6; });
  Object.assign(dur, DURM);   // 量出來的長度蓋過估計
  K.define(Object.assign({}, BASIC, SIGS, COMBOS), LV, {}, { pri, dur, duck, vary: { runeChip: 1.2, alcPour: 0.8, tarotDraw: 0.6, icYaoBolt: 0.8 } });
  return { BASIC: Object.keys(BASIC), COMBOS: Object.keys(COMBOS), ULTS, SIGS: Object.keys(SIGS), L };
})();

if (typeof module !== 'undefined') module.exports = SoundKitSchools;
