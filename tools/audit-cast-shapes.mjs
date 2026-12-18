/* 檢查施放提示(01e-cast-shapes.js)跟招式真正打到的地方對不對得上。

   做法:在 Node 裡開一場地下城(tests/arcade-vm.mjs),主角站在原點、面向 +z,
   身邊每 0.8 公尺擺一隻不會動、打不死的假怪(約 1000 隻),把六派每一張牌、
   每一個組合都真的放一次,跑 8 秒,記下「這一招自己」打到哪些怪(不算遺物、
   流派機制、追加攻擊)。為了跟施放提示用同一個基準:
     · 「鎖定最近的怪」一律找不到(提示畫的是沒有目標時的預設落點)
     · 擊退、吸入不動怪(不然會把怪推到別的地方再打一次)

   每一招比兩件事:
     出界:打到的怪有幾隻在提示的形狀外面(容許怪的半徑 + 0.35 公尺)
     空白:提示的圓或扇形裡面,有幾成的怪一次都沒被打到

   用法:node tools/audit-cast-shapes.mjs            列出對不上的招式
         node tools/audit-cast-shapes.mjs --all      每一招都列
         node tools/audit-cast-shapes.mjs --json     輸出 JSON
         node tools/audit-cast-shapes.mjs --check    有對不上的就回傳 1 */
import { bootArcade } from '../tests/arcade-vm.mjs';

export async function auditCastShapes() {
  const { run, loadErr } = bootArcade();
  if (loadErr.length) throw new Error('載入失敗:' + loadErr.join('; '));
  return JSON.parse(await run(`(async () => {
    const G = ArcGame;
    const schools = ARC_SCHOOLS.map(s => s.id);
    ArcMeta.data = ArcMeta.blank(); ArcMeta.data.schools = schools.slice(); ArcMeta._key = { classId: null, uid: 'guest' };
    ArcMeta.save = () => {};
    await G.start(__fake('host'), { stats: ArcMeta.startStats(), school: 'rune', schools, picked: true, floor: 1, control: 'mouse',
      onSave: () => {}, onFloorEnd: () => ({ dust: 0, got: [] }) });

    /* ── 假怪:不動、不打人、打不死 ── */
    G.W = 60; G.H = 60; G.pillars = [];
    G.enemies.slice().forEach(e => { G.removeMesh(e); });
    G.enemies.length = 0;
    const grid = [];
    for (let x = -13.6; x <= 13.61; x += 0.8) for (let z = -13.6; z <= 13.61; z += 0.8) {
      if (Math.hypot(x, z) < 0.7) continue;
      const e = G.spawnAt({ x, z }, 'wisp', { delay: 0 });
      e.spawn = 0; e.r = 0.3; e.speed = 0; e.dmg = 0; e.weak = []; e.resist = []; e.tough = null;
      e.gx = x; e.gz = z;
      grid.push(e);
    }
    G.updateEnemies = function (dt) {
      this.enemies.forEach(e => { const st = e.st; for (const k in st) if (st[k] && st[k].t > 0) st[k].t -= dt; });
    };
    G.hurt = () => {};
    G.knock = () => {};
    G.moveCircle = function (o, dx, dz) { if (o === this.p) { o.x += dx; o.z += dz; } };
    G.nearest = () => null;
    G.inCone = () => null;
    ArcUI.dmgNum = () => {}; ArcUI.toast = () => {}; ArcUI.banner = () => {};

    let rec = null;
    const damage = G.damage;
    G.damage = function (e, amt, o) {
      if (rec && e && e.gx != null && (!o || o.src == null || o.src === 'card')) rec.add(e);
      return damage.apply(this, arguments);
    };

    const out = {};
    for (const s of schools) {
      G.setSchool(s);
      const D = arcDeck(s);
      const all = D.cards.map(c => ({ def: c, ids: [c.id] })).concat(D.combos.map(cb => ({ def: cb,
        ids: cb.cards || D.cards.filter(c => c.cat === cb.need.cat).slice(0, cb.need.n).map(c => c.id) })));
      for (const { def, ids } of all) {
        if (out[def.fx]) continue;
        /* 場地清乾淨 */
        G.bullets.forEach(b => G.removeMesh(b)); G.bullets.length = 0;
        G.zones.forEach(z => G.removeMesh(z)); G.zones.length = 0;
        G.orbit.forEach(o => G.removeMesh(o)); G.orbit.length = 0;
        G.decoys.forEach(d => G.removeMesh(d)); G.decoys.length = 0;
        G.later.length = 0; G.relics = []; G.p.buffs = [];
        grid.forEach(e => { e.x = e.gx; e.z = e.gz; e.hp = e.maxHp = 1e9; e.st = {}; e.dot = null; e.shield = 0; e.knock = null;
          if (G.enemies.indexOf(e) < 0) G.enemies.push(e); });
        G.p.x = 0; G.p.z = 0; G.p.face = 0; G.p.dash = null; G.p.energy = 999; G.p.moveTarget = null;
        G.p.hp = G.p.maxHp = 9999;
        G._seed = 12345; G._gzLast = null; G._gzChain = 0; G._tinBoost = false;
        G.phase = 'fight'; G.time = 100; G.bt = 0; G.timeScale = 1;
        while (G.hand.length < ids.length) G.hand.push({ id: null, t: 9 });
        ids.forEach((id, i) => { G.hand[i] = { id, t: 0 }; });
        G.sel = ids.map((_, i) => i);
        rec = new Set();
        try { G.cast(); } catch (e) { }
        for (let f = 0; f < 240; f++) {
          try { G.update(1 / 30); } catch (e) { }
          if (G.enemies.length < grid.length) grid.forEach(e => { if (G.enemies.indexOf(e) < 0) { e.hp = 1e9; G.enemies.push(e); } });
        }
        out[def.fx] = { school: s, name: def.name, hit: [...rec].map(e => [Math.round(e.x * 10) / 10, Math.round(e.z * 10) / 10]) };
        rec = null;
      }
    }
    out.__grid = grid.map(e => [e.gx, e.gz]);
    return JSON.stringify(out);
  })()`, 'audit-cast-shapes'));
}

/* 點到形狀的距離(在形狀裡面是 0;負數 = 在裡面多深) */
export function shapeDist(s, x, z) {
  if (s[0] === 'c') return Math.hypot(x - s[1], z - s[2]) - s[3];
  if (s[0] === 'l') {
    const [, sx, sz, a, len, w] = s, dx = x - sx, dz = z - sz;
    const along = dx * Math.sin(a) + dz * Math.cos(a), across = Math.abs(dx * Math.cos(a) - dz * Math.sin(a));
    const h = Math.max(0.25, w / 2);
    const oa = along < 0 ? -along : along > len ? along - len : 0, ox = Math.max(0, across - h);
    if (!oa && !ox) return -Math.min(along, len - along, h - across);
    return Math.hypot(oa, ox);
  }
  if (s[0] === 's') {
    const [, sx, sz, a, R, W] = s, dx = x - sx, dz = z - sz, d = Math.hypot(dx, dz);
    let da = Math.atan2(dx, dz) - a; da = Math.abs(Math.atan2(Math.sin(da), Math.cos(da)));
    if (da <= W / 2) return d - R;
    return d * Math.sin(Math.min(Math.PI / 2, da - W / 2)) + Math.max(0, d - R);
  }
  if (s[0] === 'o') return Math.abs(Math.hypot(x, z) - s[1]) - s[2];
  if (s[0] === 'a') return -1;
  return Infinity;
}

export function compare(shapes, res) {
  const grid = res.__grid, rows = [];
  for (const fx of Object.keys(res)) {
    if (fx === '__grid') continue;
    const r = res[fx], list = shapes[fx] || [];
    const real = list.filter(s => 'clsoa'.includes(s[0]));
    const selfOnly = !list.length;
    const area = selfOnly ? [['c', 0, 0, 1.1]] : real;
    const dist = (x, z) => area.reduce((m, s) => Math.min(m, shapeDist(s, x, z)), Infinity);
    const outPts = r.hit.filter(([x, z]) => dist(x, z) > 0.3 + 0.35);
    const maxOut = outPts.reduce((m, [x, z]) => Math.max(m, dist(x, z)), 0);
    /* 空白:只看圓與扇形(子彈打到第一隻就停,直線不算) */
    const fill = real.filter(s => s[0] === 'c' || s[0] === 's');
    let inside = 0, inHit = 0;
    if (fill.length && r.hit.length) {
      const hitSet = new Set(r.hit.map(p => p.join(',')));
      grid.forEach(([x, z]) => {
        if (!fill.some(s => shapeDist(s, x, z) < -0.4)) return;
        inside++;
        if (r.hit.some(([hx, hz]) => Math.hypot(hx - x, hz - z) < 0.05) || hitSet.has(x + ',' + z)) inHit++;
      });
    }
    const empty = inside ? 1 - inHit / inside : 0;
    const bad = (outPts.length >= 2 && (outPts.length / Math.max(1, r.hit.length) > 0.15 || maxOut > 1.5)) || (inside >= 6 && empty > 0.6);
    rows.push({ fx, school: r.school, name: r.name, hits: r.hit.length, out: outPts.length, maxOut: Math.round(maxOut * 10) / 10,
      empty: Math.round(empty * 100), inside, bad, shape: JSON.stringify(list) });
  }
  return rows;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { bootArcade: boot } = await import('../tests/arcade-vm.mjs');
  const { run } = boot();
  const shapes = JSON.parse(run('JSON.stringify(ARC_CAST_SHAPES)'));
  const res = await auditCastShapes();
  const rows = compare(shapes, res);
  if (process.argv.includes('--json')) { console.log(JSON.stringify({ rows, res }, null, 0)); process.exit(0); }
  const show = process.argv.includes('--all') ? rows : rows.filter(r => r.bad);
  show.forEach(r => console.log(`${r.bad ? '✗' : '✓'} ${r.school.padEnd(7)} ${r.fx.padEnd(14)} ${r.name}  打到 ${r.hits}、出界 ${r.out}(最遠 ${r.maxOut})、空白 ${r.empty}%/${r.inside}  提示 ${r.shape}`));
  const n = rows.filter(r => r.bad).length;
  console.log(`\n${rows.length} 招,${n} 招對不上`);
  if (process.argv.includes('--check') && n) process.exit(1);
}
