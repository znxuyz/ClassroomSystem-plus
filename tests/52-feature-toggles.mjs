/* ============================================
   功能開關(設定 → 功能開關)
   ────────────────────────────────────────────
   老師可以一個一個把功能關掉。這一套盯的是那條規矩:

   **關掉 ≠ 消失。** 學生端選單上那一格仍然在,點進去是
   「XX 正在維護中」的圖。孩子看到功能整個不見,會以為自己被擋掉了。

   1. 設定頁每一個有技能果實的功能都有自己的果實開關,遊戲大廳底下
      每一個遊戲各一個開關。
   2. 關掉之後會存進班級資料(主文件與公開名冊都帶著)。
   3. 學生端:蜂巢戰紀、積木冒險、商店、家具、遊戲大廳關掉時,
      選單上照樣看得到,點進去是維護中的畫面。
   4. 單一遊戲關掉:遊戲大廳裡那張卡寫維護中,點了不會進去。
   5. 技能果實某個領域關掉:果實卡寫維護中,老師發的授權表也不帶它
      (伺服器那端一起擋,不是只有畫面藏起來)。
   6. 預設全部開著 —— 舊班級不會因為更新就少了東西。
============================================ */
import { loadPlaywright, openApp, prepare, report } from './lib.mjs';

const chromium = await loadPlaywright();
const { page, errors, close } = await openApp(chromium, { width: 1440, height: 1000 });
await prepare(page);

const lines = [];
const ok = (n, c, e) => lines.push((c ? '✓ ' : '✗ ') + n + (e ? ' — ' + e : ''));

await page.evaluate(() => {
  window.__apply(window.__fixture({ students: 6, historyPer: 2, questions: 2 }));
  state.shopItems = [{ id: 'i1', name: '免寫一次作業', icon: '📝', price: 30, stock: 3, active: true }]
    .concat(SkillEngine.fruitItems());
  state.skills = { ...SkillEngine.cfg(state.skills), enabled: true };
  state.blockTasks = [{ id: 't1', name: '開機打招呼', spec: '開機顯示愛心', points: 3, status: 'open',
    solution: [{ t: 'on_start', body: [{ t: 'show_icon', icon: '愛心' }] }] }];
  // s0 買過蜂巢戰紀的猛擊,而且守護獸夠強
  state.students[0].inventory = [SkillEngine.fruitId('war_power')];
  state.students[0].totalPoints = 400;
  showApp();
});

/* ---------- 1. 預設全部開著 ---------- */
const def = await page.evaluate(() => ({
  features: JSON.stringify(state.features),
  blob: Object.keys(serializeState()).includes('features'),
  roster: 'features' in Roster.build(null)
}));
ok('預設沒有任何功能是維護中', def.features === '{"off":{}}', def.features);
ok('功能開關存進主文件、也帶進公開名冊', def.blob && def.roster);

/* ---------- 2. 設定頁 ---------- */
const board = await page.evaluate(() => {
  navGoItem('settings', 'settings', 'setFeature');
  const rows = [...document.querySelectorAll('#featureBoard .ft-row')];
  const name = r => r.querySelector('.ft-name').textContent.trim();
  return {
    names: rows.map(name),
    subs: rows.filter(r => r.classList.contains('is-sub')).map(name),
    states: rows.map(r => r.querySelector('.ft-state').textContent.trim())
  };
});
const want = ['蜂巢戰紀', '蜂巢戰紀的技能果實', '測驗的技能果實', '積木冒險', '積木冒險的技能果實',
              '商店', '商店的技能果實', '家具', '守護獸的技能果實', '遊戲大廳'];
ok('每一個有技能果實的功能,果實都另外一個開關',
   want.every(n => board.names.includes(n)), board.names.join('、'));
ok('遊戲大廳底下每一個遊戲各一個開關',
   board.names.includes('守護神獸 · 秘儀地城') && board.subs.includes('守護神獸 · 秘儀地城'));
ok('狀態用字寫出來(不是只靠顏色)',
   board.states.every(s => s === '開放中' || s === '維護中'), board.states.join(' '));

const after = await page.evaluate(() => {
  applyFeatureToggle('war', false);
  applyFeatureToggle('blocks', false);
  applyFeatureToggle('room', false);
  applyFeatureFruit('war', false);
  const warRow = document.getElementById('ft-war').closest('.ft-row');
  return {
    off: JSON.stringify(state.features.off),
    fruitOff: JSON.stringify(state.skills.off),
    rowState: warRow.querySelector('.ft-state').textContent.trim(),
    blob: JSON.stringify(serializeState().features),
    grant: JSON.stringify(SkillEngine.grantsFor(state.students, state.skills, Date.now()).g)
  };
});
ok('關掉之後寫進 state.features.off', after.off === '{"war":true,"blocks":true,"room":true}', after.off);
ok('那一列馬上變成「維護中」', after.rowState === '維護中');
ok('果實開關寫進技能設定(跟著技能設定一起送到學生端)', after.fruitOff === '{"war":true}', after.fruitOff);
ok('**關掉的領域不發授權** —— 伺服器那端也用不了,不是只有畫面藏起來',
   !after.grant.includes('war_power'), after.grant);

/* ---------- 3. 學生端 ---------- */
await page.evaluate(() => {
  StudentPreview.studentId = state.students[0].id;
  navGoItem('preview', 'preview', '');
});
await page.waitForTimeout(2600);
const frame = () => page.frames().find(f => f !== page.mainFrame());
await page.evaluate(() => StudentPreview.setDevice('desktop'));
await page.waitForTimeout(1200);

const open = async tab => {
  await frame().evaluate(t => { StudentApp.dockOpen = StudentApp.groupOf(t); StudentApp.setTab(t); }, tab);
  await page.waitForTimeout(250);
  return frame().evaluate(() => ({
    dock: [...document.querySelectorAll('.dock-btn')].map(b => b.textContent.replace(/\s+/g, ' ').trim()),
    maintDock: [...document.querySelectorAll('.dock-btn.is-maint')].map(b => b.textContent.replace(/\s+/g, ' ').trim()),
    maint: (document.querySelector('.student-empty.is-maint .student-empty-title') || {}).textContent || '',
    art: !!document.querySelector('.student-empty.is-maint svg.maint-art')
  }));
};

const war = await open('war');
ok('蜂巢戰紀關掉時,選單上仍然看得到', war.dock.some(t => t.includes('蜂巢戰紀')), war.dock.join(' / '));
ok('點進去是「蜂巢戰紀正在維護中」,有一張圖', war.maint === '蜂巢戰紀正在維護中' && war.art, war.maint);
ok('選單上那一格標成維護中(圖示淡掉)', war.maintDock.some(t => t.includes('蜂巢戰紀')));

const bk = await open('blocks');
ok('積木冒險關掉 → 積木冒險正在維護中', bk.maint === '積木冒險正在維護中', bk.maint);

const arc = await open('arcade');
ok('遊戲大廳沒開 → 選單上仍有這一格', arc.dock.some(t => t.includes('遊戲大廳')), arc.dock.join(' / '));
ok('點進去是「遊戲大廳正在維護中」', arc.maint === '遊戲大廳正在維護中', arc.maint);

const q = await open('quiz');
ok('沒關的功能照常(測驗沒有出現維護中)', q.maint === '', q.maint);

/* 技能果實:蜂巢戰紀的果實是維護中,其他領域照常 */
await page.evaluate(() => { applyFeatureToggle('war', true); StudentPreview.push(); });
await page.waitForTimeout(800);
const fruit = await frame().evaluate(() => {
  StudentApp.setTab('shopFruit');
  const cards = [...document.querySelectorAll('.prize-card.is-fruit')];
  const btn = c => (c.querySelector('button') || {}).textContent || '';
  const by = id => cards.find(c => c.querySelector(`img[alt]`) && c.textContent.includes(SkillEngine.byId(id).name));
  return {
    warShield: btn(by('war_shield')).trim(),
    quizCut: btn(by('quiz_cut')).trim(),
    owns: StudentApp.owns('war_power'),
    skills: StudentApp.mySkills().map(s => s.id).join(',')
  };
});
ok('果實維護中的領域:按鈕寫「維護中」', fruit.warShield === '維護中', fruit.warShield);
ok('別的領域的果實照常可以換', fruit.quizCut !== '維護中', fruit.quizCut);
ok('買過的技能暫時用不了(重新打開就回來)', fruit.owns === false && !fruit.skills.includes('war_power'),
   fruit.skills);

/* ---------- 4. 單一遊戲維護中 ---------- */
await page.evaluate(() => {
  applyFeatureArcade(true);
  applyFeatureGame('dungeon', false);
  StudentPreview.push();
});
await page.waitForTimeout(800);
const game = await frame().evaluate(() => {
  StudentApp.setTab('arcade');
  return new Promise(r => setTimeout(() => {
    const card = document.querySelector('.arc-game.is-maint');
    ArcHub.open('dungeon');
    r({
      card: !!card,
      label: card ? card.querySelector('.arc-game-maint').textContent : '',
      entered: StudentApp.arcadeGame,
      full: StudentApp.arcadeFullPage()
    });
  }, 600));
});
ok('遊戲大廳開著、秘儀地城關掉 → 那張卡寫維護中', game.card && game.label === '維護中');
ok('點了不會進去', !game.entered && !game.full, String(game.entered));

/* 一個遊戲裡面的每一款(拼圖指揮隊) */
const parts = await page.evaluate(() => {
  const box = id => document.getElementById('ftGame-puzzle' + id), r = {};
  r.before = box('-push').disabled;
  applyFeatureGame('puzzle', true);
  r.old = box('-push').checked && box('-duel').checked && box('-pen').checked; r.fresh = box('-tile').checked;
  box('-tile').click(); r.on = state.arcade.off['puzzle.tile'] === false && box('-tile').checked;
  box('-push').click(); r.shut = state.arcade.off['puzzle.push'] === true && !box('-push').checked;
  applyFeatureGame('puzzle.push', true); delete state.arcade.off['puzzle.tile']; delete state.arcade.off.puzzle;
  return r;
});
ok('拼圖指揮隊每一款各一個開關:原本三款照舊開著,後來加的要手動開', parts.before && parts.old && !parts.fresh && parts.on && parts.shut, JSON.stringify(parts));

const back = await page.evaluate(() => {
  applyFeatureGame('dungeon', true);
  applyFeatureFruit('war', true);
  applyFeatureToggle('blocks', true);
  applyFeatureToggle('room', true);
  return JSON.stringify({ f: state.features.off, a: state.arcade.off, s: state.skills.off });
});
ok('全部打開之後回到原狀', back === '{"f":{},"a":{},"s":{}}', back);

await close();
process.exit(report('功能開關', lines, errors) ? 0 : 1);
