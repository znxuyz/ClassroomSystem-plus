/* ============================================
   pro/designs-alchemy.js:鍊金 38 招(大業·鉛化金、紅化大成在 designs.js)
   ────────────────────────────────────────────
   流派共同語言:實驗室。玻璃瓶(每一招自己的瓶子音高)、軟木塞、倒液體、冒泡、
   晶體生長、金屬(鉛重、錫薄、鐵屑碎、銅暖、汞流、銀冷、金亮)、化學反應的嘶與熱。
============================================ */
(function (root) {
  'use strict';
  const DS = (typeof SfxDesigns !== 'undefined') ? SfxDesigns : require('./designs.js');
  const mt = DS.mt;
  const A_ = (id, name, kind, o) => DS.add(Object.assign({ id, name, school: 'alchemy', kind, target: kind === 'ult' ? -12.5 : kind === 'combo' ? -14 : -16 }, o));
  // 玻璃瓶:兩聲玻璃輕碰 + 軟木塞「啵」
  const vial = (c, t, m, g, cork) => { const { V } = c; c.put(V.glass(mt(m), 0.35), t, 0.18 * g, -0.15); c.put(V.glass(mt(m + 7), 0.3), t + 0.04, 0.12 * g, 0.15); if (cork !== false) c.put(V.impact({ w: 0.15, tone: 380, crack: 0, mid: 0.4, knock: 0.6, knockF: 700, click: 0.4 }), t + 0.08, 0.2 * g, 0); };

  /* ── 物質與金屬 ── */
  A_('sulfur', '硫 焚魂硫', 'card', { cards: 'Sulfur', text: '硫磺火彈:鎖定處爆炸 22 點,留下 2 秒火焰',
    idea: '玻璃硫瓶一搖(礦粒在瓶裡滾)→ 擲出、破瓶:玻璃碎 + 黃色硫火「轟」→ 兩秒低矮殘火(硫的嘶嘶、比一般火更刺鼻的細劈啪)。',
    stages: {
      prep: { t0: 0, len: 0.4, fn(c) { const { V } = c; vial(c, 0, 70, 1, false); c.put(V.hail(0.2, 10, { f: 2400 }), 0, 0.12, 0); } },
      impact: { on: 'hit', max: 1, len: 1.2, fn(c) { const { V } = c; c.put(V.iceCrack(0.2), 0, 0.25, 0); c.put(V.fireBlast(0.6, { subG: 0.25 }), 0, 0.7, 0); } },
      sustain: { on: 'zone', fn(c) { const { V } = c; c.wide(V.fireRoar(c.dur, { intensity: 0.4 }), 0, 0.18, 0.6); c.wide(V.fizz(c.dur, { shape: u => 1 - u * 0.6 }), 0, 0.08, 0.6); } },
      tail: { on: 'tick', g2: 1, len: 0.4, fn(c) { const { V } = c; c.put(V.ignite(0.15), 0, 0.15, (c.R() - 0.5) * 0.6); } }
    } });

  A_('azoth', '汞 靈汞', 'card', { cards: 'Azoth', text: '三發高速汞珠各 10 點,每發可再穿 1 隻',
    idea: '坩堝裡的銀汞裂成三顆液滴(液態金屬「咕嚕」一聲分開)→ 三顆汞珠高速飛出(很細的金屬液呼嘯,一左一中一右)→ 穿透:液態金屬濺開的「啪」(濕的、亮的)。',
    stages: {
      prep: { t0: 0, len: 0.4, fn(c) { const { V } = c; vial(c, 0, 74, 0.8, false); c.put(V.bubbles(0.15, 60, { lo: 300, hi: 900 }), 0, 0.25, 0); } },
      travel: { on: 'shot', cut: true, max: 3, g2: 1, fn(c) { const { V } = c; c.put(V.whoosh(Math.min(0.4, c.dur + 0.05), { f0: 900, f1: 2600, q: 2.5, peak: 0.3 }), 0, 0.18, (c.R() - 0.5) * 1.2); } },
      impact: { on: 'hit', g2: 1, len: 0.5, fn(c) { const { V } = c; c.put(V.impact({ w: 0.3, tone: 260, crackF: 2500, crack: 0.7, mid: 0.6 }), 0, 0.4, (c.R() - 0.5) * 0.8); c.put(V.splash(0.18), 0, 0.2, 0); c.put(V.metal(1700, 0.15, { ratios: [1, 2.4, 3.9], lp: 5500 }), 0, 0.08, 0); } }
    } });

  A_('salt', '鹽 結晶鹽', 'card', { cards: 'Salt', text: '鹽晶護殼 14 護盾,身邊 2 格鹽圈 3 秒減速',
    idea: '鹽粒灑下(乾燥的顆粒沙沙)→ 六角晶體一片片長出包住身體(晶體生長的細脆,由下往上)→ 鹽圈 3 秒:地上晶析的極輕喀喀 → 散開。',
    stages: {
      prep: { t0: 0, len: 0.5, fn(c) { const { V } = c; vial(c, 0, 76, 0.7, false); c.put(V.hail(0.3, 25, { f: 6500 }), 0.02, 0.06, 0); c.put(V.rustle(0.3, { f: 1400, rate: 1500 }), 0, 0.14, 0); } },
      release: { on: 'shield', len: 1.2, fn(c) { const { V } = c; c.put(V.crystalGrow(0.35, { f: 700, n: 8, oct: 1.2 }), 0, 0.3, 0); c.wide(V.barrier(0.5, { f: 659 }), 0.1, 0.2, 0.6); } },
      sustain: { on: 'zone', fn(c) { const { V } = c; c.wide(V.hail(c.dur, Math.round(c.dur * 6), { f: 6500 }), 0, 0.05, 0.8); c.wide(V.rustle(c.dur, { f: 1200, rate: 200 }), 0, 0.05, 0.8); } }
    } });

  A_('lead', '♄︎ 沉鉛', 'card', { cards: 'Lead', text: '慢速大鉛球 18 點並減速,撞牆彈回 2 次',
    idea: '鉛球很重地滾出(低沉、慢、有慣性的金屬滾動)→ 3 秒裡慢慢滾 → 撞牆:沉悶的鉛撞擊(鉛不響,很鈍)+ 壓扁的亮弧 → 每次重擊:厚重、帶沉塵。',
    stages: {
      prep: { t0: 0, len: 0.4, fn(c) { const { V } = c; vial(c, 0, 58, 0.7, false); c.put(V.metalScrape(0.2, 300), 0, 0.2, 0); } },
      travel: { on: 'shot', cut: true, fn(c) { const { V } = c; c.put(V.rumble(c.dur, { lo: 60, hi: 220 }), 0, 0.25, 0); c.put(V.gears(c.dur, 6, { f: 240 }), 0, 0.08, 0); } },
      impact: { on: 'hit', g2: 0.9, len: 0.9, fn(c) { const { V } = c; c.put(V.impact({ w: 0.9, tone: 140, crackF: 900, crack: 0.3, mid: 1.4, knock: 1.6, knockF: 300, subG: 0.6 }), 0, 0.75, 0); c.put(V.metal(180, 0.25, { ratios: [1, 1.6, 2.3], lp: 1800 }), 0, 0.2, 0); c.put(V.rustle(0.3, { f: 900, rate: 900, env: [[0, 1], [0.3, 0]] }), 0.03, 0.15, 0); } }
    } });

  A_('tin', '♃︎ 錫盾', 'card', { cards: 'Tin', text: '得 16 護盾;下一次引爆範圍 +50%',
    idea: '錫箔一層層折疊(薄金屬片的嘩啦、比銀更暖)→ 盾成形:薄金屬的一聲嗡 → 催化符亮起(瓶子裡一點細泡)。',
    stages: {
      prep: { t0: 0, len: 0.4, fn(c) { const { V } = c; vial(c, 0, 66, 0.7, false); } },
      release: { on: 'shield', len: 1.4, fn(c) { const { V } = c; for (let i = 0; i < 5; i++) c.put(V.metal(700 + i * 90, 0.12, { ratios: [1, 1.71, 2.63], lp: 4500 }), i * 0.05, 0.14, -0.4 + i * 0.2); c.put(V.metalScrape(0.25, 1200), 0, 0.12, 0); c.wide(V.barrier(0.7, { f: 523 }), 0.2, 0.25, 0.6); c.put(V.fizz(0.4), 0.4, 0.06, 0); } }
    } });

  A_('iron', '♂︎ 鐵屑', 'card', { cards: 'Iron', text: '鐵屑霰彈:前方 7 發各 7 點',
    idea: '手中鐵片剝成鐵屑(粗糙的金屬刮擦一聲)→ 七發霰彈同時噴出(一大把金屬碎屑的嘩!)→ 打中:一串細碎的金屬叮叮喀喀(很多小顆,左右散開)。',
    stages: {
      prep: { t0: 0, len: 0.3, fn(c) { const { V } = c; vial(c, 0, 62, 0.5, false); c.put(V.metalScrape(0.12, 700), 0, 0.3, 0); } },
      release: { t0: 0, len: 0.6, fn(c) { const { V } = c; c.put(V.impact({ w: 0.4, tone: 220, crackF: 2000, crack: 1, mid: 1, knock: 1.2 }), 0, 0.5, 0); c.wide(V.whoosh(0.15, { f0: 800, f1: 2400, peak: 0.1, body: 0.6 }), 0, 0.35, 0.8); } },
      impact: { on: 'hit', len: 0.7, fn(c) { const { V } = c; c.wide(V.chain(0.25, { rate: 60, f: 1500 }), 0, 0.3, 1); c.put(V.impact({ w: 0.4, tone: 240, crackF: 2400, crack: 0.8, mid: 0.9 }), 0, 0.4, 0); } }
    } });

  A_('copper', '♀︎ 赤銅', 'card', { cards: 'Copper', text: '回 8 血;最近的怪被魅惑發呆 2 秒',
    idea: '紅銅的溫暖響聲(像小銅缽,圓潤)→ 回復:銅缽餘韻裡的溫柔和弦 → 被魅惑的怪:玫瑰銅印「叮」一聲 + 兩秒輕柔的銅缽嗡。',
    stages: {
      prep: { t0: 0, len: 1.2, fn(c) { const { V } = c; vial(c, 0, 67, 0.6, false); c.put(V.impact({ w: 0.2, tone: 330, crack: 0, mid: 0.4, knock: 0.9, knockF: 800 }), 0.03, 0.2, 0); c.put(V.bell(mt(67), 0.6, { lp: 3500, ratios: [1, 2.71, 5.15, 6.9], amps: [1, 0.6, 0.3, 0.15] }), 0.03, 0.14, 0); c.wide(V.wind(0.6, { lo: 400, hi: 1400 }), 0.05, 0.12, 0.6); } },
      release: { on: 'heal', len: 1.6, fn(c) { const { V } = c; c.wide(V.healChime({ root: 67, seq: [0, 3, 7, 10] }), 0.1, 0.3, 0.5); } },
      sustain: { t0: 0.2, len: 2.4, fn(c) { const { V } = c; c.put(V.glass(mt(79), 0.4), 0, 0.1, 0.4); c.put(V.swirl(2, { lo: 500, hi: 1500 }), 0, 0.08, 0.4); } }
    } });

  A_('quick', '☿︎ 流銀', 'card', { cards: 'Quicksilver', text: '水銀在怪物之間彈跳 4 次,每次 14 點',
    idea: '液銀珠彈出(流動的金屬「嘀溜」)→ 每一跳:液態金屬拍上去的濕亮一聲 + 拉長的液弧(上滑音)→ 四跳一次比一次高 → 最後一滴回收(小小的「啵」)。',
    stages: {
      prep: { t0: 0, len: 0.3, fn(c) { const { V } = c; vial(c, 0, 75, 0.6, false); } },
      impact: { on: 'hit', each: 4, g2: 1, len: 0.5, fn(c) { const { V, D } = c; const k = c.i || 0; c.put(V.impact({ w: 0.3, tone: 260 + k * 25, crackF: 2400, crack: 0.6, mid: 0.6 }), 0, 0.45, -0.6 + k * 0.4); c.put(V.splash(0.15), 0, 0.2, 0); const n = c.n(0.1); const s = D.sine(c.sr, n, t => 700 + k * 120 + t * 6000); D.mul(s, D.env(c.sr, n, [[0, 0], [0.01, 1], [0.1, 0]])); c.put(s, 0.02, 0.06, 0); } },
      tail: { on: 'end', len: 0.6, fn(c) { const { V } = c; c.put(V.impact({ w: 0.12, tone: 500, crack: 0, mid: 0.3, knock: 0.6, knockF: 900, click: 0.3 }), 0.1, 0.18, 0); } }
    } });

  A_('silver', '☽︎ 月銀', 'card', { cards: 'Silver', text: '鎖定處月銀爆裂 10 點,凍結 1.5 秒',
    idea: '月銀棱晶在鎖定處凝結(冰冷的銀色晶體生長)→ 銀鈴一聲裂開(清冷的高鈴 + 碎晶)→ 凍結的冰殼 1.5 秒(極細的冰鳴)→ 融解(水滴)。',
    stages: {
      prep: { t0: 0, len: 0.5, fn(c) { const { V } = c; vial(c, 0, 79, 0.6, false); } },
      impact: { on: 'hit', len: 1.4, fn(c) { const { V } = c; c.put(V.crystalGrow(0.2, { f: 800, n: 6, oct: 1 }), -0.2, 0.25, 0); c.put(V.bell(mt(83), 0.5, { lp: 6000, ratios: [1, 2.32, 4.25, 6.63], amps: [1, 0.6, 0.35, 0.15] }), 0, 0.07, 0); c.put(V.iceCrack(0.4), 0, 0.45, 0); c.put(V.hail(0.3, 15, { f: 3000 }), 0.03, 0.12, 0); c.put(V.impact({ w: 0.4, tone: 260, crackF: 3000, crack: 0.8, mid: 0.7 }), 0, 0.4, 0); } },
      tail: { t0: 1.4, len: 0.8, fn(c) { const { V } = c; c.put(V.splash(0.12), 0, 0.15, -0.2); c.put(V.splash(0.1), 0.15, 0.12, 0.2); } }
    } });

  A_('gold', '☉︎ 太陽金', 'card', { cards: 'Gold', text: '穿透金光 30 點;打倒的怪多掉 2 枚金幣',
    idea: '日輪線芯亮起(金色的溫暖和弦,短)→ 金光光束射出 0.7 秒(明亮的光束嗡,帶金屬共鳴)→ 穿過怪:金箔翻開的脆響 → 只有真的打倒時:金幣叮噹。',
    stages: {
      prep: { t0: 0, len: 0.6, fn(c) { const { V } = c; vial(c, 0, 72, 0.6, false); c.put(V.goldShimmer(0.4, { root: 72 }), 0, 0.15, 0); } },
      sustain: { on: 'shot', cut: true, fn(c) { const { V } = c; c.put(V.beamHum(c.dur + 0.1, 262, { stream: 0.3 }), 0, 0.4, 0); } },
      impact: { on: 'hit', g2: 0.9, len: 0.6, fn(c) { const { V } = c; c.put(V.impact({ w: 0.5, tone: 220, crackF: 2400, crack: 0.8, mid: 1 }), 0, 0.5, 0); c.put(V.metal(1046, 0.4, { ratios: [1, 2.76, 5.4], lp: 5000 }), 0, 0.1, 0); } }
    } });

  /* ── 鍊金工序 ── */
  A_('calcine', '煅 煅燒', 'card', { cards: 'Calcination', text: '腳下火環 16 點 → 燒剩的灰炸開 10 點',
    idea: '紅熱坩堝在腳下燒起(爐火的低吼,一圈)→ 第一拍:火環掃過 → 0.47 秒:燒成灰,灰環再炸開(乾燥、粉狀的「噗」,比火更沙)。',
    stages: {
      prep: { t0: 0, len: 0.4, fn(c) { const { V } = c; vial(c, 0, 60, 0.6, false); } },
      release: { t0: 0, len: 0.8, fn(c) { const { V } = c; c.wide(V.ignite(0.3), 0, 0.4, 0.8); c.wide(V.fireRoar(0.45, { intensity: 1, env: [[0, 0], [0.04, 1], [0.45, 0]] }), 0, 0.3, 0.9); } },
      impact: { on: 'hit', each: 2, len: 0.8, fn(c) { const { V } = c; if ((c.i || 0) === 0) c.put(V.impact({ w: 0.5, tone: 200, crack: 0.4, mid: 1 }), 0, 0.5, 0); else { c.put(V.impact({ w: 0.5, tone: 230, crack: 0, mid: 1.1, knock: 1.2 }), 0, 0.45, 0); c.wide(V.rustle(0.4, { f: 1300, rate: 1600, env: [[0, 1], [0.4, 0]] }), 0, 0.3, 1); } } }
    } });

  A_('dissolve', '溶 溶解', 'card', { cards: 'Dissolution', text: '鎖定處王水池 3 秒,每 0.5 秒 5 點,受傷 +15%',
    idea: '瓶中酸液倒出(液體流下、落地成池)→ 3 秒的王水池:低低的液面翻騰 → 只有受傷時:氣泡破裂 + 腐蝕的嘶(短)。',
    stages: {
      prep: { t0: 0, len: 0.7, fn(c) { const { V } = c; vial(c, 0, 64, 0.7); c.put(V.pour(0.4, { f: 500 }), 0.1, 0.3, 0); c.put(V.splash(0.4), 0.45, 0.3, 0); } },
      sustain: { on: 'zone', fn(c) { const { V } = c; c.wide(V.bubbles(c.dur, 10, { lo: 200, hi: 700 }), 0, 0.15, 0.6); } },
      impact: { on: 'hit', g2: 0.9, len: 0.4, fn(c) { const { V } = c; c.put(V.bubbles(0.15, 50, { lo: 400, hi: 1200 }), 0, 0.25, (c.R() - 0.5) * 0.6); c.put(V.fizz(0.2), 0, 0.12, 0); } }
    } });

  A_('putrefy', '腐 腐化', 'card', { cards: 'Putrefaction', text: '腐化黑霧彈 8 點,再疊 3 層中毒',
    idea: '密封的黑瓶拔塞(悶的「啵」+ 腐霧逸出的低嘶)→ 黑霧彈飛出(濃稠的低風)→ 命中:悶的軟擊 + 煙絲散開 + 三層毒印(三個由低往高的黏泡)。',
    stages: {
      prep: { t0: 0, len: 0.5, fn(c) { const { V } = c; vial(c, 0, 57, 0.7); c.put(V.wind(0.3, { lo: 200, hi: 700 }), 0.1, 0.25, 0); } },
      travel: { on: 'shot', cut: true, fn(c) { const { V } = c; c.put(V.whoosh(c.dur + 0.1, { f0: 250, f1: 700, peak: 0.6, body: 1 }), 0, 0.35, 0); } },
      impact: { on: 'hit', len: 1, fn(c) { const { V } = c; c.put(V.impact({ w: 0.4, tone: 200, crack: 0, mid: 1.1, knock: 1 }), 0, 0.45, 0); c.wide(V.wind(0.5, { lo: 300, hi: 900 }), 0.02, 0.2, 0.8); [0.08, 0.17, 0.26].forEach((t, i) => c.put(V.bubbles(0.12, 40, { lo: 150 + i * 60, hi: 400 + i * 120 }), t, 0.2, 0)); } }
    } });

  A_('separate', '離 分離', 'card', { cards: 'Separation', text: '3 格內的怪 8 點並全部彈開,層數最多的那隻把層數分給其他怪',
    idea: '離心分離器轉起來(玻璃管旋轉的「嗚—」越來越快)→ 甩出:不同的細滴一顆顆飛出(高低不同的玻璃小叮)→ 推開:一圈短的離心風壓。',
    stages: {
      prep: { t0: 0, len: 0.5, fn(c) { const { V } = c; vial(c, 0, 69, 0.6, false); c.put(V.swirl(0.4, { lo: 400, hi: 1200 }), 0, 0.3, 0); } },
      impact: { on: 'hit', len: 1, fn(c) { const { V } = c; c.wide(V.whoosh(0.3, { f0: 300, f1: 1400, peak: 0.15, body: 1 }), 0, 0.4, 1); c.put(V.impact({ w: 0.5, tone: 220, crack: 0.3, mid: 1 }), 0, 0.45, 0); [72, 76, 79, 84].forEach((m, i) => c.put(V.glass(mt(m), 0.2), 0.05 + i * 0.04, 0.08, -0.6 + i * 0.4)); } }
    } });

  A_('distill', '餾 蒸餾', 'card', { cards: 'Distillation', text: '蒸氣噴發:2.5 格內 10 點並潮濕;自己回 6 血',
    idea: '蒸餾管加熱、蒸汽往上噴(很有力的蒸汽嘶「噓—」,不刺耳)→ 噴到怪:濕的悶擊 → 冷凝水滴下來回到身上(兩滴清脆的水聲 + 溫暖的鐘)。',
    stages: {
      prep: { t0: 0, len: 0.3, fn(c) { vial(c, 0, 71, 0.6, false); } },
      release: { t0: 0, len: 1, fn(c) { const { V, D } = c; const n = c.n(0.7); const st = D.svf(D.pink(c.R, n), c.sr, 'bp', t => 1800 - t * 1400, 0.8); D.mul(st, D.env(c.sr, n, [[0, 0], [0.02, 1], [0.7, 0]])); c.wide(st, 0, 0.3, 0.8); } },
      impact: { on: 'hit', len: 0.7, fn(c) { const { V } = c; c.put(V.impact({ w: 0.5, tone: 220, crack: 0, mid: 1.1, knock: 1.2 }), 0, 0.45, 0); c.put(V.splash(0.3), 0, 0.2, 0); } },
      tail: { on: 'heal', len: 1.4, fn(c) { const { V } = c; c.put(V.splash(0.1), 0.25, 0.15, -0.2); c.put(V.splash(0.1), 0.38, 0.12, 0.2); c.wide(V.healChime({ root: 71, seq: [0, 5, 9] }), 0.3, 0.25, 0.5); } }
    } });

  A_('sublime', '昇 昇華', 'card', { cards: 'Sublimation', text: '化成煙往前閃現 4 格,原地爆開 12 點',
    idea: '身體化成煙粒(乾冰昇華的「噓」往上)→ 閃現(倒著吸進去的空氣聲)→ 終點重新凝成人形(粒子聚攏的細沙沙)→ 起點的符塵炸開(粉狀的爆)。',
    stages: {
      prep: { t0: 0, len: 0.4, fn(c) { const { V } = c; vial(c, 0, 77, 0.5, false); c.put(V.reverseSwell(V.rustle(0.3, { f: 2500, rate: 2000 }), 0.25), 0, 0.3, 0); } },
      release: { on: 'dash', len: 0.6, fn(c) { const { V } = c; c.put(V.whoosh(0.25, { f0: 1800, f1: 500, peak: 0.3 }), 0, 0.4, t => -0.5 + t * 4); c.put(V.rustle(0.25, { f: 2200, rate: 1800, env: [[0, 0], [0.2, 1], [0.25, 0]] }), 0.15, 0.2, 0.5); } },
      impact: { on: 'hit', len: 0.9, fn(c) { const { V } = c; c.put(V.impact({ w: 0.5, tone: 210, crack: 0.2, mid: 1.1, knock: 1.1 }), 0, 0.5, -0.4); c.wide(V.rustle(0.4, { f: 1500, rate: 1500, env: [[0, 1], [0.4, 0]] }), 0, 0.25, 0.8); } }
    } });

  A_('conjoin', '合 結合', 'card', { cards: 'Conjunction', text: '把鎖定處 4 格內的小怪吸到一起,12 點',
    idea: '兩種液滴沿匯聚線往中心流(兩道液體聲從左右往中間)→ 吸過來:往內的吸氣聲 → 合滴的一瞬間:兩個相交的環亮起(兩聲玻璃合成一個和音)+ 悶擊。',
    stages: {
      prep: { t0: 0, len: 0.6, fn(c) { const { V } = c; vial(c, 0, 65, 0.6, false); c.put(V.pour(0.35, { f: 450 }), 0, 0.2, -0.7); c.put(V.pour(0.35, { f: 650 }), 0.02, 0.2, 0.7); } },
      impact: { on: 'hit', len: 1.2, fn(c) { const { V } = c; c.put(V.reverseSwell(V.whoosh(0.25, { f0: 400, f1: 1200, peak: 0.5 }), 0.2), -0.2, 0.3, 0); c.put(V.impact({ w: 0.6, tone: 200, crack: 0.3, mid: 1.2, knock: 1.3 }), 0, 0.55, 0); c.put(V.glass(mt(72), 0.7), 0.02, 0.12, -0.2); c.put(V.glass(mt(79), 0.7), 0.02, 0.1, 0.2); } }
    } });

  A_('ferment', '酵 發酵', 'card', { cards: 'Fermentation', text: '鎖定處發酵泡泡 3 秒,越脹越大,每 0.5 秒 6 點',
    idea: '瓶蓋一開(發酵的「嘶—啵」)→ 3 秒裡泡泡越來越多、越來越大(氣泡聲由高細變低大)→ 每半秒:一顆大泡破掉(厚的「啵」)。',
    stages: {
      prep: { t0: 0, len: 0.5, fn(c) { const { V } = c; vial(c, 0, 63, 0.7); c.put(V.fizz(0.3), 0.08, 0.15, 0); } },
      sustain: { on: 'zone', fn(c) { const { V } = c; c.wide(V.bubbles(c.dur, 25, { lo: 180, hi: 1400, shape: u => 0.5 + u }), 0, 0.15, 0.6); } },
      impact: { on: 'hit', each: 6, g2: 0.95, len: 0.5, fn(c) { const { V } = c; const u = Math.min(1, (c.t || 0) / 3); c.put(V.impact({ w: 0.25 + u * 0.3, tone: 340 - u * 120, crack: 0, mid: 0.6, knock: 1, knockF: 600 - u * 250, click: 0.3 }), 0, 0.35, (c.R() - 0.5) * 0.6); c.put(V.splash(0.12 + u * 0.15), 0, 0.15, 0); } }
    } });

  A_('coagulate', '凝 凝結', 'card', { cards: 'Coagulation', text: '鎖定處 2 格凝固 8 點,全部暈眩 1.2 秒',
    idea: '液體小球落下(「啪嗒」)→ 一瞬間冷凝成硬晶膠體(液體被凍住的「嘎吱」+ 晶體爬滿)→ 1.2 秒暈眩:晶殼的細冷嗡。',
    stages: {
      prep: { t0: 0, len: 0.4, fn(c) { const { V } = c; vial(c, 0, 68, 0.6, false); } },
      impact: { on: 'hit', len: 1.6, fn(c) { const { V } = c; c.put(V.splash(0.3), 0, 0.35, 0); c.put(V.impact({ w: 0.5, tone: 220, crack: 0.4, mid: 1 }), 0, 0.4, 0); c.put(V.creak(0.25, { f: 400 }), 0.04, 0.2, 0); c.put(V.crystalGrow(0.3, { f: 600, n: 7, oct: 1.2 }), 0.05, 0.25, 0); c.put(V.runeHum(330, 1.1, { env: [[0, 0], [0.1, 0.5], [1.1, 0]] }), 0.1, 0.04, 0); } }
    } });

  A_('fixate', '固 固定', 'card', { cards: 'Fixation', text: '3 格內的怪定在原地 2 秒,持續傷害不倒數;自己 Armor +3',
    idea: '鍊金釘一根根釘下(短、硬的金屬敲擊,一圈)→ 封印方框扣住(金屬框「喀嚓」)→ 2 秒的封印(低的金屬嗡)→ 玩家身上的護甲片扣上(厚金屬片)。',
    stages: {
      prep: { t0: 0, len: 0.4, fn(c) { vial(c, 0, 61, 0.6, false); } },
      release: { t0: 0.02, len: 1, fn(c) { const { V } = c; for (let i = 0; i < 4; i++) { c.put(V.metal(520 + i * 40, 0.15, { ratios: [1, 2.4, 3.9], lp: 4000 }), i * 0.06, 0.18, -0.6 + i * 0.4); c.put(V.impact({ w: 0.2, tone: 300, crack: 0.3, mid: 0.5, knock: 0.8 }), i * 0.06, 0.25, -0.6 + i * 0.4); } c.put(V.metal(260, 0.4, { ratios: [1, 1.59, 2.14], lp: 3000 }), 0.3, 0.25, 0); } },
      sustain: { t0: 0.4, len: 2, fn(c) { const { V } = c; c.wide(V.runeHum(110, 1.6, { env: [[0, 0], [0.2, 0.6], [1.3, 0.5], [1.6, 0]] }), 0, 0.06, 0.6); } }
    } });

  A_('multiply', '殖 增殖', 'card', { cards: 'Multiplication', text: '一顆紅丹 10 點,打中裂成 4 顆追蹤小紅丹各 9 點',
    idea: '紅丹飛出(結晶體旋轉的細亮嗡)→ 打中:晶體裂開的一聲脆響 → 四顆小紅丹往四方追蹤(四道很短的細風,左右分開)→ 一個接一個打中(小的晶擊 + 疊層的叮,一次比一次高)。',
    stages: {
      prep: { t0: 0, len: 0.4, fn(c) { vial(c, 0, 73, 0.6, false); } },
      travel: { on: 'shot', cut: true, max: 5, g2: 0.6, fn(c) { const { V } = c; c.put(V.whoosh(Math.min(0.4, c.dur + 0.1), { f0: 800, f1: 2000, q: 2.5, peak: 0.4 }), 0, 0.25, (c.R() - 0.5) * 1.2); } },
      impact: { on: 'hit', each: 5, g2: 0.8, len: 0.6, fn(c) { const { V } = c; c.put(V.impact({ w: 0.35, tone: 240, crackF: 2600, crack: 0.9, mid: 0.7 }), 0, 0.45, 0); c.put(V.iceCrack(0.15), 0, 0.15, 0); c.put(V.glass(mt(76 + (c.i || 0) * 3), 0.25), 0.02, 0.07, 0); } }
    } });

  A_('project', '投 投射', 'card', { cards: 'Projection', text: '紅色酊劑穿透 34 點 → 0.35 秒後同一點噴出火柱 14 點',
    idea: '紅色酊劑化成液態長矛射出(流體高速的呼嘯)→ 穿過、落點分裂(濕的爆)→ 0.35 秒後:同一點地底催化,火柱往上噴(「轟—」直往上)。',
    stages: {
      prep: { t0: 0, len: 0.4, fn(c) { vial(c, 0, 66, 0.7); } },
      travel: { on: 'shot', cut: true, fn(c) { const { V } = c; c.put(V.whoosh(c.dur + 0.1, { f0: 600, f1: 2000, q: 2, peak: 0.3, body: 0.8 }), 0, 0.35, 0); c.put(V.pour(c.dur + 0.1, { f: 700 }), 0, 0.12, 0); } },
      impact: { on: 'hit', each: 2, len: 1.3, fn(c) { const { V } = c; if ((c.i || 0) === 0) { c.put(V.splash(0.4), 0, 0.35, 0); c.put(V.impact({ w: 0.5, tone: 220, crackF: 2400, crack: 0.8, mid: 1 }), 0, 0.5, 0); } else { c.put(V.fireBlast(0.6, { subG: 0.3 }), 0, 0.65, 0); c.put(V.whoosh(0.4, { f0: 300, f1: 1500, peak: 0.1, body: 1 }), 0, 0.3, 0); } } }
    } });

  /* ── 組合技 ── */
  A_('alPewter', '鉛錫嬗變 · 灰錫重錘', 'combo', { cards: '鉛+錫', text: '先得 12 護盾,蓄力 0.45 秒後重錘砸下 44 點',
    idea: '錫盾先覆身(薄金屬嘩啦)→ 鉛灰重錘浮現、蓄勢 0.45 秒(很重的金屬舉起時的低吟,越來越緊)→ 砸下:沉重、鈍的金屬重擊 + 地面裂開。',
    stages: {
      prep: { t0: 0, len: 0.6, fn(c) { const { V } = c; vial(c, 0, 58, 0.6, false); for (let i = 0; i < 3; i++) c.put(V.metal(760 + i * 100, 0.12, { ratios: [1, 1.71, 2.63], lp: 4500 }), i * 0.04, 0.14, -0.2 + i * 0.2); c.wide(V.barrier(0.4, { f: 523 }), 0.08, 0.18, 0.6); } },
      release: { t0: 0.05, len: 0.5, fn(c) { const { V } = c; const t1 = c.tl.hits[0] != null ? c.tl.hits[0] : 0.47; c.put(V.metalScrape(t1 - 0.1, 220), 0, 0.2, 0); c.put(V.whoosh(0.18, { f0: 900, f1: 220, peak: 0.95, body: 1 }), t1 - 0.25, 0.4, 0); } },
      impact: { on: 'hit', len: 1.4, fn(c) { const { V } = c; c.put(V.impact({ w: 1.3, tone: 150, crackF: 1100, crack: 1, debris: 10, mid: 1.4, knock: 1.7, knockF: 300, subG: 0.6 }), 0, 0.95, 0); c.put(V.metal(170, 0.5, { ratios: [1, 1.6, 2.3], lp: 2000 }), 0, 0.25, 0); c.put(V.stone(300, 0.3), 0.02, 0.25, 0); } }
    } });

  A_('alSteel', '錫鐵嬗變 · 百煉鋼', 'combo', { cards: '錫+鐵', text: '鋼針暴雨:前方 12 發各 9 點',
    idea: '錫鐵合金在噴口淬火(滾燙的金屬入水「滋—」)→ 鋼針一束一束射出(很細、很快的四波,每波一串細風)→ 打中:一串冷硬的細針擊(像下了一陣鋼雨)。',
    stages: {
      prep: { t0: 0, len: 0.4, fn(c) { const { V } = c; vial(c, 0, 63, 0.6, false); c.put(V.fizz(0.2), 0, 0.2, 0); c.put(V.metalScrape(0.15, 1200), 0, 0.15, 0); } },
      travel: { on: 'shot', cut: false, g2: 1, max: 4, fn(c) { const { V } = c; c.put(V.whoosh(0.15, { f0: 1200, f1: 3000, q: 3, peak: 0.3 }), 0, 0.12, (c.R() - 0.5) * 1.2); } },
      impact: { on: 'hit', g2: 0.9, len: 0.4, fn(c) { const { V } = c; c.put(V.impact({ w: 0.2, tone: 300, crackF: 3000, crack: 0.9, mid: 0.5 }), 0, 0.4, (c.R() - 0.5) * 0.9); c.put(V.metal(1600 + c.R() * 400, 0.08, { ratios: [1, 2.4], lp: 6000 }), 0, 0.06, 0); } }
    } });

  A_('alBronze', '鐵銅嬗變 · 青銅巨人', 'combo', { cards: '鐵+銅', text: '青銅化 5 秒:Armor +5,兩個青銅齒輪在身邊對轉,碰到的怪 10 點',
    idea: '青銅鑄造:熔銅灌入模子(厚的液態金屬 + 冒泡)→ 戰甲扣上(厚重的青銅一響)→ 兩個齒輪開始對轉 5 秒(齒輪咬合的節奏,一左一右反向)→ 碰到怪:齒火碎屑。',
    stages: {
      prep: { t0: 0, len: 0.8, fn(c) { const { V } = c; vial(c, 0, 60, 0.6, false); c.put(V.molten(0.5), 0, 0.3, 0); c.put(V.bell(mt(48), 1, { lp: 3000, ratios: [0.5, 1, 1.4, 2.1, 2.9], amps: [0.5, 1, 0.5, 0.3, 0.15] }), 0.35, 0.3, 0); } },
      sustain: { t0: 0.4, len: 5.2, fn(c) { const { V } = c; c.put(V.gears(4.6, 7, { f: 500 }), 0, 0.18, -0.6); c.put(V.gears(4.6, 7, { f: 620 }), 0.07, 0.18, 0.6); c.wide(V.rumble(4.6, { lo: 70, hi: 200 }), 0, 0.08, 0.6); } },
      impact: { on: 'hit', g2: 0.9, len: 0.6, fn(c) { const { V } = c; c.put(V.impact({ w: 0.5, tone: 200, crackF: 2200, crack: 0.9, mid: 1.1 }), 0, 0.5, 0); c.put(V.chain(0.15, { rate: 60, f: 1800 }), 0, 0.15, 0); } }
    } });

  A_('alAmalgam', '銅汞嬗變 · 汞齊', 'combo', { cards: '銅+汞', text: '水銀彈跳 6 次各 16 點,每跳回 1 血',
    idea: '赤銅溶進汞流(溫暖的銅響被液體吞下)→ 鏡面汞齊彈跳六次:每跳一聲濕亮的拍擊 + 一個上滑音,一次比一次高 → 每次回血:一顆很小的溫暖鐘片。',
    stages: {
      prep: { t0: 0, len: 0.6, fn(c) { const { V } = c; vial(c, 0, 67, 0.6, false); c.put(V.bell(mt(67), 0.6, { lp: 3500, ratios: [1, 2.71, 5.15], amps: [1, 0.4, 0.15] }), 0, 0.18, 0); c.put(V.bubbles(0.2, 60, { lo: 300, hi: 900 }), 0.1, 0.2, 0); } },
      impact: { on: 'hit', each: 6, g2: 1, len: 0.5, fn(c) { const { V, D } = c; const k = c.i || 0; c.put(V.impact({ w: 0.35, tone: 250 + k * 18, crackF: 2300, crack: 0.6, mid: 0.7 }), 0, 0.45, Math.sin(k * 1.7) * 0.6); c.put(V.splash(0.15), 0, 0.18, 0); const n = c.n(0.09); const s = D.sine(c.sr, n, t => 600 + k * 90 + t * 6000); D.mul(s, D.env(c.sr, n, [[0, 0], [0.01, 1], [0.09, 0]])); c.put(s, 0.02, 0.05, 0); } },
      release: { on: 'heal', each: 3, cycle: true, g2: 1, len: 0.6, fn(c) { const { V } = c; c.put(V.glass(mt(72 + ((c.i || 0) % 3) * 4), 0.35), 0.05, 0.08, 0); } }
    } });

  A_('alLunar', '汞銀嬗變 · 月華', 'combo', { cards: '汞+銀', text: '3 格內的怪 20 點並凍結 2 秒',
    idea: '銀汞混成月華(冷亮的液體流動 + 月光般的高音和弦)→ 雙月牙弧往外散(一圈清冷的風)→ 結銀霜:冰殼爬上每隻怪(冰裂 + 細晶)→ 2 秒後冰殼崩碎(碎玻璃般的散落)。',
    stages: {
      prep: { t0: 0, len: 0.8, fn(c) { const { V } = c; vial(c, 0, 78, 0.6, false); c.wide(V.choir([74, 78, 81], 0.7, { vowel: 'oo', voices: 2, lp: 3500 }), 0.05, 0.12, 0.8); } },
      impact: { on: 'hit', len: 1.4, fn(c) { const { V } = c; c.wide(V.whoosh(0.3, { f0: 500, f1: 1800, peak: 0.15, body: 0.8 }), 0, 0.35, 1); c.put(V.impact({ w: 0.6, tone: 230, crackF: 2800, crack: 0.9, mid: 1 }), 0, 0.5, 0); c.put(V.iceCrack(0.4), 0.03, 0.35, 0); c.put(V.crystalGrow(0.3, { f: 700, n: 7, oct: 1.2 }), 0.05, 0.2, 0); } },
      tail: { t0: 2, len: 1, fn(c) { const { V } = c; c.wide(V.hail(0.4, 20, { f: 3000 }), 0, 0.15, 0.8); c.put(V.iceCrack(0.2), 0, 0.15, 0); } }
    } });

  A_('alElectrum', '銀金嬗變 · 琥珀金', 'combo', { cards: '銀+金', text: '金銀雙光束一順一逆繞身旁轉一圈(4 秒),掃到的怪 42 點',
    idea: '兩瓶一碰(一暖一冷兩聲玻璃)→ 金銀雙光束同時亮起、繞身旋轉 4 秒:暖金的低嗡從左繞到右、冷銀的高嗡從右繞到左(兩個嗡交錯)→ 掃到怪:明亮的光束燒灼擊。',
    stages: {
      prep: { t0: 0, len: 0.5, fn(c) { vial(c, 0, 72, 0.6, false); vial(c, 0.06, 79, 0.5, false); } },
      sustain: { t0: 0.02, len: 4.2, fn(c) { const { V } = c; c.put(V.beamHum(4, 196, { stream: 0 }), 0, 0.25, t => Math.sin(t * Math.PI * 2 / 4)); c.put(V.beamHum(4, 294, { stream: 0 }), 0, 0.18, t => -Math.sin(t * Math.PI * 2 / 4)); c.wide(V.goldShimmer(3.8, { root: 79 }), 0.1, 0.04, 0.8); } },
      impact: { on: 'hit', g2: 1, len: 0.8, fn(c) { const { V } = c; c.put(V.impact({ w: 0.8, tone: 210, crackF: 2400, crack: 0.9, mid: 1.2, knock: 1.3 }), 0, 0.6, 0); c.put(V.metal(880, 0.4, { ratios: [1, 2.76, 5.4], lp: 5000 }), 0, 0.12, 0); } }
    } });

  A_('alMidas', '點石成金', 'combo', { cards: '點石成金', text: '金色酊劑 45 點穿透;被打中的怪每隻掉 2 枚金幣',
    idea: '細玻璃管裡的金酊一倒(金色液體的流動 + 細亮的金鈴)→ 化成琥珀長矛射出(金光的呼嘯)→ 每穿過一隻怪:被點成金的那一下(石頭變金屬的「叮—」+ 金幣兩枚叮噹)。',
    stages: {
      prep: { t0: 0, len: 0.6, fn(c) { const { V } = c; vial(c, 0, 72, 0.7); c.put(V.pour(0.3, { f: 650 }), 0.1, 0.2, 0); c.put(V.goldShimmer(0.4, { root: 76 }), 0.15, 0.15, 0); } },
      travel: { on: 'shot', cut: true, fn(c) { const { V } = c; c.put(V.whoosh(c.dur + 0.1, { f0: 500, f1: 1800, q: 2, peak: 0.3, body: 0.8 }), 0, 0.35, 0); } },
      impact: { on: 'hit', g2: 0.95, len: 1, fn(c) { const { V } = c; c.put(V.impact({ w: 0.6, tone: 210, crackF: 2200, crack: 0.8, mid: 1.1 }), 0, 0.55, 0); c.put(V.stone(400, 0.15), 0, 0.15, 0); c.put(V.bell(mt(84), 0.6, { lp: 6000, ratios: [1, 2.76, 5.4], amps: [1, 0.3, 0.1] }), 0.03, 0.12, 0); c.put(V.coins(0.25, 2, { f: 1400, lp: 5500 }), 0.1, 0.2, 0); } }
    } });

  A_('alNigredo2', '黑化反應 · 腐土', 'combo', { cards: '黑化', text: '埋下腐土,踩到就炸開 14 點並冒出 3 格毒沼 4 秒',
    idea: '黑化腐土埋進地裡(濕泥被翻開的悶聲 + 遠遠一聲渡鴉)→ 有怪踩到:泥土炸開(悶、濕、厚)→ 毒沼湧出 4 秒(低沉的泥泡,黏)→ 每次毒傷:黑綠的蝕印(短的腐蝕嘶)。',
    stages: {
      prep: { t0: 0, len: 0.7, fn(c) { const { V } = c; vial(c, 0, 55, 0.6); c.put(V.rustle(0.4, { f: 600, rate: 800 }), 0.1, 0.3, 0); c.put(V.crowCaw({ f: 700 }), 0.25, 0.06, 0.5); } },
      impact: { on: 'hit', max: 1, len: 1.2, fn(c) { const { V } = c; c.put(V.impact({ w: 0.8, tone: 170, crack: 0.3, mid: 1.4, knock: 1.5, knockF: 320 }), 0, 0.65, 0); c.put(V.splash(0.6), 0.01, 0.3, 0); } },
      sustain: { on: 'zone', fn(c) { const { V } = c; c.wide(V.molten(c.dur), 0, 0.15, 0.6); } },
      tail: { on: 'hit', from: 1, g2: 1, len: 0.4, fn(c) { const { V } = c; c.put(V.fizz(0.15), 0, 0.15, (c.R() - 0.5) * 0.6); c.put(V.bubbles(0.15, 30, { lo: 150, hi: 500 }), 0, 0.2, 0); } }
    } });

  A_('alAlbedo2', '白化反應 · 淨化', 'combo', { cards: '白化', text: '回 12 血;4 格內的怪 14 點並推開',
    idea: '白化聖杯一傾(清澈的水聲 + 很高的白光和弦)→ 白羽往外洗開四格(柔軟的翅膀風一圈)→ 打中:細粉散開的悶擊 → 回復光流回身上(溫暖的鐘片)。',
    stages: {
      prep: { t0: 0, len: 0.8, fn(c) { const { V } = c; vial(c, 0, 76, 0.6, false); c.put(V.pour(0.3, { f: 900 }), 0, 0.15, 0); c.wide(V.choir([76, 79, 83], 0.6, { vowel: 'ah', voices: 2, lp: 4000 }), 0.05, 0.12, 0.8); } },
      impact: { on: 'hit', len: 1, fn(c) { const { V } = c; c.wide(V.wingFlaps(1, 0.1, { size: 1.2 }), 0, 0.3, 0.8); c.wide(V.whoosh(0.35, { f0: 400, f1: 1500, peak: 0.15, body: 1 }), 0, 0.35, 1); c.put(V.impact({ w: 0.6, tone: 220, crack: 0.2, mid: 1.1, knock: 1.2 }), 0, 0.45, 0); } },
      release: { on: 'heal', len: 1.6, fn(c) { const { V } = c; c.wide(V.healChime({ root: 76, seq: [0, 4, 7, 12] }), 0.15, 0.3, 0.6); } }
    } });

  A_('alCitrin2', '黃化反應 · 黃金比例', 'combo', { cards: '黃化', text: '把 5 格內小怪吸到鎖定處,爆開 30 點',
    idea: '黃金比例螺旋展開(一串照黃金比例上升的玻璃音,越來越快)→ 吸力把小怪拉進中心(往內收的漩渦風)→ 中心金晶層層裂開爆炸(明亮的晶爆 + 金屬共鳴)。',
    stages: {
      prep: { t0: 0, len: 0.4, fn(c) { const { V } = c; vial(c, 0, 69, 0.6, false); [0, 0.06, 0.1, 0.13, 0.15].forEach((t, i) => c.put(V.glass(mt(69 + [0, 3, 8, 11, 16][i]), 0.25), t, 0.08, -0.6 + i * 0.3)); } },
      release: { t0: 0, len: 0.4, fn(c) { const { V } = c; const t1 = c.tl.hits[0] != null ? c.tl.hits[0] : 0.22; c.put(V.swirl(t1 + 0.05, { lo: 300, hi: 1200 }), 0, 0.3, 0); c.put(V.reverseSwell(V.whoosh(t1, { f0: 300, f1: 1100, peak: 0.5 }), t1), 0, 0.3, 0); } },
      impact: { on: 'hit', len: 1.4, fn(c) { const { V } = c; c.put(V.impact({ w: 0.9, tone: 200, crackF: 2400, crack: 1.1, mid: 1.3, knock: 1.4 }), 0, 0.7, 0); c.put(V.crystalGrow(0.2, { f: 700, n: 6, oct: 1 }), 0, 0.2, 0); c.put(V.goldShimmer(0.8, { root: 72 }), 0.05, 0.15, 0); } }
    } });

  A_('alRubedo2', '紅化反應 · 硃砂', 'combo', { cards: '紅化', text: '6 顆追蹤紅丹各 14 點,命中回 1 血',
    idea: '紅化環亮起(溫熱的火光「呼」+ 低的瓶鳴)→ 六顆硃砂晶丹一起飛出(六道細風往四方)→ 各自命中:晶體碎擊 + 火星 → 每顆回復:一條細細的回血光(極輕的鐘)。',
    stages: {
      prep: { t0: 0, len: 0.4, fn(c) { const { V } = c; vial(c, 0, 64, 0.6, false); c.put(V.ignite(0.25), 0, 0.25, 0); } },
      travel: { on: 'shot', cut: true, fn(c) { const { V } = c; for (let i = 0; i < 6; i++) c.put(V.whoosh(Math.min(0.3, c.dur + 0.05), { f0: 800 + i * 60, f1: 2000 + i * 100, q: 2.5, peak: 0.4 }), i * 0.01, 0.1, -0.9 + i * 0.36); } },
      impact: { on: 'hit', len: 0.8, fn(c) { const { V } = c; c.wide(V.impact({ w: 0.5, tone: 230, crackF: 2500, crack: 1, mid: 0.9 }), 0, 0.5, 0.6); c.wide(V.crackle(0.3, 50, { f: 1800 }), 0.01, 0.2, 0.8); } },
      release: { on: 'heal', len: 1.2, fn(c) { const { V } = c; c.wide(V.healChime({ root: 64, seq: [0, 7, 12] }), 0.05, 0.2, 0.5); } }
    } });

  /* ── 大招 ── */
  A_('alStone', '賢者之石', 'ult', { cards: '賢者之石', text: '回 30% 生命、得 30 護盾,金色新星掃過全場 50 點',
    idea: '四階材質依序匯成紅金寶石:黑(低沉的泥)→ 白(清澈的水)→ 黃(金屬鈴)→ 紅(火)四聲各一拍 → 寶石成形:深厚的晶鐘 + 合唱升起 → 回血與護盾(暖鐘 + 晶盾)→ 金色新星一圈掃過全場(巨大明亮的衝擊 + 金幣般的光點散落)。',
    stages: {
      prep: { t0: 0, len: 1.2, fn(c) { const { V } = c; c.put(V.molten(0.25), 0, 0.3, -0.6); c.put(V.splash(0.3), 0.18, 0.25, -0.2); c.put(V.bell(mt(76), 0.6, { lp: 5000, ratios: [1, 2.76, 5.4], amps: [1, 0.3, 0.1] }), 0.36, 0.15, 0.2); c.put(V.ignite(0.3), 0.54, 0.3, 0.6); c.put(V.crystalGrow(0.4, { f: 520, n: 8, oct: 1.4 }), 0.6, 0.25, 0); } },
      impact: { on: 'hit', max: 1, len: 3, fn(c) { const { V } = c; c.put(V.bell(mt(45), 2.6, { lp: 3500, ratios: [0.5, 1, 1.2, 1.5, 2, 2.5, 3], amps: [0.6, 1, 0.4, 0.4, 0.3, 0.2, 0.1] }), 0, 0.4, 0); c.wide(V.choir([57, 64, 69, 73, 76], 2.4, { vowel: 'ah', voices: 3, lp: 3800, env: [[0, 0], [0.3, 1], [2, 0.6], [2.4, 0]] }), 0.05, 0.3, 1); c.put(V.impact({ w: 1.5, tone: 170, crackF: 1800, crack: 1, mid: 1.4, knock: 1.6, subG: 0.6 }), 0, 0.85, 0); c.wide(V.shockwave(1.2, { f: 55 }), 0, 0.3, 0.8); c.wide(V.goldShimmer(2.2, { root: 81 }), 0.3, 0.12, 1); } },
      release: { on: 'heal', len: 1.6, fn(c) { const { V } = c; c.wide(V.healChime({ root: 69, seq: [0, 4, 7, 12, 16] }), 0.4, 0.3, 0.6); } },
      sustain: { on: 'shield', len: 1.2, fn(c) { const { V } = c; c.wide(V.barrier(0.8, { f: 440 }), 0.6, 0.25, 0.7); } }
    } });

  A_('alNigredo3', '黑化大成 · 渡鴉之夜', 'ult', { cards: '黑化大成', text: '全場每秒 12 點毒傷 5 秒,受傷 +25%',
    idea: '渡鴉群從遠處掠過(好幾聲遠遠的渡鴉 + 一大片翅膀拍動,從左到右)→ 地面黑化:蝕紋往外擴(低沉的腐蝕、像泥土裡的冒泡)5 秒 → 每秒毒傷:靛綠的蝕印閃一下(短的腐蝕嘶 + 泥泡)→ 霧退。',
    stages: {
      prep: { t0: 0, len: 2, fn(c) { const { V } = c; vial(c, 0, 52, 0.7); [0.1, 0.35, 0.6].forEach((t, i) => c.put(V.crowCaw({ f: 650 + i * 80 }), t, 0.08, -0.7 + i * 0.7)); c.put(V.wingFlaps(6, 0.07, { size: 1 }), 0.15, 0.3, t => -0.8 + t * 1.6); } },
      sustain: { on: 'zone', fn(c) { const { V } = c; c.wide(V.molten(c.dur), 0, 0.15, 1); c.wide(V.wind(c.dur, { lo: 150, hi: 600 }), 0, 0.2, 1); } },
      impact: { on: 'hit', g2: 0.9, len: 0.7, fn(c) { const { V } = c; c.wide(V.fizz(0.25), 0, 0.15, 0.8); c.put(V.impact({ w: 0.5, tone: 190, crack: 0, mid: 1.1, knock: 1.2 }), 0, 0.4, 0); c.put(V.bubbles(0.2, 40, { lo: 150, hi: 500 }), 0.02, 0.2, 0); } },
      tail: { on: 'end', len: 1.6, fn(c) { const { V } = c; c.wide(V.wind(1.2, { lo: 200, hi: 800 }), 0, 0.15, 1); c.put(V.crowCaw({ f: 600 }), 0.4, 0.05, 0.8); } }
    } });

  A_('alAlbedo3', '白化大成 · 白鴿聖光', 'ult', { cards: '白化大成', text: '全場 40 點聖光、凍結 1.5 秒,自己回 20 血',
    idea: '一群白鴿振翅升起(很多柔軟的翅膀聲 + 鴿子咕咕)→ 白化聖光從天上落下:明亮純淨的合唱和弦往下降 → 落到全場:巨大但柔和的聖光衝擊 + 冰霜爬上每隻怪 → 回血:溫暖的鐘。',
    stages: {
      prep: { t0: 0, len: 1.4, fn(c) { const { V } = c; vial(c, 0, 79, 0.6, false); c.wide(V.wingFlaps(8, 0.06, { size: 0.8 }), 0.05, 0.3, 1); c.wide(V.choir([79, 83, 86], 1, { vowel: 'oo', voices: 3, lp: 4000, env: [[0, 0], [0.5, 1], [1, 0.6]] }), 0.2, 0.15, 1); } },
      impact: { on: 'hit', max: 1, len: 2.4, fn(c) { const { V } = c; c.wide(V.choir([67, 71, 74, 79], 2, { vowel: 'ah', voices: 3, lp: 3800, env: [[0, 0], [0.05, 1], [2, 0]] }), 0, 0.3, 1); c.put(V.impact({ w: 1.2, tone: 200, crackF: 2200, crack: 0.8, mid: 1.3, knock: 1.4, subG: 0.5 }), 0, 0.75, 0); c.wide(V.iceCrack(0.5), 0.05, 0.3, 1); c.wide(V.crystalGrow(0.6, { f: 600, n: 10, oct: 1.3 }), 0.1, 0.2, 1); } },
      release: { on: 'heal', len: 1.8, fn(c) { const { V } = c; c.wide(V.healChime({ root: 67, seq: [0, 4, 7, 12, 16] }), 0.5, 0.3, 0.6); } },
      tail: { t0: 1.5, len: 1, fn(c) { const { V } = c; c.wide(V.hail(0.5, 25, { f: 3000 }), 0, 0.15, 1); } }
    } });

  A_('alCitrin3', '黃化大成 · 黃金日輪', 'ult', { cards: '黃化大成', text: '日輪繞身 6 秒,8 道光刃伸縮,各 20 點並推開',
    idea: '黃金日輪亮起(厚重溫暖的金鐘 + 一陣上升的金色光點)→ 6 秒裡日輪繞身(低的光輪嗡,隨轉動左右移)+ 8 道光刃一伸一縮(光刃伸出的「咻」與縮回)→ 推中:金色弧波的實心擊。',
    stages: {
      prep: { t0: 0, len: 1.4, fn(c) { const { V } = c; vial(c, 0, 72, 0.7); c.put(V.bell(mt(48), 1.4, { lp: 3500, ratios: [0.5, 1, 1.5, 2, 3], amps: [0.5, 1, 0.5, 0.3, 0.15] }), 0.05, 0.3, 0); c.wide(V.goldShimmer(1, { root: 76 }), 0.1, 0.15, 0.8); } },
      sustain: { t0: 0.1, len: 6.2, fn(c) { const { V } = c; c.put(V.beamHum(6, 131, { stream: 0.2 }), 0, 0.2, t => Math.sin(t * 2.2) * 0.6); for (let i = 0; i < 8; i++) c.put(V.whoosh(0.18, { f0: 600, f1: 1600, q: 2, peak: 0.4 }), 0.2 + i * 0.7, 0.12, Math.sin(i * 0.8) * 0.8); } },
      impact: { on: 'hit', g2: 0.9, len: 0.8, fn(c) { const { V } = c; c.put(V.impact({ w: 0.7, tone: 210, crackF: 2200, crack: 0.8, mid: 1.2, knock: 1.3 }), 0, 0.6, (c.R() - 0.5) * 0.6); c.put(V.metal(784, 0.3, { ratios: [1, 2.76, 5.4], lp: 5000 }), 0, 0.1, 0); } }
    } });

  A_('alWedding', '化學婚禮 · 雌雄同體', 'ult', { cards: '化學婚禮', text: '日王與月后沿 8 字交錯飛 6 秒,輪流射日炎、月霜,每 0.4 秒一發 20 點;回 20 血',
    idea: '婚禮的鐘:一暖一冷兩聲大鐘(日王、月后)+ 合唱 → 6 秒裡兩個光靈沿 8 字交錯(一個暖嗡、一個冷嗡,左右穿梭)→ 輪流發射:日炎(火的「呼」)與月霜(冰的「嘶」)交替 → 命中:火的爆與冰的裂交替 → 回血。',
    stages: {
      prep: { t0: 0, len: 1.6, fn(c) { const { V } = c; vial(c, 0, 69, 0.6, false); c.put(V.bell(mt(57), 1.4, { lp: 3800, ratios: [0.5, 1, 1.2, 1.5, 2, 3], amps: [0.5, 1, 0.4, 0.4, 0.25, 0.12] }), 0.05, 0.25, -0.4); c.put(V.bell(mt(64), 1.4, { lp: 5000, ratios: [0.5, 1, 1.2, 1.5, 2, 3], amps: [0.5, 1, 0.4, 0.4, 0.25, 0.12] }), 0.2, 0.22, 0.4); c.wide(V.choir([57, 64, 69, 76], 1.2, { vowel: 'ah', voices: 3, lp: 3600 }), 0.25, 0.15, 1); } },
      sustain: { on: 'zone', fn(c) { const { V } = c; c.put(V.beamHum(c.dur, 165, { stream: 0 }), 0, 0.12, t => Math.sin(t * 2.1)); c.put(V.beamHum(c.dur, 247, { stream: 0 }), 0, 0.1, t => -Math.sin(t * 2.1)); } },
      travel: { on: 'shot', each: 2, cycle: true, cut: true, g2: 1, fn(c) { const { V } = c; if ((c.i || 0) % 2 === 0) c.put(V.ignite(0.2), 0, 0.25, -0.4); else c.put(V.iceCrystal(1400, { t60: 0.2 }), 0, 0.15, 0.4); c.put(V.whoosh(Math.min(0.3, c.dur + 0.05), { f0: 600, f1: 1800, q: 2, peak: 0.4 }), 0, 0.18, 0); } },
      impact: { on: 'hit', each: 2, cycle: true, g2: 0.9, len: 0.7, fn(c) { const { V } = c; const sun = (c.i || 0) % 2 === 0; c.put(V.impact({ w: 0.5, tone: sun ? 200 : 250, crackF: sun ? 1800 : 2800, crack: 0.8, mid: 1 }), 0, 0.5, sun ? -0.3 : 0.3); if (sun) c.put(V.fireBlast(0.3, { subG: 0.15 }), 0, 0.25, -0.3); else c.put(V.iceCrack(0.2), 0, 0.25, 0.3); } },
      release: { on: 'heal', max: 1, len: 1.6, fn(c) { const { V } = c; c.wide(V.healChime({ root: 69, seq: [0, 4, 7, 12] }), 0.3, 0.25, 0.6); } }
    } });

  if (typeof module !== 'undefined' && module.exports) module.exports = true;
})(typeof self !== 'undefined' ? self : this);
