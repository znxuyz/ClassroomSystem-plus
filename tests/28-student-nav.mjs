/* ============================================
   學生端的導覽:左邊那一條 + 挑戰底下那一排
   ────────────────────────────────────────────
   以前是兩套導覽:守護獸那一頁是下面一排膠囊鈕,其他頁是上面一條
   深色的橫向分頁列。同一個系統裡兩套,去別的地方的入口每換一頁
   就換一個位置,孩子每次都要重新找。

   現在**全站一條**:固定在左邊、在學生資訊卡的正下方,每一頁一樣。
   只有第一顆會換 —— 在房間裡是「擺設」,在別的頁是「回房間」。

   這一套盯:

   1. 上面那條深色的橫向分頁列**真的不見了**(不是兩套並存)。
   2. 左邊那條在每一頁都在,而且按鈕順序一樣、只有第一顆不同。
   3. **收起來不會漏事情** —— 挑戰上的數字是底下未完成的總和。
   4. **每一個功能都還到得了**。作業本來只掛在那條橫的上面,
      橫的拿掉卻忘了補,它就會變成一個算得到紅點、卻點不進去的功能。
   5. 內容要讓開左邊那條 —— 選單是浮在畫面上的,不會自己佔位置。
   6. 測驗 / 蜂巢戰紀 / 積木冒險**收在「學習挑戰」底下的下拉**,
      不是另外一條橫的,也不是各自占一格。橫的那一條會和直的疊在
      一起(踩過:蜂巢戰紀那一頁地圖直接鑽到選單底下)。
   7. 正在看的那一頁被收走(戰紀打完)時要退回守護獸。

   跑在學生模擬模式的 iframe 裡 —— 那裡面載的就是真的學生端。
============================================ */
import { loadPlaywright, openApp, prepare, report } from './lib.mjs';

/* 注意:守護獸那一頁是全螢幕的房間,不在這一套的範圍 ——
   它的 HUD 與圓鈕由 tests/46-room-page.mjs 盯。 */

const chromium = await loadPlaywright();
const { page, errors, close } = await openApp(chromium, { width: 1440, height: 1000 });
await prepare(page);

const lines = [];
const ok = (n, c, e) => lines.push((c ? '✓ ' : '✗ ') + n + (e ? ' — ' + e : ''));

await page.evaluate(() => {
  window.__apply(window.__fixture({ students: 8, historyPer: 4, questions: 4 }));
  state.shopItems = [{ id: 'i1', name: '免寫一次作業', icon: '📝', price: 30,
                       stock: 3, active: true }];
  state.quizzes = [{ id: 'z1', name: '乘法小考', status: 'open',
                     questions: [{ text: '3×3', options: ['9', '6'], answer: 0, points: 1 }] }];
  state.blockTasks = [
    { id: 't1', name: '開機打招呼', spec: '開機顯示愛心', points: 3, status: 'open',
      solution: [{ t: 'on_start', body: [{ t: 'show_icon', icon: '愛心' }] }] },
    { id: 't2', name: '計步器', spec: '搖一下加一', points: 5, status: 'open',
      solution: [{ t: 'on_start', body: [{ t: 'set_var', name: 'n', v: 0 }] }] }
  ];
  state.territoryQuestions = [1, 2, 3].map(i =>
    ({ id: 'q' + i, text: '3 × ' + i, options: ['a', 'b'], answer: 0, points: 1 }));
  state.currentGroups = [['s0', 's1'], ['s2', 's3'], ['s4', 's5']];
  TerritoryGame.config = Territory.createConfig(state.currentGroups, {
    shape: 'hex', radius: 3, seed: 7, threshold: 3, battleSeconds: 90,
    answerSeconds: 30, wrongPenalty: 0, penaltyFloor: 0, maxSwaps: 0,
    cooldownWrong: 0, cooldownSeconds: 0, stageMode: 'all', stageSeconds: 300 });
  TerritoryGame.events = [];
  showApp();
  navGoItem('preview', 'preview', '');
});
await page.waitForTimeout(2600);

const frame = () => page.frames().find(f => f !== page.mainFrame());

/* 桌機寬度才看得到按鈕上的字(窄的時候只剩圖示,那是刻意的) */
await page.evaluate(() => StudentPreview.setDevice('desktop'));
await page.waitForTimeout(1200);

const read = () => frame().evaluate(() => {
  const txt = el => el.textContent.replace(/\s+/g, ' ').trim();
  const main = document.querySelector('.student-main');
  const rail = document.querySelector('.side-rail');
  return {
    dock: [...document.querySelectorAll('.dock-btn')].map(txt),
    oldTabs: document.querySelectorAll('.student-tab').length,
    oldHeader: document.querySelectorAll('.student-header').length,
    sub: [...document.querySelectorAll('.dock-btn.is-sub')].map(txt),
    on: (document.querySelector('.dock-btn.is-sub.is-cur') || {}).textContent || '',
    oldSub: document.querySelectorAll('.student-subtab').length,
    pane: (document.querySelector('.student-pane') || {}).className || '',
    railLeft: rail ? rail.getBoundingClientRect().left : -1,
    railRight: rail ? rail.getBoundingClientRect().right : -1,
    cardTop: (() => {
      const c = document.querySelector('.hud-card');
      const d = document.querySelector('.room-dock');
      return c && d ? d.getBoundingClientRect().top - c.getBoundingClientRect().bottom : -1;
    })(),
    mainLeft: main ? main.getBoundingClientRect().left
      + parseFloat(getComputedStyle(main).paddingLeft) : -1
  };
});

/* ---------- 房間那一頁 ---------- */
await frame().evaluate(() => StudentApp.setTab('pet'));
await page.waitForTimeout(500);
const room = await read();
ok('房間那一頁的第一顆是「擺設」',
   (room.dock[0] || '').includes('擺設'), room.dock.join(' / '));

/* ---------- 其他頁 ---------- */
await frame().evaluate(() => StudentApp.setTab('rank'));
await page.waitForTimeout(400);

const a = await read();
ok('**上面那條深色的橫向分頁列不見了**(全站只剩一套導覽)',
   a.oldTabs === 0 && a.oldHeader === 0,
   a.oldTabs + ' 個分頁 / ' + a.oldHeader + ' 個頁首');
ok('其他頁的第一顆換成「回房間」,其餘按鈕順序不變',
   (a.dock[0] || '').includes('回房間')
   && a.dock.slice(1).join('|') === room.dock.slice(1).join('|'),
   a.dock.join(' / '));
ok('**蜂巢戰紀不自己占一格** —— 它和測驗、積木冒險一起收在學習挑戰底下',
   !a.dock.some(d => d.includes('蜂巢戰紀') && !d.includes('學習挑戰')),
   a.dock.join(' / '));
ok('選單貼在左邊,而且在學生資訊卡的正下方',
   a.railLeft >= 0 && a.railLeft < 40 && a.cardTop > 0 && a.cardTop < 30,
   'left ' + a.railLeft.toFixed(0) + 'px / 間距 ' + a.cardTop.toFixed(0) + 'px');
ok('**內容讓開了左邊那條** —— 選單是浮的,不讓開就會被整條蓋住',
   a.mainLeft >= a.railRight, a.mainLeft.toFixed(0) + ' ≥ ' + a.railRight.toFixed(0));

/* 1 份沒作答的測驗 + 2 題沒交的積木 = 3 */
ok('收起來的時候,「學習挑戰」上的數字是底下未完成的總和(不會漏事情)',
   /學習挑戰 3/.test(a.dock.join(' ')), a.dock.join(' / '));
ok('每一個開放中的功能都到得了',
   ['回房間', '學習挑戰', '兌換', '排行榜', '說明']
     .every(n => a.dock.some(d => d.includes(n))),
   a.dock.join(' / '));

await page.evaluate(() => StudentPreview.setTab('war'));
await page.waitForTimeout(600);
const b = await read();
ok('人在學習挑戰裡面時,下拉是展開的(看得到自己在哪一項)',
   b.sub.length === 4, b.sub.join(' / '));
ok('而且標出現在在哪一項', b.on.includes('蜂巢戰紀'), b.on.trim());
ok('**沒有另外一條橫的** —— 兩條會疊在一起', b.oldSub === 0,
   b.oldSub + ' 條');

/* 名字換掉了:孩子看到的是「積木冒險」 */
ok('積木那一項叫「積木冒險」',
   b.sub.some(t => t.includes('積木冒險')), b.sub.join(' / '));

/* 蜂巢戰紀那一頁地圖最寬,最容易鑽到選單底下 */
const warOverlap = await frame().evaluate(() => {
  const rail = document.querySelector('.side-rail').getBoundingClientRect();
  const main = document.querySelector('.student-main');
  return main.getBoundingClientRect().left
    + parseFloat(getComputedStyle(main).paddingLeft) >= rail.right;
});
ok('**蜂巢戰紀那一頁的地圖沒有被選單蓋住**', warOverlap === true);

/* ── 戰紀打完、題目收掉之後 ── */
await page.evaluate(() => {
  TerritoryGame.config = { ...TerritoryGame.config, status: 'ended' };
  state.blockTasks.forEach(t => { t.status = 'draft'; });
  StudentPreview.push();
});
await page.waitForTimeout(700);

/* 戰紀收掉時學生正站在那一頁 —— 要退回守護獸。
   守護獸現在是全螢幕的房間,所以退回去的樣子是 .room-page,
   不是原本的 .student-pane。 */
const kicked = await frame().evaluate(() =>
  !!document.querySelector('.room-page') && StudentApp.tab === 'pet');
ok('正在看的那一頁被收走時退回守護獸,不會留在空白上', kicked === true);

// 分頁列要從別的分頁看
await frame().evaluate(() => StudentApp.setTab('rank'));
await page.waitForTimeout(400);
const c = await read();
ok('只剩測驗一項時不會多長一層下拉',
   c.sub.length === 0, c.sub.length + ' 項');
ok('沒有考卷時測驗仍然進得去(不把它整個收掉)',
   c.dock.some(t => t.includes('學習挑戰')), c.dock.join(' / '));
ok('戰紀打完之後,它就從下拉裡收起來',
   !c.dock.some(t => t.includes('蜂巢戰紀')), c.dock.join(' / '));

await close();
process.exit(report('學生端的導覽:左邊那一條', lines, errors) ? 0 : 1);
