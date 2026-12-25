/* ============================================
   拼圖指揮隊 · 規則引擎(推箱子、怪獸對戰、畫圖機)
   ────────────────────────────────────────────
   只算規則、不碰畫面、沒有亂數:遊戲、測試、解題工具共用這一支。
   規則寫在 docs/遊戲設計/拼圖指揮隊.md 第 3 節,改這裡就要改那裡,
   而且要重跑 tests/62-puzzle.mjs(每一關還解不解得開)。

   推箱子、對戰、畫圖機在這裡;花磚、音樂盒、守衛、農場、排隊在 10a-puz-rules2.js;賽車棋在 10f-puz-race.js。

   程式 = 陣列,元素是一個字母(一塊拼圖)、{ n: 次數, body: [...] }(重複)或 { if: 條件, body: [...] }(如果)。
   每一款都是同一組介面:
     start(關卡) → 狀態
     step(關卡, 狀態, 拼圖) → { state, bump?, end?, ...給動畫用的 }   bump = 出錯、停在這一塊
     won(關卡, 狀態) / miss(關卡, 狀態)(沒過關時的一句話)
     test(關卡, 狀態, 條件)              有「如果」的遊戲才有
     next(關卡, 狀態) → 下一題的開始狀態或 null   同一份程式要連過好幾題的才有(狀態裡的 c = 第幾題)
============================================ */
const PuzRules = (() => {
  /* ---------- 程式:大小、展開、深度 ---------- */
  const size = prog => prog.reduce((n, p) => n + (typeof p === 'string' ? 1 : 1 + size(p.body)), 0);
  const depth = p => typeof p === 'string' ? 0 : 1 + Math.max(0, ...p.body.map(depth));
  /* 展開成一步一步;at 是這一塊在程式裡的位置,用來標出正在跑哪一塊。
     「如果」走到的時候才問 test(條件)(所以一邊跑一邊展開,不能先全部展開),
     會多給一筆 { cond, yes, at } 讓畫面知道有沒有進去。 */
  function* unroll(prog, base = [], test = () => true) {
    for (let i = 0; i < prog.length; i++) {
      const p = prog[i], at = [...base, i];
      if (typeof p === 'string') yield { op: p, at };
      else if (p.if) {
        const yes = !!test(p.if);
        yield { cond: p.if, yes, at };
        if (yes) yield* unroll(p.body, at, test);
      } else for (let k = 0; k < p.n; k++) yield* unroll(p.body, at, test);
    }
  }

  /* ════════ 推箱子 ════════
     地圖字元:# 牆  . 地板  $ 箱子  o 目標  * 目標上的箱子  @ 石虎(face:0 上 1 右 2 下 3 左,沒寫就是右)
              / \ 彈角牆   A B 傳送門(同字母一對)   < > ^ v 軌道 */
  const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];
  const RAIL = { '^': 0, '>': 1, v: 2, '<': 3 };
  const BEND = { '/': [1, 0, 3, 2], '\\': [3, 2, 1, 0] };   // 箱子進來的方向 → 出去的方向
  const maps = new WeakMap();

  function parse(l) {
    if (maps.has(l)) return maps.get(l);
    const rows = l.map, h = rows.length, w = Math.max(...rows.map(r => r.length));
    const cells = [], boxes = [], goals = [], gates = {};
    let cat = null;
    rows.forEach((row, y) => {
      for (let x = 0; x < w; x++) {
        let c = row[x] || '#';
        const p = { x, y };
        if (c === '@') cat = { x, y, d: l.face == null ? 1 : l.face };
        if (c === '$' || c === '*') boxes.push(p);
        if (c === 'o' || c === '*') goals.push(p);
        if ('@$*o'.includes(c)) c = '.';
        if (/[A-Z]/.test(c)) (gates[c] = gates[c] || []).push(p);
        cells.push(c);
      }
    });
    const m = { w, h, cells, goals, gates, start: { cat, boxes } };
    maps.set(l, m);
    return m;
  }
  const at = (m, x, y) => (x < 0 || y < 0 || x >= m.w || y >= m.h ? '#' : m.cells[y * m.w + x]);

  /* 從 (x,y) 往 d 走一格,穿過傳送門;箱子還會被彈角牆轉向。path 給動畫用 */
  function travel(m, x, y, d, isBox) {
    const path = [];
    x += DX[d]; y += DY[d];
    for (let i = 0; i < 30; i++) {
      const c = at(m, x, y);
      if (/[A-Z]/.test(c)) {
        path.push({ x, y });
        const g = m.gates[c], o = g[0].x === x && g[0].y === y ? g[1] : g[0];
        path.push({ x: o.x, y: o.y, jump: true });
        x = o.x + DX[d]; y = o.y + DY[d];
      } else if (isBox && BEND[c]) {
        path.push({ x, y, bend: true });
        d = BEND[c][d]; x += DX[d]; y += DY[d];
      } else {
        path.push({ x, y });
        return { x, y, path, ok: c !== '#' && !BEND[c] };
      }
    }
    return { ok: false, path };
  }

  const push = {
    ops: ['F', 'L', 'R', 'U'],
    start: l => parse(l).start,
    step(l, state, op) {
      const m = parse(l), s = { cat: { ...state.cat }, boxes: state.boxes }, r = s.cat;
      if (op !== 'F') { r.d = (r.d + { L: 3, R: 1, U: 2 }[op]) % 4; return { state: s, turn: { L: -1, R: 1, U: 2 }[op] }; }
      const t = travel(m, r.x, r.y, r.d, false);
      if (!t.ok) return { state, bump: '撞到牆了' };
      const out = { state: s, catPath: t.path };
      const bi = s.boxes.findIndex(b => b.x === t.x && b.y === t.y);
      if (bi >= 0) {
        const b = { ...s.boxes[bi] }, free = (x, y) => !s.boxes.some((o, j) => j !== bi && o.x === x && o.y === y);
        const q = travel(m, b.x, b.y, r.d, true);
        /* 彈回原地、或彈到石虎剛離開的那一格都算推不動 */
        if (!q.ok || !free(q.x, q.y) || (q.x === t.x && q.y === t.y)) return { state, bump: '箱子推不動' };
        const path = [...q.path], seen = new Set();
        b.x = q.x; b.y = q.y;
        /* 軌道:一路送到離開軌道,或前面被擋住 */
        for (let c; (c = at(m, b.x, b.y)) in RAIL;) {
          const k = b.x + ',' + b.y;
          if (seen.has(k)) break;
          seen.add(k);
          const n = travel(m, b.x, b.y, RAIL[c], true);
          if (!n.ok || !free(n.x, n.y) || (n.x === t.x && n.y === t.y)) break;
          b.x = n.x; b.y = n.y; path.push(...n.path);
        }
        s.boxes = s.boxes.map((o, j) => j === bi ? b : o);
        out.box = bi; out.boxPath = path;
      }
      r.x = t.x; r.y = t.y;
      return out;
    },
    left: (l, s) => parse(l).goals.filter(g => !s.boxes.some(b => b.x === g.x && b.y === g.y)).length,
    won: (l, s) => push.left(l, s) === 0,
    miss: (l, s) => `走完了,還有 ${push.left(l, s)} 個綠框是空的。`
  };

  /* ════════ 怪獸對戰 ════════
     me / foe 血量;intro 只做一次的動作、loop 一直重複的動作,全部公開。
     一塊拼圖 = 一回合,雙方同時行動,守護獸先扣怪獸的血(打倒的那一回合不會受傷)。 */
  const HURT = { hit: 1, big: 3, rest: 0, wall: 0 };
  const DUEL_NAME = { hit: '揮拳', big: '大招', rest: '發呆', wall: '硬殼' };
  const move = (l, t) => { const a = l.intro || []; return t < a.length ? a[t] : l.loop[(t - a.length) % l.loop.length]; };
  /* 第 4 章:血剩 rage.at 滴以下就換成 rage.loop,從換招的下一回合(s.r)開始算 */
  const foeMove = (l, s) => s.r == null ? move(l, s.t) : l.rage.loop[(s.t - s.r) % l.rage.loop.length];
  const duel = {
    ops: ['A', 'G', 'C'],
    start: (l, c = 0) => ({ me: l.me, foe: l.foes ? l.foes[c] : l.foe, up: false, t: 0, r: null, c }),
    step(l, s, op) {
      const f = foeMove(l, s), n = { ...s, t: s.t + 1 }, out = { state: n, foeMove: f, op, dealt: 0, hurt: 0 };
      if (op === 'A') { out.dealt = f === 'wall' ? 0 : s.up ? 3 : 1; out.blocked = f === 'wall'; n.foe = Math.max(0, s.foe - out.dealt); n.up = false; }
      if (op === 'C') n.up = true;
      if (!n.foe) { out.end = true; return out; }
      if (l.rage && s.r == null && n.foe <= l.rage.at) { n.r = n.t; out.rage = true; }
      out.hurt = op === 'G' ? 0 : HURT[f];
      n.me = Math.max(0, s.me - out.hurt);
      if (!n.me) out.bump = `守護獸倒下了,這一回合怪獸用了「${DUEL_NAME[f]}」`;
      return out;
    },
    won: (l, s) => s.foe === 0 && (!l.foes || s.c === l.foes.length - 1),
    next: (l, s) => l.foes && s.foe === 0 && s.c + 1 < l.foes.length ? duel.start(l, s.c + 1) : null,
    test: (l, s, k) => (k === 'low') === (s.r != null),          // low 換招了、high 還沒換招
    miss: (l, s) => `拼圖用完了,怪獸還有 ${s.foe} 滴血。`
  };

  /* ════════ 畫圖機 ════════
     角度都是 30° 的倍數,位置用整數記(ζ₁₂ 的四個係數),怎麼繞回來都剛好是同一點 ——
     用小數累加的話,繞大一點的六邊形會差 0.01,明明畫對了卻說不一樣。
     goal:'x,y x,y|…' 一條線一段(兩端點,小數兩位、已排序)。 */
  const SIN = [0, 0.5, Math.sqrt(3) / 2, 1], COS = [1, Math.sqrt(3) / 2, 0.5, 0];
  const UNIT = [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1], [-1, 0, 1, 0], [0, -1, 0, 1]];
  const xy = p => [p.reduce((s, c, i) => s + c * SIN[i], 0), -p.reduce((s, c, i) => s + c * COS[i], 0)];
  const go = (p, a) => { const k = a / 30, u = UNIT[k % 6], s = k >= 6 ? -1 : 1; return p.map((c, i) => c + s * u[i]); };
  const r2 = v => { const r = Math.round(v * 100) / 100; return r === 0 ? 0 : r; };
  const seg = (p, q) => [p, q].map(v => xy(v).map(r2).join(',')).sort().join(' ');
  const goals = new WeakMap();
  const goalOf = l => {
    if (!goals.has(l)) {
      const lines = new Set(l.goal.split('|')), pts = [...lines].flatMap(k => k.split(' ').map(p => p.split(',').map(Number))).concat([[0, 0]]);
      const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
      goals.set(l, { lines, view: [Math.min(...xs) - 1, Math.min(...ys) - 1, Math.max(...xs) + 1, Math.max(...ys) + 1] });
    }
    return goals.get(l);
  };
  const pen = {
    ops: ['D', 'J', 'L', 'R', 'S', 'U'],
    start: l => ({ p: [0, 0, 0, 0], a: l.face || 0, done: [] }),
    step(l, s, op) {
      const t = { ...s };
      if (op === 'D' || op === 'J') {
        t.p = go(s.p, s.a);
        const [x, y] = xy(t.p), v = goalOf(l).view;
        if (x < v[0] - .01 || y < v[1] - .01 || x > v[2] + .01 || y > v[3] + .01) return { state: s, bump: '走出畫紙了' };
        if (op === 'D') { const k = seg(s.p, t.p); if (!s.done.includes(k)) t.done = [...s.done, k]; }
      } else t.a = (s.a + { L: 270, R: 90, S: 60, U: 180 }[op]) % 360;
      return { state: t };
    },
    won(l, s) { const g = goalOf(l).lines; return g.size === s.done.length && s.done.every(k => g.has(k)); },
    miss(l, s) {
      const g = goalOf(l).lines, more = s.done.filter(k => !g.has(k)).length;
      return more ? `多畫了 ${more} 條線(紅色的那${more > 1 ? '幾' : '一'}條)。` : `還少 ${g.size - s.done.length} 條線。`;
    }
  };

  const GAMES = { push, duel, pen };
  /* 一次跑完(測試、解題工具用;畫面自己一步一步走) */
  function run(game, l, prog, limit = 600) {
    const g = GAMES[game];
    let s = g.start(l), n = 0;
    for (;;) {
      for (const e of unroll(prog, [], k => g.test(l, s, k))) {
        if (++n > limit) return { ok: false, why: '太長了', state: s };
        if (e.cond) continue;
        const r = g.step(l, s, e.op);
        s = r.state;
        if (r.bump) return { ok: false, why: r.bump, state: s, steps: n };
        if (r.end) break;
      }
      const nx = g.next && g.next(l, s);
      if (!nx) break;
      s = nx;
    }
    return { ok: g.won(l, s), why: g.won(l, s) ? '' : g.miss(l, s), state: s, steps: n };
  }

  /* 推箱子的提示:最少步數的走法裡,走到第一次推箱子為止(執行時才算,倉庫裡不放解答) */
  function firstPush(l, cap = 60000) {
    const key = s => s.cat.x + ',' + s.cat.y + ',' + s.cat.d + '#' + s.boxes.map(b => b.x + ',' + b.y).sort().join('|');
    const start = push.start(l), seen = new Set([key(start)]), q = [{ s: start }];
    for (let i = 0; i < q.length && q.length < cap; i++) {
      if (push.won(l, q[i].s)) {
        const line = [];
        for (let n = q[i]; n; n = n.from) line.unshift(n);
        const k = line.findIndex(n => n.box != null);
        if (k < 0) return null;
        const b = line[k - 1].s.boxes[line[k].box];
        return { box: { ...b }, d: line[k].s.cat.d, walk: line.slice(0, k).map(n => ({ x: n.s.cat.x, y: n.s.cat.y })) };
      }
      for (const op of push.ops) {
        const r = push.step(l, q[i].s, op);
        if (r.bump) continue;
        const k = key(r.state);
        if (!seen.has(k)) { seen.add(k); q.push({ s: r.state, from: q[i], box: r.box }); }
      }
    }
    return null;
  }

  return { GAMES, DX, DY, DUEL_NAME, size, depth, unroll, run, parse, at, move, foeMove, goalOf, xy, firstPush };
})();
if (typeof module !== 'undefined') module.exports = PuzRules;
