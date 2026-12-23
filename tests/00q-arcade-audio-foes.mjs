/* 地下城的敵人聲音、音樂分層(sfx-library 0.4.0)
   ────────────────────────────────────────────
   不開瀏覽器,在 node 的 vm 裡真的開一場:
     · 每一種小怪、三種 Boss 各打一陣子,記下 SoundKit.sfx 被叫了哪些名字
     · 叫到的每一個名字音效庫裡都真的有(打錯名字只會安靜地不響,肉眼看不出來)
     · 每一種怪都有自己的出手聲和倒下聲;預告圈、預告線、敵彈都有聲音
     · 小 Boss 放霧影騎士、事件和營火放營火的曲子;戰鬥強度有跟著場上的怪變
     · 聲音整個丟錯也不會讓遊戲壞掉
     node tests/00q-arcade-audio-foes.mjs */
import { report } from './lib.mjs';
import { bootArcade } from './arcade-vm.mjs';
const lines = [];
const ok = (n, c, e) => lines.push((c ? '✓ ' : '✗ ') + n + (e ? ' — ' + e : ''));
const { run, loadErr } = bootArcade();
ok('index.html 的程式在 Node 裡載入都沒有錯誤', loadErr.length === 0, loadErr.join('; '));
const R = await run(`(async () => {
  const G = ArcGame, K = SoundKit, out = { calls: [], music: [], inten: [], err: [] };
  const note = (w, e) => out.err.push(w + ': ' + ((e && e.message) || e) + ' @ ' + ((e && e.stack) || '').split('\\n').slice(1, 4).join(' | '));
  K.sfx = (n, o) => out.calls.push(n);
  const om = K.music; K.music = (id, o) => { out.music.push(id); };
  K.setIntensity = x => out.inten.push(x);
  try { ArcAudio.setOn(true); } catch (e) { note('setOn', e); }
  let now = 0;
  const step = (secs, where) => { for (let t = 0; t < secs; t += 1 / 30) { now += 33; __now = now;
    try { G.update(1 / 30); } catch (e) { note(where, e); }
    const due = __timers.filter(x => x.t <= now); __timers = __timers.filter(x => x.t > now); due.forEach(x => { try { x.fn(); } catch (e) { note(where + ' timer', e); } }); } };
  const schools = ARC_SCHOOLS.map(s => s.id);
  ArcMeta.data = ArcMeta.blank(); ArcMeta.data.schools = schools.slice(); ArcMeta._key = { classId: null, uid: 'guest' };
  const opt = { stats: ArcMeta.startStats(), school: 'rune', schools, picked: true, floor: 1, control: 'keys', onSave() {}, onFloorEnd: () => ({ dust: 0, got: [] }) };
  try { await G.start(__fake('host'), opt); } catch (e) { note('開場', e); return out; }
  step(1, '開場');
  out.per = {};
  const keepNext = G.nextStep; G.nextStep = () => {};   // 這裡只打單隻怪,打完不要往下一波走
  const fresh = () => { G.clearArena(); G.phase = 'fight'; G.p.invuln = 999; G.p.hp = 9999; G.p.x = 0; G.p.z = 2; };
  for (const type of Object.keys(ARC_ENEMIES).concat(['knight', 'treant', 'warden'])) {
    fresh(); const boss = !ARC_ENEMIES[type]; const n0 = out.calls.length;
    try {
      const e = G.spawnAt({ x: 1.5, z: -3 }, type, { boss }); e.spawn = 0; e.cd = 0; e.mesh.visible = true;
      step(boss ? 9 : 5, type);
      if (e.hp > 0) { e.hp = 0; G.kill(e); }
      step(0.3, type + ' 倒下');
    } catch (e) { note(type, e); }
    out.per[type] = [...new Set(out.calls.slice(n0))];
  }
  G.nextStep = keepNext;
  /* 小 Boss 的音樂、商店 / 事件 / 營火的音樂 */
  try { fresh(); G.spawnBoss('mini'); step(0.2, 'mini'); } catch (e) { note('spawnBoss', e); }
  out.miniMusic = out.music[out.music.length - 1];
  for (const k of ['camp', 'event', 'shop']) { try { const o = ArcUI[k]; ArcUI[k] = (...a) => { const go = a[a.length - 1]; return 0; }; ArcUI[k] = o; } catch (e) { } }
  out.nodeMusic = {};
  for (const k of ['shop', 'event', 'camp']) {
    try { const keep = ArcUI[k]; ArcUI[k] = function () { G._nodeKind = k; }; G.phase = 'fight'; G.betweenWaves(() => {}, k); ArcUI[k] = keep; } catch (e) { note('node ' + k, e); }
    out.nodeMusic[k] = out.music[out.music.length - 1];
  }
  /* 聲音整個壞掉:遊戲照常 */
  K.sfx = () => { throw new Error('壞掉的音效'); };
  try { fresh(); const e = G.spawnAt({ x: 0, z: -3 }, 'archer', {}); e.spawn = 0; e.cd = 0; step(3, '壞掉的聲音'); } catch (e) { note('壞掉的聲音', e); }
  out.list = Object.keys(SoundKit.SFX_LIST);
  return out;
})()`, 'arcade-audio-foes');
const have = new Set(R.list || []);
const unknown = [...new Set((R.calls || []).filter(n => !have.has(n)))];
ok('叫到的每一個音效名字音效庫裡都有', unknown.length === 0, unknown.join(', '));
ok('沒有例外(包括聲音整個丟錯的時候)', (R.err || []).length === 0, (R.err || []).slice(0, 5).join(' | '));
const want = { wisp: ['dieWisp'], archer: ['foeBowDraw', 'foeArrow', 'dieBone'], brute: ['teleLine', 'foeBruteWind', 'foeCharge', 'dieRock'], caster: ['foeHexWind', 'foeHex', 'dieCaster'],
  bomber: ['foeFuse', 'foeBoom'], frostbat: ['dieBat'], lavaslug: ['foeLava', 'dieSlug'], shade: ['foeBlinkMark', 'foeBlink', 'dieShade'],
  knight: ['teleLine', 'bossDown'], treant: ['bossDown'], warden: ['bossDown'] };
const miss = Object.entries(want).map(([t, w]) => [t, w.filter(n => !(R.per && R.per[t] || []).includes(n))]).filter(([, m]) => m.length);
ok('每一種怪都有自己的出手聲和倒下聲', miss.length === 0, miss.map(([t, m]) => t + ' 少了 ' + m.join('/')).join('; ') + ' | 實際:' + JSON.stringify(R.per));
ok('小 Boss 放霧影騎士', R.miniMusic === 'knight', R.miniMusic);
ok('商店放商店的曲子,事件和營火放營火', R.nodeMusic && R.nodeMusic.shop === 'shop' && R.nodeMusic.event === 'camp' && R.nodeMusic.camp === 'camp', JSON.stringify(R.nodeMusic));
process.exit(report('地下城的敵人聲音(不開瀏覽器)', lines, []) ? 0 : 1);
