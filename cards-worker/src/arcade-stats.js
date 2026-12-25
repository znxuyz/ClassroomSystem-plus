/* ============================================
   地下城流派數據 · 全校合計(網站 3.35.0,使用者 12/24:流派數據也要「不用老師開著」)
   ────────────────────────────────────────────
   POST /v1/arcade/stats {classId, ep, s}         送自己這一期的流派數字(登入的人、名冊上查得到才收)
   GET  /v1/arcade/stats?classId=…&ep=…            全校這一期的合計(要是某一班名冊上的人才給看)

   · s = 學生存檔的 stats.by[ep](js/arcade/08c-stats.js 記的):{ 流派: { die, clr, wv, wt, clean, hit, dmg, rpick } }。
   · 誰送的:登入憑證 + rosterIndex(whoInClass),只能寫自己那一列。一人一期一列,再送是更新。
   · 對外只給合計:跟以前老師端 ArcStats.pubSummary 一樣的格式,沒有名字、學號、任何一位學生自己的數字;
     一個流派不到 5 位學生只給人數,某一層不到 5 次挑戰就不列。
   · 數字是學生的遊戲記的,這裡只擋明顯不合理的(整份退回),不認得的流派、欄位丟掉。
   · 全校 = 這台伺服器收的所有班(跟排行榜、卡牌商店同一個範圍)。
   · aggregate / summary 是照 08c-stats.js 的 ArcStats.aggregate + pubSummary 搬過來的;
     test/unit.test.mjs 會拿同一批資料比對兩邊算出來一不一樣,改一邊要改另一邊。
============================================ */
import { HttpError, checkClassId, login, whoInClass } from './core.js';
import { SCHOOLS } from './arcade.js';

export const MIN_N = 5;
const EP_RE = /^[A-Za-z0-9_.-]{1,64}$/;
const DMG_RE = /^[ckumr]:(?:[A-Za-z0-9_.-]{1,64}|\?)$/;
const ID_RE = /^[A-Za-z0-9_.-]{1,64}$/;
const MAX_BODY = 64 * 1024;
const LIM = { floor: 1000, perFloor: 5000, wv: 200000, secs: 600, hit: 1e9, dmg: 1e13, dmgKeys: 400, pick: 20000, pickKeys: 300 };
const KEEP_DAYS = 180;
const MAX_EPS = 12;

const bad = what => new HttpError(400, 'bad_stats', '流派數據不合理:' + what);
const count = (v, max, what) => {
  const n = Number(v);
  if (v == null || v === '') return 0;
  if (!Number.isFinite(n) || n < 0) throw bad(what);
  if (n > max) throw bad(what);
  return n;
};
const int = (v, max, what) => Math.floor(count(v, max, what));

function cleanMap(raw, keyOk, max, maxKeys, what, intOnly) {
  const out = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  const keys = Object.keys(raw);
  if (keys.length > maxKeys) throw bad(what);
  for (const k of keys) {
    if (!keyOk(k)) continue;
    const n = intOnly ? int(raw[k], max, what) : count(raw[k], max, what);
    if (n > 0) out[k] = n;
  }
  return out;
}

const floorOk = k => /^[1-9]\d{0,3}$/.test(k) && +k <= LIM.floor;

/* 一個流派的一包數字 → 只留認得的欄位;不合理就整份退回 */
function cleanSchool(v) {
  if (!v || typeof v !== 'object') return null;
  const die = cleanMap(v.die, floorOk, LIM.perFloor, LIM.floor, '每層陣亡次數', true);
  const clr = cleanMap(v.clr, floorOk, LIM.perFloor, LIM.floor, '每層通過次數', true);
  const wv = int(v.wv, LIM.wv, '波數');
  const wt = count(v.wt, LIM.wv * LIM.secs, '秒數');
  if (wt > wv * LIM.secs + 1) throw bad('秒數');
  /* 無傷波數不跟 wv 比:超過 600 秒的那一波不算進 wv,但照樣算無傷 */
  const clean = int(v.clean, LIM.wv, '無傷波數');
  const hit = int(v.hit, LIM.hit, '單次傷害');
  const dmg = cleanMap(v.dmg, k => DMG_RE.test(k), LIM.dmg, LIM.dmgKeys, '傷害', true);
  const rpick = cleanMap(v.rpick, k => ID_RE.test(k), LIM.pick, LIM.pickKeys, '遺物', true);
  return { die, clr, wv, wt, clean, hit, dmg, rpick };
}

export function cleanStats(body) {
  const ep = String((body && body.ep) || '');
  if (!EP_RE.test(ep)) throw bad('期別');
  const raw = body && typeof body.s === 'object' && body.s ? body.s : {};
  const s = {};
  for (const id of SCHOOLS) {
    const c = cleanSchool(raw[id]);
    if (c) s[id] = c;
  }
  return { ep, s };
}

/* ---------- 合計(= ArcStats.aggregate,不要名字) ---------- */
const sum = o => { let n = 0; for (const k in (o || {})) n += +o[k] || 0; return n; };
const merge = (a, b) => { for (const k in (b || {})) a[k] = (a[k] || 0) + (+b[k] || 0); };
function median(arr) {
  const a = arr.filter(x => typeof x === 'number' && isFinite(x)).sort((x, y) => x - y);
  if (!a.length) return null;
  const m = Math.floor(a.length / 2);
  return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
}

/* 3.42.3:一位學生最多能把合計推多少(數字是學生的遊戲自己記的,上面只擋得了明顯不合理的):
   每一層的陣亡/通過、每一件遺物的次數,每人最多算 CAP_FLOOR / CAP_PICK;無傷波數不超過波數;
   單次最高取「第一名」和「第二名的 3 倍」比較小的那個(一個人亂填的大數字不會變成大家看到的最高)。
   改這裡要連 js/arcade/08c-stats.js 的 aggregate 一起改(unit.test.mjs 會比對兩邊)。 */
const CAP_FLOOR = 30, CAP_PICK = 30;
const capMap = (o, cap) => { const r = {}; for (const k in (o || {})) { const n = Math.min(cap, +o[k] || 0); if (n > 0) r[k] = n; } return r; };
const robustMax = hits => { const h = hits.slice().sort((a, b) => b - a); return h.length >= 2 ? Math.min(h[0], h[1] * 3) : (h[0] || 0); };

/* list = [ { 流派: 一包數字 }, … ](每位學生這一期的 s) */
export function aggregate(list, ep, minN, schools) {
  minN = minN == null ? MIN_N : minN;
  schools = schools || SCHOOLS;
  const out = {};
  let total = 0;
  schools.forEach(id => {
    out[id] = { id, students: 0, outcomes: 0, die: {}, clr: {}, wv: 0, wt: 0, clean: 0, dmg: {}, rpick: {}, reach: [], hit: 0, hits: [] };
  });
  (list || []).forEach(E => {
    if (!E) return;
    Object.keys(E).forEach(sid => {
      const A = out[sid], S = E[sid];
      if (!A || !S) return;
      const die = capMap(S.die, CAP_FLOOR), clr = capMap(S.clr, CAP_FLOOR);
      const outs = sum(die) + sum(clr);
      if (!outs && !S.wv) return;
      A.students++;
      A.outcomes += outs;
      total += outs;
      merge(A.die, die); merge(A.clr, clr); merge(A.dmg, S.dmg); merge(A.rpick, capMap(S.rpick, CAP_PICK));
      A.wv += S.wv || 0; A.wt += S.wt || 0; A.clean += Math.min(+S.clean || 0, +S.wv || 0);
      if ((S.hit || 0) > 0) A.hits.push(+S.hit);
      const fl = Object.keys(S.die || {}).concat(Object.keys(S.clr || {})).map(Number).filter(isFinite);
      if (fl.length) A.reach.push(Math.max.apply(null, fl));
    });
  });
  Object.values(out).forEach(A => {
    A.hit = robustMax(A.hits); delete A.hits;
    A.enough = A.students >= minN;
    A.pick = total ? A.outcomes / total : 0;
    A.medianFloor = median(A.reach);
    A.waveSecs = A.wv ? A.wt / A.wv : null;
    A.cleanRate = A.wv ? A.clean / A.wv : null;
    const floors = Array.from(new Set(Object.keys(A.die).concat(Object.keys(A.clr)))).map(Number).sort((a, b) => a - b);
    A.floors = floors.map(f => {
      const d = A.die[f] || 0, c = A.clr[f] || 0;
      return { floor: f, die: d, clr: c, n: d + c, rate: d + c ? d / (d + c) : 0 };
    });
    const dsum = sum(A.dmg);
    A.share = Object.keys(A.dmg).map(k => ({ key: k, v: A.dmg[k], p: dsum ? A.dmg[k] / dsum : 0 })).sort((a, b) => b.v - a.v);
    A.relics = Object.keys(A.rpick).map(k => ({ id: k, n: A.rpick[k] })).sort((a, b) => b.n - a.n);
  });
  return { ep, total, minN, bySchool: out };
}

/* = ArcStats.pubSummary */
export function summary(A, at) {
  const r2 = v => v == null ? null : Math.round(v * 1000) / 1000;
  const s = {};
  Object.values(A.bySchool).forEach(S => {
    if (!S.enough) { s[S.id] = { n: S.students }; return; }
    s[S.id] = {
      n: S.students, pick: r2(S.pick), med: S.medianFloor,
      ws: S.waveSecs == null ? null : Math.round(S.waveSecs * 10) / 10,
      cr: r2(S.cleanRate), hit: S.hit || 0,
      fl: S.floors.filter(f => f.n >= A.minN).map(f => [f.floor, r2(f.rate), f.n]),
      sh: S.share.slice(0, 10).map(x => [x.key, r2(x.p)]),
      rp: S.relics.slice(0, 6).map(x => [x.id, x.n])
    };
  });
  return { ep: A.ep, at: at || Date.now(), total: A.total, minN: A.minN, s };
}

/* ---------- API ---------- */
export async function postStats(req, env) {
  const text = await req.text();
  if (text.length > MAX_BODY) throw new HttpError(413, 'too_big', '資料太大');
  let body;
  try { body = JSON.parse(text); } catch (e) { throw new HttpError(400, 'bad_json', '資料格式不對'); }
  const user = await login(req, env);
  const me = await whoInClass(env, user, checkClassId(body && body.classId));
  const { ep, s } = cleanStats(body);
  /* 3.42.3:一位學生最多留 MAX_EPS 期(期別是學生送的字串,不擋的話可以一直開新的列) */
  const have = await env.DB.prepare('SELECT COUNT(*) AS n FROM arcade_stats WHERE ckey=? AND sid=? AND ep<>?')
    .bind(me.ckey, me.sid, ep).first();
  if (have && have.n >= MAX_EPS) throw new HttpError(429, 'too_many_eps', '流派數據的期別太多');
  await env.DB.prepare('INSERT INTO arcade_stats (ckey, sid, ep, data, at) VALUES (?,?,?,?,?) '
    + 'ON CONFLICT (ckey, sid, ep) DO UPDATE SET data=excluded.data, at=excluded.at')
    .bind(me.ckey, me.sid, ep, JSON.stringify(s), Date.now()).run();
  return { ok: true };
}

export async function getStats(req, env) {
  const url = new URL(req.url);
  const user = await login(req, env);
  await whoInClass(env, user, checkClassId(url.searchParams.get('classId')));
  const ep = String(url.searchParams.get('ep') || '');
  if (!EP_RE.test(ep)) throw bad('期別');
  const r = await env.DB.prepare('SELECT data FROM arcade_stats WHERE ep=? LIMIT 5000').bind(ep).all();
  const list = r.results.map(x => { try { return JSON.parse(x.data || '{}'); } catch (e) { return null; } });
  return summary(aggregate(list, ep, MIN_N));
}

/* 排程:很久沒更新的舊期別收掉 */
export async function pruneStats(env, now) {
  await env.DB.prepare('DELETE FROM arcade_stats WHERE at < ?').bind(now - KEEP_DAYS * 86400e3).run();
}
