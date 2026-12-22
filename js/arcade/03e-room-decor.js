/* ============================================
   地下城 · 房間的場景(3.20.0 場地外觀)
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
     low  省電:地板畫布 1024、沒有發光層、沒有擺設、沒有粒子、沒有地霧
     mid  平板預設:地板畫布 1536、發光層 512、擺設(影子烘在地上)、粒子 70 顆
     high 電腦預設:地板畫布 2048、發光層 1024、擺設多一點(有即時影子)、粒子 160 顆、地霧
   之後學生可以自己選(localStorage 'arc-gfx' = low / mid / high,沒設就照上面的預設)。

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
      wall: 0x575172, wallDark: 0x2a2638, wallCap: 0x6e6890 },
    { id: 'frost', name: '霜之地窖',
      bg: 0x0a1218, fog: 0x0f1d26, tint: 'rgba(6,18,28,0.40)', light: '210,240,255', dark: '2,8,14',
      patch: '220,240,255', patchA: 0.16, crack: 'rgba(4,14,24,0.7)', glow: '140,220,255',
      shaft: 0x3e5866, cap: 0x8fb4c4, mote: 0xe8f6ff, moteMode: 'snow', fogCol: 0x9fc8e0,
      props: ['ice', 'snow', 'ice', 'stump', 'rubble'], crystal: 0x9fe6ff,
      wall: 0x4e6672, wallDark: 0x22313a, wallCap: 0xc4dce6 },
    { id: 'lava', name: '熔火深層',
      bg: 0x120a08, fog: 0x1e100a, tint: 'rgba(24,10,4,0.46)', light: '255,190,140', dark: '10,4,2',
      patch: '20,10,6', patchA: 0.30, crack: 'rgba(10,4,2,0.8)', glow: '255,120,40',
      shaft: 0x4a3a34, cap: 0x6a5048, mote: 0xffa050, moteMode: 'ember', fogCol: 0x8a3a1a,
      props: ['brazier', 'obsidian', 'obsidian', 'stump', 'rubble'], crystal: 0xff7a30,
      wall: 0x4c403a, wallDark: 0x1e1816, wallCap: 0x5e4c44 },
    { id: 'shadow', name: '血影深淵',
      bg: 0x110810, fog: 0x1c0c16, tint: 'rgba(24,6,14,0.48)', light: '255,170,200', dark: '8,2,6',
      patch: '30,6,16', patchA: 0.28, crack: 'rgba(14,2,8,0.8)', glow: '255,60,120',
      shaft: 0x46303c, cap: 0x6a4456, mote: 0xff7aa8, moteMode: 'ash', fogCol: 0x5a1a34,
      props: ['shard', 'obelisk', 'shard', 'urn', 'rubble'], crystal: 0xff4a8a,
      wall: 0x4e3644, wallDark: 0x221420, wallCap: 0x64445a }
  ],

  tier(G) {
    let o = null;
    try { o = localStorage.getItem('arc-gfx'); } catch (e) { /* 無痕模式 */ }
    if (o === 'low' || o === 'mid' || o === 'high') return o;
    if (G && G.low) return 'low';
    const touch = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
    return touch ? 'mid' : 'high';
  },

  theme(G) {
    const i = Math.floor(((G.floor || 1) - 1) / 10) % this.THEMES.length;
    return this.THEMES[i];
  },

  rng(seed) { return ArcMaze.rng(seed | 0); },

  /* ---------- 一層開始:地板畫布、發光層、氣氛 ---------- */
  floor(G, band) {
    const T = THREE;
    const tier = G.gfx = this.tier(G);
    const th = G.theme = this.theme(G);
    const s = G.scene;
    /* 上一層的畫布貼圖要放掉(材質 dispose 不會放貼圖) */
    if (G._floorTex) G._floorTex.dispose();
    if (G._glowTex) G._glowTex.dispose();
    G.pillars = []; G._doorGlow = []; G._decorLights = []; G._decorShadows = [];
    if (s) { s.background = new T.Color(th.bg); if (s.fog) s.fog.color = new T.Color(th.bg); }
    /* 地板畫布 */
    const c = document.createElement('canvas');
    const PX = { low: 1024, mid: 1536, high: 2048 }[tier];
    c.width = PX; c.height = Math.round(PX * G.H / G.W);
    const tex = new T.CanvasTexture(c);
    tex.encoding = T.sRGBEncoding;
    tex.anisotropy = tier === 'low' ? 1 : 4;
    G._floorC = c; G._floorTex = tex;
    /* 發光層:只有會亮的東西,半透明疊在地板上(中、高畫質) */
    G._glowC = null; G._glowTex = null;
    G._floorAnim = [];
    if (tier !== 'low') {
      const gc = document.createElement('canvas');
      gc.width = tier === 'high' ? 1024 : 512; gc.height = Math.round(gc.width * G.H / G.W);
      const gt = new T.CanvasTexture(gc);
      G._glowC = gc; G._glowTex = gt;
    }
    return { canvas: c, tex };
  },

  /* 一層的氣氛:粒子、地霧(加在 G.world 裡,換層會清掉) */
  atmos(G) {
    const T = THREE, th = G.theme, tier = G.gfx, W = G.W, H = G.H;
    /* 地板上面一層(中、高畫質,一個四邊形、一次繪製):
       · 發光層:岩漿縫、符文陣、水晶的光,會慢慢呼吸
       · 火光的範圍:主角身邊亮、遠一點的地板暗下去(只暗地板,怪物、子彈、牆不受影響,反而更顯眼)
       兩件事合在同一次繪製:輸出 = 發光 + 原本的地板 ×(1 − 暗) */
    if (G._glowTex) {
      const fx = new T.Mesh(new T.PlaneGeometry(W * 2, H * 2), new T.ShaderMaterial({
        uniforms: { uMap: { value: G._glowTex }, uP: { value: new T.Vector2(0, 0) }, uA: { value: tier === 'high' ? 0.5 : 0.42 }, uG: { value: 1 } },
        vertexShader: 'varying vec2 vP; varying vec2 vUv; void main(){ vUv = uv; vP = vec2(position.x, -position.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: [
          'uniform sampler2D uMap; uniform vec2 uP; uniform float uA; uniform float uG; varying vec2 vP; varying vec2 vUv;',
          'void main(){',
          '  vec4 t = texture2D(uMap, vUv);',
          '  float d = length((vP - uP) * vec2(1.0, 1.25));',
          '  gl_FragColor = vec4(t.rgb * t.a * uG, uA * smoothstep(7.0, 17.0, d));',
          '}'].join('\n'),
        transparent: true, depthWrite: false,
        blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendEquation: T.AddEquation
      }));
      fx.rotation.x = -Math.PI / 2; fx.position.y = 0.008; fx.renderOrder = 0;
      G.world.add(fx);
      G._floorAnim.push(t => {
        const p = G.p, u = fx.material.uniforms;
        if (p) u.uP.value.set(p.x, p.z);
        u.uG.value = 0.9 + Math.sin(t * 1.6) * 0.15 + Math.sin(t * 4.3) * 0.05;
      });
    }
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
    const fog = new T.Mesh(new T.PlaneGeometry(W * 2, H * 2, 1, 1), new T.ShaderMaterial({
      uniforms: { uT: { value: 0 }, uC: { value: new T.Color(th.fogCol) }, uBox: { value: new T.Vector2(W, H) } },
      vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: [
        'uniform float uT; uniform vec3 uC; uniform vec2 uBox; varying vec2 vP;',
        'float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
        'float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);',
        '  return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0, 1.0)), f.x), f.y); }',
        'void main(){',
        '  vec2 q = vP * 0.16; float v = n(q + vec2(uT * 0.05, uT * 0.02)) * 0.6 + n(q * 2.3 - vec2(uT * 0.04, 0.0)) * 0.4;',
        '  vec2 e = uBox - abs(vP); float edge = 1.0 - smoothstep(0.0, 7.0, min(e.x, e.y));',
        '  float a = (0.05 + edge * 0.30) * smoothstep(0.25, 0.85, v);',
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
    if (img && img.complete && img.naturalWidth && typeof DOMMatrix !== 'undefined') {
      const s = 340 * (c.width / 1024) * (13 / W) / img.naturalWidth;
      const pat = g.createPattern(img, 'repeat');
      /* 每間房錯開一點,看起來不像同一張貼圖 */
      pat.setTransform(new DOMMatrix([s, 0, 0, s, rr(0, 300) * k / 10, rr(0, 300) * k / 10]));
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
    if (room) this.layout(G, g, room, R, rr, X, Z, k, th);
    /* 3. 地區花紋 */
    this.patches(g, th, R, rr, X, Z, k, W, H, blob);
    /* 4. 裂縫 */
    const nCr = tier === 'low' ? 8 : 14;
    for (let i = 0; i < nCr; i++) this.crack(g, X(rr(-W + 2, W - 2)), Z(rr(-H + 2, H - 2)), rr(1.5, 4.5) * k, R, th.crack, k);
    /* 5. 碎石 */
    const nCh = tier === 'low' ? 40 : 90;
    for (let i = 0; i < nCh; i++) {
      const near = R() < 0.6, x = near ? (R() < 0.5 ? -1 : 1) * rr(W - 3.5, W - 0.5) : rr(-W, W), z = near ? rr(-H, H) : rr(-H, H);
      const sx = R() < 0.5 ? x : rr(-W, W), sz = R() < 0.5 ? z : (R() < 0.5 ? -1 : 1) * rr(H - 3, H - 0.4);
      this.chip(g, X(sx), Z(sz), rr(0.08, 0.28) * k, R, th);
    }
    /* 6. 柱子與擺設腳下的影子 */
    (G.pillars || []).forEach(p => {
      if (p.prop) return;
      blob(p.x + 0.5, p.z + 0.6, p.r * 2.4, '0,0,0', 0.55);
      blob(p.x, p.z, p.r * 1.5, '0,0,0', 0.45);
    });
    (G._decorShadows || []).forEach(p => blob(p.x + 0.2, p.z + 0.25, p.r, '0,0,0', p.a || 0.45));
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
    g.save();
    /* 走道:從每個門往中間,一條比較平整的石板路(兩邊一條深色邊線) */
    const half = 2.0;
    Object.keys(room.links).forEach(dir => {
      const [dx, dz] = ArcMaze.DIRS[dir];
      const x0 = dx * W, z0 = dz * H, x1 = dx * plaza * 0.8, z1 = dz * plaza * 0.8;
      const rx = Math.min(x0, x1) - (dx ? 0 : half), rz = Math.min(z0, z1) - (dz ? 0 : half);
      const rw = Math.abs(x1 - x0) + (dx ? 0 : half * 2), rh = Math.abs(z1 - z0) + (dz ? 0 : half * 2);
      g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(X(rx), Z(rz), rw * k, rh * k);
      g.fillStyle = `rgba(${th.light},0.07)`; g.fillRect(X(rx), Z(rz), rw * k, rh * k);
      /* 石板縫:沿著走道方向,錯縫 */
      g.strokeStyle = 'rgba(0,0,0,0.38)'; g.lineWidth = Math.max(1, 0.05 * k);
      const L = dx ? rw : rh, step = 1.1;
      for (let u = 0, row = 0; u < L; u += step, row++) {
        g.beginPath();
        if (dx) { g.moveTo(X(rx + u), Z(rz)); g.lineTo(X(rx + u), Z(rz + rh)); }
        else { g.moveTo(X(rx), Z(rz + u)); g.lineTo(X(rx + rw), Z(rz + u)); }
        g.stroke();
        const off = row % 2 ? half * 0.5 : half * 1.5;
        g.beginPath();
        if (dx) { g.moveTo(X(rx + u), Z(rz + off)); g.lineTo(X(Math.min(rx + rw, rx + u + step)), Z(rz + off)); }
        else { g.moveTo(X(rx + off), Z(rz + u)); g.lineTo(X(rx + off), Z(Math.min(rz + rh, rz + u + step))); }
        g.stroke();
      }
      /* 兩邊的邊線 */
      g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 0.12 * k;
      g.beginPath();
      if (dx) { g.moveTo(X(rx), Z(rz)); g.lineTo(X(rx + rw), Z(rz)); g.moveTo(X(rx), Z(rz + rh)); g.lineTo(X(rx + rw), Z(rz + rh)); }
      else { g.moveTo(X(rx), Z(rz)); g.lineTo(X(rx), Z(rz + rh)); g.moveTo(X(rx + rw), Z(rz)); g.lineTo(X(rx + rw), Z(rz + rh)); }
      g.stroke();
      g.strokeStyle = `rgba(${th.light},0.08)`; g.lineWidth = 0.05 * k; g.stroke();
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

  /* 地區花紋:苔、霜、焦痕、黑泥 */
  patches(g, th, R, rr, X, Z, k, W, H, blob) {
    const id = th.id;
    if (id === 'mist') {
      for (let i = 0; i < 9; i++) {
        const x = rr(-W, W), z = rr(-H, H), r = rr(1.5, 4);
        blob(x, z, r, th.patch, th.patchA);
        for (let j = 0; j < 30; j++) { const a = R() * 6.28, d = R() * r; g.fillStyle = `rgba(${th.patch},${rr(0.08, 0.22)})`; g.fillRect(X(x + Math.cos(a) * d), Z(z + Math.sin(a) * d), 0.08 * k, 0.08 * k); }
      }
      /* 積水:深色、邊上一圈反光 */
      for (let i = 0; i < 3; i++) {
        const x = rr(-W + 4, W - 4), z = rr(-H + 3, H - 3), rx = rr(0.8, 2.2) * k, rz = rx * rr(0.5, 0.8);
        g.fillStyle = 'rgba(4,3,12,0.45)'; g.beginPath(); g.ellipse(X(x), Z(z), rx, rz, R() * 3, 0, Math.PI * 2); g.fill();
        g.strokeStyle = 'rgba(190,170,255,0.14)'; g.lineWidth = 0.06 * k; g.stroke();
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
        if (R() < 0.45) d = (d + (R() < 0.5 ? 1 : 3)) % 4;
        const [dx, dz] = [[1, 0], [0, 1], [-1, 0], [0, -1]][d];
        px = Math.max(-W + 1, Math.min(W - 1, px + dx * tile)); pz = Math.max(-H + 1, Math.min(H - 1, pz + dz * tile));
        pts.push([px, pz]);
      }
      const pass = (wk, style) => { g.beginPath(); pts.forEach(([a1, b1], i) => i ? g.lineTo(X(a1), Z(b1)) : g.moveTo(X(a1), Z(b1)));
        g.strokeStyle = style; g.lineWidth = Math.max(1, w * wk * k); g.stroke(); };
      pass(6, `rgba(${col},0.08)`); pass(2.4, `rgba(${col},0.25)`); pass(1, hot || `rgba(${col},0.7)`);
      /* 交叉口亮一點 */
      pts.forEach(([a1, b1]) => { if (R() < 0.3) { const gr = g.createRadialGradient(X(a1), Z(b1), 0, X(a1), Z(b1), 0.6 * k);
        gr.addColorStop(0, `rgba(${col},0.45)`); gr.addColorStop(1, `rgba(${col},0)`); g.fillStyle = gr; g.beginPath(); g.arc(X(a1), Z(b1), 0.6 * k, 0, 6.3); g.fill(); } });
    };
    if (th.id === 'lava') for (let i = 0; i < 8; i++) { const [x, z] = edgeXZ(); seam(x, z, 3 + Math.floor(R() * 4), rr(0.08, 0.14), th.glow, 'rgba(255,160,60,0.8)'); }
    else if (th.id === 'shadow') for (let i = 0; i < 6; i++) { const [x, z] = edgeXZ(); seam(x, z, 2 + Math.floor(R() * 3), rr(0.05, 0.09), th.glow); }
    else if (th.id === 'frost') for (let i = 0; i < 4; i++) { const [x, z] = edgeXZ(); vein(x, z, rr(2, 4), 0.04, th.glow); }
    /* 擺設的光(水晶、火盆)在發光層也加一點,會跟著呼吸 */
    (G._decorLights || []).forEach(l => {
      const gr = g.createRadialGradient(X(l.x), Z(l.z), 0, X(l.x), Z(l.z), l.r * 0.6 * k);
      gr.addColorStop(0, `rgba(${l.rgb},${l.a * 0.8})`); gr.addColorStop(1, `rgba(${l.rgb},0)`);
      g.fillStyle = gr; g.beginPath(); g.arc(X(l.x), Z(l.z), l.r * 0.6 * k, 0, Math.PI * 2); g.fill();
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
    G._decorShadows = []; G._decorLights = [];
    /* 門口的光(位置與顏色):用 03c 算好的門 */
    G._doorGlow = (G._doors || []).map(d => ({ x: d.x, z: d.z, rgb: hexRgb(d.color) }));
    const doors = Object.keys(room.links).map(d => { const [dx, dz] = ArcMaze.DIRS[d]; return { x: dx * W, z: dz * H }; });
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
    this.props(G, grp, art, th, tier, list, R);
  },

  /* 柱子:底座 + 有稜的柱身 + 柱頭 + 一圈光(以前就有,看得出是擋路的東西)。有的斷掉、斷口有碎石 */
  pillars(G, grp, art, th, tier, R) {
    const T = THREE, ps = (G.pillars || []).filter(p => !p.prop);
    if (!ps.length) return;
    const std = (color, extra) => new T.MeshStandardMaterial(Object.assign({ color, roughness: 0.85, flatShading: true }, extra || {}));
    const shaftM = std(0xffffff), capM = std(0xffffff), darkM = std(new T.Color(th.shaft).multiplyScalar(0.55));
    const base = [], shaft = [], cap = [], band = [], top = [];
    const col = () => new T.Color(th.shaft).multiplyScalar(0.72 + R() * 0.22);
    ps.forEach(p => {
      /* 看得到的粗細跟碰撞一樣(半徑 p.r),學生才知道哪裡過不去 */
      const D = p.r * 2, broken = R() < 0.3;
      const hgt = broken ? 1.0 + R() * 0.7 : 2.5;
      base.push({ x: p.x, y: 0.18, z: p.z, sx: D * 1.28, sy: 0.36, sz: D * 1.28, ry: Math.PI / 8 });
      base.push({ x: p.x, y: 0.44, z: p.z, sx: D * 1.12, sy: 0.18, sz: D * 1.12, ry: Math.PI / 8 });
      shaft.push({ x: p.x, y: 0.5 + hgt / 2, z: p.z, sx: D * 0.95, sy: hgt, sz: D * 0.95, ry: R() * 6, c: col() });
      if (!broken) {
        cap.push({ x: p.x, y: 0.5 + hgt + 0.1, z: p.z, sx: D * 1.08, sy: 0.2, sz: D * 1.08, ry: Math.PI / 8, c: new T.Color(th.shaft).lerp(new T.Color(th.cap), 0.35).multiplyScalar(0.8) });
        cap.push({ x: p.x, y: 0.5 + hgt + 0.3, z: p.z, sx: D * 1.2, sy: 0.22, sz: D * 1.2, ry: Math.PI / 8, c: new T.Color(th.shaft).lerp(new T.Color(th.cap), 0.35).multiplyScalar(0.68) });
      } else {
        /* 斷口:幾塊碎石疊在上面,斷下來的一截倒在旁邊(只是樣子,不擋路) */
        top.push({ x: p.x + 0.1, y: 0.5 + hgt + 0.05, z: p.z, sx: D * 0.32, sy: 0.3, sz: D * 0.3, rx: (R() - 0.5) * 0.6, rz: (R() - 0.5) * 0.6 });
        const a = R() * 6.28;
        top.push({ x: p.x + Math.cos(a) * (p.r + 0.6), y: 0.28, z: p.z + Math.sin(a) * (p.r + 0.6), sx: 0.42, sy: 0.32, sz: 0.36, ry: a });
        top.push({ x: p.x + Math.cos(a + 0.7) * (p.r + 1.0), y: 0.16, z: p.z + Math.sin(a + 0.7) * (p.r + 1.0), sx: 0.22, sy: 0.18, sz: 0.2, ry: a });
      }
      band.push({ x: p.x, y: 1.35, z: p.z, sx: D * 0.5, sy: D * 0.5, sz: 1, rx: Math.PI / 2 });
    });
    const oct = new T.CylinderGeometry(0.5, 0.5, 1, 8), shaftG = new T.CylinderGeometry(0.46, 0.5, 1, 8), ringG = new T.TorusGeometry(1.06, 0.05, 6, 28);
    const rock = new T.DodecahedronGeometry(1, 0);
    [ArcRoomArt.inst(art, oct, darkM, base, true),
     ArcRoomArt.inst(art, shaftG, shaftM, shaft, true),
     ArcRoomArt.inst(art, oct, capM, cap, true),
     ArcRoomArt.inst(art, rock, darkM, top, true),
     ArcRoomArt.inst(art, ringG, art.mats.glowAdd(G.band.glow, 0.6), band, false)].forEach(m => { if (m) { m.frustumCulled = false; grp.add(m); } });
  },

  /* 牆邊擺設:每一種形狀一個 InstancedMesh */
  props(G, grp, art, th, tier, list, R) {
    const T = THREE;
    const std = (color, extra) => new T.MeshStandardMaterial(Object.assign({ color, roughness: 0.85, flatShading: true }, extra || {}));
    const P = { crystal: [], stone: [], dark: [], snow: [], iron: [], flame: [], glowPts: [] };
    const hexRgb = n => [(n >> 16) & 255, (n >> 8) & 255, n & 255].join(',');
    const crystalRgb = hexRgb(th.crystal);
    const col = (hex, j) => new T.Color(hex).multiplyScalar(1 - (j || 0.2) / 2 + R() * (j || 0.2));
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
            P.snow.push({ x: cx, y: h / 2, z: cz, sx: 0.07, sy: h, sz: 0.07, c: new T.Color(0xe8dcc8) });
            P.glowPts.push([cx, h + 0.08, cz]);
          }
          G._decorLights.push({ x, z, r: 2.0, rgb: '255,190,120', a: 0.14 });
          break;
        }
        case 'snow': {
          P.snow.push({ x, y: 0.05, z, sx: 1.1 * s, sy: 0.3, sz: 0.8 * s, ry: R() * 3, c: new T.Color(0xdcecf4).multiplyScalar(0.85 + R() * 0.15), geo: 'mound' });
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
      bowl: new T.CylinderGeometry(1, 0.6, 1, 8), obelisk: new T.CylinderGeometry(0.25, 0.5, 1, 4), flame: new T.ConeGeometry(0.5, 1, 6)
    };
    const crystalM = new T.MeshStandardMaterial({ color: 0xffffff, emissive: th.crystal, emissiveIntensity: 0.55, roughness: 0.25, metalness: 0.1, flatShading: true,
      transparent: th.id === 'frost', opacity: th.id === 'frost' ? 0.88 : 1 });
    const stoneM = std(0xffffff), darkM = std(th.id === 'lava' ? 0x1e1716 : 0xffffff, { roughness: th.id === 'lava' ? 0.35 : 0.9 }),
      snowM = std(0xffffff, { roughness: 1 }), ironM = std(0x2a2428, { roughness: 0.45, metalness: 0.7 });
    const flameM = new T.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: 0.85, blending: T.AdditiveBlending, depthWrite: false });
    /* 同一種材質、不同形狀:照形狀分組 */
    const byGeo = (arr, def) => { const m = {}; arr.forEach(it => { const k = it.geo || def; (m[k] = m[k] || []).push(it); }); return m; };
    const emit = (arr, def, mat, shadow) => Object.entries(byGeo(arr, def)).forEach(([gk, items]) => {
      const m = ArcRoomArt.inst(art, geos[gk], mat, items.map(it => it.c ? it : Object.assign(it, { c: new T.Color(th.id === 'lava' ? 0xffffff : th.shaft).multiplyScalar(0.7 + R() * 0.2) })), shadow);
      if (m) { m.frustumCulled = false; grp.add(m); }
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
      const pm = new T.PointsMaterial({ map: art.glowTex, color: th.id === 'lava' ? 0xffa050 : th.id === 'shadow' ? th.crystal : 0xffc880,
        size: 1.3, transparent: true, opacity: 0.85, depthWrite: false, blending: T.AdditiveBlending });
      grp.add(new T.Points(pg, pm));
      art.anim.push(t => { pm.opacity = 0.75 + Math.sin(t * 11) * 0.08 + Math.sin(t * 23) * 0.06; });
    }
  }
};
