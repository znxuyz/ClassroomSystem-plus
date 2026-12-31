/* ============================================
   地下城「特效」「音效」兩條低中高滑桿(3.91.0,js/arcade/08e-levels.js)
   ────────────────────────────────────────────
   真的瀏覽器、iPhone 橫拿 734×393、真的觸控事件:
     1. 沒選過:照這台裝置原本的規則(arc-gfx 有選就跟它、沒選看裝置),什麼都不寫進 localStorage
     2. 點文字、點軌道、拖、方向鍵都能換;拖的時候頁面不捲
     3. 備戰和遊戲設定是同一份;重新整理還在
     4. 打到一半換特效:馬上生效;場地畫質 G.gfx、卡牌收藏的 arc-gfx 不動
     5. 太慢自動降檔不改玩家存的選擇,再點同一檔就重試
     6. 音效:同時幾個 低 < 中 < 高,滿了的時候受傷、預警、Boss 一定響;背景音樂的品質不動;聲音關著不放示範
     node tests/75-arcade-levels.mjs
============================================ */
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { loadPlaywright, report, stubCloudSrc, fixtureSrc } from './lib.mjs';

const root = new URL('..', import.meta.url).pathname, lines = [], errors = [];
const ok = (n, c, e) => lines.push((c ? '✓ ' : '✗ ') + n + (e !== undefined && e !== '' ? ' — ' + e : ''));
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json' };
const srv = createServer(async (req, res) => {
  try { const p = decodeURIComponent(req.url.split('?')[0]), b = await readFile(join(root, p)); res.writeHead(200, { 'content-type': types[extname(p)] || 'application/octet-stream' }); res.end(b); }
  catch (e) { res.writeHead(404); res.end(); }
});
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${srv.address().port}`;
const chromium = await loadPlaywright();
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });

async function context(store) {
  const ctx = await browser.newContext({ viewport: { width: 734, height: 393 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
  await ctx.route(u => u.hostname !== '127.0.0.1', r => r.abort());
  if (store) await ctx.addInitScript(s => { try { if (!sessionStorage.__seed) { sessionStorage.__seed = 1; Object.entries(s).forEach(([k, v]) => localStorage.setItem(k, v)); } } catch (e) { } }, store);
  const page = await ctx.newPage();
  page.on('pageerror', e => { if (!/Failed to fetch|NetworkError|ERR_/.test(e.message)) errors.push(e.message); });
  page.cdp = await ctx.newCDPSession(page);
  return page;
}
async function boot(page) {
  await page.goto('about:blank');
  await page.goto(base + '/index.html#preview');
  await page.waitForFunction(() => typeof StudentPreviewFrame !== 'undefined' && typeof serializeState === 'function');
  await page.evaluate(stubCloudSrc + fixtureSrc);
  await page.evaluate(async () => {
    window.__apply(window.__fixture({ students: 4, historyPer: 1, questions: 1 }));
    state.arcade = { enabled: true, price: 0, prices: {}, off: {} };
    StudentPreviewFrame.show({ blob: JSON.parse(JSON.stringify(serializeState())), classId: 'C1', studentId: state.students[0].id, tab: 'arcade' });
    await ArcLobby.load();
    const m = ArcMeta.data; m.schools = ['rune']; m.seenIntro = m.seenControls = true; m.tower.floor = 1; ArcMeta.save = () => {};
    StudentApp.arcadeGame = 'dungeon'; StudentApp.render();
  });
  await page.waitForTimeout(600);
}
const now = page => page.evaluate(() => ({ fx: ArcLevels.get('fx'), sfx: ArcLevels.get('sfx'), pf: ArcLevels.picked('fx'), ps: ArcLevels.picked('sfx'),
  sf: localStorage.getItem('arc_fx_level'), ss: localStorage.getItem('arc_sfx_level'), gfx: localStorage.getItem('arc-gfx'),
  tier: ArcVfx.tier, k: SoundKit.sfxQuality(), km: SoundKit.quality(), scene: ArcGame.running ? ArcGame.gfx : null }));
const ui = (page, k) => page.evaluate(k => [...document.querySelectorAll(`.arc-lv[data-lv="${k}"]`)].map(el => ({ v: +el.querySelector('[role=slider]').getAttribute('aria-valuenow'),
  t: el.querySelector('[role=slider]').getAttribute('aria-valuetext'), now: el.querySelector('.arc-lv-now').textContent, note: el.querySelector('.arc-lv-note').textContent })), k);
const boxOf = (page, k) => page.evaluate(k => { const r = document.querySelector(`.arc-lv[data-lv="${k}"] .arc-lv-ctl`).getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; }, k);
const touch = (page, type, x, y) => page.cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
/* f:0 低、0.5 中、1 高;v:0 上面(軌道)、1 下面(字) */
async function tap(page, k, f, v = 0.3) { const b = await boxOf(page, k), x = b.x + 24 + (b.w - 48) * f, y = b.y + b.h * v; await touch(page, 'touchStart', x, y); await touch(page, 'touchEnd'); await page.waitForTimeout(80); }
async function drag(page, k, from, to) {
  const b = await boxOf(page, k), X = f => b.x + 24 + (b.w - 48) * f, y = b.y + b.h * 0.3;
  await touch(page, 'touchStart', X(from), y);
  for (let i = 1; i <= 8; i++) { await touch(page, 'touchMove', X(from + (to - from) * i / 8), y + i * 6); await page.waitForTimeout(16); }   // 手指會歪,一邊往下偏
  const mid = await page.evaluate(k => document.querySelector(`.arc-lv[data-lv="${k}"]`).classList.contains('is-drag'), k);
  await touch(page, 'touchEnd'); await page.waitForTimeout(80);
  return mid;
}
const openPrep = page => page.evaluate(() => { ArcLobby.openPrep('sound'); });
const play = async page => { await page.evaluate(async () => { ArcLobby.closePrep(); await ArcLobby.launch(); }); await page.waitForTimeout(2500); await page.evaluate(() => { ArcUI.closeModal(); ArcGame.paused = true; }); };

/* ---------- 1. 沒選過 ---------- */
for (const [name, store, want] of [['觸控裝置、什麼都沒設', null, 'mid'], ['場地畫質選過低', { 'arc-gfx': 'low' }, 'low'], ['場地畫質選過高', { 'arc-gfx': 'high' }, 'high']]) {
  const page = await context(store); await boot(page); await openPrep(page); await page.waitForTimeout(300);
  const a = await now(page), u = await ui(page, 'fx');
  ok(`沒選過(${name}):跟以前一樣用「${want}」,滑桿停在那裡,不寫進這台裝置`, a.fx === want && a.sfx === want && !a.sf && !a.ss && a.k === want && u.length === 1 && u[0].v === ['low', 'mid', 'high'].indexOf(want), JSON.stringify(a));
  if (!store) {
    await play(page);
    const b = await now(page);
    ok('沒選過:進場後特效等級照原本的規則', b.tier === 'mid' && !b.pf, JSON.stringify(b));
  }
  await page.context().close();
}

/* ---------- 2. 操作 ---------- */
const page = await context({ 'arc-gfx': 'mid' }); await boot(page); await openPrep(page); await page.waitForTimeout(300);
const seq = [];
for (const [f, v] of [[0, 0.3], [1, 0.3], [0.5, 0.9], [0, 0.9], [1, 0.9]]) { await tap(page, 'fx', f, v); seq.push((await now(page)).sf); }
ok('點軌道、點「低」「中」「高」三個字都會跳過去', seq.join() === 'low,high,mid,low,high', seq.join());
await tap(page, 'fx', 0.32); const near = (await now(page)).sf; ok('點在兩檔中間,跳到比較近的那一檔', near === 'mid', near);
const sc0 = await page.evaluate(() => [scrollY, ...[...document.querySelectorAll('*')].filter(e => e.scrollTop > 0).map(e => e.scrollTop)].join());
const dr = await drag(page, 'sfx', 0.5, 0), d1 = (await now(page)).ss; await drag(page, 'sfx', 0, 1); const d2 = (await now(page)).ss;
const sc1 = await page.evaluate(() => [scrollY, ...[...document.querySelectorAll('*')].filter(e => e.scrollTop > 0).map(e => e.scrollTop)].join());
ok('按住圓鈕可以拖:中 → 低 → 高', dr && d1 === 'low' && d2 === 'high', `${d1},${d2}`);
ok('拖的時候頁面沒有跟著捲', sc0 === sc1, `${sc0} → ${sc1}`);
await page.focus('.arc-lv[data-lv="sfx"] [role=slider]');
const ks = []; for (const k of ['ArrowLeft', 'Home', 'ArrowLeft', 'ArrowRight', 'End', 'ArrowRight']) { await page.keyboard.press(k); ks.push((await now(page)).ss); }
ok('鍵盤:左右、Home、End,到底就停', ks.join() === 'mid,low,low,mid,high,high', ks.join());
const u1 = (await ui(page, 'sfx'))[0]; ok('上面寫的、讀出來的、說明都跟著換', u1.now === '高' && u1.t === '高' && /一次響最多|聲音現在關著/.test(u1.note), JSON.stringify(u1));

/* ---------- 3. 記住、兩處同一份 ---------- */
await tap(page, 'fx', 0); await tap(page, 'sfx', 0.5);
await boot(page); await openPrep(page); await page.waitForTimeout(300);
const r1 = [(await ui(page, 'fx'))[0].t, (await ui(page, 'sfx'))[0].t].join(); ok('重新整理之後還在', r1 === '低,中', r1);
await play(page);
let s = await now(page); ok('進場就用選的那一檔', s.tier === 'low' && s.k === 'mid', JSON.stringify(s));
const scene0 = await page.evaluate(() => JSON.stringify([ArcGame.gfx, ArcGame.renderer.getPixelRatio(), ArcGame.renderer.shadowMap && ArcGame.renderer.shadowMap.enabled]));
await page.evaluate(() => { ArcUI.pauseMenu(); ArcUI.settings(); }); await page.waitForTimeout(300);
const r2 = [(await ui(page, 'fx')).slice(-1)[0].t, (await ui(page, 'sfx')).slice(-1)[0].t].join(); ok('遊戲設定裡的滑桿跟備戰一樣', r2 === '低,中', r2);

/* ---------- 4. 打到一半換 ---------- */
await tap(page, 'fx', 1); s = await now(page); ok('打到一半從低換到高:特效馬上變成高', s.tier === 'high' && s.sf === 'high', JSON.stringify(s));
await tap(page, 'fx', 0.5); s = await now(page); ok('再換成中:馬上變成中', s.tier === 'mid', s.tier);
const scene1 = await page.evaluate(() => JSON.stringify([ArcGame.gfx, ArcGame.renderer.getPixelRatio(), ArcGame.renderer.shadowMap && ArcGame.renderer.shadowMap.enabled]));
ok('場地畫質、解析度、影子、卡牌收藏的設定都沒被動到', scene0 === scene1 && s.gfx === 'mid', `${scene0} ${scene1} ${s.gfx}`);
await tap(page, 'sfx', 0); s = await now(page); ok('音效換成低:音效是低,背景音樂的品質不動', s.k === 'low' && s.km === 'mid', JSON.stringify(s));
await page.evaluate(() => { ArcUI.closeModal(); }); 

/* 換完真的還能打:三檔各放一招、跑一秒,沒有例外,也真的有東西畫出來 */
const cast = await page.evaluate(() => {
  const G = ArcGame, o = {};
  for (const lv of ['low', 'mid', 'high', 'low']) {
    ArcLevels.set('fx', lv); G.setSchool('rune'); G.clearArena(); G.phase = 'fight'; G.paused = false; G.p.energy = 999; G.p.invuln = 99;
    const e = G.spawnAt({ x: G.p.x, z: G.p.z - 3 }, 'brute', { delay: 0.01 }); e.hp = e.maxHp = 1e6; e.speed = 0; e.cd = 99;
    for (let i = 0; i < 6; i++) G.update(1 / 30);
    G.hand[0] = { id: 'kenaz', t: 0 }; G.sel = [0]; const h = e.hp; G.cast(); let peak = 0;
    const count = () => { let n = 0; G.scene.traverseVisible(x => { if (x.isMesh || x.isPoints || x.isSprite) n++; }); return n; }, base = count();
    for (let i = 0; i < 30; i++) { G.update(1 / 30); peak = Math.max(peak, count() - base); } G.draw();
    o[lv] = [ArcVfx.tier, h - e.hp > 0, peak];
  }
  G.paused = true; return o;
});
ok('三檔各放一招:都打得到、都有畫出來、等級對', ['low', 'mid', 'high'].every(l => cast[l][0] === l && cast[l][1] && cast[l][2] > 0) && cast.low[2] <= cast.mid[2] && cast.mid[2] < cast.high[2], JSON.stringify(cast));

const rich = await page.evaluate(() => {
  const G = ArcGame, X = ArcDirector.X, o = {}; ArcLevels.set('fx', 'high'); o.on = X.rich();
  G.ringMark(0, 0, 2, 0xff0000, 1); o.quiet = X.richQuiet(); for (let i = 0; i < 36; i++) G.update(1 / 30); o.after = X.richQuiet();
  const p = ArcVfx.picked; ArcVfx.picked = null; o.auto = X.rich(); ArcVfx.picked = p; ArcLevels.set('fx', 'mid'); o.mid = X.rich(); return o;
});
ok('「高」多加的那一層:自己選高才有;怪物的危險圈亮著時讓開,熄了再回來', rich.on && rich.quiet && !rich.after && !rich.auto && !rich.mid, JSON.stringify(rich));

/* ---------- 5. 太慢自動降 ---------- */
const drop = await page.evaluate(() => {
  ArcLevels.set('fx', 'high'); ArcVfx._autoDrops = (ArcVfx._autoDrops || 0) + 1; ArcVfx.setTier('mid', true);
  const a = { tier: ArcVfx.tier, saved: localStorage.getItem('arc_fx_level'), get: ArcLevels.get('fx'), note: ArcLevels.note('fx') };
  ArcLevels.set('fx', 'high'); a.again = ArcVfx.tier; a.note2 = ArcLevels.note('fx'); return a;
});
ok('太慢自動降檔:存的還是「高」,說明會講現在先用哪一檔', drop.tier === 'mid' && drop.saved === 'high' && drop.get === 'high' && /先用「中」/.test(drop.note), JSON.stringify(drop));
ok('再點一次「高」就回到高', drop.again === 'high' && !/先用/.test(drop.note2), drop.note2);

/* ---------- 6. 音效 ---------- */
const snd = await page.evaluate(async () => {
  const K = SoundKit, out = { n: {}, must: {} };
  ArcAudio.setOn(true); K.unlock(); await new Promise(r => setTimeout(r, 300));
  for (const lv of ['low', 'mid', 'high']) {
    ArcLevels.set('sfx', lv); K._A.active = []; const t = K._A.ctx.currentTime; let n = 0;
    for (let i = 0; i < 40; i++) if (K._admit('hit', t)) { K._A.active.push({ end: t + 5, pri: 1, g: null }); n++; }
    out.n[lv] = n;
    out.must[lv] = ['hurt', 'warnShot', 'warnCast', 'bossIntro', 'bossPhase', 'bossCharge', 'ultCast'].filter(x => K._PRI[x] === 3 && !K._admit(x, t));
    K._A.active = [];
  }
  const s0 = K.sfx; let c = 0; K.sfx = function () { c++; return s0.apply(this, arguments); };
  await new Promise(r => setTimeout(r, 800)); c = 0; ArcLevels.set('sfx', 'high', true); await new Promise(r => setTimeout(r, 700)); out.demo = c;
  ArcAudio.setOn(false); await new Promise(r => setTimeout(r, 800)); c = 0; ArcLevels.set('sfx', 'low', true); await new Promise(r => setTimeout(r, 700)); out.off = c; out.offNote = ArcLevels.note('sfx');
  K.sfx = s0; return out;
});
ok('同時可以響幾個:低 < 中 < 高', snd.n.low < snd.n.mid && snd.n.mid < snd.n.high, JSON.stringify(snd.n));
ok('滿了的時候,受傷、預警、Boss 的聲音三檔都一定響', Object.values(snd.must).every(x => !x.length), JSON.stringify(snd.must));
ok('換完音效會放一小段示範', snd.demo >= 4, snd.demo);
ok('聲音關著:不放示範,說明寫打開之後會用哪一檔', snd.off === 0 && /關著.*低/.test(snd.offNote), `${snd.off} ${snd.offNote}`);

ok('沒有 JS 錯誤', !errors.length, errors.slice(0, 4).join(' | '));
await browser.close(); srv.close();
report('地下城低中高滑桿', lines);
