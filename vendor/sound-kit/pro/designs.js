/* ============================================
   pro/designs.js:第一階段標竿技能、怪物與 Boss 的聲音設計(sfx-library 1.0)
   ────────────────────────────────────────────
   每一招拆成六段(沒有的段就不寫):
     prep 預備蓄力 · release 技能釋放 · travel 移動飛行
     impact 命中爆發 · sustain 持續狀態 · tail 結束殘響
   每段自己一條音軌,t0 是這段從出招後第幾秒開始,len 是長度(含尾巴)。
   時間照守護獸學園地下城的程式(js/arcade/04p-casts.js、04d、04b、01-data):
   hits 是遊戲裡真的判定的時間,QA 工具會檢查聲音的「打到」有沒有對上。
   fn(c):c.S 是這段的立體聲緩衝、c.V 材質、c.D 數學零件、c.R 亂數、
          c.put(單聲道, 秒, 音量, 左右)、c.wide(單聲道, 秒, 音量, 寬度, 左右)
============================================ */
(function (root) {
  'use strict';
  const D = (typeof SfxDSP !== 'undefined') ? SfxDSP : require('./dsp.js');
  const mt = m => 440 * Math.pow(2, (m - 69) / 12);

  /* 每個流派的空間(殘響):同一派聽起來在同一個地方 */
  const SPACES = {
    rune:    { name: '北地石廳',   t60: 2.6, pre: 0.024, damp: 0.42, size: 1.25, er: [[37, 0.32, -0.6], [61, 0.28, 0.7], [93, 0.2, -0.2], [131, 0.12, 0.4]], wet: 0.34 },
    tarot:   { name: '大教堂',     t60: 3.6, pre: 0.032, damp: 0.28, size: 1.5, mod: 0.6, er: [[29, 0.2, -0.4], [53, 0.2, 0.5]], wet: 0.4 },
    iching:  { name: '山谷',       t60: 2.3, pre: 0.04, damp: 0.5, size: 1.1, er: [[190, 0.22, -0.55], [320, 0.16, 0.6], [470, 0.09, -0.15]], wet: 0.32 },
    astro:   { name: '深空',       t60: 4.6, pre: 0.016, damp: 0.18, size: 1.6, mod: 1.4, modRate: 0.4, er: [], wet: 0.42 },
    ganzhi:  { name: '廟埕',       t60: 2.4, pre: 0.03, damp: 0.4, size: 1.15, er: [[45, 0.28, 0.5], [82, 0.24, -0.5], [125, 0.12, 0.2]], wet: 0.33 },
    alchemy: { name: '煉金地窖',   t60: 1.7, pre: 0.012, damp: 0.52, size: 0.8, er: [[11, 0.28, 0.3], [19, 0.24, -0.4], [27, 0.2, 0.6], [38, 0.12, -0.2]], wet: 0.3 },
    dungeon: { name: '地城石室',   t60: 1.9, pre: 0.018, damp: 0.5, size: 1, er: [[23, 0.25, -0.3], [41, 0.2, 0.4]], wet: 0.28 }
  };
  const STAGE_NAME = { prep: '預備蓄力', release: '技能釋放', travel: '移動飛行', impact: '命中爆發', sustain: '持續狀態', tail: '結束殘響' };
  const STAGE_ORDER = ['prep', 'release', 'travel', 'impact', 'sustain', 'tail'];
  // 疊很多招時誰比較重要(數字大 = 比較不會被壓)
  const STAGE_PRI = { impact: 5, release: 4, travel: 3, prep: 3, sustain: 2, tail: 1 };

  const L = {};   // 設計清單

  /* ═══════════ 盧恩:諸神黃昏‧曜日斬 ═══════════
     遊戲:ArcCast.charge 0.4 秒 → 劈下 220 火焰巨斬(必爆擊),0.48 秒再補一道亮弧。
     聲音:ᛏ 戰神符石升起(石頭的共鳴)、北地戰鼓兩記、號角在蓄力時慢慢吹滿;
           火被吸進刀身(倒放的火焰)、刀刃燒熱的金屬嘶鳴 → 0.4 秒巨劍劈落(重風壓 + 刀刃哨音)
           → 必爆擊:青銅巨刃砸地、火焰爆開、地面震 → 火柱沿刀路一根根爆起 → 號角的長音與餘燼。 */
  L.ragnarok = {
    id: 'ragnarok', idea: 'ᛏ 戰神符石升起、北地戰鼓兩記、號角在蓄力時吹滿;火被吸進刀身、刀刃燒熱嘶鳴 → 0.4 秒巨劍劈落(重風壓 + 刀刃哨音)→ 必爆擊:青銅巨刃砸地、火焰爆開、火星四濺 → 火柱沿刀路一根根爆起 → 黃昏的長號與餘燼。',
    name: '諸神黃昏‧曜日斬', school: 'rune', kind: 'ult', cards: 'ᚲ ᛏ ᛋ(火炬、戰神、太陽)',
    text: '蓄力 0.4 秒後劈下 220 點火焰巨斬,必定爆擊', hits: [0.4, 0.48], target: -12.5,
    beats: [[0, '符石升起・開始蓄力'], [0.4, '巨劍劈下(判定)'], [0.48, '第二道亮弧'], [0.6, '火柱沿刀路爆起']],
    stages: {
      prep: { t0: 0, len: 1.4, fn(c) {
        const { V, D } = c;
        c.put(V.stone(165, 0.9), 0, 0.55, 0);                         // 符石落定
        c.wide(V.runeHum(82, 0.5, { env: [[0, 0], [0.42, 1], [0.5, 0]] }), 0, 0.35, 0.6);
        c.put(V.drum(52, { size: 1.5, t60: 0.9 }), 0.0, 0.34, -0.15);   // 北地戰鼓兩記(蓄力只是預告,不能比劈下去還重)
        c.put(V.drum(49, { size: 1.5, t60: 0.9 }), 0.2, 0.3, 0.15);
        c.wide(V.horn(73.4, 0.62, { env: [[0, 0], [0.38, 1], [0.5, 0.9], [0.62, 0]], scoop: 0.08 }), 0.0, 0.3, 0.7);
        c.wide(V.horn(146.8, 0.6, { env: [[0, 0], [0.4, 1], [0.6, 0]], scoop: 0.06 }), 0.02, 0.16, 0.8);   // 號角上方的八度,讓小喇叭也聽得到號角
        const suck = D.reverse(V.fireRoar(0.42, { intensity: 1.3 })); D.fade(suck, c.sr, 0.08, 0.01);
        c.wide(suck, 0.0, 0.38, 0.8);                                   // 火往刀上聚
        c.put(V.metalScrape(0.3, 1350), 0.11, 0.22, 0.25);             // 刀刃燒熱的嘶鳴
      } },
      release: { t0: 0.3, len: 0.7, fn(c) {
        const { V } = c;
        c.put(V.swordSwing(0.2, { size: 1.8 }), 0.0, 1, t => -0.7 + 1.4 * Math.min(1, t / 0.2));  // 劈落:從左上往右下
        c.wide(V.horn(110, 0.6, { env: [[0, 0.4], [0.1, 1], [0.6, 0]], scoop: 0.03 }), 0.08, 0.45, 0.8);
      } },
      travel: { t0: 0.38, len: 0.8, fn(c) {
        const { V } = c;
        c.put(V.fireRoar(0.5, { intensity: 1.2, env: [[0, 0], [0.04, 1], [0.5, 0]] }), 0.0, 0.5, t => -0.6 + 1.2 * Math.min(1, t / 0.12));  // 刀路上的火
      } },
      impact: { t0: 0.4, len: 2.4, fn(c) {
        const { V } = c;
        c.put(V.impact({ w: 2.1, tone: 150, mid: 1.4, crackF: 1700, crack: 1.4, debris: 14, debrisF: 2600, subG: 0.75 }), 0.0, 1, 0.05);   // 必爆擊
        c.put(V.metal(310, 1.5, { ratios: [1, 2.43, 3.9, 5.6, 8.1], lp: 5200 }), 0.0, 0.42, 0.1);  // 青銅巨刃
        c.put(V.metal(1180, 1.1, { ratios: [1, 1.52, 2.11, 2.9], lp: 6500 }), 0.0, 0.2, -0.1);     // 刃口的亮響(刀身被敲響)
        c.wide(V.fireBlast(1.6, { subG: 0.3 }), 0.008, 0.8, 0.5);
        c.wide(V.shockwave(1.3, { f: 40 }), 0.0, 0.28, 0.4);
        c.wide(V.crackle(0.5, 90, { shape: u => Math.exp(-u * 5) }), 0.01, 0.5, 0.9);   // 火星四濺
        c.put(V.impact({ w: 0.9, tone: 150, crackF: 2200, debris: 4 }), 0.08, 0.45, 0.35);   // 第二道亮弧
        c.put(V.swordSwing(0.12, { size: 1 }), 0.03, 0.3, t => 0.5 - t * 6);
        c.wide(V.gong(58, 2.2, { lp: 3800 }), 0.02, 0.16, 0.9);           // 曜日日冕
      } },
      sustain: { t0: 0.5, len: 2.0, fn(c) {
        const { V } = c;
        [[0, -0.15], [0.08, 0.15], [0.16, -0.35], [0.24, 0.4]].forEach(([t, p], i) => c.put(V.fireBlast(0.55 + 0.1 * i), t, 0.42, p));  // 火柱沿刀路爆起
        c.wide(V.fireRoar(1.6, { intensity: 1, env: [[0, 0], [0.1, 1], [0.8, 0.6], [1.6, 0]] }), 0.05, 0.45, 0.9);
        c.wide(V.crackle(1.6, 55, { shape: u => Math.exp(-u * 2.2) }), 0.05, 0.42, 0.9);
      } },
      tail: { t0: 1.05, len: 3.4, fn(c) {
        const { V } = c;
        c.wide(V.horn(73.4, 2.4, { env: [[0, 0], [0.5, 0.8], [1.2, 0.6], [2.4, 0]], scoop: 0.02, voices: 4 }), 0.0, 0.32, 0.9);  // 黃昏的長號
        c.wide(V.horn(110, 2.0, { env: [[0, 0], [0.6, 0.6], [2.0, 0]], scoop: 0.02 }), 0.15, 0.22, 0.9);
        c.wide(V.horn(146.8, 2.0, { env: [[0, 0], [0.5, 0.7], [2.0, 0]], scoop: 0.02 }), 0.05, 0.13, 0.9);
        c.wide(V.rumble(2.6, { lo: 50, hi: 160 }), 0.0, 0.13, 0.8);
        c.wide(V.crackle(2.8, 9, { f: 2000 }), 0.2, 0.3, 1);              // 餘燼
      } }
    }
  };

  /* ═══════════ 塔羅:末日審判‧月蝕 ═══════════
     遊戲:時停 1.5 秒(敵人不動,玩家照常)→ 每隻怪掛上月蝕印記 → 1.05 秒末日裂隙 → 1.5 秒一起引爆。
     聲音:三張牌翻開、大教堂聖鐘一敲 → 時鐘的滴答越走越慢直到停住(唱盤停下)→
           時停中:暗色合唱的月亮升起、豎琴往下的命運琶音、每個印記一顆小黑鐘
           → 裂隙撕開、倒放的鐘把氣吸回來 → 1.5 秒審判號角 + 大鐘 + 所有印記碎裂。 */
  L.tDoom = {
    id: 'tDoom', idea: '三張牌翻開、大教堂聖鐘一敲 → 時鐘越走越慢直到停住(像唱盤停下)→ 時停中:暗色合唱的黑月升起、豎琴往下的命運琶音、每個印記一顆小黑鐘 → 1.05 秒裂隙撕開、倒放的鐘把氣吸回來 → 1.5 秒審判號角 + 大鐘 + 所有印記碎裂。',
    name: '末日審判‧月蝕', school: 'tarot', kind: 'ult', cards: '月亮、審判、世界',
    text: '時停 1.5 秒,全場打上月蝕印記;時間一動一起引爆:扣 30% 血(王 15%)再 60 點', hits: [1.5], target: -12.5,
    beats: [[0, '翻牌・時間停止'], [0.15, '印記一一掛上'], [1.05, '末日裂隙'], [1.5, '時間一動・全部引爆(判定)']],
    stages: {
      prep: { t0: 0, len: 2.4, fn(c) {
        const { V, D, R } = c;
        [0, 0.05, 0.1].forEach((t, i) => { const f = D.bp(D.white(R, c.n(0.04)), c.sr, 3200 + i * 500, 1); D.mul(f, D.decay(c.sr, f.length, 0.001, 0.035)); c.put(f, t, 0.35, -0.4 + i * 0.4); });   // 翻牌
        c.wide(V.bell(mt(54), 4.5, { lp: 5500 }), 0.02, 0.62, 0.5);          // 聖鐘 F#3(大教堂主鐘的打擊音)
        c.wide(V.bell(mt(42), 4.5, { lp: 4000 }), 0.02, 0.36, 0.5);          // 同一口鐘的低音嗡
        // 時鐘:滴答越來越慢、音高越來越低,停住
        [0, 0.14, 0.32, 0.56].forEach((t, i) => c.put(V.tick(2600 - i * 380), t, 0.4 - i * 0.07, i % 2 ? 0.25 : -0.25));
      } },
      release: { t0: 0, len: 1.6, fn(c) {
        const { V, D } = c;
        const amb = V.choir([62, 65, 69], 1.2, { vowel: 'ah', voices: 2, env: [[0, 1], [1.2, 1]] });
        c.wide(V.tapeStop(amb, 0.55), 0.0, 0.55, 0.6);                        // 世界的聲音停下來
        const drop = D.sine(c.sr, c.n(0.6), t => 180 * Math.exp(-t * 6) + 35); D.mul(drop, D.decay(c.sr, drop.length, 0.003, 0.5)); c.put(drop, 0.03, 0.55, 0);
      } },
      sustain: { t0: 0.1, len: 1.6, fn(c) {
        const { V, R } = c;
        c.wide(V.choir([38, 45, 50, 53], 1.45, { vowel: 'oo', voices: 3, env: [[0, 0], [0.6, 1], [1.4, 0.9], [1.45, 0.2]], lp: 3200 }), 0.0, 0.5, 0.9);  // 黑月升起
        c.wide(V.cosmicDrone(36.7, 1.45, { open: 6, env: [[0, 0], [0.8, 1], [1.45, 0.3]] }), 0.0, 0.26, 0.9);
        c.wide(V.harpGliss([86, 81, 77, 74, 69, 65, 62, 57], 0.55), 0.05, 0.3, 0.7);   // 命運往下
        const marks = c.N(8);
        for (let i = 0; i < marks; i++) c.put(V.bell(mt(74 + [0, 3, 5, 7, 10, 12, 15, 17][i % 8]), 0.9, { lp: 6000, strike: 0.1 }), 0.08 + i * 0.07 + R() * 0.02, 0.16, (R() * 2 - 1) * 0.8);   // 印記一顆顆掛上
        c.wide(V.gravityWarp(0.5, { f: 90, rate: 1.2, env: [[0, 0], [0.4, 1], [0.5, 0.4]] }), 0.95, 0.45, 0.8);   // 1.05 裂隙撕開
      } },
      travel: { t0: 0.9, len: 0.62, fn(c) {
        const { V } = c;
        const b = V.bell(mt(54), 2.2, { lp: 6000 }); c.wide(V.reverseSwell(b, 0.6), 0.0, 0.7, 0.7);   // 氣被吸回來,0.6 秒後正好 1.5
      } },
      impact: { t0: 1.5, len: 3.2, fn(c) {
        const { V, R } = c;
        c.put(V.impact({ w: 1.9, tone: 130, crackF: 1500, debris: 6, subG: 0.8 }), 0.0, 0.9, 0);
        c.wide(V.horn(mt(50), 1.4, { vowel: [[600, 120, 1], [1100, 160, 0.7], [2300, 260, 0.25]], env: [[0, 0.2], [0.05, 1], [0.6, 0.7], [1.4, 0]], scoop: 0.02, voices: 4 }), 0.0, 0.5, 0.8);   // 審判的號角
        c.wide(V.horn(mt(57), 1.3, { vowel: [[620, 120, 1], [1150, 160, 0.7], [2400, 260, 0.25]], env: [[0, 0.2], [0.05, 1], [0.6, 0.6], [1.3, 0]], scoop: 0.02 }), 0.01, 0.4, 0.8);
        c.wide(V.bell(mt(38), 6, { lp: 4500, amps: [0.3, 1, 0.6, 0.45, 0.7, 0.3, 0.25, 0.2, 0.14, 0.09, 0.05] }), 0.0, 0.75, 0.6);                 // 大鐘(嗡音收一點,主音與泛音撐場)
        c.wide(V.bell(mt(50), 4, { lp: 5500 }), 0.004, 0.4, 0.6);               // 大鐘上方的打擊音
        for (let i = 0; i < c.N(8); i++) c.put(V.glass(1900 + R() * 1600, 0.45), 0.01 + i * 0.012 + R() * 0.01, 0.2, (R() * 2 - 1) * 0.9);   // 印記一起碎
        c.wide(V.shockwave(1.2, { f: 38 }), 0.0, 0.32, 0.5);
      } },
      tail: { t0: 2.4, len: 3.2, fn(c) {
        const { V } = c;
        c.wide(V.choir([50, 57, 62, 65], 2.6, { vowel: 'ah', env: [[0, 0], [0.4, 0.7], [2.6, 0]], lp: 4200 }), 0.0, 0.28, 0.9);
        c.wide(V.harp(50, { dur: 2.8, t60: 3 }), 0.3, 0.35, 0.4);
        c.wide(V.sparkle(2.2, 10, { lo: 2500, hi: 6000, shape: u => 1 - u }), 0.1, 0.2, 1);
      } }
    }
  };

  /* ═══════════ 易經:水火既濟‧冰火兩重天 ═══════════
     遊戲:出手當下(0 秒)冰雹 40 點並緩速 → 0.5 秒地火燒 3.5 秒(每 0.5 秒 16 點)。
     聲音:古琴一聲(坎・水)、冷風往下壓 → 冰雹一片砸下、冰裂鋪開 →
           0.5 秒太極翻面(玉磬一陰一陽、古琴往上滑)→ 離火從冰縫竄起、蒸氣嘶 → 地火燃燒,
           每次判定一個輕輕的「轟」,竹笛一段 → 火熄成餘燼,古琴泛音收尾。 */
  L.iDual = {
    id: 'iDual', idea: '古琴一聲(坎・水)、冷風往下壓 → 冰雹一片砸下、冰裂鋪開 → 0.5 秒太極翻面(玉磬一陰一陽、古琴往上滑)→ 離火從冰縫竄起、蒸氣嘶 → 地火燃燒,每次判定一個輕輕的「轟」,竹笛一段 → 火熄成餘燼,古琴泛音收尾(山谷回音)。',
    name: '水火既濟‧冰火兩重天', school: 'iching', kind: 'ult', cards: '離、離、坎',
    text: '二段:先降冰雹 40 點並緩速,接著地火燒 3.5 秒,每 0.5 秒 16 點', hits: [0, 0.5], ticks: [1, 1.5, 2, 2.5, 3, 3.5], target: -13,
    beats: [[0, '坎・冰雹砸下(判定)'], [0.5, '太極翻面・地火燃起'], [1, '地火每 0.5 秒'], [4, '火勢收尾']],
    stages: {
      prep: { t0: 0, len: 3, fn(c) {
        const { V } = c;
        c.wide(V.guqin(43, 2.8, { slide: -2, slideAt: 0.12, slideDur: 0.3, t60: 3 }), 0.0, 0.55, 0.4);   // 坎:低音古琴往下按
      } },
      release: { t0: 0, len: 0.6, fn(c) {
        const { V } = c;
        c.wide(V.whoosh(0.35, { f0: 3000, f1: 600, peak: 0.25, q: 1.2 }), 0.0, 0.55, 0.8);   // 冷風往下壓
      } },
      impact: { t0: 0, len: 1.6, fn(c) {
        const { V } = c;
        c.put(V.impact({ w: 1.1, tone: 160, crackF: 3200, crack: 1.2, mid: 0.6 }), 0.0, 0.8, 0);
        c.wide(V.hail(0.45, 70, { front: 1.8 }), 0.0, 0.85, 1);
        c.wide(V.iceCrack(0.55), 0.04, 0.6, 0.8);                    // 冰裂鋪滿
        c.wide(V.creak(0.5, { f: 1200, r0: 60, r1: 220 }), 0.1, 0.18, 0.6);
      } },
      travel: { t0: 0.44, len: 2.6, fn(c) {
        const { V } = c;
        c.put(V.bell(mt(57), 1.6, { ratios: [1, 2.76, 5.4, 8.9], amps: [1, 0.4, 0.2, 0.1], lp: 6000 }), 0.0, 0.32, -0.45);   // 玉磬:陰
        c.put(V.bell(mt(69), 1.6, { ratios: [1, 2.76, 5.4, 8.9], amps: [1, 0.4, 0.2, 0.1], lp: 7000 }), 0.06, 0.3, 0.45);    // 玉磬:陽
        c.wide(V.guqin(55, 2.4, { slide: 5, slideAt: 0.04, slideDur: 0.25 }), 0.04, 0.4, 0.4);   // 水 → 火,往上滑
      } },
      sustain: { t0: 0.5, len: 4.1, fn(c) {
        const { V, D, R } = c;
        c.put(V.ignite(0.7), 0.0, 0.75, 0);                           // 離火從冰縫竄起
        c.wide(V.fizz(0.9, { shape: u => Math.exp(-u * 3) }), 0.02, 0.3, 0.8);   // 火碰到冰:蒸氣
        c.wide(V.fireRoar(3.6, { intensity: 1, env: [[0, 0], [0.2, 1], [3.0, 0.75], [3.6, 0]] }), 0.03, 0.45, 1);
        c.wide(V.crackle(3.5, 34, { shape: u => 1 - u * 0.5 }), 0.05, 0.3, 1);
        for (let k = 1; k <= 6; k++) c.put(V.ignite(0.35), k * 0.5, 0.18, (R() - 0.5) * 0.8);   // 每 0.5 秒判定:輕輕一轟
        const drip = V.bubbles(1.4, 12, { lo: 900, hi: 2600, shape: u => 1 - u }); c.wide(drip, 0.2, 0.16, 0.9);   // 冰化成水
        c.wide(V.dizi([[76, 0.25, 0.32], [79, 0.57, 0.22], [81, 0.79, 0.7], [79, 1.55, 0.25], [74, 1.8, 0.9]]), 0.0, 0.2, 0.5);   // 竹笛
      } },
      tail: { t0: 3.8, len: 2.6, fn(c) {
        const { V } = c;
        c.wide(V.crackle(2, 8, { f: 1800 }), 0.0, 0.2, 1);
        c.wide(V.fizz(1.2, { shape: u => 1 - u }), 0.1, 0.12, 0.9);
        c.wide(V.guqin(62, 2.4, { harm: true, t60: 2.6 }), 0.25, 0.35, 0.4);   // 泛音收尾
      } }
    }
  };

  /* ═══════════ 占星:九星連珠‧黃道天罰 ═══════════
     遊戲:一道 14 格黃道射線持續 3 秒,每 0.5 秒 45 點真實傷害(0、0.5…2.5 共 6 下)。
     聲音:九顆行星一顆顆排成一直線(每顆一個共鳴音,左右沿著直線)→ 引力被拉緊 →
           空間裂開、射線點燃 → 射線持續嗡鳴(深空的低和弦 + 能量的流動)→
           每 0.5 秒黃道刻痕亮起(水晶劃過 + 小衝擊 + 星光)→ 射線收掉:能量往下沉、空間回彈。 */
  L.aNine = {
    id: 'aNine', idea: '九顆行星一顆顆排成直線(每顆一個共鳴音,左右沿著直線)、引力拉緊 → 空間裂開、射線點燃 → 射線持續嗡鳴(深空的低和弦 + 能量流動)→ 每 0.5 秒黃道刻痕亮起(水晶劃過 + 小衝擊 + 星光)→ 射線收掉:能量往下沉、空間回彈。',
    name: '九星連珠‧黃道天罰', school: 'astro', kind: 'ult', cards: '任意 3 顆行星',
    text: '任意 3 顆行星:黃道射線每 0.5 秒 45 點真實傷害 3 秒', hits: [0, 0.5, 1, 1.5, 2, 2.5], target: -12.5,
    beats: [[0, '九星連成一線・射線點燃(判定)'], [0.5, '每 0.5 秒刻痕'], [3, '射線收束']],
    stages: {
      prep: { t0: 0, len: 2.4, fn(c) {
        const { V } = c;
        const P = [196, 247, 294, 330, 392, 494, 587, 659, 784];   // 九星:G 大調五聲往上
        for (let i = 0; i < c.N(9); i++) c.put(V.planet(P[i] * 0.5, 1.8, { env: [[0, 0], [0.01, 1], [1.8, 0]] }), i * 0.02, 0.16, -0.8 + i * 0.2);
        c.wide(V.gravityWarp(0.4, { f: 70, rate: 2, env: [[0, 1], [0.4, 0]] }), 0.0, 0.3, 0.9);
      } },
      release: { t0: 0, len: 1.8, fn(c) {
        const { V } = c;
        c.put(V.impact({ w: 1.3, tone: 140, crackF: 2400, crack: 1.1, mid: 1.1 }), 0.0, 0.8, 0);   // 空間裂開
        c.wide(V.shockwave(1.0, { f: 45 }), 0.0, 0.3, 0.6);
        c.wide(V.sparkle(0.5, 60, { lo: 3000, hi: 7500, shape: u => 1 - u }), 0.0, 0.3, 1);
      } },
      sustain: { t0: 0.02, len: 3.3, fn(c) {
        const { V } = c;
        c.wide(V.beamHum(3.05, 73.4, { stream: 0.55, env: [[0, 0], [0.05, 1], [2.85, 0.95], [3.05, 0]] }), 0.0, 0.55, 0.6);
        c.wide(V.cosmicDrone(41.2, 3.1, { open: 12, env: [[0, 0], [0.2, 1], [2.9, 0.9], [3.1, 0]] }), 0.0, 0.24, 1);
        const chord = V.planet(196, 3.0, { env: [[0, 0], [0.15, 1], [2.8, 0.8], [3.0, 0]] }); c.wide(chord, 0.0, 0.2, 0.9);   // 行星和弦(G 與 D),放在小喇叭放得出來的高度
        c.wide(V.planet(293.7, 3.0, { env: [[0, 0], [0.2, 1], [2.8, 0.7], [3.0, 0]] }), 0.0, 0.16, 0.9);
      } },
      impact: { t0: 0, len: 3.4, fn(c) {
        const { V, R } = c;
        const step = [0, 2, 4, 7, 9, 12];
        for (let k = 0; k < 6; k++) {
          const t = k * 0.5;
          c.put(V.glass(mt(84 + step[k]) * (1 + (R() - 0.5) * 0.01), 0.7), t, 0.32, (R() - 0.5) * 0.6);   // 刻痕
          c.put(V.impact({ w: 0.7, tone: 220, crackF: 3600, mid: 0.4 }), t + 0.003, 0.38, (R() - 0.5) * 0.4);
          c.wide(V.sparkle(0.3, 50, { lo: 3500, hi: 7000, shape: u => 1 - u }), t, 0.14, 1);
        }
      } },
      tail: { t0: 2.95, len: 3.2, fn(c) {
        const { V } = c;
        const hum = V.beamHum(1.2, 73.4, { env: [[0, 1], [1.2, 1]] }); c.wide(V.tapeStop(hum, 0.8), 0.0, 0.45, 0.6);   // 能量往下沉
        c.wide(V.gravityWarp(2.2, { f: 60, rate: 0.4, env: [[0, 0.8], [0.3, 1], [2.2, 0]] }), 0.05, 0.3, 1);
        c.wide(V.sparkle(2.6, 8, { lo: 2000, hi: 5000, shape: u => 1 - u }), 0.2, 0.18, 1);
      } }
    }
  };

  /* ═══════════ 天干地支:壬癸辛・人中三奇・鯤鵬化劍 ═══════════
     遊戲:出手當下北冥巨浪推開全場 40 點 → 0.4 秒鯤化為鵬(回 20 血、20 護盾)→ 0.8 秒起每 0.06 秒放出一把莫邪飛劍追擊(共 6 把)。
     聲音:廟鑼 → 北冥巨浪捲過全場、鯤在深海裡長鳴 → 水柱往上翻、大鵬一聲長嘯、兩下巨翼 →
           護盾的玉鳴 → 六把劍依序出鞘(金屬滑出 + 劍鳴)、追擊的劍風 → 一把把刺中 → 遠處的鵬鳴回音。 */
  L.gzQiHuman = {
    id: 'gzQiHuman', idea: '廟鑼 → 北冥巨浪捲過全場、鯤在深海裡長鳴 → 水往上翻、大鵬一聲長嘯、兩下巨翼、護盾玉鳴 → 六把莫邪劍依序出鞘(金屬滑出 + 劍鳴)、追擊的劍風 → 一把把刺中 → 遠處的鵬鳴回音。',
    name: '鯤鵬化劍', fullName: '壬癸辛・人中三奇・鯤鵬化劍', school: 'ganzhi', kind: 'ult', cards: '壬、癸、辛',
    text: '自動三段:北冥巨浪推開全場 40 點並弄濕 → 鯤化為鵬回 20 血、得 20 護盾 → 6 把莫邪飛劍追擊各 22 點', hits: [0], estHits: [1.15, 1.21, 1.27, 1.33, 1.39, 1.45], target: -12.5,
    beats: [[0, '北冥巨浪(判定)'], [0.4, '鯤化為鵬・回血護盾'], [0.8, '六把飛劍出鞘'], [1.15, '飛劍刺中(約)']],
    stages: {
      prep: { t0: 0, len: 3, fn(c) {
        const { V } = c;
        c.wide(V.gong(62, 2.8, { lp: 4000 }), 0.0, 0.35, 0.6);
        c.wide(V.whaleCall(1.8, { f: 62 }), 0.02, 0.6, 0.6);           // 鯤
      } },
      release: { t0: 0, len: 1.7, fn(c) {
        const { V } = c;
        c.wide(V.wave(1.4, { size: 1.7, crest: 0.12 }), 0.0, 0.9, 1);    // 北冥巨浪,出手就打到
        c.put(V.splash(1.6), 0.0, 0.55, 0);
        c.wide(V.rumble(1.4, { lo: 45, hi: 140 }), 0.0, 0.45, 0.8);
      } },
      sustain: { t0: 0.36, len: 2.2, fn(c) {
        const { V } = c;
        c.wide(V.whoosh(0.4, { f0: 300, f1: 2200, peak: 0.85, q: 1.3 }), 0.0, 0.45, 0.7);   // 水往上翻
        c.wide(V.birdCry(1.1, { f: 820, contour: u => 0.8 + 0.5 * Math.sin(Math.PI * Math.min(1, u * 1.6)) - 0.3 * u, trill: 0.03, trillF: 22 }), 0.06, 0.55, 0.5);   // 大鵬長嘯
        c.put(V.wingFlaps(2, 0.3, { size: 1.8 }), 0.12, 0.6, 0);
        c.put(V.bell(mt(76), 1.4, { ratios: [1, 2.76, 5.4, 8.9], amps: [1, 0.5, 0.25, 0.12], lp: 6500 }), 0.05, 0.22, 0.2);   // 護盾玉鳴
        c.put(V.bell(mt(83), 1.2, { ratios: [1, 2.76, 5.4, 8.9], amps: [1, 0.5, 0.25, 0.12], lp: 7000 }), 0.12, 0.18, -0.2);
      } },
      travel: { t0: 0.8, len: 1.0, fn(c) {
        const { V, R } = c;
        for (let i = 0; i < 6; i++) {
          const t = i * 0.06, pn = Math.sin(i * Math.PI / 3) * 0.8;
          c.put(V.metalScrape(0.12, 1700 + i * 90), t, 0.25, pn);            // 出鞘
          c.put(V.metal(1900 + i * 110, 0.5, { lp: 7000 }), t + 0.05, 0.12, pn);   // 劍鳴
          c.put(V.arrowFly(0.32, { f: 2100 + R() * 400 }), t + 0.05, 0.22, t2 => pn * (1 - t2 * 2));
        }
      } },
      impact: { t0: 1.15, len: 1.2, fn(c) {
        const { V, R } = c;
        for (let i = 0; i < 6; i++) {
          const t = i * 0.06 + R() * 0.015, pn = (R() * 2 - 1) * 0.7;
          c.put(V.impact({ w: 0.8, tone: 200, crackF: 3000, mid: 0.5, crack: 0.8 }), t, 0.5, pn);
          c.put(V.metal(1300 + R() * 500, 0.35, { lp: 6500 }), t, 0.14, pn);
        }
      } },
      tail: { t0: 1.6, len: 3, fn(c) {
        const { V } = c;
        c.wide(V.birdCry(1.0, { f: 700, trill: 0.025, env: [[0, 0], [0.1, 0.6], [1, 0]] }), 0.2, 0.15, 0.8);   // 遠處的鵬鳴
        c.wide(V.bubbles(1.5, 8, { lo: 700, hi: 2200, shape: u => 1 - u }), 0.0, 0.14, 1);
        c.wide(V.gong(62, 2.4, { lp: 3000 }), 0.0, 0.1, 0.8);
      } }
    }
  };

  /* ═══════════ 天干地支:寅午戌・三合火局・金烏焚天 ═══════════
     遊戲:十隻金烏從天而降,第 0.15 + 0.18×i 秒各砸中一次 40 點火傷。
     聲音:日輪(大鑼慢慢開花)、遠處一群金烏啼叫 → 每隻俯衝的破空聲(由高往低)剛好結束在砸中那一刻
           → 每一下:火焰爆開(左右輪流)→ 底下的火越燒越旺 → 餘燼、日輪的尾音。 */
  L.gzSanFire = {
    id: 'gzSanFire', idea: '日輪(大鑼慢慢開花)、遠處一群金烏啼叫 → 十隻金烏各自俯衝,破空聲由高往低、剛好結束在砸中那一刻 → 每一下火焰爆開(左右輪流)→ 底下的火越燒越旺 → 餘燼與遠方一聲烏啼。',
    name: '金烏焚天', fullName: '寅午戌・三合火局・金烏焚天', school: 'ganzhi', kind: 'ult', cards: '寅、午、戌',
    text: '十隻金烏從天而降,每隻砸中 40 點火傷', hits: Array.from({ length: 10 }, (_, i) => +(0.15 + i * 0.18).toFixed(2)), target: -12.5,
    beats: [[0, '日輪升起・金烏齊鳴'], [0.15, '第一隻砸中(判定)'], [1.77, '第十隻']],
    stages: {
      prep: { t0: 0, len: 3.2, fn(c) {
        const { V, R } = c;
        c.wide(V.gong(55, 3.0, { lp: 4500 }), 0.0, 0.4, 0.8);
        for (let i = 0; i < c.N(4); i++) c.put(V.crowCaw({ f: 560 + R() * 160 }), 0.02 + i * 0.07, 0.25, (R() * 2 - 1) * 0.8);
      } },
      travel: { t0: 0, len: 2.0, fn(c) {
        const { V, R } = c;
        for (let i = 0; i < 10; i++) {
          const hit = 0.15 + i * 0.18, d = 0.16, pn = (i % 2 ? 0.5 : -0.5) * (0.6 + R() * 0.4);
          c.put(V.whoosh(d, { f0: 3500, f1: 900, peak: 0.85, q: 2.2, body: 0.3 }), hit - d, 0.42, pn);   // 由高往低的破空
          if (i % 3 === 1) c.put(V.crowCaw({ f: 600 + R() * 120 }), hit - 0.12, 0.2, pn);
        }
      } },
      impact: { t0: 0.15, len: 2.6, fn(c) {
        const { V, R } = c;
        for (let i = 0; i < 10; i++) {
          const t = i * 0.18, pn = (i % 2 ? 0.5 : -0.5) * (0.6 + R() * 0.4);
          c.put(V.fireBlast(0.75 + R() * 0.15), t, 0.62, pn);
          c.put(V.impact({ w: 0.9, tone: 130, crackF: 2000, debris: 3 }), t, 0.42, pn);
        }
      } },
      sustain: { t0: 0.2, len: 2.6, fn(c) {
        const { V } = c;
        c.wide(V.fireRoar(2.4, { intensity: 1.1, env: [[0, 0], [1.6, 1], [2.4, 0]] }), 0.0, 0.42, 1);
      } },
      tail: { t0: 1.9, len: 2.8, fn(c) {
        const { V } = c;
        c.wide(V.crackle(2.4, 10, { f: 2100 }), 0.0, 0.25, 1);
        c.wide(V.rumble(1.8, { lo: 50, hi: 150 }), 0.0, 0.3, 0.8);
        c.put(V.crowCaw({ f: 520, lp: 3000 }), 0.5, 0.08, 0.6);
      } }
    }
  };

  /* ═══════════ 鍊金術:大業‧鉛化黃金 ═══════════
     遊戲:出手當下全場灌鉛 20 點、減速、往你身邊拉 → 1 秒後金光灑落全場 90 點,打倒的怪各掉 3 枚金幣。
     聲音:燒瓶一碰、坩堝開始冒泡、大齒輪咬合 → 熔鉛「轟」地灌滿全場(很黏、很重)→
           鉛把怪往中間拖(低沉的金屬呻吟 + 熔鉛冒泡 + 齒輪越轉越快 + 晶體一顆顆長出來)
           → 1 秒:轉化完成,黃金的鐘聲爆開、光輝升起 → 金幣灑落滿地。 */
  L.alOpus = {
    id: 'alOpus', idea: '燒瓶一碰、大齒輪咬合越轉越快 → 熔鉛「轟」地灌滿全場(很黏、很重,沒有亮的碎)→ 鉛把怪往中間拖(金屬呻吟、熔鉛冒泡、晶體一顆顆長出來)→ 1 秒轉化完成:黃金的鐘聲爆開、光輝與合唱升起 → 金幣灑落滿地。',
    name: '大業‧鉛化黃金', school: 'alchemy', kind: 'ult', cards: '鉛、金、投射',
    text: '二段:全場灌鉛 20 點、減速 60% 3 秒並往你身邊拉 → 1 秒後金光灑落全場 90 點,打倒的怪各掉 3 枚金幣', hits: [0, 1], target: -12.5,
    beats: [[0, '灌鉛(判定)・往中間拉'], [0.55, '晶體析出'], [1, '鉛化黃金(判定)'], [1.15, '金幣灑落']],
    stages: {
      prep: { t0: 0, len: 1.3, fn(c) {
        const { V } = c;
        c.put(V.glass(1650, 1.0), 0.0, 0.35, -0.3);                     // 燒瓶一碰
        c.put(V.gears(1.0, 7, { f: 700, accel: true, grindF: 110 }), 0.0, 0.4, 0.2);   // 大齒輪咬合、越轉越快
      } },
      release: { t0: 0, len: 1.6, fn(c) {
        const { V } = c;
        c.put(V.impact({ w: 1.5, tone: 75, crackF: 900, crack: 0.5, mid: 1.2, debris: 0 }), 0.0, 0.75, 0);   // 重、悶,沒有亮的碎
        c.wide(V.splash(2), 0.0, 0.35, 0.6);
        c.wide(V.molten(1.3, { env: [[0, 0], [0.05, 1], [1.0, 0.7], [1.3, 0]] }), 0.0, 0.7, 0.9);
      } },
      sustain: { t0: 0.05, len: 1.1, fn(c) {
        const { V, D } = c;
        const groan = D.sine(c.sr, c.n(0.95), t => 120 * Math.exp(-t * 0.7)); const g2 = D.resonate(D.mix(groan, D.svf(D.brown(c.R, groan.length), c.sr, 'lp', 500), 0.8), c.sr, D.modesFrom(c.R, 160, D.RATIO.plate.slice(0, 5), 0.6), 25);
        D.mul(g2, D.env(c.sr, g2.length, [[0, 0], [0.2, 1], [0.9, 0.6], [0.95, 0]])); c.wide(V.norm(g2), 0.0, 0.3, 0.6);   // 金屬呻吟
        const pull = D.reverse(V.whoosh(0.8, { f0: 300, f1: 1400, peak: 0.6 })); c.wide(pull, 0.1, 0.35, 0.9);   // 往中間拖
        c.wide(V.crystalGrow(0.42, { f: 620, n: 10, oct: 1.4 }), 0.5, 0.35, 0.8);   // 晶體一顆顆長出來
      } },
      impact: { t0: 1.0, len: 3.2, fn(c) {
        const { V } = c;
        c.put(V.impact({ w: 1.4, tone: 140, crackF: 3200, crack: 0.6, mid: 0.6 }), 0.0, 0.7, 0);
        c.wide(V.bell(mt(64), 3.2, { lp: 7500, strike: 0.4 }), 0.0, 0.7, 0.6);     // 黃金的鐘
        c.wide(V.bell(mt(71), 2.6, { lp: 8000 }), 0.012, 0.45, 0.6);
        c.wide(V.goldShimmer(1.8, { root: 76 }), 0.02, 0.5, 1);
        c.wide(V.choir([64, 71, 76], 1.6, { vowel: 'ah', env: [[0, 0], [0.1, 1], [1.6, 0]], lp: 6500 }), 0.01, 0.3, 0.9);
      } },
      tail: { t0: 1.12, len: 3.2, fn(c) {
        const { V } = c;
        c.wide(V.coins(1.5, 26, { front: 1.6 }), 0.0, 0.45, 1);
        c.wide(V.sparkle(2.4, 14, { lo: 5200, hi: 9000, shape: u => 1 - u }), 0.2, 0.14, 1);
      } }
    }
  };

  /* ═══════════ 鍊金術:紅化大成‧不死鳥 ═══════════
     遊戲:化成不死鳥向前衝 7 格(速度 22,約 0.32 秒),沿路 60 點 → 盡頭炸開 30 點,身後火路燒 2 秒;
           5 秒內第一次致命傷改成回 30 血(浴火重生,另外一段聲音)。
     聲音:紅色酊劑瓶碎、火一燒起 → 不死鳥一聲長鳴、巨翼一振 → 化成火往前衝(火焰風壓 + 都卜勒)、
           一路燒過怪的劈啪 → 盡頭炸開 → 身後的火路燃燒、慢慢熄 → 遠處的鳳鳴與上升的火星。 */
  L.alRubedo3 = {
    id: 'alRubedo3', idea: '紅色酊劑瓶碎、火一燒起 → 不死鳥長鳴、巨翼一振 → 化成火往前衝(火焰風壓 + 都卜勒)、一路燒過怪的劈啪 → 盡頭炸開 → 身後火路燃燒慢慢熄 → 遠處的鳳鳴與上升的火星。另有一段「浴火重生」只在保命觸發時響。',
    name: '紅化大成‧不死鳥', school: 'alchemy', kind: 'ult', cards: '任 3 張紅化',
    text: '化成不死鳥向前衝 7 格,沿路 60 點火傷,身後火路燒 2 秒,盡頭炸開 30 點;5 秒內第一次致命傷改成回 30 血', hits: [0.32], target: -12.5,
    beats: [[0, '化身不死鳥・向前衝'], [0.32, '盡頭炸開(判定)'], [0.35, '火路燃燒 2 秒']],
    stages: {
      prep: { t0: 0, len: 1.0, fn(c) {
        const { V, R } = c;
        for (let i = 0; i < c.N(5); i++) c.put(V.glass(2200 + R() * 1800, 0.3), i * 0.008, 0.18, (R() - 0.5));   // 酊劑瓶碎
        c.put(V.ignite(0.5), 0.0, 0.6, 0);
      } },
      release: { t0: 0, len: 1.5, fn(c) {
        const { V } = c;
        c.wide(V.birdCry(1.2, { f: 1050, contour: u => 0.85 + 0.45 * Math.sin(Math.PI * Math.min(1, u * 1.8)) - 0.25 * u, trill: 0.04, trillF: 26 }), 0.02, 0.6, 0.6);   // 鳳鳴
        c.put(V.wingFlaps(1, 0.2, { size: 2 }), 0.0, 0.6, 0);
      } },
      travel: { t0: 0, len: 0.8, fn(c) {
        const { V, R } = c;
        c.put(V.whoosh(0.36, { f0: 250, f1: 2800, peak: 0.8, q: 1, body: 0.9 }), 0.0, 0.8, t => -0.2 + t * 1.6);   // 往前衝
        c.put(V.fireRoar(0.4, { intensity: 1.3, env: [[0, 0], [0.05, 1], [0.4, 0.3]] }), 0.0, 0.6, t => -0.2 + t * 1.6);
        for (let i = 0; i < c.N(5); i++) c.put(V.impact({ w: 0.45, tone: 260, crackF: 2600, mid: 0.4 }), 0.05 + i * 0.055 + R() * 0.01, 0.25, (R() - 0.5) * 0.8);   // 一路燒過
      } },
      impact: { t0: 0.32, len: 2.4, fn(c) {
        const { V } = c;
        c.wide(V.fireBlast(1.3), 0.0, 0.85, 0.6);
        c.put(V.impact({ w: 1.3, tone: 110, crackF: 1900, debris: 8 }), 0.0, 0.7, 0.2);
      } },
      sustain: { t0: 0.35, len: 2.4, fn(c) {
        const { V } = c;
        c.wide(V.fireRoar(2.1, { intensity: 0.9, env: [[0, 0], [0.1, 1], [1.6, 0.6], [2.1, 0]] }), 0.0, 0.45, 1);
        c.wide(V.crackle(2.0, 40, { shape: u => 1 - u * 0.7 }), 0.0, 0.3, 1);
      } },
      tail: { t0: 1.6, len: 2.8, fn(c) {
        const { V } = c;
        c.wide(V.birdCry(0.9, { f: 1250, trill: 0.03, env: [[0, 0], [0.08, 0.5], [0.9, 0]] }), 0.2, 0.12, 0.8);
        c.wide(V.sparkle(2.0, 12, { lo: 2500, hi: 6000, shape: u => 1 - u }), 0.0, 0.18, 1);
        c.wide(V.crackle(2.2, 7, { f: 1900 }), 0.0, 0.18, 1);
      } }
    },
    extra: {
      rebirth: { name: '浴火重生(保命觸發)', len: 2.6, fn(c) {
        const { V } = c;
        c.put(V.stone(700, 0.25), 0.0, 0.4, 0);                         // 蛋殼裂
        c.put(V.ignite(0.8), 0.05, 0.7, 0);
        c.wide(V.birdCry(1.3, { f: 1100, contour: u => 0.7 + 0.6 * u - 0.2 * u * u, trill: 0.035 }), 0.15, 0.55, 0.6);
        c.wide(V.choir([69, 73, 76], 1.6, { vowel: 'ah', env: [[0, 0], [0.4, 1], [1.6, 0]] }), 0.1, 0.3, 0.9);
        c.wide(V.sparkle(1.8, 30, { lo: 2500, hi: 6500 }), 0.1, 0.2, 1);
      } }
    }
  };

  /* ═══════════ 占星火象:牡羊、獅子、射手(同一個 aFire,三種完全不同的聲音) ═══════════ */
  // 牡羊:前方 2.8 格爆炸 10 點並撞退,留下火海 3 秒
  L.aries = {
    id: 'aries', idea: '牡羊星一點亮光、低沉的頂撞呼氣 → 羊角往前頂:角質的硬撞 + 衝擊 + 火焰爆開 → 前方火海燃燒(每秒判定時輕輕一轟)。重點是「往前撞」的硬度。',
    name: '牡羊座・火焰羊角衝撞', school: 'astro', kind: 'single', cards: '♈︎ 牡羊',
    text: '火焰羊角衝撞:前方爆炸 10 點並把怪撞退,留下火海每秒 8 點 3 秒', hits: [0.02], ticks: [1, 2], target: -15.5,
    beats: [[0, '羊角往前頂'], [0.02, '撞擊爆炸(判定)'], [0.1, '火海 3 秒']],
    stages: {
      prep: { t0: 0, len: 1.4, fn(c) {
        const { V } = c;
        c.put(V.planet(392, 1.2, { env: [[0, 0], [0.005, 1], [1.2, 0]] }), 0.0, 0.14, 0);    // 牡羊星的亮點
        c.put(V.growl(0.32, { f: 140, vowel: 'a', rough: 0.5, roughF: 48 }), 0.0, 0.35, 0);    // 低沉的頂撞呼氣
      } },
      release: { t0: 0, len: 0.5, fn(c) {
        const { V } = c;
        c.put(V.whoosh(0.12, { f0: 400, f1: 1800, peak: 0.9, q: 1.3 }), -0.0, 0.55, 0);
      } },
      impact: { t0: 0.02, len: 1.8, fn(c) {
        const { V } = c;
        c.put(V.stone(420, 0.22), 0.0, 0.55, 0);                       // 角的硬撞(角質)
        c.put(V.impact({ w: 1.15, tone: 120, crackF: 1500, debris: 5 }), 0.0, 0.85, 0);
        c.wide(V.fireBlast(0.9), 0.006, 0.6, 0.4);
      } },
      sustain: { t0: 0.1, len: 3.2, fn(c) {
        const { V, R } = c;
        c.wide(V.fireRoar(3.0, { intensity: 0.8, env: [[0, 0], [0.15, 1], [2.6, 0.7], [3.0, 0]] }), 0.0, 0.3, 0.6);
        c.wide(V.crackle(2.9, 22), 0.0, 0.2, 0.7);
        [0.9, 1.9].forEach(t => c.put(V.ignite(0.3), t, 0.1, (R() - 0.5) * 0.5));
      } },
      tail: { t0: 2.9, len: 1.8, fn(c) { c.wide(c.V.crackle(1.5, 6, { f: 1900 }), 0.0, 0.16, 0.8); } }
    }
  };
  // 獅子:身邊爆出火環推開貼身的怪、熱度 +15,腳下大片火海 3 秒
  L.leo = {
    id: 'leo', idea: '獅鬃火焰展開 → 一聲獅吼、火環繞身體一圈往外推(悶的推開衝擊)→ 熱度 +15 的升溫嘶聲 → 腳下大片火海。重點是「以自己為中心」的吼與環。',
    name: '獅子座・獅鬃火環', school: 'astro', kind: 'single', cards: '♌︎ 獅子',
    text: '獅鬃火環:熱度額外 +15;身邊爆出火環推開貼身的怪,腳下大片火海每秒 8 點 3 秒', hits: [0.02], ticks: [1, 2], target: -15,
    beats: [[0, '獅鬃展開'], [0.02, '火環爆出(判定)'], [0.25, '熱度 +15'], [0.1, '火海 3 秒']],
    stages: {
      prep: { t0: 0, len: 1.4, fn(c) {
        const { V } = c;
        c.put(V.planet(330, 1.2, { env: [[0, 0], [0.005, 1], [1.2, 0]] }), 0.0, 0.12, 0);
        c.wide(V.ignite(0.25), 0.0, 0.4, 0.6);
      } },
      release: { t0: 0, len: 1.6, fn(c) {
        const { V } = c;
        c.wide(V.lionRoar(1.25), 0.03, 0.7, 0.5);                        // 獅吼
      } },
      impact: { t0: 0.02, len: 1.6, fn(c) {
        const { V } = c;
        c.put(V.impact({ w: 1.0, tone: 110, crackF: 1300, crack: 0.5, mid: 1.1 }), 0.0, 0.6, 0);   // 推開:悶的衝擊
        const ring = V.whoosh(0.4, { f0: 500, f1: 2600, peak: 0.25, q: 1.1 }); c.put(ring, 0.0, 0.5, t => Math.sin(t * 16));   // 火環繞一圈
        c.wide(V.fireBlast(0.8), 0.0, 0.5, 0.9);
      } },
      sustain: { t0: 0.1, len: 3.3, fn(c) {
        const { V, D, R } = c;
        c.wide(V.fireRoar(3.1, { intensity: 0.95, env: [[0, 0], [0.12, 1], [2.7, 0.75], [3.1, 0]] }), 0.0, 0.36, 1);
        c.wide(V.crackle(3.0, 30), 0.0, 0.22, 1);
        const heat = D.svf(D.pink(R, c.n(0.5)), c.sr, 'bp', t => 900 + 3000 * t / 0.5, 4); D.mul(heat, D.env(c.sr, heat.length, [[0, 0], [0.35, 1], [0.5, 0]])); c.wide(V.norm(heat), 0.12, 0.16, 0.7);   // 熱度 +15
        [0.9, 1.9].forEach(t => c.put(V.ignite(0.3), t, 0.1, (R() - 0.5) * 0.7));
      } },
      tail: { t0: 3.0, len: 1.8, fn(c) { c.wide(c.V.crackle(1.5, 6, { f: 1900 }), 0.0, 0.16, 1); } }
    }
  };
  // 射手:射出 10 點追蹤火箭,遠處 5.5 格落下火雨,火海 3 秒
  L.sagittarius = {
    id: 'sagittarius', idea: '弓拉滿的吱 → 弓弦一彈、箭頭點火 → 帶火尾的神箭破空飛出(往前、往右)→ 追中目標 → 遠處火雨一陣陣落下、火海。重點是「遠程」的弦聲與飛行感。',
    name: '射手座・火焰神箭', school: 'astro', kind: 'single', cards: '♐︎ 射手',
    text: '火焰神箭:射出 10 點追蹤火箭,遠處落下火雨,火海每秒 8 點 3 秒', hits: [0.0], estHits: [0.4], ticks: [1, 2], target: -15.5,
    beats: [[0, '拉弓放箭・遠處火雨(判定)'], [0.4, '火箭追中(約)'], [0.1, '火雨 2.4 秒']],
    stages: {
      prep: { t0: 0, len: 1.4, fn(c) {
        const { V } = c;
        c.put(V.planet(440, 1.2, { env: [[0, 0], [0.005, 1], [1.2, 0]] }), 0.0, 0.12, 0);
        c.put(V.bowDraw(0.06), 0.0, 0.25, 0.1);
      } },
      release: { t0: 0.02, len: 0.8, fn(c) {
        const { V } = c;
        c.put(V.bowTwang({ f: 98 }), 0.0, 0.75, 0.05);
        c.put(V.ignite(0.25), 0.01, 0.3, 0.1);
      } },
      travel: { t0: 0.04, len: 0.6, fn(c) {
        const { V } = c;
        c.put(V.arrowFly(0.36, { f: 1500 }), 0.0, 0.45, t => 0.05 + t * 1.2);
        c.put(V.fireRoar(0.36, { intensity: 0.8, env: [[0, 0], [0.04, 1], [0.36, 0.2]] }), 0.0, 0.3, t => 0.05 + t * 1.2);
        c.put(V.sparkle(0.36, 40, { lo: 1800, hi: 4200 }), 0.0, 0.12, t => 0.05 + t * 1.2);   // 彗尾
      } },
      impact: { t0: 0.4, len: 1.2, fn(c) {
        const { V } = c;
        c.put(V.impact({ w: 0.7, tone: 190, crackF: 2400, mid: 0.6 }), 0.0, 0.55, 0.45);   // 火箭追中
        c.put(V.ignite(0.3), 0.004, 0.3, 0.45);
      } },
      sustain: { t0: 0.1, len: 3.3, fn(c) {
        const { V, R } = c;
        for (let i = 0; i < c.N(16); i++) { const t = 0.05 + Math.pow(R(), 1.3) * 2.2, p = 0.3 + (R() - 0.5) * 0.8; c.put(V.whoosh(0.12, { f0: 1900, f1: 700, peak: 0.85, q: 1.6, body: 0.4 }), t, 0.12, p); c.put(V.impact({ w: 0.35, tone: 300, crackF: 2800, mid: 0.4 }), t + 0.12, 0.16, p); }   // 火雨
        c.wide(V.fireRoar(3.0, { intensity: 0.8, env: [[0, 0], [0.3, 1], [2.6, 0.7], [3.0, 0]] }), 0.05, 0.3, 0.8);
        c.wide(V.crackle(3.0, 20), 0.05, 0.18, 0.8);
      } },
      tail: { t0: 3.0, len: 1.8, fn(c) { c.wide(c.V.crackle(1.5, 6, { f: 1900 }), 0.0, 0.16, 0.8); } }
    }
  };

  /* ═══════════ 怪物與 Boss ═══════════ */
  // 重甲蠻兵衝撞:預警 0.75 秒(低吼、跺腳)→ 衝撞 0.55 秒 → 撞上
  L.foeCharge = {
    id: 'foeCharge', idea: '低吼蓄勢、兩下跺腳(預警線 0.75 秒)→ 腳步加風壓衝過來 → 撞上(盔甲金屬)。',
    name: '蠻兵衝撞', school: 'dungeon', kind: 'foe', cards: '怪物攻擊',
    text: '預警線 0.75 秒,接著往前衝 0.55 秒', hits: [1.3], target: -17,
    beats: [[0, '低吼蓄勢'], [0.75, '衝出去'], [1.3, '撞上(判定)']],
    stages: {
      prep: { t0: 0, len: 1.2, fn(c) {
        const { V } = c;
        c.put(V.growl(0.75, { f: 85, size: 1.3, rough: 0.75, roughF: 34 }), 0.0, 0.7, 0);
        c.put(V.drum(70, { size: 0.8, t60: 0.3, slap: 600 }), 0.25, 0.45, -0.2);   // 跺腳
        c.put(V.drum(66, { size: 0.8, t60: 0.3, slap: 600 }), 0.55, 0.5, 0.2);
      } },
      travel: { t0: 0.75, len: 0.8, fn(c) {
        const { V } = c;
        c.put(V.whoosh(0.55, { f0: 200, f1: 1200, peak: 0.85, q: 1, body: 1 }), 0.0, 0.6, t => -0.5 + t * 1.6);
        [0.05, 0.19, 0.33, 0.47].forEach((t, i) => c.put(V.drum(80, { size: 0.6, t60: 0.2, slap: 900 }), t, 0.3, -0.4 + i * 0.25));   // 腳步
      } },
      impact: { t0: 1.3, len: 1.5, fn(c) {
        const { V } = c;
        c.put(V.impact({ w: 1.3, tone: 100, crackF: 1400, debris: 6, debrisF: 1800 }), 0.0, 0.9, 0.3);
        c.put(V.metal(420, 0.5, { ratios: D.RATIO.plate.slice(0, 6), lp: 5000 }), 0.0, 0.25, 0.3);   // 盔甲
      } }
    }
  };
  // 骷髏弓手射箭
  L.foeArrow = {
    id: 'foeArrow', idea: '骨頭喀一下、拉弓 → 放箭 → 箭由遠而近 → 打到。',
    name: '骷髏弓手放箭', school: 'dungeon', kind: 'foe', cards: '怪物攻擊',
    text: '拉弓預警,射出一支箭', hits: [0.55], target: -18,
    beats: [[0, '拉弓'], [0.3, '放箭'], [0.55, '箭到(約)']],
    stages: {
      prep: { t0: 0, len: 0.5, fn(c) { const { V } = c; c.put(V.bowDraw(0.3), 0.0, 0.5, -0.3); c.put(V.stone(1400, 0.06), 0.02, 0.15, -0.3); } },   // 骨頭喀
      release: { t0: 0.3, len: 0.7, fn(c) { c.put(c.V.bowTwang({ f: 130 }), 0.0, 0.7, -0.3); } },
      travel: { t0: 0.31, len: 0.4, fn(c) { c.put(c.V.arrowFly(0.24, { f: 1800 }), 0.0, 0.55, t => -0.3 + t * 2.5); } },
      impact: { t0: 0.55, len: 0.6, fn(c) { const { V } = c; c.put(V.impact({ w: 0.55, tone: 260, crackF: 2200, mid: 0.4 }), 0.0, 0.6, 0.3); c.put(V.stone(900, 0.12), 0.0, 0.2, 0.3); } }
    }
  };
  // 暗術士的咒彈(五發扇形)
  L.foeHex = {
    id: 'foeHex', idea: '低聲吟唱、空間被扭一下 → 五發咒彈扇形射出 → 打到。',
    name: '暗術士咒彈', school: 'dungeon', kind: 'foe', cards: '怪物攻擊',
    text: '吟唱後射出 5 發扇形咒彈', hits: [0.7], target: -18,
    beats: [[0, '吟唱'], [0.5, '五發咒彈'], [0.7, '咒彈打到(約)']],
    stages: {
      prep: { t0: 0, len: 0.8, fn(c) { const { V } = c; c.put(V.choir([47, 50], 0.55, { vowel: 'oo', voices: 2, env: [[0, 0], [0.4, 1], [0.55, 0]] }), 0.0, 0.5, 0.2); c.put(V.gravityWarp(0.5, { f: 150, rate: 3 }), 0.0, 0.3, 0.2); } },
      release: { t0: 0.5, len: 0.6, fn(c) { const { V } = c; for (let i = 0; i < 5; i++) c.put(V.whoosh(0.2, { f0: 600, f1: 1500, peak: 0.3, q: 3 }), i * 0.015, 0.25, -0.6 + i * 0.3); } },
      impact: { t0: 0.7, len: 0.9, fn(c) { const { V } = c; c.put(V.impact({ w: 0.5, tone: 300, crackF: 1800, mid: 0.5 }), 0.0, 0.5, 0); c.put(V.planet(233, 0.6, { env: [[0, 0], [0.01, 1], [0.6, 0]] }), 0.0, 0.2, 0); } }
    }
  };
  // 怪物倒下:三種不同材質的怪(靈體、骷髏、岩石巨人)
  L.dieWisp = {
    id: 'dieWisp', idea: '被打散的一下 → 光粉倒吸、往上飄散、一聲細細的消失。',
    name: '幽魂倒下', school: 'dungeon', kind: 'foe', cards: '怪物死亡', text: '靈體散掉', hits: [0], target: -18.5,
    beats: [[0, '被打散']],
    stages: {
      impact: { t0: 0, len: 0.6, fn(c) { c.put(c.V.impact({ w: 0.5, tone: 280, crackF: 2600, mid: 0.5 }), 0.0, 0.6, 0); } },
      tail: { t0: 0.02, len: 1.6, fn(c) { const { V, D } = c; c.wide(D.reverse(V.sparkle(0.6, 40, { lo: 5000, hi: 9000 })), 0.0, 0.2, 0.8); c.wide(V.whoosh(0.7, { f0: 500, f1: 1700, peak: 0.3 }), 0.0, 0.35, 0.8); c.wide(V.glass(880, 0.5), 0.3, 0.06, 0.5); c.put(V.screech(0.4, { f: 700, env: [[0, 0], [0.04, 0.8], [0.4, 0]] }), 0.0, 0.25, 0); } }
    }
  };
  L.dieBone = {
    id: 'dieBone', idea: '散架的一下 → 骨頭一根根落地彈跳。',
    name: '骷髏倒下', school: 'dungeon', kind: 'foe', cards: '怪物死亡', text: '骨頭散一地', hits: [0], target: -18.5,
    beats: [[0, '骨架散開']],
    stages: {
      impact: { t0: 0, len: 0.5, fn(c) { c.put(c.V.impact({ w: 0.6, tone: 220, crackF: 1800, mid: 0.6 }), 0.0, 0.6, 0); } },
      tail: { t0: 0.02, len: 1.2, fn(c) { const { V, R } = c; for (let i = 0; i < c.N(14); i++) c.put(V.stone(900 + R() * 1400, 0.05 + R() * 0.05), Math.pow(R(), 1.4) * 0.6, 0.18 + R() * 0.15, (R() - 0.5) * 0.9); } }
    }
  };
  L.dieRock = {
    id: 'dieRock', idea: '崩塌的重擊 + 岩石低吼 → 碎石一塊塊落下、地面一點震動。',
    name: '岩石巨人倒下', school: 'dungeon', kind: 'foe', cards: '怪物死亡', text: '岩塊崩塌', hits: [0], target: -17.5,
    beats: [[0, '崩塌'], [0.25, '碎石落地']],
    stages: {
      impact: { t0: 0, len: 1.4, fn(c) { const { V } = c; c.put(V.impact({ w: 1.15, tone: 150, crackF: 1500, debris: 10, debrisF: 1600, mid: 1.3, subG: 0.7 }), 0.0, 0.8, 0); c.put(V.stone(240, 0.35), 0.0, 0.5, 0); c.put(V.stone(520, 0.22), 0.012, 0.35, -0.2); /* 岩身裂開、碎石沙沙滑落 */ c.wide(V.crackle(0.7, 140, { f: 1100, shape: u => Math.exp(-u * 4) }), 0.02, 0.4, 0.8); c.put(V.growl(0.5, { f: 70, size: 1.6, env: [[0, 0], [0.05, 1], [0.5, 0]] }), 0.0, 0.3, 0); } },
      tail: { t0: 0.15, len: 1.6, fn(c) { const { V, R } = c; for (let i = 0; i < c.N(10); i++) c.put(V.stone(300 + R() * 600, 0.1 + R() * 0.1), Math.pow(R(), 1.2) * 0.8, 0.25, (R() - 0.5) * 0.9); c.wide(V.rumble(1.2, { lo: 40, hi: 120 }), 0.0, 0.15, 0.6); } }
    }
  };
  // Boss 出場:地鳴 → 戰鼓 → 黑暗號角和弦 → Boss 怒吼 → 大鐘
  L.bossIntro = {
    id: 'bossIntro', idea: '地面越來越震 → 戰鼓滾奏 → 黑暗號角三和弦 + Boss 怒吼 → 大鐘與低沉合唱。播放時背景音樂會自動讓位。',
    name: 'Boss 出場', school: 'dungeon', kind: 'boss', cards: 'Boss',
    text: '混沌守門者出場(背景音樂會自動讓位)', hits: [1.2], target: -11.5,
    beats: [[0, '地面震動'], [0.6, '戰鼓'], [1.2, '號角與怒吼'], [2.2, '大鐘']],
    stages: {
      prep: { t0: 0, len: 1.6, fn(c) { const { V } = c; c.wide(V.rumble(1.4, { lo: 35, hi: 110, env: [[0, 0], [1.2, 1], [1.4, 0.6]] }), 0.0, 0.45, 0.8); c.wide(V.drumRoll(0.6, { f: 45, gap0: 0.2 }), 0.6, 0.55, 0.4); } },
      release: { t0: 1.2, len: 3.2, fn(c) {
        const { V } = c;
        c.wide(V.horn(55, 2.6, { env: [[0, 0], [0.15, 1], [1.6, 0.8], [2.6, 0]], voices: 4, scoop: 0.05 }), 0.0, 0.5, 0.9);
        c.wide(V.horn(65.4, 2.4, { env: [[0, 0], [0.18, 0.9], [1.5, 0.7], [2.4, 0]], voices: 3 }), 0.02, 0.4, 0.9);
        c.wide(V.horn(82.4, 2.2, { env: [[0, 0], [0.2, 0.8], [1.4, 0.6], [2.2, 0]], voices: 3 }), 0.04, 0.3, 0.9);
      } },
      impact: { t0: 1.2, len: 2.6, fn(c) { const { V } = c; c.put(V.drum(42, { size: 2, t60: 1.2 }), 0.0, 0.9, 0); c.wide(V.dragonRoar(1.8), 0.1, 0.75, 0.6); c.wide(V.shockwave(1.6, { f: 36 }), 0.0, 0.3, 0.6); } },
      tail: { t0: 2.2, len: 4.5, fn(c) { const { V } = c; c.wide(V.bell(mt(33), 5, { lp: 3500 }), 0.0, 0.8, 0.6); c.wide(V.choir([45, 52, 55], 3, { vowel: 'oo', env: [[0, 0], [0.5, 1], [3, 0]], lp: 3000 }), 0.0, 0.25, 0.9); } }
    }
  };

  const IDS = Object.keys(L);
  const SHOWCASE = ['ragnarok', 'tDoom', 'iDual', 'aNine', 'gzQiHuman', 'gzSanFire', 'alOpus', 'alRubedo3', 'aries', 'leo', 'sagittarius'];
  // 舊版(0.7.0)在遊戲裡實際會響哪一個音效:A/B 比較用
  const OLD = { ragnarok: 'ragnarok', tDoom: 'tDoom', iDual: 'iDual', aNine: 'aNine', gzQiHuman: 'gzQiHuman', gzSanFire: 'gzSanFire', alOpus: 'alOpus', alRubedo3: 'alRubedo3',
    aries: 'astroStar', leo: 'astroStar', sagittarius: 'astroStar', foeCharge: ['foeBruteWind', 0, 'foeCharge', 0.75, 'foeSlam', 1.3], foeArrow: ['foeBowDraw', 0, 'foeArrow', 0.3], foeHex: ['foeHexWind', 0, 'foeHex', 0.5],
    dieWisp: 'dieWisp', dieBone: 'dieBone', dieRock: 'dieRock', bossIntro: 'bossIntro' };
  /* 其他招在 designs-<流派>.js:SfxDesigns.add(設計) 登記進來 */
  const add = (d) => { if (!L[d.id]) IDS.push(d.id); L[d.id] = d; return d; };
  const SCHOOL_FILES = ['rune', 'tarot', 'iching', 'astro', 'ganzhi', 'alchemy'];
  const API = { L, IDS, SHOWCASE, OLD, SPACES, STAGE_NAME, STAGE_ORDER, STAGE_PRI, add, mt, SCHOOL_FILES };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.SfxDesigns = API;
})(typeof self !== 'undefined' ? self : this);
