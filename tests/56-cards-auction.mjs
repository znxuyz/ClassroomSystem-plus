/* ============================================
   卡牌商店 · 拍賣(學生端畫面,js/arcade/09b-cards-shop.js)
   ────────────────────────────────────────────
   學生模擬裡用示範伺服器跑:
   1. 只有神話/隱藏卡可以拍賣;起標價至少是收購價;上架後卡鎖住;沒人出價可以下架
   2. 拍賣場:倒數、最高出價、最少要出多少;點數不夠按鈕變灰
   3. 出價:先寫清楚會凍結、被超過會退回;出價後點數凍結、「我出過價的」出現
   4. 一小時內結束的拍賣出價會延長
   5. 三種寬度沒有水平捲動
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
  /* 商店測試固定用 Y1-03(本月新包)和 Y1-02,跟現在幾月無關(真正的時程在 54-cards-ui 測) */
  CardDemo.packs = () => [{ code: 'Y1-03', n: 3, isNew: true, closesAt: Date.now() + 66 * 864e5 },
    { code: 'Y1-02', n: 2, isNew: false, closesAt: Date.now() + 38 * 864e5 }];
  CardDemo.owned = { 'Y1-03-001': 3, 'Y1-03-013': 1, 'Y1-03-030': 1, 'Y1-03-027': 1 };
  ArcHub.open('cards');
  await new Promise(r => setTimeout(r, 300));
  CardGame.setView('shop');
});
await wait(200);


await frame().evaluate(() => CardGame.setShopTab('auction'));
await wait(400);

/* ---------- 自己拍賣 ---------- */
const mine = await frame().evaluate(async () => {
  CardGame.pickToAuction();
  const choices = [...document.querySelectorAll('.cg-layer .cg-pick-grid .cg-slot')].map(b => b.querySelector('.cg-sr').textContent);
  CardGame._pick('Y1-03-030');
  const start = document.getElementById('cgStart');
  const min = start.min;
  start.value = 10;
  document.querySelector('.cg-layer .cg-ask-foot .btn-accent').click();
  await new Promise(r => setTimeout(r, 200));
  const stillOpen = !!document.querySelector('.cg-layer #cgStart');
  start.value = 25;
  document.querySelector('.cg-layer .cg-ask-foot .btn-accent').click();
  await new Promise(r => setTimeout(r, 400));
  const rows = document.querySelectorAll('.cg-mine .cg-listing').length;
  const locked = CardGame.lockedOf('Y1-03-030');
  const info = document.querySelector('.cg-mine .cg-listing-info').textContent;
  const add = document.querySelector('.cg-mine-head .btn-accent');
  return { choices, min, stillOpen, rows, locked, info, addDisabled: add.disabled, addLabel: add.textContent.trim() };
});
ok('只有神話和隱藏卡可以選', mine.choices.join() === 'Y1-03-030', mine.choices.join());
ok('神話起標至少 20 點', mine.min === '20', mine.min);
ok('起標價太低不送出', mine.stillOpen);
ok('開始拍賣:出現在我的拍賣、卡鎖住、寫出還剩幾天', mine.rows === 1 && mine.locked === 1 && /還剩 9 天|還剩 10 天/.test(mine.info) && /起標 25 點/.test(mine.info), JSON.stringify(mine));
ok('沒有別的神話了:按鈕變灰', mine.addDisabled && mine.addLabel === '沒有神話或隱藏卡', mine.addLabel);

const cancel = await frame().evaluate(async () => {
  document.querySelector('.cg-mine .cg-listing .btn-ghost').click();
  await new Promise(r => setTimeout(r, 400));
  return { rows: document.querySelectorAll('.cg-mine .cg-listing').length, locked: CardGame.lockedOf('Y1-03-030') };
});
ok('沒人出價可以下架,卡解鎖', cancel.rows === 0 && cancel.locked === 0, JSON.stringify(cancel));

/* ---------- 拍賣場 ---------- */
const market = await frame().evaluate(async () => {
  const rows = [...document.querySelectorAll('.cg-market .cg-listing')].map(r => ({
    txt: r.textContent.replace(/\s+/g, ' '), soon: !!r.querySelector('.cg-soon'),
    btn: r.querySelector('.btn') && { t: r.querySelector('.btn').textContent.trim(), dis: r.querySelector('.btn').disabled } }));
  return rows;
});
ok('拍賣場有兩筆', market.length === 2, String(market.length));
ok('寫出最高出價與出價次數', /最高 34 點 · 3 次出價/.test(market[0].txt), market[0].txt);
ok('還沒有人出價的寫起標價', /起標 30 點 · 還沒有人出價/.test(market[1].txt), market[1].txt);
ok('一小時內結束的倒數用分鐘、標出來', market[1].soon && /還剩 4\d 分鐘/.test(market[1].txt), market[1].txt);

const poor = await frame().evaluate(async () => {
  const keep = CardDemo.spent; CardDemo.spent = 80; await CardGame.load(true);
  const b = document.querySelector('.cg-market .cg-listing .btn');
  const res = { t: b.textContent.trim(), dis: b.disabled };
  CardDemo.spent = keep; await CardGame.load(true);
  return res;
});
ok('點數不夠:按鈕變灰、寫還差幾點', poor.dis && poor.t === '還差 15 點', JSON.stringify(poor));

const bid = await frame().evaluate(async () => {
  const before = CardGame.st.balance;
  CardGame.askBid('d-a1');
  const body = document.querySelector('.cg-layer .cg-ask-body').textContent;
  const inp = document.getElementById('cgBid');
  const def = inp.value;
  inp.value = 30;
  document.querySelector('.cg-layer .cg-ask-foot .btn-accent').click();
  await new Promise(r => setTimeout(r, 200));
  const stillOpen = !!document.querySelector('.cg-layer #cgBid');
  inp.value = 40;
  document.querySelector('.cg-layer .cg-ask-foot .btn-accent').click();
  await new Promise(r => setTimeout(r, 500));
  const sec = [...document.querySelectorAll('.cg-mine')].find(s => s.textContent.includes('我出過價的'));
  const row = [...document.querySelectorAll('.cg-market .cg-listing')][0];
  return { body, def, stillOpen, spent: before - CardGame.st.balance, sec: sec && sec.textContent.replace(/\s+/g, ' '),
    top: row.textContent.includes('你是最高出價'), btn: !!row.querySelector('.btn') };
});
ok('出價前寫清楚:至少多少、會凍結、被超過會退回', /至少要出 35 點/.test(bid.body) && /凍結/.test(bid.body) && /退回/.test(bid.body), bid.body);
ok('預設填最少要出的價', bid.def === '35', bid.def);
ok('出太低不送出', bid.stillOpen);
ok('出價後點數凍結 40', bid.spent === 40, String(bid.spent));
ok('「我出過價的」寫出凍結點數與我是最高出價', bid.sec && /凍結 40 點/.test(bid.sec) && /你是最高出價/.test(bid.sec), bid.sec);
ok('已經是最高出價:拍賣場那一筆沒有出價按鈕', bid.top && !bid.btn, JSON.stringify(bid));

const ext = await frame().evaluate(async () => {
  CardGame.askBid('d-a2');
  document.querySelector('.cg-layer .cg-ask-foot .btn-accent').click();
  await new Promise(r => setTimeout(r, 500));
  return [...document.querySelectorAll('.toast, #toast')].map(t => t.textContent).join(' ');
});
ok('最後 10 分鐘出價會延長(示範的那筆剩 47 分,不會延長)', !/延長/.test(ext), ext);

const widths = {};
for (const w of [390, 1024, 1440]) {
  await page.setViewportSize({ width: w, height: 900 });
  await page.waitForTimeout(300);
  widths[w] = await frame().evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  await page.screenshot({ path: process.env.SHOT_DIR ? `${process.env.SHOT_DIR}/auction-${w}.png` : '/dev/null' }).catch(() => {});
}
ok('沒有水平捲動(390 / 1024 / 1440)', Object.values(widths).every(v => v <= 1), JSON.stringify(widths));

await close();
process.exit(report('卡牌商店 · 拍賣', lines, errors) ? 0 : 1);
