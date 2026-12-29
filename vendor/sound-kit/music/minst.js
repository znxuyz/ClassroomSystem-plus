/* ============================================
   music/minst.js:配樂的樂器(sfx-library 2.0 配樂)
   ────────────────────────────────────────────
   每一種樂器都照真的發聲方式做,不是單純的電子波形:
     · 弓弦(小提琴、中提琴、大提琴、低音提琴、獨奏、二胡):好幾個人一起拉,
       每個人音準差一點、揉弦速度不同、揉弦晚一點才出來、有弓毛摩擦聲;
       長弓、跳弓、顫弓、重音、漸強、泛音、撥奏各有自己的起音與音色
     · 銅管(法國號、小號、長號、低音號):嘴唇起音時音高往上「推」進來,
       越用力越亮(音色跟著音量走),很大聲時有「破」的質感
     · 合唱:聲門脈衝 + 共振峰(母音 a / o / u / m),每一聲部好幾個人
     · 木管(長笛、尺八、竹笛、雙簧管、單簧管、低音管、杜杜克):氣聲、吹口雜音、
       尺八的滑音
     · 撥弦(豎琴、魯特琴、古箏、撥奏):Karplus-Strong 真的有一條弦在振動
     · 敲擊與鐘(鋼片琴、鐘琴、顫音琴、馬林巴、管鐘、音樂盒、水晶):模態合成
     · 管風琴、和聲墊、低嗡
     · 打擊樂(太鼓、定音鼓、大鼓、小鼓、通鼓、框鼓、手鼓、鈸、鑼、三角鐵、
       沙鈴、鈴鼓、鐵砧、木魚、時鐘、齒輪、電影式重擊、上揚)
     · 環境音(風、冰晶、熔岩、陰影低語、水、時鐘、沼澤、雨雷、書頁、星空、營火)
   每個音的函式把聲音「加」進軌道(立體聲緩衝),軌道最後再過自己的等化與共振體。
============================================ */
(function (root) {
  'use strict';
  const M = (typeof SfxMDSP !== 'undefined') ? SfxMDSP : require('./mdsp.js');
  const { TAU, mtof, SVF, Biquad, panLR } = M;
  const EXP = Math.exp, SIN = Math.sin, abs = Math.abs;

  /* 共用:polyBLEP 鋸齒(相位 0~1,dt = 每個樣本前進多少) */
  const blep = (t, dt) => { if (t < dt) { t /= dt; return t + t - t * t - 1; } if (t > 1 - dt) { t = (t - 1) / dt; return t * t + t + t + 1; } return 0; };

  /* 加進軌道:mono 緩衝 x 從 i0 開始、左右 pan */
  // 每個音最後 6 毫秒淡出到 0(不會在尾巴「喀」一聲)
  function tailFade(x, sr) { const f = Math.min(x.length, Math.floor((sr || 32000) * 0.006)); for (let i = 0; i < f; i++) x[x.length - 1 - i] *= i / f; }
  function put(tr, x, i0, g, pan) {
    tailFade(x, tr.buf.sr);
    const B = tr.buf, [gl, gr] = panLR(pan == null ? 0 : pan), n = Math.min(x.length, B.n - i0);
    for (let i = Math.max(0, -i0); i < n; i++) { const v = x[i] * g; B.L[i0 + i] += v * gl; B.R[i0 + i] += v * gr; }
  }
  function put2(tr, xl, xr, i0, g) {
    tailFade(xl, tr.buf.sr); tailFade(xr, tr.buf.sr);
    const B = tr.buf, n = Math.min(xl.length, B.n - i0);
    for (let i = Math.max(0, -i0); i < n; i++) { B.L[i0 + i] += xl[i] * g; B.R[i0 + i] += xr[i] * g; }
  }

  /* ═════════════ 弓弦 ═════════════ */
  // 不同聲部的預設:音量、亮度、揉弦、群奏寬度
  const BOW = {
    vln: { V: 5, spread: 9, vib: 16, vibR: 5.6, bright: 1, width: 0.55, noise: 0.05 },
    vla: { V: 4, spread: 8, vib: 14, vibR: 5.3, bright: 0.85, width: 0.45, noise: 0.045 },
    vc: { V: 4, spread: 7, vib: 13, vibR: 5.1, bright: 0.75, width: 0.4, noise: 0.04 },
    cb: { V: 3, spread: 6, vib: 8, vibR: 4.8, bright: 0.6, width: 0.3, noise: 0.03 },
    solo: { V: 1, spread: 0, vib: 22, vibR: 5.8, bright: 1, width: 0, noise: 0.06, solo: 1 },
    solovc: { V: 1, spread: 0, vib: 20, vibR: 5.3, bright: 0.8, width: 0, noise: 0.05, solo: 1 },
    erhu: { V: 1, spread: 0, vib: 34, vibR: 6.2, bright: 0.9, width: 0, noise: 0.07, solo: 1 },
    pad: { V: 4, spread: 12, vib: 5, vibR: 0.35, bright: 0.45, width: 0.8, noise: 0 },
    padwarm: { V: 5, spread: 14, vib: 4, vibR: 0.3, bright: 0.35, width: 0.9, noise: 0 }
  };
  function bowed(tr, n, C) {
    const P = Object.assign({}, BOW[tr.inst] || BOW.vln, tr.o.bow || {});
    const sr = C.sr, R = C.R, art = n.art || 'sus', v = n.v;
    let V = P.V; if (C.Q < 0.5) V = Math.max(1, Math.ceil(V / 2)); else if (C.Q < 0.9) V = Math.max(1, V - 1);
    const pad = tr.inst.startsWith('pad');
    // 起音 / 釋放(秒)
    let att, rel, dec = 0, stac = false;
    switch (art) {
      case 'stac': case 'spic': att = 0.014; rel = 0.09; stac = true; dec = 0.07 + 0.05 * (1 - v); break;
      case 'marc': att = 0.015; rel = 0.18; break;
      case 'trem': att = 0.04; rel = 0.2; break;
      case 'swell': att = Math.max(0.2, n.d * 0.7); rel = 0.35; break;
      case 'flaut': att = 0.18; rel = 0.4; break;
      default: att = pad ? 0.6 + 0.4 * (1 - v) : 0.06 + 0.22 * (1 - v) * (1 - v); rel = pad ? 1.2 : 0.32;
    }
    if (n.att != null) att = n.att;
    if (n.rel != null) rel = n.rel;
    const dur = stac ? Math.min(n.d, 0.22) : n.d;
    const len = Math.ceil((dur + rel * 5) * sr), on = Math.ceil(dur * sr);
    const xl = new Float32Array(len), xr = new Float32Array(len);
    const f0 = mtof(n.m), glide = n.from != null ? n.from - n.m : 0, gT = n.glideT || 0.07;
    for (let k = 0; k < V; k++) {
      const pos = V > 1 ? (k / (V - 1)) * 2 - 1 : 0;
      const det = pos * P.spread + R.bi() * 3;            // 音分
      const vR = P.vibR * (0.85 + 0.3 * R()), vD = P.vib * (0.7 + 0.6 * R()) * (art === 'flaut' ? 0.5 : 1), vDel = 0.12 + 0.25 * R();
      const vph = R() * TAU, drift = R.bi() * 2;
      let ph = R(), inc = 0, cents = 0;
      const toL = pos <= 0, wk = 1 - abs(pos) * 0.15, center = pos === 0, isFl = art === 'flaut', isTr = art === 'trem';
      const tremR = 12 + R() * 5, tph = R() * TAU;
      for (let i = 0; i < len; i++) {
        if ((i & 15) === 0) {
          const t = i / sr;
          const vibAmt = stac ? 0 : vD * Math.min(1, Math.max(0, (t - vDel) / 0.45));
          cents = det + drift * SIN(t * 0.7 + vph) + vibAmt * SIN(vph + TAU * vR * t);
          if (glide) cents += glide * 100 * Math.max(0, 1 - t / gT);
          if (P.solo && !stac && t < 0.06) cents -= 8 * (1 - t / 0.06);     // 獨奏起音的「找音」
          inc = f0 * Math.pow(2, cents / 1200) / sr;
        }
        const dt = inc > 0.45 ? 0.45 : inc;
        let s;
        if (isFl) s = 1 - 4 * abs(ph - 0.5);
        else { s = 2 * ph - 1; if (ph < dt) { const q = ph / dt; s -= q + q - q * q - 1; } else if (ph > 1 - dt) { const q = (ph - 1) / dt; s -= q * q + q + q + 1; } }
        ph += dt; if (ph >= 1) ph -= 1;
        if (isTr) s *= 0.55 + 0.45 * SIN(tph + TAU * tremR * i / sr);
        s *= wk;
        if (toL) xl[i] += s; else xr[i] += s;
        if (center) xr[i] += s;
      }
    }
    // 音量包絡與亮度(濾波器跟著弓的力道)
    const fl = new SVF(sr), fr = new SVF(sr), nzF = new SVF(sr).set(Math.min(7000, Math.max(2500, f0 * 6)), 1.2);
    const br = P.bright * (0.55 + 0.6 * v) * (stac ? 1.25 : 1) * (art === 'flaut' ? 0.5 : 1) * (n.bright || 1);
    const pk = art === 'marc' ? 1.35 : 1;
    let env = 0;
    const relK = EXP(-1 / (rel * sr));
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      if (i < on) {
        if (t < att) env = art === 'swell' ? Math.pow(t / att, 1.6) * (0.25 + 0.75) : (pad ? Math.pow(t / att, 1.4) : 1 - EXP(-4.5 * t / att)) * pk;
        else if (stac) env = EXP(-(t - att) / dec);
        else if (art === 'marc') env = 0.75 + (pk - 0.75) * EXP(-(t - att) / 0.12);
        else if (art === 'swell') env = 1;
        else env = 1;
        if (art === 'swell') env = 0.22 + 0.78 * Math.pow(Math.min(1, t / Math.max(0.05, dur)), 1.5);
      } else env *= relK;
      if ((i & 15) === 0) {
        const fc = f0 * (2 + 14 * br * (0.35 + 0.65 * Math.min(1, env))) + 700 * br;
        const fcc = Math.min(pad ? 2400 + 2600 * br : 12500, fc);
        fl.set(fcc, 0.6); fr.set(fcc, 0.6);
      }
      let a = fl.tick(xl[i]), b = fr.tick(xr[i]);
      // 弓毛摩擦聲:起音一下、長音一直有一點
      if (P.noise && i < on + rel * sr) {
        const bowE = (stac ? 0.9 * EXP(-t / 0.025) : 0.8 * EXP(-t / 0.05) + 0.25) * P.noise * (0.4 + v);
        nzF.tick(R.bi()); const nz = nzF.b * bowE;
        a += nz; b += nz;
      }
      xl[i] = a * env; xr[i] = b * env;
    }
    tailFade(xl, sr); tailFade(xr, sr);
    const g = Math.pow(v, 1.3) * 0.32 / Math.sqrt(V);
    const i0 = n.i0, [ll, lr] = panLR(n.pan != null ? n.pan : 0);
    // 群奏左右寬度:左群偏左、右群偏右
    const w = P.width, cl = ll * (1 + w * 0.5), cr = lr * (1 + w * 0.5);
    const B = tr.buf, N = Math.min(len, B.n - i0);
    for (let i = Math.max(0, -i0); i < N; i++) {
      const a = xl[i] * g, b = xr[i] * g;
      B.L[i0 + i] += a * cl + b * ll * (1 - w);
      B.R[i0 + i] += b * cr + a * lr * (1 - w);
    }
  }

  /* ═════════════ 撥弦:Karplus-Strong ═════════════ */
  const PLUCK = {
    harp: { bright: 0.22, t60: [3.6, 1.1], pos: 0.27, pick: 0.62, body: 0 },
    lute: { bright: 0.18, t60: [1.9, 0.7], pos: 0.14, pick: 0.55, body: 1 },
    guitar: { bright: 0.22, t60: [2.6, 0.9], pos: 0.16, pick: 0.55, body: 1 },
    pizz: { bright: 0.12, t60: [0.7, 0.28], pos: 0.2, pick: 0.7, body: 1 },
    guzheng: { bright: 0.35, t60: [2.8, 1.2], pos: 0.12, pick: 0.45, body: 0, yin: 1 },
    dulcimer: { bright: 0.4, t60: [2.2, 1.0], pos: 0.1, pick: 0.4, body: 0 },
    harpsi: { bright: 0.5, t60: [1.4, 0.6], pos: 0.08, pick: 0.3, body: 0 },
    kalimba: { modal: 1 }
  };
  function pluck(tr, n, C) {
    const P = Object.assign({}, PLUCK[tr.inst] || PLUCK.harp, tr.o.pluck || {});
    const sr = C.sr, R = C.R, f0 = mtof(n.m), v = n.v;
    // 低音長、高音短
    const u = Math.max(0, Math.min(1, (n.m - 36) / 60)), t60 = (P.t60[0] * (1 - u) + P.t60[1] * u) * (n.ring || 1);
    const len = Math.ceil(Math.min(t60 * 1.05, (n.damp ? n.d + 0.15 : 99)) * sr) + 8;
    const D0 = sr / f0, L = Math.max(2, Math.floor(D0)), sz = L + 64, buf = new Float32Array(sz);
    // 激發:噪音經過撥片低通 + 撥的位置梳狀
    const pick = P.pick + (1 - v) * 0.2; let s = 0;
    const tmp = new Float32Array(L);
    for (let i = 0; i < L; i++) { s = s * pick + R.bi() * (1 - pick); tmp[i] = s; }
    const pd = Math.max(1, Math.floor(L * P.pos));
    for (let i = 0; i < L; i++) buf[i] = tmp[i] - (i >= pd ? tmp[i - pd] : 0) * 0.85;
    const S = 0.5 + 0.48 * P.bright * (0.7 + 0.3 * v);
    const damp = Math.pow(10, -3 / (t60 * f0));
    const y = new Float32Array(len);
    let w = L, ap = 0, apIn = 0;
    const yin = P.yin && n.d > 0.35;
    for (let i = 0; i < len; i++) {
      let D = D0;
      if (yin) { const t = i / sr; if (t > 0.25) D = D0 / Math.pow(2, (14 * SIN(TAU * 5.2 * (t - 0.25)) * Math.min(1, (t - 0.25) * 3)) / 1200); }
      if (n.bend) { const t = i / sr; D = D / Math.pow(2, n.bend * Math.min(1, t / 0.12) / 12); }
      D = Math.min(sz - 3, Math.max(2, D));
      const di = D | 0, fr = D - di;
      let rd = w - di; if (rd < 0) rd += sz;
      const rd2 = rd - 1 < 0 ? rd - 1 + sz : rd - 1;
      const c = (1 - fr) / (1 + fr), xin = buf[rd];
      ap = c * (xin - ap) + apIn; apIn = xin;
      const val = (S * ap + (1 - S) * buf[rd2]) * damp;
      buf[w] = val; w++; if (w >= sz) w = 0;
      y[i] = val;
    }
    if (n.damp) { const off = Math.floor(n.d * sr); for (let i = off; i < len; i++) y[i] *= EXP(-(i - off) / (0.04 * sr)); }
    // 起音的指甲 / 撥片聲
    const cl = Math.floor(0.004 * sr), clf = new SVF(sr).set(Math.min(6000, f0 * 5), 0.7); for (let i = 0; i < cl && i < len; i++) y[i] += clf.tick(R.bi()) * 0.08 * (1 - i / cl) * v;
    for (let i = 0; i < 32 && i < len; i++) y[i] *= i / 32;
    put(tr, y, n.i0, Math.pow(v, 1.2) * 0.5, n.pan);
  }

  /* ═════════════ 模態:敲擊樂器、鐘 ═════════════ */
  const MODAL = {
    celesta: { r: [1, 2.0, 3.98, 8.2], a: [1, 0.08, 0.12, 0.03], t: [1.6, 0.6, 0.35, 0.12], click: 0.15, oct: 0 },
    glock: { r: [1, 2.76, 5.4, 8.93], a: [1, 0.35, 0.15, 0.06], t: [2.2, 0.9, 0.45, 0.25], click: 0.25 },
    vibes: { r: [1, 3.98, 9.9], a: [1, 0.22, 0.05], t: [3.2, 1.0, 0.4], click: 0.1, trem: 5.2 },
    marimba: { r: [1, 3.92, 9.2], a: [1, 0.3, 0.06], t: [0.7, 0.18, 0.06], click: 0.3, knock: 1 },
    xylo: { r: [1, 3.0, 6.2], a: [1, 0.3, 0.1], t: [0.4, 0.15, 0.06], click: 0.4, knock: 1 },
    tubular: { r: [0.5, 1, 1.19, 1.5, 2, 2.51, 2.99, 4.0], a: [0.5, 1, 0.45, 0.35, 0.6, 0.25, 0.18, 0.08], t: [5, 4.2, 3.2, 2.8, 2.4, 1.6, 1.2, 0.8], click: 0.2 },
    bigbell: { r: [0.5, 1, 1.183, 1.506, 2, 2.514, 2.662, 3.011, 4.166], a: [0.7, 1, 0.55, 0.3, 0.5, 0.25, 0.15, 0.18, 0.08], t: [9, 7, 5, 4, 3.5, 2.5, 2, 1.6, 1], click: 0.35 },
    musicbox: { r: [1, 5.93, 12.0], a: [1, 0.12, 0.04], t: [1.8, 0.3, 0.1], click: 0.2 },
    crystal: { r: [1, 2.32, 4.25, 6.63], a: [1, 0.25, 0.12, 0.05], t: [3.5, 1.8, 0.9, 0.5], click: 0.12, beat: 1.7 },
    kalimba: { r: [1, 5.4, 9.6], a: [1, 0.18, 0.05], t: [1.4, 0.2, 0.08], click: 0.3, knock: 0.6 },
    handpan: { r: [1, 2.0, 3.0, 4.4], a: [1, 0.5, 0.25, 0.08], t: [2.6, 1.6, 0.9, 0.4], click: 0.15, knock: 0.5 },
    santur: { r: [1, 2, 3, 4.02, 5.03], a: [1, 0.5, 0.33, 0.18, 0.1], t: [1.6, 1.1, 0.8, 0.5, 0.35], click: 0.35, beat: 2.3 },
    piano: { r: [1, 2.002, 3.006, 4.012, 5.02, 6.03], a: [1, 0.55, 0.3, 0.18, 0.1, 0.06], t: [3.2, 2.2, 1.5, 1.1, 0.8, 0.6], click: 0.12, felt: 1 }
  };
  function modal(tr, n, C) {
    const P = Object.assign({}, MODAL[tr.inst] || MODAL.celesta, tr.o.modal || {});
    const sr = C.sr, R = C.R, f0 = mtof(n.m), v = n.v;
    const hiK = Math.max(0.45, 1 - (n.m - 60) / 70);      // 高音衰減快一點
    const nm = C.Q < 0.5 ? Math.min(P.r.length, 3) : P.r.length;
    const tMax = Math.min(10, Math.max(...P.t.slice(0, nm)) * hiK * (n.ring || 1));
    const len = Math.ceil((n.damp ? Math.min(tMax, n.d + 0.25) : tMax) * sr);
    const y = new Float32Array(len), y2 = P.beat ? new Float32Array(len) : null;
    for (let k = 0; k < nm; k++) {
      const f = f0 * P.r[k] * (1 + R.bi() * 0.0015); if (f > sr * 0.45) continue;
      const a = P.a[k] * (k ? (0.6 + 0.7 * v) : 1), dk = EXP(-1 / (P.t[k] * hiK * (n.ring || 1) * sr));
      const w = TAU * f / sr, cw = Math.cos(w), sw = Math.sin(w);
      let re = Math.cos(R() * TAU) * 0, im = 1, amp = a;
      // 旋轉相量:每個樣本乘上 e^{iw}
      re = 0; im = 1;
      for (let i = 0; i < len; i++) {
        const nr = re * cw - im * sw; im = re * sw + im * cw; re = nr;
        y[i] += im * amp; amp *= dk;
        if ((i & 1023) === 1023) { const m = Math.sqrt(re * re + im * im); re /= m; im /= m; }
      }
      if (y2 && k < 2) {
        const f2 = f * (1 + P.beat / f), w2 = TAU * f2 / sr, c2 = Math.cos(w2), s2 = Math.sin(w2); let r2 = 0, i2 = 1, a2 = a * 0.5;
        for (let i = 0; i < len; i++) { const nr = r2 * c2 - i2 * s2; i2 = r2 * s2 + i2 * c2; r2 = nr; y2[i] += i2 * a2; a2 *= dk; }
      }
    }
    if (y2) for (let i = 0; i < len; i++) y[i] += y2[i];
    // 槌子:一點點寬頻 + 木頭敲擊
    const cl = Math.floor(0.006 * sr), nz = new SVF(sr).set(Math.min(9000, f0 * 4), 0.8);
    for (let i = 0; i < cl && i < len; i++) y[i] += nz.tick(R.bi()) * P.click * (1 - i / cl) * (0.5 + v);
    if (P.knock) { const kn = new SVF(sr).set(Math.min(3000, f0 * 1.5), 1.5), kl = Math.floor(0.03 * sr); for (let i = 0; i < kl && i < len; i++) { kn.tick(R.bi()); y[i] += kn.b * P.knock * 0.5 * EXP(-i / (0.006 * sr)) * v; } }
    if (P.felt) { const lp = new SVF(sr).set(Math.min(9000, f0 * (3 + 6 * v)), 0.6); for (let i = 0; i < len; i++) y[i] = lp.tick(y[i]) * 1.2; }
    if (P.trem) for (let i = 0; i < len; i++) y[i] *= 0.75 + 0.25 * SIN(TAU * P.trem * i / sr);
    // 很短的起音淡入(不要「喀」)
    for (let i = 0; i < 48 && i < len; i++) y[i] *= i / 48;
    if (n.damp) { const off = Math.floor(n.d * sr); for (let i = off; i < len; i++) y[i] *= EXP(-(i - off) / (0.05 * sr)); }
    put(tr, y, n.i0, Math.pow(v, 1.2) * 0.28, n.pan);
  }

  /* ═════════════ 銅管 ═════════════ */
  const BRASS = {
    horn: { V: 2, K: 5.5, base: 1.4, scoop: 22, vib: 4, att: 0.06, rel: 0.22, blat: 0.9 },
    tpt: { V: 2, K: 10, base: 1.8, scoop: 18, vib: 7, att: 0.03, rel: 0.15, blat: 0.8 },
    tbn: { V: 2, K: 7, base: 1.4, scoop: 20, vib: 3, att: 0.04, rel: 0.2, blat: 0.75 },
    tuba: { V: 1, K: 3.5, base: 1.1, scoop: 15, vib: 2, att: 0.06, rel: 0.25, blat: 0.85 },
    soloHorn: { V: 1, K: 5.8, base: 1.4, scoop: 26, vib: 6, att: 0.07, rel: 0.25, blat: 0.9 },
    muted: { V: 2, K: 5, base: 1.6, scoop: 10, vib: 3, att: 0.02, rel: 0.12, blat: 1 }
  };
  function brass(tr, n, C) {
    const P = Object.assign({}, BRASS[tr.inst] || BRASS.horn, tr.o.brass || {});
    const sr = C.sr, R = C.R, v = n.v, f0 = mtof(n.m);
    let V = P.V; if (C.Q < 0.5) V = 1;
    const art = n.art || 'sus';
    const stac = art === 'stac', marc = art === 'marc' || art === 'sfz';
    const att = n.att != null ? n.att : (stac ? 0.015 : P.att * (1.3 - 0.6 * v)), rel = stac ? 0.08 : P.rel;
    const dur = stac ? Math.min(n.d, 0.2) : n.d;
    const len = Math.ceil((dur + rel * 4) * sr), on = Math.ceil(dur * sr);
    const x = new Float32Array(len);
    for (let k = 0; k < V; k++) {
      const det = (V > 1 ? (k ? 5 : -5) : 0) + R.bi() * 2, vph = R() * TAU, vR = 4.8 + R(), sc = P.scoop * (0.7 + 0.6 * R()) * (1.2 - v * 0.4);
      let ph = R(), inc = 0;
      for (let i = 0; i < len; i++) {
        if ((i & 15) === 0) {
          const t = i / sr;
          let c = det - sc * EXP(-t / 0.035);
          if (n.d > 0.6 && !stac) c += P.vib * Math.min(1, Math.max(0, (t - 0.3) / 0.5)) * SIN(vph + TAU * vR * t);
          if (n.from != null) c += (n.from - n.m) * 100 * Math.max(0, 1 - t / 0.08);
          inc = f0 * Math.pow(2, c / 1200) / sr;
        }
        const dt = Math.min(0.45, inc);
        x[i] += 2 * ph - 1 - blep(ph, dt);
        ph += dt; if (ph >= 1) ph -= 1;
      }
    }
    const f = new SVF(sr), nzF = new SVF(sr).set(Math.min(6000, f0 * 3), 1);
    const relK = EXP(-1 / (rel * sr)), K = P.K * (n.bright || 1);
    const peak = marc ? 1.45 : 1, sfz = art === 'sfz';
    let env = 0;
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      if (i < on) {
        if (t < att) env = Math.pow(t / att, 1.2) * peak;
        else if (stac) env = peak * EXP(-(t - att) / 0.1);
        else if (marc) env = (sfz ? 0.45 : 0.8) + (peak - (sfz ? 0.45 : 0.8)) * EXP(-(t - att) / (sfz ? 0.1 : 0.15));
        else if (art === 'swell') env = 0.3 + 0.7 * Math.pow(Math.min(1, t / Math.max(0.1, dur)), 1.4);
        else env = 1;
        if (sfz && t > 0.35) env = Math.min(1.1, env + (t - 0.35) * 0.9 / Math.max(0.2, dur - 0.35));
      } else env *= relK;
      if ((i & 15) === 0) {
        const e = Math.min(1.4, env), fc = f0 * (P.base + K * Math.pow(e, 1.5) * (0.35 + 0.75 * v));
        f.set(Math.min(9500, fc), 0.75);
      }
      let s = f.tick(x[i]);
      // 很用力時:嘴唇的「破」(飽和)
      if (v > P.blat * 0.9) s = Math.tanh(s * (1 + (v - P.blat * 0.9) * 6 * Math.min(1, env))) * 0.9;
      // 起音的氣聲
      if (t < 0.08) { nzF.tick(R.bi()); s += nzF.b * 0.12 * EXP(-t / 0.02) * v; }
      x[i] = s * env;
    }
    put(tr, x, n.i0, Math.pow(v, 1.4) * 0.3 / Math.sqrt(V), n.pan);
  }

  /* ═════════════ 木管 ═════════════ */
  const WIND = {
    flute: { h: [1, 0.38, 0.16, 0.07, 0.03], breath: 0.06, vib: 14, vibR: 5.1, att: 0.07, chiff: 0.12 },
    altoflute: { h: [1, 0.32, 0.12, 0.05], breath: 0.1, vib: 12, vibR: 4.8, att: 0.1, chiff: 0.1 },
    shaku: { h: [1, 0.4, 0.18, 0.08, 0.04], breath: 0.22, vib: 18, vibR: 4.5, att: 0.12, chiff: 0.18, meri: 70 },
    dizi: { h: [1, 0.4, 0.2, 0.1, 0.05], breath: 0.07, vib: 20, vibR: 5.6, att: 0.04, chiff: 0.15, buzz: 1 },
    whistle: { h: [1, 0.1, 0.03], breath: 0.06, vib: 10, vibR: 5.8, att: 0.03, chiff: 0.1 },
    ocarina: { h: [1, 0.08], breath: 0.04, vib: 9, vibR: 5, att: 0.05, chiff: 0.08 },
    panflute: { h: [1, 0.15, 0.05], breath: 0.16, vib: 8, vibR: 5, att: 0.05, chiff: 0.2 }
  };
  function wind(tr, n, C) {
    const P = Object.assign({}, WIND[tr.inst] || WIND.flute, tr.o.wind || {});
    const sr = C.sr, R = C.R, v = n.v, f0 = mtof(n.m);
    const att = n.att != null ? n.att : P.att * (1.4 - 0.6 * v), rel = 0.12, art = n.art || 'sus';
    const dur = art === 'stac' ? Math.min(n.d, 0.16) : n.d;
    const len = Math.ceil((dur + rel * 4) * sr), on = Math.ceil(dur * sr);
    const y = new Float32Array(len);
    const vph = R() * TAU, vR = P.vibR * (0.9 + 0.2 * R()), bpF = new SVF(sr).set(Math.min(8000, f0 * 2.1), 2.2), chF = new SVF(sr).set(Math.min(9000, f0 * 3), 0.9);
    const bz = P.buzz ? new SVF(sr).set(3200, 4) : null, airF = new SVF(sr).set(4500, 0.7);
    let ph = R(), inc = 0, env = 0, jit = 0;
    const relK = EXP(-1 / (rel * sr)), h = P.h;
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      if ((i & 15) === 0) {
        jit = jit * 0.97 + R.bi() * 0.6;
        let c = (art === 'stac' ? 0 : P.vib * Math.min(1, Math.max(0, (t - 0.22) / 0.4)) * SIN(vph + TAU * vR * t)) + jit;
        if (P.meri && n.d > 0.3) c -= P.meri * EXP(-t / 0.08);
        if (n.from != null) c += (n.from - n.m) * 100 * Math.max(0, 1 - t / 0.09);
        if (n.bendEnd && t > dur - 0.25 && t < dur) c += n.bendEnd * 100 * ((t - (dur - 0.25)) / 0.25);
        inc = TAU * f0 * Math.pow(2, c / 1200) / sr;
      }
      if (i < on) env = t < att ? 1 - EXP(-4 * t / att) : (art === 'swell' ? 0.35 + 0.65 * Math.min(1, t / dur) : 1); else env *= relK;
      let s = 0; for (let k = 0; k < h.length; k++) s += h[k] * SIN(ph * (k + 1));
      ph += inc; if (ph > TAU * 1000) ph -= TAU * 1000;
      // 氣聲:在音高附近的窄帶噪音 + 寬一點的嘶
      bpF.tick(R.bi()); airF.tick(R.bi()); let b = bpF.b * P.breath * 2.5 + airF.h * P.breath * 0.5;
      // 吹口雜音(起音)
      if (t < 0.06) { chF.tick(R.bi()); b += chF.b * P.chiff * EXP(-t / 0.015) * 3; }
      let o = (s * (0.85 + 0.25 * v) + b) * env;
      if (bz) { bz.tick(o); o += bz.b * 0.35; }
      y[i] = o;
    }
    put(tr, y, n.i0, Math.pow(v, 1.2) * 0.22, n.pan);
  }
  // 簧管:雙簧管 / 單簧管 / 低音管 / 杜杜克(源頭 + 共振峰在軌道上)
  const REED = {
    oboe: { pw: 0.28, sq: 0, K: 5, vib: 12, att: 0.04, breath: 0.03 },
    clar: { pw: 0.5, sq: 1, K: 3.5, vib: 3, att: 0.05, breath: 0.03 },
    bassclar: { pw: 0.5, sq: 1, K: 2.6, vib: 2, att: 0.06, breath: 0.04 },
    bassoon: { pw: 0.22, sq: 0.3, K: 3.4, vib: 8, att: 0.05, breath: 0.035 },
    duduk: { pw: 0.5, sq: 0.6, K: 2.4, vib: 16, att: 0.12, breath: 0.08, bend: 1 },
    accordion: { pw: 0.35, sq: 0.4, K: 5, vib: 0, att: 0.03, breath: 0.01, det: 11 }
  };
  function reed(tr, n, C) {
    const P = Object.assign({}, REED[tr.inst] || REED.oboe, tr.o.reed || {});
    const sr = C.sr, R = C.R, v = n.v, f0 = mtof(n.m), art = n.art || 'sus';
    const att = P.att * (1.3 - 0.5 * v), rel = 0.1, dur = art === 'stac' ? Math.min(n.d, 0.16) : n.d;
    const len = Math.ceil((dur + rel * 4) * sr), on = Math.ceil(dur * sr);
    const y = new Float32Array(len), f = new SVF(sr), nzF = new SVF(sr).set(Math.min(5000, f0 * 2), 1.5);
    const vph = R() * TAU;
    const voices = P.det ? [-P.det, 0, P.det] : [0];
    const phs = voices.map(() => R()), incs = voices.map(() => 0);
    let env = 0; const relK = EXP(-1 / (rel * sr));
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      if ((i & 15) === 0) {
        let c = P.vib * Math.min(1, Math.max(0, (t - 0.25) / 0.4)) * SIN(vph + TAU * 5.3 * t);
        if (P.bend && n.d > 0.35) c -= 40 * EXP(-t / 0.1);
        if (n.from != null) c += (n.from - n.m) * 100 * Math.max(0, 1 - t / 0.09);
        for (let k = 0; k < voices.length; k++) incs[k] = f0 * Math.pow(2, (c + voices[k]) / 1200) / sr;
        const e = Math.min(1, env); f.set(Math.min(8000, f0 * (1.4 + P.K * (0.3 + 0.7 * e) * (0.5 + 0.6 * v))), 0.7);
      }
      let s = 0;
      for (let k = 0; k < voices.length; k++) {
        const ph = phs[k], dt = Math.min(0.45, incs[k]);
        let saw = 2 * ph - 1 - blep(ph, dt);
        let sq = (ph < P.pw ? 1 : -1) + blep(ph, dt) - blep((ph + 1 - P.pw) % 1, dt);
        s += saw * (1 - P.sq) + sq * P.sq * 0.8;
        phs[k] = ph + dt >= 1 ? ph + dt - 1 : ph + dt;
      }
      if (i < on) env = t < att ? 1 - EXP(-4 * t / att) : (art === 'stac' ? EXP(-(t - att) / 0.08) : 1); else env *= relK;
      nzF.tick(R.bi());
      y[i] = (f.tick(s / voices.length) + nzF.b * P.breath * 2) * env;
    }
    put(tr, y, n.i0, Math.pow(v, 1.25) * 0.26, n.pan);
  }

  /* ═════════════ 合唱 ═════════════ */
  function choir(tr, n, C) {
    const sr = C.sr, R = C.R, v = n.v, f0 = mtof(n.m), art = n.art || 'sus';
    let V = tr.o.voices || 5; if (C.Q < 0.5) V = 2; else if (C.Q < 0.9) V = Math.max(2, V - 2);
    const att = n.att != null ? n.att : (art === 'stac' ? 0.03 : 0.22 + 0.25 * (1 - v)), rel = art === 'stac' ? 0.15 : 0.55;
    const dur = art === 'stac' ? Math.min(n.d, 0.3) : n.d;
    const len = Math.ceil((dur + rel * 3) * sr), on = Math.ceil(dur * sr);
    const xl = new Float32Array(len), xr = new Float32Array(len);
    for (let k = 0; k < V; k++) {
      const pos = V > 1 ? (k / (V - 1)) * 2 - 1 : 0, det = pos * 9 + R.bi() * 4, vR = 5 + R() * 1.2, vD = 18 + R() * 14, vph = R() * TAU;
      let ph = R(), inc = 0, jit = 0, lp = 0;
      const lpk = EXP(-TAU * Math.min(9000, f0 * 9) / sr);
      const toL = pos <= 0;
      for (let i = 0; i < len; i++) {
        if ((i & 15) === 0) {
          const t = i / sr; jit = jit * 0.95 + R.bi() * 1.5;
          let c = det + jit + vD * Math.min(1, Math.max(0, (t - 0.2) / 0.5)) * SIN(vph + TAU * vR * t);
          if (n.from != null) c += (n.from - n.m) * 100 * Math.max(0, 1 - t / 0.12);
          inc = f0 * Math.pow(2, c / 1200) / sr;
        }
        const dt = Math.min(0.45, inc);
        const s = 2 * ph - 1 - blep(ph, dt); ph += dt; if (ph >= 1) ph -= 1;
        lp = lp * lpk + s * (1 - lpk);      // 聲門的頻譜斜率
        const o = lp + R.bi() * 0.05;       // 氣息
        if (toL) xl[i] += o; else xr[i] += o;
        if (pos === 0) xr[i] += o;
      }
    }
    let env = 0; const relK = EXP(-1 / (rel * sr));
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      if (i < on) env = t < att ? Math.pow(t / att, 1.3) : (art === 'stac' ? EXP(-(t - att) / 0.15) : art === 'swell' ? 0.3 + 0.7 * Math.min(1, t / dur) : 1); else env *= relK;
      xl[i] *= env; xr[i] *= env;
    }
    put2(tr, xl, xr, n.i0, Math.pow(v, 1.2) * 0.5 / Math.sqrt(V));
  }

  /* ═════════════ 管風琴、和聲墊、低嗡 ═════════════ */
  const ORGAN = {
    organ: { h: [[0.5, 0.6], [1, 1], [2, 0.55], [3, 0.25], [4, 0.3], [6, 0.08], [8, 0.1]], att: 0.08, chiff: 0.05 },
    flueorgan: { h: [[1, 1], [2, 0.3], [4, 0.12]], att: 0.12, chiff: 0.08 },
    reedorgan: { h: [[1, 1], [2, 0.5], [3, 0.4], [4, 0.25], [5, 0.2], [6, 0.12]], att: 0.05, chiff: 0.02 },
    glasspad: { h: [[1, 1], [2, 0.12], [3.01, 0.15], [5.02, 0.05]], att: 1.2, chiff: 0, slow: 1 },
    drone: { h: [[1, 1], [2, 0.45], [3, 0.2], [4, 0.1]], att: 2, chiff: 0, slow: 1 },
    sine: { h: [[1, 1]], att: 0.05, chiff: 0 }
  };
  function organ(tr, n, C) {
    const P = Object.assign({}, ORGAN[tr.inst] || ORGAN.organ, tr.o.organ || {});
    const sr = C.sr, R = C.R, v = n.v, f0 = mtof(n.m);
    const att = n.att != null ? n.att : P.att, rel = P.slow ? 1.4 : 0.25;
    const len = Math.ceil((n.d + rel * 3) * sr), on = Math.ceil(n.d * sr);
    const y = new Float32Array(len);
    const hs = C.Q < 0.5 ? P.h.slice(0, 3) : P.h;
    for (const [r, a] of hs) {
      const f = f0 * r * (1 + R.bi() * 0.0008); if (f > sr * 0.45) continue;
      const w = TAU * f / sr, cw = Math.cos(w), sw = Math.sin(w); let re = 0, im = 1;
      const wobR = P.slow ? 0.2 + R() * 0.3 : 0, wph = R() * TAU;
      for (let i = 0; i < len; i++) {
        const nr = re * cw - im * sw; im = re * sw + im * cw; re = nr;
        y[i] += im * a * (wobR ? 0.8 + 0.2 * SIN(wph + TAU * wobR * i / sr) : 1);
        if ((i & 1023) === 1023) { const m = Math.sqrt(re * re + im * im); re /= m; im /= m; }
      }
    }
    let env = 0; const relK = EXP(-1 / (rel * sr)), ch = new SVF(sr).set(Math.min(8000, f0 * 4), 1.2);
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      if (i < on) env = t < att ? Math.pow(t / att, P.slow ? 1.5 : 1) : 1; else env *= relK;
      let s = y[i] * env;
      if (P.chiff && t < 0.1) { ch.tick(R.bi()); s += ch.b * P.chiff * 4 * EXP(-t / 0.025); }
      y[i] = s;
    }
    put(tr, y, n.i0, Math.pow(v, 1.1) * 0.18, n.pan);
  }

  /* ═════════════ 打擊樂 ═════════════ */
  // 小工具:衰減的正弦(可以掉音高)
  function boomSine(y, sr, i0, f0, f1, tau, a, ph0, fall) {
    let ph = ph0 || 0; const len = y.length;
    for (let i = i0; i < len; i++) {
      const t = (i - i0) / sr, f = f1 + (f0 - f1) * EXP(-t / (fall || 0.04));
      ph += TAU * f / sr; y[i] += SIN(ph) * a * EXP(-t / tau);
      if (t > tau * 7) break;
    }
  }
  function noiseHit(y, sr, i0, R, type, fc, q, tau, a, len) {
    const f = new SVF(sr).set(fc, q || 0.8), N = Math.min(y.length, i0 + Math.ceil((len || tau * 6) * sr));
    for (let i = i0; i < N; i++) { const t = (i - i0) / sr; const lp = f.tick(R.bi()); const o = type === 'bp' ? f.b : type === 'hp' ? f.h : lp; y[i] += o * a * EXP(-t / tau); }
  }
  function modesHit(y, sr, i0, list, R) {
    for (const [f, a, tau] of list) {
      if (f > sr * 0.45) continue;
      const w = TAU * f / sr, cw = Math.cos(w), sw = Math.sin(w); let re = 0, im = 1, amp = a; const dk = EXP(-1 / (tau * sr)), N = Math.min(y.length, i0 + Math.ceil(tau * 7 * sr));
      for (let i = i0; i < N; i++) { const nr = re * cw - im * sw; im = re * sw + im * cw; re = nr; y[i] += im * amp; amp *= dk; }
    }
  }
  const DRUM = {
    taiko(y, sr, R, v, p) { const f = (p || 62) * (0.95 + 0.1 * R()); boomSine(y, sr, 0, f * 2.4, f, 0.42, 1, 0, 0.025); boomSine(y, sr, 0, f * 3.2, f * 1.62, 0.12, 0.35, 1, 0.02); noiseHit(y, sr, 0, R, 'bp', 700, 0.9, 0.025, 0.9 * v); noiseHit(y, sr, 0, R, 'lp', 220, 0.7, 0.09, 0.7); return 1.6; },
    taikoKa(y, sr, R, v) { modesHit(y, sr, 0, [[1850, 0.8, 0.03], [2900, 0.4, 0.02], [4300, 0.2, 0.015]], R); noiseHit(y, sr, 0, R, 'bp', 2500, 1.2, 0.01, 0.8); return 0.25; },
    odaiko(y, sr, R, v) { boomSine(y, sr, 0, 110, 41, 0.75, 1, 0, 0.05); boomSine(y, sr, 0, 150, 68, 0.2, 0.3, 0.5, 0.03); noiseHit(y, sr, 0, R, 'lp', 400, 0.7, 0.12, 0.8); noiseHit(y, sr, 0, R, 'bp', 600, 1, 0.03, 0.5 * v); return 2.6; },
    timp(y, sr, R, v, p) { const f = mtof(p || 45); modesHit(y, sr, 0, [[f, 1, 1.6], [f * 1.504, 0.55, 0.9], [f * 1.993, 0.35, 0.7], [f * 2.44, 0.18, 0.45], [f * 2.9, 0.1, 0.3]], R); noiseHit(y, sr, 0, R, 'lp', 500, 0.8, 0.04, 0.6 * v); boomSine(y, sr, 0, f * 1.6, f, 0.25, 0.4, 0, 0.03); return 3.5; },
    bassdrum(y, sr, R, v) { boomSine(y, sr, 0, 75, 40, 0.65, 1, 0, 0.05); noiseHit(y, sr, 0, R, 'lp', 260, 0.7, 0.18, 0.8); noiseHit(y, sr, 0, R, 'bp', 500, 1, 0.03, 0.3 * v); return 2.4; },
    snare(y, sr, R, v) { modesHit(y, sr, 0, [[195, 0.7, 0.07], [330, 0.4, 0.05], [520, 0.2, 0.03]], R); noiseHit(y, sr, 0, R, 'bp', 4200, 0.6, 0.12 + 0.05 * v, 0.9); noiseHit(y, sr, 0, R, 'hp', 7000, 0.7, 0.05, 0.4); return 0.7; },
    snareSoft(y, sr, R, v) { modesHit(y, sr, 0, [[210, 0.4, 0.05], [350, 0.2, 0.03]], R); noiseHit(y, sr, 0, R, 'bp', 3600, 0.6, 0.09, 0.6); return 0.5; },
    tom(y, sr, R, v, p) { const f = p || 110; boomSine(y, sr, 0, f * 1.8, f, 0.28, 1, 0, 0.03); noiseHit(y, sr, 0, R, 'bp', f * 6, 1, 0.02, 0.5 * v); return 1.1; },
    frame(y, sr, R, v, p) { const f = p || 105; boomSine(y, sr, 0, f * 1.5, f, 0.22, 1, 0, 0.02); noiseHit(y, sr, 0, R, 'bp', 1400, 0.9, 0.018, 0.7 * v); return 0.9; },
    frameSlap(y, sr, R, v) { noiseHit(y, sr, 0, R, 'bp', 2300, 1, 0.025, 1); modesHit(y, sr, 0, [[420, 0.4, 0.05], [890, 0.2, 0.03]], R); return 0.3; },
    dum(y, sr, R, v) { boomSine(y, sr, 0, 160, 92, 0.3, 1, 0, 0.02); noiseHit(y, sr, 0, R, 'lp', 900, 0.8, 0.02, 0.4); return 1.0; },
    tek(y, sr, R, v) { modesHit(y, sr, 0, [[720, 0.6, 0.04], [1520, 0.4, 0.025]], R); noiseHit(y, sr, 0, R, 'bp', 3500, 1.4, 0.012, 0.8); return 0.25; },
    crash(y, sr, R, v, p) { const T = (p || 2.6) * (0.8 + 0.4 * v); const L = []; for (let k = 0; k < 16; k++) L.push([300 + Math.pow(R(), 1.6) * 7500, 0.05 + 0.08 * R(), T * (0.3 + 0.7 * R())]); modesHit(y, sr, 0, L, R); noiseHit(y, sr, 0, R, 'hp', 3200, 0.6, T * 0.45, 1.1, T * 3); noiseHit(y, sr, 0, R, 'bp', 6500, 0.5, 0.08, 0.6); return T * 3; },
    ride(y, sr, R, v) { const L = []; for (let k = 0; k < 10; k++) L.push([2000 + R() * 6000, 0.06, 0.5 + R()]); modesHit(y, sr, 0, L, R); noiseHit(y, sr, 0, R, 'hp', 6000, 0.7, 0.25, 0.5, 1.2); return 2; },
    hat(y, sr, R, v, p) { noiseHit(y, sr, 0, R, 'hp', 7500, 0.7, p === 'open' ? 0.25 : 0.035, 0.8); modesHit(y, sr, 0, [[6200, 0.08, 0.04], [8300, 0.06, 0.03]], R); return p === 'open' ? 1.2 : 0.2; },
    tamtam(y, sr, R, v) { const L = []; for (let k = 0; k < 22; k++) L.push([55 + Math.pow(R(), 1.8) * 1100, 0.05 + 0.06 * R(), 3 + R() * 4]); const n = y.length, tmp = new Float32Array(n); modesHit(tmp, sr, 0, L, R); for (let i = 0; i < n; i++) { const t = i / sr; y[i] += tmp[i] * (1 - EXP(-t / 0.35)); } noiseHit(y, sr, 0, R, 'lp', 300, 0.7, 0.2, 0.5); noiseHit(y, sr, 0, R, 'bp', 3000, 0.4, 2.2, 0.08, 8); return 9; },
    gong(y, sr, R, v, p) { const f = p || 90; modesHit(y, sr, 0, [[f, 1, 4], [f * 1.47, 0.4, 3], [f * 2.09, 0.3, 2.4], [f * 2.56, 0.2, 2], [f * 3.31, 0.12, 1.4]], R); noiseHit(y, sr, 0, R, 'lp', 400, 0.7, 0.05, 0.5); return 7; },
    triangle(y, sr, R, v) { modesHit(y, sr, 0, [[1760, 0.6, 2.4], [4750, 0.35, 1.6], [7900, 0.2, 1]], R); return 4; },
    shaker(y, sr, R, v) { noiseHit(y, sr, 0, R, 'bp', 6500, 0.9, 0.03, 0.9, 0.08); return 0.12; },
    tamb(y, sr, R, v) { noiseHit(y, sr, 0, R, 'bp', 7000, 0.8, 0.06, 0.6, 0.2); modesHit(y, sr, 0, [[5400, 0.15, 0.12], [7700, 0.1, 0.1], [9600, 0.08, 0.08]], R); return 0.4; },
    anvil(y, sr, R, v, p) { const f = p || 920; modesHit(y, sr, 0, [[f, 0.8, 1.2], [f * 2.76, 0.5, 0.7], [f * 5.4, 0.3, 0.35], [f * 8.9, 0.15, 0.2]], R); noiseHit(y, sr, 0, R, 'hp', 3000, 0.8, 0.006, 1.5); return 2.5; },
    woodblock(y, sr, R, v, p) { const f = p || 1100; modesHit(y, sr, 0, [[f, 1, 0.06], [f * 2.3, 0.3, 0.03]], R); noiseHit(y, sr, 0, R, 'bp', f * 2, 1.5, 0.004, 0.6); return 0.2; },
    tick(y, sr, R, v) { noiseHit(y, sr, 0, R, 'bp', 3800, 3, 0.004, 1.5); modesHit(y, sr, 0, [[3100, 0.3, 0.015]], R); return 0.06; },
    tock(y, sr, R, v) { noiseHit(y, sr, 0, R, 'bp', 1500, 3, 0.006, 1.5); modesHit(y, sr, 0, [[1240, 0.35, 0.025]], R); return 0.08; },
    gear(y, sr, R, v) { for (let k = 0; k < 4; k++) { const o = Math.floor((k * 0.028 + R() * 0.006) * sr); if (o < y.length) { const tmp = new Float32Array(y.length - o); modesHit(tmp, sr, 0, [[1400 + R() * 900, 0.4, 0.04], [3400 + R() * 1500, 0.3, 0.02]], R); noiseHit(tmp, sr, 0, R, 'bp', 2600, 1.2, 0.005, 0.8); for (let i = 0; i < tmp.length; i++) y[o + i] += tmp[i] * (1 - k * 0.15); } } return 0.25; },
    boom(y, sr, R, v) { boomSine(y, sr, 0, 90, 30, 1.1, 1, 0, 0.12); noiseHit(y, sr, 0, R, 'lp', 180, 0.7, 0.4, 0.9); noiseHit(y, sr, 0, R, 'bp', 900, 0.7, 0.05, 0.5); return 4; },
    thunder(y, sr, R, v) { const n = y.length, f = new SVF(sr).set(160, 0.7); let w = 0; for (let i = 0; i < n; i++) { const t = i / sr; w = w * 0.999 + R.bi() * 0.04; f.set(140 + 260 * EXP(-t / 0.4), 0.7); const s = f.tick(R.bi() * 1.4); y[i] += s * (EXP(-t / 1.6) * (0.6 + 0.4 * Math.max(0, Math.sin(t * 7.3) + w))) ; } noiseHit(y, sr, 0, R, 'bp', 2200, 0.6, 0.12, 0.6); return 6; },
    rimclick(y, sr, R, v) { noiseHit(y, sr, 0, R, 'bp', 2800, 2, 0.008, 1); modesHit(y, sr, 0, [[1650, 0.4, 0.02]], R); return 0.1; },
    clap(y, sr, R, v) { for (const d of [0, 0.011, 0.022]) { const o = Math.floor(d * sr), tmp = new Float32Array(Math.floor(0.12 * sr)); noiseHit(tmp, sr, 0, R, 'bp', 1600, 1, d === 0.022 ? 0.05 : 0.008, 1); for (let i = 0; i < tmp.length && o + i < y.length; i++) y[o + i] += tmp[i]; } return 0.3; },
    stomp(y, sr, R, v) { boomSine(y, sr, 0, 120, 52, 0.28, 1, 0, 0.03); noiseHit(y, sr, 0, R, 'lp', 600, 0.8, 0.05, 0.6); noiseHit(y, sr, 0, R, 'bp', 1800, 1, 0.012, 0.4); return 1.2; }
  };
  // 鼓的單擊先算好存起來(同一個樂段裡同一種鼓、同一個音高、差不多的力道,各留 3 個版本輪流用)
  function drumShot(type, p, v, C) {
    const sr = C.sr, R = C.R, vb = v >= 0.9 ? 1 : v >= 0.7 ? 0.8 : v >= 0.5 ? 0.6 : v >= 0.3 ? 0.4 : 0.25;
    const k = type + '|' + p + '|' + vb;
    const cache = C.dcache || (C.dcache = new Map());
    let arr = cache.get(k); if (!arr) cache.set(k, arr = []);
    if (arr.length < 3) {
      let y = new Float32Array(Math.ceil(({ crash: 8, tamtam: 10, gong: 8, timp: 5, thunder: 7, boom: 5, odaiko: 3.5, triangle: 4, anvil: 2.5 }[type] || 2.2) * sr));
      DRUM[type](y, sr, R, vb, p);
      if (vb < 0.85) { const lp = new SVF(sr).set(1200 + 9000 * vb * vb, 0.6); for (let i = 0; i < y.length; i++) y[i] = y[i] * 0.4 + lp.tick(y[i]) * 0.6; }
      for (let i = 0; i < 24 && i < y.length; i++) y[i] *= i / 24;
      // 去掉很小聲的尾巴
      let pk = 0; for (let i = 0; i < y.length; i++) { const a = abs(y[i]); if (a > pk) pk = a; }
      let last = y.length - 1; const thr = pk * 0.0005; while (last > 0 && abs(y[last]) < thr) last--;
      y = y.slice(0, Math.min(y.length, last + 64));
      arr.push(y);
    }
    return { y: arr[Math.floor(R() * arr.length)], k: v / vb };
  }
  function drum(tr, n, C) {
    const type = n.drum || tr.o.drum || tr.inst;
    if (!DRUM[type]) return;
    const p = n.p != null ? n.p : (type === 'timp' ? n.m : tr.o.p);
    const { y, k } = drumShot(type, p, n.v, C);
    const B = tr.buf, i0 = n.i0, [gl, gr] = panLR(n.pan == null ? 0 : n.pan), g = Math.pow(n.v, 1.5) * (tr.o.hit || 0.5) * (k > 1 ? 1 : 1), N = Math.min(y.length, B.n - i0);
    for (let i = Math.max(0, -i0); i < N; i++) { const v = y[i] * g; B.L[i0 + i] += v * gl; B.R[i0 + i] += v * gr; }
  }
  // 滾奏(定音鼓、小鼓、鈸):很多小擊,漸強
  function roll(tr, n, C) {
    const sr = C.sr, R = C.R, type = n.drum || tr.o.drum || tr.inst, rate = n.rate || (type === 'snare' ? 22 : type === 'timp' ? 16 : 18);
    const cnt = Math.max(1, Math.floor(n.d * rate));
    for (let k = 0; k < cnt; k++) {
      const u = k / Math.max(1, cnt - 1);
      const v = n.v * (n.cresc ? 0.25 + 0.75 * Math.pow(u, 1.3) : n.dim ? 1 - 0.7 * u : 0.8 + 0.2 * R()) * (0.85 + 0.3 * R());
      drum(tr, { i0: n.i0 + Math.floor((k / rate + R.bi() * 0.004) * sr), v: Math.min(1, v), m: n.m, p: n.p, pan: n.pan, drum: type }, C);
    }
    if (n.end) drum(tr, { i0: n.i0 + Math.floor(n.d * sr), v: Math.min(1, n.v * 1.1), m: n.m, p: n.p, pan: n.pan, drum: type }, C);
  }
  // 鈸的漸強(用軟槌滾)與反轉鈸(往上吸進下一拍)
  function swell(tr, n, C) {
    const sr = C.sr, R = C.R, len = Math.ceil(n.d * sr), y = new Float32Array(len + Math.ceil(1.5 * sr));
    const L = []; for (let k = 0; k < (C.Q < 0.5 ? 6 : 14); k++) L.push([500 + Math.pow(R(), 1.5) * 7000, 0.08 * (0.5 + R()), 1.5 + R()]);
    const ex = new Float32Array(y.length), hp = new SVF(sr).set(2500, 0.6);
    for (let i = 0; i < y.length; i++) { const t = i / sr, e = i < len ? Math.pow(t / n.d, n.kind === 'rev' ? 3 : 2) : EXP(-(t - n.d) / (n.kind === 'rev' ? 0.05 : 0.6)); hp.tick(R.bi()); ex[i] = hp.h * e; }
    // 金屬的共鳴:用激發去打模態
    for (const [f, a, tau] of L) {
      const w = TAU * f / sr, cw = Math.cos(w), sw = Math.sin(w), dk = EXP(-1 / (tau * sr)); let re = 0, im = 0;
      for (let i = 0; i < y.length; i++) { const nr = (re * cw - im * sw) * dk + ex[i] * 0.02; im = (re * sw + im * cw) * dk; re = nr; y[i] += im * a; }
    }
    for (let i = 0; i < y.length; i++) y[i] += ex[i] * 0.5;
    if (n.kind === 'riser') { // 上揚:噪音往上掃 + 音高往上
      const f = new SVF(sr); let ph = 0;
      for (let i = 0; i < len; i++) { const u = i / len; f.set(300 * Math.pow(30, u), 3); f.tick(R.bi()); ph += TAU * (110 * Math.pow(8, u)) / sr; y[i] = f.b * Math.pow(u, 2) * 1.2 + SIN(ph) * 0.15 * Math.pow(u, 3); }
    }
    put(tr, y, n.i0, Math.pow(n.v, 1.2) * 0.5, n.pan);
  }

  /* ═════════════ 環境音 ═════════════ */
  function amb(tr, n, C) {
    const sr = C.sr, R = C.R, type = n.amb || tr.o.amb, len = Math.ceil(n.d * sr);
    const xl = new Float32Array(len), xr = new Float32Array(len);
    const fadeIO = i => Math.min(1, i / (1.5 * sr), (len - i) / (1.5 * sr));
    const windLayer = (lo, hi, rate, g, q) => {
      for (const [x, s] of [[xl, 1], [xr, 2]]) {
        const f = new SVF(sr); let w = R(), tgt = R();
        for (let i = 0; i < len; i++) {
          if ((i & 255) === 0) { if (R() < rate * 256 / sr) tgt = R(); w += (tgt - w) * 0.02; f.set(lo + (hi - lo) * w, q || 1.4); }
          f.tick(R.bi()); x[i] += f.b * g * (0.6 + 0.4 * w) * fadeIO(i);
        }
      }
    };
    const pings = (count, fLo, fHi, tau, g) => { for (let k = 0; k < count; k++) { const o = Math.floor(R() * Math.max(1, len - tau * sr * 4)), f = fLo * Math.pow(fHi / fLo, R()); const tmp = new Float32Array(Math.ceil(tau * 5 * sr)); modesHit(tmp, sr, 0, [[f, 1, tau], [f * 2.32, 0.3, tau * 0.5]], R); const p = R() * 2 - 1, [gl, gr] = panLR(p); for (let i = 0; i < tmp.length && o + i < len; i++) { xl[o + i] += tmp[i] * g * gl; xr[o + i] += tmp[i] * g * gr; } } };
    const crackles = (rate, g, fc) => { const f = new SVF(sr).set(fc || 3000, 1); for (let i = 0; i < len; i++) { f.tick(R.bi()); if (R() < rate / sr) { const a = g * (0.3 + R()), d = Math.floor((0.002 + R() * 0.01) * sr), p = R() * 2 - 1, [gl, gr] = panLR(p); for (let j = 0; j < d && i + j < len; j++) { const e = EXP(-j / (d * 0.3)), s = R.bi() * a * e; xl[i + j] += s * gl; xr[i + j] += s * gr; } } } };
    const rumble = (fc, g) => { for (const x of [xl, xr]) { const f = new SVF(sr).set(fc, 0.7); let b = 0; for (let i = 0; i < len; i++) { b = (b + 0.02 * R.bi()) / 1.02; x[i] += f.tick(b * 3) * g * fadeIO(i); } } };
    const bubbles = (rate, fLo, fHi, g) => { for (let i = 0; i < len; i += Math.ceil(sr / 50)) { if (R() < rate / 50) { const f = fLo * Math.pow(fHi / fLo, R()), d = Math.floor((0.02 + R() * 0.05) * sr), p = R() * 1.6 - 0.8, [gl, gr] = panLR(p); let ph = 0; for (let j = 0; j < d && i + j < len; j++) { const t = j / sr; ph += TAU * f * (1 + t * 12) / sr; const s = SIN(ph) * EXP(-t / 0.02) * g; xl[i + j] += s * gl; xr[i + j] += s * gr; } } } };
    switch (type) {
      case 'forest': windLayer(300, 1400, 0.4, 0.35); windLayer(2500, 6000, 0.8, 0.06, 0.8); break;
      case 'ice': windLayer(500, 2600, 0.5, 0.3, 2); pings(Math.ceil(n.d * 0.9 * C.Q + 1), 2400, 6500, 1.4, 0.05); break;
      case 'lava': rumble(110, 0.6); bubbles(3, 90, 260, 0.25); crackles(4, 0.05, 2000); break;
      case 'shadow': windLayer(180, 700, 0.25, 0.4, 1.8); rumble(70, 0.3); break;
      case 'water': windLayer(200, 900, 0.15, 0.35, 0.8); bubbles(1.5, 600, 1600, 0.12); break;
      case 'clock': { const T = n.beat || 0.5; for (let t = 0, k = 0; t < n.d; t += T, k++) { const tmp = new Float32Array(Math.floor(0.12 * sr)); (k % 2 ? DRUM.tock : DRUM.tick)(tmp, sr, R, 0.5); const o = Math.floor(t * sr); for (let i = 0; i < tmp.length && o + i < len; i++) { xl[o + i] += tmp[i] * 0.05; xr[o + i] += tmp[i] * 0.045; } } rumble(90, 0.12); break; }
      case 'marsh': windLayer(250, 900, 0.3, 0.2, 1.2); bubbles(4, 180, 600, 0.18); break;
      case 'storm': windLayer(400, 2000, 0.8, 0.35, 1); { const f = new SVF(sr).set(6000, 0.5); for (let i = 0; i < len; i++) { f.tick(R.bi()); const s = f.h * 0.06 * fadeIO(i); xl[i] += s; xr[i] += s * 0.9; } } break;
      case 'archive': windLayer(200, 600, 0.1, 0.12, 0.9); crackles(1.2, 0.04, 4000); break;
      case 'cosmos': pings(Math.ceil(n.d * 1.2 * C.Q + 1), 1200, 5000, 2.5, 0.04); windLayer(800, 3000, 0.2, 0.08, 3); break;
      case 'fire': crackles(14, 0.09, 2500); rumble(160, 0.15); { const f = new SVF(sr).set(900, 0.6); for (let i = 0; i < len; i++) { f.tick(R.bi()); const s = f.b * 0.05 * fadeIO(i); xl[i] += s; xr[i] += s; } } break;
      case 'room': windLayer(150, 500, 0.1, 0.1, 0.8); break;
    }
    put2(tr, xl, xr, n.i0, n.v * 0.6);
  }

  /* ═════════════ 軌道上的處理(共振體、母音、等化) ═════════════ */
  const BODY = {
    vln: [['hp', 170, 0.7], ['peak', 480, 1.1, 2.5], ['peak', 1150, 1.5, -2.5], ['peak', 2900, 1, 2.5], ['highshelf', 7500, 0.7, -5]],
    vla: [['hp', 120, 0.7], ['peak', 380, 1.1, 2.5], ['peak', 1200, 1.5, -2], ['peak', 2400, 1, 1.5], ['highshelf', 6000, 0.7, -5]],
    vc: [['hp', 55, 0.7], ['peak', 230, 1, 2.5], ['peak', 1300, 1.4, -2], ['peak', 2200, 1, 1], ['highshelf', 5000, 0.7, -6]],
    cb: [['hp', 32, 0.7], ['peak', 110, 1, 2], ['lp', 3200, 0.7]],
    solo: [['hp', 190, 0.7], ['peak', 520, 1.2, 3], ['peak', 1100, 1.6, -2], ['peak', 3000, 1.1, 3], ['highshelf', 8000, 0.7, -5]],
    solovc: [['hp', 60, 0.7], ['peak', 260, 1.1, 3], ['peak', 1300, 1.4, -2.5], ['peak', 2500, 1, 2], ['highshelf', 5500, 0.7, -6]],
    erhu: [['hp', 220, 0.7], ['peak', 750, 2, 6], ['peak', 1600, 1.5, 3], ['peak', 3200, 2, 2], ['highshelf', 6000, 0.7, -4]],
    pad: [['hp', 90, 0.7], ['highshelf', 5000, 0.7, -6]],
    padwarm: [['hp', 60, 0.7], ['peak', 350, 0.8, 1.5], ['highshelf', 3500, 0.7, -8]],
    horn: [['hp', 60, 0.7], ['peak', 380, 0.9, 2.5], ['peak', 1800, 1.2, -2], ['highshelf', 4000, 0.7, -5]],
    soloHorn: [['hp', 70, 0.7], ['peak', 420, 0.9, 2.5], ['peak', 1800, 1.2, -1.5], ['highshelf', 4500, 0.7, -4]],
    tpt: [['hp', 160, 0.7], ['peak', 1250, 0.9, 3], ['peak', 2600, 1.2, 1], ['highshelf', 7000, 0.7, -4]],
    tbn: [['hp', 60, 0.7], ['peak', 520, 0.9, 2.5], ['peak', 1400, 1, 1], ['highshelf', 5000, 0.7, -5]],
    tuba: [['hp', 30, 0.7], ['peak', 220, 0.9, 2.5], ['lp', 2600, 0.7]],
    muted: [['hp', 200, 0.7], ['peak', 1700, 2.5, 7], ['peak', 3400, 2, 2], ['lp', 6000, 0.7]],
    oboe: [['hp', 220, 0.7], ['peak', 1100, 2, 6], ['peak', 2900, 2, 3], ['highshelf', 6000, 0.7, -3]],
    clar: [['hp', 130, 0.7], ['peak', 1500, 1.5, 2], ['highshelf', 5000, 0.7, -5]],
    bassclar: [['hp', 50, 0.7], ['peak', 300, 1, 2], ['peak', 1400, 1.5, 1.5], ['highshelf', 3500, 0.7, -6]],
    bassoon: [['hp', 50, 0.7], ['peak', 480, 1.5, 4], ['peak', 1200, 2, 2.5], ['highshelf', 3500, 0.7, -5]],
    duduk: [['hp', 140, 0.7], ['peak', 620, 2, 7], ['peak', 1400, 1.8, 2], ['highshelf', 3800, 0.7, -6]],
    accordion: [['hp', 160, 0.7], ['peak', 900, 1, 2], ['peak', 2500, 1.5, 1.5], ['highshelf', 6000, 0.7, -4]],
    lute: [['hp', 75, 0.7], ['peak', 200, 1.2, 3], ['peak', 2500, 1.5, 2], ['highshelf', 6000, 0.7, -3]],
    guitar: [['hp', 70, 0.7], ['peak', 110, 1.5, 3], ['peak', 220, 1.2, 2], ['peak', 3000, 1.5, 1.5]],
    pizz: [['hp', 60, 0.7], ['peak', 260, 1, 3], ['highshelf', 4500, 0.7, -4]],
    harp: [['hp', 50, 0.7], ['peak', 280, 1, 1.5], ['highshelf', 3800, 0.7, -6]],
    guzheng: [['hp', 90, 0.7], ['peak', 450, 1, 2], ['peak', 3200, 1.5, 1], ['highshelf', 6000, 0.7, -6]],
    dulcimer: [['hp', 120, 0.7], ['highshelf', 5000, 0.7, -6]], harpsi: [['hp', 90, 0.7], ['peak', 2500, 1, -2], ['highshelf', 6000, 0.7, -6]],
    celesta: [['hp', 200, 0.7]], glock: [['hp', 400, 0.7], ['highshelf', 9000, 0.7, -4]], piano: [['hp', 40, 0.7], ['peak', 250, 1, 1.5]],
    organ: [['hp', 30, 0.7], ['highshelf', 4000, 0.7, -3]],
    choir: null
  };
  // 母音(女聲 f / 男聲 m)
  const VOW = {
    f: { a: [[850, 110, 1], [1250, 120, 0.6], [2900, 300, 0.5], [3500, 300, 0.25]], o: [[520, 90, 1], [920, 100, 0.5], [2800, 300, 0.3], [3400, 300, 0.1]], u: [[350, 70, 1], [800, 90, 0.3], [2800, 300, 0.12]], m: [[280, 60, 1], [1200, 200, 0.06], [2500, 250, 0.03]], e: [[480, 80, 1], [1900, 120, 0.4], [2900, 160, 0.25]] },
    m: { a: [[680, 90, 1], [1100, 100, 0.6], [2700, 300, 0.4], [3300, 300, 0.15]], o: [[450, 70, 1], [800, 80, 0.5], [2700, 300, 0.28], [3300, 300, 0.08]], u: [[310, 60, 1], [720, 70, 0.3], [2600, 300, 0.1]], m: [[230, 50, 1], [1100, 200, 0.05], [2300, 250, 0.02]], e: [[400, 70, 1], [1700, 110, 0.35], [2600, 150, 0.2]] }
  };
  function vowelize(s, sex, vowel, from) {
    const F = (VOW[sex] || VOW.f)[vowel] || VOW.f.a;
    from = from || 0;
    for (const ch of ['L', 'R']) {
      const x = s[ch], y = new Float32Array(x.length), tmp = new Float32Array(x.length);
      for (const [f, bw, g] of F) { tmp.set(x); new Biquad(s.sr, 'bp', f, f / bw).run(tmp, from); const k = g * 2.2; for (let i = from; i < x.length; i++) y[i] += tmp[i] * k; }
      for (let i = from; i < x.length; i++) y[i] += x[i] * 0.03;
      s[ch] = y;
    }
    M.eqChain(s, [['hp', sex === 'm' ? 80 : 160, 0.7], ['highshelf', 7000, 0.7, -3]], from);
  }
  // 每種樂器的基準音量(tools/music/inst-cal.mjs 量的:同樣力度的一段旋律一樣大聲)
  const IG = /*IG-START*/{vln:0.693,vla:0.873,vc:0.885,cb:0.637,solo:0.345,solovc:0.384,erhu:0.31,pad:1.512,padwarm:1.236,harp:2.101,lute:1.687,guitar:1.409,pizz:3.491,guzheng:1.495,dulcimer:1.556,harpsi:1.851,celesta:0.82,glock:0.666,vibes:0.802,marimba:1.079,xylo:1.469,tubular:0.376,bigbell:0.294,musicbox:0.756,crystal:0.549,kalimba:0.834,handpan:0.612,santur:0.605,piano:0.406,horn:0.865,tpt:0.831,tbn:1.382,tuba:1.103,soloHorn:0.869,muted:0.882,flute:0.912,altoflute:0.989,shaku:0.945,dizi:0.837,whistle:0.965,ocarina:1.026,panflute:1.005,oboe:0.885,clar:0.844,bassclar:0.875,bassoon:2.352,duduk:1.866,accordion:5.111,organ:0.927,flueorgan:1.206,reedorgan:0.954,glasspad:2.767,drone:4.909,sine:1.237,choir:0.881,taiko:1.302,taikoKa:3.459,odaiko:1.469,timp:0.361,bassdrum:1.204,snare:2.371,snareSoft:4.995,tom:1.326,frame:1.641,frameSlap:5.735,dum:1.272,tek:4.71,crash:0.829,ride:2.887,hat:11.429,tamtam:1.427,gong:0.265,triangle:0.327,shaker:9.638,tamb:7.236,anvil:0.436,woodblock:2.535,tick:11.94,tock:10.375,gear:3.639,boom:1.128,thunder:4.069,rimclick:8.892,clap:7.261,stomp:1.685}/*IG-END*/;
  function postTrack(tr) {
    const kind = KIND[tr.inst];
    const ig = IG[tr.o.drum || tr.inst];
    const from = Math.max(0, (tr.first || 0) - 64);
    if (ig && ig !== 1) { const B = tr.buf; for (let i = from; i < B.n; i++) { B.L[i] *= ig; B.R[i] *= ig; } }
    if (kind === 'choir') vowelize(tr.buf, tr.o.sex || 'f', tr.o.vowel || 'a', from);
    const body = tr.o.body === false ? null : (tr.o.body || BODY[tr.inst]);
    if (body) M.eqChain(tr.buf, body, from);
    if (tr.o.eq) M.eqChain(tr.buf, tr.o.eq, from);
  }

  /* ═════════════ 樂器表 ═════════════ */
  const KIND = {};
  ['vln', 'vla', 'vc', 'cb', 'solo', 'solovc', 'erhu', 'pad', 'padwarm'].forEach(k => KIND[k] = 'bowed');
  ['harp', 'lute', 'guitar', 'pizz', 'guzheng', 'dulcimer', 'harpsi'].forEach(k => KIND[k] = 'pluck');
  Object.keys(MODAL).forEach(k => KIND[k] = 'modal');
  Object.keys(BRASS).forEach(k => KIND[k] = 'brass');
  Object.keys(WIND).forEach(k => KIND[k] = 'wind');
  Object.keys(REED).forEach(k => KIND[k] = 'reed');
  Object.keys(ORGAN).forEach(k => KIND[k] = 'organ');
  KIND.choir = 'choir';
  Object.keys(DRUM).forEach(k => KIND[k] = 'drum');
  KIND.perc = 'drum'; KIND.cym = 'drum'; KIND.amb = 'amb'; KIND.fx = 'fx';
  const FN = { bowed, pluck, modal, brass, wind, reed, organ, choir };
  function play(tr, n, C) {
    const kind = KIND[tr.inst];
    if (n.roll) return roll(tr, n, C);
    if (n.swell || tr.inst === 'fx') return swell(tr, Object.assign({ kind: n.kind || 'swell' }, n), C);
    if (kind === 'drum') return drum(tr, n, C);
    if (kind === 'amb') return amb(tr, n, C);
    // 撥奏(弦樂聲部的 pizz 記號)
    if (kind === 'bowed' && n.art === 'pizz') return pluck(Object.assign({}, tr, { inst: 'pizz', o: tr.o }), n, C);
    const f = FN[kind]; if (f) f(tr, n, C);
  }

  const INST = { KIND, IG, play, postTrack, DRUM, BOW, BRASS, WIND, REED, MODAL, PLUCK, ORGAN };
  if (typeof module !== 'undefined' && module.exports) module.exports = INST;
  else root.SfxMInst = INST;
})(typeof self !== 'undefined' ? self : this);
