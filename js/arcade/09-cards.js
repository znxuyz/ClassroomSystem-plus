/* ============================================
   遊戲大廳 · 守護獸卡牌收藏(學生端)
   ────────────────────────────────────────────
   抽卡、保底、扣點、發卡都在卡牌伺服器上決定(cards-worker/,
   設計見 docs/卡牌收藏/系統設計.md),這一頁只負責:
     · 抽卡:選卡包、單抽／十連、翻牌
     · 圖鑑:每一包 30 張 + 1 張隱藏卡,沒有的卡是暗的,隱藏卡是問號
     · 看卡:拿起來轉,傳說／神話／隱藏轉到某個角度會換成第二型態

   卡圖從伺服器拿(要帶登入憑證,所以是 fetch → blob 網址)。
   還沒放圖的卡畫成「等級色 + 卡號」的佔位卡,不會是一片空白。

   老師的「學生模擬」沒有學生的登入,改用 CardDemo:在這台電腦上
   照同樣的機率與保底抽,不扣點、不存檔 —— 讓老師看得到畫面。
   開著哪幾包、還剩幾天照 09-cards-schedule.js(跟伺服器同一份 24 包輪流時程)。
   卡名與卡圖跟老師那一頁借導師的登入,以導師身分拿真的(CardApi.teacherGet);拿不到才是「示範卡」。
============================================ */

const CARD_TIERS = {
  N:   { name: '普通', stars: 1 },
  R:   { name: '稀有', stars: 2 },
  SR:  { name: '史詩', stars: 3 },
  SSR: { name: '傳說', stars: 4 },
  UR:  { name: '神話', stars: 5 },
  H:   { name: '隱藏', stars: 0 }
};
const CARD_TIER_ORDER = ['N', 'R', 'SR', 'SSR', 'UR', 'H'];
const CARD_RANGE = { N: [1, 12], R: [13, 21], SR: [22, 26], SSR: [27, 29], UR: [30, 30] };

/* 卡號 → 等級;一包的全部卡號(001–030 + X) */
const CardCodes = {
  tierOf(no) {
    if (no === 'X') return 'H';
    const n = Number(no);
    return Object.keys(CARD_RANGE).find(t => n >= CARD_RANGE[t][0] && n <= CARD_RANGE[t][1]) || 'N';
  },
  all() {
    const out = [];
    for (let i = 1; i <= 30; i++) out.push(String(i).padStart(3, '0'));
    out.push('X');
    return out;
  },
  split(code) {
    const m = /^(Y\d-\d{2})-(\d{3}|X)$/.exec(code || '');
    return m ? { pack: m[1], no: m[2] } : null;
  },
  /* 第二型態的名字:傳說 = 動作、神話 = 卡包的主題(覺醒／晝夜／成長)、隱藏 = 真身 */
  forms(tier, packDual) {
    if (tier === 'SSR') return ['動作前', '動作後'];
    if (tier === 'H') return ['表面', '真身'];
    if (tier === 'UR') {
      return ({ 覺醒: ['平時', '覺醒'], 晝夜: ['白天', '夜晚'], 成長: ['幼年', '成年'] })[packDual] || ['平時', '變身'];
    }
    return null;
  },
  /* 轉到幾度換成第二型態(見 docs/卡牌收藏/卡包規劃.md 的雙型態表) */
  flipAt: { SSR: 4, UR: 15, H: 24 }
};

/* ---------- 跟伺服器講話 ---------- */
const CardApi = {
  base() { return typeof CARDS_API === 'string' ? CARDS_API.replace(/\/$/, '') : ''; },
  demo() { return !!StudentApp.preview || !this.base(); },
  classId() { return (StudentApp.classInfo || {}).classId || ''; },

  async req(path, body) {
    const u = typeof Cloud !== 'undefined' && Cloud.auth && Cloud.auth.currentUser;
    if (!u) throw Object.assign(new Error('請先登入'), { code: 'no_login' });
    const headers = { authorization: 'Bearer ' + await u.getIdToken() };
    if (body) headers['content-type'] = 'application/json';
    let r;
    try {
      r = await fetch(this.base() + path, { method: body ? 'POST' : 'GET', headers,
        body: body ? JSON.stringify(body) : undefined });
    } catch (e) {
      throw Object.assign(new Error('連不上卡牌伺服器,請檢查網路'), { code: 'offline' });
    }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(j.message || ('卡牌伺服器回應 ' + r.status)), { code: j.error, status: r.status });
    return j;
  },

  state() {
    return this.demo() ? CardDemo.state()
      : this.req('/v1/state?classId=' + encodeURIComponent(this.classId()));
  },
  draw(pack, count) {
    return this.demo() ? CardDemo.draw(pack, count)
      : this.req('/v1/draw', { classId: this.classId(), pack, count });
  },
  pack(code) {
    return this.demo() ? CardDemo.pack(code)
      : this.req('/v1/pack/' + code + '?classId=' + encodeURIComponent(this.classId()));
  },
  /* 3.81.0 自己的抽卡與交易紀錄(伺服器 /v1/history,只讀) */
  history() {
    return this.demo() ? CardDemo.history()
      : this.req('/v1/history?classId=' + encodeURIComponent(this.classId()));
  },

  /* 卡圖:成功回傳 blob 網址,沒有圖(還沒放、沒擁有)回傳 null。
     同一張只問一次;瀏覽器自己也會快取(伺服器回 private, max-age)。 */
  _art: new Map(),
  art(pack, no, side, ver) {
    const key = `${pack}/${no}${side || ''}`;
    if (this.demo() && !this._art.has(key)) {
      /* 學生模擬:跟學生一樣,第二型態與隱藏卡要「示範抽到」才看得到;圖用導師身分拿 */
      if ((side || no === 'X') && !(CardDemo.owned[`${pack}-${no}`] > 0)) return Promise.resolve(null);
      this._art.set(key, this.teacherGet(`/v1/art/${key}`, { v: ver || 1 })
        .then(async r => (r ? URL.createObjectURL(await r.blob()) : null)).catch(() => null));
    }
    if (!this._art.has(key)) {
      const secret = side || no === 'X';
      const q = [`v=${ver || 1}`].concat(secret ? ['classId=' + encodeURIComponent(this.classId())] : []).join('&');
      this._art.set(key, (async () => {
        try {
          const u = Cloud.auth && Cloud.auth.currentUser;
          if (!u) return null;
          const r = await fetch(`${this.base()}/v1/art/${key}?${q}`,
            { headers: { authorization: 'Bearer ' + await u.getIdToken() } });
          if (!r.ok) return null;
          return URL.createObjectURL(await r.blob());
        } catch (e) { return null; }
      })());
    }
    return this._art.get(key);
  },
  artNow: new Map(),       // 已經拿到的圖(重畫時直接放上去,不閃)

  /* 老師的學生模擬沒有學生的登入:跟老師那一頁(父視窗的 StudentPreviewHost,js/student/07-preview.js)
     借導師的登入憑證,以導師身分(as=teacher,跟「卡包總覽」同一條路)拿真的卡名與卡圖。
     拿不到(沒登入、不是這班導師、離線、沒有伺服器網址)就回 null,畫面退回示範卡。 */
  async teacherToken() {
    try {
      const host = window.parent !== window && window.parent.StudentPreviewHost;
      return host && typeof host.cardToken === 'function' ? await host.cardToken() : null;
    } catch (e) { return null; }
  },
  async teacherGet(path, extra) {
    if (!this.base() || !StudentApp.preview) return null;
    const tok = await this.teacherToken();
    if (!tok) return null;
    const q = new URLSearchParams({ as: 'teacher', classId: this.classId(), ...(extra || {}) });
    try {
      const r = await fetch(`${this.base()}${path}?${q}`, { headers: { authorization: 'Bearer ' + tok } });
      return r.ok ? r : null;
    } catch (e) { return null; }
  },
  forget(pack, no) {       // 剛抽到隱藏卡/傳說:之前問過「沒有」的要重問
    ['', 'b'].forEach(s => { this._art.delete(`${pack}/${no}${s}`); });
  }
};

/* ---------- 學生模擬用的示範伺服器(只在這台電腦,不扣點、不存檔) ---------- */
const CardDemo = {
  owned: {}, pity: {}, spent: 0, pulls: [],
  async history() { return { pulls: this.pulls.slice(0, 30), deals: [] }; },
  RATES: [['H', 0.002], ['N', 0.518], ['R', 0.30], ['SR', 0.12], ['SSR', 0.05], ['UR', 0.01]],
  RANK: { H: 0, N: 0, R: 1, SR: 2, SSR: 3, UR: 4 },

  cfg() {
    const a = StudentApp.arcadeCfg || {}, c = a.cards || {};
    const n = (v, d) => Math.max(1, Math.round(Number(v)) || d);
    return { open: true, unlocked: true, unlockPrice: 0, single: n(c.single, 5), ten: n(c.ten, 45) };
  },
  /* 跟伺服器同一份 24 包輪流時程(js/arcade/09-cards-schedule.js):學生這個月看到哪幾包,這裡就是哪幾包 */
  packs() { return CardSchedule.open(Date.now()); },
  async state() {
    const s = StudentApp.student || {};
    return {
      demo: true, student: { id: s.id },
      balance: Math.max(0, (Number(s.currentPoints) || 0) - this.spent), unsynced: 0, cardSeq: Number(s.cardSeq) || 0,
      cfg: this.cfg(), packs: this.packs(),
      owned: Object.entries(this.owned).map(([card, count]) => ({ card, count, locked: this.lockedOf(card) })),
      pity: JSON.parse(JSON.stringify(this.pity)),
      listings: this.myListings(),
      shop: { buyback: CARD_BUYBACK, noFixedPrice: ['UR', 'H'], maxSales: 3, maxTrades: 1, days: 7 }
    };
  },
  async pack(code) {
    /* 真的卡名(導師身分拿);隱藏卡跟學生一樣,示範抽到之前是問號 */
    const r = await CardApi.teacherGet('/v1/pack/' + code);
    const j = r && await r.json().catch(() => null);
    if (j && j.cards) {
      const cards = { ...j.cards };
      if (!this.owned[code + '-X']) cards.X = { tier: 'H', name: '？？？', zh: '抽到才知道是誰' };
      return { ...j, cards, real: true };
    }
    const [name, dual] = CARD_PACK_NAMES[code] || [code, ''];
    const cards = {};
    CardCodes.all().forEach(no => {
      const t = CardCodes.tierOf(no);
      cards[no] = { tier: t, name: no === 'X' ? (this.owned[code + '-X'] ? '示範隱藏卡' : '？？？') : `示範卡 ${no}` };
    });
    return { code, name, dual, ver: 1, cards };
  },
  roll(min) {
    const list = this.RATES.filter(([t]) => (t === 'H' ? min === 0 : this.RANK[t] >= min));
    let x = Math.random() * list.reduce((a, [, p]) => a + p, 0);
    for (const [t, p] of list) { if (x < p) return t; x -= p; }
    return list[list.length - 1][0];
  },
  async draw(pack, count) {
    const c = this.cfg(), cost = count === 10 ? c.ten : c.single;
    const st = await this.state();
    if (st.balance < cost) throw Object.assign(new Error(`點數不夠:要 ${cost} 點,你有 ${st.balance} 點`), { code: 'poor' });
    let p = { c10: 0, c50: 0, c120: 0, ...(this.pity[pack] || {}) };
    const cards = [];
    for (let i = 0; i < count; i++) {
      let min = 0, forced = null;
      if (p.c120 >= 120) { min = 4; forced = 'c120'; } else if (p.c50 >= 50) { min = 3; forced = 'c50'; }
      else if (p.c10 >= 9) { min = 2; forced = 'c10'; }
      const tier = this.roll(min);
      const no = tier === 'H' ? 'X'
        : String(CARD_RANGE[tier][0] + Math.floor(Math.random() * (CARD_RANGE[tier][1] - CARD_RANGE[tier][0] + 1))).padStart(3, '0');
      const r = this.RANK[tier], good = tier !== 'H';
      p = { c10: good && r >= 2 ? 0 : p.c10 + 1, c50: good && r >= 3 ? 0 : p.c50 + 1, c120: good && r >= 4 ? 0 : p.c120 + 1 };
      const code = `${pack}-${no}`;
      cards.push({ code, tier, isNew: !this.owned[code] && !cards.some(x => x.code === code), pity: forced });
    }
    cards.forEach(x => { this.owned[x.code] = (this.owned[x.code] || 0) + 1; });
    this.pity[pack] = p;
    this.spent += cost;
    this.pulls.unshift({ pack, cost, at: Date.now(), cards: cards.map(x => x.code) });
    return { id: 'demo', pack, cost, cards, pity: p, balance: st.balance - cost };
  }
};

/* ---------- 畫面 ---------- */
const CardGame = {
  view: 'draw',        // draw / book
  st: null,            // /v1/state 的結果
  err: null,
  loading: null,
  pack: null,          // 抽卡頁選的卡包
  bookPack: null,      // 圖鑑頁看的卡包
  busy: false,
  info: {},            // 卡包資料(卡名),一包問一次
  layer: null,         // 抽卡結果、看卡的浮層

  owned() {
    const m = {};
    ((this.st && this.st.owned) || []).forEach(o => { m[o.card] = o.count; });
    return m;
  },
  count(code) { return this.owned()[code] || 0; },
  lockedOf(code) {
    const o = ((this.st && this.st.owned) || []).find(x => x.card === code);
    return o ? (o.locked || 0) : 0;
  },
  availOf(code) { return Math.max(0, this.count(code) - this.lockedOf(code)); },

  /* 還沒被老師入帳的花費:商店、遊戲大廳顯示的可用積分要一起扣掉。
     cardSeq 對不上 = 老師已經入帳了,這個數字已經算進 currentPoints,不能再扣一次。 */
  unsyncedSpend() {
    const st = this.st, s = StudentApp.student;
    if (!s || (st && st.demo)) return 0;
    const seq = Number(s.cardSeq) || 0;
    /* 3.42.3:還沒讀過卡牌狀態(這次還沒打開卡牌收藏),或老師入帳後 cardSeq 對不上(之後抽的卡還沒算進去),
       就在背景重讀一次;讀好之前先當 0,讀好後重畫商店或遊戲大廳。以前這兩種情況一直當 0,可用積分會顯示太多 */
    if (!st || st.cardSeq !== seq) { this.refreshSoon(); return 0; }
    return Math.max(0, -(Number(st.unsynced) || 0));
  },
  /* 背景重讀卡牌狀態(一分鐘最多一次;卡牌收藏沒開、學生模擬裡不讀) */
  refreshSoon() {
    const A = StudentApp;
    if (this.loading || A.preview || typeof CARDS_API === 'undefined' || !CARDS_API) return;
    if ((A.gameOff && A.gameOff('cards')) || !(A.gameOwned && A.gameOwned('cards'))) return;
    const now = Date.now();
    if (this._refAt && now - this._refAt < 60000) return;
    this._refAt = now;
    const before = this.unsyncedOf(this.st);
    this.load(true).then(() => {
      if (this.err || this.unsyncedOf(this.st) === before) return;
      if (A.tab === 'shop' || (A.tab === 'arcade' && !A.arcadeGame)) A.render();
    }).catch(() => {});
  },
  unsyncedOf(st) {
    const s = StudentApp.student;
    return st && s && st.cardSeq === (Number(s.cardSeq) || 0) ? Math.max(0, -(Number(st.unsynced) || 0)) : 0;
  },

  load(force) {
    if (this.loading && !force) return this.loading;
    this.err = null;
    this.loading = CardApi.state().then(st => {
      this.st = st;
      ArcAchCards.check(st);
      const codes = (st.packs || []).map(p => p.code);
      if (!codes.includes(this.pack)) this.pack = codes[0] || null;
      if (!this.bookPack) this.bookPack = this.pack || this.ownedPacks()[0] || null;
      return Promise.all(this.knownPacks().map(c => this.loadInfo(c)));
    }).catch(e => { this.err = e; }).then(() => {
      this.loading = null;
      this.redraw();
    });
    return this.loading;
  },

  loadInfo(code, force) {
    if (!code || (this.info[code] && !force)) return Promise.resolve(this.info[code]);
    return CardApi.pack(code).then(j => { this.info[code] = j; return j; })
      .catch(() => { this.info[code] = { code, name: code, cards: {}, missing: true }; return this.info[code]; });
  },

  ownedPacks() {
    const s = new Set();
    Object.keys(this.owned()).forEach(c => { const x = CardCodes.split(c); if (x) s.add(x.pack); });
    return [...s].sort().reverse();
  },
  knownPacks() {
    return [...new Set([...((this.st && this.st.packs) || []).map(p => p.code), ...this.ownedPacks()])];
  },
  packName(code) { return (this.info[code] && this.info[code].name) || code; },
  cardName(pack, no) {
    const c = this.info[pack] && this.info[pack].cards && this.info[pack].cards[no];
    if (c && c.name) return c.name;
    return no === 'X' ? '？？？' : `第 ${Number(no)} 號`;
  },

  redraw() {
    const el = document.querySelector('.cg-app');
    if (!el || StudentApp.tab !== 'arcade' || StudentApp.arcadeGame !== 'cards') return;
    el.outerHTML = this.html();
    this.hydrate(document.querySelector('.cg-app'));
  },

  html() {
    if (!this.st && !this.err) {
      if (typeof CardFilm !== 'undefined' && CardFilm.enabled()) CardFilm.loadIndex();   // 卡冊讀進來之前先拿主題索引,抽卡頁一出來就是新場景
      this.load();
      return this.shell(this.head(), '<div class="cg-loading">正在打開卡冊……</div>');
    }
    if (this.err) {
      return this.shell(this.head(), `
        <div class="cg-panel"><div class="student-empty is-page">
          <div class="student-empty-icon">🃏</div>
          <div class="student-empty-title">${escapeHtml(this.err.message || '卡牌伺服器暫時連不上')}</div>
          <div class="student-empty-hint">等一下再試一次;一直不行的話請告訴老師。</div>
          <button class="btn btn-accent" onclick="CardGame.load(true)">再試一次</button>
        </div></div>`);
    }
    const cfg = this.st.cfg || {};
    if (!cfg.open) {
      return this.shell(this.head(), `<div class="cg-panel">${StudentApp.pageEmpty('🃏', '卡牌收藏正在維護中', '老師打開之後就能抽卡。')}</div>`);
    }
    const body = this.view === 'book' ? `<div class="cg-panel">${this.bookHtml()}</div>`
      : this.view === 'shop' ? `<div class="cg-panel">${this.shopHtml()}</div>`
      : this.view === 'log' ? `<div class="cg-panel">${this.logHtml()}</div>` : this.drawHtml();
    return this.shell(this.head(), body);
  },

  /* 全螢幕的典藏展示間:深色舞台、上方聚光燈、底下圓形絲絨台、慢慢飄的金箔 */
  shell(head, body, corner) {
    if (!this._dust) {
      this._dust = Array.from({ length: 24 }, (_, i) => {
        const r = k => ((Math.sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1 + 1) % 1;   // 每次都一樣的亂數,重畫不會跳
        return `<i style="--x:${(r(1) * 100).toFixed(1)}%;--y:${(60 + r(2) * 40).toFixed(1)}%;--s:${(1 + r(3) * 2.5).toFixed(1)}px;`
          + `--t:${(9 + r(4) * 10).toFixed(1)}s;--d:${(-r(5) * 15).toFixed(1)}s;--dx:${((r(6) - 0.5) * 120).toFixed(0)}px"></i>`;
      }).join('');
    }
    /* 3.81.0 主題世界:目前這一包有場景圖,整個展示間就換成那個世界(抽卡、圖鑑、商店都是);
       沒有場景圖的包維持原本的典藏展示間 */
    const code = this.themePack(), th = CardTheme.of(code);
    const film = typeof CardFilm !== 'undefined' ? CardFilm.look(code) : null;   // 3.92.0 星藏 24 個月(3.93.3 起不用開關)
    const wait = !!(film && (film.pending || film.waitScene));                  // 主題索引或簡化版場景還沒到:星藏的等待畫面,不先閃舊場景
    const world = CardTheme.hasWorld(code) || !!(film && (film.scene || wait));
    const still = this.gfx() === 'low' || matchMedia('(prefers-reduced-motion: reduce)').matches;
    return `<section class="cg-app gs-app is-${this.view}${this.railOpen ? ' is-rail' : ''} gfx-${this.gfx()}${world ? ' is-world' : ''}${wait ? ' is-film-wait' : ''}"
        data-theme="${th.key}" style="${CardTheme.css(code)}${film && film.scene ? `;--th-scene:url('${film.scene}')` : wait ? ';--th-scene:none' : ''}"${film && !wait ? ' data-film="1"' : ''}>
      <div class="cg-bg" aria-hidden="true"><i class="cg-cone"></i><i class="cg-floor"></i><span class="cg-dust">${this._dust}</span></div>
      ${world ? `<div class="cg-scene" aria-hidden="true"><i class="cg-scene-img"></i>${film && film.loop && !still && this.view === 'draw'
          ? `<video class="cg-scene-loop" src="${film.loop}" muted playsinline loop autoplay preload="metadata"></video>` : ''}<i class="cg-scene-shade"></i><span class="cg-amb">${film ? '' : this.ambHtml(th.key)}</span>${wait ? '<span class="cg-film-wait">星藏準備中</span>' : ''}</div>` : ''}
      ${head}
      <div class="cg-main">${body}</div>
      ${corner || ''}
    </section>`;
  },

  head() {
    const bal = this.st ? this.st.balance : null;
    const tab = (k, label) => `<button class="cg-tab ${this.view === k ? 'is-on' : ''}" role="tab"
      aria-selected="${this.view === k}" onclick="CardGame.setView('${k}')">${label}</button>`;
    return `<header class="cg-head">
      <div class="cg-head-l">
        <button class="gs-rail-btn cg-rail-btn" id="cgRailBtn" aria-expanded="${!!this.railOpen}"
                onclick="CardGame.toggleRail()" title="選單" aria-label="選單">
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"
            fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>
        <h2 class="cg-title">守護獸卡牌收藏</h2>
      </div>
      <div class="cg-head-r">
        <div class="cg-tabs" role="tablist">${tab('draw', '抽卡')}${tab('book', '圖鑑')}${tab('shop', '商店')}${tab('log', '紀錄')}</div>
        <div class="cg-balance" title="可以用來抽卡的積分">
          <span>可用積分</span><strong>${bal == null ? '—' : bal}</strong>
        </div>
        ${typeof CardAudio !== 'undefined' ? CardAudio.btnHtml() : ''}
        <button class="cg-set-btn" id="cgSetBtn" onclick="CardGame.openSettings()" title="動畫、音量" aria-label="設定:動畫、音量">
          <svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v2.4M12 18.8v2.4M4.2 7.5l2.1 1.2M17.7 15.3l2.1 1.2M4.2 16.5l2.1-1.2M17.7 8.7l2.1-1.2"/><circle cx="12" cy="12" r="7.2"/></svg></button>
        ${this.st && this.st.demo ? '<span class="cg-demo" title="學生模擬:在這台電腦上抽,不扣點、不存檔">示範</span>' : ''}
        ${typeof CardBench !== 'undefined' ? CardBench.btnHtml() : ''}
      </div>
    </header>`;
  },

  setView(v) { this.view = v; this.redraw(); },
  /* 左邊那條選單和秘儀地城一樣:平常收起來,左上角一顆小鈕展開(不重畫,只換 class) */
  toggleRail() {
    this.railOpen = !this.railOpen;
    const el = document.querySelector('.cg-app');
    if (el) el.classList.toggle('is-rail', this.railOpen);
    const b = document.getElementById('cgRailBtn');
    if (b) b.setAttribute('aria-expanded', this.railOpen);
  },

  /* ----- 抽卡頁 ----- */
  daysLeft(t) { return Math.max(0, Math.ceil((t - Date.now()) / 86400000)); },
  curPack() {
    const packs = (this.st && this.st.packs) || [];
    return packs.find(p => p.code === this.pack) || packs[0] || null;
  },

  /* 一包燙金鋁箔卡包。正面是滿版卡圖:傳說與神話輪流亮(PACK_SHOW) */
  PACK_SHOW: ['027', '030', '028', '030', '029', '030'],
  packHtml(code) {
    const at = (this._showAt || 0) % this.PACK_SHOW.length;
    /* 3.92.0 星藏 24 個月:卡包用當月的封口與包身(切線 192/1480 = 上面 13%),中間照舊放卡圖 */
    const f = typeof CardFilm !== 'undefined' ? CardFilm.look(code) : null;
    const A = f && f.top && f.body && f.art, pc = (v, t) => (v / t * 100).toFixed(3) + '%';
    /* 3.94.0 插畫滿版:範圍、遮罩、焦點照清單的 pack.art(整包 1000×1480 的座標,包身從 192 起高 1288) */
    const art = A ? `;--pk-art:${pc(A.box[1] - 192, 1288)} ${pc(1000 - A.box[0] - A.box[2], 1000)} ${pc(1480 - A.box[1] - A.box[3], 1288)} ${pc(A.box[0], 1000)};--pk-mask:url('${A.mask}')` : '';
    const skin = f && f.top && f.body ? ` has-skin${A ? ' has-art' : ''}" style="--pk-top:url('${f.top}');--pk-body:url('${f.body}')${art}` : '';
    return `<div class="cg-pk${skin}">
      <div class="cg-pk-top"><i class="cg-sheen-clip"><i class="cg-sheen"></i></i></div>
      <div class="cg-pk-body">
        ${this.PACK_SHOW.map((no, i) => `<div class="cg-pk-art ${i === at ? 'is-on' : ''}"${A ? ` style="--fy:${CardFilm.artFocus(A, no) * 100}%"` : ''}>${this.cardHtml(code, no)}</div>`).join('')}
        <i class="cg-sheen-clip"><i class="cg-sheen"></i></i>
        <div class="cg-pk-label"><span>${escapeHtml(code)}</span><strong>${escapeHtml(this.packName(code))}</strong></div>
      </div>
    </div>`;
  },

  /* 展示間現在是哪一包的世界:抽卡頁看選的包,圖鑑看正在翻的那一包,商店跟抽卡頁一樣 */
  themePack() {
    if (this.view === 'book' && this.bookPack) return this.bookPack;
    const cur = this.st && this.curPack();
    return cur ? cur.code : '';
  },
  /* 場景前面的主題環境動畫(CSS):生肖金粉與雲絲、糖果閃粉、煙火遠景的天燈。數量看畫質 */
  ambHtml(key) {
    const n = { low: 6, mid: 14, high: 22 }[this.gfx()] || 14;
    const r = (i, k) => ((Math.sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1 + 1) % 1;
    return Array.from({ length: n }, (_, i) => `<i class="cg-amb-${key}" style="--x:${(r(i, 1) * 100).toFixed(1)}%;--y:${(r(i, 2) * 100).toFixed(1)}%;`
      + `--s:${(0.6 + r(i, 3) * 1.2).toFixed(2)};--t:${(7 + r(i, 4) * 9).toFixed(1)}s;--d:${(-r(i, 5) * 14).toFixed(1)}s"></i>`).join('');
  },

  drawHtml() {
    const st = this.st, packs = st.packs || [];
    if (!packs.length) {
      return `<div class="cg-panel">${StudentApp.pageEmpty('🃏', '現在沒有開放的卡包', '每個月 1 號會開一個新卡包,每包開放三個月。')}</div>`;
    }
    const cur = this.curPack();
    const own = this.owned();
    const got = code => CardCodes.all().filter(n => n !== 'X' && own[`${code}-${n}`]).length;
    const pity = Object.assign({ c10: 0, c50: 0, c120: 0 }, (st.pity || {})[cur.code]);
    const cfg = st.cfg;
    const th = CardTheme.of(cur.code);
    const n = got(cur.code), hasX = !!own[`${cur.code}-X`];
    const btn = (k, cost) => {
      const short = cost - st.balance;
      return `<button class="cg-draw-btn ${k === 10 ? 'is-main' : ''}" ${short > 0 || this.busy ? 'disabled' : ''}
        onclick="CardGame.draw(${k})">
        <strong>${k === 1 ? '單抽' : '十連抽'}</strong>
        <small>${short > 0 ? `還差 ${short} 點` : `<i class="cg-coin" aria-hidden="true"></i>${cost} 點`}</small></button>`;
    };
    if (CardCine.has(cur.code)) CardCine.warm(cur.code);     // 先把 three.js 和場景圖拿好,按下去就能演
    const film = typeof CardFilm !== 'undefined' ? CardFilm.look(cur.code) : null;
    if (film) {                                               // 3.92.0 當月素材先下載(只有這一個月)
      const c = CardFilm.cur;                                  // 已經是這個月就不重下載(驗收台指定的畫質不要被抽卡頁蓋掉)
      if (!film.pending && !this.benchMode && !this.show && (!c || c.id !== cur.code || c.gfx !== this.filmGfx())) CardFilm.warm(cur.code, this.filmGfx());   // 驗收台、開包中由它們自己載,抽卡頁重畫不能把那一份換掉
    }
    return `
      <div class="cg-draw">
        <div class="cg-hero">
          <div class="cg-kicker"><i aria-hidden="true"></i>${escapeHtml(cur.code)}${cur.isNew ? ' · 本月新包' : ''} · 還剩 ${this.daysLeft(cur.closesAt)} 天</div>
          ${film && film.title ? `<h2 class="cg-hero-title has-art"><img src="${film.title}" alt="${escapeHtml(this.packName(cur.code))}"></h2>`
            : `<h2 class="cg-hero-title">${escapeHtml(this.packName(cur.code))}</h2>`}
          ${th.sub ? `<p class="cg-hero-sub">${escapeHtml(th.sub)}</p>` : ''}
          ${th.desc ? `<p class="cg-hero-desc">${escapeHtml(th.desc)}</p>` : ''}
          <button class="cg-feature" onclick="CardGame.view3d('${cur.code}-030')">
            <small>神話典藏</small><strong>${escapeHtml(this.cardName(cur.code, '030'))}</strong><span>看卡 ›</span></button>
        </div>
        <div class="cg-pack-wrap ${pity.c10 >= 9 ? 'is-sure' : ''}" id="cgPackWrap">${this.packHtml(cur.code)}<i class="cg-pack-pad" aria-hidden="true"></i></div>
        <div class="cg-side">
          <div class="cg-prog">
            <div class="cg-prog-line"><span>主題收藏</span><b>${n} / 30${hasX ? ' ＋ 隱藏' : ''}</b></div>
            <div class="cg-prog-bar" role="progressbar" aria-valuemin="0" aria-valuemax="30" aria-valuenow="${n}"><i style="width:${Math.round(n / 30 * 100)}%"></i></div>
          </div>
          <span class="cg-pity-badge ${pity.c10 >= 9 ? 'is-sure' : ''}">${pity.c10 >= 9 ? '下一抽一定有史詩以上!' : `再 ${10 - Math.min(9, pity.c10)} 抽一定有史詩以上`}</span>
          <div class="cg-draw-btns">${btn(1, cfg.single)}${btn(10, cfg.ten)}</div>
          ${this.ratesHtml()}
        </div>
        <div class="cg-packs" role="radiogroup" aria-label="選卡包">
          ${packs.map(p => {
            const t2 = CardTheme.of(p.code), url = CardTheme.sceneUrl(p.code);
            return `
            <button class="cg-pack ${p.code === cur.code ? 'is-on' : ''}" role="radio" aria-checked="${p.code === cur.code}" data-theme="${t2.key}"
                    style="${CardTheme.css(p.code)}" onclick="CardGame.pickPack('${p.code}')">
              ${url ? '<i class="cg-pack-thumb" aria-hidden="true"></i>' : ''}
              <span class="cg-pack-code">${p.code}${p.isNew ? '<em>本月新包</em>' : ''}</span>
              <strong>${escapeHtml(this.packName(p.code))}</strong>
              <small>已收集 ${got(p.code)} / 30 · 還剩 ${this.daysLeft(p.closesAt)} 天</small>
            </button>`;
          }).join('')}
        </div>
      </div>`;
  },

  /* 機率與保底:放在抽卡按鈕下面,按了才展開 */
  ratesHtml() {
    const cur = this.curPack();
    if (!cur) return '';
    const pity = Object.assign({ c10: 0, c50: 0, c120: 0 }, ((this.st && this.st.pity) || {})[cur.code]);
    const bar = (label, left, total) => `
      <div class="cg-pity-row">
        <span>${label}</span>
        <div class="cg-pity-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${total - left}">
          <i style="width:${Math.round((total - left) / total * 100)}%"></i></div>
        <small>再 ${left} 抽一定有</small>
      </div>`;
    return `<div class="cg-corner">
      <button class="cg-chip cg-info-btn" aria-expanded="${!!this.ratesOpen}" aria-controls="cgRates" onclick="CardGame.toggleRates()">ⓘ 機率與保底</button>
      <div class="cg-rates-pop" id="cgRates" ${this.ratesOpen ? '' : 'hidden'}>
        <h3>${escapeHtml(this.packName(cur.code))}</h3>
        <p class="cg-rates">普通 51.8% · 稀有 30% · 史詩 12% · 傳說 5% · 神話 1% · 還有一張隱藏卡</p>
        <div class="cg-pity">
          ${bar('史詩以上', 10 - Math.min(9, pity.c10), 10)}
          ${bar('傳說以上', 51 - Math.min(50, pity.c50), 51)}
          ${bar('神話', 121 - Math.min(120, pity.c120), 121)}
        </div>
        <p class="cg-note">抽到的卡會放進圖鑑。重複的卡之後可以在卡牌商店賣掉或交換。</p>
      </div>
    </div>`;
  },
  toggleRates() {
    this.ratesOpen = !this.ratesOpen;
    const pop = document.getElementById('cgRates'), b = document.querySelector('.cg-info-btn');
    if (pop) pop.hidden = !this.ratesOpen;
    if (b) b.setAttribute('aria-expanded', this.ratesOpen);
  },

  pickPack(code) { this.pack = code; this.redraw(); },

  /* 卡包跟著滑鼠／手指微微傾斜;正面的卡圖每 2.6 秒換一張 */
  bindPack(root) {
    const wrap = root && root.querySelector('#cgPackWrap');
    if (wrap && !wrap._tilt) {
      wrap._tilt = true;
      const area = root.querySelector('.cg-draw') || wrap;
      area.addEventListener('pointermove', e => {
        const r = wrap.getBoundingClientRect();
        const x = Math.max(-1, Math.min(1, (e.clientX - r.left - r.width / 2) / (r.width * 1.5)));
        const y = Math.max(-1, Math.min(1, (e.clientY - r.top - r.height / 2) / (r.height * 1.5)));
        wrap.style.setProperty('--rx', (-y * 10).toFixed(1) + 'deg');
        wrap.style.setProperty('--ry', (x * 14).toFixed(1) + 'deg');
        wrap.style.setProperty('--mx', x.toFixed(2));
      });
      area.addEventListener('pointerleave', () => { ['--rx', '--ry'].forEach(k => wrap.style.setProperty(k, '0deg')); wrap.style.setProperty('--mx', 0); });
    }
    if (!this._showTimer) {
      this._showTimer = setInterval(() => {
        const foils = document.querySelectorAll('.cg-pk');
        if (!foils.length) { clearInterval(this._showTimer); this._showTimer = null; return; }
        this._showAt = ((this._showAt || 0) + 1) % this.PACK_SHOW.length;
        foils.forEach(f => f.querySelectorAll('.cg-pk-art').forEach((a, i) => a.classList.toggle('is-on', i === this._showAt)));
      }, 2600);
    }
  },

  async draw(n) {
    if (this.busy || !this.st) return;
    const pack = this.pack;
    this.busy = true;
    this.redraw();
    try {
      const res = await CardApi.draw(pack, n);
      /* 不必再問一次伺服器:結果裡就有點數、保底,卡自己加上去 */
      const st = this.st;
      st.balance = res.balance;
      st.unsynced = (Number(st.unsynced) || 0) - res.cost;
      st.pity = Object.assign({}, st.pity, { [pack]: res.pity });
      const own = this.owned();
      res.cards.forEach(c => { own[c.code] = (own[c.code] || 0) + 1; });
      st.owned = Object.entries(own).map(([card, count]) => ({ card, count, locked: this.lockedOf(card) }));
      ArcAchCards.check(st);
      this._log = null;
      if (res.cards.some(c => c.tier === 'H')) {
        CardApi.forget(pack, 'X');
        await this.loadInfo(pack, true);      // 隱藏卡的名字現在可以看了
      }
      res.cards.filter(c => ['SSR', 'UR'].includes(c.tier)).forEach(c => CardApi.forget(pack, CardCodes.split(c.code).no));
      /* 3.93.3 星藏素材還在下載(剛打開就按抽卡、平板網路慢):卡已經抽好了,最多再等 15 秒讓星藏趕上,
         素材真的讀不到才演原本的開包(console 會寫原因) */
      if (typeof CardFilm !== 'undefined' && this.animMode() !== 'off' && !CardFilm.ready(pack)) {
        await CardFilm.loadIndex();
        if (CardFilm.has(pack)) await Promise.race([CardFilm.warm(pack, this.filmGfx()), new Promise(r => setTimeout(r, 15000))]).catch(() => {});
        if (CardFilm.has(pack) && !CardFilm.ready(pack)) console.warn('[卡牌] 星藏演出的素材還沒好,這次用原本的開包', CardFilm.cur && (CardFilm.cur.err || CardFilm.cur.miss));
      }
      this.showResult(res);
    } catch (e) {
      toast(e.message || '抽卡失敗,請再試一次');
      if (e.code === 'poor' || e.code === 'maintenance' || e.code === 'pack_closed') this.load(true);
    } finally {
      this.busy = false;
      this.redraw();
    }
  },

  /* ----- 一張卡 ----- */
  cardHtml(pack, no, opt) {
    const o = opt || {};
    const tier = CardCodes.tierOf(no);
    const code = `${pack}-${no}`;
    const ver = (this.info[pack] && this.info[pack].ver) || 1;
    const name = this.cardName(pack, no);
    const key = `${pack}/${no}`;
    const src = CardApi.artNow.get(key);
    const hiddenSlot = o.missing && no === 'X';
    return `<div class="cg-card t-${tier} ${o.big ? 'is-big' : ''} ${o.missing ? 'is-missing' : ''}"
        data-art="${hiddenSlot ? '' : key}" data-ver="${ver}">
      <div class="cg-card-art">
        ${hiddenSlot ? '<span class="cg-card-q" aria-hidden="true">?</span>'
          : src ? `<img src="${src}" alt="">`
          : `<span class="cg-card-no" aria-hidden="true">${no === 'X' ? '★' : Number(no)}</span>`}
      </div>
      <div class="cg-card-plate">
        <span class="cg-card-tier">${CARD_TIERS[tier].name}</span>
        <strong>${escapeHtml(hiddenSlot ? '？？？' : name)}</strong>
      </div>
      ${o.count > 1 ? `<span class="cg-card-count" aria-label="有 ${o.count} 張">×${o.count}</span>` : ''}
      ${o.locked ? `<span class="cg-card-lock">上架中${o.locked > 1 ? ' ×' + o.locked : ''}</span>` : ''}
      ${o.price != null ? `<span class="cg-card-price">${o.price} 點</span>` : ''}
      <span class="cg-sr">${escapeHtml(code)}</span>
    </div>`;
  },

  /* 畫面放上去之後才去拿圖,拿到就換上去(不重畫整頁) */
  hydrate(root) {
    if (!root) return;
    this.bindPack(root);
    root.querySelectorAll('.cg-card[data-art]').forEach(el => {
      const key = el.dataset.art;
      if (!key || el.querySelector('img')) return;
      const [pack, no] = key.split('/');
      CardApi.art(pack, no, '', el.dataset.ver).then(src => {
        if (!src) return;
        CardApi.artNow.set(key, src);
        const box = el.querySelector('.cg-card-art');
        if (box && !box.querySelector('img')) box.innerHTML = `<img src="${src}" alt="">`;
      });
    });
  },

  /* ----- 抽卡演出(3.32.0 起,照上市手遊開包的節奏重排;結果早就由伺服器決定,這裡只是演出來) -----
     1 劃開封口:卡包升到畫面中間,手指(滑鼠)沿著封口劃過去就撕開;點一下、空白鍵也會自己劃開。
       封口的光已經在偷偷預告:這次有傳說以上是金色,其他是白色。
     2 光束:包口光束衝上深空,顏色一階一階升(SHOW_STAGE);要升到傳說以上的最後一階頓久一點再爆開。
     3 攤牌:卡片蓋著發到桌上,卡背的邊框光就是等級(普通沒光、稀有藍、史詩紫、傳說金、神話與隱藏赤金),
       點一張翻一張(普通、稀有原地翻);史詩以上進全螢幕特寫:剪影 → 斜光一閃亮起來 → 星星一顆一顆蓋上去。
       「全部翻開」:普通、稀有一口氣翻完,史詩以上照低到高一張一張特寫。
     4 全部翻完就是總覽(同一排牌):點一張拿起來看;「再抽一次」「收進卡冊」。
     跳過(右上、Esc)= 全部直接翻開到總覽。跳過、關掉都會停掉 requestAnimationFrame 與計時器(stopShow)。
     畫質三檔 gfx():讀 arc-gfx(和地下城同一個設定),沒設照預設(省電低、觸控中、電腦高);
     光束一開始量到太慢(平均一幀 > 28ms)自動降一檔。 */
  SHOW_STAGE: 480,
  rankOf(tier) { return CARD_TIER_ORDER.indexOf(tier); },
  /* 動畫設定(3.81.0,右上角 ⚙):full 完整演出、short 精簡(原本的光束)、off 直接看結果。只記在這台裝置 */
  animMode() {
    if (this.benchMode && this.benchMode.anim) return this.benchMode.anim;     // 驗收台指定 A/B
    let v = null;
    try { v = localStorage.getItem('cg-anim'); } catch (e) { /* 無痕模式 */ }
    return v === 'short' || v === 'off' ? v : 'full';
  },
  /* 3.93.3 星藏的級別(09h CardFilm.tier):完整版 = 中(觸控)/高(電腦),簡化版 = 低。驗收台可以指定 */
  filmGfx() {
    if (this.benchMode && this.benchMode.gfx && !this.benchMode.tier) return this.benchMode.gfx;
    return typeof CardFilm !== 'undefined' && CardFilm.tier ? CardFilm.tier().gfx : this.gfx();
  },
  filmWhy() { return typeof CardFilm !== 'undefined' && CardFilm.tier ? CardFilm.tier().why : ''; },
  filmScene(code) {
    const f = typeof CardFilm !== 'undefined' ? CardFilm.look(code) : null;
    return f && f.scene ? `;--th-scene:url('${f.scene}')` : f && (f.pending || f.waitScene) ? ';--th-scene:none' : '';
  },
  gfx() {
    if (this.benchMode && this.benchMode.gfx) return this.benchMode.gfx;       // 驗收台指定畫質
    let o = null;
    try { o = localStorage.getItem('arc-gfx'); } catch (e) { /* 無痕模式 */ }
    if (o === 'low' || o === 'mid' || o === 'high') return o;
    try { if (typeof PetRoom !== 'undefined' && PetRoom.savedLow && PetRoom.savedLow()) return 'low'; } catch (e) { /* 沒量過 */ }
    return typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches ? 'mid' : 'high';
  },
  /* 每一檔的上限:速度線、光暈模糊、畫布解析度、翻牌火花、特寫的餘燼 */
  GFX: {
    low:  { lines: 0,  blur: 0,  dpr: 1,    sparks: 0,  embers: 0,  burst: 6 },
    mid:  { lines: 28, blur: 18, dpr: 1.25, sparks: 6,  embers: 40, burst: 12 },
    high: { lines: 64, blur: 40, dpr: 1.5,  sparks: 12, embers: 90, burst: 18 }
  },
  setGfx(s, tier) {
    s.gfx = tier; s.q = this.GFX[tier];
    s.L.classList.remove('gfx-low', 'gfx-mid', 'gfx-high');
    s.L.classList.add('gfx-' + tier);
  },

  showResult(res) {
    this.result = res;
    const cards = res.cards;
    const best = cards.reduce((a, c) => Math.max(a, this.rankOf(c.tier)), 0);
    const order = cards.map((c, i) => i).sort((a, b) => this.rankOf(cards[a].tier) - this.rankOf(cards[b].tier) || a - b);
    const th = CardTheme.of(res.pack);
    this.openLayer(`
      <div class="cg-show is-cutting" role="dialog" aria-modal="true" aria-label="抽卡結果" data-best="${CARD_TIER_ORDER[best]}"
           data-theme="${th.key}" style="${CardTheme.css(res.pack)}${this.filmScene(res.pack)}" onclick="CardGame.tapShow(event)">
        <button class="cg-chip cg-skip" onclick="CardGame.endShow()">跳過動畫 ›</button>
        <div class="cg-cine-title" aria-hidden="true"><small>${escapeHtml(res.pack)} · ${escapeHtml(this.packName(res.pack))}</small><strong>${escapeHtml(CardCine.STYLE[th.cine] ? CardCine.STYLE[th.cine].title : '')}</strong><span>${escapeHtml(th.sub || '')}</span></div>
        <div class="cg-show-pack cg-pack-wrap">${this.packHtml(res.pack)}
          <div class="cg-cut" aria-hidden="true"><i class="cg-cut-line"></i><i class="cg-cut-spark"></i></div>
        </div>
        <p class="cg-cut-hint"><span class="cg-cut-finger" aria-hidden="true"></span>沿著封口劃開</p>
        <canvas class="cg-sky" aria-hidden="true"></canvas>
        <div class="cg-flash" aria-hidden="true"></div>
        <div class="cg-summary is-spread" hidden>
          <h3>${cards.length === 1 ? '單抽' : '十連抽'} · ${escapeHtml(this.packName(res.pack))}</h3>
          <div class="cg-result-grid n-${cards.length}">
            ${cards.map((c, i) => {
              const x = CardCodes.split(c.code), nm = escapeHtml(this.cardName(x.pack, x.no));
              return `<button class="cg-res t-${c.tier} is-down ${this.rankOf(c.tier) >= 3 ? 'is-shine' : ''}" data-i="${i}" style="--i:${i}"
                  onclick="CardGame.tapCard(${i})" aria-label="翻開第 ${i + 1} 張" data-name="${nm}">
                <i class="cg-aura" aria-hidden="true"></i>
                <span class="cg-flip">
                  <span class="cg-face cg-front">${this.cardHtml(x.pack, x.no)}${c.isNew ? '<em class="cg-new">NEW</em>' : ''}</span>
                  <span class="cg-face cg-back"><i class="cg-back-mark" aria-hidden="true"></i></span>
                </span></button>`;
            }).join('')}
          </div>
          <div class="cg-result-foot cg-done-foot" hidden>
            <button class="btn btn-ghost" id="cgAgain" onclick="CardGame.again()">再抽一次</button>
            <button class="btn btn-accent" onclick="CardGame.closeLayer()">收進卡冊</button>
          </div>
          <div class="cg-result-foot cg-spread-foot">
            <button class="btn btn-accent" id="cgFlipAll" onclick="CardGame.flipAll()">全部翻開</button>
          </div>
          <p class="cg-note cg-spread-note">點卡片翻開 · 卡背的光是等級</p>
          <p class="cg-note cg-done-note" hidden>點一張可以拿起來看</p>
        </div>
        <div class="cg-reveal" hidden onclick="CardGame.nextCard()"></div>
      </div>`);
    const L = this.layer;
    L.classList.add('is-show');
    this.show = { L, cards, best, order, at: 0, cur: null, step: 'pack', timers: [], raf: 0, fx: 0, lit: true,
                  up: cards.map(() => false), queue: [], cut: 0, pack: res.pack, cine: null,
                  /* 有主題世界(場景圖到了、three.js 載好了、設定是完整演出)就演電影式開包 */
                  world: this.animMode() === 'full' && CardCine.ready(res.pack),
                  /* 3.92.0 星藏 24 個月(3.93.3 起不用開關;當月素材已經載好):卡包、撕封都在演出裡,跳過 CSS 卡包 */
                  film: this.animMode() !== 'off' && typeof CardFilm !== 'undefined' && CardFilm.ready(res.pack) };
    this.setGfx(this.show, this.gfx());
    L.style.setProperty('--cg-cut', best >= 3 ? 'var(--cg-gold-hi)' : '#ffffff');
    /* 蓋著的卡用使用者 12/17 選定的「電路晶片」卡背(和拿起來看翻到背面是同一張) */
    const back = typeof CardHolo !== 'undefined' && CardHolo.backImage ? CardHolo.backImage() : '';
    if (back) { L.style.setProperty('--cg-back', `url("${back}")`); L.classList.add('has-back'); }
    this.hydrate(L);
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches || this.animMode() === 'short';
    if (this.show.film) {
      /* 低動態(系統設定減少動態,或動畫選「精簡」):只放當月的靜態場景,直接攤牌 */
      this.show.step = 'cut';
      L.querySelector('.cg-show').classList.add('is-film');
      L.querySelector('.cg-show').classList.remove('is-cutting');
      this.show.timers.push(setTimeout(() => this.land(), still ? 4000 : 16000));   // 保險:演出出錯也一定會攤牌
      this.beam(L.querySelector('.cg-show-pack'), still);
      L.querySelector('.cg-skip').focus();
      return;
    }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || this.animMode() === 'off') { this.endShow(); return; }
    this.bindCut(L);
    L.querySelector('.cg-skip').focus();
  },
  /* 手指沿著封口劃:劃過卡包寬度的六成就撕開;只是點一下(或劃一半放開)就自己劃完 */
  bindCut(L) {
    const s = this.show, root = L.querySelector('.cg-show'), wrap = L.querySelector('.cg-show-pack');
    let x0 = null;
    const set = p => { s.cut = Math.max(s.cut, Math.min(1, p)); wrap.style.setProperty('--cut', s.cut.toFixed(3)); };
    root.addEventListener('pointerdown', e => {
      if (this.show !== s || s.step !== 'pack' || (e.target.closest && e.target.closest('.cg-skip'))) return;
      x0 = e.clientX;
      try { root.setPointerCapture(e.pointerId); } catch (err) { /* 舊瀏覽器 */ }
    });
    root.addEventListener('pointermove', e => {
      if (x0 == null || this.show !== s || s.step !== 'pack') return;
      const w = wrap.getBoundingClientRect().width || 200;
      set(Math.abs(e.clientX - x0) / (w * 0.6));
      if (s.cut >= 1) { x0 = null; this.cut(); }
    });
    const up = () => { if (x0 == null) return; x0 = null; if (this.show === s && s.step === 'pack') this.cut(); };
    root.addEventListener('pointerup', up);
    root.addEventListener('pointercancel', up);
  },
  /* 撕開:封口那條線跑完 → 下沉蓄力抖 → 撕口 + 火花 → 光束 */
  cut() {
    const s = this.show;
    if (!s || s.step !== 'pack') return;
    s.step = 'cut';
    const L = s.L, wrap = L.querySelector('.cg-show-pack'), foil = wrap.querySelector('.cg-pk');
    L.querySelector('.cg-show').classList.remove('is-cutting');
    const later = (ms, f) => s.timers.push(setTimeout(f, ms));
    const rest = 1 - s.cut, run = Math.round(260 * rest);       // 已經劃了多少,剩下的線自己跑完
    wrap.style.setProperty('--cut-run', run + 'ms');
    requestAnimationFrame(() => wrap.style.setProperty('--cut', '1'));
    later(run, () => { wrap.classList.add('is-sink'); foil.classList.add('is-shake', 'is-edge'); });
    later(run + 300, () => { foil.classList.remove('is-shake'); foil.classList.add('is-torn'); this.burst(wrap); });
    later(run + 480, () => this.beam(wrap));
    /* 保險:光束最長約 2.5 秒。不管為什麼卡在卡包或光束(畫布拿不到、分頁切走 rAF 停了…),
       最晚 6 秒自己進攤牌,不會停在一個沒有出口的畫面 */
    later(this.show.world ? 14000 : 6000, () => this.land());
  },
  /* 點畫面:等劃開的時候 = 自己劃開;光束演到一半 = 直接攤牌(跳過動畫鈕自己會處理;攤牌以後點的是卡片) */
  tapShow(e) {
    const s = this.show;
    if (!s || (e && e.target && e.target.closest && e.target.closest('.cg-skip'))) return;
    if (s.step === 'pack') this.cut();
    else if (s.step === 'beam') this.land();
  },
  stopShow() {
    const s = this.show;
    if (!s) return;
    s.timers.forEach(clearTimeout); s.timers = [];
    if (s.raf) cancelAnimationFrame(s.raf);
    if (s.fx) cancelAnimationFrame(s.fx);
    s.raf = 0; s.fx = 0;
  },
  /* 一把火花(DOM 小點,只在撕口與翻牌時用;數量看畫質) */
  sparks(x0, y0, n, col, spread) {
    const L = this.show && this.show.L;
    if (!L || !n) return;
    for (let i = 0; i < n; i++) {
      const b = document.createElement('i');
      b.className = 'cg-spark';
      const a = spread ? Math.random() * Math.PI * 2 : -Math.PI * (0.15 + 0.7 * Math.random()), d = 50 + Math.random() * (spread || 120);
      b.style.cssText = `left:${x0}px;top:${y0}px;--sx:${(Math.cos(a) * d).toFixed(0)}px;--sy:${(Math.sin(a) * d).toFixed(0)}px${col ? `;--sc:${col}` : ''}`;
      L.appendChild(b);
      setTimeout(() => b.remove(), 850);
    }
  },
  burst(wrap) {
    const r = wrap.getBoundingClientRect();
    this.sparks(r.left + r.width / 2, r.top + r.height * 0.1, this.show.q.burst);
  },
  /* 光束的顏色從 CSS 拿(--cg-glow-*),神話與隱藏是赤金虹光:在紅與金之間流動 */
  glow(tier) { return getComputedStyle(this.show.L).getPropertyValue('--cg-glow-' + tier.toLowerCase()).trim(); },
  beam(wrap, still) {
    const s = this.show;
    if (!s || (s.step !== 'cut' && s.step !== 'pack')) return;
    s.step = 'beam';
    if (s.film) {
      try { this.filmRun(s, !!still); return; } catch (e) { s.cine = null; s.film = false; s.L.querySelector('.cg-show').classList.remove('is-film'); }
    }
    if (s.world) {
      try { this.cineRun(s, wrap); return; } catch (e) { s.cine = null; s.world = false; }   // 演不出來就回到光束
    }
    try { this.beamRun(s, wrap); } catch (e) { this.land(); }   // 畫不出來就直接攤牌,不能停在這裡
  },
  /* 3.92.0 星藏 24 個月演出(09h-cards-film.js):分鏡腳本移植,揭曉時交回這裡的正式攤牌 */
  filmRun(s, still) {
    const top = Math.min(s.best, 4), base = s.best === 0 ? 0 : 1;
    const chain = []; for (let k = base; k <= Math.max(base, top); k++) chain.push(k);
    const cols = chain.map(k => this.glow(CARD_TIER_ORDER[k]));
    const allCols = CARD_TIER_ORDER.map(t => this.glow(t));
    const stage = s.L.querySelector('.cg-show');
    s.cine = CardFilm.play({
      layer: stage, pack: s.pack, best: s.best, count: s.cards.length, chain, cols, allCols, gfx: this.filmGfx(), why: this.filmWhy(), still, cover: this.coverArt(s.pack),
      speed: this.benchMode && this.benchMode.speed || 1, noAuto: !!(this.benchMode && this.benchMode.noAuto),
      onStep: i => {
        if (this.show !== s) return;
        s.L.style.setProperty('--cg-glow', cols[i]);
        this.quake();
      },
      onCue: k => { if (this.show === s && this.benchMode && typeof CardBench !== 'undefined' && CardBench.cue) CardBench.cue(k, s.cine); },
      onLand: () => { if (this.show === s) this.land(); }
    });
    stage.classList.add('is-world');
  },
  /* 卡包封面卡圖 { no, src }:抽卡頁現在亮的那一張(開包前後同一張圖);還沒讀到就拿別張,都沒有就等它讀到(src 是 Promise) */
  coverArt(pack) {
    const now = this.PACK_SHOW[(this._showAt || 0) % this.PACK_SHOW.length];
    for (const no of [now, '030', ...this.PACK_SHOW]) { const src = CardApi.artNow.get(`${pack}/${no}`); if (src) return { no, src }; }
    return { no: now, src: CardApi.art(pack, now, '', (this.info[pack] && this.info[pack].ver) || 1) };
  },
  /* 3.81.0 電影式開包(09e-cards-cine.js):進入主題世界 → 穿越 → 能量聚集 → 稀有度一階一階升 → 爆發 → 發牌。
     演完以後畫布不收掉,變成攤牌、特寫、總覽的背景(待機:場景暗下來、主題粒子慢慢飄) */
  cineRun(s, wrap) {
    const top = Math.min(s.best, 4), base = s.best === 0 ? 0 : 1;
    const chain = []; for (let k = base; k <= Math.max(base, top); k++) chain.push(k);
    const cols = chain.map(k => this.glow(CARD_TIER_ORDER[k]));
    const allCols = CARD_TIER_ORDER.map(t => this.glow(t));
    const stage = s.L.querySelector('.cg-show');
    s.cine = CardCine.play({
      layer: stage, pack: s.pack, best: s.best, count: s.cards.length, chain, cols, allCols, gfx: s.gfx,
      onStep: i => {
        if (this.show !== s) return;
        s.L.style.setProperty('--cg-glow', cols[i]);
        this.quake();
      },
      onCue: k => { if (this.show === s && typeof CardAudio !== 'undefined' && CardAudio.cue) CardAudio.cue(s.pack, k); },
      onLand: () => { if (this.show === s) this.land(); }
    });
    wrap.classList.add('is-out');
    stage.classList.add('is-world');
  },
  beamRun(s, wrap) {
    const cv = s.L.querySelector('.cg-sky');
    let dpr = Math.min(s.q.dpr, devicePixelRatio || 1);
    let W = cv.clientWidth, H = cv.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    const g = cv.getContext('2d');
    if (!g) { this.land(); return; }       // 記憶體不夠時 iPad 會給 null
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const r = wrap.getBoundingClientRect();
    let x = r.left + r.width / 2, y0 = r.top + r.height * 0.08;
    /* 3.18.2 轉向:演出中轉了方向,畫布跟著換大小,光束照比例搬到新的位置 */
    const refit = () => {
      const w2 = cv.clientWidth, h2 = cv.clientHeight;
      if (!w2 || !h2 || (w2 === W && h2 === H)) return;
      if (W && H) { x = x / W * w2; y0 = y0 / H * h2; }
      W = w2; H = h2;
      cv.width = W * dpr; cv.height = H * dpr;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    wrap.classList.add('is-out');                                   // 反作用力:卡包沉出畫面
    const top = Math.min(s.best, 4);                                // 隱藏卡的光束跟神話一樣
    const base = s.best === 0 ? 0 : 1;
    const chain = []; for (let k = base; k <= Math.max(base, top); k++) chain.push(k);
    const cols = chain.map(k => this.glow(CARD_TIER_ORDER[k]));
    const STAGE = this.SHOW_STAGE, DUR = STAGE * chain.length;
    const colorOf = (i, now) => CARD_TIER_ORDER[chain[i]] === 'UR'
      ? `hsl(${(10 + 30 * (0.5 + 0.5 * Math.sin(now / 120))).toFixed(0)},100%,62%)` : cols[i];
    let lines = Array.from({ length: s.q.lines }, () => ({ a: Math.random() * Math.PI * 2, d: Math.random(), v: 0.6 + Math.random() * 1.4 }));
    const rings = [];
    let vt = 0, last = performance.now(), fired = 0, hold = 0, shown = -1, frames = 0, spent = 0;
    const tick = now => { try { frame(now); } catch (e) { s.raf = 0; this.land(); } };
    const frame = now => {
      if (this.show !== s || s.step !== 'beam') return;
      refit();
      let dt = Math.max(0, Math.min(40, now - last)); last = now;   // 第一幀的 now 可能比 last 早,負的會讓光束出錯
      /* 自動降級:前 20 幀平均太慢就降一檔(速度線變少、光暈不模糊、解析度變低) */
      if (frames < 20) {
        frames++; spent += dt;
        if (frames === 20 && spent / 20 > 28 && s.gfx !== 'low') {
          this.setGfx(s, s.gfx === 'high' ? 'mid' : 'low');
          lines = lines.slice(0, s.q.lines);
          dpr = Math.min(s.q.dpr, devicePixelRatio || 1); W = 0; refit();
        }
      }
      if (fired < chain.length - 1 && vt >= STAGE * (fired + 1)) {   // 升一階:頓一下 + 衝擊環 + 微震
        fired++;
        /* 要升到傳說以上的那一階頓久一點(玩家知道「還沒完」),衝擊環也多一圈 */
        const big = chain[fired] >= 3;
        hold = big ? 260 : 80; rings.push({ r: 10, a: 1 }); if (big) rings.push({ r: -40, a: 1 });
        this.quake();
      }
      if (hold > 0) { hold -= dt; dt = 0; }
      vt += dt;
      const p = Math.min(1, vt / DUR), idx = Math.min(chain.length - 1, Math.floor(vt / STAGE)), col = colorOf(idx, now);
      const head = y0 - (y0 + 80) * (1 - (1 - p) ** 3);
      g.clearRect(0, 0, W, H);
      g.lineCap = 'round';
      lines.forEach(Ln => {
        Ln.d += Ln.v * dt / 600; if (Ln.d > 1) Ln.d -= 1;
        const r0 = 40 + Ln.d * Math.max(W, H) * 0.7, r1 = r0 + 30 + Ln.d * 140;
        g.strokeStyle = col; g.globalAlpha = 0.12 + 0.45 * Ln.d; g.lineWidth = 1 + Ln.d * 2;
        g.beginPath(); g.moveTo(x + Math.cos(Ln.a) * r0, head + Math.sin(Ln.a) * r0); g.lineTo(x + Math.cos(Ln.a) * r1, head + Math.sin(Ln.a) * r1); g.stroke();
      });
      const grad = g.createLinearGradient(0, head, 0, y0);
      grad.addColorStop(0, col); grad.addColorStop(1, 'transparent');
      g.globalAlpha = 1; g.shadowColor = col; g.shadowBlur = s.q.blur;
      /* 省電畫質沒有模糊光暈:多畫一條寬的半透明當光暈 */
      if (!s.q.blur) { g.globalAlpha = 0.35; g.strokeStyle = grad; g.lineWidth = 60; g.beginPath(); g.moveTo(x, y0); g.lineTo(x, head); g.stroke(); g.globalAlpha = 1; }
      g.strokeStyle = grad; g.lineWidth = 26; g.beginPath(); g.moveTo(x, y0); g.lineTo(x, head); g.stroke();
      g.shadowBlur = s.q.blur ? 16 : 0; g.strokeStyle = 'white'; g.lineWidth = 6;
      g.beginPath(); g.moveTo(x, Math.min(y0, head + (y0 - head) * 0.7)); g.lineTo(x, head); g.stroke();
      g.fillStyle = 'white'; g.beginPath(); g.arc(x, head, 12, 0, 7); g.fill();
      g.shadowBlur = 0;
      rings.forEach(R => {
        const k = (dt || 16) / 16;
        R.r += 18 * k; R.a -= 0.025 * k;
        if (R.a <= 0 || R.r <= 0) return;
        g.globalAlpha = R.a; g.strokeStyle = col; g.lineWidth = 4; g.beginPath(); g.arc(x, head, R.r, 0, 7); g.stroke();
      });
      g.globalAlpha = 1;
      if (idx !== shown) { shown = idx; s.L.style.setProperty('--cg-glow', cols[idx] || this.glow(CARD_TIER_ORDER[chain[idx]])); }
      if (p < 1) { s.raf = requestAnimationFrame(tick); return; }
      s.raf = 0;
      this.land();
    };
    s.raf = requestAnimationFrame(tick);
  },
  quake() {
    const L = this.layer;
    if (!L) return;
    L.classList.remove('is-quake'); void L.offsetWidth; L.classList.add('is-quake');
  },
  flash(L) {
    const f = L.querySelector('.cg-flash');
    f.classList.remove('is-on'); void f.offsetWidth; f.classList.add('is-on');
  },
  clearSky(L) {
    const cv = L.querySelector('.cg-sky'), g = cv && cv.getContext && cv.getContext('2d');
    if (g) { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); }
  },
  /* 光束演完(或被點掉、保險計時到了)→ 閃白 → 發牌。只會跑一次 */
  land() {
    const s = this.show;
    if (!s || (s.step !== 'pack' && s.step !== 'cut' && s.step !== 'beam')) return;
    s.step = 'land';
    this.stopShow();
    if (s.cine) s.cine.skip();
    const pack = s.L.querySelector('.cg-show-pack');
    if (pack) pack.classList.add('is-out');
    this.clearSky(s.L);
    s.L.style.setProperty('--cg-glow', this.glow(CARD_TIER_ORDER[s.best]));
    this.flash(s.L);
    s.timers.push(setTimeout(() => { if (this.show === s && s.step === 'land') this.deal(); }, 240));
  },
  /* 發牌:蓋著的卡從畫面中間飛到桌上排好 */
  deal() {
    const s = this.show;
    s.step = 'spread';
    const L = s.L, sum = L.querySelector('.cg-summary');
    L.querySelector('.cg-show').classList.add('is-spread');
    sum.hidden = false;
    const cx = innerWidth / 2, cy = innerHeight / 2;
    sum.querySelectorAll('.cg-res').forEach(b => {
      const r = b.getBoundingClientRect();
      b.style.setProperty('--dx', (cx - r.left - r.width / 2).toFixed(0) + 'px');
      b.style.setProperty('--dy', (cy - r.top - r.height / 2).toFixed(0) + 'px');
      b.classList.add('is-deal');
    });
    const first = sum.querySelector('.cg-res');
    if (first) first.focus({ preventScroll: true });
  },
  /* 點一張蓋著的卡:普通、稀有原地翻;史詩以上進特寫。翻開的卡再點 = 拿起來看 */
  tapCard(i) {
    const s = this.show;
    if (!s || s.step === 'summary' || !s.step) { this.viewResult(i); return; }
    if (s.step !== 'spread') return;
    if (s.up[i]) { this.viewResult(i); return; }
    if (this.rankOf(s.cards[i].tier) >= 2) { this.closeUp(i); return; }
    this.flipCard(i);
    this.checkDone();
  },
  /* 原地翻一張(quiet:特寫看完回來、跳過時,不再噴火花) */
  flipCard(i, quiet) {
    const s = this.show;
    if (!s || s.up[i]) return;
    s.up[i] = true;
    const b = s.L.querySelector(`.cg-res[data-i="${i}"]`);
    if (!b) return;
    b.classList.remove('is-down');
    if (quiet) b.classList.add('is-quiet');    // 特寫看完回來、跳過:直接是正面,不再轉一次(轉的途中正面會朝背後)
    b.classList.add('is-up');
    b.setAttribute('aria-label', '拿起來看 ' + (b.dataset.name || ''));
    if (quiet) return;
    const r = b.getBoundingClientRect(), k = this.rankOf(s.cards[i].tier);
    this.sparks(r.left + r.width / 2, r.top + r.height / 2, k >= 1 ? s.q.sparks : Math.ceil(s.q.sparks / 3),
      this.glow(s.cards[i].tier), r.width * 0.9);
  },
  /* 全部翻開:普通、稀有一口氣翻(一張隔 90ms),史詩以上排隊一張一張特寫 */
  flipAll() {
    const s = this.show;
    if (!s || s.step !== 'spread') return;
    const low = s.order.filter(i => !s.up[i] && this.rankOf(s.cards[i].tier) < 2);
    s.queue = s.order.filter(i => !s.up[i] && this.rankOf(s.cards[i].tier) >= 2);
    const btn = s.L.querySelector('#cgFlipAll'); if (btn) btn.disabled = true;
    low.forEach((i, k) => s.timers.push(setTimeout(() => { if (this.show === s) this.flipCard(i); }, k * 90)));
    s.timers.push(setTimeout(() => {
      if (this.show !== s || s.step !== 'spread') return;
      if (s.queue.length) this.closeUp(s.queue.shift()); else this.checkDone();
    }, low.length * 90 + (low.length ? 260 : 0)));
  },
  /* 全部翻開了 → 總覽 */
  checkDone() {
    const s = this.show;
    if (s && s.up.every(Boolean)) s.timers.push(setTimeout(() => { if (this.show === s && s.step === 'spread') this.endShow(); }, 420));
  },
  /* 史詩以上的特寫 */
  closeUp(i) {
    const s = this.show;
    s.cur = i;
    this.showCard();
  },
  showCard() {
    const s = this.show;
    s.step = 'reveal';
    const i = s.cur != null ? s.cur : s.order[s.at];
    const c = s.cards[i], x = CardCodes.split(c.code), k = this.rankOf(c.tier), hi = k >= 2;
    const stars = CARD_TIERS[c.tier].stars || 5;
    const rv = s.L.querySelector('.cg-reveal');
    rv.hidden = false;
    /* 神話、隱藏:先一片黑、一道光從中間裂開(像原神、崩鐵的最高等級)才看到剪影。
       隱藏卡一開始假裝是神話(光、卡背、特寫的字都一樣),亮起來那一下才「訊號干擾」變成隱藏 */
    const myth = k >= 4, fake = c.tier === 'H', shown = fake ? 'UR' : c.tier;
    rv.className = `cg-reveal t-${c.tier}${hi ? ' is-hi is-dark' : ''}${k >= 3 ? ' is-top' : ''}${myth ? ' is-myth' : ''}`;
    rv.style.setProperty('--cg-glow', this.glow(shown));
    const left = s.up.filter(u => !u).length;
    rv.innerHTML = `<div class="cg-rays" aria-hidden="true"></div>
      <span class="cg-rv-big" aria-hidden="true">${CARD_TIERS[shown].name}</span>
      <div class="cg-rv-card">
        ${hi ? '<i class="cg-pillar" aria-hidden="true"></i><i class="cg-halo" aria-hidden="true"></i>' : ''}
        ${c.isNew ? '' : '<i class="cg-stack is-2" aria-hidden="true"></i><i class="cg-stack" aria-hidden="true"></i>'}
        ${this.cardHtml(x.pack, x.no, { big: true })}
      </div>
      <div class="cg-rv-info">
        <span class="cg-rv-badge">${CARD_TIERS[shown].name}</span>
        <span class="cg-rv-stars" aria-label="${stars} 顆星">${Array.from({ length: stars }, (_, n) => `<i style="--k:${n}">★</i>`).join('')}</span>
        <strong class="cg-rv-name">${escapeHtml(this.cardName(x.pack, x.no))}</strong>
        ${c.isNew ? '<span class="cg-rv-new">NEW 第一次拿到</span>' : `<span class="cg-rv-dup">重複 · 現在有 ${this.count(c.code)} 張</span>`}
      </div>
      <p class="cg-rv-hint">${left > 1 ? `還有 ${left - 1} 張蓋著 · ` : ''}點一下或按空白鍵繼續</p>
      ${myth ? '<i class="cg-rift" aria-hidden="true"></i>' : ''}`;
    this.hydrate(rv);
    s.lit = !hi;
    if (hi) s.timers.push(setTimeout(() => this.light(), myth ? 950 : k >= 3 ? 520 : 350));   // 等級越高,剪影停越久
  },
  light() {
    const s = this.show;
    if (!s || s.lit) return;
    s.lit = true;
    const rv = s.L.querySelector('.cg-reveal'), i = s.cur != null ? s.cur : s.order[s.at], c = s.cards[i];
    rv.classList.remove('is-dark', 'is-myth');
    this.quake();
    if (s.cine) s.cine.pulse(c.tier);
    if (c.tier === 'H') {               // 假裝是神話的隱藏卡:訊號干擾一下,字和光換成隱藏
      rv.classList.add('is-glitch');
      s.timers.push(setTimeout(() => {
        if (this.show !== s || s.step !== 'reveal') return;
        rv.classList.remove('is-glitch');
        rv.style.setProperty('--cg-glow', this.glow('H'));
        rv.querySelectorAll('.cg-rv-badge, .cg-rv-big').forEach(e => { e.textContent = CARD_TIERS.H.name; });
      }, 300));
    }
    const sl = document.createElement('i'); sl.className = 'cg-slash'; sl.setAttribute('aria-hidden', 'true');
    rv.appendChild(sl); setTimeout(() => sl.remove(), 400);
    if (this.rankOf(c.tier) >= 3) {
      const ring = document.createElement('i'); ring.className = 'cg-ring-fx'; ring.setAttribute('aria-hidden', 'true');
      rv.querySelector('.cg-rv-card').appendChild(ring); setTimeout(() => ring.remove(), 720);
      this.embers(this.glow(c.tier), this.rankOf(c.tier) >= 4);
    }
  },
  /* 傳說以上亮起來:卡後面噴出一圈餘燼慢慢飄落(畫在同一張畫布;省電畫質沒有) */
  embers(col, big) {
    const s = this.show, n = Math.round(s.q.embers * (big ? 1 : 0.6));
    const cv = s.L.querySelector('.cg-sky'), g = n && cv && cv.getContext && cv.getContext('2d');
    if (!g) return;
    const dpr = Math.min(s.q.dpr, devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const card = s.L.querySelector('.cg-rv-card'), r = card ? card.getBoundingClientRect() : { left: W / 2, top: H / 2, width: 0, height: 0 };
    const x0 = r.left + r.width / 2, y0 = r.top + r.height / 2;
    const ps = Array.from({ length: n }, () => {
      const a = Math.random() * Math.PI * 2, v = 2 + Math.random() * (big ? 9 : 6);
      return { x: x0, y: y0, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2, r: 1.5 + Math.random() * 2.5, life: 1, gold: Math.random() < 0.4 };
    });
    let last = performance.now();
    const step = now => {
      if (this.show !== s || s.step !== 'reveal') { g.clearRect(0, 0, W, H); return; }
      const k = Math.max(0, Math.min(40, now - last)) / 16; last = now;
      g.clearRect(0, 0, W, H);
      let alive = 0;
      ps.forEach(p => {
        p.life -= 0.012 * k; if (p.life <= 0) return;
        alive++;
        p.vx *= 0.97 ** k; p.vy = p.vy * 0.97 ** k + 0.06 * k;
        p.x += p.vx * k; p.y += p.vy * k;
        g.globalAlpha = Math.min(1, p.life * 1.4);
        g.fillStyle = p.gold ? '#fff1c2' : col;
        g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill();
      });
      g.globalAlpha = 1;
      s.fx = alive ? requestAnimationFrame(step) : 0;
    };
    if (s.fx) cancelAnimationFrame(s.fx);
    s.fx = requestAnimationFrame(step);
  },
  /* 特寫裡點一下:剪影時 = 馬上亮;亮著 = 收起特寫,這張在桌上翻好;還有排隊的就下一張 */
  nextCard() {
    const s = this.show;
    if (!s || s.step !== 'reveal') return;
    if (!s.lit) { this.stopShow(); this.light(); return; }
    if (s.fx) { cancelAnimationFrame(s.fx); s.fx = 0; }
    this.clearSky(s.L);
    const i = s.cur != null ? s.cur : s.order[s.at];
    s.L.querySelector('.cg-reveal').hidden = true;
    s.step = 'spread';
    s.cur = null;
    this.flipCard(i, true);
    if (s.queue.length) { this.closeUp(s.queue.shift()); return; }
    const b = s.L.querySelector(`.cg-res[data-i="${i}"]`); if (b) b.focus({ preventScroll: true });
    this.checkDone();
  },
  /* 空白鍵 / Enter:等劃開 = 劃開;攤牌 = 翻下一張(低到高);特寫 = 繼續 */
  keyShow() {
    const s = this.show;
    if (!s) return false;
    if (s.step === 'pack') { this.cut(); return true; }
    if (s.step === 'reveal') { this.nextCard(); return true; }
    if (s.step === 'spread') {
      const i = s.order.find(j => !s.up[j]);
      if (i != null) this.tapCard(i);
      return true;
    }
    return false;
  },
  /* 跳過或全部翻完:總覽(同一排牌全部翻開) */
  endShow() {
    const s = this.show;
    if (!s || s.step === 'summary') return;
    this.stopShow();
    if (s.cine) s.cine.skip();
    s.step = 'summary';
    const L = s.L;
    const p = L.querySelector('.cg-show-pack'); if (p) p.remove();
    const show = L.querySelector('.cg-show');
    show.classList.remove('is-cutting'); show.classList.add('is-spread', 'is-done');
    /* 畫布拿不到(getContext 回 null)時,以前這一行丟錯,跳過動畫也跳不出去 */
    this.clearSky(L);
    L.style.setProperty('--cg-glow', this.glow(CARD_TIER_ORDER[s.best]));
    L.querySelector('.cg-reveal').hidden = true;
    L.querySelector('.cg-skip').hidden = true;
    s.cards.forEach((c, i) => this.flipCard(i, true));
    const sum = L.querySelector('.cg-summary');
    sum.querySelectorAll('.cg-res:not(.is-deal)').forEach(b => b.classList.add('is-deal'));   // 跳過時直接在自己的位置彈出來
    sum.hidden = false;
    sum.classList.remove('is-spread');
    sum.querySelectorAll('.cg-spread-foot, .cg-spread-note').forEach(e => { e.hidden = true; });
    sum.querySelectorAll('.cg-done-foot, .cg-done-note').forEach(e => { e.hidden = false; });
    const ok = L.querySelector('.cg-done-foot .btn-accent');
    if (ok) ok.focus();
  },
  viewResult(i) {
    const c = this.result && this.result.cards[i];
    if (c) this.view3d(c.code, { back: true });
  },
  again() {
    if (this.result && this.result.bench && typeof CardBench !== 'undefined') { CardBench.play(); return; }   // 驗收台:重播,不抽
    const n = this.result ? this.result.cards.length : 1;
    this.closeLayer();
    this.draw(n);
  },

  /* ----- 紀錄(3.81.0):抽卡紀錄與交易紀錄,伺服器只給自己的 ----- */
  logHtml() {
    if (!this._log && !this._logLoading) {
      this._logLoading = true;
      CardApi.history().then(h => { this._log = h; }).catch(e => { this._log = { err: e.message || '紀錄暫時拿不到' }; })
        .finally(() => { this._logLoading = false; if (this.view === 'log') this.redraw(); });
    }
    const h = this._log;
    if (!h) return '<div class="cg-loading">正在翻紀錄……</div>';
    if (h.err) return StudentApp.pageEmpty('📜', '紀錄暫時拿不到', h.err);
    const when = t => { const d = new Date(t); return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
    const tierOf = code => { const x = CardCodes.split(code); return x ? CardCodes.tierOf(x.no) : 'N'; };
    const chip = code => {
      const x = CardCodes.split(code); if (!x) return '';
      const t = tierOf(code);
      return `<button class="cg-log-card t-${t}" onclick="CardGame.view3d('${code}')" title="${escapeHtml(code)}">
        <i>${CARD_TIERS[t].name}</i>${escapeHtml(this.cardName(x.pack, x.no))}</button>`;
    };
    const pulls = (h.pulls || []).map(p => {
      const best = p.cards.reduce((a, c) => Math.max(a, this.rankOf(tierOf(c))), 0);
      const hi = p.cards.filter(c => this.rankOf(tierOf(c)) >= 2);
      return `<li class="cg-log-row t-${CARD_TIER_ORDER[best]}">
        <span class="cg-log-when">${when(p.at)}</span>
        <span class="cg-log-what"><b>${p.cards.length === 1 ? '單抽' : '十連抽'}</b> ${escapeHtml(this.packName(p.pack))} · 花 ${p.cost} 點</span>
        <span class="cg-log-cards">${(hi.length ? hi : p.cards.slice(0, 3)).map(chip).join('')}${p.cards.length > hi.length && hi.length ? `<small>+ ${p.cards.length - hi.length} 張普通、稀有</small>` : ''}</span>
      </li>`;
    }).join('');
    const KIND = { buyback: '賣給系統', sale: '販售', trade: '交換', auction: '拍賣' };
    const deals = (h.deals || []).map(d => {
      const mine = d.side === 'a';
      const what = d.kind === 'buyback' ? `賣出 ${d.n} 張,拿到 ${d.price * d.n} 點`
        : d.kind === 'trade' ? (mine ? '換出左邊這張,拿到右邊' : '拿到左邊這張,換出右邊') : d.kind === 'sale' || d.kind === 'auction'
        ? (mine ? `賣出,拿到 ${d.price} 點` : `買到,花 ${d.price} 點`) : '';
      return `<li class="cg-log-row${d.revoked ? ' is-revoked' : ''}">
        <span class="cg-log-when">${when(d.at)}</span>
        <span class="cg-log-what"><b>${KIND[d.kind] || d.kind}</b> ${what}${d.revoked ? ' · 老師撤銷了' : ''}</span>
        <span class="cg-log-cards">${chip(d.card)}${d.card2 ? chip(d.card2) : ''}</span>
      </li>`;
    }).join('');
    return `<div class="cg-log">
      <section><h3 class="cg-sec-title">抽卡紀錄 <small>最近 30 次</small></h3>
        ${pulls ? `<ol class="cg-log-list">${pulls}</ol>` : '<p class="cg-note">還沒有抽過卡。</p>'}</section>
      <section><h3 class="cg-sec-title">交易紀錄 <small>收購、販售、交換、拍賣</small></h3>
        ${deals ? `<ol class="cg-log-list">${deals}</ol>` : '<p class="cg-note">還沒有交易過。</p>'}</section>
    </div>`;
  },

  /* ----- 設定(3.81.0,右上角 ⚙):畫質、抽卡動畫、聲音。只記在這台裝置 ----- */
  openSettings() {
    const a = this.animMode();
    const K = typeof SoundKit !== 'undefined' ? SoundKit : null, c = K ? K.cfg() : null;
    const seg = (name, cur, opts) => `<div class="cg-seg" role="radiogroup" aria-label="${name}">${opts.map(([v, label, sub]) =>
      `<button role="radio" aria-checked="${cur === v}" class="${cur === v ? 'is-on' : ''}" onclick="CardGame.setPref('${name}','${v}')"><strong>${label}</strong>${sub ? `<small>${sub}</small>` : ''}</button>`).join('')}</div>`;
    const vol = (kind, label, val) => `<label class="cg-vol"><span>${label}</span>
      <input type="range" min="0" max="100" step="5" value="${Math.round(val * 100)}" ${c && c.on ? '' : 'disabled'}
        oninput="typeof ArcAudio!=='undefined'&&ArcAudio.setVol('${kind}', this.value);this.nextElementSibling.textContent=this.value">
      <output>${Math.round(val * 100)}</output></label>`;
    this.openLayer(`<div class="cg-modal cg-settings" role="dialog" aria-modal="true" aria-label="卡牌收藏設定">
      <h3>設定</h3>
      <p class="cg-note">只記在這一台裝置上。畫面會照這台裝置跑得動的程度自動調整。</p>
      <h4>抽卡動畫</h4>
      ${seg('anim', a, [['full', '完整演出', '當月主題'], ['short', '精簡', '靜態場景'], ['off', '直接看結果', '']])}
      <h4>聲音</h4>
      ${K ? `<button class="cg-sw ${c.on ? 'is-on' : ''}" role="switch" aria-checked="${!!c.on}" onclick="CardGame.setPref('sound')">
          <i aria-hidden="true"></i><span>聲音${c.on ? '開著' : '關著'}</span></button>
        ${vol('music', '背景音樂', c.music)}${vol('sfx', '音效', c.sfx)}` : '<p class="cg-note">這台裝置的瀏覽器放不出聲音。</p>'}
      <div class="cg-ask-foot"><button class="btn btn-accent" onclick="CardGame.closeLayer()">好了</button></div>
    </div>`);
  },
  setPref(name, v) {
    try {
      if (name === 'gfx') { if (v === 'auto') localStorage.removeItem('arc-gfx'); else localStorage.setItem('arc-gfx', v); }
      if (name === 'anim') localStorage.setItem('cg-anim', v);
    } catch (e) { /* 無痕模式:這次有效就好 */ }
    if (name === 'sound' && typeof CardAudio !== 'undefined') CardAudio.toggle();
    this.openSettings();
  },

  /* ----- 圖鑑 ----- */
  bookHtml() {
    const packs = this.knownPacks();
    if (!packs.length) return StudentApp.pageEmpty('📖', '圖鑑還是空的', '去「抽卡」抽第一張卡吧。');
    const all = this.bookPack === '*';
    const code = all ? packs[0] : packs.includes(this.bookPack) ? this.bookPack : packs[0];
    const scope = all ? packs : [code];
    scope.forEach(p => { if (!this.info[p]) this.loadInfo(p).then(() => this.redraw()); });
    const own = this.owned();
    const nos = CardCodes.all();
    const got = nos.filter(n => n !== 'X' && own[`${code}-${n}`]).length;
    const hidden = !!own[`${code}-X`];
    const pct = Math.round(got / 30 * 100);
    const byTier = CARD_TIER_ORDER.filter(t => t !== 'H').map(t => {
      const list = nos.filter(n => CardCodes.tierOf(n) === t);
      return `<span class="cg-book-tier t-${t}">${CARD_TIERS[t].name} ${list.filter(n => own[`${code}-${n}`]).length}/${list.length}</span>`;
    }).join('');
    /* 3.82.0 搜尋、篩選、排序:先把範圍內每一張卡列出來,再照條件挑 */
    const f = this.fltOf('book', { own: '', sort: 'no' });
    const rows = [];
    scope.forEach(p => nos.forEach(no => {
      const c = `${p}-${no}`;
      rows.push({ code: c, pack: p, no, tier: CardCodes.tierOf(no), n: own[c] || 0, hideName: no === 'X' && !own[c] });
    }));
    const ownOk = o => !f.own || (f.own === 'have' ? o.n > 0 : f.own === 'miss' ? !o.n : o.n > 1);
    const base = rows.filter(o => this.fltMatch('book', o, { tier: true }));
    const shown = this.fltSort('book', base.filter(o => ownOk(o) && (!f.tier || o.tier === f.tier)));
    const ownChips = [['', '全部', base.length], ['have', '已收集', base.filter(o => o.n).length],
      ['miss', '還沒有', base.filter(o => !o.n).length], ['dup', '重複', base.filter(o => o.n > 1).length]];
    const slot = o => {
      const inner = this.cardHtml(o.pack, o.no, { missing: !o.n, count: o.n, locked: this.lockedOf(o.code) });
      return o.n ? `<button class="cg-slot" onclick="CardGame.view3d('${o.code}')"
                     aria-label="看 ${escapeHtml(this.cardName(o.pack, o.no))}">${inner}</button>`
               : `<div class="cg-slot is-empty" aria-label="還沒有這張">${inner}</div>`;
    };
    const grid = !shown.length
      ? StudentApp.pageEmpty('🔍', '沒有符合的卡', '換個字找找看,或按「清除」看全部。')
      : all ? scope.map(p => {
          const list = shown.filter(o => o.pack === p);
          return list.length ? `<section class="cg-book-sec"><h3>${escapeHtml(p)} ${escapeHtml(this.packName(p))}<small>${list.length} 張</small></h3>
            <div class="cg-book-grid">${list.map(slot).join('')}</div></section>` : '';
        }).join('')
      : `<div class="cg-book-grid">${shown.map(slot).join('')}</div>`;
    return `
      <div class="cg-book-head">
        <label class="cg-book-pick">
          <span>卡包</span>
          <select onchange="CardGame.pickBook(this.value)">
            ${packs.map(p => `<option value="${p}" ${!all && p === code ? 'selected' : ''}>${p} ${escapeHtml(this.packName(p))}</option>`).join('')}
            ${packs.length > 1 ? `<option value="*" ${all ? 'selected' : ''}>全部卡包(${packs.length} 包)</option>` : ''}
          </select>
        </label>
        ${all ? `<div class="cg-book-prog"><div><strong>全部卡包</strong>
            <div class="cg-book-tiers"><span class="cg-book-tier">已收集 ${rows.filter(o => o.n && o.no !== 'X').length} / ${packs.length * 30}</span></div></div></div>`
        : `<div class="cg-book-prog">
          <span class="cg-ring" style="--p:${pct}" role="img" aria-label="已收集 ${got} / 30"><b>${got}</b><small>/ 30</small></span>
          <div>
            <strong>${escapeHtml(this.packName(code))}</strong>
            <div class="cg-book-tiers">${byTier}<span class="cg-book-tier t-H">隱藏 ${hidden ? '1' : '0'}/1</span></div>
          </div>
        </div>`}
      </div>
      ${this.filterBar('book', {
        chips: ownChips, chipKey: 'own',
        tiers: CARD_TIER_ORDER.map(t => [t, base.filter(o => o.tier === t).length]),
        sorts: [['no', '照卡號'], ['rare', '稀有的在前'], ['count', '張數多的在前']],
        shown: shown.length, total: rows.length
      })}
      ${grid}`;
  },
  pickBook(code) { this.bookPack = code; this.redraw(); },

  /* ----- 搜尋與篩選(3.82.0,圖鑑與卡牌商店共用) -----
     每個清單一份條件:q 搜尋字、tier 稀有度、own(圖鑑:已收集／還沒有／重複)、sort 排序。
     打字時等 0.18 秒再重畫,重畫完把游標放回搜尋框。條件只記在這次打開的畫面,不存起來。 */
  flt: {},
  fltOf(key, def) { return this.flt[key] || (this.flt[key] = Object.assign({ q: '', tier: '', own: '', sort: '' }, def)); },
  setFlt(key, k, v) {
    const f = this.fltOf(key);
    f[k] = v;
    clearTimeout(this._fltT);
    if (k === 'q') { this._fltT = setTimeout(() => this.redrawKeep(`cgQ-${key}`), 180); return; }
    this.redrawKeep();
  },
  clearFlt(key) {
    const f = this.fltOf(key);
    f.q = ''; f.tier = ''; f.own = '';
    this.redrawKeep();
  },
  /* 重畫但留在原本捲到的位置;id 給了就把焦點和游標放回那個輸入框 */
  redrawKeep(id) {
    const main = document.querySelector('.cg-app .cg-main'), top = main ? main.scrollTop : 0;
    const el = id && document.getElementById(id), had = el && document.activeElement === el, pos = el ? el.selectionStart : 0;
    this.redraw();
    const m2 = document.querySelector('.cg-app .cg-main');
    if (m2) m2.scrollTop = top;
    const n = id && document.getElementById(id);
    if (n && had) { n.focus({ preventScroll: true }); try { n.setSelectionRange(pos, pos); } catch (e) { } }
  },
  /* o:{ code, pack, no, tier, hideName? }。opt.tier 為 true 時不看稀有度(讓稀有度按鈕上的數字算得出來) */
  fltMatch(key, o, opt) {
    const f = this.fltOf(key);
    if (!(opt && opt.tier) && f.tier && o.tier !== f.tier) return false;
    const q = (f.q || '').trim().toLowerCase();
    if (!q) return true;
    const name = o.hideName ? '' : this.cardName(o.pack, o.no);
    const hay = `${name} ${o.code} ${o.no} ${Number(o.no) || ''} ${this.packName(o.pack)} ${CARD_TIERS[o.tier].name}`.toLowerCase();
    return q.split(/\s+/).every(w => hay.includes(w));
  },
  /* 排序:no 卡號、rare 稀有的在前、count 張數多、cheap/dear 價錢、soon 快結束的在前、new 新上架的在前 */
  fltSort(key, list, get) {
    const f = this.fltOf(key), g = get || (o => o);
    const rank = o => CARD_TIER_ORDER.indexOf(g(o).tier);
    const by = {
      no: (a, b) => g(a).code.localeCompare(g(b).code),
      rare: (a, b) => rank(b) - rank(a) || g(a).code.localeCompare(g(b).code),
      count: (a, b) => (g(b).n || 0) - (g(a).n || 0) || g(a).code.localeCompare(g(b).code),
      cheap: (a, b) => (g(a).price || 0) - (g(b).price || 0),
      dear: (a, b) => (g(b).price || 0) - (g(a).price || 0),
      soon: (a, b) => (g(a).ends || 0) - (g(b).ends || 0),
      new: (a, b) => (g(b).at || 0) - (g(a).at || 0)
    }[f.sort];
    return by ? list.slice().sort(by) : list;
  },
  /* 篩選列:搜尋框、稀有度按鈕(附張數)、另一組按鈕(圖鑑的已收集…)、排序、顯示幾張、清除 */
  filterBar(key, o) {
    const f = this.fltOf(key);
    const chip = (k, v, label, n) => `<button class="cg-fchip ${f[k] === v ? 'is-on' : ''} ${v && k === 'tier' ? 't-' + v : ''}" aria-pressed="${f[k] === v}"
        ${n === 0 && f[k] !== v ? 'disabled' : ''} onclick="CardGame.setFlt('${key}', '${k}', '${v}')">${label}${n != null ? `<small>${n}</small>` : ''}</button>`;
    const active = f.q || f.tier || (o.chipKey && f[o.chipKey]);
    return `<div class="cg-filter" role="search">
      <label class="cg-search"><i aria-hidden="true"></i>
        <input id="cgQ-${key}" type="search" value="${escapeHtml(f.q || '')}" placeholder="${escapeHtml(o.placeholder || '找卡名、卡號')}"
          aria-label="搜尋卡片" autocomplete="off" oninput="CardGame.setFlt('${key}', 'q', this.value)"></label>
      ${o.chips ? `<div class="cg-fchips" role="group" aria-label="收集狀態">${o.chips.map(([v, l, n]) => chip(o.chipKey, v, l, n)).join('')}</div>` : ''}
      ${o.tiers ? `<div class="cg-fchips is-tiers" role="group" aria-label="稀有度">${chip('tier', '', '全部稀有度')}${o.tiers.map(([t, n]) => chip('tier', t, CARD_TIERS[t].name, n)).join('')}</div>` : ''}
      <div class="cg-filter-end">
        ${o.sorts ? `<label class="cg-sort"><span>排序</span><select onchange="CardGame.setFlt('${key}', 'sort', this.value)">
          ${o.sorts.map(([v, l]) => `<option value="${v}" ${f.sort === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>` : ''}
        <span class="cg-fcount" aria-live="polite">${o.shown} / ${o.total} 張</span>
        ${active ? `<button class="cg-fclear" onclick="CardGame.clearFlt('${key}')">清除</button>` : ''}
      </div>
    </div>`;
  },

  /* ----- 拿起來看:跟著滑鼠／手指傾斜,轉過某個角度換成第二型態 ----- */
  view3d(code, opt) {
    const x = CardCodes.split(code);
    if (!x) return;
    const tier = CardCodes.tierOf(x.no);
    const info = this.info[x.pack] || {};
    const forms = CardCodes.forms(tier, info.dual);
    const n = this.count(code);
    const meta = (info.cards || {})[x.no] || {};
    const viewing = { code, pack: x.pack, no: x.no, tier, forms, flip: false, forced: false, back: !!(opt && opt.back && this.layer) };
    const html = `
      <div class="cg-modal cg-viewer" role="dialog" aria-modal="true" aria-label="${escapeHtml(this.cardName(x.pack, x.no))}">
        <div class="cg-view-stage" id="cgStage">
          <div class="cg-view-card t-${tier}" id="cgViewCard">
            ${this.cardHtml(x.pack, x.no, { big: true })}
            <div class="cg-view-b" aria-hidden="true"></div>
            <i class="cg-foil" aria-hidden="true"></i><i class="cg-glare" aria-hidden="true"></i>
          </div>
        </div>
        <div class="cg-view-info">
          <span class="cg-card-tier t-${tier}">${CARD_TIERS[tier].name}</span>
          <h3>${escapeHtml(this.cardName(x.pack, x.no))}</h3>
          ${meta.zh ? `<p>${escapeHtml(meta.zh)}</p>` : ''}
          <p class="cg-view-meta">${escapeHtml(code)} · 有 ${n} 張</p>
          ${forms ? `<p class="cg-view-hint">${tier === 'SSR' ? '稍微傾斜' : tier === 'UR' ? '傾斜到一半' : '用力轉到很斜'}就會變成「${escapeHtml(forms[1])}」</p>
            <button class="btn btn-ghost" id="cgFormBtn" onclick="CardGame.toggleForm()">看「${escapeHtml(forms[1])}」</button>` : ''}
          <button class="btn btn-accent" onclick="CardGame.closeViewer()">關閉</button>
        </div>
      </div>`;
    if (viewing.back) {
      this.layer.insertAdjacentHTML('beforeend', `<div class="cg-sub">${html}</div>`);
    } else {
      this.openLayer(html);
    }
    this.viewing = viewing;     // openLayer 會清掉舊的,所以放在它後面
    const card = document.getElementById('cgViewCard');
    this.hydrate(card);
    if (forms) {
      CardApi.art(x.pack, x.no, 'b', info.ver).then(src => {
        const b = card && card.querySelector('.cg-view-b');
        if (b && src) b.innerHTML = `<img src="${src}" alt="">`;
        else if (b) b.innerHTML = `<span class="cg-view-b-ph">${escapeHtml(forms[1])}</span>`;
      });
    }
    this.bindTilt();
    const close = this.layer.querySelectorAll('.cg-viewer .btn-accent');
    if (close.length) close[close.length - 1].focus();
  },

  bindTilt() {
    const stage = document.getElementById('cgStage'), card = document.getElementById('cgViewCard');
    if (!stage || !card) return;
    const MAX = 30;
    const set = (rx, ry, mx, my) => {
      card.style.setProperty('--rx', rx.toFixed(2) + 'deg');
      card.style.setProperty('--ry', ry.toFixed(2) + 'deg');
      card.style.setProperty('--mx', (mx * 100).toFixed(1) + '%');
      card.style.setProperty('--my', (my * 100).toFixed(1) + '%');
      const v = this.viewing;
      if (!v || !v.forms || v.forced) return;
      const at = CardCodes.flipAt[v.tier];
      const ang = Math.max(Math.abs(rx), Math.abs(ry));
      this.setForm(ang >= at);
    };
    const move = e => {
      const r = stage.getBoundingClientRect();
      const mx = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
      const my = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
      set((0.5 - my) * 2 * MAX, (mx - 0.5) * 2 * MAX, mx, my);
    };
    stage.addEventListener('pointermove', move);
    stage.addEventListener('pointerdown', e => { move(e); });
    stage.addEventListener('pointerleave', () => set(0, 0, 0.5, 0.5));
    set(0, 0, 0.5, 0.5);
  },

  setForm(on) {
    const v = this.viewing, card = document.getElementById('cgViewCard');
    if (!v || !card || v.flip === on) return;
    v.flip = on;
    card.classList.toggle('is-b', on);
    const b = document.getElementById('cgFormBtn');
    if (b && v.forms) b.textContent = `看「${v.forms[on ? 0 : 1]}」`;
  },
  toggleForm() {
    const v = this.viewing;
    if (!v) return;
    v.forced = true;
    this.setForm(!v.flip);
    if (v.flip && this.show && this.show.cine && this.show.cine.form) { try { this.show.cine.form(); } catch (e) { /* 沒有覺醒音效 */ } }
  },

  closeViewer() {
    const sub = this.layer && this.layer.querySelector('.cg-sub');
    this.viewing = null;
    if (sub) { sub.remove(); const b = this.layer.querySelector('.cg-res'); if (b) b.focus(); return; }
    this.closeLayer();
  },

  /* ----- 浮層:放在 body 底下,學生端整頁重畫時不會被一起洗掉 ----- */
  openLayer(html) {
    this.closeLayer(true);
    const el = document.createElement('div');
    el.className = 'cg-layer';
    el.innerHTML = html;
    el.addEventListener('click', e => { if (e.target === el) this.closeLayer(); });
    document.body.appendChild(el);
    this.layer = el;
    if (!this._esc) {
      this._esc = e => {
        if (e.key !== 'Escape' || !this.layer) return;
        if (this.viewing) this.closeViewer();
        else if (this.show && this.show.step !== 'summary') this.endShow();
        else this.closeLayer();
      };
      document.addEventListener('keydown', this._esc);
      /* 抽卡演出:空白鍵或 Enter = 劃開封口 / 翻下一張 / 特寫繼續。
         攤牌時焦點在卡片或「全部翻開」上,讓按鈕自己處理(不然會翻兩張) */
      document.addEventListener('keydown', e => {
        const s = this.show;
        if (!s || !this.layer || this.viewing || (e.key !== ' ' && e.key !== 'Enter')) return;
        if (s.step === 'summary' || (s.step === 'spread' && e.target && e.target.closest && e.target.closest('button'))) return;
        if (this.keyShow()) e.preventDefault();
      });
    }
  },
  closeLayer(quiet) {
    /* 3.42.0:確認視窗用點外面或 Esc 關掉 = 取消(以前等答案的那一步會一直等下去) */
    if (this._confirm) { const c = this._confirm; this._confirm = null; c(false, true); }
    this.stopShow();
    if (this.show && this.show.cine) { try { this.show.cine.dispose(); } catch (e) { /* 已經收掉 */ } }
    this.show = null;
    if (this.layer) { this.layer.remove(); this.layer = null; }
    this.viewing = null;
    if (!quiet) {
      this.benchMode = null;
      this.result = null;
      this.redraw();
      const b = document.querySelector('.cg-draw-btn:not([disabled])');
      if (b) b.focus();
    }
  }
};

/* ---------- 接進遊戲大廳 ---------- */
ARC_GAMES.push({
  id: 'cards', name: '守護獸卡牌收藏', icon: '🃏',
  /* 伺服器還沒部署(CARDS_API 空的)就不上架;學生模擬裡照樣看得到(示範模式) */
  get ready() {
    return !!(typeof CARDS_API === 'string' && CARDS_API)
      || !!(typeof StudentApp !== 'undefined' && StudentApp.preview);
  },
  tags: ['收藏', '抽卡', '圖鑑'],
  /* 3.92.0 的「星藏 24 個月主題演出」子開關 3.93.3 拿掉了:卡牌收藏開著就用星藏(使用者 1/2) */
  blurb: '每個月一個新卡包,每包 30 張卡加一張隱藏卡。抽卡用可用積分,收集滿一整本圖鑑!',
  shelfNote: '開啟遊戲大廳的「守護獸卡牌收藏」。抽卡另外用可用積分(單抽、十連的價錢老師可以調)。',
  cover() {
    return `<div class="arc-cover is-cards" aria-hidden="true">
      <span class="cg-fan"><i class="t-SR"></i><i class="t-UR"></i><i class="t-SSR"></i></span>
    </div>`;
  },
  progress() {
    const n = CardGame.st ? Object.keys(CardGame.owned()).length : null;
    return n == null ? '每個月都有新卡包' : `已收集 ${n} 種卡`;
  },
  open() { CardGame.railOpen = false; StudentApp.arcadeGame = 'cards'; StudentApp.render(); },

  /* 老師端:遊戲設定裡多兩格(單抽、十連的價錢) */
  settingsHtml(c) {
    const k = Object.assign({ single: 5, ten: 45 }, c.cards || {});
    return `<div class="tg-live-row cg-set-row">
      <span style="flex:1 1 auto; min-width:0;">　└ 抽卡價錢</span>
      <label for="cgSingle">單抽</label>
      <input type="number" id="cgSingle" class="rule-editor-input" style="width:80px;" min="1" max="1000"
             value="${Number(k.single) || 5}" onchange="applyArcadeSettings()" />
      <label for="cgTen">十連</label>
      <input type="number" id="cgTen" class="rule-editor-input" style="width:80px;" min="1" max="10000"
             value="${Number(k.ten) || 45}" onchange="applyArcadeSettings()" />
      <span>點</span>
    </div>`;
  },
  applySettings(next) {
    const a = document.getElementById('cgSingle'), b = document.getElementById('cgTen');
    if (!a || !b) return;
    const clamp = (v, hi, d) => Math.max(1, Math.min(hi, parseInt(v, 10) || d));
    next.cards = { single: clamp(a.value, 1000, 5), ten: clamp(b.value, 10000, 45) };
  }
});

(function hookStudentApp() {
  const A = StudentApp;
  const tab = A.renderArcadeTab;
  A.renderArcadeTab = function () {
    if (this.arcadeGame === 'cards' && this.student && this.gameOwned('cards')
        && !(this.gameOff && this.gameOff('cards'))) {
      setTimeout(() => CardGame.hydrate(document.querySelector('.cg-app')), 0);
      return CardGame.html();
    }
    return tab.call(this);
  };
  /* 卡牌花掉、老師還沒入帳的點數,商店與遊戲大廳也要當成已經花掉 */
  const cost = A.pendingCost;
  A.pendingCost = function (cur) {
    const v = cost.call(this, cur);
    return cur === 'star' ? v : v + CardGame.unsyncedSpend();
  };
})();

/* ════════ 成就(3.42.0)════════
   卡牌收藏的 6 個成就(ARC_ACHIEVEMENTS 裡 game: 'cards' 的)跟遊戲大廳其他成就記在同一份存檔(ArcMeta.data.achievements)。
   看的是「現在擁有」的卡(伺服器 /v1/state 的 owned,count > 0),拿到一次就永久記住,之後賣掉也不會消失。
   示範模式、老師的學生模擬不算。只給徽章,不送星塵(dust: 0)。 */
const ArcAchCards = {
  ctx(st) {
    const kinds = new Set(), tiers = {}, per = {};
    ((st && st.owned) || []).forEach(o => {
      if (!o || !(o.count > 0)) return;
      const sp = CardCodes.split(o.card);
      if (!sp) return;
      kinds.add(o.card);
      tiers[CardCodes.tierOf(sp.no)] = 1;
      if (sp.no !== 'X') per[sp.pack] = (per[sp.pack] || 0) + 1;
    });
    return { kinds: kinds.size, tiers, bestSet: Object.values(per).reduce((a, n) => Math.max(a, n), 0),
      fullSets: Object.values(per).filter(n => n >= 30).length };
  },
  check(st) {
    try {
      if (!st || st.demo || (typeof StudentApp !== 'undefined' && StudentApp.preview)) return;
      if (typeof ArcMeta === 'undefined' || typeof ArcLobby === 'undefined') return;
      const run = () => {
        const got = ArcMeta.checkAch('cards', this.ctx(st));
        if (got.length && typeof toast === 'function') toast(`🏆 解鎖成就「${got.map(a => a.name).join('」「')}」`);
      };
      if (ArcLobby.ready()) run(); else ArcLobby.load().then(run).catch(() => {});
    } catch (e) { /* 成就出錯不影響抽卡 */ }
  }
};
