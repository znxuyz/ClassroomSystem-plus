/* ============================================
   島上的積木冒險 · 冒險地圖(3.55.0,2.5D)
   ────────────────────────────────────────────
   使用者 12/27 選積木冒險用 2.5D;「所有原本呆板的內容都要融入你的建築」。
   場景本身就是關卡地圖:海上一座島,一條彎彎曲曲的小路從島的南邊(第 1 關)走到北邊的城堡(終點),
   每一關是路上的一塊石台:做完的插著旗子、上面有星星;鎖住的蓋著霧、掛著鎖;
   現在該挑戰的那一關發亮,守護獸站在上面。台子下面一塊木牌寫第幾關、名字、星星。
   點石台跳出那一關的卡片(原本那張關卡卡,「開始挑戰」就是原本的 bkOpen);鎖住的點不開。
   關卡多的時候島變長,上下捲;一進來捲到守護獸站的那一關。
   資料:StudentApp.blocksData()(js/student/06-blocks.js,和原本那一頁同一份)。判題、星星、分數都沒動。
============================================ */
const SceneBlocks = (() => {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const starText = n => '★★★'.slice(0, n) + '☆☆☆'.slice(0, 3 - n);
  const ROW = 190, TOP = 260, BOT = 230;   // 一排關卡的高度、上面城堡、下面起點(px)

  const SEA = `<svg class="sb-sea" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>
      <linearGradient id="sbSea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4fb6d8"/><stop offset="1" stop-color="#2a7fb0"/></linearGradient></defs>
    <rect width="1600" height="900" fill="url(#sbSea)"/>
    ${Array.from({ length: 40 }, (_, i) => `<path d="M${(i * 157) % 1600} ${(i * 97) % 900}q14 -8 28 0t28 0" fill="none" stroke="#bdeaf7" stroke-width="3" stroke-linecap="round" opacity=".45"/>`).join('')}
  </svg>`;

  /* 島和路:依照關卡數算位置,一排幾關看寬度,蛇行往上 */
  function plan(n, W) {
    const cols = W >= 760 ? 4 : W >= 500 ? 3 : 2, rows = Math.max(1, Math.ceil(n / cols));
    const H = TOP + rows * ROW + BOT, pts = [];
    for (let i = 0; i < n; i++) {
      const r = Math.floor(i / cols), c = i % cols, cc = r % 2 ? cols - 1 - c : c;
      const m = Math.min(120, Math.max(72, W * 0.16)), x = cols > 1 ? m + cc * (W - 2 * m) / (cols - 1) : W / 2;   // 兩邊留出木牌的寬度
      const wob = ((i * 53) % 7 - 3) * 6;
      pts.push([x, H - BOT - r * ROW - ROW / 2 + wob]);
    }
    return { cols, rows, H, pts };
  }
  /* 路:穿過每一關的平滑曲線(起點在島的南邊,終點是城堡) */
  function pathD(pts) {
    if (pts.length < 2) return '';
    let d = `M${pts[0][0]} ${pts[0][1]}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      d += ` C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
    }
    return d;
  }
  function islandSvg(W, H, pts, items) {
    const start = [pts.length ? pts[0][0] : W / 2, H - 60], goal = [W / 2, 150];   // 「出發!」就在第 1 關正下方
    const all = [start].concat(pts, [goal]);
    const path = pathD(all);
    const trees = [];
    for (let k = 0; k < Math.round(H / 60); k++) {
      const x = ((k * 197) % 1000) / 1000 * W, y = 110 + ((k * 389) % 1000) / 1000 * (H - 200);
      if (all.some(p => Math.hypot(p[0] - x, p[1] - y) < 95)) continue;
      const s = 0.7 + (k % 3) * 0.2;
      trees.push(k % 4 === 0
        ? `<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)}) scale(${s})"><ellipse cx="0" cy="10" rx="26" ry="8" fill="#000" opacity=".12"/><path d="M-22 8 Q-26 -14 -6 -22 Q8 -30 20 -14 Q30 2 18 10 Z" fill="#9a9a9a"/><path d="M-12 -10 Q0 -20 12 -10" stroke="#c8c8c8" stroke-width="4" fill="none"/></g>`
        : `<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)}) scale(${s})"><ellipse cx="0" cy="18" rx="24" ry="7" fill="#000" opacity=".14"/><rect x="-5" y="-4" width="10" height="22" fill="#7a5232"/><circle cx="0" cy="-20" r="26" fill="${['#4f9a4a', '#5fae55', '#3f8a40'][k % 3]}"/><circle cx="-12" cy="-8" r="18" fill="#5fae55"/><circle cx="12" cy="-10" r="18" fill="#56a44e"/></g>`);
    }
    /* 3.59.0 島上多一些東西:路邊不碰到的地方一座小池塘(有荷葉)、成叢的小草、香菇和石頭堆 */
    const far = (x, y, r) => !all.some(p => Math.hypot(p[0] - x, p[1] - y) < r);
    let pond = '';
    for (let k = 0; k < 40 && !pond; k++) { const x = 120 + ((k * 331) % 1000) / 1000 * (W - 240), y = 260 + ((k * 577) % 1000) / 1000 * Math.max(60, H - 520);
      if (far(x, y, 150)) pond = `<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)})"><ellipse cx="0" cy="6" rx="92" ry="44" fill="#c9a46a"/><ellipse cx="0" cy="0" rx="84" ry="38" fill="#5ab0d8"/><ellipse cx="-14" cy="-8" rx="50" ry="16" fill="#9ad8f0" opacity=".55"/>
        <ellipse cx="34" cy="10" rx="16" ry="9" fill="#5fae55"/><path d="M34 10 L48 4" stroke="#5ab0d8" stroke-width="3"/><ellipse cx="-40" cy="14" rx="12" ry="7" fill="#4f9a4a"/><circle cx="-38" cy="10" r="4" fill="#ff9fbf"/>
        ${[-70, -56, 62, 74].map((dx, i) => `<path d="M${dx} ${-20 + i * 10} v-26" stroke="#3f7a3c" stroke-width="4" stroke-linecap="round"/><ellipse cx="${dx}" cy="${-48 + i * 10}" rx="4" ry="9" fill="#7a5232"/>`).join('')}</g>`; }
    const tufts = Array.from({ length: Math.round(H / 26) }, (_, k) => { const x = ((k * 449) % 1000) / 1000 * W, y = 90 + ((k * 739) % 1000) / 1000 * (H - 150);
      return far(x, y, 40) ? `<path d="M${x.toFixed(0)} ${y.toFixed(0)} l-6 -14 M${x.toFixed(0)} ${y.toFixed(0)} l0 -18 M${x.toFixed(0)} ${y.toFixed(0)} l7 -13" stroke="#3f8a40" stroke-width="3" stroke-linecap="round"/>` : ''; }).join('');
    const bits = Array.from({ length: Math.round(H / 140) }, (_, k) => { const x = ((k * 857) % 1000) / 1000 * W, y = 130 + ((k * 293) % 1000) / 1000 * (H - 220);
      if (!far(x, y, 70)) return '';
      return k % 2 ? `<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)})"><rect x="-3" y="-2" width="6" height="12" rx="2" fill="#fff6e0"/><path d="M-12 -2 Q0 -20 12 -2 Z" fill="#e2525f"/><circle cx="-4" cy="-9" r="2.5" fill="#fff"/><circle cx="5" cy="-7" r="2" fill="#fff"/></g>`
        : `<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)})"><ellipse cx="0" cy="6" rx="22" ry="6" fill="#000" opacity=".1"/><ellipse cx="-6" cy="0" rx="14" ry="10" fill="#a8a8a0"/><ellipse cx="9" cy="2" rx="10" ry="8" fill="#bdbdb4"/><ellipse cx="-8" cy="-3" rx="6" ry="3" fill="#d8d8d0"/></g>`; }).join('');
    const flowers = Array.from({ length: Math.round(H / 18) }, (_, k) => { const x = ((k * 613) % 1000) / 1000 * W, y = 100 + ((k * 271) % 1000) / 1000 * (H - 160); return `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${3 + (k % 3)}" fill="${['#fff', '#ffe07a', '#ff9fbf', '#c8a8ff'][k % 4]}" opacity=".9"/>`; }).join('');
    return `<svg class="sb-island-art" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true"><defs>
        <linearGradient id="sbGrass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fd07a"/><stop offset="1" stop-color="#5fae55"/></linearGradient>
        <filter id="sbSoft"><feGaussianBlur stdDeviation="6"/></filter></defs>
      <rect x="-30" y="40" width="${W + 60}" height="${H - 40}" rx="120" fill="#f3dca0"/>
      <rect x="-18" y="56" width="${W + 36}" height="${H - 72}" rx="104" fill="url(#sbGrass)"/>
      <rect x="-18" y="56" width="${W + 36}" height="${H - 72}" rx="104" fill="none" stroke="#fff" stroke-width="6" opacity=".35" stroke-dasharray="18 22"/>
      ${pond}${tufts}${flowers}${bits}${trees.join('')}
      <path d="${path}" fill="none" stroke="#c9a46a" stroke-width="34" stroke-linecap="round"/>
      <path d="${path}" fill="none" stroke="#e8cf98" stroke-width="24" stroke-linecap="round"/>
      <path d="${path}" fill="none" stroke="#b08850" stroke-width="3" stroke-dasharray="2 18" stroke-linecap="round" opacity=".6"/>
      <!-- 起點的木牌和終點的城堡 -->
      <g transform="translate(${start[0]} ${start[1]})"><rect x="-4" y="-50" width="8" height="54" fill="#6b4128"/><rect x="-46" y="-78" width="92" height="34" rx="6" fill="#8a5a34" stroke="#3e2414" stroke-width="3"/><text x="0" y="-55" text-anchor="middle" font-size="18" fill="#fff6e0" font-weight="700">出發!</text></g>
      <g transform="translate(${goal[0]} ${goal[1]})">
        <rect x="-90" y="-40" width="180" height="86" fill="#d8cbb3" stroke="#8f7f68" stroke-width="4"/>
        ${[-90, -30, 30].map(x => `<rect x="${x}" y="-56" width="30" height="18" fill="#d8cbb3" stroke="#8f7f68" stroke-width="3"/>`).join('')}
        ${[-110, 70].map(x => `<rect x="${x}" y="-96" width="40" height="142" fill="#cfc2a8" stroke="#8f7f68" stroke-width="4"/><path d="M${x - 8} -96 L${x + 20} -136 L${x + 48} -96 Z" fill="#7a5aa8"/>`).join('')}
        <path d="M-22 46 V6 A22 22 0 0 1 22 6 V46 Z" fill="#6b4128"/><rect x="-3" y="-140" width="6" height="44" fill="#6b4128"/><path d="M3 -140 q30 6 50 0 q-20 12 -50 18 Z" fill="#e2525f" class="sb-flag"/>
        <text x="0" y="74" text-anchor="middle" font-size="18" fill="#3e2414" font-weight="700">終點城堡</text></g>
    </svg>`;
  }

  function mount(host, A, opts) {
    if (typeof A.blocksData !== 'function') return null;
    host.innerHTML = `<div class="sb-bg">${SEA}</div>`;
    const ui = document.createElement('div'); ui.className = 'sb-ui'; ui.id = 'sceneBlocks';
    ui.innerHTML = `<div class="sb-view"><div class="sb-island"><div class="sb-art"></div><div class="sb-nodes"></div><div class="sb-total"></div></div></div><div class="sr-pop sb-pop" hidden></div>`;
    document.body.appendChild(ui);
    const $ = s => ui.querySelector(s);
    const view = $('.sb-view');
    let data = null, sig = '', openId = null, alive = true, first = true, lastW = 0;

    function build() {
      const l = opts && opts.left ? opts.left() : 0, t0 = opts && opts.top ? opts.top() : 76, top = innerHeight <= 520 ? Math.max(t0, 104) : t0;
      view.style.left = l + 'px'; view.style.top = top + 'px';
      const W = Math.round(Math.min(980, Math.max(300, innerWidth - l - 32))); lastW = W;
      const items = data.items, pl = plan(items.length, W);
      const isl = $('.sb-island'); isl.style.width = W + 'px'; isl.style.height = pl.H + 'px';
      $('.sb-art').innerHTML = islandSvg(W, pl.H, pl.pts, items);
      $('.sb-nodes').innerHTML = items.length ? items.map((it, i) => {
        const [x, y] = pl.pts[i], st = it.locked ? 'locked' : it.stars ? 'done' : 'open';
        return `<button type="button" class="sb-node is-${st}${it.cur ? ' is-here' : ''}" data-i="${i}" style="left:${x.toFixed(0)}px;top:${y.toFixed(0)}px" aria-label="第 ${it.n} 關 ${esc(it.name)}${it.locked ? ',還沒開' : ''}">
          <span class="sb-stone"><b>${it.locked ? '🔒' : it.n}</b>${it.stars ? '<i class="sb-flagpin" aria-hidden="true"></i>' : ''}</span>
          ${it.cur ? `<span class="sb-pet" aria-hidden="true">${data.petHtml || esc(data.petIcon)}</span>` : ''}
          <span class="sb-label"><small>第 ${it.n} 關</small><b>${esc(it.name)}</b><em class="${it.stars ? 'on' : ''}">${starText(it.stars)}</em></span></button>`;
      }).join('') : `<div class="sb-empty" style="top:${(pl.H / 2).toFixed(0)}px"><b>目前沒有積木冒險</b><small>老師開放題目時,島上的小路會多一塊石台。做出來的功能對了就有分數。</small></div>`;
      /* 總星數掛在終點城堡下面(跟著島捲,不會蓋到木牌) */
      $('.sb-total').innerHTML = items.length ? `<span>★ ${data.total} / ${data.max}</span>` : '';
      $('.sb-total').style.left = (W / 2) + 'px'; $('.sb-total').style.top = '238px';
      clip();
      if (first) { first = false; const k = items.findIndex(x => x.cur); requestAnimationFrame(() => focusNode(k >= 0 ? k : 0)); }
    }
    /* 捲到畫面邊上、只露出一半的石台先收起來(不會壓到上面的按鈕) */
    function clip() {
      const vr = view.getBoundingClientRect();
      ui.querySelectorAll('.sb-node').forEach(n => { const r = n.getBoundingClientRect(), lb = n.querySelector('.sb-label').getBoundingClientRect();
        n.classList.toggle('is-clip', Math.min(r.top, lb.top) < vr.top - 1 || Math.max(r.bottom, lb.bottom) > vr.bottom + 1); });
    }
    let raf = 0; view.addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(clip); }, { passive: true });
    function focusNode(i) {
      const el = ui.querySelector(`.sb-node[data-i="${i}"]`); if (!el) { view.scrollTop = view.scrollHeight; return; }
      const r = el.getBoundingClientRect(), vr = view.getBoundingClientRect();
      view.scrollTop += (r.top + r.height / 2) - (vr.top + vr.height / 2); clip();
    }
    function petHtml(A2) {
      const s = A2.student; const src = s && typeof PetEngine !== 'undefined' && PetEngine.getImageSrc ? PetEngine.getImageSrc(s) : '';
      return src ? `<img src="${esc(src)}" alt="">` : '';
    }
    function cardHtml(it) {
      return `<div class="bk-map sb-card-map">${it.nodeHtml}</div>${it.locked ? '' : `<button type="button" class="btn btn-accent sb-go" onclick="StudentApp.bkOpen('${esc(it.id)}')">${it.stars ? '再挑戰一次' : '開始挑戰'}</button>`}`;
    }
    function update(A2) {
      data = A2.blocksData(); data.petHtml = petHtml(A2);
      const nsig = JSON.stringify(data.items.map(x => [x.id, x.stars, x.locked, x.cur, x.name])) + data.petHtml;
      if (nsig !== sig) { sig = nsig; build(); }
      refreshCard();
    }
    function open(i) {
      const it = data.items[i]; if (!it) return;
      openId = it.id;
      const p = $('.sb-pop');
      p.innerHTML = `<div class="sr-scrim" data-x></div><div class="sr-card sb-card" role="dialog" aria-modal="true" aria-label="第 ${it.n} 關 ${esc(it.name)}">
        <button type="button" class="sr-x" data-x aria-label="關閉">×</button><h3>第 ${it.n} 關 · ${esc(it.name)}</h3><p class="sb-note ${it.locked ? 'is-locked' : ''}">${esc(it.note)}</p><div class="sr-card-body sb-card-body">${cardHtml(it)}</div></div>`;
      p.hidden = false; const x = p.querySelector('.sr-x'); if (x) x.focus({ preventScroll: true });
    }
    function refreshCard() {
      const p = $('.sb-pop'); if (p.hidden || !openId || !data) return;
      const i = data.items.findIndex(x => x.id === openId); if (i < 0) { close(); return; }
      const body = p.querySelector('.sb-card-body'); if (body && body.innerHTML !== cardHtml(data.items[i])) open(i);
    }
    function close() { const p = $('.sb-pop'); p.hidden = true; p.innerHTML = ''; openId = null; }
    ui.addEventListener('click', e => {
      const f = e.target.closest('.sb-node'); if (f) { open(+f.dataset.i); return; }
      if (e.target.closest('[data-x]')) close();
    });
    const onKey = e => { if (e.key === 'Escape') close(); };
    addEventListener('keydown', onKey);
    let rz = 0; const onResize = () => { clearTimeout(rz); rz = setTimeout(() => { if (alive && data) build(); }, 120); };
    addEventListener('resize', onResize);

    update(A);
    return {
      webgl: false, native: true,
      update(A2) { update(A2); },
      refresh() { },
      debug: () => data ? data.items.map(x => x.locked ? 'locked' : x.stars) : [],
      dispose() { alive = false; removeEventListener('keydown', onKey); removeEventListener('resize', onResize); ui.remove(); host.innerHTML = ''; }
    };
  }
  return { mount };
})();
