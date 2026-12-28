/* ============================================
   島上的排行榜 · 榮耀廣場(3.49.0)
   ────────────────────────────────────────────
   使用者 12/27 退回 3.48.0:「排行榜也沒有做出來」「不需要右側突兀的文字框」。
   這一頁不再是「3D 背景 + 原本的網頁」:場景本身就是排行榜。

     頒獎台   前三名(同分並列:台一樣高、號碼一樣),守護獸站在自己的台上,
              名字和分數的牌子對在那一隻的頭上(世界座標投影到螢幕,不是另外排一排)
     石碑     第 4~10 名(和原本的榜單同一份資料,自己在第 10 名之外就補一行自己),
              點了打開完整名次
     旗子     個人榜 / 小組榜 / 星星榜(有才出現,和原本一樣),按了就是 StudentApp.setRankTab
     緞帶     我的名次(台前)

   資料:StudentApp.rankData()(js/student/02-tabs.js),和原本那一頁 renderRankTab 同一份。
   美術:和島同一套(IslandKit 的合併建造器、IslandNature 的樹和草、sRGB + ACES),
   全部是程式產生的幾何;守護獸有 3D 模型的用模型(ART_BASE pets3d,不進這個 repo),沒有的用插畫立牌。

   效能:環境只蓋一次(進來時);名次變了只重蓋頒獎台上的東西;
   畫質照島的設定(island-gfx):低 = 不開影子、不動、有變化才畫一張;中 30 fps;高 30 fps + 柔影。
============================================ */
const SceneRank = (() => {
  const K = () => IslandKit;
  const lin = c => IslandKit.lin(c);
  const TAU = Math.PI * 2;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  const sstep = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

  const TIER = {
    low: { id: 'low', pr: 1, shadow: false, size: 0, anim: false, grass: 0, trees: 0.5, conf: 0, env: false },
    mid: { id: 'mid', pr: 1.25, shadow: true, size: 1024, anim: true, grass: 420, trees: 1, conf: 70, env: true },
    high: { id: 'high', pr: 1.6, shadow: true, size: 2048, anim: true, grass: 900, trees: 1, conf: 140, env: true }
  };
  function tier() {
    let v = null; try { v = localStorage.getItem('island-gfx'); } catch (e) { /* 無痕模式 */ }
    if (TIER[v]) return TIER[v];
    const coarse = (() => { try { return matchMedia('(pointer: coarse)').matches; } catch (e) { return false; } })();
    return coarse ? TIER.mid : TIER.high;
  }
  const still = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };

  /* 配色:台灣系列的島(綠地、淺石、金) */
  const P = {
    grass: 0x63a653, grass2: 0x86bd62, meadow: 0x9cc46a, dirt: 0xa8865a, sky: 0x9fd6f2, skyTop: 0x3b84d6, haze: 0xd8eef8,
    stone: 0xe4dccb, stone2: 0xcfc4ae, stoneDark: 0x9c8f78, marble: 0xf6f2e8, gold: 0xe9b949, goldDark: 0xa8761e,
    silver: 0xd9dee6, bronze: 0xd28a52, red: 0xc8384a, redDark: 0x8a2232, teal: 0x2f8a86, wood: 0x8a5a34,
    leafA: 0x2f6a45, leafB: 0x4f9a4a, bark: 0x6e5038, crownA: 0x2f6a45, crownB: 0x4f9a4a
  };
  P.grassDark = 0x456f3a; P.grassTip = 0x9ccb7d;   // 草的根和尖(THREE 是晚載入的,這裡先寫好)

  /* 名次 → 台的高度、顏色(同分同高) */
  const HEIGHT = { 1: 2.1, 2: 1.45, 3: 1.0 };
  const METAL = { 1: P.gold, 2: P.silver, 3: P.bronze };
  const MEDAL = { 1: '🥇', 2: '🥈', 3: '🥉' };

  /* ================= 環境(進來時蓋一次) ================= */
  function skyDome(scene) {
    const g = new THREE.SphereGeometry(160, 32, 16);
    const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: lin(P.skyTop) }, mid: { value: lin(P.sky) }, hor: { value: lin(P.haze) }, sun: { value: new THREE.Vector3(-0.45, 0.5, -0.74).normalize() } },
      vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform vec3 top; uniform vec3 mid; uniform vec3 hor; uniform vec3 sun; varying vec3 vD;
        void main(){ float y = vD.y; vec3 c = mix(hor, mid, smoothstep(-0.02, 0.18, y)); c = mix(c, top, smoothstep(0.18, 0.75, y));
          float s = max(0.0, dot(vD, sun)); c += vec3(1.0, 0.92, 0.75) * (pow(s, 60.0) * 1.4 + pow(s, 6.0) * 0.18);
          gl_FragColor = vec4(c, 1.0); }` });
    const sky = new THREE.Mesh(g, m); sky.name = 'sky'; sky.renderOrder = -1; scene.add(sky);
    return sky;
  }
  /* 地面:廣場附近是平的,遠一點是起伏的草坡,再遠是山 */
  function ground(scene, T) {
    const N = T.id === 'low' ? 70 : 110, S = 240;
    const g = new THREE.PlaneGeometry(S, S, N, N); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position, col = new Float32Array(p.count * 3);
    const cA = lin(P.grass), cB = lin(P.grass2), cM = lin(P.meadow), cD = lin(P.dirt), tmp = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z + 2);
      const n = IslandWorld.fbm(x * 0.06, z * 0.06), n2 = IslandWorld.fbm(x * 0.2 + 7, z * 0.2 - 3);
      let h = sstep(15, 55, r) * (n * 9 - 1.5) + sstep(60, 110, r) * 14 * n;
      if (z > 10 && Math.abs(x) < 3.2) h = Math.min(h, 0);          // 前面那條路
      p.setY(i, Math.max(-0.4, h) - 0.02);
      tmp.copy(cA).lerp(cB, n2).lerp(cM, sstep(0.55, 0.8, n) * 0.6);
      tmp.lerp(cD, sstep(10.8, 10.0, r) * 0.25);
      const k = 0.92 + n2 * 0.14; col[i * 3] = tmp.r * k; col[i * 3 + 1] = tmp.g * k; col[i * 3 + 2] = tmp.b * k;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, K().material('solid', { tier: T.id, grain: 0.1, scale: 1.4, rough: 0.95 }));
    m.receiveShadow = true; m.name = 'ground'; scene.add(m);
    return m;
  }
  /* 圓形石板廣場、往前的石板路、台前的花台 */
  function plaza(scene, T) {
    const b = new (K().Builder)(7); b.ao = 0.12;
    b.add(K().bcyl(10.4, 10.6, 0.22, 64, 0.06), P.stoneDark, { y: 0.06, tone: 0 });
    let k = 0;
    for (let ring = 0; ring < 6; ring++) {
      const r0 = 1.4 + ring * 1.55, r1 = r0 + 1.5, n = Math.max(6, Math.round((r0 + r1) / 2 * TAU / 1.6));
      for (let i = 0; i < n; i++) {
        const a = (i + (ring % 2) * 0.5) / n * TAU, rm = (r0 + r1) / 2, w = rm * TAU / n - 0.08;
        b.add(K().bbox(w, 0.12, r1 - r0 - 0.08, 0.03), (hash(i, ring) > 0.5 ? P.stone : P.stone2), { x: Math.sin(a) * rm, y: 0.2, z: Math.cos(a) * rm - 0.0, ry: a, tone: 0.07 });
        k++;
      }
    }
    b.add(K().bcyl(1.35, 1.35, 0.12, 40, 0.03), P.gold, { y: 0.21, tone: 0 });       // 中間的金色圓
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; b.add(K().bbox(0.22, 0.05, 1.1, 0.01), P.goldDark, { x: Math.sin(a) * 0.65, y: 0.28, z: Math.cos(a) * 0.65, ry: a }); }
    // 前面的石板路
    for (let z = 11; z < 44; z += 1.25) for (let j = -1; j <= 1; j++) b.add(K().bbox(1.05, 0.1, 1.15, 0.03), hash(z, j) > 0.5 ? P.stone : P.stone2, { x: j * 1.12 + (hash(j, z) - 0.5) * 0.05, y: 0.02, z, ry: (hash(z, j * 3) - 0.5) * 0.05, tone: 0.08 });
    // 外圈的矮欄(一段一段的石柱 + 金頂)
    for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; if (Math.abs(Math.sin(a / 2)) < 0.18) continue;   // 前面留出入口
      const x = Math.sin(a) * 10.25, z = Math.cos(a) * 10.25;
      b.add(K().bbox(0.34, 0.7, 0.34, 0.04), P.stone2, { x, y: 0.5, z, grad: 0.2 }); b.add(K().bbox(0.42, 0.1, 0.42, 0.03), P.stone, { x, y: 0.9, z });
      b.add(K().sph(0.11, 10, 6), P.gold, { x, y: 1.02, z, tone: 0 }); }
    const grp = b.build(T.id, { mat: { grain: 0.12, scale: 2.2, rough: 0.8 } });
    grp.traverse(o => { if (o.isMesh) { o.receiveShadow = true; o.castShadow = T.shadow; } });
    scene.add(grp); return grp;
  }
  /* 後面的半圓柱廊 + 中間的大拱門 + 拱門上的獎盃 + 垂下來的紅色大旗 */
  function colonnade(scene, T, gold) {
    const b = new (K().Builder)(11); b.ao = 0.18;
    const R = 13.2, cols = [];
    for (let i = 0; i <= 10; i++) { const a = Math.PI + (i / 10 - 0.5) * 2.1; cols.push([Math.sin(a) * R, Math.cos(a) * R - 1.5, a]); }
    cols.forEach(([x, z, a], i) => {
      if (i === 5) return;   // 中間是拱門
      b.at(x, 0, z, a);
      b.add(K().bbox(1.0, 0.36, 1.0, 0.05), P.stone2, { y: 0.18 }).add(K().bbox(0.82, 0.2, 0.82, 0.04), P.stone, { y: 0.46 });
      b.add(K().bcyl(0.32, 0.36, 4.6, 16, 0.04), P.marble, { y: 2.86, grad: 0.15 });
      for (let f = 0; f < 8; f++) { const fa = f / 8 * TAU; b.add(K().bbox(0.06, 4.4, 0.06, 0.01), P.stone2, { x: Math.sin(fa) * 0.33, y: 2.86, z: Math.cos(fa) * 0.33, tone: 0.02 }); }
      b.add(K().bbox(0.86, 0.22, 0.86, 0.04), P.stone, { y: 5.26 }).add(K().bbox(1.0, 0.16, 1.0, 0.04), P.gold, { y: 5.44, tone: 0 });
      b.end();
      if (i < 10 && i !== 4) { const [x2, z2] = cols[i + 1], mx = (x + x2) / 2, mz = (z + z2) / 2, len = Math.hypot(x2 - x, z2 - z);
        b.add(K().bbox(len + 0.9, 0.5, 0.8, 0.05), P.stone, { x: mx, y: 5.78, z: mz, ry: Math.atan2(x2 - x, z2 - z) + Math.PI / 2 });
        b.add(K().bbox(len + 0.9, 0.12, 0.86, 0.03), P.goldDark, { x: mx, y: 6.08, z: mz, ry: Math.atan2(x2 - x, z2 - z) + Math.PI / 2, tone: 0 });
        // 柱子中間掛的三角彩旗
        for (let f = 1; f < 6; f++) { const t = f / 6, fx = x + (x2 - x) * t, fz = z + (z2 - z) * t, sag = Math.sin(t * Math.PI) * 0.5;
          b.add(K().cone(0.16, 0.42, 3), [P.red, P.gold, P.teal, 0xffffff][(f + i) % 4], { x: fx, y: 5.25 - sag, z: fz + 0.05, rx: Math.PI, ry: Math.atan2(x2 - x, z2 - z), tone: 0.03 }); } }
    });
    // 大拱門
    const [ax, az] = cols[5];
    b.at(ax, 0, az + 0.2, 0);
    for (const sx of [-1, 1]) {
      b.add(K().bbox(1.8, 0.5, 1.6, 0.06), P.stone2, { x: sx * 2.6, y: 0.25 });
      b.add(K().bbox(1.4, 6.2, 1.3, 0.06), P.stone, { x: sx * 2.6, y: 3.4, grad: 0.18 });
      b.add(K().bbox(1.55, 0.3, 1.45, 0.05), P.gold, { x: sx * 2.6, y: 6.65, tone: 0 });
      for (let s = 0; s < 5; s++) b.add(K().bbox(1.5, 0.08, 1.4, 0.02), P.stone2, { x: sx * 2.6, y: 1.0 + s * 1.1 });
    }
    for (let s = 0; s <= 16; s++) { const a = Math.PI * s / 16, r = 2.6; b.add(K().bbox(0.62, 0.9, 1.3, 0.04), s % 2 ? P.stone : P.stone2, { x: Math.cos(a) * r, y: 6.8 + Math.sin(a) * r * 0.62, z: 0, rz: a - Math.PI / 2, tone: 0.04 }); }
    b.add(K().bbox(1.0, 1.2, 1.5, 0.06), P.gold, { y: 8.5, tone: 0 });                   // 拱心石
    b.add(K().bbox(6.8, 0.5, 1.5, 0.06), P.stone, { y: 6.65 });
    b.end();
    const grp = b.build(T.id, { mat: { grain: 0.14, scale: 2.4, rough: 0.78 } });
    grp.traverse(o => { if (o.isMesh) { o.castShadow = T.shadow; o.receiveShadow = true; } });
    scene.add(grp);

    // 拱門裡垂下來的大旗(布會被風吹)
    const banner = new THREE.PlaneGeometry(3.4, 4.6, 6, 10);
    const tex = canvasTex(512, 692, c => {
      const g = c.getContext('2d'), W = c.width, H = c.height;
      const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#d8444f'); gr.addColorStop(1, '#9a2434'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
      g.strokeStyle = '#f1c65a'; g.lineWidth = 18; g.strokeRect(22, 22, W - 44, H - 120);
      g.beginPath(); g.moveTo(0, H - 90); g.lineTo(W / 2, H); g.lineTo(W, H - 90); g.lineTo(W, H); g.lineTo(0, H); g.fillStyle = 'rgba(0,0,0,0)'; g.globalCompositeOperation = 'destination-out'; g.fill(); g.globalCompositeOperation = 'source-over';
      g.fillStyle = '#ffe9a8'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = '700 92px "Huninn", "PingFang TC", "Noto Sans TC", sans-serif';
      ['榮', '耀', '廣', '場'].forEach((ch, i) => g.fillText(ch, W / 2, 140 + i * 120));
      g.font = '120px serif'; g.fillText('🏆', W / 2, 40 + 0);
    });
    const bm = new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.9 });
    bm.onBeforeCompile = sh => { sh.uniforms.islTime = K().U.time; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float islTime;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n float t = (2.3 - position.y) / 4.6; transformed.z += sin(islTime * 1.6 + position.y * 1.3 + position.x * 0.8) * 0.12 * t;'); };
    const bannerM = new THREE.Mesh(banner, bm); bannerM.position.set(ax, 4.7, az + 0.2); bannerM.castShadow = T.shadow;
    bannerM.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.4 });
    scene.add(bannerM);

    // 拱門頂上的大獎盃(金屬)
    const cup = new THREE.Group();
    const lathe = new THREE.LatheGeometry([[0, 0], [0.7, 0], [0.7, 0.18], [0.3, 0.3], [0.2, 0.7], [0.26, 0.86], [0.9, 1.3], [1.05, 2.1], [0.98, 2.16], [0.7, 1.5], [0, 1.4]].map(p => new THREE.Vector2(p[0], p[1])), 32);
    cup.add(new THREE.Mesh(lathe, gold));
    for (const sx of [-1, 1]) { const h = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.08, 10, 24, Math.PI * 1.1), gold); h.position.set(sx * 1.02, 1.55, 0); h.rotation.z = sx > 0 ? -Math.PI * 0.55 : Math.PI * 1.45; cup.add(h); }
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), new THREE.MeshBasicMaterial({ color: lin(0xfff2b0), toneMapped: false })); star.position.y = 2.55; cup.add(star);
    cup.position.set(ax, 9.1, az + 0.2); cup.scale.setScalar(0.9);
    cup.traverse(o => { if (o.isMesh) o.castShadow = T.shadow; });
    scene.add(cup);
    return { banner: bannerM, cup, star, arch: [ax, az] };
  }
  /* 台前兩邊的花台 */
  function planters(scene, T) {
    const b = new (K().Builder)(21); b.ao = 0.2;
    for (const sx of [-1, 1]) {
      b.add(K().bbox(2.2, 0.55, 1.0, 0.06), P.stone2, { x: sx * 6.2, y: 0.5, z: 2.4, grad: 0.2 });
      b.add(K().bbox(2.3, 0.1, 1.1, 0.03), P.gold, { x: sx * 6.2, y: 0.82, z: 2.4, tone: 0 });
      for (let i = 0; i < 4; i++) b.add(K().blob(300 + i + (sx > 0 ? 9 : 0), 3, 1, 0.7), i % 2 ? P.leafB : P.leafA, { x: sx * 6.2 + (i - 1.5) * 0.5, y: 1.0, z: 2.4 + (hash(i, sx) - 0.5) * 0.3, s: 0.38, grad: 0.4 });
      for (let i = 0; i < 16; i++) b.add(K().sph(0.075, 6, 4), [0xff6f8a, 0xffd36a, 0xffffff, 0xff9ad0][i % 4], { x: sx * 6.2 + (hash(i, 3 + sx) - 0.5) * 1.9, y: 1.12 + hash(i, 5) * 0.2, z: 2.4 + (hash(i, 7) - 0.5) * 0.7, tone: 0.03 });
      // 火炬柱
      b.add(K().bbox(0.5, 0.3, 0.5, 0.04), P.stoneDark, { x: sx * 8.2, y: 0.35, z: 4.6 });
      b.add(K().bcyl(0.13, 0.17, 2.2, 10, 0.02), P.stone2, { x: sx * 8.2, y: 1.6, z: 4.6 });
      b.add(K().lathe('bowl', [[0.05, 0], [0.38, 0.12], [0.42, 0.3], [0.36, 0.32]], 14), P.goldDark, { x: sx * 8.2, y: 2.7, z: 4.6, tone: 0 });
    }
    const grp = b.build(T.id, { mat: { grain: 0.12, scale: 2.4 } });
    grp.traverse(o => { if (o.isMesh) { o.castShadow = T.shadow; o.receiveShadow = true; } });
    scene.add(grp);
    const flames = [];
    for (const sx of [-1, 1]) {
      const f = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.7, 10, 1, true), new THREE.MeshBasicMaterial({ color: lin(0xffb84a), transparent: true, opacity: 0.9, toneMapped: false, depthWrite: false }));
      f.position.set(sx * 8.2, 3.3, 4.6); scene.add(f); flames.push(f);
      const l = new THREE.PointLight(lin(0xffb070), 0.6, 7, 2); l.position.set(sx * 8.2, 3.5, 4.6); scene.add(l);
    }
    return flames;
  }
  /* 樹、灌木、草:IslandNature 的同一套 */
  function flora(scene, T) {
    const pal = P, out = [];
    const put = (geo, list, mopt) => {
      if (!geo || !list.length) return;
      const g = geo.clone(); if (!g.attributes.color) { const c = new Float32Array(g.attributes.position.count * 3).fill(1); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
      const im = new THREE.InstancedMesh(g, K().material('inst', Object.assign({ tier: T.id }, mopt)), list.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), ax = new THREE.Vector3(0, 1, 0);
      list.forEach(([x, z, s, ry], i) => { q.setFromAxisAngle(ax, ry); M.compose(new THREE.Vector3(x, groundAt(x, z), z), q, new THREE.Vector3(s, s, s)); im.setMatrixAt(i, M); });
      im.castShadow = T.shadow && !mopt.noShadow; im.receiveShadow = true; scene.add(im); out.push(im);
    };
    const trees = [[], []], pops = [], bush = [[], []], grass = [[], [], []];
    const blocked = (x, z) => Math.hypot(x, z + 1.5) < 15.2 || (z > 8 && Math.abs(x) < 4.2);
    for (let i = 0; i < 120 * T.trees; i++) {
      const a = hash(i, 1) * TAU, r = 16 + hash(i, 2) * 26, x = Math.sin(a) * r, z = Math.cos(a) * r - 1.5;
      if (blocked(x, z) || (z > 4 && Math.abs(x) < 10)) continue;   // 鏡頭前面不種高的
      (hash(i, 3) > 0.72 ? pops : trees[i % 2]).push([x, z, 0.9 + hash(i, 4) * 0.6, hash(i, 5) * TAU]);
    }
    for (let i = 0; i < 90; i++) {
      const a = hash(i, 11) * TAU, r = 10.9 + hash(i, 12) * 5, x = Math.sin(a) * r, z = Math.cos(a) * r - 1.5;
      if (z > 6 && Math.abs(x) < 4.5) continue;
      bush[i % 2].push([x, z, 0.8 + hash(i, 13) * 0.6, hash(i, 14) * TAU]);
    }
    for (let i = 0; i < T.grass; i++) {
      const a = hash(i, 21) * TAU, r = 10.8 + Math.pow(hash(i, 22), 1.4) * 22, x = Math.sin(a) * r, z = Math.cos(a) * r - 1.5;
      if (z > 9 && Math.abs(x) < 2.2) continue;
      grass[i % 3].push([x, z, 0.8 + hash(i, 23) * 0.7, hash(i, 24) * TAU]);
    }
    const D = IslandNature.DEFS, Sm = IslandNature.SMALL, wind = T.id !== 'low';
    trees.forEach((l, v) => put(D.broad(v, pal), l, { wind: wind ? [0.035, 1.2] : null, grain: 0.12, scale: 3, rough: 0.9 }));
    put(D.poplar(0, pal), pops, { wind: wind ? [0.03, 1.0] : null, grain: 0.12, scale: 3, rough: 0.9 });
    bush.forEach((l, v) => put((v ? Sm.flowerBush : Sm.bush)(v, pal), l, { wind: wind ? [0.05, 0.2] : null, grain: 0.1, scale: 3, rough: 0.9 }));
    grass.forEach((l, v) => put(Sm.grass(v, pal), l, { wind: wind ? [0.9, 0] : null, grain: 0, noShadow: true }));
    return out;
  }
  const groundAt = (x, z) => { const r = Math.hypot(x, z + 2); if (r < 15) return 0; const n = IslandWorld.fbm(x * 0.06, z * 0.06); return Math.max(-0.4, sstep(15, 55, r) * (n * 9 - 1.5) + sstep(60, 110, r) * 14 * n) - 0.02; };
  /* 天上的雲 */
  function clouds(scene, T) {
    const m = K().material('flat', {}), grp = new THREE.Group();
    for (let i = 0; i < 9; i++) {
      const g = K().blob(500 + i, 5, 1, 0.55).clone(), n = g.attributes.position.count, c = new Float32Array(n * 3);
      for (let j = 0; j < n; j++) { const y = g.attributes.position.getY(j); const k = 0.86 + Math.max(0, y) * 0.16; c[j * 3] = k; c[j * 3 + 1] = k; c[j * 3 + 2] = Math.min(1, k * 1.02); }
      g.setAttribute('color', new THREE.BufferAttribute(c, 3));
      const me = new THREE.Mesh(g, m), a = -0.9 + i * 0.22;
      me.position.set(Math.sin(a) * 95, 30 + hash(i, 9) * 18, Math.cos(a) * -95 - 10); me.scale.set(9 + hash(i, 1) * 6, 3.2 + hash(i, 2) * 2, 5);
      grp.add(me);
    }
    scene.add(grp); return grp;
  }
  /* 彩帶(慢慢飄下來,畫質低沒有) */
  function confetti(scene, T) {
    if (!T.conf) return null;
    const n = T.conf, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), seed = [];
    const C = [0xff5a6e, 0xffd25a, 0x5ad0ff, 0x8aff9a, 0xffffff, 0xc89aff].map(lin);
    for (let i = 0; i < n; i++) { seed.push([(hash(i, 1) - 0.5) * 12, hash(i, 2) * 8, (hash(i, 3) - 0.5) * 6 - 0.5, 0.3 + hash(i, 4) * 0.4, hash(i, 5) * TAU]);
      const c = C[i % C.length]; col.set([c.r, c.g, c.b], i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const pts = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.13, vertexColors: true, toneMapped: false, transparent: true, opacity: 0.95, depthWrite: false }));
    pts.frustumCulled = false; scene.add(pts);
    return { pts, seed, tick(t) { for (let i = 0; i < n; i++) { const s = seed[i], y = 8.5 - ((s[1] + t * s[3]) % 8.5);
      pos[i * 3] = s[0] + Math.sin(t * 1.3 + s[4]) * 0.35; pos[i * 3 + 1] = y + 0.6; pos[i * 3 + 2] = s[2] + Math.cos(t * 1.1 + s[4]) * 0.25; }
      g.attributes.position.needsUpdate = true; } };
  }
  function canvasTex(w, h, draw) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t;
  }
  /* 環境光反射:天空的漸層做一張 PMREM(金屬的獎盃、金邊才有反光) */
  function envMap(r) {
    try {
      const es = new THREE.Scene(), g = new THREE.SphereGeometry(10, 24, 12), cs = [], pa = g.attributes.position;
      for (let i = 0; i < pa.count; i++) { const y = pa.getY(i) / 10, c = y > 0 ? lin(P.haze).lerp(lin(P.skyTop), Math.min(1, y * 1.4)) : lin(P.grass).multiplyScalar(0.55); cs.push(c.r, c.g, c.b); }
      g.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3));
      const m = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide }); es.add(new THREE.Mesh(g, m));
      const pm = new THREE.PMREMGenerator(r), tex = pm.fromScene(es, 0.02).texture; pm.dispose(); g.dispose(); m.dispose();
      return tex;
    } catch (e) { return null; }
  }

  /* 金子自己的反光環境:上面亮白、地平線暖黃、下面深咖啡(像攝影棚打光)。
     用場景的天空去反光,金色會被藍天綠地染成橄欖色 */
  function goldEnv(r) {
    try {
      const es = new THREE.Scene(), g = new THREE.SphereGeometry(10, 32, 16), cs = [], pa = g.attributes.position;
      for (let i = 0; i < pa.count; i++) {
        const x = pa.getX(i) / 10, y = pa.getY(i) / 10, band = Math.max(0, 1 - Math.abs(y - 0.35) * 6) * (0.6 + 0.4 * Math.cos(x * 9));
        const c = y > 0 ? new THREE.Color(0xfff0c8).lerp(new THREE.Color(0xffffff), Math.min(1, y * 1.6)) : new THREE.Color(0x4a3018).lerp(new THREE.Color(0x1a1008), Math.min(1, -y * 2));
        c.multiplyScalar(1 + band * 1.5); cs.push(c.r, c.g, c.b);
      }
      g.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3));
      const m = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide }); es.add(new THREE.Mesh(g, m));
      const pm = new THREE.PMREMGenerator(r), tex = pm.fromScene(es, 0.03).texture; pm.dispose(); g.dispose(); m.dispose();
      return tex;
    } catch (e) { return null; }
  }

  /* ================= 石碑(第 4~10 名刻在上面) ================= */
  function stele(T) {
    const b = new (K().Builder)(31); b.ao = 0.16;
    b.add(K().bbox(4.4, 0.5, 1.4, 0.06), P.stoneDark, { y: 0.25 }).add(K().bbox(4.0, 0.3, 1.2, 0.05), P.stone2, { y: 0.65 });
    b.add(K().bbox(3.6, 4.6, 0.7, 0.08), 0x5a6068, { y: 3.1, grad: 0.15 });          // 深色石板
    b.add(K().bbox(3.9, 0.36, 0.86, 0.06), P.stone2, { y: 5.55 });
    for (const [w, h, x, y] of [[3.34, 0.1, 0, 4.86], [3.34, 0.1, 0, 0.84], [0.1, 4.0, -1.62, 2.85], [0.1, 4.0, 1.62, 2.85]]) b.add(K().bbox(w, h, 0.12, 0.02), P.gold, { x, y, z: 0.36, tone: 0 });   // 碑面的金框
    for (const sx of [-1, 1]) { b.add(K().bbox(0.3, 4.6, 0.86, 0.05), P.stone2, { x: sx * 1.85, y: 3.1 }); b.add(K().sph(0.2, 10, 8), P.gold, { x: sx * 1.85, y: 5.85, tone: 0 }); }
    for (let i = 0; i < 6; i++) b.add(K().blob(600 + i, 3, 1, 0.7), i % 2 ? P.leafB : P.leafA, { x: -2 + i * 0.8, y: 0.75, z: 0.75, s: 0.32, grad: 0.4 });
    const grp = b.build(T.id, { mat: { grain: 0.16, scale: 2.8, rough: 0.7 } });
    grp.traverse(o => { if (o.isMesh) { o.castShadow = T.shadow; o.receiveShadow = true; } });
    /* 直拿時石碑站到台後面的高台上(台座) */
    const pb = new (K().Builder)(33); pb.ao = 0.1;
    pb.add(K().bbox(5.0, 4.2, 2.2, 0.08), P.stone2, { y: -2.1, grad: 0.25 }).add(K().bbox(5.3, 0.2, 2.5, 0.05), P.stone, { y: -0.1 });
    for (let i = 0; i < 6; i++) pb.add(K().bbox(5.06, 0.06, 2.26, 0.01), P.stoneDark, { y: -3.9 + i * 0.65 });
    const plinth = pb.build(T.id, { mat: { grain: 0.14, scale: 2.4 } }); plinth.visible = false;
    plinth.traverse(o => { if (o.isMesh) { o.castShadow = T.shadow; o.receiveShadow = true; } });
    grp.add(plinth); grp.userData.plinth = plinth;
    /* 碑面(字是 HTML,這裡只是點得到的面) */
    const face = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.9), new THREE.MeshBasicMaterial({ visible: false }));
    face.position.set(0, 2.85, 0.36); face.userData.hit = 'stele'; grp.add(face);
    grp.userData.face = { w: 3.2, h: 3.9, y: 2.85, z: 0.37 };
    return grp;
  }
  /* 旗架:一個榜一面旗(旗子是點得到的東西) */
  function flagStand(T, tabs, active) {
    const grp = new THREE.Group(), b = new (K().Builder)(41); b.ao = 0.18;
    const n = Math.max(1, tabs.length), W = n * 1.5 + 0.6;
    b.add(K().bbox(W + 0.4, 0.4, 1.0, 0.05), P.stoneDark, { y: 0.2 });
    for (const sx of [-1, 1]) { b.add(K().bcyl(0.12, 0.14, 5.4, 10, 0.02), P.wood, { x: sx * W / 2, y: 2.9 }); b.add(K().sph(0.18, 10, 8), P.gold, { x: sx * W / 2, y: 5.7, tone: 0 }); }
    b.add(K().bcyl(0.08, 0.08, W, 10, 0.01), P.wood, { y: 5.35, rz: Math.PI / 2 });
    const solid = b.build(T.id, { mat: { grain: 0.14, scale: 3 } });
    solid.traverse(o => { if (o.isMesh) { o.castShadow = T.shadow; o.receiveShadow = true; } });
    grp.add(solid);
    const flags = [];
    tabs.forEach((t, i) => {
      const on = t.id === active, x = -W / 2 + 0.3 + 0.75 + i * 1.5;
      const tex = canvasTex(256, 384, c => { const g = c.getContext('2d'), w = c.width, h = c.height;
        const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, on ? '#e2525f' : '#4f8f97'); gr.addColorStop(1, on ? '#a8303d' : '#2f5e66');
        g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, 0); g.lineTo(w, h); g.lineTo(w / 2, h - 60); g.lineTo(0, h); g.closePath(); g.fill();
        g.strokeStyle = on ? '#ffd66b' : '#cfe8e6'; g.lineWidth = 10; g.stroke();
        g.fillStyle = '#fff6e0'; g.font = '96px serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(t.id === 'group' ? '👥' : t.id === 'star' ? '⭐' : '🏅', w / 2, 98);
        g.font = '700 70px "Huninn", "PingFang TC", "Noto Sans TC", sans-serif'; g.shadowColor = 'rgba(0,0,0,0.45)'; g.shadowBlur = 6; g.shadowOffsetY = 3;
        g.fillText(t.name, w / 2, 222); });
      const geo = new THREE.PlaneGeometry(1.25, 1.9, 4, 6);
      const m = new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.85, emissive: new THREE.Color(0), emissiveMap: tex, emissiveIntensity: 0 });
      m.onBeforeCompile = sh => { sh.uniforms.islTime = K().U.time; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float islTime;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>\n float t = (0.95 - position.y) / 1.9; transformed.z += sin(islTime * 2.0 + position.y * 2.0 + ${i.toFixed(1)}) * 0.08 * t;`); };
      const f = new THREE.Mesh(geo, m); f.position.set(x, on ? 4.25 : 4.4, 0.02); f.userData.hit = 'tab'; f.userData.tab = t.id; f.castShadow = T.shadow;
      f.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.4 });
      grp.add(f); flags.push(f);
      const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 5.35 - (f.position.y + 0.95), 4), new THREE.MeshStandardMaterial({ color: lin(0xe8dcc4) }));
      rope.position.set(x, (5.35 + f.position.y + 0.95) / 2, 0); grp.add(rope);
    });
    grp.userData.flags = flags;
    /* 直拿時旗架站到石碑旁邊的高台上 */
    const pb = new (K().Builder)(43); pb.ao = 0.1;
    pb.add(K().bbox(W + 0.6, 3.2, 1.4, 0.08), P.stone2, { y: -1.6, grad: 0.25 });
    for (let i = 0; i < 5; i++) pb.add(K().bbox(W + 0.66, 0.06, 1.46, 0.01), P.stoneDark, { y: -3.0 + i * 0.6 });
    const ped = pb.build(T.id, { mat: { grain: 0.14, scale: 2.4 } }); ped.visible = false;
    ped.traverse(o => { if (o.isMesh) { o.castShadow = T.shadow; o.receiveShadow = true; } });
    grp.add(ped); grp.userData.ped = ped;
    return grp;
  }

  /* ================= 頒獎台上的東西(名次變了才重蓋) ================= */
  function slotX(i, n) { return n === 1 ? [0] : n === 2 ? [0, -2.65] : [0, -2.65, 2.65]; }
  function podium(T, top, gold, metals) {
    const grp = new THREE.Group();
    /* 台座:兩層石階 + 前面的階梯 */
    const b = new (K().Builder)(51); b.ao = 0.14;
    b.add(K().bbox(9.4, 0.32, 4.4, 0.06), P.stone2, { y: 0.16 + 0.26 }).add(K().bbox(8.6, 0.3, 3.7, 0.06), P.stone, { y: 0.47 + 0.26 });
    b.add(K().bbox(9.5, 0.06, 4.5, 0.02), P.goldDark, { y: 0.6, tone: 0 });
    for (let s = 0; s < 3; s++) b.add(K().bbox(3.2 - s * 0.2, 0.2, 0.5, 0.03), s % 2 ? P.stone2 : P.stone, { y: 0.36 + s * 0.2, z: 2.55 - s * 0.32 });
    // 兩邊的紅地毯
    b.add(K().bbox(2.2, 0.04, 6, 0.01), P.red, { y: 0.3, z: 5.2, tone: 0.02 }); b.add(K().bbox(2.36, 0.03, 6, 0.01), P.gold, { y: 0.29, z: 5.2, tone: 0 });
    const base = b.build(T.id, { mat: { grain: 0.12, scale: 2.4, rough: 0.7 } });
    base.traverse(o => { if (o.isMesh) { o.castShadow = T.shadow; o.receiveShadow = true; } });
    grp.add(base);
    const y0 = 0.88, slots = [];
    const xs = slotX(0, top.length);
    top.forEach((row, i) => {
      const r = Math.min(3, row.rank), H = HEIGHT[r], x = xs[i], s = new THREE.Group(); s.position.set(x, y0, 0);
      const marble = new THREE.MeshStandardMaterial({ color: lin(P.marble), roughness: 0.42, metalness: 0, emissive: new THREE.Color(0), envMapIntensity: 0.7 });
      marble.onBeforeCompile = sh => K().addGrain(sh, 0.08, 3.2);
      const body = new THREE.Mesh(K().bbox(2.4, H, 2.3, 0.08), marble); body.position.y = H / 2; body.castShadow = T.shadow; body.receiveShadow = true; s.add(body);
      const trimM = metals[r];
      for (const yy of [0.12, H - 0.14]) { const tr = new THREE.Mesh(K().bbox(2.5, 0.12, 2.4, 0.03), trimM); tr.position.y = yy; s.add(tr); }
      /* 前面的號碼牌(和名次一樣:同分就是同一個號碼) */
      const tex = canvasTex(256, 256, c => { const g = c.getContext('2d');
        const gr = g.createRadialGradient(110, 100, 10, 128, 128, 124); gr.addColorStop(0, r === 1 ? '#fff0b0' : r === 2 ? '#ffffff' : '#ffd7b0'); gr.addColorStop(1, r === 1 ? '#c8902a' : r === 2 ? '#9aa2ae' : '#a8622e');
        g.fillStyle = gr; g.beginPath(); g.arc(128, 128, 120, 0, TAU); g.fill();
        g.lineWidth = 10; g.strokeStyle = 'rgba(80,50,10,0.55)'; g.beginPath(); g.arc(128, 128, 100, 0, TAU); g.stroke();
        g.fillStyle = r === 2 ? '#4a5260' : '#5a3410'; g.font = '700 150px "Huninn", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(row.rank), 128, 138); });
      const plate = new THREE.Mesh(new THREE.CircleGeometry(0.58, 40), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35, metalness: 0.2 }));
      plate.position.set(0, Math.min(H * 0.55, H - 0.7), 1.16); s.add(plate);
      /* 自己:台頂一圈光 */
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.05, 8, 48), new THREE.MeshBasicMaterial({ color: lin(0xffe08a), toneMapped: false, transparent: true, opacity: 0.9 }));
      ring.rotation.x = -Math.PI / 2; ring.position.y = H + 0.04; ring.visible = false; s.add(ring);
      /* 接觸陰影 */
      const sh = new THREE.Mesh(new THREE.CircleGeometry(0.75, 24), new THREE.MeshBasicMaterial({ map: shadowTex(), transparent: true, depthWrite: false, opacity: 0.5 }));
      sh.rotation.x = -Math.PI / 2; sh.position.y = H + 0.012; s.add(sh);
      body.userData.hit = 'slot'; body.userData.slot = i; plate.userData.hit = 'slot'; plate.userData.slot = i;
      grp.add(s);
      slots.push({ row, g: s, top: H + y0, x, marble, ring, figH: r === 1 ? 2.35 : 2.05, fig: null });
    });
    return { grp, slots };
  }
  let _shadow = null;
  function shadowTex() {
    if (_shadow) return _shadow;
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 2, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,0.7)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    _shadow = new THREE.CanvasTexture(c); return _shadow;
  }

  /* 立牌的圖:插畫外面描一圈白邊(壓克力立牌的樣子)。圖還沒載好或讀不到像素(跨網域)就用原圖 */
  function standeeTex(tex) {
    const im = tex && tex.image; if (!im || !im.width) return null;
    try {
      const k = Math.min(1, 512 / Math.max(im.width, im.height)), w = Math.round(im.width * k), h = Math.round(im.height * k), pad = Math.round(Math.max(w, h) * 0.04);
      const c = document.createElement('canvas'); c.width = w + pad * 2; c.height = h + pad * 2; const g = c.getContext('2d');
      for (let i = 0; i < 16; i++) { const an = i / 16 * TAU; g.drawImage(im, pad + Math.cos(an) * pad * 0.8, pad + Math.sin(an) * pad * 0.8, w, h); }
      g.globalCompositeOperation = 'source-in'; g.fillStyle = '#ffffff'; g.fillRect(0, 0, c.width, c.height);
      g.globalCompositeOperation = 'source-over'; g.drawImage(im, pad, pad, w, h);
      g.getImageData(0, 0, 1, 1);   // 跨網域的圖讀不到:丟例外,改用原圖
      const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t;
    } catch (e) { return null; }
  }
  /* 站在台上的:有 3D 模型的守護獸用模型,其他用插畫立牌;小組榜是一面組旗 */
  const MODEL_OK = ['bear-guardian', 'cat-guardian', 'deer-guardian', 'macaque-guardian', 'serow-guardian'];
  function modelKey(src) {
    const m = /([a-z0-9]+-(?:egg|baby|adult|guardian))\.[a-z]+(?:\?|$)/.exec(src || '');
    return m && MODEL_OK.includes(m[1]) && typeof PetRoom !== 'undefined' ? m[1] : null;
  }
  function figure(slot, info, T, done) {
    const s = slot, H = s.figH;
    if (info.group) {
      const g = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.2, 8), new THREE.MeshStandardMaterial({ color: lin(P.wood), roughness: 0.8 })); pole.position.y = 1.1; g.add(pole);
      const tex = canvasTex(256, 320, c => { const x = c.getContext('2d'), w = c.width, h = c.height;
        x.fillStyle = ['#d8444f', '#2f8a86', '#e0a32a', '#6a5ac8', '#3a8a4a', '#c8608a'][info.idx % 6]; x.beginPath(); x.moveTo(0, 0); x.lineTo(w, 0); x.lineTo(w, h - 70); x.lineTo(w / 2, h); x.lineTo(0, h - 70); x.closePath(); x.fill();
        x.strokeStyle = '#ffe08a'; x.lineWidth = 12; x.stroke(); x.fillStyle = '#fff6e0'; x.font = '700 150px "Huninn", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(info.idx + 1), w / 2, 130); });
      const m = new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.85 });
      const fl = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.38), m); fl.position.set(0, 1.45, 0.06); fl.castShadow = T.shadow; g.add(fl);
      fl.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.4 });
      g.position.y = s.top - 0.88; s.g.add(g); s.fig = g; s.headY = s.top + 2.3; done(); return;
    }
    const key = modelKey(info.src);
    const sprite = () => {
      /* 3.58.0:沒有 3D 模型的守護獸做成「壓克力立牌」:插畫外面一圈白邊,背後疊幾層做出厚度(轉一點角度就看得到側邊),
         腳下一塊透明壓克力底座 + 一圈影子。原本是一張薄紙片直接站在台上 */
      const make = tex0 => {
        const tex = standeeTex(tex0) || tex0;
        const a = tex.image ? tex.image.width / tex.image.height : 1, PW = H * a * 1.08, PH = H * 1.08;
        const m = new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.35, roughness: 0.55, side: THREE.FrontSide });
        const pl = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), m); pl.position.y = PH / 2 + 0.1; pl.castShadow = T.shadow;
        pl.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.35 });
        pl.userData.billboard = true; pl.userData.hit = 'slot'; pl.userData.slot = s.index;
        const edge = new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.35, roughness: 0.4, color: lin(0xb9c4cc), side: THREE.DoubleSide });
        for (let i = 1; i <= 2; i++) { const b = new THREE.Mesh(pl.geometry, edge); b.position.z = -0.022 * i; b.position.x = 0.018 * i; b.position.y = -0.022 * i;   // 3.60.0 往右下錯開一點:正面也看得到一圈灰色的側邊   // 兩層就看得出厚度(3.59.0 從 5 層減下來,少畫幾次)
          b.userData.hit = 'slot'; b.userData.slot = s.index; pl.add(b); }
        const g = new THREE.Group(); g.add(pl);
        const baseW = Math.min(PW * 0.62, 1.5);
        const base = new THREE.Mesh(new THREE.BoxGeometry(baseW, 0.1, 0.5), new THREE.MeshStandardMaterial({ color: lin(0xe8f4ff), transparent: true, opacity: 0.55, roughness: 0.08, metalness: 0.1, envMapIntensity: 1.4 }));
        base.position.y = 0.05; g.add(base);
        const sh = new THREE.Mesh(new THREE.CircleGeometry(0.62, 24), new THREE.MeshBasicMaterial({ map: shadowTex(), transparent: true, depthWrite: false, opacity: 0.45 }));
        sh.rotation.x = -Math.PI / 2; sh.position.y = 0.012; sh.scale.set(Math.max(1, baseW / 1.1), 0.55, 1); g.add(sh);
        g.position.y = s.top - 0.88; s.g.add(g); s.fig = g; s.headY = s.top + PH + 0.15; done();
      };
      const emoji = () => make(canvasTex(256, 256, c => { const g = c.getContext('2d'); g.font = '200px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(info.emoji || '🐾', 128, 140); }));
      if (!info.src) { emoji(); return; }
      new THREE.TextureLoader().load(info.src, t => { t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; make(t); }, undefined, emoji);
    };
    if (!key) { sprite(); return; }
    Promise.all([PetRoom.loadJs(PetRoom.GLTF_SRC), PetRoom.loadJs(ART_BASE + 'pets3d/' + key + '.js')]).then(([a, b]) => {
      const b64 = a && b && window.PET_MODEL_DATA && window.PET_MODEL_DATA[key];
      if (!b64 || !THREE.GLTFLoader || s.dead) { if (!s.dead) sprite(); return; }
      const bin = atob(b64), buf = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
      new THREE.GLTFLoader().parse(buf.buffer, '', gl => {
        if (s.dead) return;
        const o = gl.scene, box = PetRoom.skinnedBox(o), k = H * 0.92 / Math.max(1e-4, box.max.y - box.min.y);
        o.scale.setScalar(k); o.position.y = -box.min.y * k;
        o.traverse(m => { if (m.isMesh) { m.castShadow = T.shadow; m.frustumCulled = false; m.userData.hit = 'slot'; m.userData.slot = s.index; } });
        const g = new THREE.Group(); g.add(o); g.rotation.y = 0.25 * (s.x > 0 ? -1 : s.x < 0 ? 1 : 0);
        /* 沒有站姿的動作:把走路停在第一格,看起來像站好(不是 T 字) */
        const walk = gl.animations.find(c => /walk/i.test(c.name)) || gl.animations[0];
        if (walk) { const mx = new THREE.AnimationMixer(o), act = mx.clipAction(walk); act.play(); mx.setTime(0.05); act.paused = true; s.mixer = mx; }
        g.position.y = s.top - 0.88; s.g.add(g); s.fig = g; s.headY = s.top + H * 0.92 + 0.05; done();
      }, () => { if (!s.dead) sprite(); });
    });
  }

  /* ================= HTML:牌子、石碑、旗子的字、緞帶、卡片 ================= */
  function homography(el, w, h, q) {
    const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q;
    const dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3, den = dx1 * dy2 - dx2 * dy1;
    if (Math.abs(den) < 1e-9) return;
    const g = (sx * dy2 - dx2 * sy) / den, hh = (dx1 * sy - sx * dy1) / den;
    const a = x1 - x0 + g * x1, b = x3 - x0 + hh * x3, c = x0, d = y1 - y0 + g * y1, e = y3 - y0 + hh * y3, f = y0;
    el.style.transform = `matrix3d(${[a / w, d / w, 0, g / w, b / h, e / h, 0, hh / h, 0, 0, 1, 0, c, f, 0, 1].map(v => +v.toFixed(6)).join(',')})`;
  }

  /* ================= 掛上去 ================= */
  function mount(host, A, opts) {
    const r = typeof SceneRoom3D !== 'undefined' ? SceneRoom3D.renderer() : null;
    if (!r || typeof IslandKit === 'undefined' || typeof IslandNature === 'undefined' || typeof IslandWorld === 'undefined') return null;
    const T = tier(), anim = T.anim && !still();
    const prevPR = r.getPixelRatio(), prevShadow = r.shadowMap.enabled, prevType = r.shadowMap.type;
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, T.pr));
    r.shadowMap.enabled = T.shadow; r.shadowMap.type = T.id === 'high' ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
    const scene = new THREE.Scene();
    scene.background = lin(P.haze); scene.fog = new THREE.Fog(lin(P.haze), 50, 150);
    const env = T.env ? envMap(r) : null; if (env) scene.environment = env;
    scene.add(new THREE.HemisphereLight(lin(0xdff0ff), lin(0x6a7a4a), 0.62));
    const sun = new THREE.DirectionalLight(lin(0xfff0d8), 1.25); sun.position.set(-12, 22, 14); sun.target.position.set(0, 1.5, -1);
    if (T.shadow) { sun.castShadow = true; sun.shadow.mapSize.set(T.size, T.size); const sc = sun.shadow.camera; sc.left = -16; sc.right = 16; sc.top = 14; sc.bottom = -10; sc.near = 5; sc.far = 60; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; }
    scene.add(sun, sun.target);
    /* 3.58.0:真正的金色(深一點的金、高金屬感、亮的反光);原本偏淡黃,看起來像塑膠 */
    const gold = new THREE.MeshStandardMaterial({ color: lin(0xe9a520), metalness: 0.95, roughness: 0.2, envMapIntensity: 1.7, emissive: lin(0x3a2200) });
    const metals = { 1: gold, 2: new THREE.MeshStandardMaterial({ color: lin(P.silver), metalness: 0.9, roughness: 0.3, envMapIntensity: 1.1 }), 3: new THREE.MeshStandardMaterial({ color: lin(P.bronze), metalness: 0.85, roughness: 0.35, envMapIntensity: 1.0 }) };
    const gEnv = T.env ? goldEnv(r) : null; if (gEnv) { gold.envMap = gEnv; gold.envMapIntensity = 1.25; }
    if (!env) { Object.values(metals).forEach(m => { m.metalness = 0.35; m.roughness = 0.45; }); gold.color.copy(lin(0xf2b230)); gold.emissive.copy(lin(0x4a2c00)); }
    skyDome(scene); ground(scene, T); plaza(scene, T);
    const deco = colonnade(scene, T, gold);
    const flames = planters(scene, T);
    const plants = flora(scene, T);
    const cloud = clouds(scene, T);
    const conf = confetti(scene, T);
    const st = stele(T); scene.add(st);
    let flagsG = null, pod = null;

    const cam = new THREE.PerspectiveCamera(45, 1, 0.1, 400), look = new THREE.Vector3();
    host.appendChild(r.domElement);
    const ui = document.createElement('div'); ui.className = 'sr-ui'; ui.id = 'sceneRank';
    ui.innerHTML = `<div class="sr-stele"><div class="sr-stele-in scn-tok"></div></div><div class="sr-plaques"></div><div class="sr-tabs"></div><div class="sr-me-wrap"></div><div class="sr-empty-wrap"></div><div class="sr-pop" hidden></div>`;
    document.body.appendChild(ui);
    const $ = s => ui.querySelector(s);
    let layout = '', data = null, sig = '', tabSig = '', alive = true, dirty = true, hover = null, t = 0;

    /* 版面:寬螢幕石碑在右、旗架在左;直拿兩個都在台的後面 */
    const v = new THREE.Vector3();
    /* 3.60.0 直拿:台上的守護獸放大一點(寬度已經頂到,只能讓牠們自己大一點);名牌跟著抬高 */
    function figScale(sl) {
      if (!sl.fig) return; const fwNow = (host.clientWidth || innerWidth) - (opts && opts.left ? opts.left() : 0), k = layout === 'tall' && fwNow < 500 ? 1.08 : 1, base = sl.top - 0.88;
      if (sl.head0 == null) sl.head0 = sl.headY;
      sl.figK = k; sl.fig.scale.setScalar(k); sl.headY = base + (sl.head0 - base) * k;
    }
    function relayout() {
      const w = host.clientWidth || innerWidth, h = host.clientHeight || innerHeight, l = opts && opts.left ? opts.left() : 0;
      const asp = (w - l) / h, L = asp < 1.05 ? 'tall' : asp < 1.55 ? 'mid' : h <= 520 ? 'short' : 'wide';   // short:手機橫拿(3.61.0),旗架和石碑往後收,鏡頭拉近頒獎台
      if (L !== layout) {
        layout = L;
        if (L === 'wide') { st.position.set(8.0, 0, -0.4); st.rotation.y = -0.3; if (flagsG) { flagsG.position.set(-8.0, 0, -0.6); flagsG.rotation.y = 0.42; } }
        else if (L === 'short') { st.position.set(7.0, 0, -5.2); st.rotation.y = -0.42; if (flagsG) { flagsG.position.set(-6.6, 0, -5.0); flagsG.rotation.y = 0.4; } }
        else if (L === 'mid') { st.position.set(6.4, 0, -1.6); st.rotation.y = -0.42; if (flagsG) { flagsG.position.set(-6.4, 0, -1.8); flagsG.rotation.y = 0.45; } }
        else { st.position.set(1.15, 4.55, -7.6);   // 3.60.0 抬高一點:放大的守護獸名牌才不會碰到「看完整名次」
          st.rotation.y = -0.06; if (flagsG) { flagsG.position.set(-3.3, 3.2, -8.4); flagsG.rotation.y = 0.12; flagsG.scale.setScalar(0.62); } }
        if (L !== 'tall') { st.scale.setScalar(L === 'mid' ? 1.0 : L === 'short' ? 0.82 : 1.12); if (flagsG) flagsG.scale.setScalar(L === 'mid' ? 0.9 : L === 'short' ? 0.78 : 1); }
        if (flagsG) flagsG.userData.ped.visible = L === 'tall';
        st.userData.plinth.visible = L === 'tall'; if (L === 'tall') st.scale.setScalar(1.15);
      }
      r.setSize(w, h, false); cam.aspect = w / h; cam.fov = L === 'tall' ? 52 : L === 'mid' ? 44 : 40;
      if (pod) pod.slots.forEach(figScale);
      const top = opts && opts.top ? opts.top() : 80;
      const fw = Math.max(200, w - l), fh = Math.max(200, h - top - 10), tv = Math.tan(cam.fov * Math.PI / 360);
      const box = L === 'short' ? { hw: 7.0, hh: 3.55, cy: 3.25, cz: -0.6 } : L === 'wide' ? { hw: 10.6, hh: 3.9, cy: 3.4, cz: -0.6 } : L === 'mid' ? { hw: 8.2, hh: 4.0, cy: 3.5, cz: -0.9 } : { hw: fw < 500 ? 4.15 : 4.6, hh: 6.2, cy: 5.6, cz: -2.6 };
      const d = Math.max(box.hw / (tv * fw / h), box.hh / (tv * fh / h)) * 1.02, el = L === 'tall' ? 0.16 : 0.13;
      look.set(0, box.cy, box.cz); cam.position.set(0, box.cy + Math.sin(el) * d, box.cz + Math.cos(el) * d); cam.lookAt(look);
      let oy = -(top - 10) / 2;
      cam.setViewOffset(w, h, -l / 2, oy, w, h); cam.updateProjectionMatrix();
      /* 直拿:寬度先頂到,上下多出來的空間放到上面(天空、石碑),台前的緞帶貼近畫面底下,不要台前一大片空地 */
      {
        cam.updateMatrixWorld(); v.set(0, 0.6, 3.4).project(cam);
        const yFront = (1 - v.y) / 2 * h, want = h - 64;
        v.set(0, L === 'tall' ? 10.95 : 10.4, L === 'tall' ? -7.6 : -14.5).project(cam);
        const yTop = (1 - v.y) / 2 * h, room = yTop - (top + 6);
        const sh = Math.min(want - yFront, L === 'tall' ? Infinity : room);
        if (sh > 0) { oy -= sh; cam.setViewOffset(w, h, -l / 2, oy, w, h); cam.updateProjectionMatrix(); }
      }
      dirty = true;
    }

    /* 資料 → 頒獎台、旗子、石碑、緞帶 */
    function update(A2) {
      const d = A2.rankData(), byId = new Map((A2.allStudents || []).map(s => [s.id, s]));
      const top = d.rows.slice(0, 3), rest = Leaderboard.restRows(d.rows, d.myId);
      const who = row => { if (d.mode === 'group') return { group: true, idx: +String(row.id).slice(1) || 0 };
        const s = byId.get(row.id); return { src: s ? PetEngine.getImageSrc(s) : '', emoji: s && s.pet && typeof STAGE_ICONS !== 'undefined' && STAGE_ICONS[s.pet] ? STAGE_ICONS[s.pet][PetEngine.getStage(s.totalPoints)] : '🐾' }; };
      const nsig = JSON.stringify([d.mode, d.myId, top.map(x => [x.id, x.name, x.score, x.rank, who(x).src]), rest.rest.map(x => [x.id, x.name, x.score, x.rank]), rest.me && [rest.me.id, rest.me.score, rest.me.rank], d.rows.length, d.groupsName]);
      const ntab = JSON.stringify([d.tabs, d.mode]);
      data = { d, top, rest, who };
      if (ntab !== tabSig) {
        tabSig = ntab;
        if (flagsG) { scene.remove(flagsG); disposeTree(flagsG); flagsG = null; }
        if (d.tabs.length) { flagsG = flagStand(T, d.tabs, d.mode); scene.add(flagsG); }
        layout = ''; relayout();
        $('.sr-tabs').innerHTML = d.tabs.map(x => `<button type="button" class="sr-tab ${x.id === d.mode ? 'is-on' : ''}" data-tab="${x.id}" aria-pressed="${x.id === d.mode}"><span>${esc(x.name)}</span></button>`).join('');
      }
      if (nsig === sig) return;
      sig = nsig;
      /* 頒獎台 */
      if (pod) { pod.slots.forEach(s => { s.dead = true; }); scene.remove(pod.grp); disposeTree(pod.grp); }
      pod = podium(T, top, gold, metals);
      pod.slots.forEach((s, i) => { s.index = i; s.g.traverse(o => { if (o.userData.hit === 'slot') o.userData.slot = i; }); s.ring.visible = s.row.id === d.myId;
        figure(s, Object.assign({}, who(s.row)), T, () => { s.born = t; figScale(s); dirty = true; place(); }); });
      scene.add(pod.grp);
      $('.sr-plaques').innerHTML = pod.slots.map((s, i) => `<button type="button" class="sr-plaque is-r${Math.min(3, s.row.rank)} ${s.row.id === d.myId ? 'is-me' : ''}" data-slot="${i}">
        <span class="sr-medal" aria-hidden="true">${MEDAL[Math.min(3, s.row.rank)]}</span><b>${esc(s.row.name)}</b><small>${esc(scoreText(s.row))}</small></button>`).join('');
      /* 石碑 */
      const rows = rest.rest.concat(rest.me ? [rest.me] : []);
      $('.sr-stele-in').innerHTML = `<div class="sr-stele-h">${d.mode === 'group' ? '其他小組' : '其他名次'}${d.groupsName ? `<small>依「${esc(d.groupsName)}」分組</small>` : ''}</div>
        <ol class="sr-stele-list ${rows.length + (rest.me && rest.rest.length ? 1 : 0) > 6 ? 'is-many' : ''}">${rows.length ? rows.map((x, i) => `${rest.me && i === rows.length - 1 && rest.rest.length ? '<li class="sr-gap" aria-hidden="true">⋯</li>' : ''}<li class="${x.id === d.myId ? 'is-me' : ''}"><span class="sr-no">${x.rank}</span><span class="sr-nm">${esc(x.name)}</span><span class="sr-sc">${esc(scoreText(x))}</span></li>`).join('')
          : `<li class="sr-none">${d.rows.length > 3 ? '' : '前三名以外還沒有人'}</li>`}</ol>
        <button type="button" class="sr-all" data-all>看完整名次</button>`;
      /* 緞帶:我的名次 */
      const me = d.rows.find(x => x.id === d.myId);
      $('.sr-me-wrap').innerHTML = me ? `<button type="button" class="sr-me" data-me><small>${esc(d.label)}</small><b>${me.rank}<i>/ ${d.rows.length}</i></b><span>${esc(scoreText(me))} · ${esc(Leaderboard.myRankNote(d.rows, me))}</span></button>` : '';
      $('.sr-empty-wrap').innerHTML = d.rows.length ? '' : `<div class="sr-empty"><b>${d.mode === 'star' ? '還沒有人拿到星星' : '還沒有人得分'}</b><span>被老師加分之後就會出現名次。</span></div>`;
      st.visible = true;
      dirty = true; place();
    }
    const scoreText = x => x.unit === '★' ? '★ ' + x.score : x.score + ' 分';

    /* 每一幀:世界座標 → 螢幕 */
    const proj = (x, y, z, o) => { v.set(x, y, z); if (o) o.localToWorld(v); v.project(cam); const w = host.clientWidth || innerWidth, h = host.clientHeight || innerHeight; return [(v.x + 1) / 2 * w, (1 - v.y) / 2 * h, v.z]; };
    function place() {
      if (!alive) return;
      st.updateMatrixWorld(true); if (flagsG) flagsG.updateMatrixWorld(true); if (pod) pod.grp.updateMatrixWorld(true);
      if (pod) {
        /* 名牌對在頭上;畫面很矮(手機橫拿)時名牌會碰到,中間那一塊往上讓開 */
        const els = [...ui.querySelectorAll('.sr-plaque')], pts = els.map((el, i) => { const s = pod.slots[i]; return s ? proj(s.x, s.headY || s.top + s.figH, 0) : [0, 0]; });
        const box = (i, dy) => { const w = els[i].offsetWidth, h = els[i].offsetHeight; return [pts[i][0] - w / 2, pts[i][1] - h + dy, pts[i][0] + w / 2, pts[i][1] + dy]; };
        let dy0 = 0;
        for (let j = 1; j < els.length; j++) { const a = box(0, dy0), b = box(j, 0); if (a[0] < b[2] + 4 && b[0] < a[2] + 4 && a[1] < b[3] + 4 && b[1] < a[3] + 4) dy0 -= a[3] - b[1] + 6; }
        els.forEach((el, i) => { const s = pod.slots[i]; if (!s) return; const dy = i === 0 ? dy0 : 0;
          el.style.transform = `translate(${pts[i][0].toFixed(1)}px, ${(pts[i][1] + dy).toFixed(1)}px) translate(-50%, -100%)`; el.classList.toggle('is-ready', !!s.fig); el.classList.toggle('is-lift', dy < 0); });
      }
      /* 石碑的字:貼在碑面上(四個角投影,matrix3d) */
      const f = st.userData.face, el = $('.sr-stele');
      const W = 360, H = W * f.h / f.w;
      el.style.width = W + 'px'; el.style.height = H + 'px';
      const q = [proj(-f.w / 2, f.y + f.h / 2, f.z, st), proj(f.w / 2, f.y + f.h / 2, f.z, st), proj(f.w / 2, f.y - f.h / 2, f.z, st), proj(-f.w / 2, f.y - f.h / 2, f.z, st)];
      homography(el, W, H, q);
      /* 碑在畫面上太小(手機)時,字放大、只留標題和「看完整名次」,點了打開大張的 */
      el.classList.toggle('is-compact', q[1][0] - q[0][0] < 150);
      /* 旗子:名字畫在旗面上,這顆按鈕是蓋在旗子上的透明按鈕(鍵盤也按得到) */
      const tabsEl = $('.sr-tabs');
      let small = false;
      if (flagsG && flagsG.userData.flags[0]) { const fl = flagsG.userData.flags[0], a = proj(fl.position.x - 0.62, fl.position.y, 0, flagsG), c = proj(fl.position.x + 0.62, fl.position.y, 0, flagsG); small = c[0] - a[0] < 54; }
      tabsEl.classList.toggle('is-chips', small);
      /* 旗子在畫面上太小(手機直拿):旗架上面掛一排看得清楚的牌子 */
      if (flagsG && small) { const [x0, y] = proj(0, 6.3, 0, st), half = (tabsEl.offsetWidth || 180) / 2, lo = (opts && opts.left ? opts.left() : 0) + 8 + half, hi = (host.clientWidth || innerWidth) - 8 - half;
        const x = layout === 'short' ? hi : Math.min(hi, Math.max(lo, x0));   // 手機橫拿:靠右上角,不要壓到第三名的名牌
        tabsEl.style.transform = `translate(${x.toFixed(1)}px, ${Math.max((opts && opts.top ? opts.top() : 76) + 44, y).toFixed(1)}px) translate(-50%, -100%)`;
        ui.querySelectorAll('.sr-tab').forEach(b => { b.style.transform = ''; b.style.width = ''; b.style.height = ''; }); }
      else tabsEl.style.transform = '';
      if (flagsG && !small) ui.querySelectorAll('.sr-tab').forEach((b, i) => { const fl = flagsG.userData.flags[i]; if (!fl) return;
        const a = proj(fl.position.x - 0.62, fl.position.y + 0.95, 0.05, flagsG), c = proj(fl.position.x + 0.62, fl.position.y - 0.95, 0.05, flagsG);
        b.style.width = Math.max(44, c[0] - a[0]).toFixed(1) + 'px'; b.style.height = Math.max(44, c[1] - a[1]).toFixed(1) + 'px';
        b.style.transform = `translate(${((a[0] + c[0]) / 2).toFixed(1)}px, ${((a[1] + c[1]) / 2).toFixed(1)}px) translate(-50%, -50%)`; });
      const mw = $('.sr-me'); if (mw) { const [x, y] = proj(0, 0.9, 2.9); mw.style.transform = `translate(${x.toFixed(1)}px, ${Math.min((host.clientHeight || innerHeight) - 70, y).toFixed(1)}px) translate(-50%, 0)`; }
      const em = $('.sr-empty'); if (em) { const [x, y] = proj(0, 2.2, 0); em.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`; }
    }
    function frame() {
      if (pod) pod.slots.forEach(s => { if (!s.fig) return; s.fig.children.forEach(c => { if (c.userData.billboard) { c.rotation.y = Math.atan2(cam.position.x - s.x, cam.position.z) * 0.6; } });
        if (s.born != null && anim) { const k = Math.min(1, (t - s.born) / 0.45); s.fig.scale.setScalar((0.6 + 0.4 * (1 - Math.pow(1 - k, 3))) * (s.figK || 1)); if (k >= 1) s.born = null; }
        if (anim) s.fig.position.y = s.top - 0.88 + Math.max(0, Math.sin(t * 2 + s.x)) * 0.025; });
      r.render(scene, cam); place();
    }
    let raf = 0, last = 0;
    const loop = now => {
      if (!alive) return; raf = requestAnimationFrame(loop);
      if (document.hidden) return;
      if (anim) { if (now - last < 33) return; const dt = Math.min(0.1, (now - (last || now)) / 1000); last = now; t += dt;
        K().U.time.value += dt; deco.star.rotation.y = t * 1.2; deco.cup.rotation.y = Math.sin(t * 0.4) * 0.12;
        flames.forEach((f, i) => { f.scale.set(1 + Math.sin(t * 9 + i) * 0.08, 1 + Math.sin(t * 7 + i * 2) * 0.15, 1); });
        cloud.position.x = Math.sin(t * 0.02) * 6; if (conf) conf.tick(t); dirty = true; }
      if (dirty) { dirty = false; frame(); }
    };

    /* 點、指:場景裡的東西 */
    const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
    function pick(e) {
      const rc = r.domElement.getBoundingClientRect(); ndc.set((e.clientX - rc.left) / rc.width * 2 - 1, -((e.clientY - rc.top) / rc.height) * 2 + 1);
      ray.setFromCamera(ndc, cam);
      const objs = []; if (pod) objs.push(pod.grp); if (flagsG) objs.push(flagsG); objs.push(st);
      const hit = ray.intersectObjects(objs, true).find(h => h.object.userData.hit);
      return hit ? hit.object.userData : null;
    }
    function setHover(hd) {
      const k = hd ? hd.hit + (hd.slot != null ? hd.slot : '') + (hd.tab || '') : null;
      if (k === hover) return; hover = k;
      if (pod) pod.slots.forEach((s, i) => { const on = hd && hd.hit === 'slot' && hd.slot === i; s.marble.emissive.set(on ? lin(0x3a2a10) : 0); const el = ui.querySelector(`.sr-plaque[data-slot="${i}"]`); if (el) el.classList.toggle('is-hover', !!on); });
      if (flagsG) flagsG.userData.flags.forEach(f => { f.material.emissiveIntensity = hd && hd.hit === 'tab' && hd.tab === f.userData.tab ? 0.35 : 0; f.material.emissive.set(0xffffff); });
      $('.sr-stele').classList.toggle('is-hover', !!(hd && hd.hit === 'stele'));
      r.domElement.style.cursor = hd ? 'pointer' : '';
      dirty = true;
    }
    let down = null;
    const onMove = e => { if (e.pointerType === 'mouse') setHover(pick(e)); };
    const onDown = e => { down = [e.clientX, e.clientY]; };
    const onUp = e => { if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 10) { down = null; return; } down = null; act(pick(e)); };
    r.domElement.addEventListener('pointermove', onMove); r.domElement.addEventListener('pointerdown', onDown); r.domElement.addEventListener('pointerup', onUp);
    ui.addEventListener('click', e => {
      const sl = e.target.closest('[data-slot]'); if (sl) { act({ hit: 'slot', slot: +sl.dataset.slot }); return; }
      const tb = e.target.closest('[data-tab]'); if (tb) { act({ hit: 'tab', tab: tb.dataset.tab }); return; }
      if (e.target.closest('[data-all]') || e.target.closest('.sr-stele')) { act({ hit: 'stele' }); return; }
      if (e.target.closest('[data-me]')) { act({ hit: 'me' }); return; }
      if (e.target.closest('[data-x]')) close();
    });
    ui.addEventListener('pointerover', e => { const sl = e.target.closest('[data-slot]'); if (sl) setHover({ hit: 'slot', slot: +sl.dataset.slot }); else if (e.target.closest('.sr-stele')) setHover({ hit: 'stele' }); else if (e.target.closest('[data-tab]')) setHover({ hit: 'tab', tab: e.target.closest('[data-tab]').dataset.tab }); });
    ui.addEventListener('pointerout', () => setHover(null));
    function act(hd) {
      if (!hd || !data) return;
      const { d } = data;
      if (hd.hit === 'tab') { if (hd.tab !== d.mode) A.setRankTab(hd.tab); return; }
      if (hd.hit === 'slot') { const s = pod && pod.slots[hd.slot]; if (s) open(slotCard(s.row)); return; }
      if (hd.hit === 'stele' || hd.hit === 'me') open(listCard());
    }
    function slotCard(row) {
      const { d } = data, tie = d.rows.filter(x => x.rank === row.rank).length > 1, gap = Leaderboard.gapOf(d.rows, row);
      const s = d.mode !== 'group' && (A.allStudents || []).find(x => x.id === row.id);
      return { title: `第 ${row.rank} 名${tie ? '(並列)' : ''}`, html: `<div class="sr-who">
        ${row.icon ? `<span class="sr-who-pet">${row.icon}</span>` : `<span class="sr-who-flag">${esc(row.name.replace(/[^0-9]/g, '') || '👥')}</span>`}
        <div class="sr-who-txt"><b>${esc(row.name)}${row.id === d.myId ? '<em>就是你</em>' : ''}</b>
          <span class="sr-who-score">${esc(scoreText(row))}</span>
          <span>${row.rank === 1 ? (tie ? '和其他人一起並列第一' : '目前第一名') : gap > 0 ? `離前一名差 ${gap} ${row.unit === '★' ? '顆星' : '分'}` : '和前一名同分'}</span>
          ${d.mode === 'group' ? `<span>${row.memberCount} 人 · 平均 ${row.average} 分</span><span class="sr-who-mem">${row.memberNames.map(esc).join('、')}</span>` : ''}
          ${s && s.pet && typeof PET_SPECIES !== 'undefined' ? `<span class="sr-who-sp">${esc((PET_SPECIES.find(p => p.id === s.pet) || {}).name || '')}</span>` : ''}</div></div>` };
    }
    function listCard() {
      const { d } = data, me = d.rows.find(x => x.id === d.myId);
      return { title: d.mode === 'group' ? '小組名次' : d.mode === 'star' ? '星星榜名次' : '名次', wide: true,
        html: `${me ? Leaderboard.renderMyRank(d.rows, d.myId, d.label) : ''}${d.rows.length > 3 ? Leaderboard.renderRest(d.rows, d.myId) : '<p class="sr-none">前三名以外還沒有人。</p>'}` };
    }
    function open(c) {
      const p = $('.sr-pop');
      p.innerHTML = `<div class="sr-scrim" data-x></div><div class="sr-card ${c.wide ? 'is-wide' : ''}" role="dialog" aria-modal="true" aria-label="${esc(c.title)}">
        <button type="button" class="sr-x" data-x aria-label="關閉">×</button><h3>${esc(c.title)}</h3><div class="sr-card-body scn-tok">${c.html}</div></div>`;
      p.hidden = false; const x = p.querySelector('.sr-x'); if (x) x.focus({ preventScroll: true });
    }
    function close() { const p = $('.sr-pop'); p.hidden = true; p.innerHTML = ''; }
    const onKey = e => { if (e.key === 'Escape') close(); };
    addEventListener('keydown', onKey);
    const onResize = () => { relayout(); frame(); };
    addEventListener('resize', onResize);

    function disposeTree(o) {
      o.traverse(m => { if (m.isMesh || m.isPoints) { if (m.userData.keepGeo !== true && m.geometry && !isCached(m.geometry)) m.geometry.dispose();
        [].concat(m.material || []).forEach(mt => { if (!isShared(mt)) { if (mt.map && mt.map !== _shadow) mt.map.dispose(); mt.dispose(); } });
        if (m.customDepthMaterial) m.customDepthMaterial.dispose(); } });
    }
    /* 島的工具箱快取的幾何、材質不能放掉(島回來還要用) */
    const isShared = m => Object.values(metals).includes(m) || (m && m.customProgramCacheKey && /^(solid|inst|glow|flat)/.test(m.customProgramCacheKey()));
    const isCached = () => false;

    relayout(); update(A); frame();
    raf = requestAnimationFrame(loop);
    return {
      webgl: true, native: true,
      update(A2) { update(A2); },
      refresh() { dirty = true; },
      info: () => ({ calls: r.info.render.calls, tris: r.info.render.triangles, tier: T.id }),
      /* 測試用:前三名在畫面上的位置與高度 */
      debug: () => pod ? pod.slots.map(s => ({ name: s.row.name, rank: s.row.rank, top: s.top, x: s.x, fig: !!s.fig })) : [],
      dispose() {
        alive = false; cancelAnimationFrame(raf);
        removeEventListener('resize', onResize); removeEventListener('keydown', onKey);
        r.domElement.removeEventListener('pointermove', onMove); r.domElement.removeEventListener('pointerdown', onDown); r.domElement.removeEventListener('pointerup', onUp);
        r.domElement.style.cursor = '';
        if (pod) pod.slots.forEach(s => { s.dead = true; });
        scene.traverse(o => { if (o.isInstancedMesh) o.dispose(); });
        disposeTree(scene);
        Object.values(metals).forEach(m => m.dispose());
        if (env) env.dispose(); if (gEnv) gEnv.dispose();
        if (r.domElement.parentNode) r.domElement.remove();
        ui.remove();
        r.setPixelRatio(prevPR); r.shadowMap.enabled = prevShadow; r.shadowMap.type = prevType;
      }
    };
  }

  return { mount };
})();
