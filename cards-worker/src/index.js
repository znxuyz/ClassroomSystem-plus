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
     GET  /v1/teacher/deals?classId&limit&before&beforeId&sid&kind  老師：交易紀錄（新的在前）
     POST /v1/teacher/revoke {classId, id}    老師：撤銷一筆交易
     GET  /v1/teacher/packs?classId=…  老師：24 包的上架時間（卡包總覽）
       卡包總覽看圖與卡名時，/v1/art、/v1/pack 加 as=teacher&classId=…：第二型態與隱藏卡導師不用擁有
     卡牌商店（src/market.js）：POST /v1/buyback、/v1/sale、/v1/sale/cancel、/v1/sale/buy、
       /v1/trade、/v1/trade/cancel、/v1/trade/accept；GET /v1/market?kind=sale|trade
     GET  /v1/pack/Y1-01?classId=…     卡包的卡名（隱藏卡的名字要先擁有才給）
     地下城全校排行榜（src/arcade.js）：POST /v1/arcade/board 送自己的成績、GET /v1/arcade/board?classId=… 看全校
     地下城流派數據（src/arcade-stats.js）：POST /v1/arcade/stats 送自己這一期的數字、GET /v1/arcade/stats?classId=…&ep=… 全校合計
     GET  /v1/art/Y1-01/027[b]?classId=…&v=…   卡圖（第二型態與隱藏卡要先擁有）

   卡圖與卡包資料放在 R2（binding ART）：
     art/Y1-01/001.webp … 030.webp、027b.webp（第二型態）、X.webp、Xb.webp
     packs/Y1-01.json
============================================ */
import { AuthError } from './auth.js';
import { FsError, getDoc } from './firestore.js';
import { parseCard, packSchedule } from './packs.js';
import { pullMany, cryptoRng } from './gacha.js';
import { HttpError, int, checkClassId, login, whoInClass, firestoreSide, cardCfg, ledgerSide, balanceOf, list,
  packsNow, rememberName } from './core.js';
import * as market from './market.js';
import { postBoard, getBoard } from './arcade.js';
import { postStats, getStats, pruneStats } from './arcade-stats.js';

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

/* ---------- GET /v1/history(3.70.0):自己的抽卡紀錄與交易紀錄,只讀 ----------
   抽卡:pulls 表最近 30 次(哪一包、幾張、花幾點、抽到什麼);
   交易:deals 表裡自己是 a 或 b 的最近 30 筆(收購、販售、交換、拍賣),撤銷過的標 revoked。 */
async function history(req, env) {
  const user = await login(req, env);
  const me = await whoInClass(env, user, checkClassId(new URL(req.url).searchParams.get('classId')));
  const [pulls, deals] = await env.DB.batch([
    env.DB.prepare('SELECT pack, cards, cost, at FROM pulls WHERE ckey=? AND sid=? ORDER BY at DESC LIMIT 30').bind(me.ckey, me.sid),
    env.DB.prepare(`SELECT id, kind, card, card2, n, price, at, revoked, (a_ckey = ?1 AND a_sid = ?2) AS mineA FROM deals
      WHERE (a_ckey = ?1 AND a_sid = ?2) OR (b_ckey = ?1 AND b_sid = ?2) ORDER BY at DESC LIMIT 30`).bind(me.ckey, me.sid)
  ]);
  return {
    pulls: pulls.results.map(r => {
      let cards = [];
      try { cards = JSON.parse(r.cards); } catch (e) { cards = []; }
      return { pack: r.pack, cost: r.cost, at: r.at, cards: (Array.isArray(cards) ? cards : []).map(c => (c && c.code) || String(c)) };
    }),
    deals: deals.results.map(r => ({ id: r.id, kind: r.kind, card: r.card, card2: r.card2, n: r.n, price: r.price, at: r.at,
      revoked: r.revoked || 0, side: r.mineA ? 'a' : 'b' }))
  };
}

/* ---------- GET /v1/state ---------- */
async function state(req, env, ctx) {
  const user = await login(req, env);
  const me = await whoInClass(env, user, checkClassId(new URL(req.url).searchParams.get('classId')));
  const fs = await firestoreSide(user, me);
  await market.expireStale(env, Date.now()).catch(() => {});
  await market.settleDue(env, Date.now(), 10).catch(() => {});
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
    pity: Object.fromEntries(pity.results.map(p => [p.pack, { c10: p.c10, c50: p.c50, c120: p.c120 }])),
    listings: await market.myListings(env, me),
    shop: { buyback: market.BUYBACK, noFixedPrice: market.NO_FIXED_PRICE, maxSales: market.MAX_SALES,
      maxTrades: market.MAX_TRADES, days: market.LISTING_DAYS, auctionOnly: market.AUCTION_ONLY,
      auctionDays: market.AUCTION_DAYS, extendMinutes: market.EXTEND_MS / 60000 }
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

/* 導師（?as=teacher&classId=）看卡包總覽：第二型態與隱藏卡不用擁有。
   導師身分查過就記 10 分鐘（同一個 isolate），一包 36 張圖不必查 36 次 Firestore。 */
const TEACH_OK = new Map();
async function mustTeach(user, classId) {
  const k = `${user.project}/${user.uid}/${classId}`, now = Date.now();
  if ((TEACH_OK.get(k) || 0) > now) return;
  const cls = await getDoc(user.project, 'classes/' + classId, user.token, ['teacherUid']);
  if (!cls || cls.teacherUid !== user.uid) throw new HttpError(403, 'not_teacher', '只有這個班的導師可以看卡包總覽');
  if (TEACH_OK.size > 500) TEACH_OK.clear();
  TEACH_OK.set(k, now + 600e3);
}
const asTeacher = q => q.get('as') === 'teacher';

/* ---------- GET /v1/teacher/packs?classId ----------
   導師：24 包的上架時間（這一輪），和哪幾包的圖還沒準備好 */
async function teacherPacks(req, env) {
  const user = await login(req, env);
  await mustTeach(user, checkClassId(new URL(req.url).searchParams.get('classId')));
  return { now: Date.now(), packs: packSchedule(Date.now(), env.START || '2027-01', list(env.READY_PACKS), list(env.ORDER)) };
}

async function art(req, env, ctx, m, h) {
  const user = await login(req, env);
  const [, pack, no, side] = m;
  const card = `${pack}-${no}`;
  const info = parseCard(card);
  if (!info || (side && !DUAL.includes(info.tier))) throw new HttpError(404, 'no_art', '沒有這張圖');
  const q = new URL(req.url).searchParams;
  const secret = !!side || info.tier === 'H';
  if (secret && asTeacher(q)) await mustTeach(user, checkClassId(q.get('classId')));
  else if (secret) {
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
    const q = new URL(req.url).searchParams, classId = q.get('classId');
    let own = false;
    if (classId && asTeacher(q)) { await mustTeach(user, checkClassId(classId)); own = true; }
    else if (classId) {
      const me = await whoInClass(env, user, checkClassId(classId));
      own = await ownsCard(env, me, pack + '-X');
    }
    if (!own) cards.X = { tier: 'H', name: '？？？', zh: '抽到才知道是誰' };
  }
  return { code: pack, name: data.name || pack, style: data.style || '', dual: data.dual || '',
    ver: data.ver || 1, cards };
}

const MARKET = {
  '/v1/buyback': market.buyback,
  '/v1/sale': market.saleCreate,
  '/v1/sale/cancel': market.saleCancel,
  '/v1/sale/buy': market.saleBuy,
  '/v1/trade': market.tradeCreate,
  '/v1/trade/cancel': market.tradeCancel,
  '/v1/trade/accept': market.tradeAccept,
  '/v1/auction': market.auctionCreate,
  '/v1/auction/cancel': market.auctionCancel,
  '/v1/auction/bid': market.auctionBid
};

export default {
  /* 排程（wrangler.toml 的 crons）：時間到的拍賣結算、過期的上架收掉 */
  async scheduled(event, env, ctx) {
    const now = Date.now();
    ctx.waitUntil(Promise.all([market.settleDue(env, now, 50), market.expireStale(env, now),
      pruneStats(env, now).catch(e => console.error('流派數據清理', e))]));
  },

  async fetch(req, env, ctx) {
    const h = cors(req, env);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: h });
    const path = new URL(req.url).pathname;
    try {
      let out, m;
      if (req.method === 'GET' && path === '/v1/state') out = await state(req, env, ctx);
      else if (req.method === 'POST' && path === '/v1/draw') out = await draw(req, env, cryptoRng);
      else if (req.method === 'POST' && path === '/v1/teacher/ledger') out = await teacherLedger(req, env);
      else if (req.method === 'GET' && path === '/v1/teacher/packs') out = await teacherPacks(req, env);
      else if (req.method === 'GET' && path === '/v1/teacher/deals') out = await market.teacherDeals(req, env);
      else if (req.method === 'POST' && path === '/v1/teacher/revoke') out = await market.teacherRevoke(req, env);
      else if (req.method === 'GET' && path === '/v1/history') out = await history(req, env);
      else if (req.method === 'GET' && path === '/v1/market') out = await market.browse(req, env, ctx);
      else if (req.method === 'POST' && Object.hasOwn(MARKET, path)) out = await MARKET[path](req, env, ctx);
      else if (req.method === 'GET' && path === '/v1/arcade/board') out = await getBoard(req, env);
      else if (req.method === 'POST' && path === '/v1/arcade/board') out = await postBoard(req, env);
      else if (req.method === 'GET' && path === '/v1/arcade/stats') out = await getStats(req, env);
      else if (req.method === 'POST' && path === '/v1/arcade/stats') out = await postStats(req, env);
      else if (req.method === 'GET' && (m = /^\/v1\/art\/(Y[1-2]-(?:0[1-9]|1[0-2]))\/(\d{3}|X)(b?)$/.exec(path)))
        return await art(req, env, ctx, m, h);
      else if (req.method === 'GET' && (m = /^\/v1\/pack\/(Y[1-2]-(?:0[1-9]|1[0-2]))$/.exec(path)))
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
