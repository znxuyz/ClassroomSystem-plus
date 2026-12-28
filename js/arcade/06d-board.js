/* ============================================
   遊戲大廳 → 排行榜(圖鑑鈕上面那一顆,12/18)
   四個榜:流派通過層數(分流派)、總通過層數、無傷通過波數、單次最高傷害(分流派)。
   · 單次最高傷害一定分流派排 —— 塔羅一下打很多段,放在一起比其他派永遠上不了榜。
   · 全校各班一起排(3.14.0 起;3.16.0 改由卡牌收藏的伺服器整理,使用者 12/21:「不要老師開著才更新」):
       主要來源:伺服器 GET /v1/arcade/board(cards-worker/src/arcade.js),全校每一列 { k 班級:學號, n 名字, cn 班級, … },
       名字和班級是伺服器從名冊查的,學生冒用不了。自己的成績用 ArcBoardApi.send 送上去(存檔時、打開排行榜時)。
       補位:同班的 classes/{班}/arcadeBoard/{uid}(還沒送過伺服器的同學也看得到);伺服器連不上時就只剩同班。
   · 學生模擬、單機:沒有全班的資料,只列自己。
   視窗沿用圖鑑的外框(.arc-home-modal / .arc-home-prep.is-dex),redraw() 的換法一樣。
============================================ */
Object.assign(ArcLobby, {
  board: null,            // 排行榜開著的話是哪一頁:school / total / clean / hit
  boardSchool: null,      // 流派通過層數、單次最高傷害看哪一派
  _boardRows: null,
  _serverBoard: null,     // 伺服器的全校名單(null = 沒讀到,只列同班)
  _boardAt: 0,
  _boardKey: null,
  _boardLoading: false,
  _boardFailed: false,

  BOARD_TABS: [
    ['school', '流派通過層數', '層'],
    ['total', '總通過層數', '層'],
    ['clean', '無傷通過波數', '波'],
    ['hit', '單次最高傷害', '']
  ],
  BOARD_SHOW: 20,         // 前幾名;自己不在裡面的話另外接在最後

  openBoard(k) {
    this.prep = null;
    this.codex = null;
    this.sstats = null;
    this.ctrlHelp = false;
    if (!this.board) this.boardSchool = null;
    this.board = k || this.board || 'school';
    this.loadBoard();
    this.redraw();
  },
  closeBoard() { this.board = null; this.redraw(); },
  setBoardSchool(id) { this.boardSchool = id; this.redraw(); },

  curBoardSchool() {
    const id = this.boardSchool || this.curSchool() || 'rune';
    return ARC_SCHOOLS.some(s => s.id === id) ? id : 'rune';
  },

  /* 這一班有沒有雲端的排行榜可以讀(學生模擬、單機都沒有) */
  boardClass() {
    const k = ArcMeta._key || {};
    return k.classId && typeof Cloud !== 'undefined' && Cloud.listArcadeBoard && !StudentApp.preview ? k.classId : null;
  },

  async loadBoard(force) {
    const cid = this.boardClass();
    if (!cid || this._boardLoading) return;
    if (!force && this._boardKey === cid && Date.now() - this._boardAt < 30000) return;
    this._boardLoading = true; this._boardFailed = false;
    try {
      const server = ArcBoardApi.on() ? (async () => {
        await ArcBoardApi.send(ArcStats.boardOf(ArcMeta.data), cid).catch(() => {});   // 自己先上榜
        return ArcBoardApi.list(cid);
      })().catch(e => { console.warn('[遊戲大廳] 全校排行榜讀不到,先列同班', e.code || e.message); return null; }) : null;
      const [rows, sv] = await Promise.all([Cloud.listArcadeBoard(cid).catch(() => null), server]);
      if (!rows && !sv) throw new Error('排行榜讀不到');
      this._boardRows = rows || [];
      this._serverBoard = sv && Array.isArray(sv.rows) ? sv.rows : null;
      this._boardKey = cid; this._boardAt = Date.now();
    } catch (e) {
      console.warn('[遊戲大廳] 排行榜讀不到', e.code || e.message);
      this._boardFailed = true;
    } finally { this._boardLoading = false; }
    if (this.board) this.redraw();
  },

  /* 名冊:學號 → 名字(只有同班) */
  boardNames() {
    const out = {};
    (StudentApp.allStudents || []).forEach(s => { if (s && s.id) out[s.id] = s.name || ''; });
    return out;
  },

  /* 每一列的 studentId 一律是「班級id:學號」,全校才不會撞號 */
  boardList() {
    const me = StudentApp.classInfo && StudentApp.classInfo.studentId;
    const mine = ArcStats.boardOf(ArcMeta.data);
    const cid = this.boardClass();
    if (!cid) {
      const list = ArcStats.rank(mine ? [Object.assign({ studentId: '_me' }, mine)] : [], this.board === 'school' ? 'floor' : this.board,
        this.curBoardSchool(), { _me: '我' });
      return { list, me: '_me' };
    }
    const myKey = cid + ':' + (me || '_me');
    const myCls = (StudentApp.classInfo && StudentApp.classInfo.className) || '';
    const rows = [], names = {}, cls = {};
    const add = (key, r, n, c) => {
      if (key === myKey || names[key] != null) return;
      rows.push({ studentId: key, total: r.total || 0, clean: r.clean || 0, sch: r.sch || {} });
      names[key] = n; cls[key] = c;
    };
    /* 伺服器的全校名單 */
    (this._serverBoard || []).forEach(r => { if (r && r.k && !r.me) add(r.k, r, r.n || '同學', r.cn || ''); });
    /* 同班還沒送過伺服器的同學(名字用同班名冊) */
    const roster = this.boardNames();
    (this._boardRows || []).forEach(r => {
      if (r && r.studentId && roster[r.studentId]) add(cid + ':' + r.studentId, r, roster[r.studentId], myCls);
    });
    /* 自己那一列用這台電腦上最新的數字 */
    if (mine) {
      rows.push(Object.assign({ studentId: myKey }, mine));
      names[myKey] = (StudentApp.student && StudentApp.student.name) || roster[me] || '我';
      cls[myKey] = myCls;
    }
    const k = this.board, sch = this.curBoardSchool();
    const list = ArcStats.rank(rows, k === 'school' ? 'floor' : k, sch, names);
    list.forEach(r => { r.cls = this._serverBoard ? cls[r.studentId] || '' : ''; });
    return { list, me: myKey };
  },

  boardKeyStr() { return 'board-' + this.board + (this.board === 'school' || this.board === 'hit' ? '-' + this.curBoardSchool() : ''); },

  boardBtnHtml() {
    return `<button class="arc-home-board-btn arc-home-dock-btn" style="--dock-i:2" onclick="ArcLobby.openBoard()" title="排行榜">
        <span class="arc-home-dock-ico"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M5 20V11h4v9M10 20V5h4v15M15 20v-7h4v7M3 20h18"
          fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
        <span class="arc-home-codex-text"><strong>排行榜</strong><small>全校各班</small></span>
      </button>`;
  },

  boardHtml() {
    const k = this.board, tab = this.BOARD_TABS.find(t => t[0] === k) || this.BOARD_TABS[0];
    const cloud = !!this.boardClass();
    const { list, me } = this.boardList();
    const top = list.slice(0, this.BOARD_SHOW);
    const myRow = list.find(r => r.studentId === me);
    if (myRow && !top.includes(myRow)) top.push(myRow);
    const unit = tab[2];
    const rows = top.map((r, i) => `
      ${i === this.BOARD_SHOW && myRow === r ? '<li class="arc-board-gap" aria-hidden="true">⋯</li>' : ''}
      <li class="arc-board-row ${r.studentId === me ? 'is-me' : ''} ${r.place <= 3 ? 'p' + r.place : ''}">
        <span class="arc-board-place">${r.place}</span>
        <span class="arc-board-name">${r.cls ? `<small class="arc-board-cls">${escapeHtml(r.cls)}</small>` : ''}${escapeHtml(r.name || '')}${r.studentId === me ? '<small>(你)</small>' : ''}</span>
        <b class="arc-board-v">${r.v.toLocaleString()}${unit ? `<small>${unit}</small>` : ''}</b>
      </li>`).join('');
    const chips = (k === 'school' || k === 'hit')
      ? this.dexChips(ARC_SCHOOLS.map(s => [s.id, `<span class="arc-dex-chip-ico">${ArcUI.schoolIcon(s)}</span>${escapeHtml(s.name)}`]),
                      this.curBoardSchool(), 'setBoardSchool')
      : '';
    const hint = {
      school: '用這個流派通關過幾層。',
      total: '塔已經通關到第幾層。',
      clean: '一波怪從出現到打完都沒有受傷,算一波。',
      hit: '一下打出的最高傷害。每個流派分開排,塔羅一招會打好幾段,每一段各算一下。'
    }[k] || '';
    const note = !cloud ? '這裡沒有全班的資料,只看得到你自己的。'
      : this._boardLoading && !this._boardRows ? '正在讀取…'
      : this._boardFailed ? '排行榜暫時讀不到,等一下再打開看看。'
      : !this._serverBoard ? '全校排行榜暫時連不上,先列同班同學。'
      : '全校各班一起排,打完一層、打開排行榜都會更新。';
    return `<div class="arc-home-modal" data-kind="board" onclick="if (event.target === this) ArcLobby.closeBoard()">
      <section class="arc-home-prep is-dex is-board" role="dialog" aria-modal="true" aria-label="排行榜">
        <div class="arc-home-prep-head">
          <strong class="arc-home-banner">排行榜</strong>
          <button class="arc-home-x" style="margin-left:auto" onclick="ArcLobby.closeBoard()" aria-label="關閉" title="關閉(Esc)">✕</button>
        </div>
        <div class="arc-home-tabs" role="tablist">${this.BOARD_TABS.map(([id, n]) =>
          `<button role="tab" aria-selected="${k === id}" class="${k === id ? 'is-on' : ''}"
                   onclick="ArcLobby.openBoard('${id}')">${n}</button>`).join('')}</div>
        <div class="arc-home-prep-body is-dex" data-key="${this.boardKeyStr()}">
          ${chips}
          <p class="arc-board-hint" onclick="this.classList.toggle('is-open')">${hint} <span>${note}</span></p>
          ${top.length ? `<ol class="arc-board">${rows}</ol>`
            : `<p class="arc-board-empty">${k === 'school' || k === 'hit' ? '這個流派' : ''}還沒有人上榜。</p>`}
        </div>
      </section>
    </div>`;
  }
});

/* ---------- 跟卡牌收藏的伺服器講話(全校排行榜,3.16.0) ----------
   用 CardApi(09-cards.js)的登入與網址;伺服器還沒部署(CARDS_API 空的)、學生模擬時不送。
   同樣的成績不重送(記在這台裝置上,換班、換帳號分開記)。 */
const ArcBoardApi = {
  LS: 'arcBoardSent',
  on() { return typeof CardApi !== 'undefined' && !!CardApi.base() && !StudentApp.preview && typeof fetch === 'function'; },
  key(cid) { return this.LS + ':' + cid + ':' + (((typeof Cloud !== 'undefined' && Cloud.uid) || '')); },
  async send(b, cid) {
    if (!this.on() || !b || !cid) return false;
    const sig = JSON.stringify(b);
    let last = null;
    try { last = localStorage.getItem(this.key(cid)); } catch (e) { /* 私密瀏覽 */ }
    if (last === sig) return false;
    await CardApi.req('/v1/arcade/board', Object.assign({ classId: cid }, b));
    try { localStorage.setItem(this.key(cid), sig); } catch (e) { /* 存不了下次再送一次也沒關係 */ }
    return true;
  },
  list(cid) { return CardApi.req('/v1/arcade/board?classId=' + encodeURIComponent(cid)); }
};
