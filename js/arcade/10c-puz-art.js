/* ============================================
   拼圖指揮隊 · 畫圖(SVG,全部程式畫的,沒有圖檔)
   ────────────────────────────────────────────
   拼圖的圖示、推箱子的地圖與石虎、對戰的場面、畫圖機的畫紙。
   只畫「現在這個狀態」;移動的動畫由 10d-puz.js 改 transform。
   怪獸與守護獸的圖走 ART_BASE,載不到就露出底下程式畫的。
============================================ */
const PuzArt = (() => {
  const C = 64;                                   // 地圖一格
  const OPS = {
    F: { name: '前進', d: 'M12 20V5M6 11l6-6 6 6' },
    L: { name: '左轉', d: 'M18 20v-6a5 5 0 0 0-5-5H5M9 5 5 9l4 4' },
    R: { name: '右轉', d: 'M6 20v-6a5 5 0 0 1 5-5h8M15 5l4 4-4 4' },
    U: { name: '回頭', d: 'M17 20V10a5 5 0 0 0-10 0v9M3 15l4 4 4-4' },
    D: { name: '畫', d: 'M4 20l1-5L16 4l4 4L9 19ZM14 6l4 4' },
    J: { name: '跳過', d: 'M4 17c2-10 14-10 16 0M16 14l4 3 1-5' },
    S: { name: '小右轉', d: 'M6 20v-7c0-4 5-6 11-3M14 5l4 5-6 2' },
    A: { name: '攻擊', d: 'M20 4 9 15M20 4h-5M20 4v5M5 13l6 6M8 16l-4 4' },
    G: { name: '防禦', d: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6Z' },
    C: { name: '蓄力', d: 'M13 3 5 14h6l-1 7 8-11h-6Z' },
    N: { name: '重複', d: 'M17 3l3 3-3 3M4 11V9a3 3 0 0 1 3-3h13M7 21l-3-3 3-3M20 13v2a3 3 0 0 1-3 3H4' }
  };
  const icon = (d, w = 24) => `<svg viewBox="0 0 24 24" width="${w}" height="${w}" aria-hidden="true"><path d="${d}"/></svg>`;
  const STAR = 'M12 2.5 15 9l7 .8-5.2 4.7 1.5 7L12 18l-6.3 3.5 1.5-7L2 9.8 9 9Z';
  const star = on => `<svg class="pz-star${on ? ' is-on' : ''}" viewBox="0 0 24 24" aria-hidden="true"><path d="${STAR}"/></svg>`;

  /* 俯視的石虎,頭朝上 */
  const CAT = `<g class="pz-cat">
    <path class="tail" d="M0 18C2 30 14 28 13 19"/>
    <ellipse class="fur" cx="0" cy="8" rx="12" ry="16"/>
    <path class="spot" d="M-6 5v6M6 5v6M0 9v7M-5 16v4M5 16v4"/>
    <circle class="paw" cx="-9" cy="-6" r="4"/><circle class="paw" cx="9" cy="-6" r="4"/>
    <path class="fur" d="M-13-8-12-24-4-19H4L12-24 13-8C13 2-13 2-13-8Z"/>
    <path class="ear" d="M-10-17-10.5-21-6.5-18.5ZM10-17 10.5-21 6.5-18.5Z"/>
    <path class="band" d="M-3-18v11M3-18v11"/>
    <circle class="eye" cx="-7" cy="-12" r="1.9"/><circle class="eye" cx="7" cy="-12" r="1.9"/>
    <path class="nose" d="M-2-21h4l-2 2.5Z"/></g>`;

  /* 棋盤上會動的角色:石虎、守衛各三張圖(上、右、下,往左用右邊那張翻面)+ 腳邊一個箭頭標方向;賽車是俯視圖,跟著轉。
     一組的圖全部載到才換上(html 加 puz-cat / puz-guard / puz-car),載不到就是程式畫的,規則和動作都一樣。 */
  const LOOK = ['up', 'right', 'down', 'right'], SETS = { cat: ['up', 'right', 'down'], guard: ['up', 'right', 'down'], car: ['0', '1'] };
  const artSrc = (k, n) => `${ART_BASE}arcade/puz/${k}-${n}.webp`, loaded = {};
  function loadArt() {
    Object.entries(SETS).forEach(([k, ns]) => {
      if (loaded[k]) return;
      loaded[k] = true;
      Promise.all(ns.map(n => new Promise((ok, no) => { const i = new Image(); i.onload = ok; i.onerror = no; i.src = artSrc(k, n); })))
        .then(() => document.documentElement.classList.add('puz-' + k), () => { loaded[k] = false; });
    });
  }
  const look = (k, d) => { const [w, x, y] = [[56, 0, 5], [k === 'cat' ? 62 : 56, -5, 0], [56, 0, -5], [k === 'cat' ? 62 : 56, 5, 0]][d]; return `<image class="pm-look is-${k}" href="${artSrc(k, LOOK[d])}" x="${-w / 2}" y="${-w / 2}" width="${w}" height="${w}" transform="translate(${x} ${y})${d === 3 ? ' scale(-1 1)' : ''}"/>`; };
  const actor = (k, body, c, attr = '') => `<g class="pm-mv" ${attr} style="transform:translate(${c.x * C + 32}px,${c.y * C + 32}px)">${look(k, c.d)}<g class="pm-spin is-${k}" style="transform:rotate(${c.d * 90}deg)"><g class="pm-drawn">${body}</g><path class="pm-face-to" d="M-9-23 0-32 9-23Z"/></g></g>`;
  const catAt = (c, attr) => actor('cat', CAT, c, attr);
  /* 推箱子原地轉身:箭頭慢慢轉,圖直接換 */
  const turnCat = (g, d) => { g.querySelector('.pm-look').outerHTML = look('cat', ((d % 4) + 4) % 4); };

  /* ---------- 推箱子 ---------- */
  function push(svg, l, s, opt = {}) {
    const m = PuzRules.parse(l), solid = (x, y) => PuzRules.at(m, x, y) === '#';
    svg.setAttribute('viewBox', `0 0 ${m.w * C} ${m.h * C}`);
    const mid = (p, b) => `<g transform="translate(${p.x * C + 32} ${p.y * C + 32})">${b}</g>`;
    let h = '';
    m.cells.forEach((c, i) => {
      const x = i % m.w, y = (i / m.w) | 0, X = x * C, Y = y * C;
      if (c === '#') {
        let near = false;
        for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) near = near || !solid(x + a, y + b);
        if (!near) return;
        h += `<g transform="translate(${X} ${Y})"><rect class="pm-wall" width="64" height="64"/><path class="pm-brick" d="M0 20h64M0 42h64M20 0v20M48 20v22M20 42v22"/>${
          solid(x, y + 1) ? '' : '<rect class="pm-face" y="50" width="64" height="14"/>'}</g>`;
        return;
      }
      h += `<rect class="pm-floor${(x + y) % 2 ? ' b' : ''}" x="${X}" y="${Y}" width="64" height="64"/>`;
      if ('<>^v'.includes(c)) h += mid({ x, y }, `<g transform="rotate(${{ '^': 0, '>': 90, v: 180, '<': 270 }[c]})"><rect class="pm-belt" x="-23" y="-32" width="46" height="64"/><path class="pm-rail" d="M-23-32V32M23-32V32"/><path class="pm-chev" d="M-10 16 0 6 10 16M-10-4 0-14 10-4"/></g>`);
      if (c === '/' || c === '\\') h += mid({ x, y }, `<g transform="rotate(${c === '/' ? 0 : 90})"><path class="pm-springb" d="M-30 30 30-30"/><path class="pm-spring" d="M-30 30 30-30"/></g>`);
      if (/[A-Z]/.test(c)) h += mid({ x, y }, `<circle class="pm-gate g${c}" r="27"/><circle class="pm-gate2" r="19"/><text class="pm-gt" y="8">${c === 'A' ? '甲' : '乙'}</text>`);
    });
    m.goals.forEach(p => { h += mid(p, '<rect class="pm-goal" x="-24" y="-24" width="48" height="48" rx="6"/><path class="pm-goalx" d="M-9 0h18M0-9v18"/>'); });
    if (opt.walk && opt.walk.length > 1) h += `<path class="pm-route" d="M${opt.walk.map(p => `${p.x * C + 32} ${p.y * C + 32}`).join('L')}"/>`;
    s.boxes.forEach((b, i) => {
      h += `<g class="pm-mv pm-box" data-b="${i}" style="transform:translate(${b.x * C + 32}px,${b.y * C + 32}px)"><rect class="pm-shade" x="-22" y="-18" width="48" height="46" rx="5"/><rect class="pm-crate" x="-24" y="-24" width="48" height="46" rx="5"/><path class="pm-lath" d="M-24-9h48M-24 7h48"/><rect class="pm-label" x="-9" y="-14" width="18" height="24" rx="2"/><path class="pm-up" d="M0 5v-13M-5-3l5-5 5 5"/></g>`;
    });
    if (opt.box) h += mid(opt.box, `<rect class="pm-pick" x="-29" y="-29" width="58" height="58" rx="8"/><g transform="rotate(${opt.d * 90})"><path class="pm-arrow" d="M0 62V38M-9 47l9-9 9 9"/></g>`);
    h += catAt(s.cat, 'data-cat');
    svg.innerHTML = h;
  }

  /* ---------- 怪獸對戰 ---------- */
  const NAMES = { knight: '霧影騎士', treant: '深淵樹妖', warden: '迷宮守門者' };   // 頭目不在 ARC_ENEMIES 裡
  const monName = id => (typeof ARC_ENEMIES !== 'undefined' && ARC_ENEMIES[id] && ARC_ENEMIES[id].name) || NAMES[id] || '怪獸';
  const pips = (x, y, n, max, c) => Array.from({ length: max }, (_, i) =>
    `<circle class="pd-pip ${i < n ? c : ''}" cx="${x + (i % 8 - (Math.min(max, 8) - 1) / 2) * 17}" cy="${y + (i >> 3) * 17}" r="6"/>`).join('');
  /* 換招後的那一排 */
  const row2 = (loop, now, safe) => {
    const w = Math.min(92, 580 / loop.length), X = 300 - loop.length * w / 2;
    return `<rect class="pd-again is-rage" x="${X - 3}" y="330" width="${loop.length * w}" height="70" rx="14"/>` + loop.map((a, i) => `<g transform="translate(${X + i * w} 338)"><rect class="pd-mv mv-${a}${i === now ? ' is-now' : ''}${safe && (a === 'rest' || a === 'wall') ? ' is-safe' : ''}" x="3" width="${w - 12}" height="54" rx="10"/><text class="pd-mt" x="${w / 2 - 3}" y="34">${PuzRules.DUEL_NAME[a]}</text></g>`).join('');
  };
  /* safe:提示用,標出可以放心出手的回合 */
  function duel(svg, l, s, opt = {}) {
    const all = [...(l.intro || []), ...l.loop], n = all.length, w = Math.min(92, 580 / n), X = 300 - n * w / 2, i0 = (l.intro || []).length;
    const foe = l.foes ? l.foes[s.c] : l.foe, H = l.rage ? 410 : 336, rg = l.rage, raged = s.r != null;
    const t = s.t - 1, now = raged && t >= s.r ? -1 : t < 0 ? -1 : t < i0 ? t : i0 + (t - i0) % l.loop.length;   // 亮的是剛做完的那一回合
    const last = opt.last || {};
    const pet = opt.pet || '';
    svg.setAttribute('viewBox', `0 0 600 ${H}`);
    svg.innerHTML = `<rect class="pd-arena" width="600" height="${H}" rx="16"/>
      <ellipse class="pd-mat" cx="140" cy="164" rx="96" ry="20"/><ellipse class="pd-mat" cx="460" cy="164" rx="96" ry="20"/>
      ${s.up ? '<circle class="pd-aura" cx="140" cy="104" r="72"/>' : ''}
      <g class="pd-act ${last.op ? 'me-' + last.op : ''}${last.hurt ? ' is-hurt' : ''}">${pet
        ? `<g data-alt style="display:none" transform="translate(140 112) scale(2.4)">${CAT}</g><image href="${pet}" x="62" y="22" width="156" height="152" preserveAspectRatio="xMidYMax meet"/>`
        : `<g transform="translate(140 112) scale(2.4)">${CAT}</g>`}</g>
      ${last.op === 'G' ? '<path class="pd-shield" d="M222 58q34 46 0 100"/>' : ''}
      <g class="pd-act ${last.foeMove ? 'foe-' + last.foeMove : ''}${last.dealt ? ' is-hurt' : ''}">
        <g data-alt style="display:none" transform="translate(460 108)"><path class="pd-mon" d="M-62 48C-70-20-40-62 0-62S70-20 62 48Q46 36 31 50T0 48T-31 50T-62 48Z"/><path class="pd-horn" d="M-34-50-46-82-14-60ZM34-50 46-82 14-60Z"/><circle class="pd-mw" cx="-20" cy="-14" r="14"/><circle class="pd-mw" cx="20" cy="-14" r="14"/><circle class="pd-mb" cx="-25" cy="-13" r="6"/><circle class="pd-mb" cx="15" cy="-13" r="6"/></g>
        <image href="${ART_BASE}arcade/monsters/mon-${l.mon}.webp" x="378" y="14" width="164" height="160" preserveAspectRatio="xMidYMax meet"/></g>
      ${last.foeMove === 'wall' ? '<path class="pd-shield is-foe" d="M378 58q-34 46 0 100"/>' : ''}
      ${pips(140, 194, s.me, l.me, 'is-me')}${pips(460, 194, s.foe, foe, 'is-foe')}
      <text class="pd-hp" x="22" y="34">${s.me} 滴</text><text class="pd-hp is-r" x="578" y="34">${s.foe} 滴</text>
      ${last.hurt ? `<text class="pd-num" x="228" y="60">−${last.hurt}</text>` : last.op === 'C' ? '<text class="pd-num is-c" x="228" y="60">蓄力</text>' : ''}
      ${last.dealt ? `<text class="pd-num" x="372" y="60">−${last.dealt}</text>` : last.blocked ? '<text class="pd-num is-c" x="352" y="40">擋住了</text>' : ''}
      <text class="pd-cap" x="300" y="244">${l.foes ? `第 ${s.c + 1} 隻,共 ${l.foes.length} 隻。` : ''}${rg ? `血剩 ${rg.at} 滴以下,就換成下面那一排` : i0 ? '先做前面的,再一直重複框起來的' : '怪獸一直重複這一輪'}</text>
      <rect class="pd-again" x="${X + i0 * w - 3}" y="254" width="${l.loop.length * w}" height="70" rx="14"/>
      ${all.map((a, i) => `<g transform="translate(${X + i * w} 262)"><rect class="pd-mv mv-${a}${i === now ? ' is-now' : ''}${opt.safe && (a === 'rest' || a === 'wall') ? ' is-safe' : ''}" x="3" width="${w - 12}" height="54" rx="10"/><text class="pd-mt" x="${w / 2 - 3}" y="34">${PuzRules.DUEL_NAME[a]}</text></g>`).join('')}
      ${rg ? row2(rg.loop, raged && t >= s.r ? (t - s.r) % rg.loop.length : -1, opt.safe) : ''}`;
    /* 圖載不到:換成程式畫的 */
    svg.querySelectorAll('image').forEach(im => im.addEventListener('error', () => {
      const alt = im.parentNode.querySelector('[data-alt]');
      if (alt) alt.style.display = '';
      im.remove();
    }));
  }

  /* ---------- 畫圖機 ---------- */
  function pen(svg, l, s, opt = {}) {
    const g = PuzRules.goalOf(l), pad = .45, v = opt.thumb ? [g.view[0] + .75, g.view[1] + .75, g.view[2] - .75, g.view[3] - .75] : g.view;
    const x0 = v[0] - pad + .5, y0 = v[1] - pad + .5, W = v[2] - v[0] + 2 * pad - 1, H = v[3] - v[1] + 2 * pad - 1, k = 80;
    const u = Math.min(1.6, Math.max(1, Math.max(W, H) / 5));     // 圖越大線越粗,縮小之後看起來才一樣
    const px = a => ((a - x0) * k).toFixed(1), py = a => ((a - y0) * k).toFixed(1);
    const ln = (key, c) => { const [a, b] = key.split(' ').map(p => p.split(',').map(Number)); return `<path class="${c}" d="M${px(a[0])} ${py(a[1])}L${px(b[0])} ${py(b[1])}"/>`; };
    const [x, y] = PuzRules.xy(s.p);
    svg.setAttribute('viewBox', `0 0 ${(W * k).toFixed(1)} ${(H * k).toFixed(1)}`);
    svg.innerHTML = `<g style="--u:${u.toFixed(2)}"><rect class="pp-paper" width="${W * k}" height="${H * k}" rx="14"/>`
      + [...g.lines].map(q => ln(q, 'pp-ghost')).join('')
      + s.done.map(q => ln(q, g.lines.has(q) ? 'pp-ink' : 'pp-bad')).join('')
      + (opt.thumb ? '' : `<circle class="pp-home" cx="${px(0)}" cy="${py(0)}" r="${9 * u}"/><g data-pen class="pm-mv" style="transform:translate(${px(x)}px,${py(y)}px) rotate(${s.a}deg) scale(${(.85 * u).toFixed(2)})">${CAT}</g>`) + '</g>';
  }

  const DRAW = { push, duel, pen };
  const draw = (game, svg, l, s, opt) => DRAW[game](svg, l, s, opt);
  return { OPS, C, icon, star, draw, monName, CAT, actor, catAt, turnCat, loadArt, artSrc };
})();
