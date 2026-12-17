/* ============================================
   卡牌收藏的點數入帳(js/feature-card-sync.js)
   ────────────────────────────────────────────
   抽卡是在卡牌伺服器上扣點的,老師端定時把帳本的加總入帳。
   這一套盯的是「不會重複扣、不會漏掉」:

   1. 入帳之後 cardSeq 跟著改,同一份結果再套一次什麼都不變。
   2. cardSeq 會送到學生的個人資料(mine/{學號}),伺服器靠它判斷哪些算過了。
   3. 不是這個班的學號、伺服器回錯誤,都不會動到點數。
   4. 等伺服器回應的時候換了班,不會把上一班的結果套到這一班。
   5. 沒填伺服器網址的時候什麼都不做。
============================================ */
import { loadPlaywright, openApp, prepare, report } from './lib.mjs';

const chromium = await loadPlaywright();
const { page, errors, close } = await openApp(chromium, { width: 1280, height: 900 });
await prepare(page);

const lines = [];
const ok = (n, c, e) => lines.push((c ? '✓ ' : '✗ ') + n + (e ? ' — ' + e : ''));

await page.evaluate(() => {
  window.__apply(window.__fixture({ students: 3, historyPer: 1, questions: 1 }));
  showApp();
});

const r1 = await page.evaluate(() => {
  const st = [{ id: 'a', currentPoints: 100 }, { id: 'b', currentPoints: 10, cardSeq: 4 }];
  const res = { a: { sum: -50, last: 2 }, b: { sum: 20, last: 6 }, zz: { sum: -5, last: 1 } };
  const n1 = CardSync.apply(st, res);
  const after1 = JSON.stringify(st);
  const n2 = CardSync.apply(st, res);
  return { n1, n2, after1, after2: JSON.stringify(st) };
});
ok('入帳:加總加進可用積分、cardSeq 改成最後一筆', r1.after1 === '[{"id":"a","currentPoints":50,"cardSeq":2},{"id":"b","currentPoints":30,"cardSeq":6}]', r1.after1);
ok('不在班上的學號略過', r1.n1 === 2, String(r1.n1));
ok('同一份結果再套一次不會重複扣', r1.n2 === 0 && r1.after1 === r1.after2);

const r2 = await page.evaluate(() => {
  const st = [{ id: 'a', currentPoints: 3, cardSeq: 5 }];
  CardSync.apply(st, { a: { sum: -9, last: 5 } });     // 舊的回應(last 沒有比較大)
  const old = st[0].currentPoints;
  CardSync.apply(st, { a: { sum: -9, last: 7 } });
  return { old, now: st[0].currentPoints };
});
ok('舊的回應不會套上去', r2.old === 3);
ok('扣成負數照實記(不夾在 0)', r2.now === -6, String(r2.now));

const r3 = await page.evaluate(() => {
  const s = { ...state.students[0], cardSeq: 12 };
  return [Roster.privateEntry(s).cardSeq, Roster.privateEntry({ id: 'x' }).cardSeq];
});
ok('cardSeq 跟著個人資料送出去', r3[0] === 12 && r3[1] === 0, JSON.stringify(r3));

const r4 = await page.evaluate(async () => {
  const realFetch = window.fetch, realBase = CardSync.base, realCloud = window.isCloudMode;
  const realAuth = Cloud.auth, realSave = window.save;
  const calls = [];
  let saves = 0;
  window.isCloudMode = () => true;
  Cloud.auth = { currentUser: { getIdToken: async () => 'tok' } };
  window.save = () => { saves++; };
  const sid = state.students[0].id;
  state.students.forEach(s => { s.cardSeq = 0; });
  state.students[0].currentPoints = 40;
  const out = {};
  try {
    // 沒填網址:不呼叫
    CardSync.base = () => '';
    await CardSync.run();
    out.noUrl = calls.length === 0;

    CardSync.base = () => 'https://cards.test';
    window.fetch = async (url, opt) => {
      calls.push({ url, auth: opt.headers.authorization, body: JSON.parse(opt.body) });
      return new Response(JSON.stringify({ students: { [sid]: { sum: -15, last: 3, count: 2 } } }), { status: 200 });
    };
    await CardSync.run();
    out.url = calls[0] && calls[0].url;
    out.auth = calls[0] && calls[0].auth;
    out.sentSeq = calls[0] && calls[0].body.seqs[sid];
    out.points = state.students[0].currentPoints;
    out.seq = state.students[0].cardSeq;
    out.saves = saves;

    // 伺服器錯誤:點數不動
    window.fetch = async () => new Response('{}', { status: 500 });
    await CardSync.run();
    out.afterErr = state.students[0].currentPoints;

    // 等回應時換班
    const cid = state.classId;
    window.fetch = async () => {
      state.classId = 'other-class';
      return new Response(JSON.stringify({ students: { [sid]: { sum: -15, last: 9 } } }), { status: 200 });
    };
    await CardSync.run();
    state.classId = cid;
    out.afterSwitch = state.students[0].currentPoints;
  } finally {
    window.fetch = realFetch; CardSync.base = realBase; window.isCloudMode = realCloud;
    Cloud.auth = realAuth; window.save = realSave;
  }
  return out;
});
ok('沒填伺服器網址時什麼都不做', r4.noUrl);
ok('帶著老師的登入憑證問伺服器', r4.url === 'https://cards.test/v1/teacher/ledger' && r4.auth === 'Bearer tok', r4.url + ' ' + r4.auth);
ok('送出去的是目前入帳到第幾筆', r4.sentSeq === 0, String(r4.sentSeq));
ok('入帳後存檔', r4.points === 25 && r4.seq === 3 && r4.saves === 1, JSON.stringify(r4));
ok('伺服器出錯時點數不動', r4.afterErr === 25);
ok('等回應時換班,不會套到別班', r4.afterSwitch === 25);

await close();
process.exit(report('卡牌入帳', lines, errors) ? 0 : 1);
