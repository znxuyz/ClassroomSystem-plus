/* ============================================
   秘儀地城 · Boss 典藏特效的截圖驗收(3.72.0,使用者 12/29 大型改版第五階段)
   ────────────────────────────────────────────
   在真的 Chromium 裡進地下城,把 15 種 Boss 一隻一隻叫出來,拍四個時刻:
     必殺技蓄力(charge)、放出那一下(release,同時有真的必殺技預告)、破綻(rest)、換階段(phase)
   第 100 層另外拍低 / 中 / 高三種畫質。截圖存到 SHOTS_DIR/boss/(CI「載具畫面檢查」推到 layout-shots 分支)。
   盯住的事:
     1. 每一張畫面不是空白、沒有錯誤
     2. 導演層、典藏層沒有收到錯誤(04uY 不會退回原本的特效)
   測試時關掉「太慢自動降畫質」(CI 的瀏覽器用軟體畫 WebGL,很慢),畫質用指定的那一檔。
============================================ */
import { mkdirSync } from 'node:fs';
import { loadPlaywright, stubCloudSrc, fixtureSrc, report } from './lib.mjs';

const chromium = await loadPlaywright();
const shots = (process.env.SHOTS_DIR || new URL('./_shots/', import.meta.url).pathname) + '/boss';
mkdirSync(shots, { recursive: true });

async function serve() {
  const { createServer } = await import('node:http');
  const { readFile } = await import('node:fs/promises');
  const { extname, join, normalize } = await import('node:path');
  const root = new URL('..', import.meta.url).pathname;
  const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.woff2': 'font/woff2' };
  const srv = createServer(async (req, res) => {
    const path = normalize(decodeURIComponent(req.url.split('?')[0])).replace(/^(\.\.[\/\\])+/, '');
    try { const body = await readFile(join(root, path === '/' ? 'index.html' : path)); res.writeHead(200, { 'content-type': types[extname(path)] || 'application/octet-stream' }); res.end(body); }
    catch (e) { res.writeHead(404); res.end(); }
  });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  return srv;
}
const srv = await serve(), base = `http://127.0.0.1:${srv.address().port}`;
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const lines = [], errors = [];
const ok = (n, c, e) => lines.push((c ? '✓ ' : '✗ ') + n + (e ? ' — ' + e : ''));

async function open(width, height) {
  const page = await browser.newPage({ viewport: { width, height } });
  page.on('pageerror', e => { if (!/Failed to fetch|NetworkError|ERR_/.test(e.message)) errors.push('未捕捉例外: ' + e.message); });
  page.on('console', m => { if (m.type() === 'error' && !/net::|Failed to load resource: .*404/.test(m.text())) errors.push('console: ' + m.text()); });
  await page.goto(base + '/index.html#preview');
  await page.waitForFunction(() => typeof StudentPreviewFrame !== 'undefined' && typeof serializeState === 'function');
  await page.evaluate(stubCloudSrc + fixtureSrc);
  await page.evaluate(async () => {
    window.__apply(window.__fixture({ students: 4, historyPer: 1, questions: 1 }));
    state.arcade = { enabled: true, price: 0, prices: {}, off: {} };
    StudentPreviewFrame.show({ blob: JSON.parse(JSON.stringify(serializeState())), classId: 'C1', studentId: state.students[0].id, tab: 'arcade' });
    await ArcLobby.load();
    const m = ArcMeta.data;
    m.schools = ARC_SCHOOLS.map(s => s.id); m.seenIntro = true; m.seenControls = true;
    m.tower.floor = 21; m.cleared = 20;
    ArcMeta.save = () => {};
    StudentApp.arcadeGame = 'dungeon';
    StudentApp.render();
  });
  await page.waitForTimeout(1500);
  await page.evaluate(async () => { await ArcLobby.launch(); });
  await page.waitForFunction(() => typeof ArcGame !== 'undefined' && ArcGame.phase && ArcGame.scene, null, { timeout: 60000 });
  await page.waitForTimeout(2000);
  await page.evaluate(() => {
    /* 不自動降畫質、不因為慢退回原本的特效(CI 瀏覽器很慢) */
    const V = ArcVfx, st0 = V.setTier;
    V.setTier = function (t, auto) { if (auto) return; return st0.call(this, t, auto); };
    if (ArcDirector.X) ArcDirector.X.noAuto = true;
    ArcUI.closeModal && ArcUI.closeModal();
    window.__hold = null;
  });
  return page;
}

/* 叫出某一層的 Boss,把主角放在 Boss 前面,其他怪清掉,Boss 自己不出招(要拍哪個時刻就手動叫) */
async function boss(page, floor, tier) {
  return page.evaluate(async ([floor, tier]) => {
    const G = ArcGame;
    if (window.__hold) clearInterval(window.__hold);
    ArcVfx.setTier(tier);
    /* 上一隻 Boss 有生命鎖殺不死:整個拿掉,特效等 1.5 秒散掉 */
    G.enemies.forEach(x => G.removeMesh(x)); G.enemies = []; G.boss = null; window.__b = null;
    await new Promise(r => setTimeout(r, 1500));
    G.floor = floor; G.phase = 'fight';
    G.room = { id: 'shot', kind: 'boss', links: {}, d: 10 }; G.startWave(10);
    for (let i = 0; i < 60 && !G.boss; i++) await new Promise(r => setTimeout(r, 50));
    const e = G.boss;
    if (!e) return null;
    window.__b = e;
    await new Promise(r => setTimeout(r, 900));
    e.x = 0; e.z = 0.5; G.p.x = 0; G.p.z = 4.5;
    /* 其他怪不殺(有些 Boss 的小怪死掉會連帶傷 Boss / 讓整間房結束),搬到遠處不動;Boss 血固定在九成(不會換階段) */
    window.__hold = setInterval(() => {
      G.enemies.filter(x => x !== e).forEach(x => { x.x = 40; x.z = 40; x.cd = 99; x.spd = 0; });
      if (!G.enemies.includes(e) && e.hp > 0) G.enemies.push(e);
      G.boss = e; e.x = 0; e.z = 0.5;
      G.p.hp = G.p.maxHp = 99999; e.kitOff = true; e.cd = 99; e.hp = e.maxHp * 0.9;
    }, 50);
    return { type: e.type, name: e.def.name, errs: ArcDirector.errs.length };
  }, [floor, tier]);
}
/* 用遊戲時間等(雲端瀏覽器很慢,牆上時間跟遊戲時間對不上):等到蓄力過一半 / 等到放出後 0.15 秒 */
const waitGame = (page, sec) => page.evaluate(async sec => { const G = ArcGame, t0 = G.time; for (let i = 0; i < 600 && G.time - t0 < sec; i++) await new Promise(r => setTimeout(r, 25)); }, sec);
const waitRelease = page => page.evaluate(async () => { const e = window.__b; for (let i = 0; i < 800 && !(e.kit && e.kit.ult); i++) await new Promise(r => setTimeout(r, 25)); return !!(e.kit && e.kit.ult); });
const shot = (page, name) => page.screenshot({ path: `${shots}/${name}.png`, timeout: 120000 });
const notBlank = page => page.evaluate(() => {
  const c = ArcGame.renderer && ArcGame.renderer.domElement; if (!c) return 0;
  try { ArcGame.renderer.render(ArcGame.scene, ArcGame.camera); } catch (e) { }
  const g = document.createElement('canvas'); g.width = 64; g.height = 40; const x = g.getContext('2d'); x.drawImage(c, 0, 0, 64, 40);
  const d = x.getImageData(0, 0, 64, 40).data; let mn = 765, mx = 0; for (let i = 0; i < d.length; i += 4) { const v = d[i] + d[i + 1] + d[i + 2]; mn = Math.min(mn, v); mx = Math.max(mx, v); } return mx - mn;
});

const page = await open(1280, 800);
const floorOf = await page.evaluate(() => { const o = {}; for (let f = 1; f <= 100; f++) { if (ArcGame.floorKind(f) === 'normal') continue; const t = ArcGame.bossType(f); if (!o[t]) o[t] = f; } return o; });
for (const [type, f] of Object.entries(floorOf)) {
  const b = await boss(page, f, 'high');
  if (!b || b.type !== type) { ok(`${type}(第 ${f} 層):叫得出來`, false, b ? '叫出來的是 ' + b.type : ''); continue; }
  /* 蓄力:叫真的必殺技(預告 + 蓄力特效),蓄到一半拍;放出後 0.15 秒拍(這時地上有真的必殺技預告) */
  const charge = await page.evaluate(() => { const G = ArcGame, e = window.__b, U = ArcBossKit.ULT[e.type]; e.kitOff = false; ArcBossKit.castUlt(G, e, 'h60'); e.kitOff = true; return U.charge; });
  await waitGame(page, charge * 0.5);
  await shot(page, `${type}-1charge`);
  await waitRelease(page); await waitGame(page, 0.15);
  await shot(page, `${type}-2release`);
  await waitGame(page, 1.2);
  await shot(page, `${type}-3during`);
  await page.evaluate(() => { const G = ArcGame, e = window.__b; e.act = null; ArcBossKit.startRest(G, e, 3, 'broken'); });
  await waitGame(page, 0.6);
  await shot(page, `${type}-4rest`);
  await page.evaluate(() => { const G = ArcGame, e = window.__b; e.act = null; e.rest = 0; ArcBossKit.vfx.onPhase(G, e); });
  await waitGame(page, 0.3);
  await shot(page, `${type}-5phase`);
  const blank = await notBlank(page);
  const errs = await page.evaluate(n => ArcDirector.errs.slice(n), b.errs);
  ok(`${b.name}(第 ${f} 層):拍了蓄力、放出、放招中、破綻、換階段,畫面不是空白,特效沒有錯`, blank > 40 && !errs.length, errs.join(' | ') || 'blank=' + blank);
}
/* 第 100 層三種畫質:蓄力 + 放出 */
for (const tier of ['low', 'mid', 'high']) {
  const b = await boss(page, 100, tier);
  if (!b) { ok(`第 100 層(${tier}):叫得出來`, false); continue; }
  const charge = await page.evaluate(() => { const G = ArcGame, e = window.__b, U = ArcBossKit.ULT[e.type]; e.kitOff = false; ArcBossKit.castUlt(G, e, 'p1'); e.kitOff = true; return U.charge; });
  await waitGame(page, charge * 0.6);
  await shot(page, `final-${tier}-charge`);
  await waitRelease(page); await waitGame(page, 0.2);
  await shot(page, `final-${tier}-release`);
  const errs = await page.evaluate(n => ArcDirector.errs.slice(n), b.errs);
  ok(`第 100 層 · ${tier} 畫質:放得出來、沒有錯`, !errs.length, errs.join(' | '));
}
/* 手機橫拿:第 100 層換相性那一行(血條下面)不擋操作 */
{
  const p2 = await open(844, 390);
  await boss(p2, 100, 'mid');
  /* 等第一次相性輪換的狀態建好(雲端瀏覽器慢,牆上 0.5 秒可能還沒跑到一幀) */
  await p2.evaluate(async () => { for (let i = 0; i < 400 && !(window.__b && window.__b.affStep != null && document.getElementById('arcBossAff')); i++) await new Promise(r => setTimeout(r, 25)); });
  await waitGame(p2, 0.3);
  await shot(p2, 'final-phone-aff');
  const box = await p2.evaluate(() => { const a = document.getElementById('arcBossAff'); if (!a || a.hidden) return null; const r = a.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, w: r.width, h: innerHeight }; });
  ok('手機橫拿:第 100 層血條下面有怕 / 抗那一行,在畫面上方 30% 以內', !!box && box.w > 50 && box.bottom < box.h * 0.3, JSON.stringify(box));
  await p2.close();
}
await page.close();
await browser.close(); srv.close();
process.exit(report('Boss 典藏特效 · 截圖驗收', lines, errors) ? 0 : 1);
