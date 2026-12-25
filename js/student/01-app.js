/* ============================================
   學生端
   ────────────────────────────────────────────
   學生看得到:自己的守護獸、自己的積分、待作答的測驗。
   學生只能寫入自己的那份 submission,不能改班級資料,
   所以 30 個人同時操作也不會互相影響。
============================================ */

const StudentApp = {
  classInfo: null,      // { classId, className, studentId, name, seatNumber }
  student: null,        // 從班級 blob 取出的自己那筆資料(唯讀)
  quizzes: [],
  submissions: {},      // { quizId: submissionDoc }
  activeQuiz: null,
  draftAnswers: {},
  petChoice: null,        // 已送出但老師還沒收進班級資料的選擇
  pickedPet: null,        // 挑選畫面上目前點選的物種
  draftNickname: '',
  tab: 'pet',             // pet | rank | quiz
  rankTab: 'individual',  // individual | group
  allStudents: [],        // 全班的公開資料(姓名、累積經驗、守護獸),排行榜用
  rosterEntry: null,      // 公開名冊裡自己那一筆
  myPrivate: null,        // 只有自己看得到的那一份(明細、可用積分、測驗成績、背包)
  useRoster: false,       // 讀的是公開名冊,還是退回讀主文件
  groups: [],             // 目前使用的分組(id 陣列的陣列)
  groupsName: null,       // 分組名稱,老師存過才有
  shopItems: [],          // 老師上架的獎品
  myPurchases: [],        // 自己的兌換申請
  unsub: null,            // 班級即時監聽
  unsubPurchases: null,
  unsubSkillGrants: null,
  classSkills: null,      // 老師的技能設定(從班級資料來)
  lastScore: undefined,   // 用來偵測加分,跳出提示

  async enter(classInfo) {
    // 跨班切換時要把上一班的殘留狀態清掉,否則會看到別班的作答畫面
    this.activeQuiz = null;
    this.myPurchases = [];
    this._buyStatus = null;
    this.lastScore = undefined;
    // 換班時這幾個一定要清掉,否則會把上一班的自己混進來
    this.rosterEntry = null;
    this.myPrivate = null;
    this.useRoster = false;
    this._warTabShown = false;
    this._warSig = null;
    this._warHistoryLoaded = false;
    this.skillUses = [];
    this.armedSkill = null;
    this.tTried = new Set();
    this.tSolved = {};
    this.stopAnswerTimer();
    this.classInfo = classInfo;
    hideAllTopViews();
    document.getElementById('studentView').classList.remove('hidden');
    document.getElementById('studentView').innerHTML =
      '<div class="student-loading">載入中…</div>';

    /* 載不到班級資料就停在這裡 —— 再去接那些監聽沒有意義,
       而且它們一回來就會把「請老師開一下系統」那句話蓋掉。 */
    if (await this.refresh() === false) return;

    this.watch();
    this.watchPurchases();
    this.watchBlockTasks();
    this.loadMyBlockWork();
    this.watchTerritory();
    this.watchSkills();
    // 自己的蜂巢戰紀紀錄等「真的有一局在跑」再讀,沒開局就不必花那些讀取
  },

  /* 老師結算兌換後,狀態會即時反映在學生畫面上 */
  watchPurchases() {
    if (this.unsubPurchases) this.unsubPurchases();
    this.unsubPurchases = Cloud.watchMyPurchases(
      this.classInfo.classId, Cloud.uid, list => {
        /* 有一筆從「送出」變成結算好了(老師那一端自動發放、或老師確認了):
           東西已經進背包、點數也扣了,但那是寫在自己的私有那一份 ——
           名冊只有累積經驗,扣可用積分不會讓名冊動,所以要自己補讀。
           不補讀的話,申請單一結算就不算「在路上」了,背包卻還是舊的,
           畫面會退回「還沒開啟 / 兌換」。兩邊寫入的先後不一定,隔一下再讀一次。 */
        const first = !this._buyStatus;      // 第一次是讀舊紀錄,不算「剛結算」
        const before = this._buyStatus || {};
        let settled = false;
        this._buyStatus = {};
        list.forEach(p => {
          this._buyStatus[p.id] = p.status;
          if (!first && p.status !== 'pending' && before[p.id] !== p.status) settled = true;
        });
        this.myPurchases = list;
        if (settled) {
          /* 先用申請單把畫面補上(改名次數、已開啟的遊戲,見 settledUnseen),
             再隔幾秒讀幾次明細,直到老師那一端的存檔寫上來 */
          this.mergeMe();
          this.refreshMine();
          this.rereadMine(0);
        }
        /* 兌換頁要更新狀態;房間裡也要(剛換到的家具要出現在擺設清單);
           遊戲大廳與成就看的是「開了沒」 */
        if (!this.activeQuiz && /^shop|^pet$|^arcade$|^achieve$/.test(this.tab)) this.render();
        else if (this._askRename) this.askRenameIfDue();     // 改名卡在別的分頁也要馬上問
      });
  },

  /* 找出「我」是名單上的哪一位。
     老師重新整理名單時學生的 id 會換掉,登入索引卻還指著舊的 id ——
     那時只用 id 找會找不到人,畫面一片空白。改成找不到就用信箱再找一次,
     找到了就把 classInfo 的 id 補正,後續的作答、兌換才會寫到對的人身上。

     公開名冊裡**刻意沒有信箱**(不然全班的 Google 帳號互相看得到),
     所以用名冊讀資料時這裡的信箱比對會落空 —— 由 ensureMyId() 另外
     向名冊索引(以自己的信箱為鍵、只有自己讀得到)問出自己的學號。 */
  findMe(list) {
    const byId = list.find(s => s.id === this.classInfo.studentId);
    if (byId) return byId;

    const mail = (state.user && state.user.email || '').trim().toLowerCase();
    const byMail = mail && list.find(s => (s.email || '').trim().toLowerCase() === mail);
    if (byMail) {
      console.warn('[學生端] 名冊索引的 studentId 已失效,改用信箱比對');
      this.classInfo.studentId = byMail.id;
      return byMail;
    }
    return null;
  },

  /* 名單上沒有我的學號時,向名冊索引問一次正確的。 */
  async ensureMyId(list) {
    if ((list || []).some(s => s.id === this.classInfo.studentId)) return;
    const sid = await Cloud.myStudentId(this.classInfo.classId).catch(() => null);
    if (sid && list.some(s => s.id === sid)) {
      console.warn('[學生端] 登入索引的學號已失效,已用名冊索引補正');
      this.classInfo.studentId = sid;
    }
  },

  /* ============================================
     套用班級的公開資料
     ────────────────────────────────────────────
     來源有兩種,欄位名稱刻意一致,所以這裡不必分辨是哪一種:
       · classes/{id}/public/roster  —— 現在的來源,只含該公開的部分
       · 主文件 blob                 —— 老師還沒開過這個班時的退路

     為什麼要分開:主文件裡有全班的加分明細(含扣分原因)、測驗成績、
     可用積分與 Google 帳號。安全規則擋不了個別欄位,學生打開開發者
     工具就全部看得到 —— 積分互相看得到是刻意的,那些不是。
  ============================================ */
  applyClassData(src) {
    this.allStudents = src.students || [];
    this.rosterEntry = this.findMe(this.allStudents);
    if (src.rules) this.classRules = src.rules;
    this.shopItems = src.shopItems || [];
    this.classSkills = src.skills || null;
    this.arcadeCfg = src.arcade || null;
    this.featureCfg = src.features || null;
    this.privacyContact = src.contact || '';   // 隱私說明連結帶上導師填的信箱(見 privacyHref)
    this.readGroups(src);
    this.mergeMe();
  },

  /* this.student = 公開那筆 + 自己的私有那筆。

     順序是「私有先、公開後」,所以同時存在的欄位(姓名、累積經驗)
     以公開名冊為準 —— 私有那一份可能因為寫入失敗而落後一步,
     不能讓它把剛更新的分數蓋回舊的。

     私有那份讀不到時就只有公開的:畫面會少掉積分明細與測驗成績,
     但守護獸、排行榜、兌換都還在 —— 比整頁空白好。
     退回讀主文件時 rosterEntry 本來就是完整的那一筆,所以也對。 */
  mergeMe() {
    if (!this.rosterEntry) { this.student = null; return; }
    this.student = { ...(this.myPrivate || {}), ...this.rosterEntry };
    /* 改名卡結算了、明細還沒寫上來:先算進剩幾張,視窗才能馬上跳(3.14.0) */
    if (typeof this.settledUnseen === 'function' && typeof RENAME_CARD_ID !== 'undefined') {
      const extra = this.settledUnseen().filter(p => p.itemId === RENAME_CARD_ID).length;
      if (extra) this.student.renameLeft = (this.student.renameLeft || 0) + extra;
    }
    this.noteRenameCards();
  },

  /* 結算之後補讀明細:老師那一端存檔要等 3 秒,讀到跟上為止(最多四次) */
  rereadMine(n) {
    const waits = [2500, 2500, 3000, 5000];
    clearTimeout(this._buyReread);
    if (n >= waits.length) return;
    this._buyReread = setTimeout(async () => {
      await this.refreshMine();
      if (this.settledUnseen && this.settledUnseen().length) this.rereadMine(n + 1);
    }, waits[n]);
  },

  /* ============================================
     改名卡一送到就直接問新名字
     ────────────────────────────────────────────
     守護獸頁改成全螢幕房間之後,「✎ 改名」那顆按鈕留在舊版面裡,
     房間畫面上找不到 —— 孩子換到卡卻不知道去哪裡用。

     卡是老師那一端自動發的,會晚幾秒才到,所以不是在按下兌換的那一刻問,
     而是「剩幾張」變多的那一刻問。上次看到幾張記在這台裝置上:
     重新整理不會再問一次,按取消也不會一直追著問(之後用名字旁邊的按鈕)。
     私有那一份還沒讀到時不算 —— 那時候看到的 0 不是真的 0。
  ============================================ */
  noteRenameCards() {
    const s = this.student;
    if (!s || !this.classInfo || (this.useRoster && !this.myPrivate)) return;
    const left = s.renameLeft || 0;
    const key = `renameSeen:${this.classInfo.classId}:${this.classInfo.studentId}`;
    let seen = 0;
    try { seen = Number(localStorage.getItem(key)) || 0; } catch (e) { /* 沒有 localStorage 就當沒看過 */ }
    if (seen !== left) {
      try { localStorage.setItem(key, String(left)); } catch (e) { /* 存不了也不要緊 */ }
    }
    if (left > seen) this._askRename = true;
  },

  /* 正在答題、在地城裡打的時候不要跳出來 —— 嚴格模式下一跳視窗題目就作廢了。
     等他回到一般畫面再問。 */
  askRenameIfDue() {
    if (!this._askRename || this.activeQuiz || this.tQuestion) return;
    if (this.arcadeFullPage && this.arcadeFullPage()) return;
    this._askRename = false;
    setTimeout(() => this.renamePet(), 400);
  },

  /* ============================================
     幫守護獸改名
     ────────────────────────────────────────────
     次數是兌換改名卡來的,而且**真正扣次數的是老師那一端** ——
     學生寫不了班級資料,所以這裡只是送出請求。
     老師開著系統的話幾秒內就會套用(他那邊有監聽)。
  ============================================ */
  async renamePet() {
    const s = this.student;
    if (!s || (s.renameLeft || 0) <= 0) return;

    const now = s.petName || '';
    const want = (prompt(
      `幫你的守護獸取一個新名字(最多 ${PET_NAME_MAX} 個字):\n\n`
      + `這會用掉一張改名卡,你還有 ${s.renameLeft} 張。`, now) || '').trim();
    if (!want || want === now) return;

    if (want.length > PET_NAME_MAX) {
      toast(`名字最多 ${PET_NAME_MAX} 個字`);
      return;
    }

    try {
      await Cloud.requestPetRename(
        this.classInfo.classId, Cloud.uid, this.classInfo.studentId, want);
      /* 名字由老師那一端套用,所以這裡不能直接改 —— 直接改的話畫面上
         變了、雲端沒變,下一次重新整理又會變回去,那比不會改更糟。 */
      toast(`已送出:要改成「${want}」。老師那邊一開著就會生效。`, 6000);
    } catch (e) {
      console.error(e);
      toast('送出失敗:' + e.message);
    }
  },

  /* 自己那份私有資料(加分明細、可用積分、測驗成績、背包)。 */
  async refreshMine() {
    if (!this.useRoster || !this.classInfo.studentId) return;
    try {
      const p = await Cloud.loadMyPrivate(this.classInfo.classId, this.classInfo.studentId);
      if (!p) return;
      this.myPrivate = p;
      this.mergeMe();
      if (!this.activeQuiz) this.render();
      this.announceBadges();     // 老師那邊剛算出新徽章的話,跳一句提示
    } catch (e) {
      console.warn('[學生端] 讀取自己的明細失敗:', e.code || e.message);
    }
  },

  /* 老師一發分、一結算成績,學生畫面就跟著動。
     排行榜是即時的,搶答結果馬上看得到名次變化。 */
  watch() {
    if (this.unsub) this.unsub();

    const onData = src => {
      this.applyClassData(src);

      // 正在作答時不要重繪,會把已經選好的答案清掉
      if (this.activeQuiz) return;

      const before = this.lastScore;
      const now = this.student ? this.student.totalPoints : 0;
      this.lastScore = now;

      this.render();

      if (before !== undefined && now !== before) {
        /* 自己的分數動了,私有那一份(明細、可用積分)也跟著變,補讀一次。
           **只有被加分的那一位會多讀**,不是全班 —— 名冊推送給全班,
           但這一行只有分數真的變了的人會跑到。 */
        this.refreshMine();
      }
      if (before !== undefined && now > before) {
        toast(`✦ 獲得 ${now - before} 分!`);
      }
    };

    if (this.useRoster) {
      this.unsub = Cloud.watchPublicRoster(this.classInfo.classId,
        src => { if (src) onData(src); });
    } else {
      this.unsub = Cloud.watchClass(this.classInfo.classId, doc => onData(doc.blob || {}));
    }
  },

  async refresh() {
    const { classId } = this.classInfo;   // studentId 由 findMe() 決定(可能需要用信箱補正)

    /* 先試公開名冊。老師開過這個班就有 ——
       沒有的話(剛上線還沒開過)退回讀主文件,功能完全一樣,
       只是那一份含有不該給學生看的欄位。
       五個班都開過一次之後,主文件的讀取權限就會收成只有導師。 */
    let roster = null;
    try {
      roster = await Cloud.loadPublicRoster(classId);
    } catch (e) {
      console.warn('[學生端] 讀取公開名冊失敗,改讀主文件:', e.code || e.message);
    }
    this.useRoster = !!(roster && roster.students);

    if (this.useRoster) {
      await this.ensureMyId(roster.students);
      this.myPrivate = await Cloud.loadMyPrivate(classId, this.classInfo.studentId)
        .catch(e => {
          console.warn('[學生端] 讀取自己的明細失敗:', e.code || e.message);
          return null;
        });
      this.applyClassData(roster);
    } else {
      /* 退路:讀主文件。
         這條路以後會被安全規則關掉(主文件含有不該給學生看的欄位),
         到時候「名冊不存在」+「主文件讀不到」就是同一個原因:
         老師還沒用新版開過這個班。那句話要說得讓學生看得懂,
         不要丟一個「找不到班級資料」讓他以為自己走錯班。 */
      let doc = null;
      try {
        doc = await Cloud.loadClass(classId);
      } catch (e) {
        console.warn('[學生端] 主文件也讀不到:', e.code || e.message);
      }
      if (!doc) {
        document.getElementById('studentView').innerHTML = `
          <div class="student-loading">
            這個班級還沒準備好 ——<br>
            請老師開一下系統(開班時會自動完成),再重新整理這個頁面。
          </div>`;
        return false;
      }
      this.myPrivate = null;
      this.applyClassData(doc.blob || {});
    }

    /* 以下都是「有最好,沒有也還能用」的東西。
       之前任何一個被安全規則擋下來,整個登入就失敗,學生只看到一句
       Missing or insufficient permissions —— 守護獸、積分明明都讀到了
       卻什麼也看不到。改成各自獨立,壞掉的那塊退掉就好。 */
    this.degraded = [];

    // 老師還沒把選擇收進班級資料前,先用學生自己的選擇單顯示
    this.petChoice = this.student && this.student.pet
      ? null
      : await this.optional('守護獸選擇', () => Cloud.getMyPetChoice(classId, Cloud.uid), null);

    this.quizzes = await this.optional('測驗', () => Cloud.listQuizzesForStudent(classId), []);

    /* 作業。自己交過哪幾份要一起查 —— 不查的話,交過的作業
       每次進來都還是一副「沒交」的樣子,孩子會重交一遍。 */
    /* 房間的圖是額外的資產,載不到就安靜跳過 ——
       一個裝飾功能不該讓整個守護獸分頁壞掉。 */
    await PetRoom.load();
    if (PetRoom.available()) {
      const saved = await this.optional('房間',
        () => Cloud.getMyRoomLayout(classId, Cloud.uid), { placed: [], style: '' });
      PetRoom.setPlaced(saved.placed);
      /* 風格要先確認這位學生真的換過 —— 資料被改過也不會憑空多一種。 */
      if (saved.style && RoomShop.hasStyle(this.roomStudent(), saved.style)) {
        PetRoom.setStyle(saved.style);
      } else {
        PetRoom.setStyle(PetRoom.freeStyle());
      }
      /* 擺完就存。存不起來不要跳錯誤訊息打斷他 —— 這是裝飾,
         下次進來頂多回到上一次存成功的樣子。 */
      PetRoom.onChange = () => {
        this.checkRoomBadges();
        if (this.preview) return;
        Cloud.saveRoomLayout(classId, Cloud.uid,
          { placed: PetRoom.placed, style: PetRoom.style })
          .catch(e => console.warn('[房間] 存不起來:', e.message));
      };
      this.initRoomBadges(saved);
    } else {
      this.initRoomBadges({});
    }

    this.homework = await this.optional('作業',
      () => Cloud.listHomework(classId), []);
    this.myHwSubs = {};
    if (this.homework.length) {
      const rows = await this.optional('繳交紀錄',
        () => Cloud.listHomeworkSubs(classId, Cloud.uid), []);
      rows.filter(r => r.uid === Cloud.uid)
          .forEach(r => { this.myHwSubs[r.hwId] = r; });
    }

    await this.loadSkills();

    // 逐份查自己交過沒 — 開放中的測驗通常不多,這裡的查詢量很小
    this.submissions = {};
    this.qProgress = {};
    for (const q of this.quizzes) {
      if (q.scoreMode === 'perQuestion') {
        // 逐題搶答沒有交卷動作,進度看的是自己答過幾題
        const mine = await this.optional('作答進度',
          () => Cloud.listMyQuizAnswers(classId, q.id, Cloud.uid), {});
        this.qProgress[q.id] = Object.keys(mine).length;
      } else {
        const sub = await this.optional('作答紀錄',
          () => Cloud.getMySubmission(classId, q.id, Cloud.uid), null);
        if (sub) this.submissions[q.id] = sub;
      }
    }

    this.render();
  },

  /* 讀不到就退回預設值,並記下是哪一塊壞了 */
  async optional(label, fn, fallback) {
    try {
      return await fn();
    } catch (e) {
      /* 額度用完是另一回事:不是這一塊壞了,是整個專案今天不能再讀。
         講成「這些功能暫時讀不到」會讓老師去找錯的地方。 */
      if (Quota.note(e)) return fallback;
      console.warn(`[學生端] ${label} 讀取失敗:`, e.code || e.message);
      const why = e.code === 'permission-denied' ? '權限不足' : '讀取失敗';
      if (!this.degraded.some(d => d.label === label)) {
        this.degraded.push({ label, why });
      }
      return fallback;
    }
  },

  /* ---------- 主畫面 ---------- */

  render() {
    if (this.activeQuiz) {
      this.renderQuizPage();
      return;
    }

    this.askRenameIfDue();

    // 逐題搶答沒有交卷這一步,看題目答完了沒(和測驗那一頁的判斷一樣)
    const pending = this.quizzes.filter(q => q.scoreMode === 'perQuestion'
      ? (this.qProgress[q.id] || 0) < (q.questions || []).length
      : !this.submissions[q.id]).length;
    const s = this.student;
    /* 正在看的那一頁被收走了(戰紀打完、測驗結算)就退回守護獸。
       這件事本來掛在橫向分頁列裡面,那一列拿掉之後要自己做 ——
       漏掉的話孩子會停在一片空白上。 */
    this.dropDeadTab(pending);

    /* 守護獸這一頁是全螢幕的房間:頁首和下面那一長條收起來,
       只留左邊那條選單(見 js/student/09-room-hud.js)。
       房間還沒放進來(老師還沒 git pull)就退回原本的版面 ——
       沒有房間的全螢幕畫面是一片空白。 */
    if (this.tab === 'pet' && this.student && this.student.pet
        && typeof PetRoom !== 'undefined' && PetRoom.available()) {
      this.renderRoomPage(pending);
      return;
    }
    /* 我的島(3.43.0):老師打開、有守護獸、這台畫得出 3D 才是全螢幕的島;
       其他情況走下面一般的頁面(維護中、或說明為什麼還不能去) */
    if (this.tab === 'island' && this.islandReady()) {
      StudentIsland.page(this, pending);
      return;
    }
    if (this.arcadeFullPage && this.arcadeFullPage()) {
      this.renderArcadePage(pending);
      return;
    }

    /* 頁首和**所有**橫向的分頁列都收掉了 —— 班級姓名進了左邊那張
       資訊卡,去別的地方的路進了左邊那條選單,連「挑戰」底下那三項
       也是那條選單上的下拉。橫的留著只會和直的疊在一起。 */
    document.getElementById('studentView').innerHTML = `
      ${this.sideRailHtml(s, pending)}
      ${this.topRightHtml()}

      <main class="student-main has-rail ${this.tab === 'war' ? 'is-war' : ''}">
        ${(this.degraded || []).length ? `
          <div class="student-degraded">
            這些功能暫時讀不到:${this.degraded.map(d =>
              `${escapeHtml(d.label)}(${d.why})`).join('、')}。<br>
            守護獸與積分不受影響,請告訴老師看看。
          </div>` : ''}
        <div class="student-pane pane-${this.tab}${this._paneAnim ? ' is-switching' : ''}">
          ${this.tab === 'pet'  ? this.renderPetTab()  : ''}
          ${this.tab === 'rank' ? this.renderRankTab() : ''}
          ${this.tab === 'quiz' ? this.renderQuizTab() : ''}
          ${/^shop/.test(this.tab) ? this.renderShopTab() : ''}
          ${this.tab === 'homework' ? this.renderHomeworkTab() : ''}
          ${this.tab === 'war'  ? this.renderWarTab()  : ''}
          ${this.tab === 'blocks' ? this.renderBlocksTab() : ''}
          ${this.tab === 'logic' ? this.renderLogicTab() : ''}
          ${this.tab === 'arcade' ? this.renderArcadeTab() : ''}
          ${this.tab === 'achieve' ? this.renderAchieveTab() : ''}
          ${this.tab === 'island' ? this.renderIslandTab() : ''}
          ${this.tab === 'help' ? renderHelpFull('student', this.classRules) : ''}
        </div>
      </main>
    `;

    if (this.tab === 'blocks' && this.bkTask) this.bkRemount();
  },

  /* ---------- 全螢幕的房間 ----------
     這一頁刻意**不要**頁首 —— 它會把房間壓成一條細縫,而房間才是
     這一頁唯一要看的東西。去別的地方走左邊那條選單,和其他頁同一條。 */
  renderRoomPage(pending) {
    const s = this.student;
    document.getElementById('studentView').innerHTML = `
      <div class="room-page">
        ${PetRoom.html({ img: PetEngine.getImageSrc(s),
                         name: s.petName || '守護獸' })}
        ${this.roomPcHtml()}
        ${PetRoom.editing
          ? `<div class="room-trays">${this.roomTrayHtml(s)}</div>` : ''}
        ${/* 和其他頁同一條 —— 位置、順序、樣子都一樣,只有第一顆不同 */''}
        ${this.sideRailHtml(s, pending)}
        ${this.topRightHtml()}
        ${(this.degraded || []).length ? `
          <div class="room-degraded">這些功能暫時讀不到:${
            this.degraded.map(d => `${escapeHtml(d.label)}(${d.why})`).join('、')}</div>` : ''}
        ${this.pcHtml(s)}
        ${this.badgeWallHtml()}
      </div>`;
    PetRoom.mount();
    /* 房間轉動時電腦要跟著走。PetRoom 不認得學生端的東西,
       所以用一個 hook 掛上去,而不是讓它去呼叫 StudentApp。 */
    PetRoom.onFrame = () => this.syncRoomPc();
    PetRoom.onPc = () => this.openPc();
    PetRoom.onBadgeWall = () => this.openBadgeWall();
    PetRoom.onMail = () => { if (APP_INFO.feedbackUrl) window.open(APP_INFO.feedbackUrl, '_blank', 'noopener'); };
    this.syncRoomPc();      // 第一次畫完也要擺一次(位置是算出來的,不在 HTML 裡)
    /* 只掛一次。每次重畫都掛一個的話,上一節課的監聽還在,
       一節課下來會累積上百個。 */
    if (!this._pcResize) {
      this._pcResize = () => this.syncRoomPc();
      window.addEventListener('resize', this._pcResize);
    }

    const pc = document.getElementById('roomPc');
    if (pc) {
      /* 拖著房間轉的時候**不可以**誤觸。
         按下去記座標,放開時移動超過一點點就當成在轉房間,不是在點電腦。 */
      let from = null;
      pc.addEventListener('pointerdown', e => { from = { x: e.clientX, y: e.clientY }; });
      pc.addEventListener('click', e => {
        const moved = from
          ? Math.hypot(e.clientX - from.x, e.clientY - from.y) : 0;
        from = null;
        if (moved > 6) return;        // 這是一次拖曳,不是點擊
        this.openPc();
      });
    }
    /* 信箱同一套:拖著轉房間經過信箱,放開時不要跳出表單 */
    /* 門同一套:拖著轉房間經過門,放開時不要出門 */
    const door = document.getElementById('roomDoor');
    if (door) {
      let from = null;
      door.addEventListener('pointerdown', e => { from = { x: e.clientX, y: e.clientY }; });
      door.addEventListener('click', e => {
        const moved = from ? Math.hypot(e.clientX - from.x, e.clientY - from.y) : 0;
        from = null;
        if (moved > 6) return;
        this.goIsland(true);
      });
    }
    const mail = document.getElementById('roomMail');
    if (mail) {
      let from = null;
      mail.addEventListener('pointerdown', e => { from = { x: e.clientX, y: e.clientY }; });
      mail.addEventListener('click', e => {
        const moved = from ? Math.hypot(e.clientX - from.x, e.clientY - from.y) : 0;
        from = null;
        if (moved > 6) e.preventDefault();
      });
    }
  },

  /* 積木那一頁的編輯器是程式掛上去的,不是 HTML 字串的一部分。
     只要整頁重畫過(老師加分、題目更新都會),它就得重新掛回去,
     否則學生會看到一塊空白。 */
  bkRemount() {
    const host = document.getElementById('bkStuEditor');
    if (!host || host.children.length) return;
    const saved = this.myBlockWork[this.bkTask.id];
    const keep = (BlockEditor.value() || []).length
      ? BlockEditor.value() : ((saved && saved.program) || []);
    BlockEditor.mount('bkStuEditor', {
      program: keep,
      palette: this.bkTask.palette || null,
      onChange: p => { BlockSim.setProgram(p); this.bkResult = null; this.bkSyncButtons(); }
    });
    BlockSim.mount('bkStuSim', keep);
  },

  /* 我的島畫不畫得出來:開著、選好守護獸、3D 載好了 */
  islandReady() {
    return !this.featureOff('island') && typeof StudentIsland !== 'undefined'
      && !!(this.student && this.student.pet)
      && typeof PetRoom !== 'undefined' && PetRoom.available() && typeof THREE !== 'undefined';
  },
  /* 我的島走到一般頁面時(維護中由 feature-toggles.js 包在外面):說為什麼還不能去 */
  renderIslandTab() {
    if (!(this.student && this.student.pet)) return this.pageEmpty('🏝️', '先選好守護獸', '選好守護獸之後,從房間開門出去就是你的島。');
    if (typeof PetRoom !== 'undefined' && PetRoom.meta === null) return this.pageEmpty('🏝️', '島正在載入', '等一下下就好。');
    return this.pageEmpty('🏝️', '這台電腦畫不出 3D 的島', '換一台電腦或平板試試看;島上的功能都可以從左邊的選單去。');
  },

  setTab(tab) {
    // 離開積木那一頁時把正在做的那一題收起來,回來才是乾淨的題目清單
    if (this.tab === 'blocks' && tab !== 'blocks') { this.bkTask = null; this.bkResult = null; }
    this.tab = tab;
    /* 在選單上點「遊戲大廳」一律回到選遊戲的畫面(就算正在某一個遊戲的主畫面裡) */
    if (tab === 'arcade') this.arcadeGame = null;
    /* 只有真的在看蜂巢戰紀的時候才接戰況。
       不切的話,每個人一整天都在幫全班的每一次答對付讀取。 */
    if (typeof TerritoryGame !== 'undefined') TerritoryGame.setLive(tab === 'war');
    /* 只有「真的切分頁」時才播滑動動畫。
       render() 在老師加分、戰況更新時也會跑,那些不該動。 */
    this._paneAnim = true;
    this.render();
    this._paneAnim = false;
  },
};
