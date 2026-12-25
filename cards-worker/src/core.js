/* ============================================
   共用：登入、認班級學號、讀 Firestore 的錢包、帳本
============================================ */
import { verifyIdToken } from './auth.js';
import { getDoc, queryEq } from './firestore.js';
import { openPacks } from './packs.js';

export const IDENT_TTL = 6 * 3600 * 1000;
export const CARD_GAME = 'cards';
export const CARD_ITEM = 'arcade_game_' + CARD_GAME;

export class HttpError extends Error {
  constructor(status, code, message) { super(message); this.status = status; this.code = code; }
}

export const list = s => (s || '').split(',').map(x => x.trim()).filter(Boolean);
export const int = (v, lo, hi, d) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };

export function checkClassId(id) {
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(id || '')) throw new HttpError(400, 'bad_class', '班級代號不對');
  return id;
}

export async function login(req, env) {
  const h = req.headers.get('authorization') || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : '';
  if (!token) throw new HttpError(401, 'no_login', '請先登入');
  return verifyIdToken(token, list(env.FIREBASE_PROJECTS));
}

/* 這個帳號在這個班是幾號。查 rosterIndex（只有老師寫得進去），查過就快取 */
export async function whoInClass(env, user, classId) {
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
export async function firestoreSide(user, me) {
  const base = `classes/${me.classId}`;
  const [roster, mine, pend] = await Promise.all([
    getDoc(user.project, base + '/public/roster', user.token, ['arcade', 'features', 'students', 'className']),
    getDoc(user.project, base + '/mine/' + me.sid, user.token, ['currentPoints', 'cardSeq', 'inventory']),
    queryEq(user.project, base, 'purchases', { uid: user.uid, status: 'pending' }, user.token)
  ]);
  if (!roster || !mine) throw new HttpError(409, 'not_ready', '班級資料還沒準備好，請老師先打開一次系統');
  const pendPoints = pend.filter(p => p.currency !== 'star')
    .reduce((a, p) => a + Math.max(0, Number(p.requestedPrice) || 0), 0);   // 3.42.0:負的價錢不能拿來加錢
  return { roster, mine, pend, pendPoints };
}

/* 卡牌收藏在這個班開了沒、這位學生開啟了沒、抽卡多少錢 */
export function cardCfg(fs) {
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
export async function ledgerSide(env, me, cardSeq) {
  const r = await env.DB.prepare(
    'SELECT COALESCE(MAX(seq),0) AS last, COALESCE(SUM(CASE WHEN seq > ? THEN delta ELSE 0 END),0) AS unsynced '
    + 'FROM ledger WHERE ckey=? AND sid=?').bind(cardSeq, me.ckey, me.sid).first();
  return { last: r.last, unsynced: r.unsynced };
}

export const balanceOf = (fs, led) => (Number(fs.mine.currentPoints) || 0) + led.unsynced - fs.pendPoints;

export function packsNow(env, now) {
  return openPacks(now, env.START || '2027-01', list(env.READY_PACKS), list(env.ORDER));
}

export async function rememberName(env, me, fs) {
  const s = (fs.roster.students || []).find(x => String(x.id) === me.sid);
  if (!s) return;
  await env.DB.prepare('INSERT INTO players (ckey, sid, name, class_name, updated_at) VALUES (?,?,?,?,?) '
    + 'ON CONFLICT (ckey, sid) DO UPDATE SET name=excluded.name, class_name=excluded.class_name, updated_at=excluded.updated_at')
    .bind(me.ckey, me.sid, String(s.name || '').slice(0, 40), String(fs.roster.className || '').slice(0, 20), Date.now()).run();
}

