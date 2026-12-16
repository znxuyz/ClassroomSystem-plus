/* ============================================
   渲染:整體
   呼叫所有區塊的渲染函式,當資料變動時可呼叫此函式重新繪製整個 App
============================================ */

function renderAll() {
  // 雲端模式的班級名稱由頁首的下拉選單顯示,這裡就不重複一次
  const header = document.getElementById('headerClassName');
  if (header) {
    header.textContent = state.className;
    header.style.display = state.classId ? 'none' : '';
  }
  
  const teacher = document.getElementById('headerTeacherName');
  if (teacher) teacher.textContent = state.teacherName;
  
  const proj = document.getElementById('projClassName');
  if (proj) proj.textContent = state.className;
  
  renderStudentList();
  renderQuizList();
  renderSelectedStudent();
  renderRuleGrid();
  renderProjector();
  renderRulesEditor();
  renderAttendanceAward();
  renderDataUsage();
  renderSkillBoard();
  if (typeof renderArcadeSettings === 'function') renderArcadeSettings();
  if (typeof renderFeatureToggles === 'function') renderFeatureToggles();
  renderWeeklyPanel();
  renderOverview();
  renderSettings();
  updateTimerDisplay();
}

/* ============================================
   啟動
============================================ */

document.addEventListener('DOMContentLoaded', () => {
  /* 學生模擬模式:這一份 index.html 是被老師那一頁用 iframe 載進來的,
     不要去連雲端、不要跑登入流程 —— 資料會由父視窗送進來。 */
  if (StudentPreviewFrame.isPreview()) { StudentPreviewFrame.boot(); return; }
  /* 「我在跑的是不是最新版」。學生模擬的 iframe 不必查 ——
     它和父視窗是同一份 index.html,查了只會跳兩次提示。 */
  if (typeof Version !== 'undefined') Version.start();

  /* 積木的解答是停手 1.2 秒才存的(見 BlockTasks.saveSoon)。
     關頁面或切到別的分頁時,那一筆還沒存的要先送出去。
     visibilitychange 比 beforeunload 可靠 —— 手機上關分頁常常
     不會觸發 beforeunload。 */
  const flush = () => {
    if (typeof BlockTasks !== 'undefined' && BlockTasks.flushSave) BlockTasks.flushSave();
  };
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flush();
  });
  window.addEventListener('pagehide', flush);

  Session.boot();
});
