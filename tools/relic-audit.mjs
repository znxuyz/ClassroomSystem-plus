/* 秘儀地城 · 逐件遺物審查(3.72.0,使用者 12/29 大型改版第四階段)
   ────────────────────────────────────────────
   每一件遺物「只帶這一件」打同一場,跟「什麼都不帶」比(群怪看清場秒數、木樁看 30 秒 DPS):
     · 群怪(第 35 層)、木樁(第 45 層單一目標,代表打王);每格 2 個種子,基準 6 個種子平均
     · 流派專屬遺物只用那一派打;通用遺物每件輪流給兩派(六派輪著分,每派分到的件數一樣)
     · 可升級的遺物,I 級和 III 級各打一次
   每一列:比沒帶遺物快幾 %(負的 = 變慢)、受到的傷害少幾 %、遺物自己打出幾 % 的傷害。
   用法:node tools/relic-audit.mjs --out /tmp/relics.json      (約 1,000 場,4 核心 20~30 分鐘)
         node tools/relic-audit.mjs --only thorHammer,bragiHarp  只審這幾件
         node tools/relic-audit.mjs --md /tmp/relics.json > docs/遊戲設計/秘儀地城-遺物審查.md
   機器人不是學生:數字只拿來互相比較,找「完全沒用」和「明顯壞掉」的遺物。 */
import { bootArcade } from '../tests/arcade-vm.mjs';
import { runSim } from './balance-sim.mjs';
import { readFileSync, writeFileSync } from 'node:fs';

const SCHOOLS = ['rune', 'tarot', 'iching', 'astro', 'ganzhi', 'alchemy'];
const ZH = { rune: '盧恩', tarot: '塔羅', iching: '易經', astro: '占星', ganzhi: '干支', alchemy: '煉金' };
const ENC = [{ enc: 'group', floor: 35 }, { enc: 'single', floor: 45 }];
const SEEDS = +(process.argv.includes('--seeds') ? process.argv[process.argv.indexOf('--seeds') + 1] : 2), BASE_SEEDS = 6;
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : (process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : '1'); };

async function relicList() {
  const { run, loadErr } = bootArcade();
  if (loadErr.length) throw new Error(loadErr.join('; '));
  return JSON.parse(await run(`JSON.stringify(ARC_RELICS.map(d => ({ id: d.id, name: d.name, pool: d.pool || null, up: !!d.up,
    rarity: d.rarity || null, tier: arcRelicTier(d, d.up ? 1 : 0), tier3: d.up ? arcRelicTier(d, 3) : null })))`));
}

function scenariosFor(relics) {
  const L = [];
  for (const sc of SCHOOLS) for (const E of ENC) for (let seed = 1; seed <= BASE_SEEDS; seed++) L.push({ school: sc, floor: E.floor, tier: 'none', skill: 'normal', enc: E.enc, seed, neutral: true, base: true });
  let k = 0;
  for (const r of relics) {
    const schools = SCHOOLS.includes(r.pool) ? [r.pool] : [SCHOOLS[k % 6], SCHOOLS[(k + 3) % 6]];
    if (!SCHOOLS.includes(r.pool)) k++;
    for (const lv of r.up ? [1, 3] : [1]) for (const sc of schools) for (const E of ENC) for (let seed = 1; seed <= SEEDS; seed++)
      L.push({ school: sc, floor: E.floor, tier: 'none', skill: 'normal', enc: E.enc, seed, neutral: true, relic: r.id, relicLv: lv });
  }
  return L;
}

function toMd(rows, relics) {
  /* 基準:同一派、同一種戰鬥、6 個種子的平均。群怪看清場秒數,木樁看 30 秒的 DPS(不會打完,變動小) */
  const base = {};
  rows.filter(r => r.base).forEach(r => { const k = r.school + r.enc, b = base[k] = base[k] || { t: 0, dps: 0, tk: 0, n: 0 };
    b.t += (r.timeout ? 150 : r.t) || 150; b.dps += r.dps || 0; b.tk += r.takenPerMin || 0; b.n++; });
  Object.values(base).forEach(b => { b.t /= b.n; b.dps /= b.n; b.tk /= b.n; });
  const T = r => (r.timeout ? 150 : r.t) || 150;
  const by = {}; rows.filter(r => r.relic).forEach(r => { (by[r.relic + '@' + r.relicLv] = by[r.relic + '@' + r.relicLv] || []).push(r); });
  /* 每一派、每一種戰鬥:「帶一件遺物」的中位數每秒傷害。比較時除以它,才不會因為那一派沒遺物時特別弱(占星、塔羅)就把分到那一派的遺物都算成很強 */
  const medDps = {};
  { const g = {}; rows.filter(r => r.relic).forEach(r => { (g[r.school + r.enc] = g[r.school + r.enc] || []).push(r.dps || 0); });
    Object.entries(g).forEach(([k, v]) => { v.sort((a, b) => a - b); medDps[k] = v[Math.floor(v.length / 2)] || 1; }); }
  const stat = L => {
    const g = E => { const x = L.filter(r => r.enc === E); if (!x.length) return null;
      /* 群怪:沒帶遺物多半 150 秒打不完,所以兩種都看每秒傷害(群怪也記在清場秒數欄的說明裡) */
      const sp = x.reduce((a, r) => { const b = base[r.school + E]; return a + (b.dps ? r.dps / b.dps - 1 : 0); }, 0) / x.length;
      const tk = x.reduce((a, r) => { const b = base[r.school + E]; return a + (b.tk ? 1 - r.takenPerMin / b.tk : 0); }, 0) / x.length;
      const rp = x.reduce((a, r) => a + (r.relicPct || 0), 0) / x.length;
      const rel = x.reduce((a, r) => a + (r.dps || 0) / medDps[r.school + E], 0) / x.length;   // 跟同一派其他遺物比:1 = 一般
      return { sp, tk, rp, rel }; };
    return { g: g('group'), b: g('single') };
  };
  const pct = v => v == null ? '—' : (v >= 0 ? '+' : '') + Math.round(v * 100) + '%';
  const out = [];
  out.push('# 秘儀地城 · 逐件遺物審查(機器人模擬)', '',
    '由 `node tools/relic-audit.mjs` 產生。每一件只帶它自己,跟「什麼都不帶」打同一場比;群怪 = 第 35 層一般戰鬥(最多 150 秒)、木樁 = 第 45 層單一目標打 30 秒(代表打王),兩種都看每秒傷害(沒帶遺物時群怪多半打不完,秒數比不出來),一般操作,每格 2 場、基準 6 場平均。',
    '「傷害」= 每秒傷害比沒帶遺物多幾 %;「受傷」= 每分鐘受到的傷害少幾 %;「自傷」= 遺物自己打出來的傷害占全部幾 %(寫在引擎裡的遺物算在流派裡,這欄會是 0)。',
    '判定:**沒用** = 群怪和木樁的傷害都多不到 3%、受傷也少不到 5%;**很強** = 每秒傷害是同一派帶別件遺物時(中位數)的 1.8 倍以上(「同派比」欄)。只是初篩,機器人沒有走位技巧、也不會撿東西,跟觸發條件(撿金幣、受傷、連殺)有關的遺物容易被低估。', '');
  const relOf = s => ((s.g ? s.g.rel : 1) + (s.b ? s.b.rel : 1)) / 2;
  const flag = s => {
    const best = Math.max(s.g ? s.g.sp : -1, s.b ? s.b.sp : -1), tk = Math.max(s.g ? s.g.tk : 0, s.b ? s.b.tk : 0);
    if (relOf(s) >= 1.8) return '很強';
    if (best < 0.03 && tk < 0.05) return '沒用';
    return '';
  };
  const groups = [['通用', relics.filter(r => !SCHOOLS.includes(r.pool))], ...SCHOOLS.map(s => [ZH[s], relics.filter(r => r.pool === s)])];
  const summary = { weak: [], strong: [] };
  for (const [name, L] of groups) {
    out.push(`## ${name}(${L.length} 件)`, '', '| 遺物 | 等級 | 群怪傷害 | 群怪受傷 | 木樁傷害 | 木樁受傷 | 自傷 | 同派比 | 判定 |', '|---|---|---|---|---|---|---|---|---|');
    for (const r of L) for (const lv of r.up ? [1, 3] : [1]) {
      const x = by[r.id + '@' + lv]; if (!x) continue;
      const s = stat(x), f = flag(s);
      if (f === '沒用' && lv === (r.up ? 3 : 1)) summary.weak.push(r.name);
      if (f === '很強') summary.strong.push(r.name + (r.up ? ' ' + 'I'.repeat(lv) : ''));
      out.push(`| ${r.name} \`${r.id}\` | ${r.up ? 'I'.repeat(lv) : '—'} | ${pct(s.g && s.g.sp)} | ${pct(s.g && s.g.tk)} | ${pct(s.b && s.b.sp)} | ${pct(s.b && s.b.tk)} | ${s.g || s.b ? Math.round(((s.g ? s.g.rp : 0) + (s.b ? s.b.rp : 0)) / ((s.g ? 1 : 0) + (s.b ? 1 : 0)) * 100) + '%' : '—'} | ${relOf(s).toFixed(2)} | ${f} |`);
    }
    out.push('');
  }
  out.splice(6, 0, `**很強(${summary.strong.length}):** ${summary.strong.join('、') || '無'}`, '', `**升到最高還是沒用(${summary.weak.length}):** ${summary.weak.join('、') || '無'}`, '');
  return out.join('\n');
}

const relics = await relicList();
if (arg('md')) {
  const rows = JSON.parse(readFileSync(arg('md'), 'utf8'));
  process.stdout.write(toMd(rows, relics) + '\n');
} else {
  const only = arg('only') ? arg('only').split(',') : null;
  const list = scenariosFor(only ? relics.filter(r => only.includes(r.id)) : relics);
  const t0 = Date.now();
  const rows = await runSim({ list, onRow: (r, i, n) => { if (i % 25 === 0) process.stderr.write(`\r${i}/${n}`); } });
  process.stderr.write(`\n${rows.length} 場,${((Date.now() - t0) / 1000).toFixed(0)} 秒\n`);
  writeFileSync(arg('out', '/tmp/relics.json'), JSON.stringify(rows));
}
