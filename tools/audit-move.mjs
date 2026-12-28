/* 檢查有沒有招式會把主角定在原地(3.62.0,使用者 12/28:「不要出現那種會把自己卡在原地的技能,
   站在原地不動就算有減傷也會直接暴斃」)。

   做法:在 Node 裡開一場地下城(tests/arcade-vm.mjs),六派每張牌、每個組合都放一次,放完立刻按住往右走,
   每 0.1 秒看主角走了多少。正常走路的速度記成 100%;任何一段 0.3 秒以上走不到 35%(而且不是在衝刺、跳躍這類
   自己會帶著主角移動的動作裡)就算「把主角定住」。衝刺、閃現本身會動,不算。

   用法:node tools/audit-move.mjs            列出會定住主角的招式
         node tools/audit-move.mjs --check    有的話回傳 1(冒煙測試用) */
import { bootArcade } from '../tests/arcade-vm.mjs';

export async function auditMove() {
  const { run, loadErr } = bootArcade();
  if (loadErr.length) throw new Error('載入失敗:' + loadErr.join('; '));
  return JSON.parse(await run(`(async () => {
    const G = ArcGame;
    const schools = ARC_SCHOOLS.map(s => s.id);
    ArcMeta.data = ArcMeta.blank(); ArcMeta.data.schools = schools.slice(); ArcMeta._key = { classId: null, uid: 'guest' };
    ArcMeta.save = () => {};
    await G.start(__fake('host'), { stats: ArcMeta.startStats(), school: 'rune', schools, picked: true, floor: 1, control: 'face',
      onSave: () => {}, onFloorEnd: () => ({ dust: 0, got: [] }) });
    G.W = 200; G.H = 200; G.pillars = [];
    G.enemies.slice().forEach(e => { G.removeMesh(e); }); G.enemies.length = 0;
    const foes = [[0, 6], [3, 7], [-3, 5]].map(([x, z]) => { const e = G.spawnAt({ x, z }, 'wisp', { delay: 0 });
      e.spawn = 0; e.speed = 0; e.dmg = 0; e.gx = x; e.gz = z; return e; });
    G.updateEnemies = function (dt) { this.enemies.forEach(e => { const st = e.st; for (const k in st) if (st[k] && st[k].t > 0) st[k].t -= dt; }); };
    G.hurt = () => {}; G.blocked = () => false;
    ArcUI.dmgNum = () => {}; ArcUI.toast = () => {}; ArcUI.banner = () => {};
    const out = {};
    const speed = () => G.stat('Move_Speed');
    for (const s of schools) {
      G.setSchool(s);
      const D = arcDeck(s);
      const all = D.cards.map(c => ({ def: c, ids: [c.id] })).concat(D.combos.map(cb => ({ def: cb,
        ids: cb.cards || D.cards.filter(c => c.cat === cb.need.cat).slice(0, cb.need.n).map(c => c.id) })));
      for (const { def, ids } of all) {
        if (out[def.fx]) continue;
        G.bullets.forEach(b => G.removeMesh(b)); G.bullets.length = 0;
        G.zones.forEach(z => G.removeMesh(z)); G.zones.length = 0;
        G.orbit.forEach(o => G.removeMesh(o)); G.orbit.length = 0;
        G.later.length = 0; G.relics = []; G.p.buffs = []; G.p.slow = { p: 0, t: 0 };
        foes.forEach(e => { e.x = e.gx; e.z = e.gz; e.hp = e.maxHp = 1e9; e.st = {}; if (G.enemies.indexOf(e) < 0) G.enemies.push(e); });
        G.p.x = 0; G.p.z = 0; G.p.face = 0; G.p.dash = null; G.p.energy = 999; G.p.hp = G.p.maxHp = 9999;
        G.phase = 'fight'; G.time = 100; G.bt = 0; G.timeScale = 1;
        Object.keys(G.keys).forEach(k => G.keys[k] = false);
        while (G.hand.length < ids.length) G.hand.push({ id: null, t: 9 });
        ids.forEach((id, i) => { G.hand[i] = { id, t: 0 }; });
        G.sel = ids.map((_, i) => i);
        try { G.cast(); } catch (e) {}
        G.keys.d = true;
        let stuck = 0, worst = 0;
        for (let f = 0; f < 50; f++) {
          const x0 = G.p.x, z0 = G.p.z, dash = !!G.p.dash;
          for (let k = 0; k < 3; k++) { try { G.update(1 / 30); } catch (e) {} }
          const moved = Math.hypot(G.p.x - x0, G.p.z - z0) / (speed() * 0.1);
          if (!dash && !G.p.dash && moved < 0.35) { stuck += 0.1; worst = Math.max(worst, stuck); } else stuck = 0;
        }
        G.keys.d = false;
        out[def.fx] = { school: s, name: def.name, stuck: Math.round(worst * 10) / 10 };
      }
    }
    return JSON.stringify(out);
  })()`, 'audit-move'));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const res = await auditMove();
  const bad = Object.entries(res).filter(([, r]) => r.stuck >= 0.3);
  bad.forEach(([fx, r]) => console.log(`✗ ${r.school.padEnd(7)} ${fx.padEnd(14)} ${r.name}  定住 ${r.stuck} 秒`));
  console.log(`\n${Object.keys(res).length} 招,${bad.length} 招會把主角定在原地`);
  if (process.argv.includes('--check') && bad.length) process.exit(1);
}
