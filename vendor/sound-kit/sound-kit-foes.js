/* ============================================
   sound-kit-foes.js:敵人和 Boss 的聲音(擴充包,0.4.0 新)
   ────────────────────────────────────────────
   要先載 sound-kit.js,再載這個檔。三類聲音:

   1. 預警(最重要,PRI 3):地上的預警圈、預警線、會燙人的地。
      全部放在 1.5~3 kHz、前緣很尖,跟命中(低)和音樂分開,打得再亂也聽得出「要躲了」。
      預警圈和預警線吃 { dur }:最後幾下越來越快,最後一聲剛好在「判定」那一刻,
      所以耳朵就能抓時間(跟特效的預警圈同一個長度)。
   2. 每一種小怪自己的「出手」和「倒下」:霧魂、骨弓手、岩甲蟲、咒術師、爆裂菇、霜翼蝠、熔岩蛞蝓、影刺客。
      同一種怪的聲音家族固定(聽到「嘎吱」就知道是骨頭),每次音高隨機差一點。
   3. Boss 的招式:霧影騎士衝撞、彈幕、扇形;樹妖螺旋彈幕、樹根、叫小怪;守門者雷射、雙環。

   用法:SoundKit.sfx('teleRing', { dur: 0.8 })、SoundKit.sfx('foeArrow', { pan: -0.3 })
   pan:-1 左 ~ 1 右(遊戲可以照怪在畫面左右傳進來)。
============================================ */

const SoundKitFoes = (() => {
  const K = (typeof SoundKit !== 'undefined') ? SoundKit : require('./sound-kit.js');
  const { tn, nz, I, S, hitKit, thud, lowQ } = K.kit;
  const R = Math.random;
  const rr = (a, b) => a + R() * (b - a);

  /* ---------- 預警 ---------- */
  // 越來越快的滴答:從 t 開始,dur 秒後最後一聲(=判定那一刻)
  function ticks(t, dur, f, vol) {
    const n = Math.max(3, Math.min(8, Math.round(dur * 7)));
    for (let k = 0; k < n; k++) {
      const x = k / (n - 1), tt = t + dur * (1 - Math.pow(1 - x, 1.8));   // 前面疏、後面密
      tn(tt, [f * (1 + x * 0.25)], 0.03, { type: 'sine', vol: vol * (0.55 + 0.45 * x) });
    }
  }
  const TELE = {
    // 地上預警圈:一聲尖的「叮」(兩個音)→ 越來越快的滴答 → 判定時一聲亮的「喀」
    teleRing: (t, o) => {
      const d = Math.max(0.3, (o && o.dur) || 0.8), big = o && o.big;
      tn(t, [1760], 0.08, { vol: 0.1 }); tn(t, [2637], 0.07, { vol: 0.05 });
      nz(t, 0.02, { f0: 2500, q: 2, vol: 0.08 });
      ticks(t + 0.1, d - 0.1, big ? 1480 : 1760, 0.07);
      tn(t + d, [2200, 1400], 0.05, { type: 'triangle', vol: 0.08 });
      if (big) tn(t, [180, 260], d, { type: 'sawtooth', vol: 0.035, lp: 700, a: d * 0.6 });
    },
    // 預警線(衝撞、雷射):尖的起音 + 往上爬的蓄力聲,判定時剛好到頂
    teleLine: (t, o) => {
      const d = Math.max(0.3, (o && o.dur) || 0.75);
      tn(t, [1975], 0.07, { vol: 0.1 }); nz(t, 0.02, { f0: 2800, q: 2, vol: 0.08 });
      tn(t + 0.03, [320, 1250], d, { type: 'sawtooth', vol: 0.05, lp: 2600, a: d * 0.7, curve: 1.4 });
      nz(t + 0.03, d, { f0: 1200, f1: 3500, q: 5, vol: 0.05, a: d * 0.8 });
      tn(t + d, [2600], 0.04, { type: 'triangle', vol: 0.07 });
    },
    // 地上會燙人的東西(岩漿):低低的滋滋聲,不搶耳
    teleHazard: t => { nz(t, 0.5, { f: 'highpass', f0: 3000, f1: 5000, vol: 0.06, a: 0.05 }); for (let k = 0; k < 4; k++) tn(t + R() * 0.4, [rr(150, 260), rr(320, 420)], 0.06, { vol: 0.05 }); }
  };

  /* ---------- 子彈(照種類)---------- */
  const SHOT = {
    orb: t => { tn(t, [700, 420], 0.1, { type: 'triangle', vol: 0.08 }); nz(t, 0.08, { f0: 2000, f1: 900, q: 2, vol: 0.06 }); },
    arrow: t => { I('pluck', t, 52 + (R() * 3 | 0), 0.2, 0.7); nz(t + 0.01, 0.16, { f0: 3500, f1: 1500, q: 2, vol: 0.09 }); },
    hex: t => { tn(t, [1100, 640], 0.14, { type: 'triangle', vol: 0.06 }); tn(t, [1650, 960], 0.14, { type: 'sine', vol: 0.04 }); nz(t, 0.12, { f0: 4500, f1: 2000, q: 4, vol: 0.04 }); },
    shard: t => { tn(t, [3000, 2200], 0.07, { type: 'triangle', vol: 0.06 }); nz(t, 0.06, { f: 'highpass', f0: 5000, vol: 0.08 }); },
    blade: t => { nz(t, 0.12, { f0: 2500, f1: 6000, q: 3, vol: 0.1 }); tn(t, 1300, 0.18, { type: 'sine', vol: 0.03, send: 0.2 }); },
    thorn: t => { nz(t, 0.08, { f0: 900, f1: 1800, q: 4, vol: 0.09 }); tn(t, [400, 260], 0.06, { type: 'triangle', vol: 0.05 }); },
    chaos: t => { tn(t, [520, 340], 0.12, { type: 'sawtooth', vol: 0.035, lp: 1800 }); tn(t, [780, 510], 0.12, { type: 'sine', vol: 0.04 }); }
  };

  /* ---------- 各種小怪 ---------- */
  const FOE = {
    // 一般敵彈:o.kind 選種類(orb / arrow / hex / shard / blade / thorn / chaos)
    foeShot: (t, o) => { (SHOT[(o && o.kind)] || SHOT.orb)(t); },
    // 霧魂(精英):往你撲過來的一口氣
    foeWispLunge: t => { nz(t, 0.3, { f0: 600, f1: 2200, q: 2, vol: 0.12, a: 0.1 }); tn(t, [300, 700], 0.25, { type: 'sine', vol: 0.05, send: 0.3 }); },
    dieWisp: t => { nz(t, 0.4, { f0: 2500, f1: 7000, q: 3, vol: 0.09, a: 0.02 }); tn(t, [800, 2000], 0.35, { vol: 0.05, send: 0.4 }); I('bell', t + 0.05, 91 + (R() * 3 | 0), 0.5, 0.2, { dec: 0.6 }); },
    // 骨弓手:拉弓(嘎吱往上)→ 射箭(弓弦一彈)→ 骨頭散掉
    foeBowDraw: t => { nz(t, 0.4, { f0: 600, f1: 1400, q: 8, vol: 0.2, a: 0.3 }); for (let k = 0; k < 5; k++) tn(t + k * 0.07, [rr(900, 1300)], 0.015, { type: 'square', vol: 0.06, lp: 3000 }); },
    foeArrow: t => { SHOT.arrow(t); },
    dieBone: t => { hitKit(t, 0.6); for (let k = 0; k < 7; k++) { const tt = t + 0.02 + R() * 0.3; I('woodblock', tt, 70 + (R() * 14 | 0), 0, 0.5); } nz(t, 0.15, { f0: 2500, q: 2, vol: 0.08 }); },
    // 岩甲蟲:低吼加石頭磨擦(預警)→ 衝撞的轟隆 → 撞到 → 碎成石頭
    foeBruteWind: t => { I('brass', t, 31, 0.6, 0.6); tn(t, [70, 110], 0.6, { type: 'sawtooth', vol: 0.06, lp: 400, a: 0.2 }); nz(t, 0.7, { f: 'lowpass', f0: 500, f1: 1200, vol: 0.1, a: 0.4 }); },
    foeCharge: t => { for (let k = 0; k < 6; k++) I('tom', t + k * 0.09, 38 + (k % 2) * 3, 0, 0.45); nz(t, 0.55, { f: 'lowpass', f0: 400, vol: 0.18 }); },
    foeSlam: t => { thud(t, 1.1); nz(t, 0.3, { f0: 1500, q: 1.2, vol: 0.12 }); },
    dieRock: t => { thud(t, 0.8, { pitch: 1.3 }); for (let k = 0; k < 6; k++) { const tt = t + 0.03 + k * 0.05 + R() * 0.03; I('tom', tt, 45 + (R() * 10 | 0), 0, 0.4); nz(tt, 0.06, { f0: rr(700, 1600), q: 1.5, vol: 0.1 }); } },
    // 咒術師:念咒(母音一樣的嗡)→ 五發扇形 → 魔法散掉
    foeHexWind: t => { I('choir', t, 64, 0.5, 0.6); tn(t, [400, 600], 0.45, { type: 'sawtooth', vol: 0.03, lp: 1500, a: 0.2 }); nz(t, 0.45, { f0: 3000, f1: 5000, q: 6, vol: 0.04, a: 0.3 }); },
    foeHex: t => { for (let k = 0; k < 5; k++) tn(t + k * 0.012, [1300 - k * 60, 700], 0.15, { type: 'triangle', vol: 0.035, pan: (k - 2) * 0.35 }); nz(t, 0.14, { f0: 4500, f1: 2000, q: 3, vol: 0.06 }); },
    dieCaster: t => { hitKit(t, 0.7); [88, 84, 79].forEach((m, k) => I('bell', t + 0.03 + k * 0.05, m, 0.4, 0.22, { dec: 0.5 })); nz(t, 0.35, { f0: 4000, f1: 1200, q: 2, vol: 0.08 }); },
    // 爆裂菇:引信(越來越快的嗶)→ 爆炸
    foeFuse: (t, o) => { const d = (o && o.dur) || 0.6; nz(t, d, { f: 'highpass', f0: 4500, vol: 0.07 }); ticks(t, d - 0.02, 2100, 0.08); },
    foeBoom: (t, o) => { const big = o && o.big; thud(t, big ? 1.5 : 1.15); nz(t, 0.25, { f0: 2500, f1: 600, q: 0.8, vol: 0.2 }); for (let k = 0; k < (lowQ() ? 3 : 7); k++) nz(t + 0.05 + R() * 0.3, 0.04, { f0: rr(1500, 4000), q: 2, vol: 0.06 }); },
    dieShroom: t => { tn(t, [500, 1100], 0.08, { vol: 0.12 }); nz(t, 0.2, { f0: 900, f1: 400, q: 1, vol: 0.12 }); },
    // 霜翼蝠:拍翅(撲撲)、咬到變慢(冰)、倒下(吱 + 冰碎)
    foeBatFlap: t => { for (let k = 0; k < 3; k++) nz(t + k * 0.06, 0.04, { f0: 700, f1: 400, q: 1.5, vol: 0.25 }); },
    foeChill: t => { [96, 101, 103].forEach((m, k) => I('bell', t + k * 0.03, m, 0.4, 0.3, { dec: 0.5 })); nz(t, 0.3, { f0: 6000, f1: 2500, q: 4, vol: 0.1 }); tn(t, [500, 250], 0.15, { type: 'triangle', vol: 0.06 }); },
    dieBat: t => { tn(t, [3000, 4200, 2500], 0.1, { vol: 0.06 }); for (let k = 0; k < 6; k++) tn(t + 0.05 + R() * 0.2, [rr(3000, 6500)], 0.04, { type: 'triangle', vol: 0.045, pan: rr(-0.7, 0.7) }); hitKit(t, 0.5); },
    // 熔岩蛞蝓:留下一灘岩漿(咕嘟 + 滋)、倒下(大灘噗嘰 + 嘶)
    foeLava: t => { tn(t, [180, 90], 0.12, { vol: 0.1 }); nz(t + 0.05, 0.4, { f: 'highpass', f0: 3500, vol: 0.06, a: 0.05 }); },
    dieSlug: t => { for (let k = 0; k < 4; k++) { const f = rr(120, 260); tn(t + k * 0.05, [f, f * 0.5], 0.12, { vol: 0.12 }); } nz(t, 0.6, { f: 'highpass', f0: 3000, vol: 0.1, a: 0.02 }); nz(t, 0.25, { f: 'lowpass', f0: 600, vol: 0.18 }); },
    // 影刺客:在你旁邊畫圈(暗的耳語往上)→ 瞬移一刀 → 縮成一團黑消失
    foeBlinkMark: (t, o) => { const d = (o && o.dur) || 0.7; nz(t, d, { f0: 500, f1: 2600, q: 3, vol: 0.08, a: d * 0.8 }); I('choir', t, 47, d, 0.4); tn(t, [1980], 0.06, { vol: 0.08 }); },
    foeBlink: t => { tn(t, [2400, 400], 0.12, { vol: 0.07 }); nz(t, 0.05, { f: 'highpass', f0: 4000, vol: 0.14 }); nz(t + 0.04, 0.2, { f0: 1500, f1: 6000, q: 1.2, vol: 0.2 }); tn(t + 0.05, [200, 70], 0.15, { vol: 0.18 }); },
    dieShade: t => { tn(t, [900, 120], 0.35, { type: 'sawtooth', vol: 0.05, lp: 1200 }); nz(t, 0.4, { f: 'lowpass', f0: 3000, f1: 200, vol: 0.12 }); I('choir', t, 45, 0.5, 0.35); hitKit(t, 0.6); },
    // 一般敵人爆炸(影刺客、爆裂菇以外也可以用)
    foeExplode: t => { FOE.foeBoom(t); }
  };

  /* ---------- Boss 的招式 ---------- */
  const BOSS = {
    // 霧影騎士:鎧甲一響 + 衝過去
    bossDash: t => { [1, 2.4, 3.9].forEach((r, k) => tn(t, 380 * r, 0.4 - k * 0.1, { type: 'triangle', vol: 0.06 })); nz(t, 0.5, { f0: 500, f1: 3000, q: 1, vol: 0.22, a: 0.05 }); for (let k = 0; k < 4; k++) I('tom', t + k * 0.1, 40, 0, 0.5); },
    // 一圈彈幕射出去(n 發)
    bossRing: (t, o) => { const n = Math.min(24, (o && o.n) || 14); nz(t, 0.35, { f0: 600, f1: 4000, q: 1.5, vol: 0.14 }); tn(t, [200, 700], 0.25, { type: 'sawtooth', vol: 0.05, lp: 2500 }); for (let k = 0; k < Math.min(n, lowQ() ? 4 : 10); k++) tn(t + k * 0.008, [900 + k * 40, 500], 0.12, { type: 'triangle', vol: 0.02, pan: Math.sin(k) * 0.8 }); },
    // 扇形三連發(騎士)
    bossFan: t => { for (let k = 0; k < 3; k++) { nz(t + k * 0.4, 0.15, { f0: 2500, f1: 5500, q: 2, vol: 0.12 }); tn(t + k * 0.4, [1500, 900], 0.1, { type: 'triangle', vol: 0.05 }); } },
    // 螺旋彈幕開始(持續 dur 秒的旋轉聲)
    bossSpiral: (t, o) => { const d = (o && o.dur) || 3; tn(t, [300, 330], d, { type: 'sawtooth', vol: 0.04, lp: 1600, a: 0.3 }); nz(t, d, { f0: 1500, q: 6, vol: 0.05, a: 0.3 }); const n = Math.round(d * (lowQ() ? 3 : 6)); for (let k = 0; k < n; k++) tn(t + k * d / n, [1200, 800], 0.05, { type: 'triangle', vol: 0.025, pan: Math.sin(k * 1.3) * 0.8 }); },
    // 樹妖叫小怪:樹幹低鳴 + 三聲冒出來
    bossSummon: t => { I('brass', t, 34, 0.9, 0.7); tn(t, [60, 90], 0.9, { type: 'sawtooth', vol: 0.06, lp: 300 }); for (let k = 0; k < 3; k++) S.spawn(t + 0.3 + k * 0.2); },
    // 樹根:腳下預警(用 teleRing)→ 竄出來
    bossRoots: t => { for (let k = 0; k < 4; k++) { nz(t + k * 0.02, 0.15, { f0: rr(300, 700), f1: rr(1500, 2500), q: 3, vol: 0.14 }); I('tom', t + k * 0.02, 42, 0, 0.5); } thud(t, 0.9); },
    // 守門者旋轉雷射:蓄力 → 長長的光束(dur 秒)會慢慢轉
    bossLaserCharge: (t, o) => { const d = (o && o.dur) || 0.9; tn(t, [200, 900], d, { type: 'sawtooth', vol: 0.05, lp: 2500, a: d * 0.8, curve: 1.5 }); nz(t, d, { f0: 400, f1: 3500, q: 2, vol: 0.1, a: d * 0.8 }); tn(t, [2093], 0.07, { vol: 0.08 }); },
    bossLaser: (t, o) => { const d = (o && o.dur) || 2.2; nz(t, 0.04, { f: 'highpass', f0: 3000, vol: 0.3 }); [110, 165, 220].forEach((f, k) => tn(t, [f, f * 1.03], d, { type: 'sawtooth', vol: 0.05 - k * 0.01, lp: 1800 + k * 600, a: 0.04 })); nz(t, d, { f0: 2500, q: 2, vol: 0.08, a: 0.04 }); thud(t, 0.8); },
    // Boss 吼一聲(換招前)
    bossRoar: t => { I('brass', t, 31, 1, 0.9); I('brass', t, 38, 1, 0.6); tn(t, [120, 70], 1, { type: 'sawtooth', vol: 0.08, lp: 700, a: 0.05, dist: true }); nz(t, 1, { f0: 500, q: 1.2, vol: 0.14, a: 0.05 }); }
  };

  const DURM = /*DUR-START*/{teleRing:0.87,teleLine:0.85,teleHazard:0.42,foeShot:0.1,foeWispLunge:0.95,dieWisp:1.1,foeBowDraw:0.47,foeArrow:0.72,dieBone:0.46,foeBruteWind:1.51,foeCharge:1.45,foeSlam:0.28,dieRock:1,foeHexWind:2.4,foeHex:0.2,dieCaster:0.58,foeFuse:0.63,foeBoom:0.38,dieShroom:0.13,foeBatFlap:0.17,foeChill:1.09,dieBat:0.3,foeLava:0.4,dieSlug:0.4,foeBlinkMark:1.87,foeBlink:0.19,dieShade:1.51,foeExplode:0.39,bossDash:1.12,bossRing:0.26,bossFan:0.92,bossSpiral:2.9,bossSummon:1.63,bossRoots:0.6,bossLaserCharge:0.97,bossLaser:1.16,bossRoar:1.57}/*DUR-END*/;
  const LV = /*LV-START*/{teleRing:2.86,teleLine:2.84,teleHazard:3,foeShot:2.98,foeWispLunge:2.83,dieWisp:1.87,foeBowDraw:4.7,foeArrow:1.47,dieBone:1.03,foeBruteWind:0.86,foeCharge:0.79,foeSlam:0.55,dieRock:0.33,foeHexWind:2.64,foeHex:3.48,dieCaster:0.91,foeFuse:3.33,foeBoom:0.44,dieShroom:1.84,foeBatFlap:6.07,foeChill:1.81,dieBat:1.21,foeLava:1.9,dieSlug:0.91,foeBlinkMark:4.51,foeBlink:0.96,dieShade:0.95,foeExplode:0.52,bossDash:1.1,bossRing:5.3,bossFan:7.34,bossSpiral:4.78,bossSummon:1.14,bossRoots:0.49,bossLaserCharge:2.14,bossLaser:0.76,bossRoar:0.74}/*LV-END*/;
  const ALL = Object.assign({}, TELE, FOE, BOSS);
  const pri = {}, vary = {}, dur = {}, duck = {};
  Object.keys(TELE).forEach(k => { pri[k] = 3; dur[k] = 1; });
  Object.keys(FOE).forEach(k => { pri[k] = k.startsWith('die') ? 1 : 2; vary[k] = 1.2; dur[k] = 0.6; });
  Object.keys(BOSS).forEach(k => { pri[k] = 3; dur[k] = 1.2; });
  Object.assign(pri, { foeShot: 1, foeBatFlap: 1, foeLava: 1, foeFuse: 3, foeBlinkMark: 3, foeBruteWind: 3, foeBoom: 2 });
  Object.assign(dur, { bossLaser: 2.2, bossSpiral: 3, foeCharge: 0.6 });
  Object.assign(duck, { bossLaser: [-4, 2], bossRoar: [-5, 1] });
  vary.foeShot = 1.5;
  // 同一種聲音一下子很多:最少間隔(秒),例如彈幕一次二十發只響幾聲
  const GAP = { foeShot: 0.07, foeHex: 0.1, foeBatFlap: 0.25, foeLava: 0.3, teleHazard: 0.4, dieWisp: 0.05, dieBone: 0.06, dieRock: 0.08, dieBat: 0.05, dieSlug: 0.08, dieShade: 0.08, dieCaster: 0.06, dieShroom: 0.05, foeArrow: 0.06, bossRing: 0.2, teleRing: 0.05 };
  Object.assign(dur, DURM);   // 量出來的長度蓋過估計
  K.define(ALL, LV, GAP, { pri, vary, dur, duck });
  return { TELE: Object.keys(TELE), FOE: Object.keys(FOE), BOSS: Object.keys(BOSS), SHOT: Object.keys(SHOT) };
})();

if (typeof module !== 'undefined') module.exports = SoundKitFoes;
