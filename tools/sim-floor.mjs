/* 機器人打一整層(成就門檻、招牌機制次數的估計用)。只在 node 裡跑,不影響網站。
     node tools/sim-floor.mjs [層數 15] [流派 rune]
   機器人每 0.4 秒出一次牌(找得到組合就出組合,不然隨便一張),血量不會掉到 60% 以下。
   出牌次數大約是學生的 1.7 倍(使用者 12/22 那一層約 356 次),拿來估學生的數字要乘 0.55 左右。 */
import { bootArcade } from '../tests/arcade-vm.mjs';
const floor = +(process.argv[2] || 15), school = process.argv[3] || 'rune';
const { run, loadErr } = bootArcade();
if (loadErr.length) { console.log(loadErr); process.exit(1); }
const out = await run(`(async () => {
  const G = ArcGame; let now = 0; const errs = [];
  const step = secs => { for (let t = 0; t < secs; t += 1 / 30) { now += 33; __now = now; try { G.update(1 / 30); } catch (e) { errs.push(e.message); }
    const due = __timers.filter(x => x.t <= now); __timers = __timers.filter(x => x.t > now); due.forEach(x => { try { x.fn(); } catch (e) {} }); } };
  const ui = (k, fn) => { const orig = ArcUI[k].bind(ArcUI); ArcUI[k] = (...a) => fn(orig, ...a); };
  ui('relicChoice', (o, offers, done) => { ArcUI.closeModal(); done(offers[0] && offers[0].id); });
  /* 3.95.0:商店、工坊不會變成「用過」,自己記去過哪幾間 */
  const been = new Set(), toVisit = r => ['shop', 'event', 'camp', 'kiln'].includes(r.kind) && !G.mz.used.has(r.id) && !been.has(G.floor + ':' + r.id);
  const seen = () => been.add(G.floor + ':' + G.mz.cur);
  ui('shop', (o, s, go) => { seen(); ArcUI.closeModal(); go(); });
  ui('kiln', (o, k, go) => { seen(); ArcUI.closeModal(); go(); });
  ui('event', (o, s, go) => { ArcUI.closeModal(); go(); });
  ui('camp', (o, go) => { ArcUI.closeModal(); go(); });
  ArcUI.toast = () => {}; ArcUI.banner = () => {};
  ArcMeta.data = ArcMeta.blank(); ArcMeta.data.schools = ARC_SCHOOLS.map(s => s.id); ArcMeta._key = { classId: null, uid: 'guest' }; ArcMeta.save = () => {};
  let ended = null;
  const opt = { stats: ArcMeta.startStats(), school: '${school}', schools: ArcMeta.data.schools, picked: true, floor: ${floor}, control: 'keys',
    onSave: () => {}, onFloorEnd: r => { ended = JSON.parse(JSON.stringify(r)); return { dust: 0, got: [] }; } };
  await G.start(__fake('host'), opt);
  const route = (from, goal) => { const rooms = G.maze.rooms, prev = new Map([[from, null]]), q = [from];
    while (q.length) { const id = q.shift(); if (goal(rooms[id]) && id !== from) { let cur = id; while (prev.get(cur) && prev.get(cur).id !== from) cur = prev.get(cur).id; return prev.get(cur).dir; }
      for (const [dir, to] of Object.entries(rooms[id].links)) { if (prev.has(to)) continue; if (rooms[to].kind === 'portal' && G.mz.done.size < G.WAVES) continue; prev.set(to, { id, dir }); q.push(to); } }
    return null; };
  let casts = 0, combos = 0;
  for (let f = 0; f < 30 * 1500 && !ended; f++) {
    if (G.p) G.p.hp = Math.max(G.p.hp, G.stat('Max_HP') * 0.6);
    if (G.phase === 'fight' && f % 12 === 0) {
      const H = G.hand.map((h, i) => [h.id, i]).filter(x => x[0]);
      let pick = null;
      for (let a = 0; a < H.length && !pick; a++) for (let b = a + 1; b < H.length && !pick; b++) {
        for (let c = b + 1; c <= H.length && !pick; c++) {
          const ids = c < H.length ? [H[a][0], H[b][0], H[c][0]] : [H[a][0], H[b][0]];
          const cb = arcFindCombo(G.opt.school, ids);
          if (cb && (!cb.ult || G.p.energy >= G.ultCost())) pick = c < H.length ? [H[a][1], H[b][1], H[c][1]] : [H[a][1], H[b][1]];
        }
      }
      if (!pick && H.length) pick = [H[Math.floor(Math.random() * H.length)][1]];
      if (pick) { G.sel = pick; try { G.cast(); casts++; if (pick.length > 1) combos++; } catch (e) { errs.push('cast ' + e.message); } }
    }
    if (G.phase === 'explore' && f % 15 === 0) {
      const m = G.mz, here = G.room;
      if (toVisit(here)) { G.p.x = 0; G.p.z = 0.5; }
      else if (here.kind === 'portal') { G.p.x = 0; G.p.z = 0.5; }
      else { const dir = route(here.id, r => (r.kind === 'fight' || r.kind === 'boss') && !m.done.has(r.id)) || route(here.id, r => r.kind === 'portal');
        if (dir) { const [dx, dz] = ArcMaze.DIRS[dir]; G.p.x = dx * G.W; G.p.z = dz * G.H; G.moveCircle(G.p, 0, 0); } }
    }
    step(1 / 30);
  }
  const r = ended || G.run;
  return JSON.stringify({ school: '${school}', floor: ${floor}, done: !!ended, cleared: r.cleared, rooms: G.mz ? G.mz.done.size : 0, casts, combos,
    supers: r.supers, dets: r.dets, hexFull: r.hexFull, stars: r.stars, fates: r.fates, flow: r.flow, stones: r.stones, breaks: r.breaks, kills: r.kills, gold: r.st && r.st.gold, errs: errs.slice(0, 3) });
})()`);
console.log(out);
process.exit(0);
