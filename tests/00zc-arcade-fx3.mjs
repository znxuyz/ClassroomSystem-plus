/* 3.73.0 特效 3.0(js/arcade/04w*.js,特效庫 vfx-library 0.90.0;使用者 12/30「秘儀地城全特效系統重製」)
   ────────────────────────────────────────────
     · 新版開著時裝上,登記的特效項目夠多(敵人、精英、Boss、遺物、狀態、命中、場景、召喚物、流派、覺醒)
     · 20 種怪:出場、打、打倒,特效有出來、沒有錯
     · 12 種精英詞綴、15 種 Boss 登場與擊敗、230 件遺物取得與發動、9 種狀態與 4 種持續傷害,都沒有錯
     · 狀態結束特效會收掉(不會一直留在怪身上)
     · 特效只改長相:同樣一下傷害,開新版和關新版算出來一樣
     · 三檔畫質:低 ≤ 中 ≤ 高,高畫質也在 04u 上限以內
     · 備戰「操作」分頁有「閃光」「畫面晃動」兩列;選「減少晃動」之後畫面不晃
     · 一路下來 2.0 沒有自動退回原本的
     node tests/00zc-arcade-fx3.mjs */
import { report } from './lib.mjs';
import { bootArcade } from './arcade-vm.mjs';

const lines = [];
const ok = (n, c, e) => lines.push((c ? '✓ ' : '✗ ') + n + (e != null && e !== '' ? ' — ' + e : ''));
const { run, loadErr, errs } = bootArcade();
ok('載入沒有錯誤', loadErr.length === 0, loadErr.join('; '));
if (loadErr.length) process.exit(report('特效 3.0', lines, []) ? 0 : 1);

const R = JSON.parse(await run(`(async () => {
  const G = ArcGame, out = { foes: {}, err: null };
  ArcUI.toast = () => {}; ArcUI.dmgNum = () => {};
  ['shop', 'event'].forEach(k => { ArcUI[k] = (s, go) => go(); }); ArcUI.camp = go => go(); ArcUI.relicChoice = (o, done) => done(null);
  ArcMeta.data = ArcMeta.migrate(ArcMeta.blank()); ArcMeta.data.schools = ARC_SCHOOLS.map(s => s.id); ArcMeta._key = { classId: null, uid: 'guest' }; ArcMeta.save = () => {};
  let now = 0, TIER = 'high';
  const step = secs => { for (let t = 0; t < secs; t += 1 / 30) { now += 33; __now = now;
    try { G.update(1 / 30); } catch (e) { out.err = out.err || String(e && e.stack || e).slice(0, 300); }
    if (ArcVfx.tier !== TIER) ArcVfx.setTier(TIER);
    const due = __timers.filter(x => x.t <= now); __timers = __timers.filter(x => x.t > now); due.forEach(x => { try { x.fn(); } catch (e) {} }); } };
  const start = async (f, sc) => { await G.start(__fake('host'), { stats: ArcMeta.startStats(), school: sc || 'rune', schools: ArcMeta.data.schools, picked: true, floor: f, control: 'keys', onSave() {}, onFloorEnd: () => ({ dust: 0, got: [] }) });
    G._seed = 4242; clear(); G.phase = 'fight'; G.plan = []; };
  const clear = () => { G.enemies.slice().forEach(e => { try { G.removeMesh(e.mesh); G.removeMesh(e.tele); } catch (er) {} }); G.enemies.length = 0; G.boss = null; };
  const tough = () => { G.p.hp = G.p.maxHp = 99999; G.p.energy = 999; };
  const F = ArcFx3, cnt = () => { const X = ArcDirector.X; if (!X) out.xGone = out.xGone || new Error().stack.slice(0, 200); return X ? (X.items || []).length : 0; }; const X = ArcDirector.X || {};
  await start(1);
  out.on = { fx3: !!F.on, x: !!(ArcDirector.X && ArcDirector.X.on), dir: ArcDirector.on, defer: arcVfx2Defer.errs.slice(0, 2) };
  out.ids = F.ids().length;
  out.kinds = ['foe.', 'elite.', 'boss.', 'relic.', 'status.', 'hit.', 'env.', 'summon.', 'school.', 'wake.', 'chain.'].map(p => p + F.ids().filter(i => i.startsWith(p)).length);
  const e0 = ArcDirector.errs.length;
  /* 20 種怪 */
  for (const k of Object.keys(ARC_ENEMIES)) {
    clear(); tough();
    const p0 = Object.assign({}, F.plays);
    const e = G.spawnAt({ x: 0, z: G.p.z - 4 }, k, { delay: 0.05, elite: !!ARC_ENEMIES[k].eliteOnly });
    step(4); tough();
    if (G.enemies.indexOf(e) >= 0) { G.damage(e, 5, { elem: 'phys', src: 'card' }); step(0.2); e.hp = 1; G.damage(e, 50, { elem: 'phys', src: 'card' }); }
    step(1);
    const got = Object.keys(F.plays).filter(i => i.startsWith('foe.' + k + '.') && (F.plays[i] || 0) > (p0[i] || 0));
    out.foes[k] = got.map(i => i.split('.')[2]);
  }
  /* 精英詞綴 */
  out.aff = 0;
  for (const a of Object.keys(ARC_AFFIXES)) { clear(); tough(); const e = G.spawnAt({ x: 0, z: G.p.z - 4 }, 'brute', { delay: 0.05, elite: true }); if (e) { e.affix = [a]; } step(5); if (e && G.enemies.indexOf(e) >= 0) { e.hp = 1; G.damage(e, 50, { elem: 'phys', src: 'card' }); } step(1); out.aff++; }
  /* Boss:每一種登場與擊敗 */
  out.boss = [];
  const floorOf = {}; for (let f = 1; f <= 100; f++) { if (G.floorKind(f) === 'normal') continue; const t = G.bossType(f); if (!floorOf[t]) floorOf[t] = f; }
  for (const [type, f] of Object.entries(floorOf)) {
    await start(f); tough(); G.room = { id: 'x', kind: 'boss', links: {}, d: 10 }; G.startWave(10);
    let e = null; for (let i = 0; i < 90 && !e; i++) { step(1 / 30); e = G.boss; }
    if (!e) continue;
    step(2); for (let i = 0; i < 80 && G.enemies.indexOf(e) >= 0; i++) { tough(); e.hp = Math.min(e.hp, 1); G.damage(e, e.maxHp, { elem: 'true', src: 'relic', noCrit: true }); step(0.25); } step(2);
    out.boss.push(type + (G.enemies.indexOf(e) >= 0 ? '(活著)' : '') + ':' + ((F.plays['boss.' + type + '.spawn'] || 0) > 0 ? 'S' : '-') + ((F.plays['boss.' + type + '.death'] || 0) > 0 ? 'D' : '-'));
  }
  /* 遺物:每一件拿到、放幾招 */
  await start(5); out.relics = 0;
  for (const d of ARC_RELICS) { G.relics.length = 0; tough(); try { G.addRelic(d.id); out.relics++; } catch (e) { out.err = out.err || 'relic ' + d.id + ': ' + e; } step(0.15); }
  G.relics.length = 0;
  ARC_RELICS.filter(d => ArcRelicFx[d.id] && ArcRelicFx[d.id].onHit).slice(0, 3).forEach(d => G.addRelic(d.id));
  clear(); for (let i = 0; i < 3; i++) { const e = G.spawnAt({ x: i * 1.4 - 1.4, z: G.p.z - 3.5 }, 'wisp', { delay: 0.01 }); e.hp = e.maxHp = 400; e.speed = 0; e.cd = 999; }
  step(0.2);
  const D = arcDeck('rune');
  for (let i = 0; i < 4; i++) { tough(); G.hand[0] = { id: D.cards[i % 3].id, t: 0 }; G.sel = [0]; try { G.cast(); } catch (e) {} step(0.6); }
  out.relicFire = Object.keys(F.plays).filter(i => /^relic\\.[^.]+\\.(?!get|peak)/.test(i)).length;
  G.relics.length = 0;
  /* 狀態:掛上、會收掉 */
  out.st = {};
  for (const k of ['slow', 'stun', 'wet', 'weaken', 'vuln', 'freeze', 'turn', 'charm', 'blind']) {
    clear(); const e = G.spawnAt({ x: 0, z: G.p.z - 3 }, 'brute', { delay: 0.01 }); e.speed = 0; e.cd = 999; step(0.2);
    const a = cnt(); G.status(e, k, 1.5); step(0.4); const on = cnt() - a; step(2.5);
    out.st[k] = { on, played: F.plays['status.' + k] || 0, left: cnt() - a };
  }
  for (const k of ['burn', 'poison', 'bleed', 'corrode']) { clear(); const e = G.spawnAt({ x: 0, z: G.p.z - 3 }, 'brute', { delay: 0.01 }); e.speed = 0; e.cd = 999; step(0.2); ArcCombat.addDot(e, k, 4, 9); step(1.5); out.st['dot.' + k] = { played: F.plays['status.dot.' + k] || 0 }; }
  /* 只改長相:同一下傷害開關新版一樣 */
  const dmgOnce = () => { clear(); G._seed = 99; const e = G.spawnAt({ x: 0, z: G.p.z - 3 }, 'brute', { delay: 0.01 }); e.hp = e.maxHp = 9999; step(0.1); G._seed = 99; const r = G.damage(e, 37, { elem: 'fire', src: 'card', noCrit: true }); return [r, e.hp]; };
  const a1 = dmgOnce(); F.on = false; const a2 = dmgOnce(); F.on = true;
  out.same = JSON.stringify(a1) === JSON.stringify(a2) ? 'same' : JSON.stringify([a1, a2]);
  /* 三檔畫質:同一組(Boss 登場 + 精英 + 遺物 + 狀態) */
  out.tiers = {};
  for (const t of ['low', 'mid', 'high']) {
    TIER = t; ArcVfx.setTier(t); step(5); clear(); tough();
    const a = cnt(); let mx = 0;
    for (let i = 0; i < 4; i++) { const e = G.spawnAt({ x: i * 1.5 - 2.2, z: G.p.z - 4 }, 'brute', { delay: 0.05, elite: true }); if (e) e.affix = ['shield', 'aura']; }
    step(0.2); G.enemies.forEach(e => { G.status(e, 'stun', 2); G.status(e, 'slow', 2); ArcCombat.addDot(e, 'burn', 3, 9); });
    G.addRelic('dawnStone'); G.addRelic('turtle');
    for (let i = 0; i < 30; i++) { step(1 / 30); mx = Math.max(mx, cnt() - a); }
    out.tiers[t] = mx; G.relics.length = 0;
  }
  TIER = 'high'; ArcVfx.setTier('high');
  /* 減少晃動 / 減少閃光 */
  out.row = /arcCalm_flash/.test(ArcLobby.controlTab()) && /arcCalm_shake/.test(ArcLobby.controlTab());
  ArcFxCalm.set('shake', true); G.shake = 1; step(0.1); out.shake = G.shake; ArcFxCalm.set('shake', false);
  out.dirErrs = ArcDirector.errs.slice(e0, e0 + 3); out.fxErrs = F.errs.slice(0, 3);
  out.v2 = { on: ArcDirector.on, fell: !!(typeof ArcVfx2 !== 'undefined' && ArcVfx2.state && ArcVfx2.state().fellBack) };
  return JSON.stringify(out);
})()`));

ok('新版開著時特效 3.0 裝上', R.on.fx3 && R.on.x, JSON.stringify(R.on));
ok('登記的新版特效項目 ≥ 900 項(每一類都有)', R.ids >= 900 && R.kinds.every(s => +s.replace(/^\D+/, '') > 0), R.ids + ' 項:' + R.kinds.join(' '));
const FO = Object.entries(R.foes);
ok('20 種怪都有出場特效', FO.length >= 20 && FO.every(([, a]) => a.includes('spawn')), FO.filter(([, a]) => !a.includes('spawn')).map(([k]) => k).join(' '));
ok('20 種怪都有倒下特效(自爆怪看爆炸)', FO.every(([k, a]) => a.includes('death') || (k === 'bomber' && a.includes('blast'))), FO.filter(([k, a]) => !a.includes('death')).map(([k, a]) => k + ':' + a.join('/')).join(' '));
ok('12 種精英詞綴都跑過', R.aff >= 12, R.aff);
ok('15 種 Boss 都有登場與擊敗特效', R.boss.length >= 15 && R.boss.every(s => /:SD$/.test(s)), R.boss.join(' '));
ok('230 件遺物都裝得上,沒有錯', R.relics >= 230, R.relics);
ok('遺物發動時有遺物徽章', R.relicFire > 0, R.relicFire);
const ST = Object.entries(R.st);
ok('9 種狀態掛上就有特效', ST.filter(([k]) => !/^dot/.test(k)).every(([, v]) => v.played > 0), ST.map(([k, v]) => k + ':' + v.played).join(' '));
ok('狀態結束特效收掉(不會一直留著)', ST.filter(([k]) => !/^dot/.test(k)).every(([, v]) => v.left <= 2), ST.filter(([k]) => !/^dot/.test(k)).map(([k, v]) => k + ':' + v.left).join(' '));
ok('4 種持續傷害有特效', ST.filter(([k]) => /^dot/.test(k)).every(([, v]) => v.played > 0));
ok('特效只改長相:同一下傷害開關新版一樣', R.same === 'same', R.same);
const ti = R.tiers;
ok('三檔畫質:低 ≤ 中 ≤ 高,高畫質在 04u 上限(260)以內', ti.low <= ti.mid && ti.mid <= ti.high && ti.high <= 260 && ti.low < ti.high, JSON.stringify(ti));
ok('備戰「操作」有「閃光」「畫面晃動」兩列', R.row);
ok('選「減少晃動」之後畫面不晃', R.shake === 0, R.shake);
ok('特效 3.0 沒有出錯', !R.fxErrs.length && !R.dirErrs.length, R.fxErrs.concat(R.dirErrs).join(' | '));
ok('2.0 一路沒有自動退回原本的', R.v2.on && !R.v2.fell, JSON.stringify(R.v2));
ok('執行中沒有例外', !R.err && !R.xGone, (R.err || '') + (R.xGone || ''));
ok('沒有 console.error', !errs.length, errs.slice(0, 3).join(' | '));

process.exit(report('特效 3.0(3.73.0)', lines, []) ? 0 : 1);
