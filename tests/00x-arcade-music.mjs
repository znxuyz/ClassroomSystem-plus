/* 背景音樂 2.0(08b2-audio-music.js + vendor/sound-kit/music/,sfx-library 2.0):
   · 新版的檔案都載得進來,33 首曲子都在,算得出一段(省電畫質)
   · 進地下城:每一區放那一區的新曲,原本的音樂不放
   · Boss:放這一層那位 Boss 自己的主題(不是只有騎士 / 樹妖 / 守門者);兩階段、三階段的 Boss 換階段時音樂跟著換
   · 強度:沒在打 = 探索、打起來 = 戰鬥、5 隻以上 = 激烈、Boss 在場 = 高潮;往下退要穩定 3 秒
   · 短樂句:清完一波、通關(Boss 層換成「打倒 Boss」)、失敗
   · 商店、營火;關掉聲音再打開;「聲音」分頁切回原本的音樂;背景執行緒開不起來就用原本的音樂
   這裡不放真的聲音:AudioContext 換成什麼都接得住的替身,新版播放器的方法換成記錄器。
     node tests/00x-arcade-music.mjs */
import { report } from './lib.mjs';
import { bootArcade } from './arcade-vm.mjs';
const lines = [];
const ok = (n, c, e) => lines.push((c ? '✓ ' : '✗ ') + n + (e ? ' — ' + e : ''));
const { run, loadErr, read } = bootArcade();
ok('載入沒有錯誤', loadErr.length === 0, loadErr.join('; '));
run(`(() => {
  const node = () => new Proxy(function () {}, { get(t, k) {
    if (k === 'connect') return x => x || node(); if (k === 'gain' || k === 'pan' || k === 'playbackRate' || k === 'threshold' || k === 'knee' || k === 'ratio' || k === 'attack' || k === 'release' || k === 'frequency' || k === 'Q' || k === 'delayTime' || k === 'detune' || k === 'offset') return t[k] || (t[k] = { value: 1, setValueAtTime() {}, linearRampToValueAtTime() {}, setTargetAtTime() {}, exponentialRampToValueAtTime() {}, cancelScheduledValues() {}, setValueCurveAtTime() {} });
    if (k === 'reduction') return 0; if (k === 'buffer' || k === 'curve' || k === 'onended' || k === 'type' || k === 'fftSize' || k === 'smoothingTimeConstant' || k === 'oversample' || k === 'normalize') return t[k];
    if (k === 'frequencyBinCount') return 1024; if (k === 'getFloatTimeDomainData' || k === 'getFloatFrequencyData' || k === 'getByteFrequencyData' || k === 'getByteTimeDomainData') return () => {};
    if (typeof k === 'symbol') return undefined; return () => node(); },
    set(t, k, v) { t[k] = v; return true; } });
  globalThis.AudioContext = function () {
    const o = { sampleRate: 48000, state: 'running', destination: node(), resume() { return Promise.resolve(); }, suspend() { return Promise.resolve(); },
      get currentTime() { return (typeof __now !== 'undefined' ? __now : 0) / 1000; },
      createBuffer(ch, n, sr) { const d = []; for (let i = 0; i < ch; i++) d.push(new Float32Array(Math.max(1, n))); return { numberOfChannels: ch, length: n, sampleRate: sr, duration: n / sr, getChannelData: i => d[i] }; } };
    return new Proxy(o, { get(t, k) { return k in t ? t[k] : (typeof k === 'symbol' ? undefined : () => node()); } });
  };
  globalThis.webkitAudioContext = globalThis.AudioContext;
  /* 背景執行緒的替身:只回答「載好了」(算圖不在這裡測) */
  globalThis.Worker = function () { const w = { postMessage(m) { if (m && m.init) setTimeout(() => w.onmessage && w.onmessage({ data: { init: true, ok: true } }), 0); }, terminate() {} }; return w; };
})();`, 'fake-audio');
const FILES = ['music/mdsp.js', 'music/minst.js', 'music/mscore.js', 'music/songs.js', 'music/songs-00-kit.js', 'music/songs-mist.js', 'music/songs-regions.js',
  'music/songs-warden.js', 'music/songs-bosses.js', 'music/songs-places.js', 'music/levels.js', 'music/mrender.js', 'sound-kit-music.js'];
const fErr = [];
for (const f of FILES) { try { run(read('vendor/sound-kit/' + f), f); } catch (e) { fErr.push(f + ': ' + e.message); } }
ok('新版的程式都載得進來', !fErr.length, fErr.join('; '));
const R = await run(`(async () => {
  const G = ArcGame, K = SoundKit, out = { errs: [], log: [] };
  const note = (w, e) => { if (out.errs.length < 20) out.errs.push(w + ': ' + ((e && e.message) || e)); };
  out.songs = SfxMSongs.list().length;
  out.lv = SfxMSongs.list().filter(id => SfxMLevels[id]).length;
  /* 算一段:省電畫質的「清完一波」 */
  try { const r = SfxMRender.render('waveClear', 'S', { q: 'low' }); out.render = Object.keys(r.layers).length > 0 && r.len > 0; } catch (e) { note('算圖', e); }
  K.sfx = () => {};
  ArcRoomDecor.tier = () => 'low';
  let now = 0;
  const DT = 1 / 30;
  const runTimers = () => { const due = __timers.filter(x => x.t <= now); __timers = __timers.filter(x => x.t > now); due.forEach(x => { try { x.fn(); } catch (e) { } }); };
  const step = secs => { for (let t = 0; t < secs; t += DT) { now += 1000 * DT; __now = now; try { G.update(DT); } catch (e) { note('update', e); } runTimers(); } };
  const flush = async () => { for (let k = 0; k < 20; k++) { runTimers(); await new Promise(r => r()); } };
  /* 新版播放器:方法換成記錄器 */
  const M = SoundKitMusic, L = out.log;
  const last = k => { for (let i = L.length - 1; i >= 0; i--) if (L[i][0] === k) return L[i]; return null; };
  M.play = (id, o) => { L.push(['play', id, o && o.phase]); };
  M.stop = s => { L.push(['stop']); };
  M.setPhase = p => { L.push(['phase', p]); };
  M.setIntensity = x => { L.push(['x', x]); };
  M.sting = n => { L.push(['sting', n]); };
  M.prefetch = id => { L.push(['prefetch', id]); };
  try { ArcAudio.setOn(true); ArcAudio.unlock(); } catch (e) { note('setOn', e); }
  ArcMeta.data = ArcMeta.blank(); ArcMeta.data.schools = ARC_SCHOOLS.map(s => s.id); ArcMeta._key = { classId: null, uid: 'guest' }; ArcMeta.data.aimHint = false;
  const opt = { stats: ArcMeta.startStats(), school: 'rune', schools: ArcMeta.data.schools, picked: true, floor: 1, control: 'keys', onSave() {}, onFloorEnd: () => ({ dust: 0, got: [] }) };
  out.boot = ArcMusic2._boot();
  await flush();
  try { await G.start(__fake('host'), opt); } catch (e) { note('開場', e); return out; }
  step(0.5); await flush();
  G.nextStep = () => {};
  out.floor1 = (last('play') || [])[1];
  out.oldCur = K.current();
  /* 每一區的曲子 */
  out.regions = [];
  for (const f of [11, 21, 31, 41, 51, 61, 71, 81, 91]) { G.floor = f;
    const id = ['mist', 'frost', 'lava', 'shadow', 'tide', 'clock', 'marsh', 'storm', 'archive', 'origin'][G.region(f)];
    K.music(id, { depth: 0 }); out.regions.push((last('play') || [])[1]); }
  /* 強度 */
  G.floor = 1; K.music('mist');
  const clear = () => { G.enemies.length = 0; G.boss = null; };
  clear(); G.phase = 'explore'; L.length = 0; K.setIntensity(0.3); out.x0 = (last('x') || [])[1];
  G.phase = 'fight'; G.spawnAt({ x: 3, z: 3 }, 'wisp', { delay: 0 }); K.setIntensity(0.44); out.x1 = (last('x') || [])[1];
  for (let i = 0; i < 4; i++) G.spawnAt({ x: -3 + i, z: 4 }, 'wisp', { delay: 0 }); K.setIntensity(1); out.x2 = (last('x') || [])[1];
  clear(); G.phase = 'explore'; L.length = 0; K.setIntensity(0.3); out.xDrop0 = (last('x') || [])[1];   // 剛清完:還不退
  now += 3500; __now = now; K.setIntensity(0.3); out.xDrop1 = (last('x') || [])[1];
  /* Boss:每一位自己的主題 */
  out.boss = {};
  const kinds = {};
  for (let f = 1; f <= 100; f++) { const k = G.floorKind(f); if (k === 'normal') continue; const t = G.bossType(f); if (!kinds[t]) kinds[t] = { f, k }; }
  for (const [t, { f, k }] of Object.entries(kinds)) {
    try { G.floor = f; clear(); G.phase = 'fight'; L.length = 0; G.spawnBoss(k); out.boss[t] = (last('play') || [])[1]; }
    catch (e) { note('Boss ' + t, e); }
  }
  /* 換階段:守門者(兩階段)與真身(三階段) */
  out.phases = {};
  for (const t of ['warden', 'bellwarden', 'chaostrue']) {
    try {
      const { f, k } = kinds[t]; G.floor = f; clear(); L.length = 0; G.spawnBoss(k); const e = G.boss; e.spawn = 0;
      const got = [];
      for (let i = 0; i < 3; i++) { e.hp = e.maxHp * (1 - (e.phase) / (e.def.phases || 1)) - 1; L.length = 0; try { G.bossAI(e, 0.016); } catch (er) { } const p = last('phase'); if (p) got.push(p[1]); }
      out.phases[t] = got;
    } catch (e) { note('階段 ' + t, e); }
  }
  /* 短樂句 */
  L.length = 0; G.floor = kinds.whale.f; K.sting('floorClear'); out.stBoss = (last('sting') || [])[1];
  L.length = 0; G.floor = 2; K.sting('floorClear'); out.stFloor = (last('sting') || [])[1];
  L.length = 0; K.sting('waveClear'); out.stWave = (last('sting') || [])[1];
  L.length = 0; K.sting('defeat'); out.stDefeat = (last('sting') || [])[1];
  /* 商店、營火 */
  L.length = 0; K.music('shop'); out.shop = (last('play') || [])[1]; K.music('camp'); out.camp = (last('play') || [])[1];
  /* 關掉聲音再打開 */
  L.length = 0; K.music('frost'); ArcAudio.setOn(false); out.offStop = !!last('stop'); L.length = 0; ArcAudio.setOn(true); out.onPlay = (last('play') || [])[1]; out.gameWant = (ArcAudio._music() || {}).id;
  /* 聲音分頁 */
  out.tab = /arcMusic2/.test(ArcAudio.tabHtml());
  /* 切回原本的:新版停、原本的那一首開始 */
  L.length = 0; ArcMusic2.setEnabled(false); out.offNew = !!last('stop'); out.oldBack = (K.current() || {}).id;
  L.length = 0; K.music('lava'); out.offNoPlay = !last('play'); out.oldLava = (K.current() || {}).id;
  ArcMusic2.setEnabled(true); out.backNew = (last('play') || [])[1]; out.oldGone = K.current();
  /* 背景執行緒開不起來:用原本的音樂 */
  M._S.mainThread = true; L.length = 0; K.music('storm'); out.mtPlay = !last('play'); out.mtOld = (K.current() || {}).id; M._S.mainThread = false;
  /* 新版壞掉:遊戲照常、原本的音樂照放 */
  M.play = () => { throw new Error('壞掉的新版'); }; K.music('marsh'); out.brPlaying = ArcMusic2.playing(); out.brOld = (K.current() || {}).id;
  try { step(0.5); out.stillRuns = true; } catch (e) { out.stillRuns = false; }
  return out;
})()`, 'arcade-music');
const r = R || {};
ok('執行沒有例外', !(r.errs || []).length, (r.errs || []).join(' | '));
ok('33 首曲子都在,每一首都有混音數值', r.songs === 33 && r.lv === 33, `${r.songs} 首,${r.lv} 首有混音`);
ok('算得出一段(省電畫質)', r.render === true);
ok('新版接上同一個 AudioContext、音樂匯流排', r.boot === true);
ok('第 1 層放新版霧之地,原本的音樂沒放', r.floor1 === 'mist' && !r.oldCur, `放 ${r.floor1}、原本的 ${JSON.stringify(r.oldCur)}`);
ok('每一區放那一區的新曲', JSON.stringify(r.regions) === JSON.stringify(['frost', 'lava', 'shadow', 'tide', 'clock', 'marsh', 'storm', 'archive', 'origin']), JSON.stringify(r.regions));
ok('強度:探索 0 → 戰鬥 0.5 → 5 隻以上激烈 0.85', r.x0 === 0 && r.x1 === 0.5 && r.x2 === 0.85, `${r.x0} / ${r.x1} / ${r.x2}`);
ok('清完怪:3 秒後才退回探索', r.xDrop0 == null && r.xDrop1 === 0, `${r.xDrop0} → ${r.xDrop1}`);
const B = r.boss || {}, bossIds = Object.keys(B), wrongB = bossIds.filter(t => B[t] !== t);
ok(`${bossIds.length} 位 Boss 各放自己的主題`, bossIds.length >= 15 && wrongB.length === 0, wrongB.map(t => t + '→' + B[t]).join(', '));
const P = r.phases || {};
ok('兩階段 Boss 換階段,音樂跟著換', JSON.stringify(P.warden) === '[2]' && JSON.stringify(P.bellwarden) === '[2]', JSON.stringify(P));
ok('真身三階段:音樂換兩次', JSON.stringify(P.chaostrue) === '[2,3]', JSON.stringify(P.chaostrue));
ok('短樂句:Boss 層通關 = 打倒 Boss、一般層 = 通關、清完一波、失敗', r.stBoss === 'bossClear' && r.stFloor === 'floorClear' && r.stWave === 'waveClear' && r.stDefeat === 'defeat', [r.stBoss, r.stFloor, r.stWave, r.stDefeat].join('/'));
ok('商店、營火放新曲', r.shop === 'shop' && r.camp === 'camp');
ok('關掉聲音:新版停;再打開:接著放遊戲現在要的那一首', r.offStop && !!r.onPlay && r.onPlay === r.gameWant, `${r.offStop} / ${r.onPlay} / ${r.gameWant}`);
ok('「聲音」分頁有「背景音樂:新版 / 原本的」', r.tab === true);
ok('切回原本的:新版停、原本的音樂接著放、之後都放原本的', r.offNew && r.oldBack === r.gameWant && r.offNoPlay && r.oldLava === 'lava', `${r.offNew} ${r.oldBack} ${r.offNoPlay} ${r.oldLava}`);
ok('再切回新版:新版接手、原本的停', r.backNew === 'lava' && !r.oldGone, `${r.backNew} ${JSON.stringify(r.oldGone)}`);
ok('背景執行緒開不起來:用原本的音樂(不在主執行緒算,不卡)', r.mtPlay && r.mtOld === 'storm', `${r.mtPlay} ${r.mtOld}`);
ok('新版壞掉:遊戲照常、原本的音樂照放', r.brOld === 'marsh' && r.stillRuns, `${r.brPlaying} ${r.brOld}`);
process.exit(report('背景音樂 2.0', lines, []) ? 0 : 1);
