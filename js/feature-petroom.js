/* ============================================
   守護獸的房間:即時 3D,可以自由走動
   ────────────────────────────────────────────
   ── 為什麼從「預先算好的照片」改成即時 3D ──
   上一版是 Blender 算好的照片:相機站在幾個固定的點,每轉 20 度拍一張。
   畫質好(全域光),但**只能站在那幾個點、只能一格一格地轉**,
   而且房間每大一點、每多一個站點,就要多算幾個小時的圖。
   老師要的是「真的能在房間裡走」—— 那只有即時 3D 做得到。

   現在用 three.js 在瀏覽器裡即時畫:
     · 走到哪裡都可以,轉頭是連續的
     · 房間多大只是改一個數字,不必重算任何圖
     · 光影改用即時的:太陽從窗戶照進來(有影子)、天花板的燈、
       半球光補暗部。比 Cycles 平一點,但窗戶的光斑還在

   ── 為什麼不是 ES module、不是載入一個模型檔 ──
   這個專案沒有 build step,而且 file:// 下 module 與 fetch 都會被擋。
   所以 three.js 用傳統 <script> 版(vendor/three/three.min.js,r147),
   而且**進到房間才載**(老師端不必多載 600KB);
   房間本身直接用程式蓋 —— 都是方塊、圓柱、圓錐,不需要模型檔。
   五種風格各長什麼樣子(牆、地板、窗、燈、書桌、地毯)在
   js/feature-petroom-themes.js;換風格是整間拆掉重蓋(paint())。

   ── 座標 ──
   地板座標 (x, y) 和上一版一樣:x 往右、y 往後牆(窗戶那一面),
   原點在房間正中央。存起來的家具位置因此不必搬。
   three.js 是 y 朝上、z 朝自己,所以 地板 (x, y) = three (x, 0, -y)。
   轉頭角度 yaw:0 = 面向後牆,往左轉是正的。

   ── 守護獸是那 32 張插畫,不是 3D 模型 ──
   放成一張永遠面向鏡頭的 Sprite,腳踩在地板上、有一圈影子。
   在 3D 場景裡,所以家具擋得住牠、牠也擋得住家具 —— 不必自己排前後。
============================================ */

const PetRoom = {
  THREE_SRC: 'vendor/three/three.min.js',

  meta: null,         // 載入之後:{ room, wallH }。false = 這台用不了(沒有 WebGL)
  items: null,        // 型錄:買得到哪些家具
  styles: null,       // 型錄:買得到哪些房間風格
  style: 'wood',
  placed: [],         // 這位學生擺了哪些、擺在哪 [{id, x, y, r}]
  editing: false,
  onChange: null,     // 擺好之後要存起來(學生端接雲端)
  onFrame: null,      // 鏡頭動了就通知外面(房間裡那台電腦的熱區要跟著走)
  el: null,

  /* 房間的大小(公尺)。即時 3D 的好處:這裡改一個數字就好 */
  ROOM: 12,
  WALL_H: 3.2,
  EYE: 1.45,          // 小學生的視線高度

  /* 學生站哪裡、看哪裡 */
  view: { x: 0, y: -2.6, yaw: 0, pitch: -0.2 },
  /* 守護獸站哪裡。一進來就在正前方 */
  petSpot: { x: 0.8, y: 0.6 },

  /* ---------- 載入 ----------
     家具與風格的型錄從 assets/room/*-data.js 進來(<script> 載的)。
     three.js 用到的時候才載。沒有 WebGL(很舊的電腦、被關掉)
     就安靜退回原本的守護獸畫面 —— 一個裝飾功能不該把整個分頁弄壞。 */
  async load() {
    if (this.meta !== null) return this.meta;
    const w = (typeof window !== 'undefined') ? window : {};
    this.items = w.PET_ROOM_ITEMS || [];
    this.styles = w.PET_ROOM_STYLES || [];
    if (!this.styles.length || !this.webgl() || !(await this.loadThree())) {
      this.meta = false;
      return false;
    }
    if (!this.styleById(this.style)) this.style = this.freeStyle();
    this.meta = { room: this.ROOM, wallH: this.WALL_H };
    return this.meta;
  },

  available() { return !!this.meta; },

  /* 3.42.0:結果記住、測試用的 context 立刻還回去。以前每次進大廳、按出發都開一個新的不還,
     iPad 同時開的 context 有上限,超過時系統會把最舊的(常常是房間或地城正在用的)收掉 */
  webgl() {
    if (this._gl != null) return this._gl;
    try {
      const c = document.createElement('canvas');
      const gl = c.getContext('webgl2') || c.getContext('webgl');
      this._gl = !!gl;
      try { const x = gl && typeof gl.getExtension === 'function' ? gl.getExtension('WEBGL_lose_context') : null; if (x && x.loseContext) x.loseContext(); } catch (e) { }
    } catch (e) { this._gl = false; }
    return this._gl;
  },

  loadThree() {
    if (typeof THREE !== 'undefined') return Promise.resolve(true);
    if (this._threeP) return this._threeP;
    this._threeP = new Promise(res => {
      const s = document.createElement('script');
      const v = (document.querySelector('script[src*="feature-petroom.js"]') || {}).src || '';
      const q = v.indexOf('?') >= 0 ? v.slice(v.indexOf('?')) : '';
      s.src = this.THREE_SRC + q;
      s.onload = () => res(typeof THREE !== 'undefined');
      s.onerror = () => res(false);
      document.head.appendChild(s);
    });
    return this._threeP;
  },

  itemById(id) { return (this.items || []).find(i => i.id === id) || null; },

  styleById(id) { return (this.styles || []).find(s => s.id === id) || null; },

  /* 預設那一種不用買 —— 不然學生一開始連房間都沒有 */
  freeStyle() {
    const f = (this.styles || []).find(s => s.free);
    return f ? f.id : ((this.styles || [])[0] || {}).id;
  },

  setStyle(id) {
    if (!this.styleById(id)) return false;
    this.style = id;
    if (this.scene) this.paint();
    return true;
  },

  /* ---------- 房間風格:光與家具的配色 ----------
     牆、地板、窗、燈、書桌長什麼樣子在 js/feature-petroom-themes.js;
     這裡只管光(太陽、補光、天花板的燈)與幾件家具的配色。
     顏色是線性的(0–1),輸出時才轉成 sRGB。 */
  LOOKS: {
    wood:   { sun: [1.0, 0.90, 0.72], sky: [0.80, 0.90, 1.0], sunK: 1, ambK: 1, lampK: 1,
              hemi: [1.0, 0.96, 0.90], ground: [0.54, 0.42, 0.29], lamp: [1.0, 0.88, 0.72],
              trim: [0.52, 0.36, 0.22], woodD: [0.40, 0.25, 0.13],
              cush: [0.78, 0.45, 0.38], cush2: [0.92, 0.82, 0.70] },
    forest: { sun: [0.95, 1.0, 0.72], sky: [0.70, 0.86, 0.62], sunK: 1, ambK: 0.95, lampK: 1.5,
              hemi: [0.90, 1.0, 0.84], ground: [0.36, 0.30, 0.18], lamp: [1.0, 0.78, 0.50],
              trim: [0.34, 0.21, 0.10], woodD: [0.24, 0.14, 0.06],
              cush: [0.42, 0.56, 0.30], cush2: [0.86, 0.80, 0.62] },
    sakura: { sun: [1.0, 0.90, 0.88], sky: [0.95, 0.85, 0.90], sunK: 1, ambK: 1.05, lampK: 1.1,
              hemi: [1.0, 0.95, 0.95], ground: [0.60, 0.50, 0.40], lamp: [1.0, 0.93, 0.82],
              trim: [0.40, 0.24, 0.14], woodD: [0.22, 0.12, 0.06],
              cush: [0.80, 0.40, 0.52], cush2: [0.98, 0.88, 0.90] },
    ocean:  { sun: [0.70, 0.92, 1.0], sky: [0.26, 0.70, 1.0], sunK: 0.95, ambK: 1.1, lampK: 1.4,
              hemi: [0.62, 0.86, 1.0], ground: [0.30, 0.45, 0.55], lamp: [0.62, 0.86, 1.0],
              trim: [0.85, 0.86, 0.84], woodD: [0.62, 0.56, 0.46],
              cush: [0.24, 0.52, 0.72], cush2: [0.92, 0.90, 0.80] },
    night:  { sun: [0.44, 0.58, 1.0], sky: [0.04, 0.09, 0.30], sunK: 0.25, ambK: 0.4, lampK: 2.2,
              hemi: [0.55, 0.60, 1.0], ground: [0.12, 0.10, 0.25], lamp: [0.85, 0.75, 1.0],
              trim: [0.16, 0.18, 0.28], woodD: [0.10, 0.11, 0.18],
              cush: [0.30, 0.28, 0.62], cush2: [0.62, 0.66, 0.90] }
  },

  look() { return this.LOOKS[this.style] || this.LOOKS.wood; },

  /* ---------- 地板座標的限制 ---------- */
  inRoom(p, pad) {
    const half = this.ROOM / 2 - (pad === undefined ? 0.45 : pad);
    return { x: Math.max(-half, Math.min(half, Number(p.x) || 0)),
             y: Math.max(-half, Math.min(half, Number(p.y) || 0)) };
  },

  /* 書桌靠著後牆,誰都不能走進去 */
  DESK: { x: -3.6, y: 12 / 2 - 0.45, w: 1.7, d: 0.9 },   // 靠後牆(ROOM / 2 - 0.45)

  outOfDesk(p, pad) {
    const d = this.DESK;
    const hx = d.w / 2 + pad, hy = d.d / 2 + pad;
    const dx = p.x - d.x, dy = p.y - d.y;
    if (Math.abs(dx) >= hx || Math.abs(dy) >= hy) return p;
    // 從最近的那一邊推出去
    const ex = hx - Math.abs(dx), ey = hy - Math.abs(dy);
    return ex < ey ? { x: d.x + Math.sign(dx || 1) * hx, y: p.y }
                   : { x: p.x, y: d.y + Math.sign(dy || -1) * hy };
  },

  keepOff(p, c, r) {
    const dx = p.x - c.x, dy = p.y - c.y;
    const d = Math.hypot(dx, dy);
    if (d >= r) return p;
    const a = d < 1e-4 ? -Math.PI / 2 : Math.atan2(dy, dx);
    return { x: c.x + Math.cos(a) * r, y: c.y + Math.sin(a) * r };
  },

  /* 家具:在房間裡、不壓在書桌上 */
  clampFloor(p) {
    return this.inRoom(this.outOfDesk(this.inRoom(p), 0.4));
  },

  /* 家具擋路的半徑(地毯是平的,可以走上去) */
  RADIUS: { bed: 0.85, toybox: 0.7, shelf: 0.6, lamp: 0.35, plant: 0.4,
            bowl: 0.35, water: 0.35, ball: 0.3 },

  solid(p, pad, skipId) {
    let q = this.outOfDesk(p, pad);
    for (const it of this.placed) {
      const r = this.RADIUS[it.id];
      if (!r || it.id === skipId) continue;
      q = this.keepOff(q, it, r + pad);
    }
    return this.inRoom(q, pad + 0.1);
  },

  /* 守護獸:不穿過家具、不貼在鏡頭上(太近會蓋滿整個畫面) */
  PET_R: 1.3,
  clampPet(p) {
    let q = this.solid(this.inRoom(p), 0.3);
    q = this.keepOff(q, this.view, this.PET_R);
    return this.solid(q, 0.3);
  },

  /* 學生:不穿牆、不穿家具、不穿過守護獸 */
  clampView(p) {
    let q = this.solid(this.inRoom(p, 0.35), 0.3);
    q = this.keepOff(q, this.petSpot, 0.6);
    return this.solid(q, 0.3);
  },

  /* ---------- 畫 ---------- */
  html(pet) {
    if (!this.meta) return '';
    this._pet = pet;
    return `
      <div class="room ${this.editing ? 'is-editing' : ''}" id="petRoom" tabindex="0"
           aria-label="${escapeHtml(pet.name)}的房間">
        <div class="room-hint">${this.hint()}</div>
      </div>`;
  },

  hint() {
    if (this.editing) return '拖曳家具換位置 · 點一下家具轉方向';
    /* 手機、平板沒有鍵盤:不要叫孩子按 WASD */
    const touch = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
    return touch
      ? '拖曳看四周 · 點地板讓牠走過去 · 點兩下自己走過去'
      : '拖曳看四周 · WASD 或方向鍵走路 · 點地板讓牠走過去 · 點兩下自己走過去';
  },

  /* 學生端每次重畫都會換掉這一塊 HTML。WebGL 的 context 一個瀏覽器分頁
     只能開十幾個,所以 renderer 與場景**只建一次**,每次掛回新的容器。 */
  mount() {
    if (!this.meta) return;
    this.el = document.getElementById('petRoom');
    if (!this.el) return;
    if (!this.renderer) this.build();
    this.el.insertBefore(this.renderer.domElement, this.el.firstChild);
    this.setPetImage(this._pet && this._pet.img);
    this.mountPetDom();
    this.syncItems();
    this.resize();
    this.wire();
    this.start();
  },

  /* ---------- 建場景 ---------- */
  /* 房間與家具用的材質(3.48.0 抽出來:島上的家具展示間也用同一套家具模型,js/student/13d-scene-shop.js) */
  makeMats(L) {
    const T = THREE, mats = {};
    const M = (name, c, rough, extra) => {
      const m = new T.MeshStandardMaterial(Object.assign(
        { color: new T.Color(c[0], c[1], c[2]), roughness: rough === undefined ? 0.7 : rough,
          metalness: 0 }, extra || {}));
      mats[name] = m;
      return m;
    };
    M('trim', L.trim, 0.55);
    M('desk', [0.46, 0.30, 0.17], 0.5);
    M('dark', [0.10, 0.10, 0.12], 0.4);
    M('screen', [0.6, 0.8, 1.0], 0.2, { emissive: new T.Color(0.45, 0.72, 1.0), emissiveIntensity: 1.2 });
    M('keys', [0.80, 0.80, 0.83], 0.5);
    M('door', [0.58, 0.40, 0.24], 0.5);
    M('knob', [0.78, 0.68, 0.36], 0.3, { metalness: 0.8 });
    M('picA', [0.42, 0.62, 0.78], 0.8);
    M('picB', [0.86, 0.66, 0.42], 0.8);
    M('picC', [0.56, 0.72, 0.52], 0.8);
    M('cork', [0.66, 0.48, 0.30], 0.9);
    M('clock', [0.96, 0.95, 0.92], 0.6);
    M('hand', [0.18, 0.18, 0.20], 0.5);
    M('metal', [0.70, 0.70, 0.74], 0.35, { metalness: 0.7 });
    M('lampsh', [0.96, 0.90, 0.75], 0.6, { emissive: new T.Color(1.0, 0.88, 0.62), emissiveIntensity: 0.9 });
    // 家具
    M('cush', [0.78, 0.45, 0.38], 0.9);
    M('cush2', [0.92, 0.82, 0.70], 0.92);
    M('bowl', [0.86, 0.86, 0.88], 0.35);
    M('bowlin', [0.55, 0.38, 0.24], 0.7);
    M('water', [0.45, 0.72, 0.88], 0.15);
    M('leaf', [0.25, 0.48, 0.26], 0.7);
    M('pot', [0.68, 0.42, 0.32], 0.65);
    M('ballA', [0.86, 0.32, 0.30], 0.35);
    M('ballB', [0.96, 0.93, 0.86], 0.35);
    M('rug', [0.35, 0.55, 0.42], 0.95);
    M('rug2', [0.78, 0.74, 0.60], 0.95);
    M('bookA', [0.70, 0.30, 0.28], 0.8);
    M('bookB', [0.28, 0.45, 0.62], 0.8);
    M('bookC', [0.85, 0.70, 0.35], 0.8);
    M('woodD', [0.40, 0.25, 0.13], 0.6);
    return mats;
  },

  build() {
    const T = THREE;
    const r = new T.WebGLRenderer({ antialias: true, powerPreference: 'low-power' });
    r.outputEncoding = T.sRGBEncoding;
    r.toneMapping = T.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.05;
    r.shadowMap.type = T.PCFSoftShadowMap;
    /* 教室的筆電很舊:像素比壓在 1.5,畫面還是清楚,GPU 少畫一半。
       之前在這台電腦量過太卡的話,一開始就用省電畫質(見 watchSpeed) */
    this.renderer = r;
    this.setLowQuality(this.lowQuality || this.savedLow());
    r.domElement.className = 'room-canvas';

    const scene = new T.Scene();
    this.scene = scene;
    this.camera = new T.PerspectiveCamera(60, 1, 0.05, 60);
    this.ray = new T.Raycaster();

    this.mats = this.makeMats(this.look());

    this.buildLights();
    this.buildPet();
    this.itemMeshes = {};
    this.paint();
  },

  /* 幾個小工具:Blender 那一版的尺寸是 z 朝上,這裡照抄、換軸 */
  box(parent, sx, sy, sz, x, y, z, mat, opt) {
    const T = THREE;
    const m = new T.Mesh(new T.BoxGeometry(sx, sz, sy), mat);
    m.position.set(x, z, -y);
    m.castShadow = !(opt && opt.noCast);
    m.receiveShadow = true;
    parent.add(m);
    return m;
  },
  cyl(parent, rTop, rBot, h, x, y, z, mat, seg) {
    const T = THREE;
    const m = new T.Mesh(new T.CylinderGeometry(rTop, rBot, h, seg || 32), mat);
    m.position.set(x, z, -y);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  },
  ball(parent, r, x, y, z, mat, sx, sy, sz) {
    const T = THREE;
    const m = new T.Mesh(new T.SphereGeometry(r, 24, 16), mat);
    m.position.set(x, z, -y);
    m.scale.set(sx || 1, sz || 1, sy || 1);
    m.castShadow = true;
    parent.add(m);
    return m;
  },

  /* 後牆的窗戶(x 中心)。窗台高 1.2、窗高 1.5 */
  WINDOWS: [-0.6, 2.2, 4.6],
  WIN: { w: 1.9, h: 1.5, z: 1.95 },
  LAMP_SPOTS: [[0, 0], [-3, -3], [3, -3], [-3, 3], [3, 3]],

  buildLights() {
    const T = THREE;
    const S = this.scene;
    const half = this.ROOM / 2;
    this.hemi = new T.HemisphereLight(0xfff6ea, 0x8a6a4a, 0.55);
    S.add(this.hemi);
    this.amb = new T.AmbientLight(0xffffff, 0.18);
    S.add(this.amb);

    /* 太陽從後牆的窗戶斜斜照進來。牆會擋光,所以地板上只有
       窗戶形狀的那幾塊亮 —— 有這幾塊光斑,房間才有方向感。 */
    const sun = new T.DirectionalLight(0xffffff, 1.5);
    sun.position.set(-4, 7, -(half + 7));
    sun.target.position.set(1.5, 0, 0.5);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const sc = sun.shadow.camera;
    sc.left = -11; sc.right = 11; sc.top = 11; sc.bottom = -11; sc.near = 1; sc.far = 40;
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.03;
    S.add(sun, sun.target);
    this.sun = sun;

    // 天花板的燈:不投影子(五盞都投的話舊筆電跑不動),只是把房間照亮
    this.lamps = this.LAMP_SPOTS.map(([x, y]) => {
      const l = new T.PointLight(0xffe2b8, 0.35, 9, 1.6);
      l.position.set(x, this.WALL_H - 0.7, -y);
      S.add(l);
      return l;
    });
  },

  /* 換風格:整間房間(牆、地板、窗、燈、書桌、牆上的東西)拆掉重蓋,
     光與家具的顏色跟著換。地毯的外型也跟風格走,所以家具全部重建。
     舊的那一套的貼圖與形狀要釋放 —— 學生來回切幾次風格,
     顯示卡的記憶體不能一直長上去。 */
  paint() {
    const T = THREE, L = this.look(), m = this.mats;
    ['trim', 'woodD', 'cush', 'cush2'].forEach(k => m[k].color.setRGB(...L[k]));
    if (this.roomGroup) {
      this.scene.remove(this.roomGroup);
      this.dispose(this.roomGroup);
    }
    const built = RoomThemes.build(this, this.style);
    this.roomGroup = built.group;
    this.floor = built.floor;
    this.anim = built.anim;
    this.door = null;
    built.group.traverse(o => { if (o.userData.door) this.door = o; });
    this.scene.add(built.group);
    this.parts = Object.assign({ style: this.style }, RoomThemes.spec(this.style));

    this.sun.color.setRGB(...L.sun);
    this.sun.intensity = 1.5 * L.sunK;
    this.hemi.color.setRGB(...L.hemi);
    this.hemi.groundColor.setRGB(...L.ground);
    this.hemi.intensity = 0.55 * L.ambK;
    this.amb.intensity = 0.18 * L.ambK;
    this.lamps.forEach(l => { l.intensity = 0.35 * L.lampK; l.color.setRGB(...L.lamp); });
    m.lampsh.emissiveIntensity = 0.9 * Math.max(1, L.lampK * 0.8);
    this.scene.background = new T.Color(...L.sky);

    // 地毯換了外型:家具全部拿掉重建
    Object.keys(this.itemMeshes || {}).forEach(id => {
      this.scene.remove(this.itemMeshes[id]);
      this.dispose(this.itemMeshes[id]);
      delete this.itemMeshes[id];
    });
    this.syncItems();
  },

  /* 釋放一整組東西的形狀,以及這一套風格自己建的材質與貼圖
     (共用的家具材質不放,下一套還要用) */
  dispose(group) {
    const done = new Set();
    group.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      const ms = Array.isArray(o.material) ? o.material : (o.material ? [o.material] : []);
      ms.forEach(mt => {
        if (!mt.userData.own || done.has(mt)) return;
        done.add(mt);
        ['map', 'emissiveMap', 'bumpMap'].forEach(k => { if (mt[k]) mt[k].dispose(); });
        mt.dispose();
      });
    });
  },

  /* ---------- 守護獸 ---------- */
  PET_H: 1.1,

  buildPet() {
    const T = THREE;
    const sm = new T.SpriteMaterial({ transparent: true, depthWrite: false });
    const sp = new T.Sprite(sm);
    sp.center.set(0.5, 0);           // 錨點在腳底
    sp.name = 'pet';
    sp.visible = false;              // 貼圖載進來才出現(沒貼圖的 Sprite 是一塊白板)
    sp.scale.set(this.PET_H, this.PET_H, 1);
    this.pet = sp;
    // 影子:一圈從中間往外淡掉的圓,平貼在地上
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(0,0,0,.45)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
    const sh = new T.Mesh(new T.PlaneGeometry(1, 1),
      new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false }));
    sh.rotation.x = -Math.PI / 2;
    this.petShadow = sh;
    this.scene.add(sp, sh);
  },

  setPetImage(src) {
    if (!src || src === this._petSrc) return;
    this._petSrc = src;
    this.petDom = false;
    const key = this.modelKey(src);
    /* 有 3D 模型的:模型載好之前什麼都不顯示,不要先閃一下 2D 圖再換成模型。
       模型載失敗才把 2D 圖拿出來(petRevealSprite) */
    this._modelWait = !!key;
    if (key) {
      this.pet.visible = false;
      const old = this.el && this.el.querySelector('.room-pet-dom');
      if (old) old.remove();
    }
    this.setPetModel(key);
    const fallback = () => {
      /* 雙擊 index.html 打開(file://)的時候,瀏覽器不准把本機的圖片
         放進 WebGL。退一步:用一張蓋在畫面上的 <img>,位置每一幀投影出來。
         代價是家具擋不住牠(牠永遠畫在最上面),但至少看得到牠。 */
      if (this.petModel || this._modelWait) return;
      this.petDom = true;
      this.pet.visible = false;
      this.mountPetDom();
    };
    /* file:// 一定會被擋,不必先試(試了會在 console 留一行紅字) */
    if (location.protocol === 'file:') { fallback(); return; }
    new THREE.TextureLoader().load(src, t => {
      t.encoding = THREE.sRGBEncoding;
      /* 3.42.0:換圖(守護獸進化、換一位學生)時把舊的貼圖放掉 */
      const old = this.pet.material.map;
      if (old && old !== t) old.dispose();
      this.pet.material.map = t;
      this.pet.material.needsUpdate = true;
      this._petAspect = (t.image && t.image.width / t.image.height) || 1;
      this.pet.visible = !this.petModel && !this._modelWait;   // 3D 模型接手(或還在載)的話,立牌不要冒出來
    }, undefined, fallback);
  },

  /* ---------- 3D 的守護獸 ----------
     有做好 3D 模型的(種類 + 階段)就用模型,沒有的照舊用 2D 立牌。
     模型是 GLB 用 base64 包在 assets/pets3d/<key>.js 裡,用到才載 ——
     一隻約 1MB,沒用到的學生不必下載。GLTFLoader 也是用到才載。
     模型載好之前先不顯示(不閃 2D 圖);載失敗才退回 2D 立牌。 */
  /* h:在房間裡的高度(公尺);swim、float:見下面的魚;fx:特效組合(js/feature-petroom-fx.js 的 PetFx.PRESETS);
     yaw:模型原本的頭不是朝 +z 時,先轉多少(弧度)把頭轉到 +z;
     still:這些骨頭不跟動作走(名字的正規式),留在站姿;
     backwards:動作倒著播(骨架綁反、腳往後踩時用) */
  MODELS: {
    'bear-guardian': { h: 1.15, fx: 'waterGuardian' },
    'cat-guardian': { h: 0.9, fx: 'forestGuardian' },
    'deer-guardian': { h: 1.1, fx: 'leafGuardian' },
    /* 台灣雲豹:Meshy 把骨架綁反了 —— 骨架的頭在模型的屁股那端,模型真正的頭綁在「尾巴」骨頭上。
       所以:yaw 轉 +90° 讓模型的頭朝 +z;尾巴骨頭(其實是脖子和頭)不跟動作,不然走路頭垂到地上;
       動作倒著播,不然腳是往後踩(倒退走)。重綁一次骨架就不用這三項。 */
    'leopard-guardian': { h: 0.9, fx: 'iceGuardian', yaw: Math.PI / 2, still: /^tail/, backwards: true },
    'macaque-guardian': { h: 1.05, fx: 'scrollGuardian' },
    'serow-guardian': { h: 1.2, fx: 'cliffGuardian' },
    /* 魚沒有骨架:swim 用程式讓身體到尾巴左右擺(頭在 +z);float 浮在離地多高;
       face 停下來時不正對學生、斜一點(弧度),正對的話只看得到一顆頭 */
    'salmon-guardian': { h: 0.5, swim: true, float: 0.4, face: 0.75, fx: 'sakuraGuardian' },
    /* 台灣白海豚:Meshy 通用骨架(只有編號、沒有動作),程式轉骨頭游泳。海豚的尾巴是上下擺(魚是左右擺)。
       spine 從背到尾巴根;fins 兩邊胸鰭 [根, 中, 尖];flukes 兩片尾鰭 [根, 尖] */
    'dolphin-guardian': { h: 0.8, float: 0.35, face: 0.6, fx: 'oceanGuardian', dolphin: {
      spine: ['Bone_006', 'Bone_005', 'Bone_004', 'Bone_003', 'Bone_002', 'Bone_001'],
      fins: [['Bone_009', 'Bone_008', 'Bone_007'], ['Bone_012', 'Bone_011', 'Bone_010']],
      flukes: [['Bone_018', 'Bone_017'], ['Bone_016', 'Bone_015']] } },
    /* 鳥:Meshy 的通用自動骨架(骨頭沒有名字,只有編號),哪幾根是翅膀、腳寫在這裡。
       wings:[肩膀, 前臂](哪一邊程式自己看);legs:[大腿, 小腿]。
       翅膀角度程式會依骨頭方向自己算,通常不用調;要調的話:fold 收起來翅膀指的方向 [x, y, z](預設 [-0.05, -0.85, -1],往後往下)、
       foldTwist 收好後繞翅膀長軸再轉幾度、twist 飛的時候翅面轉平幾度(預設 85) */
    'pheasant-guardian': { h: 1.2, fx: 'thunderGuardian', bird: {
      wings: [['Bone_024', 'Bone_023'], ['Bone_020', 'Bone_019']],
      legs: [['Bone_009', 'Bone_007'], ['Bone_013', 'Bone_011']] } },
    /* 鳳凰:跟帝雉一樣是 Meshy 通用骨架(只有編號);翅膀收得比較直才貼身,腳長所以飛的時候往後伸 */
    'fenghuang-guardian': { h: 1.25, fx: 'phoenixGuardian', face: 0.3, bird: { fold: [-0.03, -1.25, -0.8], legFly: [35, 30],
      wings: [['Bone_022', 'Bone_043'], ['Bone_020', 'Bone_041']],
      legs: [['Bone_017', 'Bone_016'], ['Bone_014', 'Bone_013']] } },
    /* 台灣藍鵲:Meshy 沒綁骨架,骨架是 tools/pet3d/rig-bird.mjs 做的(骨頭有名字) */
    'magpie-guardian': { h: 1.0, fx: 'starGuardian', bird: {
      wings: [['wingR1', 'wingR2'], ['wingL1', 'wingL2']],
      legs: [['legR1', 'legR2'], ['legL1', 'legL2']] } },
    /* 黑面琵鷺:Meshy 沒綁骨架,跟藍鵲一樣用 rig-bird.mjs 自己綁。
       legFly:飛的時候 [大腿, 小腿] 往後轉幾度(預設 [55, -45] 是短腳鳥;琵鷺腳長,要整條往後伸直);
       face:停下來微微側身,才看得到湯匙嘴的形狀 */
    'spoonbill-guardian': { h: 1.25, fx: 'rainbowGuardian', face: 0.45, bird: { legFly: [40, 35],
      wings: [['wingR1', 'wingR2'], ['wingL1', 'wingL2']],
      legs: [['legR1', 'legR2'], ['legL1', 'legL2']] } },
    /* 穿山甲:Meshy 沒綁骨架,骨架是 tools/pet3d/rig-quad.mjs 做的;走路由程式轉骨頭 */
    'pangolin-guardian': { h: 0.7, fx: 'earthGuardian', quad: {
      legs: [['legFR1', 'legFR2'], ['legFL1', 'legFL2'], ['legBR1', 'legBR2'], ['legBL1', 'legBL2']],
      tail: ['tail1', 'tail2'], head: 'head' } },
    /* 貔貅:Meshy 四足骨架,檔案裡就有走路、跑步 */
    'pixiu-guardian': { h: 1.05, fx: 'pearlGuardian', face: 0.5 },
    /* 獬豸:Meshy 四足骨架,檔案裡就有走路、跑步 */
    'xiezhi-guardian': { h: 1.15, fx: 'justiceGuardian', face: 0.45 },
    /* 年獸、玄武、白虎:Meshy 四足骨架,檔案裡就有走路、跑步 */
    'nian-guardian': { h: 1.2, fx: 'festivalGuardian', face: 0.4 },
    'xuanwu-guardian': { h: 0.95, fx: 'tideGuardian', face: 0.5 },
    'baihu-guardian': { h: 1.1, fx: 'galeGuardian', face: 0.5 },
    /* 白澤:Meshy 四足骨架(有名字)、沒有動作,跟麒麟一樣程式走路 */
    'baize-guardian': { h: 1.25, fx: 'wisdomGuardian', face: 0.45, quad: { swing: 20, bend: 32,
      legs: [['frontLwrR', 'frontHorselinkR'], ['frontLwrL', 'frontHorselinkL'], ['rearUprR', 'rearLwrR'], ['rearUprL', 'rearLwrL']],
      tail: ['tail2', 'tail4'], head: 'head' } },
    /* ── 希臘神話:都是 Meshy 骨架、沒有動作,程式走路或飛 ──
       quad.wings:[肩膀, 翅膀中段, 翅尖…],停著輕輕搧、移動時大力拍;
       quad.fly:移動時離地多高(天馬、獅鷲、金羊跑著跑著飛起來) */
    'pegasus-guardian': { h: 1.35, fx: 'pegasusGuardian', face: 0.45, quad: { swing: 20, bend: 32, fly: 0.3,
      wings: [['spine_08', 'spine_06', 'spine_05'], ['spine_12', 'spine_10', 'spine_09']],
      legs: [['frontUprR', 'frontLwrR'], ['frontUprL', 'frontLwrL'], ['rearUprR', 'rearLwrR'], ['rearUprL', 'rearLwrL']],
      tail: ['tail2', 'tail4'], head: 'head' } },
    'griffin-guardian': { h: 1.15, fx: 'griffinGuardian', face: 0.4, quad: { swing: 20, bend: 32, fly: 0.25,
      wings: [['spine_16', 'spine_14', 'spine_13'], ['spine_10', 'spine_08', 'spine_07']],
      legs: [['frontUprR', 'frontLwrR'], ['frontUprL', 'frontLwrL'], ['rearUprR', 'rearLwrR'], ['rearUprL', 'rearLwrL']],
      tail: ['tail1', 'tail3'], head: 'head' } },
    'goldenram-guardian': { h: 1.15, fx: 'fleeceGuardian', face: 0.4, quad: { swing: 20, bend: 32, fly: 0.25,
      wings: [['spine_07', 'spine_06', 'spine_13'], ['spine_05', 'spine_04', 'spine_09']],
      legs: [['frontLwrR', 'frontLegR_03'], ['frontLwrL', 'frontLegL_03'], ['rearLegR_01', 'rearLwrR'], ['rearLegL_01', 'rearLwrL']],
      tail: ['tail2'], head: 'head' } },
    /* 斯芬克斯的翅膀(wingL1…)、海馬駒的尾巴(tailB、tailC):Meshy 沒綁好,用 tools/pet3d/rig-fix.mjs 加骨頭 */
    'sphinx-guardian': { h: 1.05, fx: 'riddleGuardian', face: 0.45, quad: { swing: 20, bend: 32,
      wings: [['wingL1', 'wingL2'], ['wingR1', 'wingR2']],
      legs: [['frontUprR', 'frontLwrR'], ['frontUprL', 'frontLwrL'], ['rearUprR', 'rearLwrR'], ['rearUprL', 'rearLwrL']],
      tail: ['tail2', 'tail4'], head: 'head' } },
    'hippocampus-guardian': { h: 1.15, fx: 'seafoamGuardian', face: 0.45, quad: { swing: 20, bend: 32,
      legs: [['frontUprR', 'frontLwrR'], ['frontUprL', 'frontLegL_03'], ['rearUprR', 'rearLwrR'], ['rearUprL', 'rearLwrL']],
      tail: ['tail_02', 'tailB'], head: 'head' } },
    'chimera-guardian': { h: 1.05, fx: 'chimeraGuardian', face: 0.45, quad: { swing: 20, bend: 32,
      legs: [['frontUprR', 'frontLwrR'], ['frontUprL', 'frontLwrL'], ['rearUprR', 'rearHorselinkR'], ['rearUprL', 'rearLwrL']],
      tail: ['tail2', 'tail4'], head: 'head' } },
    'boar-guardian': { h: 1.05, fx: 'snowGuardian', face: 0.5, quad: { swing: 20, bend: 32,
      legs: [['frontUprR', 'frontLwrR'], ['frontUprL', 'frontLwrL'], ['rearUprR', 'rearLwrR'], ['rearUprL', 'rearLwrL']],
      tail: ['tail1'], head: 'head' } },
    'nemean-guardian': { h: 1.05, fx: 'nemeanGuardian', face: 0.45, quad: { swing: 20, bend: 32,
      legs: [['frontUprR', 'frontLwrR'], ['frontUprL', 'frontLwrL'], ['rearUprR', 'rearLwrR'], ['rearUprL', 'rearLwrL']],
      tail: ['tail2', 'tail4'], head: 'head' } },
    'hind-guardian': { h: 1.35, fx: 'moonGuardian', face: 0.45, quad: { swing: 20, bend: 32,
      legs: [['frontUprR', 'frontLwrR'], ['frontUprL', 'frontLwrL'], ['rearUprR', 'rearLwrR'], ['rearUprL', 'rearLwrL']],
      tail: ['tail1', 'tail3'], head: 'head' } },
    /* 雅典娜的貓頭鷹、銅羽鳥、赫拉的孔雀:Meshy 通用骨架(只有編號),跟帝雉一樣 */
    'owl-guardian': { h: 1.1, fx: 'owlGuardian', face: 0.3, bird: { legFly: [45, 25],
      wings: [['Bone_011', 'Bone_017'], ['Bone_013', 'Bone_021']],
      legs: [['Bone_005', 'Bone_004'], ['Bone_008', 'Bone_007']],
      tail: ['Bone_010', 'Bone_009'] } },
    'stymphalian-guardian': { h: 1.15, fx: 'bronzeGuardian', face: 0.35, bird: { legFly: [45, 25],
      wings: [['Bone_011', 'Bone_026'], ['Bone_013', 'Bone_029']],
      legs: [['Bone_007', 'Bone_006'], ['Bone_010', 'Bone_009']],
      tail: ['Bone_025', 'Bone_024'] } },
    'argus-guardian': { h: 1.3, fx: 'peacockGuardian', face: 0.3, bird: { legFly: [40, 30],
      wings: [['Bone_029', 'Bone_039'], ['Bone_027', 'Bone_034']],
      legs: [['Bone_005', 'Bone_004'], ['Bone_008', 'Bone_007']],
      tail: ['Bone_010', 'Bone_009'] } },
    /* 朱雀:Meshy 通用骨架(只有編號),跟鳳凰一樣程式轉骨頭飛 */
    'zhuque-guardian': { h: 1.15, fx: 'emberGuardian', face: 0.4, bird: { fold: [-0.03, -1, -0.9], legFly: [40, 30],
      wings: [['Bone_024', 'Bone_022'], ['Bone_020', 'Bone_018']],
      legs: [['Bone_012', 'Bone_010'], ['Bone_007', 'Bone_005']] } },
    /* 鯤鵬:有翅膀、沒有腳、一條長尾巴 → hover:一直浮在空中拍翅膀,不落地;tail:從腰到尾巴尖,一條波往後傳 */
    'kunpeng-guardian': { h: 1.3, fx: 'skyseaGuardian', face: 0.4, bird: { hover: 0.12, twist: 40,
      wings: [['Bone_013', 'Bone_012'], ['Bone_010', 'Bone_009']],
      tail: ['Bone_008', 'Bone_007', 'Bone_006', 'Bone_005', 'Bone_004', 'Bone_003'] } },
    /* 青龍:Meshy 通用骨架。身體很長,停下來尾巴盤到身邊,移動時拉直、像蛇一樣左右擺著游。
       front 從腰往胸口、neck 脖子根到頭、tail 從腰到尾巴尖、legs [上臂, 前臂] */
    'qinglong-guardian': { h: 0.9, float: 0.3, face: 0.35, fx: 'azureGuardian', dragon: {
      front: ['Bone_001', 'Bone_022', 'Bone_048', 'Bone_051'], neck: ['Bone_066', 'Bone_065', 'Bone_064'],
      tail: ['Bone_021', 'Bone_020', 'Bone_019', 'Bone_018', 'Bone_017', 'Bone_016', 'Bone_015', 'Bone_014', 'Bone_013', 'Bone_012', 'Bone_011', 'Bone_010'],
      legs: [['Bone_057', 'Bone_056'], ['Bone_062', 'Bone_061'], ['Bone_005', 'Bone_004'], ['Bone_009', 'Bone_008']] } },
    /* 九尾狐:Meshy 四足骨架,但後腳被認成尾巴(spine_03~08),附的走路後腳不動 →
       不用它的動作,四隻腳由程式走;尾巴分五串(中間一串、左右各兩串),各自飄 */
    'ninetail-guardian': { h: 1.2, fx: 'foxfireGuardian', face: 0.45, quad: { swing: 22, bend: 32,
      legs: [['frontUprR', 'frontLwrR'], ['frontUprL', 'frontLwrL'], ['spine_08', 'spine_07'], ['spine_05', 'spine_04']],
      fan: [['spine_13', 'spine_12', 'spine_11', 'spine_10', 'spine_09'],
        ['spine_18', 'spine_17', 'spine_16', 'spine_15', 'spine_14'], ['spine_23', 'spine_22', 'spine_21', 'spine_20', 'spine_19'],
        ['spine_28', 'spine_27', 'spine_26', 'spine_25', 'spine_24'], ['spine_33', 'spine_32', 'spine_31', 'spine_30', 'spine_29']],
      head: 'head' } },
    /* 麒麟:Meshy 四足骨架(有名字),但給的檔案沒有走路動作,跟穿山甲一樣由程式轉骨頭。
       骨頭原名有點(frontUpr.R),three.js 載入時會把點拿掉 */
    'qilin-guardian': { h: 1.25, fx: 'fireGuardian', quad: { swing: 20, bend: 34,
      legs: [['frontUprR', 'frontLwrR'], ['frontUprL', 'frontLwrL'], ['rearUprR', 'rearLwrR'], ['rearUprL', 'rearLwrL']],
      tail: ['tail2'], head: 'head' } }
  },
  GLTF_SRC: 'vendor/three/GLTFLoader.js',

  /* 'assets/pets/bear-guardian.png' → 'bear-guardian'(沒有模型就 null) */
  modelKey(src) {
    const m = /([a-z0-9]+-(?:egg|baby|adult|guardian))\.[a-z]+(?:\?|$)/.exec(src || '');
    return m && this.MODELS[m[1]] ? m[1] : null;
  },

  loadJs(src) {
    this._js = this._js || {};
    if (this._js[src]) return this._js[src];
    return (this._js[src] = new Promise(res => {
      const s = document.createElement('script');
      const v = (document.querySelector('script[src*="feature-petroom.js"]') || {}).src || '';
      s.src = src + (v.indexOf('?') >= 0 ? v.slice(v.indexOf('?')) : '');
      s.onload = () => res(true);
      s.onerror = () => { delete this._js[src]; res(false); };
      document.head.appendChild(s);
    }));
  },

  setPetModel(key) {
    if (key === this._modelKey) return;
    this._modelKey = key;
    this.dropPetModel();
    if (!key) return;
    Promise.all([this.loadJs(this.GLTF_SRC), this.loadJs(ART_BASE + 'pets3d/' + key + '.js')])
      .then(([a, b]) => {
        if (this._modelKey !== key) return;
        const b64 = a && b && window.PET_MODEL_DATA && window.PET_MODEL_DATA[key];
        if (!b64 || !THREE.GLTFLoader) { this.petRevealSprite(); return; }
        const bin = atob(b64), buf = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
        new THREE.GLTFLoader().parse(buf.buffer, '', g => {
          if (this._modelKey !== key) return;
          this.usePetModel(g, this.MODELS[key]);
        }, err => {
          console.warn('守護獸模型載入失敗,改用 2D 圖', err);
          if (this._modelKey === key) this.petRevealSprite();
        });
      });
  },

  /* 模型載不到:把 2D 立牌拿出來(貼圖還在載的話,載好時自己會出現) */
  petRevealSprite() {
    this._modelWait = false;
    if (this.petModel) return;
    if (location.protocol === 'file:') {
      this.petDom = true;
      this.pet.visible = false;
      this.mountPetDom();
    } else if (this.pet.material.map) {
      this.pet.visible = true;
    }
  },

  usePetModel(g, spec) {
    const T = THREE, o = g.scene;
    const box = this.skinnedBox(o);
    const k = spec.h / Math.max(1e-4, box.max.y - box.min.y);
    o.scale.setScalar(k);
    o.position.y = -box.min.y * k;            // 腳底貼地
    if (spec.yaw) o.rotation.y = spec.yaw;    // 頭沒朝 +z 的模型先轉正
    o.traverse(m => {
      if (!m.isMesh) return;
      m.userData.petPart = true;
      m.castShadow = true;
      m.frustumCulled = false;          // 骨架動起來會超出原本的範圍,不要被裁掉
    });
    const root = new T.Group();
    root.add(o);
    root.name = 'petModel';
    this.scene.add(root);
    this.petModel = root;
    this.mixer = new T.AnimationMixer(o);
    this.petActs = {};
    g.animations.forEach(c => {
      if (spec.still) c.tracks = c.tracks.filter(t => !spec.still.test(t.name.split('.')[0]));
      if (spec.backwards) this.reverseClip(c);
      this.petActs[c.name] = this.mixer.clipAction(c);
    });
    this._petYaw = null;
    this._petSpec = spec;
    if (spec.swim) this.addSwim(o);
    if (spec.bird) this.setupBird(o, spec.bird);
    if (spec.quad) this.setupQuad(o, spec.quad);
    if (spec.dolphin) this.setupDolphin(o, spec.dolphin);
    if (spec.dragon) this.setupDragon(o, spec.dragon);
    /* 特效:胸口的光黏在胸口那根骨頭上,走路會跟著晃 */
    if (spec.fx && typeof PetFx !== 'undefined' && PetFx.PRESETS[spec.fx]) {
      let anchor = null;
      o.traverse(b => { if (!anchor && b.isBone && /^spine$/i.test(b.name)) anchor = b; });
      if (!anchor) o.traverse(b => { if (!anchor && b.isBone && /spine|chest/i.test(b.name)) anchor = b; });
      root.updateMatrixWorld(true);
      this.petFx = PetFx.build(PetFx.PRESETS[spec.fx], root, spec.h, anchor);
    }
    // 模型接手:2D 立牌與 <img> 備案都收起來
    this._modelWait = false;
    this.pet.visible = false;
    this.petDom = false;
    const img = this.el && this.el.querySelector('.room-pet-dom');
    if (img) img.remove();
  },

  /* 沒有骨架的魚:在頂點著色器裡讓身體左右擺,越靠近尾巴擺越大(一條往後傳的波)。
     頭在模型的 +z(Meshy 的正面),長度用模型自己的外框量 */
  addSwim(o) {
    const u = { uSwimT: { value: 0 }, uSwimAmp: { value: 0.06 } };
    o.traverse(m => {
      if (!m.isMesh) return;
      const g = m.geometry;
      g.computeBoundingBox();
      const head = g.boundingBox.max.z.toFixed(5);
      const len = Math.max(1e-4, g.boundingBox.max.z - g.boundingBox.min.z).toFixed(5);
      [].concat(m.material).forEach(mt => {
        mt.onBeforeCompile = sh => {
          sh.uniforms.uSwimT = u.uSwimT;
          sh.uniforms.uSwimAmp = u.uSwimAmp;
          sh.vertexShader = 'uniform float uSwimT;\nuniform float uSwimAmp;\n' +
            sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
              float swS = clamp((${head} - transformed.z) / ${len}, 0.0, 1.0);
              transformed.x += uSwimAmp * ${len} * (0.12 + swS * swS) * sin(uSwimT - swS * 4.5);`);
        };
        mt.customProgramCacheKey = () => 'swim' + head + len;
        mt.needsUpdate = true;
      });
    });
    this._swim = u;
    this._swimSpd = 4;
  },

  /* 鳥:Meshy 的通用骨架沒有附動作,翅膀和腳由程式轉骨頭。
     停在地上:翅膀收在身體兩側;移動:飛起來、身體前傾、拍翅膀、腳往後收;停下來:降落、收翅膀。
     點牠跳的時候翅膀張開拍兩下。
     轉法:delta 是「在模型座標裡」轉多少,換算成骨頭自己的座標(Ai × delta × A × 原本的轉向),
     A 是爸爸骨頭在靜止姿勢時的轉向 —— 爸爸轉了,孩子的 delta 會跟著爸爸一起轉 */
  /* 用名字找骨頭,記下靜止時的轉向,給 setBone 用 */
  boneCtl(o) {
    const T = THREE, B = {};
    o.traverse(b => { if (b.isBone) B[b.name] = b; });
    o.updateMatrixWorld(true);
    const inv = o.getWorldQuaternion(new T.Quaternion()).invert();
    return name => {
      const b = B[name];
      if (!b || !b.parent) return null;
      const A = inv.clone().multiply(b.parent.getWorldQuaternion(new T.Quaternion()));
      return { b, L: b.quaternion.clone(), A, Ai: A.clone().invert() };
    };
  },
  setBone(c, delta) { if (c) c.b.quaternion.copy(c.Ai).multiply(delta).multiply(c.A).multiply(c.L); },

  setupBird(o, cfg) {
    const T = THREE, ctl = this.boneCtl(o), D = Math.PI / 180;
    const inv = o.getWorldQuaternion(new T.Quaternion()).invert();
    const pos = c => c.b.getWorldPosition(new T.Vector3()).applyQuaternion(inv);
    const f = cfg.fold || [-0.05, -0.85, -1];
    const wings = (cfg.wings || []).map(p => {
      const [sh, fore] = p.map(ctl);
      if (!sh || !fore) return null;
      // 翅膀在靜止姿勢裡的方向(肩膀 → 前臂),sx:這隻翅膀在 +x 還是 -x 那邊
      const span = pos(fore).sub(pos(sh)).normalize(), sx = span.x < 0 ? -1 : 1;
      const out = span.clone().multiplyScalar(sx);
      // 收起來:翅膀轉到「往後、往下」貼著身體,羽毛朝下
      const tg = new T.Vector3(f[0] * sx, f[1], f[2]).normalize();
      const fold = new T.Quaternion().setFromAxisAngle(tg, (cfg.foldTwist || 0) * D * sx)
        .multiply(new T.Quaternion().setFromUnitVectors(span, tg));
      // 張開:繞著翅膀自己的長軸轉,讓翅面變水平、羽毛朝後(原本 T-pose 是翅面朝前)
      const twist = new T.Quaternion().setFromAxisAngle(out, (cfg.twist == null ? 85 : cfg.twist) * D);
      return { sh, fore, sx, fold, twist, twistI: twist.clone().invert() };
    }).filter(Boolean);
    this._bird = { wings, legs: (cfg.legs || []).map(p => p.map(ctl)), tail: (cfg.tail || []).map(ctl), hover: cfg.hover || 0, fly: 0, ph: 0, flyH: cfg.flyH || 0.55, legFly: cfg.legFly || [55, -45],
                   q: [new T.Quaternion(), new T.Quaternion(), new T.Quaternion()], e: new T.Euler(),
                   id: new T.Quaternion() };
  },

  /* 回傳 { y: 飛多高, pitch: 身體前傾多少 } */
  driveBird(sec, dt) {
    const k = this._bird, D = Math.PI / 180;
    const [qa, qb, qc] = k.q, e = k.e;
    const Q = (x, y, z, out) => out.setFromEuler(e.set(x * D, y * D, z * D, 'XYZ'));
    const set = (c, delta) => this.setBone(c, delta);
    const to = this._walking ? 1 : 0;
    k.fly += (to - k.fly) * Math.min(1, dt * (to ? 2.5 : 1.6));
    const fly = k.fly * k.fly * (3 - 2 * k.fly);
    const hop = this._hop ? Math.max(0, 1 - (sec * 1000 - this._hop) / 900) : 0;
    const open = k.hover ? 1 : Math.max(fly, Math.sin(hop * Math.PI));
    k.ph += dt * ((k.hover ? 3 : 5) + 7 * Math.max(fly, hop));
    const flap = 5 + 35 * Math.sin(k.ph), flap2 = 10 + 25 * Math.sin(k.ph - 0.7);
    k.wings.forEach(w => {
      // 肩膀:收好的姿勢 ↔(翅面放平 + 上下拍)
      Q(0, 0, w.sx * flap, qa).multiply(w.twist);
      set(w.sh, qb.copy(w.fold).slerp(qa, open));
      // 前臂:拍的時候翅尖慢半拍;要先把「放平」轉回去再拍,不然會變成前後掃
      Q(0, 0, w.sx * flap2 * 0.5, qa);
      qa.premultiply(w.twistI).multiply(w.twist);
      set(w.fore, qb.copy(k.id).slerp(qa, open));
    });
    // 飛的時候腳往後收
    k.legs.forEach(([thigh, shin]) => {
      set(thigh, Q(k.legFly[0] * fly, 0, 0, qc));
      set(shin, Q(k.legFly[1] * fly, 0, 0, qc));
    });
    k.tail.forEach((c, i) => set(c, Q((3 + 2 * fly) * Math.sin(sec * 1.8 - i * 0.7), (4 + 4 * fly) * Math.sin(sec * 1.3 - i * 0.6), 0, qc)));
    const air = k.hover ? k.hover + fly * 0.25 : fly * k.flyH;
    return { y: air + Math.max(fly, k.hover ? 0.7 : 0) * Math.sin(k.ph) * 0.04, pitch: fly * 0.3 };
  },

  /* 長身體的東方龍:胸口微微抬高、頭保持朝前;一條左右擺的波從胸口傳到尾巴尖。
     停下來尾巴慢慢盤到身邊(不然身體太長會伸到牆裡),移動時拉直。四隻腳輕輕划 */
  setupDragon(o, cfg) {
    const T = THREE, ctl = this.boneCtl(o), list = a => (a || []).map(ctl).filter(Boolean);
    this._dragon = { front: list(cfg.front), neck: list(cfg.neck), tail: list(cfg.tail),
                     legs: (cfg.legs || []).map(p => p.map(ctl)), curl: cfg.curl || 17, w: 0, ph: 0,
                     q: new T.Quaternion(), e: new T.Euler() };
  },
  driveDragon(sec, dt) {
    const k = this._dragon, D = Math.PI / 180;
    const Q = (x, y, z) => k.q.setFromEuler(k.e.set(x * D, y * D, z * D, 'XYZ'));
    const hop = this._hop ? Math.min(1, Math.max(0, (sec * 1000 - this._hop) / 900)) : 0;
    k.w += ((this._walking ? 1 : 0) - k.w) * Math.min(1, dt * 2.2);
    const w = k.w * k.w * (3 - 2 * k.w);
    k.ph += dt * (1.6 + 3.4 * w);
    const lift = 7 + 5 * Math.sin(hop * Math.PI);
    let yaw = 0;
    k.front.forEach((c, i) => {
      const a = (2 + 2 * w) * Math.sin(k.ph + i * 0.5);
      yaw += a;
      this.setBone(c, Q(-lift, a, 0));
    });
    // 脖子把身體的抬高和擺動轉回來,頭才會一直看前面
    const n = k.neck.length || 1;
    k.neck.forEach(c => this.setBone(c, Q((lift * k.front.length + Math.sin(sec * 1.2) * 3) / n, (-yaw + Math.sin(sec * 0.7) * 6) / n, 0)));
    k.tail.forEach((c, i) => {
      const far = i / (k.tail.length || 1);
      this.setBone(c, Q((1 + far * 2) * Math.sin(k.ph * 0.8 - i * 0.5),
        k.curl * (0.35 + far) * (1 - w) + (2 + (4 + 7 * far) * w) * Math.sin(k.ph - 0.5 - i * 0.55), 0));
    });
    k.legs.forEach(([up, lo], i) => {
      const s = Math.sin(k.ph + (i === 0 || i === 3 ? 0 : Math.PI));
      this.setBone(up, Q((5 + 9 * w) * s + 14 * w, 0, 0));
      this.setBone(lo, Q((4 + 6 * w) * s, 0, 0));
    });
    return { y: 0.04 * w * Math.sin(k.ph * 0.8), pitch: -0.35 * Math.sin(hop * 2 * Math.PI) };
  },

  /* 四腳動物(自己綁的骨架,沒有動作檔):對角的兩隻腳一起往前(右前+左後、左前+右後),
     往前擺的那一半抬腳彎膝蓋;尾巴和頭跟著輕輕晃。legs 順序:右前、左前、右後、左後 */
  setupQuad(o, cfg) {
    const T = THREE, ctl = this.boneCtl(o);
    const inv = o.getWorldQuaternion(new T.Quaternion()).invert();
    const side = n => { const c = ctl(n); return c && c.b.getWorldPosition(new T.Vector3()).applyQuaternion(inv).x < 0 ? -1 : 1; };
    this._quad = { legs: (cfg.legs || []).map(p => p.map(ctl)), tail: (cfg.tail || []).map(ctl),
                   fan: (cfg.fan || []).map(p => p.map(ctl)),
                   head: cfg.head ? ctl(cfg.head) : null, w: 0, ph: 0,
                   swing: cfg.swing || 26, bend: cfg.bend || 35, fly: cfg.fly || 0, wph: 0,
                   wings: (cfg.wings || []).map(p => ({ c: p.map(ctl), sx: side(p[1]) })),
                   q: new T.Quaternion(), e: new T.Euler() };
  },
  driveQuad(sec, dt) {
    const k = this._quad, D = Math.PI / 180;
    const Q = (x, y, z) => k.q.setFromEuler(k.e.set(x * D, y * D, z * D, 'XYZ'));
    k.w += ((this._walking ? 1 : 0) - k.w) * Math.min(1, dt * 6);
    k.ph += dt * 9 * k.w;
    k.legs.forEach(([up, lo], i) => {
      const ph = k.ph + (i === 0 || i === 3 ? 0 : Math.PI);
      this.setBone(up, Q(Math.sin(ph) * k.swing * k.w, 0, 0));
      this.setBone(lo, Q(Math.max(0, -Math.cos(ph)) * k.bend * k.w, 0, 0));
    });
    k.tail.forEach((c, i) => this.setBone(c, Q(0, (Math.sin(sec * 2.2 - i * 0.8) * 8 + Math.sin(k.ph - i) * 10 * k.w) * (i + 1), 0)));
    // 很多條尾巴(九尾狐):每一串慢半拍,從尾巴根往尾巴尖傳一條波;左右的往外開合,不會撞在一起
    k.fan.forEach((c, n) => {
      const sx = n === 0 ? 0 : n % 2 ? 1 : -1, amp = 1 + 0.5 * k.w;
      c.forEach((b, i) => {
        const wave = Math.sin(sec * 1.7 + k.ph * 0.25 - i * 0.7 - n * 0.9);
        this.setBone(b, Q(wave * 2.5 * amp, (sx ? sx * wave * 2.5 : wave * 4.5) * amp, 0));
      });
    });
    this.setBone(k.head, Q(Math.sin(k.ph * 2) * 3 * k.w + Math.sin(sec * 1.3) * 2, Math.sin(sec * 0.7) * 6, 0));
    /* 翅膀:停著慢慢小幅搧,移動或點牠跳的時候大力拍,翅尖慢半拍 */
    if (k.wings.length) {
      const hop = this._hop ? Math.max(0, 1 - (sec * 1000 - this._hop) / 900) : 0, go = Math.max(k.w, hop);
      k.wph += dt * (2 + 8 * go);
      k.wings.forEach(({ c, sx }) => c.forEach((b, i) =>
        this.setBone(b, Q(0, 0, sx * Math.sin(k.wph - i * 0.7) * (i ? 3 + 9 * go : 4 + 18 * go)))));
    }
    return { y: k.w * (Math.abs(Math.sin(k.ph)) * 0.015 + k.fly * (1 + 0.12 * Math.sin(k.wph))) };
  },

  /* 海豚:一條從背傳到尾巴的上下波浪,越靠近尾巴擺越大,尾鰭再慢半拍;胸鰭輕輕划,游快時往後收。
     身體跟尾巴反方向微微點頭。點牠:抬頭躍起、低頭入水 */
  setupDolphin(o, cfg) {
    const T = THREE, ctl = this.boneCtl(o);
    const inv = o.getWorldQuaternion(new T.Quaternion()).invert();
    const side = list => (list || []).map(p => p.map(ctl)).filter(p => p[0]).map(c => ({
      c, sx: c[0].b.getWorldPosition(new T.Vector3()).applyQuaternion(inv).x < 0 ? -1 : 1 }));
    this._dolphin = { spine: (cfg.spine || []).map(ctl), fins: side(cfg.fins), flukes: side(cfg.flukes),
                      w: 0, ph: 0, q: new T.Quaternion(), e: new T.Euler() };
  },
  driveDolphin(sec, dt) {
    const k = this._dolphin, D = Math.PI / 180;
    const Q = (x, y, z) => k.q.setFromEuler(k.e.set(x * D, y * D, z * D, 'XYZ'));
    const hop = this._hop ? Math.min(1, Math.max(0, (sec * 1000 - this._hop) / 900)) : 0;
    const leap = Math.sin(hop * Math.PI);
    k.w += ((this._walking ? 1 : 0) - k.w) * Math.min(1, dt * 4);
    const go = Math.max(k.w, leap);
    k.ph += dt * (2.2 + 6 * go);
    const amp = 0.4 + 0.6 * go;
    k.spine.forEach((c, i) => this.setBone(c, Q((2 + i * 1.6) * amp * Math.sin(k.ph - i * 0.45), 0, 0)));
    k.flukes.forEach(({ c, sx }) => c.forEach((b, i) =>
      this.setBone(b, Q(0, 0, sx * 7 * amp * Math.sin(k.ph - 3 - i * 0.6)))));
    k.fins.forEach(({ c, sx }) => c.forEach((b, i) =>
      this.setBone(b, Q(0, sx * 10 * go * (i ? 0.4 : 1), sx * (i ? 5 : 9) * Math.sin(k.ph * 0.5 - i * 0.6)))));
    return { y: 0.03 * k.w * Math.sin(k.ph + 1), pitch: 0.05 * amp * Math.sin(k.ph) - 0.5 * Math.sin(hop * 2 * Math.PI) };
  },

  /* 綁了骨架的模型,Box3.setFromObject 量到的是「還沒套骨架」的大小 ——
     Meshy 有的骨架單位是公分、外面再縮 0.01,那樣量會差一百倍。
     改成把每個頂點真的套上骨架之後再量。 */
  /* 把動作倒過來:每一軌的關鍵影格時間反過來、值也反過來 */
  reverseClip(c) {
    c.tracks.forEach(t => {
      const n = t.times.length, sz = t.getValueSize();
      const times = new Float32Array(n), vals = new t.values.constructor(t.values.length);
      for (let i = 0; i < n; i++) {
        times[i] = c.duration - t.times[n - 1 - i];
        vals.set(t.values.subarray((n - 1 - i) * sz, (n - i) * sz), i * sz);
      }
      t.times = times;
      t.values = vals;
    });
  },

  skinnedBox(o) {
    const T = THREE, box = new T.Box3(), v = new T.Vector3();
    o.updateMatrixWorld(true);
    o.traverse(m => {
      if (!m.isMesh) return;
      const pos = m.geometry.attributes.position, local = new T.Box3();
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i);
        if (m.isSkinnedMesh) m.boneTransform(i, v);
        local.expandByPoint(v);
        box.expandByPoint(v.applyMatrix4(m.matrixWorld));
      }
      /* 點擊判斷(raycast)先看 geometry 的外框球 —— 那顆也是沒套骨架的大小,
         差一百倍的話永遠點不到。換成套骨架後的,再放大一點留給走路擺動 */
      if (m.isSkinnedMesh && !local.isEmpty()) {
        m.geometry.boundingBox = local.clone();
        m.geometry.boundingSphere = local.getBoundingSphere(new T.Sphere());
        m.geometry.boundingSphere.radius *= 1.3;
      }
    });
    if (box.isEmpty()) box.setFromObject(o);
    return box;
  },

  dropPetModel() {
    if (this.petFx) { this.petFx.dispose(); this.petFx = null; }
    if (!this.petModel) return;
    this.scene.remove(this.petModel);
    if (this.mixer) this.mixer.stopAllAction();
    this.petModel.traverse(m => {
      if (!m.isMesh) return;
      m.geometry.dispose();
      [].concat(m.material).forEach(mt => {
        ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap'].forEach(t => { if (mt[t]) mt[t].dispose(); });
        mt.dispose();
      });
    });
    this.petModel = null;
    this._swim = null;
    this._bird = null;
    this._quad = null;
    this._dolphin = null;
    this._dragon = null;
    this._petSpec = null;
    this.mixer = null;
    this.petActs = {};
    // 下一個模型還在載的話不要把上一階的 2D 圖拿出來(會閃一下舊樣子)
    if (this.pet && this.pet.material.map && !this._modelWait) this.pet.visible = true;
  },

  /* 每一幀:位置、面向、走路動作 */
  drawPetModel(sec, lift, p) {
    const m = this.petModel;
    const dt = this._modelT ? Math.min(0.1, sec - this._modelT) : 0;
    this._modelT = sec;
    const spec = this._petSpec || {};
    /* 魚浮在半空,慢慢上下飄 */
    const bird = this._bird ? this.driveBird(sec, dt) : null;
    const quad = this._quad ? this.driveQuad(sec, dt) : null;
    const dol = this._dolphin ? this.driveDolphin(sec, dt) : this._dragon ? this.driveDragon(sec, dt) : null;
    m.position.set(p.x, lift + (spec.float ? spec.float + Math.sin(sec * 1.6) * 0.04 : 0) + (bird ? bird.y : 0) + (quad ? quad.y : 0) + (dol ? dol.y : 0), -p.y);
    m.rotation.order = 'YXZ';                 // 先前傾(x)再轉向(y)
    m.rotation.x = bird ? bird.pitch : dol ? dol.pitch : 0;
    /* 面向:走路時看前進方向,停下來轉向學生 */
    let want;
    const last = this._modelLast;
    if (this._walking && last && Math.hypot(p.x - last.x, p.y - last.y) > 1e-4) {
      want = Math.atan2(p.x - last.x, -(p.y - last.y));
    } else {
      want = Math.atan2(this.view.x - p.x, -(this.view.y - p.y)) + (spec.face || 0);
    }
    this._modelLast = { x: p.x, y: p.y };
    if (this._petYaw === null) this._petYaw = want;
    let d = want - this._petYaw;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    this._petYaw += d * Math.min(1, dt * 8);
    m.rotation.y = this._petYaw;
    /* 走路就播 walk;停下來淡出回到站姿,加一點呼吸 */
    const walk = this.petActs.walk;
    if (walk) {
      if (!walk.isRunning()) { walk.play(); walk.setEffectiveWeight(0); }
      const w = walk.getEffectiveWeight();
      const to = this._walking ? 1 : 0;
      walk.setEffectiveWeight(w + (to - w) * Math.min(1, dt * 8));
      walk.timeScale = 1.3;
    }
    /* 魚:游的時候尾巴擺得快又大,停下來慢慢擺 */
    if (this._swim) {
      const to = this._walking ? 9 : 3.5;
      this._swimSpd += (to - this._swimSpd) * Math.min(1, dt * 3);
      this._swim.uSwimT.value += dt * this._swimSpd;
      this._swim.uSwimAmp.value = 0.04 + this._swimSpd * 0.006;
    }
    const breathe = 1 + Math.sin(sec * 1.85) * 0.012;
    m.scale.set(1, breathe, 1);
    if (this.mixer) this.mixer.update(dt);
    /* 特效:點牠跳的那一下整套亮起來 */
    if (this.petFx) {
      const hop = this._hop ? Math.max(0, 1 - (sec * 1000 - this._hop) / 900) : 0;
      this.petFx.tick(sec, 1 + hop * 1.2, this.lowQuality);
    }
  },

  mountPetDom() {
    if (!this.petDom || !this.el) return;
    const had = this.el.querySelector('.room-pet-dom');
    if (had) { if (had.getAttribute('src') !== this._petSrc) had.src = this._petSrc; return; }
    const img = document.createElement('img');
    img.className = 'room-pet-dom';
    img.alt = (this._pet && this._pet.name) || '';
    img.draggable = false;
    img.src = this._petSrc;
    this.el.appendChild(img);
  },

  /* <img> 那一條路:腳底與頭頂各投影一次,得到位置和高度 */
  placePetDom(lift) {
    const img = this.el && this.el.querySelector('.room-pet-dom');
    if (!img) return;
    const T = THREE, p = this.petSpot;
    const feet = new T.Vector3(p.x, lift, -p.y).project(this.camera);
    const head = new T.Vector3(p.x, lift + this.PET_H, -p.y).project(this.camera);
    if (feet.z > 1 || head.z > 1) { img.style.display = 'none'; return; }
    const w = this.el.clientWidth, h = this.el.clientHeight;
    const fy = (1 - feet.y) / 2 * h, hy = (1 - head.y) / 2 * h;
    img.style.display = '';
    img.style.left = ((feet.x + 1) / 2 * w) + 'px';
    img.style.top = fy + 'px';
    img.style.height = Math.max(1, fy - hy) + 'px';
  },

  /* ---------- 家具 ----------
     每一件都蓋在原點,面向 +y(後牆);擺的時候搬過去、轉 r 度。 */
  buildItem(id) {
    const T = THREE, m = this.mats;
    const g = new T.Group();
    const b = (...a) => this.box(g, ...a);
    const c = (...a) => this.cyl(g, ...a);
    const s = (...a) => this.ball(g, ...a);
    /* 森林、和室、海底、星空:每一件都有那個風格自己的樣子
       (js/feature-petroom-themes.js 的 item())。原木用下面這一套 */
    const themed = id !== 'rug' && RoomThemes.item(this, this.style, id, g);
    if (!themed) switch (id) {
      case 'bed': b(1.5, 1.0, 0.22, 0, 0, 0.11, m.cush); b(1.3, 0.8, 0.14, 0, 0, 0.26, m.cush2); break;
      case 'bowl': c(0.34, 0.30, 0.16, 0, 0, 0.08, m.bowl); c(0.27, 0.27, 0.02, 0, 0, 0.16, m.bowlin); break;
      case 'water': c(0.30, 0.26, 0.18, 0, 0, 0.09, m.bowl); c(0.24, 0.24, 0.02, 0, 0, 0.175, m.water); break;
      case 'plant':
        c(0.26, 0.33, 0.44, 0, 0, 0.22, m.pot);
        s(0.36, 0, 0, 0.72, m.leaf); s(0.26, 0.22, 0.1, 0.52, m.leaf); s(0.24, -0.2, -0.12, 0.58, m.leaf);
        break;
      case 'toybox': b(1.1, 0.8, 0.62, 0, 0, 0.31, m.trim); b(1.16, 0.86, 0.08, 0, 0, 0.66, m.woodD); break;
      case 'rug': RoomThemes.rug(this, this.style, g); break;   // 外型跟著房間風格
      case 'ball': {
        s(0.28, 0, 0, 0.28, m.ballA);
        for (let i = 0; i < 3; i++) {
          const t = new T.Mesh(new T.TorusGeometry(0.281, 0.03, 8, 40), m.ballB);
          t.position.y = 0.28;
          t.rotation.y = i * Math.PI / 3;
          g.add(t);
        }
        break;
      }
      case 'lamp': {
        c(0.26, 0.26, 0.05, 0, 0, 0.025, m.metal);
        c(0.035, 0.035, 1.3, 0, 0, 0.65, m.metal, 12);
        const sh = c(0.18, 0.30, 0.40, 0, 0, 1.45, m.lampsh);
        sh.castShadow = false;
        break;
      }
      case 'shelf': {
        [0.03, 0.52, 1.01].forEach(z => b(1.0, 0.32, 0.06, 0, 0, z, m.trim));
        b(0.06, 0.32, 1.04, -0.47, 0, 0.52, m.trim);
        b(0.06, 0.32, 1.04, 0.47, 0, 0.52, m.trim);
        const books = [m.bookA, m.bookB, m.bookC];
        [[0, 0.26], [1, 0.75]].forEach(([row, z]) => {
          for (let i = 0; i < 5; i++) {
            const h = 0.36 + 0.04 * ((i + row) % 3);
            b(0.11, 0.24, h, -0.34 + i * 0.17, 0, z + 0.02 + (h - 0.36) / 2 - 0.02,
              books[(i + row) % 3]);
          }
        });
        break;
      }
      default: b(0.5, 0.5, 0.5, 0, 0, 0.25, m.trim);
    }
    g.userData.id = id;
    g.traverse(o => { o.userData.item = id; });
    return g;
  },

  /* 場景裡的家具跟著 placed 走:多的建、少的拿掉、全部擺到位置上 */
  syncItems() {
    if (!this.scene) return;
    const want = new Set(this.placed.map(p => p.id));
    Object.keys(this.itemMeshes).forEach(id => {
      if (!want.has(id)) {
        this.scene.remove(this.itemMeshes[id]);
        this.dispose(this.itemMeshes[id]);
        delete this.itemMeshes[id];
      }
    });
    this.placed.forEach(p => {
      let g = this.itemMeshes[p.id];
      if (!g) { g = this.itemMeshes[p.id] = this.buildItem(p.id); this.scene.add(g); }
      g.position.set(p.x, 0, -p.y);
      g.rotation.y = (p.r || 0) * Math.PI / 180;
    });
  },

  /* ---------- 每一幀 ---------- */
  start() {
    if (this._raf) return;
    let last = 0;
    const tick = t => {
      if (!this.el || !this.el.isConnected) { this._raf = 0; this.keys = {}; return; }
      /* 上限放寬到 0.12 秒:舊筆電一秒可能只畫十幾幀,上限太緊的話
         走路會變成慢動作。再大就會一步跨進牆裡,所以分兩半走。 */
      const dt = last ? Math.min(0.12, (t - last) / 1000) : 1 / 60;
      last = t;
      this.step(dt / 2);
      this.step(dt / 2);
      this.draw(t / 1000);
      this.watchSpeed(t);
      this._raf = requestAnimationFrame(tick);
    };
    this._raf = requestAnimationFrame(tick);
  },

  /* ---------- 省電畫質 ----------
     舊筆電跑不動時:關掉影子、像素比降到 1。進房間後量前幾秒的速度,
     平均一幀超過 45 毫秒(不到 22 fps)就自動切過去,並記在這台電腦上,
     下次一進來就是省電畫質。 */
  lowQuality: false,
  savedLow() {
    try { return localStorage.getItem('petroom-low') === '1'; } catch (e) { return false; }
  },
  setLowQuality(on) {
    this.lowQuality = !!on;
    const r = this.renderer;
    if (!r) return;
    r.shadowMap.enabled = !on;
    r.setPixelRatio(on ? 1 : Math.min(1.5, window.devicePixelRatio || 1));
    /* 影子開關要讓材質重新編譯才會生效 */
    if (this.scene) this.scene.traverse(o => {
      const ms = o.material ? [].concat(o.material) : [];
      ms.forEach(m => { m.needsUpdate = true; });
    });
    try { localStorage.setItem('petroom-low', on ? '1' : '0'); } catch (e) { /* 無痕模式 */ }
  },
  watchSpeed(t) {
    if (this.lowQuality) return;
    const w = this._speed || (this._speed = { n: 0, start: 0 });
    w.n++;
    if (w.n === 30) w.start = t;          // 前 30 幀在載貼圖,不算
    if (w.n === 120) {
      const avg = (t - w.start) / 90;
      if (avg > 45 && document.visibilityState === 'visible') this.setLowQuality(true);
    }
  },

  resize() {
    if (!this.el || !this.renderer) return;
    const w = this.el.clientWidth || 1, h = this.el.clientHeight || 1;
    if (w === this._w && h === this._h) return;
    this._w = w; this._h = h;
    this.renderer.setSize(w, h, false);
    const cam = this.camera;
    cam.aspect = w / h;
    /* 寬螢幕維持水平約 75 度;直的手機螢幕改用垂直視野,不然左右只剩一條縫 */
    const hfov = 75 * Math.PI / 180;
    const vfov = 2 * Math.atan(Math.tan(hfov / 2) / cam.aspect) * 180 / Math.PI;
    cam.fov = Math.max(48, Math.min(78, vfov));
    cam.updateProjectionMatrix();
  },

  draw(sec) {
    this.resize();
    const v = this.view, cam = this.camera;
    cam.position.set(v.x, this.EYE, -v.y);
    cam.rotation.order = 'YXZ';
    cam.rotation.set(v.pitch, v.yaw, 0);

    // 守護獸:呼吸、走路時顛一下、被點時跳起來
    const p = this.petSpot;
    let lift = 0, sy = 1 + Math.sin(sec * 1.85) * 0.009;
    if (this._walking) lift = Math.abs(Math.sin(sec * 10)) * 0.05;
    if (this._hop) {
      const k = (sec * 1000 - this._hop) / 900;
      if (k >= 1) this._hop = 0;
      else lift = Math.sin(k * Math.PI) * 0.28;
    }
    const a = this._petAspect || 1;
    this.pet.scale.set(this.PET_H * a, this.PET_H * sy, 1);
    this.pet.position.set(p.x, lift, -p.y);
    this.petShadow.position.set(p.x, 0.012, -p.y);
    const ss = 0.75 - lift * 0.8;
    this.petShadow.scale.set(ss, ss * 0.8, 1);
    if (this.petDom) this.placePetDom(lift);
    if (this.petModel) this.drawPetModel(sec, lift, p);

    // 風格裡會動的東西:水波、星星、水母、窗外的雲與花瓣
    (this.anim || []).forEach(f => f(sec));
    Object.values(this.itemMeshes).forEach(g => { if (g.userData.tick) g.userData.tick(sec); });

    this.renderer.render(this.scene, cam);
    if (this.onFrame) this.onFrame();
  },

  /* 電腦螢幕在容器裡的位置(像素)。轉到看不到的時候是 null ——
     學生端用它擺「點擊查看個人資料」那一塊熱區。 */
  /* 意見回饋信箱在畫面上的位置,用法同 deskRect */
  mailRect() {
    if (!this.mailbox || !this.camera || !this.el) return null;
    const T = THREE, bb = new T.Box3().setFromObject(this.mailbox);
    const w = this.el.clientWidth, h = this.el.clientHeight;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const cx of [bb.min.x, bb.max.x]) for (const cy of [bb.min.y, bb.max.y]) for (const cz of [bb.min.z, bb.max.z]) {
      const v = new T.Vector3(cx, cy, cz).project(this.camera);
      if (v.z > 1 || v.z < -1) return null;
      const sx = (v.x + 1) / 2 * w, sy = (1 - v.y) / 2 * h;
      x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy);
    }
    if (x1 < 0 || x0 > w || y1 < 0 || y0 > h) return null;
    return { left: x0, top: y0, width: x1 - x0, height: y1 - y0 };
  },

  /* 門在畫面上的範圍(我的島的熱區用;js/student/09-room-hud.js) */
  doorRect() {
    if (!this.door || !this.camera || !this.el) return null;
    const T = THREE, bb = new T.Box3().setFromObject(this.door);
    const w = this.el.clientWidth, h = this.el.clientHeight;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const cx of [bb.min.x, bb.max.x]) for (const cy of [bb.min.y, bb.max.y]) for (const cz of [bb.min.z, bb.max.z]) {
      const v = new T.Vector3(cx, cy, cz).project(this.camera);
      if (v.z > 1 || v.z < -1) return null;
      const sx = (v.x + 1) / 2 * w, sy = (1 - v.y) / 2 * h;
      x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy);
    }
    if (x1 < 0 || x0 > w || y1 < 0 || y0 > h) return null;
    return { left: x0, top: y0, width: x1 - x0, height: y1 - y0 };
  },

  deskRect() {
    if (!this.screen || !this.camera || !this.el) return null;
    const T = THREE;
    const g = this.screen.geometry;
    if (!g.boundingBox) g.computeBoundingBox();
    const bb = g.boundingBox;
    const w = this.el.clientWidth, h = this.el.clientHeight;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const cx of [bb.min.x, bb.max.x]) for (const cy of [bb.min.y, bb.max.y]) {
      const v = new T.Vector3(cx, cy, bb.max.z).applyMatrix4(this.screen.matrixWorld);
      v.project(this.camera);
      if (v.z > 1 || v.z < -1) return null;     // 在鏡頭後面
      const sx = (v.x + 1) / 2 * w, sy = (1 - v.y) / 2 * h;
      x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy);
    }
    if (x1 < 0 || x0 > w || y1 < 0 || y0 > h) return null;
    // 從螢幕到鏡頭之間被家具或守護獸擋住了也不算 —— 點下去會是點到那一件
    return { left: x0, top: y0, width: x1 - x0, height: y1 - y0 };
  },

  /* ---------- 走路 ---------- */
  SPEED: 2.2,           // 學生走路(公尺/秒)
  TURN: 1.8,            // 方向鍵轉頭(弧度/秒)
  PET_SPEED: 1.6,
  keys: {},
  petTo: null,
  walkTo: null,

  /* 前進一小步。拆出來是為了測試可以不靠時間直接推。回傳有沒有動 */
  step(dt) {
    const k = this.keys, v = this.view;
    let moved = false;
    if (k.tl) { v.yaw += this.TURN * dt; moved = true; }
    if (k.tr) { v.yaw -= this.TURN * dt; moved = true; }
    const fb = (k.f ? 1 : 0) - (k.b ? 1 : 0);
    const lr = (k.r ? 1 : 0) - (k.l ? 1 : 0);
    let vx = 0, vy = 0;
    if (fb || lr) {
      this.walkTo = null;
      // 前 = 鏡頭看出去的方向(只看水平),右 = 畫面的右邊
      const a = v.yaw;
      vx = -Math.sin(a) * fb + Math.cos(a) * lr;
      vy = Math.cos(a) * fb + Math.sin(a) * lr;
    } else if (this.walkTo) {
      vx = this.walkTo.x - v.x;
      vy = this.walkTo.y - v.y;
      if (Math.hypot(vx, vy) < 0.03) { this.walkTo = null; vx = vy = 0; }
    }
    const len = Math.hypot(vx, vy);
    if (len > 0) {
      const go = Math.min(len, this.SPEED * dt);
      const n = this.clampView({ x: v.x + vx / len * go, y: v.y + vy / len * go });
      if (Math.hypot(n.x - v.x, n.y - v.y) < 1e-4) this.walkTo = null;   // 撞到東西就停
      else { v.x = n.x; v.y = n.y; moved = true; }
    }

    /* 守護獸 */
    const p = this.petSpot;
    /* 學生走遠了,牠就跟上來(走到學生前面一點)。
       不跟的話走到房間另一頭,回頭找不到牠。 */
    if (!this.petTo && !this.editing && Math.hypot(p.x - v.x, p.y - v.y) > 5.5) {
      const a = v.yaw + 0.5;
      this.petTo = this.clampPet({ x: v.x - Math.sin(a) * 2.4, y: v.y + Math.cos(a) * 2.4 });
    }
    let petMoved = false;
    if (this.petTo) {
      const dx = this.petTo.x - p.x, dy = this.petTo.y - p.y;
      const d = Math.hypot(dx, dy);
      if (d < 0.03) this.petTo = null;
      else {
        const go = Math.min(d, this.PET_SPEED * dt);
        const n = this.clampPet({ x: p.x + dx / d * go, y: p.y + dy / d * go });
        if (Math.hypot(n.x - p.x, n.y - p.y) < 1e-4) this.petTo = null;
        else { this.petSpot = n; petMoved = true; }
      }
    }
    // 學生走過來太近:牠讓一讓
    if (moved && Math.hypot(p.x - v.x, p.y - v.y) < this.PET_R) {
      this.petSpot = this.clampPet(this.petSpot);
    }
    this._walking = petMoved;
    return moved || petMoved;
  },

  petGo(x, y) {
    this.petTo = this.clampPet({ x, y });
    return this.petTo;
  },

  goTo(x, y) {
    this.walkTo = this.clampView({ x, y });
    return this.walkTo;
  },

  poke() {
    this._hop = performance.now();
    if (this.onPoke) this.onPoke();
  },

  /* ---------- 操作 ---------- */

  /* 螢幕上的一點打到什麼:守護獸、電腦、家具、或地板上的哪裡 */
  pick(clientX, clientY) {
    const T = THREE;
    const r = this.el.getBoundingClientRect();
    const ndc = new T.Vector2(((clientX - r.left) / r.width) * 2 - 1,
                              -((clientY - r.top) / r.height) * 2 + 1);
    this.ray.setFromCamera(ndc, this.camera);
    const objs = [this.pet, this.screen, this.floor].concat(this.petModel ? [this.petModel] : [],
      this.mailbox ? [this.mailbox] : [], this.badgeWall ? [this.badgeWall] : [],
      Object.values(this.itemMeshes));
    const hits = this.ray.intersectObjects(objs, true);
    for (const h of hits) {
      const o = h.object;
      if (o === this.pet) {
        if (!this.pet.visible || !this.pet.material.map) continue;
        return { kind: 'pet' };
      }
      if (o.userData.petPart) return { kind: 'pet' };
      if (o === this.screen) return { kind: 'pc' };
      if (o.userData.mail) return { kind: 'mail' };
      if (o.userData.badgeWall) return { kind: 'badges' };
      if (o.userData.item) return { kind: 'item', id: o.userData.item, x: h.point.x, y: -h.point.z };
      if (o === this.floor) return { kind: 'floor', x: h.point.x, y: -h.point.z };
    }
    return null;
  },

  /* 只打地板(拖家具的時候用 —— 不能被家具自己擋住) */
  floorAt(clientX, clientY) {
    const T = THREE;
    const r = this.el.getBoundingClientRect();
    const ndc = new T.Vector2(((clientX - r.left) / r.width) * 2 - 1,
                              -((clientY - r.top) / r.height) * 2 + 1);
    this.ray.setFromCamera(ndc, this.camera);
    const h = this.ray.intersectObject(this.floor, false)[0];
    return h ? { x: h.point.x, y: -h.point.z } : null;
  },

  onPc: null,         // 點到電腦螢幕(學生端接上去開視窗)
  onMail: null,       // 點到意見回饋信箱
  onBadgeWall: null,  // 點到徽章牆
  onPoke: null,       // 點了守護獸一下(學生端拿來算「摸摸頭」)
  badgeItems: [],     // 徽章牆上掛的:[{ icon, name, tier }]

  /* 換徽章:只重畫那一張畫布 */
  setBadgeWall(items) {
    this.badgeItems = items || [];
    if (!this.badgeCanvas || typeof RoomThemes === 'undefined') return;
    RoomThemes.drawBadges(this.badgeCanvas, this.badgeItems, this.style);
    if (this.badgeTex) this.badgeTex.needsUpdate = true;
  },
  _lastTap: -1e9,     // 上一次點地板的時間(判斷是不是點兩下)

  wire() {
    const el = this.el;
    if (el._wired) return;
    el._wired = true;
    let drag = null;

    el.addEventListener('pointerdown', e => {
      el.focus({ preventScroll: true });
      const hit = this.editing ? this.pick(e.clientX, e.clientY) : null;
      if (hit && hit.kind === 'item') {
        const p = this.placed.find(q => q.id === hit.id);
        drag = { kind: 'item', p, x: e.clientX, y: e.clientY, moved: false };
      } else {
        drag = { kind: 'look', x: e.clientX, y: e.clientY, yaw: this.view.yaw,
                 pitch: this.view.pitch, moved: false };
      }
      el.setPointerCapture(e.pointerId);
      el.classList.add('is-drag');
    });

    el.addEventListener('pointermove', e => {
      if (!drag) return;
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 6) drag.moved = true;
      if (!drag.moved) return;
      if (drag.kind === 'look') {
        /* 拖過整個寬度 = 轉半圈。畫面跟著手指走,和看地圖一樣 */
        const w = el.clientWidth || 1, h = el.clientHeight || 1;
        this.view.yaw = drag.yaw + (e.clientX - drag.x) / w * Math.PI;
        this.view.pitch = Math.max(-1.0, Math.min(0.6,
          drag.pitch + (e.clientY - drag.y) / h * 1.4));
        return;
      }
      const f = this.floorAt(e.clientX, e.clientY);
      if (f && drag.p) {
        const q = this.clampFloor(f);
        drag.p.x = q.x; drag.p.y = q.y;
        this.syncItems();
      }
    });

    const up = e => {
      if (!drag) return;
      const d = drag;
      drag = null;
      el.classList.remove('is-drag');
      try { el.releasePointerCapture(e.pointerId); } catch (err) { /* 已經放開了 */ }
      if (d.kind === 'item') {
        if (!d.moved && d.p) d.p.r = ((d.p.r || 0) + 45) % 360;   // 點一下 = 轉方向
        this.syncItems();
        if (this.onChange) this.onChange(this.placed);
        return;
      }
      if (d.moved || e.type === 'pointercancel') return;
      /* 原地點一下(沒有拖):看點到什麼 */
      if (e.target.closest && e.target.closest('.room-pet-dom')) { this.poke(); return; }
      const hit = this.pick(e.clientX, e.clientY);
      if (!hit || this.editing) return;
      if (hit.kind === 'pet') { this.poke(); return; }
      if (hit.kind === 'pc') { if (this.onPc) this.onPc(); return; }
      if (hit.kind === 'mail') { if (this.onMail) this.onMail(); return; }
      if (hit.kind === 'badges') { if (this.onBadgeWall) this.onBadgeWall(); return; }
      if (hit.kind === 'floor' || hit.kind === 'item') {
        /* 用事件自己的時間(手指按下去的那一刻),不是處理到這裡的時間 ——
           舊筆電畫一幀要好幾百毫秒,兩下之間會被拖長,永遠點不成兩下 */
        const now = e.timeStamp;
        if (now - this._lastTap < 350) {
          /* 點兩下 = 自己走過去。第一下已經叫守護獸往那裡走了,收回來 */
          this.petTo = this._petBefore || null;
          this.goTo(hit.x, hit.y);
          this._lastTap = -1e9;
        } else {
          this._petBefore = this.petTo;
          this.petGo(hit.x, hit.y);
          this._lastTap = now;
        }
      }
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);

    /* 鍵盤:WASD 與方向鍵。掛在 window 上(只掛一次),孩子不必先點房間。
       打字的地方、電腦視窗開著的時候不攔。 */
    if (!this._onKey) {
      const map = { w: 'f', s: 'b', a: 'l', d: 'r', arrowup: 'f', arrowdown: 'b',
                    arrowleft: 'tl', arrowright: 'tr' };
      const typing = t => t && t.closest
        && t.closest('input, textarea, select, [contenteditable="true"], .pc-back');
      this._onKey = e => {
        const k = map[(e.key || '').toLowerCase()];
        if (!k || !this.el || !this.el.isConnected || this.editing) return;
        if (e.ctrlKey || e.metaKey || e.altKey || typing(e.target)
            || document.querySelector('.pc-back')) return;
        this.keys[k] = e.type === 'keydown';
        e.preventDefault();
      };
      window.addEventListener('keydown', this._onKey);
      window.addEventListener('keyup', this._onKey);
      // 視窗失去焦點時 keyup 收不到,不清掉的話會一直走下去
      window.addEventListener('blur', () => { this.keys = {}; });
    }
  },

  /* ---------- 家具的增減 ---------- */

  /* 擺一件新的:放在**眼前**兩公尺,學生再自己拖。
     固定放在同一個地方的話,學生在房間另一頭買的會出現在背後。 */
  add(id) {
    if (!this.itemById(id)) return false;
    if (this.placed.some(p => p.id === id)) return false;   // 一樣的只有一件
    const v = this.view;
    const at = this.clampFloor({ x: v.x - Math.sin(v.yaw) * 2, y: v.y + Math.cos(v.yaw) * 2 });
    this.placed.push({ id, x: at.x, y: at.y, r: 0 });
    this.syncItems();
    if (this.onChange) this.onChange(this.placed);
    return true;
  },

  remove(id) {
    const i = this.placed.findIndex(p => p.id === id);
    if (i < 0) return false;
    this.placed.splice(i, 1);
    this.syncItems();
    if (this.onChange) this.onChange(this.placed);
    return true;
  },

  /* 從存起來的資料還原。擋掉不存在的家具與壞掉的座標 ——
     型錄改過、或資料被改過的時候,不要讓房間整個畫不出來。 */
  setPlaced(list) {
    this.placed = (list || [])
      .filter(p => p && this.itemById(p.id))
      .filter((p, i, a) => a.findIndex(q => q.id === p.id) === i)
      .map(p => Object.assign({ id: p.id, r: ((Number(p.r) || 0) % 360 + 360) % 360 },
        this.clampFloor({ x: Number(p.x) || 0, y: Number(p.y) || 0 })))
      .slice(0, 12);
    this.syncItems();
    return this.placed;
  },

  setEditing(on) {
    this.editing = !!on;
    this.keys = {};
    if (this.el) this.el.classList.toggle('is-editing', this.editing);
    const hint = this.el && this.el.querySelector('.room-hint');
    if (hint) hint.textContent = this.hint();
  }
};
