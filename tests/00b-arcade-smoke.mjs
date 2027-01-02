/* 不開瀏覽器的地下城快速測試
   ────────────────────────────────────────────
   用 Node 的 vm 把 index.html 載入的每一支程式依序跑一遍(假的 DOM、
   真的 three.js 但不畫圖),然後在裡面真的開一場地下城:
     · 六個流派的每一張牌、每一個組合技、大招都實際施放一次
     · 每一件遺物裝上之後施放、受傷、衝刺
     · 自動走完第 1 層的迷宮(十間戰鬥房、商店、事件、營火、傳送門)
     · 先後出兩張牌,前一張留在場上的東西打到的傷害要算回前一張
   只要有任何例外、console.error、console.warn 就算失敗。

   為什麼要這一套:3.2.0 那次兩支檔案的頂層 const 同名,整支戰鬥程式被
   瀏覽器略過,所有招式都沒反應;那種錯在這裡第一行就會抓到。這一套不需要
   playwright / chromium,十秒左右跑完,改完地下城可以先跑這一套:
     node tests/00b-arcade-smoke.mjs

   這裡只檢查「會不會壞掉」,不檢查數值平衡。 */
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { spawnSync } from 'node:child_process';
import { report } from './lib.mjs';
import { bootArcade } from './arcade-vm.mjs';

const root = new URL('..', import.meta.url).pathname;
const read = p => readFileSync(root + p, 'utf8');
const lines = [];
const ok = (n, c, e) => lines.push((c ? '✓ ' : '✗ ') + n + (e ? ' — ' + e : ''));
const t0 = Date.now();

const { ctx, run, srcs, loadErr, errs, warns } = bootArcade();
ok(`index.html 的 ${srcs.length} 支程式在 Node 裡載入都沒有錯誤`, loadErr.length === 0, loadErr.join('; '));
if (loadErr.length) process.exit(report('地下城快速測試(不開瀏覽器)', lines, []) ? 0 : 1);

/* ── 2. 牌、組合技、遺物都接得到效果 ── */
const arcSrc = srcs.filter(f => f.startsWith('js/arcade/')).map(read).join('\n');
const data = run(`(() => {
  const noFx = [], badCombo = [], noRelic = [];
  for (const s of ARC_SCHOOLS) {
    const D = arcDeck(s.id);
    D.cards.forEach(c => { if (!ArcFx[c.fx]) noFx.push(s.id + ':' + c.id); });
    D.combos.forEach(c => {
      if (!ArcFx[c.fx]) noFx.push(s.id + ':' + c.id);
      if (c.cards && c.cards.some(id => !D.cards.find(x => x.id === id))) badCombo.push(s.id + ':' + c.id);
    });
  }
  return { noFx, badCombo, relics: ARC_RELICS.filter(d => !ArcRelicFx[d.id]).map(d => d.id) };
})()`);
ok('每一張牌、每一個組合技都有對應的招式效果', data.noFx.length === 0, data.noFx.join(', '));
const noShape = run(`(() => { const out = [];
  for (const s of ARC_SCHOOLS) { const D = arcDeck(s.id);
    D.cards.concat(D.combos).forEach(c => { if (!ARC_CAST_SHAPES[c.fx]) out.push(s.id + ':' + c.id); }); }
  return out; })()`);
ok('每一張牌、每一個組合技都有施放範圍的形狀(01e-cast-shapes.js)', noShape.length === 0, noShape.join(', '));
ok('組合技用到的牌都在同一派的牌組裡', data.badCombo.length === 0, data.badCombo.join(', '));
/* 有些遺物的效果直接寫在招式裡(G.ownedRelic('isaNotch')),沒有獨立的 ArcRelicFx */
const noRelic = data.relics.filter(id => !new RegExp(`ownedRelic\\(\\s*['"]${id}['"]`).test(arcSrc));
ok('每一件遺物都有效果(ArcRelicFx 或招式裡的 ownedRelic)', noRelic.length === 0, noRelic.join(', '));

/* ── 3. 真的開一場來打 ── */
const res = await run(`(async () => {
  const G = ArcGame, R = { err: new Map(), silent: [], casts: 0, fx: 0, cards: 0, relics: 0, floor: 0, held: 0 };
  const note = (where, e) => {
    const k = where + ' :: ' + ((e && e.message) || e);
    if (!R.err.has(k)) R.err.set(k, ((e && e.stack) || '').split('\\n').slice(1, 3).join(' | '));
  };
  let now = 0;
  const step = (secs, where) => {
    for (let t = 0; t < secs; t += 1 / 30) {
      now += 33; __now = now;
      try { G.update(1 / 30); } catch (e) { note(where + ' / update', e); }
      try { G.draw && G.draw(); } catch (e) { note(where + ' / draw', e); }
      const due = __timers.filter(x => x.t <= now); __timers = __timers.filter(x => x.t > now);
      due.forEach(x => { try { x.fn(); } catch (e) { note(where + ' / timer', e); } });
    }
  };
  const schools = ARC_SCHOOLS.map(s => s.id);
  /* 跳出來的選單(遺物、商店、事件、營火)照樣畫,然後直接選第一個 */
  const ui = (k, fn) => { const orig = ArcUI[k].bind(ArcUI); ArcUI[k] = (...a) => fn(orig, ...a); };
  ui('relicChoice', (o, offers, done) => {
    try {
      o(offers, () => {});
      /* 「我的遺物」:每件持有的遺物都要列出來,Esc 回到選遺物、三件還在 */
      ArcUI.relicHeld();
      const h = ArcUI.heldRelicsHtml();
      const miss = ArcGame.relics.filter(r => !h.includes(escapeHtml(r.def.name)));
      if (miss.length) note('持有遺物清單', new Error('少了 ' + miss.map(r => r.def.name).join('、')));
      R.held++;
      ArcUI.togglePause();
      if (ArcUI._modal !== 'relic' || ArcUI._relicOffers !== offers) note('持有遺物清單', new Error('Esc 沒有回到選遺物'));
    } catch (e) { note('遺物選單', e); }
    ArcUI.closeModal(); done(offers[0] && offers[0].id);
  });
  R.nodes = [];
  /* 3.95.0:商店、工坊可以反覆進出,不會變成「用過」→ 自動走的人自己記去過哪幾間 */
  const been = new Set(), toVisit = r => ['shop', 'event', 'camp', 'kiln'].includes(r.kind) && !G.mz.used.has(r.id) && !been.has(r.id);
  ui('kiln', (o, k, go) => { R.nodes.push('kiln:' + k); been.add(G.mz.cur); try { G.p.gold += 100; o(k, () => {}); ArcUI.kilnDo(G.kilnState().v); if (ArcUI._kv && ArcUI._kv.sel && !ArcUI._kv.out && k !== 'fusion') note('熔爐', new Error('沒有做成')); ArcUI.fuseBook(() => {}); } catch (e) { note('熔爐', e); } ArcUI._kv = null; ArcUI.closeModal(); go(); });
  ui('shop', (o, s, go) => { R.nodes.push('shop'); been.add(G.mz.cur); try { o(s, () => {}); } catch (e) { note('商店', e); } ArcUI.closeModal(); go(); });
  ui('event', (o, s, go) => { R.nodes.push('event'); try { o(s, () => {}); } catch (e) { note('事件', e); } ArcUI.closeModal(); go(); });
  ui('camp', (o, go) => { R.nodes.push('camp'); try { o(() => {}); } catch (e) { note('營火', e); } ArcUI.closeModal(); go(); });
  ArcMeta.data = ArcMeta.blank(); ArcMeta.data.schools = schools.slice(); ArcMeta._key = { classId: null, uid: 'guest' };
  const opt = { stats: ArcMeta.startStats(), school: 'rune', schools, picked: true, floor: 1, control: 'keys',
    onSave: o => { try { ArcMeta.saveTower(o); } catch (e) { note('存檔', e); } },
    onFloorEnd: r => { try { return ArcMeta.settleFloor(r, 'bear-guardian'); } catch (e) { note('結算', e); return { dust: 0, got: [] }; } } };
  try { await G.start(__fake('host'), opt); } catch (e) { note('開場', e); return R; }
  step(2, '開場');

  /* 2b. 暫停四項(3.14.0 加「離開並結算」);其他都在「遊戲設定」;Esc 一層一層退回去 */
  R.menu = [];
  try {
    const bad = m => R.menu.push(m);
    const seen = {};
    const om = ArcUI.openModal;
    ArcUI.openModal = function (kind, html) { seen[kind] = html; return om.apply(this, arguments); };
    ArcUI.togglePause();
    const ph = seen.pause || '';
    if (ArcUI._modal !== 'pause' || !G.paused) bad('Esc 沒有打開暫停');
    ['繼續遊戲', '遊戲設定', '先離開', '離開並結算'].forEach(t => { if (!ph.includes(t)) bad('暫停少了「' + t + '」'); });
    ['組合表', '換成', '聲音', '出牌提示'].forEach(t => { if (ph.includes(t)) bad('暫停上不該有「' + t + '」'); });
    if ((ph.match(/class="arc-btn/g) || []).length !== 5) bad('暫停不是五顆按鈕(3.14.0 多了離開並結算、3.95.0 多了合成配方)');
    ArcUI.settings();
    const sh = seen.settings || '';
    ['操作方式', '出牌提示', '組合表', '聲音'].concat(ARC_CONTROLS.map(c => c.name)).forEach(t => { if (!sh.includes(t)) bad('設定少了「' + t + '」'); });
    const was = G.opt.control, other = ARC_CONTROLS.find(c => c.id !== was).id;
    ArcUI.switchControl(other);
    if (G.opt.control !== other || ArcUI._modal !== 'settings' || !G.paused) bad('在設定裡換操作方式後應該留在設定');
    ArcUI.switchControl(was);
    const h0 = ArcUI.hintOn();
    ArcUI.toggleHint();
    if (ArcUI.hintOn() === h0 || ArcMeta.data.hint !== !h0 || ArcUI._modal !== 'settings') bad('出牌提示開關沒有作用');
    ArcUI.toggleHint();
    ArcUI.showRecipes('settings');
    if (ArcUI._modal !== 'recipes' || !(seen.recipes || '').includes('回到設定')) bad('從設定打開組合表');
    ArcUI.togglePause();
    if (ArcUI._modal !== 'settings') bad('組合表按 Esc 沒有回到設定');
    ArcUI.togglePause();
    if (ArcUI._modal !== 'pause') bad('設定按 Esc 沒有回到暫停');
    ArcUI.togglePause();
    if (ArcUI._modal || G.paused) bad('暫停按 Esc 沒有回到戰鬥');
    ArcUI.showRecipes();
    if (!(seen.recipes || '').includes('回到戰鬥')) bad('右上角組合表應該回到戰鬥');
    ArcUI.togglePause();
    if (ArcUI._modal || G.paused) bad('右上角組合表按 Esc 沒有回到戰鬥');
    ArcUI.openModal = om;
  } catch (e) { R.menu.push('例外:' + e.message); note('暫停與設定', e); }

  /* 2c. 出牌提示:選了組合裡的一張,同組合的其他牌要亮;不能組合的不亮 */
  R.hint = { n: 0, miss: [] };
  try {
    const hand0 = G.hand, school0 = G.opt.school, sel0 = G.sel;
    for (const s of schools) {
      const D = arcDeck(s);
      G.opt.school = s;
      for (const c of D.combos) {
        const ids = c.cards || D.cards.filter(r => r.cat === c.need.cat).slice(0, c.need.n).map(r => r.id);
        if (ids.length < c.need?.n) continue;
        /* 手上放組合的牌,再補一張跟第一張湊不成任何組合的牌 */
        const lone = D.cards.find(r => !ids.includes(r.id) && !D.combos.some(x => arcFindCombo(s, [ids[0], r.id]))
          && !ids.slice(1).some(o => arcFindCombo(s, [ids[0], o, r.id])));
        G.hand = ids.map(id => ({ id, t: 0 })).concat(lone ? [{ id: lone.id, t: 0 }] : []);
        G.sel = [0];
        const fit = ArcUI.comboFits();
        R.hint.n++;
        for (let i = 1; i < ids.length; i++) if (!fit.has(i)) { R.hint.miss.push(s + ' ' + c.id + ' 少亮第 ' + (i + 1) + ' 張'); break; }
        if (lone && fit.has(ids.length)) R.hint.miss.push(s + ' ' + c.id + ' 不該亮的 ' + lone.id + ' 亮了');
      }
      G.sel = [];
      if (ArcUI.comboFits().size) R.hint.miss.push(s + ' 沒選牌也亮了');
    }
    G.hand = hand0; G.opt.school = school0; G.sel = sel0;
    ArcUI.refreshHand();
  } catch (e) { R.hint.miss.push('例外:' + e.message); note('出牌提示', e); }

  /* 2d. 施放範圍提示:選了牌就在地上出現那一招的灰色範圍、跟著瞄準方向轉;關掉或沒選牌就不見 */
  R.aim = { n: 0, miss: [] };
  try {
    const hand0 = G.hand, school0 = G.opt.school, S0 = G.S, sel0 = G.sel, face0 = G.p.face, ctl0 = G.opt.control;
    G.opt.control = 'face';   // 朝面向施法(測試用),範圍要跟著 face 轉
    const shown = () => ArcAim._cur && ArcAim._cache[ArcAim._cur] && ArcAim._cache[ArcAim._cur].visible;
    for (const s of schools) {
      const D = arcDeck(s);
      G.opt.school = s; G.S = D;   // recipe() 從 G.S 找牌
      const all = D.cards.map(c => ({ def: c, ids: [c.id] })).concat(D.combos.map(c => ({ def: c,
        ids: c.cards || D.cards.filter(r => r.cat === c.need.cat).slice(0, c.need.n).map(r => r.id) })));
      for (const { def, ids } of all) {
        G.hand = ids.map(id => ({ id, t: 0 }));
        G.sel = ids.map((_, i) => i);
        G.p.face = 1.1;
        G.draw();
        R.aim.n++;
        const g = ArcAim._cache[def.fx];
        if (ArcAim._cur !== def.fx || !shown() || !g.children.length) R.aim.miss.push(s + ' ' + def.id + ' 沒有顯示範圍');
        else if (Math.abs(ArcAim._root.rotation.y - 1.1) > 1e-6) R.aim.miss.push(s + ' ' + def.id + ' 沒有跟著面向轉');
      }
    }
    G.sel = [];
    G.draw();
    if (shown()) R.aim.miss.push('沒選牌還在顯示');
    G.sel = [0];
    ArcAim.toggle();
    G.draw();
    if (shown() || ArcMeta.data.aimHint !== false) R.aim.miss.push('設定關掉了還在顯示');
    ArcAim.toggle();
    if (ArcMeta.data.aimHint !== true) R.aim.miss.push('設定打不開');
    G.opt.school = school0; G.S = S0; G.hand = hand0; G.sel = sel0; G.p.face = face0; G.opt.control = ctl0;
    G.draw();
  } catch (e) { R.aim.miss.push('例外:' + e.message); note('施放範圍提示', e); }

  /* 2e. 卡面只留插畫/符號、屬性、效果數值、技能名色條;遺物卡帶稀有度外觀 */
  R.face = { n: 0, miss: [] };
  try {
    const school0 = G.opt.school, S0 = G.S;
    for (const s of schools) {
      const D = arcDeck(s);
      G.opt.school = s; G.S = D;
      for (const c of D.cards) {
        const h = ArcUI.cardHtml(c.id);
        R.face.n++;
        const eng = c.name.split('·')[0].trim();
        const text = h.replace(/<[^>]*>/g, ' ');   // 只看畫面上的字,不看圖檔路徑和滑過說明
        if (eng && eng !== c.zh && text.includes(eng)) R.face.miss.push(s + ' ' + c.id + ' 卡面還有英文名');
        if (!h.includes('arc-card-cat') || !h.includes('>' + c.zh + '<')) R.face.miss.push(s + ' ' + c.id + ' 少了技能名色條');
        if (ArcUI.cardArt(c.id) && !/arc-card-glyph[^>]*hidden/.test(h)) R.face.miss.push(s + ' ' + c.id + ' 有插畫還露出符號');
      }
    }
    G.opt.school = school0; G.S = S0;
    for (const d of ARC_RELICS) {
      const want = 'rar-' + (d.up ? 1 : d.rarity);
      if (!ArcUI.relicRar({ id: d.id, lv: 1 }).includes(want)) R.face.miss.push(d.id + ' 稀有度外觀不對');
    }
    /* 稀有度比例:通用和六派一樣。固定遺物 銅 10%、銀 50%、金 30%、幻彩 10%;
       可升級遺物 10% 的 III 階是幻彩。拿到幻彩 III 要有彩虹框,圖鑑也要看得到 */
    const pools = {};
    for (const d of ARC_RELICS) {
      const P = pools[d.pool] = pools[d.pool] || { fix: [0, 0, 0, 0, 0], up: 0, peak: 0 };
      if (d.up) { P.up++; if (arcRelicTier(d, 3) === 4) P.peak++; } else P.fix[d.rarity]++;
    }
    for (const [id, P] of Object.entries(pools)) {
      const n = P.fix.reduce((x, y) => x + y, 0), want = [0, 0.1, 0.5, 0.3, 0.1].map(f => f * n);
      if (P.fix.some((c, k) => c !== want[k])) R.face.miss.push(id + ' 固定遺物稀有度比例不對:' + P.fix.slice(1).join('/'));
      if (P.peak !== P.up / 10) R.face.miss.push(id + ' 幻彩 III 階數量不對:' + P.peak + '/' + P.up);
    }
    for (const d of ARC_RELICS.filter(x => arcRelicTier(x, 3) === 4)) {
      const lv = d.up ? 3 : 0;
      if (!ArcUI.relicRar({ id: d.id, lv }).includes('rar-4')) R.face.miss.push(d.id + ' 不是幻彩外觀');
      if (!ArcUI.relicMeta(d, lv || 1).endsWith('幻彩')) R.face.miss.push(d.id + ' 說明沒寫幻彩');
      if (d.up && !ArcUI.relicRar({ id: d.id, lv: 2 }).includes('rar-2')) R.face.miss.push(d.id + ' II 階應該是銀');
      if (typeof ArcLobby !== 'undefined' && ArcLobby.dexRelicHtml) {
        const pool0 = ArcLobby.dexPool; ArcLobby.dexPool = d.pool;
        const dex = ArcLobby.dexRelicHtml(); ArcLobby.dexPool = pool0;
        if (!/arc-dex-relic r4/.test(dex) || (d.up && !dex.includes('銅 → 銀 → 幻彩'))) R.face.miss.push(d.id + ' 圖鑑看不到幻彩');
      }
    }
    const om = ArcUI.openModal; let seen = '';
    ArcUI.openModal = (k, html) => { seen = html; };
    ArcUI._relicOffers = ARC_RELICS.slice(0, 3).map(d => ({ id: d.id, lv: 1 }));
    ArcUI.relicPick();
    if ((seen.match(/arc-choice is-rar rar-/g) || []).length !== 3) R.face.miss.push('選遺物畫面沒有稀有度外觀');
    /* 3.11.1:第四件遺物不能掉到下一排 —— 選遺物要用一排四張的格子 */
    ArcUI._relicOffers = ARC_RELICS.slice(0, 4).map(d => ({ id: d.id, lv: 1 }));
    ArcUI.relicPick();
    if (!/arc-choice-row arc-relic-row/.test(seen)) R.face.miss.push('選遺物畫面沒有用一排四張的格子');
    ArcUI._relicOffers = null; ArcUI.openModal = om;
  } catch (e) { R.face.miss.push('例外:' + e.message); note('卡面與遺物卡', e); }

  /* 3a. 自動走完第 1 層的迷宮:玩家不會死,能出牌就出;探索時先去還沒用過的分支房,
     再去下一間沒打過的戰鬥房,最後傳送門。走法:站到門口,讓 checkDoors 自己換房間 */
  R.maze = { rooms: 0, fights: 0, doorsShut: 0, doorsOpen: 0, entered: new Set(), portalEarly: 0, sizes: [] };
  try {
    const M = G.maze, rooms = M.rooms;
    R.maze.rooms = rooms.length;
    R.maze.fights = rooms.filter(r => r.kind === 'fight' || r.kind === 'boss').length;
    R.maze.kinds = rooms.map(r => r.kind).join(',');
    R.maze.size = [G.W * 2, G.H * 2];
  } catch (e) { note('迷宮', e); }
  const route = (from, goal) => {   /* 迷宮裡的最短路:回傳第一步的方向 */
    const rooms = G.maze.rooms, prev = new Map([[from, null]]), q = [from];
    while (q.length) {
      const id = q.shift();
      if (goal(rooms[id]) && id !== from) {
        let cur = id;
        while (prev.get(cur) && prev.get(cur).id !== from) cur = prev.get(cur).id;
        return prev.get(cur).dir;
      }
      for (const [dir, to] of Object.entries(rooms[id].links)) {
        if (prev.has(to)) continue;
        if (rooms[to].kind === 'portal' && G.mz.done.size < G.WAVES) continue;
        prev.set(to, { id, dir }); q.push(to);
      }
    }
    return null;
  };
  let lastRoom = -1;
  for (let f = 0; f < 30 * 900 && G.phase !== 'done'; f++) {
    if (G.p) G.p.hp = Math.max(G.p.hp, 500);
    if (G.mz && G.mz.cur !== lastRoom) {
      lastRoom = G.mz.cur; R.maze.entered.add(lastRoom);
      const r = G.room;
      if ((r.kind === 'fight' || r.kind === 'boss') && !G.mz.done.has(r.id)) R.maze.doorsShut += G.doorsOpen() ? 0 : 1;
    }
    if (G.phase === 'fight' && f % 10 === 0) {
      const i = G.hand.findIndex(h => h.id);
      if (i >= 0) { G.sel = [i]; G.p.energy = Math.max(G.p.energy, 60); try { G.cast(); } catch (e) { note('第 1 層出牌', e); } }
    }
    if (G.phase === 'explore' && f % 15 === 0) {
      try {
        const m = G.mz, here = G.room;
        if (toVisit(here)) { G.p.x = 0; G.p.z = 0.5; /* 走去碰攤位/石碑/營火 */ }
        else if (here.kind === 'portal') { G.p.x = 0; G.p.z = 0.5; }
        else {
          if (m.done.has(here.id)) R.maze.doorsOpen++;
          const dir = route(here.id, r => toVisit(r))
            || route(here.id, r => (r.kind === 'fight' || r.kind === 'boss') && !m.done.has(r.id))
            || route(here.id, r => r.kind === 'portal');
          if (!dir) note('迷宮', new Error('找不到路 在第 ' + here.id + ' 間'));
          else {
            const [dx, dz] = ArcMaze.DIRS[dir];
            G.p.x = dx * G.W; G.p.z = dz * G.H;
            G.moveCircle(G.p, 0, 0);
          }
        }
      } catch (e) { note('迷宮走路', e); }
    }
    step(1 / 30, '第 1 層 第 ' + G.wave + ' 間 第 ' + (G.sub || 0) + ' 波');
  }
  R.floor = G.phase === 'done' ? 1 : 0;
  R.stat1 = JSON.parse(JSON.stringify(ArcMeta.data.stats || {}));
  R.maze.doneRooms = G.mz ? G.mz.done.size : 0;
  R.maze.entered = R.maze.entered.size;
  /* 迷宮產生器:1000 座都要有 10 間戰鬥房、商店、事件,門兩邊對得起來,前後幾間的波數機率對 */
  R.gen = { bad: [], w1: [0, 0, 0], w10: [0, 0, 0] };
  try {
    for (let k = 0; k < 1000; k++) {
      const fl = 1 + (k % 20), M = ArcMaze.gen(fl, k * 7 + 3), rooms = M.rooms;
      const kinds = rooms.map(r => r.kind);
      const fights = rooms.filter(r => r.kind === 'fight' || r.kind === 'boss').length;
      if (fights !== 10) R.gen.bad.push(fl + ':戰鬥房 ' + fights);
      if (!kinds.includes('shop') || !kinds.includes('event') || kinds[0] !== 'start' || kinds[11] !== 'portal') R.gen.bad.push(fl + ':少了房間 ' + kinds.join(''));
      if (ArcMaze.isBossFloor(fl) !== (rooms[10].kind === 'boss')) R.gen.bad.push(fl + ':Boss 房不對');
      rooms.forEach(r => Object.entries(r.links).forEach(([d, to]) => {
        const o = rooms[to];
        if (!o || o.links[ArcMaze.OPP[d]] !== r.id || o.x !== r.x + ArcMaze.DIRS[d][0] || o.y !== r.y + ArcMaze.DIRS[d][1]) R.gen.bad.push(fl + ':門對不起來');
      }));
      rooms.filter(r => r.kind !== 'fight' && r.kind !== 'boss' && r.parent != null).forEach(r => { if (Object.keys(r.links).length !== 1) R.gen.bad.push(fl + ':分支不是死路'); });
      const r1 = rooms[1], r10 = rooms[10];
      if (r1.cnt) R.gen.w1[r1.cnt.length - 1]++;
      if (r10.cnt) R.gen.w10[r10.cnt.length - 1]++;
      if (rooms.some(r => r.cnt && r.cnt.some(n => n > 18 || n < 1))) R.gen.bad.push(fl + ':怪物數量超出範圍');
    }
    const again = JSON.stringify(ArcMaze.gen(4, 99)), again2 = JSON.stringify(ArcMaze.gen(4, 99));
    if (again !== again2) R.gen.bad.push('同一個種子蓋出不同的迷宮');
  } catch (e) { R.gen.bad.push('例外:' + e.message); }
  /* 存檔讀回來:在同一間、打過的房間還是打過 */
  R.save = [];
  try {
    if (!G.cp || !G.cp.maze || G.cp.maze.done.length !== 5 || G.cp.maze.cur == null) R.save.push('存檔點不是「第 5 間打完」那一刻');
    const sv = JSON.parse(JSON.stringify(G.snapshot()));
    if (!sv.maze || sv.maze.done.length !== G.mz.done.size) R.save.push('存檔裡沒有迷宮進度');
    const old = { floor: 1, wave: 4, school: 'rune', hp: 50, relics: [], run: {} };
    G.restore(old);
    if (G.mz.done.size !== 3 || G.wave !== 4 || G.room.d !== 4 || G.phase !== 'intro') R.save.push('舊存檔(第 4 波)沒有接到第 4 間:' + [G.mz.done.size, G.wave, G.room.d, G.phase].join(','));
    sv.floor = 1; G.restore(sv);
    if (G.mz.done.size !== R.maze.doneRooms) R.save.push('讀檔後打過的房間數不對');
    step(0.2, '讀檔');
    G._settled = false;
  } catch (e) { R.save.push('例外:' + e.message); note('讀檔', e); }
  /* 通關畫面還開著的話 cast() 會直接不做事,要先關掉 */
  ArcUI.closeModal();

  /* 每次 cast() 都要真的走到招式效果,不然下面「沒有例外」只是什麼都沒跑 */
  const castFx = G.castFx;
  G.castFx = function () { R.fx++; return castFx.apply(this, arguments); };

  /* 3b. 每一派的每一張牌、每一個組合技、大招 */
  const fill = where => {
    /* 怪把主角推進傳送門時會跳通關畫面,開著就出不了牌(原本就偶爾會這樣) */
    if (ArcUI.modalOpen()) { ArcUI.closeModal(); G._settled = false; }
    if (G.enemies.filter(e => e.hp > 0).length < 6) {
      const types = Object.keys(ARC_ENEMIES);
      for (let i = 0; i < 6; i++) {
        try { const e = G.spawnAt({ x: -6 + i * 2.4, z: -3 + (i % 2) * 2 }, types[i % types.length], { elite: i % 2 === 0 }); e.spawn = 0; }
        catch (e) { note(where + ' / 生怪', e); }
      }
    }
    if (!G.boss || G.boss.hp <= 0) {
      try { G.spawnBoss(['mini', 'boss', 'gate'][R.casts % 3]); G.boss.spawn = 0; } catch (e) { note(where + ' / 生 Boss', e); }
    }
    G.phase = 'fight';
    if (G.p) G.p.hp = Math.max(G.p.hp, 500);
    /* 3d 要怪打不死:怪死掉時的連鎖(例如冥王星屍爆)是殺死牠的那一招觸發的,不在這裡檢查 */
    if (R.tanky) G.enemies.forEach(e => { if (e.hp > 0) { e.hp = e.maxHp = 1e6; } });
  };
  const cast = (ids, where, secs) => {
    fill(where);
    G.p.energy = 999;
    while (G.hand.length < ids.length) G.hand.push({ id: null, t: 9 });
    ids.forEach((id, i) => { G.hand[i] = { id, t: 0 }; });
    G.sel = ids.map((_, i) => i);
    const r = G.recipe();
    if (!r.ok) { note(where + ' / 組不出來', r.why); G.sel = []; return; }
    const fx0 = R.fx;
    try { G.cast(); R.casts++; } catch (e) { note(where + ' / 施放', e); }
    if (R.fx === fx0) R.silent.push(where);
    step(secs, where);
  };
  for (const s of schools) {
    try { G.setSchool(s); } catch (e) { note('換流派 ' + s, e); continue; }
    const D = arcDeck(s);
    for (const c of D.cards) { cast([c.id], s + ' ' + c.id, 0.6); R.cards++; }
    for (const cb of D.combos) {
      const ids = cb.cards || D.cards.filter(c => c.cat === cb.need.cat).slice(0, cb.need.n).map(c => c.id);
      cast(ids, s + ' ' + cb.id, 0.8); R.cards++;
    }
    /* 3c. 這一派拿得到的每一件遺物(通用 + 本派),滿級 */
    for (const d of ARC_RELICS.filter(x => x.pool === s || (x.pool === 'gen' && s === schools[0]))) {
      G.relics = [];
      try { G.addRelic(d.id); if (d.up) { G.addRelic(d.id); G.addRelic(d.id); } } catch (e) { note('裝上遺物 ' + d.id, e); continue; }
      R.relics++;
      cast([D.cards[0].id], s + ' 遺物 ' + d.id, 0.3);
      const ult = D.combos.find(x => x.ult);
      if (ult) cast(ult.cards || D.cards.filter(c => c.cat === ult.need.cat).slice(0, ult.need.n).map(c => c.id), s + ' 遺物 ' + d.id + ' + 大招', 0.4);
      G.p.hp = 80;
      try { G.hurt(50, { elem: 'fire' }); } catch (e) { note('遺物 ' + d.id + ' / 受傷', e); }
      try { G.dash && G.dash(0, 2, 10); } catch (e) { note('遺物 ' + d.id + ' / 衝刺', e); }
      step(0.3, s + ' 遺物 ' + d.id);
    }
    G.relics = [];
  }
  R.stat2 = JSON.parse(JSON.stringify(ArcMeta.data.stats || {}));

  /* 3d. 持續效果(地形、子彈、延遲爆炸、倒戈)的傷害要算回放出它的那張牌:
     先出 A、馬上出 B,之後 A 留在場上的東西打到的每一下都要記在 A 名下。
     算錯的話煉金疊層、削韌性、塔羅分段會跟著算到 B 頭上 */
  const prep = ArcCombat.prep;
  const log = [];
  ArcCombat.prep = function (G2, e, o) {
    const r = prep.apply(this, arguments);
    if (r._cx && o.card && r._cx.kind === 'single') log.push([o.card, r._cx.def.id]);
    return r;
  };
  R.wrongBy = []; R.attrHits = 0; R.tanky = true;
  for (const s of schools) {
    G.setSchool(s);
    const D = arcDeck(s);
    D.cards.forEach((a, i) => {
      /* B 不能是「隨機放一張別的牌」那種(命運之杯),它可能剛好放出 A */
      const b = [1, 2, 3].map(k => D.cards[(i + k) % D.cards.length]).find(x => x.fx !== 'random' && x.id !== a.id);
      log.length = 0;
      cast([a.id], s + ' ' + a.id + ' 再接 ' + b.id, 0.2);
      cast([b.id], s + ' ' + b.id, 2);
      log.forEach(([card, by]) => {
        if (card !== a.id) return;
        R.attrHits++;
        if (by !== a.id && !R.wrongBy.includes(s + ' ' + a.id)) R.wrongBy.push(s + ' ' + a.id);
      });
    });
  }
  ArcCombat.prep = prep;

  /* 3e. 敵方子彈依怪物種類換長相(骨弓手射箭、咒術師射咒印球、三種 Boss 各有自己的子彈);
     同時存在的數量有上限,小怪的子彈飛到射程 + 4 格就消失 */
  R.shots = [];
  try {
    const bad = m => R.shots.push(m);
    const fresh = () => { G.clearArena(); G.phase = 'fight'; G.p.invuln = 999; G.p.x = 0; G.p.z = 2; };
    const shooter = (type, boss, setup) => {
      fresh();
      const e = G.spawnAt({ x: 0, z: -4 }, type, { boss });
      e.spawn = 0; e.cd = 0; e.mesh.visible = true;
      if (setup) setup(e);
      for (let t = 0; t < 40 && !G.ebullets.length; t++) step(1 / 30, '子彈 ' + type);
      return G.ebullets.slice();
    };
    const kindOf = (list, want, who) => {
      if (!list.length) return bad(who + ' 沒有射出子彈');
      const k = [...new Set(list.map(b => b.kind))];
      if (k.length !== 1 || k[0] !== want) bad(who + ' 的子彈是 ' + k.join('/') + ',應該是 ' + want);
      if (list.some(b => b.mesh.userData.ebKind !== want)) bad(who + ' 的子彈模型不是 ' + want);
      if (list.some(b => !b.mesh.children[0] || !b.mesh.children[0].isSprite)) bad(who + ' 的子彈第一個子物件要是光暈');
    };
    const arrows = shooter('archer');
    kindOf(arrows, 'arrow', '骨弓手');
    const reach = (ARC_ENEMIES.archer.range + 4) / ARC_ENEMIES.archer.bullet.speed;
    if (arrows[0] && Math.abs(arrows[0].life0 - reach) > 0.01) bad('骨弓手的箭沒有射程上限(life ' + arrows[0].life0 + ')');
    kindOf(shooter('caster'), 'hex', '咒術師');
    kindOf(shooter('knight', true, e => { e.step = 1; e.kitOff = true; }), 'blade', '霧影騎士');
    kindOf(shooter('treant', true, e => { e.step = 1; e.kitOff = true; }), 'thorn', '深淵樹妖');
    kindOf(shooter('warden', true, e => { e.step = 0; e.kitOff = true; }), 'chaos', '混沌守門者');
    fresh();
    const cap = G.low ? G.EB_CAP_LOW : G.EB_CAP;
    for (let i = 0; i < cap + 30; i++) G.enemyShot(0, -5, i * 0.1, 0.01, 1, 0xff8866, { kind: 'arrow' });
    if (G.ebullets.length !== cap) bad('小怪子彈超過上限:' + G.ebullets.length + ' / ' + cap);
    G.enemyShot(0, -5, 0, 0.01, 1, 0xff60b0, { kind: 'chaos', boss: true });
    if (G.ebullets.length !== cap || !G.ebullets[G.ebullets.length - 1].boss) bad('滿了的時候 Boss 的子彈應該擠掉一顆小怪的');
    step(0.2, '子彈上限');
    G.clearArena();
  } catch (e) { R.shots.push('例外:' + e.message); note('敵方子彈', e); }
  return R;
})()`, 'arcade-smoke');

/* 流派數據(08c-stats.js):打完第 1 層之後有記到東西;遺物的傷害算得出是哪一件;
   老師端彙整、排行榜排名算得對 */
const st = run(`(() => {
  const bad = [];
  const ep = ARC_TUNE_EPOCH, s1 = (${JSON.stringify(res.stat1)}), s2 = (${JSON.stringify(res.stat2)});
  const R1 = s1.by && s1.by[ep] && s1.by[ep].rune;
  if (!R1) bad.push('第 1 層打完沒有盧恩的數據');
  else {
    if (!(R1.clr && R1.clr[1] === 1)) bad.push('第 1 層通關沒有記到:' + JSON.stringify(R1.clr));
    if (!(R1.wv >= 10)) bad.push('每一小波的時間沒有記到(' + R1.wv + ' 波)');
    if (!(R1.wt > 0)) bad.push('波的秒數是 0');
    if (!Object.keys(R1.dmg || {}).some(k => k.startsWith('c:') || k.startsWith('k:'))) bad.push('沒有牌的傷害');
    if (!Object.keys(R1.rpick || {}).length) bad.push('沒有記到選了哪些遺物');
    if (!(R1.hit > 0)) bad.push('沒有單次最高傷害');
  }
  if (!(s1.tot && s1.tot.waves >= 10)) bad.push('總波數沒有記到');
  if (!(s1.best && s1.best.reach && s1.best.reach.rune === 1)) bad.push('到過的最深層沒有記到');
  /* 遺物的傷害:每一派都試過全部遺物,大部分要對得到是哪一件 */
  let named = 0, unknown = 0;
  Object.values((s2.by || {})[ep] || {}).forEach(S => Object.keys(S.dmg || {}).forEach(k => {
    if (k === 'r:?') unknown += S.dmg[k]; else if (k.startsWith('r:')) named += S.dmg[k];
  }));
  if (!named) bad.push('遺物的傷害一件都對不到');
  else if (unknown > named * 0.2) bad.push('對不到是哪一件遺物的傷害太多:' + unknown + ' / ' + named);
  const relicKeys = new Set(); Object.values((s2.by || {})[ep] || {}).forEach(S => Object.keys(S.dmg || {}).forEach(k => { if (k.startsWith('r:') && k !== 'r:?') relicKeys.add(k); }));
  for (const k of relicKeys) if (!ARC_RELICS.some(d => 'r:' + d.id === k)) bad.push('不存在的遺物 ' + k);
  /* 彙整:6 位學生用盧恩、2 位用塔羅 → 塔羅不夠 5 人,不顯示 */
  const mk = (sch, die, clr, sec) => ({ stats: { by: { [ep]: { [sch]: { die, clr, wv: 4, wt: sec * 4, clean: 1, hit: 50, dmg: { 'c:x': 30, 'r:?': 10 }, rpick: {} } } } } });
  const docs = [1, 2, 3, 4, 5, 6].map(i => mk('rune', { 2: 1 }, { 1: 1, 2: i > 3 ? 1 : 0 }, 10))
    .concat([mk('tarot', {}, { 1: 1, 2: 1, 3: 1 }, 5), mk('tarot', {}, { 1: 1 }, 5)]);
  const A = ArcStats.aggregate(docs, ep, 5);
  const ru = A.bySchool.rune, ta = A.bySchool.tarot;
  if (!(ru.students === 6 && ru.enough && !ta.enough && ta.students === 2)) bad.push('最少人數判斷錯:' + ru.students + '/' + ta.students);
  const f2 = ru.floors.find(f => f.floor === 2);
  if (!f2 || f2.die !== 6 || f2.clr !== 3 || Math.abs(f2.rate - 6 / 9) > 1e-9) bad.push('第 2 層陣亡率算錯:' + JSON.stringify(f2));
  if (ru.waveSecs !== 10) bad.push('每波平均秒數算錯:' + ru.waveSecs);
  if (ru.medianFloor !== 2) bad.push('到達層數中位數算錯:' + ru.medianFloor);
  if (Math.abs(ru.share[0].p - 0.75) > 1e-9 || !ru.share[1].name.startsWith('其他遺物')) bad.push('傷害占比算錯:' + JSON.stringify(ru.share));
  if (Math.abs(ru.pick + ta.pick - 1) > 1e-9) bad.push('選用率加起來不是 100%');
  /* 排行榜:只列名單上有的人,同分同名次 */
  const rows = [{ studentId: 'a', total: 5, clean: 3, sch: { rune: { f: 5, h: 200 } } },
                { studentId: 'b', total: 5, clean: 9, sch: { tarot: { f: 2, h: 900 } } },
                { studentId: 'c', total: 7, clean: 0, sch: {} },
                { studentId: 'zz', total: 99, clean: 99, sch: {} }];
  const names = { a: '甲', b: '乙', c: '丙' };
  const t = ArcStats.rank(rows, 'total', null, names);
  if (t.map(r => r.name + r.place).join() !== '丙1,乙2,甲2') bad.push('總通過層數排名錯:' + t.map(r => r.name + r.place).join());
  if (ArcStats.rank(rows, 'hit', 'tarot', names).map(r => r.name).join() !== '乙') bad.push('單次最高傷害要分流派');
  if (ArcStats.rank(rows, 'clean', null, names).some(r => r.studentId === 'zz')) bad.push('名單上沒有的人不該上榜');
  const b = ArcStats.boardOf({ cleared: 4, schoolFloors: { rune: 3, tarot: 1 }, stats: { best: { hit: { rune: 88 } }, tot: { clean: 12 } } });
  if (b.total !== 4 || b.clean !== 12 || b.sch.rune.f !== 3 || b.sch.rune.h !== 88 || b.sch.tarot.h !== 0) bad.push('排行榜那一份算錯:' + JSON.stringify(b));
  return { bad, named, unknown };
})()`, 'arcade-stats');
ok(`流派數據:打完一層記到通關、每波時間、牌和遺物的傷害(遺物傷害 ${st.named} 對得到是哪一件、${st.unknown} 對不到);彙整與排行榜排名算得對`,
   st.bad.length === 0, st.bad.slice(0, 6).join('; '));

/* 圖鑑(大廳左下角)與組合表:每一派、每一頁都畫得出來,組合技用卡牌插畫,沒有 undefined */
const dex = run(`(() => {
  const bad = [], n = { combos: 0, thumbs: 0, pages: 0 };
  const chk = (html, where) => {
    n.pages++;
    if (/undefined|NaN|\\[object/.test(html)) bad.push(where + ' 有 undefined/NaN');
  };
  try {
    Object.keys(ARC_DECKS).forEach(sc => {
      arcDeck(sc).combos.forEach(c => {
        const h = ArcUI.comboRowHtml(sc, c);
        n.combos++;
        const pics = (h.match(/arc-cthumb-pic/g) || []).length;
        n.thumbs += pics;
        const need = c.need ? arcDeck(sc).cards.filter(r => r.cat === c.need.cat).length : c.cards.length;
        if (pics !== need) bad.push(sc + ' ' + c.name + ' 卡牌圖示 ' + pics + ' / ' + need);
        if (!/<img src="assets\\/arcade\\/cards\\/card-/.test(h)) bad.push(sc + ' ' + c.name + ' 沒有卡牌插畫');
        chk(h, sc + ' ' + c.name);
      });
      ArcLobby.codex = 'card'; ArcLobby.dexSchool = sc;
      const h = ArcLobby.codexHtml();
      chk(h, '卡牌圖鑑 ' + sc);
      const cards = (h.match(/class="arc-dex-card"/g) || []).length;
      if (cards !== arcDeck(sc).cards.length) bad.push('卡牌圖鑑 ' + sc + ' 卡數 ' + cards);
    });
    ArcLobby.codex = 'mon';
    const hm = ArcLobby.codexHtml();
    chk(hm, '怪物圖鑑');
    const mons = (hm.match(/class="arc-dex-mon[ "]/g) || []).length;
    if (mons !== Object.keys(ARC_ENEMIES).length + Object.keys(ARC_BOSSES).length) bad.push('怪物圖鑑數量 ' + mons);
    ['gen'].concat(ARC_SCHOOLS.map(s => s.id)).forEach(pool => {
      ArcLobby.codex = 'relic'; ArcLobby.dexPool = pool;
      const h = ArcLobby.codexHtml();
      chk(h, '遺物圖鑑 ' + pool);
      const k = (h.match(/class="arc-dex-relic /g) || []).length;
      const want = ARC_RELICS.filter(r => r.pool === pool).length + ARC_FUSIONS.filter(r => r.pool === pool).length;   // 3.95.0:最下面多合成限定
      if (k !== want) bad.push('遺物圖鑑 ' + pool + ' ' + k + ' / ' + want);
    });
    ArcLobby.codex = null;
    /* 排行榜:四頁都畫得出來;同班的名字對得上,名冊上沒有的人不列,自己那一列標出來 */
    const keep = { bc: ArcLobby.boardClass, rows: ArcLobby._boardRows, all: StudentApp.allStudents, ci: StudentApp.classInfo, load: ArcLobby.loadBoard };
    try {
      ArcLobby.loadBoard = () => {};
      ArcLobby.boardClass = () => 'C1';
      StudentApp.allStudents = [{ id: 's1', name: '王同學' }, { id: 's2', name: '李同學' }, { id: 'me', name: '自己' }];
      StudentApp.classInfo = { classId: 'C1', studentId: 'me' };
      ArcLobby._boardRows = [
        { studentId: 's1', total: 9, clean: 40, sch: { rune: { f: 9, h: 300 }, tarot: { f: 2, h: 999 } } },
        { studentId: 's2', total: 4, clean: 4, sch: { rune: { f: 4, h: 120 } } },
        { studentId: 'other-class', total: 50, clean: 50, sch: { rune: { f: 50, h: 5000 } } }];
      ArcLobby.boardSchool = 'rune';
      ArcLobby.BOARD_TABS.forEach(([k]) => {
        ArcLobby.board = k;
        const h = ArcLobby.boardHtml();
        chk(h, '排行榜 ' + k);
        if (!h.includes('王同學')) bad.push('排行榜 ' + k + ' 少了同學');
        if (h.includes('other-class') || h.includes('5000')) bad.push('排行榜 ' + k + ' 列出了名冊上沒有的人');
      });
      ArcLobby.board = 'hit'; ArcLobby.boardSchool = 'tarot';
      const ht = ArcLobby.boardHtml();
      if (!ht.includes('999') || ht.includes('李同學')) bad.push('單次最高傷害沒有分流派');
      ArcLobby.boardClass = () => null;
      ArcLobby.board = 'total';
      const hl = ArcLobby.boardHtml();
      if (hl.includes('王同學') || !hl.includes('只看得到你自己')) bad.push('沒有全班資料時應該只列自己');
      ArcLobby.board = 'school';
      const home2 = ArcLobby.pageHtml();
      if (!/arc-home-board-btn/.test(home2) || !/data-kind="board"/.test(home2)) bad.push('大廳沒有排行榜鈕或視窗');
    } finally {
      ArcLobby.boardClass = keep.bc; ArcLobby._boardRows = keep.rows; StudentApp.allStudents = keep.all;
      StudentApp.classInfo = keep.ci; ArcLobby.loadBoard = keep.load; ArcLobby.board = null;
    }
    /* 流派數據(學生看的全校合計):只有合計的數字,不到 5 人的流派只給人數;三頁都畫得出來 */
    const keep2 = { sc: ArcLobby.sstatsClass, pub: ArcLobby._sstatsPub, load: ArcLobby.loadSchoolStats };
    try {
      const ep = ARC_TUNE_EPOCH;
      const stu = (i, sch) => ({ uid: 'u' + i, studentId: 'S' + i, name: '學生' + i, stats: { by: { [ep]: { [sch]: {
        die: { 2: 1 }, clr: { 1: 1, 2: i % 2 }, wv: 10, wt: 100, clean: 3, hit: 50 + i,
        dmg: { ['c:' + arcDeck(sch).cards[0].id]: 300, 'r:?': 100 }, rpick: { [ARC_RELICS.find(r => r.pool === 'gen').id]: 1 } } } } } });
      const docs = [1, 2, 3, 4, 5, 6].map(i => stu(i, 'rune')).concat([stu(7, 'tarot'), stu(8, 'tarot')]);
      const sum = ArcStats.pubSummary(ArcStats.aggregate(docs, ep, 5), 1766016000000);
      const js = JSON.stringify(sum);
      if (/學生\\d|"S\\d|"u\\d/.test(js)) bad.push('全校合計裡有學生的名字或學號');
      if (!sum.s.rune || sum.s.rune.n !== 6 || sum.s.rune.pick == null || !sum.s.rune.fl.length || !sum.s.rune.sh.length)
        bad.push('全校合計少了流派數字:' + JSON.stringify(sum.s.rune));
      if (!sum.s.tarot || sum.s.tarot.n !== 2 || 'pick' in sum.s.tarot) bad.push('不到 5 人的流派不應該有數字');
      ArcLobby.loadSchoolStats = () => {};
      ArcLobby.sstatsClass = () => 'C1';
      ArcLobby._sstatsPub = sum;
      ArcLobby.sstatsSchool = 'rune';
      ArcLobby.SSTATS_TABS.forEach(([k]) => {
        ArcLobby.sstats = k;
        const h = ArcLobby.schoolStatsHtml();
        chk(h, '流派數據 ' + k);
        if (k === 'sum' && (!h.includes('資料不足') || !/\\d+%/.test(h))) bad.push('流派數據概況少了數字或「資料不足」');
        if (k === 'school' && (!h.includes('第 2 層') || !h.includes('其他遺物'))) bad.push('流派細節少了每層陣亡率或傷害占比');
        if (k === 'log' && !h.includes(escapeHtml(ArcLobby.tuneParts(ARC_TUNE_LOG[0])[0].text).slice(0, 10))) bad.push('調整紀錄沒列出來');
      });
      ArcLobby.sstats = 'school'; ArcLobby.sstatsSchool = 'tarot';
      if (!ArcLobby.schoolStatsHtml().includes('要 5 位以上')) bad.push('不到 5 人的流派細節沒說資料不足');
      ArcLobby._sstatsPub = Object.assign({}, sum, { ep: 'old-epoch' });
      ArcLobby.sstats = 'sum';
      if (!ArcLobby.schoolStatsHtml().includes('還沒整理出來')) bad.push('上一期的合計不應該拿來顯示');
      ArcLobby.sstatsClass = () => null;
      const hl = ArcLobby.schoolStatsHtml();
      chk(hl, '流派數據 單機');
      if (!hl.includes('只用你自己玩的紀錄')) bad.push('沒有全校資料時應該說只用自己的紀錄');
      const home3 = ArcLobby.pageHtml();
      if (!/arc-home-stats-btn/.test(home3) || !/data-kind="sstats"/.test(home3)) bad.push('大廳沒有流派數據鈕或視窗');
      const dock = [...home3.matchAll(/class="arc-home-[a-z]+-btn arc-home-dock-btn" style="--dock-i:(\\d)"/g)].map(m => +m[1]).sort();
      if (dock.join() !== '0,1,2,3') bad.push('左下角四顆鈕沒有排成一列:' + dock.join());
    } finally {
      ArcLobby.sstatsClass = keep2.sc; ArcLobby._sstatsPub = keep2.pub; ArcLobby.loadSchoolStats = keep2.load;
      ArcLobby.sstats = null; ArcLobby.sstatsSchool = null;
    }
    const home = ArcLobby.pageHtml();
    if (!/arc-home-codex-btn/.test(home)) bad.push('大廳沒有圖鑑鈕');
  } catch (e) { bad.push('例外:' + e.message + ' ' + (e.stack || '').split('\\n')[1]); }
  return { bad, n };
})()`, 'arcade-codex');
ok(`圖鑑(卡牌、怪物、遺物)、排行榜、流派數據每一頁都畫得出來,左下角四顆鈕排成一列;組合表 ${dex.n.combos} 個組合都用卡牌插畫說明(${dex.n.thumbs} 個圖示)`,
  dex.bad.length === 0 && dex.n.combos > 0, dex.bad.slice(0, 6).join('; '));

const fmt = m => [...m].slice(0, 8).map(([k, v]) => k + (v ? ' (' + v + ')' : '')).join('; ');
ok(`自動走完第 1 層的迷宮:十間戰鬥房打完、出口開關、分支房、傳送門(房間 ${res.maze.size && res.maze.size.join('×')} 公尺,走過 ${res.maze.entered} 間,分支 ${res.nodes.join('、')})`,
  res.floor === 1 && res.maze.doneRooms === 10 && res.maze.fights === 10 && res.maze.doorsShut === 10 && res.maze.doorsOpen > 0
  && res.nodes.includes('shop') && res.nodes.includes('event') && res.maze.size && res.maze.size[0] === 52 && res.maze.size[1] === 34,
  JSON.stringify(res.maze));
ok(`迷宮產生器:1000 座都有 10 間戰鬥房、商店、事件、傳送門,門兩邊對得起來;第 1 間多半 1 波(${res.gen.w1.join('/')}),第 10 間多半 3 波(${res.gen.w10.join('/')})`,
  res.gen.bad.length === 0 && res.gen.w1[0] > res.gen.w1[2] && res.gen.w10[2] > res.gen.w10[0], res.gen.bad.slice(0, 6).join('; '));
ok('存檔記得迷宮進度;舊存檔(第幾波)讀進來接到第幾間', res.save.length === 0, res.save.join('; '));
ok('暫停只有繼續遊戲 / 遊戲設定 / 先離開;操作、組合表、聲音、出牌提示都在遊戲設定,Esc 一層層退回', res.menu.length === 0, res.menu.slice(0, 6).join('; '));
ok(`出牌提示:選一張牌,能一起組合的牌發亮、不能的不亮(六派 ${res.hint.n} 個組合)`, res.hint.n > 0 && res.hint.miss.length === 0, res.hint.miss.slice(0, 6).join('; '));
ok(`施放範圍提示:每一張牌、每一個組合選好時地上出現灰色範圍並跟著瞄準方向轉,沒選牌或關掉就不見(${res.aim.n} 招)`, res.aim.n > 0 && res.aim.miss.length === 0, res.aim.miss.slice(0, 6).join('; '));
ok(`卡面只留插畫、屬性、效果數值、技能名色條;遺物卡依稀有度換底色與框線,通用和六派稀有度比例一樣(${res.face.n} 張牌)`, res.face.n > 0 && res.face.miss.length === 0, res.face.miss.slice(0, 6).join('; '));
ok(`選遺物時「我的遺物」列出每一件持有的遺物,Esc 回到選遺物(看了 ${res.held} 次)`, res.held > 0);
ok('每一次出牌都真的放出了招式', res.casts > 0 && res.silent.length === 0, res.silent.slice(0, 8).join(', '));
ok(`六派 ${res.cards} 張牌和組合技、${res.relics} 件遺物實際施放都沒有例外(共 ${res.casts} 次)`, res.err.size === 0, fmt(res.err));
ok(`持續效果的傷害算回放出它的那張牌(檢查了 ${res.attrHits} 下)`, res.attrHits > 0 && res.wrongBy.length === 0,
   '算到下一張牌上的:' + res.wrongBy.slice(0, 8).join(', '));
ok('敵方子彈依怪物種類換長相(箭矢、咒印球、月刃、棘刺、混沌球),同時數量有上限、小怪子彈有射程', res.shots && res.shots.length === 0, (res.shots || []).join('; '));
ok('沒有 console.error', errs.length === 0, errs.slice(0, 5).map(e => e.split('\n').slice(0, 2).join(' | ')).join('; '));
ok('沒有 console.warn', warns.length === 0, warns.slice(0, 5).map(e => e.split('\n').slice(0, 2).join(' | ')).join('; '));
/* 施放範圍的形狀表是產生出來的:招式改了沒重產,地上的提示就會跟實際打的不一樣 */
const shapeChk = spawnSync(process.execPath, [new URL('../tools/build-cast-shapes.mjs', import.meta.url).pathname, '--check'], { encoding: 'utf8' });
ok('施放範圍形狀表(01e-cast-shapes.js)跟現在的招式一致', shapeChk.status === 0, (shapeChk.stdout + shapeChk.stderr).trim());
/* 3.62.0(使用者 12/28:柱狀技能的特效和實際傷害位置不同):直線、光束類的招式邊走邊放,
   畫出來的長條要躺在傷害判定裡、判定上要看得到長條(固定型停在原地,跟隨型一起走、一起轉) */
const beamChk = spawnSync(process.execPath, [new URL('../tools/audit-beams.mjs', import.meta.url).pathname, '--check'], { encoding: 'utf8' });
ok('直線光束的特效和傷害判定對齊(邊走邊放)', beamChk.status === 0, (beamChk.stdout + beamChk.stderr).trim().split('\n').slice(-8).join(' | '));
/* 3.62.0(使用者 12/28:不要出現會把自己卡在原地的技能):每一招放完按住走路,不能被定在原地 0.3 秒以上 */
const moveChk = spawnSync(process.execPath, [new URL('../tools/audit-move.mjs', import.meta.url).pathname, '--check'], { encoding: 'utf8' });
ok('沒有招式會把主角定在原地(放完可以邊走)', moveChk.status === 0, (moveChk.stdout + moveChk.stderr).trim().split('\n').slice(-6).join(' | '));
lines.push(`  (花了 ${((Date.now() - t0) / 1000).toFixed(0)} 秒)`);

process.exit(report('地下城快速測試(不開瀏覽器)', lines, []) ? 0 : 1);
