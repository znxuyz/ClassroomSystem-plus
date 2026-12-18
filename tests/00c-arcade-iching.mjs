/* 易經流派:陰陽爻記在每一隻怪身上(12/18)
   ────────────────────────────────────────────
   不開瀏覽器,用 tests/arcade-vm.mjs 開一場易經的地下城,擺兩隻不會動、打不死的怪,
   真的出牌,檢查:
     · 爻記在「被打到的那隻」身上,沒被打到的那隻沒有
     · 同一招打同一隻只記一次
     · 第一爻上身後 7 秒才爆,爆在那隻怪身上(只打那一隻)
     · 三陰三陽立刻成卦
     · 不直接傷人的牌(太極)記在碰到的怪身上
   也順便檢查使用者回報的那一招:兩儀的施放提示是繞身的一圈環,不是一大圈。

     node tests/00c-arcade-iching.mjs */
import { report } from './lib.mjs';
import { bootArcade } from './arcade-vm.mjs';

const lines = [];
const ok = (n, c, e) => lines.push((c ? '✓ ' : '✗ ') + n + (e ? ' — ' + e : ''));

const { run, loadErr } = bootArcade();
ok('載入沒有錯誤', loadErr.length === 0, loadErr.join('; '));
if (loadErr.length) process.exit(report('易經:每隻怪各自累積陰陽', lines, []) ? 0 : 1);

const r = JSON.parse(await run(`(async () => {
  const G = ArcGame, C = ArcCombat, out = {};
  ArcMeta.data = ArcMeta.blank(); ArcMeta.data.schools = ['iching']; ArcMeta._key = { classId: null, uid: 'guest' };
  ArcMeta.save = () => {};
  await G.start(__fake('host'), { stats: ArcMeta.startStats(), school: 'iching', schools: ['iching'], picked: true, floor: 1, control: 'mouse',
    onSave: () => {}, onFloorEnd: () => ({ dust: 0, got: [] }) });
  G.W = 40; G.H = 40; G.pillars = [];
  G.enemies.slice().forEach(e => G.removeMesh(e)); G.enemies.length = 0;
  G.enemyAI = () => {}; G.hurt = () => {};
  ArcUI.toast = () => {}; ArcUI.banner = () => {};
  const mk = (x, z) => {
    const e = G.spawnAt({ x, z }, 'wisp', { delay: 0 });
    e.spawn = 0; e.hp = e.maxHp = 1e9; e.speed = 0; e.dmg = 0; e.tough = null; e.weak = []; e.resist = [];
    return e;
  };
  const A = mk(0, 3.5), B = mk(0, -9);
  const hexDmg = new Map();
  const dmg0 = G.damage;
  G.damage = function (e, amt, o) { if (o && o.src === 'hex') hexDmg.set(e, (hexDmg.get(e) || 0) + amt); return dmg0.apply(this, arguments); };
  const cast = (...ids) => {
    G.p.x = 0; G.p.z = 0; G.p.face = 0; G.p.dash = null; G.p.energy = 999; G.p.moveTarget = null;
    while (G.hand.length < ids.length) G.hand.push({ id: null, t: 9 });
    ids.forEach((id, i) => { G.hand[i] = { id, t: 0 }; });
    G.sel = ids.map((_, i) => i);
    G.phase = 'fight';
    G.cast();
  };
  const hold = () => { A.x = 0; A.z = 3.5; B.x = 0; B.z = -9; A.knock = B.knock = null; };
  /* 怪被擊退也拉回原位,才知道每一招都有打到 */
  const step = s => { for (let t = 0; t < s; t += 1 / 30) { G.update(1 / 30); hold(); } hold(); };
  const snap = e => e.hex ? { yang: e.hex.yang, yin: e.hex.yin } : null;

  cast('kan'); step(0.3);
  out.afterKan = { A: snap(A), B: snap(B) };
  cast('li'); step(0.6);
  out.afterLi = snap(A);
  step(5.5);
  out.at6 = { hex: snap(A), boom: hexDmg.get(A) || 0 };
  step(1.5);
  out.at8 = { hex: snap(A), boom: hexDmg.get(A) || 0, B: hexDmg.get(B) || 0 };

  /* 太極不直接傷人:身邊 3 格內的怪各記一陰一陽 */
  hold(); A.z = 2;
  cast('taiji');
  out.taiji = { A: A.x === 0 && Math.hypot(A.x, A.z) < 3 ? snap(A) : 'moved', B: snap(B) };

  /* 三陰三陽立刻成卦 */
  A.hex = null; hexDmg.clear();
  A.hex = { yang: 2, yin: 3, until: G.time + 7 };
  C.hexed.add(A);
  cast('li'); step(0.8);
  out.full = { hex: snap(A), boom: hexDmg.get(A) || 0, full: (G.run && G.run.hexFull) || 0 };

  out.twoFish = ARC_CAST_SHAPES.icTwo;
  return JSON.stringify(out);
})()`, 'iching-test'));

ok('坎(陰爻)打到前面那隻:牠身上記一陰', r.afterKan.A && r.afterKan.A.yin === 1 && r.afterKan.A.yang === 0, JSON.stringify(r.afterKan.A));
ok('沒被打到的那隻身上沒有爻', r.afterKan.B === null, JSON.stringify(r.afterKan.B));
ok('離(陽爻)再打同一隻:變成一陰一陽', r.afterLi && r.afterLi.yin === 1 && r.afterLi.yang === 1, JSON.stringify(r.afterLi));
ok('第一爻上身 6 秒時還沒爆', r.at6.hex && r.at6.boom === 0, JSON.stringify(r.at6));
ok('7 秒後在那隻怪身上爆炸', r.at8.hex === null && r.at8.boom > 0, JSON.stringify(r.at8));
ok('爆炸只打那一隻,遠處那隻沒事', r.at8.B === 0, String(r.at8.B));
ok('太極:碰到的怪記一陰一陽', r.taiji.A && r.taiji.A.yin === 1 && r.taiji.A.yang === 1, JSON.stringify(r.taiji));
ok('太極:3 格外的怪不記', r.taiji.B === null, JSON.stringify(r.taiji.B));
ok('湊滿三陰三陽立刻成卦', r.full.hex === null && r.full.boom > 0 && r.full.full >= 1, JSON.stringify(r.full));
ok('兩儀的施放提示是繞身的一圈環', Array.isArray(r.twoFish) && r.twoFish.some(s => s[0] === 'o' && s[1] < 2.5) && !r.twoFish.some(s => s[0] === 'c' && s[3] > 3),
  JSON.stringify(r.twoFish));

process.exit(report('易經:每隻怪各自累積陰陽', lines, []) ? 0 : 1);
