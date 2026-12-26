/* ============================================
   守護獸島 · 植被與自然(IslandNature)
   ────────────────────────────────────────────
   2026-12-26 美術重製。每一種植物 = 一份合併好的幾何(樹幹 + 樹冠 + 頂點色漸層),
   全島同一種只畫一次(InstancedMesh),葉子在 shader 裡被風吹(畫質低不吹)。
   分布照生態:沙灘邊椰子樹與礁石、內陸闊葉林、山坡針葉、建築四周灌木與花,
   設施門口、路、廣場、溪都留空,不會擋住入口和視線。
============================================ */
const IslandNature = (() => {
  const K = () => IslandKit;
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };

  /* ---------- 幾何:每種兩三個變化 ---------- */
  function trunk(b, h, r, col, o = {}) {
    const seg = 4, bend = o.bend || 0.12;
    let x = 0, z = 0;
    for (let i = 0; i < seg; i++) {
      const t0 = i / seg, t1 = (i + 1) / seg, nx = Math.sin(t1 * 2.1 + (o.seed || 0)) * bend, nz = Math.cos(t1 * 1.7 + (o.seed || 0)) * bend * 0.6;
      const r0 = r * (1 - t0 * 0.45), r1 = r * (1 - t1 * 0.45), len = h / seg;
      const ang = Math.atan2(Math.hypot(nx - x, nz - z), len), dir = Math.atan2(nz - z, nx - x);
      b.add(K().cyl(r1, r0, len * 1.04, 7), col, { x: (x + nx) / 2, y: (t0 + t1) / 2 * h, z: (z + nz) / 2, rz: -Math.cos(dir) * ang, rx: Math.sin(dir) * ang, grad: 0.25, tone: 0.04 });
      x = nx; z = nz;
    }
    return [x, h, z];
  }
  function crown(b, seed, at, s, colA, colB, o = {}) {
    const n = o.n || 4;
    for (let i = 0; i < n; i++) {
      const a = hash(seed, i) * TAU, r = i ? s * (0.42 + 0.2 * hash(i, seed)) : 0, y = i ? (hash(seed + i, 2) - 0.3) * s * 0.55 : 0;
      b.add(K().blob(seed * 10 + i, 4, 1, o.squash || 0.82), i % 2 ? colB : colA, { x: at[0] + Math.cos(a) * r, y: at[1] + y, z: at[2] + Math.sin(a) * r, s: s * (i ? 0.62 + 0.2 * hash(i * 3, seed) : 0.9), grad: 0.42, tone: 0.07 });
    }
  }
  const DEFS = {
    broad: (v, P) => { const b = new (K().Builder)(10 + v); b.ao = 0.3; const top = trunk(b, 1.7 + v * 0.25, 0.17, P.bark || 0x6e5038, { seed: v });
      b.add(K().cyl(0.04, 0.07, 0.9, 5), P.bark || 0x6e5038, { x: 0.25, y: 1.25, z: 0.05, rz: -0.8 }); b.add(K().cyl(0.035, 0.06, 0.8, 5), P.bark || 0x6e5038, { x: -0.2, y: 1.4, z: -0.1, rz: 0.75 });
      crown(b, 3 + v, [top[0], top[1] + 0.55, top[2]], 1.15 + v * 0.1, P.leafA, P.leafB, { n: 5 }); return b.geometry(); },
    poplar: (v, P) => { const b = new (K().Builder)(20 + v); b.ao = 0.3; trunk(b, 1.1, 0.13, P.bark || 0x6e5038, { seed: v, bend: 0.04 });
      for (let i = 0; i < 4; i++) b.add(K().blob(70 + v * 4 + i, 3, 1, 1.3), i % 2 ? P.leafB : P.leafA, { y: 1.5 + i * 0.75, s: 0.85 - i * 0.14, grad: 0.35, tone: 0.06 });
      return b.geometry(); },
    pine: (v, P, snow) => { const b = new (K().Builder)(30 + v); b.ao = 0.3; trunk(b, 1.2, 0.15, P.bark || 0x5e4430, { seed: v, bend: 0.03 });
      const L = 5; for (let i = 0; i < L; i++) {
        const r = 1.3 - i * 0.22, h = 1.05 - i * 0.1, g = K().G(`pinecone${v},${i}`, () => {
          // 一層層下垂的針葉裙:邊緣有鋸齒、往下垂,法線一半跟著圓錐側面,看起來柔一點
          const c = new THREE.ConeGeometry(1, 1, 14, 3, true); const p = c.attributes.position;
          for (let k = 0; k < p.count; k++) { const y = p.getY(k), a = Math.atan2(p.getZ(k), p.getX(k)), t = (0.5 - y);
            const w = 1 + 0.16 * Math.sin(a * 7 + v * 2 + i) * t, dr = t * t * 0.14 * (1 + Math.sin(a * 14 + i));
            p.setX(k, p.getX(k) * w); p.setZ(k, p.getZ(k) * w); p.setY(k, y - dr); }
          c.deleteAttribute('uv'); const n = c.toNonIndexed(); n.computeVertexNormals();
          const nn = n.attributes.normal, pp = n.attributes.position, vv = new THREE.Vector3();
          for (let k = 0; k < nn.count; k++) { vv.set(pp.getX(k), 0.55, pp.getZ(k)).normalize(); vv.lerp(new THREE.Vector3(nn.getX(k), nn.getY(k), nn.getZ(k)), 0.45).normalize(); nn.setXYZ(k, vv.x, vv.y, vv.z); }
          // 底面封起來(從下面看不會是空心)
          const bot = new THREE.CircleGeometry(1, 14); bot.rotateX(Math.PI / 2); bot.translate(0, -0.5, 0); const bn = bot.toNonIndexed();
          return K().mergeRaw([n, bn]);
        });
        b.add(g, snow && i === L - 1 ? 0xf4f8fb : (i % 2 ? P.needleB : P.needleA), { y: 1.3 + i * 0.55, sx: r, sy: h, sz: r, grad: 0.45, tone: 0.05, ry: i * 0.6 });
        if (snow) b.add(g, 0xf4f8fb, { y: 1.3 + i * 0.55 + h * 0.2, sx: r * 0.68, sy: h * 0.6, sz: r * 0.68, ry: i * 0.6 + 0.2, tone: 0.02 });
      } return b.geometry(); },
    palm: (v, P) => { const b = new (K().Builder)(40 + v); b.ao = 0.25; const n = 7; let x = 0;
      for (let i = 0; i < n; i++) { const t = i / n, nx = Math.pow(t + 1 / n, 2) * 0.9; b.add(K().cyl(0.11 - t * 0.03, 0.13 - t * 0.03, 0.46, 7), i % 2 ? (P.palmBark || 0x9a7a58) : (P.palmBark2 || 0x86684a), { x: (x + nx) / 2, y: i * 0.44 + 0.23, rz: -0.35 * (t + 0.1) }); x = nx; }
      const top = [x, n * 0.44, 0];
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + v, g = frond(v * 8 + i); b.add(g, i % 2 ? P.leafA : (P.palmLeaf || P.leafB), { x: top[0], y: top[1], z: top[2], ry: a, tone: 0.06 }); }
      b.add(K().sph(0.13, 6, 5), 0x6a4a2a, { x: top[0] + 0.12, y: top[1] - 0.12, z: 0.08 }); b.add(K().sph(0.12, 6, 5), 0x6a4a2a, { x: top[0] - 0.08, y: top[1] - 0.14, z: -0.1 });
      return b.geometry(); },
    bamboo: (v, P) => { const b = new (K().Builder)(50 + v); b.ao = 0.2;
      for (let s = 0; s < 5; s++) { const a = hash(v, s) * TAU, r = s ? 0.3 + hash(s, v) * 0.25 : 0, x = Math.cos(a) * r, z = Math.sin(a) * r, hh = 2.6 + hash(s * 2, v) * 1.4;
        for (let j = 0; j < 6; j++) { b.add(K().cyl(0.05, 0.055, hh / 6 * 0.97, 6), P.bamboo || 0x8fb35a, { x: x + j * 0.02, y: j * hh / 6 + hh / 12, z, tone: 0.05 }); b.add(K().cyl(0.065, 0.065, 0.03, 6), mixC(P.bamboo || 0x8fb35a, 0x000000, 0.25), { x: x + j * 0.02, y: (j + 1) * hh / 6, z }); }
        for (let k = 0; k < 7; k++) b.add(frond(600 + (s * 7 + k) % 12, 0.75), k % 2 ? P.leafA : P.leafB, { x: x + 0.1, y: hh * (0.55 + k * 0.065), z, ry: k * 2.4 + s, rz: 0.15, tone: 0.06 }); }
      return b.geometry(); },
    blossom: (v, P) => { const b = new (K().Builder)(60 + v); b.ao = 0.3; const top = trunk(b, 1.6, 0.15, 0x5a4038, { seed: v + 4, bend: 0.2 });
      b.add(K().cyl(0.04, 0.06, 1.0, 5), 0x5a4038, { x: 0.3, y: 1.3, rz: -0.9 }); b.add(K().cyl(0.04, 0.06, 0.9, 5), 0x5a4038, { x: -0.28, y: 1.35, z: 0.1, rz: 0.85 });
      crown(b, 11 + v, [top[0], top[1] + 0.5, top[2]], 1.2, P.blossomA || 0xffb3c8, P.blossomB || 0xff8fb0, { n: 6, squash: 0.7 }); return b.geometry(); },
    olive: (v, P) => { const b = new (K().Builder)(70 + v); b.ao = 0.3; const top = trunk(b, 1.2, 0.2, 0x7a6a5a, { seed: v * 3, bend: 0.3 });
      crown(b, 21 + v, [top[0], top[1] + 0.35, top[2]], 1.05, 0x7f9a6a, 0x9fb08a, { n: 6, squash: 0.55 }); return b.geometry(); },
    mush: (v, P) => { const b = new (K().Builder)(80 + v); b.ao = 0.2;
      b.add(K().lathe(`mstem${v}`, [[0, 0], [0.32, 0], [0.24, 0.4], [0.2, 1.4], [0.26, 1.8], [0, 1.8]], 10), 0xeee4d4, { grad: 0.3 });
      b.add(K().lathe(`mcap${v}`, [[0, 2.5], [0.7, 2.35], [1.15, 2.0], [1.25, 1.75], [0.9, 1.72], [0, 1.85]], 14), v % 2 ? 0x8a5fd0 : 0xd05f8a, { grad: 0.3 });
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + v; b.add(K().sph(0.11, 6, 4), 0xf4e8ff, { x: Math.cos(a) * 0.7, y: 2.28, z: Math.sin(a) * 0.7, sy: 0.5 }); }
      b.add(K().sph(0.1, 6, 4), 0x9affe0, { y: 1.6, glow: true }); return b.geometry(); },
    coral: (v, P) => { const b = new (K().Builder)(90 + v); b.ao = 0.2; b.add(K().rock(60 + v), 0x6a5a7a, { y: 0.15, sx: 0.5, sy: 0.3, sz: 0.5, flat: true });
      for (let i = 0; i < 6; i++) { const a = hash(v, i) * TAU, lean = 0.3 + hash(i, v) * 0.5, l = 0.9 + hash(i * 2, v) * 0.8;
        b.add(K().cyl(0.05, 0.11, l, 6), i % 2 ? 0xd05f8a : 0x8a5fd0, { x: Math.cos(a) * 0.2 + Math.cos(a) * Math.sin(lean) * l / 2, y: 0.3 + Math.cos(lean) * l / 2, z: Math.sin(a) * 0.2 + Math.sin(a) * Math.sin(lean) * l / 2, rz: -Math.cos(a) * lean, rx: Math.sin(a) * lean, grad: 0.4 });
        b.add(K().sph(0.09, 6, 5), 0xffc0e0, { x: Math.cos(a) * (0.2 + Math.sin(lean) * l), y: 0.3 + Math.cos(lean) * l, z: Math.sin(a) * (0.2 + Math.sin(lean) * l) }); }
      return b.geometry(); },
    crystal: (v, P) => { const b = new (K().Builder)(100 + v); b.ao = 0.2; b.add(K().rock(70 + v), 0x6d6a7a, { y: 0.1, sx: 0.6, sy: 0.32, sz: 0.6, flat: true });
      for (let i = 0; i < 5; i++) { const a = hash(v, i + 3) * TAU, lean = i ? 0.25 + hash(i, v) * 0.35 : 0, l = i ? 0.8 + hash(i, 7) * 0.6 : 1.7;
        b.add(K().G(`cry${i}`, () => { const g = new THREE.CylinderGeometry(0, 0.2, 0.35, 6); g.translate(0, 0.175, 0); const g2 = new THREE.CylinderGeometry(0.2, 0.2, 1, 6); g2.translate(0, -0.5, 0); const m = K().mergeRaw([g.toNonIndexed(), g2.toNonIndexed()]); m.computeVertexNormals(); return m; }), i % 2 ? (P.crystalA || 0xb0d8ff) : (P.crystalB || 0xd8c8ff),
          { x: Math.cos(a) * Math.sin(lean) * l * 0.6, y: 0.15 + Math.cos(lean) * l, z: Math.sin(a) * Math.sin(lean) * l * 0.6, sy: l, rz: -Math.cos(a) * lean, rx: Math.sin(a) * lean, flat: true, grad: 0.35 }); }
      return b.geometry(); },
    cycad: (v, P) => { const b = new (K().Builder)(110 + v); b.ao = 0.25;
      for (let i = 0; i < 4; i++) b.add(K().cyl(0.22 - i * 0.02, 0.26 - i * 0.02, 0.36, 8), i % 2 ? 0x7a6040 : 0x6a5236, { y: 0.18 + i * 0.34, ry: i, tone: 0.05 });
      for (let i = 0; i < 9; i++) b.add(frond(200 + v * 9 + i, 1.5), i % 2 ? P.leafA : P.leafB, { y: 1.4, ry: i / 9 * TAU + v, tone: 0.05 });
      return b.geometry(); },
    fernTree: (v, P) => { const b = new (K().Builder)(120 + v); b.ao = 0.25; trunk(b, 2.2, 0.12, 0x5a4a30, { seed: v, bend: 0.15 });
      for (let i = 0; i < 10; i++) b.add(frond(300 + v * 10 + i, 1.7), i % 2 ? P.leafA : P.leafB, { y: 2.2, ry: i / 10 * TAU, tone: 0.05 }); return b.geometry(); },
    birch: (v, P) => { const b = new (K().Builder)(130 + v); b.ao = 0.3; const top = trunk(b, 2.0, 0.12, 0xe8e4dc, { seed: v * 2, bend: 0.06 });
      for (let i = 0; i < 5; i++) b.add(K().bbox(0.1, 0.03, 0.02, 0), 0x2a2a2a, { y: 0.3 + i * 0.35, z: 0.11, x: (hash(i, v) - 0.5) * 0.08 });
      crown(b, 31 + v, [top[0], top[1] + 0.5, top[2]], 0.95, P.leafA, P.birchLeaf || 0xa8c070, { n: 4, squash: 1.1 }); return b.geometry(); }
  };
  /* 棕櫚葉 / 蕨葉:一條往下垂的葉片,兩邊一排小葉(雙面) */
  function frond(seed, len = 1.8) {
    return K().G(`frond${seed},${len}`, () => {
      const pos = [], seg = 7;
      const at = t => [t * len, 0.35 * t - 0.95 * t * t, 0];
      for (let i = 0; i < seg; i++) {
        const t0 = i / seg, t1 = (i + 1) / seg, a = at(t0), c = at(t1), w0 = 0.22 * Math.sin(Math.PI * Math.min(1, t0 * 1.1 + 0.1)), w1 = 0.22 * Math.sin(Math.PI * Math.min(1, t1 * 1.1 + 0.1));
        // 中間的葉脈稍微折一下(V 形),陽光打上去兩邊明暗不同
        for (const s of [-1, 1]) pos.push(a[0], a[1], 0, c[0], c[1], 0, a[0] + 0.05, a[1] - 0.05, s * w0, c[0], c[1], 0, c[0] + 0.05, c[1] - 0.05, s * w1, a[0] + 0.05, a[1] - 0.05, s * w0);
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
    });
  }
  function mixC(a, b2, t) { return new THREE.Color(a).lerp(new THREE.Color(b2), t).getHex(); }
  /* 小東西:灌木、草叢、花、蕨、蘑菇、石頭、枯木、蘆葦 */
  const SMALL = {
    bush: (v, P) => { const b = new (K().Builder)(140 + v); b.ao = 0.35; for (let i = 0; i < 3; i++) b.add(K().blob(150 + v * 3 + i, 3, 1, 0.75), i % 2 ? P.leafB : P.leafA, { x: (i - 1) * 0.35, y: 0.3 + (i % 2) * 0.1, z: (hash(i, v) - 0.5) * 0.3, s: 0.5 - (i % 2) * 0.1, grad: 0.4 }); return b.geometry(); },
    flowerBush: (v, P) => { const b = new (K().Builder)(160 + v); b.ao = 0.35; for (let i = 0; i < 3; i++) b.add(K().blob(170 + v * 3 + i, 3, 1, 0.75), P.leafA, { x: (i - 1) * 0.35, y: 0.3, z: (hash(i, v) - 0.5) * 0.3, s: 0.48, grad: 0.4 });
      const fc = [0xffffff, 0xffd0e0, 0xffe08a][v % 3]; for (let i = 0; i < 9; i++) { const a = hash(i, v + 1) * TAU, r = 0.3 + hash(v, i) * 0.35; b.add(K().sph(0.07, 6, 4), fc, { x: Math.cos(a) * r, y: 0.45 + hash(i * 2, v) * 0.25, z: Math.sin(a) * r * 0.7, tone: 0.03 }); } return b.geometry(); },
    grass: (v, P) => K().G(`grass${v}`, () => { const pos = [], col = [], n = 7, c0 = K().lin(P.grassDark || mixC(P.grass, 0x000000, 0.3)), c1 = K().lin(P.grassTip || mixC(P.grass2, 0xffffff, 0.15));
      for (let i = 0; i < n; i++) { const a = hash(i, v) * TAU, r = hash(v, i) * 0.18, x = Math.cos(a) * r, z = Math.sin(a) * r, h = 0.28 + hash(i * 3, v) * 0.28, lean = (hash(i, v * 2) - 0.5) * 0.3, w = 0.045, ca = Math.cos(a + 1.6) * w, sa = Math.sin(a + 1.6) * w;
        pos.push(x - ca, 0, z - sa, x + ca, 0, z + sa, x + lean, h, z + lean * 0.5, x + ca, 0, z + sa, x - ca, 0, z - sa, x + lean, h, z + lean * 0.5);
        for (let q = 0; q < 2; q++) col.push(c0.r, c0.g, c0.b, c0.r, c0.g, c0.b, c1.r, c1.g, c1.b); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
      const nn = g.attributes.normal; for (let i = 0; i < nn.count; i++) nn.setXYZ(i, 0, 1, 0);   // 草的法線朝上,光線柔和、不會一根黑一根白
      return g; }),
    flower: (v) => K().G(`flower${v}`, () => {   // 一叢小野花:莖 + 五瓣的花(一個扇形,很省三角形)
      const pos = [], col = [], cg = K().lin(0x4a7a3a), cw = new THREE.Color(1, 1, 1), cy = K().lin(0xffe070);
      const tri = (a, b2, c, ca, cb, cc) => { pos.push(...a, ...b2, ...c); col.push(ca.r, ca.g, ca.b, cb.r, cb.g, cb.b, cc.r, cc.g, cc.b); };
      for (let f = 0; f < 3; f++) {
        const a0 = hash(f, v) * TAU, r = f ? 0.12 : 0, x = Math.cos(a0) * r, z = Math.sin(a0) * r, h = 0.22 + hash(v, f) * 0.14, w = 0.012;
        tri([x - w, 0, z], [x + w, 0, z], [x, h, z], cg, cg, cg); tri([x + w, 0, z], [x - w, 0, z], [x, h, z], cg, cg, cg);
        const R = 0.075;
        for (let p = 0; p < 10; p++) {
          const a = p / 10 * TAU, b3 = (p + 1) / 10 * TAU, ra = p % 2 ? R * 0.55 : R, rb = p % 2 ? R : R * 0.55;
          tri([x, h + 0.012, z], [x + Math.cos(a) * ra, h, z + Math.sin(a) * ra], [x + Math.cos(b3) * rb, h, z + Math.sin(b3) * rb], cy, cw, cw);
        }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      g.computeVertexNormals(); const nn = g.attributes.normal; for (let i = 0; i < nn.count; i++) nn.setXYZ(i, 0, 1, 0); return g;
    }),
    fern: (v, P) => { const b = new (K().Builder)(190 + v); b.ao = 0.2; for (let i = 0; i < 7; i++) b.add(frond(400 + v * 7 + i, 0.7), i % 2 ? P.leafA : P.leafB, { y: 0.32, ry: i / 7 * TAU + v, s: 1, tone: 0.06 }); return b.geometry(); },
    shroom: (v) => { const b = new (K().Builder)(200 + v); b.ao = 0.1; for (let i = 0; i < 3; i++) { const x = (i - 1) * 0.12, z = (hash(i, v) - 0.5) * 0.15, h = 0.1 + hash(v, i) * 0.12;
      b.add(K().cyl(0.025, 0.03, h, 6), 0xf0e6d6, { x, y: h / 2, z }); b.add(K().hemi(0.07 + hash(i * 3, v) * 0.04, 8, 4), v % 2 ? 0xd84a3a : 0xc8a070, { x, y: h, z, sy: 0.75 }); } return b.geometry(); },
    rock: (v, P) => { const b = new (K().Builder)(210 + v); b.ao = 0.35; b.add(K().rock(80 + v), P.stone || P.rock, { y: 0.25, sx: 0.8, sy: 0.55, sz: 0.7, flat: true, grad: 0.3 });
      if (v % 2) b.add(K().rock(90 + v), P.stone || P.rock, { x: 0.55, y: 0.12, z: 0.2, s: 0.35, flat: true, grad: 0.3 });
      b.add(K().rock(100 + v), P.moss || mixC(P.grass, 0x2a3a1a, 0.2), { y: 0.52, sx: 0.55, sy: 0.12, sz: 0.48, flat: true, tone: 0.1 }); return b.geometry(); },
    bigRock: (v, P) => { const b = new (K().Builder)(220 + v); b.ao = 0.3; b.add(K().rock(110 + v, 1), P.stone || P.rock, { y: 0.4, sx: 1.6, sy: 1.1, sz: 1.3, flat: true, grad: 0.35, tone: 0.05 });
      b.add(K().rock(120 + v), mixC(P.stone || P.rock, 0x000000, 0.12), { x: 1.1, y: 0.1, z: 0.4, s: 0.7, flat: true, grad: 0.3 }); return b.geometry(); },
    cliffRock: (v, P) => { const b = new (K().Builder)(240 + v); b.ao = 0.2;   // 一層層的岩塊(地層)
      const rc = mixC(P.rock, P.stone || P.rock, 0.4);
      b.add(K().rock(130 + v * 3, 1), rc, { y: 0.55, sx: 1.3, sy: 0.85, sz: 1.0, ry: v, flat: true, grad: 0.35, tone: 0.06 });
      b.add(K().rock(131 + v * 3, 1), mixC(rc, 0x000000, 0.12), { x: 0.8, y: 0.3, z: 0.3, sx: 0.7, sy: 0.6, sz: 0.6, ry: v * 2, flat: true, grad: 0.3 });
      return b.geometry(); },
    stack: (v, P) => { const b = new (K().Builder)(250 + v); b.ao = 0.15;
      for (let i = 0; i < 4; i++) b.add(K().rock(140 + v * 4 + i, 1), i % 2 ? mixC(P.stone || P.rock, 0x000000, 0.12) : (P.stone || P.rock), { y: 0.5 + i * 0.85, sx: 0.95 - i * 0.12, sy: 0.55, sz: 0.85 - i * 0.1, ry: i * 1.1, flat: true, grad: 0.2 });
      b.add(K().blob(160 + v, 3, 1, 0.5), P.grass, { y: 3.6, s: 0.6, sy: 0.25 }); return b.geometry(); },
    log: (v) => { const b = new (K().Builder)(230 + v); b.ao = 0.3; b.add(K().cyl(0.16, 0.18, 1.6, 8), 0x7a5a3e, { y: 0.15, rz: Math.PI / 2, ry: v, grad: 0.2 });
      for (const s of [-1, 1]) b.add(K().cyl(0.15, 0.15, 0.02, 8), 0xc8a878, { x: s * 0.8 * Math.cos(v), y: 0.15, z: -s * 0.8 * Math.sin(v), rz: Math.PI / 2, ry: v });
      b.add(K().hemi(0.08, 6, 3), 0xc8a070, { x: 0.2, y: 0.28, z: 0.05 }); return b.geometry(); },
    reed: (v) => K().G(`reed${v}`, () => { const pos = [], col = [], c0 = K().lin(0x5a7a3a), c1 = K().lin(0xc8c070);
      for (let i = 0; i < 9; i++) { const a = hash(i, v + 7) * TAU, r = hash(v, i + 3) * 0.2, x = Math.cos(a) * r, z = Math.sin(a) * r, h = 0.6 + hash(i, v) * 0.6, w = 0.03;
        const tx = x + (hash(i, 1) - 0.5) * 0.15; pos.push(x - w, 0, z, x + w, 0, z, tx, h, z, x + w, 0, z, x - w, 0, z, tx, h, z);
        for (let q = 0; q < 2; q++) col.push(c0.r, c0.g, c0.b, c0.r, c0.g, c0.b, c1.r, c1.g, c1.b); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      g.computeVertexNormals(); const nn = g.attributes.normal; for (let i = 0; i < nn.count; i++) nn.setXYZ(i, 0, 1, 0); return g; })
  };

  /* ---------- 系列 → 用哪些樹 ---------- */
  const FLORA = {
    taiwan: { forest: [['broad', 3], ['poplar', 1], ['bamboo', 1]], meadow: [['broad', 2], ['blossom', 1]], coast: 'palm', mountain: 'pine' },
    china: { forest: [['pine', 2], ['bamboo', 2], ['broad', 1]], meadow: [['blossom', 2], ['pine', 1]], coast: null, mountain: 'pine' },
    greek: { forest: [['olive', 2], ['poplar', 2]], meadow: [['olive', 3], ['poplar', 1]], coast: 'palm', mountain: 'poplar' },
    western: { forest: [['broad', 3], ['pine', 2]], meadow: [['broad', 2], ['birch', 1]], coast: null, mountain: 'pine' },
    cthulhu: { forest: [['mush', 3], ['coral', 2]], meadow: [['coral', 2], ['mush', 1]], coast: null, mountain: 'coral' },
    norse: { forest: [['snowpine', 3], ['birch', 2]], meadow: [['birch', 2], ['snowpine', 1]], coast: null, mountain: 'snowpine' },
    paleo: { forest: [['fernTree', 3], ['cycad', 2]], meadow: [['cycad', 2], ['broad', 1]], coast: 'palm', mountain: 'fernTree' },
    element: { forest: [['broad', 2], ['crystal', 2]], meadow: [['crystal', 1], ['broad', 2]], coast: 'palm', mountain: 'pine' },
    zodiac: { forest: [['pine', 2], ['crystal', 2], ['broad', 1]], meadow: [['crystal', 2], ['broad', 1]], coast: null, mountain: 'pine' },
    flower: { forest: [['blossom', 3], ['broad', 1]], meadow: [['blossom', 2], ['broad', 1]], coast: 'palm', mountain: 'broad' }
  };
  const pick = (list, r) => { let s = 0; for (const [, w] of list) s += w; let t = r * s; for (const [k, w] of list) { if ((t -= w) <= 0) return k; } return list[0][0]; };

  /* ---------- 分布 ----------
     ctx.blocked(x, y, r):設施本體、門口走道、廣場(12-island.js 提供)。回傳每一種要放的位置 + 接觸陰影。 */
  function plan(ctx) {
    const { S, T, I } = ctx, fl = FLORA[I.seriesId] || FLORA.taiwan, dens = T.flora;
    const out = {}, ao = [], put = (k, it) => { (out[k] = out[k] || []).push(it); };
    const R = K().rngf(17 + Object.keys(FLORA).indexOf(I.seriesId) * 131);
    const cell = 1.05, L = ctx.L;
    for (let gy = -L; gy < L; gy += cell) for (let gx = -L; gx < L; gx += cell) {
      const x = gx + R() * cell, y = gy + R() * cell, rn = ctx.rnAt(x, y);
      if (rn > 1.04) continue;
      const h = ctx.H(x, y), forest = ctx.forest(x, y), pd = IslandWorld.pathDist(ctx, x, y), rd = ctx.riverD ? ctx.riverD(x, y) : 99;
      const slope = ctx.slope(x, y), coast = sstep(0.86, 0.97, rn), r1 = R(), r2 = R(), r3 = R();
      const cl = ctx.cliffAt(Math.atan2(y, x));
      if (rn > 0.985) {   // 海邊:礁石;懸崖外面立著幾根海蝕柱
        if (r1 < 0.05 * dens && h < 0.5 && h > -1.6 && pd > 1.1 && !ctx.blocked(x, y, 1.0) && Math.abs(x) > 2.2) put('bigRock', [x, y, h - 0.35, r2 * TAU, 0.6 + r3 * 0.9]);
        else if (cl > 0.5 && rn > 1.015 && rn < 1.1 && r1 > 1 - 0.035 * dens) put('stack', [x, y, h - 0.3, r2 * TAU, 0.9 + r3 * 0.7]);
        continue;
      }
      if (slope > 1.1 && h > -0.3 && r1 < (0.07 + 0.22 * cl) * Math.max(0.5, dens) && pd > 1.1 && rd > 2.4 && !ctx.blocked(x, y, 0.9)) { put('cliffRock', [x, y, h - 0.5, r2 * TAU, 0.8 + r3 * 0.9]); continue; }   // 懸崖、陡坡上的岩塊
      const free = (r, tall) => !ctx.blocked(x, y, r, tall) && pd > r * 0.8 && rd > 1.4 + r * 0.6;
      // 樹
      if (h > 0.7 && slope < 1.0 && r1 < (0.05 + 0.28 * forest + 0.05 * sstep(4, 6, h)) * dens && free(1.3, true)) {
        let kind;
        if (coast > 0.35 && fl.coast) kind = fl.coast;
        else if (h > 4.2) kind = fl.mountain;
        else kind = pick(forest > 0.4 ? fl.forest : fl.meadow, r2);
        if (coast > 0.6 && !fl.coast) continue;
        const s = 0.8 + r3 * 0.5 * (forest > 0.4 ? 1.2 : 1);
        put(kind, [x, y, h - 0.06, r2 * TAU, s]);
        ao.push({ x, y, r: 0.4 * s, f: 1.7 * s, k: 0.22 });
        continue;
      }
      if (h < 0.5) continue;
      // 灌木 / 開花灌木
      if (r1 < (0.05 + 0.12 * forest) * dens && free(0.85) && slope < 1.1) { put(R() < 0.3 ? 'flowerBush' : 'bush', [x, y, h - 0.04, r2 * TAU, 0.8 + r3 * 0.6]); ao.push({ x, y, r: 0.2, f: 0.9, k: 0.15 }); continue; }
      // 石頭
      if (r1 > 0.97 - 0.04 * sstep(0.7, 1.3, slope) && free(0.75)) { put('rock', [x, y, h - 0.08, r2 * TAU, 0.5 + r3 * 0.9]); continue; }
      // 枯木、蕨、蘑菇(林子裡)
      if (forest > 0.45 && r1 > 0.93 && free(0.85)) { put(r2 < 0.3 ? 'log' : r2 < 0.75 ? 'fern' : 'shroom', [x, y, h - 0.02, r3 * TAU, 0.8 + R() * 0.5]); continue; }
      // 草叢、野花(中高畫質)
      const lowOk = (xx, yy) => IslandWorld.pathDist(ctx, xx, yy) > 0.08 && !ctx.blocked(xx, yy, 0.12) && (!ctx.riverD || ctx.riverD(xx, yy) > 1.45);   // 草花:只長在路邊以外、不長進溪床與設施
      if (T.grass && slope < 1.0 && !ctx.blocked(x, y, 0.1) && pd > 0.15) {
        const nG = Math.round(T.grass * (1.2 + forest * 0.6)) + (r2 < 0.4 ? 1 : 0);
        for (let i = 0; i < nG; i++) { const xx = x + (R() - 0.5) * cell, yy = y + (R() - 0.5) * cell; if (!lowOk(xx, yy)) continue; put('grass', [xx, yy, ctx.H(xx, yy) - 0.02, R() * TAU, 0.8 + R() * 0.7]); }
        const patch = IslandWorld.vnoise(x * 0.25 + 30, y * 0.25 - 12);
        if (patch > 0.62 && forest < 0.5 && R() < 0.75) for (let i = 0; i < 2; i++) { const xx = x + (R() - 0.5) * cell, yy = y + (R() - 0.5) * cell; if (!lowOk(xx, yy)) continue; put('flower', [xx, yy, ctx.H(xx, yy) - 0.02, R() * TAU, 0.9 + R() * 0.5, 0, 0, (ctx.P.flowers || [0xff8fb0, 0xffd166, 0xb28cff, 0xffffff, 0xff9f5a])[Math.floor(patch * 37 + i) % 5]]); }
      }
    }
    return { out, ao };
  }

  /* ---------- 蓋出來 ---------- */
  const WIND = { broad: [0.035, 1.2], poplar: [0.03, 1.0], pine: [0.02, 1.2], snowpine: [0.02, 1.2], palm: [0.045, 1.6], bamboo: [0.04, 0.6], blossom: [0.035, 1.2], olive: [0.03, 1.0], mush: [0, 0], coral: [0.02, 0.4], crystal: [0, 0], cycad: [0.04, 1.2], fernTree: [0.04, 1.8], birch: [0.035, 1.4],
    cliffRock: [0, 0], stack: [0, 0], bush: [0.05, 0.2], flowerBush: [0.05, 0.2], grass: [0.9, 0.0], flower: [0.6, 0.05], fern: [0.15, 0.1], shroom: [0, 0], rock: [0, 0], bigRock: [0, 0], log: [0, 0], reed: [0.25, 0.1] };
  function build(ctx, pl) {
    const { I, T, P } = ctx;
    const pal = Object.assign({ leafA: P.crownA, leafB: P.crownB, needleA: P.crownA, needleB: P.crownB, bark: 0x6e5038 }, P);
    let calls = 0;
    for (const [kind, list] of Object.entries(pl.out)) {
      if (!list.length) continue;
      const variants = ['grass', 'flower', 'reed'].includes(kind) ? 3 : 2;
      for (let v = 0; v < variants; v++) {
        const sub = list.filter((_, i) => i % variants === v); if (!sub.length) continue;
        let geo;
        if (kind === 'snowpine') geo = DEFS.pine(v, pal, true);
        else if (DEFS[kind]) geo = DEFS[kind](v, pal);
        else geo = SMALL[kind](v, pal);
        if (!geo) continue;
        const wind = T.id !== 'low' && WIND[kind] && WIND[kind][0] ? WIND[kind] : null;
        const thin = ['palm', 'cycad', 'fernTree', 'fern', 'bamboo'].includes(kind);
        const many = ['grass', 'flower'].includes(kind);
        const im = IslandWorld.inst(ctx, geo, sub, 0xffffff, { wind, side: thin ? THREE.DoubleSide : undefined, flat: ['rock', 'bigRock', 'crystal', 'cliffRock', 'stack'].includes(kind), grain: kind === 'grass' ? 0 : 0.12, scale: 3, rough: kind === 'crystal' ? 0.35 : 0.9 }, many ? 0.12 : 0.08, many ? 18 : 0);
        if (im) ctx.I.world.children.forEach(o => { if (o.isInstancedMesh && !o.name) { o.name = 'flora-' + kind; if (['grass', 'flower', 'shroom'].includes(kind)) o.castShadow = false; } });
        if (im) calls++;
        if (!['grass', 'flower', 'reed'].includes(kind)) I.disposables.push(geo);
      }
    }
    return calls;
  }
  /* 溪邊的蘆葦(IslandWorld.buildRiver 叫) */
  function reeds(ctx, list) { for (let v = 0; v < 2; v++) { const sub = list.filter((_, i) => i % 2 === v); if (sub.length) IslandWorld.inst(ctx, SMALL.reed(v), sub, 0xffffff, { wind: ctx.T.id !== 'low' ? WIND.reed : null, grain: 0 }, 0.1); } }

  return { plan, build, reeds, DEFS, SMALL, FLORA, frond };
})();
