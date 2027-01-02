/* 3.21.0 商店、事件、營火:碰到建築才打開(使用者 12/23 決定,原本一進房間就跳出來)
   ────────────────────────────────────────────
     · 走進房間站著不動:不會打開
     · 走去碰攤位/石碑/營火:打開,用完就是空房,再碰也不會開
     · 建築放大、碰撞半徑跟著變大

     node tests/00p-arcade-prop-touch.mjs */
import { report } from './lib.mjs';
import { bootArcade } from './arcade-vm.mjs';

const lines = [];
const ok = (n, c, e) => lines.push((c ? '✓ ' : '✗ ') + n + (e ? ' — ' + e : ''));

const { run, loadErr, errs } = bootArcade();
ok('載入沒有錯誤', loadErr.length === 0, loadErr.join('; '));
if (loadErr.length) process.exit(report('碰到才觸發', lines, []) ? 0 : 1);

const res = await run(`(async () => {
  const G = ArcGame, out = { err: [], kinds: {} };
  const note = (w, e) => { const k = w + ' :: ' + ((e && e.message) || e); if (!out.err.includes(k)) out.err.push(k); };
  let now = 0;
  const step = (secs, w) => {
    for (let t = 0; t < secs; t += 1 / 30) {
      now += 33; __now = now;
      try { G.update(1 / 30); } catch (e) { note(w + ' / update', e); }
      const due = __timers.filter(x => x.t <= now); __timers = __timers.filter(x => x.t > now);
      due.forEach(x => { try { x.fn(); } catch (e) { note(w + ' / timer', e); } });
    }
  };
  const opened = [];
  ['shop', 'event'].forEach(k => { ArcUI[k] = (s, go) => { opened.push(k); go(); }; });
  ArcUI.camp = go => { opened.push('camp'); go(); };
  ArcMeta.data = ArcMeta.migrate(ArcMeta.blank()); ArcMeta.data.schools = ['rune']; ArcMeta._key = { classId: null, uid: 'guest' };
  ArcMeta.save = () => {};
  try {
    ArcMeta.data.tower = { floor: 1, save: null, cp: null };
    const opt = { stats: ArcMeta.startStats(), school: 'rune', schools: ['rune'], picked: true, floor: 1, control: 'keys',
      onSave: o => ArcMeta.saveTower(o), onFloorEnd: (r, o) => ArcMeta.settleFloor(r, false, o) };
    await G.start(__fake('host'), opt);
    step(1.5, '開場');
    ArcUI.kiln = (k, go) => { opened.push('kiln'); go(); };
    for (const kind of ['shop', 'event', 'camp', 'kiln']) {
      let room = Object.values(G.maze.rooms).find(r => r.kind === kind);
      if (!room) { room = Object.values(G.maze.rooms).find(r => r.kind === 'event'); if (!room) continue; room.kind = kind; } /* 這一層沒有營火:借事件那一間當營火 */
      G.mz.used.delete(room.id);
      opened.length = 0;
      G.enterRoom(room.id, 'n');
      step(2, kind + ' 進房');
      const idle = opened.length === 0 && G.phase === 'explore';
      const pil = (G.pillars || []).find(p => p.prop);
      G.p.x = 0; G.p.z = 0.5;
      step(0.5, kind + ' 碰建築');
      const again = kind === 'shop' || kind === 'kiln';      /* 3.95.0:商店、熔爐可以反覆進出,不算用過 */
      const hit = opened[0] === kind && G.mz.used.has(room.id) === !again;
      G.p.x = 0; G.p.z = 0.5;
      step(0.5, kind + ' 再碰');
      const once = opened.length === 1;                      /* 站在原地不會一直跳出來 */
      let back = true;
      if (again) {
        G.p.x = 0; G.p.z = 3.3; step(0.3, kind + ' 退一小步'); G.p.z = 0.5; step(0.3, kind + ' 馬上又碰');
        const near = opened.length === 1;
        G.p.z = 6; step(0.3, kind + ' 走開'); G.p.z = 0.5; step(0.3, kind + ' 走回來');
        back = near && opened.length === 2;
      }
      const grp = G.roomGrp, big = grp && grp.children.some(c => Math.abs(c.scale.x - ArcMaze.PROP_SCALE[kind]) < 1e-6);
      out.kinds[kind] = { idle, hit, once, back, r: pil && pil.r === ArcMaze.PROP_R[kind], big };
    }
  } catch (e) { note('碰到才觸發', e); }
  return out;
})()`);

const r = res || {};
ok('執行沒有例外', !(r.err || []).length, (r.err || []).join(' | '));
for (const k of ['shop', 'event', 'camp', 'kiln']) {
  const x = (r.kinds || {})[k];
  const n = { shop: '商店', event: '事件', camp: '營火', kiln: '熔爐' }[k];
  ok(n + ':走進房間站著不動,不會打開', x && x.idle, JSON.stringify(x));
  const again = k === 'shop' || k === 'kiln';
  ok(n + (again ? ':碰到建築才打開,不會變成用過' : ':碰到建築才打開,用完算用過'), x && x.hit);
  ok(n + (again ? ':關掉後站在原地不會再跳出來' : ':用過再碰不會再開'), x && x.once);
  if (again) ok(n + ':走開再回來可以再打開', x && x.back);
  ok(n + ':建築放大、碰撞半徑跟著變大', x && x.big && x.r);
}
ok('沒有 console.error', errs.length === 0, errs.slice(0, 3).join(' | '));

process.exit(report('商店事件營火碰到才觸發', lines, []) ? 0 : 1);
