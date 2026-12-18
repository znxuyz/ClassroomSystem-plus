/* ============================================
   遊戲大廳 · 局外資料(存檔、解鎖、星塵、天賦、成就)
   ────────────────────────────────────────────
   存在 classes/{班}/arcade/{uid}:只有本人寫得了,老師讀得到
   (和房間擺設同一種規則,見 firestore.rules)。
   **遊戲結果不影響班級積分、守護獸經驗、兌換** —— 老師說好的,
   所以這份資料和班級主文件完全分開,學生改它最多就是騙到自己的星塵。

   雲端讀不到(老師的學生模擬、離線)就退回 localStorage,
   照樣玩得起來,只是換一台電腦就不在了。
============================================ */

const ArcMeta = {
  data: null,
  _key: null,

  blank() {
    return {
      v: 2, seenIntro: false, seenControls: false, control: 'keyboard', hint: true, aimHint: true,
      dust: 0, dustTotal: 0, talents: [], achievements: [],
      runs: 0, bestFloor: 0, bestScore: 0, totalKills: 0,
      counts: {}, school: 'rune',
      /* 爬塔(v2):tower.floor 是正在打的那一層;save 是最近一次的存檔(進戰鬥房、打完一間);
         cp 是這一層第 5 間打完的存檔點。schools 是已經擁有的流派(第一個是自己選的起始流派)。
         train 是基礎修練的等級。schoolFloors:每個流派通關過幾層。 */
      tower: { floor: 1, save: null, cp: null },
      schools: [], train: {}, schoolFloors: {}, attempts: 0, cleared: 0
    };
  },

  localKey(classId, uid) { return 'arcade:' + (classId || '-') + ':' + (uid || 'guest'); },

  async load(classId, uid) {
    this._key = { classId, uid };
    this._boardSig = null;
    let d = null;
    try {
      const raw = localStorage.getItem(this.localKey(classId, uid));
      if (raw) d = JSON.parse(raw);
    } catch (e) { /* 壞掉的本機存檔就當沒有 */ }
    if (classId && uid && typeof Cloud !== 'undefined' && Cloud.loadArcade) {
      try {
        const c = await Cloud.loadArcade(classId, uid);
        /* 兩份都有時取「玩得比較多」的那份 —— 本機的可能是上一台電腦的舊資料 */
        if (c && (!d || (c.at || 0) >= (d.at || 0))) d = c;
      } catch (e) {
        console.warn('[遊戲大廳] 讀不到雲端存檔,改用這台電腦的:', e.code || e.message);
      }
    }
    this.data = this.migrate(Object.assign(this.blank(), d || {}));
    return this.data;
  },

  /* v1(一局一局的版本)→ v2(爬塔):到過的最深層就是塔的進度,盧恩當起始流派 */
  migrate(d) {
    if ((d.v || 1) < 2) {
      d.v = 2;
      const best = Math.max(1, d.bestFloor || 1);
      d.tower = { floor: best, save: null, cp: null };
      d.cleared = best - 1;
      if ((d.runs || 0) > 0 && !(d.schools || []).length) d.schools = ['rune'];
      d.attempts = d.runs || 0;
    }
    d.tower = Object.assign({ floor: 1, save: null, cp: null }, d.tower || {});
    d.schools = (d.schools || []).filter(id => ARC_SCHOOLS.some(s => s.id === id));
    d.train = d.train || {};
    d.schoolFloors = d.schoolFloors || {};
    /* 流派數據與排行榜的數字(08c-stats.js) */
    if (typeof ArcStats !== 'undefined') ArcStats.ensure(d);
    return d;
  },

  /* 只寫這台電腦(打到一半每幾秒記一次生命,關掉分頁也不會回血) */
  saveLocal() {
    if (!this.data || !this._key) return;
    this.data.at = Date.now();
    const { classId, uid } = this._key;
    try { localStorage.setItem(this.localKey(classId, uid), JSON.stringify(this.data)); } catch (e) { /* 滿了也沒關係 */ }
  },

  async save() {
    if (!this.data || !this._key) return;
    const { classId, uid } = this._key;
    this.data.at = Date.now();
    try { localStorage.setItem(this.localKey(classId, uid), JSON.stringify(this.data)); } catch (e) { /* 滿了也沒關係 */ }
    if (classId && uid && typeof Cloud !== 'undefined' && Cloud.saveArcade) {
      try { await Cloud.saveArcade(classId, uid, this.data); }
      catch (e) { console.warn('[遊戲大廳] 雲端存檔失敗,這台電腦有留一份:', e.code || e.message); }
      this.saveBoard();
    }
  },

  /* 排行榜那一小份(classes/{班}/arcadeBoard/{uid},同班同學讀得到):
     只有學號和幾個數字,數字沒變就不寫。學號是名冊上的那一個,安全規則會核對 */
  async saveBoard() {
    const { classId, uid } = this._key || {};
    const sid = typeof StudentApp !== 'undefined' && StudentApp.classInfo && StudentApp.classInfo.studentId;
    if (!classId || !uid || !sid || typeof Cloud === 'undefined' || !Cloud.saveArcadeBoard
        || typeof ArcStats === 'undefined') return;
    const b = ArcStats.boardOf(this.data);
    const sig = JSON.stringify(b);
    if (!b || sig === this._boardSig) return;
    this._boardSig = sig;
    try { await Cloud.saveArcadeBoard(classId, uid, sid, b); }
    catch (e) { this._boardSig = null; console.warn('[遊戲大廳] 排行榜寫不進去:', e.code || e.message); }
  },

  /* ---------- 流派 ----------
     第一次自己選一個起始流派;之後每通關 10 層得一張解鎖券,想開哪一派自己挑。 */
  schoolOpen(id) { return (this.data && this.data.schools || []).includes(id); },
  ticketsEarned() { return Math.min(ARC_SCHOOLS.length - 1, Math.floor((this.data.cleared || 0) / 10)); },
  tickets() { return Math.max(0, this.ticketsEarned() - Math.max(0, (this.data.schools || []).length - 1)); },
  /* 下一張解鎖券在通關第幾層 */
  nextTicketFloor() { return (this.ticketsEarned() + 1) * 10; },
  pickStarter(id) {
    if ((this.data.schools || []).length || !ARC_SCHOOLS.some(s => s.id === id)) return false;
    this.data.schools = [id];
    this.data.school = id;
    this.save();
    return true;
  },
  unlockSchool(id) {
    if (this.schoolOpen(id) || this.tickets() <= 0 || !ARC_SCHOOLS.some(s => s.id === id)) return false;
    this.data.schools.push(id);
    this.save();
    return true;
  },

  /* ---------- 基礎修練:用星塵買的永久小幅提升,可以一直買(越來越貴) ---------- */
  trainLv(k) { return (this.data.train || {})[k] || 0; },
  trainCost(k) { const t = ARC_TRAIN.find(x => x.id === k); return t ? t.cost + t.step * this.trainLv(k) : Infinity; },
  buyTrain(k) {
    const t = ARC_TRAIN.find(x => x.id === k);
    if (!t || this.trainLv(k) >= t.max || this.data.dust < this.trainCost(k)) return false;
    this.data.dust -= this.trainCost(k);
    this.data.train[k] = this.trainLv(k) + 1;
    this.save();
    return true;
  },

  /* ---------- 天賦 ---------- */
  hasTalent(id) { return (this.data.talents || []).includes(id); },
  canBuyTalent(t) {
    return !this.hasTalent(t.id) && (!t.need || this.hasTalent(t.need)) && this.data.dust >= t.cost;
  },
  buyTalent(id) {
    const t = ARC_TALENTS.find(x => x.id === id);
    if (!t || !this.canBuyTalent(t)) return false;
    this.data.dust -= t.cost;
    this.data.talents.push(id);
    this.save();
    return true;
  },

  /* 開局屬性 = 基礎 + 天賦 */
  /* 守護獸系列的開局加成(PET_SERIES_GAME,01-constants.js) */
  seriesBonus(petId) {
    const sp = PET_SPECIES.find(p => p.id === petId);
    return (sp && PET_SERIES_GAME[sp.series]) || null;
  },

  startStats(petId) {
    const st = Object.assign({ startShield: 0, startEnergy: 0 }, ARC_STATS);
    const sb = this.seriesBonus(petId);
    if (sb) Object.keys(sb.mod).forEach(k => { st[k] = (st[k] || 0) + sb.mod[k]; });
    (this.data.talents || []).forEach(id => {
      const t = ARC_TALENTS.find(x => x.id === id);
      if (!t) return;
      Object.keys(t.mod).forEach(k => { st[k] = (st[k] || 0) + t.mod[k]; });
    });
    ARC_TRAIN.forEach(t => {
      const lv = (this.data.train || {})[t.id] || 0;
      if (lv) Object.keys(t.mod).forEach(k => { st[k] = (st[k] || 0) + t.mod[k] * lv; });
    });
    st.Hand_Capacity = Math.min(7, st.Hand_Capacity);
    st.Draw_Delay = Math.max(0.2, st.Draw_Delay);
    return st;
  },

  /* ---------- 存檔(引擎每進一間戰鬥房、每打完一間叫一次) ---------- */
  saveTower(o) {
    const t = this.data.tower;
    t.save = o.save;
    t.cp = o.cp || null;
    if (o.save) t.floor = o.save.floor;
    this.data.school = o.save ? o.save.school : this.data.school;
    this.data.bestFloor = Math.max(this.data.bestFloor || 0, t.floor);
    return this.save();
  },

  /* ---------- 一層結束 ----------
     通關:通關獎勵 + 遺物換星塵(固定遺物 稀有度 × 4、可升級遺物 等級 × 5),塔往下一層;
     力竭:每打完一間 3 星塵 + 樓層數,存檔退回存檔點(第 5 間打完;沒有就整層重來)。
     guardian:這位學生已經是守護神獸 → 星塵 ×1.2 */
  settleFloor(run, guardian, o) {
    const d = this.data, t = d.tower;
    let dust, relicDust = 0, ticket = false;
    if (run.cleared) {
      const kind = ArcGame.floorKind(run.floor);
      const bonus = { mini: 15, boss: 30, gate: 60 }[kind] || 0;
      relicDust = (run.relicList || []).reduce((a, r) => a + (r.up ? r.lv * 5 : r.rarity * 4), 0);
      dust = 20 + run.floor * 4 + bonus + relicDust;
      const before = this.ticketsEarned();
      d.cleared = Math.max(d.cleared || 0, run.floor);
      ticket = this.ticketsEarned() > before;
      d.schoolFloors[run.school] = (d.schoolFloors[run.school] || 0) + 1;
      t.floor = run.floor + 1;
      t.save = null;
      t.cp = null;
    } else {
      dust = (run.wavesDone || 0) * 3 + run.floor;
      const back = o && o.back;
      t.save = back || null;
      t.cp = back || null;
    }
    dust = Math.round(dust * (guardian ? ARC_GUARDIAN_BONUS : 1));
    d.attempts = (d.attempts || 0) + 1;
    d.runs = d.attempts;
    d.totalKills = (d.totalKills || 0) + run.kills;
    d.bestFloor = Math.max(d.bestFloor || 0, t.floor);
    d.counts = d.counts || {};
    d.counts.gate10 = (d.counts.gate10 || 0) + (run.gate10 || 0);
    d.dust += dust;
    d.dustTotal = (d.dustTotal || 0) + dust;
    const got = [];
    ARC_ACHIEVEMENTS.forEach(a => {
      if (d.achievements.includes(a.id)) return;
      if (a.check(run, d)) { d.achievements.push(a.id); d.dust += a.dust; d.dustTotal += a.dust; got.push(a); }
    });
    this.save();
    return { dust, relicDust: Math.round(relicDust * (guardian ? ARC_GUARDIAN_BONUS : 1)), got, ticket };
  }
};
