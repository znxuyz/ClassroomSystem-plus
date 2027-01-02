/* ============================================
   地下城 · 房間的場景(3.21.0 場地外觀)
   ────────────────────────────────────────────
   只管「長什麼樣子」:地板、柱子、牆邊擺設、地區的氣氛(粒子、地霧)。
   碰撞、門、柱子擺在哪裡還是 03c-maze.js 決定;這裡一律用房間自己的種子,
   不碰 ArcGame.rand(那是出怪用的)。

   做法(為了平板不卡):
   · 地板是一張畫布:每進一間房重畫一次,把牆邊陰影、門口透光、裂縫、碎石、
     地區花紋、柱子腳下的影子全部「烘」進去 —— 這些全部不多花任何一次繪製。
   · 會發光的東西(岩漿縫、符文)另外畫在一張小的發光畫布,疊一層慢慢呼吸(中、高畫質)。
   · 柱子、擺設全部用 InstancedMesh,一種形狀一次畫完。
   · 不加真的燈(中途加燈整個場景要重編 shader),光暈都是烘在地板上或用光點貼圖。

   畫質三檔 ArcRoomDecor.tier(G):
     low  省電:地板畫布 1024、發光烘在地板、沒有擺設、沒有粒子、沒有地霧
     mid  平板預設:地板畫布 1536、發光烘在地板、擺設(影子烘在地上)、粒子 70 顆、
          解析度上限 1.25、影子貼圖 1024、牆和柱子不算即時影子(ArcGame.start、03c 的 noCast)
     high 電腦預設:地板畫布 2048、發光層 1024(會呼吸)、擺設多一點(有即時影子)、粒子 160 顆、地霧
   之後學生可以自己選(localStorage 'arc-gfx' = low / mid / high,沒設就照上面的預設)。
   三檔都有「主角身邊亮、遠處暗」,算在地板自己的 shader 裡(floorMat),不多畫一層。

   四個地區(每 10 層換一個,跟 ArcGame.BANDS 同一個順序):
     霧之迴廊(1~10)、霜之地窖(11~20)、熔火深層(21~30)、血影深淵(31~40),之後循環。
============================================ */
const ArcRoomDecor = {
  THEMES: [
    { id: 'mist', name: '霧之迴廊',
      bg: 0x0d0b16, fog: 0x15112a, tint: 'rgba(14,10,30,0.46)', light: '200,180,255', dark: '6,4,14',
      patch: '120,96,190', patchA: 0.10, crack: 'rgba(8,6,18,0.75)', glow: '170,140,255',
      shaft: 0x4a4466, cap: 0x6c6490, mote: 0xb8a8ff, moteMode: 'drift', fogCol: 0x6a5aa8,
      props: ['crystal', 'stump', 'urn', 'candles', 'rubble'], crystal: 0x9b7cff,
      wall: 0x4e486a, wallDark: 0x26222f, wallCap: 0x655f84,
      sky: 0xbfc8ff, ground: 0x2a1f30, sun: 0xfff0dd, torch: 0xffb070, rug: ['58,30,92', '200,160,80'] },
    { id: 'frost', name: '霜之地窖',
      bg: 0x0a1218, fog: 0x0f1d26, tint: 'rgba(6,18,28,0.40)', light: '210,240,255', dark: '2,8,14',
      patch: '220,240,255', patchA: 0.16, crack: 'rgba(4,14,24,0.7)', glow: '140,220,255',
      shaft: 0x3e5866, cap: 0x8fb4c4, mote: 0xe8f6ff, moteMode: 'snow', fogCol: 0x9fc8e0,
      props: ['ice', 'snow', 'ice', 'stump', 'rubble'], crystal: 0x9fe6ff,
      wall: 0x46606c, wallDark: 0x1e2c34, wallCap: 0xb4ccd6,
      sky: 0xcfe6ff, ground: 0x1c2a34, sun: 0xeaf4ff, torch: 0x9fdcff, rug: null },
    { id: 'lava', name: '熔火深層',
      bg: 0x120a08, fog: 0x1e100a, tint: 'rgba(24,10,4,0.46)', light: '255,190,140', dark: '10,4,2',
      patch: '20,10,6', patchA: 0.30, crack: 'rgba(10,4,2,0.8)', glow: '255,120,40',
      shaft: 0x4a3a34, cap: 0x6a5048, mote: 0xffa050, moteMode: 'ember', fogCol: 0x8a3a1a,
      props: ['brazier', 'obsidian', 'obsidian', 'stump', 'rubble'], crystal: 0xff7a30,
      wall: 0x4a3d36, wallDark: 0x1c1614, wallCap: 0x5c4b42,
      sky: 0xffd8c0, ground: 0x3a1a10, sun: 0xffe0c0, torch: 0xffa050, rug: null },
    { id: 'shadow', name: '血影深淵',
      bg: 0x110810, fog: 0x1c0c16, tint: 'rgba(24,6,14,0.48)', light: '255,170,200', dark: '8,2,6',
      patch: '30,6,16', patchA: 0.28, crack: 'rgba(14,2,8,0.8)', glow: '255,60,120',
      shaft: 0x46303c, cap: 0x6a4456, mote: 0xff7aa8, moteMode: 'ash', fogCol: 0x5a1a34,
      props: ['shard', 'obelisk', 'shard', 'urn', 'rubble'], crystal: 0xff4a8a,
      wall: 0x4c3442, wallDark: 0x20121a, wallCap: 0x5e4254,
      sky: 0xf0c8e0, ground: 0x30121e, sun: 0xffe4ee, torch: 0xff5a88, rug: ['96,16,36', '30,10,16'] },
    /* 41 層以後(3.28.0,規劃文件第 1 節) */
    { id: 'tide', name: '沉沒水殿',
      bg: 0x081418, fog: 0x0c2026, tint: 'rgba(4,20,26,0.40)', light: '190,245,250', dark: '2,10,14',
      patch: '120,220,230', patchA: 0.12, crack: 'rgba(2,14,18,0.7)', glow: '110,230,225',
      shaft: 0x3c5a62, cap: 0x7aa8b0, mote: 0xc8f8ff, moteMode: 'ember', fogCol: 0x3a8a96,
      props: ['crystal', 'shell', 'stump', 'urn', 'rubble'], crystal: 0xff8aa8,
      wall: 0x3e5a62, wallDark: 0x1a2a30, wallCap: 0x6a9098,
      sky: 0xc8f0ff, ground: 0x14282e, sun: 0xe8fbff, torch: 0x8ff0f0, rug: null },
    { id: 'clock', name: '齒輪鐘樓',
      bg: 0x120e08, fog: 0x1e160c, tint: 'rgba(24,16,6,0.42)', light: '255,225,170', dark: '10,6,2',
      patch: '40,28,14', patchA: 0.22, crack: 'rgba(12,8,2,0.75)', glow: '255,200,110',
      shaft: 0x5a4a36, cap: 0x8a7048, mote: 0xffd080, moteMode: 'drift', fogCol: 0x7a5a2a,
      props: ['gear', 'pipe', 'gear', 'urn', 'rubble'], crystal: 0xffc860,
      wall: 0x54452f, wallDark: 0x231c12, wallCap: 0x7a6440,
      sky: 0xffe8c0, ground: 0x2e2214, sun: 0xfff0d8, torch: 0xffc060, rug: ['90,30,24', '200,160,80'] },
    /* 61 層以後(3.29.0) */
    { id: 'marsh', name: '菇菇毒沼',
      bg: 0x0e0a12, fog: 0x18101e, tint: 'rgba(18,8,26,0.44)', light: '220,200,255', dark: '6,2,10',
      patch: '120,70,160', patchA: 0.22, crack: 'rgba(10,4,14,0.75)', glow: '184,255,106',
      shaft: 0x4a3c56, cap: 0x6a5880, mote: 0xb8ff6a, moteMode: 'drift', fogCol: 0x5a3a7a,
      props: ['mushroom', 'stump', 'mushroom', 'urn', 'rubble'], crystal: 0xb8ff6a,
      wall: 0x463a52, wallDark: 0x1e1626, wallCap: 0x5e4e70,
      sky: 0xe0d0ff, ground: 0x24162c, sun: 0xf0e8ff, torch: 0xb8ff6a, rug: null },
    { id: 'storm', name: '雷霆天階',
      bg: 0x0c0e12, fog: 0x161a22, tint: 'rgba(10,14,22,0.40)', light: '230,236,255', dark: '4,6,10',
      patch: '200,210,230', patchA: 0.12, crack: 'rgba(6,8,14,0.75)', glow: '255,225,74',
      shaft: 0x5a5e68, cap: 0x9aa0ac, mote: 0xe8ecff, moteMode: 'snow', fogCol: 0x6a7488,
      props: ['rod', 'obelisk', 'rod', 'urn', 'rubble'], crystal: 0xffe14a,
      wall: 0x50545e, wallDark: 0x20232a, wallCap: 0x8a909c,
      sky: 0xdce4ff, ground: 0x22262e, sun: 0xf4f6ff, torch: 0xffe14a, rug: ['40,46,70', '220,190,90'] },
    /* 81 層以後(3.30.0) */
    { id: 'archive', name: '星界書庫',
      bg: 0x080c18, fog: 0x0e1426, tint: 'rgba(6,10,26,0.44)', light: '255,236,190', dark: '2,4,12',
      patch: '255,210,122', patchA: 0.06, crack: 'rgba(4,6,16,0.7)', glow: '255,210,122',
      shaft: 0x3a3048, cap: 0x5a4a6a, mote: 0xffd27a, moteMode: 'drift', fogCol: 0x3a3a7a,
      props: ['shelf', 'globe', 'candles', 'shelf', 'urn'], crystal: 0xffd27a,
      wall: 0x2a2a44, wallDark: 0x12121e, wallCap: 0x4a3a5a,
      sky: 0xd8d0ff, ground: 0x141a2e, sun: 0xfff0d8, torch: 0xffd27a, rug: ['30,40,90', '220,180,90'] },
    { id: 'origin', name: '起源聖殿',
      bg: 0x14141c, fog: 0x1e1e28, tint: 'rgba(30,28,40,0.30)', light: '255,250,235', dark: '10,10,16',
      patch: '255,244,208', patchA: 0.08, crack: 'rgba(20,18,30,0.55)', glow: '255,244,208',
      shaft: 0xb8b4c4, cap: 0xe8e4f0, mote: 0xfff4d0, moteMode: 'drift', fogCol: 0xa8a4c8,
      props: ['crystal', 'obelisk', 'crystal', 'urn', 'rubble'], crystal: 0xd8c8ff,
      wall: 0x9894a8, wallDark: 0x4a4858, wallCap: 0xe0dce8,
      sky: 0xffffff, ground: 0x5a5868, sun: 0xffffff, torch: 0xfff4d0, rug: ['240,236,250', '200,170,240'] }
  ],

  tier(G) {
    let o = null;
    try { o = localStorage.getItem('arc-gfx'); } catch (e) { /* 無痕模式 */ }
    if (o === 'low' || o === 'mid' || o === 'high') return o;
    if (G && G.low) return 'low';
    const touch = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
    return touch ? 'mid' : 'high';
  },

  /* 這一層的地區。同一個地區的十層也不完全一樣:擺設的比例、地板的深淺每層換一點 */
  theme(G) {
    const f = G.floor || 1, base = this.THEMES[Math.min(this.THEMES.length - 1, G.region ? G.region(f) : Math.floor((f - 1) / 10) % this.THEMES.length)];
    const R = this.rng(f * 7349 + 11);
    const props = base.props.slice();
    for (let j = props.length - 1; j > 0; j--) { const k = Math.floor(R() * (j + 1)); [props[j], props[k]] = [props[k], props[j]]; }
    props.push(props[0]);   // 這一層最常見的那一種多一份
    const m = base.tint.match(/rgba\((\d+),(\d+),(\d+),([\d.]+)\)/);
    const a = m ? Math.max(0.3, Math.min(0.6, +m[4] + (R() - 0.5) * 0.12)) : 0.45;
    const tint = m ? `rgba(${m[1]},${m[2]},${m[3]},${a.toFixed(2)})` : base.tint;
    return Object.assign({}, base, { props, tint, floorNo: f });
  },

  rng(seed) { return ArcMaze.rng(seed | 0); },

  /* 石頭紋理(灰階,乘在牆、柱子的顏色上):256×256 畫一次,整局共用。省電畫質不用 */
  grit(G) {
    if ((G.gfx || this.tier(G)) === 'low' || typeof document === 'undefined') return null;
    if (this._grit) return this._grit;
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d');
    if (!g) return null;
    const R = this.rng(4242);
    g.fillStyle = '#e8e8e8'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1400; i++) {
      const v = Math.floor(150 + R() * 105), r = 1 + R() * 6;
      g.fillStyle = `rgba(${v},${v},${v},${0.18 + R() * 0.25})`;
      g.beginPath(); g.arc(R() * 256, R() * 256, r, 0, 6.3); g.fill();
    }
    g.strokeStyle = 'rgba(70,70,70,0.35)'; g.lineWidth = 1;
    for (let i = 0; i < 18; i++) {   // 細裂紋
      let x = R() * 256, y = R() * 256, a = R() * 6.3;
      g.beginPath(); g.moveTo(x, y);
      for (let j = 0; j < 6; j++) { a += (R() - 0.5) * 1.2; x += Math.cos(a) * 9; y += Math.sin(a) * 9; g.lineTo(x, y); }
      g.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.encoding = THREE.sRGBEncoding;
    t.userData.shared = true;
    this._grit = t;
    return t;
  },

  /* ---------- 地板的凹凸:從畫好的地面算出亮面暗面,直接烘進地板(中、高畫質) ----------
     亮的地方當高、暗的磚縫當低,算斜率,再照太陽的方向算每一點多亮或多暗,疊回地板畫布。
     太陽方向固定(跟著主角平移、不轉),所以烘起來跟即時算一樣,但畫面每格不多算任何東西
     (試過用法線貼圖即時算,平板多 4~5%)。高畫質 1024 寬、中畫質 768 寬,換房間時算一次(在換房的淡出裡) */
  bakeNormal(G) {
    const nc = G._normC, src = G._floorC;
    if (!nc || !src) return;
    const w = nc.width, h = nc.height, g = nc.getContext('2d', { willReadFrequently: true });
    if (!g) return;
    g.drawImage(src, 0, 0, w, h);
    let id;
    try { id = g.getImageData(0, 0, w, h); } catch (e) { return; }
    const d = id.data, L = new Float32Array(w * h);
    /* 高度用三色裡最暗的那一色:石頭是灰的(差不多就是亮度),岩漿縫、紅光這種很鮮豔的顏色會變低、
       當成凹下去的縫,不會被當成凸起來、一邊壓黑。太亮的也截掉 */
    const S = new Float32Array(w * h);   // 鮮豔程度:岩漿縫、紅光、地毯這種鮮豔的地方不壓亮暗,原本的顏色留著
    for (let i = 0, j = 0; i < L.length; i++, j += 4) {
      const r = d[j], gg = d[j + 1], b = d[j + 2], mn = Math.min(r, gg, b), mx = Math.max(r, gg, b);
      L[i] = Math.min(105, mn);
      S[i] = mx > 0 ? Math.max(0, Math.min(1, ((mx - mn) / mx - 0.5) / 0.3)) * Math.min(1, mx / 90) : 0;   // 冰原的藍(不太鮮豔)照樣有凹凸
    }
    /* 先橫豎各糊一格,去掉材質圖的細雜點(不然整片看起來像砂紙) */
    const B = new Float32Array(w * h);
    for (let y = 0; y < h; y++) { const r = y * w; for (let x = 0; x < w; x++) B[r + x] = (L[r + (x ? x - 1 : x)] + 2 * L[r + x] + L[r + (x < w - 1 ? x + 1 : x)]) * 0.25; }
    for (let y = 0; y < h; y++) { const a = (y ? y - 1 : y) * w, r = y * w, b = (y < h - 1 ? y + 1 : y) * w; for (let x = 0; x < w; x++) L[r + x] = (B[a + x] + 2 * B[r + x] + B[b + x]) * 0.25; }
    const str = (G.gfx === 'high' ? 0.045 : 0.04) * (w / 1024) * (G.theme && G.theme.id === 'frost' ? 0.5 : 1);   // 冰原的底圖紋路很細,太強會像皺掉的錫箔
    /* 太陽的方向(跟 ArcGame 的 sun 一樣從 (-6, 18, 8) 照下來);畫布 x = 世界 x、畫布往下 = 世界 +z */
    const Ln = Math.hypot(6, 18, 8), Lx = -6 / Ln, Ly = 18 / Ln, Lz = 8 / Ln;
    let sum = 0;
    for (let y = 0; y < h; y++) {
      const y0 = (y ? y - 1 : y) * w, y1 = y * w, y2 = (y < h - 1 ? y + 1 : y) * w;
      for (let x = 0; x < w; x++) {
        const x0 = x ? x - 1 : x, x2 = x < w - 1 ? x + 1 : x;
        /* Sobel:比左右、上下差多少 → 這一點的斜面朝哪裡 */
        const dx = (L[y0 + x2] + 2 * L[y1 + x2] + L[y2 + x2]) - (L[y0 + x0] + 2 * L[y1 + x0] + L[y2 + x0]);
        const dz = (L[y2 + x0] + 2 * L[y2 + x] + L[y2 + x2]) - (L[y0 + x0] + 2 * L[y0 + x] + L[y0 + x2]);
        const nx = -dx * str, nz = -dz * str;
        /* 斜面受光 ÷ 平面受光:大於 1 是朝太陽的亮面、小於 1 是背光面 */
        const sh = (nx * Lx + Ly + nz * Lz) / (Math.sqrt(nx * nx + 1 + nz * nz) * Ly);
        B[y1 + x] = sh; sum += sh;
      }
    }
    /* 整片平均不變(只多出亮面暗面,不會整間變暗);太陽只是光的一部分(還有天光),所以只用六成 */
    const mean = sum / (w * h) || 1;
    for (let i = 0, j = 0; i < B.length; i++, j += 4) {
      const v = Math.max(72, Math.min(205, 128 + 128 * (B[i] / mean - 1) * 0.6 * (1 - S[i])));
      d[j] = d[j + 1] = d[j + 2] = v; d[j + 3] = 255;
    }
    g.putImageData(id, 0, 0);
    /* 疊回地板:overlay 的 128 = 不變,暗的地板等於乘上 2 × 灰階 */
    const fg = src.getContext('2d');
    fg.save();
    fg.globalCompositeOperation = 'overlay';
    fg.drawImage(nc, 0, 0, src.width, src.height);
    fg.restore();
  },

  /* ---------- Blender 做的模型套件(柱子、斷柱、牆段) ----------
     assets/arcade3d/dungeon-kit.js(tools/blender/dungeon-kit.py 產生)。只有高畫質用;
     載好之前、載不到都用程式畫的(柱子、牆照舊),不會開天窗。 */
  kit(G) {
    /* 只有高畫質:中畫質換柱子量起來平板多約 5%,先不用 */
    if ((G.gfx || this.tier(G)) !== 'high') return null;
    return this._kit || null;
  },
  /* 模型用的石紋:同一張 grit,UV 是 Blender 自動展開的(一個模型擠在 0~1),所以重複 3 次 */
  kitGrit(G) {
    const g = this.grit(G);
    if (!g) return null;
    if (!this._kitGrit || this._kitGrit.image !== g.image) {
      const t = this._kitGrit = g.clone();
      t.repeat.set(3, 3); t.needsUpdate = true; t.userData.shared = true;
    }
    return this._kitGrit;
  },
  loadKit() {
    if (this._kitP) return this._kitP;
    const T = THREE;
    this._kitP = Promise.all([PetRoom.loadJs(PetRoom.GLTF_SRC), PetRoom.loadJs(ART_BASE + 'arcade3d/dungeon-kit.js')]).then(ok => new Promise(res => {
      const b64 = window.ARC_MODEL_DATA && window.ARC_MODEL_DATA['dungeon-kit'];
      if (!ok[0] || !T.GLTFLoader || !b64) { res(null); return; }
      const bin = atob(b64), buf = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
      new T.GLTFLoader().parse(buf.buffer, '', g => {
        const kit = {};
        g.scene.updateMatrixWorld(true);
        g.scene.traverse(o => {
          if (!o.isMesh) return;
          const geo = o.geometry.clone();
          geo.applyMatrix4(o.matrixWorld);
          geo.userData.shared = true;
          kit[o.name] = geo;
        });
        this._kit = kit.pillar && kit.wall ? kit : null;
        res(this._kit);
      }, e => { console.warn('場地模型載入失敗,用程式畫的', e); res(null); });
    })).catch(() => null);
    return this._kitP;
  },

  /* ---------- 一層開始:地板畫布、發光層、氣氛 ---------- */
  floor(G, band) {
    const T = THREE;
    const tier = G.gfx = this.tier(G);
    const th = G.theme = this.theme(G);
    const s = G.scene;
    if (tier === 'high') this.loadKit();
    if (typeof ArcRegion !== 'undefined') ArcRegion.prepare(G);   // 這一區自己的模型
    /* 上一層的畫布貼圖要放掉(材質 dispose 不會放貼圖) */
    if (G._floorTex) G._floorTex.dispose();
    if (G._glowTex) G._glowTex.dispose();
    G.pillars = []; G._doorGlow = []; G._decorLights = []; G._decorShadows = [];
    if (s) {
      s.background = new T.Color(th.bg);
      if (s.fog) s.fog.color = new T.Color(th.bg);
      /* 光的顏色跟著地區(只改顏色,不加減燈,所以不會重編 shader) */
      s.children.forEach(o => { if (o.isHemisphereLight) { o.color.setHex(th.sky); o.groundColor.setHex(th.ground); } });
      if (G.sun) G.sun.color.setHex(th.sun);
    }
    /* 地板畫布 */
    const c = document.createElement('canvas');
    const PX = { low: 1024, mid: 1536, high: 2048 }[tier];
    c.width = PX; c.height = Math.round(PX * G.H / G.W);
    const tex = new T.CanvasTexture(c);
    tex.encoding = T.sRGBEncoding;
    tex.anisotropy = tier === 'low' ? 1 : 4;
    G._floorC = c; G._floorTex = tex;
    /* 凹凸(法線)畫布:中、高畫質 */
    G._normC = null;
    if (tier !== 'low' && (typeof ArcRegion === 'undefined' || ArcRegion.off)) {
      const nc = document.createElement('canvas');
      nc.width = tier === 'high' ? 1024 : 768; nc.height = Math.round(nc.width * G.H / G.W);
      G._normC = nc;
    }
    /* 發光層:只有會亮的東西,在地板 shader 裡加上去、會呼吸(只有高畫質;低、中直接烘在地板) */
    G._glowC = null; G._glowTex = null;
    G._floorAnim = [];
    if (tier === 'high') {
      const gc = document.createElement('canvas');
      gc.width = 1024; gc.height = Math.round(gc.width * G.H / G.W);
      const gt = new T.CanvasTexture(gc);
      G._glowC = gc; G._glowTex = gt;
    }
    return { canvas: c, tex };
  },

  /* 地板的材質:在地板自己的 shader 裡多做兩件事,不多畫一層(平板最怕整個畫面多疊一層):
     · 發光層(中、高畫質):岩漿縫、符文陣、水晶與火盆的光,當自發光加上去,會慢慢呼吸
     · 火光的範圍(三檔都有):主角身邊亮、遠一點的地板暗下去。只暗地板,怪物、子彈、牆不受影響,反而更顯眼 */
  floorMat(G, tex) {
    const T = THREE, tier = G.gfx || this.tier(G);
    const th = G.theme || this.theme(G);
    /* 冰原的地板比較亮滑(有一點反光),其他地區是粗石 */
    const m = new T.MeshStandardMaterial({ map: tex, roughness: th.id === 'frost' && tier !== 'low' ? 0.7 : 0.95 });
    const u = G._floorU = { uP: { value: new T.Vector2(0, 0) }, uA: { value: tier === 'high' ? 0.5 : tier === 'mid' ? 0.45 : 0.38 },
      uGlow: { value: G._glowTex }, uG: { value: 1 } };
    const glow = !!G._glowTex;
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, u);
      sh.vertexShader = 'varying vec2 vArcW;\n' + sh.vertexShader.replace('#include <worldpos_vertex>',
        '#include <worldpos_vertex>\nvArcW = (modelMatrix * vec4(transformed, 1.0)).xz;');
      sh.fragmentShader = 'varying vec2 vArcW; uniform vec2 uP; uniform float uA;' + (glow ? ' uniform sampler2D uGlow; uniform float uG;' : '') + '\n' + sh.fragmentShader
        .replace('vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;',
          'float arcD = length((vArcW - uP) * vec2(1.0, 1.25));\n' +
          'vec3 outgoingLight = (totalDiffuse + totalSpecular) * (1.0 - uA * smoothstep(7.0, 17.0, arcD)) + totalEmissiveRadiance;' +
          (glow ? '\nvec4 arcG = texture2D(uGlow, vUv); outgoingLight += arcG.rgb * arcG.a * uG;' : ''));
    };
    m.customProgramCacheKey = () => 'arcFloor' + (glow ? 'G' : '');
    G._floorAnim.push(t => {
      const p = G.p;
      if (p) u.uP.value.set(p.x, p.z);
      u.uG.value = 0.75 + Math.sin(t * 1.6) * 0.12 + Math.sin(t * 4.3) * 0.04;
    });
    return m;
  },

  /* 一層的氣氛:粒子、地霧(加在 G.world 裡,換層會清掉) */
  atmos(G) {
    const T = THREE, th = G.theme, tier = G.gfx, W = G.W, H = G.H;
    if (tier === 'low') return;
    /* 粒子:位置全部在 GPU 算(每格畫面不用改任何資料) */
    const n = tier === 'high' ? 160 : 70;
    const seed = new Float32Array(n * 4);
    const R = this.rng((G.floor || 1) * 7919 + 13);
    for (let i = 0; i < n; i++) { seed[i * 4] = R(); seed[i * 4 + 1] = R(); seed[i * 4 + 2] = R(); seed[i * 4 + 3] = R(); }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3));
    geo.setAttribute('aSeed', new T.BufferAttribute(seed, 4));
    const mode = { drift: 0, snow: 1, ember: 2, ash: 3 }[th.moteMode] || 0;
    const mat = new T.ShaderMaterial({
      uniforms: { uT: { value: 0 }, uC: { value: new T.Color(th.mote) }, uMap: { value: G.shared().glowTex },
        uSize: { value: (mode === 1 ? 26 : mode === 2 ? 20 : 16) * (Math.min(1.5, window.devicePixelRatio || 1)) },
        uBox: { value: new T.Vector2(W, H) }, uMode: { value: mode } },
      vertexShader: [
        'attribute vec4 aSeed; uniform float uT; uniform float uSize; uniform vec2 uBox; uniform float uMode; varying float vA;',
        'void main(){',
        '  float sp = 0.25 + aSeed.w * 0.5; float ph = aSeed.z * 6.2831;',
        '  vec3 p = vec3((aSeed.x * 2.0 - 1.0) * uBox.x, 0.0, (aSeed.y * 2.0 - 1.0) * uBox.y);',
        '  float h = 5.0; float y;',
        '  if (uMode < 0.5) { y = 0.4 + mod(aSeed.z * 4.0 + uT * 0.12 * sp, 1.0) * 3.5; p.x += sin(uT * 0.3 * sp + ph) * 1.2; p.z += cos(uT * 0.25 + ph) * 0.8; }',
        '  else if (uMode < 1.5) { y = h - mod(aSeed.z * h + uT * 0.7 * sp, h); p.x += sin(uT * 0.8 + ph) * 0.6 + uT * 0.15; p.z += uT * 0.05; }',
        '  else if (uMode < 2.5) { y = mod(aSeed.z * h + uT * 0.9 * sp, h); p.x += sin(uT * 1.7 * sp + ph) * 0.35; p.z += cos(uT * 1.3 + ph) * 0.25; }',
        '  else { y = h - mod(aSeed.z * h + uT * 0.35 * sp, h); p.x += sin(uT * 0.5 + ph) * 1.0; }',
        '  p.x = mod(p.x + uBox.x, uBox.x * 2.0) - uBox.x;',
        '  p.y = y;',
        '  float life = y / h; vA = uMode > 1.5 && uMode < 2.5 ? (1.0 - life) * (0.6 + 0.4 * sin(uT * 6.0 + ph)) : smoothstep(0.0, 0.15, life) * smoothstep(1.0, 0.7, life);',
        '  vec4 mv = modelViewMatrix * vec4(p, 1.0);',
        '  gl_PointSize = uSize * (0.5 + aSeed.w) * (10.0 / -mv.z);',
        '  gl_Position = projectionMatrix * mv;',
        '}'].join('\n'),
      fragmentShader: 'uniform sampler2D uMap; uniform vec3 uC; varying float vA; void main(){ vec4 t = texture2D(uMap, gl_PointCoord); gl_FragColor = vec4(uC, t.a * vA * 0.85); }',
      transparent: true, depthWrite: false, blending: T.AdditiveBlending
    });
    const pts = new T.Points(geo, mat);
    pts.frustumCulled = false;
    G.world.add(pts);
    G._floorAnim.push(t => { mat.uniforms.uT.value = t; });
    if (tier !== 'high') return;
    /* 地霧:靠牆濃、中間淡(打怪的地方看得清楚),慢慢流動 */
    /* 只畫靠牆 7 公尺那一圈(中間本來就幾乎透明,整面畫會多算一整個畫面) */
    const band = new T.Shape([new T.Vector2(-W, -H), new T.Vector2(W, -H), new T.Vector2(W, H), new T.Vector2(-W, H)]);
    band.holes.push(new T.Path([new T.Vector2(-W + 7, -H + 7), new T.Vector2(-W + 7, H - 7), new T.Vector2(W - 7, H - 7), new T.Vector2(W - 7, -H + 7)]));
    /* 雜訊先做成一張可以重複貼的小圖,shader 只查兩次圖(原本每點算 8 次 sin,平板高畫質地霧佔一成) */
    if (!this._fogTex) {
      const N = 128, C = 16, g = [], R = ArcMaze.rng(97);
      for (let i = 0; i < C * C; i++) g.push(R());
      const cv = document.createElement('canvas'); cv.width = cv.height = N;
      const cx = cv.getContext('2d'), im = cx.createImageData(N, N);
      const at = (x, y) => g[((y + C) % C) * C + (x + C) % C], sm = f => f * f * (3 - 2 * f);
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const fx = x / N * C, fy = y / N * C, ix = Math.floor(fx), iy = Math.floor(fy), u = sm(fx - ix), w = sm(fy - iy);
        const v = (at(ix, iy) * (1 - u) + at(ix + 1, iy) * u) * (1 - w) + (at(ix, iy + 1) * (1 - u) + at(ix + 1, iy + 1) * u) * w;
        const k = (y * N + x) * 4; im.data[k] = im.data[k + 1] = im.data[k + 2] = v * 255; im.data[k + 3] = 255;
      }
      cx.putImageData(im, 0, 0);
      const tx = this._fogTex = new T.CanvasTexture(cv);
      tx.wrapS = tx.wrapT = T.RepeatWrapping;
    }
    const fog = new T.Mesh(new T.ShapeGeometry(band), new T.ShaderMaterial({
      uniforms: { uT: { value: 0 }, uC: { value: new T.Color(th.fogCol) }, uBox: { value: new T.Vector2(W, H) }, uN: { value: this._fogTex } },
      vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: [
        'uniform float uT; uniform vec3 uC; uniform vec2 uBox; uniform sampler2D uN; varying vec2 vP;',
        'void main(){',
        '  vec2 q = vP * 0.01;',
        '  float v = texture2D(uN, q + vec2(uT * 0.003, uT * 0.0012)).r * 0.6 + texture2D(uN, q * 2.3 - vec2(uT * 0.0025, 0.0)).r * 0.4;',
        '  vec2 e = uBox - abs(vP); float edge = 1.0 - smoothstep(0.0, 7.0, min(e.x, e.y));',
        '  float a = edge * 0.32 * smoothstep(0.25, 0.85, v);',
        '  gl_FragColor = vec4(uC, a);',
        '}'].join('\n'),
      transparent: true, depthWrite: false
    }));
    fog.rotation.x = -Math.PI / 2; fog.position.y = 0.35; fog.renderOrder = 2;
    G.world.add(fog);
    G._floorAnim.push(t => { fog.material.uniforms.uT.value = t; });
  },

  /* ---------- 重畫地板(每間房) ---------- */
  paint(G, room, img) {
    const c = G._floorC;
    if (!c) return;
    const g = c.getContext('2d');
    if (!g) return;
    const th = G.theme, tier = G.gfx, W = G.W, H = G.H;
    const k = c.width / (W * 2);                       // 每公尺幾個像素
    const X = x => (x + W) * k, Z = z => (z + H) * k;
    const R = this.rng(room ? (G.maze.seed | 0) + room.id * 104729 + (room.seed | 0) + 17 : (G.floor || 1) * 31);
    const rr = (a, b) => a + R() * (b - a);
    g.save();
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    /* 1. 底:材質圖鋪滿再染地區的顏色;圖還沒好就畫程式石磚 */
    let pat = null;
    if (img && img.complete && img.naturalWidth && typeof DOMMatrix !== 'undefined') {
      const s = 340 * (c.width / 1024) * (13 / W) / img.naturalWidth;
      pat = g.createPattern(img, 'repeat');
      /* 每間房錯開一點,看起來不像同一張貼圖 */
      /* 每間房轉 0/90/180/270 度、再錯開一點,同一張貼圖看起來不像重複 */
      const rot = Math.floor(R() * 4) * Math.PI / 2, cs = Math.round(Math.cos(rot)) * s, sn = Math.round(Math.sin(rot)) * s;
      pat.setTransform(new DOMMatrix([cs, sn, -sn, cs, rr(0, 300) * k / 10, rr(0, 300) * k / 10]));
      g.fillStyle = pat;
      g.fillRect(0, 0, c.width, c.height);
    } else {
      const hex = n => '#' + n.toString(16).padStart(6, '0');
      g.fillStyle = hex(G.band.floor);
      g.fillRect(0, 0, c.width, c.height);
      const tile = Math.round(2.5 * k);
      for (let y = 0; y < c.height; y += tile) {
        for (let x = (y / tile) % 2 ? -tile / 2 : 0; x < c.width; x += tile) {
          g.fillStyle = `rgba(0,0,0,${0.05 + R() * 0.15})`;
          g.fillRect(x + 2, y + 2, tile - 4, tile - 4);
          g.strokeStyle = 'rgba(0,0,0,.35)';
          g.strokeRect(x + 1, y + 1, tile - 2, tile - 2);
        }
      }
    }
    g.fillStyle = th.tint;
    g.fillRect(0, 0, c.width, c.height);
    const blob = (x, z, r, col, a) => {
      const gr = g.createRadialGradient(X(x), Z(z), 0, X(x), Z(z), r * k);
      gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(1, `rgba(${col},0)`);
      g.fillStyle = gr; g.beginPath(); g.arc(X(x), Z(z), r * k, 0, Math.PI * 2); g.fill();
    };
    /* 2. 大塊深淺:打散重複的磚紋 */
    for (let i = 0; i < 16; i++) blob(rr(-W, W), rr(-H, H), rr(3, 9), i % 3 ? th.dark : th.light, i % 3 ? rr(0.18, 0.32) : rr(0.04, 0.08));
    /* 2b. 房間的格局:門口到中間的走道、中間一塊圓形廣場(每間房不一樣,看得出是設計過的房間) */
    const rf = typeof ArcRegion !== 'undefined' && !ArcRegion.off ? ArcRegion.FLOOR[th.id] : null;   // 這一區自己的地板圖案(03h)
    if (room && rf) {
      ArcRegion.floorArt(G, g, room, R, k, th);
      if (pat) { g.save(); g.globalCompositeOperation = 'soft-light'; g.globalAlpha = rf.sl || 0.5; g.fillStyle = pat; g.fillRect(0, 0, c.width, c.height); g.restore(); }   // 石磚的紋理透上來,圖案像刻在地上
    }
    else if (room) this.layout(G, g, room, R, rr, X, Z, k, th);
    if (room) this.furnish(G, g, room, R, rr, X, Z, k, th, rf);
    /* 3. 地區花紋 */
    this.patches(g, th, R, rr, X, Z, k, W, H, blob);
    /* 4. 裂縫 */
    const nCr = rf ? (rf.crack ? 5 : 0) : tier === 'low' ? 8 : 14;
    for (let i = 0; i < nCr; i++) this.crack(g, X(rr(-W + 2, W - 2)), Z(rr(-H + 2, H - 2)), rr(1.5, 4.5) * k, R, th.crack, k);
    /* 5. 碎石 */
    const nCh = rf && !rf.crack ? 0 : tier === 'low' ? 40 : 90;
    for (let i = 0; i < nCh; i++) {
      const near = R() < 0.6, x = near ? (R() < 0.5 ? -1 : 1) * rr(W - 3.5, W - 0.5) : rr(-W, W), z = near ? rr(-H, H) : rr(-H, H);
      const sx = R() < 0.5 ? x : rr(-W, W), sz = R() < 0.5 ? z : (R() < 0.5 ? -1 : 1) * rr(H - 3, H - 0.4);
      this.chip(g, X(sx), Z(sz), rr(0.08, 0.28) * k, R, th);
    }
    /* 5b. 舊的地板(沒有 03h 的圖案時):拿地面算凹凸烘進去。新的不用:材質圖本來的樣子比較清楚,換房間也快四倍 */
    if (!rf) this.bakeNormal(G);
    /* 6. 柱子與擺設腳下的影子 */
    (G.pillars || []).forEach(p => {
      if (p.prop) return;
      blob(p.x + 0.5, p.z - 0.6, p.r * 2.4, '0,0,0', 0.55);   // 往右上(太陽在左下方)
      blob(p.x, p.z, p.r * 1.5, '0,0,0', 0.45);
    });
    (G._decorShadows || []).forEach(p => blob(p.x + 0.2, p.z - 0.25, p.r, '0,0,0', p.a || 0.45));
    /* 7. 牆邊的石框與陰影(房間看起來有邊、有深度) */
    this.border(g, c, k, th, R);
    /* 8. 門口透出來的光(顏色 = 門通往哪裡;關著是紅的) */
    (G._doorGlow || []).forEach(d => {
      g.globalCompositeOperation = 'lighter';
      const x = X(d.x), z = Z(d.z), rad = 5.5 * k;
      const gr = g.createRadialGradient(x, z, 0, x, z, rad);
      gr.addColorStop(0, `rgba(${d.rgb},0.22)`); gr.addColorStop(0.5, `rgba(${d.rgb},0.08)`); gr.addColorStop(1, `rgba(${d.rgb},0)`);
      g.fillStyle = gr; g.beginPath(); g.arc(x, z, rad, 0, Math.PI * 2); g.fill();
      g.globalCompositeOperation = 'source-over';
    });
    /* 9. 擺設的光(火盆、水晶)烘在地上 */
    (G._decorLights || []).forEach(l => {
      g.globalCompositeOperation = 'lighter';
      blob(l.x, l.z, l.r, l.rgb, l.a);
      g.globalCompositeOperation = 'source-over';
    });
    /* 10. 房間中間:看房間種類 */
    this.center(G, g, c, k, th, room, R);
    g.restore();
    G._floorTex.needsUpdate = true;
    this.paintGlow(G, room);
  },

  layout(G, g, room, R, rr, X, Z, k, th) {
    const W = G.W, H = G.H, kind = room.kind;
    const R1 = kind === 'boss' ? 7.5 : kind === 'start' ? 4.6 : 5.4;
    const plaza = R1 + 1.4 + (kind === 'fight' ? rr(0, 1.5) : 0);
    const shape = kind === 'boss' ? 'oct' : kind === 'portal' ? 'circle' : R() < 0.35 ? 'square' : 'circle';
    /* 戰鬥房的格局(同一層十間房不要長一樣):廣場、十字大道、棋盤石、同心圈、廢墟 */
    const motif = kind !== 'fight' ? 'plaza' : ['plaza', 'plaza', 'cross', 'checker', 'rings', 'ruin'][Math.floor(R() * 6)];
    G._motif = motif;
    g.save();
    if (motif === 'checker') {
      /* 中間一大片棋盤:3 公尺一格,深淺交錯,外面一圈石框 */
      const cw = 3, nx = 8, nz = 5, x0 = -nx * cw / 2, z0 = -nz * cw / 2;
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
        g.fillStyle = (i + j) % 2 ? `rgba(${th.light},0.07)` : 'rgba(0,0,0,0.22)';
        g.fillRect(X(x0 + i * cw), Z(z0 + j * cw), cw * k, cw * k);
      }
      g.strokeStyle = 'rgba(0,0,0,0.55)'; g.lineWidth = 0.18 * k; g.strokeRect(X(x0), Z(z0), nx * cw * k, nz * cw * k);
      g.strokeStyle = `rgba(${th.light},0.12)`; g.lineWidth = 0.05 * k; g.strokeRect(X(x0 + 0.15), Z(z0 + 0.15), (nx * cw - 0.3) * k, (nz * cw - 0.3) * k);
    } else if (motif === 'rings') {
      /* 整間房一圈一圈刻線 + 放射線(像巨大的星盤) */
      g.lineWidth = 0.08 * k;
      for (let r = plaza + 2.5; r < 22; r += 2.6) {
        g.strokeStyle = 'rgba(0,0,0,0.5)'; g.beginPath(); g.arc(X(0), Z(0), r * k, 0, 6.3); g.stroke();
        g.strokeStyle = `rgba(${th.light},0.1)`; g.beginPath(); g.arc(X(0), Z(0), (r + 0.1) * k, 0, 6.3); g.stroke();
      }
      for (let i = 0; i < 12; i++) {
        const a = i / 12 * Math.PI * 2;
        g.strokeStyle = 'rgba(0,0,0,0.3)'; g.beginPath();
        g.moveTo(X(Math.cos(a) * plaza), Z(Math.sin(a) * plaza)); g.lineTo(X(Math.cos(a) * 30), Z(Math.sin(a) * 30)); g.stroke();
      }
    } else if (motif === 'cross') {
      /* 十字大道:兩條走道貫穿整間房(不管門在哪) */
      [[1, 0], [0, 1]].forEach(([dx, dz]) => {
        const rw = dx ? W * 2 : 4.4, rh = dz ? H * 2 : 4.4;
        g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillRect(X(-rw / 2), Z(-rh / 2), rw * k, rh * k);
        g.fillStyle = `rgba(${th.light},0.07)`; g.fillRect(X(-rw / 2), Z(-rh / 2), rw * k, rh * k);
        g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 0.12 * k;
        if (dx) { [-2.2, 2.2].forEach(z => { g.beginPath(); g.moveTo(0, Z(z)); g.lineTo(X(W), Z(z)); g.stroke(); }); }
        else { [-2.2, 2.2].forEach(x => { g.beginPath(); g.moveTo(X(x), 0); g.lineTo(X(x), Z(H)); g.stroke(); }); }
        g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = Math.max(1, 0.05 * k);
        for (let u = -(dx ? W : H); u < (dx ? W : H); u += 1.3) {
          g.beginPath();
          if (dx) { g.moveTo(X(u), Z(-2.2)); g.lineTo(X(u), Z(2.2)); } else { g.moveTo(X(-2.2), Z(u)); g.lineTo(X(2.2), Z(u)); }
          g.stroke();
        }
      });
    } else if (motif === 'ruin') {
      /* 廢墟:幾塊塌陷的地磚(淺淺的凹、邊上有亮緣)、大裂縫 */
      for (let i = 0; i < 7; i++) {
        const x = rr(-W + 4, W - 4), z = rr(-H + 3, H - 3);
        if (Math.hypot(x, z) < plaza + 1) continue;
        const n = 6 + Math.floor(R() * 3), r = rr(0.9, 1.8), pts = [];
        for (let j = 0; j < n; j++) { const a = j / n * 6.283 + R() * 0.4; pts.push([x + Math.cos(a) * r * rr(0.7, 1.2), z + Math.sin(a) * r * rr(0.6, 1)]); }
        g.beginPath(); pts.forEach(([a1, b1], j) => j ? g.lineTo(X(a1), Z(b1)) : g.moveTo(X(a1), Z(b1))); g.closePath();
        g.fillStyle = 'rgba(0,0,0,0.32)'; g.fill();
        g.save(); g.clip(); g.fillStyle = `rgba(${th.light},0.08)`; g.translate(0.12 * k, 0.15 * k);
        g.beginPath(); pts.forEach(([a1, b1], j) => j ? g.lineTo(X(a1), Z(b1)) : g.moveTo(X(a1), Z(b1))); g.closePath();
        g.lineWidth = 0.12 * k; g.strokeStyle = 'rgba(0,0,0,0.5)'; g.stroke(); g.restore();
        g.strokeStyle = `rgba(${th.light},0.14)`; g.lineWidth = 0.04 * k;
        g.beginPath(); pts.forEach(([a1, b1], j) => j ? g.lineTo(X(a1), Z(b1)) : g.moveTo(X(a1), Z(b1))); g.closePath(); g.stroke();
        for (let c = 0; c < 6; c++) this.chip(g, X(x + rr(-r, r)), Z(z + rr(-r, r)), rr(0.1, 0.25) * k, R, th);
      }
      for (let i = 0; i < 4; i++) this.crack(g, X(rr(-W + 3, W - 3)), Z(rr(-H + 3, H - 3)), rr(4, 8) * k, R, 'rgba(0,0,0,0.7)', k);
    }
    /* 走道:從每個門往中間,一條比較平整的石板路(兩邊一條深色邊線) */
    const half = 2.0;
    Object.keys(room.links).forEach(dir => {
      const [dx, dz] = ArcMaze.DIRS[dir];
      const x0 = dx * W, z0 = dz * H, x1 = dx * plaza * 0.8, z1 = dz * plaza * 0.8;
      const rx = Math.min(x0, x1) - (dx ? 0 : half), rz = Math.min(z0, z1) - (dz ? 0 : half);
      const rw = Math.abs(x1 - x0) + (dx ? 0 : half * 2), rh = Math.abs(z1 - z0) + (dz ? 0 : half * 2);
      /* 一塊一塊的大石板(兩排、錯縫),每塊深淺不同、上緣一點亮、下緣一點影 */
      const along = dx ? rw : rh, across = dx ? rh : rw;
      const slab = (u0, v0, lu, lv) => {
        const x = dx ? rx + u0 : rx + v0, z = dx ? rz + v0 : rz + u0, w = dx ? lu : lv, h = dx ? lv : lu;
        const gap = 0.07;
        g.fillStyle = 'rgba(0,0,0,0.30)'; g.fillRect(X(x), Z(z), w * k, h * k);
        g.fillStyle = `rgba(${th.light},${0.05 + R() * 0.06})`; g.fillRect(X(x + gap), Z(z + gap), (w - gap * 2) * k, (h - gap * 2) * k);
        g.fillStyle = `rgba(${th.light},0.06)`; g.fillRect(X(x + gap), Z(z + gap), (w - gap * 2) * k, 0.06 * k);
        g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(X(x + gap), Z(z + h - gap - 0.08), (w - gap * 2) * k, 0.08 * k);
      };
      for (let row = 0; row < 2; row++) {
        let u = row ? -0.6 : 0;
        while (u < along) {
          const L = Math.min(rr(1.0, 1.6), along - Math.max(0, u));
          slab(Math.max(0, u), row * across / 2, L - (u < 0 ? -u : 0), across / 2);
          u += L;
        }
      }
    });
    /* 廣場:一圈一圈的弧形石塊(圓形、八角或方形) */
    g.translate(X(0), Z(0));
    const path = r => {
      g.beginPath();
      if (shape === 'circle') g.arc(0, 0, r * k, 0, Math.PI * 2);
      else { const n = shape === 'oct' ? 8 : 4, off = shape === 'oct' ? Math.PI / 8 : Math.PI / 4;
        for (let i = 0; i <= n; i++) { const a = off + i / n * Math.PI * 2, rr2 = r / Math.cos(Math.PI / n) * k; i ? g.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2) : g.moveTo(Math.cos(a) * rr2, Math.sin(a) * rr2); } }
    };
    path(plaza); g.fillStyle = 'rgba(0,0,0,0.18)'; g.fill();
    path(plaza); g.fillStyle = `rgba(${th.light},0.045)`; g.fill();
    g.lineWidth = 0.16 * k; g.strokeStyle = 'rgba(0,0,0,0.55)'; path(plaza); g.stroke();
    g.lineWidth = 0.05 * k; g.strokeStyle = `rgba(${th.light},0.12)`; path(plaza - 0.12); g.stroke();
    /* 石塊的縫:同心圈 + 放射縫(每一圈錯開) */
    g.strokeStyle = 'rgba(0,0,0,0.32)'; g.lineWidth = Math.max(1, 0.045 * k);
    const rings = [];
    for (let r = 1.3; r < plaza - 0.4; r += 1.25) rings.push(r);
    rings.forEach((r, i) => {
      path(r); g.stroke();
      const r2 = rings[i + 1] || plaza, n = Math.max(6, Math.round(r * 2.6)), off = (i % 2) * Math.PI / n;
      for (let j = 0; j < n; j++) {
        const a = off + j / n * Math.PI * 2;
        g.beginPath(); g.moveTo(Math.cos(a) * r * k, Math.sin(a) * r * k); g.lineTo(Math.cos(a) * r2 * k, Math.sin(a) * r2 * k); g.stroke();
      }
    });
    /* 每塊深淺不一 */
    for (let i = 0; i < 40; i++) {
      const a = R() * 6.28, d = rr(1, plaza - 0.6);
      g.fillStyle = R() < 0.5 ? 'rgba(0,0,0,0.10)' : `rgba(${th.light},0.04)`;
      g.beginPath(); g.arc(Math.cos(a) * d * k, Math.sin(a) * d * k, rr(0.3, 0.7) * k, 0, Math.PI * 2); g.fill();
    }
    g.restore();
  },

  /* 地上的東西:地毯(霧之迴廊、血影深淵)、鐵格柵(底下透光,發光層另外畫) */
  furnish(G, g, room, R, rr, X, Z, k, th, rf) {
    const W = G.W, H = G.H, dirs = Object.keys(room.links);
    G._grates = [];
    /* 地毯:鋪在其中一條走道上,有花邊和流蘇 */
    if (!rf && th.rug && dirs.length && R() < 0.75) {
      const dir = dirs[Math.floor(R() * dirs.length)], [dx, dz] = ArcMaze.DIRS[dir];
      /* 從中央廣場的邊緣鋪到離牆 2 公尺(不蓋到中間的符文陣) */
      const kind = room.kind, R1 = kind === 'boss' ? 7.5 : kind === 'start' ? 4.6 : 5.4;
      const from = R1 + 2.2, to = (dx ? W : H) - 2.0, len = Math.max(3, to - from), wid = 2.6;
      const mid = (from + to) / 2;
      const x = dx ? dx * mid : 0, z = dx ? 0 : dz * mid;
      const w = dx ? len : wid, h = dx ? wid : len;
      const [main, trim] = th.rug;
      g.save();
      g.translate(X(x), Z(z));
      g.rotate((R() - 0.5) * 0.04);
      const rx = -w / 2 * k, rz = -h / 2 * k;
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(rx + 0.08 * k, rz + 0.1 * k, w * k, h * k);
      g.fillStyle = `rgba(${main},0.82)`; g.fillRect(rx, rz, w * k, h * k);
      g.strokeStyle = `rgba(${trim},0.75)`; g.lineWidth = 0.12 * k; g.strokeRect(rx + 0.25 * k, rz + 0.25 * k, (w - 0.5) * k, (h - 0.5) * k);
      g.lineWidth = 0.04 * k; g.strokeRect(rx + 0.45 * k, rz + 0.45 * k, (w - 0.9) * k, (h - 0.9) * k);
      /* 中間一排菱形花紋 */
      const L = Math.max(w, h), n = Math.floor(L / 1.6);
      g.fillStyle = `rgba(${trim},0.45)`;
      for (let i = 0; i < n; i++) {
        const u = -L / 2 + (i + 0.5) * (L / n), px = (dx ? u : 0) * k, pz = (dx ? 0 : u) * k, d = 0.32 * k;
        g.beginPath(); g.moveTo(px, pz - d); g.lineTo(px + d, pz); g.lineTo(px, pz + d); g.lineTo(px - d, pz); g.closePath(); g.fill();
      }
      /* 磨損與皺褶 */
      for (let i = 0; i < 10; i++) { g.fillStyle = `rgba(0,0,0,${rr(0.05, 0.15)})`; g.beginPath(); g.ellipse(rr(-w / 2, w / 2) * k, rr(-h / 2, h / 2) * k, rr(0.3, 0.9) * k, rr(0.1, 0.3) * k, R() * 3, 0, 6.3); g.fill(); }
      /* 兩端的流蘇 */
      g.strokeStyle = `rgba(${trim},0.6)`; g.lineWidth = Math.max(1, 0.03 * k);
      const ends = dx ? [[-w / 2, -1], [w / 2, 1]] : [[-h / 2, -1], [h / 2, 1]];
      ends.forEach(([e, sgn]) => { for (let v = -((dx ? h : w) / 2) + 0.1; v < (dx ? h : w) / 2; v += 0.12) {
        g.beginPath(); if (dx) { g.moveTo(e * k, v * k); g.lineTo((e + sgn * 0.22) * k, v * k); } else { g.moveTo(v * k, e * k); g.lineTo(v * k, (e + sgn * 0.22) * k); } g.stroke(); } });
      g.restore();
    }
    /* 鐵格柵:1~2 個,放在空地(避開中間廣場與走道),底下透出地區的光 */
    const n = rf && !rf.vent ? 0 : 1 + (R() < 0.5 ? 1 : 0);
    for (let i = 0, tries = 0; i < n && tries < 30; tries++) {
      const x = rr(-W + 5, W - 5), z = rr(-H + 4, H - 4);
      if (Math.hypot(x, z) < 10 || Math.abs(x) < 3 || Math.abs(z) < 3) continue;
      if ((G.pillars || []).some(p => Math.hypot(p.x - x, p.z - z) < p.r + 2)) continue;
      const w = 1.6, h = 1.6;
      g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(X(x - w / 2 - 0.12), Z(z - h / 2 - 0.12), (w + 0.24) * k, (h + 0.24) * k);
      g.fillStyle = `rgba(${th.dark},0.95)`; g.fillRect(X(x - w / 2), Z(z - h / 2), w * k, h * k);
      g.fillStyle = 'rgba(70,64,72,0.9)';
      for (let b = 0; b <= 6; b++) g.fillRect(X(x - w / 2 + b * (w / 6)) - 0.05 * k, Z(z - h / 2), 0.1 * k, h * k);
      g.fillRect(X(x - w / 2), Z(z - 0.05), w * k, 0.1 * k);
      g.strokeStyle = 'rgba(120,112,124,0.5)'; g.lineWidth = Math.max(1, 0.05 * k); g.strokeRect(X(x - w / 2), Z(z - h / 2), w * k, h * k);
      G._grates.push({ x, z, w, h });
      i++;
    }
  },

  /* 地區花紋:苔、霜、焦痕、黑泥 */
  patches(g, th, R, rr, X, Z, k, W, H, blob) {
    const id = th.id;
    if (id === 'mist') {
      for (let i = 0; i < 9; i++) {
        const x = rr(-W, W), z = rr(-H, H), r = rr(1.5, 4);
        blob(x, z, r, th.patch, th.patchA);
        for (let j = 0; j < 30; j++) { const a = R() * 6.28, d = R() * r; g.fillStyle = `rgba(${th.patch},${rr(0.08, 0.22)})`; g.fillRect(X(x + Math.cos(a) * d), Z(z + Math.sin(a) * d), 0.08 * k, 0.08 * k); }
      }
    } else if (id === 'frost') {
      for (let i = 0; i < 11; i++) {
        const x = rr(-W, W), z = rr(-H, H), r = rr(1.2, 3.5);
        blob(x, z, r, th.patch, th.patchA);
        g.strokeStyle = `rgba(${th.patch},0.22)`; g.lineWidth = 0.035 * k;
        for (let j = 0; j < 6; j++) {   // 冰花:放射的細線加分岔
          const a = R() * 6.28, L = r * rr(0.4, 0.9);
          g.beginPath(); g.moveTo(X(x), Z(z)); g.lineTo(X(x + Math.cos(a) * L), Z(z + Math.sin(a) * L)); g.stroke();
          const m = rr(0.4, 0.7) * L;
          [-0.6, 0.6].forEach(b => { g.beginPath(); g.moveTo(X(x + Math.cos(a) * m), Z(z + Math.sin(a) * m)); g.lineTo(X(x + Math.cos(a) * m + Math.cos(a + b) * L * 0.3), Z(z + Math.sin(a) * m + Math.sin(a + b) * L * 0.3)); g.stroke(); });
        }
      }
    } else if (id === 'tide') {
      /* 沉沒水殿:一灘一灘淺水,邊上一圈亮一點的水紋 */
      for (let i = 0; i < 10; i++) {
        const x = rr(-W, W), z = rr(-H, H), r = rr(1.2, 3.2);
        blob(x, z, r, th.patch, th.patchA);
        g.strokeStyle = `rgba(${th.patch},0.18)`; g.lineWidth = 0.04 * k;
        g.beginPath(); g.ellipse(X(x), Z(z), r * 0.8 * k, r * 0.55 * k, R() * 3, 0, Math.PI * 2); g.stroke();
      }
    } else if (id === 'clock') {
      /* 齒輪鐘樓:機油漬 + 一排排鉚釘 */
      for (let i = 0; i < 7; i++) blob(rr(-W, W), rr(-H, H), rr(1.2, 3), th.patch, th.patchA);
      for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(230,190,120,${rr(0.08, 0.18)})`; const x = rr(-W, W), z = rr(-H, H); for (let j = 0; j < 4; j++) g.fillRect(X(x + j * 0.5), Z(z), 0.07 * k, 0.07 * k); }
    } else if (id === 'marsh') {
      /* 菇菇毒沼:紫色泥灘 + 一圈圈小菇點 */
      for (let i = 0; i < 9; i++) {
        const x = rr(-W, W), z = rr(-H, H), r = rr(1.4, 3.6);
        blob(x, z, r, th.patch, th.patchA);
        for (let j = 0; j < 8; j++) { const a = j / 8 * 6.28, d = r * 0.85; g.fillStyle = `rgba(${th.glow},${rr(0.1, 0.25)})`; g.beginPath(); g.arc(X(x + Math.cos(a) * d), Z(z + Math.sin(a) * d), 0.06 * k, 0, 6.28); g.fill(); }
      }
    } else if (id === 'storm') {
      /* 雷霆天階:白石地 + 雷擊留下的焦黑放射紋 */
      for (let i = 0; i < 6; i++) blob(rr(-W, W), rr(-H, H), rr(1.5, 3.5), th.patch, th.patchA);
      g.lineCap = 'round';
      for (let i = 0; i < 5; i++) {
        const x = rr(-W, W), z = rr(-H, H);
        blob(x, z, 0.7, '20,20,26', 0.35);
        g.strokeStyle = 'rgba(20,20,26,0.3)'; g.lineWidth = 0.05 * k;
        for (let j = 0; j < 6; j++) { let px = x, pz = z, a = R() * 6.28; g.beginPath(); g.moveTo(X(px), Z(pz)); for (let s2 = 0; s2 < 4; s2++) { a += rr(-0.8, 0.8); px += Math.cos(a) * 0.4; pz += Math.sin(a) * 0.4; g.lineTo(X(px), Z(pz)); } g.stroke(); }
      }
    } else if (id === 'archive') {
      /* 星界書庫:金色星座(小點 + 細線) */
      for (let i = 0; i < 6; i++) {
        const cx = rr(-W, W), cz = rr(-H, H), n = 4 + Math.floor(R() * 3), pts = [];
        for (let j = 0; j < n; j++) pts.push([cx + rr(-2, 2), cz + rr(-2, 2)]);
        g.strokeStyle = `rgba(${th.glow},0.16)`; g.lineWidth = 0.03 * k;
        g.beginPath(); pts.forEach(([x, z], j) => j ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z))); g.stroke();
        pts.forEach(([x, z]) => { g.fillStyle = `rgba(${th.glow},0.45)`; g.beginPath(); g.arc(X(x), Z(z), 0.06 * k, 0, 6.28); g.fill(); });
      }
    } else if (id === 'origin') {
      /* 起源聖殿:磚縫透一點彩虹光 */
      const cols = ['255,160,180', '255,220,150', '160,240,200', '150,200,255', '210,170,255'];
      g.lineWidth = 0.04 * k;
      for (let i = 0; i < 14; i++) {
        g.strokeStyle = `rgba(${cols[i % 5]},0.16)`;
        const x = rr(-W, W), z = rr(-H, H), L = rr(1.5, 4);
        g.beginPath(); g.moveTo(X(x), Z(z)); if (R() < 0.5) g.lineTo(X(x + L), Z(z)); else g.lineTo(X(x), Z(z + L)); g.stroke();
      }
      for (let i = 0; i < 5; i++) blob(rr(-W, W), rr(-H, H), rr(1.5, 3), th.patch, th.patchA);
    } else if (id === 'lava') {
      for (let i = 0; i < 8; i++) blob(rr(-W, W), rr(-H, H), rr(1.5, 4), th.patch, th.patchA);   // 焦痕
      for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(90,70,60,${rr(0.08, 0.2)})`; g.fillRect(X(rr(-W, W)), Z(rr(-H, H)), 0.06 * k, 0.06 * k); }   // 灰
    } else {
      for (let i = 0; i < 7; i++) {
        const x = rr(-W, W), z = rr(-H, H);
        blob(x, z, rr(1.5, 3.5), th.patch, th.patchA);
        g.strokeStyle = 'rgba(10,0,6,0.35)'; g.lineWidth = 0.12 * k; g.lineCap = 'round';
        for (let j = 0; j < 4; j++) {   // 往外爬的黑色觸鬚
          let px = x, pz = z, a = R() * 6.28;
          g.beginPath(); g.moveTo(X(px), Z(pz));
          for (let s = 0; s < 6; s++) { a += rr(-0.6, 0.6); px += Math.cos(a) * 0.5; pz += Math.sin(a) * 0.5; g.lineTo(X(px), Z(pz)); }
          g.stroke();
        }
      }
    }
  },

  /* 一條裂縫:主幹走幾步,中途分岔;深色線 + 一點點亮邊 */
  crack(g, x, y, len, R, col, k) {
    const seg = (x0, y0, a, L, w, depth) => {
      let px = x0, py = y0;
      const n = 5 + Math.floor(R() * 4);
      g.beginPath(); g.moveTo(px, py);
      const pts = [];
      for (let i = 0; i < n; i++) {
        a += (R() - 0.5) * 0.9;
        px += Math.cos(a) * L / n; py += Math.sin(a) * L / n;
        g.lineTo(px, py); pts.push([px, py, a]);
      }
      g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke();
      g.save(); g.translate(0.7, 0.9); g.strokeStyle = 'rgba(255,255,255,0.05)'; g.lineWidth = w * 0.6; g.stroke(); g.restore();
      if (depth < 2) pts.forEach((p, i) => { if (i > 0 && R() < 0.3) seg(p[0], p[1], p[2] + (R() < 0.5 ? -1 : 1) * (0.6 + R() * 0.6), L * 0.45, w * 0.6, depth + 1); });
    };
    seg(x, y, R() * Math.PI * 2, len, Math.max(1, 0.07 * k), 0);
  },

  /* 一顆碎石:不規則多邊形 + 影子 + 亮面 */
  chip(g, x, y, r, R, th) {
    const n = 5 + Math.floor(R() * 3), pts = [];
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + R() * 0.5, d = r * (0.6 + R() * 0.5); pts.push([Math.cos(a) * d, Math.sin(a) * d * 0.8]); }
    const poly = (dx, dy) => { g.beginPath(); pts.forEach(([px, py], i) => i ? g.lineTo(x + px + dx, y + py + dy) : g.moveTo(x + px + dx, y + py + dy)); g.closePath(); };
    poly(r * 0.35, r * 0.45); g.fillStyle = 'rgba(0,0,0,0.45)'; g.fill();
    poly(0, 0); g.fillStyle = `rgba(${th.light},${0.10 + R() * 0.12})`; g.fill();
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fill();
    poly(-r * 0.15, -r * 0.2); g.fillStyle = `rgba(${th.light},0.10)`; g.fill();
  },

  /* 牆邊一圈石框 + 往房間裡淡出的陰影 */
  border(g, c, k, th, R) {
    const w = c.width, h = c.height, b = 0.85 * k;
    g.fillStyle = `rgba(${th.dark},0.55)`;
    g.fillRect(0, 0, w, b); g.fillRect(0, h - b, w, b); g.fillRect(0, 0, b, h); g.fillRect(w - b, 0, b, h);
    /* 石框的縫 */
    g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = Math.max(1, 0.05 * k);
    for (let x = 0; x < w; x += 1.6 * k) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, b); g.moveTo(x + 0.8 * k, h); g.lineTo(x + 0.8 * k, h - b); g.stroke(); }
    for (let y = 0; y < h; y += 1.6 * k) { g.beginPath(); g.moveTo(0, y); g.lineTo(b, y); g.moveTo(w, y + 0.8 * k); g.lineTo(w - b, y + 0.8 * k); g.stroke(); }
    /* 內緣一條細亮線(石框的邊) */
    g.strokeStyle = `rgba(${th.light},0.10)`; g.lineWidth = Math.max(1, 0.06 * k);
    g.strokeRect(b, b, w - b * 2, h - b * 2);
    g.strokeStyle = 'rgba(0,0,0,0.6)'; g.lineWidth = Math.max(1, 0.05 * k);
    g.strokeRect(b + 0.08 * k, b + 0.08 * k, w - b * 2 - 0.16 * k, h - b * 2 - 0.16 * k);
    /* 牆腳的陰影(四邊各一條漸層,角落自然變更暗) */
    const ao = 3.2 * k;
    [[0, 0, 0, ao, 0, 0, w, ao], [0, h, 0, h - ao, 0, h - ao, w, ao], [0, 0, ao, 0, 0, 0, ao, h], [w, 0, w - ao, 0, w - ao, 0, ao, h]].forEach(([x0, y0, x1, y1, rx, ry, rw, rh]) => {
      const gr = g.createLinearGradient(x0, y0, x1, y1);
      gr.addColorStop(0, 'rgba(0,0,0,0.62)'); gr.addColorStop(0.35, 'rgba(0,0,0,0.25)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(rx, ry, rw, rh);
    });
  },

  /* 房間中間的圖案:戰鬥房 = 流派符文陣;起點 = 羅盤;Boss = 大封印;其他 = 小圓陣 */
  center(G, g, c, k, th, room, R) {
    const kind = room ? room.kind : 'fight';
    const cx = c.width / 2, cy = c.height / 2;
    g.save();
    g.translate(cx, cy);
    const ring = (r, w, a, dash) => { g.beginPath(); g.setLineDash(dash || []); g.arc(0, 0, r * k, 0, Math.PI * 2); g.lineWidth = w * k; g.strokeStyle = `rgba(${th.glow},${a})`; g.stroke(); g.setLineDash([]); };
    const engrave = (r, w) => { g.beginPath(); g.arc(0, 0, r * k, 0, Math.PI * 2); g.lineWidth = w * k; g.strokeStyle = 'rgba(0,0,0,0.45)'; g.stroke(); };
    /* 刻在地上:先一圈深色的溝,再一條淡淡的光 */
    const R1 = kind === 'boss' ? 7.5 : kind === 'start' ? 4.6 : 5.4;
    /* 中間微亮:眼睛會被帶到打架的地方 */
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, R1 * 1.8 * k);
    gr.addColorStop(0, `rgba(${th.light},0.07)`); gr.addColorStop(1, `rgba(${th.light},0)`);
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, R1 * 1.8 * k, 0, Math.PI * 2); g.fill();
    engrave(R1, 0.22); ring(R1, 0.05, 0.32);
    engrave(R1 - 1.1, 0.14); ring(R1 - 1.1, 0.035, 0.24);
    if (kind === 'boss') {
      engrave(R1 + 0.9, 0.12); ring(R1 + 0.9, 0.04, 0.3, [0.6 * k, 0.4 * k]);
      g.lineWidth = 0.05 * k; g.strokeStyle = `rgba(${th.glow},0.32)`;
      for (let s = 0; s < 2; s++) {   // 兩個交錯的方形 = 八角封印
        g.save(); g.rotate(s * Math.PI / 4);
        g.strokeRect(-(R1 - 1.1) * 0.7 * k, -(R1 - 1.1) * 0.7 * k, (R1 - 1.1) * 1.4 * k, (R1 - 1.1) * 1.4 * k); g.restore();
      }
    } else if (kind === 'start') {
      g.lineWidth = 0.05 * k; g.strokeStyle = `rgba(${th.glow},0.35)`;
      for (let i = 0; i < 8; i++) {   // 八方的羅盤尖
        const a = i / 8 * Math.PI * 2, L = (i % 2 ? 2.4 : 3.4) * k;
        g.beginPath(); g.moveTo(Math.cos(a - 0.12) * 0.6 * k, Math.sin(a - 0.12) * 0.6 * k); g.lineTo(Math.cos(a) * L, Math.sin(a) * L);
        g.lineTo(Math.cos(a + 0.12) * 0.6 * k, Math.sin(a + 0.12) * 0.6 * k); g.stroke();
      }
    }
    /* 流派符號一圈(跟以前一樣,讓學生一眼認得自己的流派) */
    if (kind === 'fight' || kind === 'boss' || kind === 'start') {
      const cards = arcDeck(G.opt.school).cards;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      const rr = R1 - 0.55;
      cards.forEach((card, i) => {
        const a = i / cards.length * Math.PI * 2;
        const gl = String(card.glyph || '').replace('\uFE0E', '');
        g.font = Math.round((gl.length > 2 ? 0.34 : 0.6) * k) + 'px serif';
        g.fillStyle = 'rgba(0,0,0,0.5)';
        g.fillText(gl, Math.cos(a) * rr * k + 0.04 * k, Math.sin(a) * rr * k + 0.05 * k);
        g.fillStyle = `rgba(${th.glow},0.5)`;
        g.fillText(gl, Math.cos(a) * rr * k, Math.sin(a) * rr * k);
      });
    }
    g.restore();
  },

  /* 發光層:地區的亮縫 + 中間的符文陣光(會慢慢呼吸) */
  paintGlow(G, room) {
    const c = G._glowC, th = G.theme;
    const lowBake = !c;            // 省電畫質:沒有發光層,淡淡地烘進地板
    const cv = c || G._floorC;
    const g = cv.getContext('2d');
    if (!g) return;
    const W = G.W, H = G.H, k = cv.width / (W * 2);
    const X = x => (x + W) * k, Z = z => (z + H) * k;
    const R = this.rng(room ? (G.maze.seed | 0) + room.id * 7907 + 3 : 5);
    const rr = (a, b) => a + R() * (b - a);
    g.save();
    if (!lowBake) g.clearRect(0, 0, cv.width, cv.height);
    else { g.globalAlpha = 0.6; g.globalCompositeOperation = 'lighter'; }
    g.lineCap = 'round'; g.lineJoin = 'round';
    /* 一條會亮的縫:不規則、越到尾巴越細;外面一層暗紅的光暈,裡面亮橘(不用白色,才不像子彈) */
    const vein = (x, z, L, w, col, hot) => {
      let a = R() * 6.28, px = x, pz = z;
      const pts = [[px, pz]];
      for (let i = 0; i < 12; i++) { a += rr(-0.8, 0.8); px += Math.cos(a) * L / 12; pz += Math.sin(a) * L / 12; pts.push([px, pz]); }
      const pass = (wk, style) => {
        for (let i = 1; i < pts.length; i++) {
          const t = i / pts.length, ww = w * (1.15 - t * 0.85) * wk;
          g.beginPath(); g.moveTo(X(pts[i - 1][0]), Z(pts[i - 1][1])); g.lineTo(X(pts[i][0]), Z(pts[i][1]));
          g.strokeStyle = style; g.lineWidth = Math.max(1, ww * k); g.stroke();
        }
      };
      pass(5, `rgba(${col},0.10)`);
      pass(2.2, `rgba(${col},0.28)`);
      pass(1, hot || `rgba(${col},0.75)`);
      /* 小分岔 */
      for (let i = 2; i < pts.length - 2; i += 3) if (R() < 0.6) {
        const [bx, bz] = pts[i], ba = R() * 6.28, bl = rr(0.5, 1.2);
        g.beginPath(); g.moveTo(X(bx), Z(bz)); g.lineTo(X(bx + Math.cos(ba) * bl), Z(bz + Math.sin(ba) * bl));
        g.strokeStyle = `rgba(${col},0.4)`; g.lineWidth = Math.max(1, w * 0.4 * k); g.stroke();
      }
    };
    /* 亮縫:熔火層是岩漿、血影層是紅色裂光、其他兩層是很淡的符文縫。都靠牆邊,不放在打怪的正中間 */
    const edgeXZ = () => {
      const side = Math.floor(R() * 4);
      return side === 0 ? [rr(-W + 1, W - 1), -H + rr(1, 5)] : side === 1 ? [rr(-W + 1, W - 1), H - rr(1, 5)]
        : side === 2 ? [-W + rr(1, 6), rr(-H + 1, H - 1)] : [W - rr(1, 6), rr(-H + 1, H - 1)];
    };
    /* 熔火、血影:亮縫沿著石磚的縫走(直的、轉直角),像磚縫底下透出來的光 */
    const seam = (x, z, n, w, col, hot) => {
      const tile = 2.5 * (13 / W) * 2 / 2;   // 跟地板材質圖的磚差不多大
      let px = Math.round(x / tile) * tile, pz = Math.round(z / tile) * tile, d = Math.floor(R() * 4);
      const pts = [[px, pz]];
      for (let i = 0; i < n; i++) {
        if (i > 1 && R() < 0.28) d = (d + (R() < 0.5 ? 1 : 3)) % 4;   // 多半直走,偶爾轉彎
        const [dx, dz] = [[1, 0], [0, 1], [-1, 0], [0, -1]][d];
        /* 每一格中間加一個歪一點的點:縫不會是一條筆直的管子 */
        const jx = dz ? rr(-0.18, 0.18) : 0, jz = dx ? rr(-0.18, 0.18) : 0;
        pts.push([px + dx * tile / 2 + jx, pz + dz * tile / 2 + jz]);
        px = Math.max(-W + 1, Math.min(W - 1, px + dx * tile)); pz = Math.max(-H + 1, Math.min(H - 1, pz + dz * tile));
        pts.push([px, pz]);
      }
      const pass = (wk, style) => { g.beginPath(); pts.forEach(([a1, b1], i) => i ? g.lineTo(X(a1), Z(b1)) : g.moveTo(X(a1), Z(b1)));
        g.strokeStyle = style; g.lineWidth = Math.max(1, w * wk * k); g.stroke(); };
      pass(6, `rgba(${col},0.08)`); pass(2.4, `rgba(${col},0.25)`); pass(1, hot || `rgba(${col},0.7)`);
      /* 交叉口亮一點 */
      pts.forEach(([a1, b1], pi) => { if (pi % 2 === 0 && R() < 0.15) { const gr = g.createRadialGradient(X(a1), Z(b1), 0, X(a1), Z(b1), 0.6 * k);
        gr.addColorStop(0, `rgba(${col},0.45)`); gr.addColorStop(1, `rgba(${col},0)`); g.fillStyle = gr; g.beginPath(); g.arc(X(a1), Z(b1), 0.6 * k, 0, 6.3); g.fill(); } });
    };
    if (th.id === 'lava') for (let i = 0; i < 6; i++) { const [x, z] = edgeXZ(); seam(x, z, 4 + Math.floor(R() * 5), rr(0.07, 0.15), th.glow, 'rgba(255,160,60,0.8)'); }
    else if (th.id === 'shadow') for (let i = 0; i < 6; i++) { const [x, z] = edgeXZ(); seam(x, z, 2 + Math.floor(R() * 3), rr(0.05, 0.09), th.glow); }
    else if (th.id === 'frost') for (let i = 0; i < 4; i++) { const [x, z] = edgeXZ(); vein(x, z, rr(2, 4), 0.04, th.glow); }
    /* 擺設的光(水晶、火盆)在發光層也加一點,會跟著呼吸 */
    (G._decorLights || []).forEach(l => {
      const gr = g.createRadialGradient(X(l.x), Z(l.z), 0, X(l.x), Z(l.z), l.r * 0.6 * k);
      gr.addColorStop(0, `rgba(${l.rgb},${l.a * 0.8})`); gr.addColorStop(1, `rgba(${l.rgb},0)`);
      g.fillStyle = gr; g.beginPath(); g.arc(X(l.x), Z(l.z), l.r * 0.6 * k, 0, Math.PI * 2); g.fill();
    });
    /* 鐵格柵底下透出來的光(從格條之間) */
    (G._grates || []).forEach(gr => {
      const x0 = X(gr.x - gr.w / 2), z0 = Z(gr.z - gr.h / 2), bw = gr.w / 6;
      for (let b = 0; b < 6; b++) {
        g.fillStyle = `rgba(${th.glow},${lowBake ? 0.25 : 0.5})`;
        g.fillRect(x0 + (b * bw + 0.06) * k, z0 + 0.05 * k, (bw - 0.12) * k, (gr.h - 0.1) * k);
      }
      const grd = g.createRadialGradient(X(gr.x), Z(gr.z), 0, X(gr.x), Z(gr.z), 2.2 * k);
      grd.addColorStop(0, `rgba(${th.glow},0.22)`); grd.addColorStop(1, `rgba(${th.glow},0)`);
      g.fillStyle = grd; g.beginPath(); g.arc(X(gr.x), Z(gr.z), 2.2 * k, 0, 6.3); g.fill();
    });
    /* 中間符文陣的光(只有戰鬥房、起點、Boss) */
    const kind = room ? room.kind : 'fight';
    if (!lowBake && ['fight', 'boss', 'start'].includes(kind)) {
      const R1 = kind === 'boss' ? 7.5 : kind === 'start' ? 4.6 : 5.4;
      g.beginPath(); g.arc(X(0), Z(0), R1 * k, 0, Math.PI * 2);
      g.strokeStyle = `rgba(${th.glow},0.12)`; g.lineWidth = 0.18 * k; g.stroke();
      g.strokeStyle = `rgba(${th.glow},0.3)`; g.lineWidth = 0.05 * k; g.stroke();
    }
    g.restore();
    if (G._glowTex) G._glowTex.needsUpdate = true;
  },

  /* ---------- 一間房的擺設與柱子 ---------- */
  /* 先決定擺設與光(paint 要用),再蓋模型。pillars 由 03c 決定位置 */
  room(G, grp, room, art) {
    const T = THREE, th = G.theme || this.theme(G), tier = G.gfx || this.tier(G);
    const W = G.W, H = G.H;
    const R = this.rng((G.maze.seed | 0) + room.id * 15485863 + 99);
    const rr = (a, b) => a + R() * (b - a);
    const hexRgb = n => [(n >> 16) & 255, (n >> 8) & 255, n & 255].join(',');
    G._decorShadows = []; G._decorLights = ['shop', 'event', 'camp', 'kiln'].includes(room.kind) ? (G._specialLights || []).slice() : [];
    /* 門口的光(位置與顏色):用 03c 算好的門 */
    G._doorGlow = (G._doors || []).map(d => ({ x: d.x, z: d.z, rgb: hexRgb(d.color) }));
    const doors = Object.keys(room.links).map(d => { const [dx, dz] = ArcMaze.DIRS[d]; return { x: dx * W, z: dz * H }; });
    /* Boss 房暗一點、亮的範圍小一點,比較有壓迫感 */
    if (G._floorU) G._floorU.uA.value = (room.kind === 'boss' ? 0.15 : 0) + (tier === 'high' ? 0.5 : tier === 'mid' ? 0.45 : 0.38);
    /* 有這一區自己的模型:牆、柱子、擺設、壁燈、遠景一次蓋好(03h-room-region.js) */
    if (G._regKit) { ArcRegion.finish(G, grp, room, art); art.anim.push(t => ArcRegion.tick(G, t)); return; }
    /* 柱子(位置 03c 已經放好) */
    this.pillars(G, grp, art, th, tier, R);
    if (tier === 'low') return;
    /* 牆邊擺設:靠牆 0.4~1.4 公尺、避開門口,角落放一大叢 */
    const list = [];
    const ok = (x, z, r) => !doors.some(d => Math.hypot(d.x - x, d.z - z) < 6.5) && !(G.pillars || []).some(p => Math.hypot(p.x - x, p.z - z) < p.r + r + 0.6)
      && !list.some(q => Math.hypot(q.x - x, q.z - z) < q.r + r + 0.2);
    const corners = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
    corners.forEach(([sx, sz]) => {
      const x = sx * (W - 1.6), z = sz * (H - 1.6);
      if (ok(x, z, 1.2)) list.push({ x, z, r: 1.2, kind: th.props[0], big: true });
    });
    const want = tier === 'high' ? 22 : 13;
    for (let i = 0; i < want * 8 && list.length < want + 4; i++) {
      const side = Math.floor(R() * 4), inset = rr(0.5, 1.3);
      const x = side < 2 ? rr(-W + 2, W - 2) : (side === 2 ? -W + inset : W - inset);
      const z = side < 2 ? (side === 0 ? -H + inset : H - inset) : rr(-H + 2, H - 2);
      const kind = th.props[Math.floor(R() * th.props.length)];
      const r = kind === 'rubble' ? 0.5 : kind === 'candles' ? 0.35 : 0.7;
      if (ok(x, z, r)) list.push({ x, z, r, kind });
    }
    /* 牆頂的火把(每 9 公尺一支,避開門口);Boss 房四個角落另外放大火盆 */
    const torches = [];
    const sides = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    sides.forEach(([sx, sz]) => {
      const L = sx ? H : W;
      for (let u = -L + 4.5; u <= L - 4.5; u += 9) {
        const x = sx ? sx * (W + 0.3) : u, z = sz ? sz * (H + 0.3) : u;
        if (doors.some(d => Math.hypot(d.x - x, d.z - z) < 5)) continue;
        torches.push({ x, z, sx, sz });
      }
    });
    const hexRgb2 = n => [(n >> 16) & 255, (n >> 8) & 255, n & 255].join(',');
    /* 火把照在地上的光:中、高畫質大一點、亮一點(低畫質照舊) */
    const tl = tier === 'low' ? { o: 1.0, r: 3.0, a: 0.11 } : { o: 1.3, r: 4.2, a: 0.15 };
    torches.forEach(t => G._decorLights.push({ x: t.x - t.sx * tl.o, z: t.z - t.sz * tl.o, r: tl.r, rgb: hexRgb2(th.torch), a: tl.a }));
    if (room.kind === 'boss') [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => {
      const x = a * (W - 2.2), z = b * (H - 2.2);
      list.push({ x, z, r: 0.8, kind: 'brazier', big: true });
    });
    this.torches(G, grp, art, th, torches, tier);
    this.props(G, grp, art, th, tier, list, R);
  },

  torches(G, grp, art, th, list, tier) {
    if (!list.length) return;
    const T = THREE;
    const base = [], flame = [], pts = [], kit = this.kit(G);
    list.forEach(t => {
      base.push(kit && kit.brazier ? { x: t.x, y: 1.5, z: t.z, sx: 1, sy: 1, sz: 1, ry: (t.x * 7 + t.z * 3) % 6.28 } : { x: t.x, y: 1.5, z: t.z, sx: 0.32, sy: 0.3, sz: 0.32 });
      flame.push({ x: t.x, y: 1.88, z: t.z, sx: 0.24, sy: 0.5, sz: 0.24 });
      pts.push(t.x, 1.95, t.z);
    });
    const bowl = new T.CylinderGeometry(0.6, 0.35, 1, 7);
    const ironM = new T.MeshStandardMaterial({ color: 0x2a2428, roughness: 0.45, metalness: 0.7, flatShading: true });
    const flameM = new T.MeshBasicMaterial({ color: th.torch, transparent: true, opacity: 0.85, blending: T.AdditiveBlending, depthWrite: false });
    const bowlM = kit && kit.brazier ? new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.6, flatShading: true }) : ironM;
    [ArcRoomArt.inst(art, kit && kit.brazier ? kit.brazier : bowl, bowlM, base, false), ArcRoomArt.inst(art, new T.ConeGeometry(0.5, 1, 6), flameM, flame, false)].forEach(m => {
      if (m) { m.frustumCulled = false; m.userData.arc = 'prop'; grp.add(m); }
    });
    art.anim.push(t => { flameM.opacity = 0.72 + Math.sin(t * 12) * 0.1 + Math.sin(t * 31) * 0.05; });
    if (art.glowTex) {
      const pg = new T.BufferGeometry();
      pg.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
      const pm = new T.PointsMaterial({ map: art.glowTex, color: th.torch, size: 1.6, transparent: true, opacity: 0.8, depthWrite: false, blending: T.AdditiveBlending });
      const p = new T.Points(pg, pm); p.frustumCulled = false;
      grp.add(p);
      art.anim.push(t => { pm.opacity = 0.7 + Math.sin(t * 9) * 0.08 + Math.sin(t * 21) * 0.05; });
    }
    /* 高畫質:火光打在牆面上(牆的內面一片往下淡的暖光,一起閃)。中畫質試過,電腦多約 5%,所以只給高畫質 */
    if (tier === 'high') {
      if (!this._wallLitTex) {
        const c = document.createElement('canvas'); c.width = 64; c.height = 64;
        const g = c.getContext('2d'), gr = g.createRadialGradient(32, 0, 0, 32, 0, 64);
        gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
        this._wallLitTex = new T.CanvasTexture(c); this._wallLitTex.userData = { shared: true };
      }
      const W = G.W, H = G.H, geos = [];
      list.forEach(t => {
        const q = new T.PlaneGeometry(3.2, 1.3);
        if (t.sx) q.rotateY(t.sx > 0 ? -Math.PI / 2 : Math.PI / 2); else if (t.sz > 0) q.rotateY(Math.PI);
        q.translate(t.sx ? t.sx * (W - 0.03) : t.x, 0.72, t.sz ? t.sz * (H - 0.03) : t.z);
        geos.push(q);
      });
      /* 全部併成一個網格(一次畫完) */
      const parts = geos.map(q => q.toNonIndexed()), pos = [], uv = [];
      parts.forEach(q => { pos.push(...q.attributes.position.array); uv.push(...q.attributes.uv.array); });
      const merged = new T.BufferGeometry();
      merged.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); merged.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      const lm = new T.MeshBasicMaterial({ map: this._wallLitTex, color: new T.Color(th.torch), transparent: true, opacity: 0.32, depthWrite: false, blending: T.AdditiveBlending });
      const wl = new T.Mesh(merged, lm); wl.frustumCulled = false; wl.renderOrder = 2; grp.add(wl);
      art.anim.push(t => { lm.opacity = 0.28 + Math.sin(t * 9) * 0.04 + Math.sin(t * 23) * 0.03; });
    }
  },

  /* 柱子:底座 + 有稜的柱身 + 柱頭 + 一圈光(以前就有,看得出是擋路的東西)。有的斷掉、斷口有碎石 */
  pillars(G, grp, art, th, tier, R) {
    const T = THREE, ps = (G.pillars || []).filter(p => !p.prop);
    if (!ps.length) return;
    const std = (color, extra) => new T.MeshStandardMaterial(Object.assign({ color, roughness: 0.85, flatShading: true }, extra || {}));
    const grit = this.grit(G);
    const gstd = (c, e) => std(c, Object.assign(grit ? { map: grit } : {}, e || {}));
    const shaftM = gstd(0xffffff), capM = gstd(0xffffff), darkM = std(new T.Color(th.shaft).convertSRGBToLinear().multiplyScalar(0.6));
    const base = [], shaft = [], cap = [], band = [], top = [];
    /* 顏色換成線性(跟牆一樣,地區表裡寫的是畫面上看到的顏色) */
    const col = () => new T.Color(th.shaft).convertSRGBToLinear().multiplyScalar(0.85 + R() * 0.3);
    ps.forEach(p => {
      /* 看得到的粗細跟碰撞一樣(半徑 p.r),學生才知道哪裡過不去 */
      const D = p.r * 2, broken = R() < 0.3;
      const hgt = broken ? 1.0 + R() * 0.7 : 2.5;
      base.push({ x: p.x, y: 0.18, z: p.z, sx: D * 1.28, sy: 0.36, sz: D * 1.28, ry: Math.PI / 8 });
      base.push({ x: p.x, y: 0.44, z: p.z, sx: D * 1.12, sy: 0.18, sz: D * 1.12, ry: Math.PI / 8 });
      shaft.push({ x: p.x, y: 0.5 + hgt / 2, z: p.z, sx: D * 0.95, sy: hgt, sz: D * 0.95, ry: R() * 6, c: col() });
      if (!broken) {
        cap.push({ x: p.x, y: 0.5 + hgt + 0.1, z: p.z, sx: D * 1.08, sy: 0.2, sz: D * 1.08, ry: Math.PI / 8, c: new T.Color(th.shaft).lerp(new T.Color(th.cap), 0.3).convertSRGBToLinear() });
        cap.push({ x: p.x, y: 0.5 + hgt + 0.3, z: p.z, sx: D * 1.2, sy: 0.22, sz: D * 1.2, ry: Math.PI / 8, c: new T.Color(th.shaft).lerp(new T.Color(th.cap), 0.3).convertSRGBToLinear().multiplyScalar(0.85) });
      } else {
        /* 斷口:幾塊碎石疊在上面,斷下來的一截倒在旁邊(只是樣子,不擋路) */
        top.push({ x: p.x + 0.1, y: 0.5 + hgt + 0.05, z: p.z, sx: D * 0.32, sy: 0.3, sz: D * 0.3, rx: (R() - 0.5) * 0.6, rz: (R() - 0.5) * 0.6 });
        const a = R() * 6.28;
        top.push({ x: p.x + Math.cos(a) * (p.r + 0.6), y: 0.28, z: p.z + Math.sin(a) * (p.r + 0.6), sx: 0.42, sy: 0.32, sz: 0.36, ry: a });
        top.push({ x: p.x + Math.cos(a + 0.7) * (p.r + 1.0), y: 0.16, z: p.z + Math.sin(a + 0.7) * (p.r + 1.0), sx: 0.22, sy: 0.18, sz: 0.2, ry: a });
      }
      band.push({ x: p.x, y: 1.35, z: p.z, sx: D * 0.5, sy: D * 0.5, sz: 1, rx: Math.PI / 2 });
    });
    const kit = this.kit(G);
    if (kit) {
      /* Blender 的柱子:整根一個模型(底座、三節柱身、柱頭),一種一次畫完;斷柱另一種 */
      const kM = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, flatShading: true, map: this.kitGrit(G) });
      const whole = [], brk = [], fallen = top.filter(t => t.y < 0.4);
      shaft.forEach((sh, i) => {
        const D = sh.sx / 0.95, it = { x: sh.x, y: 0, z: sh.z, sx: D, sy: 1, sz: D, ry: R() * Math.PI / 4, c: sh.c };
        (sh.sy < 2 ? brk : whole).push(it);
      });
      [ArcRoomArt.inst(art, kit.pillar, kM, whole, true),
       ArcRoomArt.inst(art, kit.pillarBroken || kit.pillar, kM, brk, true),
       ArcRoomArt.inst(art, new T.DodecahedronGeometry(1, 0), darkM, fallen, true),
       ArcRoomArt.inst(art, new T.TorusGeometry(1.06, 0.05, 6, 28), art.mats.glowAdd(G.band.glow, 0.6), band, false)].forEach(m => { if (m) { m.frustumCulled = false; m.userData.arc = 'pillar'; grp.add(m); } });
      return;
    }
    const oct = new T.CylinderGeometry(0.5, 0.5, 1, 8), shaftG = new T.CylinderGeometry(0.46, 0.5, 1, 8), ringG = new T.TorusGeometry(1.06, 0.05, 6, 28);
    const rock = new T.DodecahedronGeometry(1, 0);
    [ArcRoomArt.inst(art, oct, darkM, base, true),
     ArcRoomArt.inst(art, shaftG, shaftM, shaft, true),
     ArcRoomArt.inst(art, oct, capM, cap, true),
     ArcRoomArt.inst(art, rock, darkM, top, true),
     ArcRoomArt.inst(art, ringG, art.mats.glowAdd(G.band.glow, 0.6), band, false)].forEach(m => { if (m) { m.frustumCulled = false; m.userData.arc = 'pillar'; grp.add(m); } });
  },

  /* 牆邊擺設:每一種形狀一個 InstancedMesh */
  props(G, grp, art, th, tier, list, R) {
    const T = THREE;
    const std = (color, extra) => new T.MeshStandardMaterial(Object.assign({ color, roughness: 0.85, flatShading: true }, extra || {}));
    const P = { crystal: [], stone: [], dark: [], snow: [], iron: [], flame: [], glowPts: [] };
    const hexRgb = n => [(n >> 16) & 255, (n >> 8) & 255, n & 255].join(',');
    const crystalRgb = hexRgb(th.crystal);
    const col = (hex, j) => new T.Color(hex).convertSRGBToLinear().multiplyScalar(1 - (j || 0.2) / 2 + R() * (j || 0.2));
    list.forEach(it => {
      const { x, z } = it, s = it.big ? 1.6 : 1;
      switch (it.kind) {
        case 'crystal': case 'ice': case 'shard': {
          const n = it.big ? 5 : 3;
          for (let i = 0; i < n; i++) {
            const a = R() * 6.28, d = R() * 0.5 * s, h = (0.6 + R() * 0.9) * s;
            P.crystal.push({ x: x + Math.cos(a) * d, y: h * 0.45, z: z + Math.sin(a) * d, sx: 0.18 * s + R() * 0.1, sy: h, sz: 0.18 * s + R() * 0.1,
              rx: (R() - 0.5) * 0.6, rz: (R() - 0.5) * 0.6, ry: R() * 3, c: col(th.crystal, 0.4) });
          }
          P.dark.push({ x, y: 0.12, z, sx: 0.6 * s, sy: 0.25, sz: 0.6 * s, ry: R() * 3 });
          G._decorLights.push({ x, z, r: 2.6 * s, rgb: crystalRgb, a: 0.16 });
          G._decorShadows.push({ x, z, r: 1.1 * s });
          break;
        }
        case 'stump': {
          const h = 0.5 + R() * 0.7;
          P.stone.push({ x, y: h / 2, z, sx: 0.5, sy: h, sz: 0.5, ry: R() * 3, c: col(th.shaft) });
          P.dark.push({ x: x + 0.6, y: 0.18, z: z + 0.3, sx: 0.3, sy: 0.3, sz: 0.3, ry: R() * 3 });
          G._decorShadows.push({ x, z, r: 1.0 });
          break;
        }
        case 'urn': {
          P.stone.push({ x, y: 0.36, z, sx: 0.36, sy: 0.42, sz: 0.36, c: col(th.cap), geo: 'urn' });
          G._decorShadows.push({ x, z, r: 0.8 });
          break;
        }
        case 'candles': {
          for (let i = 0; i < 3; i++) {
            const a = R() * 6.28, d = 0.15 + R() * 0.2, h = 0.2 + R() * 0.3, cx = x + Math.cos(a) * d, cz = z + Math.sin(a) * d;
            P.snow.push({ x: cx, y: h / 2, z: cz, sx: 0.07, sy: h, sz: 0.07, c: new T.Color(0xe8dcc8).convertSRGBToLinear() });
            P.glowPts.push([cx, h + 0.08, cz]);
          }
          G._decorLights.push({ x, z, r: 2.0, rgb: '255,190,120', a: 0.14 });
          break;
        }
        case 'snow': {
          P.snow.push({ x, y: 0.0, z, sx: 1.4 * s, sy: 0.22, sz: 1.0 * s, ry: R() * 3, c: new T.Color(0x93a9b8).convertSRGBToLinear().multiplyScalar(0.85 + R() * 0.15), geo: 'mound' });
          for (let i = 0; i < 3; i++) { const a = R() * 6.28, d = 0.6 * s + R() * 0.3, r = 0.1 + R() * 0.14;   // 雪堆邊幾顆冰塊,不然只是一坨白
            P.crystal.push({ x: x + Math.cos(a) * d, y: r * 0.5, z: z + Math.sin(a) * d, sx: r, sy: r * 1.6, sz: r, ry: R() * 3, rx: R() * 0.5, c: col(th.crystal, 0.4) }); }
          break;
        }
        case 'brazier': {
          P.iron.push({ x, y: 0.4, z, sx: 0.16, sy: 0.8, sz: 0.16 });
          P.iron.push({ x, y: 0.85, z, sx: 0.5, sy: 0.18, sz: 0.5, geo: 'bowl' });
          P.flame.push({ x, y: 1.1, z, sx: 0.32, sy: 0.6, sz: 0.32 });
          P.glowPts.push([x, 1.2, z]);
          G._decorLights.push({ x, z, r: 3.4, rgb: '255,150,60', a: 0.22 });
          G._decorShadows.push({ x, z, r: 0.7 });
          break;
        }
        case 'obsidian': {
          const n = it.big ? 4 : 2;
          for (let i = 0; i < n; i++) {
            const a = R() * 6.28, d = R() * 0.6 * s, r = (0.3 + R() * 0.35) * s;
            P.dark.push({ x: x + Math.cos(a) * d, y: r * 0.5, z: z + Math.sin(a) * d, sx: r, sy: r * (0.8 + R() * 0.6), sz: r, ry: R() * 3, geo: 'rock' });
          }
          G._decorShadows.push({ x, z, r: 1.2 * s });
          break;
        }
        case 'shell': {
          /* 沉沒水殿:一個大海螺 + 旁邊幾顆貝殼 */
          P.stone.push({ x, y: 0.4 * s, z, sx: 0.5 * s, sy: 0.75 * s, sz: 0.5 * s, ry: R() * 3, rz: 0.5, c: col(0xf0c8c0, 0.3), geo: 'shell' });
          for (let i = 0; i < 3; i++) { const a = R() * 6.28, d = 0.6 + R() * 0.3, r = 0.1 + R() * 0.08;
            P.stone.push({ x: x + Math.cos(a) * d, y: r * 0.4, z: z + Math.sin(a) * d, sx: r, sy: r * 0.6, sz: r, ry: R() * 3, c: col(0xfff0e8, 0.3), geo: 'rock' }); }
          G._decorShadows.push({ x, z, r: 0.9 * s });
          break;
        }
        case 'gear': {
          /* 齒輪鐘樓:立在牆邊的大齒輪(一片圓盤 + 中心軸) */
          /* 圓盤貼著牆立起來:左右牆轉 z、前後牆轉 x */
          const r = (0.6 + R() * 0.4) * s, side = Math.abs(x) > G.W - 2;
          const rot = side ? { rz: Math.PI / 2 } : { rx: Math.PI / 2 };
          P.iron.push(Object.assign({ x, y: r, z, sx: r, sy: 0.16, sz: r, geo: 'gear' }, rot));
          P.iron.push(Object.assign({ x, y: r, z, sx: 0.14, sy: 0.3, sz: 0.14, geo: 'bowl' }, rot));
          G._decorShadows.push({ x, z, r: r * 0.9 });
          break;
        }
        case 'pipe': {
          /* 齒輪鐘樓:兩三根直立的銅管 */
          const n = 2 + Math.floor(R() * 2);
          for (let i = 0; i < n; i++) { const h = 1.2 + R() * 1.4;
            P.iron.push({ x: x + (i - n / 2) * 0.35, y: h / 2, z: z + (R() - 0.5) * 0.2, sx: 0.12, sy: h, sz: 0.12, geo: 'pipe' }); }
          P.glowPts.push([x, 1.0, z]);
          G._decorLights.push({ x, z, r: 2.0, rgb: '255,200,110', a: 0.1 });
          G._decorShadows.push({ x, z, r: 0.8 });
          break;
        }
        case 'mushroom': {
          /* 菇菇毒沼:一叢大小菇,傘蓋微微發光 */
          const n = it.big ? 4 : 2;
          for (let i = 0; i < n; i++) {
            const a = R() * 6.28, d = i ? 0.4 + R() * 0.3 : 0, h = (i ? 0.35 + R() * 0.3 : 0.7 + R() * 0.4) * s, w = h * 0.75;
            const cx = x + Math.cos(a) * d, cz = z + Math.sin(a) * d;
            P.snow.push({ x: cx, y: h / 2, z: cz, sx: w * 0.25, sy: h, sz: w * 0.25, c: new T.Color(0xe8dcd0).convertSRGBToLinear() });
            P.crystal.push({ x: cx, y: h, z: cz, sx: w, sy: w * 0.45, sz: w, ry: R() * 3, c: col(i % 2 ? 0xd0508a : 0x9a5ad0, 0.3), geo: 'mound' });
          }
          P.glowPts.push([x, 0.9 * s, z]);
          G._decorLights.push({ x, z, r: 2.4 * s, rgb: '184,255,106', a: 0.12 });
          G._decorShadows.push({ x, z, r: 0.9 * s });
          break;
        }
        case 'shelf': {
          /* 星界書庫:高書架(貼牆,一格一格的書) */
          const side = Math.abs(x) > G.W - 2, w = 1.4, h = 2.2 + R() * 0.6;
          const ry = side ? Math.PI / 2 : 0;
          P.stone.push({ x, y: h / 2, z, sx: side ? 0.45 : w, sy: h, sz: side ? w : 0.45, c: new T.Color(0x4a3424).convertSRGBToLinear() });
          const cols = [0x8a2a3a, 0x2a4a8a, 0x3a6a3a, 0xc8a050, 0x6a3a8a];
          for (let row = 0; row < 3; row++) for (let j = 0; j < 4; j++) {
            const off = (j - 1.5) * 0.3, bh = 0.4 + R() * 0.15;
            P.snow.push({ x: x + (side ? 0.25 * Math.sign(-x) : off), y: 0.45 + row * 0.62 + bh / 2, z: z + (side ? off : 0.25 * Math.sign(-z)),
              sx: side ? 0.3 : 0.2, sy: bh, sz: side ? 0.2 : 0.3, ry, c: new T.Color(cols[(row * 4 + j) % 5]).convertSRGBToLinear() });
          }
          G._decorShadows.push({ x, z, r: 0.9 });
          break;
        }
        case 'globe': {
          /* 星界書庫:天球儀(金色環 + 藍色球) */
          P.iron.push({ x, y: 0.4, z, sx: 0.12, sy: 0.8, sz: 0.12, geo: 'pipe' });
          P.crystal.push({ x, y: 1.15, z, sx: 0.4, sy: 0.4, sz: 0.4, c: new T.Color(0x4a6ab0).convertSRGBToLinear(), geo: 'globe' });
          P.iron.push({ x, y: 1.15, z, sx: 0.55, sy: 0.55, sz: 0.55, rx: 0.4, geo: 'ring' });
          P.glowPts.push([x, 1.15, z]);
          G._decorLights.push({ x, z, r: 2.2, rgb: '255,210,122', a: 0.12 });
          G._decorShadows.push({ x, z, r: 0.6 });
          break;
        }
        case 'rod': {
          /* 雷霆天階:避雷針(細鐵柱 + 頂端一顆亮球) */
          const h = 1.8 + R() * 0.8;
          P.iron.push({ x, y: h / 2, z, sx: 0.08, sy: h, sz: 0.08, geo: 'pipe' });
          P.iron.push({ x, y: 0.12, z, sx: 0.35, sy: 0.24, sz: 0.35, geo: 'bowl' });
          P.glowPts.push([x, h + 0.1, z]);
          G._decorLights.push({ x, z, r: 2.2, rgb: '255,225,74', a: 0.12 });
          G._decorShadows.push({ x, z, r: 0.5 });
          break;
        }
        case 'obelisk': {
          P.stone.push({ x, y: 0.9, z, sx: 0.45, sy: 1.8, sz: 0.45, ry: R() * 0.4, c: col(th.shaft), geo: 'obelisk' });
          P.glowPts.push([x, 1.95, z]);
          G._decorLights.push({ x, z, r: 2.2, rgb: hexRgb(th.crystal), a: 0.14 });
          G._decorShadows.push({ x, z, r: 1.0 });
          break;
        }
        default: {   // rubble
          for (let i = 0; i < 4; i++) {
            const a = R() * 6.28, d = R() * 0.5, r = 0.12 + R() * 0.22;
            P.dark.push({ x: x + Math.cos(a) * d, y: r * 0.4, z: z + Math.sin(a) * d, sx: r, sy: r * 0.8, sz: r, ry: R() * 3, geo: 'rock', c: col(th.shaft, 0.4) });
          }
        }
      }
    });
    /* 不擋路的擺設也記進 pillars 讓 paint 畫影子?—— 不行,pillars 是碰撞用的;影子另外記在 _decorShadows */
    const geos = {
      box: new T.BoxGeometry(1, 1, 1), crystal: new T.OctahedronGeometry(0.5, 0), rock: new T.DodecahedronGeometry(1, 0),
      urn: new T.CylinderGeometry(0.6, 0.45, 1, 7), mound: new T.SphereGeometry(1, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2),
      bowl: new T.CylinderGeometry(1, 0.6, 1, 8), obelisk: new T.CylinderGeometry(0.25, 0.5, 1, 4), flame: new T.ConeGeometry(0.5, 1, 6),
      shell: new T.ConeGeometry(0.6, 1, 7), gear: new T.CylinderGeometry(1, 1, 1, 12), pipe: new T.CylinderGeometry(0.5, 0.5, 1, 6),
      globe: new T.IcosahedronGeometry(1, 1), ring: new T.TorusGeometry(1, 0.05, 5, 24)
    };
    const crystalM = new T.MeshStandardMaterial({ color: 0xffffff, emissive: th.crystal, emissiveIntensity: 0.55, roughness: 0.25, metalness: 0.1, flatShading: true,
      transparent: th.id === 'frost', opacity: th.id === 'frost' ? 0.88 : 1 });
    const stoneM = std(0xffffff), darkM = std(th.id === 'lava' ? 0x1e1716 : 0xffffff, { roughness: th.id === 'lava' ? 0.35 : 0.9 }),
      snowM = std(0xffffff, { roughness: 1, flatShading: true, map: art.grit || null }), ironM = std(th.id === 'clock' || th.id === 'archive' ? 0x9a7038 : 0x2a2428, { roughness: 0.45, metalness: 0.7 });
    const flameM = new T.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: 0.85, blending: T.AdditiveBlending, depthWrite: false });
    /* 同一種材質、不同形狀:照形狀分組 */
    const byGeo = (arr, def) => { const m = {}; arr.forEach(it => { const k = it.geo || def; (m[k] = m[k] || []).push(it); }); return m; };
    const emit = (arr, def, mat, shadow) => Object.entries(byGeo(arr, def)).forEach(([gk, items]) => {
      const m = ArcRoomArt.inst(art, geos[gk], mat, items.map(it => it.c ? it : Object.assign(it, { c: new T.Color(th.id === 'lava' ? 0xffffff : th.shaft).convertSRGBToLinear().multiplyScalar(0.8 + R() * 0.3) })), shadow);
      if (m) { m.frustumCulled = false; m.userData.arc = 'prop'; grp.add(m); }
    });
    /* 擺設的影子已經烘在地板上;只有高畫質才另外算即時影子 */
    const sh = tier === 'high';
    emit(P.crystal, 'crystal', crystalM, sh);
    emit(P.stone, 'box', stoneM, sh);
    emit(P.dark, 'box', darkM, sh);
    emit(P.snow, 'box', snowM, false);
    emit(P.iron, 'box', ironM, sh);
    const fl = ArcRoomArt.inst(art, geos.flame, flameM, P.flame, false);
    if (fl) {
      fl.frustumCulled = false;
      grp.add(fl);
      art.anim.push(t => { flameM.opacity = 0.7 + Math.sin(t * 13) * 0.1 + Math.sin(t * 29) * 0.06; });
    }
    if (P.glowPts.length && art.glowTex) {
      const pg = new T.BufferGeometry();
      pg.setAttribute('position', new T.Float32BufferAttribute(P.glowPts.flat(), 3));
      const pm = new T.PointsMaterial({ map: art.glowTex, color: th.id === 'lava' ? 0xffa050 : ['shadow', 'marsh', 'storm', 'archive', 'origin'].includes(th.id) ? th.crystal : 0xffc880,
        size: 1.3, transparent: true, opacity: 0.85, depthWrite: false, blending: T.AdditiveBlending });
      grp.add(new T.Points(pg, pm));
      art.anim.push(t => { pm.opacity = 0.75 + Math.sin(t * 11) * 0.08 + Math.sin(t * 23) * 0.06; });
    }
  }
,

  /* ---------- 商店、事件、營火中間的擺設(碰撞還是 03c 的那一根隱形柱子) ---------- */
  special(G, g, kind, used, col, art) {
    if (typeof ArcRegion !== 'undefined' && ArcRegion.special(G, g, kind, used, col, art)) return true;   // 新的模型(03h);還沒載好才用下面的
    const T = THREE, th = G.theme || this.theme(G), tier = G.gfx || this.tier(G);
    const std = (color, extra) => new T.MeshStandardMaterial(Object.assign({ color, roughness: 0.85, flatShading: true }, extra || {}));
    const add = (geo, mat, x, y, z, o) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); if (o) { if (o.rx) m.rotation.x = o.rx; if (o.ry) m.rotation.y = o.ry; if (o.rz) m.rotation.z = o.rz; if (o.s) m.scale.set(...o.s); }
      m.castShadow = tier === 'high'; m.receiveShadow = true; g.add(m); return m; };
    const glowSp = (y, sc, c, o) => { const sp = new T.Sprite(G.glowMat(c, used ? 0.2 : o)); sp.scale.setScalar(sc); sp.position.y = y; g.add(sp); return sp; };
    const lin = h => new T.Color(h).convertSRGBToLinear();
    const stone = std(lin(th.wall)), dark = std(lin(th.wallDark)), wood = std(lin(0x6a4a32), { roughness: 1 }), woodD = std(lin(0x4a3424), { roughness: 1 });
    const hexRgb = n => [(n >> 16) & 255, (n >> 8) & 255, n & 255].join(',');
    G._specialLights = [];
    /* 高畫質:不會動的部分換成 Blender 模型(石頭上地區的石色,木頭和布用模型自己的顏色) */
    const kit = this.kit(G);
    const kAdd = (geo, color) => {
      const m = new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true, color: color || 0xffffff, map: this.kitGrit(G) }));
      m.castShadow = true; m.receiveShadow = true; g.add(m); return m;
    };
    if (kit && kind === 'camp' && kit.campStones) { kAdd(kit.campStones, lin(th.wall).multiplyScalar(1.3)); kAdd(kit.campLogs); }
    if (kit && kind === 'shop' && kit.stallWood) {
      kAdd(kit.stallWood);
      const clC = { heart: 0xc83a50, forge: 0x4a4a52, trade: 0x3a6a5a, bless: 0x3a5a9a }[G._propShop || 'normal'] || 0x8a3a3a;
      const cl = kAdd(kit.stallCloth, new T.Color(clC).convertSRGBToLinear().multiplyScalar(1.4)); cl.castShadow = false;
    }
    if (kit && kind === 'event' && kit.eventStone) kAdd(kit.eventStone, lin(th.wall).multiplyScalar(1.25));
    const kOn = k => kit && kit[k];
    if (kind === 'camp') {
      /* 營火:一圈石頭、交叉的木柴、三層火焰、往上飄的火星 */
      if (!kOn('campStones')) for (let i = 0; i < 9; i++) {
        const a = i / 9 * Math.PI * 2;
        add(new T.DodecahedronGeometry(0.2 + (i % 3) * 0.04, 0), dark, Math.cos(a) * 0.85, 0.14, Math.sin(a) * 0.85, { ry: a, s: [1.2, 0.8, 1] });
      }
      if (!kOn('campLogs')) for (let i = 0; i < 4; i++) {
        const lg = add(new T.CylinderGeometry(0.1, 0.12, 1.3, 6), i % 2 ? wood : woodD, 0, 0.2 + (i > 1 ? 0.12 : 0), 0, { rz: Math.PI / 2, ry: i / 4 * Math.PI + 0.3 });
        lg.rotation.order = 'YZX';
      }
      if (!used) {
        const fl = [[0.42, 1.0, 0xff6a20, 0.75], [0.3, 1.3, 0xffa040, 0.8], [0.16, 0.9, 0xfff0a0, 0.9]].map(([r, h, c, o]) => {
          const m = new T.Mesh(new T.ConeGeometry(r, h, 7, 1, true), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }));
          m.position.y = 0.3 + h / 2; g.add(m); return m;
        });
        art.anim.push(t => fl.forEach((m, i) => { m.scale.set(1 + Math.sin(t * 11 + i) * 0.08, 1 + Math.sin(t * 7.3 + i * 2) * 0.14, 1 + Math.cos(t * 9 + i) * 0.08); m.rotation.y = t * (i + 1) * 0.7; }));
        const gl = glowSp(0.9, 3.2, 0xff9a3a, 0.75);
        art.anim.push(t => { gl.material.opacity = 0.62 + Math.sin(t * 13) * 0.08 + Math.sin(t * 29) * 0.05; });
        if (tier !== 'low') {   // 火星
          const n = tier === 'high' ? 40 : 20, arr = new Float32Array(n * 3), sd = [];
          for (let i = 0; i < n; i++) sd.push([Math.random() * 6.28, 0.05 + Math.random() * 0.35, 0.5 + Math.random(), Math.random() * 3]);
          const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(arr, 3));
          const pts = new T.Points(pg, new T.PointsMaterial({ map: art.glowTex, color: 0xffa040, size: 0.22, transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
          pts.frustumCulled = false; g.add(pts);
          art.anim.push(t => { sd.forEach(([a, r, sp, o], i) => { const y = (t * sp + o) % 3; arr[i * 3] = Math.cos(a + t) * r * (1 + y * 0.3); arr[i * 3 + 1] = 0.5 + y; arr[i * 3 + 2] = Math.sin(a + t) * r * (1 + y * 0.3); }); pg.attributes.position.needsUpdate = true; });
        }
        G._specialLights.push({ x: 0, z: 0, r: 7, rgb: '255,150,60', a: 0.3 });
      } else {
        add(new T.CylinderGeometry(0.5, 0.6, 0.06, 10), std(0x222222), 0, 0.05, 0);   // 燒完的灰
      }
    } else if (kind === 'shop') {
      /* 商人攤位:長桌 + 桌巾、兩根柱子撐一片布篷、旁邊箱子、吊燈;桌上三顆商品。
         41 層起的商店種類(3.28.0):紅心商人是紅布篷、桌上三顆心;鐵匠鋪是灰布篷、桌邊多一座鐵砧和火爐 */
      const st = G._propShop || 'normal';
      const clothC = { heart: 0xc83a50, forge: 0x4a4a52, trade: 0x3a6a5a, bless: 0x3a5a9a }[st] || 0x8a3a3a, trimC = { heart: 0xffd0e0, forge: 0xe08a3a, trade: 0xe8d8a0, bless: 0xd0e8ff }[st] || 0xd8b060;
      if (!kOn('stallWood')) {
      add(new T.BoxGeometry(3.0, 0.12, 1.2), wood, 0, 0.86, 0);
      [[-1.3, -0.45], [1.3, -0.45], [-1.3, 0.45], [1.3, 0.45]].forEach(([x, z]) => add(new T.BoxGeometry(0.12, 0.8, 0.12), woodD, x, 0.4, z));
      add(new T.BoxGeometry(3.04, 0.42, 0.04), std(col, { roughness: 1 }), 0, 0.66, 0.62);   // 桌巾
      [-1.45, 1.45].forEach(x => add(new T.BoxGeometry(0.12, 2.6, 0.12), woodD, x, 1.3, -0.65));
      const cloth = add(new T.BoxGeometry(3.3, 0.05, 1.6), std(clothC, { roughness: 1 }), 0, 2.45, -0.1, { rx: -0.28 });
      cloth.castShadow = false;
      for (let i = 0; i < 6; i++) add(new T.BoxGeometry(0.5, 0.18, 0.05), std(i % 2 ? trimC : clothC, { roughness: 1 }), -1.375 + i * 0.55, 2.2, 0.68, { rx: -0.2 });
      }
      if (st === 'forge') {
        add(new T.BoxGeometry(0.5, 0.5, 0.35), std(0x3a3a40, { metalness: 0.7, roughness: 0.4 }), 1.9, 0.25, 0.3);
        add(new T.BoxGeometry(0.8, 0.16, 0.4), std(0x3a3a40, { metalness: 0.7, roughness: 0.4 }), 1.9, 0.58, 0.3);
        add(new T.CylinderGeometry(0.5, 0.6, 1.0, 8), dark, -1.9, 0.5, 0.2);
        if (!used) { const fg = glowSp(0.7, 1.6, 0xff8a3a, 0.8); fg.position.set(-1.9, 0.75, 0.55); }
        G._specialLights.push({ x: -1.9, z: 0.4, r: 3, rgb: '255,140,60', a: 0.2 });
      }
      if (st === 'trade') {
        /* 以物易物攤:桌邊一座天秤 */
        const brass = std(0xc8a050, { metalness: 0.7, roughness: 0.35 });
        add(new T.CylinderGeometry(0.05, 0.05, 1.2, 6), brass, 1.9, 0.6, 0.3);
        add(new T.BoxGeometry(1.0, 0.04, 0.04), brass, 1.9, 1.2, 0.3);
        [-0.45, 0.45].forEach(dx => add(new T.CylinderGeometry(0.22, 0.18, 0.05, 10), brass, 1.9 + dx, 0.95, 0.3));
      } else if (st === 'bless') {
        /* 祝福攤:桌邊一座小噴泉 */
        add(new T.CylinderGeometry(0.7, 0.8, 0.35, 12), stone, -1.9, 0.18, 0.3);
        add(new T.CylinderGeometry(0.6, 0.6, 0.05, 12), new T.MeshStandardMaterial({ color: 0x6ac8ff, emissive: 0x2a7ab0, emissiveIntensity: 0.6, transparent: true, opacity: 0.8 }), -1.9, 0.33, 0.3);
        add(new T.CylinderGeometry(0.08, 0.1, 0.7, 6), stone, -1.9, 0.6, 0.3);
        if (!used) { const fg = glowSp(0.8, 1.4, 0x8fd8ff, 0.7); fg.position.set(-1.9, 0.9, 0.3); }
        G._specialLights.push({ x: -1.9, z: 0.3, r: 3, rgb: '140,210,255', a: 0.2 });
      }
      if (!kOn('stallWood')) {
      add(new T.BoxGeometry(0.6, 0.6, 0.6), wood, -1.0, 0.3, -1.1, { ry: 0.3 });
      add(new T.BoxGeometry(0.45, 0.45, 0.45), woodD, -0.4, 0.23, -1.25, { ry: -0.2 });
      add(new T.CylinderGeometry(0.28, 0.32, 0.7, 8), woodD, 1.0, 0.35, -1.15);
      }
      const items = (st === 'heart' ? [0xff5a7a, 0xff8aa0, 0xff5a7a] : st === 'forge' ? [0xc8c8d0, 0xffd060, 0xc8c8d0] : st === 'trade' ? [0x7ae8b0, 0xffd060, 0x7ae8b0] : st === 'bless' ? [0x8fd8ff, 0xffffff, 0x8fd8ff] : [0xffd060, 0x8fe8ff, 0xff8aa0]).map((c, i) => {
        const m = add(new T.OctahedronGeometry(0.2, 0), new T.MeshStandardMaterial({ color: c, emissive: used ? 0 : c, emissiveIntensity: 0.5, flatShading: true }), -0.9 + i * 0.9, 1.15, 0);
        return m;
      });
      art.anim.push(t => items.forEach((m, i) => { m.rotation.y = t * 1.2 + i; m.position.y = 1.15 + Math.sin(t * 2 + i) * 0.05; }));
      /* 吊燈 */
      add(new T.BoxGeometry(0.02, 0.4, 0.02), std(0x222222), 1.1, 2.1, 0.5);
      add(new T.BoxGeometry(0.2, 0.26, 0.2), std(0x2a2428, { metalness: 0.6 }), 1.1, 1.8, 0.5);
      const lamp = glowSp(1.8, 1.4, 0xffc070, 0.85);
      lamp.position.set(1.1, 1.8, 0.5);
      G._specialLights.push({ x: 0, z: 0.5, r: 5, rgb: '255,200,120', a: 0.2 });
    } else if (kind === 'event') {
      /* 事件石碑:三層台座、刻字的方尖碑、繞著飛的符文石 */
      if (!kOn('eventStone')) {
      add(new T.CylinderGeometry(1.25, 1.35, 0.2, 8), dark, 0, 0.1, 0);
      add(new T.CylinderGeometry(1.0, 1.05, 0.18, 8), stone, 0, 0.29, 0);
      add(new T.CylinderGeometry(0.32, 0.5, 2.8, 4), stone, 0, 1.78, 0, { ry: Math.PI / 4 });
      add(new T.ConeGeometry(0.33, 0.45, 4), stone, 0, 3.4, 0, { ry: Math.PI / 4 });
      }
      const runeM = new T.MeshBasicMaterial({ color: col, transparent: true, opacity: used ? 0.2 : 0.85 });
      for (let i = 0; i < 4; i++) {   // 碑上四面各一條發光刻痕
        const a = i / 4 * Math.PI * 2;
        const r = new T.Mesh(new T.PlaneGeometry(0.12, 1.6), runeM); r.position.set(Math.sin(a) * 0.42, 1.8, Math.cos(a) * 0.42); r.rotation.y = a; g.add(r);
      }
      const orb = new T.Group(); orb.position.y = 1.6; g.add(orb);
      for (let i = 0; i < 5; i++) {
        const a = i / 5 * Math.PI * 2;
        const m = new T.Mesh(new T.BoxGeometry(0.18, 0.28, 0.08), new T.MeshStandardMaterial({ color: 0x1c1826, emissive: col, emissiveIntensity: used ? 0.1 : 0.9, flatShading: true }));
        m.position.set(Math.cos(a) * 1.1, Math.sin(i * 1.7) * 0.3, Math.sin(a) * 1.1); orb.add(m);
      }
      art.anim.push(t => { orb.rotation.y = t * 0.6; orb.children.forEach((m, i) => { m.position.y = Math.sin(t * 1.5 + i * 1.7) * 0.3; m.rotation.y = -t; }); });
      glowSp(3.2, 2.2, col, 0.6);
      G._specialLights.push({ x: 0, z: 0, r: 4.5, rgb: hexRgb(col), a: used ? 0.06 : 0.16 });
    } else return false;
    return true;
  }
};
