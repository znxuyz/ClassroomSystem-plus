/* ============================================
   學園徽章與房間的徽章牆
   ────────────────────────────────────────────
   盯住的是這個功能最容易壞掉的地方:

     1. **累計型的徽章不能因為紀錄被封存就倒退** —— 主文件每人只留
        最近 50 筆,數字要在看到的當下累加,而且同一筆不能算兩次。
     2. 拿到的徽章要跟著 mine 送到學生那邊,但內部的計數器不送。
     3. 成就頁每個班都看得到(不再跟著遊戲大廳的開關);
        沒開遊戲大廳的班不出現「遊戲大廳」那一類。
     4. 徽章牆只能掛**拿到的**、最多 6 個;存檔不能把房間的擺設洗掉。
     5. 隱藏徽章沒拿到之前不能洩漏名字。
============================================ */
import { loadPlaywright, openApp, prepare, report } from './lib.mjs';

const chromium = await loadPlaywright();
const { page, errors, close } = await openApp(chromium, { width: 1280, height: 860, http: true });
await prepare(page);

const lines = [];
const ok = (n, c, e) => lines.push((c ? '✓ ' : '✗ ') + n + (e ? ' — ' + e : ''));

/* ---------- 1. 登錄檔本身 ---------- */
const reg = await page.evaluate(() => {
  const ids = SCHOOL_BADGES.map(b => b.id);
  const groups = new Set(BADGE_GROUPS.map(g => g.id));
  return {
    n: ids.length,
    unique: new Set(ids).size === ids.length,
    valid: SCHOOL_BADGES.every(b => groups.has(b.g) && [1, 2, 3, 4, 5].includes(b.tier)
      && b.icon && b.name && b.text && b.key && b.need > 0 && (b.by === 't' || b.by === 's')),
    noReward: SCHOOL_BADGES.every(b => !('dust' in b) && !('points' in b))
  };
});
ok('學園徽章登錄檔:id 不重複、每一筆欄位齊全', reg.unique && reg.valid, `${reg.n} 個`);
ok('徽章不帶積分或星塵(積分由老師控管)', reg.noReward);

/* ---------- 2. 老師端的計算 ---------- */
const t = await page.evaluate(() => {
  window.__apply(window.__fixture({ students: 3, historyPer: 0, questions: 0 }));
  const s = state.students[0];
  const DAY = 86400000;
  const base = new Date(); base.setHours(10, 0, 0, 0);
  const start = base.getTime() - 30 * DAY;
  s.petName = '';
  s.history = [];
  // 連續 20 天每天舉手一次(第 5 天那天多拿 10 分)
  for (let d = 0; d < 20; d++) {
    s.history.push({ time: start + d * DAY, points: 2, reason: '舉手發言' });
    if (d === 4) s.history.push({ time: start + d * DAY + 1000, points: 10, reason: '主動幫助同學' });
  }
  // 另一位同學在第 21 天被加分(他自己那天沒有)→ 連續要斷
  state.students[1].history = [{ time: start + 21 * DAY, points: 1, reason: '舉手發言' }];
  // 出席:上上個月每天都到(10 天)
  const m = new Date(base.getFullYear(), base.getMonth() - 2, 1);
  const pad = n => String(n).padStart(2, '0');
  for (let d = 1; d <= 10; d++) {
    const k = `${m.getFullYear()}-${pad(m.getMonth() + 1)}-${pad(d)}`;
    state.attendance[k] = { s0: 'present', s1: d === 3 ? 'absent' : 'present' };
  }
  // 下個月的一天 → 上上個月才算結束
  const m2 = new Date(base.getFullYear(), base.getMonth() - 1, 2);
  state.attendance[`${m2.getFullYear()}-${pad(m2.getMonth() + 1)}-02`] = { s0: 'present', s1: 'present' };
  state.homework = [{ id: 'hw_1', name: '習作', submissions: { s0: { status: 'submitted' } } }];
  s.quizResults = { qa: { score: 10, total: 10 }, qb: { score: 5, total: 10 } };

  Badges.sync();
  const b1 = JSON.parse(JSON.stringify(s.badges));
  const b1s1 = JSON.parse(JSON.stringify(state.students[1].badges));
  Badges.sync();                       // 再跑一次不能重算
  const b2 = JSON.parse(JSON.stringify(s.badges));

  // 模擬封存:主文件只剩最後 3 筆,再加一筆
  s.history = s.history.slice(-3);
  s.history.push({ time: Date.now(), points: 2, reason: '舉手發言' });
  Badges.sync();
  const b3 = JSON.parse(JSON.stringify(s.badges));

  const priv = Roster.privateEntry(s);
  const blob = serializeState();
  return { b1, b2, b3, b1s1, priv, hasLog: !!(blob.badgeLog && blob.badgeLog.t),
           known: KNOWN_BLOB_KEYS.includes('badgeLog') };
});
const g = t.b1.got;
ok('第一次被加分、舉手 20 次、連續 20 天都拿到',
   g.first && g.hand20 && g.streak5 && g.streak20,
   `舉手 ${t.b1.f.hand} · 最長連續 ${t.b1.f.sb}`);
ok('同一天 10 分以上 → 今天好棒', g.day10, `單日最高 ${t.b1.f.dmax}`);
ok('全勤一個月(缺一天的同學沒有)', g.fullm1 && !t.b1s1.got.fullm1,
   `s0 ${t.b1.f.fm} 個月 · s1 ${t.b1s1.f.fm || 0} 個月`);
ok('交作業、測驗、滿分都算到', g.hw1 && g.quiz1 && g.full1 && !g.full5);
ok('沒取名字就不給「取個好名字」', !g.named);
ok('**同一筆紀錄不會算兩次**', t.b2.f.hand === t.b1.f.hand && t.b2.f.pos === t.b1.f.pos,
   `${t.b1.f.hand} → ${t.b2.f.hand}`);
ok('**紀錄被封存之後,累計數字照樣往上加,拿到的也還在**',
   t.b3.f.hand === t.b1.f.hand + 1 && t.b3.got.hand20 && t.b3.got.streak20,
   `${t.b1.f.hand} → ${t.b3.f.hand}`);
ok('徽章跟著 mine 送出去,但內部計數器不送',
   t.priv.badges && t.priv.badges.got.hand20 && t.priv.badges.f.hand && !t.priv.badges.c);
ok('處理到哪裡的書籤存進班級資料(換裝置不會從頭補算)', t.hasLog && t.known);

/* ---------- 3. 學生端:成就頁與徽章牆 ---------- */
await page.evaluate(() => {
  state.arcade = { ...state.arcade, enabled: false };
  save();
  showApp();
  navGoItem('preview', 'preview', '');
});
await page.waitForTimeout(2600);
const f = () => page.frames().find(x => x !== page.mainFrame());
await page.evaluate(() => { StudentPreview.setDevice('desktop'); });
await page.waitForTimeout(1500);

const u = await f().evaluate(() => {
  const nav = StudentApp.tabState('achieve');
  StudentApp.setTab('achieve');
  const out = {
    live: nav.live,
    tabs: document.querySelectorAll('.ach-cat-tabs').length,
    hero: (document.querySelector('.ach-hero-num strong') || {}).textContent || '',
    cards: document.querySelectorAll('.ach-card').length,
    got: document.querySelectorAll('.ach-card.is-got').length,
    secretLeak: document.body.textContent.includes('摸摸頭'),
    secretShown: document.body.textContent.includes('???')
  };
  StudentApp.arcadeCfg = { enabled: true };
  StudentApp.render();
  out.tabs2 = [...document.querySelectorAll('.ach-cat-tabs .pet-series-tab')].map(x => x.textContent.replace(/\s+/g, ' ').trim());
  StudentApp.arcadeCfg = { enabled: false };
  return out;
});
ok('沒開遊戲大廳的班也看得到「成就」', u.live === true);
ok('沒開遊戲大廳時不出現分類分頁', u.tabs === 0);
ok('開了之後分成「學園 / 遊戲大廳」兩類', u.tabs2.length === 2
   && /學園/.test(u.tabs2[0]) && /遊戲大廳/.test(u.tabs2[1]), u.tabs2.join(' | '));
ok('學園那一頁的數字和拿到的卡片一致', Number(u.hero) === u.got && u.got >= 8 && u.cards === 36,
   `${u.hero} / ${u.cards}`);
ok('**隱藏徽章沒拿到前不洩漏名字**', !u.secretLeak && u.secretShown);

await f().evaluate(() => StudentApp.setTab('pet'));
await page.waitForTimeout(2500);
const w = await f().evaluate(() => {
  const out = { board: !!PetRoom.badgeWall, canvas: !!PetRoom.badgeCanvas };
  StudentApp.openBadgeWall();
  const chips = [...document.querySelectorAll('.bw-chip')];
  out.open = !!document.querySelector('.bw-win');
  out.chips = chips.length;
  const got = StudentApp.myBadges();
  out.onlyGot = chips.length === Object.keys(got).length
    && !chips.some(c => /摸摸頭/.test(c.textContent));   // 沒摸過守護獸
  // 點 7 個:第 7 個要被擋下
  const ids = SCHOOL_BADGES.filter(b => StudentApp.myBadges()[b.id]).map(b => b.id).slice(0, 7);
  ids.forEach(id => StudentApp.bwToggle(id));
  out.count = (document.querySelector('.bw-count') || {}).textContent || '';
  StudentApp.bwToggle(ids[0]);          // 拿下第一個
  out.count2 = (document.querySelector('.bw-count') || {}).textContent || '';
  // 偷塞一個沒拿到的
  StudentApp.bwDraft.push('pat50');
  StudentApp.bwSave();
  out.closed = !document.querySelector('.bw-win');
  out.wall = StudentApp.roomBadges.wall.slice();
  out.items = (PetRoom.badgeItems || []).map(b => b.name);
  // 房間裡點到板子會開(PetRoom.pick 認得)
  let opened = false;
  const keep = PetRoom.onBadgeWall;
  PetRoom.onBadgeWall = () => { opened = true; };
  const mesh = PetRoom.badgeWall && PetRoom.badgeWall.children.find(o => o.isMesh);
  out.flag = !!(mesh && mesh.userData.badgeWall);
  PetRoom.onBadgeWall = keep;
  return out;
});
ok('房間左牆有一塊徽章牆(畫布貼圖)', w.board && w.canvas && w.flag);
ok('點徽章牆會開選單,只列出拿到的', w.open && w.chips >= 8 && w.onlyGot, `${w.chips} 個`);
ok('最多掛 6 個', w.count.startsWith('6') && w.count2.startsWith('5'), `${w.count} → ${w.count2}`);
ok('**沒拿到的塞不上牆**,存完牆上就是選的那幾個',
   w.closed && w.wall.length === 5 && !w.wall.includes('pat50') && w.items.length === 5,
   w.items.join('、'));

// 換風格之後徽章牆還在、內容不變
const st = await f().evaluate(() => {
  const ids = PetRoom.styles ? PetRoom.styles.map(x => x.id) : [];
  const other = ids.find(x => x !== PetRoom.style);
  if (other) PetRoom.setStyle(other);
  return { other, board: !!PetRoom.badgeWall, n: PetRoom.badgeItems.length };
});
ok('換房間風格之後徽章牆還在', st.board && st.n === 5, st.other || '(只有一種風格)');

// SHOT=路徑 時順便拍一張選徽章的視窗
if (process.env.SHOT) {
  await f().evaluate(() => StudentApp.openBadgeWall());
  await page.waitForTimeout(300);
  await page.screenshot({ path: process.env.SHOT });
  await f().evaluate(() => StudentApp.closeBadgeWall());
}

/* ---------- 徽章圖:登記了就用圖,沒登記用 emoji ---------- */
const art = await page.evaluate(() => {
  const b = Badges.byId('hatch');
  const saved = BADGE_ART.splice(0);
  const before = Badges.faceHtml(b);
  BADGE_ART.push('hatch');
  const after = Badges.faceHtml(b);
  BADGE_ART.splice(0, BADGE_ART.length, ...saved);
  return { before, after, secret: Badges.faceHtml(Badges.byId('pat50'), true) };
});
ok('徽章圖登記了就換成圖,沒登記照樣用 emoji',
   art.before.includes('🐣') && art.after.includes('assets/badges/badge-hatch.png') && !art.secret.includes('🫶'));

/* ---------- 4. 老師端的徽章總覽 ---------- */
const tv = await page.evaluate(async () => {
  navGoItem('data', 'overview', 'badges');
  await new Promise(r => setTimeout(r, 400));
  const body = document.getElementById('teacherBadgesBody');
  const card = [...body.querySelectorAll('.tb-card')].find(c => c.textContent.includes('舉手達人'));
  const out = {
    visible: !!body && body.offsetParent !== null,
    cards: body.querySelectorAll('.tb-card').length,
    hand: card ? card.querySelector('.ach-prog-num').textContent : '',
    who: card ? card.querySelector('.tb-who').textContent : ''
  };
  setTeacherBadgeView('student');
  const rows = [...body.querySelectorAll('.tb-table tbody tr')];
  out.rows = rows.length;
  out.first = rows[0] ? rows[0].textContent.replace(/\s+/g, ' ') : '';
  // 房間那一類:學生的 rooms 文件(帶學號)要算進來
  _badgeExtra.classId = state.classId; _badgeExtra.at = Date.now();
  _badgeExtra.rooms = { s1: { studentId: 's1', badgeGot: { furn5: Date.now() } } };
  renderTeacherBadges(true);
  out.s1 = teacherBadgesOf(state.students[1]).furn5 ? 1 : 0;
  out.wide = document.documentElement.scrollWidth <= window.innerWidth + 1;
  setTeacherBadgeView('badge');
  return out;
});
ok('老師端「數據成果 → 徽章」看得到全班', tv.visible && tv.cards === 36, `${tv.cards} 張`);
ok('每個徽章幾個人拿到、點開是誰', /^1 \/ 3/.test(tv.hand) && tv.who.includes('學生0'), `${tv.hand} · ${tv.who}`);
ok('依學生:每人一列', tv.rows === 3, tv.first.slice(0, 40));
ok('學生房間裡拿到的也算進總覽', tv.s1 === 1);
ok('總覽頁沒有撐出橫向捲軸', tv.wide);

const ok2 = report('學園徽章與徽章牆', lines, errors);
await close();
process.exit(ok2 ? 0 : 1);
