/* ============================================
   島上的建築內部 · 場景即介面:技能果實、家具裝飾(3.48.0 起做,先給使用者看 DEMO)
   ────────────────────────────────────────────
   使用者 12/27 看了 3.47.0 說「四不像」:3D 房間上面蓋一整塊網頁面板。要的是
   **場景本身就是那一頁** —— 原本頁面上的每一筆商品,都是場景裡的一個東西:

     技能果實:一個分類一座貨架(木牌寫分類),每一顆果實就是一筆商品,
               下面掛名牌與價牌;點了跳出木框卡片:圖、名稱、原文說明、
               守護獸各階段的效果、價格與還差多少、**原本的兌換按鈕**。
     家具裝飾:家具用守護獸房間裡同一套 3D 模型(PetRoom.buildItem),擺在展示台上;
               房間風格是牆上的樣品畫,畫的就是那個風格的房間(真的蓋一間房間拍下來)。

   規則一個都不動:
     · 有哪些商品、價錢、買不買得起、已擁有、維護中、還差多少 —— 全部從原本的
       StudentApp.prizeCard()(兌換頁那張卡)讀出來,不自己算
     · 卡片上的兌換按鈕就是 prizeCard 的那幾顆(onclick 一樣是 StudentApp.buy)
   所以這裡只換長相與「怎麼找到那一筆」:最多兩下(點那一顆 → 按兌換)。

   畫面上常駐的只有:建築名稱橫幅、回到島上、積分/星星小牌子、分類木牌。
   貨架太多放不下時左右滑(拖曳、箭頭、點分類木牌),不整頁捲動。

   資料從 adapter 來,所以同一份程式也能在 DEMO(假資料)裡跑:
     adapter.sections()   → [{ id, title, icon, items: [{ id, name, art, price, star, state }] }]
     adapter.balance()    → { points, stars, showStars }
     adapter.detail(id)   → { icon, name, desc, effects: [[階段, 效果, 是不是現在]], buttons }
     adapter.empty        → { title, text }   沒有商品時貨架上的那一句
   state:{ k: 'ok' | 'owned' | 'short' | 'wait' | 'maint' | 'out', text }
============================================ */
const SceneShop = (() => {
  const lin = h => (typeof IslandKit !== 'undefined' && IslandKit.lin ? IslandKit.lin(h) : new THREE.Color(h).convertSRGBToLinear());
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const still = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  const lowGfx = () => { try { return localStorage.getItem('island-gfx') === 'low'; } catch (e) { return false; } };

  /* ---------- 房間風格的樣品畫:真的蓋一間那個風格的房間,從門口拍一張 ---------- */
  const thumbs = {};
  function styleThumb(styleId) {
    if (thumbs[styleId]) return thumbs[styleId];
    if (typeof RoomThemes === 'undefined' || typeof PetRoom === 'undefined') return null;
    let r2 = null, url = null;
    try {
      const T = THREE, P = Object.create(PetRoom);
      P.style = styleId; P.mats = PetRoom.makeMats(PetRoom.LOOKS[styleId] || PetRoom.LOOKS.wood);
      P.badgeItems = []; P.itemMeshes = {};
      const sc = new T.Scene(), L = PetRoom.LOOKS[styleId] || PetRoom.LOOKS.wood;
      const built = RoomThemes.build(P, styleId);
      sc.add(built.group);
      sc.background = new T.Color(...L.sky);
      const hemi = new T.HemisphereLight(new T.Color(...L.hemi), new T.Color(...L.ground), 0.75); sc.add(hemi);
      const sun = new T.DirectionalLight(new T.Color(...L.sun), 1.2 * L.sunK); sun.position.set(2, 6, -4); sc.add(sun);
      sc.add(new T.AmbientLight(0xffffff, 0.25 * L.ambK));
      (PetRoom.LAMP_SPOTS || []).slice(0, 3).forEach(([x, y]) => { const l = new T.PointLight(new T.Color(...L.lamp), 0.45 * L.lampK, 8, 2); l.position.set(x, PetRoom.WALL_H - 0.4, -y); sc.add(l); });
      const half = PetRoom.ROOM / 2, cam = new T.PerspectiveCamera(58, 16 / 10, 0.05, 60);
      cam.position.set(0, 1.55, -(-half + 0.6)); cam.lookAt(0, 1.25, -half);
      r2 = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
      r2.outputEncoding = T.sRGBEncoding; r2.toneMapping = T.ACESFilmicToneMapping; r2.toneMappingExposure = 1.05;
      r2.setPixelRatio(1); r2.setSize(512, 320, false);
      r2.render(sc, cam);
      url = r2.domElement.toDataURL('image/jpeg', 0.86);
      sc.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(m => { if (m.map) m.map.dispose(); m.dispose(); }); });
    } catch (e) { console.warn('[家具展示間] 樣品畫畫不出來', styleId, e.message); }
    if (r2) { r2.dispose(); if (r2.forceContextLoss) r2.forceContextLoss(); }
    return (thumbs[styleId] = url);
  }

  /* ---------- 家具:房間裡同一套模型 ---------- */
  let furnCtx = null;
  function furniture(id) {
    if (typeof PetRoom === 'undefined' || !PetRoom.buildItem) return null;
    if (!furnCtx) { furnCtx = Object.create(PetRoom); furnCtx.style = 'wood'; furnCtx.mats = PetRoom.makeMats(PetRoom.LOOKS.wood); }
    try { return furnCtx.buildItem(id); } catch (e) { console.warn('[家具展示間]', id, e.message); return null; }
  }

  /* ---------- 貼圖小工具 ---------- */
  const emojiCache = {};
  const emojiTex = e => emojiCache[e] || (emojiCache[e] = canvasTex(160, 160, c => { c.font = '120px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(e || '🎁', 80, 88); }));
  const texCache = {};
  function imgTex(src, onload, onerr) {
    if (!src) return null;
    if (texCache[src]) { if (texCache[src].userData.bad && onerr) setTimeout(onerr, 0); return texCache[src]; }
    const t = new THREE.TextureLoader().load(src, onload, undefined, () => { t.userData.bad = true; if (onerr) onerr(); });
    t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
    return (texCache[src] = t);
  }
  function canvasTex(w, h, fn) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
  }
  /* 分類木牌上的字畫在貼圖上(場景的一部分,跟著鏡頭動) */
  const signTex = (title, icon) => canvasTex(512, 128, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#c9925a'); g.addColorStop(1, '#8a5a34');
    c.fillStyle = g; c.beginPath(); c.roundRect(6, 6, w - 12, h - 12, 22); c.fill();
    c.strokeStyle = '#5a3520'; c.lineWidth = 8; c.stroke();
    c.fillStyle = '#fff6e0'; c.font = '700 64px Huninn, "Noto Sans TC", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.shadowColor = 'rgba(0,0,0,.35)'; c.shadowOffsetY = 3; c.fillText(`${icon ? icon + ' ' : ''}${title}`, w / 2, h / 2 + 4);
  });

  /* 木板、磚地的貼圖(畫一次,大家共用) */
  const plank = {};
  function plankTex(kind) {
    if (plank[kind]) return plank[kind];
    const P = { fruit: ['#7a4a2a', '#6b4128', '#83512e'], room: ['#b07a44', '#a8723e', '#bb8550'], wall: ['#e6cf9e', '#dcc490', '#ecd6a8'],
                floor: ['#8a5e36', '#7d5530', '#946640'], tile: ['#6a5a48', '#5e5040', '#76644e'] }[kind] || ['#8a5e36', '#7d5530', '#946640'];
    const t = canvasTex(256, 256, (c, w, h) => {
      if (kind === 'tile') { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { c.fillStyle = P[(x + y) % 3]; c.fillRect(x * 64 + 2, y * 64 + 2, 60, 60); } return; }
      for (let i = 0; i < 8; i++) { c.fillStyle = P[i % 3]; c.fillRect(0, i * 32, w, 32); c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(0, i * 32 + 30, w, 2);
        c.fillStyle = 'rgba(255,255,255,.05)'; for (let k = 0; k < 6; k++) c.fillRect((i * 53 + k * 41) % w, i * 32 + 6 + k * 3, 30, 1); }
    });
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(kind === 'tile' ? 3 : 2, kind === 'tile' ? 3 : 2);
    return (plank[kind] = t);
  }
  /* 牆紙:果實店是溫室的深綠藤蔓花紋,其他是米色條紋小花 */
  const wallp = {};
  function wallTex(kind) {
    const fr = kind === 'fruit';
    if (wallp[fr]) return wallp[fr];
    const t = canvasTex(256, 256, (c, w, h) => {
      c.fillStyle = fr ? '#2f4a46' : '#e2c995'; c.fillRect(0, 0, w, h);
      c.fillStyle = fr ? 'rgba(140,200,150,.08)' : 'rgba(255,255,255,.18)'; for (let x = 0; x < w; x += 64) c.fillRect(x, 0, 28, h);
      c.fillStyle = fr ? 'rgba(150,220,160,.16)' : 'rgba(170,110,60,.16)';
      for (let y = 32; y < h; y += 64) for (let x = 46; x < w; x += 64) { c.beginPath(); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; c.ellipse(x + Math.cos(a) * 6, y + Math.sin(a) * 6, 6, 3.5, a, 0, 7); } c.fill(); }
    });
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return (wallp[fr] = t);
  }
  let halo0 = null;
  const haloTex = () => halo0 || (halo0 = canvasTex(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 8, 64, 64, 62); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(0.45, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); }));
  /* 玻璃罩:中間透明、邊緣亮(看得到是一顆罩子,也不擋住裡面的果實) */
  function rimMat(dim) {
    return new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { c: { value: new THREE.Color(dim ? 0x9a9a9a : 0xbfffee) }, k: { value: dim ? 0.35 : 0.9 } },
      vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform vec3 c; uniform float k; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - abs(dot(vN, vV)), 2.2); float s = pow(max(dot(reflect(-vV, vN), normalize(vec3(-0.4,0.8,0.5))), 0.0), 24.0); gl_FragColor = vec4(c, (f * 0.85 + s * 0.6) * k); }'
    });
  }

  /* ---------- 場景 ---------- */
  /* 一格的寬與高。高度要讓下面一排的東西頂端和上面那排的名牌價牌之間還留一點空(3.57.0 加高,原本 1.45~1.8 會疊在一起) */
  const CELL = { fruit: [1.3, 1.85], room: [1.5, 2.0], style: [1.9, 2.25], normal: [1.3, 1.85] };
  const COLS = { fruit: 3, room: 3, style: 2, normal: 3 };

  function mount(host, ui, opt) {
    const kind = opt.kind, ad = opt.adapter, warm = kind !== 'fruit';
    const R = typeof SceneRoom3D !== 'undefined' && SceneRoom3D.renderer ? SceneRoom3D.renderer() : null;
    if (!R) return null;
    const T = THREE, scene = new T.Scene(), K = SceneRoom3D.kit(scene);
    const cam = new T.PerspectiveCamera(42, 1, 0.1, 90);
    let units = [], picks = [], raf = 0, alive = true, t = 0, last = 0, pan = 0, panTo = 0, sel = null, dragging = null;

    /* 房間殼 */
    if (kind === 'fruit') {
      scene.background = lin(0x1c2e2a); scene.fog = new T.Fog(lin(0x1c2e2a), 18, 44);
      scene.add(new T.HemisphereLight(lin(0xf0fff4), lin(0x2a3a2a), 0.85));
      const key = new T.DirectionalLight(lin(0xfff0d0), 0.9); key.position.set(4, 10, 8); scene.add(key);
    } else {
      scene.background = lin(0x3a2a1a); scene.fog = new T.Fog(lin(0x3a2a1a), 18, 44);
      scene.add(new T.HemisphereLight(lin(0xfff4e0), lin(0x4a3020), 0.85));
      const key = new T.DirectionalLight(lin(0xffe8c8), 0.95); key.position.set(-4, 10, 8); scene.add(key);
    }
    const world = new T.Group(); scene.add(world);

    /* 一個分類一座貨架;貨架橫著排,鏡頭左右平移 */
    /* 3.59.0:手機直拿(很窄又很高)時一層放 2 樣、櫃子變高變窄,東西和名牌才夠大;轉成橫的再變回 3 樣 */
    /* 手機橫拿(很矮):一層多放幾樣(最多 6 樣)、櫃子變矮變寬,一樣是為了東西和名牌夠大 */
    const narrowNow = () => { const f = free(), aw = f.W - f.left, ah = f.H - f.top - f.bottom; return aw < 900 && ah > aw * 1.25 ? 'tall' : ah < 330 && aw > ah * 1.5 ? 'short' : ''; };
    let narrow = narrowNow();
    /* 3.61.0 手機橫拿:一層最多放「這間店最多那一區的件數」,不再一律 6 格(獎品只有 4 樣時櫃子空兩格,東西被擠小、名字只剩兩個字) */
    let maxLen = 6;
    const colsOf = k => (narrow === 'tall' && COLS[k] > 2 ? 2 : narrow === 'short' ? Math.min(COLS[k] * 2, Math.max(COLS[k], maxLen)) : COLS[k]);
    function build() {
      while (world.children.length) world.remove(world.children[0]);
      units = []; picks = [];
      const secs = ad.sections();
      maxLen = Math.max(1, ...secs.map(sc => sc.items.length));
      let x = 0;
      const floorC = kind === 'fruit' ? 0x5a4030 : 0x8a5e36, wallC = kind === 'fruit' ? 0x2f4a46 : 0xd9bf8e;
      secs.forEach((sec, si) => {
        const k = sec.layout || kind, cols = Math.min(colsOf(k), Math.max(1, sec.items.length)), rows = Math.max(1, Math.ceil(sec.items.length / colsOf(k)));
        const [cw, ch] = CELL[k], w = Math.max(cols, colsOf(k)) * cw + 0.8, h = rows * ch + 0.5;
        const u = new T.Group(); u.position.x = x + w / 2; world.add(u);
        // 背板、貨架板、立柱
        const back = new T.Mesh(new T.BoxGeometry(w, h + 1.4, 0.2), k === 'style' ? K.std(wallC, { map: plankTex('wall') }) : K.std(0xffffff, { map: plankTex(kind) })); back.position.set(0, (h + 1.4) / 2, -0.6); u.add(back);
        // 頂上的屋簷(果實店是綠葉、展示間是木頭)與兩盞燈
        const eave = new T.Mesh(new T.BoxGeometry(w + 0.5, 0.22, 1.3), K.std(kind === 'fruit' ? 0x3f7a3a : 0x6b4128)); eave.position.set(0, h + 1.45, 0); u.add(eave);
        if (kind === 'normal') for (let i = 0; i < Math.round(w * 2); i++) { const fl2 = new T.Mesh(new T.ConeGeometry(0.16, 0.36, 3), K.std([0xd9576b, 0xf2c14e, 0x2fa4a0][i % 3])); fl2.rotation.z = Math.PI; fl2.position.set(-w / 2 + 0.1 + i * w / Math.round(w * 2), h + 1.2, 0.62); u.add(fl2); }
        if (kind === 'fruit') for (let i = 0; i < Math.round(w * 2.2); i++) { const lf = new T.Mesh(new T.SphereGeometry(0.16 + (i % 3) * 0.04, 8, 6), K.std([0x4f9a48, 0x5fb256, 0x3d7a38][i % 3])); lf.position.set(-w / 2 - 0.15 + i * (w + 0.3) / Math.round(w * 2.2), h + 1.38 - (i % 2) * 0.12, 0.6); lf.scale.y = 0.7; u.add(lf); }
        [-1, 1].forEach(sx => { const lp = new T.Mesh(new T.SphereGeometry(0.09, 10, 8), K.glow(0xffe0a0)); lp.position.set(sx * w * 0.3, h + 1.25, 0.45); u.add(lp); });
        for (let r = 0; r < rows; r++) {
          const y = 0.35 + r * ch;
          if (k !== 'style') { const b = new T.Mesh(new T.BoxGeometry(w - 0.1, 0.1, 1.0), K.std(kind === 'fruit' ? 0x9a6338 : 0xc9925a)); b.position.set(0, y, -0.1); u.add(b); const lip = new T.Mesh(new T.BoxGeometry(w - 0.1, 0.05, 0.05), K.std(0xd9b24a, { metalness: 0.6, roughness: 0.35 })); lip.position.set(0, y + 0.02, 0.41); u.add(lip); }
        }
        [-1, 1].forEach(sx => { const p = new T.Mesh(new T.BoxGeometry(0.16, h + 1.4, 1.0), K.std(0x5a3520)); p.position.set(sx * (w / 2), (h + 1.4) / 2, -0.1); u.add(p); });
        // 分類木牌
        const sign = new T.Mesh(new T.PlaneGeometry(2.8, 0.7), new T.MeshBasicMaterial({ map: signTex(sec.title, sec.icon), transparent: true, toneMapped: false }));
        sign.position.set(0, h + 0.85, -0.45); u.add(sign);
        // 每一筆商品
        sec.items.forEach((it, i) => {
          const c = i % colsOf(k), r = Math.floor(i / colsOf(k));
          const px = (c - (Math.min(colsOf(k), sec.items.length) - 1) / 2) * cw, py = 0.4 + (rows - 1 - r) * ch;
          const g = new T.Group(); g.position.set(px, py, 0); u.add(g);
          const dim = it.state && ['short', 'maint', 'out'].includes(it.state.k);
          if (it.art.type === 'fruit') {
            const stand = new T.Mesh(new T.CylinderGeometry(0.22, 0.3, 0.12, 20), K.std(0xc9a24a, { metalness: 0.5, roughness: 0.4 })); stand.position.y = 0.06; g.add(stand);
            /* 玻璃罩:只畫邊緣的亮光(菲涅耳),中間透明,果實的圖才看得清楚 */
            const glass = new T.Mesh(new T.SphereGeometry(0.44, 28, 20), rimMat(dim));
            glass.position.y = 0.6; glass.renderOrder = 3; g.add(glass);
            const halo = new T.Sprite(new T.SpriteMaterial({ map: haloTex(), transparent: true, depthWrite: false, opacity: dim ? 0.25 : 0.8, color: lin(dim ? 0x9a9a9a : 0x9ff5e0) }));
            halo.scale.set(1.1, 1.1, 1); halo.position.y = 0.6; halo.renderOrder = 1; g.add(halo);
            let sp = null;   // 技能圖載不到(例如 guardian-art 還沒部署)就換成技能的 emoji
            const tex = imgTex(it.art.img, () => draw(), () => { if (sp) { sp.material.map = emojiTex(it.art.emoji); sp.material.needsUpdate = true; draw(); } });
            if (tex) { sp = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, color: dim ? new T.Color(0.55, 0.55, 0.55) : new T.Color(1, 1, 1) })); sp.scale.set(0.62, 0.62, 1); sp.position.y = 0.6; sp.renderOrder = 2; g.add(sp); }
            else { const sp = new T.Sprite(new T.SpriteMaterial({ map: canvasTex(128, 128, cx => { cx.font = '96px serif'; cx.textAlign = 'center'; cx.fillText(it.art.emoji || '✦', 64, 100); }), transparent: true })); sp.scale.set(0.5, 0.5, 1); sp.position.y = 0.6; g.add(sp); }
            g.userData.bob = glass;
          } else if (it.art.type === 'prize') {
            /* 獎品:絨布墊上放著它的圖示(老師上架時選的那個) */
            const cush = new T.Mesh(new T.CylinderGeometry(0.42, 0.46, 0.16, 24), K.std(0xb23c52)); cush.position.y = 0.08; g.add(cush);
            const top = new T.Mesh(new T.CylinderGeometry(0.4, 0.42, 0.04, 24), K.std(0xd9576b)); top.position.y = 0.18; g.add(top);
            const sp = new T.Sprite(new T.SpriteMaterial({ map: emojiTex(it.art.emoji), transparent: true, depthWrite: false, color: dim ? new T.Color(0.55, 0.55, 0.55) : new T.Color(1, 1, 1) }));
            sp.scale.set(0.72, 0.72, 1); sp.position.y = 0.62; g.add(sp); g.userData.bob = sp; g.userData.bobY = 0.62;
          } else if (it.art.type === 'furniture') {
            const ped = new T.Mesh(new T.CylinderGeometry(0.5, 0.56, 0.12, 28), K.std(0x6b4128)); ped.position.y = 0.06; g.add(ped);
            const rim = new T.Mesh(new T.TorusGeometry(0.5, 0.025, 6, 32), K.std(0xd9b24a, { metalness: 0.6, roughness: 0.35 })); rim.rotation.x = Math.PI / 2; rim.position.y = 0.12; g.add(rim);
            const m = furniture(it.art.model);
            if (m) {
              /* 平的(地毯)立起來斜斜地放,看得到花色;其他放大到差不多一格大 */
              let box = new T.Box3().setFromObject(m), sz = box.getSize(new T.Vector3());
              const flat = sz.y < 0.2 * Math.max(sz.x, sz.z);
              if (flat) { m.rotation.x = Math.PI / 2.6; box = new T.Box3().setFromObject(m); sz = box.getSize(new T.Vector3()); }
              const s = Math.min(1.0 / Math.max(sz.x, sz.z, 0.01), 1.0 / Math.max(sz.y, 0.01), 1.6);
              m.scale.multiplyScalar(s); box = new T.Box3().setFromObject(m);
              m.position.y = 0.13 - box.min.y; m.position.x -= (box.min.x + box.max.x) / 2; m.position.z -= (box.min.z + box.max.z) / 2;
              const holder = new T.Group(); holder.add(m); g.add(holder); g.userData.spin = holder; g.userData.top = box.max.y - box.min.y + 0.13;
              if (dim) m.traverse(o => { if (o.material) { o.material = o.material.clone(); o.material.color && o.material.color.multiplyScalar(0.55); } });
            }
          } else if (it.art.type === 'style') {
            const url = styleThumb(it.art.style);
            const frame = new T.Mesh(new T.BoxGeometry(1.72, 1.16, 0.08), K.std(0x6b4128)); frame.position.set(0, 0.85, -0.45); g.add(frame);
            const gold = new T.Mesh(new T.BoxGeometry(1.62, 1.06, 0.02), K.std(0xd9b24a, { metalness: 0.6, roughness: 0.35 })); gold.position.set(0, 0.85, -0.41); g.add(gold);
            const pic = new T.Mesh(new T.PlaneGeometry(1.56, 0.98), url ? new T.MeshBasicMaterial({ map: imgTex(url, () => draw()), toneMapped: false, color: dim ? lin(0x9a9a9a) : 0xffffff }) : K.std(0xcfc4b0));
            pic.position.set(0, 0.85, -0.395); g.add(pic);
            const lamp = new T.Mesh(new T.BoxGeometry(0.5, 0.06, 0.18), K.std(0xc9a24a, { metalness: 0.7, roughness: 0.3 })); lamp.position.set(0, 1.49, -0.36); g.add(lamp);
          }
          if (it.state && it.state.k === 'owned') {
            const ok = new T.Sprite(new T.SpriteMaterial({ map: canvasTex(128, 128, cx => { cx.fillStyle = '#2f8a4a'; cx.beginPath(); cx.arc(64, 64, 56, 0, 7); cx.fill(); cx.strokeStyle = '#fff'; cx.lineWidth = 14; cx.lineCap = 'round'; cx.beginPath(); cx.moveTo(36, 66); cx.lineTo(56, 86); cx.lineTo(94, 42); cx.stroke(); }), transparent: true, depthTest: false }));
            ok.scale.set(0.32, 0.32, 1); ok.position.set(it.art.type === 'style' ? 0.78 : 0.42, it.art.type === 'style' ? 1.38 : it.art.type === 'furniture' ? Math.min(1.1, (g.userData.top || 0.8) + 0.05) : 1.0, 0.2); g.add(ok);
          }
          g.traverse(o => { o.userData.pick = it.id; });
          picks.push({ id: it.id, it, g, sec: si, secLayout: sec.layout || '' });
        });
        if (!sec.items.length && ad.empty) {
          const note = new T.Mesh(new T.PlaneGeometry(2.6, 0.8), new T.MeshBasicMaterial({ map: canvasTex(512, 160, (cx, W2, H2) => { cx.fillStyle = '#fffbe9'; cx.fillRect(0, 0, W2, H2); cx.fillStyle = '#5a3a20'; cx.font = '700 40px sans-serif'; cx.textAlign = 'center'; cx.fillText(ad.empty.title, W2 / 2, 70); cx.font = '28px sans-serif'; cx.fillText(ad.empty.text.slice(0, 22), W2 / 2, 122); }), toneMapped: false }));
          note.position.set(0, 1.1, -0.45); u.add(note);
        }
        units.push({ sec, x: x + w / 2, w, h: h + 1.4, g: u });
        x += w + 0.7;
      });
      if (!secs.length) {   // 一筆都沒有:空貨架與一句說明
        const u = new T.Group(); world.add(u);
        /* 3.57.0:空櫃子也是一座像樣的木櫃(木紋背板、屋簷、立柱、兩層板),不是一塊平平的咖啡色板子 */
        const back = new T.Mesh(new T.BoxGeometry(5, 3.6, 0.2), K.std(0xffffff, { map: plankTex(kind === 'fruit' ? 'fruit' : 'room') })); back.position.set(0, 1.8, -0.6); u.add(back);
        const eave = new T.Mesh(new T.BoxGeometry(5.5, 0.22, 1.3), K.std(kind === 'fruit' ? 0x3f7a3a : 0x6b4128)); eave.position.set(0, 3.65, 0); u.add(eave);
        [-1, 1].forEach(sx => { const p = new T.Mesh(new T.BoxGeometry(0.16, 3.6, 1.0), K.std(0x5a3520)); p.position.set(sx * 2.5, 1.8, -0.1); u.add(p); });
        [0.6, 1.9].forEach(y => { const b = new T.Mesh(new T.BoxGeometry(4.8, 0.1, 1.0), K.std(kind === 'fruit' ? 0x9a6338 : 0xc9925a)); b.position.set(0, y, -0.1); u.add(b);
          const lip = new T.Mesh(new T.BoxGeometry(4.8, 0.05, 0.05), K.std(0xd9b24a, { metalness: 0.6, roughness: 0.35 })); lip.position.set(0, y + 0.02, 0.41); u.add(lip); });
        units.push({ sec: { title: '' }, x: 0, w: 5, h: 3.6, g: u, empty: true });
      }
      // 遠處的牆與燈
      const total = Math.max(8, x + 6);
      /* 3.57.0:整間店是一個房間 —— 一整片地板一路鋪到畫面外(原本每座貨架底下各一小塊,旁邊露出黑底),
         牆有壁紙、下半截護牆板、腰線和踢腳板,不再是一片平平的米色 */
      const RW = total + 40, cxw = total / 2 - 3;
      const floorTex = plankTex(kind === 'fruit' ? 'tile' : 'floor').clone(); floorTex.needsUpdate = true; floorTex.repeat.set(RW / 4, 20);
      const floor = new T.Mesh(new T.PlaneGeometry(RW, 80), K.std(0xffffff, { map: floorTex })); floor.rotation.x = -Math.PI / 2; floor.position.set(cxw, 0, 38); world.add(floor);
      const paper = wallTex(kind).clone(); paper.needsUpdate = true; paper.repeat.set(RW / 3, 10);
      const wall = new T.Mesh(new T.PlaneGeometry(RW, 34), K.std(0xffffff, { map: paper })); wall.position.set(cxw, 16, -1.2); world.add(wall);
      const wainTex = plankTex(kind === 'fruit' ? 'fruit' : 'room').clone(); wainTex.needsUpdate = true; wainTex.repeat.set(RW / 2.5, 1); wainTex.rotation = Math.PI / 2;
      const wain = new T.Mesh(new T.PlaneGeometry(RW, 1.3), K.std(kind === 'fruit' ? 0xb8a890 : 0xd0b090, { map: wainTex })); wain.position.set(cxw, 0.65, -1.19); world.add(wain);
      [[1.33, 0.09, 0x6b4128], [0.08, 0.16, 0x4a2c18]].forEach(([y, hh, c]) => { const b = new T.Mesh(new T.BoxGeometry(RW, hh, 0.08), K.std(c)); b.position.set(cxw, y, -1.15); world.add(b); });
      /* (3.57.0 拿掉原本飄在半空中的一排燈泡:看起來像幾顆白點,不像燈) */
      fitCam(); labels(); hud();
    }

    /* 鏡頭:一次看得到幾座貨架看畫面寬窄;左邊選單和上下的牌子讓開 */
    let view = { n: 1, dist: 8, cy: 2 };
    function free() {
      const ins = opt.insets ? opt.insets() : { left: 0, top: 0, bottom: 0 };
      return { W: host.clientWidth || innerWidth, H: host.clientHeight || innerHeight, ...ins };
    }
    function fitCam() {
      if (narrowNow() !== narrow) { narrow = narrowNow(); build(); return; }
      const f = free(), more = units.filter(u => !u.empty).length > 1, side = more ? (f.W - f.left < 460 ? 40 : 64) : 0, aw = f.W - f.left - side * 2, ah = f.H - f.top - f.bottom, asp = aw / ah;
      const uw = units.length ? Math.max(...units.map(u => u.w)) : 5, uh = units.length ? Math.max(...units.map(u => u.h)) : 4;
      view.n = Math.max(1, Math.min(units.length || 1, Math.floor((asp * uh) / (uw + 0.7) + 0.55) || 1));
      /* 一座貨架至少要有 280px 寬,名牌才放得下(手機橫拿原本一次塞三座,名牌全被截掉) */
      view.n = Math.max(1, Math.min(view.n, Math.floor(aw / 280)));
      const needW = view.n * (uw + 0.7), needH = uh + 0.6;
      const vfov = cam.fov * Math.PI / 180, dH = (needH / 2) / Math.tan(vfov / 2) * (f.H / ah), dW = (needW / 2) / Math.tan(vfov / 2) * (f.H / aw);
      view.dist = Math.max(dH, dW) + 0.3; view.cy = uh / 2 - 0.1;
      /* 霧跟著鏡頭距離走:手機直拿鏡頭退得很遠,原本固定 18~44 的霧會把整間店蓋暗 */
      if (scene.fog) { scene.fog.near = view.dist + 6; scene.fog.far = view.dist + 30; }
      R.setSize(f.W, f.H, false); cam.aspect = f.W / f.H;
      // 可用區域的中心不在畫面正中間(左邊有選單、上面有牌子):用 viewOffset 把畫面推過去
      cam.setViewOffset(f.W, f.H, -(f.left / 2), -(f.top - f.bottom) / 2, f.W, f.H);
      cam.updateProjectionMatrix();
      clampPan(); placeCam(); draw();
    }
    const step = () => (units[0] ? units[0].w + 0.7 : 4);
    const panMax = () => units.length ? Math.max(0, units[units.length - 1].x - units[0].x - (view.n - 1) * ((units[0].w + 0.7))) : 0;
    const panBase = () => units.length ? units[0].x + (view.n - 1) * (units[0].w + 0.7) / 2 : 0;
    function clampPan() { panTo = Math.max(0, Math.min(panMax(), panTo)); pan = Math.max(0, Math.min(panMax(), pan)); }
    function placeCam() { const x = panBase() + pan; cam.position.set(x, view.cy + 0.4, view.dist); cam.lookAt(x, view.cy, 0); }

    /* ---------- HTML:名牌、價牌、HUD、彈出卡片(在 ui 那一層) ---------- */
    ui.innerHTML = `<div class="shp-tags"></div><div class="shp-hud"></div><div class="shp-pop" hidden></div>`;
    const tagsEl = ui.querySelector('.shp-tags'), hudEl = ui.querySelector('.shp-hud'), popEl = ui.querySelector('.shp-pop');
    function labels() {
      tagsEl.innerHTML = picks.map(p => {
        const st = p.it.state || { k: 'ok' };
        const price = [p.it.price > 0 ? `${p.it.price} 點` : '', p.it.star > 0 ? `★ ${p.it.star}` : ''].filter(Boolean).join(' · ');
        /* 窄的名牌(手機)也要看得到價錢:寫短一點(30點★10) */
        const short = [p.it.price > 0 ? `${p.it.price}點` : '', p.it.star > 0 ? `★${p.it.star}` : ''].join('');
        return `<button type="button" class="shp-tag is-${st.k}" data-id="${esc(p.id)}">
          <b class="shp-name">${esc(p.it.name)}</b>
          <span class="shp-price">${st.k === 'owned' ? '✓ 已擁有' : st.k === 'ok' ? `<i class="is-full">${esc(price)}</i><i class="is-short">${esc(short)}</i>`
            : `<i class="is-full">${esc(st.text || price)}</i><i class="is-short">${esc(String(st.text || short).replace(/還差\s*/, '差').replace(/\s*點/, ''))}</i>`}</span></button>`;
      }).join('');
      posLabels();
    }
    const v3 = new THREE.Vector3();
    const v4 = new THREE.Vector3();
    function posLabels() {
      const f = free(), els = tagsEl.children;
      /* 名牌最寬只能到一格的寬度(畫面窄時兩個名牌才不會疊在一起) */
      let ppuNow = 0;
      if (picks[0]) {
        picks[0].g.getWorldPosition(v3); v4.copy(v3); v4.x += 1; v3.project(cam); v4.project(cam);
        const ppu = Math.abs(v4.x - v3.x) / 2 * f.W; ppuNow = ppu; const cw = Math.min(...picks.map(p => CELL[(p.secLayout || kind)][0]));
        const tw = Math.max(28, Math.min(132, Math.floor(ppu * cw - 8))), rowPx = ppu * Math.min(...picks.map(p => CELL[(p.secLayout || kind)][1]));
        tagsEl.style.setProperty('--tag-w', tw + 'px');
        /* 很小的畫面(手機):名牌只留名字,價錢、還差多少點開卡片看 */
        tagsEl.classList.toggle('is-tight', tw < 84 || rowPx < 70);
        tagsEl.classList.toggle('is-tiny', tw < 66);   // 3.61.1 名牌很窄:字小一點、邊距收窄,四個字的名字放得下
        tagsEl.classList.toggle('is-low', narrow === 'short' && rowPx >= 64 && (f.H >= 380 || units.filter(u => !u.empty).length < 2));   // 手機橫拿、下面還有空間:名字可以排兩行(更矮的畫面照舊一行,才不會壓到下面的分類鈕)
      }
      picks.forEach((p, i) => {
        const el = els[i]; if (!el) return;
        p.g.getWorldPosition(v3); v3.y -= 0.06; v3.project(cam);
        const x = (v3.x + 1) / 2 * f.W, y = (1 - v3.y) / 2 * f.H;
        /* 名牌只要有一點會被切到、或碰到左右箭頭,就先收起來(滑過去就出現) */
        const half = (parseFloat(tagsEl.style.getPropertyValue('--tag-w')) || 132) / 2, side = units.filter(u => !u.empty).length > view.n ? (f.W - f.left < 460 ? 40 : 64) : 6;
        const off = x - half < f.left + side || x + half > f.W - side || y < f.top || y > f.H - f.bottom + 30 || v3.z > 1;
        el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px) translate(-50%, 0)`;
        /* 3.61.1 每個名牌照自己那一格的寬度(房間風格的格子比家具寬,原本一律用最窄的那種) */
        if (ppuNow) el.style.maxWidth = Math.max(28, Math.min(132, Math.floor(ppuNow * CELL[(p.secLayout || kind)][0] - 8))) + 'px';
        el.classList.toggle('is-off', off);
        el.tabIndex = off ? -1 : 0;
      });
    }
    function hud() {
      const b = ad.balance(), secs = units.filter(u => !u.empty);
      hudEl.innerHTML = `<div class="shp-top">${opt.onBack ? `<button type="button" class="scn-back" data-back>
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>回到島上</button>` : ''}
          <span class="scn-ribbon">${esc(opt.title || '')}</span></div>
        <div class="shp-money" aria-label="我的可用積分${b.showStars ? '與星星' : ''}">
          <span class="shp-coin"><i>分</i><b>${b.points}</b><small>可用積分</small></span>
          ${b.showStars ? `<span class="shp-coin is-star"><i>★</i><b>${b.stars}</b><small>星星</small></span>` : ''}</div>
        ${opt.records && opt.records() ? `<button type="button" class="shp-rec" data-rec>📜 我的兌換紀錄</button>` : ''}
        ${!picks.length && ad.empty ? `<div class="shp-empty" role="status"><b>${esc(ad.empty.title)}</b><span>${esc(ad.empty.text)}</span></div>` : ''}
        ${secs.length > view.n ? `<button type="button" class="shp-arrow is-l" aria-label="往左看" data-pan="-1">‹</button><button type="button" class="shp-arrow is-r" aria-label="往右看" data-pan="1">›</button>` : ''}
        ${secs.length > 1 ? `<nav class="shp-cats" aria-label="分類">${secs.map((u, i) => `<button type="button" data-cat="${i}">${u.sec.icon ? `<span aria-hidden="true">${esc(u.sec.icon)}</span>` : ''}${esc(u.sec.title)}<small>${u.sec.items.length}</small></button>`).join('')}</nav>` : ''}`;
      markCat();
    }
    function markCat() {
      const cats = hudEl.querySelectorAll('[data-cat]'); if (!cats.length) return;
      const L = panBase() + pan - (view.n * step()) / 2, Rr = L + view.n * step();
      cats.forEach((c, i) => { const u = units[i]; c.classList.toggle('is-on', !!u && u.x > L + 0.1 && u.x < Rr - 0.1); });
    }
    function goCat(i) { const u = units[i]; if (!u) return; panTo = u.x - panBase(); clampPan(); kick(); }

    /* 彈出卡片:木框、羊皮紙。裡面的兌換按鈕就是原本那幾顆 */
    function open(id) {
      const d = ad.detail(id); if (!d) return;
      sel = id;
      popEl.innerHTML = `<div class="shp-scrim" data-x></div>
        <div class="shp-card" role="dialog" aria-modal="true" aria-label="${esc(d.name)}">
          <button type="button" class="shp-x" data-x aria-label="關閉">×</button>
          <div class="shp-head"><div class="shp-icon">${d.icon || ''}</div><div><h3>${esc(d.name)}</h3>${d.tag ? `<span class="shp-badge">${esc(d.tag)}</span>` : ''}</div></div>
          ${d.preview ? `<img class="shp-preview" src="${d.preview}" alt="${esc(d.name)} 的房間樣子">` : ''}
          ${d.desc ? `<p class="shp-desc">${esc(d.desc).replace(/\n/g, '<br>')}</p>` : ''}
          ${d.effects && d.effects.length ? `<table class="shp-fx"><caption>守護獸各階段的效果</caption><tbody>${d.effects.map(([a, b, now]) => `<tr class="${now ? 'is-now' : ''}"><th>${esc(a)}${now ? '<small>現在</small>' : ''}</th><td>${esc(b)}</td></tr>`).join('')}</tbody></table>` : ''}
          <div class="shp-buy">${d.buttons || ''}</div>
          ${d.note ? `<p class="shp-note">${esc(d.note)}</p>` : ''}
        </div>`;
      popEl.hidden = false;
      const first = popEl.querySelector('.shp-buy button:not([disabled])') || popEl.querySelector('.shp-x');
      if (first) first.focus({ preventScroll: true });
    }
    function openHtml(name, html) {
      sel = null;
      popEl.innerHTML = `<div class="shp-scrim" data-x></div><div class="shp-card" role="dialog" aria-modal="true" aria-label="${esc(name)}">
        <button type="button" class="shp-x" data-x aria-label="關閉">×</button><h3 class="shp-rec-h">${esc(name)}</h3><div class="shp-rec-body">${html}</div></div>`;
      popEl.hidden = false; popEl.querySelector('.shp-x').focus({ preventScroll: true });
    }
    function close() { sel = null; popEl.hidden = true; popEl.innerHTML = ''; }
    ui.addEventListener('click', e => {
      const tag = e.target.closest('.shp-tag'); if (tag) { open(tag.dataset.id); return; }
      if (e.target.closest('[data-x]')) { close(); return; }
      const pn = e.target.closest('[data-pan]'); if (pn) { const step = (units[0] ? units[0].w + 0.7 : 4) * view.n; panTo += +pn.dataset.pan * step; clampPan(); kick(); return; }
      const cat = e.target.closest('[data-cat]'); if (cat) { goCat(+cat.dataset.cat); return; }
      if (e.target.closest('[data-back]') && opt.onBack) { opt.onBack(); return; }
      if (e.target.closest('[data-rec]') && opt.records) { openHtml('我的兌換紀錄', opt.records()); return; }
    });
    const key = e => { if (e.key === 'Escape' && sel) close(); };
    addEventListener('keydown', key);

    /* 點 3D 物件也打開;拖曳左右看 */
    const ray = new THREE.Raycaster(), mv = new THREE.Vector2();
    const canvas = R.domElement;
    const down = e => { dragging = { x: e.clientX, p: panTo, moved: false }; };
    const move = e => {
      if (!dragging) return;
      const dx = e.clientX - dragging.x; if (Math.abs(dx) > 6) dragging.moved = true;
      if (dragging.moved) { const f = free(), wpp = (2 * view.dist * Math.tan(cam.fov * Math.PI / 360) * cam.aspect) / f.W; panTo = dragging.p - dx * wpp; clampPan(); kick(); }
    };
    const up = e => {
      const d = dragging; dragging = null; if (!d || d.moved || sel) return;
      const r = canvas.getBoundingClientRect(); mv.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(mv, cam);
      const hit = ray.intersectObjects(world.children, true).find(h => h.object.userData.pick);
      if (hit) open(hit.object.userData.pick);
    };
    host.style.pointerEvents = 'auto';
    canvas.addEventListener('pointerdown', down); addEventListener('pointermove', move); addEventListener('pointerup', up);

    /* ---------- 畫 ---------- */
    host.appendChild(canvas);
    function draw() { if (!alive) return; placeCam(); R.render(scene, cam); posLabels(); }
    const anim = !lowGfx() && !still();
    let kicking = 0;
    function kick() { kicking = 40; if (!raf) raf = requestAnimationFrame(loop); }
    function loop(now) {
      raf = 0; if (!alive) return;
      const moving = Math.abs(panTo - pan) > 0.002;
      if (moving) pan += (panTo - pan) * (still() ? 1 : 0.18); else pan = panTo;
      if (anim && now - last >= 33) {
        const dt = Math.min(0.1, (now - (last || now)) / 1000); last = now; t += dt;
        picks.forEach((p, i) => { const g = p.g.userData; if (g.bob) g.bob.position.y = (g.bobY || 0.6) + Math.sin(t * 1.6 + i) * 0.03; if (g.spin) g.spin.rotation.y = Math.sin(t * 0.5 + i) * 0.5; });
      }
      draw(); markCat();
      if (kicking > 0) kicking--;
      if (!document.hidden && (anim || moving || kicking > 0)) raf = requestAnimationFrame(loop);
    }
    const rs = () => { fitCam(); hud(); };
    addEventListener('resize', rs);
    build(); kick();
    /* 比的是「有哪些、價錢、狀態、餘額」;圖的網址不算(圖載不到換成 emoji 時網址會變,那不必重蓋整座貨架) */
    const signature = () => JSON.stringify([ad.sections().map(sc => [sc.id, sc.items.map(i => [i.id, i.name, i.price, i.star, i.state])]), ad.balance()]);
    let lastSig = signature();

    return {
      webgl: true,
      /* StudentApp 重畫了(買完、老師加分):商品狀態可能變了,重蓋貨架;卡片開著就換成新的內容 */
      refresh() {
        /* 名冊、老師加分一直在 render:東西和狀態沒變就不重蓋貨架(不然一節課下來會卡) */
        const sig = signature();
        if (sig === lastSig) { hud(); return; }
        lastSig = sig; const keep = sel; build(); if (keep) open(keep); kick();
      },
      open, close,
      info: () => ({ calls: R.info.render.calls, tris: R.info.render.triangles, items: picks.length, units: units.length, visibleUnits: view.n }),
      dispose() {
        alive = false; cancelAnimationFrame(raf);
        removeEventListener('resize', rs); removeEventListener('keydown', key);
        canvas.removeEventListener('pointerdown', down); removeEventListener('pointermove', move); removeEventListener('pointerup', up);
        cam.clearViewOffset();
        scene.traverse(o => { if (o.geometry) o.geometry.dispose(); });
        if (canvas.parentNode) canvas.remove();
        host.style.pointerEvents = ''; ui.innerHTML = '';
      }
    };
  }

  /* ============ 正式版的資料:全部從原本的兌換頁讀 ============ */
  function liveAdapter(A, kind) {
    const env = () => {
      const points = Math.max(0, (A.student ? A.student.currentPoints : 0) - A.pendingCost('point'));
      const stars = Math.max(0, A.myStars() - A.pendingCost('star'));
      return { points, stars, pending: A.pendingBuys().map(p => p.itemId) };
    };
    const items = () => (A.shopItems || []).filter(i => i.active && A.SHOP_KIND(i.id) === kind);
    /* 那張卡的狀態:直接讀 prizeCard 畫出來的那張(按鈕上寫什麼就是什麼) */
    const card = it => { const d = document.createElement('div'); d.innerHTML = A.prizeCard(it, env()); return d.firstElementChild; };
    const stateOf = it => {
      const c = card(it), btns = [...c.querySelectorAll('button')], dis = btns.find(b => b.disabled), short = btns.find(b => b.classList.contains('is-short'));
      if (dis) { const tx = dis.textContent.trim(); return { k: tx === '已擁有' ? 'owned' : tx === '維護中' ? 'maint' : tx === '已兌完' ? 'out' : 'wait', text: tx }; }
      /* 兩種幣只要有一種買得起就算買得起(另一顆「還差 N ★」照樣在卡片上) */
      if (btns.some(b => !b.disabled && !b.classList.contains('is-short'))) return { k: 'ok', text: '' };
      if (short) return { k: 'short', text: short.textContent.replace(/\s+/g, ' ').trim() };
      return { k: 'ok', text: '' };
    };
    const iconSrc = it => { const sk = SkillEngine.skillOfFruit(it.id); if (!sk) return ''; const h = skillIconHtml(sk, 80); const m = /src="([^"]+)"/.exec(h); return m ? m[1] : ''; };
    const conv = it => {
      const base = { id: it.id, name: (RoomShop.isStyle && RoomShop.isStyle(it.id) && PetRoom.styleById(it.roomStyle)) ? PetRoom.styleById(it.roomStyle).name : it.name,
        price: Number(it.price) || 0, star: Number(it.starPrice) || 0, state: stateOf(it) };
      if (kind === 'fruit') { const sk = SkillEngine.skillOfFruit(it.id); base.art = { type: 'fruit', img: iconSrc(it), emoji: sk && sk.icon }; }
      else if (kind === 'normal') base.art = { type: 'prize', emoji: it.icon || '🎁' };
      else if (RoomShop.isStyle(it.id)) base.art = { type: 'style', style: it.roomStyle || RoomShop.rawStyleId(it.id) };
      else base.art = { type: 'furniture', model: it.roomItem || RoomShop.rawId(it.id) };
      return base;
    };
    return {
      empty: kind === 'fruit' ? { title: '貨架還是空的', text: '老師上架技能果實之後就會擺在這裡' } : kind === 'normal' ? { title: '櫃台還是空的', text: '老師上架獎品之後就會擺在這裡' } : { title: '展示間還是空的', text: '老師上架家具之後就會擺在這裡' },
      sections() {
        const list = items();
        if (kind === 'fruit') {
          return groupByArea(list, it => { const sk = SkillEngine.skillOfFruit(it.id); return sk && sk.area; })
            .map(g => ({ id: g.area, title: g.info.name, icon: g.info.icon, items: g.items.map(conv) }));
        }
        if (kind === 'normal') {   // 獎品沒有分類:照兌換頁的順序,一座櫃子放 6 樣
          const out = [];
          for (let i = 0; i < list.length; i += 6) out.push({ id: 'p' + i, title: list.length > 6 ? `獎品 ${i / 6 + 1}` : '獎品', icon: '🎁', items: list.slice(i, i + 6).map(conv) });
          return out;
        }
        const styles = list.filter(i => RoomShop.isStyle(i.id)), furn = list.filter(i => RoomShop.isFurniture(i.id));
        return [styles.length ? { id: 'style', title: '房間風格', icon: '🏠', layout: 'style', items: styles.map(conv) } : null,
                furn.length ? { id: 'furn', title: '家具', icon: '🪑', items: furn.map(conv) } : null].filter(Boolean);
      },
      balance() { const e = env(); return { points: e.points, stars: e.stars, showStars: !!(A.student && A.student.starsEarned) }; },
      detail(id) {
        const it = items().find(x => x.id === id); if (!it) return null;
        const c = card(it);
        const desc = (it.description || '').split('【守護獸各階段的效果】');
        const stage = (typeof PetEngine !== 'undefined' && PetEngine.getStage && A.student) ? PetEngine.getStage(A.student.totalPoints) : -1;
        const effects = desc[1] ? desc[1].split('\n').map(l => l.trim()).filter(Boolean).map(l => { const m = /^(\S+)\s+(.+)$/.exec(l); return m ? [m[1], m[2], typeof STAGE_NAMES !== 'undefined' && STAGE_NAMES[stage] === m[1]] : [l, '', false]; }) : [];
        const st = stateOf(it);
        return {
          icon: c.querySelector('.prize-icon') ? c.querySelector('.prize-icon').innerHTML : '',
          name: c.querySelector('.prize-name') ? c.querySelector('.prize-name').textContent.trim() : it.name,
          desc: desc[0].trim(), effects,
          tag: st.k === 'owned' ? '已擁有' : st.k === 'maint' ? '維護中' : '',
          preview: RoomShop.isStyle(it.id) ? styleThumb(it.roomStyle || RoomShop.rawStyleId(it.id)) : '',
          buttons: [...c.querySelectorAll('.prize-meta, button')].map(x => x.outerHTML).join('')
        };
      }
    };
  }

  return { mount, liveAdapter, styleThumb, furniture };
})();
