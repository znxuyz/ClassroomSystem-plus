/* ============================================
   地下城全校排行榜(網站 3.16.0,使用者 12/21:「不要老師開著才更新」)
   ────────────────────────────────────────────
   POST /v1/arcade/board {classId, total, clean, sch}   送自己的成績(登入的人、名冊上查得到才收)
   GET  /v1/arcade/board?classId=…                      全校的排行榜(要是某一班名冊上的人才給看)

   · 誰送的:看登入憑證 + rosterIndex(whoInClass),只能寫自己那一列。
   · 名字和班級:伺服器自己讀那一班的公開名冊(用學生自己的憑證),學生送什麼名字都不算 —— 冒用不了同學的名字。
   · 成績本身是學生的遊戲算的(跟以前 Firestore 的 arcadeBoard 一樣),這裡只擋明顯不合理的數字。
   · 全校 = 這台伺服器收的所有班(卡牌商店也是同一個範圍)。
============================================ */
import { getDoc } from './firestore.js';
import { HttpError, checkClassId, login, whoInClass } from './core.js';

export const SCHOOLS = ['rune', 'tarot', 'iching', 'astro', 'ganzhi', 'alchemy'];
const LIM = { total: 2000, clean: 1e7, f: 2000, h: 1e9 };
const num = (v, max) => {
  const n = Math.floor(Number(v));
  if (!Number.isFinite(n) || n < 0) return 0;
  if (n > max) throw new HttpError(400, 'bad_score', '成績數字不合理');
  return n;
};

/* 學生送來的成績 → 只留認得的欄位 */
export function cleanScore(b) {
  const sch = {};
  const raw = b && typeof b.sch === 'object' && b.sch ? b.sch : {};
  for (const id of SCHOOLS) {
    const v = raw[id];
    if (!v || typeof v !== 'object') continue;
    const f = num(v.f, LIM.f), h = num(v.h, LIM.h);
    if (f || h) sch[id] = { f, h };
  }
  return { total: num(b && b.total, LIM.total), clean: num(b && b.clean, LIM.clean), sch };
}

export async function postBoard(req, env) {
  let body;
  try { body = await req.json(); } catch (e) { throw new HttpError(400, 'bad_json', '資料格式不對'); }
  const user = await login(req, env);
  const me = await whoInClass(env, user, checkClassId(body && body.classId));
  const s = cleanScore(body);
  const roster = await getDoc(user.project, `classes/${me.classId}/public/roster`, user.token, ['students', 'className']);
  const st = roster && (roster.students || []).find(x => String(x.id) === me.sid);
  if (!st) throw new HttpError(409, 'not_ready', '名冊上找不到你,請老師先打開一次系統');
  const now = Date.now();
  await env.DB.batch([
    env.DB.prepare('INSERT INTO players (ckey, sid, name, class_name, updated_at) VALUES (?,?,?,?,?) '
      + 'ON CONFLICT (ckey, sid) DO UPDATE SET name=excluded.name, class_name=excluded.class_name, updated_at=excluded.updated_at')
      .bind(me.ckey, me.sid, String(st.name || '').slice(0, 40), String(roster.className || '').slice(0, 20), now),
    env.DB.prepare('INSERT INTO arcade_board (ckey, sid, total, clean, sch, at) VALUES (?,?,?,?,?,?) '
      + 'ON CONFLICT (ckey, sid) DO UPDATE SET total=excluded.total, clean=excluded.clean, sch=excluded.sch, at=excluded.at')
      .bind(me.ckey, me.sid, s.total, s.clean, JSON.stringify(s.sch), now)
  ]);
  return { ok: true };
}

export async function getBoard(req, env) {
  const user = await login(req, env);
  const me = await whoInClass(env, user, checkClassId(new URL(req.url).searchParams.get('classId')));
  const r = await env.DB.prepare(
    'SELECT b.ckey, b.sid, b.total, b.clean, b.sch, p.name, p.class_name FROM arcade_board b '
    + 'JOIN players p ON p.ckey = b.ckey AND p.sid = b.sid ORDER BY b.total DESC LIMIT 3000').all();
  /* 對外的編號不放 Firebase 專案名;同一個人每次都一樣,才分得出是不是自己 */
  const rows = r.results.map(x => {
    let sch = {};
    try { sch = JSON.parse(x.sch || '{}'); } catch (e) { sch = {}; }
    const cls = x.ckey.slice(x.ckey.indexOf('/') + 1);
    return { k: cls + ':' + x.sid, me: x.ckey === me.ckey && x.sid === me.sid, n: x.name || '同學', cn: x.class_name || '',
      total: x.total, clean: x.clean, sch };
  });
  return { at: Date.now(), rows };
}
