/* 檢查直線、光束、柱狀這類招式:畫出來的長條特效和真正的傷害判定對不對得上
   (3.62.0,使用者 12/28 回報占星施放柱狀技能時「實際傷害與特效位置不同」)。

   做法:在 Node 裡開一場地下城(tests/arcade-vm.mjs),主角放完招之後一直往側邊走(每秒 4 格,
   跟學生邊走邊打一樣),前方擺幾隻不會動、打不死的假怪。每一招跑 5 秒,每一幀記兩樣東西:
     判定:這一幀招式用 arcInLine(直線判定)算過的長方形(起點、方向、長度、寬度)
     特效:場景裡這一招新生的、看得見的、躺在地上的長條(地面投影長 ≥ 3 格、長寬比 ≥ 2.5)
   然後每一幀比:
     · 每一條長條特效都要躺在某一條判定裡面:方向差 ≤ 8°、中線離判定的中線 ≤ 判定半寬 + 0.4、
       頭尾不超出判定 1 格以上
     · 每一條判定都要有一條長條特效蓋著(看得到打在哪裡)
   判定是「固定型」(放下去就不動)或「跟隨型」(跟著主角走、會轉向)都一樣比:
   固定型的特效就要停在原地,跟隨型的特效就要一起走、一起轉。

   3.93.1(使用者 1/1:「柱狀技能特效會出現兩根(多一根殘影)」):以前只朝正下方(face = 0)放,
   而丁火 · 燭龍多出來的那根光束剛好就是固定朝正下方,跟真的疊在一起,所以一直量不出來;
   差 35° 以上的長條又直接不比,換個方向放也不會報。現在:
     · 預設朝 2.3 弧度(右上)放,--face 0 可以改方向,整個場面跟著轉
     · 有直線判定的招,從主角身上伸出去、卻不在任何一條判定上的長條 = 多出來的一根,算對不上

   用法:node tools/audit-beams.mjs            列出對不上的招式(--face 弧度:換方向放;--old 原本的特效;--rich 特效「高」)
         node tools/audit-beams.mjs --all      每一招都列(含沒有直線判定、但畫了長條的招)
         node tools/audit-beams.mjs --check    有對不上的就回傳 1(冒煙測試用) */
import { bootArcade } from '../tests/arcade-vm.mjs';

export async function auditBeams(opt = {}) {
  const { run, loadErr } = bootArcade(opt.old ? { store: { arc_vfx_v2: '0' } } : {});
  if (loadErr.length) throw new Error('載入失敗:' + loadErr.join('; '));
  const face = opt.face == null ? 2.3 : +opt.face;
  return JSON.parse(await run(`(async () => {
    const G = ArcGame, T = THREE, FACE = ${face}, FS = Math.sin(FACE), FC = Math.cos(FACE);
    const schools = ARC_SCHOOLS.map(s => s.id);
    ArcMeta.data = ArcMeta.blank(); ArcMeta.data.schools = schools.slice(); ArcMeta._key = { classId: null, uid: 'guest' };
    ArcMeta.save = () => {};
    await G.start(__fake('host'), { stats: ArcMeta.startStats(), school: 'rune', schools, picked: true, floor: 1, control: 'face',
      onSave: () => {}, onFloorEnd: () => ({ dust: 0, got: [] }) });
    if (${!!opt.rich}) ArcVfx.picked = 'high';
    G.W = 60; G.H = 60; G.pillars = [];
    G.enemies.slice().forEach(e => { G.removeMesh(e); });
    G.enemies.length = 0;
    /* 前方幾隻假怪(自動瞄準、跟隨型會轉向它們) */
    const spots = [[0.5, 6], [2.5, 8], [-2, 5], [5, 6.5], [8, 7], [11, 6]].map(([x, z]) => [x * FC + z * FS, z * FC - x * FS]);
    const foes = spots.map(([x, z]) => {
      const e = G.spawnAt({ x, z }, 'wisp', { delay: 0 });
      e.spawn = 0; e.r = 0.35; e.speed = 0; e.dmg = 0; e.weak = []; e.resist = []; e.tough = null; e.gx = x; e.gz = z;
      return e;
    });
    G.updateEnemies = function (dt) { this.enemies.forEach(e => { const st = e.st; for (const k in st) if (st[k] && st[k].t > 0) st[k].t -= dt; }); };
    G.hurt = () => {}; G.knock = () => {};
    G.moveCircle = function (o, dx, dz) { if (o === this.p) { o.x += dx; o.z += dz; } };
    ArcUI.dmgNum = () => {}; ArcUI.toast = () => {}; ArcUI.banner = () => {};

    /* 判定:arcInLine 每一次被叫就記下來(只記這一招自己的,不算遺物) */
    let lines = null;
    const inLine0 = arcInLine;
    arcInLine = function (G2, x, z, a, len, w) {
      if (lines && !(G.__relicNow)) lines.push([x, z, a, len, w]);
      return inLine0.apply(this, arguments);
    };
    const tick0 = G.emit;
    G.emit = function (hook) { const p = G.__relicNow; G.__relicNow = true; try { return tick0.apply(this, arguments); } finally { G.__relicNow = p; } };

    /* 特效:場景裡看得見的網格,地面投影的長條 */
    const v3 = new T.Vector3();
    const seeAll = o => { for (let n = o; n; n = n.parent) if (n.visible === false) return false; return true; };
    const opacityOk = m => [].concat(m.material || []).some(mt => mt && (mt.opacity == null || mt.opacity > 0.06) && mt.visible !== false);
    function strips(before) {
      G.scene.updateMatrixWorld(true);
      const out = [];
      G.scene.traverse(o => {
        if (!o.isMesh || before.has(o) || !seeAll(o) || !opacityOk(o) || !o.geometry) return;
        const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox; if (!b) return;
        const pts = [], PA = g.attributes.position;
        /* 點不多(條帶、細長面片)就用每個真的點:典藏層的條帶點直接寫在世界座標,外框永遠是正的,用外框量會把斜的量成正的(3.68.0) */
        if (PA && PA.count <= 512) for (let i = 0; i < PA.count; i++) { v3.fromBufferAttribute(PA, i).applyMatrix4(o.matrixWorld); pts.push([v3.x, v3.y, v3.z]); }
        else for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) {
          v3.set(x, y, z).applyMatrix4(o.matrixWorld); pts.push([v3.x, v3.y, v3.z]);
        }
        /* 太高的(立起來的光柱、看板)不算躺在地上 */
        const ys = pts.map(p => p[1]), H = Math.max(...ys) - Math.min(...ys);
        const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cz = pts.reduce((s, p) => s + p[2], 0) / pts.length;
        let xx = 0, zz = 0, xz = 0;
        pts.forEach(p => { const dx = p[0] - cx, dz = p[2] - cz; xx += dx * dx; zz += dz * dz; xz += dx * dz; });
        const th = 0.5 * Math.atan2(2 * xz, xx - zz);           // 主軸(x 軸起算)
        const ux = Math.cos(th), uz = Math.sin(th);
        let lo = 1e9, hi = -1e9, lo2 = 1e9, hi2 = -1e9;
        pts.forEach(p => { const dx = p[0] - cx, dz = p[2] - cz, a = dx * ux + dz * uz, c = -dx * uz + dz * ux;
          lo = Math.min(lo, a); hi = Math.max(hi, a); lo2 = Math.min(lo2, c); hi2 = Math.max(hi2, c); });
        const L = hi - lo, W = hi2 - lo2;
        if (L < 3 || L < W * 2.5) return;
        if (H > 0.8 && H > L * 0.3) return;   // 從高處斜射下來的光束(例如龍口吐出的火柱,落差 0.9 格)也要算;以前落差超過 0.8 就不量
        out.push({ cx, cz, ux, uz, L, W, name: (o.name || o.geometry.type) + (o.userData.vfx ? ':' + o.userData.vfx : '') });
      });
      return out;
    }
    const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));
    /* 長條 s 有沒有躺在判定 l 裡面 */
    function fits(s, l) {
      const [x, z, a, len, w] = l, sa = Math.sin(a), ca = Math.cos(a);
      const da = Math.abs(wrapA(Math.atan2(s.ux, s.uz) - a)), dd = Math.min(da, Math.PI - da);
      if (dd > 8 * Math.PI / 180) return false;
      const dx = s.cx - x, dz = s.cz - z;
      const along = dx * sa + dz * ca, across = Math.abs(dx * ca - dz * sa);
      if (across > w / 2 + 0.4) return false;
      if (s.W > w * 1.6 + 0.6) return false;                    // 畫得比判定寬太多,看起來打得到的地方其實打不到
      return along - s.L / 2 > -1.2 && along + s.L / 2 < len + 1.2;
    }

    /* 和每一條判定的方向都差 35° 以上的長條(例如斬擊的弧、橫的衝擊波)不是這條光束的特效,不比 */
    function related(s, ls) {
      return ls.some(l => { const da = Math.abs(wrapA(Math.atan2(s.ux, s.uz) - l[2])); return Math.min(da, Math.PI - da) < 35 * Math.PI / 180; });
    }
    /* 從判定的起點(主角身上)伸出去、但不在任何判定上的長條 = 多出來的一根 */
    const end = (s, k, l) => Math.hypot(s.cx + s.ux * s.L / 2 * k - l[0], s.cz + s.uz * s.L / 2 * k - l[1]);
    /* 整條都在主角身邊 2.6 格內 = 頭上的圓盤、牌匾,不是光束 */
    const ornament = (s, ls) => ls.some(l => end(s, 1, l) < 2.6 && end(s, -1, l) < 2.6);
    function extra(s, ls) {
      return ls.some(l => [-1, 1].some(k => end(s, k, l) < 1.2 && end(s, -k, l) > 2.6));   // 一頭在主角身上、另一頭伸出去
    }
    const out = {};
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
        G.decoys.forEach(d => G.removeMesh(d)); G.decoys.length = 0;
        G.later.length = 0; G.relics = []; G.p.buffs = [];
        try { ArcVfx.reset(); } catch (e) {}
        (G.fx || []).forEach(f => { try { G.removeMesh(f.mesh); } catch (e) {} }); if (G.fx) G.fx.length = 0;
        foes.forEach(e => { e.x = e.gx; e.z = e.gz; e.hp = e.maxHp = 1e9; e.st = {}; e.dot = null; e.shield = 0; e.knock = null;
          if (G.enemies.indexOf(e) < 0) G.enemies.push(e); });
        G.enemies = G.enemies.filter(e => foes.includes(e));
        G.p.x = 0; G.p.z = 0; G.p.face = FACE; G.p.dash = null; G.p.energy = 999; G.p.moveTarget = null; G.p.hp = G.p.maxHp = 9999;
        G._seed = 12345; G.phase = 'fight'; G.time = 100; G.bt = 0; G.timeScale = 1;
        while (G.hand.length < ids.length) G.hand.push({ id: null, t: 9 });
        ids.forEach((id, i) => { G.hand[i] = { id, t: 0 }; });
        G.sel = ids.map((_, i) => i);
        const before = new Set(); G.scene.traverse(o => before.add(o));
        lines = [];
        try { G.cast(); } catch (e) { }
        const rec = { school: s, name: def.name, frames: 0, lineFrames: 0, bad: [], uncovered: 0, stray: 0, lines: 0 };
        let firstLines = null;
        for (let f = -1; f < 150; f++) {
          if (f >= 0) {
            lines = [];
            G.p.x += FC * 4 / 30; G.p.z -= FS * 4 / 30;        // 邊走邊打:一直往側邊走
            try { G.update(1 / 30); } catch (e) { }
            if (G.enemies.length < foes.length) foes.forEach(e => { if (G.enemies.indexOf(e) < 0) { e.hp = 1e9; G.enemies.push(e); } });
            foes.forEach(e => { e.x = e.gx; e.z = e.gz; });
          }
          const st = strips(before);
          rec.frames++;
          if (lines.length) { rec.lineFrames++; rec.lines += lines.length; if (!firstLines) firstLines = lines.map(l => l.map(v => Math.round(v * 100) / 100)); }
          if (!lines.length) { if (st.length) { rec.stray++; if ((rec.strays = rec.strays || []).length < 4) rec.strays.push({ f, s: st.map(sv => [sv.name, Math.round(sv.L * 10) / 10, Math.round(sv.W * 10) / 10, Math.round(Math.atan2(sv.ux, sv.uz) * 100) / 100, Math.round(sv.cx * 10) / 10, Math.round(sv.cz * 10) / 10].join(' ')).slice(0, 4), p: Math.round(G.p.x * 10) / 10 }); } continue; }
          st.forEach(sv => {
            if (lines.some(l => fits(sv, l)) || ornament(sv, lines)) return;
            if (!related(sv, lines) && !(sv.W < 1.6 && extra(sv, lines))) return;
            rec.badN = (rec.badN || 0) + 1;
            if (rec.bad.length < 6) rec.bad.push({ f, strip: { c: [sv.cx, sv.cz].map(v => Math.round(v * 10) / 10), ang: Math.round(Math.atan2(sv.ux, sv.uz) * 100) / 100, L: Math.round(sv.L * 10) / 10, W: Math.round(sv.W * 10) / 10, name: sv.name },
              line: lines[0].map(v => Math.round(v * 100) / 100), p: [Math.round(G.p.x * 10) / 10, Math.round(G.p.z * 10) / 10] });
          });
          if (lines.some(l => !st.some(sv => fits(sv, l)))) rec.uncovered++;
        }
        rec.first = firstLines;
        lines = null;
        out[def.fx] = rec;
      }
    }
    return JSON.stringify(out);
  })()`, 'audit-beams'));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const fi = process.argv.indexOf('--face');
  const res = await auditBeams({ face: fi > 0 ? +process.argv[fi + 1] : null, old: process.argv.includes('--old'), rich: process.argv.includes('--rich') });
  const all = process.argv.includes('--all');   // 閃一兩幀的(占星追加攻擊打到怪的電光)看不出是一根,3 幀以上才算
  let n = 0;
  for (const [fx, r] of Object.entries(res)) {
    const bad = r.lineFrames > 0 && ((r.badN || 0) > 2 || r.uncovered > r.lineFrames * 0.2);
    if (bad) n++;
    if (!bad && !all) continue;
    if (!all && !r.lineFrames) continue;
    if (all && !r.lineFrames && !r.stray) continue;
    console.log(`${bad ? '✗' : r.lineFrames ? '✓' : '·'} ${r.school.padEnd(7)} ${fx.padEnd(14)} ${r.name}  判定 ${r.lineFrames} 幀、長條對不上 ${r.badN || 0}、判定沒特效 ${r.uncovered} 幀、沒判定的長條 ${r.stray} 幀`);
    if (process.argv.includes('-v') && r.strays) r.strays.forEach(x => console.log('     (沒判定) 第', x.f, '幀 主角x', x.p, JSON.stringify(x.s)));
    if (bad || process.argv.includes('-v')) r.bad.slice(0, 3).forEach(b => console.log('     第', b.f, '幀 長條', JSON.stringify(b.strip), '判定', JSON.stringify(b.line), '主角', JSON.stringify(b.p)));
  }
  console.log(`\n${n} 招對不上`);
  if (process.argv.includes('--check') && n) process.exit(1);
}
