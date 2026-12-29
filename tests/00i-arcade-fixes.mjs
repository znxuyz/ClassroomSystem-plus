/* 3.14.0 使用者 12/21 回報的七件事(不開瀏覽器,用 tests/arcade-vm.mjs)
   ────────────────────────────────────────────
     · Boss 招式的預告線 / 光束和判定一樣大(騎士衝撞、守門者雷射、樹根、Boss 子彈)
     · 重生規則:第 1~5 間第一次倒下回起點、第二次結算;第 6~10 間第一次回存檔點、第二次結算
     · 暫停「離開並結算」:結算後存檔清掉(這一層從頭開始、可以換流派),一間都沒打完不給星塵
     · 方向鍵用 e.code:注音輸入法開著時放開(e.key = 'Process')也放得掉;柱子靠牆不會把人推出牆外
     · 兌換結算了、明細還沒寫上來:照樣算已經開啟 / 已扣點,改名卡馬上算進剩幾張
     · 全校排行榜(3.16.0):伺服器的全校名單、同班還沒上傳的同學合在一起;成績不重送

     node tests/00i-arcade-fixes.mjs */
import { report } from './lib.mjs';
import { bootArcade } from './arcade-vm.mjs';

const lines = [];
const ok = (n, c, e) => lines.push((c ? '✓ ' : '✗ ') + n + (e ? ' — ' + e : ''));

const { run, loadErr, errs, warns } = bootArcade();
ok('載入沒有錯誤', loadErr.length === 0, loadErr.join('; '));
if (loadErr.length) process.exit(report('3.14.0 修正', lines, []) ? 0 : 1);

const res = await run(`(async () => {
  const G = ArcGame, out = { err: [] };
  const note = (w, e) => { const k = w + ' :: ' + ((e && e.message) || e); if (!out.err.includes(k)) out.err.push(k); };
  let now = 0;
  const step = (secs, w) => {
    for (let t = 0; t < secs; t += 1 / 30) {
      now += 33; __now = now;
      try { G.update(1 / 30); } catch (e) { note(w + ' / update', e); }
      const due = __timers.filter(x => x.t <= now); __timers = __timers.filter(x => x.t > now);
      due.forEach(x => { try { x.fn(); } catch (e) { note(w + ' / timer', e); } });
    }
  };
  ArcUI.relicChoice = (offers, done) => { ArcUI.closeModal(); done(offers[0] && offers[0].id); };
  ['shop', 'event'].forEach(k => { ArcUI[k] = (s, go) => go(); });
  ArcUI.camp = go => go();
  const results = [];
  const fr = ArcUI.floorResult.bind(ArcUI);
  ArcUI.floorResult = function (r, res, back) { results.push({ quit: !!r.quit, cleared: !!r.cleared, dust: res.dust }); return fr(r, res, back); };
  ArcMeta.data = ArcMeta.migrate(ArcMeta.blank()); ArcMeta.data.schools = ['rune', 'tarot']; ArcMeta._key = { classId: null, uid: 'guest' };
  ArcMeta.save = () => {};
  const T = () => ArcMeta.data.tower;
  const begin = async floor => {
    ArcMeta.data.tower = { floor, save: null, cp: null };
    const opt = { stats: ArcMeta.startStats(), school: 'rune', schools: ['rune', 'tarot'], picked: true, floor, control: 'keys',
      onSave: o => ArcMeta.saveTower(o), onFloorEnd: (r, o) => ArcMeta.settleFloor(r, false, o) };
    await G.start(__fake('host'), opt);
    step(1.5, '開場');
  };
  const dieNow = w => { G.p.invuln = 0; G.p.iframe = 0; G.die(); step(2, w); };

  /* ── 重生:第 1~5 間 ── */
  try {
    await begin(2);
    const dust0 = ArcMeta.data.dust;
    dieNow('a 段第一次');
    out.a1Modal = ArcUI._modal;
    out.a1NoSettle = results.length === 0 && ArcMeta.data.dust === dust0;
    G.respawn(); step(1, 'a 段站起來');
    out.a1Alive = G.phase !== 'dead' && G.p.hp > 0 && G.mz.done.size === 0;
    out.a1Saved = ((T().save || {}).falls || {}).a;
    out.a1School = G.opt.school;
    dieNow('a 段第二次');
    out.a2Modal = ArcUI._modal;
    out.a2Settled = results.length === 1 && T().save === null && T().cp === null;
  } catch (e) { note('a 段', e); }

  /* ── 重生:第 6~10 間 ── */
  try {
    results.length = 0;
    await begin(2);
    const fights = Object.values(G.maze.rooms).filter(r => r.kind === 'fight' || r.kind === 'boss').slice(0, 5);
    fights.forEach(r => G.mz.done.add(r.id));
    G.phase = 'explore';
    G.saveTower();
    out.cpMade = !!(G.cp && T().cp);
    dieNow('b 段第一次');
    out.b1Modal = ArcUI._modal;
    G.respawn(); step(1, 'b 段站起來');
    out.b1Back = G.mz.done.size === 5 && G.phase !== 'dead';
    out.b1Saved = ((T().save || {}).falls || {}).b;
    dieNow('b 段第二次');
    out.b2Settled = results.length === 1 && ArcUI._modal === 'result' && T().save === null && T().cp === null;
  } catch (e) { note('b 段', e); }

  /* ── 離開並結算 ── */
  try {
    results.length = 0;
    await begin(7);
    const seen = {};
    const om = ArcUI.openModal;
    ArcUI.openModal = function (kind, html) { seen[kind] = html; return om.apply(this, arguments); };
    ArcUI.pauseMenu();
    ArcUI.askSettle();
    out.askModal = ArcUI._modal;
    ArcUI.togglePause();
    out.escBack = ArcUI._modal;
    ArcUI.askSettle();
    ArcUI.settleNow();
    ArcUI.openModal = om;
    out.quit = results[0] || null;
    out.quitCleared = T().save === null && T().cp === null;
    out.quitHtml = (seen.result || '').includes('重新開始第 7 層');
    out.failDust = [ArcMeta.failDust(0, 7, true), ArcMeta.failDust(2, 7, true), ArcMeta.failDust(0, 7, false)];
  } catch (e) { note('離開並結算', e); }

  /* ── Boss 範圍 ── */
  try {
    await begin(3);
    G.enemies.forEach(e => G.removeMesh(e)); G.enemies = [];
    const marks = [], beams = [];
    const lm = G.lineMark, bm = G.beamMesh;
    G.lineMark = function (x, z, a, len, w) { marks.push({ len, w }); return lm.apply(this, arguments); };
    G.beamMesh = function (x, z, a, len, w) { beams.push({ len, w }); return bm.apply(this, arguments); };
    G.phase = 'fight';
    G.p.x = 0; G.p.z = 8;
    const k = G.spawnAt({ x: 0, z: 0 }, 'knight', { boss: true, delay: 0 });
    k.spawn = 0; k.r = k.def.r; k.cd = 0; k.step = 0; k.act = null; k.kitOff = true;   // 3.69.0:看原本那一招(不走 03g 的節奏)
    G.pillars = [];
    G.bossAI(k, 0.016);
    const hb = G.knightHalf(k);
    out.knightW = marks[0] && Math.abs(marks[0].w - hb * 2) < 1e-9;
    const reach = G.dashReach(k, 0, G.KNIGHT_DASH);
    out.knightLen = marks[0] && Math.abs(marks[0].len - (reach + hb)) < 1e-9;
    /* 跑完衝撞:走的距離不超過預告 */
    G.p.x = hb + G.p.r + 0.3; G.p.z = 4;    // 站在線外一點點
    const hp0 = G.p.hp;
    for (let i = 0; i < 120 && k.act; i++) G.bossAI(k, 1 / 60);
    out.knightMoved = Math.abs(k.z - reach) < 0.05 && k.x === 0;
    out.knightMissOutside = G.p.hp === hp0;
    /* 靠牆衝:不會衝出房間 */
    k.x = 0; k.z = G.H - 3; k.act = null; k.cd = 0; k.step = 0;
    marks.length = 0;
    G.p.x = 0; G.p.z = G.H - 1;
    G.bossAI(k, 0.016);
    for (let i = 0; i < 120 && k.act; i++) G.bossAI(k, 1 / 60);
    out.knightWall = Math.abs(k.z) <= G.H - k.r + 1e-6 && marks[0] && marks[0].len < G.KNIGHT_DASH;
    G.removeMesh(k); G.enemies = G.enemies.filter(e => e !== k); G.boss = null;

    const w = G.spawnAt({ x: 0, z: 0 }, 'warden', { boss: true, delay: 0 });
    w.spawn = 0; w.r = w.def.r; w.phase = 2; w.cd = 0; w.step = 1; w.act = null; w.kitOff = true;
    marks.length = 0;
    G.p.x = 10; G.p.z = 10;
    G.bossAI(w, 0.016);
    for (let i = 0; i < 80 && w.act; i++) w.act.t -= 1 / 60, w.act.run(1 / 60), (w.act && w.act.t <= 0 && (() => { const end = w.act.end; w.act = null; if (end) end(); })());
    out.laserMark = marks[0] && Math.abs(marks[0].w - G.LASER_HALF * 2) < 1e-9 && Math.abs(marks[0].len - G.laserLen()) < 1e-9;
    out.laserBeam = beams[0] && Math.abs(beams[0].w - G.LASER_HALF * 2) < 1e-9 && Math.abs(beams[0].len - G.laserLen()) < 1e-9;
    G.removeMesh(w); G.enemies = G.enemies.filter(e => e !== w); G.boss = null;
    G.lineMark = lm; G.beamMesh = bm;

    /* Boss 子彈的判定半徑跟著本體 */
    const kb = G.spawnAt({ x: 0, z: 0 }, 'knight', { boss: true, delay: 0 });
    kb.spawn = 0; kb.cd = 0; kb.step = 1; kb.act = null; kb.kitOff = true;
    const before = G.ebullets.length;
    G.bossAI(kb, 0.016);
    out.bladeR = G.ebullets.slice(before).every(b => b.r === 0.3) && G.ebullets.length > before;
  } catch (e) { note('Boss 範圍', e); }

  /* ── 卡牆 ── */
  try {
    G.pillars = [{ x: G.W - 1.2, z: 0, r: 1.15 }];
    const o = { x: G.W - 1.2, z: 0, r: 0.5 };
    G.moveCircle(o, 0, 0);
    out.pillarOut = Math.abs(o.x) <= G.W - o.r + 1e-9 && Math.hypot(o.x - (G.W - 1.2), o.z) >= 1.65 - 1e-6;
    ArcUI.closeModal(); G.running = true; G.paused = false;
    G.keys = {};
    const ev = (key, code) => ({ key, code, preventDefault() {} });
    G._kd(ev('Process', 'KeyW'));
    out.imeDown = G.keys.w === true;
    G._ku(ev('Process', 'KeyW'));
    out.imeUp = !G.keys.w;
    G._kd(ev('d', 'KeyD'));
    G._ku(ev('Shift', 'ShiftLeft'));
    out.shiftClears = !G.keys.d;
  } catch (e) { note('卡牆', e); }

  /* ── 兌換結算了、明細還沒跟上 ── */
  try {
    const A = StudentApp;
    A.useRoster = true;
    A.classInfo = { classId: 'C1', studentId: 's1' };
    A.arcadeCfg = { enabled: true, prices: { dungeon: 30 } };
    A.rosterEntry = { id: 's1', name: '小明', totalPoints: 100 };
    A.myPrivate = { id: 's1', currentPoints: 80, inventory: [], renameLeft: 0, at: 1000 };
    const t = Date.now();
    A.myPurchases = [
      { id: 'p1', itemId: 'arcade_game_dungeon', status: 'delivered', settledPrice: 30, requestedPrice: 30, settledAt: t, currency: 'point' },
      { id: 'p2', itemId: RENAME_CARD_ID, status: 'delivered', settledPrice: 20, requestedPrice: 20, settledAt: t, currency: 'point' }
    ];
    A.mergeMe();
    out.ownedWhileStale = A.gameOwned('dungeon');
    out.costWhileStale = A.pendingCost('point');
    out.renameWhileStale = A.student.renameLeft;
    /* 明細寫上來了(at 晚於結算):不再重複算 */
    A.myPrivate = { id: 's1', currentPoints: 30, inventory: ['arcade_game_dungeon', RENAME_CARD_ID], renameLeft: 1, at: t + 5 };
    A.mergeMe();
    out.ownedAfter = A.gameOwned('dungeon');
    out.costAfter = A.pendingCost('point');
    out.renameAfter = A.student.renameLeft;
  } catch (e) { note('兌換', e); }

  /* ── 全校排行榜(3.16.0 起由卡牌收藏的伺服器整理) ── */
  try {
    const L = ArcLobby;
    const A = StudentApp;
    A.allStudents = [{ id: 's1', name: '小明' }, { id: 's2', name: '小華' }, { id: 's3', name: '小強' }];
    A.classInfo = { classId: 'C1', studentId: 's1', className: '601' };
    const bc = L.boardClass;
    L.boardClass = () => 'C1';
    /* 伺服器:別班一位、同班小華、自己(me) */
    L._serverBoard = [
      { k: 'C2:x1', n: '林大同', cn: '602', total: 9, clean: 2, sch: {} },
      { k: 'C1:s2', n: '小華', cn: '601', total: 4, clean: 1, sch: {} },
      { k: 'C1:s1', me: true, n: '小明', cn: '601', total: 1, clean: 0, sch: {} }
    ];
    /* 同班 Firestore:小華(重複,不能出現兩次)、小強(還沒送過伺服器) */
    L._boardRows = [{ studentId: 's2', total: 4, clean: 1, sch: {} }, { studentId: 's3', total: 6, clean: 0, sch: {} }];
    L.board = 'total';
    const { list, me } = L.boardList();
    out.board = list.map(r => [r.name, r.cls, r.v]);
    out.boardMe = me;
    out.boardHtml = L.boardHtml().includes('arc-board-cls');
    /* 伺服器連不上:只剩同班,沒有班級標籤 */
    L._serverBoard = null;
    out.boardFallback = L.boardList().list.map(r => [r.name, r.cls, r.v]);
    L.boardClass = bc; L.board = null; L._boardRows = null;
    /* 送成績:一樣的不重送 */
    const sent = [];
    const req0 = CardApi.req, pv = A.preview;
    A.preview = false;
    CardApi.req = async (path, body) => { sent.push([path, body && body.total]); return { ok: true }; };
    try { localStorage.clear(); } catch (e) { /* 假環境 */ }
    const b1 = { total: 3, clean: 1, sch: {} };
    out.send1 = await ArcBoardApi.send(b1, 'C1');
    out.send2 = await ArcBoardApi.send(b1, 'C1');
    out.send3 = await ArcBoardApi.send({ total: 4, clean: 1, sch: {} }, 'C1');
    out.sent = sent;
    CardApi.req = req0; A.preview = pv;
  } catch (e) { note('排行榜', e); }
  return JSON.stringify(out);
})()`);

const r = JSON.parse(res);
ok('整套跑完沒有例外', r.err.length === 0, r.err.slice(0, 6).join(' | '));
ok('第 1~5 間第一次倒下:問再站起來,不結算', r.a1Modal === 'fallen' && r.a1NoSettle, JSON.stringify(r));
ok('再站起來回到起點、同一派,倒下次數存進存檔', r.a1Alive && r.a1Saved === 1 && r.a1School === 'rune', JSON.stringify({ a: r.a1Alive, s: r.a1Saved, sc: r.a1School }));
ok('第 1~5 間第二次倒下:直接結算,存檔清掉', r.a2Modal === 'result' && r.a2Settled, JSON.stringify({ m: r.a2Modal, s: r.a2Settled }));
ok('打完 5 間有存檔點', r.cpMade);
ok('第 6~10 間第一次倒下:回到存檔點(5 間打完)', r.b1Modal === 'fallen' && r.b1Back && r.b1Saved === 1, JSON.stringify({ m: r.b1Modal, b: r.b1Back, s: r.b1Saved }));
ok('第 6~10 間第二次倒下:強制結算,存檔點也清掉', r.b2Settled);
ok('離開並結算先確認,Esc 回暫停', r.askModal === 'settle' && r.escBack === 'pause', JSON.stringify({ a: r.askModal, e: r.escBack }));
ok('離開並結算:結算、存檔清掉、主按鈕是重新開始這一層', r.quit && r.quit.quit && !r.quit.cleared && r.quitCleared && r.quitHtml, JSON.stringify(r.quit));
ok('失敗結算:一間都沒打完就是 0(離開或倒下都一樣);打完 2 間 = 2×3 + 7×2÷10 ≈ 7(3.42.3)', JSON.stringify(r.failDust) === '[0,7,0]', JSON.stringify(r.failDust));
ok('騎士衝撞:預告線寬 = 判定寬', r.knightW === true);
ok('騎士衝撞:預告線長 = 衝得到的距離 + 身體前緣', r.knightLen === true);
ok('騎士衝撞:真的衝到預告線的盡頭就停', r.knightMoved === true);
ok('騎士衝撞:站在預告線外不會被撞', r.knightMissOutside === true);
ok('騎士衝撞:靠牆時預告線變短,不會衝出房間', r.knightWall === true);
ok('守門者雷射:預告線和判定同寬同長', r.laserMark === true);
ok('守門者雷射:光束和判定同寬同長', r.laserBeam === true);
ok('Boss 彎刃子彈的判定半徑跟本體一樣(0.3)', r.bladeR === true);
ok('柱子靠牆:推出柱子後還在牆內', r.pillarOut === true);
ok('注音輸入法開著(e.key = Process)方向鍵按得下、放得掉', r.imeDown && r.imeUp, JSON.stringify({ d: r.imeDown, u: r.imeUp }));
ok('放開 Shift 會清掉方向鍵', r.shiftClears === true);
ok('結算了、明細還沒寫上來:遊戲算已開啟、點數照樣扣掉', r.ownedWhileStale === true && r.costWhileStale === 50, JSON.stringify({ o: r.ownedWhileStale, c: r.costWhileStale }));
ok('改名卡結算了就先算進剩幾張(視窗馬上跳)', r.renameWhileStale === 1, r.renameWhileStale);
ok('明細寫上來之後不重複算', r.ownedAfter === true && r.costAfter === 0 && r.renameAfter === 1, JSON.stringify({ o: r.ownedAfter, c: r.costAfter, n: r.renameAfter }));
ok('全校排行榜:伺服器的別班、同班和還沒上傳的同學合在一起,不重複', JSON.stringify(r.board) === JSON.stringify([['林大同', '602', 9], ['小強', '601', 6], ['小華', '601', 4], ['小明', '601', 0]].filter(x => x[2] > 0)) , JSON.stringify(r.board));
ok('全校排行榜:自己那一列標得出來', r.boardMe === 'C1:s1', r.boardMe);
ok('排行榜畫面有班級小標籤', r.boardHtml === true);
ok('伺服器連不上時只列同班', JSON.stringify(r.boardFallback) === JSON.stringify([['小強', '', 6], ['小華', '', 4]]), JSON.stringify(r.boardFallback));
ok('成績送到伺服器:一樣的不重送,變了才送', r.send1 === true && r.send2 === false && r.send3 === true && r.sent.length === 2, JSON.stringify(r.sent));
ok('沒有 console.error', errs.length === 0, errs.slice(0, 3).join(' | '));
ok('沒有 console.warn', warns.length === 0, warns.slice(0, 3).join(' | '));

process.exit(report('3.14.0 修正', lines, []) ? 0 : 1);
