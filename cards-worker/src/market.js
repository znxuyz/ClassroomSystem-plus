/* ============================================
   卡牌商店：收購、販售、交換（拍賣在下一步）
   ────────────────────────────────────────────
   規則見 docs/卡牌收藏/卡包規劃.md：
   · 收購：系統照固定價收，普通 1、稀有 1、史詩 3、傳說 8、神話 20、隱藏 30
   · 販售：自己標價，收購價的 0.5～3 倍（無條件進位、至少 1）；神話與隱藏不能定價賣
           一人最多 3 筆上架中，7 天沒賣掉自動下架
   · 交換：一人最多 1 筆，拿一張卡、想換最多 3 種；有人有其中一種就能直接換
           兩張差兩個等級以上要先確認
   · 上架中的卡鎖住（owned.locked），不能再賣、再上架
   · 可以跨班：買賣雙方的點數各記在自己的帳本，各自的老師入帳

   一筆交易的每一步都放在同一批（D1 的一批是同一個交易）。
   「這張還在架上嗎」「你手上真的有嗎」這種檢查寫成 asserts 表的一列，
   條件不成立就寫不進去，整批還原 —— 兩個人同時按「買」，只有一個會成交。
============================================ */
import { parseCard } from './packs.js';
import { getDoc } from './firestore.js';
import { HttpError, int, checkClassId, login, whoInClass, firestoreSide, cardCfg, ledgerSide, balanceOf,
  rememberName } from './core.js';

export const BUYBACK = { N: 1, R: 1, SR: 3, SSR: 8, UR: 20, H: 30 };
export const NO_FIXED_PRICE = ['UR', 'H'];
export const LISTING_DAYS = 7;
export const MAX_SALES = 3;
export const MAX_TRADES = 1;
const RANK = { N: 0, R: 1, SR: 2, SSR: 3, UR: 4, H: 5 };
const TIER_NAME = { N: '普通', R: '稀有', SR: '史詩', SSR: '傳說', UR: '神話', H: '隱藏' };
const DAY = 86400 * 1000;

export function saleRange(tier) {
  const p = BUYBACK[tier];
  return [Math.max(1, Math.ceil(p * 0.5)), p * 3];
}

function card(code) {
  const c = parseCard(code);
  if (!c) throw new HttpError(400, 'bad_card', '卡號不對');
  return { code, ...c };
}

/* ---------- 一批寫入 ---------- */
const check = (env, sql, ...binds) =>
  env.DB.prepare(`INSERT INTO asserts (ok) SELECT CASE WHEN (${sql}) THEN 1 ELSE 0 END`).bind(...binds);
const avail = (env, ckey, sid, code, n) =>
  check(env, '(SELECT count - locked FROM owned WHERE ckey=? AND sid=? AND card=?) >= ?', ckey, sid, code, n);

class Retry extends Error {}
async function commit(env, stmts, gone) {
  try {
    await env.DB.batch([...stmts, env.DB.prepare('DELETE FROM asserts')]);
  } catch (e) {
    const m = String(e && e.message);
    if (/CHECK constraint/i.test(m)) throw new HttpError(409, 'gone', gone);
    if (/UNIQUE|PRIMARY KEY|constraint/i.test(m)) throw new Retry();
    throw e;
  }
}
/* 帳本流水號撞到（同一個人同時在做別的事）就重來 */
async function retrying(fn) {
  for (let i = 0; i < 3; i++) {
    try { return await fn(); } catch (e) { if (!(e instanceof Retry)) throw e; }
  }
  throw new HttpError(409, 'busy', '同時做太多事了，請再試一次');
}

const addCard = (env, ckey, sid, code, n, now) => env.DB.prepare(
  'INSERT INTO owned (ckey, sid, card, count, locked, first_at) VALUES (?,?,?,?,0,?) '
  + 'ON CONFLICT (ckey, sid, card) DO UPDATE SET count = count + excluded.count').bind(ckey, sid, code, n, now);
const ledgerRow = (env, ckey, sid, seq, delta, reason, ref, now) => env.DB.prepare(
  'INSERT INTO ledger (ckey, sid, seq, delta, reason, ref, at) VALUES (?,?,?,?,?,?,?)')
  .bind(ckey, sid, seq, delta, reason, ref, now);
const lastSeq = async (env, ckey, sid) => (await env.DB.prepare(
  'SELECT COALESCE(MAX(seq),0) AS s FROM ledger WHERE ckey=? AND sid=?').bind(ckey, sid).first()).s;

/* ---------- 過期自動下架（有人來逛就順手清一點） ---------- */
export async function expireStale(env, now) {
  const cut = now - LISTING_DAYS * DAY;
  const [s, t] = await env.DB.batch([
    env.DB.prepare("SELECT id, ckey, sid, card FROM sales WHERE status='open' AND created_at < ? LIMIT 30").bind(cut),
    env.DB.prepare("SELECT id, ckey, sid, card FROM trades WHERE status='open' AND created_at < ? LIMIT 30").bind(cut)
  ]);
  const stmts = [];
  for (const [table, rows] of [['sales', s.results], ['trades', t.results]]) {
    for (const r of rows) stmts.push(...unlist(env, table, r, 'expired', now));
  }
  if (stmts.length) await env.DB.batch(stmts);
}
/* 下架：先解鎖（只在還是 open 的時候），再改狀態 —— 順序不能反 */
function unlist(env, table, r, status, now) {
  return [
    env.DB.prepare(`UPDATE owned SET locked = locked - 1 WHERE ckey=? AND sid=? AND card=? AND locked > 0
      AND (SELECT status FROM ${table} WHERE id=?) = 'open'`).bind(r.ckey, r.sid, r.card, r.id),
    env.DB.prepare(`UPDATE ${table} SET status=?, closed_at=? WHERE id=? AND status='open'`).bind(status, now, r.id)
  ];
}

/* ---------- 動手之前：登入、在班上、卡牌收藏開著 ---------- */
async function gate(req, env, ctx, body) {
  const user = await login(req, env);
  const me = await whoInClass(env, user, checkClassId(body.classId));
  const fs = await firestoreSide(user, me);
  const cfg = cardCfg(fs);
  if (!cfg.open) throw new HttpError(403, 'maintenance', '卡牌收藏正在維護中');
  if (!cfg.unlocked) throw new HttpError(403, 'locked', '還沒開啟卡牌收藏');
  ctx.waitUntil(rememberName(env, me, fs).catch(() => {}));
  return { user, me, fs };
}
async function who(req, env, classId) {
  const user = await login(req, env);
  return whoInClass(env, user, checkClassId(classId));
}
const isMe = (me, r, k = 'ckey', s = 'sid') => r[k] === me.ckey && r[s] === me.sid;

/* ---------- 我上架中的東西（/v1/state 一起回傳） ---------- */
export async function myListings(env, me) {
  const [s, t] = await env.DB.batch([
    env.DB.prepare("SELECT id, card, price, created_at FROM sales WHERE ckey=? AND sid=? AND status='open'").bind(me.ckey, me.sid),
    env.DB.prepare("SELECT id, card, wants, created_at FROM trades WHERE ckey=? AND sid=? AND status='open'").bind(me.ckey, me.sid)
  ]);
  const exp = r => r.created_at + LISTING_DAYS * DAY;
  return {
    sales: s.results.map(r => ({ id: r.id, card: r.card, price: r.price, expiresAt: exp(r) })),
    trades: t.results.map(r => ({ id: r.id, card: r.card, wants: JSON.parse(r.wants), expiresAt: exp(r) })),
    ...(await myAuctions(env, me))
  };
}

/* ---------- GET /v1/market?classId=…&kind=sale|trade ---------- */
export async function browse(req, env, ctx) {
  const q = new URL(req.url).searchParams;
  const me = await who(req, env, q.get('classId'));
  const now = Date.now();
  ctx.waitUntil(expireStale(env, now).catch(() => {}));
  if (q.get('kind') === 'auction') return browseAuctions(env, me, now);
  const kind = q.get('kind') === 'trade' ? 'trade' : 'sale';
  const cut = now - LISTING_DAYS * DAY;
  const exp = r => r.created_at + LISTING_DAYS * DAY;
  const seller = r => ({ name: r.name || '同學', className: r.class_name || '' });
  if (kind === 'sale') {
    const rows = await env.DB.prepare(`SELECT s.id, s.ckey, s.sid, s.card, s.price, s.created_at, p.name, p.class_name
      FROM sales s LEFT JOIN players p ON p.ckey = s.ckey AND p.sid = s.sid
      WHERE s.status='open' AND s.created_at >= ? ORDER BY s.created_at DESC LIMIT 60`).bind(cut).all();
    return { kind, list: rows.results.map(r => ({ id: r.id, card: r.card, price: r.price, mine: isMe(me, r),
      seller: seller(r), expiresAt: exp(r) })) };
  }
  const rows = await env.DB.prepare(`SELECT t.id, t.ckey, t.sid, t.card, t.wants, t.created_at, p.name, p.class_name
    FROM trades t LEFT JOIN players p ON p.ckey = t.ckey AND p.sid = t.sid
    WHERE t.status='open' AND t.created_at >= ? ORDER BY t.created_at DESC LIMIT 60`).bind(cut).all();
  return { kind, list: rows.results.map(r => ({ id: r.id, card: r.card, wants: JSON.parse(r.wants), mine: isMe(me, r),
    seller: seller(r), expiresAt: exp(r) })) };
}

/* ---------- POST /v1/buyback {classId, card, n} ---------- */
export async function buyback(req, env, ctx) {
  const body = await req.json().catch(() => ({}));
  const c = card(body.card);
  const n = int(body.n, 1, 99, 1);
  const { me, fs } = await gate(req, env, ctx, body);
  const gain = BUYBACK[c.tier] * n;
  return retrying(async () => {
    const led = await ledgerSide(env, me, Number(fs.mine.cardSeq) || 0);
    const id = crypto.randomUUID(), now = Date.now();
    await commit(env, [
      avail(env, me.ckey, me.sid, c.code, n),
      env.DB.prepare('UPDATE owned SET count = count - ? WHERE ckey=? AND sid=? AND card=?').bind(n, me.ckey, me.sid, c.code),
      ledgerRow(env, me.ckey, me.sid, led.last + 1, gain, 'buyback', id, now),
      env.DB.prepare("INSERT INTO deals (id, kind, a_ckey, a_sid, card, n, price, at) VALUES (?, 'buyback', ?, ?, ?, ?, ?, ?)")
        .bind(id, me.ckey, me.sid, c.code, n, gain, now)
    ], '你手上沒有這麼多張可以賣（上架中的卡不能賣）');
    return { id, card: c.code, n, gain, balance: balanceOf(fs, led) + gain };
  });
}

/* ---------- 販售 ---------- */
export async function saleCreate(req, env, ctx) {
  const body = await req.json().catch(() => ({}));
  const c = card(body.card);
  if (NO_FIXED_PRICE.includes(c.tier)) throw new HttpError(400, 'no_fixed_price', `${TIER_NAME[c.tier]}卡不能定價販售，可以交換或之後拍賣`);
  const [lo, hi] = saleRange(c.tier);
  const price = Math.round(Number(body.price));
  if (!(price >= lo && price <= hi)) throw new HttpError(400, 'bad_price', `${TIER_NAME[c.tier]}卡的價錢要在 ${lo}～${hi} 點之間`);
  const { me } = await gate(req, env, ctx, body);
  const now = Date.now();
  await expireStale(env, now);
  const id = crypto.randomUUID();
  await commit(env, [
    avail(env, me.ckey, me.sid, c.code, 1),
    check(env, "(SELECT COUNT(*) FROM sales WHERE ckey=? AND sid=? AND status='open') < ?", me.ckey, me.sid, MAX_SALES),
    env.DB.prepare('INSERT INTO sales (id, ckey, sid, card, price, created_at) VALUES (?,?,?,?,?,?)')
      .bind(id, me.ckey, me.sid, c.code, price, now),
    env.DB.prepare('UPDATE owned SET locked = locked + 1 WHERE ckey=? AND sid=? AND card=?').bind(me.ckey, me.sid, c.code)
  ], `最多同時上架 ${MAX_SALES} 張，或這張卡已經沒有了`);
  return { id, card: c.code, price, expiresAt: now + LISTING_DAYS * DAY };
}

async function cancel(req, env, table) {
  const body = await req.json().catch(() => ({}));
  const me = await who(req, env, body.classId);
  const r = await env.DB.prepare(`SELECT id, ckey, sid, card, status FROM ${table} WHERE id=?`).bind(String(body.id || '')).first();
  if (!r || !isMe(me, r)) throw new HttpError(404, 'not_found', '找不到這筆上架');
  if (r.status !== 'open') throw new HttpError(409, 'gone', '這筆已經不在架上了');
  await env.DB.batch(unlist(env, table, r, 'cancelled', Date.now()));
  return { id: r.id, card: r.card };
}
export const saleCancel = (req, env) => cancel(req, env, 'sales');
export const tradeCancel = (req, env) => cancel(req, env, 'trades');

export async function saleBuy(req, env, ctx) {
  const body = await req.json().catch(() => ({}));
  const { me, fs } = await gate(req, env, ctx, body);
  const s = await env.DB.prepare('SELECT * FROM sales WHERE id=?').bind(String(body.id || '')).first();
  const now = Date.now();
  if (!s || s.status !== 'open' || s.created_at < now - LISTING_DAYS * DAY) throw new HttpError(409, 'gone', '這張已經被買走或下架了');
  if (isMe(me, s)) throw new HttpError(400, 'own', '不能買自己上架的卡');
  return retrying(async () => {
    const led = await ledgerSide(env, me, Number(fs.mine.cardSeq) || 0);
    const balance = balanceOf(fs, led);
    if (balance < s.price) throw new HttpError(402, 'poor', `點數不夠：要 ${s.price} 點，你有 ${balance} 點`);
    const sellerSeq = await lastSeq(env, s.ckey, s.sid);
    await commit(env, [
      check(env, "(SELECT status FROM sales WHERE id=?) = 'open'", s.id),
      env.DB.prepare("INSERT INTO deals (id, kind, a_ckey, a_sid, b_ckey, b_sid, card, price, at) VALUES (?, 'sale', ?, ?, ?, ?, ?, ?, ?)")
        .bind(s.id, s.ckey, s.sid, me.ckey, me.sid, s.card, s.price, now),
      env.DB.prepare("UPDATE sales SET status='sold', closed_at=?, buyer_ckey=?, buyer_sid=? WHERE id=?")
        .bind(now, me.ckey, me.sid, s.id),
      ledgerRow(env, me.ckey, me.sid, led.last + 1, -s.price, 'buy', s.id, now),
      ledgerRow(env, s.ckey, s.sid, sellerSeq + 1, s.price, 'sold', s.id, now),
      env.DB.prepare('UPDATE owned SET count = count - 1, locked = locked - 1 WHERE ckey=? AND sid=? AND card=?')
        .bind(s.ckey, s.sid, s.card),
      addCard(env, me.ckey, me.sid, s.card, 1, now)
    ], '這張已經被買走或下架了');
    return { id: s.id, card: s.card, price: s.price, balance: balance - s.price };
  });
}

/* ---------- 交換 ---------- */
export async function tradeCreate(req, env, ctx) {
  const body = await req.json().catch(() => ({}));
  const c = card(body.card);
  const wants = [...new Set((Array.isArray(body.wants) ? body.wants : []).map(String))];
  if (!wants.length || wants.length > 3) throw new HttpError(400, 'bad_wants', '想換的卡要選 1～3 種');
  wants.forEach(w => { card(w); if (w === c.code) throw new HttpError(400, 'bad_wants', '不能拿一張卡換同一張'); });
  const { me } = await gate(req, env, ctx, body);
  const now = Date.now();
  await expireStale(env, now);
  const id = crypto.randomUUID();
  await commit(env, [
    avail(env, me.ckey, me.sid, c.code, 1),
    check(env, "(SELECT COUNT(*) FROM trades WHERE ckey=? AND sid=? AND status='open') < ?", me.ckey, me.sid, MAX_TRADES),
    env.DB.prepare('INSERT INTO trades (id, ckey, sid, card, wants, created_at) VALUES (?,?,?,?,?,?)')
      .bind(id, me.ckey, me.sid, c.code, JSON.stringify(wants), now),
    env.DB.prepare('UPDATE owned SET locked = locked + 1 WHERE ckey=? AND sid=? AND card=?').bind(me.ckey, me.sid, c.code)
  ], '交換區一次只能放一張，或這張卡已經沒有了');
  return { id, card: c.code, wants, expiresAt: now + LISTING_DAYS * DAY };
}

export async function tradeAccept(req, env, ctx) {
  const body = await req.json().catch(() => ({}));
  const { me } = await gate(req, env, ctx, body);
  const t = await env.DB.prepare('SELECT * FROM trades WHERE id=?').bind(String(body.id || '')).first();
  const now = Date.now();
  if (!t || t.status !== 'open' || t.created_at < now - LISTING_DAYS * DAY) throw new HttpError(409, 'gone', '這筆交換已經被換走或下架了');
  if (isMe(me, t)) throw new HttpError(400, 'own', '不能跟自己交換');
  const give = String(body.give || '');
  if (!JSON.parse(t.wants).includes(give)) throw new HttpError(400, 'bad_give', '對方沒有想要這張');
  const a = card(t.card), b = card(give);
  if (Math.abs(RANK[a.tier] - RANK[b.tier]) >= 2 && body.confirm !== true) {
    throw new HttpError(409, 'confirm', `你給的是${TIER_NAME[b.tier]}卡，換到的是${TIER_NAME[a.tier]}卡，差了兩個等級以上，確定要換嗎？`);
  }
  await retrying(() => commit(env, [
    check(env, "(SELECT status FROM trades WHERE id=?) = 'open'", t.id),
    avail(env, me.ckey, me.sid, give, 1),
    env.DB.prepare("INSERT INTO deals (id, kind, a_ckey, a_sid, b_ckey, b_sid, card, card2, at) VALUES (?, 'trade', ?, ?, ?, ?, ?, ?, ?)")
      .bind(t.id, t.ckey, t.sid, me.ckey, me.sid, t.card, give, now),
    env.DB.prepare("UPDATE trades SET status='done', closed_at=?, taker_ckey=?, taker_sid=?, gave=? WHERE id=?")
      .bind(now, me.ckey, me.sid, give, t.id),
    env.DB.prepare('UPDATE owned SET count = count - 1, locked = locked - 1 WHERE ckey=? AND sid=? AND card=?')
      .bind(t.ckey, t.sid, t.card),
    addCard(env, t.ckey, t.sid, give, 1, now),
    env.DB.prepare('UPDATE owned SET count = count - 1 WHERE ckey=? AND sid=? AND card=?').bind(me.ckey, me.sid, give),
    addCard(env, me.ckey, me.sid, t.card, 1, now)
  ], '這筆交換已經被換走了，或你手上的那張已經沒有了'));
  return { id: t.id, got: t.card, gave: give };
}

/* ================= 拍賣 =================
   · 只有神話與隱藏卡，一人不限張數，10 天
   · 出價就先從帳本扣掉（凍結），被別人超過就退回 —— 不會有人亂喊價到最後付不出來
   · 最後 10 分鐘有人出價，結束時間往後延 10 分鐘
   · 有人出價之後賣家不能下架；不能自己出價
   · 時間到：有人出價 → 賣家拿到點數、卡給最高出價的人；沒人出價 → 卡回到賣家手上
   結算由排程（每 10 分鐘）與有人來逛的時候順手做。 */
export const AUCTION_ONLY = ['UR', 'H'];
export const AUCTION_DAYS = 10;
export const EXTEND_MS = 10 * 60 * 1000;

export function minBid(a) {
  return a.bids > 0 ? a.top_bid + 1 : a.start_price;
}

const auctionView = (me, r) => ({
  id: r.id, card: r.card, startPrice: r.start_price, topBid: r.top_bid, bids: r.bids,
  endsAt: r.ends_at, minBid: minBid(r), status: r.status,
  mine: isMe(me, r), myTop: !!r.top_ckey && r.top_ckey === me.ckey && r.top_sid === me.sid,
  seller: { name: r.name || '同學', className: r.class_name || '' }
});

export async function auctionCreate(req, env, ctx) {
  const body = await req.json().catch(() => ({}));
  const c = card(body.card);
  if (!AUCTION_ONLY.includes(c.tier)) throw new HttpError(400, 'not_auction', '只有神話和隱藏卡可以拍賣');
  const min = BUYBACK[c.tier];
  const start = Math.round(Number(body.start));
  if (!(start >= min && start <= 9999)) throw new HttpError(400, 'bad_price', `起標價要在 ${min}～9999 點之間`);
  const { me } = await gate(req, env, ctx, body);
  const now = Date.now(), id = crypto.randomUUID();
  await commit(env, [
    avail(env, me.ckey, me.sid, c.code, 1),
    env.DB.prepare('INSERT INTO auctions (id, ckey, sid, card, start_price, created_at, ends_at) VALUES (?,?,?,?,?,?,?)')
      .bind(id, me.ckey, me.sid, c.code, start, now, now + AUCTION_DAYS * DAY),
    env.DB.prepare('UPDATE owned SET locked = locked + 1 WHERE ckey=? AND sid=? AND card=?').bind(me.ckey, me.sid, c.code)
  ], '這張卡已經沒有了（上架中的卡不能再拍賣）');
  return { id, card: c.code, start, endsAt: now + AUCTION_DAYS * DAY };
}

export async function auctionCancel(req, env) {
  const body = await req.json().catch(() => ({}));
  const me = await who(req, env, body.classId);
  const r = await env.DB.prepare('SELECT * FROM auctions WHERE id=?').bind(String(body.id || '')).first();
  if (!r || !isMe(me, r)) throw new HttpError(404, 'not_found', '找不到這筆拍賣');
  if (r.status !== 'open') throw new HttpError(409, 'gone', '這筆拍賣已經結束了');
  if (r.bids > 0) throw new HttpError(409, 'has_bids', '已經有人出價了，不能下架');
  await commit(env, [
    check(env, "(SELECT status = 'open' AND bids = 0 FROM auctions WHERE id=?)", r.id),
    env.DB.prepare('UPDATE owned SET locked = locked - 1 WHERE ckey=? AND sid=? AND card=? AND locked > 0').bind(r.ckey, r.sid, r.card),
    env.DB.prepare("UPDATE auctions SET status='cancelled', closed_at=? WHERE id=?").bind(Date.now(), r.id)
  ], '已經有人出價了，不能下架');
  return { id: r.id, card: r.card };
}

export async function auctionBid(req, env, ctx) {
  const body = await req.json().catch(() => ({}));
  const { me, fs } = await gate(req, env, ctx, body);
  const id = String(body.id || '');
  const amount = Math.round(Number(body.amount));
  return retrying(async () => {
    const a = await env.DB.prepare('SELECT * FROM auctions WHERE id=?').bind(id).first();
    const now = Date.now();
    if (!a || a.status !== 'open' || a.ends_at <= now) throw new HttpError(409, 'gone', '這筆拍賣已經結束了');
    if (isMe(me, a)) throw new HttpError(400, 'own', '不能對自己的拍賣出價');
    if (a.top_ckey === me.ckey && a.top_sid === me.sid) throw new HttpError(409, 'already_top', '你已經是最高出價了');
    if (!(amount >= minBid(a)) || amount > 99999) throw new HttpError(409, 'too_low', `出價至少要 ${minBid(a)} 點`);
    const led = await ledgerSide(env, me, Number(fs.mine.cardSeq) || 0);
    const balance = balanceOf(fs, led);
    if (balance < amount) throw new HttpError(402, 'poor', `點數不夠：要 ${amount} 點，你有 ${balance} 點`);
    const ends = a.ends_at - now < EXTEND_MS ? now + EXTEND_MS : a.ends_at;
    const bidId = crypto.randomUUID();
    const stmts = [
      /* 這段時間沒有別人先出價：最高價還是剛剛讀到的那個 */
      check(env, "(SELECT status = 'open' AND top_bid = ? AND bids = ? AND ends_at > ? FROM auctions WHERE id=?)",
        a.top_bid, a.bids, now, a.id),
      env.DB.prepare('INSERT INTO bids (id, auction_id, ckey, sid, amount, at) VALUES (?,?,?,?,?,?)')
        .bind(bidId, a.id, me.ckey, me.sid, amount, now),
      env.DB.prepare('UPDATE auctions SET top_bid=?, top_ckey=?, top_sid=?, bids=bids+1, ends_at=? WHERE id=?')
        .bind(amount, me.ckey, me.sid, ends, a.id),
      ledgerRow(env, me.ckey, me.sid, led.last + 1, -amount, 'bid_hold', a.id, now)
    ];
    if (a.bids > 0) {
      const prevSeq = await lastSeq(env, a.top_ckey, a.top_sid);
      stmts.push(ledgerRow(env, a.top_ckey, a.top_sid, prevSeq + 1, a.top_bid, 'bid_refund', a.id, now));
    }
    await commit(env, stmts, '剛剛有人出了更高的價，請重新看一下');
    return { id: a.id, amount, endsAt: ends, extended: ends !== a.ends_at, balance: balance - amount };
  });
}

/* 時間到的拍賣結算。排程與有人來逛時都會叫 */
export async function settleDue(env, now, limit = 20) {
  const rows = await env.DB.prepare("SELECT * FROM auctions WHERE status='open' AND ends_at <= ? LIMIT ?")
    .bind(now, limit).all();
  let n = 0;
  for (const a of rows.results) {
    try {
      await retrying(async () => {
        if (a.bids > 0) {
          const seq = await lastSeq(env, a.ckey, a.sid);
          await commit(env, [
            /* 還是剛剛讀到的那一場:讀完到寫入之間有人在最後一秒出價(會延長時間、換最高價),
               照舊的資料結算會把卡給舊的最高價、新出價的人點數拿不回來 */
            check(env, "(SELECT status = 'open' AND bids = ? AND top_bid = ? AND ends_at <= ? FROM auctions WHERE id=?)",
              a.bids, a.top_bid, now, a.id),
            env.DB.prepare("UPDATE auctions SET status='sold', closed_at=? WHERE id=?").bind(now, a.id),
            env.DB.prepare("INSERT INTO deals (id, kind, a_ckey, a_sid, b_ckey, b_sid, card, price, at) VALUES (?, 'auction', ?, ?, ?, ?, ?, ?, ?)")
              .bind(a.id, a.ckey, a.sid, a.top_ckey, a.top_sid, a.card, a.top_bid, now),
            ledgerRow(env, a.ckey, a.sid, seq + 1, a.top_bid, 'auction_sold', a.id, now),
            env.DB.prepare('UPDATE owned SET count = count - 1, locked = locked - 1 WHERE ckey=? AND sid=? AND card=?')
              .bind(a.ckey, a.sid, a.card),
            addCard(env, a.top_ckey, a.top_sid, a.card, 1, now)
          ], 'settled');
        } else {
          await commit(env, [
            /* 還是剛剛讀到的那一場:讀完到寫入之間有人在最後一秒出價(會延長時間、換最高價),
               照舊的資料結算會把卡給舊的最高價、新出價的人點數拿不回來 */
            check(env, "(SELECT status = 'open' AND bids = ? AND top_bid = ? AND ends_at <= ? FROM auctions WHERE id=?)",
              a.bids, a.top_bid, now, a.id),
            env.DB.prepare('UPDATE owned SET locked = locked - 1 WHERE ckey=? AND sid=? AND card=? AND locked > 0').bind(a.ckey, a.sid, a.card),
            env.DB.prepare("UPDATE auctions SET status='unsold', closed_at=? WHERE id=?").bind(now, a.id)
          ], 'settled');
        }
      });
      n++;
    } catch (e) {
      if (!(e instanceof HttpError && e.code === 'gone')) console.error('拍賣結算失敗', a.id, e && e.message);
    }
  }
  return n;
}

export async function browseAuctions(env, me, now) {
  await settleDue(env, now, 10).catch(() => {});
  const rows = await env.DB.prepare(`SELECT a.*, p.name, p.class_name FROM auctions a
    LEFT JOIN players p ON p.ckey = a.ckey AND p.sid = a.sid
    WHERE a.status='open' ORDER BY a.ends_at ASC LIMIT 60`).all();
  return { kind: 'auction', list: rows.results.map(r => auctionView(me, r)) };
}

/* 我的拍賣（賣的）、我出過價、還沒結束的（凍結中或被超過） */
export async function myAuctions(env, me) {
  const [mine, bidding] = await env.DB.batch([
    env.DB.prepare(`SELECT a.*, '' AS name, '' AS class_name FROM auctions a WHERE ckey=? AND sid=? AND status='open'`)
      .bind(me.ckey, me.sid),
    env.DB.prepare(`SELECT a.*, p.name, p.class_name FROM auctions a
      LEFT JOIN players p ON p.ckey = a.ckey AND p.sid = a.sid
      WHERE a.status='open' AND a.id IN (SELECT auction_id FROM bids WHERE ckey=? AND sid=?)`).bind(me.ckey, me.sid)
  ]);
  const b = bidding.results.map(r => auctionView(me, r));
  return {
    auctions: mine.results.map(r => auctionView(me, r)),
    bidding: b,
    frozen: b.filter(x => x.myTop).reduce((s, x) => s + x.topBid, 0)
  };
}

/* ================= 老師：交易紀錄與撤銷 =================
   老師看得到「自己班的學生有參與」的每一筆成交（收購、販售、交換、拍賣），
   跨班的那一筆，兩邊的導師都看得到、都可以撤銷。
   撤銷 = 卡與點數照原路退回去；卡已經不在對方手上（賣掉、上架中）就撤銷不了。
   點數照實記帳，可能變成負的 —— 那是老師的決定，畫面上會先說。 */
const KINDS = ['buyback', 'sale', 'trade', 'auction'];

async function teacherOf(req, env, classId) {
  const user = await login(req, env);
  const cid = checkClassId(classId);
  const cls = await getDoc(user.project, 'classes/' + cid, user.token, ['teacherUid']);
  if (!cls || cls.teacherUid !== user.uid) throw new HttpError(403, 'not_teacher', '只有這個班的導師可以看交易紀錄');
  return { user, ckey: user.project + '/' + cid };
}

const party = (ckey, sid, name, cls, mine) => sid ? { sid, name: name || '同學', className: cls || '', mine: ckey === mine } : null;

export async function teacherDeals(req, env) {
  const q = new URL(req.url).searchParams;
  const { ckey } = await teacherOf(req, env, q.get('classId'));
  const limit = int(q.get('limit') || undefined, 1, 50, 10);
  const before = int(q.get('before') || undefined, 0, 9e15, 9e15);
  const beforeId = String(q.get('beforeId') || '\uffff');
  const sid = q.get('sid') ? String(q.get('sid')) : null;
  const kind = KINDS.includes(q.get('kind')) ? q.get('kind') : null;
  const side = col => `SELECT * FROM deals WHERE ${col}_ckey = ?1 ${sid ? `AND ${col}_sid = ?2` : ''}`;
  const rows = await env.DB.prepare(`
    SELECT d.*, pa.name AS a_name, pa.class_name AS a_class, pb.name AS b_name, pb.class_name AS b_class
    FROM (${side('a')} UNION ${side('b')}) d
    LEFT JOIN players pa ON pa.ckey = d.a_ckey AND pa.sid = d.a_sid
    LEFT JOIN players pb ON pb.ckey = d.b_ckey AND pb.sid = d.b_sid
    WHERE (d.at < ?3 OR (d.at = ?3 AND d.id < ?4)) ${kind ? 'AND d.kind = ?5' : ''}
    ORDER BY d.at DESC, d.id DESC LIMIT ?6`)
    .bind(ckey, sid || '', before, beforeId, kind || '', limit + 1).all();
  const list = rows.results.slice(0, limit).map(r => ({
    id: r.id, kind: r.kind, at: r.at, revoked: r.revoked || 0, card: r.card, card2: r.card2, n: r.n, price: r.price,
    a: party(r.a_ckey, r.a_sid, r.a_name, r.a_class, ckey),
    b: party(r.b_ckey, r.b_sid, r.b_name, r.b_class, ckey)
  }));
  return { list, more: rows.results.length > limit };
}

export async function teacherRevoke(req, env) {
  const body = await req.json().catch(() => ({}));
  const { ckey } = await teacherOf(req, env, body.classId);
  const d = await env.DB.prepare('SELECT * FROM deals WHERE id=?').bind(String(body.id || '')).first();
  if (!d || (d.a_ckey !== ckey && d.b_ckey !== ckey)) throw new HttpError(404, 'not_found', '找不到這筆交易');
  if (d.revoked) throw new HttpError(409, 'revoked', '這筆已經撤銷過了');
  return retrying(async () => {
    const now = Date.now();
    const stmts = [check(env, '(SELECT revoked FROM deals WHERE id=?) = 0', d.id)];
    const take = (k, s, c, n) => [avail(env, k, s, c, n),
      env.DB.prepare('UPDATE owned SET count = count - ? WHERE ckey=? AND sid=? AND card=?').bind(n, k, s, c)];
    const pay = async (k, s, delta) => {
      if (delta) stmts.push(ledgerRow(env, k, s, (await lastSeq(env, k, s)) + 1, delta, 'revoke', d.id, now));
    };
    if (d.kind === 'buyback') {
      stmts.push(addCard(env, d.a_ckey, d.a_sid, d.card, d.n, now));
      await pay(d.a_ckey, d.a_sid, -d.price);
    } else if (d.kind === 'sale' || d.kind === 'auction') {
      stmts.push(...take(d.b_ckey, d.b_sid, d.card, 1), addCard(env, d.a_ckey, d.a_sid, d.card, 1, now));
      await pay(d.a_ckey, d.a_sid, -d.price);
      await pay(d.b_ckey, d.b_sid, d.price);
    } else if (d.kind === 'trade') {
      stmts.push(...take(d.b_ckey, d.b_sid, d.card, 1), addCard(env, d.a_ckey, d.a_sid, d.card, 1, now),
        ...take(d.a_ckey, d.a_sid, d.card2, 1), addCard(env, d.b_ckey, d.b_sid, d.card2, 1, now));
    } else {
      throw new HttpError(400, 'bad_kind', '這種交易不能撤銷');
    }
    stmts.push(env.DB.prepare('UPDATE deals SET revoked=? WHERE id=?').bind(now, d.id));
    await commit(env, stmts, '卡已經不在對方手上了（可能已經賣掉、換掉或正在上架），沒辦法撤銷');
    return { id: d.id, revoked: now };
  });
}
