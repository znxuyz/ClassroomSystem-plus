/* ============================================
   卡牌交易紀錄(老師端,js/feature-card-deals.js)
   ────────────────────────────────────────────
   卡牌伺服器換成假的:
   1. 卡牌收藏沒開:不出現;開了才出現
   2. 列出最新 10 筆,自己班的學生用座號與名字、別班的寫班級
   3. 「再看 10 筆」帶著最後一筆往前翻;選學生、選種類會重新讀
   4. 撤銷:先確認(講清楚卡與點數怎麼退、可能變負),成功後劃掉;伺服器拒絕就照實說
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
  state.arcade = { enabled: true, price: 100, prices: { cards: 0 }, off: {}, cards: { single: 5, ten: 45 } };
  window.isCloudMode = () => true;
  CardGame.loadInfo = async () => ({});
  const s = state.students;
  /* 假的伺服器:23 筆,新的在前 */
  const all = [];
  for (let i = 0; i < 23; i++) {
    const k = ['sale', 'buyback', 'trade', 'auction'][i % 4];
    all.push({ id: 'd' + String(100 - i), kind: k, at: 1e12 - i * 6e4, revoked: 0, card: 'Y1-01-027', card2: k === 'trade' ? 'Y1-01-001' : null,
      n: k === 'buyback' ? 2 : 1, price: k === 'trade' ? 0 : 20,
      a: { sid: String(s[0].id), name: '伺服器名', className: '601', mine: true },
      b: k === 'buyback' ? null : { sid: 's9', name: '小美', className: '602', mine: false } });
  }
  window.__calls = [];
  window.__refuse = null;
  CardDeals.req = async (path, body) => {
    window.__calls.push({ path, body });
    if (path === '/v1/teacher/revoke') {
      if (window.__refuse) throw new Error(window.__refuse);
      return { id: body.id, revoked: Date.now() };
    }
    const q = new URLSearchParams(path.split('?')[1]);
    let l = all.filter(d => !q.get('kind') || d.kind === q.get('kind'));
    if (q.get('before')) l = l.filter(d => d.at < Number(q.get('before')));
    const n = Number(q.get('limit'));
    return { list: l.slice(0, n), more: l.length > n };
  };
  window.__confirmText = '';
  window.confirm = t => { window.__confirmText = t; return true; };
  showApp();
  navGoItem('settings', 'settings', 'setFeature');
});
await page.waitForTimeout(600);

const off = await page.evaluate(() => document.getElementById('cardDealsPanel').hidden);
ok('卡牌收藏沒開:交易紀錄不出現', off);

await page.evaluate(() => { state.arcade.off = { cards: false }; renderArcadeSettings(); });
await page.waitForTimeout(400);
const first = await page.evaluate(() => ({
  hidden: document.getElementById('cardDealsPanel').hidden,
  rows: document.querySelectorAll('.cd-row').length,
  text: [...document.querySelectorAll('.cd-row .cd-text')].map(x => x.textContent),
  more: !!document.querySelector('.cd-more'),
  path: window.__calls[0] && window.__calls[0].path
}));
ok('開了就出現,預設最新 10 筆', !first.hidden && first.rows === 10, JSON.stringify(first.rows));
const me = await page.evaluate(() => (state.students[0].seatNumber ? state.students[0].seatNumber + ' ' : '') + state.students[0].name);
ok('自己班用名單上的名字、別班寫班級', first.text[0].includes(me) && first.text[0].includes('602 小美') && !first.text[0].includes('伺服器名'), first.text[0]);
ok('四種寫法:賣給、賣給系統、換、標下', /賣給 602/.test(first.text[0]) && /2 張.*賣給系統/.test(first.text[1])
  && /換 602 小美 的/.test(first.text[2]) && /標下/.test(first.text[3]), first.text.slice(0, 4).join(' | '));
ok('有更多就有「再看 10 筆」', first.more);

const more = await page.evaluate(async () => {
  document.querySelector('.cd-more').click();
  await new Promise(r => setTimeout(r, 300));
  const c = window.__calls[window.__calls.length - 1].path;
  document.querySelector('.cd-more').click();
  await new Promise(r => setTimeout(r, 300));
  return { rows: document.querySelectorAll('.cd-row').length, path: c, more: !!document.querySelector('.cd-more') };
});
ok('往前翻帶著最後一筆', /before=/.test(more.path) && /beforeId=d91/.test(more.path), more.path);
ok('翻到底:23 筆,按鈕不見', more.rows === 23 && !more.more, JSON.stringify(more));

const filt = await page.evaluate(async () => {
  const sel = document.querySelectorAll('.cd-bar select');
  sel[1].value = 'trade'; sel[1].dispatchEvent(new Event('change'));
  await new Promise(r => setTimeout(r, 300));
  const p = window.__calls[window.__calls.length - 1].path;
  const rows = document.querySelectorAll('.cd-row').length;
  const s2 = document.querySelectorAll('.cd-bar select');
  s2[0].value = s2[0].options[1].value; s2[0].dispatchEvent(new Event('change'));
  await new Promise(r => setTimeout(r, 300));
  return { p, rows, p2: window.__calls[window.__calls.length - 1].path };
});
ok('選種類:只讀那一種', /kind=trade/.test(filt.p) && filt.rows === 6, JSON.stringify(filt));
ok('選學生:帶學號', /sid=/.test(filt.p2) && /kind=trade/.test(filt.p2), filt.p2);

const rv = await page.evaluate(async () => {
  const s = document.querySelectorAll('.cd-bar select');
  s[0].value = ''; s[0].dispatchEvent(new Event('change'));
  await new Promise(r => setTimeout(r, 200));
  s[1].value = ''; s[1].dispatchEvent(new Event('change'));
  await new Promise(r => setTimeout(r, 300));
  document.querySelector('.cd-row .cd-undo').click();
  await new Promise(r => setTimeout(r, 300));
  const row = document.querySelector('.cd-row');
  const out = { txt: window.__confirmText, revoked: row.classList.contains('is-revoked'), done: row.textContent.includes('已撤銷'),
    body: window.__calls[window.__calls.length - 1].body };
  window.__refuse = '卡已經不在對方手上了';
  document.querySelectorAll('.cd-row')[1].querySelector('.cd-undo').click();
  await new Promise(r => setTimeout(r, 300));
  out.toast = [...document.querySelectorAll('.toast, #toast')].map(t => t.textContent).join(' ');
  out.second = document.querySelectorAll('.cd-row')[1].classList.contains('is-revoked');
  return out;
});
ok('撤銷前講清楚卡與點數怎麼退、可能變負', /回到 .* 手上/.test(rv.txt) && /20 點/.test(rv.txt) && /負/.test(rv.txt), rv.txt);
ok('送出那一筆的編號', rv.body && rv.body.id === 'd100', JSON.stringify(rv.body));
ok('撤銷後劃掉、寫「已撤銷」', rv.revoked && rv.done);
ok('伺服器拒絕:照實說,沒有劃掉', /不在對方手上/.test(rv.toast) && !rv.second, rv.toast);

const widths = {};
for (const w of [390, 1024, 1440]) {
  await page.setViewportSize({ width: w, height: 900 });
  await page.waitForTimeout(300);
  widths[w] = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  if (process.env.SHOT_DIR) await page.locator('#cardDealsPanel').screenshot({ path: `${process.env.SHOT_DIR}/deals-${w}.png` });
}
ok('沒有水平捲動(390 / 1024 / 1440)', Object.values(widths).every(v => v <= 1), JSON.stringify(widths));

await close();
process.exit(report('卡牌交易紀錄', lines, errors) ? 0 : 1);
