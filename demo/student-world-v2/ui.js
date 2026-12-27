/* ============================================
   共用遊戲介面:圖示、HUD(頭像、名字、經驗、積分、通知)、快速導航、對話框、提示、
   載入/空白/錯誤/鎖定、場景轉場。兩個方案共用。
============================================ */
const UI = (() => {
  const P = {   // 線條圖示(24×24)
    home: 'M4 11 12 4l8 7M6 10v9h12v-9M10 19v-5h4v5', tower: 'M8 21V9l4-5 4 5v12M6 21h12M10 13h4M11 17h2', gallery: 'M4 10 12 5l8 5M5 10h14M6 10v8M10 10v8M14 10v8M18 10v8M4 20h16',
    market: 'M4 9h16l-1.5 10h-13ZM8 9V7a4 4 0 0 1 8 0v2', rank: 'M8 4h8v4a4 4 0 0 1-8 0ZM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 12v4M8 20h8M9 16h6v4H9Z',
    logic: 'M6 20 9 8l3 12M12 20l3-12 3 12M4 20h16M7 5h10', guild: 'M5 21V10a7 7 0 0 1 14 0v11M5 21h14M9 21v-6a3 3 0 0 1 6 0v6', dock: 'M12 4v16M8 8h8M5 14a7 7 0 0 0 14 0',
    workshop: 'M4 20h16M6 20V11h12v9M9 11V7h6v4M4 11h16', fruit: 'M12 8c-4 0-7 3-7 7s3 6 7 6 7-2 7-6-3-7-7-7ZM12 8c0-2 1-4 3-5M12 8c-1-2-3-3-5-3', star: 'M12 3.5 14.6 9l6 .6-4.5 4 1.3 5.9L12 16.6 6.6 19.5 7.9 13.6 3.4 9.6l6-.6Z',
    bell: 'M6 16V11a6 6 0 0 1 12 0v5l2 2H4ZM10 20a2 2 0 0 0 4 0', back: 'M10 6 4 12l6 6M4 12h16', close: 'M6 6l12 12M18 6 6 18', lock: 'M7 11V8a5 5 0 0 1 10 0v3M5 11h14v10H5ZM12 15v2',
    check: 'M5 12.5 10 17l9-10', scroll: 'M7 4h10a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H7M7 4a2 2 0 0 0-2 2v1h4V6a2 2 0 0 0-2-2ZM10 9h6M10 13h6M10 17h3', compass: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM15.5 8.5l-2 5-5 2 2-5Z',
    book: 'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2ZM4 19V5M8 7h7', hive: 'M12 3l7 4v8l-7 4-7-4V7ZM12 3v8l7 4M12 11l-7 4', hw: 'M5 4h14v16H5ZM8 8h8M8 12h8M8 16h5', blocks: 'M4 6h7v5H4ZM13 6h7v5h-7ZM4 13h7v5H4ZM15 13l3 3-3 3',
    gem: 'M6 9l6-6 6 6-6 12ZM6 9h12M12 3l-2 6 2 12 2-12Z', info: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 11v6M12 7.5v.5', warn: 'M12 4 2.5 20h19ZM12 10v4M12 17v.5', egg: 'M12 3c-4 0-7 6-7 10a7 7 0 0 0 14 0c0-4-3-10-7-10Z',
    swap: 'M7 7h11l-3-3M17 17H6l3 3', skip: 'M5 5l8 7-8 7ZM15 5v14', map: 'M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2ZM9 4v14M15 6v14', cards: 'M7 4h9a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Z',
    puzzle: 'M8 4h4v2a2 2 0 0 0 4 0V4h4v8h-2a2 2 0 0 0 0 4h2v4H8v-4H6a2 2 0 0 1 0-4h2Z', dungeon: 'M4 21V9l8-5 8 5v12M9 21v-6h6v6M4 9h16'
  };
  const ic = (k, cls = 'gw-icon') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[k] || P.info}"/></svg>`;
  const esc = escapeHtml;

  /* 建築(場景)清單:島上的設施 id → 場景;dock 的順序就是快速導航的順序 */
  const SCENES = [
    { id: 'island', short: '島嶼', fac: null, name: '島嶼', icon: 'compass' },
    { id: 'quiz', short: '學習塔', fac: 'tower', name: '學習塔', icon: 'tower', orig: '測驗' },
    { id: 'blocks', short: '積木', fac: 'tower', name: '積木工坊', icon: 'blocks', orig: '積木冒險' },
    { id: 'logic', short: '冒險圖', fac: 'logic', name: '冒險地圖', icon: 'map', orig: '邏輯挑戰' },
    { id: 'war', short: '蜂巢', fac: 'hive', name: '蜂巢', icon: 'hive', orig: '蜂巢戰紀' },
    { id: 'homework', short: '作業', fac: 'homework', name: '交作品佈告欄', icon: 'hw', orig: '作業' },
    { id: 'achieve', short: '展示館', fac: 'gallery', name: '榮耀展示館', icon: 'gallery', orig: '成就' },
    { id: 'fruit', short: '果實店', fac: 'market', name: '魔法果實店', icon: 'fruit', orig: '技能果實' },
    { id: 'room', short: '工坊', fac: 'market', name: '家具工坊', icon: 'workshop', orig: '家具裝飾' },
    { id: 'prize', short: '獎品', fac: 'market', name: '獎品櫃台', icon: 'gem', orig: '獎品' },
    { id: 'rank', short: '廣場', fac: 'rank', name: '榮耀廣場', icon: 'rank', orig: '排行榜' },
    { id: 'arcade', short: '公會', fac: 'cards', name: '冒險者公會', icon: 'guild', orig: '遊戲大廳' },
    { id: 'help', short: '公告', fac: 'dock', name: '公告欄與手冊', icon: 'dock', orig: '說明與版本更新' },
    { id: 'more', short: '更多', fac: null, name: '更多', icon: 'hw', orig: '作業、積木冒險、蜂巢戰紀、獎品' }
  ];

  /* ---------- HUD:頭像(外圈是成長進度)、名字、階段、經驗條;右上積分、星星、通知 ---------- */
  function hud() {
    const m = Mock.me, st = Mock.stage(), nx = STAGE_THRESHOLDS[st + 1], pr = nx ? (m.totalPoints - STAGE_THRESHOLDS[st]) / (nx - STAGE_THRESHOLDS[st]) : 1;
    const C = 2 * Math.PI * 26, unread = Mock.notes.filter(n => !n.read).length;
    return `<div class="gw-hud" role="group" aria-label="我的守護獸">
        <div class="gw-ava"><svg viewBox="0 0 58 58" aria-hidden="true"><circle cx="29" cy="29" r="26" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="5"/>
          <circle cx="29" cy="29" r="26" fill="none" stroke="#ffd66b" stroke-width="5" stroke-linecap="round" stroke-dasharray="${(C * pr).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 29 29)"/></svg>
          <img src="${petImg(m.pet, st)}" alt=""><b>${STAGE_NAMES[st]}</b></div>
        <div class="gw-who"><strong>${esc(m.name)} · ${esc(m.petName)}</strong>
          <small>累積 ${m.totalPoints} 分${nx ? ` · 再 ${nx - m.totalPoints} 分變${STAGE_NAMES[st + 1]}` : ' · 已是最高階'}</small>
          <div class="gw-bar" aria-label="成長進度 ${Math.round(pr * 100)}%"><i style="width:${(pr * 100).toFixed(0)}%"></i></div></div>
      </div>
      <div class="gw-money">
        <span class="gw-pill" title="可用積分(兌換會扣)"><span class="gw-coin">分</span><span data-pts>${m.currentPoints}</span></span>
        <span class="gw-pill" title="星星"><svg class="gw-star" viewBox="0 0 24 24"><path fill="currentColor" d="${P.star}"/></svg><span data-stars>${m.stars}</span></span>
        <button class="gw-icon-btn gw-bell" type="button" data-ui="notes" aria-label="通知,${unread} 則未讀">${ic('bell')}${unread ? `<i>${unread}</i>` : ''}</button>
      </div>`;
  }
  function dock(cur) {
    return `<nav class="gw-dock" aria-label="快速前往">${SCENES.filter(s => s.id !== 'more').map(s => `<button type="button" data-go="${s.id}" class="${s.id === cur ? 'is-on' : ''} ${s.id === 'island' ? 'is-home' : ''}" aria-label="${s.name}" ${s.id === cur ? 'aria-current="page"' : ''}>${ic(s.icon)}<span>${s.short}</span></button>`).join('')}</nav>`;
  }
  function refreshMoney() { document.querySelectorAll('[data-pts]').forEach(e => e.textContent = Mock.me.currentPoints); document.querySelectorAll('[data-stars]').forEach(e => e.textContent = Mock.me.stars); }

  function notes() {
    close('.gw-notes');
    const el = document.createElement('div'); el.className = 'gw-panel gw-notes'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', '通知');
    el.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center"><b class="gw-h" style="margin:0;font-size:20px">通知</b><button class="gw-btn is-ghost is-sm" data-x>${ic('close')}關閉</button></div>
      <ul>${Mock.notes.map(n => `<li>${ic(n.icon === 'star' ? 'star' : n.icon)}<div><b style="font-weight:700">${esc(n.t)}</b><br><small style="color:var(--ink-3)">${esc(n.when)}</small></div></li>`).join('')}</ul>`;
    el.querySelector('[data-x]').onclick = () => el.remove();
    document.body.appendChild(el); Mock.notes.forEach(n => n.read = true);
    const b = document.querySelector('.gw-bell i'); if (b) b.remove();
  }
  function close(sel) { document.querySelectorAll(sel).forEach(e => e.remove()); }

  /* 確認視窗:木頭告示牌,兩顆按鈕;回傳 Promise<boolean> */
  function confirm({ title, body, ok = '確定', cancel = '先不要', tone = '' }) {
    return new Promise(res => {
      const s = document.createElement('div'); s.className = 'gw-scrim';
      s.innerHTML = `<div class="gw-panel gw-dialog" role="alertdialog" aria-modal="true" aria-labelledby="dlg-t"><h3 class="gw-h" id="dlg-t">${title}</h3><div>${body}</div>
        <div class="gw-row"><button class="gw-btn is-ghost" data-r="0">${cancel}</button>${ok ? `<button class="gw-btn ${tone}" data-r="1">${ok}</button>` : ''}</div></div>`;
      const done = v => { s.remove(); document.removeEventListener('keydown', key); res(v); };
      const key = e => { if (e.key === 'Escape') done(false); };
      s.addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (b) done(b.dataset.r === '1'); else if (e.target === s) done(false); });
      document.addEventListener('keydown', key);
      document.body.appendChild(s); (s.querySelector('[data-r="1"]') || s.querySelector('[data-r]')).focus();
    });
  }
  function toast(text, bad) {
    close('.gw-toast'); const t = document.createElement('div'); t.className = 'gw-toast' + (bad ? ' is-bad' : ''); t.setAttribute('role', 'status'); t.textContent = text;
    document.body.appendChild(t); setTimeout(() => t.remove(), 2600);
  }
  /* 頁面狀態:載入、空白、錯誤、鎖定(維護中) */
  const STATE = {
    loading: ['compass', '準備中', '打開門、點燈中……'],
    empty: ['egg', '目前沒有事情', ''],
    error: ['warn', '連不上', '島上的路被霧擋住了。等一下再試,或告訴老師。'],
    locked: ['lock', '維護中', '老師暫時關起來了,打開以後就能進來。']
  };
  function state(kind, title, text, act) {
    const [k, t, x] = STATE[kind];
    return `<div class="gw-state" role="${kind === 'error' ? 'alert' : 'status'}"><svg class="big ${kind === 'loading' ? 'gw-spin' : ''}" viewBox="0 0 24 24" fill="none" stroke="${kind === 'error' ? '#b8443a' : kind === 'locked' ? '#6d6a72' : '#6b4128'}" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="${P[k]}"/></svg>
      <h3>${title || t}</h3><p>${text || x}</p>${act || ''}</div>`;
  }

  /* 場景轉場:光圈從點的位置收起來 → 換場景 → 光圈打開。可以跳過 */
  let irisBusy = false, irisCur = null;
  function iris(x, y, mid, fast) {
    /* 轉場還沒換完又按了別的地方:只換到最後按的那一個 */
    if (irisBusy) { if (irisCur && !irisCur.done) irisCur.mid = mid; else mid(); return; }
    irisBusy = true; const cur = irisCur = { mid, done: false };
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { cur.done = true; mid(); irisBusy = false; return; }
    const el = document.createElement('div'); el.className = 'gw-iris'; el.style.setProperty('--x', x + 'px'); el.style.setProperty('--y', y + 'px'); document.body.appendChild(el);
    const R = Math.hypot(innerWidth, innerHeight), T = fast ? 240 : 520;
    let midDone = false, opening = false, skip = null;
    const doMid = () => { if (!midDone) { midDone = true; cur.done = true; cur.mid(); } };
    const openUp = () => {
      if (opening) return; opening = true; doMid(); if (skip) skip.remove();
      const t1 = performance.now(), up = now => { const k = Math.min(1, (now - t1) / T); el.style.setProperty('--r', (R * k * k) + 'px'); if (k < 1) requestAnimationFrame(up); else { el.remove(); irisBusy = false; } };
      requestAnimationFrame(up);
    };
    if (!fast) { skip = document.createElement('button'); skip.type = 'button'; skip.className = 'gw-btn is-ghost is-sm gw-skip'; skip.innerHTML = ic('skip') + '跳過'; skip.onclick = openUp; document.body.appendChild(skip); }
    const t0 = performance.now(), down = now => { if (opening) return; const k = Math.min(1, (now - t0) / T); el.style.setProperty('--r', (R * (1 - k) * (1 - k)) + 'px'); if (k < 1) requestAnimationFrame(down); else { doMid(); setTimeout(openUp, 140); } };
    requestAnimationFrame(down);
  }
  return { ic, esc, P, SCENES, hud, dock, refreshMoney, notes, confirm, toast, state, iris, close };
})();
