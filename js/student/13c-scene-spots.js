/* ============================================
   島上的建築內部 · 場景裡可以點的東西(3.47.0)
   ────────────────────────────────────────────
   使用者 12/27:「三項依序都修」第 1 項 —— DEMO 裡卷軸、徽章、果實是可以點的,正式版也要。

   **規則一個都不動的做法**:場景裡的東西是從下面那一頁「長出來」的 ——
   每一樣都對到那一頁上的一張卡(測驗卡、關卡、作業、徽章、商品、遊戲),
   點下去只會做兩件事之一:
     · 那張卡上本來就有、而且只是「打開」的按鈕(開始作答、打開關卡、進入遊戲、說明分類)→ 按它
     · 其他(兌換、交作業……任何會花點數或送出東西的)→ 只捲到那張卡、閃一下,讓學生自己按
   所以場景裡永遠不會多出一條買東西或送出的路。

   每次 render 之後由 SceneShell 重新長一次(那一頁的 DOM 也是每次重畫)。
============================================ */
const SceneSpots = (() => {
  const MAX = 8;
  const txt = el => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
  /* 只有這幾種 onclick 是「打開」—— 點場景裡的東西時才可以替學生按 */
  const SAFE = /StudentApp\.(openQuiz|bkOpen)\(|ArcHub\.open\(|helpGo|showHelpSec|setHelp/;
  const safeBtn = (card, sel) => [...card.querySelectorAll(sel || 'button')].find(b =>
    !b.disabled && SAFE.test(b.getAttribute('onclick') || ''));

  /* 每一棟:從那一頁找出卡片 → 場景裡的東西 */
  const KIND = {
    quiz: { art: 'scroll', cards: '.student-quiz-card', label: '.student-quiz-title',
      state: c => c.querySelector('.student-quiz-score') ? 'done' : safeBtn(c) ? 'hot' : 'wait',
      tag: c => txt(c.querySelector('.student-quiz-score')) || (safeBtn(c) ? '開始作答' : txt(c.querySelector('.student-quiz-done')).replace(/\(.*$/, '')) },
    blocks: { art: 'board', cards: '.bk-node', label: '.bk-node-name',
      state: c => c.classList.contains('is-locked') ? 'lock' : c.classList.contains('is-done') ? 'done' : 'hot',
      tag: c => c.classList.contains('is-locked') ? '還沒開' : txt(c.querySelector('.bk-node-stars')) },
    homework: { art: 'paper', cards: '.hw-stu-card', label: '.hw-stu-name',
      state: c => c.classList.contains('is-done') ? 'done' : 'hot',
      tag: c => c.classList.contains('is-done') ? '已繳交' : '還沒交' },
    achieve: { art: 'badge', cards: '.ach-card.is-got', label: '.ach-body b', icon: c => c.querySelector('.ach-badge img, .ach-badge span'),
      state: () => 'done', tag: () => '' },
    fruit: { art: 'item', cards: '.prize-card', label: '.prize-name', icon: c => c.querySelector('.prize-icon'),
      state: c => c.classList.contains('disabled') ? 'dim' : 'hot', tag: c => txt(c.querySelector('.prize-price')) || txt(c.querySelector('button')) },
    room: { art: 'item', cards: '.prize-card', label: '.prize-name', icon: c => c.querySelector('.prize-icon'),
      state: c => c.classList.contains('disabled') ? 'dim' : 'hot', tag: c => txt(c.querySelector('.prize-price')) || txt(c.querySelector('button')) },
    prize: { art: 'gift', cards: '.prize-card', label: '.prize-name', icon: c => c.querySelector('.prize-icon'),
      state: c => c.classList.contains('disabled') ? 'dim' : 'hot', tag: c => txt(c.querySelector('.prize-price')) || txt(c.querySelector('button')) },
    arcade: { art: 'portal', cards: '.arc-game', label: '.arc-game-title',
      state: c => c.classList.contains('is-locked') ? 'lock' : 'hot', tag: c => c.classList.contains('is-locked') ? '還沒開啟' : '進入遊戲',
      press: c => { const b = c.querySelector('.arc-game-cover'); return b && !b.disabled ? b : null; } },
    help: { art: 'notice', cards: '.help-nav [role="tab"], .help-nav button', label: null,
      state: c => c.getAttribute('aria-selected') === 'true' || c.classList.contains('active') ? 'done' : 'hot', tag: () => '',
      press: c => c }
  };
  /* 說明的分類按鈕本身就是切換分類,按它沒有副作用 */

  /* ---------- 場景裡的東西長什麼樣(SVG,跟著 currentColor / 狀態變色) ---------- */
  const ART = {
    scroll: `<svg viewBox="0 0 80 96" aria-hidden="true"><rect x="16" y="14" width="48" height="70" rx="4" fill="#f6e7c4" stroke="#a8723e" stroke-width="3"/><rect x="10" y="8" width="60" height="12" rx="6" fill="#c9925a" stroke="#7a4a2a" stroke-width="3"/><rect x="10" y="78" width="60" height="12" rx="6" fill="#c9925a" stroke="#7a4a2a" stroke-width="3"/><path d="M26 34h28M26 46h24M26 58h28" stroke="#b8a88e" stroke-width="4" stroke-linecap="round"/><path d="M36 84v10l4-3 4 3V84" fill="#d9576b"/></svg>`,
    board: `<svg viewBox="0 0 96 80" aria-hidden="true"><rect x="6" y="8" width="84" height="64" rx="10" fill="#1c2733" stroke="#8fd0ff" stroke-width="3"/>${[0, 1, 2, 3, 4].map(r => [0, 1, 2, 3, 4].map(c => `<rect x="${26 + c * 10}" y="${18 + r * 10}" width="6" height="6" rx="1.5" fill="${[6, 8, 12, 16, 18].includes(r * 5 + c) ? '#ff5a4a' : '#33475c'}"/>`).join('')).join('')}<circle cx="16" cy="40" r="5" fill="#f2c14e"/><circle cx="80" cy="40" r="5" fill="#f2c14e"/><path d="M14 72v6M30 72v6M48 72v6M66 72v6M82 72v6" stroke="#c9a24a" stroke-width="4"/></svg>`,
    paper: `<svg viewBox="0 0 80 96" aria-hidden="true"><path d="M12 10h44l14 14v62H12Z" fill="#fffbe9" stroke="#b8a88e" stroke-width="3"/><path d="M56 10v14h14" fill="#efe3c4" stroke="#b8a88e" stroke-width="3"/><circle cx="40" cy="10" r="6" fill="#d9576b"/><path d="M22 40h36M22 52h30M22 64h34" stroke="#c9bca0" stroke-width="4" stroke-linecap="round"/></svg>`,
    gift: `<svg viewBox="0 0 88 88" aria-hidden="true"><rect x="10" y="34" width="68" height="46" rx="6" fill="#d9576b" stroke="#8a3020" stroke-width="3"/><rect x="6" y="24" width="76" height="16" rx="4" fill="#e86b7e" stroke="#8a3020" stroke-width="3"/><rect x="38" y="24" width="12" height="56" fill="#f2c14e"/><path d="M44 24c-10-14-26-8-18 0M44 24c10-14 26-8 18 0" fill="none" stroke="#f2c14e" stroke-width="5" stroke-linecap="round"/></svg>`,
    notice: `<svg viewBox="0 0 80 80" aria-hidden="true"><rect x="10" y="10" width="60" height="62" rx="4" fill="#fffbe9" stroke="#8a5a34" stroke-width="3" transform="rotate(-4 40 40)"/><circle cx="40" cy="12" r="5" fill="#2fa4a0"/><path d="M22 34h36M22 46h30M22 58h34" stroke="#c9bca0" stroke-width="4" stroke-linecap="round"/></svg>`
  };
  const PORTAL = ['#6ad8ff', '#ff7a4a', '#8aff9a', '#d48aff'];

  function art(kind, card, i) {
    const k = KIND[kind];
    if (k.art === 'portal') return `<span class="scn-portal" style="--pc:${PORTAL[i % PORTAL.length]}"><i></i></span>`;
    if (k.art === 'badge' || k.art === 'item' || (k.art === 'gift' && k.icon)) {
      const ic = k.icon && k.icon(card);
      if (ic) {
        const face = ic.tagName === 'IMG' ? `<img src="${escapeHtml(ic.getAttribute('src'))}" alt="">` : ic.innerHTML;
        return k.art === 'badge' ? `<span class="scn-medal">${face}</span>`
          : k.art === 'gift' ? `<span class="scn-gift">${ART.gift}<span class="scn-gift-ic">${face}</span></span>`
          : `<span class="scn-orb">${face}</span>`;
      }
    }
    return ART[k.art] || ART.paper;
  }

  /* 那一頁的卡片 → 場景裡的東西。回 HTML;點擊交給 bind() */
  function build(kind) {
    const k = KIND[kind];
    if (!k) return null;
    const pane = document.querySelector('#studentView .student-pane');
    if (!pane) return null;
    const cards = [...pane.querySelectorAll(k.cards)];
    if (!cards.length) return { html: '', cards };
    const shown = cards.slice(0, MAX);
    const html = shown.map((c, i) => {
      const label = k.label ? txt(c.querySelector(k.label)) : txt(c);
      const st = k.state(c), tag = k.tag(c);
      return `<button type="button" class="scn-spot is-${st} art-${k.art}" data-i="${i}" aria-label="${escapeHtml(label)}${tag ? '(' + escapeHtml(tag) + ')' : ''}" style="--d:${(i % 4) * 0.4}s">
        <span class="scn-art">${art(kind, c, i)}${st === 'lock' ? '<span class="scn-lock" aria-hidden="true">🔒</span>' : ''}</span>
        ${label ? `<span class="scn-lbl">${escapeHtml(label)}</span>` : ''}${tag ? `<span class="scn-tag">${escapeHtml(tag)}</span>` : ''}</button>`;
    }).join('') + (cards.length > MAX ? `<button type="button" class="scn-spot scn-more" data-more="1"><span class="scn-art"><span class="scn-more-n">+${cards.length - MAX}</span></span><span class="scn-lbl">看全部</span></button>` : '');
    return { html, cards: shown };
  }

  /* 捲到那張卡、閃一下 */
  function flash(card) {
    if (!card) return;
    let still = false; try { still = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { /* 舊瀏覽器 */ }
    card.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'center' });
    card.classList.remove('scn-flash'); void card.offsetWidth; card.classList.add('scn-flash');
    setTimeout(() => card.classList.remove('scn-flash'), 1600);
  }

  function bind(stage, kind, cards) {
    const k = KIND[kind];
    stage.addEventListener('click', e => {
      const b = e.target.closest('.scn-spot'); if (!b) return;
      if (b.dataset.more) { flash(document.querySelector('#studentView .student-pane')); return; }
      const card = cards[+b.dataset.i]; if (!card || !card.isConnected) return;
      /* 只按「打開」;其他都只帶過去 */
      const press = k.press ? k.press(card) : safeBtn(card);
      if (press && !b.classList.contains('is-lock')) { press.click(); return; }
      flash(card);
    });
  }

  return { KIND, build, bind, flash, SAFE };
})();
