/* ============================================
   DEMO 裡讓正式的「我的島」程式(js/student/12*-island*.js)跑起來的最小外殼
   ────────────────────────────────────────────
   正式網站上這些東西由學生端提供(StudentApp、PetRoom、PetEngine…)。
   DEMO 只給島需要的那幾個:守護獸、系列、three.js、進設施時要做什麼。
   進設施(島上的「進去」)不換正式的分頁,而是交給 Demo.enter() 播轉場、開場景。
============================================ */
const PET_SERIES = [{ id: 'taiwan', name: '台灣特有種' }];
const PET_SPECIES = [{ id: 'bear', series: 'taiwan' }];
const PetEngine = { getImageSrc: s => petImg(s.pet, stageOf(s.totalPoints)) };
const PetRoom = { loadThree: () => Promise.resolve(window.THREE), savedLow: () => false };
const ArcHub = { open(id) { Demo.enter('arcade', { game: id }); } };
function escapeHtml(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
const StudentApp = {
  tab: 'island', student: Mock.me, classInfo: { studentId: 's1' },
  sideRailHtml: () => '', topRightHtml: () => '',
  /* 島上每一棟要不要開門:DEMO 全部開著(邏輯挑戰、蜂巢、作業照正式規則顯示) */
  tabState: k => ({ live: true, badge: k === 'quiz' ? 1 : 0 }), tabMaint: () => false, arcadeOn: () => true, gameOff: () => false,
  groupOf: t => t,
  setTab(tab) { Demo.enter(tab); },
  render() {}
};
