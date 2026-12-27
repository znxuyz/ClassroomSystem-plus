/* ============================================
   島上的作業 · 交作品佈告欄(3.54.0,2.5D)
   ────────────────────────────────────────────
   使用者 12/27 選作業用 2.5D;「所有原本呆板的內容都要融入你的建築」。
   場景本身就是作業頁:草地上一座有屋頂的木頭佈告欄,每一份作業是一張用圖釘釘在軟木板上的任務單
   (作業名、說明、期限、繳交可得幾分),右下角蓋章:還沒交、已逾期(紅章)、已繳交(綠章)、上傳中(進度條)。
   點任務單跳出原本那張作業卡,「選擇檔案繳交」「重新繳交」都是卡上原本的按鈕(不會替學生選檔案)。
   作業多的時候佈告欄變高,上下捲。
   資料:StudentApp.homeworkData()(js/student/08-homework.js,卡片是原本的 homeworkCard)。
   畫面全是 SVG 和 CSS,沒有 WebGL。
============================================ */
const SceneHomework = (() => {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const PINS = ['#e2525f', '#3a8fd8', '#f2c14e', '#5ab05a', '#b06ad8'];

  /* 遠景:晴天、遠山、樹、草地(固定不動) */
  const SKY = `<svg class="sh2-sky" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>
      <linearGradient id="hwSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7cc4f2"/><stop offset=".6" stop-color="#bfe4f6"/><stop offset="1" stop-color="#e8f6ea"/></linearGradient>
      <linearGradient id="hwHill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fca7a"/><stop offset="1" stop-color="#5a9a52"/></linearGradient>
      <linearGradient id="hwGround" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7cc26a"/><stop offset="1" stop-color="#4f8f45"/></linearGradient>
      <radialGradient id="hwSun" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fffbe0"/><stop offset=".4" stop-color="#fff2a8" stop-opacity=".7"/><stop offset="1" stop-color="#fff2a8" stop-opacity="0"/></radialGradient></defs>
    <rect width="1600" height="900" fill="url(#hwSky)"/><circle cx="1330" cy="150" r="190" fill="url(#hwSun)"/>
    <path d="M0 560 Q200 470 420 520 T860 500 Q1100 450 1300 510 T1600 490 V900 H0Z" fill="#a9d6a0" opacity=".8"/>
    <path d="M0 620 Q260 560 520 600 T1040 590 Q1300 560 1600 610 V900 H0Z" fill="url(#hwHill)"/>
    ${[[90, 600, 1], [230, 590, .8], [1350, 595, 1.1], [1500, 610, .9], [700, 585, .6], [980, 590, .7]].map(([x, y, k]) => `<g transform="translate(${x} ${y}) scale(${k})"><rect x="-9" y="-10" width="18" height="70" fill="#7a5232"/><circle cx="0" cy="-40" r="58" fill="#4f9a4a"/><circle cx="-30" cy="-18" r="40" fill="#5fae55"/><circle cx="32" cy="-22" r="42" fill="#56a44e"/><circle cx="-10" cy="-62" r="30" fill="#6cbc5e"/></g>`).join('')}
    <rect y="700" width="1600" height="200" fill="url(#hwGround)"/>
    <!-- 3.59.0 草地上多一些東西:遠處一排白色小籬笆、一條走到佈告欄的石子小路、長椅、花圃和小草 -->
    ${Array.from({ length: 34 }, (_, i) => `<g transform="translate(${i * 48} 690)"><rect x="-4" y="-34" width="8" height="40" rx="2" fill="#fffaf0" stroke="#c8bfa8" stroke-width="1.5"/><path d="M-4 -34 L0 -42 L4 -34" fill="#fffaf0"/></g>`).join('')}
    <rect x="0" y="664" width="1600" height="6" fill="#fffaf0" opacity=".9"/><rect x="0" y="680" width="1600" height="5" fill="#fffaf0" opacity=".9"/>
    <path d="M740 700 Q760 790 700 900 L900 900 Q840 790 860 700 Z" fill="#e2cf9a"/>
    ${Array.from({ length: 22 }, (_, i) => { const t = i / 22, x = 800 + Math.sin(i * 2.3) * (60 + t * 70), y = 706 + t * 190; return `<ellipse cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" rx="${7 + t * 10}" ry="${4 + t * 5}" fill="${i % 2 ? '#c9b380' : '#d6c290'}"/>`; }).join('')}
    <g transform="translate(1110 790)"><rect x="-90" y="-46" width="180" height="12" rx="4" fill="#9a6a3e"/><rect x="-90" y="-28" width="180" height="12" rx="4" fill="#9a6a3e"/>
      <rect x="-96" y="-4" width="192" height="14" rx="4" fill="#b07a44"/><rect x="-80" y="10" width="10" height="34" fill="#5a3a20"/><rect x="70" y="10" width="10" height="34" fill="#5a3a20"/><rect x="-80" y="-50" width="8" height="50" fill="#5a3a20"/><rect x="72" y="-50" width="8" height="50" fill="#5a3a20"/></g>
    ${[[330, 770], [560, 820], [1290, 760], [430, 860]].map(([x, y], k) => `<g transform="translate(${x} ${y})"><ellipse cx="0" cy="10" rx="70" ry="20" fill="#7a5232"/><ellipse cx="0" cy="4" rx="64" ry="16" fill="#5a3a20"/>
      ${Array.from({ length: 7 }, (_, j) => `<circle cx="${-48 + j * 16}" cy="${-4 - (j % 2) * 8}" r="9" fill="${['#ff7aa8', '#ffd24a', '#ffffff', '#b98aff'][(j + k) % 4]}"/><circle cx="${-48 + j * 16}" cy="${-4 - (j % 2) * 8}" r="3" fill="#e8a020"/>`).join('')}</g>`).join('')}
    ${Array.from({ length: 30 }, (_, i) => `<circle cx="${(i * 211) % 1600}" cy="${720 + (i * 53) % 170}" r="${5 + (i % 3) * 2}" fill="${['#ffffff', '#ffe07a', '#ff9fbf', '#c8a8ff'][i % 4]}"/>`).join('')}
    ${Array.from({ length: 40 }, (_, i) => { const x = (i * 157) % 1600, y = 712 + (i * 97) % 180; return `<path d="M${x} ${y} l-5 -14 M${x} ${y} l0 -17 M${x} ${y} l6 -13" stroke="#3f7a3c" stroke-width="3" stroke-linecap="round"/>`; }).join('')}
  </svg><i class="sh2-cloud is-a"></i><i class="sh2-cloud is-b"></i>`;

  function mount(host, A, opts) {
    if (typeof A.homeworkData !== 'function') return null;
    host.innerHTML = `<div class="sh2-bg">${SKY}</div>`;
    const ui = document.createElement('div'); ui.className = 'sh2-ui'; ui.id = 'sceneHomework';
    ui.innerHTML = `<div class="sh2-view"><div class="sh2-stand">
        <div class="sh2-roof" aria-hidden="true"><i></i></div>
        <div class="sh2-board"><div class="sh2-title" aria-hidden="true">作品佈告欄</div><div class="sh2-sheets"></div></div>
        <div class="sh2-legs" aria-hidden="true"><i></i><i></i></div>
        <div class="sh2-box" aria-hidden="true"><b>作品投遞箱</b></div>
      </div></div><div class="sr-pop sh2-pop" hidden></div>`;
    document.body.appendChild(ui);
    const $ = s => ui.querySelector(s);
    const view = $('.sh2-view');
    let data = null, sig = '', openId = null, alive = true;

    function layout() {
      const l = opts && opts.left ? opts.left() : 0, t0 = opts && opts.top ? opts.top() : 76, top = innerHeight <= 520 ? Math.max(t0, 104) : t0;
      view.style.left = l + 'px'; view.style.top = top + 'px';
      const fw = Math.max(260, innerWidth - l);
      const cols = fw >= 1180 ? 4 : fw >= 860 ? 3 : fw >= 480 ? 2 : 1;
      ui.style.setProperty('--sh2-cols', cols);
      ui.style.setProperty('--sh2-w', Math.round(Math.min(1180, fw - 40)) + 'px');
    }
    function build() {
      layout();
      const items = data.items;
      $('.sh2-sheets').innerHTML = items.length ? items.map((it, i) => {
        const rot = ((i * 37) % 7 - 3) * 0.6, pin = PINS[i % PINS.length];
        return `<button type="button" class="sh2-sheet is-${it.state}" data-i="${i}" style="--rot:${rot}deg;--pin:${pin}" aria-label="${esc(it.name)},${esc(it.tag)}">
          <i class="sh2-pin" aria-hidden="true"></i>
          <b class="sh2-name">${esc(it.name)}</b>
          ${it.desc ? `<span class="sh2-desc">${esc(it.desc)}</span>` : ''}
          <span class="sh2-meta">${it.due ? `<span>📅 期限 ${esc(it.due)}</span>` : ''}${it.points ? `<span class="sh2-pts">★ 繳交可得 ${it.points} 分</span>` : ''}</span>
          ${it.state === 'up' ? `<span class="sh2-prog"><i style="width:${esc(it.tag.replace(/\D/g, '') || 0)}%"></i></span>` : ''}
          <em class="sh2-stamp is-${it.state}">${esc(it.tag)}</em></button>`;
      }).join('') : `<div class="sh2-empty"><b>目前沒有要交的作業</b><small>老師開放繳交之後,任務單會釘在這塊板子上。</small></div>`;
    }
    function update(A2) {
      data = A2.homeworkData();
      const nsig = JSON.stringify(data.items.map(x => [x.id, x.state, x.tag, x.name, x.desc, x.due, x.points]));
      if (nsig !== sig) { sig = nsig; build(); }
      refreshCard();
    }
    function open(i) {
      const it = data.items[i]; if (!it) return;
      openId = it.id;
      const p = $('.sh2-pop');
      p.innerHTML = `<div class="sr-scrim" data-x></div><div class="sr-card sh2-card" role="dialog" aria-modal="true" aria-label="${esc(it.name)}">
        <button type="button" class="sr-x" data-x aria-label="關閉">×</button><h3>${esc(it.name)}</h3><p class="sh2-note is-${it.state}">${esc(it.tag)}</p><div class="sr-card-body sh2-card-body">${it.cardHtml}</div></div>`;
      p.hidden = false; const x = p.querySelector('.sr-x'); if (x) x.focus({ preventScroll: true });
    }
    function refreshCard() {
      const p = $('.sh2-pop'); if (p.hidden || !openId || !data) return;
      const i = data.items.findIndex(x => x.id === openId); if (i < 0) { close(); return; }
      const body = p.querySelector('.sh2-card-body'); if (body && body.innerHTML !== data.items[i].cardHtml) open(i);
    }
    function close() { const p = $('.sh2-pop'); p.hidden = true; p.innerHTML = ''; openId = null; }
    ui.addEventListener('click', e => {
      const f = e.target.closest('.sh2-sheet'); if (f) { open(+f.dataset.i); return; }
      if (e.target.closest('[data-x]')) close();
    });
    const onKey = e => { if (e.key === 'Escape') close(); };
    addEventListener('keydown', onKey);
    let rz = 0; const onResize = () => { clearTimeout(rz); rz = setTimeout(() => { if (alive && data) layout(); }, 120); };
    addEventListener('resize', onResize);

    update(A);
    return {
      webgl: false, native: true,
      update(A2) { update(A2); },
      refresh() { },
      debug: () => data ? data.items.map(x => x.state) : [],
      dispose() { alive = false; removeEventListener('keydown', onKey); removeEventListener('resize', onResize); ui.remove(); host.innerHTML = ''; }
    };
  }
  return { mount };
})();
