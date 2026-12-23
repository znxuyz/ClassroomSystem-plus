/* ============================================
   邏輯挑戰:答對 → 老師端自動發分(不開瀏覽器)
   ────────────────────────────────────────────
   tests/61 從按鈕測到發分,但要 chromium。這一套只要 node,
   把「學生寫的那一筆 → 老師端監聽 → 重跑 → 發分 → 存檔 → 學生本人看得到」
   用網站真正的程式串一次:

     · 學生端那一筆用真的 Cloud.saveLogicWork 和 logic/js/blocks.js 的 pack
     · 雲端換成一份會照 Firestore merge 規則合併的假文件
     · 老師端用真的 BlockWork.start() 監聽,它自己呼叫 LogicWork.settle()
     · 題庫、引擎、積分算法用 logic/js 的原檔(和網站同一份)

   只拼最簡單的第一題(參考解法不能放進公開的倉庫)。
============================================ */
import { readFileSync } from 'node:fs';
import { bootArcade } from './arcade-vm.mjs';
import { stubCloudSrc, fixtureSrc, report } from './lib.mjs';

const lines = [];
const ok = (n, c, e) => lines.push((c ? '✓ ' : '✗ ') + n + (e !== undefined && e !== '' ? ' — ' + e : ''));

const course = await import('../logic/js/course.js');
const engine = await import('../logic/js/engine.js');
const { COURSE_PROBLEMS: ALL, after } = course;

/* blocks.js 會載入積木編輯器(只能在瀏覽器裡),所以只取出 pack 那一行來用 */
const blocksSrc = readFileSync(new URL('../logic/js/blocks.js', import.meta.url), 'utf8');
const packSrc = blocksSrc.match(/export const pack = (\(prog\) => JSON\.stringify\([^\n]+\));/);
ok('找得到學生端送出程式用的 pack', !!packSrc);
const pack = eval(packSrc[1]);

const { ctx, run, loadErr, errs } = bootArcade();
ok('網站程式在 node 裡載入沒有錯', loadErr.length === 0, loadErr.join(' / '));
run(stubCloudSrc + fixtureSrc, 'stub');
Object.assign(ctx, { __course: course, __engine: engine, __pack: pack });

/* 學生端 pack 之前的樣子:積木編輯器讀出來的每一塊都帶 id */
const say = (v, id) => ({ op: 'say', id, A: { op: 'lit', id: id + 'a', v } });
const right = { hasHat: true, main: [say('你好', 'b1')], procs: [] };
const wrong = { hasHat: true, main: [say('你壞', 'b1')], procs: [] };
const first = ALL[0];
const echo = { hasHat: true, main: [{ op: 'ask', id: 'b2', A: { op: 'lit', v: '' } }, { op: 'say', id: 'b3', A: { op: 'answer' } }], procs: [] };
Object.assign(ctx, { __right: right, __wrong: wrong, __echo: echo });
ok('第一題是 S0-1-1,答案是說出「你好」;第二題是照著回答', first.id === 'S0-1-1' && engine.grade(right, first.cases).every(r => r.ok)
   && !engine.grade(wrong, first.cases).every(r => r.ok) && engine.grade(echo, ALL[1].cases).every(r => r.ok));

const r = await run(`(async () => {
  const out = {};
  const f = __fixture({ students: 3, historyPer: 2, questions: 2 });
  __apply(f);
  Cloud.ready = true;
  Object.defineProperty(Cloud, 'uid', { value: 'teacher', configurable: true });

  /* 假的 blockWork 集合:set(..., { merge: true }) 照 Firestore 的規矩合併,'__del' 是刪掉那一格 */
  const col = {};
  const merge = (a, b) => { const o = { ...(a || {}) };
    Object.entries(b).forEach(([k, v]) => {
      if (v === '__del') delete o[k];
      else if (v && typeof v === 'object' && !Array.isArray(v) && o[k] && typeof o[k] === 'object') o[k] = merge(o[k], v);
      else o[k] = v; });
    return o; };
  window.firebase = { firestore: { FieldValue: { delete: () => '__del' } } };
  let push = null;
  Cloud.saveBlockWork = async (c, uid, d) => { col[uid] = merge(col[uid], JSON.parse(JSON.stringify(d))); if (push) push(); };
  Cloud.watchBlockWork = (c, cb) => { push = () => cb(Object.entries(col).map(([uid, d]) => ({ uid, ...JSON.parse(JSON.stringify(d)) }))); push(); return () => {}; };
  LogicWork.lib = async () => ({ ...__course, ...__engine });
  const idle = async () => { for (let i = 0; i < 50; i++) { await null; await new Promise(r => queueMicrotask(r)); if (!LogicWork.busy) { await null; if (!LogicWork.busy) return; } } };

  /* 老師端開著系統 */
  BlockWork.start();
  const kid = () => state.students.find(s => s.id === 's0');
  const p0 = kid().currentPoints, t0 = kid().totalPoints, h0 = kid().history.length;

  /* 學生答錯:學生端根本不會送(game.js 的 award 只在全對時呼叫)。就算送了假的,老師端也不發 */
  await Cloud.saveLogicWork('C1', 'u0', { studentId: 's1', name: '學生1' }, 'S0-1-1', { h: 0, x: __pack(__wrong), at: 1 }, []);
  await idle();
  out.wrongGain = state.students.find(s => s.id === 's1').currentPoints - f.blob.students[1].currentPoints;

  /* 學生 s0 答對第一題,沒看提示 → 寫一筆 */
  await Cloud.saveLogicWork('C1', 'u1', { studentId: 's0', name: '學生0' }, 'S0-1-1', { h: 0, x: __pack(__right), at: 2 }, []);
  out.doc = JSON.parse(JSON.stringify(col.u1));
  await idle();
  out.gain = kid().currentPoints - p0;
  out.total = kid().totalPoints - t0;
  out.hist = kid().history.slice(h0).map(h => h.reason + ' ' + h.points);
  out.logic = JSON.parse(JSON.stringify(kid().logic || {}));

  /* 存檔:主文件 + 本人的 mine/ */
  await flushCloudSave();
  await Roster.flush(true);
  const saved = __db.blob.students.find(s => s.id === 's0');
  out.savedLogic = saved.logic; out.savedPoints = saved.currentPoints; out.nowPoints = kid().currentPoints;
  out.mineLogic = (__db.mine.s0 || {}).logic;
  out.pub = __db.roster && JSON.stringify(__db.roster).includes('"logic"');

  /* 同一份文件再收到幾次(別的學生寫入、重新連線)都不重複發 */
  push(); await idle(); push(); await idle();
  out.again = kid().currentPoints - p0;

  /* 學生再答對第二題,看了 2 個提示:順便把已入帳的第一題從自己的文件刪掉 */
  const settled = Object.keys(col.u1.logic).filter(k => LogicWork.used(kid().logic, k) !== null);
  await Cloud.saveLogicWork('C1', 'u1', { studentId: 's0', name: '學生0' }, 'S0-1-2', { h: 2, x: __pack(__echo), at: 3 }, settled);
  out.doc2 = Object.keys(col.u1.logic);
  await idle();
  out.gain2 = kid().currentPoints - p0;
  out.logic2 = kid().logic['S0-1'];
  out.reason2 = kid().history.at(-1).reason;
  return out;
})()`, 'award');

const day = r.hist.join('、');
ok('答錯(或假的程式):不發分', r.wrongGain === 0);
ok('學生那一筆:程式 + 提示數 + 自己的學號,積木 id 拿掉了', r.doc.uid === 'u1' && r.doc.studentId === 's0'
   && r.doc.logic['S0-1-1'].h === 0 && !r.doc.logic['S0-1-1'].x.includes('"id"'), JSON.stringify(r.doc));
ok(`**答對 → 老師端自動發 ${after(first, 0)} 分**(可用與累積都加)`, r.gain === after(first, 0) && r.total === after(first, 0), r.gain + ' 分');
ok('積分紀錄寫「邏輯挑戰「題名」」', r.hist.length === 1 && r.hist[0] === `邏輯挑戰「${first.title}」 ${after(first, 0)}`, day);
ok('記成已發:S0-1 第 1 格是 0(沒看提示)', r.logic['S0-1'] === '0---------', JSON.stringify(r.logic));
ok('存進班級主文件(老師換電腦也還在)', r.savedLogic && r.savedLogic['S0-1'] === '0---------' && r.savedPoints === r.nowPoints);
ok('送到學生本人的 mine/(學生端靠它知道已入帳)', r.mineLogic && r.mineLogic['S0-1'] === '0---------');
ok('公開名冊看不到誰做了哪題', !r.pub);
ok('同一份再收到幾次都不重複發', r.again === r.gain);
ok('下一次寫入把已入帳的第一題從學生文件刪掉', r.doc2.join() === 'S0-1-2', r.doc2.join());
const second = ALL[1];
ok(`看了 2 個提示答對第二題 → 發 ${after(second, 2)} 分`, r.gain2 - r.gain === after(second, 2) && r.logic2 === '02--------', r.logic2 + '、' + r.reason2);
ok('沒有 console.error', errs.length === 0, errs.slice(0, 2).join(' / '));

process.exit(report('邏輯挑戰發分(node)', lines, []) ? 0 : 1);
