/* ============================================
   島上的遊戲大廳 · 傳送門大廳(3.50.0)
   ────────────────────────────────────────────
   使用者 12/27:「你遊戲大廳如果真的要傳送門那就用後面的傳送門啊」「不需要右側突兀的文字框」。
   場景本身就是遊戲大廳:一個遊戲(ARC_GAMES 裡 ready 的)一道門,每一道長得不一樣——

     dungeon 秘儀地城   岩石與符文石砌成的地城入口,符文會亮
     cards   卡牌收藏   金框的大卡牌門,上面一把扇開的巨型卡牌,旁邊擺卡牌展示架
     puzzle  拼圖指揮隊 彩色拼圖塊疊成的門框,門楣上有會轉的齒輪,旁邊一張工作台
     其他    之後加的遊戲用石砌拱門 + 那個遊戲的圖示
     最後    「更多遊戲準備中」:木板封起來的空門(只是提示,點不進去)

   門的狀態(ArcHub.state,和原本那一頁同一份):開啟了 = 傳送門轉著光;還沒開啟 = 灰色的門 + 鎖;
   老師關掉 = 門口拉起繩子掛「維護中」。名牌在門頂、進度在門口,都是從 3D 位置投影的 HTML。
   點門:跳出木框卡片,裡面就是原本那張遊戲卡(ArcHub.cardHtml:封面、標籤、介紹、進度、
   「進入遊戲」/「用 N 點開啟」是原本的按鈕)。點門本身不會開啟、不會花積分。

   門比畫面放得下的多(手機、直拿):左右滑或按箭頭換門。
   遊戲大廳整個沒開(老師沒打開):每道門都封著,中間一塊告示牌。
============================================ */
const SceneArcade = (() => {
  const K = () => IslandKit;
  const lin = c => IslandKit.lin(c);
  const TAU = Math.PI * 2;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };

  const TIER = {
    low: { id: 'low', pr: 1, shadow: false, size: 0, anim: false, dust: 0, env: false },
    mid: { id: 'mid', pr: 1.25, shadow: true, size: 1024, anim: true, dust: 90, env: true },
    high: { id: 'high', pr: 1.6, shadow: true, size: 2048, anim: true, dust: 180, env: true }
  };
  function tier() {
    let v = null; try { v = localStorage.getItem('island-gfx'); } catch (e) { /* 無痕模式 */ }
    if (TIER[v]) return TIER[v];
    const coarse = (() => { try { return matchMedia('(pointer: coarse)').matches; } catch (e) { return false; } })();
    return coarse ? TIER.mid : TIER.high;
  }
  const still = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };

  const P = { floorA: 0x4a3c5a, floorB: 0x3a2e48, wall: 0x52445e, wallDark: 0x3a3046, stone: 0x8a7f90, stoneL: 0xa89eae, gold: 0xe6b84a, goldDark: 0x9a6a1e,
    wood: 0x8a5a34, woodDark: 0x5a3a22, red: 0xb8384a, rock: 0x6e6670, rockD: 0x4e4852, rune: 0x8ad8ff, leaf: 0x3f7a4a };
  const THEME = { dungeon: 0x7a8aff, cards: 0xffc45a, puzzle: 0x6ae08a };
  const OTHER = [0xff7ab0, 0x5ad8e8, 0xc89aff];
  const S = 5.8;   // 門與門的間距(公尺)

  function canvasTex(w, h, draw) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t;
  }
  function envMap(r) {
    try {
      const es = new THREE.Scene(), g = new THREE.SphereGeometry(10, 24, 12), cs = [], pa = g.attributes.position;
      for (let i = 0; i < pa.count; i++) { const y = pa.getY(i) / 10, c = y > 0 ? lin(0x6a5a8a).lerp(lin(0xffe0b0), Math.max(0, 1 - y * 2) * 0.4) : lin(0x2a2030); cs.push(c.r, c.g, c.b); }
      g.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3));
      const m = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide }); es.add(new THREE.Mesh(g, m));
      const pm = new THREE.PMREMGenerator(r), tex = pm.fromScene(es, 0.02).texture; pm.dispose(); g.dispose(); m.dispose(); return tex;
    } catch (e) { return null; }
  }
  /* 傳送門的漩渦(shader) */
  function swirl(color, dim) {
    return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, c: { value: lin(color) }, dim: { value: dim ? 1 : 0 } },
      vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float t; uniform vec3 c; uniform float dim; varying vec2 vU;
        void main(){ vec2 p = (vU - vec2(0.5, 0.42)) * vec2(2.0, 1.55); float r = length(p), a = atan(p.y, p.x);
          float s = sin(a * 3.0 + r * 10.0 - t * 2.0) * 0.5 + 0.5, s2 = sin(a * 5.0 - r * 7.0 + t * 1.3) * 0.5 + 0.5;
          vec3 col = mix(c * 0.55, c, s) + vec3(1.0) * pow(max(0.0, 1.0 - r * 1.25), 4.0) * 0.9 + c * s2 * 0.25;
          col = mix(col, vec3(dot(col, vec3(0.3, 0.59, 0.11))) * 0.45, dim);
          gl_FragColor = vec4(col, 0.96); }` });
  }

  /* ================= 大廳(進來時蓋一次,寬度跟著門的數量) ================= */
  function hall(scene, T, n) {
    const W = Math.max(11, n * S / 2 + 4), D = 11, H = 10, b = new (K().Builder)(201); b.ao = 0.18;
    /* 地板:兩色石板 + 中間的符文圓 */
    for (let x = -W; x < W; x += 1.6) for (let z = -6.2; z < D; z += 1.6) b.add(K().bbox(1.56, 0.12, 1.56, 0.03), ((Math.round(x / 1.6) + Math.round(z / 1.6)) & 1) ? P.floorA : P.floorB, { x: x + 0.8, y: -0.06, z: z + 0.8, tone: 0.05 });
    /* 後牆:石牆 + 壁柱 + 拱頂線腳 */
    b.add(K().bbox(W * 2 + 2, H, 0.6, 0.06), P.wall, { y: H / 2, z: -6.6, grad: 0.3 });
    for (let i = 0; i <= n; i++) { const x = (i - n / 2) * S;
      b.add(K().bbox(0.9, H, 0.9, 0.06), P.stone, { x, y: H / 2, z: -6.1, grad: 0.25 });
      /* 3.59.0 柱子:兩層柱礎、三道凹槽、柱頭的線腳與金色渦卷,一盞壁燈 */
      b.add(K().bbox(1.2, 0.3, 1.2, 0.05), P.stoneL, { x, y: 0.15, z: -6.1 }).add(K().bbox(1.04, 0.22, 1.04, 0.04), P.stone, { x, y: 0.41, z: -6.1 });
      for (const fx of [-0.24, 0, 0.24]) b.add(K().bbox(0.09, 5.8, 0.05, 0.02), P.wallDark, { x: x + fx, y: 3.65, z: -5.64, tone: 0.02 });
      b.add(K().bbox(1.04, 0.16, 1.04, 0.04), P.stoneL, { x, y: 6.82, z: -6.1 }).add(K().bbox(1.1, 0.3, 1.1, 0.05), P.gold, { x, y: 7.2, z: -6.1, tone: 0 });
      for (const sx of [-1, 1]) b.add(K().torus(0.14, 0.05, 6, 14), P.goldDark, { x: x + sx * 0.42, y: 6.98, z: -5.6, tone: 0 });
      b.add(K().bbox(0.16, 0.5, 0.22, 0.03), P.goldDark, { x, y: 4.7, z: -5.55, tone: 0 }).add(K().cyl(0.16, 0.1, 0.18, 10), P.gold, { x, y: 5.02, z: -5.42, tone: 0 });
      b.add(K().sph(0.13, 10, 8), 0xffc060, { x, y: 5.22, z: -5.42, glow: true }); }
    b.add(K().bbox(W * 2 + 2, 0.5, 1.2, 0.06), P.stoneL, { y: 7.6, z: -6.0 }); b.add(K().bbox(W * 2 + 2, 0.14, 1.26, 0.03), P.goldDark, { y: 7.92, z: -6.0, tone: 0 });
    /* 兩邊的牆(高窗) */
    for (const sx of [-1, 1]) {
      b.add(K().bbox(0.6, H, D * 2, 0.06), P.wallDark, { x: sx * (W + 0.3), y: H / 2, z: D / 2 - 6, grad: 0.3 });
      for (let k = 0; k < 3; k++) { const z = -3 + k * 4.2;
        b.add(K().bbox(0.2, 4.2, 1.8, 0.04), P.stone, { x: sx * W, y: 4.6, z }); b.add(K().plane(1.4, 3.8), 0x9ab8ff, { x: sx * (W - 0.12), y: 4.6, z, ry: -sx * Math.PI / 2, glow: true }); }
    }
    /* 天花板的拱樑 */
    for (let z = -5; z < D; z += 3.2) b.add(K().bbox(W * 2 + 1, 0.5, 0.5, 0.05), P.woodDark, { y: H - 0.5, z });
    const grp = b.build(T.id, { mat: { grain: 0.14, scale: 2.2, rough: 0.7 } });
    grp.traverse(o => { if (o.isMesh) { o.receiveShadow = true; o.castShadow = T.shadow; } });
    scene.add(grp);
    /* 3.59.0 牆面:石磚與磚縫(原本是一片平平的紫色),後牆和兩邊的牆都貼 */
    const brick = brickTex();
    const bw = new THREE.Mesh(new THREE.PlaneGeometry(W * 2 + 2, H), new THREE.MeshStandardMaterial({ map: brick.clone(), roughness: 0.92, color: lin(0xffffff) }));
    bw.material.map.needsUpdate = true; bw.material.map.repeat.set((W * 2 + 2) / 2.4, H / 1.2); bw.position.set(0, H / 2, -6.29); bw.receiveShadow = true; scene.add(bw);
    for (const sx of [-1, 1]) {
      const sm = new THREE.MeshStandardMaterial({ map: brick.clone(), roughness: 0.92, color: lin(0xd0c8d8) }); sm.map.needsUpdate = true; sm.map.repeat.set(D * 2 / 2.4, H / 1.2);
      const sw = new THREE.Mesh(new THREE.PlaneGeometry(D * 2, H), sm); sw.rotation.y = -sx * Math.PI / 2; sw.position.set(sx * (W - 0.01), H / 2, D / 2 - 6); sw.receiveShadow = true; scene.add(sw);
    }
    /* 中間的符文圓(會轉) */
    const rt = canvasTex(512, 512, c => { const g = c.getContext('2d'); g.translate(256, 256);
      g.strokeStyle = 'rgba(160,220,255,0.9)'; g.lineWidth = 6; [230, 196, 120].forEach(r => { g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); });
      g.fillStyle = 'rgba(190,235,255,0.95)'; g.font = '40px serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊ'.split('').forEach((ch, i) => { const a = i / 16 * TAU; g.save(); g.rotate(a); g.fillText(ch, 0, -213); g.restore(); });
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; g.beginPath(); g.moveTo(Math.cos(a) * 120, Math.sin(a) * 120); g.lineTo(Math.cos(a + 2.09) * 120, Math.sin(a + 2.09) * 120); g.stroke(); } });
    const ring = new THREE.Mesh(new THREE.CircleGeometry(3.0, 48), new THREE.MeshBasicMaterial({ map: rt, transparent: true, toneMapped: false, depthWrite: false, opacity: 0.75 }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(0, 0.02, 3.4); scene.add(ring);
    /* 吊燈 */
    const lamps = [];
    for (const x of [-W * 0.45, W * 0.45]) {
      const lb = new (K().Builder)(210 + x); lb.ao = 0;
      lb.add(K().torus(1.0, 0.06, 6, 28), P.goldDark, { y: 0, rx: Math.PI / 2, tone: 0 });
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; lb.add(K().cyl(0.05, 0.05, 0.22, 6), 0xfff0d0, { x: Math.cos(a), y: 0.12, z: Math.sin(a) }); lb.add(K().sph(0.09, 8, 6), 0xffd080, { x: Math.cos(a), y: 0.3, z: Math.sin(a), glow: true }); }
      lb.add(K().cyl(0.025, 0.025, 2.6, 4), 0x3a3030, { y: 1.3 });
      const lg = lb.build(T.id); lg.position.set(x, H - 2.0, 1.2); scene.add(lg); lamps.push(lg);
      const l = new THREE.PointLight(lin(0xffc880), 1.0, 16, 2); l.position.set(x, H - 2.4, 1.2); scene.add(l);
    }
    /* 地毯(每一道門前一條) */
    return { ring, lamps, W };
  }
  /* 石磚貼圖:一排錯開半塊,每塊深淺不一、有一點斑點,磚縫是深色 */
  let _brick = null;
  function brickTex() {
    if (_brick) return _brick;
    _brick = canvasTex(512, 256, c => { const g = c.getContext('2d'), bw = 128, bh = 64;
      g.fillStyle = '#2e2538'; g.fillRect(0, 0, 512, 256);
      for (let r = 0; r < 4; r++) for (let k = -1; k < 5; k++) { const x = k * bw + (r % 2 ? bw / 2 : 0), y = r * bh, h = hash(r * 7 + k, 9);
        const l = 30 + Math.round(h * 12); g.fillStyle = `hsl(${268 + Math.round(h * 14)}, 14%, ${l}%)`; g.fillRect(x + 4, y + 4, bw - 8, bh - 8);
        g.fillStyle = 'rgba(255,255,255,0.07)'; g.fillRect(x + 4, y + 4, bw - 8, 5);
        g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(x + 4, y + bh - 9, bw - 8, 5);
        for (let d = 0; d < 14; d++) { g.fillStyle = `rgba(0,0,0,${0.05 + hash(d, r * 31 + k) * 0.08})`; g.fillRect(x + 6 + hash(d, k + 3) * (bw - 16), y + 6 + hash(d + 9, r) * (bh - 16), 3, 3); } } });
    _brick.wrapS = _brick.wrapT = THREE.RepeatWrapping;
    return _brick;
  }
  /* 飄在空中的光點 */
  function dust(scene, T, W) {
    if (!T.dust) return null;
    const n = T.dust, pos = new Float32Array(n * 3), seed = [];
    for (let i = 0; i < n; i++) seed.push([(hash(i, 1) - 0.5) * W * 2, hash(i, 2) * 8, (hash(i, 3) - 0.5) * 10, hash(i, 4) * TAU]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.07, color: lin(0xffe8b0), toneMapped: false, transparent: true, opacity: 0.8, depthWrite: false }));
    pts.frustumCulled = false; scene.add(pts);
    return { tick(t) { for (let i = 0; i < n; i++) { const s = seed[i]; pos[i * 3] = s[0] + Math.sin(t * 0.3 + s[3]) * 0.4; pos[i * 3 + 1] = 0.5 + ((s[1] + t * 0.12) % 8); pos[i * 3 + 2] = s[2] + Math.cos(t * 0.25 + s[3]) * 0.3; } g.attributes.position.needsUpdate = true; } };
  }

  /* ================= 一道門 ================= */
  /* 局部座標:門中心在原點、地面 y = 0、正面朝 +z。門洞:寬 2.6、高 3.6(拱頂到 4.2) */
  const HOLE = { w: 2.6, h: 3.4, top: 4.4 };
  function gate(T, kind, info, idx) {
    const grp = new THREE.Group(), b = new (K().Builder)(300 + idx * 7), anim = [];
    const color = THEME[kind] || OTHER[idx % OTHER.length];
    b.ao = 0.16;
    /* 共用:門前的台階與地毯 */
    b.add(K().bbox(3.8, 0.16, 1.6, 0.04), P.stoneL, { y: 0.08, z: 0.6 }).add(K().bbox(3.4, 0.16, 1.2, 0.04), P.stone, { y: 0.24, z: 0.4 });
    if (kind !== 'soon') { b.add(K().bbox(1.9, 0.03, 5.2, 0.01), P.red, { y: 0.02, z: 3.6, tone: 0.02 }); b.add(K().bbox(2.06, 0.02, 5.2, 0.005), P.gold, { y: 0.015, z: 3.6, tone: 0 }); }
    if (kind === 'dungeon') {
      /* 地城:岩石堆 + 楔形石拱 + 符文石 */
      [[-2.1, 1.4, -0.5, 1.0, 1.7, 1.0, 0], [2.1, 1.5, -0.5, 1.0, 1.8, 1.0, 1], [-1.6, 3.9, -0.6, 1.1, 1.0, 1.0, 2], [1.7, 3.8, -0.6, 1.1, 1.0, 1.0, 3], [0, 4.9, -0.7, 1.6, 0.9, 1.0, 4], [-2.4, 0.4, 0.2, 0.8, 0.6, 0.8, 5], [2.4, 0.4, 0.2, 0.7, 0.6, 0.8, 6]]
        .forEach(([x, y, z, sx, sy, sz, k]) => b.add(K().rock(700 + k + idx * 10, 1), k % 2 ? P.rockD : P.rock, { x, y, z, sx, sy, sz, flat: true, grad: 0.35, tone: 0.05 }));
      const n = 13, R = 1.55;
      for (let i = 0; i < n; i++) { const a = Math.PI - i / (n - 1) * Math.PI; b.add(K().bbox(0.48, 0.44, 0.8, 0.05), i % 2 ? P.stoneL : P.stone, { x: Math.cos(a) * R, y: 2.7 + Math.sin(a) * R, z: 0.2, rz: a - Math.PI / 2 }); }
      for (const sx of [-1, 1]) for (let k = 0; k < 6; k++) b.add(K().bbox(0.56, 0.44, 0.82, 0.05), k % 2 ? P.stoneL : P.stone, { x: sx * R, y: 0.42 + k * 0.44, z: 0.2 });
      for (const sx of [-1, 1]) { b.add(K().bcyl(0.16, 0.22, 0.9, 10, 0.03), P.rockD, { x: sx * 2.35, y: 0.45, z: 1.2 }); b.add(K().lathe('brz', [[0.05, 0], [0.34, 0.1], [0.4, 0.28], [0.34, 0.3]], 12), P.goldDark, { x: sx * 2.35, y: 0.9, z: 1.2, tone: 0 }); }
    } else if (kind === 'cards') {
      /* 卡牌收藏館:金框的大卡牌門 + 扇開的巨型卡牌 */
      const card = (w, h) => K().G(`cardframe${w},${h}`, () => { const s = new THREE.Shape(), r = 0.35, x = w / 2, y = h / 2;
        s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y);
        const hl = new THREE.Path(), ix = x - 0.42, iy = y - 0.42, ir = 0.22; hl.moveTo(-ix + ir, -iy); hl.lineTo(ix - ir, -iy); hl.quadraticCurveTo(ix, -iy, ix, -iy + ir); hl.lineTo(ix, iy - ir); hl.quadraticCurveTo(ix, iy, ix - ir, iy); hl.lineTo(-ix + ir, iy); hl.quadraticCurveTo(-ix, iy, -ix, iy - ir); hl.lineTo(-ix, -iy + ir); hl.quadraticCurveTo(-ix, -iy, -ix + ir, -iy); s.holes.push(hl);
        const g = new THREE.ExtrudeGeometry(s, { depth: 0.36, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 2, curveSegments: 6 }); g.translate(0, 0, -0.18); g.deleteAttribute('uv'); return g.toNonIndexed(); });
      b.add(card(3.5, 4.9), P.gold, { y: 2.7, z: 0.1, tone: 0 });
      b.add(card(3.9, 5.3), 0x5a3a8a, { y: 2.7, z: -0.06, tone: 0.02 });
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) b.add(K().sph(0.13, 10, 8), 0xfff0a0, { x: sx * 1.55, y: 2.7 + sy * 2.25, z: 0.32, glow: true });
      /* 兩邊的卡牌展示架 */
      for (const sx of [-1, 1]) { b.at(sx * 2.45, 0, 1.15, -sx * 0.4);
        b.add(K().bbox(0.9, 1.0, 0.5, 0.04), P.woodDark, { y: 0.5 }).add(K().bbox(1.0, 0.08, 0.6, 0.02), P.gold, { y: 1.04, tone: 0 });
        [[0xff7aa0, -0.25], [0x7ad0ff, 0.0], [0xb8f07a, 0.25]].forEach(([c, x], i) => { b.add(K().bbox(0.26, 0.38, 0.02, 0.005), 0xf2e6c8, { x, y: 1.3, z: 0, rz: (i - 1) * 0.18 }); b.add(K().bbox(0.2, 0.3, 0.02, 0), c, { x, y: 1.31, z: 0.012, rz: (i - 1) * 0.18, glow: true }); });
        b.end(); }
      /* 頂上的扇形卡牌(會慢慢轉的那一張另外做) */
      const fan = new THREE.Group(), fb = new (K().Builder)(330); fb.ao = 0;
      [[0xff7aa0, -0.55], [0x7ad0ff, -0.18], [0xb8f07a, 0.18], [0xffd166, 0.55]].forEach(([c, a], i) => { fb.at(0, 0, i * 0.03, 0, 0, -a);
        fb.add(K().bbox(0.9, 1.3, 0.05, 0.02), 0xf2e6c8, { y: 0.75 }).add(K().bbox(0.76, 1.14, 0.06, 0.01), c, { y: 0.75, glow: true }); fb.end(); });
      fan.add(fb.build(T.id, { mat: { rough: 0.5 } })); fan.position.set(0, 5.3, 0.1); grp.add(fan); anim.push(t => { fan.rotation.z = Math.sin(t * 0.8) * 0.05; });
    } else if (kind === 'puzzle') {
      /* 拼圖工坊:彩色拼圖塊疊成門框 + 木門楣 + 齒輪 */
      const cols = [0xff7a6a, 0x7ab8ff, 0x8ad06a, 0xffc04a, 0xc08aff];
      const jig = K().G('jigdoor', () => { const s = new THREE.Shape(), a = 0.36, k = 0.12;
        s.moveTo(-a, -a); s.lineTo(-k, -a); s.absarc(0, -a - k * 0.6, k, Math.PI * 0.8, Math.PI * 0.2, true); s.lineTo(a, -a); s.lineTo(a, -k); s.absarc(a + k * 0.6, 0, k, -Math.PI * 0.7, Math.PI * 0.7, false); s.lineTo(a, a);
        s.lineTo(k, a); s.absarc(0, a - k * 0.6, k, Math.PI * 0.2, Math.PI * 0.8, false); s.lineTo(-a, a); s.lineTo(-a, -a);
        const g = new THREE.ExtrudeGeometry(s, { depth: 0.36, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 1, curveSegments: 5 }); g.translate(0, 0, -0.18); g.deleteAttribute('uv'); return g.toNonIndexed(); });
      for (const sx of [-1, 1]) for (let k = 0; k < 6; k++) b.add(jig, cols[(k + (sx > 0 ? 2 : 0)) % 5], { x: sx * 1.6, y: 0.42 + k * 0.74, z: 0.15, rz: (k % 2 ? Math.PI / 2 : 0) + sx * 0.02, tone: 0.04 });
      for (let k = -2; k <= 2; k++) b.add(jig, cols[(k + 7) % 5], { x: k * 0.76, y: 4.75, z: 0.15, rz: k % 2 ? Math.PI : Math.PI / 2, tone: 0.04 });
      b.add(K().bbox(4.2, 0.36, 0.6, 0.04), P.wood, { y: 5.3, z: 0.1 }).add(K().bbox(4.4, 0.12, 0.7, 0.02), P.woodDark, { y: 5.52, z: 0.1 });
      /* 工作台 */
      b.at(2.35, 0, 1.4, -0.6);
      b.add(K().bbox(1.2, 0.08, 0.6, 0.02), 0xc89a6a, { y: 0.8 }); for (const sx of [-0.5, 0.5]) for (const sz of [-0.24, 0.24]) b.add(K().bbox(0.07, 0.8, 0.07, 0.01), P.woodDark, { x: sx, y: 0.4, z: sz });
      b.add(jig, cols[0], { x: 0.15, y: 0.9, z: 0.05, rx: -Math.PI / 2, s: 0.4 }).add(jig, cols[1], { x: -0.3, y: 0.9, z: -0.1, rx: -Math.PI / 2, rz: 0.4, s: 0.4 });
      b.end();
      const gear = (r, teeth) => K().G(`dgear${r},${teeth}`, () => { const s = new THREE.Shape(), m = teeth * 4;
        for (let i = 0; i <= m; i++) { const a = i / m * TAU, o = (i % 4 === 1 || i % 4 === 2) ? 1 : 0.8; const x = Math.cos(a) * r * o, y = Math.sin(a) * r * o; i ? s.lineTo(x, y) : s.moveTo(x, y); }
        const h = new THREE.Path(); h.absarc(0, 0, r * 0.28, 0, TAU, true); s.holes.push(h);
        const g = new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 1 }); g.translate(0, 0, -0.08); g.deleteAttribute('uv'); return g.toNonIndexed(); });
      [[0.75, 10, -1.2, 6.0, 0.6, 0xc8a050], [0.48, 8, -0.1, 6.15, -1.0, 0x9a9aa8], [0.6, 9, 1.1, 5.95, 0.8, 0xc8a050]].forEach(([r, te, x, y, sp, c]) => {
        const gg = new THREE.Group(), gb = new (K().Builder)(340 + te); gb.ao = 0; gb.add(gear(r, te), c, { tone: 0 }).add(K().bcyl(r * 0.2, r * 0.2, 0.24, 10, 0.02), 0x5a4a3a, { rx: Math.PI / 2 });
        gg.add(gb.build(T.id, { mat: { rough: 0.4 } })); gg.position.set(x, y, 0.1); grp.add(gg); anim.push(t => { gg.rotation.z = t * sp; });
      });
    } else {
      /* 其他遊戲 / 準備中:石砌拱門 */
      const n = 13, R = 1.6;
      for (let i = 0; i < n; i++) { const a = Math.PI - i / (n - 1) * Math.PI; b.add(K().bbox(0.5, 0.46, 0.7, 0.05), i % 2 ? P.stoneL : P.stone, { x: Math.cos(a) * R, y: 2.8 + Math.sin(a) * R, z: 0.1, rz: a - Math.PI / 2 }); }
      for (const sx of [-1, 1]) for (let k = 0; k < 6; k++) b.add(K().bbox(0.6, 0.46, 0.72, 0.05), k % 2 ? P.stoneL : P.stone, { x: sx * R, y: 0.44 + k * 0.46, z: 0.1 });
      b.add(K().bbox(0.66, 0.6, 0.78, 0.05), kind === 'soon' ? P.stone : P.gold, { y: 4.5, z: 0.12, tone: 0 });
      if (kind === 'soon') {
        /* 木板封起來 */
        b.add(K().bbox(2.7, 3.0, 0.1, 0.02), 0x2a2030, { y: 1.9, z: -0.05 });
        [[-0.6, 0.22], [0.5, -0.18], [1.6, 0.12], [2.7, -0.1]].forEach(([y, rz], i) => b.add(K().bbox(3.2, 0.32, 0.12, 0.02), i % 2 ? P.wood : 0x9a6a40, { y: 1.0 + i * 0.85, z: 0.22, rz, tone: 0.06 }));
        for (let i = 0; i < 8; i++) b.add(K().sph(0.04, 5, 4), 0x9a9aa8, { x: (hash(i, 9) - 0.5) * 2.4, y: 1.0 + (i % 4) * 0.85, z: 0.3 });
      }
    }
    const solid = b.build(T.id, { mat: { grain: 0.15, scale: 2.6, rough: 0.72 } });
    solid.traverse(o => { if (o.isMesh) { o.castShadow = T.shadow; o.receiveShadow = true; o.userData.hit = 'gate'; o.userData.gate = idx; } });
    grp.add(solid);
    /* 門上面牆上掛的長旗(那個遊戲的顏色和圖示) */
    if (kind !== 'soon') {
      const hex = '#' + new THREE.Color(color).getHexString();
      const tex = canvasTex(192, 384, c => { const g = c.getContext('2d'), w = c.width, h = c.height;
        const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, hex); gr.addColorStop(1, '#2a1e3a');
        g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, 0); g.lineTo(w, h); g.lineTo(w / 2, h - 50); g.lineTo(0, h); g.closePath(); g.fill();
        g.strokeStyle = '#f1c65a'; g.lineWidth = 10; g.stroke();
        g.font = '96px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(info.icon || '🎮', w / 2, 150); });
      const bm = new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.9 });
      const ban = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 2.2), bm); ban.position.set(0, 9.2, -0.95); grp.add(ban);
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.4, 6), new THREE.MeshStandardMaterial({ color: lin(P.gold), metalness: 0.6, roughness: 0.35 })); rod.rotation.z = Math.PI / 2; rod.position.set(0, 10.3, -0.9); grp.add(rod);
    }
    /* 門洞:漩渦(開啟)、灰色(還沒開啟)、暗的(維護中、準備中) */
    let portal = null, light = null;
    if (kind !== 'soon') {
      const st = info.state, dim = st !== 'own';
      const holeW = kind === 'cards' ? 2.66 : 2.6, holeH = kind === 'cards' ? 4.06 : 3.8, y0 = kind === 'cards' ? 0.67 : 0.4;
      const geo = kind === 'cards' ? new THREE.PlaneGeometry(holeW, holeH) : archGeo(holeW / 2 + (kind === 'dungeon' ? -0.27 : kind === 'puzzle' ? -0.24 : -0.3), holeH);
      portal = new THREE.Mesh(geo, st === 'maint' ? new THREE.MeshBasicMaterial({ color: lin(0x15101c) }) : swirl(color, dim));
      portal.position.set(0, kind === 'cards' ? 2.7 : y0, kind === 'cards' ? 0.05 : 0.12); if (kind !== 'cards') portal.position.y = y0;
      portal.userData.hit = 'gate'; portal.userData.gate = idx; grp.add(portal);
      if (st === 'own') { light = new THREE.PointLight(lin(color), 1.2, 8, 2); light.position.set(0, 2.2, 1.4); grp.add(light); }
      if (st === 'locked') grp.add(padlock(T, idx));
      if (st === 'maint') grp.add(rope(T, idx));
    }
    /* 符文、星星:會亮的小東西(開啟的門才亮) */
    if (kind === 'dungeon') {
      const rt = canvasTex(256, 64, c => { const g = c.getContext('2d'); g.fillStyle = '#bfe8ff'; g.font = '48px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; 'ᚱᚢᚾᛖ'.split('').forEach((ch, i) => g.fillText(ch, 32 + i * 64, 34)); });
      for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.34), new THREE.MeshBasicMaterial({ map: rt, transparent: true, toneMapped: false, depthWrite: false }));
        m.material.map = rt.clone(); m.material.map.needsUpdate = true; m.material.map.repeat.set(0.25, 1); m.material.map.offset.set(i * 0.25, 0);
        const a = Math.PI - (1.5 + i * 3) / 12 * Math.PI; m.position.set(Math.cos(a) * 1.55, 2.7 + Math.sin(a) * 1.55, 0.62); grp.add(m);
        anim.push(t => { m.material.opacity = info.state === 'own' ? 0.6 + Math.sin(t * 2 + i) * 0.35 : 0.25; }); }
      const flames = [];
      for (const sx of [-1, 1]) for (const [r, c, op] of [[0.24, 0x6a8aff, 0.55], [0.14, 0xd8e8ff, 0.95]]) { const f = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8), new THREE.MeshBasicMaterial({ color: lin(c), transparent: true, opacity: op, toneMapped: false, depthWrite: false }));
        f.scale.set(1, 1.9, 1); f.position.set(sx * 2.35, 1.42, 1.2); grp.add(f); flames.push(f); }
      anim.push(t => flames.forEach((f, i) => f.scale.set(1 + Math.sin(t * 9 + i) * 0.1, 1.9 + Math.sin(t * 7 + i * 2) * 0.3, 1)));
    }
    if (portal && portal.material.uniforms) anim.push(t => { portal.material.uniforms.t.value = t; });
    grp.userData = { anim, kind, top: kind === 'cards' ? 5.7 : kind === 'puzzle' ? 5.7 : kind === 'dungeon' ? 5.45 : 4.85, light };
    return grp;
  }
  function archGeo(r, h) {
    const s = new THREE.Shape(); s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, h - r); s.absarc(0, h - r, r, 0, Math.PI, false); s.lineTo(-r, 0);
    const g = new THREE.ShapeGeometry(s, 16), p = g.attributes.position, uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) { uv[i * 2] = (p.getX(i) + r) / (2 * r); uv[i * 2 + 1] = p.getY(i) / h; }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
  }
  function padlock(T, idx) {
    const b = new (K().Builder)(400 + idx); b.ao = 0;
    b.add(K().bbox(0.9, 0.75, 0.3, 0.08), 0xb8a070, { y: 0, tone: 0 });
    b.add(K().torus(0.3, 0.08, 8, 20, Math.PI), 0x9a9aa8, { y: 0.38, tone: 0 });
    b.add(K().bcyl(0.09, 0.09, 0.32, 10, 0.01), 0x3a2a20, { y: 0.02, z: 0.08, rx: Math.PI / 2 });
    const g = b.build(T.id, { mat: { rough: 0.35, env: 1.2 } }); g.position.set(0, 2.1, 0.5);
    g.traverse(o => { if (o.isMesh) { o.castShadow = T.shadow; o.userData.hit = 'gate'; o.userData.gate = idx; } });
    return g;
  }
  function rope(T, idx) {
    const b = new (K().Builder)(420 + idx); b.ao = 0.1;
    for (const sx of [-1, 1]) { b.add(K().bcyl(0.06, 0.08, 1.1, 8, 0.01), P.goldDark, { x: sx * 1.2, y: 0.8, z: 1.3 }); b.add(K().sph(0.1, 8, 6), P.gold, { x: sx * 1.2, y: 1.4, z: 1.3, tone: 0 }); }
    for (let i = 0; i <= 10; i++) { const t = i / 10, x = -1.2 + t * 2.4, y = 1.3 - Math.sin(t * Math.PI) * 0.25; b.add(K().sph(0.05, 6, 4), P.red, { x, y, z: 1.3 }); }
    b.add(K().bbox(1.2, 0.5, 0.06, 0.02), 0xf2e6c8, { y: 0.85, z: 1.33 });
    const g = b.build(T.id, { mat: { rough: 0.8 } });
    g.traverse(o => { if (o.isMesh) { o.castShadow = T.shadow; o.userData.hit = 'gate'; o.userData.gate = idx; } });
    return g;
  }

  /* ================= 掛上去 ================= */
  function mount(host, A, opts) {
    const r = typeof SceneRoom3D !== 'undefined' ? SceneRoom3D.renderer() : null;
    if (!r || typeof IslandKit === 'undefined' || typeof ArcHub === 'undefined') return null;
    const T = tier(), anim = T.anim && !still();
    const prevPR = r.getPixelRatio(), prevShadow = r.shadowMap.enabled, prevType = r.shadowMap.type;
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, T.pr));
    r.shadowMap.enabled = T.shadow; r.shadowMap.type = T.id === 'high' ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
    const scene = new THREE.Scene();
    scene.background = lin(0x1a1424); scene.fog = new THREE.Fog(lin(0x1a1424), 22, 60);
    const env = T.env ? envMap(r) : null; if (env) scene.environment = env;
    scene.add(new THREE.HemisphereLight(lin(0xc8b8ff), lin(0x2a2030), 0.75));
    const key = new THREE.DirectionalLight(lin(0xffe8c8), 0.55); key.position.set(-6, 14, 12); key.target.position.set(0, 2, -4);
    if (T.shadow) { key.castShadow = true; key.shadow.mapSize.set(T.size, T.size); const sc = key.shadow.camera; sc.left = -18; sc.right = 18; sc.top = 12; sc.bottom = -8; sc.near = 4; sc.far = 50; key.shadow.bias = -0.0006; key.shadow.normalBias = 0.03; }
    scene.add(key, key.target);

    const cam = new THREE.PerspectiveCamera(45, 1, 0.1, 200), look = new THREE.Vector3();
    host.appendChild(r.domElement);
    const ui = document.createElement('div'); ui.className = 'sa-ui'; ui.id = 'sceneArcade';
    ui.innerHTML = `<div class="sa-gates"></div><button type="button" class="sa-arrow is-l" data-pan="-1" aria-label="往左看">‹</button><button type="button" class="sa-arrow is-r" data-pan="1" aria-label="往右看">›</button>
      <div class="sa-dots" aria-hidden="true"></div><button type="button" class="sa-notice" data-head><span aria-hidden="true">📜</span>大廳公告</button><div class="sa-closed-wrap"></div><div class="sr-pop sa-pop" hidden></div>`;
    document.body.appendChild(ui);
    const $ = s => ui.querySelector(s);
    let hallInfo = null, dustFx = null, gates = [], list = [], sig = '', alive = true, dirty = true, t = 0, hover = -1, openIdx = null;
    let panX = 0, panTo = 0, panMax = 0, fitW = 0;
    const v = new THREE.Vector3();

    /* 資料:原本那一頁同一份(ArcHub.state) */
    function read(A2) {
      const on = A2.arcadeOn ? A2.arcadeOn() : false;
      const games = ArcHub.games().map(g => { const st = on ? ArcHub.state(g) : { state: 'maint' }; return { id: g.id, name: g.name, icon: g.icon, kind: THEME[g.id] ? g.id : 'other', state: st.state, progress: st.progress || '', price: st.price, short: st.short }; });
      return { on, games: games.concat([{ id: '_soon', name: '更多遊戲準備中', kind: 'soon', state: 'soon', progress: '老師之後會在這裡放新的遊戲' }]) };
    }
    const label = g => g.state === 'maint' ? '維護中' : g.state === 'locked' ? (g.short > 0 ? `還差 ${g.short} 點才能開啟` : `用 ${g.price} 點開啟`) : g.progress;
    function update(A2) {
      const d = read(A2), nsig = JSON.stringify(d);
      if (nsig === sig) { if (openIdx != null) refreshCard(); return; }
      const rebuild = !hallInfo || d.games.length !== list.length;
      sig = nsig;
      if (rebuild) {
        scene.children.slice().forEach(o => { if (o !== key && o !== key.target && !o.isHemisphereLight) { scene.remove(o); disposeTree(o); } });
        hallInfo = hall(scene, T, d.games.length); dustFx = dust(scene, T, hallInfo.W);
        gates = [];
      }
      d.games.forEach((g, i) => {
        const old = list[i];
        if (!rebuild && old && JSON.stringify(old) === JSON.stringify(g)) return;
        if (gates[i]) { scene.remove(gates[i]); disposeTree(gates[i]); }
        const gg = gate(T, g.kind, g, i); gg.position.set((i - (d.games.length - 1) / 2) * S, 0, -5.4); scene.add(gg); gates[i] = gg;
      });
      if (!list.length) { panTo = -1e9; panX = -1e9; }   // 第一次進來:從第一道門開始看
      list = d.games;
      $('.sa-gates').innerHTML = list.map((g, i) => `<button type="button" class="sa-gate is-${g.state} ${g.kind === 'soon' ? 'is-soon' : ''}" data-gate="${i}" ${g.kind === 'soon' ? 'tabindex="-1" aria-disabled="true"' : ''} aria-label="${esc(g.name)}">
        <span class="sa-plaque"><b>${g.state === 'locked' ? '🔒 ' : ''}${esc(g.name)}</b></span><span class="sa-prog">${esc(label(g))}</span></button>`).join('');
      $('.sa-closed-wrap').innerHTML = d.on ? '' : `<div class="sa-closed"><b>遊戲大廳正在維護中</b><span>老師打開遊戲大廳之後,這些門就會打開。</span></div>`;
      $('.sa-notice').hidden = !d.on; ui.classList.toggle('is-closed', !d.on);
      relayout(); dirty = true;
      if (openIdx != null) refreshCard();
    }

    /* 鏡頭:放得下就全部看到;放不下就一次看幾道,左右滑 */
    function relayout() {
      const w = host.clientWidth || innerWidth, h = host.clientHeight || innerHeight, l = opts && opts.left ? opts.left() : 0, top = opts && opts.top ? opts.top() : 76;
      r.setSize(w, h, false); cam.aspect = w / h;
      const fw = Math.max(200, w - l), fh = Math.max(200, h - top - 10), asp = fw / fh;
      cam.fov = asp < 1 ? 56 : 46;
      const tv = Math.tan(cam.fov * Math.PI / 360), n = list.length || 1;
      const allW = n * S, needW = allW / 2 + 0.6;
      /* 看得到的半寬。直拿一次看一道門,左右兩邊各露出旁邊那道門的一小截(3.59.0,讓人知道還有別的門可以滑過去) */
      const vis = fw < 460 ? 3.35 : Math.max(S * 0.6, Math.min(needW, (asp < 0.8 ? 0.8 : asp < 1.2 ? 1.1 : 2.1) * S));
      const hh = 3.6;
      const d = Math.max(vis / (tv * fw / h), hh / (tv * fh / h)) * 1.02;
      fitW = vis; panMax = Math.max(0, allW / 2 - vis + 0.4);
      panTo = Math.max(-panMax, Math.min(panMax, panTo));
      if (panMax > 0.01) snap();   // 轉了方向:停在一道門的正前方,不要停在兩道門中間
      if (!anim || panX < -1e8) panX = panTo;
      look.set(panX, 3.2, -5.4); cam.position.set(panX, 3.2 + Math.sin(0.08) * d, -5.4 + Math.cos(0.08) * d); cam.lookAt(look);
      let oy = -(top - 10) / 2;
      cam.setViewOffset(w, h, -l / 2, oy, w, h); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      /* 上下有多的:門口的台階放在畫面下面一點,不要門前一大片空地 */
      v.set(panX, 0, -2.6).project(cam); const yb = (1 - v.y) / 2 * h, want = h - 56;
      v.set(panX, 7.0, -5.4).project(cam); const yt = (1 - v.y) / 2 * h;
      const sh = Math.min(want - yb, yt - (top + 8));
      if (sh > 0) { oy -= sh; cam.setViewOffset(w, h, -l / 2, oy, w, h); cam.updateProjectionMatrix(); }
      ui.classList.toggle('can-pan', panMax > 0.01);
      dirty = true;
    }
    function moveCam() { look.x = panX; cam.position.x = panX; cam.lookAt(look); cam.updateMatrixWorld(); }

    const proj = (x, y, z, o) => { v.set(x, y, z); if (o) o.localToWorld(v); v.project(cam); const w = host.clientWidth || innerWidth, h = host.clientHeight || innerHeight; return [(v.x + 1) / 2 * w, (1 - v.y) / 2 * h, v.z]; };
    function place() {
      if (!alive) return;
      const l = opts && opts.left ? opts.left() : 0;
      ui.querySelectorAll('.sa-gate').forEach((el, i) => { const g = gates[i]; if (!g) return; g.updateMatrixWorld(true);
        const tp = proj(0, g.userData.top, 0.2, g), bt = proj(0, 0.3, 1.0, g), a = proj(-1.7, 2.4, 0.2, g), c = proj(1.7, 2.4, 0.2, g);
        const w = Math.max(60, c[0] - a[0]), half = Math.max(w / 2, (el.firstElementChild ? el.firstElementChild.offsetWidth : 0) / 2), off = tp[0] - half < l + 2 || tp[0] + half > (host.clientWidth || innerWidth) - 2;   // 只露出一半的門:名牌先收起來(左右滑過去就出現)
        el.style.width = w.toFixed(1) + 'px'; el.style.height = Math.max(80, bt[1] - tp[1]).toFixed(1) + 'px';
        el.style.transform = `translate(${tp[0].toFixed(1)}px, ${tp[1].toFixed(1)}px) translate(-50%, 0)`; el.classList.toggle('is-off', off); });
      const cl = $('.sa-closed'); if (cl) { const [x0, y] = proj(panX, 0.2, 1.2), half = cl.offsetWidth / 2, W = host.clientWidth || innerWidth, x = Math.min(W - 12 - half, Math.max(l + 12 + half, x0)); cl.style.transform = `translate(${x.toFixed(1)}px, ${Math.min((host.clientHeight || innerHeight) - 16, y).toFixed(1)}px) translate(-50%, -100%)`; }
      /* 直拿、手機:門下面一排小圓點,現在看的是第幾道門(點了滑過去) */
      const dots = $('.sa-dots'), can = panMax > 0.01;
      if (dots) { if (dots.childElementCount !== (can ? list.length : 0)) dots.innerHTML = can ? list.map((g, i) => `<button type="button" tabindex="-1" data-dot="${i}"></button>`).join('') : '';
        let cur = 0, bd = 1e9; list.forEach((g, i) => { const d = Math.abs((i - (list.length - 1) / 2) * S - panTo); if (d < bd) { bd = d; cur = i; } });
        dots.querySelectorAll('[data-dot]').forEach((d, i) => d.classList.toggle('is-on', i === cur)); dots.hidden = !can; }
      $('.sa-arrow.is-l').hidden = !(panMax > 0.01) || panTo <= -panMax + 0.05; $('.sa-arrow.is-r').hidden = !(panMax > 0.01) || panTo >= panMax - 0.05;
    }
    function frame() { moveCam(); r.render(scene, cam); place(); }
    let raf = 0, last = 0;
    const loop = now => {
      if (!alive) return; raf = requestAnimationFrame(loop);
      if (document.hidden) return;
      const panning = Math.abs(panTo - panX) > 0.002;
      if (anim) { if (now - last < 33) return; const dt = Math.min(0.1, (now - (last || now)) / 1000); last = now; t += dt;
        gates.forEach(g => g && g.userData.anim.forEach(f => f(t))); if (hallInfo) hallInfo.ring.rotation.z = t * 0.08; if (dustFx) dustFx.tick(t);
        if (panning) panX += (panTo - panX) * Math.min(1, dt * 7); dirty = true; }
      else if (panning) { panX = panTo; dirty = true; }
      if (dirty) { dirty = false; frame(); }
    };

    /* 點、指、滑 */
    const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
    function pick(e) {
      const rc = r.domElement.getBoundingClientRect(); ndc.set((e.clientX - rc.left) / rc.width * 2 - 1, -((e.clientY - rc.top) / rc.height) * 2 + 1);
      ray.setFromCamera(ndc, cam);
      const hit = ray.intersectObjects(gates.filter(Boolean), true).find(h => h.object.userData.hit === 'gate');
      return hit ? hit.object.userData.gate : -1;
    }
    function setHover(i) {
      if (i === hover) return; hover = i;
      ui.querySelectorAll('.sa-gate').forEach((el, k) => el.classList.toggle('is-hover', k === i));
      gates.forEach((g, k) => { if (g && g.userData.light) g.userData.light.intensity = k === i ? 2.0 : 1.2; });
      r.domElement.style.cursor = i >= 0 && list[i] && list[i].kind !== 'soon' ? 'pointer' : '';
      dirty = true;
    }
    let down = null;
    const onMove = e => {
      if (down && panMax > 0) { const dx = e.clientX - down[0]; if (Math.abs(dx) > 8) down[3] = true;
        if (down[3]) { const per = (fitW * 2) / Math.max(200, (host.clientWidth || innerWidth)); panTo = Math.max(-panMax, Math.min(panMax, down[2] - dx * per)); if (!anim) panX = panTo; dirty = true; } return; }
      if (e.pointerType === 'mouse') setHover(pick(e));
    };
    const onDown = e => { down = [e.clientX, e.clientY, panTo, false]; };
    const onUp = e => { const d = down; down = null; if (!d || d[3]) { if (d && d[3]) snap(); return; } act(pick(e)); };
    r.domElement.addEventListener('pointermove', onMove); r.domElement.addEventListener('pointerdown', onDown); r.domElement.addEventListener('pointerup', onUp);
    function snap() { const n = list.length; let best = panTo, bd = 1e9; for (let i = 0; i < n; i++) { const x = Math.max(-panMax, Math.min(panMax, (i - (n - 1) / 2) * S)); if (Math.abs(x - panTo) < bd) { bd = Math.abs(x - panTo); best = x; } } panTo = best; dirty = true; }
    ui.addEventListener('click', e => {
      const g = e.target.closest('[data-gate]'); if (g) { act(+g.dataset.gate); return; }
      const dt = e.target.closest('[data-dot]'); if (dt) { panTo = Math.max(-panMax, Math.min(panMax, (+dt.dataset.dot - (list.length - 1) / 2) * S)); if (!anim) panX = panTo; dirty = true; return; }
      const p = e.target.closest('[data-pan]'); if (p) { panTo = Math.max(-panMax, Math.min(panMax, panTo + +p.dataset.pan * S)); if (!anim) panX = panTo; dirty = true; return; }
      if (e.target.closest('[data-head]')) { open('遊戲大廳', ArcHub.headHtml(), 'head'); return; }
      if (e.target.closest('[data-x]')) close();
    });
    ui.addEventListener('pointerover', e => { const g = e.target.closest('[data-gate]'); setHover(g ? +g.dataset.gate : -1); });
    function act(i) {
      const g = list[i]; if (!g || g.kind === 'soon' || g.id === '_soon') return;
      const game = ArcHub.games().find(x => x.id === g.id); if (!game) return;
      /* 門離畫面中間很遠就先轉過去 */
      const x = (i - (list.length - 1) / 2) * S; if (Math.abs(x - panTo) > fitW * 0.8) { panTo = Math.max(-panMax, Math.min(panMax, x)); dirty = true; }
      open(game.name, cardBody(game), i);
    }
    const cardBody = game => (A.arcadeOn && A.arcadeOn()) ? ArcHub.cardHtml(game) : `<p class="sa-closed-note">遊戲大廳正在維護中,老師打開之後就能玩。</p>`;
    function open(title, html, idx) {
      const p = $('.sa-pop'); openIdx = idx;
      p.innerHTML = `<div class="sr-scrim" data-x></div><div class="sr-card sa-card" role="dialog" aria-modal="true" aria-label="${esc(title)}">
        <button type="button" class="sr-x" data-x aria-label="關閉">×</button><h3>${esc(title)}</h3><div class="sr-card-body sa-card-body">${html}</div></div>`;
      p.hidden = false; const f = p.querySelector('.sa-card-body .btn:not([disabled])') || p.querySelector('.sr-x'); if (f) f.focus({ preventScroll: true });
    }
    /* 卡片開著時資料變了(例如剛開啟了這個遊戲):換成新的那一張 */
    function refreshCard() {
      const p = $('.sa-pop'); if (p.hidden) { openIdx = null; return; }
      const body = p.querySelector('.sa-card-body'); if (!body) return;
      const html = openIdx === 'head' ? ArcHub.headHtml() : (() => { const g = list[openIdx], game = g && ArcHub.games().find(x => x.id === g.id); return game ? cardBody(game) : ''; })();
      if (body.innerHTML !== html) body.innerHTML = html;
    }
    function close() { const p = $('.sa-pop'); p.hidden = true; p.innerHTML = ''; openIdx = null; }
    const onKey = e => { if (e.key === 'Escape') close(); else if (!$('.sa-pop').hidden) return; else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { if (panMax > 0) { panTo = Math.max(-panMax, Math.min(panMax, panTo + (e.key === 'ArrowLeft' ? -S : S))); dirty = true; } } };
    addEventListener('keydown', onKey);
    const onResize = () => { relayout(); frame(); };
    addEventListener('resize', onResize);
    function disposeTree(o) {
      o.traverse(m => { if (m.isInstancedMesh) m.dispose();
        if (m.isMesh || m.isPoints) { if (m.geometry) m.geometry.dispose(); [].concat(m.material || []).forEach(mt => { if (mt.map) mt.map.dispose(); mt.dispose(); }); } });
    }

    update(A); relayout(); frame();
    raf = requestAnimationFrame(loop);
    return {
      webgl: true, native: true,
      update(A2) { update(A2); },
      refresh() { dirty = true; },
      info: () => ({ calls: r.info.render.calls, tris: r.info.render.triangles, tier: T.id }),
      debug: () => list.map((g, i) => ({ id: g.id, state: g.state, kind: g.kind, x: gates[i] ? gates[i].position.x : null })),
      dispose() {
        alive = false; cancelAnimationFrame(raf);
        removeEventListener('resize', onResize); removeEventListener('keydown', onKey);
        r.domElement.removeEventListener('pointermove', onMove); r.domElement.removeEventListener('pointerdown', onDown); r.domElement.removeEventListener('pointerup', onUp);
        r.domElement.style.cursor = '';
        disposeTree(scene); if (env) env.dispose();
        if (r.domElement.parentNode) r.domElement.remove();
        ui.remove();
        r.setPixelRatio(prevPR); r.shadowMap.enabled = prevShadow; r.shadowMap.type = prevType;
      }
    };
  }
  return { mount };
})();
