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
   ※ 3.35.0 起主要由卡牌收藏的伺服器整理(cards-worker/src/arcade-stats.js,不用老師開著)。
     這裡算的這份留著當補位:伺服器連不上、剛上線還沒收齊時學生端會用它(06e-school-stats.js 取挑戰次數多的那份)。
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

