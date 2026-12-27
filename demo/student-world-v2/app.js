/* ============================================
   學生端遊戲世界 DEMO · 主程式
   ────────────────────────────────────────────
   #hub     目錄(選方案 A、方案 B、看報告)
   #plan-a  方案 A:島(正式的 3D 島程式)+ 3D 建築內部
   #plan-b  方案 B:島(同一座)+ 2.5D 場景與遊戲化面板
   #report  分析報告、對照表、效能、實裝計畫

   流程:點島上的建築 → 守護獸走過去、鏡頭飛到門口特寫 → 說明卡(名字、進去) →
         光圈轉場(可跳過)→ 建築裡面;下方快速導航隨時換地方;回島上時鏡頭回到原本的位置。
   全部用模擬資料(mock.js),不連資料庫、不呼叫任何 API。
============================================ */
const Demo = (() => {
  const TAB2SCENE = { quiz: 'quiz', blocks: 'blocks', war: 'war', homework: 'homework', logic: 'logic', achieve: 'achieve', store: 'room', rank: 'rank', help: 'help', arcade: 'arcade' };
  const S = { plan: 'A', scene: 'hub', stage: null, sceneEl: null, demoState: {}, entering: false, perfOn: false, perfLog: [], pointer: [innerWidth / 2, innerHeight / 2] };
  const $ = (s, r = document) => r.querySelector(s);
  const app = () => $('#app');
  let worldReady = false;

  /* ---------- 目錄 ---------- */
  const PIC = {
    A: `<svg viewBox="0 0 320 150"><defs><linearGradient id="pa" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b2f4a"/><stop offset="1" stop-color="#1f1a2b"/></linearGradient></defs><rect width="320" height="150" fill="url(#pa)"/><path d="M0 150 L60 100 H260 L320 150Z" fill="#6b4a30"/><path d="M60 100 V20 H260 V100" fill="none" stroke="#8b7a96" stroke-width="4"/><circle cx="160" cy="70" r="40" fill="#ffe7a8" opacity=".25"/><rect x="140" y="80" width="40" height="22" fill="#8a6038"/><ellipse cx="160" cy="70" rx="34" ry="8" fill="none" stroke="#ffe08a" stroke-width="2"/>${[90, 125, 195, 230].map((x, i) => `<g transform="translate(${x} ${44 + (i % 2) * 8})"><rect x="-8" y="0" width="16" height="22" fill="#fbecc6"/><rect x="-10" y="-3" width="20" height="5" rx="2" fill="#c99a5a"/></g>`).join('')}</svg>`,
    B: `<svg viewBox="0 0 320 150"><rect width="320" height="150" fill="#5ab8d0"/><rect x="10" y="10" width="300" height="130" rx="10" fill="#f6e7c4" stroke="#8a6038" stroke-width="4"/>${['#bfe3a0', '#7fbf6a', '#9fc3b8', '#e8d9a0', '#c8d4e0'].map((c, i) => `<rect x="${16 + i * 58}" y="16" width="58" height="118" fill="${c}"/>`).join('')}<path d="M40 120 L70 40 L130 110 L190 40 L250 110 L290 40" fill="none" stroke="#8a6038" stroke-width="4" stroke-dasharray="2 8" stroke-linecap="round"/>${[[40, 120], [70, 40], [130, 110], [190, 40], [250, 110], [290, 40]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="10" fill="${i < 3 ? '#f2c14e' : '#fffaf0'}" stroke="#6b4128" stroke-width="3"/>`).join('')}</svg>`,
    R: `<svg viewBox="0 0 320 150"><rect width="320" height="150" fill="#fbf3e2"/>${[0, 1, 2, 3, 4, 5].map(k => `<rect x="24" y="${20 + k * 20}" width="${180 - (k % 3) * 30}" height="8" rx="4" fill="#cdb894"/>`).join('')}<rect x="220" y="20" width="76" height="110" rx="8" fill="#e9f3ef" stroke="#1b8d8a" stroke-width="3"/>${[0, 1, 2, 3].map(k => `<rect x="232" y="${34 + k * 22}" width="52" height="10" rx="3" fill="${k % 2 ? '#1b8d8a' : '#f2c14e'}"/>`).join('')}</svg>`
  };
  function hub() {
    leaveWorld(); S.scene = 'hub';
    app().innerHTML = `<main class="hub"><div class="hub-in">
      <div><span class="gw-ribbon is-sea">DEMO · 只能看,沒有上線</span>
        <h1 style="margin-top:14px">學生端遊戲世界</h1>
        <p style="margin-top:10px">學生打開就是自己的島。點建築,守護獸走過去、鏡頭飛到門口,按「進去」就到建築裡面用原本的功能。下面的快速導航隨時可以換地方。兩個方案用同一座島、同一套功能,只差在建築裡面怎麼畫。</p></div>
      <div class="hub-cards">
        <button class="gw-panel hub-card is-mix" data-go="mixed"><div class="pic">${PIC.B}</div><h3 class="gw-h" style="margin:0">混合版 · 照你選的(12/27)</h3>
          <ul><li>2.5D:測驗、積木冒險、蜂巢戰紀、邏輯挑戰、作業</li><li>3D:成就、技能果實、家具裝飾、獎品、排行榜、遊戲大廳、說明</li><li>名稱全部用正式版原本的功能名稱</li></ul><span class="gw-btn is-gold">進入混合版</span></button>
        <button class="gw-panel hub-card" data-go="plan-a"><div class="pic">${PIC.A}</div><h3 class="gw-h" style="margin:0">方案 A · 3D 建築內部</h3>
          <ul><li>每棟建築裡都是 3D 房間,卷軸、徽章、果實、傳送門都是場景裡的東西</li><li>沉浸感最高,需要比較好的顯示晶片</li></ul><span class="gw-btn">進入方案 A</span></button>
        <button class="gw-panel hub-card" data-go="plan-b"><div class="pic">${PIC.B}</div><h3 class="gw-h" style="margin:0">方案 B · 2.5D 場景</h3>
          <ul><li>建築裡是分層插畫加上遊戲化面板,滑動時有一點立體感</li><li>效能優先,學校的舊電腦、平板也順</li></ul><span class="gw-btn">進入方案 B</span></button>
        <button class="gw-panel hub-card" data-go="report"><div class="pic">${PIC.R}</div><h3 class="gw-h" style="margin:0">分析報告與實裝計畫</h3>
          <ul><li>島上空間檢查:修正前後、每一類問題</li><li>功能與場景對應表、效能、風險、會動到的檔案</li></ul><span class="gw-btn is-wood">看報告</span></button>
      </div>
      <small class="note">全部是模擬資料:名字是編的,兌換、作答、排行榜都只在這一頁的記憶體裡,重新整理就回到原樣。不連正式資料庫、不會改到任何學生的積分。</small>
    </div></main>`;
    app().querySelectorAll('[data-go]').forEach(b => b.onclick = () => { location.hash = b.dataset.go; });
  }
  function report() {
    leaveWorld(); S.scene = 'report';
    app().innerHTML = `<main class="hub" style="place-items:start center"><article class="gw-panel rp">${window.REPORT_HTML || '<p>報告還沒放進來。</p>'}
      <p style="margin-top:24px"><button class="gw-btn" data-go="hub">${UI.ic('back')}回目錄</button></p></article></main>`;
    app().querySelector('[data-go]').onclick = () => { location.hash = 'hub'; };
    app().querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', e => { const t = document.getElementById(a.getAttribute('href').slice(1)); if (t) { e.preventDefault(); t.scrollIntoView({ behavior: 'smooth' }); } }));
    scrollTo(0, 0);
  }

  /* ---------- 世界(島 + 建築) ---------- */
  function world(plan) {
    S.plan = plan;
    if (!worldReady) {
      app().innerHTML = `<div id="studentView"></div><div id="gwChrome"></div>`;
      worldReady = true;
      StudentIsland.hooks.sheet = id => { if (S.scene === 'island') StudentIsland.flyTo(id); };
      StudentIsland.hooks.unsheet = () => setTimeout(() => { if (!S.entering && S.scene === 'island') StudentIsland.flyBack(); }, 0);
      S.scene = '';
    }
    if (S.scene && S.scene !== 'island' && S.scene !== 'hub' && S.scene !== 'report') { swapStage(); return chrome(); }
    toIsland(true);
  }
  function leaveWorld() {
    if (!worldReady) return;
    closeScene(); app().innerHTML = ''; worldReady = false;
    UI.close('.gw-notes,.gw-scrim,.gw-toast,.gw-iris,.gw-skip,.perf');
  }
  function chrome() {
    const c = $('#gwChrome'); if (!c) return;
    c.innerHTML = UI.hud() + UI.dock(S.scene) + `<div class="plan-flag" role="group" aria-label="方案"><button data-plan="M" class="${S.plan === 'M' ? 'is-on' : ''}" aria-pressed="${S.plan === 'M'}">混合版</button> <button data-plan="A" class="${S.plan === 'A' ? 'is-on' : ''}" aria-pressed="${S.plan === 'A'}">方案 A · 3D</button> <button data-plan="B" class="${S.plan === 'B' ? 'is-on' : ''}" aria-pressed="${S.plan === 'B'}">方案 B · 2.5D</button> <button data-hub>目錄</button> <button data-perf aria-pressed="${S.perfOn}">效能</button></div>`;
    c.querySelector('[data-ui="notes"]').onclick = () => UI.notes();
    c.querySelectorAll('[data-go]').forEach(b => b.onclick = e => go(b.dataset.go, e));
    c.querySelectorAll('[data-plan]').forEach(b => b.onclick = () => { location.hash = { A: 'plan-a', B: 'plan-b', M: 'mixed' }[b.dataset.plan]; });
    c.querySelector('[data-hub]').onclick = () => { location.hash = 'hub'; };
    c.querySelector('[data-perf]').onclick = () => { S.perfOn = !S.perfOn; perf(); chrome(); };
  }
  function toIsland(first) {
    const back = !first && S.scene !== 'island';
    closeScene(); S.scene = 'island'; S.entering = false;
    StudentIsland.page(StudentApp, {});
    if (back) requestAnimationFrame(() => StudentIsland.flyBack());
    chrome(); mark('island');
  }
  /* 島上的「進去」或快速導航:播轉場,再開建築 */
  function enter(tab, opt = {}) {
    if (tab === 'pet') { UI.confirm({ title: '回到守護獸的房間', body: '<p>正式版按「回房間」會回到原本的 3D 房間(擺設、改名都和現在一樣)。DEMO 沒有放房間。</p>', ok: '', cancel: '知道了' }); return; }
    const id = TAB2SCENE[tab] || 'more';
    S.entering = true; S.pendingGame = opt.game || null;
    UI.iris(S.pointer[0], S.pointer[1], () => openScene(id), false);
  }
  function go(id, e) {
    if (id === S.scene) return;
    if (e) S.pointer = [e.clientX || innerWidth / 2, e.clientY || innerHeight / 2];
    S.entering = id !== 'island';
    UI.iris(S.pointer[0], S.pointer[1], () => id === 'island' ? toIsland() : openScene(id), true);
  }
  function openScene(id) {
    const host = $('#studentView'); if (!host) return;
    const t0 = performance.now();
    host.innerHTML = '';   // 把島拿下來,島的動畫會自己停(StudentIsland 看 root 有沒有在畫面上)
    closeScene();
    S.scene = id; S.entering = false;
    const el = document.createElement('div'); el.className = 'gw-scene'; el.dataset.scene = id; el.dataset.plan = S.plan;
    const layer = document.createElement('div'); layer.className = 'gw-layer';
    host.appendChild(el); S.sceneEl = el;
    const look = lookOf(id); el.dataset.look = look;
    S.stage = look === 'A' ? StageA : StageB; S.stage.mount(el); el.appendChild(layer);
    S.ctx = { layer, stage: S.stage, plan: look, demoState: S.demoState };
    Screens.mount(id, S.ctx);
    if (id === 'arcade' && S.pendingGame) { const g = S.pendingGame; S.pendingGame = null; setTimeout(() => Screens.ALL.arcade.pick(g), 60); }
    chrome();
    requestAnimationFrame(() => requestAnimationFrame(() => mark(id, performance.now() - t0)));
  }
  /* 混合版:你選的這五頁用 2.5D,其他用 3D */
  const MIX_B = new Set(['quiz', 'blocks', 'war', 'logic', 'homework']);
  const lookOf = id => S.plan === 'M' ? (MIX_B.has(id) ? 'B' : 'A') : S.plan;
  function closeScene() {
    UI.close('.gw-sheet,.gw-scrim,.qz');
    if (S.stage) { S.stage.dispose(); S.stage = null; }
    if (S.sceneEl) { S.sceneEl.remove(); S.sceneEl = null; }
  }
  function swapStage() { const id = S.scene; const host = $('#studentView'); closeScene(); S.scene = ''; host.innerHTML = ''; openScene(id); }
  /* 同一個場景重畫(切分類、換空白/有資料、買完東西) */
  function reopen() {
    if (!S.ctx || !S.stage) return;
    UI.close('.gw-sheet'); S.ctx.layer.innerHTML = '';
    Screens.mount(S.scene, S.ctx);
  }

  /* ---------- 效能 ---------- */
  let fpsN = 0, fpsT = 0, fps = 0, fpsRaf = 0;
  function mark(id, ms) { S.perfLog.push({ plan: S.plan, look: S.sceneEl ? S.sceneEl.dataset.look : '', scene: id, openMs: ms == null ? null : Math.round(ms), t: Math.round(performance.now()) }); perf(); }
  function perf() {
    let el = $('.perf');
    if (!S.perfOn) { if (el) el.remove(); cancelAnimationFrame(fpsRaf); fpsRaf = 0; return; }
    if (!el) { el = document.createElement('div'); el.className = 'perf'; el.setAttribute('aria-live', 'off'); document.body.appendChild(el); }
    if (!fpsRaf) { fpsT = performance.now(); fpsN = 0; const tk = now => { fpsN++; if (now - fpsT > 1000) { fps = Math.round(fpsN * 1000 / (now - fpsT)); fpsN = 0; fpsT = now; show(); } fpsRaf = requestAnimationFrame(tk); }; fpsRaf = requestAnimationFrame(tk); }
    const show = () => { const last = S.perfLog[S.perfLog.length - 1] || {}, inf = S.stage ? S.stage.info() : (StudentIsland._info ? Object.assign({ webgl: true }, StudentIsland._info()) : {});
      el.textContent = `${S.plan === 'M' ? '混合版' : '方案 ' + S.plan}${S.sceneEl ? '(' + S.sceneEl.dataset.look + ')' : ''} · ${S.scene} · ${fps} fps${last.openMs != null ? ` · 開場景 ${last.openMs} ms` : ''}${inf.calls != null ? ` · draw ${inf.calls}` : ''}${inf.webgl === false ? ' · 沒有用 WebGL' : ''} · 頁面載入 ${Math.round(performance.timing ? performance.timing.loadEventEnd - performance.timing.navigationStart : 0)} ms`; };
    show();
  }

  /* 島上的牌子也用正式版原本的功能名稱(12/27 使用者要求:學生才看得懂)。
     只在 DEMO 裡改;正式的 js/student/12-island.js 不動,等「同意正式實裝」再改。 */
  const FEATURE_NAMES = {
    home: ['守護獸', '回到守護獸的房間'], market: ['兌換', '家具裝飾、技能果實、獎品'], rank: ['排行榜', '個人榜、小組榜、星星榜'],
    dock: ['說明', '使用說明與版本更新'], cards: ['守護獸卡牌收藏', '遊戲大廳'], gallery: ['成就', '學園徽章與遊戲大廳成就'],
    puzzle: ['拼圖指揮隊', '遊戲大廳'], homework: ['作業', '老師開放繳交的作業'], logic: ['邏輯挑戰', '學習挑戰'],
    tower: ['測驗、積木冒險', '學習挑戰'], hive: ['蜂巢戰紀', '學習挑戰'], cave: ['守護神獸 · 秘儀地城', '遊戲大廳']
  };
  if (typeof StudentIsland !== 'undefined' && StudentIsland.FAC) StudentIsland.FAC.forEach(f => { const n = FEATURE_NAMES[f.id]; if (n) { f.name = n[0]; f.orig = n[1]; } });

  function route() {
    const h = location.hash.slice(1) || 'hub';
    if (h === 'mixed') world('M'); else if (h === 'plan-a') world('A'); else if (h === 'plan-b') world('B'); else if (h === 'report') report(); else hub();
  }
  addEventListener('hashchange', route);
  addEventListener('pointerdown', e => { S.pointer = [e.clientX, e.clientY]; }, true);
  addEventListener('keydown', e => {
    if (e.key !== 'Escape' || !worldReady || S.scene === 'island') return;
    const scrim = $('.gw-scrim'); if (scrim) { if (!scrim.querySelector('[role=alertdialog]')) { scrim.remove(); if (S.scene !== 'island') reopen(); } return; }   // 確認視窗自己處理 Esc,其他視窗直接關
    if ($('.qz')) return;   // 作答畫面不能用 Esc 跳出(避免誤按)
    if ($('.gw-sheet')) { UI.close('.gw-sheet'); S.stage && S.stage.select && S.stage.select(null); } else go('island');
  });
  document.addEventListener('DOMContentLoaded', route);
  return { enter, go, reopen, get state() { return S; }, perfLog: S.perfLog, toIsland };
})();
