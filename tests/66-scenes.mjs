/* ============================================
   島上的建築內部(3.46.0;js/student/13-scenes.js)
   ────────────────────────────────────────────
   使用者 12/27 的混合版:測驗、積木冒險、蜂巢戰紀、作業用 2.5D 插畫,
   其他用 3D 室內;名稱用原本的功能名稱;規則與設定不變,只有外觀和進入路徑。
   這一套盯住的:

   1. 只有「我的島」一個開關(3.47.1 合併),預設關著,不多寫一筆。
   2. 我的島關著時功能頁沒有場景。
   3. 打開之後:每一頁的背景是對的那一種(2.5D / 3D),標題是原本的功能名稱,有「回到島上」。
   4. **裡面那一頁和沒有場景時一模一樣**(同一份 HTML) —— 規則和設定沒被動到。
   5. 老師加分、名冊更新會一直 render:背景不能每次重建(同一個元素、同一個 canvas)。
   6. 積木冒險打開題目、回守護獸房間、到島上:沒有背景。
   7. 從島上走進建築有轉場;「回到島上」回得去。
   8. 關掉之後回到預設。
   9. 場景裡可以點的東西(3.47.0):一樣東西對一張卡;只替學生按「打開」,兌換只帶到那張卡。
============================================ */
import { loadPlaywright, openApp, prepare, report } from './lib.mjs';

const chromium = await loadPlaywright();
const { page, errors, close } = await openApp(chromium, { width: 1440, height: 1000, http: true });
await prepare(page);

const lines = [];
const ok = (n, c, e) => lines.push((c ? '✓ ' : '✗ ') + n + (e ? ' — ' + e : ''));

await page.evaluate(() => {
  localStorage.setItem('island-gfx', 'low');
  window.__apply(window.__fixture({ students: 6, historyPer: 2, questions: 2 }));
  const s = state.students[0];
  s.pet = 'qilin'; s.totalPoints = 120;
  showApp();
});

/* ---------- 1. 只有一個開關(3.47.1,使用者 12/27:我的島跟建築內部是相同功能) ---------- */
const board = await page.evaluate(() => {
  navGoItem('settings', 'settings', 'setFeature');
  return { island: !!document.getElementById('ft-island'), scenes: !!document.getElementById('ft-scenes'), features: JSON.stringify(state.features) };
});
ok('功能開關只有「我的島」,沒有另一個「島上的建築內部」', board.island && !board.scenes);
ok('預設不多寫一筆設定', board.features === '{"off":{}}', board.features);

await page.evaluate(() => { applyFeatureToggle('island', true); StudentPreview.studentId = state.students[0].id; navGoItem('preview', 'preview', ''); });
await page.waitForTimeout(2600);
const frame = () => page.frames().find(f => f !== page.mainFrame());
await page.evaluate(() => StudentPreview.setDevice('desktop'));
await page.waitForTimeout(1500);

/* 每一頁:場景關著時的那一頁 HTML,之後拿來比 */
const TABS = ['quiz', 'blocks', 'homework', 'war', 'achieve', 'shopRoom', 'shopFruit', 'shop', 'rank', 'arcade', 'help'];
const grab = () => frame().evaluate(tabs => new Promise(r => {
  const out = {}; let i = 0;
  const next = () => {
    if (i >= tabs.length) return r(out);
    const t = tabs[i++]; StudentApp.setTab(t);
    setTimeout(() => {
      const p = document.querySelector('#studentView .student-pane');
      out[t] = { tab: StudentApp.tab, html: p ? p.innerHTML.replace(/ ?no-anim/g, '').replace(/class="podium *"/g, 'class="podium"').replace(/\s+/g, ' ') : null,   // 頒獎台第二次進來不重播動畫,那不是規則

                 bg: !!document.getElementById('sceneBg'), look: (document.getElementById('sceneBg') || {}).dataset ? document.getElementById('sceneBg').dataset.look : '',
                 ribbon: (document.querySelector('.scn-ribbon') || {}).textContent || '', back: !!document.querySelector('.scn-back'), table: document.body.classList.contains('scene-wartable') };
      next();
    }, 500);
  };
  next();
}), TABS);

/* 沒有場景時的那一頁:我的島關著時拍(島關著就沒有場景) */
await page.evaluate(() => { applyFeatureToggle('island', false); StudentPreview.push(); });
await page.waitForTimeout(1500);
const before = await grab();
const live = TABS.filter(t => before[t].tab === t);
ok('我的島關著時功能頁都沒有場景', live.every(t => !before[t].bg), live.filter(t => before[t].bg).join(','));

/* ---------- 3. 打開我的島 = 建築裡就有場景 ---------- */
const on = await page.evaluate(() => { applyFeatureToggle('island', true); StudentPreview.push(); return JSON.stringify(state.features.off); });
ok('打開我的島時只存 off.island = false', on === '{"island":false}', on);
await page.waitForTimeout(1500);
const after = await grab();

/* 3.48.0:技能果實、家具裝飾、獎品是整間店(3D 的貨架就是那一頁,js/student/13d-scene-shop.js) */
/* 3.49.0:排行榜是榮耀廣場(場景本身就是排行榜,js/student/13f-scene-rank.js) */
const LOOK = { quiz: 'native', blocks: 'native', homework: 'native', war: 'paint', achieve: 'native', shopRoom: 'shop', shopFruit: 'shop', shop: 'shop', rank: 'native', arcade: 'native', help: 'book' };
const NAME = { quiz: '測驗', blocks: '積木冒險', homework: '作業', war: '蜂巢戰紀', achieve: '成就', shopRoom: '家具裝飾', shopFruit: '技能果實', shop: '獎品', rank: '排行榜', arcade: '遊戲大廳', help: '說明' };
const webgl = await frame().evaluate(() => { try { return !!document.createElement('canvas').getContext('webgl'); } catch (e) { return false; } });
const seen = live.filter(t => after[t].tab === t);
ok(`看得到的頁面都測到(${seen.length} 頁:${seen.join('、')})`, seen.length >= 6, seen.join(','));
ok('每一頁都有場景背景', seen.every(t => after[t].bg), seen.filter(t => !after[t].bg).join(','));
ok('2.5D 與 3D 照使用者選的', seen.every(t => after[t].look === LOOK[t] || (!webgl && after[t].look === 'paint')),
   seen.map(t => `${t}:${after[t].look}`).join(' '));
ok('標題是原本的功能名稱', seen.every(t => after[t].ribbon === NAME[t]), seen.map(t => `${t}:${after[t].ribbon}`).join(' '));
ok('每一頁都有「回到島上」', seen.every(t => after[t].back));
/* 3.56.0:只有蜂巢戰紀把地圖攤在作戰桌上(css 而已),別頁不會沾到 */
ok('蜂巢戰紀是作戰桌,別頁不是', seen.every(t => after[t].table === (t === 'war')) && !before.war.table,
   seen.map(t => `${t}:${after[t].table}`).join(' '));
if (process.env.SCN_DIFF) for (const t of seen) if (after[t].html !== before[t].html) { const A = before[t].html, B = after[t].html; let i = 0; while (A[i] === B[i]) i++; console.log(t, '\n  前:', A.slice(i - 80, i + 160), '\n  後:', B.slice(i - 80, i + 160)); }
ok('**裡面那一頁和沒有場景時一模一樣**(規則與設定沒動)', seen.every(t => after[t].html === before[t].html),
   seen.filter(t => after[t].html !== before[t].html).join(','));

/* ---------- 5. 一直 render 背景不重建 ---------- */
const keep = await frame().evaluate(() => new Promise(r => {
  StudentApp.setTab('rank');
  setTimeout(() => {
    const a = document.getElementById('sceneBg'), c = a && a.querySelector('canvas, svg');
    for (let i = 0; i < 8; i++) StudentApp.render();
    const b = document.getElementById('sceneBg'), d = b && b.querySelector('canvas, svg');
    r({ same: !!a && a === b && c === d, heads: document.querySelectorAll('.scn-head').length });
  }, 500);
}));
ok('連續 render 8 次,背景是同一個(不重建)', keep.same);
ok('標題只有一個(不會越疊越多)', keep.heads === 1, String(keep.heads));

/* ---------- 6. 不該有背景的地方 ---------- */
const none = await frame().evaluate(() => new Promise(r => {
  const res = {};
  StudentApp.setTab('pet');
  setTimeout(() => {
    res.pet = !!document.getElementById('sceneBg');
    StudentApp.setTab('island');
    setTimeout(() => { res.island = !!document.getElementById('sceneBg'); r(res); }, 900);
  }, 700);
}));
ok('守護獸房間沒有場景背景', !none.pet);
ok('島上沒有場景背景', !none.island);

/* ---------- 7. 從島上進建築:轉場 → 原本那一頁 + 場景 ---------- */
await page.waitForTimeout(2500);
const enter = await frame().evaluate(() => new Promise(r => {
  StudentIsland._teleport('rank');
  const t0 = Date.now();
  const wait = () => {
    const sh = document.querySelector('.isl-sheet');
    if (!(sh && sh.classList.contains('is-show')) && Date.now() - t0 < 8000) return setTimeout(wait, 100);
    const name = sh && sh.querySelector('h3') ? sh.querySelector('h3').textContent : '';
    const btn = sh && sh.querySelector('[data-do="enter"]'); if (btn) btn.click();
    const iris = !!document.querySelector('.scn-iris');
    setTimeout(() => {
      const res = { name, iris, tab: StudentApp.tab, bg: !!document.getElementById('sceneBg') };
      const back = document.querySelector('.scn-back'); if (back) back.click();
      setTimeout(() => { res.backTab = StudentApp.tab; res.island = !!document.querySelector('.isl-app'); res.bgAfter = !!document.getElementById('sceneBg'); r(res); }, 900);
    }, 900);
  };
  setTimeout(wait, 600);
}));
ok('島上的名牌是原本的功能名稱(排行榜)', enter.name === '排行榜', enter.name);
ok('按「進去」有轉場', enter.iris);
ok('進去就是原本的排行榜那一頁,外面是場景', enter.tab === 'rank' && enter.bg, JSON.stringify(enter));
ok('「回到島上」回到島上,背景收掉', enter.backTab === 'island' && enter.island && !enter.bgAfter, JSON.stringify(enter));

/* ---------- 9. 場景裡可以點的東西(3.47.0):從那一頁長出來,只按「打開」,不替學生買 ---------- */
await page.evaluate(() => {
  state.shopItems = state.shopItems.concat(RoomShop.shopItems().slice(0, 4), SkillEngine.fruitItems().slice(0, 4),
    [{ id: 'zp1', name: '小餅乾', icon: '🍪', price: 15, starPrice: 0, stock: null, active: true }, { id: 'zp2', name: '換座位一天', icon: '🪑', price: 40, starPrice: 6, stock: 2, active: true }]);
  state.quizzes = [{ id: 'zq', name: '數學 · 分數', title: '數學 · 分數', status: 'open', questions: [{ text: '1/2+1/4=?', options: ['3/4', '2/6'], answer: 0, points: 1 }] }];
  StudentPreview.push();
});
await page.waitForTimeout(1500);
const spots = await frame().evaluate(() => new Promise(r => {
  const res = {};
  StudentApp.setTab('shopRoom');
  setTimeout(() => {
    const cards = document.querySelectorAll('#studentView .student-pane .prize-card').length;
    const sp = [...document.querySelectorAll('.scn-spot:not(.scn-more)')];
    res.room = { cards, spots: sp.length };
    const buys = (StudentApp.pendingBuys ? StudentApp.pendingBuys() : []).length;
    const orig = StudentApp.buy; let called = 0; StudentApp.buy = function () { called++; return orig.apply(this, arguments); };
    if (sp[0]) sp[0].click();
    setTimeout(() => {
      res.room.buyCalled = called; res.room.flash = !!document.querySelector('.prize-card.scn-flash');
      res.room.buys = (StudentApp.pendingBuys ? StudentApp.pendingBuys() : []).length - buys;
      StudentApp.buy = orig;
      StudentApp.setTab('quiz');
      setTimeout(() => {
        /* 3.53.0 學習塔:一份測驗一層樓;點樓層只跳出卡片,按卡上原本的「開始作答」才開始 */
        const fl = [...document.querySelectorAll('#sceneQuiz .sq-floor-btn')];
        const items = StudentApp.quizData().items;
        res.quiz = { floors: fl.length, want: items.length, open: fl.filter(b => b.classList.contains('is-open')).length, wantOpen: items.filter(x => x.state === 'open').length,
          hidden: getComputedStyle(document.querySelector('#studentView .student-main')).visibility === 'hidden' };
        const o = StudentApp.openQuiz; let called = 0; StudentApp.openQuiz = function () { called++; return o.apply(this, arguments); };
        if (fl[0]) fl[0].click();
        const btn = document.querySelector('#sceneQuiz .sq-card-body .student-quiz-card button');
        res.quiz.card = !!document.querySelector('#sceneQuiz .sq-card-body .student-quiz-card'); res.quiz.calledByFloor = called;
        StudentApp.openQuiz = o;
        if (btn) btn.click();
        setTimeout(() => { res.quiz.opened = !!StudentApp.activeQuiz; res.quiz.bg = !!document.getElementById('sceneBg'); if (StudentApp.closeQuiz) StudentApp.closeQuiz(); r(res); }, 500);
      }, 600);
    }, 500);
  }, 700);
}));
ok('家具裝飾:場景裡的家具一件對一張卡(最多 8 件)', spots.room.spots === Math.min(8, spots.room.cards) && spots.room.cards > 0, JSON.stringify(spots.room));
ok('**點場景裡的家具不會替學生兌換**,只帶到那張卡', spots.room.buyCalled === 0 && spots.room.buys === 0 && spots.room.flash, JSON.stringify(spots.room));
ok('測驗:學習塔一份測驗一層樓,可以作答的那幾層窗戶亮著(原本那一頁藏起來)', spots.quiz.floors === spots.quiz.want && spots.quiz.want > 0 && spots.quiz.open === spots.quiz.wantOpen && spots.quiz.hidden, JSON.stringify(spots.quiz));
ok('**點樓層只跳出原本那張測驗卡,不會替學生開始作答**', spots.quiz.card && spots.quiz.calledByFloor === 0, JSON.stringify(spots.quiz));
ok('按卡上的「開始作答」才開始(作答畫面沒有場景背景)', spots.quiz.opened && !spots.quiz.bg, JSON.stringify(spots.quiz));

/* ---------- 10. 整間店就是那一頁(3.48.0):技能果實、家具裝飾、獎品 ----------
   使用者 12/27:不要 3D 房間上面蓋一塊網頁。貨架上的每一樣 = 兌換頁上的每一張卡;
   點了跳卡片,卡片上的兌換鈕就是兌換頁那幾顆(StudentApp.buy);一直 render 不重蓋貨架 */
const shop = await frame().evaluate(() => new Promise(r => {
  const res = {};
  const go = (tab, k, next) => { StudentApp.setTab(tab); setTimeout(() => {
    const cards = (StudentApp.shopItems || []).filter(i => i.active && StudentApp.SHOP_KIND(i.id) === k).length;
    const tags = [...document.querySelectorAll('#sceneUi .shp-tag')];
    const main = document.querySelector('#studentView .student-main');
    res[tab] = { cards, tags: tags.length, shop: document.body.classList.contains('scene-shop'), hidden: !!main && getComputedStyle(main).visibility === 'hidden',
                 ids: tags.every(t => (StudentApp.shopItems || []).some(i => i.id === t.dataset.id)) };
    next(tags);
  }, 900); };
  go('shopFruit', 'fruit', tags => {
    const orig = StudentApp.buy; let got = null; StudentApp.buy = (id, cur) => { got = [id, cur]; };
    if (tags[0]) tags[0].click();
    setTimeout(() => {
      const btn = document.querySelector('#sceneUi .shp-card .shp-buy button:not([disabled])');
      res.card = { open: !!document.querySelector('#sceneUi .shp-card'), btn: !!btn, onclick: btn ? btn.getAttribute('onclick') || '' : '' };
      if (btn) btn.click();
      res.card.got = got; res.card.id = tags[0] && tags[0].dataset.id;
      StudentApp.buy = orig;
      StudentApp.render();   // 先讓剛剛按的那一下(假的 buy)和圖載入的結果都進來,之後才比
      const first = document.querySelector('#sceneUi .shp-tag'), cv = document.querySelector('#sceneBg canvas');
      for (let i = 0; i < 8; i++) StudentApp.render();
      res.keep = first === document.querySelector('#sceneUi .shp-tag') && cv === document.querySelector('#sceneBg canvas');
      go('shopRoom', 'room', () => go('shop', 'normal', () => {
        StudentApp.setTab('rank');
        setTimeout(() => {
          /* 榮耀廣場:頭上的名牌和原本那一頁的頒獎台是同一份名次(並列也一樣) */
          const m = document.querySelector('#studentView .student-main');
          const page = [...document.querySelectorAll('#studentView .podium-column')].map(c => ({ name: c.querySelector('.podium-name').textContent.trim(), rank: +c.querySelector('.podium-rank-num').textContent }));
          const dbg = SceneShell.stage && SceneShell.stage.debug ? SceneShell.stage.debug() : [];
          const plaques = [...document.querySelectorAll('#sceneRank .sr-plaque b')].map(b => b.textContent.trim());
          const tie = {}; dbg.forEach(d => { (tie[d.rank] = tie[d.rank] || []).push(d.top); });
          res.rank = { hidden: getComputedStyle(m).visibility === 'hidden', ui: !!document.getElementById('sceneUi'), native: !!document.getElementById('sceneRank'),
            same: page.length === dbg.length && page.every(p => dbg.some(d => d.name === p.name && d.rank === p.rank)) && plaques.length === dbg.length,
            tieOk: Object.values(tie).every(l => l.every(t => t === l[0])), higher: dbg.every(a => dbg.every(b => a.rank >= b.rank || a.top > b.top)),
            stele: !!document.querySelector('#sceneRank .sr-all') };
          /* 按旗子 = 原本的 setRankTab;一直 render 不重蓋頒獎台 */
          const tabs = [...document.querySelectorAll('#sceneRank .sr-tab')].map(t => t.dataset.tab);
          const orig = StudentApp.setRankTab; let got = null; StudentApp.setRankTab = t => { got = t; };
          const other = tabs.find(t => t !== StudentApp.rankTab); const tb = other && document.querySelector(`#sceneRank .sr-tab[data-tab="${other}"]`); if (tb) tb.click();
          StudentApp.setRankTab = orig;
          res.rank.tabs = { list: tabs, got, want: other || null };
          const p0 = document.querySelector('#sceneRank .sr-plaque'), cv = document.querySelector('#sceneBg canvas');
          for (let i = 0; i < 6; i++) StudentApp.render();
          res.rank.keep = p0 === document.querySelector('#sceneRank .sr-plaque') && cv === document.querySelector('#sceneBg canvas');
          if (p0) p0.click();
          res.rank.card = !!document.querySelector('#sceneRank .sr-card');
          /* 遊戲大廳(3.50.0):一個遊戲一道門,門的狀態和原本那一頁同一份;點門只打開卡片,不會開啟或花積分 */
          StudentApp.setTab('arcade');
          setTimeout(() => {
            const games = ArcHub.games(), on = StudentApp.arcadeOn();
            const gates = [...document.querySelectorAll('#sceneArcade .sa-gate')];
            const want = games.map(g => on ? ArcHub.state(g).state : 'maint');
            const oBuy = ArcHub.buy, oOpen = ArcHub.open; let called = 0; ArcHub.buy = () => { called++; }; ArcHub.open = () => { called++; };
            if (gates[0]) gates[0].click();
            const card = document.querySelector('#sceneArcade .sa-card');
            const soon = gates[gates.length - 1]; let soonCard = false;
            if (card) document.querySelector('#sceneArcade [data-x]').click();
            if (soon) { soon.click(); soonCard = !!document.querySelector('#sceneArcade .sa-card'); }
            ArcHub.buy = oBuy; ArcHub.open = oOpen;
            res.arcade = { native: !!document.getElementById('sceneArcade'), hidden: getComputedStyle(document.querySelector('#studentView .student-main')).visibility === 'hidden',
              count: gates.length === games.length + 1, states: gates.slice(0, -1).map(g => [...g.classList].find(c => /^is-(own|locked|maint)$/.test(c))).join(',') === want.map(x => 'is-' + x).join(','),
              names: gates.slice(0, -1).every((g, i) => g.querySelector('.sa-plaque b').textContent.includes(games[i].name)),
              card: on ? !!(card && card.querySelector('.arc-game')) : !!card, called, soonCard, want: want.join(',') };
            /* 成就(3.51.0):展示館裡一個框一個徽章,和原本那一頁同一份資料;點框跳出原本那張成就卡 */
            StudentApp.setTab('achieve');
            setTimeout(() => {
              const d = StudentApp.achData(), items = d.sections.flatMap(x => x.items);
              const els = [...document.querySelectorAll('#sceneAchieve .sh-badge')];
              const page = document.createElement('div'); page.innerHTML = StudentApp.renderAchieveTab();
              const pageCards = page.querySelectorAll('.ach-card').length, pageGot = page.querySelectorAll('.ach-card.is-got').length;
              const b0 = document.querySelector('#sceneAchieve .sh-badge'), cv = document.querySelector('#sceneBg canvas');
              for (let i = 0; i < 6; i++) StudentApp.render();
              const keep = b0 === document.querySelector('#sceneAchieve .sh-badge') && cv === document.querySelector('#sceneBg canvas');
              if (b0) b0.click();
              const card = document.querySelector('#sceneAchieve .sh-card .ach-card');
              const x = document.querySelector('#sceneAchieve [data-x]'); if (x) x.click();
              const o = StudentApp.setAchCat; let cat = null; StudentApp.setAchCat = c => { cat = c; };
              const fl = document.querySelector('#sceneAchieve .sh-tab[data-cat="arcade"]'); if (fl) fl.click();
              StudentApp.setAchCat = o;
              /* 作業(3.54.0):佈告欄上一份作業一張任務單;點任務單只跳出原本那張作業卡,不會替學生選檔案 */
            StudentApp.homework = [{ id: 'zh1', name: '我的家鄉', description: '畫四頁', driveFolderId: 'x', dueDate: '2099-01-08', submissionPoints: 3 }, { id: 'zh2', name: '觀察紀錄', driveFolderId: 'y', dueDate: '2000-01-01' }];
            StudentApp.myHwSubs = {};
            res.hwPending = true;
            res.ach = { native: !!document.getElementById('sceneAchieve'), hidden: getComputedStyle(document.querySelector('#studentView .student-main')).visibility === 'hidden',
                count: els.length === items.length && els.length === pageCards, got: els.filter(e => e.classList.contains('is-got')).length === pageGot, n: els.length, pageCards, pageGot,
                inFrame: els.every(e => e.querySelector('.sh-art .ach-badge.tf')), card: !!card, keep, flag: !fl || cat === 'arcade', hasFlag: !!fl, easel: !!document.querySelector('#sceneAchieve .sh-easel:not([hidden])') };
              StudentApp.setTab('homework');
              setTimeout(() => {
                const sh = [...document.querySelectorAll('#sceneHomework .sh2-sheet')], items = StudentApp.homeworkData().items;
                const o = StudentApp.pickHomeworkFile; let called = 0; StudentApp.pickHomeworkFile = function () { called++; };
                if (sh[0]) sh[0].click();
                const card = document.querySelector('#sceneHomework .sh2-card-body .hw-stu-card'), pick = card && card.querySelector('input[type=file]');
                StudentApp.pickHomeworkFile = o;
                res.hw = { native: !!document.getElementById('sceneHomework'), hidden: getComputedStyle(document.querySelector('#studentView .student-main')).visibility === 'hidden',
                  count: sh.length === items.length && items.length === 2, over: sh[1] && sh[1].classList.contains('is-over'), card: !!card, pick: !!pick, called };
                /* 積木冒險(3.55.0):冒險地圖一關一塊石台;點石台只跳出卡片,按卡上的「開始挑戰」才進題目 */
                StudentApp.blockTasks = [{ id: 'zb1', name: '亮出笑臉', spec: '亮笑臉', points: 3, status: 'open' }, { id: 'zb2', name: '換圖', points: 3, status: 'open' }, { id: 'zb3', name: '骰子', points: 3, status: 'open' }];
                StudentApp.myBlockWork = { zb1: { stars: 2 } };
                StudentApp.setTab('blocks');
                setTimeout(() => {
                  const nodes = [...document.querySelectorAll('#sceneBlocks .sb-node')], d = StudentApp.blocksData();
                  const o = StudentApp.bkOpen; let called = 0; StudentApp.bkOpen = function () { called++; };
                  const cur = nodes.findIndex(n => n.classList.contains('is-here'));
                  if (nodes[cur]) nodes[cur].click();
                  const go = document.querySelector('#sceneBlocks .sb-go'); const byNode = called;
                  if (go) go.click();
                  const lock = nodes.find(n => n.classList.contains('is-locked')); let lockGo = null;
                  document.querySelector('#sceneBlocks [data-x]') && document.querySelector('#sceneBlocks [data-x]').click();
                  if (lock) { lock.click(); lockGo = !!document.querySelector('#sceneBlocks .sb-go'); }
                  StudentApp.bkOpen = o;
                  res.bk = { native: !!document.getElementById('sceneBlocks'), count: nodes.length === d.items.length && nodes.length === 3,
                    locks: nodes.filter(n => n.classList.contains('is-locked')).length === d.items.filter(x => x.locked).length,
                    here: cur === d.items.findIndex(x => x.cur), byNode, go: called - byNode, lockGo };
                  r(res);
                }, 1500);
              }, 1500);
            }, 1800);
          }, 1800);
          }, 1500);
      }));
    }, 400);
  });
}));
const shopOk = t => shop[t] && shop[t].shop && shop[t].hidden && shop[t].ids && shop[t].tags === shop[t].cards;
ok('技能果實、家具裝飾、獎品:整間店就是那一頁,貨架上的東西和兌換頁一樣多', ['shopFruit', 'shopRoom', 'shop'].every(shopOk), JSON.stringify(shop));
ok('點貨架上的東西跳出卡片,卡片上的兌換鈕就是原本的 StudentApp.buy', shop.card.open && shop.card.btn && /StudentApp\.buy\(/.test(shop.card.onclick) && shop.card.got && shop.card.got[0] === shop.card.id, JSON.stringify(shop.card));
ok('一直 render 不重蓋貨架', shop.keep);
ok('排行榜:場景本身就是排行榜(原本那一頁藏起來),離開店之後店的那一層收掉', shop.rank.native && shop.rank.hidden && !shop.rank.ui, JSON.stringify(shop.rank));
ok('頒獎台上站的就是原本頒獎台的前三名,名牌一人一個', shop.rank.same, JSON.stringify(shop.rank));
ok('同分的台一樣高,名次前面的台比較高', shop.rank.tieOk && shop.rank.higher, JSON.stringify(shop.rank));
ok('其他名次在石碑上,點得開', shop.rank.stele);
ok('按旗子就是原本的切換榜(StudentApp.setRankTab)', !shop.rank.tabs.want || shop.rank.tabs.got === shop.rank.tabs.want, JSON.stringify(shop.rank.tabs));
ok('一直 render 不重蓋頒獎台', shop.rank.keep);
ok('點名牌跳出那個人的卡片', shop.rank.card);
ok('遊戲大廳:場景本身就是遊戲大廳,一個遊戲一道門,再加一道「更多遊戲準備中」', shop.arcade.native && shop.arcade.hidden && shop.arcade.count && shop.arcade.names, JSON.stringify(shop.arcade));
ok('門的狀態(開啟、還沒開啟、維護中)和原本那一頁一樣', shop.arcade.states, JSON.stringify(shop.arcade));
ok('**點門只跳出卡片,不會替學生開啟或進入遊戲**', shop.arcade.card && shop.arcade.called === 0, JSON.stringify(shop.arcade));
ok('「更多遊戲準備中」點不進去', !shop.arcade.soonCard);
ok('成就:場景本身就是成就頁(原本那一頁藏起來),每一個徽章都在自己的框裡', shop.ach.native && shop.ach.hidden && shop.ach.inFrame, JSON.stringify(shop.ach));
ok('框的數量、拿到了沒,和原本那一頁一樣(全部列出來,不是只有前幾個)', shop.ach.count && shop.ach.got, JSON.stringify(shop.ach));
ok('點框跳出原本那張成就卡', shop.ach.card);
ok('按旗子就是原本的切換分類(StudentApp.setAchCat)', shop.ach.flag, JSON.stringify(shop.ach));
ok('布置徽章牆的畫架在入口', shop.ach.easel);
ok('一直 render 不重蓋展示館', shop.ach.keep);
ok('作業:佈告欄上一份作業一張任務單(原本那一頁藏起來),過期的蓋紅章', shop.hw.native && shop.hw.hidden && shop.hw.count && shop.hw.over, JSON.stringify(shop.hw));
ok('**點任務單只跳出原本那張作業卡(選檔案的按鈕在卡上),不會替學生選檔案**', shop.hw.card && shop.hw.pick && shop.hw.called === 0, JSON.stringify(shop.hw));
ok('積木冒險:冒險地圖一關一塊石台,鎖住的、守護獸站的那一關和原本那一頁一樣', shop.bk.native && shop.bk.count && shop.bk.locks && shop.bk.here, JSON.stringify(shop.bk));
ok('**點石台只跳出卡片,不會替學生進題目**;按卡上的「開始挑戰」才進;鎖住的沒有開始鈕', shop.bk.byNode === 0 && shop.bk.go === 1 && shop.bk.lockGo === false, JSON.stringify(shop.bk));

/* 蜂巢戰紀(3.56.0):地圖攤在作戰桌上(css 而已)。上面那一輪測不到它(沒開局時這一頁不在),這裡開一局再看 */
const war = await frame().evaluate(() => new Promise(r => {
  const me = StudentApp.classInfo.studentId;
  TerritoryGame.config = Territory.createConfig([[me, 'zw1'], ['zw2', 'zw3']], { shape: 'hex', radius: 3, seed: 7, threshold: 3, battleSeconds: 90, answerSeconds: 30,
    wrongPenalty: 0, penaltyFloor: 0, maxSwaps: 0, cooldownWrong: 0, cooldownSeconds: 0, stageMode: 'all', stageSeconds: 300 });
  TerritoryGame.events = []; TerritoryGame.rebuild();
  StudentApp.setTab('war');
  setTimeout(() => {
    const b = document.body.classList, wrap = document.querySelector('#studentView .student-pane .hex-map-wrap');
    r({ tab: StudentApp.tab, table: b.contains('scene-wartable'), paint: b.contains('scene-paint'), map: !!(wrap && wrap.querySelector('.hex-map')),
        visible: !!wrap && getComputedStyle(document.querySelector('#studentView .student-main')).visibility !== 'hidden',
        ribbon: (document.querySelector('.scn-ribbon') || {}).textContent || '' });
  }, 900);
}));
ok('蜂巢戰紀:原本的戰場地圖攤在作戰桌上,標題是原本的名稱', war.tab === 'war' && war.table && war.paint && war.map && war.visible && war.ribbon === '蜂巢戰紀', JSON.stringify(war));

/* ---------- 8. 關掉 ---------- */
const shut = await page.evaluate(() => {
  navGoItem('settings', 'settings', 'setFeature');
  applyFeatureToggle('island', false);
  return JSON.stringify(state.features.off);
});
ok('關掉之後回到預設', shut === '{}', shut);

await close();
process.exit(report('島上的建築內部', lines, errors.filter(e => !/Failed to load resource: .*404/.test(e))) ? 0 : 1);
