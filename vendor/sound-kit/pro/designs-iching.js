/* ============================================
   pro/designs-iching.js:易經 27 招(水火既濟在 designs.js)
   ────────────────────────────────────────────
   流派共同語言:山谷的空間、毛筆劃過紙(卦象的一筆一畫)、古琴、竹笛、竹與木魚、
   水、風、山石、墨;陽爻亮而實、陰爻暗而柔(陽 = 高的竹聲,陰 = 低的木聲)。
============================================ */
(function (root) {
  'use strict';
  const DS = (typeof SfxDesigns !== 'undefined') ? SfxDesigns : require('./designs.js');
  const mt = DS.mt;
  // 竹笛:一串音,每個音吹 gap × 1.3 秒
  const flute = (V, notes, gap) => V.dizi(notes.map((m, i) => [m, i * gap, gap * 1.3]));
  const I_ = (id, name, kind, o) => DS.add(Object.assign({ id, name, school: 'iching', kind, target: kind === 'ult' ? -12.5 : kind === 'combo' ? -14 : -16 }, o));
  // 畫卦:三筆毛筆(實爻一筆到底、虛爻斷成兩筆)+ 竹或木的落點
  const gua = (c, t, lines, g) => { const { V } = c; lines.forEach((yang, i) => { const tt = t + i * 0.07; if (yang) c.put(V.brush(0.08, { f: 1500 }), tt, 0.25 * g, -0.2 + i * 0.2); else { c.put(V.brush(0.035, { f: 1200 }), tt, 0.22 * g, -0.25 + i * 0.2); c.put(V.brush(0.035, { f: 1200 }), tt + 0.045, 0.22 * g, -0.15 + i * 0.2); } }); c.put(lines.filter(Boolean).length >= 2 ? V.wood(820, { t60: 0.1 }) : V.wood(420, { t60: 0.18 }), t + lines.length * 0.07, 0.3 * g, 0); };

  I_('qian', '☰ 陽爻(乾・天)', 'card', { cards: '乾', text: '天罡八卦掌:三連掌 8、8、12 點,第三掌推開 2 格',
    idea: '乾卦三實爻(三筆乾脆的毛筆)→ 三記掌風:每一掌往前推的空氣(越來越重)+ 打中的實心悶擊;第三掌最重,帶一聲高亢的古琴泛音。',
    stages: {
      prep: { t0: 0, len: 0.5, fn(c) { gua(c, 0, [1, 1, 1], 0.8); } },
      travel: { on: 'shot', cut: true, max: 3, g2: 1, fn(c) { const { V } = c; c.put(V.whoosh(c.dur + 0.06, { f0: 300, f1: 1300, peak: 0.6, body: 1 }), 0, 0.45, 0); } },
      impact: { on: 'hit', g2: 1, len: 0.7, fn(c) { const { V } = c; c.put(V.impact({ w: 0.55, tone: 200, crack: 0.3, mid: 1.2, knock: 1.4, knockF: 420 }), 0, 0.6, 0); } },
      sustain: { on: 'hit', from: 0.5, max: 1, len: 1.6, fn(c) { const { V } = c; c.put(V.impact({ w: 0.9, tone: 180, crack: 0.5, mid: 1.3, knock: 1.6 }), 0, 0.5, 0); c.wide(V.guqin(76, 1.2, { harm: true, t60: 1.2 }), 0.01, 0.25, 0.4); } }
    } });

  I_('kun', '☷ 陰爻(坤・地)', 'card', { cards: '坤', text: '前方隆起一道黃土牆 4 秒,擋下子彈',
    idea: '坤卦三斷爻(六筆短的毛筆,柔)→ 黃土牆從地裡隆起(土石往上推的低沉滾動 + 沙土流下)→ 牆立好「咚」→ 4 秒後牆崩回土裡(沙沙)。',
    stages: {
      prep: { t0: 0, len: 0.5, fn(c) { gua(c, 0, [0, 0, 0], 0.8); } },
      release: { t0: 0.1, len: 1.2, fn(c) { const { V } = c; c.wide(V.rumble(0.6, { lo: 80, hi: 300 }), 0, 0.5, 0.8); c.wide(V.rustle(0.7, { f: 900, rate: 1200 }), 0.05, 0.35, 0.9); c.put(V.impact({ w: 0.8, tone: 150, crack: 0.3, mid: 1.3, knock: 1.5, knockF: 300 }), 0.45, 0.55, 0); } },
      tail: { t0: 4, len: 1.4, fn(c) { const { V } = c; c.wide(V.rustle(1, { f: 800, rate: 1500, env: [[0, 1], [1, 0]] }), 0, 0.35, 0.9); c.wide(V.rumble(0.6, { lo: 80, hi: 260 }), 0, 0.2, 0.8); } }
    } });

  I_('li', '☲ 陽爻(離・火)', 'card', { cards: '離', text: '地面噴出沖天火柱,24 點火傷',
    idea: '離卦(中間虛爻)的火紋在地上透出(地下的火低低地悶燒、一聲往上的竹笛短音)→ 0.27 秒火柱沖天:旋轉往上的火焰呼嘯(由低到高)→ 收窄熄掉。',
    stages: {
      prep: { t0: 0, len: 0.5, fn(c) { const { V } = c; gua(c, 0, [1, 0, 1], 0.7); c.put(V.fireRoar(0.3, { intensity: 0.6, env: [[0, 0], [0.25, 1], [0.3, 0.8]] }), 0, 0.25, 0); } },
      impact: { on: 'hit', len: 1.4, fn(c) { const { V, D } = c; const n = c.n(0.9); const col = D.svf(D.pink(c.R, n), c.sr, 'bp', t => 300 + 1400 * Math.min(1, t / 0.3), 1.2); D.mul(col, D.env(c.sr, n, [[0, 0], [0.03, 1], [0.5, 0.7], [0.9, 0]])); c.put(col, 0, 0.5, 0); c.put(V.fireBlast(0.6, { subG: 0.3 }), 0, 0.6, 0); c.put(V.fireRoar(0.8, { intensity: 1.3 }), 0.02, 0.35, 0); } }
    } });

  I_('kan', '☵ 陰爻(坎・水)', 'card', { cards: '坎', text: '高壓水鞭 12 點,擊退 3 格',
    idea: '坎卦(中間實爻)凝成水繩:水在手上聚起(咕嚕)→ 高壓水鞭抽出:一記又快又響的「啪」+ 水花四濺 → 每一層陰多一顆小水滴的「滴」。',
    stages: {
      prep: { t0: 0, len: 0.4, fn(c) { const { V } = c; gua(c, 0, [0, 1, 0], 0.7); c.put(V.bubbles(0.2, 30), 0, 0.3, 0); } },
      travel: { on: 'shot', cut: true, fn(c) { const { V } = c; c.put(V.whoosh(c.dur + 0.05, { f0: 500, f1: 2200, q: 2, peak: 0.25 }), 0, 0.45, 0); c.put(V.pour(c.dur + 0.1, { f: 700, bub: 10 }), 0, 0.25, 0); } },
      impact: { on: 'hit', g2: 0.8, len: 0.9, fn(c) { const { V } = c; c.put(V.splash(0.7), 0, 0.6, 0); c.put(V.impact({ w: 0.45, tone: 220, crack: 0.9, crackF: 2200, mid: 0.9 }), 0, 0.5, 0); c.put(V.bubbles(0.3, 20), 0.05, 0.2, 0.2); } }
    } });

  I_('zhen', '☳ 陽爻(震・雷)', 'card', { cards: '震', text: '化成閃電衝 4 格沿路 18 點,衝完每隻再落雷 8 點',
    idea: '震卦(下面一實爻)一聲悶雷 → 身體化成閃電直線突進(電弧的嘶 + 從左到右)→ 衝完:沿著每隻怪的位置一記一記落雷(乾脆的近雷)並爆卦印。',
    stages: {
      prep: { t0: 0, len: 0.4, fn(c) { const { V } = c; gua(c, 0, [1, 0, 0], 0.6); c.wide(V.thunder(0.5, { size: 1.6, roll: 0.6 }), 0, 0.2, 0.8); } },
      release: { on: 'dash', len: 0.6, fn(c) { const { V } = c; c.put(V.zap(0.25, { f: 2000, hum: 80 }), 0, 0.5, t => -0.6 + t * 5); c.put(V.whoosh(0.2, { f0: 600, f1: 2400, peak: 0.5 }), 0, 0.4, 0); } },
      impact: { on: 'hit', g2: 0.9, len: 1.2, fn(c) { const { V } = c; c.put(V.thunder(0.8, { size: 0.6, roll: 0.4 }), 0, 0.55, (c.R() - 0.5) * 0.8); c.put(V.impact({ w: 0.5, tone: 220, crackF: 3000, mid: 0.8 }), 0, 0.35, 0); } }
    } });

  I_('xun', '☴ 陰爻(巽・風)', 'card', { cards: '巽', text: '小旋風繞身 3 秒,彈開子彈,掃到的怪記一陰',
    idea: '巽卦(下面一虛爻)→ 風葉捲起:竹笛吹出一個輕快的音型 + 樹葉旋起 → 3 秒小旋風繞著身體轉(左右來回的風聲)→ 每次掃到怪:一記輕的風拍 → 風散。',
    stages: {
      prep: { t0: 0, len: 1, fn(c) { const { V } = c; gua(c, 0, [0, 1, 1], 0.6); c.put(flute(V, [74, 76, 79], 0.09), 0.15, 0.2, 0); } },
      sustain: { on: 'zone', fn(c) { const { V } = c; c.put(V.wind(c.dur, { lo: 500, hi: 1800 }), 0, 0.35, t => 0.75 * Math.sin(t * 6)); c.wide(V.rustle(c.dur, { f: 1500, rate: 400 }), 0, 0.15, 0.9); } },
      impact: { on: 'tick', g2: 0.9, max: 12, len: 0.4, fn(c) { const { V } = c; c.put(V.whoosh(0.12, { f0: 400, f1: 1200, peak: 0.4, body: 1 }), 0, 0.18, (c.R() - 0.5) * 0.9); } }
    } });

  I_('gen', '☶ 陽爻(艮・山)', 'card', { cards: '艮', text: '重力石:區域內怪物移速 -80%,2.5 秒',
    idea: '艮卦(上面一實爻)→ 懸石從空中落下:很重的一塊石頭落地(「咚」+ 地面微微下沉)→ 2.5 秒的重力:低沉的壓迫感(像大石頭壓著的低嗡與石頭吱嘎)→ 石頭抬起消失。',
    stages: {
      prep: { t0: 0, len: 0.4, fn(c) { gua(c, 0, [0, 0, 1], 0.7); } },
      impact: { t0: 0.05, len: 1.4, fn(c) { const { V } = c; c.put(V.whoosh(0.18, { f0: 300, f1: 900, peak: 0.9, body: 1 }), -0.15, 0.3, 0); c.put(V.stone(180, 0.7), 0, 0.5, 0); c.put(V.impact({ w: 1, tone: 160, crack: 0.5, crackF: 1200, mid: 1.3, knock: 1.6, knockF: 320 }), 0, 0.7, 0); } },
      sustain: { on: 'zone', fn(c) { const { V } = c; c.wide(V.rumble(c.dur, { lo: 70, hi: 220 }), 0, 0.18, 0.7); c.put(V.creak(c.dur, { f: 140 }), 0, 0.15, 0); } },
      tail: { on: 'end', len: 0.8, fn(c) { const { V } = c; c.put(V.whoosh(0.3, { f0: 900, f1: 300, peak: 0.2, body: 1 }), 0, 0.25, 0); } }
    } });

  I_('dui', '☱ 陰爻(兌・澤)', 'card', { cards: '兌', text: '埋下毒囊,怪一踩破成毒沼,每秒 6 點 4 秒',
    idea: '兌卦(上面一虛爻)→ 小毒囊埋進地表(濕軟的泥一聲)→ 怪踩到:毒囊「噗」地破開 + 濃綠沼氣冒泡 → 4 秒毒沼(黏稠的冒泡,每一跳一陣小氣泡)→ 退去。',
    stages: {
      prep: { t0: 0, len: 0.6, fn(c) { const { V } = c; gua(c, 0, [1, 1, 0], 0.6); c.put(V.splash(0.25), 0.25, 0.3, 0); } },
      impact: { on: 'hit', max: 1, len: 1, fn(c) { const { V } = c; c.put(V.impact({ w: 0.35, tone: 160, crack: 0, mid: 1, click: 0.3 }), 0, 0.45, 0); c.put(V.splash(0.5), 0, 0.5, 0); c.put(V.bubbles(0.5, 60), 0.03, 0.4, 0); } },
      sustain: { on: 'zone', fn(c) { const { V } = c; c.wide(V.bubbles(c.dur, 14), 0, 0.3, 0.6); c.wide(V.molten(c.dur, { f: 120 }), 0, 0.08, 0.6); } },
      tail: { on: 'tick', g2: 1, len: 0.5, fn(c) { const { V } = c; c.put(V.bubbles(0.3, 50), 0, 0.3, 0); } }
    } });

  I_('taiji', '☯︎ 陰陽(太極)', 'card', { cards: '陰陽', text: '回 6 血、得 6 護盾,身邊的怪各記一陰一陽',
    idea: '黑白雙瓣在腳邊旋合:兩個音(一個低的木魚、一個高的竹)互相繞圈靠近 → 合成太極(古琴的一個五度和音)→ 一瓣回護盾(清的玻璃)、一瓣回生命(溫暖的鐘片)。',
    stages: {
      prep: { t0: 0, len: 1, fn(c) { const { V } = c; for (let i = 0; i < 4; i++) { c.put(V.wood(400, { t60: 0.15 }), i * 0.09, 0.22, -0.6 + i * 0.15); c.put(V.wood(900, { t60: 0.1 }), i * 0.09 + 0.045, 0.2, 0.6 - i * 0.15); } c.wide(V.guqin(55, 1.6, { t60: 1.6 }), 0.36, 0.3, 0.4); c.wide(V.guqin(62, 1.6, { t60: 1.6 }), 0.37, 0.25, 0.4); } },
      release: { on: 'shield', len: 1, fn(c) { const { V } = c; c.put(V.glass(mt(76), 0.7), 0.4, 0.18, 0.4); } },
      sustain: { on: 'heal', len: 1.6, fn(c) { const { V } = c; c.put(V.healChime({ root: 67, seq: [0, 7, 12] }), 0.45, 0.3, -0.4); } }
    } });

  /* ── 組合技與大招 ── */
  I_('iSplit', '天崩地裂', 'combo', { cards: '乾+坤', text: '巨石砸出 20 點,裂成 5 塊碎石各 8 點',
    idea: '乾坤兩卦一開一合(兩記沉重的石門聲)→ 尖角巨石飛出(厚重的石頭破空)→ 撞上:巨石「轟」→ 裂成五塊碎石往外飛(五個較小的石頭破空,各自落地喀喀)。',
    stages: {
      prep: { t0: 0, len: 0.5, fn(c) { const { V } = c; gua(c, 0, [1, 1, 1], 0.5); c.put(V.stone(200, 0.4), 0.02, 0.35, -0.3); c.put(V.stone(170, 0.4), 0.1, 0.35, 0.3); } },
      travel: { on: 'shot', cut: true, max: 1, fn(c) { const { V } = c; c.put(V.whoosh(c.dur + 0.1, { f0: 200, f1: 900, peak: 0.6, body: 1 }), 0, 0.5, 0); } },
      impact: { on: 'hit', max: 1, len: 1.2, fn(c) { const { V } = c; c.put(V.impact({ w: 1, tone: 170, crackF: 1300, crack: 1.2, debris: 8, debrisF: 1600, mid: 1.3, knock: 1.5 }), 0, 0.85, 0); c.put(V.stone(240, 0.5), 0, 0.4, 0); [-0.8, -0.4, 0, 0.4, 0.8].forEach((p, i) => c.put(V.whoosh(0.12, { f0: 500, f1: 1500, peak: 0.3 }), 0.02 + i * 0.008, 0.18, p)); } },
      tail: { on: 'hit', from: 0.15, g2: 0.9, max: 5, len: 0.5, fn(c) { const { V } = c; c.put(V.stone(400 + c.R() * 300, 0.15), 0, 0.35, (c.R() - 0.5) * 0.9); c.put(V.impact({ w: 0.3, tone: 260, crackF: 1800, mid: 0.8 }), 0, 0.3, 0); } }
    } });

  I_('iShift', '宇宙混沌‧乾坤挪移', 'ult', { cards: '乾+坤+陰陽', text: '巨型太極把 8 格內的怪吸到中心,95 點重擊',
    idea: '巨型太極鏡面旋轉進場:很大的、慢慢旋轉的風聲 + 古琴的低音滑音往上 → 1.2 秒把八格內的怪沿曲線吸向中心(由外往內、越轉越快的旋渦)→ 合眼:一記墨石重擊(極重的悶擊 + 大鑼)。',
    stages: {
      prep: { t0: 0, len: 1.4, fn(c) { const { V } = c; gua(c, 0, [1, 1, 1], 0.7); gua(c, 0.25, [0, 0, 0], 0.7); c.wide(V.guqin(38, 1.6, { slide: 7, slideAt: 0.2, slideDur: 0.9, t60: 1.4 }), 0, 0.4, 0.4); c.wide(V.wind(1.4, { lo: 250, hi: 900 }), 0.1, 0.2, 1); } },
      sustain: { on: 'zone', fn(c) { const { V } = c; c.put(V.wind(c.dur, { lo: 250, hi: 1500 }), 0, 0.5, t => 0.85 * Math.sin(t * (4 + t * 14))); c.wide(V.swirl(c.dur, { lo: 200, hi: 1400, q: 3, spark: 0 }), 0, 0.35, 0.9); } },
      impact: { on: 'hit', len: 3, fn(c) { const { V } = c; c.put(V.impact({ w: 2, tone: 170, crackF: 1200, crack: 1.1, debris: 10, mid: 1.4, knock: 1.7, knockF: 330, subG: 0.6 }), 0, 1, 0); c.wide(V.gong(82, 2.6, { lp: 4000 }), 0.01, 0.45, 0.6); c.wide(V.shockwave(1, { f: 50 }), 0, 0.2, 0.7); } },
      tail: { on: 'hit', t0: 0.2, len: 2.6, fn(c) { const { V } = c; c.wide(flute(V, [67, 74, 72], 0.35), 0, 0.16, 0.6); c.wide(V.wind(2, { lo: 300, hi: 900 }), 0, 0.12, 1); } }
    } });

  I_('iSteam', '蒸汽大爆炸', 'combo', { cards: '坎+離', text: '35 點水火爆炸,留下每秒 5 點燙傷 3 秒',
    idea: '坎水離火互撞:水珠潑上火芯(嘶——的冷卻聲)→ 迸成蒸汽大爆:悶的爆炸 + 高壓蒸汽噴出的長嘶 → 3 秒薄燙傷霧(小小的蒸汽滋滋,每一跳一陣)。',
    stages: {
      prep: { t0: 0, len: 0.4, fn(c) { const { V } = c; gua(c, 0, [0, 1, 0], 0.5); c.put(V.fizz(0.25), 0, 0.35, 0); } },
      impact: { on: 'hit', max: 1, len: 1.6, fn(c) { const { V, D } = c; c.put(V.impact({ w: 1, tone: 170, crack: 0.6, mid: 1.3, knock: 1.4 }), 0, 0.8, 0); const n = c.n(1); const st = D.svf(D.white(c.R, n), c.sr, 'hp', 1200, 0.6); D.mul(st, D.env(c.sr, n, [[0, 0], [0.02, 1], [0.3, 0.5], [1, 0]])); c.wide(D.lp(st, c.sr, 4500, 0.6), 0.01, 0.4, 0.9); c.put(V.splash(0.6), 0, 0.35, 0); } },
      sustain: { on: 'zone', fn(c) { const { V } = c; c.wide(V.fizz(c.dur), 0, 0.14, 0.8); c.wide(V.wind(c.dur, { lo: 400, hi: 1200 }), 0, 0.1, 1); } },
      tail: { on: 'tick', g2: 1, len: 0.5, fn(c) { const { V } = c; c.put(V.fizz(0.25), 0, 0.25, (c.R() - 0.5) * 0.6); } }
    } });

  I_('iRush', '風馳電掣', 'combo', { cards: '巽+震', text: '雷風突進距離加倍,40 點',
    idea: '風卦纏雷卦(一陣風 + 電荷劈啪)→ 雷羽流線突進:比震更長、更亮的電弧衝刺(風與電一起從左衝到右)→ 打中留下短暫雷痕(滋滋)。',
    stages: {
      prep: { t0: 0, len: 0.4, fn(c) { const { V } = c; gua(c, 0, [0, 1, 1], 0.4); c.put(V.zap(0.15, { f: 2200, hum: 90 }), 0, 0.25, 0); } },
      release: { on: 'dash', len: 0.8, fn(c) { const { V } = c; c.put(V.zap(0.35, { f: 1900, hum: 90 }), 0, 0.5, t => -0.8 + t * 5); c.wide(V.whoosh(0.35, { f0: 400, f1: 2000, peak: 0.4, body: 1 }), 0, 0.55, 0.6); } },
      impact: { on: 'hit', g2: 0.8, len: 0.8, fn(c) { const { V } = c; c.put(V.impact({ w: 0.7, tone: 200, crackF: 2800, crack: 1, mid: 1 }), 0, 0.65, 0); c.put(V.zap(0.3, { f: 2400, sparks: 50 }), 0, 0.25, 0); } }
    } });

  I_('iThunder', '九天玄雷巨捲風', 'ult', { cards: '巽+震+乾', text: '通天龍捲風把怪捲起,每秒 30 點雷擊 3.5 秒',
    idea: '天空裂開:悶雷滾過整片山谷 + 竹笛一聲尖銳的長音 → 龍捲風成形:巨大的螺旋風(低、厚、往上捲,左右旋轉)3.5 秒 → 每 0.5 秒一道藍雷劈進風眼(近雷的爆裂)→ 風雷散去,只剩遠雷。',
    stages: {
      prep: { t0: 0, len: 1.2, fn(c) { const { V } = c; gua(c, 0, [0, 1, 1], 0.6); c.wide(V.thunder(1.2, { size: 2.2, roll: 1 }), 0, 0.35, 1); c.wide(flute(V, [79, 84], 0.25), 0.05, 0.12, 0.5); } },
      sustain: { on: 'zone', fn(c) { const { V } = c; c.put(V.wind(c.dur, { lo: 200, hi: 1400 }), 0, 0.6, t => 0.8 * Math.sin(t * 7)); c.wide(V.rumble(c.dur, { lo: 60, hi: 220 }), 0, 0.3, 0.9); c.wide(V.rustle(c.dur, { f: 1000, rate: 800 }), 0, 0.15, 1); } },
      impact: { on: 'hit', g2: 0.9, len: 1.2, fn(c) { const { V } = c; c.put(V.thunder(1, { size: 0.7, roll: 0.5 }), 0, 0.6, (c.R() - 0.5) * 0.6); c.put(V.impact({ w: 0.6, tone: 210, crackF: 3000, mid: 0.8 }), 0, 0.3, 0); } },
      tail: { on: 'end', len: 2.4, fn(c) { const { V } = c; c.wide(V.thunder(2.2, { size: 2.6, roll: 1 }), 0, 0.25, 1); c.wide(V.wind(1.6, { lo: 300, hi: 900 }), 0, 0.15, 1); } }
    } });

  I_('iGravity', '重力毒殺', 'combo', { cards: '艮+兌', text: '移速 -80%,毒傷每秒 16 點 4 秒',
    idea: '懸山重石壓下(很重的石頭落地 + 地面下沉的低吟)→ 毒液被擠出來(濕黏的擠壓聲)→ 4 秒壓迫環:低沉的石頭吱嘎與毒液咕嘟 → 每 0.5 秒怪腳下跳一顆毒泡(啵)。',
    stages: {
      prep: { t0: 0, len: 0.5, fn(c) { gua(c, 0, [0, 0, 1], 0.6); } },
      impact: { t0: 0, len: 1.4, fn(c) { const { V } = c; c.put(V.stone(170, 0.7), 0, 0.5, 0); c.put(V.impact({ w: 1, tone: 160, crack: 0.4, mid: 1.3, knock: 1.6, knockF: 300 }), 0, 0.7, 0); c.put(V.splash(0.5), 0.04, 0.35, 0); } },
      sustain: { on: 'zone', fn(c) { const { V } = c; c.wide(V.creak(c.dur, { f: 120 }), 0, 0.12, 0.5); c.wide(V.bubbles(c.dur, 10), 0, 0.25, 0.7); c.wide(V.rumble(c.dur, { lo: 70, hi: 200 }), 0, 0.12, 0.6); } },
      tail: { on: 'hit', from: 0.3, g2: 1, max: 10, len: 0.4, fn(c) { const { V } = c; c.put(V.bubble ? V.bubbles(0.15, 40) : V.bubbles(0.15, 40), 0, 0.3, (c.R() - 0.5) * 0.7); } }
    } });

  I_('iSwamp', '澤山咸‧大地萬劫陣', 'ult', { cards: '艮+兌+坤', text: '全場化為毒泥潭,140 點並定身 4 秒',
    idea: '地面水墨一層層暈開成山澤:很低的大地呻吟 + 泥水往上湧 → 全場泥花綻開:極重的泥爆(很多濕黏的爆裂,左中右一起)+ 鑼 → 4 秒泥鎖:每隻怪腳下泥漿冒泡、緩緩吸住(黏稠的咕嘟)→ 泥水退去。',
    stages: {
      prep: { t0: 0, len: 1, fn(c) { const { V } = c; gua(c, 0, [1, 1, 0], 0.6); gua(c, 0.25, [0, 0, 1], 0.6); c.wide(V.rumble(0.9, { lo: 50, hi: 200 }), 0, 0.35, 1); c.wide(V.reverseSwell(V.splash(1), 0.4), 0.1, 0.3, 0.8); } },
      impact: { on: 'hit', len: 2.6, fn(c) { const { V } = c; c.put(V.impact({ w: 1.8, tone: 170, crack: 0.5, mid: 1.4, knock: 1.7, knockF: 300, subG: 0.6 }), 0, 0.95, 0); [-0.8, -0.3, 0.3, 0.8].forEach((p, i) => c.put(V.splash(0.9), 0.01 + i * 0.02, 0.4, p)); c.wide(V.gong(73, 2.2, { lp: 3500 }), 0.02, 0.35, 0.6); c.wide(V.bubbles(1, 80), 0.05, 0.3, 1); } },
      sustain: { on: 'zone', fn(c) { const { V } = c; c.wide(V.bubbles(c.dur, 18), 0, 0.3, 1); c.wide(V.molten(c.dur, { f: 100 }), 0, 0.15, 1); c.wide(V.creak(c.dur, { f: 110 }), 0, 0.08, 0.6); } },
      tail: { on: 'end', len: 1.6, fn(c) { const { V } = c; c.wide(V.pour(1, { f: 400, bub: 20 }), 0, 0.25, 0.8); } }
    } });

  I_('iTwo', '兩儀', 'combo', { cards: '陰+陽', text: '黑白雙魚繞身 5 秒,怪一靠近就游過去撞',
    idea: '一黑一白兩條墨魚游出來:兩聲水裡的魚尾拍水(一低一高)+ 古琴的兩個音互相應答 → 5 秒繞身游動(很輕的水流聲,左右繞)→ 撞過去:水墨在命中點散開(柔的水花 + 低或高的木聲,看是哪一條)。',
    stages: {
      prep: { t0: 0, len: 1.4, fn(c) { const { V } = c; c.put(V.splash(0.25), 0, 0.3, -0.5); c.put(V.splash(0.25), 0.1, 0.3, 0.5); c.wide(V.guqin(57, 1.2, { t60: 1.2 }), 0.05, 0.25, 0.3); c.wide(V.guqin(64, 1.2, { t60: 1.2, harm: true }), 0.25, 0.2, 0.3); } },
      sustain: { t0: 0.2, len: 5.2, fn(c) { const { V } = c; c.put(V.wave(4.8, { size: 0.4 }), 0, 0.12, t => 0.7 * Math.sin(t * 2.5)); } },
      impact: { on: 'hit', g2: 1, len: 0.8, fn(c) { const { V } = c; const yang = c.R() < 0.5; c.put(V.splash(0.45), 0, 0.45, 0); c.put(V.impact({ w: 0.4, tone: yang ? 260 : 170, crack: 0, mid: 0.9 }), 0, 0.4, 0); c.put(V.wood(yang ? 880 : 420, { t60: 0.12 }), 0, 0.25, 0); } }
    } });

  I_('iDayou', '火天大有', 'combo', { cards: '離+乾', text: '天火從天降下,鎖定處 3 格 40 點火傷並擊退',
    idea: '乾卦金線拉開天門(竹笛很高的一聲 + 雲層低鳴)→ 離火大焰從門直落:越來越近的火焰呼嘯(高到低)→ 0.32 秒砸到鎖定處:火焰爆炸 + 推開的風壓。',
    stages: {
      prep: { t0: 0, len: 0.6, fn(c) { const { V } = c; gua(c, 0, [1, 1, 1], 0.5); c.wide(flute(V, [84], 0.2), 0, 0.12, 0.5); } },
      travel: { t0: 0.02, len: 0.5, fn(c) { const { V } = c; c.put(V.whoosh(0.3, { f0: 2000, f1: 500, peak: 0.9, body: 1 }), 0, 0.4, 0); c.put(V.fireRoar(0.3, { intensity: 1.2, env: [[0, 0], [0.28, 1], [0.3, 0.5]] }), 0, 0.35, 0); } },
      impact: { on: 'hit', len: 1.4, fn(c) { const { V } = c; c.put(V.fireBlast(1, { subG: 0.4 }), 0, 0.85, 0); c.wide(V.whoosh(0.3, { f0: 300, f1: 1200, peak: 0.1, body: 1 }), 0, 0.35, 0.9); } }
    } });

  I_('iShi', '地水師', 'combo', { cards: '坤+坎', text: '先立 60 血土盾 4 秒,隔一拍甩出 3 道水鞭各 14 點',
    idea: '第一拍:坤卦砌成土盾(土石往上堆、「咚」立好)→ 第二拍:坎水從盾後甩出三鞭:三記又快又響的水鞭(左中右)→ 各自打中:水花 + 悶擊。',
    stages: {
      prep: { t0: 0, len: 0.4, fn(c) { gua(c, 0, [0, 0, 0], 0.6); } },
      release: { t0: 0.02, len: 1, fn(c) { const { V } = c; c.wide(V.rustle(0.3, { f: 900, rate: 1200 }), 0, 0.35, 0.6); c.put(V.impact({ w: 0.7, tone: 160, crack: 0.3, mid: 1.3, knock: 1.5, knockF: 300 }), 0.2, 0.55, 0); } },
      travel: { on: 'shot', cut: true, max: 1, fn(c) { const { V } = c; [-0.6, 0, 0.6].forEach((p, i) => c.put(V.whoosh(0.15, { f0: 500, f1: 2000, q: 2, peak: 0.3 }), i * 0.02, 0.35, p)); } },
      impact: { on: 'hit', g2: 0.9, len: 0.8, fn(c) { const { V } = c; c.put(V.splash(0.5), 0, 0.45, (c.R() - 0.5) * 0.8); c.put(V.impact({ w: 0.45, tone: 220, crack: 0.8, crackF: 2200, mid: 0.9 }), 0, 0.4, 0); } }
    } });

  I_('iFeng', '雷火豐', 'combo', { cards: '震+離', text: '雷火突進 4.5 格沿路 24 點,留下 2 秒火路',
    idea: '雷光先穿過(電弧一閃)→ 火緊跟著從路上燒起來(一連串火焰竄起,由近到遠)→ 打中:雷與火的混合衝擊 → 2 秒暖橙炭火(低的燃燒與劈啪)。',
    stages: {
      prep: { t0: 0, len: 0.3, fn(c) { gua(c, 0, [1, 0, 1], 0.4); } },
      release: { on: 'dash', len: 0.8, fn(c) { const { V } = c; c.put(V.zap(0.2, { f: 2100 }), 0, 0.4, t => -0.6 + t * 6); [0, 0.05, 0.1, 0.15].forEach((t, i) => c.put(V.ignite(0.22), 0.03 + t, 0.3, -0.5 + i * 0.33)); } },
      impact: { on: 'hit', until: 0.3, g2: 0.8, len: 0.8, fn(c) { const { V } = c; c.put(V.impact({ w: 0.6, tone: 200, crackF: 2600, crack: 0.9, mid: 1 }), 0, 0.6, 0); c.put(V.ignite(0.2), 0, 0.25, 0); } },
      sustain: { on: 'zone', fn(c) { const { V } = c; c.wide(V.fireRoar(c.dur, { intensity: 0.5 }), 0, 0.18, 0.9); c.wide(V.crackle(c.dur, 30, { f: 1500 }), 0, 0.25, 1); } }
    } });

  I_('iJing', '水風井', 'combo', { cards: '坎+巽', text: '水井湧動 4 秒,每秒推出一圈水波擴到 3.4 格',
    idea: '古玉井口驟現:一聲玉石般的清響 + 井底的水湧上來(低的咕嚕往上)→ 4 秒裡每秒一圈水波往外推(水浪由內往外的嘩)→ 彈開子彈的地方局部起浪(小水花)。',
    stages: {
      prep: { t0: 0, len: 1, fn(c) { const { V } = c; gua(c, 0, [0, 1, 0], 0.5); c.put(V.glass(mt(69), 0.9), 0, 0.3, 0); c.put(V.reverseSwell(V.splash(0.8), 0.35), 0.1, 0.3, 0); } },
      sustain: { on: 'zone', fn(c) { const { V } = c; c.wide(V.wave(c.dur, { size: 0.5 }), 0, 0.15, 0.8); c.wide(V.bubbles(c.dur, 8), 0, 0.12, 0.6); } },
      impact: { t0: 0, len: 4.6, fn(c) { const { V } = c; for (let k = 0; k < 4; k++) c.wide(V.wave(0.8, { size: 0.8 }), 0.25 + k * 1, 0.4, 0.9); } },
      tail: { on: 'hit', g2: 0.8, len: 0.5, fn(c) { const { V } = c; c.put(V.splash(0.3), 0, 0.35, (c.R() - 0.5) * 0.8); } }
    } });

  I_('iDaxu', '山天大畜', 'combo', { cards: '艮+乾', text: '躍到鎖定處砸下 30 點,落點留 3 秒重力場',
    idea: '艮山乾天符紋一亮(兩記沉穩的木聲)→ 躍起:衣袍與風 → 0.4 秒落地:石紋爆開的重擊 → 中心懸石的重力場 3 秒(低沉的壓迫嗡嗡 + 石頭微響)。',
    stages: {
      prep: { t0: 0, len: 0.4, fn(c) { const { V } = c; gua(c, 0, [0, 0, 1], 0.5); c.put(V.wood(300, { t60: 0.2 }), 0.2, 0.3, 0); } },
      release: { on: 'dash', len: 0.6, fn(c) { const { V } = c; c.wide(V.whoosh(0.4, { f0: 300, f1: 1400, peak: 0.6, body: 1 }), 0, 0.5, 0.5); } },
      impact: { on: 'hit', len: 1.4, fn(c) { const { V } = c; c.put(V.impact({ w: 1.1, tone: 170, crackF: 1300, crack: 1.1, debris: 8, mid: 1.3, knock: 1.6 }), 0, 0.85, 0); c.wide(V.crackle(0.4, 90, { f: 1300, shape: u => Math.exp(-u * 5) }), 0, 0.3, 0.8); } },
      sustain: { on: 'zone', fn(c) { const { V } = c; c.wide(V.rumble(c.dur, { lo: 70, hi: 220 }), 0, 0.18, 0.7); c.put(V.creak(c.dur, { f: 150 }), 0, 0.12, 0); } }
    } });

  I_('iDaguo', '澤風大過', 'combo', { cards: '兌+巽', text: '毒旋風往前推進 3 秒,每 0.5 秒 6 點毒傷,把怪捲在一起',
    idea: '細長的墨綠澤旋風成形:濕重的風(帶液體的嘶)往前推進 3 秒,一邊旋一邊吸 → 每 0.5 秒一下:毒滴打在怪身上(濕的小爆 + 氣泡)→ 旋風散成貼地毒霧。',
    stages: {
      prep: { t0: 0, len: 0.5, fn(c) { gua(c, 0, [1, 1, 0], 0.5); } },
      sustain: { on: 'zone', fn(c) { const { V } = c; c.put(V.wind(c.dur, { lo: 300, hi: 1200 }), 0, 0.45, t => 0.5 * Math.sin(t * 9)); c.wide(V.bubbles(c.dur, 12), 0, 0.2, 0.6); c.wide(V.fizz(c.dur), 0, 0.06, 0.6); } },
      impact: { on: 'hit', g2: 0.9, len: 0.5, fn(c) { const { V } = c; c.put(V.splash(0.3), 0, 0.35, (c.R() - 0.5) * 0.6); c.put(V.bubbles(0.2, 40), 0.02, 0.25, 0); } },
      tail: { on: 'end', len: 1.4, fn(c) { const { V } = c; c.wide(V.wind(1, { lo: 250, hi: 700 }), 0, 0.2, 1); } }
    } });

  I_('iLiangyi', '無極生太極‧兩儀陣', 'ult', { cards: '陰+陽+太極', text: '腳下太極陣:先 40 點,之後 6 秒陣內的怪每秒 15 點,站在陣裡每秒回 3 血',
    idea: '無極:一切安靜,一個白點(單一的古琴泛音)→ 分成太極雙魚:古琴一高一低兩聲 + 一聲大鑼,黑白合流的首擊 → 6 秒陣:陰陽邊界緩緩旋轉(很慢的低和弦與風),每秒一下:陣內怪受擊(悶的木魚)、站在陣裡回血(溫暖的小鐘)。',
    stages: {
      prep: { t0: 0, len: 1.2, fn(c) { const { V } = c; c.wide(V.guqin(81, 0.8, { harm: true, t60: 0.7 }), 0, 0.2, 0.2); c.wide(V.guqin(45, 1.4, { t60: 1.2, slide: -2, slideAt: 0.4, slideDur: 0.5 }), 0.25, 0.35, 0.5); c.wide(V.guqin(57, 1.4, { t60: 1.1, harm: true }), 0.27, 0.22, 0.5); c.wide(V.wind(1, { lo: 300, hi: 900 }), 0, 0.1, 1); } },
      impact: { t0: 0, len: 2.4, fn(c) { const { V } = c; c.put(V.impact({ w: 1.4, tone: 180, crack: 0.6, mid: 1.3, knock: 1.6, subG: 0.6 }), 0, 0.85, 0); c.wide(V.gong(98, 2.2, { lp: 4000 }), 0.01, 0.45, 0.6); c.wide(V.shockwave(0.8, { f: 55 }), 0, 0.2, 0.7); } },
      sustain: { on: 'zone', fn(c) { const { V } = c; c.wide(V.choir([38, 45, 50], c.dur, { vowel: 'ah', voices: 3, env: [[0, 0], [0.6, 0.5], [c.dur - 0.5, 0.4], [c.dur, 0]], lp: 1800 }), 0, 0.14, 1); c.wide(V.wind(c.dur, { lo: 250, hi: 800 }), 0, 0.12, 1); } },
      travel: { on: 'hit', from: 0.5, g2: 1, max: 6, len: 0.5, fn(c) { const { V } = c; c.put(V.wood(380, { t60: 0.2 }), 0, 0.35, 0); c.put(V.impact({ w: 0.4, tone: 200, crack: 0, mid: 0.9 }), 0, 0.3, 0); } },
      release: { on: 'heal', g2: 0.9, max: 7, len: 1, fn(c) { const { V } = c; c.put(V.glass(mt(72 + Math.floor(c.R() * 3) * 2), 0.5), 0.05, 0.12, (c.R() - 0.5) * 0.4); } }
    } });

  I_('iTaishan', '重艮‧泰山壓頂', 'ult', { cards: '艮+艮+乾', text: '巨山從天砸下,鎖定處 4 格 120 點並暈眩 2 秒',
    idea: '天上一座山:兩層艮卦疊起(兩記沉重的木)+ 巨山破雲而下的轟鳴(越來越近、越來越低,遮天的風壓)→ 0.52 秒落地:最重的一擊(山石崩裂 + 大鑼 + 地面長震)→ 暈眩的怪頭上的小星(輕)。',
    stages: {
      prep: { t0: 0, len: 0.6, fn(c) { const { V } = c; gua(c, 0, [0, 0, 1], 0.6); gua(c, 0.12, [0, 0, 1], 0.6); } },
      travel: { t0: 0.05, len: 0.6, fn(c) { const { V } = c; c.wide(V.whoosh(0.47, { f0: 900, f1: 180, peak: 0.95, body: 1 }), 0, 0.6, 0.8); c.wide(V.rumble(0.47, { lo: 60, hi: 240, env: [[0, 0], [0.45, 1], [0.47, 0.6]] }), 0, 0.35, 0.8); } },
      impact: { on: 'hit', len: 3, fn(c) { const { V } = c; c.put(V.impact({ w: 2.2, tone: 170, crackF: 1200, crack: 1.4, debris: 18, debrisF: 1500, mid: 1.5, knock: 1.8, knockF: 300, subG: 0.6 }), 0, 1, 0); c.wide(V.gong(65, 2.6, { lp: 3500 }), 0.01, 0.4, 0.7); c.wide(V.crackle(1, 100, { f: 1200, shape: u => Math.exp(-u * 3) }), 0.02, 0.35, 1); c.wide(V.rumble(1.6, { lo: 70, hi: 260 }), 0.05, 0.3, 0.8); } },
      tail: { on: 'hit', t0: 0.4, len: 2, fn(c) { const { V } = c; c.wide(V.sparkle(1.4, 10, { lo: 5000, hi: 8500 }), 0, 0.06, 0.8); for (let i = 0; i < c.N(8); i++) c.put(V.stone(380 + c.R() * 400, 0.12), c.R() * 1.2, 0.15, (c.R() - 0.5) * 0.9); } }
    } });

  I_('iFengyu', '重巽‧風雨大作', 'ult', { cards: '巽+巽+坎', text: '全場暴風雨 5 秒:每秒 14 點水傷、潮濕、減速 40%',
    idea: '巽卦雙風渦在場景邊緣成形:兩股風從左右兩側吹起 + 竹笛的長音 → 細雨落下(雨聲由疏到密)5 秒,風一陣一陣 → 每秒一次水傷:雨滴打在怪身上的密集啪啪 + 小水花 → 雨停。',
    stages: {
      prep: { t0: 0, len: 1.2, fn(c) { const { V } = c; gua(c, 0, [0, 1, 1], 0.5); c.put(V.wind(1, { lo: 400, hi: 1600 }), 0, 0.35, -0.8); c.put(V.wind(1, { lo: 450, hi: 1700 }), 0.15, 0.35, 0.8); c.wide(flute(V, [69, 74, 76, 74], 0.22), 0.1, 0.12, 0.6); } },
      sustain: { on: 'zone', fn(c) { const { V } = c; c.wide(V.hail(c.dur, Math.round(c.dur * 80), { f: 1400 }), 0, 0.2, 1); c.wide(V.wind(c.dur, { lo: 300, hi: 1200 }), 0, 0.25, 1); c.wide(V.rustle(c.dur, { f: 1800, rate: 1200, env: [[0, 0], [1, 0.8], [c.dur - 0.5, 1], [c.dur, 0]] }), 0, 0.2, 1); } },
      impact: { on: 'hit', g2: 0.9, len: 0.6, fn(c) { const { V } = c; c.wide(V.splash(0.35), 0, 0.35, 0.6); c.put(V.impact({ w: 0.35, tone: 220, crack: 0, mid: 0.8 }), 0, 0.25, 0); } },
      tail: { on: 'end', len: 2, fn(c) { const { V } = c; c.wide(V.hail(1.4, 30, { f: 1400 }), 0, 0.12, 1); c.wide(V.wind(1.2, { lo: 300, hi: 800 }), 0, 0.12, 1); } }
    } });

  if (typeof module !== 'undefined' && module.exports) module.exports = true;
})(typeof self !== 'undefined' ? self : this);
