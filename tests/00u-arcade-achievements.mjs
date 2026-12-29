/* 遊戲大廳成就(3.42.0:跟著 3.13~3.41 的新功能加 27 個)
   ────────────────────────────────────────────
     · 原本 30 個的順序與 id 不變(拿到的人是用 id 記的,新的只能加在最後)
     · 每一個 id 不重複、tier / icon / name / text 都有;卡牌收藏、拼圖指揮隊的不送星塵
     · 地下城:每層結束(settleFloor)用這一層的計數判斷 —— 超擊破、引爆、成卦、追加攻擊、爆擊、試煉、以物易物、評價、
       41~100 層頭目;計數跟著快照存;買流派覺醒時只看覺醒那兩個
     · 卡牌收藏:看現在擁有的卡;示範模式不算
     · 拼圖指揮隊:看 meta.puz 的星星
     · 敵人特效層(04s)改成等 three.js 載好才裝:buildScene 在 ArcVfx.init 之前叫它

     node tests/00u-arcade-achievements.mjs */
import { readFileSync } from 'node:fs';
import { report } from './lib.mjs';
import { bootArcade } from './arcade-vm.mjs';

const lines = [];
const ok = (n, c, e) => lines.push((c ? '✓ ' : '✗ ') + n + (e ? ' — ' + e : ''));

const { run, loadErr, errs, warns } = bootArcade();
ok('載入沒有錯誤', loadErr.length === 0, loadErr.join('; '));
if (loadErr.length) process.exit(report('遊戲大廳成就', lines, []) ? 0 : 1);

const OLD = 'first,f3,f5,f10,f15,kill100,kill1k,ult10,relic8,rich,noHit,combo15,tarot1,iching1,astro1,rune1,allFour,f25,gate3,kill300,relic15,forge3,clean3,runs10,dust1k,ganzhi1,alchemy1,wuxing,stone3,allSix';

const r = JSON.parse(await run(`(async () => {
  const out = { err: [] };
  const A = ARC_ACHIEVEMENTS;
  out.ids = A.map(a => a.id);
  out.bad = A.filter(a => !a.id || !a.name || !a.text || !a.icon || ![1, 2, 3, 4, 5].includes(a.tier) || typeof a.check !== 'function').map(a => a.id);
  out.dustOther = A.filter(a => a.game && a.dust !== 0).map(a => a.id);
  out.games = A.reduce((o, a) => { const g = a.game || 'dungeon'; o[g] = (o[g] || 0) + 1; return o; }, {});

  ArcMeta.data = ArcMeta.blank(); ArcMeta._key = { classId: null, uid: 'guest' };
  let saves = 0; ArcMeta.save = () => { saves++; };
  const d = ArcMeta.data;
  /* 一層:各種招牌機制都打到門檻,評價 SSS */
  const G = ArcGame;
  const run = Object.assign(G.blankRun(50, 'rune'), { cleared: true, floor: 50, relicList: [], kills: 10,
    supers: 40, dets: 40, hexFull: 3, stars: 150, fates: 80, trials: 1, trades: 1, grade: 'SSS' });
  const res = ArcMeta.settleFloor(run, false, {});
  out.got = res.got.map(a => a.id).sort().join(',');
  out.deep = Object.keys(d.deepBoss || {}).join(',');
  out.best = JSON.stringify(d.achBest);
  out.prog = A.find(a => a.id === 'star50').prog(d).join('/');
  /* 差一點就不算 */
  d.achievements = [];
  const run2 = Object.assign(G.blankRun(6, 'rune'), { cleared: false, floor: 6, wavesDone: 3, relicList: [],
    supers: 39, dets: 39, hexFull: 2, stars: 149, fates: 79, trials: 0, trades: 0, grade: 'A' });
  out.near = ArcMeta.settleFloor(run2, false, {}).got.map(a => a.id).filter(id => ['super30','det30','hex5','star50','fate40','trial1','trade1','gradeS','gradeSSS'].includes(id)).join(',');
  /* 評價沒給的話自己算 */
  const run3 = Object.assign(G.blankRun(7, 'rune'), { cleared: false, floor: 7, wavesDone: 0, relicList: [] });
  ArcMeta.settleFloor(run3, false, {});
  out.gradeAuto = typeof run3.grade === 'string' || run3.grade === null;

  /* 快照帶著計數 */
  try {
    await G.start(__fake('host'), { stats: ArcMeta.startStats(), school: 'rune', schools: ['rune'], picked: true, floor: 3, control: 'keyboard',
      onSave: () => {}, onFloorEnd: () => ({ dust: 0, got: [], ticket: false }) });
    Object.assign(G.run, { supers: 3, dets: 4, hexFull: 1, stars: 5, fates: 6, trials: 1, trades: 1, breaks: 7, combos: { a: 1, b: 1 }, combosSeen: 2 });
    const sv = JSON.parse(JSON.stringify(G.snapshot()));
    G.restore(sv);
    out.snap = ['supers','dets','hexFull','stars','fates','trials','trades','breaks','combosSeen'].map(k => G.run[k]).join(',');
    G.stop();
  } catch (e) { out.err.push('snap :: ' + e.message); }

  /* 買流派覺醒:只看覺醒那兩個 */
  d.achievements = []; d.cleared = 100; d.dust = 1e6; d.awaken = 0; d.attempts = 5;
  ArcMeta.buyAwaken();
  out.awaken = (ArcMeta._awakenGot || []).map(a => a.id).join(',');

  /* 卡牌收藏 */
  const own = [];
  for (let i = 1; i <= 30; i++) own.push({ card: 'Y1-01-' + String(i).padStart(3, '0'), count: 1 });
  own.push({ card: 'Y1-04-001', count: 2 }, { card: 'Y1-04-002', count: 0 });
  const cx = ArcAchCards.ctx({ owned: own });
  out.cardCtx = [cx.kinds, cx.bestSet, Object.keys(cx.tiers).sort().join('')].join('|');
  d.achievements = [];
  out.cards = ArcMeta.checkAch('cards', cx).map(a => a.id).sort().join(',');
  d.achievements = [];
  const lb = ArcLobby.ready; ArcLobby.ready = () => true;
  ArcAchCards.check({ owned: own, demo: true });
  out.cardsDemo = d.achievements.length;
  ArcAchCards.check({ owned: own });
  out.cardsReal = d.achievements.length;
  ArcLobby.ready = lb;

  /* 拼圖指揮隊 */
  d.achievements = [];
  const lv = {};
  Object.keys(PUZ_LEVELS).forEach(g => { const l = PUZ_LEVELS[g][0].levels; lv[l[0].id] = [7, 3]; lv[l[1].id] = [1, 5]; });
  d.puz = { v: 1, lv, seen: {}, runs: 0, first: 0 };
  const p = arcPuz(d);
  out.puz = [p.done, p.full, p.race, p.games].join(',');
  out.puzGot = ArcMeta.checkAch('puzzle', null).map(a => a.id).sort().join(',');

  /* 拼圖:選遊戲時回到最後一個「自己打開」、還沒全過的章節 */
  try {
    PuzGame.game = 'push';
    const ch = PUZ_LEVELS.push;
    d.puz = { v: 1, lv: {}, seen: {}, runs: 0, first: 0 };
    out.last0 = PuzGame.lastOpen();
    ch[0].levels.forEach(l => { d.puz.lv[l.id] = [1, 9]; });
    out.last1 = PuzGame.lastOpen();
    const pv = StudentApp.preview; StudentApp.preview = true;
    d.puz.lv = {};
    out.lastPreview = PuzGame.lastOpen();
    StudentApp.preview = pv;
  } catch (e) { out.err.push('lastOpen :: ' + e.message); }

  /* 第 100 層通關的結局 */
  try {
    const mk = f => { const r = Object.assign(G.blankRun(f, 'rune'), { cleared: true, wavesDone: 10, relicList: [] }); r.st = ArcRunStats.blank(); return ArcSettle.html(ArcSettle.model(r, { dust: 1, got: [] })); };
    const h100 = mk(100), h99 = mk(99);
    out.finale = [/抵達起源之光/.test(h100), h100.includes('進入無盡之塔(第 101 層)'), /is-finale/.test(h100), /無盡之塔|is-finale/.test(h99), /前往第 100 層/.test(h99)].join(',');
  } catch (e) { out.err.push('finale :: ' + e.message); }
  /* 大招不算組合技 */
  try {
    const st = ArcRunStats.blank(); G.run = G.blankRun(5, 'rune'); G.run.st = st;
    G.emit('onCast', { kind: 'combo', def: { id: 'x', ult: true }, cards: ['a', 'b'] });
    G.emit('onCast', { kind: 'combo', def: { id: 'y' }, cards: ['a', 'b'] });
    out.ultCombo = [st.casts, st.combos].join(',');
  } catch (e) { out.err.push('ultCombo :: ' + e.message); }
  out.failDust = [ArcMeta.failDust(0, 90), ArcMeta.failDust(1, 90), ArcMeta.failDust(10, 90)].join(',');

  out.setup = typeof arcFoeVfxSetup === 'function' && arcFoeVfxSetup.done === true && typeof ArcVfx.sheetFx === 'function';
  return JSON.stringify(out);
})()`));

ok('原本 30 個成就的 id 與順序沒變', r.ids.slice(0, 30).join(',') === OLD, r.ids.slice(0, 30).join(','));
ok('一共 60 個、id 不重複', r.ids.length === 60 && new Set(r.ids).size === 60, String(r.ids.length));
ok('每一個都有 tier、icon、名字、說明、check', r.bad.length === 0, r.bad.join(','));
ok('三款遊戲:地城 47、卡牌 7、拼圖 6', r.games.dungeon === 47 && r.games.cards === 7 && r.games.puzzle === 6, JSON.stringify(r.games));
ok('卡牌收藏、拼圖指揮隊的成就不送星塵', r.dustOther.length === 0, r.dustOther.join(','));
ok('一層打到門檻:招牌機制、試煉、以物易物、評價、第 50 層都解鎖',
  ['super30','det30','hex5','star50','fate40','trial1','trade1','gradeS','gradeSSS','f50'].every(id => r.got.split(',').includes(id)), r.got);
ok('第 50 層通關記下沉鐘守門者(深淵獵首)', r.deep === 'bellwarden', r.deep);
ok('一層裡最多做過幾次記在 achBest,進度條看它', r.best === '{"supers":40,"dets":40,"hexFull":3,"stars":150,"fates":80}' && r.prog === '150/150', `${r.best} ${r.prog}`);
ok('差一點的不算', r.near === '', r.near);
ok('沒給評價時結算自己算', r.gradeAuto);
ok('快照與讀回帶著新的計數(含 combosSeen)', r.snap === '3,4,1,5,6,1,1,7,2', r.snap);
ok('買流派覺醒只解鎖覺醒成就,不順便拿別的', r.awaken === 'awaken1', r.awaken);
ok('卡牌:種類、最多的一包、等級', r.cardCtx === '31|30|NRSRSSRUR', r.cardCtx);
ok('卡牌:10 種、50 種沒到、傳說、神話、整包', r.cards === 'cg10,cgSSR,cgSet,cgUR', r.cards);
ok('卡牌:示範模式不算,真的才算', r.cardsDemo === 0 && r.cardsReal === 4, `${r.cardsDemo} ${r.cardsReal}`);
ok('拼圖:過關數不含賽車、三星(含賽車)、賽車、幾款', r.puz === '16,9,2,9', r.puz);
ok('拼圖:第一次過關、賽車冠軍、九款全制霸', r.puzGot === 'pz1,pzAll,pzRace', r.puzGot);
ok('拼圖:選遊戲回到最後一個自己打開的章節;老師模擬全開時還是第 1 章', r.last0 === 0 && r.last1 === 1 && r.lastPreview === 0, `${r.last0} ${r.last1} ${r.lastPreview}`);
ok('第 100 層通關有結局:標題、無盡之塔按鈕、金色樣式;第 99 層照舊', r.finale === 'true,true,true,false,true', r.finale);
ok('大招不算進組合技(評價的招式不再算兩次)', r.ultCombo === '2,1', r.ultCombo);
ok('失敗星塵跟打到第幾間成正比:第 90 層 0 間 0、1 間 12、10 間 120', r.failDust === '0,12,120', r.failDust);
ok('敵人特效層裝好了(有 three.js 就馬上裝)', r.setup);
const eng = readFileSync(new URL('../js/arcade/03-engine.js', import.meta.url), 'utf8');
ok('buildScene 在 ArcVfx.init 之前叫 arcFoeVfxSetup 和新版技能特效的 arcVfx2Defer.flush(正式網站 three.js 是進遊戲才載的)', /arcFoeVfxSetup\(\);[^]{0,200}?arcVfx2Defer\.flush\(\);\s*\n\s*if \(typeof ArcVfx !== 'undefined'\) ArcVfx\.init\(this\)/.test(eng));
ok('index.html 沒有直接載 three.js(所以一定要等進遊戲)', !/three(\.min)?\.js/.test(readFileSync(new URL('../index.html', import.meta.url), 'utf8')));
ok('執行中沒有錯誤', r.err.length === 0, r.err.join(' | '));
ok('沒有 console.error', errs.length === 0, errs.slice(0, 3).join(' | '));

process.exit(report('遊戲大廳成就', lines, []) ? 0 : 1);
