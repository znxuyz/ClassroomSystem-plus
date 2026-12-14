/* ============================================
   蜂巢戰紀 — 連線與重播
   ────────────────────────────────────────────
   訂閱雲端的設定/事件/嘗試,變動時重新重播。
   這裡是唯一持有「目前這一局」狀態的地方。
============================================ */

/* ============================================
   監聽與重播
   ────────────────────────────────────────────
   老師端與學生端跑的是同一份重播,所以看到的地圖必然一致。
============================================ */

const TerritoryGame = {
  unsubConfig: null,
  unsubEvents: null,
  unsubAttempts: null,
  unsubFails: null,
  ticker: null,
  config: null,
  events: [],
  attempts: [],
  fails: {},        // { attemptId: 失手時間 } 答錯的當下就扣那一格
  shielded: new Set(),   // 被守護獸「護盾」罩住、不倒扣的那幾筆
  map: {},
  log: [],
  onUpdate: null,      // 學生端掛自己的重繪

  // classId 要能外傳:學生端不會設定 state.classId(那是老師端載入班級才有的),
  // 所以不能沿用 isCloudMode(),否則學生永遠收不到戰況、看不到蜂巢戰紀分頁。
  start(onUpdate, classId) {
    this.stop();
    const cid = classId || state.classId;
    if (!Cloud.ready || !Cloud.uid || !cid) return;
    this.onUpdate = onUpdate || null;

    this._cid = cid;

    this.unsubConfig = Cloud.watchTerritoryConfig(cid, c => {
      this.config = c;
      this.syncStreams();        // 設定決定了哪幾條流真的用得到
      this.rebuild();
    });
    this.syncStreams();

    // 戰役到期與階段開放都是「時間到了才發生」,沒有新事件也要重算
    this.ticker = setInterval(() => this.rebuild(), 1000);
  },

  /* 學生端:現在是不是真的在看蜂巢戰紀。
     老師端一律是 true —— 自動壓縮和失手補登都要靠他那一台。 */
  _live: false,

  /* 學生切到蜂巢戰紀才接戰況,切走就放掉。

     這是整個系統讀取量最大的一筆:原本學生一登入就訂,然後**一整天掛著**
     —— 他在看守護獸、做測驗、寫積木的時候,全班每答對一題,
     他那台都要付一次讀取。一個 30 人的班,一節課幾百題,
     光是「沒在看的人」就吃掉幾千次。

     切回去要重讀一次壓縮點之後的事件(最多 150 筆,見 COMPACT_AT),
     但那是一次性的,而且只有真的要看的人才付。 */
  setLive(on) {
    const want = !!on;
    if (want === this._live) return;
    this._live = want;
    this.syncStreams();
    if (want) this.rebuild();
  },

  /* ---------- 只訂閱真的用得到的資料流 ----------
     每一台裝置都會把整個集合抓下來,所以每多訂一條,
     讀取量就要乘上全班人數。一局打下來事件數以千計,
     訂了卻用不到的那幾條,一天就能吃掉整個免費額度。

     · 還沒開過局(沒有 config):什麼都不用訂
     · 學生沒在看蜂巢戰紀:戰況與失手紀錄都不用訂(見 setLive)
     · 沒開倒扣(預設就是 0):嘗試與失手紀錄在重播時會被整個丟掉
       (見 Territory.failedAttempts 的第一行),訂了純粹是浪費
     老師在遊戲中把倒扣打開,這裡就會補訂上去,所以功能不受影響。 */
  syncStreams() {
    const cid = this._cid;
    const hasGame = !!this.config;
    const needPenalty = hasGame && (this.config.wrongPenalty || 0) > 0;
    /* 壓縮點往前推時,已經訂好的那幾條要重接 —— 重接之後讀到的
       就只剩壓縮點之後那一小段,這正是壓縮省讀取量的地方。 */
    const since = hasGame ? (this.config.compactedAt || 0) : 0;
    if (since !== this._since) {
      this._since = since;
      ['unsubEvents', 'unsubAttempts', 'unsubFails'].forEach(k => {
        if (this[k]) { this[k](); this[k] = null; }
      });
      this.events = []; this.attempts = []; this.fails = {};
    }

    const watching = hasGame && (this.isTeacherSide() || this._live);

    this._stream('unsubEvents', watching,
      () => {
        this._seen = null;            // 重接之後第一包是舊事件,不能拿來對時
        return Cloud.watchTerritoryEvents(cid, list => {
          this.noteServerTime(list);
          this.events = list;
          this.rebuild();
        }, since);
      },
      () => { this.events = []; });

    /* 嘗試紀錄是所有集合裡最大的一份(每點開一題就一筆,換題、答對的
       也都算),而且只為了一件事存在:抓出「點開題目就把分頁關掉、
       想躲掉倒扣」的人。為了這件事讓全班每台裝置都抓一次整份,
       代價太高 —— 所以只有老師那一台訂,由老師那台把過期沒回報的
       補寫成一筆 tfails,學生端只要讀 tfails 就夠了。
       老師的畫面開著時行為完全一樣;沒開的時候那幾筆會晚一點才補上。 */
    this._stream('unsubAttempts', needPenalty && this.isTeacherSide(),
      () => Cloud.watchTerritoryAttempts(cid, list => { this.attempts = list; this.rebuild(); }, since),
      () => { this.attempts = []; });

    this._stream('unsubFails', needPenalty && (this.isTeacherSide() || this._live),
      () => Cloud.watchTerritoryFails(cid, m => { this.fails = m; this.rebuild(); }, since),
      () => { this.fails = {}; });
  },

  // 學生端會掛自己的重繪;沒掛的就是老師端
  isTeacherSide() { return !this.onUpdate; },

  _stream(key, want, attach, clear) {
    if (want && !this[key]) this[key] = attach();
    else if (!want && this[key]) { this[key](); this[key] = null; clear(); }
  },

  stop() {
    if (this.unsubConfig) { this.unsubConfig(); this.unsubConfig = null; }
    if (this.unsubEvents) { this.unsubEvents(); this.unsubEvents = null; }
    if (this.unsubAttempts) { this.unsubAttempts(); this.unsubAttempts = null; }
    if (this.unsubFails) { this.unsubFails(); this.unsubFails = null; }
    if (this.ticker) { clearInterval(this.ticker); this.ticker = null; }
    this._cid = null;
    this._since = undefined;
    this._lastCompact = 0;
    this.config = null;
    this.events = [];
    this.attempts = [];
    this.fails = {};
    this.shielded = new Set();
    this._written = new Set();
    this.map = {};
    /* 忘掉上一局的歸屬,否則下一局一開圖就整片在閃
       (「剛剛被搶下來」是靠和上一次比對認出來的) */
    resetMapAnimState();
  },

  /* ---------- 伺服器時間 ----------
     爭奪的 90 秒是用伺服器時間算的(事件的 at 由伺服器蓋章),
     但每台電腦自己的時鐘可能快或慢好幾十秒。用本機時間去判斷
     「爭奪結束了沒」,快的那台就會提早把爭奪收掉,分數看起來歸零。

     對時的方法:新事件一送到,它的伺服器時間減掉本機收到的時間,
     就是「伺服器比本機快多少」再扣掉網路延遲。延遲只會讓差值變小,
     所以取看過的最大值,就是最接近真實的估計。
     只算新進來的事件 —— 一連上時收到的那一包是早就寫好的舊事件,
     拿來算會差好幾分鐘。 */
  _offset: 0,
  _synced: false,
  _seen: null,

  now() { return Date.now() + this._offset; },

  noteServerTime(list) {
    const t = Date.now();
    if (!this._seen) {
      this._seen = new Set(list.map(e => e.id));
      return;
    }
    let best = null;
    list.forEach(e => {
      if (this._seen.has(e.id)) return;
      this._seen.add(e.id);
      const d = e.at - t;
      if (best === null || d > best) best = d;
    });
    if (best === null) return;
    // 第一個樣本直接採用;之後只往大的方向修(延遲只會讓估計偏小)
    if (!this._synced || best > this._offset) this._offset = best;
    this._synced = true;
  },

  rebuild() {
    if (!this.config) { this.map = {}; return; }
    const r = Territory.replay(this.config, this.events, this.now(), this.attempts,
                               this.fails, this.shielded);
    this.map = r.map;
    this.log = r.log;
    this.materializeFails();
    this.autoCompact();
    if (this.onUpdate) this.onUpdate();
    else renderTerritoryLive();
  },

  /* 把「過期又沒人回報」的嘗試補寫成一筆失手紀錄。
     只有老師那一台做 —— 做完之後學生不必再讀整份嘗試紀錄。
     寫過的記在本機,不會重複寫;寫失敗也不要緊,下一秒還會再試。 */
  _written: new Set(),

  materializeFails() {
    if (!this.isTeacherSide() || !this._cid) return;
    if (!this.config || (this.config.wrongPenalty || 0) <= 0) return;

    Territory.failedAttempts(this.config, this.events, this.attempts, this.now(), this.fails)
      .forEach(f => {
        if (this.fails[f.id] || this._written.has(f.id)) return;
        this._written.add(f.id);
        Cloud.sendTerritoryFail(this._cid, f.uid, f.id, {
          studentId: f.studentId, studentName: f.studentName,
          groupIdx: f.groupIdx, hexKey: f.hexKey,
          questionId: f.questionId, why: '逾時未作答'
        }).catch(() => {});
      });
  },

  /* ---------- 自動壓縮 ----------
     事件累積多了,每個新進來的人都要把整串重播一次才看得到地圖 ——
     那是讀取量最大的來源。壓縮就是把「現在誰佔哪一格」寫進設定檔,
     並記下壓縮點;之後大家只讀壓縮點之後那幾筆。

     不刪任何資料。舊事件留著,「誰答過哪一題」就還擋得住,
     所以壓縮完不會讓舊題目重新開放 —— 這是以前手動壓縮最麻煩的地方。

     打到一半的爭奪(累積分數與倒數)也一起存進快照,所以任何時候
     壓縮都是無損的 —— 不必等到沒人在搶地,正熱鬧的時候照樣能壓。 */
  /* 門檻直接決定「一個人進來要讀幾筆」—— 壓得越勤,新進來的人讀得越少。
     但壓縮會改寫設定檔,全班的監聽各會被叫醒一次(每人 1 筆),
     所以也不能壓得太頻繁。150 筆 / 至少隔 2 分鐘是兩邊的平衡點:
     每個人每次進來最多讀 150 筆,而最糟情況下每小時的喚醒成本
     也只有 30 次 × 班級人數。 */
  COMPACT_AT: 150,
  COMPACT_COOLDOWN: 120000,

  autoCompact() {
    if (!this.isTeacherSide() || !this._cid) return;
    const c = this.config;
    if (!c || c.status !== 'running') return;
    if (this.events.length < this.COMPACT_AT) return;
    if (Date.now() - (this._lastCompact || 0) < this.COMPACT_COOLDOWN) return;

    this._lastCompact = Date.now();
    const n = this.events.length;

    Cloud.saveTerritoryConfig(this._cid, { ...c, ...this.compaction() }).then(() => {
      console.info(`[蜂巢戰紀] 已自動壓縮 ${n} 筆戰況,之後只讀新的`);
    }).catch(e => {
      console.warn('[蜂巢戰紀] 自動壓縮失敗:', e.message);
      this._lastCompact = 0;        // 失敗就讓它下次再試
    });
  },

  /* 壓縮要存的三樣東西:快照、打到一半的爭奪、壓縮點。

     壓縮點用「最後一筆被納入快照的事件」的時間,不是現在 ——
     用現在的話,這一瞬間剛寫進來的事件會被跳過,那一格就不見了。

     快照也必須是「在壓縮點那一刻」的戰況,不能直接拿畫面上的地圖:
     畫面上的地圖是用這台電腦的時鐘重播的。老師電腦時鐘快一分鐘,
     還在 90 秒裡的爭奪就會被提早判定結束、沒湊滿的分數被丟掉,
     而且這個結果被寫進快照,全班都跟著歸零 —— 學生之後再答對,
     只能從 0 重新開一場。所以這裡用伺服器的壓縮點時間重播一次,
     而且只放壓縮點以前的失手紀錄,之後的那幾筆壓縮完還會再讀到。 */
  compaction() {
    const c = this.config;
    const evs = this.events;
    const since = evs.length ? evs[evs.length - 1].at : (c.compactedAt || 0);
    const upTo = x => x && x.at <= since;
    const fails = {};
    Object.entries(this.fails || {}).forEach(([k, f]) => { if (upTo(f)) fails[k] = f; });
    const r = Territory.replay(c, evs, since, (this.attempts || []).filter(upTo),
                               fails, this.shielded);
    return {
      snapshot: Territory.snapshotOf(r.map),
      battles: Territory.battlesOf(r.map),
      compactedAt: since
    };
  },

  myTargets(groupIdx) {
    return Territory.targetsFor(this.config, this.map, groupIdx);
  }
};

/* 只更新地圖與戰況,不重繪整個頁面 —— 老師正在打字時不會被打斷 */
function renderTerritoryLive() {
  const board = document.getElementById('territoryBoard');
  if (!board || !board.offsetParent) return;

  // 上千格的地圖每秒重繪很貴。狀態沒變就不動。
  const c = TerritoryGame.config;
  const sig = c ? Territory.signature(c, TerritoryGame.map) : 'none';
  if (sig === _lastMapSig) return;
  _lastMapSig = sig;

  renderTerritoryBoard();
  renderTerritoryFeed();
}
