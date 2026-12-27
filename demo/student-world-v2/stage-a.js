/* ============================================
   方案 A:3D 建築內部(高沉浸)
   ────────────────────────────────────────────
   每棟建築走進去是一個 3D 室內場景(和島用同一套 three.js、同一套材質與色彩:IslandKit)。
   可以點的東西就是場景裡的物件:卷軸浮在學習塔的書架間、徽章掛在展示館的牆上、
   果實放在店裡的架子上、家具在工作台上轉、守護獸站在頒獎台上、傳送門在公會大廳裡。
   物件上方有名牌(HTML,跟著鏡頭投影),鍵盤和螢幕閱讀器也點得到。
   效能:一個 renderer 重複用、像素比最多 1.5、不開即時影子、一個場景約 60~150 個 draw call。
============================================ */
const StageA = (() => {
  let T, R = null, root = null, labels = null, scene = null, cam = null, raf = 0, picks = [], onPick = null, sceneId = '', sel = null, tick = null, t0 = 0;
  const { esc } = UI, lin = h => IslandKit.lin(h), ray = () => new THREE.Raycaster();
  const loader = () => new THREE.TextureLoader();
  const tex = {}, getTex = src => { if (!tex[src]) { const t = loader().load(src, () => draw()); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; tex[src] = t; } return tex[src]; };
  const std = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: lin(c), roughness: 0.8, metalness: 0, flatShading: !!o.flat }, o.m || {}));
  const glow = (c, op = 1) => new THREE.MeshBasicMaterial({ color: lin(c), transparent: op < 1, opacity: op, toneMapped: false });
  const box = (w, h, d, c, o) => new THREE.Mesh(IslandKit.G ? new THREE.BoxGeometry(w, h, d) : new THREE.BoxGeometry(w, h, d), std(c, o));
  const cyl = (r1, r2, h, n, c, o) => new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, n), std(c, o));
  const PS = (m, x, y, z) => { m.position.set(x, y, z); return m; }, RS = (m, x, y, z) => { m.rotation.set(x, y, z); return m; };
  const at = (m, x, y, z, ry = 0) => { m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); return m; };
  /* 守護獸、別人的守護獸:插畫做成看板(永遠面向鏡頭) */
  const sprite = (src, h) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: getTex(src), transparent: true })); m.scale.set(h, h, 1); return m; };
  const canvasTex = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t; };
  function draw() { if (R && scene && cam) { R.render(scene, cam); posLabels(); } }

  /* ---------- 共用:房間殼(牆、地板、燈) ---------- */
  function shell({ wall = 0x6b5848, floor = 0x7a5233, r = 9, h = 7, round = false, sky = 0x2a3440 } = {}) {
    scene.background = lin(sky); scene.fog = new THREE.Fog(lin(sky), 18, 40);
    const hemi = new THREE.HemisphereLight(lin(0xfff0d8), lin(0x3a2a20), 0.75); scene.add(hemi);
    const key = new THREE.DirectionalLight(lin(0xffe2b0), 0.9); key.position.set(4, 10, 6); scene.add(key);
    const warm = new THREE.PointLight(lin(0xffb860), 1.2, 22, 2); warm.position.set(0, h * 0.75, 1); scene.add(warm);
    const fl = round ? new THREE.Mesh(new THREE.CircleGeometry(r, 48), std(floor)) : new THREE.Mesh(new THREE.PlaneGeometry(r * 2.4, r * 2), std(floor));
    fl.rotation.x = -Math.PI / 2; scene.add(fl);
    // 木地板紋路
    for (let i = -6; i <= 6; i++) { const b = box(0.04, 0.012, r * 2, 0x4a3020); at(b, i * 1.1, 0.006, 0); }
    if (round) { const w = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 48, 1, true), std(wall, { m: { side: THREE.BackSide, roughness: 0.95 } })); w.position.y = h / 2; scene.add(w);
      for (let i = 0; i < 6; i++) { const ring = new THREE.Mesh(new THREE.TorusGeometry(r - 0.05, 0.06, 6, 64), std(0x4a3a30)); ring.rotation.x = Math.PI / 2; ring.position.y = 0.9 + i * 1.1; scene.add(ring); } }
    else { const back = box(r * 2.4, h, 0.3, wall); at(back, 0, h / 2, -r * 0.62); const l = box(0.3, h, r * 2, wall); at(l, -r * 1.2, h / 2, 0); const rr = box(0.3, h, r * 2, wall); at(rr, r * 1.2, h / 2, 0);
      for (let i = -5; i <= 5; i++) at(box(0.18, h, 0.36, 0x3a2418), i * 2.1, h / 2, -r * 0.6); at(box(r * 2.4, 0.4, 0.5, 0x4a2c18), 0, h - 0.2, -r * 0.6); }
  }
  const bookshelf = (x, z, ry, w = 2.4, h = 3.2) => { const g = new THREE.Group(); g.add(PS(box(w, h, 0.5, 0x4a2c18), 0, h / 2, 0));
    const C = [0x8a3b2e, 0x2e5a7a, 0xc9a24a, 0x3f6b3a, 0x6b3f7a, 0xa85a2a]; for (let r = 0; r < 4; r++) { let x0 = -w / 2 + 0.12; while (x0 < w / 2 - 0.2) { const bw = 0.08 + Math.random() * 0.1, bh = 0.45 + Math.random() * 0.25, b = box(bw, bh, 0.36, C[Math.floor(Math.random() * C.length)]); b.position.set(x0 + bw / 2, 0.25 + r * 0.78 + bh / 2, 0.08); g.add(b); x0 += bw + 0.02; } }
    g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g); return g; };
  const lantern = (x, y, z) => { at(cyl(0.18, 0.22, 0.4, 8, 0x3a2a20), x, y, z); at(new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 8), glow(0xffd890)), x, y, z); const p = new THREE.PointLight(lin(0xffc070), 0.6, 6, 2); p.position.set(x, y, z); scene.add(p); };
  /* 可以點的東西:登記位置、名牌、被點到時的反應 */
  function pickable(obj, id, label, opt = {}) { obj.traverse(o => { if (o.isMesh || o.isSprite) o.userData.pick = id; }); picks.push({ id, obj, label, y: opt.y || 1.2, state: opt.state || '', base: obj.position.clone(), bob: opt.bob }); }

  /* ---------- 各建築的室內 ---------- */
  const BUILD = {
    quiz(spots) {
      shell({ wall: 0x5a5060, floor: 0x6b4a30, r: 9, h: 9, round: true, sky: 0x1f1a2b });
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + 0.2; if (Math.abs(Math.sin(a)) < 0.3 && Math.cos(a) > 0) continue; bookshelf(Math.sin(a) * 8.3, Math.cos(a) * 8.3, a + Math.PI); }
      for (let i = 0; i < 4; i++) { const a = -0.9 + i * 0.6 + Math.PI, w = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 3), glow(0x8fd0ff, 0.9)); w.position.set(Math.sin(a) * 8.9, 5.4, Math.cos(a) * 8.9); w.lookAt(0, 5.4, 0); scene.add(w); }
      at(cyl(0.9, 1.2, 1.2, 8, 0x6b4a30), 0, 0.6, -1.5); at(cyl(1.3, 1.3, 0.12, 8, 0x8a6038), 0, 1.25, -1.5);
      const rune = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.04, 6, 64), glow(0xffe08a)); rune.rotation.x = Math.PI / 2; rune.position.set(0, 2.2, -1.5); scene.add(rune);
      const rune2 = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.03, 6, 48), glow(0x9af0ff)); rune2.rotation.x = Math.PI / 2; rune2.position.set(0, 2.6, -1.5); scene.add(rune2);
      const book = box(1.0, 0.1, 0.7, 0xf4e4c4); at(book, 0, 1.36, -1.5);
      tick = t => { rune.rotation.z = t * 0.4; rune2.rotation.z = -t * 0.6; };
      spots.forEach((s, k) => {   // 卷軸浮在半空,待作答的那一份發亮
        const a = (k - (spots.length - 1) / 2) * 0.75, g = new THREE.Group();
        g.add(RS(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.3, 12), std(0xc99a5a)), 0, 0, Math.PI / 2));
        const paper = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.3), std(0xfbecc6, { m: { side: THREE.DoubleSide, roughness: 0.95 } })); paper.position.y = -0.7; g.add(paper);
        if (s.state === 'hot') g.add(PS(new THREE.Mesh(new THREE.SphereGeometry(0.9, 16, 12), glow(0xffd66b, 0.18)), 0, -0.6, 0));
        g.position.set(Math.sin(a) * 4.2, 3.7, -1.5 + Math.cos(a) * 4.2); g.lookAt(0, 3.7, 8); scene.add(g);
        pickable(g, s.id, s.label, { y: 0.6, state: s.state, bob: k });
      });
      setCam([0, 3.6, 8.5], [0, 3.2, -1.5]);
    },
    logic(spots) {
      shell({ wall: 0x3a4a52, floor: 0x5a4430, r: 10, h: 8, sky: 0x223038 });
      const C = [[0xbfe3a0, 0x8cc070], [0x7fbf6a, 0x4f8a3e], [0x9fc3b8, 0x6a9a8e], [0xe8d9a0, 0x7cc9d0], [0xc8d4e0, 0x8a9ab0]];
      const table = box(15, 0.4, 7, 0x6b4128); at(table, 0, 1.0, 0);
      const X = k => -6 + k * 3;
      Screens.STG.forEach((s, k) => {   // 五塊地形:學園的房子、淺山的樹、霧林的溪與霧、海岸的水、高山的雪峰與雲
        const base = box(2.9, 0.3 + k * 0.18, 6.4, C[k][0], { flat: true }); at(base, X(k), 1.35 + k * 0.09, 0);
        const top = 1.5 + k * 0.18;
        for (let i = 0; i < 6; i++) { const x = X(k) + (Math.random() - 0.5) * 2.2, z = (Math.random() - 0.5) * 5.4;
          if (k === 0) { at(box(0.36, 0.3, 0.3, 0xf4ead6), x, top + 0.15, z); const r = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.3, 4), std(0xc8503a, { flat: true })); r.rotation.y = Math.PI / 4; at(r, x, top + 0.45, z); }
          else if (k === 1) { at(cyl(0.04, 0.05, 0.3, 5, 0x6b4128), x, top + 0.15, z); at(new THREE.Mesh(new THREE.IcosahedronGeometry(0.28, 0), std(C[k][1], { flat: true })), x, top + 0.45, z); }
          else if (k === 2) at(new THREE.Mesh(new THREE.SphereGeometry(0.4, 10, 6), glow(0xffffff, 0.35)), x, top + 0.3, z);
          else if (k === 3) { const w = new THREE.Mesh(new THREE.CircleGeometry(0.5, 16), std(0x3aa0c0, { m: { roughness: 0.2 } })); w.rotation.x = -Math.PI / 2; at(w, x, top + 0.01, z); }
          else { at(new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.9, 5), std(C[k][1], { flat: true })), x, top + 0.45, z); at(new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.3, 5), std(0xffffff, { flat: true })), x, top + 0.78, z); }
        }
        const lbl = canvasTex(256, 64, c => { c.fillStyle = '#4a2e18'; c.font = '700 40px Huninn, sans-serif'; c.textAlign = 'center'; c.fillText(Screens.STG_NAME[s], 128, 46); });
        const p = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.55), new THREE.MeshBasicMaterial({ map: lbl, transparent: true })); p.position.set(X(k), top + 0.04, 3.0); p.rotation.x = -Math.PI / 2; scene.add(p);
      });
      // 35 位夥伴:每一塊地上排成兩列的石頭,金色 = 認識了、藍綠 = 進行中
      const per = {}; spots.forEach(s => (per[s.stage] = per[s.stage] || []).push(s));
      Object.entries(per).forEach(([st, L]) => { const k = Screens.STG.indexOf(st), top = 1.5 + k * 0.18; L.forEach((s, i) => {
        const row = Math.floor(i / 2), col = i % 2, x = X(k) + (col ? 0.55 : -0.55), z = -2.4 + row * (4.6 / Math.max(1, Math.ceil(L.length / 2) - 1 || 1));
        const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.3, 8), std(s.state === 'done' ? 0xf2c14e : s.state === 'part' ? 0x1b8d8a : 0x8a948c, { m: { metalness: s.state === 'done' ? 0.4 : 0, roughness: 0.5 } })));
        if (s.state === 'done') g.add(PS(new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 8), glow(0xffe08a, 0.2)), 0, 0.2, 0));
        g.position.set(x, top + 0.15, z); scene.add(g); pickable(g, s.id, s.label, { y: 0.45, state: s.state }); if (s.cur) picks[picks.length - 1].cur = true;
        if (s.cur) { const p = sprite(petImg(Mock.me.pet, Mock.stage()), 1.1); p.position.set(x + 0.45, top + 0.7, z); scene.add(p); }
      }); });
      setCam([0, 14.5, 13.5], [0, 1.0, 0.6]);
    },
    achieve(spots) {
      shell({ wall: 0x6e2a32, floor: 0x7a5233, r: 9, h: 7, sky: 0x2a1a16 });
      for (let i = -1; i <= 1; i++) { const sp = new THREE.SpotLight(lin(0xfff0c8), 1.1, 18, 0.5, 0.6); sp.position.set(i * 4, 6.6, 2); sp.target.position.set(i * 4, 3, -5.6); scene.add(sp, sp.target); }
      const cols = Math.min(6, Math.ceil(Math.sqrt(spots.length * 2))), rows = Math.ceil(spots.length / cols);
      spots.forEach((s, k) => {   // 圓形徽章掛在牆上,外圈顏色是等級;沒拿到的是暗的剪影
        const c = k % cols, r = Math.floor(k / cols), x = (c - (cols - 1) / 2) * 1.7, y = 4.6 - (r - (rows - 1) / 2) * 1.6 - 0.8;
        const ring = [0, 0xc8844a, 0xd8dde6, 0xf2c14e, 0x8ad8ff, 0xff8ad8][s.tier] || 0xc8844a, g = new THREE.Group();
        g.add(new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.09, 10, 40), std(ring, { m: { metalness: 0.7, roughness: 0.35 } })));
        const fc = s.state === 'lock' ? new THREE.MeshStandardMaterial({ color: lin(0x2a2228), roughness: 0.9 }) : new THREE.MeshStandardMaterial({ map: DEMO_DATA.schoolBadges.some(b => b.id === s.id) ? getTex(`${ART}badges/badge-${s.id}.webp`) : canvasTex(128, 128, cx => { cx.fillStyle = '#f6e7c4'; cx.fillRect(0, 0, 128, 128); cx.font = '72px serif'; cx.textAlign = 'center'; cx.fillText(s.b.icon, 64, 92); }), roughness: 0.7 });
        g.add(new THREE.Mesh(new THREE.CircleGeometry(0.58, 40), fc));
        if (s.state === 'lock') { const q = canvasTex(128, 128, cx => { cx.fillStyle = '#9a8a90'; cx.font = '700 80px Huninn, sans-serif'; cx.textAlign = 'center'; cx.fillText('?', 64, 94); }); g.add(PS(new THREE.Mesh(new THREE.CircleGeometry(0.5, 30), new THREE.MeshBasicMaterial({ map: q, transparent: true })), 0, 0, 0.01)); }
        if (s.tier >= 4 && s.state !== 'lock') g.add(PS(new THREE.Mesh(new THREE.RingGeometry(0.7, 0.95, 40), glow(ring, 0.35)), 0, 0, -0.02));
        g.position.set(x, y, -5.4); scene.add(g); pickable(g, s.id, s.label, { y: 0.85, state: s.state === 'lock' ? 'lock' : 'done' });
      });
      // 展示櫃(徽章牆上掛的那 6 個,放在玻璃櫃裡)
      Mock.wall.forEach((id, k) => { const x = -6 + k * 2.4; at(box(1.2, 1.1, 1.2, 0x4a2c18), x, 0.55, 2.6); const gl = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.0, 1.1), new THREE.MeshStandardMaterial({ color: lin(0xcfefff), transparent: true, opacity: 0.18, roughness: 0.05 })); at(gl, x, 1.6, 2.6);
        const b = DEMO_DATA.schoolBadges.find(x => x.id === id); if (b) { const m = new THREE.Mesh(new THREE.CircleGeometry(0.35, 30), new THREE.MeshStandardMaterial({ map: getTex(`${ART}badges/badge-${id}.webp`) })); at(m, x, 1.6, 2.6); m.userData.spin = true; } });
      tick = t => scene.traverse(o => { if (o.userData.spin) o.rotation.y = t; });
      setCam([0, 3.4, 9], [0, 3.6, -5]);
    },
    fruit(spots) {
      shell({ wall: 0x2f4a46, floor: 0x6b4a30, r: 9, h: 7, sky: 0x18282a });
      for (let r = 0; r < 3; r++) at(box(14, 0.16, 1.2, 0x8a5a34), 0, 1.6 + r * 1.6, -5);
      at(box(8, 1.1, 1.4, 0x9a6338), 0, 0.55, 1.5); at(box(8.4, 0.12, 1.7, 0x5a3520), 0, 1.15, 1.5);
      spots.forEach((s, k) => {   // 果實:發光的玻璃球裡是技能圖示
        const r = Math.floor(k / 6), c = k % 6, x = (c - 2.5) * 2.2, y = 2.15 + r * 1.6;
        const g = new THREE.Group(); const glass = new THREE.Mesh(new THREE.SphereGeometry(0.5, 20, 14), new THREE.MeshStandardMaterial({ color: lin(0xdffff6), transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.1, depthWrite: false })); glass.renderOrder = 2; g.add(glass);
        const ic2 = new THREE.Sprite(new THREE.SpriteMaterial({ map: getTex(s.img), transparent: true, depthWrite: false })); ic2.scale.set(0.78, 0.78, 1); ic2.renderOrder = 3; ic2.position.z = 0.05; g.add(ic2);
        g.add(PS(new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.4, 0.12, 16), std(0xc9a24a, { m: { metalness: 0.6, roughness: 0.4 } })), 0, -0.5, 0));
        if (s.state === 'done') g.add(RS(new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.03, 6, 32), glow(0x7aff9a)), Math.PI / 2, 0, 0));
        g.position.set(x, y, -4.8); scene.add(g); pickable(g, s.id, s.label + (s.state === 'done' ? '(已擁有)' : ''), { y: 0.62, state: s.state, bob: k });
      });
      const p = sprite(petImg(Mock.me.pet, Mock.stage()), 1.6); p.position.set(3.2, 1.95, 1.6); scene.add(p);
      lantern(-4, 4.8, 0); lantern(4, 4.8, 0);
      setCam([0, 3.6, 8.6], [0, 2.8, -4]);
    },
    room(spots) {
      shell({ wall: 0xe9d3a8, floor: 0xa8794a, r: 9, h: 7, sky: 0x3a2a20 });
      at(box(5, 0.2, 2.2, 0x8a5a34), -3, 1.2, -1); for (const x of [-5.2, -0.8]) for (const z of [-1.9, -0.1]) at(box(0.2, 1.2, 0.2, 0x5a3520), x, 0.6, z);
      const turn = cyl(0.9, 1.0, 0.16, 24, 0x6b4128); at(turn, -3, 1.38, -1);
      const MK = id => { const g = new THREE.Group(), add = (m, x, y, z) => { m.position.set(x, y, z); g.add(m); };   // 家具的簡單 3D 版(正式版是 Blender 模型)
        if (id === 'bed') { add(box(1.4, 0.3, 0.9, 0x8a6ad8), 0, 0.15, 0); add(box(0.5, 0.18, 0.7, 0xffffff), -0.4, 0.38, 0); }
        else if (id === 'lamp') { add(cyl(0.05, 0.05, 1.4, 8, 0x5a3520), 0, 0.7, 0); add(new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.4, 16, 1, true), glow(0xffe08a)), 0, 1.45, 0); }
        else if (id === 'shelf') { add(box(1.0, 1.4, 0.4, 0x8a5a34), 0, 0.7, 0); add(box(0.8, 0.3, 0.3, 0x2e5a7a), 0, 0.95, 0.05); add(box(0.8, 0.3, 0.3, 0xc9a24a), 0, 0.45, 0.05); }
        else if (id === 'plant') { add(cyl(0.25, 0.2, 0.35, 12, 0xc8703a), 0, 0.18, 0); add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.4, 0), std(0x4f8a3e, { flat: true })), 0, 0.65, 0); }
        else if (id === 'rug') { add(cyl(0.8, 0.8, 0.04, 24, 0xd9576b), 0, 0.02, 0); add(cyl(0.5, 0.5, 0.05, 24, 0xf2c14e), 0, 0.03, 0); }
        else if (id === 'ball') add(new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), std(0xd9576b)), 0, 0.3, 0);
        else if (id === 'toybox') { add(box(0.9, 0.55, 0.6, 0xf2c14e), 0, 0.28, 0); add(box(0.95, 0.1, 0.65, 0xd9576b), 0, 0.6, 0); }
        else if (id === 'bowl' || id === 'water') add(cyl(0.35, 0.25, 0.18, 16, id === 'bowl' ? 0x3aa0c0 : 0x6aa8d8), 0, 0.09, 0);
        else { add(box(1.2, 0.8, 0.1, { forest: 0x7a5a3a, sakura: 0xf4e4d0, ocean: 0x2a7a9a, night: 0x1a1a3a }[id] || 0x999999), 0, 0.5, 0); }
        return g; };
      this._mk = MK;
      // 型錄:每一件放在後面的架子上
      spots.forEach((s, k) => { const r = Math.floor(k / 7), c = k % 7, x = (c - 3) * 1.9 + 3, y = 0.2 + r * 2.0; at(box(1.6, 0.12, 1.0, 0x7a4a2a), x, y + 0.9, -5.2); const m = MK(s.id); m.scale.setScalar(0.7); m.position.set(x, y + 0.96, -5.2); scene.add(m); pickable(m, s.id, s.label + (s.state === 'done' ? '(已擁有)' : ''), { y: 1.0, state: s.state }); });
      // 右邊的小房間:已經有的家具擺在裡面
      at(box(4.4, 0.12, 4.4, 0xc99b66), 4.2, 0.06, 0.8); at(box(4.4, 2.6, 0.12, 0xf6e9cf), 4.2, 1.3, -1.4); at(box(0.12, 2.6, 4.4, 0xf6e9cf), 2.0, 1.3, 0.8);
      [...Mock.ownedRoom].filter(i => !['forest', 'sakura', 'ocean', 'night'].includes(i)).forEach((id, k) => { const m = MK(id); m.position.set(3.0 + (k % 3) * 1.2, 0.12, -0.6 + Math.floor(k / 3) * 1.3); m.scale.setScalar(0.8); scene.add(m); });
      const p = sprite(petImg(Mock.me.pet, Mock.stage()), 1.3); p.position.set(4.8, 0.75, 1.8); scene.add(p);
      tick = t => { if (this._show) this._show.rotation.y = t * 0.8; };
      setCam([0, 4.4, 9], [0.5, 1.6, -1.6]);
    },
    rank(spots) {
      shell({ wall: 0x6a5ab8, floor: 0xa89880, r: 10, h: 9, sky: 0x2a2048 });
      const H = { 1: 1.6, 2: 1.15, 3: 0.8 }, X = { 1: 0, 2: -2.2, 3: 2.2 }, C = { 1: 0xf2c14e, 2: 0xd8dde6, 3: 0xc8844a };
      spots.forEach(s => { const r = Math.min(3, s.rank), x = X[[1, 2, 3][spots.indexOf(s)]] ?? X[r]; const hh = H[[1, 2, 3][spots.indexOf(s)]];
        const blk = box(2.0, hh, 1.8, C[[1, 2, 3][spots.indexOf(s)]], { m: { metalness: 0.3, roughness: 0.5 } }); at(blk, x, hh / 2, 0);
        const num = canvasTex(128, 128, c => { c.fillStyle = '#fff'; c.font = '700 96px Huninn, sans-serif'; c.textAlign = 'center'; c.fillText(String(s.rank), 64, 100); });
        at(new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.8), new THREE.MeshBasicMaterial({ map: num, transparent: true })), x, hh / 2, 0.91);
        const p = sprite(s.img, 1.9); p.position.set(x, hh + 0.95, 0); scene.add(p); pickable(p, s.id, `${s.label}${s.me ? '(我)' : ''} · ${s.score}`, { y: 1.1, state: s.me ? 'hot' : '' }); });
      // 彩帶、旗子、紙花
      for (let i = 0; i < 12; i++) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.4, 1.4, 3), glow([0xd9576b, 0xf2c14e, 0x1b8d8a][i % 3])); f.rotation.x = Math.PI; f.position.set(-9 + i * 1.65, 7.6, -5); scene.add(f); }
      const conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.12, 0.2), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, toneMapped: false }), 140), M = new THREE.Matrix4(), cols = [0xd9576b, 0xf2c14e, 0x3cc4b8, 0xffffff];
      const cp = Array.from({ length: 140 }, () => [(Math.random() - 0.5) * 12, Math.random() * 8, (Math.random() - 0.5) * 6, Math.random() * 6]);
      cp.forEach((p, i) => conf.setColorAt(i, lin(cols[i % 4]))); scene.add(conf);
      tick = t => { cp.forEach((p, i) => { const y = ((p[1] - t * 0.8) % 8 + 8) % 8 + 0.5; M.makeRotationFromEuler(new THREE.Euler(t * 2 + p[3], t + p[3], 0)); M.setPosition(p[0] + Math.sin(t + p[3]) * 0.3, y, p[2]); conf.setMatrixAt(i, M); }); conf.instanceMatrix.needsUpdate = true; };
      setCam([0, 3.0, 9], [0, 2.0, 0]);
    },
    arcade(spots) {
      shell({ wall: 0x3a2a48, floor: 0x4a3a30, r: 10, h: 8, sky: 0x140f1c });
      spots.forEach((s, k) => {   // 傳送門:石拱 + 旋轉的光
        const x = (k - 1) * 4.2, g = new THREE.Group();
        const arch = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.28, 10, 32, Math.PI), std(0x7a6a5a, { flat: true })); arch.position.y = 2.4; g.add(arch);
        for (const sx of [-1.4, 1.4]) { const p = box(0.56, 2.4, 0.56, 0x6a5a4a, { flat: true }); p.position.set(sx, 1.2, 0); g.add(p); }
        const sh = new THREE.ShaderMaterial({ uniforms: { t: IslandKit.U.time, c1: { value: lin(parseInt(s.c1.slice(1), 16)) }, c2: { value: lin(parseInt(s.c2.slice(1), 16)) }, off: { value: s.state === 'lock' ? 1 : 0 } }, transparent: true, toneMapped: false,
          vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
          fragmentShader: 'uniform float t,off;uniform vec3 c1,c2;varying vec2 vU;void main(){vec2 p=vU-.5;float r=length(p),a=atan(p.y,p.x);float s=sin(a*5.+r*18.-t*3.)*.5+.5;vec3 c=mix(c1,c2,s);c=mix(c,vec3(.35),off);float al=smoothstep(.5,.3,r);gl_FragColor=vec4(c+vec3(1.)*smoothstep(.25,0.,r)*.6*(1.-off),al*.92);}' });
        const disc = new THREE.Mesh(new THREE.CircleGeometry(1.15, 40), sh); disc.position.y = 2.2; g.add(disc);
        const lt = new THREE.PointLight(lin(parseInt(s.c1.slice(1), 16)), s.state === 'lock' ? 0 : 1.4, 7, 2); lt.position.set(0, 2.2, 1); g.add(lt);
        g.position.set(x, 0, -3); scene.add(g); pickable(g, s.id, s.label + (s.state === 'lock' ? '(維護中)' : ''), { y: 4.4, state: s.state });
      });
      lantern(-6, 5, -3); lantern(6, 5, -3);
      const p = sprite(petImg(Mock.me.pet, Mock.stage()), 1.5); p.position.set(0, 0.75, 2.5); scene.add(p);
      setCam([0, 3.0, 9.5], [0, 2.3, -3]);
    },
    help(spots) {
      shell({ wall: 0x8fd4f0, floor: 0x8a5a34, r: 10, h: 9, sky: 0x8fd4f0 });
      const sea = new THREE.Mesh(new THREE.PlaneGeometry(60, 30), std(0x2a9ab8, { m: { roughness: 0.25, metalness: 0.1 } })); sea.rotation.x = -Math.PI / 2; sea.position.set(0, -0.2, -14); scene.add(sea);
      const board = box(8, 4.4, 0.3, 0x8a5a34); at(board, -1, 2.8, -4); at(box(7.6, 4.0, 0.1, 0xc99a62), -1, 2.8, -3.8);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(5.2, 1.2, 4), std(0xc8503a, { flat: true })); roof.rotation.y = Math.PI / 4; roof.scale.z = 0.3; at(roof, -1, 5.5, -4);
      spots.forEach((s, k) => {   // 公告:便條紙,上面寫版本號
        const t = canvasTex(256, 192, c => { c.fillStyle = '#fffbe9'; c.fillRect(0, 0, 256, 192); c.fillStyle = '#d9576b'; c.beginPath(); c.arc(128, 16, 10, 0, 7); c.fill(); c.fillStyle = '#2b2118'; c.font = '700 40px Huninn, sans-serif'; c.textAlign = 'center'; c.fillText(s.label, 128, 92); c.font = '24px sans-serif'; c.fillStyle = '#7a6650'; c.fillText(k === 0 ? '最新' : '更新', 128, 140); });
        const m = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.2), new THREE.MeshStandardMaterial({ map: t })); m.position.set(-4.2 + (k % 3) * 2.2, 3.6 - Math.floor(k / 3) * 1.6, -3.7); m.rotation.z = (k % 2 ? 1 : -1) * 0.05; scene.add(m);
        pickable(m, s.id, '版本 ' + s.label, { y: 0.8, state: s.state });
      });
      const lh = cyl(0.6, 0.8, 5, 12, 0xf4f0e8); at(lh, 7, 2.5, -8); at(cyl(0.62, 0.62, 0.6, 12, 0xd9576b), 7, 2.0, -8); at(new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 8), glow(0xffe08a)), 7, 5.3, -8);
      setCam([0, 3.0, 8.5], [-0.5, 2.8, -4]);
    },
    war(spots) {
      shell({ wall: 0x5a3a14, floor: 0x4a3010, r: 11, h: 9, round: true, sky: 0x1a1006 });
      const hexR = 0.98, X = t => hexR * Math.sqrt(3) * (t.q + t.r / 2), Z = t => hexR * 1.5 * t.r;
      at(cyl(7.6, 8, 0.5, 6, 0x6b4a1e, { flat: true }), 0, 0.25, 0, Math.PI / 6);
      spots.forEach(t => {   // 每一格是一個六角柱:顏色是哪一組的,高度是有沒有人佔
        const g = new THREE.Group(), own = t.color != null, h = own ? (t.base ? 0.9 : 0.55) : 0.3;
        const m = new THREE.Mesh(new THREE.CylinderGeometry(hexR * 0.93, hexR * 0.97, h, 6), std(own ? parseInt(t.color.slice(1), 16) : 0xc9b48a, { flat: true, m: { roughness: 0.6 } }));
        m.position.y = h / 2; m.rotation.y = Math.PI / 6; g.add(m);
        if (t.state === 'hot') { const ring = new THREE.Mesh(new THREE.TorusGeometry(hexR * 0.86, 0.05, 6, 6), glow(0xffe27a)); ring.rotation.set(Math.PI / 2, 0, Math.PI / 6); ring.position.y = h + 0.03; ring.userData.pulse = true; g.add(ring); }
        if (t.base) { g.add(PS(cyl(0.05, 0.05, 1.4, 6, 0x3a2a10), 0, h + 0.7, 0)); const f = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.4), new THREE.MeshStandardMaterial({ color: lin(parseInt(t.color.slice(1), 16)), side: THREE.DoubleSide })); f.position.set(0.3, h + 1.2, 0); g.add(f); }
        if (t.prog) { const tx = canvasTex(128, 64, c => { c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.roundRect(4, 4, 120, 56, 16); c.fill(); c.fillStyle = '#3a2a10'; c.font = '700 40px Huninn, sans-serif'; c.textAlign = 'center'; c.fillText(t.prog + '/3', 64, 46); });
          const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, depthTest: false })); sp.scale.set(0.9, 0.45, 1); sp.position.y = h + 0.4; sp.renderOrder = 5; g.add(sp); }
        g.position.set(X(t), 0.5, Z(t)); scene.add(g); pickable(g, t.id, t.label, { y: h + 0.6, state: t.state });
      });
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; lantern(Math.sin(a) * 9.5, 5, Math.cos(a) * 9.5); }
      const p = sprite(petImg(Mock.me.pet, Mock.stage()), 1.3); const mine = spots.find(t => t.base && t.owner === Mock.war.my); if (mine) { p.position.set(X(mine), 2.2, Z(mine)); scene.add(p); }
      tick = t => scene.traverse(o => { if (o.userData.pulse) o.material.opacity = 0.6 + Math.sin(t * 4) * 0.4, o.material.transparent = true; });
      setCam([0, 15.5, 11.5], [0, 0.3, 0.8]);
    },
    homework(spots) {
      shell({ wall: 0xa9cdb6, floor: 0x7a5a3a, r: 9, h: 7, sky: 0x24302a });
      at(box(8.6, 4.8, 0.3, 0x6b4128), -0.6, 3.4, -5.2); at(box(8.1, 4.3, 0.12, 0xc9925a, { m: { roughness: 1 } }), -0.6, 3.4, -5.02);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(5.6, 1.1, 4), std(0xc8503a, { flat: true })); roof.rotation.y = Math.PI / 4; roof.scale.z = 0.25; at(roof, -0.6, 6.3, -5.2);
      spots.forEach((s, k) => {   // 每份作業是一張釘在軟木板上的紙,已交的蓋綠色章
        const t = canvasTex(256, 320, c => { c.fillStyle = '#fffbe9'; c.fillRect(0, 0, 256, 320); c.fillStyle = '#d9576b'; c.beginPath(); c.arc(128, 18, 12, 0, 7); c.fill();
          c.fillStyle = '#2b2118'; c.font = '700 30px Huninn, sans-serif'; c.textAlign = 'center'; const L = s.label.length > 7 ? [s.label.slice(0, 7), s.label.slice(7)] : [s.label]; L.forEach((l, i) => c.fillText(l, 128, 90 + i * 40));
          c.strokeStyle = '#cdbf9f'; c.lineWidth = 3; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(30, 180 + i * 28); c.lineTo(226, 180 + i * 28); c.stroke(); }
          c.save(); c.translate(180, 270); c.rotate(-0.25); c.strokeStyle = s.state === 'done' ? '#2f8a4a' : s.tag === '已逾期' ? '#b8443a' : '#c98a12'; c.fillStyle = c.strokeStyle; c.lineWidth = 6; c.beginPath(); c.arc(0, 0, 42, 0, 7); c.stroke(); c.font = '700 26px Huninn, sans-serif'; c.textAlign = 'center'; c.fillText(s.tag, 0, 9); c.restore(); });
        const m = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 2.1), new THREE.MeshStandardMaterial({ map: t })); m.position.set(-3.4 + k * 2.6, 3.3, -4.92); m.rotation.z = (k % 2 ? 1 : -1) * 0.06; scene.add(m);
        pickable(m, s.id, s.label, { y: 1.2, state: s.state });
      });
      at(box(2.4, 1.0, 1.2, 0x8a5a34), 4.6, 0.5, -2.5); at(box(1.8, 0.1, 1.0, 0xf4ead6), 4.6, 1.05, -2.5);
      const p = sprite(petImg(Mock.me.pet, Mock.stage()), 1.5); p.position.set(3.2, 0.75, -1); scene.add(p);
      setCam([0, 3.2, 8], [-0.4, 3.0, -5]);
    },
    blocks(spots) {
      shell({ wall: 0x1e3a5a, floor: 0x6b4a30, r: 10, h: 8, sky: 0x101c2a });
      const P = [[-5, 2], [-2.4, 0], [-4.2, -2.6], [-0.6, -4], [2.8, -2.2]];
      for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); const r = box(0.5, 0.06, L, 0xf2c14e, { m: { emissive: lin(0x5a4010) } }); r.position.set((a[0] + b[0]) / 2, 0.04, (a[1] + b[1]) / 2); r.rotation.y = Math.atan2(b[0] - a[0], b[1] - a[1]); scene.add(r); }
      spots.forEach((s, k) => {   // 每一關是一塊站在石台上的 micro:bit 板子,5×5 的燈亮成關卡數字的樣子
        const g = new THREE.Group(), lk = s.state === 'lock';
        g.add(PS(cyl(0.7, 0.8, 0.5, 8, lk ? 0x5a6470 : 0x8a7a6a, { flat: true }), 0, 0.25, 0));
        const bd = canvasTex(160, 128, c => { c.fillStyle = lk ? '#4a525c' : '#1c2733'; c.fillRect(0, 0, 160, 128); for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) { const on = !lk && ((k * 7 + x * 3 + y * 5) % 3 === 0 || s.stars > (x + y) % 4); c.fillStyle = on ? '#ff5a4a' : '#3a4450'; c.beginPath(); c.arc(40 + x * 20, 24 + y * 20, 6, 0, 7); c.fill(); } c.fillStyle = '#f2c14e'; c.font = '700 26px sans-serif'; c.fillText('A', 8, 74); c.fillText('B', 134, 74); });
        const m = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.88, 0.08), [std(0x2f3f52), std(0x2f3f52), std(0x2f3f52), std(0x2f3f52), new THREE.MeshStandardMaterial({ map: bd }), std(0x2f3f52)]); m.position.y = 1.05; g.add(m);
        if (!lk) for (let i = 0; i < 3; i++) { const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), i < s.stars ? glow(0xffd66b) : std(0x6a6a6a)); st.position.set(-0.3 + i * 0.3, 1.7, 0); g.add(st); }
        g.position.set(P[k][0], 0, P[k][1]); scene.add(g); pickable(g, s.id, s.label + (s.free ? '(隨時)' : '') + (lk ? '(還沒開)' : ''), { y: 1.9, state: s.state });
        if (s.cur) { const p = sprite(petImg(Mock.me.pet, Mock.stage()), 1.3); p.position.set(P[k][0] + 1.1, 0.75, P[k][1] + 0.3); scene.add(p); }
      });
      at(box(5, 1, 2, 0x8a6038), 5.4, 0.5, 1.6); lantern(-7, 5, -3); lantern(6, 5, -4);
      setCam([0.4, 9, 11.5], [-1.2, 0.6, -1]);
    },
    prize(spots) {
      shell({ wall: 0xf3d9b0, floor: 0xa8794a, r: 9, h: 7, sky: 0x3a2a20 });
      for (let r = 0; r < 2; r++) at(box(10, 0.14, 1.0, 0x8a5a34), 0, 2.0 + r * 1.7, -5);
      at(box(11, 1.2, 1.6, 0x6b4128), 0, 0.6, 1.2); at(box(11.4, 0.14, 1.9, 0xc9925a), 0, 1.25, 1.2);
      for (let i = 0; i < 10; i++) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.6, 3), std(i % 2 ? 0xffffff : 0xd9576b, { flat: true })); f.rotation.x = Math.PI; at(f, -5 + i * 1.1, 6.2, -4.6); }
      spots.forEach((s, k) => {   // 獎品擺在架上,下面掛價錢牌
        const r = Math.floor(k / 3), c = k % 3, x = (c - 1) * 3, y = 2.5 + r * 1.7, out = s.state === 'lock';
        const ic2 = canvasTex(128, 128, cx => { cx.font = '96px serif'; cx.textAlign = 'center'; cx.fillText(s.icon, 64, 100); });
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: ic2, transparent: true, color: out ? 0x777777 : 0xffffff })); sp.scale.set(1.1, 1.1, 1);
        const tag = canvasTex(256, 64, cx => { cx.fillStyle = out ? '#8a8a8a' : '#d9576b'; cx.beginPath(); cx.roundRect(4, 4, 248, 56, 26); cx.fill(); cx.fillStyle = '#fff'; cx.font = '700 32px Huninn, sans-serif'; cx.textAlign = 'center'; cx.fillText(out ? '已兌完' : `${s.price ? s.price + ' 點' : ''}${s.price && s.star ? ' / ' : ''}${s.star ? '★' + s.star : ''}`, 128, 44); });
        const tg = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.35), new THREE.MeshBasicMaterial({ map: tag, transparent: true })); tg.position.set(0, -0.62, 0.52);
        const g = new THREE.Group(); g.add(sp, tg); g.position.set(x, y, -4.9); scene.add(g); pickable(g, s.id, s.label + (s.state === 'done' ? '(處理中)' : ''), { y: 0.8, state: s.state, bob: k });
      });
      const p = sprite(petImg(Mock.me.pet, Mock.stage()), 1.5); p.position.set(3.8, 2.05, 1.4); scene.add(p);
      lantern(-5, 5, 0); lantern(5, 5, 0);
      setCam([0, 3.4, 9], [0, 2.8, -4]);
    },
    more() { shell({ wall: 0x8cc070, floor: 0x6aa856, r: 10, h: 6, sky: 0x9fd8ec }); const p = sprite(petImg(Mock.me.pet, Mock.stage()), 1.8); p.position.set(-3, 0.9, 0); scene.add(p); setCam([0, 3, 9], [0, 2, 0]); }
  };
  function setCam(p, l) { cam.position.set(...p); cam.userData.base = new THREE.Vector3(...p); cam.userData.look = new THREE.Vector3(...l); cam.lookAt(...l); }

  /* ---------- 名牌:物件上方的 HTML 按鈕(點得到、讀得到) ---------- */
  function posLabels() {
    if (!labels) return; const w = root.clientWidth, h = root.clientHeight, v = new THREE.Vector3();
    picks.forEach((p, i) => { const el = labels.children[i]; if (!el) return; p.obj.getWorldPosition(v); v.y += p.y; v.project(cam);
      const vis = v.z < 1 && v.x > -1.1 && v.x < 1.1 && v.y > -1.1 && v.y < 1.1; el.style.display = vis ? '' : 'none';
      el.style.transform = `translate(${((v.x + 1) / 2 * w).toFixed(0)}px, ${((1 - v.y) / 2 * h).toFixed(0)}px) translate(-50%, -100%)`; });
  }
  function loop(now) {
    if (!R) return; raf = requestAnimationFrame(loop);
    const t = (now - t0) / 1000; IslandKit.U.time.value = t;
    if (tick) tick(t);
    picks.forEach((p, i) => { if (p.bob != null) p.obj.position.y = p.base.y + Math.sin(t * 1.6 + p.bob) * 0.08; const s = p.id === sel ? 1.15 : p.hover ? 1.07 : 1; p.obj.scale.lerp(new THREE.Vector3(s, s, s), 0.2); });
    const b = cam.userData.base; if (b) { const mx = (pointer.x || 0) * 0.6, my = (pointer.y || 0) * 0.3; cam.position.set(b.x + mx, b.y + my, b.z); cam.lookAt(cam.userData.look); }
    draw();
  }
  const pointer = { x: 0, y: 0 };
  function hit(e) {
    const r = root.getBoundingClientRect(), v = new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1), rc = ray(); rc.setFromCamera(v, cam);
    const objs = []; picks.forEach(p => p.obj.traverse(o => { if (o.isMesh || o.isSprite) objs.push(o); }));
    const h = rc.intersectObjects(objs, false)[0]; return h ? h.object.userData.pick : null;
  }

  return {
    mount(host) {
      T = THREE; root = document.createElement('div'); root.className = 'gw-stage'; host.appendChild(root);
      R = new THREE.WebGLRenderer({ antialias: true }); R.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5)); R.outputEncoding = THREE.sRGBEncoding; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
      root.appendChild(R.domElement); labels = document.createElement('div'); labels.className = 'gw-layer'; root.appendChild(labels);
      cam = new THREE.PerspectiveCamera(48, 1, 0.1, 120);
      this._rs = () => { const w = root.clientWidth, h = root.clientHeight; R.setSize(w, h); cam.aspect = w / h; cam.fov = w < h ? 62 : 48;
        /* 寬螢幕右邊有清單面板:把畫面中心往左移,讓場景主體不被擋住 */
        if (w > 760 && w / h > 1.15 && sceneId !== 'more') cam.setViewOffset(w, h, Math.min(210, (Math.min(400, w - 32) + 16) / 2), 0, w, h);
        else if (sceneId !== 'more') cam.setViewOffset(w, h, 0, h * 0.21, w, h);   // 直拿:下半部是面板,把場景往上移
        else cam.clearViewOffset();
        cam.updateProjectionMatrix(); draw(); }; addEventListener('resize', this._rs);
      root.addEventListener('pointermove', e => { pointer.x = e.clientX / innerWidth - 0.5; pointer.y = e.clientY / innerHeight - 0.5; const id = hit(e); picks.forEach((p, i) => { p.hover = p.id === id; const el = labels.children[i]; if (el) el.classList.toggle('is-hov', p.hover); }); root.style.cursor = id ? 'pointer' : ''; });
      root.addEventListener('click', e => { const id = hit(e); if (id && onPick) onPick(id); });
    },
    show(id, spots, pick) {
      sceneId = id; onPick = pick; sel = null; tick = null; picks = []; if (scene) disposeScene();
      scene = new THREE.Scene(); BUILD[id].call(BUILD, spots);
      labels.innerHTML = picks.map(p => `<button class="b-spot is-${p.state || 'new'} ${id === 'logic' || id === 'war' || id === 'homework' ? 'is-quiet' : ''} ${p.cur ? 'is-cur' : ''}" style="left:0;top:0;position:absolute" data-id="${p.id}"><span class="lbl">${esc(p.label)}</span></button>`).join('');
      labels.querySelectorAll('[data-id]').forEach(b => b.addEventListener('click', () => onPick && onPick(b.dataset.id)));
      this._rs(); t0 = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
    },
    select(id) {
      sel = id; picks.forEach((p, i) => { const el = labels.children[i]; if (el) el.classList.toggle('is-sel', p.id === id); });
      if (sceneId === 'room' && BUILD._mk) { if (BUILD._show) { scene.remove(BUILD._show); BUILD._show = null; } if (id) { const m = BUILD._mk(id); m.position.set(-3, 1.46, -1); m.scale.setScalar(1.3); scene.add(m); BUILD._show = m; } }
    },
    dispose() { cancelAnimationFrame(raf); removeEventListener('resize', this._rs); disposeScene(); if (R) { R.dispose(); R.forceContextLoss && R.forceContextLoss(); } if (root) root.remove(); R = root = labels = scene = null; BUILD._show = null; },
    info: () => R ? { webgl: true, calls: R.info.render.calls, tris: R.info.render.triangles } : { webgl: true }
  };
  function disposeScene() { if (!scene) return; scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(m => { if (m.map && !Object.values(tex).includes(m.map)) m.map.dispose(); m.dispose(); }); }); scene = null; }
})();
