/* ============================================
   拼圖指揮隊(遊戲大廳,js/arcade/10*-puz*.js)
   ────────────────────────────────────────────
   1. 關卡資料:96 關、id 不重複、拼圖種類對
   2. 規則:推、撞牆、彈角、傳送、軌道、對戰的四種動作、畫圖的整數座標
   3. 每一關都有解、而且目標塊數做得到 —— **現場用解題程式算**,答案不寫在這裡(公開倉庫)。
      畫圖機目標 6 塊以上的現場算太久,改成比對指紋:題目被改過就會紅,要重新確認有解再更新指紋
   4. 從大廳點進去真的玩一關:排、執行、過關、存星星、開下一章
   5. 不影響積分與守護獸;老師加分不會洗掉排到一半的拼圖;切走就停
============================================ */
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { loadPlaywright, openApp, prepare, report } from './lib.mjs';

const require = createRequire(import.meta.url);
const P = require('../js/arcade/10-puz-rules.js'), L = require('../js/arcade/10b-puz-levels.js');
const lines = [];
const ok = (n, c, e) => lines.push((c ? '✓ ' : '✗ ') + n + (e !== undefined && e !== '' ? ' — ' + e : ''));
const flat = g => L[g].flatMap(c => c.levels.map(l => ({ ...l, ops: c.ops })));
const all = ['push', 'duel', 'pen'].flatMap(flat);

/* ---------- 1. 資料 ---------- */
ok('推箱子 40、對戰 24、畫圖機 32,共 96 關,一章 8 關', flat('push').length === 40 && flat('duel').length === 24 && flat('pen').length === 32 && Object.values(L).flat().every(c => c.levels.length === 8));
ok('關卡 id 沒有重複(星星用 id 存)', new Set(all.map(l => l.id)).size === 96);
const same = all.map(l => l.map ? l.map.join() + l.face : l.goal || [l.me, l.foe, l.intro, l.loop].join('/'));
ok('沒有兩關是同一題', new Set(same).size === 96, all.filter((l, i) => same.indexOf(same[i]) !== i).map(l => l.id).join(' '));
ok('最多塊數都比目標多', all.every(l => l.max > l.t), all.filter(l => l.max <= l.t).map(l => l.id).join(' '));
ok('關卡檔裡沒有解答欄位', !/\b(str|ans|answer|sol|prog)\s*:/.test(readFileSync(new URL('../js/arcade/10b-puz-levels.js', import.meta.url), 'utf8')));

/* ---------- 2. 規則 ---------- */
const go = (map, face, s) => P.run('push', { map, face }, [...s]);
ok('推箱子進目標就過關', go(['######', '#@$.o#', '######'], 1, 'FF').ok);
ok('撞牆會停,不過關', !go(['####', '#@$#', '####', '#$o#', '####'], 1, 'F').ok);
ok('彈角牆讓箱子轉九十度', go(['#####', '#@$\\#', '###o#', '#####'], 1, 'F').ok);
ok('傳送門從另一扇的前面出來', go(['######', '#@$A##', '######', '##A.o#', '######'], 1, 'FF').ok);
ok('軌道把箱子送到底', go(['########', '#@$>>>o#', '########'], 1, 'F').ok);
const duel = (l, s) => P.run('duel', l, [...s]);
ok('對戰:蓄力後攻擊扣 3、硬殼擋攻擊', duel({ me: 1, foe: 3, loop: ['rest'] }, 'CA').ok && !duel({ me: 1, foe: 1, loop: ['wall'] }, 'A').ok);
ok('對戰:防禦擋大招;沒擋扣 3', duel({ me: 1, foe: 1, loop: ['big', 'rest'] }, 'GA').ok && !duel({ me: 3, foe: 2, loop: ['big', 'rest'] }, 'AA').ok);
const hex = flat('pen').find(l => l.name === '蜂巢');
ok('畫圖:六十度繞兩圈座標不會跑掉', P.run('pen', hex, [{ n: 9, body: ['D', 'S'] }]).ok);

/* ---------- 3. 每一關都做得到 ---------- */
/* n 塊以內能排出的所有程式,展開成字串(去重) */
function programs(ops, max, cap) {
  const S = [new Set([''])], I = [null], best = new Map([['', 0]]);
  for (let n = 1; n <= max; n++) {
    const it = new Set(n === 1 ? ops : []);
    if (n > 1) for (const s of S[n - 1]) if (s) for (let r = 2; r <= 9 && s.length * r <= cap; r++) it.add(s.repeat(r));
    I[n] = [...it]; S[n] = new Set();
    for (let k = 1; k <= n; k++) for (const p of S[n - k]) for (const q of I[k]) {
      const t = p + q;
      if (t.length <= cap && !best.has(t)) { best.set(t, n); S[n].add(t); }
    }
  }
  return best;
}
/* 一串動作最少要幾塊(可以用重複) */
function cost(s) {
  const n = s.length, c = Array.from({ length: n + 1 }, () => Array(n + 1).fill(0));
  for (let len = 1; len <= n; len++) for (let i = 0, j = len; j <= n; i++, j++) {
    let b = len === 1 ? 1 : 1e9;
    for (let k = i + 1; k < j; k++) b = Math.min(b, c[i][k] + c[k][j]);
    for (let r = 2; r <= 9; r++) if (len % r === 0) { const u = s.slice(i, i + len / r); if (u.repeat(r) === s.slice(i, j)) b = Math.min(b, 1 + c[i][i + len / r]); }
    c[i][j] = b;
  }
  return c[0][n];
}
const G = P.GAMES;
const key = s => `${s.cat.x},${s.cat.y},${s.cat.d}#${s.boxes.map(b => b.x + ',' + b.y).sort().join('|')}`;
/* 推箱子:先走遍所有局面算出離終點幾步,再照步數往下找第一個塊數 ≤ 目標的走法 */
function pushOk(l) {
  const st = G.push.start(l), seen = new Set([key(st)]), q = [st], rev = new Map(), dg = new Map(), end = [];
  for (let i = 0; i < q.length; i++) {
    const s = q[i], k = key(s);
    if (G.push.won(l, s)) { dg.set(k, 0); end.push(k); continue; }
    for (const op of 'FLRU') {
      const r = G.push.step(l, s, op);
      if (r.bump) continue;
      const k2 = key(r.state);
      if (!seen.has(k2)) { seen.add(k2); q.push(r.state); }
      if (!rev.has(k2)) rev.set(k2, []);
      rev.get(k2).push(k);
    }
  }
  for (let i = 0; i < end.length; i++) for (const p of rev.get(end[i]) || []) if (!dg.has(p)) { dg.set(p, dg.get(end[i]) + 1); end.push(p); }
  const min = dg.get(key(st));
  if (min === undefined) return false;
  if (!l.ops.includes('N')) return min === l.t;          // 沒有重複:目標就是最少步數
  let n = 0;
  const dfs = (s, str, left) => {
    if (n > 8000) return false;
    if (G.push.won(l, s)) { n++; return cost(str) <= l.t; }
    for (const op of left ? 'FLRU' : '') {
      const r = G.push.step(l, s, op), d = r.bump ? undefined : dg.get(key(r.state));
      if (d !== undefined && d <= left - 1 && dfs(r.state, str + op, left - 1)) return true;
    }
    return false;
  };
  return dfs(st, '', min + 4);
}
const badPush = flat('push').filter(l => !pushOk(l)).map(l => l.id);
ok('推箱子 40 關:目標塊數都做得到', !badPush.length, badPush.join(' '));

const run = (g, l, s) => { let st = G[g].start(l); for (const o of s) { const r = G[g].step(l, st, o); if (r.bump) return false; st = r.state; if (r.end) break; } return G[g].won(l, st); };
const dp = [...programs(['A', 'G', 'C'], 7, 30)].sort((a, b) => a[1] - b[1]);
const badDuel = flat('duel').filter(l => { const f = dp.find(([s]) => s && run('duel', l, s)); return !f || f[1] !== l.t; }).map(l => l.id);
ok('對戰 24 關:目標就是最少塊數', !badDuel.length, badDuel.join(' '));

const small = flat('pen').filter(l => l.t <= 4), big = flat('pen').filter(l => l.t > 4);
const badPen = small.filter(l => { const ps = programs([...l.ops].filter(o => o !== 'N'), l.t, 40); return ![...ps.keys()].some(s => s && run('pen', l, s)); }).map(l => l.id);
ok(`畫圖機目標 4 塊以內的 ${small.length} 關做得到`, !badPen.length, badPen.join(' '));
const print = createHash('sha1').update(big.map(l => [l.id, l.t, l.goal].join()).join('|')).digest('hex').slice(0, 12);
ok(`畫圖機其餘 ${big.length} 關的題目沒被動過(動了要重新確認有解)`, print === '2e10ab86961c', print);

/* ---------- 4. 真的玩 ---------- */
const chromium = await loadPlaywright();
const { page, errors, close } = await openApp(chromium, { width: 1280, height: 800 });
await prepare(page);
await page.evaluate(() => {
  localStorage.clear();
  window.__apply(window.__fixture({ students: 3, historyPer: 1, questions: 1 }));
  state.arcade = { enabled: true, price: 0, prices: {}, off: {} };
  showApp(); StudentPreview.studentId = state.students[0].id; navGoItem('preview', 'preview', '');
});
await page.waitForTimeout(2500);
const F = () => page.frames().find(f => f !== page.mainFrame());
await page.evaluate(() => StudentPreview.setDevice('desktop'));
const lobby = () => F().evaluate(async () => {
  StudentApp.dockOpen = StudentApp.groupOf('arcade'); StudentApp.setTab('arcade');
  await new Promise(r => setTimeout(r, 700));
  const c = [...document.querySelectorAll('.arc-game')].find(e => /拼圖指揮隊/.test(e.textContent));
  return c && { maint: c.classList.contains('is-maint') };
});
const off = await lobby();
ok('大廳有拼圖指揮隊,老師還沒打開時是維護中', off && off.maint, JSON.stringify(off));
const shelf = await page.evaluate(() => { applyFeatureGame('puzzle', true); StudentPreview.push(); return (state.shopItems.find(i => i.id === 'arcade_game_puzzle') || {}).active; });
await page.waitForTimeout(700);
const on = await lobby();
ok('功能開關打開後上架、可以點', shelf === true && on && !on.maint, JSON.stringify([shelf, on]));

const before = await page.evaluate(() => JSON.stringify([state.students[0], (state.history || []).length]));
await F().evaluate(() => [...document.querySelectorAll('.arc-game')].find(e => /拼圖指揮隊/.test(e.textContent)).querySelector('button.btn').click());
await page.waitForTimeout(900);
ok('點進去是全螢幕主畫面,三款遊戲', await F().evaluate(() => !!document.querySelector('.pz-app') && document.querySelectorAll('.pz-pick').length === 3));
const click = (sel, i = 0) => F().evaluate(([s, i]) => { const b = document.querySelectorAll(s)[i]; if (!b) throw new Error('找不到 ' + s); b.click(); }, [sel, i]);
await click('.gs-rail-btn');
ok('左上角選單鈕展開網站選單', await F().evaluate(() => getComputedStyle(document.querySelector('.pz-app .side-rail')).display === 'flex'));
await click('.gs-rail-btn');
await click('[data-do="help"]');
ok('說明寫清楚星星不影響積分和守護獸', await F().evaluate(() => /不會影響積分和守護獸/.test(document.querySelector('.pz-panel').textContent)));
await click('.pz-panel [data-do="close"]');
await click('.pz-pick'); await click('.pz-card');
ok('第一次玩先看規則', await F().evaluate(() => PuzGame.modal === 'help'));
await click('.pz-panel .pz-big');
ok('還沒執行過,不能一步一步', await F().evaluate(() => document.querySelector('[data-do="step"]').disabled));
const put = async s => { for (const o of s) await click(`.pz-tray [data-new="${o}"]`); };
await put('L');
/* 老師加分 → 學生端整頁重畫 */
const kept = await F().evaluate(() => { const n = document.querySelector('.pz-app'); StudentApp.render(); return document.querySelector('.pz-app') === n && PuzGame.prog.join() === 'L' && document.querySelectorAll('.pz-strip .pz-pc').length === 1; });
ok('學生端重畫,排到一半的拼圖還在', kept);
await click('[data-do="clear"]'); await put('FFF');
await click('[data-do="run"]');
await page.waitForTimeout(2200);
const bump = await F().evaluate(() => ({ w: !!document.querySelector('.pz-strip .is-wrong'), say: document.querySelector('.pz-say').textContent, m: PuzGame.modal, st: PuzGame.stars('p1-1') }));
ok('多走一步撞牆:停在錯的那一塊、不過關', bump.w && !bump.m && bump.st === 0, bump.say);
await click('[data-do="undo"]');
await click('[data-do="run"]');
await page.waitForTimeout(2200);
const w1 = await F().evaluate(() => ({ m: PuzGame.modal, st: PuzGame.stars('p1-1') }));
ok('第二次才成功:兩顆星(少「第一次就成功」)', w1.m === 'win' && w1.st === 2, JSON.stringify(w1));
await click('[data-do="again"]');
ok('重新排一次會清空,不能拿剛才的答案換星星', await F().evaluate(() => PuzGame.prog.length === 0 && !PuzGame.modal));
await put('FF'); await click('[data-do="run"]');
await page.waitForTimeout(2200);
const w2 = await F().evaluate(() => ({ st: PuzGame.stars('p1-1'), rec: JSON.stringify(ArcMeta.data.puz.lv['p1-1']), loc: Object.keys(localStorage).some(k => k.startsWith('arcade:') && /"puz"/.test(localStorage[k])) }));
ok('重新排、第一次就成功:三顆星,有存起來', w2.st === 3 && w2.rec === '[7,2]' && w2.loc, JSON.stringify(w2));
const after = await page.evaluate(() => JSON.stringify([state.students[0], (state.history || []).length]));
ok('玩完積分、守護獸、紀錄都沒有變', before === after);

/* 章節解鎖、拖曳、上限、重複三層、切走就停 */
const misc = await F().evaluate(async () => {
  const was = StudentApp.preview; StudentApp.preview = false;
  const r = { lock: !PuzGame.open_('push', 1) };
  const lv = PuzGame.data().lv;
  PUZ_LEVELS.push[0].levels.slice(0, 5).forEach(l => { lv[l.id] = [1, 9]; });
  r.five = !PuzGame.open_('push', 1);
  lv['p1-6'] = [1, 9]; r.six = PuzGame.open_('push', 1);
  StudentApp.preview = was;
  PuzGame.game = 'push'; PuzGame.ch = 1; PuzGame.openLevel(5);
  PuzGame.change(() => ['N', 'N', 'N', 'N'].forEach(() => PuzGame.insert(PuzGame.make('N'), PuzGame.caret.c, PuzGame.caret.i)));
  r.depth = Math.max(...PuzGame.prog.map(x => PuzRules.depth(x)));
  PuzGame.change(() => { PuzGame.prog = []; PuzGame.caret = { c: [], i: 0 }; });
  for (let i = 0; i < 20; i++) PuzGame.change(() => PuzGame.insert('L', PuzGame.caret.c, PuzGame.caret.i));
  r.max = PuzGame.prog.length === PuzGame.level.max;
  PuzGame.act('run'); r.busy = PuzGame.busy;
  StudentApp.setTab('home' in StudentApp ? 'home' : 'arcade');
  StudentApp.arcadeGame = null; StudentApp.render();
  await new Promise(x => setTimeout(x, 700));
  r.stopped = !PuzGame.busy;
  return r;
});
ok('一章過 6 關才開下一章', misc.lock && misc.five && misc.six, JSON.stringify(misc));
ok('重複最多三層、塊數到上限就放不下', misc.depth === 3 && misc.max);
ok('執行到一半離開畫面就停', misc.busy && misc.stopped);

/* 滑鼠拖曳:從拼圖盤拖到程式列、拖出去就拿掉;Esc 一層一層退 */
await F().evaluate(async () => { ArcHub.open('puzzle'); await new Promise(r => setTimeout(r, 300)); PuzGame.game = 'push'; PuzGame.ch = 0; PuzGame.openLevel(1); PuzGame.change(() => { PuzGame.prog = []; PuzGame.caret = { c: [], i: 0 }; }); });
const drag = (from, tx, ty) => F().evaluate(([from, tx, ty]) => {
  const el = document.querySelector(from), a = el.getBoundingClientRect(), s = document.querySelector('.pz-strip').getBoundingClientRect();
  const ev = (t, x, y, on) => on.dispatchEvent(new PointerEvent(t, { bubbles: true, clientX: x, clientY: y, pointerId: 1, button: 0 }));
  ev('pointerdown', a.left + 20, a.top + 20, el);
  ev('pointermove', a.left + 60, a.top - 30, window); ev('pointermove', s.left + tx, s.top + ty, window); ev('pointerup', s.left + tx, s.top + ty, window);
  return PuzGame.prog.join('');
}, [from, tx, ty]);
const d1 = await drag('.pz-tray [data-new="F"]', 60, 40), d2 = await drag('.pz-tray [data-new="R"]', 4, 40), d3 = await drag('.pz-strip [data-p="0"]', 300, -200);
ok('拖進來、插在前面、拖出去拿掉', d1 === 'F' && d2 === 'RF' && d3 === 'F', [d1, d2, d3].join(' → '));
const esc = await F().evaluate(() => { const out = []; for (let i = 0; i < 4; i++) { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); out.push(PuzGame.modal || PuzGame.view); if (i === 1) PuzGame.go('levels'); } return out.join(); });
ok('Esc 一層一層退', esc === 'pause,play,home,home', esc);

await close();
process.exit(report('拼圖指揮隊', lines, errors) ? 0 : 1);
