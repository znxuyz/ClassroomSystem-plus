/* ============================================
   島上的成就 · 典藏展示館(3.51.0)
   ────────────────────────────────────────────
   使用者 12/27:「成就就是一個成就牆,有拿到就亮、沒拿到就暗」「我原本不是有要你做成就框」
   「所有原本呆板的內容都要融入你的建築」。
   場景本身就是成就頁:一條長長的展示廊,每一個分類是牆上一個展區(上面一塊黃銅牌寫分類和 k / n),
   每一個成就一個展示框(拿到的金框、框裡打燈;沒拿到的深色木框、徽章是暗的剪影),
   框裡就是原本的等級外框徽章(TierFrame,和原本那一頁同一份 HTML,對到框的位置上),下面一塊小名牌。
   點框:跳出木框卡片,裡面是原本那一張成就卡(名稱、條件、進度、等級、拿到了沒)。
   學園 / 遊戲大廳:入口的兩面旗子(和原本的分類鈕一樣,只有遊戲大廳開著才有第二面)。
   「布置徽章牆」:入口的畫架;學園的總數:入口上方的大銅牌。
   資料:StudentApp.achData()(js/student/10-badges.js),和原本那一頁 renderAchieveTab 同一份。
   展區比畫面寬:左右滑、按箭頭或鍵盤左右鍵。
============================================ */
const SceneAchieve = (() => {
  const K = () => IslandKit;
  const lin = c => IslandKit.lin(c);
  const TAU = Math.PI * 2;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const TIER = {
    low: { id: 'low', pr: 1, shadow: false, size: 0, anim: false, env: false },
    mid: { id: 'mid', pr: 1.25, shadow: true, size: 1024, anim: true, env: true },
    high: { id: 'high', pr: 1.6, shadow: true, size: 2048, anim: true, env: true }
  };
  function tier() {
    let v = null; try { v = localStorage.getItem('island-gfx'); } catch (e) { /* 無痕模式 */ }
    if (TIER[v]) return TIER[v];
    const coarse = (() => { try { return matchMedia('(pointer: coarse)').matches; } catch (e) { return false; } })();
    return coarse ? TIER.mid : TIER.high;
  }
  const still = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  const P = { velvet: 0x7a2432, velvetD: 0x4e1520, marble: 0xefe8da, marble2: 0xd8cfbe, stone: 0xc9bfae, gold: 0xe2b448, goldDark: 0x9a6a1e, wood: 0x6b4128, woodD: 0x3e2414, floorA: 0x5a3a2a, floorB: 0x6e4a34 };

  /* 一格的大小(公尺) */
  const CELL = 1.62, ROWS = 3, FRAME = 1.12, Y0 = 1.25, GAP = 1.6, ENTRY = 6.0, EX = 2.8, EZ = -3.3;

  function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t; }
  function envMap(r) {
    try {
      const es = new THREE.Scene(), g = new THREE.SphereGeometry(10, 24, 12), cs = [], pa = g.attributes.position;
      for (let i = 0; i < pa.count; i++) { const y = pa.getY(i) / 10, c = y > 0 ? lin(0x8a5a4a).lerp(lin(0xffe8c0), Math.max(0, y) * 0.6) : lin(0x2a1810); cs.push(c.r, c.g, c.b); }
      g.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3));
      const m = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide }); es.add(new THREE.Mesh(g, m));
      const pm = new THREE.PMREMGenerator(r), tex = pm.fromScene(es, 0.02).texture; pm.dispose(); g.dispose(); m.dispose(); return tex;
    } catch (e) { return null; }
  }

  /* 大理石:暖白底、淡淡的灰色紋路,一塊一塊的石板接縫 */
  function marbleTex(len) {
    const t = canvasTex(1024, 512, c => { const g = c.getContext('2d'); g.fillStyle = '#efe6d6'; g.fillRect(0, 0, 1024, 512);
      for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(120,100,80,${0.06 + (i % 5) * 0.025})`; g.lineWidth = 1 + (i % 3); g.beginPath();
        let x = (i * 97) % 1024, y = (i * 53) % 512; g.moveTo(x, y); for (let k = 0; k < 7; k++) { x += 40 + (i * k * 13) % 90; y += ((i + k) % 2 ? 1 : -1) * (20 + (k * i) % 40); g.lineTo(x, y); } g.stroke(); }
      g.fillStyle = 'rgba(90,70,50,0.18)'; for (let x = 0; x <= 1024; x += 256) g.fillRect(x, 0, 2, 512); g.fillRect(0, 255, 1024, 2); });
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(len / 6, 1.6); return t;
  }
  /* 浮雕帶:一格一格的方框,中間一朵玫瑰花飾,上下兩條齒形線腳 */
  function reliefTex(len) {
    const t = canvasTex(512, 256, c => { const g = c.getContext('2d'); g.fillStyle = '#e8dcc6'; g.fillRect(0, 0, 512, 256);
      const sh = (x, y, w, h) => { g.fillStyle = 'rgba(255,255,255,0.55)'; g.fillRect(x, y, w, 3); g.fillRect(x, y, 3, h); g.fillStyle = 'rgba(80,60,40,0.3)'; g.fillRect(x, y + h - 3, w, 3); g.fillRect(x + w - 3, y, 3, h); };
      for (let x = 0; x < 512; x += 16) { sh(x + 2, 8, 10, 18); sh(x + 2, 230, 10, 18); }
      for (let x = 0; x < 512; x += 256) { sh(x + 20, 42, 216, 172); sh(x + 36, 58, 184, 140);
        const cx = x + 128, cy = 128; for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; g.fillStyle = 'rgba(80,60,40,0.22)'; g.beginPath(); g.ellipse(cx + Math.cos(a) * 26, cy + Math.sin(a) * 26 + 2, 16, 8, a, 0, 7); g.fill();
          g.fillStyle = 'rgba(255,255,255,0.45)'; g.beginPath(); g.ellipse(cx + Math.cos(a) * 26, cy + Math.sin(a) * 26, 14, 6, a, 0, 7); g.fill(); }
        g.fillStyle = '#c9a24a'; g.beginPath(); g.arc(cx, cy, 13, 0, 7); g.fill(); g.fillStyle = 'rgba(255,240,200,0.7)'; g.beginPath(); g.arc(cx - 4, cy - 4, 5, 0, 7); g.fill(); } });
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(len / 3, 1); return t;
  }
  /* 柱身的凹槽:一條亮一條暗 */
  function fluteTex() {
    const t = canvasTex(256, 16, c => { const g = c.getContext('2d'); for (let i = 0; i < 16; i++) { const x = i * 16, gr = g.createLinearGradient(x, 0, x + 16, 0);
      gr.addColorStop(0, '#f6f0e4'); gr.addColorStop(0.35, '#d8cdb8'); gr.addColorStop(0.65, '#cbbfa8'); gr.addColorStop(1, '#f6f0e4'); g.fillStyle = gr; g.fillRect(x, 0, 16, 16); } });
    t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  }

  /* 展區的位置:入口在最左邊,後面一區一區往右排 */
  function layout(sections) {
    let x = ENTRY;
    return sections.map(s => { const cols = Math.max(2, Math.ceil(s.items.length / ROWS)), w = cols * CELL + 0.9; const o = { x0: x, w, cols, cx: x + w / 2 }; x += w + GAP; return o; });
  }
  const cellPos = (L, i) => { const c = Math.floor(i / ROWS), r = i % ROWS; return [L.x0 + 0.45 + CELL / 2 + c * CELL, Y0 + (ROWS - 1 - r) * CELL + CELL / 2]; };

  /* ================= 展示廊(資料變了才重蓋) ================= */
  function gallery(scene, T, d, lay) {
    const end = lay.length ? lay[lay.length - 1].x0 + lay[lay.length - 1].w + 1.5 : ENTRY + 4;
    const grp = new THREE.Group(), b = new (K().Builder)(901); b.ao = 0.16;
    /* 地板:木頭人字拼 + 中間一條紅地毯 */
    for (let x = -8; x < end + 6; x += 1.2) for (let z = -4.4; z < 6; z += 1.2) b.add(K().bbox(1.18, 0.1, 1.18, 0.02), ((Math.round(x / 1.2) + Math.round(z / 1.2)) & 1) ? P.floorA : P.floorB, { x: x + 0.6, y: -0.05, z: z + 0.6, tone: 0.06 });
    b.add(K().bbox(end + 16, 0.03, 1.5, 0.01), 0x8a2232, { x: end / 2, y: 0.02, z: -2.3, tone: 0 }).add(K().bbox(end + 16, 0.02, 1.7, 0.01), P.gold, { x: end / 2, y: 0.012, z: -2.3, tone: 0 });
    /* 後牆:大理石 + 踢腳板 + 上緣線腳 */
    b.add(K().bbox(end + 20, 9, 0.5, 0.05), P.marble2, { x: end / 2, y: 4.5, z: -5.0, grad: 0.25 });
    b.add(K().bbox(end + 20, 0.6, 0.66, 0.04), P.stone, { x: end / 2, y: 0.3, z: -4.86 });
    b.add(K().bbox(end + 20, 0.36, 0.8, 0.04), P.gold, { x: end / 2, y: 7.9, z: -4.8, tone: 0 });
    /* 天花板:深色木頭,一根一根橫樑 */
    b.add(K().bbox(end + 20, 3.2, 0.5, 0.05), P.marble2, { x: end / 2, y: 9.6, z: -5.0 });
    b.add(K().bbox(end + 20, 0.3, 32, 0.04), P.woodD, { x: end / 2, y: 11.0, z: 10.5, tone: 0.04 });
    for (let x = -8; x < end + 8; x += 2.4) b.add(K().bbox(0.36, 0.5, 32, 0.04), P.wood, { x, y: 10.7, z: 10.5 });
    b.add(K().bbox(end + 20, 0.5, 0.5, 0.04), P.wood, { x: end / 2, y: 10.7, z: -4.6 });
    /* 牆面:腰線、上面一條雕花帶(一格一格的小方塊) */
    b.add(K().bbox(end + 20, 0.12, 0.6, 0.02), P.stone, { x: end / 2, y: 0.78, z: -4.82 });
    b.add(K().bbox(end + 20, 0.5, 0.58, 0.03), P.marble, { x: end / 2, y: 7.45, z: -4.84 });
    for (let x = -8; x < end + 8; x += 0.7) b.add(K().bbox(0.36, 0.3, 0.1, 0.02), P.marble2, { x, y: 7.45, z: -4.55 });
    /* 展區前面一排紅絨繩的欄杆(博物館那種) */
    const posts = [].concat(lay.map(L => L.x0 - GAP / 2), lay.length ? [lay[lay.length - 1].x0 + lay[lay.length - 1].w + GAP / 2] : []);
    posts.forEach(x => { b.add(K().bcyl(0.2, 0.24, 0.08, 14, 0.01), P.goldDark, { x, y: 0.04, z: -3.55, tone: 0 }); b.add(K().bcyl(0.045, 0.045, 0.95, 8, 0.01), P.gold, { x, y: 0.52, z: -3.55, tone: 0 }); b.add(K().sph(0.08, 10, 8), P.gold, { x, y: 1.02, z: -3.55, tone: 0 }); });
    /* 每一區:紅絨布面板 + 金邊 + 兩邊的柱子 */
    lay.forEach((L, k) => {
      const h = ROWS * CELL + 0.9, cy = Y0 + ROWS * CELL / 2;
      b.add(K().bbox(L.w, h, 0.12, 0.02), P.velvet, { x: L.cx, y: cy, z: -4.7, grad: 0.2, tone: 0.03 });
      for (const [w, hh, x, y] of [[L.w + 0.2, 0.14, L.cx, cy + h / 2], [L.w + 0.2, 0.14, L.cx, cy - h / 2], [0.14, h + 0.2, L.x0, cy], [0.14, h + 0.2, L.x0 + L.w, cy]]) b.add(K().bbox(w, hh, 0.2, 0.02), P.gold, { x, y, z: -4.62, tone: 0 });
      for (const x of [L.x0 - GAP / 2, L.x0 + L.w + GAP / 2]) {
        b.add(K().bbox(0.9, 0.4, 0.9, 0.05), P.stone, { x, y: 0.2, z: -4.3 });
        b.add(K().bcyl(0.3, 0.34, 6.8, 16, 0.03), P.marble, { x, y: 3.8, z: -4.3, grad: 0.12 });
        b.add(K().bbox(0.86, 0.3, 0.86, 0.04), P.gold, { x, y: 7.35, z: -4.3, tone: 0 });
      }
      /* 展示框:拿到的是金框(裡面是淺色絨布),沒拿到的是深色木框 */
      d.sections[k].items.forEach((it, i) => {
        const [x, y] = cellPos(L, i), got = it.got;
        b.add(K().bbox(FRAME + 0.2, FRAME + 0.2, 0.22, 0.05), got ? P.gold : P.woodD, { x, y, z: -4.5, tone: got ? 0 : 0.04 });
        b.add(K().bbox(FRAME, FRAME, 0.06, 0.01), got ? 0xf4e8d0 : 0x2a1a14, { x, y, z: -4.36, tone: 0.02 });
        b.add(K().bbox(0.78, 0.16, 0.06, 0.02), got ? P.goldDark : 0x4a3a30, { x, y: y - FRAME / 2 - 0.22, z: -4.5, tone: 0 });   // 名牌
      });
    });
    /* 入口:大銅牌的底座 + 畫架(布置徽章牆) */
    b.add(K().bbox(3.6, 1.4, 0.2, 0.05), P.wood, { x: EX, y: 6.5, z: -4.6 }).add(K().bbox(3.4, 1.2, 0.22, 0.04), P.gold, { x: EX, y: 6.5, z: -4.5, tone: 0 });
    for (const sx of [-1, 1]) b.add(K().bcyl(0.05, 0.05, 2.6, 6, 0.01), P.wood, { x: EX + sx * 0.5, y: 1.25, z: EZ, rz: sx * 0.12 });
    b.add(K().bcyl(0.05, 0.05, 2.5, 6, 0.01), P.wood, { x: EX, y: 1.2, z: EZ - 0.35, rx: -0.3 });
    b.add(K().bbox(1.5, 1.1, 0.08, 0.02), P.velvet, { x: EX, y: 1.85, z: EZ + 0.12, rx: -0.08 }).add(K().bbox(1.62, 1.22, 0.06, 0.02), P.gold, { x: EX, y: 1.85, z: EZ + 0.08, rx: -0.08, tone: 0 });
    for (let i = 0; i < 6; i++) b.add(K().bcyl(0.13, 0.13, 0.04, 12, 0.01), [0xf2c14e, 0xd8dde6, 0xc8844a][i % 3], { x: EX + (i % 3 - 1) * 0.42, y: 2.05 - Math.floor(i / 3) * 0.42, z: EZ + 0.18, rx: Math.PI / 2 - 0.08, tone: 0 });
    b.add(K().bbox(0.5, 0.06, 0.24, 0.01), P.wood, { x: EX, y: 1.26, z: EZ + 0.2 });
    const solid = b.build(T.id, { mat: { grain: 0.12, scale: 2.4, rough: 0.6 } });
    solid.traverse(o => { if (o.isMesh) { o.receiveShadow = true; o.castShadow = T.shadow; } });
    grp.add(solid);
    /* 3.59.0 牆、柱、天花板的造型:
       · 後牆一片大理石紋(原本是平平的米色)
       · 上面那一段做成浮雕帶:一格一格的花框 + 中間一朵玫瑰花飾
       · 柱子外面套一層有凹槽的柱身,上下各一圈線腳,柱頭兩個金色渦卷 */
    const marble = new THREE.Mesh(new THREE.PlaneGeometry(end + 20, 6.4), new THREE.MeshStandardMaterial({ map: marbleTex(end + 20), roughness: 0.35, metalness: 0.0, envMapIntensity: 0.6 }));
    marble.position.set(end / 2, 4.0, -4.745); marble.receiveShadow = true; grp.add(marble);
    const relief = new THREE.Mesh(new THREE.PlaneGeometry(end + 20, 3.0), new THREE.MeshStandardMaterial({ map: reliefTex(end + 20), roughness: 0.75 }));
    relief.position.set(end / 2, 9.6, -4.74); grp.add(relief);
    const flute = fluteTex(), fluteM = new THREE.MeshStandardMaterial({ map: flute, roughness: 0.5, color: lin(0xffffff) });
    const colB = new (K().Builder)(907); colB.ao = 0.1;
    lay.forEach(L => [L.x0 - GAP / 2, L.x0 + L.w + GAP / 2].forEach(x => {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.345, 0.37, 6.2, 24, 1, true), fluteM); c.position.set(x, 3.9, -4.3); c.castShadow = T.shadow; grp.add(c);
      colB.add(K().torus(0.36, 0.06, 8, 24), P.marble, { x, y: 0.82, z: -4.3, rx: Math.PI / 2 }).add(K().torus(0.33, 0.05, 8, 24), P.marble, { x, y: 6.98, z: -4.3, rx: Math.PI / 2 });
      colB.add(K().bbox(0.96, 0.12, 0.96, 0.03), P.marble, { x, y: 7.12, z: -4.3 });
      for (const sx of [-1, 1]) colB.add(K().torus(0.13, 0.045, 6, 14), P.goldDark, { x: x + sx * 0.4, y: 7.22, z: -3.86, tone: 0 });
    }));
    if (lay.length) { const cg = colB.build(T.id); cg.traverse(o => { if (o.isMesh) o.castShadow = T.shadow; }); grp.add(cg); }
    /* 繩子:兩根柱子之間垂下來一點 */
    const ropeM = new THREE.MeshStandardMaterial({ color: lin(0x9a1e2e), roughness: 0.7 });
    for (let i = 0; i + 1 < posts.length; i++) {
      const x0 = posts[i] + 0.05, x1 = posts[i + 1] - 0.05, span = x1 - x0, sag = Math.min(0.32, span * 0.06);
      const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(x0, 0.94, -3.55), new THREE.Vector3((x0 + x1) / 2, 0.94 - sag * 2, -3.55), new THREE.Vector3(x1, 0.94, -3.55));
      const rope = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.035, 6, false), ropeM); rope.castShadow = T.shadow; grp.add(rope);
    }
    /* 點得到的面:每一格一塊看不見的板子 */
    const hitM = new THREE.MeshBasicMaterial({ visible: false });
    lay.forEach((L, k) => d.sections[k].items.forEach((it, i) => { const [x, y] = cellPos(L, i); const m = new THREE.Mesh(new THREE.PlaneGeometry(CELL * 0.96, CELL * 0.96), hitM); m.position.set(x, y - 0.1, -4.3); m.userData.hit = 'badge'; m.userData.sec = k; m.userData.i = i; grp.add(m); }));
    const easel = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 2.6), hitM); easel.position.set(EX, 1.4, EZ + 0.25); easel.userData.hit = 'easel'; grp.add(easel);
    /* 拿到的框:一盞小燈打下來(畫質低不加燈,用發光的板子) */
    lay.forEach((L, k) => {
      const gotN = d.sections[k].items.filter(x => x.got).length;
      if (!gotN || T.id === 'low') return;
      const sp = new THREE.SpotLight(lin(0xfff0d0), 0.9, 12, 0.6, 0.6, 1.5); sp.position.set(L.cx, 7.4, -1.6); sp.target.position.set(L.cx, 3.2, -4.6); grp.add(sp, sp.target);
    });
    /* 3.61.0 近景的展示櫃:每一區前面一座大理石台,上面一個玻璃罩,裡面一座獎盃(這一區有拿到的是金色,一個都沒有是灰色)。
       只在直拿(手機、平板)時出現 —— 直拿時框照寬度放到最大,下面原本是一大片空地板 */
    const cases = new THREE.Group(); cases.visible = false; grp.add(cases);
    const cb = new (K().Builder)(911); cb.ao = 0.12, CZ = -2.75;
    lay.forEach((L, k) => {
      const got = d.sections[k].items.some(x => x.got), x = L.cx, z = CZ;
      cb.add(K().bbox(1.1, 0.1, 0.8, 0.03), P.stone, { x, y: 0.05, z }).add(K().bbox(0.86, 0.5, 0.62, 0.04), P.marble, { x, y: 0.35, z, grad: 0.15 });
      cb.add(K().bbox(0.98, 0.08, 0.72, 0.02), P.marble2, { x, y: 0.64, z }).add(K().bbox(0.88, 0.04, 0.64, 0.01), P.gold, { x, y: 0.56, z, tone: 0 });
      const metal = got ? P.gold : 0x9a948a;
      cb.add(K().bcyl(0.13, 0.17, 0.08, 16, 0.02), P.woodD, { x, y: 0.72, z, tone: 0.02 }).add(K().bcyl(0.035, 0.05, 0.18, 10, 0.01), metal, { x, y: 0.85, z, tone: 0 });
      cb.add(K().lathe('ach-cup', [[0.02, 0], [0.16, 0.04], [0.2, 0.2], [0.17, 0.28], [0.15, 0.29]], 18), metal, { x, y: 0.94, z, tone: 0 });
      for (const sx of [-1, 1]) cb.add(K().torus(0.065, 0.018, 6, 12), metal, { x: x + sx * 0.2, y: 1.1, z, tone: 0 });
    });
    if (lay.length) { const cg = cb.build(T.id); cg.traverse(o => { if (o.isMesh) { o.castShadow = T.shadow; o.receiveShadow = true; } }); cases.add(cg); }
    const glassM = new THREE.MeshStandardMaterial({ color: lin(0xdff4ff), transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.1, depthWrite: false });
    const edgeM = new THREE.MeshStandardMaterial({ color: lin(0xd9b24a), metalness: 0.7, roughness: 0.3 });
    lay.forEach(L => {
      /* 玻璃鐘罩:半球拉高,底下一圈金環 */
      const gl = new THREE.Mesh(new THREE.SphereGeometry(0.34, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), glassM); gl.scale.set(1, 1.55, 1); gl.position.set(L.cx, 0.68, CZ); gl.renderOrder = 2; cases.add(gl);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.025, 6, 28), edgeM); ring.rotation.x = Math.PI / 2; ring.position.set(L.cx, 0.69, CZ); cases.add(ring);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), edgeM); knob.position.set(L.cx, 0.68 + 0.34 * 1.55 + 0.02, CZ); cases.add(knob);
    });
    /* 展示櫃前面的地上:一塊嵌在地板裡的圓形金徽(星星 + 月桂),讓直拿時下面不是一片空地 */
    const medTex = canvasTex(256, 256, c => { const g = c.getContext('2d'), R = 128;
      g.fillStyle = '#7a1e2a'; g.beginPath(); g.arc(R, R, 124, 0, 7); g.fill();
      g.strokeStyle = '#e2b448'; g.lineWidth = 10; g.beginPath(); g.arc(R, R, 116, 0, 7); g.stroke(); g.lineWidth = 3; g.beginPath(); g.arc(R, R, 100, 0, 7); g.stroke();
      g.fillStyle = '#e2b448'; for (let k = 0; k < 18; k++) { const a = Math.PI * 0.62 + k / 17 * Math.PI * 1.76, x = R + Math.cos(a) * 84, y = R + Math.sin(a) * 84; g.save(); g.translate(x, y); g.rotate(a + Math.PI / 2); g.beginPath(); g.ellipse(0, 0, 6, 13, 0.5, 0, 7); g.fill(); g.restore(); }
      g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 26 : 60; g.lineTo(R + Math.cos(a) * r, R + Math.sin(a) * r); } g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,240,200,0.6)'; g.beginPath(); g.arc(R - 10, R - 14, 10, 0, 7); g.fill(); });
    const medM = new THREE.MeshStandardMaterial({ map: medTex, roughness: 0.4, metalness: 0.3, transparent: true });
    lay.forEach(L => { const m = new THREE.Mesh(new THREE.CircleGeometry(0.78, 40), medM); m.rotation.x = -Math.PI / 2; m.position.set(L.cx, 0.035, -1.2); m.receiveShadow = true; cases.add(m); });
    return { grp, end, cases };
  }
  /* 學園 / 遊戲大廳:入口牆上掛的兩面旗子(點了換展區) */
  function flagStand(T, cats, active) {
    const grp = new THREE.Group(), b = new (K().Builder)(941); b.ao = 0.18;
    const n = Math.max(1, cats.length), W = n * 1.5 + 0.4;
    b.add(K().bcyl(0.06, 0.06, W, 10, 0.01), P.goldDark, { y: 5.45, rz: Math.PI / 2, tone: 0 });
    for (const sx of [-1, 1]) b.add(K().sph(0.13, 10, 8), P.gold, { x: sx * W / 2, y: 5.45, tone: 0 });
    const solid = b.build(T.id, { mat: { grain: 0.1, scale: 3 } }); solid.traverse(o => { if (o.isMesh) { o.castShadow = T.shadow; o.receiveShadow = true; } }); grp.add(solid);
    const flags = [];
    cats.forEach((c, i) => {
      const on = c.id === active, x = -W / 2 + 0.95 + i * 1.5;
      const tex = canvasTex(256, 384, cv => { const g = cv.getContext('2d'), w = cv.width, h = cv.height;
        const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, on ? '#e2525f' : '#4f8f97'); gr.addColorStop(1, on ? '#a8303d' : '#2f5e66');
        g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, 0); g.lineTo(w, h); g.lineTo(w / 2, h - 60); g.lineTo(0, h); g.closePath(); g.fill();
        g.strokeStyle = on ? '#ffd66b' : '#cfe8e6'; g.lineWidth = 10; g.stroke();
        g.fillStyle = '#fff6e0'; g.font = '96px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(c.id === 'arcade' ? '🎮' : '🏫', w / 2, 98);
        g.font = '700 62px "Huninn", "PingFang TC", "Noto Sans TC", sans-serif'; g.shadowColor = 'rgba(0,0,0,0.45)'; g.shadowBlur = 6; g.shadowOffsetY = 3; g.fillText(c.short, w / 2, 222); });
      const m = new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.85, emissive: new THREE.Color(0xffffff), emissiveMap: tex, emissiveIntensity: 0 });
      const f = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 1.9), m); f.position.set(x, 4.45, 0.02); f.userData.hit = 'cat'; f.userData.cat = c.id; f.castShadow = T.shadow; grp.add(f); flags.push(f);
    });
    grp.userData.flags = flags; return grp;
  }

  /* ================= 掛上去 ================= */
  function mount(host, A, opts) {
    const r = typeof SceneRoom3D !== 'undefined' ? SceneRoom3D.renderer() : null;
    if (!r || typeof IslandKit === 'undefined' || typeof A.achData !== 'function') return null;
    const T = tier(), anim = T.anim && !still();
    const prevPR = r.getPixelRatio(), prevShadow = r.shadowMap.enabled, prevType = r.shadowMap.type;
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, T.pr));
    r.shadowMap.enabled = T.shadow; r.shadowMap.type = T.id === 'high' ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
    const scene = new THREE.Scene();
    scene.background = lin(0x1e120e); scene.fog = new THREE.Fog(lin(0x1e120e), 24, 60);
    const env = T.env ? envMap(r) : null; if (env) scene.environment = env;
    scene.add(new THREE.HemisphereLight(lin(0xffe8d0), lin(0x3a2418), 0.85));
    const key = new THREE.DirectionalLight(lin(0xfff0d8), 0.6); key.position.set(-4, 12, 10); key.target.position.set(0, 2, -4);
    if (T.shadow) { key.castShadow = true; key.shadow.mapSize.set(T.size, T.size); const sc = key.shadow.camera; sc.left = -14; sc.right = 14; sc.top = 10; sc.bottom = -6; sc.near = 4; sc.far = 40; key.shadow.bias = -0.0006; key.shadow.normalBias = 0.03; }
    scene.add(key, key.target);
    const cam = new THREE.PerspectiveCamera(45, 1, 0.1, 200), look = new THREE.Vector3();
    host.appendChild(r.domElement);
    const ui = document.createElement('div'); ui.className = 'sh-ui'; ui.id = 'sceneAchieve';
    ui.innerHTML = `<div class="sh-heads"></div><div class="sh-badges"></div><div class="sr-tabs sh-tabs"></div><div class="sh-hero-wrap"></div><button type="button" class="sh-easel" data-easel></button>
      <button type="button" class="sa-arrow sh-arrow is-l" data-pan="-1" aria-label="往左看">‹</button><button type="button" class="sa-arrow sh-arrow is-r" data-pan="1" aria-label="往右看">›</button><div class="sr-pop sh-pop" hidden></div>`;
    document.body.appendChild(ui);
    const $ = s => ui.querySelector(s);
    let data = null, sig = '', lay = [], gal = null, flagsG = null, catSig = '', alive = true, dirty = true, t = 0, hover = null, openKey = null;
    let panX = 0, panTo = 0, minX = 0, maxX = 0, vis = 6;
    const v = new THREE.Vector3();

    function update(A2) {
      const d = A2.achData();
      const nsig = JSON.stringify([d.cat, d.cats, d.title, d.n, d.total, d.action && d.action.label, d.sections.map(s => [s.name, s.items.map(i => [i.id, i.got, i.name])])]);
      data = d;
      if (nsig === sig) { refreshCard(); return; }
      const keepX = sig && JSON.parse(sig)[0] === d.cat ? panTo : null;
      sig = nsig;
      if (gal) { scene.remove(gal.grp); disposeTree(gal.grp); }
      lay = layout(d.sections); gal = gallery(scene, T, d, lay); scene.add(gal.grp);
      const nc = JSON.stringify([d.cats, d.cat]);
      if (nc !== catSig) { catSig = nc; if (flagsG) { scene.remove(flagsG); disposeTree(flagsG); flagsG = null; }
        if (d.cats.length > 1) { flagsG = flagStand(T, d.cats, d.cat); flagsG.position.set(EX, 0, -4.42); scene.add(flagsG); } }
      /* 展區上的牌子、框裡的徽章(原本那一頁的等級外框 HTML)、名牌 */
      $('.sh-heads').innerHTML = d.sections.map((s, k) => `<div class="sh-head" data-sec="${k}"><b>${esc(s.name)}</b><small>${s.got} / ${s.items.length}</small></div>`).join('');
      $('.sh-badges').innerHTML = d.sections.map((s, k) => s.items.map((it, i) => `<button type="button" class="sh-badge ${it.got ? 'is-got' : 'is-off'}" data-sec="${k}" data-i="${i}" aria-label="${esc(it.name)}${it.got ? ',已拿到' : ',還沒拿到'}">
        <span class="sh-art">${it.badgeHtml}</span><span class="sh-name">${esc(it.name)}</span></button>`).join('')).join('');
      $('.sh-tabs').innerHTML = d.cats.length > 1 ? d.cats.map(c => `<button type="button" class="sr-tab sh-tab ${c.id === d.cat ? 'is-on' : ''}" data-cat="${c.id}" aria-pressed="${c.id === d.cat}"><span>${esc(c.name)}</span></button>`).join('') : '';
      $('.sh-hero-wrap').innerHTML = `<div class="sh-hero"><small>${esc(d.title)}</small><b>${d.n}<i>/ ${d.total}</i></b></div>`;
      const easel = $('.sh-easel'); easel.hidden = !d.action; easel.innerHTML = d.action ? `<span aria-hidden="true">${d.action.icon}</span>${esc(d.action.label)}` : '';
      minX = 0; maxX = gal.end;
      relayout(); if (keepX != null) { panTo = keepX; clampPan(); panX = panTo; }
      dirty = true; refreshCard();
    }
    /* 上面那一排(回到島上、標題)佔掉的高度;手機橫拿兩個疊在一起,要多讓一點 */
    const topY = () => { const t = opts && opts.top ? opts.top() : 76; return innerHeight <= 520 ? Math.max(t, 104) : t; };
    function clampPan() { const lo = minX + vis - 0.6, hi = Math.max(lo, maxX - vis + 0.6); panTo = Math.max(lo, Math.min(hi, panTo)); return [lo, hi]; }
    function relayout() {
      const w = host.clientWidth || innerWidth, h = host.clientHeight || innerHeight, l = opts && opts.left ? opts.left() : 0, top = topY();
      r.setSize(w, h, false); cam.aspect = w / h;
      const top2 = top + (data && data.cats.length > 1 ? 48 : 0);   // 上面留一排放「學園 / 遊戲大廳」小牌的位置
      const fw = Math.max(200, w - l), fh = Math.max(200, h - top2 - 10), asp = fw / fh;
      cam.fov = asp < 1 ? 56 : 44;
      const short = fh < 320 && asp > 1.4, tall = asp < 0.9;
      if (gal && gal.cases) gal.cases.visible = tall;   // 手機橫拿:上面的浮雕帶和天花板切掉,框放大(3.59.0)
      const tv = Math.tan(cam.fov * Math.PI / 360), hh = short ? 3.0 : 4.0, ly = short ? 3.9 : tall && asp < 0.52 ? 3.45 : 3.7;   // 直拿:鏡頭往下一點,看得到前面的展示櫃
      vis = Math.max(2.6, Math.min((maxX - minX) / 2 + 0.6, asp * hh * 1.02, fw < 460 ? 2.7 : 99));
      const d = Math.max(vis / (tv * fw / h), hh / (tv * fh / h)) * 1.02;
      cam.userData.d = d;
      const first = panX === 0 && panTo === 0;
      const [lo] = clampPan(); if (first) { panTo = asp < 1 && lay.length ? lay[0].cx : lo; }   // 直拿:一進來就看到第一區的徽章(入口往左滑)
      clampPan(); if (!anim || !panX) panX = panTo;
      const el = tall && asp < 0.52 ? 0.16 : 0.05; look.set(panX, ly, -4.4); cam.position.set(panX, ly + Math.sin(el) * d, -4.4 + Math.cos(el) * d); cam.lookAt(look);
      cam.setViewOffset(w, h, -l / 2, -(top2 - 10) / 2, w, h); cam.updateProjectionMatrix();
      dirty = true;
    }
    function moveCam() { look.x = panX; cam.position.x = panX; cam.lookAt(look); cam.updateMatrixWorld(); }
    const proj = (x, y, z, o) => { v.set(x, y, z); if (o) o.localToWorld(v); v.project(cam); const w = host.clientWidth || innerWidth, h = host.clientHeight || innerHeight; return [(v.x + 1) / 2 * w, (1 - v.y) / 2 * h, v.z]; };
    function place() {
      if (!alive || !data) return;
      const l = opts && opts.left ? opts.left() : 0, W = host.clientWidth || innerWidth;
      const inView = (x, half) => x - half > l + 2 && x + half < W - 2;
      const clip = `inset(0 0 0 ${l}px)`; ['.sh-badges', '.sh-heads', '.sh-hero-wrap'].forEach(q => { $(q).style.clipPath = clip; });   // 不要畫到左邊選單上面
      /* 箭頭佔掉的兩邊:框在箭頭底下就先不能點(照樣畫在框裡) */
      const [plo, phi] = clampPan(), arL = panTo > plo + 0.05, arR = panTo < phi - 0.05;
      const eL = $('.sh-arrow.is-l'), eR = $('.sh-arrow.is-r'); eL.hidden = !arL; eR.hidden = !arR;
      const bl = arL ? eL.getBoundingClientRect().right + 4 : l + 4, br = arR ? eR.getBoundingClientRect().left - 4 : W - 4;
      /* 一格在畫面上多寬 → 徽章縮放 */
      const a0 = proj(panX, 3, -4.33), a1 = proj(panX + FRAME, 3, -4.33), px = a1[0] - a0[0];
      ui.style.setProperty('--sh-px', px.toFixed(1) + 'px'); ui.classList.toggle('is-tiny', px < 32);   // 框太小:名牌收起來,點了看卡片
      ui.querySelectorAll('.sh-badge').forEach(el => { const L = lay[+el.dataset.sec]; if (!L) return; const [x, y] = cellPos(L, +el.dataset.i);
        const c = proj(x, y, -4.33); el.style.transform = `translate(${c[0].toFixed(1)}px, ${c[1].toFixed(1)}px)`;
        /* 整個框在畫面外才收起來;只露出一部分的照樣畫在框裡(不會出現空框),只是先不能點 */
        el.classList.toggle('is-out', c[0] + px / 2 < l - 4 || c[0] - px / 2 > W + 4); el.classList.toggle('is-part', c[0] - px / 2 < bl || c[0] + px / 2 > br); });
      ui.querySelectorAll('.sh-head').forEach(el => { const L = lay[+el.dataset.sec]; if (!L) return;
        const c = proj(L.cx, Y0 + ROWS * CELL + 0.45 + 0.35, -4.5), half = (el.offsetWidth || 120) / 2;
        el.style.transform = `translate(${c[0].toFixed(1)}px, ${c[1].toFixed(1)}px) translate(-50%, -100%)`; el.classList.toggle('is-out', !inView(c[0], Math.min(half, px))); });
      const hero = $('.sh-hero'); if (hero) { const c = proj(EX, 6.5, -4.4); hero.style.transform = `translate(${c[0].toFixed(1)}px, ${c[1].toFixed(1)}px) translate(-50%, -50%)`; hero.classList.toggle('is-out', !inView(c[0], 40)); }
      const es = $('.sh-easel'); if (es && !es.hidden) { const c = proj(EX, 0.72, EZ + 0.3); es.style.transform = `translate(${c[0].toFixed(1)}px, ${c[1].toFixed(1)}px) translate(-50%, 0)`; es.classList.toggle('is-out', !inView(c[0], 60)); }
      if (flagsG) { flagsG.updateMatrixWorld(true); ui.querySelectorAll('.sh-tab').forEach((b, i) => { const fl = flagsG.userData.flags[i]; if (!fl) return;
        const p0 = proj(fl.position.x - 0.62, fl.position.y + 0.95, 0.05, flagsG), p1 = proj(fl.position.x + 0.62, fl.position.y - 0.95, 0.05, flagsG);
        b.style.width = Math.max(44, p1[0] - p0[0]).toFixed(1) + 'px'; b.style.height = Math.max(44, p1[1] - p0[1]).toFixed(1) + 'px';
        b.style.transform = `translate(${((p0[0] + p1[0]) / 2).toFixed(1)}px, ${((p0[1] + p1[1]) / 2).toFixed(1)}px) translate(-50%, -50%)`; b.classList.toggle('is-out', !inView((p0[0] + p1[0]) / 2, 20)); });
        /* 走到展區裡、看不到入口的旗子:旗子改成上面一排小牌,隨時能換 */
        const tabsEl = $('.sh-tabs'), tabs = [...tabsEl.children], chips = tabs.length > 0 && tabs.every(x => x.classList.contains('is-out'));
        tabsEl.classList.toggle('is-chips', chips);
        if (chips) { tabs.forEach(x => { x.classList.remove('is-out'); x.style.width = x.style.height = x.style.transform = ''; });
          const top = topY(); tabsEl.style.transform = `translate(${((l + W) / 2).toFixed(1)}px, ${top + 4}px) translateX(-50%)`; }
        else tabsEl.style.transform = ''; }

    }
    function frame() { moveCam(); r.render(scene, cam); place(); }
    let raf = 0, last = 0;
    const loop = now => {
      if (!alive) return; raf = requestAnimationFrame(loop);
      if (document.hidden) return;
      const panning = Math.abs(panTo - panX) > 0.002;
      if (anim) { if (now - last < 33) return; const dt = Math.min(0.1, (now - (last || now)) / 1000); last = now; t += dt; if (panning) { panX += (panTo - panX) * Math.min(1, dt * 7); dirty = true; } }
      else if (panning) { panX = panTo; dirty = true; }
      if (dirty) { dirty = false; frame(); }
    };
    /* 點、指、滑 */
    const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
    function pick(e) {
      const rc = r.domElement.getBoundingClientRect(); ndc.set((e.clientX - rc.left) / rc.width * 2 - 1, -((e.clientY - rc.top) / rc.height) * 2 + 1);
      ray.setFromCamera(ndc, cam);
      const objs = []; if (gal) objs.push(gal.grp); if (flagsG) objs.push(flagsG);
      const hit = ray.intersectObjects(objs, true).find(h => h.object.userData.hit);
      return hit ? hit.object.userData : null;
    }
    function setHover(hd) {
      const k = hd ? hd.hit + (hd.sec != null ? hd.sec + ':' + hd.i : '') + (hd.cat || '') : null; if (k === hover) return; hover = k;
      ui.querySelectorAll('.sh-badge').forEach(el => el.classList.toggle('is-hover', !!hd && hd.hit === 'badge' && +el.dataset.sec === hd.sec && +el.dataset.i === hd.i));
      $('.sh-easel').classList.toggle('is-hover', !!hd && hd.hit === 'easel');
      if (flagsG) flagsG.userData.flags.forEach(f => { f.material.emissiveIntensity = hd && hd.hit === 'cat' && hd.cat === f.userData.cat ? 0.35 : 0; });
      r.domElement.style.cursor = hd ? 'pointer' : ''; dirty = true;
    }
    let down = null;
    const onMove = e => {
      if (down) { const dx = e.clientX - down[0]; if (Math.abs(dx) > 8) down[3] = true;
        if (down[3]) { const per = (vis * 2) / Math.max(200, (host.clientWidth || innerWidth)); panTo = down[2] - dx * per; clampPan(); if (!anim) panX = panTo; dirty = true; } return; }
      if (e.pointerType === 'mouse') setHover(pick(e));
    };
    const onDown = e => { down = [e.clientX, e.clientY, panTo, false]; };
    const onUp = e => { const d = down; down = null; if (!d || d[3]) return; act(pick(e)); };
    r.domElement.addEventListener('pointermove', onMove); r.domElement.addEventListener('pointerdown', onDown); r.domElement.addEventListener('pointerup', onUp);
    ui.addEventListener('click', e => {
      const bd = e.target.closest('[data-i]'); if (bd && bd.classList.contains('sh-badge')) { act({ hit: 'badge', sec: +bd.dataset.sec, i: +bd.dataset.i }); return; }
      const ct = e.target.closest('[data-cat]'); if (ct) { act({ hit: 'cat', cat: ct.dataset.cat }); return; }
      if (e.target.closest('[data-easel]')) { act({ hit: 'easel' }); return; }
      const p = e.target.closest('[data-pan]'); if (p) { panTo += +p.dataset.pan * vis * 1.4; clampPan(); if (!anim) panX = panTo; dirty = true; return; }
      if (e.target.closest('[data-x]')) close();
    });
    ui.addEventListener('pointerover', e => { const bd = e.target.closest('.sh-badge'); setHover(bd ? { hit: 'badge', sec: +bd.dataset.sec, i: +bd.dataset.i } : null); });
    function act(hd) {
      if (!hd || !data) return;
      if (hd.hit === 'cat') { if (hd.cat !== data.cat) A.setAchCat(hd.cat); return; }
      if (hd.hit === 'easel') { if (data.action) data.action.run(); return; }
      if (hd.hit === 'badge') { const it = data.sections[hd.sec] && data.sections[hd.sec].items[hd.i]; if (it) open(it, hd.sec + ':' + hd.i); }
    }
    function open(it, k) {
      const p = $('.sh-pop'); openKey = k;
      p.innerHTML = `<div class="sr-scrim" data-x></div><div class="sr-card sh-card" role="dialog" aria-modal="true" aria-label="${esc(it.name)}">
        <button type="button" class="sr-x" data-x aria-label="關閉">×</button><h3>${esc(it.name)}</h3><p class="sh-note ${it.got ? 'is-got' : ''}">${it.got ? '已拿到' : '還沒拿到'}</p><div class="sr-card-body sh-card-body">${it.cardHtml}</div></div>`;
      p.hidden = false; const x = p.querySelector('.sr-x'); if (x) x.focus({ preventScroll: true });
    }
    function refreshCard() {
      const p = $('.sh-pop'); if (p.hidden || !openKey || !data) return;
      const [s, i] = openKey.split(':').map(Number), it = data.sections[s] && data.sections[s].items[i];
      if (!it) { close(); return; }
      const body = p.querySelector('.sh-card-body'); if (body && body.innerHTML !== it.cardHtml) open(it, openKey);
    }
    function close() { const p = $('.sh-pop'); p.hidden = true; p.innerHTML = ''; openKey = null; }
    const onKey = e => { if (e.key === 'Escape') { close(); return; } if (!$('.sh-pop').hidden) return;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { panTo += (e.key === 'ArrowLeft' ? -1 : 1) * vis * 1.4; clampPan(); dirty = true; } };
    addEventListener('keydown', onKey);
    const onResize = () => { relayout(); frame(); };
    addEventListener('resize', onResize);
    function disposeTree(o) { o.traverse(m => { if (m.isMesh) { if (m.geometry) m.geometry.dispose(); [].concat(m.material || []).forEach(mt => { if (mt.map) mt.map.dispose(); mt.dispose(); }); } }); }

    update(A); relayout(); frame();
    raf = requestAnimationFrame(loop);
    return {
      webgl: true, native: true,
      update(A2) { update(A2); },
      refresh() { dirty = true; },
      info: () => ({ calls: r.info.render.calls, tris: r.info.render.triangles, tier: T.id }),
      debug: () => data ? data.sections.map(s => ({ name: s.name, n: s.items.length, got: s.items.filter(i => i.got).length })) : [],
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
