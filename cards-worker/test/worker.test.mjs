// 在 Miniflare（本機的 Cloudflare 模擬環境）裡跑整個伺服器。
// Google 的登入金鑰與 Firestore 都換成假的：自己產一把 RSA 金鑰簽登入憑證，
// Firestore 的回應由 fake 物件決定。
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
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
    'classes/c601': { teacherUid: 'teacher-uid' },
    'classes/c601/public/roster': {
      arcade: { enabled: true, price: 100, prices: { cards: 0 }, off: { cards: false }, cards: { single: 5, ten: 45 } },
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
const schema = readFileSync(here('../migrations/0001_init.sql'), 'utf8')
  .split('\n').filter(l => !l.trim().startsWith('--')).join('\n');
for (const stmt of schema.split(';').map(s => s.trim()).filter(Boolean)) await db.prepare(stmt).run();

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
