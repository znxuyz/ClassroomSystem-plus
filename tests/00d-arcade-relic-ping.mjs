/* 遺物發動提示(12/18)
   ────────────────────────────────────────────
   使用者說「遺物效果有沒有實際觸發我有時候看不太出來」。現在遺物真的做事時,
   HUD 上那件遺物的圖示會閃一下,角色頭上飄遺物名字。不開瀏覽器,用 tests/arcade-vm.mjs 檢查:
     · 掛勾型遺物(坤卦地脈石:地形生成時震一下)真的打到怪才算發動
     · 掛勾有被叫到、但什麼都沒做的遺物不算發動
     · 寫在 03b 裡的遺物(陽爻燃魂)在卦象爆炸時發動
     · 沒有的遺物不會亮
     · 同一件 0.5 秒內只閃一次;名字 3 秒一次;一直在加成的被動(quiet)只閃不飄字
     · HUD 的遺物圖示帶 data-relic,閃光才找得到那一格

     node tests/00d-arcade-relic-ping.mjs */
import { report } from './lib.mjs';
import { bootArcade } from './arcade-vm.mjs';

const lines = [];
const ok = (n, c, e) => lines.push((c ? '✓ ' : '✗ ') + n + (e ? ' — ' + e : ''));

const { run, loadErr } = bootArcade();
ok('載入沒有錯誤', loadErr.length === 0, loadErr.join('; '));
if (loadErr.length) process.exit(report('遺物發動提示', lines, []) ? 0 : 1);

const r = JSON.parse(await run(`(async () => {
  const G = ArcGame, C = ArcCombat, out = {};
  ArcMeta.data = ArcMeta.blank(); ArcMeta.data.schools = ['iching']; ArcMeta._key = { classId: null, uid: 'guest' };
  ArcMeta.save = () => {};
  await G.start(__fake('host'), { stats: ArcMeta.startStats(), school: 'iching', schools: ['iching'], picked: true, floor: 1, control: 'mouse',
    onSave: () => {}, onFloorEnd: () => ({ dust: 0, got: [] }) });
  G.W = 30; G.H = 30; G.pillars = [];
  G.enemies.slice().forEach(e => G.removeMesh(e)); G.enemies.length = 0;
  G.enemyAI = () => {}; G.hurt = () => {}; G.nextStep = () => {}; G.waveCleared = () => {};
  ArcUI.toast = () => {}; ArcUI.banner = () => {};

  /* 假的 HUD:記下每一格遺物圖示被加了哪些 class */
  const flashes = {};
  const span = id => ({ classList: { add: c => { if (c === 'is-fired') flashes[id] = (flashes[id] || 0) + 1; }, remove() {}, contains: () => false },
    get offsetWidth() { return 0; } });
  ArcUI.root = { querySelector: q => { const m = /data-relic="([^"]+)"/.exec(q); return m ? span(m[1]) : null; }, remove() {} };
  ArcUI._relicPing = {}; ArcUI._relicTextAt = 0;
  const texts = [];
  const dn = ArcUI.dmgNum;
  ArcUI.dmgNum = function (x, z, v, c, e, tag) { if (tag === 'relic') texts.push(v); };
  const reset = () => { for (const k in flashes) delete flashes[k]; texts.length = 0; ArcUI._relicPing = {}; ArcUI._relicTextAt = 0; };

  const mk = (x, z) => {
    const e = G.spawnAt({ x, z }, 'wisp', { delay: 0 });
    e.spawn = 0; e.hp = e.maxHp = 1e9; e.speed = 0; e.dmg = 0; e.tough = null; e.weak = []; e.resist = [];
    return e;
  };
  const A = mk(0, 2);

  /* 1. 坤卦地脈石:地形生成時在地形上震一下。地形蓋到怪 → 發動;蓋不到 → 沒做事,不亮 */
  G.addRelic('kunPillar');
  ArcUI._relicHtml = null; ArcUI.refresh();
  out.hudHasId = /data-relic="kunPillar"/.test(ArcUI._relicHtml || '');
  reset();
  G.zone({ x: 0, z: 2, r: 1.5, life: 1 });
  out.kunHit = { flash: flashes.kunPillar || 0, text: texts.slice() };
  reset();
  G.time += 5;
  G.zone({ x: 20, z: 20, r: 1, life: 1 });
  out.kunMiss = flashes.kunPillar || 0;

  /* 2. 陽爻燃魂(寫在 03b 的卦象爆炸裡):陽 2 個以上才發動 */
  G.addRelic('yangSoul');
  reset(); G.time += 5;
  A.hex = { yang: 2, yin: 0, until: G.time + 7 }; C.hexed.add(A);
  C.explodeHex(G, A);
  out.yang2 = flashes.yangSoul || 0;
  reset(); G.time += 5;
  A.hex = { yang: 1, yin: 1, until: G.time + 7 }; C.hexed.add(A);
  C.explodeHex(G, A);
  out.yang1 = flashes.yangSoul || 0;

  /* 3. 沒有的遺物不亮 */
  reset();
  G.relicFired('wuji');
  out.notOwned = (flashes.wuji || 0) + texts.length;

  /* 4. 節流:同一件 0.5 秒內只閃一次、名字 3 秒一次;quiet 只閃不飄字 */
  reset(); G.time += 5;
  G.relicFired('yangSoul'); G.relicFired('yangSoul');
  out.sameTick = { flash: flashes.yangSoul || 0, text: texts.length };
  G.time += 0.6; G.relicFired('yangSoul');
  out.after06 = { flash: flashes.yangSoul || 0, text: texts.length };
  G.time += 3; G.relicFired('yangSoul');
  out.after36 = { flash: flashes.yangSoul || 0, text: texts.length };
  reset(); G.time += 5;
  G.relicFired('kunPillar', true);
  out.quiet = { flash: flashes.kunPillar || 0, text: texts.length };
  /* 兩件同時發動:名字一次只飄一個 */
  reset(); G.time += 5;
  G.relicFired('kunPillar'); G.relicFired('yangSoul');
  out.two = { flash: (flashes.kunPillar || 0) + (flashes.yangSoul || 0), text: texts.length };
  return JSON.stringify(out);
})()`));

ok('HUD 的遺物圖示帶 data-relic', r.hudHasId);
ok('坤卦地脈石:地形蓋到怪 → 圖示閃、飄名字', r.kunHit.flash === 1 && r.kunHit.text.length === 1 && /坤/.test(r.kunHit.text[0]), JSON.stringify(r.kunHit));
ok('坤卦地脈石:地形旁邊沒有怪 → 沒做事,不亮', r.kunMiss === 0, 'flash ' + r.kunMiss);
ok('陽爻燃魂:2 陽的卦象爆炸 → 發動', r.yang2 === 1, 'flash ' + r.yang2);
ok('陽爻燃魂:只有 1 陽 → 不發動', r.yang1 === 0, 'flash ' + r.yang1);
ok('沒有的遺物不亮', r.notOwned === 0);
ok('同一件同一瞬間叫兩次只閃一次', r.sameTick.flash === 1 && r.sameTick.text === 1, JSON.stringify(r.sameTick));
ok('0.6 秒後再發動:圖示再閃,名字不再飄', r.after06.flash === 2 && r.after06.text === 1, JSON.stringify(r.after06));
ok('3 秒後再發動:名字再飄一次', r.after36.flash === 3 && r.after36.text === 2, JSON.stringify(r.after36));
ok('一直在加成的被動只閃圖示', r.quiet.flash === 1 && r.quiet.text === 0, JSON.stringify(r.quiet));
ok('兩件同時發動:兩格都閃,名字先飄一個', r.two.flash === 2 && r.two.text === 1, JSON.stringify(r.two));

process.exit(report('遺物發動提示', lines, []) ? 0 : 1);
