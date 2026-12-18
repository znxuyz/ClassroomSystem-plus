/* 天賦樹(3.11.0)
   ────────────────────────────────────────────
   基礎修練併進天賦樹,樹拉長到第 100 層,另加流派天賦;同時改了敵人成長和遺物強度。
   不開瀏覽器,用 tests/arcade-vm.mjs 檢查:
     · 舊天賦和基礎修練花的星塵全部退回,新玩家不會被退
     · 小天賦照通關層數開放、要先點前一格;流派天賦看那個流派自己的層數
     · 整棵樹點滿後屬性沒有壞掉(沒有 NaN、手牌上限 7)
     · 開局選遺物、再看看、不屈、大招變便宜真的有作用
     · 六派點滿整棵樹打一段都沒有例外
     · 第 100 層敵人血量約是第 1 層的 15 倍,遺物在深層變強

     node tests/00g-arcade-talents.mjs */
import { report } from './lib.mjs';
import { bootArcade } from './arcade-vm.mjs';

const lines = [];
const ok = (n, c, e) => lines.push((c ? '✓ ' : '✗ ') + n + (e ? ' — ' + e : ''));

const { run, loadErr, errs, warns } = bootArcade();
ok('載入沒有錯誤', loadErr.length === 0, loadErr.join('; '));
if (loadErr.length) process.exit(report('天賦樹', lines, []) ? 0 : 1);

/* ── 1. 退星塵 ── */
const m = run(`(() => {
  const old = ArcMeta.migrate(Object.assign(ArcMeta.blank(), { dust: 5, talents: ['hp1', 'atk1'], train: { hp: 2, atk: 1 } }));
  const fresh = ArcMeta.migrate(ArcMeta.blank());
  const again = ArcMeta.migrate(Object.assign({}, old));
  return { dust: old.dust, back: old.talRefund, talents: old.talents.length, train: Object.keys(old.train).length, v: old.talV,
    freshBack: fresh.talRefund, freshV: fresh.talV, againDust: again.dust };
})()`);
/* 舊天賦 30 + 30,修練生命兩級 40 + 60,攻擊一級 50 */
ok('舊天賦和基礎修練的星塵全部退回', m.back === 210 && m.dust === 215, JSON.stringify(m));
ok('退完舊天賦和修練清空', m.talents === 0 && m.train === 0 && m.v === 2);
ok('已經換過新樹的存檔不會再退一次', m.againDust === 215, m.againDust);
ok('新玩家沒有退星塵的提示', !m.freshBack && m.freshV === 2, JSON.stringify(m));

/* ── 2. 解鎖規則 ── */
const g = run(`(() => {
  ArcMeta.data = ArcMeta.migrate(ArcMeta.blank()); ArcMeta.save = () => {};
  const d = ArcMeta.data; d.dust = 1e9;
  const first = ARC_TREE.find(n => n.kind === 'small' && n.stage === 0 && n.need === 'root');
  const second = ARC_TREE.find(n => n.need === first.id);
  const stage2 = ARC_TREE.find(n => n.kind === 'small' && n.stage === 1);
  const sch = ARC_SCHOOL_TALENTS.find(n => n.school === 'rune');
  const out = {};
  out.secondBefore = ArcMeta.canBuyTal(second);
  out.first = ArcMeta.buyTal(first.id);
  out.secondAfter = ArcMeta.canBuyTal(second);
  out.stage2Locked = ArcMeta.canBuyTal(stage2);
  d.cleared = 10;
  ARC_TREE.filter(n => n.stage === 0).forEach(n => { for (let i = 0; i < n.max; i++) ArcMeta.buyTal(n.id); });
  out.stage2Open = ArcMeta.canBuyTal(stage2) || ArcMeta.talNeedOk(stage2) === false;
  out.stage2Gate = ArcMeta.talGateOk(stage2);
  out.schLocked = ArcMeta.talGateOk(sch);
  d.schoolFloors.rune = 10;
  out.schOpen = ArcMeta.canBuyTal(sch);
  const before = d.dust; ArcMeta.buyTal(sch.id); out.schCost = before - d.dust;
  out.spent = ArcMeta.talSpent() === 1e9 - d.dust;
  out.count = ARC_TREE.length + ARC_SCHOOL_TALENTS.length;
  out.lastGate = Math.max(...ARC_TREE.map(n => n.gate || 0));
  return out;
})()`);
ok('要先點前一格才點得到下一格', g.secondBefore === false && g.first === true && g.secondAfter === true, JSON.stringify(g));
ok('第二段要通關 10 層才開', g.stage2Locked === false && g.stage2Gate === true && g.stage2Open, JSON.stringify(g));
ok('流派天賦看那個流派自己通關的層數', g.schLocked === false && g.schOpen === true && g.schCost === 500, JSON.stringify(g));
ok('花掉的星塵算得對', g.spent);
ok(`整棵樹排到第 100 層(共 ${g.count} 格)`, g.lastGate === 100, g.lastGate);

/* ── 3. 點滿整棵樹 ── */
const full = run(`(() => {
  ArcMeta.data = ArcMeta.migrate(ArcMeta.blank());
  ARC_TREE.concat(ARC_SCHOOL_TALENTS).forEach(n => { ArcMeta.data.tal[n.id] = n.max; });
  const st = ArcMeta.startStats();
  const bad = Object.keys(st).filter(k => typeof st[k] !== 'number' || !isFinite(st[k]));
  const html = ArcLobby.talentTab ? ArcLobby.talentTab() : '';
  return { bad, hand: st.Hand_Capacity, hp: st.Max_HP, base: ARC_STATS.Max_HP, ult: Math.max(10, ARC_ENERGY.ultimate - st.T_UltCost), html: html.length,
    nodes: (html.match(/arc-tal-node/g) || []).length };
})()`);
ok('點滿整棵樹後屬性都是正常的數字', full.bad.length === 0, full.bad.join(', '));
ok('手牌上限還是 7', full.hand <= 7, full.hand);
ok('點滿生命比原本高很多', full.hp > full.base * 2, `${full.base} → ${full.hp}`);
ok('天賦頁畫得出來', full.html > 1000 && full.nodes > 50, `${full.nodes} 格`);

/* ── 4. 開一場來打 ── */
const res = await run(`(async () => {
  const G = ArcGame, out = { err: [], picks: [], titles: [] };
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
  const orig = ArcUI.relicChoice.bind(ArcUI);
  ArcUI.relicChoice = (offers, done, opts) => {
    try { orig(offers, () => {}, opts); } catch (e) { note('遺物選單', e); }
    out.titles.push((opts && opts.title) || '');
    out.picks.push(offers.map(o => arcRelicTier(ARC_RELICS.find(d => d.id === o.id), o.lv)));
    ArcUI.closeModal(); done(offers[0] && offers[0].id);
  };
  ['shop', 'event'].forEach(k => { ArcUI[k] = (s, go) => go(); });
  ArcUI.camp = go => go();
  const schools = ARC_SCHOOLS.map(s => s.id);
  ArcMeta.data = ArcMeta.migrate(ArcMeta.blank()); ArcMeta.data.schools = schools.slice(); ArcMeta._key = { classId: null, uid: 'guest' };
  ArcMeta.save = () => {};
  ARC_TREE.concat(ARC_SCHOOL_TALENTS).forEach(n => { ArcMeta.data.tal[n.id] = n.max; });
  out.runs = {};
  for (const sc of schools) {
    out.titles = []; out.picks = [];
    const opt = { stats: ArcMeta.startStats(), school: sc, schools, picked: true, floor: 40, control: 'keys',
      onSave: () => {}, onFloorEnd: () => ({ dust: 0, got: [] }) };
    try { await G.start(__fake('host'), opt); } catch (e) { note(sc + ' 開場', e); continue; }
    step(1.5, sc + ' 開場');
    const R = { startPicks: out.titles.filter(t => t.includes('有備而來')).length, relics: G.relics.length,
      reroll: G.canRelicReroll(), ult: G.ultCost(), gold: G.p.gold, casts: 0 };
    R.firstGood = (out.picks[0] || []).every(t => t >= 3);
    const offers = G.relicOffer(3);
    const re = G.relicReroll(offers);
    R.rerolled = !!(re && re.length) && G.canRelicReroll() === 0;
    for (let i = 0; i < 40; i++) {
      step(0.3, sc + ' 打');
      if (!G.p || G.phase === 'dead') break;
      G.p.energy = 100;
      const h = (G.hand || []).length;
      G.sel = i % 5 === 4 && h >= 3 ? [0, 1, 2] : (h ? [i % h] : []);
      if (G.sel.length) { try { G.cast(); R.casts++; } catch (e) { note(sc + ' 出牌', e); } }
    }
    /* 不屈:血打光會再站起來一次 */
    try {
      G.p.shield = 30; G.hurt(40, {}); G.p.invuln = 0;
      G.p.hp = 1; G.p.shield = 0; G.p.invuln = 0; G.hurt(9999, {});
      R.revived = G.p.hp > 0 && G.phase !== 'dead';
    } catch (e) { note(sc + ' 不屈', e); }
    out.runs[sc] = R;
    try { G.stop && G.stop(); } catch (e) {}
  }
  /* 敵人成長與遺物加深 */
  const s1 = G.scale(1), s100 = G.scale(100);
  G.floor = 100; const k100 = G.relicK(); G.floor = 1; const k1 = G.relicK();
  out.scale = { hp: Math.round(s100.hp / s1.hp * 10) / 10, dmg: Math.round(s100.dmg / s1.dmg * 10) / 10, k1, k100 };
  return JSON.stringify(out);
})()`);
const r = JSON.parse(res);
ok('六派點滿整棵樹打一段都沒有例外', r.err.length === 0, r.err.slice(0, 6).join(' | '));
for (const [sc, R] of Object.entries(r.runs)) {
  ok(`${sc}:開局先選 3 件遺物,第一件是金或幻彩`, R.startPicks === 3 && R.relics >= 3 && R.firstGood, JSON.stringify(R));
  ok(`${sc}:再看看一層一次、大招 ${R.ult} 能量、開局金幣 ${R.gold}`, R.rerolled && R.ult === 42 && R.gold >= 30, JSON.stringify(R));
  ok(`${sc}:不屈讓血打光時再站起來`, R.revived === true, JSON.stringify(R));
  ok(`${sc}:有實際出牌`, R.casts > 10, R.casts);
}
ok('第 100 層敵人血量約第 1 層的 15 倍、傷害約 5 倍', r.scale.hp > 13 && r.scale.hp < 17 && r.scale.dmg > 4.5 && r.scale.dmg < 5.5, JSON.stringify(r.scale));
ok('遺物在第 100 層強 99%', r.scale.k1 === 1 && Math.abs(r.scale.k100 - 1.99) < 1e-9, JSON.stringify(r.scale));
ok('沒有 console.error', errs.length === 0, errs.slice(0, 3).join(' | '));
ok('沒有 console.warn', warns.length === 0, warns.slice(0, 3).join(' | '));

process.exit(report('天賦樹', lines, []) ? 0 : 1);
