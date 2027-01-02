/* ============================================
   卡牌收藏 · 星藏主題世界的截圖驗收(3.81.0)
   ────────────────────────────────────────────
   使用者 2026-12-30 規格第七節:每完成一個主題,要實際啟動網站、看完整演出、拿到畫面證據。
   這一套在真的 Chromium 裡(CI「載具畫面檢查」)把三個樣板主題各演一次,逐段截圖:
     抽卡頁(五種大小)→ 進入世界 → 穿越 → 能量聚集 → 稀有度升階 → 爆發 → 攤牌背景 → 特寫亮起來
   另外拍:同一格三種畫質、驗收台、設定、紀錄。截圖存到 SHOTS_DIR/cards-cine/(推到 layout-shots 分支)。

   全部用驗收台的假結果(CardBench.result)演,不經過抽卡 API,不扣點、不進圖鑑。

   盯住的事:
   1. 三個主題的場景圖都載得到、電影演出真的有開(不是退回光束)
   2. 每一段都演得到、最後交回發牌(攤牌出現)
   3. 演出中沒有錯誤;每一幀的時間記在 summary.json(雲端 CPU 算圖,只當參考)
============================================ */
import { mkdirSync, writeFileSync } from 'node:fs';
import { loadPlaywright, stubCloudSrc, fixtureSrc, report } from './lib.mjs';

const chromium = await loadPlaywright();
const out = (process.env.SHOTS_DIR || new URL('./_shots/', import.meta.url).pathname) + '/cards-cine';
mkdirSync(out, { recursive: true });

/* 小伺服器:repo 的檔案;assets/ 沒有的圖(場景圖在私人倉庫)去 CDN 拿 */
async function serve() {
  const { createServer } = await import('node:http');
  const { readFile } = await import('node:fs/promises');
  const { extname, join, normalize } = await import('node:path');
  const root = new URL('..', import.meta.url).pathname;
  const CDN = 'https://guardian-art.znxuyz103111.workers.dev/';
  const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
                  '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.json': 'application/json' };
  const cache = new Map();
  const srv = createServer(async (req, res) => {
    const path = normalize(decodeURIComponent(req.url.split('?')[0])).replace(/^(\.\.[\/\\])+/, '');
    const type = types[extname(path)] || 'application/octet-stream';
    try { const body = await readFile(join(root, path === '/' ? 'index.html' : path)); res.writeHead(200, { 'content-type': type }); res.end(body); return; }
    catch (e) { /* 往下 */ }
    if (path.startsWith('/assets/') && /\.(webp|png|jpg)$/.test(path)) {
      try {
        let body = cache.get(path);
        if (!body) {
          const r = await fetch(CDN + path.slice('/assets/'.length), { signal: AbortSignal.timeout(8000) });
          if (!r.ok) throw new Error(r.status);
          body = Buffer.from(await r.arrayBuffer()); cache.set(path, body);
        }
        res.writeHead(200, { 'content-type': type }); res.end(body); return;
      } catch (e) { /* 404 */ }
    }
    res.writeHead(404); res.end();
  });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  return srv;
}

const srv = await serve(), base = `http://127.0.0.1:${srv.address().port}`;
const browser = await chromium.launch();
const lines = [], errors = [], summary = { shots: [], perf: {} };
const ok = (n, c, e) => lines.push((c ? '✓ ' : '✗ ') + n + (e ? ' — ' + e : ''));

const page = await browser.newPage({ viewport: { width: 1180, height: 680 }, deviceScaleFactor: 1 });
page.on('pageerror', e => errors.push(String(e.message || e)));
page.on('console', m => { if (m.type() === 'error' && !/net::|Failed to load resource|firebase|gstatic|sheetjs/i.test(m.text())) errors.push(m.text()); });

async function boot() {
  await page.goto(base + '/index.html#preview');
  await page.waitForFunction(() => typeof StudentPreviewFrame !== 'undefined' && typeof serializeState === 'function');
  await page.evaluate(stubCloudSrc + fixtureSrc);
  await page.evaluate(async () => {
    window.__apply(window.__fixture({ students: 4, historyPer: 1, questions: 1 }));
    state.arcade = { enabled: true, price: 0, prices: { cards: 0 }, off: { cards: false }, cards: { single: 5, ten: 45 } };
    state.students[0].currentPoints = 999;
    StudentPreviewFrame.show({ blob: JSON.parse(JSON.stringify(serializeState())), classId: 'C1', studentId: state.students[0].id, tab: 'arcade' });
    await new Promise(r => setTimeout(r, 800));
    ArcHub.open('cards');
  });
  await page.waitForTimeout(1500);
}
const shot = async (name, note) => { await page.screenshot({ path: `${out}/${name}.png` }); summary.shots.push({ name, note }); };
const SAMPLE = ['Y1-01', 'Y1-04', 'Y1-02'];

await boot();
/* 三包一起開(學生模擬的時程照日期,這裡固定成三個樣板) */
await page.evaluate(codes => {
  const now = Date.now();
  CardDemo.packs = () => codes.map((code, i) => ({ code, isNew: i === 0, opensAt: now - 864e5 * (i * 30 + 3), closesAt: now + 864e5 * (60 - i * 30 + 5) }));
  CardGame.st = null; CardGame.redraw();
}, SAMPLE);
await page.waitForTimeout(1200);

/* ---- 1. 抽卡頁:三個主題 × 五種大小 ---- */
const SIZES = [['ipad', 1180, 680], ['laptop', 1366, 640], ['ipad-portrait', 820, 1040], ['phone', 390, 664], ['phone-land', 844, 340]];
for (const code of SAMPLE) {
  const warm = await page.evaluate(async code => { CardGame.pack = code; CardGame.redraw(); return CardCine.warm(code); }, code);
  ok(`${code} 場景圖載得到、可以演電影`, warm === true, String(warm));
  for (const [id, w, h] of SIZES) {
    await page.setViewportSize({ width: w, height: h });
    await page.waitForTimeout(900);
    await shot(`draw-${code}-${id}`, `抽卡頁 ${code} ${w}×${h}`);
  }
}
await page.setViewportSize({ width: 1180, height: 680 });

/* ---- 2. 電影式開包:逐段截圖 ---- */
async function play(pack, no, count, gfx) {
  await page.evaluate(async ({ pack, no, count, gfx }) => {
    CardGame.closeLayer(true);
    Object.assign(CardBench.o, { pack, no, count, ver: 'B', gfx, speed: 1, auto: false });
    CardGame.benchMode = { anim: 'full', gfx, film: false };   // 3.93.3 起星藏不用開關:這一套專看 B 樣板電影
    await CardGame.loadInfo(pack).catch(() => {});
    await CardCine.warm(pack);
    CardGame.showResult(CardBench.result());
    CardGame.cut();
  }, { pack, no, count, gfx });
  await page.waitForFunction(() => CardGame.show && CardGame.show.cine, null, { timeout: 8000 }).catch(() => {});
  return page.evaluate(() => { const c = CardGame.show && CardGame.show.cine; if (!c) return null; c.pause(true); return { marks: c.marks, dur: c.duration, world: CardGame.show.world }; });
}
const seek = (t) => page.evaluate(t => { const c = CardGame.show && CardGame.show.cine; if (c) c.seek(t); }, t);
const SCEN = [
  { pack: 'Y1-01', no: '030', count: 10, gfx: 'high', label: '生肖瑞獸十連 · 神話' },
  { pack: 'Y1-04', no: '027', count: 10, gfx: 'high', label: '糖果王國十連 · 傳說' },
  { pack: 'Y1-02', no: 'X', count: 1, gfx: 'high', label: '煙火龍族單抽 · 隱藏' },
  { pack: 'Y1-02', no: '024', count: 10, gfx: 'mid', label: '煙火龍族十連 · 史詩' }
];
for (const sc of SCEN) {
  const tag = `${sc.pack}-${sc.no}-${sc.count}`;
  const m = await play(sc.pack, sc.no, sc.count, sc.gfx);
  ok(`${sc.label}:電影演出有開`, !!(m && m.world), JSON.stringify(m));
  if (!m) continue;
  const M = m.marks;
  const cuts = [['1-enter', M.enter + 0.45], ['2-dive', M.dive + (M.gather - M.dive) * 0.7], ['3-gather', M.gather + 0.9],
    ['4-rank', M.rank + (M.burst - M.rank) * 0.7], ['5-burst', M.burst + 0.12], ['6-burst-late', M.burst + 0.55]];
  for (const [k, t] of cuts) { await seek(t); await page.waitForTimeout(60); await shot(`cine-${tag}-${k}`, `${sc.label} ${k} t=${t.toFixed(2)}`); }
  await seek(m.dur + 0.1);
  await page.waitForTimeout(900);
  const st = await page.evaluate(() => ({ step: CardGame.show && CardGame.show.step, mode: CardGame.show && CardGame.show.cine && CardGame.show.cine.mode }));
  ok(`${sc.label}:演完交回發牌、場景變成背景`, st.step === 'spread' && st.mode === 'idle', JSON.stringify(st));
  await shot(`cine-${tag}-7-spread`, `${sc.label} 攤牌(場景當背景)`);
  /* 特寫:翻最好的那張 */
  await page.evaluate(() => { const c = CardGame.show.cine; c.pause(false); const s = CardGame.show; CardGame.tapCard(s.order[s.order.length - 1]); });
  await page.waitForTimeout(1300);
  await shot(`cine-${tag}-8-closeup`, `${sc.label} 特寫亮起來`);
  await page.evaluate(() => CardGame.endShow());
  await page.waitForTimeout(700);
  await shot(`cine-${tag}-9-summary`, `${sc.label} 總覽`);
}

/* ---- 3. 三種畫質:同一格(生肖瑞獸爆發) ---- */
for (const g of ['low', 'mid', 'high']) {
  const m = await play('Y1-01', '028', 10, g);
  if (!m) continue;
  await seek(m.marks.burst + 0.2);
  await page.waitForTimeout(60);
  await shot(`gfx-${g}`, `畫質 ${g}:生肖瑞獸爆發`);
}

/* ---- 4. 真的時間跑一次,記下每一幀的時間(雲端 CPU 算圖,只當參考) ---- */
for (const pack of SAMPLE) {
  const m = await play(pack, '030', 10, 'mid');
  if (!m) continue;
  await page.evaluate(() => CardGame.show.cine.pause(false));
  await page.waitForTimeout(3500);
  summary.perf[pack] = await page.evaluate(() => { const c = CardGame.show && CardGame.show.cine; return c ? { ...c.stats, gfx: c.gfx } : null; });
}

/* ---- 5. 驗收台、設定、紀錄 ---- */
await page.evaluate(() => { CardGame.closeLayer(); CardBench.open = false; CardBench.toggle(); });
await page.waitForTimeout(500);
await shot('ui-bench', '驗收台');
await page.evaluate(() => { CardBench.toggle(); CardGame.openSettings(); });
await page.waitForTimeout(400);
await shot('ui-settings', '設定');
await page.evaluate(async () => {
  CardGame.closeLayer(true);
  CardDemo.pulls.unshift({ pack: 'Y1-01', cost: 45, at: Date.now() - 3600e3, cards: ['Y1-01-030', 'Y1-01-024', 'Y1-01-001', 'Y1-01-002', 'Y1-01-013', 'Y1-01-003', 'Y1-01-004', 'Y1-01-014', 'Y1-01-005', 'Y1-01-006'] });
  CardGame._log = null; CardGame.setView('log');
});
await page.waitForTimeout(800);
await shot('ui-log', '紀錄');
const logRows = await page.evaluate(() => document.querySelectorAll('.cg-log-row').length);
ok('紀錄頁列得出抽卡紀錄', logRows >= 1, String(logRows));

/* 驗收台的假結果:真的沒有扣點、沒有進圖鑑 */
const safe = await page.evaluate(() => ({ spent: CardDemo.spent, owned: Object.keys(CardDemo.owned).length }));
ok('驗收台與截圖都沒有扣點、沒有進圖鑑', safe.spent === 0 && safe.owned === 0, JSON.stringify(safe));

/* ---- 6. 3.82.0 圖鑑搜尋篩選、商店四個分頁(只動學生模擬的假資料) ---- */
await page.evaluate(() => {
  const nos = CardCodes.all();
  ['Y1-01', 'Y1-04', 'Y1-02'].forEach((p, k) => nos.forEach((no, i) => {
    if ((i * 7 + k * 3) % 3 !== 0 || no === 'X') return;
    CardDemo.owned[`${p}-${no}`] = 1 + ((i + k) % 3 === 0 ? 2 : 0);
  }));
  CardGame.bookPack = 'Y1-01'; CardGame.st = null; CardGame.setView('book');
});
await page.waitForTimeout(1500);
for (const [id, w, h] of [['ipad', 1180, 680], ['phone', 390, 664]]) {
  await page.setViewportSize({ width: w, height: h });
  await page.waitForTimeout(700);
  await shot(`book-${id}`, `圖鑑 ${w}×${h}`);
}
await page.setViewportSize({ width: 1180, height: 680 });
await page.waitForTimeout(400);
const allSlots = await page.evaluate(() => document.querySelectorAll('.cg-book-grid > *').length);
await page.click('#cgQ-book');
await page.keyboard.type('30', { delay: 40 });
await page.waitForTimeout(700);
const typed = await page.evaluate(() => ({ n: document.querySelectorAll('.cg-book-grid > *').length,
  focus: document.activeElement && document.activeElement.id, val: document.getElementById('cgQ-book').value }));
ok('圖鑑搜尋:打字篩得出來、游標還在搜尋框', typed.n >= 1 && typed.n < allSlots && typed.focus === 'cgQ-book' && typed.val === '30', JSON.stringify({ allSlots, ...typed }));
await page.evaluate(() => { CardGame.clearFlt('book'); CardGame.setFlt('book', 'own', 'dup'); });
await page.waitForTimeout(500);
const dup = await page.evaluate(() => [...document.querySelectorAll('.cg-book-grid .cg-slot')].every(b => b.querySelector('.cg-card-count')));
ok('圖鑑篩選「重複」只剩有兩張以上的', dup);
await page.evaluate(() => { CardGame.clearFlt('book'); CardGame.setFlt('book', 'tier', 'SSR'); CardGame.pickBook('*'); });
await page.waitForTimeout(900);
await shot('book-all-ssr', '圖鑑:全部卡包 · 只看傳說');
const secs = await page.evaluate(() => document.querySelectorAll('.cg-book-sec').length);
ok('圖鑑「全部卡包」分成每包一段', secs >= 2, String(secs));
await page.evaluate(() => { CardGame.clearFlt('book'); CardGame.pickBook('Y1-01'); });
for (const tab of ['buyback', 'sale', 'trade', 'auction']) {
  await page.evaluate(t => { CardGame.setView('shop'); CardGame.setShopTab(t); }, tab);
  await page.waitForTimeout(1200);
  for (const [id, w, h] of [['ipad', 1180, 680], ['phone', 390, 664]]) {
    await page.setViewportSize({ width: w, height: h });
    await page.waitForTimeout(600);
    await shot(`shop-${tab}-${id}`, `商店 ${tab} ${w}×${h}`);
  }
  await page.setViewportSize({ width: 1180, height: 680 });
}
const saleCount = await page.evaluate(async () => {
  CardGame.setShopTab('sale'); await new Promise(r => setTimeout(r, 900));
  const before = document.querySelectorAll('.cg-market .cg-listing').length;
  CardGame.setFlt('sale', 'sort', 'cheap'); await new Promise(r => setTimeout(r, 300));
  const prices = [...document.querySelectorAll('.cg-market .cg-listing .btn-accent')].map(b => parseInt(b.textContent, 10)).filter(n => n > 0);
  return { before, prices };
});
ok('販售:便宜的在前', saleCount.before > 0 && saleCount.prices.every((v, i, a) => !i || a[i - 1] <= v), JSON.stringify(saleCount));

const real = errors.filter(e => !/WebGL|GL_|GPU stall|swiftshader/i.test(e));
ok('沒有錯誤', real.length === 0, real.slice(0, 5).join(' | '));
summary.errors = errors;
writeFileSync(`${out}/summary.json`, JSON.stringify(summary, null, 2));
await browser.close();
srv.close();
process.exitCode = report("卡牌收藏 · 星藏主題世界截圖", lines) ? 0 : 1;
