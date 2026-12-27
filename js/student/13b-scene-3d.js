/* ============================================
   島上的建築內部 · 3D 室內(3.46.0)
   ────────────────────────────────────────────
   成就(典藏展示間)、家具裝飾、技能果實、獎品(兌換市集)、排行榜、遊戲大廳、說明
   的背景。和島用同一套 three.js 與色彩(sRGB 輸出 + ACES,顏色先 IslandKit.lin)。

   這裡只是背景:房間裡沒有可以點的東西,上面那一頁原本的按鈕才是要點的。
   所以物件都擺在畫面兩側和上方,中間留給功能畫面。

   效能:
     · 一個 renderer 一直重複用(換房間只換 scene),像素比最多 1.25,不開影子
     · 動畫 30 fps;島的畫質是「低」或使用者要求少動畫 → 畫一張就停
     · 分頁切到背景(document.hidden)不畫
     · 一個房間大約 40~120 個 draw call
   畫不出 3D(沒有 THREE、拿不到 WebGL)→ mount 回 null,外面退回 2.5D 插畫。
============================================ */
const SceneRoom3D = (() => {
  let R = null, failed = false;
  const lin = h => (typeof IslandKit !== 'undefined' && IslandKit.lin ? IslandKit.lin(h) : new THREE.Color(h).convertSRGBToLinear());

  function renderer() {
    if (R || failed) return R;
    if (typeof THREE === 'undefined') { failed = true; return null; }
    try {
      R = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'low-power' });
      R.outputEncoding = THREE.sRGBEncoding;          // 只有這個 renderer,全站的 ColorManagement 不動
      R.toneMapping = THREE.ACESFilmicToneMapping;
      R.toneMappingExposure = 1.0;
      R.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
      R.domElement.className = 'scn-gl';
    } catch (e) { console.warn('[場景] 拿不到 WebGL', e.message); failed = true; R = null; }
    return R;
  }

  /* 島的畫質(localStorage island-gfx):低 = 只畫一張 */
  const lowGfx = () => { try { return localStorage.getItem('island-gfx') === 'low'; } catch (e) { return false; } };
  const still = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };

  /* ---------- 小工具 ---------- */
  function kit(scene) {
    const std = (c, m = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: lin(c), roughness: 0.8, metalness: 0 }, m));
    const glow = (c, op = 1) => new THREE.MeshBasicMaterial({ color: lin(c), transparent: op < 1, opacity: op, toneMapped: false });
    const add = (m, x, y, z, ry = 0) => { m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); return m; };
    const box = (w, h, d, c, m) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), std(c, m));
    const cyl = (r1, r2, h, n, c, m) => new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, n), std(c, m));
    const ball = (r, mat) => new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), mat);
    /* 房間殼:三面牆、木地板、暖色燈 */
    const shell = ({ wall, floor = 0x7a5233, sky, w = 11, d = 9, h = 7, beam = 0x3a2418 }) => {
      scene.background = lin(sky); scene.fog = new THREE.Fog(lin(sky), 16, 34);
      scene.add(new THREE.HemisphereLight(lin(0xfff0d8), lin(0x3a2a20), 0.8));
      const key = new THREE.DirectionalLight(lin(0xffe2b0), 0.85); key.position.set(4, 10, 6); scene.add(key);
      const warm = new THREE.PointLight(lin(0xffb860), 1.1, 22, 2); warm.position.set(0, h * 0.75, 1); scene.add(warm);
      const fl = new THREE.Mesh(new THREE.PlaneGeometry(w * 2, d * 2), std(floor)); fl.rotation.x = -Math.PI / 2; scene.add(fl);
      for (let i = -7; i <= 7; i++) add(box(0.04, 0.012, d * 2, 0x4a3020), i * 1.1, 0.006, 0);
      add(box(w * 2, h, 0.3, wall), 0, h / 2, -d * 0.62);
      add(box(0.3, h, d * 2, wall), -w, h / 2, 0); add(box(0.3, h, d * 2, wall), w, h / 2, 0);
      for (let i = -5; i <= 5; i++) add(box(0.18, h, 0.36, beam), i * 2.1, h / 2, -d * 0.6);
      add(box(w * 2, 0.4, 0.5, beam), 0, h - 0.2, -d * 0.6);
    };
    const lantern = (x, y, z) => {
      add(cyl(0.18, 0.22, 0.4, 8, 0x3a2a20), x, y, z); add(ball(0.14, glow(0xffd890)), x, y, z);
      const p = new THREE.PointLight(lin(0xffc070), 0.5, 6, 2); p.position.set(x, y, z); scene.add(p);
    };
    const shelf = (x, z, w, rows, c = 0x8a5a34) => { for (let r = 0; r < rows; r++) add(box(w, 0.14, 1.0, c), x, 1.4 + r * 1.5, z); add(box(0.16, rows * 1.5 + 0.6, 1.0, 0x6b4128), x - w / 2, (rows * 1.5 + 0.6) / 2, z); add(box(0.16, rows * 1.5 + 0.6, 1.0, 0x6b4128), x + w / 2, (rows * 1.5 + 0.6) / 2, z); };
    return { std, glow, add, box, cyl, ball, shell, lantern, shelf };
  }

  /* ---------- 各房間。回傳 { cam: [位置, 看哪], tick(t) } ---------- */
  const ROOMS = {
    /* 成就:典藏展示間。紅牆、聚光燈、牆上一圈圈的徽章框、兩側玻璃櫃 */
    achieve(scene, K) {
      K.shell({ wall: 0x6e2a32, sky: 0x2a1a16 });
      for (let i = -1; i <= 1; i++) { const sp = new THREE.SpotLight(lin(0xfff0c8), 1.0, 18, 0.5, 0.6); sp.position.set(i * 5, 6.6, 2); sp.target.position.set(i * 5, 3.4, -5.6); scene.add(sp, sp.target); }
      const ring = [0xc8844a, 0xd8dde6, 0xf2c14e, 0x8ad8ff, 0xff8ad8], spin = [];
      [-1, 1].forEach(side => { for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) {
        const g = new THREE.Group(), t = ring[(r * 2 + c + (side > 0 ? 2 : 0)) % 5];
        g.add(new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.08, 10, 36), K.std(t, { metalness: 0.7, roughness: 0.35 })));
        g.add(new THREE.Mesh(new THREE.CircleGeometry(0.5, 32), K.std(0x2a1a1c)));
        g.position.set(side * (6.2 + c * 1.6), 4.8 - r * 1.5, -5.4); scene.add(g);
      } });
      [-8.4, 8.4].forEach(x => { K.add(K.box(1.4, 1.1, 1.4, 0x4a2c18), x, 0.55, 1.5);
        K.add(new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.1, 1.3), new THREE.MeshStandardMaterial({ color: lin(0xcfefff), transparent: true, opacity: 0.18, roughness: 0.05 })), x, 1.65, 1.5);
        spin.push(K.add(new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.06, 8, 28), K.std(0xf2c14e, { metalness: 0.8, roughness: 0.3 })), x, 1.65, 1.5)); });
      return { cam: [[0, 3.6, 9.5], [0, 3.4, -5]], tick: t => spin.forEach((m, i) => { m.rotation.y = t * (i ? -0.8 : 0.8); }) };
    },
    /* 技能果實:果實店。深綠牆、木架上發光的果實、霧氣光點 */
    fruit(scene, K) {
      K.shell({ wall: 0x2f4a46, floor: 0x6b4a30, sky: 0x18282a });
      const C = [0xff7a6a, 0x7fffe8, 0xffd66b, 0xb89aff, 0x8af08a, 0xff9ad8], orbs = [];
      [-7.2, 7.2].forEach(x => { K.shelf(x, -4.6, 4.2, 3);
        for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) { const c = C[(r * 4 + k + (x > 0 ? 3 : 0)) % C.length], o = K.ball(0.24, K.glow(c, 0.95));
          orbs.push(K.add(o, x - 1.5 + k * 1.0, 1.78 + r * 1.5, -4.6)); } });
      K.lantern(-4, 5.6, -2); K.lantern(4, 5.6, -2);
      for (let i = 0; i < 3; i++) K.add(K.box(1.0, 0.7, 0.8, 0x8a6038), -9 + i * 0.4, 0.35 + i * 0.7, 2.5 - i * 0.2, i * 0.3);
      return { cam: [[0, 3.4, 9.5], [0, 3.2, -5]], tick: t => orbs.forEach((o, i) => { o.position.y += Math.sin(t * 2 + i) * 0.002; }) };
    },
    /* 家具裝飾:家具工坊。暖色牆、工作台、做到一半的椅子與燈、木板堆 */
    room(scene, K) {
      K.shell({ wall: 0xd9bf8e, floor: 0x8a5e36, sky: 0x3a2a1a, beam: 0x7a4a2a });
      const bench = (x) => { K.add(K.box(3.6, 0.2, 1.6, 0x8a5a34), x, 1.3, -3.6); [-1.6, 1.6].forEach(dx => [-0.6, 0.6].forEach(dz => K.add(K.box(0.16, 1.3, 0.16, 0x5a3520), x + dx, 0.65, -3.6 + dz))); };
      bench(-7); bench(7);
      // 椅子(左)、檯燈(右)
      K.add(K.box(0.9, 0.12, 0.9, 0xc9925a), -7, 1.9, -3.6); K.add(K.box(0.9, 1.0, 0.12, 0xc9925a), -7, 2.45, -4.0);
      const lamp = K.add(K.cyl(0.05, 0.05, 1.0, 8, 0x3a2a20), 7, 1.9, -3.6); void lamp;
      const shade = K.add(K.cyl(0.25, 0.45, 0.4, 16, 0xf2c14e), 7, 2.5, -3.6);
      K.add(K.ball(0.12, K.glow(0xfff2c0)), 7, 2.35, -3.6);
      for (let i = 0; i < 5; i++) K.add(K.box(3.2, 0.12, 0.4, [0xc9925a, 0xa8723e, 0xd9a86a][i % 3]), -8.4, 0.06 + i * 0.13, 2.2, 0.1 * i);
      const saw = K.add(new THREE.Mesh(new THREE.CircleGeometry(0.5, 24), K.std(0xbfc4cc, { metalness: 0.8, roughness: 0.3 })), 8.6, 4.6, -5.4);
      K.lantern(0, 6.0, -1.5);
      return { cam: [[0, 3.6, 9.5], [0, 3.2, -5]], tick: t => { saw.rotation.z = t * 0.6; shade.rotation.y = Math.sin(t) * 0.1; } };
    },
    /* 獎品:市集的櫃台。三角旗、架上的禮物盒 */
    prize(scene, K) {
      K.shell({ wall: 0xe7c99a, floor: 0x8a5a34, sky: 0x3a2818, beam: 0x8a5a34 });
      const flags = [];
      for (let i = 0; i < 14; i++) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.7, 3), K.std([0xd9576b, 0xf2c14e, 0x1b8d8a][i % 3])); f.rotation.x = Math.PI; flags.push(K.add(f, -9.1 + i * 1.4, 5.9 - Math.sin(i / 13 * Math.PI) * 0.5, -4.6)); }
      [-7.2, 7.2].forEach(x => { K.shelf(x, -4.6, 4.2, 2, 0x8a5a34);
        for (let r = 0; r < 2; r++) for (let k = 0; k < 3; k++) { const c = [0xd9576b, 0x4aa3e0, 0x5ac06a, 0xf2c14e][(r * 3 + k) % 4];
          K.add(K.box(0.8, 0.7, 0.7, c), x - 1.3 + k * 1.3, 1.82 + r * 1.5, -4.6); K.add(K.box(0.16, 0.72, 0.72, 0xfff4dc), x - 1.3 + k * 1.3, 1.82 + r * 1.5, -4.6); } });
      K.add(K.box(6, 1.2, 1.4, 0xa8723e), 0, 0.6, 3.4); K.add(K.box(6.2, 0.16, 1.6, 0xc9925a), 0, 1.28, 3.4);
      return { cam: [[0, 3.6, 9.5], [0, 3.2, -5]], tick: t => flags.forEach((f, i) => { f.rotation.z = Math.sin(t * 1.5 + i) * 0.08; }) };
    },
    /* 排行榜:石碑廣場。黃昏的天空、頒獎台 1 2 3、飄下來的彩帶 */
    rank(scene, K) {
      scene.background = lin(0xffb07a); scene.fog = new THREE.Fog(lin(0xffb07a), 20, 46);
      scene.add(new THREE.HemisphereLight(lin(0xfff0d8), lin(0x6a5ab8), 0.9));
      const key = new THREE.DirectionalLight(lin(0xffe2b0), 0.9); key.position.set(-6, 12, 8); scene.add(key);
      const fl = new THREE.Mesh(new THREE.CircleGeometry(16, 48), K.std(0xcfc4b0)); fl.rotation.x = -Math.PI / 2; scene.add(fl);
      for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(4 + i * 3, 0.06, 6, 64), K.std(0xa89880)); r.rotation.x = Math.PI / 2; K.add(r, 0, 0.02, -2); }
      [[0, 2.0, 0xf2c14e], [-2.4, 1.4, 0xd8dde6], [2.4, 1.0, 0xc8844a]].forEach(([x, h, c]) => K.add(K.box(2.2, h, 2.0, c, { metalness: 0.3, roughness: 0.5 }), x, h / 2, -3));
      const stele = K.add(K.box(3.2, 6, 0.8, 0xbfb8a8), 0, 3, -9); void stele;
      [-9, 9].forEach(x => { K.add(K.cyl(0.25, 0.3, 4, 10, 0x6a5a50), x, 2, -4); K.add(new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.9, 8), K.glow(0xff9a3a)), x, 4.5, -4); });
      const bits = [];
      for (let i = 0; i < 60; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.28), new THREE.MeshBasicMaterial({ color: lin([0xd9576b, 0xf2c14e, 0x1b8d8a, 0xffffff][i % 4]), side: THREE.DoubleSide }));
        const x = (Math.random() - 0.5) * 22; bits.push(K.add(m, Math.abs(x) < 4 ? x * 3 : x, Math.random() * 9, -2 - Math.random() * 6)); }
      return { cam: [[0, 4.2, 10.5], [0, 3.2, -4]], tick: (t, dt) => bits.forEach((b, i) => { b.position.y -= dt * (0.6 + (i % 5) * 0.12); b.rotation.x += dt * 2; b.rotation.y += dt; if (b.position.y < 0) b.position.y = 9; }) };
    },
    /* 遊戲大廳:卡牌收藏館的大廳。三道會轉的傳送門 */
    arcade(scene, K) {
      K.shell({ wall: 0x3a2a48, floor: 0x5a4a40, sky: 0x1c1424, beam: 0x4a3a52 });
      const swirls = [];
      [[-7.5, 0x6ad8ff], [0, 0xff7a4a], [7.5, 0x8aff9a]].forEach(([x, c], i) => {
        K.add(K.box(0.5, 4.6, 0.6, 0x6a5a6a), x - 1.6, 2.3, -5.2); K.add(K.box(0.5, 4.6, 0.6, 0x6a5a6a), x + 1.6, 2.3, -5.2);
        const arch = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.28, 8, 32, Math.PI), K.std(0x6a5a6a)); K.add(arch, x, 4.6, -5.2);
        const s = new THREE.Mesh(new THREE.CircleGeometry(1.35, 40), K.glow(c, 0.85)); swirls.push(K.add(s, x, 3.2, -5.1));
        const r = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.05, 6, 40), K.glow(0xffffff, 0.6)); swirls.push(K.add(r, x, 3.2, -5.0)); void i;
      });
      K.lantern(-3.8, 5.4, -3); K.lantern(3.8, 5.4, -3);
      return { cam: [[0, 3.4, 10], [0, 3.2, -5]], tick: t => swirls.forEach((s, i) => { s.rotation.z = t * (i % 2 ? -1.2 : 0.7); s.scale.setScalar(1 + Math.sin(t * 2 + i) * 0.03); }) };
    },
    /* 說明:碼頭的告示。窗外是海、牆上的告示板 */
    help(scene, K) {
      K.shell({ wall: 0xcfe6ee, floor: 0x8a6a48, sky: 0x2a6a8a, beam: 0x7a5a3a });
      const sea = new THREE.Mesh(new THREE.PlaneGeometry(6, 3), K.glow(0x5ab8d8)); K.add(sea, 7.2, 4.2, -5.4);
      K.add(K.box(6.4, 0.2, 0.3, 0x7a5a3a), 7.2, 5.8, -5.3); K.add(K.box(6.4, 0.2, 0.3, 0x7a5a3a), 7.2, 2.6, -5.3); K.add(K.box(0.2, 3.4, 0.3, 0x7a5a3a), 7.2, 4.2, -5.3);
      K.add(K.box(5.6, 3.6, 0.2, 0x6b4128), -7, 4.0, -5.3); K.add(K.box(5.2, 3.2, 0.1, 0xc9925a), -7, 4.0, -5.15);
      const papers = [];
      [[-8.4, 4.8], [-6.8, 5.0], [-5.4, 4.6], [-8.0, 3.2], [-6.2, 3.1]].forEach(([x, y], i) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.3), K.std(0xfffbe9)); p.rotation.z = (i % 2 ? 1 : -1) * 0.06; papers.push(K.add(p, x, y, -5.05)); K.add(K.ball(0.07, K.glow(0xd9576b)), x, y + 0.56, -5.0); });
      const buoy = K.add(new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.18, 8, 24), K.std(0xff5a4a)), 9.4, 1.6, -2); buoy.rotation.y = -0.6;
      return { cam: [[0, 3.6, 9.5], [0, 3.6, -5]], tick: t => { sea.material.color.copy(lin(0x5ab8d8)).offsetHSL(0, 0, Math.sin(t) * 0.02); papers[0].rotation.z = -0.06 + Math.sin(t * 1.3) * 0.02; } };
    }
  };

  function mount(host, id) {
    const r = renderer(); if (!r || !ROOMS[id]) return null;
    const scene = new THREE.Scene(), K = kit(scene), info = ROOMS[id](scene, K);
    const cam = new THREE.PerspectiveCamera(50, 1, 0.1, 80);
    cam.position.set(...info.cam[0]); const look = new THREE.Vector3(...info.cam[1]); cam.lookAt(look);
    host.appendChild(r.domElement);
    let raf = 0, last = 0, t = 0, alive = true;
    const size = () => { const w = host.clientWidth || innerWidth, h = host.clientHeight || innerHeight; r.setSize(w, h, false); cam.aspect = w / h;
      cam.fov = w / h < 0.9 ? 62 : 50; cam.updateProjectionMatrix(); r.render(scene, cam); };
    const anim = !lowGfx() && !still();
    const loop = now => {
      if (!alive) return;
      raf = requestAnimationFrame(loop);
      if (document.hidden || now - last < 33) return;      // 30 fps
      const dt = Math.min(0.1, (now - (last || now)) / 1000); last = now; t += dt;
      if (info.tick) info.tick(t, dt);
      // 鏡頭很慢地左右晃一點點,房間才不像一張貼圖
      cam.position.x = info.cam[0][0] + Math.sin(t * 0.25) * 0.35; cam.lookAt(look);
      r.render(scene, cam);
    };
    size(); addEventListener('resize', size);
    if (anim) raf = requestAnimationFrame(loop);
    return {
      webgl: true,
      info: () => ({ calls: r.info.render.calls, tris: r.info.render.triangles }),
      dispose() {
        alive = false; cancelAnimationFrame(raf); removeEventListener('resize', size);
        scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(m => m.dispose()); });
        if (r.domElement.parentNode) r.domElement.remove();
      }
    };
  }

  /* 家具展示間、果實店(js/student/13d-scene-shop.js)用同一個 renderer 與同一套小工具 */
  return { mount, ROOMS, renderer, kit: scene => kit(scene) };
})();
