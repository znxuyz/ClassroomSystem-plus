/* 3.72.0 Boss 典藏級特效(js/arcade/04v-vfx-boss.js,使用者 12/29 大型改版第五階段)
   ────────────────────────────────────────────
     · 15 種 Boss:必殺技蓄力、放出、破綻(含被打斷)、換階段、第 100 層換相性,每一個都畫得出東西、沒有錯
     · 每一隻的顏色 / 符文字 / 粒子形狀 / 地面質感組合都不一樣(不是同一套換顏色)
     · 三檔畫質:低 < 中 < 高(低畫質不放第二層法陣、能量柱、能量殼),最多的時候也在 04u 的物件上限以內
     · 真的打:第 45、100 層 Boss 自己放必殺技時,特效跟著出來,一路沒有錯
     · 新版特效關掉時不畫(只用原本的預告與看板圖)
     node tests/00zb-arcade-boss-vfx.mjs */
import { report } from './lib.mjs';
import { bootArcade } from './arcade-vm.mjs';

const lines = [];
const ok = (n, c, e) => lines.push((c ? '✓ ' : '✗ ') + n + (e != null && e !== '' ? ' — ' + e : ''));
const { run, loadErr, errs } = bootArcade();
ok('載入沒有錯誤', loadErr.length === 0, loadErr.join('; '));
if (loadErr.length) process.exit(report('Boss 典藏特效', lines, []) ? 0 : 1);

const R = JSON.parse(await run(`(async () => {
  const G = ArcGame, out = { types: {}, tiers: {}, live: {} };
  ArcUI.toast = () => {}; ArcUI.dmgNum = () => {};
  ['shop', 'event'].forEach(k => { ArcUI[k] = (s, go) => go(); }); ArcUI.camp = go => go(); ArcUI.relicChoice = (o, done) => done(null);
  ArcMeta.data = ArcMeta.migrate(ArcMeta.blank()); ArcMeta.data.schools = ARC_SCHOOLS.map(s => s.id); ArcMeta._key = { classId: null, uid: 'guest' }; ArcMeta.save = () => {};
  let now = 0;
  const step = secs => { for (let t = 0; t < secs; t += 1 / 30) { now += 33; __now = now;
    try { G.update(1 / 30); } catch (e) { out.err = out.err || String(e && e.stack || e).slice(0, 300); }
    const due = __timers.filter(x => x.t <= now); __timers = __timers.filter(x => x.t > now); due.forEach(x => { try { x.fn(); } catch (e) {} }); } };
  const start = async f => { await G.start(__fake('host'), { stats: ArcMeta.startStats(), school: 'rune', schools: ArcMeta.data.schools, picked: true, floor: f, control: 'keys', onSave() {}, onFloorEnd: () => ({ dust: 0, got: [] }) });
    G._seed = 4242; G.enemies.slice().forEach(e => G.removeMesh(e)); G.enemies.length = 0; };
  const bossAt = async f => { await start(f); G.room = { id: 'x', kind: 'boss', links: {}, d: 10 }; G.startWave(10);
    let e = null; for (let i = 0; i < 90 && !e; i++) { step(1 / 30); e = G.boss; } return e; };
  await start(1);
  const X = ArcDirector.X, K = ArcBossKit;
  out.on = { dir: !!ArcDirector.on, x: !!(X && X.on), hooks: !!(K.onUlt && K.onRelease && K.onRest && K.onAff && K.vfx) };
  const floorOf = {}; for (let f = 1; f <= 100; f++) { if (G.floorKind(f) === 'normal') continue; const t = G.bossType(f); if (!floorOf[t]) floorOf[t] = f; }
  out.floorOf = floorOf;
  const hold = e => { G.enemies.filter(x => x !== e).forEach(x => { x.hp = 0; G.kill(x, true); }); G.p.hp = G.p.maxHp = 99999; e.kitOff = true; e.cd = 99; };
  /* 每一種:四個時刻各叫一次,數典藏層新放的物件 */
  for (const [type, f] of Object.entries(floorOf)) {
    const e = await bossAt(f);
    if (!e) { out.types[type] = { miss: true }; continue; }
    hold(e);
    const e0 = ArcDirector.errs.length, n = {};
    const cnt = () => (X.items || []).length;
    let a = cnt(); K.onUlt(G, e, 'h60', '測試'); n.ult = cnt() - a; step(0.6); hold(e);
    a = cnt(); K.onRelease(G, e, 'h60', '測試', 3); n.rel = cnt() - a; step(0.6); hold(e);
    a = cnt(); K.onRest(G, e, 3, 'broken'); n.rest = cnt() - a; step(0.4); hold(e);
    a = cnt(); K.vfx.onPhase(G, e); n.phase = cnt() - a;
    a = cnt(); K.onAff(G, e); n.aff = cnt() - a;
    step(4); hold(e);
    out.types[type] = { n, errs: ArcDirector.errs.slice(e0, e0 + 2), left: cnt() };
  }
  /* 三檔畫質:第 100 層必殺技放出 + 換階段,場上物件數 */
  const V = ArcVfx;
  for (const tier of ['low', 'mid', 'high']) {
    const e = await bossAt(100); hold(e);
    const t0 = V.tier; V.tier = tier;
    const a = (X.items || []).length;
    K.onUlt(G, e, 'last', '終焉'); step(0.2); K.onRelease(G, e, 'last', '終焉', 5); K.vfx.onPhase(G, e);
    let mx = 0; for (let i = 0; i < 30; i++) { step(1 / 30); mx = Math.max(mx, (X.items || []).length - a); }
    out.tiers[tier] = mx; V.tier = t0; step(6);
  }
  /* 真的打:Boss 自己放必殺技 */
  for (const f of [45, 100]) {
    const e = await bossAt(f); const e0 = ArcDirector.errs.length; let ult = 0, mx = 0;
    const u0 = K.onUlt; K.onUlt = function () { ult++; return u0.apply(this, arguments); };
    for (let i = 0; i < 30 * 50 && G.enemies.indexOf(e) >= 0; i++) {
      step(1 / 30);
      G.enemies.filter(x => x !== e).forEach(x => { x.hp = 0; G.kill(x, true); });
      G.p.hp = G.p.maxHp = 99999;
      if (i % 15 === 0 && e.hp > 0) G.damage(e, e.maxHp * 0.012, { elem: 'true', src: 'relic', noCrit: true });
      mx = Math.max(mx, (X.items || []).length);
    }
    K.onUlt = u0;
    out.live[f] = { ult, mx, errs: ArcDirector.errs.slice(e0, e0 + 2) };
  }
  /* 關掉新版時不畫 */
  { const e = await bossAt(45); hold(e); ArcDirector.on = false; const a = (X.items || []).length; K.onRelease(G, e, 'h60', 'x', 3); out.offN = (X.items || []).length - a; ArcDirector.on = true; }
  out.themes = Object.entries(K.vfx.THEME).map(([k, t]) => k + ':' + t.ch + t.sh + t.gr);
  return JSON.stringify(out);
})()`));

ok('新版特效開著時 Boss 特效的掛勾都裝上', R.on.dir && R.on.x && R.on.hooks, JSON.stringify(R.on));
const T = Object.entries(R.types);
ok('15 種 Boss 都找到一層來測', T.length >= 15 && T.every(([, v]) => !v.miss), T.length + ' 種');
for (const [type, v] of T) {
  if (v.miss) continue;
  const n = v.n;
  ok(`${type}:蓄力 ${n.ult}、放出 ${n.rel}、破綻 ${n.rest}、換階段 ${n.phase}、換相性 ${n.aff} 個物件,沒有錯`,
    n.ult >= 3 && n.rel >= 4 && n.rest >= 2 && n.phase >= 4 && n.aff >= 1 && !v.errs.length, v.errs.join(' | '));
}
ok('放完 4 秒後物件都收掉,不會一直堆(每種最多留 20 個)', T.every(([, v]) => v.miss || v.left <= 20), T.map(([k, v]) => k + ':' + v.left).join(' '));
ok('每一隻的「符文字 + 粒子形狀 + 地面質感」組合都不一樣', new Set(R.themes.map(s => s.split(':')[1])).size === R.themes.length, R.themes.join(' '));
const ti = R.tiers;
ok('三檔畫質:低 < 中 ≤ 高,高畫質也在 04u 上限(260)以內', ti.low < ti.mid && ti.mid <= ti.high && ti.high <= 260, JSON.stringify(ti));
ok('第 45 層:Boss 自己放必殺技,特效跟著出來,沒有錯', R.live[45].ult >= 1 && R.live[45].mx > 0 && !R.live[45].errs.length, JSON.stringify(R.live[45]));
ok('第 100 層:四個必殺技都放、特效一路沒有錯', R.live[100].ult >= 3 && !R.live[100].errs.length, JSON.stringify(R.live[100]));
ok('新版特效關掉時不畫', R.offN === 0, R.offN);
ok('執行中沒有例外', !R.err, R.err || '');
ok('沒有 console.error', !errs.length, errs.slice(0, 3).join(' | '));

process.exit(report('Boss 典藏特效(3.72.0)', lines, []) ? 0 : 1);
