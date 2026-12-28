/* ============================================
   pro/designs-rune.js:盧恩符文 40 招(諸神黃昏在 designs.js)
   ────────────────────────────────────────────
   流派共同語言:北地石廳的空間、刻符的石鑿聲、符石裡的低嗡、
   戰鼓、號角、鍛造的鐵與青銅、北風、冰、火炬。
   每一段的 on 是它跟著的遊戲事件(出手、子彈、打中、地形、每一跳、結束、治療、護盾、衝刺),
   時間是 tools/pro/timeline.mjs 在真引擎裡量到的(新版特效也掛在同一組事件上)。
============================================ */
(function (root) {
  'use strict';
  const DS = (typeof SfxDesigns !== 'undefined') ? SfxDesigns : require('./designs.js');
  const mt = DS.mt;
  const R_ = (id, name, kind, o) => DS.add(Object.assign({ id, name, school: 'rune', kind, target: kind === 'ult' ? -12.5 : kind === 'combo' ? -14 : -16 }, o));
  // 盧恩的「刻符」:石鑿一記 + 符石亮起的兩音拍頻(每一招出手都有,但各招的音高與長度不同)
  const carve = (c, t, f, g) => { const { V } = c; c.put(V.stone(f * 2.4, 0.16), t, 0.32 * g, 0); c.wide(V.runeHum(f, 0.45, { env: [[0, 0], [0.06, 1], [0.45, 0]] }), t, 0.22 * g, 0.4); };

  /* ── 單卡 ── */
  R_('fehu', 'ᚠ 財富(Fehu)', 'card', { cards: 'ᚠ', text: '金幣彈 12 點,打中後彈向下一隻(最多 2 次)',
    idea: '手中鑄出厚金幣(鍛錘一敲 + 金幣開始轉的嗡嗡)→ 金幣旋轉飛行(邊緣切風的小哨音)→ 撞上:厚金幣「噹」+ 金屑 → 折射到下一隻時音高往上一階。',
    stages: {
      prep: { t0: 0, len: 0.5, fn(c) { const { V } = c; carve(c, 0, 98, 0.8); c.put(V.metal(880, 0.5, { ratios: D_COIN(), lp: 9000 }), 0.0, 0.35, -0.1); } },
      travel: { on: 'shot', cut: true, g2: 0.8, fn(c) { const { V, D } = c; const y = D.mul(V.whoosh(c.dur + 0.05, { f0: 1800, f1: 3200, q: 4, peak: 0.3 }), D.sine(c.sr, c.n(c.dur + 0.05), t => 0.6 + 0.4 * Math.sin(2 * Math.PI * 28 * t))); c.put(y, 0, 0.32, 0); } },
      impact: { on: 'hit', g2: 0.85, len: 0.9, fn(c) { const { V } = c; c.put(V.metal(1320, 0.55, { ratios: D_COIN(), lp: 10000 }), 0, 0.7, 0); c.put(V.coins(0.2, 6, { f: 2000, lp: 6500 }), 0.005, 0.25, 0.2); c.put(V.impact({ w: 0.35, tone: 260, crackF: 4200, mid: 0.4 }), 0, 0.5, 0); } }
    } });
  // 金幣的模態(厚硬幣)
  function D_COIN() { return [1, 1.48, 2.11, 2.73, 3.55, 4.43]; }

  R_('jera', 'ᛃ 收穫(Jera)', 'card', { cards: 'ᛃ', text: '荊棘陷阱,怪踩到長出荊棘 8 點並纏住,之後每秒 5 點',
    idea: '麥穗雙弧符記埋進土裡(土的悶響 + 麥穗沙沙)→ 怪踩到:荊棘猛地破土竄出(木頭爆裂吱嘎 + 刺)→ 每一跳荊棘收緊(短的藤蔓勒緊聲)→ 枯萎收回土裡。',
    stages: {
      prep: { t0: 0, len: 0.8, fn(c) { const { V } = c; carve(c, 0, 110, 0.6); c.put(V.rustle(0.45, { f: 2200, rate: 900 }), 0.02, 0.35, 0.2); c.put(V.impact({ w: 0.3, tone: 140, crack: 0, mid: 0.6, click: 0.3 }), 0.25, 0.45, 0); } },
      impact: { on: 'hit', max: 1, len: 1, fn(c) { const { V } = c; c.put(V.grow(0.35, { f: 260, leaf: 2400 }), 0, 0.6, 0); c.put(V.crackle(0.25, 120, { f: 1500, shape: u => Math.exp(-u * 6) }), 0, 0.45, 0.2); c.put(V.impact({ w: 0.5, tone: 170, crackF: 1900, mid: 0.8 }), 0, 0.6, 0); } },
      sustain: { on: 'tick', g2: 0.9, len: 0.5, fn(c) { const { V } = c; c.put(V.creak(0.22, { f: 300 }), 0, 0.4, -0.2); c.put(V.rustle(0.18, { f: 2600, rate: 600 }), 0.02, 0.25, 0.2); } },
      tail: { on: 'end', len: 1, fn(c) { const { V } = c; c.put(V.rustle(0.7, { f: 2000, rate: 400, env: [[0, 1], [0.7, 0]] }), 0, 0.3, 0); c.put(V.creak(0.5, { f: 160 }), 0.05, 0.22, 0); } }
    } });

  R_('othala', 'ᛟ 領土(Othala)', 'card', { cards: 'ᛟ', text: '張開領域,站在裡面受傷 -20%,5 秒',
    idea: '祖屋符文落地 → 四塊石界碑依序從四角「咚」地立起(由左到右)→ 守護期間低的石廳共鳴緩緩亮著 → 到期界碑一塊塊沉回地裡。',
    stages: {
      prep: { t0: 0, len: 0.5, fn(c) { carve(c, 0, 82, 1); } },
      release: { t0: 0.05, len: 1.2, fn(c) { const { V } = c; [[-0.7, 0], [0.7, 0.09], [-0.35, 0.18], [0.35, 0.27]].forEach(([p, t]) => { c.put(V.stone(190 + t * 120, 0.5), t, 0.5, p); c.put(V.impact({ w: 0.55, tone: 160, crack: 0.5, crackF: 1300, mid: 0.9, knock: 1.5, knockF: 360 }), t, 0.5, p); }); } },
      sustain: { on: 'zone', fn(c) { const { V } = c; c.wide(V.runeHum(65.4, c.dur, { env: [[0, 0], [0.5, 1], [c.dur - 0.6, 0.85], [c.dur, 0]] }), 0, 0.2, 0.9); c.wide(V.wind(c.dur, { lo: 250, hi: 1100 }), 0, 0.18, 1); for (let i = 0; i < 4; i++) c.wide(V.stone(700 + i * 90, 0.6), 0.8 + i * c.dur / 5, 0.06, 0.8); } },
      tail: { on: 'end', len: 1.4, fn(c) { const { V } = c; [-0.6, 0.6, -0.3, 0.3].forEach((p, i) => c.put(V.stone(290 - i * 15, 0.35), i * 0.12, 0.3, p)); c.wide(V.rumble(0.8, { lo: 80, hi: 240 }), 0, 0.12, 0.6); } }
    } });

  R_('hagalaz', 'ᚺ 冰雹(Hagalaz)', 'card', { cards: 'ᚺ', text: '三顆冰雹依序砸同一處(6/8/12 點),第三顆削韌 ×2',
    idea: '冰雹符文在頭頂結凍(冰晶咔咔長出)→ 三顆冰雹落下,每顆先有下墜風聲,砸下一顆比一顆大:小冰塊碎 → 冰裂 → 第三顆重重砸碎冰面、碎冰嘩啦落地。',
    stages: {
      prep: { t0: 0, len: 0.6, fn(c) { const { V } = c; carve(c, 0, 92, 0.6); c.put(V.crystalGrow(0.3, { f: 2600, n: 8 }), 0.03, 0.3, 0); } },
      travel: { t0: 0, len: 1.2, fn(c) { const { V } = c; const H = c.tl.hits; (H.length ? H : [0.37, 0.65, 0.95]).slice(0, 3).forEach((t, i) => c.put(V.whoosh(0.24, { f0: 600, f1: 2200 + i * 400, q: 2.5, peak: 0.9 }), Math.max(0, t - 0.24), 0.18 + i * 0.06, 0)); } },
      impact: { on: 'hit', max: 3, g2: 1, len: 1.2, fn(c) { const { V } = c; c.put(V.iceCrystal(2400, { t60: 0.3 }), 0, 0.4, 0); c.put(V.impact({ w: 0.45, tone: 210, crackF: 3800, debris: 5, debrisF: 4200, mid: 0.5 }), 0, 0.6, 0); c.put(V.hail(0.35, 6), 0.01, 0.25, 0.3); } },
      sustain: { t0: 0, len: 1.6, fn(c) { const { V } = c; const t3 = (c.tl.hits[2] != null ? c.tl.hits[2] : 0.95); c.put(V.iceCrack(0.5), t3, 0.7, 0); c.put(V.impact({ w: 0.9, tone: 150, crackF: 3000, debris: 9, debrisF: 3800 }), t3, 0.7, 0); c.wide(V.hail(0.8, 14), t3 + 0.03, 0.3, 0.8); } }
    } });

  R_('isa', 'ᛁ 冰(Isa)', 'card', { cards: 'ᛁ', text: '寒冰射線 1 秒往前左右掃過,每 0.2 秒 3 點並減速(穿透)',
    idea: '冰晶棱鏡展開(玻璃般的叮)→ 一道細而尖的霜白射線持續 1 秒:高頻冰晶共鳴 + 冷氣嘶聲,跟著掃動左右移動 → 每次掃中結一層薄霜(細碎的冰晶)。',
    stages: {
      prep: { t0: 0, len: 0.6, fn(c) { const { V } = c; carve(c, 0, 104, 0.5); c.put(V.glass(1760, 0.5), 0, 0.35, 0); c.put(V.glass(2637, 0.4), 0.03, 0.2, 0.2); } },
      sustain: { t0: 0.01, len: 1.3, fn(c) { const { V, D } = c; const n = c.n(1.0); const ray = D.svf(D.pink(c.R, n), c.sr, 'bp', D.wander(c.R, c.sr, n, 5, 1600, 2600), 5); D.mul(ray, D.env(c.sr, n, [[0, 0], [0.02, 1], [0.9, 0.8], [1, 0]])); c.put(ray, 0, 0.16, t => -0.6 + 1.2 * Math.min(1, t)); const tone = D.mul(D.sine(c.sr, n, t => 659.3 * (1 + 0.004 * Math.sin(2 * Math.PI * 6 * t))), D.env(c.sr, n, [[0, 0], [0.04, 1], [0.92, 0.9], [1, 0]])); c.put(tone, 0, 0.06, t => -0.6 + 1.2 * Math.min(1, t)); c.wide(V.wind(1.0, { lo: 700, hi: 2000 }), 0, 0.16, 0.6); } },
      impact: { on: 'hit', g2: 0.85, len: 0.4, fn(c) { const { V } = c; c.put(V.iceCrystal(1900, { t60: 0.2 }), 0, 0.45, 0); c.put(V.impact({ w: 0.25, tone: 330, crackF: 2600, mid: 0.4, click: 0.5 }), 0, 0.45, 0); } },
      tail: { t0: 0.95, len: 1.2, fn(c) { const { V } = c; c.wide(V.sparkle(0.7, 18, { lo: 3500, hi: 8000, shape: u => 1 - u }), 0, 0.2, 0.8); } }
    } });

  R_('nauthiz', 'ᚾ 匱乏(Nauthiz)', 'card', { cards: 'ᚾ', text: '詛咒前方目標 5 秒,結束時炸開 14 點',
    idea: '缺口符文刻下(粗啞的石刮)→ 枯枝交叉爬上目標(乾枝劈啪、低沉的勒緊)→ 五秒間詛咒慢慢收緊(很低的心跳般脈動,一下比一下近)→ 從目標體內往外碎裂。',
    stages: {
      prep: { t0: 0, len: 1, fn(c) { const { V } = c; carve(c, 0, 69, 0.8); c.put(V.metalScrape(0.3, 420), 0.02, 0.12, 0); c.put(V.creak(0.5, { f: 120 }), 0.08, 0.4, 0); c.put(V.crackle(0.5, 40, { f: 1400 }), 0.08, 0.3, 0.1); } },
      sustain: { t0: 0.3, len: 4.8, fn(c) { const { V } = c; for (let i = 0; i < 6; i++) { const t = i * 0.78; c.put(V.drum(92 + i * 3, { size: 0.6, t60: 0.3 }), t, 0.12 + i * 0.03, 0); c.put(V.creak(0.25, { f: 180 + i * 15 }), t + 0.05, 0.1 + i * 0.02, 0); } c.wide(V.crackle(4.6, 6, { f: 1300, shape: u => 0.3 + u }), 0, 0.15, 0.4); } },
      impact: { on: 'hit', from: 1, len: 1.4, fn(c) { const { V } = c; c.put(V.impact({ w: 0.9, tone: 170, crackF: 1400, debris: 8, debrisF: 1800, knock: 1.4, subG: 0.5 }), 0, 0.8, 0); c.put(V.crackle(0.4, 110, { f: 1200, shape: u => Math.exp(-u * 5) }), 0, 0.5, 0); c.put(V.wood(260, { t60: 0.3 }), 0, 0.4, 0); c.wide(V.reverseSwell(V.stone(140, 0.4), 0.3), -0.3, 0.3, 0.4); } }
    } });

  R_('thurisaz', 'ᚦ 巨人(Thurisaz)', 'card', { cards: 'ᚦ', text: '前方一排地刺 15 點,頂得暈 0.6 秒',
    idea: '巨人石臂的重擊預告(很低的一記拳)→ 地面沿方向一節一節裂開,岩刺「咔、咔、咔」往前頂起(越遠越小聲)→ 怪被頂飛 → 落石與塵。',
    stages: {
      prep: { t0: 0, len: 0.7, fn(c) { const { V } = c; carve(c, 0, 73, 0.6); c.put(V.impact({ w: 1, tone: 95, crack: 0.5, crackF: 900, mid: 1.2, subG: 0.6 }), 0.0, 0.7, 0); } },
      release: { t0: 0.017, len: 1, fn(c) { const { V } = c; for (let i = 0; i < 5; i++) { const t = i * 0.05; c.put(V.stone(230 + i * 25, 0.25), t, 0.55 - i * 0.06, 0); c.put(V.crackle(0.12, 140, { f: 1300 }), t, 0.3, 0); } } },
      impact: { on: 'hit', g2: 0.7, len: 0.7, fn(c) { const { V } = c; c.put(V.impact({ w: 0.55, tone: 170, crackF: 1600, debris: 5, debrisF: 1900, mid: 1 }), 0, 0.6, 0); } },
      tail: { t0: 0.35, len: 1.3, fn(c) { const { V } = c; for (let i = 0; i < c.N(8); i++) c.put(V.stone(300 + c.R() * 500, 0.1), 0.05 + c.R() * 0.6, 0.18, (c.R() - 0.5) * 0.8); c.wide(V.rustle(0.8, { f: 1500, rate: 300 }), 0.1, 0.12, 0.5); } }
    } });

  R_('perthro', 'ᛈ 命運之杯(Perthro)', 'card', { cards: 'ᛈ', text: '施放另一張盧恩的單發技能',
    idea: '命運杯翻轉:木杯在石桌上滾一圈(木頭咕嚕)+ 符石在杯裡搖晃碰撞 → 杯口朝下「叩」→ 抽中的符文亮起(帶問號似的上揚兩音)→ 接著是那一招本來的聲音。',
    stages: {
      prep: { t0: 0, len: 0.9, fn(c) { const { V } = c; for (let i = 0; i < 6; i++) c.put(V.stone(700 + c.R() * 600, 0.08), 0.02 + i * 0.045 + c.R() * 0.01, 0.28, (c.R() - 0.5) * 0.4); c.put(V.wood(380, { t60: 0.22 }), 0.0, 0.4, 0); c.put(V.wood(300, { t60: 0.28 }), 0.3, 0.5, 0); c.put(V.runeHum(110, 0.5), 0.33, 0.2, 0); c.put(V.glass(mt(81), 0.5), 0.34, 0.2, 0); c.put(V.glass(mt(86), 0.6), 0.42, 0.2, 0); } },
      impact: { on: 'hit', g2: 0.7, len: 0.7, fn(c) { const { V } = c; c.put(V.impact({ w: 0.5, tone: 170, crackF: 1700, debris: 4, mid: 0.9 }), 0, 0.55, 0); } }
    } });

  R_('uruz', 'ᚢ 野牛(Uruz)', 'card', { cards: 'ᚢ', text: '霸體衝撞 18 點,路徑再震一次並推開兩側',
    idea: '野牛的鼻息與低吼 → 牛蹄刨地衝出(四記蹄聲加速)+ 身體劃開空氣 → 撞上:厚實的肉與角的悶撞 → 路徑再震:兩側掀起窄石浪(左右各一道)。',
    stages: {
      prep: { t0: 0, len: 0.6, fn(c) { const { V } = c; c.put(V.growl(0.4, { f: 80, size: 1.6, env: [[0, 0], [0.05, 1], [0.4, 0]] }), 0, 0.35, 0); [0, 0.05, 0.09, 0.12].forEach((t, i) => c.put(V.hoof({ f: 110 - i * 5 }), t, 0.4, i % 2 ? 0.2 : -0.2)); } },
      release: { on: 'dash', len: 0.6, fn(c) { const { V } = c; c.put(V.whoosh(0.32, { f0: 300, f1: 1400, peak: 0.6, body: 0.9 }), 0, 0.55, t => -0.3 + t * 2); } },
      impact: { on: 'hit', max: 2, g2: 0.75, len: 0.8, fn(c) { const { V } = c; c.put(V.impact({ w: 0.9, tone: 160, crackF: 1400, crack: 0.8, mid: 1.4, subG: 0.5, knock: 1.6, knockF: 380 }), 0, 0.8, 0); c.put(V.wood(300, { t60: 0.12 }), 0, 0.35, 0); c.put(V.growl(0.2, { f: 140, size: 1.1, env: [[0, 1], [0.2, 0]] }), 0, 0.25, 0); } },
      sustain: { on: 'hit', from: 0.4, max: 1, len: 1, fn(c) { const { V } = c; c.put(V.stone(300, 0.4), 0, 0.4, -0.7); c.put(V.stone(330, 0.4), 0.02, 0.4, 0.7); c.wide(V.crackle(0.4, 110, { f: 1200, shape: u => Math.exp(-u * 5) }), 0, 0.3, 0.9); c.wide(V.rumble(0.6, { lo: 80, hi: 260 }), 0, 0.25, 0.9); } }
    } });

  R_('kenaz', 'ᚲ 火炬(Kenaz)', 'card', { cards: 'ᚲ', text: '火球 15 點,打中後裂成 3 顆小火球',
    idea: '火炬點燃(「呼」)聚成燃芯火球 → 火球飛行:火舌的呼呼 + 燃芯的劈啪 → 命中爆開 → 裂成三顆:三個小的、音高不同的火焰呼嘯散開(左中右)→ 各自小爆。',
    stages: {
      prep: { t0: 0, len: 0.6, fn(c) { const { V } = c; carve(c, 0, 98, 0.5); c.put(V.ignite(0.35), 0, 0.55, 0); } },
      travel: { on: 'shot', cut: true, max: 2, g2: 0.6, fn(c) { const { V } = c; c.put(V.fireRoar(c.dur + 0.1, { intensity: 1.1, env: [[0, 0], [0.03, 1], [c.dur + 0.1, 0.8]] }), 0, 0.4, 0); c.put(V.crackle(c.dur + 0.1, 40, { f: 2400 }), 0, 0.25, 0); } },
      impact: { on: 'hit', max: 1, len: 1, fn(c) { const { V } = c; c.put(V.fireBlast(0.55, { subG: 0.4 }), 0, 0.75, 0); [-0.6, 0, 0.6].forEach((p, i) => c.put(V.whoosh(0.18, { f0: 900 + i * 300, f1: 2400 + i * 300, q: 2.2, peak: 0.3 }), 0.01, 0.25, p)); } },
      tail: { on: 'hit', from: 0.2, g2: 0.9, len: 0.7, fn(c) { const { V } = c; c.put(V.ignite(0.25), 0, 0.4, (c.R() - 0.5) * 0.9); c.put(V.crackle(0.3, 60, { f: 2200, shape: u => Math.exp(-u * 5) }), 0, 0.25, 0); } }
    } });

  R_('algiz', 'ᛉ 保護(Algiz)', 'card', { cards: 'ᛉ', text: '前方符文牆 4 秒,擋子彈、推回怪',
    idea: '鹿角符文伸展(木頭長出來的吱嘎、往上分岔)→ 石木屏障「咚」地立起,牆面嗡嗡發光 4 秒 → 收掉時木石裂開散落。',
    stages: {
      prep: { t0: 0, len: 0.8, fn(c) { const { V } = c; carve(c, 0, 87, 0.7); c.put(V.grow(0.45, { f: 180, leaf: 1800 }), 0.02, 0.45, 0); } },
      release: { t0: 0.18, len: 1.2, fn(c) { const { V } = c; c.put(V.impact({ w: 0.8, tone: 140, crackF: 1200, crack: 0.6, mid: 1.1 }), 0, 0.7, 0); c.put(V.wood(220, { t60: 0.4 }), 0, 0.45, -0.3); c.put(V.stone(180, 0.5), 0.01, 0.4, 0.3); } },
      sustain: { t0: 0.3, len: 4.3, fn(c) { const { V } = c; c.wide(V.runeHum(98, 3.8, { env: [[0, 0], [0.3, 1], [3.4, 0.8], [3.8, 0]] }), 0, 0.2, 0.7); c.wide(V.barrier(3.6, { f: 392 }), 0, 0.08, 0.8); } },
      tail: { t0: 4.1, len: 1.2, fn(c) { const { V } = c; c.put(V.creak(0.4, { f: 200 }), 0, 0.3, 0); for (let i = 0; i < 5; i++) c.put(V.stone(400 + c.R() * 300, 0.1), 0.1 + i * 0.07, 0.15, (c.R() - 0.5) * 0.8); } }
    } });

  R_('tiwaz', 'ᛏ 戰神(Tiwaz)', 'card', { cards: 'ᛏ', text: '前方重斬 35 點(擊破 ×1.5、超擊破 ×2)',
    idea: '符文鑄成長刃(鐵在砧上一敲、刃身嗡鳴)→ 一記有重量的前向弧斬:刀背厚重的風壓 + 刃口細的哨音 → 斬中:鐵切進去的「嚓」+ 低的悶衝。',
    stages: {
      prep: { t0: 0, len: 0.5, fn(c) { const { V } = c; c.put(V.metal(520, 0.6, { ratios: [1, 2.76, 5.4], lp: 7000 }), 0, 0.3, 0); } },
      release: { t0: 0, len: 0.5, fn(c) { const { V } = c; c.put(V.swordSwing(0.18, { size: 1.5 }), 0, 0.9, t => -0.6 + t * 6); } },
      impact: { on: 'hit', len: 0.9, fn(c) { const { V } = c; c.put(V.impact({ w: 0.9, tone: 140, crackF: 2400, crack: 1.1, mid: 1 }), 0, 0.85, 0); c.put(V.metal(780, 0.4, { ratios: [1, 2.43, 3.9, 5.6], lp: 7000 }), 0, 0.3, 0.1); } }
    } });

  R_('sowilo', 'ᛋ 太陽(Sowilo)', 'card', { cards: 'ᛋ', text: '三顆小太陽繞身 3 秒,怪一靠近就飛過去撞',
    idea: '三顆小太陽一顆顆點亮(三聲上揚的火焰「呼」與日冕的金屬泛音)→ 繞身時低低的太陽嗡鳴 → 一顆脫軌撞過去:火球呼嘯 + 小爆 → 時間到餘焰熄滅。',
    stages: {
      prep: { t0: 0, len: 0.8, fn(c) { const { V } = c; carve(c, 0, 98, 0.5); [0, 0.07, 0.14].forEach((t, i) => { c.put(V.ignite(0.25), t, 0.3, -0.5 + i * 0.5); c.put(V.glass(mt(79 + i * 4), 0.4), t + 0.02, 0.12, -0.5 + i * 0.5); }); } },
      sustain: { t0: 0.15, len: 3.2, fn(c) { const { V, D } = c; const n = c.n(2.9); const hum = D.mul(V.fireRoar(2.9, { intensity: 0.6 }), D.sine(c.sr, n, t => 0.7 + 0.3 * Math.sin(2 * Math.PI * 1.6 * t))); c.wide(hum, 0, 0.18, 0.8); c.wide(V.beamHum(2.9, 146.8, { stream: 0, env: [[0, 0], [0.3, 1], [2.6, 0.8], [2.9, 0]] }), 0, 0.07, 0.6); } },
      impact: { on: 'hit', g2: 0.85, len: 0.8, fn(c) { const { V } = c; c.put(V.whoosh(0.12, { f0: 900, f1: 2600, peak: 0.8 }), 0, 0.3, 0); c.put(V.fireBlast(0.3, { subG: 0.2 }), 0.02, 0.55, 0); } }
    } });

  R_('ansuz', 'ᚨ 信使(Ansuz)', 'card', { cards: 'ᚨ', text: '蓄力 0.35 秒後放出大風波 12 點,擊退 2.5 格',
    idea: '風羽聚向前方(四周的風往中間吸、羽毛拍動)→ 0.35 秒噴出壓縮風波:很飽滿的「轟」往前推 → 打中:風羽與沙塵打在身上 → 遠方風聲消散。',
    stages: {
      prep: { t0: 0, len: 0.6, fn(c) { const { V, D } = c; carve(c, 0, 110, 0.5); c.wide(V.reverseSwell(V.wind(0.6, { lo: 400, hi: 2000 }), 0.36), 0, 0.4, 0.9); c.put(V.wingFlaps(2, 0.12, { size: 0.5 }), 0.05, 0.2, 0); } },
      travel: { on: 'shot', cut: true, fn(c) { const { V } = c; c.wide(V.whoosh(c.dur + 0.2, { f0: 250, f1: 1600, peak: 0.15, body: 1 }), 0, 0.8, 0.5); c.put(V.wind(c.dur + 0.3, { lo: 600, hi: 2400 }), 0, 0.3, 0); } },
      impact: { on: 'hit', g2: 0.75, len: 0.7, fn(c) { const { V } = c; c.put(V.impact({ w: 0.5, tone: 180, crack: 0.3, mid: 1.2, click: 0.4 }), 0, 0.45, 0); c.put(V.rustle(0.3, { f: 2200, rate: 1200 }), 0, 0.35, 0.2); } }
    } });

  R_('raidho', 'ᚱ 旅行(Raidho)', 'card', { cards: 'ᚱ', text: '移動速度 +30%,3 秒',
    idea: '旅途輪印轉起來(木輪轉一圈的軋軋聲)→ 鞋底亮起:快而輕的三步腳步 + 一陣往前的風 → 加速期間一條很淡的風流跟著。',
    stages: {
      prep: { t0: 0, len: 0.7, fn(c) { const { V } = c; carve(c, 0, 117, 0.5); for (let i = 0; i < 5; i++) c.put(V.wood(420 + i * 30, { t60: 0.06 }), i * 0.04, 0.2, -0.3 + i * 0.15); [0.18, 0.26, 0.33].forEach((t, i) => c.put(V.hoof({ f: 220, dirt: 2600 }), t, 0.18, i % 2 ? 0.25 : -0.25)); c.wide(V.whoosh(0.45, { f0: 500, f1: 2600, peak: 0.4 }), 0.15, 0.45, 0.6); } },
      sustain: { t0: 0.5, len: 2.8, fn(c) { const { V } = c; c.wide(V.wind(2.5, { lo: 900, hi: 3000 }), 0, 0.08, 0.9); } }
    } });

  R_('gebo', 'ᚷ 禮物(Gebo)', 'card', { cards: 'ᚷ', text: '勾索 5 點,把目標拉近 3 格',
    idea: '雙環勾索甩出(繩子劃過空氣的咻 + 鐵勾碰撞)→ 勾住(鐵勾咬進去「喀」)→ 拉緊回收:繩索繃緊的嘎吱 + 目標被拖過地面的摩擦 → 落在身邊鬆開。',
    stages: {
      prep: { t0: 0, len: 0.4, fn(c) { const { V } = c; c.put(V.whoosh(0.15, { f0: 700, f1: 2200, q: 2.5, peak: 0.6 }), 0, 0.4, 0); c.put(V.chain(0.12, { rate: 60, f: 1500 }), 0, 0.25, 0); } },
      impact: { on: 'hit', len: 0.6, fn(c) { const { V } = c; c.put(V.metal(900, 0.15, { ratios: [1, 2.4, 3.9], lp: 5000 }), 0, 0.45, 0); c.put(V.impact({ w: 0.3, tone: 260, crackF: 3000, mid: 0.5 }), 0, 0.45, 0); } },
      sustain: { t0: 0.04, len: 0.9, fn(c) { const { V } = c; c.put(V.creak(0.35, { f: 380 }), 0, 0.45, 0); c.put(V.rustle(0.35, { f: 900, rate: 300 }), 0.02, 0.4, 0); c.put(V.chain(0.3, { rate: 30, f: 2000, taut: 0.33 }), 0.02, 0.25, 0); } }
    } });

  R_('wunjo', 'ᚹ 快樂(Wunjo)', 'card', { cards: 'ᚹ', text: '前方怪物原地發呆 1.5 秒',
    idea: '喜悅符文張開:一串輕快的豎琴小旋律往上 + 小羽片飄 → 怪頭上冒出迷糊圖記(俏皮的往下滑音、像打了個嗝)→ 1.5 秒後輕輕散開。',
    stages: {
      prep: { t0: 0, len: 1.2, fn(c) { const { V } = c; carve(c, 0, 131, 0.4); c.wide(V.harpGliss([55, 60, 64, 67, 72], 0.32), 0.02, 0.4, 0.6); c.put(V.wingFlaps(3, 0.08, { size: 0.3 }), 0.05, 0.1, 0); } },
      impact: { t0: 0.2, len: 1.3, fn(c) { const { V, D } = c; const n = c.n(0.35); const sl = D.mul(D.sine(c.sr, n, t => 900 * Math.exp(-t * 4) + 320), D.env(c.sr, n, [[0, 0], [0.02, 1], [0.35, 0]])); c.wide(sl, 0, 0.18, 0.5); c.put(V.celesta([69, 65], { gap: 0.12, t60: 0.6 }), 0.12, 0.22, 0); } },
      tail: { t0: 1.5, len: 1, fn(c) { const { V } = c; c.wide(V.sparkle(0.5, 14, { lo: 5500, hi: 9500, shape: u => 1 - u }), 0, 0.07, 0.8); } }
    } });

  R_('mannaz', 'ᛗ 人類(Mannaz)', 'card', { cards: 'ᛗ', text: '召喚分身吸引怪物(30 血,3 秒)',
    idea: '人形石雕從地面凝成:沙石往上聚的倒放、石塊接合「喀喀」、符文骨架亮起的低嗡 → 分身站著 3 秒(很輕的石頭呼吸)→ 消失時剝落成符文碎石。',
    stages: {
      prep: { t0: 0, len: 1.2, fn(c) { const { V } = c; carve(c, 0, 92, 0.6); c.wide(V.reverseSwell(V.rustle(0.6, { f: 1400, rate: 500 }), 0.45), 0, 0.4, 0.5); [0.4, 0.46, 0.53].forEach((t, i) => c.put(V.stone(260 + i * 60, 0.2), t, 0.35, (i - 1) * 0.2)); c.put(V.runeHum(98, 0.8), 0.45, 0.2, 0); } },
      sustain: { t0: 0.6, len: 2.6, fn(c) { const { V } = c; c.wide(V.runeHum(73.4, 2.4, { env: [[0, 0], [0.4, 0.6], [2, 0.5], [2.4, 0]] }), 0, 0.1, 0.4); } },
      tail: { t0: 3.0, len: 1.2, fn(c) { const { V } = c; for (let i = 0; i < c.N(9); i++) c.put(V.stone(350 + c.R() * 500, 0.08), c.R() * 0.5, 0.18, (c.R() - 0.5) * 0.6); c.put(V.runeHum(98, 0.5, { env: [[0, 1], [0.5, 0]] }), 0, 0.15, 0); } }
    } });

  R_('eihwaz', 'ᛇ 紅豆杉(Eihwaz)', 'card', { cards: 'ᛇ', text: '消耗 5% 生命,周圍 2.5 格 18 點暗傷,得 10 能量',
    idea: '紅豆杉根把生命絲線往內收(暗的往內吸、心跳一下)→ 根冠一次往外刺出:木根爆裂 + 暗紫的低衝擊環 → 能量光點一顆顆飛回身上(細的上揚叮)。',
    stages: {
      prep: { t0: 0, len: 0.5, fn(c) { const { V } = c; c.wide(V.reverseSwell(V.gong(110, 0.8, { lp: 2400 }), 0.25), 0, 0.3, 0.4); c.put(V.drum(60, { size: 0.7, t60: 0.3 }), 0.12, 0.2, 0); } },
      impact: { on: 'hit', max: 1, t0: 0, len: 1, fn(c) { const { V } = c; c.put(V.crackle(0.25, 160, { f: 1100, shape: u => Math.exp(-u * 8) }), 0, 0.5, 0); c.put(V.impact({ w: 0.8, tone: 110, crackF: 1100, mid: 1.2 }), 0, 0.7, 0); c.wide(V.shockwave(0.6, { f: 60 }), 0, 0.3, 0.7); c.put(V.creak(0.3, { f: 150 }), 0.02, 0.35, 0); } },
      tail: { t0: 0.25, len: 1, fn(c) { const { V } = c; [0, 0.06, 0.11, 0.15].forEach((t, i) => c.put(V.glass(mt(84 + i * 3), 0.25), t, 0.15, (i % 2 ? 0.3 : -0.3))); } }
    } });

  R_('ehwaz', 'ᛖ 馬(Ehwaz)', 'card', { cards: 'ᛖ', text: '向前瞬移 4 格',
    idea: '馬頭符文一閃:一聲短的馬嘶(很遠、空靈)→ 白馬影「咻」地穿過(風從左到右)→ 終點兩記蹄落揚塵。',
    stages: {
      prep: { t0: 0, len: 0.6, fn(c) { const { V } = c; c.put(V.screech(0.3, { f: 700, rough: 0.2 }), 0, 0.1, -0.2); c.wide(V.whoosh(0.22, { f0: 400, f1: 1900, peak: 0.5, body: 0.9 }), 0, 0.6, 0.4); } },
      impact: { t0: 0.16, len: 0.8, fn(c) { const { V } = c; c.put(V.hoof({ f: 115 }), 0, 0.5, -0.1); c.put(V.hoof({ f: 105 }), 0.07, 0.45, 0.1); c.put(V.rustle(0.35, { f: 1400, rate: 600 }), 0.02, 0.3, 0); } }
    } });

  R_('berkano', 'ᛒ 樺樹(Berkano)', 'card', { cards: 'ᛒ', text: '回復 10 點生命',
    idea: '樺樹嫩枝從腳邊舒展(很輕的木質生長聲 + 新葉沙沙)→ 葉脈光絲流回身上(溫暖的五聲鐘片往上,和聲是大三和弦)→ 花瓣散開。',
    stages: {
      prep: { t0: 0, len: 1, fn(c) { const { V } = c; c.put(V.grow(0.6, { f: 330, leaf: 1800 }), 0, 0.3, 0); } },
      release: { on: 'heal', len: 1.8, fn(c) { const { V } = c; c.wide(V.healChime({ root: 69, seq: [0, 4, 7, 12, 16] }), 0.05, 0.42, 0.6); c.wide(V.choir([64, 68, 71], 1.2, { vowel: 'ah', voices: 2, env: [[0, 0], [0.3, 0.6], [1.2, 0]], lp: 3600 }), 0.05, 0.12, 0.8); } }
    } });

  R_('dagaz', 'ᛞ 黎明(Dagaz)', 'card', { cards: 'ᛞ', text: '解除異常,並獲得 4 護盾',
    idea: '兩個三角拼成曙光符記(兩記清亮的石音)→ 由內往外掃除:一陣往外的明亮風 + 異常碎掉(玻璃細碎)→ 薄盾貼上(短的玻璃長音)。',
    stages: {
      prep: { t0: 0, len: 0.5, fn(c) { const { V } = c; c.put(V.stone(620, 0.25), 0, 0.3, -0.3); c.put(V.stone(830, 0.25), 0.06, 0.3, 0.3); } },
      release: { t0: 0.08, len: 0.8, fn(c) { const { V } = c; c.wide(V.swirl(0.4, { lo: 700, hi: 2600, q: 3 }), 0, 0.35, 0.8); c.put(V.glass(1480, 0.3), 0.05, 0.15, 0.3); c.put(V.glass(1760, 0.3), 0.08, 0.12, -0.3); } },
      sustain: { on: 'shield', t0: 0.1, len: 1.2, fn(c) { const { V } = c; c.wide(V.glass(784, 0.9), 0, 0.3, 0.6); c.wide(V.glass(1175, 0.7), 0.02, 0.18, 0.6); c.wide(V.wind(0.6, { lo: 900, hi: 2200 }), 0, 0.12, 0.8); } }
    } });

  /* ── 組合技 ── */
  R_('goldRain', '金幣雨', 'combo', { cards: '財富系', text: '3 秒金幣雨,每枚 10 點,另得 6 金幣',
    idea: '頭頂鑄幣符文雲層打開(厚的雲層低鳴 + 鍛錘兩敲)→ 3 秒裡金幣一枚枚落下:每次真的打中一個厚金幣「噹」(音高略有不同)、落地彈跳 → 最後獎勵金幣落進錢袋(嘩啦一聲)。',
    stages: {
      prep: { t0: 0, len: 1, fn(c) { const { V } = c; carve(c, 0, 98, 0.8); c.put(V.metal(440, 0.5, { ratios: D_COIN() }), 0, 0.35, -0.2); c.put(V.metal(554, 0.5, { ratios: D_COIN() }), 0.12, 0.35, 0.2); c.wide(V.rumble(0.8, { lo: 80, hi: 240 }), 0, 0.2, 0.9); } },
      sustain: { on: 'zone', fn(c) { const { V } = c; c.wide(V.coins(c.dur, Math.round(c.dur * 14), { f: 1500, lp: 5000 }), 0, 0.12, 1); } },
      impact: { on: 'hit', g2: 0.85, max: 12, len: 0.8, fn(c) { const { V } = c; c.put(V.metal(740 * (0.94 + c.R() * 0.12), 0.45, { ratios: D_COIN(), lp: 4200 }), 0, 0.5, (c.R() - 0.5) * 0.8); c.put(V.impact({ w: 0.25, tone: 300, crackF: 4000, mid: 0.3, click: 0.6 }), 0, 0.35, 0); } },
      tail: { on: 'end', len: 1.2, fn(c) { const { V } = c; c.put(V.coins(0.4, 12, { f: 1700, lp: 6000 }), 0, 0.3, 0); c.put(V.rustle(0.25, { f: 900, rate: 300 }), 0.25, 0.25, 0); } }
    } });

  R_('wealthField', '財富領域', 'combo', { cards: '財富+領土', text: '6 秒領域:金幣掉落 ×2,受傷 -20%',
    idea: '六塊界碑繞成一圈依序立起(石碑落地,一圈從左繞到右)→ 石面嵌入財富符文(每塊一聲金屬鑲嵌)→ 6 秒裡金色商道微微發光(溫暖的低和弦與偶爾的金幣叮)→ 到期界碑收束。',
    stages: {
      prep: { t0: 0, len: 0.6, fn(c) { carve(c, 0, 82, 0.9); } },
      release: { t0: 0.05, len: 1.6, fn(c) { const { V } = c; for (let i = 0; i < 6; i++) { const t = i * 0.08, p = Math.sin(i / 6 * Math.PI * 2) * 0.8; c.put(V.stone(170 + i * 12, 0.4), t, 0.4, p); c.put(V.coins(0.1, 1, { f: 1300, lp: 5000 }), t + 0.03, 0.14, p); } } },
      sustain: { on: 'zone', fn(c) { const { V } = c; c.wide(V.choir([36, 43, 48, 52], c.dur, { vowel: 'ah', voices: 3, env: [[0, 0], [0.8, 0.6], [c.dur - 0.8, 0.5], [c.dur, 0]], lp: 2000 }), 0, 0.18, 1); c.wide(V.coins(c.dur, Math.round(c.dur * 2.5), { f: 1700, lp: 6000 }), 0, 0.12, 1); c.wide(V.wind(c.dur, { lo: 300, hi: 1100 }), 0, 0.1, 1); } },
      tail: { on: 'end', len: 1.4, fn(c) { const { V } = c; for (let i = 0; i < 6; i++) c.put(V.stone(150 - i * 5, 0.3), i * 0.09, 0.25, Math.sin(i) * 0.7); } }
    } });

  R_('earthDomain', '大地的絕對領地', 'ult', { cards: '領土+巨人+保護', text: '80 點範圍傷害、暈眩 3 秒、無敵 2 秒', hits: [0],
    idea: '厚重石碑環立成祖地王座:地底的低鳴升上來、四塊巨碑同時砸下 → 中心岩盤先沉降(低到腳底發麻的下沉)再上抬(岩石擠壓的轟)→ 震波 80 點 → 無敵的守護光層(古老的合唱低音 2 秒)→ 暈眩的怪頭上的星星。',
    stages: {
      prep: { t0: 0, len: 0.4, fn(c) { const { V } = c; c.put(V.drum(62, { size: 1.4, t60: 0.8 }), 0, 0.35, 0); c.put(V.stone(320, 0.5), 0, 0.35, 0); c.wide(V.horn(110, 0.4, { env: [[0, 0.5], [0.05, 1], [0.4, 0]], voices: 3 }), 0, 0.35, 0.7); } },
      impact: { t0: 0, len: 2.6, fn(c) { const { V } = c; c.put(V.impact({ w: 2, tone: 170, crackF: 1300, crack: 1.4, debris: 16, debrisF: 1700, mid: 1.4, subG: 0.6, knock: 1.6, knockF: 330 }), 0, 1, 0); [-0.8, -0.3, 0.3, 0.8].forEach((p, i) => c.put(V.stone(140 + i * 15, 0.8), 0.01 + i * 0.012, 0.45, p)); c.wide(V.shockwave(1.4, { f: 42 }), 0, 0.16, 0.7); c.wide(V.rumble(2, { lo: 80, hi: 300 }), 0.05, 0.25, 0.8); c.put(V.creak(0.9, { f: 160 }), 0.3, 0.4, 0); c.wide(V.crackle(1.2, 90, { f: 1200, shape: u => Math.exp(-u * 3) }), 0.02, 0.4, 0.9); } },
      sustain: { t0: 0.15, len: 2.4, fn(c) { const { V } = c; c.wide(V.choir([36, 43, 48, 52], 2, { vowel: 'ah', voices: 3, env: [[0, 0], [0.3, 1], [1.6, 0.8], [2, 0]], lp: 2400 }), 0, 0.28, 1); c.wide(V.runeHum(110, 2, { env: [[0, 0], [0.2, 1], [1.8, 0.6], [2, 0]] }), 0, 0.2, 0.6); c.wide(V.sparkle(2.6, 6, { lo: 3500, hi: 6000 }), 0.3, 0.12, 1); } },
      tail: { t0: 1.6, len: 2.6, fn(c) { const { V } = c; c.wide(V.horn(55, 1.8, { env: [[0, 0], [0.4, 0.8], [1.8, 0]], voices: 3 }), 0, 0.3, 0.8); c.wide(V.horn(82.4, 1.6, { env: [[0, 0], [0.5, 0.6], [1.6, 0]] }), 0.1, 0.18, 0.8); } }
    } });

  R_('absZero', '絕對零度', 'combo', { cards: '冰系', text: '前方範圍凍結 2 秒', hits: [0],
    idea: '冰輪在前方扇面展開:冷氣急速擴散的嘶 + 地面一路結霜的劈啪往前跑 → 每隻怪被冰殼包住(冰晶咔咔合攏)→ 2 秒後冰殼裂開、解凍。',
    stages: {
      prep: { t0: 0, len: 0.5, fn(c) { const { V } = c; carve(c, 0, 92, 0.6); c.wide(V.reverseSwell(V.glass(1568, 0.8), 0.2), -0.2, 0.3, 0.5); } },
      release: { t0: 0, len: 1, fn(c) { const { V } = c; c.wide(V.whoosh(0.5, { f0: 900, f1: 2800, q: 1.2, peak: 0.15, body: 0.9 }), 0, 0.5, 0.9); c.wide(V.iceCrack(0.6), 0.02, 0.45, 0.8); } },
      impact: { on: 'hit', max: 1, len: 1.2, fn(c) { const { V } = c; for (let i = 0; i < 6; i++) c.put(V.iceCrystal(1100 + i * 160, { t60: 0.4 }), 0.02 + i * 0.03, 0.2, -0.6 + i * 0.24); c.put(V.impact({ w: 0.6, tone: 240, crackF: 4200, mid: 0.4, debris: 4 }), 0, 0.5, 0); c.wide(V.creak(0.6, { f: 500 }), 0.1, 0.2, 0.6); } },
      tail: { t0: 2.0, len: 1.4, fn(c) { const { V } = c; c.wide(V.iceCrack(0.5), 0, 0.25, 0.7); c.put(V.impact({ w: 0.4, tone: 260, crack: 0.3, mid: 0.6 }), 0, 0.3, 0); c.wide(V.hail(0.6, 12), 0.05, 0.12, 0.8); } }
    } });

  R_('frostSpike', '地刺冰霜', 'combo', { cards: '冰+巨人', text: '冰地刺 15 點,減速 50% 3 秒',
    idea: '地面裂縫先冒出冷霧(低的冷氣嘶)→ 棱柱冰刺一根根往前升起(冰石頂開的咔 + 冰晶的高音)→ 刺中 → 細霜附著。',
    stages: {
      prep: { t0: 0, len: 0.5, fn(c) { const { V } = c; c.put(V.wind(0.4, { lo: 300, hi: 900 }), 0, 0.3, 0); c.put(V.impact({ w: 0.6, tone: 140, crack: 0.3, mid: 1 }), 0, 0.4, 0); } },
      release: { t0: 0.017, len: 1, fn(c) { const { V } = c; for (let i = 0; i < 5; i++) { const t = i * 0.05; c.put(V.stone(300 + i * 30, 0.15), t, 0.35, 0); c.put(V.iceCrystal(1200 + i * 150, { t60: 0.3 }), t + 0.005, 0.24, (c.R() - 0.5) * 0.4); } } },
      impact: { on: 'hit', g2: 0.7, len: 0.7, fn(c) { const { V } = c; c.put(V.impact({ w: 0.5, tone: 210, crackF: 3600, debris: 4, debrisF: 4000, mid: 0.7 }), 0, 0.55, 0); c.put(V.iceCrack(0.25), 0, 0.3, 0); } },
      tail: { t0: 0.35, len: 1, fn(c) { const { V } = c; c.wide(V.sparkle(0.6, 16, { lo: 5500, hi: 9000, shape: u => 1 - u }), 0, 0.08, 0.6); } }
    } });

  R_('blizzard', '末日寒冬暴風雪', 'ult', { cards: '冰系大招', text: '暴風雪每秒 12 點 5 秒,敵人受傷 +40%',
    idea: '冰晶風眼成形:北風的號角(很低的長號)+ 四周的風往中間捲 → 5 秒持續風暴:旋轉的風(左右來回)+ 冰雹顆粒 → 每秒一次:冰痕切過(冰裂 + 冰晶)→ 風暴散去,只剩飄雪。',
    stages: {
      prep: { t0: 0, len: 1.2, fn(c) { const { V } = c; c.wide(V.horn(61.7, 1.1, { env: [[0, 0], [0.2, 1], [1.1, 0]], voices: 3, scoop: 0.06 }), 0, 0.35, 0.8); c.wide(V.reverseSwell(V.wind(0.9, { lo: 300, hi: 2000 }), 0.5), 0, 0.5, 1); c.put(V.drum(49, { size: 1.5, t60: 0.9 }), 0, 0.35, 0); } },
      sustain: { on: 'zone', fn(c) { const { V, D } = c; const n = c.n(c.dur); const w = V.wind(c.dur, { lo: 350, hi: 2600 }); D.mul(w, D.env(c.sr, n, [[0, 0], [0.4, 1], [c.dur - 0.6, 0.9], [c.dur, 0]])); c.put(w, 0, 0.45, t => 0.7 * Math.sin(t * 2.2)); c.wide(V.hail(c.dur, Math.round(c.dur * 20)), 0.2, 0.18, 1); c.wide(V.rumble(c.dur, { lo: 45, hi: 140 }), 0, 0.2, 0.8); } },
      impact: { on: 'hit', g2: 0.85, len: 0.8, fn(c) { const { V } = c; c.wide(V.iceCrack(0.35), 0, 0.5, 0.6); c.put(V.impact({ w: 0.7, tone: 220, crackF: 3800, debris: 6, debrisF: 4500, mid: 0.6 }), 0, 0.55, 0); c.wide(V.iceCrystal(2200, { t60: 0.4 }), 0.01, 0.25, 0.5); } },
      tail: { on: 'end', len: 2.4, fn(c) { const { V } = c; c.wide(V.wind(1.8, { lo: 600, hi: 2000 }), 0, 0.2, 1); c.wide(V.sparkle(2, 8, { lo: 3000, hi: 7000, shape: u => 1 - u }), 0.1, 0.15, 1); } }
    } });

  R_('fateSpikes', '命運突刺暴劫', 'ult', { cards: '命運之杯+巨人', text: '八方地刺 12 → 外圈 12 → 中心巨刺 40 擊飛',
    idea: '命運的三下戰鼓(每段一下)→ 第一段:八方符文尖刺一圈破土(八個方向依序左右繞)→ 第二段:外圈收攏(岩石往內擠的刮)→ 第三段:中心巨刺迸出(最重的一擊 + 岩柱長出來的低吼)→ 怪被擊飛落地。',
    stages: {
      prep: { t0: 0, len: 0.4, fn(c) { const { V } = c; c.put(V.drum(55, { size: 1.4, t60: 0.7 }), 0, 0.5, 0); carve(c, 0, 73, 1); } },
      release: { t0: 0.03, len: 0.6, fn(c) { const { V } = c; for (let i = 0; i < 8; i++) { const p = Math.sin(i / 8 * Math.PI * 2) * 0.9; c.put(V.stone(260 + i * 20, 0.2), i * 0.012, 0.32, p); c.put(V.crackle(0.08, 200, { f: 1500 }), i * 0.012, 0.2, p); } } },
      travel: { t0: 0.3, len: 0.7, fn(c) { const { V } = c; c.put(V.drum(58, { size: 1.3, t60: 0.6 }), 0, 0.45, 0); c.wide(V.metalScrape(0.3, 300), 0.02, 0.3, 0.9); c.wide(V.rumble(0.4, { lo: 60, hi: 220 }), 0, 0.3, 0.9); } },
      impact: { t0: 0.4, len: 2.2, fn(c) { const { V } = c; c.put(V.drum(49, { size: 1.6, t60: 1 }), -0.02, 0.55, 0); c.put(V.impact({ w: 1.7, tone: 170, crackF: 1500, crack: 1.4, debris: 14, debrisF: 1900, mid: 1.5, subG: 0.6 }), 0, 1, 0); c.put(V.stone(260, 1), 0, 0.5, 0); c.put(V.creak(0.6, { f: 150 }), 0.05, 0.5, 0); c.wide(V.crackle(0.6, 120, { f: 1300, shape: u => Math.exp(-u * 4) }), 0, 0.35, 0.8); c.wide(V.shockwave(1.1, { f: 45 }), 0, 0.22, 0.6); } },
      sustain: { on: 'hit', until: 0.35, g2: 0.8, len: 0.6, fn(c) { const { V } = c; c.put(V.impact({ w: 0.5, tone: 190, crackF: 1700, debris: 3, mid: 0.8 }), 0, 0.5, (c.R() - 0.5) * 0.6); } },
      tail: { t0: 1, len: 2, fn(c) { const { V } = c; for (let i = 0; i < c.N(10); i++) c.put(V.stone(300 + c.R() * 600, 0.12), c.R() * 1, 0.2, (c.R() - 0.5) * 0.9); c.wide(V.horn(55, 1.4, { env: [[0, 0], [0.3, 0.7], [1.4, 0]], voices: 3 }), 0.1, 0.22, 0.8); } }
    } });

  R_('fireChariot', '烈火戰車', 'combo', { cards: '火炬+野牛', text: '衝撞 30 點,路徑燃燒每秒 8 點 3 秒',
    idea: '輪軸轉起來(鐵輪滾過石地的隆隆 + 火焰竄上車身)→ 戰車貼著玩家衝出:馬蹄、車輪與火焰一起往前 → 撞上:木頭與鐵的大撞 → 雙輪留下灼熱車轍(燒焦的嘶嘶與劈啪,3 秒後熄)。',
    stages: {
      prep: { t0: 0, len: 0.4, fn(c) { const { V } = c; c.put(V.ignite(0.3), 0, 0.5, 0); c.put(V.gears(0.3, 14, { f: 300 }), 0, 0.3, 0); } },
      release: { on: 'dash', len: 0.9, fn(c) { const { V } = c; c.wide(V.rumble(0.5, { lo: 60, hi: 260 }), 0, 0.5, 0.6); c.put(V.fireRoar(0.5, { intensity: 1.2, env: [[0, 0], [0.04, 1], [0.5, 0]] }), 0, 0.45, t => -0.4 + t * 2); [0, 0.07, 0.13, 0.19, 0.25].forEach((t, i) => c.put(V.hoof({ f: 115 }), t, 0.3, i % 2 ? 0.2 : -0.2)); } },
      impact: { on: 'hit', max: 3, g2: 0.6, len: 1, fn(c) { const { V } = c; c.put(V.impact({ w: 1.1, tone: 140, crackF: 1500, crack: 0.9, debris: 8, mid: 1.2 }), 0, 0.85, 0); c.put(V.wood(180, { t60: 0.3 }), 0, 0.35, 0); c.put(V.ignite(0.3), 0.01, 0.35, 0); } },
      sustain: { on: 'zone', max: 1, fn(c) { const { V } = c; c.wide(V.fireRoar(c.dur, { intensity: 0.6, env: [[0, 0], [0.2, 1], [c.dur - 0.5, 0.6], [c.dur, 0]] }), 0, 0.2, 0.9); c.wide(V.crackle(c.dur, 30, { f: 1800 }), 0, 0.25, 1); c.wide(V.fizz(c.dur), 0, 0.08, 0.7); } }
    } });

  R_('sunShield', '曜日護盾', 'combo', { cards: '太陽+保護', text: '擋 1 次傷害,周圍怪物致盲 2 秒',
    idea: '圓盾舉起(青銅盾的厚重金屬聲)→ 中心曜日輪亮起:一閃強光(明亮的和弦 + 金屬日冕)→ 周圍的怪被閃到(短的往外光爆)→ 盾持續發著低溫暖光。',
    stages: {
      prep: { t0: 0, len: 0.6, fn(c) { const { V } = c; c.put(V.metal(260, 0.8, { ratios: [1, 1.59, 2.14, 2.3, 2.65], lp: 6000 }), 0, 0.45, 0); } },
      release: { t0: 0.05, len: 1.6, fn(c) { const { V } = c; c.wide(V.choir([55, 59, 62, 67], 1.2, { vowel: 'ah', voices: 2, env: [[0, 0], [0.05, 1], [1.2, 0]], lp: 3200 }), 0, 0.3, 0.9); c.wide(V.gong(220, 1.2, { lp: 3600 }), 0, 0.18, 0.7); c.wide(V.shockwave(0.5, { f: 80 }), 0, 0.25, 0.8); c.wide(V.sparkle(0.8, 20, { lo: 5200, hi: 9000, shape: u => 1 - u }), 0, 0.08, 1); } },
      sustain: { t0: 0.5, len: 2.2, fn(c) { const { V } = c; c.wide(V.barrier(1.8, { f: 523 }), 0, 0.08, 0.7); } }
    } });

  R_('berserk', '戰神狂暴怒火', 'ult', { cards: '戰神系大招', text: '6 秒:攻擊 +70%、移速 +30%、霸體',
    idea: '戰神覺醒:三記越來越快的戰鼓 + 戰士的怒吼(低沉的人聲咆哮)→ 符文鎧覆身:鐵甲一片片扣上(金屬鏗鏘由下往上)+ 火披風「轟」地燃起 → 6 秒裡心跳般的戰鼓脈動與披風的火聲低低跟著 → 鎧紋退去。',
    stages: {
      prep: { t0: 0, len: 0.9, fn(c) { const { V } = c; [0, 0.22, 0.38, 0.5, 0.58].forEach((t, i) => c.put(V.drum(52 + i, { size: 1.3, t60: 0.6 }), t, 0.35 + i * 0.05, i % 2 ? 0.2 : -0.2)); c.wide(V.horn(73.4, 0.8, { env: [[0, 0], [0.5, 1], [0.8, 0]], voices: 3 }), 0, 0.3, 0.8); } },
      release: { t0: 0.6, len: 1.6, fn(c) { const { V } = c; c.put(V.roar(0.9, { f: 110, size: 1.2 }), 0, 0.5, 0); for (let i = 0; i < 6; i++) c.put(V.metal(420 + i * 90, 0.25, { ratios: [1, 2.4, 3.9, 5.3] }), 0.05 + i * 0.05, 0.22, (i % 2 ? 0.4 : -0.4)); c.wide(V.ignite(0.6), 0.32, 0.55, 0.8); c.wide(V.fireRoar(0.8, { intensity: 1.2 }), 0.35, 0.35, 0.9); } },
      sustain: { t0: 1.2, len: 5.2, fn(c) { const { V } = c; for (let i = 0; i < 8; i++) { c.put(V.drum(55, { size: 1, t60: 0.35 }), i * 0.6, 0.18, 0); c.put(V.drum(55, { size: 1, t60: 0.3 }), i * 0.6 + 0.16, 0.12, 0); } c.wide(V.fireRoar(4.8, { intensity: 0.5, env: [[0, 0], [0.4, 1], [4.4, 0.7], [4.8, 0]] }), 0, 0.12, 1); } },
      tail: { t0: 6, len: 1.8, fn(c) { const { V } = c; for (let i = 0; i < 6; i++) c.put(V.metal(800 - i * 60, 0.2, { ratios: [1, 2.4, 3.9] }), i * 0.06, 0.12, (i % 2 ? 0.4 : -0.4)); c.wide(V.horn(73.4, 1.2, { env: [[0, 0], [0.2, 0.5], [1.2, 0]] }), 0.1, 0.16, 0.8); } }
    } });

  R_('windTrail', '風之軌跡', 'combo', { cards: '信使+旅行', text: '4 秒移速 +40%,每 0.5 秒推開周圍怪物',
    idea: '風符編成羽流(羽毛拍動 + 往前的風)→ 4 秒裡跟著跑的風聲 → 每 0.5 秒一次推擊:一圈短促的「呼」往外推(輕重交替,像呼吸)。',
    stages: {
      prep: { t0: 0, len: 0.8, fn(c) { const { V } = c; carve(c, 0, 117, 0.5); c.put(V.wingFlaps(3, 0.07, { size: 0.5 }), 0, 0.3, 0); c.wide(V.whoosh(0.5, { f0: 400, f1: 1900, peak: 0.5, body: 0.9 }), 0.05, 0.4, 0.7); } },
      sustain: { t0: 0.1, len: 4.4, fn(c) { const { V } = c; c.wide(V.wind(4, { lo: 500, hi: 1800 }), 0, 0.13, 1); } },
      impact: { t0: 0, len: 4.6, fn(c) { const { V } = c; for (let k = 0; k < 8; k++) c.wide(V.whoosh(0.22, { f0: 350, f1: 1300, peak: 0.25, body: 1 }), 0.017 + k * 0.5165, k % 2 ? 0.22 : 0.3, 0.9); } }
    } });

  R_('stormSym', '連鎖風暴交響曲', 'ult', { cards: '風暴系大招', text: '三道閃電依序落下(35/45/60 點),各自連鎖彈跳',
    idea: '三束雷雲蓄電(雲層裡的低滾雷 + 電荷的嗡嗡越來越大)→ 第一道纖細的雷(高、乾)→ 第二道分叉(兩聲裂)→ 第三道主雷最飽滿(近雷的爆裂 + 長長的滾雷)→ 每道雷都沿著真的目標跳鏈(電弧「滋」一路跳)。',
    stages: {
      prep: { t0: 0, len: 0.8, fn(c) { const { V } = c; c.wide(V.thunder(0.8, { size: 2, roll: 1 }), 0, 0.18, 1); c.wide(V.zap(0.4, { f: 1800, hum: 70 }), 0, 0.12, 0.6); } },
      impact: { t0: 0, len: 3, fn(c) { const { V } = c; const H = c.tl.hits.length ? c.tl.hits : [0.02, 0.32, 0.63]; const T3 = [H[0], H.find(t => t > 0.2) || 0.32, H.find(t => t > 0.5) || 0.63]; c.put(V.thunder(0.9, { size: 0.6, roll: 0.4 }), T3[0], 0.55, -0.3); c.put(V.thunder(1.2, { size: 0.9, roll: 0.6 }), T3[1], 0.7, 0.3); c.put(V.thunder(0.04, {}), T3[1] + 0.03, 0.4, -0.2); c.put(V.thunder(2.2, { size: 1.6, roll: 1 }), T3[2], 1, 0); c.put(V.impact({ w: 1.4, tone: 140, crackF: 3000, mid: 1, subG: 0.7 }), T3[2], 0.6, 0); } },
      travel: { on: 'hit', g2: 0.6, max: 14, len: 0.5, fn(c) { const { V } = c; c.put(V.zap(0.12, { f: 2600, sparks: 90 }), 0, 0.35, (c.R() - 0.5) * 0.9); } },
      tail: { t0: 1.2, len: 2.6, fn(c) { const { V } = c; c.wide(V.thunder(2.4, { size: 2.4, roll: 1 }), 0, 0.25, 1); } }
    } });

  R_('giantChain', '巨人的枷鎖', 'combo', { cards: '巨人+匱乏', text: '一排地刺 18 點,被刺中的怪攻擊力減半 4 秒',
    idea: '地刺成列升起(石刺一節節頂起)→ 巨人的鐵鏈從上方垂下、纏在被刺中的怪身上(沉重的鐵鏈嘩啦、最後一下拉緊「錚」)→ 弱攻符記掛上(低的鎖扣聲)。',
    stages: {
      prep: { t0: 0, len: 0.5, fn(c) { const { V } = c; carve(c, 0, 69, 0.7); } },
      release: { t0: 0.017, len: 0.9, fn(c) { const { V } = c; for (let i = 0; i < 5; i++) { c.put(V.stone(240 + i * 25, 0.22), i * 0.05, 0.45 - i * 0.05, 0); c.put(V.crackle(0.1, 140, { f: 1300 }), i * 0.05, 0.25, 0); } } },
      impact: { on: 'hit', g2: 0.7, len: 0.6, fn(c) { const { V } = c; c.put(V.impact({ w: 0.55, tone: 170, crackF: 1600, debris: 4, mid: 1 }), 0, 0.55, 0); } },
      sustain: { t0: 0.25, len: 1.4, fn(c) { const { V } = c; c.wide(V.chain(0.6, { rate: 70, f: 1300, taut: 0.55, shape: u => 1 - u * 0.5 }), 0, 0.55, 0.7); c.put(V.metal(240, 0.5, { ratios: [1, 2.6, 4.3] }), 0.6, 0.3, 0); } }
    } });

  R_('joyGift', '歡愉的饋贈', 'combo', { cards: '快樂+禮物', text: '旋風把怪吸到中間,接著 10 點並發呆 2 秒',
    idea: '風羽絲帶旋起來:往中間捲的旋風(由外往內、左右繞)+ 絲帶飄動 → 0.7 秒中心綻開禮物符文:一聲喜悅的和弦爆開(豎琴往上刷 + 小鐘)→ 怪頭上一串迷糊小音。',
    stages: {
      prep: { t0: 0, len: 0.9, fn(c) { const { V } = c; c.put(V.wind(0.8, { lo: 500, hi: 2400 }), 0, 0.45, t => Math.sin(t * 14) * 0.7); c.wide(V.swirl(0.75, { lo: 400, hi: 2600, q: 3, down: false }), 0, 0.3, 0.8); } },
      impact: { on: 'hit', max: 1, len: 1.6, fn(c) { const { V } = c; c.put(V.impact({ w: 0.5, tone: 220, crack: 0.3, mid: 0.8 }), 0, 0.5, 0); c.wide(V.harpGliss([55, 60, 64, 67, 72, 76, 79], 0.3), 0, 0.45, 0.8); c.wide(V.celesta([72, 76, 79], { gap: 0.06 }), 0.02, 0.3, 0.6); } },
      tail: { t0: 0.95, len: 2, fn(c) { const { V } = c; c.put(V.celesta([74, 71, 74, 70], { gap: 0.15, t60: 0.5 }), 0, 0.15, 0); } }
    } });

  R_('dawnCycle', '破曉輪迴', 'combo', { cards: '紅豆杉+黎明', text: '消耗 5% 生命:周圍 3 格 30 點聖傷、解除異常、得 15 護盾與 20 能量', hits: [0],
    idea: '生命光絲收向紅豆杉根(暗的往內吸)→ 根冠迸出晨曦環:木根爆開 + 明亮的聖光和弦一起往外推 → 聖擊 30 點(明亮的衝擊)→ 異常碎掉、護盾貼上、能量光點回流(三種不同的小聲音依序)。',
    stages: {
      prep: { t0: 0, len: 0.4, fn(c) { const { V } = c; c.wide(V.reverseSwell(V.gong(98, 0.8, { lp: 2400 }), 0.2), 0, 0.3, 0.5); } },
      impact: { t0: 0, len: 1.4, fn(c) { const { V } = c; c.put(V.impact({ w: 0.9, tone: 170, crackF: 1600, mid: 1.1 }), 0, 0.75, 0); c.put(V.crackle(0.2, 150, { f: 1200 }), 0, 0.35, 0); c.wide(V.choir([64, 68, 71, 76], 1, { vowel: 'ah', voices: 2, env: [[0, 0], [0.03, 1], [1, 0]], lp: 5500 }), 0, 0.35, 1); c.wide(V.shockwave(0.6, { f: 70 }), 0, 0.25, 0.8); } },
      sustain: { t0: 0.12, len: 1.4, fn(c) { const { V } = c; c.put(V.crackle(0.12, 200, { f: 5200 }), 0, 0.18, 0); c.wide(V.barrier(0.5, { f: 659 }), 0.12, 0.2, 0.6); [0.3, 0.36, 0.41].forEach((t, i) => c.put(V.glass(mt(88 + i * 3), 0.25), t, 0.12, i % 2 ? 0.3 : -0.3)); } }
    } });

  R_('whiteHorse', '白馬躍遷', 'combo', { cards: '馬+樺樹', text: '躍向前方 4 格、回 15 血,落地震暈周圍 1 秒(14 點)',
    idea: '白馬嘶鳴(明亮、遠遠的)→ 起跳:強力的一蹬 + 鬃毛與風 → 0.38 秒落地:四蹄重重落下、地面短波 → 治癒葉光回身(溫暖鐘片)。',
    stages: {
      prep: { t0: 0, len: 0.5, fn(c) { const { V } = c; c.put(V.screech(0.4, { f: 1100, rough: 0.15 }), 0, 0.16, 0); c.put(V.hoof({ f: 100 }), 0, 0.45, 0); } },
      release: { on: 'dash', len: 0.6, fn(c) { const { V } = c; c.wide(V.whoosh(0.38, { f0: 400, f1: 2400, peak: 0.6 }), 0, 0.6, 0.6); } },
      impact: { on: 'hit', max: 1, len: 1.1, fn(c) { const { V } = c; [0, 0.03, 0.06, 0.08].forEach((t, i) => c.put(V.hoof({ f: 95 + i * 4 }), t, 0.45, i % 2 ? 0.2 : -0.2)); c.put(V.impact({ w: 0.8, tone: 140, crack: 0.4, mid: 1.2 }), 0, 0.6, 0); c.wide(V.shockwave(0.5, { f: 70 }), 0, 0.25, 0.8); } },
      tail: { on: 'hit', max: 1, t0: 0.05, len: 1.8, fn(c) { const { V } = c; c.wide(V.healChime({ root: 79, seq: [0, 4, 7, 12] }), 0, 0.35, 0.6); } }
    } });

  R_('nirvana', '世界樹之涅槃', 'ult', { cards: '樺樹+紅豆杉+黎明', text: '生命全滿,全場怪物 50 點神聖傷害', hits: [0],
    idea: '世界樹從籽核展開:木頭往上長的低沉吱嘎 + 樹冠萬葉沙沙(由下往上、越來越寬)+ 古老合唱升起 → 全場神聖葉光落下(每隻怪一顆明亮的鐘聲)→ 生命回流(大的治癒和弦)→ 巨樹化為細葉飄散。',
    stages: {
      prep: { t0: 0, len: 1.2, fn(c) { const { V } = c; c.wide(V.grow(1, { f: 90, leaf: 2400 }), 0, 0.5, 0.9); c.wide(V.choir([48, 55, 60, 64, 67], 1.1, { vowel: 'ah', voices: 3, env: [[0, 0], [0.9, 1], [1.1, 0.8]], lp: 4800 }), 0, 0.3, 1); } },
      impact: { t0: 0, len: 2.8, fn(c) { const { V } = c; c.put(V.impact({ w: 1.4, tone: 170, crackF: 1500, mid: 1, subG: 0.6 }), 0, 0.7, 0); for (let i = 0; i < 6; i++) c.put(V.bell(mt(72 + [0, 4, 7, 12, 16, 19][i]), 1.6, { lp: 7000 }), 0.02 + i * 0.05, 0.25, -0.75 + i * 0.3); c.wide(V.rustle(1.6, { f: 2000, rate: 1500 }), 0, 0.3, 1); c.wide(V.shockwave(1, { f: 55 }), 0, 0.25, 0.8); } },
      sustain: { on: 'heal', max: 1, len: 2.6, fn(c) { const { V } = c; c.wide(V.choir([60, 64, 67, 72], 2.2, { vowel: 'ah', voices: 3, env: [[0, 0], [0.2, 1], [2.2, 0]], lp: 5500 }), 0, 0.4, 1); c.wide(V.healChime({ root: 72, seq: [0, 4, 7, 12, 16, 19] }), 0.05, 0.4, 0.8); } },
      tail: { t0: 1.6, len: 2.6, fn(c) { const { V } = c; c.wide(V.rustle(2.2, { f: 2200, rate: 400, env: [[0, 1], [2.2, 0]] }), 0, 0.25, 1); c.wide(V.harpGliss([48, 55, 60, 64, 67], 0.5), 0.1, 0.22, 0.6); } }
    } });

  if (typeof module !== 'undefined' && module.exports) module.exports = true;
})(typeof self !== 'undefined' ? self : this);
