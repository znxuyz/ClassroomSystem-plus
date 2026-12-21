/* ============================================
   遊戲大廳 → 排行榜(圖鑑鈕上面那一顆,12/18)
   四個榜:流派通過層數(分流派)、總通過層數、無傷通過波數、單次最高傷害(分流派)。
   · 單次最高傷害一定分流派排 —— 塔羅一下打很多段,放在一起比其他派永遠上不了榜。
   · 全校各班一起排(3.14.0,使用者 12/21:「所有班級互通,學生比較有動力」):
       同班:classes/{班}/arcadeBoard/{uid}(即時,30 秒重讀),名字用這一班的公開名冊對回來;
       別班:classes/{班}/arcadeStats/board(老師端 ArcBoardPub 每 15 分鐘整理,js/feature-arc-stats.js),
       班級名稱 + 全名(3.14.1,使用者 12/21 決定;3.14.0 時遮一個字)。
   · 學生模擬、單機:沒有全班的資料,只列自己。
   視窗沿用圖鑑的外框(.arc-home-modal / .arc-home-prep.is-dex),redraw() 的換法一樣。
============================================ */
Object.assign(ArcLobby, {
  board: null,            // 排行榜開著的話是哪一頁:school / total / clean / hit
  boardSchool: null,      // 流派通過層數、單次最高傷害看哪一派
  _boardRows: null,
  _schoolBoard: null,     // 別班的列(arcadeStats/board)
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
      const [rows, sb] = await Promise.all([
        Cloud.listArcadeBoard(cid),
        Cloud.loadArcadeSchoolBoard ? Cloud.loadArcadeSchoolBoard(cid).catch(() => null) : null
      ]);
      this._boardRows = rows;
      this._schoolBoard = sb;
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

  boardList() {
    const me = StudentApp.classInfo && StudentApp.classInfo.studentId;
    const mine = ArcStats.boardOf(ArcMeta.data);
    const cid = this.boardClass(), cloud = !!cid;
    let rows = cloud ? (this._boardRows || []).filter(r => r && r.studentId !== me) : [];
    /* 自己那一列用這台電腦上最新的數字(雲端那一份可能還沒寫上去) */
    if (mine) rows = rows.concat([Object.assign({ studentId: me || '_me' }, mine)]);
    const names = cloud ? this.boardNames() : null;
    if (names && me && !names[me]) names[me] = (StudentApp.student && StudentApp.student.name) || '我';
    /* 別班:老師端整理好的那一份,學號前面加班級代號才不會和同班撞號 */
    const cls = {};
    const sb = cloud && this._schoolBoard && Array.isArray(this._schoolBoard.rows) ? this._schoolBoard.rows : [];
    sb.forEach(r => {
      if (!r || !r.c) return;
      if (r.c === cid) { cls._mine = r.cn || cls._mine; return; }
      const key = r.c + ':' + r.s;
      rows.push({ studentId: key, total: r.total || 0, clean: r.clean || 0, sch: r.sch || {} });
      names[key] = r.n || '○';
      cls[key] = r.cn || '';
    });
    const k = this.board, sch = this.curBoardSchool();
    const list = ArcStats.rank(rows, k === 'school' ? 'floor' : k, sch, names || { [me || '_me']: '我' });
    list.forEach(r => { r.cls = cls[r.studentId] != null ? cls[r.studentId] : (sb.length ? cls._mine || '' : ''); });
    return { list, me: me || '_me' };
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
      : !this._schoolBoard ? '全校各班一起排;別班的成績老師開著系統時每 15 分鐘整理一次,現在還沒整理好,先列同班。'
      : '全校各班一起排。同班的成績即時更新,別班每 15 分鐘更新一次。';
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
          <p class="arc-board-hint">${hint} <span>${note}</span></p>
          ${top.length ? `<ol class="arc-board">${rows}</ol>`
            : `<p class="arc-board-empty">${k === 'school' || k === 'hit' ? '這個流派' : ''}還沒有人上榜。</p>`}
        </div>
      </section>
    </div>`;
  }
});
