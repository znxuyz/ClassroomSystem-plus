/* ============================================
   卡牌收藏 · 拿起來看的 WebGL 光效(js/arcade/09c-cards-holo.js)
   ────────────────────────────────────────────
   1. 有 WebGL2:畫在 canvas 上,原本的 DOM 卡藏起來但留著撐大小;畫面真的有東西
   2. 傳說:平放第一型態,轉超過 4° 換第二型態;轉回來換回去
   3. 按鈕固定看某一型態;「看背面」翻到卡背,再按翻回來
   4. 關掉之後 canvas 拿掉、繪圖環境放掉(不會一直在背景畫)
   5. 沒有 WebGL2 時退回 CSS 版
   6. 手機寬度沒有水平捲動
============================================ */
import { loadPlaywright, openApp, prepare, report } from './lib.mjs';

const chromium = await loadPlaywright();
const { page, errors, close } = await openApp(chromium, { width: 1440, height: 1000 });
await prepare(page);
const lines = [];
const ok = (n, c, e) => lines.push((c ? '✓ ' : '✗ ') + n + (e ? ' — ' + e : ''));

await page.evaluate(() => {
  window.__apply(window.__fixture({ students: 3, historyPer: 1, questions: 1 }));
  state.arcade = { enabled: true, price: 100, prices: { cards: 0 }, off: { cards: false }, cards: { single: 5, ten: 45 } };
  state.students[0].currentPoints = 100;
  showApp();
  StudentPreview.studentId = state.students[0].id;
  navGoItem('preview', 'preview', '');
});
await page.waitForTimeout(2600);
const frame = () => page.frames().find(f => f !== page.mainFrame());
await page.evaluate(() => StudentPreview.setDevice('desktop'));
await page.waitForTimeout(1200);
const wait = ms => frame().evaluate(m => new Promise(r => setTimeout(r, m)), ms);

await frame().evaluate(async () => {
  StudentApp.dockOpen = StudentApp.groupOf('arcade'); StudentApp.setTab('arcade');
  await new Promise(r => setTimeout(r, 400));
  CardDemo.owned = { 'Y1-03-001': 3, 'Y1-03-013': 1, 'Y1-03-030': 1, 'Y1-03-027': 1 };
  ArcHub.open('cards');
  await new Promise(r => setTimeout(r, 300));
  CardGame.setView('shop');
});
await wait(200);


const wait2 = ms => frame().evaluate(m => new Promise(r => setTimeout(r, m)), ms);
const r1 = await frame().evaluate(async () => {
  CardGame.setView('book');
  await new Promise(r => setTimeout(r, 200));
  CardGame.view3d('Y1-03-027');
  await new Promise(r => setTimeout(r, 600));
  const stage = document.getElementById('cgStage'), cv = stage.querySelector('canvas.cg-holo');
  const card = document.getElementById('cgViewCard');
  return { ok: CardHolo.ok(), canvas: !!cv, holo: stage.classList.contains('is-holo'),
    hidden: getComputedStyle(card).visibility, w: cv && cv.width, h: cv && cv.height,
    back: !!document.getElementById('cgBackBtn') };
});
ok('有 WebGL2', r1.ok, JSON.stringify(r1));
ok('光效畫在 canvas 上,原本的卡藏起來', r1.canvas && r1.holo && r1.hidden === 'hidden', JSON.stringify(r1));
ok('canvas 有大小', r1.w > 100 && r1.h > 100, JSON.stringify(r1));
ok('有「看背面」按鈕', r1.back);

const shot = async name => {
  if (!process.env.SHOT_DIR) return;
  const el = await frame().$('#cgStage');
  await el.screenshot({ path: `${process.env.SHOT_DIR}/${name}.png` });
};
await shot('holo-flat');
const lit = await frame().evaluate(() => new Promise(res => requestAnimationFrame(() => {
  /* 跟光效同一格畫面裡讀,畫面還沒送出去前緩衝區還在 */
  const cv = document.querySelector('canvas.cg-holo'), gl = cv.getContext('webgl2');
  const d = new Uint8Array(cv.width * cv.height * 4);
  gl.readPixels(0, 0, cv.width, cv.height, gl.RGBA, gl.UNSIGNED_BYTE, d);
  let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 0) n++;
  res(n / (cv.width * cv.height));
})));
ok('canvas 上真的畫出卡片(不是空白)', lit > 0.3, lit.toFixed(2));

const turn = await frame().evaluate(async () => {
  const v = CardGame.viewing, card = document.getElementById('cgViewCard');
  const flat = card.classList.contains('is-b');
  v.holo.turn(12);
  await new Promise(r => setTimeout(r, 900));
  const tilted = card.classList.contains('is-b'), ang = v.holo.angle;
  const label = document.getElementById('cgFormBtn').textContent;
  return { flat, tilted, ang, label };
});
ok('傳說:平放是第一型態,轉 12° 換成第二型態', !turn.flat && turn.tilted, JSON.stringify(turn));
ok('按鈕跟著改成看第一型態', /動作前/.test(turn.label), turn.label);
await shot('holo-turned');
const back = await frame().evaluate(async () => {
  const v = CardGame.viewing, card = document.getElementById('cgViewCard');
  v.holo.turn(0);
  await new Promise(r => setTimeout(r, 900));
  const again = card.classList.contains('is-b');
  document.getElementById('cgFormBtn').click();
  await new Promise(r => setTimeout(r, 300));
  const forced = card.classList.contains('is-b');
  document.getElementById('cgBackBtn').click();
  await new Promise(r => setTimeout(r, 900));
  const label = document.getElementById('cgBackBtn').textContent, flipped = v.holo.flipped;
  return { again, forced, label, flipped };
});
ok('轉回來換回第一型態', !back.again, JSON.stringify(back));
ok('按鈕固定看第二型態', back.forced);
ok('看背面:翻過去、按鈕變「看正面」', back.flipped && back.label === '看正面', JSON.stringify(back));
await shot('holo-back');

const closed = await frame().evaluate(async () => {
  CardGame.closeViewer();
  await new Promise(r => setTimeout(r, 100));
  return { canvas: document.querySelectorAll('canvas.cg-holo').length, layer: !!document.querySelector('.cg-layer') };
});
ok('關掉之後 canvas 拿掉', closed.canvas === 0 && !closed.layer, JSON.stringify(closed));

const ur = await frame().evaluate(async () => {
  CardGame.view3d('Y1-03-030');
  await new Promise(r => setTimeout(r, 300));
  const v = CardGame.viewing, card = document.getElementById('cgViewCard');
  v.holo.turn(10);
  await new Promise(r => setTimeout(r, 900));
  const at10 = card.classList.contains('is-b');
  v.holo.turn(20);
  await new Promise(r => setTimeout(r, 900));
  const at20 = card.classList.contains('is-b');
  return { at10, at20 };
});
ok('神話:10° 還沒變、20° 變身(一半的角度 15°)', !ur.at10 && ur.at20, JSON.stringify(ur));
await shot('holo-ur');

const fb = await frame().evaluate(async () => {
  CardGame.closeViewer();
  CardHolo.disabled = true;
  CardGame.view3d('Y1-03-027');
  await new Promise(r => setTimeout(r, 200));
  const res = { canvas: !!document.querySelector('canvas.cg-holo'), vis: getComputedStyle(document.getElementById('cgViewCard')).visibility,
    back: !!document.getElementById('cgBackBtn') };
  CardGame.closeViewer();
  CardHolo.disabled = false;
  return res;
});
ok('沒有 WebGL2:退回 CSS 版、沒有「看背面」', !fb.canvas && fb.vis === 'visible' && !fb.back, JSON.stringify(fb));

await page.evaluate(() => StudentPreview.setDevice('phone'));
await page.waitForTimeout(1200);
const phone = await frame().evaluate(async () => {
  CardGame.view3d('Y1-03-027');
  await new Promise(r => setTimeout(r, 600));
  const cv = document.querySelector('canvas.cg-holo');
  return { overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth, w: cv && cv.getBoundingClientRect().width };
});
ok('手機:沒有水平捲動,卡片放得下', phone.overflow <= 1 && phone.w > 150, JSON.stringify(phone));
await shot('holo-phone');

await close();
process.exit(report('卡牌光效', lines, errors) ? 0 : 1);
