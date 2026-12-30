/* ============================================
   秘儀地城 · 遺物專屬特效 3.1 的截圖驗收(3.74.0,使用者 12/30「全遺物專屬特效重製與同質化稽核」)
   ────────────────────────────────────────────
   在真的 Chromium 裡進地下城,把有專屬特效的遺物(ArcFx3.RS.sig,第一批通用 50 件)一件一件:
     拿到(G.addRelic,模型出場)拍一張、直接放核心演出(K.relicFire(id,'direct'))拍兩張。
   截圖存到 SHOTS_DIR/relic/(CI「載具畫面檢查」screens=relic 推到 layout-shots 分支)。
   盯住的事:畫面不是空白、特效 3.0 / 導演層沒有收到錯誤。只看長相,不碰數值。
============================================ */
import { mkdirSync } from 'node:fs';
import { loadPlaywright, stubCloudSrc, fixtureSrc, report } from './lib.mjs';

const chromium = await loadPlaywright();
const shots = (process.env.SHOTS_DIR || new URL('./_shots/', import.meta.url).pathname) + '/relic';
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
    m.tower.floor = 11; m.cleared = 10;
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

const waitGame = (page, sec) => page.evaluate(async sec => { const G = ArcGame, t0 = G.time; for (let i = 0; i < 600 && G.time - t0 < sec; i++) await new Promise(r => setTimeout(r, 25)); }, sec);
/* 特效時間(ArcDirector.X.now)跟遊戲時間在雲端軟體算圖時會差很多(一格很慢、遊戲時間每格有上限):發動後的截圖用特效時間等 */
const waitFx = (page, sec) => page.evaluate(async sec => { const X = ArcDirector.X, t0 = X.now; for (let i = 0; i < 800 && X.now - t0 < sec; i++) await new Promise(r => setTimeout(r, 15)); }, sec);
const shot = (page, name) => page.screenshot({ path: `${shots}/${name}.png`, timeout: 120000 });
const notBlank = page => page.evaluate(() => {
  const c = ArcGame.renderer && ArcGame.renderer.domElement; if (!c) return 0;
  try { ArcGame.renderer.render(ArcGame.scene, ArcGame.camera); } catch (e) { }
  const g = document.createElement('canvas'); g.width = 64; g.height = 40; const x = g.getContext('2d'); x.drawImage(c, 0, 0, 64, 40);
  const d = x.getImageData(0, 0, 64, 40).data; let mn = 765, mx = 0; for (let i = 0; i < d.length; i += 4) { const v = d[i] + d[i + 1] + d[i + 2]; mn = Math.min(mn, v); mx = Math.max(mx, v); } return mx - mn;
});

const page = await open(960, 600);
/* 戰鬥房、兩隻不動的怪(有些遺物打在敵人身上),主角不會死 */
await page.evaluate(v => { window.__relicOnly = v; }, process.env.RELIC_ONLY || '');
const ids = await page.evaluate(async () => {
  const G = ArcGame;
  ArcVfx.setTier('high');
  G.phase = 'fight'; G.room = { id: 'shot', kind: 'fight', links: {}, d: 3 };
  try { G.startWave(3); } catch (e) { }
  for (let i = 0; i < 40 && !G.enemies.length; i++) await new Promise(r => setTimeout(r, 50));
  window.__hold = setInterval(() => {
    G.p.hp = G.p.maxHp = 99999; G.p.x = 0; G.p.z = 2;
    G.enemies.forEach((e, i) => { e.x = i % 2 ? 2.2 : -2.2; e.z = -1.5 - (i >> 1); e.cd = 99; e.spd = 0; e.hp = e.maxHp; });
  }, 50);
  const all = Object.keys((ArcFx3.RS || {}).sig || {});
  /* RELIC_ONLY=relic:rune,tarot:只拍這幾派(gen = 通用);CI 一次最多 60 分鐘,一件約一分鐘 */
  const only = (window.__relicOnly || '').split(':')[1];
  if (!only) return all;
  const pools = only.split(',').map(x => x.trim()).filter(Boolean);
  return all.filter(id => { const d = ARC_RELICS.find(r => r.id === id); return d && pools.includes(d.pool); });
});
ok('有專屬特效的遺物(這次拍的)≥ 1 件', ids.length >= 1, String(ids.length));
const n0 = await page.evaluate(() => ({ a: ArcFx3.errs.length, d: ArcDirector.errs.length }));
for (const id of ids) {
  const r = await page.evaluate(id => { const G = ArcGame; G.relics.length = 0; try { G.addRelic(id); } catch (e) { return String(e && e.message || e); } return ''; }, id);
  await waitGame(page, 0.9);
  await shot(page, `${id}-1get`);
  await waitGame(page, 1.4);
  await page.evaluate(id => { try { ArcFx3.K.relicFire(id, 'direct'); } catch (e) { } }, id);
  await waitFx(page, 0.3);
  await shot(page, `${id}-2fire`);
  await waitFx(page, 0.4);
  await shot(page, `${id}-3fire`);
  const blank = await notBlank(page);
  if (r || blank <= 40) ok(`${id}:拿到、直接放,畫面不是空白`, false, r || 'blank=' + blank);
  await waitGame(page, 1.2);
}
const errs = await page.evaluate(n => ArcFx3.errs.slice(n.a).concat(ArcDirector.errs.slice(n.d)), n0);
ok(`${ids.length} 件遺物拿到與直接放都拍了,特效沒有錯`, !errs.length, errs.slice(0, 6).join(' | '));
/* 低畫質:同樣幾件不出錯 */
await page.evaluate(() => ArcVfx.setTier('low'));
for (const id of ids.slice(0, 6)) { await page.evaluate(id => { ArcGame.relics.length = 0; ArcGame.addRelic(id); }, id); await waitGame(page, 1.6); await page.evaluate(id => ArcFx3.K.relicFire(id, 'direct'), id); await waitFx(page, 0.35); await shot(page, `low-${id}`); await waitGame(page, 1); }
const errs2 = await page.evaluate(n => ArcFx3.errs.slice(n.a).concat(ArcDirector.errs.slice(n.d)), n0);
ok('低畫質 6 件也沒有錯', !errs2.length, errs2.slice(0, 4).join(' | '));
await page.close();
await browser.close(); srv.close();
process.exit(report('遺物專屬特效 3.1 · 截圖驗收', lines, errors) ? 0 : 1);
