/* ============================================
   拼圖指揮隊 · 規則引擎(二):花磚工廠、音樂盒、躲守衛、小農場、排隊小隊長
   ────────────────────────────────────────────
   介面和 10-puz-rules.js 一樣,只算規則、不碰畫面、沒有亂數。
   規則寫在 docs/遊戲設計/拼圖指揮隊.md 第 3 節,改這裡就要改那裡,並重跑 tests/62-puzzle.mjs。
============================================ */
(() => {
  const P = typeof PuzRules !== 'undefined' ? PuzRules : require('./10-puz-rules.js');
  const { DX, DY } = P;

  /* ════════ 花磚工廠 ════════
     一片花磚 = 16 個字的字串(4×4,1 = 藍、0 = 米)。in / out 一樣多片,同一份程式每一片都要變成目標。 */
  const N = 4, each = f => Array.from({ length: N * N }, (_, i) => f(i % N, (i / N) | 0)).join('');
  const TURN = {
    T: g => each((x, y) => g[(N - 1 - x) * N + y]),               // 順時針轉一下
    M: g => each((x, y) => g[y * N + N - 1 - x]),                 // 左右翻
    X: g => each((x, y) => g[y * N + x] === '1' ? '0' : '1'),     // 藍米對調
    K: g => each((x, y) => g[y * N + Math.min(x, N - 1 - x)]),    // 左半照到右半
    I: g => each((x, y) => g[y * N + (x + N - 1) % N]),           // 整片往右移一欄,最右邊的繞回左邊
    Z: g => each((x, y) => x ? g[y * N + x] : '1')                // 最左一欄塗藍
  };
  const tile = {
    ops: Object.keys(TURN), TURN, N,
    start: l => ({ g: l.in }),
    step: (l, s, op) => ({ state: { g: s.g.map(TURN[op]) } }),
    won: (l, s) => s.g.every((g, i) => g === l.out[i]),
    miss(l, s) {
      const bad = s.g.filter((g, i) => g !== l.out[i]).length;
      return bad === l.in.length ? '出來的花磚和目標不一樣。' : `有 ${l.in.length - bad} 片對了,還有 ${bad} 片不對。同一份程式每一片都要對。`;
    }
  };

  /* 提示用:不用重複、五步以內做得到的話,第一步是哪一塊(執行時才算,倉庫裡不放解答) */
  tile.first = l => {
    const seen = new Set([l.in.join()]);
    let q = [[l.in, '']];
    for (let n = 0; n < 5; n++) {
      const nx = [];
      for (const [g, f] of q) for (const op of tile.ops) {
        const t = g.map(TURN[op]), k = t.join();
        if (seen.has(k)) continue;
        seen.add(k);
        if (t.every((x, i) => x === l.out[i])) return f || op;
        nx.push([t, f || op]);
      }
      q = nx;
    }
    return null;
  };

  /* ════════ 音樂盒 ════════
     goal:一拍一個字,0 = 休止、1~9 = 音階第幾個音(1 Do … 7 Si、8 高音 Do、9 高音 Re)。
     H「升一階」:之後彈的音都高一階,不佔拍子;可以一直往上加。 */
  const SOL = ['休', 'Do', 'Re', 'Mi', 'Fa', 'So', 'La', 'Si', '高Do', '高Re'];
  const music = {
    ops: ['1', '2', '3', '4', '5', '6', '0', 'H'], SOL,
    start: () => ({ i: 0, k: 0 }),
    step(l, s, op) {
      if (op === 'H') return s.k >= 6 ? { state: s, bump: '已經升到最高了' } : { state: { ...s, k: s.k + 1 }, up: true };
      const v = op === '0' ? 0 : Number(op) + s.k, want = l.goal[s.i], n = { ...s, i: s.i + 1 };
      if (want === undefined) return { state: s, note: v, bump: '範例已經結束了,多彈了一個音' };
      if (v !== Number(want)) return { state: s, note: v, bump: `第 ${s.i + 1} 拍和範例不一樣,彈成${v ? ' ' + (SOL[v] || '更高的音') : '休止'}` };
      return { state: n, note: v };
    },
    won: (l, s) => s.i === l.goal.length,
    miss: (l, s) => `前面都對,還少 ${l.goal.length - s.i} 拍。`
  };

  /* 提示用:馬上又出現一次的那一段(up = 每次高一階),挑省最多拍的 */
  music.repeat = goal => {
    const g = [...goal].map(Number);
    let best = null;
    for (const up of [0, 1]) for (let p = 1; p <= g.length / 2; p++) for (let i = 0; i + 2 * p <= g.length; i++) {
      let r = 1;
      const same = k => Array.from({ length: p }, (_, j) => j).every(j => { const a = g[i + j], b = g[i + k * p + j]; return a === 0 || b === 0 ? a === b && !up : b === a + up * k; });
      while (i + (r + 1) * p <= g.length && same(r)) r++;
      const v = (r - 1) * p;
      if (r > 1 && p + (r - 1) > 2 && (!best || v > best.v)) best = { v, up: !!up, at: Array.from({ length: p }, (_, j) => i + j) };
    }
    return best;
  };

  /* ════════ 躲守衛 ════════
     地圖:# 牆  . 地板  @ 石虎(face 同推箱子)  k 鑰匙  E 出口  = 閘門(開兩拍、關兩拍,一開始是開的)
     一塊拼圖 = 一拍,石虎動的同時守衛也走一步。guards:{ x, y, p:'1133' },p 是一直重複的方向(0上1右2下3左,'.' 站著)。
     守衛看著「下一步要走的方向」,看得到前面兩格,被牆和關著的閘門擋住。
     走完一拍後站在守衛身上、視線裡,或和守衛擦身對換,就是被看到。 */
  const gm = new WeakMap();
  function gmap(l) {
    if (!gm.has(l)) {
      const cells = l.map.join(''), w = l.map[0].length, h = l.map.length, find = c => { const i = cells.indexOf(c); return i < 0 ? null : { x: i % w, y: (i / w) | 0 }; };
      gm.set(l, { w, h, cells, cat: find('@'), key: find('k'), exit: find('E') });
    }
    return gm.get(l);
  }
  const gAt = (m, x, y) => x < 0 || y < 0 || x >= m.w || y >= m.h ? '#' : m.cells[y * m.w + x];
  const gateOpen = t => t % 4 < 2;
  function guardAt(g, t) {
    let { x, y } = g;
    for (let i = 0; i < t % g.p.length; i++) { const d = g.p[i]; if (d !== '.') { x += DX[d]; y += DY[d]; } }
    /* 站著的時候看著接下來要走的方向 */
    let k = t; while (g.p[k % g.p.length] === '.' && k < t + g.p.length) k++;
    const d = g.p[k % g.p.length];
    return { x, y, d: d === '.' ? 2 : Number(d) };
  }
  function sight(l, g, t) {
    const m = gmap(l), a = guardAt(g, t), out = [];
    for (let i = 1; i <= 2; i++) {
      const x = a.x + DX[a.d] * i, y = a.y + DY[a.d] * i, c = gAt(m, x, y);
      if (c === '#' || (c === '=' && !gateOpen(t))) break;
      out.push({ x, y });
    }
    return out;
  }
  const guard = {
    ops: ['F', 'L', 'R', 'U', 'W'], gmap, guardAt, sight, gateOpen,
    start: l => { const m = gmap(l); return { cat: { ...m.cat, d: l.face == null ? 1 : l.face }, t: 0, key: !m.key }; },
    step(l, s, op) {
      const m = gmap(l), c = { ...s.cat }, t = s.t + 1, out = {};
      if (op === 'F') {
        const x = c.x + DX[c.d], y = c.y + DY[c.d], q = gAt(m, x, y);
        if (q === '#') return { state: s, bump: '撞到牆了' };
        if (q === '=' && !gateOpen(s.t)) return { state: s, bump: '閘門是關著的' };
        c.x = x; c.y = y; out.moved = true;
      } else if (op !== 'W') { out.turn = { L: -1, R: 1, U: 2 }[op]; c.d = (c.d + { L: 3, R: 1, U: 2 }[op]) % 4; }
      const n = { cat: c, t, key: s.key || (c.x === m.key.x && c.y === m.key.y) };
      out.state = n; out.gotKey = n.key && !s.key;
      for (const g of l.guards) {
        const a = guardAt(g, s.t), b = guardAt(g, t);
        const swap = a.x === c.x && a.y === c.y && b.x === s.cat.x && b.y === s.cat.y;
        if (swap || (b.x === c.x && b.y === c.y)) { out.bump = '撞上守衛了'; return out; }
        if (sight(l, g, t).some(p => p.x === c.x && p.y === c.y)) { out.bump = `第 ${t} 拍被守衛看到了`; return out; }
      }
      if (n.key && c.x === m.exit.x && c.y === m.exit.y) out.end = true;
      return out;
    },
    won: (l, s) => { const e = gmap(l).exit; return s.key && s.cat.x === e.x && s.cat.y === e.y; },
    miss: (l, s) => s.key ? '拿到鑰匙了,還沒走到出口。' : '還沒拿到鑰匙。'
  };

  /* 提示用:最快拿到鑰匙(沒鑰匙就到出口)的走法經過哪些格子 */
  guard.route = l => {
    const lcm = (a, b) => { let x = a, y = b; while (y) [x, y] = [y, x % y]; return a * b / x; };
    const per = l.guards.reduce((p, g) => lcm(p, g.p.length), 4), key = s => [s.cat.x, s.cat.y, s.cat.d, s.t % per].join();
    const st = guard.start(l), q = [{ s: st }], seen = new Set([key(st)]);
    for (let i = 0; i < q.length && q.length < 60000; i++) for (const op of guard.ops) {
      const r = guard.step(l, q[i].s, op);
      if (r.bump) continue;
      const n = { s: r.state, from: q[i] };
      if (r.gotKey || r.end) { const out = []; for (let k = n; k; k = k.from) out.unshift({ x: k.s.cat.x, y: k.s.cat.y }); return out; }
      const k = key(r.state);
      if (!seen.has(k)) { seen.add(k); q.push(n); }
    }
    return [];
  };

  /* ════════ 小農場 ════════
     maps:一張或好幾張田,同一份程式每一張都要做完。# 圍籬  . 走道  @ 石虎(站在走道上)
       e 空的田(要播種)  d 乾的苗(要澆水)  r 熟的菜(要收成)  g 長得好好的(不用管)
     在不對的田做事就停下來。做完的變成 g。 */
  const JOB = { P: ['e', '播種', '這裡不是空的田,不能播種'], E: ['d', '澆水', '這塊田不缺水'], V: ['r', '收成', '這裡沒有熟的菜'] };
  const farm = {
    ops: ['F', 'L', 'R', 'U', 'P', 'E', 'V'],
    start(l, c = 0) {
      const rows = l.maps[c], w = rows[0].length, cells = [...rows.join('')], i = cells.indexOf('@');
      cells[i] = '.';
      return { c, w, cells, cat: { x: i % w, y: (i / w) | 0, d: l.face == null ? 1 : l.face } };
    },
    step(l, s, op) {
      const c = { ...s.cat }, n = { ...s, cat: c }, i = c.y * s.w + c.x;
      if (JOB[op]) {
        if (s.cells[i] !== JOB[op][0]) return { state: s, bump: JOB[op][2] };
        n.cells = s.cells.slice(); n.cells[i] = 'g';
        return { state: n, job: op };
      }
      if (op !== 'F') { c.d = (c.d + { L: 3, R: 1, U: 2 }[op]) % 4; return { state: n, turn: { L: -1, R: 1, U: 2 }[op] }; }
      c.x += DX[c.d]; c.y += DY[c.d];
      const q = c.x < 0 || c.x >= s.w ? '#' : s.cells[c.y * s.w + c.x];
      if (!q || q === '#') return { state: s, bump: '撞到圍籬了' };
      return { state: n, moved: true };
    },
    test: (l, s, k) => s.cells[s.cat.y * s.w + s.cat.x] === k,
    left: s => s.cells.filter(c => 'edr'.includes(c)).length,
    won: (l, s) => !farm.left(s) && s.c === l.maps.length - 1,
    next: (l, s) => !farm.left(s) && s.c + 1 < l.maps.length ? farm.start(l, s.c + 1) : null,
    miss: (l, s) => `${l.maps.length > 1 ? `第 ${s.c + 1} 塊農場` : ''}還有 ${farm.left(s)} 格田沒做完。`
  };

  /* ════════ 排隊小隊長 ════════
     rows:一隊或好幾隊,每個字是身高(1 最矮)。指針指著相鄰的兩隻(第 i、i+1 隻),一開始在最左邊。 */
  const sort = {
    ops: ['Y', 'B', 'Q'],
    start: (l, c = 0) => ({ c, a: [...l.rows[c]].map(Number), i: 0, swaps: 0 }),
    step(l, s, op) {
      if (op === 'Q') { const a = s.a.slice(); [a[s.i], a[s.i + 1]] = [a[s.i + 1], a[s.i]]; return { state: { ...s, a, swaps: s.swaps + 1 }, swap: true }; }
      const i = s.i + (op === 'Y' ? 1 : -1);
      if (i < 0 || i > s.a.length - 2) return { state: s, bump: i < 0 ? '已經在最左邊了' : '已經在最右邊了' };
      return { state: { ...s, i } };
    },
    test: (l, s) => s.a[s.i] > s.a[s.i + 1],
    sorted: s => s.a.every((v, i) => !i || s.a[i - 1] <= v),
    won: (l, s) => sort.sorted(s) && s.c === l.rows.length - 1,
    next: (l, s) => sort.sorted(s) && s.c + 1 < l.rows.length ? sort.start(l, s.c + 1) : null,
    miss: (l, s) => `${l.rows.length > 1 ? `第 ${s.c + 1} 隊` : ''}還沒由矮到高排好。`
  };

  Object.assign(P.GAMES, { tile, music, guard, farm, sort });

  /* ════════ 提示用:這份程式從哪裡開始出錯 ════════
     把程式跑一遍,回傳 { s 出錯當下的狀態, at 哪一塊拼圖(可能沒有), say, cell / pair 要標的地方 };過得了關就回 null。
     只看學生自己排的程式,不會透露正確的排法。 */
  P.fault = (game, l, prog) => {
    const g = P.GAMES[game];
    let s = g.start(l), n = 0;
    for (;;) {
      const slips = [], where = l.maps && l.maps.length > 1 ? `第 ${s.c + 1} 塊農場,` : l.rows && l.rows.length > 1 ? `第 ${s.c + 1} 隊,` : '';
      for (const e of P.unroll(prog, [], k => g.test(l, s, k))) {
        /* 3.42.0:太長不是「走得通」(以前回 null,提示會說走得通,執行卻說太長) */
        if (++n > 600) return { s, at: e.at, say: '這份程式太長了,走不完。重複的次數或層數少一點。', long: true };
        if (e.cond) continue;
        const r = g.step(l, s, e.op), cell = s.cat && { x: s.cat.x, y: s.cat.y };
        if (r.bump) return game === 'guard' ? { s: r.state, at: e.at, say: `${r.bump}。往前想:早一點走、晚一點走,還是換一條路?` }
          : { s, at: e.at, cell, pair: s.i, say: `${where}做到紅色這一塊的時候,${r.bump}。` };
        if (game === 'farm' && r.moved && 'edr'.includes(s.cells[cell.y * s.w + cell.x])) slips.push({ s, at: e.at, cell, i: cell.y * s.w + cell.x, say: `${where}石虎走過亮起來的這一格,沒有${{ e: '播種', d: '澆水', r: '收成' }[s.cells[cell.y * s.w + cell.x]]}就離開了。` });
        if (game === 'sort' && r.swap && s.a[s.i] < s.a[s.i + 1]) slips.push({ s, at: e.at, pair: s.i, say: `${where}亮起來的這兩隻本來就對了,紅色這一塊又把牠們換掉。` });
        s = r.state;
        if (r.end) break;
      }
      const nx = g.next && g.next(l, s);
      if (nx) { s = nx; continue; }
      if (g.won(l, s)) return null;
      /* 離開之後有再回來做完的不算錯 */
      const f = slips.find(x => game !== 'farm' || s.cells[x.i] === x.s.cells[x.i]);
      if (f) return f;
      if (game === 'farm') { const i = s.cells.findIndex(c => 'edr'.includes(c)); return { s, cell: { x: i % s.w, y: (i / s.w) | 0 }, say: `${where}程式做完了,石虎還沒走到亮起來的這一格。` }; }
      if (game === 'sort') { const i = s.a.findIndex((v, k) => v > s.a[k + 1]); return { s, pair: i, say: `${where}程式做完了,亮起來的這兩隻還是左邊比較高。` }; }
      return { s, say: g.miss(l, s) };
    }
  };
  if (typeof module !== 'undefined') module.exports = P;
})();
