/* ============================================
   sound-kit-casts.js:施放方式的聲音 + 大招對拍(擴充包,0.4.0 新)
   ────────────────────────────────────────────
   要先載 sound-kit.js;想讓大招對拍,也要載 sound-kit-schools.js(順序不拘)。

   1. 施放方式(參考 MOBA、手遊常見的出手方式,每一種一個聲音家族):
      彈射、分裂、陷阱(放下/踩到)、持續光束、標記後引爆、蓄力重擊(集氣/放開分三段)、
      躍起砸地、穿身突刺、屏障牆、吸入、迴旋鏢(出去/回來)、連段(第幾段越來越重)、
      一般「發射」和「打中」照屬性加味道(火、冰、雷、聖、暗、毒、風、土、水、物理)。
      一招 = 出手(cast)→ 飛行(travel)→ 打中(impact),每一段聲音的開頭都對準畫面那一刻。

   2. 大招對拍:遊戲的大招特效(04q-vfx-ult-gl.js)有十種演出,每一種「什麼時候爆」是固定的。
      這裡照同一張時間表排「打到」的聲音,流派的味道(sound-kit-schools.js 原本那招)放在第一爆,
      所以聲音的「碰」會跟畫面的閃光同一格。遊戲裡有 ArcVfx.ultGL.ULT 時直接讀那張表
      (特效那邊改了演出,聲音自動跟著);沒有就用下面 ARCH_OF 的備份。
============================================ */

const SoundKitCasts = (() => {
  const K = (typeof SoundKit !== 'undefined') ? SoundKit : require('./sound-kit.js');
  const { tn, nz, I, S, hitKit, thud, lowQ, layer } = K.kit;
  const R = Math.random;
  const rr = (a, b) => a + R() * (b - a);

  /* ---------- 屬性的味道(發射 / 打中)---------- */
  const EL = {
    fire: { go: t => { nz(t, 0.25, { f: 'lowpass', f0: 1200, f1: 600, vol: 0.18 }); for (let k = 0; k < 5; k++) nz(t + R() * 0.2, 0.02, { f0: rr(2000, 5000), q: 2, vol: 0.08 }); },
            hit: t => { nz(t, 0.35, { f: 'lowpass', f0: 1800, f1: 300, vol: 0.2 }); for (let k = 0; k < 6; k++) nz(t + R() * 0.3, 0.02, { f0: rr(1500, 5000), q: 2, vol: 0.07 }); } },
    ice: { go: t => { tn(t, [3200, 2400], 0.12, { type: 'triangle', vol: 0.06 }); nz(t, 0.15, { f: 'highpass', f0: 5000, vol: 0.08 }); },
           hit: t => { for (let k = 0; k < 5; k++) tn(t + R() * 0.12, [rr(2800, 6000)], 0.06, { type: 'triangle', vol: 0.05, pan: rr(-0.6, 0.6) }); I('bell', t, 96, 0.4, 0.25, { dec: 0.5 }); } },
    thunder: { go: t => { for (let k = 0; k < 3; k++) tn(t + k * 0.02, [rr(1800, 3500), 700], 0.04, { type: 'square', vol: 0.035, lp: 6000 }); },
               hit: t => { nz(t, 0.08, { f: 'highpass', f0: 3000, vol: 0.25 }); for (let k = 0; k < 4; k++) tn(t + k * 0.02, [rr(1500, 3500), 600], 0.05, { type: 'square', vol: 0.035, lp: 6000 }); } },
    holy: { go: t => { [84, 88, 91].forEach((m, k) => I('bell', t + k * 0.02, m, 0.4, 0.2, { dec: 0.5 })); },
            hit: t => { [88, 91, 96].forEach((m, k) => I('bell', t + k * 0.025, m, 0.6, 0.25, { dec: 0.8 })); nz(t, 0.3, { f0: 7000, q: 3, vol: 0.06 }); } },
    dark: { go: t => { tn(t, [400, 200], 0.2, { type: 'sawtooth', vol: 0.04, lp: 800 }); nz(t, 0.2, { f: 'lowpass', f0: 600, vol: 0.1 }); },
            hit: t => { tn(t, [300, 90], 0.3, { type: 'sawtooth', vol: 0.05, lp: 700 }); nz(t, 0.3, { f: 'lowpass', f0: 1200, f1: 200, vol: 0.14 }); I('choir', t, 43, 0.4, 0.3); } },
    poison: { go: t => { for (let k = 0; k < 3; k++) { const f = rr(200, 400); tn(t + k * 0.04, [f, f * 1.8], 0.07, { vol: 0.06 }); } },
              hit: t => { for (let k = 0; k < 6; k++) { const f = rr(150, 400); tn(t + R() * 0.25, [f, f * 1.8], 0.08, { vol: 0.06 }); } nz(t, 0.3, { f: 'highpass', f0: 3500, vol: 0.08 }); } },
    wind: { go: t => { nz(t, 0.25, { f0: 700, f1: 2600, q: 2, vol: 0.12 }); },
            hit: t => { nz(t, 0.3, { f0: 2500, f1: 700, q: 2, vol: 0.14 }); } },
    earth: { go: t => { I('tom', t, 43, 0, 0.4); },
             hit: t => { for (let k = 0; k < 4; k++) { I('tom', t + k * 0.04, 42 + (R() * 8 | 0), 0, 0.35); nz(t + k * 0.04, 0.05, { f0: rr(600, 1400), q: 1.5, vol: 0.08 }); } } },
    water: { go: t => { nz(t, 0.2, { f: 'lowpass', f0: 600, f1: 1600, vol: 0.12 }); },
             hit: t => { nz(t, 0.3, { f0: 1500, f1: 500, q: 0.8, vol: 0.16 }); for (let k = 0; k < 5; k++) { const f = rr(500, 1200); tn(t + R() * 0.2, [f, f * 2], 0.05, { vol: 0.05 }); } } },
    phys: { go: t => { nz(t, 0.15, { f0: 1200, f1: 4000, q: 1.2, vol: 0.12 }); },
            hit: t => { nz(t, 0.06, { f0: 1500, q: 1, vol: 0.1 }); } }
  };
  const el = o => EL[(o && o.elem)] || EL.phys;

  /* ---------- 施放方式 ---------- */
  const CAST = {
    // 一般發射(指向技):出手的風聲 + 屬性味道
    castLaunch: (t, o) => { nz(t, 0.16, { f0: 800, f1: 3000, q: 1.2, vol: 0.12, a: 0.02 }); el(o).go(t); },
    // 一般打中:四層命中 + 屬性味道
    castImpact: (t, o) => { hitKit(t, (o && o.w) || 1); el(o).hit(t + 0.005); },
    // 彈射:每彈一次一聲「乒」,n 越大音越高(數得出彈了幾次)
    castBounce: (t, o) => { const n = Math.min(8, (o && o.n) || 1); tn(t, [900 * Math.pow(1.12, n), 1500 * Math.pow(1.12, n)], 0.07, { type: 'triangle', vol: 0.09 }); hitKit(t, 0.6); },
    // 分裂:一聲裂開 + 往左右散的幾道
    castSplit: t => { nz(t, 0.05, { f: 'highpass', f0: 3500, vol: 0.2 }); [-0.7, 0, 0.7].forEach((p, k) => tn(t + 0.01 + k * 0.015, [1400 - k * 100, 700], 0.12, { type: 'triangle', vol: 0.05, pan: p })); },
    // 陷阱:放下(喀噠上鎖)/ 踩到(彈開)
    trapSet: t => { tn(t, [700, 500], 0.04, { type: 'square', vol: 0.05, lp: 3000 }); tn(t + 0.06, [1400], 0.03, { type: 'square', vol: 0.05, lp: 4000 }); I('bell', t + 0.06, 83, 0.3, 0.2, { dec: 0.4 }); },
    trapTrigger: t => { tn(t, [2600], 0.03, { type: 'square', vol: 0.06, lp: 6000 }); hitKit(t + 0.02, 1.2); nz(t + 0.02, 0.2, { f0: 2500, f1: 600, q: 1, vol: 0.12 }); },
    // 持續光束:開(dur 秒)會一直嗡,結束自己淡掉
    beam: (t, o) => { const d = (o && o.dur) || 1.5; tn(t, [220, 226], d, { type: 'sawtooth', vol: 0.06, lp: 2200, a: 0.05 }); tn(t, [440, 452], d, { type: 'sawtooth', vol: 0.035, lp: 3500, a: 0.05 }); nz(t, d, { f0: 3500, q: 2, vol: 0.07, a: 0.05 }); nz(t, 0.04, { f: 'highpass', f0: 3000, vol: 0.2 }); },
    // 標記:貼上(輕的「叮」)/ 引爆(標記越多越重,o.n)
    markApply: t => { tn(t, [1800, 2400], 0.06, { type: 'triangle', vol: 0.07 }); I('bell', t, 93, 0.3, 0.18, { dec: 0.4 }); },
    markDetonate: (t, o) => { const n = Math.min(5, (o && o.n) || 1); for (let k = 0; k < n; k++) tn(t + k * 0.03, [2400 - k * 200], 0.04, { type: 'triangle', vol: 0.05 }); thud(t + 0.04, 0.7 + n * 0.15); },
    // 蓄力:集氣(dur 秒往上爬,中途每到一段多一聲)/ 放開(lv 1~3 越來越重)
    chargeHold: (t, o) => { const d = (o && o.dur) || 1; tn(t, [150, 700], d, { type: 'sawtooth', vol: 0.05, lp: 2000, a: d * 0.6, curve: 1.3 }); nz(t, d, { f0: 300, f1: 2500, q: 2, vol: 0.1, a: d * 0.7 }); [0.33, 0.66, 0.98].forEach((x, k) => I('bell', t + d * x, 79 + k * 5, 0.3, 0.2, { dec: 0.3 })); },
    chargeRelease: (t, o) => { const lv = Math.max(1, Math.min(3, (o && o.lv) || 1)); nz(t, 0.2 + 0.1 * lv, { f0: 4000, f1: 800, q: 1, vol: 0.18 }); hitKit(t + 0.02, 0.9 + lv * 0.35); if (lv >= 3) thud(t + 0.02, 1.2); },
    // 躍起砸地:起跳(往上)/ 落地(碰 + 碎石)
    leapUp: t => { nz(t, 0.25, { f0: 400, f1: 2000, q: 1.3, vol: 0.14 }); tn(t, [200, 500], 0.2, { vol: 0.05 }); },
    leapLand: t => { thud(t, 1.3); for (let k = 0; k < (lowQ() ? 2 : 5); k++) I('tom', t + 0.03 + k * 0.04, 44 + (R() * 8 | 0), 0, 0.35); },
    // 穿身突刺:很快的「咻」穿過去,左到右
    pierceDash: t => { nz(t, 0.18, { f0: 1500, f1: 6000, q: 1.5, vol: 0.18, pan: -0.5 }); nz(t + 0.06, 0.14, { f0: 5000, f1: 1500, q: 1.5, vol: 0.12, pan: 0.5 }); tn(t + 0.03, 1700, 0.25, { vol: 0.03, send: 0.25 }); },
    // 屏障牆:升起(石頭 / 魔法)/ 擋下子彈
    wallRise: t => { nz(t, 0.4, { f: 'lowpass', f0: 300, f1: 1500, vol: 0.18, a: 0.2 }); tn(t, [80, 160], 0.4, { type: 'sawtooth', vol: 0.05, lp: 600 }); I('bell', t + 0.3, 74, 0.6, 0.25); },
    wallBlock: t => { tn(t, [900, 700], 0.08, { type: 'triangle', vol: 0.07 }); nz(t, 0.05, { f0: 2500, q: 2, vol: 0.08 }); },
    // 吸入(dur 秒):四周往中間捲
    suction: (t, o) => { const d = (o && o.dur) || 0.8; nz(t, d, { f0: 3500, f1: 400, q: 2, vol: 0.16, a: d * 0.5 }); tn(t, [900, 150], d, { vol: 0.05, curve: 0.6 }); for (let k = 0; k < (lowQ() ? 2 : 4); k++) nz(t + k * d / 4, d * 0.5, { f0: 2500 - k * 400, f1: 600, q: 3, vol: 0.06, pan: k % 2 ? 0.7 : -0.7 }); },
    // 迴旋鏢:出去(轉圈的「嗡嗡」漸遠)/ 回來(漸近)
    boomerangOut: (t, o) => { const d = (o && o.dur) || 0.6; for (let k = 0; k < 6; k++) nz(t + k * d / 6, d / 7, { f0: 1500 - k * 120, q: 3, vol: 0.3 * (1 - k / 8) }); },
    boomerangBack: (t, o) => { const d = (o && o.dur) || 0.6; for (let k = 0; k < 6; k++) nz(t + k * d / 6, d / 7, { f0: 900 + k * 120, q: 3, vol: 0.18 + k * 0.036 }); },
    // 連段的第 n 段(1~3):每段更重,第三段多一下低的
    stageHit: (t, o) => { const n = Math.max(1, Math.min(3, (o && o.n) || 1)); nz(t, 0.12, { f0: 1500 + n * 600, f1: 5000, q: 1.2, vol: 0.12 }); hitKit(t + 0.02, 0.8 + n * 0.3); if (n === 3) thud(t + 0.02, 0.9); }
  };

  /* ---------- 大招對拍 ---------- */
  // 集氣(gather):特效的粒子往中間吸 dur 秒,聲音同樣長、同時到頂
  function gather(t, d) { nz(t, d, { f0: 250, f1: 2600, q: 1.4, vol: 0.16, a: d * 0.7 }); tn(t, [140, 700], d, { type: 'sawtooth', vol: 0.04, lp: 2200, a: d * 0.7, curve: 1.4 }); }
  // 一爆(punch):低的碰 + 亮的裂 + 一點金屬光,s 是大小(跟特效同一個數字)
  function punch(t, s) { thud(t, 0.8 + s * 0.5); nz(t, 0.05 + 0.04 * s, { f: 'highpass', f0: 3000, vol: 0.2 * s }); if (K.quality() === 'high') [1, 1.5, 2.52].forEach((r, k) => tn(t + 0.01, 880 * r, 0.6 * s, { vol: 0.02, send: 0.4 })); }
  function shimmer(t, f, d) { [1, 1.5, 2, 2.52].forEach((m, i) => tn(t + i * 0.05, f * m, d || 1.2, { vol: 0.035, a: 0.03, send: 0.35 })); }
  function ringWave(t) { nz(t, 0.35, { f0: 3500, f1: 600, q: 1.2, vol: 0.1 }); }

  // 每種演出的「什麼時候爆」(跟 04q-vfx-ult-gl.js 的 ARC 同一張時間表)。回傳 [第一爆, 最後一爆] 的時間,流派的味道從第一爆開始、最後一爆後收小。
  const ARCH = {
    nova(t, C) { gather(t, 0.5); punch(t + 0.5, 1.25); punch(t + 0.75, 0.8); ringWave(t + 1.05); return [0.5, 1.05]; },
    pillar(t, C) { gather(t, 0.35); punch(t + 0.3, 1); shimmer(t + 0.3, C.tone || 660, 1.6); [0.5, 0.85, 1.2].forEach(x => ringWave(t + x)); punch(t + 1.75, 0.9); return [0.3, 1.75]; },
    rain(t, C) {
      gather(t, 0.3); const n = C.n || 8;
      for (let i = 0; i < n; i++) { const tt = t + 0.28 + i * 0.13; tn(tt - 0.16, [2600, 900], 0.15, { vol: 0.03 }); punch(tt, i === n - 1 ? 1.15 : 0.62); }
      return [0.28, 0.28 + (n - 1) * 0.13];
    },
    vortex(t, C) { gather(t, 1.4); for (let i = 0; i < 4; i++) ringWave(t + 0.2 + i * 0.3); punch(t + 1.45, 1.25); return [0.2, 1.45]; },
    domain(t, C) {
      gather(t, 0.3); punch(t + 0.25, 0.8); I('choir', t + 0.25, 50, 2, 0.5); I('pad', t + 0.25, 57, 2, 0.6, { att: 0.1, cut: 1500 });
      const n = C.n || 8; for (let i = 0; i < n; i++) tn(t + 0.45 + i * 0.07, [1200 + i * 60], 0.05, { type: 'triangle', vol: 0.04 });
      punch(t + 1.9, 1.2); return [0.25, 1.9];
    },
    storm(t, C) {
      const n = C.n || 12;
      for (let i = 0; i < n; i++) { const tt = t + 0.15 + i * 0.12 + R() * 0.04; nz(tt, 0.06, { f: 'highpass', f0: 3000, vol: 0.18 }); if (!lowQ()) tn(tt, [rr(2000, 3500), 600], 0.05, { type: 'square', vol: 0.03, lp: 6000 }); if (i % 3 === 0) thud(tt + 0.02, 0.6); }
      if (C.rainy) nz(t, 1.6, { f: 'highpass', f0: 2500, vol: 0.06, a: 0.2 });
      punch(t + 0.15 + n * 0.12, 1.1); return [0.15, 0.15 + n * 0.12];
    },
    slash(t, C) {
      gather(t, 0.25); const cuts = C.n || 1;
      for (let c = 0; c < cuts; c++) { const tt = t + 0.25 + c * 0.32; nz(tt, 0.25, { f0: 1200, f1: 7000, q: 1.2, vol: 0.25 }); [1, 2.76].forEach((r, k) => tn(tt + 0.03, 900 * r, 0.5, { vol: 0.03, send: 0.3 })); thud(tt + 0.03, 1); }
      punch(t + 0.3 + cuts * 0.32, 1.1); return [0.25, 0.3 + cuts * 0.32];
    },
    summon(t, C) { gather(t, 0.4); shimmer(t, C.tone || 520, 1.3); punch(t + 1.25, 1.35); punch(t + 1.55, 0.7); return [0.4, 1.55]; },
    meteor(t, C) { const T0 = 0.75; tn(t, [2400, 250], T0, { vol: 0.07, curve: 0.7 }); nz(t, T0, { f0: 3000, f1: 400, q: 1.5, vol: 0.16, a: T0 * 0.5 }); punch(t + T0 - 0.05, 1.5); nz(t + T0, 1.2, { f: 'lowpass', f0: 500, f1: 60, vol: 0.2 }); punch(t + T0 + 0.35, 0.7); return [T0 - 0.05, T0 + 0.35]; },
    aura(t, C) { punch(t + 0.25, 1); shimmer(t + 0.25, 440, 1.4); [0.4, 0.8, 1.2].forEach(x => { ringWave(t + x); thud(t + x, 0.5); }); return [0.25, 1.2]; }
  };
  // 備份:42 個大招各是哪一種演出(跟 04q 的 ULT 表一樣;遊戲裡會先讀遊戲自己的那張)
  const ARCH_OF = {
    berserk: ['aura', 8], blizzard: ['storm', 8, { rainy: true }], earthDomain: ['domain', 8], fateSpikes: ['rain', 9], nirvana: ['pillar', 12, { tone: 784 }],
    ragnarok: ['slash', 2], stormSym: ['storm', 14], tBabel: ['pillar', 7, { tone: 440 }], tCrown: ['summon', 7, { tone: 660 }], tDoom: ['domain', 7],
    tGenesis: ['vortex', 14], tKarma: ['slash', 2], tReverse: ['vortex', 10], tSupernova: ['nova', 20], iDual: ['vortex', 8], iFengyu: ['storm', 10, { rainy: true }],
    iLiangyi: ['domain', 8], iShift: ['vortex', 8], iSwamp: ['rain', 9], iTaishan: ['meteor', 8], iThunder: ['storm', 15], aMoonTide: ['summon', 12, { tone: 523 }],
    aNine: ['rain', 9], aRealmAir: ['vortex', 12], aRealmEarth: ['meteor', 12], aRealmFire: ['nova', 12], aRealmWater: ['vortex', 12], aSunThrone: ['pillar', 12, { tone: 880 }],
    gzQiEarth: ['pillar', 10, { tone: 392 }], gzQiHeaven: ['slash', 1], gzQiHuman: ['summon', 10, { tone: 587 }], gzSanFire: ['summon', 12, { tone: 698 }], gzSanMetal: ['rain', 10],
    gzSanWater: ['vortex', 12], gzSanWood: ['domain', 12], alAlbedo3: ['summon', 6, { tone: 988 }], alCitrin3: ['nova', 16], alNigredo3: ['domain', 6], alOpus: ['meteor', 6],
    alRubedo3: ['summon', 6, { tone: 740 }], alStone: ['nova', 6], alWedding: ['vortex', 6]
  };
  function archOf(id) {
    try {
      const T = (typeof ArcVfx !== 'undefined') && ArcVfx.ultGL && ArcVfx.ultGL.ULT;
      if (T && T[id] && ARCH[T[id].a]) return T[id];
    } catch (e) { }
    const b = ARCH_OF[id]; if (!b) return null;
    return Object.assign({ a: b[0], n: b[1] }, b[2] || {});
  }
  // 給 sound-kit-schools.js 叫:有對拍就排好、回傳 true;沒有就回 false(照舊)
  function ultScore(id, t, sig, flavor) {
    const C = archOf(id); if (!C) return false;
    if (sig) layer(0.7, () => sig(t));
    const [first, last] = ARCH[C.a](t, C);
    // 味道從第一爆開始;最後一爆之後收小(原本那招自己的「碰」如果比畫面晚,就不會變成多出來的一爆)
    if (flavor && !lowQ()) layer(0.6, () => flavor(t + first), p => { p.setValueAtTime(0.6, t + last + 0.08); p.exponentialRampToValueAtTime(0.1, t + last + 0.4); });   // 省電:只留對拍的「打到」和流派招牌,不疊原本那招
    return true;
  }
  K.hooks.ultScore = ultScore;
  // 只聽某一種演出的節拍(試聽頁用)
  const ARCHS = {};
  Object.keys(ARCH).forEach(a => { ARCHS['arch_' + a] = t => ARCH[a](t, { n: 8, tone: 660 }); });

  const DURM = /*DUR-START*/{castLaunch:0.15,castImpact:0.1,castBounce:0.08,castSplit:0.14,trapSet:0.71,trapTrigger:0.16,beam:1,markApply:0.51,markDetonate:0.3,chargeHold:1.68,chargeRelease:0.18,leapUp:0.2,leapLand:0.77,pierceDash:0.33,wallRise:1.73,wallBlock:0.08,suction:0.87,boomerangOut:0.57,boomerangBack:0.57,stageHit:0.17,arch_nova:1.2,arch_pillar:2.07,arch_rain:1.55,arch_vortex:1.85,arch_domain:2.6,arch_storm:1.51,arch_slash:3.22,arch_summon:1.83,arch_meteor:1.39,arch_aura:1.35}/*DUR-END*/;
  const LV = /*LV-START*/{castLaunch:4.58,castImpact:0.63,castBounce:1.06,castSplit:2.83,trapSet:4.67,trapTrigger:0.76,beam:2.13,markApply:3.29,markDetonate:0.55,chargeHold:2.54,chargeRelease:0.68,leapUp:3.48,leapLand:0.4,pierceDash:3.88,wallRise:2.64,wallBlock:3.67,suction:2.37,boomerangOut:6.16,boomerangBack:4.82,stageHit:0.63,arch_nova:0.63,arch_pillar:0.66,arch_rain:0.64,arch_vortex:0.64,arch_domain:0.65,arch_storm:0.66,arch_slash:0.66,arch_summon:0.63,arch_meteor:0.62,arch_aura:0.66}/*LV-END*/;
  const pri = {}, dur = {}, vary = {};
  Object.keys(CAST).forEach(k => { pri[k] = 2; dur[k] = 0.6; vary[k] = 0.5; });
  Object.keys(ARCHS).forEach(k => { pri[k] = 3; dur[k] = 2.5; });
  Object.assign(pri, { castBounce: 1, wallBlock: 1, markApply: 1, castImpact: 1 });
  Object.assign(dur, { beam: 1.5, chargeHold: 1, suction: 0.8 });
  Object.assign(vary, { castBounce: 0, markDetonate: 0, chargeRelease: 0, stageHit: 0 });
  const GAP = { castBounce: 0.05, castImpact: 0.04, wallBlock: 0.08, markApply: 0.05, castLaunch: 0.04 };
  Object.assign(dur, DURM);   // 量出來的長度蓋過估計
  K.define(Object.assign({}, CAST, ARCHS), LV, GAP, { pri, dur, vary });
  return { CAST: Object.keys(CAST), ARCH: Object.keys(ARCH), ARCHS: Object.keys(ARCHS), ARCH_OF, ELEMS: Object.keys(EL), archOf };
})();

if (typeof module !== 'undefined') module.exports = SoundKitCasts;
