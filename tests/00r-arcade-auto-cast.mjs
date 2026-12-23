/* 3.27.0 / 3.27.1 施放方式規則(使用者 12/23:出牌就放完、全自動瞄準、盡量邊走邊打)第一批
     · 靈汞:三發汞珠分給最近的三隻怪
     · 天馬:這一衝打倒了怪就自動衝下一隻,最多 3 衝;沒打倒就不會再衝
     · 塔:由近到遠一道一道劈,每隻還是 30 點
     · 燭龍(3.27.1):光束自動轉向扇形裡最近的怪
     · 收穫(3.27.1):陷阱丟在怪往主角走的路上

     node tests/00r-arcade-auto-cast.mjs */
import { report } from './lib.mjs';
import { bootArcade } from './arcade-vm.mjs';

const lines = [];
const ok = (n, c, e) => lines.push((c ? '✓ ' : '✗ ') + n + (e ? ' — ' + e : ''));

const { run, loadErr, errs } = bootArcade();
ok('載入沒有錯誤', loadErr.length === 0, loadErr.join('; '));
if (loadErr.length) process.exit(report('自動施放', lines, []) ? 0 : 1);

const res = await run(`(async () => {
  const G = ArcGame, out = { err: [] };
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
  ArcUI.relicChoice = (offers, done) => { ArcUI.closeModal(); done(offers[0] && offers[0].id); };
  ['shop', 'event'].forEach(k => { ArcUI[k] = (s, go) => go(); });
  ArcUI.camp = go => go();
  ArcMeta.data = ArcMeta.migrate(ArcMeta.blank()); ArcMeta.data.schools = ['alchemy']; ArcMeta._key = { classId: null, uid: 'guest' };
  ArcMeta.save = () => {};
  /* 擺不動的怪(用引擎自己的 spawnAt,欄位才齊) */
  const T0 = Object.keys(ARC_ENEMIES)[0];
  const mk = (x, z, hp) => { const e = G.spawnAt({ x, z }, T0); e.spawn = 0; e.speed = 0; e.hp = e.maxHp = hp; if (e.mesh) e.mesh.visible = true; return e; };
  const clear = () => { G.enemies.forEach(e => { e.hp = 0; }); step(0.1, '清場'); G.enemies.length = 0; G.bullets.length = 0; G.later.length = 0; G.p.dash = null; };
  const place = () => { clear(); return [mk(G.p.x, G.p.z + 2, 999), mk(G.p.x - 3, G.p.z, 999), mk(G.p.x + 3, G.p.z - 3, 999)]; };
  try {
    const opt = { stats: ArcMeta.startStats(), school: 'alchemy', schools: ['alchemy'], picked: true, floor: 1, control: 'keys',
      onSave: () => {}, onFloorEnd: () => {} };
    await G.start(__fake('host'), opt);
    step(1.5, '開場');
    const fight = Object.values(G.maze.rooms).find(r => r.kind === 'fight' && !G.mz.done.has(r.id));
    G.enterRoom(fight.id, null);
    step(1.2, '進房');

    /* 靈汞 */
    let foes = place();
    const shots = [];
    const sh0 = G.shoot.bind(G); G.shoot = o => { shots.push(o.ang); return sh0(o); };
    ArcFx.alAzoth(G, { aim: Math.PI / 2 });
    for (let i = 0; i < 6; i++) G.later.forEach(l => {});
    step(0.4, '靈汞');
    G.shoot = sh0;
    const want = foes.map(e => Math.atan2(e.x - G.p.x, e.z - G.p.z));
    out.azoth = { n: shots.length, hitsEach: want.every(a => shots.some(s => Math.abs(Math.atan2(Math.sin(s - a), Math.cos(s - a))) < 0.15)) };

    /* 塔 */
    foes = place();
    const order = [];
    const d0 = G.damage.bind(G); G.damage = (e, n, o) => { if (o && o.card === 'tower') order.push([foes.indexOf(e), n]); return d0(e, n, o); };
    ArcFx.tTower(G, {});
    step(1.2, '塔');
    G.damage = d0;
    out.tower = { order: order.map(x => x[0]).join(','), dmg: order.every(x => x[1] === 30), n: order.length };

    /* 天馬:正前方一隻 1 血(會被打倒),後面 3 格再一隻 */
    clear();
    const HC = { aim: 0, kind: 'card', def: { id: 'horse', cat: 'fire' } };
    const weak = mk(G.p.x, G.p.z + 2, 1), next = mk(G.p.x + 3, G.p.z + 4.5, 999);
    let runs = 0; const pc = ArcCast.pierce; ArcCast.pierce = function () { runs++; return pc.apply(this, arguments); };
    ArcFx.gzHorse(G, HC);
    step(1.5, '天馬');
    out.horseKill = { runs, weakDead: weak.hp <= 0, nextHit: next.hp < 999 };
    /* 沒打倒就不再衝 */
    clear();
    mk(G.p.x, G.p.z + 2, 999); mk(G.p.x + 2, G.p.z + 3, 999);
    runs = 0;
    ArcFx.gzHorse(G, HC);
    step(1.5, '天馬2');
    out.horseNoKill = runs;
    ArcCast.pierce = pc;

    /* 燭龍(3.27.1):怪在提示扇形邊上,光束轉過去 */
    clear();
    const side = mk(G.p.x + Math.sin(0.3) * 3, G.p.z + Math.cos(0.3) * 3, 999);
    let dingDmg = 0;
    const d1 = G.damage.bind(G); G.damage = (e, n, o) => { if (o && o.card === 'ding' && e === side) dingDmg += n; return d1(e, n, o); };
    ArcFx.gzDing(G, { aim: 0, kind: 'card', def: { id: 'ding', cat: 'fire' } });
    step(1.7, '燭龍');
    G.damage = d1;
    out.ding = dingDmg;

    /* 收穫(3.27.1):陷阱比怪更靠近主角(往主角走的方向) */
    clear();
    const walker = mk(G.p.x, G.p.z + 4.5, 999); walker.speed = 2;
    const z0 = G.zones.length;
    ArcFx.thorns(G, { aim: 0 });
    const trap = G.zones.slice(z0).find(z => z.cast === 'trap');
    out.jera = trap ? { trapZ: +(trap.z - G.p.z).toFixed(2), foeZ: +(walker.z - G.p.z).toFixed(2) } : null;

    /* 月兔(3.29.1):怪聚在右前方,往左後方跳 */
    clear();
    mk(G.p.x + 2, G.p.z + 2, 999); mk(G.p.x + 2.5, G.p.z + 1.5, 999); mk(G.p.x + 1.5, G.p.z + 2.5, 999);
    const r0 = { x: G.p.x, z: G.p.z };
    ArcFx.gzRabbit(G, { aim: 0, kind: 'card', def: { id: 'rabbit', cat: 'wood' } });
    step(0.6, '月兔');
    out.rabbit = { dx: +(G.p.x - r0.x).toFixed(2), dz: +(G.p.z - r0.z).toFixed(2) };

    /* 巨人(3.34.1):地刺打到的怪暈 0.6 秒 */
    clear();
    const sp = mk(G.p.x, G.p.z + 2.6, 999);
    ArcFx.spikes(G, { aim: 0 });
    step(0.4, '巨人');
    out.spikeStun = !!(sp.st.stun && sp.st.stun.t > 0);
  } catch (e) { note('自動施放', e); }
  return out;
})()`);

const r = res || {};
ok('執行沒有例外', !(r.err || []).length, (r.err || []).join(' | '));
ok('靈汞:三發分給三隻怪', r.azoth && r.azoth.n === 3 && r.azoth.hitsEach, JSON.stringify(r.azoth));
ok('塔:由近到遠劈、每隻 30 點', r.tower && r.tower.order === '0,1,2' && r.tower.dmg, JSON.stringify(r.tower));
ok('天馬:打倒怪自動再衝', r.horseKill && r.horseKill.runs >= 2 && r.horseKill.weakDead, JSON.stringify(r.horseKill));
ok('天馬:沒打倒就只衝一次', r.horseNoKill === 1, String(r.horseNoKill));
ok('燭龍:光束轉向扇形邊上的怪,燒到好幾下', r.ding >= 20, String(r.ding));
ok('收穫:陷阱丟在怪往主角走的路上', r.jera && r.jera.trapZ < r.jera.foeZ - 0.5 && r.jera.trapZ > 1, JSON.stringify(r.jera));
ok('月兔:往遠離怪群的方向跳', r.rabbit && r.rabbit.dx < -0.5 && r.rabbit.dz < -0.5, JSON.stringify(r.rabbit));
ok('巨人:地刺打到的怪暈住', r.spikeStun === true);
ok('沒有 console.error', errs.length === 0, errs.slice(0, 3).join(' | '));

process.exit(report('自動施放第一批', lines, []) ? 0 : 1);
