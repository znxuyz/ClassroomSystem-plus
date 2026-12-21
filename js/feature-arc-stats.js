/* ============================================
   地下城流派數據 · 老師端只負責「整理」(12/18)
   ────────────────────────────────────────────
   流派數據只放在遊戲裡(地下城大廳左下「流派數據」,js/arcade/06e-school-stats.js)。
   老師端原本的「數據成果 → 流派數據」頁 3.10.5 拿掉了(使用者 12/18:只保留遊戲內的)。

   資料是學生自己的存檔 classes/{班}/arcade/{uid}(本來就只有本人和導師讀得到),
   數字由 08c-stats.js 記、ArcStats.aggregate 彙整。

   **最少樣本數 5 位學生**:一個流派不到 5 位學生玩過,只顯示人數、不顯示數字 ——
   太少看不出趨勢,而且人少的時候一看就知道是誰。每一層的陣亡率也一樣,
   那一層不到 5 次挑戰就不列。
============================================ */

const ARC_STATS_MIN = 5;

function arcStatsOn() {
  return typeof ArcStats !== 'undefined' && typeof ARC_TUNE_LOG !== 'undefined' && typeof ARC_SCHOOLS !== 'undefined';
}

/* ============================================
   給學生看的全校合計(遊戲大廳左下「流派數據」,12/18)
   老師端開著時,每小時把「我的全部班級」合起來的數字算一次,寫進每一班的
   classes/{班}/arcadeStats/pub。只有合計(ArcStats.pubSummary):沒有名字、學號、
   任何一位學生自己的數字;不到 5 位學生的流派只給人數。數字沒變就不寫。
============================================ */
const ArcStatsPub = {
  timer: null,
  busy: false,
  EVERY: 60 * 60 * 1000,
  LS: 'arcStatsPub',

  enabled() {
    return arcStatsOn() && typeof isCloudMode === 'function' && isCloudMode()
      && !!(Cloud.saveArcadeStatsPub && Cloud.uid);
  },

  start() {
    this.stop();
    if (!this.enabled()) return;
    setTimeout(() => this.run(), 20000);           // 開系統先讓別的東西讀完
    this.timer = setInterval(() => this.run(), this.EVERY);
  },
  stop() { if (this.timer) { clearInterval(this.timer); this.timer = null; } },

  last() { try { return JSON.parse(localStorage.getItem(this.LS) || '{}'); } catch (e) { return {}; } },

  async run(force) {
    if (!this.enabled() || this.busy) return;
    const L = this.last();
    if (!force && L.uid === Cloud.uid && Date.now() - (L.at || 0) < this.EVERY - 60000) return;
    this.busy = true;
    try {
      const classes = await Cloud.listTeacherClasses(Cloud.uid);
      let docs = [];
      const lists = await Promise.all(classes.map(c => Cloud.listArcade(c.id).catch(() => [])));
      lists.forEach(l => { docs = docs.concat(l); });
      await this.publish(classes.map(c => c.id), docs);
    } catch (e) {
      console.warn('[流派數據] 全校合計沒寫成', e.code || e.message);
    } finally { this.busy = false; }
  },

  /* docs = 我全部班級的學生存檔 */
  async publish(classIds, docs) {
    if (!this.enabled() || !classIds || !classIds.length) return 0;
    const A = ArcStats.aggregate(docs, ARC_TUNE_EPOCH, ARC_STATS_MIN);
    const sum = ArcStats.pubSummary(A);
    const sig = JSON.stringify([sum.ep, sum.total, sum.s]);
    const L = this.last();
    const ids = classIds.slice().sort().join(',');
    if (L.uid === Cloud.uid && L.sig === sig && L.ids === ids) {
      localStorage.setItem(this.LS, JSON.stringify(Object.assign(L, { at: Date.now() })));
      return 0;
    }
    let n = 0;
    for (const cid of classIds) {
      try { await Cloud.saveArcadeStatsPub(cid, sum); n++; }
      catch (e) { console.warn('[流派數據] 寫不進 ' + cid, e.code || e.message); }
    }
    if (n === classIds.length) {
      try { localStorage.setItem(this.LS, JSON.stringify({ uid: Cloud.uid, at: Date.now(), sig, ids })); } catch (e) { /* 滿了 */ }
    }
    return n;
  }
};

/* ============================================
   地下城排行榜 · 全校各班合在一起(3.14.0,使用者 12/21:「排行榜改成所有班級互通,學生比較有動力」)
   ────────────────────────────────────────────
   學生只讀得到自己班的 arcadeBoard,所以由老師端整理:讀我全部班級的 arcadeBoard/{uid}
   (學號 + 幾個數字)與公開名冊(名字),合成一份寫進每一班的 classes/{班}/arcadeStats/board。
   · 別班同學只放班級名稱 + 遮掉中間的名字(王小明 → 王○明);同班的名字學生端用自己班的名冊對回來。
   · 沒有信箱、uid、積分或任何別的欄位。
   · 老師端開著系統時 30 秒後跑一次,之後每 15 分鐘;內容沒變就不寫。
============================================ */
const ArcBoardPub = {
  timer: null,
  busy: false,
  EVERY: 15 * 60 * 1000,
  LS: 'arcBoardPub',

  enabled() {
    return typeof isCloudMode === 'function' && isCloudMode()
      && !!(Cloud.saveArcadeSchoolBoard && Cloud.listArcadeBoard && Cloud.uid);
  },

  start() {
    this.stop();
    if (!this.enabled()) return;
    setTimeout(() => this.run(), 30000);
    this.timer = setInterval(() => this.run(), this.EVERY);
  },
  stop() { if (this.timer) { clearInterval(this.timer); this.timer = null; } },

  /* 王小明 → 王○明、陳一 → 陳○、歐陽小華 → 歐○○華 */
  mask(name) {
    const c = Array.from(String(name || '').trim());
    if (c.length <= 1) return c.length ? '○' : '';
    if (c.length === 2) return c[0] + '○';
    return c[0] + '○'.repeat(c.length - 2) + c[c.length - 1];
  },

  /* 一班的列:boards = arcadeBoard 的文件,roster = 公開名冊 */
  rowsOf(cls, boards, roster) {
    const names = {};
    ((roster && roster.students) || []).forEach(st => { if (st && st.id) names[st.id] = st.name || ''; });
    const cn = String((roster && roster.className) || cls.className || '').slice(0, 20);
    const num = v => Math.max(0, Math.round(Number(v) || 0));
    return (boards || []).filter(b => b && b.studentId && names[b.studentId] != null).map(b => {
      const sch = {};
      Object.keys(b.sch || {}).forEach(k => {
        const v = b.sch[k] || {};
        if (num(v.f) || num(v.h)) sch[k] = { f: num(v.f), h: num(v.h) };
      });
      return { c: cls.id, cn, s: String(b.studentId), n: this.mask(names[b.studentId]),
               total: num(b.total), clean: num(b.clean), sch };
    }).filter(r => r.total || r.clean || Object.keys(r.sch).length);
  },

  async run(force) {
    if (!this.enabled() || this.busy) return;
    this.busy = true;
    try {
      const classes = await Cloud.listTeacherClasses(Cloud.uid);
      if (!classes.length) return;
      const parts = await Promise.all(classes.map(async c => {
        const [boards, roster] = await Promise.all([
          Cloud.listArcadeBoard(c.id).catch(() => []),
          Cloud.loadPublicRoster(c.id).catch(() => null)
        ]);
        return this.rowsOf(c, boards, roster);
      }));
      const rows = [].concat(...parts)
        .sort((a, b) => (a.c + a.s).localeCompare(b.c + b.s));
      const sig = JSON.stringify(rows);
      const ids = classes.map(c => c.id).sort().join(',');
      let L = {};
      try { L = JSON.parse(localStorage.getItem(this.LS) || '{}'); } catch (e) { L = {}; }
      if (!force && L.uid === Cloud.uid && L.ids === ids && L.sig === sig) return;
      let n = 0;
      for (const c of classes) {
        try { await Cloud.saveArcadeSchoolBoard(c.id, rows); n++; }
        catch (e) { console.warn('[排行榜] 寫不進 ' + c.id, e.code || e.message); }
      }
      if (n === classes.length) {
        try { localStorage.setItem(this.LS, JSON.stringify({ uid: Cloud.uid, ids, sig, at: Date.now() })); } catch (e) { /* 滿了 */ }
      }
    } catch (e) {
      console.warn('[排行榜] 全校排行榜沒寫成', e.code || e.message);
    } finally { this.busy = false; }
  }
};
