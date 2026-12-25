/* ============================================
   拼圖指揮隊(遊戲大廳,js/arcade/10*-puz*.js)
   ────────────────────────────────────────────
   1. 關卡資料:九款 232 關、id 不重複、拼圖種類對
   2. 規則:推、撞牆、彈角、傳送、軌道、對戰的四種動作、畫圖的整數座標
   3. 每一關都有解、而且目標塊數做得到 —— **現場用解題程式算**,答案不寫在這裡(公開倉庫)。
      畫圖機目標 6 塊以上的現場算太久,改成比對指紋:題目被改過就會紅,要重新確認有解再更新指紋(花磚、農場、排隊的大關卡、對戰第 4 章也是)
   4. 從大廳點進去真的玩一關:排、執行、過關、存星星、開下一章
   5. 不影響積分與守護獸;老師加分不會洗掉排到一半的拼圖;切走就停
============================================ */
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { loadPlaywright, openApp, prepare, report } from './lib.mjs';

const require = createRequire(import.meta.url);
const P = require('../js/arcade/10a-puz-rules2.js'), L = require('../js/arcade/10b2-puz-levels2.js');
const lines = [];
const ok = (n, c, e) => lines.push((c ? '✓ ' : '✗ ') + n + (e !== undefined && e !== '' ? ' — ' + e : ''));
const flat = g => L[g].flatMap(c => c.levels.map(l => ({ ...l, ops: c.ops })));
const all = Object.keys(L).flatMap(flat);
const COUNT = { push: 40, duel: 32, pen: 32, tile: 24, music: 24, guard: 32, farm: 24, sort: 16, race: 8 };

/* ---------- 1. 資料 ---------- */
ok('九款共 232 關,每一款的關數對', all.length === 232 && Object.keys(COUNT).every(g => flat(g).length === COUNT[g]), Object.keys(L).map(g => g + flat(g).length).join(' '));
ok('關卡 id 沒有重複(星星用 id 存)', new Set(all.map(l => l.id)).size === 232);
const same = all.map(({ id, name, tip, t, max, ops, ...q }) => JSON.stringify(q));
ok('沒有兩關是同一題', new Set(same).size === 232, all.filter((l, i) => same.indexOf(same[i]) !== i).map(l => l.id).join(' '));
ok('最多塊數都比目標多', all.every(l => !l.t || l.max > l.t), all.filter(l => l.max <= l.t).map(l => l.id).join(' '));
ok('關卡檔裡沒有解答欄位', !/\b(str|ans|answer|sol|prog)\s*:/.test(['10b-puz-levels.js', '10b2-puz-levels2.js'].map(n => readFileSync(new URL('../js/arcade/' + n, import.meta.url), 'utf8')).join('')));

const tips = flat('guard').map(l => l.tip);
ok('躲守衛 32 關的說明都不一樣', new Set(tips).size === 32);
/* 「如果」的帶著做:照著步驟點出來的程式真的會過關 */
const IFS = { r: 'r', g: 'gt', '[': 'high', ']': 'low' };
const leads = Object.keys(L).flatMap(g => L[g].filter(c => c.lead).map(c => [g, c]));
ok('有「如果」的三款都有帶著做,照做會過關,也沒有算進關卡', leads.length === 3 && leads.every(([g, c]) => {
  const prog = [], st = [prog];
  for (const s of c.lead.steps) {
    if (s.end) { st.pop(); continue; }
    if (!s.put) continue;
    const o = s.put === 'N' ? { n: 3, body: [] } : IFS[s.put] ? { if: IFS[s.put], body: [] } : s.put;
    st[st.length - 1].push(o); if (o.body) st.push(o.body);
  }
  return P.run(g, c.lead, prog).ok && P.size(prog) === c.lead.t && [...c.lead.steps].every(s => !s.put || c.ops.includes(s.put)) && !c.levels.some(l => l.id === c.lead.id);
}));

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

const pr = (g, l, p) => P.run(g, l, p), IF = (c, ...b) => ({ if: c, body: b }), X = (n, ...b) => ({ n, body: b });
const tT = P.GAMES.tile.TURN;
ok('花磚:轉四下、翻兩次、換色兩次、右移四次都回到原樣', ['T', 'M', 'X', 'I'].every(o => { let g = '1011010011100001'; for (let i = 0; i < ({ T: 4, I: 4 }[o] || 2); i++) g = tT[o](g); return g === '1011010011100001'; }) && tT.T('1000000000000000') === '0001000000000000');
ok('音樂盒:升一階不佔拍子、彈錯就停、少彈不算過', pr('music', { goal: '1223' }, [X(2, '1', '2', 'H')]).ok && !pr('music', { goal: '12' }, ['1', '3']).ok && !pr('music', { goal: '12' }, ['1']).ok);
const gl = { map: ['#######', '#@..kE#', '#######'], face: 1, guards: [] };
ok('守衛:沒拿鑰匙不能出去;被看到、對撞都算輸', pr('guard', gl, [X(4, 'F')]).ok
  && /看到/.test(pr('guard', { ...gl, map: ['#######', '#@.kE.#', '#######'], guards: [{ x: 5, y: 1, p: '3.1.' }] }, ['F', 'F', 'F']).why)
  && /撞上/.test(pr('guard', { ...gl, guards: [{ x: 2, y: 1, p: '3113' }] }, ['F']).why));
ok('守衛:閘門開兩拍、關兩拍', [0, 1, 2, 3, 4].map(t => +P.GAMES.guard.gateOpen(t)).join('') === '11001');
ok('農場:「如果」只在符合的田做;在不對的田做事會停', pr('farm', { maps: [['#####', '#@eg#', '#####'], ['#####', '#@ge#', '#####']] }, [X(2, 'F', IF('e', 'P'))]).ok && !pr('farm', { maps: [['####', '#@g#', '####']] }, ['F', 'P']).ok);
ok('排隊:同一份程式每一隊都要排好', pr('sort', { rows: ['21', '12'] }, [IF('gt', 'Q')]).ok && !pr('sort', { rows: ['21', '12'] }, ['Q']).ok);
const rg = { me: 1, foes: [3, 4], loop: ['rest'], rage: { at: 2, loop: ['hit', 'rest'] } };
ok('對戰第 4 章:血少換招、連打兩隻', pr('duel', rg, [X(9, IF('high', 'A'), IF('low', 'G', 'A'))]).ok && !pr('duel', rg, [X(9, 'A')]).ok);
/* 賽車棋的規則(檔案是給瀏覽器用的 const,包成函式拿出來) */
const Race = new Function('PuzRules', 'PUZ_LEVELS', readFileSync(new URL('../js/arcade/10f-puz-race.js', import.meta.url), 'utf8') + ';return PuzRace;')(P, L);
const rl = { map: ['#####', '#o.o#', '#...#', '#1.2#', '#####'] }, r0 = Race.begin(rl), beat = (s, a, b) => Race.beat(rl, s, [a, b]);
const near = { ...r0, cars: [{ x: 1, y: 2, d: 1 }, { x: 3, y: 2, d: 3 }] }, face = { ...r0, cars: [{ x: 1, y: 2, d: 1 }, { x: 2, y: 2, d: 3 }] };
ok('賽車:要進同一格、迎面對撞、撞停著的車都停在原地', beat(near, 'F', 'F').frames[0].crash && beat(face, 'F', 'F').frames[0].crash && beat(face, 'F', 'L').frames[0].crash && beat(face, 'F', 'L').state.cars[0].x === 1);
const oil = beat({ ...r0, oil: [{ x: 1, y: 2 }] }, 'O', 'L');
ok('賽車:踩油漬會停住、下一塊不動、油漬不見', oil.state.cars[0].y === 2 && oil.state.cars[0].skip && !oil.state.oil.length && beat(oil.state, 'F', 'L').state.cars[0].y === 2);
ok('賽車:快衝兩格到終點;同時到算平手', beat(r0, 'O', 'F').win === 1 && beat(r0, 'O', 'O').win === 3);
/* 兩邊一樣遠;電腦對電腦跑得完 */
const seed = n => () => (n = (n * 16807) % 2147483647) / 2147483647, far = [], rounds = [];
for (const l of flat('race').map((x, i) => L.race[0].levels[i])) {
  const s0 = Race.begin(l), d = s0.cars.map(c => Race.dist(l, c));
  if (!d[0] || d[0] !== d[1]) far.push(l.id);
  const rnd = seed(7); let s = s0, win = 0, n = 0;
  while (!win && n < Race.ROUNDS) { n++; const p = [Race.think(l, s, 0, rnd), Race.think(l, s, 1, rnd)]; for (let t = 0; t < 5 && !win; t++) { const b = Race.beat(l, s, p.map(q => q[t] || 'W')); s = b.state; win = b.win; } }
  rounds.push(win ? n : 0);
}
ok('八張賽道兩邊到終點一樣遠', !far.length, far.join(' '));
ok('電腦對電腦,大部分賽道在回合上限內分出結果', rounds.filter(Boolean).length >= 6, rounds.join(' '));

/* 提示:自己排的程式從哪裡開始出錯 */
const f1 = P.fault('farm', { maps: [['#####', '#@ge#', '#####'], ['#####', '#@eg#', '#####']] }, [X(2, 'F', IF('g', 'L', 'R'))]);
const f2 = P.fault('farm', { maps: [['#####', '#@ee#', '#####']] }, ['F', 'F', 'P']), f3 = P.fault('farm', { maps: [['#####', '#@ee#', '#####']] }, ['F', 'L', 'F']);
ok('提示標得出農場從哪裡開始出錯(沒走到、走過沒做、撞圍籬)', f1.cell.x === 3 && !f1.at && f2.cell.x === 2 && f2.at.join() === '1' && f3.at.join() === '2', JSON.stringify([f1.say, f2.say, f3.say]));
const f4 = P.fault('sort', { rows: ['21', '12'] }, ['Q']), f5 = P.fault('sort', { rows: ['132'] }, [IF('gt', 'Q')]);
ok('提示標得出排隊從哪裡開始出錯(換錯、還沒換);過得了關就沒有錯', f4.s.c === 1 && f4.at.join() === '0' && f5.pair === 1 && P.fault('sort', { rows: ['21', '12'] }, [IF('gt', 'Q')]) === null, JSON.stringify([f4.say, f5.say]));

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
const badDuel = flat('duel').filter(l => !l.rage).filter(l => { const f = dp.find(([s]) => s && run('duel', l, s)); return !f || f[1] !== l.t; }).map(l => l.id);
ok('對戰 24 關:目標就是最少塊數', !badDuel.length, badDuel.join(' '));

const small = flat('pen').filter(l => l.t <= 4), big = flat('pen').filter(l => l.t > 4);
const badPen = small.filter(l => { const ps = programs([...l.ops].filter(o => o !== 'N'), l.t, 40); return ![...ps.keys()].some(s => s && run('pen', l, s)); }).map(l => l.id);
ok(`畫圖機目標 4 塊以內的 ${small.length} 關做得到`, !badPen.length, badPen.join(' '));
const print = createHash('sha1').update(big.map(l => [l.id, l.t, l.goal].join()).join('|')).digest('hex').slice(0, 12);
ok(`畫圖機其餘 ${big.length} 關的題目沒被動過(動了要重新確認有解)`, print === '2e10ab86961c', print);

/* 守衛:走法算出來,目標塊數內要做得到;不理守衛直接走最短的路不能過(第 2 章起) */
const GD = P.GAMES.guard;
function guardOk(l) {
  const per = l.guards.reduce((p, g) => { let a = p, b = g.p.length; while (b) [a, b] = [b, a % b]; return p * g.p.length / a; }, 4);
  const k = s => [s.cat.x, s.cat.y, s.cat.d, +s.key, s.t % per].join(), st = GD.start(l), seen = new Set([k(st)]), q = [st], rev = new Map(), dg = new Map(), end = [];
  for (let i = 0; i < q.length; i++) {
    const s = q[i], a = k(s);
    if (GD.won(l, s)) { dg.set(a, 0); end.push(a); continue; }
    for (const o of GD.ops) { const r = GD.step(l, s, o); if (r.bump) continue; const b = k(r.state); if (!seen.has(b)) { seen.add(b); q.push(r.state); } if (!rev.has(b)) rev.set(b, []); rev.get(b).push(a); }
  }
  for (let i = 0; i < end.length; i++) for (const p of rev.get(end[i]) || []) if (!dg.has(p)) { dg.set(p, dg.get(end[i]) + 1); end.push(p); }
  const min = dg.get(k(st)); let n = 0;
  if (min === undefined) return false;
  const dfs = (s, str, left) => {
    if (n > 8000) return false;
    if (GD.won(l, s)) { n++; return cost(str) <= l.t; }
    for (const o of left ? GD.ops : []) { const r = GD.step(l, s, o), d = r.bump ? undefined : dg.get(k(r.state)); if (d !== undefined && d <= left - 1 && dfs(r.state, str + o, left - 1)) return true; }
    return false;
  };
  return dfs(st, '', min + 1);
}
const badGuard = flat('guard').filter(l => !guardOk(l)).map(l => l.id);
ok('躲守衛 32 關:目標塊數都做得到', !badGuard.length, badGuard.join(' '));
const badMusic = flat('music').filter(l => !l.ops.includes('H') && cost(l.goal) !== l.t).map(l => l.id);
ok('音樂盒前三章 18 關:目標就是最少塊數', !badMusic.length, badMusic.join(' '));
const tp = [...programs(Object.keys(tT), 4, 16)].filter(([s]) => s).sort((a, b) => a[1] - b[1]);
const badTile = flat('tile').filter(l => l.t <= 4).filter(l => { const f = tp.find(([s]) => { let g = l.in; for (const o of s) g = g.map(tT[o]); return g.join() === l.out.join(); }); return !f || f[1] !== l.t; }).map(l => l.id);
ok('花磚目標 4 塊以內:目標就是最少塊數', !badTile.length, badTile.join(' '));
const rest = [...flat('tile').filter(l => l.t > 4), ...flat('music').filter(l => l.ops.includes('H')), ...flat('farm'), ...flat('sort'), ...flat('duel').filter(l => l.rage)];
const print2 = createHash('sha1').update(JSON.stringify(rest.map(({ name, tip, max, ...q }) => q))).digest('hex').slice(0, 12);
ok(`其餘 ${rest.length} 關的題目沒被動過(動了要重新確認有解)`, print2 === '1f0899e22e72', print2);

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
ok('點進去是全螢幕主畫面,九款遊戲', await F().evaluate(() => !!document.querySelector('.pz-app') && document.querySelectorAll('.pz-pick').length === 9));
const click = (sel, i = 0) => F().evaluate(([s, i]) => { const b = document.querySelectorAll(s)[i]; if (!b) throw new Error('找不到 ' + s); b.click(); }, [sel, i]);
ok('桌機主畫面九款一次看完,不用捲', await F().evaluate(() => { const s = PuzGame.stage; return s.scrollHeight <= s.clientHeight + 1; }));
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
console.log('DEBUG', JSON.stringify(w1), JSON.stringify(bump), await F().evaluate(() => JSON.stringify({ busy: PuzGame.busy, prog: PuzGame.prog, tries: PuzGame.tries, say: document.querySelector('.pz-say').textContent, modal: PuzGame.modal })));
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

/* 最小的手機、拼圖最多的那一關、程式列撐到最高:棋盤還要看得清楚 */
await page.setViewportSize({ width: 360, height: 640 });
const boardH = await page.evaluate(() => { const f = document.querySelector('iframe[src*="preview"], iframe'); f.style.cssText = 'position:fixed;inset:0;width:360px;height:640px;transform:none;z-index:99999'; return true; }) && await F().evaluate(async () => {
  await new Promise(r => setTimeout(r, 400));
  PuzGame.data().seen.farm = 1; ArcHub.open('puzzle'); await new Promise(r => setTimeout(r, 300));
  PuzGame.game = 'farm'; PuzGame.ch = 2; PuzGame.openLevel(7);
  PuzGame.change(() => { PuzGame.prog = [{ n: 3, body: [{ n: 3, body: ['F', { if: 'r', body: ['V'] }, { if: 'd', body: ['E'] }] }, 'U'] }]; });
  return [innerWidth, innerHeight, Math.round(document.querySelector('.pz-board').getBoundingClientRect().height)];
});
ok('小手機(360×640)最擠的一關,棋盤至少 130 高', boardH[0] === 360 && boardH[1] === 640 && boardH[2] >= 130, boardH.join());
await page.setViewportSize({ width: 1280, height: 800 });

/* 「如果」拼圖、換下一題、賽車棋 */
const more = await F().evaluate(async () => {
  const r = {}, G = PuzGame, zz = G.wait, tick = n => zz.call(G, n);
  ArcHub.open('puzzle'); await tick(200);
  Object.keys(G.INFO).forEach(k => { G.data().seen[k] = 1; });
  /* 每一款自己的開關:沒打開的六款是維護中,學生點不進去;學生模擬可以試 */
  const cards = () => [...document.querySelectorAll('.pz-pick')], offs = () => cards().filter(c => c.classList.contains('is-off')).map(c => c.dataset.g).join();
  G.go('home'); r.off = offs(); cards()[3].click(); r.tryIt = G.view; G.go('home');
  StudentApp.preview = false; G.show(); cards()[3].click(); r.shut = G.view; r.label = cards()[3].textContent;
  StudentApp.arcadeCfg.off['puzzle.tile'] = false; StudentApp.render(); r.opened = offs(); cards()[3].click(); r.go = G.view;
  StudentApp.arcadeCfg.off['puzzle.tile'] = true; StudentApp.render(); r.kicked = G.view;
  StudentApp.preview = true; G.show();
  G.wait = () => tick(0);
  const done = async () => { for (let i = 0; i < 500 && G.busy; i++) await tick(10); };
  /* 帶著做:第一次進有「如果」的章節先帶一次,只有該點的那一塊能點,做完回到原本選的那一關 */
  const L2 = PUZ_LEVELS.sort[1].lead, had = JSON.stringify(G.data().lv);
  G.game = 'sort'; G.ch = 1; G.openLevel(1); r.lead = G.level.id;
  document.querySelector('.pz-tray [data-new="Q"]').click(); r.only = G.prog.length;
  for (const s of L2.steps) if (s.put) document.querySelector(`.pz-tray [data-new="${s.put}"]`).click();
  G.act('run'); await done(); r.led = G.modal; r.noRec = JSON.stringify(G.data().lv) === had;
  document.querySelector('[data-do="leadGo"]').click(); r.after = G.level.id;
  G.data().seen['if-farm'] = G.data().seen['if-duel'] = 1;
  G.game = 'sort'; G.ch = 1; G.openLevel(0); G.act('clear');
  /* 第二段提示:標出從哪裡開始出錯 */
  G.change(() => { G.prog = ['Q']; }); G.fails = 3; G.paint(); G.act('hint'); G.act('hint');
  r.fault = !!document.querySelector('.pz-strip .pQ.is-wrong') && !!document.querySelector('.pz-board .pm-pick') && /第 2 隊/.test(document.querySelector('.pz-say').textContent);
  G.act('clear');
  document.querySelector('.pz-tray [data-new="g"]').click(); document.querySelector('.pz-tray [data-new="Q"]').click();
  r.prog = JSON.stringify(G.prog); r.box = !!document.querySelector('.pz-loop.is-if .pQ'); r.n = document.querySelector('.pz-count b').textContent;
  r.clean = JSON.stringify(G.clean(JSON.parse(r.prog))) === r.prog && !G.clean([{ if: 'e', body: [] }]).length;
  const said = []; const say = G.say; G.say = function (t, k) { said.push(t); return say.call(this, t, k); };
  G.act('run'); await done();
  r.two = said.some(t => /換下一題/.test(t)); r.win = G.modal === 'win' && G.stars('s2-1') === 3;
  G.closeModal();
  /* 每一款的每一關都畫得出來,提示也不會壞 */
  r.bad = [];
  for (const g of Object.keys(PUZ_LEVELS)) if (g !== 'race') PUZ_LEVELS[g].forEach((c, ch) => c.levels.forEach((l, k) => { try { G.game = g; G.ch = ch; G.openLevel(k); if (/NaN|undefined/.test(G.svg.innerHTML)) throw 1; if (g !== 'push') { G.hint(); G.hint(); G.hint(); } if (/NaN|undefined/.test(G.svg.innerHTML)) throw 2; } catch (e) { r.bad.push(l.id + ':' + e); } }));
  /* 賽車:兩人對戰不記星星,和電腦比贏了才記 */
  G.game = 'race'; G.ch = 0; G.openLevel(0); r.mode = G.modal;
  document.querySelector('[data-do="raceTwo"]').click(); r.swap1 = G.modal; G.closeModal();
  ['O', 'O', 'O'].forEach(o => G.change(() => G.insert(o, G.caret.c, G.caret.i))); r.limit = G.prog.length;
  G.act('run'); r.swap2 = G.modal + PuzRace.turn + G.prog.length; G.closeModal();
  ['L', 'L'].forEach(o => G.change(() => G.insert(o, G.caret.c, G.caret.i)));
  G.act('run'); r.reveal = G.modal; document.querySelector('[data-do="raceGo"]').click(); await done();
  r.round = PuzRace.s.round + '/' + PuzRace.turn; r.moved = PuzRace.s.cars[0].y < 6 && PuzRace.s.cars[1].y === 6;
  G.stop(); PuzRace.end(1); r.noStar = G.stars('r1-1'); G.closeModal(); r.back = G.view;
  G.openLevel(0); document.querySelector('[data-do="raceCpu"]').click();
  let guard = 0;
  while (G.modal !== 'raceEnd' && guard++ < 14) { const p = PuzRace.think(PuzRace.l, PuzRace.s, 0, () => 0.3).filter(o => o !== 'W'); G.prog = p.length ? p : ['L']; PuzRace.ready(); document.querySelector('[data-do="raceGo"]').click(); await done(); }
  r.end = G.modal; r.starOk = (PuzRace.result.win === 1) === (G.stars('r1-1') > 0);
  G.closeModal(); G.wait = zz; G.say = say;
  return r;
});
ok('每一款自己的開關:後來加的六款預設維護中,學生進不去、學生模擬可以試', more.off === 'tile,music,guard,farm,sort,race' && more.tryIt === 'levels' && more.shut === 'home' && /維護中/.test(more.label), JSON.stringify([more.off, more.tryIt, more.shut]));
ok('打開一款就能玩那一款;玩到一半被關掉會回主畫面', more.opened === 'music,guard,farm,sort,race' && more.go === 'levels' && more.kicked === 'home', JSON.stringify([more.opened, more.go, more.kicked]));
ok('帶著做:第一次自動帶、只能點該點的、不記星星、做完回到選的那一關', more.lead === 's2-0' && more.only === 0 && more.led === 'led' && more.noRec && more.after === 's2-2', JSON.stringify([more.lead, more.only, more.led, more.noRec, more.after]));
ok('第二段提示:出錯的拼圖變紅、棋盤標出位置、說是第幾隊', more.fault);
ok('「如果」拼圖:點進去放在框裡、算 2 塊、草稿檢查會擋別款的條件', more.prog === '[{"if":"gt","body":["Q"]}]' && more.box && more.n === '2' && more.clean, JSON.stringify([more.prog, more.n, more.clean]));
ok('同一份程式做完一題換下一題,全部做完才過關', more.two && more.win);
ok('每一關都畫得出來、三段提示都不會壞', !more.bad.length, more.bad.join(' '));
ok('賽車棋:選對手、輪流排(換人時清空)、一起翻開、下一輪', more.mode === 'mode' && more.swap1 === 'swap' && more.limit === 2 && more.swap2 === 'swap10' && more.reveal === 'reveal' && more.round === '2/0' && more.moved, JSON.stringify(more));
ok('賽車棋:兩人對戰不記星星;和電腦比贏了才記', more.noStar === 0 && more.back === 'levels' && more.end === 'raceEnd' && more.starOk);

await close();
process.exit(report('拼圖指揮隊', lines, errors) ? 0 : 1);
