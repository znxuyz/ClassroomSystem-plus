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
    out.taken = st().taken; out.hpLost = Math.round(hp0 - G.p.hp);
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
    out.grade = /arc-st-grade g-[SABC]/.test(h);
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
  out.gS = g({ rooms: 10, cleared: true, clean: 10, dmg: 50000, taken: 300 });
  out.gC = g({ rooms: 6, cleared: false, clean: 4, dmg: 21460, taken: 512 });
  out.gA = g({ rooms: 10, cleared: true, clean: 7, dmg: 28930, taken: 260 });
  out.gNoHurt = g({ rooms: 3, cleared: false, clean: 3, dmg: 900, taken: 0 });
  out.gZero = g({ rooms: 0, cleared: false, clean: 0, dmg: 0, taken: 0 });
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
ok('評價 S:全通關、10 間無傷、受傷很少 = 100 分', r.gS.g === 'S' && r.gS.pts === 100, JSON.stringify(r.gS));
ok('評價 C:第 6 間倒下 = 43 分', r.gC.g === 'C' && r.gC.pts === 43, `${r.gC.g} ${r.gC.pts}`);
ok('評價 A:通關但受傷較多 = 88 分', r.gA.g === 'A' && r.gA.pts === 88, `${r.gA.g} ${r.gA.pts}`);
ok('沒受傷「受傷少」拿滿;什麼都沒打是 0 分 C', r.gNoHurt.parts[3].v === 20 && r.gZero.pts === 0 && r.gZero.g === 'C', `${r.gNoHurt.parts[3].v} ${r.gZero.pts}`);
ok('沒有 console.error / warn', errs.length === 0 && warns.length === 0, errs.concat(warns).slice(0, 3).join(' | '));

process.exit(report('地下城結算動畫', lines, []) ? 0 : 1);
