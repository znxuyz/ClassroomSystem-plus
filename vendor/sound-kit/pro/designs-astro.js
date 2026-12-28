/* ============================================
   pro/designs-astro.js:西洋占星 40 招(牡羊、獅子、射手、九星連珠在 designs.js)
   ────────────────────────────────────────────
   流派共同語言:深空的長殘響、星座連線(一顆顆星亮起的晶瑩點音,沿線左右排開)、
   行星的共鳴(每顆行星一個自己的音色與音高)、引力扭曲、宇宙低鳴、熱度(星火)。
============================================ */
(function (root) {
  'use strict';
  const DS = (typeof SfxDesigns !== 'undefined') ? SfxDesigns : require('./designs.js');
  const mt = DS.mt;
  const A_ = (id, name, kind, o) => DS.add(Object.assign({ id, name, school: 'astro', kind, target: kind === 'ult' ? -12.5 : kind === 'combo' ? -14 : -16 }, o));
  // 星座連線:n 顆星依序亮(每顆一個短的星點音,沿著線左右移),最後一顆最亮
  const constel = (c, t, notes, g) => { const { V } = c; notes.forEach((m, i) => c.put(V.glass(mt(m), 0.45), t + i * 0.045, (0.1 + 0.05 * (i === notes.length - 1)) * g, -0.7 + 1.4 * i / Math.max(1, notes.length - 1))); };

  A_('cancer', '♋︎ 巨蟹', 'card', { cards: '巨蟹', text: '周圍怪物潮濕 5 秒,自己得 4 護盾',
    idea: '巨蟹星座連線(四顆星)→ 星線蟹螯合攏(兩記喀嚓的甲殼聲)→ 透明水蟹殼覆蓋全身(水流包住的嘩 + 殼的玻璃共鳴)→ 周圍潮濕(四周一圈細水滴)。',
    stages: {
      prep: { t0: 0, len: 0.5, fn(c) { constel(c, 0, [64, 69, 71, 76], 0.8); } },
      release: { t0: 0.18, len: 1.2, fn(c) { const { V } = c; c.put(V.wood(900, { t60: 0.06 }), 0, 0.3, -0.4); c.put(V.wood(950, { t60: 0.06 }), 0.05, 0.3, 0.4); c.wide(V.pour(0.5, { f: 500, bub: 20 }), 0.05, 0.3, 0.6); } },
      sustain: { on: 'shield', t0: 0.2, len: 1.4, fn(c) { const { V } = c; c.wide(V.barrier(0.8, { f: 494 }), 0, 0.3, 0.6); c.wide(V.bubbles(0.8, 30), 0.1, 0.15, 1); } }
    } });

  A_('scorpio', '♏︎ 天蠍', 'card', { cards: '天蠍', text: '毒針三連刺,每刺潮濕並中毒,第三刺多 8 點',
    idea: '星線天蠍尾鉤一節節翹起(甲殼喀喀)→ 三連刺:每刺一聲快速的「咻—嚓」刺進去 + 一滴毒液嘶,第三刺最重(多一記低的悶擊)。',
    stages: {
      prep: { t0: 0, len: 0.4, fn(c) { const { V } = c; constel(c, 0, [62, 66, 69], 0.6); for (let i = 0; i < 4; i++) c.put(V.wood(1100 + i * 80, { t60: 0.04 }), i * 0.03, 0.2, 0.3); } },
      impact: { on: 'hit', g2: 0.9, max: 9, len: 0.6, fn(c) { const { V } = c; c.put(V.whoosh(0.07, { f0: 1200, f1: 3000, peak: 0.8 }), -0.05, 0.25, 0); c.put(V.impact({ w: 0.3, tone: 260, crackF: 2400, crack: 1.1, mid: 0.6 }), 0, 0.45, 0); c.put(V.fizz(0.15), 0.01, 0.15, 0); } },
      sustain: { t0: 0.33, len: 0.8, fn(c) { const { V } = c; c.put(V.impact({ w: 0.7, tone: 200, crack: 0.6, mid: 1.1, knock: 1.4 }), 0, 0.5, 0); } }
    } });

  A_('pisces', '♓︎ 雙魚', 'card', { cards: '雙魚', text: '兩條水魚繞身游開,周圍潮濕 5 秒,自己回 4 血',
    idea: '一對柔藍星魚從兩側游出:兩聲水裡擺尾(左右各一)+ 豎琴兩個交錯的上行 → 軌跡灑下水滴(一串細的水滴聲)→ 回游的光絲治療(溫暖鐘片)。',
    stages: {
      prep: { t0: 0, len: 1.2, fn(c) { const { V } = c; constel(c, 0, [67, 71, 74], 0.6); c.put(V.splash(0.25), 0.1, 0.25, -0.6); c.put(V.splash(0.25), 0.16, 0.25, 0.6); c.put(V.harpGliss([60, 64, 67], 0.2), 0.12, 0.2, -0.5); c.put(V.harpGliss([62, 65, 69], 0.2), 0.18, 0.2, 0.5); c.wide(V.bubbles(0.8, 25), 0.25, 0.15, 1); } },
      release: { on: 'heal', t0: 0.4, len: 1.6, fn(c) { const { V } = c; c.wide(V.healChime({ root: 67, seq: [0, 4, 7, 12] }), 0, 0.3, 0.5); } }
    } });

  A_('gemini', '♊︎ 雙子', 'card', { cards: '雙子', text: '移速 +25% 4 秒,原地留下分身吸引怪物',
    idea: '兩枚同樣的星冠併合(兩個一樣的音合成一個,齊奏)→ 分出星影分身:一聲往兩邊分開的回音(同一個音在左右各響一次,稍微錯開)→ 4 秒輕快的星流跟著跑。',
    stages: {
      prep: { t0: 0, len: 1, fn(c) { const { V } = c; c.put(V.glass(mt(76), 0.6), 0, 0.15, -0.4); c.put(V.glass(mt(76) * 1.003, 0.6), 0, 0.15, 0.4); c.put(V.glass(mt(83), 0.8), 0.15, 0.15, -0.8); c.put(V.glass(mt(83), 0.8), 0.21, 0.15, 0.8); c.wide(V.swirl(0.4, { lo: 600, hi: 2400, q: 4 }), 0.12, 0.25, 0.8); } },
      sustain: { t0: 0.4, len: 4, fn(c) { const { V } = c; c.wide(V.sparkle(3.6, 4, { lo: 5000, hi: 9000 }), 0, 0.05, 1); c.wide(V.wind(3.6, { lo: 700, hi: 1800 }), 0, 0.06, 1); } }
    } });

  A_('libra', '♎︎ 天秤', 'card', { cards: '天秤', text: '4 秒熱度不下降;移速 +25%,兩邊秤盤化成 5 護盾',
    idea: '雙秤盤星座懸起(兩個銀盤左右輕晃、細鏈)→ 熱度刻度凝住(一聲停住的鐘錶喀)→ 秤盤折合成護盾(兩片金屬合上「鏘」+ 玻璃共鳴)。',
    stages: {
      prep: { t0: 0, len: 0.8, fn(c) { const { V } = c; c.put(V.metal(990, 0.4, { ratios: [1, 2.3, 3.8], lp: 5000 }), 0, 0.2, -0.5); c.put(V.metal(1050, 0.4, { ratios: [1, 2.3, 3.8], lp: 5000 }), 0.12, 0.2, 0.5); c.put(V.chain(0.25, { rate: 30, f: 2000 }), 0.02, 0.08, 0); c.put(V.tick(1600), 0.3, 0.25, 0); } },
      sustain: { on: 'shield', t0: 0.35, len: 1.4, fn(c) { const { V } = c; c.put(V.metal(700, 0.4, { ratios: [1, 1.59, 2.14], lp: 4500 }), 0, 0.3, 0); c.wide(V.barrier(0.7, { f: 523 }), 0.02, 0.25, 0.6); } }
    } });

  A_('aquarius', '♒︎ 水瓶', 'card', { cards: '水瓶', text: '倒掉一半熱度,倒出一圈水風推開周圍怪物',
    idea: '巨水瓶傾倒:大量的水倒出(嘩——,音高往上)+ 熱度被澆熄的蒸汽嘶 → 一圈水風往外推(水浪拍開)→ 落地散成水滴、解除減速(一串上行的水滴)。',
    stages: {
      prep: { t0: 0, len: 0.4, fn(c) { constel(c, 0, [62, 67, 71, 74], 0.6); } },
      release: { t0: 0.1, len: 1.4, fn(c) { const { V } = c; c.put(V.pour(0.7, { f: 350, bub: 30 }), 0, 0.5, 0); c.put(V.fizz(0.5), 0.05, 0.2, 0); c.wide(V.wave(0.8, { size: 0.9 }), 0.35, 0.45, 0.9); } },
      tail: { t0: 0.9, len: 1, fn(c) { const { V } = c; c.wide(V.bubbles(0.5, 40), 0, 0.2, 1); } }
    } });

  A_('taurus', '♉︎ 金牛', 'card', { cards: '金牛', text: '蓄力 0.5 秒後踏地 24 點必暈,地面石化 3 秒',
    idea: '金牛壓低雙角(低沉的鼻息)→ 蹄下星點聚亮 0.5 秒(倒放的星點,越聚越亮)→ 重踏:很重的蹄落與石化波(岩石擠壓往外)→ 石化地面 3 秒,每秒一陣岩紋脈動(低的石頭咯咯)。',
    stages: {
      prep: { t0: 0, len: 0.7, fn(c) { const { V } = c; c.put(V.growl(0.4, { f: 85, size: 1.5, env: [[0, 0], [0.1, 1], [0.4, 0]] }), 0, 0.3, 0); c.wide(V.reverseSwell(V.sparkle(0.6, 30, { lo: 5000, hi: 9000 }), 0.45), 0.03, 0.08, 0.6); c.wide(V.reverseSwell(V.planet(196, 0.6), 0.45), 0.03, 0.1, 0.5); c.put(V.hoof({ f: 140 }), 0.05, 0.25, 0); } },
      impact: { on: 'hit', max: 1, len: 1.4, fn(c) { const { V } = c; c.put(V.hoof({ f: 150, dirt: 1200 }), 0, 0.5, 0); c.put(V.stone(300, 0.4), 0, 0.4, 0); c.put(V.impact({ w: 1.1, tone: 190, subG: 0.4, crackF: 1300, crack: 1, debris: 8, mid: 1.4, knock: 1.6, knockF: 330 }), 0, 0.85, 0); c.wide(V.crackle(0.5, 100, { f: 1200, shape: u => Math.exp(-u * 4) }), 0.02, 0.35, 0.8); } },
      sustain: { on: 'zone', fn(c) { const { V } = c; c.wide(V.rumble(c.dur, { lo: 70, hi: 220 }), 0, 0.12, 0.7); } },
      tail: { on: 'tick', g2: 1, len: 0.6, fn(c) { const { V } = c; c.wide(V.stone(260 + c.R() * 60, 0.3), 0, 0.3, 0.6); c.wide(V.crackle(0.2, 60, { f: 1100 }), 0, 0.2, 0.7); } }
    } });

  A_('virgo', '♍︎ 處女', 'card', { cards: '處女', text: '前方長出金色晶石 3 秒,每秒 10 點;回 4 血',
    idea: '少女星座持金麥(麥穗沙沙 + 柔的星音)→ 前方晶田長出:一串金色晶體由小到大的叮(越長越亮)→ 每秒晶簇跳一下(清脆的晶裂)→ 麥穗光回到身上(溫暖治療)。',
    stages: {
      prep: { t0: 0, len: 1, fn(c) { const { V } = c; constel(c, 0, [67, 69, 72, 76], 0.6); c.put(V.rustle(0.4, { f: 1600, rate: 800 }), 0.05, 0.25, 0); } },
      impact: { on: 'hit', g2: 1, len: 0.8, fn(c) { const { V } = c; c.put(V.crystalGrow(0.25, { f: 620, n: 6, oct: 1.1 }), 0, 0.3, (c.R() - 0.5) * 0.6); c.put(V.impact({ w: 0.35, tone: 240, crackF: 2600, mid: 0.6 }), 0, 0.35, 0); } },
      release: { on: 'heal', t0: 0.3, len: 1.6, fn(c) { const { V } = c; c.put(V.healChime({ root: 67, seq: [0, 4, 7] }), 0, 0.28, 0); } }
    } });

  A_('capricorn', '♑︎ 摩羯', 'card', { cards: '摩羯', text: '山羊石角陷阱,怪踩到破土 22 點暈 0.6 秒,再石化 3 秒',
    idea: '山羊星印埋進地下(石頭沉下的低沉一聲)→ 怪踩到:石角破土突刺(岩石爆裂 + 羊的短咩,很遠)→ 凝成石化場 3 秒(每秒一陣岩紋)→ 玩家身上的矮岩甲(石片扣上)。',
    stages: {
      prep: { t0: 0, len: 0.6, fn(c) { const { V } = c; constel(c, 0, [60, 64, 67], 0.5); c.put(V.stone(200, 0.4), 0.15, 0.4, 0); c.put(V.stone(500, 0.15), 0.25, 0.2, 0); } },
      impact: { on: 'hit', max: 1, len: 1.2, fn(c) { const { V } = c; c.put(V.impact({ w: 0.9, tone: 180, crackF: 1500, crack: 1.2, debris: 8, mid: 1.3, knock: 1.5 }), 0, 0.8, 0); c.put(V.stone(320, 0.3), 0, 0.4, 0); c.put(V.screech(0.25, { f: 520, rough: 0.4 }), 0.05, 0.06, 0); } },
      sustain: { on: 'zone', fn(c) { const { V } = c; c.wide(V.rumble(c.dur, { lo: 80, hi: 240 }), 0, 0.1, 0.7); } },
      tail: { on: 'tick', g2: 1, len: 0.6, fn(c) { const { V } = c; c.wide(V.stone(280 + c.R() * 60, 0.25), 0, 0.28, 0.6); } }
    } });

  A_('pSun', '☉︎ 太陽', 'card', { cards: '太陽', text: '巨大追蹤小太陽 26 點,熱度越高越大越痛',
    idea: '小太陽點燃:日冕的火焰「呼」+ 金屬般的日冕泛音 → 追蹤飛行:滾燙的火球呼呼聲 + 低的太陽嗡鳴 → 撞上:火焰爆炸(熱度高時更大)。',
    stages: {
      prep: { t0: 0, len: 0.5, fn(c) { const { V } = c; c.put(V.ignite(0.3), 0, 0.5, 0); c.put(V.gong(330, 0.6, { lp: 4000 }), 0.02, 0.1, 0); } },
      travel: { on: 'shot', cut: true, fn(c) { const { V } = c; c.put(V.fireRoar(c.dur + 0.2, { intensity: 1.2, env: [[0, 0.6], [0.05, 1], [c.dur + 0.2, 1]] }), 0, 0.4, 0); c.put(V.beamHum(c.dur + 0.2, 110, { stream: 0, env: [[0, 0], [0.05, 1], [c.dur + 0.2, 1]] }), 0, 0.08, 0); } },
      impact: { on: 'hit', len: 1.2, fn(c) { const { V } = c; c.put(V.fireBlast(0.8, { subG: 0.3 }), 0, 0.8, 0); c.put(V.gong(220, 0.8, { lp: 3500 }), 0.01, 0.12, 0); } }
    } });

  A_('pMoon', '☽︎ 月亮', 'card', { cards: '月亮', text: '月刃在怪物之間彈跳 3 次,每次 16 點',
    idea: '薄月牙出現(冷而清的銀音,像刀刃輕顫)→ 一隻跳到下一隻:每次跳一聲短的銀色呼嘯、切中一聲清脆的銀裂(音高一次比一次高)→ 最後一刀碎成月塵(細碎的沙沙)。',
    stages: {
      prep: { t0: 0, len: 0.6, fn(c) { const { V } = c; c.put(V.metal(1320, 0.5, { ratios: [1, 2.76, 5.4], lp: 5000 }), 0, 0.15, 0); } },
      impact: { on: 'hit', g2: 1, len: 0.6, fn(c) { const { V } = c; c.put(V.whoosh(0.08, { f0: 1500, f1: 3500, q: 3, peak: 0.6 }), -0.06, 0.2, (c.R() - 0.5) * 0.8); c.put(V.impact({ w: 0.35, tone: 260, crackF: 3000, crack: 1.2, mid: 0.5 }), 0, 0.5, 0); c.put(V.metal(990 * (1 + c.R() * 0.3), 0.35, { ratios: [1, 2.76, 5.4], lp: 5000 }), 0, 0.15, 0); } },
      tail: { on: 'end', len: 1, fn(c) { const { V } = c; c.wide(V.sparkle(0.5, 20, { lo: 5000, hi: 9000, shape: u => 1 - u }), 0.05, 0.08, 0.8); c.wide(V.rustle(0.4, { f: 2000, rate: 800, env: [[0, 1], [0.4, 0]] }), 0.05, 0.15, 0.7); } }
    } });

  A_('pMercury', '☿︎ 水星', 'card', { cards: '水星', text: '向前閃現 3 格,原地冰晶爆裂 12 點並減速',
    idea: '銀速星線一閃:很快的「咻」從左到右 → 原本的位置冰棱星爆開:冰晶碎裂(清脆的碎冰 + 冷的嘶)。',
    stages: {
      prep: { t0: 0, len: 0.5, fn(c) { const { V } = c; c.wide(V.whoosh(0.12, { f0: 800, f1: 3000, peak: 0.6 }), 0, 0.6, 0.6); } },
      impact: { t0: 0.04, len: 1, fn(c) { const { V } = c; c.put(V.iceCrack(0.4), 0, 0.5, 0); c.put(V.impact({ w: 0.5, tone: 250, crackF: 3200, debris: 6, debrisF: 3800, mid: 0.6 }), 0, 0.5, 0); c.put(V.iceCrystal(1500, { t60: 0.4 }), 0.01, 0.25, 0); } }
    } });

  A_('pVenus', '♀︎ 金星', 'card', { cards: '金星', text: '愛心射線 10 點,命中的怪攻擊力 -20% 4 秒',
    idea: '金星雙弧合成愛心(兩個溫暖的音合成大三度)→ 射束:柔和的光束聲(不刺)往前 → 命中:柔金色的叮 + 弱化星符落下(往下的小滑音)。',
    stages: {
      prep: { t0: 0, len: 0.6, fn(c) { const { V } = c; c.put(V.glass(mt(72), 0.6), 0, 0.15, -0.3); c.put(V.glass(mt(76), 0.6), 0.04, 0.15, 0.3); } },
      travel: { on: 'shot', cut: true, fn(c) { const { V } = c; c.put(V.beamHum(c.dur + 0.1, 261.6, { stream: 0.4, env: [[0, 0], [0.03, 1], [c.dur + 0.1, 0.8]] }), 0, 0.2, 0); } },
      impact: { on: 'hit', g2: 0.8, len: 0.8, fn(c) { const { V } = c; c.put(V.impact({ w: 0.3, tone: 280, crack: 0.2, mid: 0.6 }), 0, 0.35, 0); c.put(V.bell(mt(72), 0.6, { lp: 4000 }), 0, 0.22, 0); c.put(V.harpGliss([72, 67, 64], 0.15), 0.05, 0.15, 0); } }
    } });

  A_('pMars', '♂︎ 火星', 'card', { cards: '火星', text: '連發 5 枚微型火箭,每枚 6 點;熱度越高越多',
    idea: '赤紅彈巢轉動(金屬機件喀喀)→ 一枚接一枚發射:每枚一聲短促的推進器「嘶咻」+ 小煙 → 一枚枚命中:小爆炸,一顆接一顆。',
    stages: {
      prep: { t0: 0, len: 0.3, fn(c) { const { V } = c; c.put(V.gears(0.15, 30, { f: 700 }), 0, 0.3, 0); } },
      travel: { on: 'shot', cut: true, max: 10, g2: 0.9, fn(c) { const { V } = c; c.put(V.ignite(0.08), 0, 0.3, 0); c.put(V.whoosh(c.dur + 0.05, { f0: 900, f1: 2200, q: 2.5, peak: 0.2, noise: 'white' }), 0, 0.2, (c.R() - 0.5) * 0.6); } },
      impact: { on: 'hit', g2: 0.9, len: 0.6, fn(c) { const { V } = c; c.put(V.fireBlast(0.25, { subG: 0.2 }), 0, 0.45, (c.R() - 0.5) * 0.6); } }
    } });

  A_('pJupiter', '♃︎ 木星', 'card', { cards: '木星', text: '巨大化 4 秒:40 臨時護盾、Armor +3',
    idea: '木星的雲帶旋起(很低、很寬的氣流旋轉 + 遠雷)→ 角色巨大化(往下滑的低音 + 身體變重的一記)→ 大紅斑護盾覆上(厚的低和弦嗡鳴 4 秒)。',
    stages: {
      prep: { t0: 0, len: 1.2, fn(c) { const { V } = c; c.wide(V.wind(1, { lo: 150, hi: 600 }), 0, 0.35, 1); c.wide(V.thunder(1, { size: 2.4, roll: 1 }), 0.1, 0.12, 1); c.put(V.planet(110, 1, { env: [[0, 0], [0.3, 1], [1, 0]] }), 0, 0.2, 0); } },
      release: { on: 'shield', t0: 0.15, len: 1.6, fn(c) { const { V } = c; c.put(V.impact({ w: 0.8, tone: 140, crack: 0, mid: 1.2, knock: 1.4 }), 0, 0.5, 0); c.wide(V.barrier(0.8, { f: 196 }), 0.02, 0.35, 0.6); } },
      sustain: { t0: 0.6, len: 4, fn(c) { const { V } = c; c.wide(V.cosmicDrone(55, 3.6, { open: 4, env: [[0, 0], [0.5, 1], [3.2, 0.8], [3.6, 0]] }), 0, 0.12, 1); } }
    } });

  A_('pSaturn', '♄︎ 土星', 'card', { cards: '土星', text: '隕石星環繞身 4 秒,每顆撞擊 14 點並推開',
    idea: '土星的薄星環展開(一圈細沙般的冰粒聲,左右繞)→ 岩質隕石被引入軌道(石頭轉動的嗡嗡)→ 每顆撞上:石塊碎開 + 火星。',
    stages: {
      prep: { t0: 0, len: 1, fn(c) { const { V } = c; c.put(V.rustle(0.8, { f: 2400, rate: 900 }), 0, 0.3, t => Math.sin(t * 8) * 0.8); c.put(V.planet(147, 0.9, { env: [[0, 0], [0.3, 1], [0.9, 0]] }), 0, 0.15, 0); } },
      sustain: { t0: 0.2, len: 4.2, fn(c) { const { V } = c; c.put(V.whoosh(3.8, { f0: 200, f1: 600, peak: 0.5, body: 1 }), 0, 0.12, t => Math.sin(t * 5) * 0.8); } },
      impact: { on: 'hit', g2: 1, len: 0.7, fn(c) { const { V } = c; c.put(V.impact({ w: 0.6, tone: 200, crackF: 1700, crack: 1, debris: 6, debrisF: 2200, mid: 1.1, knock: 1.3 }), 0, 0.65, (c.R() - 0.5) * 0.6); c.put(V.crackle(0.15, 100, { f: 1600 }), 0, 0.25, 0); } }
    } });

  A_('pUranus', '♅︎ 天王星', 'card', { cards: '天王星', text: '前方微型黑洞,把 4 格內小怪吸過來 2 秒',
    idea: '淡青星球坍縮:一個音被吸進去(往下滑到很低 + 鑲邊扭曲)→ 黑洞 2 秒:引力的低鳴與空間扭曲(左右旋轉的嗡)、被吸的東西沙沙往中間 → 黑洞收口(一聲反吸的「啵」)。',
    stages: {
      prep: { t0: 0, len: 0.8, fn(c) { const { V, D } = c; const n = c.n(0.6); const s = D.mul(D.sine(c.sr, n, t => 900 * Math.exp(-t * 6) + 60), D.env(c.sr, n, [[0, 0], [0.02, 1], [0.6, 0]])); c.put(D.flange(s, c.sr, 0.5, 6, 1.2, 0.6, 0.6), 0, 0.2, 0); } },
      sustain: { on: 'zone', fn(c) { const { V } = c; c.wide(V.gravityWarp(c.dur, { f: 75, rate: 1.4 }), 0, 0.45, 0.8); c.put(V.swirl(c.dur, { lo: 300, hi: 1200, q: 3, down: true, spark: 0 }), 0, 0.3, t => Math.sin(t * 9) * 0.6); } },
      tail: { on: 'end', len: 0.8, fn(c) { const { V } = c; c.put(V.impact({ w: 0.4, tone: 220, crack: 0, mid: 1, click: 0.3 }), 0, 0.45, 0); c.put(V.reverseSwell(V.glass(mt(64), 0.5), 0.12), -0.12, 0.15, 0); } }
    } });

  A_('pNeptune', '♆︎ 海王星', 'card', { cards: '海王星', text: '巨浪 15 點,把前方怪物推開 4 格',
    idea: '海王星的三叉星芒一亮(三聲深藍的低音)→ 巨浪捲起往前推:浪脊翻滾的嘩——(由近到遠)→ 打中:浪拍在身上的厚重水擊 → 浪末散成水霧。',
    stages: {
      prep: { t0: 0, len: 0.5, fn(c) { const { V } = c; [52, 59, 64].forEach((m, i) => c.put(V.planet(mt(m), 0.6, { env: [[0, 0], [0.02, 1], [0.6, 0]] }), i * 0.04, 0.12, -0.4 + i * 0.4)); } },
      travel: { on: 'shot', cut: true, fn(c) { const { V } = c; c.wide(V.wave(c.dur + 0.4, { size: 1 }), 0, 0.6, 0.9); } },
      impact: { on: 'hit', g2: 0.8, len: 0.8, fn(c) { const { V } = c; c.put(V.splash(0.8), 0, 0.55, 0); c.put(V.impact({ w: 0.6, tone: 190, crack: 0, mid: 1.2, knock: 1.3 }), 0, 0.45, 0); } },
      tail: { on: 'end', len: 1, fn(c) { const { V } = c; c.wide(V.bubbles(0.6, 30), 0, 0.15, 1); } }
    } });

  A_('pPluto', '♇︎ 冥王星', 'card', { cards: '冥王星', text: '死光 20 點並留下冥王印,1.5 秒後引爆 20 點',
    idea: '暗紫細射線:冷而細的高頻光(不刺,像細絲)一閃打中 → 冥王印刻下(低沉的鎖音)→ 1.5 秒倒數:三聲越來越近的低鐘 → 環裂:暗的爆開。',
    stages: {
      prep: { t0: 0, len: 0.3, fn(c) { const { V } = c; c.put(V.beamHum(0.12, 220, { stream: 0.3, env: [[0, 0], [0.01, 1], [0.12, 0]] }), 0, 0.3, 0); } },
      impact: { on: 'hit', max: 1, len: 0.8, fn(c) { const { V } = c; c.put(V.impact({ w: 0.4, tone: 230, crack: 0.8, crackF: 2600, mid: 0.7 }), 0, 0.45, 0); c.put(V.metal(160, 0.6, { ratios: [1, 2.6, 4.3], lp: 2500 }), 0.02, 0.3, 0); } },
      sustain: { t0: 0.3, len: 1.5, fn(c) { const { V } = c; [0, 0.45, 0.85, 1.12].forEach((t, i) => c.put(V.bell(mt(45 + i), 0.5, { lp: 2400 }), t, 0.12 + i * 0.04, 0)); } },
      tail: { on: 'hit', from: 1, max: 1, len: 1.2, fn(c) { const { V } = c; c.put(V.impact({ w: 0.8, tone: 160, crackF: 1500, mid: 1.2, knock: 1.4 }), 0, 0.7, 0); c.wide(V.gravityWarp(0.6, { f: 60, rate: 2, env: [[0, 1], [0.6, 0]] }), 0, 0.3, 0.6); } }
    } });

  /* ── 組合技 ── */
  A_('aResFire', '星象共鳴・火', 'combo', { cards: '牡羊+獅子+射手', text: '火海範圍 ×2、持續 7 秒',
    idea: '三個火象星圖用火線串起來(三聲火焰竄起,左中右)→ 既有的火海往外擴張(火焰「轟」地擴大一圈)→ 7 秒更大的火海(穩定的低火焰聲)。',
    stages: {
      prep: { t0: 0, len: 0.8, fn(c) { const { V } = c; [-0.7, 0, 0.7].forEach((p, i) => { c.put(V.ignite(0.25), i * 0.1, 0.35, p); c.put(V.glass(mt(69 + i * 4), 0.4), i * 0.1, 0.08, p); }); } },
      release: { t0: 0.3, len: 1.2, fn(c) { const { V } = c; c.wide(V.fireRoar(0.8, { intensity: 1.4, env: [[0, 0], [0.06, 1], [0.8, 0]] }), 0, 0.55, 1); c.wide(V.shockwave(0.6, { f: 70 }), 0, 0.15, 0.8); } },
      sustain: { on: 'zone', fn(c) { const { V } = c; c.wide(V.fireRoar(c.dur, { intensity: 0.6, env: [[0, 0], [0.5, 1], [c.dur - 0.6, 0.8], [c.dur, 0]] }), 0, 0.22, 1); c.wide(V.crackle(c.dur, 25, { f: 1500 }), 0, 0.2, 1); } }
    } });

  A_('aResWater', '星象共鳴・水', 'combo', { cards: '巨蟹+天蠍+雙魚', text: '全場怪物潮濕 8 秒,並減速 30%',
    idea: '水象星圖交匯成遠方的水輪:三聲深藍的星音 + 遠處水輪轉動(很大的、緩慢的水流)→ 全場潮濕:一大片水幕灑下(由遠到近)→ 8 秒的潮聲很輕地跟著。',
    stages: {
      prep: { t0: 0, len: 0.8, fn(c) { constel(c, 0, [57, 64, 69, 72], 0.6); } },
      release: { t0: 0.2, len: 2, fn(c) { const { V } = c; c.wide(V.wave(1.6, { size: 1.2 }), 0, 0.5, 1); c.wide(V.hail(1.2, 60, { f: 1300 }), 0.2, 0.15, 1); } },
      sustain: { t0: 1.2, len: 7.2, fn(c) { const { V } = c; c.wide(V.wave(6.6, { size: 0.4 }), 0, 0.08, 1); } }
    } });

  A_('aResAir', '星象共鳴・風', 'combo', { cards: '雙子+天秤+水瓶', text: '移速 +25% 8 秒,每秒推開周圍怪物',
    idea: '風象星線織在腳步上(輕的星點沿腳步排開 + 一陣輕風)→ 8 秒裡每秒一次推擊:一圈透明的流線風往外「呼」(節奏穩定,像呼吸)。',
    stages: {
      prep: { t0: 0, len: 0.8, fn(c) { const { V } = c; constel(c, 0, [67, 72, 74, 79], 0.6); c.wide(V.whoosh(0.4, { f0: 400, f1: 1800, peak: 0.5 }), 0.1, 0.35, 0.7); } },
      impact: { t0: 0, len: 8.6, fn(c) { const { V } = c; for (let k = 0; k < 8; k++) c.wide(V.whoosh(0.28, { f0: 300, f1: 1100, peak: 0.25, body: 1 }), 0.5 + k, 0.25, 0.9); } },
      sustain: { t0: 0.3, len: 8, fn(c) { const { V } = c; c.wide(V.wind(7.6, { lo: 500, hi: 1500 }), 0, 0.07, 1); } }
    } });

  A_('aResEarth', '星象共鳴・土', 'combo', { cards: '金牛+處女+摩羯', text: '石化地面範圍 ×2、持續 6 秒',
    idea: '三座星岩連成晶格(三記石頭落下,左中右,帶晶體的高泛音)→ 石化區沿新邊界往外長(岩石一路擠壓、喀喀往外)→ 6 秒,每秒一陣岩紋脈動 → 晶格降回地面。',
    stages: {
      prep: { t0: 0, len: 0.8, fn(c) { const { V } = c; [-0.7, 0, 0.7].forEach((p, i) => { c.put(V.stone(220 + i * 30, 0.4), i * 0.1, 0.4, p); c.put(V.glass(mt(64 + i * 3), 0.3), i * 0.1 + 0.01, 0.06, p); }); } },
      release: { t0: 0.3, len: 1.4, fn(c) { const { V } = c; c.wide(V.crackle(0.8, 80, { f: 1100 }), 0, 0.4, 1); c.wide(V.rumble(0.8, { lo: 80, hi: 260 }), 0, 0.3, 0.9); } },
      tail: { on: 'tick', g2: 1, len: 0.6, fn(c) { const { V } = c; c.wide(V.stone(280 + c.R() * 80, 0.3), 0, 0.3, 0.7); c.wide(V.crackle(0.2, 60, { f: 1100 }), 0, 0.18, 0.8); } },
      sustain: { on: 'zone', fn(c) { const { V } = c; c.wide(V.rumble(c.dur, { lo: 80, hi: 220 }), 0, 0.08, 0.7); } }
    } });

  A_('aSunMoon', '日月同輝', 'combo', { cards: '太陽+月亮', text: '太陽輪貫穿 65 點,在盡頭翻成月輪飛回再打 30 點',
    idea: '金色日輪飛出:滾燙、明亮的輪轉(火 + 金屬嗡)穿過一排怪 → 到盡頭翻轉:一聲音色反轉(暖轉冷的滑音)→ 銀色月輪飛回:冷而清的輪轉,打中是銀色的切聲。去程回程聽得出不同。',
    stages: {
      prep: { t0: 0, len: 0.4, fn(c) { const { V } = c; c.put(V.ignite(0.2), 0, 0.4, 0); } },
      travel: { on: 'shot', cut: true, fn(c) { const { V, D } = c; const h = c.dur * 0.5, n1 = c.n(h + 0.05); const go = D.mul(V.fireRoar(h + 0.05, { intensity: 1.1 }), D.sine(c.sr, n1, t => 0.6 + 0.4 * Math.sin(2 * Math.PI * 12 * t))); c.put(go, 0, 0.35, t => Math.min(0.6, t * 2)); const back = D.mul(V.whoosh(h + 0.1, { f0: 1200, f1: 2600, q: 3, peak: 0.5 }), D.sine(c.sr, c.n(h + 0.1), t => 0.6 + 0.4 * Math.sin(2 * Math.PI * 12 * t))); c.put(back, h, 0.3, t => 0.6 - t * 1.2); c.put(V.swirl(0.25, { lo: 1600, hi: 500, q: 4, down: true, spark: 0 }), h - 0.05, 0.25, 0.6); } },
      impact: { on: 'hit', until: 0.6, g2: 0.8, len: 0.8, fn(c) { const { V } = c; c.put(V.fireBlast(0.4, { subG: 0.2 }), 0, 0.55, 0); } },
      sustain: { on: 'hit', from: 0.6, g2: 0.8, len: 0.6, fn(c) { const { V } = c; c.put(V.impact({ w: 0.4, tone: 260, crackF: 3000, crack: 1.2, mid: 0.5 }), 0, 0.5, 0); c.put(V.metal(1100, 0.35, { ratios: [1, 2.76, 5.4], lp: 5000 }), 0, 0.15, 0); } }
    } });

  A_('aNova', '重力超新星', 'combo', { cards: '天王星+火星', text: '黑洞聚怪 1.4 秒、火箭轉向飛進去,接著炸成超新星 80 點',
    idea: '引力星環收緊 1.4 秒:越來越緊、越來越低的引力嗡鳴 + 被吸進去的沙沙 → 火箭一枚枚轉向飛進黑洞(短的推進器嘶,往中間)→ 核爆:超新星往外炸開(很重的爆 + 星屑)並把怪震開。',
    stages: {
      prep: { t0: 0, len: 0.4, fn(c) { constel(c, 0, [57, 61, 64], 0.6); } },
      sustain: { on: 'zone', fn(c) { const { V } = c; c.wide(V.gravityWarp(c.dur, { f: 70, rate: 2, env: [[0, 0.5], [c.dur, 1]] }), 0, 0.45, 0.8); c.wide(V.swirl(c.dur, { lo: 300, hi: 1600, q: 3, down: true, spark: 0 }), 0, 0.25, 0.9); } },
      travel: { on: 'shot', cut: true, max: 8, g2: 0.9, fn(c) { const { V } = c; c.put(V.ignite(0.08), 0, 0.25, 0); c.put(V.whoosh(c.dur + 0.05, { f0: 900, f1: 2000, q: 2.5, peak: 0.3 }), 0, 0.2, (c.R() - 0.5) * 0.6); } },
      impact: { on: 'hit', from: 1.2, max: 1, len: 2.2, fn(c) { const { V } = c; c.put(V.impact({ w: 1.6, tone: 180, crackF: 1800, crack: 1.2, debris: 12, debrisF: 3000, mid: 1.4, knock: 1.6, subG: 0.6 }), 0, 1, 0); c.wide(V.fireBlast(1.2, { subG: 0.3 }), 0.01, 0.6, 0.8); c.wide(V.sparkle(0.8, 40, { lo: 5000, hi: 9500, shape: u => 1 - u }), 0.02, 0.1, 1); } },
      tail: { on: 'hit', until: 1.15, g2: 0.8, max: 5, len: 0.5, fn(c) { const { V } = c; c.put(V.fireBlast(0.2, { subG: 0.1 }), 0, 0.35, (c.R() - 0.5) * 0.5); } }
    } });

  A_('aTide', '潮汐死光破', 'combo', { cards: '海王星+冥王星', text: '巨浪 55 點推開怪,浪頭一停冥王死光連鎖 4 個目標',
    idea: '第一拍:海王潮浪推進(厚重的浪翻滾,打中是水擊)→ 浪峰一停(水聲忽然靜下來)→ 第二拍:暗紫冥王射線從浪峰裂出,一個接一個連鎖四個目標(四聲細而冷的光束,音高往下)。',
    stages: {
      prep: { t0: 0, len: 0.4, fn(c) { constel(c, 0, [52, 59, 64], 0.6); } },
      travel: { on: 'shot', cut: true, fn(c) { const { V } = c; c.wide(V.wave(c.dur + 0.3, { size: 1.2 }), 0, 0.6, 0.9); } },
      impact: { on: 'hit', until: 0.4, g2: 0.8, len: 0.8, fn(c) { const { V } = c; c.put(V.splash(0.8), 0, 0.5, 0); c.put(V.impact({ w: 0.7, tone: 190, crack: 0, mid: 1.2, knock: 1.4 }), 0, 0.5, 0); } },
      sustain: { on: 'hit', from: 0.45, g2: 0.95, len: 0.7, fn(c) { const { V } = c; c.put(V.beamHum(0.12, 196 - c.R() * 40, { stream: 0.3, env: [[0, 0], [0.01, 1], [0.12, 0]] }), 0, 0.35, (c.R() - 0.5) * 0.8); c.put(V.impact({ w: 0.4, tone: 220, crack: 0.8, crackF: 2400, mid: 0.7 }), 0.01, 0.4, 0); } }
    } });

  A_('aVenusMars', '金火相會', 'combo', { cards: '金星+火星', text: '8 枚愛心火箭追蹤各 9 點,命中的怪攻擊力 -20%',
    idea: '金星與火星相會:一聲溫暖的和弦(金星)加上彈巢轉動(火星)→ 8 枚星心火箭一枚接一枚發射(柔和一點的推進器嘶 + 小小的鐘)→ 各自命中:小爆炸 + 柔金星符。',
    stages: {
      prep: { t0: 0, len: 0.5, fn(c) { const { V } = c; c.put(V.glass(mt(72), 0.5), 0, 0.12, -0.3); c.put(V.glass(mt(76), 0.5), 0.03, 0.12, 0.3); c.put(V.gears(0.15, 30, { f: 700 }), 0, 0.2, 0); } },
      travel: { on: 'shot', cut: true, max: 10, g2: 0.9, fn(c) { const { V } = c; c.put(V.ignite(0.07), 0, 0.22, 0); c.put(V.whoosh(c.dur + 0.05, { f0: 800, f1: 1800, q: 2.5, peak: 0.25 }), 0, 0.18, (c.R() - 0.5) * 0.7); } },
      impact: { on: 'hit', g2: 0.9, len: 0.7, fn(c) { const { V } = c; c.put(V.fireBlast(0.22, { subG: 0.15 }), 0, 0.4, (c.R() - 0.5) * 0.6); c.put(V.bell(mt(72 + Math.floor(c.R() * 3) * 2), 0.5, { lp: 4000 }), 0.01, 0.12, 0); } }
    } });

  A_('aGreatConj', '木土大合相', 'combo', { cards: '木星+土星', text: '巨大化 5 秒:30 護盾,6 顆隕石分內外兩圈反方向繞身',
    idea: '木星雲帶罩下(低的大氣旋轉 + 巨大化往下滑)→ 土星六顆隕石分兩圈反方向繞(兩股石頭轉動聲,一圈往左、一圈往右)→ 每次碰撞:石塊環裂(石擊 + 火星)。',
    stages: {
      prep: { t0: 0, len: 1.2, fn(c) { const { V } = c; c.wide(V.wind(1, { lo: 150, hi: 600 }), 0, 0.3, 1); c.put(V.planet(98, 1, { env: [[0, 0], [0.3, 1], [1, 0]] }), 0, 0.18, 0); c.put(V.planet(147, 1, { env: [[0, 0], [0.4, 1], [1, 0]] }), 0.1, 0.12, 0); } },
      release: { on: 'shield', len: 1.4, fn(c) { const { V } = c; c.put(V.impact({ w: 0.8, tone: 150, crack: 0, mid: 1.2, knock: 1.4 }), 0, 0.5, 0); c.wide(V.barrier(0.7, { f: 220 }), 0.02, 0.3, 0.6); } },
      sustain: { t0: 0.3, len: 5.2, fn(c) { const { V } = c; c.put(V.whoosh(4.8, { f0: 200, f1: 500, peak: 0.5, body: 1 }), 0, 0.12, t => Math.sin(t * 4) * 0.8); c.put(V.whoosh(4.8, { f0: 250, f1: 700, peak: 0.5, body: 1 }), 0, 0.1, t => -Math.sin(t * 6) * 0.8); } },
      impact: { on: 'hit', g2: 1, len: 0.7, fn(c) { const { V } = c; c.put(V.impact({ w: 0.6, tone: 200, crackF: 1700, crack: 1, debris: 6, mid: 1.1, knock: 1.3 }), 0, 0.65, (c.R() - 0.5) * 0.7); c.put(V.crackle(0.15, 100, { f: 1600 }), 0, 0.2, 0); } }
    } });

  A_('aMercGemini', '水星入雙子', 'combo', { cards: '水星+雙子', text: '向前閃現 4 格,原地留 2 個分身 3 秒,冰晶爆裂 20 點',
    idea: '水星速度線撕開閃現通道(很快的「咻」,帶一點冰晶)→ 原地兩個分身同時出現(同一個音在左右各一次)→ 冰晶爆裂(兩邊各一聲碎冰)→ 分身各自消散(兩個往下的小滑音,錯開)。',
    stages: {
      prep: { t0: 0, len: 0.5, fn(c) { const { V } = c; c.wide(V.whoosh(0.14, { f0: 900, f1: 3000, peak: 0.6 }), 0, 0.6, 0.6); c.put(V.iceCrystal(1800, { t60: 0.2 }), 0.02, 0.15, 0); } },
      impact: { t0: 0.05, len: 1.2, fn(c) { const { V } = c; c.put(V.glass(mt(76), 0.6), 0, 0.15, -0.7); c.put(V.glass(mt(76), 0.6), 0.03, 0.15, 0.7); c.put(V.iceCrack(0.4), 0.05, 0.4, -0.5); c.put(V.iceCrack(0.4), 0.08, 0.4, 0.5); c.put(V.impact({ w: 0.5, tone: 250, crackF: 3200, debris: 6, debrisF: 3800, mid: 0.6 }), 0.05, 0.5, 0); } },
      tail: { t0: 3, len: 1, fn(c) { const { V } = c; c.put(V.harpGliss([76, 72, 67], 0.2), 0, 0.15, -0.6); c.put(V.harpGliss([76, 72, 67], 0.2), 0.12, 0.15, 0.6); } }
    } });

  A_('aPlutoScorp', '冥王入天蠍', 'combo', { cards: '冥王星+天蠍', text: '前方 3 道死光各 24 點並疊 3 層中毒',
    idea: '三道深紫蠍尾死光同時射出(三束冷光,左中右,音高稍有不同)→ 命中:三記刺入的冷擊 + 毒液嘶嘶,一層一層疊上(三聲由低到高的毒印)。',
    stages: {
      prep: { t0: 0, len: 0.4, fn(c) { const { V } = c; constel(c, 0, [62, 66, 69], 0.5); for (let i = 0; i < 3; i++) c.put(V.wood(1100 + i * 80, { t60: 0.04 }), i * 0.02, 0.15, 0.3); } },
      release: { t0: 0, len: 0.6, fn(c) { const { V } = c; [-0.6, 0, 0.6].forEach((p, i) => c.put(V.beamHum(0.12, 175 + i * 25, { stream: 0.3, env: [[0, 0], [0.01, 1], [0.12, 0]] }), i * 0.01, 0.25, p)); } },
      impact: { on: 'hit', len: 1, fn(c) { const { V } = c; c.put(V.impact({ w: 0.6, tone: 210, crack: 1, crackF: 2400, mid: 0.9 }), 0, 0.6, 0); [0, 0.06, 0.12].forEach((t, i) => c.put(V.fizz(0.12), t, 0.12 + i * 0.03, (i - 1) * 0.4)); c.put(V.bubbles(0.3, 30), 0.05, 0.15, 0); } }
    } });

  /* ── 大招 ── */
  const realm = (o) => ({ cards: '星河結界', kind: 'ult', ...o });
  A_('aRealmFire', '星河結界・熔岩煉獄', 'ult', realm({ text: '全場每秒 15 點火傷 5 秒,火柱四處噴發',
    idea: '赤紅星河展開:深空的低和弦被岩漿的低吼蓋過(很低的熔岩翻滾)→ 全場淺淺的灼紋 5 秒(熔岩咕嘟、火焰低燒)→ 每秒:幾處火柱噴發(火柱竄起,位置左右亂跳)。',
    stages: {
      prep: { t0: 0, len: 1.2, fn(c) { const { V } = c; constel(c, 0, [57, 64, 69, 72, 76], 0.7); c.wide(V.molten(1, { f: 90 }), 0.1, 0.4, 1); c.wide(V.horn(55, 1, { env: [[0, 0], [0.3, 1], [1, 0]], voices: 3 }), 0.1, 0.25, 0.8); } },
      sustain: { on: 'zone', fn(c) { const { V } = c; c.wide(V.molten(c.dur, { f: 80 }), 0, 0.3, 1); c.wide(V.fireRoar(c.dur, { intensity: 0.7, env: [[0, 0], [0.4, 1], [c.dur - 0.5, 0.8], [c.dur, 0]] }), 0, 0.2, 1); } },
      impact: { on: 'hit', g2: 0.9, len: 1.2, fn(c) { const { V } = c; for (let i = 0; i < 3; i++) c.put(V.fireBlast(0.45, { subG: 0.2 }), i * 0.08, 0.4, (c.R() - 0.5) * 1.6); } },
      tail: { on: 'end', len: 2, fn(c) { const { V } = c; c.wide(V.crackle(1.6, 15, { f: 1400, shape: u => 1 - u }), 0, 0.2, 1); c.wide(V.fizz(1.2), 0, 0.08, 1); } }
    } }));
  A_('aRealmWater', '星河結界・深海漩渦', 'ult', realm({ text: '全場每秒 15 點水傷 5 秒,潮濕並減速 50%',
    idea: '海藍星河盤成巨大漩渦:鯨歌般的遠處長鳴 + 深海的低沉旋轉水流 → 5 秒漩渦(低層的浪一圈圈繞,左右旋轉)→ 每秒:水壓擊中所有怪(厚重的水擊 + 氣泡)。',
    stages: {
      prep: { t0: 0, len: 1.6, fn(c) { const { V } = c; constel(c, 0, [52, 57, 64, 67, 71], 0.7); c.wide(V.whaleCall(1.4, { f: 180 }), 0.1, 0.1, 1); c.wide(V.wave(1.4, { size: 0.7 }), 0.1, 0.3, 1); } },
      sustain: { on: 'zone', fn(c) { const { V } = c; c.put(V.wave(c.dur, { size: 1 }), 0, 0.3, t => Math.sin(t * 1.6) * 0.8); c.wide(V.rumble(c.dur, { lo: 60, hi: 200 }), 0, 0.15, 1); c.wide(V.bubbles(c.dur, 10), 0, 0.12, 1); } },
      impact: { on: 'hit', g2: 0.9, len: 1, fn(c) { const { V } = c; c.wide(V.splash(0.9), 0, 0.5, 0.8); c.put(V.impact({ w: 0.6, tone: 180, crack: 0, mid: 1.2, knock: 1.3 }), 0, 0.4, 0); } },
      tail: { on: 'end', len: 2, fn(c) { const { V } = c; c.wide(V.pour(1.2, { f: 300, bub: 20 }), 0, 0.2, 1); } }
    } }));
  A_('aRealmAir', '星河結界・天穹風暴', 'ult', realm({ text: '全場每秒 15 點風傷 5 秒,雷電隨機劈落',
    idea: '天穹星軌轉成強風:很寬的風從四面八方起來 + 遠雷 → 5 秒風暴(高低兩層風,一陣強一陣弱)→ 每秒:風刃切過(短的呼嘯)+ 隨機一道細星雷劈下(近而乾的裂)。',
    stages: {
      prep: { t0: 0, len: 1.2, fn(c) { const { V } = c; constel(c, 0, [64, 69, 71, 76, 81], 0.7); c.wide(V.thunder(1.2, { size: 2.2 }), 0.1, 0.25, 1); } },
      sustain: { on: 'zone', fn(c) { const { V } = c; c.wide(V.wind(c.dur, { lo: 300, hi: 1600 }), 0, 0.4, 1); c.wide(V.wind(c.dur, { lo: 120, hi: 400 }), 0, 0.25, 1); } },
      impact: { on: 'hit', g2: 0.9, len: 1.2, fn(c) { const { V } = c; c.wide(V.whoosh(0.2, { f0: 400, f1: 1800, peak: 0.5 }), 0, 0.35, 0.8); c.put(V.thunder(0.8, { size: 0.6, roll: 0.4 }), 0.05, 0.45, (c.R() - 0.5) * 1.4); } },
      tail: { on: 'end', len: 2.2, fn(c) { const { V } = c; c.wide(V.thunder(2, { size: 2.6 }), 0, 0.2, 1); } }
    } }));
  A_('aRealmEarth', '星河結界・大地震怒', 'ult', realm({ text: '全場每秒 15 點 5 秒,每次 30% 暈眩',
    idea: '星座晶格像地殼一樣隆起:很低的大地呻吟 + 晶體擠壓 → 5 秒地震(持續的低沉震動、碎石滾動)→ 每秒:地面在怪腳下局部震裂(石裂 + 重擊)→ 岩石退平。',
    stages: {
      prep: { t0: 0, len: 1.2, fn(c) { const { V } = c; constel(c, 0, [48, 55, 60, 64, 67], 0.7); c.wide(V.rumble(1, { lo: 60, hi: 240 }), 0.1, 0.4, 1); c.wide(V.creak(1, { f: 110 }), 0.1, 0.3, 0.8); } },
      sustain: { on: 'zone', fn(c) { const { V } = c; c.wide(V.rumble(c.dur, { lo: 70, hi: 260 }), 0, 0.3, 1); c.wide(V.crackle(c.dur, 20, { f: 1100 }), 0, 0.18, 1); } },
      impact: { on: 'hit', g2: 0.9, len: 1, fn(c) { const { V } = c; c.put(V.impact({ w: 0.9, tone: 180, crackF: 1300, crack: 1.1, debris: 8, mid: 1.3, knock: 1.6 }), 0, 0.7, 0); c.wide(V.stone(260, 0.4), 0.01, 0.35, 0.8); } },
      tail: { on: 'end', len: 1.6, fn(c) { const { V } = c; for (let i = 0; i < c.N(8); i++) c.put(V.stone(320 + c.R() * 400, 0.15), c.R() * 1, 0.2, (c.R() - 0.5) * 0.9); } }
    } }));

  A_('aSunThrone', '烈日王座‧太陽歸位', 'ult', { cards: '太陽+火象', text: '全場 100 點火傷,之後腳下大火海 5 秒',
    idea: '行星環向日輪朝拜:一圈行星的共鳴由外往內 + 號角的長音 → 太陽王座降下:最亮的一聲(合唱大和弦 + 大鑼 + 日冕)→ 全場火傷:每隻怪腳下火焰爆開 → 5 秒低矮的日海(溫暖的火聲)。',
    stages: {
      prep: { t0: 0, len: 1, fn(c) { const { V } = c; [-0.9, -0.5, -0.1, 0.3, 0.7].forEach((p, i) => c.put(V.planet(mt(48 + i * 5), 0.6, { env: [[0, 0], [0.02, 1], [0.6, 0]] }), i * 0.06, 0.12, p)); c.wide(V.horn(65.4, 0.9, { env: [[0, 0], [0.3, 1], [0.9, 0]], voices: 3 }), 0.05, 0.3, 0.8); } },
      impact: { on: 'hit', max: 1, len: 2.6, fn(c) { const { V } = c; c.wide(V.choir([60, 64, 67, 72], 1.8, { vowel: 'ah', voices: 3, env: [[0, 0], [0.04, 1], [1.8, 0]], lp: 3600 }), 0, 0.45, 1); c.wide(V.gong(110, 2.4, { lp: 4000 }), 0, 0.4, 0.6); [-0.8, -0.3, 0.3, 0.8].forEach((p, i) => c.put(V.fireBlast(0.8, { subG: 0.25 }), 0.02 + i * 0.03, 0.4, p)); c.put(V.impact({ w: 1.4, tone: 180, crackF: 1600, mid: 1.3, knock: 1.5, subG: 0.5 }), 0, 0.6, 0); } },
      sustain: { on: 'zone', fn(c) { const { V } = c; c.wide(V.fireRoar(c.dur, { intensity: 0.6, env: [[0, 0], [0.4, 1], [c.dur - 0.5, 0.8], [c.dur, 0]] }), 0, 0.2, 1); c.wide(V.crackle(c.dur, 20, { f: 1500 }), 0, 0.15, 1); } },
      travel: { on: 'hit', from: 0.5, g2: 0.9, len: 0.6, fn(c) { const { V } = c; c.wide(V.ignite(0.2), 0, 0.3, 0.8); } }
    } });

  A_('aMoonTide', '滿月潮汐‧月神降臨', 'ult', { cards: '月亮+水象', text: '全場潮濕並減速 5 秒,月刃彈跳 10 次各 28 點;自己回 20 血',
    idea: '滿月從海平面升起:很寬、冷而溫柔的女聲合唱 + 潮水慢慢漲上來 → 月刃十次跳擊:每次一聲銀色呼嘯 + 清脆的切中(一次一次往上的音階)→ 月露回身治療(大的溫柔和弦)。',
    stages: {
      prep: { t0: 0, len: 1.6, fn(c) { const { V } = c; c.wide(V.choir([57, 64, 69, 72], 1.4, { vowel: 'oo', voices: 3, env: [[0, 0], [0.5, 1], [1.4, 0.6]], lp: 3000 }), 0, 0.3, 1); c.wide(V.wave(1.4, { size: 0.8 }), 0.05, 0.3, 1); } },
      impact: { on: 'hit', g2: 0.95, len: 0.6, fn(c) { const { V } = c; c.put(V.whoosh(0.08, { f0: 1500, f1: 3200, q: 3, peak: 0.6 }), -0.06, 0.2, (c.R() - 0.5) * 0.9); c.put(V.impact({ w: 0.4, tone: 260, crackF: 3000, crack: 1.2, mid: 0.6 }), 0, 0.5, 0); c.put(V.metal(880 * (1 + c.R() * 0.4), 0.35, { ratios: [1, 2.76, 5.4], lp: 5000 }), 0, 0.12, 0); } },
      release: { on: 'heal', len: 2.2, fn(c) { const { V } = c; c.wide(V.healChime({ root: 64, seq: [0, 4, 7, 12, 16] }), 0, 0.4, 0.7); c.wide(V.choir([52, 59, 64], 1.6, { vowel: 'ah', voices: 3, env: [[0, 0], [0.2, 1], [1.6, 0]], lp: 2600 }), 0, 0.2, 1); } },
      sustain: { t0: 1.2, len: 4.6, fn(c) { const { V } = c; c.wide(V.wave(4, { size: 0.35 }), 0, 0.1, 1); } }
    } });

  if (typeof module !== 'undefined' && module.exports) module.exports = true;
})(typeof self !== 'undefined' ? self : this);
