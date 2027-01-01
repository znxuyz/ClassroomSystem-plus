/* 檢查每一招的特效有沒有朝對方向(使用者 1/1:「部分技能特效展示的朝向並沒有正確」「柱狀技能特效會出現兩根」)。

   想法:把整個場面(瞄準方向、每隻怪的位置、走路方向)一起轉一個角度再放同一招,
   畫面上有方向的東西(神獸、武器、光束、斬擊、牆、噴射的粒子)就應該跟著轉同一個角度。
   沒有跟著轉、還停在世界方位的長形物件 = 朝向寫死;轉了別的角度 = 算錯。
   舊的 audit-beams.mjs 只朝正下方放,而「方向算不出來時的預設值」剛好就是正下方,所以一直沒抓到。

   做法:Node 假瀏覽器(tests/arcade-vm.mjs)+ 真的 three.js,亂數固定,一招在 N 個方向各放一次,
   在幾個固定的時間點把場上新生的物件取樣點記下來,和第一個方向的比。

   用法:node tools/audit-facing.mjs [--school rune] [--dirs 8] [--old] [--rich] [--move] [--only id,id] [--json 檔] [--check]
     --relics  改查每一件遺物發動時的特效
     --old  原本的特效(關掉新版)   --rich  特效「高」   --move  邊走邊放(走路方向跟瞄準差 100°)   --awake 六派覺醒全開 */
import { bootArcade } from '../tests/arcade-vm.mjs';
import { writeFileSync } from 'node:fs';

export async function auditFacing(opt = {}) {
  const { run, loadErr } = bootArcade(opt.old ? { store: { arc_vfx_v2: '0' } } : {});
  if (loadErr.length) throw new Error('載入失敗:' + loadErr.join('; '));
  run(`globalThis.__opt = ${JSON.stringify(Object.assign({ dirs: 8 }, opt))};`);
  return JSON.parse(await run(`(async () => {
    const O = __opt, G = ArcGame, T = THREE;
    Error.stackTraceLimit = 32;
    const schools = ARC_SCHOOLS.map(s => s.id);
    ArcMeta.data = ArcMeta.blank(); ArcMeta.data.schools = schools.slice(); ArcMeta._key = { classId: null, uid: 'guest' }; ArcMeta.save = () => {};
    if (O.awake) { ArcMeta.data.cleared = 100; ArcMeta.data.awaken = 4; }
    const only = O.school ? [O.school] : schools;
    await G.start(__fake('host'), { stats: ArcMeta.startStats(), school: only[0], schools, picked: true, floor: 1, control: 'face', onSave: () => {}, onFloorEnd: () => ({ dust: 0, got: [] }) });
    G.nextStep = () => {};
    const V = ArcVfx, D = ArcDirector, X = D.X;
    const st0 = V.setTier; if (st0) { V.setTier = function (t, auto) { if (auto) return; return st0.call(this, t, auto); }; V.setTier('high'); }
    if (X) X.noAuto = true;
    if (O.rich) V.picked = 'high'; else if (V.picked === 'high') V.picked = null;
    G.W = 60; G.H = 60; G.pillars = []; G.opt.control = 'face';
    G.enemies.slice().forEach(e => G.removeMesh(e)); G.enemies.length = 0;
    /* 怪的位置:離主角多遠、比瞄準方向偏多少(跟著瞄準一起轉) */
    const spots = [[5, 0.04], [7.4, 0.33], [5.4, -0.52], [8, 1.25], [4.6, 2.5]];
    const foes = spots.map(() => { const e = G.spawnAt({ x: 9, z: 9 }, 'wisp', { delay: 0 }); e.spawn = 0; e.r = 0.35; e.speed = 0; e.dmg = 0; e.weak = []; e.resist = []; e.tough = null; return e; });
    let TH = 0;
    const place = () => foes.forEach((e, i) => { const a = TH + spots[i][1]; e.x = Math.sin(a) * spots[i][0]; e.z = Math.cos(a) * spots[i][0]; });
    G.updateEnemies = function (dt) { this.enemies.forEach(e => { for (const k in e.st) if (e.st[k] && e.st[k].t > 0) e.st[k].t -= dt; }); };
    G.hurt = () => {}; G.knock = () => {};
    G.moveCircle = function (o, dx, dz) { if (o === this.p) { o.x += dx; o.z += dz; } };
    ArcUI.dmgNum = () => {}; ArcUI.toast = () => {}; ArcUI.banner = () => {};
    let seed = 1; Math.random = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };

    /* 每個物件記住是哪一支檔案哪一行生出來的 */
    const add0 = T.Object3D.prototype.add; let rec = false;
    const KIT = /04u-vfx-legend|04u7a|04t-vfx|04e-vfx|04e2|04q-vfx-ult-gl|04n-vfx-lux\\.js:(83|223)|three\\.min|audit-facing|04u7c/;
    T.Object3D.prototype.add = function (...a) {
      if (rec) for (const c of a) if (c && !c.__src) { const s = (new Error().stack || '').split('\\n').slice(2).map(l => (l.match(/(js\\/arcade\\/[^):]+:\\d+:\\d+|[\\w-]+\\.js:\\d+:\\d+)/) || [])[1]).filter(Boolean);
        c.__src = (s.find(x => !KIT.test(x)) || s[0] || '?').replace('js/arcade/', ''); }
      return add0.apply(this, a); };

    /* 粒子:發射點與速度 */
    let pq = null;
    const hookP = (obj, nm) => { const f = obj && obj[nm]; if (typeof f !== 'function') return; obj[nm] = function (o) { if (pq && o && o.x != null) pq.push([pq.f, o.x, o.z, o.vx || 0, o.vz || 0]); return f.apply(this, arguments); }; };
    if (X) hookP(X, 'p'); hookP(V, 'emit');

    /* 傷害判定的直線 */
    let lines = null; const il0 = arcInLine; arcInLine = function (g, x, z, a, L, w) { if (lines) lines.push([x, z, a, L, w]); return il0.apply(this, arguments); };

    /* 這一招真正在哪裡發生:範圍傷害、場地、預告圈、子彈、被打到的怪、主角走過的地方。特效的主體要在這些地方之一 */
    let spotQ = null;
    ['aoe', 'ringMark', 'puff'].forEach(nm => { const f = G[nm]; if (typeof f === 'function') G[nm] = function (x, z, r) { if (spotQ && nm !== 'puff') spotQ.push([x, z, +r || 0]); return f.apply(this, arguments); }; });
    { const f = G.damage; G.damage = function (e) { if (spotQ && e) spotQ.push([e.x, e.z, 0]); return f.apply(this, arguments); }; }
    { const f = G.zone; G.zone = function (o) { if (spotQ && o) spotQ.push([o.x, o.z, +o.r || 0]); return f.apply(this, arguments); }; }
    const v = new T.Vector3(), q1 = new T.Quaternion(), qc = new T.Quaternion();
    const seen = o => { for (let n = o; n; n = n.parent) if (n.visible === false) return false; return true; };
    const shown = m => [].concat(m.material || []).some(mt => { if (!mt || mt.visible === false) return false; const u = mt.uniforms; if (u) { const a = u.uA || u.uOp || u.uAlpha || u.uOpacity; if (a && typeof a.value === 'number' && a.value < 0.04) return false; if (u.uDis && u.uDis.value > 0.95) return false; return true; } return mt.opacity == null || mt.opacity > 0.04; });
    const clean = () => {
      G.bullets.forEach(b => G.removeMesh(b)); G.bullets.length = 0; G.zones.forEach(z => G.removeMesh(z)); G.zones.length = 0;
      G.orbit.forEach(o => G.removeMesh(o)); G.orbit.length = 0; G.decoys.forEach(d => G.removeMesh(d)); G.decoys.length = 0;
      G.later.length = 0; G.relics = []; G.p.buffs = []; try { V.reset(); } catch (e) { }
      (G.fx || []).forEach(f => { try { G.removeMesh(f.mesh); } catch (e) { } }); if (G.fx) G.fx.length = 0; (G.pickups || []).length = 0;
    };
    const sig = o => { const s = {}; o.traverse(c => { if (c.userData && c.userData.kind) s['〔' + c.userData.kind + '〕'] = 1; if (c.geometry) s[c.geometry.type.replace('Geometry', '').replace('Buffer', '') || 'Geo'] = (s[c.geometry.type.replace('Geometry', '').replace('Buffer', '') || 'Geo'] || 0) + 1; if (c.isSprite) s.Sprite = (s.Sprite || 0) + 1; }); return Object.keys(s).slice(0, 6).map(k => k + (s[k] > 1 ? '×' + s[k] : '')).join(' '); };

    /* 一個物件取樣:世界座標的點(每個網格平均抽,最多約 160 點);條帶取中線 */
    function sample(o) {
      const ms = []; o.traverse(c => { if ((c.isMesh || c.isLine || c.isLineSegments) && c.geometry && c.geometry.attributes.position && seen(c) && shown(c)) ms.push(c); });
      let sprite = false; o.traverse(c => { if (c.isSprite && seen(c)) sprite = true; });
      const P = []; let bill = false, fw = null;
      const per = Math.max(4, Math.floor(160 / Math.max(1, ms.length)));
      ms.forEach(m => {
        const A = m.geometry.attributes.position;
        if (m.geometry.attributes.aK) { const n = A.count / 2, step = Math.max(1, Math.floor(n / 12)); for (let i = 0; i < n; i += step) { v.set((A.getX(i * 2) + A.getX(i * 2 + 1)) / 2, (A.getY(i * 2) + A.getY(i * 2 + 1)) / 2, (A.getZ(i * 2) + A.getZ(i * 2 + 1)) / 2).applyMatrix4(m.matrixWorld); P.push([v.x, v.y, v.z]); } return; }
        m.getWorldQuaternion(q1); if (Math.abs(q1.dot(qc)) > 0.9995) bill = true;
        if (m.isInstancedMesh) { const mt = new T.Matrix4(), n = Math.min(m.count, per); for (let i = 0; i < n; i++) { m.getMatrixAt(Math.floor(i * m.count / n), mt); v.setFromMatrixPosition(mt).applyMatrix4(m.matrixWorld); P.push([v.x, v.y, v.z]); } return; }
        const step = Math.max(1, Math.floor(A.count / per)); for (let i = 0; i < A.count; i += step) { v.fromBufferAttribute(A, i).applyMatrix4(m.matrixWorld); P.push([v.x, v.y, v.z]); }
      });
      o.traverse(c => { if (!fw && c.userData && c.userData.kind) { c.getWorldQuaternion(q1); v.set(0, 0, 1).applyQuaternion(q1); fw = Math.hypot(v.x, v.z) > 0.3 ? Math.atan2(v.x, v.z) : null; } });
      /* 尖端:錐形(釘、槍頭、箭頭)和劍刃的尖端朝哪裡(水平分量,依長度加權);整體一致朝同一邊才有意義 */
      let tx = 0, tz = 0, tl = 0;
      ms.forEach(m => { const g = m.geometry, pr = g.parameters || {}; const cone = g.type === 'ConeGeometry' || (g.type === 'CylinderGeometry' && pr.radiusTop < pr.radiusBottom * 0.25); if (!cone && !(g.userData && g.userData.tipY)) return;
        const h = (g.userData && g.userData.tipY) || pr.height || 1; v.set(0, h, 0).transformDirection(m.matrixWorld); const L = h * (m.scale.y || 1); tx += v.x * L; tz += v.z * L; tl += L; });
      const tip = tl && Math.hypot(tx, tz) / tl > 0.6 ? Math.atan2(tx, tz) : null;
      if (!bill) { o.getWorldQuaternion(q1); if (Math.abs(q1.dot(qc)) > 0.9995) bill = true; }
      return { P, bill, fw, tip, sprite, n: ms.length };
    }
    const FR = O.frames || [1, 4, 9, 16, 26, 40, 60];
    let base = 100;
    /* 每次施放的起始時間往後推 200π 秒:節流用的「上次時間」不會擋到,sin(t×倍率) 這類動畫又停在同一個相位 */
    function castOnce(s, def, ids, th) {
      TH = th; clean(); base += 200 * Math.PI;
      foes.forEach(e => { e.hp = e.maxHp = 1e9; e.st = {}; e.dot = null; e.shield = 0; e.knock = null; e.hex = null; for (const k of Object.keys(e)) if (k[0] === '_') delete e[k]; if (G.enemies.indexOf(e) < 0) G.enemies.push(e); });
      G.enemies = foes.slice(); place();
      const p = G.p; p.x = 0; p.z = 0; p.face = th; p.dash = null; p.energy = 999; p.moveTarget = null; p.hp = p.maxHp = 9999; p.shield = 0; p.lift = 0;
      G._gzLast = null; G.heat = 0; G._seed = 12345; seed = 777; G.phase = 'fight'; G.time = base; G.bt = 0; G.timeScale = 1; if (X) X.now = base;
      while (G.hand.length < Math.max(5, ids.length)) G.hand.push({ id: null, t: 9 });
      G.hand.forEach(h => { h.id = null; h.t = 9; }); ids.forEach((id, i) => { G.hand[i] = { id, t: 0 }; }); G.sel = ids.map((_, i) => i);
      const before = new Set(); G.scene.traverse(o => before.add(o));
      const cam = G.camera; cam.position.set(0, 15.5, 9.5); cam.lookAt(0, 0, 0); cam.updateMatrixWorld(true); cam.getWorldQuaternion(qc);
      const serial = new Map(), cntS = {}, frames = []; let err = null; lines = []; spotQ = []; pq = []; pq.f = 0; rec = true;
      const note = () => { G.scene.traverse(o => { if (!before.has(o) && o.parent && before.has(o.parent) && !serial.has(o)) { const k = o.__src || '?'; cntS[k] = (cntS[k] || 0) + 1; serial.set(o, k + '#' + cntS[k]); } }); };
      try { if (def.relic) { const F = ArcFx3, h = Object.keys((typeof ArcRelicFx !== 'undefined' && ArcRelicFx[def.id]) || {}).filter(k => k !== 'init')[0] || 'direct'; F.K.relicFireAt(def.id, h, false, foes[0]); } else G.cast(); } catch (e) { err = String(e && e.stack || e).slice(0, 300); }
      note();
      const last = FR[FR.length - 1];
      for (let f = 1; f <= last; f++) {
        pq.f = f;
        if (O.move) { const a = th + 1.75; p.x += Math.sin(a) * 4 / 30; p.z += Math.cos(a) * 4 / 30; p.face = a; }
        const L0 = lines.length; spotQ.push([p.x, p.z, 0]); G.bullets.forEach(b => spotQ.push([b.x, b.z, b.r || 0])); G.decoys.forEach(b => spotQ.push([b.x, b.z, 0]));
        try { G.update(1 / 30); } catch (e) { err = err || 'update ' + String(e && e.stack || e).slice(0, 300); }
        G.enemies = foes.slice(); foes.forEach(e => { e.hp = 1e9; }); place(); note();
        cam.position.set(p.x, 15.5, p.z + 9.5); cam.updateMatrixWorld(true);
        if (FR.indexOf(f) >= 0) {
          G.scene.updateMatrixWorld(true); const it = {};
          serial.forEach((n, o) => { if (!o.parent || !before.has(o.parent)) return; const s = sample(o); if (!s.P.length && !s.sprite) return; it[n] = { s, src: o.__src, sig: sig(o) }; });
          frames.push({ f, it, h: [p.x, p.z], L: lines.slice(L0) });
        }
      }
      rec = false; const parts = pq, spots = spotQ.concat(lines.flatMap(l => [0.1, 0.3, 0.5, 0.7, 0.9].map(k => [l[0] + Math.sin(l[2]) * l[3] * k, l[1] + Math.cos(l[2]) * l[3] * k, 0.5]))); pq = null; lines = null; spotQ = null;
      return { frames, err, n: serial.size, parts, spots };
    }
    const mean = P => { const c = [0, 0, 0]; P.forEach(p => { c[0] += p[0]; c[1] += p[1]; c[2] += p[2]; }); return c.map(x => x / P.length); };
    const shape = P => { const c = mean(P); let xx = 0, zz = 0, xz = 0, yy = 0; P.forEach(p => { const a = p[0] - c[0], b = p[2] - c[2]; xx += a * a; zz += b * b; xz += a * b; yy += (p[1] - c[1]) ** 2; }); const n = P.length, t = (xx + zz) / 2 / n, d = Math.sqrt(((xx - zz) / 2 / n) ** 2 + (xz / n) ** 2); return { a: Math.sqrt((t + d) / Math.max(1e-6, t - d)), L: 2 * Math.sqrt(3 * (t + d)), h: 2 * Math.sqrt(3 * yy / n), ang: 0.5 * Math.atan2(2 * xz, zz - xx) }; };
    const R2 = x => Math.round(x * 100) / 100;
    const out = [];
    if (O.relics) only.length = 1;
    for (const s of only) {
      G.setSchool(s); if (O.old && D.on) D.on = false;
      const Dk = arcDeck(s), done = new Set();
      const all = Dk.cards.map(c => ({ def: c, ids: [c.id] })).concat(Dk.combos.map(cb => ({ def: cb, ids: cb.cards || Dk.cards.filter(c => c.cat === cb.need.cat).slice(0, cb.need.n).map(c => c.id) })));
      if (O.relics) { all.length = 0; ARC_RELICS.forEach(d => all.push({ def: { id: d.id, name: d.name, relic: d }, ids: [] })); }
      for (const { def, ids } of all) {
        if (done.has(def.id)) continue; done.add(def.id);
        if (O.only && O.only.indexOf(def.id) < 0) continue;
        const a0 = O.a0 == null ? 0.4 : O.a0, runs = [];
        castOnce(s, def, ids, a0);                       // 先放一次暖身:共用的池子、貼圖第一次才建
        for (let i = 0; i < O.dirs; i++) runs.push(castOnce(s, def, ids, a0 + i * Math.PI * 2 / O.dirs));
        const ref = runs[0], r = { school: s, id: def.id, fx: def.fx, name: def.name, ult: !!def.ult, n: ref.n, err: ref.err, items: {}, cnt: runs.map(x => x.n).join(',') };
        runs.forEach((w, wi) => { if (!wi) return; const d = wi * Math.PI * 2 / O.dirs, cs = Math.cos(d), sn = Math.sin(d);
          const rot = p => [p[0] * cs + p[2] * sn, p[1], -p[0] * sn + p[2] * cs];      /* 世界 y 軸轉 d:(sin a, cos a) → (sin(a+d), cos(a+d)) */
          w.frames.forEach((fr, fi) => { const f0 = ref.frames[fi];
            for (const k in f0.it) { const A = f0.it[k], B = fr.it[k]; const I = r.items[k] = r.items[k] || { src: A.src, sig: A.sig, f: [], rot: 0, fix: 0, oth: 0, mis: 0, a: 0, L: 0, h: 0, bill: 0, spr: 0 };
              if (wi === 1) { I.f.push(f0.f); if (A.s.bill) I.bill++; if (A.s.sprite) I.spr++; if (A.s.fw != null) I.fw = R2(Math.atan2(Math.sin(A.s.fw - a0), Math.cos(A.s.fw - a0))); if (A.s.P.length) { const c0 = mean(A.s.P); let m = 99; ref.spots.forEach(q => { m = Math.min(m, Math.hypot(q[0] - c0[0], q[1] - c0[2])); }); I.off = Math.max(I.off == null ? 0 : I.off, R2(m)); } if (A.s.P.length) { const c = mean(A.s.P), ys = A.s.P.map(p => p[1]), H = Math.max(...ys) - Math.min(...ys); if (H >= 2.5) (I.tall = I.tall || []).push([f0.f, R2(c[0] - f0.h[0]), R2(c[2] - f0.h[1]), R2(H), R2(Math.hypot(Math.max(...A.s.P.map(p => p[0])) - Math.min(...A.s.P.map(p => p[0])), Math.max(...A.s.P.map(p => p[2])) - Math.min(...A.s.P.map(p => p[2]))))]); } if (A.s.tip != null) { (I.tips = I.tips || []).push(R2(Math.atan2(Math.sin(A.s.tip - a0), Math.cos(A.s.tip - a0)))); } }
              if (!B || B.src !== A.src || B.s.P.length !== A.s.P.length) { I.mis++; continue; }
              if (!A.s.P.length) continue;
              const ca = mean(A.s.P), cb = mean(B.s.P), ha = [f0.h[0], 0, f0.h[1]], hb = [fr.h[0], 0, fr.h[1]]; let er = 0, ef = 0, sz = 0;
              A.s.P.forEach((p, i) => { const q = B.s.P[i], u = [p[0] - ca[0], p[1] - ca[1], p[2] - ca[2]], w2 = [q[0] - cb[0], q[1] - cb[1], q[2] - cb[2]], ur = rot(u); er += (ur[0] - w2[0]) ** 2 + (ur[2] - w2[2]) ** 2; ef += (u[0] - w2[0]) ** 2 + (u[2] - w2[2]) ** 2; sz += u[0] * u[0] + u[2] * u[2]; });
              const sh = shape(A.s.P); if (sh.L > I.L) { I.L = R2(sh.L); I.h = R2(sh.h); } I.a = Math.max(I.a, R2(Math.min(99, sh.a)));
              const e1 = Math.sqrt(er / (sz + 1e-6)), e2 = Math.sqrt(ef / (sz + 1e-6));
              if (e1 < 0.15) I.rot++; else if (e2 < 0.15) I.fix++; else I.oth++;
              /* 位置:相對主角 */
              const pa = [ca[0] - ha[0], 0, ca[2] - ha[2]], pb = [cb[0] - hb[0], 0, cb[2] - hb[2]], pr = rot(pa), D1 = Math.hypot(pr[0] - pb[0], pr[2] - pb[2]), D2 = Math.hypot(pa[0] - pb[0], pa[2] - pb[2]), dd = Math.hypot(pa[0], pa[2]);
              I.dist = Math.max(I.dist || 0, R2(dd)); if (dd > 0.35) { if (D1 < 0.25 + dd * 0.06) I.pr = (I.pr || 0) + 1; else if (D2 < 0.25) I.pf = (I.pf || 0) + 1; else I.po = (I.po || 0) + 1; }
            } });
        });
        /* 粒子:第 0~30 格的平均速度與重心,要跟著轉 */
        const pv = w => { let n = 0, x = 0, z = 0, vx = 0, vz = 0, sp = 0; w.parts.forEach(q => { if (q[0] > 30) return; n++; x += q[1]; z += q[2]; vx += q[3]; vz += q[4]; sp += Math.hypot(q[3], q[4]); }); return n ? [x / n, z / n, vx / n, vz / n, sp / n, n] : null; };
        const p0 = pv(ref); if (p0) { let bad = 0; runs.forEach((w, wi) => { if (!wi) return; const q = pv(w), d = wi * Math.PI * 2 / O.dirs, cs = Math.cos(d), sn = Math.sin(d); if (!q) { bad++; return; } if (Math.hypot(p0[2] * cs + p0[3] * sn - q[2], -p0[2] * sn + p0[3] * cs - q[3]) > 0.35 + p0[4] * 0.25) bad++; }); r.pv = p0.map(R2); r.pvBad = bad; }
        r.lines = ref.frames.map(f => f.L.length ? f.L.slice(0, 3).map(l => [l[0], l[1], Math.atan2(Math.sin(l[2] - a0), Math.cos(l[2] - a0)), l[3], l[4]].map(R2)) : null).filter(Boolean)[0] || null;
        r.errs = D.errs.splice(0).slice(0, 3);
        out.push(r);
      }
    }
    return JSON.stringify(out);
  })()`, 'audit-facing'));
}

/* 長形(水平面長寬比 ≥ 1.35、長 ≥ 0.9)、不是正對鏡頭的牌面、方向停在世界方位 → 朝向寫死 */
export function verdict(r, tot) {
  const bad = [];
  for (const [k, I] of Object.entries(r.items)) {
    const big = I.a >= 1.35 && I.L >= 0.9 && I.bill < I.f.length;
    const why = [];
    if (I.a == null || I.L == null || I.a !== I.a) { bad.push({ k, why: ['算出 NaN'], ...I }); continue; }   // 位置或形狀算成 NaN:畫面上整個看不到
    if (big && I.fix > I.rot && I.fix >= I.oth) why.push('方向寫死');
    else if (big && I.oth > I.rot && I.oth > I.fix) why.push('方向不照瞄準');
    if ((I.pf || 0) > (I.pr || 0) && (I.pf || 0) > (I.po || 0)) why.push('位置寫死');
    /* 尖端一路指著背後(跟瞄準差 120° 以上、兩個以上的時間點都這樣)= 拿反了 */
    if (I.tips && I.tips.length > 1 && I.tips.every(t => Math.abs(t) > 2.1) && I.rot > I.fix) why.push('尖端朝後');
    if (why.length) bad.push({ k, why, ...I });
  }
  return bad;
}

/* 一定要對的幾件事(tests/00ze 用):其他可疑的多半是落雷、符號牌面、四周一圈的裝飾,要人看;下面這幾種沒有藉口。
   動物、龍頭、魚這些有臉的模型:臉要跟著施放方向;武器的尖端不能朝後;位置不能算成 NaN;不能出錯。
   繞圈游的魚、原地展示自轉的道具、往外一圈的劍陣本來就不朝施放方向,列在這裡 */
export const FREE = {
  face: ['iTwo', 'pisces', 'ren', 'gzSanWater'],                 // 雙魚、錦鯉:繞著圈游,頭朝游的方向
  ring: ['alNigredo3'],                                          // 一群烏鴉繞著場地飛
  tip: ['gzHeMetal', 'gzSanMetal', 'kenaz'],                     // 劍陣往四面八方;火把的火苗往後飄
};
export function mustFix(r) {
  const bad = [];
  if (r.err) bad.push('出錯 ' + r.err.slice(0, 120)); if (r.errs && r.errs.length) bad.push('特效錯誤 ' + String(r.errs[0]).slice(0, 120));
  for (const [k, I] of Object.entries(r.items)) {
    if (I.a == null || I.L == null || I.a !== I.a) { bad.push('位置算成 NaN ' + k); continue; }
    const face = /〔(?!prop|hammer)/.test(I.sig);
    if (face && I.fix > I.rot && I.fix >= I.oth && !FREE.face.includes(r.id) && !FREE.ring.includes(r.id)) bad.push('臉的方向寫死 ' + k + ' ' + I.sig.slice(0, 20));
    if (I.tips && I.tips.length > 1 && I.tips.every(t => Math.abs(t) > 2.1) && I.rot > I.fix && !FREE.tip.includes(r.id)) bad.push('尖端朝後 ' + k);
  }
  return bad;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const arg = n => { const i = process.argv.indexOf('--' + n); return i < 0 ? null : process.argv[i + 1]; }, has = n => process.argv.includes('--' + n);
  const res = await auditFacing({ school: arg('school'), dirs: +(arg('dirs') || 8), old: has('old'), relics: has('relics'), rich: has('rich'), move: has('move'), awake: has('awake'), only: arg('only') && arg('only').split(',') });
  if (arg('json')) writeFileSync(arg('json'), JSON.stringify(res));
  if (has('check')) { const b = res.map(r => [r, mustFix(r)]).filter(x => x[1].length); b.forEach(([r, w]) => console.log(`${r.school} ${r.id} ${r.name}:${w.join(';')}`)); console.log(`${res.length} 招,${b.length} 招一定要修`); process.exit(b.length ? 1 : 0); }
  let n = 0;
  for (const r of res) {
    const bad = verdict(r);
    if (r.err) console.log('!! ', r.id, r.err);
    if (r.errs.length) console.log('!! ', r.id, r.errs[0]);
    if (!bad.length && !has('all')) continue;
    if (bad.length) n++;
    console.log(`\n${r.school} ${r.id} ${r.name}${r.ult ? '(大招)' : ''} 物件 ${r.cnt}${r.pvBad ? ' 粒子方向差 ' + r.pvBad : ''}`);
    bad.forEach(b => console.log(`   ${b.why.join('+').padEnd(10)} ${b.src}  ${b.sig}  長${b.L} 高${b.h} 比${b.a} 距${b.dist} 轉${b.rot}/定${b.fix}/他${b.oth}/缺${b.mis} 位轉${b.pr || 0}/定${b.pf || 0}/他${b.po || 0}${b.fw != null ? ' 正面差' + b.fw : ''}${b.bill ? ' 正對鏡頭' : ''} 格${b.f.join(',')}`));
  }
  console.log(`\n${res.length} 招,${n} 招有可疑的物件`);
}
