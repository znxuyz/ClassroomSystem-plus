/* ============================================
   全螢幕的守護獸房間
   ────────────────────────────────────────────
   守護獸那一頁本來是「左邊一張卡、右邊一堆區塊、下面一條長長的紀錄」。
   房間做出來之後那個版面就不對了 —— 房間被擠成右邊一小格,
   而它才是這一頁真正要看的東西。

   改成:房間佔滿整個畫面,其餘收成兩塊懸浮 UI(左上角一張毛玻璃小卡、
   下面一排圓鈕),細節收進房間裡那台電腦。

   這一套盯住的,是這個改版最容易壞掉的幾個地方:

     1. **分頁列收起來之後,路不能斷** —— 去別的地方只剩那一排圓鈕,
        而且挑戰那一顆的紅點不能省,不然學生不會知道老師出了新東西。
     2. **拖著轉房間不可以誤觸電腦** —— 電腦就在畫面中間,
        不擋的話每轉一次就跳一個視窗出來。
     3. **房間轉動時電腦要跟著走**,不然點的位置會和看到的位置差一截。
     4. 電腦視窗裡,沒學會的技能**只寫還有幾個** ——
        一個一個列出來會變成一面「你沒有的東西」的牆。
     5. 積分明細在視窗裡**自己捲**,不要把整個視窗撐長到分頁被推出畫面。
     6. 房間的圖還沒放進來時要退回原本的版面 ——
        沒有房間的全螢幕畫面是一片空白。
============================================ */
import { readFileSync } from 'node:fs';
import { loadPlaywright, openApp, prepare, report } from './lib.mjs';

const chromium = await loadPlaywright();
/* 用 http 開:正式站是 https,守護獸在那裡是 3D 場景裡的一張貼圖。
   file:// 下貼圖會被瀏覽器擋掉、退到另一條路(42 那一套在測那一條) */
const { page, errors, close } = await openApp(chromium, { width: 1440, height: 1000, http: true });
await prepare(page);

const APP_FEEDBACK = await page.evaluate(() => APP_INFO.feedbackUrl);
const lines = [];
const ok = (n, c, e) => lines.push((c ? '✓ ' : '✗ ') + n + (e ? ' — ' + e : ''));

await page.evaluate(() => {
  window.__apply(window.__fixture({ students: 8, historyPer: 4, questions: 3 }));
  const s = state.students[0];
  s.pet = 'bear';
  s.totalPoints = 420;
  s.currentPoints = 56;
  s.petName = '小黑';
  s.starsEarned = 12;
  s.inventory = [SkillEngine.fruitId(PET_SKILLS[0].id),
                 SkillEngine.fruitId(PET_SKILLS[1].id)];
  state.skills = { enabled: true, weeks: 1 };
  // 有一份沒交的考卷 —— 挑戰那一顆才會有紅點
  state.quizzes = [{ id: 'z1', title: '乘法小考', name: '乘法小考', status: 'open',
    pointsPerQuestion: 2, scoreMode: 'all',
    questions: [{ id: 'q1', type: 'choice', text: '3×3',
                  options: ['9', '6'], answer: 0 }] }];
  showApp();
  navGoItem('preview', 'preview', '');
});
await page.waitForTimeout(2600);
const f = () => page.frames().find(x => x !== page.mainFrame());
await page.evaluate(() => { StudentPreview.setDevice('desktop'); });
await page.waitForTimeout(1200);

const a = await f().evaluate(() => {
  const r = document.querySelector('.room-page');
  const room = document.querySelector('.room-page .room');
  return {
    fullscreen: !!r,
    noHeader: !document.querySelector('.student-header'),
    noTabs: document.querySelectorAll('.student-tab').length,
    noPane: !document.querySelector('.student-pane'),
    roomFills: room ? Math.round(room.getBoundingClientRect().width) : 0,
    viewport: Math.round(window.innerWidth),
    name: (document.querySelector('.hud-name') || {}).textContent || '',
    petName: (document.querySelector('.hud-pet-name') || {}).textContent || '',
    points: (document.querySelector('.hud-points strong') || {}).textContent || '',
    bar: (document.querySelector('.hud-bar i') || {}).style.width || '',
    dock: [...document.querySelectorAll('.dock-label')].map(x => x.textContent.trim()),
    badge: (document.querySelector('.dock-badge') || {}).textContent || ''
  };
});

ok('守護獸那一頁是全螢幕的房間', a.fullscreen === true);
ok('頁首、分頁列、下面那一長條都收起來了',
   a.noHeader && a.noTabs === 0 && a.noPane,
   `分頁 ${a.noTabs} 個`);
ok('房間撐滿整個寬度', Math.abs(a.roomFills - a.viewport) <= 2,
   `${a.roomFills} / ${a.viewport}`);

ok('左上角那張卡上有班級姓名、守護獸、經驗值、可用積分',
   a.name.includes('學生0') && a.petName.includes('小黑')
   && a.points === '56' && /%/.test(a.bar),
   `${a.name} · ${a.petName} · ${a.points} · ${a.bar}`);

ok('**去別的地方的路還在**:擺設、學習挑戰、兌換、排行榜、說明',
   ['擺設', '學習挑戰', '兌換', '排行榜', '說明'].every(x => a.dock.includes(x)) && !a.dock.includes('意見回饋'),
   a.dock.join('/'));
ok('挑戰那一顆的紅點不能省(分頁列收起來之後只剩這裡會通知)',
   Number(a.badge) > 0, a.badge);

/* ---------- 電腦 ---------- */
const b = await f().evaluate(() => {
  const pc = document.getElementById('roomPc');
  const box = pc ? pc.getBoundingClientRect() : null;
  const out = {
    exists: !!pc,
    tag: pc ? (pc.textContent || '').trim() : '',
    at: box ? [Math.round(box.left), Math.round(box.top)] : null
  };

  /* 拖著轉房間不可以誤觸。模擬:按下去、移開一段距離、再放開。 */
  const fire = (type, x, y) => pc.dispatchEvent(new PointerEvent(type, {
    clientX: x, clientY: y, bubbles: true }));
  StudentApp.pcOpen = false;
  fire('pointerdown', 400, 300);
  pc.dispatchEvent(new MouseEvent('click', { clientX: 480, clientY: 300, bubbles: true }));
  out.afterDrag = StudentApp.pcOpen;

  // 原地點一下就要開
  fire('pointerdown', 400, 300);
  pc.dispatchEvent(new MouseEvent('click', { clientX: 401, clientY: 301, bubbles: true }));
  out.afterTap = StudentApp.pcOpen;
  return out;
});

ok('房間裡有一台電腦,而且上面寫著可以點', b.exists === true
   && /點擊查看個人資料/.test(b.tag), b.tag);
ok('**拖著轉房間不會誤觸** —— 不然每轉一次就跳一個視窗出來',
   b.afterDrag === false);
ok('原地點一下會開', b.afterTap === true);

/* 電腦的熱區是**算出來的**:每一幀把 3D 螢幕的四個角投影到畫面上。
   走動、轉頭之後有兩種正確結果:還看得到就要跟著移,轉到背後就整個收起來
   (不收的話畫面邊緣會有一塊看不見卻點得到的東西)。 */
const wait = ms => new Promise(res => setTimeout(res, ms));
const c = await f().evaluate(async () => {
  StudentApp.closePc();
  const el = () => document.getElementById('roomPc');
  const read = () => ({ hidden: el().style.display === 'none',
                        left: Math.round(el().getBoundingClientRect().left) });
  const tick = () => new Promise(res => requestAnimationFrame(() => requestAnimationFrame(res)));
  Object.assign(PetRoom.view, { x: 0, y: -2.6, yaw: 0, pitch: -0.2 });
  await tick();
  const before = read();
  PetRoom.view.yaw = 0.3;
  await tick();
  const turned = read();
  PetRoom.view.yaw = Math.PI;
  await tick();
  const behind = read();
  PetRoom.view.yaw = 0;
  await tick();
  return { before, turned, behind };
});
ok('轉頭的時候電腦的熱區跟著走(是投影出來的,不是固定的位置)',
   !c.turned.hidden && c.turned.left !== c.before.left,
   c.before.left + ' → ' + c.turned.left);
ok('轉到背後就整個收起來', c.behind.hidden === true);

/* 意見回饋信箱:掛在前牆上,轉過去看得到就有熱區,真的用滑鼠點會開表單 */
const mb = await f().evaluate(async () => {
  const tick = () => new Promise(res => requestAnimationFrame(() => requestAnimationFrame(res)));
  Object.assign(PetRoom.view, { x: 0, y: 2.6, yaw: Math.PI, pitch: -0.1 });
  await tick();
  const el = document.getElementById('roomMail');
  const r = el && el.getBoundingClientRect();
  return el && { shown: el.style.display !== 'none', href: el.getAttribute('href'),
                 x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width };
});
ok('房間前牆有意見回饋信箱,轉過去看得到熱區',
   mb && mb.shown && mb.w >= 24 && mb.href === APP_FEEDBACK, JSON.stringify(mb));
if (mb && mb.shown) {
  await page.screenshot({ path: process.env.SHOT_MAIL || '/dev/null' }).catch(() => {});
  const box = await page.locator('iframe').first().boundingBox();
  // 測試環境連不到外網:表單那一頁直接回一頁空白,只看有沒有開對網址
  await page.context().route('https://forms.gle/**', r => r.fulfill({ body: 'form' }));
  const popup = page.context().waitForEvent('page', { timeout: 3000 }).catch(() => null);
  await page.mouse.click(box.x + mb.x, box.y + mb.y);
  const pg = await popup;
  ok('用滑鼠點信箱會開新分頁去表單', !!pg && pg.url().includes('forms.gle'), pg ? pg.url() : '沒開');
  if (pg) await pg.close();
}
await f().evaluate(() => Object.assign(PetRoom.view, { x: 0, y: -2.6, yaw: 0, pitch: -0.2 }));

/* ---------- 一進房間 ---------- */
const first = await f().evaluate(async () => {
  await new Promise(res => setTimeout(res, 300));
  return { three: typeof THREE, canvas: !!document.querySelector('#petRoom canvas'),
           spriteShown: (PetRoom.pet.visible === true && !!PetRoom.pet.material.map) || !!PetRoom.petModel,
           domFallback: !!document.querySelector('.room-pet-dom') };
});
ok('房間是即時 3D 畫的', first.three === 'object' && first.canvas);
ok('守護獸畫在 3D 場景裡:一張貼圖或 3D 模型(家具擋得住牠)',
   first.spriteShown === true && first.domFallback === false);

/* ---------- 走動:從學生真的會做的動作開始測 ----------
   不直接呼叫 petGo / goTo —— 那樣測不到中間「點一下 vs 拖曳」的判斷。
   踩過一次:測試直接呼叫底層,學生按的那顆按鈕卻把設定丟掉了,活了四天。 */
const wk = await f().evaluate(async () => {
  const room = document.getElementById('petRoom');
  const r = room.getBoundingClientRect();
  const tick = ms => new Promise(res => setTimeout(res, ms));
  Object.assign(PetRoom.view, { x: 0, y: -2.6, yaw: 0, pitch: -0.2 });
  PetRoom.petSpot = { x: 0.8, y: 0.6 };
  PetRoom.petTo = null;
  await tick(100);
  const out = { before: { ...PetRoom.petSpot } };
  const ev = (type, x, y) => room.dispatchEvent(new PointerEvent(type, {
    clientX: x, clientY: y, pointerId: 1, bubbles: true, isPrimary: true }));
  /* 點畫面下方偏左(那裡一定是地板)一下 → 守護獸走過去 */
  const fx = r.left + r.width * 0.35, fy = r.top + r.height * 0.85;
  ev('pointerdown', fx, fy); ev('pointerup', fx, fy);
  for (let i = 0; i < 60 && PetRoom.petTo; i++) await tick(100);
  out.afterTap = { ...PetRoom.petSpot };
  out.viewStill = Math.hypot(PetRoom.view.x, PetRoom.view.y + 2.6) < 1e-6;

  /* 拖一段是看四周,不是叫牠走 */
  const yaw0 = PetRoom.view.yaw;
  const spot0 = { ...PetRoom.petSpot };
  ev('pointerdown', fx, fy);
  ev('pointermove', fx + 160, fy);
  ev('pointerup', fx + 160, fy);
  await tick(200);
  out.dragTurned = Math.abs(PetRoom.view.yaw - yaw0) > 0.2;
  out.dragDidNotWalk = Math.hypot(PetRoom.petSpot.x - spot0.x, PetRoom.petSpot.y - spot0.y) < 1e-6;
  PetRoom.view.yaw = 0;
  await tick(100);

  /* 點兩下 = 學生自己走過去。第一下已經叫守護獸往那裡走了,要收回來 ——
     不然學生走過去的時候,牠也跑到同一個點,兩個撞在一起 */
  const gx = r.left + r.width * 0.7, gy = r.top + r.height * 0.8;
  const target = PetRoom.pick(gx, gy);
  /* 兩下之間不等計時器:測試機用 CPU 模擬繪圖,一幀要好幾百毫秒,
     setTimeout 會被拖到 350ms 以上,變成兩次單點(真的手指不會這樣) */
  ev('pointerdown', gx, gy); ev('pointerup', gx, gy);
  ev('pointerdown', gx, gy); ev('pointerup', gx, gy);
  for (let i = 0; i < 60 && PetRoom.walkTo; i++) await tick(100);
  out.walked = Math.hypot(PetRoom.view.x, PetRoom.view.y + 2.6);
  out.petNotThere = Math.hypot(PetRoom.petSpot.x - target.x, PetRoom.petSpot.y - target.y) > 0.5;

  /* 鍵盤 W:按住走、放開停 */
  Object.assign(PetRoom.view, { x: 0, y: -3, yaw: 0, pitch: -0.2 });
  PetRoom.petSpot = { x: 3, y: 2 };
  const y0 = PetRoom.view.y;
  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'w', bubbles: true }));
  await tick(500);
  window.dispatchEvent(new KeyboardEvent('keyup', { key: 'w', bubbles: true }));
  out.wMoved = PetRoom.view.y - y0;
  const y1 = PetRoom.view.y;
  await tick(300);
  out.stopped = Math.abs(PetRoom.view.y - y1) < 1e-6;
  /* 電腦視窗開著的時候,按 W 不會在背後走路 */
  StudentApp.openPc('pet');
  const y2 = PetRoom.view.y;
  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'w', bubbles: true }));
  await tick(300);
  window.dispatchEvent(new KeyboardEvent('keyup', { key: 'w', bubbles: true }));
  out.pcBlocksKeys = PetRoom.view.y === y2;
  StudentApp.closePc();
  Object.assign(PetRoom.view, { x: 0, y: -2.6, yaw: 0, pitch: -0.2 });
  return out;
});
ok('點地板,守護獸就走過去',
   Math.hypot(wk.afterTap.x - wk.before.x, wk.afterTap.y - wk.before.y) > 0.3,
   JSON.stringify(wk.before) + ' → ' + JSON.stringify(wk.afterTap));
ok('點一下是叫守護獸,學生自己不動', wk.viewStill === true);
ok('拖曳是看四周,不會叫牠走', wk.dragTurned && wk.dragDidNotWalk, wk.dragTurned + ' / ' + wk.dragDidNotWalk);
ok('點兩下是學生自己走過去(守護獸不跟著跑到同一個點)', wk.walked > 0.5 && wk.petNotThere,
   wk.walked.toFixed(2) + ' 公尺');
ok('按住 W 往前走,放開就停', wk.wMoved > 0.4 && wk.stopped === true,
   wk.wMoved.toFixed(2) + ' 公尺');
ok('電腦視窗開著的時候按 W 不會在背後走路', wk.pcBlocksKeys === true);

/* ---------- 電腦視窗的三個分頁 ---------- */
const d = await f().evaluate(() => {
  StudentApp.openPc('pet');
  const out = {
    tabs: [...document.querySelectorAll('.pc-tab')].map(x => x.textContent.trim()),
    stage: (document.querySelector('.pc-pet-stage') || {}).textContent || '',
    ownedShown: document.querySelectorAll('.pc-skill').length,
    moreText: (document.querySelector('.pc-more') || {}).textContent || ''
  };
  // 沒學會的不可以一個一個列出來
  out.listsAllSkills = document.querySelectorAll('.pc-skill').length >= PET_SKILLS.length;

  StudentApp.setPcTab('week');
  out.weekBars = document.querySelectorAll('.pc-body .week-bar, .pc-body .week-col').length;
  out.hasWeek = /這禮拜/.test((document.querySelector('.pc-body') || {}).textContent || '');

  StudentApp.setPcTab('log');
  const body = document.querySelector('.pc-body');
  out.logRows = document.querySelectorAll('.pc-body .student-history-row').length;
  out.scrolls = body ? getComputedStyle(body).overflowY : '';

  // 點背景關掉、點視窗裡面不要關
  document.querySelector('.pc-win').dispatchEvent(new MouseEvent('click', { bubbles: true }));
  out.stillOpenOnInside = StudentApp.pcOpen;
  document.querySelector('.pc-back').dispatchEvent(new MouseEvent('click', { bubbles: true }));
  out.closedOnBackdrop = !StudentApp.pcOpen;
  return out;
});

ok('電腦視窗有三個分頁',
   JSON.stringify(d.tabs) === JSON.stringify(['守護獸狀態', '本週積分', '積分紀錄']),
   d.tabs.join('/'));
ok('守護獸狀態寫得出進化階段', /獸|卵/.test(d.stage), d.stage);
ok('已經學會的技能列得出來', d.ownedShown === 2, String(d.ownedShown));
ok('**沒學會的只寫還有幾個**,不要列成一面「你沒有的東西」的牆',
   d.listsAllSkills === false && /還有\s*\d+\s*個技能沒學會/.test(d.moreText),
   d.moreText.trim().slice(0, 40));
ok('本週積分那一頁是長條圖', d.hasWeek === true);
ok('積分明細列得出來', d.logRows > 0, d.logRows + ' 筆');
ok('明細在視窗裡自己捲(不要把分頁推出畫面)',
   d.scrolls === 'auto' || d.scrolls === 'scroll', d.scrolls);
ok('點視窗裡面不會關掉', d.stillOpenOnInside === true);
ok('點旁邊的暗背景會關掉', d.closedOnBackdrop === true);

/* ---------- 五種風格的電腦都點得開 ----------
   換風格之後書桌的外型整個不一樣(懸浮控制台、日式矮桌、貝殼桌……),
   但「點電腦看個人資料」不能因此壞掉。用真的滑鼠點熱區。 */
const styleIds = await f().evaluate(() => PetRoom.styles.map(s => s.id));
const pcOpens = [];
for (const id of styleIds) {
  await f().evaluate(async id => {
    StudentApp.closePc();
    PetRoom.setStyle(id);
    Object.assign(PetRoom.view, { x: -2.2, y: 3.2, yaw: 0.55, pitch: -0.15 });
    PetRoom.petSpot = { x: 2, y: 0 };
    await new Promise(res => requestAnimationFrame(() => requestAnimationFrame(res)));
  }, id);
  await page.waitForTimeout(150);
  const box = await f().evaluate(() => {
    const el = document.getElementById('roomPc');
    if (!el || el.style.display === 'none') return null;
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  });
  let opened = false;
  if (box) {
    const fr = await page.$('iframe');
    const fb = await fr.boundingBox();
    const scale = await page.evaluate(() => {
      const ifr = document.querySelector('iframe');
      return ifr.getBoundingClientRect().width / ifr.offsetWidth;
    });
    await page.mouse.click(fb.x + box.x * scale, fb.y + box.y * scale);
    await page.waitForTimeout(250);
    opened = await f().evaluate(() => !!document.querySelector('.pc-back'));
  }
  pcOpens.push(id + (opened ? '✓' : '✗'));
}
await f().evaluate(() => { StudentApp.closePc(); PetRoom.setStyle('wood'); });
ok('五種風格的電腦(外型都不一樣)都點得開個人資料',
   pcOpens.every(x => x.endsWith('✓')), pcOpens.join(' '));

/* ---------- 兌換:分類,而且家具不用等老師 ---------- */
await page.evaluate(() => {
  listRoomItems();
  listSkillFruits();
  StudentPreview.push();
});
await page.waitForTimeout(900);
const sh = await f().evaluate(async () => {
  const out = {};
  StudentApp.dockOpen = 'store';
  StudentApp.render();
  out.subs = [...document.querySelectorAll('.dock-sub .dock-label')].map(e => e.textContent.trim());
  StudentApp.setTab('shopRoom');
  const txt = () => (document.querySelector('.student-pane') || {}).innerText || '';
  out.roomPage = txt();
  StudentApp.setTab('shopFruit');
  out.fruitPage = txt();
  /* 送出一張家具的申請(老師那一端還沒結算):房間的擺設清單裡馬上就有 */
  StudentApp.myPurchases = [{ id: 'p1', itemId: 'room_bed', itemName: '睡墊', status: 'pending',
    currency: 'point', requestedPrice: 45, createdAt: Date.now() }];
  StudentApp.setTab('shopRoom');
  out.bedCard = [...document.querySelectorAll('.prize-card')]
    .filter(c => /睡墊/.test(c.innerText)).map(c => c.querySelector('button').innerText.trim())[0];
  out.record = txt();
  StudentApp.setTab('pet');
  out.tray = StudentApp.roomTrayHtml(StudentApp.student);
  out.canPlace = (() => { StudentApp.toggleRoomItem('bed'); return PetRoom.placed.some(p => p.id === 'bed'); })();
  StudentApp.myPurchases = [];
  return out;
});
ok('兌換底下分成「家具裝飾、技能果實」,和學習挑戰一樣是展開的',
   sh.subs.includes('家具裝飾') && sh.subs.includes('技能果實'), sh.subs.join('/'));
ok('家具裝飾那一頁只有家具與風格,沒有果實',
   /睡墊/.test(sh.roomPage) && /房間風格/.test(sh.roomPage) && !/技能果實/.test(sh.roomPage));
ok('技能果實那一頁只有果實,沒有家具',
   /技能果實/.test(sh.fruitPage) && !/睡墊/.test(sh.fruitPage));
ok('**家具不用等老師**:送出的那一刻就算擁有', sh.bedCard === '已擁有', sh.bedCard);
ok('家具不列兌換紀錄(換了就能用,老師說不用看紀錄)', !/我的兌換紀錄/.test(sh.record) && !/老師確認|等老師發放/.test(sh.record));
ok('剛換到的家具馬上出現在擺設清單、擺得進房間', /睡墊/.test(sh.tray) && sh.canPlace === true);
const shopJs = readFileSync(new URL('../js/feature-shop.js', import.meta.url), 'utf8');
ok('老師那一端把家具、房間風格當成自動發放(不進待發放清單)',
   /function isSystemShopItem[\s\S]{0,400}RoomShop\.isRoomThing/.test(shopJs));

/* ---------- 點數不夠:用真的滑鼠按那顆灰按鈕,要跳框說還差多少 ---------- */
await f().evaluate(() => {
  StudentApp.myPurchases = [];
  StudentApp.student.currentPoints = 0;
  StudentApp.setTab('shopFruit');
});
await page.waitForTimeout(300);
let dlg = '';
page.once('dialog', d => { dlg = d.message(); d.dismiss(); });
const shortBtn = f().locator('.prize-card button.is-short').first();
const hasShort = await shortBtn.count();
if (hasShort) { await shortBtn.click(); await page.waitForTimeout(400); }
ok('點數不夠按下去會跳框說「不夠、還差多少」', hasShort > 0 && /不夠/.test(dlg) && /還差/.test(dlg), dlg || '沒有跳框');
await f().evaluate(() => StudentApp.setTab('pet'));

/* ---------- 左邊那條選單旁邊沒有灰色的底 ----------
   這條是會捲動的;卡片有陰影的話,陰影被捲動框切成一塊方方的灰底 */
const rail = await f().evaluate(() => [...document.querySelectorAll('.side-rail .hud-card, .side-rail .room-dock')]
  .map(e => getComputedStyle(e).boxShadow));
ok('左邊兩塊卡片沒有會被切成灰底的陰影', rail.length === 2 && rail.every(x => x === 'none'), rail.join(' | '));

/* ---------- 房間的圖還沒放進來 ---------- */
const e = await f().evaluate(() => {
  const keep = PetRoom.meta;
  PetRoom.meta = false;
  StudentApp.render();
  const out = {
    /* 退回去的樣子:不是全螢幕房間,而是原本那個有內容區的版面。
       頁首已經不存在了(全站共用左邊那條選單),所以看的是內容區。 */
    fellBack: !document.querySelector('.room-page')
      && !!document.querySelector('.student-main')
      && !!document.querySelector('.side-rail')
  };
  PetRoom.meta = keep;
  StudentApp.render();
  return out;
});
ok('房間的圖還沒放進來時退回原本的版面(不是一片空白)',
   e.fellBack === true);

/* ---------- 3D 的守護獸(黑熊・守護神獸有模型) ----------
   有模型的就換成會走路的 3D 模型,2D 立牌收起來;點牠還是會跳;
   沒有模型的種類照舊用 2D 立牌。 */
const m3 = await f().evaluate(async () => {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  for (let i = 0; i < 40 && !PetRoom.petModel; i++) await wait(100);
  Object.assign(PetRoom.view, { x: 0.3, y: -4.2, yaw: 0, pitch: -0.2 });
  PetRoom.petTo = null;
  PetRoom.petSpot = { x: 0.3, y: -1.6 };
  await wait(400);
  const out = { model: !!PetRoom.petModel, sprite: PetRoom.pet.visible,
                acts: Object.keys(PetRoom.petActs || {}).sort().join(',') };
  const fx = PetRoom.petFx;
  out.fx = !!fx && fx.group.parent === PetRoom.petModel;
  let bone = false;
  if (fx) fx.group.parent.traverse(o => { if (o.isBone && o.children.some(c => c.userData.petFx)) bone = true; });
  out.gemOnBone = bone;
  // 牠在畫面上的位置(胸口):給真的滑鼠去點
  const v = new THREE.Vector3(0.3, 0.6, 1.6).project(PetRoom.camera);
  const r = PetRoom.el.getBoundingClientRect();
  out.x = r.left + (v.x + 1) / 2 * r.width;
  out.y = r.top + (1 - v.y) / 2 * r.height;
  return out;
});
ok('黑熊守護神獸有特效(水流、星芒、胸口寶石黏在骨頭上會跟著動)', m3.fx && m3.gemOnBone, JSON.stringify(m3));
ok('黑熊守護神獸換成 3D 模型(有 walk、run),2D 立牌收起來',
   m3.model && m3.sprite === false && /(^|,)run(,|$)/.test(m3.acts) && /(^|,)walk(,|$)/.test(m3.acts), JSON.stringify(m3));
if (m3.model) {
  const ib = await page.locator('iframe').first().boundingBox();
  await f().evaluate(() => { PetRoom._hop = 0; });
  await page.mouse.click(ib.x + m3.x, ib.y + m3.y);
  const hopped = await f().evaluate(() => PetRoom._hop > 0);
  ok('用滑鼠點 3D 的守護獸,牠會跳', hopped);
  const w = await f().evaluate(async () => {
    PetRoom.petGo(2.5, 0.5);
    await new Promise(r => setTimeout(r, 500));
    return PetRoom.petActs.walk.getEffectiveWeight();
  });
  ok('牠走路的時候在播走路動作', w > 0.5, w.toFixed(2));
}
const m2 = await f().evaluate(async () => {
  PetRoom.setPetImage('assets/pets/cat-baby.png');
  await new Promise(r => setTimeout(r, 600));
  const out = { model: !!PetRoom.petModel, sprite: PetRoom.pet.visible, fx: !!PetRoom.petFx };
  PetRoom.setPetImage(PetEngine.getImageSrc(StudentApp.student));
  return out;
});
ok('沒有模型的(例如石虎幼獸)照舊是 2D 立牌,也沒有特效', !m2.model && m2.sprite && !m2.fx, JSON.stringify(m2));

/* 有 3D 模型的:模型載好之前不要先閃一下 2D 圖(老師回報:先跳出 2D 才變 3D) */
const m4 = await f().evaluate(async () => {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  PetRoom.setPetImage('assets/pets/cat-baby.png');      // 先換成一隻 2D 的,立牌是亮著的
  for (let i = 0; i < 30 && !PetRoom.pet.visible; i++) await wait(50);
  const before = PetRoom.pet.visible;
  PetRoom.setPetImage('assets/pets/cat-guardian.png');
  let flashed = 0, frames = 0;
  for (let i = 0; i < 200 && !PetRoom.petModel; i++) {
    await new Promise(r => requestAnimationFrame(r));
    frames++;
    if (PetRoom.pet.visible || document.querySelector('.room-pet-dom')) flashed++;
  }
  const out = { before, flashed, frames, model: !!PetRoom.petModel, key: PetRoom._modelKey,
                fx: !!PetRoom.petFx, acts: Object.keys(PetRoom.petActs || {}).sort().join(',') };
  PetRoom.setPetImage(PetEngine.getImageSrc(StudentApp.student));
  return out;
});
ok('石虎守護神獸也是 3D 的(有 walk、run、特效)', m4.model && m4.key === 'cat-guardian' && m4.fx && /walk/.test(m4.acts) && /run/.test(m4.acts), JSON.stringify(m4));
ok('換成有 3D 模型的守護獸時,載好之前不會先閃出 2D 圖', m4.before && m4.flashed === 0, JSON.stringify(m4));
const m6 = await f().evaluate(async () => {
  // 櫻花鉤吻鮭:沒有骨架,用程式擺尾;浮在半空
  const wait = ms => new Promise(r => setTimeout(r, ms));
  PetRoom.setPetImage('assets/pets/salmon-guardian.png');
  for (let i = 0; i < 60 && !PetRoom.petModel; i++) await wait(100);
  const t0 = PetRoom._swim ? PetRoom._swim.uSwimT.value : null;
  await wait(500);
  const out = { model: !!PetRoom.petModel, key: PetRoom._modelKey, fx: !!PetRoom.petFx,
                swim: PetRoom._swim ? +(PetRoom._swim.uSwimT.value - t0).toFixed(2) : null,
                y: PetRoom.petModel ? +PetRoom.petModel.position.y.toFixed(2) : null };
  PetRoom.setPetImage(PetEngine.getImageSrc(StudentApp.student));
  return out;
});
ok('櫻花鉤吻鮭守護神獸是 3D 的,浮在半空、尾巴一直在擺、有特效',
   m6.model && m6.key === 'salmon-guardian' && m6.fx && m6.swim > 0.5 && m6.y > 0.3, JSON.stringify(m6));
const m7 = await f().evaluate(async () => {
  // 帝雉:通用骨架,停著翅膀收起來(翅尖比肩膀低),飛的時候離地、翅膀張開
  const wait = ms => new Promise(r => setTimeout(r, ms));
  PetRoom.setPetImage('assets/pets/pheasant-guardian.png');
  for (let i = 0; i < 60 && !PetRoom.petModel; i++) await wait(100);
  PetRoom.petTo = null;
  await wait(600);
  const tipY = () => {
    let tip = null, sh = null;
    PetRoom.petModel.traverse(o => { if (o.name === 'Bone_022') tip = o; if (o.name === 'Bone_024') sh = o; });
    const a = new THREE.Vector3(), b = new THREE.Vector3();
    tip.getWorldPosition(a); sh.getWorldPosition(b);
    return a.y - b.y;
  };
  const out = { model: !!PetRoom.petModel, key: PetRoom._modelKey, fx: !!PetRoom.petFx, bird: !!PetRoom._bird };
  if (out.bird) {
    out.restTip = +tipY().toFixed(2);
    out.restY = +PetRoom.petModel.position.y.toFixed(2);
    PetRoom.petSpot = { x: 2, y: 0.2 };
    PetRoom.petGo(-2, 0.2);
    await wait(700);
    out.flyY = +PetRoom.petModel.position.y.toFixed(2);
    out.flyFly = +PetRoom._bird.fly.toFixed(2);
  }
  PetRoom.setPetImage(PetEngine.getImageSrc(StudentApp.student));
  return out;
});
ok('帝雉守護神獸是 3D 的:停著翅膀收起來,移動時飛起來', m7.model && m7.key === 'pheasant-guardian' && m7.fx && m7.bird &&
   m7.restTip < -0.1 && m7.restY < 0.1 && m7.flyY > 0.3 && m7.flyFly > 0.5, JSON.stringify(m7));
const m8 = await f().evaluate(async () => {
  // 帝雉:通用骨架,停著翅膀收起來(翅尖比肩膀低),飛的時候離地、翅膀張開
  const wait = ms => new Promise(r => setTimeout(r, ms));
  PetRoom.setPetImage('assets/pets/magpie-guardian.png');
  for (let i = 0; i < 60 && !PetRoom.petModel; i++) await wait(100);
  PetRoom.petTo = null;
  await wait(600);
  const tipY = () => {
    let tip = null, sh = null;
    PetRoom.petModel.traverse(o => { if (o.name === 'wingR2') tip = o; if (o.name === 'wingR1') sh = o; });
    const a = new THREE.Vector3(), b = new THREE.Vector3();
    tip.getWorldPosition(a); sh.getWorldPosition(b);
    return a.y - b.y;
  };
  const out = { model: !!PetRoom.petModel, key: PetRoom._modelKey, fx: !!PetRoom.petFx, bird: !!PetRoom._bird };
  if (out.bird) {
    out.restTip = +tipY().toFixed(2);
    out.restY = +PetRoom.petModel.position.y.toFixed(2);
    PetRoom.petSpot = { x: 2, y: 0.2 };
    PetRoom.petGo(-2, 0.2);
    await wait(700);
    out.flyY = +PetRoom.petModel.position.y.toFixed(2);
    out.flyFly = +PetRoom._bird.fly.toFixed(2);
  }
  PetRoom.setPetImage(PetEngine.getImageSrc(StudentApp.student));
  return out;
});
ok('台灣藍鵲守護神獸(自己綁的骨架)停著收翅、移動時飛起來', m8.model && m8.key === 'magpie-guardian' && m8.fx && m8.bird &&
   m8.restTip < -0.05 && m8.restY < 0.1 && m8.flyY > 0.3 && m8.flyFly > 0.5, JSON.stringify(m8));
const m9 = await f().evaluate(async () => {
  // 穿山甲:自己綁的四足骨架,走路時腳會擺
  const wait = ms => new Promise(r => setTimeout(r, ms));
  PetRoom.setPetImage('assets/pets/pangolin-guardian.png');
  for (let i = 0; i < 60 && !PetRoom.petModel; i++) await wait(100);
  const out = { model: !!PetRoom.petModel, key: PetRoom._modelKey, fx: !!PetRoom.petFx, quad: !!PetRoom._quad };
  if (out.quad) {
    const leg = () => PetRoom._quad.legs[0][0].b.quaternion.angleTo(PetRoom._quad.legs[0][0].L);
    PetRoom.petTo = null;
    await wait(500);
    out.rest = +leg().toFixed(2);
    PetRoom.petSpot = { x: 2, y: 0.2 };
    PetRoom.petGo(-2, 0.2);
    let max = 0;
    for (let i = 0; i < 12; i++) { await wait(40); max = Math.max(max, leg()); }
    out.walk = +max.toFixed(2);
  }
  PetRoom.setPetImage(PetEngine.getImageSrc(StudentApp.student));
  return out;
});
ok('穿山甲守護神獸(自己綁的四足骨架)站著腳不動、走路時腳會擺', m9.model && m9.key === 'pangolin-guardian' && m9.fx && m9.quad &&
   m9.rest < 0.02 && m9.walk > 0.2, JSON.stringify(m9));
const m10 = await f().evaluate(async () => {
  // 山羌:Meshy 四足骨架,有 walk、run
  const wait = ms => new Promise(r => setTimeout(r, ms));
  PetRoom.setPetImage('assets/pets/deer-guardian.png');
  for (let i = 0; i < 60 && !PetRoom.petModel; i++) await wait(100);
  const out = { model: !!PetRoom.petModel, key: PetRoom._modelKey, fx: !!PetRoom.petFx,
                acts: Object.keys(PetRoom.petActs || {}).sort().join(',') };
  PetRoom.setPetImage(PetEngine.getImageSrc(StudentApp.student));
  return out;
});
ok('山羌守護神獸是 3D 的(Meshy 四足骨架,有 walk、run、特效)', m10.model && m10.key === 'deer-guardian' && m10.fx &&
   /walk/.test(m10.acts) && /run/.test(m10.acts), JSON.stringify(m10));
const m11 = await f().evaluate(async () => {
  // 台灣獼猴:Meshy 雙足骨架,有 walk、run
  const wait = ms => new Promise(r => setTimeout(r, ms));
  PetRoom.setPetImage('assets/pets/macaque-guardian.png');
  for (let i = 0; i < 60 && !PetRoom.petModel; i++) await wait(100);
  const out = { model: !!PetRoom.petModel, key: PetRoom._modelKey, fx: !!PetRoom.petFx,
                acts: Object.keys(PetRoom.petActs || {}).sort().join(',') };
  PetRoom.setPetImage(PetEngine.getImageSrc(StudentApp.student));
  return out;
});
ok('台灣獼猴守護神獸是 3D 的(Meshy 雙足骨架,有 walk、run、特效)', m11.model && m11.key === 'macaque-guardian' && m11.fx &&
   /walk/.test(m11.acts) && /run/.test(m11.acts), JSON.stringify(m11));
const m12 = await f().evaluate(async () => {
  // 台灣雲豹:Meshy 四足骨架,有 walk、run;原檔每面獨立法線,打包時重算平滑法線再簡化
  const wait = ms => new Promise(r => setTimeout(r, ms));
  PetRoom.setPetImage('assets/pets/leopard-guardian.png');
  for (let i = 0; i < 60 && !PetRoom.petModel; i++) await wait(100);
  const out = { model: !!PetRoom.petModel, key: PetRoom._modelKey, fx: !!PetRoom.petFx,
                acts: Object.keys(PetRoom.petActs || {}).sort().join(','),
                yaw: PetRoom.petModel ? +PetRoom.petModel.children[0].rotation.y.toFixed(3) : null,
                tail: PetRoom.petActs && PetRoom.petActs.walk ? PetRoom.petActs.walk.getClip().tracks.filter(t => /^tail/.test(t.name)).length : -1,
                neck: PetRoom.petActs && PetRoom.petActs.walk ? PetRoom.petActs.walk.getClip().tracks.filter(t => /^neck/.test(t.name)).length : -1 };
  PetRoom.setPetImage(PetEngine.getImageSrc(StudentApp.student));
  return out;
});
ok('台灣雲豹守護神獸是 3D 的(Meshy 四足骨架,有 walk、run、特效)', m12.model && m12.key === 'leopard-guardian' && m12.fx &&
   /walk/.test(m12.acts) && /run/.test(m12.acts), JSON.stringify(m12));
ok('雲豹的模型頭朝 -x,要先轉 +90° 才會頭朝前(轉錯方向會屁股對著學生)', m12.yaw === 1.571, JSON.stringify(m12));
ok('雲豹骨架綁反:尾巴骨頭(其實是頭)不跟動作,屁股那端的脖子骨頭照常動', m12.tail === 0 && m12.neck > 0, JSON.stringify(m12));
const m13 = await f().evaluate(async () => {
  // 台灣長鬃山羊:Meshy 四足骨架,有 walk、run;骨架沒綁反,不用轉正
  const wait = ms => new Promise(r => setTimeout(r, ms));
  PetRoom.setPetImage('assets/pets/serow-guardian.png');
  for (let i = 0; i < 60 && !PetRoom.petModel; i++) await wait(100);
  const out = { model: !!PetRoom.petModel, key: PetRoom._modelKey, fx: !!PetRoom.petFx,
                acts: Object.keys(PetRoom.petActs || {}).sort().join(',') };
  PetRoom.setPetImage(PetEngine.getImageSrc(StudentApp.student));
  return out;
});
ok('台灣長鬃山羊守護神獸是 3D 的(Meshy 四足骨架,有 walk、run、特效)', m13.model && m13.key === 'serow-guardian' && m13.fx &&
   /walk/.test(m13.acts) && /run/.test(m13.acts), JSON.stringify(m13));
const m14 = await f().evaluate(async () => {
  // 黑面琵鷺:自己綁的鳥骨架;停著收翅、飛的時候翅膀張開、長腳往後伸
  const wait = ms => new Promise(r => setTimeout(r, ms));
  PetRoom.setPetImage('assets/pets/spoonbill-guardian.png');
  for (let i = 0; i < 60 && !PetRoom.petModel; i++) await wait(100);
  const out = { model: !!PetRoom.petModel, key: PetRoom._modelKey, fx: !!PetRoom.petFx,
                wings: PetRoom._bird ? PetRoom._bird.wings.length : 0 };
  if (PetRoom._bird) {
    const k = PetRoom._bird, B = {}, V = n => B[n].getWorldPosition(new THREE.Vector3());
    PetRoom.petModel.traverse(b => { if (b.isBone) B[b.name] = b; });
    const w0 = PetRoom._walking, at = fly => {
      k.fly = fly; k.ph = 0; PetRoom._walking = !!fly; PetRoom.driveBird(0, 0);
      PetRoom.petModel.updateMatrixWorld(true);
      return { span: V('wingR2').distanceTo(V('wingL2')), leg: B.legR1.quaternion.angleTo(k.legs[0][0].L) };
    };
    const rest = at(0), fly = at(1);
    PetRoom._walking = w0; k.fly = 0;
    Object.assign(out, { rest, fly });
  }
  PetRoom.setPetImage(PetEngine.getImageSrc(StudentApp.student));
  return out;
});
ok('黑面琵鷺守護神獸(自己綁的鳥骨架)停著收翅、飛的時候張開翅膀、腳往後伸', m14.model && m14.key === 'spoonbill-guardian' && m14.fx &&
   m14.wings === 2 && m14.fly.span > m14.rest.span * 1.5 && m14.rest.leg < 0.01 && m14.fly.leg > 0.5, JSON.stringify(m14));
const m15 = await f().evaluate(async () => {
  // 台灣白海豚:Meshy 通用骨架,程式轉骨頭;尾巴要上下擺(不是左右),游的時候擺得比停著大
  const wait = ms => new Promise(r => setTimeout(r, ms));
  PetRoom.setPetImage('assets/pets/dolphin-guardian.png');
  for (let i = 0; i < 60 && !PetRoom.petModel; i++) await wait(100);
  const out = { model: !!PetRoom.petModel, key: PetRoom._modelKey, fx: !!PetRoom.petFx };
  const k = PetRoom._dolphin;
  if (k) {
    out.bones = [k.spine, ...k.fins.map(x => x.c), ...k.flukes.map(x => x.c)].flat().filter(Boolean).length;
    const w0 = PetRoom._walking, hop0 = PetRoom._hop, m = PetRoom.petModel, tail = k.spine[k.spine.length - 1].b;
    PetRoom._hop = 0;
    const sweep = w => {
      const xs = [], ys = [];
      for (let i = 0; i < 16; i++) {
        k.w = w; k.ph = i * Math.PI / 8; PetRoom._walking = !!w; PetRoom.driveDolphin(0, 0);
        m.updateMatrixWorld(true);
        const p = m.worldToLocal(tail.getWorldPosition(new THREE.Vector3()));
        xs.push(p.x); ys.push(p.y);
      }
      const r = a => Math.max(...a) - Math.min(...a);
      return { x: r(xs), y: r(ys) };
    };
    out.idle = sweep(0); out.swim = sweep(1);
    PetRoom._walking = w0; PetRoom._hop = hop0; k.w = 0;
  }
  PetRoom.setPetImage(PetEngine.getImageSrc(StudentApp.student));
  return out;
});
ok('台灣白海豚守護神獸(Meshy 通用骨架)尾巴上下擺,游的時候擺得比較大', m15.model && m15.key === 'dolphin-guardian' && m15.fx &&
   m15.bones === 16 && m15.swim.y > 0.05 && m15.swim.x < 0.01 && m15.swim.y > m15.idle.y * 1.5, JSON.stringify(m15));
const m16 = await f().evaluate(async () => {
  // 麒麟:Meshy 四足骨架但沒有動作檔,走路由程式轉骨頭;骨頭名字寫錯的話會找不到(null)
  const wait = ms => new Promise(r => setTimeout(r, ms));
  PetRoom.setPetImage('assets/pets/qilin-guardian.png');
  for (let i = 0; i < 60 && !PetRoom.petModel; i++) await wait(100);
  const out = { model: !!PetRoom.petModel, key: PetRoom._modelKey, fx: !!PetRoom.petFx };
  const k = PetRoom._quad;
  if (k) {
    out.bones = [...k.legs.flat(), ...k.tail, k.head].filter(Boolean).length;
    const w0 = PetRoom._walking, swing = w => {
      k.w = w; k.ph = Math.PI / 2; PetRoom._walking = !!w; PetRoom.driveQuad(0, 0);
      return k.legs.map(l => l[0].b.quaternion.angleTo(l[0].L));
    };
    out.rest = Math.max(...swing(0)); out.walk = Math.min(...swing(1));
    PetRoom._walking = w0; k.w = 0;
  }
  PetRoom.setPetImage(PetEngine.getImageSrc(StudentApp.student));
  return out;
});
ok('麒麟守護神獸(Meshy 四足骨架、沒有動作檔)站著腳不動、走路時四隻腳都會擺', m16.model && m16.key === 'qilin-guardian' && m16.fx &&
   m16.bones === 10 && m16.rest < 0.02 && m16.walk > 0.2, JSON.stringify(m16));
const m17 = await f().evaluate(async () => {
  // 鳳凰:Meshy 通用骨架(只有編號);編號寫錯會找不到翅膀或腳
  const wait = ms => new Promise(r => setTimeout(r, ms));
  PetRoom.setPetImage('assets/pets/fenghuang-guardian.png');
  for (let i = 0; i < 60 && !PetRoom.petModel; i++) await wait(100);
  const out = { model: !!PetRoom.petModel, key: PetRoom._modelKey, fx: !!PetRoom.petFx,
                wings: PetRoom._bird ? PetRoom._bird.wings.length : 0 };
  if (PetRoom._bird) {
    const k = PetRoom._bird, B = {}, V = n => B[n].getWorldPosition(new THREE.Vector3());
    PetRoom.petModel.traverse(b => { if (b.isBone) B[b.name] = b; });
    const w0 = PetRoom._walking, at = fly => {
      k.fly = fly; k.ph = 0; PetRoom._walking = !!fly; PetRoom.driveBird(0, 0);
      PetRoom.petModel.updateMatrixWorld(true);
      return { span: V('Bone_051').distanceTo(V('Bone_049')), leg: k.legs[0][0].b.quaternion.angleTo(k.legs[0][0].L) };
    };
    const rest = at(0), fly = at(1);
    PetRoom._walking = w0; k.fly = 0;
    Object.assign(out, { rest, fly });
  }
  PetRoom.setPetImage(PetEngine.getImageSrc(StudentApp.student));
  return out;
});
ok('鳳凰守護神獸(Meshy 通用骨架)停著收翅、飛的時候張開翅膀、腳往後伸', m17.model && m17.key === 'fenghuang-guardian' && m17.fx &&
   m17.wings === 2 && m17.fly.span > m17.rest.span * 1.5 && m17.rest.leg < 0.01 && m17.fly.leg > 0.5, JSON.stringify(m17));
const m18 = await f().evaluate(async () => {
  // 貔貅:Meshy 四足骨架,走路、跑步在同一個檔裡(打包時改名成 walk、run)
  const wait = ms => new Promise(r => setTimeout(r, ms));
  PetRoom.setPetImage('assets/pets/pixiu-guardian.png');
  for (let i = 0; i < 60 && !PetRoom.petModel; i++) await wait(100);
  const out = { model: !!PetRoom.petModel, key: PetRoom._modelKey, fx: !!PetRoom.petFx,
                acts: Object.keys(PetRoom.petActs || {}).sort().join(',') };
  PetRoom.setPetImage(PetEngine.getImageSrc(StudentApp.student));
  return out;
});
ok('貔貅守護神獸是 3D 的(Meshy 四足骨架,有 walk、run、水晶珠特效)', m18.model && m18.key === 'pixiu-guardian' && m18.fx &&
   /walk/.test(m18.acts) && /run/.test(m18.acts), JSON.stringify(m18));
const m19 = await f().evaluate(async () => {
  // 九尾狐:Meshy 把後腳認成尾巴、附的走路後腳不動,所以四隻腳和五串尾巴都由程式轉
  const wait = ms => new Promise(r => setTimeout(r, ms));
  PetRoom.setPetImage('assets/pets/ninetail-guardian.png');
  for (let i = 0; i < 60 && !PetRoom.petModel; i++) await wait(100);
  const out = { model: !!PetRoom.petModel, key: PetRoom._modelKey, fx: !!PetRoom.petFx,
                acts: Object.keys(PetRoom.petActs || {}).length };
  const k = PetRoom._quad;
  if (k) {
    const w0 = PetRoom._walking, all = [...k.legs.flat(), ...k.fan.flat()];
    out.bones = all.length; out.found = all.filter(Boolean).length;
    k.w = 1; k.ph = Math.PI / 2; PetRoom._walking = true; PetRoom.driveQuad(0, 0);
    out.legs = k.legs.map(([up]) => +up.b.quaternion.angleTo(up.L).toFixed(2));
    k.w = 0; PetRoom._walking = w0;
  }
  PetRoom.setPetImage(PetEngine.getImageSrc(StudentApp.student));
  return out;
});
ok('九尾狐守護神獸四隻腳都會動(後腳不靠 Meshy 的動作)、九條尾巴的骨頭都找得到',
   m19.model && m19.key === 'ninetail-guardian' && m19.fx && m19.acts === 0 && m19.bones === 33 && m19.found === 33 &&
   m19.legs.every(a => a > 0.2), JSON.stringify(m19));
const m20 = await f().evaluate(async () => {
  // 獬豸:Meshy 四足骨架,走路、跑步在同一個檔裡(打包時改名成 walk、run)
  const wait = ms => new Promise(r => setTimeout(r, ms));
  PetRoom.setPetImage('assets/pets/xiezhi-guardian.png');
  for (let i = 0; i < 60 && !PetRoom.petModel; i++) await wait(100);
  const out = { model: !!PetRoom.petModel, key: PetRoom._modelKey, fx: !!PetRoom.petFx,
                acts: Object.keys(PetRoom.petActs || {}).sort().join(',') };
  PetRoom.setPetImage(PetEngine.getImageSrc(StudentApp.student));
  return out;
});
ok('獬豸守護神獸是 3D 的(Meshy 四足骨架,有 walk、run、特效)', m20.model && m20.key === 'xiezhi-guardian' && m20.fx &&
   /walk/.test(m20.acts) && /run/.test(m20.acts), JSON.stringify(m20));
const m21 = await f().evaluate(async () => {
  // 年獸、玄武、白虎(自帶 walk、run);朱雀、鯤鵬(鳥的程式);青龍(長身體的程式)。骨頭編號寫錯會找不到
  const wait = ms => new Promise(r => setTimeout(r, ms)), out = {}, P = PetRoom;
  for (const id of ['nian', 'xuanwu', 'baihu', 'zhuque', 'kunpeng', 'qinglong']) {
    P.setPetImage(`assets/pets/${id}-guardian.png`);
    for (let i = 0; i < 60 && !(P.petModel && P._modelKey === id + '-guardian'); i++) await wait(100);
    const r = out[id] = { model: !!P.petModel && P._modelKey === id + '-guardian', fx: !!P.petFx,
                          acts: Object.keys(P.petActs || {}).sort().join(',') };
    const b = P._bird, d = P._dragon, spec = P.MODELS[id + '-guardian'], w0 = P._walking;
    if (b) {
      r.bones = b.wings.length === 2 && [...b.legs.flat(), ...b.tail].every(Boolean);
      P._walking = false; b.fly = 0; b.ph = 0;
      r.restY = +P.driveBird(0, 0).y.toFixed(2);
    }
    if (d) {
      r.bones = d.front.length === spec.dragon.front.length && d.neck.length === spec.dragon.neck.length &&
                d.tail.length === spec.dragon.tail.length && d.legs.flat().every(Boolean);
      const V = n => { let x; P.petModel.traverse(q => { if (q.name === n) x = q; }); return x.getWorldPosition(new THREE.Vector3()); };
      const at = w => { d.w = w; d.ph = 0; P._walking = !!w; P.driveDragon(0, 0); P.petModel.updateMatrixWorld(true);
                        return +V('Bone_063').distanceTo(V('Bone_010')).toFixed(2); };
      r.curled = at(0); r.straight = at(1); d.w = 0;
    }
    P._walking = w0;
  }
  P.setPetImage(PetEngine.getImageSrc(StudentApp.student));
  return out;
});
ok('年獸、玄武、白虎守護神獸是 3D 的(有 walk、run、特效)',
   ['nian', 'xuanwu', 'baihu'].every(k => m21[k].model && m21[k].fx && m21[k].acts === 'run,walk'), JSON.stringify(m21));
ok('朱雀停著站在地上、鯤鵬一直浮在空中(翅膀、尾巴的骨頭都找得到)',
   ['zhuque', 'kunpeng'].every(k => m21[k].model && m21[k].fx && m21[k].bones) && m21.zhuque.restY === 0 && m21.kunpeng.restY > 0.05);
ok('青龍停著尾巴盤起來、移動時身體拉直', m21.qinglong.model && m21.qinglong.fx && m21.qinglong.bones && m21.qinglong.straight > m21.qinglong.curled * 1.1);
const m22 = await f().evaluate(async () => {
  // 白澤:Meshy 四足骨架、沒有動作檔,四隻腳由程式走
  const wait = ms => new Promise(r => setTimeout(r, ms)), P = PetRoom;
  P.setPetImage('assets/pets/baize-guardian.png');
  for (let i = 0; i < 60 && !P.petModel; i++) await wait(100);
  const k = P._quad, out = { model: !!P.petModel, key: P._modelKey, fx: !!P.petFx };
  if (k) {
    const w0 = P._walking;
    out.bones = [...k.legs.flat(), ...k.tail, k.head].every(Boolean);
    k.w = 1; k.ph = Math.PI / 2; P._walking = true; P.driveQuad(0, 0);
    out.legs = out.bones && k.legs.map(([up]) => +up.b.quaternion.angleTo(up.L).toFixed(2));
    k.w = 0; P._walking = w0;
  }
  P.setPetImage(PetEngine.getImageSrc(StudentApp.student));
  return out;
});
ok('白澤守護神獸是 3D 的,走路時四隻腳都會擺', m22.model && m22.key === 'baize-guardian' && m22.fx && m22.bones &&
   m22.legs.every(a => a > 0.2), JSON.stringify(m22));
const m23 = await f().evaluate(async () => {
  // 希臘神話十二隻:都沒有動作檔,四足獸程式走路(有的會拍翅膀、離地),鳥程式飛。骨頭名字寫錯會找不到
  const wait = ms => new Promise(r => setTimeout(r, ms)), out = {}, P = PetRoom;
  for (const id of ['pegasus', 'owl', 'griffin', 'hippocampus', 'chimera', 'sphinx', 'boar', 'goldenram', 'nemean', 'hind', 'stymphalian', 'argus']) {
    P.setPetImage(`assets/pets/${id}-guardian.png`);
    for (let i = 0; i < 60 && !(P.petModel && P._modelKey === id + '-guardian'); i++) await wait(50);
    const r = out[id] = { model: !!P.petModel && P._modelKey === id + '-guardian', fx: !!P.petFx };
    const k = P._quad, b = P._bird, w0 = P._walking;
    if (k) {
      r.bones = [...k.legs.flat(), ...k.tail, k.head, ...k.wings.flatMap(w => w.c)].every(Boolean);
      if (r.bones) {
        k.w = 1; k.ph = k.wph = Math.PI / 2; P._walking = true;
        r.up = +P.driveQuad(0, 0).y.toFixed(2);
        r.legs = Math.min(...k.legs.map(([up]) => up.b.quaternion.angleTo(up.L)));
        r.wings = k.wings.map(w => +w.c[0].b.quaternion.angleTo(w.c[0].L).toFixed(2));
        r.sides = k.wings.map(w => w.sx).sort().join();
        k.w = 0; P._walking = false;
        r.rest = +P.driveQuad(0, 0).y.toFixed(2);
      }
    }
    if (b) {
      r.bones = b.wings.length === 2 && [...b.legs.flat(), ...b.tail].every(Boolean);
      P._walking = false; b.fly = 0; b.ph = 0; r.rest = +P.driveBird(0, 0).y.toFixed(2);
      P._walking = true; b.fly = 1; r.up = +P.driveBird(0, 0).y.toFixed(2); b.fly = 0;
    }
    P._walking = w0;
  }
  P.setPetImage(PetEngine.getImageSrc(StudentApp.student));
  return out;
});
ok('希臘神話十二隻守護神獸都是 3D 的(有特效、骨頭都找得到、停著站在地上)',
   Object.keys(m23).length === 12 && Object.values(m23).every(r => r.model && r.fx && r.bones && r.rest === 0), JSON.stringify(m23));
ok('希臘神話的四足獸走路四隻腳都會擺', ['pegasus', 'griffin', 'hippocampus', 'chimera', 'sphinx', 'boar', 'goldenram', 'nemean', 'hind'].every(k => m23[k].legs > 0.2));
ok('天馬、獅鷲、金羊、斯芬克斯兩邊翅膀都會拍;前三隻移動時離地,三隻鳥會飛',
   ['pegasus', 'griffin', 'goldenram', 'sphinx'].every(k => m23[k].sides === '-1,1' && m23[k].wings.every(a => a > 0.2)) &&
   ['pegasus', 'griffin', 'goldenram', 'owl', 'stymphalian', 'argus'].every(k => m23[k].up > 0.2) && m23.sphinx.up < 0.1);
const m5 = await f().evaluate(async () => {
  // 模型檔載不到:要退回 2D 立牌,不能整隻不見
  const keep = PetRoom.MODELS['cat-adult'];
  PetRoom.MODELS['cat-adult'] = { h: 1 };              // 假裝有模型,但模型檔載不到(網路斷了)
  PetRoom._js = PetRoom._js || {};
  PetRoom._js['assets/pets3d/cat-adult.js'] = Promise.resolve(false);
  PetRoom.setPetImage('assets/pets/cat-adult.png');
  for (let i = 0; i < 60 && !PetRoom.pet.visible; i++) await new Promise(r => setTimeout(r, 50));
  const out = { sprite: PetRoom.pet.visible, model: !!PetRoom.petModel };
  if (keep) PetRoom.MODELS['cat-adult'] = keep; else delete PetRoom.MODELS['cat-adult'];
  delete PetRoom._js['assets/pets3d/cat-adult.js'];
  PetRoom.setPetImage(PetEngine.getImageSrc(StudentApp.student));
  return out;
});
ok('模型檔載不到的時候退回 2D 立牌', m5.sprite && !m5.model, JSON.stringify(m5));

/* ---------- CSS 的兩個要求 ---------- */
const css = readFileSync(new URL('../css/room-page.css', import.meta.url), 'utf8');
ok('左上角那張卡是毛玻璃,而且不支援的瀏覽器也讀得到字',
   /backdrop-filter:\s*blur/.test(css) && /rgba\(16, 20, 28/.test(css));
ok('提示標籤在「減少動態」時不要一直浮',
   /prefers-reduced-motion[\s\S]*room-pc-tag[\s\S]*animation:\s*none/.test(css));

await close();
process.exit(report('全螢幕的守護獸房間', lines, errors) ? 0 : 1);
