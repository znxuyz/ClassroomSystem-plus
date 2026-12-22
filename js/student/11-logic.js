/* ============================================
   學生端 — 邏輯挑戰
   ────────────────────────────────────────────
   題目、地圖、拼積木的畫面是獨立的一頁(logic/index.html),放在 iframe 裡。
   為什麼不直接畫在 #studentView:
     · 積木編輯器有 2 MB,點進來才載入,首頁不會變慢
     · 老師一加分 render() 就會重畫整個 #studentView,
       拼到一半的積木會被洗掉 —— iframe 掛在 body 上,重畫碰不到它
     · 兩邊的樣式互不影響

   疊放:地圖時 iframe 在左邊選單的下面(選單照常用);
   作答時蓋住全部(body.logic-playing),不給別的地方可以點。

   兩邊怎麼講話:iframe 裡讀 parent.LogicStage.home。
     home.settled(id)  老師端給過分沒(null = 還沒,數字 = 看了幾個提示)
     home.sent         送出了、老師端還沒收的 { id: { h, x, at } }
     home.submit()     第一次答對,寫一筆
     home.changed()    (iframe 掛上來的)資料變了,重畫地圖
============================================ */

window.LogicStage = {
  frame: null,
  home: null,
  isPlaying: false,
  seen: '',

  /* 每次學生端重畫完都來這裡對一次:該在就掛上,不該在就收掉 */
  sync() {
    const A = StudentApp;
    const want = A.tab === 'logic' && !A.activeQuiz && !!A.student && !A.tabMaint('logic')
      && !document.getElementById('studentView').classList.contains('hidden');
    /* 老師剛好把功能關掉、學生正在作答:等他回到地圖再收,不要把拼到一半的弄不見 */
    if (!want) { if (!this.isPlaying || A.tab !== 'logic') this.unmount(); return; }
    /* 換了班(左邊選單切班):iframe 還記著上一班,答案會寫回上一班。重新掛一次 */
    if (this.frame && this.home.key !== this.keyFor()) this.unmount();
    if (!this.frame) { this.mount(); return; }
    const now = JSON.stringify([A.student.logic, Object.keys(A.myLogic || {})]);
    if (now !== this.seen) { this.seen = now; if (this.home.changed) this.home.changed(); }
  },

  keyFor() {
    const A = StudentApp, { classId, studentId } = A.classInfo;
    return `logic${A.preview ? '-demo' : ''}:${classId}:${studentId}`;
  },

  mount() {
    const A = StudentApp, s = A.student, demo = !!A.preview;
    const { classId, studentId, name } = A.classInfo;
    const corner = document.querySelector('.room-topright');
    this.seen = JSON.stringify([s.logic, Object.keys(A.myLogic || {})]);
    A.myLogic = A.myLogic || {};
    this.home = {
      key: this.keyFor(),
      strict: !demo,                 // 老師在學生模擬裡看,不進全螢幕、不作廢
      sound: demo,                   // 教室 28 台一起響會變成噪音,學生端預設關
      art: new URL(ART_BASE, document.baseURI).href,
      pet: { name: s.petName || '守護獸',
             img: s.pet ? new URL(PetEngine.getImageSrc(s), document.baseURI).href : '' },
      corner: corner ? Math.ceil(corner.offsetWidth) + 32 : 16,
      settled: id => LogicWork.used((A.student || {}).logic, id),
      get sent() { return A.myLogic; },
      submit: async (id, w) => {
        const entry = { h: w.h, x: w.x, at: Date.now() };
        if (!demo) {
          const old = Object.keys(A.myLogic).filter(k => this.home.settled(k) !== null);
          await Cloud.saveLogicWork(classId, Cloud.uid, { studentId, name }, id, entry, old);
          old.forEach(k => { delete A.myLogic[k]; });
        }
        A.myLogic[id] = entry;
      },
      playing: on => {
        this.isPlaying = on;
        document.body.classList.toggle('logic-playing', on);
        if (!on) setTimeout(() => this.sync(), 0);
      }
    };
    const f = document.createElement('iframe');
    f.id = 'logicFrame';
    f.title = '邏輯挑戰';
    f.allow = 'fullscreen; autoplay';
    f.src = 'logic/index.html?v=' + Version.mine();
    document.body.append(f);
    document.body.classList.add('logic-on');
    this.frame = f;
  },

  unmount() {
    if (!this.frame) return;
    try { if (this.home.close) this.home.close(); } catch (e) { console.warn('[邏輯挑戰]', e.message); }
    this.frame.remove();
    this.frame = this.home = null;
    this.isPlaying = false;
    document.body.classList.remove('logic-on', 'logic-playing');
  }
};

Object.assign(StudentApp, {
  myLogic: {},

  /* 畫面在 iframe 裡,這裡只有載入前的底 */
  renderLogicTab() { return '<div class="student-loading">載入中…</div>'; }
});

(function () {
  const A = StudentApp;
  const render = A.render;
  A.render = function () { const r = render.apply(this, arguments); LogicStage.sync(); return r; };
  /* 作答中不要跳出「幫守護獸取新名字」把人拉出全螢幕,回到地圖再問 */
  const ask = A.askRenameIfDue;
  A.askRenameIfDue = function () { if (!LogicStage.isPlaying) return ask.apply(this, arguments); };
})();
