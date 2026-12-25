/* ============================================
   邏輯挑戰
   ────────────────────────────────────────────
   從學生真的會按的按鈕開始測,一路到老師端發分:

   1. 題庫完整、題目 id 沒被動過(舊紀錄靠它對題)
   2. 沒點進去之前不載入積木編輯器;拼積木時老師加分不會洗掉積木
   3. 全對 → 寫一筆;答錯、試跑不寫
   4. 看提示分數變少;離開全螢幕就作廢、清掉積木
   5. 老師端重跑程式才給分:假的不給、同一題不給兩次、換班不會發錯人
   6. 功能關掉、學生模擬、進度表

   用 http 開(ES 模組在 file:// 下載不進來)。
   參考解法不能放進這個公開的倉庫,所以這裡只拼最簡單的第一題。
============================================ */
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { loadPlaywright, openApp, prepare, report } from './lib.mjs';

const root = new URL('..', import.meta.url).pathname;
const lines = [];
const ok = (n, c, e) => lines.push((c ? '✓ ' : '✗ ') + n + (e !== undefined && e !== '' ? ' — ' + e : ''));

/* ---------- 1. 題庫 ---------- */
const { COURSE, COURSE_PROBLEMS: ALL, OPEN, after } = await import('../logic/js/course.js');
const { grade } = await import('../logic/js/engine.js');
ok('35 組、每組 10 題,共 350 題', COURSE.length === 35 && COURSE.every(g => g.problems.length === 10), ALL.length);
ok('題目 id = 組 + 第幾題(學生的紀錄靠它對題)',
   COURSE.every(g => g.problems.every((p, i) => p.id === `${g.code}-${i + 1}`)));
/* 編號對到的題目被換掉,學生以前答對的就會變成別題。真的要加新組時,確認舊題沒動再更新這個值 */
ok('每個編號還是原來那一題', createHash('sha1').update(ALL.map(p => p.id + p.title).sort().join('|')).digest('hex').startsWith('6e0df12b2ba6'));
const FEW = ['S0-1-1', 'S2-8-2', 'S4-8-2', 'S4-8-6', 'S4-8-7'];   // 一共就只有幾種情況
/* 不公開的測驗要夠多:只照看得到的兩組背答案,不能過關 */
ok('不公開的測驗每題 5~8 組(情況本來就很少的題除外),沒有重複',
   ALL.every(p => { const n = p.cases.length - OPEN; return new Set(p.cases.map(c => c.in)).size === p.cases.length && ((n >= 5 && n <= 8) || FEW.includes(p.id)); }),
   ALL.filter(p => p.cases.length < 7 && !FEW.includes(p.id)).map(p => p.id).join(' '));
ok('只背公開的兩組答案、其他都回同一句,過不了任何一題',
   ALL.every(p => p.cases.length <= OPEN || new Set(p.cases.slice(OPEN).map(c => c.out)).size > 1),
   ALL.filter(p => p.cases.length > OPEN && new Set(p.cases.slice(OPEN).map(c => c.out)).size < 2).map(p => p.id).join(' '));
const avg = g => g.problems.reduce((n, p) => n + p.score, 0) / 10;
ok('同一組裡由簡單到困難;同一個地方,後面的組不會明顯比前面簡單',
   COURSE.every((g, i) => g.problems.every((p, k) => !k || p.score >= g.problems[k - 1].score)
     && (!i || g.stage !== COURSE[i - 1].stage || avg(g) > avg(COURSE[i - 1]) - 0.3)));
ok('每題 1~10 分、三個提示、有測驗',
   ALL.every(p => p.score >= 1 && p.score <= 10 && p.hints.length === 3 && p.cases.length >= 1));
ok('每看一個提示少兩成,最少 1 分', [0, 1, 2, 3].map(n => after({ score: 10 }, n)).join() === '10,8,6,4' && after({ score: 1 }, 3) === 1);
ok('參考解法沒有放進網站', !existsSync(root + 'logic/js/keys.js')
   && !readdirSync(root + 'logic/js').some(f => /KEYS\s*=/.test(readFileSync(root + 'logic/js/' + f, 'utf8'))));

const say = v => ({ op: 'say', A: { op: 'lit', v } });
const hello = { main: [say('你好')], procs: [] };
const echo = { main: [{ op: 'ask', A: { op: 'lit', v: '' } }, { op: 'say', A: { op: 'answer' } }], procs: [] };
ok('引擎:第一題的答案會過、別的不會', grade(hello, ALL[0].cases).every(r => r.ok) && !grade(echo, ALL[0].cases).every(r => r.ok));

/* ---------- 開學生端 ---------- */
const chromium = await loadPlaywright();
const { page, errors, close } = await openApp(chromium, { width: 1366, height: 768, http: true });
page.setDefaultTimeout(8000);
await prepare(page);
const asked = [];
page.on('request', r => asked.push(r.url()));

const enter = () => page.evaluate(async () => {
  const f = window.__fixture({ students: 3, historyPer: 2, questions: 2 });
  window.__apply(f);
  window.__saves = [];
  window.firebase = { firestore: { FieldValue: { delete: () => '__del' } } };
  Cloud.db = {};
  Cloud.auth = { currentUser: null };
  Object.defineProperty(Cloud, 'uid', { value: 'u1', configurable: true });
  Cloud.saveBlockWork = async (c, uid, d) => { window.__saves.push(JSON.parse(JSON.stringify(d))); };
  Cloud.watchPublicRoster = (c, cb) => { window.__push = () => cb(Roster.build(null)); window.__push(); return () => {}; };
  Cloud.loadPublicRoster = async () => Roster.build(null);
  Cloud.loadMyPrivate = async () => JSON.parse(JSON.stringify(Roster.privateEntry(state.students[0])));
  await StudentApp.enter({ classId: 'C1', studentId: 's0', name: '學生0', className: '測試班' });
});
await enter();
await page.waitForTimeout(500);
ok('還沒點進去,不載入 logic/ 的任何東西', !asked.some(u => u.includes('/logic/')));
await page.evaluate(() => { StudentApp.dockOpen = 'challenge'; StudentApp.render(); });
await page.locator('.dock-btn.is-sub', { hasText: '邏輯挑戰' }).click();
const frame = async () => { for (let i = 0; i < 80; i++) { const f = page.frames().find(x => x.url().includes('/logic/')); if (f) return f; await page.waitForTimeout(100); } };
let g = await frame();
await g.waitForSelector('.map .start');
ok('從左邊選單進得來,地圖畫出來', true);
ok('左邊那條選單還在,而且點得到', await page.evaluate(() => {
  const b = [...document.querySelectorAll('.dock-btn')].find(x => x.textContent.includes('排行榜')).getBoundingClientRect();
  return !!document.elementFromPoint(b.left + 20, b.top + b.height / 2).closest('.dock-btn');
}));
ok('右上角「登出」沒有被蓋住', await page.evaluate(() => {
  const b = document.querySelector('.room-topright button:last-child').getBoundingClientRect();
  const m = document.getElementById('logicFrame').contentDocument.querySelector('.main').getBoundingClientRect();
  return m.right < document.querySelector('.room-topright').getBoundingClientRect().left || m.top > b.bottom;
}));
ok('用學生自己的守護獸', await g.locator('.me img').getAttribute('src').then(async s =>
  s === await page.evaluate(() => new URL(PetEngine.getImageSrc(StudentApp.student), document.baseURI).href)));

/* 每一種載具:標題列和主要按鈕不撞到選單、右上角,也不出界 */
for (const [w, h] of [[1920, 1080], [1180, 820], [1024, 768], [768, 1024], [390, 844], [844, 390]]) {
  await page.setViewportSize({ width: w, height: h });
  await page.waitForTimeout(150);
  const bad = await page.evaluate(() => {
    const d = document.getElementById('logicFrame').contentDocument, out = [];
    const outer = [...document.querySelectorAll('.side-rail, .room-topright')].filter(e => e.offsetWidth);
    ['.main', '.start'].forEach(s => {
      const a = d.querySelector(s).getBoundingClientRect();
      if (a.right > innerWidth || a.bottom > innerHeight) out.push(s + ' 出界');
      outer.forEach(e => { const b = e.getBoundingClientRect();
        if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) out.push(s + ' 撞到 ' + e.className); });
    });
    if (d.documentElement.scrollWidth > innerWidth) out.push('左右捲');
    return out;
  });
  ok(`${w}×${h} 地圖沒有重疊、沒有出界`, bad.length === 0, bad.join('、'));
}
await page.setViewportSize({ width: 1366, height: 768 });

/* ---------- 作答 ---------- */
await g.locator('.start').click();
await g.getByRole('button', { name: '開始教' }).click();
await g.getByRole('button', { name: '開始作答' }).click();
await g.waitForTimeout(500);
ok('作答時全螢幕,蓋住選單', await page.evaluate(() => !!document.fullscreenElement && document.body.classList.contains('logic-playing')));
ok('沒有「放入答案」按鈕', await g.locator('.cheat').count() === 0);

/* 用積木編輯器自己的 XML 放一塊「說出 …」 */
const put = (f, text) => f.evaluate(async t => {
  const B = await import(new URL('vendor/scratch-blocks/main.js', document.baseURI).href);
  const xml = `<xml><block type="event_whenflagclicked" x="40" y="40"><next><block type="looks_say"><value name="MESSAGE"><shadow type="text"><field name="TEXT">${t}</field></shadow></value></block></next></block></xml>`;
  B.clearWorkspaceAndLoadFromXml(B.utils.xml.textToDom(xml), B.getMainWorkspace());
}, text);
await put(g, '你壞');
await g.locator('.exam').click();
await g.waitForSelector('.res');
ok('答錯不寫資料庫', await page.evaluate(() => window.__saves.length) === 0);
await put(g, '你好');
await page.evaluate(() => { applyPointsToStudent('s0', 2, '上課發言'); window.__push(); });
await page.waitForTimeout(300);
ok('**作答中老師加分,積木不會被洗掉**', await g.locator('.blocklyBlockCanvas .looks, .blocklyBlockCanvas [data-id]').count() > 0
   && await page.evaluate(() => document.getElementById('logicFrame').contentDocument.querySelector('.play') !== null));
await g.locator('.exam').click();
await g.waitForSelector('.won');
const save1 = await page.evaluate(() => window.__saves);
ok('全對 → 只寫一筆,而且帶著自己的學號', save1.length === 1 && save1[0].uid === 'u1' && save1[0].studentId === 's0', JSON.stringify(save1).length + ' bytes');
const entry = save1[0].logic['S0-1-1'];
ok('那一筆是程式和提示數,不是「我過了」', entry && entry.h === 0 && JSON.parse(entry.x).main[0].op === 'say' && !entry.x.includes('"id"'), entry && entry.x);
await g.locator('.won').getByRole('button', { name: '回地圖' }).click();
await g.waitForSelector('.map');
ok('地圖上顯示入帳中', (await g.locator('.head p').innerText()).includes('1 分入帳中'), await g.locator('.head p').innerText());
ok('回地圖就離開全螢幕、選單回來', await page.evaluate(() => !document.body.classList.contains('logic-playing')));

/* 提示、作廢 */
await g.locator('.start').click();
await g.getByRole('button', { name: '開始作答' }).click();
await g.waitForTimeout(300);
await g.locator('.tip-btn').click();
await put(g, '草稿');
await g.waitForTimeout(600);
const before = await page.evaluate(() => JSON.parse(localStorage['logic:C1:s0']));
await g.evaluate(() => document.exitFullscreen());
await g.waitForSelector('.void');
const voided = await page.evaluate(() => JSON.parse(localStorage['logic:C1:s0']));
ok('離開全螢幕 → 作廢,積木清掉、看過的提示還在',
   !!before.drafts['S0-1-2'] && !voided.drafts['S0-1-2'] && voided.hints['S0-1-2'] === 1);
await g.getByRole('button', { name: '知道了' }).click();

/* 沒網路 */
await page.evaluate(() => { window.__ok = Cloud.saveBlockWork; Cloud.saveBlockWork = async () => { throw new Error('offline'); }; });
await g.locator('.node').nth(1).click();
await g.getByRole('button', { name: '開始作答' }).click();
await g.waitForTimeout(300);
await g.evaluate(async () => {
  const B = await import(new URL('vendor/scratch-blocks/main.js', document.baseURI).href);
  B.clearWorkspaceAndLoadFromXml(B.utils.xml.textToDom('<xml><block type="event_whenflagclicked" x="40" y="40"><next><block type="sensing_askandwait"><value name="QUESTION"><shadow type="text"><field name="TEXT">?</field></shadow></value><next><block type="looks_say"><value name="MESSAGE"><block type="contest_answer"></block></value></block></next></block></next></block></xml>'), B.getMainWorkspace());
});
await g.locator('.exam').click();
await g.waitForSelector('.won');
ok('看過提示才答對,也算過關', (await g.locator('.won').innerText()).includes('看了 1 個提示'));
await g.locator('.won').getByRole('button', { name: '回地圖' }).click();
ok('沒網路:先留在這台裝置,不會不見', await page.evaluate(() => 'S0-1-2' in JSON.parse(localStorage['logic:C1:s0']).wait));
await page.evaluate(() => { Cloud.saveBlockWork = window.__ok; StudentApp.setTab('rank'); });
ok('離開分頁就收掉 iframe', await page.locator('#logicFrame').count() === 0 && await page.evaluate(() => !document.body.classList.contains('logic-on')));
await page.evaluate(() => StudentApp.setTab('logic'));
g = await frame();
await g.waitForSelector('.map');
await page.waitForTimeout(400);
ok('下次打開自動補送', await page.evaluate(() => window.__saves.length === 2 && window.__saves[1].logic['S0-1-2'].h === 1
   && !Object.keys(JSON.parse(localStorage['logic:C1:s0']).wait).length));

/* ---------- 老師端 ---------- */
const t = await page.evaluate(async () => {
  const work = Object.assign({}, ...window.__saves.map(s => s.logic));
  const kid = () => state.students[0];
  const p0 = kid().currentPoints, x0 = state.students[1].currentPoints;
  BlockWork.all = [
    { uid: 'u1', studentId: 's0', logic: work },
    { uid: 'u2', studentId: 's1', logic: { 'S0-1-3': { h: 0, x: work['S0-1-1'].x, at: 1 },      // 答案不對
                                           'S4-5-10': { h: 0, x: '{"main":[{"op":"forever","DO":[]}],"procs":[]}', at: 1 },
                                           'S0-1-4': { h: 0, x: '壞掉的', at: 1 }, 'S9-9-9': { h: 0, x: '{}', at: 1 } } },
    { uid: 'u9', studentId: '不在班上', logic: work }
  ];
  await LogicWork.settle();
  const p1 = kid().currentPoints, h = kid().history.slice(-1)[0];
  await LogicWork.settle();
  BlockWork.all = JSON.parse(JSON.stringify(BlockWork.all));
  await LogicWork.settle();
  const again = kid().currentPoints;
  const round = JSON.parse(JSON.stringify(serializeState()));
  /* 換班:載入題庫的時候換到別班 */
  BlockWork.all = [{ uid: 'u3', studentId: 's2', logic: work }];
  const y0 = state.students[2].currentPoints;
  const wait = LogicWork.settle(); state.classId = 'C2'; await wait; state.classId = 'C1';
  const y1 = state.students[2].currentPoints;
  return { gain: p1 - p0, again: again - p1, cheat: state.students[1].currentPoints - x0, reason: h.reason, y: y1 - y0,
           logic: kid().logic, saved: round.students[0].logic, mine: Roster.privateEntry(kid()).logic,
           pub: 'logic' in Roster.publicEntry(kid()) };
});
ok('老師端重跑通過才發分(兩題 1 + 1 分)', t.gain === 2, t.gain + ' 分、' + t.reason);
ok('同一份再收到幾次都不會重複發', t.again === 0);
ok('錯的、停不下來的、壞掉的、沒有的題目都不給分', t.cheat === 0);
ok('題庫還在載入時換班,不會發到別班', t.y === 0);
ok('已發紀錄:一組一串,存進主文件,也送給本人', t.logic['S0-1'] === '01--------' && t.saved['S0-1'] === t.logic['S0-1'] && t.mine['S0-1'] === t.logic['S0-1'], JSON.stringify(t.logic));
ok('別人的公開名冊看不到', !t.pub);

/* 學生那邊收到入帳 */
await page.evaluate(() => window.__push());
await page.waitForTimeout(500);
ok('學生端知道已經入帳', !(await g.locator('.head p').innerText()).includes('入帳中') && await g.locator('.node.done').count() === 2, await g.locator('.head p').innerText());
await page.evaluate(() => LogicStage.home.submit('S0-1-3', { h: 0, x: '{}' }));
ok('下一次寫入順便把已經入帳的清掉', await page.evaluate(() => {
  const l = window.__saves.at(-1).logic; return l['S0-1-1'] === '__del' && l['S0-1-2'] === '__del' && l['S0-1-3'].h === 0;
}));

/* 功能關掉 */
await page.evaluate(() => { applyFeatureToggle('logic', false); window.__push(); });
await page.waitForTimeout(300);
ok('功能關掉 → 維護中的畫面,iframe 收掉', await page.evaluate(() => {
  StudentApp.render();
  return !document.getElementById('logicFrame') && document.querySelector('.is-maint .student-empty-title').textContent === '邏輯挑戰正在維護中';
}));
await page.evaluate(() => { applyFeatureToggle('logic', true); });

/* 登出收乾淨 */
await page.evaluate(() => { window.__push(); StudentApp.setTab('logic'); hideAllTopViews(); });
ok('登出 / 換班時 iframe 一起收掉', await page.locator('#logicFrame').count() === 0);

/* 進度表 */
await page.evaluate(() => { showApp(); navGoItem('challenge', 'logic', ''); });
await page.waitForSelector('.lgt-table');
await page.locator('.lgt-name').first().click();
await page.waitForSelector('.lgt-detail');
const tv = await page.evaluate(() => ({ stat: [...document.querySelectorAll('.lgt-stat strong')].map(x => x.textContent),
  on: document.querySelectorAll('.lgt-detail .lgt-groups .is-on').length, tip: document.querySelectorAll('.lgt-detail .lgt-groups .is-tip').length,
  wide: document.documentElement.scrollWidth <= innerWidth }));
ok('老師端進度表:人數、題數、積分、每一題的狀況', tv.stat[0] === '1 / 3' && tv.stat[1] === '2' && tv.on === 1 && tv.tip === 1 && tv.wide, tv.stat.join(' / '));

/* 學生模擬 */
await page.evaluate(() => { window.__saves = []; StudentPreview.studentId = 's0'; StudentPreview.tab = 'logic'; navGoItem('preview', 'preview', ''); });
for (let i = 0; i < 100 && page.frames().filter(f => f.url().includes('/logic/')).length < 1; i++) await page.waitForTimeout(100);
g = page.frames().find(f => f.url().includes('/logic/'));
await g.waitForSelector('.map .start');
await g.locator('.node').nth(3).evaluate(b => b.click());
await g.waitForSelector('.play');
await g.waitForTimeout(400);
const strict = await g.locator('.ready').count();
ok('學生模擬:看得到畫面,不進全螢幕', strict === 0);
/* 小辭典:每個詞都畫得出圖、點得開 */
const dic = await g.evaluate(async () => {
  const src = performance.getEntriesByType('resource').map(r => r.name).find(n => n.includes('/words.js'));
  const { WORDS, picture, link } = await import(src);
  return { n: Object.keys(WORDS).length, bad: Object.keys(WORDS).filter(w => {
    const svg = picture(w).querySelector('svg'), hit = link(w, () => {}).filter(x => x.nodeType);
    return !svg?.childElementCount || !WORDS[w].text.length || WORDS[w].text.some(s => !s) || hit.length !== 1 || hit[0].textContent !== w;
  }) };
});
ok('小辭典每個詞都有說明和圖,也會變成藍字', dic.n > 190 && !dic.bad.length, dic.n + ' 個 ' + dic.bad.join('、'));
ok('學生模擬不寫雲端', await page.evaluate(() => window.__saves.length) === 0);

await close();
process.exit(report('邏輯挑戰', lines, errors) ? 0 : 1);
