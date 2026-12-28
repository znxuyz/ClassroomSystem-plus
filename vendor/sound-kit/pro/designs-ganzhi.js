/* ============================================
   pro/designs-ganzhi.js:天干地支 40 招(金烏焚天、鯤鵬化劍在 designs.js)
   ────────────────────────────────────────────
   流派共同語言:廟埕的空間、青銅字紋(編鐘的一聲:每一招一個自己的音高)、玉石、雲紋、
   神獸的聲音(每一隻都不一樣)、神兵(干將寬刃、莫邪窄劍)、五行(木刺、火、土石、金、水)。
============================================ */
(function (root) {
  'use strict';
  const DS = (typeof SfxDesigns !== 'undefined') ? SfxDesigns : require('./designs.js');
  const mt = DS.mt;
  const G_ = (id, name, kind, o) => DS.add(Object.assign({ id, name, school: 'ganzhi', kind, target: kind === 'ult' ? -12.5 : kind === 'combo' ? -14 : -16 }, o));
  // 青銅字紋:編鐘的一聲(短、厚、帶一點銅的嗡)
  const bronze = (c, t, m, g) => { const { V } = c; c.put(V.bell(mt(m), 0.9, { lp: 3800, ratios: [0.5, 1, 1.3, 1.82, 2.4, 3.1], amps: [0.4, 1, 0.5, 0.4, 0.25, 0.12] }), t, 0.3 * g, 0); };
  const thorns = (c, t, n, gap, pan, g) => { const { V } = c; for (let i = 0; i < n; i++) { c.put(V.wood(260 + i * 18, { t60: 0.12 }), t + i * gap, 0.35 * g, pan); c.put(V.crackle(0.08, 160, { f: 1200 }), t + i * gap, 0.2 * g, pan); } };

  /* ── 十天干 ── */
  G_('jia', '甲 建木', 'card', { cards: '甲木', text: '通天神木竄出,前方一排木刺各 18 點',
    idea: '青銅甲字(編鐘一聲)→ 地底根脈一路往前竄(木頭在土裡擠壓的低沉吱嘎)→ 一排木刺破土:一根接一根「喀」地爆出(由近到遠)→ 刺中:木刺穿入的實心擊。',
    stages: {
      prep: { t0: 0, len: 0.5, fn(c) { const { V } = c; bronze(c, 0, 62, 1); c.put(V.creak(0.3, { f: 130 }), 0, 0.3, 0); } },
      release: { t0: 0.02, len: 0.8, fn(c) { thorns(c, 0, 5, 0.04, 0, 1); } },
      impact: { on: 'hit', g2: 0.8, len: 0.6, fn(c) { const { V } = c; c.put(V.impact({ w: 0.5, tone: 200, crackF: 1400, crack: 0.8, mid: 1.1, knock: 1.3 }), 0, 0.55, 0); } }
    } });

  G_('yi', '乙 纏龍藤', 'card', { cards: '乙木', text: '鎖定處長出藤蔓 3 秒,每 0.5 秒 5 點,減速 50%',
    idea: '翡翠細龍化藤:藤蔓蜿蜒長出(柔軟的植物生長、沙沙)纏住腳下 → 3 秒裡每 0.5 秒一次勒緊(藤蔓繃緊的短吱嘎 + 葉子)→ 藤花枯去。',
    stages: {
      prep: { t0: 0, len: 0.6, fn(c) { const { V } = c; bronze(c, 0, 64, 0.8); c.put(V.grow(0.5, { f: 300, leaf: 1700 }), 0.02, 0.4, 0); } },
      sustain: { on: 'zone', fn(c) { const { V } = c; c.put(V.rustle(c.dur, { f: 1500, rate: 300 }), 0, 0.12, 0); } },
      impact: { on: 'hit', g2: 0.9, len: 0.5, fn(c) { const { V } = c; c.put(V.creak(0.2, { f: 280 + c.R() * 60 }), 0, 0.35, 0); c.put(V.impact({ w: 0.25, tone: 240, crack: 0, mid: 0.8, click: 0.3 }), 0, 0.25, 0); } },
      tail: { on: 'end', len: 1, fn(c) { const { V } = c; c.put(V.rustle(0.7, { f: 1200, rate: 400, env: [[0, 1], [0.7, 0]] }), 0, 0.25, 0); } }
    } });

  G_('bing', '丙 金烏', 'card', { cards: '丙火', text: '三足金烏化成追蹤火球 24 點,落地再炸一圈 10 點',
    idea: '金烏一聲短促的鳥鳴(明亮、像烏鴉但更亮)→ 化成火鳥俯衝:翅膀拍火 + 火焰呼嘯 → 撞擊:火爆 + 羽焰環往外一圈(柔的火焰「呼」)。',
    stages: {
      prep: { t0: 0, len: 0.5, fn(c) { const { V } = c; bronze(c, 0, 67, 0.7); c.put(V.crowCaw({ f: 900 }), 0, 0.2, 0); } },
      travel: { on: 'shot', cut: true, fn(c) { const { V } = c; c.put(V.fireRoar(c.dur + 0.1, { intensity: 1.1 }), 0, 0.35, 0); c.put(V.wingFlaps(2, 0.09, { size: 0.6 }), 0, 0.25, 0); } },
      impact: { on: 'hit', len: 1.2, fn(c) { const { V } = c; c.put(V.fireBlast(0.6, { subG: 0.3 }), 0, 0.7, 0); c.wide(V.whoosh(0.3, { f0: 300, f1: 1200, peak: 0.1, body: 1 }), 0.03, 0.3, 0.9); } }
    } });

  G_('ding', '丁 燭龍', 'card', { cards: '丁火', text: '燭龍吐 1.5 秒火光束,自動轉向最近的怪',
    idea: '燭龍睜眼:一聲很低很長的龍吟(喉嚨裡的震動)→ 口吐細長火柱 1.5 秒(像噴燈一樣穩定的火焰嘶吼,跟著轉動左右移)→ 燒中的怪:一下一下短的燒灼滋聲 → 閉眼收光。',
    stages: {
      prep: { t0: 0, len: 1, fn(c) { const { V } = c; bronze(c, 0, 59, 0.7); c.put(V.dragonRoar(0.8), 0, 0.25, 0); } },
      sustain: { t0: 0.02, len: 1.8, fn(c) { const { V, D } = c; const n = c.n(1.5); const jet = D.svf(D.pink(c.R, n), c.sr, 'bp', D.wander(c.R, c.sr, n, 4, 500, 1100), 1.2); D.mul(jet, D.env(c.sr, n, [[0, 0], [0.04, 1], [1.4, 0.9], [1.5, 0]])); c.put(jet, 0, 0.4, t => 0.6 * Math.sin(t * 4)); c.put(V.fireRoar(1.5, { intensity: 1.2, env: [[0, 0], [0.04, 1], [1.4, 0.9], [1.5, 0]] }), 0, 0.3, 0); } },
      impact: { on: 'hit', g2: 0.8, max: 10, len: 0.3, fn(c) { const { V } = c; c.put(V.fizz(0.1), 0, 0.2, (c.R() - 0.5) * 0.6); c.put(V.ignite(0.1), 0, 0.15, 0); } }
    } });

  G_('wu', '戊 不周山', 'card', { cards: '戊土', text: '天柱砸落:鎖定處 22 點、40% 暈眩;自己 Armor +3',
    idea: '雲紋天柱懸在頭頂(厚重石柱破雲的低鳴)→ 垂直砸落:很重的石柱落地(石頭 + 土層碎裂)→ 玩家身上的石甲紋扣上(石片的喀)。',
    stages: {
      prep: { t0: 0, len: 0.4, fn(c) { const { V } = c; bronze(c, 0, 55, 0.8); c.put(V.whoosh(0.2, { f0: 700, f1: 250, peak: 0.9, body: 1 }), 0, 0.35, 0); } },
      impact: { on: 'hit', len: 1.4, fn(c) { const { V } = c; c.put(V.stone(170, 0.7), 0, 0.45, 0); c.put(V.impact({ w: 1.1, tone: 180, crackF: 1200, crack: 1.2, debris: 10, debrisF: 1500, mid: 1.4, knock: 1.6, knockF: 320 }), 0, 0.85, 0); } },
      tail: { t0: 0.25, len: 0.6, fn(c) { const { V } = c; c.put(V.stone(600, 0.12), 0, 0.2, -0.2); c.put(V.stone(680, 0.12), 0.05, 0.2, 0.2); } }
    } });

  G_('ji', '己 息壤', 'card', { cards: '己土', text: '腳下神土生長 4 秒:每秒回 2 血,踩進來的怪減速',
    idea: '神土像活的泥土慢慢往外長:濕潤的泥土翻動(柔軟、溫暖的低音)→ 4 秒的生長(很輕的土粒滾動)→ 每次治癒:土裡冒出一聲溫暖的木魚。',
    stages: {
      prep: { t0: 0, len: 1.2, fn(c) { const { V } = c; bronze(c, 0, 57, 0.7); c.put(V.rustle(0.9, { f: 700, rate: 900 }), 0.05, 0.35, 0); c.put(V.splash(0.25), 0.1, 0.15, 0); } },
      sustain: { on: 'zone', fn(c) { const { V } = c; c.wide(V.rustle(c.dur, { f: 600, rate: 300 }), 0, 0.12, 0.6); } },
      release: { on: 'heal', g2: 1, len: 0.8, fn(c) { const { V } = c; c.put(V.wood(500, { t60: 0.2 }), 0, 0.25, 0); c.put(V.glass(mt(69), 0.5), 0.02, 0.1, 0); } }
    } });

  G_('geng', '庚 干將', 'card', { cards: '庚金', text: '三段劍:橫斬、回斬各 8 點,最後突刺 12 點並擊退',
    idea: '干將寬刃出鞘(厚重的銅劍滑出)→ 第一拍橫斬(寬刃厚重的風,左到右)→ 第二拍回斬(右到左)→ 第三拍長尖突刺(短而尖的「咻」往前 + 刺入)。三拍刀風都不一樣。',
    stages: {
      prep: { t0: 0, len: 0.3, fn(c) { const { V } = c; c.put(V.metalScrape(0.15, 900), 0, 0.2, 0); } },
      release: { t0: 0, len: 1, fn(c) { const { V } = c; const H = c.tl.hits.length >= 3 ? c.tl.hits : [0, 0.23, 0.52]; c.put(V.swordSwing(0.16, { size: 1.5 }), H[0], 0.6, t => -0.7 + t * 9); c.put(V.swordSwing(0.16, { size: 1.4 }), H[1], 0.6, t => 0.7 - t * 9); c.put(V.whoosh(0.1, { f0: 900, f1: 3000, q: 2.5, peak: 0.8 }), H[2] - 0.08, 0.45, 0); } },
      impact: { on: 'hit', g2: 1, len: 0.7, fn(c) { const { V } = c; c.put(V.impact({ w: 0.5, tone: 220, crackF: 2400, crack: 1.1, mid: 0.9 }), 0, 0.55, 0); c.put(V.metal(560, 0.35, { ratios: [1, 2.76, 5.4], lp: 4500 }), 0, 0.18, 0); } }
    } });

  G_('xin', '辛 莫邪', 'card', { cards: '辛金', text: '兩把迴旋飛劍去回各 7 點;得 10 護盾',
    idea: '莫邪雙窄劍從環形劍鞘一左一右飛出:兩把劍旋轉的細嗡(一高一低,左右分開)→ 去程、回程各切一下(細亮的劍鳴)→ 兩劍交叉成護盾框(兩劍相碰的清響)。',
    stages: {
      prep: { t0: 0, len: 0.4, fn(c) { const { V } = c; bronze(c, 0, 71, 0.6); c.put(V.metalScrape(0.12, 1400), 0, 0.18, -0.3); c.put(V.metalScrape(0.12, 1500), 0.03, 0.18, 0.3); } },
      travel: { on: 'shot', cut: true, fn(c) { const { V, D } = c; [[-1, 1], [1, 1.12]].forEach(([s, k]) => { const n = c.n(c.dur + 0.1); const sp = D.mul(V.whoosh(c.dur + 0.1, { f0: 700 * k, f1: 1900 * k, q: 3, peak: 0.5 }), D.sine(c.sr, n, t => 0.5 + 0.5 * Math.sin(2 * Math.PI * 14 * k * t))); c.put(sp, 0, 0.3, t => s * Math.sin(Math.PI * Math.min(1, t / c.dur)) * 0.7); }); } },
      impact: { on: 'hit', g2: 0.9, len: 0.6, fn(c) { const { V } = c; c.put(V.impact({ w: 0.35, tone: 260, crackF: 3000, crack: 1.1, mid: 0.6 }), 0, 0.45, 0); c.put(V.metal(1240, 0.3, { ratios: [1, 2.76, 5.4], lp: 5000 }), 0, 0.12, 0); } },
      tail: { on: 'shield', t0: 0.85, len: 1, fn(c) { const { V } = c; c.put(V.metal(990, 0.6, { ratios: [1, 2.76, 5.4], lp: 5000 }), 0, 0.25, -0.2); c.put(V.metal(1110, 0.6, { ratios: [1, 2.76, 5.4], lp: 5000 }), 0.01, 0.25, 0.2); c.wide(V.barrier(0.5, { f: 554 }), 0.02, 0.2, 0.6); } }
    } });

  G_('ren', '壬 北冥', 'card', { cards: '壬水', text: '北冥漩渦把前方的怪吸到一處,再爆開 16 點',
    idea: '前方水面下鯤影盤游:很低、很遠的鯤鳴 + 深水的旋轉(由外往內)0.75 秒 → 漩渦內爆:水一下子炸開(厚重的水爆)→ 水珠四散。',
    stages: {
      prep: { t0: 0, len: 0.4, fn(c) { bronze(c, 0, 52, 0.7); } },
      sustain: { on: 'zone', fn(c) { const { V } = c; c.put(V.wave(c.dur + 0.1, { size: 0.8 }), 0, 0.4, t => Math.sin(t * 10) * 0.6); c.wide(V.whaleCall(c.dur + 0.3, { f: 140 }), 0, 0.12, 0.6); } },
      impact: { on: 'hit', len: 1.2, fn(c) { const { V } = c; c.put(V.splash(1), 0, 0.65, 0); c.put(V.impact({ w: 0.7, tone: 180, crack: 0, mid: 1.3, knock: 1.4 }), 0, 0.5, 0); c.wide(V.bubbles(0.5, 50), 0.05, 0.2, 0.9); } }
    } });

  G_('gui', '癸 甘霖', 'card', { cards: '癸水', text: '鎖定處降下甘霖 4 秒,每 0.5 秒 4 點;自己回 6 血',
    idea: '天上落下細絲甘霖:輕柔的雨聲(稀疏、溫柔)4 秒 → 每 0.5 秒:荷葉上的水滴「滴答」(水紋)→ 一滴甘露回到身上(溫暖的叮)。',
    stages: {
      prep: { t0: 0, len: 0.4, fn(c) { bronze(c, 0, 69, 0.6); } },
      sustain: { on: 'zone', fn(c) { const { V } = c; c.wide(V.hail(c.dur, Math.round(c.dur * 25), { f: 6000 }), 0, 0.06, 0.8); c.wide(V.rustle(c.dur, { f: 800, rate: 900 }), 0, 0.14, 0.8); } },
      impact: { on: 'hit', g2: 0.9, len: 0.4, fn(c) { const { V } = c; c.put(V.splash(0.2), 0, 0.3, (c.R() - 0.5) * 0.6); } },
      release: { on: 'heal', len: 1.2, fn(c) { const { V } = c; c.put(V.glass(mt(76), 0.7), 0, 0.15, 0); c.put(V.splash(0.15), 0, 0.15, 0); } }
    } });

  /* ── 十二地支 ── */
  G_('rat', '子 靈鼠', 'card', { cards: '子水', text: '放出 3 隻追蹤靈鼠各 8 點,咬中 25% 叼回金幣',
    idea: '符紙變成三隻靈鼠(紙張翻摺 + 三聲吱吱,左中右)→ 小腳快速奔跑(細碎的爪子聲)→ 咬中:小小的啃咬「喀」。',
    stages: {
      prep: { t0: 0, len: 0.5, fn(c) { const { V } = c; bronze(c, 0, 76, 0.5); c.put(V.card({ f: 1600 }), 0, 0.2, 0); [-0.6, 0, 0.6].forEach((p, i) => c.put(V.screech(0.08, { f: 2200 + i * 200, rough: 0.1 }), 0.05 + i * 0.03, 0.05, p)); } },
      travel: { on: 'shot', cut: true, fn(c) { const { V } = c; c.put(V.rustle(c.dur + 0.05, { f: 2000, rate: 2500 }), 0, 0.25, 0); } },
      impact: { on: 'hit', len: 0.5, fn(c) { const { V } = c; c.put(V.impact({ w: 0.25, tone: 300, crackF: 2800, crack: 1, mid: 0.5 }), 0, 0.4, 0); c.put(V.wood(1300, { t60: 0.04 }), 0, 0.2, 0); } }
    } });

  G_('ox', '丑 鐵牛', 'card', { cards: '丑土', text: '鐵牛衝鋒 5 格,撞到的怪 24 點並撞飛',
    idea: '鐵牛低頭(很重的鼻息 + 鐵角碰撞的金屬聲)→ 奔踏衝鋒:沉重的四蹄(鐵蹄)+ 土浪 → 撞上:鐵與肉的厚重撞擊 + 被撞飛的風聲。',
    stages: {
      prep: { t0: 0, len: 0.4, fn(c) { const { V } = c; bronze(c, 0, 50, 0.6); c.put(V.growl(0.3, { f: 75, size: 1.6, env: [[0, 0], [0.05, 1], [0.3, 0]] }), 0, 0.3, 0); c.put(V.metal(300, 0.3, { ratios: [1, 1.59, 2.14], lp: 3500 }), 0.05, 0.2, 0); } },
      release: { on: 'dash', len: 0.6, fn(c) { const { V } = c; [0, 0.06, 0.12, 0.18, 0.24].forEach((t, i) => { c.put(V.hoof({ f: 130, dirt: 1100 }), t, 0.4, i % 2 ? 0.2 : -0.2); c.put(V.metal(420, 0.06, { ratios: [1, 2.4] }), t, 0.08, 0); }); c.wide(V.rumble(0.35, { lo: 80, hi: 260 }), 0, 0.35, 0.5); } },
      impact: { on: 'hit', g2: 0.8, len: 0.8, fn(c) { const { V } = c; c.put(V.impact({ w: 0.9, tone: 180, crackF: 1500, crack: 0.8, mid: 1.4, knock: 1.6 }), 0, 0.8, 0); c.put(V.metal(260, 0.3, { ratios: [1, 1.59, 2.14], lp: 3000 }), 0, 0.2, 0); c.put(V.whoosh(0.2, { f0: 400, f1: 1500, peak: 0.3 }), 0.02, 0.25, 0); } }
    } });

  G_('tiger', '寅 嘯虎', 'card', { cards: '寅木', text: '虎嘯:前方扇形 20 點,怪物攻擊力 -25%',
    idea: '虎面張口:一聲有力的虎嘯(低沉、粗啞、帶喉音)→ 三層嘯波往前推(三記越來越寬的空氣推擊)→ 打中:悶擊 + 弱攻圖記。',
    stages: {
      prep: { t0: 0, len: 0.3, fn(c) { bronze(c, 0, 57, 0.6); } },
      release: { t0: 0, len: 1.4, fn(c) { const { V } = c; c.put(V.roar(0.9, { f: 130, size: 1.4 }), 0, 0.6, 0); [0, 0.08, 0.16].forEach((t, i) => c.wide(V.whoosh(0.25, { f0: 250, f1: 1100, peak: 0.2, body: 1 }), t, 0.3, 0.5 + i * 0.2)); } },
      impact: { on: 'hit', len: 0.7, fn(c) { const { V } = c; c.put(V.impact({ w: 0.6, tone: 190, crack: 0.4, mid: 1.2, knock: 1.4 }), 0.02, 0.5, 0); } }
    } });

  G_('rabbit', '卯 月兔', 'card', { cards: '卯木', text: '自動跳開 3.5 格,原地留下月兔替身 2.5 秒',
    idea: '月兔一蹬:輕盈的後腿一踢 + 弧形月影(柔和的往上滑音)→ 落地(輕)→ 原地的替身坐下(小小的木魚一聲)→ 2.5 秒連擊倒數凍住(輕的鐘錶停住)→ 替身散開。',
    stages: {
      prep: { t0: 0, len: 0.4, fn(c) { const { V } = c; bronze(c, 0, 79, 0.5); c.put(V.hoof({ f: 220, dirt: 2400 }), 0, 0.25, 0); } },
      release: { on: 'dash', len: 0.8, fn(c) { const { V } = c; c.wide(V.whoosh(0.3, { f0: 500, f1: 2000, peak: 0.5 }), 0, 0.4, 0.6); c.put(V.harpGliss([67, 72, 76, 79], 0.15), 0.02, 0.2, 0); c.put(V.hoof({ f: 240, dirt: 2600 }), 0.3, 0.18, 0.4); } },
      sustain: { t0: 0.1, len: 2.8, fn(c) { const { V } = c; c.put(V.wood(700, { t60: 0.1 }), 0, 0.25, -0.3); c.put(V.tick(1500), 0.1, 0.2, 0); c.put(V.sparkle(2.3, 3, { lo: 5000, hi: 8000 }), 0.2, 0.05, 0); } },
      tail: { t0: 2.6, len: 0.8, fn(c) { const { V } = c; c.put(V.harpGliss([79, 74, 69], 0.15), 0, 0.15, -0.3); } }
    } });

  G_('dragon', '辰 蒼龍', 'card', { cards: '辰土', text: '巨大穿透雷龍 24 點;連擊 10 以上變兩條龍',
    idea: '蒼龍穿陣:一聲龍吟(青龍,比燭龍高、亮)+ 雷電纏身 → 龍身沿彈道蜿蜒飛過(長長的電與風,從近到遠)→ 每碰到一隻怪:雷擊的「啪」。',
    stages: {
      prep: { t0: 0, len: 1, fn(c) { const { V } = c; bronze(c, 0, 62, 0.6); c.put(V.dragonRoar(0.7), 0, 0.25, 0); } },
      travel: { on: 'shot', cut: true, fn(c) { const { V } = c; c.put(V.zap(c.dur + 0.1, { f: 1500, hum: 70 }), 0, 0.3, t => -0.3 + 0.6 * Math.sin(t * 6)); c.put(V.whoosh(c.dur + 0.2, { f0: 300, f1: 1200, peak: 0.3, body: 1 }), 0, 0.35, 0); } },
      impact: { on: 'hit', g2: 0.9, len: 0.8, fn(c) { const { V } = c; c.put(V.thunder(0.5, { size: 0.5, roll: 0.3 }), 0, 0.45, (c.R() - 0.5) * 0.6); c.put(V.impact({ w: 0.5, tone: 210, crackF: 2600, mid: 0.8 }), 0, 0.35, 0); } }
    } });

  G_('snake', '巳 騰蛇', 'card', { cards: '巳火', text: '追蹤騰蛇 10 點,再疊 3 層中毒',
    idea: '騰蛇吐信:一聲長長的蛇嘶(氣聲,不刺)→ 墨綠的長蛇沿追蹤路線蜿蜒(滑行的沙沙 + 嘶)→ 咬中:尖牙刺入 + 三層毒印(三聲由低到高的冒泡)。',
    stages: {
      prep: { t0: 0, len: 0.6, fn(c) { const { V, D } = c; bronze(c, 0, 61, 0.5); const n = c.n(0.4); const h = D.svf(D.pink(c.R, n), c.sr, 'bp', 2200, 2); D.mul(h, D.env(c.sr, n, [[0, 0], [0.05, 1], [0.4, 0]])); c.put(h, 0, 0.18, 0); } },
      travel: { on: 'shot', cut: true, fn(c) { const { V } = c; c.put(V.rustle(c.dur + 0.1, { f: 1000, rate: 600 }), 0, 0.3, t => 0.4 * Math.sin(t * 20)); } },
      impact: { on: 'hit', len: 1, fn(c) { const { V } = c; c.put(V.impact({ w: 0.3, tone: 260, crackF: 2600, crack: 1.1, mid: 0.6 }), 0, 0.45, 0); [0.05, 0.13, 0.21].forEach((t, i) => c.put(V.bubbles(0.12, 50), t, 0.15 + i * 0.05, 0)); } }
    } });

  G_('horse', '午 天馬', 'card', { cards: '午火', text: '天馬衝 4.5 格沿路 16 點,身後火路燒 2 秒;打倒怪就連衝',
    idea: '天馬展翼長嘶(明亮、遠遠的)→ 疾馳:輕快的四蹄 + 翅膀拍動 + 蹄下落火(每一蹄一小團火)→ 衝過:打中的悶擊 → 身後火路 2 秒(低火 + 劈啪)。',
    stages: {
      prep: { t0: 0, len: 0.6, fn(c) { const { V } = c; bronze(c, 0, 67, 0.5); c.put(V.screech(0.35, { f: 1000, rough: 0.15 }), 0, 0.12, 0); c.put(V.wingFlaps(2, 0.1, { size: 0.7 }), 0.05, 0.25, 0); } },
      release: { on: 'dash', len: 0.8, fn(c) { const { V } = c; [0, 0.05, 0.1, 0.15, 0.2].forEach((t, i) => { c.put(V.hoof({ f: 140, dirt: 1600 }), t, 0.35, -0.5 + i * 0.25); c.put(V.ignite(0.1), t + 0.01, 0.15, -0.5 + i * 0.25); }); c.wide(V.whoosh(0.3, { f0: 400, f1: 1800, peak: 0.5 }), 0, 0.35, 0.6); } },
      impact: { on: 'hit', until: 0.4, g2: 0.8, len: 0.7, fn(c) { const { V } = c; c.put(V.impact({ w: 0.6, tone: 200, crackF: 1800, crack: 0.8, mid: 1.2, knock: 1.4 }), 0, 0.6, 0); } },
      sustain: { on: 'zone', max: 1, fn(c) { const { V } = c; c.wide(V.fireRoar(c.dur, { intensity: 0.5 }), 0, 0.18, 0.8); c.wide(V.crackle(c.dur, 30, { f: 1500 }), 0, 0.2, 0.9); } }
    } });

  G_('goat', '未 祥羊', 'card', { cards: '未土', text: '祥羊祈福:回 10 血、得 6 護盾',
    idea: '祥羊雙角結成金色玉環:溫柔的一聲羊鳴(很遠、很溫和)+ 玉石相碰的清響 → 羊雲柔光包住全身(柔軟的空氣聲)→ 治癒(溫暖的鐘片)與護盾(玉白的玻璃)分開兩聲。',
    stages: {
      prep: { t0: 0, len: 0.8, fn(c) { const { V } = c; bronze(c, 0, 64, 0.5); c.put(V.screech(0.3, { f: 600, rough: 0.35 }), 0, 0.06, 0); c.put(V.glass(mt(72), 0.6), 0.1, 0.18, -0.2); c.put(V.glass(mt(79), 0.6), 0.14, 0.15, 0.2); c.wide(V.wind(0.6, { lo: 300, hi: 900 }), 0.1, 0.15, 0.8); } },
      release: { on: 'heal', len: 1.6, fn(c) { const { V } = c; c.wide(V.healChime({ root: 67, seq: [0, 4, 7, 12] }), 0.1, 0.32, 0.5); } },
      sustain: { on: 'shield', len: 1.2, fn(c) { const { V } = c; c.wide(V.barrier(0.6, { f: 587 }), 0.2, 0.22, 0.6); } }
    } });

  G_('monkey', '申 靈猴', 'card', { cards: '申金', text: '拔毛變出分身 3 秒,分身丟出 3 顆仙桃各 8 點',
    idea: '靈猴拔毛一吹(「噗」+ 一聲調皮的猴叫)→ 分身「啵」地出現 → 三顆仙桃依序拋出:每顆一個輕巧的拋物線呼嘯 + 落下砸中(軟的「啪」)→ 分身消失成一撮金毛(細的沙沙)。',
    stages: {
      prep: { t0: 0, len: 0.5, fn(c) { const { V } = c; bronze(c, 0, 72, 0.5); c.put(V.whoosh(0.12, { f0: 600, f1: 1400, peak: 0.3 }), 0, 0.3, 0); c.put(V.screech(0.18, { f: 1400, rough: 0.3 }), 0.05, 0.07, 0); c.put(V.impact({ w: 0.2, tone: 320, crack: 0, mid: 0.5, click: 0.3 }), 0.12, 0.25, 0); } },
      travel: { on: 'shot', cut: false, max: 3, g2: 1, fn(c) { const { V } = c; c.put(V.whoosh(0.2, { f0: 700, f1: 1600, q: 2, peak: 0.6 }), 0, 0.2, 0); } },
      impact: { on: 'hit', g2: 1, len: 0.5, fn(c) { const { V } = c; c.put(V.impact({ w: 0.3, tone: 260, crack: 0, mid: 0.9 }), 0, 0.45, 0); c.put(V.splash(0.15), 0, 0.15, 0); } },
      tail: { t0: 3, len: 0.8, fn(c) { const { V } = c; c.put(V.rustle(0.4, { f: 2000, rate: 600, env: [[0, 1], [0.4, 0]] }), 0, 0.2, 0); } }
    } });

  G_('rooster', '酉 金雞', 'card', { cards: '酉金', text: '金雞報曉:身邊 3 格 10 點,全部暈眩 0.8 秒',
    idea: '金雞在日輪邊昂首:一聲嘹亮的雞啼(明亮、有力)+ 日輪的金色一閃 → 周圍三格短促擴開的聲紋(一圈金屬共鳴往外)→ 暈眩的星記(輕的小鐘)。',
    stages: {
      prep: { t0: 0, len: 0.4, fn(c) { bronze(c, 0, 74, 0.5); } },
      release: { t0: 0, len: 1.4, fn(c) { const { V } = c; c.put(V.birdCry(0.6, { f: 1100 }), 0, 0.3, 0); c.wide(V.gong(330, 0.8, { lp: 3500 }), 0.02, 0.2, 0.8); } },
      impact: { on: 'hit', len: 0.8, fn(c) { const { V } = c; c.put(V.impact({ w: 0.5, tone: 230, crack: 0.4, mid: 1 }), 0.02, 0.45, 0); c.wide(V.sparkle(0.6, 12, { lo: 5000, hi: 8500 }), 0.1, 0.07, 0.8); } }
    } });

  G_('dog', '戌 天狗', 'card', { cards: '戌土', text: '天狗追咬 20 點並易傷;咬痕在下次挨打時炸開',
    idea: '獵犬飛撲:一聲短而兇的吠(帶低吼)+ 撲出去的風 → 咬中:利牙咬下的實心擊 → 咬痕灼金倒數(低的心跳般三下)→ 下次挨打或到期:咬痕炸開(火金色的爆)。',
    stages: {
      prep: { t0: 0, len: 0.5, fn(c) { const { V } = c; bronze(c, 0, 55, 0.5); c.put(V.growl(0.3, { f: 150, size: 1, env: [[0, 0], [0.03, 1], [0.3, 0]] }), 0, 0.3, 0); c.put(V.whoosh(0.15, { f0: 500, f1: 1600, peak: 0.6 }), 0.02, 0.3, 0); } },
      impact: { on: 'hit', max: 1, len: 0.7, fn(c) { const { V } = c; c.put(V.impact({ w: 0.5, tone: 220, crackF: 2400, crack: 1.1, mid: 1 }), 0, 0.55, 0); } },
      sustain: { t0: 0.3, len: 3, fn(c) { const { V } = c; [0, 0.9, 1.7, 2.4].forEach((t, i) => c.put(V.drum(95 + i * 4, { size: 0.5, t60: 0.2 }), t, 0.1 + i * 0.03, 0)); } },
      tail: { on: 'hit', from: 1, max: 1, len: 1.2, fn(c) { const { V } = c; c.put(V.fireBlast(0.6, { subG: 0.3 }), 0, 0.65, 0); c.put(V.metal(440, 0.4, { ratios: [1, 2.4, 3.9], lp: 3500 }), 0.01, 0.15, 0); } }
    } });

  G_('pig', '亥 福豬', 'card', { cards: '亥水', text: '福豬護體:得 18 護盾,Armor +2 4 秒',
    idea: '憨厚的福豬玉雕:一聲滿足的豬哼(低、圓、可愛)→ 祥雲與銅錢形盾瓣一片片扣上(一串銅錢叮噹,由下往上)→ 4 秒石甲紋(低低的玉石共鳴)。',
    stages: {
      prep: { t0: 0, len: 0.5, fn(c) { const { V } = c; bronze(c, 0, 52, 0.6); c.put(V.growl(0.25, { f: 160, size: 0.8, env: [[0, 0], [0.04, 1], [0.25, 0]] }), 0, 0.2, 0); } },
      release: { on: 'shield', len: 1.4, fn(c) { const { V } = c; for (let i = 0; i < 6; i++) c.put(V.coins(0.08, 1, { f: 1300 + i * 120, lp: 5000 }), i * 0.05, 0.2, -0.5 + i * 0.2); c.wide(V.barrier(0.8, { f: 392 }), 0.1, 0.3, 0.6); } },
      sustain: { t0: 0.6, len: 3.8, fn(c) { const { V } = c; c.wide(V.runeHum(98, 3.4, { env: [[0, 0], [0.4, 0.6], [3, 0.4], [3.4, 0]] }), 0, 0.06, 0.6); } }
    } });

  /* ── 組合技 ── */
  G_('gzHeEarth', '甲己合・化土 · 天柱崩', 'combo', { cards: '甲+己', text: '鎖定處山崩 3 格,30 點並暈眩 1 秒',
    idea: '甲己雙字熔合(兩聲編鐘合成一聲)→ 多層岩塊朝鎖定處傾塌:一長串由上往下的岩石崩落(越來越重)→ 塌下的那一刻:厚重的山崩 + 塵土。',
    stages: {
      prep: { t0: 0, len: 0.5, fn(c) { bronze(c, 0, 62, 0.6); bronze(c, 0.03, 57, 0.6); } },
      impact: { on: 'hit', len: 1.8, fn(c) { const { V } = c; for (let i = 0; i < c.N(10); i++) c.put(V.stone(180 + c.R() * 220, 0.35), -0.12 + i * 0.03, 0.3, (c.R() - 0.5) * 0.8); c.put(V.impact({ w: 1.3, tone: 180, crackF: 1200, crack: 1.3, debris: 14, debrisF: 1500, mid: 1.4, knock: 1.6, subG: 0.5 }), 0, 0.9, 0); c.wide(V.rustle(0.8, { f: 900, rate: 1200, env: [[0, 1], [0.8, 0]] }), 0.05, 0.3, 0.8); } }
    } });

  G_('gzHeMetal', '乙庚合・化金 · 萬劍歸宗', 'combo', { cards: '乙+庚', text: '8 把飛劍向八方射出,各 16 點穿透,撞牆彈回 2 次',
    idea: '兩柄主劍交擊(清亮的金屬「鏘」)開出八把飛劍 → 八方齊射:八道劍風同時往四面八方(左右散開)→ 撞牆折返:劍尖火星「叮」+ 回頭的劍風 → 穿過怪:劍刃切入。',
    stages: {
      prep: { t0: 0, len: 0.6, fn(c) { const { V } = c; bronze(c, 0, 67, 0.6); c.put(V.metal(660, 0.6, { ratios: [1, 2.76, 5.4], lp: 5000 }), 0, 0.35, -0.2); c.put(V.metal(740, 0.6, { ratios: [1, 2.76, 5.4], lp: 5000 }), 0.01, 0.35, 0.2); } },
      travel: { on: 'shot', cut: true, fn(c) { const { V } = c; for (let i = 0; i < 8; i++) c.put(V.whoosh(Math.min(0.5, c.dur), { f0: 700 + i * 60, f1: 2000 + i * 80, q: 3, peak: 0.3 }), i * 0.006, 0.12, Math.sin(i / 8 * Math.PI * 2) * 0.9); } },
      impact: { on: 'hit', g2: 0.8, len: 0.6, fn(c) { const { V } = c; c.put(V.impact({ w: 0.4, tone: 240, crackF: 2800, crack: 1.1, mid: 0.7 }), 0, 0.5, (c.R() - 0.5) * 0.8); c.put(V.metal(900 + c.R() * 300, 0.25, { ratios: [1, 2.76, 5.4], lp: 5000 }), 0, 0.12, 0); } },
      tail: { t0: 0.5, len: 1.4, fn(c) { const { V } = c; for (let i = 0; i < 6; i++) c.put(V.metal(1500 + c.R() * 500, 0.12, { ratios: [1, 2.4], lp: 6000 }), i * 0.15 + c.R() * 0.08, 0.08, (c.R() - 0.5) * 1.6); } }
    } });

  G_('gzHeWater', '丙辛合・化水 · 滄海橫流', 'combo', { cards: '丙+辛', text: '前方大扇形巨浪 28 點,推開並弄濕',
    idea: '金火與銀劍交融(火的「呼」被水的「嘩」接住)→ 滄海巨浪:一層一層浪脊沿扇面推出(三道越來越大的浪)→ 拍中:厚重的水擊、水珠四濺。',
    stages: {
      prep: { t0: 0, len: 0.5, fn(c) { const { V } = c; bronze(c, 0, 59, 0.6); c.put(V.ignite(0.2), 0, 0.25, -0.3); c.put(V.splash(0.3), 0.08, 0.3, 0.3); } },
      release: { t0: 0, len: 1.4, fn(c) { const { V } = c; [0, 0.1, 0.2].forEach((t, i) => c.wide(V.wave(0.8, { size: 0.8 + i * 0.3 }), t, 0.35 + i * 0.1, 0.9)); } },
      impact: { on: 'hit', len: 1, fn(c) { const { V } = c; c.put(V.splash(0.9), 0.05, 0.55, 0); c.put(V.impact({ w: 0.8, tone: 180, crack: 0, mid: 1.3, knock: 1.4 }), 0.05, 0.5, 0); } }
    } });

  G_('gzHeWood', '丁壬合・化木 · 萬木森羅', 'combo', { cards: '丁+壬', text: '左排、右排木刺各 16 點,最後正中一排最長 30 點',
    idea: '燭火與北冥水化成木根(火與水的聲音一起沉進土裡)→ 第一拍左排木刺(偏左)→ 第二拍右排(偏右)→ 第三拍正中一排最長最高(最響、最低的木頭爆裂)。',
    stages: {
      prep: { t0: 0, len: 0.5, fn(c) { const { V } = c; bronze(c, 0, 64, 0.6); c.put(V.creak(0.3, { f: 120 }), 0.02, 0.3, 0); } },
      release: { t0: 0, len: 1.2, fn(c) { const H = c.tl.hits; const t1 = H[0] != null ? H[0] - 0.05 : 0.1, t2 = H[1] != null ? H[1] - 0.05 : 0.3, t3 = H[3] != null ? H[3] - 0.05 : 0.47; thorns(c, t1, 4, 0.03, -0.6, 0.9); thorns(c, t2, 4, 0.03, 0.6, 0.9); thorns(c, t3, 5, 0.03, 0, 1.2); } },
      impact: { on: 'hit', g2: 0.8, len: 0.7, fn(c) { const { V } = c; c.put(V.impact({ w: 0.6, tone: 190, crackF: 1400, crack: 0.9, mid: 1.2, knock: 1.4 }), 0, 0.55, 0); } }
    } });

  G_('gzHeFire', '戊癸合・化火 · 天火流星', 'combo', { cards: '戊+癸', text: '鎖定處隕石 40 點,留下火海 3 秒',
    idea: '不周山碎石吸收甘霖反應:石頭裡的水蒸氣嘶 → 化成燃殼流星從天而降(厚重的火焰呼嘯,高到低)→ 0.37 秒砸到:火石爆炸 → 散開同範圍的火紋 3 秒(每半秒一陣火)。',
    stages: {
      prep: { t0: 0, len: 0.4, fn(c) { const { V } = c; bronze(c, 0, 55, 0.6); c.put(V.fizz(0.3), 0, 0.2, 0); } },
      travel: { t0: 0.02, len: 0.5, fn(c) { const { V } = c; const t1 = c.tl.hits[0] != null ? c.tl.hits[0] : 0.37; c.put(V.whoosh(t1 - 0.02, { f0: 1800, f1: 400, peak: 0.9, body: 1 }), 0, 0.4, 0); c.put(V.fireRoar(t1 - 0.02, { intensity: 1.2, env: [[0, 0], [t1 - 0.05, 1], [t1 - 0.02, 0.5]] }), 0, 0.3, 0); } },
      impact: { on: 'hit', max: 1, len: 1.4, fn(c) { const { V } = c; c.put(V.fireBlast(1, { subG: 0.35 }), 0, 0.8, 0); c.put(V.stone(240, 0.4), 0, 0.35, 0); } },
      sustain: { on: 'zone', fn(c) { const { V } = c; c.wide(V.fireRoar(c.dur, { intensity: 0.6 }), 0, 0.2, 0.9); c.wide(V.crackle(c.dur, 30, { f: 1500 }), 0, 0.2, 1); } },
      tail: { on: 'tick', g2: 1, len: 0.5, fn(c) { const { V } = c; c.wide(V.ignite(0.2), 0, 0.22, 0.6); } }
    } });

  G_('gzRatOx', '子丑合 · 鼠牛奔金', 'combo', { cards: '子+丑', text: '鐵牛載著靈鼠衝鋒 6 格 30 點,撞到的怪各掉 1 枚金幣',
    idea: '鐵牛背上的靈鼠吱一聲 + 鐵牛低吼 → 衝鋒:沉重的鐵蹄奔踏(6 格)→ 撞上:厚重的撞擊 + 一枚金幣「叮」彈出(每撞一隻一枚)。',
    stages: {
      prep: { t0: 0, len: 0.4, fn(c) { const { V } = c; bronze(c, 0, 52, 0.5); c.put(V.screech(0.08, { f: 2300, rough: 0.1 }), 0, 0.06, 0.3); c.put(V.growl(0.3, { f: 75, size: 1.6 }), 0.03, 0.3, 0); } },
      release: { on: 'dash', len: 0.7, fn(c) { const { V } = c; [0, 0.05, 0.1, 0.15, 0.2, 0.25].forEach((t, i) => c.put(V.hoof({ f: 125, dirt: 1100 }), t, 0.38, i % 2 ? 0.2 : -0.2)); c.wide(V.rumble(0.4, { lo: 80, hi: 260 }), 0, 0.35, 0.5); } },
      impact: { on: 'hit', g2: 0.85, len: 0.9, fn(c) { const { V } = c; c.put(V.impact({ w: 0.9, tone: 180, crackF: 1500, crack: 0.8, mid: 1.4, knock: 1.6 }), 0, 0.75, 0); c.put(V.metal(1320, 0.4, { ratios: [1, 1.48, 2.11, 2.73], lp: 5000 }), 0.05, 0.2, (c.R() - 0.5) * 0.6); } }
    } });

  G_('gzTigerPig', '寅亥合 · 虎嘯山林', 'combo', { cards: '寅+亥', text: '得 25 護盾;5 格內的怪 15 點,攻擊力 -30%',
    idea: '福豬玉盾先護身(銅錢盾瓣叮噹 + 玉的共鳴)→ 虎首從盾後張口:一聲有力的虎嘯 + 五格嘯波往外推(一圈厚的空氣)→ 打中:悶擊。',
    stages: {
      prep: { t0: 0, len: 0.6, fn(c) { const { V } = c; bronze(c, 0, 52, 0.5); for (let i = 0; i < 4; i++) c.put(V.coins(0.08, 1, { f: 1300 + i * 140, lp: 5000 }), i * 0.04, 0.18, -0.3 + i * 0.2); } },
      release: { on: 'shield', len: 1.2, fn(c) { const { V } = c; c.wide(V.barrier(0.6, { f: 392 }), 0, 0.25, 0.6); } },
      impact: { t0: 0, len: 1.6, fn(c) { const { V } = c; c.put(V.roar(0.9, { f: 125, size: 1.4 }), 0, 0.55, 0); c.wide(V.whoosh(0.35, { f0: 250, f1: 1100, peak: 0.15, body: 1 }), 0.02, 0.4, 1); c.put(V.impact({ w: 0.6, tone: 190, crack: 0.3, mid: 1.2, knock: 1.4 }), 0.04, 0.4, 0); } }
    } });

  G_('gzRabbitDog', '卯戌合 · 天狗逐月', 'combo', { cards: '卯+戌', text: '留下月兔替身 3 秒,4 隻火焰天狗追咬各 14 點',
    idea: '月兔留在原處(輕的木魚 + 柔的月光滑音)→ 四隻赤焰天狗從月環飛出:四聲短吠 + 火焰呼嘯(一隻接一隻、左右錯開)→ 各自咬中:火焰咬擊。',
    stages: {
      prep: { t0: 0, len: 0.5, fn(c) { const { V } = c; bronze(c, 0, 76, 0.5); c.put(V.wood(700, { t60: 0.1 }), 0, 0.22, 0); c.put(V.harpGliss([72, 76, 79], 0.12), 0.02, 0.15, 0); } },
      travel: { on: 'shot', cut: true, max: 4, g2: 1, fn(c) { const { V } = c; c.put(V.growl(0.12, { f: 170, size: 0.9 }), 0, 0.2, 0); c.put(V.fireRoar(c.dur + 0.05, { intensity: 1 }), 0, 0.25, (c.R() - 0.5) * 0.8); } },
      impact: { on: 'hit', g2: 1, len: 0.7, fn(c) { const { V } = c; c.put(V.impact({ w: 0.45, tone: 220, crackF: 2200, crack: 1, mid: 1 }), 0, 0.5, (c.R() - 0.5) * 0.6); c.put(V.ignite(0.15), 0, 0.2, 0); } }
    } });

  G_('gzDragonRooster', '辰酉合 · 龍吟鳳鳴', 'combo', { cards: '辰+酉', text: '金色雷電連鎖 5 個目標,各 20 點',
    idea: '龍吟與鳳鳴同時響起(一低一高的兩聲神獸)→ 在第一個目標匯合:一記金色雷擊 → 雷電分五段逐次折向下一隻(每段一聲「滋—啪」,一次比一次高)。',
    stages: {
      prep: { t0: 0, len: 1, fn(c) { const { V } = c; bronze(c, 0, 62, 0.5); c.put(V.dragonRoar(0.7), 0, 0.2, -0.3); c.put(V.birdCry(0.5, { f: 1300 }), 0.05, 0.15, 0.3); } },
      impact: { on: 'hit', g2: 1, len: 0.8, fn(c) { const { V } = c; c.put(V.zap(0.1, { f: 2000 + c.R() * 600, sparks: 80 }), 0, 0.35, (c.R() - 0.5) * 0.9); c.put(V.thunder(0.4, { size: 0.4, roll: 0.2 }), 0.01, 0.4, 0); } }
    } });

  G_('gzSnakeMonkey', '巳申合 · 毒瘴幻身', 'combo', { cards: '巳+申', text: '分身 3 秒 + 鎖定處毒瘴 4 秒,每 0.5 秒 5 點',
    idea: '靈猴幻身先出現(一吹 + 調皮的猴叫 + 「啵」)→ 騰蛇的尾巴化成低低的毒霧(長長的蛇嘶 + 濕重的霧)4 秒 → 每次毒傷:蛇紋一閃(短的嘶 + 冒泡)。',
    stages: {
      prep: { t0: 0, len: 0.6, fn(c) { const { V } = c; bronze(c, 0, 61, 0.5); c.put(V.screech(0.18, { f: 1400, rough: 0.3 }), 0, 0.06, -0.3); c.put(V.impact({ w: 0.2, tone: 320, crack: 0, mid: 0.5, click: 0.3 }), 0.08, 0.25, -0.3); } },
      sustain: { on: 'zone', fn(c) { const { V } = c; c.wide(V.wind(c.dur, { lo: 250, hi: 900 }), 0, 0.18, 0.8); c.wide(V.bubbles(c.dur, 8), 0, 0.15, 0.7); } },
      impact: { on: 'hit', g2: 0.9, len: 0.4, fn(c) { const { V } = c; c.put(V.fizz(0.15), 0, 0.2, (c.R() - 0.5) * 0.6); c.put(V.bubbles(0.15, 40), 0.02, 0.2, 0); } }
    } });

  G_('gzHorseGoat', '午未合 · 日月交輝', 'combo', { cards: '午+未', text: '回 15 血;身邊 3 格 24 點聖光',
    idea: '日盤中奔馬(一聲明亮的馬嘶)與月盤中祥羊(溫和的羊鳴)相擁 → 聖光短震三格:明亮的和弦 + 一記聖光衝擊 → 治癒:祥雲回流(溫暖鐘片)。',
    stages: {
      prep: { t0: 0, len: 0.6, fn(c) { const { V } = c; bronze(c, 0, 67, 0.5); c.put(V.screech(0.3, { f: 1000, rough: 0.15 }), 0, 0.1, -0.3); c.put(V.screech(0.3, { f: 600, rough: 0.35 }), 0.1, 0.06, 0.3); } },
      impact: { on: 'hit', len: 1.4, fn(c) { const { V } = c; c.wide(V.choir([62, 66, 69, 74], 1, { vowel: 'ah', voices: 2, env: [[0, 0], [0.04, 1], [1, 0]], lp: 3600 }), 0, 0.3, 1); c.put(V.impact({ w: 0.8, tone: 210, crackF: 1800, mid: 1.1, knock: 1.3 }), 0, 0.55, 0); c.wide(V.shockwave(0.5, { f: 70 }), 0, 0.15, 0.8); } },
      release: { on: 'heal', len: 1.6, fn(c) { const { V } = c; c.wide(V.healChime({ root: 69, seq: [0, 4, 7, 12] }), 0.15, 0.3, 0.6); } }
    } });

  /* ── 大招 ── */
  G_('gzSanWater', '申子辰・三合水局 · 北冥大潮', 'ult', { cards: '申+子+辰', text: '全場每秒 15 點水傷 5 秒,潮濕並減速',
    idea: '三聲編鐘合成水局 → 鯤與水龍游過場邊:深海裡很低的鯤鳴 + 水龍的長吟 → 北冥海潮漫上全場(低的潮聲 5 秒,一波一波)→ 每秒:怪身上濺起水擊。',
    stages: {
      prep: { t0: 0, len: 1.6, fn(c) { const { V } = c; bronze(c, 0, 52, 0.45); bronze(c, 0.12, 57, 0.45); bronze(c, 0.24, 62, 0.45); c.wide(V.whaleCall(1.4, { f: 120 }), 0.2, 0.08, 1); c.wide(V.wave(1.4, { size: 0.9 }), 0.1, 0.35, 1); c.wide(V.dragonRoar(0.8), 0.5, 0.15, 0.6); } },
      sustain: { on: 'zone', fn(c) { const { V } = c; c.wide(V.wave(c.dur, { size: 1.1 }), 0, 0.35, 1); c.wide(V.rumble(c.dur, { lo: 60, hi: 200 }), 0, 0.15, 1); } },
      impact: { on: 'hit', g2: 0.9, len: 0.9, fn(c) { const { V } = c; c.wide(V.splash(0.8), 0, 0.5, 0.8); c.put(V.impact({ w: 0.6, tone: 190, crack: 0, mid: 1.2, knock: 1.3 }), 0, 0.4, 0); } },
      tail: { on: 'end', len: 1.8, fn(c) { const { V } = c; c.wide(V.wave(1.4, { size: 0.6 }), 0, 0.2, 1); } }
    } });

  G_('gzSanWood', '亥卯未・三合木局 · 建木森羅', 'ult', { cards: '亥+卯+未', text: '全場 5 秒:每秒木刺穿出 15 點,30% 定身;自己每秒回 2 血',
    idea: '三聲編鐘合成木局 → 遠景的建木展開樹冠(巨大的木頭生長吱嘎 + 萬葉沙沙,越來越寬)→ 5 秒裡每秒:每隻怪腳下木刺穿出(一片木刺爆裂聲)→ 每秒回血:金綠種子回到身上(輕的木魚 + 鐘片)。',
    stages: {
      prep: { t0: 0, len: 1.4, fn(c) { const { V } = c; bronze(c, 0, 55, 0.7); bronze(c, 0.12, 60, 0.7); bronze(c, 0.24, 64, 0.7); c.wide(V.grow(1.1, { f: 100, leaf: 1600 }), 0.1, 0.45, 1); } },
      sustain: { on: 'zone', fn(c) { const { V } = c; c.wide(V.rustle(c.dur, { f: 1500, rate: 500 }), 0, 0.15, 1); c.wide(V.creak(c.dur, { f: 90 }), 0, 0.08, 0.8); } },
      impact: { on: 'hit', g2: 0.9, len: 1, fn(c) { const { V } = c; for (let i = 0; i < 4; i++) { const p = (c.R() - 0.5) * 1.6; c.put(V.wood(240 + i * 30, { t60: 0.15 }), i * 0.03, 0.35, p); c.put(V.crackle(0.1, 160, { f: 1200 }), i * 0.03, 0.2, p); } c.put(V.impact({ w: 0.7, tone: 200, crackF: 1400, crack: 0.9, mid: 1.2, knock: 1.3 }), 0, 0.45, 0); } },
      release: { on: 'heal', g2: 0.8, len: 0.8, fn(c) { const { V } = c; c.put(V.wood(600, { t60: 0.1 }), 0.1, 0.15, 0); c.put(V.glass(mt(72 + Math.floor(c.R() * 3) * 2), 0.4), 0.11, 0.1, 0); } }
    } });

  G_('gzSanMetal', '巳酉丑・三合金局 · 干將莫邪劍陣', 'ult', { cards: '巳+酉+丑', text: '12 把劍從身邊旋出去再收回,各 18 點,並朝四方齊射一輪',
    idea: '三聲編鐘合成金局 → 十二把干將莫邪劍出鞘:一長串劍刃滑出的鏘鏘鏘(一圈繞過)→ 劍陣旋出去再收回(很多把劍旋轉的嗡嗡,左右繞)→ 切中:劍刃切入 → 四方齊射:四道劍風同時射出。',
    stages: {
      prep: { t0: 0, len: 1, fn(c) { const { V } = c; bronze(c, 0, 59, 0.7); bronze(c, 0.1, 64, 0.7); bronze(c, 0.2, 71, 0.7); for (let i = 0; i < 12; i++) c.put(V.metalScrape(0.08, 1000 + i * 40), 0.25 + i * 0.03, 0.12, Math.sin(i / 12 * Math.PI * 2) * 0.9); } },
      travel: { on: 'shot', cut: true, max: 1, fn(c) { const { V, D } = c; const n = c.n(c.dur + 0.1); const sp = D.mul(V.whoosh(c.dur + 0.1, { f0: 500, f1: 1800, q: 2, peak: 0.5, body: 0.8 }), D.sine(c.sr, n, t => 0.55 + 0.45 * Math.sin(2 * Math.PI * 16 * t))); c.put(sp, 0, 0.45, t => Math.sin(t * 8) * 0.8); } },
      impact: { on: 'hit', g2: 0.8, len: 0.6, fn(c) { const { V } = c; c.put(V.impact({ w: 0.45, tone: 240, crackF: 2800, crack: 1.1, mid: 0.8 }), 0, 0.5, (c.R() - 0.5) * 0.8); c.put(V.metal(800 + c.R() * 400, 0.25, { ratios: [1, 2.76, 5.4], lp: 5000 }), 0, 0.12, 0); } },
      tail: { on: 'end', len: 1.4, fn(c) { const { V } = c; [-0.9, -0.3, 0.3, 0.9].forEach((p, i) => c.put(V.whoosh(0.2, { f0: 800, f1: 2400, q: 3, peak: 0.4 }), i * 0.01, 0.3, p)); c.put(V.metal(660, 0.7, { ratios: [1, 2.76, 5.4], lp: 5000 }), 0.05, 0.2, 0); } }
    } });

  G_('gzQiHeaven', '甲戊庚・天上三奇 · 開天闢地', 'ult', { cards: '甲+戊+庚', text: '建木木刺 40 → 不周山砸落 60 暈眩 → 干將劍氣橫掃 60',
    idea: '三聲最莊嚴的編鐘 → 第一拍:建木一排長刺(木)→ 第二拍:天柱從天砸落(岩,最重的一擊)→ 第三拍:巨大的干將月弧劍氣橫掃(金,寬而亮的劍風 + 金屬嗡鳴)。三拍材質完全不同:木 → 岩 → 金。',
    stages: {
      prep: { t0: 0, len: 0.6, fn(c) { const { V } = c; bronze(c, 0, 50, 0.8); bronze(c, 0.04, 57, 0.8); bronze(c, 0.08, 62, 0.8); } },
      release: { t0: 0.02, len: 0.8, fn(c) { thorns(c, 0, 6, 0.03, 0, 1.2); } },
      impact: { t0: 0, len: 2.6, fn(c) { const { V } = c; const H = c.tl.hits; const t2 = H.find(t => t > 0.3) || 0.42, t3 = H.find(t => t > 0.6) || 0.8; c.put(V.whoosh(0.2, { f0: 700, f1: 200, peak: 0.95, body: 1 }), t2 - 0.2, 0.4, 0); c.put(V.stone(160, 0.8), t2, 0.5, 0); c.put(V.impact({ w: 1.6, tone: 180, crackF: 1200, crack: 1.3, debris: 14, mid: 1.4, knock: 1.7, subG: 0.5 }), t2, 0.95, 0); c.put(V.swordSwing(0.3, { size: 2.2 }), t3 - 0.1, 0.8, t => -0.8 + t * 5); c.put(V.metal(330, 1.2, { ratios: [1, 2.76, 5.4, 8.9], lp: 4500 }), t3, 0.35, 0); c.put(V.impact({ w: 1, tone: 210, crackF: 2400, crack: 1.2, mid: 1.1 }), t3, 0.6, 0); } },
      tail: { t0: 0.9, len: 2.4, fn(c) { const { V } = c; c.wide(V.gong(73, 2.2, { lp: 3500 }), 0, 0.3, 0.6); for (let i = 0; i < c.N(6); i++) c.put(V.stone(350 + c.R() * 400, 0.12), c.R() * 0.8, 0.15, (c.R() - 0.5) * 0.9); } }
    } });

  G_('gzQiEarth', '乙丙丁・地下三奇 · 燭照九幽', 'ult', { cards: '乙+丙+丁', text: '燭龍照亮全場 4 秒:每 0.5 秒 8 點火傷、藤蔓減速;5 隻金烏追蹤各 30 點',
    idea: '燭龍睜開巨眼:很低、很長的龍吟從地底傳上來 + 九幽的火光緩緩亮起 → 地藤爬上每隻怪(藤蔓沙沙)→ 4 秒的照耀(低的火焰呼吸)→ 五隻金烏一隻接一隻飛出追蹤(鳥鳴 + 火焰呼嘯)→ 各自撞上火爆。',
    stages: {
      prep: { t0: 0, len: 1.6, fn(c) { const { V } = c; bronze(c, 0, 50, 0.7); bronze(c, 0.1, 55, 0.7); bronze(c, 0.2, 59, 0.7); c.wide(V.dragonRoar(1.4), 0.1, 0.35, 0.6); c.wide(V.grow(0.8, { f: 200, leaf: 1500 }), 0.3, 0.25, 1); } },
      sustain: { on: 'zone', fn(c) { const { V } = c; c.wide(V.fireRoar(c.dur, { intensity: 0.6, env: [[0, 0], [0.6, 1], [c.dur - 0.5, 0.8], [c.dur, 0]] }), 0, 0.2, 1); c.wide(V.rustle(c.dur, { f: 1200, rate: 300 }), 0, 0.1, 1); } },
      travel: { on: 'shot', cut: true, max: 5, g2: 1, fn(c) { const { V } = c; c.put(V.crowCaw({ f: 1000 }), 0, 0.12, (c.R() - 0.5) * 0.8); c.put(V.fireRoar(c.dur + 0.05, { intensity: 1 }), 0, 0.25, 0); } },
      impact: { on: 'hit', g2: 0.85, len: 0.9, fn(c) { const { V } = c; c.put(V.fireBlast(0.45, { subG: 0.2 }), 0, 0.5, (c.R() - 0.5) * 0.8); } }
    } });

  if (typeof module !== 'undefined' && module.exports) module.exports = true;
})(typeof self !== 'undefined' ? self : this);
