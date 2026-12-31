/* ============================================
   地下城 · 各地區專屬的場地(3.88.0)
   ────────────────────────────────────────────
   以前十個地區共用同一套城牆,只換顏色。這裡每一區一套自己的模型:牆、矮牆、牆墩、角落、門框、
   柱子(完整/斷的)、牆邊擺設、壁燈、牆外的遠景,還有牆外那一片(雲海、岩漿海、星空…)。
   模型用 Blender 做(tools/blender/dungeon-regions.py),放在 assets/arcade3d/region-<地區>.js,走到哪一區才載那一份。

   只管「長什麼樣子」:牆在哪裡、門在哪裡、柱子多粗、碰不碰得到,還是 03c-maze.js 決定,一個數字都沒改。
   模型還沒載好或載不到 → 照舊用 03d / 03e 程式畫的,不會開天窗。

   為了平板不卡:
   · 一間房所有不會動的東西併成幾塊大網格(照位置切塊,看不到的不畫),一塊一次畫完,
     比以前一種形狀畫一次還少。
   · 壁燈、水晶、岩漿照在牆和柱子上的光,蓋房間時算一次、存在頂點裡,不用真的燈,每格不多算。
   · 遮蔽(角落暗、邊緣磨亮)在 Blender 那邊就算好了。
   三檔畫質:
     low  牆、門、柱子、角落的大擺設(沒有石紋、沒有遠景)
     mid  加上牆邊擺設、壁燈、牆外遠景與雲海、石紋
     high 再加即時影子、擺設多一點
============================================ */
const ArcRegion = {
  off: false,          // 特效庫的新舊對照會暫時打開這個
  _kit: {}, _p: {},

  /* 每一區的設定。light:壁燈與發光物的顏色;sea:牆外那一片 [深色, 中間色, 亮色, 樣子];
     props:牆邊擺設的比例;low:可以放在靠鏡頭那一面(矮的);rough/metal:材質 */
  CFG: {
    mist: { light: 0xffb765, gem: 4.35, sea: [0x0d0b18, 0x2c2548, 0x5a4c8a, 0], props: ['p1', 'p2', 'p3', 'p4', 'p1'], low: ['p1', 'p4'], lamps: { p3: [0, 1.6, 0xffb765, 3], p1: [0, .4, 0xffb765, 1.6], big: [0, 1.6, 0xffb765, 3.4] }, rough: .88, metal: 0 },
    frost: { light: 0x8fe8ff, gem: 4.0, sea: [0x1b3345, 0x3f667c, 0x9cc4d8, 1], props: ['p1', 'p2', 'p3', 'p4', 'p4'], low: ['p1', 'p4'], lamps: { p4: [0, .6, 0x7fdcff, 1.8], big: [0, 1.2, 0x7fdcff, 3.2], p2: [0, .8, 0x7fdcff, 1.6], post: [.5, 1.2, 0x7fdcff, 2.2] }, tone: .8, rough: .42, metal: .05 },
    lava: { light: 0xff8a3a, gem: 3.5, sea: [0x140a08, 0x7a1e06, 0xff7a1e, 2], props: ['p1', 'p2', 'p3', 'p4', 'p1'], low: ['p1', 'p4'], lamps: { wallB: [.5, 1.0, 0xff6a1e, 3.4], p3: [0, 1.4, 0xff8a3a, 3.4], p1: [0, .3, 0xff6a1e, 1.7], p2: [0, .6, 0xff6a1e, 1.4], big: [0, 1.5, 0xff6a1e, 3.6], pillar: [.4, .5, 0xff6a1e, 1.8] }, rough: .7, metal: .05 },
    shadow: { light: 0xff4a7c, gem: 3.45, sea: [0x12060e, 0x3a1026, 0x8a2048, 0], props: ['p1', 'p2', 'p3', 'p4', 'p4'], low: ['p3', 'p4'], lamps: { wallB: [.6, 1.5, 0xff3d74, 2.4], p4: [0, .6, 0xff3d74, 2.2], big: [0, 1.2, 0xff3d74, 3.4], pillar: [0, 2.9, 0xff3d74, 1.8], pillarB: [0, 1.0, 0xff3d74, 1.8] }, rough: .62, metal: .05 },
    tide: { light: 0x8ff5ea, gem: 3.35, sea: [0x07222a, 0x12525c, 0x6fe8dc, 3], props: ['p1', 'p2', 'p3', 'p4', 'p1'], low: ['p1', 'p3'], lamps: { big: [0, .9, 0xfff0d8, 2.6], p2: [0, .8, 0xffd35a, 1.6], post: [.4, 3.2, 0x8ff5ea, 1.6] }, tone: .8, rough: .5, metal: .02 },
    clock: { light: 0xffcf7a, gem: 3.45, sea: [0x0e0a07, 0x2c1f12, 0x6a4a22, 0], props: ['p1', 'p2', 'p3', 'p4', 'p2'], low: ['p1', 'p4'], lamps: { wallB: [.6, 1.5, 0xffe0a0, 2.4], p2: [.5, .5, 0xff9a3a, 2.2], p3: [.4, 1.6, 0xffe0a0, 1.6], big: [.4, 1.7, 0xffcf7a, 2.2] }, rough: .48, metal: .38 },
    marsh: { light: 0xb8ff6a, gem: 3.6, sea: [0x120a18, 0x2f1c3c, 0x7ab83a, 3], props: ['p1', 'p2', 'p3', 'p4', 'p1'], low: ['p1', 'p4'], lamps: { wallB: [.5, 1.2, 0xb8ff5a, 2.4], p2: [0, 1.0, 0xb8ff5a, 2.6], p3: [0, .5, 0xb8ff5a, 2.0], p4: [0, .3, 0xb8ff5a, 2.2], big: [0, .9, 0xc88aff, 3.0], corner: [0, 2, 0xb8ff5a, 2.4] }, rough: .8, metal: 0 },
    storm: { light: 0xfff0a0, gem: 3.5, sea: [0x3a4a6c, 0x8696b4, 0xdfe7f4, 0], props: ['p1', 'p2', 'p3', 'p4', 'p1'], low: ['p1', 'p4'], lamps: { big: [0, 2.3, 0xffe66a, 3.6], p2: [0, 1.1, 0x8ab4ff, 2.0], corner: [0, 1.4, 0x8ab4ff, 2.6] }, tone: .8, rough: .55, metal: .08 },
    archive: { light: 0xffdc96, gem: 3.45, sea: [0x070a1c, 0x1c2352, 0xffe6b0, 4], props: ['p1', 'p2', 'p3', 'p4', 'p1'], low: ['p1', 'p3'], lamps: { p1: [0, .8, 0xffc070, 1.8], p2: [0, 1.0, 0xffc070, 2.4], big: [0, 1.75, 0x8ab0ff, 3.0], pillar: [0, 3, 0x8ab0ff, 1.8] }, rough: .74, metal: .04 },
    origin: { light: 0xfff2c8, gem: 3.45, sea: [0x8c88a4, 0xc4c0d6, 0xfaf6ff, 0], props: ['p1', 'p2', 'p3', 'p4', 'p1'], low: ['p1', 'p4'], lamps: { p1: [0, .6, 0xc09aff, 1.8], p2: [0, 1.2, 0xfff2c8, 2.2], big: [0, 1.3, 0xd8c0ff, 3.2], corner: [0, 1.4, 0xd8c0ff, 2.4] }, tone: .8, rough: .5, metal: .06 }
  },

  /* ---------- 地板上的圖案(畫在 03e 的地板畫布上,不多花繪製) ----------
     每一區:門口走到中間的路、中間的大圖騰、外圈的鑲邊、牆腳堆的東西,材質和紋樣都不一樣。
     顏色都壓得比角色和警示圈淡,打起來不會搶眼。
     path:路的做法;a 主色、b 滾邊的金屬或亮色、e 牆腳的東西;crack:要不要裂縫碎石;vent:鐵格柵 */
  FLOOR: {
    mist: { path: 'stone', a: '134,116,190', b: '206,184,128', crack: 1, vent: 1 },
    frost: { path: 'ice', a: '176,222,242', b: '224,244,255', crack: 1 },
    lava: { path: 'plate', a: '70,56,52', b: '255,138,58', crack: 1, vent: 1, al: .55 },
    shadow: { path: 'carpet', a: '104,16,42', b: '206,146,92', crack: 1, vent: 1, al: .7 },
    tide: { path: 'mosaic', a: '58,146,160', b: '232,212,156' },
    clock: { sl: .35, path: 'plate', a: '122,86,44', b: '236,192,104', vent: 1 },
    marsh: { sl: .2, path: 'plank', a: '110,80,54', b: '158,226,86', crack: 1 },
    storm: { sl: .3, dim: '30,38,66,.26', path: 'carpet', a: '40,58,118', b: '232,196,104' },
    archive: { sl: .12, path: 'carpet', a: '44,54,136', b: '226,184,98' },
    origin: { sl: .3, dim: '52,44,76,.34', path: 'mosaic', a: '206,186,140', b: '255,236,186' }
  },
  RAIN: ['255,150,176', '255,206,120', '150,232,176', '134,202,255', '198,164,255'],

  floorArt(G, g, room, R, k, th) {
    const f = this.FLOOR[th.id]; if (!f) return;
    const W = G.W, H = G.H, kind = room.kind, rr = (a, b) => a + R() * (b - a), T = Math.PI * 2, R1 = kind === 'boss' ? 7.5 : kind === 'start' ? 4.6 : 5.4, plaza = R1 + 1.1, o = { f, th, k, R, rr, g };
    if (f.dim) { g.fillStyle = `rgba(${f.dim})`; g.fillRect(0, 0, W * 2 * k, H * 2 * k); }   // 白色的地板壓暗一點,角色和預警圈才看得清楚
    g.save(); g.translate(W * k, H * k); g.lineJoin = 'round'; g.lineCap = 'butt';
    /* 1. 外圈鑲邊:一整圈寬帶,四個角有角花(戰鬥房有三種,不會每間都一樣) */
    const motif = kind === 'fight' ? ['frame', 'rings', 'frame', 'plain'][Math.floor(R() * 4)] : kind === 'boss' ? 'frame' : 'plain'; G._motif = motif;
    if (motif === 'frame') {
      const x = W - 5.2, z = H - 4.6; this.inlay(o, () => { g.beginPath(); g.rect(-x * k, -z * k, x * 2 * k, z * 2 * k); }, .62);
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => { g.save(); g.translate(a * x * k, b * z * k); g.rotate(Math.PI / 4); g.fillStyle = `rgba(${f.a},.5)`; g.strokeStyle = `rgba(${f.b},.5)`; g.lineWidth = .07 * k; g.beginPath(); g.rect(-.85 * k, -.85 * k, 1.7 * k, 1.7 * k); g.fill(); g.stroke(); g.scale(.16, .16); this.emblem(o, 5, .55); g.restore(); });
    } else if (motif === 'rings') { this.inlay(o, () => { g.beginPath(); g.arc(0, 0, (plaza + 4.6) * k, 0, T); }, .55); for (let i = 0; i < 12; i++) { const a = i / 12 * T; g.save(); g.rotate(a); g.translate((plaza + 4.6) * k, 0); g.rotate(Math.PI / 4); g.fillStyle = `rgba(${f.b},.42)`; g.fillRect(-.24 * k, -.24 * k, .48 * k, .48 * k); g.restore(); } }
    /* 2. 門口到中間的路 */
    Object.keys(room.links).forEach(d => { const [dx, dz] = ArcMaze.DIRS[d]; g.save(); g.rotate(Math.atan2(dz, dx)); this.path(o, plaza - .2, dx ? W : H); g.restore(); });
    /* 3. 中間的圖騰 */
    g.beginPath(); g.arc(0, 0, plaza * k, 0, T); g.fillStyle = `rgba(${th.dark},.42)`; g.fill(); g.fillStyle = `rgba(${f.a},.16)`; g.fill();
    this.inlay(o, () => { g.beginPath(); g.arc(0, 0, plaza * k, 0, T); }, .4);
    this.emblem(o, R1 - 1.25, f.al || .9);
    g.restore();
    /* 4. 牆腳堆的東西 */
    g.save(); g.translate(W * k, H * k); this.edges(o, W, H, th.id); g.restore();
  },

  /* 一條鑲進地板的寬帶:深溝、主色、兩邊細亮線 */
  inlay(o, path, w) {
    const { g, k, f } = o; path(); g.lineWidth = (w + .16) * k; g.strokeStyle = 'rgba(0,0,0,.42)'; g.stroke();
    g.lineWidth = w * k; g.strokeStyle = `rgba(${f.a},.5)`; g.stroke(); g.lineWidth = (w - .1) * k; g.strokeStyle = `rgba(${f.b},.3)`; g.stroke(); g.lineWidth = (w - .24) * k; g.strokeStyle = `rgba(${o.th.dark},.55)`; g.stroke();
    g.setLineDash([.34 * k, .3 * k]); g.lineWidth = Math.max(1, .1 * k); g.strokeStyle = `rgba(${f.b},.42)`; g.stroke(); g.setLineDash([]);
  },

  /* 路:從中間的圓(u0)一路鋪到牆(u1),x 軸往門口 */
  path(o, u0, u1) {
    const { g, k, f, R, rr, th } = o, L = u1 - u0, w = 3.2, t = f.path; const rect = (u, v, l, h, c) => { g.fillStyle = c; g.fillRect(u * k, v * k, l * k, h * k); };
    if (t !== 'ice') { rect(u0 - .1, -w / 2 - .16, L + .1, w + .32, 'rgba(0,0,0,.36)'); }
    if (t === 'stone') {
      for (let row = 0; row < 3; row++) { let u = u0 - (row % 2) * .5; while (u < u1) { const l = rr(.9, 1.5), a = Math.max(u, u0), b = Math.min(u + l, u1); if (b - a > .1) { rect(a + .04, -w / 2 + row * w / 3 + .04, b - a - .08, w / 3 - .08, `rgba(${f.a},${rr(.22, .36).toFixed(2)})`); rect(a + .04, -w / 2 + row * w / 3 + .04, b - a - .08, .07, `rgba(${th.light},.14)`); } u += l; } }
      for (let i = 0; i < L * 5; i++) { const s = R() < .5 ? -1 : 1; g.fillStyle = `rgba(96,140,84,${rr(.18, .4).toFixed(2)})`; g.beginPath(); g.ellipse(rr(u0, u1) * k, s * (w / 2 + rr(-.2, .2)) * k, rr(.08, .3) * k, rr(.05, .14) * k, R() * 3, 0, 6.3); g.fill(); }
    } else if (t === 'ice') {
      const gr = g.createLinearGradient(0, -w / 2 * k, 0, w / 2 * k); gr.addColorStop(0, `rgba(${f.b},.05)`); gr.addColorStop(.5, `rgba(${f.a},.34)`); gr.addColorStop(1, `rgba(${f.b},.05)`); g.fillStyle = gr; g.fillRect(u0 * k, -w / 2 * k, L * k, w * k);
      for (let i = 0; i < L * 2; i++) { const u = rr(u0, u1), v = rr(-1.2, 1.2); g.strokeStyle = `rgba(255,255,255,${rr(.1, .28).toFixed(2)})`; g.lineWidth = Math.max(1, .03 * k); g.beginPath(); g.moveTo(u * k, v * k); g.quadraticCurveTo((u + .6) * k, (v + rr(-.3, .3)) * k, (u + rr(.8, 1.8)) * k, (v + rr(-.2, .2)) * k); g.stroke(); }
      for (let u = u0; u < u1; u += .55) [-1, 1].forEach(s => this.puff(g, u * k, s * (w / 2 + rr(.1, .4)) * k, rr(.3, .62) * k, '214,232,244', .4));
    } else if (t === 'plate') {
      for (let u = u0; u < u1 - .1; u += 1.6) { const l = Math.min(1.6, u1 - u); rect(u + .04, -w / 2, l - .08, w, `rgba(${f.a},.62)`); rect(u + .04, -w / 2, l - .08, .08, `rgba(${th.light},.16)`); rect(u + .3, -w / 2 + .45, l - .6, w - .9, 'rgba(0,0,0,.2)');
        for (let q = 0; q < 5; q++) { g.strokeStyle = `rgba(${th.light},.08)`; g.lineWidth = .06 * k; g.beginPath(); g.moveTo((u + .35 + q * .2) * k, (w / 2 - .5) * k); g.lineTo((u + .35 + q * .2) * k, (-w / 2 + .5) * k); g.stroke(); }
        [[.2, .2], [l - .2, .2], [.2, w - .2], [l - .2, w - .2]].forEach(([a, b]) => { g.fillStyle = 'rgba(0,0,0,.5)'; g.beginPath(); g.arc((u + a + .03) * k, (-w / 2 + b + .04) * k, .1 * k, 0, 6.3); g.fill(); g.fillStyle = `rgba(${f.b},.6)`; g.beginPath(); g.arc((u + a) * k, (-w / 2 + b) * k, .08 * k, 0, 6.3); g.fill(); }); }
      [-1, 1].forEach(s => rect(u0, s * (w / 2 + .1) - .05, L, .1, `rgba(${f.b},.5)`));
    } else if (t === 'carpet') {
      rect(u0, -w / 2, L, w, `rgba(${f.a},.78)`); [[.16, .1, .75], [.36, .05, .55]].forEach(([i, h, a]) => [-1, 1].forEach(s => rect(u0, s * (w / 2 - i) - h / 2, L, h, `rgba(${f.b},${a})`)));
      for (let u = u0 + 1; u < u1 - .6; u += 1.9) { g.save(); g.translate(u * k, 0); g.scale(.17, .17); this.emblem(o, 5, .9); g.restore(); if (u + .95 < u1 - .4) { g.save(); g.translate((u + .95) * k, 0); g.rotate(Math.PI / 4); g.fillStyle = `rgba(${f.b},.45)`; g.fillRect(-.12 * k, -.12 * k, .24 * k, .24 * k); g.restore(); } }
      for (let i = 0; i < L * 4; i++) { g.fillStyle = `rgba(0,0,0,${rr(.04, .13).toFixed(2)})`; g.beginPath(); g.ellipse(rr(u0, u1) * k, rr(-w / 2, w / 2) * k, rr(.2, .8) * k, rr(.06, .2) * k, R() * .6, 0, 6.3); g.fill(); }
    } else if (t === 'mosaic') {
      const org = th.id === 'origin', q = .4, n = Math.round(w / q); for (let u = u0, i = 0; u < u1 - .05; u += q, i++) for (let j = 0; j < n; j++) { const wave = Math.abs(j - n / 2 + .5 - Math.sin(i * .55) * 2) < .9, edge = j === 0 || j === n - 1, c = edge ? f.b : wave ? (org ? this.RAIN[(i + j) % 5] : f.b) : f.a; rect(u + .025, -w / 2 + j * q + .025, q - .05, q - .05, `rgba(${c},${((edge ? .5 : wave ? .42 : .3) + R() * .12).toFixed(2)})`); }
    } else if (t === 'plank') {
      let u = u0; while (u < u1 - .05) { const l = Math.min(rr(.42, .6), u1 - u), e = rr(-.18, .18), v = rr(.8, 1.15); const [r1, g1, b1] = f.a.split(',').map(x => Math.round(x * v)); rect(u + .05, -w / 2 + e + .08, l - .05, w, 'rgba(0,0,0,.4)'); rect(u + .02, -w / 2 + e, l - .07, w, `rgba(${r1},${g1},${b1},.9)`); rect(u + .02, -w / 2 + e, .05, w, 'rgba(255,230,190,.12)');
        g.strokeStyle = 'rgba(30,18,10,.35)'; g.lineWidth = Math.max(1, .03 * k); for (let q = 0; q < 2; q++) { const x = u + rr(.1, l - .15); g.beginPath(); g.moveTo(x * k, (-w / 2 + e) * k); g.lineTo((x + rr(-.05, .05)) * k, (w / 2 + e) * k); g.stroke(); }
        [-1, 1].forEach(s => { g.fillStyle = 'rgba(20,12,8,.7)'; g.beginPath(); g.arc((u + l / 2) * k, (s * (w / 2 - .3) + e) * k, .05 * k, 0, 6.3); g.fill(); }); u += l; }
    }
  },
  puff(g, x, y, r, c, a) { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${c},${a})`); gr.addColorStop(.6, `rgba(${c},${a * .7})`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill(); },

  /* 每一區自己的圖騰(半徑 r 公尺,al 濃淡) */
  emblem(o, r, al) {
    const { g, k, f, th } = o, q = r * k, T = Math.PI * 2, A = (c, a) => `rgba(${c},${(a * al).toFixed(3)})`; g.save(); g.lineWidth = q * .022; g.lineJoin = 'round';
    const petal = (n, r0, r1, w, fill, st) => { for (let i = 0; i < n; i++) { g.save(); g.rotate(i / n * T); g.beginPath(); g.moveTo(r0 * q, 0); g.quadraticCurveTo((r0 + r1) / 2 * q, -w * q, r1 * q, 0); g.quadraticCurveTo((r0 + r1) / 2 * q, w * q, r0 * q, 0); g.fillStyle = typeof fill === 'function' ? fill(i) : fill; g.fill(); if (st) { g.strokeStyle = st; g.stroke(); } g.restore(); } };
    const circ = (rr, st, w) => { g.beginPath(); g.arc(0, 0, rr * q, 0, T); g.strokeStyle = st; g.lineWidth = q * (w || .022); g.stroke(); }, disc = (rr, c) => { g.beginPath(); g.arc(0, 0, rr * q, 0, T); g.fillStyle = c; g.fill(); };
    const star = (n, r0, r1, off, fill, st) => { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = off + i / n * Math.PI, d = (i % 2 ? r0 : r1) * q; i ? g.lineTo(Math.cos(a) * d, Math.sin(a) * d) : g.moveTo(Math.cos(a) * d, Math.sin(a) * d); } g.closePath(); g.fillStyle = fill; g.fill(); if (st) { g.strokeStyle = st; g.stroke(); } };
    switch (th.id) {
      case 'mist': petal(8, .3, .98, .17, A(f.a, .3), A(f.b, .45)); petal(8, .08, .42, .1, A(f.b, .22), A(f.b, .4)); g.rotate(Math.PI / 8); for (let i = 0; i < 8; i++) { g.rotate(T / 8); g.beginPath(); g.arc(.84 * q, 0, .1 * q, 0, T); g.fillStyle = A(f.a, .34); g.fill(); g.strokeStyle = A(f.b, .4); g.stroke(); } circ(.99, A(f.b, .4)); break;
      case 'frost': g.lineCap = 'round'; for (let i = 0; i < 6; i++) { g.save(); g.rotate(i * T / 6); g.strokeStyle = A(f.b, .5); g.lineWidth = q * .045; g.beginPath(); g.moveTo(0, 0); g.lineTo(q * .97, 0); [.38, .62, .82].forEach((u, j) => { const l = [.26, .22, .13][j]; [-1, 1].forEach(s => { g.moveTo(u * q, 0); g.lineTo((u + l * .6) * q, s * l * q); }); }); g.stroke(); g.restore(); } star(6, .16, .3, Math.PI / 6, A(f.a, .4), A(f.b, .5)); break;
      case 'lava': star(12, .62, .99, 0, A('30,16,10', .5), A(f.b, .4)); star(8, .3, .62, .2, A(f.b, .22), A(f.b, .5)); disc(.22, A(f.b, .4)); g.strokeStyle = A(f.b, .4); for (let i = 0; i < 12; i++) { g.save(); g.rotate(i * T / 12 + .13); g.beginPath(); g.moveTo(.66 * q, 0); g.lineTo(.8 * q, .04 * q); g.lineTo(.95 * q, -.02 * q); g.stroke(); g.restore(); } break;
      case 'shadow': for (let i = 0; i < 10; i++) { g.save(); g.rotate(i * T / 10); g.beginPath(); g.moveTo(.6 * q, -.12 * q); g.quadraticCurveTo(.95 * q, -.14 * q, .98 * q, .2 * q); g.quadraticCurveTo(.8 * q, .02 * q, .6 * q, .1 * q); g.fillStyle = A(f.a, .6); g.fill(); g.strokeStyle = A(f.b, .4); g.stroke(); g.restore(); } circ(.6, A(f.b, .4)); g.beginPath(); g.moveTo(-.5 * q, 0); g.quadraticCurveTo(0, -.46 * q, .5 * q, 0); g.quadraticCurveTo(0, .46 * q, -.5 * q, 0); g.fillStyle = A(f.a, .7); g.fill(); g.strokeStyle = A(f.b, .55); g.stroke(); disc(.17, A('255,70,120', .45)); g.fillStyle = A('10,0,6', .8); g.beginPath(); g.ellipse(0, 0, .04 * q, .16 * q, 0, 0, T); g.fill(); break;
      case 'tide': for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i - 4) * .3; g.save(); g.translate(0, .42 * q); g.rotate(a); g.beginPath(); g.moveTo(.05 * q, 0); g.lineTo(1.1 * q, -.17 * q); g.quadraticCurveTo(1.3 * q, 0, 1.1 * q, .17 * q); g.closePath(); g.fillStyle = A(i % 2 ? f.a : '244,170,160', .34); g.fill(); g.strokeStyle = A(f.b, .4); g.stroke(); g.restore(); } g.beginPath(); g.arc(0, .46 * q, .13 * q, 0, T); g.fillStyle = A('255,250,240', .5); g.fill(); circ(.99, A(f.b, .4)); break;
      case 'clock': { g.beginPath(); for (let i = 0; i < 24; i++) { const a = i / 24 * T; [[-.09, .84], [-.06, .98], [.06, .98], [.09, .84]].forEach(([d, u]) => g.lineTo(Math.cos(a + d) * u * q, Math.sin(a + d) * u * q)); } g.closePath(); g.fillStyle = A(f.a, .5); g.fill(); g.strokeStyle = A(f.b, .45); g.stroke(); disc(.72, A(th.dark, .6)); circ(.72, A(f.b, .45)); for (let i = 0; i < 12; i++) { g.save(); g.rotate(i * T / 12); g.fillStyle = A(f.b, .5); g.fillRect(.56 * q, -.02 * q * (i % 3 ? 1 : 2), .12 * q, .04 * q * (i % 3 ? 1 : 2)); g.restore(); } g.fillStyle = A(f.b, .5); g.save(); g.rotate(-1); g.fillRect(-.06 * q, -.025 * q, .5 * q, .05 * q); g.rotate(1.7); g.fillRect(-.06 * q, -.035 * q, .36 * q, .07 * q); g.restore(); disc(.07, A(f.b, .6)); break; }
      case 'marsh': for (let i = 0; i < 5; i++) { g.save(); g.rotate(i * T / 5); g.beginPath(); for (let t = 0; t <= 1.001; t += .1) { const a = t * 1.9, d = (.12 + t * .84) * q; g.lineTo(Math.cos(a) * d, Math.sin(a) * d); } g.strokeStyle = A(f.a, .7); g.lineWidth = q * .07; g.stroke(); g.strokeStyle = A(f.b, .3); g.lineWidth = q * .015; g.stroke(); g.restore(); } for (let i = 0; i < 10; i++) { g.save(); g.rotate(i * T / 10 + .2); g.translate(.8 * q, 0); g.beginPath(); g.arc(0, 0, (i % 2 ? .07 : .1) * q, 0, T); g.fillStyle = A(i % 2 ? '200,90,170' : '150,90,210', .5); g.fill(); g.fillStyle = A('255,240,220', .4); g.beginPath(); g.arc(-.02 * q, -.02 * q, .025 * q, 0, T); g.fill(); g.restore(); } break;
      case 'storm': star(8, .5, .98, 0, A(f.a, .5), A(f.b, .5)); disc(.5, A(th.dark, .45)); circ(.5, A(f.b, .5), .035); g.beginPath(); [[.1, -.42], [-.24, .04], [-.03, .04], [-.12, .42], [.26, -.1], [.05, -.1], [.28, -.42]].forEach(([x, y], i) => i ? g.lineTo(x * q, y * q) : g.moveTo(x * q, y * q)); g.closePath(); g.fillStyle = A(f.b, .55); g.fill(); break;
      case 'archive': circ(.98, A(f.b, .45), .03); circ(.74, A(f.b, .35)); g.save(); g.rotate(.5); g.scale(1, .42); circ(.98, A(f.b, .35)); g.restore(); g.save(); g.rotate(-.5); g.scale(1, .42); circ(.98, A(f.b, .35)); g.restore(); star(8, .16, .62, 0, A(f.a, .55), A(f.b, .5)); star(4, .1, .4, Math.PI / 4, A(f.b, .35)); for (let i = 0; i < 12; i++) { g.save(); g.rotate(i * T / 12); g.fillStyle = A(f.b, .5); g.beginPath(); g.arc(.86 * q, 0, .028 * q, 0, T); g.fill(); g.restore(); } break;
      default: petal(10, .34, .97, .13, i => A(this.RAIN[i % 5], .34), A(f.b, .5)); circ(.99, A(f.b, .6), .03); circ(.32, A(f.b, .6), .03); star(10, .14, .3, 0, A(f.b, .4)); for (let i = 0; i < 10; i++) { g.save(); g.rotate((i + .5) * T / 10); g.fillStyle = A(f.b, .55); g.beginPath(); g.arc(.8 * q, 0, .035 * q, 0, T); g.fill(); g.restore(); }
    }
    g.restore();
  },

  /* 牆腳:雪堆、青苔、焦灰、沙、機油、泥、雲氣 */
  edges(o, W, H, id) {
    const { g, k, rr, R } = o, spot = (f) => { for (let i = 0; i < 130; i++) { const s = R(), t = R() * 2 - 1, d = Math.pow(R(), 1.8) * 2.6 + .1; s < .3 ? f(t * W, -H + d) : s < .6 ? f(t * W, H - d) : s < .8 ? f(-W + d, t * H) : f(W - d, t * H); } };
    const ell = (x, z, a, b, c, al) => { g.fillStyle = `rgba(${c},${al.toFixed(2)})`; g.beginPath(); g.ellipse(x * k, z * k, a * k, b * k, R() * 3, 0, 6.3); g.fill(); };
    if (id === 'frost') spot((x, z) => this.puff(g, x * k, z * k, rr(.6, 1.5) * k, '206,226,240', rr(.2, .42)));
    else if (id === 'mist') spot((x, z) => { for (let i = 0; i < 4; i++) ell(x + rr(-.4, .4), z + rr(-.4, .4), rr(.08, .3), rr(.05, .16), R() < .5 ? '84,124,78' : '110,96,150', rr(.14, .34)); });
    else if (id === 'lava') spot((x, z) => ell(x, z, rr(.2, .9), rr(.15, .5), '12,7,5', rr(.2, .45)));
    else if (id === 'shadow') spot((x, z) => ell(x, z, rr(.2, .8), rr(.1, .4), R() < .7 ? '18,2,10' : '120,14,44', rr(.18, .4)));
    else if (id === 'tide') spot((x, z) => { this.puff(g, x * k, z * k, rr(.4, 1.1) * k, '218,200,150', rr(.14, .3)); if (R() < .3) ell(x, z, .09, .07, R() < .5 ? '255,190,180' : '255,250,235', .7); });
    else if (id === 'clock') spot((x, z) => { if (R() < .5) this.puff(g, x * k, z * k, rr(.3, .8) * k, '14,9,4', rr(.25, .45)); else if (R() < .35) { g.save(); g.translate(x * k, z * k); g.scale(.05, .05); this.emblem(o, 5, 1.2); g.restore(); } });
    else if (id === 'marsh') spot((x, z) => { this.puff(g, x * k, z * k, rr(.5, 1.3) * k, R() < .6 ? '46,60,30' : '40,24,52', rr(.25, .5)); if (R() < .4) ell(x, z, .08, .08, '184,255,106', .55); });
    else if (id === 'storm') spot((x, z) => this.puff(g, x * k, z * k, rr(.7, 1.7) * k, '226,234,248', rr(.12, .28)));
    else if (id === 'archive') spot((x, z) => { if (R() < .3) { g.save(); g.translate(x * k, z * k); g.rotate(R() * 6); g.fillStyle = 'rgba(236,222,186,.55)'; g.fillRect(-.16 * k, -.22 * k, .32 * k, .44 * k); g.fillStyle = 'rgba(70,54,40,.4)'; for (let i = 0; i < 4; i++) g.fillRect(-.11 * k, (-.15 + i * .09) * k, .22 * k, .03 * k); g.restore(); } });
    else spot((x, z) => this.puff(g, x * k, z * k, rr(.5, 1.3) * k, this.RAIN[Math.floor(R() * 5)], rr(.06, .15)));
  },

  /* ---------- 載入 ---------- */
  load(id) {
    if (this._p[id]) return this._p[id];
    if (typeof PetRoom === 'undefined' || !PetRoom.loadJs || !(this.CFG[id] || id === 'common')) return Promise.resolve(null);
    return this._p[id] = PetRoom.loadJs(`${ART_BASE}arcade3d/region-${id}.js`).then(ok => {
      const d = window.ARC_REGION_DATA && window.ARC_REGION_DATA[id];
      if (!d) return null;
      const bin = atob(d.b), u8 = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      const kit = {};
      Object.keys(d.m).forEach(k => {
        const [off, n, ni, q, nB, tB] = d.m[k], P = new Int16Array(u8.buffer, off, n * 3), pos = new Float32Array(n * 3);
        let r = 0;
        for (let i = 0; i < n * 3; i++) pos[i] = P[i] * q;
        for (let i = 0; i < n; i++) r = Math.max(r, Math.hypot(pos[i * 3], pos[i * 3 + 2]));
        const idx = new Uint16Array(u8.buffer, off + n * 6, ni), a = new DataView(u8.buffer, off + n * 6 + ni * 2, n * 8);
        const nrm = new Float32Array(n * 3), col = new Uint8Array(n * 4), gl = new Uint8Array(n), sm = new Uint8Array(n);
        for (let i = 0; i < n; i++) {
          for (let j = 0; j < 3; j++) { nrm[i * 3 + j] = a.getInt8(i * 8 + j) / 127; col[i * 4 + j] = a.getUint8(i * 8 + 3 + j); }
          gl[i] = a.getUint8(i * 8 + 6); const w = a.getUint8(i * 8 + 7); col[i * 4 + 3] = (w & 127) * 2; sm[i] = w > 127 ? 1 : 0;   // 最後一格:擺動 + 要不要平滑
        }
        kit[k] = { n, ni, nB, tB, pos, idx, nrm, col, gl, sm, r };
      });
      delete window.ARC_REGION_DATA[id];   // 解開之後原本那一大串字就不用留著
      this._kit[id] = (id === 'common' ? kit.shop && kit.camp : kit.wall && kit.door && kit.pillar) ? kit : null;
      return this._kit[id];
    }).catch(e => { console.warn('地區模型載入失敗,用程式畫的', id, e); return null; });
  },

  /* 這一層用得到的模型;還沒載好回 null(先用舊的畫,載好會自己重蓋一次) */
  of(G) {
    if (this.off || !G.theme) return null;
    return this._kit[G.theme.id] || null;
  },
  /* 一層開始:去載這一區的;載好時人已經在房間裡就重蓋(柱子位置是房間種子決定的,重蓋一模一樣) */
  prepare(G) {
    const id = G.theme && G.theme.id;
    /* 這一區最後一層:先把下一區的載好,換區時不用等 */
    if (!this.off && G.floor % 10 === 0 && G.region) { const nx = ArcRoomDecor.THEMES[G.region(G.floor + 1)]; if (nx) this.load(nx.id); }
    if (!this.off) this.load('common');   // 商店、事件、營火的模型,每一區共用
    if (this.off || !id || !this.CFG[id] || this._kit[id]) return;
    this.load(id).then(k => { if (k && !this.off && G.theme && G.theme.id === id && G.roomGrp && G.room && G.phase !== 'move') G.buildRoom(); });
  },

  /* ---------- 蓋一間房 ---------- */
  hex(n) { return new THREE.Color(n).convertSRGBToLinear(); },
  put(list, m, x, y, z, ry, s, o) { list.push(Object.assign({ m, x, y, z, ry: ry || 0, s: typeof s === 'number' ? [s, s, s] : s || [1, 1, 1] }, o || {})); },

  /* 牆與門:segs 跟 03c 算的一模一樣 {w, d, x, z} */
  walls(G, kit, segs, R) {
    const L = G._regItems = [], cfg = this.CFG[G.theme.id], W = G.W, H = G.H, tier = G.gfx, lights = G._regLights = [];
    segs.forEach(s => {
      const alongX = s.w > s.d, len = alongX ? s.w : s.d; if (len < 0.1) return;
      const south = alongX && s.z > 0, ry = alongX ? (south ? Math.PI : 0) : (s.x < 0 ? Math.PI / 2 : -Math.PI / 2);
      const n = Math.max(1, Math.round(len / 4)), step = len / n;
      const at = u => alongX ? [s.x + u, s.z] : [s.x, s.z + u];
      for (let i = 0; i < n; i++) {
        const [x, z] = at(-len / 2 + step * (i + 0.5));
        const wk = south ? 'low' : R() < 0.42 ? 'wallB' : 'wall';
        this.put(L, wk, x, 0, z, ry, [step / 4 * 1.002, 1, 1]);
        if (cfg.lamps[wk]) this.lamp(lights, x, z, ry, cfg.lamps[wk]);
        if (i) { const [a, b] = at(-len / 2 + step * i); this.put(L, 'post', a, 0, b, ry, south ? [.8, .42, .8] : [1, 1, 1]); if (!south && cfg.lamps.post && i % 2) this.lamp(lights, a, b, ry, cfg.lamps.post); }
        /* 壁燈:一段牆隔一段一盞,掛在牆面上(靠鏡頭那一面的矮牆不掛) */
        if (!south && tier !== 'low' && i % 2 === (n > 6 ? 1 : 0)) {
          const nx = Math.sin(ry), nz = Math.cos(ry), px = x + nx * .45, pz = z + nz * .45;
          this.put(L, 'torch', px, 1.75, pz, ry, 1);
          lights.push({ x: px + nx * .35, y: 1.75, z: pz + nz * .35, r: 4.6, c: this.hex(cfg.light), a: 1, torch: true });
        }
      }
    });
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => this.put(L, 'corner', a * (W + .35), 0, b * (H + .35), b < 0 ? (a < 0 ? .8 : -.8) : 0, b > 0 ? [.85, .4, .85] : [1, 1, 1]));
    if (cfg.lamps.corner) [-1, 1].forEach(a => this.lamp(lights, a * (W - .5), -H + .5, 0, cfg.lamps.corner));
    return L;
  },
  lamp(lights, x, z, ry, d) { lights.push({ x: x + Math.sin(ry) * d[0], y: d[1], z: z + Math.cos(ry) * d[0], r: d[3], c: this.hex(d[2]), a: .8 }); },

  door(G, dir, pos, color) {
    const horiz = dir === 'n' || dir === 's', ry = dir === 'n' ? 0 : dir === 's' ? Math.PI : dir === 'w' ? Math.PI / 2 : -Math.PI / 2;
    this.put(G._regDoors = G._regDoors || [], 'door', horiz ? 0 : pos, 0, horiz ? pos : 0, ry, dir === 's' ? [1, .82, 1] : [1, 1, 1]);
    G._regDoorL = G._regDoorL || [];
    [-1, 1].forEach(s => { const ox = s * 2.6, oz = .9, c = Math.cos(ry), n = Math.sin(ry); G._regDoorL.push({ x: (horiz ? 0 : pos) + ox * c + oz * n, y: 2.2, z: (horiz ? pos : 0) - ox * n + oz * c, r: 3.6, c: this.hex(color), a: .75 }); });
  },

  /* 柱子、擺設、遠景,然後全部併起來 */
  finish(G, grp, room, art) {
    const kit = this.of(G), th = G.theme, cfg = this.CFG[th.id], tier = G.gfx, W = G.W, H = G.H, L = G._regItems.concat(G._regDoors || []), lights = G._regLights.concat(G._regDoorL || []);
    G._regDoors = G._regDoorL = null;
    const R = ArcMaze.rng((G.maze.seed | 0) + room.id * 15485863 + 99), rr = (a, b) => a + R() * (b - a), hexRgb = n => [(n >> 16) & 255, (n >> 8) & 255, n & 255].join(',');
    const doors = Object.keys(room.links).map(d => { const [dx, dz] = ArcMaze.DIRS[d]; return { x: dx * W, z: dz * H }; }), list = [];
    const ps = (G.pillars || []).filter(p => !p.prop);
    ps.forEach(p => { const D = p.r * 2, broken = R() < 0.3; this.put(L, broken ? 'pillarB' : 'pillar', p.x, 0, p.z, R() * 6.28, [D, p.r > 1 ? 1.08 : .92, D]); if (cfg.lamps[broken ? 'pillarB' : 'pillar']) this.lamp(lights, p.x, p.z, R() * 6, cfg.lamps[broken ? 'pillarB' : 'pillar']); });
    /* 一圈光:看得出這根會擋路(跟以前一樣) */
    if (ps.length) { const T = THREE, m = ArcRoomArt.inst(art, new T.TorusGeometry(.6, .025, 5, 28), art.mats.glowAdd(G.band.glow, .5), ps.map(p => ({ x: p.x, y: .5, z: p.z, sx: p.r * 2, sy: p.r * 2, sz: 1, rx: Math.PI / 2 })), false); if (m) { m.frustumCulled = false; m.userData.arc = 'pillar'; grp.add(m); } }
    const ok = (x, z, r) => !doors.some(d => Math.hypot(d.x - x, d.z - z) < 6) && !(G.pillars || []).some(p => Math.hypot(p.x - x, p.z - z) < p.r + r + 0.6) && !list.some(q => Math.hypot(q.x - x, q.z - z) < q.r + r + 0.25);
    const face = (x, z) => Math.abs(x) / W > Math.abs(z) / H ? (x < 0 ? Math.PI / 2 : -Math.PI / 2) : z < 0 ? 0 : Math.PI;
    const place = (kind, x, z, r, s, y) => {
      if (!kit[kind]) return; const ry = face(x, z) + rr(-.25, .25); list.push({ x, z, r }); this.put(L, kind, x, 0, z, ry, y ? [s, s * y, s] : s); G._decorShadows.push({ x, z, r: r * 1.5, a: .5 });
      const lp = cfg.lamps[kind]; if (lp) { this.lamp(lights, x, z, ry, lp); G._decorLights.push({ x, z, r: lp[3] * 1.15, rgb: hexRgb(lp[2]), a: .17 }); }
    };
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { const x = a * (W - 1.7), z = b * (H - 1.7); if (ok(x, z, 1.2)) place('big', x, z, 1.2, b > 0 ? .8 : 1.15, b > 0 ? .6 : 0); });
    if (tier !== 'low') {
      /* 遠處那面牆中段再放一兩座大的 */
      for (let i = 0; i < 6 && list.length < 6; i++) { const x = rr(-W + 6, W - 6), z = -H + 1.1; if (ok(x, z, 1.6)) place('big', x, z, 1.2, rr(.8, 1)); }
      const want = tier === 'high' ? 26 : 16;
      for (let i = 0; i < want * 8 && list.length < want + 4; i++) {
        const side = Math.floor(R() * 5), inset = rr(.6, 1.15), x = side < 3 ? rr(-W + 2.6, W - 2.6) : side === 3 ? -W + inset : W - inset, z = side < 2 ? -H + inset : side === 2 ? H - inset : rr(-H + 2.6, H - 2.6);
        const pool = side === 2 ? cfg.low : cfg.props, kind = pool[Math.floor(R() * pool.length)];
        if (ok(x, z, .85)) place(kind, x, z, .85, rr(.9, 1.15));
      }
    }
    /* 牆外的遠景:三面(靠鏡頭那一面看不到) */
    const outside = [];
    if (tier !== 'low') {
      const n = tier === 'high' ? 15 : 8;
      for (let i = 0; i < n; i++) { const s = i % 5 < 3 ? 0 : i % 5 === 3 ? 1 : 2, u = ((i * .618) % 1) * 2 - 1, d = rr(2.6, 6.5), o1 = R() < .55 && kit.out1; this.put(outside, o1 ? 'out1' : 'out2', s === 0 ? u * W : (s === 1 ? -1 : 1) * (W + d), -.5, s === 0 ? -H - d : u * H * .8, s === 0 ? rr(-.3, .3) : s === 1 ? Math.PI / 2 : -Math.PI / 2, rr(.75, 1.15)); }
    }
    G._regLights.forEach(l => { if (l.torch) G._decorLights.push({ x: l.x, z: l.z, r: 4.4, rgb: hexRgb(cfg.light), a: .16 }); });
    this.merge(G, grp, L, lights, tier === 'high', 'room'); if (outside.length) this.merge(G, grp, outside, [], false, 'out');
    if (tier !== 'low') { this.sea(G, grp, cfg); this.halos(G, grp, art, lights); }
    G._regItems = G._regLights = null;
  },

  /* 燈的光暈:全部一個 Points */
  halos(G, grp, art, lights) {
    const T = THREE, ls = lights.filter(l => l.torch); if (!ls.length || !art.glowTex) return;
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(ls.flatMap(l => [l.x, l.y, l.z]), 3));
    const m = new T.PointsMaterial({ map: art.glowTex, color: this.CFG[G.theme.id].light, size: 1.9, transparent: true, opacity: .6, depthWrite: false, blending: T.AdditiveBlending });
    const p = new T.Points(g, m); p.frustumCulled = false; grp.add(p); art.anim.push(t => { m.opacity = .55 + Math.sin(t * 5) * .05 + Math.sin(t * 11.3) * .03; });
  },

  /* 併網格:照位置切成一塊一塊,看不到的那幾塊不畫 */
  merge(G, grp, items, lights, shadow, tag, kit) {
    const T = THREE, cells = {}, full = G.gfx === 'high' && tag !== 'out', NV = g => full ? g.n : g.nB, NI = g => full ? g.ni : g.tB; kit = kit || this.of(G);   // 中、低畫質不畫 20 公分以下的小零件
    items.forEach(it => { if (!kit[it.m]) return; const k = Math.floor((it.x + 45) / (full ? 12 : 9)) + '_' + (it.z < -G.H + 3 ? 'n' : it.z > G.H - 3 ? 's' : 'm'); (cells[k] = cells[k] || []).push(it); });
    const mat = this.mat(G, tag);
    Object.values(cells).forEach(arr => {
      let nv = 0, ni = 0; arr.forEach(it => { nv += NV(kit[it.m]); ni += NI(kit[it.m]); });
      const pos = new Float32Array(nv * 3), aC = new Uint8Array(nv * 4), aL = new Uint8Array(nv * 4), aN = new Int8Array(nv * 4), idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let v = 0, q = 0;
      arr.forEach(it => {
        const g = kit[it.m], c = Math.cos(it.ry), s = Math.sin(it.ry), [sx, sy, sz] = it.s, rad = g.r * Math.max(sx, sz), near = lights.filter(l => Math.hypot(l.x - it.x, l.z - it.z) < l.r + rad);
        for (let i = 0; i < NV(g); i++) {
          const x = g.pos[i * 3] * sx, y = g.pos[i * 3 + 1] * sy, z = g.pos[i * 3 + 2] * sz, X = it.x + x * c + z * s, Y = it.y + y, Z = it.z - x * s + z * c, k = (v + i) * 4;
          pos[(v + i) * 3] = X; pos[(v + i) * 3 + 1] = Y; pos[(v + i) * 3 + 2] = Z;
          aC[k] = g.col[i * 4]; aC[k + 1] = g.col[i * 4 + 1]; aC[k + 2] = g.col[i * 4 + 2]; aC[k + 3] = g.col[i * 4 + 3]; aL[k + 3] = g.gl[i];
          const nx = g.nrm[i * 3], ny = g.nrm[i * 3 + 1], nz = g.nrm[i * 3 + 2], NX = nx * c + nz * s, NZ = -nx * s + nz * c;
          if (g.sm[i]) { aN[k] = NX * 127; aN[k + 1] = ny * 127; aN[k + 2] = NZ * 127; aN[k + 3] = 127; }
          if (!near.length) continue;
          let lr = 0, lg = 0, lb = 0;
          for (const l of near) {
            const dx = l.x - X, dy = l.y - Y, dz = l.z - Z, d = Math.sqrt(dx * dx + dy * dy + dz * dz) + .001; if (d > l.r) continue;
            const f = 1 - d / l.r, w = f * f * Math.max(0, .25 + .75 * (dx * NX + dy * ny + dz * NZ) / d) * l.a; lr += l.c.r * w; lg += l.c.g * w; lb += l.c.b * w;
          }
          aL[k] = Math.min(255, lr * 255); aL[k + 1] = Math.min(255, lg * 255); aL[k + 2] = Math.min(255, lb * 255);
        }
        const n1 = NV(g), i1 = NI(g); for (let i = 0; i < i1; i++) idx[q + i] = g.idx[i] + v;
        v += n1; q += i1;
      });
      const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('aC', new T.BufferAttribute(aC, 4, true)); geo.setAttribute('aL', new T.BufferAttribute(aL, 4, true)); geo.setAttribute('aN', new T.BufferAttribute(aN, 4, true)); geo.setIndex(new T.BufferAttribute(idx, 1)); geo.computeBoundingSphere();
      const m = new T.Mesh(geo, mat); m.castShadow = shadow; m.receiveShadow = shadow; m.userData.arc = tag === 'out' ? 'outside' : 'region'; m.matrixAutoUpdate = false; grp.add(m);
    });
  },

  /* 材質:頂點自己帶顏色、發光、擺動、烘好的光。石紋照面的方向貼(不用貼圖座標) */
  mat(G, tag) {
    const T = THREE, cfg = tag === 'prop' ? { rough: .72, metal: .06 } : this.CFG[G.theme.id], grit = tag === 'out' || G.gfx !== 'high' ? null : ArcRoomDecor.grit(G), u = { uRT: G._regT = G._regT || { value: 0 }, uRF: G._regF = G._regF || { value: 1 }, uGrit: { value: grit } };
    /* 低、中畫質用比較省的打光(沒有反光);高畫質才算冰面、黃銅的反光 */
    const c0 = new T.Color(1, 1, 1).multiplyScalar(cfg.tone || 1), lite = G.gfx !== 'high' || tag === 'out', m = lite ? new T.MeshLambertMaterial({ color: c0, flatShading: true }) : new T.MeshStandardMaterial({ color: c0, roughness: cfg.rough, metalness: cfg.metal, flatShading: true });
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, u);
      sh.vertexShader = 'attribute vec4 aC; attribute vec4 aL; attribute vec4 aN; varying vec3 vRC; varying vec4 vRL; varying vec4 vRN; varying vec3 vRP; uniform float uRT;\n' + sh.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nvRC = aC.rgb * aC.rgb; vRL = aL; vRP = position; vRN = vec4(normalMatrix * aN.xyz, aN.w);\ntransformed.xz += aC.a * 0.16 * vec2(sin(uRT * 1.3 + position.x * 0.9 + position.y * 1.7), cos(uRT * 1.1 + position.z * 0.9 + position.y));');
      sh.fragmentShader = 'varying vec3 vRC; varying vec4 vRL; varying vec4 vRN; varying vec3 vRP; uniform float uRF;' + (grit ? ' uniform sampler2D uGrit;' : '') + '\n' + sh.fragmentShader
        .replace('#include <color_fragment>', 'vec3 rC = clamp(vRC, 0.0, 1.0); vec4 rL = clamp(vRL, 0.0, 1.0);\n' + (grit ? 'vec3 rN = abs(cross(dFdx(vRP), dFdy(vRP))); vec2 rU = rN.y > max(rN.x, rN.z) ? vRP.xz : rN.x > rN.z ? vRP.zy : vRP.xy; rC *= mix(texture2D(uGrit, rU * 0.35).rgb * 1.25, vec3(1.0), rL.a);\n' : '') + 'diffuseColor.rgb *= rC;')
        .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nif (vRN.w > 0.5) { normal = normalize(vRN.xyz); geometryNormal = normal; }')   // 雲、雪、菇傘、珠子是圓的
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += rC * (rL.rgb * 2.6 * uRF + rL.a * 1.25);')
        .replace('#include <output_fragment>', 'if (!(outgoingLight.x + outgoingLight.y + outgoingLight.z < 1e4)) outgoingLight = rC * 0.4; outgoingLight = max(outgoingLight, rC * 0.04);\n#include <output_fragment>');   // 極細的三角形邊邊,內插會跑出範圍(負的、壞值),變成黑點
    };
    m.customProgramCacheKey = () => 'arcRegion' + (grit ? 'G' : '') + (lite ? 'L' : '');
    return m;
  },

  /* 牆外那一片:雲海、雪原、岩漿海、水、毒沼、星空。只畫房間外面那一圈 */
  sea(G, grp, cfg) {
    const T = THREE, W = G.W + .5, H = G.H + .5, A = W + 26, B = H + 22, sh = new T.Shape([new T.Vector2(-A, -B), new T.Vector2(A, -B), new T.Vector2(A, B), new T.Vector2(-A, B)]);
    sh.holes.push(new T.Path([new T.Vector2(-W, -H), new T.Vector2(-W, H), new T.Vector2(W, H), new T.Vector2(W, -H)]));
    const n = this.noise(), c = cfg.sea, m = new T.Mesh(new T.ShapeGeometry(sh), new T.ShaderMaterial({ fog: false,
      uniforms: { uT: G._regT = G._regT || { value: 0 }, uN: { value: n }, a: { value: this.hex(c[0]) }, b: { value: this.hex(c[1]) }, c: { value: this.hex(c[2]) }, uM: { value: c[3] }, uBox: { value: new T.Vector2(W, H) } },
      vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: [
        'uniform float uT, uM; uniform sampler2D uN; uniform vec3 a, b, c; uniform vec2 uBox; varying vec2 vP;',
        'float hs(vec2 p){ return fract(sin(dot(p, vec2(12.99, 78.23))) * 43758.5); }',
        'void main(){',
        '  vec2 q = vP * 0.021; float n1 = texture2D(uN, q + vec2(uT * 0.004, uT * 0.002)).r, n2 = texture2D(uN, q * 2.7 + n1 * 0.25 - vec2(uT * 0.006, 0.0)).r, n = n1 * 0.62 + n2 * 0.38; vec3 o;',
        '  if (uM < 0.5) o = mix(a, mix(b, c, smoothstep(0.55, 0.85, n)), smoothstep(0.3, 0.65, n));',                                   // 霧、雲
        '  else if (uM < 1.5) { float r = texture2D(uN, q * 1.3).r * 0.6 + texture2D(uN, q * 4.1).r * 0.4; o = mix(b, c, smoothstep(0.3, 0.62, r)); o = mix(o, a, smoothstep(0.62, 0.7, texture2D(uN, q * 0.8 + 0.3).r) * 0.6); }',   // 雪原、結冰的裂谷(不動)
        '  else if (uM < 2.5) { float k = abs(n - 0.5) * 2.0; o = mix(c, b, smoothstep(0.02, 0.16, k)); o = mix(o, a, smoothstep(0.14, 0.34, k)); }',      // 岩漿:一塊一塊黑殼,縫裡亮
        '  else if (uM < 3.5) { float k = 1.0 - abs(n1 - n2) * 5.0; o = mix(a, b, smoothstep(0.2, 0.8, n)) + c * pow(clamp(k, 0.0, 1.0), 6.0) * 0.5; }',      // 水:網狀的光
        '  else { o = mix(a, b, smoothstep(0.35, 0.8, n)); vec2 g = floor(vP * 2.2), f = fract(vP * 2.2) - 0.5; float h = hs(g), r = length(f - (vec2(hs(g + 3.1), hs(g + 7.7)) - 0.5) * 0.6); o += c * step(0.86, h) * smoothstep(0.16, 0.0, r) * (0.65 + 0.35 * sin(uT * 0.8 + h * 60.0)); }',   // 星空
        '  vec2 e = abs(vP) - uBox; float d = max(e.x, e.y); o *= mix(1.0, 0.45, smoothstep(5.0, 20.0, d)) * mix(0.55, 1.0, smoothstep(0.0, 2.2, d));',
        '  gl_FragColor = vec4(o, 1.0);', '  #include <encodings_fragment>', '}'].join('\n') }));
    m.rotation.x = -Math.PI / 2; m.position.y = -.5; m.userData.arc = 'outside'; m.frustumCulled = false; grp.add(m);
  },
  noise() {
    if (this._noise) return this._noise;
    const N = 128, C = 16, R = ArcMaze.rng(211), g = []; for (let i = 0; i < C * C; i++) g.push(R());
    const g2 = []; for (let i = 0; i < 32 * 32; i++) g2.push(R());
    const cv = document.createElement('canvas'); cv.width = cv.height = N; const cx = cv.getContext('2d'), im = cx.createImageData(N, N), sm = f => f * f * (3 - 2 * f);
    const at = (G, c, x, y) => { const fx = x / N * c, fy = y / N * c, ix = Math.floor(fx), iy = Math.floor(fy), u = sm(fx - ix), w = sm(fy - iy), v = (i, j) => G[((j + c) % c) * c + (i + c) % c]; return (v(ix, iy) * (1 - u) + v(ix + 1, iy) * u) * (1 - w) + (v(ix, iy + 1) * (1 - u) + v(ix + 1, iy + 1) * u) * w; };
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const v = at(g, C, x, y) * .7 + at(g2, 32, x, y) * .3, k = (y * N + x) * 4; im.data[k] = im.data[k + 1] = im.data[k + 2] = v * 255; im.data[k + 3] = 255; }
    cx.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.userData.shared = true; return this._noise = t;
  },
  /* ---------- 商店(四種)、事件祭壇、營地 ----------
     佔地、碰撞、碰到才打開的規則都跟以前一樣;g 是 03c 放大過的那個群組 */
  special(G, g, kind, used, col, art) {
    const kit = this.off ? null : this._kit.common; if (!kit) return false;
    const T = THREE, st = G._propShop || 'normal', tier = G.gfx, name = kind === 'shop' ? { heart: 'shopHeart', forge: 'shopForge', trade: 'shopTrade', bless: 'shopBless' }[st] || 'shop' : kind === 'event' ? 'event' : 'camp', H3 = h => this.hex(h);
    const lights = used ? [] : kind === 'camp' ? [{ x: 0, y: .7, z: 0, r: 4.6, c: H3(0xff9a40), a: 1.3 }] : kind === 'event' ? [{ x: 0, y: 2.0, z: 0, r: 3.4, c: H3(col), a: 1.1 }] : [{ x: -1.28, y: 2.0, z: .9, r: 2.6, c: H3(0xffc070), a: 1 }, { x: 1.28, y: 2.0, z: .9, r: 2.6, c: H3(0xffc070), a: 1 }];
    if (kind === 'shop' && !used && st === 'forge') lights.push({ x: 2.45, y: .5, z: 1.1, r: 2.4, c: H3(0xff7a2a), a: 1.2 });
    if (kind === 'shop' && !used && st === 'bless') lights.push({ x: 2.5, y: 1, z: .2, r: 2.2, c: H3(0x7ad0ff), a: 1 });
    this.merge(G, g, [{ m: name, x: 0, y: 0, z: 0, ry: 0, s: [1, 1, 1] }], lights, tier === 'high', 'prop', kit);
    const glow = (x, y, z, s, c, o) => { const sp = new T.Sprite(G.glowMat(c, o)); sp.scale.setScalar(s); sp.position.set(x, y, z); g.add(sp); return sp; }, L = G._specialLights = [], rgb = n => [(n >> 16) & 255, (n >> 8) & 255, n & 255].join(',');
    if (kind === 'camp') {
      if (used) return true;
      const m = new T.Mesh(this.flameGeo(), new T.ShaderMaterial({ uniforms: { uT: G._regT = G._regT || { value: 0 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
        vertexShader: 'attribute float aP; uniform float uT; varying vec2 vU; varying float vP; void main(){ vU = uv; vP = aP; vec3 p = position; float h = uv.y; p.x += sin(uT * 6.0 + aP * 5.0 + h * 4.0) * 0.10 * h; p.z += cos(uT * 5.0 + aP * 7.0 + h * 3.0) * 0.08 * h; p.y *= 0.92 + 0.10 * sin(uT * 7.0 + aP * 9.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }',
        fragmentShader: 'uniform float uT; varying vec2 vU; varying float vP; void main(){ float x = abs(vU.x * 2.0 - 1.0), y = vU.y; float n = sin(vU.x * 9.0 + vP * 11.0 - uT * 3.0 + sin(y * 9.0 - uT * 6.0) * 1.4) * 0.5 + 0.5; float w = (1.0 - y) * (0.55 + 0.45 * smoothstep(0.0, 0.18, y)); float d = smoothstep(w, w * 0.25, x + n * 0.22 * y); vec3 c = mix(vec3(1.0, 0.24, 0.04), vec3(1.0, 0.72, 0.22), smoothstep(0.25, 1.0, d) * (1.0 - y * 0.6)); c = mix(c, vec3(1.0, 0.95, 0.72), smoothstep(0.75, 1.0, d) * (1.0 - smoothstep(0.1, 0.5, y))); gl_FragColor = vec4(c, d * 0.95 * (1.0 - smoothstep(0.7, 1.0, y))); }' }));
      m.frustumCulled = false; g.add(m); const gl = glow(0, .9, 0, 3.0, 0xff9a3a, .6); art.anim.push(t => { gl.material.opacity = .5 + Math.sin(t * 9) * .05 + Math.sin(t * 21) * .03; this.tick(G, t); });
      this.sparks(G, g, art, 0xffa040, tier === 'high' ? 40 : tier === 'mid' ? 20 : 0, .35, 3); L.push({ x: 0, z: 0, r: 7, rgb: '255,150,60', a: .3 });
    } else if (kind === 'shop') {
      const cs = { heart: [0xff5a7a, 0xff8aa0, 0xff5a7a], forge: [0xc8d0dc, 0xffb050, 0xc8d0dc], trade: [0x7ae8b0, 0xffd060, 0x7ae8b0], bless: [0x8fd8ff, 0xffffff, 0x8fd8ff] }[st] || [0xffd060, 0x8fe8ff, 0xff8aa0];
      const items = cs.map((c, i) => { const m = new T.Mesh(new T.OctahedronGeometry(.17, 0), new T.MeshStandardMaterial({ color: c, emissive: used ? 0 : c, emissiveIntensity: .45, roughness: .25, flatShading: true })); m.scale.y = 1.35; m.position.set(-.9 + i * .9, 1.28, .1); m.castShadow = tier === 'high'; g.add(m); return m; });
      art.anim.push(t => items.forEach((m, i) => { m.rotation.y = t * 1.2 + i; m.position.y = 1.28 + Math.sin(t * 2 + i) * .05; }));
      if (!used) [-1.28, 1.28].forEach(x => glow(x, 2.0, .7, 1.2, 0xffc070, .7)); L.push({ x: 0, z: .8, r: 5, rgb: '255,200,120', a: used ? .06 : .22 });
      if (st === 'forge' && !used) { glow(2.45, .55, .75, 1.6, 0xff8a3a, .6); L.push({ x: 2.4, z: 1.0, r: 3, rgb: '255,140,60', a: .2 }); } if (st === 'bless' && !used) { glow(2.5, 1.0, .3, 1.5, 0x8fd8ff, .5); L.push({ x: 2.5, z: .4, r: 3, rgb: '140,210,255', a: .18 }); }
    } else {
      /* 祭壇上方:一顆慢慢轉的大水晶、兩圈符文環、四顆小石頭繞著飛 */
      const o = used ? .25 : 1, C = new T.Color(col), core = new T.Mesh(new T.OctahedronGeometry(.36, 0), new T.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: used ? .08 : .55, roughness: .2, flatShading: true })); core.scale.set(1, 1.7, 1); core.position.y = 2.0; core.castShadow = tier === 'high'; g.add(core);
      const ringM = new T.MeshBasicMaterial({ color: C, transparent: true, opacity: .75 * o, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide }), rt = ArcRoomArt.runeRingTex(art); if (rt) ringM.map = rt;
      const rings = [[.95, 1.62], [.7, 2.42]].map(([r, y]) => { const m = new T.Mesh(new T.PlaneGeometry(r * 2, r * 2), ringM); m.rotation.x = -Math.PI / 2; m.position.y = y; g.add(m); return m; });
      const orb = new T.Group(); orb.position.y = 2.0; g.add(orb); for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283, m = new T.Mesh(new T.BoxGeometry(.13, .26, .07), new T.MeshStandardMaterial({ color: 0x1c1826, emissive: col, emissiveIntensity: .9 * o, flatShading: true })); m.position.set(Math.cos(a) * .92, 0, Math.sin(a) * .92); orb.add(m); }
      art.anim.push(t => { core.rotation.y = t * .7; core.position.y = 2.0 + Math.sin(t * 1.3) * .08; rings[0].rotation.z = t * .3; rings[1].rotation.z = -t * .4; orb.rotation.y = t * .6; orb.children.forEach((m, i) => { m.position.y = Math.sin(t * 1.5 + i * 1.7) * .22; m.rotation.y = -t; }); });
      if (!used) { glow(0, 2.0, 0, 2.4, col, .5); this.sparks(G, g, art, col, tier === 'high' ? 24 : tier === 'mid' ? 12 : 0, .9, 2.6); } L.push({ x: 0, z: 0, r: 4.8, rgb: rgb(col), a: used ? .06 : .2 });
    }
    return true;
  },
  /* 火焰:五片會搖的火舌(一次畫完) */
  flameGeo() {
    const pos = [], uv = [], ap = [], q = (a, w, h, ph) => { const c = Math.cos(a) * w, s = Math.sin(a) * w, P = [[-c, -s, 0, 0], [c, s, 1, 0], [c, s, 1, 1], [-c, -s, 0, 1]]; [0, 1, 2, 0, 2, 3].forEach(i => { pos.push(P[i][0], .12 + P[i][3] * h, P[i][1]); uv.push(P[i][2], P[i][3]); ap.push(ph); }); };
    [[0, .52, 1.45, 0], [1.05, .5, 1.3, 1], [2.1, .5, 1.38, 2], [.5, .3, .95, 3], [1.6, .3, 1.0, 4]].forEach(x => q(...x)); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aP', new THREE.Float32BufferAttribute(ap, 1)); return g;
  },
  sparks(G, g, art, c, n, r, h) {
    if (!n) return; const T = THREE, arr = new Float32Array(n * 3), R = ArcMaze.rng(77), sd = Array.from({ length: n }, () => [R() * 6.28, (.15 + R() * .85) * r, .35 + R() * .7, R() * h]), pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(arr, 3));
    const p = new T.Points(pg, new T.PointsMaterial({ map: art.glowTex, color: c, size: .2, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); p.frustumCulled = false; g.add(p);
    art.anim.push(t => { sd.forEach(([a, q, sp, o], i) => { const y = (t * sp + o) % h, k = q * (1 + y * .25); arr[i * 3] = Math.cos(a + t * .7) * k; arr[i * 3 + 1] = .4 + y; arr[i * 3 + 2] = Math.sin(a + t * .7) * k; }); pg.attributes.position.needsUpdate = true; });
  },

  tick(G, t) { if (G._regT) { G._regT.value = t; G._regF.value = .92 + Math.sin(t * 3.1) * .05 + Math.sin(t * 7.7) * .03; } }
};
