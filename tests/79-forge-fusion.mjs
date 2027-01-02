/* 三座熔爐的交易、30 件合成遺物逐件測(3.95.0;派工單 B)
   不開瀏覽器。每一件合成遺物:同一個種子、同一個場面跑兩次 —— 一次只有兩件素材(還沒合成)、一次合成之後,
   比「多了什麼」是不是剛好等於額外加成;再立刻觸發第二次,看冷卻 / 每房 / 每層次數有沒有擋住。
     node tests/79-forge-fusion.mjs */
import { bootArcade } from './arcade-vm.mjs';
import { report } from './lib.mjs';

const lines = [];
const ok = (n, c, e) => lines.push((c ? '✓ ' : '✗ ') + n + (!c && e ? ' — ' + e : ''));
const { run, loadErr, errs } = bootArcade();
ok('程式載入沒有錯誤', !loadErr || !loadErr.length, String(loadErr));

/* ---------- 資料 ---------- */
const data = run(`(() => { const ids = ARC_RELICS.map(d => d.id); return {
  n: ARC_FUSIONS.length, pools: JSON.stringify(ARC_FUSIONS.reduce((a, d) => (a[d.pool] = (a[d.pool] || 0) + 1, a), {})),
  parts: ARC_FUSIONS.every(d => d.of.length === 2 && d.of.every(x => { const s = ARC_RELICS.find(r => r.id === x); return s && !s.up && s.pool === d.pool; })),
  uniq: new Set(ARC_FUSIONS.flatMap(d => d.of)).size, notInPool: ARC_FUSIONS.every(d => !ids.includes(d.id)), fx: ARC_FUSIONS.filter(d => !ArcRelicFx[d.id]).map(d => d.id).join() }; })()`);
ok('30 個配方:通用 12、六派各 3,素材都是同池的固定遺物、60 件不重複', data.n === 30 && data.parts && data.uniq === 60 && data.pools === '{"gen":12,"rune":3,"tarot":3,"iching":3,"astro":3,"ganzhi":3,"alchemy":3}', JSON.stringify(data));
ok('合成限定不在掉落池裡,30 件都有寫效果', data.notInPool && !data.fx, data.fx);

/* ---------- 共用的場面 ---------- */
run(`
globalThis.T = {
  saved: null,
  async boot(school, floor, save) {
    const G = ArcGame; if (G.running) G.stop();
    ArcMeta.data = ArcMeta.migrate(ArcMeta.blank()); ArcMeta.data.schools = [school]; ArcMeta._key = { classId: null, uid: 'guest' }; ArcMeta.save = () => {};
    await G.start(__fake('host'), { stats: ArcMeta.startStats(), school, schools: [school], picked: true, floor: floor || 1, control: 'keys', save: save || null,
      onSave: o => { T.saved = JSON.parse(JSON.stringify(o.save)); }, onFloorEnd: () => ({ dust: 0, got: [] }) });
    return G;
  },
  kiln(kind) { const G = ArcGame, r = G.maze.rooms.find(x => x.kind === 'kiln'); r.kiln = kind; G.enterRoom(r.id, 'n'); G.phase = 'node'; return r; },
  foe(x, z, o) { const G = ArcGame, e = G.spawnAt({ x, z }, (o && o.type) || 'brute', o); e.spawn = 0; e.hp = e.maxHp = (o && o.hp) || 99999; e.armor = 0; e.cd = 99; e.weak = []; e.resist = []; /* 沒有弱點、抗性,傷害數字才對得準 */ return e; },
  /* 場面:站在中間、清空、固定種子 */
  arena(id, fused) {
    const G = ArcGame, d = ARC_FUSION_BY[id];
    G.clearArena(); G.relics = []; G.phase = 'fight'; G.time = 100; G._seed = 12345; G.hornUsed = false;
    Object.assign(G.p, { x: 0, z: 0, hp: 60, shield: 0, energy: 0, gold: 500, buffs: [], invuln: 0, iframe: 0, moving: false, still: 0, face: 0 });
    G.base.Max_HP = 500; G._maskCrit = false; G._gzChain = 0; G.boost = null; G._settled = false;
    d.of.forEach(x => G.addRelic(x));
    if (fused) { G.p.gold = 500; const r = G.forgeFuse(id); if (!r.ok) throw new Error('合成失敗 ' + id + ' ' + r.why); }
    G.p.gold = 0;      /* 盧恩的金幣會加傷害,歸零才對得準 */
    return G;
  },
  /* 看得到的東西:血、盾、能量、遺物子彈(各傷害幾枚)、地形、敵人少多少血、控場 */
  see(list) {
    const G = ArcGame, b = {};
    G.bullets.forEach(x => { if (x.src === 'relic') b[Math.round(x.dmg)] = (b[Math.round(x.dmg)] || 0) + 1; });
    return { hp: G.p.hp, sh: Math.round(G.p.shield * 100) / 100, en: G.p.energy, b, z: G.zones.length, lost: (list || []).map(e => Math.round(99999 - e.hp)),
      slow: (list || []).map(e => e.st.slow ? Math.round(e.st.slow.p * 100) : 0), wind: (list || []).map(e => !!e.windup), spd: Math.round(G.stat('Move_Speed') * 100) / 100 };
  },
  hit(e, elem, o) { ArcGame.emit('onHit', e, Object.assign({ amt: 10, crit: false, elem, src: 'card', card: 'x' }, o)); },
  cast(def, kind, o) { const c = Object.assign({ aim: 0, kind: kind || 'single', def, cards: ['a', 'b', 'c'] }, o); ArcGame.emit('preCast', c); ArcGame.emit('onCast', c); return c; },
  later(sec) { const G = ArcGame; const L = G.later; G.later = []; L.forEach(l => { if (l.t <= sec) l.fn(); else G.later.push(l); }); },
  wait(s) { ArcGame.time += s; }
};`);

/* ---------- 合成:30 件逐件 ----------
   每個場面回傳一串快照;want(沒合成的那一串, 合成的那一串) 判斷差在哪裡 */
const S = {
  fusionGen01: [`G.p.hp = 0; G.emit('onLethal'); out(); G.p.hp = 0; G.emit('onLethal'); out();`, (a, b) => b[0].hp === 1 && b[0].sh === a[0].sh + 20 && b[1].hp <= 0 && b[1].sh === b[0].sh],
  fusionGen02: [`const e = T.foe(0, 3), f = T.foe(1, 3); T.hit(e, 'fire'); T.wait(2); T.hit(e, 'ice'); out([e, f]); T.hit(e, 'fire'); T.hit(e, 'ice'); out([e, f]); T.wait(4.1); T.hit(e, 'ice'); T.wait(1); T.hit(e, 'fire'); out([e, f]);`,
    (a, b) => a[0].lost[1] === 0 && near(b[0].lost[1], 30) && near(b[0].lost[0] - a[0].lost[0], 30) && b[1].lost[1] === b[0].lost[1] && near(b[2].lost[1], 60)],
  fusionGen03: [`T.foe(0, 6); G.relics[0].st.ready = true; T.cast({ id: 'x' }); out(); T.cast({ id: 'x' }); out();`, (a, b) => (b[0].b[12] || 0) - (a[0].b[12] || 0) === 2 && b[0].b[36] === 1 && (b[1].b[12] || 0) - (b[0].b[12] || 0) === (a[1].b[12] || 0) - (a[0].b[12] || 0)],
  fusionGen04: [`T.foe(0, 6); G.relics[0].st.cd = 0; G.relics[1].st.t = 0; G.emit('tick', 0.01); const m = G.relics[1].st.m; G.emitBlock({ x: 0, z: 1, vx: 0, vz: -1 }); out(); m.onBlock({ x: 0, z: 1, vx: 0, vz: -1 }); out(); T.wait(2.1); m.onBlock({ x: 0, z: 1, vx: 0, vz: -1 }); out();`,
    (a, b) => b[0].b[26] === 1 && b[0].sh - a[0].sh === 4 && b[1].sh === b[0].sh && b[1].b[24] === 1 && b[2].sh === b[1].sh + 4],
  fusionGen05: [`const e = T.foe(0, 3); G.p.still = 1; G.emit('tick', 0.01); G.damage(e, 10, { elem: 'phys', src: 'card' }); out([e]); G.emit('tick', 0.01); G.damage(e, 10, { elem: 'phys', src: 'card', crit: true }); out([e]);`,
    (a, b) => near(b[0].lost[0] - a[0].lost[0], 26) && b[1].lost[0] - b[0].lost[0] === a[1].lost[0] - a[0].lost[0]],
  fusionGen06: [`G.emit('onRoom'); const e = T.foe(0, 5, { elite: true }), f = T.foe(3, 5, { elite: true }); T.wait(1); G.emit('tick', 1); G.emit('tick', 1); T.hit(e, 'phys'); out(); T.hit(f, 'phys'); out(); G.emit('onRoom'); e._compass = true; T.hit(e, 'phys'); out();`,
    (a, b) => (b[0].b[10] || 0) - (a[0].b[10] || 0) === 3 && (b[1].b[10] || 0) === (b[0].b[10] || 0) && b[2].b[10] === b[1].b[10] + 3],
  fusionGen07: [`out(); G.emit('onDash', { x: 0, z: 0, ang: 0 }); out(); G.emit('onDash', { x: 0, z: 0, ang: 0 }); out(); G.p.buffs.forEach(b => { b.t -= 2.01; }); G.p.buffs = G.p.buffs.filter(b => b.t > 0); out();`,
    (a, b) => a[1].spd === a[0].spd && near(b[1].spd - b[0].spd, 0.4, 0.001) && b[2].spd === b[1].spd && b[3].spd === b[0].spd],
  fusionGen08: [`G.emit('onHurt', 5); G.emit('onPickup', 'gold', {}); out(); G.emit('onPickup', 'gold', {}); out();`, (a, b) => a[0].hp === b[0].hp && b[0].sh === a[0].sh + 4 && b[1].sh === b[0].sh],
  fusionGen09: [`const e = T.foe(0, 3); T.hit(e, 'phys', { amt: 250 }); out([e]); T.hit(e, 'phys', { amt: 250 }); out([e]); const z = G.zones[G.zones.length - 1]; if (z && z.onEnemy) z.onEnemy(e); out([e]); T.wait(4.1); T.hit(e, 'phys', { amt: 250 }); out([e]);`,
    (a, b) => a[0].z === 0 && b[0].z === 1 && b[1].z === 1 && b[2].slow[0] === 35 && b[3].z === 2],
  fusionGen10: [`const e = T.foe(0, 3), f = T.foe(0, 4); e._fireT = f._fireT = 100; G.emit('onKill', e); out(); G.emit('onKill', f); out(); const g = T.foe(0, 5); T.wait(3.1); g._fireT = G.time; G.emit('onKill', g); out(); const k = T.foe(1, 5); T.wait(3.1); G.emit('onKill', k); out();`,
    (a, b) => a[2].hp === 60 && b[0].hp === 62 && b[1].hp === 62 && b[2].hp === 64 && b[3].hp === 64],
  fusionGen11: [`const e = T.foe(0, 3); e.windup = true; e.winding = 1; e.cd = 0; const B = T.foe(3, 3); B.boss = true; B.windup = true; G.emit('onFew'); out([e, B]);`, (a, b) => a[0].wind[0] === true && b[0].wind[0] === false && b[0].wind[1] === true],
  fusionGen12: [`const R0 = G.rand; let v = 0.2; G.rand = () => v; G.pick = a => a[2]; G.emit('onRoom'); T.cast({ id: 'x' }); const d1 = G.boost ? G.boost.dmg : 1; T.wait(2); T.cast({ id: 'x' }); const d2 = G.time < (G.boost || {}).until && G.boost ? G.boost.dmg : 1; G.emit('onRoom'); T.wait(2); T.cast({ id: 'x' }); const d3 = G.boost.dmg; delete G.rand; delete G.pick; G.rand = R0; G.pick = T.pick; res.push({ d1, d2, d3 });`,
    (a, b) => a[0].d1 === 1 && b[0].d1 === 2 && b[0].d2 === 1 && b[0].d3 === 2],

  fusionRune01: [`const e = T.foe(0, 3); G.status(e, 'slow', 9, 0.3); const B0 = ArcCast.beam; let o; ArcCast.beam = (g, x) => { o = x; return null; }; T.casts.iceRay(G, { aim: 0 }); ArcCast.beam = B0; o.onHit(e); out(); e._notch = -9; o.onHit(e); out(); T.wait(4.1); e.st.freeze = null; e.ccN = 0; const f = T.foe(2, 3); G.status(f, 'slow', 9, 0.3); o.onHit(f); out();`,
    (a, b) => !(a[0].b[6]) && b[0].b[6] === 3 && b[1].b[6] === 3 && b[2].b[6] === 6],
  fusionRune02: [`const e = T.foe(0, 2), f = T.foe(1, 2); e._wick = G.time; f._wick = -9; for (let i = 0; i < 4; i++) T.hit(e, 'phys', { card: 'sowilo' }); out([e, f]);`, (a, b) => near(b[0].lost[0] - a[0].lost[0], 16 * b.k[0]) && b[0].lost[1] === a[0].lost[1]],
  fusionRune03: [`const L = [T.foe(0, 2), T.foe(0, 3), T.foe(0, 4)]; const P0 = ArcCast.pierce; let o; ArcCast.pierce = (g, a, l, s, x) => { o = x; }; T.casts.charge(G, { aim: 0 }); ArcCast.pierce = P0; o.end(L.slice(0, 2), { x: 0, z: 0 }); T.later(1); out(); o.end(L, { x: 0, z: 0 }); T.later(1); out();`, (a, b) => a[1].sh === 0 && b[0].sh === 0 && b[1].sh === 8],

  fusionTarot01: [`G.emit('onRoom'); T.cast({ id: 'x' }, 'combo'); out(); T.cast({ id: 'u', ult: true }, 'combo'); out(); T.cast({ id: 'u', ult: true }, 'combo'); out();`, (a, b) => b[0].b[12] === a[0].b[12] && b[1].b[12] - a[1].b[12] === 3 && b[2].b[12] - a[2].b[12] === 3],
  fusionTarot02: [`const el = ['fire', 'ice', 'fire']; const two = G.relics[1]; const mk = i => { const c = (ARC_DECKS.tarot.cards.concat(ARC_DECKS.tarot.combos || [])).filter(x => arcCastElem({ kind: 'single', def: x, cards: [x.id] })); const by = {}; c.forEach(x => { const k = arcCastElem({ kind: 'single', def: x, cards: [x.id] }); by[k] = by[k] || x; }); const ks = Object.keys(by); const x = by[ks[i % 2]]; G.emit('preCast', { aim: 0, kind: 'single', def: x, cards: [x.id] }); }; mk(0); out(); mk(1); out(); mk(0); out(); T.wait(3.1); mk(1); out();`,
    (a, b) => a[1].z === 1 && b[1].z === 1 && b[0].sh === 0 && b[1].sh === a[1].sh + 6 && b[2].sh === a[2].sh + 6 && b[3].sh === a[3].sh + 12],
  fusionTarot03: [`const e = T.foe(0, 3); const star = { kind: 'energy', val: 3, data: { star: true } }; G.emit('onPickup', 'energy', { data: null }); G.relics[1].st.ready = true; T.hit(e, 'fire'); out([e]); G.emit('onPickup', 'energy', star); G.emit('onPickup', 'energy', star); G.relics[1].st.ready = true; T.hit(e, 'fire'); out([e]); G.relics[1].st.ready = true; T.hit(e, 'fire'); out([e]);`,
    (a, b) => b[0].lost[0] === a[0].lost[0] && near(b[1].lost[0] - a[1].lost[0], 18 * b.k[0]) && b[2].lost[0] - b[1].lost[0] === a[2].lost[0] - a[1].lost[0]],

  fusionIching01: [`const e = T.foe(0, 3); e.hex = { yang: 1, yin: 1, until: G.time + 9 }; ArcCombat.explodeHex(G, e); out([e]); e.hex = { yang: 2, yin: 0, until: G.time + 9 }; ArcCombat.explodeHex(G, e); out([e]);`, (a, b) => near(b[0].lost[0] - a[0].lost[0], 25 * b.k[0]) && b[1].lost[0] - b[0].lost[0] === a[1].lost[0] - a[0].lost[0]],
  fusionIching02: [`const e = T.foe(0, 3); T.hit(e, 'water', { card: 'kan' }); const m = G.relics[0].st.m; if (m.onBlock) m.onBlock({ x: 0, z: 1, vx: 0, vz: 0 }); out();`, (a, b) => !a[0].b[8] && b[0].b[8] === 3],
  fusionIching03: [`const z = { x: 0, z: 3, r: 1 }; G.emit('onZone', z); out(); G.emit('onZone', z); out(); T.wait(5.1); G.emit('onZone', z); out(); G.emit('onZone', { follow: true }); out();`, (a, b) => a[2].sh === 0 && b[0].sh === 8 && b[1].sh === 8 && b[2].sh === 16 && b[3].sh === 16],

  fusionAstro01: [`const e = T.foe(0, 2), M = G.relics[1]; const nova = () => { ArcCombat.heat = 100; ArcCombat.heatLock = -9; const n = e.hp; G.later = []; ArcCombat.astroCast(G, { kind: 'single', def: { id: 'x' } }); G.later = G.later.slice(-1); T.later(1); return Math.round(n - e.hp); }; const n1 = nova(); M.st.on = true; const v = G.emitHurtMod(5); M.st.on = true; G.emitHurtMod(5); const n2 = nova(), n3 = nova(); res.push({ n1, n2, n3, v });`,
    (a, b) => a[0].n1 === a[0].n2 && b[0].n1 === a[0].n1 && near(b[0].n2 / b[0].n1, 1.45 / 1.3, 0.02) && b[0].n3 === b[0].n1 && b[0].v === 0],
  fusionAstro02: [`const e = T.foe(0, 3), f = T.foe(0, 5); ArcCombat.heat = 30; ArcCombat.heatLock = -9; ArcCombat.sunFire = -9; ArcCombat.astroCast(G, { kind: 'single', def: { id: 'x' } }); T.later(1); out([e, f]);`, (a, b) => a[0].lost[1] > 0 && b[0].lost[0] === a[0].lost[0] && near(b[0].lost[1] - a[0].lost[1], 16 * b.k[1])],
  fusionAstro03: [`const e = T.foe(0, 3); G.rand = () => 0.01; T.hit(e, 'water'); T.later(2); delete G.rand; G.rand = T.rand; out([e]);`, (a, b) => !a[0].b[8] && b[0].b[8] === 2],

  fusionGanzhi01: [`const R = G.relics[1]; const t = []; R.st.saveAt = G.time; [5.9, 6.1, 7.9, 8.1].forEach(s => { G.time = R.st.saveAt + s; t.push(gzKeReady(G) ? 1 : 0); }); res.push(t.join(''));`, (a, b) => a[0] === '0001' && b[0] === '0111'],
  fusionGanzhi02: [`const e = T.foe(0, 1.5), log = []; G.rand = () => 0.9; const c = (n, flow) => { G._gzChain = n; const h = e.hp; T.cast({ id: 'x' }, 'single', { flow }); log.push(h - e.hp > 0 ? 1 : 0); }; c(4, true); c(5, true); c(6, true); c(10, true); c(1, false); c(5, true); c(10, false); G.rand = () => 0.1; c(15, true); const h = e.hp; G._gzChain = 20; T.cast({ id: 'x' }, 'single', { flow: true }); log.push(Math.round(h - e.hp) <= 15 * 2 ? 1 : 0); delete G.rand; G.rand = T.rand; res.push(log.join(''));`,
    (a, b) => a[0] === '000000011' && b[0] === '010101011'],
  fusionGanzhi03: [`T.cast({ id: 'gzHeEarth' }, 'combo'); out(); T.cast({ id: 'gzHeMetal' }, 'combo'); out(); T.wait(7); T.cast({ id: 'gzRatOx' }, 'combo'); out(); T.cast({ id: 'gzHeMetal' }, 'combo'); out(); T.wait(4.1); T.cast({ id: 'gzRatOx' }, 'combo'); out(); T.wait(8.1); T.cast({ id: 'gzHeMetal' }, 'combo'); out();`,
    (a, b) => a[5].en === 0 && [0, 0, 6, 6, 12, 12].every((v, i) => b[i].en === v)],

  fusionAlchemy01: [`const e = T.foe(0, 3); const al = ARC_DECKS.alchemy.cards.find(x => alSingleCat({ kind: 'single', def: x, cards: [x.id] }) === 'albedo'); const det = () => { e.dot = null; ArcCombat.addDot(e, 'burn', 5, 9); const h = e.hp; ArcCombat.detonate(G, e, ['burn'], true); return Math.round(h - e.hp); }; const d1 = det(); const c = { aim: 0, kind: 'single', def: al, cards: [al.id] }; G.emit('onCast', c); G.emit('onCast', c); const d2 = det(), d3 = det(); res.push({ d1, d2, d3 });`,
    (a, b) => a[0].d1 > 0 && a[0].d2 === a[0].d1 && b[0].d1 === a[0].d1 && near(b[0].d2 / b[0].d1, 1.35 / 1.2, 0.03) && b[0].d3 === b[0].d1],
  fusionAlchemy02: [`const e = T.foe(0, 2), f = T.foe(0, 6); const v = G.emitHurtMod(20); out([e, f]); const v2 = G.emitHurtMod(20); res.push({ v, v2 });`, (a, b) => a[0].slow[0] === 0 && b[0].slow[0] === 35 && b[0].slow[1] === 0 && b[1].v === 0 && b[1].v2 === 20],
  fusionAlchemy03: [`const e = T.foe(0, 3), f = T.foe(3, 3); [e, f].forEach(x => { x.st.freeze = { t: 9, p: 0 }; }); T.hit(e, 'phys'); out(); T.hit(f, 'phys'); out(); T.wait(2.1); T.hit(e, 'phys'); out();`, (a, b) => a[2].sh === 0 && b[0].sh === 3 && b[1].sh === 3 && b[2].sh === 6]
};
const near = (a, b, tol) => Math.abs(a - b) <= (tol == null ? 1 : tol);
await run(`(async () => { await T.boot('rune'); T.rand = ArcGame.rand; T.pick = ArcGame.pick; T.casts = ArcFx; })()`);
for (const [id, [code, want]] of Object.entries(S)) {
  const r = await run(`(async () => {
    const d = ARC_FUSION_BY['${id}'], school = d.pool === 'gen' ? 'rune' : d.pool;
    if (ArcGame.opt.school !== school) await T.boot(school);
    const one = fused => { const G = T.arena('${id}', fused), res = [], out = L => res.push(T.see(L)); ${code}; return res; };
    try { const a = one(false), b = one(true); return { a, b, k: ArcGame.relicK() }; } catch (e) { return { err: e.message + ' @ ' + String(e.stack).split('\\n')[1] }; }
  })()`);
  let good = false;
  if (!r.err) { r.b.k = [1, 1]; try { good = want(r.a, r.b); } catch (e) { r.err = e.message; } }
  ok(`${id} ${run(`ARC_FUSION_BY['${id}'].name`)}:${run(`ARC_FUSION_BY['${id}'].text`)}`, good, r.err || JSON.stringify(r).slice(0, 700));
}

/* ---------- 合成的規則 ---------- */
const fu = await run(`(async () => {
  const G = await T.boot('ganzhi', 1), out = {}; T.kiln('fusion'); G.relics = []; G.p.gold = 1000;
  out.miss = G.forgeFuse('fusionGen01').ok === false && G.p.gold === 1000;
  G.addRelic('dawnStone'); out.half = G.fusePeek(ARC_FUSION_BY.fusionGen01).state === 'half' && G.fusePeek(ARC_FUSION_BY.fusionGen01).miss === 'turtle' && !G.forgeFuse('fusionGen01').ok;
  G.addRelic('turtle'); G.addRelic('gzWheel'); G.addRelic('gzKeRing'); G.addRelic('gzBell'); G.addRelic('gzBrush');
  G.ownedRelic('dawnStone').st.used = true; G.ownedRelic('gzBrush').st.m = 1; G.ownedRelic('gzKeRing').st.saveAt = 3;
  const armor = G.stat('Armor'), ver = G.kilnState().v, cnt = G.relicCount();
  out.other = G.forgeFuse('fusionRune01').ok === false;                       /* 別派的配方 */
  out.fuse = G.forgeFuse('fusionGen01', ver).ok && G.p.gold === 940;
  out.twice = !G.forgeFuse('fusionGen01', ver).ok && !G.forgeFuse('fusionGen01').ok && G.p.gold === 940;     /* 連點、再按一次 */
  out.keep = G.stat('Armor') === armor && G.relicCount() === cnt && G.run.relics === cnt && G.shownRelics().length === cnt - 1;
  G.p.hp = 0; G.emit('onLethal'); out.noSecond = G.p.hp === 0 && !G.ownedRelic('fusionGen01').st.used; G.p.hp = 50;   /* 這一層已經用過的破曉不會因為合成又能用 */
  out.noDrop = (() => { for (let i = 0; i < 300; i++) if (G.relicOffer(6).some(o => ['dawnStone', 'turtle'].includes(o.id) || /^fusion/.test(o.id))) return false; return true; })();
  out.noUse = !G.forgePeek('upgrade', 'dawnStone').ok && !G.forgePeek('reforge', 'fusionGen01').ok && !G.looseRelics().some(R => R.def.id === 'turtle') && !G.forgePeek('reforge', 'turtle').ok;
  out.gz = G.forgeFuse('fusionGanzhi01').ok && G.forgeFuse('fusionGanzhi02').ok && G.ownedRelic('gzBrush').st.m === 1;
  out.poor = (() => { G.addRelic('bell'); G.addRelic('warHorn'); G.p.gold = 59; const n = G.relics.length; return !G.forgeFuse('fusionGen11').ok && G.p.gold === 59 && G.relics.length === n && !G.ownedRelic('bell').in; })();
  /* 存檔讀檔:順序、狀態、合成都在;舊版讀新檔(把認不得的拿掉)還是兩件素材 */
  G.saveTower(); const sv = JSON.parse(JSON.stringify(T.saved)), list = () => ArcGame.relics.map(R => R.def.id + (R.in ? '>' + R.in : '')).sort().join();
  const was = list(); await T.boot('ganzhi', 1, sv);
  out.load = list() === was && ArcGame.ownedRelic('dawnStone').st.used === true && ArcGame.stat('Armor') === armor && ArcGame.relicCount() === ArcGame.run.relics && gzKeCd(ArcGame) === 6;
  out.old = sv.relics.filter(o => ARC_RELICS.some(d => d.id === o.id)).length === ArcGame.relicCount();
  const bad = JSON.parse(JSON.stringify(sv)); bad.relics = bad.relics.filter(o => o.id !== 'turtle'); await T.boot('ganzhi', 1, bad);
  out.broken = !ArcGame.ownedRelic('fusionGen01') && !!ArcGame.ownedRelic('dawnStone') && !ArcGame.ownedRelic('dawnStone').in;
  /* 結算的星塵照素材算 */
  await T.boot('ganzhi', 1, sv); let rl = null; ArcGame.opt.onFloorEnd = r => { rl = r.relicList; return { dust: 0, got: [] }; }; ArcGame.floorCleared(); out.dust = rl.length === sv.relics.filter(o => !/^fusion/.test(o.id)).length;
  out.stat = true; return out;
})()`);
for (const [k, n] of [['miss', '素材不齊不能合成、不扣錢'], ['half', '有一件時告訴你缺哪一件'], ['other', '別派的配方做不出來'], ['fuse', '合成:扣 60'], ['twice', '連點、再按一次都不會再扣'], ['keep', '護甲等屬性不變;件數照素材算,畫面上收成一件'],
  ['noSecond', '這一層用過的破曉生命石,合成後不會再救一次'], ['noDrop', '素材和合成限定都不再掉落(抽 300 次)'], ['noUse', '合成後不能再拿去升級、重鑄'], ['gz', '干支兩件合成,硃筆的計數接著走'], ['poor', '錢不夠:什麼都不變'],
  ['load', '存檔讀檔:合成、用過的次數、冷卻都在'], ['old', '舊版遊戲讀得到兩件素材'], ['broken', '存檔少一件素材:合成拆回來,不會當掉'], ['dust', '通關星塵照素材算,不多不少']]) ok(n, fu && fu[k], JSON.stringify(fu));

/* ---------- 升級爐、重鑄爐 ---------- */
const fo = await run(`(async () => {
  const G = await T.boot('rune', 1), out = {}; T.kiln('upgrade'); G.relics = []; G.p.gold = 5000;
  const up = ARC_RELICS.find(d => d.up && d.pool === 'gen'), tier = id => { const R = G.ownedRelic(id); return arcRelicTier(R.def, R.lv); };
  G.addRelic(up.id); let g = G.p.gold, v = G.kilnState().v;
  out.up = G.forgePeek('upgrade', up.id).sure.lv === 2 && G.forgeDo('upgrade', up.id, v).ok && G.ownedRelic(up.id).lv === 2 && G.p.gold === g - 40;
  out.again = !G.forgeDo('upgrade', up.id, v).ok && G.ownedRelic(up.id).lv === 2 && G.p.gold === g - 40;
  G.forgeDo('upgrade', up.id); g = G.p.gold; out.max = G.ownedRelic(up.id).lv === 3 && !G.forgeDo('upgrade', up.id).ok && G.p.gold === g;
  const by = t => ARC_RELICS.find(d => !d.up && d.pool === 'gen' && d.rarity === t);
  out.tiers = true;
  for (const t of [1, 2, 3]) for (let i = 0; i < 25; i++) { G.relics = []; G.p.gold = 99; G.addRelic(by(t).id); const k = G.forgePeek('upgrade', by(t).id), r = G.forgeDo('upgrade', by(t).id); if (!r.ok || tier(r.got.id) !== t + 1 || G.ownedRelic(by(t).id) || G.p.gold !== 59 || !k.list.every(c => arcRelicTier(arcRelicDef(c.id), c.lv) === t + 1)) out.tiers = t + ':' + JSON.stringify(r); }
  G.relics = []; G.p.gold = 99; G.addRelic(by(4).id); out.top = !G.forgeDo('upgrade', by(4).id).ok && G.p.gold === 99 && !!G.ownedRelic(by(4).id);
  /* 沒有候選:不扣錢 */
  const real = G.relicOffer; G.relicOffer = (n, a, o) => []; G.relics = []; G.addRelic(by(1).id); out.none = !G.forgeDo('upgrade', by(1).id).ok && !G.forgeDo('reforge', by(1).id).ok && G.p.gold === 99 && !!G.ownedRelic(by(1).id); G.relicOffer = real;
  /* 重鑄:費用 15、25、35、45、55、55;不會抽到自己、別派、合成限定、已經有的固定遺物 */
  G.beginFloor(2); T.kiln('reforge'); G.p.gold = 9999; G.relics = []; G.addRelic(by(2).id); const fees = []; let clean = true, cur = by(2).id; const own = ARC_RELICS.filter(d => !d.up && d.pool === 'gen').slice(0, 10).filter(d => d.id !== cur); own.forEach(d => G.addRelic(d.id));
  for (let i = 0; i < 40; i++) { const a = G.p.gold, fixed = new Set(G.relics.filter(R => !R.def.up).map(R => R.def.id)), r = G.forgeDo('reforge', cur); if (i < 6) fees.push(a - G.p.gold); const d = arcRelicDef(r.got.id); if (r.got.id === cur || fixed.has(r.got.id) || d.fusion || !['gen', 'rune'].includes(d.pool)) clean = false; cur = r.got.id; }
  out.fees = fees.join(); out.clean = clean; out.cap = G.forgeFee('reforge') === 55;
  /* 機率:照實際抽法(比重 ÷ 總和) */
  G.relics = []; G.addRelic(by(1).id); const pk = G.forgePeek('reforge', by(1).id), c = {}; let N = 20000;
  const sum = pk.list.reduce((a, x) => a + x.w, 0), rng = ArcMaze.rng(7); for (let i = 0; i < N; i++) { let x = rng() * sum, j = 0; while (j < pk.list.length - 1 && x > pk.list[j].w) { x -= pk.list[j].w; j++; } const t = arcRelicTier(arcRelicDef(pk.list[j].id), pk.list[j].lv); c[t] = (c[t] || 0) + 1; }
  out.odds = [1, 2, 3, 4].every(t => Math.abs((c[t] || 0) / N - (pk.odds[t] || 0)) < 0.015) && Math.abs(Object.values(pk.odds).reduce((a, b) => a + b, 0) - 1) < 1e-9;
  /* 只看不改 */
  const snap = () => JSON.stringify([G.relics.map(R => R.def.id + R.lv), G.p.gold, G.kilnState()]), s0 = snap(); G.forgePeek('reforge', by(1).id); G.forgePeek('upgrade', by(1).id); G.fuseRecipes().forEach(d => G.fusePeek(d)); out.pure = snap() === s0;
  /* 重新整理不會重骰:同一個存檔做兩次結果一樣;做完的已經存進去 */
  G.saveTower(); const sv = JSON.parse(JSON.stringify(T.saved)); const r1 = G.forgeDo('reforge', by(1).id).got.id, after = JSON.parse(JSON.stringify(T.saved));
  await T.boot('rune', 2, sv); const r2 = ArcGame.forgeDo('reforge', by(1).id).got.id; out.same = r1 === r2;
  await T.boot('rune', 2, after); out.saved = !!ArcGame.ownedRelic(r1) && !ArcGame.ownedRelic(by(1).id) && ArcGame.forgeFee('reforge') === 55 && ArcGame.room.kind === 'kiln';
  ArcGame.beginFloor(3); out.reset = ArcGame.forgeFee('reforge') === 15;
  return out;
})()`);
for (const [k, n] of [['up', '升級爐:可升級遺物升一階,扣 40'], ['again', '連點不會升兩階、不會扣兩次'], ['max', '最高階不能再升、不扣錢'], ['tiers', '固定遺物換成剛好高一級的(銅→銀→金→幻彩,各 25 次)'], ['top', '幻彩不能升、不扣錢'], ['none', '沒有候選:不扣錢、原本的還在'],
  ['clean', '重鑄:不會抽到自己、已經有的、別派、合成限定(連做 40 次)'], ['cap', '重鑄費到 55 為止'], ['odds', '畫面上的機率就是實際抽的機率(2 萬次)'], ['pure', '預覽不改任何東西'], ['same', '重新整理再做,結果一樣(不能重骰)'], ['saved', '做完馬上存檔,費用次數也在'], ['reset', '下一層費用重來']]) ok(n, fo && fo[k] === true, JSON.stringify(fo));
ok('重鑄費 15/25/35/45/55/55', fo.fees === '15,25,35,45,55,55', fo.fees);
ok('沒有 console.error', errs.length === 0, errs.slice(0, 3).join(' | '));
process.exit(report('三座熔爐與 30 件合成遺物', lines, []) ? 0 : 1);
