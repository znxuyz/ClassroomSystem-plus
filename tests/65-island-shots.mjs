/* ============================================
   我的島 · 美術重製的截圖驗收(2026-12-26)
   ────────────────────────────────────────────
   使用者要求「開發 → 渲染 → 截圖驗收」的循環:這一套在真的 Chromium 裡把島蓋出來,
   拍全景、低角度、廣場、家、海岸、溪、碼頭、各區與 13 個設施的特寫,三種畫質、手機直拿各一輪。
   截圖存到 SHOTS_DIR/island/(CI「載具畫面檢查」會推到 layout-shots 分支)。

   盯住的事:
   1. 三種畫質都蓋得起來、畫面不是空白、沒有錯誤
   2. 13 個名牌都在;看得到的名牌彼此不重疊
   3. draw call / 三角形數在預算內(高 < 220 / 75 萬、中 < 180、低 < 140)
   4. 十種島的場景空間檢查(StudentIsland._check())都是 0 個問題;台灣島拍一張除錯畫面
============================================ */
import { mkdirSync } from 'node:fs';
import { loadPlaywright, stubCloudSrc, fixtureSrc, report } from './lib.mjs';

const chromium = await loadPlaywright();
const shots = (process.env.SHOTS_DIR || new URL('./_shots/', import.meta.url).pathname) + '/island';
mkdirSync(shots, { recursive: true });

async function serve() {
  const { createServer } = await import('node:http');
  const { readFile } = await import('node:fs/promises');
  const { extname, join, normalize } = await import('node:path');
  const root = new URL('..', import.meta.url).pathname;
  const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json' };
  const srv = createServer(async (req, res) => {
    const path = normalize(decodeURIComponent(req.url.split('?')[0])).replace(/^(\.\.[\/\\])+/, '');
    try { const body = await readFile(join(root, path === '/' ? 'index.html' : path)); res.writeHead(200, { 'content-type': types[extname(path)] || 'application/octet-stream' }); res.end(body); }
    catch (e) { res.writeHead(404); res.end(); }
  });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  return srv;
}
const srv = await serve(), base = `http://127.0.0.1:${srv.address().port}`;
const browser = await chromium.launch();
const lines = [], errors = [];
const ok = (n, c, e) => lines.push((c ? '✓ ' : '✗ ') + n + (e ? ' — ' + e : ''));

const V = {
  over: [[0, -64, 52], [0, -2, 0]], wide: [[-34, -46, 30], [2, 2, 0]], low: [[6, -30, 5], [0, 0, 3]],
  plaza: [[2, -24, 6.5], [0, -11, 2]], home: [[3, -16.5, 4.5], [0, -8, 2.2]], coast: [[-34, -6, 6], [-18, 2, 0]],
  east: [[24, -14, 9], [15, 0, 2]], north: [[6, 4, 9], [0, 18, 3]], west: [[-6, -4, 8], [-16, 4, 1.5]],
  river: [[-2, 0, 6], [-7, 6, 1]], dock: [[8, -27, 4], [0, -20, 0.5]]
};
/* 每個設施從正前方(南邊)看過去的特寫 */
const FACV = { home: [0, -8, 8, 4.5], stone: [3.4, -10.6, 5, 2.5], market: [-6.5, -14, 7, 3.4], rank: [6.5, -14, 7, 3.4], dock: [0, -22, 9, 4], cards: [17, -1, 9, 5],
  gallery: [15, 8, 9, 5], puzzle: [13, -11, 8, 4], homework: [-17, -4, 7, 3.4], logic: [-15, 6, 8, 4], tower: [-10, 14, 11, 6], hive: [10, 14, 9, 4.5], cave: [0, 19, 10, 5] };

async function open(width, height, pet, tier) {
  const page = await browser.newPage({ viewport: { width, height } });
  page.on('pageerror', e => { if (!/Failed to fetch|NetworkError|ERR_/.test(e.message)) errors.push('未捕捉例外: ' + e.message); });
  page.on('console', m => { if (m.type() === 'error' && !/net::|Failed to load resource: .*404/.test(m.text())) errors.push('console: ' + m.text()); });
  await page.goto(base + '/index.html#preview');
  await page.waitForFunction(() => typeof StudentPreviewFrame !== 'undefined' && typeof serializeState === 'function');
  await page.evaluate(stubCloudSrc + fixtureSrc);
  await page.evaluate(([pet, tier]) => {
    localStorage.clear(); localStorage.setItem('island-gfx', tier);
    window.__apply(window.__fixture({ students: 4, historyPer: 1, questions: 1 }));
    state.students[0].pet = pet;
    state.features = { off: { island: false } };
    StudentPreviewFrame.show({ blob: JSON.parse(JSON.stringify(serializeState())), classId: 'C1', studentId: state.students[0].id, tab: 'island' });
  }, [pet, tier]);
  await page.waitForFunction(() => typeof StudentIsland !== 'undefined' && StudentIsland.live(), null, { timeout: 60000 });
  await page.waitForTimeout(1500);
  await page.evaluate(() => StudentIsland._still(true));
  return page;
}
async function view(page, cam) {
  await page.evaluate(c => { StudentIsland._camFix(c[0], c[1]); StudentIsland._camFix(c[0], c[1]); }, cam);   // 兩幀:第二幀才有影子
  await page.waitForTimeout(150);
}
const shot = (page, name) => page.screenshot({ path: `${shots}/${name}.png`, timeout: 120000 });
/* 畫面是不是空白:取樣一些像素的明暗差 */
const notBlank = page => page.evaluate(() => new Promise(r => {
  StudentIsland._still(true);   // 畫一幀,馬上讀(WebGL 的畫面只在同一段程式裡讀得到)
  const c = document.querySelector('.isl-canvas'); if (!c) return r(0);
  const g = document.createElement('canvas'); g.width = 64; g.height = 40; const x = g.getContext('2d'); x.drawImage(c, 0, 0, 64, 40);
  const d = x.getImageData(0, 0, 64, 40).data; let mn = 765, mx = 0; for (let i = 0; i < d.length; i += 4) { const v = d[i] + d[i + 1] + d[i + 2]; mn = Math.min(mn, v); mx = Math.max(mx, v); } r(mx - mn);
}));
const tagOverlap = page => page.evaluate(() => {
  const r = [...document.querySelectorAll('.isl-tag:not(.is-hidden)')].map(b => b.getBoundingClientRect()).filter(b => b.width && b.left > -1000);
  let n = 0; for (let i = 0; i < r.length; i++) for (let j = i + 1; j < r.length; j++) { const a = r[i], b = r[j]; if (a.left < b.right - 2 && a.right > b.left + 2 && a.top < b.bottom - 2 && a.bottom > b.top + 2) n++; }
  return { n, shown: r.length, all: document.querySelectorAll('.isl-tag').length };
});

const BUDGET = { high: [220, 750000], mid: [180, 600000], low: [140, 380000] };
for (const tier of ['high', 'mid', 'low']) {
  const page = await open(1280, 800, 'bear', tier);
  const info = await page.evaluate(() => { StudentIsland._camFix(null); StudentIsland._still(false); return StudentIsland.debug(); });
  ok(`畫質${tier}:島蓋得起來(${info.series})`, info.tier === tier, JSON.stringify(info));
  await page.waitForTimeout(800);
  const tags = await tagOverlap(page);
  ok(`畫質${tier}:13 個名牌,看得到的不重疊`, tags.all === 13 && tags.n === 0, JSON.stringify(tags));
  await page.evaluate(() => StudentIsland._still(true)); await shot(page, `${tier}-follow`);
  const views = tier === 'high' ? Object.keys(V) : ['over', 'low', 'plaza'];
  for (const v of views) { await view(page, V[v]); await shot(page, `${tier}-${v}`); }
  const blank = await notBlank(page);
  ok(`畫質${tier}:畫面不是空白`, blank > 60, String(blank));
  await view(page, V.over);
  const st = await page.evaluate(() => StudentIsland._info());
  const [mc, mt] = BUDGET[tier];
  ok(`畫質${tier}:draw call ${st.calls} < ${mc}、三角形 ${st.tris} < ${mt}`, st.calls < mc && st.tris < mt, JSON.stringify(st));
  if (tier === 'high') for (const id of Object.keys(FACV)) { await page.evaluate(id => { StudentIsland._camFac(id); StudentIsland._camFac(id); }, id); await shot(page, `fac-${id}`); }
  await page.close();
}
/* 十種島各拍一張全景(中畫質) */
for (const pet of ['bear', 'qilin', 'pegasus', 'unicorn', 'cthulhu', 'fenrir', 'trex', 'undine', 'aries', 'rose']) {
  const page = await open(960, 600, pet, 'mid');
  await view(page, V.over); await shot(page, `series-${pet}`);
  /* 場景空間檢查(js/student/12e-island-check.js):擋路、壓到設施、入口不淨空、在溪裡、路穿過設施、
     入口沒有路、斷頭路、橋的角度與橋頭、設施懸空、入口被擋住、守護獸沿著路走不走得到 */
  const iss = await page.evaluate(() => StudentIsland._check());
  ok(`${pet} 的島:場景空間檢查沒有問題`, iss.length === 0, iss.slice(0, 5).map(i => `${i.type} ${i.id} (${i.x.toFixed(1)}, ${i.y.toFixed(1)})`).join(';') || '0 個');
  if (pet === 'bear') { await page.evaluate(() => StudentIsland._debugView(true)); await view(page, [[0, -1.5, 70], [0, -1, 0]]); await shot(page, 'debug-top'); await view(page, [[-9, -1, 22], [-9, 2, 0]]); await shot(page, 'debug-west'); }
  await page.close();
}
/* 手機直拿 */
{
  const page = await open(390, 844, 'bear', 'mid');
  await page.evaluate(() => { StudentIsland._camFix(null); StudentIsland._still(false); }); await page.waitForTimeout(1500); await page.evaluate(() => StudentIsland._still(true));
  const tags = await tagOverlap(page);
  ok('手機直拿:看得到的名牌不重疊', tags.n === 0, JSON.stringify(tags));
  await shot(page, 'phone-follow');
  await view(page, V.over); await shot(page, 'phone-over');
  await page.close();
}
await browser.close(); srv.close();
process.exit(report("我的島 · 截圖驗收", lines, errors) ? 0 : 1);
