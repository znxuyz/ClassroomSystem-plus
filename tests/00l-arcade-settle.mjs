/* 地下城結算動畫(3.18.0,使用者 12/21 選 A+C)
   ────────────────────────────────────────────
     · 這一層的數據(08d-run-stats.js)記得到:小怪 / 精英分開、Boss 擊敗秒數、造成與承受傷害、
       回復、護盾、出牌與組合技、最高一擊、撿到的金幣、每件遺物是第幾間拿的
     · 數據跟著快照存,讀回來還在;新的一層從 0 開始
     · 評價:滿分 100,S / A / B / C 的分界與每一項的上限
     · 結算畫面:路線 11 個點(起點 + 10 間)、存檔點、Boss 層放 Boss、遺物排在拿到的那一間下面、
       評價章、按鈕;舊存檔沒有 picks 時遺物排成一列

     node tests/00l-arcade-settle.mjs */
import { report } from './lib.mjs';
import { bootArcade } from './arcade-vm.mjs';

const lines = [];
const ok = (n, c, e) => lines.push((c ? '✓ ' : '✗ ') + n + (e ? ' — ' + e : ''));

const { run, loadErr, errs, warns } = bootArcade();
ok('載入沒有錯誤', loadErr.length === 0, loadErr.join('; '));
if (loadErr.length) process.exit(report('地下城結算動畫', lines, []) ? 0 : 1);

const r = JSON.parse(await run(`(async () => {
  const G = ArcGame, out = { err: [] };
  const note = (w, e) => out.err.push(w + ' :: ' + ((e && e.message) || e));
  ArcMeta.data = ArcMeta.blank(); ArcMeta.data.schools = ['rune']; ArcMeta._key = { classId: null, uid: 'guest' };
  ArcMeta.save = () => {};
  ArcUI.toast = () => {}; ArcUI.banner = () => {};
  let shown = null;
  const fr = ArcSettle.show.bind(ArcSettle);
  ArcSettle.show = function (run, res) { shown = fr(run, res); return shown; };
  try {
    await G.start(__fake('host'), { stats: ArcMeta.startStats(), school: 'rune', schools: ['rune'], picked: true, floor: 3, control: 'keyboard',
      onSave: () => {}, onFloorEnd: () => ({ dust: 77, got: [], ticket: false }) });
    G.enemies.slice().forEach(e => G.removeMesh(e)); G.enemies.length = 0;
    G.phase = 'fight';
    const st = () => G.run.st;
    out.fresh = JSON.stringify([st().mob, st().elite, st().dmg, st().picks.length]);

    /* 擊敗:兩隻小怪、一隻精英 */
    const mk = (o) => { const e = G.spawnAt({ x: G.p.x + 2, z: G.p.z + 2 }, 'wisp', Object.assign({ delay: 0 }, o)); return e || G.enemies[G.enemies.length - 1]; };
    const a = mk({}), b = mk({}), c = mk({ elite: true });
    G.damage(a, 40, { src: 'card', card: 'kenaz' });
    out.dmgAfterHit = st().dmg;
    [a, b, c].forEach(e => { if (G.enemies.includes(e)) { e.hp = 0; G.kill(e); } });
    out.kills = [st().mob, st().elite];

    /* 承受、回復、護盾 */
    G.p.invuln = 0; G.p.iframe = 0; G.p.shield = 0;
    const hp0 = G.p.hp;
    G.hurt(10, {});
    out.taken = st().taken; out.hpLost = Math.round(hp0 - G.p.hp); out.stHpLost = st().hpLost;
    /* 3.20.0:護盾擋掉的不算扣血 */
    G.p.iframe = 0; G.p.shield = 50; const lost0 = st().hpLost, hpS = G.p.hp;
    G.hurt(10, {}); out.shieldHit = [st().hpLost - lost0, Math.round(hpS - G.p.hp)]; G.p.shield = 0;
    /* 輕傷房間:這一間扣的血 ≤ 最大生命 15% 才算 */
    const light0 = st().light;
    st().roomLost = 1; G.waveCleared(); out.light1 = st().light - light0;
    st().roomLost = 999; G.waveCleared(); out.light2 = st().light - light0;
    G.phase = 'fight';
    const hp1 = G.p.hp; G.heal(5); out.heal = [st().heal, Math.round(G.p.hp - hp1)];
    const sh0 = G.p.shield; G.addShield(8); out.shield = [st().shield, Math.round(G.p.shield - sh0)];

    /* 出牌 */
    G.phase = 'fight'; G.sel = [];
    const hi = G.hand.findIndex(h => h.id);
    if (hi >= 0) { G.sel = [hi]; G.cast(); }
    out.casts = [st().casts, st().cards];

    /* 遺物:出發前(第 0 間)、打完第 2 間的獎勵(還沒 roomDone → 第 3 間?不:done 有 2 間,獎勵是第 3 間的) */
    G.phase = 'pick'; G.addRelic('isaNotch');
    const fights = Object.values(G.maze.rooms).filter(x => x.kind === 'fight' || x.kind === 'boss');
    fights.slice(0, 2).forEach(x => G.mz.done.add(x.id));
    G.phase = 'reward'; G.addRelic('kenazWick');
    G.phase = 'node'; G.addRelic('fehuCoin');
    out.picks = st().picks.map(p => p.id + '@' + p.room).join(',');

    /* Boss 時間 */
    const boss = G.spawnAt({ x: G.p.x + 3, z: G.p.z }, 'knight', { boss: true, delay: 0 }) || G.enemies[G.enemies.length - 1];
    G.boss = boss; G.phase = 'fight';
    G.update(1 / 30);
    const t0 = G.time; G.time += 42;
    boss.hp = 0; G.kill(boss);
    out.bossSecs = st().boss;

    /* 快照帶著數據 */
    const sv = G.snapshot();
    out.snapSt = !!(sv.run && sv.run.st && sv.run.st.mob === st().mob && sv.run.st.picks.length === 3);
    const keep = JSON.stringify(st());
    G.restore(JSON.parse(JSON.stringify(sv)));
    out.restored = JSON.stringify(G.run.st) === keep;
    out.blank = JSON.stringify(G.blankRun(4, 'rune').st) === JSON.stringify(ArcRunStats.blank());

    /* 結算畫面 */
    G._settled = false; G.phase = 'fight';
    G.floorCleared();
    out.modal = ArcUI._modal;
    const m = shown;
    out.model = m ? { ok: m.ok, reached: m.reached, bossType: m.bossType, picks: m.picks.length, strip: m.strip, g: m.grade.g, pts: m.grade.pts } : null;
    const h = m ? ArcSettle.html(m) : '';
    out.nodes = (h.match(/class="arc-st-node /g) || []).length;
    out.cp = /存檔點/.test(h);
    out.bossImg = /mon-knight\\.webp/.test(h);
    out.relicLeft = ['isaNotch', 'kenazWick', 'fehuCoin'].map(id => {
      const i = h.indexOf('relic-' + id + '.webp');
      const s = h.lastIndexOf('<span class="arc-st-relic', i);
      return (h.slice(s, i).match(/data-room="(\\d+)"/) || [])[1];
    }).join(',');
    out.btn = /前往第 4 層/.test(h) && /回遊戲大廳/.test(h);
    out.skip = /arc-st-skip/.test(h) && /ArcSettle\\.skip\\(\\)/.test(h);
    out.grade = /arc-st-grade g-(SSS|SS|S|A|B|C|D)"/.test(h);
    out.label = /打到第<b>0<\\/b>間/.test(h);

    /* 舊存檔:沒有 picks → 用身上的遺物排成一列 */
    const st2 = G.run.st; G.run.st = null;
    const m2 = ArcSettle.model(G.run, { dust: 1, got: [] });
    out.oldSave = m2.strip && m2.picks.length === G.relics.length && /arc-st-under is-strip/.test(ArcSettle.html(m2));
    G.run.st = st2;

    /* 失敗:倒在第 6 間 */
    const m3 = ArcSettle.model(Object.assign({}, G.run, { cleared: false, wavesDone: 6 }), { dust: 5, got: [] });
    out.fail = [m3.ok, m3.reached, /重新開始第 3 層/.test(ArcSettle.html(m3))].join(',');

    /* Esc 跳過 */
    ArcSettle._fast = false; ArcUI.togglePause(); out.escSkip = ArcSettle._fast === true && ArcUI._modal === 'result';
  } catch (e) { note('流程', e); }

  /* 評價 */
  const g = o => ArcRunStats.grade(o);
  /* 3.20.0 六項(和預覽頁同四場) */
  out.gTop = g({ rooms: 10, cleared: true, floor: 30, secs: 620, maxHp: 150, hpLost: 90, light: 10, falls: 0, casts: 300, combos: 120, ults: 8, elite: 26, bossFloor: true, boss: 38 });
  out.gHer = g({ rooms: 10, cleared: true, floor: 22, secs: 760, maxHp: 130, hpLost: 190, light: 6, falls: 0, casts: 356, combos: 115, ults: 55, elite: 22, bossFloor: false });
  out.gMid = g({ rooms: 10, cleared: true, floor: 5, secs: 820, maxHp: 110, hpLost: 380, light: 4, falls: 0, casts: 220, combos: 40, ults: 3, elite: 9, bossFloor: true, boss: 110 });
  out.gFail = g({ rooms: 6, cleared: false, floor: 7, secs: 610, maxHp: 110, hpLost: 330, light: 1, falls: 1, casts: 150, combos: 25, ults: 1, elite: 5, bossFloor: false });
  out.gBossLost = g({ rooms: 9, cleared: false, floor: 10, secs: 600, maxHp: 120, hpLost: 300, light: 3, falls: 1, casts: 200, combos: 50, ults: 2, elite: 10, bossFloor: true, boss: 0 });
  return JSON.stringify(out);
})()`));

ok('流程沒有例外', r.err.length === 0, r.err.join(' | '));
ok('新的一層數據從 0 開始', r.fresh === '[0,0,0,0]', r.fresh);
ok('造成傷害記得到', r.dmgAfterHit > 0, String(r.dmgAfterHit));
ok('小怪和精英分開算', JSON.stringify(r.kills) === '[2,1]', JSON.stringify(r.kills));
ok('承受傷害 = 扣掉的血', r.taken > 0 && r.taken === r.hpLost, `${r.taken} / ${r.hpLost}`);
ok('回復 = 真的補到的血', r.heal && r.heal[0] === r.heal[1], JSON.stringify(r.heal));
ok('護盾 = 真的加上的盾', r.shield && r.shield[0] === r.shield[1] && r.shield[0] > 0, JSON.stringify(r.shield));
ok('出牌次數與用掉的牌', r.casts && r.casts[0] === 1 && r.casts[1] >= 1, JSON.stringify(r.casts));
ok('遺物記得是第幾間拿的(出發前 0、第 3 間的獎勵 3、之後的商店 2)', r.picks === 'isaNotch@0,kenazWick@3,fehuCoin@2', r.picks);
ok('Boss 擊敗時間(從出場算)', r.bossSecs === 42, String(r.bossSecs));
ok('快照帶著這一層的數據', r.snapSt);
ok('讀回快照數據一樣', r.restored);
ok('blankRun 給一份空的數據', r.blank);
ok('結算打開結果視窗', r.modal === 'result', r.modal);
ok('結算資料:通關、10 間、霧影騎士、3 件遺物', r.model && r.model.ok && r.model.reached === 10 && r.model.bossType === 'knight' && r.model.picks === 3 && !r.model.strip, JSON.stringify(r.model));
ok('路線有起點 + 10 間、存檔點、Boss 圖', r.nodes === 11 && r.cp && r.bossImg, `${r.nodes} ${r.cp} ${r.bossImg}`);
ok('遺物排在拿到的那一間下面', r.relicLeft === '0,3,2', r.relicLeft);
ok('按鈕、跳過、評價章、房間數字都在', r.btn && r.skip && r.grade && r.label);
ok('舊存檔沒有 picks:遺物排成一列', r.oldSave);
ok('力竭:走到第 6 間、按鈕是重新開始這一層', r.fail === 'false,6,true', r.fail);
ok('Esc 跳過結算動畫,視窗留著', r.escSkip);
ok('評價六項各 20、滿分 120', r.gTop.parts.length === 6 && r.gTop.max === 120 && r.gTop.parts.every(p => p.max === 20));
ok('高手(第 30 層、幾乎沒扣血、Boss 38 秒)= 120 分 SSS', r.gTop.g === 'SSS' && r.gTop.pts === 120, `${r.gTop.g} ${r.gTop.pts}`);
ok('使用者 12/22 那一層(估計值)= 105 分 SS(舊評分 73 分 B)', r.gHer.g === 'SS' && r.gHer.pts === 105, `${r.gHer.g} ${r.gHer.pts} ${JSON.stringify(r.gHer.parts.map(p => p.v))}`);
ok('普通(第 5 層、扣血多)= 63 分 B', r.gMid.g === 'B' && r.gMid.pts === 63, `${r.gMid.g} ${r.gMid.pts}`);
ok('力竭在第 6 間、倒過一次 = 31 分 D', r.gFail.g === 'D' && r.gFail.pts === 31, `${r.gFail.g} ${r.gFail.pts}`);
ok('Boss 層沒打倒 Boss:殲滅只有精英分', r.gBossLost.parts[5].v === 5, JSON.stringify(r.gBossLost.parts[5]));
ok('扣血只算生命:護盾擋掉的不算', r.stHpLost === r.hpLost && r.shieldHit && r.shieldHit[0] === r.shieldHit[1], `${r.stHpLost}/${r.hpLost} ${JSON.stringify(r.shieldHit)}`);
ok('輕傷房間:扣血 ≤ 15% 算、太多不算', r.light1 === 1 && r.light2 === 1, `${r.light1} ${r.light2}`);
ok('沒有 console.error / warn', errs.length === 0 && warns.length === 0, errs.concat(warns).slice(0, 3).join(' | '));

process.exit(report('地下城結算動畫', lines, []) ? 0 : 1);
