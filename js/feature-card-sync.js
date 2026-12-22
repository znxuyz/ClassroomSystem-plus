/* ============================================
   卡牌收藏的點數入帳(老師端)
   ────────────────────────────────────────────
   抽卡、買賣卡牌是在卡牌伺服器(cards-worker/)上扣點、加點的,
   伺服器把每一筆記在自己的帳本裡,每位學生一個流水號。

   老師打開班級時(之後每 5 分鐘)來這裡問一次:
     「每位學生入帳到第幾筆(cardSeq)之後,還有哪些加扣點?」
   拿到加總後加進可用積分、把 cardSeq 改成最後一筆,存檔。
   兩個欄位一起寫進 mine/{學號},伺服器看到 cardSeq 就知道哪些已經算進去了 ——
   所以老師晚幾天才打開也沒關係,不會重複扣,也不會漏掉。

   跟兌換商店一樣,不寫進積分紀錄(history):
   卡牌的明細在卡牌伺服器上查,寫進來會把紀錄洗掉。
   CARDS_API 是空的就什麼都不做(伺服器還沒部署)。
============================================ */

const CardSync = {
  timer: null,
  busy: false,
  INTERVAL: 5 * 60 * 1000,

  base() {
    return typeof CARDS_API === 'string' ? CARDS_API.replace(/\/$/, '') : '';
  },

  enabled() {
    return !!this.base() && isCloudMode();
  },

  start() {
    this.stop();
    if (!this.enabled()) return;
    this.run();
    this.timer = setInterval(() => this.run(), this.INTERVAL);
  },

  stop() {
    if (this.timer) { clearInterval(this.timer); this.timer = null; }
  },

  /* 純計算:把伺服器回來的加總套到學生身上,回傳改了幾位。
     last 不比 cardSeq 大的略過 —— 同一份結果不會被套兩次。 */
  apply(students, result, sent) {
    let n = 0;
    Object.entries(result || {}).forEach(([sid, r]) => {
      const s = students.find(x => String(x.id) === sid);
      if (!s || !r || !(Number(r.last) > (Number(s.cardSeq) || 0))) return;
      /* 等回應的時候 cardSeq 被別台裝置改過:這份加總的起點不對了,
         套下去會把重疊那段加兩次。略過,下一輪從新的起點再算 */
      if (sent && sid in sent && (Number(s.cardSeq) || 0) !== sent[sid]) return;
      /* 不夾在 0:伺服器扣點時已經確認夠扣,
         會變負數只可能是老師這邊同時扣了別的,照實記下來才對得起帳 */
      s.currentPoints = (Number(s.currentPoints) || 0) + (Number(r.sum) || 0);
      s.cardSeq = Number(r.last);
      n++;
    });
    return n;
  },

  /* 正在跑的話回傳同一個 promise:商店結算會 await 它,要等到卡牌的加扣點
     真的入帳才算點數夠不夠。以前是直接 return,等於沒等 */
  run() {
    if (this._running) return this._running;
    this._running = this.runOnce().finally(() => { this._running = null; });
    return this._running;
  },

  async runOnce() {
    if (this.busy || !this.enabled()) return;
    const user = Cloud.auth && Cloud.auth.currentUser;
    if (!user || !state.classId || !(state.students || []).length) return;
    this.busy = true;
    const classId = state.classId;
    try {
      const seqs = {};
      state.students.forEach(s => { seqs[s.id] = Number(s.cardSeq) || 0; });
      const res = await fetch(this.base() + '/v1/teacher/ledger', {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: 'Bearer ' + await user.getIdToken() },
        body: JSON.stringify({ classId, seqs })
      });
      if (!res.ok) throw new Error('卡牌伺服器回應 ' + res.status);
      const body = await res.json();
      if (state.classId !== classId) return;   // 等回應的時候換班了
      if (this.apply(state.students, body.students, seqs)) save();
    } catch (e) {
      console.warn('[卡牌] 點數入帳失敗,稍後再試:', e.message);
    } finally {
      this.busy = false;
    }
  }
};
