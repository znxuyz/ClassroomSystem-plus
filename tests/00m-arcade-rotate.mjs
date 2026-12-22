/* 地下城轉向(3.18.2,使用者 12/22 回報:手機玩到一半不小心轉了方向,畫面整個跑掉)
   ────────────────────────────────────────────
     · ArcViewport 量畫面大小、寫 --vw1 / --vh1、直橫變了會說 turned
     · iOS 轉向時新的大小晚一點才到:有動靜後 120 / 350 / 800ms 還會再量,晚到的大小也接得到
     · 戰鬥開始時訂閱、結束時取消(不會一局一局累積監聽)
     · 戰鬥與大廳改畫布大小時只改解析度(setSize 第三個參數 false),框的大小交給 CSS,
       並清掉以前寫死在 style 上的寬高
   瀏覽器裡真的轉一次的檢查在 tests/60-device-layout.mjs 的 ROTATIONS。

     node tests/00m-arcade-rotate.mjs */
import { report } from './lib.mjs';
import { bootArcade } from './arcade-vm.mjs';

const lines = [];
const ok = (n, c, e) => lines.push((c ? '✓ ' : '✗ ') + n + (e ? ' — ' + e : ''));

const { run, ctx, loadErr } = bootArcade();
ok('載入沒有錯誤', loadErr.length === 0, loadErr.join('; '));
if (loadErr.length) process.exit(report('地下城轉向', lines, []) ? 0 : 1);

/* 把排好的計時器跑到某個時間點 */
ctx.__runUntil = t => {
  ctx.__now = t;
  const due = ctx.__timers.filter(x => x && x.t <= t);
  ctx.__timers = ctx.__timers.map(x => (x && x.t <= t ? null : x));
  due.forEach(x => x.fn());
};

const r = JSON.parse(await run(`(async () => {
  const out = { err: [] };
  const V = ArcViewport, props = {};
  document.documentElement.style.setProperty = (k, v) => { props[k] = v; };
  const got = [];
  const off = V.on(i => got.push(i));
  /* 手機直拿 */
  window.innerWidth = 390; window.innerHeight = 664; V.kick();
  out.portrait = JSON.stringify({ n: got.length, last: got[got.length - 1], vh: props['--vh1'], vw: props['--vw1'] });
  /* 轉成橫的,但 iOS 的大小晚 300ms 才到:當下量到的還是舊的 */
  got.length = 0;
  const t0 = __now;
  V.kick();
  out.early = got.length;
  __runUntil(t0 + 200);
  window.innerWidth = 844; window.innerHeight = 340;
  __runUntil(t0 + 900);
  out.late = JSON.stringify({ n: got.length, last: got[got.length - 1], vh: props['--vh1'] });
  /* 大小沒變就不吵 */
  got.length = 0; V.kick(); __runUntil(__now + 900);
  out.quiet = got.length;
  off();

  /* 戰鬥:訂閱與取消、只改解析度 */
  const G = ArcGame;
  ArcMeta.data = ArcMeta.blank(); ArcMeta.data.schools = ['rune']; ArcMeta._key = { classId: null, uid: 'guest' };
  ArcMeta.save = () => {};
  ArcUI.toast = () => {}; ArcUI.banner = () => {};
  const before = V.subs.size;
  try {
    await G.start(__fake('host'), { stats: ArcMeta.startStats(), school: 'rune', schools: ['rune'], picked: true, floor: 3, control: 'keyboard',
      onSave: () => {}, onFloorEnd: () => ({ dust: 0, got: [], ticket: false }) });
    out.subbed = V.subs.size - before;
    const calls = [];
    G.renderer.setSize = (w, h, upd) => calls.push([w, h, upd]);
    G.renderer.domElement.style.width = '390px'; G.renderer.domElement.style.height = '664px';
    G.host = Object.assign(__fake('host2'), { clientWidth: 844, clientHeight: 340 });
    G.resize();
    out.setSize = JSON.stringify(calls[calls.length - 1]);
    out.style = JSON.stringify([G.renderer.domElement.style.width, G.renderer.domElement.style.height]);
    out.aspect = G.camera.aspect;
    G.stop();
    out.unsubbed = V.subs.size - before;
  } catch (e) { out.err.push('戰鬥 :: ' + e.message); }
  return JSON.stringify(out);
})()`, 'rotate-test'));

const p = JSON.parse(r.portrait);
ok('量到直拿的大小、寫進 --vw1 / --vh1', p.n === 1 && p.last.w === 390 && p.last.h === 664 && p.last.portrait === true && p.vh === '6.64px' && p.vw === '3.9px', r.portrait);
ok('轉向的當下大小還沒變:先不通知', r.early === 0, String(r.early));
const l = JSON.parse(r.late);
ok('大小晚到也接得到(之後再量的那幾次),並說直橫變了', l.n === 1 && l.last.w === 844 && l.last.h === 340 && l.last.turned === true && l.vh === '3.4px', r.late);
ok('大小沒變不重複通知', r.quiet === 0, String(r.quiet));
ok('戰鬥開始時訂閱轉向', r.subbed === 1, String(r.subbed));
ok('戰鬥結束時取消訂閱', r.unsubbed === 0, String(r.unsubbed));
ok('戰鬥改大小只改解析度(setSize 第三個參數 false)', r.setSize === '[844,340,false]', r.setSize);
ok('清掉寫死在畫布 style 上的寬高', r.style === '["",""]', r.style);
ok('鏡頭比例跟著新的框', Math.abs(r.aspect - 844 / 340) < 1e-6, String(r.aspect));
ok('沒有錯誤', !r.err.length, r.err.join('; '));

process.exit(report('地下城轉向', lines, []) ? 0 : 1);
