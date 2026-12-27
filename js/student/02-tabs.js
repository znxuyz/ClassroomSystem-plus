/* ============================================
   學生端 — 分頁畫面
   ────────────────────────────────────────────
   守護獸、排行榜、兌換、以及自選守護獸與積分紀錄。
   都是純粹把資料畫出來,沒有寫入動作。
============================================ */

Object.assign(StudentApp, {
  /* ---------- 功能的分類 ----------
     NAV 現在只剩兩個用途:算「挑戰」底下那一排要列哪幾項,
     以及每一項現在看不看得到、上面要掛幾(tabState)。
     去別的地方是左邊那條選單的事(js/student/09-room-hud.js)。

     為什麼挑戰要包在一起:測驗、蜂巢戰紀、積木冒險**是同一件事的三種形式**
     —— 都是「老師出題、孩子去闖」。分開平鋪的時候孩子看不出這層關係,
     而且這三個是來來去去的(測驗考完就收、戰紀打完就關),
     平鋪會讓整排分頁一直在變位置,孩子每次都要重新找。

     收起來之後怎麼不漏事情:大分類上的數字是**底下三項未完成的總和**,
     所以即使收著,「我還有兩件事沒做」這件事仍然看得到。 */
  NAV: [
    { key: 'pet',  name: '守護獸' },
    /* 守護獸島(3.43.0,預設關著):房間開門出去的那座島。老師沒打開時是維護中 */
    { key: 'island', name: '我的島' },
    { key: 'rank', name: '排行榜' },
    { key: 'challenge', name: '學習挑戰', items: [
      { key: 'quiz',   name: '測驗' },
      { key: 'war',    name: '蜂巢戰紀' },
      { key: 'blocks', name: '積木冒險' },
      { key: 'logic',  name: '邏輯挑戰' }
    ] },
    { key: 'homework', name: '作業' },
    { key: 'arcade', name: '遊戲大廳' },
    /* 成就分兩類:學園(每個班都有)與遊戲大廳(開了遊戲大廳才有)。
       孩子不用進遊戲就看得到自己收集了什麼 */
    { key: 'achieve', name: '成就' },
    /* 兌換也照挑戰的做法分成幾類。全部擠在一頁的時候,果實一排一排
       把家具推到很下面,孩子找不到自己想換的那一種。 */
    { key: 'store', name: '兌換', items: [
      { key: 'shopRoom',  name: '家具裝飾' },
      { key: 'shopFruit', name: '技能果實' },
      { key: 'shop',      name: '獎品' }
    ] },
    { key: 'help', name: '說明' }
  ],

  /* 每一個葉分頁「現在看不看得到」與「上面要掛幾」。
     看不到的直接不畫 —— 學生端和老師端不一樣,
     孩子看到一個點不開的分頁只會覺得被擋住。 */
  tabState(key, pending) {
    /* 測驗是常設的 —— 沒有考卷的時候仍然進得去,裡面是一塊
       「目前沒有待作答的測驗」的空狀態。把分頁整個收掉的話,
       孩子會以為功能不見了。戰紀和積木不一樣:那兩個本來就是
       老師開了才有的活動。 */
    if (key === 'quiz') return { live: true, badge: pending || 0 };
    if (key === 'war') {
      return { live: !!(typeof TerritoryGame !== 'undefined' && TerritoryGame.config
                        && TerritoryGame.config.status === 'running'), badge: 0 };
    }
    /* 作業:老師開放繳交的才看得到。一份都沒有的時候整個分頁收起來 ——
       孩子點進一片空白只會以為壞了。上面的數字是「還沒交幾份」。 */
    if (key === 'homework') {
      const list = this.homeworkList ? this.homeworkList() : [];
      return { live: list.length > 0, badge: this.homeworkPending() };
    }
    /* 兌換的三類:有上架才看得到。「獎品」是老師自己上架的實體獎品;
       整間商店都還沒上架時也留著它,裡面是「老師還沒上架」的空狀態 ——
       整個兌換不見的話,孩子會以為功能壞了。 */
    if (key === 'shop' || key === 'shopRoom' || key === 'shopFruit') {
      const n = this.shopCounts();
      if (key === 'shopRoom') return { live: n.room > 0, badge: 0 };
      if (key === 'shopFruit') return { live: n.fruit > 0, badge: 0 };
      return { live: n.normal > 0 || n.room + n.fruit === 0, badge: 0 };
    }
    if (key === 'blocks') {
      const list = this.blockTasks || [];
      return { live: list.length > 0,
               badge: list.filter(t => !(this.myBlockWork || {})[t.id]).length };
    }
    /* 遊戲大廳:老師沒打開的時候,feature-toggles.js 會把它換成「維護中」那一格 */
    if (key === 'achieve') return { live: true, badge: 0 };
    if (key === 'arcade') return { live: this.arcadeOn ? this.arcadeOn() : false, badge: 0 };
    /* 有新版本、這台電腦還沒看過 → 「說明」亮一個 1 */
    if (key === 'help') return { live: true, badge: typeof AppInfo !== 'undefined' && AppInfo.hasNew() ? 1 : 0 };
    return { live: true, badge: 0 };
  },

  /* 這個葉分頁屬於哪一個大分類 */
  groupOf(tab) {
    const g = this.NAV.find(x => x.key === tab
      || (x.items || []).some(i => i.key === tab));
    return g ? g.key : 'pet';
  },

  /* 橫向的分頁列**全部拿掉了** —— 去別的地方、以及「挑戰」底下
     那三項的切換,統一在左邊那條選單上(js/student/09-room-hud.js)。
     留一條橫的在上面只會和直的那條疊在一起。

     正在看的那一頁被收走了(測驗結算、戰紀打完)就退回守護獸 ——
     不退的話孩子會停在一片空白上。這件事每次重畫都要檢查一次。 */
  dropDeadTab(pending) {
    if (!this.tabState(this.tab, pending).live) this.tab = 'pet';
  },

  /* 整頁空白的提示。
     本來這幾頁只有一行灰字(「目前沒有待作答的測驗」)飄在整片空白上,
     看起來像壞掉。給它一個圖示和一句「什麼時候會出現」,
     小朋友才知道不是自己的問題。
     卡片裡面那種小空狀態(積分紀錄)維持原樣,不要用這個。 */
  pageEmpty(icon, title, hint) {
    return `
      <div class="student-empty is-page">
        <div class="student-empty-icon">${icon}</div>
        <div class="student-empty-title">${escapeHtml(title)}</div>
        ${hint ? `<div class="student-empty-hint">${escapeHtml(hint)}</div>` : ''}
      </div>`;
  },

  /* ---------- 分頁:我的守護獸 ---------- */

  /* 守護獸這一頁平常是全螢幕的房間(StudentApp.renderRoomPage),
     不會走到這裡。會走到這裡的只有三種情況,各自只放一樣東西:
       · 還沒選守護獸 → 只有選守護獸的畫面
       · 選好了、老師還沒收進班級資料 → 只有那張「靈卵」卡
       · 這台電腦畫不出 3D 房間(沒有 WebGL)→ 房間電腦裡那三頁直接攤開
     舊的主畫面(守護獸卡 + 技能面板 + 積分紀錄排兩欄)已經拿掉了 ——
     它和房間是同一份資料的兩種畫法,留著只會在第一次登入時跟選守護獸擠在一起。 */
  renderPetTab() {
    const s = this.student;
    if (!s || !s.pet) {
      return `<section class="student-pet-solo">${
        this.petChoice ? this.renderPendingPet() : this.renderPetPicker()}</section>`;
    }
    return `
      <section class="student-pet-solo">
        <div class="student-empty-hint" style="margin-bottom:12px;">
          這台電腦顯示不了守護獸房間,先用簡易版看資料。換一台電腦或更新瀏覽器就看得到房間。
        </div>
        <div class="student-pet-flat">
          ${this.pcPetHtml(s)}
          <div class="pc-sec-title">本週積分</div>
          ${this.renderWeekCard(s)}
          <div class="pc-sec-title">積分紀錄</div>
          ${this.renderHistory()}
        </div>
      </section>`;
  },

  /* 擺設模式下面那兩排:房間風格、以及買到的家具。
     全螢幕的房間用的(見 renderRoomPage)。 */
  roomTrayHtml(s) {
    const mine = this.roomStudent();
    const owned = RoomShop.owned(mine);
    const inRoom = new Set(PetRoom.placed.map(p => p.id));
    const styles = RoomShop.ownedStyles(mine);

    return `
      ${styles.length > 1 ? `
        <div class="room-tray">
          <span class="room-tray-label">房間風格</span>
          ${styles.map(id => {
            const st = PetRoom.styleById(id);
            if (!st) return '';
            return `<button class="room-tray-item ${PetRoom.style === id ? '' : 'is-out'}"
                       onclick="StudentApp.pickRoomStyle('${id}')">
                      ${PetRoom.style === id ? '✓' : ''} ${escapeHtml(st.name)}
                    </button>`;
          }).join('')}
        </div>` : ''}
      <div class="room-tray">
        <span class="room-tray-label">家具</span>
        ${owned.length ? owned.map(id => {
          const it = PetRoom.itemById(id);
          if (!it) return '';
          const on = inRoom.has(id);
          return `<button class="room-tray-item ${on ? '' : 'is-out'}"
                     onclick="StudentApp.toggleRoomItem('${id}')">
                    ${on ? '✓' : '＋'} ${escapeHtml(it.name)}
                  </button>`;
        }).join('')
        : '<span class="room-tray-empty">還沒有家具 —— 到兌換商店看看</span>'}
      </div>`;
  },

  /* ---------- 這禮拜 ----------
     累積經驗與可用積分都是「總量」,看不出最近有沒有在進步。
     小朋友真正關心的是「我這禮拜拿了幾分」、「比上禮拜多還是少」。

     一週從星期一算起(和老師的課表一致,也和蜂巢戰紀的週次同一天)。
     七根小柱子是這一週每天的淨得分,今天那一根標起來 ——
     「昨天被扣了兩分」這種事,看圖比看清單快。 */

  weekStart(t) {
    const d = new Date(t);
    d.setHours(0, 0, 0, 0);
    // getDay():星期日是 0,我們要的是「星期一為一週之始」
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    return d.getTime();
  },

  renderWeekCard(s) {
    const WEEK = 7 * 86400000;
    const start = this.weekStart(Date.now());
    const hist = (s.history || []).filter(r => r.time);

    const sum = (from, to) => hist
      .filter(r => r.time >= from && r.time < to)
      .reduce((a, r) => a + (r.points || 0), 0);

    const now = sum(start, start + WEEK);
    const prev = sum(start - WEEK, start);
    const diff = now - prev;

    // 每天的淨得分,星期一到星期日
    const days = Array.from({ length: 7 }, (_, i) =>
      sum(start + i * 86400000, start + (i + 1) * 86400000));

    /* 被扣分的那天要往**下**長,不能只靠顏色區分 ——
       綠配紅在紅綠色弱的眼睛裡幾乎是同一個顏色(實測 ΔE 6.6,
       安全線是 8),所以方向才是真正可靠的那個訊號。
       零線的位置依「最多往下幾分」決定,七根柱子共用同一條線。 */
    const SLOT = 52;                       // 柱子區的高度(px),和 CSS 一致
    const maxUp = Math.max(0, ...days);
    const maxDown = Math.max(0, ...days.map(v => -v));
    const zero = maxDown === 0 ? 0
      : Math.round(SLOT * maxDown / (maxUp + maxDown));
    const todayIdx = Math.floor((Date.now() - start) / 86400000);
    const names = ['一', '二', '三', '四', '五', '六', '日'];

    const bars = days.map((v, i) => {
      // 最小 3px:那天真的有加減分就要看得到,不然和「沒紀錄」分不出來
      const px = v > 0 ? Math.max(3, Math.round((SLOT - zero) * v / (maxUp || 1)))
               : v < 0 ? Math.max(3, Math.round(zero * -v / (maxDown || 1)))
               : 0;
      const cls = v > 0 ? 'pos' : v < 0 ? 'neg' : 'zero';
      return `
        <div class="week-bar-col ${i === todayIdx ? 'today' : ''} ${
          i > todayIdx && v === 0 ? 'future' : ''}">
          <div class="week-bar-slot">
            <div class="week-zero"></div>
            ${v === 0 ? '' : `<div class="week-bar ${cls}" style="height:${px}px"
                 title="${v > 0 ? '+' : ''}${v} 分"></div>`}
          </div>
          <div class="week-bar-day">${names[i]}</div>
        </div>`;
    }).join('');

    const trend = prev === 0 && now === 0 ? '這禮拜還沒有紀錄'
      : diff > 0 ? `比上禮拜多 ${diff} 分`
      : diff < 0 ? `比上禮拜少 ${-diff} 分`
      : '和上禮拜一樣';

    return `
      <section class="week-card">
        <div class="week-card-head">
          <span class="week-card-label">這禮拜拿到</span>
          <span class="week-card-num ${now < 0 ? 'neg' : ''}">${now > 0 ? '+' : ''}${now}</span>
        </div>
        <div class="week-bars" style="--zero:${zero}px">${bars}</div>
        <div class="week-card-trend">${escapeHtml(trend)}</div>
      </section>`;
  },

  /* ---------- 分頁:測驗 ---------- */

  /* 3.53.0:一份測驗的狀態和卡片 HTML 拆出來,原本那一頁和島上的學習塔(js/student/13i-scene-quiz.js)共用。
     state:result 已公布、open 可以作答(含繼續作答)、done 已交卷等公布、closed 已結束 */
  quizItem(q) {
    const results = (this.student && this.student.quizResults) || {};
    const race = q.scoreMode === 'perQuestion';
    const answered = race ? (this.qProgress[q.id] || 0) : 0;
    const done = race ? answered >= q.questions.length : !!this.submissions[q.id];
    const r = results[q.id];
    const waiting = !!q.settleAt && Date.now() < q.settleAt;

    let action, state, tag;
    if (r) {
      state = 'result'; tag = `+${r.awarded} 分`;
      action = `<span class="student-quiz-score">+${r.awarded} 分</span>`;
    } else if (race && !done && q.status === 'open') {
      state = 'open'; tag = answered > 0 ? `繼續作答 ${answered}/${q.questions.length}` : '開始作答';
      action = `<button class="btn btn-accent btn-small"
                    onclick="StudentApp.openQuiz('${q.id}')">${
                      answered > 0 ? `繼續作答 (${answered}/${q.questions.length})` : '開始作答'
                    }</button>`;
    } else if (done) {
      state = 'done'; tag = (race ? '已答完' : '已交卷') + (waiting ? ' · ' + formatSettleAt(q.settleAt) + ' 公布' : '');
      /* 🔁 重來:交卷之後、老師結算之前,挑幾題重答。
         逐題搶答沒有「重答」這回事(一題一份、只能建立不能改),
         所以只給一般測驗用。 */
      const canRedo = !race && this.canUse('quiz_redo') && q.status === 'open';
      action = `<span class="student-quiz-done">✓ ${race ? '已答完' : '已交卷'}${
          waiting ? '<br><small>' + formatSettleAt(q.settleAt) + ' 公布</small>' : ''}${
          canRedo ? `<br><button class="btn btn-ghost btn-small" style="margin-top:6px;"
                       onclick="StudentApp.openRedo('${q.id}')"
                       title="挑 ${this.skillPower('quiz_redo')} 題重答,只取比較好的那一次"
                       >🔁 重來(剩 ${this.skillLeft('quiz_redo')})</button>` : ''}</span>`;
    } else if (q.status !== 'open') {
      state = 'closed'; tag = '已結束';
      action = '<span class="student-quiz-done">已結束</span>';
    } else {
      state = 'open'; tag = '開始作答';
      action = `<button class="btn btn-accent btn-small"
                    onclick="StudentApp.openQuiz('${q.id}')">開始作答</button>`;
    }

    const meta = `${q.questions.length} 題${q.dueDate ? ' · 截止 ' + q.dueDate : ''}${q.scoreMode === 'topN' ? ` · 前 ${q.topN} 名得分` : ''}`;
    const cardHtml = `
      <div class="student-quiz-card ${done ? 'done' : ''}">
        <div class="student-quiz-main">
          <div class="student-quiz-title">${escapeHtml(q.title)}</div>
          <div class="student-quiz-meta">
            ${q.questions.length} 題${q.dueDate ? ' · 截止 ' + q.dueDate : ''}
            ${q.scoreMode === 'topN' ? ` · 前 ${q.topN} 名得分` : ''}
          </div>
          ${r ? this.renderMyQuizResult(q, r) : ''}
          ${!r && q.status === 'open' ? this.renderQuizSkills(q) : ''}
        </div>
        ${action}
      </div>`;
    return { id: q.id, title: q.title, meta, state, tag, cardHtml };
  },

  renderQuizTab() {
    if (this.quizzes.length === 0) {
      return this.pageEmpty('✎', '目前沒有待作答的測驗',
        '老師開放測驗時會出現在這裡。答對拿到的分數會變成守護獸的經驗。');
    }
    return `<div class="quiz-grid">` + this.quizzes.map(q => this.quizItem(q).cardHtml).join('') + `</div>`;
  },

  /* 島上的學習塔用:每一份測驗一層 */
  quizData() {
    return { items: this.quizzes.map(q => this.quizItem(q)) };
  },

  /* 測驗卡片上的技能。只在「還沒結算」時給用 ——
     結算完才用就沒意義了,而且老師那邊也不會再重算。
     保險只對搶分類的測驗有用,所以其他類型不顯示。 */
  renderQuizSkills(q) {
    if (!this.skillsOn()) return '';
    const race = q.scoreMode === 'topN' || q.scoreMode === 'perQuestion';
    // 保險只對搶分類有意義(其他模式答對就有分,沒有「沒進名次」這回事)
    const list = ['quiz_double', 'quiz_insure', 'quiz_gift']
      .filter(id => id !== 'quiz_insure' || race)
      .filter(id => this.owns(id) && SkillEngine.usesAt(id, this.myStage()) > 0)
      .map(id => SkillEngine.byId(id));
    if (list.length === 0) return '';

    return `
      <div class="quiz-skill-row">
        ${list.map(sk => {
          const used = this.quizSkillUsed(sk.id, q.id);
          const left = this.skillLeft(sk.id);
          const lv = SkillEngine.levelAt(sk.id, this.myStage());
          return `<button class="skill-chip ${used ? 'on' : ''}"
                    ${used || left <= 0 ? 'disabled' : ''}
                    title="${escapeHtml(sk.desc + ' — ' + (lv.text || ''))}"
                    onclick="StudentApp.useQuizSkill('${sk.id}', '${q.id}')">
                    ${skillIconHtml(sk, 18)} ${escapeHtml(sk.name)}${
                      used ? ' ✓' : `<small>剩 ${left}</small>`}</button>`;
        }).join('')}
      </div>`;
  },

  /* 成績公布後,學生看得到自己每一題的對錯。
     marks 是老師端批改時存下來的 '1/0/-' 字串,裡面沒有正確答案。 */
  renderMyQuizResult(quiz, r) {
    const marks = r.marks || '';
    const ranks = (r.qRanks || '').split(',');     // 逐題搶答才有

    const dots = quiz.questions.map((q, i) => {
      const m = marks[i] || '-';
      const rank = Number(ranks[i] || 0);
      const label = m === '1' ? '✓' : m === '0' ? '✗' : '—';
      const cls = m === '1' ? 'ok' : m === '0' ? 'no' : 'skip';
      // 這一題搶到名次的話,把名次標在格子上
      return `<span class="qmark ${cls} ${rank ? 'won' : ''}"
                title="第 ${i + 1} 題${rank ? ':第 ' + rank + ' 個答對' : ''}"
              >${rank ? rank : label}</span>`;
    }).join('');

    const fast = ranks.filter(x => Number(x) > 0).length;

    return `
      <div class="student-quiz-result">
        <div class="sqr-line">
          答對 <strong>${r.score}/${r.total}</strong> 題
          ${quiz.scoreMode === 'perQuestion'
            ? ` · 搶到 <strong>${fast}</strong> 題的前 ${quiz.topN} 名`
            : ''}
          ${quiz.scoreMode === 'topN' && r.rank ? ` · 第 <strong>${r.rank}</strong> 名` : ''}
          ${r.awarded === 0 && quiz.scoreMode === 'topN'
            ? ' <span class="sqr-miss">(未進得分名額)</span>' : ''}
          ${r.skillNote ? ` <span class="sqr-skill">${escapeHtml(r.skillNote)}</span>` : ''}
        </div>
        <div class="sqr-marks">${dots}</div>
        ${quiz.scoreMode === 'perQuestion'
          ? '<div class="sqr-legend">格子裡的數字 = 那一題你是第幾個答對的</div>' : ''}
      </div>`;
  },

  /* ---------- 分頁:兌換商店 ----------
     學生按下兌換只是送出一張申請單,實際扣點在老師端執行。
     所以這裡顯示的餘額純粹是給孩子參考,不是判斷的依據。

     技能果實與改名卡是系統內建的,老師不必親手交什麼東西給學生,
     所以扣完點就直接記成已發放(見 isSystemShopItem),
     紀錄上寫「可以使用了」而不是「等老師發放」。 */

  /* 這位學生還有幾顆星可以花。
     earned 來自公開名冊(每個人都看得到,星星榜要用),
     spent 來自他自己那一份私有資料 —— 兩個數字分開存,
     重做一題讓星星長回來也不會多出餘額。 */
  myStars() {
    /* this.student 是「公開名冊 + 自己那一份」合起來的,
       earned 來自公開那一份(星星榜要用)、spent 來自私有那一份,
       所以兩個都在這裡讀得到;退回讀主文件時也一樣。 */
    const me = this.student || {};
    return Math.max(0, (me.starsEarned || 0) - (me.starSpent || 0));
  },

  /* ---------- 一張獎品卡 ----------
     抽成一支是因為下面要分好幾區畫(一般獎品、各領域的技能果實),
     每一區複製一份的話,改價錢顯示、改按鈕狀態就得改好幾個地方。 */
  prizeCard(item, env) {
    const soldOut = item.stock !== null && item.stock <= 0;
    const waiting = env.pending.includes(item.id);
    /* 雙貨幣:老師可以只填一種價錢。
       兩種都填就兩顆按鈕,買得起哪一種就亮哪一種。 */
    const byPoint = Number(item.price) > 0 || !(Number(item.starPrice) > 0);
    const byStar = Number(item.starPrice) > 0;
    const tooPoor = byPoint && env.points < item.price;
    const tooFew = byStar && env.stars < item.starPrice;
    // 技能果實用技能自己的圖示(帶統一外框),其他獎品照舊用 emoji
    const fruitOf = SkillEngine.skillOfFruit(item.id);
    /* 已經有的果實不能再買。按下去本來就會被擋,但按鈕該先變灰 ——
       讓學生按了才被拒絕是很差的體驗 */
    /* 已經有的不能再買。按下去本來就會被擋,但按鈕該先變灰 ——
       讓學生按了才被拒絕是很差的體驗。家具同理,一件只需要一個。 */
    const roomOf = RoomShop.rawId(item.id);
    const styleOf = RoomShop.rawStyleId(item.id);
    const mine = this.roomStudent();
    const owned = (!!fruitOf && SkillEngine.owns(this.student, fruitOf.id))
               || (!!roomOf && RoomShop.has(mine, roomOf))
               || (!!styleOf && RoomShop.hasStyle(mine, styleOf));
    // 兩種都付不起才算真的買不起
    const broke = (!byPoint || tooPoor) && (!byStar || tooFew);
    /* 老師把這個領域的技能果實關掉了(設定 → 功能開關) */
    const maint = !!fruitOf && !owned && this.fruitAreaOn && !this.fruitAreaOn(fruitOf.area);
    const disabled = soldOut || broke || waiting || owned || maint;

    return `
      <div class="prize-card ${disabled ? 'disabled' : ''} ${fruitOf ? 'is-fruit' : ''}">
        <div class="prize-icon">${fruitOf
          ? skillIconHtml(fruitOf, 56)
          : escapeHtml(item.icon || '🎁')}</div>
        <div class="prize-body">
          <div class="prize-name">${escapeHtml(styleOf && PetRoom.styleById(styleOf)
            ? PetRoom.styleById(styleOf).name + '(房間風格)' : item.name)}</div>
          ${item.description
            ? `<div class="prize-desc">${escapeHtml(item.description)}</div>` : ''}
          ${/* 兩種幣都能買的時候,兩顆按鈕上寫的就是兩個價錢 ——
                 下面再寫一次會變成同一張卡上出現兩組「30 點 ★ 6」。 */''}
          <div class="prize-meta">
            ${byPoint && !(byStar && !disabled)
              ? `<span class="prize-price">${item.price} 點</span>` : ''}
            ${byStar && !(byPoint && !disabled)
              ? `<span class="prize-price is-star">★ ${item.starPrice}</span>` : ''}
            ${item.stock !== null
              ? `<span class="prize-stock">${soldOut ? '已兌完' : '剩 ' + item.stock + ' 份'}</span>`
              : ''}
          </div>
        </div>
        ${owned || waiting || soldOut || maint ? `
        <button class="btn btn-accent btn-small" disabled>
          ${owned ? '已擁有' : maint ? '維護中' : waiting ? (this.isAutoItem(item.id) ? '已兌換' : '處理中') : '已兌完'}
        </button>` : broke ? `
        <button class="btn btn-accent btn-small is-short"
                onclick="StudentApp.buy('${item.id}','${byPoint ? 'point' : 'star'}')">
          ${byPoint && byStar
              ? `還差 ${Math.min(item.price - env.points, item.starPrice - env.stars)}`
              : byStar ? `還差 ${item.starPrice - env.stars} ★`
                       : `還差 ${item.price - env.points} 點`}
        </button>` : `
        <div class="prize-pay">
          ${byPoint ? `<button class="btn btn-accent btn-small ${tooPoor ? 'is-short' : ''}"
                  onclick="StudentApp.buy('${item.id}','point')"
                  >${tooPoor ? `還差 ${item.price - env.points} 點`
                      : byStar ? `${item.price} 點` : '兌換'}</button>` : ''}
          ${byStar ? `<button class="btn btn-small btn-star ${tooFew ? 'is-short' : ''}"
                  onclick="StudentApp.buy('${item.id}','star')"
                  >${tooFew ? `還差 ${item.starPrice - env.stars} ★` : `★ ${item.starPrice}`}</button>` : ''}
        </div>`}
      </div>`;
  },

  /* ---------- 兌換分成三類 ---------- */
  SHOP_KIND(id) {
    if (typeof ArcadeShop !== 'undefined' && ArcadeShop.isPass(id)) return 'arcade';   // 在遊戲大廳那一頁換
    if (RoomShop.isRoomThing(id)) return 'room';
    if (SkillEngine.isFruit(id)) return 'fruit';
    return 'normal';
  },

  shopCounts() {
    const n = { room: 0, fruit: 0, normal: 0, arcade: 0 };
    (this.shopItems || []).filter(i => i.active).forEach(i => { n[this.SHOP_KIND(i.id)]++; });
    return n;
  },

  /* 系統內建的虛擬獎品(家具、房間風格、技能果實、改名卡)不必等老師確認 ——
     老師那一端開著就會自動扣點、自動發放(見 js/feature-shop.js 的 isSystemShopItem)。
     學生這一端在那之前就先**當作已經有了**:送出的那一刻家具就擺得進房間,
     不用等。萬一老師那一端判定不成立(例如點數其實不夠),申請單會變成
     「未成立」,這裡就自然不再算他有。 */
  isAutoItem(itemId) {
    return RoomShop.isRoomThing(itemId) || SkillEngine.isFruit(itemId)
        || (typeof ArcadeShop !== 'undefined' && ArcadeShop.isPass(itemId))
        || itemId === RENAME_CARD_ID;
  },

  /* 「還在路上」的申請:送出了還沒結算的,加上老師已經結算、自己的明細還沒寫上來的(settledUnseen) */
  pendingBuys() {
    return (this.myPurchases || []).filter(p => p.status === 'pending').concat(this.settledUnseen());
  },

  /* ============================================
     老師結算了、自己的明細(mine/{學號})還沒跟上的兌換(3.14.0)
     ────────────────────────────────────────────
     老師那一端是「先把申請單改成已結算,再存檔」,而存檔會等 3 秒(CLOUD_SAVE_DELAY)才寫。
     學生這邊一看到申請單結算,就不算「在路上」了,可是背包、可用積分、改名次數還是舊的 ——
     畫面會退回「還沒開啟 / 用 X 點開啟」,孩子以為沒買到又按一次(遊戲大廳要按第二次、
     改名卡不跳視窗都是這個)。所以明細的時間戳(at,老師寫的)早於結算時間的,照樣算在路上。
     兩分鐘還沒跟上就不算了,免得兩台電腦時鐘差太多一直卡著。
  ============================================ */
  settledUnseen() {
    const mine = this.myPrivate;
    if (!this.useRoster || !mine) return [];
    const at = Number(mine.at) || 0, now = Date.now();
    return (this.myPurchases || []).filter(p => (p.status === 'paid' || p.status === 'delivered')
      && p.settledAt > at && now - p.settledAt < 120000);
  },

  /* 房間用的「我」:背包 + 還在路上的家具與風格 */
  roomStudent() {
    const s = this.student || {};
    const extra = this.pendingBuys().map(p => p.itemId).filter(id => RoomShop.isRoomThing(id));
    return extra.length ? Object.assign({}, s, { inventory: (s.inventory || []).concat(extra) }) : s;
  },

  /* 畫面上給孩子看的餘額要扣掉還在路上的那幾筆 ——
     不扣的話,同一份點數可以連按好幾件,結算時後面幾件才被退回來。 */
  pendingCost(cur) {
    return this.pendingBuys().filter(p => (p.currency === 'star') === (cur === 'star'))
      .reduce((a, p) => a + (Number(p.settledPrice != null ? p.settledPrice : p.requestedPrice) || 0), 0);
  },

  renderShopTab() {
    const all = (this.shopItems || []).filter(i => i.active);
    const points = Math.max(0, (this.student ? this.student.currentPoints : 0) - this.pendingCost('point'));
    const stars = Math.max(0, this.myStars() - this.pendingCost('star'));
    const env = { points, stars,
      pending: this.pendingBuys().map(p => p.itemId) };

    const balance = `
      <div class="prize-balance">
        <span>我的可用積分</span>
        <strong>${points}</strong>
        ${(this.student && this.student.starsEarned)
          ? `<span class="prize-balance-star" title="積木冒險拿到的星星,也可以在這裡花掉">
               <span>星星</span><strong>★ ${stars}</strong></span>` : ''}
      </div>`;

    if (all.length === 0) {
      return balance + this.pageEmpty('🎁', '老師還沒上架任何獎品',
        '獎品上架之後,就可以用可用積分來換。');
    }

    const kind = this.tab === 'shopRoom' ? 'room' : this.tab === 'shopFruit' ? 'fruit' : 'normal';
    const items = all.filter(i => this.SHOP_KIND(i.id) === kind);
    const grid = list => `<div class="prize-grid">${list.map(i => this.prizeCard(i, env)).join('')}</div>`;
    let body = '';

    if (kind === 'room') {
      const styles = items.filter(i => RoomShop.isStyle(i.id));
      const furniture = items.filter(i => RoomShop.isFurniture(i.id));
      body = `
        ${styles.length ? `
          <div class="prize-group-title">🏠 房間風格<small>整間房間換一套:牆、地板、窗戶、燈、書桌都會變</small></div>
          ${grid(styles)}` : ''}
        ${furniture.length ? `
          <div class="prize-group-title">🪑 家具<small>換到馬上就能擺進房間,不用等老師</small></div>
          ${grid(furniture)}` : ''}`;
    } else if (kind === 'fruit') {
      const groups = groupByArea(items, it => {
        const sk = SkillEngine.skillOfFruit(it.id);
        return sk && sk.area;
      });
      body = `
        <div class="prize-group-title">✦ 技能果實<small>買一次就永久擁有,
          守護獸每進化一階就更強</small></div>
        ${groups.map(g => `
          <div class="prize-subgroup">
            <div class="prize-subtitle">${g.info.icon} ${escapeHtml(g.info.name)}</div>
            ${grid(g.items)}
          </div>`).join('')}`;
    } else {
      body = items.length ? grid(items)
        : this.pageEmpty('🎁', '老師還沒上架獎品', '老師上架之後,就可以用可用積分來換。');
    }

    return `${balance}${body}${this.renderMyPurchases(kind)}`;
  },

  renderMyPurchases(kind) {
    const list = (this.myPurchases || [])
      .filter(p => !kind || this.SHOP_KIND(p.itemId) === kind)
      /* 家具、房間風格、技能果實換了就直接能用,不必看紀錄;
         只有「沒成立」(點數其實不夠)要讓學生知道為什麼沒拿到 */
      .filter(p => !['room', 'fruit'].includes(this.SHOP_KIND(p.itemId)) || p.status === 'rejected')
      .filter(p => p.status !== 'pending' || this.isAutoItem(p.itemId))
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
      .slice(0, 10);
    if (list.length === 0) return '';

    const label = p => ({
      pending: '兌換成功',
      paid: p.currency === 'star' ? '已扣星星,等老師發放' : '已扣點,等老師發放',
      delivered: '已領取',
      rejected: '未成立',
      refunded: p.currency === 'star' ? '已退星星' : '已退點'
    })[p.status] || p.status;

    return `
      <section class="student-section">
        <div class="student-section-title">我的兌換紀錄</div>
        <div class="student-history">
          ${list.map(p => `
            <div class="student-history-row">
              <span class="student-history-reason">
                ${escapeHtml(p.itemIcon || '🎁')} ${escapeHtml(p.itemName)}
                <span class="prize-status ${p.status}">${
                  (p.status === 'delivered' && p.auto) || (p.status === 'paid' && this.isAutoItem(p.itemId))
                    ? '可以使用了' : label(p)
                }</span>
                ${p.status === 'rejected' && p.reason
                  ? `<span class="prize-reason">${escapeHtml(p.reason)}</span>` : ''}
              </span>
              <span class="student-history-points neg">
                ${p.settledPrice != null
                  ? (p.currency === 'star' ? '-★' + p.settledPrice : '-' + p.settledPrice)
                  : p.status === 'pending'
                    ? (p.currency === 'star' ? '-★' + p.requestedPrice : '-' + p.requestedPrice) : ''}
              </span>
            </div>`).join('')}
        </div>
      </section>`;
  },

  async buy(itemId, currency) {
    /* 送出中再按一次:上一筆還沒算進「處理中」,餘額檢查會放行,變成換兩次 */
    if (this._buying) return;
    this._buying = true;
    try { await this.buyOnce(itemId, currency); } finally { this._buying = false; }
  },

  async buyOnce(itemId, currency) {
    const item = (this.shopItems || []).find(i => i.id === itemId);
    if (!item) return;
    const cur = currency === 'star' ? 'star' : 'point';
    const cost = cur === 'star' ? Number(item.starPrice) : Number(item.price);
    const unit = cur === 'star' ? '★' : '點';
    if (cur === 'star' && !(cost > 0)) { toast('這項獎品不能用星星換'); return; }
    /* 3.42.0:安全規則要價錢是 0 以上的數字,價錢沒設好的獎品先擋下來說清楚(不然送出去會被拒絕) */
    if (!(cost >= 0)) { toast('這項獎品的價錢還沒設定好,請老師檢查一下'); return; }

    /* 不夠就直接跳框說清楚,不送出申請(以前按鈕是灰的、按了沒反應) */
    const have = cur === 'star'
      ? Math.max(0, this.myStars() - this.pendingCost('star'))
      : Math.max(0, (this.student ? this.student.currentPoints : 0) - this.pendingCost('point'));
    if (cost > have) {
      alert(`${cur === 'star' ? '星星' : '點數'}不夠喔!\n\n「${item.name}」要 ${cost} ${unit},` +
            `你現在有 ${have} ${unit},還差 ${cost - have} ${unit}。`);
      return;
    }

    const fruit = SkillEngine.skillOfFruit(item.id);
    if (fruit && SkillEngine.owns(this.student, fruit.id)) {
      toast('這顆果實你已經有了,一個技能買一次就永久擁有');
      return;
    }
    if (!confirm(fruit
        ? `用 ${cost} ${unit}買「${item.name}」嗎?\n\n` +
          `買一次就永久擁有,守護獸每進化一次這個技能就更強。\n\n` +
          SkillEngine.fruitDescription(fruit)
        : `用 ${cost} ${unit}兌換「${item.name}」嗎?`)) return;

    /* 議價要先登記,再把它的 id 寫進申請單 —— 老師結算時照著打折。
       取消或用不了就是原價兌換。技能果實本身不給打折(買一次就永久)。 */
    /* 議價只打積分的折 —— 星星沒有「折扣」這回事(數字太小,
       打完折常常和原價一樣,孩子會覺得被騙)。 */
    const useId = (cur === 'point' && this.skillsOn() && !SkillEngine.isFruit(item.id))
      ? await this.askDiscount(item) : null;

    try {
      const pid = await Cloud.createPurchase(this.classInfo.classId, Cloud.uid, {
        studentId: this.classInfo.studentId,
        studentName: this.classInfo.name,
        itemId: item.id,
        itemName: item.name,
        itemIcon: item.icon || '🎁',
        currency: cur,
        requestedPrice: cost,
        skillId: useId ? 'shop_discount' : '',
        skillUseId: useId || ''
      });
      /* 家具與風格:送出的那一刻就擺得進房間(見 roomStudent),
         所以直接說「換到了」,不要叫孩子等老師 */
      toast(RoomShop.isRoomThing(item.id)
        ? (RoomShop.isStyle(item.id)
            ? '✦ 換到了!回房間按「擺設」就可以換風格'
            : '✦ 換到了!回房間按「擺設」就可以擺進去')
        : fruit ? '✦ 換到了!果實會自動送到守護獸身上,不用等老師'
        : (typeof ArcadeShop !== 'undefined' && ArcadeShop.isPass(item.id)) ? `✦ 「${item.name}」開啟了!`
        : item.id === RENAME_CARD_ID ? '✦ 換到了!改名卡會自動送到,不用等老師'
        : useId ? '✦ 已送出兌換(帶著 🏷️ 議價)'
        : '✦ 已送出兌換,老師確認後就會扣點');
      /* 不等監聽回來,馬上換成「已兌換 / 已開啟」的樣子。
         監聽在某些情況(例如連線慢)會晚好幾秒,孩子會以為沒按到又按一次。 */
      /* 預覽畫面不會真的送出(pid 是 null),那時候不要假裝換到了 */
      const mineNow = this.myPurchases || [];
      if (pid && !mineNow.some(p => p.id === pid)) {
        this.myPurchases = mineNow.concat([{ id: pid,
          itemId: item.id, itemName: item.name, itemIcon: item.icon || '🎁',
          currency: cur, requestedPrice: cost, status: 'pending', createdAt: Date.now() }]);
      }
      if (!this.activeQuiz) this.render();
    } catch (e) {
      console.error(e);
      toast('兌換失敗:' + e.message);
    }
  },

  /* ---------- 分頁:排行榜 ---------- */

  /* 分組來源:老師存過的分組優先,否則用目前螢幕上那份(按過「產生分組」就有)。
     老師只按產生沒按儲存也看得到,不用多教一個步驟。 */
  readGroups(blob) {
    const sets = blob.groupSets || [];
    if (sets.length > 0) {
      const latest = sets[sets.length - 1];
      this.groups = decodeGroups(latest.groups);
      this.groupsName = latest.name;
    } else {
      this.groups = decodeGroups(blob.currentGroups);
      this.groupsName = null;
    }
  },

  /* 排行榜的資料:哪幾個榜、現在看哪一個、名次。
     原本那一頁(renderRankTab)和島上的榮耀廣場(js/student/13f-scene-rank.js)都讀這一份 */
  rankData() {
    const hasGroups = !!(this.groups && this.groups.length);
    /* 星星榜只有在真的有人拿過星星時才出現 ——
       還沒開積木冒險的班,多一顆永遠是空的按鈕只會讓人困惑。 */
    const starRows = Leaderboard.stars(this.allStudents);
    const hasStars = starRows.length > 0;
    const showStar = this.rankTab === 'star' && hasStars;
    const showGroup = this.rankTab === 'group' && hasGroups && !showStar;
    const mode = showStar ? 'star' : showGroup ? 'group' : 'individual';
    const rows = showStar ? starRows
      : showGroup ? Leaderboard.groups(this.allStudents, this.groups)
      : Leaderboard.individual(this.allStudents);
    // 小組榜要高亮的是「我所屬的那一組」
    const myId = showGroup ? this.myGroupId() : this.classInfo.studentId;
    const tabs = (hasGroups || hasStars) ? [{ id: 'individual', name: '個人榜' }]
      .concat(hasGroups ? [{ id: 'group', name: '小組榜' }] : [], hasStars ? [{ id: 'star', name: '星星榜' }] : []) : [];
    return { mode, rows, myId, tabs, showGroup, showStar, hasGroups, hasStars,
      label: showGroup ? '我這組的名次' : showStar ? '我的星星' : '我的名次',
      groupsName: showGroup ? this.groupsName : null };
  },

  renderRankTab() {
    const { rows, myId, showGroup, showStar, hasGroups, hasStars } = this.rankData();

    const switcher = (hasGroups || hasStars) ? `
      <div class="rank-switch">
        <button class="rank-switch-btn ${!showGroup && !showStar ? 'active' : ''}"
                onclick="StudentApp.setRankTab('individual')">個人榜</button>
        ${hasGroups ? `<button class="rank-switch-btn ${showGroup ? 'active' : ''}"
                onclick="StudentApp.setRankTab('group')">小組榜</button>` : ''}
        ${hasStars ? `<button class="rank-switch-btn ${showStar ? 'active' : ''}"
                onclick="StudentApp.setRankTab('star')">星星榜</button>` : ''}
      </div>` : '';

    // 前三名沒變動就不重播動畫
    const sig = this.rankTab + '::' + Leaderboard.signature(rows);
    const animate = sig !== this.lastPodiumSig;
    this.lastPodiumSig = sig;

    return `
      ${switcher}
      ${showGroup && this.groupsName
        ? `<div class="rank-groupset-name">依「${escapeHtml(this.groupsName)}」分組</div>` : ''}
      ${Leaderboard.renderPodium(rows, { highlightId: myId, animate })}
      ${Leaderboard.renderMyRank(rows, myId,
          showGroup ? '我這組的名次' : showStar ? '我的星星' : '我的名次')}
      ${Leaderboard.renderRest(rows, myId)}
    `;
  },

  setRankTab(tab) {
    this.rankTab = tab;
    this.render();
  },

  /* 找出自己在哪一組 */
  myGroupId() {
    if (!this.groups) return null;
    const idx = this.groups.findIndex(members =>
      (members || []).some(m => Leaderboard.memberId(m) === this.classInfo.studentId));
    return idx >= 0 ? 'g' + idx : null;
  },

  /* ---------- 自選守護獸 ---------- */

  renderPetPicker() {
    const picked = PET_SPECIES.find(p => p.id === this.pickedPet);
    return `
      <div class="pet-picker">
        <div class="pet-picker-title">選擇你的守護獸</div>
        <div class="pet-picker-desc">先選一個系列,再挑一隻。選好之後就不能更換了,慢慢挑。</div>
        ${PetEngine.pickerHtml(this.pickedPet, this.pickedSeries, 'StudentApp.pickPet', 'StudentApp.pickSeries')}
        <input type="text" id="petNickname" class="student-short-input"
               placeholder="幫牠取個名字(可留空)" style="margin-top:16px;" />
        <button class="btn btn-primary btn-block btn-large" style="margin-top:14px;"
                ${this.pickedPet ? '' : 'disabled'}
                onclick="StudentApp.confirmPet()">
          ${picked ? `就選${escapeHtml(picked.name)}了` : '請先選一隻'}
        </button>
      </div>`;
  },

  pickPet(petId) {
    this.pickedPet = petId;
    this.rerenderPicker();
  },

  // 換系列:已經點選的那一隻保留(換回去還是選著的)
  pickSeries(seriesId) {
    this.pickedSeries = seriesId;
    this.rerenderPicker();
  },

  rerenderPicker() {
    // 保留使用者已經打好的名字,重繪不要清掉
    const input = document.getElementById('petNickname');
    this.draftNickname = input ? input.value : (this.draftNickname || '');
    this.render();
    const restored = document.getElementById('petNickname');
    if (restored) restored.value = this.draftNickname || '';
  },

  async confirmPet() {
    if (!this.pickedPet) return;
    const species = PET_SPECIES.find(p => p.id === this.pickedPet);
    const input = document.getElementById('petNickname');
    const nickname = (input ? input.value : '').trim();

    if (!confirm(`確定選擇「${species.name}」嗎?選好之後就不能更換了。`)) return;

    try {
      await Cloud.savePetChoice(this.classInfo.classId, Cloud.uid, {
        studentId: this.classInfo.studentId,
        studentName: this.classInfo.name,
        pet: this.pickedPet,
        petName: nickname || null
      });
      toast('✦ 守護獸已選定!');
      this.pickedPet = null;
      this.pickedSeries = null;
      this.draftNickname = '';
      await this.refresh();
    } catch (e) {
      console.error(e);
      toast('選擇失敗:' + e.message);
    }
  },

  /* 已送出選擇,但老師還沒開過班級後台,尚未收進正式資料 */
  renderPendingPet() {
    const species = PET_SPECIES.find(p => p.id === this.petChoice.pet);
    if (!species) return '<div class="student-pet-empty">守護獸資料有誤,請告訴老師</div>';
    return `
      <div class="student-pet-card">
        <div class="student-pet-icon">🥚</div>
        <div class="student-pet-name">${escapeHtml(this.petChoice.petName || species.name)}</div>
        <div class="student-pet-stage">${escapeHtml(species.name)} · 靈卵</div>
        <div class="student-progress-label" style="margin-top:16px;">
          你選好了 ${species.icon} ${escapeHtml(species.name)}。<br>
          老師下次打開班級後台時,牠就會正式住進來。
        </div>
      </div>`;
  },

  /* 「11/2」在同一天的八筆上重複八次,看起來像一張報表。
     改成按日分組:今天 / 昨天 / 11月1日,每一天的抬頭右邊寫那一天的
     淨得分 —— 小朋友最想知道的就是「我今天拿了幾分」。 */
  historyDayLabel(t) {
    const d = new Date(t);
    const midnight = x => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
    const diff = Math.round((midnight(new Date()) - midnight(d)) / 86400000);
    if (diff === 0) return '今天';
    if (diff === 1) return '昨天';
    return (d.getMonth() + 1) + ' 月 ' + d.getDate() + ' 日';
  },

  renderHistory() {
    const h = (this.student && this.student.history) || [];
    if (h.length === 0) return '<div class="student-empty">還沒有積分紀錄</div>';

    // 分組要保持「新的在上面」,所以先反轉再依序堆進去
    const days = [];
    h.slice(-20).reverse().forEach(r => {
      const key = r.time ? this.historyDayLabel(r.time) : '更早以前';
      const last = days[days.length - 1];
      if (last && last.key === key) last.rows.push(r);
      else days.push({ key, rows: [r] });
    });

    return days.map(d => {
      const net = d.rows.reduce((a, r) => a + (r.points || 0), 0);
      return `
        <div class="student-history-day">
          <span class="student-history-date">${escapeHtml(d.key)}</span>
          <span class="student-history-sum ${net >= 0 ? 'pos' : 'neg'}">${
            net >= 0 ? '+' : ''}${net}</span>
        </div>
        <div class="student-history">` +
        d.rows.map(r => `
          <div class="student-history-row">
            <span class="student-history-reason">${escapeHtml(r.reason)}</span>
            <span class="student-history-points ${r.points >= 0 ? 'pos' : 'neg'}">
              ${r.points >= 0 ? '+' : ''}${r.points}
            </span>
          </div>`).join('') + `</div>`;
    }).join('');
  },
});
