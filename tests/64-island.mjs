/* ============================================
   我的島(3.43.0;js/student/12-island.js)
   ────────────────────────────────────────────
   學生從守護獸房間開門出去,是自己的一座 3D 島,島上的設施就是原本的功能。
   這一套盯住的:

   1. **新功能預設關著**(CLAUDE.md):設定 → 功能開關有「我的島」,沒設定 = 維護中;
      舊班級的 state.features 不會因為更新就多一筆。
   2. 關著時學生選單上仍然看得到「我的島」,點進去是維護中;房間裡沒有門的熱區。
   3. 打開之後:房間的門有熱區;我的島是全螢幕的 3D 島,島的樣子跟著守護獸的系列;
      13 個設施都有名牌;左上角是選單鈕(遊戲畫面規範第 2 節)。
   4. 傳送到設施、按「進去」就是原本那一頁;從選單回到島上,說明卡不會馬上又跳出來。
   5. 關掉之後回到預設,不留 off.island。
============================================ */
import { loadPlaywright, openApp, prepare, report } from './lib.mjs';

const chromium = await loadPlaywright();
const { page, errors, close } = await openApp(chromium, { width: 1440, height: 1000, http: true });
await prepare(page);

const lines = [];
const ok = (n, c, e) => lines.push((c ? '✓ ' : '✗ ') + n + (e ? ' — ' + e : ''));

await page.evaluate(() => {
  localStorage.setItem('island-gfx', 'low');   // 這裡只看功能;美術與三檔畫質在 65-island-shots
  window.__apply(window.__fixture({ students: 6, historyPer: 2, questions: 2 }));
  const s = state.students[0];
  s.pet = 'qilin';            // 中國神話 → 祥雲仙島
  s.totalPoints = 120;
  showApp();
});

/* ---------- 1. 老師端:預設關著 ---------- */
const board = await page.evaluate(() => {
  navGoItem('settings', 'settings', 'setFeature');
  const box = document.getElementById('ft-island');
  return { has: !!box, checked: box && box.checked, state: box ? box.closest('.ft-row').querySelector('.ft-state').textContent.trim() : '',
           features: JSON.stringify(state.features) };
});
ok('功能開關有「我的島」', board.has);
ok('**新功能預設關著**:沒設定就是維護中', board.has && !board.checked && board.state === '維護中', board.state);
ok('預設不多寫一筆設定(舊班級的資料不變)', board.features === '{"off":{}}', board.features);

/* ---------- 2. 學生端:關著 ---------- */
await page.evaluate(() => {
  StudentPreview.studentId = state.students[0].id;
  navGoItem('preview', 'preview', '');
});
await page.waitForTimeout(2600);
const frame = () => page.frames().find(f => f !== page.mainFrame());
await page.evaluate(() => StudentPreview.setDevice('desktop'));
await page.waitForTimeout(1200);

const off = await frame().evaluate(() => new Promise(r => {
  StudentApp.setTab('pet');
  setTimeout(() => {
    const door = !!document.getElementById('roomDoor');
    const dock = [...document.querySelectorAll('.dock-btn')].map(b => b.textContent.replace(/\s+/g, ' ').trim());
    const maint = [...document.querySelectorAll('.dock-btn.is-maint')].map(b => b.textContent.replace(/\s+/g, ' ').trim());
    StudentApp.setTab('island');
    setTimeout(() => r({ door, dock, maint,
      page: (document.querySelector('.student-empty.is-maint .student-empty-title') || {}).textContent || '',
      island: !!document.querySelector('.isl-app') }), 300);
  }, 600);
}));
ok('關著時房間裡沒有門的熱區', !off.door);
ok('關著時選單上仍然看得到「我的島」,標成維護中', off.dock.some(t => t.includes('我的島')) && off.maint.some(t => t.includes('我的島')), off.dock.join(' / '));
ok('點進去是「我的島正在維護中」,不是 3D 島', off.page === '我的島正在維護中' && !off.island, off.page);

/* ---------- 3. 打開 ---------- */
const on = await page.evaluate(() => {
  applyFeatureToggle('island', true);
  StudentPreview.push();
  return { off: JSON.stringify(state.features.off), admin: FeatureAdmin.off('island') };
});
ok('打開時存成 off.island = false(預設關著的功能要明寫打開)', on.off === '{"island":false}' && on.admin === false, on.off);
await page.waitForTimeout(1500);

const room = await frame().evaluate(() => new Promise(r => {
  StudentApp.setTab('pet');
  setTimeout(() => {
    const d = document.getElementById('roomDoor');
    r({ door: !!d, tag: d ? d.textContent.trim() : '', rect: PetRoom.doorRect ? !!PetRoom.doorRect() : false });
  }, 900);
}));
ok('打開之後房間的門有熱區「開門去我的島」', room.door && room.tag === '開門去我的島', room.tag);

const isl = await frame().evaluate(() => new Promise(r => {
  StudentApp.goIsland(true);
  setTimeout(() => {
    const app = document.querySelector('.isl-app');
    const c = app && app.querySelector('canvas');
    r({
      app: !!app, tab: StudentApp.tab, canvas: !!c,
      full: app ? Math.round(app.getBoundingClientRect().width) === window.innerWidth : false,
      tags: app ? app.querySelectorAll('.isl-tag').length : 0,
      rail: !!(app && app.querySelector('.gs-rail-btn')),
      railHidden: (() => { const s = app && app.querySelector('.side-rail'); return !s || getComputedStyle(s).display === 'none'; })(),
      dbg: StudentIsland.debug()
    });
  }, 900);
}));
ok('開門 → 全螢幕的 3D 島', isl.app && isl.tab === 'island' && isl.canvas && isl.full, JSON.stringify(isl.dbg));
ok('島的樣子跟著守護獸的系列(麒麟 → 中國神話)', isl.dbg && isl.dbg.series === 'china', isl.dbg && isl.dbg.series);
ok('13 個設施都有名牌', isl.tags === 13, String(isl.tags));
ok('左上角一顆選單鈕,網站的選單平常收起來', isl.rail && isl.railHidden);

/* 等開門動畫走完 */
await page.waitForTimeout(3600);
const go = await frame().evaluate(() => new Promise(r => {
  StudentIsland._teleport('rank');
  /* CI 的軟體繪圖很慢,計時器會拖到;最多等 6 秒說明卡出來 */
  const t0 = Date.now();
  const wait = () => {
    const s0 = document.querySelector('.isl-sheet');
    if (!(s0 && s0.classList.contains('is-show')) && Date.now() - t0 < 6000) return setTimeout(wait, 100);
    const sh = s0;
    const name = sh ? sh.querySelector('h3') && sh.querySelector('h3').textContent : '';
    const shown = sh && sh.classList.contains('is-show');
    const btn = sh && sh.querySelector('[data-do="enter"]');
    if (btn) btn.click();
    setTimeout(() => r({ name, shown, tab: StudentApp.tab, gone: !document.querySelector('.isl-app') }), 400);
  };
  setTimeout(wait, 600);
}));
ok('傳送石傳到排行榜,門口跳出說明卡(名牌用原本的功能名稱)', go.shown && go.name === '排行榜', go.name);
ok('按「進去」就是原本的排行榜那一頁', go.tab === 'rank' && go.gone, go.tab);

const back = await frame().evaluate(() => new Promise(r => {
  const b = [...document.querySelectorAll('.dock-btn')].find(x => x.textContent.includes('我的島'));
  if (b) b.click();
  setTimeout(() => {
    const sh = document.querySelector('.isl-sheet');
    r({ btn: !!b, app: !!document.querySelector('.isl-app'), sheet: !!(sh && sh.classList.contains('is-show')), dbg: StudentIsland.debug() });
  }, 900);
}));
ok('選單上的「我的島」回到島上', back.btn && back.app, JSON.stringify(back.dbg));
ok('回來時站在剛才的門口,說明卡不會馬上又跳出來', !back.sheet && back.dbg.inRoom === false);

/* 學習塔有兩樣:測驗、積木冒險 */
const tower = await frame().evaluate(() => new Promise(r => {
  StudentIsland._teleport('tower');
  const t0 = Date.now();
  const wait = () => {
    const sh = document.querySelector('.isl-sheet');
    const ok2 = sh && sh.classList.contains('is-show') && sh.querySelector('h3') && /測驗、積木冒險/.test(sh.querySelector('h3').textContent);
    if (!ok2 && Date.now() - t0 < 15000) return setTimeout(wait, 100);
    r(sh ? [...sh.querySelectorAll('[data-do="enter"]')].map(b => b.textContent.replace(/\d+/g, '').trim()) : []);
  };
  setTimeout(wait, 600);
}));
ok('學習塔:測驗與積木冒險各一顆', tower.join('|') === '測驗|積木冒險', tower.join('|'));

/* ---------- 5. 關掉回到預設 ---------- */
const shut = await page.evaluate(() => {
  navGoItem('settings', 'settings', 'setFeature');
  applyFeatureToggle('island', false);
  return JSON.stringify(state.features.off);
});
ok('關掉之後回到預設,不留 off.island', shut === '{}', shut);

await close();
/* 付費的圖不在公開的 repo(CLAUDE.md):雲端跑的時候守護獸插畫是 404,島上退回程式畫的小獸,那不是錯 */
process.exit(report('我的島', lines, errors.filter(e => !/Failed to load resource: .*404/.test(e))) ? 0 : 1);
