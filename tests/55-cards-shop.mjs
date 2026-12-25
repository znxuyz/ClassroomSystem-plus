/* ============================================
   卡牌商店(學生端畫面,js/arcade/09b-cards-shop.js)
   ────────────────────────────────────────────
   學生模擬裡用示範伺服器跑:
   1. 收購:只看重複的;賣到最後一張會提醒;賣掉點數增加
   2. 販售:神話/隱藏不在可選清單;價錢超出範圍不送;上架後圖鑑標「上架中」;
      買別人的卡;下架後解鎖
   3. 交換:有對方想要的卡才有按鈕;差兩級以上要確認;換到卡;
      自己放一張(選想換的最多 3 種),放了之後按鈕變灰
   4. 三種寬度沒有水平捲動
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

/* ---------- 收購 ---------- */
const bb = await frame().evaluate(async () => {
  const dupes = document.querySelectorAll('.cg-shop .cg-book-grid .cg-slot').length;
  CardGame.askBuyback('Y1-03-001');
  const q = document.getElementById('cgQty');
  const def = q.value;
  q.value = 3; q.dispatchEvent(new Event('input'));
  const warn3 = !document.getElementById('cgQtyWarn').hidden;
  const sum = document.getElementById('cgQtySum').textContent;
  q.value = 2; q.dispatchEvent(new Event('input'));
  const warn2 = !document.getElementById('cgQtyWarn').hidden;
  document.getElementById('cgAskOk').click();
  await new Promise(r => setTimeout(r, 300));
  return { dupes, def, warn3, warn2, sum, count: CardGame.count('Y1-03-001'), bal: CardGame.st.balance };
});
ok('收購:只看重複的卡(預設)', bb.dupes === 1, String(bb.dupes));
ok('預設留一張(3 張預設賣 2)', bb.def === '2', bb.def);
ok('賣到最後一張會提醒,沒賣光不提醒', bb.warn3 && !bb.warn2, JSON.stringify(bb));
ok('寫出可以拿到幾點', bb.sum === '可以拿到 3 點', bb.sum);
ok('賣掉之後:剩 1 張、點數 +2', bb.count === 1 && bb.bal === 102, JSON.stringify(bb));

/* ---------- 販售 ---------- */
const sale = await frame().evaluate(async () => {
  CardGame.setShopTab('sale');
  await new Promise(r => setTimeout(r, 300));
  const market = document.querySelectorAll('.cg-market .cg-listing').length;
  CardGame.pickToSell();
  const choices = [...document.querySelectorAll('.cg-layer .cg-pick-grid .cg-slot')].map(b => b.querySelector('.cg-sr').textContent);
  CardGame._pick('Y1-03-027');
  const price = document.getElementById('cgPrice');
  const range = [price.min, price.max];
  price.value = 30;
  document.querySelector('.cg-layer .cg-ask-foot .btn-accent').click();
  await new Promise(r => setTimeout(r, 200));
  const stillOpen = !!document.querySelector('.cg-layer #cgPrice');
  price.value = 12;
  document.querySelector('.cg-layer .cg-ask-foot .btn-accent').click();
  await new Promise(r => setTimeout(r, 400));
  const mine = document.querySelectorAll('.cg-mine .cg-listing').length;
  const locked = CardGame.lockedOf('Y1-03-027');
  CardGame.setView('book');
  await new Promise(r => setTimeout(r, 100));
  const badge = !!document.querySelector('.cg-book-grid .cg-card-lock');
  CardGame.setView('shop');
  await new Promise(r => setTimeout(r, 200));
  return { market, choices, range, stillOpen, mine, locked, badge };
});
ok('看得到別人在賣的卡', sale.market === 3, String(sale.market));
ok('神話不在可以定價賣的清單裡', !sale.choices.includes('Y1-03-030') && sale.choices.includes('Y1-03-027'), sale.choices.join(','));
ok('傳說的價錢範圍 4～24', sale.range.join('-') === '4-24', sale.range.join('-'));
ok('價錢超出範圍不送出', sale.stillOpen);
ok('上架後出現在我的上架,卡鎖住', sale.mine === 1 && sale.locked === 1, JSON.stringify(sale));
ok('圖鑑上標「上架中」', sale.badge);

const buy = await frame().evaluate(async () => {
  const before = CardGame.st.balance;
  CardGame.buy('d-s2');
  await new Promise(r => setTimeout(r, 100));
  const txt = document.querySelector('.cg-layer .cg-ask-body').textContent;
  CardGame._confirm(true);
  await new Promise(r => setTimeout(r, 500));
  return { txt, got: CardGame.count('Y1-03-013'), spent: before - CardGame.st.balance,
    left: document.querySelectorAll('.cg-market .cg-listing').length };
});
ok('買之前先確認價錢', /2 點/.test(buy.txt), buy.txt);
ok('買到了:多一張、扣 2 點、那一筆從架上消失', buy.got === 2 && buy.spent === 2 && buy.left === 2, JSON.stringify(buy));

const cancel = await frame().evaluate(async () => {
  document.querySelector('.cg-mine .cg-listing .btn-ghost').click();
  await new Promise(r => setTimeout(r, 400));
  return { mine: document.querySelectorAll('.cg-mine .cg-listing').length, locked: CardGame.lockedOf('Y1-03-027') };
});
ok('下架:卡解鎖', cancel.mine === 0 && cancel.locked === 0, JSON.stringify(cancel));

/* ---------- 交換 ---------- */
const tr = await frame().evaluate(async () => {
  CardGame.setShopTab('trade');
  await new Promise(r => setTimeout(r, 300));
  const rows = [...document.querySelectorAll('.cg-market .cg-listing')].map(r => ({
    acts: [...r.querySelectorAll('.cg-listing-acts .btn')].map(b => ({ t: b.textContent.trim(), dis: b.disabled })) }));
  CardGame.accept('d-t1', 'Y1-03-001');
  await new Promise(r => setTimeout(r, 100));
  const warn = (document.querySelector('.cg-layer .cg-ask-warn') || {}).textContent || '';
  const okLabel = document.querySelector('.cg-layer .cg-ask-foot .btn-accent').textContent;
  CardGame._confirm(true);
  await new Promise(r => setTimeout(r, 500));
  return { rows, warn, okLabel, got: CardGame.count('Y1-03-028'), gave: CardGame.count('Y1-03-001') };
});
ok('只有我手上有的、對方想要的卡才有按鈕(對方想要 002 我沒有,就沒有那顆)',
  tr.rows.length === 2 && tr.rows[0].acts.map(a => a.t).join() === '用「示範卡 001」換,用「示範卡 013」換'
  && tr.rows[1].acts.map(a => a.t).join() === '用「示範卡 027」換', JSON.stringify(tr.rows));
const none = await frame().evaluate(async () => {
  CardDemo.owned['Y1-03-027'] = 0; await CardGame.load(true);
  CardGame.onlyCan = false; CardGame.redraw();
  const row = [...document.querySelectorAll('.cg-market .cg-listing')].find(r => r.textContent.includes('示範卡 005'));
  const b = row && row.querySelector('.cg-listing-acts .btn');
  const res = b ? { t: b.textContent.trim(), dis: b.disabled } : null;
  CardDemo.owned['Y1-03-027'] = 1; await CardGame.load(true);
  return res;
});
ok('沒有對方想要的卡:按鈕是灰的', none && none.dis && none.t === '你沒有對方想要的', JSON.stringify(none));
ok('差兩級以上:先提醒,按鈕寫「我確定要換」', /兩個等級/.test(tr.warn) && tr.okLabel === '我確定要換', tr.warn + ' / ' + tr.okLabel);
ok('換到卡、給出去的少一張', tr.got === 1 && tr.gave === 0, JSON.stringify(tr));

const mk = await frame().evaluate(async () => {
  CardGame.pickToTrade();
  CardGame._pick('Y1-03-013');
  await new Promise(r => setTimeout(r, 100));
  const layer = CardGame.layer, grid = document.getElementById('cgWantGrid'), slot = grid.querySelector('.cg-slot');
  ['Y1-03-002', 'Y1-03-003', 'Y1-03-004', 'Y1-03-005'].forEach(c => CardGame.toggleWant(c));
  const picked = document.querySelectorAll('.cg-layer .cg-slot.is-picked').length;
  /* 以前每點一張就整個對話框重開(會閃);現在浮層、格子、每一格都是同一個 */
  const same = CardGame.layer === layer && document.getElementById('cgWantGrid') === grid && grid.querySelector('.cg-slot') === slot;
  const sum = document.querySelectorAll('#cgWantSum .cg-want-pill').length;
  const badge = getComputedStyle(document.querySelector('.cg-layer .cg-slot.is-picked .cg-picked')).display !== 'none';
  document.querySelector('.cg-layer .cg-ask-foot .btn-accent').click();
  await new Promise(r => setTimeout(r, 400));
  const add = document.querySelector('.cg-mine-head .btn-accent');
  return { picked, mine: document.querySelectorAll('.cg-mine .cg-listing').length, wants: document.querySelectorAll('.cg-mine .cg-want').length,
    full: add.disabled, label: add.textContent.trim(), same, sum, badge };
});
ok('想換的最多選 3 種', mk.picked === 3, String(mk.picked));
ok('選卡不會整個重開(不閃):浮層、格子都還是同一個', mk.same, JSON.stringify(mk));
ok('選到的卡有「✓ 已選擇」,下面列出已選的卡', mk.badge && mk.sum === 3, JSON.stringify(mk));
ok('放進交換區,寫出想換的卡', mk.mine === 1 && mk.wants === 3, JSON.stringify(mk));
ok('一次只能放一張', mk.full && mk.label === '一次只能放一張', mk.label);

const widths = {};
for (const w of [390, 1024, 1440]) {
  await page.setViewportSize({ width: w, height: 900 });
  await page.waitForTimeout(300);
  widths[w] = await frame().evaluate(async () => {
    const out = {};
    for (const k of ['buyback', 'sale', 'trade', 'auction']) {
      CardGame.setShopTab(k);
      await new Promise(r => setTimeout(r, 150));
      out[k] = document.documentElement.scrollWidth - document.documentElement.clientWidth;
    }
    return out;
  });
}
ok('沒有水平捲動(390 / 1024 / 1440)', Object.values(widths).every(x => Object.values(x).every(v => v <= 1)), JSON.stringify(widths));

await close();
process.exit(report('卡牌商店', lines, errors) ? 0 : 1);
