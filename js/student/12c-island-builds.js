/* ============================================
   守護獸島 · 13 個設施的模型(IslandBuilds)
   ────────────────────────────────────────────
   2026-12-26 美術重製。每一棟各自設計(不是換顏色的方塊),零件全部合併成
   一個實心 mesh + 一個發光 mesh;會動的部分(門、傳送水晶、卡牌招牌、齒輪、符文盤、船、旗、蜜蜂)另外一個物件。
   局部座標:設施中心在原點、地基頂面 y = 0,正面朝 +z(南邊、鏡頭那一邊)。
   ctx 同 IslandWorld;anim 收集會動的東西,tick() 每一幀推。
============================================ */
const IslandBuilds = (() => {
  const K = () => IslandKit;
  const TAU = Math.PI * 2;
  const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  const mixC = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t).getHex();
  const B = seed => new (K().Builder)(seed);

  /* ---------- 共用形狀 ---------- */
  function extrude(key, shapeFn, depth, bevel = 0.02) {
    return K().G('ex' + key, () => { const s = shapeFn(); const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1, curveSegments: 6 }); g.translate(0, 0, -depth / 2); g.deleteAttribute('uv'); return g; });
  }
  const gear = (r, teeth, depth) => extrude(`gear${r},${teeth},${depth}`, () => {
    const s = new THREE.Shape(), n = teeth * 4;
    for (let i = 0; i <= n; i++) { const a = i / n * TAU, out = (i % 4 === 1 || i % 4 === 2) ? 1 : 0.8; const x = Math.cos(a) * r * out, y = Math.sin(a) * r * out; i ? s.lineTo(x, y) : s.moveTo(x, y); }
    const h = new THREE.Path(); h.absarc(0, 0, r * 0.28, 0, TAU, true); s.holes.push(h); return s;
  }, depth, 0.02);
  const jigsaw = (sz, depth) => extrude(`jig${sz},${depth}`, () => {
    const s = new THREE.Shape(), a = sz / 2, k = sz * 0.17;
    s.moveTo(-a, -a); s.lineTo(-k, -a); s.absarc(0, -a - k * 0.6, k, Math.PI * 0.8, Math.PI * 0.2, true); s.lineTo(a, -a);
    s.lineTo(a, -k); s.absarc(a + k * 0.6, 0, k, -Math.PI * 0.7, Math.PI * 0.7, false); s.lineTo(a, a);
    s.lineTo(k, a); s.absarc(0, a - k * 0.6, k, Math.PI * 0.2, Math.PI * 0.8, false); s.lineTo(-a, a); s.lineTo(-a, -a); return s;
  }, depth, 0.03);
  const star = (r, depth) => extrude(`star${r},${depth}`, () => { const s = new THREE.Shape(); for (let i = 0; i <= 10; i++) { const a = Math.PI / 2 + i / 10 * TAU, rr = i % 2 ? r * 0.45 : r; i ? s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } return s; }, depth, 0.01);
  const arch = (w, h, t, depth) => extrude(`arch${w},${h},${t},${depth}`, () => {
    const s = new THREE.Shape(), r = w / 2; s.moveTo(-r - t, 0); s.lineTo(-r - t, h - r); s.absarc(0, h - r, r + t, Math.PI, 0, true); s.lineTo(r + t, 0); s.lineTo(r, 0); s.lineTo(r, h - r); s.absarc(0, h - r, r, 0, Math.PI, false); s.lineTo(-r, 0); s.lineTo(-r - t, 0); return s;
  }, depth, 0.03);
  const barrel = () => K().lathe('barrel', [[0, 0], [0.24, 0], [0.29, 0.15], [0.31, 0.32], [0.29, 0.5], [0.24, 0.64], [0, 0.64]], 12);
  function barrelPart(b, x, z, col, ry = 0) {
    b.add(barrel(), col || 0x9a6a40, { x, z, ry, tone: 0.08 });
    for (const y of [0.1, 0.54]) b.add(K().torus(0.27, 0.018, 4, 14), 0x4a4440, { x, y, z, rx: Math.PI / 2 });
    b.add(K().cyl(0.25, 0.25, 0.02, 12), 0xc8a070, { x, y: 0.64, z });
  }
  function crate(b, x, y, z, s, col, ry = 0) {
    b.at(x, y, z, ry);
    b.add(K().bbox(s, s, s, 0.02), col || 0xb08458, { y: s / 2, tone: 0.1 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.add(K().bbox(0.06, s, 0.06, 0.01), mixC(col || 0xb08458, 0x000000, 0.3), { x: sx * (s / 2 - 0.02), y: s / 2, z: sz * (s / 2 - 0.02) });
    b.add(K().bbox(s * 1.02, 0.06, 0.04, 0.01), mixC(col || 0xb08458, 0x000000, 0.3), { y: s / 2, z: s / 2 }, ).add(K().bbox(0.04, 0.06, s * 1.02, 0.01), mixC(col || 0xb08458, 0x000000, 0.3), { x: s / 2, y: s / 2 });
    b.end();
  }
  function flowerBox(b, x, y, z, w, flowers) {
    b.add(K().bbox(w, 0.22, 0.26, 0.02), 0x8a5a36, { x, y, z });
    b.add(K().bbox(w - 0.06, 0.04, 0.2, 0.01), 0x4a3a2a, { x, y: y + 0.1, z });
    for (let i = 0; i < Math.round(w / 0.16); i++) {
      const fx = x - w / 2 + 0.1 + i * 0.16;
      b.add(K().blob(500 + i % 5, 3, 0, 0.7), 0x4f8a3e, { x: fx, y: y + 0.16, z: z + (i % 2 ? 0.04 : -0.04), s: 0.1, tone: 0.1 });
      b.add(K().sph(0.045, 6, 4), flowers[i % flowers.length], { x: fx + 0.02, y: y + 0.24, z: z + 0.06, tone: 0.05 });
    }
  }
  function lampPost(b, x, z, h = 2.1, o = {}) {
    const metal = o.metal || 0x2e2c2a;
    b.add(K().bcyl(0.16, 0.2, 0.25, 8, 0.03), o.base || 0x8a8478, { x, y: 0.12, z });
    b.add(K().cyl(0.045, 0.06, h, 8), metal, { x, y: h / 2 + 0.2, z });
    b.add(K().cyl(0.03, 0.03, 0.35, 6), metal, { x: x + 0.15, y: h + 0.15, z, rz: Math.PI / 2 });
    b.at(x + 0.32, h + 0.02, z); K().lamp(b, { light: o.light || 0xffc46a, size: 1.6 }); b.end();
  }
  function bench(b, x, z, ry, col) {
    b.at(x, 0, z, ry);
    for (const sx of [-0.55, 0.55]) { b.add(K().bbox(0.08, 0.42, 0.42, 0.01), 0x3a3430, { x: sx, y: 0.21 }); b.add(K().bbox(0.08, 0.5, 0.06, 0.01), 0x3a3430, { x: sx, y: 0.62, z: -0.2 }); }
    for (let i = 0; i < 3; i++) b.add(K().bbox(1.3, 0.05, 0.12, 0.012), col || 0xb07a48, { y: 0.44, z: -0.12 + i * 0.13, tone: 0.08 });
    for (let i = 0; i < 2; i++) b.add(K().bbox(1.3, 0.1, 0.04, 0.012), col || 0xb07a48, { y: 0.62 + i * 0.16, z: -0.22, rx: -0.12, tone: 0.08 });
    b.end();
  }
  function fence(b, x0, z0, x1, z1, col) {
    const len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(2, Math.round(len / 0.55)), ry = Math.atan2(x1 - x0, z1 - z0) - Math.PI / 2;
    for (let i = 0; i <= n; i++) { const t = i / n; b.add(K().bbox(0.09, 0.62, 0.09, 0.015), col, { x: x0 + (x1 - x0) * t, y: 0.31, z: z0 + (z1 - z0) * t }); b.add(K().cone(0.07, 0.1, 4), col, { x: x0 + (x1 - x0) * t, y: 0.67, z: z0 + (z1 - z0) * t, ry: Math.PI / 4 }); }
    for (const y of [0.24, 0.48]) b.add(K().bbox(len, 0.06, 0.04, 0.01), col, { x: (x0 + x1) / 2, y, z: (z0 + z1) / 2, ry: -ry });
  }
  function flag(ctx, g, x, y, z, col, size = 1) {
    const geo = new THREE.PlaneGeometry(0.9 * size, 0.55 * size, 8, 3); geo.translate(0.45 * size, 0, 0); geo.deleteAttribute('uv');
    const c = new Float32Array(geo.attributes.position.count * 3), lc = K().lin(col);
    for (let i = 0; i < geo.attributes.position.count; i++) { const k = 0.85 + 0.15 * (geo.attributes.position.getY(i) > 0 ? 1 : 0); c.set([lc.r * k, lc.g * k, lc.b * k], i * 3); }
    geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
    const m = K().material('flag', { tier: ctx.T.id, side: THREE.DoubleSide, grain: 0.05, rough: 0.8 });
    if (!m.userData.flagged) { m.userData.flagged = true; const ob = m.onBeforeCompile; m.onBeforeCompile = sh => { ob && ob(sh); sh.uniforms.islTime = K().U.time; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float islTime;').replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat fu = max(0.0, position.x);\ntransformed.z += sin(islTime * 5.0 - fu * 6.0) * 0.12 * fu;\ntransformed.y += sin(islTime * 3.7 - fu * 4.0) * 0.03 * fu;'); }; }
    const f = new THREE.Mesh(geo, m); f.position.set(x, y, z); g.add(f); ctx.I.disposables.push(geo);
    return f;
  }
  const WHITE_FL = [0xffffff, 0xffd0dc, 0xffe48a, 0xc8a8ff, 0xff9f7a];

  /* ================= 家 ================= */
  function home(ctx, g, f) {
    const { I, P, T } = ctx, W = 4.4, D = 4.4, Hh = 2.8, th = 0.16, dw = 1.15, dh = 2.0, side = (W - dw) / 2;
    const wall = P.wall, wood = P.wood, dark = P.woodDark, stone = P.stone, b = B(11);
    K().stoneBase(b, W + 0.5, D + 0.5, 0.38, { color: stone, seed: 3, n: 18 });
    b.at(0, 0.25, 0);
    // 下半截石牆、上半截白牆 + 木框架
    const lowH = 0.85;
    const wallPiece = (w, h, x, y, z, ry) => { b.add(K().bbox(w, h, th, 0.02), wall, { x, y, z, ry, grad: 0.12 }); };
    for (const [w, x, z, ry] of [[W, 0, -D / 2, 0], [D, -W / 2, 0, Math.PI / 2], [D, W / 2, 0, Math.PI / 2]]) {
      wallPiece(w, Hh - lowH, x, lowH + (Hh - lowH) / 2, z, ry);
      b.add(K().bbox(w + 0.06, lowH, th + 0.06, 0.03), mixC(stone, 0xffffff, 0.1), { x, y: lowH / 2, z, ry, grad: 0.2, tone: 0.05 });
    }
    // 正面:門的兩邊、門上
    for (const sx of [-1, 1]) { wallPiece(side, Hh - lowH, sx * (dw / 2 + side / 2), lowH + (Hh - lowH) / 2, D / 2, 0); b.add(K().bbox(side + 0.03, lowH, th + 0.06, 0.03), mixC(stone, 0xffffff, 0.1), { x: sx * (dw / 2 + side / 2), y: lowH / 2, z: D / 2, grad: 0.2 }); }
    wallPiece(dw, Hh - dh, 0, dh + (Hh - dh) / 2, D / 2, 0);
    // 石塊紋(下半截)
    for (let i = 0; i < 26; i++) { const sidei = i % 4, t = hash(i, 3), y = 0.18 + (i % 3) * 0.26; let x, z, ry = 0;
      if (sidei === 0) { x = -W / 2 + 0.2 + t * (W - 0.4); z = D / 2 + 0.05; if (Math.abs(x) < dw / 2 + 0.1) continue; } else if (sidei === 1) { x = -W / 2 - 0.05; z = -D / 2 + 0.2 + t * (D - 0.4); ry = Math.PI / 2; } else if (sidei === 2) { x = W / 2 + 0.05; z = -D / 2 + 0.2 + t * (D - 0.4); ry = Math.PI / 2; } else { x = -W / 2 + 0.2 + t * (W - 0.4); z = -D / 2 - 0.05; }
      b.add(K().bbox(0.36 + hash(i, 5) * 0.2, 0.18, 0.06, 0.025), mixC(stone, 0x000000, 0.05 + hash(i, 7) * 0.1), { x, y, z, ry, tone: 0.06 }); }
    // 木框架:角柱、腰梁、頂梁
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.add(K().bbox(0.2, Hh, 0.2, 0.03), dark, { x: sx * W / 2, y: Hh / 2, z: sz * D / 2 });
    for (const [w, x, z, ry] of [[W, 0, D / 2 + 0.03, 0], [W, 0, -D / 2 - 0.03, 0], [D, -W / 2 - 0.03, 0, Math.PI / 2], [D, W / 2 + 0.03, 0, Math.PI / 2]]) {
      b.add(K().bbox(w + 0.1, 0.14, 0.12, 0.02), dark, { x, y: Hh - 0.07, z, ry });
      if (Math.abs(z) > 0.1 && z > 0) { for (const sx of [-1, 1]) b.add(K().bbox(side, 0.12, 0.1, 0.02), dark, { x: sx * (dw / 2 + side / 2), y: lowH + 0.06, z, ry }); }
      else b.add(K().bbox(w + 0.06, 0.12, 0.1, 0.02), dark, { x, y: lowH + 0.06, z, ry });
    }
    for (const sx of [-1, 1]) b.add(K().bbox(0.1, Hh - lowH - 0.2, 0.08, 0.015), dark, { x: sx * (W / 2 - 0.45), y: lowH + (Hh - lowH) / 2, z: -D / 2 - 0.06 });
    // 窗
    for (const sx of [-1.45, 1.45]) { b.at(sx, 1.62, D / 2 + 0.08); K().windowPart(b, 0.72, 0.7, { frame: dark, shutters: P.shutter || mixC(P.roof, 0x2a3a2a, 0.35), glass: P.window }); b.end(); flowerBox(b, sx, 1.08, D / 2 + 0.2, 0.86, WHITE_FL); }
    for (const sx of [-1, 1]) { b.at(sx * (W / 2 + 0.08), 1.62, -0.2, sx * Math.PI / 2); K().windowPart(b, 0.7, 0.7, { frame: dark, glass: P.window }); b.end(); }
    b.at(0, 1.62, -D / 2 - 0.08, Math.PI); K().windowPart(b, 0.9, 0.7, { frame: dark, glass: P.window }); b.end();
    // 屋頂(山牆朝前,屋脊沿前後)
    b.at(0, Hh, 0, Math.PI / 2); K().gableRoof(b, D, W, 1.95, { color: P.roof, dark: mixC(P.roof, 0x2a1a10, 0.35), over: 0.42, rows: 6, wall, ridge: mixC(P.roof, 0x2a1a10, 0.4) }); b.end();
    // 正面山牆的木框與圓窗
    b.add(K().bbox(0.1, 1.5, 0.08, 0.015), dark, { y: Hh + 0.72, z: D / 2 + 0.03 });
    b.add(K().bbox(1.6, 0.08, 0.08, 0.015), dark, { y: Hh + 0.42, z: D / 2 + 0.03, rz: 0.55, x: -0.55 }).add(K().bbox(1.6, 0.08, 0.08, 0.015), dark, { y: Hh + 0.42, z: D / 2 + 0.03, rz: -0.55, x: 0.55 });
    b.add(K().torus(0.26, 0.05, 6, 16), dark, { y: Hh + 0.95, z: D / 2 + 0.06 }); b.add(K().cyl(0.24, 0.24, 0.02, 16), P.window, { y: Hh + 0.95, z: D / 2 + 0.04, rx: Math.PI / 2, glow: true });
    b.add(K().bbox(0.03, 0.46, 0.03, 0), dark, { y: Hh + 0.95, z: D / 2 + 0.07 }).add(K().bbox(0.46, 0.03, 0.03, 0), dark, { y: Hh + 0.95, z: D / 2 + 0.07 });
    b.halo(0, Hh + 0.95, D / 2 + 0.2, 1.2, P.window);
    // 煙囪(磚)
    const cx = 1.15, cz = -1.0;
    for (let i = 0; i < 9; i++) for (let k = 0; k < 2; k++) b.add(K().bbox(0.26, 0.15, 0.5, 0.015), [0xb4583e, 0xa24c36, 0xc06048][(i + k) % 3], { x: cx + (k - 0.5) * 0.28 + (i % 2) * 0.02, y: Hh + 0.6 + i * 0.16, z: cz, tone: 0.05 });
    b.add(K().bbox(0.7, 0.1, 0.62, 0.02), 0x6a5a50, { x: cx, y: Hh + 0.6 + 9 * 0.16 + 0.02, z: cz });
    I.smoke.push({ x: f.x + cx, y: I.homeY + 0.25 + Hh + 2.2, z: -f.y + cz });
    // 門廊:兩根柱子 + 小屋頂 + 燈
    for (const sx of [-0.85, 0.85]) b.add(K().bcyl(0.07, 0.08, 2.35, 8, 0.02), dark, { x: sx, y: 1.17, z: D / 2 + 0.75 });
    b.at(0, 2.35, D / 2 + 0.42); K().gableRoof(b, 2.1, 0.95, 0.42, { color: P.roof, dark: mixC(P.roof, 0x2a1a10, 0.35), over: 0.12, rows: 2, th: 0.08, wall: dark, gable: false }); b.end();
    for (const sx of [-0.85, 0.85]) b.add(K().bbox(0.06, 0.06, 0.8, 0.01), dark, { x: sx, y: 2.3, z: D / 2 + 0.38 });
    b.at(0.72, 1.85, D / 2 + 0.12); K().lamp(b, { light: P.window, size: 1.5 }); b.end();
    b.add(K().bbox(0.9, 0.02, 0.5, 0.01), 0xa84a3a, { y: 0.01, z: D / 2 + 0.4 });   // 門口地墊
    b.end();
    // 門口台階
    b.at(0, 0, D / 2 + 0.2); K().steps(b, 1.6, 2, 0.13, 0.32, stone); b.end();
    // 前院:左右矮籬笆 + 郵筒
    fence(b, -W / 2 - 0.3, D / 2 + 0.9, -1.1, D / 2 + 1.9, 0xe8dcc8); fence(b, W / 2 + 0.3, D / 2 + 0.9, 1.1, D / 2 + 1.9, 0xe8dcc8);
    b.add(K().cyl(0.04, 0.04, 1.0, 6), dark, { x: 1.9, y: 0.5, z: D / 2 + 1.6 }); b.add(K().bbox(0.36, 0.26, 0.24, 0.04), 0xc84a3a, { x: 1.9, y: 1.05, z: D / 2 + 1.6 });
    const grp = b.build(T.id); g.add(grp);
    // 門(轉軸在左邊,開門動畫用)
    I.door = new THREE.Group(); I.door.position.set(-dw / 2, 0.25, D / 2);
    const db = B(12); db.ao = 0; db.at(dw / 2, 0, 0); K().doorPart(db, dw - 0.06, dh - 0.27, { wood, frame: dark }); db.end();
    const dg = db.build(T.id); I.door.add(dg);
    // 門框不跟著轉:從上面門框那幾塊剔掉的話太麻煩,門框就做在牆上
    I.doorLining = new THREE.Mesh(K().plane(dw - 0.04, dh - 0.3), K().material('glow', {}));
    const lc = K().lin(0xc89a6a).multiplyScalar(0.8); const lcol = new Float32Array(12); for (let i = 0; i < 4; i++) lcol.set([lc.r, lc.g, lc.b], i * 3);
    I.doorLining.geometry = I.doorLining.geometry.clone(); I.doorLining.geometry.setAttribute('color', new THREE.BufferAttribute(lcol, 3));
    I.doorLining.position.set(dw / 2, (dh - 0.25) / 2, -0.07); I.doorLining.rotation.y = Math.PI; I.door.add(I.doorLining);
    g.add(I.door);
    // 室內(從房間走出來時看到):牆內側、地板、地毯、書桌、櫃子
    const ib = B(13); ib.ao = 0;
    const inC = 0xf3e6cf, o = 0.09;
    const lin = (w, h, x, y, z, ry, rx) => ib.add(K().plane(w, h), inC, { x, y, z, ry: ry || 0, rx: rx || 0, glow: true, tone: 0 });
    ib.at(0, 0.25, 0);
    lin(W - 0.2, Hh, 0, Hh / 2, -D / 2 + o, 0); lin(D - 0.2, Hh, -W / 2 + o, Hh / 2, 0, Math.PI / 2); lin(D - 0.2, Hh, W / 2 - o, Hh / 2, 0, -Math.PI / 2);
    lin(side, Hh, -(dw / 2 + side / 2), Hh / 2, D / 2 - o, Math.PI); lin(side, Hh, dw / 2 + side / 2, Hh / 2, D / 2 - o, Math.PI); lin(dw, Hh - dh, 0, dh + (Hh - dh) / 2, D / 2 - o, Math.PI);
    lin(W - 0.2, D - 0.2, 0, Hh - o, 0, 0, Math.PI / 2);
    for (const sx of [-1.45, 1.45]) ib.add(K().plane(0.72, 0.7), 0xbfe6ff, { x: sx, y: 1.62 - 0.25, z: D / 2 - o - 0.01, ry: Math.PI, glow: true });
    ib.add(K().bbox(W - 0.4, 0.04, D - 0.4, 0), 0xb88a5a, { y: 0.02, glow: true }).add(K().cyl(1.0, 1.0, 0.03, 20), 0xd8b0d0, { y: 0.05, z: 0.3, glow: true });
    ib.add(K().bbox(1.4, 0.7, 0.6, 0.03), 0x8a6040, { x: -1.2, y: 0.37, z: -1.7, glow: true }).add(K().bbox(0.6, 0.4, 0.05, 0), 0x3a5a8a, { x: -1.2, y: 0.95, z: -1.85, glow: true });
    ib.add(K().bbox(0.7, 1.4, 0.4, 0.03), 0x9a7050, { x: 1.6, y: 0.72, z: -1.85, glow: true }).add(K().bbox(0.9, 0.06, 0.6, 0.02), 0x8a6040, { x: 1.5, y: 0.35, z: 1.4, glow: true });
    ib.end();
    I.houseInside = ib.build(T.id);
    I.houseInside.visible = I.inRoom; I.doorLining.visible = I.inRoom;
    g.add(I.houseInside);
    return { hit: [4.8, 4.8, 4.8] };
  }

  /* ================= 傳送石 ================= */
  function stone(ctx, g, f) {
    const { I, P, T } = ctx, b = B(21), st = P.stone, glow = P.rune || 0x7fe8ff;
    b.add(K().bcyl(1.15, 1.3, 0.28, 16, 0.05), mixC(st, 0x000000, 0.1), { y: 0.02 }).add(K().bcyl(0.92, 1.02, 0.22, 16, 0.04), st, { y: 0.27 });
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; b.add(K().bbox(0.16, 0.03, 0.06, 0), glow, { x: Math.cos(a) * 0.78, y: 0.39, z: Math.sin(a) * 0.78, ry: -a, glow: true }); }
    b.add(K().torus(0.55, 0.035, 6, 24), glow, { y: 0.4, rx: Math.PI / 2, glow: true });
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + Math.PI / 4; b.add(K().rock(40 + i), mixC(st, 0x606060, 0.2), { x: Math.cos(a) * 1.15, y: 0.35, z: Math.sin(a) * 1.15, sx: 0.2, sy: 0.55, sz: 0.2, flat: true }); b.add(K().bbox(0.04, 0.22, 0.02, 0), glow, { x: Math.cos(a) * 1.2, y: 0.42, z: Math.sin(a) * 1.2 + 0.0, ry: -a + Math.PI / 2, glow: true }); }
    b.halo(0, 0.45, 0, 2.4, glow);
    g.add(b.build(T.id));
    // 浮著的水晶(外殼 + 發光核心)與繞著轉的符文環
    const cg = new THREE.Group(); cg.position.y = 1.55;
    const cb = B(22); cb.ao = 0;
    const crystal = K().G('tpcrys', () => { const a = new THREE.OctahedronGeometry(0.5, 0); a.scale(0.75, 1.55, 0.75); return a.toNonIndexed(); });
    cb.add(crystal, P.crystal || 0x9ff0ff, { flat: true, tone: 0 });
    cb.add(K().G('tpcore', () => { const a = new THREE.OctahedronGeometry(0.22, 0); a.scale(1, 1.6, 1); return a.toNonIndexed(); }), 0xffffff, { glow: true });
    const cm = cb.build(T.id, { mat: { rough: 0.15, grain: 0, env: 1.2 } });
    if (cm.userData.solid) { cm.userData.solid.material = K().material('crystal', { tier: T.id, rough: 0.12, grain: 0, env: 1.4, emis: 0x1a6a8a }); cm.userData.solid.material.transparent = true; cm.userData.solid.material.opacity = 0.82; }
    cg.add(cm);
    const rb = B(23); rb.ao = 0;
    for (let i = 0; i < 3; i++) rb.add(K().torus(0.85 + i * 0.12, 0.012, 4, 40), glow, { rx: Math.PI / 2 + (i - 1) * 0.5, ry: i * 1.1, glow: true });
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; rb.add(K().bbox(0.09, 0.12, 0.01, 0), glow, { x: Math.cos(a) * 0.86, z: Math.sin(a) * 0.86, ry: -a, glow: true }); }
    const ring = rb.build(T.id); cg.add(ring);
    g.add(cg);
    ctx.anim.push({ kind: 'tp', o: cg, ring, crystal: cm });
    I.stoneGem = cg;
    ctx.halos.push({ p: new THREE.Vector3(f.x, ctx.I.pads.find(p => p.id === 'stone').h + 1.55, -f.y), s: 3.2, c: glow });
    return { hit: [2.2, 3, 2.2] };
  }

  /* ================= 兌換市集 ================= */
  function market(ctx, g) {
    const { P, T } = ctx, b = B(31), wood = P.wood, dark = P.woodDark;
    const A = P.roof, Bc = P.awning2 || 0xfff4e4;
    b.add(K().bbox(4.4, 0.16, 2.8, 0.03), mixC(P.stone, 0x000000, 0.05), { y: -0.06 });
    // 主攤:木櫃台、四根柱、條紋遮陽棚(有花邊)
    b.at(0, 0, -0.2);
    b.add(K().bbox(3.4, 0.95, 0.9, 0.03), wood, { y: 0.48, z: 0.25, grad: 0.15 });
    for (let i = 0; i < 6; i++) b.add(K().bbox(0.04, 0.85, 0.02, 0), dark, { x: -1.5 + i * 0.6, y: 0.48, z: 0.71 });
    b.add(K().bbox(3.6, 0.07, 1.0, 0.02), mixC(wood, 0xffffff, 0.1), { y: 0.98, z: 0.25 });
    for (const sx of [-1.65, 1.65]) for (const sz of [-0.55, 0.75]) b.add(K().bbox(0.12, sz > 0 ? 2.4 : 2.75, 0.12, 0.02), dark, { x: sx, y: (sz > 0 ? 2.4 : 2.75) / 2, z: sz });
    b.add(K().bbox(3.3, 0.6, 0.06, 0.01), mixC(wood, 0x000000, 0.15), { y: 1.9, z: -0.55 });  // 背板
    for (let i = 0; i < 3; i++) b.add(K().bbox(3.2, 0.05, 0.32, 0.01), wood, { y: 1.35 + i * 0.36, z: -0.4 });   // 層架
    const stripes = 9, aw = 3.9 / stripes;
    for (let i = 0; i < stripes; i++) {
      b.add(K().bbox(aw, 0.05, 1.75, 0.0), i % 2 ? A : Bc, { x: -1.95 + aw * (i + 0.5), y: 2.6, z: 0.15, rx: 0.2, tone: 0.03 });
      b.add(K().G('scal', () => { const s = new THREE.CylinderGeometry(aw / 2, aw / 2, 0.04, 10, 1, false, 0, Math.PI); s.deleteAttribute('uv'); return s; }), i % 2 ? A : Bc, { x: -1.95 + aw * (i + 0.5), y: 2.4, z: 1.02, rx: Math.PI / 2, rz: 0, tone: 0.03 });
    }
    b.add(K().bbox(4.0, 0.08, 0.08, 0.02), dark, { y: 2.43, z: 1.0 });
    // 招牌:金幣圖案
    b.add(K().bbox(1.3, 0.55, 0.08, 0.03), dark, { y: 3.05, z: -0.3 }); b.add(K().bcyl(0.2, 0.2, 0.05, 18, 0.015), 0xf2c040, { y: 3.05, z: -0.24, rx: Math.PI / 2 });
    b.add(star(0.12, 0.02), 0xfff0a0, { y: 3.05, z: -0.2 });
    for (const sx of [-0.45, 0.45]) b.add(K().cyl(0.012, 0.012, 0.3, 4), 0x3a3430, { x: sx, y: 2.8, z: -0.3 });
    // 商品:果實籃、瓶子、布料
    const goods = [0xff7a5a, 0xffc04a, 0x8ad06a, 0x7ab8ff, 0xd88aff];
    for (let i = 0; i < 4; i++) { const x = -1.2 + i * 0.8; b.add(K().lathe('basket', [[0, 0], [0.22, 0], [0.28, 0.14], [0.27, 0.16], [0, 0.16]], 10), 0xc89a5a, { x, y: 1.02, z: 0.35 });
      for (let k = 0; k < 6; k++) b.add(K().sph(0.075, 8, 6), goods[(i + k) % 5], { x: x + Math.cos(k) * 0.12, y: 1.2 + (k > 3 ? 0.07 : 0), z: 0.35 + Math.sin(k) * 0.1, tone: 0.08 }); }
    for (let i = 0; i < 7; i++) b.add(K().lathe('potion', [[0, 0], [0.07, 0], [0.09, 0.08], [0.06, 0.16], [0.03, 0.2], [0.035, 0.24], [0, 0.24]], 8), goods[i % 5], { x: -1.3 + i * 0.42, y: 1.38, z: -0.38, tone: 0.05 });
    for (let i = 0; i < 6; i++) b.add(K().bbox(0.36, 0.1, 0.26, 0.02), [0x5a7ad0, 0xd05a6a, 0xe8c050, 0x6ab07a][i % 4], { x: -1.2 + i * 0.48, y: 1.77, z: -0.38 });
    // 吊燈
    for (const sx of [-1.2, 1.2]) { b.add(K().cyl(0.008, 0.008, 0.3, 3), 0x3a3430, { x: sx, y: 2.3, z: 0.85 }); b.at(sx, 2.05, 0.85); K().lamp(b, { light: P.window, size: 1.3 }); b.end(); }
    b.end();
    // 旁邊:木箱、木桶、小推車
    crate(b, 2.15, 0, 0.7, 0.5); crate(b, 2.25, 0.5, 0.75, 0.38, 0xa07a50, 0.4); crate(b, -2.2, 0, 0.9, 0.45, 0xb89060, -0.3);
    barrelPart(b, -2.25, -0.1); barrelPart(b, 2.2, -0.35, 0x8a5a36, 1);
    for (let k = 0; k < 5; k++) b.add(K().sph(0.08, 8, 6), goods[k], { x: 2.15 + (k - 2) * 0.09, y: 0.55, z: 0.7 + (k % 2) * 0.08 });
    return { b, hit: [4.6, 3.4, 3.2] };
  }

  /* ================= 排行榜石碑 ================= */
  function rank(ctx, g) {
    const { P, T } = ctx, b = B(41), st = P.stone, dk = mixC(st, 0x000000, 0.18), gold = 0xf2c04a, silver = 0xd8dde6, bronze = 0xd0905a;
    // 三層階梯基座
    for (let i = 0; i < 3; i++) b.add(K().bbox(3.0 - i * 0.5, 0.22, 2.2 - i * 0.4, 0.04), i % 2 ? st : dk, { y: 0.11 + i * 0.22, tone: 0.04 });
    // 石碑本體:有邊框、頂端是弧形 + 星星
    const sh = () => { const s = new THREE.Shape(); s.moveTo(-0.72, 0); s.lineTo(0.72, 0); s.lineTo(0.72, 2.3); s.absarc(0, 2.3, 0.72, 0, Math.PI, false); s.lineTo(-0.72, 0); return s; };
    b.add(extrude('stele', sh, 0.42, 0.05), mixC(st, 0xffffff, 0.08), { y: 0.66, grad: 0.12 });
    b.add(extrude('stele2', () => { const s = new THREE.Shape(); s.moveTo(-0.56, 0); s.lineTo(0.56, 0); s.lineTo(0.56, 2.15); s.absarc(0, 2.15, 0.56, 0, Math.PI, false); s.lineTo(-0.56, 0); return s; }, 0.06, 0.015), dk, { y: 0.82, z: 0.21 });
    b.add(star(0.32, 0.08), gold, { y: 3.45, z: 0.25 }).add(K().torus(0.4, 0.035, 6, 20), gold, { y: 3.45, z: 0.22 });
    // 月桂葉環(兩邊一串小葉子)
    for (let i = 0; i < 9; i++) for (const sx of [-1, 1]) { const a = -0.3 + i * 0.28; b.add(K().sph(0.06, 6, 4), 0x9ab050, { x: sx * Math.cos(a) * 0.52, y: 3.45 + Math.sin(a) * 0.52 - 0.15, z: 0.24, sy: 0.5, rz: sx * a, tone: 0.08 }); }
    // 前三名的獎牌
    [[gold, 2.55, 0.26], [silver, 1.95, 0.22], [bronze, 1.4, 0.2]].forEach(([c, y, r], i) => {
      b.add(K().bcyl(r, r, 0.05, 20, 0.015), c, { y, z: 0.25, rx: Math.PI / 2 });
      b.add(K().bcyl(r * 0.72, r * 0.72, 0.02, 20, 0.005), mixC(c, 0x000000, 0.18), { y, z: 0.28, rx: Math.PI / 2 });
      b.add(star(r * 0.45, 0.02), mixC(c, 0xffffff, 0.3), { y, z: 0.3 });
      b.add(K().bbox(0.5, 0.06, 0.02, 0), mixC(st, 0xffffff, 0.2), { x: 0, y: y - r - 0.1, z: 0.25 });
    });
    // 前面的頒獎台 2 1 3
    [[0, 0.5, gold], [-0.75, 0.34, silver], [0.75, 0.24, bronze]].forEach(([x, h, c]) => {
      b.add(K().bbox(0.7, h, 0.6, 0.04), mixC(st, 0xffffff, 0.15), { x, y: 0.66 + h / 2, z: 1.25 - 0.6, grad: 0.1 });
      b.add(K().bbox(0.5, 0.04, 0.02, 0.0), c, { x, y: 0.66 + h - 0.12, z: 1.25 - 0.29 });
    });
    // 兩邊火盆
    for (const sx of [-1.25, 1.25]) {
      b.add(K().bcyl(0.12, 0.16, 0.8, 8, 0.02), dk, { x: sx, y: 0.66 + 0.4, z: 0.55 });
      b.add(K().lathe('brazier', [[0, 0], [0.1, 0], [0.26, 0.12], [0.3, 0.22], [0.26, 0.24], [0, 0.18]], 10), 0x4a4440, { x: sx, y: 1.46, z: 0.55 });
      b.add(K().cone(0.17, 0.42, 6), 0xffa040, { x: sx, y: 1.86, z: 0.55, glow: true }).add(K().cone(0.09, 0.28, 6), 0xffe080, { x: sx, y: 1.84, z: 0.55, glow: true });
      b.halo(sx, 1.85, 0.55, 2.2, 0xffa040);
    }
    return { b, hit: [3.0, 4.2, 2.4] };
  }

  /* ================= 碼頭:棧橋、繫船柱、燈塔、告示牌、小船 ================= */
  function dock(ctx, g) {
    const { I, P, T } = ctx, b = B(51), wood = P.wood, dark = P.woodDark;
    // 告示牌(在岸上,棧橋入口的左邊:從家門口看海灣不要被它擋住)
    b.at(-1.9, 0.62, -0.3, 0.35);
    for (const sx of [-0.85, 0.85]) b.add(K().bbox(0.14, 2.4, 0.14, 0.02), dark, { x: sx, y: 1.0 });
    b.add(K().bbox(1.6, 1.1, 0.08, 0.02), 0x8a6040, { y: 1.45 }).add(K().bbox(1.45, 0.95, 0.04, 0.01), 0xd8b888, { y: 1.45, z: 0.04 });
    [[0xffffff, -0.42, 1.62, 0.1], [0xfff0a0, 0.25, 1.68, -0.08], [0xd8f0ff, 0.42, 1.25, 0.12], [0xffd8e0, -0.3, 1.18, -0.05]].forEach(([c, x, y, r]) => { b.add(K().bbox(0.48, 0.38, 0.015, 0), c, { x, y, z: 0.07, rz: r }); b.add(K().sph(0.03, 6, 4), 0xd84a3a, { x, y: y + 0.15, z: 0.09 }); });
    b.at(0, 2.2, 0); K().gableRoof(b, 2.0, 0.7, 0.35, { color: P.roof, dark: mixC(P.roof, 0x2a1a10, 0.35), over: 0.1, rows: 2, th: 0.07, gable: false }); b.end();
    b.end();
    // 棧橋:一片片木板(有縫)+ 木樁插到水裡
    const L = 8, start = 0.5;
    for (let i = 0; i < Math.round(L / 0.3); i++) b.add(K().bbox(1.9, 0.08, 0.26, 0.015), [wood, mixC(wood, 0x000000, 0.1), mixC(wood, 0xffffff, 0.08)][i % 3], { y: 0.58 + (hash(i, 3) - 0.5) * 0.02, z: start + i * 0.3, ry: (hash(i, 1) - 0.5) * 0.03, tone: 0.06 });
    for (const sx of [-0.85, 0.85]) b.add(K().bbox(0.1, 0.1, L, 0.015), dark, { x: sx, y: 0.48, z: start + L / 2 });
    for (let i = 0; i < 5; i++) for (const sx of [-0.95, 0.95]) {
      const z = start + 0.3 + i * (L - 0.6) / 4;
      b.add(K().cyl(0.11, 0.12, 2.6, 8), mixC(dark, 0x000000, 0.1), { x: sx, y: -0.6, z });
      if (i % 2 === 0) { b.add(K().bcyl(0.14, 0.15, 0.55, 8, 0.03), dark, { x: sx, y: 0.85, z }); b.add(K().torus(0.15, 0.03, 4, 12), 0xc8b080, { x: sx, y: 0.92, z, rx: Math.PI / 2 }); }
    }
    // 燈塔(棧橋盡頭右邊的石台上)
    b.at(1.7, 0, start + L - 0.7);
    b.add(K().rock(77, 1), P.stone, { y: -0.2, sx: 1.2, sy: 0.9, sz: 1.2, flat: true });
    b.add(K().bcyl(0.62, 0.72, 0.5, 14, 0.04), P.stone, { y: 0.62 });
    const stripe = [0xf4f0e8, 0xd84a3a];
    for (let i = 0; i < 4; i++) b.add(K().cyl(0.5 - (i + 1) * 0.05, 0.5 - i * 0.05, 0.7, 14), stripe[i % 2], { y: 1.22 + i * 0.7 });
    b.add(K().bcyl(0.48, 0.48, 0.1, 14, 0.02), 0x3a3430, { y: 4.05 });
    b.add(K().cyl(0.3, 0.3, 0.55, 10, true), 0xfff0b0, { y: 4.38, glow: true });
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; b.add(K().bbox(0.04, 0.55, 0.04, 0), 0x3a3430, { x: Math.cos(a) * 0.32, y: 4.38, z: Math.sin(a) * 0.32 }); }
    b.add(K().cone(0.42, 0.45, 10), mixC(P.roof, 0x000000, 0.15), { y: 4.88 }).add(K().sph(0.06, 6, 4), 0xe8c050, { y: 5.15 });
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; b.add(K().bbox(0.03, 0.25, 0.03, 0), 0x3a3430, { x: Math.cos(a) * 0.5, y: 4.2, z: Math.sin(a) * 0.5 }); }
    b.add(K().torus(0.5, 0.02, 4, 24), 0x3a3430, { y: 4.32, rx: Math.PI / 2 });
    b.halo(0, 4.38, 0, 4.5, 0xfff0b0);
    b.end();
    // 小船
    const boat = new THREE.Group(), bb = B(52);
    bb.add(K().G('hull', () => { const s = new THREE.Shape(); s.moveTo(0, 1.3); s.quadraticCurveTo(0.6, 0.6, 0.55, -0.9); s.lineTo(-0.55, -0.9); s.quadraticCurveTo(-0.6, 0.6, 0, 1.3);
      const g2 = new THREE.ExtrudeGeometry(s, { depth: 0.45, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 2, curveSegments: 8 }); g2.rotateX(-Math.PI / 2); g2.translate(0, -0.15, 0); g2.deleteAttribute('uv'); return g2; }), 0xc8603a, { grad: 0.35 });
    bb.add(K().bbox(1.0, 0.05, 1.9, 0.02), 0xc89a6a, { y: 0.31, z: 0.15 });
    for (const z of [-0.35, 0.45]) bb.add(K().bbox(1.0, 0.06, 0.22, 0.02), 0x8a6040, { y: 0.42, z });
    bb.add(K().cyl(0.04, 0.05, 2.0, 6), dark, { y: 1.35, z: 0.1 });
    bb.add(K().G('sail', () => { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(0, 1.6); s.quadraticCurveTo(0.6, 0.8, 0.95, 0); s.lineTo(0, 0); const g2 = new THREE.ShapeGeometry(s); g2.deleteAttribute('uv'); return g2; }), 0xfff8ee, { x: 0.03, y: 0.5, z: 0.1, ry: -Math.PI / 2, tone: 0 });
    bb.add(K().cyl(0.02, 0.02, 1.4, 5), 0xc8a070, { x: 0.6, y: 0.4, z: 0.2, rz: 1.2 });
    const bm = bb.build(T.id, { mat: { side: THREE.DoubleSide } });
    boat.add(bm); boat.position.set(-1.9, 0, 3.6); boat.rotation.y = 0.25; g.add(boat);
    ctx.anim.push({ kind: 'boat', o: boat });
    I.boat = boat;
    return { b, hit: [2.6, 3.2, 9], y0: 0 };
  }

  /* ================= 卡牌收藏館 ================= */
  function cards(ctx, g, f) {
    const { I, P, T } = ctx, b = B(61), wall = 0xe8dcc8, dark = P.woodDark, accent = P.cardAccent || 0x6a5acd;
    K().stoneBase(b, 4.0, 3.4, 0.3, { color: P.stone, seed: 9, n: 14 });
    // 一樓:石牆 + 大櫥窗;二樓:往外凸的木框架
    b.add(K().bbox(3.6, 1.7, 3.0, 0.04), mixC(P.stone, 0xffffff, 0.2), { y: 0.95, grad: 0.15 });
    b.add(K().bbox(3.9, 1.45, 3.3, 0.04), wall, { y: 2.5, grad: 0.1 });
    b.add(K().bbox(4.0, 0.14, 3.4, 0.02), dark, { y: 1.8 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.add(K().bbox(0.16, 1.45, 0.16, 0.02), dark, { x: sx * 1.92, y: 2.5, z: sz * 1.62 });
    for (const sx of [-1, -0.33, 0.33, 1]) b.add(K().bbox(0.08, 1.3, 0.08, 0.01), dark, { x: sx * 1.4, y: 2.5, z: 1.66 });
    b.add(K().bbox(3.9, 0.1, 0.08, 0.01), dark, { y: 3.18, z: 1.66 });
    for (const sx of [-1, 1]) { b.add(K().bbox(0.12, 1.1, 0.06, 0.01), dark, { x: sx * 0.7, y: 2.5, z: 1.66, rz: sx * 0.6 }); }
    // 二樓窗
    for (const sx of [-1.0, 1.0]) { b.at(sx, 2.55, 1.7); K().windowPart(b, 0.62, 0.6, { frame: dark, glass: P.window }); b.end(); }
    // 一樓:凸出的櫥窗(擺卡牌)+ 門
    b.at(-0.85, 0, 1.5);
    b.add(K().bbox(1.5, 0.45, 0.6, 0.03), dark, { y: 0.42 });
    b.add(K().bbox(1.5, 0.95, 0.04, 0), 0xcfe8ff, { y: 1.12, z: 0.3, glow: true });
    for (const sx of [-0.75, 0, 0.75]) b.add(K().bbox(0.07, 1.0, 0.08, 0.01), dark, { x: sx, y: 1.12, z: 0.31 });
    b.add(K().bbox(1.6, 0.1, 0.7, 0.02), dark, { y: 1.65 });
    [[0xffd166, -0.45], [0xff7aa0, -0.15], [0x7ad0ff, 0.2], [0xb8f07a, 0.48]].forEach(([c, x], i) => { b.add(K().bbox(0.22, 0.32, 0.015, 0.005), 0xffffff, { x, y: 0.95, z: 0.33, ry: (i - 1.5) * 0.15, glow: true }); b.add(K().bbox(0.17, 0.24, 0.01, 0), c, { x, y: 0.97, z: 0.345, ry: (i - 1.5) * 0.15, glow: true }); });
    b.halo(0, 1.1, 0.5, 2.0, 0xcfe8ff);
    b.end();
    b.at(0.95, 0.12, 1.52); K().doorPart(b, 0.9, 1.5, { wood: accent, frame: dark }); b.end();
    b.at(0.95, 0, 1.62); K().steps(b, 1.1, 1, 0.12, 0.3, P.stone); b.end();
    // 屋頂(雙坡、很陡、前面一個老虎窗)
    b.at(0, 3.25, 0); K().gableRoof(b, 4.0, 3.4, 2.1, { color: accent, dark: mixC(accent, 0x000000, 0.35), over: 0.35, rows: 6, wall, ridge: mixC(accent, 0x000000, 0.4) }); b.end();
    b.at(0, 4.0, 1.1); b.add(K().bbox(0.9, 0.8, 0.7, 0.03), wall, { y: 0 }); b.at(0, 0, 0.38); K().windowPart(b, 0.45, 0.45, { frame: dark, glass: P.window, cross: false }); b.end();
    b.at(0, 0.4, 0, Math.PI / 2); K().gableRoof(b, 0.9, 1.05, 0.5, { color: accent, dark: mixC(accent, 0x000000, 0.35), over: 0.12, rows: 2, th: 0.07, wall }); b.end(); b.end();
    // 招牌掛架
    b.add(K().cyl(0.04, 0.04, 1.0, 6), dark, { x: 1.9, y: 3.0, z: 2.1, rx: Math.PI / 2 });
    b.at(1.9, 3.22, 2.3); K().lamp(b, { light: P.window, size: 1.2 }); b.end();
    // 旋轉的巨型卡牌(另外一個物件)
    const cg = new THREE.Group(), cb = B(62); cb.ao = 0;
    cb.add(K().bbox(1.05, 1.5, 0.07, 0.03), 0xf2e6c8, {}).add(K().bbox(0.92, 1.36, 0.08, 0.02), accent, {});
    cb.add(K().bbox(0.78, 0.78, 0.09, 0.01), 0x2a2050, { y: 0.18 });
    cb.add(star(0.28, 0.1), 0xffd166, { y: 0.18, glow: true });
    for (const sx of [-1, 1]) cb.add(K().bbox(0.78, 0.18, 0.09, 0.01), 0xf2e6c8, { y: -0.48, z: sx * 0 });
    for (let i = 0; i < 4; i++) cb.add(K().sph(0.04, 6, 4), 0xffd166, { x: (i % 2 ? 0.38 : -0.38), y: (i < 2 ? 0.62 : -0.62), z: 0.05, glow: true });
    const cm = cb.build(T.id, { mat: { rough: 0.45, env: 0.9 } }); cg.add(cm);
    cg.position.set(0, 5.95, 0); g.add(cg);
    ctx.anim.push({ kind: 'spin', o: cg, sp: 1.2, bob: 0.12 });
    ctx.halos.push({ p: new THREE.Vector3(f.x, I.pads.find(p => p.id === 'cards').h + 5.95, -f.y), s: 3.2, c: 0xffd166 });
    I.cardSpin = cg;
    return { b, hit: [4.2, 6.6, 3.6] };
  }

  /* ================= 典藏展示間(圓頂 + 柱廊) ================= */
  function gallery(ctx, g) {
    const { P, T } = ctx, b = B(71), marble = P.marble || 0xf2ede2, st = P.stone, dome = P.roof;
    for (let i = 0; i < 3; i++) b.add(K().bbox(4.6 - i * 0.3, 0.18, 3.6 - i * 0.3, 0.03), i % 2 ? marble : mixC(marble, 0x000000, 0.08), { y: 0.09 + i * 0.18, z: 0.1 });
    b.add(K().bcyl(1.6, 1.6, 2.2, 20, 0.03), marble, { y: 1.64, z: -0.4, grad: 0.12 });
    b.add(K().bcyl(1.7, 1.7, 0.18, 20, 0.04), mixC(marble, 0x000000, 0.1), { y: 2.8, z: -0.4 });
    b.add(K().hemi(1.62, 24, 8), dome, { y: 2.88, z: -0.4, grad: 0.2 });
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; b.add(K().G('rib', () => { const g2 = new THREE.TorusGeometry(1.63, 0.04, 4, 16, Math.PI / 2); g2.deleteAttribute('uv'); return g2; }), mixC(dome, 0xffffff, 0.25), { y: 2.88, z: -0.4, ry: a, rz: 0, rx: 0 }); }
    b.add(K().bcyl(0.25, 0.3, 0.3, 10, 0.03), marble, { y: 4.6, z: -0.4 }).add(K().sph(0.18, 10, 8), 0xf2c04a, { y: 4.85, z: -0.4 });
    // 圓鼓上的窗
    for (let i = 0; i < 8; i++) { const a = -Math.PI / 2 + (i - 3.5) * 0.38; if (Math.abs(i - 3.5) < 1) continue; b.at(Math.cos(a + Math.PI) * 0 + Math.sin(a) * 0, 0, 0); b.end(); }
    // 柱廊:四根柱子 + 山花
    const colPts = [[0, 0], [0.24, 0], [0.24, 0.1], [0.19, 0.16], [0.17, 0.3], [0.16, 2.0], [0.2, 2.08], [0.26, 2.15], [0.26, 2.22], [0, 2.22]];
    for (let i = 0; i < 4; i++) b.add(K().lathe('column', colPts, 12), marble, { x: -1.5 + i, y: 0.54, z: 1.25, grad: 0.1 });
    b.add(K().bbox(3.6, 0.28, 1.3, 0.03), marble, { y: 2.9, z: 0.95 }).add(K().bbox(3.7, 0.08, 1.35, 0.02), mixC(marble, 0x000000, 0.1), { y: 2.75, z: 0.95 });
    b.add(extrude('pedi', () => { const s = new THREE.Shape(); s.moveTo(-1.9, 0); s.lineTo(1.9, 0); s.lineTo(0, 0.85); s.lineTo(-1.9, 0); return s; }, 1.3, 0.03), marble, { y: 3.04, z: 0.95 });
    b.add(extrude('pedi2', () => { const s = new THREE.Shape(); s.moveTo(-1.5, 0.1); s.lineTo(1.5, 0.1); s.lineTo(0, 0.72); s.lineTo(-1.5, 0.1); return s; }, 0.04, 0.0), dome, { y: 3.04, z: 1.62 });
    b.add(K().bcyl(0.2, 0.2, 0.04, 16, 0.01), 0xf2c04a, { y: 3.4, z: 1.66, rx: Math.PI / 2 }).add(star(0.12, 0.02), 0xfff0a0, { y: 3.4, z: 1.69 });
    // 門(裡面發光)、兩邊的展示台與獎盃
    b.add(arch(1.0, 1.9, 0.12, 0.2), mixC(marble, 0x000000, 0.08), { y: 0.54, z: 1.15 }).add(K().plane(1.0, 1.4), 0xffd890, { y: 1.24, z: 1.2, glow: true });
    b.add(K().G('archtop', () => { const g2 = new THREE.CircleGeometry(0.5, 12, 0, Math.PI); g2.deleteAttribute('uv'); return g2; }), 0xffd890, { y: 1.94, z: 1.2, glow: true });
    b.halo(0, 1.4, 1.4, 2.4, 0xffd890);
    for (const sx of [-1, 1]) {
      b.add(K().bbox(0.55, 0.7, 0.55, 0.04), marble, { x: sx * 2.0, y: 0.89, z: 1.3 });
      b.add(K().lathe('trophy', [[0, 0], [0.16, 0], [0.16, 0.05], [0.05, 0.1], [0.04, 0.25], [0.18, 0.32], [0.2, 0.55], [0, 0.48]], 12), 0xf2c04a, { x: sx * 2.0, y: 1.24, z: 1.3 });
      b.add(K().torus(0.09, 0.02, 4, 10, Math.PI), 0xf2c04a, { x: sx * 2.0 + sx * 0.2, y: 1.66, z: 1.3, rz: -sx * Math.PI / 2 });
      b.halo(sx * 2.0, 1.6, 1.3, 1.2, 0xffe090);
    }
    return { b, hit: [4.6, 5.0, 3.8], flag: [0, 5.1, -0.4] };
  }

  /* ================= 拼圖工坊 ================= */
  function puzzle(ctx, g) {
    const { P, T } = ctx, b = B(81), log = P.logWood || 0x9a6a42, dark = P.woodDark, cols = [0xff7a6a, 0x7ab8ff, 0x8ad06a, 0xffc04a, 0xc08aff];
    K().stoneBase(b, 3.6, 2.8, 0.28, { color: P.stone, seed: 5, n: 12 });
    // 原木牆:一根根橫放的圓木
    for (let i = 0; i < 7; i++) {
      const y = 0.16 + i * 0.27;
      b.add(K().cyl(0.14, 0.14, 3.3, 8), i % 2 ? log : mixC(log, 0x000000, 0.08), { y, z: 1.15, rz: Math.PI / 2, tone: 0.06 });
      b.add(K().cyl(0.14, 0.14, 3.3, 8), i % 2 ? log : mixC(log, 0x000000, 0.08), { y, z: -1.15, rz: Math.PI / 2, tone: 0.06 });
      b.add(K().cyl(0.14, 0.14, 2.5, 8), i % 2 ? mixC(log, 0x000000, 0.08) : log, { x: -1.5, y: y + 0.13, rx: Math.PI / 2, tone: 0.06 });
      b.add(K().cyl(0.14, 0.14, 2.5, 8), i % 2 ? mixC(log, 0x000000, 0.08) : log, { x: 1.5, y: y + 0.13, rx: Math.PI / 2, tone: 0.06 });
    }
    b.add(K().bbox(2.9, 1.9, 2.2, 0.02), mixC(log, 0x000000, 0.35), { y: 0.95 });
    for (const sx of [-1.5, 1.5]) for (const sz of [-1.15, 1.15]) b.add(K().cyl(0.15, 0.15, 0.04, 8), 0xd8b080, { x: sx + Math.sign(sx) * 0.12, y: 1.0, z: sz, rz: Math.PI / 2 });
    // 門、窗
    b.at(-0.55, 0.05, 1.3); K().doorPart(b, 0.85, 1.45, { wood: 0xb08050, frame: dark }); b.end();
    b.at(0.75, 1.1, 1.32); K().windowPart(b, 0.6, 0.55, { frame: dark, glass: P.window, shutters: 0x6a9a5a }); b.end();
    // 屋頂(緩坡、木瓦)
    b.at(0, 1.95, 0); K().gableRoof(b, 3.4, 2.6, 1.1, { color: P.puzzleRoof || 0x8a5a3a, dark: 0x5a3a22, over: 0.45, rows: 4, wall: log }); b.end();
    // 工作台與工具
    b.at(1.9, 0, 1.4, -0.4);
    b.add(K().bbox(1.2, 0.08, 0.6, 0.02), 0xc89a6a, { y: 0.8 }); for (const sx of [-0.5, 0.5]) for (const sz of [-0.24, 0.24]) b.add(K().bbox(0.07, 0.8, 0.07, 0.01), dark, { x: sx, y: 0.4, z: sz });
    b.add(K().bbox(0.32, 0.05, 0.08, 0.01), 0x8a8a90, { x: -0.2, y: 0.87, z: 0.05, ry: 0.4 }).add(K().bbox(0.1, 0.05, 0.26, 0.01), 0x6a4a2a, { x: 0.25, y: 0.87, z: -0.05 });
    b.add(jigsaw(0.3, 0.05), cols[0], { x: 0.15, y: 0.86, z: 0.12, rx: -Math.PI / 2 }).add(jigsaw(0.3, 0.05), cols[1], { x: -0.3, y: 0.86, z: -0.12, rx: -Math.PI / 2, rz: 0.4 });
    b.end();
    // 巨型拼圖塊雕塑
    b.add(jigsaw(0.8, 0.18), cols[2], { x: -2.15, y: 0.75, z: 0.8, ry: 0.5, rz: 0.15 });
    b.add(jigsaw(0.8, 0.18), cols[3], { x: -2.2, y: 0.55, z: 0.1, ry: 0.9, rx: Math.PI / 2 - 0.15 });
    b.add(jigsaw(0.6, 0.15), cols[4], { x: -1.9, y: 0.32, z: 1.5, ry: -0.3, rx: Math.PI / 2 });
    // 屋頂上的大齒輪(會轉)
    const gg = new THREE.Group(), gb = B(82);
    gb.add(gear(0.75, 10, 0.16), 0xc8a050, { tone: 0 }).add(K().bcyl(0.14, 0.14, 0.24, 10, 0.02), 0x5a4a3a, { rx: Math.PI / 2 });
    const gm = gb.build(T.id, { mat: { rough: 0.45, env: 0.9 } }); gg.add(gm); gg.position.set(0.9, 3.35, 0.2); g.add(gg);
    const gg2 = new THREE.Group(), gb2 = B(83); gb2.add(gear(0.45, 8, 0.14), 0x9a9aa8, { tone: 0 }); gg2.add(gb2.build(T.id, { mat: { rough: 0.4, env: 0.9 } })); gg2.position.set(-0.22, 3.05, 0.2); g.add(gg2);
    b.add(K().bbox(0.12, 1.3, 0.12, 0.02), dark, { x: 0.9, y: 2.75, z: 0.1 });
    ctx.anim.push({ kind: 'gear', o: gg, sp: 0.6 }, { kind: 'gear', o: gg2, sp: -1.0 });
    return { b, hit: [4.0, 3.8, 3.4] };
  }

  /* ================= 交作品佈告欄 ================= */
  function homework(ctx, g) {
    const { P, T } = ctx, b = B(91), dark = P.woodDark, wood = P.wood;
    b.add(K().bbox(3.2, 0.2, 1.3, 0.04), P.stone, { y: 0.0 });
    for (const sx of [-1.35, 1.35]) { b.add(K().bcyl(0.12, 0.14, 2.9, 8, 0.02), dark, { x: sx, y: 1.5 }); b.add(K().bcyl(0.2, 0.24, 0.3, 8, 0.03), P.stone, { x: sx, y: 0.22 }); }
    b.add(K().bbox(2.6, 1.6, 0.14, 0.03), 0x8a5a36, { y: 1.75 }).add(K().bbox(2.4, 1.42, 0.04, 0.01), 0xc89a6a, { y: 1.75, z: 0.07 });
    const papers = [[0xffffff, -0.85, 2.05, 0.08, 0.5, 0.62], [0xfff0a0, -0.25, 2.1, -0.05, 0.48, 0.55], [0xd8f0ff, 0.35, 2.0, 0.06, 0.5, 0.6], [0xffd8e0, 0.88, 2.12, -0.1, 0.42, 0.5],
      [0xe8ffd8, -0.65, 1.38, -0.06, 0.55, 0.5], [0xffffff, 0.05, 1.4, 0.1, 0.45, 0.58], [0xffe8c8, 0.7, 1.42, -0.04, 0.5, 0.5]];
    papers.forEach(([c, x, y, r, w, h], i) => {
      b.add(K().bbox(w, h, 0.012, 0), c, { x, y, z: 0.1, rz: r, tone: 0.03 });
      for (let k = 0; k < 3; k++) b.add(K().bbox(w * 0.7, 0.025, 0.004, 0), 0x8a8a9a, { x: x + Math.sin(r) * (0.1 - k * 0.1), y: y + 0.1 - k * 0.1, z: 0.107, rz: r });
      b.add(K().sph(0.03, 6, 4), [0xd84a3a, 0x4a8ad8, 0x3ab06a, 0xe8b030][i % 4], { x: x - Math.sin(r) * h * 0.4, y: y + h / 2 - 0.05, z: 0.12 });
    });
    // 捲軸
    b.add(K().cyl(0.04, 0.04, 0.55, 8), 0xe8dcb8, { x: -1.0, y: 1.1, z: 0.13, rz: Math.PI / 2 }).add(K().bbox(0.5, 0.35, 0.01, 0), 0xf4ecd4, { x: -1.0, y: 0.92, z: 0.12 });
    b.at(0, 2.75, 0); K().gableRoof(b, 3.2, 0.9, 0.5, { color: P.roof, dark: mixC(P.roof, 0x2a1a10, 0.35), over: 0.2, rows: 2, th: 0.08, gable: false }); b.end();
    for (const sx of [-0.9, 0.9]) { b.at(sx, 2.62, 0.38); K().lamp(b, { light: P.window, size: 1.3 }); b.end(); }
    // 投稿箱
    b.add(K().bbox(0.6, 0.75, 0.45, 0.04), 0x3a6ab0, { x: 1.95, y: 0.48, z: 0.25 }).add(K().bbox(0.66, 0.08, 0.5, 0.02), 0x2a4a80, { x: 1.95, y: 0.88, z: 0.25 });
    b.add(K().bbox(0.36, 0.04, 0.02, 0), 0x1a2a40, { x: 1.95, y: 0.72, z: 0.48 });
    return { b, hit: [3.6, 3.2, 1.6] };
  }

  /* ================= 邏輯挑戰石陣 ================= */
  function logic(ctx, g) {
    const { P, T } = ctx, b = B(101), st = mixC(P.stone, 0x6a6a70, 0.25), glow = P.rune || 0x7fe8ff;
    b.add(K().bcyl(2.6, 2.75, 0.12, 24, 0.03), mixC(st, 0xffffff, 0.15), { y: -0.02 });
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; b.add(K().bbox(0.2, 0.02, 0.04, 0), glow, { x: Math.cos(a) * 2.2, y: 0.05, z: Math.sin(a) * 2.2, ry: -a, glow: true }); }
    const n = 7;
    for (let i = 0; i < n; i++) {
      const a = Math.PI / 2 + (i + 0.5) / n * TAU, x = Math.cos(a) * 2.05, z = Math.sin(a) * 2.05, h = 1.3 + hash(i, 4) * 0.7;
      if (Math.abs(Math.cos(a)) < 0.3 && Math.sin(a) > 0) continue;   // 正前方留一個缺口當入口
      b.at(x, 0, z, -a + Math.PI / 2);
      b.add(K().rock(200 + i, 1), st, { y: h / 2, sx: 0.36, sy: h / 2, sz: 0.24, flat: true, grad: 0.3 });
      for (let k = 0; k < 3; k++) b.add(K().bbox(k === 1 ? 0.18 : 0.05, k === 1 ? 0.05 : 0.18, 0.02, 0), glow, { y: h * 0.45 + k * 0.18, z: 0.25, glow: true });
      b.halo(0, h * 0.62, 0.3, 0.9, glow);
      b.end();
    }
    // 一組三石門(兩根柱 + 橫石)在後面
    b.at(0, 0, -2.0);
    for (const sx of [-0.55, 0.55]) b.add(K().rock(220 + (sx > 0 ? 1 : 0), 1), st, { x: sx, y: 1.0, sx: 0.3, sy: 1.0, sz: 0.28, flat: true, grad: 0.3 });
    b.add(K().rock(230, 1), st, { y: 2.1, sx: 1.0, sy: 0.22, sz: 0.3, flat: true });
    b.add(K().bbox(0.5, 0.05, 0.02, 0), glow, { y: 2.1, z: 0.3, glow: true });
    b.end();
    // 中間的機關石台
    b.add(K().bcyl(0.75, 0.9, 0.6, 8, 0.04), st, { y: 0.35, flat: true }).add(K().bcyl(0.85, 0.85, 0.08, 8, 0.02), mixC(st, 0xffffff, 0.15), { y: 0.68, flat: true });
    const dg = new THREE.Group(), db = B(102); db.ao = 0;
    for (let k = 0; k < 3; k++) {
      db.add(K().torus(0.22 + k * 0.18, 0.04, 4, 24), k % 2 ? glow : mixC(st, 0xffffff, 0.3), { rx: Math.PI / 2, y: k * 0.02, glow: k % 2 === 1 });
      for (let j = 0; j < 4 + k * 2; j++) { const a = j / (4 + k * 2) * TAU; db.add(K().bbox(0.06, 0.04, 0.06, 0), glow, { x: Math.cos(a) * (0.22 + k * 0.18), y: 0.03, z: Math.sin(a) * (0.22 + k * 0.18), glow: true }); }
    }
    db.add(K().G('lgem', () => { const a = new THREE.OctahedronGeometry(0.16, 0); return a.toNonIndexed(); }), 0xffd166, { y: 0.35, glow: true });
    dg.add(db.build(T.id)); dg.position.y = 0.76; g.add(dg);
    ctx.anim.push({ kind: 'spin', o: dg, sp: 0.35, bob: 0 });
    b.halo(0, 0.9, 0, 2.2, glow);
    return { b, hit: [4.6, 2.6, 4.6] };
  }

  /* ================= 學習塔(觀星高塔、螺旋外梯) ================= */
  function tower(ctx, g) {
    const { P, T } = ctx, b = B(111), wall = P.towerWall || 0xeee4d0, st = P.stone, dark = P.woodDark, roof = P.roof;
    b.add(K().bcyl(2.2, 2.4, 0.35, 16, 0.05), mixC(st, 0x000000, 0.1), { y: 0.06 });
    const tiers = [[1.75, 1.9, 2.2, 0.24], [1.45, 1.6, 1.9, 2.44], [1.2, 1.32, 1.6, 4.34]];
    tiers.forEach(([rt, rb, h, y0], i) => {
      b.add(K().bcyl(rt, rb, h, 16, 0.04), i ? wall : mixC(st, 0xffffff, 0.2), { y: y0 + h / 2, grad: 0.12 });
      b.add(K().bcyl(rt + 0.12, rt + 0.12, 0.16, 16, 0.03), mixC(st, 0x000000, 0.05), { y: y0 + h });
      for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; if (k % 2) b.add(K().bbox(0.2, 0.18, 0.14, 0.02), mixC(st, 0x000000, 0.05), { x: Math.cos(a) * (rt + 0.08), y: y0 + h + 0.16, z: Math.sin(a) * (rt + 0.08), ry: -a }); }
      // 窗(朝前與兩側)
      for (const a of [Math.PI / 2, Math.PI / 2 + 1.2, Math.PI / 2 - 1.2]) { b.at(Math.cos(a) * (rt + 0.02), y0 + h * 0.55, Math.sin(a) * (rt + 0.02), -a + Math.PI / 2); b.add(arch(0.36, 0.62, 0.06, 0.08), dark, { y: -0.3 }); b.add(K().plane(0.36, 0.5), P.window, { y: -0.05, z: -0.02, glow: true }); b.halo(0, 0, 0.1, 1.0, P.window); b.end(); }
    });
    // 螺旋外梯
    const steps = 30;
    for (let i = 0; i < steps; i++) {
      const a = Math.PI / 2 + 0.5 + i / steps * TAU * 1.05, r = 1.95 - i / steps * 0.45, y = 0.3 + i / steps * 4.0;
      b.add(K().bbox(0.55, 0.1, 0.28, 0.02), mixC(st, 0xffffff, 0.1), { x: Math.cos(a) * r, y, z: Math.sin(a) * r, ry: -a, tone: 0.05 });
      if (i % 3 === 0) b.add(K().cyl(0.02, 0.02, 0.55, 4), dark, { x: Math.cos(a) * (r + 0.24), y: y + 0.3, z: Math.sin(a) * (r + 0.24) });
    }
    // 頂樓:觀星台 + 圓頂 + 望遠鏡
    b.add(K().bcyl(1.35, 1.35, 0.12, 16, 0.02), dark, { y: 6.05 });
    for (let k = 0; k < 14; k++) { const a = k / 14 * TAU; b.add(K().cyl(0.025, 0.025, 0.45, 4), dark, { x: Math.cos(a) * 1.3, y: 6.3, z: Math.sin(a) * 1.3 }); }
    b.add(K().torus(1.3, 0.03, 4, 32), dark, { y: 6.52, rx: Math.PI / 2 });
    b.add(K().bcyl(0.95, 0.95, 0.5, 16, 0.02), wall, { y: 6.35 });
    b.add(K().hemi(0.98, 20, 8), P.towerDome || 0x4a5ab0, { y: 6.6, grad: 0.15 });
    b.add(K().bbox(0.28, 0.9, 0.06, 0.01), 0x2a2a3a, { y: 7.15, z: 0.55, rx: -0.6 });
    b.add(K().cyl(0.11, 0.15, 1.3, 10), 0xc8a050, { x: 0.2, y: 7.45, z: 0.75, rx: -0.9 }).add(K().cyl(0.17, 0.17, 0.12, 10), 0x5a4a3a, { x: 0.2, y: 7.0, z: 0.4, rx: -0.9 });
    b.add(K().cyl(0.02, 0.02, 0.9, 4), 0x3a3430, { y: 7.95 });
    // 書卷旗幟(兩側垂下的布)
    for (const sx of [-1, 1]) { b.add(K().bbox(0.4, 1.1, 0.02, 0), P.banner || 0x3a5ac8, { x: sx * 1.0, y: 3.4, z: 1.34, ry: -sx * 0.6 }); b.add(K().cyl(0.03, 0.03, 0.5, 6), 0xc8a050, { x: sx * 1.0, y: 3.98, z: 1.36, rz: Math.PI / 2, ry: -sx * 0.6 }); b.add(star(0.1, 0.02), 0xffd166, { x: sx * 1.0, y: 3.5, z: 1.37, ry: -sx * 0.6 }); }
    // 門
    b.at(0, 0.24, 1.9); b.add(arch(0.95, 1.65, 0.14, 0.24), st, {}); K().doorPart(b, 0.88, 1.2, { wood: 0x7a5030, frame: dark }); b.end();
    // 書堆
    for (let i = 0; i < 5; i++) b.add(K().bbox(0.42, 0.08, 0.3, 0.01), [0xc84a3a, 0x3a6ab0, 0x4a9a5a, 0xe8b030, 0x7a4ab0][i], { x: 1.4, y: 0.32 + i * 0.085, z: 1.75, ry: i * 0.2 });
    return { b, hit: [4.2, 7.8, 4.2], flag: [0, 8.35, 0] };
  }

  /* ================= 蜂巢 ================= */
  function hive(ctx, g, f) {
    const { I, P, T } = ctx, b = B(121), honey = 0xf2b33a, honey2 = 0xe89a20, wax = 0xf6d06a, dark = P.woodDark;
    // 木頭支架平台
    b.add(K().bbox(4.0, 0.12, 3.6, 0.02), 0x9a6a3a, { y: 0.32 });
    for (const sx of [-1.8, 1.8]) for (const sz of [-1.6, 1.6]) b.add(K().bbox(0.16, 0.4, 0.16, 0.02), dark, { x: sx, y: 0.14, z: sz });
    // 六角柱組成的巢(高低錯落,像一座小山)
    const cells = [];
    for (let q = -2; q <= 2; q++) for (let r = -2; r <= 2; r++) {
      const s = -q - r; if (Math.abs(s) > 2) continue;
      const x = 0.62 * 1.5 * q, z = 0.62 * Math.sqrt(3) * (r + q / 2), d = Math.hypot(x, z);
      cells.push([x, z, Math.max(0.4, 3.6 - d * 1.15 + hash(q, r) * 0.4)]);
    }
    cells.forEach(([x, z, h], i) => {
      // 每一格:倒角的六角柱(邊緣有亮邊)、頂上一圈蜂蠟、中間凹下去的巢室
      b.add(K().bcyl(0.56, 0.58, h, 6, 0.07), i % 3 ? honey : honey2, { x, y: 0.38 + h / 2, z, ry: Math.PI / 6, grad: 0.3, flat: true, tone: 0.06 });
      b.add(K().bcyl(0.5, 0.54, 0.09, 6, 0.03), wax, { x, y: 0.38 + h + 0.02, z, ry: Math.PI / 6, flat: true });
      b.add(K().cyl(0.34, 0.3, 0.05, 6), 0x7a4a0e, { x, y: 0.38 + h + 0.05, z, ry: Math.PI / 6, flat: true });
      if (i % 2 === 0) b.add(K().cyl(0.26, 0.26, 0.02, 6), 0xffb428, { x, y: 0.38 + h + 0.06, z, ry: Math.PI / 6, glow: true });   // 裝滿蜂蜜的那幾格
      // 側面一排小巢室(浮雕)
      if (h > 1.2) for (let k = 0; k < 3; k++) { const a = (i * 1.7 + k * 2.1), yy = 0.38 + h * (0.3 + k * 0.22); b.add(K().cyl(0.11, 0.11, 0.05, 6), mixC(honey2, 0x000000, 0.25), { x: x + Math.cos(a) * 0.55, y: yy, z: z + Math.sin(a) * 0.55, rx: Math.PI / 2, ry: -a + Math.PI / 2, flat: true }); }
    });
    // 木頭支架:四根柱子、斜撐、上面一圈橫梁(把巢架起來的樣子)
    for (const [x, z] of [[-1.75, -1.55], [1.75, -1.55], [-1.75, 1.55], [1.75, 1.55]]) {
      b.add(K().bbox(0.16, 3.4, 0.16, 0.025), dark, { x, y: 2.05, z });
      b.add(K().bbox(0.1, 1.3, 0.1, 0.015), dark, { x: x * 0.82, y: 3.2, z: z * 0.82, rz: Math.sign(x) * 0.6, rx: -Math.sign(z) * 0.5 });
    }
    for (const [w, d, x, z] of [[3.6, 0.12, 0, -1.55], [3.6, 0.12, 0, 1.55], [0.12, 3.2, -1.75, 0], [0.12, 3.2, 1.75, 0]]) b.add(K().bbox(w, 0.14, d, 0.02), dark, { x, y: 3.7, z });
    b.add(K().cyl(0.012, 0.012, 1.1, 4), 0x3a3430, { x: 1.2, y: 3.15, z: 1.55 }); b.at(1.2, 2.45, 1.55); K().lamp(b, { light: 0xffc46a, size: 1.4 }); b.end();
    // 入口
    b.add(K().torus(0.42, 0.1, 6, 6), mixC(honey2, 0x000000, 0.2), { y: 0.95, z: 1.62, ry: 0, rz: Math.PI / 6 }).add(K().cyl(0.4, 0.4, 0.1, 6), 0x3a2008, { y: 0.95, z: 1.6, rx: Math.PI / 2 });
    b.halo(0, 0.95, 1.8, 1.4, 0xffb030);
    // 蜂蜜滴(光滑、低粗糙度) + 蜂蜜罐
    for (let i = 0; i < 6; i++) { const c = cells[(i * 5 + 3) % cells.length]; b.add(K().G('drip', () => { const g2 = new THREE.SphereGeometry(0.1, 8, 6); const p = g2.attributes.position; for (let k = 0; k < p.count; k++) if (p.getY(k) > 0) p.setY(k, p.getY(k) * 2.2); g2.deleteAttribute('uv'); return g2; }), 0xffa818, { x: c[0] + 0.45, y: 0.38 + c[2] * 0.6, z: c[1] + 0.25, glow: true }); }
    for (const [x, z] of [[1.6, 1.4], [-1.65, 1.35], [1.75, 0.6]]) { b.add(K().lathe('jar', [[0, 0], [0.16, 0], [0.2, 0.08], [0.2, 0.3], [0.13, 0.38], [0.14, 0.44], [0, 0.44]], 12), 0xf0a020, { x, y: 0.38, z, glow: true }); b.add(K().cyl(0.15, 0.15, 0.08, 12), 0xd8c0a0, { x, y: 0.86, z }); b.add(K().bbox(0.2, 0.12, 0.01, 0), 0xffffff, { x, y: 0.55, z: z + 0.2 }); }
    // 旁邊的花(蜜源)
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI + 0.2, r = 2.25; b.add(K().cyl(0.015, 0.02, 0.4, 4), 0x4a7a3a, { x: Math.cos(a) * r, y: 0.2, z: Math.sin(a) * r * 0.9 }); b.add(K().sph(0.08, 6, 4), [0xffd166, 0xff8fb0, 0xffffff, 0xb28cff][i % 4], { x: Math.cos(a) * r, y: 0.42, z: Math.sin(a) * r * 0.9, sy: 0.5 }); }
    // 蜜蜂(一群小點繞著飛)
    const bees = new THREE.Group(), beeB = B(122); beeB.ao = 0;
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, r = 1.6 + hash(i, 2) * 0.8, y = 1.2 + hash(i, 3) * 2.2;
      beeB.add(K().sph(0.07, 6, 4), 0xf2c040, { x: Math.cos(a) * r, y, z: Math.sin(a) * r, sx: 1.3 }).add(K().bbox(0.04, 0.09, 0.09, 0), 0x2a2010, { x: Math.cos(a) * r, y, z: Math.sin(a) * r });
      beeB.add(K().plane(0.08, 0.06), 0xffffff, { x: Math.cos(a) * r, y: y + 0.06, z: Math.sin(a) * r, rx: -Math.PI / 2 }); }
    bees.add(beeB.build(T.id)); bees.position.y = 0.4; g.add(bees);
    ctx.anim.push({ kind: 'spin', o: bees, sp: 0.8, bob: 0.15 });
    return { b, hit: [4.0, 4.4, 3.8] };
  }

  /* ================= 地下城洞窟 ================= */
  function cave(ctx, g, f) {
    const { I, P, T, S } = ctx, b = B(131), rock = S.snowPeak ? 0x8a9098 : P.rock, st = P.stone, dark = P.woodDark;
    const rockL = mixC(rock, 0xffffff, 0.12), rockD = mixC(rock, 0x000000, 0.18);
    // 山體:幾塊大岩石疊起來,把洞口嵌進去
    [[0, 2.2, -1.6, 3.4, 2.6, 2.4, 0], [-2.6, 1.3, -0.8, 1.9, 1.6, 1.8, 1], [2.6, 1.4, -0.9, 2.0, 1.7, 1.9, 2], [-1.4, 3.6, -2.0, 2.0, 1.4, 1.6, 3], [1.6, 3.4, -2.1, 2.0, 1.4, 1.5, 4], [0, 4.6, -2.6, 2.0, 1.3, 1.4, 5],
      [-3.4, 0.5, 0.3, 1.1, 0.8, 1.0, 6], [3.3, 0.5, 0.2, 1.0, 0.7, 1.0, 7]].forEach(([x, y, z, sx, sy, sz, k]) => b.add(K().rock(300 + k, 1), k % 2 ? rockD : rock, { x, y, z, sx, sy, sz, flat: true, grad: 0.35, tone: 0.05 }));
    // 石砌拱門:一塊塊楔形石
    const n = 11, R = 1.55, cx = 0, cy = 1.25, cz = 0.75;
    for (let i = 0; i < n; i++) { const a = Math.PI - i / (n - 1) * Math.PI; b.add(K().bbox(0.5, 0.42, 0.7, 0.05), i % 2 ? rockL : st, { x: cx + Math.cos(a) * R, y: cy + Math.sin(a) * R, z: cz, rz: a - Math.PI / 2, tone: 0.06 }); }
    for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) b.add(K().bbox(0.55, 0.4, 0.72, 0.05), k % 2 ? rockL : st, { x: sx * R, y: 0.2 + k * 0.4, z: cz, tone: 0.06 });
    b.add(K().bbox(0.62, 0.5, 0.8, 0.05), mixC(st, 0xffffff, 0.15), { y: cy + R + 0.05, z: cz + 0.02 });
    // 洞裡:越裡面越暗的隧道(發光材質畫成漸層的黑)
    const hole = K().G('cavehole', () => { const g2 = new THREE.CylinderGeometry(1.3, 1.3, 3.2, 16, 1, true, -Math.PI / 2, Math.PI); g2.rotateX(Math.PI / 2); g2.rotateZ(0); g2.deleteAttribute('uv'); return g2; });
    b.add(hole, 0x0e0c14, { y: 1.15, z: -0.8, glow: true, tone: 0 });
    b.add(K().G('caveback', () => { const g2 = new THREE.CircleGeometry(1.32, 16, 0, Math.PI); g2.deleteAttribute('uv'); return g2; }), 0x05040a, { y: 1.15, z: -2.35, glow: true });
    b.add(K().bbox(2.6, 0.05, 3.2, 0), 0x1a1620, { y: 0.02, z: -0.8, glow: true });
    // 木頭支撐(礦坑風)
    for (const sx of [-1, 1]) b.add(K().bbox(0.16, 2.2, 0.16, 0.02), dark, { x: sx * 1.05, y: 1.1, z: 0.2 });
    b.add(K().bbox(2.3, 0.18, 0.18, 0.02), dark, { y: 2.15, z: 0.2 });
    // 火把
    for (const sx of [-1, 1]) {
      b.add(K().cyl(0.04, 0.05, 0.6, 6), 0x5a3a22, { x: sx * 2.05, y: 1.5, z: 1.05, rz: -sx * 0.25 });
      b.add(K().cone(0.13, 0.38, 6), 0xff8a2a, { x: sx * 2.12, y: 1.95, z: 1.05, glow: true }).add(K().cone(0.07, 0.24, 6), 0xffe070, { x: sx * 2.12, y: 1.92, z: 1.05, glow: true });
      b.halo(sx * 2.12, 1.95, 1.1, 2.6, 0xff8a2a);
    }
    // 礦石(發光紫晶)
    [[-2.3, 0.6, 0.9], [2.4, 0.9, 0.7], [-1.6, 3.0, -0.4], [1.9, 2.6, -0.2]].forEach(([x, y, z], i) => {
      b.add(K().G('ore', () => { const a = new THREE.OctahedronGeometry(0.18, 0); a.scale(0.7, 1.6, 0.7); return a.toNonIndexed(); }), P.ore || 0xb07aff, { x, y, z, rz: (i - 1.5) * 0.4, glow: true });
      b.add(K().G('ore', () => null), P.ore || 0xb07aff, { x: x + 0.15, y: y - 0.05, z, s: 0.6, rz: 0.6, glow: true });
      b.halo(x, y, z + 0.2, 1.2, P.ore || 0xb07aff);
    });
    // 藤蔓
    for (let i = 0; i < 9; i++) { const x = -1.4 + i * 0.35, l = 0.5 + hash(i, 2) * 0.9;
      b.add(K().cyl(0.015, 0.02, l, 4), 0x4a7a3a, { x, y: cy + R + 0.15 - l / 2 - (Math.abs(x) * 0.25), z: cz + 0.38 });
      for (let k = 0; k < 3; k++) b.add(K().sph(0.05, 5, 4), 0x5a9a4a, { x: x + (k % 2 ? 0.04 : -0.04), y: cy + R - (Math.abs(x) * 0.25) - k * l / 3, z: cz + 0.4, sy: 0.6 }); }
    // 門口的石板路
    for (let i = 0; i < 5; i++) b.add(K().bbox(0.7 + hash(i, 1) * 0.3, 0.08, 0.45, 0.03), st, { x: (hash(i, 3) - 0.5) * 0.4, y: 0.03, z: 1.4 + i * 0.5, ry: (hash(i, 5) - 0.5) * 0.4 });
    return { b, hit: [5.2, 4.6, 3.6] };
  }

  const MAKE = { home, stone, market, rank, dock, cards, gallery, puzzle, homework, logic, tower, hive, cave };

  /* ---------- 路燈、路標、長椅、花圃(沿路與廣場) ---------- */
  function extras(ctx) {
    const { I, P, T, H } = ctx, b = B(141);
    // 廣場的長椅、花圃
    for (const [x, y, ry] of [[-1.5, -18.3, Math.PI - 0.27], [1.5, -18.3, Math.PI + 0.27]]) { b.at(x, H(x, y), -y); bench(b, 0, 0, ry); b.end(); ctx.reg('bench', x, y, null, { onPlaza: Math.hypot(x, y + 13) < 5.6 }); }
    for (const [x, y] of [[-3.0, -17.9], [3.0, -17.9]]) { ctx.reg('flowerbed', x, y, null, { onPlaza: true }); b.at(x, H(x, y), -y); b.add(K().bcyl(0.75, 0.82, 0.35, 12, 0.04), P.stone, { y: 0.15 }); b.add(K().cyl(0.68, 0.68, 0.06, 12), 0x4a3a2a, { y: 0.32 });
      for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, r = i ? 0.45 : 0; b.add(K().blob(600 + i, 3, 0, 0.8), 0x4f8a3e, { x: Math.cos(a) * r, y: 0.45, z: Math.sin(a) * r, s: 0.22 }); b.add(K().sph(0.08, 6, 4), WHITE_FL[i % 5], { x: Math.cos(a) * r, y: 0.62, z: Math.sin(a) * r, sy: 0.6 }); } b.end(); }
    // 路燈:沿著主要的路
    // 路燈:沿著主要的路,每 6 公尺左右一盞、左右交替,放在路邊外 0.45 m;碰到設施、入口、溪、橋、廣場就跳過
    const lamps = [], ok = (x, y) => ctx.rnAt(x, y) < 0.93 && !ctx.blocked(x, y, 0.4) && (!ctx.riverD || ctx.riverD(x, y) > 2.4) && Math.hypot(x, y + 13) > 6.4
      && ctx.FAC.every(f => Math.hypot(x - f.ax, y - f.ay) > 1.8) && lamps.every(([a, c]) => Math.hypot(a - x, c - y) > 4.5);
    IslandWorld.pathCurves(ctx).forEach((cv, ci) => {
      if (!cv.main) return; let side = ci % 2 ? 1 : -1, acc = 3;
      for (let k = 1; k < cv.pts.length - 1; k++) {
        acc += Math.hypot(cv.pts[k][0] - cv.pts[k - 1][0], cv.pts[k][1] - cv.pts[k - 1][1]); if (acc < 6) continue;
        if (cv.bridge && k >= cv.bridge.k0 - 3 && k <= cv.bridge.k1 + 3) continue;
        const a = cv.pts[k - 1], c = cv.pts[k + 1], dx = c[0] - a[0], dy = c[1] - a[1], l = Math.hypot(dx, dy) || 1, o = cv.w / 2 + 0.45;
        const x = cv.pts[k][0] - dy / l * o * side, y = cv.pts[k][1] + dx / l * o * side;
        if (ok(x, y)) { lamps.push([x, y]); acc = 0; side = -side; }
      }
    });
    for (const [x, y] of lamps) { ctx.reg('lamp', x, y); b.at(x, H(x, y), -y); lampPost(b, 0, 0, 2.1, { light: P.window }); b.end(); }
    // 中央路口的路標
    { const x = 1.3, y = -3.3; ctx.reg('signpost', x, y); b.at(x, H(x, y), -y); b.add(K().bcyl(0.09, 0.1, 2.4, 8, 0.02), P.woodDark, { y: 1.2 });
      [[0.3, 0x3a8ad8, 'N'], [-0.6, 0xd84a3a, 'E'], [2.3, 0x3ab06a, 'W']].forEach(([ry, c], i) => { b.at(0, 1.9 - i * 0.3, 0, ry); b.add(K().bbox(1.0, 0.22, 0.05, 0.015), P.wood, { x: 0.45 }); b.add(K().cone(0.13, 0.2, 3), P.wood, { x: 1.03, rz: -Math.PI / 2, sz: 0.25 }); b.add(K().bbox(0.7, 0.06, 0.02, 0), c, { x: 0.45, z: 0.03 }); b.end(); });
      b.add(K().sph(0.11, 8, 6), 0xf2c04a, { y: 2.45 }); b.end(); }
    const grp = b.build(T.id); I.world.add(grp);
    return grp;
  }

  /* ---------- 蓋全部:回傳每個設施的 group 與 hitbox 尺寸 ---------- */
  function buildAll(ctx) {
    const { I, T } = ctx, out = {};
    ctx.anim = I.anim = [];
    ctx.halos = I.halos;
    for (const f of ctx.FAC) {
      const g = new THREE.Group(); g.name = 'fac-' + f.id;
      const r = MAKE[f.id](ctx, g, f) || {};
      if (r.b) { const grp = r.b.build(T.id); g.add(grp); }
      // 光暈:從局部座標換到世界座標(group 還沒放到位置,先記下來)
      const pad = I.pads.find(p => p.id === f.id), y0 = f.id === 'dock' ? 0 : f.id === 'home' ? I.homeY : (pad ? pad.h : ctx.H(f.x, f.y));
      g.position.set(f.x, y0, -f.y);
      g.updateMatrixWorld(true);
      g.traverse(o => { if (o.userData && o.userData.halos) { for (const h of o.userData.halos) { ctx.halos.push({ p: h.p.clone().applyMatrix4(g.matrixWorld), s: h.s, c: h.c }); } o.userData.halos = []; } });
      if (r.flag) {
        flag(ctx, g, r.flag[0], r.flag[1], r.flag[2], ctx.P.roof, 1);
        const pb = B(150); pb.add(K().cyl(0.025, 0.025, 1.3, 5), 0x3a3430, { x: r.flag[0], y: r.flag[1] - 0.35, z: r.flag[2] }).add(K().sph(0.05, 6, 4), 0xe8c050, { x: r.flag[0], y: r.flag[1] + 0.32, z: r.flag[2] });
        g.add(pb.build(T.id));
      }
      out[f.id] = { g, hit: r.hit || [3, 3, 3], y0 };
      I.world.add(g);
    }
    const ex = extras(ctx);
    ex.traverse(o => { if (o.userData && o.userData.halos) { for (const h of o.userData.halos) ctx.halos.push(h); o.userData.halos = []; } });
    return out;
  }
  function tick(ctx, dt, time) {
    for (const a of ctx.I.anim || []) {
      if (a.kind === 'tp') { a.o.rotation.y += dt * 0.9; a.o.position.y = 1.55 + Math.sin(time * 1.8) * 0.12; a.ring.rotation.y -= dt * 2.1; a.ring.rotation.x = Math.sin(time * 0.7) * 0.2; const s = 1 + Math.sin(time * 2.6) * 0.04; a.crystal.scale.setScalar(s); }
      else if (a.kind === 'spin') { a.o.rotation.y += dt * a.sp; if (a.bob) a.o.position.y = (a.y0 != null ? a.y0 : (a.y0 = a.o.position.y)) + Math.sin(time * 1.6) * a.bob; }
      else if (a.kind === 'gear') a.o.rotation.z += dt * a.sp;
      else if (a.kind === 'boat') { a.o.position.y = Math.sin(time * 1.6) * 0.08 - 0.02; a.o.rotation.z = Math.sin(time * 1.2) * 0.05; a.o.rotation.x = Math.sin(time * 0.9 + 1) * 0.03; }
    }
  }

  /* ================= 各系列的地標(每座島不一樣的那一處風景) =================
     SPOTS:A (−12, −11) 西南空地、C (7, 4) 中東、D (−12.2, 9.4) 學習塔與石陣中間;山頂在 S.mtn。 */
  function landmarks(ctx) {
    const { I, S, P, T, H } = ctx, id = I.seriesId, m = S.mtn, b = B(161), lin = K().lin;
    I.floaters = []; I.aurora = null;
    const SP = { A: [-12, -11], C: [7, 4], D: [-12.2, 9.4] };
    const at = (x, y, ry = 0, dy = 0) => { ctx.reg('landmark', x, y, null, { id: 'landmark:' + id + '@' + x.toFixed(1) + ',' + y.toFixed(1) }); return b.at(x, H(x, y) + dy, -y, ry); };
    const floatGroup = (fn, x, y, z, ph) => { const fb = B(170 + I.floaters.length); fn(fb); const g = fb.build(T.id); g.position.set(x, y, z); g.userData.base = y; g.userData.ph = ph; I.world.add(g); I.floaters.push(g); collectHalos(ctx, g); return g; };
    const stoneC = P.stone, darkW = P.woodDark;
    if (id === 'taiwan') {   // 西南空地的涼亭
      at(...SP.A, 0.3);
      b.add(K().bcyl(1.9, 2.0, 0.3, 8, 0.04), stoneC, { y: 0.1, ry: Math.PI / 8 });
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + Math.PI / 8; b.add(K().bcyl(0.09, 0.1, 2.0, 8, 0.02), 0xb8392e, { x: Math.cos(a) * 1.55, y: 1.25, z: Math.sin(a) * 1.55 }); }
      for (let i = 0; i < 6; i++) { const a = i / 8 * TAU + Math.PI / 8 + TAU / 8 * 1.5; b.add(K().bbox(1.15, 0.06, 0.14, 0.01), darkW, { x: Math.cos(a) * 1.45, y: 0.65, z: Math.sin(a) * 1.45, ry: -a + Math.PI / 2 }); }
      K().hipRoof(b, 2.35, 1.4, { seg: 8, layers: 5, color: 0x3a5a4a, dark: 0x2a4a3a, ry: Math.PI / 8, finial: 0xe8c050 });
      b.add(K().bcyl(2.25, 2.35, 0.14, 8, 0.03), 0xb8392e, { y: 2.3, ry: Math.PI / 8 });
      b.add(K().bbox(0.9, 0.5, 0.9, 0.03), darkW, { y: 0.55 }); for (const [x, z] of [[-0.8, 0], [0.8, 0]]) b.add(K().bcyl(0.2, 0.22, 0.4, 8, 0.02), darkW, { x, y: 0.45, z });
      b.end();
      const lp = [[-9.2, -8.6], [-14.6, -13.2]]; for (const [x, y] of lp) { at(x, y); b.add(K().bbox(0.36, 0.5, 0.36, 0.04), stoneC, { y: 0.25 }); b.add(K().bbox(0.3, 0.3, 0.3, 0.03), 0xffd890, { y: 0.66, glow: true }); b.add(K().hipRoof ? K().cone(0.32, 0.25, 4) : null, stoneC, { y: 0.92, ry: Math.PI / 4 }); b.halo(0, 0.66, 0, 1.2, 0xffd890); b.end(); }
    }
    if (id === 'china') {   // 太極池、山邊的浮石(上面長松樹)、牌樓
      at(...SP.A);
      const r = 2.2, dk = 0x2a3a4a, lt = 0xf2efe6;
      b.add(K().G('yin', () => { const g = new THREE.CylinderGeometry(r, r, 0.08, 32, 1, false, 0, Math.PI); g.deleteAttribute('uv'); return g; }), dk, { y: 0.06 }).add(K().G('yang', () => { const g = new THREE.CylinderGeometry(r, r, 0.08, 32, 1, false, Math.PI, Math.PI); g.deleteAttribute('uv'); return g; }), lt, { y: 0.06 });
      b.add(K().cyl(r / 2, r / 2, 0.1, 20), dk, { y: 0.07, z: r / 2 }).add(K().cyl(r / 2, r / 2, 0.1, 20), lt, { y: 0.07, z: -r / 2 }).add(K().cyl(0.3, 0.3, 0.12, 12), lt, { y: 0.09, z: r / 2 }).add(K().cyl(0.3, 0.3, 0.12, 12), dk, { y: 0.09, z: -r / 2 });
      for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; b.add(K().bbox(0.62, 0.22, 0.3, 0.04), stoneC, { x: Math.cos(a) * (r + 0.2), y: 0.1, z: Math.sin(a) * (r + 0.2), ry: -a, tone: 0.06 }); }
      b.end();
      // 牌樓:跨在家西邊那條路上(柱子在路的兩邊,和路垂直)
      { const cv = IslandWorld.pathCurves(ctx)[0], k = Math.round(cv.pts.length * 0.5), q = cv.pts[k], a = cv.pts[k - 1], c = cv.pts[k + 1], tx = c[0] - a[0], ty = c[1] - a[1], tl = Math.hypot(tx, ty);
        const nx = -ty / tl, ny = tx / tl; for (const sx of [-1.2, 1.2]) ctx.reg('landmark', q[0] + nx * sx, q[1] + ny * sx, 0.3, { id: 'landmark:china-gate-post' + sx });
        b.at(q[0], H(q[0], q[1]), -q[1], Math.atan2(ny, nx)); }
      for (const sx of [-1.2, 1.2]) { b.add(K().bcyl(0.13, 0.15, 2.8, 10, 0.02), 0xc23b2f, { x: sx, y: 1.4 }); b.add(K().bcyl(0.24, 0.26, 0.3, 10, 0.03), stoneC, { x: sx, y: 0.15 }); }
      b.add(K().bbox(3.0, 0.22, 0.26, 0.03), 0xc23b2f, { y: 2.5 }).add(K().bbox(1.2, 0.45, 0.1, 0.02), 0x2a3a4a, { y: 2.85 }).add(K().bbox(0.9, 0.3, 0.02, 0), 0xe8c050, { y: 2.85, z: 0.06 });
      b.at(0, 3.0, 0); K().gableRoof(b, 3.4, 0.7, 0.4, { color: 0x3a5a4a, dark: 0x2a4a3a, over: 0.25, rows: 2, th: 0.07, gable: false }); b.end();
      b.end();
      const n = Math.round(4 * T.deco) + 1;
      for (let i = 0; i < n; i++) {
        const a = i / n * TAU;
        floatGroup(fb => { fb.ao = 0; fb.add(K().rock(400 + i, 1), P.rock, { s: 1.1 + (i % 2) * 0.5, sy: 0.8, flat: true, grad: 0.4 }); fb.add(K().rock(410 + i), P.rock, { y: -0.9, s: 0.6, sy: 0.9, flat: true });
          fb.add(K().blob(420 + i, 3, 1, 0.5), P.grass, { y: 0.55, s: 1.0, sy: 0.3 }); fb.add(K().cone(0.55, 1.3, 7), P.crownA, { x: 0.3, y: 1.3, flat: true }).add(K().cyl(0.06, 0.08, 0.6, 5), 0x6b4a32, { x: 0.3, y: 0.75 }); },
          m.x + Math.cos(a) * 9, 13 + (i % 3) * 2.2, -(m.y + 3 + Math.sin(a) * 5), a);
      }
    }
    if (id === 'greek') {   // 兩支琴臂尖端的神殿石柱
      for (const [x, y] of [[17, 29], [-17, 29]]) {
        if (ctx.rnAt(x, y) > 0.95) continue;
        at(x, y);
        for (let i = 0; i < 2; i++) b.add(K().bcyl(2.5 - i * 0.25, 2.6 - i * 0.25, 0.2, 16, 0.03), 0xe8e2d4, { y: 0.1 + i * 0.2 });
        const col = [[0, 0], [0.22, 0], [0.22, 0.08], [0.17, 0.14], [0.16, 2.2], [0.21, 2.28], [0.25, 2.36], [0, 2.36]];
        for (let i = 0; i < 8; i++) { if (i === 3 && x > 0) continue; const a = i / 8 * TAU, short = i === 5; b.add(K().lathe(short ? 'colS' : 'colL', short ? col.map(p => [p[0], p[1] * 0.5]) : col, 12), 0xf2efe6, { x: Math.cos(a) * 2.0, y: 0.4, z: Math.sin(a) * 2.0 }); }
        b.add(K().bbox(4.2, 0.26, 0.5, 0.03), 0xf2efe6, { y: 2.9, z: -0.8, ry: 0.3 });
        b.add(K().bbox(0.9, 0.3, 0.5, 0.03), 0xe8e2d4, { x: 1.6, y: 0.15, z: 1.8, ry: 0.6 });
        b.end();
      }
      at(...SP.A); b.add(K().bbox(0.9, 1.0, 0.9, 0.04), 0xf2efe6, { y: 0.5 }); b.add(K().lathe('amph', [[0, 0], [0.14, 0], [0.26, 0.25], [0.24, 0.5], [0.1, 0.62], [0.12, 0.7], [0, 0.7]], 12), 0xc8703a, { y: 1.0 }); b.end();
    }
    if (id === 'western') {   // 巨石陣、山頂古堡
      at(...SP.A);
      for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; b.add(K().rock(430 + i, 1), 0x8a8c90, { x: Math.cos(a) * 2, y: 1.0, z: Math.sin(a) * 2, sx: 0.35, sy: 1.0 + (i % 2) * 0.25, sz: 0.25, ry: -a, flat: true, grad: 0.3 }); }
      b.add(K().rock(440, 1), 0x8a8c90, { y: 2.2, z: -2, sx: 1.2, sy: 0.22, sz: 0.3, flat: true });
      b.end();
      at(m.x, m.y - 1);
      const wallC = 0x9a9890;
      b.add(K().bcyl(2.2, 2.4, 1.4, 12, 0.04), wallC, { y: 0.5 });
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; b.add(K().bbox(0.4, 0.35, 0.3, 0.03), wallC, { x: Math.cos(a) * 2.15, y: 1.35, z: Math.sin(a) * 2.15, ry: -a }); }
      b.add(K().bcyl(1.0, 1.1, 3.8, 12, 0.03), 0x8a8a8a, { y: 2.1 });
      for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; b.add(K().bbox(0.32, 0.36, 0.3, 0.03), 0x8a8a8a, { x: Math.cos(a) * 1.0, y: 4.15, z: Math.sin(a) * 1.0, ry: -a }); }
      b.add(K().cone(0.85, 1.6, 12), P.roof, { y: 5.0 });
      for (const a of [0.6, 2.4, 4.2]) { b.add(K().bcyl(0.45, 0.5, 2.4, 10, 0.03), 0x8a8a8a, { x: Math.cos(a) * 2.2, y: 1.2, z: Math.sin(a) * 2.2 }); b.add(K().cone(0.55, 1.0, 10), P.roof, { x: Math.cos(a) * 2.2, y: 2.9, z: Math.sin(a) * 2.2 }); }
      b.at(0, 2.6, 1.02); K().windowPart(b, 0.3, 0.5, { frame: 0x5a4a3a, glass: P.window, cross: false }); b.end();
      b.end();
    }
    if (id === 'cthulhu') {   // 沉沒古城的石門、扭曲尖塔、發光的球
      at(...SP.A, 0.4, -0.3);
      b.add(K().bbox(0.8, 3.2, 0.8, 0.06), 0x4a5a5a, { x: -1.4, y: 1.4 }).add(K().bbox(0.8, 3.6, 0.8, 0.06), 0x4a5a5a, { x: 1.4, y: 1.6 }).add(K().bbox(4, 0.7, 0.9, 0.06), 0x4a5a5a, { y: 3.4, rz: 0.12 });
      for (let i = 0; i < 4; i++) b.add(K().bbox(0.08, 0.5, 0.02, 0), 0x7affd8, { x: -1.4, y: 0.8 + i * 0.6, z: 0.42, glow: true });
      b.end();
      at(m.x, m.y);
      for (let i = 0; i < 5; i++) b.add(K().cyl(1.1 - i * 0.2, 1.3 - i * 0.2, 1.2, 6), 0x3a4a5a, { x: Math.sin(i * 0.8) * 0.25, y: 0.6 + i * 1.15, ry: i * 0.4, flat: true });
      b.add(K().sph(0.4, 10, 8), 0x7affd8, { y: 6.6, glow: true }); b.halo(0, 6.6, 0, 3.5, 0x7affd8);
      b.end();
      floatGroup(fb => { fb.add(K().sph(0.5, 12, 10), 0x7affd8, { glow: true }); fb.halo(0, 0, 0, 3, 0x7affd8); }, SP.C[0], H(...SP.C) + 1.8, -SP.C[1], 1);
    }
    if (id === 'norse') {   // 世界樹、符文石
      at(m.x, m.y + 1);
      b.add(K().lathe('ygg', [[0, 0], [1.4, 0], [1.0, 0.6], [0.75, 2.0], [0.7, 4.2], [0, 4.4]], 10), 0x6b4a32, { grad: 0.3 });
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; b.add(K().cyl(0.12, 0.3, 2.2, 6), 0x6b4a32, { x: Math.cos(a) * 1.3, y: 0.2, z: Math.sin(a) * 1.3, rz: Math.cos(a) * 1.2, rx: -Math.sin(a) * 1.2 }); }
      for (let i = 0; i < 7; i++) b.add(K().blob(450 + i, 4, 1, 0.75), i % 2 ? 0x4f8a5a : 0x6aa070, { x: Math.cos(i * 1.3) * 1.9, y: 5.2 + (i % 3) * 0.7, z: Math.sin(i * 1.3) * 1.9, s: 1.7 + (i % 2) * 0.4, grad: 0.4 });
      for (let i = 0; i < 8; i++) b.add(K().sph(0.09, 6, 4), 0xc8f0ff, { x: Math.cos(i) * 2.4, y: 4.6 + (i % 3) * 0.8, z: Math.sin(i) * 2.4, glow: true });
      b.end();
      at(...SP.A);
      for (let i = 0; i < 3; i++) { b.add(K().rock(460 + i, 1), 0x7a8088, { x: -1.2 + i * 1.2, y: 0.9, sx: 0.4, sy: 0.9 + i * 0.15, sz: 0.22, ry: 0.3 - i * 0.2, flat: true, grad: 0.3 }); b.add(K().bbox(0.06, 0.7, 0.02, 0), 0x7ad8ff, { x: -1.2 + i * 1.2, y: 1.0, z: 0.2, ry: 0.3 - i * 0.2, glow: true }); }
      b.end();
      if (T.deco >= 1) {
        const ag = new THREE.PlaneGeometry(220, 34, 30, 1), cols = [], pa = ag.attributes.position;
        for (let i = 0; i < pa.count; i++) { const c = lin(pa.getY(i) > 0 ? 0x7a5aff : 0x3affb0); cols.push(c.r, c.g, c.b); pa.setZ(i, Math.sin(pa.getX(i) * 0.05) * 14); }
        ag.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
        const am = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
        I.aurora = new THREE.Mesh(ag, am); I.aurora.position.set(0, 70, -200); I.world.add(I.aurora); I.disposables.push(ag, am);
      }
    }
    if (id === 'paleo') {   // 恐龍骨架、菊石化石、火山口熔岩
      at(...SP.A, 0.5);
      const bone = 0xf0e8d6;
      b.add(K().cyl(0.16, 0.16, 5, 8), bone, { y: 0.4, rz: Math.PI / 2 });
      for (let i = 0; i < 6; i++) b.add(K().torus(1.15 - Math.abs(i - 2.5) * 0.15, 0.09, 6, 12, Math.PI), bone, { x: -2 + i * 0.8, y: 0.35, ry: Math.PI / 2 });
      b.add(K().rock(470, 1), bone, { x: 3.0, y: 0.6, sx: 0.8, sy: 0.55, sz: 0.5, flat: true }); b.add(K().cone(0.1, 0.4, 5), bone, { x: 3.2, y: 0.4, z: 0.3, rx: Math.PI });
      b.end();
      at(...SP.C); b.add(K().G('ammo', () => { const pts = []; for (let i = 0; i < 60; i++) { const a = i / 60 * TAU * 2.2, r = 0.15 + i / 60 * 0.75; pts.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, 0)); } const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.16, 8); g.deleteAttribute('uv'); return g; }), 0xc8a070, { y: 1.0, z: 0, grad: 0.2 }); b.add(K().bbox(1.6, 0.3, 0.6, 0.05), stoneC, { y: 0.15 }); b.end();
      at(m.x, m.y, 0, 0.15); b.add(K().cyl(1.4, 1.5, 0.4, 16), 0xff6a2a, { glow: true }); b.add(K().cyl(0.8, 0.9, 0.45, 12), 0xffd070, { glow: true }); b.halo(0, 0.6, 0, 6, 0xff7a2a); b.end();
      I.smoke.push({ x: m.x, y: H(m.x, m.y) + 1, z: -m.y });
    }
    if (id === 'element') {   // 四瓣尖端的元素柱
      for (const [c, x, y] of [[0xff6a3a, 13, 18], [0x9af0c0, -13, 18], [0x5ac8ff, -16, -13], [0xd8a050, 15, -15]]) {
        if (ctx.rnAt(x, y) > 0.9) continue;
        at(x, y); b.add(K().bcyl(0.55, 0.75, 1.4, 8, 0.04), 0x8a8494, { y: 0.7, flat: true }); b.add(K().bcyl(0.7, 0.7, 0.12, 8, 0.02), 0xa8a2b0, { y: 1.45, flat: true }); b.end();
        floatGroup(fb => { fb.add(K().sph(0.6, 16, 12), c, { glow: true }); fb.add(K().torus(0.85, 0.03, 4, 24), c, { rx: Math.PI / 2, glow: true }); fb.halo(0, 0, 0, 3.2, c); }, x, H(x, y) + 2.4, -y, x);
      }
    }
    if (id === 'zodiac') {   // 十二星座石、觀星台
      for (let i = 0; i < 12; i++) {
        const a = -Math.PI / 2 + (i + 0.5) / 12 * TAU * 0.86 + 0.44, x = m.x + Math.cos(a) * 6.4, y = m.y + Math.sin(a) * 6.4;
        if ((ctx.riverD && ctx.riverD(x, y) < 2.2) || IslandWorld.pathDist(ctx, x, y) < 0.5 || ctx.blocked(x, y, 0.4)) continue;   // 落在溪、路、設施上的那幾顆不放
        at(x, y, -a + Math.PI / 2); b.add(K().bbox(0.5, 1.5, 0.3, 0.05), 0x8a88b8, { y: 0.75 }); b.add(star(0.14, 0.03), 0xfff2b0, { y: 1.15, z: 0.17, glow: true }); b.add(K().sph(0.12, 8, 6), 0xfff2b0, { y: 1.68, glow: true }); b.halo(0, 1.68, 0, 1.2, 0xfff2b0); b.end();
      }
      at(...SP.A);
      b.add(K().bcyl(1.5, 1.6, 1.6, 14, 0.04), 0xe8e4f4, { y: 0.8 }); b.add(K().hemi(1.48, 18, 7), 0x5a5aa8, { y: 1.6 });
      b.add(K().bbox(0.4, 1.4, 0.08, 0), 0x2a2a3a, { y: 2.3, z: 0.9, rx: -0.5 }); b.add(K().cyl(0.16, 0.22, 1.7, 8), 0xc8a050, { x: 0.3, y: 2.7, z: 0.6, rx: -0.8 });
      b.end();
    }
    if (id === 'flower') {   // 山頂的大花、花圃
      at(m.x, m.y);
      b.add(K().cyl(0.25, 0.35, 3.2, 8), 0x5a9a4a, { y: 1.6 });
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; b.add(K().sph(1.0, 12, 8), i % 2 ? 0xff8fb0 : 0xffa8c4, { x: Math.cos(a) * 1.35, y: 3.3, z: Math.sin(a) * 1.35, sx: 1, sy: 0.3, sz: 0.65, ry: -a, grad: 0.3 }); }
      b.add(K().sph(0.62, 12, 10), 0xffd166, { y: 3.45 });
      for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.4; b.add(K().G('leafb', () => { const g = new THREE.SphereGeometry(0.6, 8, 6); g.scale(1.6, 0.15, 0.6); g.deleteAttribute('uv'); return g; }), 0x5a9a4a, { x: Math.cos(a) * 0.8, y: 1.2 + i * 0.25, z: Math.sin(a) * 0.8, ry: -a }); }
      b.end();
      for (const [x, y] of [SP.A, SP.C, SP.D]) { at(x, y); b.add(K().bcyl(1.4, 1.5, 0.3, 14, 0.04), 0x8a6040, { y: 0.15 }); b.add(K().cyl(1.3, 1.3, 0.06, 14), 0x4a3a2a, { y: 0.32 });
        for (let i = 0; i < 14; i++) { const a = i / 14 * TAU * 2, r = 0.3 + (i % 3) * 0.35; b.add(K().blob(480 + i % 6, 3, 0, 0.8), 0x4f8a3e, { x: Math.cos(a) * r, y: 0.45, z: Math.sin(a) * r, s: 0.22 }); b.add(K().sph(0.1, 6, 4), [0xff8fb0, 0xffd166, 0xb28cff, 0xff9f5a, 0xffffff][i % 5], { x: Math.cos(a) * r, y: 0.64, z: Math.sin(a) * r, sy: 0.6 }); } b.end(); }
    }
    const grp = b.build(T.id); I.world.add(grp); collectHalos(ctx, grp);
    bridges(ctx);
    waterfall(ctx);
  }
  function collectHalos(ctx, grp) {
    grp.updateMatrixWorld(true);
    grp.traverse(o => { if (o.userData && o.userData.halos && o.userData.halos.length) { for (const h of o.userData.halos) ctx.I.halos.push({ p: h.p.clone().applyMatrix4(grp.matrixWorld), s: h.s, c: h.c }); o.userData.halos = []; } });
  }
  /* 路和溪交叉的地方架一座拱橋 */
  /* 橋:位置、角度、長度都從路過溪的那一點算(IslandWorld.straightBridge 已經把那一段路拉直、垂直跨過溪),
     橋面從岸上這一頭接到另一頭(兩端的高度各自貼地),中間拱起 0.45 m */
  function bridges(ctx) {
    const { I, T, P } = ctx; if (!ctx.riverPts) return;
    const b = B(181);
    for (const cv of IslandWorld.pathCurves(ctx)) {
      const br = cv.bridge; if (!br) continue;
      ctx.reg('bridge', br.x, br.y, 0, { id: 'bridge@' + br.x.toFixed(1) + ',' + br.y.toFixed(1) });
      const L = br.len, n = Math.max(11, Math.round(L / 0.3)), hm = (br.hA + br.hB) / 2;
      b.at(br.x, hm, -br.y, Math.PI - br.ang);   // 本地 +z = 島上 (sin ang, cos ang),也就是從 E1 走到 E2
      const deckY = t => (br.hA - hm) + (br.hB - br.hA) * t + Math.sin(t * Math.PI) * 0.45;   // 相對於中點的高度
      const slopeAt = t => ((br.hB - br.hA) + 0.45 * Math.PI * Math.cos(t * Math.PI)) / L;
      for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; b.add(K().bbox(1.5, 0.08, L / n * 0.94, 0.015), [P.wood, mixC(P.wood, 0x000000, 0.1)][i % 2], { y: deckY(t) + 0.06, z: (t - 0.5) * L, rx: -Math.atan(slopeAt(t)), tone: 0.06 }); }
      for (const sx of [-0.72, 0.72]) {
        for (let i = 0; i <= 5; i++) { const t = 0.02 + i / 5 * 0.96; b.add(K().bbox(0.09, 0.62, 0.09, 0.015), P.woodDark, { x: sx, y: deckY(t) + 0.36, z: (t - 0.5) * L }); }
        for (let i = 0; i < 10; i++) { const t0 = 0.02 + i / 10 * 0.96, t1 = 0.02 + (i + 1) / 10 * 0.96, z0 = (t0 - 0.5) * L, z1 = (t1 - 0.5) * L, y0 = deckY(t0), y1 = deckY(t1); b.add(K().bbox(0.07, 0.07, Math.hypot(z1 - z0, y1 - y0) + 0.02, 0.01), P.wood, { x: sx, y: (y0 + y1) / 2 + 0.64, z: (z0 + z1) / 2, rx: -Math.atan2(y1 - y0, z1 - z0) }); }
      }
      // 兩頭的石頭橋墩(落在岸上)
      for (const t of [0, 1]) b.add(K().bbox(1.8, 0.4, 0.55, 0.05), P.stone || 0x9a9488, { y: deckY(t) - 0.12, z: (t - 0.5) * L, flat: true });
      b.end();
    }
    I.world.add(b.build(T.id));
  }
  /* 溪的源頭:山壁上的小瀑布 */
  function waterfall(ctx) {
    const { I, T, H, P } = ctx; if (!ctx.riverPts || !ctx.riverPts.length) return;
    const [x, y] = ctx.riverPts[0], h = H(x, y), b = B(191);
    b.at(x, h, -y);
    for (let i = 0; i < 6; i++) b.add(K().rock(500 + i, 1), P.rock, { x: (i - 2.5) * 0.7, y: 0.5 + (i % 2) * 0.5, z: -0.9 - (i % 3) * 0.3, sx: 0.8, sy: 0.9 + (i % 3) * 0.4, sz: 0.7, flat: true, grad: 0.35 });
    b.add(K().rock(510, 1), P.rock, { y: 1.9, z: -1.3, sx: 1.4, sy: 0.8, sz: 0.9, flat: true });
    for (let i = 0; i < 5; i++) b.add(K().rock(520 + i), P.pebble, { x: (i - 2) * 0.45, y: 0.05, z: 0.6 + (i % 2) * 0.2, s: 0.22, flat: true });
    b.end();
    I.world.add(b.build(T.id));
    // 落下來的水(流動的 shader)
    const g = new THREE.PlaneGeometry(0.9, 2.0, 1, 8); g.translate(0, 1.0, 0);
    const pa = g.attributes.position; for (let i = 0; i < pa.count; i++) { const yy = pa.getY(i); pa.setZ(i, -Math.pow(yy / 2, 2) * 0.6); }
    const lin = K().lin;
    const m = new THREE.ShaderMaterial({ uniforms: { t: K().U.time, c1: { value: lin(P.shallow || 0x8fe8e0) } },
      vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform float t;uniform vec3 c1;varying vec2 vU;${K().NOISE}void main(){float n=isl_n3(vec3(vU.x*6.,vU.y*3.+t*3.,1.));vec3 c=mix(c1,vec3(1.),smoothstep(0.45,0.8,n)*0.8+smoothstep(0.2,0.,vU.y)*0.6);float a=0.85*smoothstep(0.,0.15,vU.x)*smoothstep(1.,0.85,vU.x);gl_FragColor=vec4(c,a);}`,
      transparent: true, depthWrite: false, side: THREE.DoubleSide });
    const wf = new THREE.Mesh(g, m); wf.position.set(x, h + 0.25, -y - 0.55); wf.renderOrder = 3; I.world.add(wf); I.disposables.push(g, m);
  }

  return { buildAll, tick, MAKE, landmarks };
})();
