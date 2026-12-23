/* 施放方式的後段聲音(sound-kit-casts.js,特效庫任務):陷阱被踩、印記炸開、彈到下一隻各響一次;
   名字音效庫裡真的有;聲音壞掉遊戲照常。
     node tests/00s-arcade-cast-sounds.mjs */
import { report } from './lib.mjs';
import { bootArcade } from './arcade-vm.mjs';
const lines = [];
const ok = (n, c, e) => lines.push((c ? '✓ ' : '✗ ') + n + (e ? ' — ' + e : ''));
const { run, loadErr } = bootArcade();
ok('載入沒有錯誤', loadErr.length === 0, loadErr.join('; '));
const R = await run(`(async () => {
  const G = ArcGame, K = SoundKit, out = { calls: [], err: [] };
  const note = (w, e) => out.err.push(w + ': ' + ((e && e.message) || e));
  K.sfx = (n, o) => out.calls.push(n);
  K.music = () => {}; K.stopMusic = () => {}; K.setIntensity = () => {}; K.sting = () => {};
  try { ArcAudio.setOn(true); } catch (e) { note('setOn', e); }
  let now = 0;
  const step = (secs, where) => { for (let t = 0; t < secs; t += 1 / 30) { now += 33; __now = now;
    try { G.update(1 / 30); } catch (e) { note(where, e); }
    const due = __timers.filter(x => x.t <= now); __timers = __timers.filter(x => x.t > now); due.forEach(x => { try { x.fn(); } catch (e) { note(where + ' timer', e); } }); } };
  ArcMeta.data = ArcMeta.blank(); ArcMeta.data.schools = ['rune']; ArcMeta._key = { classId: null, uid: 'guest' };
  const opt = { stats: ArcMeta.startStats(), school: 'rune', schools: ['rune'], picked: true, floor: 1, control: 'keys', onSave() {}, onFloorEnd: () => ({ dust: 0, got: [] }) };
  try { await G.start(__fake('host'), opt); } catch (e) { note('開場', e); return out; }
  step(1, '開場');
  G.nextStep = () => {};
  const fresh = () => { G.clearArena(); G.phase = 'fight'; G.p.invuln = 999; G.p.hp = 9999; G.p.x = 0; G.p.z = 0; };
  const mk = (x, z, hp) => { const e = G.spawnAt({ x, z }, Object.keys(ARC_ENEMIES)[0]); e.spawn = 0; e.speed = 0; e.cd = 99; e.hp = e.maxHp = hp; return e; };
  const got = n => out.calls.includes(n);
  try {
    fresh(); mk(0, 3.5, 999); out.calls.length = 0; ArcFx.thorns(G, { aim: 0 }); step(1, '陷阱'); out.trap = got('trapTrigger');
    fresh(); mk(0, 3, 999); out.calls.length = 0; ArcFx.curse(G, { aim: 0 }); step(5.5, '印記'); out.mark = got('markDetonate');
    fresh(); mk(0, 3, 999); mk(1.5, 4, 999); mk(-1.5, 4.5, 999); out.calls.length = 0; ArcFx.goldBolt(G, { aim: 0 }); step(1.5, '彈射'); out.bounce = got('castBounce');
    K.sfx = () => { throw new Error('壞掉的音效'); };
    fresh(); mk(0, 3.5, 999); ArcFx.thorns(G, { aim: 0 }); step(1, '壞掉的聲音');
  } catch (e) { note('施放聲音', e); }
  out.list = ['trapTrigger', 'markDetonate', 'castBounce'].every(n => SoundKit.SFX_LIST[n]);
  return out;
})()`, 'arcade-cast-sounds');
const r = R || {};
ok('執行沒有例外', !(r.err || []).length, (r.err || []).join(' | '));
ok('三個名字音效庫裡都有', r.list === true);
ok('陷阱被踩:trapTrigger', r.trap === true);
ok('印記炸開:markDetonate', r.mark === true);
ok('彈到下一隻:castBounce', r.bounce === true);
process.exit(report('施放方式的後段聲音', lines, []) ? 0 : 1);
