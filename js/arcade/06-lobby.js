/* ============================================
   遊戲大廳 —— 學生端的一頁 + 進出遊戲
   ────────────────────────────────────────────
   · 老師在「設定 → 功能開關」打開這個班的遊戲大廳,並替**每一個遊戲**
     各訂一個價錢(state.arcade.prices,跟著公開名冊傳到學生端)。
     沒打開的班,學生端選單上仍有這一格,點進去是「正在維護中」;
     單一遊戲也可以在「設定 → 功能開關」關掉(state.arcade.off)。
   · 遊戲大廳本身不用買:學生一點進來就是選遊戲的畫面。每個遊戲分開
     用可用積分兌換(兌換品 id = arcade_game_{遊戲 id}),和家具一樣
     自動扣點、自動發放,不必等老師(isSystemShopItem)。價錢 0 = 免費。
   · 以前的「遊戲大廳通行證」(arcade_pass)已經停賣;買過的學生
     照樣算擁有秘儀地城,不會白花。
   · 遊戲結果**不會**回頭影響積分、守護獸經驗、兌換 —— 局外的
     星塵、天賦、成就只存在 arcade/{uid}(見 js/arcade/02-meta.js)。
============================================ */

const ARCADE_PASS_ID = 'arcade_pass';          // 舊的通行證:停賣,買過的人等於擁有秘儀地城
const ARCADE_GAME_PREFIX = 'arcade_game_';

const ArcadeShop = {
  itemId(gameId) { return ARCADE_GAME_PREFIX + gameId; },
  gameOf(itemId) {
    if (itemId === ARCADE_PASS_ID) return 'dungeon';
    return typeof itemId === 'string' && itemId.startsWith(ARCADE_GAME_PREFIX)
      ? itemId.slice(ARCADE_GAME_PREFIX.length) : null;
  },
  isPass(id) { return !!this.gameOf(id); },

  /* 一個遊戲的價錢:有單獨訂就用單獨的,沒有就用舊的統一價 */
  price(cfg, gameId) {
    const p = cfg && cfg.prices && cfg.prices[gameId];
    return Math.max(0, Number(p != null ? p : (cfg ? cfg.price : 0)) || 0);
  },

  /* 有沒有這個遊戲(背包裡有,或舊通行證算秘儀地城) */
  owns(student, gameId) {
    const inv = (student && student.inventory) || [];
    return inv.includes(this.itemId(gameId)) || (gameId === 'dungeon' && inv.includes(ARCADE_PASS_ID));
  },

  /* 老師端:照設定把每個遊戲放上架 / 拿下來。
     每個遊戲就是一件一般的兌換品(只是 id 固定),所以申請、扣點、
     寫回整條流程都沿用現成的,安全規則不用動。 */
  syncShelf(cfg) {
    const list = state.shopItems || (state.shopItems = []);
    const old = list.find(i => i.id === ARCADE_PASS_ID);
    if (old) old.active = false;                 // 通行證停賣
    ARC_GAMES.filter(g => g.ready).forEach(g => {
      const id = this.itemId(g.id);
      let it = list.find(i => i.id === id);
      if (!it) {
        if (!cfg.enabled) return;
        it = { id, stock: null, createdAt: Date.now() };
        list.push(it);
      }
      Object.assign(it, {
        name: g.name, icon: g.icon || '🎮', price: this.price(cfg, g.id),
        description: g.shelfNote || `開啟遊戲大廳的「${g.name}」。開了之後隨時都可以玩;遊戲結果不會影響積分。`,
        /* 預設關著的遊戲(卡牌收藏)要老師在功能開關打開才上架 */
        active: !!cfg.enabled && !(ARCADE_DEFAULT_OFF.includes(g.id) && !(cfg.off && cfg.off[g.id] === false))
      });
    });
  }
};

/* ---------- 老師端:設定頁的那一張卡 ---------- */
function renderArcadeSettings() {
  const box = document.getElementById('arcadeBoard');
  if (!box) return;
  const c = Object.assign({}, ARCADE_DEFAULTS, state.arcade || {});
  const games = ARC_GAMES.filter(g => g.ready);
  const owners = g => (state.students || []).filter(s => ArcadeShop.owns(s, g.id)).length;
  /* 舊的班(只有通行證)第一次打開設定時,把每個遊戲補上架 */
  if (c.enabled && games.some(g => !(state.shopItems || []).some(i => i.id === ArcadeShop.itemId(g.id)))) {
    ArcadeShop.syncShelf(c);
    save();
  }
  /* 開關(整個大廳、每一個遊戲)都在上面的「功能開關」裡,這裡只訂價錢 */
  box.innerHTML = `
    <div class="rules-editor">
      ${games.map(g => `
        <div class="tg-live-row">
          <label for="arcPrice-${g.id}" style="flex:1 1 auto; min-width:0;">${g.icon || '🎮'} ${escapeHtml(g.name)}</label>
          <input type="number" id="arcPrice-${g.id}" data-game="${g.id}" class="rule-editor-input arc-price-input" style="width:90px;"
                 value="${ArcadeShop.price(c, g.id)}" min="0" max="9999" onchange="applyArcadeSettings()" />
          <label for="arcPrice-${g.id}">點(0 = 免費)${c.enabled ? ` · ${owners(g)} 位已開啟` : ''}</label>
        </div>${g.settingsHtml ? g.settingsHtml(c) : ''}`).join('')}
    </div>
    <div class="quiz-mode-hint">
      學生<strong>每個遊戲分開</strong>用可用積分兌換一次就永久開啟(自動扣點,不用按確認)。
      ${c.enabled ? '' : '<strong>遊戲大廳目前關著,學生端會顯示「正在維護中」;要開放請打開上面的「遊戲大廳」。</strong>'}
      怎麼玩、老師怎麼試玩,寫在「使用說明 → 遊戲大廳」。
    </div>`;
}

function applyArcadeSettings() {
  const enabled = !!(state.arcade && state.arcade.enabled);   // 開關在「功能開關」,這裡只改價錢
  const prices = { ...((state.arcade || {}).prices || {}) };
  document.querySelectorAll('#arcadeBoard .arc-price-input').forEach(el => {
    prices[el.dataset.game] = Math.max(0, Math.min(9999, parseInt(el.value, 10) || 0));
  });
  state.arcade = { ...ARCADE_DEFAULTS, ...(state.arcade || {}), enabled, prices };
  ARC_GAMES.forEach(g => { if (g.ready && g.applySettings) g.applySettings(state.arcade); });
  ArcadeShop.syncShelf(state.arcade);
  save();
  renderArcadeSettings();
  if (typeof renderFeatureToggles === 'function') renderFeatureToggles();
  toast('遊戲的開啟價已更新');
}

/* ---------- 學生端 ---------- */
Object.assign(StudentApp, {
  arcadeOn() { return !!(this.arcadeCfg && this.arcadeCfg.enabled); },

  /* 某一個遊戲開了沒:價錢 0、背包裡有、或申請已經送出(還在路上也算) */
  gameOwned(gameId) {
    if (!this.arcadeOn()) return false;
    if (!(ArcadeShop.price(this.arcadeCfg, gameId) > 0)) return true;
    if (this.preview && this.arcadeTry) return true;
    if (ArcadeShop.owns(this.student, gameId)) return true;
    return this.pendingBuys().some(p => ArcadeShop.gameOf(p.itemId) === gameId);
  },

  renderArcadeTab() {
    const s = this.student;
    if (!s) return this.pageEmpty('🎮', '資料還在讀', '等一下就好。');
    if (!ArcLobby.ready()) {
      ArcLobby.load().then(() => { if (this.tab === 'arcade') this.render(); });
      return this.pageEmpty('🎮', '正在打開遊戲大廳', '讀取你的冒險紀錄……');
    }
    return ArcHub.html();     // 遊戲大廳:選一個遊戲(進了有 page 的遊戲就是全螢幕的 renderArcadePage)
  },

  /* 進了某一個遊戲(arcadeGame)才是全螢幕:遊戲在 ARC_GAMES 那一筆有 page(app, pending) 的走這條路,
     由它自己把整頁畫進 #studentView。左邊那條選單平常收起來,只留左上角一顆小鈕(css/game-shell.css)。
     在選單上點「遊戲大廳」會回到選遊戲的畫面(setTab 把 arcadeGame 清掉)。
     卡牌收藏還是走一般頁面那條路(沒有 page)。 */
  arcadeGame: null,
  arcadeGameDef() { return ARC_GAMES.find(g => g.id === this.arcadeGame && g.ready); },
  arcadeFullPage() {
    if (this.tab !== 'arcade' || !this.arcadeGame) return false;
    const g = this.arcadeGameDef();
    return !!(g && g.page) && !!this.student && this.gameOwned(g.id) && ArcLobby.ready();
  },
  renderArcadePage(pending) { this.arcadeGameDef().page(this, pending); },

  renderDungeonPage(pending) {
    const s = this.student;
    document.getElementById('studentView').innerHTML = `
      <div class="arc-home gs-app ${ArcLobby.railOpen ? 'is-rail' : ''}">
        ${ArcLobby.pageHtml()}
        ${this.sideRailHtml(s, pending)}
        ${this.topRightHtml()}
      </div>`;
    ArcLobby.mountScene();
    /* Esc 關掉操作說明 / 備戰視窗(只掛一次) */
    if (!this._arcEsc) {
      this._arcEsc = e => {
        if (e.key !== 'Escape' || this.tab !== 'arcade' || this.arcadeGame !== 'dungeon' || ArcGame.running) return;
        if (ArcLobby.ctrlHelp) ArcLobby.closeCtrlHelp();
        else if (ArcLobby.prep) ArcLobby.closePrep();
        else if (ArcLobby.codex) ArcLobby.closeCodex();
        else if (ArcLobby.board) ArcLobby.closeBoard();
        else if (ArcLobby.sstats) ArcLobby.closeSchoolStats();
        else if (ArcLobby.railOpen) ArcLobby.toggleRail();
      };
      document.addEventListener('keydown', this._arcEsc);
    }
  }
});

/* ---------- 遊戲大廳:選一個遊戲 ----------
   遊戲大廳是一個「放很多遊戲的地方」,秘儀地城只是其中一個。
   新遊戲加在 ARC_GAMES:id、名字、一句話、封面(cover 回傳 HTML)、
   進度(progress)、怎麼進去(open)、全螢幕畫面(page)。ready:false 的會顯示成「準備中」。 */
const ARC_GAMES = [
  {
    id: 'dungeon', name: '守護神獸 · 秘儀地城', icon: '🗝️', ready: true,
    tags: ['動作', '牌組', '爬塔'],
    blurb: '守護獸變身成守護神獸,用符文、塔羅、卦象等六種流派的牌組,一層一層往地底的塔打下去。',
    cover() {
      const info = ArcLobby.petInfo();
      /* 大廳主視覺(lobby.webp)當封面背景,守護獸站在中間下方;沒圖時退回程式畫的符文圈 */
      const bg = ARC_INTRO_ART ? ART_BASE + 'arcade/intro/lobby.webp' : '';
      return `<div class="arc-cover is-dungeon">
        ${bg ? `<img class="arc-cover-bg" src="${bg}" alt="">` : `<span class="arc-cover-ring" aria-hidden="true">${'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃ'.split('').map((g, i) =>
          `<i style="transform: rotate(${i * 30}deg) translateY(-92px)">${g}</i>`).join('')}</span>`}
        ${info.guardSrc ? `<img src="${escapeHtml(info.guardSrc)}" alt="">` : ''}
      </div>`;
    },
    progress() {
      const m = ArcMeta.data;
      if (!m) return '';
      if (!(m.schools || []).length) return '還沒開始冒險';
      return `目前在第 ${m.tower.floor} 層 · 已通關 ${m.cleared || 0} 層`;
    },
    page(app, pending) { app.renderDungeonPage(pending); },
    open() { StudentApp.arcadeGame = 'dungeon'; StudentApp.render(); }
  }
];

const ArcHub = {
  /* 一個遊戲的價錢與狀態(還沒買的才會用到) */
  lock(g) {
    const app = StudentApp;
    const price = ArcadeShop.price(app.arcadeCfg, g.id);
    const have = Math.max(0, ((app.student || {}).currentPoints || 0) - app.pendingCost('point'));
    return { price, short: price - have };
  },

  /* 一個遊戲現在的狀態:maint 老師關掉了、own 開啟了、locked 還沒開啟(price 價錢、short 還差幾點)。
     大廳這一頁和島上的遊戲大廳(js/student/13g-scene-arcade.js)都讀這一份 */
  state(g) {
    const app = StudentApp;
    if (app.gameOff && app.gameOff(g.id)) return { state: 'maint' };
    if (app.gameOwned(g.id)) return { state: 'own', progress: g.progress() };
    return Object.assign({ state: 'locked' }, this.lock(g));
  },
  games() { return ARC_GAMES.filter(g => g.ready); },

  /* 大廳上面那一段(說明、老師試玩) */
  headHtml() {
    const app = StudentApp;
    const anyLocked = this.games().some(g => !app.gameOwned(g.id) && !(app.gameOff && app.gameOff(g.id)));
    return `
        <header class="arc-hub-head">
          <h2>遊戲大廳</h2>
          <p>選一個遊戲開始玩。每個遊戲用積分分開開啟,開了之後隨時都能玩;遊戲的結果不會影響積分與守護獸(卡牌收藏的抽卡會用到可用積分)。</p>
          ${app.preview && anyLocked ? `<button class="btn btn-ghost" onclick="StudentApp.arcadeTry = true; StudentApp.render()"
              title="只在學生模擬裡出現,學生看不到">老師試玩(預覽限定)</button>` : ''}
        </header>`;
  },

  html() {
    return `
      <section class="arc-hub">
        ${this.headHtml()}
        <div class="arc-hub-grid">
          ${this.games().map(g => this.cardHtml(g)).join('')}
          <article class="arc-game is-soon" aria-label="更多遊戲準備中">
            <div class="arc-game-soon"><span aria-hidden="true">＋</span>
              <strong>更多遊戲準備中</strong><small>老師之後會在這裡放新的遊戲</small></div>
          </article>
        </div>
      </section>`;
  },

  /* 一個遊戲的卡(封面、標籤、介紹、進度、開啟或進入的按鈕) */
  cardHtml(g) {
    /* 老師單獨把這個遊戲關掉了(設定 → 功能開關) */
    const st = this.state(g);
    if (st.state === 'maint') return this.maintCard(g);
    const own = st.state === 'own';
    const lk = own ? null : st;
    const name = escapeHtml(g.name);
    return `
    <article class="arc-game ${own ? '' : 'is-locked'}">
      <button class="arc-game-cover" onclick="ArcHub.open('${g.id}')"
              aria-label="${own ? '進入' : '開啟'}${name}">
        ${g.cover()}
        ${own ? '' : `<span class="arc-game-lock" aria-hidden="true">🔒</span>`}
        <span class="arc-game-title">${name}</span>
      </button>
      <div class="arc-game-body">
        <div class="arc-game-tags">${g.tags.map(t => `<span>${escapeHtml(t)}</span>`).join('')}</div>
        <p>${escapeHtml(g.blurb)}</p>
        <div class="arc-game-foot">
          ${own ? `
            <span class="arc-game-prog">${escapeHtml(st.progress)}</span>
            <button class="btn btn-accent" onclick="ArcHub.open('${g.id}')">進入遊戲</button>` : `
            <span class="arc-game-prog">還沒開啟 · 用積分開啟一次就永久能玩</span>
            <button class="btn btn-accent" ${lk.short > 0 ? 'disabled' : ''}
                    onclick="ArcHub.buy('${g.id}')">
              ${lk.short > 0 ? `還差 ${lk.short} 點` : `用 ${lk.price} 點開啟`}</button>`}
        </div>
      </div>
    </article>`;
  },

  /* 維護中的遊戲:封面照樣看得到,蓋一層「維護中」,按鈕是灰的 */
  maintCard(g) {
    const name = escapeHtml(g.name);
    return `
      <article class="arc-game is-maint">
        <div class="arc-game-cover" aria-label="${name}正在維護中">
          ${g.cover()}
          <span class="arc-game-maint">維護中</span>
          <span class="arc-game-title">${name}</span>
        </div>
        <div class="arc-game-body">
          <div class="arc-game-tags">${g.tags.map(t => `<span>${escapeHtml(t)}</span>`).join('')}</div>
          <p>${escapeHtml(g.blurb)}</p>
          <div class="arc-game-foot">
            <span class="arc-game-prog">遊戲正在維護中,老師打開之後就能玩</span>
            <button class="btn btn-accent" disabled>維護中</button>
          </div>
        </div>
      </article>`;
  },

  open(id) {
    const g = ARC_GAMES.find(x => x.id === id && x.ready);
    if (!g) return;
    if (StudentApp.gameOwned(id)) { g.open(); return; }
    const lk = this.lock(g);
    if (lk.short > 0) { toast(`開啟「${g.name}」要 ${lk.price} 點,還差 ${lk.short} 點`); return; }
    this.buy(id);
  },

  buy(id) {
    const g = ARC_GAMES.find(x => x.id === id && x.ready);
    if (!g || StudentApp.gameOwned(id)) return;
    const lk = this.lock(g);
    if (lk.short > 0) return;
    const itemId = ArcadeShop.itemId(id);
    if (!(StudentApp.shopItems || []).some(i => i.id === itemId && i.active)) {
      toast('這個遊戲還沒上架,請老師到「設定 → 功能開關」看一下遊戲大廳');
      return;
    }
    StudentApp.buy(itemId, 'point');    // 確認框、扣點、送出都走一般兌換
  }
};

/* 秘儀地城的主畫面與進出遊戲 */
const ArcLobby = {
  _loaded: null,

  key() {
    const ci = StudentApp.classInfo || {};
    const uid = (typeof Cloud !== 'undefined' && Cloud.uid) || null;
    return { classId: ci.classId || null, uid: uid || ('stu-' + (ci.studentId || 'guest')) };
  },

  ready() {
    const k = this.key();
    return this._loaded === k.classId + '/' + k.uid && !!ArcMeta.data;
  },

  async load() {
    const k = this.key();
    if (this._loading) return this._loading;
    /* 學生模擬(老師端預覽)沒有學生的帳號,存檔只留在這台電腦 */
    const cloudOk = typeof Cloud !== 'undefined' && Cloud.uid && !StudentApp.preview;
    this._loading = ArcMeta.load(cloudOk ? k.classId : null, k.uid).then(() => {
      this._loaded = k.classId + '/' + k.uid;
      this._loading = null;
    });
    return this._loading;
  },

  petInfo() {
    const s = StudentApp.student || {};
    const stage = s.pet ? PetEngine.getStage(s.totalPoints || 0) : 0;
    return {
      petName: s.petName || '守護獸',
      guardian: stage >= 3,
      nowSrc: s.pet ? PetEngine.getImageSrc(s) : '',
      guardSrc: s.pet ? `${ART_BASE}pets/${s.pet}-guardian.png` : ''
    };
  },

  /* 這位學生的守護獸系列帶來的開局加成 */
  seriesHtml() {
    const pet = (StudentApp.student || {}).pet;
    const sb = ArcMeta.seriesBonus(pet);
    if (!sb) return '';
    const sp = PET_SPECIES.find(p => p.id === pet);
    const se = PET_SERIES.find(s => s.id === sp.series);
    return `<p class="arc-lobby-series"><span class="arc-lobby-series-tag">${escapeHtml(se ? se.name : '')}</span>
      ${escapeHtml(sb.name)}:${escapeHtml(sb.text)}</p>`;
  },

  /* ---------- 主畫面 ----------
     整頁就是那座地城(ArcLobbyScene,自己慢慢轉),畫面上只留三樣東西:
     上面中間的層數與「出發」、左下角的「備戰」、左上角收起來的選單鈕。
     流派、天賦、操作、玩法全部收進「備戰」那一個視窗 —— 地城才是主角。 */
  prep: null,          // 備戰視窗開著的話是哪一頁:school / talent / awaken / control / sound / guide
  railOpen: false,     // 左上角的選單展開了沒

  openPrep(k) {
    if (!this.prep) { this.schoolView = null; this.talSel = null; }   // 每次打開都從「現在用的」看起
    this.codex = null;
    this.board = null;
    this.sstats = null;
    this.prep = k || this.prep || 'school';
    this.redraw();
    if (typeof ArcViewport !== 'undefined' && !this._talVp) {
      this._talLow = innerHeight <= 500;
      this._talVp = ArcViewport.on(() => this.talKeepSel());
    }
  },
  /* 轉向:橫拿捲的是樹、直拿捲的是整個內容區,捲動位置接不起來 —— 轉完把選到的那一格帶回畫面中間 */
  talKeepSel() {
    const low = innerHeight <= 500;
    if (low === this._talLow) return;
    this._talLow = low;
    const el = this.prep === 'talent' && document.querySelector('.arc-home .arc-tal-node.is-sel');
    if (el) el.scrollIntoView({ block: 'center', behavior: 'instant' });
  },
  closePrep() { this.prep = null; this.redraw(); },

  /* 備戰視窗裡點東西(換看哪一派、換分頁、點天賦)**不要整頁重畫**。
     整頁重畫會把 3D 地城的畫布拔掉再插回去,備戰視窗的「浮出來」動畫也會
     從透明重播一次 —— 每點一下畫面就閃一下。這裡只換有變的那幾塊:
     層數那一塊、備戰鈕、視窗裡面的內容;視窗本身與地城留著不動。 */
  redraw() {
    const home = document.querySelector('.arc-home');
    const stage = document.getElementById('arcHomeStage');
    if (!home || !stage || StudentApp.arcadeGame !== 'dungeon' || !StudentApp.arcadeFullPage()) { StudentApp.render(); return; }
    const tmp = document.createElement('div');
    tmp.innerHTML = this.pageHtml();
    const pick = (root, sel) => [...root.children].find(el => el.matches(sel));
    ['.arc-home-head', '.arc-home-prep-btn', '.arc-home-codex-btn', '.arc-home-board-btn', '.arc-home-stats-btn'].forEach(sel => {
      const a = pick(home, sel), b = pick(tmp, sel);
      if (a && b) a.replaceWith(b);
    });
    const oldM = pick(home, '.arc-home-modal'), newM = pick(tmp, '.arc-home-modal');
    if (oldM && newM && oldM.dataset.kind !== newM.dataset.kind) {
      oldM.replaceWith(newM);   // 備戰視窗 ↔ 操作說明:整個換掉(外框點一下要關的是不同的東西)
    } else if (oldM && newM) {
      const a = oldM.querySelector('.arc-home-prep'), b = newM.querySelector('.arc-home-prep');
      const body = oldM.querySelector('.arc-home-prep-body'), nbody = newM.querySelector('.arc-home-prep-body');
      const sameTab = body && (body.dataset.key ? !!nbody && body.dataset.key === nbody.dataset.key
                                                 : body.classList.contains('is-' + this.prep));
      /* 天賦樹在手機橫拿時是「樹自己捲、說明欄不動」(3.88.1),所以樹和段落鈕的捲動位置也要留著 */
      const KEEP = ['.arc-home-prep-body', '.arc-tal-tree', '.arc-tal-jump'];
      const pos = KEEP.map(sel => { const el = a.querySelector(sel); return el ? [el.scrollTop, el.scrollLeft] : null; });
      a.innerHTML = b.innerHTML;
      if (sameTab) KEEP.forEach((sel, i) => {
        const el = pos[i] && a.querySelector(sel);
        if (el) { el.scrollTop = pos[i][0]; el.scrollLeft = pos[i][1]; }
      });
    } else if (newM) {
      const btn = pick(home, '.arc-home-prep-btn');
      if (btn) btn.after(newM); else home.appendChild(newM);
    } else if (oldM) {
      oldM.remove();
    }
    /* 選了 / 換了流派,地上的符文跟著換(畫布不動,只換樣子) */
    if (typeof ArcLobbyScene !== 'undefined' && ArcLobbyScene.el === stage && ArcLobbyScene.opt
        && typeof THREE !== 'undefined') {
      const school = this.curSchool() || 'rune';
      if (ArcLobbyScene.opt.school !== school) {
        ArcLobbyScene.opt = Object.assign({}, ArcLobbyScene.opt, { school });
        ArcLobbyScene.setLook(ArcLobbyScene.opt);
      }
    }
  },

  /* 不重畫,只換 class:重畫會把展開的選單又收起來 */
  toggleRail() {
    this.railOpen = !this.railOpen;
    const el = document.querySelector('.arc-home');
    if (el) el.classList.toggle('is-rail', this.railOpen);
    const b = document.getElementById('arcRailBtn');
    if (b) b.setAttribute('aria-expanded', this.railOpen);
  },

  /* 這一層打到一半(有存檔)就不能換流派 —— 只有一層最開頭能換 */
  midFloor() {
    const t = ArcMeta.data.tower;
    return t.save && t.save.floor === t.floor ? t.save : null;
  },

  /* 下一次出發用哪一派 */
  curSchool() {
    const m = ArcMeta.data, owned = this.owned(), sv = this.midFloor();
    if (sv && owned.includes(sv.school)) return sv.school;
    return owned.includes(m.school) ? m.school : (owned[0] || null);
  },

  pageHtml() {
    const m = ArcMeta.data, t = m.tower, sv = this.midFloor();
    const starter = !this.owned().length, cur = ARC_SCHOOLS.find(x => x.id === this.curSchool());
    /* 備戰鈕上的小紅點:有解鎖券沒用、或有星塵點得起天賦 */
    const dot = starter || ArcMeta.tickets() > 0 || ArcMeta.canBuyAnyTal();
    return `
      <div class="arc-home-stage" id="arcHomeStage" aria-hidden="true"></div>
      <div class="arc-home-shade" aria-hidden="true"></div>
      <button class="gs-rail-btn is-corner arc-home-rail-btn" id="arcRailBtn" aria-expanded="${this.railOpen}"
              onclick="ArcLobby.toggleRail()" title="選單" aria-label="選單">
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"
          fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>
      <header class="arc-home-head">
        <div class="arc-home-kicker">守護神獸 · 秘儀地城</div>
        <h2 class="arc-home-floor">第 ${t.floor} 層${sv ? ` <small>第 ${sv.wave} / 10 間</small>` : ''}</h2>
        <div class="arc-home-stats">已通關 <strong>${m.cleared || 0}</strong> 層 · 挑戰 <strong>${m.attempts || 0}</strong> 次</div>
        <button class="arc-home-go" onclick="ArcLobby.${starter ? "openPrep('school')" : 'play()'}">
          ${starter ? '選起始流派' : sv ? '繼續冒險' : '出發'}</button>
      </header>
      <button class="arc-home-prep-btn arc-home-dock-btn" style="--dock-i:0" onclick="ArcLobby.openPrep()">
        <span class="arc-home-prep-icon arc-home-dock-ico">${cur ? ArcUI.schoolIcon(cur) : '⚔'}</span>
        <span class="arc-home-prep-text"><strong>備戰</strong>
          <small>${cur ? escapeHtml(cur.name) : '還沒選流派'} · ✦ ${m.dust}</small></span>
        ${dot ? '<i class="arc-home-dot" aria-label="有可以做的事"></i>' : ''}
      </button>
      ${this.codexBtnHtml ? this.codexBtnHtml() : ''}
      ${this.boardBtnHtml ? this.boardBtnHtml() : ''}
      ${this.sstatsBtnHtml ? this.sstatsBtnHtml() : ''}
      ${this.ctrlHelp ? this.ctrlHelpHtml() : this.prep ? this.prepHtml(starter, sv) : this.codex ? this.codexHtml()
        : this.board && this.boardHtml ? this.boardHtml() : this.sstats && this.schoolStatsHtml ? this.schoolStatsHtml() : ''}`;
  },

  /* ---------- 備戰視窗:流派 / 天賦樹 / 操作 / 聲音特效 / 玩法 ---------- */
  /* 備戰視窗的幾頁都做成遊戲畫面,不是一格一格的清單:
     流派 = 一本會轉的法陣圖鑑、天賦 = 一棵往下長的樹(3.11.0 起基礎修練併進來了) */
  PREP_TABS: [
    ['school', '流派', 'M5 4h9a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3V4zm0 13a3 3 0 0 1 3-3h9'],
    ['talent', '天賦樹', 'M12 21v-7m0 0l-5-4m5 4l5-4M7 10V5m10 5V5m-5 9V7'],
    ['awaken', '流派覺醒', 'M12 3l2.4 5.2 5.6.7-4.1 3.9 1 5.6L12 15.7l-4.9 2.7 1-5.6L4 8.9l5.6-.7z'],
    ['control', '操作', 'M7 8h10a4 4 0 0 1 4 4v1.5a2.5 2.5 0 0 1-4.6 1.4L15 13H9l-1.4 1.9A2.5 2.5 0 0 1 3 13.5V12a4 4 0 0 1 4-4zM8 10v4M6 12h4M15.5 11h.01M17.5 13h.01'],
    ['sound', '聲音特效', 'M4 10v4h4l5 4V6L8 10H4zM16.5 9a4 4 0 0 1 0 6M19 6.5a7.5 7.5 0 0 1 0 11'],
    ['guide', '玩法', 'M7 4h10v16H7zM10 8h4M10 12h4M10 16h2']
  ],

  prepHtml(starter, sv) {
    const m = ArcMeta.data, k = this.prep;
    const body = k === 'talent' ? this.talentTab() : k === 'awaken' ? this.awakenTab()
      : k === 'control' ? this.controlTab() : k === 'guide' ? this.guideHtml(sv)
      : k === 'sound' ? (typeof ArcAudio !== 'undefined' ? ArcAudio.tabHtml() : '') : this.schoolTab(starter, sv);
    return `<div class="arc-home-modal" data-kind="prep" onclick="if (event.target === this) ArcLobby.closePrep()">
      <section class="arc-home-prep" role="dialog" aria-modal="true" aria-label="備戰">
        <div class="arc-home-prep-head">
          <strong class="arc-home-banner">備戰</strong>
          <span class="arc-home-dust" title="星塵:每一層結束都會拿到">✦ ${m.dust}<small>星塵</small></span>
          <button class="arc-home-x" onclick="ArcLobby.closePrep()" aria-label="關閉" title="關閉(Esc)">✕</button>
        </div>
        <div class="arc-home-tabs" role="tablist">${this.PREP_TABS.map(([id, n, d]) =>
          `<button role="tab" aria-selected="${k === id}" class="${k === id ? 'is-on' : ''}"
                   onclick="ArcLobby.openPrep('${id}')">
             <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="${d}" fill="none"
               stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>${n}</button>`).join('')}</div>
        <div class="arc-home-prep-body is-${k}">${body}</div>
      </section>
    </div>`;
  },

  guideHtml(sv) {
    const m = ArcMeta.data, t = m.tower, info = this.petInfo();
    const rules = [
      ['ᚠ', '一座往下延伸的塔', '每層是一座迷宮,有 <strong>10 間戰鬥房</strong>。走進去出口會關上,打完 1~3 波、從三件遺物挑一件,出口才打開。'],
      ['ᚱ', '迷宮分支', '商店、事件、營火在岔路上(右下角小地圖看得到)。十間都打完,走進傳送門結算或前往下一層。'],
      ['ᛉ', 'Boss', '第 10 間是 Boss 房:第 3、8 層小 Boss,第 5 層大 Boss,每 10 層兩階段的守門者。'],
      ['ᛋ', '存檔', '每進一間戰鬥房、每打完一間都自動存檔,中途離開下次接著打。倒下:第 1~5 間第一次回起點、<strong>第 5 間打完之後</strong>第一次回存檔點;同一段再倒下一次就結算。暫停選單也能「離開並結算」,這一層重新開始、可以換流派。'],
      ['ᛟ', '星塵', '遺物與金幣只在這一層有效;通關時遺物換成星塵,拿來點天賦樹。'],
      ['ᛞ', '解鎖券', '每通關 10 層得一張,可以開一個新流派。']
    ];
    return `<div class="arc-guide">
        ${rules.map(([g, h, p]) => `<div class="arc-guide-item"><span class="arc-guide-rune">${g}</span>
          <div><strong>${h}</strong><p>${p}</p></div></div>`).join('')}
      </div>
      ${sv && t.cp ? '<p class="arc-guide-note">✦ 這一層已經過了存檔點(第 5 間)。</p>' : ''}
      ${info.guardian ? '<p class="arc-guide-note">✦ 你的守護獸已經是守護神獸:星塵 ×1.2</p>' : ''}
      ${this.seriesHtml()}
      <div class="arc-home-mini">
        <button class="arc-home-chip" onclick="ArcLobby.replayIntro()">重看開場動畫</button>
      </div>`;
  },

  /* ---------- 備戰 → 操作:一種一張卡,三步(走路 / 選牌 / 放招)各配一張小圖 ----------
     給小學生看的:不用讀說明,看圖就知道要按哪裡。點整張卡就換,馬上存起來。
     3.15.0:只剩鍵盤動作與手機平板兩種;卡片下面加「看懂戰鬥畫面」「其他按鍵」「看到這些代表什麼」
     (ctrlGuideHtml,遊戲中 暫停 → 遊戲設定 → 操作說明 也是這一份)。用哪一種記在這台裝置(ArcMeta.ctrl)。 */
  ctrlDef(id) {
    const k = id || ArcMeta.ctrl();
    return ARC_CONTROLS.find(c => c.id === k) || ARC_CONTROLS[0];
  },

  /* 裝置本身的小圖示(卡片標題旁) */
  CTRL_DEVICE: {
    keyboard: 'M3 7h18v10H3zM6 10h1M9 10h1M12 10h1M15 10h1M18 10h0M8 14h8',
    touch: 'M3 7a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1zM18 12h.01'
  },

  controlTab() {
    const cur = this.ctrlDef().id;
    return `<div class="arc-ctrl">
      <p class="arc-ctrl-lead">選一種你最順手的。打的時候三步:<strong>走路 → 選牌 → 放招</strong>,選 2~3 張牌一起放就是組合技。</p>
      <div class="arc-ctrl-list">${ARC_CONTROLS.map(c => {
        const on = c.id === cur;
        return `<button class="arc-ctrl-card ${on ? 'is-on' : ''}" aria-pressed="${on}" onclick="ArcLobby.setControl('${c.id}')">
          ${this.ctrlCardInner(c, on ? '使用中' : '換成這個')}
        </button>`;
      }).join('')}</div>
      ${this.ctrlGuideHtml(cur)}
      <p class="arc-home-sub">遊戲中按右上的暫停 → 遊戲設定,也可以換操作方式、再看這一頁。這個選擇只記在這台電腦或平板上。</p>
    </div>`;
  },

  /* 一張操作卡的內容:標題、三步(各一張小圖)、怎麼瞄準。操作頁和第一次出發的說明共用 */
  ctrlCardInner(c, badge) {
    return `<span class="arc-ctrl-head">
            <svg class="arc-ctrl-dev" viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><path d="${this.CTRL_DEVICE[c.id] || this.CTRL_DEVICE.keyboard}"
              fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
            <strong>${escapeHtml(c.name)}</strong>
            <span class="arc-ctrl-badge">${escapeHtml(badge)}</span>
          </span>
          <span class="arc-ctrl-steps">${c.steps.map((st, i) => `
            <span class="arc-ctrl-step is-${st.role}">
              <span class="arc-ctrl-pic">${this.ctrlPic(st.pic)}</span>
              <span class="arc-ctrl-txt"><b><i>${i + 1}</i>${escapeHtml(st.act)}</b><small>${escapeHtml(st.text)}</small></span>
            </span>`).join('')}</span>
          <span class="arc-ctrl-aim">${escapeHtml(c.aim)}</span>`;
  },

  /* ---------- 看懂戰鬥畫面 / 其他按鍵 / 提示(圖為主,字一行)----------
     戰鬥畫面是一張示意圖(640×360),位置照 05-ui.js 的 mount 與 css/arcade.css 的 .is-touch:
     左上血與能量、右上組合表與暫停、下方手牌(鍵盤)或右下一排手牌與右下角大圓鈕、左下搖桿(手機平板)。 */
  ctrlGuideHtml(id) {
    const touch = this.ctrlDef(id).id === 'touch';
    const pin = (n, x, y) => `<g transform="translate(${x} ${y})"><circle r="13" class="pin"/><text y="5" text-anchor="middle" class="pin-t">${n}</text></g>`;
    const btn = (x, y, d) => `<g transform="translate(${x} ${y})"><rect width="38" height="38" rx="10" class="hud"/><path d="${d}" class="ink"/></g>`;
    const BOOK = 'M11 12h7a3 3 0 0 1 3 3v12a2 2 0 0 0-2-2h-8zM27 12h-6v13h6z', PAUSE = 'M15 12v14M23 12v14';
    const mon = (x, y) => `<g transform="translate(${x} ${y})"><ellipse rx="14" ry="4.5" cy="2" class="shd"/><path class="mon" d="M-14 0q0-26 14-26t14 26q-4-4-7 0q-3-4-7 0q-3-4-7 0q-3-4-7 0z"/></g>`;
    const card = (x, y, w, h, sel, rot) => `<rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="5" class="card ${sel ? 'is-sel' : ''}" transform="translate(${x} ${y})${rot ? ` rotate(${rot})` : ''}"/>`;
    let scr = `<rect width="640" height="360" class="bg"/><ellipse cx="320" cy="190" rx="250" ry="90" class="floor"/>
      <g transform="translate(300 200)"><ellipse rx="16" ry="5" cy="2" class="shd"/><circle cy="-16" r="15" class="hero"/></g>${mon(420, 170)}${mon(460, 214)}${mon(190, 160)}
      <text x="18" y="28" class="txt">第 3 層 · 第 4/10 間</text>
      <rect x="18" y="38" width="150" height="12" rx="6" class="bar"/><rect x="18" y="38" width="108" height="12" rx="6" class="hp"/>
      <rect x="18" y="56" width="150" height="10" rx="5" class="bar"/><rect x="18" y="56" width="96" height="10" rx="5" class="en"/><rect x="92" y="52" width="2" height="18" class="mark"/>
      ${btn(540, 14, BOOK)}${btn(586, 14, PAUSE)}`;
    let pins;
    if (touch) {
      scr += `<g transform="translate(564 62) scale(.6)"><rect width="104" height="96" rx="12" class="hud"/><rect x="40" y="38" width="24" height="18" rx="3" class="room"/></g>
        <circle cx="80" cy="282" r="54" class="joy"/><circle cx="96" cy="276" r="22" class="knob"/>
        <rect x="330" y="260" width="160" height="24" rx="12" class="hud"/><text x="344" y="277" class="txt">選好的招式名</text>`;
      for (let i = 0; i < 5; i++) scr += card(296 + i * 46, 316, 40, 52, i === 2, 0);
      scr += `<circle cx="590" cy="310" r="36" class="cast"/><text x="590" y="317" text-anchor="middle" class="cast-t">放招</text>
        ${pin(1, 186, 44)}${pin(2, 186, 66)}${pin(3, 532, 62)}${pin(4, 618, 62)}${pin(5, 552, 84)}${pin(6, 30, 228)}${pin(7, 262, 300)}`;
      pins = [['生命', '紅色條,打光了要重來'], ['能量', '紫色條,過白線就能放大招'], ['組合表', '查哪幾張牌能湊在一起'],
        ['暫停', '繼續、設定、離開都在這裡'], ['小地圖', '白框是你現在的房間'], ['搖桿', '往哪推就往哪走'], ['手牌和放招鈕', '點右下那一排牌選取,點右下角大圓鈕放招']];
    } else {
      scr += `<rect x="150" y="236" width="300" height="28" rx="14" class="hud"/><text x="166" y="255" class="txt">選好的招式名</text>
        <rect x="356" y="240" width="88" height="20" rx="10" class="cast"/><text x="400" y="254" text-anchor="middle" class="cast-s">發動 空白鍵</text>`;
      for (let i = 0; i < 5; i++) scr += card(227 + i * 46, (i === 0 || i === 2 ? 298 : 308), 38, 56, i === 0 || i === 2, 0)
        + `<text x="${227 + i * 46}" y="${i === 0 || i === 2 ? 264 : 274}" text-anchor="middle" class="txt-s">${i + 1}</text>`;
      scr += `<g transform="translate(520 250)"><rect width="104" height="96" rx="12" class="hud"/><rect x="40" y="38" width="24" height="18" rx="3" class="room"/></g>
        ${pin(1, 186, 44)}${pin(2, 186, 66)}${pin(3, 532, 62)}${pin(4, 618, 62)}${pin(5, 138, 296)}${pin(6, 508, 252)}`;
      pins = [['生命', '紅色條,打光了要重來'], ['能量', '紫色條,過白線就能放大招'], ['組合表', '查哪幾張牌能湊在一起'],
        ['暫停', '按 Esc 或點這顆;繼續、設定、離開都在這裡'], ['手牌和發動', '數字鍵或滑鼠選牌,按空白鍵或點發動'], ['小地圖', '白框是你現在的房間']];
    }
    const tile = (pic, h, t) => `<div class="arc-ctrl-tile"><svg viewBox="0 0 120 64" aria-hidden="true">${pic}</svg><b>${h}</b><small>${t}</small></div>`;
    const kcap = (x, y, w, t) => `<rect x="${x}" y="${y}" width="${w}" height="30" rx="6" class="cap"/><text x="${x + w / 2}" y="${y + 20}" text-anchor="middle" class="cap-t">${t}</text>`;
    const tapCard = `<rect x="46" y="8" width="28" height="42" rx="5" class="card is-sel"/>` + (touch
      ? '<circle cx="66" cy="40" r="9" class="tap"/><circle cx="66" cy="40" r="15" class="tap-r"/>'
      : '<path d="M62 28l0 18 5-4.6 3.4 7.4 3-1.4-3.4-7.2H74.5z" class="cur"/>');
    const keys = touch ? [
      tile(tapCard, '取消選牌', '再點一次選中的牌'),
      tile(btn(41, 13, PAUSE), '暫停', '右上這顆'),
      tile(btn(41, 13, BOOK), '組合表', '右上的書本'),
      tile('<rect x="22" y="18" width="76" height="28" rx="14" class="hud"/><text x="60" y="37" text-anchor="middle" class="cap-t">重洗 2</text>', '重洗手牌', '學到重洗天賦才有')
    ] : [
      tile(kcap(10, 17, 34, 'X') + '<text x="59" y="37" text-anchor="middle" class="txt-s">或</text>' + kcap(76, 17, 34, 'Q'), '取消選牌', '全部放下;也可以再點一次那張牌'),
      tile(kcap(14, 17, 46, 'Esc') + btn(70, 13, PAUSE).replace('translate(70 13)', 'translate(70 13) scale(.95)'), '暫停', '想休息、換設定、離開'),
      tile(btn(41, 13, BOOK), '組合表', '右上的書本'),
      tile(kcap(43, 17, 34, 'R'), '重洗手牌', '學到重洗天賦才有')
    ];
    const hints = [
      tile('<rect x="10" y="12" width="28" height="40" rx="5" class="card"/><rect x="46" y="6" width="28" height="40" rx="5" class="card is-sel"/><rect x="82" y="10" width="28" height="40" rx="5" class="card is-fit"/>',
        '發光的牌', '能和選好的牌湊組合'),
      tile('<path d="M24 50L104 18A90 90 0 0 1 106 54Z" class="fan"/><circle cx="24" cy="44" r="10" class="hero"/>',
        '地上的灰色範圍', touch ? '按住放招鈕拖曳時,招式會打到這裡' : '選好牌時,招式會打到這裡'),
      tile('<circle cx="22" cy="44" r="10" class="hero"/><path d="M34 40L92 26" class="aim"/><g transform="translate(102 46) scale(.75)"><path class="mon" d="M-14 0q0-26 14-26t14 26q-4-4-7 0q-3-4-7 0q-3-4-7 0q-3-4-7 0z"/></g>',
        '對準', touch ? '點一下自動打最近的怪,按住往外拖自己瞄準' : '自動對準最近的怪')
    ];
    return `<div class="arc-ctrl-guide">
      <h4 class="arc-ctrl-h">看懂戰鬥畫面</h4>
      <div class="arc-ctrl-screen">
        <svg viewBox="0 0 640 360" role="img" aria-label="戰鬥畫面示意圖,標了 1 到 ${pins.length} 號">${scr}</svg>
        <ol class="arc-ctrl-pins">${pins.map(([h, t], i) => `<li><i>${i + 1}</i><span><b>${h}</b><small>${t}</small></span></li>`).join('')}</ol>
      </div>
      <h4 class="arc-ctrl-h">其他按鍵</h4>
      <div class="arc-ctrl-tiles">${keys.join('')}</div>
      <h4 class="arc-ctrl-h">看到這些代表什麼</h4>
      <div class="arc-ctrl-tiles">${hints.join('')}</div>
    </div>`;
  },

  /* ---------- 第一次按「出發」:先跳操作說明,按確認才開始 ----------
     每個學生只跳一次(ArcMeta.data.seenControls)。3.15.0 改成一頁一個動作:走路 → 選牌 → 放招 → 組合技,
     左右滑或按「下一步」,最後一頁才是「確認,開始冒險」。上面可以直接換操作方式。
     按 ✕、Esc 或點外面 = 先不出發,下次按出發還會再跳。 */
  ctrlHelp: false,

  ctrlHelpHtml() {
    const c = this.ctrlDef();
    const big = p => this.ctrlPic(p).replace('width="120" height="64"', 'width="100%" height="100%"');
    const combo = `<svg viewBox="0 0 120 64" width="100%" height="100%" aria-hidden="true">
      <rect x="6" y="6" width="12" height="17" rx="2" class="cap"/><text x="26" y="19" class="sm">單招</text>
      <rect x="6" y="26" width="12" height="17" rx="2" class="cap"/><rect x="20" y="26" width="12" height="17" rx="2" class="cap"/><text x="40" y="39" class="sm">組合技</text>
      <rect x="6" y="46" width="12" height="17" rx="2" class="lit"/><rect x="20" y="46" width="12" height="17" rx="2" class="lit"/><rect x="34" y="46" width="12" height="17" rx="2" class="lit"/><text x="54" y="59" class="sm">大招</text>
      <rect x="82" y="40" width="34" height="6" rx="3" class="ln"/><rect x="82" y="40" width="26" height="6" rx="3" class="lit"/><text x="82" y="34" class="sm">能量</text></svg>`;
    const pages = c.steps.map(st => ({ role: st.role, act: st.act, pic: big(st.pic), text: st.text }))
      .concat([{ role: 'combo', act: '組合技', pic: combo, text: '選 2~3 張一起放。3 張是大招,要能量過白線。會發光的牌能湊在一起。' }]);
    return `<div class="arc-home-modal" data-kind="help" onclick="if (event.target === this) ArcLobby.closeCtrlHelp()">
      <section class="arc-home-prep arc-ctrl-help" role="dialog" aria-modal="true" aria-label="操作說明">
        <div class="arc-home-prep-head">
          <strong class="arc-home-banner">怎麼玩</strong>
          <button class="arc-home-x" onclick="ArcLobby.closeCtrlHelp()" aria-label="關閉" title="關閉(Esc)">✕</button>
        </div>
        <div class="arc-ctrl-help-mode" role="group" aria-label="操作方式">${ARC_CONTROLS.map(x =>
          `<button class="arc-home-chip" aria-pressed="${x.id === c.id}" onclick="ArcLobby.setControl('${x.id}')">${escapeHtml(x.name)}</button>`).join('')}</div>
        <div class="arc-ctrl-pages" id="arcCtrlPages" tabindex="0" aria-label="說明頁,可以左右滑"
          onscroll="ArcLobby.ctrlPaged()" onkeydown="if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') { event.preventDefault(); ArcLobby.ctrlStep(event.key === 'ArrowRight' ? 1 : -1); }">
          ${pages.map((pg, i) => `<div class="arc-ctrl-page is-${pg.role}">
            <div class="arc-ctrl-page-pic arc-ctrl-pic">${pg.pic}</div>
            <div class="arc-ctrl-page-txt"><small>第 ${i + 1} 步 / ${pages.length}</small><strong>${escapeHtml(pg.act)}</strong><span>${escapeHtml(pg.text)}</span></div>
          </div>`).join('')}
        </div>
        <div class="arc-ctrl-help-foot">
          <span class="arc-ctrl-dots" id="arcCtrlDots">${pages.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</span>
          <button class="arc-home-chip" id="arcCtrlPrev" onclick="ArcLobby.ctrlStep(-1)" disabled>上一步</button>
          <button class="arc-codex-go" id="arcCtrlNext" onclick="ArcLobby.ctrlStep(1)">下一步</button>
        </div>
        <p class="arc-home-sub">${escapeHtml(c.aim)}。之後在「備戰 → 操作」可以再看、再換。</p>
      </section>
    </div>`;
  },

  /* 說明頁:現在在第幾頁(看捲動位置),最後一頁的按鈕變成「確認,開始冒險」 */
  ctrlPageNow() {
    const el = document.getElementById('arcCtrlPages');
    if (!el || !el.clientWidth) return 0;
    return Math.round(el.scrollLeft / el.clientWidth);
  },
  ctrlPaged() {
    const el = document.getElementById('arcCtrlPages');
    if (!el) return;
    /* 3.18.2 轉向:轉完向頁寬變了,捲動位置還是舊的,算出來的頁數是錯的 —— 這段時間不算,轉回原來那一頁 */
    if (typeof ArcViewport !== 'undefined' && ArcViewport.settling()) { this.ctrlKeepPage(); return; }
    const n = el.children.length, i = Math.max(0, Math.min(n - 1, this.ctrlPageNow()));
    this._ctrlPage = i;
    document.querySelectorAll('#arcCtrlDots i').forEach((d, k) => d.classList.toggle('on', k === i));
    const prev = document.getElementById('arcCtrlPrev'), next = document.getElementById('arcCtrlNext');
    if (prev) prev.disabled = i === 0;
    if (next) next.textContent = i === n - 1 ? '確認,開始冒險' : '下一步';
  },
  ctrlStep(d) {
    const el = document.getElementById('arcCtrlPages');
    if (!el) return;
    const n = el.children.length, i = this.ctrlPageNow();
    if (d > 0 && i >= n - 1) { this.confirmCtrlHelp(); return; }
    const to = Math.max(0, Math.min(n - 1, i + d));
    this._ctrlPage = to;
    el.scrollTo({ left: to * el.clientWidth, behavior: 'smooth' });
    /* 有些瀏覽器平滑捲動時不發 scroll 事件:先把按鈕與圓點改好 */
    document.querySelectorAll('#arcCtrlDots i').forEach((dot, k) => dot.classList.toggle('on', k === to));
    const prev = document.getElementById('arcCtrlPrev'), next = document.getElementById('arcCtrlNext');
    if (prev) prev.disabled = to === 0;
    if (next) next.textContent = to === n - 1 ? '確認,開始冒險' : '下一步';
  },

  /* 說明頁停在第幾頁就留在第幾頁(轉向後頁寬變了,照新的頁寬捲回去) */
  ctrlKeepPage() {
    const el = document.getElementById('arcCtrlPages');
    if (!el || !el.clientWidth) return;
    const i = this._ctrlPage || 0, want = i * el.clientWidth;
    if (Math.abs(el.scrollLeft - want) > 1) el.scrollTo({ left: want, behavior: 'auto' });
  },

  openCtrlHelp() {
    this._ctrlPage = 0;
    if (typeof ArcViewport !== 'undefined' && !this._ctrlVp) this._ctrlVp = ArcViewport.on(() => this.ctrlKeepPage());
    this.prep = null;
    this.codex = null;
    this.board = null;
    this.sstats = null;
    this.ctrlHelp = true;
    this.redraw();
    const b = document.getElementById('arcCtrlNext');
    if (b) b.focus();      // Enter / 空白鍵 = 下一步
  },
  closeCtrlHelp() { this.ctrlHelp = false; this.redraw(); },
  confirmCtrlHelp() {
    if (!this.ctrlHelp) return;
    ArcMeta.data.seenControls = true;
    ArcMeta.save();
    this.ctrlHelp = false;
    this.redraw();
    this.launch();
  },

  /* 一步的小圖(120×64):鍵帽、搖桿、一排手牌或放招大圓鈕。顏色跟著那一步(currentColor) */
  ctrlPic(p) {
    const cap = (x, y, w, t) => `<rect x="${x}" y="${y}" width="${w}" height="26" rx="5" class="cap"/>
      <text x="${x + w / 2}" y="${y + 18}" text-anchor="middle">${escapeHtml(t)}</text>`;
    const cursor = (x, y) => `<path class="cur" d="M${x} ${y}l0 16 4.5-4.2 3 6.6 2.6-1.2-3-6.4H${x + 11}z"/>`;
    let g = '';
    if (p.kind === 'keys') {
      if (p.wasd) g = cap(47, 4, 26, 'W') + cap(17, 34, 26, 'A') + cap(47, 34, 26, 'S') + cap(77, 34, 26, 'D');
      else if (p.wide) g = cap(12, 19, 96, p.keys[0]);
      else if (p.click) g = p.keys.map((k, i) => cap(6 + i * 30, 19, 26, k)).join('')
        + `<rect x="80" y="22" width="18" height="26" rx="3" class="lit"/>${cursor(92, 34)}`;
      else g = p.keys.map((k, i) => cap(17 + i * 30, 19, 26, k)).join('');
    } else if (p.kind === 'joy') {
      g = `<circle cx="34" cy="32" r="26" class="ln"/><circle cx="46" cy="32" r="12" class="lit"/><path d="M72 32h36m-7-6 7 6-7 6" class="ln"/>`;
    } else if (p.kind === 'row') {
      for (let i = 0; i < 5; i++) g += `<rect x="${4 + i * 17}" y="30" width="14" height="20" rx="2" class="${i === 2 ? 'lit' : 'cap'}"/>`;
      g += `<circle cx="104" cy="40" r="13" class="cap"/>`;
    } else if (p.kind === 'btn') {
      g = `<circle cx="60" cy="32" r="30" class="ln"/><circle cx="60" cy="32" r="22" class="lit"/>
        <text x="60" y="37" text-anchor="middle" class="on-lit">放招</text>`;
    }
    return `<svg viewBox="0 0 120 64" width="120" height="64" aria-hidden="true">${g}</svg>`;
  },

  /* 戰鬥畫面之外,這一頁的 3D 地城要掛上去(學生端每次重畫都會換掉容器) */
  mountScene() {
    const el = document.getElementById('arcHomeStage');
    if (!el || typeof ArcLobbyScene === 'undefined') return;
    ArcLobbyScene.mount(el, { floor: ArcMeta.data.tower.floor, school: this.curSchool() || 'rune',
                              guardSrc: this.petInfo().guardSrc, model3d: this.pet3dKey() });
  },

  /* 守護獸已經是守護神獸(第四階),而且這一種有 3D 模型:主畫面站的是 3D 的牠 */
  pet3dKey() {
    const info = this.petInfo();
    return info.guardian && typeof PetRoom !== 'undefined' ? PetRoom.modelKey(info.guardSrc) : null;
  },

  owned() {
    if (StudentApp.preview && StudentApp.arcadeTry) return ARC_SCHOOLS.map(s => s.id);
    return (ArcMeta.data.schools || []).slice();
  },

  /* ---------- 備戰 → 流派:法陣圖鑑 ----------
     中間一個大法陣(這一派的牌在外圈慢慢轉),右邊是這一派的介紹,
     底下一排六顆徽章切換要看哪一派。看 ≠ 選:按下面那顆大按鈕才算數。 */
  schoolView: null,

  viewSchool(id) { this.schoolView = id; this.redraw(); },
  stepSchool(d) {
    const ids = ARC_SCHOOLS.map(s => s.id);
    const i = ids.indexOf(this.schoolView || this.curSchool() || ids[0]);
    this.viewSchool(ids[(i + d + ids.length) % ids.length]);
  },

  schoolTab(starter, sv) {
    const owned = this.owned(), tk = ArcMeta.tickets(), cur = this.curSchool();
    const id = ARC_SCHOOLS.some(s => s.id === this.schoolView) ? this.schoolView : (cur || ARC_SCHOOLS[0].id);
    const s = ARC_SCHOOLS.find(x => x.id === id), D = arcDeck(id);
    const have = owned.includes(id), on = id === cur;
    const btn = starter ? ['選為起始流派', true, `ArcLobby.pickStarter('${id}')`]
      : on ? ['✦ 使用中', false, '']
      : have ? (sv ? ['這一層打完才能換', false, ''] : ['使用這個流派', true, `ArcLobby.chooseSchool('${id}')`])
      : tk > 0 ? ['🎟️ 用解鎖券開啟', true, `ArcLobby.unlock('${id}')`]
      : [`🔒 通關第 ${ArcMeta.nextTicketFloor()} 層得到解鎖券`, false, ''];
    const state = starter ? '可選為起始流派' : on ? '使用中' : have ? '已擁有' : '未解鎖';
    const cards = D.cards, n = cards.length;
    const ult = D.combos.filter(c => c.ult).length;
    return `
      <div class="arc-codex ${have || starter ? '' : 'is-locked'}">
        <button class="arc-codex-arrow is-prev" onclick="ArcLobby.stepSchool(-1)" aria-label="上一個流派">‹</button>
        <div class="arc-codex-sigil" aria-hidden="true">
          <div class="arc-codex-ring">${cards.map((c, i) =>
            `<span style="transform: rotate(${(i / n * 360).toFixed(1)}deg) translateY(calc(var(--sigil) / -2 + 18px))">${escapeHtml(c.glyph.replace('︎', ''))}</span>`).join('')}</div>
          <div class="arc-codex-core">${ArcUI.schoolIcon(s)}</div>
        </div>
        <div class="arc-codex-info">
          <span class="arc-codex-state">${state}</span>
          <h3>${escapeHtml(s.name)}</h3>
          <p>${escapeHtml(s.blurb)}</p>
          <div class="arc-codex-nums"><span><strong>${n}</strong> 張牌</span><span><strong>${D.combos.length}</strong> 種組合</span><span><strong>${ult}</strong> 個大招</span></div>
          <div class="arc-codex-cats">${Object.values(D.cats).map(c =>
            `<span style="--c:${ArcUI.catColor(c)}">${escapeHtml(c.name)}</span>`).join('')}</div>
          <button class="arc-codex-go" ${btn[1] ? '' : 'disabled'} onclick="${btn[2]}">${btn[0]}</button>
        </div>
        <button class="arc-codex-arrow is-next" onclick="ArcLobby.stepSchool(1)" aria-label="下一個流派">›</button>
      </div>
      <div class="arc-codex-strip" role="tablist" aria-label="流派">
        ${ARC_SCHOOLS.map(x => {
          const h = owned.includes(x.id);
          return `<button class="arc-medal ${x.id === id ? 'is-view' : ''} ${x.id === cur ? 'is-on' : ''} ${h || starter ? '' : 'is-locked'}"
                    role="tab" aria-selected="${x.id === id}" aria-label="${escapeHtml(x.name)}" title="${escapeHtml(x.name)}"
                    onclick="ArcLobby.viewSchool('${x.id}')"><span>${ArcUI.schoolIcon(x)}</span></button>`;
        }).join('')}
      </div>
      <p class="arc-home-sub">${starter ? '先看看每一派,選一個當起始流派(選了不能改)。'
        : sv ? '這一層打到一半,通關後下一層才能換流派。'
        : tk ? `🎟️ 你有 ${tk} 張解鎖券。` : '每一層開始前可以換流派;同一層的 10 間戰鬥房都用同一派。'}</p>`;
  },

  chooseSchool(id) {
    if (this.midFloor() || !this.owned().includes(id)) return;
    ArcMeta.data.school = id;
    ArcMeta.save();
    this.redraw();
  },

  pickStarter(id) {
    const s = ARC_SCHOOLS.find(x => x.id === id);
    if (!s || !confirm(`起始流派選「${s.name}」嗎?選了就不能改,其他流派要用解鎖券開啟。`)) return;
    if (ArcMeta.pickStarter(id)) { toast(`✦ ${s.name} 是你的起始流派`); this.redraw(); }
  },
  unlock(id) {
    const s = ARC_SCHOOLS.find(x => x.id === id);
    if (!s || !confirm(`用 1 張解鎖券開啟「${s.name}」嗎?`)) return;
    if (ArcMeta.unlockSchool(id)) { toast(`🎟️ ${s.name} 解鎖了!下一層開始就能用`); this.redraw(); }
  },

  /* ---------- 備戰 → 天賦樹(3.11.0):一棵往下長的樹,做到第 100 層 ----------
     十段,每段對應 10 層;每段三條路(生命 / 力量 / 秘儀)各 3 格小天賦 + 1 格大天賦,
     最下面一格核心天賦。點一格看詳細,說明欄才有「點一級」的按鈕 —— 不會一點就扣星塵。
     說明欄(3.88.1)分兩塊:上面的字放不下時自己捲,下面的狀態和按鈕永遠看得到。
     資料在 01g-talent-tree.js,買和算屬性在 ArcMeta(02-meta.js)。 */
  TAL_ICON: { life: '❤️', might: '⚔️', arcane: '✨' },
  talSel: null,

  selTalent(id) { this.talSel = id; this.redraw(); },

  talState(n) {
    const M = ArcMeta, lv = M.talLv(n.id);
    if (lv >= n.max) return 'is-max';
    if (!M.talGateOk(n)) return lv ? 'is-have' : 'is-gated';
    if (!M.talNeedOk(n)) return lv ? 'is-have' : 'is-locked';
    if (M.data.dust >= M.talNextCost(n)) return 'is-ready';
    return lv ? 'is-have' : 'is-open';
  },

  talNodeHtml(n, sel) {
    const lv = ArcMeta.talLv(n.id), st = this.talState(n);
    const gem = n.kind === 'small' ? '' : n.kind === 'core' ? '◆' : n.kind === 'end' ? '✧'
      : (this.TAL_ICON[n.lane] || '✦');
    return `<button class="arc-tal-node is-${n.kind} ${n.lane ? 'ln-' + n.lane : ''} ${st} ${n.id === sel ? 'is-sel' : ''}"
        onclick="ArcLobby.selTalent('${n.id}')" aria-label="${escapeHtml(n.name)} ${lv} / ${n.max}">
        <span class="arc-tal-gem">${escapeHtml(gem)}</span>
        <span class="arc-tal-name">${escapeHtml(n.name)}${n.max > 1 ? `<small>${lv}/${n.max}</small>` : ''}</span>
      </button>`;
  },

  /* 這一格的效果(小天賦:每級多少、現在多少、點滿多少) */
  talEffect(n) {
    const lv = ArcMeta.talLv(n.id);
    if (n.kind === 'small') {
      const [nm, f] = ARC_TAL_STAT[n.key];
      return (n.max > 1 ? `每級 ${nm} ${f(n.per)},點滿 ${f(n.per * n.max)}` : `${nm} ${f(n.per)}`)
        + (lv && n.max > 1 ? `(現在 ${f(n.per * lv)})` : '');
    }
    if (n.kind === 'end') return `${n.text};現在 ${lv} 級:最大生命 +${3 * lv}、攻擊 +${lv}%`;
    return n.text;
  },

  talentTab() {
    const m = ArcMeta.data, M = ArcMeta;
    const all = ARC_TREE;
    const sel = arcTalNode(this.talSel) || all.find(n => this.talState(n) === 'is-ready')
      || all.find(n => ['is-open', 'is-have'].includes(this.talState(n))) || ARC_TREE[0];
    const lanes = Object.keys(ARC_TAL_LANES);
    const cleared = m.cleared || 0;
    const stages = ARC_TAL_STAGES.map((S, k) => {
      const open = cleared >= S.gate;
      const nodes = ARC_TREE.filter(n => n.stage === k);
      return `<section class="arc-tal-stage ${open ? '' : 'is-shut'}" id="arcTalStage${k + 1}">
        <header class="arc-tal-stage-head"><b>第 ${k + 1} 段</b><span>第 ${S.gate + 1}~${S.gate + 10} 層</span>
          <em>${open ? (S.gate ? `通關 ${S.gate} 層,已開放` : '一開始就能點') : `通關 ${S.gate} 層開放(還差 ${S.gate - cleared} 層)`}</em></header>
        <div class="arc-tal-lanes">${lanes.map(ln => `<div class="arc-tal-lane ln-${ln}">
            ${k ? '' : `<span class="arc-tal-lane-name">${this.TAL_ICON[ln]} ${ARC_TAL_LANES[ln]}</span>`}
            ${nodes.filter(n => n.lane === ln).map(n => this.talNodeHtml(n, sel.id)).join('')}</div>`).join('')}</div>
        <div class="arc-tal-core">${nodes.filter(n => n.kind === 'core').map(n => this.talNodeHtml(n, sel.id)).join('')}</div>
      </section>`;
    }).join('');
    const end = ARC_TREE.find(n => n.kind === 'end');
    /* 選到的那一格 */
    const ss = this.talState(sel), lv = M.talLv(sel.id);
    const kindT = { small: '小天賦', big: '大天賦', core: '核心天賦', end: '無盡' }[sel.kind];
    const needN = sel.need && sel.need !== 'root' ? arcTalNode(sel.need) : null;
    const lock = ss === 'is-max' || (M.talGateOk(sel) && M.talNeedOk(sel)) ? '' : '🔒 ';
    const note = ss === 'is-max' ? (sel.max > 1 ? '已經點滿,永久生效。' : '已經點亮,永久生效。')
      : !M.talGateOk(sel) ? `通關 ${sel.gate} 層開放(現在 ${cleared} 層)。`
      : !M.talNeedOk(sel) ? (sel.needAny ? '同一段任一顆大天賦點亮後就能點。' : `要先點「${escapeHtml(needN ? needN.name : '')}」。`)
      : ss === 'is-ready' ? '星塵夠了,可以點。' : `星塵不夠,還差 ✦ ${(M.talNextCost(sel) - m.dust).toLocaleString()}。`;
    const btn = ss === 'is-max' ? (sel.max > 1 ? '✦ 已點滿' : '✦ 已點亮')
      : `${sel.max > 1 ? '點一級' : '點亮'} <span>✦ ${M.talNextCost(sel).toLocaleString()} 星塵</span>`;
    const tags = [kindT, sel.lane ? ARC_TAL_LANES[sel.lane] : '', sel.kind === 'end' ? '' : `第 ${sel.stage + 1} 段`,
      sel.series ? `${sel.series}系列` : ''].filter(Boolean);
    const total = ARC_TREE.filter(n => n.kind !== 'end').length;
    const got = ARC_TREE.filter(n => n.kind !== 'end' && M.talLv(n.id) > 0).length;
    const refund = m.talRefund > 0 ? `<div class="arc-tal-refund">✦ 天賦樹改版了:以前的天賦和基礎修練退回 <b>${m.talRefund.toLocaleString()}</b> 星塵,可以在新的樹重新點。
        <button class="arc-home-chip" onclick="ArcLobby.talRefundOk()">知道了</button></div>` : '';
    const sum = `點了 ${got} / ${total} 格 · 花了 ✦ ${M.talSpent().toLocaleString()}`;
    return `<div class="arc-tal-top">
        <span>${sum}</span>
        <nav class="arc-tal-jump">${ARC_TAL_STAGES.map((S, k) => `<button class="${cleared >= S.gate ? '' : 'is-shut'}"
          onclick="ArcLobby.talJump('arcTalStage${k + 1}')" aria-label="跳到第 ${S.gate + 1} 到 ${S.gate + 10} 層">${S.gate + 1}~${S.gate + 10}<i> 層</i></button>`).join('')}
          <button class="arc-tal-to-awk" onclick="ArcLobby.openPrep('awaken')">流派覺醒 ›</button></nav>
      </div>
      <div class="arc-tal-wrap">
        <div class="arc-tal-tree">
          ${refund}
          <div class="arc-tal-root"><span>✦</span><small>起點</small><em>${sum}</em></div>
          ${stages}
          <section class="arc-tal-stage arc-tal-end ${cleared >= end.gate ? '' : 'is-shut'}">
            <header class="arc-tal-stage-head"><b>第 100 層之後</b><em>${cleared >= end.gate ? '已開放' : `通關 ${end.gate} 層開放`}</em></header>
            <div class="arc-tal-core">${this.talNodeHtml(end, sel.id)}</div>
          </section>
        </div>
        <aside class="arc-tree-card arc-tal-card ${ss}">
          <div class="arc-tal-card-txt">
            <span class="arc-tree-card-path">${tags.map(escapeHtml).join(' · ')}</span>
            <h3>${escapeHtml(sel.name)}${sel.max > 1 ? ` <small>${lv} / ${sel.max}</small>` : ''}</h3>
            <p>${escapeHtml(this.talEffect(sel))}</p>
          </div>
          <div class="arc-tal-card-foot">
            <p class="arc-tree-card-note">${lock}${note}</p>
            <button class="arc-codex-go" ${ss === 'is-ready' ? '' : 'disabled'} onclick="ArcLobby.buyTalent('${sel.id}')">${btn}</button>
          </div>
        </aside>
      </div>`;
  },

  /* ---------- 備戰 → 流派覺醒(3.13.0) ----------
     看總通關層數,10 / 30 / 60 / 90 層各開一階;一階點一次六派一起學會,
     每一派的效果只在用那一派的時候有作用。資料在 01g-talent-tree.js,買在 ArcMeta.buyAwaken。 */
  awakenTab() {
    const m = ArcMeta.data, M = ArcMeta, lv = M.awakenLv(), cleared = m.cleared || 0;
    const cur = this.curSchool();
    const tiers = ARC_AWAKEN_GATE.map((g, i) => {
      const done = i < lv, next = i === lv, gate = M.awakenGateOk(i), cost = ARC_AWAKEN_COST[i];
      const st = done ? 'is-on' : !next ? 'is-wait' : !gate ? 'is-gated' : m.dust >= cost ? 'is-ready' : 'is-open';
      const note = done ? '已覺醒' : !next ? `先完成${ARC_AWAKEN_NAME[i - 1]}`
        : !gate ? `通關 ${g} 層開放(還差 ${g - cleared} 層)` : m.dust >= cost ? '星塵夠了' : `還差 ✦ ${(cost - m.dust).toLocaleString()}`;
      return `<div class="arc-awk-tier ${st}">
          <b>${ARC_AWAKEN_NAME[i]}</b><span>通關 ${g} 層 · ✦ ${cost.toLocaleString()}</span><em>${note}</em>
          ${next && gate ? `<button class="arc-codex-go" ${st === 'is-ready' ? '' : 'disabled'} onclick="ArcLobby.buyAwaken()">覺醒 ✦ ${cost.toLocaleString()}</button>` : ''}
        </div>`;
    }).join('');
    const schools = ARC_SCHOOLS.map(sc => `<div class="arc-awk-school ${sc.id === cur ? 'is-cur' : ''}">
        <h4>${escapeHtml(sc.icon)} ${escapeHtml(sc.name)}${sc.id === cur ? '<small>現在用的</small>' : ''}</h4>
        ${ARC_SCHOOL_TALENTS.filter(n => n.school === sc.id).map(n => `<div class="arc-awk-row ${n.tier < lv ? 'is-on' : ''}">
          <span>${ARC_AWAKEN_GATE[n.tier]} 層</span><span><b>${escapeHtml(n.name)}</b><small>${escapeHtml(n.text)}</small></span></div>`).join('')}
      </div>`).join('');
    const refund = m.awakenRefund > 0 ? `<div class="arc-tal-refund">✦ 流派天賦改成流派覺醒了:以前點的流派天賦退回 <b>${m.awakenRefund.toLocaleString()}</b> 星塵。
        <button class="arc-home-chip" onclick="ArcLobby.awakenRefundOk()">知道了</button></div>` : '';
    return `${refund}
      <div class="arc-tal-top"><span>總通關 ${cleared} 層 · 已覺醒 ${lv} / ${ARC_AWAKEN_GATE.length} 階 · 星塵 ✦ ${(m.dust || 0).toLocaleString()}</span>
        <span>每一階點一次,六個流派一起學會;每一派的效果只在用那一派的時候有作用,換流派也不用重練。</span></div>
      <div class="arc-awk-tiers">${tiers}</div>
      <div class="arc-awk-schools">${schools}</div>`;
  },
  buyAwaken() {
    const i = ArcMeta.awakenLv();
    if (ArcMeta.buyAwaken()) {
      const got = ArcMeta._awakenGot || [];
      toast(`✦ ${ARC_AWAKEN_NAME[i]}!六個流派都變強了` + (got.length ? ` · 🏆 解鎖成就「${got.map(a => a.name).join('」「')}」` : ''));
      this.redraw();
    }
  },
  awakenRefundOk() {
    ArcMeta.data.awakenRefund = 0;
    ArcMeta.save();
    this.redraw();
  },

  talJump(id) {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  },

  talRefundOk() {
    ArcMeta.data.talRefund = 0;
    ArcMeta.save();
    this.redraw();
  },

  setControl(k) {
    if (ArcMeta.ctrl() === k || !ArcMeta.setCtrl(k)) return;
    this.redraw();
  },
  buyTalent(id) { if (ArcMeta.buyTal(id)) { toast('✦ 天賦點亮了'); this.redraw(); } },

  replayIntro() {
    const info = this.petInfo();
    ArcUI.intro(info, () => {});
  },

  /* ---------- 進遊戲 ---------- */
  play() {
    if (!PetRoom.webgl()) { toast('這台電腦沒辦法顯示 3D,換一台試試看'); return; }
    const m = ArcMeta.data, info = this.petInfo();
    if (!this.owned().length) { this.openPrep('school'); return; }
    this.prep = null;
    this.railOpen = false;
    this.ctrlHelp = false;
    this.codex = null;
    this.board = null;
    this.sstats = null;
    /* 第一次:開場動畫 → 操作說明(按確認)→ 進遊戲 */
    const go = () => m.seenControls ? this.launch() : this.openCtrlHelp();
    if (!m.seenIntro) {
      ArcUI.intro(info, () => { m.seenIntro = true; ArcMeta.save(); go(); });
    } else go();
  },

  async launch() {
    const m = ArcMeta.data, info = this.petInfo();
    const owned = this.owned();
    const t = m.tower;
    const sv = t.save && t.save.floor === t.floor ? t.save : null;
    if (typeof ArcLobbyScene !== 'undefined') ArcLobbyScene.stop();
    const stage = ArcUI.mount();
    ArcUI.$('arcBanner').innerHTML = '<strong>載入中…</strong>';
    ArcUI.$('arcBanner').classList.add('is-on');
    try {
      await ArcGame.start(stage, {
        petSrc: info.guardSrc, petName: info.petName, guardian: info.guardian,
        control: ArcMeta.ctrl(),
        school: this.curSchool(), picked: !sv,   // 新的一層:大廳左下角已經選好了
        schools: owned, floor: t.floor, save: sv, cp: sv ? t.cp : null,
        stats: ArcMeta.startStats((StudentApp.student || {}).pet),
        onSave: o => ArcMeta.saveTower(o),
        onFloorEnd: (r, o) => ArcMeta.settleFloor(r, info.guardian, o)
      });
      ArcUI.refresh();
      ArcUI.refreshHand();
      /* 打到一半每 3 秒把生命記在這台電腦:關掉分頁再開,不會滿血重來 */
      clearInterval(this._hpTimer);
      this._hpTimer = setInterval(() => {
        const G = ArcGame, s2 = ArcMeta.data.tower.save;
        if (!G.running || G.phase !== 'fight' || !s2 || s2.floor !== G.floor || s2.wave !== G.wave) return;
        const hp = Math.max(1, Math.ceil(G.p.hp));
        if (hp < s2.hp) { s2.hp = hp; ArcMeta.saveLocal(); }
      }, 3000);
    } catch (e) {
      console.error(e);
      ArcGame.stop();
      ArcUI.unmount();
      toast('遊戲打不開:' + e.message);
    }
  },

  exit() {
    clearInterval(this._hpTimer);
    ArcGame.stop();
    ArcUI.unmount();
    StudentApp.render();
  },

  again() {
    clearInterval(this._hpTimer);
    ArcGame.stop();
    ArcUI.unmount();
    this.launch();
  }
};
