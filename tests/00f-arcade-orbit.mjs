/* 環繞技能的轉法(3.10.6)
   ────────────────────────────────────────────
   使用者說「環繞自身類的技能容易造成玩家扣血,環繞的範圍太小,怪碰到玩家會直接扣血」。
   改成每招有自己的轉法(path),打到會把怪推開(knock)。不開瀏覽器,用 tests/arcade-vm.mjs 檢查:
     · 待命追擊(seek):怪在 4.5 格內,環繞物會飛過去撞、怪被推開,之後飛回身邊
     · 由外往內收網(in):剛放時在 4.2 格外,最後收到 1.4 格
     · 由內往外再收回(out)、交錯呼吸(breathe)、雙層反轉(dual)的半徑在範圍內
     · Boss 不會被推開
     · 太陽、兩儀、土星、木土大合相、金局劍陣、黃金日輪真的用上各自的轉法

     node tests/00f-arcade-orbit.mjs */
import { report } from './lib.mjs';
import { bootArcade } from './arcade-vm.mjs';

const lines = [];
const ok = (n, c, e) => lines.push((c ? '✓ ' : '✗ ') + n + (e ? ' — ' + e : ''));

const { run, loadErr, errs } = bootArcade();
ok('載入沒有錯誤', loadErr.length === 0, loadErr.join('; '));
if (loadErr.length) process.exit(report('環繞技能的轉法', lines, []) ? 0 : 1);

const r = JSON.parse(await run(`(async () => {
  const G = ArcGame, out = {};
  ArcMeta.data = ArcMeta.blank(); ArcMeta.data.schools = ARC_SCHOOLS.map(s => s.id); ArcMeta._key = { classId: null, uid: 'guest' };
  ArcMeta.save = () => {};
  await G.start(__fake('host'), { stats: ArcMeta.startStats(), school: 'rune', schools: ARC_SCHOOLS.map(s => s.id), picked: true, floor: 1, control: 'mouse',
    onSave: () => {}, onFloorEnd: () => ({ dust: 0, got: [] }) });
  G.W = 30; G.H = 30; G.pillars = [];
  const clear = () => { G.enemies.slice().forEach(e => G.removeMesh(e)); G.enemies.length = 0; G.orbit.forEach(o => G.removeMesh(o)); G.orbit.length = 0; };
  clear();
  G.enemyAI = () => {}; G.hurt = () => {}; G.nextStep = () => {}; G.waveCleared = () => {};
  ArcUI.toast = () => {}; ArcUI.banner = () => {};
  G.p.x = 0; G.p.z = 0;
  const mk = (x, z) => {
    const e = G.spawnAt({ x, z }, 'wisp', { delay: 0 });
    e.spawn = 0; e.hp = e.maxHp = 1e9; e.speed = 0; e.dmg = 0; e.tough = null;
    return e;
  };
  const step = secs => { for (let i = 0; i < secs * 60; i++) { G.time += 1 / 60; G.updateOrbit(1 / 60); G.updateEnemies(1 / 60); } };
  const dist = o => Math.round(Math.hypot(o.x - G.p.x, o.z - G.p.z) * 100) / 100;

  /* 1. 待命追擊 */
  const A = mk(0, 3.5);
  let hits = 0;
  const s = G.orbitAdd({ group: 't-seek', path: 'seek', rad: 1.7, speed: 4, life: 3, knock: 0.8, onTouch: e => { hits++; G.damage(e, 1, { elem: 'fire', src: 'card' }); } });
  let far = 0;
  for (let i = 0; i < 30; i++) { step(1 / 60); far = Math.max(far, dist(s)); }
  out.seek = { far, hits, enemyD: dist(A) };
  step(1.2);
  out.seekBack = { st: s.st, d: dist(s) };
  clear();

  /* 2. 由外往內收網 */
  const i0 = G.orbitAdd({ group: 't-in', path: 'in', rad: 1.7, speed: 2.4, life: 4 });
  step(1 / 60); out.inStart = dist(i0);
  step(3); out.inEnd = dist(i0);
  clear();

  /* 3. 其他三種的半徑範圍 */
  const rng = (path, n, secs) => {
    const os = []; for (let k = 0; k < n; k++) os.push(G.orbitAdd({ group: 't-' + path, path, rad: 2, speed: 2.6, life: 6 }));
    let lo = 99, hi = 0;
    for (let i = 0; i < secs * 60; i++) { G.time += 1 / 60; G.updateOrbit(1 / 60); os.forEach(o => { const d = dist(o); lo = Math.min(lo, d); hi = Math.max(hi, d); }); }
    const last = os.map(dist);
    clear();
    return { lo, hi, last };
  };
  out.out = rng('out', 4, 2.9);
  out.breathe = rng('breathe', 2, 2);
  out.dual = rng('dual', 2, 0.5);

  /* 4. Boss 不會被推開 */
  const B = mk(0, 1.7); B.boss = true;
  G.orbitAdd({ group: 't-boss', rad: 1.7, speed: 0, life: 1, knock: 0.8, dmg: 1 });
  step(0.3);
  out.bossKnock = !!B.knock;
  B.boss = false; clear();

  /* 5. 每一招真的用上各自的轉法 */
  const cast = (school, ids) => {
    clear(); G.setSchool(school);
    G.p.energy = 999;
    while (G.hand.length < ids.length) G.hand.push({ id: null, t: 9 });
    ids.forEach((id, i) => { G.hand[i] = { id, t: 0 }; });
    G.sel = ids.map((_, i) => i);
    G.phase = 'fight';
    G.cast();
    for (let i = 0; i < 60; i++) { G.time += 1 / 60; G.later.slice().forEach(l => { l.t -= 1 / 60; }); }
    const o = G.orbit.filter(o => o.group);
    return o.length ? { group: o[0].group, path: o[0].path, knock: o[0].knock, n: o.length } : null;
  };
  out.casts = {
    sowilo: cast('rune', ['sowilo']),
    iTwo: cast('iching', ['taiji', 'taiji']),
    pSaturn: cast('astro', ['pSaturn']),
    aGreatConj: cast('astro', ['pJupiter', 'pSaturn']),
    gzSanMetal: cast('ganzhi', ['snake', 'rooster', 'ox']),
    alCitrin3: cast('alchemy', ['conjoin', 'ferment', 'coagulate'])
  };
  return JSON.stringify(out);
})()`));

ok('待命追擊:怪在 3.5 格,環繞物飛出去撞到', r.seek.far >= 2.5 && r.seek.hits >= 1, JSON.stringify(r.seek));
ok('待命追擊:撞到的怪被推開(離主角超過 3.5 格)', r.seek.enemyD > 3.6, JSON.stringify(r.seek));
ok('待命追擊:撞完飛回身邊', Math.abs(r.seekBack.d - 1.7) < 0.3, JSON.stringify(r.seekBack));
ok('由外往內收網:剛放時在 4 格外', r.inStart > 4, String(r.inStart));
ok('由外往內收網:最後收到 1.4 格', Math.abs(r.inEnd - 1.4) < 0.1, String(r.inEnd));
ok('由內往外再收回:最近 1.3 格、最遠到 4.3 格附近', r.out.lo < 1.5 && r.out.hi > 4.1 && r.out.hi < 4.4, JSON.stringify(r.out));
ok('交錯呼吸:在 1.3～3.8 格之間,兩顆一內一外', r.breathe.lo >= 1.29 && r.breathe.hi <= 3.81 && Math.abs(r.breathe.last[0] - r.breathe.last[1]) > 0.5, JSON.stringify(r.breathe));
ok('雙層反轉:內圈 1.4、外圈 3.4', Math.abs(r.dual.last[0] - 1.4) < 0.05 && Math.abs(r.dual.last[1] - 3.4) < 0.05, JSON.stringify(r.dual));
ok('Boss 不會被推開', r.bossKnock === false);
const want = { sowilo: 'seek', iTwo: 'seek', pSaturn: 'in', aGreatConj: 'dual', gzSanMetal: 'out', alCitrin3: 'breathe' };
for (const [k, p] of Object.entries(want)) {
  const c = r.casts[k];
  ok(k + ' 用「' + p + '」轉法並會推開怪', !!c && c.path === p && c.knock > 0, JSON.stringify(c));
}
ok('沒有 console.error / 例外', errs.length === 0, errs.slice(0, 3).join('; '));

process.exit(report('環繞技能的轉法', lines, []) ? 0 : 1);
