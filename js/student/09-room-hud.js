/* ============================================
   學生主畫面:全螢幕的房間
   ────────────────────────────────────────────
   原本的守護獸分頁是「左邊一張卡、右邊一堆區塊、下面一條長長的紀錄」。
   房間做出來之後那個版面就不對了 —— 房間被擠成右邊一小格,
   而它才是這一頁真正要看的東西。

   所以守護獸這一頁改成:**房間佔滿整個畫面**,其餘的東西收成
   兩塊懸浮的 UI:

     · 左上角一張毛玻璃小卡:班級姓名、守護獸與經驗值、可用積分
     · 卡片下面一條直的選單:擺設、挑戰(有未完成會亮紅點)、
       蜂巢戰紀、作業、兌換、排行榜、說明

   那條選單**全站共用** —— 其他頁也是同一條、同一個位置,
   只有第一顆從「擺設」換成「回房間」。

   詳細的資料(技能、本週統計、積分明細)收進**房間裡那台電腦** ——
   點電腦會開一個擬真的螢幕視窗。這樣主畫面永遠是乾淨的,
   想看細節的人自己去點,而不是一打開就被一面牆的數字糊住。

   ── 為什麼電腦的位置要從 Blender 來 ──
   房間會轉,電腦在畫面上的位置跟著變。那個範圍是算圖時把螢幕的
   八個角投影出來存下來的(room-data.js 的 desk),不是猜的 ——
   所以不管轉到哪一格,點的位置都準。
============================================ */
Object.assign(StudentApp, {

  pcOpen: false,
  pcTab: 'pet',

  /* ---------- 左上角那張卡 ---------- */
  roomHudHtml(s) {
    const stage = PetEngine.getStage(s.totalPoints);
    const next = STAGE_THRESHOLDS[stage + 1];
    const pct = next ? Math.min(100, Math.round(s.totalPoints / next * 100)) : 100;
    const species = PET_SPECIES.find(p => p.id === s.pet);

    return `
      <div class="hud-card">
        ${/* 換班的下拉本來在頁首。頁首整個收掉之後它只剩這裡可以放 ——
             漏掉的話同時修兩個班的孩子就換不了班了。 */''}
        <div class="hud-who">
          ${(state.myClasses || []).length > 1
            ? `<select class="hud-class-switch" aria-label="切換班級"
                       onchange="switchStudentClass(this.value)">${
                state.myClasses.map(c =>
                  `<option value="${escapeHtml(c.classId)}" ${
                    c.classId === this.classInfo.classId ? 'selected' : ''
                  }>${escapeHtml(c.className)}</option>`).join('')}</select>`
            : `<span class="hud-class">${escapeHtml(this.classInfo.className)}</span>`}
          <span class="hud-name">${escapeHtml(this.classInfo.name)}</span>
        </div>
        <div class="hud-pet">
          <span class="hud-pet-name">${escapeHtml(
            s.petName || (species ? species.name : '守護獸'))}</span>
          <span class="hud-stage">${STAGE_NAMES[stage]}</span>
          ${(s.renameLeft || 0) > 0 ? `
            <button class="btn btn-ghost btn-small student-rename-btn hud-rename"
                    onclick="StudentApp.renamePet()"
                    title="用掉一張改名卡">✎ 改名(剩 ${s.renameLeft})</button>` : ''}
        </div>
        <div class="hud-bar" role="progressbar" aria-valuenow="${pct}"
             aria-valuemin="0" aria-valuemax="100"
             aria-label="距離下一階段">
          <i style="width:${pct}%"></i>
        </div>
        <div class="hud-xp">${next
          ? `再 ${Math.max(0, next - s.totalPoints)} 經驗進化`
          : '已達最高階段'}</div>
        <div class="hud-points">
          <strong>${s.currentPoints}</strong><span>可用積分</span>
          ${(s.starsEarned || 0) ? `<em>★ ${this.myStars()}</em>` : ''}
        </div>
      </div>`;
  },

  /* ---------- 左側那一條直的選單 ----------
     **全站共用一條**。本來是兩套:房間是下面一排膠囊鈕,其他頁是上面
     一條深色的橫向分頁列。同一個系統裡兩套導覽,去別的地方的入口
     每換一頁就換一個位置,孩子每次都要重新找。

     現在固定貼在左邊、在學生資訊卡的正下方,每一頁都一樣:
     按鈕在哪一頁都是同一顆、同一個位置,只有第一顆會換 ——
     在房間裡是「擺設」,在別的頁是「回房間」。

     **舊的欄位全部搬進來了**,包括「挑戰」底下那三項 ——
     測驗、蜂巢戰紀、積木冒險在這裡是一個可以展開的下拉,
     不是另外一條橫的。橫的那一條會和這一條疊在一起,而且
     蜂巢戰紀本來就說好要收在挑戰裡面,不該自己占一格。

     挑戰那一顆的紅點不能省:收起來的時候,
     學生只剩這裡會知道老師出了新的東西。 */
  DOCK_ORDER: ['island', 'challenge', 'homework', 'arcade', 'achieve', 'store', 'rank', 'help'],
  DOCK_ICON: { island: '🏝️', challenge: '📝', homework: '📚', arcade: '🎮', achieve: '🏆', store: '🎁', rank: '🏅',
               help: '❓', quiz: '📄', war: '🐝', blocks: '🧩', logic: '🧠',
               shopRoom: '🪑', shopFruit: '🍎', shop: '🎀' },
  dockOpen: null,      // 展開的是哪一個下拉

  /* 點大項:展開或收起它的下拉。這是一個下拉,不是一個分頁 ——
     點它就跳走的話,學生永遠看不到底下有哪幾項。 */
  dockGroup(key) {
    this.dockOpen = this.dockOpen === key ? null : key;
    this.render();
  },

  roomDockHtml(pending) {
    const st = k => this.tabState(k, pending);
    const inRoom = this.tab === 'pet';
    const cur = this.groupOf(this.tab);

    /* 維護中的那一格照樣列出來,只是圖示淡一點(見 feature-toggles.js) */
    const row = (key, label, badge, extra, maint) => `
      <button class="dock-btn ${cur === key && !inRoom ? 'is-cur' : ''} ${maint ? 'is-maint' : ''}"
              onclick="StudentApp.setTab('${key}')"
              title="${label}" aria-label="${label}">
        <span class="dock-ico">${this.DOCK_ICON[key] || '•'}</span>
        <span class="dock-label">${label}</span>
        ${badge > 0 ? `<span class="dock-badge">${badge}</span>` : ''}
        ${extra || ''}
      </button>`;

    const items = this.DOCK_ORDER.map(key => {
      const g = this.NAV.find(x => x.key === key);
      if (!g) return '';
      if (!g.items) {
        const s = st(key);
        return s.live ? row(key, g.name, s.badge, '', s.maint) : '';
      }
      /* 大項:底下有幾項活著就列幾項。一項都沒有的時候整個收掉
         —— 點開是空的比看不到更讓人困惑。 */
      const live = g.items.map(i => ({ ...i, ...st(i.key) })).filter(i => i.live);
      if (!live.length) return '';
      const sum = live.reduce((a, i) => a + i.badge, 0);
      // 人在這個大項裡面的時候一定是展開的,不然看不到自己在哪一項
      const open = this.dockOpen === key || cur === key;
      return `
        <button class="dock-btn is-group ${cur === key && !inRoom ? 'is-cur' : ''}
                       ${open ? 'is-open' : ''}"
                onclick="StudentApp.dockGroup('${key}')"
                aria-expanded="${open}" title="${g.name}" aria-label="${g.name}">
          <span class="dock-ico">${this.DOCK_ICON[key]}</span>
          <span class="dock-label">${g.name}</span>
          ${sum > 0 && !open ? `<span class="dock-badge">${sum}</span>` : ''}
          <span class="dock-caret" aria-hidden="true">${open ? '▾' : '▸'}</span>
        </button>
        ${open ? `<div class="dock-sub">${live.map(i => `
          <button class="dock-btn is-sub ${this.tab === i.key ? 'is-cur' : ''} ${i.maint ? 'is-maint' : ''}"
                  onclick="StudentApp.setTab('${i.key}')"
                  title="${i.name}" aria-label="${i.name}">
            <span class="dock-ico">${this.DOCK_ICON[i.key] || '•'}</span>
            <span class="dock-label">${i.name}</span>
            ${i.badge > 0 ? `<span class="dock-badge">${i.badge}</span>` : ''}
          </button>`).join('')}</div>` : ''}`;
    }).join('');

    /* 第一顆:在房間裡是「擺設」,在別的頁是回房間的路。
       位置一樣,所以其餘每一顆在每一頁都停在同一個高度。 */
    const first = inRoom
      ? `<button class="dock-btn ${PetRoom.editing ? 'is-on' : ''}"
                 onclick="StudentApp.toggleRoomEdit()"
                 title="房間擺設" aria-label="房間擺設">
           <span class="dock-ico">🪑</span>
           <span class="dock-label">擺設</span>
         </button>`
      : `<button class="dock-btn is-home" onclick="StudentApp.setTab('pet')"
                 title="回房間" aria-label="回房間">
           <span class="dock-ico">🏠</span>
           <span class="dock-label">回房間</span>
         </button>`;

    return `
      <nav class="room-dock" aria-label="功能選單">
        ${first}
        ${items}
      </nav>`;
  },

  /* 左上角那一整條:資訊卡 + 選單。每一頁都是這一塊。 */
  sideRailHtml(s, pending) {
    return `
      <aside class="side-rail">
        ${/* 資料還沒讀回來的時候也要有選單 —— 卡片畫不出來不代表
             整條導覽都要消失,那樣學生會卡在一頁沒有出口的畫面上。 */''}
        ${s ? this.roomHudHtml(s) : `
          <div class="hud-card">
            <div class="hud-who">
              <span class="hud-class">${escapeHtml(this.classInfo.className || '')}</span>
              <span class="hud-name">${escapeHtml(this.classInfo.name || '')}</span>
            </div>
          </div>`}
        ${this.roomDockHtml(pending)}
      </aside>`;
  },

  /* 右上角:重新整理 / 登出。也變成全站共用。 */
  topRightHtml() {
    return `
      <div class="room-topright">
        <button class="btn btn-ghost btn-small" onclick="StudentApp.refresh()">重新整理</button>
        <button class="btn btn-ghost btn-small" onclick="Session.signOut()">登出</button>
      </div>`;
  },

  /* ---------- 房間裡那台電腦 ----------
     熱區是一顆蓋在畫面上的按鈕,位置每一幀由 PetRoom.deskRect() 算出來
     (把 3D 螢幕的四個角投影到畫面上)。走到哪、轉到哪它都跟著;
     轉到看不到的方向就收起來 —— 不收的話會有一塊看不見卻點得到的東西。 */
  roomPcHtml() {
    if (!PetRoom.available()) return '';
    return `
      <button class="room-pc" id="roomPc" type="button"
              aria-label="點擊查看個人資料">
        <span class="room-pc-tag">點擊查看個人資料</span>
      </button>${this.roomMailHtml()}${this.roomDoorHtml()}`;
  },

  /* 房間的門:老師打開「我的島」才有,點了開門出去(js/student/12-island.js) */
  islandOpen() { return !this.featureOff('island') && typeof StudentIsland !== 'undefined'; },
  roomDoorHtml() {
    if (!this.islandOpen()) return '';
    return `
      <button class="room-pc room-door" id="roomDoor" type="button" aria-label="開門去我的島">
        <span class="room-pc-tag">開門去我的島</span>
      </button>`;
  },
  goIsland(fromDoor) {
    if (fromDoor && typeof StudentIsland !== 'undefined') StudentIsland.fromDoor();
    this.setTab('island');
  },

  /* 牆上的意見回饋信箱:跟電腦一樣是蓋在畫面上的熱區,點了開新分頁去 Google 表單 */
  roomMailHtml() {
    if (typeof APP_INFO === 'undefined' || !APP_INFO.feedbackUrl) return '';
    return `
      <a class="room-pc room-mail" id="roomMail" href="${escapeHtml(APP_INFO.feedbackUrl)}"
         target="_blank" rel="noopener" aria-label="意見回饋信箱">
        <span class="room-pc-tag">意見回饋信箱</span>
      </a>`;
  },

  syncRoomPc() {
    this.placeHot(document.getElementById('roomPc'), PetRoom.deskRect());
    this.placeHot(document.getElementById('roomMail'), PetRoom.mailRect());
    this.placeHot(document.getElementById('roomDoor'), PetRoom.doorRect ? PetRoom.doorRect() : null);
  },

  placeHot(el, d) {
    if (!el) return;
    /* 太小(站在房間另一頭)也收起來:一顆幾個像素的熱區點不到,
       標籤卻大大地浮在那裡 */
    const off = !d || d.width < 24;
    el.style.display = off ? 'none' : '';
    if (off) return;
    el.style.left = d.left + 'px';
    el.style.top = d.top + 'px';
    el.style.width = d.width + 'px';
    el.style.height = d.height + 'px';
  },

  /* ---------- 電腦視窗 ---------- */
  openPc(tab) {
    this.pcOpen = true;
    if (tab) this.pcTab = tab;
    this.render();
  },

  closePc() {
    this.pcOpen = false;
    this.render();
  },

  setPcTab(tab) {
    this.pcTab = tab;
    this.render();
  },

  pcHtml(s) {
    if (!this.pcOpen) return '';
    const TABS = [
      ['pet', '守護獸狀態'],
      ['week', '本週積分'],
      ['log', '積分紀錄']
    ];
    return `
      <div class="pc-back" onclick="StudentApp.closePc()">
        ${/* 視窗本身不要跟著關 —— 點裡面是在用它,不是要關掉 */''}
        <div class="pc-win" role="dialog" aria-modal="true"
             aria-label="個人資料" onclick="event.stopPropagation()">
          <div class="pc-bezel">
            <div class="pc-screen">
              <div class="pc-tabs">
                ${TABS.map(([k, label]) => `
                  <button class="pc-tab ${this.pcTab === k ? 'is-on' : ''}"
                          onclick="StudentApp.setPcTab('${k}')">${label}</button>`).join('')}
                <div class="pc-sp"></div>
                <button class="pc-x" onclick="StudentApp.closePc()"
                        aria-label="關閉">✕</button>
              </div>
              <div class="pc-body">
                ${this.pcTab === 'pet' ? this.pcPetHtml(s) : ''}
                ${this.pcTab === 'week' ? this.renderWeekCard(s) : ''}
                ${this.pcTab === 'log' ? this.renderHistory() : ''}
              </div>
            </div>
          </div>
          <div class="pc-stand"></div>
        </div>
      </div>`;
  },

  /* 守護獸狀態:進化階段 + 已經學會的技能。
     沒學會的**不要一個一個列出來** —— 那會變成一面「你沒有的東西」的牆,
     看起來像在催他花錢。只寫還有幾個,想看就自己去商店。 */
  /* 成長是唯一要自己按「發動」的技能(其他的都是做某件事時順手用) */
  pcGrowHtml() {
    if (!this.skillsOn()) return '';
    const m = this.mySkills().find(x => x.id === 'pet_grow');
    return m && m.total > 0 ? this.growAction(m) : '';
  },

  pcPetHtml(s) {
    const stage = PetEngine.getStage(s.totalPoints);
    const next = STAGE_THRESHOLDS[stage + 1];
    const owned = SkillEngine.ownedSkills(s);
    const left = PET_SKILLS.length - owned.length;

    return `
      <div class="pc-pet">
        <div class="pc-pet-top">
          <div class="pc-pet-img">${PetEngine.getIcon(s)}</div>
          <div>
            <div class="pc-pet-name">${escapeHtml(s.petName || '守護獸')}
              ${(s.renameLeft || 0) > 0 ? `
                <button class="btn btn-ghost btn-small student-rename-btn"
                        onclick="StudentApp.renamePet()"
                        title="用掉一張改名卡">✎ 改名(剩 ${s.renameLeft})</button>` : ''}</div>
            <div class="pc-pet-stage">${STAGE_NAMES[stage]}</div>
            <div class="pc-pet-xp">累積經驗 ${s.totalPoints}${
              next ? ` · 再 ${Math.max(0, next - s.totalPoints)} 進化` : ' · 已達最高階段'}</div>
          </div>
        </div>

        ${/* 四階階梯。只寫「成獸」看不出那是第幾階、後面還有沒有 ——
             這一塊在改版時差點被弄丟,是測試抓回來的。 */''}
        <div class="pet-ladder" aria-hidden="true">
          ${STAGE_NAMES.map((n, i) => `
            <span class="pet-ladder-step ${i < stage ? 'done' : ''} ${i === stage ? 'now' : ''}">
              <span class="pet-ladder-dot"></span>
              <span class="pet-ladder-name">${escapeHtml(n)}</span>
            </span>`).join('')}
        </div>

        <div class="pc-sec-title">學會的技能
          <small>${owned.length} / ${PET_SKILLS.length}</small></div>
        ${owned.length ? `
          <div class="pc-skills">
            ${groupByArea(owned, sk => sk.area).map(g => `
              <div class="pc-skill-group">
                <div class="pc-skill-area">${g.info.icon} ${escapeHtml(g.info.name)}</div>
                ${g.items.map(sk => {
                  const n = SkillEngine.usesAt(sk.id, stage);
                  return `<div class="pc-skill">
                    ${skillIconHtml(sk, 30)}
                    <div>
                      <div class="pc-skill-name">${escapeHtml(sk.name)}</div>
                      <div class="pc-skill-use">${n > 0
                        ? `這一階每週 ${n} 次` : '這一階還不能用,進化後解鎖'}</div>
                    </div>
                    ${sk.id === 'pet_grow' ? this.pcGrowHtml() : ''}
                  </div>`;
                }).join('')}
              </div>`).join('')}
          </div>`
        : '<div class="pc-empty">還沒有技能 —— 到兌換商店換一顆技能果實就學得會。</div>'}

        ${left > 0 ? `
          <div class="pc-more">
            還有 <strong>${left}</strong> 個技能沒學會。
            <button class="btn btn-accent btn-small"
                    onclick="StudentApp.closePc(); StudentApp.setTab('shopFruit')">
              去兌換商店看看
            </button>
          </div>` : ''}
      </div>`;
  }
});
