/* 秘儀地城 · 平衡盤點表產生器(3.67.0)
   從真的載入的資料(index.html 的每一支程式)算出:Boss 樓層表、流派相性分配、六派牌組、全部遺物、天賦與覺醒。
   用法:node tools/balance-inventory.mjs > docs/遊戲設計/秘儀地城-平衡盤點.md
         node tools/balance-inventory.mjs --aff   只印相性分配(改相性表時對照用) */
import { bootArcade } from '../tests/arcade-vm.mjs';
import { readFileSync, readdirSync } from 'node:fs';
const { run, loadErr } = bootArcade();
/* 有些遺物不是掛勾,而是在引擎、流派機制裡直接查「有沒有這件」(ownedRelic / hasRelic):搜原始碼找出來 */
const SRC = readdirSync(new URL('../js/arcade/', import.meta.url)).filter(f => /^0[3-9]/.test(f) && f.endsWith('.js'))
  .map(f => readFileSync(new URL('../js/arcade/' + f, import.meta.url), 'utf8')).join('\n');
const inline = id => new RegExp(`['"]${id}['"]`).test(SRC);
if (loadErr.length) { console.error(loadErr.join('\n')); process.exit(1); }
const affOnly = process.argv.includes('--aff');
const J = JSON.parse(await run(String.raw`(() => {
  const G = ArcGame;
  const SC = ARC_SCHOOLS.map(s => s.id);
  const boss = [];
  for (let f = 1; f <= 100; f++) {
    const kind = G.floorKind(f); if (kind === 'normal') continue;
    const type = G.bossType(f), def = ARC_BOSSES[type], mini = G.bossIsMini(f);
    G.wave = 10; const S = G.scale(f); G.wave = 1;
    const phases = [];
    const P = def.phases || 1;
    for (let ph = 1; ph <= P; ph++) {
      G.boss = { type, phase: ph };
      const a = arcBossAffinity(f);
      phases.push({ weak: a ? a.weak : null, weak2: a && a.weak2 || null, resist: a ? a.resist : null, resist2: a && a.resist2 || null });
    }
    G.boss = null;
    boss.push({ f, kind, type, name: def.name, mini, hp: Math.round(def.hp * S.hp * (mini ? 0.55 : 1)), dmg: Math.round(def.dmg * S.dmg), phases,
      tier: typeof ArcBossKit !== 'undefined' && ArcBossKit.tierOf ? ArcBossKit.tierOf(type, f) : null });
  }
  const relicFx = typeof ArcRelicFx !== 'undefined' ? ArcRelicFx : {};
  const relics = ARC_RELICS.map(d => ({ id: d.id, code: d.code, pool: d.pool, name: d.name, up: !!d.up, rarity: d.rarity || null,
    tiers: d.up ? [1, 2, 3].map(l => arcRelicTier(d, l)) : [arcRelicTier(d, 0)],
    hooks: Object.keys(relicFx[d.id] || {}).filter(k => typeof relicFx[d.id][k] === 'function'),
    mod: d.mod ? Object.keys(d.mod) : [], text: d.text || (d.texts ? d.texts.join(' / ') : '') }));
  const decks = SC.map(s => { const D = arcDeck(s); const dm = D.cards.map(c => c.dmg || 0).filter(Boolean);
    return { s, name: arcSchoolName(s), cards: D.cards.length, avgDmg: dm.length ? +(dm.reduce((a, b) => a + b, 0) / dm.length).toFixed(1) : 0,
      combos: D.combos.filter(c => !c.ult).length, ults: D.combos.filter(c => c.ult).map(c => c.name) }; });
  const tree = ARC_TREE.map(n => ({ id: n.id, kind: n.kind, gate: n.gate, name: n.name, max: n.max, key: n.key, per: n.per, mod: n.mod }));
  const awaken = ARC_SCHOOL_TALENTS.map(n => ({ s: n.school, tier: n.tier, name: n.name, mod: n.mod, text: n.text }));
  return JSON.stringify({ SC, boss, relics, decks, tree, awaken, gates: ARC_AWAKEN_GATE });
})()`));

const zh = { rune: '盧恩', tarot: '塔羅', iching: '易經', astro: '占星', ganzhi: '干支', alchemy: '煉金' };
const kindZh = { mini: '小 Boss', boss: '大 Boss', gate: '守門者' };
const segs = [[1, 20], [21, 40], [41, 60], [61, 80], [81, 100]];
/* 一層的相性:每一階段各算一次(第 100 層三階段,每階段權重 1/3) */
function affCount(lo, hi) {
  const c = Object.fromEntries(J.SC.map(s => [s, { w: 0, r: 0 }]));
  J.boss.filter(b => b.f >= lo && b.f <= hi).forEach(b => {
    const k = 1 / b.phases.length;
    b.phases.forEach(p => {
      [p.weak, p.weak2].filter(Boolean).forEach(s => { c[s].w += k; });
      [p.resist, p.resist2].filter(Boolean).forEach(s => { c[s].r += k; });
    });
  });
  return c;
}
const fmt = v => Number.isInteger(v) ? String(v) : v.toFixed(2);
const out = [];
const P = s => out.push(s);
function affTable() {
  P('| 流派 | ' + segs.map(([a, b]) => `${a}–${b} 有利/不利`).join(' | ') + ' | 全部 有利/不利 |');
  P('|---|' + segs.map(() => '---').join('|') + '|---|');
  const all = affCount(1, 100);
  J.SC.forEach(s => P(`| ${zh[s]} | ` + segs.map(([a, b]) => { const c = affCount(a, b)[s]; return `${fmt(c.w)} / ${fmt(c.r)}`; }).join(' | ') + ` | ${fmt(all[s].w)} / ${fmt(all[s].r)} |`));
}
if (affOnly) { affTable(); console.log(out.join('\n')); process.exit(0); }

P('# 秘儀地城 · 平衡盤點表(程式產生)');
P('');
P('> 由 `node tools/balance-inventory.mjs` 從實際載入的資料算出來,不要手改;改了資料重跑一次。');
P('> 數值:Boss 生命 = 基礎 × 第 10 間的樓層倍率(`scale`)× 縮小版 0.55;傷害同理。不利(抗)只在 20 層起生效。');
P('');
P('## 1. Boss 樓層表');
P('');
P('| 層 | 種類 | Boss | 生命 | 傷害 | 有利流派(怕) | 不利流派(抗) |');
P('|---|---|---|---|---|---|---|');
J.boss.forEach(b => {
  const ph = b.phases.map((p, i) => (b.phases.length > 1 ? `${i + 1}階 ` : '') + [p.weak, p.weak2].filter(Boolean).map(s => zh[s]).join('、')).join(';');
  const rs = b.phases.map((p, i) => (b.phases.length > 1 ? `${i + 1}階 ` : '') + ([p.resist, p.resist2].filter(Boolean).map(s => zh[s]).join('、') || '—')).join(';');
  P(`| ${b.f} | ${kindZh[b.kind]}${b.mini ? '(縮小版)' : ''} | ${b.name}${b.tier ? ` · ${b.tier}` : ''} | ${b.hp.toLocaleString()} | ${b.dmg} | ${ph} | ${rs} |`);
});
P('');
P('## 2. 流派相性分配(每段樓層)');
P('');
P('第 100 層三階段各算 1/3 層。');
P('');
affTable();
P('');
P('## 3. 六派牌組');
P('');
P('| 流派 | 不同牌 | 單牌平均傷害(有寫傷害的牌) | 組合技 | 大招 |');
P('|---|---|---|---|---|');
J.decks.forEach(d => P(`| ${d.name} | ${d.cards} | ${d.avgDmg} | ${d.combos} | ${d.ults.join('、')} |`));
P('');
P('## 4. 天賦樹與流派覺醒');
P('');
const byGate = {};
J.tree.forEach(n => { (byGate[n.gate] = byGate[n.gate] || []).push(n); });
P('| 開放層數 | 節點數 | 小 / 大 / 核心 / 終點 |');
P('|---|---|---|');
Object.keys(byGate).sort((a, b) => a - b).forEach(g => { const L = byGate[g]; const c = k => L.filter(n => n.kind === k).length;
  P(`| ${g} | ${L.length} | ${c('small')} / ${c('big')} / ${c('core')} / ${c('end')} |`); });
P('');
P(`流派覺醒門檻(總通關層數):${J.gates.join(' / ')}。`);
P('');
P('| 流派 | 階 | 名稱 | 效果 |');
P('|---|---|---|---|');
J.awaken.forEach(a => P(`| ${zh[a.s] || a.s} | ${a.tier + 1} | ${a.name} | ${(a.text || JSON.stringify(a.mod)).replace(/\|/g, '/')} |`));
P('');
P('## 5. 全部遺物');
P('');
P(`共 ${J.relics.length} 組(可升級的 I/II/III 算一組)。稀有度 1 銅 / 2 銀 / 3 金 / 4 幻彩。「掛勾」是遺物效果實際接在哪些時機上;沒有掛勾又沒有屬性加成的遺物會被標成【無效果】。`);
P('');
P('| 池 | id | 名稱 | 稀有度 | 掛勾 | 屬性 | 說明 |');
P('|---|---|---|---|---|---|---|');
J.relics.forEach(r => P(`| ${r.pool === 'gen' ? '通用' : zh[r.pool]} | ${r.id} | ${r.name} | ${r.tiers.join('/')} | ${r.hooks.join(' ') || (inline(r.id) ? '(寫在引擎裡)' : r.mod.length ? '' : '【無效果】')} | ${r.mod.join(' ')} | ${(r.text || '').replace(/\|/g, '/').replace(/\n/g, ' ')} |`));
console.log(out.join('\n'));
