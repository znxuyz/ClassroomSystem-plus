/* ============================================
   連點畫面不會被放大(3.89.2,使用者 12/31 回報;遊戲畫面規範 11.2)
   ────────────────────────────────────────────
   使用者在手機上連續點畫面,整頁被放大、內容跑出螢幕。這一套用真的觸控手勢盯住:

     1. 每個畫面(登入、學生端各頁、我的島、每個遊戲、抽卡、作業視窗、邏輯挑戰、老師端、說明頁)裡
        沒有任何一個元素是 touch-action: auto —— 新畫面漏掉就會在這裡紅
     2. 照 Safari 的算法把 touch-action 由外往內算一遍,沒有哪一塊被算成 none 而捲不動
     3. 遊戲和 3D 畫面兩指也放不大;一般文字頁面兩指照樣能放大
     4. 連打 12 下,12 下 click 都收到
     5. 帶著放大的畫面走進遊戲會回到原本大小;瀏覽器不給縮的時候,兩指打開、出現提示,縮回去就收掉
     6. 手機上點得到的輸入欄位字級都 ≥16px(iPhone 小於 16 會自動放大)
     7. <html> 上掛著 click(iPhone Safari 要有它才會照 touch-action 關掉空白處的連點放大)
     8. 元件的 CSS 沒有自己寫 manipulation / pan-x / pan-y(Safari 會把內外兩種寫法交集成 none,那一塊捲不動)

   ⚠️ 這裡是 Chromium,它對手機版網頁本來就不做「連點兩下放大」,所以連點放大本身測不到,
      只能測規則有沒有套到每一個地方。iPhone Safari 要在真機上連點確認。
      兩指放大是真的用兩隻手指的觸控事件測的。
============================================ */
import { readFileSync, readdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { loadPlaywright, report, stubCloudSrc, fixtureSrc } from './lib.mjs';

const root = new URL('..', import.meta.url).pathname;
const lines = [], errors = [];
const ok = (n, c, e) => lines.push((c ? '✓ ' : '✗ ') + n + (e !== undefined && e !== '' ? ' — ' + e : ''));

/* ---------- 8. 靜態:寫法 ---------- */
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '');
const own = readdirSync(root + 'css').filter(f => f.endsWith('.css') && f !== 'base.css')
  .flatMap(f => [...strip(readFileSync(root + 'css/' + f, 'utf8')).matchAll(/touch-action:\s*([^;}]+)/g)].map(m => [f, m[1].trim()]))
  .filter(([, v]) => v !== 'none');
ok('元件的 CSS 只寫 touch-action: none,其他交給 base.css', own.length === 0, own.map(x => x.join(': ')).join(', '));
const pages = ['index.html', 'logic/index.html'];
ok('每一頁都載入 00f-touch-zoom.js', pages.every(p => readFileSync(root + p, 'utf8').includes('js/00f-touch-zoom.js')));

/* ---------- 開瀏覽器 ---------- */
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json' };
const srv = createServer(async (req, res) => {
  const p = decodeURIComponent(req.url.split('?')[0]);
  try { const b = await readFile(join(root, p)); res.writeHead(200, { 'content-type': types[extname(p)] || 'application/octet-stream' }); res.end(b); }
  catch (e) { res.writeHead(404); res.end(); }
});
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${srv.address().port}`;
const chromium = await loadPlaywright();
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

async function open(w = 734, h = 393) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  page.on('pageerror', e => { if (!/Failed to fetch|NetworkError|ERR_/.test(e.message)) errors.push(e.message); });
  page.cdp = await ctx.newCDPSession(page);
  page.w = w; page.h = h;
  return page;
}
async function student(page, tab, setup) {
  await page.goto('about:blank');
  await page.goto(base + '/index.html#preview');
  await page.waitForFunction(() => typeof StudentPreviewFrame !== 'undefined' && typeof serializeState === 'function');
  await page.evaluate(stubCloudSrc + fixtureSrc);
  await page.evaluate(([tab, setup]) => {
    localStorage.clear();
    localStorage.setItem('island-gfx', 'low');
    window.__apply(window.__fixture({ students: 4, historyPer: 1, questions: 1 }));
    Object.assign(state.students[0], { pet: 'bear', petName: '小黑', currentPoints: 999, totalPoints: 120 });
    state.arcade = { enabled: true, price: 0, prices: { cards: 0 }, off: { cards: false, puzzle: false }, cards: { single: 5, ten: 45 } };
    if (setup) (0, eval)(setup);
    StudentPreviewFrame.show({ blob: JSON.parse(JSON.stringify(serializeState())), classId: 'C1', studentId: state.students[0].id, tab });
  }, [tab, setup || '']);
  await page.waitForFunction(() => typeof StudentApp !== 'undefined' && StudentApp.student, null, { timeout: 15000 });
  await page.waitForTimeout(500);
}
const go = (page, js, ms = 600) => page.evaluate(js => (0, eval)(js), js).then(() => page.waitForTimeout(ms));
const scale = page => page.evaluate(() => window.visualViewport.scale);
/* 兩隻手指:by > 1 往外撐、< 1 往內捏。用真的觸控事件(合成的 pinch 手勢在 headless 不會動) */
const pinch = async (page, by, x = page.w / 2, y = page.h / 2) => {
  const far = Math.min(x, page.w - x, 170) - 4, near = 20;
  const [from, to] = by > 1 ? [near, Math.min(far, near * by)] : [far, near];
  const send = (type, d) => page.cdp.send('Input.dispatchTouchEvent', { type, touchPoints: d === null ? [] : [{ x: x - d, y, id: 0 }, { x: x + d, y, id: 1 }] });
  await send('touchStart', from);
  for (let i = 1; i <= 8; i++) await send('touchMove', from + (to - from) * i / 8);
  await send('touchEnd', null);
  await page.waitForTimeout(120);
};
const shrink = async page => { for (let i = 0; i < 4 && await scale(page) > 1.01; i++) await pinch(page, .1); };

/* ---------- 1、3、6:一個畫面看過一遍 ---------- */
const seen = [];
async function look(page, name, game) {
  const r = await page.evaluate(() => {
    const auto = new Set(), small = new Set();
    /* Safari:會捲的框重新算起,其他跟外層交集;兩邊寫法不同(例如 manipulation 和 pan-y)就變 none */
    const stuck = new Set(), used = new Map();
    const safari = (e, cs) => {
      const up = used.get(e.parentElement), t = cs.touchAction;
      const scrolls = /auto|scroll/.test(cs.overflowX + cs.overflowY);
      if (!up || scrolls || up.v === 'auto') return { v: t, real: t === 'none' };
      if (t === 'none' || up.v === 'none') return { v: 'none', real: t === 'none' || up.real };
      const both = up.v.split(' ').filter(x => t.split(' ').includes(x));
      return both.length ? { v: both.join(' '), real: false } : { v: 'none', real: false };
    };
    const docs = [document, ...[...document.querySelectorAll('iframe')].map(f => f.contentDocument).filter(Boolean)];
    docs.forEach(d => d.querySelectorAll('html, body, body *').forEach(e => {
      const cs = d.defaultView.getComputedStyle(e);
      const u = safari(e, cs); used.set(e, u);
      if (u.v === 'none' && !u.real) stuck.add(e.tagName.toLowerCase() + '.' + (e.getAttribute('class') || ''));
      if (cs.touchAction === 'auto') auto.add(e.tagName.toLowerCase() + '.' + (e.getAttribute('class') || ''));
      if (e.matches('input:not([type="checkbox"], [type="radio"], [type="range"], [type="color"], [type="file"], [type="hidden"]), select, textarea, [contenteditable="true"]')
        && parseFloat(cs.fontSize) < 16) small.add((e.getAttribute('class') || e.id || e.tagName) + ' ' + cs.fontSize);
    }));
    return { auto: [...auto].slice(0, 5), stuck: [...stuck].slice(0, 5), small: [...small].slice(0, 5), n: document.querySelectorAll('body *').length };
  });
  seen.push(name);
  /* 避開中間的按鈕,四個地方各捏一次 */
  let max = 1;
  for (const [fx, fy] of game ? [[.5, .5], [.2, .5], [.8, .3]] : [[.5, .5]]) { await pinch(page, 5, page.w * fx, page.h * fy); max = Math.max(max, await scale(page)); }
  const bad = [];
  if (r.auto.length) bad.push('沒有規則的元素:' + r.auto.join(', '));
  if (r.stuck.length) bad.push('Safari 上會捲不動:' + r.stuck.join(', '));
  if (r.small.length) bad.push('字太小的欄位:' + r.small.join(', '));
  if (game && max > 1.01) bad.push('兩指放大到 ' + max.toFixed(2));
  if (!game && max < 1.2) bad.push('兩指放不大');
  ok(`${name}${game ? '(兩指也關)' : '(兩指可放大)'}`, bad.length === 0, bad.join(';'));
  if (max > 1.01) await shrink(page);
}

const jobs = [];

/* 登入、老師端、說明頁 */
jobs.push(async () => {
  const p = await open(390, 664);
  await p.goto(base + '/index.html');
  await p.waitForFunction(() => typeof serializeState === 'function' && typeof TouchZoom !== 'undefined');
  await p.waitForTimeout(400);
  await look(p, '登入', false);
  const l = await p.cdp.send('Runtime.evaluate', { expression: 'document.documentElement' });
  const ev = await p.cdp.send('DOMDebugger.getEventListeners', { objectId: l.result.objectId });
  ok('<html> 上掛著 click(iPhone Safari 要靠它)', ev.listeners.some(x => x.type === 'click'));

  await p.evaluate(stubCloudSrc + fixtureSrc);
  await p.evaluate(() => { window.__apply(window.__fixture({ students: 6, historyPer: 2, questions: 2 })); showApp(); });
  await p.waitForTimeout(300);
  await look(p, '老師端', false);
  for (const f of ['privacy.html', 'copyright.html']) { await p.goto(base + '/' + f); await look(p, f, false); }

  const ua = await (async () => { await p.goto(base + '/index.html'); return p.evaluate(() => [
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1',
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/140.0.0.0 Mobile/15E148 Safari/604.1',
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1 Line/15.0.0',
    'Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36'
  ].map(u => TouchZoom.isPhoneSafari(u)).join()); })();
  ok('只有 iPhone 的 Safari 才加 maximum-scale(其他瀏覽器加了會連兩指都關掉)', ua === 'true,false,false,false', ua);
});

/* 學生端:一般頁面(沒開我的島) */
jobs.push(async () => {
  const p = await open(390, 664);
  await student(p, 'pet');
  await look(p, '守護獸房間', true);
  /* 4. 連打:房間空白處和按鈕各 12 下 */
  const n = await p.evaluate(() => { window.__c = 0; window.__d = 0; document.addEventListener('click', () => window.__c++, true); document.addEventListener('pointerdown', () => window.__d++, true); return 0; });
  for (let i = 0; i < 12; i++) await p.touchscreen.tap(p.w * .62, p.h * .30 + (i % 2));
  await p.waitForTimeout(150);
  const c = await p.evaluate(() => [window.__c, window.__d]);
  ok('連打 12 下,每一下都收到', c[0] === 12 && c[1] === 12, `click ${c[0]}、pointerdown ${c[1]}`);
  for (const [t, name] of [['quiz', '測驗'], ['class', '班級'], ['rank', '排行榜'], ['achieve', '成就'], ['shop', '商店'], ['help', '說明']]) {
    await go(p, `StudentApp.setTab('${t}')`, 500);
    await look(p, '學生端 · ' + name, false);
  }
  await go(p, `StudentApp.setTab('arcade')`, 900);
  await look(p, '遊戲大廳', true);
});

/* 開了我的島:3D 島和建築內部 */
jobs.push(async () => {
  const p = await open();
  await student(p, 'island', 'state.features = { off: { island: false } }');
  await p.waitForTimeout(800);
  await look(p, '我的島', true);
  for (const [t, name] of [['quiz', '學習塔'], ['rank', '榮耀廣場'], ['shop', '商店'], ['achieve', '展示館']]) {
    await go(p, `StudentApp.setTab('${t}')`, 900);
    await look(p, '建築內部 · ' + name, true);
  }
  await go(p, `StudentApp.setTab('help')`, 900);
  await look(p, '建築內部 · 說明手冊', false);
});

/* 地下城:大廳、備戰、戰鬥、暫停 */
jobs.push(async () => {
  const p = await open();
  await student(p, 'arcade');
  await p.evaluate(async () => {
    await ArcLobby.load();
    const m = ArcMeta.data;
    m.schools = ['rune', 'tarot']; m.seenIntro = true; m.seenControls = true; m.tower.floor = 21; m.cleared = 20;
    ArcMeta.save = () => {};
    StudentApp.arcadeGame = 'dungeon'; StudentApp.render();
  });
  await p.waitForTimeout(900);
  await look(p, '地下城 · 大廳', true);
  await go(p, `ArcLobby.openPrep('sound')`);
  await look(p, '地下城 · 備戰聲音', true);
  await go(p, `ArcLobby.closePrep(); ArcLobby.openBoard('school')`);
  await look(p, '地下城 · 排行榜', true);
});

/* 卡牌、拼圖 */
jobs.push(async () => {
  const p = await open();
  await student(p, 'arcade');
  await go(p, `ArcHub.open('cards')`, 1200);
  await look(p, '卡牌收藏 · 抽卡', true);
  await go(p, `CardGame.setView ? CardGame.setView('book') : CardGame.go('book')`, 700);
  await look(p, '卡牌收藏 · 圖鑑', true);
  await p.evaluate(async () => { await ArcLobby.load(); PuzGame.data().seen = Object.fromEntries(Object.keys(PuzGame.INFO).flatMap(k => [[k, 1], ['if-' + k, 1]])); StudentApp.arcadeGame = null; ArcHub.open('puzzle'); });
  await p.waitForTimeout(500);
  await look(p, '拼圖指揮隊 · 主畫面', true);
  await go(p, `PuzGame.game = 'push'; PuzGame.ch = 0; PuzGame.openLevel(1)`, 400);
  await look(p, '拼圖指揮隊 · 關卡', true);
});

/* 積木冒險的編輯器(老師端試做和學生端是同一個)、邏輯挑戰 */
jobs.push(async () => {
  const p = await open(390, 664);
  await student(p, 'blocks');
  await p.evaluate(() => {
    StudentApp.blockTasks = [{ id: 'b1', name: '亮出笑臉', spec: '開機亮笑臉', points: 3, status: 'open' }];
    StudentApp.myBlockWork = {};
    StudentApp.setTab('blocks');
    StudentApp.bkOpen('b1');
  });
  await p.waitForTimeout(700);
  ok('積木編輯器有打開', await p.evaluate(() => !!document.querySelector('.bk-editor')));
  await look(p, '積木冒險 · 編輯器', true);
  await go(p, `StudentApp.setTab('logic')`, 2500);
  ok('邏輯挑戰有打開', await p.evaluate(() => !!(document.getElementById('logicFrame') || {}).contentDocument));
  await look(p, '邏輯挑戰', true);
});

/* 5. 帶著放大的畫面走進遊戲 */
jobs.push(async () => {
  const p = await open();
  await student(p, 'class');
  await pinch(p, 5);
  const a = await scale(p);
  await p.evaluate(() => { StudentApp.setTab('pet'); document.body.click(); });
  await p.waitForFunction(() => visualViewport.scale < 1.02 && !TouchZoom._trying, null, { timeout: 15000 }).catch(() => {});
  const b = await scale(p);
  ok('在文字頁放大後走進房間,自動回到原本大小', a > 1.2 && b < 1.02, `${a.toFixed(2)} → ${b.toFixed(2)}`);
  ok('viewport 設定有還原', await p.evaluate(() => document.querySelector('meta[name="viewport"]').content) === 'width=device-width, initial-scale=1.0');

  /* 瀏覽器不給縮(iPhone Safari):把 reset 換成什麼都不做 */
  await p.evaluate(() => { TouchZoom.reset = done => done(); StudentApp.setTab('class'); });
  await p.waitForTimeout(300);
  await pinch(p, 5);
  await p.evaluate(() => { StudentApp.setTab('pet'); document.body.click(); });
  await p.waitForFunction(() => document.querySelector('.zoom-tip'), null, { timeout: 6000 }).catch(() => {});
  const t = await p.evaluate(() => {
    const e = document.querySelector('.zoom-tip'), vv = window.visualViewport;
    if (!e) return null;
    const r = e.getBoundingClientRect();
    return { in: r.left >= vv.offsetLeft - 1 && r.right <= vv.offsetLeft + vv.width + 1 && r.top >= vv.offsetTop - 1 && r.bottom <= vv.offsetTop + vv.height,
      room: getComputedStyle(document.querySelector('.room')).touchAction };
  });
  ok('縮不回來時出現提示、在看得到的範圍裡,房間也能用兩指', !!t && t.in && t.room === 'manipulation', JSON.stringify(t));
  if (process.env.SHOTS_DIR) await p.screenshot({ path: process.env.SHOTS_DIR + '/zoom-tip.png' });
  await shrink(p);
  await p.waitForTimeout(500);
  const z = await p.evaluate(() => [window.visualViewport.scale, !!document.querySelector('.zoom-tip'), getComputedStyle(document.querySelector('.room')).touchAction].join());
  ok('兩指縮回去之後提示收掉、房間恢復原本的拖曳', z === '1,false,none', z);
});

const only = process.argv[2];
await Promise.all(jobs.filter((_, i) => !only || only.split(',').includes(String(i))).map((j, i) => j().catch(e => errors.push(`第 ${i} 組:${e.message.split('\n')[0]}`))));
await browser.close(); srv.close();
process.exit(report('連點不放大(' + seen.length + ' 個畫面)', lines, errors) ? 0 : 1);
