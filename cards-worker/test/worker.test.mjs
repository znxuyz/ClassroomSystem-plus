// 在 Miniflare（本機的 Cloudflare 模擬環境）裡跑整個伺服器。
// Google 的登入金鑰與 Firestore 都換成假的：自己產一把 RSA 金鑰簽登入憑證，
// Firestore 的回應由 fake 物件決定。
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { webcrypto as wc } from 'node:crypto';
import { Miniflare } from 'miniflare';

const here = p => fileURLToPath(new URL(p, import.meta.url));
const PROJECT = 'demo-proj';
const KID = 'test-kid';

const kp = await wc.subtle.generateKey(
  { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
  true, ['sign', 'verify']);
const pub = { ...(await wc.subtle.exportKey('jwk', kp.publicKey)), kid: KID, alg: 'RS256', use: 'sig' };
const b64u = buf => Buffer.from(buf).toString('base64url');

async function token(uid, email, extra = {}) {
  const now = Math.floor(Date.now() / 1000);
  const h = b64u(JSON.stringify({ alg: 'RS256', kid: KID, typ: 'JWT' }));
  const p = b64u(JSON.stringify({ aud: PROJECT, iss: 'https://securetoken.google.com/' + PROJECT,
    sub: uid, email, iat: now, exp: now + 3600, ...extra }));
  const sig = await wc.subtle.sign('RSASSA-PKCS1-v1_5', kp.privateKey, Buffer.from(h + '.' + p));
  return `${h}.${p}.${b64u(sig)}`;
}

/* ---- 假的 Firestore ---- */
const enc = v => {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === 'string') return { stringValue: v };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(enc) } };
  return { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, enc(x)])) } };
};
const fsDocs = {};
let fsReads = 0;
function resetFs() {
  for (const k of Object.keys(fsDocs)) delete fsDocs[k];
  Object.assign(fsDocs, {
    'rosterIndex/kid@school.tw': { classes: { c601: { studentId: 's1' } } },
    'rosterIndex/other@school.tw': { classes: { c601: { studentId: 's2' } } },
    'rosterIndex/far@school.tw': { classes: { c602: { studentId: 's9' } } },
    'classes/c602/public/roster': {
      className: '602', arcade: { enabled: true, price: 0, off: { cards: false } },
      students: [{ id: 's9', name: '小美' }]
    },
    'classes/c602/mine/s9': { currentPoints: 50, cardSeq: 0, inventory: [] },
    'classes/c601': { teacherUid: 'teacher-uid' },
    'classes/c601/public/roster': {
      className: '601', arcade: { enabled: true, price: 100, prices: { cards: 0 }, off: { cards: false }, cards: { single: 5, ten: 45 } },
      students: [{ id: 's1', name: '小明' }, { id: 's2', name: '小華' }]
    },
    'classes/c601/mine/s1': { currentPoints: 100, cardSeq: 0, inventory: [] },
    'classes/c601/mine/s2': { currentPoints: 3, cardSeq: 0, inventory: [] },
    purchases: []
  });
}

async function outbound(req) {
  const url = new URL(req.url);
  if (url.hostname === 'www.googleapis.com')
    return Response.json({ keys: [pub] }, { headers: { 'cache-control': 'max-age=3600' } });
  if (url.hostname !== 'firestore.googleapis.com') return new Response('blocked', { status: 599 });
  fsReads++;
  const auth = req.headers.get('authorization') || '';
  if (!auth.startsWith('Bearer ')) return new Response('', { status: 401 });
  const path = decodeURIComponent(url.pathname.split('/documents/')[1] || '');
  if (path.endsWith(':runQuery')) {
    const body = await req.json();
    const where = body.structuredQuery.where;
    const filters = where.compositeFilter ? where.compositeFilter.filters : [where];
    const rows = fsDocs.purchases.filter(p => filters.every(f => p[f.fieldFilter.field.fieldPath] === f.fieldFilter.value.stringValue));
    return Response.json(rows.length ? rows.map(r => ({ document: { fields: enc(r).mapValue.fields } })) : [{ readTime: 'x' }]);
  }
  const doc = fsDocs[path];
  if (!doc) return new Response('{}', { status: 404 });
  const mask = url.searchParams.getAll('mask.fieldPaths');
  const pick = mask.length ? Object.fromEntries(Object.entries(doc).filter(([k]) => mask.includes(k))) : doc;
  return Response.json({ name: path, fields: enc(pick).mapValue.fields });
}

/* 抽卡的日期要落在卡包開放的時間：把 START 設成這個月，讓第 1 包開著 */
const thisMonth = (() => { const d = new Date(Date.now() + 8 * 3600e3); return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`; })();

const mf = new Miniflare({
  modules: true,
  scriptPath: here('../src/index.js'),
  modulesRules: [{ type: 'ESModule', include: ['**/*.js'] }],
  compatibilityDate: '2026-07-01',
  d1Databases: ['DB'],
  r2Buckets: ['ART'],
  bindings: { FIREBASE_PROJECTS: PROJECT, ALLOWED_ORIGINS: 'https://znxuyz.github.io', START: thisMonth, READY_PACKS: 'Y1-01' },
  outboundService: outbound
});
const db = await mf.getD1Database('DB');
const art = await mf.getR2Bucket('ART');
for (const k of ['001', '027', '027b', 'X', 'Xb']) await art.put(`art/Y1-01/${k}.webp`, 'img-' + k, { httpMetadata: { contentType: 'image/webp' } });
await art.put('packs/Y1-01.json', JSON.stringify({ name: '生肖瑞獸', ver: 2, cards: {
  '001': { tier: 'N', name: '靈鼠' }, '027': { tier: 'SSR', name: '天河競渡' }, X: { tier: 'H', name: '錯過的貓', zh: '秘密' } } }));
for (const f of readdirSync(here('../migrations')).sort()) {
  const schema = readFileSync(here('../migrations/' + f), 'utf8')
    .split('\n').filter(l => !l.trim().startsWith('--')).join('\n');
  for (const stmt of schema.split(';').map(s => s.trim()).filter(Boolean)) await db.prepare(stmt).run();
}

async function call(method, path, tok, body) {
  const r = await mf.dispatchFetch('http://cards.test' + path, {
    method,
    headers: { origin: 'https://znxuyz.github.io', ...(tok ? { authorization: 'Bearer ' + tok } : {}),
      ...(body ? { 'content-type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined
  });
  return { status: r.status, body: await r.json(), headers: r.headers };
}

test.after(() => mf.dispose());

test('沒登入、亂簽的憑證都會被擋', async () => {
  resetFs();
  let r = await call('GET', '/v1/state?classId=c601');
  assert.equal(r.status, 401);
  const good = await token('kid-uid', 'kid@school.tw');
  const forged = good.slice(0, good.lastIndexOf('.') + 1) + b64u(Buffer.alloc(256, 1));
  r = await call('GET', '/v1/state?classId=c601', forged);
  assert.equal(r.status, 401);
  const other = await token('kid-uid', 'kid@school.tw', { aud: 'someone-else', iss: 'https://securetoken.google.com/someone-else' });
  r = await call('GET', '/v1/state?classId=c601', other);
  assert.equal(r.status, 401);
});

test('CORS 只開給學園的網址', async () => {
  const ok = await mf.dispatchFetch('http://cards.test/v1/draw', { method: 'OPTIONS', headers: { origin: 'https://znxuyz.github.io' } });
  assert.equal(ok.headers.get('access-control-allow-origin'), 'https://znxuyz.github.io');
  const bad = await mf.dispatchFetch('http://cards.test/v1/draw', { method: 'OPTIONS', headers: { origin: 'https://evil.example' } });
  assert.equal(bad.headers.get('access-control-allow-origin'), null);
});

test('不在名單上的帳號不能玩', async () => {
  resetFs();
  const r = await call('GET', '/v1/state?classId=c601', await token('x', 'stranger@school.tw'));
  assert.equal(r.status, 403);
  assert.equal(r.body.error, 'not_in_class');
});

test('狀態：點數、卡包、手上的卡', async () => {
  resetFs();
  const r = await call('GET', '/v1/state?classId=c601', await token('kid-uid', 'kid@school.tw'));
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.student.id, 's1');
  assert.equal(r.body.balance, 100);
  assert.deepEqual(r.body.cfg, { open: true, unlocked: true, unlockPrice: 0, single: 5, ten: 45 });
  assert.deepEqual(r.body.packs.map(p => p.code), ['Y1-01']);
  assert.deepEqual(r.body.owned, []);
});

test('抽卡：扣點、發卡、記帳，十連有史詩以上', async () => {
  resetFs();
  const tok = await token('kid-uid', 'kid@school.tw');
  let r = await call('POST', '/v1/draw', tok, { classId: 'c601', pack: 'Y1-01', count: 10 });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.cards.length, 10);
  assert.equal(r.body.cost, 45);
  assert.equal(r.body.balance, 55);
  assert.ok(r.body.cards.some(c => ['SR', 'SSR', 'UR'].includes(c.tier)));
  assert.ok(r.body.cards.every(c => c.code.startsWith('Y1-01-')));

  r = await call('POST', '/v1/draw', tok, { classId: 'c601', pack: 'Y1-01', count: 1 });
  assert.equal(r.body.balance, 50);

  const st = await call('GET', '/v1/state?classId=c601', tok);
  assert.equal(st.body.balance, 50);
  assert.equal(st.body.owned.reduce((a, o) => a + o.count, 0), 11);
  const led = await db.prepare("SELECT seq, delta, reason FROM ledger WHERE sid='s1' ORDER BY seq").all();
  assert.deepEqual(led.results.map(x => [x.seq, x.delta, x.reason]), [[1, -45, 'draw10'], [2, -5, 'draw1']]);
});

test('點數不夠、卡包沒開、抽的張數不對都會被擋', async () => {
  resetFs();
  const tok = await token('other-uid', 'other@school.tw');   // 只有 3 點
  let r = await call('POST', '/v1/draw', tok, { classId: 'c601', pack: 'Y1-01', count: 1 });
  assert.equal(r.status, 402);
  r = await call('POST', '/v1/draw', tok, { classId: 'c601', pack: 'Y1-02', count: 1 });
  assert.equal(r.body.error, 'pack_closed');
  r = await call('POST', '/v1/draw', tok, { classId: 'c601', pack: 'Y1-01', count: 5 });
  assert.equal(r.body.error, 'bad_count');
});

test('等老師處理的兌換會先從可用積分扣掉', async () => {
  resetFs();
  fsDocs['classes/c601/mine/s2'].currentPoints = 10;
  fsDocs.purchases.push({ uid: 'other-uid', status: 'pending', itemId: 'eraser', requestedPrice: 6, currency: 'points' });
  const tok = await token('other-uid', 'other@school.tw');
  const r = await call('POST', '/v1/draw', tok, { classId: 'c601', pack: 'Y1-01', count: 1 });
  assert.equal(r.status, 402);   // 10 - 6 = 4，不夠 5
});

test('維護中、還沒開啟都不能抽', async () => {
  resetFs();
  fsDocs['classes/c601/public/roster'].arcade.off = {};          // 老師還沒在功能開關打開(預設關)
  const tok0 = await token('kid-uid', 'kid@school.tw');
  assert.equal((await call('POST', '/v1/draw', tok0, { classId: 'c601', pack: 'Y1-01', count: 1 })).body.error, 'maintenance');
  const tok = await token('kid-uid', 'kid@school.tw');
  fsDocs['classes/c601/public/roster'].arcade.off = { cards: true };
  let r = await call('POST', '/v1/draw', tok, { classId: 'c601', pack: 'Y1-01', count: 1 });
  assert.equal(r.body.error, 'maintenance');
  fsDocs['classes/c601/public/roster'].arcade.off = { cards: false };
  fsDocs['classes/c601/public/roster'].arcade.prices = { cards: 80 };
  r = await call('POST', '/v1/draw', tok, { classId: 'c601', pack: 'Y1-01', count: 1 });
  assert.equal(r.body.error, 'locked');
  fsDocs['classes/c601/mine/s1'].inventory = ['arcade_game_cards'];
  r = await call('POST', '/v1/draw', tok, { classId: 'c601', pack: 'Y1-01', count: 1 });
  assert.equal(r.status, 200);
});

test('同時按很多次：點數不會被花兩次', async () => {
  resetFs();
  await db.prepare('DELETE FROM ledger').run();
  fsDocs['classes/c601/mine/s1'].currentPoints = 20;   // 只夠 4 次單抽
  const tok = await token('kid-uid', 'kid@school.tw');
  const rs = await Promise.all(Array.from({ length: 8 }, () =>
    call('POST', '/v1/draw', tok, { classId: 'c601', pack: 'Y1-01', count: 1 })));
  const ok = rs.filter(r => r.status === 200).length;
  assert.ok(ok <= 4, `最多成功 4 次，實際 ${ok}`);
  const sum = await db.prepare("SELECT SUM(delta) AS s FROM ledger WHERE sid='s1'").first();
  assert.ok(-sum.s <= 20);
  assert.equal(-sum.s, ok * 5);
});

test('老師入帳：只有導師拿得到，入帳過的不會再算一次', async () => {
  resetFs();
  await db.prepare('DELETE FROM ledger').run();
  const kid = await token('kid-uid', 'kid@school.tw');
  await call('POST', '/v1/draw', kid, { classId: 'c601', pack: 'Y1-01', count: 10 });
  await call('POST', '/v1/draw', kid, { classId: 'c601', pack: 'Y1-01', count: 1 });

  let r = await call('POST', '/v1/teacher/ledger', kid, { classId: 'c601', seqs: { s1: 0 } });
  assert.equal(r.status, 403);

  const teacher = await token('teacher-uid', 'teacher@school.tw');
  r = await call('POST', '/v1/teacher/ledger', teacher, { classId: 'c601', seqs: { s1: 0, s2: 0 } });
  assert.equal(r.status, 200);
  assert.deepEqual(r.body.students, { s1: { sum: -50, last: 2, count: 2, drawn: 50 } });

  // 老師入帳：currentPoints 100 → 50，cardSeq → 2。學生看到的點數不變。
  fsDocs['classes/c601/mine/s1'].currentPoints = 50;
  fsDocs['classes/c601/mine/s1'].cardSeq = 2;
  r = await call('POST', '/v1/teacher/ledger', teacher, { classId: 'c601', seqs: { s1: 2 } });
  assert.deepEqual(r.body.students, {});
  const st = await call('GET', '/v1/state?classId=c601', kid);
  assert.equal(st.body.balance, 50);
});

test('卡圖：一般卡登入就看得到，第二型態與隱藏卡要先擁有', async () => {
  resetFs();
  await db.prepare('DELETE FROM owned').run();
  const tok = await token('kid-uid', 'kid@school.tw');
  const get = async p => {
    const r = await mf.dispatchFetch('http://cards.test' + p, { headers: { authorization: 'Bearer ' + tok, origin: 'https://znxuyz.github.io' } });
    return { status: r.status, text: await r.text(), cc: r.headers.get('cache-control'), cors: r.headers.get('access-control-allow-origin') };
  };
  let r = await get('/v1/art/Y1-01/001');
  assert.equal(r.status, 200); assert.equal(r.text, 'img-001');
  assert.match(r.cc, /private/); assert.equal(r.cors, 'https://znxuyz.github.io');
  assert.equal((await mf.dispatchFetch('http://cards.test/v1/art/Y1-01/001')).status, 401);
  assert.equal((await get('/v1/art/Y1-01/001b')).status, 404);          // 普通卡沒有第二型態
  assert.equal((await get('/v1/art/Y1-01/002')).status, 404);           // 圖還沒放上去
  assert.equal((await get('/v1/art/Y1-01/027b?classId=c601')).status, 403);
  assert.equal((await get('/v1/art/Y1-01/X?classId=c601')).status, 403);
  assert.equal((await get('/v1/art/Y1-01/X')).status, 400);              // 沒說是哪一班
  await db.prepare("INSERT INTO owned (ckey, sid, card, count, locked, first_at) VALUES (?, 's1', 'Y1-01-027', 1, 0, 0), (?, 's1', 'Y1-01-X', 1, 0, 0)")
    .bind(PROJECT + '/c601', PROJECT + '/c601').run();
  r = await get('/v1/art/Y1-01/027b?classId=c601');
  assert.equal(r.status, 200); assert.equal(r.text, 'img-027b');
  assert.equal((await get('/v1/art/Y1-01/Xb?classId=c601')).text, 'img-Xb');
});

test('卡包總覽：導師不用擁有就看得到第二型態、隱藏卡和時程；學生不行', async () => {
  resetFs();
  await db.prepare('DELETE FROM owned').run();
  const kid = await token('kid-uid', 'kid@school.tw'), teacher = await token('teacher-uid', 'teacher@school.tw');
  const get = async (p, tok) => {
    const r = await mf.dispatchFetch('http://cards.test' + p, { headers: { authorization: 'Bearer ' + tok } });
    return { status: r.status, text: await r.text() };
  };
  assert.equal((await get('/v1/art/Y1-01/027b?as=teacher&classId=c601', kid)).status, 403);   // 學生冒充導師
  assert.equal((await get('/v1/art/Y1-01/Xb?as=teacher&classId=c601', teacher)).text, 'img-Xb');
  assert.equal((await get('/v1/art/Y1-01/027b?as=teacher&classId=c601', teacher)).text, 'img-027b');
  assert.equal((await get('/v1/art/Y1-01/X?as=teacher&classId=c602', teacher)).status, 403); // 不是那一班的導師
  let r = await call('GET', '/v1/pack/Y1-01?as=teacher&classId=c601', teacher);
  assert.equal(r.body.cards.X.name, '錯過的貓');
  r = await call('GET', '/v1/pack/Y1-01?as=teacher&classId=c601', kid);
  assert.equal(r.status, 403);
  r = await call('GET', '/v1/teacher/packs?classId=c601', teacher);
  assert.equal(r.status, 200);
  assert.equal(r.body.packs.length, 24);
  assert.equal(r.body.packs[0].code, 'Y1-01');
  assert.equal((await call('GET', '/v1/teacher/packs?classId=c601', kid)).status, 403);
});

test('卡包資料：隱藏卡的名字要擁有才給', async () => {
  resetFs();
  await db.prepare('DELETE FROM owned').run();
  const kid = await token('kid-uid', 'kid@school.tw');
  let r = await call('GET', '/v1/pack/Y1-01?classId=c601', kid);
  assert.equal(r.status, 200);
  assert.equal(r.body.name, '生肖瑞獸');
  assert.equal(r.body.cards['001'].name, '靈鼠');
  assert.equal(r.body.cards.X.name, '？？？');
  assert.ok(!JSON.stringify(r.body).includes('錯過的貓'));
  await db.prepare("INSERT INTO owned (ckey, sid, card, count, locked, first_at) VALUES (?, 's1', 'Y1-01-X', 1, 0, 0)")
    .bind(PROJECT + '/c601').run();
  r = await call('GET', '/v1/pack/Y1-01?classId=c601', kid);
  assert.equal(r.body.cards.X.name, '錯過的貓');
  r = await call('GET', '/v1/pack/Y1-02', kid);
  assert.equal(r.status, 404);
});

/* ================= 卡牌商店 ================= */
const CK = PROJECT + '/c601', CK2 = PROJECT + '/c602';
async function give(ckey, sid, card, n) {
  await db.prepare('INSERT INTO owned (ckey, sid, card, count, locked, first_at) VALUES (?,?,?,?,0,0) '
    + 'ON CONFLICT (ckey, sid, card) DO UPDATE SET count = excluded.count, locked = 0').bind(ckey, sid, card, n).run();
}
const ownedRow = (ckey, sid, card) => db.prepare('SELECT count, locked FROM owned WHERE ckey=? AND sid=? AND card=?').bind(ckey, sid, card).first();
async function cleanMarket() {
  resetFs();
  for (const t of ['owned', 'ledger', 'sales', 'trades', 'deals', 'auctions', 'bids']) await db.prepare('DELETE FROM ' + t).run();
}

test('收購：照固定價收，加進可用積分，留下紀錄', async () => {
  await cleanMarket();
  const kid = await token('kid-uid', 'kid@school.tw');
  await give(CK, 's1', 'Y1-01-027', 2);
  let r = await call('POST', '/v1/buyback', kid, { classId: 'c601', card: 'Y1-01-027', n: 1 });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.gain, 8);
  assert.equal(r.body.balance, 108);
  assert.deepEqual(await ownedRow(CK, 's1', 'Y1-01-027'), { count: 1, locked: 0 });
  r = await call('POST', '/v1/buyback', kid, { classId: 'c601', card: 'Y1-01-027', n: 2 });
  assert.equal(r.status, 409);                       // 只剩一張
  const d = await db.prepare("SELECT kind, price FROM deals").all();
  assert.deepEqual(d.results, [{ kind: 'buyback', price: 8 }]);
  const st = await call('GET', '/v1/state?classId=c601', kid);
  assert.equal(st.body.balance, 108);
  assert.equal(st.body.shop.buyback.UR, 20);
});

test('紀錄:只看得到自己的抽卡與交易,新的在前', async () => {
  await cleanMarket();
  await db.prepare('DELETE FROM pulls').run();
  const kid = await token('kid-uid', 'kid@school.tw');
  await call('POST', '/v1/draw', kid, { classId: 'c601', pack: 'Y1-01', count: 1 });
  await call('POST', '/v1/draw', kid, { classId: 'c601', pack: 'Y1-01', count: 10 });
  await give(CK, 's1', 'Y1-01-001', 2);
  await call('POST', '/v1/buyback', kid, { classId: 'c601', card: 'Y1-01-001', n: 1 });
  const r = await call('GET', '/v1/history?classId=c601', kid);
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual(r.body.pulls.map(p => p.cards.length), [10, 1]);
  assert.equal(r.body.pulls[0].cost, 45);
  assert.ok(r.body.pulls[0].cards.every(c => c.startsWith('Y1-01-')));
  assert.equal(r.body.deals.length, 1);
  assert.equal(r.body.deals[0].kind, 'buyback');
  assert.equal(r.body.deals[0].side, 'a');
  const bad = await call('GET', '/v1/history?classId=c601');
  assert.equal(bad.status, 401);
});

test('販售：價錢範圍、神話與隱藏不能定價、最多三張、上架中的卡鎖住', async () => {
  await cleanMarket();
  const kid = await token('kid-uid', 'kid@school.tw');
  await give(CK, 's1', 'Y1-01-001', 5);
  await give(CK, 's1', 'Y1-01-030', 1);
  const sell = (card, price) => call('POST', '/v1/sale', kid, { classId: 'c601', card, price });
  assert.equal((await sell('Y1-01-001', 4)).body.error, 'bad_price');     // 普通 1～3
  assert.equal((await sell('Y1-01-001', 0)).body.error, 'bad_price');
  assert.equal((await sell('Y1-01-030', 30)).body.error, 'no_fixed_price');
  for (let i = 0; i < 3; i++) assert.equal((await sell('Y1-01-001', 2)).status, 200);
  assert.equal((await sell('Y1-01-001', 2)).status, 409);                 // 第四張
  assert.deepEqual(await ownedRow(CK, 's1', 'Y1-01-001'), { count: 5, locked: 3 });
  // 鎖住的不能收購
  assert.equal((await call('POST', '/v1/buyback', kid, { classId: 'c601', card: 'Y1-01-001', n: 3 })).status, 409);
  const st = await call('GET', '/v1/state?classId=c601', kid);
  assert.equal(st.body.listings.sales.length, 3);
  // 下架:解鎖
  const id = st.body.listings.sales[0].id;
  assert.equal((await call('POST', '/v1/sale/cancel', kid, { classId: 'c601', id })).status, 200);
  assert.equal((await call('POST', '/v1/sale/cancel', kid, { classId: 'c601', id })).status, 409);
  assert.deepEqual(await ownedRow(CK, 's1', 'Y1-01-001'), { count: 5, locked: 2 });
});

test('販售：跨班買賣，點數各記各的帳，同時兩個人買只有一個成交', async () => {
  await cleanMarket();
  const kid = await token('kid-uid', 'kid@school.tw');       // 601 s1,100 點
  const far = await token('far-uid', 'far@school.tw');       // 602 s9,50 點
  const other = await token('other-uid', 'other@school.tw'); // 601 s2,3 點
  await give(CK2, 's9', 'Y1-01-027', 1);
  let r = await call('POST', '/v1/sale', far, { classId: 'c602', card: 'Y1-01-027', price: 20 });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const id = r.body.id;
  const list = await call('GET', '/v1/market?classId=c601&kind=sale', kid);
  assert.equal(list.body.list.length, 1);
  assert.deepEqual(list.body.list[0].seller, { name: '小美', className: '602' });
  assert.equal(list.body.list[0].mine, false);
  assert.equal((await call('POST', '/v1/sale/buy', far, { classId: 'c602', id })).body.error, 'own');
  assert.equal((await call('POST', '/v1/sale/buy', other, { classId: 'c601', id })).status, 402);

  fsDocs['classes/c601/mine/s2'].currentPoints = 100;
  const both = await Promise.all([
    call('POST', '/v1/sale/buy', kid, { classId: 'c601', id }),
    call('POST', '/v1/sale/buy', other, { classId: 'c601', id })
  ]);
  assert.equal(both.filter(x => x.status === 200).length, 1, JSON.stringify(both.map(x => x.body)));
  const winner = both[0].status === 200 ? 's1' : 's2';
  assert.equal((await ownedRow(CK, winner, 'Y1-01-027')).count, 1);
  assert.deepEqual(await ownedRow(CK2, 's9', 'Y1-01-027'), { count: 0, locked: 0 });
  const led = await db.prepare('SELECT ckey, sid, delta, reason FROM ledger ORDER BY ckey').all();
  assert.deepEqual(led.results.map(x => [x.ckey, x.sid, x.delta, x.reason]),
    [[CK, winner, -20, 'buy'], [CK2, 's9', 20, 'sold']]);
  // 賣家那一班的老師拿得到這筆
  const teacher2 = await token('teacher-uid', 'teacher@school.tw');
  fsDocs['classes/c602'] = { teacherUid: 'teacher-uid' };
  r = await call('POST', '/v1/teacher/ledger', teacher2, { classId: 'c602', seqs: { s9: 0 } });
  assert.deepEqual(r.body.students.s9, { sum: 20, last: 1, count: 1, drawn: 0 });
});

test('交換：一人一筆、直接換、差兩級以上要確認、同時換只有一個成交', async () => {
  await cleanMarket();
  const kid = await token('kid-uid', 'kid@school.tw');
  const far = await token('far-uid', 'far@school.tw');
  const other = await token('other-uid', 'other@school.tw');
  await give(CK, 's1', 'Y1-01-027', 1);                         // 傳說
  let r = await call('POST', '/v1/trade', kid, { classId: 'c601', card: 'Y1-01-027', wants: ['Y1-01-001', 'Y1-01-022'] });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const id = r.body.id;
  await give(CK, 's1', 'Y1-01-028', 1);
  assert.equal((await call('POST', '/v1/trade', kid, { classId: 'c601', card: 'Y1-01-028', wants: ['Y1-01-002'] })).status, 409);
  assert.equal((await call('POST', '/v1/trade', kid, { classId: 'c601', card: 'Y1-01-028', wants: [] })).body.error, 'bad_wants');

  await give(CK2, 's9', 'Y1-01-001', 1);
  await give(CK, 's2', 'Y1-01-022', 1);
  assert.equal((await call('POST', '/v1/trade/accept', far, { classId: 'c602', id, give: 'Y1-01-005' })).body.error, 'bad_give');
  // 普通換傳說:差三級,要先確認
  r = await call('POST', '/v1/trade/accept', far, { classId: 'c602', id, give: 'Y1-01-001' });
  assert.equal(r.body.error, 'confirm');
  assert.match(r.body.message, /確定/);
  const both = await Promise.all([
    call('POST', '/v1/trade/accept', far, { classId: 'c602', id, give: 'Y1-01-001', confirm: true }),
    call('POST', '/v1/trade/accept', other, { classId: 'c601', id, give: 'Y1-01-022' })     // 史詩:差一級,不用確認
  ]);
  assert.equal(both.filter(x => x.status === 200).length, 1, JSON.stringify(both.map(x => x.body)));
  const farWon = both[0].status === 200;
  const [tk, ts, gave] = farWon ? [CK2, 's9', 'Y1-01-001'] : [CK, 's2', 'Y1-01-022'];
  assert.deepEqual(await ownedRow(CK, 's1', 'Y1-01-027'), { count: 0, locked: 0 });
  assert.equal((await ownedRow(CK, 's1', gave)).count, 1);
  assert.equal((await ownedRow(tk, ts, 'Y1-01-027')).count, 1);
  assert.equal((await ownedRow(tk, ts, gave)).count, 0);
  const loser = farWon ? [CK, 's2', 'Y1-01-022'] : [CK2, 's9', 'Y1-01-001'];
  assert.equal((await ownedRow(...loser)).count, 1);           // 沒換到的人卡還在
});

test('上架超過 7 天自動下架、卡解鎖', async () => {
  await cleanMarket();
  const kid = await token('kid-uid', 'kid@school.tw');
  await give(CK, 's1', 'Y1-01-013', 2);
  await call('POST', '/v1/sale', kid, { classId: 'c601', card: 'Y1-01-013', price: 2 });
  await call('POST', '/v1/trade', kid, { classId: 'c601', card: 'Y1-01-013', wants: ['Y1-01-014'] });
  assert.deepEqual(await ownedRow(CK, 's1', 'Y1-01-013'), { count: 2, locked: 2 });
  await db.prepare('UPDATE sales SET created_at = created_at - 8 * 86400000').run();
  await db.prepare('UPDATE trades SET created_at = created_at - 8 * 86400000').run();
  const list = await call('GET', '/v1/market?classId=c601&kind=sale', kid);
  assert.equal(list.body.list.length, 0);
  const st = await call('GET', '/v1/state?classId=c601', kid);
  assert.equal(st.body.listings.sales.length + st.body.listings.trades.length, 0);
  assert.deepEqual(await ownedRow(CK, 's1', 'Y1-01-013'), { count: 2, locked: 0 });
});

/* ================= 拍賣 ================= */
const balance = async (tok, cid) => (await call('GET', '/v1/state?classId=' + cid, tok)).body.balance;

test('拍賣：只收神話與隱藏、起標價、出價凍結點數、被超過退回、不能自己出價、有人出價不能下架', async () => {
  await cleanMarket();
  const kid = await token('kid-uid', 'kid@school.tw');       // 601 s1,100 點
  const far = await token('far-uid', 'far@school.tw');       // 602 s9,50 點
  const other = await token('other-uid', 'other@school.tw'); // 601 s2,3 點
  await give(CK, 's1', 'Y1-01-030', 1);
  await give(CK, 's1', 'Y1-01-027', 1);
  const auc = (card, start) => call('POST', '/v1/auction', kid, { classId: 'c601', card, start });
  assert.equal((await auc('Y1-01-027', 30)).body.error, 'not_auction');
  assert.equal((await auc('Y1-01-030', 19)).body.error, 'bad_price');      // 神話起標至少 20
  let r = await auc('Y1-01-030', 20);
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const id = r.body.id;
  assert.deepEqual(await ownedRow(CK, 's1', 'Y1-01-030'), { count: 1, locked: 1 });
  assert.equal((await auc('Y1-01-030', 20)).status, 409);                  // 只有一張

  const bid = (tok, cid, amount) => call('POST', '/v1/auction/bid', tok, { classId: cid, id, amount });
  assert.equal((await bid(kid, 'c601', 30)).body.error, 'own');
  assert.equal((await bid(far, 'c602', 19)).body.error, 'too_low');
  assert.equal((await bid(other, 'c601', 20)).status, 402);                // 只有 3 點
  r = await bid(far, 'c602', 25);
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(await balance(far, 'c602'), 25);                            // 凍結 25
  assert.equal((await bid(far, 'c602', 30)).body.error, 'already_top');
  assert.equal((await call('POST', '/v1/auction/cancel', kid, { classId: 'c601', id })).body.error, 'has_bids');

  fsDocs['classes/c601/mine/s2'].currentPoints = 100;
  assert.equal((await bid(other, 'c601', 25)).body.error, 'too_low');
  r = await bid(other, 'c601', 26);
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(await balance(far, 'c602'), 50);                            // 被超過,退回
  assert.equal(await balance(other, 'c601'), 74);

  const list = await call('GET', '/v1/market?classId=c602&kind=auction', far);
  assert.equal(list.body.list.length, 1);
  assert.equal(list.body.list[0].topBid, 26);
  assert.equal(list.body.list[0].minBid, 27);
  assert.equal(list.body.list[0].seller.className, '601');
  const st = await call('GET', '/v1/state?classId=c601', other);
  assert.equal(st.body.listings.bidding.length, 1);
  assert.equal(st.body.listings.frozen, 26);
  const farSt = await call('GET', '/v1/state?classId=c602', far);
  assert.equal(farSt.body.listings.bidding[0].myTop, false);               // 被超過的也看得到
  assert.equal((await call('GET', '/v1/state?classId=c601', kid)).body.listings.auctions.length, 1);
});

test('拍賣：同時出價只有一個成功；最後 10 分鐘出價會延長', async () => {
  await cleanMarket();
  const kid = await token('kid-uid', 'kid@school.tw');
  const far = await token('far-uid', 'far@school.tw');
  const other = await token('other-uid', 'other@school.tw');
  fsDocs['classes/c601/mine/s2'].currentPoints = 100;
  await give(CK, 's1', 'Y1-01-030', 1);
  const id = (await call('POST', '/v1/auction', kid, { classId: 'c601', card: 'Y1-01-030', start: 20 })).body.id;
  const both = await Promise.all([
    call('POST', '/v1/auction/bid', far, { classId: 'c602', id, amount: 20 }),
    call('POST', '/v1/auction/bid', other, { classId: 'c601', id, amount: 20 })
  ]);
  assert.equal(both.filter(x => x.status === 200).length, 1, JSON.stringify(both.map(x => x.body)));
  const led = await db.prepare("SELECT COUNT(*) AS n FROM ledger WHERE reason='bid_hold'").first();
  assert.equal(led.n, 1);

  const soon = Date.now() + 3 * 60 * 1000;
  await db.prepare('UPDATE auctions SET ends_at=? WHERE id=?').bind(soon, id).run();
  const [tok, cid] = both[0].status === 200 ? [other, 'c601'] : [far, 'c602'];
  const r = await call('POST', '/v1/auction/bid', tok, { classId: cid, id, amount: 21 });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.extended, true);
  assert.ok(r.body.endsAt >= Date.now() + 9 * 60 * 1000);
});

test('拍賣結算：有人出價 → 卡給得標者、點數給賣家；沒人出價 → 卡回來', async () => {
  await cleanMarket();
  const kid = await token('kid-uid', 'kid@school.tw');
  const far = await token('far-uid', 'far@school.tw');
  await give(CK, 's1', 'Y1-01-030', 1);
  await give(CK, 's1', 'Y1-01-X', 1);
  const sold = (await call('POST', '/v1/auction', kid, { classId: 'c601', card: 'Y1-01-030', start: 20 })).body.id;
  const unsold = (await call('POST', '/v1/auction', kid, { classId: 'c601', card: 'Y1-01-X', start: 30 })).body.id;
  assert.equal((await call('POST', '/v1/auction/bid', far, { classId: 'c602', id: sold, amount: 40 })).status, 200);
  await db.prepare('UPDATE auctions SET ends_at = ?').bind(Date.now() - 1000).run();
  // 時間到之後不能再出價
  assert.equal((await call('POST', '/v1/auction/bid', far, { classId: 'c602', id: unsold, amount: 30 })).status, 409);

  const st = await call('GET', '/v1/state?classId=c601', kid);            // 有人來逛時順手結算
  assert.equal(st.body.balance, 140);
  assert.equal(st.body.listings.auctions.length, 0);
  assert.deepEqual(await ownedRow(CK, 's1', 'Y1-01-030'), { count: 0, locked: 0 });
  assert.deepEqual(await ownedRow(CK, 's1', 'Y1-01-X'), { count: 1, locked: 0 });
  assert.equal((await ownedRow(CK2, 's9', 'Y1-01-030')).count, 1);
  assert.equal(await balance(far, 'c602'), 10);
  const rows = await db.prepare('SELECT id, status FROM auctions ORDER BY status').all();
  assert.deepEqual(rows.results.map(r => r.status), ['sold', 'unsold']);
  const d = await db.prepare("SELECT kind, price FROM deals").all();
  assert.deepEqual(d.results, [{ kind: 'auction', price: 40 }]);
  // 再結算一次也不會重複發
  await call('GET', '/v1/market?classId=c601&kind=auction', kid);
  assert.equal(await balance(kid, 'c601'), 140);
});

/* ================= 老師：交易紀錄與撤銷 ================= */
test('老師交易紀錄：只看得到自己班有參與的、新的在前、可以往前翻、可以只看一位', async () => {
  await cleanMarket();
  const kid = await token('kid-uid', 'kid@school.tw');
  const far = await token('far-uid', 'far@school.tw');
  const teacher = await token('teacher-uid', 'teacher@school.tw');
  await give(CK, 's1', 'Y1-01-001', 5);
  await give(CK2, 's9', 'Y1-01-027', 1);
  for (let i = 0; i < 3; i++) await call('POST', '/v1/buyback', kid, { classId: 'c601', card: 'Y1-01-001', n: 1 });
  const sid = (await call('POST', '/v1/sale', far, { classId: 'c602', card: 'Y1-01-027', price: 20 })).body.id;
  assert.equal((await call('POST', '/v1/sale/buy', kid, { classId: 'c601', id: sid })).status, 200);
  await give(CK2, 's9', 'Y1-01-002', 2);
  await call('POST', '/v1/buyback', far, { classId: 'c602', card: 'Y1-01-002', n: 1 });   // 別班自己的,601 看不到

  assert.equal((await call('GET', '/v1/teacher/deals?classId=c601', kid)).status, 403);
  let r = await call('GET', '/v1/teacher/deals?classId=c601&limit=3', teacher);
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.list.length, 3);
  assert.equal(r.body.more, true);
  assert.equal(r.body.list[0].kind, 'sale');
  assert.deepEqual(r.body.list[0].a, { sid: 's9', name: '小美', className: '602', mine: false });
  assert.equal(r.body.list[0].b.mine, true);
  const last = r.body.list[2];
  r = await call('GET', `/v1/teacher/deals?classId=c601&limit=3&before=${last.at}&beforeId=${last.id}`, teacher);
  assert.equal(r.body.list.length, 1);
  assert.equal(r.body.more, false);
  r = await call('GET', '/v1/teacher/deals?classId=c601', teacher);
  assert.equal(r.body.list.length, 4);                                   // 預設 10 筆,這裡只有 4 筆
  r = await call('GET', '/v1/teacher/deals?classId=c601&kind=sale', teacher);
  assert.equal(r.body.list.length, 1);
  r = await call('GET', '/v1/teacher/deals?classId=c601&sid=s2', teacher);
  assert.equal(r.body.list.length, 0);
});

test('撤銷：卡與點數退回去、不能撤兩次、卡不在對方手上就撤不了', async () => {
  await cleanMarket();
  const kid = await token('kid-uid', 'kid@school.tw');
  const far = await token('far-uid', 'far@school.tw');
  const teacher = await token('teacher-uid', 'teacher@school.tw');
  await give(CK, 's1', 'Y1-01-001', 2);
  await give(CK2, 's9', 'Y1-01-027', 1);
  const bb = (await call('POST', '/v1/buyback', kid, { classId: 'c601', card: 'Y1-01-001', n: 2 })).body.id;
  const sid = (await call('POST', '/v1/sale', far, { classId: 'c602', card: 'Y1-01-027', price: 20 })).body.id;
  await call('POST', '/v1/sale/buy', kid, { classId: 'c601', id: sid });
  assert.equal(await balance(kid, 'c601'), 82);                          // 100 + 2 − 20

  assert.equal((await call('POST', '/v1/teacher/revoke', kid, { classId: 'c601', id: sid })).status, 403);
  let r = await call('POST', '/v1/teacher/revoke', teacher, { classId: 'c601', id: sid });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal((await ownedRow(CK, 's1', 'Y1-01-027')).count, 0);
  assert.equal((await ownedRow(CK2, 's9', 'Y1-01-027')).count, 1);
  assert.equal(await balance(kid, 'c601'), 102);
  assert.equal(await balance(far, 'c602'), 50);
  assert.equal((await call('POST', '/v1/teacher/revoke', teacher, { classId: 'c601', id: sid })).body.error, 'revoked');

  r = await call('POST', '/v1/teacher/revoke', teacher, { classId: 'c601', id: bb });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal((await ownedRow(CK, 's1', 'Y1-01-001')).count, 2);
  assert.equal(await balance(kid, 'c601'), 100);
  const list = await call('GET', '/v1/teacher/deals?classId=c601', teacher);
  assert.ok(list.body.list.every(d => d.revoked > 0));

  // 交換之後,換到的卡又上架了:撤不了,什麼都沒動
  await give(CK, 's1', 'Y1-01-022', 1);
  await give(CK2, 's9', 'Y1-01-023', 1);
  const tid = (await call('POST', '/v1/trade', kid, { classId: 'c601', card: 'Y1-01-022', wants: ['Y1-01-023'] })).body.id;
  assert.equal((await call('POST', '/v1/trade/accept', far, { classId: 'c602', id: tid, give: 'Y1-01-023' })).status, 200);
  await call('POST', '/v1/sale', far, { classId: 'c602', card: 'Y1-01-022', price: 6 });
  r = await call('POST', '/v1/teacher/revoke', teacher, { classId: 'c601', id: tid });
  assert.equal(r.status, 409);
  assert.match(r.body.message, /不在對方手上/);
  assert.equal((await ownedRow(CK, 's1', 'Y1-01-023')).count, 1);
  // 對方下架之後就撤得了;別班導師(c602)也可以撤
  const st = await call('GET', '/v1/state?classId=c602', far);
  await call('POST', '/v1/sale/cancel', far, { classId: 'c602', id: st.body.listings.sales[0].id });
  fsDocs['classes/c602'] = { teacherUid: 'teacher-uid' };
  r = await call('POST', '/v1/teacher/revoke', teacher, { classId: 'c602', id: tid });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual(await ownedRow(CK, 's1', 'Y1-01-022'), { count: 1, locked: 0 });
  assert.equal((await ownedRow(CK, 's1', 'Y1-01-023')).count, 0);
  assert.equal((await ownedRow(CK2, 's9', 'Y1-01-023')).count, 1);
});

/* ---------- 地下城全校排行榜(網站 3.16.0) ---------- */
test('全校排行榜:各班都看得到,名字和班級由伺服器從名冊查', async () => {
  resetFs();
  const kid = await token('kid-uid', 'kid@school.tw');
  const far = await token('far-uid', 'far@school.tw');
  let r = await call('POST', '/v1/arcade/board', kid,
    { classId: 'c601', total: 12, clean: 30, sch: { rune: { f: 12, h: 500 }, fake: { f: 9 } }, name: '冒名的人' });
  assert.equal(r.status, 200);
  r = await call('POST', '/v1/arcade/board', far, { classId: 'c602', total: 3, clean: 1, sch: { tarot: { f: 3, h: 80 } } });
  assert.equal(r.status, 200);
  r = await call('GET', '/v1/arcade/board?classId=c602', far);
  assert.equal(r.status, 200);
  const ming = r.body.rows.find(x => x.k === 'c601:s1');
  assert.equal(ming.n, '小明');            // 送來的「冒名的人」不算
  assert.equal(ming.cn, '601');
  assert.equal(ming.me, false);
  assert.deepEqual(ming.sch, { rune: { f: 12, h: 500 } });   // 不認得的流派丟掉
  assert.equal(r.body.rows.find(x => x.k === 'c602:s9').me, true);
  assert.ok(!JSON.stringify(r.body).includes(PROJECT));     // 不外流 Firebase 專案名
  /* 再送一次是更新,不是多一列 */
  await call('POST', '/v1/arcade/board', kid, { classId: 'c601', total: 13, clean: 31, sch: {} });
  r = await call('GET', '/v1/arcade/board?classId=c601', kid);
  assert.equal(r.body.rows.filter(x => x.k === 'c601:s1').length, 1);
  assert.equal(r.body.rows.find(x => x.k === 'c601:s1').total, 13);
});

test('全校排行榜:不在名單上、沒登入、數字不合理都擋', async () => {
  resetFs();
  let r = await call('GET', '/v1/arcade/board?classId=c601', await token('x', 'stranger@school.tw'));
  assert.equal(r.status, 403);
  r = await call('POST', '/v1/arcade/board', null, { classId: 'c601', total: 1 });
  assert.equal(r.status, 401);
  r = await call('POST', '/v1/arcade/board', await token('kid-uid', 'kid@school.tw'), { classId: 'c601', total: 999999 });
  assert.equal(r.status, 400);
  r = await call('POST', '/v1/arcade/board', await token('kid-uid', 'kid@school.tw'), { classId: 'c602', total: 1 });
  assert.equal(r.status, 403);            // 寫不進別班
});

/* ---------- 地下城流派數據(網站 3.35.0):伺服器整理全校合計 ---------- */
test('流派數據:各班送自己的,讀到的是全校合計,不到 5 人只給人數', async () => {
  resetFs();
  const one = { die: { 2: 1 }, clr: { 1: 1 }, wv: 4, wt: 40, clean: 2, hit: 100, dmg: { 'c:fehu': 30 }, rpick: { amber: 1 } };
  /* 5 位不同的學生(c601 s1~s3、c602 s9、s10),四位玩盧恩、一位只玩塔羅 */
  Object.assign(fsDocs, {
    'rosterIndex/k3@school.tw': { classes: { c601: { studentId: 's3' } } },
    'rosterIndex/k10@school.tw': { classes: { c602: { studentId: 's10' } } }
  });
  const who = [['kid-uid', 'kid@school.tw', 'c601'], ['other-uid', 'other@school.tw', 'c601'], ['k3', 'k3@school.tw', 'c601'],
    ['far-uid', 'far@school.tw', 'c602'], ['k10', 'k10@school.tw', 'c602']];
  for (let i = 0; i < who.length; i++) {
    const [uid, mail, cls] = who[i];
    const s = i === 4 ? { tarot: one } : { rune: one, tarot: one };
    const r = await call('POST', '/v1/arcade/stats', await token(uid, mail), { classId: cls, ep: 'ep-a', s });
    assert.equal(r.status, 200, JSON.stringify(r.body));
  }
  /* 同一個人再送一次是更新 */
  const kid = await token('kid-uid', 'kid@school.tw');
  await call('POST', '/v1/arcade/stats', kid, { classId: 'c601', ep: 'ep-a', s: { rune: one, tarot: one } });
  /* 別一期的不算進來 */
  await call('POST', '/v1/arcade/stats', kid, { classId: 'c601', ep: 'ep-old', s: { rune: { clr: { 1: 50 } } } });
  const r = await call('GET', '/v1/arcade/stats?classId=c602&ep=ep-a', await token('far-uid', 'far@school.tw'));
  assert.equal(r.status, 200);
  assert.equal(r.body.ep, 'ep-a');
  assert.equal(r.body.minN, 5);
  assert.deepEqual(r.body.s.rune, { n: 4 });                 // 4 人:只給人數
  assert.equal(r.body.s.tarot.n, 5);
  assert.equal(r.body.s.tarot.med, 2);
  assert.deepEqual(r.body.s.tarot.fl, [[1, 0, 5], [2, 1, 5]]);
  assert.deepEqual(r.body.s.tarot.sh, [['c:fehu', 1]]);
  assert.equal(r.body.total, 18);                             // 4 人 × 盧恩 2 次 + 5 人 × 塔羅 2 次
  const txt = JSON.stringify(r.body);
  assert.ok(!/s1|s9|小明|kid|PROJECT|demo-proj/.test(txt));  // 沒有名字、學號、專案名
});

test('流派數據:不在名單上、沒登入、數字不合理、寫別班都擋', async () => {
  resetFs();
  const kid = await token('kid-uid', 'kid@school.tw');
  let r = await call('GET', '/v1/arcade/stats?classId=c601&ep=ep-a', await token('x', 'stranger@school.tw'));
  assert.equal(r.status, 403);
  r = await call('POST', '/v1/arcade/stats', null, { classId: 'c601', ep: 'ep-a', s: {} });
  assert.equal(r.status, 401);
  r = await call('POST', '/v1/arcade/stats', kid, { classId: 'c601', ep: 'ep-a', s: { rune: { wv: 1e9 } } });
  assert.equal(r.status, 400);
  r = await call('POST', '/v1/arcade/stats', kid, { classId: 'c602', ep: 'ep-a', s: {} });
  assert.equal(r.status, 403);
  r = await call('GET', '/v1/arcade/stats?classId=c601&ep=', kid);
  assert.equal(r.status, 400);
  /* 3.42.3:一個人最多 12 期,再開新的期別就擋;已經有的期別照樣可以更新 */
  let okN = 0, blocked = 0;
  for (let i = 0; i < 14; i++) {
    r = await call('POST', '/v1/arcade/stats', kid, { classId: 'c601', ep: 'cap-' + i, s: {} });
    if (r.status === 200) okN++; else if (r.status === 429) blocked++;
  }
  assert.ok(okN <= 12 && blocked >= 2, `ok ${okN} blocked ${blocked}`);
  r = await call('POST', '/v1/arcade/stats', kid, { classId: 'c601', ep: 'cap-0', s: {} });
  assert.equal(r.status, 200);
});
