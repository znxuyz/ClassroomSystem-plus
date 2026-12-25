/* ============================================
   登入 / 班級選擇 的畫面
   ────────────────────────────────────────────
   全部共用 #gateView 這個容器,依狀態換內容。
============================================ */

function hideAllTopViews() {
  ['gateView', 'setupView', 'appView', 'studentView'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.classList.add('hidden');
  });
  if (typeof LogicStage !== 'undefined') LogicStage.unmount();      // 邏輯挑戰蓋在整頁上面,登出或換班要一起收掉
}

function showGate(html) {
  hideAllTopViews();
  const gate = document.getElementById('gateView');
  gate.classList.remove('hidden');
  gate.innerHTML = html;
}

/* ---------- 1. 登入畫面 ---------- */

function showAuthView() {
  /* 一個班一個 Firebase 專案時,得先知道是哪一班才連得上資料庫 ——
     連錯的話他會用自己的帳號在別班的資料庫裡建一個空班級。
     沒設定多專案的話這一段永遠不會成立(見 js/00a-projects.js)。 */
  if (typeof Projects !== 'undefined' && Projects.needsPick()) {
    showGate(Projects.pickerHtml());
    return;
  }
  /* 四方神獸 + 麒麟圍在一起,一看就知道是守護獸學園。
     圖只是裝飾:哪一隻讀不到(例如本機沒有 assets/pets/)就把那隻藏起來,不影響登入。 */
  const art = typeof ART_BASE !== 'undefined' ? ART_BASE : 'assets/';
  const beast = id =>
    `<img class="gate-beast gate-beast-${id}" src="${art}pets/${id}-guardian.png" alt="" aria-hidden="true" draggable="false" onerror="this.hidden=true">`;
  showGate(`
    <div class="gate-login">
      <div class="gate-hero" aria-hidden="true">
        <div class="gate-hero-beasts">
          ${['qinglong', 'zhuque', 'xuanwu', 'baihu', 'qilin'].map(beast).join('')}
        </div>
        <div class="gate-hero-caption">四方神獸，與你一起長大</div>
      </div>
      <div class="gate-card gate-login-card">
        <h1 class="gate-title">守護獸學園</h1>
        <div class="gate-subtitle">— 班級養成系統 —</div>
        <div class="gate-desc">
          用你的 Google 帳號登入。<br>
          老師可以建立班級，同學會直接進到自己的班級。
        </div>
        <button id="authGoogleBtn" class="btn btn-block btn-large gate-login-btn" onclick="Session.signIn()">
          使用 Google 帳號登入
        </button>
        <div id="authReopen" class="gate-reopen" hidden>
          看不到登入視窗?<a href="#" onclick="Session.signIn({ reopen: true }); return false;">按這裡重新開啟</a>
        </div>
        <div class="gate-foot">
          沒有網路也想用?<a href="#" onclick="useLocalMode(); return false;">切換為單機模式</a>
          <br><a href="privacy.html" target="_blank" rel="noopener">隱私說明</a>(存了哪些資料、誰看得到)
        </div>
        <div class="gate-copy">${typeof AppInfo !== 'undefined' ? AppInfo.copyrightLine() : ''}</div>
      </div>
    </div>
  `);
  // 登入視窗還開著時畫面被重畫(例如網路狀態改變),按鈕要維持鎖住
  if (typeof Session !== 'undefined' && Session.signingIn) setAuthBusy(true);
}

/* 登入視窗開著的時候:按鈕鎖住、改字,過 5 秒還沒好就給「重新開啟」。
   畫面可能已經換掉(登入成功),找不到按鈕就什麼都不做。 */
let authReopenTimer = null;
function setAuthBusy(busy) {
  clearTimeout(authReopenTimer);
  const btn = document.getElementById('authGoogleBtn');
  const reopen = document.getElementById('authReopen');
  if (btn) {
    btn.disabled = busy;
    btn.textContent = busy ? '正在開啟 Google 登入視窗…' : '使用 Google 帳號登入';
  }
  if (reopen) reopen.hidden = true;
  if (busy && reopen) {
    authReopenTimer = setTimeout(() => {
      const r = document.getElementById('authReopen');
      if (r && Session.signingIn) r.hidden = false;
    }, 5000);
  }
}

/* Firebase 登入錯誤 → 給老師和學生看得懂的話。回傳空字串 = 不用跳提示 */
function signInErrorMessage(e) {
  const code = (e && e.code) || '';
  switch (code) {
    case 'auth/cancelled-popup-request':     // 被新開的視窗取代,不是失敗
    case 'auth/popup-closed-by-user':        // 自己關掉視窗
    case 'auth/user-cancelled':
      return '';
    case 'auth/popup-blocked':
      return '瀏覽器擋住了 Google 登入視窗。請按網址列右邊的圖示,允許這個網站開彈出視窗,再按一次登入';
    case 'auth/network-request-failed':
      return '連不上網路,請確認網路後再按一次登入(沒有網路可以先用單機模式)';
    case 'auth/unauthorized-domain':
      return '這個網址還不能登入:請到 Firebase 主控台 → Authentication → 設定 → 授權網域,加上 '
        + location.hostname;
    case 'auth/web-storage-unsupported':
    case 'auth/operation-not-supported-in-this-environment':
      return '這個瀏覽器關掉了登入需要的儲存功能(例如無痕視窗或封鎖 Cookie),請用一般視窗再試一次';
    default:
      return '登入失敗:' + ((e && e.message) || '請再試一次');
  }
}

/* 讓老師在沒網路的場合仍能使用(資料只存在這台電腦) */
function useLocalMode() {
  updateSyncStatus('local');
  initLocalMode();
}

/* ---------- 2. 首次登入:還沒被加入任何班級 ----------
   這裡刻意不提供「我是老師」。老師身分只能由管理者在 Firebase Console
   把 users/{uid} 的 role 改成 teacher —— 否則任何人用 Google 登入後
   都能建班級,伺服器額度與資料都暴露在外。 */

function showNotEnrolled() {
  showGate(`
    <div class="gate-card">
      <div class="gate-title">還沒有你的座位</div>
      <div class="gate-desc">
        你已經登入了,但這個信箱還沒被老師加進任何班級。
      </div>

      <div class="gate-section">
        <div class="gate-section-title">你登入的帳號</div>
        <div class="gate-account">${escapeHtml(state.user.email)}</div>
        <div class="gate-section-desc">
          請把這個信箱告訴老師,請老師把它加進班級名冊。<br>
          加好之後回到這一頁按「重新整理」就會進去了。
        </div>
        <button class="btn btn-primary btn-block" style="margin-top:12px;"
                onclick="location.reload()">重新整理</button>
      </div>

      <div class="gate-foot">
        用錯帳號了?<a href="#" onclick="Session.signOut(); return false;">換一個帳號登入</a>
      </div>
    </div>
  `);
}

async function gateCreateClass() {
  const className = document.getElementById('gateClassName').value.trim();
  const teacherName = document.getElementById('gateTeacherName').value.trim();
  if (!className || !teacherName) {
    toast('請填寫班級名稱與老師稱呼');
    return;
  }
  try {
    toast('建立中…');
    await Session.createClass(className, teacherName);
  } catch (e) {
    console.error(e);
    if (e.code === 'permission-denied') {
      // 規則只讓 role 是 teacher 的帳號建班級,而那個欄位只有 Console 改得動
      alert(
        '建立班級被拒絕:這個帳號還不是老師。\n\n' +
        '請到 Firebase Console → Firestore Database → users 集合,\n' +
        `找到你的文件(${state.user.uid}),\n` +
        '把 role 欄位改成 teacher,然後重新整理這一頁。\n\n' +
        '這道限制是刻意的:否則任何人用 Google 登入都能建班級。'
      );
      return;
    }
    toast('建立失敗:' + e.message);
  }
}

/* ---------- 3. 老師:班級選擇 ---------- */

function showClassPicker() {
  const cards = state.myClasses.map(c => `
    <div class="class-card">
      <div onclick="Session.openClass('${c.id}')">
        <div class="class-card-name">${escapeHtml(c.className)}</div>
        <div class="class-card-meta">${c.studentCount} 位學生</div>
        <div class="class-card-code">加入代碼 ${escapeHtml(c.joinCode || '—')}</div>
      </div>
      <button class="class-card-delete" title="刪除這個班級"
              onclick="gateDeleteClass('${c.id}')">✕</button>
    </div>
  `).join('');

  showGate(`
    <div class="gate-card gate-card-wide">
      <div class="gate-title">選擇班級</div>
      <div class="gate-subtitle">${escapeHtml(state.teacherName || state.user.displayName)}</div>

      <div class="class-card-grid">
        ${cards || '<div class="gate-desc">還沒有班級,先建立一個吧。</div>'}
      </div>

      <div class="gate-section">
        <div class="gate-section-title">新增班級</div>
        <input type="text" id="gateClassName" class="setup-input" placeholder="班級名稱,例如:五年一班" />
        <input type="hidden" id="gateTeacherName"
               value="${escapeHtml(state.myClasses[0]?.teacherName || state.user.displayName || '老師')}" />
        <button class="btn btn-primary btn-block" style="margin-top:12px;"
                onclick="gateCreateClass()">＋ 建立</button>
      </div>

      <div class="gate-foot">
        <a href="#" onclick="Session.signOut(); return false;">登出</a>
      </div>
    </div>
  `);
}

async function gateDeleteClass(classId) {
  /* 班名不放進 onclick:名字裡有 ' 或 \ 時那一行 JS 會壞掉,按了沒反應 */
  const cls = (state.myClasses || []).find(c => c.id === classId);
  const className = cls ? cls.className : '';
  if (!confirm(`確定刪除「${className}」?\n\n學生的守護獸、積分、測驗成績都會一併消失,無法復原。`)) return;
  if (!confirm(`最後確認:真的要刪除「${className}」嗎?`)) return;

  try {
    toast('刪除中…');
    await Cloud.deleteClass(classId);        // 會一併清掉學生的名冊索引
    Storage.clear(classId);
    state.myClasses = await Cloud.listTeacherClasses(state.user.uid);
    showClassPicker();
    toast(`已刪除「${className}」`);
  } catch (e) {
    console.error(e);
    toast('刪除失敗:' + e.message);
  }
}

/* ---------- 4. 學生:所屬班級 ---------- */

// 學生登入後直接進畫面,不用選班級。
// 極少數情況(同一個 email 出現在多個班的名冊)會有多個班,
// 這時仍然直接進第一個,切換的入口放在學生端頁首,不擋在登入路上。
function showStudentClassPicker() {
  enterStudentView(state.myClasses[0]);
}

/* 學生端頁首的班級切換(只有跨班時才會出現) */
function switchStudentClass(id) {
  const target = state.myClasses.find(c => c.classId === id);
  if (target) enterStudentView(target);
}

/* 學生端主畫面在 feature-student-view.js */
async function enterStudentView(classInfo) {
  try {
    await StudentApp.enter(classInfo);
  } catch (e) {
    console.error(e);
    /* 原文是英文的 Missing or insufficient permissions,學生看不懂也幫不上忙。
       而且權限不足最常見的原因不是「規則沒發布」,是**這個分頁還是舊的**
       —— 資料搬了位置(學生改讀公開名冊),舊版的程式還在讀已經不給讀的
       那一份。那種情況重新整理就好,不必麻煩老師。 */
    toast(e.code === 'permission-denied'
      ? '載入失敗:請先重新整理這個頁面(Ctrl+F5)。還是不行的話再告訴老師。'
      : '載入失敗:' + e.message, 8000);
  }
}

/* ---------- 老師端頂部的班級切換器 ---------- */

/* 頁首的班級控制。
   原本是「班級名稱 + 下拉選單 + 全部班級按鈕」三個東西講同一件事,
   收成一個下拉:選單本身就顯示目前班級,最後一項進班級管理。 */
function renderClassSwitcher() {
  const el = document.getElementById('classSwitcher');
  if (!el) return;
  if (!state.classId) { el.innerHTML = ''; return; }

  const many = state.myClasses.length > 1;
  const options = state.myClasses.map(c =>
    `<option value="${c.id}" ${c.id === state.classId ? 'selected' : ''}>${escapeHtml(c.className)}</option>`
  ).join('');

  /* 一個班一個 Firebase 專案時,別的班在**另一個資料庫**裡 ——
     這裡列不出來,也沒辦法直接切過去(SDK 初始化之後換不了專案)。
     所以把它們一起放進同一個下拉,選到就重新載入進那一班。
     介面上看起來還是同一個切換選單,老師不必記住哪一班在哪裡。
     沒設定多專案的話這一段完全不會出現。 */
  const cur = (typeof Projects !== 'undefined' && Projects.current()) || null;
  const others = (typeof Projects !== 'undefined' ? Projects.all() : [])
    .filter(p => !cur || p.key !== cur.key);

  el.innerHTML = `
    <select class="class-switcher-select" title="切換班級"
            onchange="onClassSwitcherChange(this)">
      ${options}
      ${others.length ? `<option disabled>──────────</option>
        ${others.map(p => `<option value="__proj:${escapeHtml(p.key)}"
          >${escapeHtml(p.name || p.key)}</option>`).join('')}` : ''}
      ${many || others.length ? '<option disabled>──────────</option>' : ''}
      <option value="__manage">管理班級…</option>
    </select>
    <span id="syncStatus" class="sync-status synced">已同步</span>
  `;
}

function onClassSwitcherChange(sel) {
  /* 換到另一個 Firebase 專案 = 換資料庫,一定要重新載入整頁。
     硬換的話會留下一堆指向舊專案的監聽。 */
  if (sel.value.indexOf('__proj:') === 0) {
    Projects.switchTo(sel.value.slice('__proj:'.length));
    return;
  }
  if (sel.value === '__manage') {
    sel.value = state.classId;        // 選單自己彈回目前班級
    showClassPicker();
    return;
  }
  if (sel.value === state.classId) return;
  Session.switchClass(sel.value);
}

/* 基本的 HTML 逸出,避免學生姓名含特殊字元時破版 */
function escapeHtml(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
