/* ============================================
   pro/designs-tarot.js:塔羅牌 40 招(末日審判‧月蝕在 designs.js)
   ────────────────────────────────────────────
   流派共同語言:大教堂的空間、紙牌翻開的「啪」、金箔的細響、聖鐘、豎琴、合唱、
   權杖與聖杯(木與銀)、天秤、號角。塔羅的「段數」:一下拆成好幾段時,每一段一個短而亮的落點。
============================================ */
(function (root) {
  'use strict';
  const DS = (typeof SfxDesigns !== 'undefined') ? SfxDesigns : require('./designs.js');
  const mt = DS.mt;
  const T_ = (id, name, kind, o) => DS.add(Object.assign({ id, name, school: 'tarot', kind, target: kind === 'ult' ? -12.5 : kind === 'combo' ? -14 : -16 }, o));
  // 翻牌:紙卡甩出 + 金箔牌緣的細響(每招音高不同)
  const flip = (c, t, m, g) => { const { V } = c; c.put(V.card({ f: 2200, snap: 0.5 }), t, 0.38 * g, 0); c.put(V.glass(mt(m - 12), 0.5), t + 0.012, 0.12 * g, 0.2); };
  // 塔羅的段數落點:短的金色叮 + 小衝擊
  const seg = (c, t, m, g) => { const { V } = c; c.put(V.bell(mt(m - 12), 0.5, { lp: 4000, strike: 0.15 }), t, 0.22 * g, (c.R() - 0.5) * 0.5); };

  T_('fool', '0 愚者', 'card', { cards: '愚者', text: '下一張牌不是最少段就是最多段',
    idea: '愚者的旅行杖點地(木杖兩下)→ 兩張極端的牌在空中轉(紙牌一快一慢的轉動、一高一低的兩個鐘)→ 一個沒解決的、往上懸著的和弦(不確定)。',
    stages: {
      prep: { t0: 0, len: 1.6, fn(c) { const { V } = c; flip(c, 0, 79, 1); c.put(V.wood(420, { t60: 0.15 }), 0.05, 0.35, -0.2); c.put(V.wood(380, { t60: 0.15 }), 0.18, 0.3, -0.2); c.put(V.card({ f: 2600 }), 0.25, 0.25, -0.5); c.put(V.card({ f: 3400 }), 0.31, 0.25, 0.5); c.put(V.bell(mt(55), 1, { lp: 3500 }), 0.3, 0.22, -0.5); c.put(V.bell(mt(67), 1, { lp: 4000 }), 0.36, 0.2, 0.5); c.wide(V.harp(59, { dur: 1.2, t60: 1.2 }), 0.42, 0.25, 0.6); } }
    } });

  T_('magician', 'I 魔術師', 'card', { cards: '魔術師', text: '火、冰、雷三顆元素球依序射出,每顆 1~2 段',
    idea: '魔術師的桌上依序拿起三件道具:火芯(點燃「呼」)、冰晶(叮)、雷球(劈啪)→ 每顆球各自飛出 → 打中:火是悶爆、冰是碎、雷是裂,段數一段一個落點。',
    stages: {
      prep: { t0: 0, len: 0.7, fn(c) { flip(c, 0, 81, 0.8); } },
      travel: { on: 'shot', cut: true, max: 4, g2: 0.9, fn(c) { const { V } = c; c.put(V.whoosh(c.dur + 0.08, { f0: 600, f1: 1800, q: 2, peak: 0.3 }), 0, 0.3, 0); } },
      release: { t0: 0, len: 1.2, fn(c) { const { V } = c; const S = c.tl.shots.length ? c.tl.shots : [[0], [0.18], [0.37]]; c.put(V.ignite(0.25), S[0][0], 0.4, -0.3); if (S[1]) c.put(V.iceCrystal(1800, { t60: 0.3 }), S[1][0], 0.35, 0); if (S[2]) c.put(V.zap(0.18, { f: 2000 }), S[2][0], 0.3, 0.3); if (S[3]) c.put(V.zap(0.2, { f: 1700 }), S[3][0], 0.35, 0.3); } },
      impact: { on: 'hit', g2: 0.9, len: 0.6, fn(c) { const { V } = c; c.put(V.impact({ w: 0.35, tone: 240, crackF: 2600, mid: 0.6 }), 0, 0.45, 0); seg(c, 0, 76 + Math.floor(c.R() * 3) * 2, 1); } }
    } });

  T_('priestess', 'II 女祭司', 'card', { cards: '女祭司', text: '接下來 3 次出牌,最低段數 +1',
    idea: '雙柱之間月冠亮起:神殿裡的女聲長音(很輕)+ 豎琴三個音 → 三枚符籤展開(三聲紙籤輕響,一張比一張高)→ 月光的餘韻。',
    stages: {
      prep: { t0: 0, len: 2.2, fn(c) { const { V } = c; flip(c, 0, 76, 0.4); c.wide(V.choir([57, 64], 1.6, { vowel: 'oo', voices: 2, env: [[0, 0], [0.3, 0.8], [1.6, 0]], lp: 3200 }), 0.05, 0.25, 0.8); c.wide(V.harp(57, { dur: 1.4, t60: 1.4 }), 0.1, 0.25, 0.5); [0.35, 0.48, 0.6].forEach((t, i) => { c.put(V.card({ f: 1300 + i * 150, snap: 0.3 }), t, 0.12, -0.4 + i * 0.4); c.put(V.bell(mt(69 + i * 2), 0.7, { lp: 2800, strike: 0.05 }), t + 0.01, 0.14, -0.4 + i * 0.4); }); } }
    } });

  T_('empress', 'III 皇后', 'card', { cards: '皇后', text: '種下向日葵,掉落補 8 血的小愛心',
    idea: '麥穗金冠化為嫩芽:土裡冒芽的木質輕響 + 花瓣一片片伸展(柔軟的沙沙、豎琴往上)→ 0.87 秒愛心從花心掉下:一聲溫暖的「叮咚」(治療)。',
    stages: {
      prep: { t0: 0, len: 1.2, fn(c) { const { V } = c; flip(c, 0, 76, 0.6); c.put(V.grow(0.7, { f: 300, leaf: 1500 }), 0.05, 0.4, 0); c.wide(V.harpGliss([48, 55, 60, 64, 67], 0.5), 0.3, 0.28, 0.5); } },
      release: { on: 'heal', len: 1.6, fn(c) { const { V } = c; c.put(V.wood(600, { t60: 0.1 }), 0, 0.2, 0); c.wide(V.healChime({ root: 67, seq: [0, 7, 12, 16] }), 0.02, 0.35, 0.5); } }
    } });

  T_('emperor', 'IV 皇帝', 'card', { cards: '皇帝', text: '躍向前方 2.4 格砸下 22 點並震開周圍',
    idea: '皇帝的石冠與權杖:一聲低沉的銅號短音 → 縱躍(披風與風)→ 權杖先點地(石杖「叩」)→ 方磚紋重擊波往外推(石板一圈裂開)。',
    stages: {
      prep: { t0: 0, len: 0.6, fn(c) { const { V } = c; flip(c, 0, 69, 0.6); c.wide(V.horn(110, 0.45, { env: [[0, 0.4], [0.05, 1], [0.45, 0]], voices: 2 }), 0, 0.3, 0.6); } },
      release: { on: 'dash', len: 0.6, fn(c) { const { V } = c; c.wide(V.whoosh(0.32, { f0: 300, f1: 1500, peak: 0.6, body: 1 }), 0, 0.5, 0.5); } },
      impact: { on: 'hit', max: 1, len: 1.4, fn(c) { const { V } = c; c.put(V.wood(220, { t60: 0.15 }), -0.02, 0.4, 0); c.put(V.impact({ w: 1, tone: 180, crackF: 1500, debris: 8, mid: 1.3, knock: 1.8, knockF: 380, subG: 0.4 }), 0, 0.85, 0); c.put(V.stone(320, 0.3), 0, 0.35, 0); c.wide(V.crackle(0.5, 80, { f: 1300, shape: u => Math.exp(-u * 4) }), 0.02, 0.35, 0.9); c.wide(V.shockwave(0.6, { f: 70 }), 0, 0.2, 0.8); } }
    } });

  T_('hierophant', 'V 教皇', 'card', { cards: '教皇', text: '金光釘住目標暈 1.5 秒,金符燒完時炸開 12 點',
    idea: '天降金光:教堂聖鐘一敲 + 兩把鑰匙相碰的銀響 → 金色祭印落在目標身上(低的「嗡」)→ 1.5 秒金符慢慢燒(細的紙燃劈啪,越來越快)→ 炸開成金紙碎片。',
    stages: {
      prep: { t0: 0, len: 2, fn(c) { const { V } = c; flip(c, 0, 74, 0.6); c.wide(V.bell(mt(57), 2.2, { lp: 5000 }), 0, 0.4, 0.5); c.put(V.metal(1400, 0.4, { ratios: [1, 2.6, 4.9], lp: 6000 }), 0.05, 0.15, -0.2); c.put(V.metal(1560, 0.4, { ratios: [1, 2.6, 4.9], lp: 6000 }), 0.07, 0.15, 0.2); } },
      sustain: { t0: 0.1, len: 1.6, fn(c) { const { V } = c; c.put(V.crackle(1.4, 20, { f: 2200, shape: u => 0.3 + u * 2 }), 0, 0.25, 0); c.wide(V.choir([57, 64], 1.4, { vowel: 'oo', voices: 2, env: [[0, 0], [0.2, 0.6], [1.4, 0.4]], lp: 2600 }), 0, 0.12, 0.6); } },
      impact: { on: 'hit', len: 1.2, fn(c) { const { V } = c; c.put(V.impact({ w: 0.6, tone: 220, crackF: 2600, mid: 0.9 }), 0, 0.6, 0); c.wide(V.rustle(0.4, { f: 2600, rate: 1200, env: [[0, 1], [0.4, 0]] }), 0, 0.35, 0.8); c.put(V.bell(mt(69), 1, { lp: 5000 }), 0, 0.25, 0); } }
    } });

  T_('lovers', 'VI 戀人', 'card', { cards: '戀人', text: '愛心 4 點讓怪倒戈 3 秒,打中後分成兩顆小愛心',
    idea: '雙翼愛心射出:輕盈的翅膀拍動 + 柔和的豎琴滑音 → 命中:一聲甜的鐘(大三度)→ 裂成兩顆小愛心分向兩邊(兩個高一點的小滑音左右分開)→ 倒戈的柔光雙環。',
    stages: {
      prep: { t0: 0, len: 0.6, fn(c) { const { V } = c; flip(c, 0, 76, 0.5); c.put(V.wingFlaps(2, 0.07, { size: 0.3 }), 0.02, 0.25, 0); } },
      travel: { on: 'shot', cut: true, max: 2, g2: 0.8, fn(c) { const { V } = c; c.put(V.swirl(c.dur + 0.1, { lo: 700, hi: 1800, q: 5, spark: 6 }), 0, 0.25, 0); } },
      impact: { on: 'hit', g2: 0.75, len: 1, fn(c) { const { V } = c; c.put(V.bell(mt(76), 0.8, { lp: 5000 }), 0, 0.3, 0); c.put(V.bell(mt(80), 0.8, { lp: 5000 }), 0.01, 0.22, 0); c.put(V.impact({ w: 0.25, tone: 300, crack: 0, mid: 0.4, click: 0.3 }), 0, 0.3, 0); c.put(V.harpGliss([72, 76, 79], 0.15), 0.03, 0.2, -0.5); c.put(V.harpGliss([74, 77, 81], 0.15), 0.04, 0.2, 0.5); } }
    } });

  T_('chariot', 'VII 戰車', 'card', { cards: '戰車', text: '化身戰車向前猛衝,碾壓 25 點',
    idea: '盾牌與車輪成形(金屬盾一敲、輪軸轉起)→ 雙獸拉車猛衝:蹄聲、車輪隆隆、風 → 碾壓:車輪壓過的重擊,每段一下。',
    stages: {
      prep: { t0: 0, len: 0.4, fn(c) { const { V } = c; flip(c, 0, 72, 0.5); c.put(V.metal(330, 0.5, { ratios: [1, 1.59, 2.14, 2.65], lp: 5000 }), 0, 0.35, 0); } },
      release: { on: 'dash', len: 0.7, fn(c) { const { V } = c; c.wide(V.rumble(0.45, { lo: 70, hi: 280 }), 0, 0.5, 0.5); c.put(V.gears(0.4, 18, { f: 260 }), 0, 0.3, 0); [0, 0.06, 0.12, 0.18].forEach((t, i) => c.put(V.hoof({ f: 120 }), t, 0.3, i % 2 ? 0.25 : -0.25)); c.wide(V.whoosh(0.35, { f0: 300, f1: 1400, peak: 0.5 }), 0, 0.35, 0.5); } },
      impact: { on: 'hit', g2: 0.8, len: 0.7, fn(c) { const { V } = c; c.put(V.impact({ w: 0.7, tone: 170, crackF: 1500, mid: 1.2, knock: 1.3 }), 0, 0.7, 0); c.put(V.wood(170, { t60: 0.2 }), 0, 0.3, 0); } }
    } });

  T_('justice', 'VIII 正義', 'card', { cards: '正義', text: '正義光束,把上次受到的傷害 ×1.5 還給整排的怪',
    idea: '天秤兩盤傾斜(銀盤輕輕碰撞兩下、鏈子細響)→ 銀劍出鞘(長的金屬滑出)→ 一道直線光刃往前斬:清亮的劍鳴 + 光刃劃過 → 打中的每段一記銀色裂響。',
    stages: {
      prep: { t0: 0, len: 0.5, fn(c) { const { V } = c; flip(c, 0, 79, 0.5); c.put(V.metal(990, 0.4, { ratios: [1, 2.3, 3.8], lp: 5500 }), 0, 0.2, -0.3); c.put(V.metal(1110, 0.4, { ratios: [1, 2.3, 3.8], lp: 5500 }), 0.08, 0.2, 0.3); c.put(V.chain(0.15, { rate: 50, f: 2200 }), 0, 0.1, 0); } },
      release: { t0: 0, len: 0.8, fn(c) { const { V } = c; c.put(V.metalScrape(0.2, 1500), 0, 0.3, 0); c.put(V.swordSwing(0.15, { size: 1.1 }), 0.02, 0.6, 0); c.put(V.metal(740, 0.7, { ratios: [1, 2.76, 5.4], lp: 6000 }), 0.03, 0.25, 0); } },
      impact: { on: 'hit', g2: 0.8, len: 0.6, fn(c) { const { V } = c; c.put(V.impact({ w: 0.45, tone: 240, crackF: 3000, crack: 1.1, mid: 0.7 }), 0, 0.55, 0); c.put(V.metal(1240, 0.3, { ratios: [1, 2.4, 3.9], lp: 6000 }), 0, 0.2, 0); } }
    } });

  T_('hermit', 'IX 隱士', 'card', { cards: '隱士', text: '隱身 2 秒,小怪失去目標',
    idea: '引路燈熄暗:燈火「噗」地縮小 + 兜帽掠過的布聲 → 身影融入月霧:很輕的低霧聲與遠處的鐘(悶)→ 2 秒後燈芯重燃(小小的點火聲)。',
    stages: {
      prep: { t0: 0, len: 0.8, fn(c) { const { V, D } = c; flip(c, 0, 67, 0.5); c.put(D.reverse(V.ignite(0.3)), 0.02, 0.35, 0); c.put(V.whoosh(0.3, { f0: 300, f1: 900, peak: 0.4, body: 1 }), 0.05, 0.3, 0); } },
      sustain: { t0: 0.2, len: 2.2, fn(c) { const { V } = c; c.wide(V.wind(1.9, { lo: 200, hi: 700 }), 0, 0.2, 1); c.wide(V.bell(mt(50), 2, { lp: 1800 }), 0.3, 0.12, 0.6); } },
      tail: { t0: 2, len: 0.8, fn(c) { const { V } = c; c.put(V.ignite(0.2), 0, 0.3, 0); c.put(V.glass(mt(76), 0.4), 0.05, 0.1, 0); } }
    } });

  T_('wheel', 'X 命運之輪', 'card', { cards: '命運之輪', text: '接下來 2 張牌的段數擲兩次取高的',
    idea: '命運輪轉動:木與銅的大輪「咔咔咔」越轉越慢(棘輪聲)→ 停在較高的那一格(一聲上揚的鐘)→ 兩枚刻度亮起(兩聲輕叮)。',
    stages: {
      prep: { t0: 0, len: 1.6, fn(c) { const { V } = c; flip(c, 0, 72, 0.5); const ts = [0, 0.06, 0.12, 0.19, 0.27, 0.36, 0.47, 0.6, 0.76]; ts.forEach((t, i) => c.put(V.wood(520 + (i % 2) * 40, { t60: 0.06 }), 0.05 + t, 0.28, Math.sin(i) * 0.5)); c.put(V.bell(mt(62), 1.2, { lp: 4000 }), 0.86, 0.35, 0); c.put(V.glass(mt(74), 0.5), 1.0, 0.12, -0.3); c.put(V.glass(mt(76), 0.5), 1.08, 0.12, 0.3); } }
    } });

  T_('strength', 'XI 力量', 'card', { cards: '力量', text: '4 秒內出的牌,段數上限 +2',
    idea: '金獅鬃毛合攏:一聲低沉溫和的獅子呼氣(不是吼)+ ∞ 符號畫過(兩圈旋音)→ 四秒的力量:很低的心跳般脈動 → 獅尾光影退去。',
    stages: {
      prep: { t0: 0, len: 1.2, fn(c) { const { V } = c; flip(c, 0, 69, 0.6); c.put(V.growl(0.6, { f: 90, size: 1.5, env: [[0, 0], [0.1, 1], [0.6, 0]] }), 0.05, 0.35, 0); c.wide(V.swirl(0.6, { lo: 400, hi: 1600, q: 4, rate: 3.3 }), 0.1, 0.3, 0.8); } },
      sustain: { t0: 0.6, len: 3.8, fn(c) { const { V } = c; for (let i = 0; i < 5; i++) c.put(V.drum(80, { size: 0.8, t60: 0.3 }), i * 0.75, 0.12, 0); c.wide(V.horn(110, 3.4, { env: [[0, 0], [0.6, 0.4], [3, 0.3], [3.4, 0]], voices: 2 }), 0, 0.08, 0.6); } }
    } });

  T_('hanged', 'XII 倒吊人', 'card', { cards: '倒吊人', text: '原地定住 1.5 秒,受到的傷害 -80%',
    idea: '倒懸繩索一下繃緊(粗麻繩的嘎吱、木樑一聲)→ 反轉符框把人固定(倒放的鐘聲,像時間反過來)→ 1.5 秒受擊都順著繩子流到地上(低的繩索顫動)→ 解除:框轉回正向(正放的鐘)。',
    stages: {
      prep: { t0: 0, len: 0.8, fn(c) { const { V } = c; flip(c, 0, 64, 0.5); c.put(V.creak(0.4, { f: 280 }), 0, 0.4, 0); c.put(V.wood(180, { t60: 0.25 }), 0.02, 0.3, 0); c.wide(V.reverseSwell(V.bell(mt(62), 1.4, { lp: 4000 }), 0.5), 0.05, 0.35, 0.5); } },
      sustain: { t0: 0.4, len: 1.3, fn(c) { const { V } = c; c.put(V.creak(1.1, { f: 160 }), 0, 0.15, 0); } },
      tail: { t0: 1.5, len: 1.4, fn(c) { const { V } = c; c.wide(V.bell(mt(62), 1.2, { lp: 4000 }), 0, 0.3, 0.5); c.put(V.creak(0.25, { f: 330 }), 0, 0.2, 0); } }
    } });

  T_('death', 'XIII 死神', 'card', { cards: '死神', text: '鐮刀橫掃 40 點,斬殺生命低於 15% 的小怪',
    idea: '黑鐮舉起:冷冽的鐵在風中低吟 + 遠處的喪鐘 → 一記冷銀月牙橫掃(長而低的刀風,從左到右)→ 切中:冷的金屬切聲,每段一下;斬殺時多一聲黑羽散開。',
    stages: {
      prep: { t0: 0, len: 1.6, fn(c) { const { V } = c; flip(c, 0, 62, 0.5); c.wide(V.bell(mt(45), 2, { lp: 2400 }), 0, 0.25, 0.5); } },
      release: { t0: 0, len: 0.7, fn(c) { const { V } = c; c.put(V.swordSwing(0.28, { size: 2 }), 0, 0.8, t => -0.8 + t * 5); c.put(V.metalScrape(0.25, 700), 0.01, 0.18, 0); } },
      impact: { on: 'hit', g2: 0.8, len: 0.8, fn(c) { const { V } = c; c.put(V.impact({ w: 0.6, tone: 190, crackF: 2400, crack: 1.1, mid: 0.9 }), 0, 0.6, 0); c.put(V.metal(560, 0.5, { ratios: [1, 2.76, 5.4], lp: 4500 }), 0, 0.2, 0); c.put(V.wingFlaps(2, 0.05, { size: 0.4 }), 0.03, 0.15, 0); } }
    } });

  T_('temperance', 'XIV 節制', 'card', { cards: '節制', text: '把身上的護盾全部轉成生命',
    idea: '雙聖杯傾斜:銀杯相碰的清響 → 一杯藍色護盾液流進另一杯(液體倒流的嘩聲,音高往上)→ 變成綠色治癒光(溫暖的和弦與鐘片)。',
    stages: {
      prep: { t0: 0, len: 0.6, fn(c) { const { V } = c; flip(c, 0, 72, 0.5); c.put(V.glass(mt(79), 0.8), 0.02, 0.3, -0.3); c.put(V.glass(mt(84), 0.8), 0.06, 0.25, 0.3); } },
      release: { t0: 0.12, len: 1.4, fn(c) { const { V } = c; c.put(V.pour(0.8, { f: 500 }), 0, 0.45, t => -0.4 + t); } },
      sustain: { t0: 0.8, len: 1.8, fn(c) { const { V } = c; c.wide(V.healChime({ root: 69, seq: [0, 4, 7, 12, 16] }), 0, 0.4, 0.5); } }
    } });

  T_('devil', 'XV 惡魔', 'card', { cards: '惡魔', text: '鎖鏈連住前方 1 秒,每 0.25 秒吸 4 點血;之後受傷 +30%',
    idea: '暗紅角冠:低沉沙啞的惡魔笑聲般的低吼 + 鐵鏈甩出纏上(重鏈嘩啦、一聲扣緊)→ 每 0.25 秒吸一口血:一記低的「啜」脈衝沿著鏈子傳回來 → 之後倒扣的鏈環(低的鎖響)。',
    stages: {
      prep: { t0: 0, len: 0.6, fn(c) { const { V } = c; flip(c, 0, 61, 0.5); c.put(V.growl(0.45, { f: 75, size: 1.4, env: [[0, 0], [0.05, 1], [0.45, 0]] }), 0, 0.3, 0); c.put(V.chain(0.25, { rate: 80, f: 1400, taut: 0.22 }), 0, 0.4, 0); } },
      impact: { on: 'hit', g2: 0.9, len: 0.5, fn(c) { const { V, D } = c; const n = c.n(0.2); const s = D.mul(D.svf(D.pink(c.R, n), c.sr, 'bp', t => 300 + 900 * (t / 0.2), 3), D.env(c.sr, n, [[0, 0], [0.03, 1], [0.2, 0]])); c.put(s, 0, 0.4, 0); c.put(V.chain(0.1, { rate: 60, f: 1200 }), 0.02, 0.15, 0); } },
      tail: { t0: 1.05, len: 1.2, fn(c) { const { V } = c; c.put(V.metal(200, 0.6, { ratios: [1, 2.6, 4.3], lp: 3000 }), 0, 0.3, 0); c.put(V.chain(0.3, { rate: 30, f: 1000 }), 0.02, 0.2, 0); } }
    } });

  T_('tower', 'XVI 塔', 'card', { cards: '塔', text: '自己受 5 點傷,全場雷圈由近到遠劈下 30 點',
    idea: '頭頂石塔裂頂(石頭斷裂的大聲「喀啦」)→ 每隻怪腳下雷圈亮起(電荷的嗡)→ 雷由近到遠一道一道劈下:近的響而乾、遠的悶而長 → 塔磚碎片落下。',
    stages: {
      prep: { t0: 0, len: 0.9, fn(c) { const { V } = c; flip(c, 0, 62, 0.5); c.put(V.stone(180, 0.5), 0, 0.5, 0); c.put(V.crackle(0.3, 140, { f: 1400 }), 0, 0.35, 0); c.wide(V.zap(0.25, { f: 1600, hum: 60 }), 0.05, 0.15, 0.8); } },
      impact: { on: 'hit', g2: 1, len: 1.6, fn(c) { const { V } = c; const k = c.tl.hits.length ? 1 : 1; c.put(V.thunder(1.1, { size: 0.8 }), 0, 0.6, (c.R() - 0.5) * 0.8); c.put(V.impact({ w: 0.6, tone: 200, crackF: 3000, mid: 0.8 }), 0, 0.4, 0); } },
      tail: { on: 'end', len: 1.4, fn(c) { const { V } = c; for (let i = 0; i < c.N(8); i++) c.put(V.stone(400 + c.R() * 500, 0.1), c.R() * 0.6, 0.18, (c.R() - 0.5) * 0.9); } }
    } });

  T_('star', 'XVII 星星', 'card', { cards: '星星', text: '流星砸向目標區域 28 點(2~5 段),5 段再落大流星',
    idea: '八芒星亮起(清亮的星音,像水晶)→ 流星劃過天空(高到低的長呼嘯,有星屑沙沙)→ 每段一顆流星砸下(亮的撞擊 + 星屑)→ 滿段時大流星帶長尾落下、碎成星屑。',
    stages: {
      prep: { t0: 0, len: 0.8, fn(c) { const { V } = c; flip(c, 0, 81, 0.5); c.wide(V.bell(mt(72), 0.9, { lp: 4000 }), 0.02, 0.2, 0.4); c.wide(V.sparkle(0.5, 14, { lo: 5000, hi: 9000 }), 0.05, 0.08, 0.6); } },
      travel: { t0: 0, len: 1, fn(c) { const { V } = c; const t1 = c.tl.hits[0] != null ? c.tl.hits[0] : 0.47; c.wide(V.whoosh(Math.max(0.2, t1 - 0.05), { f0: 3000, f1: 800, q: 1.4, peak: 0.85 }), 0.05, 0.4, 0.5); } },
      impact: { on: 'hit', g2: 0.85, len: 1, fn(c) { const { V } = c; c.put(V.impact({ w: 0.7, tone: 200, crackF: 2600, debris: 6, debrisF: 3500, mid: 0.9 }), 0, 0.65, (c.R() - 0.5) * 0.5); c.wide(V.sparkle(0.4, 30, { lo: 4500, hi: 9000, shape: u => 1 - u }), 0.01, 0.12, 0.7); seg(c, 0, 79, 0.5); } }
    } });

  T_('moon', 'XVIII 月亮', 'card', { cards: '月亮', text: '月光迷霧:全場怪物命中率 -50%,4 秒',
    idea: '遠景的月亮升起:冷的長音(像玻璃杯沿)+ 低沉的女聲 → 霧絲在怪身邊游動 4 秒(慢慢搖晃的空氣聲、偶爾的遠處狼嚎般的滑音)→ 月光散去。',
    stages: {
      prep: { t0: 0, len: 1.4, fn(c) { const { V } = c; flip(c, 0, 69, 0.5); c.wide(V.choir([45, 52, 57], 1.3, { vowel: 'oo', voices: 3, env: [[0, 0], [0.6, 0.8], [1.3, 0.5]], lp: 2600 }), 0.05, 0.3, 1); } },
      sustain: { t0: 0.3, len: 4.2, fn(c) { const { V, D } = c; c.wide(V.wind(3.8, { lo: 220, hi: 800 }), 0, 0.2, 1); c.wide(V.choir([40, 47], 3.6, { vowel: 'oo', voices: 3, env: [[0, 0], [1, 0.5], [3, 0.4], [3.6, 0]], lp: 1500 }), 0.2, 0.12, 1); } },
      tail: { t0: 4, len: 1.4, fn(c) { const { V } = c; c.wide(V.bell(mt(52), 1.4, { lp: 2500 }), 0, 0.18, 0.6); } }
    } });

  T_('sun', 'XIX 太陽', 'card', { cards: '太陽', text: '日光束燒灼直線上的敵人,每 0.5 秒 8 點,2.5 秒',
    idea: '金色太陽輪亮起:溫暖的大和弦一下 → 凝成窄束暖光 2.5 秒(穩定的光嗡,帶一點熱浪的空氣顫動)→ 每 0.5 秒燒灼一次:細的「滋」脈衝 → 收束。',
    stages: {
      prep: { t0: 0, len: 0.9, fn(c) { const { V } = c; flip(c, 0, 79, 0.5); c.wide(V.choir([67, 71, 74], 0.8, { vowel: 'ah', voices: 2, env: [[0, 0], [0.06, 1], [0.8, 0]], lp: 3600 }), 0, 0.3, 0.8); } },
      sustain: { on: 'zone', fn(c) { const { V } = c; c.wide(V.beamHum(c.dur, 196, { stream: 0.35, env: [[0, 0], [0.05, 1], [c.dur - 0.15, 0.9], [c.dur, 0]] }), 0, 0.3, 0.5); c.wide(V.fizz(c.dur), 0, 0.08, 0.5); } },
      impact: { on: 'hit', g2: 0.8, len: 0.4, fn(c) { const { V } = c; c.put(V.zap(0.1, { f: 1500, hum: 120, sparks: 40 }), 0, 0.3, 0); c.put(V.fizz(0.15), 0, 0.15, 0); } }
    } });

  T_('judgement', 'XX 審判', 'card', { cards: '審判', text: '削去全場血最多的怪目前生命的 15%',
    idea: '金翼號角在最高血的怪頭上展開:翅膀一振 + 一聲明亮的號角(上行兩音)→ 審印落下(大鐘一擊 + 低沉衝擊)。',
    stages: {
      prep: { t0: 0, len: 0.5, fn(c) { const { V } = c; flip(c, 0, 74, 0.5); c.put(V.wingFlaps(2, 0.1, { size: 0.7 }), 0, 0.3, 0); } },
      impact: { on: 'hit', len: 2, fn(c) { const { V } = c; c.wide(V.horn(mt(62), 0.9, { vowel: [[620, 120, 1], [1150, 160, 0.7], [2400, 260, 0.2]], env: [[0, 0.3], [0.05, 1], [0.9, 0]], voices: 2 }), 0, 0.35, 0.5); c.wide(V.horn(mt(69), 0.8, { vowel: [[620, 120, 1], [1150, 160, 0.7], [2400, 260, 0.2]], env: [[0, 0], [0.15, 1], [0.8, 0]] }), 0.12, 0.3, 0.5); c.wide(V.bell(mt(50), 2.4, { lp: 4500 }), 0.2, 0.45, 0.4); c.put(V.impact({ w: 0.8, tone: 160, crackF: 1600, mid: 1.1 }), 0.2, 0.55, 0); } }
    } });

  T_('world', 'XXI 世界', 'card', { cards: '世界', text: '時間停止 1.5 秒,怪物與子彈完全靜止',
    idea: '四角星座框與世界輪合起(四聲由四方合攏的鐘)→ 時間凍住:一切聲音像唱盤停下(往下滑停)+ 很安靜的、懸著的高音 → 1.5 秒後世界輪解鎖(鐘錶喀一聲、聲音回來)。',
    stages: {
      prep: { t0: 0, len: 0.8, fn(c) { const { V } = c; flip(c, 0, 72, 0.5); [[-0.8, 0], [0.8, 0.05], [-0.4, 0.1], [0.4, 0.15]].forEach(([p, t], i) => c.put(V.bell(mt(67 + i * 5), 0.8, { lp: 5000 }), t, 0.18, p)); } },
      release: { t0: 0.15, len: 1, fn(c) { const { V } = c; const amb = V.choir([60, 67, 72], 0.8, { vowel: 'ah', voices: 2, env: [[0, 1], [0.8, 1]] }); c.wide(V.tapeStop(amb, 0.45), 0, 0.35, 0.6); c.put(V.tick(1800), 0, 0.25, 0); } },
      sustain: { t0: 0.5, len: 1.2, fn(c) { const { V } = c; c.wide(V.glass(mt(91), 1.2), 0, 0.06, 0.7); c.wide(V.wind(1.0, { lo: 300, hi: 700 }), 0, 0.06, 1); } },
      tail: { t0: 1.5, len: 1, fn(c) { const { V } = c; c.put(V.tick(1500), 0, 0.35, 0); c.put(V.gears(0.2, 20, { f: 600 }), 0.02, 0.2, 0); c.wide(V.reverseSwell(V.glass(mt(72), 0.6), 0.15), -0.15, 0.2, 0.5); } }
    } });

  /* ── 組合技與大招 ── */
  T_('tScepter', '帝國權杖', 'combo', { cards: '皇帝+魔術師', text: '權杖震地 15 點,再推出一圈隨機元素波 30 點並擊退',
    idea: '第一拍:帝王權杖重重砸地(青銅杖頭的金屬 + 方磚裂紋往外)→ 第二拍:杖頂選中的元素擴成推擊波(一圈明亮的「轟」:火的呼、冰的碎、雷的裂混在一起往外推)。兩拍材質完全不同。',
    stages: {
      prep: { t0: 0, len: 0.5, fn(c) { const { V } = c; flip(c, 0, 69, 0.6); c.wide(V.horn(98, 0.4, { env: [[0, 0.4], [0.05, 1], [0.4, 0]], voices: 2 }), 0, 0.25, 0.6); } },
      impact: { t0: 0, len: 1.2, fn(c) { const { V } = c; c.put(V.metal(260, 0.8, { ratios: [1, 2.43, 3.9, 5.6], lp: 4500 }), 0, 0.4, 0); c.put(V.impact({ w: 1, tone: 160, crackF: 1500, debris: 8, mid: 1.3, knock: 1.4 }), 0, 0.85, 0); c.wide(V.crackle(0.4, 90, { f: 1300, shape: u => Math.exp(-u * 4) }), 0.02, 0.3, 0.9); } },
      sustain: { t0: 0.38, len: 1.4, fn(c) { const { V } = c; c.wide(V.whoosh(0.4, { f0: 300, f1: 1800, peak: 0.15, body: 1 }), 0, 0.55, 0.9); c.wide(V.ignite(0.3), 0, 0.3, 0.8); c.wide(V.iceCrack(0.3), 0.01, 0.2, 0.8); c.wide(V.zap(0.2, { f: 1800 }), 0.02, 0.2, 0.8); c.put(V.impact({ w: 0.9, tone: 200, crackF: 2400, mid: 1 }), 0, 0.6, 0); } },
      tail: { on: 'hit', from: 0.45, g2: 0.6, max: 4, len: 0.5, fn(c) { seg(c, 0, 74, 0.8); } }
    } });

  T_('tGarden', '皇家溫室', 'combo', { cards: '皇后+皇帝', text: '周圍定身 2 秒,長出 3 顆小愛心共補 24 血',
    idea: '藤蔓王冠圍成溫室:藤蔓纏繞往上長(木質吱嘎與葉子,一圈繞過)→ 怪腳下生根(低的根鬚抓地聲)→ 玫瑰花架彈出三顆愛心(三聲溫暖的「叮」,一顆比一顆高)。',
    stages: {
      prep: { t0: 0, len: 1, fn(c) { const { V } = c; flip(c, 0, 72, 0.6); c.put(V.grow(0.8, { f: 240, leaf: 2000 }), 0, 0.45, t => Math.sin(t * 7) * 0.7); } },
      impact: { on: 'hit', max: 1, len: 1.2, fn(c) { const { V } = c; c.wide(V.creak(0.5, { f: 130 }), 0, 0.4, 0.7); c.wide(V.rustle(0.6, { f: 1500, rate: 800 }), 0.02, 0.3, 0.8); c.put(V.impact({ w: 0.6, tone: 150, crack: 0.3, mid: 1 }), 0, 0.4, 0); } },
      release: { on: 'heal', g2: 1, len: 1.4, fn(c) { const { V } = c; c.put(V.wood(500, { t60: 0.1 }), 0, 0.2, 0); c.wide(V.healChime({ root: 76, seq: [0, 4, 7] }), 0.01, 0.3, 0.5); } }
    } });

  T_('tGenesis', '愚者創世物語', 'ult', { cards: '愚者+魔術師+世界', text: '6 秒內打出的牌都是最多段,移速 +20%',
    idea: '愚者從小卷軸翻出星圖:羊皮紙展開的長響 + 一陣上行的豎琴 → 金色星圖亮滿天空:明亮的合唱大和弦 + 一圈星星的細響 → 6 秒裡輕輕發光(很淡的星點與合唱)→ 書頁「啪」地合上。',
    stages: {
      prep: { t0: 0, len: 1.2, fn(c) { const { V } = c; flip(c, 0, 72, 0.6); c.wide(V.rustle(0.6, { f: 1200, rate: 500 }), 0.02, 0.35, 0.6); c.wide(V.harpGliss([43, 48, 55, 60, 64, 67, 72], 0.6), 0.1, 0.38, 0.8); } },
      release: { t0: 0.6, len: 2.6, fn(c) { const { V } = c; c.wide(V.choir([48, 55, 60, 64, 67], 2.2, { vowel: 'ah', voices: 3, env: [[0, 0], [0.1, 1], [2.2, 0]], lp: 3200 }), 0, 0.45, 1); c.wide(V.bell(mt(60), 2.4, { lp: 5000 }), 0, 0.35, 0.5); c.wide(V.sparkle(1.5, 30, { lo: 6000, hi: 9500, shape: u => 1 - u }), 0, 0.07, 1); } },
      sustain: { t0: 2.2, len: 4.6, fn(c) { const { V } = c; c.wide(V.choir([48, 55, 60], 4.2, { vowel: 'ah', voices: 3, env: [[0, 0], [0.8, 0.4], [3.6, 0.3], [4.2, 0]], lp: 2200 }), 0, 0.12, 1); c.wide(V.sparkle(4, 4, { lo: 6000, hi: 9500 }), 0, 0.04, 1); } },
      tail: { t0: 6.4, len: 1, fn(c) { const { V } = c; c.put(V.card({ f: 2000, snap: 0.8, dur: 0.12 }), 0, 0.5, 0); c.put(V.wood(300, { t60: 0.12 }), 0.01, 0.3, 0); } }
    } });

  T_('tRevelation', '天真的啟示', 'combo', { cards: '愚者+女祭司', text: '向前瞬移 4 格、移速 +30%;接下來 3 次技能彈幕穿透',
    idea: '愚者牌框翻轉成閃現門(大的紙牌翻轉 + 一聲門開的空靈滑音)→ 穿過去(風從左到右)→ 紙屑飄落(細的紙沙沙)→ 三枚權杖記號亮起(三聲木與銀的輕響)。',
    stages: {
      prep: { t0: 0, len: 0.6, fn(c) { const { V } = c; c.put(V.card({ f: 2200, snap: 0.7, dur: 0.14 }), 0, 0.5, 0); c.wide(V.swirl(0.3, { lo: 600, hi: 2400, q: 4 }), 0.02, 0.35, 0.6); } },
      release: { t0: 0.05, len: 0.6, fn(c) { const { V } = c; c.wide(V.whoosh(0.25, { f0: 500, f1: 2200, peak: 0.5 }), 0, 0.55, 0.6); } },
      tail: { t0: 0.3, len: 1.4, fn(c) { const { V } = c; c.wide(V.rustle(0.6, { f: 2400, rate: 500, env: [[0, 1], [0.6, 0]] }), 0, 0.25, 0.8); [0.3, 0.42, 0.54].forEach((t, i) => { c.put(V.wood(600 + i * 80, { t60: 0.08 }), t, 0.2, -0.4 + i * 0.4); c.put(V.glass(mt(84 + i * 3), 0.4), t + 0.01, 0.1, -0.4 + i * 0.4); }); } }
    } });

  T_('tCrown', '三位一體‧聖王加冕', 'ult', { cards: '女祭司+皇帝+教皇', text: '加冕護盾 30 + 聖光 30 → 聖光爆發 60 定身 → 兩顆愛心',
    idea: '第一拍:祭司冠冕落下(銀冠「叮」+ 管風琴般的和弦)、護盾張開 → 第二拍:三叉寶冠綻出聖光(合唱大爆發 + 大鐘)、定身印落下 → 第三拍:冠座送出兩顆愛心(兩聲溫暖的鐘片)。',
    stages: {
      prep: { t0: 0, len: 1, fn(c) { const { V } = c; flip(c, 0, 76, 1); c.wide(V.bell(mt(76), 1.4, { lp: 5000 }), 0, 0.35, 0.5); c.wide(V.barrier(0.6, { f: 523 }), 0.02, 0.25, 0.7); c.put(V.impact({ w: 0.6, tone: 240, crack: 0.4, mid: 0.8 }), 0, 0.4, 0); } },
      impact: { t0: 0.36, len: 2.6, fn(c) { const { V } = c; c.wide(V.choir([60, 64, 67, 72], 1.8, { vowel: 'ah', voices: 3, env: [[0, 0], [0.04, 1], [1.8, 0]], lp: 4200 }), 0, 0.5, 1); c.wide(V.bell(mt(48), 3, { lp: 4500 }), 0, 0.55, 0.5); c.wide(V.bell(mt(60), 2.4, { lp: 5000 }), 0.004, 0.3, 0.5); c.put(V.impact({ w: 1.3, tone: 180, crackF: 1800, mid: 1.2, knock: 1.2, subG: 0.6 }), 0, 0.75, 0); c.wide(V.shockwave(0.8, { f: 60 }), 0, 0.2, 0.8); } },
      travel: { on: 'hit', until: 0.3, g2: 0.7, max: 4, len: 0.6, fn(c) { const { V } = c; c.put(V.impact({ w: 0.4, tone: 260, crackF: 3000, mid: 0.6 }), 0, 0.4, 0); seg(c, 0, 79, 0.9); } },
      release: { on: 'heal', len: 1.4, fn(c) { const { V } = c; c.put(V.healChime({ root: 76, seq: [0, 7] }), 0, 0.35, -0.3); c.put(V.healChime({ root: 81, seq: [0, 7] }), 0.12, 0.3, 0.3); } }
    } });

  T_('tIron', '鋼鐵戰車', 'combo', { cards: '戰車+皇帝', text: '霸體穿身衝過一整排 60 點,身後再碾一次 20 點',
    idea: '鋼鐵車首突出盾刃(重金屬「鏘」)→ 鐵輪轟隆猛衝,每撞一隻就一記重鐵撞擊 → 衝過之後輪轍再亮:身後一道低的金屬碾壓聲。',
    stages: {
      prep: { t0: 0, len: 0.4, fn(c) { const { V } = c; flip(c, 0, 67, 0.5); c.put(V.metal(200, 0.7, { ratios: [1, 1.59, 2.14, 2.65, 3.16], lp: 4500 }), 0, 0.45, 0); } },
      release: { on: 'dash', len: 0.9, fn(c) { const { V } = c; c.wide(V.rumble(0.6, { lo: 70, hi: 300 }), 0, 0.5, 0.5); c.put(V.gears(0.55, 24, { f: 220 }), 0, 0.3, 0); c.put(V.metalScrape(0.5, 380), 0, 0.1, 0); } },
      impact: { on: 'hit', until: 0.5, g2: 0.8, len: 0.7, fn(c) { const { V } = c; c.put(V.impact({ w: 0.8, tone: 170, crackF: 1700, mid: 1.2, knock: 1.4 }), 0, 0.7, 0); c.put(V.metal(300 + c.R() * 80, 0.3, { ratios: [1, 1.59, 2.14, 2.65], lp: 2600 }), 0, 0.22, 0); } },
      sustain: { on: 'hit', from: 0.55, max: 1, len: 1, fn(c) { const { V } = c; c.wide(V.metalScrape(0.4, 260), 0, 0.2, 0.6); c.wide(V.rumble(0.5, { lo: 80, hi: 260 }), 0, 0.35, 0.6); c.put(V.impact({ w: 0.6, tone: 160, mid: 1.1 }), 0, 0.5, 0); } }
    } });

  T_('tHidden', '隱密之輪', 'combo', { cards: '隱士+命運之輪', text: '隱身 2 秒,結束後下一招必定最多段',
    idea: '提燈藏進命運輪的影子:燈火縮小 + 大輪慢慢轉過(低的木軸吱嘎)→ 2 秒的影子(很低很輕的霧聲)→ 隱身結束,輪緣亮一圈(一串往上的鐘片,宣告滿段)。',
    stages: {
      prep: { t0: 0, len: 1, fn(c) { const { V, D } = c; flip(c, 0, 64, 0.5); c.put(D.reverse(V.ignite(0.3)), 0, 0.3, 0); c.put(V.creak(0.6, { f: 140 }), 0.05, 0.3, 0); c.put(V.gears(0.6, 8, { f: 180 }), 0.05, 0.2, 0); } },
      sustain: { t0: 0.3, len: 2, fn(c) { const { V } = c; c.wide(V.wind(1.7, { lo: 200, hi: 600 }), 0, 0.18, 1); } },
      tail: { t0: 2, len: 1.4, fn(c) { const { V } = c; c.wide(V.celesta([67, 72, 76, 79, 84], { gap: 0.05, t60: 0.8 }), 0, 0.3, 0.6); c.put(V.wood(500, { t60: 0.1 }), 0, 0.2, 0); } }
    } });

  T_('tVow', '愛的誓約', 'combo', { cards: '戀人+正義', text: '前方扇形 30 點,打中的小怪互相攻擊 3 秒',
    idea: '雙人玫瑰戒環打開:兩枚戒指相碰(清亮的金屬叮)+ 扇形誓約波往前推(玫瑰花瓣的風)→ 打中:柔和而明亮的鐘 + 小衝擊 → 怪頭上交叉的愛心印(兩個交錯的滑音)。',
    stages: {
      prep: { t0: 0, len: 0.5, fn(c) { const { V } = c; flip(c, 0, 79, 0.5); c.put(V.metal(1760, 0.4, { ratios: [1, 2.4, 3.9], lp: 5500 }), 0, 0.15, -0.2); c.put(V.metal(1975, 0.4, { ratios: [1, 2.4, 3.9], lp: 5500 }), 0.03, 0.15, 0.2); } },
      release: { t0: 0, len: 0.8, fn(c) { const { V } = c; c.wide(V.whoosh(0.35, { f0: 500, f1: 2000, peak: 0.25, body: 0.8 }), 0, 0.5, 0.9); c.wide(V.rustle(0.4, { f: 2000, rate: 900 }), 0.02, 0.25, 0.9); } },
      impact: { on: 'hit', g2: 0.75, len: 0.8, fn(c) { const { V } = c; c.put(V.impact({ w: 0.5, tone: 230, crackF: 2200, mid: 0.8 }), 0, 0.55, 0); c.put(V.bell(mt(76), 0.6, { lp: 5000 }), 0, 0.2, 0); } },
      tail: { t0: 0.45, len: 1.2, fn(c) { const { V } = c; c.put(V.harpGliss([72, 76, 79], 0.2), 0, 0.2, -0.4); c.put(V.harpGliss([79, 76, 72], 0.2), 0.05, 0.2, 0.4); } }
    } });

  T_('tReverse', '命運逆轉‧王者之輪', 'ult', { cards: '命運之輪+力量+隱士', text: '隱身 2 秒、下一招最多段;周圍 60 點,6 秒內攻擊力 +60%',
    idea: '巨型命運輪反轉:一串倒放的鐘聲 + 巨大木輪往回轉的低沉軋軋 → 輪心重擊波(很重的一記 + 合唱)→ 金獅冠戴上:獅吼(短而有力)→ 6 秒的力量(低的戰鼓脈動)。',
    stages: {
      prep: { t0: 0, len: 0.8, fn(c) { const { V } = c; flip(c, 0, 67, 1); c.wide(V.reverseSwell(V.bell(mt(55), 1.6, { lp: 4000 }), 0.5), -0.3, 0.4, 0.5); c.put(V.gears(0.6, 10, { f: 140 }), 0, 0.35, 0); } },
      impact: { t0: 0, len: 2.2, fn(c) { const { V } = c; c.put(V.impact({ w: 1.6, tone: 170, crackF: 1500, debris: 10, mid: 1.3, knock: 1.3, subG: 0.6 }), 0, 0.95, 0); c.wide(V.choir([55, 62, 67, 71], 1.4, { vowel: 'ah', voices: 3, env: [[0, 0], [0.04, 1], [1.4, 0]], lp: 3800 }), 0, 0.4, 1); c.wide(V.shockwave(0.9, { f: 55 }), 0, 0.2, 0.7); } },
      travel: { on: 'hit', from: 0.05, g2: 0.7, max: 3, len: 0.5, fn(c) { seg(c, 0, 74, 1); } },
      release: { t0: 0.35, len: 1.4, fn(c) { const { V } = c; c.put(V.lionRoar(0.8), 0, 0.4, 0); } },
      sustain: { t0: 1.2, len: 5, fn(c) { const { V } = c; for (let i = 0; i < 7; i++) c.put(V.drum(70, { size: 1, t60: 0.35 }), i * 0.7, 0.12, 0); } }
    } });

  T_('tKarma', '審判日的因果報應', 'ult', { cards: '正義+審判+節制', text: '天秤蓄力 0.5 秒後落下審判:周圍 6 格 120 點;之後 5 秒傷害 300% 反彈',
    idea: '天秤雙盤高低相反:兩聲低沉的銅盤搖晃 + 鏈子 → 0.5 秒蓄勢(倒放的大鐘把氣吸回來)→ 砝碼落下:巨大的審判一擊(大鐘 + 號角 + 很重的衝擊)→ 五秒的反彈光(每次受擊時一聲短的銀色迴響)。',
    stages: {
      prep: { t0: 0, len: 0.8, fn(c) { const { V } = c; flip(c, 0, 69, 1); c.put(V.metal(260, 0.6, { ratios: [1, 1.59, 2.14, 2.65], lp: 4000 }), 0, 0.35, -0.4); c.put(V.metal(300, 0.6, { ratios: [1, 1.59, 2.14, 2.65], lp: 4000 }), 0.15, 0.35, 0.4); c.put(V.chain(0.4, { rate: 40, f: 1500 }), 0, 0.15, 0); c.wide(V.reverseSwell(V.bell(mt(43), 2, { lp: 3500 }), 0.48), 0.04, 0.5, 0.5); } },
      impact: { on: 'hit', max: 1, len: 3.4, fn(c) { const { V } = c; c.put(V.impact({ w: 1.9, tone: 180, crackF: 1500, crack: 1.3, debris: 12, mid: 1.4, knock: 1.8, knockF: 360, subG: 0.4 }), 0, 1, 0); c.wide(V.bell(mt(55), 3, { lp: 4500 }), 0, 0.3, 0.6); c.wide(V.bell(mt(43), 4, { lp: 4500, amps: [0.3, 1, 0.6, 0.45, 0.7, 0.3, 0.25, 0.2, 0.14, 0.09, 0.05] }), 0, 0.6, 0.6); c.wide(V.horn(mt(50), 1.3, { vowel: [[600, 120, 1], [1100, 160, 0.7], [2300, 260, 0.2]], env: [[0, 0.2], [0.05, 1], [1.3, 0]], voices: 3 }), 0.01, 0.4, 0.8); c.wide(V.shockwave(1, { f: 45 }), 0, 0.14, 0.6); } },
      travel: { on: 'hit', from: 0.55, g2: 0.7, max: 3, len: 0.5, fn(c) { seg(c, 0, 69, 1); } },
      sustain: { t0: 1.3, len: 5, fn(c) { const { V } = c; c.wide(V.barrier(4.4, { f: 440 }), 0, 0.06, 0.8); } }
    } });

  T_('tReaper', '靈魂死神', 'combo', { cards: '死神+倒吊人', text: '鐮刀飛出去再繞回手上,去回各 25 點;打死怪回 20 血',
    idea: '長柄黑鐮甩出:旋轉的鐮刀發出一圈一圈的「嗡嗡」(像迴旋鏢,遠了變小聲)→ 去程、回程各切一輪(冷的金屬切聲)→ 回到手上「啪」地接住 → 擊殺時靈魂光絲回流(細的上揚音)。',
    stages: {
      prep: { t0: 0, len: 0.4, fn(c) { const { V } = c; flip(c, 0, 62, 0.5); c.put(V.swordSwing(0.15, { size: 1.4 }), 0, 0.5, 0); } },
      travel: { on: 'shot', cut: true, fn(c) { const { V, D } = c; const n = c.n(c.dur + 0.1); const sp = D.mul(V.whoosh(c.dur + 0.1, { f0: 400, f1: 1400, q: 2, peak: 0.5, body: 0.8 }), D.sine(c.sr, n, t => 0.55 + 0.45 * Math.sin(2 * Math.PI * 9 * t))); D.mul(sp, D.env(c.sr, n, [[0, 1], [c.dur * 0.45, 0.55], [c.dur, 1]])); c.put(sp, 0, 0.6, t => Math.sin(Math.PI * Math.min(1, t / c.dur)) * 0.5); } },
      impact: { on: 'hit', g2: 0.7, len: 0.6, fn(c) { const { V } = c; c.put(V.impact({ w: 0.45, tone: 220, crackF: 2400, crack: 1, mid: 0.8 }), 0, 0.5, 0); c.put(V.metal(620, 0.3, { ratios: [1, 2.76, 5.4], lp: 4500 }), 0, 0.15, 0); } },
      tail: { on: 'end', len: 1, fn(c) { const { V } = c; c.put(V.wood(260, { t60: 0.1 }), 0, 0.4, 0); c.put(V.metal(500, 0.3, { ratios: [1, 2.76, 5.4], lp: 4500 }), 0.005, 0.2, 0); } }
    } });

  T_('tBalance', '節制天平之塔', 'combo', { cards: '節制+塔', text: '得 10 護盾,周圍 60 點雷擊',
    idea: '雙杯護盾先成形(兩聲清亮的杯響 + 玻璃般的盾)→ 天平一傾:塔頂的雷沿著周圍落下(一聲近雷 + 四周的電弧)→ 護盾保持細細的光。',
    stages: {
      prep: { t0: 0, len: 0.6, fn(c) { const { V } = c; flip(c, 0, 72, 0.6); c.put(V.glass(mt(76), 0.6), 0, 0.25, -0.3); c.put(V.glass(mt(81), 0.6), 0.04, 0.22, 0.3); } },
      release: { on: 'shield', len: 1.2, fn(c) { const { V } = c; c.wide(V.barrier(0.7, { f: 587 }), 0, 0.3, 0.6); } },
      impact: { on: 'hit', max: 1, len: 2, fn(c) { const { V } = c; c.wide(V.thunder(1.6, { size: 1 }), 0, 0.75, 0.6); c.put(V.impact({ w: 1, tone: 190, crackF: 3000, mid: 1 }), 0, 0.55, 0); c.wide(V.zap(0.35, { f: 2200 }), 0.02, 0.25, 0.9); } },
      travel: { on: 'hit', from: 0.05, g2: 0.7, max: 3, len: 0.5, fn(c) { seg(c, 0, 76, 0.9); } }
    } });

  T_('tGallows', '倒懸之鐮', 'combo', { cards: '倒吊人+死神', text: '倒吊定住周圍 0.8 秒(20 點),再十字鐮刀環掃 40 點,血少於 20% 斬殺',
    idea: '第一拍:倒懸繩陣束住周圍(四方繩索同時繃緊、木樑吱嘎)→ 第二拍:十字交錯的兩把黑鐮環掃(兩記交叉的長刀風,一左一右)+ 冷金屬切聲 → 斬殺者落下黑羽。',
    stages: {
      prep: { t0: 0, len: 0.4, fn(c) { flip(c, 0, 62, 0.6); } },
      impact: { on: 'hit', until: 0.5, g2: 0.7, max: 4, len: 0.7, fn(c) { const { V } = c; c.put(V.creak(0.3, { f: 260 }), 0, 0.35, (c.R() - 0.5) * 0.8); c.put(V.impact({ w: 0.4, tone: 200, crack: 0.4, mid: 0.9 }), 0, 0.4, 0); } },
      release: { t0: 0, len: 0.8, fn(c) { const { V } = c; c.wide(V.creak(0.5, { f: 200 }), 0, 0.35, 0.8); c.put(V.wood(160, { t60: 0.3 }), 0, 0.3, 0); } },
      sustain: { t0: 0.55, len: 1.2, fn(c) { const { V } = c; c.put(V.swordSwing(0.25, { size: 1.8 }), 0, 0.7, t => -0.8 + t * 6); c.put(V.swordSwing(0.25, { size: 1.8 }), 0.05, 0.6, t => 0.8 - t * 6); c.put(V.metalScrape(0.25, 650), 0.03, 0.15, 0); } },
      travel: { on: 'hit', from: 0.55, g2: 0.7, max: 4, len: 0.7, fn(c) { const { V } = c; c.put(V.impact({ w: 0.6, tone: 200, crackF: 2400, crack: 1.1, mid: 0.9 }), 0, 0.55, 0); c.put(V.wingFlaps(2, 0.05, { size: 0.4 }), 0.03, 0.12, 0); } }
    } });

  T_('tBabel', '巴別塔之大崩壞', 'ult', { cards: '塔+惡魔+審判', text: '無敵 2 秒,全場 150 點暗黑地獄火',
    idea: '巴別塔剪影從頭頂崩塌:巨大的石塔斷裂(一長串由上往下的石頭崩落)+ 低沉的管風琴不和諧和弦 → 全場敵人腳下爆出暗炎(很低很厚的火焰爆發,左中右一起)→ 無敵的細金框(低的長音)→ 黑金符石落地。',
    stages: {
      prep: { t0: 0, len: 1.2, fn(c) { const { V } = c; flip(c, 0, 60, 1); for (let i = 0; i < c.N(10); i++) c.put(V.stone(160 + c.R() * 200, 0.4), 0.02 + i * 0.03, 0.3, (c.R() - 0.5) * 0.9); c.wide(V.choir([36, 42, 47], 1, { vowel: 'ah', voices: 3, env: [[0, 0], [0.05, 1], [1, 0.6]], lp: 2400 }), 0, 0.4, 1); } },
      impact: { t0: 0, len: 2.4, fn(c) { const { V } = c; [-0.7, 0, 0.7].forEach((p, i) => c.put(V.fireBlast(1.2, { subG: 0.4 }), 0.01 + i * 0.02, 0.6, p)); c.put(V.impact({ w: 1.8, tone: 160, crackF: 1300, debris: 14, mid: 1.4, knock: 1.4, subG: 0.6 }), 0, 0.8, 0); c.wide(V.fireRoar(1.6, { intensity: 1.2, env: [[0, 0], [0.05, 1], [1.6, 0]] }), 0.02, 0.45, 1); } },
      travel: { on: 'hit', from: 0.05, g2: 0.7, max: 3, len: 0.5, fn(c) { seg(c, 0, 62, 1); } },
      sustain: { t0: 0.4, len: 2.2, fn(c) { const { V } = c; c.wide(V.horn(55, 1.8, { env: [[0, 0], [0.3, 0.8], [1.8, 0]], voices: 3 }), 0, 0.3, 0.8); c.wide(V.crackle(1.8, 25, { f: 1500 }), 0, 0.2, 1); } },
      tail: { t0: 1.6, len: 1.6, fn(c) { const { V } = c; for (let i = 0; i < 5; i++) c.put(V.stone(300 + c.R() * 300, 0.3), i * 0.14, 0.2, (c.R() - 0.5) * 0.8); } }
    } });

  T_('tEclipse', '日月交輝', 'combo', { cards: '太陽+月亮', text: '日蝕火霧:每 0.5 秒 15 點火傷 4 秒,命中率 -50%',
    idea: '日輪背後,月輪慢慢掩上:溫暖的大和弦被一個冷的長音蓋過去(暖轉冷)→ 4 秒火霧貼著地面燃燒(低的火霧聲)→ 每 0.5 秒一次火傷:一記短而悶的火焰脈衝(和火霧的節奏一起呼吸)。',
    stages: {
      prep: { t0: 0, len: 1.4, fn(c) { const { V } = c; flip(c, 0, 72, 0.6); c.wide(V.choir([67, 71, 74], 1, { vowel: 'ah', voices: 2, env: [[0, 0], [0.05, 1], [1, 0]], lp: 3400 }), 0, 0.3, 0.8); c.wide(V.choir([57, 60, 64], 1.2, { vowel: 'oo', voices: 2, env: [[0, 0], [0.6, 1], [1.2, 0.4]], lp: 2400 }), 0.25, 0.25, 0.8); } },
      sustain: { on: 'zone', fn(c) { const { V } = c; c.wide(V.fireRoar(c.dur, { intensity: 0.7, env: [[0, 0], [0.3, 1], [c.dur - 0.4, 0.8], [c.dur, 0]] }), 0, 0.22, 1); c.wide(V.wind(c.dur, { lo: 200, hi: 600 }), 0, 0.1, 1); } },
      impact: { on: 'tick', g2: 0.9, len: 0.5, fn(c) { const { V } = c; c.wide(V.ignite(0.2), 0, 0.22, 0.7); c.put(V.impact({ w: 0.3, tone: 200, crack: 0, mid: 0.9, click: 0.2 }), 0, 0.3, 0); } }
    } });

  T_('tStarJudge', '星光審判', 'combo', { cards: '星星+審判', text: '巨型流星 85 點,另削血最多的怪 10% 最大生命',
    idea: '八芒星巨隕從高空落下(長而厚的呼嘯,越來越近、越來越低)→ 隕擊:很重的星石撞擊 + 星屑四散 → 之後高血目標頭上浮現號角審印(一聲號角 + 鐘,和隕擊是不同的聲音)。',
    stages: {
      prep: { t0: 0, len: 0.6, fn(c) { const { V } = c; flip(c, 0, 79, 0.6); c.wide(V.glass(mt(84), 0.8), 0, 0.15, 0.4); } },
      travel: { t0: 0, len: 0.8, fn(c) { const { V } = c; const t1 = c.tl.hits[0] != null ? c.tl.hits[0] : 0.52; c.wide(V.whoosh(t1, { f0: 2200, f1: 600, q: 1.2, peak: 0.92, body: 0.6 }), 0, 0.5, 0.5); } },
      impact: { on: 'hit', max: 1, len: 2, fn(c) { const { V } = c; c.put(V.impact({ w: 1.5, tone: 190, crackF: 2000, crack: 1.3, debris: 12, debrisF: 3000, mid: 1.4, knock: 1.8, knockF: 380, subG: 0.35 }), 0, 1, 0); c.put(V.stone(300, 0.5), 0, 0.4, 0); c.wide(V.crackle(0.5, 100, { f: 1400, shape: u => Math.exp(-u * 4) }), 0, 0.3, 0.8); c.wide(V.sparkle(0.8, 40, { lo: 5000, hi: 9500, shape: u => 1 - u }), 0.02, 0.1, 1); c.wide(V.shockwave(0.8, { f: 55 }), 0, 0.12, 0.7); } },
      sustain: { on: 'hit', from: 0.85, max: 1, len: 1.6, fn(c) { const { V } = c; c.put(V.horn(mt(62), 0.7, { vowel: [[620, 120, 1], [1150, 160, 0.7], [2400, 260, 0.2]], env: [[0, 0.3], [0.05, 1], [0.7, 0]], voices: 2 }), 0, 0.3, 0); c.put(V.bell(mt(57), 1.4, { lp: 4500 }), 0.02, 0.35, 0); } }
    } });

  T_('tSupernova', '宇宙超新星大爆炸', 'ult', { cards: '星星+太陽+世界', text: '時間停止 1.5 秒,結束瞬間全場 250 點並清除子彈',
    idea: '世界輪鎖住時間(大鐘錶喀一聲、世界停下)→ 星核壓縮成一點:所有聲音被吸向中心(很長的倒放、越來越高越來越緊)→ 1.5 秒恢復:超新星爆開(全頻的巨大爆炸、合唱、星屑)→ 子彈清除:碎星嘩啦。',
    stages: {
      prep: { t0: 0, len: 0.6, fn(c) { const { V } = c; flip(c, 0, 72, 1); c.put(V.tick(1400), 0, 0.4, 0); c.put(V.gears(0.25, 18, { f: 500 }), 0.01, 0.25, 0); } },
      sustain: { t0: 0.1, len: 1.5, fn(c) { const { V } = c; c.wide(V.reverseSwell(V.gong(110, 2, { lp: 5000 }), 1.35), 0, 0.5, 0.8); c.wide(V.swirl(1.35, { lo: 300, hi: 2600, q: 5, env: [[0, 0], [1.3, 1], [1.35, 0]] }), 0, 0.3, 1); } },
      impact: { t0: 1.5, len: 3, fn(c) { const { V } = c; c.put(V.impact({ w: 2.2, tone: 170, crackF: 1800, crack: 1.2, debris: 16, debrisF: 3200, mid: 1.4, knock: 1.4, subG: 0.6 }), 0, 1, 0); c.wide(V.choir([48, 55, 60, 64, 67], 2.2, { vowel: 'ah', voices: 3, env: [[0, 0], [0.03, 1], [2.2, 0]], lp: 4400 }), 0, 0.45, 1); c.wide(V.shockwave(1.6, { f: 40 }), 0, 0.25, 0.6); c.wide(V.sparkle(1.4, 50, { lo: 4500, hi: 9500, shape: u => 1 - u }), 0.05, 0.15, 1); } },
      travel: { on: 'hit', from: 1.55, g2: 0.6, max: 4, len: 0.5, fn(c) { seg(c, 0, 72, 1); } },
      tail: { t0: 1.6, len: 3, fn(c) { const { V } = c; c.wide(V.glass(mt(84), 1.4), 0, 0.12, 0.8); c.wide(V.hail(0.8, 14), 0.05, 0.12, 1); c.wide(V.bell(mt(48), 3, { lp: 4000 }), 0.1, 0.3, 0.5); } }
    } });

  if (typeof module !== 'undefined' && module.exports) module.exports = true;
})(typeof self !== 'undefined' ? self : this);
