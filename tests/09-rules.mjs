/* ============================================
   安全規則 —— 用真的規則引擎驗證
   ────────────────────────────────────────────
   其他幾套測的是前端行為:「學生端不會去讀那一份」。
   這一套測的是另一件事:「就算他去讀,也讀不到」——
   直接把 firestore.rules 丟進 Firestore 模擬器,然後用學生、老師、
   外人三種身分真的去讀寫。

   這是最值得自動化的一套。隱私和防作弊最後都靠這些規則,而規則
   不會因為寫錯就報錯 —— 它只會安靜地放行或安靜地擋掉,
   兩種錯法都要到現場才會發現(一邊是資料外流,一邊是全班進不去)。

   會自己開關模擬器。沒有 firebase CLI 或 java 就整套跳過(回傳 0),
   不會把其他測試擋下來。
============================================ */
import { spawn, execSync } from 'node:child_process';
import { openSync, readFileSync, unlinkSync } from 'node:fs';
import { report } from './lib.mjs';

const have = cmd => { try { execSync('command -v ' + cmd, { stdio: 'ignore' }); return true; }
                      catch { return false; } };
if (!have('firebase') || !have('java')) {
  console.log('\n── 安全規則 ──\n  (跳過:需要 firebase CLI 與 java)');
  process.exit(0);
}

/* 從專案根目錄跑 —— 模擬器用的是 firebase.json 裡那份 rules 設定,
   也就是真的會被發布上去的那一份,不會各走各的。 */
const DIR = new URL('../', import.meta.url).pathname;
const HOST = 'http://127.0.0.1:8411';
const PROJ = 'demo-rules-test';
const BASE = `${HOST}/v1/projects/${PROJ}/databases/(default)/documents`;

/* 模擬器的輸出留一份 —— 起不來的時候那是唯一看得出原因的東西。
   (第一次跑會先下載 Firestore 模擬器的 JAR,大約 60 MB,
    在 CI 上可能要一兩分鐘。) */
const LOG = DIR + 'firestore-emulator.log';
const logFd = openSync(LOG, 'w');
const emu = spawn('firebase',
  ['emulators:start', '--only', 'firestore', '--project', PROJ],
  { cwd: DIR, stdio: ['ignore', logFd, logFd], detached: true });
/* detached:true 才有自己的行程群組 —— 模擬器底下還有一個 java 行程,
   只殺 node 那一層的話 java 會留著佔住 port,下一次就起不來。 */
const stop = () => {
  try { process.kill(-emu.pid, 'SIGTERM'); } catch { }
  try { emu.kill('SIGTERM'); } catch { }
};
process.on('exit', stop);

/* 等它起來。180 秒是為了 CI —— 第一次跑要先下載模擬器的 JAR。
   本機第二次之後大約 15 秒就好了。 */
/* 模擬器自己死掉的話就不要再等 —— 原本會傻等滿 180 秒,
   一個三秒就能看出來的錯誤(例如 java 版本太舊)要三分鐘才回報。 */
let died = false;
emu.on('exit', () => { died = true; });

let up = false;
for (let i = 0; i < 180; i++) {
  await new Promise(r => setTimeout(r, 1000));
  if (died) break;
  try { const r = await fetch(HOST + '/'); if (r.status === 200) { up = true; break; } } catch { }
}
if (!up) {
  console.log('\n── 安全規則 ──\n  ✗ 模擬器起不來。它的輸出:\n');
  try { console.log(readFileSync(LOG, 'utf8').split('\n').slice(-30).join('\n')); }
  catch { console.log('  (連 log 都沒有)'); }
  stop();
  process.exit(1);
}
const cleanLog = () => { try { unlinkSync(LOG); } catch { } };

/* 模擬器接受「未簽章」的 JWT 當成已登入的使用者,
   Bearer owner 則會完全繞過規則 —— 種資料用它。 */
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
const now = () => Math.floor(Date.now() / 1000);
const tok = (uid, email) => [
  b64({ alg: 'none', typ: 'JWT' }),
  b64({ iss: `https://securetoken.google.com/${PROJ}`, aud: PROJ, sub: uid, user_id: uid,
        email, email_verified: true, auth_time: now(), iat: now(), exp: now() + 3600,
        firebase: { sign_in_provider: 'google.com', identities: { email: [email] } } }),
  ''
].join('.');

const AS = {
  admin: 'owner',
  teacher: tok('TEACHER_UID', 'teacher@chc.edu.tw'),
  kid0: tok('KID0_UID', 'kid0@chc.edu.tw'),
  kid1: tok('KID1_UID', 'kid1@chc.edu.tw'),
  stranger: tok('STRANGER_UID', 'nobody@elsewhere.com')
};

const v = x => {
  if (x === null) return { nullValue: null };
  if (typeof x === 'string') return { stringValue: x };
  if (typeof x === 'number') return Number.isInteger(x) ? { integerValue: String(x) } : { doubleValue: x };
  if (typeof x === 'boolean') return { booleanValue: x };
  if (Array.isArray(x)) return { arrayValue: { values: x.map(v) } };
  return { mapValue: { fields: Object.fromEntries(Object.entries(x).map(([k, y]) => [k, v(y)])) } };
};
const doc = o => ({ fields: Object.fromEntries(Object.entries(o).map(([k, y]) => [k, v(y)])) });

async function req(method, path, who, body) {
  const r = await fetch(BASE + path, {
    method,
    headers: { Authorization: 'Bearer ' + AS[who], 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined
  });
  return r.status;
}
const seed = (path, data) => req('PATCH', path, 'admin', doc(data));

async function query(who, body) {
  const r = await fetch(`${BASE}:runQuery`, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + AS[who], 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  const txt = await r.text();
  return { status: r.status, hits: (txt.match(/"document"/g) || []).length };
}

await seed('/users/TEACHER_UID', { role: 'teacher', email: 'teacher@chc.edu.tw' });
await seed('/users/KID0_UID', { role: 'student', email: 'kid0@chc.edu.tw' });
await seed('/classes/C1', { teacherUid: 'TEACHER_UID', className: '601',
  blob: { students: [{ id: 's0', name: '小明', email: 'kid0@chc.edu.tw',
                       history: [{ reason: '與同學爭執' }] }] } });
await seed('/classes/C1/public/roster', { className: '601',
  students: [{ id: 's0', name: '小明', totalPoints: 10 }] });
await seed('/classes/C1/mine/s0', { currentPoints: 5, history: [{ reason: '與同學爭執' }] });
await seed('/classes/C1/mine/s1', { currentPoints: 7, history: [] });
await seed('/classes/C1/tqbank/s0', { questions: [{ id: 'q1', answer: 2 }] });
await seed('/classes/C1/territory/answers', { key: { q1: { a: 2, p: 1 } } });
await seed('/rosterIndex/kid0@chc.edu.tw', { classes: { C1: { classId: 'C1', studentId: 's0' } } });
await seed('/rosterIndex/kid1@chc.edu.tw', { classes: { C1: { classId: 'C1', studentId: 's1' } } });

const lines = [];
const ok = (n, c, e) => lines.push((c ? '✓ ' : '✗ ') + n + (e ? ' — ' + e : ''));
const ALLOW = 200, DENY = 403;
let s;

// ── 主文件:只有導師 ──
ok('導師讀得到自己的班級主文件', await req('GET', '/classes/C1', 'teacher') === ALLOW);
s = await req('GET', '/classes/C1', 'kid0');
ok('學生讀不到班級主文件(裡面有全班的扣分原因)', s === DENY, 'HTTP ' + s);
s = await req('GET', '/classes/C1', 'stranger');
ok('外人讀不到班級主文件', s === DENY, 'HTTP ' + s);

// 老師的班級清單是一個 where 查詢,收緊之後仍然要能用 ——
// 這條規則寫錯的話老師會整個登不進去,比學生看到扣分原因還嚴重
const q = await query('teacher', { structuredQuery: {
  from: [{ collectionId: 'classes' }],
  where: { fieldFilter: { field: { fieldPath: 'teacherUid' }, op: 'EQUAL',
                          value: { stringValue: 'TEACHER_UID' } } } } });
ok('導師仍然列得出自己的班級(where teacherUid == 自己)',
   q.status === ALLOW && q.hits === 1, `HTTP ${q.status} · ${q.hits} 筆`);
const q2 = await query('kid0', { structuredQuery: { from: [{ collectionId: 'classes' }] } });
ok('學生不能把全部班級撈出來', q2.status === DENY || q2.hits === 0,
   `HTTP ${q2.status} · ${q2.hits} 筆`);

// ── 公開名冊 ──
ok('學生讀得到公開名冊', await req('GET', '/classes/C1/public/roster', 'kid0') === ALLOW);
ok('學生改不了公開名冊',
   await req('PATCH', '/classes/C1/public/roster', 'kid0', doc({ className: '駭' })) === DENY);
ok('導師寫得了公開名冊',
   await req('PATCH', '/classes/C1/public/roster', 'teacher', doc({ className: '601' })) === ALLOW);

// ── 個人私有資料 ──
ok('學生讀得到自己那一份', await req('GET', '/classes/C1/mine/s0', 'kid0') === ALLOW);
s = await req('GET', '/classes/C1/mine/s1', 'kid0');
ok('學生讀不到同學那一份(扣分原因、可用積分)', s === DENY, 'HTTP ' + s);
ok('同學本人讀得到自己那一份', await req('GET', '/classes/C1/mine/s1', 'kid1') === ALLOW);
ok('導師讀得到任何一份', await req('GET', '/classes/C1/mine/s1', 'teacher') === ALLOW);
ok('學生改不了自己那一份(積分不能自己加)',
   await req('PATCH', '/classes/C1/mine/s0', 'kid0', doc({ currentPoints: 9999 })) === DENY);
s = await req('GET', '/classes/C1/mine/s0', 'stranger');
ok('不在名冊裡的人讀不到任何一份', s === DENY, 'HTTP ' + s);

// ── 題庫含答案 ──
s = await req('GET', '/classes/C1/tqbank/s0', 'kid0');
ok('學生讀不到題庫分片(裡面有正確答案)', s === DENY, 'HTTP ' + s);
ok('導師讀得到題庫分片', await req('GET', '/classes/C1/tqbank/s0', 'teacher') === ALLOW);

// ── 名冊索引 ──
ok('學生讀得到自己的名冊索引',
   await req('GET', '/rosterIndex/kid0@chc.edu.tw', 'kid0') === ALLOW);
s = await req('GET', '/rosterIndex/kid1@chc.edu.tw', 'kid0');
ok('學生讀不到別人的名冊索引(等於全班信箱)', s === DENY, 'HTTP ' + s);

/* 名冊索引裡的學號決定學生讀得到哪一份 mine/。
   以前任何登入者都能寫:學生把自己的學號改成同學的,就讀得到同學的扣分原因。 */
await seed('/classes/C9', { teacherUid: 'OTHER_TEACHER_UID', className: '別班' });
// 老師端每次寫都會帶 byClass(見 js/00-firebase.js syncRosterIndex / removeFromRosterIndex)
const entry = (cls, sid, name, by = cls) =>
  doc({ byClass: by, classes: { [cls]: { classId: cls, studentId: sid, name } } });
const mask = path => '?updateMask.fieldPaths=' + encodeURIComponent(path) +
                     '&updateMask.fieldPaths=byClass';
s = await req('PATCH', '/rosterIndex/kid0@chc.edu.tw' + mask('classes.C1'), 'kid0', entry('C1', 's1', '小明'));
ok('**學生不能把自己的學號改成同學的**(不然讀得到同學的扣分紀錄)', s === DENY, 'HTTP ' + s);
s = await req('PATCH', '/rosterIndex/kid1@chc.edu.tw' + mask('classes.C1'), 'kid0', entry('C1', 's0', '小華'));
ok('學生不能改同學的名冊索引', s === DENY, 'HTTP ' + s);
s = await req('PATCH', '/rosterIndex/kid0@chc.edu.tw' + mask('classes.C1'), 'stranger', entry('C1', 's0', '小明'));
ok('外人不能寫名冊索引', s === DENY, 'HTTP ' + s);
s = await req('GET', '/classes/C1/mine/s1', 'kid0');
ok('寫入失敗之後,學生還是讀不到同學那一份', s === DENY, 'HTTP ' + s);
s = await req('PATCH', '/rosterIndex/kid0@chc.edu.tw' + mask('classes.C1'), 'teacher', entry('C1', 's0', '王小明'));
ok('導師同步名單(改自己班那一筆)可以', s === ALLOW, 'HTTP ' + s);
s = await req('PATCH', '/rosterIndex/kid0@chc.edu.tw' + mask('classes.C1'), 'teacher', entry('C1', 's0', '王小明'));
ok('導師重新同步同一份名單(內容沒變)可以', s === ALLOW, 'HTTP ' + s);
s = await req('PATCH', '/rosterIndex/new@chc.edu.tw' + mask('classes.C1'), 'teacher', entry('C1', 's2', '新同學'));
ok('導師幫新學生建立名冊索引可以', s === ALLOW, 'HTTP ' + s);
s = await req('PATCH', '/rosterIndex/kid0@chc.edu.tw' + mask('classes.C9'), 'teacher', entry('C9', 's0', '王小明'));
ok('導師不能把學生加進別人的班', s === DENY, 'HTTP ' + s);
s = await req('PATCH', '/rosterIndex/kid0@chc.edu.tw' + mask('classes.C9'), 'teacher', entry('C9', 's0', '王小明', 'C1'));
ok('導師謊報 byClass 也不能把學生加進別人的班', s === DENY, 'HTTP ' + s);
s = await req('PATCH', '/rosterIndex/kid0@chc.edu.tw' + mask('role'), 'teacher', doc({ role: 'admin', byClass: 'C1' }));
ok('名冊索引不能多出別的欄位', s === DENY, 'HTTP ' + s);
s = await req('PATCH', '/rosterIndex/new@chc.edu.tw' + mask('classes.C1'), 'teacher', doc({ byClass: 'C1' }));
ok('導師把學生移出自己的班(刪掉那一個班)可以', s === ALLOW, 'HTTP ' + s);
s = await req('DELETE', '/rosterIndex/kid1@chc.edu.tw', 'kid0');
ok('學生不能整筆刪掉同學的名冊索引', s === DENY, 'HTTP ' + s);

// ── 守護獸選擇 / 改名申請 ──
// 學生寫不了班級主文件,所以改名是寫進這裡、再由老師端套用。
// 這條規則擋掉的話,改名卡就只是一張廢紙。
ok('學生送得出自己的改名申請',
   await req('PATCH', '/classes/C1/petChoices/KID0_UID', 'kid0',
             doc({ uid: 'KID0_UID', studentId: 's0', rename: '小火龍' })) === ALLOW);
s = await req('PATCH', '/classes/C1/petChoices/KID1_UID', 'kid0',
              doc({ uid: 'KID1_UID', studentId: 's1', rename: '笨蛋' }));
ok('學生改不了同學的守護獸名字', s === DENY, 'HTTP ' + s);
ok('導師讀得到改名申請',
   await req('GET', '/classes/C1/petChoices/KID0_UID', 'teacher') === ALLOW);
s = await req('PATCH', '/classes/C1/petChoices/KID0_UID', 'kid0',
              doc({ uid: 'KID0_UID', studentId: 's1', rename: '笨蛋' }));
ok('學生不能在自己的單子上填同學的學號(改到同學的守護獸)', s === DENY, 'HTTP ' + s);

// ── 獎品兌換申請:老師端照 studentId 扣點 ──
ok('學生送得出自己的兌換申請',
   await req('PATCH', '/classes/C1/purchases/P_OK', 'kid0',
             doc({ uid: 'KID0_UID', studentId: 's0', itemId: 'x', requestedPrice: 10, status: 'pending' })) === ALLOW);
/* 3.42.0:價錢要是 0 以上的數字 —— 負的價錢會讓卡牌收藏的可用積分變多、老師核可時反而加分 */
s = await req('PATCH', '/classes/C1/purchases/P_NEG', 'kid0',
              doc({ uid: 'KID0_UID', studentId: 's0', itemId: 'x', requestedPrice: -1000, status: 'pending' }));
ok('學生不能送負價錢的兌換申請', s === DENY, 'HTTP ' + s);
s = await req('PATCH', '/classes/C1/purchases/P_NOPRICE', 'kid0',
              doc({ uid: 'KID0_UID', studentId: 's0', itemId: 'x', status: 'pending' }));
ok('兌換申請一定要有價錢', s === DENY, 'HTTP ' + s);
s = await req('PATCH', '/classes/C1/purchases/P_BAD', 'kid0',
              doc({ uid: 'KID0_UID', studentId: 's1', itemId: 'x', requestedPrice: 10, status: 'pending' }));
ok('學生不能用同學的學號兌換(花同學的點數)', s === DENY, 'HTTP ' + s);
s = await req('PATCH', '/classes/C1/purchases/P_PAID', 'kid0',
              doc({ uid: 'KID0_UID', studentId: 's0', itemId: 'x', requestedPrice: 10, status: 'paid' }));
ok('學生不能自己把兌換設成已付', s === DENY, 'HTTP ' + s);

// ── 積木冒險:學生交出來的作品 ──
// 同學之間不能互相看 —— 看得到就會互相抄程式,而抄來的那一份照樣會判對,
// 練習就失去意義了。
ok('學生交得出自己的作品',
   await req('PATCH', '/classes/C1/blockWork/KID0_UID', 'kid0',
             doc({ uid: 'KID0_UID', studentId: 's0', work: {} })) === ALLOW);
/* 邏輯挑戰第一次答對:和網站一樣用 merge 寫進同一份文件的 logic 欄位,
   順便刪掉老師已經發過分的那一題(Cloud.saveLogicWork) */
const logicMask = ['uid', 'studentId', 'name', 'logic.`S0-1-2`', 'logic.`S0-1-1`']
  .map(f => 'updateMask.fieldPaths=' + encodeURIComponent(f)).join('&');
const logicEntry = { h: 1, x: '{"main":[],"procs":[]}', at: 1 };
await seed('/classes/C1/blockWork/KID0_UID', { uid: 'KID0_UID', studentId: 's0', work: {}, logic: { 'S0-1-1': logicEntry } });
ok('邏輯挑戰:學生寫得進自己的答對紀錄(merge,順便刪掉已入帳的)',
   await req('PATCH', '/classes/C1/blockWork/KID0_UID?' + logicMask, 'kid0',
             doc({ uid: 'KID0_UID', studentId: 's0', name: '學生0', logic: { 'S0-1-2': logicEntry } })) === ALLOW);
s = await req('PATCH', '/classes/C1/blockWork/KID0_UID?' + logicMask, 'kid0',
              doc({ uid: 'KID0_UID', studentId: 's1', name: '學生1', logic: { 'S0-1-2': logicEntry } }));
ok('邏輯挑戰:答對紀錄不能掛在同學的學號上(積分會發給同學)', s === DENY, 'HTTP ' + s);
s = await req('PATCH', '/classes/C1/blockWork/KID1_UID', 'kid0',
              doc({ uid: 'KID1_UID', studentId: 's1', work: {} }));
ok('學生改不了同學的作品', s === DENY, 'HTTP ' + s);
s = await req('PATCH', '/classes/C1/blockWork/KID0_UID', 'kid0',
              doc({ uid: 'KID0_UID', studentId: 's1', work: {} }));
ok('**學生不能在自己的作品裡填同學的學號**(不然老師判分會記到同學名下)', s === DENY, 'HTTP ' + s);
await seed('/classes/C1/blockWork/KID1_UID', { uid: 'KID1_UID', studentId: 's1', work: {} });
s = await req('GET', '/classes/C1/blockWork/KID1_UID', 'kid0');
ok('學生看不到同學的程式(不然會互相抄)', s === DENY, 'HTTP ' + s);
ok('導師讀得到全班的作品',
   await req('GET', '/classes/C1/blockWork/KID0_UID', 'teacher') === ALLOW);

// ── 歷程:誰都不能改 ──
await seed('/classes/C1/history/s0_1_0', { studentId: 's0', entries: [] });
ok('學生改不了加分歷程',
   await req('PATCH', '/classes/C1/history/s0_1_0', 'kid0', doc({ studentId: 's0' })) === DENY);
await seed('/classes/C1/history/s1_1_0', { studentId: 's1', entries: [{ reason: '與同學爭執' }] });
s = await req('GET', '/classes/C1/history/s1_1_0', 'kid0');
ok('**學生讀不到同學封存的加分歷程**(裡面有扣分原因)', s === DENY, 'HTTP ' + s);
s = await req('GET', '/classes/C1/history/s1_1_0', 'kid1');
ok('封存歷程只有導師讀(學生自己的紀錄在 mine/)', s === DENY, 'HTTP ' + s);
ok('導師讀得到封存歷程', await req('GET', '/classes/C1/history/s1_1_0', 'teacher') === ALLOW);

// ── 舊學期封存:只有導師 ──
await seed('/classes/C1/archives/2026-04-01', { at: 1 });
s = await req('GET', '/classes/C1/archives/2026-04-01', 'kid0');
ok('學生碰不到舊學期封存', s === DENY, 'HTTP ' + s);

/* ── 蜂巢戰紀:題庫答完之後的「重複答一半分」 ──
   真的有學生把整個題庫答完,然後再也按不動任何一格。
   開了重複答的路,就一定要擋住「背答案重複刷滿分」——
   而這一段用了整數相除和 string() 轉型,兩個都是我沒把握的語法,
   所以非得用真的規則引擎跑過不可。 */
await seed('/classes/C1/territory/config',
  { status: 'running', answerSeconds: 0, memberGroup: { s0: 0, s1: 1 } });
await seed('/classes/C1/territory/answers',
  { key: { q1: { a: 2, p: 1 }, q4: { a: 2, p: 4 }, q5: { a: 2, p: 5 } } });

/* at 必須等於 request.time,REST 沒辦法送 serverTimestamp,
   所以用 commit 的 transform。比照系統實際的寫法。 */
async function writeEvent(id, data) {
  const fields = doc(data).fields;
  const r = await fetch(`${BASE.replace('/documents', '')}/documents:commit`, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + AS.kid0, 'Content-Type': 'application/json' },
    body: JSON.stringify({ writes: [{
      update: { name: `projects/${PROJ}/databases/(default)/documents/classes/C1/tevents/${id}`,
                fields },
      updateTransforms: [{ fieldPath: 'at', setToServerValue: 'REQUEST_TIME' }],
      currentDocument: { exists: false }
    }] })
  });
  return r.status;
}

/* 點開題目(tattempts)也要用伺服器時間寫,和 writeEvent 一樣用 commit。 */
async function writeAttempt(who, id, data) {
  const r = await fetch(`${BASE.replace('/documents', '')}/documents:commit`, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + AS[who], 'Content-Type': 'application/json' },
    body: JSON.stringify({ writes: [{
      update: { name: `projects/${PROJ}/databases/(default)/documents/classes/C1/tattempts/${id}`,
                fields: doc(data).fields },
      updateTransforms: [{ fieldPath: 'at', setToServerValue: 'REQUEST_TIME' }],
      currentDocument: { exists: false }
    }] })
  });
  return r.status;
}
const att1 = { uid: 'KID1_UID', questionId: 'q1', hexKey: '0,0', seq: 1, prev: '', streak: 0 };
s = await writeAttempt('kid1', 'KID1_UID_1', Object.assign({}, att1, { studentId: 's0', groupIdx: 0 }));
ok('**點開題目時填同學的學號 → 擋下來**(不然會被算進別組)', s === DENY, 'HTTP ' + s);
s = await writeAttempt('kid1', 'KID1_UID_1', Object.assign({}, att1, { studentId: 's1', groupIdx: 1 }));
ok('點開題目:用自己的學號寫得進去', s === ALLOW, 'HTTP ' + s);

// 先種一筆「點開題目」的紀錄,事件要指向它
await seed('/classes/C1/tattempts/KID0_UID_1',
  { uid: 'KID0_UID', questionId: 'q4', hexKey: '0,0', seq: 1, streak: 0 });

const base4 = { questionId: 'q4', attemptId: 'KID0_UID_1' };

s = await writeEvent('KID0_UID_q4', Object.assign({}, base4, {
  uid: 'KID0_UID', studentId: 's1', studentName: '小華', groupIdx: 1,
  hexKey: '0,0', answer: 2, points: 4, round: 1 }));
ok('**作答事件填同學的學號 → 擋下來**(不然分數會算到別組)', s === DENY, 'HTTP ' + s);
s = await writeEvent('KID0_UID_q4', Object.assign({}, base4, {
  uid: 'KID0_UID', studentId: 's0', studentName: '小明', groupIdx: 0,
  hexKey: '0,0', answer: 2, points: 4, round: 1 }));
ok('第一次答對:拿全額', s === ALLOW, 'HTTP ' + s);

s = await writeEvent('KID0_UID_q4__r2', Object.assign({}, base4, {
  uid: 'KID0_UID', studentId: 's0', studentName: '小明', groupIdx: 0,
  hexKey: '0,0', answer: 2, points: 4, round: 2 }));
ok('**第二次想拿全額 → 擋下來**(不然背答案就能無限刷分)',
   s === DENY, 'HTTP ' + s);

s = await writeEvent('KID0_UID_q4__r2', Object.assign({}, base4, {
  uid: 'KID0_UID', studentId: 's0', studentName: '小明', groupIdx: 0,
  hexKey: '0,0', answer: 2, points: 2, round: 2 }));
ok('第二次拿一半 → 可以', s === ALLOW, 'HTTP ' + s);

s = await writeEvent('KID0_UID_q4__r4', Object.assign({}, base4, {
  uid: 'KID0_UID', studentId: 's0', studentName: '小明', groupIdx: 0,
  hexKey: '0,0', answer: 2, points: 2, round: 4 }));
ok('輪數跳號 → 擋下來(第 4 輪要先有第 3 輪)', s === DENY, 'HTTP ' + s);

s = await writeEvent('KID0_UID_q4__r3', Object.assign({}, base4, {
  uid: 'KID0_UID', studentId: 's0', studentName: '小明', groupIdx: 0,
  hexKey: '0,0', answer: 2, points: 2, round: 3 }));
ok('一輪一輪接上去就可以', s === ALLOW, 'HTTP ' + s);

// 1 分的題目折半會變 0 —— 要保底 1 分,不然答對了什麼都沒有
await seed('/classes/C1/tattempts/KID0_UID_2',
  { uid: 'KID0_UID', questionId: 'q1', hexKey: '0,0', seq: 2, streak: 0 });
const base1 = { questionId: 'q1', attemptId: 'KID0_UID_2',
  uid: 'KID0_UID', studentId: 's0', studentName: '小明', groupIdx: 0,
  hexKey: '0,0', answer: 2 };
await writeEvent('KID0_UID_q1', Object.assign({}, base1, { points: 1, round: 1 }));
s = await writeEvent('KID0_UID_q1__r2', Object.assign({}, base1, { points: 0, round: 2 }));
ok('1 分的題目重複答不是 0 分 → 0 分擋下來', s === DENY, 'HTTP ' + s);
s = await writeEvent('KID0_UID_q1__r2', Object.assign({}, base1, { points: 1, round: 2 }));
ok('1 分的題目重複答保底 1 分', s === ALLOW, 'HTTP ' + s);

// 5 分的題目:折半捨去 = 2
await seed('/classes/C1/tattempts/KID0_UID_3',
  { uid: 'KID0_UID', questionId: 'q5', hexKey: '0,0', seq: 3, streak: 0 });
const base5 = { questionId: 'q5', attemptId: 'KID0_UID_3',
  uid: 'KID0_UID', studentId: 's0', studentName: '小明', groupIdx: 0,
  hexKey: '0,0', answer: 2 };
await writeEvent('KID0_UID_q5', Object.assign({}, base5, { points: 5, round: 1 }));
s = await writeEvent('KID0_UID_q5__r2', Object.assign({}, base5, { points: 3, round: 2 }));
ok('奇數分折半是無條件捨去(5 → 2,不是 3)', s === DENY, 'HTTP ' + s);
s = await writeEvent('KID0_UID_q5__r2', Object.assign({}, base5, { points: 2, round: 2 }));
ok('5 分重複答拿 2 分', s === ALLOW, 'HTTP ' + s);

// 別人的輪數不能借用
s = await writeEvent('KID1_UID_q4__r2', Object.assign({}, base4, {
  uid: 'KID0_UID', studentId: 's0', studentName: '小明', groupIdx: 0,
  hexKey: '0,0', answer: 2, points: 2, round: 2 }));
ok('文件 id 掛別人的 uid → 擋下來', s === DENY, 'HTTP ' + s);

// ── 還沒交的考卷/作業:那一份不存在,學生查得到「沒有」,不能是權限不足 ──
// (以前會被判成權限不足,學生畫面一直掛著「作答紀錄讀不到」)
s = await req('GET', '/classes/C1/submissions/z9__KID0_UID', 'kid0');
ok('學生查自己還沒交的考卷 → 沒有這份(不是權限不足)', s === 404, 'HTTP ' + s);
s = await req('GET', '/classes/C1/submissions/z9__KID1_UID', 'kid0');
ok('查同學還沒交的考卷 → 擋下來(不能拿來探誰交了沒)', s === DENY, 'HTTP ' + s);
await seed('/classes/C1/submissions/z1__KID1_UID', { uid: 'KID1_UID', quizId: 'z1', answers: [1] });
s = await req('GET', '/classes/C1/submissions/z1__KID1_UID', 'kid0');
ok('同學交了的考卷仍然讀不到', s === DENY, 'HTTP ' + s);
s = await req('GET', '/classes/C1/submissions/z1__KID1_UID', 'kid1');
ok('自己交了的考卷讀得到', s === ALLOW, 'HTTP ' + s);
s = await req('GET', '/classes/C1/hwsubs/h9__KID0_UID', 'kid0');
ok('學生查自己還沒交的作業 → 沒有這份(不是權限不足)', s === 404, 'HTTP ' + s);
s = await req('GET', '/classes/C1/hwsubs/h9__KID1_UID', 'kid0');
ok('查同學還沒交的作業 → 擋下來', s === DENY, 'HTTP ' + s);

// ── 地下城排行榜:同班看得到,別班看不到,不能掛同學的學號 ──
// (到這裡 kid0 的名冊索引是 C1 / s0,kid1 是 C1 / s1;外人沒有名冊索引)
const board = (uid, sid, extra = {}) => doc(Object.assign({ uid, studentId: sid, at: 1, total: 3, clean: 5, sch: { rune: { f: 3, h: 120 } } }, extra));
s = await req('PATCH', '/classes/C1/arcadeBoard/KID0_UID', 'kid0', board('KID0_UID', 's0'));
ok('學生寫得進自己的排行榜成績', s === ALLOW, 'HTTP ' + s);
s = await req('PATCH', '/classes/C1/arcadeBoard/KID0_UID', 'kid0', board('KID0_UID', 's1'));
ok('**學生不能把成績掛在同學的學號上**', s === DENY, 'HTTP ' + s);
s = await req('PATCH', '/classes/C1/arcadeBoard/KID1_UID', 'kid0', board('KID1_UID', 's1'));
ok('學生改不了同學的排行榜成績', s === DENY, 'HTTP ' + s);
s = await req('PATCH', '/classes/C1/arcadeBoard/KID0_UID', 'kid0', board('KID0_UID', 's0', { name: '小明', email: 'x@y' }));
ok('排行榜文件不能多放別的欄位(例如名字、信箱)', s === DENY, 'HTTP ' + s);
s = await req('PATCH', '/classes/C1/arcadeBoard/STRANGER_UID', 'stranger', board('STRANGER_UID', 's0'));
ok('不在這一班的人寫不進排行榜', s === DENY, 'HTTP ' + s);
s = await req('GET', '/classes/C1/arcadeBoard/KID0_UID', 'kid1');
ok('同班同學讀得到排行榜', s === ALLOW, 'HTTP ' + s);
const qb = await fetch(`${BASE}/classes/C1:runQuery`, {
  method: 'POST',
  headers: { Authorization: 'Bearer ' + AS.kid1, 'Content-Type': 'application/json' },
  body: JSON.stringify({ structuredQuery: { from: [{ collectionId: 'arcadeBoard' }] } })
});
const qbTxt = await qb.text();
ok('同班同學列得出整個排行榜', qb.status === ALLOW && (qbTxt.match(/"document"/g) || []).length === 1,
   'HTTP ' + qb.status);
s = await req('GET', '/classes/C1/arcadeBoard/KID0_UID', 'stranger');
ok('**別班的人、外人讀不到排行榜**', s === DENY, 'HTTP ' + s);
await seed('/classes/C9/arcadeBoard/OTHER_UID', { uid: 'OTHER_UID', studentId: 'x1', total: 9, clean: 1, sch: {} });
s = await req('GET', '/classes/C9/arcadeBoard/OTHER_UID', 'kid0');
ok('學生讀不到別班的排行榜', s === DENY, 'HTTP ' + s);
ok('導師讀得到自己班的排行榜', await req('GET', '/classes/C1/arcadeBoard/KID0_UID', 'teacher') === ALLOW);
s = await req('DELETE', '/classes/C1/arcadeBoard/KID0_UID', 'kid1');
ok('學生刪不了排行榜成績', s === DENY, 'HTTP ' + s);
ok('導師刪得了(刪除學生資料時用)', await req('DELETE', '/classes/C1/arcadeBoard/KID0_UID', 'teacher') === ALLOW);

// ── 流派數據(全校合計):只有導師寫得進、只能是 pub、同班讀得到、別班讀不到 ──
const pub = (extra = {}) => doc(Object.assign({ ep: 1, at: 1, total: 6, minN: 5, s: { rune: { n: 6 } } }, extra));
s = await req('PATCH', '/classes/C1/arcadeStats/pub', 'teacher', pub());
ok('導師寫得進流派數據合計', s === ALLOW, 'HTTP ' + s);
s = await req('PATCH', '/classes/C1/arcadeStats/pub', 'kid0', pub());
ok('**學生寫不進流派數據合計**', s === DENY, 'HTTP ' + s);
s = await req('PATCH', '/classes/C1/arcadeStats/pub', 'teacher', pub({ names: ['小明'] }));
ok('流派數據合計不能多放別的欄位(例如名字)', s === DENY, 'HTTP ' + s);
s = await req('PATCH', '/classes/C1/arcadeStats/other', 'teacher', pub());
ok('流派數據只能寫在 pub 這一份', s === DENY, 'HTTP ' + s);
s = await req('GET', '/classes/C1/arcadeStats/pub', 'kid1');
ok('同班同學讀得到流派數據合計', s === ALLOW, 'HTTP ' + s);
s = await req('GET', '/classes/C1/arcadeStats/pub', 'stranger');
ok('**外人讀不到流派數據合計**', s === DENY, 'HTTP ' + s);
await seed('/classes/C9/arcadeStats/pub', { ep: 1, at: 1, total: 9, minN: 5, s: {} });
s = await req('GET', '/classes/C9/arcadeStats/pub', 'kid0');
ok('學生讀不到別班的流派數據', s === DENY, 'HTTP ' + s);
s = await req('DELETE', '/classes/C1/arcadeStats/pub', 'kid0');
ok('學生刪不了流派數據合計', s === DENY, 'HTTP ' + s);
ok('導師刪得了流派數據合計', await req('DELETE', '/classes/C1/arcadeStats/pub', 'teacher') === ALLOW);


stop();
cleanLog();
process.exit(report('安全規則(真的規則引擎)', lines, []) ? 0 : 1);
