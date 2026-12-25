/* ============================================
   守護獸島(學生端;3.43.0,預設關閉)
   ────────────────────────────────────────────
   使用者 2026-12-25:學生不需要老師那種一格一格的介面,應該像主畫面房間那樣
   有自己的小天地 —— 從房間開門出去,就是自己的一座島,島上的設施就是原本的功能,
   走過去或用傳送石傳送過去。設計文件:docs/遊戲設計/守護獸島.md。

   · 島的形狀和生態跟著守護獸的「系列」(PET_SERIES)走,十個系列十種島;
     家、設施、路的位置每座島都一樣,換了守護獸也不用重新認路。
   · 設施進去之後還是原本的 2D 畫面(StudentApp.setTab),選單裡「我的島」回來。
   · 老師在「設定 → 功能開關 → 我的島」打開才看得到;關著是維護中(feature-toggles.js)。
   · 畫質三檔(低/中/高)記在這台裝置(localStorage island-gfx)。

   ── 座標 ──
   島上 (x, y),y 往北;three 裡是 (x, 高度, -y)。鏡頭在南邊往北看,
   所以設施的正面一律朝南(three +z)。單位是公尺,島的基本半徑 27。
   three.js 用房間那一份(PetRoom.loadThree,r147);renderer 自己一個、只建一次。
============================================ */
const StudentIsland = (() => {
  const TAU = Math.PI * 2;
  const R0 = 27;            // 基本島半徑
  const SPEED = 3.2;        // 走路速度:家 → 地下城約 8 秒(使用者 12/25 同意的大小)
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const wrap = a => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };
  const gauss = (x, y, cx, cy, s) => Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (2 * s * s));
  function rng(seed) { let s = seed % 2147483647; if (s <= 0) s += 2147483646; return () => (s = s * 16807 % 2147483647) / 2147483647; }
  function hash(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
  function vnoise(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  /* 多邊形的島(盾牌):每個方向到海岸是幾倍半徑 */
  function polyShape(pts) {
    return th => {
      const dx = Math.cos(th), dy = Math.sin(th); let best = 0.6;
      for (let i = 0; i < pts.length; i++) {
        const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length];
        const ex = bx - ax, ey = by - ay, den = dx * ey - dy * ex;
        if (Math.abs(den) < 1e-9) continue;
        const t = (ax * ey - ay * ex) / den, s = (ax * dy - ay * dx) / den;
        if (t > 0 && s >= 0 && s <= 1) best = Math.max(best, t);
      }
      return best;
    };
  }

  /* ---------------- 設施:每座島都在同一個位置 ----------------
     go:進去是哪一頁(StudentApp 的 tab),game:遊戲大廳裡的哪一個遊戲,
     pick:進去前先選(學習塔有兩樣)。ax/ay 是門口(走到這裡就跳出說明)。 */
  const FAC = [
    { id: 'home',     name: '家',           orig: '守護獸的房間',                 x: 0, y: -8, ax: 0, ay: -10.9, lh: 4.6, go: 'pet' },
    { id: 'stone',    name: '傳送石',       orig: '點一下就能傳送到每一個設施門口', x: 3.4, y: -10.6, ax: 3.4, ay: -12.2, lh: 3.0 },
    { id: 'market',   name: '兌換市集',     orig: '兌換:家具裝飾、技能果實、獎品', x: -6.5, y: -14, ax: -6.5, ay: -16.6, lh: 3.6, go: 'store' },
    { id: 'rank',     name: '排行榜石碑',   orig: '排行榜',                       x: 6.5, y: -14, ax: 6.5, ay: -16.2, lh: 4.4, go: 'rank' },
    { id: 'dock',     name: '碼頭告示',     orig: '說明與版本更新',               x: 0, y: -19.6, ax: 0, ay: -18.2, lh: 3.2, go: 'help' },
    { id: 'cards',    name: '卡牌收藏館',   orig: '守護獸卡牌收藏',               x: 17, y: -1, ax: 17, ay: -3.8, lh: 4.4, game: 'cards' },
    { id: 'gallery',  name: '典藏展示間',   orig: '成就',                         x: 15, y: 8, ax: 15, ay: 5.2, lh: 4.6, go: 'achieve' },
    { id: 'puzzle',   name: '拼圖工坊',     orig: '拼圖指揮隊',                   x: 13, y: -11, ax: 13, ay: -13.4, lh: 3.8, game: 'puzzle' },
    { id: 'homework', name: '交作品佈告欄', orig: '作業',                         x: -17, y: -4, ax: -17, ay: -6.4, lh: 3.6, go: 'homework' },
    { id: 'logic',    name: '邏輯挑戰石陣', orig: '邏輯挑戰',                     x: -15, y: 6, ax: -15, ay: 3.4, lh: 3.2, go: 'logic' },
    { id: 'tower',    name: '學習塔',       orig: '測驗、積木冒險',               x: -10, y: 14, ax: -10, ay: 11.4, lh: 7.0, pick: [['quiz', '測驗'], ['blocks', '積木冒險']] },
    { id: 'hive',     name: '蜂巢',         orig: '蜂巢戰紀',                     x: 10, y: 14, ax: 10, ay: 11.6, lh: 5.2, go: 'war' },
    { id: 'cave',     name: '地下城洞窟',   orig: '守護神獸 · 秘儀地城',           x: 0, y: 19, ax: 0, ay: 16.2, lh: 5.4, game: 'dungeon' }
  ];
  const FID = Object.fromEntries(FAC.map(f => [f.id, f]));
  const HUB = { x: 0, y: -2 };
  const PATHS = [[0,-8,0,-2],[0,-10,0,-13],[0,-13,-6.5,-14],[0,-13,6.5,-14],[0,-13,0,-19],[0,-13,3.4,-10.6],
    [0,-2,0,16.5],[0,-2,-10,11.5],[0,-2,10,11.6],[0,-2,-9,0],[-9,0,-17,-4],[-9,0,-15,3.4],[0,-2,9,-1],[9,-1,17,-3.8],[9,-1,15,5.2],[9,-1,13,-11]];
  const SPOTS = { A: [-12, -11], C: [7, 4], D: [-7, 5] };   // 地標可以放的空地(離路和設施都夠遠)

  /* ---------------- 十個系列各一座島(PET_SERIES 的 id) ---------------- */
  const STYLE = {
    taiwan: { island: '番薯山林島', char: 0x3b3b3b,
      shape: th => { const t = th - 0.22; return 1 / Math.sqrt((Math.cos(t) / 0.8) ** 2 + (Math.sin(t) / 1.22) ** 2) * (1 + 0.04 * Math.sin(5 * th)); },
      mtn: { x: 0, y: 25, r: 9, h: 9 }, bumps: [{ x: 2, y: 11, sx: 3.2, sy: 8, a: 2.6 }],
      river: [[-2,22],[-5,17],[-4,10],[-7,3],[-12,1],[-26,1]], trees: ['cypress', 'round'],
      pal: { grass: 0x5d9e52, grass2: 0x7db35f, sand: 0xe5d29a, rock: 0x7c8466, peak: 0x6d8a5c, path: 0xc8b285, plaza: 0xbfb3a0, water: 0x3aa6c8, deep: 0x1e6d9a, sky: 0x9fd3ee, roof: 0xb5523b, crownA: 0x2f6a45, crownB: 0x4f9a4a } },
    china: { island: '祥雲仙島', char: 0xc9433a,
      shape: th => 0.93 + 0.11 * Math.pow(Math.abs(Math.sin(3 * th)), 0.6),
      mtn: { x: 0, y: 25, r: 8, h: 8 }, trees: ['pine', 'bamboo'],
      pal: { grass: 0x6fb77a, grass2: 0x8fc98a, sand: 0xefe2b8, rock: 0x8f8678, peak: 0xbab3a6, path: 0xd8c9a2, plaza: 0xc9bca8, water: 0x5ab5ad, deep: 0x2a7f84, sky: 0xc6e6ea, roof: 0xc23b2f, crownA: 0x3b7a52, crownB: 0x7cb35a } },
    greek: { island: '里拉琴島', char: 0xf2f2f2,
      shape: th => 0.86 + 0.6 * Math.exp(-(wrap(th - 0.98) ** 2) / 0.03) + 0.6 * Math.exp(-(wrap(th - 2.16) ** 2) / 0.03),
      mtn: { x: 0, y: 22, r: 6.5, h: 7.5 }, trees: ['cypress', 'olive'],
      pal: { grass: 0x9fbe66, grass2: 0xb9cd7a, sand: 0xeee0c0, rock: 0xe0d8c8, peak: 0xece6da, path: 0xd8c8a6, plaza: 0xd8cfbe, water: 0x2a8fd8, deep: 0x15569a, sky: 0xaed9f6, roof: 0x2f6fb8, crownA: 0x3f6a3a, crownB: 0x9aae7c } },
    western: { island: '盾牌古堡島', char: 0x8a6a4a,
      shape: polyShape([[-0.96,0.98],[0.96,0.98],[0.98,-0.2],[0.72,-0.72],[0,-1.12],[-0.72,-0.72],[-0.98,-0.2]]),
      mtn: { x: 0, y: 25, r: 8, h: 7.5 }, trees: ['pine', 'round'], heather: true,
      pal: { grass: 0x6a9658, grass2: 0x86a866, sand: 0xd8cfa8, rock: 0x6d6f73, peak: 0x8a8c90, path: 0xb8a988, plaza: 0xa8a6a0, water: 0x3a7c94, deep: 0x1f4e66, sky: 0xbcd0dc, roof: 0x5a4a7a, crownA: 0x2d5a3d, crownB: 0x5a8a4a } },
    cthulhu: { island: '觸手珊瑚島', char: 0x4f9c8c,
      shape: th => 0.8 + 0.42 * Math.pow(Math.max(0, Math.cos(6 * th + 0.6 * Math.sin(2 * th))), 4),
      mtn: { x: 0, y: 24, r: 8, h: 7 }, trees: ['mush', 'coral'], glow: true,
      pal: { grass: 0x3d7b70, grass2: 0x4f8f7c, sand: 0xb7b19c, rock: 0x4b5561, peak: 0x5c6672, path: 0x9aa29a, plaza: 0x8c948f, water: 0x1f6170, deep: 0x0f3a48, sky: 0x9cc7c2, roof: 0x6a4aa8, crownA: 0x8a5fd0, crownB: 0xd05f8a } },
    norse: { island: '世界樹峽灣島', char: 0x9aa7b4,
      shape: th => 1.06 - 0.5 * Math.pow(Math.max(0, Math.cos(7 * th + 0.5)), 10) - 0.04 * Math.sin(3 * th),
      mtn: { x: 0, y: 25, r: 9, h: 9.5 }, trees: ['snowpine', 'pine'], snowPeak: true, aurora: true,
      pal: { grass: 0x8aa985, grass2: 0x9fb99a, sand: 0xd6d2c6, rock: 0x7a8088, peak: 0xf2f6fa, path: 0xbfb6a2, plaza: 0xaeb0b2, water: 0x2e6d98, deep: 0x163f63, sky: 0xc2d6e6, roof: 0x7a3b2a, crownA: 0x2d5a4a, crownB: 0x3f6f56 } },
    paleo: { island: '菊石火山島', char: 0x6aa84a,
      shape: th => { const t = ((th - 0.35) % TAU + TAU) % TAU / TAU; return 0.78 + 0.44 * t; },
      mtn: { x: 0, y: 25, r: 9, h: 9 }, crater: true, trees: ['fern', 'cycad'],
      pal: { grass: 0x76a447, grass2: 0x93b85a, sand: 0xd8c389, rock: 0x6a4d3a, peak: 0x3e302a, path: 0xb89a6a, plaza: 0xb0a088, water: 0x38a0ad, deep: 0x1b6573, sky: 0xd6dca8, roof: 0x8a5a2a, crownA: 0x4f8a2e, crownB: 0x6f9a3a } },
    element: { island: '四元素花瓣島', char: 0x58b6e6,
      shape: th => 0.8 + 0.34 * Math.pow(Math.abs(Math.sin(2 * th)), 1.6),
      mtn: { x: 0, y: 24, r: 8, h: 7.5 }, trees: ['crystal', 'round'], quad: true,
      pal: { grass: 0x8cbf72, grass2: 0x9fcc80, sand: 0xe8dcb4, rock: 0x7f7a8a, peak: 0xa8a0c0, path: 0xd0c4a4, plaza: 0xc4bcc8, water: 0x48a8d8, deep: 0x245f9a, sky: 0xbfe0f2, roof: 0x4a6ac8, crownA: 0xb0d8ff, crownB: 0x6faa60 } },
    zodiac: { island: '五角星島', char: 0xb48ae6,
      shape: th => 0.8 + 0.4 * Math.pow(Math.max(0, Math.cos(5 * (th - Math.PI / 2))), 3),
      mtn: { x: 0, y: 25, r: 8, h: 8 }, trees: ['crystal', 'round'], stars: true, dusk: true,
      pal: { grass: 0x6aa8a0, grass2: 0x7ab6b0, sand: 0xe6dcc2, rock: 0x6a6a90, peak: 0x9a9ac8, path: 0xc8c0d8, plaza: 0xb8b4cc, water: 0x2c4690, deep: 0x16245a, sky: 0x8a86c8, roof: 0x3a3a8a, crownA: 0xc0ccff, crownB: 0x5a8f9a } },
    flower: { island: '五瓣花島', char: 0xf29ab8,
      shape: th => 0.86 + 0.24 * Math.pow(0.5 + 0.5 * Math.cos(5 * (th - Math.PI / 2)), 0.7),
      mtn: { x: 0, y: 25, r: 8, h: 6.5 }, trees: ['flower', 'round'],
      pal: { grass: 0x88c868, grass2: 0xa2d47a, sand: 0xf4e2bf, rock: 0xb09a88, peak: 0xc8b8a8, path: 0xe6d2b0, plaza: 0xe0d0c4, water: 0x58c0d6, deep: 0x2a8aa8, sky: 0xcfe9f6, roof: 0xd8608a, crownA: 0xff8fb0, crownB: 0xf2a7c3 } }
  };

  /* ---------------- 畫質三檔 ----------------
     低:像素比 1、30 fps、沒有影子、平的海、樹少、沒有天上的裝飾
     中:像素比 1.5、會動的海、沒有即時影子(守護獸下面一圈圓影)
     高:像素比 2、即時影子(只有太陽一盞)、樹最多 */
  const TIERS = [
    { id: 'low', name: '低', pr: 1, na: 80, nr: 20, props: 50, shadow: false, water: 'flat', fps: 30, deco: 0.5 },
    { id: 'mid', name: '中', pr: 1.5, na: 140, nr: 30, props: 120, shadow: false, water: 'shader', fps: 60, deco: 1 },
    { id: 'high', name: '高', pr: 2, na: 200, nr: 44, props: 220, shadow: true, water: 'shader', fps: 60, deco: 1 }
  ];
  const touch = () => { try { return matchMedia('(pointer: coarse)').matches; } catch (e) { return false; } };
  function savedTier() {
    try { const v = localStorage.getItem('island-gfx'); if (TIERS.some(t => t.id === v)) return v; } catch (e) { /* 無痕模式 */ }
    const low = typeof PetRoom !== 'undefined' && PetRoom.savedLow && PetRoom.savedLow();
    return low ? 'low' : touch() ? 'mid' : 'high';
  }

  /* ================= 狀態 ================= */
  const I = {
    root: null, view: null, tags: null, chrome: null,
    renderer: null, scene: null, camera: null, hemi: null, sun: null,
    world: null, disposables: [], matCache: new Map(), geoCache: new Map(),
    S: null, P: null, T: null, seriesId: null, tierId: null,
    shore: new Float32Array(256), plazaH: 1.5, homeY: 1,
    facMeshes: [], door: null, houseInside: null, doorLining: null, stoneGem: null, cardSpin: null,
    floaters: [], aurora: null, stars: null, waterMat: null, foam: null, bursts: [],
    pet: { x: 0, y: -11.4, way: [], face: Math.PI, walk: 0, group: null, sprite: null, shadow: null, arrive: null },
    camMode: 'follow', zoom: 1, camAnim: null, camPos: null, camLook: null,
    doorOpen: 1, doorTarget: 1, inRoom: false, intro: false,
    sheetFac: null, dismissed: null, modal: null, railOpen: false,
    keys: {}, raf: 0, last: 0, time: 0, who: null, petImg: ''
  };
  const app = () => StudentApp;

  /* ================= three 小工具 ================= */
  function mat(c, opt) {
    const key = c + JSON.stringify(opt || {});
    if (!I.matCache.has(key)) I.matCache.set(key, new THREE.MeshLambertMaterial(Object.assign({ color: c, flatShading: true }, opt || {})));
    return I.matCache.get(key);
  }
  function G(key, make) { if (!I.geoCache.has(key)) I.geoCache.set(key, make()); return I.geoCache.get(key); }
  const box = (w, h, d) => G(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d));
  const cyl = (rt, rb, h, s = 8) => G(`c${rt},${rb},${h},${s}`, () => new THREE.CylinderGeometry(rt, rb, h, s));
  const cone = (r, h, s = 8) => G(`k${r},${h},${s}`, () => new THREE.ConeGeometry(r, h, s));
  const sph = (r, a = 8, b = 6) => G(`s${r},${a},${b}`, () => new THREE.SphereGeometry(r, a, b));
  function mesh(geo, color, x = 0, y = 0, z = 0, opt) {
    const m = new THREE.Mesh(geo, typeof color === 'object' ? color : mat(color, opt));
    m.position.set(x, y, z);
    if (I.T && I.T.shadow) { m.castShadow = true; m.receiveShadow = true; }
    return m;
  }
  const mix = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t).getHex();

  /* ================= 海岸線與高度 ================= */
  function computeShore() {
    const S = I.S, shore = I.shore, N = shore.length;
    const pads = FAC.filter(f => f.id !== 'dock').map(f => ({ x: f.x, y: f.y, pad: 4.8 }));
    pads.push({ x: S.mtn.x, y: S.mtn.y, pad: S.mtn.r }, { x: 0, y: -15, pad: 6 });
    const raw = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const th = i / N * TAU; let r = S.shape(th) * R0;
      for (const p of pads) {   // 每個設施周圍一定是陸地
        const d = Math.hypot(p.x, p.y), dl = wrap(th - Math.atan2(p.y, p.x));
        const perp = d * Math.sin(dl), along = d * Math.cos(dl);
        if (Math.abs(perp) < p.pad && along > 0) r = Math.max(r, along + Math.sqrt(p.pad * p.pad - perp * perp));
      }
      { // 南邊的海灣(碼頭)
        const by = -28.6, pad = 8.6, d = -by, dl = wrap(th + Math.PI / 2);
        const perp = d * Math.sin(dl), along = d * Math.cos(dl);
        if (Math.abs(perp) < pad && along > 0) { const t1 = along - Math.sqrt(pad * pad - perp * perp); if (t1 > 0) r = Math.min(r, t1); }
      }
      raw[i] = Math.max(r, 13);
    }
    const w = [1, 2, 3, 2, 1];
    for (let pass = 0; pass < 2; pass++) {
      const src = pass ? shore.slice() : raw;
      for (let i = 0; i < N; i++) { let s = 0; for (let k = -2; k <= 2; k++) s += src[(i + k + N) % N] * w[k + 2]; shore[i] = s / 9; }
    }
  }
  function shoreAt(th) {
    const shore = I.shore, N = shore.length; let u = (th / TAU) * N; u = ((u % N) + N) % N;
    const i = Math.floor(u), f = u - i; return shore[i] * (1 - f) + shore[(i + 1) % N] * f;
  }
  const rnAt = (x, y) => Math.hypot(x, y) / shoreAt(Math.atan2(y, x));
  function segDist(px, py, ax, ay, bx, by) {
    const ex = bx - ax, ey = by - ay, l = ex * ex + ey * ey;
    const t = l ? clamp(((px - ax) * ex + (py - ay) * ey) / l, 0, 1) : 0;
    return Math.hypot(px - ax - ex * t, py - ay - ey * t);
  }
  function polyDist(px, py, pl) { let d = 1e9; for (let i = 0; i < pl.length - 1; i++) d = Math.min(d, segDist(px, py, pl[i][0], pl[i][1], pl[i + 1][0], pl[i + 1][1])); return d; }
  function H(x, y, raw) {
    const S = I.S, r = Math.hypot(x, y), th = Math.atan2(y, x), sr = shoreAt(th), rn = r / sr;
    if (rn > 1) return Math.max(-4, 0.3 - (rn - 1) * sr * 0.6);
    const beachW = 0.07 + 0.08 * Math.max(0, -Math.cos(th));   // 西邊沙灘比較寬
    let h = 0.3 + 0.9 * sstep(1.0, 1 - beachW - 0.06, rn);
    const k = sstep(1.0, 0.84, rn), m = S.mtn;
    let add = gauss(x, y, 0, -8, 4.2) * 1.3 + m.h * gauss(x, y, m.x, m.y, m.r * 0.5) + (vnoise(x * 0.18, y * 0.18) - 0.5) * 0.7;
    if (S.bumps) for (const b of S.bumps) add += b.a * Math.exp(-((x - b.x) ** 2) / (2 * b.sx * b.sx) - ((y - b.y) ** 2) / (2 * b.sy * b.sy));
    if (S.crater) add -= 3.2 * gauss(x, y, m.x, m.y, 1.7);
    if (S.river) add -= 0.35 * sstep(1.3, 0.3, polyDist(x, y, S.river));
    h += k * add;
    if (!raw) h += (I.plazaH - h) * sstep(7.5, 5, Math.hypot(x, y + 13));   // 家門口的廣場是平的
    return h;
  }

  /* ================= 樹(一種兩次 draw call) ================= */
  function merge(list) {
    const pos = [], nor = [];
    for (const g of list) { const n = g.index ? g.toNonIndexed() : g; n.computeVertexNormals(); pos.push(...n.attributes.position.array); nor.push(...n.attributes.normal.array); }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    return out;
  }
  const tr = (g, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0, ry = 0) => {
    const c = g.clone(); c.scale(sx, sy, sz); if (rx) c.rotateX(rx); if (rz) c.rotateZ(rz); if (ry) c.rotateY(ry); c.translate(x, y, z); return c;
  };
  const PROP = {
    pine: () => ({ t: tr(new THREE.CylinderGeometry(0.14, 0.18, 0.9, 5), 0, 0.45, 0), c: merge([tr(new THREE.ConeGeometry(1, 1.3, 6), 0, 1.3, 0), tr(new THREE.ConeGeometry(0.78, 1.1, 6), 0, 1.95, 0), tr(new THREE.ConeGeometry(0.5, 0.9, 6), 0, 2.5, 0)]) }),
    snowpine: () => PROP.pine(),
    cypress: () => ({ t: tr(new THREE.CylinderGeometry(0.1, 0.14, 0.7, 5), 0, 0.35, 0), c: tr(new THREE.ConeGeometry(0.55, 2.8, 7), 0, 1.9, 0) }),
    round: () => ({ t: tr(new THREE.CylinderGeometry(0.15, 0.2, 1.2, 5), 0, 0.6, 0), c: tr(new THREE.IcosahedronGeometry(0.95, 0), 0, 1.75, 0) }),
    olive: () => ({ t: tr(new THREE.CylinderGeometry(0.13, 0.22, 0.9, 5), 0, 0.45, 0, 1, 1, 1, 0, 0.2), c: merge([tr(new THREE.IcosahedronGeometry(0.75, 0), 0.25, 1.35, 0, 1.2, 0.7, 1), tr(new THREE.IcosahedronGeometry(0.6, 0), -0.4, 1.2, 0.2, 1.1, 0.7, 1)]) }),
    bamboo: () => ({ t: merge([tr(new THREE.CylinderGeometry(0.07, 0.08, 3.2, 5), 0, 1.6, 0), tr(new THREE.CylinderGeometry(0.06, 0.07, 2.6, 5), 0.35, 1.3, 0.2), tr(new THREE.CylinderGeometry(0.06, 0.07, 2.9, 5), -0.25, 1.45, -0.3)]),
      c: merge([tr(new THREE.ConeGeometry(0.4, 1.0, 5), 0, 3.1, 0), tr(new THREE.ConeGeometry(0.35, 0.9, 5), 0.35, 2.6, 0.2), tr(new THREE.ConeGeometry(0.35, 0.9, 5), -0.25, 2.8, -0.3)]) }),
    mush: () => ({ t: tr(new THREE.CylinderGeometry(0.16, 0.22, 0.8, 6), 0, 0.4, 0), c: tr(new THREE.SphereGeometry(0.75, 8, 4, 0, TAU, 0, Math.PI / 2), 0, 0.75, 0, 1, 0.75, 1) }),
    coral: () => ({ t: tr(new THREE.DodecahedronGeometry(0.35, 0), 0, 0.15, 0, 1, 0.5, 1), c: merge([tr(new THREE.CylinderGeometry(0.08, 0.12, 1.4, 5), 0, 0.8, 0), tr(new THREE.CylinderGeometry(0.06, 0.1, 1.0, 5), 0.3, 0.9, 0, 1, 1, 1, 0, -0.5), tr(new THREE.CylinderGeometry(0.06, 0.1, 1.1, 5), -0.3, 1.0, 0.1, 1, 1, 1, 0, 0.6), tr(new THREE.CylinderGeometry(0.05, 0.08, 0.8, 5), 0, 1.0, -0.3, 1, 1, 1, 0.6, 0)]) }),
    crystal: () => ({ t: tr(new THREE.DodecahedronGeometry(0.45, 0), 0, 0.2, 0, 1, 0.55, 1), c: merge([tr(new THREE.OctahedronGeometry(0.45, 0), 0, 1.1, 0, 1, 2.2, 1), tr(new THREE.OctahedronGeometry(0.3, 0), 0.35, 0.7, 0.1, 1, 2, 1, 0, -0.4)]) }),
    fern: () => ({ t: null, c: merge([0, 1, 2, 3, 4, 5].map(i => tr(new THREE.ConeGeometry(0.22, 1.6, 4), 0, 0.6, 0.5, 1, 1, 0.35, 1.0, 0, i * TAU / 6))) }),
    cycad: () => ({ t: tr(new THREE.CylinderGeometry(0.2, 0.28, 1.6, 6), 0, 0.8, 0), c: merge([0, 1, 2, 3, 4, 5, 6].map(i => tr(new THREE.BoxGeometry(0.28, 0.06, 1.6), 0, 1.75, 0.7, 1, 1, 1, -0.45, 0, i * TAU / 7))) }),
    flower: () => ({ t: tr(new THREE.CylinderGeometry(0.04, 0.05, 0.7, 4), 0, 0.35, 0), c: merge([tr(new THREE.IcosahedronGeometry(0.3, 0), 0, 0.8, 0), tr(new THREE.IcosahedronGeometry(0.22, 0), 0.3, 0.55, 0.1), tr(new THREE.IcosahedronGeometry(0.2, 0), -0.25, 0.5, -0.2)]) })
  };
  const TRUNK = { pine: 0x6b4a32, snowpine: 0x6b4a32, cypress: 0x5a4030, round: 0x7a5636, olive: 0x7a6a5a, bamboo: 0x8fae5a, mush: 0xeee4d4, coral: 0x7d6a8c, crystal: 0x6d6a7a, cycad: 0x7a6040, fern: 0x4f7a2e, flower: 0x5a9a4a };

  /* ================= 造島 ================= */
  function seriesOf(s) {
    const sp = s && typeof PET_SPECIES !== 'undefined' ? PET_SPECIES.find(p => p.id === s.pet) : null;
    return sp && STYLE[sp.series] ? sp.series : 'taiwan';
  }
  function ensureRenderer() {
    if (I.renderer) return;
    const T = THREE;
    I.renderer = new T.WebGLRenderer({ antialias: !touch(), powerPreference: 'high-performance' });
    I.renderer.domElement.className = 'isl-canvas';
    I.scene = new T.Scene();
    I.camera = new T.PerspectiveCamera(40, 1, 0.1, 500);
    I.hemi = new T.HemisphereLight(0xffffff, 0x556644, 0.56);
    I.sun = new T.DirectionalLight(0xffffff, 0.78);
    I.sun.position.set(-30, 60, 40);
    const sc = I.sun.shadow.camera;
    sc.left = -46; sc.right = 46; sc.top = 46; sc.bottom = -46; sc.near = 10; sc.far = 160;
    I.sun.shadow.mapSize.set(1024, 1024); I.sun.shadow.bias = -0.0015;
    I.scene.add(I.hemi, I.sun, I.sun.target);
    I.camPos = new T.Vector3(); I.camLook = new T.Vector3();
    I.ray = new T.Raycaster();
    wireCanvas(I.renderer.domElement);
  }
  function build() {
    const S = I.S = STYLE[I.seriesId];
    const T = I.T = TIERS.find(t => t.id === I.tierId) || TIERS[1];
    if (I.world) { I.scene.remove(I.world); disposeWorld(); }
    I.world = new THREE.Group(); I.scene.add(I.world);
    I.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, T.pr));
    I.renderer.shadowMap.enabled = T.shadow; I.sun.castShadow = T.shadow;
    I.matCache.forEach(m => m.dispose()); I.matCache.clear();

    const P = I.P = Object.assign({ light: 0xffffff, hemi: 0.56, window: 0xfff2b0 }, S.pal);
    if (S.dusk) { P.light = 0xffb27a; P.hemi = 0.5; P.window = 0xffc36a; }
    I.scene.background = new THREE.Color(P.sky);
    I.scene.fog = new THREE.Fog(P.sky, 80, 230);
    I.hemi.color.set(mix(P.sky, 0xffffff, 0.5)); I.hemi.groundColor.set(mix(P.grass, 0x222222, 0.5)); I.hemi.intensity = P.hemi;
    I.sun.color.set(P.light); I.sun.intensity = S.dusk ? 0.72 : 0.78;

    computeShore();
    I.plazaH = H(0, -13, true);
    buildTerrain(); buildWater(); buildProps(); buildFacilities(); buildLandmarks(); buildSky();
    buildPet();
    placeTags();
  }
  function disposeWorld() {
    I.disposables.forEach(d => { try { d.dispose(); } catch (e) { /* 已經放掉了 */ } });
    I.disposables = [];
    I.world.traverse(o => { if (o.isInstancedMesh) o.dispose(); });
    if (I.pet.sprite && I.pet.sprite.material.map) I.pet.sprite.material.map.dispose();
  }

  function groundColor(x, y, h, rn) {
    const S = I.S, P = I.P, th = Math.atan2(y, x);
    const c = new THREE.Color(P.grass);
    c.lerp(new THREE.Color(P.grass2), sstep(0.35, 0.75, vnoise(x * 0.22 + 3, y * 0.22 - 7)));
    if (S.quad) {   // 元素:四瓣四色(東北火、西北風、西南水、東南土)
      const q = [[Math.PI / 4, 0xd98a4a], [3 * Math.PI / 4, 0xb2dc8e], [-3 * Math.PI / 4, 0x6fc0b8], [-Math.PI / 4, 0xb59a62]];
      for (const [a, col] of q) c.lerp(new THREE.Color(col), 0.75 * sstep(0.9, 0.2, Math.abs(wrap(th - a))) * sstep(0.35, 0.7, rn));
    }
    if (S.heather) c.lerp(new THREE.Color(0x8a6aa0), 0.6 * sstep(0.62, 0.75, vnoise(x * 0.15 + 11, y * 0.15 + 5)));
    const m = S.mtn, dm = Math.hypot(x - m.x, y - m.y);
    c.lerp(new THREE.Color(P.rock), sstep(3.2, 5, h) * sstep(m.r + 2, m.r - 2, dm));
    c.lerp(new THREE.Color(S.snowPeak ? 0xf2f6fa : P.peak), sstep(6.2, 7.6, h));
    if (S.crater && dm < 2.2) c.set(0xff6a2a);
    const beachW = 0.07 + 0.08 * Math.max(0, -Math.cos(th));
    c.lerp(new THREE.Color(P.sand), sstep(0.945 - beachW * 0.75, 0.985 - beachW * 0.3, rn));
    if (rn > 1.005) c.lerp(new THREE.Color(mix(P.sand, P.deep, 0.35)), sstep(1.0, 1.05, rn));
    if (S.river && rn < 0.99) c.lerp(new THREE.Color(P.water), sstep(1.15, 0.55, polyDist(x, y, S.river)));
    let dp = 1e9; for (const p of PATHS) dp = Math.min(dp, segDist(x, y, p[0], p[1], p[2], p[3]));
    if (rn < 0.97) c.lerp(new THREE.Color(P.path), sstep(1.3, 0.55, dp) * 0.85);
    c.lerp(new THREE.Color(P.plaza), sstep(6.6, 4.9, Math.hypot(x, y + 13)));
    return c;
  }
  function buildTerrain() {
    const T = I.T, NA = T.na, NR = T.nr, pos = [], col = [], idx = [];
    for (let j = 0; j <= NR; j++) {
      const u = j / NR * 1.16;
      for (let i = 0; i < NA; i++) {
        const th = i / NA * TAU, r = u * shoreAt(th), x = Math.cos(th) * r, y = Math.sin(th) * r, h = H(x, y);
        pos.push(x, h, -y); const c = groundColor(x, y, h, u); col.push(c.r, c.g, c.b);
      }
    }
    for (let j = 0; j < NR; j++) for (let i = 0; i < NA; i++) {
      const a = j * NA + i, b = j * NA + (i + 1) % NA, c = (j + 1) * NA + i, d = (j + 1) * NA + (i + 1) % NA;
      idx.push(a, c, b, b, c, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.MeshLambertMaterial({ vertexColors: true });
    const t = new THREE.Mesh(g, m); t.receiveShadow = T.shadow;
    I.world.add(t); I.disposables.push(g, m);
  }
  function buildWater() {
    const P = I.P, T = I.T;
    const g = new THREE.PlaneGeometry(700, 700, 1, 1); g.rotateX(-Math.PI / 2);
    if (T.water === 'flat') I.waterMat = new THREE.MeshBasicMaterial({ color: mix(P.water, P.deep, 0.35) });
    else I.waterMat = new THREE.ShaderMaterial({
      uniforms: { t: { value: 0 }, c1: { value: new THREE.Color(P.water) }, c2: { value: new THREE.Color(P.deep) }, fc: { value: new THREE.Color(P.sky) }, R: { value: R0 } },
      vertexShader: 'varying vec3 w;varying float fd;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;vec4 mv=viewMatrix*p;fd=-mv.z;gl_Position=projectionMatrix*mv;}',
      fragmentShader: 'uniform float t;uniform vec3 c1,c2,fc;uniform float R;varying vec3 w;varying float fd;void main(){float d=length(w.xz)/R;vec3 c=mix(c1,c2,smoothstep(1.0,1.9,d));float s=sin(w.x*1.7+t*1.3)*sin(w.z*1.45-t*1.1)+sin((w.x-w.z)*.9+t*.7)*.4;c+=smoothstep(.75,1.15,s)*.07;c=mix(c,fc,smoothstep(80.,230.,fd));gl_FragColor=vec4(c,1.);}'
    });
    I.world.add(new THREE.Mesh(g, I.waterMat)); I.disposables.push(g, I.waterMat);
    // 貼著海岸的一圈半透明浪花
    const NA = T.na, pos = [], idx = [];
    for (let j = 0; j < 2; j++) for (let i = 0; i < NA; i++) { const th = i / NA * TAU, r = shoreAt(th) * (j ? 1.075 : 0.995); pos.push(Math.cos(th) * r, 0.05, -Math.sin(th) * r); }
    for (let i = 0; i < NA; i++) { const a = i, b = (i + 1) % NA, c = NA + i, d = NA + (i + 1) % NA; idx.push(a, c, b, b, c, d); }
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); fg.setIndex(idx);
    const fm = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide });
    I.foam = new THREE.Mesh(fg, fm); I.world.add(I.foam); I.disposables.push(fg, fm);
  }
  const nearFac = (x, y, d) => FAC.some(f => Math.hypot(x - f.x, y - f.y) < d);
  const nearPath = (x, y, d) => PATHS.some(p => segDist(x, y, p[0], p[1], p[2], p[3]) < d);
  function buildProps() {
    const S = I.S, P = I.P, T = I.T, R = rng(1 + Object.keys(STYLE).indexOf(I.seriesId) * 977), n = T.props;
    const spots = [[], []];
    let tries = 0;
    while ((spots[0].length + spots[1].length) < n && tries++ < n * 40) {
      const th = R() * TAU, rr = Math.sqrt(R()) * 0.92, sr = shoreAt(th), x = Math.cos(th) * rr * sr, y = Math.sin(th) * rr * sr;
      const h = H(x, y); if (h < 0.85 || h > 7.2) continue;
      if (nearFac(x, y, 4.2) || nearPath(x, y, 1.5) || Math.hypot(x, y + 13) < 7.5) continue;
      if (S.river && polyDist(x, y, S.river) < 1.4) continue;
      if (spots.some(L => L.some(s => (s[0] - x) ** 2 + (s[1] - y) ** 2 < 2.2))) continue;
      const woods = x > 8 && y > -12 && y < 13;    // 東邊樹林
      if (!woods && R() > 0.4) continue;
      const k = woods ? (R() < 0.8 ? 0 : 1) : (R() < 0.3 ? 0 : 1);
      spots[k].push([x, y, h, 0.75 + R() * 0.55, R() * TAU]);
    }
    S.trees.forEach((kind, k) => {
      const list = spots[k]; if (!list.length) return;
      const def = PROP[kind](), M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3();
      const parts = [[def.c, new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true }), true], [def.t, new THREE.MeshLambertMaterial({ color: TRUNK[kind], flatShading: true }), false]];
      for (const [geo, m, crown] of parts) {
        if (!geo) { m.dispose(); continue; }
        if (S.glow && crown) m.emissive = new THREE.Color(0x3a1a6a);
        const im = new THREE.InstancedMesh(geo, m, list.length);
        list.forEach((s, i) => {
          q.setFromAxisAngle(v.set(0, 1, 0), s[4]); sc.set(s[3], s[3], s[3]);
          M4.compose(v.set(s[0], s[2] - 0.15, -s[1]), q, sc); im.setMatrixAt(i, M4);
          if (!crown) return;
          let c = new THREE.Color(k ? P.crownB : P.crownA);
          if (S.quad) { const th = Math.atan2(s[1], s[0]); c = new THREE.Color([0xff8a5a, 0xaef0c8, 0x7fd0ff, 0xd8b070][th >= 0 ? (th < Math.PI / 2 ? 0 : 1) : (th < -Math.PI / 2 ? 2 : 3)]); }
          if (kind === 'flower') c = new THREE.Color([0xff8fb0, 0xffd166, 0xb28cff, 0xff9f5a, 0xffffff][i % 5]);
          if (kind === 'snowpine') c.lerp(new THREE.Color(0xf4f8fb), 0.45);
          c.offsetHSL(0, 0, (hash(i, k) - 0.5) * 0.12);
          im.setColorAt(i, c);
        });
        im.castShadow = T.shadow; im.receiveShadow = T.shadow;
        I.world.add(im); I.disposables.push(geo, m);
      }
    });
  }

  /* ---------------- 設施的樣子(都是方塊、圓柱、圓錐) ---------------- */
  function place(g, x, y) { g.position.set(x, H(x, y), -y); I.world.add(g); return g; }
  function hitBox(f, w, h, d) {
    const m = new THREE.Mesh(box(w, h, d), new THREE.MeshBasicMaterial());
    m.visible = false; m.position.y = h / 2; m.userData.fac = f.id; I.facMeshes.push(m); I.disposables.push(m.material);
    return m;
  }
  const glow = (c, k = 0.35) => mat(c, { emissive: new THREE.Color(c).multiplyScalar(k) });
  function buildFacilities() {
    I.facMeshes = [];
    const P = I.P, S = I.S, roof = P.roof, wood = 0xa8794e, dark = 0x5a3e2a, stone = 0xb8b2a6, white = 0xf2ede2;
    for (const f of FAC) {
      const g = new THREE.Group();
      if (f.id === 'home') buildHome(g, f, roof, wood);
      else if (f.id === 'stone') {
        g.add(mesh(cyl(0.9, 1.1, 0.35, 8), stone, 0, 0.17, 0));
        I.stoneGem = mesh(G('gem', () => new THREE.OctahedronGeometry(0.55, 0)), mat(0x7fe0ff, { emissive: new THREE.Color(0x2a8ab0) }), 0, 1.5, 0);
        I.stoneGem.scale.set(1, 1.8, 1); g.add(I.stoneGem, hitBox(f, 2, 3, 2));
      } else if (f.id === 'market') {
        g.add(mesh(box(3.6, 1.0, 1.6), wood, 0, 0.5, 0));
        for (const sx of [-1.7, 1.7]) g.add(mesh(cyl(0.08, 0.08, 2.6, 5), dark, sx, 1.3, 0.7));
        const awn = mesh(box(4.0, 0.12, 2.2), roof, 0, 2.6, 0.2); awn.rotation.x = 0.18; g.add(awn);
        for (let i = 0; i < 4; i++) g.add(mesh(box(0.5, 0.5, 0.5), [0xffc04a, 0xff7a6a, 0x8ad06a, 0x7ab8ff][i], -1.3 + i * 0.85, 1.25, 0.1));
        g.add(hitBox(f, 4, 3, 2.4));
      } else if (f.id === 'rank') {
        g.add(mesh(box(2.6, 0.3, 1.6), stone, 0, 0.15, 0), mesh(box(2.0, 0.3, 1.2), stone, 0, 0.45, 0), mesh(box(1.4, 3.0, 0.45), 0x8f8a80, 0, 2.1, 0));
        for (let i = 0; i < 3; i++) g.add(mesh(box(0.9 - i * 0.2, 0.18, 0.05), [0xffd166, 0xd8dde4, 0xd09a6a][i], 0, 3.0 - i * 0.5, 0.25));
        g.add(hitBox(f, 2.6, 4, 2));
      } else if (f.id === 'dock') {
        for (let i = 0; i < 7; i++) g.add(mesh(box(2.0, 0.14, 0.7), wood, 0, 0.55, 0.7 + i * 0.78));
        for (const z of [0.6, 3.2, 5.4]) for (const sx of [-0.95, 0.95]) g.add(mesh(cyl(0.1, 0.1, 1.4, 5), dark, sx, 0, z));
        g.add(mesh(box(1.6, 1.0, 0.1), 0xd8c09a, 0, 1.6, -0.5), mesh(cyl(0.06, 0.06, 1.6, 5), dark, -0.7, 0.8, -0.5), mesh(cyl(0.06, 0.06, 1.6, 5), dark, 0.7, 0.8, -0.5));
        const boat = new THREE.Group(); boat.add(mesh(box(1.1, 0.4, 2.4), 0xc8603a, 0, 0.2, 0), mesh(cyl(0.05, 0.05, 1.8, 4), dark, 0, 1.1, 0), mesh(cone(0.6, 1.2, 3), white, 0.25, 1.2, 0));
        boat.position.set(1.8, 0, 5); I.boat = boat; g.add(boat, hitBox(f, 2.4, 2.5, 6));
      } else if (f.id === 'cards') {
        g.add(mesh(box(3.6, 2.4, 3.0), 0xe4d6bf, 0, 1.2, 0));
        const rf = mesh(cone(3.0, 1.6, 4), roof, 0, 3.2, 0); rf.rotation.y = Math.PI / 4; g.add(rf);
        g.add(mesh(box(1.0, 1.6, 0.08), dark, 0, 0.8, 1.52));
        I.cardSpin = mesh(box(1.0, 1.4, 0.06), mat(0xffd166, { emissive: new THREE.Color(0x6a4a10) }), 0, 4.9, 0); g.add(I.cardSpin, hitBox(f, 3.8, 5.5, 3.2));
      } else if (f.id === 'gallery') {
        g.add(mesh(box(4.2, 0.4, 3.0), stone, 0, 0.2, 0), mesh(box(3.6, 2.4, 2.4), white, 0, 1.6, -0.1));
        for (let i = 0; i < 4; i++) g.add(mesh(cyl(0.16, 0.18, 2.4, 8), white, -1.5 + i, 1.6, 1.25));
        g.add(mesh(G('dome', () => new THREE.SphereGeometry(1.4, 12, 6, 0, TAU, 0, Math.PI / 2)), roof, 0, 2.8, -0.1), hitBox(f, 4.2, 4.4, 3.2));
      } else if (f.id === 'puzzle') {
        g.add(mesh(box(3.0, 1.8, 2.4), wood, 0, 0.9, 0));
        const rf = mesh(box(3.4, 0.2, 2.8), roof, 0, 1.95, 0); rf.rotation.z = 0.12; g.add(rf);
        [[0, 0, 0xff7a6a], [1, 0, 0x7ab8ff], [0, 1, 0x8ad06a], [-1, 0, 0xffc04a]].forEach(([a, b, c]) => g.add(mesh(box(0.7, 0.7, 0.7), c, 1.9 + a * 0.4, 0.35 + b * 0.72, 1.3)));
        g.add(hitBox(f, 3.4, 2.6, 3));
      } else if (f.id === 'homework') {
        for (const sx of [-1.3, 1.3]) g.add(mesh(cyl(0.1, 0.1, 2.6, 5), dark, sx, 1.3, 0));
        g.add(mesh(box(2.8, 1.6, 0.12), 0xc89a6a, 0, 1.8, 0), mesh(box(3.1, 0.18, 0.4), roof, 0, 2.7, 0));
        for (let i = 0; i < 4; i++) g.add(mesh(box(0.5, 0.6, 0.02), [white, 0xfff0a0, 0xd8f0ff, 0xffd8e0][i], -0.9 + i * 0.6, 1.8 + (i % 2) * 0.15, 0.08));
        g.add(hitBox(f, 3.2, 3, 1.4));
      } else if (f.id === 'logic') {
        for (const [x, z, w, d] of [[-1.4, 0, 0.3, 2.8], [1.4, 0, 0.3, 2.8], [0, 1.4, 2.8, 0.3], [-0.5, -0.3, 1.2, 0.3], [0.6, 0.5, 0.3, 1.0], [0.2, -1.4, 1.6, 0.3]]) g.add(mesh(box(w, 0.9, d), 0x9a9488, x, 0.45, z));
        g.add(mesh(G('gem2', () => new THREE.OctahedronGeometry(0.4, 0)), mat(0xffd166, { emissive: new THREE.Color(0x6a5010) }), 0, 1.6, 0), hitBox(f, 3, 2, 3));
      } else if (f.id === 'tower') {
        g.add(mesh(cyl(1.5, 1.8, 2.4, 8), white, 0, 1.2, 0), mesh(cyl(1.25, 1.45, 2.2, 8), 0xe8dcc8, 0, 3.5, 0), mesh(cone(1.8, 2.0, 8), roof, 0, 5.6, 0));
        g.add(mesh(box(0.8, 1.4, 0.1), dark, 0, 0.7, 1.7), mesh(box(0.6, 0.6, 0.1), glow(P.window), 0, 3.6, 1.35), hitBox(f, 3.6, 6.6, 3.6));
      } else if (f.id === 'hive') {
        for (let i = 0; i < 4; i++) g.add(mesh(cyl(1.6 - i * 0.28, 1.7 - i * 0.28, 0.9, 6), i % 2 ? 0xe8a830 : 0xf2c040, 0, 0.45 + i * 0.85, 0));
        const hole = mesh(cyl(0.45, 0.45, 0.2, 6), 0x5a3a10, 0, 0.8, 1.45); hole.rotation.x = Math.PI / 2; g.add(hole, hitBox(f, 3.4, 4, 3.4));
      } else if (f.id === 'cave') {
        const rockC = S.snowPeak ? 0x8a9098 : P.rock;
        g.add(mesh(G('arch', () => new THREE.TorusGeometry(1.9, 0.75, 6, 10, Math.PI)), rockC, 0, 0.2, 0.6));
        const holeM = new THREE.MeshBasicMaterial({ color: 0x0a0a12 }); I.disposables.push(holeM);
        const hole = new THREE.Mesh(G('cavehole', () => new THREE.CircleGeometry(1.8, 12, 0, Math.PI)), holeM); hole.position.set(0, 0.2, 0.55); g.add(hole);
        g.add(mesh(G('caverock', () => new THREE.DodecahedronGeometry(2.6, 0)), rockC, 0, 1.2, -1.6));
        for (const sx of [-2.6, 2.6]) g.add(mesh(cyl(0.08, 0.1, 1.3, 5), dark, sx, 0.65, 1.0), mesh(sph(0.22, 6, 4), mat(0xffa040, { emissive: new THREE.Color(0xff7a20) }), sx, 1.45, 1.0));
        g.add(hitBox(f, 5, 4, 3));
      }
      place(g, f.x, f.y);
      if (f.id === 'dock') g.position.y = 0;
      if (f.id === 'home') g.position.y = I.homeY;
      f.lp = new THREE.Vector3(f.x, (f.id === 'home' ? I.homeY : f.id === 'dock' ? 0.6 : H(f.x, f.y)) + f.lh, -f.y);
    }
  }
  /* 家:外牆、屋頂、會開的門、從房間走出來時看到的室內 */
  function buildHome(g, f, roof, wood) {
    const P = I.P, W = 4.4, D = 4.4, Hh = 2.8, th = 0.16, wallC = 0xf0e3cc, dw = 1.15, dh = 2.0, side = (W - dw) / 2;
    I.homeY = Math.max(...[[0, 0], [-2, -2], [2, -2], [-2, 2], [2, 2], [0, 2.2], [0, -2.2]].map(([a, b]) => H(f.x + a, f.y + b)));
    g.add(mesh(box(W, Hh, th), wallC, 0, Hh / 2, -D / 2), mesh(box(th, Hh, D), wallC, -W / 2, Hh / 2, 0), mesh(box(th, Hh, D), wallC, W / 2, Hh / 2, 0));
    g.add(mesh(box(side, Hh, th), wallC, -(dw / 2 + side / 2), Hh / 2, D / 2), mesh(box(side, Hh, th), wallC, dw / 2 + side / 2, Hh / 2, D / 2), mesh(box(dw, Hh - dh, th), wallC, 0, dh + (Hh - dh) / 2, D / 2));
    g.add(mesh(box(W, th, D), 0xe8dcc6, 0, Hh, 0));
    const rf = mesh(cone(3.6, 2.0, 4), roof, 0, Hh + 1.0, 0); rf.rotation.y = Math.PI / 4; g.add(rf);
    g.add(mesh(box(W + 0.3, 0.25, D + 0.3), 0x9a8a78, 0, 0.12, 0));
    for (const sx of [-1.35, 1.35]) g.add(mesh(box(0.9, 0.8, 0.05), glow(P.window), sx, 1.6, D / 2 + 0.09));
    // 門:轉軸在左邊
    I.door = new THREE.Group(); I.door.position.set(-dw / 2, 0.25, D / 2);
    I.door.add(mesh(box(dw, dh - 0.25, 0.1), wood, dw / 2, (dh - 0.25) / 2, 0), mesh(sph(0.07, 6, 4), 0xe8c050, dw - 0.18, 0.95, 0.08));
    I.doorLining = mesh(G(`p${dw - 0.04},${dh - 0.3}`, () => new THREE.PlaneGeometry(dw - 0.04, dh - 0.3)), glow(0xc89a6a, 0.45), dw / 2, (dh - 0.25) / 2, -0.06);
    I.doorLining.rotation.y = Math.PI; I.door.add(I.doorLining);
    g.add(I.door);
    // 室內:牆內側自己發一點光(太陽在外面,不然室內一片黑)
    const inside = I.houseInside = new THREE.Group(), inC = 0xf3e6cf, inM = glow(inC, 0.55), o = 0.09;
    const lin = (w, h, x, y, z, ry, rx) => { const m = new THREE.Mesh(G(`p${w},${h}`, () => new THREE.PlaneGeometry(w, h)), inM); m.position.set(x, y, z); m.rotation.set(rx || 0, ry || 0, 0); inside.add(m); };
    lin(W - 0.2, Hh, 0, Hh / 2, -D / 2 + o, 0); lin(D - 0.2, Hh, -W / 2 + o, Hh / 2, 0, Math.PI / 2); lin(D - 0.2, Hh, W / 2 - o, Hh / 2, 0, -Math.PI / 2);
    lin(side, Hh, -(dw / 2 + side / 2), Hh / 2, D / 2 - o, Math.PI); lin(side, Hh, dw / 2 + side / 2, Hh / 2, D / 2 - o, Math.PI); lin(dw, Hh - dh, 0, dh + (Hh - dh) / 2, D / 2 - o, Math.PI);
    lin(W - 0.2, D - 0.2, 0, Hh - o, 0, 0, Math.PI / 2);
    const win = mat(0xbfe6ff, { emissive: new THREE.Color(0x8ac8f0) });
    for (const sx of [-1.35, 1.35]) { const wm = new THREE.Mesh(G('p0.9,0.8', () => new THREE.PlaneGeometry(0.9, 0.8)), win); wm.position.set(sx, 1.6, D / 2 - o - 0.01); wm.rotation.y = Math.PI; inside.add(wm); }
    inside.add(mesh(box(W - 0.4, 0.04, D - 0.4), glow(0xb88a5a, 0.5), 0, 0.27, 0), mesh(cyl(1.0, 1.0, 0.03, 16), 0xd8b0d0, 0, 0.3, 0.3));
    inside.add(mesh(box(1.4, 0.7, 0.6), 0x8a6040, -1.2, 0.62, -1.7), mesh(box(0.6, 0.4, 0.05), mat(0x2a3a5a, { emissive: new THREE.Color(0x2a4a7a) }), -1.2, 1.2, -1.85));
    inside.add(mesh(box(0.7, 1.4, 0.4), 0x9a7050, 1.6, 0.97, -1.85), mesh(box(0.9, 0.06, 0.6), 0x8a6040, 1.5, 0.6, 1.4));
    inside.visible = I.inRoom; I.doorLining.visible = I.inRoom;
    g.add(inside, hitBox(f, 4.8, 4.6, 4.8));
  }

  /* ---------------- 各系列的地標 ---------------- */
  function buildLandmarks() {
    I.floaters = []; I.aurora = null;
    const S = I.S, P = I.P, T = I.T, m = S.mtn, gr = () => new THREE.Group();
    const add = (o, x, y, yo = 0) => { place(o, x, y); o.position.y += yo; return o; };
    const [ax, ay] = SPOTS.A, [cx, cy] = SPOTS.C, [dx, dy] = SPOTS.D;
    const float = (o, ph) => { o.userData.base = o.position.y; o.userData.ph = ph; I.floaters.push(o); };
    if (I.seriesId === 'taiwan') {   // 溪上的小木橋
      const br = gr(); br.add(mesh(box(1.4, 0.15, 2.6), 0xa8794e, 0, 0.35, 0)); for (const sx of [-0.65, 0.65]) br.add(mesh(box(0.08, 0.5, 2.6), 0x7a5636, sx, 0.6, 0)); br.rotation.y = 0.2; add(br, -6.2, 6.2, -0.1);
    }
    if (I.seriesId === 'china') {   // 太極池、浮石、雲
      const p = gr(), r = 2.2, dk = 0x2a3a4a, lt = 0xf2efe6;
      p.add(mesh(G('yin', () => new THREE.CylinderGeometry(r, r, 0.06, 24, 1, false, 0, Math.PI)), dk, 0, 0.05, 0), mesh(G('yang', () => new THREE.CylinderGeometry(r, r, 0.06, 24, 1, false, Math.PI, Math.PI)), lt, 0, 0.05, 0));
      p.add(mesh(cyl(r / 2, r / 2, 0.08, 16), dk, 0, 0.06, r / 2), mesh(cyl(r / 2, r / 2, 0.08, 16), lt, 0, 0.06, -r / 2), mesh(cyl(0.3, 0.3, 0.1, 10), lt, 0, 0.08, r / 2), mesh(cyl(0.3, 0.3, 0.1, 10), dk, 0, 0.08, -r / 2));
      const rim = mesh(G('rim', () => new THREE.TorusGeometry(r + 0.15, 0.15, 4, 24)), 0x9a9488, 0, 0.08, 0); rim.rotation.x = Math.PI / 2; p.add(rim); add(p, ax, ay);
      const n = Math.round(4 * T.deco) + 1;
      for (let i = 0; i < n; i++) {
        const fr = gr(); fr.add(mesh(G(`fr${i % 2}`, () => new THREE.DodecahedronGeometry(1 + (i % 2) * 0.5, 0)), P.rock), mesh(cone(0.6, 1.2, 5), P.crownA, 0, 1.1, 0));
        const a = i / n * TAU; fr.position.set(m.x + Math.cos(a) * 9, 12 + (i % 3) * 2, -(m.y + 3 + Math.sin(a) * 5)); I.world.add(fr); float(fr, a);
      }
      for (let i = 0; i < Math.round(6 * T.deco); i++) { const c = mesh(sph(2 + hash(i, 2) * 2, 8, 5), mat(0xffffff, { transparent: true, opacity: 0.85 }), -20 + i * 8, 9 + hash(i, 3) * 4, -(18 + hash(i, 5) * 14)); c.scale.y = 0.45; I.world.add(c); float(c, i); }
    }
    if (I.seriesId === 'greek') {   // 兩支琴臂尖端的神殿石柱
      for (const [x, y] of [[17, 29], [-17, 29]]) {
        const ring = gr(); ring.add(mesh(cyl(2.4, 2.6, 0.3, 10), 0xe8e2d4, 0, 0.15, 0));
        for (let i = 0; i < 8; i++) { if (i === 3 && x > 0) continue; const a = i / 8 * TAU, short = i === 5; ring.add(mesh(cyl(0.2, 0.24, short ? 1.2 : 2.4, 8), 0xf2efe6, Math.cos(a) * 2, short ? 0.8 : 1.4, Math.sin(a) * 2)); }
        add(ring, x, y);
      }
    }
    if (I.seriesId === 'western') {   // 巨石陣、山頂古堡
      const sc = gr(); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, s = mesh(box(0.6, 1.8 + (i % 2) * 0.5, 0.4), 0x8a8c90, Math.cos(a) * 2, 0.9, Math.sin(a) * 2); s.rotation.y = -a; sc.add(s); }
      sc.add(mesh(box(2.2, 0.35, 0.5), 0x8a8c90, 0, 2.2, -2)); add(sc, ax, ay);
      const ct = gr(); ct.add(mesh(cyl(1.3, 1.5, 3.6, 8), 0x8a8a8a, 0, 1.8, 0)); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; ct.add(mesh(box(0.5, 0.5, 0.5), 0x8a8a8a, Math.cos(a) * 1.2, 3.85, Math.sin(a) * 1.2)); }
      ct.add(mesh(cone(0.9, 1.6, 8), P.roof, 0, 4.4, 0)); add(ct, m.x, m.y - 1);
    }
    if (I.seriesId === 'cthulhu') {   // 沉沒古城的石門、扭曲尖塔、發光的球
      const gate = gr(); gate.add(mesh(box(0.8, 3.2, 0.8), 0x4a5a5a, -1.4, 1.4, 0), mesh(box(0.8, 3.6, 0.8), 0x4a5a5a, 1.4, 1.6, 0)); const top = mesh(box(4, 0.7, 0.9), 0x4a5a5a, 0, 3.4, 0); top.rotation.z = 0.12; gate.add(top); gate.rotation.y = 0.4; add(gate, ax, ay, -0.4);
      const sg = gr(), spire = mesh(G('spire', () => new THREE.ConeGeometry(1.2, 5, 5, 3)), mat(0x3a4a5a, { emissive: new THREE.Color(0x0a2a3a) }), 0, 2.5, 0); spire.rotation.z = 0.15; sg.add(spire); add(sg, m.x, m.y);
      const og = gr(); og.add(mesh(sph(0.5, 8, 6), mat(0x7affd8, { emissive: new THREE.Color(0x2affb0) }))); add(og, cx, cy, 1.6); float(og, 1);
    }
    if (I.seriesId === 'norse') {   // 世界樹、符文石、極光
      const t = gr(); t.add(mesh(cyl(0.6, 1.0, 4.5, 7), 0x6b4a32, 0, 2.2, 0));
      for (let i = 0; i < 5; i++) t.add(mesh(G(`yg${i % 2}`, () => new THREE.IcosahedronGeometry(1.8 + (i % 2) * 0.4, 0)), 0x4f8a5a, Math.cos(i * 1.3) * 1.6, 4.8 + (i % 3) * 0.6, Math.sin(i * 1.3) * 1.6));
      add(t, m.x, m.y + 1);
      const rs = gr(); for (let i = 0; i < 3; i++) { const s = mesh(box(0.7, 1.6 + i * 0.3, 0.35), 0x7a8088, -1.2 + i * 1.2, 0.8, 0); s.rotation.y = 0.3 - i * 0.2; rs.add(s, mesh(box(0.08, 0.9, 0.02), mat(0x7ad8ff, { emissive: new THREE.Color(0x2a8ab0) }), -1.2 + i * 1.2, 0.9, 0.19)); } add(rs, ax, ay);
      if (T.deco >= 1) {
        const ag = new THREE.PlaneGeometry(140, 22, 20, 1), cols = [], pa = ag.attributes.position;
        for (let i = 0; i < pa.count; i++) { const c = new THREE.Color(pa.getY(i) > 0 ? 0x7a5aff : 0x3affb0); cols.push(c.r, c.g, c.b); pa.setZ(i, Math.sin(pa.getX(i) * 0.08) * 8); }
        ag.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
        const am = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
        I.aurora = new THREE.Mesh(ag, am); I.aurora.position.set(0, 45, -110); I.world.add(I.aurora); I.disposables.push(ag, am);
      }
    }
    if (I.seriesId === 'paleo') {   // 恐龍骨架、菊石化石、火山口的熔岩
      const bones = gr(), bone = 0xf0e8d6, spine = mesh(cyl(0.18, 0.18, 5, 6), bone, 0, 0.3, 0); spine.rotation.z = Math.PI / 2; bones.add(spine);
      for (let i = 0; i < 5; i++) { const r = mesh(G(`rib${i}`, () => new THREE.TorusGeometry(1.2 - Math.abs(i - 2) * 0.15, 0.1, 4, 10, Math.PI)), bone, -1.8 + i * 0.9, 0.3, 0); r.rotation.y = Math.PI / 2; bones.add(r); }
      bones.add(mesh(G('skull', () => new THREE.DodecahedronGeometry(0.8, 0)), bone, 3, 0.6, 0)); bones.rotation.y = 0.5; add(bones, ax, ay);
      const amg = gr(); amg.add(mesh(G('ammo', () => new THREE.TorusGeometry(0.8, 0.35, 6, 14)), 0xc8a070, 0, 0.9, 0)); add(amg, cx, cy);
      const lg = gr(), lava = mesh(sph(1.3, 8, 4), mat(0xff6a2a, { emissive: new THREE.Color(0xff4a10) })); lava.scale.y = 0.3; lg.add(lava); add(lg, m.x, m.y, 0.3);
    }
    if (I.seriesId === 'element') {   // 四瓣尖端的元素光球
      for (const [c, x, y] of [[0xff6a3a, 13, 18], [0x9af0c0, -13, 18], [0x5ac8ff, -16, -13], [0xd8a050, 15, -15]]) {
        if (rnAt(x, y) > 0.9) continue;
        const o = gr(), b = mesh(sph(0.6, 10, 8), mat(c, { emissive: new THREE.Color(c).multiplyScalar(0.6) }), 0, 2.2, 0);
        o.add(mesh(cyl(0.5, 0.7, 1.2, 6), 0x8a8494, 0, 0.6, 0), b); add(o, x, y); b.userData.base = 2.2; b.userData.ph = x; I.floaters.push(b);
      }
    }
    if (I.seriesId === 'zodiac') {   // 北山腳的十二星座石、觀星台
      const ring = gr();
      for (let i = 0; i < 12; i++) {
        const a = -Math.PI / 2 + (i + 0.5) / 12 * TAU * 0.86 + 0.44, x = Math.cos(a) * 6.2, z = Math.sin(a) * 6.2, y0 = H(m.x + x, m.y - z);
        const s = mesh(box(0.5, 1.4, 0.3), 0x8a88b8, x, y0 + 0.7, z); s.rotation.y = -a + Math.PI / 2;
        ring.add(s, mesh(sph(0.16, 6, 4), mat(0xfff2b0, { emissive: new THREE.Color(0xffe070) }), x, y0 + 1.6, z));
      }
      ring.position.set(m.x, 0, -m.y); I.world.add(ring);
      const obs = gr(); obs.add(mesh(cyl(1.4, 1.5, 1.6, 10), 0xe8e4f4, 0, 0.8, 0), mesh(G('dome', () => new THREE.SphereGeometry(1.4, 12, 6, 0, TAU, 0, Math.PI / 2)), 0x5a5aa8, 0, 1.6, 0));
      const tel = mesh(cyl(0.18, 0.22, 1.6, 6), 0x3a3a5a, 0.5, 2.6, 0); tel.rotation.z = -0.8; obs.add(tel); add(obs, ax, ay);
    }
    if (I.seriesId === 'flower') {   // 山頂的大花、花圃
      const fl = gr(); fl.add(mesh(cyl(0.25, 0.35, 3, 6), 0x5a9a4a, 0, 1.5, 0));
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, p = mesh(sph(1.0, 8, 5), 0xff8fb0, Math.cos(a) * 1.3, 3.1, Math.sin(a) * 1.3); p.scale.set(1, 0.35, 0.7); p.rotation.y = -a; fl.add(p); }
      fl.add(mesh(sph(0.6, 8, 6), 0xffd166, 0, 3.3, 0)); add(fl, m.x, m.y);
      for (const [x, y] of [[ax, ay], [cx, cy], [dx, dy]]) { const bed = gr(); bed.add(mesh(cyl(1.4, 1.5, 0.3, 10), 0x8a6040, 0, 0.15, 0)); for (let i = 0; i < 7; i++) bed.add(mesh(sph(0.28, 6, 4), [0xff8fb0, 0xffd166, 0xb28cff, 0xff9f5a, 0xffffff][i % 5], Math.cos(i) * 0.9, 0.45, Math.sin(i) * 0.9)); add(bed, x, y); }
    }
  }
  /* 星座島的星空(中、高畫質) */
  function buildSky() {
    I.stars = null;
    if (!I.S.stars || I.T.deco < 1) return;
    const N = 300, pos = new Float32Array(N * 3), R = rng(7);
    for (let i = 0; i < N; i++) { const a = R() * TAU, e = 0.15 + R() * 1.2, r = 260; pos[i * 3] = Math.cos(a) * Math.cos(e) * r; pos[i * 3 + 1] = Math.sin(e) * r; pos[i * 3 + 2] = Math.sin(a) * Math.cos(e) * r; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const m = new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.85 });
    I.stars = new THREE.Points(g, m); I.world.add(I.stars); I.disposables.push(g, m);
  }

  /* ---------------- 守護獸 ----------------
     先放一隻程式畫的小獸(系列的顏色),守護獸的插畫載好就換成插畫(和房間一樣是一張 Sprite)。
     file:// 下圖片進不了 WebGL,就一直是小獸。 */
  function buildPet() {
    const pet = I.pet, c = I.S.char, belly = mix(c, 0xffffff, 0.6), g = new THREE.Group();
    const body = mesh(sph(0.48, 10, 8), c, 0, 0.55, 0); body.scale.set(1, 0.9, 1.1); g.add(body, mesh(sph(0.3, 8, 6), belly, 0, 0.5, 0.3));
    const head = new THREE.Group(); head.position.set(0, 1.15, 0.12); head.add(mesh(sph(0.42, 10, 8), c));
    for (const sx of [-0.25, 0.25]) head.add(mesh(cone(0.13, 0.32, 5), c, sx, 0.38, 0), mesh(sph(0.065, 6, 4), 0x16161e, sx * 0.7, 0.04, 0.37));
    head.add(mesh(sph(0.1, 6, 4), belly, 0, -0.08, 0.38));
    g.add(head, mesh(sph(0.16, 6, 4), c, 0, 0.55, -0.55)); g.userData.head = head; g.userData.body = body;
    I.world.add(g); pet.group = g; pet.sprite = null; pet.shadow = null;
    if (!I.T.shadow) {
      const sm = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.22, depthWrite: false });
      const sh = new THREE.Mesh(G('petsh', () => new THREE.CircleGeometry(0.6, 12)), sm); sh.rotation.x = -Math.PI / 2; I.world.add(sh); pet.shadow = sh; I.disposables.push(sm);
    }
    const src = I.petImg;
    if (src && !/^file:/.test(location.protocol)) {
      new THREE.TextureLoader().load(src, tex => {
        if (pet.group !== g) { tex.dispose(); return; }   // 已經換了一座島
        const sm = new THREE.SpriteMaterial({ map: tex, transparent: true, alphaTest: 0.08 });
        const sp = new THREE.Sprite(sm), a = tex.image && tex.image.height ? tex.image.width / tex.image.height : 1;
        sp.scale.set(1.9 * a, 1.9, 1); sp.position.y = 0.95; sp.center.set(0.5, 0.5);
        g.children.forEach(o => { o.visible = false; }); g.add(sp); pet.sprite = sp; I.disposables.push(sm);
      }, undefined, () => { /* 載不到就留著小獸 */ });
    }
    syncPet();
  }
  function syncPet() {
    const pet = I.pet, f = FID.home;
    let h = H(pet.x, pet.y);
    if (Math.abs(pet.x - f.x) < 2.2 && Math.abs(pet.y - f.y) < 2.2) h = Math.max(h, I.homeY + 0.29);
    pet.group.position.set(pet.x, h, -pet.y);
    pet.group.rotation.y = pet.face;
    if (pet.shadow) pet.shadow.position.set(pet.x, h + 0.04, -pet.y);
  }
  function walkTo(x, y, onArrive) {
    const pet = I.pet;
    if (rnAt(x, y) > 0.93) { const th = Math.atan2(y, x), r = shoreAt(th) * 0.9; x = Math.cos(th) * r; y = Math.sin(th) * r; }
    let crosses = false;   // 直直走會碰到海(海灣、峽灣)就先繞到島中間
    for (let i = 1; i < 16; i++) { const t = i / 16; if (rnAt(pet.x + (x - pet.x) * t, pet.y + (y - pet.y) * t) > 0.93) { crosses = true; break; } }
    pet.way = crosses ? [[HUB.x, HUB.y], [x, y]] : [[x, y]];
    pet.arrive = onArrive || null;
    hideSheet();
  }
  function stepPet(dt) {
    const pet = I.pet;
    const kx = (I.keys.ArrowRight || I.keys.d ? 1 : 0) - (I.keys.ArrowLeft || I.keys.a ? 1 : 0);
    const ky = (I.keys.ArrowUp || I.keys.w ? 1 : 0) - (I.keys.ArrowDown || I.keys.s ? 1 : 0);
    if (kx || ky) { const l = Math.hypot(kx, ky); pet.way = [[pet.x + kx / l * 2, pet.y + ky / l * 2]]; pet.arrive = null; }
    if (!pet.way.length) { pet.walk = 0; return; }
    const [tx, ty] = pet.way[0], dx = tx - pet.x, dy = ty - pet.y, d = Math.hypot(dx, dy), step = SPEED * dt;
    if (d <= step) { pet.x = tx; pet.y = ty; pet.way.shift(); if (!pet.way.length && pet.arrive) { const f = pet.arrive; pet.arrive = null; f(); } }
    else { pet.x += dx / d * step; pet.y += dy / d * step; pet.face = Math.atan2(dx, -dy); }
    if (rnAt(pet.x, pet.y) > 0.95) { const th = Math.atan2(pet.y, pet.x), r = shoreAt(th) * 0.95; pet.x = Math.cos(th) * r; pet.y = Math.sin(th) * r; }
    pet.walk += dt * 11;
  }

  /* ---------------- 名牌(DOM 按鈕,點了直接走過去) ---------------- */
  function placeTags() {
    I.tags.innerHTML = FAC.map(f => `<button class="isl-tag" type="button" data-fac="${f.id}">${escapeHtml(f.name)}</button>`).join('');
    I.tagEls = [...I.tags.children];
  }
  const tmpV = () => I._v || (I._v = new THREE.Vector3());
  function updateTags() {
    const w = I.view.clientWidth, h = I.view.clientHeight, near = nearestFac(), v = tmpV();
    I.tags.classList.toggle('is-off', I.inRoom || !!I.camAnim);
    FAC.forEach((f, i) => {
      const b = I.tagEls[i]; if (!b || !f.lp) return;
      v.copy(f.lp).project(I.camera);
      if (v.z > 1 || Math.abs(v.x) > 1.1 || Math.abs(v.y) > 1.1) { b.style.transform = 'translate(-9999px,0)'; return; }
      b.style.transform = `translate(${(v.x * 0.5 + 0.5) * w}px,${(-v.y * 0.5 + 0.5) * h}px) translate(-50%,-100%)`;
      b.classList.toggle('is-near', near === f);
    });
  }

  /* ---------------- 鏡頭 ---------------- */
  function roomCam() { const f = FID.home, y = I.homeY; return { pos: new THREE.Vector3(f.x + 0.35, y + 1.65, -f.y - 1.95), look: new THREE.Vector3(f.x, y + 1.05, -f.y + 2.2) }; }
  function overviewCam() {
    const a = I.view.clientWidth / Math.max(1, I.view.clientHeight), half = THREE.MathUtils.degToRad(20), hh = Math.atan(Math.tan(half) * a);
    const D = 40 / Math.tan(Math.min(half, hh)) * 0.82, e = THREE.MathUtils.degToRad(55);
    return { pos: new THREE.Vector3(0, Math.sin(e) * D, Math.cos(e) * D - 2), look: new THREE.Vector3(0, 0, -2) };
  }
  function followCam() {
    const portrait = I.view.clientHeight > I.view.clientWidth * 1.1, z = I.zoom * (portrait ? 1.35 : 1), p = I.pet, h = H(p.x, p.y);
    return { pos: new THREE.Vector3(p.x, h + 12 * z, -p.y + 13.5 * z), look: new THREE.Vector3(p.x, h + 0.8, -p.y - 2) };
  }
  const camTarget = () => I.camMode === 'overview' ? overviewCam() : I.inRoom ? roomCam() : followCam();
  function setCam(mode, snap) {
    I.camMode = mode;
    const b = I.root && I.root.querySelector('[data-do="view"]');
    if (b) b.textContent = mode === 'overview' ? '跟著我' : '看全島';
    if (snap) { const t = camTarget(); I.camPos.copy(t.pos); I.camLook.copy(t.look); }
  }
  const ease = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const still = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };

  /* ---------------- 從房間開門出來 ---------------- */
  const ROOM_PET = [-1.15, -9.5];
  function startInRoom() {
    I.inRoom = true; I.doorOpen = I.doorTarget = 0;
    if (I.houseInside) { I.houseInside.visible = true; I.doorLining.visible = true; }
    I.pet.x = ROOM_PET[0]; I.pet.y = ROOM_PET[1]; I.pet.way = []; I.pet.face = Math.PI;
    setCam('follow'); const r = roomCam(); I.camPos.copy(r.pos); I.camLook.copy(r.look);
    syncPet();
    clearTimeout(I._openT); I._openT = setTimeout(openDoor, 450);
  }
  function openDoor() {
    if (!I.inRoom || I.camAnim) return;
    I.doorTarget = 1;
    const f = FID.home, y = I.homeY, r = roomCam(), o = overviewCam();
    const mid = new THREE.Vector3(f.x, y + 2.4, -f.y + 6.5), midLook = new THREE.Vector3(f.x, y + 1, -f.y + 16);
    const done = () => {
      I.inRoom = false; I.houseInside.visible = false; I.doorLining.visible = false; I.dismissed = FID.home;
      setCam('overview'); hint('這是你的島!點地面走路,點名牌直接走過去', 2600);
      clearTimeout(I._followT); I._followT = setTimeout(() => { if (I.camMode === 'overview' && !I.camAnim && live()) setCam('follow'); }, 2400);
    };
    setTimeout(() => walkTo(f.x, f.y - 3.4), 500);
    if (still()) { I.doorOpen = 1; done(); setCam('follow', true); return; }
    I.camAnim = { t: 0, dur: 3.2, f: t => {
      if (t < 0.12) { I.camPos.copy(r.pos); I.camLook.copy(r.look); return; }
      const u = (t - 0.12) / 0.88;
      if (u < 0.35) { const k = ease(u / 0.35); I.camPos.lerpVectors(r.pos, mid, k); I.camLook.lerpVectors(r.look, midLook, k); }
      else { const k = ease((u - 0.35) / 0.65); I.camPos.lerpVectors(mid, o.pos, k); I.camLook.lerpVectors(midLook, o.look, k); }
    }, done };
  }

  /* ---------------- 設施:門口的說明、進去 ---------------- */
  function nearestFac() {
    if (I.inRoom) return null; let best = null, bd = 3.4;
    for (const f of FAC) { const d = Math.hypot(I.pet.x - f.ax, I.pet.y - f.ay); if (d < bd) { bd = d; best = f; } }
    return best;
  }
  function goFac(f) { if (I.inRoom || I.camAnim) return; walkTo(f.ax, f.ay, () => { I.dismissed = null; I.pet.face = Math.PI; showSheet(f); }); }
  /* 這一格現在進不進得去、進不去的話為什麼(用學生端自己的判斷) */
  function facState(f) {
    const A = app();
    if (f.game) {
      if (!A.arcadeOn()) return { maint: true, why: '遊戲大廳正在維護中' };
      if (A.gameOff(f.game)) return { maint: true, why: '這個遊戲正在維護中' };
      return {};
    }
    if (f.go === 'store') {
      const k = ['shopRoom', 'shopFruit', 'shop'].find(x => A.tabState(x, I.pending).live);
      return k ? { tab: k, maint: A.tabMaint(k) } : { why: '老師還沒上架東西' };
    }
    if (f.go && f.go !== 'pet') {
      const s = A.tabState(f.go, I.pending);
      if (!s.live) return { why: { homework: '現在沒有要交的作業', war: '蜂巢戰紀現在沒有在打' }[f.go] || '老師還沒打開' };
      return { tab: f.go, maint: !!s.maint, badge: s.badge };
    }
    return {};
  }
  function showSheet(f) {
    if (f.id === 'stone') { openModal('tp'); return; }
    I.sheetFac = f;
    const s = facState(f), sh = I.root.querySelector('.isl-sheet');
    const btns = f.pick
      ? f.pick.map(([k, n]) => { const t = app().tabState(k, I.pending); return `<button class="isl-btn is-main" type="button" data-do="enter" data-tab="${k}" ${t.live ? '' : 'disabled'}>${n}${t.badge ? `<span class="isl-badge">${t.badge}</span>` : ''}</button>`; }).join('')
      : `<button class="isl-btn is-main" type="button" data-do="enter" ${s.why && !s.maint ? 'disabled' : ''}>${f.id === 'home' ? '回房間' : '進去'}${s.badge ? `<span class="isl-badge">${s.badge}</span>` : ''}</button>`;
    sh.innerHTML = `<h3>${escapeHtml(f.name)}</h3><p class="isl-sub">${escapeHtml(f.orig)}</p>
      ${s.why ? `<p class="isl-why">${escapeHtml(s.why)}</p>` : ''}
      <div class="isl-row">${btns}<button class="isl-btn" type="button" data-do="dismiss">先不要</button></div>`;
    sh.classList.add('is-show');
  }
  function hideSheet() { const sh = I.root && I.root.querySelector('.isl-sheet'); if (sh) sh.classList.remove('is-show'); I.sheetFac = null; }
  function enter(f, tab) {
    const A = app();
    hideSheet();
    if (f.id === 'home') { A.setTab('pet'); return; }
    if (f.game) { A.setTab('arcade'); if (A.arcadeOn() && !A.gameOff(f.game)) ArcHub.open(f.game); return; }
    const t = tab || facState(f).tab;
    if (t) { A.dockOpen = A.groupOf(t); A.setTab(t); }
  }

  /* ---------------- 視窗:傳送石 ---------------- */
  function openModal(kind) {
    hideSheet(); I.modal = kind;
    const box = I.root.querySelector('.isl-modal');
    if (kind === 'tp') {
      box.innerHTML = `<div class="isl-panel" role="dialog" aria-modal="true" aria-label="傳送石">
        <div class="isl-head"><h3>傳送石</h3><button class="gs-x" type="button" data-do="close" aria-label="關閉"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button></div>
        <p class="isl-sub">選一個地方,馬上傳送到門口。</p>
        <div class="isl-grid">${FAC.filter(f => f.id !== 'stone').map(f => `<button class="isl-btn is-tp" type="button" data-do="tp" data-fac="${f.id}"><b>${escapeHtml(f.name)}</b><small>${escapeHtml(f.orig)}</small></button>`).join('')}</div>
      </div>`;
    }
    box.hidden = false;
    const first = box.querySelector('.is-tp, .isl-btn'); if (first) first.focus({ preventScroll: true });
  }
  function closeModal() { I.modal = null; const box = I.root && I.root.querySelector('.isl-modal'); if (box) { box.hidden = true; box.innerHTML = ''; } }
  function teleport(f) {
    closeModal(); flash();
    setTimeout(() => {
      const p = I.pet; p.x = f.ax; p.y = f.ay; p.way = []; p.face = Math.PI;
      if (I.camMode !== 'overview') setCam('follow', true);
      burst(f.ax, f.ay); setTimeout(() => { if (live()) showSheet(f); }, 350);
    }, 220);
  }
  function burst(x, y) {
    const m = new THREE.Mesh(G('ring', () => new THREE.RingGeometry(0.3, 0.55, 24)), new THREE.MeshBasicMaterial({ color: 0x9ff0ff, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, H(x, y) + 0.08, -y); I.world.add(m); I.bursts.push({ m, t: 0 });
  }
  function flash() { const f = I.root.querySelector('.isl-flash'); if (!f || still()) return; f.classList.add('is-on'); setTimeout(() => f.classList.remove('is-on'), 230); }
  function hint(text, ms) {
    const h = I.root.querySelector('.isl-hint'); if (!h) return;
    h.textContent = text; h.classList.add('is-show'); clearTimeout(I._hintT);
    if (ms) I._hintT = setTimeout(() => h.classList.remove('is-show'), ms);
  }
  function toggleRail(v) {
    I.railOpen = v == null ? !I.railOpen : v;
    I.root.classList.toggle('is-rail', I.railOpen);
    const b = I.root.querySelector('.gs-rail-btn'); if (b) b.setAttribute('aria-expanded', I.railOpen);
  }
  function setTier(id) {
    I.tierId = id;
    try { localStorage.setItem('island-gfx', id); } catch (e) { /* 無痕模式 */ }
    build();
    const b = I.root.querySelector('[data-do="gfx"]'); if (b) b.textContent = `畫質:${I.T.name}`;
  }

  /* ---------------- 點擊、拖曳、縮放 ---------------- */
  function wireCanvas(el) {
    const pts = new Map();
    let down = null, pinch0 = 0, zoom0 = 1;
    el.addEventListener('pointerdown', e => {
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 1) down = { x: e.clientX, y: e.clientY, t: e.timeStamp };
      if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); zoom0 = I.zoom; down = null; }
    });
    el.addEventListener('pointermove', e => {
      if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 2 && pinch0) { const [a, b] = [...pts.values()]; I.zoom = clamp(zoom0 * pinch0 / Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)), 0.55, 1.9); }
    });
    const up = e => {
      pts.delete(e.pointerId); if (pts.size < 2) pinch0 = 0;
      if (!down) return; const d = Math.hypot(e.clientX - down.x, e.clientY - down.y), dt = e.timeStamp - down.t; down = null;
      if (d < 12 && dt < 600) tap(e.clientX, e.clientY);
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', e => { pts.delete(e.pointerId); down = null; pinch0 = 0; });
    el.addEventListener('wheel', e => { e.preventDefault(); I.zoom = clamp(I.zoom * (1 + e.deltaY * 0.001), 0.55, 1.9); }, { passive: false });
  }
  function tap(cx, cy) {
    if (I.camAnim || I.inRoom) return;
    if (I.railOpen) { toggleRail(false); return; }
    const el = I.renderer.domElement, r = el.getBoundingClientRect();
    const ndc = new THREE.Vector2((cx - r.left) / r.width * 2 - 1, -(cy - r.top) / r.height * 2 + 1);
    I.ray.setFromCamera(ndc, I.camera);
    const fh = I.ray.intersectObjects(I.facMeshes, false);
    if (fh.length) {
      const f = FID[fh[0].object.userData.fac];
      if (f.id === 'stone' && Math.hypot(I.pet.x - f.ax, I.pet.y - f.ay) < 3) openModal('tp'); else goFac(f);
      return;
    }
    const o = I.ray.ray.origin, dv = I.ray.ray.direction; if (dv.y >= -0.01) return;
    let hy = 1, px = 0, pz = 0;
    for (let i = 0; i < 4; i++) { const t = (hy - o.y) / dv.y; px = o.x + dv.x * t; pz = o.z + dv.z * t; hy = Math.max(0, H(px, -pz)); }
    walkTo(px, -pz); burst(px, -pz);
  }
  function click(e) {
    const t = e.target, d = t.closest('[data-do],[data-fac]');
    if (d && d.disabled) return;
    if (d && d.dataset.do) {
      const k = d.dataset.do;
      if (k === 'rail') return toggleRail();
      if (k === 'view') return setCam(I.camMode === 'overview' ? 'follow' : 'overview');
      if (k === 'stone') return openModal('tp');
      if (k === 'gfx') { const i = TIERS.findIndex(x => x.id === I.tierId); return setTier(TIERS[(i + 1) % TIERS.length].id); }
      if (k === 'close') return closeModal();
      if (k === 'dismiss') { I.dismissed = I.sheetFac; return hideSheet(); }
      if (k === 'enter') return I.sheetFac && enter(I.sheetFac, d.dataset.tab);
      if (k === 'tp') return teleport(FID[d.dataset.fac]);
    }
    if (d && d.dataset.fac && d.classList.contains('isl-tag')) return goFac(FID[d.dataset.fac]);
    if (I.modal && !t.closest('.isl-panel')) return closeModal();
    if (I.railOpen && !t.closest('.side-rail') && !t.closest('.gs-rail-btn')) toggleRail(false);
  }
  function key(e, down) {
    if (!live() || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test((e.target || {}).tagName)) return;
    if (down && e.key === 'Escape') {
      if (I.modal) closeModal(); else if (I.railOpen) toggleRail(false); else if (I.sheetFac) { I.dismissed = I.sheetFac; hideSheet(); } else return;
      e.preventDefault(); return;
    }
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'w', 'a', 's', 'd'].includes(k)) return;
    if (I.modal || I.inRoom || I.camAnim) return;
    I.keys[k] = down; e.preventDefault();
  }

  /* ---------------- 每一幀 ---------------- */
  const live = () => !!(I.root && I.root.isConnected);
  function resize() {
    const w = I.view.clientWidth || 1, h = I.view.clientHeight || 1;
    if (w === I._w && h === I._h) return;
    I._w = w; I._h = h;
    I.renderer.setSize(w, h, false);
    I.camera.aspect = w / h;
    I.camera.fov = h > w * 1.1 ? 50 : 40;   // 直拿放寬一點
    I.camera.updateProjectionMatrix();
  }
  function start() {
    if (I.raf) return;
    I.last = 0;
    const loop = now => {
      if (!live()) { I.raf = 0; I.keys = {}; return; }
      I.raf = requestAnimationFrame(loop);
      if (document.hidden) return;
      if (!I.last) I.last = now;
      let dt = (now - I.last) / 1000;
      if (I.T.fps < 60 && dt < 1 / I.T.fps - 0.004) return;   // 省電:30 fps
      I.last = now; dt = Math.min(dt, 0.12); I.time += dt;
      frame(dt);
    };
    I.raf = requestAnimationFrame(loop);
  }
  function frame(dt) {
    const pet = I.pet, time = I.time;
    resize();
    stepPet(dt); syncPet();
    const moving = pet.way.length > 0;
    pet.group.position.y += moving ? Math.abs(Math.sin(pet.walk)) * 0.12 : Math.sin(time * 2) * 0.02;
    if (!pet.sprite) { pet.group.userData.head.rotation.z = moving ? Math.sin(pet.walk) * 0.08 : 0; }
    I.doorOpen += (I.doorTarget - I.doorOpen) * Math.min(1, dt * 4); if (I.door) I.door.rotation.y = -I.doorOpen * 1.75;
    if (I.camAnim) { I.camAnim.t += dt / I.camAnim.dur; if (I.camAnim.t >= 1) { I.camAnim.f(1); const d = I.camAnim.done; I.camAnim = null; d(); } else I.camAnim.f(I.camAnim.t); }
    else { const t = camTarget(), k = Math.min(1, dt * (I.inRoom ? 10 : 3.2)); I.camPos.lerp(t.pos, k); I.camLook.lerp(t.look, k); }
    I.camera.position.copy(I.camPos); I.camera.lookAt(I.camLook);
    if (I.T.shadow) { I.sun.position.set(I.camLook.x - 30, 60, I.camLook.z + 40); I.sun.target.position.copy(I.camLook); }
    if (I.waterMat && I.waterMat.uniforms) I.waterMat.uniforms.t.value = time;
    if (I.foam) I.foam.material.opacity = 0.28 + Math.sin(time * 1.4) * 0.1;
    if (I.stoneGem) { I.stoneGem.rotation.y += dt * 1.2; I.stoneGem.position.y = 1.5 + Math.sin(time * 2) * 0.12; }
    if (I.cardSpin) I.cardSpin.rotation.y += dt * 1.5;
    for (const f of I.floaters) f.position.y = f.userData.base + Math.sin(time * 0.8 + f.userData.ph) * 0.5;
    if (I.aurora) I.aurora.material.opacity = 0.25 + Math.sin(time * 0.5) * 0.1;
    if (I.boat) { I.boat.position.y = Math.sin(time * 1.6) * 0.08; I.boat.rotation.z = Math.sin(time * 1.2) * 0.05; }
    I.bursts = I.bursts.filter(b => {
      b.t += dt; const s = 1 + b.t * 5; b.m.scale.set(s, s, s); b.m.material.opacity = Math.max(0, 0.9 - b.t * 1.6);
      if (b.t > 0.6) { I.world.remove(b.m); b.m.material.dispose(); return false; }
      return true;
    });
    if (!I.inRoom && !I.camAnim && !I.modal) {
      const nf = nearestFac();
      if (nf && !pet.way.length && nf !== I.sheetFac && nf !== I.dismissed && nf.id !== 'stone') showSheet(nf);
      if (I.dismissed && nf !== I.dismissed) I.dismissed = null;
      if (I.sheetFac && nf !== I.sheetFac && !pet.way.length) hideSheet();
    }
    updateTags();
    I.renderer.render(I.scene, I.camera);
  }

  /* ================= 對外 ================= */
  function buildRoot() {
    const r = I.root = document.createElement('section');
    r.className = 'isl-app gs-app';
    r.setAttribute('aria-label', '我的島');
    const PT = 'fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"';
    r.innerHTML = `
      <div class="isl-view"></div>
      <div class="isl-tags" aria-label="島上的設施"></div>
      <div class="isl-chrome"></div>
      <button class="gs-rail-btn is-corner" type="button" data-do="rail" aria-expanded="false" title="選單" aria-label="選單"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" ${PT}/></svg></button>
      <div class="isl-acts">
        <button class="isl-btn is-small" type="button" data-do="gfx">畫質</button>
        <button class="isl-btn" type="button" data-do="view">看全島</button>
        <button class="isl-btn is-main" type="button" data-do="stone">傳送石</button>
      </div>
      <div class="isl-sheet" role="status"></div>
      <div class="isl-hint" aria-live="polite"></div>
      <div class="isl-flash" aria-hidden="true"></div>
      <div class="isl-modal gs-modal" hidden></div>`;
    I.view = r.querySelector('.isl-view'); I.tags = r.querySelector('.isl-tags'); I.chrome = r.querySelector('.isl-chrome');
    r.addEventListener('click', click);
    if (!I._keys) {
      I._keys = true;
      document.addEventListener('keydown', e => key(e, true));
      document.addEventListener('keyup', e => key(e, false));
      window.addEventListener('blur', () => { I.keys = {}; });
    }
  }

  return {
    FAC, STYLE, TIERS,
    /* 學生端 render() 會一直呼叫(老師加分、名冊更新):只把畫面接回去、換選單,不重蓋島 */
    page(A, pending) {
      if (!I.root) buildRoot();
      I.pending = pending;
      ensureRenderer();
      const s = A.student, sid = seriesOf(s), who = (A.classInfo || {}).studentId + '|' + (s && s.pet);
      I.petImg = s ? PetEngine.getImageSrc(s) : '';
      if (!I.tierId) I.tierId = savedTier();
      const fresh = !I.world || I.seriesId !== sid || I.who !== who;
      if (fresh) { I.seriesId = sid; I.who = who; build(); }
      I.chrome.innerHTML = A.sideRailHtml(s, pending) + A.topRightHtml();
      const host = document.getElementById('studentView');
      if (I.root.parentNode !== host) {
        host.innerHTML = ''; host.appendChild(I.root);
        if (I.renderer.domElement.parentNode !== I.view) I.view.appendChild(I.renderer.domElement);
        toggleRail(false); closeModal(); I._w = 0;
        const gfx = I.root.querySelector('[data-do="gfx"]'); if (gfx) gfx.textContent = `畫質:${I.T.name}`;
        if (I.fromDoor) { I.fromDoor = false; startInRoom(); }
        else if (I.inRoom || fresh) {   // 從選單進來:站在家門口
          I.inRoom = false; if (I.houseInside) { I.houseInside.visible = false; I.doorLining.visible = false; }
          I.doorOpen = I.doorTarget = 1; I.camAnim = null;
          const h = FID.home; I.pet.x = h.ax; I.pet.y = h.ay - 0.5; I.pet.way = []; I.pet.face = 0; I.dismissed = h;
          setCam('follow', true);
        } else { setCam(I.camMode, true); hideSheet(); I.dismissed = nearestFac(); }   // 從設施回來:站在剛才那個門口,不要馬上又跳說明
        syncPet();
        start();
      }
    },
    /* 從房間的門出來(播開門) */
    fromDoor() { I.fromDoor = true; },
    live,
    /* 測試用:現在的島與守護獸的位置 */
    debug() { return { series: I.seriesId, tier: I.tierId, inRoom: I.inRoom, x: I.pet.x, y: I.pet.y, sheet: I.sheetFac && I.sheetFac.id, modal: I.modal, tags: (I.tagEls || []).length }; },
    _goFac(id) { goFac(FID[id]); },
    _teleport(id) { teleport(FID[id]); },
    _shore: () => I.shore, _rnAt: (x, y) => rnAt(x, y)
  };
})();
