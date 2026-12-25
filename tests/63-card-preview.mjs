/* ============================================
   卡包總覽(老師端,js/feature-card-preview.js)
   ────────────────────────────────────────────
   卡牌伺服器換成假的:
   1. 卡牌收藏沒開:不出現;開了才出現,照開包順序列 24 包和幾月開
   2. 選一包:31 張都列出來,卡名、等級對;隱藏卡的名字看得到;要圖時帶 as=teacher
   3. 傳說、神話、隱藏可以切 B 圖,普通卡沒有這顆鈕;沒有圖的寫「沒有圖」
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
  state.arcade = { enabled: true, price: 100, prices: { cards: 0 }, off: {}, cards: { single: 5, ten: 45 } };
  window.isCloudMode = () => true;
  CardGame.loadInfo = async () => ({});
  CardDeals.base = () => 'https://cards.test';
  CardDeals.load = async () => {};
  const T = (y, m) => Date.UTC(y, m - 1, 1) - 8 * 3600e3;
  const order = ['Y1-01', 'Y1-04', 'Y1-02', 'Y1-03'];
  for (let y = 1; y <= 2; y++) for (let m = 1; m <= 12; m++) {
    const c = `Y${y}-${String(m).padStart(2, '0')}`;
    if (!order.includes(c)) order.push(c);
  }
  window.__calls = [];
  CardDeals.req = async path => {
    window.__calls.push(path);
    if (path.startsWith('/v1/teacher/packs')) return { packs: order.map((code, i) => ({
      code, opensAt: T(2026 + Math.floor((11 + i) / 12), (11 + i) % 12 + 1), closesAt: T(2027 + Math.floor((i + 2) / 12), (i + 2) % 12 + 1),
      ready: code !== 'Y2-12', open: i === 0 })) };
    const code = /\/v1\/pack\/(Y\d-\d\d)/.exec(path)[1];
    const cards = {};
    for (let i = 1; i <= 30; i++) cards[String(i).padStart(3, '0')] = { name: `${code} 卡${i}` };
    cards.X = { tier: 'H', name: '秘密小獸' };
    return { code, name: code === 'Y1-01' ? '生肖瑞獸' : '某包', style: 'Q版', ver: 1, cards };
  };
  window.__art = [];
  Cloud.auth = { currentUser: { getIdToken: async () => 'tok' } };
  const realFetch = window.fetch;
  window.fetch = async (u, o) => {
    if (String(u).startsWith('https://cards.test/v1/art/')) {
      window.__art.push(String(u));
      if (/\/002\?/.test(u)) return new Response('', { status: 404 });
      return new Response(new Blob(['x'], { type: 'image/webp' }));
    }
    return realFetch(u, o);
  };
  showApp();
  navGoItem('settings', 'settings', 'setFeature');
});
await page.waitForTimeout(600);

ok('卡牌收藏沒開:卡包總覽不出現', await page.evaluate(() => document.getElementById('cardPreviewPanel').hidden));

await page.evaluate(() => { state.arcade.off = { cards: false }; renderArcadeSettings(); });
await page.waitForTimeout(500);
const list = await page.evaluate(() => {
  const o = [...document.querySelectorAll('#cardPreviewBoard select option')].map(x => x.textContent);
  return { hidden: document.getElementById('cardPreviewPanel').hidden, o, sched: window.__calls.find(p => p.startsWith('/v1/teacher/packs')) };
});
ok('開了就出現,24 包照開包順序', !list.hidden && list.o.length === 25 && /^Y1-01/.test(list.o[1]) && /^Y1-04/.test(list.o[2]), list.o.slice(0, 3).join(' | '));
ok('寫出開放中、幾月開、圖還沒準備好', /開放中/.test(list.o[1]) && /2027-01 開/.test(list.o[2]) && list.o.some(t => /Y2-12.*還沒準備好/.test(t)), list.o[2]);
ok('時程帶班級', /classId=/.test(list.sched || ''), list.sched);

const one = await page.evaluate(async () => {
  const s = document.querySelector('#cardPreviewBoard select');
  s.value = 'Y1-01'; s.dispatchEvent(new Event('change'));
  await new Promise(r => setTimeout(r, 800));
  const cards = [...document.querySelectorAll('.cpv-card')];
  return {
    n: cards.length,
    first: cards[0].querySelector('.cpv-name').textContent, tier0: cards[0].querySelector('.cpv-tier').textContent,
    x: cards[30].querySelector('.cpv-name').textContent, xt: cards[30].querySelector('.cpv-tier').textContent,
    flips: cards.map(c => !!c.querySelector('.cpv-flip')),
    imgs: document.querySelectorAll('.cpv-card img').length,
    empty: cards[1].querySelector('.cpv-pic').textContent.trim(),
    art: window.__art.slice(), pack: window.__calls.filter(p => p.startsWith('/v1/pack/Y1-01')).pop()
  };
});
ok('31 張都列出來,卡名與等級對', one.n === 31 && one.first === 'Y1-01 卡1' && one.tier0 === '普通', `${one.n} ${one.first} ${one.tier0}`);
ok('隱藏卡的名字看得到', one.x === '秘密小獸' && one.xt === '隱藏', one.x);
ok('卡包資料與卡圖都帶 as=teacher', /as=teacher/.test(one.pack) && one.art.length === 31 && one.art.every(u => /as=teacher/.test(u) && /classId=/.test(u)), one.art[30]);
ok('圖放上去了;沒有圖的寫「沒有圖」', one.imgs === 30 && one.empty === '沒有圖', `${one.imgs} ${one.empty}`);
ok('只有傳說、神話、隱藏有「看 B 圖」', one.flips.filter(Boolean).length === 5 && one.flips[26] && one.flips[30] && !one.flips[25], one.flips.map(f => f ? 1 : 0).join(''));

const flip = await page.evaluate(async () => {
  document.querySelector('.cpv-card[data-no="027"] .cpv-flip').click();
  await new Promise(r => setTimeout(r, 300));
  const b = document.querySelector('.cpv-card[data-no="027"]');
  return { last: window.__art[window.__art.length - 1], label: b.querySelector('.cpv-flip').textContent, img: !!b.querySelector('img') };
});
ok('切 B 圖:要 027b,按鈕變「看 A 圖」', /\/027b\?/.test(flip.last) && flip.label === '看 A 圖' && flip.img, JSON.stringify(flip));

const widths = {};
for (const w of [390, 1024, 1440]) {
  await page.setViewportSize({ width: w, height: 900 });
  await page.waitForTimeout(300);
  widths[w] = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  if (process.env.SHOT_DIR) await page.locator('#cardPreviewPanel').screenshot({ path: `${process.env.SHOT_DIR}/preview-${w}.png` });
}
ok('沒有水平捲動(390 / 1024 / 1440)', Object.values(widths).every(v => v <= 1), JSON.stringify(widths));

await close();
process.exit(report('卡包總覽', lines, errors) ? 0 : 1);
