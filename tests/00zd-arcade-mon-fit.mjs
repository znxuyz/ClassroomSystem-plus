/* 3.83.0 怪物與 Boss 模型對齊新特效(js/arcade/04x-mon-fit.js,特效庫 vfx-library 0.99.0;使用者 12/31「挑不搭的幾隻修」)
   ────────────────────────────────────────────
     · 挑出來的 16 隻都在 FIT 表裡,名字都對得到真的怪;其他 19 隻完全不碰
     · 只改長相:同一隻怪修正開 / 關,碰撞半徑、血量、傷害、速度、座標一樣;同一下傷害算出來一樣
     · 材質換了(貼圖乘亮、邊光)、特效對準的高度 e._fitY 有設;關掉就完全是原本的材質
     · 出場、走、放招、受擊、第二階段、倒下跑過一輪沒有錯;放大的模型腳不會穿地
     · 骨頭收回來之後不會越擺越歪(回到原本的姿勢附近)
     node tests/00zd-arcade-mon-fit.mjs */
import { report } from './lib.mjs';
import { bootArcade } from './arcade-vm.mjs';

const lines = [];
const ok = (n, c, e) => lines.push((c ? '✓ ' : '✗ ') + n + (e != null && e !== '' ? ' — ' + e : ''));
const { run, loadErr, errs } = bootArcade();
ok('載入沒有錯誤', loadErr.length === 0, loadErr.join('; '));
if (loadErr.length) process.exit(report('怪物模型對齊特效', lines, []) ? 0 : 1);

const R = JSON.parse(await run(`(async () => {
  const G = ArcGame, F = ArcMonFit, out = { rows: {}, err: null };
  ArcUI.toast = () => {}; ArcUI.dmgNum = () => {};
  ['shop', 'event'].forEach(k => { ArcUI[k] = (s, go) => go(); }); ArcUI.camp = go => go(); ArcUI.relicChoice = (o, done) => done(null);
  ArcMeta.data = ArcMeta.migrate(ArcMeta.blank()); ArcMeta.data.schools = ARC_SCHOOLS.map(s => s.id); ArcMeta._key = { classId: null, uid: 'guest' }; ArcMeta.save = () => {};
  let now = 0;
  const step = secs => { for (let t = 0; t < secs; t += 1 / 30) { now += 33; __now = now;
    try { G.update(1 / 30); } catch (e) { out.err = out.err || String(e && e.stack || e).slice(0, 300); }
    const due = __timers.filter(x => x.t <= now); __timers = __timers.filter(x => x.t > now); due.forEach(x => { try { x.fn(); } catch (e) {} }); } };
  const clear = () => { G.enemies.slice().forEach(e => { try { G.removeMesh(e.mesh); G.removeMesh(e.tele); } catch (er) {} }); G.enemies.length = 0; G.boss = null; };
  const tough = () => { G.p.hp = G.p.maxHp = 99999; G.p.energy = 999; };
  const start = async f => { await G.start(__fake('host'), { stats: ArcMeta.startStats(), school: 'rune', schools: ArcMeta.data.schools, picked: true, floor: f, control: 'keys', onSave() {}, onFloorEnd: () => ({ dust: 0, got: [] }), onDead() {}, onPick() {} }); clear(); G.phase = 'fight'; G.plan = []; };
  await start(1);
  const floorOf = {}; for (let f = 1; f <= 100; f++) { if (G.floorKind(f) === 'normal') continue; const t = G.bossType(f); if (!floorOf[t]) floorOf[t] = f; }
  /* 假的模型(真的 Meshy 模型在私人圖庫):一個方塊 + 兩節骨頭 */
  const fakeMd = () => { const s = new THREE.Group(), b0 = new THREE.Bone(), b1 = new THREE.Bone(); b0.name = 'Bone_000'; b1.name = 'Bone_001'; b0.add(b1); s.add(b0);
    const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial()); m.position.y = 0.5; s.add(m); return { scene: s, box: new THREE.Box3(new THREE.Vector3(-0.5, 0, -0.5), new THREE.Vector3(0.5, 1, 0.5)), clip: null, skinned: false, loading: false }; };
  const kinds = Object.keys(ARC_ENEMIES).concat(Object.keys(floorOf).filter(k => !ARC_ENEMIES[k]));
  out.all = kinds.length; out.fit = Object.keys(F.FIT).length; out.bad = Object.keys(F.FIT).filter(k => !kinds.includes(k));
  G.loadMonsters = () => {};
  const born = (k, on) => { clear(); F.on = on; G.floor = floorOf[k] || 5; G._mon = { [k]: fakeMd() }; G._seed = 99; const r0 = Math.random; let sd = 5; Math.random = () => (sd = sd * 16807 % 2147483647) / 2147483647;
    const e = G.spawnAt({ x: 0, z: -3 }, k, { boss: k in floorOf, delay: 0.01 }); if (k in floorOf) G.boss = e; Math.random = r0; return e; };
  const num = e => [e.r, e.maxHp, e.hp, e.dmg, e.speed, e.x, e.z].map(v => typeof v === 'number' ? +v.toFixed(4) : v).join('/');
  const matOf = e => { let m = null; e.mesh.userData.body.traverse(o => { if (!m && o.isMesh && o.material && o.material.isMeshStandardMaterial) m = o.material; }); return m; };
  for (const k of kinds) {
    const row = out.rows[k] = { fit: k in F.FIT };
    let e = born(k, false); if (!e || !e.mesh) { row.none = 1; continue; }
    const a = num(e), da = (() => { tough(); const h = e.hp; e.spawn = 0; const r0 = Math.random; Math.random = () => 0.5; G.damage(e, 1, { elem: 'phys', src: 'card' }); Math.random = r0; return +(h - e.hp).toFixed(4); })();
    const lowY = q => new THREE.Box3().setFromObject(q.mesh.userData.body).min.y, y0 = lowY(e); const m0 = matOf(e); row.offPlain = !e._fit && !e._fitY && (!m0 || !m0.userData.fitU);
    e = born(k, true); const b = num(e), db = (() => { tough(); const h = e.hp; e.spawn = 0; const r0 = Math.random; Math.random = () => 0.5; G.damage(e, 1, { elem: 'phys', src: 'card' }); Math.random = r0; return +(h - e.hp).toFixed(4); })();
    row.same = a === b && da === db ? 1 : a + ' | ' + b + ' | ' + da + ' ' + db;
    row.low = +(lowY(e) - y0).toFixed(2); const m1 = matOf(e), f = F.FIT[k]; row.dressed = !!e._fit === row.fit && (!row.fit || !f.col || !!(m1 && m1.userData.fitU));
    row.y = f && f.y ? e._fitY > 0.5 : true;
    if (!row.fit) continue;
    /* 跑一輪:走、放招、受擊、第二階段、倒下 */
    tough(); step(1.2); for (let i = 0; i < 3 && G.enemies.includes(e); i++) { tough(); e.hp = e.maxHp; e.cd = 0.1; step(0.9); }
    if (G.enemies.includes(e)) { row.nan = [e.mesh.userData.body.rotation.x, e.mesh.userData.body.scale.x, e.x].some(v => !isFinite(v));
      e.mesh.userData.enrage = true; tough(); step(0.3); const me = matOf(e); row.rage = !f.rage || (e.flash > 0) || (me && me.emissive.getHex() === f.rage) || (me && me.emissive.getHex().toString(16));
      if (e.rig) row.bone = Math.max(...e.rig.list.map(q => q.o.quaternion.angleTo(q.q0)));
      tough(); e.hp = 1; G.damage(e, 9999, { elem: 'true', src: 'relic', noCrit: true }); step(0.6); }
  }
  F.on = true;
  out.errs = F.errs.concat((ArcFx3.errs || []).slice(0, 3)); out.dir = ArcDirector.on;
  return JSON.stringify(out);
})()`));

const L = Object.entries(R.rows), fit = L.filter(([, r]) => r.fit);
ok('挑出來修的是 16 隻', R.fit === 16 && fit.length === 16, R.fit + ' / 全部 ' + R.all + ' 隻');
ok('表裡的名字都是真的怪', R.bad.length === 0, R.bad.join(','));
ok('每一隻都生得出來', L.every(([, r]) => !r.none), L.filter(([, r]) => r.none).map(x => x[0]).join(','));
ok('開 / 關修正:半徑、血量、傷害、速度、位置、同一下傷害都一樣', L.every(([, r]) => r.same === 1), L.filter(([, r]) => r.same !== 1).map(([k, r]) => k + ' ' + r.same).slice(0, 3).join(' ; '));
ok('關掉就是原本的材質', L.every(([, r]) => r.offPlain), L.filter(([, r]) => !r.offPlain).map(x => x[0]).join(','));
ok('只有挑出來的換了材質,其他保留', L.every(([, r]) => r.dressed), L.filter(([, r]) => !r.dressed).map(x => x[0]).join(','));
ok('特效對準身體的高度有設好', L.every(([, r]) => r.y), L.filter(([, r]) => !r.y).map(x => x[0]).join(','));
ok('腳的高度跟原本差不到 0.35(大鐘匠原本浮在半空,往下放 0.28)', L.every(([, r]) => Math.abs(r.low) < 0.35), L.filter(([, r]) => Math.abs(r.low) >= 0.35).map(([k, r]) => k + ' ' + r.low).join(','));
ok('姿勢沒有壞掉的數字', fit.every(([, r]) => !r.nan), fit.filter(([, r]) => r.nan).map(x => x[0]).join(','));
ok('第二階段用自己的顏色', fit.every(([, r]) => r.rage === true || r.rage == null), fit.filter(([, r]) => r.rage !== true && r.rage != null).map(([k, r]) => k + ' ' + r.rage).join(','));
ok('骨頭沒有越擺越歪', fit.every(([, r]) => r.bone == null || r.bone < 1), fit.filter(([, r]) => r.bone >= 1).map(([k, r]) => k + ' ' + r.bone).join(','));
ok('跑一輪沒有錯', !R.err && !R.errs.length, [R.err].concat(R.errs).filter(Boolean).join(' | '));
ok('特效 2.0 / 3.0 沒有因此退回', R.dir === true);
process.exit(report('怪物模型對齊特效', lines, errs) ? 0 : 1);
