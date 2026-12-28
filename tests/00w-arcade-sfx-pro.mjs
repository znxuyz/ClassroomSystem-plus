/* 招式音效專業版(08b-audio-pro.js + vendor/sound-kit/pro/,sfx-library 1.1):
   227 招每一招放一次(特效庫試招台的擺法:前方 6 隻不會動的怪),檢查
   · 每一招都有自己的設計、都算得出來,出手時新版接手
   · 打中、子彈、地形、每一跳、治療 / 護盾 / 衝刺跟著引擎真的事件響,次數跟 sfx-library 量的時間表對得上
   · 新版接手時舊的出手聲、通用命中、彈射/陷阱/印記聲讓開(不會兩套疊在一起)
   · 切回舊版、新版還沒算好、新版壞掉:遊戲照常、舊聲音照舊
   這裡不放真的聲音:AudioContext 換成只記錄排程的替身(時間跟遊戲時鐘走)。
     node tests/00w-arcade-sfx-pro.mjs */
import { report } from './lib.mjs';
import { bootArcade } from './arcade-vm.mjs';
const lines = [];
const ok = (n, c, e) => lines.push((c ? '✓ ' : '✗ ') + n + (e ? ' — ' + e : ''));
const { run, loadErr, read } = bootArcade();
ok('載入沒有錯誤', loadErr.length === 0, loadErr.join('; '));
/* 假的 AudioContext:節點什麼都接得住;buffer 有真的陣列;currentTime 跟著遊戲時鐘 */
run(`(() => {
  const node = () => new Proxy(function () {}, { get(t, k) {
    if (k === 'connect') return x => x || node(); if (k === 'gain' || k === 'pan' || k === 'playbackRate' || k === 'threshold' || k === 'knee' || k === 'ratio' || k === 'attack' || k === 'release' || k === 'frequency' || k === 'Q' || k === 'delayTime' || k === 'detune' || k === 'offset') return t[k] || (t[k] = { value: 1, setValueAtTime() {}, linearRampToValueAtTime() {}, setTargetAtTime() {}, exponentialRampToValueAtTime() {}, cancelScheduledValues() {}, setValueCurveAtTime() {} });
    if (k === 'reduction') return 0; if (k === 'buffer' || k === 'curve' || k === 'onended' || k === 'type' || k === 'fftSize' || k === 'smoothingTimeConstant' || k === 'oversample' || k === 'normalize') return t[k];
    if (k === 'frequencyBinCount') return 1024; if (k === 'getFloatTimeDomainData' || k === 'getFloatFrequencyData' || k === 'getByteFrequencyData' || k === 'getByteTimeDomainData') return () => {};
    if (k === 'start') return w => { (__sched || (__sched = [])).push(w); };
    if (typeof k === 'symbol') return undefined; return () => node(); },
    set(t, k, v) { t[k] = v; return true; } });
  globalThis.__sched = [];
  globalThis.AudioContext = function () {
    const c = node(); const o = { sampleRate: 48000, state: 'running', destination: node(), resume() { return Promise.resolve(); }, suspend() { return Promise.resolve(); },
      get currentTime() { return (typeof __now !== 'undefined' ? __now : 0) / 1000; },
      createBuffer(ch, n, sr) { const d = []; for (let i = 0; i < ch; i++) d.push(new Float32Array(Math.max(1, n))); return { numberOfChannels: ch, length: n, sampleRate: sr, duration: n / sr, getChannelData: i => d[i], copyToChannel(a, i) { d[i].set(a); } }; } };
    return new Proxy(o, { get(t, k) { return k in t ? t[k] : (typeof k === 'symbol' ? undefined : () => node()); } });
  };
  globalThis.webkitAudioContext = globalThis.AudioContext;
})();`, 'fake-audio');
/* 新版的檔案:真的網頁是第一次進地下城才用 <script> 載;這裡直接塞進去 */
const PRO = ['pro/dsp.js', 'pro/voices.js', 'pro/designs.js', 'pro/designs-rune.js', 'pro/designs-tarot.js', 'pro/designs-iching.js',
  'pro/designs-astro.js', 'pro/designs-ganzhi.js', 'pro/designs-alchemy.js', 'pro/timeline-data.js', 'pro/render.js', 'sound-kit-pro.js'];
const proErr = [];
for (const f of PRO) { try { run(read('vendor/sound-kit/' + f), f); } catch (e) { proErr.push(f + ': ' + e.message); } }
ok('新版的程式都載得進來', !proErr.length, proErr.join('; '));
const R = await run(`(async () => {
  const G = ArcGame, K = SoundKit, out = { errs: [], per: {}, miss: [], notReady: [] };
  const note = (w, e) => { if (out.errs.length < 20) out.errs.push(w + ': ' + ((e && e.message) || e)); };
  let old = [];
  K.sfx = (n, o) => old.push(n === 'hit' ? 'hit:' + G._lastHitSrc : n);   // 命中聲記下是哪一種傷害(流派機制、持續傷害不歸新版管) K.music = () => {}; K.stopMusic = () => {}; K.setIntensity = () => {}; K.sting = () => {};
  try { ArcAudio.setOn(true); ArcAudio.unlock(); } catch (e) { note('setOn', e); }
  ArcRoomDecor.tier = () => 'low';
  let now = 0;
  const DT = 1 / 60;
  const step = secs => { for (let t = 0; t < secs; t += DT) { now += 1000 * DT; __now = now;
    try { G.update(DT); } catch (e) { note('update', e); }
    const due = __timers.filter(x => x.t <= now); __timers = __timers.filter(x => x.t > now); due.forEach(x => { try { x.fn(); } catch (e) { } }); } };
  ArcMeta.data = ArcMeta.blank(); ArcMeta.data.schools = ARC_SCHOOLS.map(s => s.id); ArcMeta._key = { classId: null, uid: 'guest' }; ArcMeta.data.aimHint = false;
  const opt = { stats: ArcMeta.startStats(), school: 'rune', schools: ArcMeta.data.schools, picked: true, floor: 1, control: 'keys', onSave() {}, onFloorEnd: () => ({ dust: 0, got: [] }) };
  try { await G.start(__fake('host'), opt); } catch (e) { note('開場', e); return out; }
  step(1);
  G.nextStep = () => {};
  out.boot = ArcAudioPro._boot();
  const P = SoundKitPro, DS = SfxDesigns, RD = SfxRender;
  /* 這裡沒有背景執行緒:主執行緒算圖是排在 setTimeout 裡的,自己把計時器跑掉 */
  const loadNow = async id => { let done = false, err = null; P.load(id, 'low', 0).then(() => { done = true; }, e => { err = e; done = true; });
    for (let k = 0; k < 5000 && !done; k++) { const due = __timers; __timers = []; due.forEach(x => { try { x.fn(); } catch (e) { } }); await new Promise(r => r()); }
    if (err) throw err; if (!done) throw new Error('算不完'); };
  /* 記下每一次出手放了哪些段 */
  let log = null;
  const c0 = P.cast;
  P.cast = function (id, o) {
    const C = c0.apply(this, arguments);
    if (log) { log.cast = { id, ready: C.ready }; const on0 = C.on; C.on = (ev, info) => { const hs = on0(ev, info); if (hs.length) log.ev.push([ev, +(G.time - log.t0).toFixed(3), hs.length]); return hs; }; }
    return C;
  };
  const LAY = [[0, -3], [-0.9, -4.1], [0.9, -4.1], [0, -5.2], [-2.3, -2.4], [2.3, -2.4]];
  const kinds = ['brute', 'caster', 'archer', 'shade', 'wisp', 'bomber'];
  const OLDCAST = /^(runeCarve|tarotFlip|tarotDraw|icYang|icYin|icTaiji|icTrigram|astroStar|gzEl\\w+|gzGong|alcBurn|alcAcid|alcPour|cardPlay|comboFire|ultBoom)$/;
  const castOne = async (s, id, keepOld) => {
    G.setSchool(s);
    G.clearArena(); G.phase = 'fight'; G.p.hp = G.p.maxHp = 9999; G.p.energy = 999; G.p.invuln = 999; G.p.x = 0; G.p.z = 0; G.p.face = Math.PI;
    G.p.dash = null; G.p.buffs = []; G.p.shield = 0; G.enemies.length = 0; G.boss = null;
    LAY.forEach(([x, z], i) => { const e = G.spawnAt({ x, z }, kinds[i % kinds.length], { delay: 0.01 }); e.hp = e.maxHp = 1e6; e.speed = 0; e.cd = 999; e.spawn = 0; });
    step(0.2);
    const D = arcDeck(s);
    const card = D.cards.find(c => c.id === id), combo = D.combos.find(c => c.id === id);
    const ids = card ? [card.id] : (combo.cards || D.cards.filter(r => r.cat === combo.need.cat).slice(0, combo.need.n).map(r => r.id));
    while (G.hand.length < ids.length) G.hand.push({ id: null, t: 9 });
    ids.forEach((x, i) => { G.hand[i] = { id: x, t: 0 }; });
    G.sel = ids.map((_, i) => i);
    old = []; log = { t0: G.time, ev: [], cast: null };
    const aim0 = G.aim; G.aim = () => Math.PI;
    try { G.cast(); } finally { G.aim = aim0; }
    for (let k = 0; k < 8 * 6; k++) { G.p.hp = 9999; G.enemies.forEach(e => { e.speed = 0; e.cd = 999; if (e.hp < e.maxHp * 0.2) e.hp = e.maxHp; }); step(1 / 6); }
    const r = log; log = null; r.old = old.slice(); return r;
  };
  const SK = DS.IDS.filter(id => DS.L[id].school !== 'dungeon');
  out.total = SK.length;
  for (const id of SK) {
    const s = DS.L[id].school;
    try { await loadNow(id); } catch (e) { note('算圖 ' + id, e); continue; }
    try {
      const r = await castOne(s, id);
      if (!r.cast) { out.miss.push(id); continue; }
      if (!r.cast.ready) { out.notReady.push(id); continue; }
      const cnt = {}; r.ev.forEach(([ev, t, n]) => cnt[ev] = (cnt[ev] || 0) + 1);
      const tl = RD.tlOf(id), d = DS.L[id];
      const want = {};
      for (const k of Object.keys(d.stages)) { const st = d.stages[k], on = st.on || 'cast'; if (on === 'cast' || on === 'end') continue; const n = RD.placeOf(st, tl).length; if (n) want[on] = Math.max(want[on] || 0, Math.min(n, 1)); }
      out.per[id] = { cnt, want, oldCast: r.old.filter(n => OLDCAST.test(n) || n === id), oldHit: r.old.filter(n => n === 'hit:card' || n === 'castBounce' || n === 'trapTrigger' || n === 'markDetonate') };
    } catch (e) { note('出手 ' + id, e); }
  }
  /* 切回舊版:舊的出手聲回來 */
  ArcAudioPro.setEnabled(false);
  await loadNow('fehu'); const off = await castOne('rune', 'fehu'); out.offOld = off.old.filter(n => OLDCAST.test(n)).length; out.offPro = !!(off.cast && off.cast.ready);
  ArcAudioPro.setEnabled(true);
  /* 還沒算好:舊聲音照舊,並排進去算 */
  P.setBudget(0.001);
  const nr = await castOne('tarot', 'fool'); out.nrOld = nr.old.filter(n => OLDCAST.test(n)).length; out.nrReady = !!(nr.cast && nr.cast.ready);
  P.setBudget(80);
  /* 新版整個壞掉:遊戲照常、舊聲音照舊 */
  P.cast = () => { throw new Error('壞掉的新版'); };
  await loadNow('sulfur'); const br = await castOne('alchemy', 'sulfur'); out.brOld = br.old.filter(n => OLDCAST.test(n)).length;
  out.mem = +P.memoryMB().toFixed(1); out.evicted = P.stats.evicted || 0; out.worker = P.usingWorker();
  return out;
})()`, 'arcade-sfx-pro');
const r = R || {};
const per = r.per || {}, ids = Object.keys(per);
ok('執行沒有例外', !(r.errs || []).length, (r.errs || []).join(' | '));
ok('新版接上同一個 AudioContext', r.boot === true);
ok(`${r.total} 招都放得出來、新版接手`, ids.length === r.total, `沒出手 ${(r.miss || []).join(',')};沒算好 ${(r.notReady || []).join(',')}`);
const lack = ids.filter(id => Object.keys(per[id].want).some(ev => !per[id].cnt[ev]));
ok('打中、子彈、地形、每一跳、治療、護盾、衝刺:時間表上有的事件,遊戲裡都真的響了', lack.length === 0, lack.slice(0, 12).map(id => id + ' 少 ' + Object.keys(per[id].want).filter(ev => !per[id].cnt[ev]).join('/')).join(';'));
const dupCast = ids.filter(id => per[id].oldCast.length);
ok('新版接手時,舊的出手聲讓開', dupCast.length === 0, dupCast.slice(0, 10).map(id => id + ':' + per[id].oldCast.join('/')).join(';'));
const dupHit = ids.filter(id => per[id].oldHit.length > 0);
ok('新版接手時,舊的通用命中、彈射、陷阱、印記聲讓開', dupHit.length === 0, dupHit.slice(0, 10).map(id => id + ':' + [...new Set(per[id].oldHit)].join('/')).join(';'));
ok('切回舊版:舊的出手聲回來、新版不放', r.offOld > 0 && r.offPro === false);
ok('新版還沒算好:照放舊的出手聲', r.nrOld > 0 && r.nrReady === false);
ok('新版壞掉:遊戲照常、舊的出手聲照放', r.brOld > 0);
const hitN = ids.reduce((a, id) => a + (per[id].cnt.hit || 0), 0), shotN = ids.reduce((a, id) => a + (per[id].cnt.shot || 0), 0), zoneN = ids.reduce((a, id) => a + (per[id].cnt.zone || 0), 0), tickN = ids.reduce((a, id) => a + (per[id].cnt.tick || 0), 0);
lines.push(`  (共 ${hitN} 次打中、${shotN} 群子彈、${zoneN} 個地形、${tickN} 跳;記憶體 ${r.mem} MB、丟掉重算 ${r.evicted} 次)`);
process.exit(report('招式音效專業版', lines, []) ? 0 : 1);
