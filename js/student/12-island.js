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
  /* 名牌一律用原本的功能名稱(使用者 12/27:學生才看得懂);建築的樣子不變。orig 是說明卡上的小字 */
  const FAC = [
    { id: 'home',     name: '守護獸',           orig: '回到守護獸的房間',                 x: 0, y: -8, ax: 0, ay: -10.9, lh: 4.6, go: 'pet' },
    { id: 'stone',    name: '傳送石',       orig: '點一下就能傳送到每一個設施門口', x: 3.4, y: -10.6, ax: 3.4, ay: -12.2, lh: 3.0 },
    { id: 'market',   name: '兌換',     orig: '家具裝飾、技能果實、獎品', x: -6.5, y: -14, ax: -6.5, ay: -16.6, lh: 3.6, go: 'store' },
    { id: 'rank',     name: '排行榜',   orig: '個人榜、小組榜、星星榜',                       x: 6.5, y: -14, ax: 6.5, ay: -16.2, lh: 4.4, go: 'rank' },
    { id: 'dock',     name: '說明',     orig: '使用說明與版本更新',               x: 0, y: -19.6, ax: 0, ay: -18.2, lh: 3.2, go: 'help' },
    { id: 'cards',    name: '守護獸卡牌收藏',   orig: '遊戲大廳',               x: 17, y: -1, ax: 17, ay: -3.8, lh: 4.4, game: 'cards' },
    { id: 'gallery',  name: '成就',   orig: '學園徽章與遊戲大廳成就',                         x: 15, y: 8, ax: 15, ay: 5.2, lh: 4.6, go: 'achieve' },
    { id: 'puzzle',   name: '拼圖指揮隊',     orig: '遊戲大廳',                   x: 13, y: -11, ax: 13, ay: -13.4, lh: 3.8, game: 'puzzle' },
    { id: 'homework', name: '作業', orig: '老師開放繳交的作業',                         x: -17, y: -4, ax: -17, ay: -6.4, lh: 3.6, go: 'homework' },
    { id: 'logic',    name: '邏輯挑戰', orig: '學習挑戰',                     x: -15, y: 6, ax: -15, ay: 3.4, lh: 3.2, go: 'logic' },
    { id: 'tower',    name: '測驗、積木冒險',       orig: '學習挑戰',               x: -10, y: 14, ax: -10, ay: 11.4, lh: 7.0, pick: [['quiz', '測驗'], ['blocks', '積木冒險']] },
    { id: 'hive',     name: '蜂巢戰紀',         orig: '學習挑戰',                     x: 10, y: 14, ax: 10, ay: 11.6, lh: 5.2, go: 'war' },
    { id: 'cave',     name: '守護神獸 · 秘儀地城',   orig: '遊戲大廳',           x: 0, y: 19, ax: 0, ay: 16.2, lh: 5.4, game: 'dungeon' }
  ];
  const FID = Object.fromEntries(FAC.map(f => [f.id, f]));
  const HUB = { x: 0, y: -2 };
  /* 路網(3.46 起是折線):每一條都從廣場或路口接到設施的「入口」,從建築正面走進去,不穿過任何建築。
     廣場上的設施(家、傳送石)走廣場;家的後面(北邊)由西側繞過去接到島中間的路口 HUB。
     main = 主要道路(鋪石板、路燈)。改了這裡要跑 StudentIsland._check() 看有沒有新問題。 */
  const PATHS = [
    { main: true, pts: [-4.6, -11.4, -5.1, -7.6, -3.1, -3.5, 0, -2] },        // 廣場 → 繞過家的西邊 → HUB
    { pts: [0, -17.4, 0, -19.3] },                                            // 廣場 → 碼頭
    { pts: [-3.8, -16.6, -5.4, -17.4, -6.5, -16.6] },                         // 廣場 → 兌換市集正面
    { pts: [3.8, -16.6, 5.3, -17.1, 6.5, -16.2] },                            // 廣場 → 排行榜石碑正面
    { main: true, pts: [0, -2, 0, 16.2] },                                    // HUB → 地下城洞窟
    { main: true, pts: [0, -2, -10, 11.4] },                                  // HUB → 學習塔(過溪)
    { main: true, pts: [0, -2, 10, 11.6] },                                   // HUB → 蜂巢
    { main: true, pts: [0, -2, -9, 0] },                                      // HUB → 西邊路口
    { pts: [-9, 0, -13.4, -6.0, -17, -6.4] },                                 // 西邊路口 → 交作品佈告欄正面
    { pts: [-9, 0, -10.2, 3.9, -13.2, 3.0, -15, 3.4] },                       // 西邊路口 → 過溪 → 邏輯挑戰石陣正面
    { main: true, pts: [0, -2, 9, -1] },                                      // HUB → 東邊路口
    { pts: [9, -1, 13.2, -4.8, 16.3, -4.7, 17, -3.8] },                       // 東邊路口 → 卡牌收藏館正面
    { pts: [9, -1, 15, 5.2] },                                                // 東邊路口 → 典藏展示間
    { pts: [9, -1, 9.6, -11.4, 10.6, -13.9, 13, -13.4] }                      // 東邊路口 → 拼圖工坊正面
  ];
  const SPOTS = { A: [-12, -11], C: [7, 4], D: [-12.2, 9.4] };   // D 原本 (−7, 5) 在溪上,3.46 移到學習塔與石陣中間的空地   // 地標可以放的空地(離路和設施都夠遠)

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

  /* ---------------- 畫質三檔(2026-12-26 美術重製) ----------------
     低:像素比 1、30 fps、Lambert、沒有影子(地上烤好的接觸陰影)、植被約四成、樹不搖、沒有鳥
     中:像素比 1.5、MSAA、PBR、1024 影子、海有波紋反光、風、海鷗、炊煙
     高:像素比 2、2048 柔和影子、海面起伏、草叢最多、光點 */
  const TIERS = [
    { id: 'low', name: '低', pr: 1, aa: false, grid: 120, flora: 0.42, grass: 0, shadow: false, shadowSize: 0, water: 'flat', fps: 30, deco: 0.5, env: false },
    { id: 'mid', name: '中', pr: 1.5, aa: true, grid: 170, flora: 0.75, grass: 1, shadow: true, shadowSize: 1024, water: 'shader', fps: 60, deco: 1, env: true },
    { id: 'high', name: '高', pr: 2, aa: true, grid: 220, flora: 1, grass: 2, shadow: true, shadowSize: 2048, water: 'shader', fps: 60, deco: 1, env: true }
  ];
  const touch = () => { try { return matchMedia('(pointer: coarse)').matches; } catch (e) { return false; } };
  function savedTier() {
    try { const v = localStorage.getItem('island-gfx'); if (TIERS.some(t => t.id === v)) { I.tierManual = true; return v; } } catch (e) { /* 無痕模式 */ }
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
    if (!I.matCache.has(key)) {
      const o = Object.assign({ flatShading: true }, opt || {});
      if (o.emissive) o.emissive = o.emissive.clone().convertSRGBToLinear();
      I.matCache.set(key, new THREE.MeshLambertMaterial(Object.assign(o, { color: IslandKit.lin(c) })));
    }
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
    const pads = FAC.filter(f => f.id !== 'dock').map(f => ({ x: f.x, y: f.y, pad: 5.2 }));
    pads.push({ x: S.mtn.x, y: S.mtn.y, pad: S.mtn.r }, { x: 0, y: -15, pad: 6.2 });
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
      // 海岸線的小彎曲(不要一條平滑的弧)
      r *= 1 + 0.025 * Math.sin(th * 11 + 1.3) + 0.018 * Math.sin(th * 23 + 0.4);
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
  const fbm = (x, y) => vnoise(x, y) * 0.55 + vnoise(x * 2.1 + 5.2, y * 2.1 - 3.1) * 0.3 + vnoise(x * 4.3 - 1.7, y * 4.3 + 8.3) * 0.15;
  /* 懸崖:山後面北邊的兩段海岸是岩壁(沒有沙灘)。系列可以自己給 cliffs: [[角度, 寬度], …] */
  function cliffAt(th) {
    const list = I.S.cliffs || [[1.02, 0.4], [2.12, 0.4]]; let c = 0;
    for (const [a, w] of list) c = Math.max(c, sstep(w, w * 0.4, Math.abs(wrap(th - a))));
    return c;
  }
  /* 沙灘寬度(占半徑的比例):西邊、南邊比較寬 */
  const beachAt = th => (0.055 + 0.07 * Math.max(0, -Math.cos(th)) + 0.03 * Math.max(0, -Math.sin(th))) * (1 - cliffAt(th));
  /* 溪:每座島都有一條從山上往西流到海的溪(系列可以自己給 river) */
  const RIVER = [[-2.5, 21.5], [-5, 16.5], [-4.2, 10], [-6.8, 3.4], [-12, 1.2], [-20, 0.8], [-34, 0.6]];
  const riverD = (x, y) => polyDist(x, y, I.river);
  /* 設施底下整平的半徑(地基不會懸空、不會一角埋進坡裡) */
  const PAD = { home: [0, -8, 3.4], stone: [3.4, -10.6, 1.4], market: [-6.5, -14, 2.8], rank: [6.5, -14, 2.4], cards: [17, -1, 3.0], gallery: [15, 8, 3.2], puzzle: [13, -11, 2.9],
    homework: [-17, -4, 2.3], logic: [-15, 6, 3.0], tower: [-10, 14, 2.8], hive: [10, 14, 2.6], cave: [0, 16.6, 2.6] };
  function Hbase(x, y) {
    const S = I.S, r = Math.hypot(x, y), th = Math.atan2(y, x), sr = shoreAt(th), rn = r / sr, cl = cliffAt(th);
    if (rn > 1) {   // 海底:先是一片淺淺的潟湖,再往外變深
      const d = (rn - 1) * sr;
      let h = 0.22 - 0.26 * d - 0.32 * Math.max(0, d - 4) - 0.55 * Math.max(0, d - 9);
      h -= cl * Math.min(2.4, 0.6 + d * 1.3);
      return Math.max(-7.5, h);
    }
    const bw = beachAt(th);
    let h = 0.25 + 0.95 * sstep(1.0, 1 - bw - 0.05, rn);
    h = h * (1 - cl) + cl * (-0.6 + 3.1 * sstep(1.0, 0.955, rn));   // 懸崖直接 2.5 m 高
    const k = sstep(1.0, 0.86, rn), m = S.mtn;
    let add = gauss(x, y, 0, -8, 4.2) * 1.3 + m.h * 1.18 * gauss(x, y, m.x, m.y, m.r * 0.58) + (fbm(x * 0.11, y * 0.11) - 0.42) * 1.8;
    if (S.bumps) for (const b of S.bumps) add += b.a * Math.exp(-((x - b.x) ** 2) / (2 * b.sx * b.sx) - ((y - b.y) ** 2) / (2 * b.sy * b.sy));
    add += 1.6 * gauss(x, y, 19, 3, 4.5) + 1.2 * gauss(x, y, -14, 14, 4) + 1.0 * gauss(x, y, 18, -12, 3.5) + 0.8 * gauss(x, y, -20, -9, 3.5);   // 東邊樹林、西北、東南、西南的小丘
    if (S.crater) add -= 3.2 * gauss(x, y, m.x, m.y, 1.7);
    if (add > 1.5) {   // 台地:山坡一層一層
      const st = 1.2, q = add / st, f = q - Math.floor(q), terr = (Math.floor(q) + sstep(0.5, 0.92, f)) * st;
      add += (terr - add) * 0.6 * sstep(1.5, 2.6, add);
    }
    h += k * add + cl * k * 0.5;
    if (I.river) h -= 0.8 * sstep(1.6, 0.35, riverD(x, y)) * sstep(1.0, 0.9, rn);
    return h;
  }
  function H(x, y, raw, noRoad) {
    let h = Hbase(x, y);
    if (I.pads) for (const p of I.pads) {
      const d = Math.hypot(x - p.x, y - p.y); if (d > p.r + 2.2) continue;
      h += (p.h - h) * sstep(p.r + 2.2, p.r, d);
    }
    // 路經過的地抹平:路面高度在平台裡就是平台的高度,出了平台最陡 30%(IslandWorld.roadProfile)
    if (!noRoad && I.roadReady) { const r = IslandWorld.roadAt(I.roadCtx, x, y); if (r) h += (r.h - h) * sstep(1.5, 0.3, r.d); }
    if (!raw) h += (I.plazaH - h) * sstep(7.2, 5.6, Math.hypot(x, y + 13));   // 家門口的廣場是平的
    return h;
  }
  function computePads() {
    I.pads = null;
    I.pads = Object.entries(PAD).map(([id, [x, y, r]]) => ({ id, x, y, r, h: Math.max(0.9, Hbase(x, y)) }));
    I.homeY = I.pads.find(p => p.id === 'home').h;
  }
  const slope = (x, y) => Math.hypot(H(x + 0.4, y) - H(x - 0.4, y), H(x, y + 0.4) - H(x, y - 0.4)) / 0.8;
  /* 森林有多密(0~1):東邊樹林最密、山腳中等、廣場四周空著 */
  function forest(x, y) {
    const S = I.S, e = sstep(6, 10, x) * sstep(-14, -9, y) * sstep(15, 10, y);
    const n = sstep(0.55, 0.75, fbm(x * 0.09 + 20, y * 0.09 - 5)), m = gauss(x, y, S.mtn.x, S.mtn.y, S.mtn.r * 0.95) * 0.7;
    return clamp(Math.max(e, n * 0.85, m) * (1 - sstep(9, 6, Math.hypot(x, y + 13))), 0, 1);
  }
  /* 這裡不能放植物:設施本體、門口走道、廣場、家 */
  const FOOT = { home: 3.3, stone: 1.3, market: 2.6, rank: 2.0, dock: 0, cards: 2.8, gallery: 3.0, puzzle: 2.7, homework: 2.0, logic: 2.6, tower: 2.4, hive: 2.4, cave: 3.2 };
  function blocked(x, y, r, tall) {
    if (Math.hypot(x, y + 13) < 6.6 + r) return true;
    for (const f of FAC) {
      if (f.id === 'dock') continue;
      if (Math.hypot(x - f.x, y - f.y) < FOOT[f.id] + r + 0.4) return true;
      if (segDist(x, y, f.x, f.y, f.ax, f.ay - 1.6) < 1.6 + r) return true;   // 門口到路上這一段留空
      // 高的樹不要種在設施正前方(鏡頭從南邊看過來會被擋住)
      if (tall && y < f.y && y > f.y - 9 && Math.abs(x - f.x) < 2.2 + (f.y - y) * 0.28) return true;
      if (tall && I.camSpots) { const c = I.camSpots[f.id]; if (c && segDist(x, y, c[0], c[1], f.ax, f.ay) < 1.6 + r * 0.5) return true; }   // 特寫鏡頭看門口的那條線上不種高的樹
    }
    return false;
  }

  /* ================= 造島 ================= */
  function seriesOf(s) {
    const sp = s && typeof PET_SPECIES !== 'undefined' ? PET_SPECIES.find(p => p.id === s.pet) : null;
    return sp && STYLE[sp.series] ? sp.series : 'taiwan';
  }
  /* renderer 只建一次;反鋸齒要換(畫質低 ↔ 中高)才重建 */
  function ensureRenderer(aa) {
    if (I.renderer && I.rAA === aa) return false;
    const T = THREE, old = I.renderer;
    if (old) { old.dispose(); if (old.domElement.parentNode) old.domElement.remove(); if (I.sun && I.sun.shadow.map) { I.sun.shadow.map.dispose(); I.sun.shadow.map = null; } }
    I.rAA = aa;
    I.renderer = new T.WebGLRenderer({ antialias: aa, powerPreference: 'high-performance' });
    I.renderer.domElement.className = 'isl-canvas';
    I.renderer.outputEncoding = T.sRGBEncoding;           // 只有島的 renderer,全站的 ColorManagement 不動
    I.renderer.toneMapping = T.ACESFilmicToneMapping;
    I.renderer.toneMappingExposure = 1.0;
    if (!I.scene) {
      I.scene = new T.Scene();
      I.camera = new T.PerspectiveCamera(40, 1, 0.1, 1200);
      I.hemi = new T.HemisphereLight(0xffffff, 0x556644, 0.6);
      I.sun = new T.DirectionalLight(0xffffff, 1.2);
      I.sun.position.set(-30, 60, 40);
      const sc = I.sun.shadow.camera;
      sc.left = -46; sc.right = 46; sc.top = 46; sc.bottom = -46; sc.near = 10; sc.far = 170;
      I.sun.shadow.bias = -0.0008; I.sun.shadow.normalBias = 0.04;
      I.scene.add(I.hemi, I.sun, I.sun.target);
      I.camPos = new T.Vector3(); I.camLook = new T.Vector3();
      I.ray = new T.Raycaster();
    }
    wireCanvas(I.renderer.domElement);
    if (old && I.view) { I.view.appendChild(I.renderer.domElement); I._w = 0; }
    return true;
  }
  const mixHex = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t).getHex();
  /* 每個系列的配色 + 美術重製加的顏色(沒寫的從原本的配色算出來) */
  function palette(S) {
    const p = S.pal, P = Object.assign({}, p);
    P.light = S.dusk ? 0xffc08a : 0xfff2dc;
    P.shallow = p.shallow || mixHex(p.water, S.dusk || S.glow ? 0x4ab0c0 : 0x9ff7e8, S.dusk || S.glow ? 0.25 : 0.45);
    P.deep = mixHex(p.deep, p.water, 0.28);
    P.skyTop = p.skyTop || mixHex(p.sky, 0x3d7fd0, S.dusk ? 0.25 : 0.42);
    P.haze = p.haze || mixHex(p.sky, 0xffffff, 0.42);
    P.slab = p.slab || mixHex(p.plaza, 0x8a8070, 0.18); P.slabDark = p.slabDark || mixHex(p.plaza, 0x4a4238, 0.38);
    P.dirt = p.dirt || mixHex(p.path, 0x7a5a3a, 0.35); P.seabed = p.seabed || mixHex(p.sand, p.water, 0.25);
    P.stone = p.stone || mixHex(p.rock, 0xb4aea4, 0.35); P.pebble = p.pebble || mixHex(p.rock, 0xd4ccbc, 0.5);
    P.meadow = p.meadow || mixHex(p.grass2, 0xd8d070, 0.35); P.forest = p.forest || mixHex(p.grass, 0x1a3a22, 0.4);
    P.window = S.dusk ? 0xffc36a : 0xffd98a;
    P.wall = p.wall || 0xf2e6d0; P.wood = p.wood || 0xa8794e; P.woodDark = p.woodDark || 0x6b4a32; P.trim = p.trim || 0xe8dcc4;
    P.sunGlow = S.dusk ? 0xffb070 : 0xfff2d0;
    return P;
  }
  /* 設施特寫的鏡頭位置(南邊偏一點,高度跟著地面);檢查視線也用這個 */
  function camSpot(id, dist = 1) {
    const f = FID[id], pad = (I.pads || []).find(p => p.id === id), y0 = id === 'dock' ? 0.6 : pad ? pad.h : H(f.x, f.y);
    const R = { tower: 12, cave: 11, gallery: 9.5, cards: 9.5, hive: 9, dock: 11, home: 9, logic: 8.5 }[id] || 7.5;
    const side = { gallery: -0.5, cards: 0.45, puzzle: 0.4, hive: -0.25, logic: -0.35, homework: -0.3, stone: -0.55, rank: 0.45, market: -0.4, dock: -0.85 }[id] || 0.3;
    const d = R * dist, cx = f.x + d * side, cy = f.y - d, ch = Math.max(y0, H(cx, cy)) + 2.2 + d * 0.28;
    return { pos: [cx, cy, ch], look: [f.x, id === 'dock' ? f.y + 3 : f.y, y0 + f.lh * 0.42] };
  }
  function ctx() {
    return { I, S: I.S, P: I.P, T: I.T, H, rnAt, shoreAt, FAC, FID, PATHS, R0, river: I.river, riverD: I.river ? riverD : null, riverBed: (x, y) => H(x, y),
      cliffAt, beachAt, forest, blocked, slope, L: I.L, FOOT,
      reg: (kind, x, y, r, o) => { (I.reg = I.reg || []).push(Object.assign({ kind, x, y, r, id: kind + '#' + I.reg.length }, o)); },
      camFac: id => camSpot(id).pos, nav: navRoute, walkable,
      padAt: (x, y) => { if (Math.hypot(x, y + 13) < 5.6) return I.plazaH; for (const p of I.pads || []) if (Math.hypot(x - p.x, y - p.y) < p.r) return p.h; return null; } };
  }
  function build() {
    const S = I.S = STYLE[I.seriesId];
    const T = I.T = TIERS.find(t => t.id === I.tierId) || TIERS[1];
    ensureRenderer(T.aa);
    if (I.world) { I.scene.remove(I.world); disposeWorld(); }
    I.world = new THREE.Group(); I.scene.add(I.world);
    I.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, T.pr));
    I.renderer.shadowMap.enabled = T.shadow; I.renderer.shadowMap.type = T.id === 'high' ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
    I.sun.castShadow = T.shadow;
    if (T.shadow && I.sun.shadow.mapSize.x !== T.shadowSize) { I.sun.shadow.mapSize.set(T.shadowSize, T.shadowSize); if (I.sun.shadow.map) { I.sun.shadow.map.dispose(); I.sun.shadow.map = null; } }
    IslandKit.disposeAll();
    I.matCache.forEach(m => m.dispose()); I.matCache.clear(); I.geoCache.forEach(g => g.dispose()); I.geoCache.clear();

    const P = I.P = palette(S), lin = IslandKit.lin;
    I.scene.background = lin(P.haze);
    I.scene.fog = new THREE.Fog(lin(P.haze), 110, 260);
    I.hemi.color.copy(lin(mixHex(P.sky, 0xffffff, 0.35))); I.hemi.groundColor.copy(lin(mixHex(P.grass, 0x3a3020, 0.55)));
    I.hemi.intensity = S.dusk ? 0.5 : 0.52;
    I.sun.color.copy(lin(P.light)); I.sun.intensity = S.dusk ? 0.95 : 1.05;

    computeShore();
    I.river = S.river === false ? null : (S.river || RIVER);
    I.L = Math.max(...I.shore) * 1.12 + 4;
    computePads();
    I.plazaH = I.homeY - 0.12;   // 廣場比家的地基低一點點(家有石頭地基與台階),兩邊接得上
    for (const p of I.pads) if (p.id === 'market' || p.id === 'rank' || p.id === 'stone') p.h = I.plazaH;   // 廣場邊上的設施和廣場一樣高
    I.reg = []; I.roadReady = false; I._curves = null; I._pdf = null;
    const C = ctx();
    C.H0 = (x, y) => H(x, y, false, true);
    I.roadCtx = C; IslandWorld.ensureDF(C); I.roadReady = true;   // 先算好路面高度,之後的 H() 都帶著抹平的路
    buildNav(C);
    I.camSpots = Object.fromEntries(FAC.map(f => [f.id, camSpot(f.id).pos]));
    const flora = IslandNature.plan(C);
    for (const [kind, list] of Object.entries(flora.out)) for (const it of list) C.reg(kind, it[0], it[1], null, { s: it[4] || 1, h0: it[2] });
    C.aoList = flora.ao.concat(FAC.filter(f => f.id !== 'dock').map(f => ({ box: true, x: f.x, y: f.y, w: FOOT[f.id] * 1.5, d: FOOT[f.id] * 1.5, f: 1.4, k: 0.28 })));
    IslandWorld.buildTerrain(C); IslandWorld.buildSea(C); IslandWorld.buildSky(C);
    IslandWorld.buildPaths(C); IslandWorld.buildPlaza(C); IslandWorld.buildRiver(C);
    IslandNature.build(C, flora);
    I.halos = []; I.smoke = [];
    buildFacilities(C); IslandBuilds.landmarks(C); buildObst(); buildStars();
    buildPet();
    IslandWorld.buildHalos(C, I.halos);
    IslandWorld.buildLife(C, { smoke: I.smoke });
    if (T.shadow) I.world.traverse(o => { if (o.isMesh && !o.material.transparent && o.name !== 'sky' && !(o.material.isShaderMaterial)) { o.castShadow = o.castShadow || o.userData.cast !== false; o.receiveShadow = true; } });
    buildEnv();
    placeTags();
    I.ctx = C;
  }
  /* 環境光反射(中高畫質):用天空的漸層做一張 PMREM,屋頂、石頭、水晶才會有柔和的反光 */
  function buildEnv() {
    if (I.envTex) { I.envTex.dispose(); I.envTex = null; }
    I.scene.environment = null;
    if (!I.T.env) return;
    try {
      const lin = IslandKit.lin, P = I.P, es = new THREE.Scene();
      const g = new THREE.SphereGeometry(10, 24, 12), cs = [], pa = g.attributes.position;
      for (let i = 0; i < pa.count; i++) { const y = pa.getY(i) / 10, c = y > 0 ? lin(P.haze).lerp(lin(P.skyTop), Math.min(1, y * 1.4)) : lin(P.grass).multiplyScalar(0.5); cs.push(c.r, c.g, c.b); }
      g.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3));
      const m = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide });
      es.add(new THREE.Mesh(g, m));
      const pm = new THREE.PMREMGenerator(I.renderer);
      I.envTex = pm.fromScene(es, 0.02).texture; pm.dispose(); g.dispose(); m.dispose();
      I.scene.environment = I.envTex;
    } catch (e) { I.scene.environment = null; }
  }
  function disposeWorld() {
    I.disposables.forEach(d => { try { d.dispose(); } catch (e) { /* 已經放掉了 */ } });
    I.disposables = [];
    I.world.traverse(o => { if (o.isInstancedMesh) o.dispose(); if (o.isMesh && o.geometry && o.userData.own !== false) { try { o.geometry.dispose(); } catch (e) { /* 共用的 */ } } });
    if (I.pet.sprite && I.pet.sprite.material.map) I.pet.sprite.material.map.dispose();
    I.birds = null; I.flies = null; I.clouds = null; I.seaMat = null; I.haloMat = null;
  }

  /* ---------------- 設施(模型在 12c-island-builds.js) ---------------- */
  function place(g, x, y) { g.position.set(x, H(x, y), -y); I.world.add(g); return g; }
  function hitBox(f, w, h, d) {
    const m = new THREE.Mesh(box(w, h, d), I.hitMat || (I.hitMat = new THREE.MeshBasicMaterial()));
    m.visible = false; m.position.y = h / 2; m.userData.fac = f.id; I.facMeshes.push(m);
    return m;
  }
  function buildFacilities(C) {
    I.facMeshes = []; I.facGroups = {};
    const built = IslandBuilds.buildAll(C);
    for (const f of FAC) {
      const b = built[f.id], [w, h, d] = b.hit;
      const hb = hitBox(f, w, h, d); if (f.id === 'dock') { hb.position.z = 3.6; hb.position.y = 1.2; }
      b.g.add(hb); I.facGroups[f.id] = b.g; b.g.userData.y0 = b.y0;
      f.lp = new THREE.Vector3(f.x, (f.id === 'dock' ? 0.6 : b.y0) + f.lh, -f.y);
    }
  }

  /* 星座島的星空(中、高畫質) */
  function buildStars() {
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
  /* ---------- 走路:沿著路網走(3.46 起) ----------
     路網 = 每一條路的點 + 路口(端點接到別條路)+ 廣場(圓心 0, −13,裡面任兩點可以直走)。
     走去設施:先直走到最近、走得過去的路點,沿著路走到離目標最近的路點,再走到門口。 */
  const PLAZA = { x: 0, y: -13, r: 5.6 };
  function buildNav(C) {
    const nodes = [], adj = [], add = (x, y) => { nodes.push([x, y]); adj.push([]); return nodes.length - 1; }, link = (a, b) => { const d = Math.hypot(nodes[a][0] - nodes[b][0], nodes[a][1] - nodes[b][1]); adj[a].push([b, d]); adj[b].push([a, d]); };
    const plaza = add(PLAZA.x, PLAZA.y), curves = IslandWorld.pathCurves(C), ids = [];
    curves.forEach((cv, ci) => { const row = cv.pts.map(([x, y]) => add(x, y)); for (let k = 1; k < row.length; k++) link(row[k - 1], row[k]); ids.push(row); });
    // 路口:每條路的兩端接到別條路最近的點
    ids.forEach((row, ci) => [row[0], row[row.length - 1]].forEach(e => {
      let best = -1, bd = 0.9;
      ids.forEach((r2, cj) => { if (cj === ci) return; for (const n of r2) { const d = Math.hypot(nodes[n][0] - nodes[e][0], nodes[n][1] - nodes[e][1]); if (d < bd) { bd = d; best = n; } } });
      if (best >= 0) link(e, best);
    }));
    // 廣場:廣場裡的路點都接到廣場中心;廣場上的設施入口也是
    for (let n = 1; n < nodes.length; n++) if (Math.hypot(nodes[n][0] - PLAZA.x, nodes[n][1] - PLAZA.y) < PLAZA.r) link(n, plaza);
    I.nav = { nodes, adj };
  }
  function nearestNode(x, y, needClear) {
    const { nodes } = I.nav; let best = -1, bd = 1e9;
    for (let n = 0; n < nodes.length; n++) { const d = Math.hypot(nodes[n][0] - x, nodes[n][1] - y); if (d < bd && (!needClear || clearLine(x, y, nodes[n][0], nodes[n][1]))) { bd = d; best = n; } }
    return best;
  }
  function clearLine(ax, ay, bx, by) { const n = Math.ceil(Math.hypot(bx - ax, by - ay) / 0.35); for (let k = 1; k < n; k++) if (!walkable(ax + (bx - ax) * k / n, ay + (by - ay) * k / n)) return false; return true; }
  function navRoute(x0, y0, x, y) {
    if (!I.nav) return [[x0, y0], [x, y]];
    if (Math.hypot(x - x0, y - y0) < 6 && clearLine(x0, y0, x, y)) return [[x0, y0], [x, y]];
    const a = nearestNode(x0, y0, true), b = nearestNode(x, y, false); if (a < 0 || b < 0) return null;
    const { nodes, adj } = I.nav, dist = new Float64Array(nodes.length).fill(Infinity), prev = new Int32Array(nodes.length).fill(-1), done = new Uint8Array(nodes.length);
    dist[a] = 0;
    for (;;) {   // Dijkstra(節點幾百個,直接掃)
      let u = -1, bd = Infinity; for (let n = 0; n < nodes.length; n++) if (!done[n] && dist[n] < bd) { bd = dist[n]; u = n; }
      if (u < 0 || u === b) break; done[u] = 1;
      for (const [v, w] of adj[u]) if (dist[u] + w < dist[v]) { dist[v] = dist[u] + w; prev[v] = u; }
    }
    if (!isFinite(dist[b])) return null;
    const seq = []; for (let n = b; n >= 0; n = prev[n]) seq.unshift(nodes[n]);
    return [[x0, y0], ...seq, [x, y]];
  }
  /* 這一點守護獸站不站得上去:不在設施裡(門口一公尺內可以)、不在溪裡(橋上可以)、不撞到樹幹石頭地標 */
  function walkable(x, y) {
    if (rnAt(x, y) > 0.97) return false;
    for (const f of FAC) { if (f.id === 'dock' || f.id === 'stone') continue; if (Math.hypot(x - f.x, y - f.y) < FOOT[f.id] - 0.35 && Math.hypot(x - f.ax, y - f.ay) > 1.0) return false; }
    if (I.river && riverD(x, y) < 0.8 && !onBridge(x, y)) return false;
    const g = I.obst; if (!g) return true;
    const cx = Math.floor(x / 2), cy = Math.floor(y / 2);
    for (let j = cy - 1; j <= cy + 1; j++) for (let i = cx - 1; i <= cx + 1; i++) for (const o of g.get(i + ',' + j) || []) if (Math.hypot(x - o[0], y - o[1]) < o[2]) return false;
    return true;
  }
  /* 擋路的東西(樹幹、石頭、地標、路燈、長椅、花圃)放進 2 m 一格的格子,走路每一幀查得快 */
  function buildObst() {
    const g = new Map();
    for (const o of I.reg || []) {
      const k = IslandCheck.KIND[o.kind]; if (!k || k.low || k.road === 'on') continue;
      const r = (o.r != null ? o.r : k.r) * (o.s && k.c <= 1 ? o.s : 1) + 0.15, key = Math.floor(o.x / 2) + ',' + Math.floor(o.y / 2);
      if (!g.has(key)) g.set(key, []); g.get(key).push([o.x, o.y, r]);
    }
    I.obst = g;
  }
  function onBridge(x, y) {
    if (!I.ctx) return false;
    for (const cv of IslandWorld.pathCurves(I.ctx)) { const b = cv.bridge; if (!b) continue; const ex = Math.sin(b.ang) * b.len / 2, ey = Math.cos(b.ang) * b.len / 2; if (segDist(x, y, b.x - ex, b.y - ey, b.x + ex, b.y + ey) < 0.75) return true; }
    return false;
  }
  function walkTo(x, y, onArrive) {
    const pet = I.pet;
    if (rnAt(x, y) > 0.93) { const th = Math.atan2(y, x), r = shoreAt(th) * 0.9; x = Math.cos(th) * r; y = Math.sin(th) * r; }
    let crosses = false;   // 直直走會碰到海(海灣、峽灣)就先繞到島中間
    for (let i = 1; i < 16; i++) { const t = i / 16; if (rnAt(pet.x + (x - pet.x) * t, pet.y + (y - pet.y) * t) > 0.93) { crosses = true; break; } }
    const r = navRoute(pet.x, pet.y, x, y);
    pet.way = r ? r.slice(1) : crosses ? [[HUB.x, HUB.y], [x, y]] : [[x, y]];
    pet.arrive = onArrive || null;
    hideSheet();
  }
  function stepPet(dt) {
    const pet = I.pet;
    const kx = (I.keys.ArrowRight || I.keys.d ? 1 : 0) - (I.keys.ArrowLeft || I.keys.a ? 1 : 0);
    const ky = (I.keys.ArrowUp || I.keys.w ? 1 : 0) - (I.keys.ArrowDown || I.keys.s ? 1 : 0);
    if (kx || ky) { const l = Math.hypot(kx, ky), yw = -(I.yaw || 0), ux = (kx * Math.cos(yw) - ky * Math.sin(yw)) / l, uy = (kx * Math.sin(yw) + ky * Math.cos(yw)) / l; pet.way = [[pet.x + ux * 2, pet.y + uy * 2]]; pet.arrive = null; }
    if (!pet.way.length) { pet.walk = 0; return; }
    const [tx, ty] = pet.way[0], dx = tx - pet.x, dy = ty - pet.y, d = Math.hypot(dx, dy), step = SPEED * dt;
    if (d <= step) { pet.x = tx; pet.y = ty; pet.way.shift(); if (!pet.way.length && pet.arrive) { const f = pet.arrive; pet.arrive = null; f(); } }
    else {
      const nx = pet.x + dx / d * step, ny = pet.y + dy / d * step;
      if (!(kx || ky) || walkable(nx, ny)) { pet.x = nx; pet.y = ny; }
      else if (walkable(nx, pet.y)) pet.x = nx; else if (walkable(pet.x, ny)) pet.y = ny;   // 鍵盤走路撞到東西:沿著邊滑過去
      pet.face = Math.atan2(dx, -dy);
    }
    if (rnAt(pet.x, pet.y) > 0.95) { const th = Math.atan2(pet.y, pet.x), r = shoreAt(th) * 0.95; pet.x = Math.cos(th) * r; pet.y = Math.sin(th) * r; }
    pet.walk += dt * 11;
  }

  /* ---------------- 名牌(DOM 按鈕,點了直接走過去) ---------------- */
  /* 名牌:木牌(石頭類的設施用石牌)+ 功能圖示;跟著鏡頭距離縮放,重疊時遠的往上讓、讓不開就先藏起來 */
  const ICON = {
    home: 'M4 11 12 4l8 7M6 10v9h12v-9M10 19v-5h4v5', stone: 'M12 3 18 10 12 21 6 10ZM6 10h12M12 3v18',
    market: 'M4 9h16l-1.5 10h-13ZM8 9V7a4 4 0 0 1 8 0v2', rank: 'M8 4h8v4a4 4 0 0 1-8 0ZM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 12v4M8 20h8M9 16h6v4H9Z',
    dock: 'M12 4v16M8 8h8M5 14a7 7 0 0 0 14 0M12 4a1.5 1.5 0 1 0 0 .1', cards: 'M7 4h9a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1ZM11.5 9l1.2 2.4 2.6.4-1.9 1.8.5 2.6-2.4-1.3-2.4 1.3.5-2.6-1.9-1.8 2.6-.4Z',
    gallery: 'M12 3l3 6 6.5 1-4.7 4.6 1.1 6.4L12 18l-5.9 3 1.1-6.4L2.5 10 9 9Z', puzzle: 'M5 9h3a2 2 0 1 1 4 0h3v3a2 2 0 1 1 0 4v3H5v-3a2 2 0 1 0 0-4Z',
    homework: 'M7 3h7l4 4v14H7ZM14 3v4h4M10 12h5M10 15h5M10 18h3', logic: 'M5 5h5v5H5ZM14 5h5v5h-5ZM5 14h5v5H5ZM14 14h5v5h-5ZM10 7.5h4M7.5 10v4M16.5 10v4',
    tower: 'M9 21V9l3-5 3 5v12ZM7 21h10M11 12h2M11 15h2', hive: 'M12 3l7 4v10l-7 4-7-4V7ZM12 8l3.5 2v4L12 16l-3.5-2v-4Z',
    cave: 'M3 20 9 8l3 4 2-3 7 11ZM10 20v-3a2 2 0 0 1 4 0v3'
  };
  const STONE_TAG = { stone: 1, rank: 1, logic: 1, cave: 1 };
  function placeTags() {
    const PT = 'fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"';
    I.tags.innerHTML = FAC.map(f => `<button class="isl-tag${STONE_TAG[f.id] ? ' is-stone' : ''}" type="button" data-fac="${f.id}"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="${ICON[f.id]}" ${PT}/></svg><span>${escapeHtml(f.name)}</span></button>`).join('');
    I.tagEls = [...I.tags.children]; I.tagSize = null;
  }
  const tmpV = () => I._v || (I._v = new THREE.Vector3());
  function updateTags() {
    const w = I.view.clientWidth, h = I.view.clientHeight, near = nearestFac(), v = tmpV();
    I.tags.classList.toggle('is-off', I.inRoom || !!I.camAnim);
    if (!I.tagSize || I.tagSize.w !== w) I.tagSize = { w, list: I.tagEls.map(b => [b.offsetWidth || 90, b.offsetHeight || 34]) };
    const items = [];
    FAC.forEach((f, i) => {
      const b = I.tagEls[i]; if (!b || !f.lp) return;
      v.copy(f.lp).project(I.camera);
      if (v.z > 1 || Math.abs(v.x) > 1.1 || Math.abs(v.y) > 1.1) { b.style.transform = 'translate(-9999px,0)'; return; }
      const d = I.camera.position.distanceTo(f.lp), k = clamp(15 / d, 0.68, 1.1);
      items.push({ f, b, i, x: (v.x * 0.5 + 0.5) * w, y: (-v.y * 0.5 + 0.5) * h, k, d, pri: near === f ? -1 : I.hover === f.id ? -0.5 : d });
    });
    items.sort((a, b) => a.pri - b.pri);
    const placed = [];
    for (const it of items) {
      const [bw, bh] = I.tagSize.list[it.i], ww = bw * it.k, hh = bh * it.k;
      let y = it.y, ok = false;
      for (let step = 0; step < 3 && !ok; step++) {
        const r = [it.x - ww / 2 - 3, y - hh - 3, it.x + ww / 2 + 3, y + 3];
        ok = !placed.some(p => r[0] < p[2] && r[2] > p[0] && r[1] < p[3] && r[3] > p[1]);
        if (ok) placed.push(r); else y -= hh * 0.9;
      }
      const hide = !ok && it.pri >= 0;
      it.b.classList.toggle('is-hidden', hide);
      it.b.style.transform = `translate(${it.x}px,${y}px) translate(-50%,-100%) scale(${it.k.toFixed(3)})`;
      it.b.classList.toggle('is-near', near === it.f);
      it.b.classList.toggle('is-hover', I.hover === it.f.id);
    }
  }

  /* ---------------- 鏡頭 ---------------- */
  function roomCam() { const f = FID.home, y = I.homeY; return { pos: new THREE.Vector3(f.x + 0.35, y + 1.65, -f.y - 1.95), look: new THREE.Vector3(f.x, y + 1.05, -f.y + 2.2) }; }
  function overviewCam() {
    const a = I.view.clientWidth / Math.max(1, I.view.clientHeight), half = THREE.MathUtils.degToRad(20), hh = Math.atan(Math.tan(half) * a);
    const D = 40 / Math.tan(Math.min(half, hh)) * 0.82, e = THREE.MathUtils.degToRad(55);
    const yw = I.yaw || 0;
    return { pos: new THREE.Vector3(Math.sin(yw) * Math.cos(e) * D, Math.sin(e) * D, Math.cos(yw) * Math.cos(e) * D - 2), look: new THREE.Vector3(0, 0, -2) };
  }
  function followCam() {
    const portrait = I.view.clientHeight > I.view.clientWidth * 1.1, z = I.zoom * (portrait ? 1.35 : 1), p = I.pet, h = H(p.x, p.y);
    const yw = I.yaw || 0, sy = Math.sin(yw), cy = Math.cos(yw);
    return { pos: new THREE.Vector3(p.x + sy * 13.5 * z, h + 12 * z, -p.y + cy * 13.5 * z), look: new THREE.Vector3(p.x - sy * 2, h + 0.8, -p.y - cy * 2) };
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
      I.inRoom = false; I.houseInside.visible = false; I.doorLining.visible = false; I.dismissed = FID.home; I.doorTarget = 0;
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
  /* 外面可以掛的事件(DEMO 用來在說明卡出來時把鏡頭飛過去):sheet(id) / unsheet() */
  const hooks = {};
  function showSheet(f) {
    if (f.id === 'stone') { openModal('tp'); return; }
    I.sheetFac = f; if (hooks.sheet) hooks.sheet(f.id);
    const s = facState(f), sh = I.root.querySelector('.isl-sheet');
    const btns = f.pick
      ? f.pick.map(([k, n]) => { const t = app().tabState(k, I.pending); return `<button class="isl-btn is-main" type="button" data-do="enter" data-tab="${k}" ${t.live ? '' : 'disabled'}>${n}${t.badge ? `<span class="isl-badge">${t.badge}</span>` : ''}</button>`; }).join('')
      : `<button class="isl-btn is-main" type="button" data-do="enter" ${s.why && !s.maint ? 'disabled' : ''}>${f.id === 'home' ? '回房間' : '進去'}${s.badge ? `<span class="isl-badge">${s.badge}</span>` : ''}</button>`;
    sh.innerHTML = `<h3>${escapeHtml(f.name)}</h3><p class="isl-sub">${escapeHtml(f.orig)}</p>
      ${s.why ? `<p class="isl-why">${escapeHtml(s.why)}</p>` : ''}
      <div class="isl-row">${btns}<button class="isl-btn" type="button" data-do="dismiss">先不要</button></div>`;
    sh.classList.add('is-show');
  }
  function hideSheet() { const sh = I.root && I.root.querySelector('.isl-sheet'); if (sh) sh.classList.remove('is-show'); if (I.sheetFac && hooks.unsheet) hooks.unsheet(); I.sheetFac = null; }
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
    I.tierId = id; I.tierManual = true;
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
      if (!pts.has(e.pointerId)) { if (e.pointerType === 'mouse') hoverAt(e.clientX, e.clientY); return; }
      const last = pts.get(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 2 && pinch0) { const [a, b] = [...pts.values()]; I.zoom = clamp(zoom0 * pinch0 / Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)), 0.55, 1.9); return; }
      // 一根手指(或滑鼠)拖曳:左右轉鏡頭,有阻尼、最多轉 ±50°
      if (pts.size === 1 && down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 12 && !I.inRoom && !I.camAnim) {
        down.drag = true; const dx = e.clientX - last.x;
        I.yawV = clamp(-dx * 0.006, -0.12, 0.12); I.yaw = clamp((I.yaw || 0) + I.yawV, -0.87, 0.87);
      }
    });
    const up = e => {
      pts.delete(e.pointerId); if (pts.size < 2) pinch0 = 0;
      if (!down) return; const d = Math.hypot(e.clientX - down.x, e.clientY - down.y), dt = e.timeStamp - down.t, drag = down.drag; down = null;
      if (!drag && d < 12 && dt < 600) tap(e.clientX, e.clientY);
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', e => { pts.delete(e.pointerId); down = null; pinch0 = 0; });
    el.addEventListener('wheel', e => { e.preventDefault(); I.zoom = clamp(I.zoom * (1 + e.deltaY * 0.001), 0.55, 1.9); }, { passive: false });
  }
  /* 滑鼠移到設施上:建築微微浮起、名牌亮起來、游標變手指 */
  function hoverAt(cx, cy) {
    if (I.camAnim || I.inRoom || !I.renderer) return;
    const now = performance.now(); if (I._hoverT && now - I._hoverT < 60) return; I._hoverT = now;
    const r = I.renderer.domElement.getBoundingClientRect();
    I.ray.setFromCamera(new THREE.Vector2((cx - r.left) / r.width * 2 - 1, -(cy - r.top) / r.height * 2 + 1), I.camera);
    const hit = I.ray.intersectObjects(I.facMeshes, false);
    I.hover = hit.length ? hit[0].object.userData.fac : null;
    I.renderer.domElement.style.cursor = I.hover ? 'pointer' : '';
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
      I.pop = { id: f.id, t: 0 };   // 點到的建築彈一下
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
      if (document.hidden || I.still) return;
      if (!I.last) I.last = now;
      let dt = (now - I.last) / 1000;
      if (I.T.fps < 60 && dt < 1 / I.T.fps - 0.004) return;   // 省電:30 fps
      I.last = now; perf(dt); dt = Math.min(dt, 0.12); I.time += dt;
      frame(dt);
    };
    I.raf = requestAnimationFrame(loop);
  }
  /* 自動降畫質:學生沒自己選過畫質時,蓋好島 1.5 秒後量 4 秒,平均一幀超過 45 ms 就降一級(提示一次) */
  function perf(dt) {
    if (I.tierManual || !I.T || I.T.id === 'low' || I.camAnim || I.inRoom) return;
    const P = I.perfM || (I.perfM = { skip: 1.5, t: 0, n: 0 });
    if (P.skip > 0) { P.skip -= dt; return; }
    P.t += dt; P.n++;
    if (P.t < 4) return;
    const avg = P.t / P.n; I.perfM = { skip: 1.5, t: 0, n: 0 };
    if (avg > 0.045) {
      const i = TIERS.findIndex(x => x.id === I.T.id), next = TIERS[Math.max(0, i - 1)];
      I.tierId = next.id; build();
      const b = I.root.querySelector('[data-do="gfx"]'); if (b) b.textContent = `畫質:${I.T.name}`;
      hint(`畫面有點卡,先換成「${I.T.name}」畫質(右下角可以自己改)`, 3200);
    }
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
    else if (I.camFix) { I.camPos.copy(I.camFix.pos); I.camLook.copy(I.camFix.look); }
    else { const t = camTarget(), k = Math.min(1, dt * (I.inRoom ? 10 : 3.2)); I.camPos.lerp(t.pos, k); I.camLook.lerp(t.look, k); }
    I.camera.position.copy(I.camPos); I.camera.lookAt(I.camLook);
    if (I.T.shadow) {
      const wide = I.camMode === 'overview' || !!I.camAnim, sc = I.sun.shadow.camera, ext = wide ? 46 : 26;
      if (sc.right !== ext) { sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.updateProjectionMatrix(); }
      const lx = wide ? 0 : I.camLook.x, lz = wide ? -2 : I.camLook.z;
      I.sun.position.set(lx - 30, 60, lz + 40); I.sun.target.position.set(lx, 0, lz);
    }
    IslandKit.U.time.value = time;
    if (I.yawV && !I._dragging) { I.yawV *= Math.pow(0.02, dt); if (Math.abs(I.yawV) < 0.0005) I.yawV = 0; }
    if (I.facGroups) for (const id in I.facGroups) {
      const g = I.facGroups[id], y0 = g.userData.y0 || 0; let lift = I.hover === id ? 0.1 : 0, sc = 1;
      if (I.pop && I.pop.id === id) { I.pop.t += dt; const u = I.pop.t / 0.45; sc = 1 + Math.sin(Math.min(1, u) * Math.PI) * 0.06; if (u >= 1) I.pop = null; }
      g.userData.lift = (g.userData.lift || 0) + (lift - (g.userData.lift || 0)) * Math.min(1, dt * 10);
      g.position.y = y0 + g.userData.lift; g.scale.setScalar(sc);
    }
    IslandBuilds.tick(I.ctx, dt, time);
    IslandWorld.tick(I.ctx, dt, time);
    for (const f of I.floaters || []) f.position.y = f.userData.base + Math.sin(time * 0.8 + f.userData.ph) * 0.5;
    if (I.aurora) I.aurora.material.opacity = 0.25 + Math.sin(time * 0.5) * 0.1;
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
    FAC, STYLE, TIERS, hooks,
    /* 學生端 render() 會一直呼叫(老師加分、名冊更新):只把畫面接回去、換選單,不重蓋島 */
    page(A, pending) {
      if (!I.root) buildRoot();
      I.pending = pending;
      if (!I.tierId) I.tierId = savedTier();
      ensureRenderer((TIERS.find(t => t.id === I.tierId) || TIERS[1]).aa);
      const s = A.student, sid = seriesOf(s), who = (A.classInfo || {}).studentId + '|' + (s && s.pet);
      I.petImg = s ? PetEngine.getImageSrc(s) : '';
      const fresh = !I.world || I.seriesId !== sid || I.who !== who;
      if (fresh) { I.seriesId = sid; I.who = who; build(); I.perfM = null; }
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
          I.doorOpen = I.doorTarget = 0; I.camAnim = null;
          const h = FID.home; I.pet.x = h.ax; I.pet.y = h.ay - 0.5; I.pet.way = []; I.pet.face = 0; I.dismissed = h;
          setCam('follow', true);
        } else { setCam(I.camMode, true); hideSheet(); I.dismissed = nearestFac(); }   // 從設施回來:站在剛才那個門口,不要馬上又跳說明
        syncPet();
        start();
      }
    },
    /* 從房間的門出來(播開門) */
    fromDoor() { I.fromDoor = true; },
    /* 鏡頭飛到某個設施的特寫(點建築 → 鏡頭移過去 → 名牌與進入提示);done 在飛到時呼叫。
       飛到之後停在那裡,直到 flyBack()。prefers-reduced-motion 直接切過去 */
    flyTo(id, dur = 1.1, done) {
      if (!I.camPos || !FID[id]) return;
      const c = camSpot(id, 0.78), P = new THREE.Vector3(c.pos[0], c.pos[2], -c.pos[1]), L = new THREE.Vector3(c.look[0], c.look[2], -c.look[1]);
      const p0 = I.camPos.clone(), l0 = I.camLook.clone(); I.camFix = null;
      I.saved = { pos: p0, look: l0, mode: I.camMode }; I.flyAt = { pos: P.clone(), look: L.clone() };
      if (still()) { I.camPos.copy(P); I.camLook.copy(L); I.camFix = { pos: P, look: L }; if (done) done(); return; }
      I.camAnim = { t: 0, dur, f: t => { const k = ease(t); I.camPos.lerpVectors(p0, P, k); I.camLook.lerpVectors(l0, L, k); }, done: () => { I.camFix = { pos: P, look: L }; if (done) done(); } };
    },
    /* 從特寫回到離開前的鏡頭(位置與視角);沒有存過就回到跟著守護獸 */
    flyBack(dur = 0.9) {
      if (!I.camPos) return;
      const from = I.flyAt || { pos: I.camPos.clone(), look: I.camLook.clone() }, sv = I.saved; I.camFix = null; I.saved = null; I.flyAt = null;
      if (!sv || still()) { I.camAnim = null; if (sv) { I.camPos.copy(sv.pos); I.camLook.copy(sv.look); } return; }
      I.camAnim = { t: 0, dur, f: t => { const k = ease(t); I.camPos.lerpVectors(from.pos, sv.pos, k); I.camLook.lerpVectors(from.look, sv.look, k); }, done: () => {} };
    },
    /* 守護獸走到設施門口(沿著路),到了呼叫 done */
    walkToFac(id, done) { const f = FID[id]; if (f) walkTo(f.ax, f.ay, done); },
    live,
    /* 測試用:現在的島與守護獸的位置 */
    debug() { return { series: I.seriesId, tier: I.tierId, inRoom: I.inRoom, x: I.pet.x, y: I.pet.y, sheet: I.sheetFac && I.sheetFac.id, modal: I.modal, tags: (I.tagEls || []).length }; },
    _goFac(id) { goFac(FID[id]); },
    /* 截圖測試用:把鏡頭固定在某個位置(島上座標 x, y, 高度) */
    _camFix(p, l) { I.camFix = p ? { pos: new THREE.Vector3(p[0], p[2], -p[1]), look: new THREE.Vector3(l[0], l[2], -l[1]) } : null; I.camAnim = null; if (I.still) frame(0.016); },
    /* 截圖測試用:從正前方(南邊)看某個設施的特寫,高度跟著地面 */
    _camFac(id, dist = 1) { const c = camSpot(id, dist); this._camFix(c.pos, c.look); },
    /* 場景空間檢查:回傳問題清單(js/student/12e-island-check.js) */
    _check() { return I.ctx ? IslandCheck.run(I.ctx) : []; },
    /* 除錯畫面:道路中心線、保留範圍、入口、橋頭、河岸、包圍圈、問題點 */
    _debugView(on) {
      if (I.dbg) { I.world.remove(I.dbg); I.dbg.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); I.dbg = null; }
      if (on && I.ctx) { I.dbg = IslandCheck.view(I.ctx, IslandCheck.run(I.ctx)); I.world.add(I.dbg); }
      if (I.still) frame(0.016);
    },
    _reg: () => I.reg,
    _paths: () => I.ctx ? IslandWorld.pathCurves(I.ctx).map(c => ({ pts: c.pts, w: c.w, h: c.h, bridge: c.bridge || null })) : [],
    /* 截圖測試用:停掉連續動畫,只在叫 _camFix 時畫一幀(雲端的軟體算圖一幀要好幾秒) */
    _still(v) { I.still = !!v; if (v) frame(0.016); },
    _setTier(id) { setTier(id); },
    _world: () => I.world,
    _info() { const r = I.renderer.info.render; return { calls: r.calls, tris: r.triangles, geos: I.renderer.info.memory.geometries, tex: I.renderer.info.memory.textures }; },
    _teleport(id) { teleport(FID[id]); },
    _shore: () => I.shore, _rnAt: (x, y) => rnAt(x, y), _H: (x, y) => H(x, y)
  };
})();
