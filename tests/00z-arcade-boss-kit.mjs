/* 3.69.0 地下城 Boss 戰鬥機制第二層(js/arcade/03g-boss-kit.js,使用者 12/29 大型改版第一階段)
   ────────────────────────────────────────────
     · 40 層有 Boss 的樓層,每一隻都照自己的節奏出招、出得了新招、血量到了放必殺技
     · 必殺技放完進破綻:不出招、受傷 ×1.3、削韌 ×2;蓄力中被擊破 → 打斷、破綻 4 秒
     · 重複出現的 Boss 有進階型(霧影騎士 0~4 型、樹妖 / 守門者 0~3 型、41 層以後的回聲)
     · 每一個新招、每一個必殺技直接放一次都不會丟錯;主角站在房間另一角、離預告很遠時新招打不到
     · 第 100 層三階段 + 剩 10% 的終焉都會放

     node tests/00y-arcade-boss-kit.mjs */
import { report } from './lib.mjs';
import { bootArcade } from './arcade-vm.mjs';

const lines = [];
const ok = (n, c, e) => lines.push((c ? '✓ ' : '✗ ') + n + (e ? ' — ' + e : ''));
const { run, loadErr, errs } = bootArcade();
ok('載入沒有錯誤', loadErr.length === 0, loadErr.join('; '));
if (loadErr.length) process.exit(report('Boss 機制', lines, []) ? 0 : 1);

const res = JSON.parse(await run(`(async () => {
  const G = ArcGame, out = { err: [], fights: {}, direct: {} };
  const note = (w, e) => { const k = w + ' :: ' + ((e && e.message) || e); if (!out.err.includes(k)) out.err.push(k); };
  let now = 0;
  const step = (secs, w) => { for (let t = 0; t < secs; t += 1 / 30) { now += 33; __now = now;
    try { G.update(1 / 30); } catch (e) { note(w, e); }
    const due = __timers.filter(x => x.t <= now); __timers = __timers.filter(x => x.t > now); due.forEach(x => { try { x.fn(); } catch (e) { note(w + ' timer', e); } }); } };
  ArcUI.toast = () => {}; ArcUI.dmgNum = () => {};
  ['shop', 'event'].forEach(k => { ArcUI[k] = (s, go) => go(); }); ArcUI.camp = go => go(); ArcUI.relicChoice = (o, done) => done(null);
  ArcMeta.data = ArcMeta.migrate(ArcMeta.blank()); ArcMeta.data.schools = ARC_SCHOOLS.map(s => s.id); ArcMeta._key = { classId: null, uid: 'guest' }; ArcMeta.save = () => {};
  const start = async f => { await G.start(__fake('host'), { stats: ArcMeta.startStats(), school: 'rune', schools: ArcMeta.data.schools, picked: true, floor: f, control: 'keys', onSave() {}, onFloorEnd: () => ({ dust: 0, got: [] }) });
    G._seed = 12345; G.enemies.slice().forEach(e => G.removeMesh(e)); G.enemies.length = 0; };
  const floors = []; for (let f = 1; f <= 100; f++) if (G.floorKind(f) !== 'normal') floors.push(f);
  for (const f of floors) {
    await start(f);
    G.room = { id: 'x', kind: 'boss', links: {}, d: 10 }; G.startWave(10);
    let e = null, hurts = 0, restT = 0, restMul = null, toughMul = null, newMoves = 0, ults = [];
    const h0 = G.hurt; G.hurt = function () { hurts++; };
    for (let i = 0; i < 30 * 80; i++) {
      step(1 / 30, f + ' Boss');
      if (!e && G.boss) e = G.boss;
      if (!e) continue;
      G.enemies.filter(x => x !== e).forEach(x => { x.hp = 0; G.kill(x, true); });
      G.p.x = Math.sin(i / 25) * 6; G.p.z = Math.cos(i / 25) * 5; G.p.hp = G.p.maxHp = 9999;
      if (i % 30 === 0 && e.hp > 0) G.damage(e, e.maxHp * 0.022, { elem: 'true', src: 'relic', noCrit: true });
      if (e.kit && e.kit.cur && !ults.includes(e.kit.cur)) ults.push(e.kit.cur);
      if (e.rest > 0) {
        restT += 1 / 30;
        if (restMul == null) {
          /* 破綻中受傷 ×1.3、削韌 ×2 */
          const hp = e.hp; e.hp = e.maxHp; const r = e.rest;
          const a = G.damage(e, 100, { elem: 'none', src: 'relic', noCrit: true });
          e.rest = 0; e.hp = e.maxHp; const b = G.damage(e, 100, { elem: 'none', src: 'relic', noCrit: true });
          e.rest = r; e.hp = hp; restMul = +(a / b).toFixed(2);
          if (e.tough) { const T = e.tough, v0 = T.v, br = T.broken; T.broken = 0; T.v = 9999;
            const cx = { serial: 9e6 + i, kind: 'single', def: { id: 'tiwaz' } }; G.liveCast = () => cx;
            ArcCombat.after(G, e, 1, { elem: 'phys', card: 'tiwaz', _cx: cx }); const d1 = 9999 - T.v;
            const r2 = e.rest; e.rest = 0; T.v = 9999; cx.serial++; ArcCombat.after(G, e, 1, { elem: 'phys', card: 'tiwaz', _cx: cx }); const d2 = 9999 - T.v; e.rest = r2;
            delete G.liveCast; T.v = v0; T.broken = br; toughMul = d2 ? +(d1 / d2).toFixed(2) : null; }
        }
      }
      if (G.enemies.indexOf(e) < 0) break;
    }
    G.hurt = h0;
    out.fights[f] = { type: e && e.type, tier: e && e.kit && e.kit.tier, echo: !!(e && e.kit && e.kit.echo), pi: e && e.kit && e.kit.pi, ults, restT: +restT.toFixed(1), restMul, toughMul, hurts, dead: !!e && G.enemies.indexOf(e) < 0 };
  }

  /* 蓄力中被擊破 → 打斷、破綻 4 秒 */
  await start(45);
  G.room = { id: 'x', kind: 'boss', links: {}, d: 10 }; G.startWave(10);
  step(3, 'interrupt');
  { const e = G.boss; e.cd = 99; e.hp = e.maxHp * 0.55; step(0.2, 'interrupt');
    const charging = !!(e.kit && e.kit.charge && e.act === e.kit.charge);
    ArcCombat.breakEnemy(G, e, 'phys'); ArcCombat.interrupt(G, e); step(1.7, 'interrupt');
    out.interrupt = { charging, rest: +(e.rest || 0).toFixed(1), restAct: !!(e.act && e.act.rest), ult: !!e.kit.ult }; }

  /* 每一個新招與必殺技直接放:不丟錯;主角站在遠處角落(離預告很遠)新招打不到 */
  const types = Object.keys(ArcBossKit.ULTS);
  for (const type of types) {
    const f = { knight: 48, treant: 35, warden: 40, chaostrue: 100 }[type] || [45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95].find(x => G.bossType(x) === type);
    await start(f);
    G.room = { id: 'x', kind: 'boss', links: {}, d: 10 }; G.startWave(10); step(2.2, type);
    const e = G.boss; if (!e) { out.direct[type] = 'no boss'; continue; }
    e.cd = 999;
    const r = { moves: [], ult: null };
    const P = ArcBossKit.patternOf(e) || [];
    const kit = ArcBossKit;
    for (const m of [...new Set(P.filter(x => typeof x === 'string'))]) {
      G.p.x = 0; G.p.z = 0; e.x = 0; e.z = -6;
      let hurts = 0; const h0 = G.hurt; G.hurt = function () { hurts++; };
      try { kit.MOVES[m](G, e, { aTo: 0, S: 1, dmgK: 1, D: 10, shot: () => {}, ring: () => {} }); } catch (err) { note(type + ' move ' + m, err); }
      /* 等預告畫好,主角躲到房間對角 */
      step(0.05, m); G.p.x = G.W - 1.2; G.p.z = G.H - 1.2; e.x = -G.W + 3; e.z = -G.H + 3;
      step(4, m);
      e.act = null; G.hurt = h0;
      r.moves.push(m + ':' + hurts);
    }
    try { e.kit.cur = type === 'chaostrue' ? 'last' : 'h60'; G.p.x = 3; G.p.z = 3; e.x = 0; e.z = -4; const d = kit.ULTS[type](G, e, { aTo: 0, S: 1, dmgK: 1, D: 10, shot: () => {}, ring: () => {} }); r.ult = d; step(d + 1, type + ' ult'); }
    catch (err) { note(type + ' ult', err); }
    out.direct[type] = r;
  }
  out.tiers = { knight: [3, 13, 23, 33, 43].map(f => ArcBossKit.tierOf('knight', f)), treant: [5, 15, 25, 35].map(f => ArcBossKit.tierOf('treant', f)), warden: [10, 20, 30, 40].map(f => ArcBossKit.tierOf('warden', f)) };
  return JSON.stringify(out);
})()`));

ok('跑的時候沒有丟錯', !res.err.length, res.err.slice(0, 4).join(' | '));
for (const [f, x] of Object.entries(res.fights)) {
  ok(`${f} 層 ${x.type}${x.echo ? '(回聲)' : ''} 第 ${x.tier} 型:放了必殺技 ${x.ults.join(',')}、有破綻、打得倒`, x.ults.length >= 1 && x.restT >= 2 && x.dead, JSON.stringify(x));
  if (x.restMul != null) ok(`${f} 層破綻中受傷 ×1.3`, Math.abs(x.restMul - 1.3) < 0.06, String(x.restMul));
  if (x.toughMul != null) ok(`${f} 層破綻中削韌 ×2`, Math.abs(x.toughMul - 2) < 0.06, String(x.toughMul));
}
const hitFloors = Object.values(res.fights).filter(x => x.hurts > 0).length;
ok('Boss 的招打得到走來走去的主角(九成以上的樓層)', hitFloors >= Object.keys(res.fights).length * 0.9, hitFloors + ' / ' + Object.keys(res.fights).length);
const fa = res.fights;
ok('大 Boss 放兩次必殺技(60%、25%),第一型樹妖一次', fa[45].ults.length === 2 && fa[95].ults.length === 2 && fa[5].ults.length === 1 && fa[35].ults.length === 2, JSON.stringify([fa[5].ults, fa[35].ults, fa[45].ults]));
ok('守門者:41 層以後兩個階段各一次、第一型混沌守門者只有第二階段', fa[50].ults.join() === 'p1,p2' && fa[10].ults.join() === 'p2' && fa[20].ults.join() === 'p1,p2', JSON.stringify([fa[10].ults, fa[20].ults, fa[50].ults]));
ok('第 100 層:三個階段 + 剩 10% 的終焉', ['p1', 'p2', 'p3', 'last'].every(k => fa[100].ults.includes(k)), fa[100].ults.join());
ok('霧影騎士 1~48 層五型、樹妖與混沌守門者四型', res.tiers.knight.join() === '0,1,2,3,4' && res.tiers.treant.join() === '0,1,2,3' && res.tiers.warden.join() === '0,1,2,3', JSON.stringify(res.tiers));
ok('41 層以後上一區的大 Boss 當小 Boss 時是回聲(也會放必殺技)', fa[53].echo && fa[63].echo && fa[93].echo && fa[53].ults.length === 1, JSON.stringify([fa[53], fa[63]]));
ok('蓄力中被擊破:必殺技取消、破綻 4 秒(擊破僵直 1.5 秒後還在破綻)', res.interrupt.charging && res.interrupt.rest >= 2 && res.interrupt.restAct && !res.interrupt.ult, JSON.stringify(res.interrupt));
for (const [t, r] of Object.entries(res.direct)) {
  ok(`${t}:新招和必殺技直接放都正常`, r && r.ult > 0, JSON.stringify(r));
  /* 雷十字第二下、鍛造壓床第二輪是追著主角現在的位置(要邊走邊躲),不算 */
  if (r && r.moves) ok(`${t}:主角躲到房間對角,新招打不到`, r.moves.filter(m => !/^(cross|press):/.test(m)).every(m => /:0$/.test(m)), r.moves.join(' '));
}
ok('沒有 console.error', !errs.length, errs.slice(0, 3).join(' | '));
process.exit(report('Boss 機制(必殺技、破綻、進階型)', lines, []) ? 0 : 1);
