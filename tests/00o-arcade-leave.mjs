/* 3.20.1 地下城「先離開」存這一間的開頭(使用者 12/22 決定)
   ────────────────────────────────────────────
     · 戰鬥房打到一半離開:金幣、能量、擊殺數回到進這一間時的樣子,生命照離開時
     · 已經打完的房間離開:照現在的樣子存(金幣留著)
     · 倒下次數照現在的

     node tests/00o-arcade-leave.mjs */
import { report } from './lib.mjs';
import { bootArcade } from './arcade-vm.mjs';

const lines = [];
const ok = (n, c, e) => lines.push((c ? '✓ ' : '✗ ') + n + (e ? ' — ' + e : ''));

const { run, loadErr, errs, warns } = bootArcade();
ok('載入沒有錯誤', loadErr.length === 0, loadErr.join('; '));
if (loadErr.length) process.exit(report('先離開', lines, []) ? 0 : 1);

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
  ArcMeta.data = ArcMeta.migrate(ArcMeta.blank()); ArcMeta.data.schools = ['rune']; ArcMeta._key = { classId: null, uid: 'guest' };
  ArcMeta.save = () => {};
  const T = () => ArcMeta.data.tower;
  try {
    ArcMeta.data.tower = { floor: 2, save: null, cp: null };
    const opt = { stats: ArcMeta.startStats(), school: 'rune', schools: ['rune'], picked: true, floor: 2, control: 'keys',
      onSave: o => ArcMeta.saveTower(o), onFloorEnd: (r, o) => ArcMeta.settleFloor(r, false, o) };
    await G.start(__fake('host'), opt);
    step(1.5, '開場');
    const fight = Object.values(G.maze.rooms).find(r => r.kind === 'fight' && !G.mz.done.has(r.id));
    G.enterRoom(fight.id, null);
    step(0.5, '進房');
    const gold0 = G.p.gold, kills0 = G.run.kills;
    /* 打到一半:撿到金幣、能量、殺了幾隻、受了傷 */
    G.p.gold = gold0 + 77; G.p.energy = 55; G.run.kills = kills0 + 4;
    G.p.hp = Math.max(1, Math.floor(G.p.hp / 2));
    const hpNow = Math.ceil(G.p.hp);
    G.falls = { a: 1, b: 0 };
    G.leave();
    const sv = T().save || {};
    out.mid = { gold: sv.gold === gold0, kills: (sv.run || {}).kills === kills0, hp: sv.hp === hpNow,
                cur: sv.maze && sv.maze.cur === fight.id, falls: (sv.falls || {}).a === 1, energyBack: sv.energy !== 55 };

    /* 打完這一間再離開:照現在的樣子 */
    G.mz.done.add(fight.id); G.phase = 'explore';
    G.p.gold = gold0 + 77;
    G.leave();
    out.doneRoomGold = (T().save || {}).gold === gold0 + 77;
  } catch (e) { note('先離開', e); }
  return out;
})()`);

const r = res || {};
ok('執行沒有例外', !(r.err || []).length, (r.err || []).join(' | '));
ok('戰鬥房打到一半離開:金幣回到進房時', r.mid && r.mid.gold, JSON.stringify(r.mid));
ok('戰鬥房打到一半離開:擊殺數、能量回到進房時', r.mid && r.mid.kills && r.mid.energyBack);
ok('戰鬥房打到一半離開:生命照離開時、還在這一間', r.mid && r.mid.hp && r.mid.cur);
ok('倒下次數照現在的', r.mid && r.mid.falls);
ok('已經打完的房間離開:金幣照現在的', r.doneRoomGold === true);
ok('沒有 console.error', errs.length === 0, errs.slice(0, 3).join(' | '));

process.exit(report('先離開存這一間的開頭', lines, []) ? 0 : 1);
