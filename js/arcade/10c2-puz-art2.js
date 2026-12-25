/* ============================================
   拼圖指揮隊 · 畫圖(二):花磚、音樂盒、守衛、農場、排隊、賽車棋
   ────────────────────────────────────────────
   和 10c-puz-art.js 同一套:draw(svg, 關卡, 狀態, opt) 只畫現在這個狀態。
   會動的東西加 data-k(同一個東西前後兩次畫的名字要一樣),移動的動畫由 PuzGame.drawBoard 補。
============================================ */
(() => {
  const A = PuzArt, C = A.C, G = PuzRules.GAMES;
  const put = (x, y, d, body, k, scale = 1) => `<g class="pm-mv"${k ? ` data-k="${k}"` : ''} style="transform:translate(${x * C + 32}px,${y * C + 32}px) rotate(${d * 90}deg) scale(${scale})">${body}</g>`;
  Object.assign(A.OPS, {
    W: { name: '等一步', d: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 7v5l3 2' },
    T: { name: '轉一下', d: 'M20 5v5h-5M19 10a7.5 7.5 0 1 0 .8 5' },
    M: { name: '左右翻', d: 'M12 3v18M9 7 4 12l5 5ZM15 7l5 5-5 5Z' },
    X: { name: '換色', d: 'M4 8h13l-3-3M20 16H7l3 3' },
    K: { name: '照鏡子', d: 'M12 3v18M4 7h5v10H4M15 7h1M20 7v1M20 12v1M20 17h-1M15 17h-1' },
    I: { name: '右移', d: 'M4 5v14M8 12h12M15 7l5 5-5 5' },
    Z: { name: '塗左欄', d: 'M4 4h5v16H4ZM4 9h5M4 14h5M13 4h7v16h-7' },
    0: { name: '休止', d: 'M10 4l5 6-4 3 4 5c-3-1-5 0-4 3' },
    H: { name: '升一階', d: 'M4 19h5v-5h5V9h5M16 4l3 3 3-3M19 7V2' },
    P: { name: '播種', d: 'M4 20h16M12 16v-6M12 10c0-4 3-6 7-6 0 4-3 6-7 6ZM12 13c0-3-2-5-6-5 0 3 2 5 6 5Z' },
    E: { name: '澆水', d: 'M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11ZM9 14a3 3 0 0 0 3 3' },
    V: { name: '收成', d: 'M4 10h16l-2 10H6ZM8 10c0-8 8-8 8 0' },
    Y: { name: '往右看', d: 'M3 12h17M14 6l6 6-6 6' },
    B: { name: '往左看', d: 'M21 12H4M10 6l-6 6 6 6' },
    Q: { name: '交換', d: 'M5 15c2 5 12 5 14 0M19 15l1 4M19 15l-4 1M19 9C17 4 7 4 5 9M5 9 4 5M5 9l4-1' },
    O: { name: '快衝', d: 'M4 19l8-7 8 7M4 12l8-7 8 7' },
    j: { name: '放油漬', d: 'M7 13c-4 1-4 6 1 6 3 2 8 2 9-1 5-1 4-6 0-6 0-5-8-6-10 1Z' }
  });
  G.music.SOL.slice(1, 7).forEach((n, i) => { A.OPS[i + 1] = { name: n, d: `M9 18V6l9-2v12M9 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0ZM18 16a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z` }; });
  /* 「如果」拼圖:關卡 ops 裡的代號 → 條件、名字 */
  A.CONDS = {
    e: { if: 'e', name: '空的田', d: 'M4 18h16M4 14h16' }, d: { if: 'd', name: '缺水', d: 'M12 20v-7M12 13c-1-4-4-5-7-3 1 3 4 4 7 3' }, r: { if: 'r', name: '熟了', d: 'M9 10l5 5-9 5ZM14 10c0-4 2-6 5-6M14 10c4 0 6-2 6-5' },
    g: { if: 'gt', name: '左邊高', d: 'M5 20V5h5v15M14 20v-9h5v9' },
    '[': { if: 'high', name: '沒換招', d: 'M12 20C4 14 4 5 8 5c2 0 4 2 4 4 0-2 2-4 4-4 4 0 4 9-4 15Z' }, ']': { if: 'low', name: '換招了', d: 'M12 3l2 6 6-2-4 5 5 3-6 1 1 6-4-5-5 4 1-6-6-2 6-2-3-5 5 2Z' }
  };
  A.condOf = k => Object.values(A.CONDS).find(c => c.if === k);

  /* n 塊一樣大(w×h)的圖要排成幾欄,放進 box [寬, 高] 才最大 */
  const colsFor = (n, w, h, box) => {
    const [W, H] = box || [16, 9];
    let best = 1, z = 0;
    for (let c = 1; c <= n; c++) { const k = Math.min(W / (c * w), H / (Math.ceil(n / c) * h)); if (k > z + 1e-9) { z = k; best = c; } }
    return best;
  };

  /* ---------- 花磚 ---------- */
  function tile(svg, l, s, opt = {}) {
    const n = l.in.length, one = (g, x, y, c = '', z = 30) => `<g transform="translate(${x} ${y})"><rect class="pt-back ${c}" x="-7" y="-7" width="${z * 4 + 14}" height="${z * 4 + 14}" rx="9"/>${[...g].map((v, i) => `<rect class="pt-${v}" x="${i % 4 * z}" y="${(i >> 2) * z}" width="${z - 1}" height="${z - 1}" rx="2"/>`).join('')}</g>`;
    if (opt.thumb) { svg.setAttribute('viewBox', '0 0 320 140'); svg.innerHTML = one(l.in[0], 10, 10) + one(l.out[0], 190, 10) + '<path class="pt-arr" d="M146 70h30m-9-9 9 9-9 9"/>'; return; }
    const cols = colsFor(n, 500, 158, opt.view), rows = Math.ceil(n / cols), W = cols * 500, H = 34 + rows * 150;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.innerHTML = `<rect class="pd-arena" width="${W}" height="${H}" rx="16"/>` + Array.from({ length: cols }, (_, c) => ['原本', '現在', '目標'].map((t, i) => `<text class="pd-cap" x="${c * 500 + 85 + i * 165}" y="22">${t}</text>`).join('')).join('')
      + l.in.map((g, i) => {
        const x = (i % cols) * 500 + 25, y = 42 + ((i / cols) | 0) * 150;
        return one(g, x, y) + one(s.g[i], x + 165, y, s.g[i] === l.out[i] ? 'is-ok' : 'is-now') + one(l.out[i], x + 330, y) + `<path class="pt-arr" d="M${x + 130} ${y + 60}h22m-7-7 7 7-7 7M${x + 295} ${y + 60}h22m-7-7 7 7-7 7"/>`;
      }).join('');
  }

  /* ---------- 音樂盒:一欄一拍,越高的音畫越上面 ---------- */
  function music(svg, l, s, opt = {}) {
    const g = [...l.goal].map(Number);
    const nn = g.filter(Boolean), lo = Math.min(...nn), hi = Math.max(...nn), dy = 20, sh = (hi - lo) * dy + 74, line = g.length <= 13 ? 1 : Math.ceil(g.length / 13);
    /* 太長就折行;手機直拿再多折一行會比較大 */
    const per = Math.ceil(g.length / (opt.view && opt.view[0] < opt.view[1] * 1.6 && g.length > 7 ? line + 1 : line)), rows = Math.ceil(g.length / per), W = per * 52 + 24, H = rows * sh + 8;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const hot = opt.mark || [];
    svg.innerHTML = `<rect class="pp-paper" width="${W}" height="${H}" rx="14"/>` + g.map((v, i) => {
      const x = 12 + (i % per) * 52, Y = 8 + ((i / per) | 0) * sh, y = Y + 18 + (hi - v) * dy, on = i < s.i, now = opt.play === i;
      return `<rect class="pu-col${i % 2 ? ' b' : ''}${hot.includes(i) ? ' is-hot' : ''}${i === s.i - 1 || now ? ' is-now' : ''}" x="${x}" y="${Y}" width="52" height="${sh - 6}"/>`
        + (v ? `<rect class="pu-note${on || now ? ' is-on' : ''}" x="${x + 5}" y="${y - 9}" width="42" height="18" rx="9"/>` : `<path class="pu-rest" d="M${x + 18} ${Y + sh / 2 - 14}h16"/>`)
        + `<text class="pu-t" x="${x + 26}" y="${Y + sh - 14}">${G.music.SOL[v]}</text>`;
    }).join('');
  }

  /* ---------- 地圖共用:牆 ---------- */
  function walls(w, h, solid, kind) {
    let out = '';
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (!solid(x, y)) continue;
      let near = false;
      for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) near = near || (x + a >= 0 && y + b >= 0 && x + a < w && y + b < h && !solid(x + a, y + b));
      if (near) out += `<g transform="translate(${x * C} ${y * C})">${kind}</g>`;
    }
    return out;
  }
  const HEDGE = '<rect class="pf-hedge" width="64" height="64"/><path class="pf-leaf" d="M10 22c6-8 12-8 18 0M36 20c6-8 12-8 18 0M20 46c6-8 12-8 18 0"/>';
  const STONE = '<rect class="pg-wall" width="64" height="64"/><path class="pg-brick" d="M0 32h64M20 0v32M44 32v32"/>';

  /* ---------- 躲守衛 ---------- */
  const GUARD = '<ellipse class="pg-body" rx="20" ry="17"/><circle class="pg-hat" r="13"/><path class="pg-visor" d="M-12-7C-8-18 8-18 12-7Z"/><circle class="pg-badge" cy="2" r="3.4"/><path class="pg-lamp" d="M17-8v-14M13-22h8"/>';
  function guard(svg, l, s, opt = {}) {
    const U = G.guard, m = U.gmap(l), at = (x, y) => m.cells[y * m.w + x];
    svg.setAttribute('viewBox', `0 0 ${m.w * C} ${m.h * C}`);
    let h = '';
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
      const c = at(x, y);
      if (c === '#') continue;
      h += `<rect class="pg-floor${(x + y) % 2 ? ' b' : ''}" x="${x * C}" y="${y * C}" width="64" height="64"/>`;
      if (c === 'E') h += put(x, y, 0, `<rect class="pg-exit${s.key ? ' is-on' : ''}" x="-25" y="-25" width="50" height="50" rx="7"/><text class="pg-et" y="7">出口</text>`);
      if (c === '=') { const open = U.gateOpen(s.t); h += put(x, y, 0, `<rect class="pg-gate" x="-32" y="-32" width="64" height="64"/>${open ? '<path class="pg-bar" d="M-26-26v52M26-26v52"/>' : '<path class="pg-bar" d="M-22-26v52M-8-26v52M8-26v52M22-26v52"/>'}<text class="pg-gt" y="6">${open ? '開' : '關'}${2 - s.t % 2}</text>`); }
    }
    h += walls(m.w, m.h, (x, y) => at(x, y) === '#', STONE);
    if (m.key && !s.key) h += put(m.key.x, m.key.y, 0, '<circle class="pg-key is-back" cx="-9" r="10"/><path class="pg-key is-back" d="M1 0h20M14 0v8M21 0v8"/><circle class="pg-key" cx="-9" r="10"/><path class="pg-key" d="M1 0h20M14 0v8M21 0v8"/>');
    l.guards.forEach((g, i) => {
      /* 路線:走過的每一格連起來 */
      const pts = [[g.x, g.y]]; let x = g.x, y = g.y;
      for (const d of g.p) if (d !== '.') { x += PuzRules.DX[d]; y += PuzRules.DY[d]; pts.push([x, y]); }
      h += `<path class="pg-route" d="M${pts.map(p => `${p[0] * C + 32} ${p[1] * C + 32}`).join('L')}"/>`;
      U.sight(l, g, s.t).forEach(p => { h += `<rect class="pg-sight" x="${p.x * C + 3}" y="${p.y * C + 3}" width="58" height="58" rx="10"/>`; });
    });
    if (opt.walk) h += `<path class="pm-route" d="M${opt.walk.map(p => `${p.x * C + 32} ${p.y * C + 32}`).join('L')}"/>`;
    l.guards.forEach((g, i) => { const a = U.guardAt(g, s.t); h += A.actor('guard', GUARD, a, `data-k="g${i}"`); });
    h += A.catAt(s.cat, 'data-k="cat"');
    if (!opt.thumb) h += `<text class="pg-beat" x="10" y="24">第 ${s.t} 拍${s.key ? ' · 有鑰匙' : ''}</text>`;
    svg.innerHTML = h;
  }

  /* ---------- 小農場 ---------- */
  const CROP = {
    e: '<path class="pf-row" d="M-22-12h44M-22 2h44M-22 16h44"/>',
    d: '<path class="pf-crack" d="M-20 16l10-5 6 7 12-6 12 5"/><path class="pf-dry" d="M0 12V-4M0-4C-2-14-10-14-16-6M0-2C4-12 12-10 14-2"/><path class="pf-drop" d="M17-26c5 6 6 8 6 11a6 6 0 0 1-12 0c0-3 1-5 6-11Z"/>',
    r: '<path class="pf-carrot" d="M-10-6C-4-14 10-12 12-2 8 10-2 20-14 24-18 12-16 0-10-6Z"/><path class="pf-top" d="M4-10C4-20 8-24 14-26M6-8C14-16 20-16 25-14M5-10C0-18 0-22 2-27"/>',
    g: '<path class="pf-good" d="M0 18V-2M0-2C-2-16-12-18-20-14-18-4-10 0 0-2ZM0 4C2-10 12-14 20-10 18 0 10 6 0 4Z"/>'
  };
  function field(l, rows, cells, cat, k, ghost) {
    const w = rows[0].length, h = rows.length, at = (x, y) => cells[y * w + x];
    let out = '';
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const c = at(x, y);
      if (c === '#') continue;
      if (c === '.') { out += `<rect class="pf-path" x="${x * C}" y="${y * C}" width="64" height="64"/>`; continue; }
      out += `<rect class="pf-soil${c === 'g' ? ' is-wet' : ''}" x="${x * C + 1}" y="${y * C + 1}" width="62" height="62" rx="6"/>` + put(x, y, 0, CROP[c]);
    }
    out += walls(w, h, (x, y) => at(x, y) === '#', HEDGE);
    return out + (ghost ? `<g opacity=".55">${A.catAt(cat)}</g>` : A.catAt(cat, `data-k="${k}"`));
  }
  function farm(svg, l, s, opt = {}) {
    const n = opt.thumb ? 1 : l.maps.length, w = l.maps[0][0].length * C, h = l.maps[0].length * C, gap = 40, top = n > 1 ? 40 : 0, cols = colsFor(n, w + gap, h + top, opt.view);
    const W = cols * (w + gap) - gap, H = Math.ceil(n / cols) * (h + top);
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.innerHTML = Array.from({ length: n }, (_, i) => {
      const st = i === s.c ? s : G.farm.start(l, i), done = i < s.c;
      const cells = done ? st.cells.map(c => 'edr'.includes(c) ? 'g' : c) : st.cells;
      return `<g transform="translate(${i % cols * (w + gap)} ${((i / cols) | 0) * (h + top)})">${n > 1 ? `<text class="pf-name${i === s.c ? ' is-on' : ''}" x="${w / 2}" y="28">第 ${i + 1} 塊農場${done ? ' 完成' : ''}</text>` : ''}<g transform="translate(0 ${top})">${field(l, l.maps[i], cells, st.cat, 'cat' + i, i !== s.c)}${opt.cell && i === s.c ? `<rect class="pm-pick" x="${opt.cell.x * C + 3}" y="${opt.cell.y * C + 3}" width="58" height="58" rx="8"/>` : ''}</g></g>`;
    }).join('');
  }

  /* ---------- 排隊小隊長 ---------- */
  const PETS = ['pangolin', 'cat', 'macaque', 'deer', 'bear'];
  function sort(svg, l, s, opt = {}) {
    const rows = opt.thumb ? l.rows.slice(0, 1) : l.rows, n = l.rows[0].length, cw = 84, rh = 148, rw = n * cw + 90, cols = colsFor(rows.length, rw, rh, opt.view), rr = Math.ceil(rows.length / cols);
    svg.setAttribute('viewBox', `0 0 ${cols * rw} ${rr * rh}`);
    svg.innerHTML = rows.map((r, i) => {
      const a = i < s.c ? [...r].map(Number).sort() : i === s.c ? s.a : [...r].map(Number), on = i === s.c;
      return `<g transform="translate(${(i % cols) * rw} ${((i / cols) | 0) * rh})"><rect class="ps-row${on ? ' is-on' : ''}" x="4" y="4" width="${rw - 8}" height="${rh - 8}" rx="12"/>
        <text class="ps-name" x="16" y="${rh / 2 + 4}">${rows.length > 1 ? `第 ${i + 1} 隊` : ''}</text>
        ${on && opt.pair != null ? `<rect class="pm-pick" x="${80 + opt.pair * cw}" y="13" width="${cw * 2 - 8}" height="${rh - 26}" rx="8"/>` : ''}
        ${on && !opt.thumb ? `<g class="pm-mv" data-k="ptr" style="transform:translate(${76 + s.i * cw}px,0px)"><rect class="ps-ptr" x="0" y="9" width="${cw * 2}" height="${rh - 18}" rx="10"/></g>` : ''}
        ${a.map((v, x) => {
          const z = 44 + v * 12;
          return `<g class="pm-mv" data-k="p${i}-${v}" style="transform:translate(${76 + x * cw}px,0px)"><g data-alt style="display:none"><rect class="ps-bar" x="22" y="${rh - 32 - z}" width="40" height="${z}" rx="12"/></g><image href="${ART_BASE}pets/${PETS[v - 1]}-guardian.png" x="${42 - z / 2}" y="${rh - 32 - z}" width="${z}" height="${z}" preserveAspectRatio="xMidYMax meet"/><text class="ps-h" x="42" y="${rh - 14}">${v}</text></g>`;
        }).join('')}</g>`;
    }).join('');
    svg.querySelectorAll('image').forEach(im => im.addEventListener('error', () => { im.parentNode.querySelector('[data-alt]').style.display = ''; im.remove(); }));
  }

  /* ---------- 賽車棋 ---------- */
  const CAR = n => `<g class="pr-car is-${n}"><image class="pm-look is-car" href="${A.artSrc('car', n - 1)}" x="-29" y="-29" width="58" height="58"/><g class="pm-drawn"><rect class="pr-wheel" x="-19" y="-19" width="8" height="14" rx="3"/><rect class="pr-wheel" x="11" y="-19" width="8" height="14" rx="3"/><rect class="pr-wheel" x="-19" y="8" width="8" height="14" rx="3"/><rect class="pr-wheel" x="11" y="8" width="8" height="14" rx="3"/><path class="pr-hull" d="M-8-26h16l6 14v32q0 6-6 6H-8q-6 0-6-6V-12Z"/></g><circle class="pr-seat" cy="6" r="9"/><text class="pr-n" y="11">${n}</text></g>`;
  function race(svg, l, s, opt = {}) {
    const w = l.map[0].length, h = l.map.length, at = (x, y) => l.map[y][x];
    svg.setAttribute('viewBox', `0 0 ${w * C} ${h * C}`);
    let out = '';
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const c = at(x, y);
      if (c === '#') continue;
      out += `<rect class="pr-road" x="${x * C}" y="${y * C}" width="64.5" height="64.5"/>`;
      if (c === 'o') for (let i = 0; i < 16; i++) out += `<rect class="pr-f${(i + (i >> 2)) % 2}" x="${x * C + i % 4 * 16}" y="${y * C + (i >> 2) * 16}" width="16" height="16"/>`;
      if (c === '1' || c === '2') out += `<path class="pr-start" d="M${x * C + 8} ${y * C + 4}h48"/>`;
    }
    out += walls(w, h, (x, y) => at(x, y) === '#', HEDGE);
    s.oil.forEach(o => { out += put(o.x, o.y, 0, '<path class="pr-oil" d="M-10 2c-14 2-14 18 4 18 10 8 26 6 26-4 14-4 8-20-2-20-2-16-24-14-28 6Z"/>'); });
    s.cars.forEach((c, i) => { out += put(c.x, c.y, c.d, CAR(i + 1), 'car' + i); });
    svg.innerHTML = out;
  }

  const base = A.draw, DRAW = { tile, music, guard, farm, sort, race };
  A.draw = (game, svg, l, s, opt) => (DRAW[game] ? DRAW[game](svg, l, s, opt) : base(game, svg, l, s, opt));
})();
