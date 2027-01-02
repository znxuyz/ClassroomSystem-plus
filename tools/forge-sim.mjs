/* ============================================================
   商店與三座熔爐的經濟模擬(3.95.0)
   ────────────────────────────────────────────
   只跑「選遺物、逛商店、用熔爐」,不打怪:十間戰鬥房各三選一,第 5 間後逛商店、第 8 間後去工坊。
   用遊戲真的掉落表、價錢、刷新、配方(ArcGame.relicOffer / shopBuy / forgeFuse…),種子固定,跑幾次都一樣。
   三種學生:
     any    看到品質高的就拿,不管配方
     aim    會看「差一件」:能湊成配方的優先拿、優先買
     hunt   專門湊:還會鎖住想要的、一直刷新到錢花光(要留 60 給合成)
   每層的金幣預算用 --gold(預設照 sim-floor 量到的每層金幣)。
     node tools/forge-sim.mjs [--n 400] [--gold 260]
   ============================================================ */
import { bootArcade } from '../tests/arcade-vm.mjs';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? +process.argv[i + 1] : d; };
const N = arg('n', 400), GOLD = arg('gold', 260);
const { run, loadErr } = bootArcade();
if (loadErr.length) { console.error(loadErr.join('\n')); process.exit(1); }
const out = await run(`(async () => {
  const G = ArcGame, rows = [];
  ArcMeta.data = ArcMeta.migrate(ArcMeta.blank()); ArcMeta._key = { classId: null, uid: 'guest' }; ArcMeta.save = () => {};
  ArcUI.refresh = ArcUI.toast = ArcUI.banner = () => {};
  const tier = o => arcRelicTier(arcRelicDef(o.id), o.lv);
  /* 這一件能不能讓某個配方往前一步:2 = 湊齊、1 = 第一件 */
  const step = o => { const f = ARC_FUSION_OF[o.id]; if (!f) return 0; const other = f.of.find(x => x !== o.id); return G.ownedRelic(other) && !G.ownedRelic(other).in ? 2 : 1; };
  for (const sc of ARC_SCHOOLS.map(s => s.id)) for (const who of ['any', 'aim', 'hunt']) {
    ArcMeta.data.schools = [sc];
    await G.start(__fake('host'), { stats: ArcMeta.startStats(), school: sc, schools: [sc], picked: true, floor: 1, control: 'keys', onSave: () => {}, onFloorEnd: () => ({ dust: 0, got: [] }) });
    const A = { school: sc, who, fusions: 0, any: 0, ready: 0, spentShop: 0, spentRe: 0, spentForge: 0, left: 0, relics: 0, re: 0, up: 0, upQ: 0, reforge: 0 };
    for (let n = 0; n < ${N}; n++) {
      G.clearArena(); G.relics = []; G._settled = false; G.phase = 'explore'; G._seed = n * 7919 + 17; G.newMaze(n * 104729 + 3); G.p.gold = 0;
      const val = o => tier(o) + (who === 'any' ? 0 : step(o) === 2 ? 4 : step(o) === 1 ? 0.8 : 0);
      for (let k = 1; k <= 10; k++) {
        G.p.gold += ${GOLD} / 10;
        const of = G.relicOffer(3).sort((a, b) => val(b) - val(a)); if (of[0]) G.addRelic(of[0].id);
        if (k === 5) {
          G.room = G.maze.rooms.find(r => r.kind === 'shop');
          const keep = who === 'any' ? 0 : 60;
          for (let t = 0; t < 12; t++) {
            const st = G.shopStock(), ok = i => G.shopSlot(st[i]) === 'ok';
            const ix = [0, 1, 2, 3, 4, 5].filter(ok).sort((a, b) => val(st[b]) - val(st[a]));
            const b = ix.find(i => G.p.gold - st[i].price >= keep && (who === 'any' || who === 'aim' || step(st[i]) === 2));
            if (b != null) { A.spentShop += st[b].price; G.shopBuy(b); if (who !== 'hunt') break; continue; }
            if (who !== 'hunt') break;
            ix.filter(i => step(st[i]) === 2 && !st[i].lock).slice(0, 2).forEach(i => G.shopLock(i));
            const fee = G.shopFee(); if (G.p.gold - fee < keep + 60 || !G.shopRefresh()) break;
            A.spentRe += fee; A.re++;
          }
        }
        if (k === 8) { G.p.gold = G.p.gold; }
      }
      const ready = G.fuseRecipes().filter(d => G.fusePeek(d).state === 'ready');
      if (ready.length) { A.any++; A.ready += ready.length; }
      ready.forEach(d => { if (G.p.gold >= 60 && G.forgeFuse(d.id).ok) { A.fusions++; A.spentForge += 60; } });
      A.left += G.p.gold; A.relics += G.relicCount();
    }
    const N = ${N}; rows.push({ 流派: sc, 打法: who, '湊齊一對的機率': (A.any / N * 100).toFixed(0) + '%', '每層合成': +(A.fusions / N).toFixed(2), 遺物: +(A.relics / N).toFixed(1), 買遺物: Math.round(A.spentShop / N), 刷新: Math.round(A.spentRe / N), 刷新次數: +(A.re / N).toFixed(1), 合成費: Math.round(A.spentForge / N), 剩下: Math.round(A.left / N) });
  }
  return rows;
})()`);
console.table(out);
process.exit(0);
