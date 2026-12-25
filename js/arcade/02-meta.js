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

/* 這台裝置是不是只能用手指(手機、平板):沒有可以停在東西上面的游標 */
function arcTouchOnly() {
  try { return !!window.matchMedia && window.matchMedia('(hover: none) and (pointer: coarse)').matches === true; } catch (e) { return false; }
}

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
         tal:天賦樹每一格的等級({ 格子 id: 級 },01g-talent-tree.js)。awaken:流派覺醒點了幾階(0~4)。schoolFloors:每個流派通關過幾層。
         talV:天賦樹版本(2 = 3.11.0 的新樹,3 = 3.13.0 流派覺醒)。talents、train 是舊樹和基礎修練,改版時退星塵後清空。 */
      tower: { floor: 1, save: null, cp: null },
      schools: [], tal: {}, awaken: 0, schoolFloors: {}, attempts: 0, cleared: 0
    };
  },

  localKey(classId, uid) { return 'arcade:' + (classId || '-') + ':' + (uid || 'guest'); },

  async load(classId, uid) {
    this._key = { classId, uid };
    this._boardSig = null;
    this._cloudBad = false;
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
        /* 雲端那份沒讀到:這台的可能是舊的(或全新的空存檔)。
           先記著,第一次要寫雲端時再讀一次,雲端比較新就不蓋過去(見 save) */
        this._cloudBad = { base: (d && d.at) || 0 };
      }
    }
    this.data = this.migrate(Object.assign(this.blank(), d || {}));
    /* 流派數據(3.35.0):一進大廳就把這一期的數字送一次,伺服器的全校合計才收得齊(沒變就不送) */
    if (classId && uid && typeof ArcStatsApi !== 'undefined') {
      setTimeout(() => {
        if (this._key && this._key.classId === classId && this._key.uid === uid)
          ArcStatsApi.send(this.data, classId).catch(e => console.warn('[遊戲大廳] 流派數據送不上去:', e.code || e.message));
      }, 8000);
    }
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
    d.schoolFloors = d.schoolFloors || {};
    d.tal = d.tal || {};
    /* 3.11.0:基礎修練併進天賦樹。舊天賦和修練花的星塵全部退回來,讓學生在新樹重新點 */
    if ((d.talV || 1) < 2) {
      let back = 0;
      (d.talents || []).forEach(id => { back += ARC_OLD_TALENT_COST[id] || 0; });
      Object.keys(d.train || {}).forEach(k => {
        const c = ARC_OLD_TRAIN[k], lv = Math.max(0, Math.floor(d.train[k] || 0));
        if (c) for (let i = 0; i < lv; i++) back += c[0] + c[1] * i;
      });
      d.dust = (d.dust || 0) + back;
      d.talRefund = back;
      d.talents = [];
      d.train = {};
      d.talV = 2;
    }
    /* 3.13.0:流派天賦改成「流派覺醒」(看總通關層數、六派一起學會)。3.11.0 每派分開點的流派天賦退星塵 */
    d.awaken = Math.max(0, Math.min(ARC_AWAKEN_GATE.length, Math.floor(d.awaken || 0)));
    if ((d.talV || 2) < 3) {
      let back = 0;
      Object.keys(d.tal).forEach(id => {
        const m = /^x_[a-z]+(\d)$/.exec(id);
        if (!m) return;
        if (d.tal[id] > 0) back += ARC_OLD_SCHOOL_TAL_COST[+m[1]] || 0;
        delete d.tal[id];
      });
      d.dust = (d.dust || 0) + back;
      if (back) d.awakenRefund = back;
      d.talV = 3;
    }
    /* 流派數據與排行榜的數字(08c-stats.js) */
    if (typeof ArcStats !== 'undefined') ArcStats.ensure(d);
    /* 3.15.0:滑鼠戰術拿掉了(鍵盤動作照樣能用滑鼠點牌、點發動) */
    if (d.control === 'mouse') d.control = 'keyboard';
    return d;
  },

  /* ---------- 操作方式 ----------
     記在「這台裝置」上(localStorage),不跟雲端存檔走:同一個學生在電腦用鍵盤、
     在平板用手機平板模式,換裝置不會卡在不能用的那一種。這台沒選過就看裝置:
     只能用手指的(手機、平板)= 手機平板,其他 = 鍵盤動作。data.control 只留著給老師看最近選了什麼。 */
  CTRL_KEY: 'arc_control',
  ctrl() {
    let k = null;
    try { k = localStorage.getItem(this.CTRL_KEY); } catch (e) { /* 私密瀏覽 */ }
    if (ARC_CONTROLS.some(c => c.id === k)) return k;
    return arcTouchOnly() ? 'touch' : 'keyboard';
  },
  setCtrl(k) {
    if (!ARC_CONTROLS.some(c => c.id === k)) return false;
    try { localStorage.setItem(this.CTRL_KEY, k); } catch (e) { /* 存不了就只算這一次 */ }
    if (this.data && this.data.control !== k) { this.data.control = k; this.save(); }
    return true;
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
      if (this._cloudBad && !(await this.cloudSafe())) return;
      try { await Cloud.saveArcade(classId, uid, this.data); }
      catch (e) { console.warn('[遊戲大廳] 雲端存檔失敗,這台電腦有留一份:', e.code || e.message); }
      this.saveBoard();
    }
  },

  /* 開始時沒讀到雲端:寫之前再讀一次。雲端那份比開始時這台的還新(別台玩過),
     就不拿這台的去蓋 —— 不然一次斷線就會把進度、星塵、天賦整份洗回舊的或空的。
     這台的照樣存在本機。 */
  async cloudSafe() {
    const { classId, uid } = this._key;
    try {
      const c = await Cloud.loadArcade(classId, uid);
      if (c && (c.at || 0) > this._cloudBad.base) {
        console.warn('[遊戲大廳] 雲端存檔比這台的新,先不覆蓋;重新整理就會讀到雲端那份');
        return false;
      }
      this._cloudBad = false;
      return true;
    } catch (e) {
      return false;          // 還是讀不到:先只存本機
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
    /* 全校排行榜(3.16.0):同一份成績也送到卡牌收藏的伺服器,沒變就不送(ArcBoardApi 自己記) */
    if (typeof ArcBoardApi !== 'undefined') ArcBoardApi.send(b, classId)
      .catch(e => console.warn('[遊戲大廳] 全校排行榜送不上去:', e.code || e.message));
    /* 流派數據(3.35.0):自己這一期的數字送到同一台伺服器,伺服器整理全校合計 */
    if (typeof ArcStatsApi !== 'undefined') ArcStatsApi.send(this.data, classId)
      .catch(e => console.warn('[遊戲大廳] 流派數據送不上去:', e.code || e.message));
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

  /* ---------- 天賦樹(01g-talent-tree.js) ----------
     小天賦可以點好幾級;大天賦、核心天賦一格一級。
     要先點前一格(核心天賦:同一段任一顆大天賦),而且通關層數要夠 */
  talLv(id) { return (this.data && this.data.tal || {})[id] || 0; },
  /* 這一格的層數到了沒(看總通關層數) */
  talGateOk(n) {
    const d = this.data;
    return (d.cleared || 0) >= n.gate;
  },
  talNeedOk(n) {
    if (n.needAny) return n.needAny.some(id => this.talLv(id) > 0);
    return !n.need || n.need === 'root' || this.talLv(n.need) > 0;
  },
  talNextCost(n) { const lv = this.talLv(n.id); return lv >= n.max ? Infinity : arcTalCost(n, lv + 1); },
  canBuyTal(n) {
    return !!n && this.talLv(n.id) < n.max && this.talGateOk(n) && this.talNeedOk(n) && this.data.dust >= this.talNextCost(n);
  },
  buyTal(id) {
    const n = arcTalNode(id);
    if (!this.canBuyTal(n)) return false;
    this.data.dust -= this.talNextCost(n);
    this.data.tal[id] = this.talLv(id) + 1;
    this.save();
    return true;
  },
  /* 有沒有哪一格點得起(備戰鈕的小紅點) */
  canBuyAnyTal() {
    if (!this.data) return false;
    return ARC_TREE.some(n => this.canBuyTal(n)) || this.canAwaken();
  },
  /* ---------- 流派覺醒(3.13.0) ---------- */
  awakenLv() { return (this.data && this.data.awaken) || 0; },
  /* 第 i 階(0 起算)的層數到了沒 */
  awakenGateOk(i) { return ((this.data && this.data.cleared) || 0) >= ARC_AWAKEN_GATE[i]; },
  canAwaken() {
    if (!this.data) return false;
    const i = this.awakenLv();
    return i < ARC_AWAKEN_GATE.length && this.awakenGateOk(i) && this.data.dust >= ARC_AWAKEN_COST[i];
  },
  buyAwaken() {
    if (!this.canAwaken()) return false;
    const i = this.awakenLv();
    this.data.dust -= ARC_AWAKEN_COST[i];
    this.data.awaken = i + 1;
    this._awakenGot = this.checkAch('dungeon', {}, true, ['awaken1', 'awaken4']);   // 成就「覺醒之始」「六派全覺醒」(其他的照舊在每層結束時看)
    this.save();
    return true;
  },

  /* ---------- 成就(3.42.0 抽出來,三款遊戲共用) ----------
     kind:'dungeon' / 'cards' / 'puzzle'(ARC_ACHIEVEMENTS 的 game,沒寫是 dungeon);ctx 給 check 的第一個參數。
     拿到的記進 achievements、送星塵(卡牌收藏與拼圖指揮隊的 dust 是 0);回傳這次拿到的。
     noSave:呼叫的人自己會存(結算、買覺醒);only:只看這幾個 id。 */
  checkAch(kind, ctx, noSave, only) {
    const d = this.data;
    if (!d) return [];
    d.achievements = d.achievements || [];
    const got = [];
    ARC_ACHIEVEMENTS.forEach(a => {
      if ((a.game || 'dungeon') !== kind || d.achievements.includes(a.id) || (only && !only.includes(a.id))) return;
      let ok = false;
      try { ok = !!a.check(ctx || {}, d); } catch (e) { ok = false; }
      if (!ok) return;
      d.achievements.push(a.id);
      d.dust = (d.dust || 0) + (a.dust || 0);
      d.dustTotal = (d.dustTotal || 0) + (a.dust || 0);
      got.push(a);
    });
    if (got.length && !noSave) this.save();
    return got;
  },

  /* 花在天賦樹上的星塵 */
  talSpent() {
    let s = 0;
    Object.keys(this.data.tal || {}).forEach(id => {
      const n = arcTalNode(id), lv = this.talLv(id);
      if (n) for (let i = 1; i <= lv; i++) s += arcTalCost(n, i);
    });
    return s;
  },
  /* 天賦樹加的屬性(小天賦 × 級數、大天賦和核心天賦的屬性與 T_ 玩法效果) */
  talMods() {
    const st = {};
    const add = (k, v) => { st[k] = (st[k] || 0) + v; };
    Object.keys(this.data && this.data.tal || {}).forEach(id => {
      const n = arcTalNode(id), lv = Math.min(this.talLv(id), n ? n.max : 0);
      if (!n || !lv) return;
      if (n.kind === 'small') add(n.key, n.per * lv);
      else if (n.kind === 'end') Object.keys(n.per).forEach(k => add(k, n.per[k] * lv));
      else Object.keys(n.mod || {}).forEach(k => add(k, n.mod[k]));
    });
    /* 流派覺醒:點了幾階,六派那幾階的效果全部加上(T_ 名字帶流派,只有那一派讀得到) */
    const aw = this.awakenLv();
    ARC_SCHOOL_TALENTS.forEach(n => { if (n.tier < aw) Object.keys(n.mod).forEach(k => add(k, n.mod[k])); });
    return st;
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
    const tm = this.talMods();
    Object.keys(tm).forEach(k => { st[k] = (st[k] || 0) + tm[k]; });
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
     失敗結算(3.14.0:同一段倒下第二次、或自己按「離開並結算」):
       每打完一間 3 星塵 + 樓層數 × 打完的間數 ÷ 10(四捨五入)。
       3.42.3 以前是「+ 整個樓層數」,深層第 1 間連倒兩次就拿到整層的樓層數(第 90 層 90),可以一直刷;
       現在跟打到哪裡成正比,一間都沒打完就是 0(不管是倒下還是自己離開);
       存檔清掉,這一層從頭開始,回大廳可以換流派。o.back 給了才退回那份存檔(舊的呼叫法)。
     guardian:這位學生已經是守護神獸 → 星塵 ×1.2 */
  /* 失敗結算的星塵(還沒乘守護神獸 ×1.2) */
  failDust(wavesDone, floor) {
    const n = Math.max(0, Math.min(10, wavesDone || 0));
    return n * 3 + Math.round((floor || 0) * n / 10);
  },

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
      dust = this.failDust(run.wavesDone, run.floor, o && o.quit);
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
    /* 3.42.0:41~100 層的新頭目打倒過哪幾位(成就「深淵獵首」);結算評價(成就「漂亮的一層」「完美評價」) */
    if (run.cleared) {
      const bt = ArcGame.bossType ? ArcGame.bossType(run.floor) : null;
      if (bt && typeof ARC_DEEP_BOSSES !== 'undefined' && ARC_DEEP_BOSSES.includes(bt)) (d.deepBoss = d.deepBoss || {})[bt] = 1;
    }
    /* 3.42.3:六派招牌機制一層裡最多做過幾次(成就頁的進度條) */
    d.achBest = d.achBest || {};
    ['supers', 'dets', 'hexFull', 'stars', 'fates'].forEach(k => { if ((run[k] || 0) > (d.achBest[k] || 0)) d.achBest[k] = run[k]; });
    if (run.grade == null) try { run.grade = typeof ArcSettle !== 'undefined' && ArcSettle.model ? ArcSettle.model(run).grade.g : null; } catch (e) { run.grade = null; }
    const got = this.checkAch('dungeon', run, true);
    this.save();
    return { dust, relicDust: Math.round(relicDust * (guardian ? ARC_GUARDIAN_BONUS : 1)), got, ticket };
  }
};
