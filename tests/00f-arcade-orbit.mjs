/* 環繞技能的轉法(3.10.6)
   ────────────────────────────────────────────
   使用者說「環繞自身類的技能容易造成玩家扣血,環繞的範圍太小,怪碰到玩家會直接扣血」。
   改成每招有自己的轉法(path),打到會把怪推開(knock)。不開瀏覽器,用 tests/arcade-vm.mjs 檢查:
     · 待命追擊(seek):怪在 4.5 格內,環繞物會飛過去撞、怪被推開,之後飛回身邊
     · 由外往內收網(in):剛放時在 4.2 格外,最後收到 1.4 格
     · 由內往外再收回(out)、交錯呼吸(breathe)、雙層反轉(dual)的半徑在範圍內
     · Boss 不會被推開
     · 太陽、兩儀、土星、木土大合相、金局劍陣、黃金日輪真的用上各自的轉法
     · 3.19.1:彈跳(愚者陀螺)、蛇行(巨蟒鱗片)、擋路(黃金磚)、8 字(化學婚禮)、
       巽・風的旋風繞身轉、水風井的水波往外擴、青銅巨人的兩個齒輪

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
  await G.start(__fake('host'), { stats: ArcMeta.startStats(), school: 'rune', schools: ARC_SCHOOLS.map(s => s.id), picked: true, floor: 1, control: 'face',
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
  const s = G.orbitAdd({ group: 't-seek', path: 'seek', rad: 1.7, speed: 4, life: 3, knock: 1.2, onTouch: e => { hits++; G.damage(e, 1, { elem: 'fire', src: 'card' }); } });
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
  G.orbitAdd({ group: 't-boss', rad: 1.7, speed: 0, ang: 0, life: 1, knock: 0.8, dmg: 1 });
  step(0.3);
  out.bossKnock = !!B.knock;
  B.boss = false; clear();

  /* 4b. 被環繞物推開的那一下停住腳步,不會邊被推邊往前走(3.19.1) */
  const W = mk(0, 1.7);
  let aiCalls = 0; const ai0 = G.enemyAI; G.enemyAI = () => { aiCalls++; };
  G.orbitAdd({ group: 't-stun', rad: 1.7, speed: 0, ang: 0, life: 0.05, knock: 1.2, dmg: 1 });
  step(0.3);
  out.stun = { aiCalls, d: dist(W), knocked: !!W.knock };
  G.enemyAI = ai0; clear();

  /* 4c. 3.19.1 新轉法:彈跳、蛇行、盾牆、8 字 */
  {
    const a = mk(0, 3), b = mk(2.5, 2.5), c = mk(-2.5, 2.5);
    const hitB = new Set();
    const o = G.orbitAdd({ group: 't-bounce', path: 'bounce', rad: 1.5, speed: 2, life: 4, knock: 1.2, onTouch: e => hitB.add(e) });
    step(1.2);
    out.bounce = { hit: hitB.size };
    clear();
  }
  {
    const a = mk(0, 3.2);
    const os = [0, 1, 2].map(() => G.orbitAdd({ group: 't-chain', path: 'chain', rad: 1.5, speed: 3, life: 4, onTouch: () => {} }));
    const gap0 = Math.abs(os[1].ang - os[0].ang);
    const went = os.map(() => null);
    for (let i = 0; i < 60; i++) { step(1 / 60); os.forEach((o, k) => { if (o.st === 'go' && o.tgt === a && went[k] == null) went[k] = G.time; }); }
    out.chain = { gap0: Math.round(gap0 * 100) / 100, allGo: went.every(t => t != null) && went[0] < went[1] && went[1] < went[2] };
    clear();
  }
  {
    const a = mk(3, 0), b = mk(0, -3.5);
    const os = [0, 1].map(() => G.orbitAdd({ group: 't-guard', path: 'guard', rad: 1.3, speed: 2.2, life: 9, dmg: 0 }));
    step(1);
    const angTo = (o, e) => { let d = Math.atan2(o.x, o.z) - Math.atan2(e.x, e.z); return Math.round(Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) * 100) / 100; };
    out.guard = { d: [dist(os[0]), dist(os[1])], off: [angTo(os[0], a), angTo(os[1], b)] };
    clear();
  }
  {
    const os = [0, 1].map(() => G.orbitAdd({ group: 't-eight', path: 'eight', rad: 1.5, speed: 2.4, life: 6 }));
    let lo = 99, hi = 0;
    for (let i = 0; i < 240; i++) { step(1 / 60); os.forEach(o => { const d = dist(o); lo = Math.min(lo, d); hi = Math.max(hi, d); }); }
    out.eight = { lo, hi };
    clear();
  }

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
    alCitrin3: cast('alchemy', ['conjoin', 'ferment', 'coagulate']),
    alWedding: cast('alchemy', ['sulfur', 'azoth', 'conjoin']),
    alBronze: cast('alchemy', ['iron', 'copper'])
  };
  /* 巽・風:旋風繞著主角轉;水風井:水波往外擴 */
  const zoneCast = (school, ids, flag) => {
    clear(); G.zones.slice().forEach(z => G.removeMesh(z)); G.zones.length = 0;
    G.setSchool(school); G.p.energy = 999;
    while (G.hand.length < ids.length) G.hand.push({ id: null, t: 9 });
    ids.forEach((id, i) => { G.hand[i] = { id, t: 0 }; });
    G.sel = ids.map((_, i) => i); G.phase = 'fight'; G.cast();
    const z = G.zones.find(z => z[flag]);
    if (!z) return null;
    const ds = [], rs = [];
    for (let i = 0; i < 90; i++) { G.time += 1 / 60; G.updateZones(1 / 60); ds.push(Math.hypot(z.x - G.p.x, z.z - G.p.z)); rs.push(z.r); }
    return { d: Math.round(Math.min(...ds) * 100) / 100, rLo: Math.round(Math.min(...rs) * 100) / 100, rHi: Math.round(Math.max(...rs) * 100) / 100 };
  };
  out.xun = zoneCast('iching', ['xun'], 'xunSwirl');
  out.jing = zoneCast('iching', ['xun', 'kan'], 'jingWave');
  return JSON.stringify(out);
})()`));

ok('待命追擊:怪在 3.5 格,環繞物飛出去撞到', r.seek.far >= 2.5 && r.seek.hits >= 1, JSON.stringify(r.seek));
ok('待命追擊:撞到的怪被推開(離主角超過 3.5 格)', r.seek.enemyD > 3.6, JSON.stringify(r.seek));
ok('待命追擊:撞完飛回身邊', Math.abs(r.seekBack.d - 1.7) < 0.3, JSON.stringify(r.seekBack));
ok('由外往內收網:剛放時在 4 格外', r.inStart > 4, String(r.inStart));
ok('由外往內收網:最後收到 1.4 格', Math.abs(r.inEnd - 1.4) < 0.1, String(r.inEnd));
ok('由內往外再收回:最近 1.3 格、最遠到 4.3 格附近', r.out.lo < 1.5 && r.out.hi > 4.1 && r.out.hi < 4.4, JSON.stringify(r.out));
ok('交錯呼吸:在 1.3～3.8 格之間,兩顆一內一外', r.breathe.lo >= 1.29 && r.breathe.hi <= 3.81 && Math.abs(r.breathe.last[0] - r.breathe.last[1]) > 0.5, JSON.stringify(r.breathe));
ok('推開時怪停住腳步:被推的 0.3 秒內不走路,而且離主角超過 2.5 格', r.stun.aiCalls === 0 && r.stun.d > 2.5, JSON.stringify(r.stun));
ok('雙層反轉:內圈 1.4、外圈 3.4', Math.abs(r.dual.last[0] - 1.4) < 0.05 && Math.abs(r.dual.last[1] - 3.4) < 0.05, JSON.stringify(r.dual));
ok('Boss 不會被推開', r.bossKnock === false);
ok('彈跳:撞到一隻之後彈向別隻,1.2 秒內打到 2 隻以上', r.bounce.hit >= 2, JSON.stringify(r.bounce));
ok('蛇行:同一批排成一串,怪靠近時一顆接一顆撲向同一隻', r.chain.gap0 < 0.5 && r.chain.allGo, JSON.stringify(r.chain));
ok('擋路:第 1 塊擋最近的怪、第 2 塊擋第 2 近的,都在 1.4 格', r.guard.d.every(d => Math.abs(d - 1.4) < 0.1) && r.guard.off.every(x => x < 0.2), JSON.stringify(r.guard));
ok('8 字:最近 1 格內、最遠約 3.2 格', r.eight.lo < 1 && r.eight.hi > 3 && r.eight.hi < 3.3, JSON.stringify(r.eight));
ok('巽・風:旋風一直在主角 1.8 格外繞', !!r.xun && r.xun.d > 1.7, JSON.stringify(r.xun));
ok('水風井:水波從 0.8 格擴到 3.4 格', !!r.jing && r.jing.rLo < 1 && r.jing.rHi > 3.2, JSON.stringify(r.jing));
const want = { sowilo: 'seek', iTwo: 'seek', pSaturn: 'in', aGreatConj: 'dual', gzSanMetal: 'out', alCitrin3: 'breathe', alWedding: 'eight', alBronze: 'ring' };
for (const [k, p] of Object.entries(want)) {
  const c = r.casts[k];
  ok(k + ' 用「' + p + '」轉法並會推開怪', !!c && c.path === p && c.knock > 0, JSON.stringify(c));
}
ok('沒有 console.error / 例外', errs.length === 0, errs.slice(0, 3).join('; '));

process.exit(report('環繞技能的轉法', lines, []) ? 0 : 1);
