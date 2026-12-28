/* 整體掃描(2026-12-17 圖搬到 Cloudflare 之後加的)
   ────────────────────────────────────────────
   正式網站的圖與 3D 從另一個網址讀(guardian-art 的 site/)。這一套模擬那個情況:
   圖放在另一個 port、帶 CORS,網站這邊的 assets/ 完全不給,然後走過
   老師端每一頁、學生端每一個分頁、遊戲大廳的每一個遊戲,記下 404、console 錯誤、
   未捕捉例外、壞掉的圖,以及「有沒有哪裡還偷偷在讀本機的 assets/」。
   另外逐一確認每一隻守護獸四個階段、每一枚徽章、成就圖、3D 模型的檔案都在。

   需要 guardian-art 放在旁邊(../guardian-art,或 ART_DIR 指定);沒有就略過。 */
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { createRequire } from 'node:module';
const ROOT = new URL('..', import.meta.url).pathname.replace(/\/$/, '');
const ART = (process.env.ART_DIR || ROOT + '/../guardian-art') + '/site';
if (!fs.existsSync(ART)) { console.log('\n── 整體掃描 ──\n  (略過:找不到 guardian-art/site)'); process.exit(0); }
const { loadPlaywright, report } = await import(ROOT + '/tests/lib.mjs');
const chromium = await loadPlaywright();
const lib = await import(ROOT + '/tests/lib.mjs');
/* 網站這邊只放 gh-pages 會有的檔案:付費的圖不在這裡 */
const SITE = fs.mkdtempSync('/tmp/sweep-');
for (const f of ['index.html', 'privacy.html', 'js', 'css', 'logic', 'vendor']) fs.cpSync(ROOT + '/' + f, SITE + '/' + f, { recursive: true });
fs.mkdirSync(SITE + '/assets');
/* 免費的圖(房間、特效、段位外框)本來就在網站倉庫裡 */
for (const d of ['room', 'vfx', 'frames']) if (fs.existsSync(ROOT + '/assets/' + d)) fs.cpSync(ROOT + '/assets/' + d, SITE + '/assets/' + d, { recursive: true });
const T = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.png':'image/png', '.webp':'image/webp', '.json':'application/json', '.svg':'image/svg+xml' };
const serve = (root, cors) => new Promise(ok => { const s = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': T[path.extname(p)] || 'application/octet-stream', ...(cors ? { 'access-control-allow-origin': '*' } : {}) }); fs.createReadStream(p).pipe(r); });
  s.listen(0, '127.0.0.1', () => ok(s)); });
/* 網站只放 gh-pages 會有的東西:assets/ 底下的付費圖拿掉,確定沒有東西偷偷還在讀本機的 assets/ */
const site = await serve(SITE, false);
const cdn = await serve(ART, true);
const CDN = `http://127.0.0.1:${cdn.address().port}/`;
const bad = new Set(), errs = [], localArt = new Set();
const b = await chromium.launch(); const page = await b.newPage({ viewport: { width: 1440, height: 1000 } });
page.on('response', r => { if (r.status() >= 400 && r.url().includes('127.0.0.1')) bad.add(r.status() + ' ' + r.url().replace(/http:\/\/127\.0\.0\.1:\d+/, '')); });
page.on('request', r => { if (/\/assets\/(pets|pets3d|badges|skill|arcade|arcade3d)\//.test(r.url())) localArt.add(r.url()); });
const noise = /gstatic|sheetjs|firebase|Failed to fetch|net::ERR|googleapis|accounts\.google/i;
page.on('pageerror', e => { if (!noise.test(e.message)) errs.push('例外: ' + e.message); });
page.on('console', m => { if (m.type() === 'error' && !noise.test(m.text()) && !/404/.test(m.text())) errs.push('console: ' + m.text()); });
await page.route('**/js/01-constants.js*', async route => { const res = await route.fetch(); let t = await res.text();
  t = t.replace(/const ART_CDN = .*/, `const ART_CDN = '${CDN}';`).replace(/const ART_BASE = .*/, 'const ART_BASE = ART_CDN;');
  route.fulfill({ response: res, body: t }); });
await page.goto(`http://127.0.0.1:${site.address().port}/index.html`);
await page.waitForFunction(() => typeof serializeState === 'function' && typeof NAV_GROUPS !== 'undefined');
await lib.prepare(page);
const pages = await page.evaluate(async () => {
  const f = window.__fixture({ students: 28 });
  const kinds = Object.keys(STAGE_ICONS);
  f.blob.students.forEach((s, i) => { s.pet = kinds[(i * 5) % kinds.length]; s.totalPoints = (i % 4) * 300; });
  window.__apply(f);
  state.students.forEach((s, i) => { s.pet = kinds[(i * 5) % kinds.length]; s.totalPoints = (i % 4) * 300; s.badges = BADGE_ART.slice(0, 3).map(id => ({ id })); });
  state.arcade = { enabled: true, price: 100, prices: {}, off: {} };
  showApp();
  const seen = [];
  for (const g of NAV_GROUPS) for (const it of g.items) {
    try { navGoItem(g.key, it.view, it.sub || ''); seen.push(g.name + '/' + it.name); } catch (e) { seen.push('✗ ' + g.name + '/' + it.name + ' ' + e.message); }
    document.querySelectorAll('img[loading=lazy]').forEach(i => i.loading = 'eager');
    await new Promise(r => setTimeout(r, 150));
  }
  return seen;
});
/* 學生端:每一個分頁、遊戲大廳、3D */
await page.evaluate(() => { StudentPreview.studentId = state.students[1].id; navGoItem('preview', 'preview', ''); });
await page.waitForTimeout(2500);
const frame = page.frames().find(f => f !== page.mainFrame());
const tabs = frame ? await frame.evaluate(async () => {
  const out = [];
  const ids = StudentApp.NAV.flatMap(n => n.items ? n.items.map(i => i.key) : [n.key]);
  for (const t of ids) { try { StudentApp.dockOpen = StudentApp.groupOf(t); StudentApp.setTab(t); out.push(t); } catch (e) { out.push('✗' + t + ' ' + e.message); }
    document.querySelectorAll('img[loading=lazy]').forEach(i => i.loading = 'eager'); await new Promise(r => setTimeout(r, 400)); }
  /* 遊戲大廳:每一個遊戲的主畫面(有圖示、封面、守護獸) */
  StudentApp.dockOpen = StudentApp.groupOf('arcade'); StudentApp.setTab('arcade');
  await new Promise(r => setTimeout(r, 500));
  for (const g of (typeof ARC_GAMES !== 'undefined' ? ARC_GAMES : [])) {
    try { if (StudentApp.openArcadeGame) StudentApp.openArcadeGame(g.id); else { StudentApp.arcadeGame = g.id; StudentApp.render(); } out.push('game:' + g.id); }
    catch (e) { out.push('✗game:' + g.id + ' ' + e.message); }
    await new Promise(r => setTimeout(r, 500));
  }
  return out;
}) : ['(沒有學生端 iframe)'];
await page.waitForTimeout(3000);
const broken = await page.evaluate(() => [...document.images].filter(i => i.complete && !i.naturalWidth && i.src.startsWith('http')).map(i => i.src));
const brokenF = frame ? await frame.evaluate(() => [...document.images].filter(i => i.complete && !i.naturalWidth && i.src.startsWith('http')).map(i => i.src)) : [];
/* 每一隻守護獸、每一個階段的圖都要在 CDN 上 */
const petUrls = await page.evaluate(() => Object.keys(STAGE_ICONS).flatMap(k => STAGE_KEYS.map(st => `pets/${k}-${st}.png`)));
const missingPets = petUrls.filter(u => !fs.existsSync(ART + '/' + u));
const art = await page.evaluate(() => ({ badges: BADGE_ART.map(id => `badges/badge-${id}.png`), ach: (typeof ARC_ACH_ART !== 'undefined' ? ARC_ACH_ART : []).map(id => `arcade/ach-${id}.png`),
  models: Object.keys(PetRoom.MODELS || {}).map(k => `pets3d/${k}.js`) }));
const missingArt = [...art.badges, ...art.ach, ...art.models].filter(u => !fs.existsSync(ART + '/' + u));
const lines = [];
const ok = (n, c, e) => lines.push((c ? '✓ ' : '✗ ') + n + (e ? ' — ' + e : ''));
const exp = await page.evaluate(() => NAV_GROUPS.reduce((n, g) => n + g.items.length, 0));
ok('老師端每一頁都畫得出來', pages.length === exp && !pages.some(p => p.startsWith('✗')), `${pages.length}/${exp} ` + pages.filter(p => p.startsWith('✗')).join(' | '));
ok('學生端每一個分頁、每一個遊戲都打得開', tabs.length >= 12 && !tabs.some(t => t.startsWith('✗')), tabs.join(','));
ok('沒有任何 404', bad.size === 0, [...bad].slice(0, 6).join(' | '));
ok('沒有壞掉的圖', broken.length + brokenF.length === 0, broken.concat(brokenF).slice(0, 6).join(' | '));
ok('沒有地方還在讀本機的 assets/(付費圖不在網站這邊)', localArt.size === 0, [...localArt].slice(0, 4).join(' | '));
ok(`每一隻守護獸的四個階段都有圖(${petUrls.length} 張)`, missingPets.length === 0, missingPets.slice(0, 6).join(' '));
ok(`徽章、成就、3D 模型都有檔案(${art.badges.length + art.ach.length + art.models.length} 個)`, missingArt.length === 0, missingArt.slice(0, 6).join(' '));
await b.close(); site.close(); cdn.close(); fs.rmSync(SITE, { recursive: true, force: true });
if (!report('整體掃描 / 圖從 Cloudflare 讀', lines, errs)) process.exitCode = 1;
