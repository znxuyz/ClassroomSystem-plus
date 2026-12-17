/* ============================================
   守護獸學園 · 卡牌收藏伺服器（Cloudflare Worker）
   ────────────────────────────────────────────
   抽卡、發卡、扣點都在這裡決定。學生的瀏覽器只送「我要抽」，
   亂數、保底、扣點、發卡都在伺服器上做，改前端沒有用。
   設計說明：docs/卡牌收藏/系統設計.md

   API（全部要附 Authorization: Bearer <Firebase ID token>）
     GET  /v1/state?classId=…          我的點數、開著的卡包、手上的卡、保底
     POST /v1/draw  {classId, pack, count}   抽 1 或 10 張
     POST /v1/teacher/ledger {classId, seqs}  老師：每位學生還沒入帳的加扣點
     GET  /v1/pack/Y1-01?classId=…     卡包的卡名（隱藏卡的名字要先擁有才給）
     GET  /v1/art/Y1-01/027[b]?classId=…&v=…   卡圖（第二型態與隱藏卡要先擁有）

   卡圖與卡包資料放在 R2（binding ART）：
     art/Y1-01/001.webp … 030.webp、027b.webp（第二型態）、X.webp、Xb.webp
     packs/Y1-01.json
============================================ */
import { verifyIdToken, AuthError } from './auth.js';
import { getDoc, queryEq, FsError } from './firestore.js';
import { openPacks, parseCard } from './packs.js';
import { pullMany, cryptoRng } from './gacha.js';

const IDENT_TTL = 6 * 3600 * 1000;
const CARD_GAME = 'cards';
const CARD_ITEM = 'arcade_game_' + CARD_GAME;

class HttpError extends Error {
  constructor(status, code, message) { super(message); this.status = status; this.code = code; }
}

function cors(req, env) {
  const origin = req.headers.get('origin');
  const allowed = (env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
  if (!origin || !(allowed.includes(origin) || allowed.includes('*'))) return {};
  return {
    'access-control-allow-origin': origin,
    'access-control-allow-headers': 'authorization, content-type',
    'access-control-allow-methods': 'GET, POST, OPTIONS',
    'access-control-max-age': '86400',
    vary: 'origin'
  };
}

const json = (body, status, headers) => new Response(JSON.stringify(body), {
  status: status || 200,
  headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers }
});

const list = s => (s || '').split(',').map(x => x.trim()).filter(Boolean);
const int = (v, lo, hi, d) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };

function checkClassId(id) {
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(id || '')) throw new HttpError(400, 'bad_class', '班級代號不對');
  return id;
}

async function login(req, env) {
  const h = req.headers.get('authorization') || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : '';
  if (!token) throw new HttpError(401, 'no_login', '請先登入');
  return verifyIdToken(token, list(env.FIREBASE_PROJECTS));
}

/* 這個帳號在這個班是幾號。查 rosterIndex（只有老師寫得進去），查過就快取 */
async function whoInClass(env, user, classId) {
  const now = Date.now();
  const row = await env.DB.prepare('SELECT sid, checked_at FROM ident WHERE project=? AND uid=? AND class_id=?')
    .bind(user.project, user.uid, classId).first();
  let sid = row && now - row.checked_at < IDENT_TTL ? row.sid : null;
  if (!sid) {
    if (!user.email) throw new HttpError(403, 'no_email', '這個帳號沒有信箱，認不出是哪位學生');
    const idx = await getDoc(user.project, 'rosterIndex/' + user.email, user.token);
    sid = idx && idx.classes && idx.classes[classId] && idx.classes[classId].studentId;
    if (!sid) throw new HttpError(403, 'not_in_class', '你不在這個班的名單上');
    sid = String(sid);
    await env.DB.prepare('INSERT INTO ident (project, uid, class_id, sid, checked_at) VALUES (?,?,?,?,?) '
      + 'ON CONFLICT (project, uid, class_id) DO UPDATE SET sid=excluded.sid, checked_at=excluded.checked_at')
      .bind(user.project, user.uid, classId, sid, now).run();
  }
  return { ckey: user.project + '/' + classId, project: user.project, classId, sid };
}

/* Firestore 那一側：班級設定、可用積分、入帳到第幾筆、還在等老師處理的兌換 */
async function firestoreSide(user, me) {
  const base = `classes/${me.classId}`;
  const [roster, mine, pend] = await Promise.all([
    getDoc(user.project, base + '/public/roster', user.token, ['arcade', 'features', 'students']),
    getDoc(user.project, base + '/mine/' + me.sid, user.token, ['currentPoints', 'cardSeq', 'inventory']),
    queryEq(user.project, base, 'purchases', { uid: user.uid, status: 'pending' }, user.token)
  ]);
  if (!roster || !mine) throw new HttpError(409, 'not_ready', '班級資料還沒準備好，請老師先打開一次系統');
  const pendPoints = pend.filter(p => p.currency !== 'star')
    .reduce((a, p) => a + (Number(p.requestedPrice) || 0), 0);
  return { roster, mine, pend, pendPoints };
}

/* 卡牌收藏在這個班開了沒、這位學生開啟了沒、抽卡多少錢 */
function cardCfg(fs) {
  const a = fs.roster.arcade || {};
  /* 卡牌收藏預設關著:老師在功能開關打開之後 off.cards 才會是 false */
  const open = !!a.enabled && !!a.off && a.off[CARD_GAME] === false;
  const raw = a.prices && a.prices[CARD_GAME] != null ? a.prices[CARD_GAME] : (a.price != null ? a.price : 100);
  const unlockPrice = Math.max(0, Number(raw) || 0);
  const inv = fs.mine.inventory || [];
  const unlocked = unlockPrice <= 0 || inv.includes(CARD_ITEM) || fs.pend.some(p => p.itemId === CARD_ITEM);
  const c = a.cards || {};
  return { open, unlocked, unlockPrice, single: int(c.single, 1, 1000, 5), ten: int(c.ten, 1, 10000, 45) };
}

/* 帳本那一側：最後一筆流水號、還沒入帳的加總 */
async function ledgerSide(env, me, cardSeq) {
  const r = await env.DB.prepare(
    'SELECT COALESCE(MAX(seq),0) AS last, COALESCE(SUM(CASE WHEN seq > ? THEN delta ELSE 0 END),0) AS unsynced '
    + 'FROM ledger WHERE ckey=? AND sid=?').bind(cardSeq, me.ckey, me.sid).first();
  return { last: r.last, unsynced: r.unsynced };
}

const balanceOf = (fs, led) => (Number(fs.mine.currentPoints) || 0) + led.unsynced - fs.pendPoints;

function packsNow(env, now) {
  return openPacks(now, env.START || '2027-01', list(env.READY_PACKS));
}

async function rememberName(env, me, fs) {
  const s = (fs.roster.students || []).find(x => String(x.id) === me.sid);
  if (!s) return;
  await env.DB.prepare('INSERT INTO players (ckey, sid, name, updated_at) VALUES (?,?,?,?) '
    + 'ON CONFLICT (ckey, sid) DO UPDATE SET name=excluded.name, updated_at=excluded.updated_at')
    .bind(me.ckey, me.sid, String(s.name || '').slice(0, 40), Date.now()).run();
}

/* ---------- GET /v1/state ---------- */
async function state(req, env, ctx) {
  const user = await login(req, env);
  const me = await whoInClass(env, user, checkClassId(new URL(req.url).searchParams.get('classId')));
  const fs = await firestoreSide(user, me);
  const led = await ledgerSide(env, me, Number(fs.mine.cardSeq) || 0);
  const [owned, pity] = await env.DB.batch([
    env.DB.prepare('SELECT card, count, locked FROM owned WHERE ckey=? AND sid=? AND count > 0').bind(me.ckey, me.sid),
    env.DB.prepare('SELECT pack, c10, c50, c120 FROM pity WHERE ckey=? AND sid=?').bind(me.ckey, me.sid)
  ]);
  ctx.waitUntil(rememberName(env, me, fs).catch(() => {}));
  return {
    student: { id: me.sid },
    balance: balanceOf(fs, led),
    /* 還沒被老師入帳的加扣點，與這是對著哪一個 cardSeq 算的 ——
       學生端拿來把商店、遊戲大廳顯示的可用積分一起扣掉 */
    unsynced: led.unsynced,
    cardSeq: Number(fs.mine.cardSeq) || 0,
    cfg: cardCfg(fs),
    packs: packsNow(env, Date.now()),
    owned: owned.results,
    pity: Object.fromEntries(pity.results.map(p => [p.pack, { c10: p.c10, c50: p.c50, c120: p.c120 }]))
  };
}

/* ---------- POST /v1/draw ---------- */
async function draw(req, env, rng) {
  const user = await login(req, env);
  const body = await req.json().catch(() => ({}));
  const me = await whoInClass(env, user, checkClassId(body.classId));
  const count = body.count === 10 ? 10 : body.count === 1 ? 1 : 0;
  if (!count) throw new HttpError(400, 'bad_count', '一次只能抽 1 張或 10 張');
  const now = Date.now();
  const pack = packsNow(env, now).find(p => p.code === body.pack);
  if (!pack) throw new HttpError(400, 'pack_closed', '這個卡包現在沒有開放');

  const fs = await firestoreSide(user, me);
  const cfg = cardCfg(fs);
  if (!cfg.open) throw new HttpError(403, 'maintenance', '卡牌收藏正在維護中');
  if (!cfg.unlocked) throw new HttpError(403, 'locked', '還沒開啟卡牌收藏');
  const cost = count === 10 ? cfg.ten : cfg.single;

  /* 流水號撞到（同一個人同時按兩次）就重來一次，重新算點數與保底 */
  for (let attempt = 0; attempt < 3; attempt++) {
    const led = await ledgerSide(env, me, Number(fs.mine.cardSeq) || 0);
    const balance = balanceOf(fs, led);
    if (balance < cost) throw new HttpError(402, 'poor', `點數不夠：要 ${cost} 點，你有 ${balance} 點`);

    const p = await env.DB.prepare('SELECT c10, c50, c120 FROM pity WHERE ckey=? AND sid=? AND pack=?')
      .bind(me.ckey, me.sid, pack.code).first();
    const res = pullMany(rng, pack.code, p || {}, count);
    const codes = [...new Set(res.cards.map(c => c.code))];
    const had = await env.DB.prepare(
      `SELECT card, count FROM owned WHERE ckey=? AND sid=? AND card IN (${codes.map(() => '?').join(',')})`)
      .bind(me.ckey, me.sid, ...codes).all();
    const haveMap = Object.fromEntries(had.results.map(r => [r.card, r.count]));

    const seq = led.last + 1;
    const id = crypto.randomUUID();
    const stmts = [
      env.DB.prepare('INSERT INTO ledger (ckey, sid, seq, delta, reason, ref, at) VALUES (?,?,?,?,?,?,?)')
        .bind(me.ckey, me.sid, seq, -cost, count === 10 ? 'draw10' : 'draw1', id, now),
      env.DB.prepare('INSERT INTO pulls (id, ckey, sid, pack, cards, cost, seq, at) VALUES (?,?,?,?,?,?,?,?)')
        .bind(id, me.ckey, me.sid, pack.code, JSON.stringify(res.cards.map(c => c.code)), cost, seq, now),
      env.DB.prepare('INSERT INTO pity (ckey, sid, pack, c10, c50, c120) VALUES (?,?,?,?,?,?) '
        + 'ON CONFLICT (ckey, sid, pack) DO UPDATE SET c10=excluded.c10, c50=excluded.c50, c120=excluded.c120')
        .bind(me.ckey, me.sid, pack.code, res.pity.c10, res.pity.c50, res.pity.c120)
    ];
    const add = {};
    res.cards.forEach(c => { add[c.code] = (add[c.code] || 0) + 1; });
    for (const [card, n] of Object.entries(add)) {
      stmts.push(env.DB.prepare('INSERT INTO owned (ckey, sid, card, count, locked, first_at) VALUES (?,?,?,?,0,?) '
        + 'ON CONFLICT (ckey, sid, card) DO UPDATE SET count = count + excluded.count')
        .bind(me.ckey, me.sid, card, n, now));
    }
    try {
      await env.DB.batch(stmts);
    } catch (e) {
      if (/UNIQUE|constraint/i.test(String(e && e.message))) continue;
      throw e;
    }
    const seen = {};
    return {
      id, pack: pack.code, cost,
      cards: res.cards.map(c => {
        const isNew = !haveMap[c.code] && !seen[c.code];
        seen[c.code] = true;
        return { code: c.code, tier: c.tier, isNew, pity: c.forced || null };
      }),
      pity: res.pity,
      balance: balance - cost
    };
  }
  throw new HttpError(409, 'busy', '同時按太多次了，請再試一次');
}

/* ---------- POST /v1/teacher/ledger ----------
   老師的瀏覽器送來「每位學生入帳到第幾筆」（cardSeq），回傳之後還沒入帳的加總。
   老師把加總加進可用積分、把 cardSeq 改成 last，存檔 —— 兩個欄位一起寫，
   所以永遠不會重複入帳或漏掉。 */
async function teacherLedger(req, env) {
  const user = await login(req, env);
  const body = await req.json().catch(() => ({}));
  const classId = checkClassId(body.classId);
  const cls = await getDoc(user.project, 'classes/' + classId, user.token, ['teacherUid']);
  if (!cls || cls.teacherUid !== user.uid) throw new HttpError(403, 'not_teacher', '只有這個班的導師可以入帳');
  const ckey = user.project + '/' + classId;
  const seqs = body.seqs && typeof body.seqs === 'object' ? body.seqs : {};
  const ids = Object.keys(seqs).slice(0, 200);
  if (!ids.length) return { students: {} };
  const rows = await env.DB.batch(ids.map(sid => env.DB.prepare(
    'SELECT COALESCE(SUM(delta),0) AS sum, COALESCE(MAX(seq),0) AS last, COUNT(*) AS n, '
    + "COALESCE(SUM(CASE WHEN reason LIKE 'draw%' THEN -delta ELSE 0 END),0) AS drawn "
    + 'FROM ledger WHERE ckey=? AND sid=? AND seq > ?').bind(ckey, String(sid), int(seqs[sid], 0, 1e9, 0))));
  const students = {};
  ids.forEach((sid, i) => {
    const r = rows[i].results[0];
    if (r.n > 0) students[sid] = { sum: r.sum, last: r.last, count: r.n, drawn: r.drawn };
  });
  return { students };
}

/* ---------- 卡圖與卡包資料（R2） ----------
   一般卡的正面：登入就看得到（抽卡動畫、圖鑑裡沒有的卡都要用到），
   不必讀 Firestore，也不必知道是哪一班。
   第二型態（b）與隱藏卡：要先擁有才給 —— 圖鑑裡沒抽到的隱藏卡只是一個問號。 */
const DUAL = ['SSR', 'UR', 'H'];

async function ownsCard(env, me, card) {
  const r = await env.DB.prepare('SELECT count FROM owned WHERE ckey=? AND sid=? AND card=?')
    .bind(me.ckey, me.sid, card).first();
  return !!(r && r.count > 0);
}

async function fromR2(env, ctx, key, ver) {
  if (!env.ART) return null;
  /* Cloudflare 的快取在前面擋一層，同一張圖不必每次都讀 R2 */
  const ck = new Request('https://guardian-cards.cache/' + key + '?v=' + encodeURIComponent(ver || ''));
  const cache = typeof caches !== 'undefined' ? caches.default : null;
  let hit = cache ? await cache.match(ck) : null;
  if (hit) return hit;
  const obj = await env.ART.get(key);
  if (!obj) return null;
  const res = new Response(obj.body, { headers: {
    'content-type': (obj.httpMetadata && obj.httpMetadata.contentType) || (key.endsWith('.json') ? 'application/json' : 'image/webp'),
    'cache-control': 'public, max-age=2592000'
  } });
  if (cache) ctx.waitUntil(cache.put(ck, res.clone()).catch(() => {}));
  return res;
}

async function art(req, env, ctx, m, h) {
  const user = await login(req, env);
  const [, pack, no, side] = m;
  const card = `${pack}-${no}`;
  const info = parseCard(card);
  if (!info || (side && !DUAL.includes(info.tier))) throw new HttpError(404, 'no_art', '沒有這張圖');
  const q = new URL(req.url).searchParams;
  const secret = !!side || info.tier === 'H';
  if (secret) {
    const me = await whoInClass(env, user, checkClassId(q.get('classId')));
    if (!(await ownsCard(env, me, card))) throw new HttpError(403, 'not_owned', '還沒有這張卡');
  }
  const r = await fromR2(env, ctx, `art/${pack}/${no}${side}.webp`, q.get('v'));
  if (!r) throw new HttpError(404, 'no_art', '這張卡的圖還沒放上去');
  return new Response(r.body, { headers: {
    'content-type': r.headers.get('content-type'),
    /* 只能存在學生自己的瀏覽器裡（private）：同一張圖一天內不會再來要 */
    'cache-control': secret ? 'private, max-age=3600' : 'private, max-age=604800',
    ...h
  } });
}

async function packInfo(req, env, ctx, m) {
  const user = await login(req, env);
  const pack = m[1];
  const r = await fromR2(env, ctx, `packs/${pack}.json`, new URL(req.url).searchParams.get('v') || '');
  if (!r) throw new HttpError(404, 'no_pack', '這個卡包的資料還沒放上去');
  const data = await r.json();
  const cards = { ...(data.cards || {}) };
  if (cards.X) {
    const classId = new URL(req.url).searchParams.get('classId');
    let own = false;
    if (classId) {
      const me = await whoInClass(env, user, checkClassId(classId));
      own = await ownsCard(env, me, pack + '-X');
    }
    if (!own) cards.X = { tier: 'H', name: '？？？', zh: '抽到才知道是誰' };
  }
  return { code: pack, name: data.name || pack, style: data.style || '', dual: data.dual || '',
    ver: data.ver || 1, cards };
}

export default {
  async fetch(req, env, ctx) {
    const h = cors(req, env);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: h });
    const path = new URL(req.url).pathname;
    try {
      let out, m;
      if (req.method === 'GET' && path === '/v1/state') out = await state(req, env, ctx);
      else if (req.method === 'POST' && path === '/v1/draw') out = await draw(req, env, cryptoRng);
      else if (req.method === 'POST' && path === '/v1/teacher/ledger') out = await teacherLedger(req, env);
      else if (req.method === 'GET' && (m = /^\/v1\/art\/(Y[1-6]-(?:0[1-9]|1[0-2]))\/(\d{3}|X)(b?)$/.exec(path)))
        return await art(req, env, ctx, m, h);
      else if (req.method === 'GET' && (m = /^\/v1\/pack\/(Y[1-6]-(?:0[1-9]|1[0-2]))$/.exec(path)))
        out = await packInfo(req, env, ctx, m);
      else if (path === '/' || path === '/v1') out = { ok: true, name: '守護獸學園卡牌收藏' };
      else throw new HttpError(404, 'not_found', '沒有這個功能');
      return json(out, 200, h);
    } catch (e) {
      if (e instanceof HttpError) return json({ error: e.code, message: e.message }, e.status, h);
      if (e instanceof AuthError) return json({ error: 'auth', message: e.message }, 401, h);
      if (e instanceof FsError) return json({ error: 'firestore', message: e.message }, e.status === 403 ? 403 : 503, h);
      console.error(e && e.stack || e);
      return json({ error: 'server', message: '伺服器出了問題，請稍後再試' }, 500, h);
    }
  }
};
