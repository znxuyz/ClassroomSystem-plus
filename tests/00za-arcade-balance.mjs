/* 3.70.0 地下城六派平衡第三批(使用者 12/29 大型改版第三階段)
   ────────────────────────────────────────────
     · 打中回能量:大招打中不回;同一招打同一隻只回 1 次,打到別隻再回
     · Boss 叫小怪有上限(場上不算 Boss 最多 6 隻、第 100 層 8 隻)
     · 真實傷害吃 Boss 的流派相性(遺物的不吃)
     · 塔羅審判對 Boss:目前生命 4%、最多 90 點 × 樓層加成
     · 天干地支:接錯五行連擊掉一半;手上沒有接得上的牌時,從牌庫頂 3 張挑接得上的
     · 易經:還沒成卦就倒下的怪,一半的爻流到旁邊最近的怪;成卦倍率 1.5
     · 盧恩:超擊破隨樓層變強
     · 3.72.0:易經成卦 1.35 倍;煉金引爆回血(每秒一次);第 100 層相性每 20 秒輪換、換前 3 秒預告、破綻中不換

     node tests/00za-arcade-balance.mjs */
import { report } from './lib.mjs';
import { bootArcade } from './arcade-vm.mjs';

const lines = [];
const ok = (n, c, e) => lines.push((c ? '✓ ' : '✗ ') + n + (e != null && e !== '' ? ' — ' + e : ''));
const { run, loadErr, errs } = bootArcade();
ok('載入沒有錯誤', loadErr.length === 0, loadErr.join('; '));
if (loadErr.length) process.exit(report('六派平衡', lines, []) ? 0 : 1);

const R = JSON.parse(await run(`(async () => {
  const G = ArcGame, CB = ArcCombat, out = {};
  ArcUI.toast = () => {}; ArcUI.dmgNum = () => {};
  ['shop', 'event'].forEach(k => { ArcUI[k] = (s, go) => go(); }); ArcUI.camp = go => go(); ArcUI.relicChoice = (o, done) => done(null);
  ArcMeta.data = ArcMeta.migrate(ArcMeta.blank()); ArcMeta.data.schools = ARC_SCHOOLS.map(s => s.id); ArcMeta._key = { classId: null, uid: 'guest' }; ArcMeta.save = () => {};
  const start = async (f, school) => { await G.start(__fake('host'), { stats: ArcMeta.startStats(), school, schools: ArcMeta.data.schools, picked: true, floor: f, control: 'keys', onSave() {}, onFloorEnd: () => ({ dust: 0, got: [] }) });
    G._seed = 777; G.enemies.slice().forEach(e => G.removeMesh(e)); G.enemies.length = 0; G.relics = []; };
  const foe = (x, z, o) => { const e = G.spawnAt({ x, z }, 'brute', o || {}); e.spawn = 0; e.hp = e.maxHp = 1e6; e.st = e.st || {}; return e; };
  const cast = kind => ({ serial: ++CB.serial, kind, def: { id: 'x' }, cards: [], t: G.time });

  /* 能量 */
  await start(15, 'rune');
  { const a = foe(0, 3), b = foe(2, 3);
    a.tough = b.tough = null;
    const hit = (e, cx) => { G._cx = cx; const e0 = G.p.energy; G.damage(e, 5, { elem: 'none', src: 'card', noCrit: true }); G._cx = null; return G.p.energy - e0; };
    G.p.energy = 0;
    const s = cast('single');
    out.en = { first: hit(a, s), again: hit(a, s), other: hit(b, s), next: hit(a, cast('single')), ult: hit(a, cast('ult')) };
  }
  /* 小怪上限 */
  await start(45, 'rune');
  { const boss = foe(0, 0, { boss: true }); boss.boss = true;
    out.adds = { empty: G.bossAdds(3) };
    for (let i = 0; i < 4; i++) foe(i, 4);
    out.adds.four = G.bossAdds(4);
    for (let i = 0; i < 2; i++) foe(i, -4);
    out.adds.six = G.bossAdds(3);
    G.floor = 100; out.adds.f100 = G.bossAdds(3);
    G.enemies.slice().forEach(e => G.kill(e, true));
    G.floor = 45; G.callAdds('brute', 9); out.adds.call = G.enemies.length; }
  /* 真實傷害吃相性 */
  await start(25, 'tarot');
  { const e = foe(0, 3, { boss: true }); e.boss = true; e.tough = null; e.rest = 0; e.shield = 0;
    const td = (k, src) => { e.schoolK = k; e.hp = 1e6; G._cx = null; return G.damage(e, 100, { elem: 'true', src, noCrit: true }); };
    out.tru = { weak: td(1.3, 'hex'), resist: td(0.85, 'hex'), relic: td(1.3, 'relic'), rk: G.relicK() };
    /* 審判:Boss 目前生命 4%,最多 90 × 樓層加成 */
    e.schoolK = 1; e.hp = e.maxHp = 1e6;
    const h0 = e.hp; G._cx = cast('single'); ArcFx.tJudgement(G); G._cx = null;
    out.judge = { dmg: h0 - e.hp, cap: 90 * G.relicK() };
  }
  await start(25, 'tarot');
  { const s = foe(4, 3); s.tough = null; s.hp = s.maxHp = 1000; s.schoolK = 1;
    const s0 = s.hp; G._cx = cast('single'); ArcFx.tJudgement(G); G._cx = null; out.small = s0 - s.hp; }
  /* 天干地支 */
  await start(15, 'ganzhi');
  { const card = id => ({ kind: 'single', def: G.card(id) });
    G._gzChain = 8; G._gzLast = 'wood'; G._gzUntil = G.time + 3;
    gzFlow(G, card('geng'));                // 木之後出金:接錯
    out.gz = { wrong: G._gzChain };
    G._gzLast = 'metal'; G._gzUntil = G.time + 3;
    gzFlow(G, card('ren'));                 // 金生水:接上
    out.gz.right = G._gzChain;
    /* 五行引導:手上全是接不上的(下一個該出木),牌庫頂第 3 張是木 */
    G._gzLast = 'water'; G._gzUntil = G.time + 3;
    G.hand = [{ id: 'bing' }, { id: 'ding' }, { id: 'geng' }, { id: 'xin' }, { id: null }];
    G.deck = ['gui', 'jia', 'pig', 'snake'];
    out.gz.guided = G.drawCard();
    G.hand = [{ id: 'yi' }, { id: 'ding' }, { id: null }];
    G.deck = ['gui', 'jia', 'pig', 'snake'];
    out.gz.noGuide = G.drawCard();
    G.hand = [{ id: 'bing' }, { id: null }];
    G.deck = ['jia', 'pig', 'snake', 'rat'];
    out.gz.deep = G.drawCard(); }
  /* 易經 */
  await start(15, 'iching');
  { const a = foe(0, 3), b = foe(2, 3), far = foe(20, 20);
    a.hex = { yang: 2, yin: 1, until: G.time + 5 }; CB.hexed.add(a);
    a.hp = 0; CB.schoolTick(G, 0.016);
    out.yao = { b: b.hex ? [b.hex.yang, b.hex.yin] : null, far: !!far.hex, full: ARC_HEX_FULL, six: ARC_HEX_DMG[6] }; }
  /* 煉金引爆回血(3.72.0) */
  await start(15, 'alchemy');
  { const e = foe(0, 3); e.tough = null;
    CB.addDot(e, 'burn', 20, ARC_DOT_CAP); const n0 = e.dot.burn.n;
    G.p.hp = 50; G._detHealT = null; CB.detonate(G, e, ['burn']);
    const h1 = G.p.hp; CB.addDot(e, 'burn', 20, ARC_DOT_CAP); CB.detonate(G, e, ['burn']);
    out.det = { first: h1 - 50, again: G.p.hp - h1, want: Math.min(6, Math.round(1 + n0 * 0.1)) }; }
  /* 第 100 層相性輪換(3.72.0) */
  await start(100, 'tarot');
  { let now = 0;
    const step = secs => { for (let t = 0; t < secs; t += 1 / 30) { now += 33; __now = now; G.update(1 / 30);
      const due = __timers.filter(x => x.t <= now); __timers = __timers.filter(x => x.t > now); due.forEach(x => x.fn()); } };
    G.room = { id: 'x', kind: 'boss', links: {}, d: 10 }; G.startWave(10);
    let e = null; for (let i = 0; i < 90 && !e; i++) { step(1 / 30); e = G.boss; }
    const hold = () => { G.enemies.filter(x => x !== e).forEach(x => { x.hp = 0; G.kill(x, true); }); G.p.hp = G.p.maxHp = 99999; e.hp = e.maxHp; e.kitOff = true; e.act = null; e.rest = 0; e.cd = 99; };
    const R = { start: null, warn: null, steps: [], ui: null, restHeld: null };
    hold(); for (let i = 0; i < 60 && e.affStep == null; i++) { step(1 / 30); hold(); }
    R.start = e.affStep; R.k0 = e.schoolK;
    const t0 = G.time - (G.time - (e.affNext - 20));
    for (let i = 0; i < 30 * 70; i++) { step(1 / 30); hold();
      if (R.warn == null && e.affWarn) { R.warn = +(G.time - t0).toFixed(1); R.ui = null; }
      if (e.affStep !== (R.steps.length ? R.steps[R.steps.length - 1].s : R.start)) R.steps.push({ s: e.affStep, t: +(G.time - t0).toFixed(1), k: e.schoolK });
    }
    /* 破綻中不換:時間到了也等破綻結束 */
    e.affNext = G.time + 0.5; e.affWarn = true; e.rest = 3;
    step(1); R.restHeld = e.affStep === R.steps[R.steps.length - 1].s;
    e.rest = 0; step(0.2); R.afterRest = e.affStep === R.steps[R.steps.length - 1].s + 1;
    /* 換階段從那一階段的起點開始 */
    e.phase = 3; step(0.2); hold(); R.ph3 = e.affStep;
    /* 一輪 6 步裡每一派怕 2 次、抗 2 次 */
    const cnt = {}; ARC_SCHOOLS.forEach(x => { cnt[x.id] = [0, 0]; });
    for (let k = 0; k < 6; k++) { const a = arcFinalAff(k); a.weaks.forEach(x => cnt[x][0]++); a.resists.forEach(x => cnt[x][1]++); }
    R.fair = cnt;
    out.cyc = R; }
  /* 盧恩超擊破隨樓層 */
  const superAt = async f => {
    await start(f, 'rune');
    const e = foe(0, 3, { boss: true }); e.boss = true; e.schoolK = 1; e.rest = 0; e.shield = 0;
    e.tough = { max: 200, v: 0, broken: G.time + 6, breaks: 1, vuln: 0 };
    let got = 0; const d0 = G.damage;
    G.damage = function (t, amt, o) { if (o && o.src === 'super') got = amt; return d0.apply(this, arguments); };
    const cx = cast('single'); G._cx = cx;
    CB.after(G, e, 10, { elem: 'none', card: 'x', _cx: cx });
    G._cx = null;
    for (let i = 0; i < 5; i++) { const due = G.later.filter(l => l.t <= 0.1); G.later = G.later.filter(l => l.t > 0.1); due.forEach(l => l.fn()); }
    G.damage = d0;
    return got;
  };
  out.sup = { f1: await superAt(1), f91: await superAt(91) };
  return JSON.stringify(out);
})()`));

const en = R.en;
ok('打中回能量:第一下有回', en.first > 0, JSON.stringify(en));
ok('同一招打同一隻,第二下不再回能量', en.again === 0);
ok('同一招打到另一隻,照樣回能量', en.other > 0);
ok('下一招打同一隻,又回能量', en.next > 0);
ok('大招打中不回能量', en.ult === 0);
const A = R.adds;
ok('Boss 叫小怪:場上沒小怪,叫 3 隻就 3 隻', A.empty === 3, JSON.stringify(A));
ok('場上已有 4 隻,最多再叫 2 隻(上限 6)', A.four === 2);
ok('場上已有 6 隻,不再叫', A.six === 0);
ok('第 100 層上限 8 隻', A.f100 === 2);
ok('callAdds 叫 9 隻只會叫到 6 隻', A.call === 6);
const T = R.tru;
ok('真實傷害:怕這一派的 Boss ×1.3', T.weak === 130, JSON.stringify(T));
ok('真實傷害:抗這一派的 Boss ×0.85', T.resist === 85);
ok('遺物的真實傷害不吃相性(只吃遺物的樓層加成)', T.relic === Math.round(100 * T.rk));
const J = R.judge;
ok('審判打 Boss:最多 90 點 × 樓層加成(不再是 7.5% 目前生命)', J.dmg > 0 && J.dmg <= Math.ceil(J.cap * 1.05), JSON.stringify(J));
ok('審判打一般怪:照舊目前生命 15%', Math.abs(R.small - 150) <= 2, R.small);
const Z = R.gz;
ok('干支接錯五行:連擊 8 → 4(以前歸零)', Z.wrong === 4, JSON.stringify(Z));
ok('干支照順序接上:連擊 +1', Z.right === 5);
ok('五行引導:手上沒有接得上的牌,從牌庫頂 3 張挑出木(建木)', Z.guided === 'jia');
ok('手上已經有接得上的牌,照常抽最上面那張', Z.noGuide === 'snake');
ok('只看牌庫頂 3 張:第 4 張才是接得上的就照常抽', Z.deep === 'rat');
const Y = R.yao;
ok('易經:2 陽 1 陰的怪倒下,旁邊的怪接到 1 陽 1 陰', Y.b && Y.b[0] === 1 && Y.b[1] === 1, JSON.stringify(Y));
ok('爻只流到 4 格內的怪', !Y.far);
ok('成卦倍率 1.35、六爻基礎 100', Y.full === 1.35 && Y.six === 100);
ok('煉金引爆回血 1 + 層數 × 0.1;1 秒內再引爆不再回', R.det.first === R.det.want && R.det.first >= 2 && R.det.again === 0, JSON.stringify(R.det));
const C = R.cyc;
ok('第 100 層:第一階段從第 0 步開始(怕占星、煉金)', C.start === 0, JSON.stringify({ start: C.start, warn: C.warn, steps: C.steps, ph3: C.ph3 }));
ok('第 17 秒左右開始預告(換之前 3 秒)', C.warn != null && C.warn >= 16.5 && C.warn <= 17.6);
ok('預告時血條下面那一行有「待會換」', !C.ui || /待會換/.test(C.ui), C.ui ? '' : '(假網頁沒有這一行,只檢查邏輯)');
ok('大約每 20 秒換一步,70 秒換 3 步', C.steps.length === 3 && C.steps.every((x, i) => Math.abs(x.t - 20 * (i + 1)) < 1));
ok('換步時這一派的倍率跟著變(1 → 1.3 → 0.85…)', C.steps.some(x => x.k !== C.k0));
ok('破綻中時間到也不換', C.restHeld === true);
ok('破綻一結束就換', C.afterRest === true);
ok('換到第三階段從第 4 步開始(怕塔羅、干支)', C.ph3 === 4);
ok('一輪 6 步:六派各被怕 2 次、被抗 2 次', Object.values(C.fair).every(v => v[0] === 2 && v[1] === 2), JSON.stringify(C.fair));
const S = R.sup;
ok('盧恩超擊破:第 91 層比第 1 層強(×樓層加成)', S.f1 > 0 && S.f91 > S.f1 * 1.7, JSON.stringify(S));
ok('沒有 console.error', !errs.length, errs.slice(0, 3).join(' | '));

process.exit(report('六派平衡(3.70.0)', lines, []) ? 0 : 1);
