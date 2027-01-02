/* ============================================
   卡牌收藏:蓋著的卡看不到正面、開關打開馬上換星藏場景(3.93.3,使用者 1/2 在 iPad 回報)
   ────────────────────────────────────────────
   1. 十連抽攤牌後,蓋著的卡正面整個不顯示(visibility:hidden),NEW 章也看不到;
      點一張翻開,翻到一半(30ms)NEW 還沒出來,翻完(800ms)NEW 才出來;跳過動畫後每張翻開的 NEW 都看得到。
      iPad Safari 不會把正面裡有自己 transform 的子元素(NEW 章)跟著 backface 藏起來,卡背上會露出左右顛倒的 NEW;
      Chromium 重現不出那個畫面,所以這裡檢查的是「蓋著就不顯示」這條規則本身。
   2. 3.93.3 起星藏不用開關(使用者 1/2「以星藏為主」):新班級、以前存過關閉的班級都是星藏場景;
      主題索引還沒到時是星藏等待畫面,不先閃舊場景;索引讀不到才退回舊場景。用假的索引(圖不存在也沒關係)。
============================================ */
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { loadPlaywright, report, stubCloudSrc, fixtureSrc } from './lib.mjs';

const root = new URL('..', import.meta.url).pathname;
const lines = [], errors = [];
const ok = (n, c, e) => lines.push((c ? '✓ ' : '✗ ') + n + (e !== undefined && e !== '' ? ' — ' + e : ''));
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json' };
const INDEX = [{ id: 'Y1-01', name: '生肖瑞獸', scene: 'cards/scenes/Y1-01-collection.webp', manifest: 'cards/themes/Y1-01.json' }];
const MAN = { id: 'Y1-01', name: '生肖瑞獸', layers: {}, pack: {}, scene: 'cards/scenes/Y1-01-collection.webp', bgm: {}, sfx: {} };
const srv = createServer(async (req, res) => {
  const p = decodeURIComponent(req.url.split('?')[0]);
  if (p.endsWith('/cards/themes/index.json')) { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify(INDEX)); return; }
  if (p.endsWith('/cards/themes/Y1-01.json')) { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify(MAN)); return; }
  try { const b = await readFile(join(root, p)); res.writeHead(200, { 'content-type': types[extname(p)] || 'application/octet-stream' }); res.end(b); }
  catch (e) { res.writeHead(404); res.end(); }
});
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${srv.address().port}`;
const chromium = await loadPlaywright();
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

async function student(opt, w = 1180, h = 820) {
  if (typeof opt === 'boolean') opt = { off: { cards: false, 'cards.film': !opt } };
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  page.on('pageerror', e => { if (!/Failed to fetch|NetworkError|ERR_/.test(e.message)) errors.push(e.message); });
  if (opt.slow || opt.fail) await page.route(/cards\/themes\/index\.json/, async r => { if (opt.fail) return r.fulfill({ status: 404, body: '' }); await new Promise(z => setTimeout(z, opt.slow)); r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(INDEX) }); });
  await page.goto(base + '/index.html#preview');
  await page.waitForFunction(() => typeof StudentPreviewFrame !== 'undefined' && typeof serializeState === 'function');
  await page.evaluate(stubCloudSrc + fixtureSrc);
  await page.evaluate(async off => {
    localStorage.clear();
    window.__apply(window.__fixture({ students: 4, historyPer: 1, questions: 1 }));
    state.students[0].currentPoints = 999;
    state.arcade = { enabled: true, price: 0, prices: { cards: 0 }, off, cards: { single: 5, ten: 45 } };
    StudentPreviewFrame.show({ blob: JSON.parse(JSON.stringify(serializeState())), classId: 'C1', studentId: state.students[0].id, tab: 'arcade' });
    await new Promise(r => setTimeout(r, 800)); ArcHub.open('cards');
    const now = Date.now();
    CardDemo.packs = () => [{ code: 'Y1-01', isNew: true, opensAt: now - 864e5 * 3, closesAt: now + 864e5 * 25 }];
    CardGame.st = null; CardGame.pack = 'Y1-01'; CardGame.redraw();
  }, opt.off);
  await page.waitForTimeout(opt.slow ? 300 : 1200);
  return { page, ctx };
}

/* ---------- 1. 蓋著看不到正面與 NEW ---------- */
{
  const { page, ctx } = await student({ off: { cards: false } });
  await page.evaluate(async () => {
    Object.assign(CardBench.o, { pack: 'Y1-01', no: '030', count: 10, ver: 'A', gfx: '', speed: 4, auto: true, still: false });
    await CardBench.play();
  });
  await page.waitForFunction(() => CardGame.show && CardGame.show.step === 'spread', null, { timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(600);
  const probe = () => page.evaluate(() => [...document.querySelectorAll('.cg-layer .cg-res')].map(b => {
    const n = b.querySelector('.cg-new'), f = b.querySelector('.cg-front');
    return { down: b.classList.contains('is-down'), front: getComputedStyle(f).visibility, nw: n ? getComputedStyle(n).visibility === 'visible' && +getComputedStyle(n).opacity > 0.05 : null };
  }));
  const a = await probe();
  ok('攤牌:十張都蓋著', a.length === 10 && a.every(x => x.down), JSON.stringify(a.map(x => x.down)));
  ok('蓋著的卡正面整個不顯示、NEW 看不到', a.every(x => x.front === 'hidden' && !x.nw), JSON.stringify(a));
  ok('這一抽有新卡(NEW 章真的在)', a.some(x => x.nw === false));
  const i = await page.evaluate(() => { const s = CardGame.show; const i = s.order.find(k => document.querySelector(`.cg-layer .cg-res[data-i="${k}"] .cg-new`)); if (i != null) CardGame.flipCard(i); return i; });   // 原地翻一張有 NEW 的(史詩以上也用原地翻,才看得到翻面)
  await page.waitForTimeout(30);
  const m = await probe();
  ok('翻到一半(30ms):NEW 還沒出來', i != null && m[i] && m[i].nw === false, JSON.stringify(m[i]));
  await page.waitForTimeout(800);
  const z = await probe();
  ok('翻完:正面出來、NEW 蓋上', z[i] && z[i].front === 'visible' && z[i].nw === true, JSON.stringify(z[i]));
  ok('別張還蓋著的照樣不顯示', z.filter((x, k) => k !== i).every(x => x.front === 'hidden' && !x.nw));
  await page.evaluate(() => CardGame.endShow()); await page.waitForTimeout(1200);
  const e = await probe();
  ok('跳過動畫:每張都翻開,新卡都看得到 NEW', e.every(x => !x.down && x.front === 'visible') && e.filter(x => x.nw !== null).every(x => x.nw), JSON.stringify(e));
  await ctx.close();
}

/* ---------- 1b. 全部翻開(史詩以上一張一張特寫,看完回到桌上):每張翻開的新卡都有 NEW、正面都在 ---------- */
{
  const { page, ctx } = await student({ off: { cards: false } });
  await page.evaluate(async () => {
    Object.assign(CardBench.o, { pack: 'Y1-01', no: '030', count: 10, ver: 'A', gfx: '', speed: 4, auto: true, still: false });
    await CardBench.play();
  });
  await page.waitForFunction(() => CardGame.show && CardGame.show.step === 'spread', null, { timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(600);
  await page.evaluate(() => CardGame.flipAll());
  for (let k = 0; k < 20; k++) {
    await page.waitForTimeout(400);
    const st = await page.evaluate(() => CardGame.show && CardGame.show.step);
    if (st === 'reveal') await page.evaluate(() => { const rv = document.querySelector('.cg-layer .cg-reveal'); rv.click(); rv.click(); });
    else if (st === 'summary') break;
  }
  await page.waitForTimeout(700);
  const e = await page.evaluate(() => [...document.querySelectorAll('.cg-layer .cg-res')].map(b => {
    const n = b.querySelector('.cg-new'), f = b.querySelector('.cg-front');
    return { up: b.classList.contains('is-up'), front: getComputedStyle(f).visibility, nw: n ? getComputedStyle(n).visibility === 'visible' && +getComputedStyle(n).opacity > 0.05 : null };
  }));
  ok('全部翻開:看過特寫回到桌上的卡也是正面、新卡都有 NEW', e.length === 10 && e.every(x => x.up && x.front === 'visible') && e.filter(x => x.nw !== null).every(x => x.nw), JSON.stringify(e));
  await ctx.close();
}

/* ---------- 2. 不用開關:卡牌收藏開著就是星藏 ---------- */
async function scene(opt) {
  const { page, ctx } = await student(opt);
  const st = () => page.evaluate(() => { const a = document.querySelector('.cg-app'); return a ? { film: a.dataset.film === '1', wait: a.classList.contains('is-film-wait'), scene: getComputedStyle(a).getPropertyValue('--th-scene') } : null; });
  return { page, ctx, st };
}
{
  /* 以前存過「星藏演出關著」(cards.film: true)的班級:一樣是星藏 */
  const { page, ctx, st } = await scene({ off: { cards: false, 'cards.film': true } });
  await page.waitForTimeout(600);
  const r = await st();
  ok('以前存過關閉的班級:照樣用星藏場景', r && r.film && /Y1-01-collection/.test(r.scene), JSON.stringify(r));
  const teacherRow = await page.evaluate(() => ARC_GAMES.some(g => g.id === 'cards' && g.parts && g.parts().length));
  ok('老師的功能開關裡沒有「星藏 24 個月主題演出」了', !teacherRow, '');
  ok('預設關閉清單裡也沒有它', !(await page.evaluate(() => ARCADE_DEFAULT_OFF.includes('cards.film'))));
  await ctx.close();
}
{
  /* 新班級(沒存過任何值) */
  const { page, ctx, st } = await scene({ off: { cards: false } });
  await page.waitForTimeout(600);
  const r = await st();
  ok('新班級:卡牌收藏打開就是星藏場景', r && r.film && /Y1-01-collection/.test(r.scene), JSON.stringify(r));
  await ctx.close();
}
{
  /* 主題索引慢慢來:先是星藏等待畫面,不先閃舊場景;到了換成星藏 */
  const { page, ctx, st } = await scene({ off: { cards: false }, slow: 2500 });
  const a = await st();
  ok('索引還沒到:星藏等待畫面,沒有舊場景', a && a.wait && !/scenes\/Y1-01\.webp/.test(a.scene), JSON.stringify(a));
  await page.waitForTimeout(3000);
  const b = await st();
  ok('索引到了:換成星藏場景', b && b.film && !b.wait && /Y1-01-collection/.test(b.scene), JSON.stringify(b));
  await ctx.close();
}
{
  /* 素材全部讀不到(索引 404):退回舊場景 */
  const { page, ctx, st } = await scene({ off: { cards: false }, fail: true });
  await page.waitForTimeout(800);
  const r = await st();
  ok('素材讀不到:退回原本的場景(最後的備援)', r && !r.film && !r.wait && /scenes\/Y1-01\.webp/.test(r.scene), JSON.stringify(r));
  await ctx.close();
}
/* ---------- 3. 印好的整包(3.94.0):清單有 pack.print 的月份,卡包只有一張印刷,不再疊長方形卡圖;手機直拿的按鈕與安全區 ---------- */
{
  const px = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
  const withPrint = async (w, h) => {
    const { page, ctx } = await student({ off: { cards: false } }, w, h);
    await page.route(/cards\/packs\/|cards\/titles\//, r => r.fulfill({ status: 200, contentType: 'image/png', body: px }));
    await page.evaluate(async () => {
      const m = CardFilm.look; CardFilm.look = id => ({ ...m(id), print: 'assets/cards/packs/Y1-01/print.webp', sheen: 'assets/cards/packs/Y1-01/sheen.webp', title: 'assets/cards/titles/Y1-01/title.webp' });
      CardGame.redraw(); await new Promise(r => setTimeout(r, 300));
    });
    return { page, ctx };
  };
  const { page, ctx } = await withPrint(393, 793);
  const r = await page.evaluate(() => {
    const q = s => document.querySelector(s), R = e => { const b = e.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom].map(Math.round); };
    const pk = q('#cgPackWrap .cg-pk'), t = pk.querySelector('.cg-pk-top'), b = pk.querySelector('.cg-pk-body'), g = pk.querySelector('.cg-pk-gloss');
    const ct = getComputedStyle(t), cb = getComputedStyle(b), cg = g && getComputedStyle(g), btn = [...document.querySelectorAll('.cg-draw-btn')].map(R);
    return { cls: pk.className, arts: pk.querySelectorAll('.cg-pk-art, .cg-card').length, same: ct.backgroundImage === cb.backgroundImage && /print/.test(ct.backgroundImage), rect: [R(t), R(b)],
      clip: [ct.clipPath, cb.clipPath], stamp: getComputedStyle(b, '::after').display, mask: cg ? (cg.maskImage || cg.webkitMaskImage) : '', btn, gear: R(q('#cgSetBtn')), title: R(q('.cg-hero-title')), h: innerHeight };
  });
  ok('印好的整包:不再疊卡圖、也沒有另外蓋的印章', /has-print/.test(r.cls) && r.arts === 0 && r.stamp === 'none', JSON.stringify([r.cls, r.arts, r.stamp]));
  ok('封口和包身是同一張圖、同一個框,只用切線分開', r.same && r.rect[0].join() === r.rect[1].join() && r.clip.every(c => /inset/.test(c)), JSON.stringify([r.rect, r.clip]));
  ok('反光裁在卡包輪廓裡(有反光遮罩)', /sheen/.test(r.mask), r.mask);
  ok('手機直拿:單抽、十連並排,底部留 34px 給 iPhone 橫條', r.btn.length === 2 && r.btn[0][1] === r.btn[1][1] && r.btn[1][3] <= r.h - 34, JSON.stringify(r.btn));
  ok('手機直拿:齒輪不會壓到主題標題', r.gear[3] <= r.title[1], JSON.stringify([r.gear, r.title]));
  await ctx.close();
}
await browser.close(); srv.close();
process.exit(report('卡牌:蓋著看不到正面、開關打開就換場景', lines, errors) ? 0 : 1);
