/* ============================================
   遊戲大廳 · 守護神獸秘儀地城 —— 引擎
   ────────────────────────────────────────────
   俯瞰視角的 three.js 場景。座標:地面是 (x, z),z 往畫面下方。
   角度 a 的方向是 (sin a, cos a) —— 和守護獸模型的「正面是 +z」同一套,
   所以模型轉 rotation.y = a 就是面向 a。

   這一支只管「世界怎麼動」:主角、敵人、子彈、地形、掉落物、關卡流程。
   · 卡牌與遺物的效果:js/arcade/04-effects.js(ArcFx / ArcRelicFx)
   · 畫面上的字與面板:js/arcade/05-ui.js(ArcUI)
   · 大廳與進出:js/arcade/06-lobby.js

   3D 守護獸直接借房間那一套(PetRoom 的模型載入、骨架驅動、特效):
   用 Object.create(PetRoom) 生一個「替身」,把它的 scene 換成遊戲裡的
   一個 Group。房間本身完全不受影響。
============================================ */

/* 3.11.0 遺物越深越強(ArcGame.relicK):遺物加的這幾種屬性跟著樓層放大。
   手牌、重洗、子彈時間、補牌延遲這類有上限或整數的不放大 */
const ARC_RELIC_DEEP_KEYS = { Max_HP: 1, Base_Attack_Multiplier: 1, Crit_Damage: 1, Armor: 1, Room_Shield: 1 };

const ArcGame = {
  W: 26, H: 17,              // 一間房的半寬、半高(公尺):52×34,以前場地的四倍大(3.8.0 迷宮)
  CAM: { y: 15.5, z: 9.5 },  // 鏡頭在主角後上方
  running: false,
  paused: false,

  /* ---------- 開一局 ---------- */
  async start(host, opt) {
    this.opt = opt;
    this.host = host;
    if (!(await PetRoom.loadThree())) throw new Error('這台電腦不支援 3D');
    const T = THREE;
    /* 房間量過這台電腦慢,遊戲也跟著用省電畫質(關影子、像素比 1) */
    this.low = !!(PetRoom.savedLow && PetRoom.savedLow());
    this.ensureRenderer();
    this.renderer.shadowMap.enabled = !this.low;
    /* 畫質三檔(03e-room-decor.js):中畫質(平板預設)解析度上限 1.25,高 1.5,低 1 */
    this.gfx = ArcRoomDecor.tier(this);
    this.renderer.setPixelRatio(this.low ? 1 : Math.min(this.gfx === 'mid' ? 1.25 : 1.5, window.devicePixelRatio || 1));
    host.appendChild(this.renderer.domElement);
    this.renderer.domElement.className = 'arc-canvas';
    this.buildScene();
    /* 中畫質:影子貼圖 1024(高 2048);牆和柱子的影子已經烘在地板上,不另外算 */
    if (this.gfx === 'mid' && this.sun) this.sun.shadow.mapSize.set(1024, 1024);
    this.newRun();
    this.wire();
    this.resize();
    this.running = true;
    this.paused = false;
    this._settled = false;
    this._snap = null;
    this._camInit = false;
    this._last = performance.now();
    const loop = now => {
      if (!this.running) return;
      this._raf = requestAnimationFrame(loop);
      /* rAF 的 now 是這一格開始的時間,start() 很久(編 shader、畫地板)的話第一格會比 _last 早好幾秒,
         不夾 0 的話 dt 變成負的,遊戲時間倒退、出怪和 later 全部延後 */
      const dt = Math.max(0, Math.min(0.05, (now - this._last) / 1000));
      this._last = now;
      if (!this.paused) this.update(dt);
      this.draw();
    };
    this._raf = requestAnimationFrame(loop);
  },

  /* renderer 只建一次,而且和大廳的 3D 地城共用同一個:
     WebGL context 一個分頁只能開十幾個,每局重開的話玩十局就壞了
     (房間那邊踩過同一個坑)。大廳與遊戲不會同時在畫。 */
  ensureRenderer() {
    if (!this.renderer) {
      const T = THREE;
      this.renderer = new T.WebGLRenderer({ antialias: true });
      this.renderer.outputEncoding = T.sRGBEncoding;
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = T.PCFSoftShadowMap;
    }
    return this.renderer;
  },

  stop() {
    this.running = false;
    cancelAnimationFrame(this._raf);
    this.unwire();
    if (this.actor) this.actor.dropPetModel();
    if (this.dropKiln) this.dropKiln();
    /* 3.42.0:還在播的特效先收掉(它們的 end 才會跑:序列圖的「播放中」計數、HUD 字的貼圖),
       太陽光的影子貼圖也放掉 —— 以前每開一局就留下一張 1024~2048 的影子貼圖在顯示卡裡 */
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.G === this && ArcVfx.reset) ArcVfx.reset(); } catch (e) { }
    try { if (this.sun && this.sun.dispose) this.sun.dispose(); } catch (e) { }
    this.sun = null;
    if (this.pSprite && this.pSprite.material && this.pSprite.material.map) { this.pSprite.material.map.dispose(); }
    this.pSprite = null;
    if (this.scene) this.disposeTree(this.scene);
    this.scene = null;
    if (this.renderer && this.renderer.domElement.parentNode) {
      this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
    }
  },

  disposeTree(o) {
    o.traverse(m => {
      if (m.isInstancedMesh) m.dispose();
      if (m.isSkinnedMesh && m.skeleton && m.skeleton.dispose) m.skeleton.dispose();   // 每隻怪自己的骨架貼圖
      if (m.geometry && !m.geometry.userData.shared) m.geometry.dispose();
      if (m.material) [].concat(m.material).forEach(mt => { if (!mt.userData.shared) mt.dispose(); });
    });
  },

  /* ---------- 場景 ---------- */
  buildScene() {
    const T = THREE;
    const s = this.scene = new T.Scene();
    s.background = new T.Color(0x0d0b16);
    s.fog = new T.Fog(0x0d0b16, 22, 42);
    this.camera = new T.PerspectiveCamera(42, 1, 0.5, 80);
    s.add(new T.HemisphereLight(0xbfc8ff, 0x2a1f30, 0.75));
    const sun = new T.DirectionalLight(0xfff0dd, 0.9);
    sun.position.set(-6, 18, 8);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const sc = sun.shadow.camera;
    sc.left = -16; sc.right = 16; sc.top = 12; sc.bottom = -12; sc.near = 1; sc.far = 50;
    s.add(sun);
    this.sun = sun;
    this.world = new T.Group();      // 每層重蓋的東西(地板、牆、柱子)
    s.add(this.world);
    this.fxLayer = new T.Group();
    s.add(this.fxLayer);
    /* 敵人特效與特效庫序列圖那一層要等 three.js 載好才裝得上(04s-vfx-foes.js) */
    if (typeof arcFoeVfxSetup === 'function') arcFoeVfxSetup();
    /* 新版技能特效(04t / 04u)也要等 three.js 載好才裝得上 */
    if (typeof arcVfx2Defer === 'function') arcVfx2Defer.flush();
    if (typeof ArcVfx !== 'undefined') ArcVfx.init(this);   // 特效引擎(粒子、法陣、光源)
    this.buildPlayer();
  },

  /* 共用的幾何與材質 —— 子彈一局可能幾千發,不能每發都新建 */
  shared() {
    if (this._shared) return this._shared;
    const T = THREE, mark = o => { o.userData.shared = true; return o; };
    const glow = document.createElement('canvas');
    glow.width = glow.height = 64;
    const g = glow.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.35, 'rgba(255,255,255,.55)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
    const ring = document.createElement('canvas');
    ring.width = ring.height = 128;
    const r = ring.getContext('2d');
    const rg = r.createRadialGradient(64, 64, 20, 64, 64, 64);
    rg.addColorStop(0, 'rgba(255,255,255,0.05)');
    rg.addColorStop(0.8, 'rgba(255,255,255,0.35)');
    rg.addColorStop(0.95, 'rgba(255,255,255,0.9)');
    rg.addColorStop(1, 'rgba(255,255,255,0)');
    r.fillStyle = rg;
    r.fillRect(0, 0, 128, 128);
    this._shared = {
      glowTex: new T.CanvasTexture(glow),
      ringTex: new T.CanvasTexture(ring),
      sphere: mark(new T.SphereGeometry(1, 14, 10)),
      lowSphere: mark(new T.IcosahedronGeometry(1, 1)),
      plane: mark(new T.PlaneGeometry(1, 1)),
      box: mark(new T.BoxGeometry(1, 1, 1)),
      cone: mark(new T.ConeGeometry(1, 1, 8)),
      cyl: mark(new T.CylinderGeometry(1, 1, 1, 12)),
      torus: mark(new T.TorusGeometry(1, 0.08, 6, 32))
    };
    return this._shared;
  },

  glowMat(color, opacity) {
    const m = new THREE.SpriteMaterial({ map: this.shared().glowTex, color, transparent: true,
      opacity: opacity == null ? 1 : opacity, depthWrite: false, blending: THREE.AdditiveBlending });
    return m;
  },

  /* ---------- 地城的一層 ----------
     每十層換一個色調,越深越暗、越紅。 */
  BANDS: [
    { floor: 0x3a3552, line: 0x6d63a0, wall: 0x2b2740, glow: 0x9b8cff },
    { floor: 0x2f4048, line: 0x5c8a96, wall: 0x223036, glow: 0x7fe0f0 },
    { floor: 0x40332c, line: 0x9a6a48, wall: 0x2e231e, glow: 0xffa060 },
    { floor: 0x3e2430, line: 0x9a4a6a, wall: 0x2c1820, glow: 0xff6090 },
    /* 41 層以後(3.28.0):沉沒水殿、齒輪鐘樓 */
    { floor: 0x2a4a50, line: 0x5ab8c0, wall: 0x1e363c, glow: 0x4fd8c8 },
    { floor: 0x463a2a, line: 0xb08a48, wall: 0x30281e, glow: 0xe0b050 },
    /* 3.29.0:菇菇毒沼、雷霆天階 */
    { floor: 0x3a2a44, line: 0x8a6ab0, wall: 0x261c2e, glow: 0xb8ff6a },
    { floor: 0x4a4e58, line: 0xc8ccd8, wall: 0x30343e, glow: 0xffe14a },
    /* 3.30.0:星界書庫、起源聖殿 */
    { floor: 0x1e2a48, line: 0xd8b860, wall: 0x141c30, glow: 0xffd27a },
    { floor: 0x6a6878, line: 0xfff4d0, wall: 0x4a4858, glow: 0xfff4d0 }
  ],

  /* 第幾區(0 起算):每 10 層一區。1~40 層是前四區;41 層起照順序往下,
     超過最後一區就在「41 層以後的那幾區」之間循環(不再回到第 1 區)。
     畫面(BANDS、03e 的 THEMES)、音樂、Boss、怪種都用這一個 */
  DEEP_BAND: 4,
  region(f) {
    const i = Math.max(0, Math.floor(((f || 1) - 1) / 10)), n = this.BANDS.length, d = this.DEEP_BAND;
    if (i < n) return i;
    return n > d ? d + (i - d) % (n - d) : i % n;
  },
  /* 這一層第 10 間的 Boss(沒有 Boss 的層回 null)與是不是「上一區大 Boss 的縮小版」 */
  bossType(f) {
    const kind = this.floorKind(f);
    if (kind === 'normal') return null;
    const b = (typeof ARC_BAND_BOSS !== 'undefined' && ARC_BAND_BOSS[this.region(f)]) || null;
    return (b && b[kind]) || { mini: 'knight', boss: 'treant', gate: 'warden' }[kind];
  },
  bossIsMini(f) {
    const t = this.bossType(f);
    return !!t && this.floorKind(f) === 'mini' && !!ARC_BOSSES[t] && !ARC_BOSSES[t].mini;
  },

  /* 地板材質圖每一張只載一次;3.42.0 起用到哪一區才載那一張(以前第一層就把十張全部開始載) */
  floorImg(n) {
    if (typeof Image === 'undefined' || !(n >= 1 && n <= this.BANDS.length)) return null;
    this._floorImgs = this._floorImgs || [];
    if (!this._floorImgs[n - 1]) {
      const im = new Image();
      im.crossOrigin = 'anonymous';
      im.src = `${ART_BASE}arcade/floors/floor-${n}.webp`;
      this._floorImgs[n - 1] = im;
    }
    return this._floorImgs[n - 1];
  },

  buildFloor() {
    const T = THREE;
    this.loadMonsters();
    this.disposeTree(this.world);
    this.world.clear();
    const band = this.BANDS[this.region(this.floor)];
    this.band = band;
    /* 地板是一張畫布,每進一間房重畫(牆邊陰影、門口的光、裂縫、地區花紋都烘在裡面);
       畫法與畫質三檔在 03e-room-decor.js。材質圖 assets/arcade/floors/floor-<1~4>.webp 每 10 層換一組,
       圖還沒載好先畫程式石磚,載好再重畫一次 */
    const bandNo = this.region(this.floor) + 1;
    const img = this._floorImg = this.floorImg(bandNo);
    const { tex } = ArcRoomDecor.floor(this, band);
    ArcRoomDecor.paint(this, null, img);
    if (img && !(img.complete && img.naturalWidth)) {
      img.addEventListener('load', () => { if (this._floorTex === tex) ArcRoomDecor.paint(this, this.room, img); }, { once: true });
    }
    const floor = new T.Mesh(new T.PlaneGeometry(this.W * 2, this.H * 2), ArcRoomDecor.floorMat(this, tex));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.world.add(floor);
    /* 外圈:地板外面是深淵(暗的大平面) */
    const abyss = new T.Mesh(new T.PlaneGeometry(220, 220), new T.MeshBasicMaterial({ color: 0x07060c }));
    abyss.rotation.x = -Math.PI / 2;
    abyss.position.y = -0.6;
    this.world.add(abyss);
    /* 牆、門、柱子每一間房不一樣:進房間時才蓋(03c-maze.js 的 buildRoom) */
    this.roomGrp = null;
    this.pillars = [];
    this.motes = null;
    /* 以前浮空光點用掉 480 個亂數;照樣用掉,出怪、遺物的亂數順序才跟以前一樣(測試與重播靠它) */
    if (!this.low) for (let i = 0; i < 480; i++) this.rand();
    /* 地區的氣氛:發光層、粒子、地霧(看畫質) */
    ArcRoomDecor.atmos(this);
  },

  /* ---------- 主角:學生的守護神獸 ---------- */
  buildPlayer() {
    const T = THREE;
    const holder = new T.Group();
    this.scene.add(holder);
    this.pHolder = holder;
    /* 腳下一圈光:看得出主角站哪裡、面向哪裡 */
    const base = new T.Mesh(new T.RingGeometry(0.55, 0.68, 32),
      new T.MeshBasicMaterial({ color: 0x9be8ff, transparent: true, opacity: 0.7, depthWrite: false }));
    base.rotation.x = -Math.PI / 2;
    base.position.y = 0.03;
    holder.add(base);
    const arrow = new T.Mesh(new T.ConeGeometry(0.16, 0.36, 3),
      new T.MeshBasicMaterial({ color: 0x9be8ff, transparent: true, opacity: 0.85 }));
    arrow.rotation.x = Math.PI / 2;
    arrow.position.set(0, 0.04, 0.95);
    const arrowPivot = new T.Group();
    arrowPivot.add(arrow);
    holder.add(arrowPivot);
    this.pArrow = arrowPivot;
    /* 身體:先放一個發光的影子,模型或立牌載好就換掉 */
    const body = new T.Group();
    holder.add(body);
    this.pBody = body;
    const temp = new T.Mesh(new T.SphereGeometry(0.45, 16, 12),
      new T.MeshStandardMaterial({ color: 0x9be8ff, emissive: 0x3a8ab0, roughness: 0.4 }));
    temp.position.y = 0.55;
    temp.castShadow = true;
    body.add(temp);
    this.pTemp = temp;
    this.loadPlayerLook();
  },

  /* 守護神獸的長相:有 3D 模型就用模型,沒有就用守護神獸的插畫立牌 */
  SCALE_3D: 1.55,
  loadPlayerLook() {
    const T = THREE, src = this.opt.petSrc || '';
    const key = PetRoom.modelKey(src);
    if (key) {
      const actor = Object.create(PetRoom);
      actor.scene = this.pBody;
      actor.el = null;
      actor.view = { x: 0, y: -1 };
      actor.pet = { visible: false, material: {} };
      actor._modelKey = undefined;
      actor.petModel = null;
      actor.petFx = null;
      actor.mixer = null;
      actor.petActs = {};
      actor._swim = actor._bird = actor._quad = actor._petSpec = null;
      actor._hop = 0;
      actor._walking = false;
      actor.lowQuality = !!this.low;
      actor.dirty = false;
      actor.petRevealSprite = () => this.useSprite(src);
      const done = actor.usePetModel;
      actor.usePetModel = (g, spec) => {
        done.call(actor, g, spec);
        this.pTemp.visible = false;
        this.pBody.scale.setScalar(this.SCALE_3D);
      };
      this.actor = actor;
      actor.setPetModel(key);
    } else {
      this.actor = null;
      this.useSprite(src);
    }
  },

  useSprite(src) {
    if (!src || location.protocol === 'file:') return;   // file:// 不准把圖放進 WebGL,留著發光球
    const T = THREE;
    new T.TextureLoader().load(src, t => {
      if (!this.pBody) return;
      t.encoding = T.sRGBEncoding;
      const asp = (t.image && t.image.width / t.image.height) || 1;
      const sp = new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true }));
      sp.center.set(0.5, 0);
      sp.scale.set(1.9 * asp, 1.9, 1);
      this.pBody.add(sp);
      this.pSprite = sp;
      this.pTemp.visible = false;
    }, undefined, () => {});
  },

  /* ---------- 一局 ---------- */
  rand() {
    /* 一局一顆種子 —— 同一局重畫不會變,方便以後重播或除錯 */
    let t = this._seed = (this._seed + 0x6D2B79F5) | 0;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  },
  pick(arr) { return arr[Math.floor(this.rand() * arr.length)]; },

  /* ---------- 爬塔 ----------
     一座塔一直往下打,沒有「一局」:每次進來都從上次停的地方接著打。
     · 每層是一座迷宮(03c-maze.js):10 間戰鬥房,每間 1~3 波。第 10 間照樓層規則:
       個位數 3、8 小 Boss,5 大 Boss,每 10 層兩階段守門者,其他層是精英大波。
     · 每間戰鬥房打完選一件遺物、出口打開;商店、事件、營火是迷宮的分支房。
     · this.wave = 現在是第幾間戰鬥房(1~10),this.sub = 這一間的第幾波。
     · 每進一間戰鬥房、每打完一間都自動存檔(ArcMeta.data.tower.save),下課關掉下次接著打。
     · 第 5 間打完是存檔點(tower.cp)。重生規則(3.14.0,使用者 12/21 決定,見 fell):
       第 1~5 間倒下第一次回起點重打、第二次結算;第 6~10 間倒下第一次回存檔點、第二次結算。
       結算(含暫停選單的「離開並結算」)之後這一層從頭開始,回大廳可以換流派。
     · 遺物、金幣只在這一層有效;通關時依遺物等級換成星塵(ArcMeta.settleFloor)。
     · 流派只有在一層的最開頭才能換。 */
  WAVES: 10,   // 一層 10 間戰鬥房

  newRun() {
    this._seed = (Date.now() & 0xffffff) | 1;
    this.relics = [];
    this.hand = []; this.sel = []; this.deck = []; this.discard = [];
    this.enemies = []; this.bullets = []; this.ebullets = []; this.zones = [];
    (this.orbit || []).forEach(o => this.removeMesh(o));
    this.fx = []; this.pickups = []; this.decoys = []; this.orbit = []; this.later = [];
    this.timeScale = 1; this.bt = 0; this._camPush = 1;
    this.time = 0;
    if (this.opt.save) this.restore(this.opt.save);
    else this.beginFloor(this.opt.floor || 1);
  },

  freshPlayer() {
    const st = this.base;
    return {
      x: 0, z: 0, r: 0.5, face: Math.PI, hp: st.Max_HP, shield: Math.round((st.startShield || 0) * (1 + (st.T_ShieldGain || 0))),
      energy: st.startEnergy || 0, gold: 0, buffs: [], iframe: 0, invuln: 0, armorUp: 0,
      moveTarget: null, moving: false, still: 0, slow: { p: 0, t: 0 }, extraAtk: 0,
      stealth: 0, lastHurt: 0, pierceN: 0
    };
  },

  /* 這一次挑戰的紀錄(成就與結算用) */
  blankRun(floor, school) {
    return { floor, wave: 1, kills: 0, bosses: 0, ults: 0, relics: 0, maxGold: 0, cleanWaves: 0, hurt: false,
             combosSeen: 0, combos: {}, gate10: 0, t0: Date.now(), shopBuys: 0, flow: 0, stones: 0, maxLv: 0,
             school: school || 'rune', comboTotal: 0,
             /* 3.42.0 給成就用:擊破、超擊破、引爆、成卦、追加攻擊、塔羅爆擊多出的段數、試煉成功、以物易物 */
             breaks: 0, supers: 0, dets: 0, hexFull: 0, stars: 0, fates: 0, trials: 0, trades: 0 };
  },

  /* 換流派:牌庫、手牌整副換掉 */
  setSchool(id) {
    this.opt.school = id;
    this.S = arcDeck(id);
    this.deck = this.shuffle(arcDeckList(id));
    this.discard = []; this.sel = []; this.hand = [];
    this.run.school = id;
    this.run.comboTotal = this.S.combos.length;
    this._tinBoost = false; this._gzLast = null; this._gzChain = 0; this._gzKeep = false; this._detHealT = null;
    for (let i = 0; i < this.stat('Hand_Capacity'); i++) this.hand.push({ id: this.drawCard(), t: 0 });
    ArcUI.refreshHand();
  },

  /* 每一層開頭、出怪前(畫面在打「第幾波」橫幅)把特效先暖一次:建好共用的東西、
     讓 three.js 先把著色器編好、先載大招特寫圖,不然第一次放技能那一下會卡。
     放出來的樣本在同一格就收掉,畫面上看不到;只是畫面,出任何錯都不影響遊戲。 */
  warmVfx() {
    const V = typeof ArcVfx !== 'undefined' && ArcVfx.P ? ArcVfx : null;
    const R = this.renderer, sch = this.opt && this.opt.school;
    if (!V || !R || !this.scene || !this.camera || !this.p || !sch) return;
    if (this._warmR !== R) { this._warmR = R; this._warmS = {}; }
    if (this._warmS[sch]) return;
    this._warmS[sch] = 1;
    const D = this.S || {}, later0 = (this.later || []).length;
    const keep = { shake: this.shake, push: this._camPush, cur: V._cur };
    try {
      const pick = list => (list || []).find(d => d && d.fx && !d.ult);
      [[pick(D.cards), 'card'], [pick(D.combos), 'combo']].forEach(([def, kind]) => {
        if (!def) return;
        V.castMark(this, { aim: this.p.face || 0, kind, def, cards: kind === 'card' ? [def.id] : [] });
        V._cur = (V.keyOf && V.keyOf(def)) || def.fx;
        if (V.shock) V.shock(this.p.x, this.p.z - 3, 2.4, 0xffd070);
        V._cur = keep.cur;
      });
      if (V.ultGL && V.ultGL.warm) V.ultGL.warm(this);
      R.compile(this.scene, this.camera);
      if (R.initTexture) this.scene.traverse(o => [].concat(o.material || []).forEach(m => {
        if (m.map && m.map.image) R.initTexture(m.map);
        if (m.uniforms) for (const k in m.uniforms) { const v = m.uniforms[k] && m.uniforms[k].value; if (v && v.isTexture && v.image) R.initTexture(v); }
      }));
    } catch (e) { console.warn('warmVfx', e); }
    finally {
      try { V.reset(); } catch (e) { }
      V._cur = keep.cur;
      if (this.later) this.later.length = Math.min(this.later.length, later0);
      this.shake = keep.shake; this._camPush = keep.push;
    }
    (D.combos || []).forEach(d => { if (d && d.ult) { const im = new Image(); im.src = `${ART_BASE}arcade/ults/ult-${d.id}.webp`; } });
  },

  /* 一層的最開頭:遺物、金幣、營火加的生命全部歸零,可以換流派 */
  beginFloor(floor) {
    this.floor = floor;
    this.S = arcDeck(this.opt.school);
    this.base = Object.assign({}, this.opt.stats || ArcMeta.startStats());
    this.relics = [];
    this.p = this.freshPlayer();
    this.cp = null;
    this.falls = { a: 0, b: 0 };   // 這一層倒下過幾次:a = 第 1~5 間、b = 第 6~10 間(見 fell)
    this.rerolls = 0;
    this.talFlags = {};      // 天賦「不屈」「再看看」這一層用過了沒
    this.fmod = {};          // 這一層的事件與祝福(3.28.0):移速、爆擊、開房護盾、雷擊、同伴、多一波(見 fmodStat)
    this.p.gold += this.stat('T_StartGold');
    this.run = this.blankRun(floor, this.opt.school);
    this.clearArena();
    this.phase = 'pick';
    const owned = (this.opt.schools || []).filter(id => ARC_DECKS[id]);
    const go = id => {
      this.setSchool(id);
      this.newMaze();
      this.floorHurt = false;
      this.buildFloor();
      this.warmVfx();
      this.enterRoom(this.maze.start, null);
      this.startPicks();
    };
    /* 從大廳進來的第一層已經在大廳左下角選好流派了,不再問一次 */
    const picked = this.opt.picked && owned.includes(this.opt.school);
    this.opt.picked = false;
    if (owned.length > 1 && !picked) ArcUI.schoolPick(owned, this.opt.school, go);
    else go(picked ? this.opt.school : (owned[0] || this.opt.school || 'rune'));
  },

  /* ---------- 存檔 ----------
     一份「走進這一間 / 打完這一間」的樣子:讀回來就從那裡接著打。
     maze:迷宮種子、現在在哪一間、打過/用過/看過哪幾間(舊存檔沒有,見 loadMaze) */
  snapshot() {
    const keep = R => { try { return JSON.parse(JSON.stringify(R.st || {})); } catch (e) { return {}; } };
    const r = this.run, p = this.p;
    return {
      floor: this.floor, wave: this.wave, school: this.opt.school, rerolls: this.rerolls || 0,
      talFlags: Object.assign({}, this.talFlags || {}),
      fmod: Object.assign({}, this.fmod || {}),
      falls: Object.assign({ a: 0, b: 0 }, this.falls || {}),
      maze: this.maze ? this.mazeState() : null,
      hpBonus: (this.base.Max_HP || 0) - ((this.opt.stats || {}).Max_HP || 0),
      hp: Math.max(1, Math.ceil(p.hp)), shield: Math.ceil(p.shield), energy: Math.floor(p.energy),
      gold: p.gold, extraAtk: p.extraAtk || 0,
      relics: this.relics.map(R => Object.assign({ id: R.def.id, lv: R.lv, st: keep(R) }, R.in ? { in: R.in } : null)),   // in:熔進哪一件合成遺物(3.95.0)
      run: { kills: r.kills, bosses: r.bosses, ults: r.ults, maxGold: r.maxGold, cleanWaves: r.cleanWaves, hurt: r.hurt,
             combos: Object.assign({}, r.combos), gate10: r.gate10, t0: r.t0, shopBuys: r.shopBuys, flow: r.flow,
             stones: r.stones, maxLv: r.maxLv, combosSeen: r.combosSeen,
             breaks: r.breaks, supers: r.supers, dets: r.dets, hexFull: r.hexFull, stars: r.stars, fates: r.fates, trials: r.trials, trades: r.trades }
    };
  },

  restore(sv) {
    this.floor = sv.floor;
    this.base = Object.assign({}, this.opt.stats || ArcMeta.startStats());
    this.base.Max_HP += sv.hpBonus || 0;
    this.relics = [];
    this.p = this.freshPlayer();
    this.cp = (this.opt.cp && this.opt.cp.floor === sv.floor) ? this.opt.cp : null;
    this.run = this.blankRun(sv.floor, sv.school);
    Object.assign(this.run, JSON.parse(JSON.stringify(sv.run || {})));
    this.clearArena();
    this.setSchool(ARC_DECKS[sv.school] ? sv.school : 'rune');
    (sv.relics || []).forEach(o => {
      const def = arcRelicDef(o.id);
      if (!def || def.fusion || this.ownedRelic(def.id)) return;
      const R = { def, lv: def.up ? Math.max(1, Math.min(3, o.lv || 1)) : 0, st: o.st || {}, mod: null };
      R.L = this.relicLevelData(def, R.lv);
      this.relics.push(R);
      const h = ArcRelicFx[def.id];
      if (h && h.init) h.init(this, R);
      this.relicStatMod(R);
    });
    this.fuseRestore(sv.relics);
    this.run.relics = this.relicCount();
    Object.assign(this.p, { hp: Math.min(this.stat('Max_HP'), sv.hp || 1), shield: sv.shield || 0, energy: sv.energy || 0,
                            gold: sv.gold || 0, extraAtk: sv.extraAtk || 0 });
    this.rerolls = sv.rerolls || 0;
    this.talFlags = Object.assign({}, sv.talFlags || {});
    this.fmod = Object.assign({}, sv.fmod || {});
    this.falls = Object.assign({ a: 0, b: 0 }, sv.falls || {});
    this.loadMaze(sv);
    this.wave = sv.wave || 1;
    this.floorHurt = !!this.run.hurt;
    this.buildFloor();
    this.warmVfx();
    this.enterRoom(this.mz.cur, null, true);
  },

  /* 進戰鬥房、打完一間都存一次檔;第 5 間打完另外記成存檔點 */
  saveTower(o) {
    const snap = this.snapshot();
    /* 已經結算的這一層不能再寫回存檔:結算時存檔清掉了,再寫一次這一層就又回來、可以再結算一次 */
    if (this._settled) return snap;
    this._snap = snap;                  // 最近一次存的,倒下時拿來記 falls(見 fell)
    if (this.mz && this.mz.done.size >= 5 && this.phase === 'explore' && !(this.cp && this.cp.floor === this.floor)) this.cp = snap;
    if (this.opt.onSave) this.opt.onSave(Object.assign({ save: snap, cp: this.cp }, o || {}));
    return snap;
  },

  /* 場地清空(換層、重打) */
  clearArena() {
    this.enemies.forEach(e => { this.removeMesh(e); this.removeMesh(e.tele); this.removeMesh(e.linkMesh); });
    this.trial = null;
    [this.bullets, this.ebullets, this.zones, this.pickups, this.decoys, this.orbit].forEach(list => (list || []).forEach(o => this.removeMesh(o)));
    this.enemies = []; this.bullets = []; this.ebullets = []; this.zones = []; this.pickups = []; this.decoys = []; this.orbit = [];
    (this.hazards || []).forEach(h => this.removeMesh(h.mark)); this.hazards = [];
    if (this.clearFoeFx) this.clearFoeFx();
    this.later = [];
    this.boss = null;
    if (typeof ArcUI !== 'undefined' && ArcUI.root) ArcUI.bossBar(null);
  },

  shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(this.rand() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  },

  /* 牌庫是「一張一張的實體」:同一張可以有好幾張(易經)。
     打出去的進棄牌堆,牌庫抽完就把棄牌堆洗回來;手上的牌不在任何一堆裡。 */
  drawCard() {
    if (!this.deck.length) this.refillDeck();
    if (this.opt.school === 'ganzhi') this.gzGuide();
    const o = { id: this.deck.pop() || this.S.cards[0].id };
    if (this.relics && this.relics.length) this.emit('onDraw', o);
    return o.id;
  },

  /* 3.70.0 干支「五行引導」:手上沒有任何一張接得上的牌(下一個該出的五行、辰戌丑未)時,
     從牌庫最上面 3 張裡挑第一張接得上的換到最上面再抽;3 張都沒有就照常抽。
     只看牌庫頂端 3 張,所以還是會有手氣不好的時候,但不會一整手都接不上 */
  gzGuide() {
    const want = this._gzLast && this._gzUntil != null && this.time <= this._gzUntil ? ARC_WUXING_NEXT[this._gzLast] : null;
    if (!want || this.deck.length < 2) return;
    const ok = id => { const c = this.card(id); return !!c && (c.cat === want || GZ_WILD.includes(c.id)); };
    if (this.hand.some(h => h.id && ok(h.id))) return;
    const L = this.deck.length;
    for (let k = 1; k <= Math.min(3, L); k++) {
      if (ok(this.deck[L - k])) { if (k > 1) { const t = this.deck[L - 1]; this.deck[L - 1] = this.deck[L - k]; this.deck[L - k] = t; } return; }
    }
  },

  /* 棄牌堆洗進牌庫的「底部」,牌庫裡還沒抽到的順序不變 */
  refillDeck() {
    this.deck = this.shuffle(this.discard).concat(this.deck);
    this.discard = [];
    if (!this.deck.length) {
      /* 極端情況(手牌 7 張又剛好全部卡著):補一副新的,扣掉手上的 */
      const left = arcDeckList(this.opt.school);
      this.hand.forEach(h => { const k = h.id ? left.indexOf(h.id) : -1; if (k >= 0) left.splice(k, 1); });
      this.deck = this.shuffle(left);
    }
  },

  /* 整手換新(天機的重洗) */
  newHand() {
    this.hand.forEach(h => { if (h.id) this.discard.push(h.id); h.id = this.drawCard(); h.t = 0; });
    this.sel = [];
    ArcUI.refreshHand();
  },

  /* 天機(中國神話):每層可以免費整手重洗 Free_Reroll 次 */
  reroll() {
    if (this.phase === 'dead' || ArcUI.modalOpen()) return;
    if (this.rerolls >= this.stat('Free_Reroll')) { ArcUI.toast('這一層的重洗用完了'); return; }
    this.rerolls++;
    this.newHand();
    this.puff(this.p.x, this.p.z, 0xffe08a, 1.6);
    ArcUI.toast('天機:手牌重洗');
  },

  /* ---------- 屬性 ----------
     基礎 + 遺物 + 正在生效的增益。每次要用都算一次(數量很少,不必快取) */
  stat(k) {
    let v = this.base[k] || 0;
    /* 流派覺醒「世界」:用塔羅時爆擊率 +8% */
    if (k === 'Crit_Rate' && this.opt && this.opt.school === 'tarot') v += this.base.T_tarot_World || 0;
    const rk = ARC_RELIC_DEEP_KEYS[k] ? this.relicK() : 1;
    this.relics.forEach(R => { if (R.mod && R.mod[k]) v += R.mod[k] * rk; });
    (this.p ? this.p.buffs : []).forEach(b => { if (b.mod && b.mod[k]) v += b.mod[k]; });
    /* 這一層的祝福(祝福攤、事件):直接加在屬性上 */
    if (this.fmod && this.fmod.stat && this.fmod.stat[k]) v += this.fmod.stat[k];
    if (k === 'Hand_Capacity') return Math.min(7, v);
    if (k === 'Draw_Delay') return Math.max(0.15, v);
    return v;
  },

  /* 金幣越多,符文越強:每 50 金幣 +3%,最多 +60% —— 花掉金幣就變弱,
     所以商店裡每一筆都是取捨 */
  goldPower() { return Math.min(0.6, Math.floor(this.p.gold / 50) * (0.03 + this.stat('T_rune_Gold'))); },

  /* 3.11.0 遺物越深越強:每深一層,遺物的傷害與加的攻擊、生命、爆傷、護甲、房間護盾 +1%
     (第 50 層 ×1.49、第 100 層 ×1.99)。遺物每層歸零,才不會後段只剩天賦在撐 */
  /* 3.70.0:Boss 叫小怪有上限 —— 場上(不算 Boss)最多 6 隻、第 100 層 8 隻,叫的時候只補到上限。
     以前沒有上限,打得慢的流派小怪越堆越多(模擬第 100 層平均 21 隻、最多 34 隻),自動瞄準一直打小怪,王更打不動 */
  bossAdds(n) {
    const cap = (this.floor || 1) >= 100 ? 8 : 6;
    const alive = this.enemies.filter(e => !e.boss && e.hp > 0).length;
    return Math.max(0, Math.min(n, cap - alive));
  },
  relicK() { return 1 + 0.01 * Math.max(0, (this.floor || 1) - 1); },

  /* 大招要多少能量(天賦「省力」減少) */
  ultCost() { return Math.max(10, ARC_ENERGY.ultimate - this.stat('T_UltCost')); },

  /* ---------- 樓層 ----------
     個位數 3、8:小 Boss;個位數 5:大 Boss;每 10 層:兩階段 Boss */
  floorKind(f) {
    if (f % 10 === 0) return 'gate';
    if (f % 10 === 5) return 'boss';
    if (f % 10 === 3 || f % 10 === 8) return 'mini';
    return 'normal';
  },

  /* 越深越強:血量每層 +10%(加一點點平方),傷害每層 +4%;同一層後面的房間再強一點(this.wave = 第幾間)。
     3.11.0 調整:平方項 0.002 → 0.0005、傷害 5% → 4%。遺物每層歸零,能帶著走的只有天賦,
     照舊的成長第 100 層要打第 1 層的 16 倍久;現在加上遺物越深越強(relicK),
     點滿開放的天賦大約維持在 3 倍多。紀錄在 01f-tune-log.js */
  scale(f) {
    const w = Math.max(0, (this.wave || 1) - 1);
    return { hp: (1 + 0.1 * (f - 1) + 0.0005 * (f - 1) * (f - 1)) * (1 + 0.035 * w), dmg: (1 + 0.04 * (f - 1)) * (1 + 0.015 * w) };
  },

  /* 走進一間還沒打過的戰鬥房(enterRoom 叫的):出口關上,照這一間的波數排好,一波一波出 */
  startWave(w, resumed) {
    this.wave = w;
    this.run.wave = w;
    const room = this.room || { kind: 'fight', cnt: [5], d: w };
    this.p.moveTarget = null;
    this.p.buffs = [];
    this.p.iframe = 1;
    this.waveHurt = false;
    this.hornUsed = false;
    this.firstCombo = false;
    if (resumed) this.floorHurt = !!this.run.hurt;
    this.saveTower();
    /* 提爾的斷臂繃帶等:每一間戰鬥房開頭給的護盾 */
    if (this.stat('Room_Shield')) this.p.shield += Math.round(this.stat('Room_Shield') * (1 + this.stat('T_ShieldGain')));
    this.emit('onRoom');
    const kind = this.floorKind(this.floor);
    if (room.kind === 'boss') this.plan = [{ kind }];
    else {
      const cnt = room.cnt && room.cnt.length ? room.cnt : [5];
      this.plan = cnt.map((n, i) => ({ kind: 'wave', n, elite: !!room.elite && i === cnt.length - 1,
                                       big: !!room.big && i === cnt.length - 1 }));
      /* 事件「倒轉沙漏」:下一間戰鬥房多一波(跟最後一波一樣多) */
      if (this.fmod && this.fmod.extraWave && !resumed) {
        this.plan.push({ kind: 'wave', n: cnt[cnt.length - 1], elite: !!room.elite });
        this.fmod.extraWave = 0;
      }
    }
    this.sub = 0;
    this.subN = this.plan.length;
    this.phase = 'intro';
    this.phaseT = 1.4;
    const bdef = room.kind === 'boss' && this.bossType ? ARC_BOSSES[this.bossType(this.floor)] : null;
    const tag = room.kind === 'boss' ? ({ mini: '小 Boss', boss: '大 Boss', gate: bdef && bdef.phases === 3 ? '最終守門者 · 三階段' : '守門者 · 兩階段' }[kind] || 'Boss')
      : `${this.subN} 波${room.big ? ' · 精英大波' : ''}${w === 5 ? ' · 打完是存檔點' : ''}`;
    ArcUI.banner(`第 ${this.floor} 層 · 第 ${w} / ${this.WAVES} 間`, `出口關上了 · ${tag}`);
    ArcUI.refresh();
  },

  nextStep() {
    // 波與波之間倒下(或已經結算):排好的下一波不能把畫面拉回戰鬥
    if (this.phase === 'dead' || this.phase === 'done') return;
    const step = this.plan.shift();
    if (!step) { this.waveCleared(); return; }
    this.sub = (this.sub || 0) + 1;
    this.hornUsed = false;
    this.phase = 'fight';
    if (this.sub > 1 && step.kind === 'wave') ArcUI.banner(`第 ${this.sub} / ${this.subN} 波`, step.big ? '精英大波' : '');
    if (step.kind === 'wave') this.spawnWave(step);
    else this.spawnBoss(step.kind);
  },

  /* 出一波怪。step:{ n 隻數, elite 帶精英, big 精英大波 };舊的呼叫法 spawnWave(true) 也接受 */
  spawnWave(step) {
    const f = this.floor, w = this.wave || 1;
    const o = step && typeof step === 'object' ? step : { big: !!step, elite: true };
    let n = o.n || Math.min(18, Math.round((3 + 0.35 * f + 0.45 * w) * 1.3));
    if (o.big) n = Math.min(22, n + 3);
    const pool = Object.keys(ARC_ENEMIES).filter(k => ARC_ENEMY_FROM[k] <= f && !ARC_ENEMIES[k].eliteOnly);
    let elites = 0;
    const maxElite = o.big ? 3 + Math.floor(f / 10) : o.elite ? 1 + Math.floor(f / 8) : 0;
    /* 41 層起(3.28.0):這一區的新怪多一點(×3)、上一區的 ×1.5,不然 14 種平均抽,換了區也感覺不到;
       精英名額 40% 是這一區的精英限定怪。40 層以前照舊(亂數順序不變,測試與重播靠它) */
    const deep = f > this.DEEP_BAND * 10, rg = this.region(f);
    const wOf = k => { const b = ARC_ENEMIES[k].band; return b === rg ? 3 : b === rg - 1 ? 1.5 : 1; };
    const wsum = deep ? pool.reduce((a, k) => a + wOf(k), 0) : 0;
    const eliteKinds = deep ? Object.keys(ARC_ENEMIES).filter(k => ARC_ENEMIES[k].eliteOnly && ARC_ENEMIES[k].band === rg && ARC_ENEMY_FROM[k] <= f) : [];
    for (let i = 0; i < n; i++) {
      let type;
      if (deep) {
        let x = this.rand() * wsum, j = 0;
        while (j < pool.length - 1 && x > wOf(pool[j])) { x -= wOf(pool[j]); j++; }
        type = pool[j];
      } else type = this.pick(pool);
      const elite = elites < maxElite && (o.big ? i % 5 === 0 : this.rand() < 0.25 + f * 0.01);
      if (elite) elites++;
      if (elite && eliteKinds.length && this.rand() < 0.4) type = this.pick(eliteKinds);
      this.spawnAt(this.edgeSpot(), type, { elite, delay: 0.2 + i * 0.12 });
    }
  },

  /* 房間很大,怪物在主角周圍 8~14 公尺冒出來(先畫紅圈預告),不會從看不到的遠處慢慢走過來 */
  edgeSpot() {
    const p = this.p;
    for (let i = 0; i < 30; i++) {
      const a = this.rand() * Math.PI * 2, d = 8 + this.rand() * 6;
      const x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d;
      if (Math.abs(x) < this.W - 1.2 && Math.abs(z) < this.H - 1.2 && !this.blocked(x, z, 0.8)) return { x, z };
    }
    for (let i = 0; i < 30; i++) {
      const x = (this.rand() * 2 - 1) * (this.W - 1.5), z = (this.rand() * 2 - 1) * (this.H - 1.5);
      if (Math.hypot(x - p.x, z - p.z) > 6 && !this.blocked(x, z, 0.8)) return { x, z };
    }
    return { x: p.x > 0 ? p.x - 8 : p.x + 8, z: p.z };
  },

  spawnAt(pos, type, o) {
    const def = ARC_ENEMIES[type] || ARC_BOSSES[type];
    const sc = this.scale(this.floor);
    const elite = !!(o && o.elite), boss = !!(o && o.boss);
    const e = {
      type, def, x: pos.x, z: pos.z, r: def.r * (elite ? 1.3 : 1),
      hp: def.hp * sc.hp * (elite ? 3 : 1), dmg: def.dmg * sc.dmg * (elite ? 1.3 : 1),
      speed: def.speed, elite, boss, armor: def.armor || 0,
      st: {}, cd: 1 + this.rand() * 1.5, t: 0, spawn: (o && o.delay) || 0, phase: 1, step: 0, vx: 0, vz: 0
    };
    /* 上一區的大 Boss 當這一區的小 Boss(3.28.0):生命 ×0.55、冷卻慢 30%、沒有低血加強招 */
    if (o && o.mini) { e.mini = true; e.hp *= 0.55; }
    e.maxHp = e.hp;
    e.mesh = this.buildEnemyMesh(e);
    e.mesh.visible = false;
    this.scene.add(e.mesh);
    /* 出現前先在地上畫一圈預告,玩家才不會被憑空冒出來的怪撞到 */
    e.tele = this.ringMark(e.x, e.z, e.r * 1.6, elite ? 0xffd060 : 0xff5a6a, 0.8);
    this.enemies.push(e);
    /* 光影雙子:一次出兩隻,第二隻是影之子(弱點抗性相反、黑紫色) */
    if (type === 'twins' && !(o && (o.twinOf || o.noPair))) {
      const a = this.rand() * Math.PI * 2;
      const q = { x: e.x + Math.sin(a) * 2.5, z: e.z + Math.cos(a) * 2.5 };
      if (this.blocked(q.x, q.z, e.r)) { q.x = e.x; q.z = e.z; }
      const s2 = this.spawnAt(q, 'twins', Object.assign({}, o, { twinOf: e }));
      e.twin = s2;
    }
    if (o && o.twinOf) {
      e.twin = o.twinOf; e.shadow = true;   // 弱點抗性對調在 ArcCombat.initEnemy
      e.mesh.traverse(c => { if (c.material && c.material.color && !c.material.userData.shared) { c.material = c.material.clone(); if (c.material.map) c.material.color.setHex(0x4a2a70); else c.material.color.multiplyScalar(0.35).add(new THREE.Color(0x3a1a5a)); } });   /* 3.61.6 有貼圖的 3D 模型直接染成深紫(乘上去才夠暗) */
    }
    return e;
  },

  /* Boss 出現在主角前面約 10 公尺(朝房間中間) */
  spawnBoss(kind) {
    const type = this.bossType(this.floor) || { mini: 'knight', boss: 'treant', gate: 'warden' }[kind];
    const mini = this.bossIsMini(this.floor);
    const p = this.p, d = Math.hypot(p.x, p.z);
    const pos = d > 4 ? { x: p.x - p.x / d * Math.min(10, d), z: p.z - p.z / d * Math.min(10, d) }
                      : { x: p.x, z: Math.max(-this.H + 3, p.z - 10) };
    const e = this.spawnAt(pos, type, { boss: true, delay: 0.6, mini });
    e.r = e.def.r * (mini ? 0.85 : 1);
    this.boss = e;
    ArcUI.banner(e.def.name, kind === 'gate' ? '第一階段' : mini ? '小 Boss' : '');
    ArcUI.bossBar(e);
  },

  /* 事件「受傷的小水獺」的同伴(3.28.0):每 2 秒丟一顆貝殼打最近的怪(12 點 × relicK,不吃攻擊倍率) */
  updateAlly(dt) {
    const A = this.fmod.ally;
    if ((A.cd = (A.cd == null ? 1 : A.cd) - dt) > 0) return;
    A.cd = 2;
    const e = this.nearest(this.p.x, this.p.z, 14);
    if (!e) return;
    this.bolt(this.p.x, this.p.z, e.x, e.z, 0x8fe8ff);
    this.damage(e, 12 * this.relicK(), { elem: 'water', src: 'ally', noCrit: true, noEnergy: true });
  },

  /* 一間房打完:選遺物 → 出口打開(roomDone)。十間都打完,傳送門那一間就進得去了 */
  waveCleared() {
    if (this.fmod && this.fmod.ally && --this.fmod.ally.rooms <= 0) { this.fmod.ally = null; ArcUI.toast('小水獺揮揮手,回家了'); }
    this.boss = null;
    ArcUI.bossBar(null);
    if (!this.waveHurt) this.run.cleanWaves++;
    this.pickups.forEach(pk => { pk.magnet = true; });
    this.phase = 'clear';
    const id = this.mz ? this.mz.cur : null;
    this.later.push({ t: 1.1, fn: () => {
      if (this.phase !== 'clear') return;     // 這 1.1 秒裡倒下或結算了,不跳選遺物
      this.phase = 'reward';
      ArcUI.relicChoice(this.relicOffer(3 + this.stat('T_OfferN')), rid => {
        if (rid) this.addRelic(rid);
        if (id != null) this.roomDone(id);
      });
    } });
  },

  /* 分支房:商店、事件、營火(kind 沒給就隨機) */
  betweenWaves(go, kind) {
    if (!kind) { const r = this.rand(); kind = r < 0.38 ? 'shop' : r < 0.76 ? 'event' : 'camp'; }
    this.phase = 'node';
    const st = kind === 'shop' ? (this._shopType || 'normal') : 'normal';
    this._shopType = null;
    if (kind === 'shop') ArcUI.shop(this.shopStock(), go, st);
    else if (kind === 'kiln') ArcUI.kiln((this.room && this.room.kiln) || ArcMaze.kilnKind(this.floor), go);
    else if (kind === 'event') ArcUI.event(this.pick(this.eventPool()), go);
    else ArcUI.camp(go);
  },

  /* 這一層抽得到的事件:沒寫 from / band 的到處都有;41 層起的新事件有的只在某一區(band = 第幾區) */
  eventPool() {
    const f = this.floor || 1, rg = this.region(f);
    return ArcEvents.filter(ev => (!ev.from || f >= ev.from) && (ev.band == null || ev.band === rg));
  },

  /* 走進傳送門:這一層通關 */
  floorCleared() {
    if (this._settled) return;
    this._settled = true;
    this.phase = 'done';
    const r = this.run;
    r.cleared = true;
    r.cleanFloor = !this.floorHurt;
    r.secs = Math.round((Date.now() - r.t0) / 1000);
    r.relicList = this.relics.filter(R => !R.def.fusion).map(R => ({ up: !!R.def.up, lv: R.lv, rarity: R.def.rarity || 1 }));
    const res = this.opt.onFloorEnd ? this.opt.onFloorEnd(r) : { dust: 0, got: [] };
    ArcUI.floorResult(r, res);
  },

  /* 下一層(通關畫面的「前往下一層」) */
  nextFloor() {
    this._settled = false;
    ArcUI.closeModal();
    this.pHolder.visible = true;
    this.beginFloor(this.floor + 1);
  },

  /* ---------- 天賦樹的玩法效果(T_ 屬性,01g-talent-tree.js) ---------- */
  /* 以盾為矛、獵首、乘勝追擊、背水:加在一起變成一個倍率 */
  talDmgK(e) {
    let k = 0;
    if (this.p.shield > 0) k += this.stat('T_ShieldAtk');
    if (e.elite || e.boss) k += this.stat('T_EliteDmg');
    if (e.tough && e.tough.broken) k += this.stat('T_BrokenDmg');
    if (this.p.hp < this.stat('Max_HP') * 0.3) k += this.stat('T_LowHpDmg');
    return 1 + k;
  },

  /* 吸取:每 5 隻回生命;大招迴響:放完大招 3 秒內每隻返還能量(最多 20) */
  talOnKill() {
    const kh = this.stat('T_KillHeal');
    if (kh) { this._killN = (this._killN || 0) + 1; if (this._killN % 5 === 0) this.heal(kh); }
    const ue = this._ultEcho, rf = this.stat('T_UltRefund');
    if (rf && ue && this.time < ue.until && ue.got < 20) {
      const add = Math.min(rf, 20 - ue.got);
      ue.got += add;
      this.p.energy = Math.min(this.stat('Energy_Max'), this.p.energy + add);
    }
  },

  /* 反震護盾:護盾被打破時震開身邊的怪 */
  talShieldBurst() {
    const d = this.stat('T_ShieldBurst');
    if (!d) return;
    const p = this.p;
    this.shock(p.x, p.z, 2.6, 0x9bd8ff);
    this.enemies.slice().forEach(e => {
      if (e.spawn > 0 || e.hp <= 0 || Math.hypot(e.x - p.x, e.z - p.z) > 2.6 + e.r) return;
      this.damage(e, d, { elem: 'phys', src: 'talent', noCrit: true });
      if (e.hp > 0 && this.enemies.includes(e)) this.knock(e, Math.atan2(e.x - p.x, e.z - p.z), 1.4);
    });
  },

  /* 有備而來:每層開頭先選幾件遺物(I 銅銀、II 可能出金、III 可能出幻彩;IV 第一件一定是金或幻彩) */
  startPicks() {
    const n = Math.min(3, this.stat('T_StartRelics'));
    if (!n) return;
    const cap = Math.min(4, 1 + this.stat('T_StartTier'));
    const good = this.stat('T_StartGood') > 0;
    let i = 0;
    const next = () => {
      if (i >= n || this.phase === 'dead') { this.saveTower(); ArcUI.refresh(); return; }
      let offers = this.relicOffer(3, null, { maxTier: cap, minTier: good && i === 0 ? 3 : 0 });
      if (!offers.length) offers = this.relicOffer(3, null, { maxTier: cap });
      const k = i + 1;
      ArcUI.relicChoice(offers, rid => { if (rid) this.addRelic(rid); i++; next(); },
        { title: `有備而來:開局先選一件遺物(${k} / ${n})`, pick: { maxTier: cap } });
    };
    next();
  },

  /* 再看看:每層一次把遺物選項整組重抽 */
  canRelicReroll() { return Math.max(0, this.stat('T_RelicReroll') - ((this.talFlags || {}).relicRerolls || 0)); },
  relicReroll(offers, opt) {
    if (!this.canRelicReroll()) return null;
    this.talFlags = Object.assign(this.talFlags || {}, { relicRerolls: ((this.talFlags || {}).relicRerolls || 0) + 1 });
    return this.relicOffer(offers.length, null, opt);
  },

  /* ---------- 遺物 ---------- */
  ownedRelic(id) { return this.relics.find(R => R.def.id === id); },

  /* 掉落池:沒拿過的固定遺物 + 可升級的下一階。稀有度越高越少見 */
  /* opt.maxTier / opt.minTier:只出這幾種稀有度(開局選遺物用);天賦「慧眼識寶 II」:金、幻彩 ×1.5
     opt.exclude:這幾個代碼不出;opt.rng:用自己的亂數(商店、熔爐);opt.list:回傳全部候選和比重,不抽 */
  relicOffer(n, priceMode, opt) {
    const school = this.opt.school || 'rune';
    const cands = [];
    opt = opt || {};
    const luck = 1 + this.stat('T_Luck');
    ARC_RELICS.forEach(def => {
      if (def.pool !== 'gen' && def.pool !== school) return;
      if (opt.exclude && opt.exclude.has(def.id)) return;
      const have = this.ownedRelic(def.id);
      if (def.up) {
        if (have && have.lv >= 3) return;
        const lv = have ? have.lv + 1 : 1;
        cands.push({ id: def.id, lv, w: arcRelicTier(def, lv) === 4 ? 0.7 : lv === 1 ? 6 : lv === 2 ? 3 : 1.5 });
      } else if (!have) {
        cands.push({ id: def.id, lv: 0, w: [0, 6, 3.5, 1.6, 0.7][def.rarity] || 1.6 });
      }
    });
    for (let i = cands.length - 1; i >= 0; i--) {
      const c = cands[i], t = arcRelicTier(arcRelicDef(c.id), c.lv);
      if ((opt.maxTier && t > opt.maxTier) || (opt.minTier && t < opt.minTier)) { cands.splice(i, 1); continue; }
      if (t >= 3) c.w *= luck;
    }
    if (opt.list) return cands;
    const out = [];
    while (out.length < n && cands.length) {
      const sum = cands.reduce((a, c) => a + c.w, 0);
      let x = (opt.rng ? opt.rng() : this.rand()) * sum, i = 0;
      while (i < cands.length - 1 && x > cands[i].w) { x -= cands[i].w; i++; }
      out.push(cands.splice(i, 1)[0]);
    }
    return out;
  },

  relicLevelData(def, lv) {
    const o = {};
    Object.keys(def.lv || {}).forEach(k => { o[k] = def.lv[k][Math.max(0, lv - 1)]; });
    return o;
  },

  relicText(def, lv) {
    return typeof def.text === 'function' ? def.text(this.relicLevelData(def, lv)) : def.text;
  },

  addRelic(id) {
    const def = ARC_RELICS.find(d => d.id === id);
    if (!def) return;
    const have = this.ownedRelic(id);
    if (have) {
      have.lv = Math.min(3, have.lv + 1);
      this.run.maxLv = Math.max(this.run.maxLv || 0, have.lv);
      have.L = this.relicLevelData(def, have.lv);
      this.relicStatMod(have);
    } else {
      const R = { def, lv: def.up ? 1 : 0, st: {}, mod: null };
      R.L = this.relicLevelData(def, R.lv);
      this.relics.push(R);
      const h = ArcRelicFx[id];
      if (h && h.init) h.init(this, R);
      this.relicStatMod(R);
    }
    this.run.relics = this.relicCount();
    /* 3.36.28:拿到(或升級)遺物時,腳下衝起一道特效庫新畫的光柱,染上遺物的稀有度色(只改長相) */
    try {
      const R2 = this.ownedRelic(id), tier = R2 ? arcRelicTier(def, R2.lv) : 1;
      const c = (typeof ARC_RELIC_FX_COLOR !== 'undefined' && ARC_RELIC_FX_COLOR[tier]) || 0xffd060;
      if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx && this.p) ArcVfx.sheetFx('relic_gain', this.p.x, 1.25, this.p.z, { size: 3.4, life: 1.1, add: true, color: c, top: true, track: () => ({ x: this.p.x, z: this.p.z }) });
    } catch (_) {}
    ArcUI.refresh();
  },

  /* 拿掉一件遺物(以物易物攤):它放出去的環繞物一起收掉 */
  removeRelic(id) {
    const i = this.relics.findIndex(R => R.def.id === id);
    if (i < 0) return false;
    const R = this.relics[i];
    Object.values(R.st || {}).forEach(v => { if (v && typeof v === 'object' && 'life' in v && 'mesh' in v) v.dead = true; });
    this.relics.splice(i, 1);
    this.run.relics = this.relicCount();
    if (typeof ArcUI !== 'undefined') ArcUI.refresh();
    return true;
  },

  /* 表三「屬性字典變數連動」:可升級遺物每一階附帶的屬性(ARC_RELIC_SMOD,依代碼) */
  relicStatMod(R) {
    const sm = typeof ARC_RELIC_SMOD !== 'undefined' && ARC_RELIC_SMOD[R.def.code];
    if (!sm) return;
    R.mod = R.mod || {};
    R._sm = R._sm || {};
    Object.keys(sm).forEach(k => {
      const v = sm[k][Math.max(0, R.lv - 1)] || 0;
      R.mod[k] = (R.mod[k] || 0) - (R._sm[k] || 0) + v;
      R._sm[k] = v;
    });
  },

  emit(hook, a, b, c) {
    const was = this._inRelic;
    this._inRelic = true;
    try {
      for (const R of this.relics) {
        const h = ArcRelicFx[R.def.id];
        if (!h || !h[hook]) continue;
        /* 12/18 遺物觸發提示:呼叫前後比一下看得到的狀態,有變就算這件遺物發動了 */
        const s0 = this.relicSig(hook, a), m0 = this.relicModKey(R);
        /* 3.18.3:記下「現在是哪一件遺物在做事」(_relicNow,只給特效用),
           這一下排進 later 的延遲動作也記著,晚一點打出來的子彈、爆炸也認得出是遺物的 */
        const prevR = this._relicNow, n0 = this.later.length;
        this._relicNow = R;
        try { h[hook](this, R, a, b, c); }
        finally {
          this._relicNow = prevR;
          for (let k = n0; k < this.later.length; k++) if (this.later[k] && !this.later[k].relic) this.later[k].relic = R;
        }
        if (this.relicSig(hook, a) !== s0) this.relicFired(R.def.id);
        else {
          /* 只改屬性的被動(站在地形裡加速、加護甲):開始生效那一下閃圖示 */
          const m1 = this.relicModKey(R);
          if (m1 !== m0 && /[1-9]/.test(m1)) this.relicFired(R.def.id, true);
        }
      }
    } finally { this._inRelic = was; }
  },

  /* 遺物有沒有真的做事:血、盾、能量、金幣、增益、地形、子彈、延遲動作、遺物打出的傷害與控制 */
  relicSig(hook, a) {
    const p = this.p;
    return [p.hp, p.shield, p.energy, p.gold, p.buffs.length, this.zones.length, this.bullets.length,
      this.later.length, this.orbit.length, this.decoys.length, this.pickups.length, this._relicAct || 0,
      hook === 'onDraw' && a ? a.id : ''].join('|');
  },
  relicModKey(R) {
    const m = R.mod;
    return m ? Object.keys(m).filter(k => m[k]).map(k => k + m[k]).join(',') : '';
  },
  /* 通知畫面:遺物圖示閃一下、角色頭上飄遺物名字(quiet = 只閃圖示,給每一下都在加成的被動) */
  relicFired(id, quiet) {
    if (typeof ArcUI !== 'undefined' && ArcUI.relicPing) ArcUI.relicPing(this, id, quiet);
  },

  /* 施法加成(遺物在 preCast 裡加):這一次施法 0.8 秒內的傷害/範圍/地形時間倍率。
     給延遲落下的技能(冰雹、火柱)也吃得到 */
  addBoost(o) {
    const b = this.boost && this.time < this.boost.until ? this.boost : { dmg: 1, range: 1, dur: 1 };
    ['dmg', 'range', 'dur'].forEach(k => { if (o[k]) b[k] *= o[k]; });
    b.until = this.time + 0.8;
    this.boost = b;
    if (this._inRelic) this._relicAct = (this._relicAct || 0) + 1;
  },
  boostK(k) { return this.boost && this.time < this.boost.until ? this.boost[k] : 1; },

  /* 遺物觸發的東西(子彈、地形、控場)不再觸發遺物,避免連鎖無限循環 */
  emitCard(hook, a, b, c) { if (!this._inRelic) this.emit(hook, a, b, c); },

  /* 商店的貨架、刷新、鎖定、買賣在 03i-shop.js;三座熔爐在 03j-forge.js */

  /* ---------- 輸入 ---------- */
  keys: {},
  wire() {
    const el = this.renderer.domElement;
    this._kd = e => {
      if (!this.running) return;
      const k = e.key.toLowerCase();
      if (k === 'escape') { e.preventDefault(); ArcUI.togglePause(); return; }
      if (this.paused || ArcUI.modalOpen()) return;
      this.keys[k] = true;
      const mk = this.moveKey(e);
      if (mk) this.keys[mk] = true;
      if (/^[1-7]$/.test(k)) { this.toggleSel(Number(k) - 1); e.preventDefault(); }
      else if (k === ' ' || k === 'enter') { this.cast(); e.preventDefault(); }
      else if (k === 'x' || k === 'q') { this.sel = []; ArcUI.refreshHand(); }
      else if (k === 'r' && this.stat('Free_Reroll')) this.reroll();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    };
    /* 放開:用 e.code 認方向鍵(3.14.0)。注音輸入法開著、或按著 Shift 時,
       放開那一下的 e.key 可能是 'Process' 或大寫,舊寫法放不掉 → 角色一直往牆走,
       按反方向只會互相抵消,看起來就是「卡在邊界動不了」。 */
    this._ku = e => {
      const k = (e.key || '').toLowerCase();
      this.keys[k] = false;
      const mk = this.moveKey(e);
      if (mk) this.keys[mk] = false;
      if (k === 'process' || k === 'unidentified' || k === 'shift') this.clearMoveKeys();
    };
    this._blur = () => { this.keys = {}; this.joy = null; };
    this._vis = () => { if (document.hidden) { this.keys = {}; this.joy = null; } };
    /* 3.15.0 起沒有滑鼠戰術:滑鼠只用來點牌、點發動(那些是 HTML 按鈕)。
       手機平板的搖桿與放招鈕在 ArcUI(05-ui.js),這裡只讀 this.joy / this._touchAim。 */
    this._ctx = e => e.preventDefault();
    this._rs = () => this.resize();
    window.addEventListener('keydown', this._kd);
    window.addEventListener('keyup', this._ku);
    window.addEventListener('blur', this._blur);
    document.addEventListener('visibilitychange', this._vis);
    window.addEventListener('resize', this._rs);
    /* 3.18.2 轉向:iOS 轉向時大小晚一點才定,ArcViewport 會多量幾次;畫布的框本身用 ResizeObserver 盯著 */
    if (typeof ArcViewport !== 'undefined') this._vpOff = ArcViewport.on(this._rs);
    try {
      if (typeof ResizeObserver !== 'undefined' && this.host) {
        this._ro = new ResizeObserver(this._rs);
        this._ro.observe(this.host);
      }
    } catch (e) { this._ro = null; }
    el.addEventListener('contextmenu', this._ctx);
  },

  unwire() {
    window.removeEventListener('keydown', this._kd);
    window.removeEventListener('keyup', this._ku);
    window.removeEventListener('blur', this._blur);
    if (this._vis) document.removeEventListener('visibilitychange', this._vis);
    window.removeEventListener('resize', this._rs);
    if (this._vpOff) { this._vpOff(); this._vpOff = null; }
    if (this._ro) { try { this._ro.disconnect(); } catch (e) { /* 沒關係 */ } this._ro = null; }
    if (this.renderer) this.renderer.domElement.removeEventListener('contextmenu', this._ctx);
    this.keys = {};
    this.joy = null;
    this._touchAim = null;
  },

  /* 方向鍵看實體按鍵位置(e.code),不看打出來的字:輸入法、大小寫都不影響 */
  MOVE_CODES: { KeyW: 'w', KeyA: 'a', KeyS: 's', KeyD: 'd',
                ArrowUp: 'arrowup', ArrowDown: 'arrowdown', ArrowLeft: 'arrowleft', ArrowRight: 'arrowright' },
  moveKey(e) { return (e && e.code && this.MOVE_CODES[e.code]) || null; },
  clearMoveKeys() { Object.values(this.MOVE_CODES).forEach(k => { this.keys[k] = false; }); },


  resize() {
    if (!this.renderer || !this.host) return;
    const w = this.host.clientWidth || window.innerWidth, h = this.host.clientHeight || window.innerHeight;
    if (!w || !h) return;
    /* 只改畫布的解析度,不把寬高寫死在 style 上:框的大小交給 CSS(.arc-canvas 100%),
       轉向的那一瞬間畫布就跟著框走,不會停在轉之前的寬高(3.18.2)。
       renderer 跟大廳共用,大廳那邊也是這樣做。 */
    this.renderer.setSize(w, h, false);
    const cs = this.renderer.domElement.style;
    if (cs) { cs.width = ''; cs.height = ''; }
    this.camera.aspect = w / h;
    /* 窄螢幕把鏡頭拉高一點,左右兩邊才看得到 */
    this._camK = Math.max(1, 1.55 / Math.max(0.6, w / h));
    /* 3.88.0:遠處變暗的距離跟著鏡頭拉遠。以前沒跟,手機直拿時整間房都在「遠處」,幾乎全黑 */
    if (this.scene && this.scene.fog) { this.scene.fog.near = 22 * this._camK; this.scene.fog.far = 42 * this._camK; }
    this.camera.updateProjectionMatrix();
  },

  /* ---------- 手牌 ---------- */
  toggleSel(i) {
    const h = this.hand[i];
    if (!h || !h.id) return;
    const at = this.sel.indexOf(i);
    if (at >= 0) this.sel.splice(at, 1);
    else if (this.sel.length < 3) this.sel.push(i);
    ArcUI.refreshHand();
  },

  /* 選了哪幾張 → 能發動什麼。回傳 { ok, kind:'single'|'combo', def, why } */
  recipe() {
    const ids = this.sel.map(i => this.hand[i] && this.hand[i].id).filter(Boolean);
    if (!ids.length) return { ok: false, why: '' };
    if (ids.length === 1) return { ok: true, kind: 'single', def: this.card(ids[0]) };
    const c = arcFindCombo(this.opt.school, ids);
    if (!c) return { ok: false, why: '沒有這個組合,取消到剩一張就能單獨發動' };
    if (c.ult && this.p.energy < this.ultCost()) {
      return { ok: false, kind: 'combo', def: c, why: `大招需要 ${this.ultCost()} 能量` };
    }
    return { ok: true, kind: 'combo', def: c };
  },

  card(id) { return this.S.cards.find(r => r.id === id); },

  /* 施法的方向:
     手機平板按住放招鈕往外拖 → 拖的方向(ArcUI 設的 _touchAim)
     鍵盤動作、手機平板點一下 → 自動吸附 Auto_Aim_Radius 內最近的怪(八方向打不到斜角的問題),沒有就面向
     其他值(只有測試用的 'face')→ 角色面朝的方向 */
  aim() {
    if (this._touchAim != null) return this._touchAim;
    if (this.opt.control !== 'face') {
      const t = this.nearest(this.p.x, this.p.z, this.stat('Auto_Aim_Radius'));
      if (t) return Math.atan2(t.x - this.p.x, t.z - this.p.z);
    }
    return this.p.face;
  },

  cast() {
    if (this.phase === 'intro' || this.phase === 'dead' || this.phase === 'pick' || this.phase === 'done' || ArcUI.modalOpen()) return;
    const rc = this.recipe();
    if (!rc.ok) { if (rc.why) ArcUI.toast(rc.why); return; }
    const aim = this.aim();
    this.p.face = aim;
    const used = this.sel.slice();
    const ctx = { aim, kind: rc.kind, def: rc.def, cards: used.map(i => this.hand[i].id) };
    used.forEach(i => {
      this.discard.push(this.hand[i].id);
      this.hand[i] = { id: null, t: this.stat('Draw_Delay') };
    });
    this.sel = [];
    this._orbX = new Set();
    if (rc.kind === 'combo' && rc.def.ult) {
      this.p.energy -= this.ultCost();
      this.run.ults++;
      /* 天賦「時之長息」:子彈時間更長;「餘威」:放完無敵;「大招迴響」:3 秒內擊殺返還能量 */
      this.bulletTime(1.1 + this.stat('T_UltTime'));
      if (this.stat('T_UltInvuln')) this.p.invuln = Math.max(this.p.invuln || 0, this.stat('T_UltInvuln'));
      if (this.stat('T_UltRefund')) this._ultEcho = { until: this.time + 3, got: 0 };
    }
    if (rc.kind === 'combo' && !this.run.combos[rc.def.id]) {
      this.run.combos[rc.def.id] = 1;
      this.run.combosSeen = Object.keys(this.run.combos).length;
    }
    /* 女祭司:接下來 3 次技能的彈幕穿透 */
    this._pierceCast = this.p.pierceN > 0;
    if (this._pierceCast && --this.p.pierceN <= 0) { this.p.buffs = this.p.buffs.filter(b => b.id !== 'priestess'); ArcUI.refresh(); }
    this._castCtx = ctx;
    /* 煉金術「錫盾」:下一招範圍 +30% */
    if (this._tinBoost && rc.def.fx !== 'alTin') {
      this._tinBoost = false;
      this.p.buffs = this.p.buffs.filter(b => b.id !== 'tin');
      this.addBoost({ range: 1.3 });
    }
    this.emit('preCast', ctx);
    if (typeof ArcVfx !== 'undefined' && ArcVfx.P) ArcVfx.castMark(this, ctx);
    this.castFx(rc.def.fx, ctx);
    this._castCtx = null;
    this._pierceCast = false;
    this.emit('onCast', ctx);
    ArcUI.castName(rc.def, rc.kind);
    ArcUI.refreshHand();
  },

  castFx(fx, ctx) {
    const f = ArcFx[fx];
    /* 特效:先記下這一招之前有幾顆子彈、幾個地形,做完之後把「這一招新生的」
       交給 ArcVfxSkill[fx] 加上專屬的樣子(只是畫面,不碰判定) */
    const V = typeof ArcVfx !== 'undefined' && ArcVfx.P;
    const mark = V ? { b: this.bullets.length, z: this.zones.length, f: this.fx.length, d: this.decoys.length,
                       from: { x: this.p.x, z: this.p.z } } : null;
    /* 特效的「這一招」記號:這一招生出來的子彈、地形、延遲動作都記著 fx,
       之後命中、爆炸時特效才知道該用哪一招的樣子(只影響畫面) */
    const prevCx = V ? ArcVfx._cur : null, later0 = V ? new Set(this.later) : null;
    const vk = V && ArcVfx.keyOf && ctx && ctx.def ? (ArcVfx.keyOf(ctx.def) || fx) : fx;
    if (V) ArcVfx._cur = vk;
    try {
      if (f) f(this, ctx);
      const sk = V && typeof ArcVfxSkill !== 'undefined' && (ArcVfxSkill[vk] || ArcVfxSkill[fx]);
      if (sk) {
        try {
          sk(this, ctx, { bullets: this.bullets.slice(mark.b), zones: this.zones.slice(mark.z),
                          fx: this.fx.slice(mark.f), decoys: this.decoys.slice(mark.d), from: mark.from });
        } catch (err) { console.warn('vfx', vk, err); }
      }
      if (V) {
        this.later.forEach(l => { if (!later0.has(l) && l.cx == null) l.cx = vk; });
        if (this.p.dash && this.p.dash.cx == null) this.p.dash.cx = vk;
      }
    } finally { if (V) ArcVfx._cur = prevCx; }
  },

  /* 在某一招的特效記號下做事(只影響畫面挑哪一種樣子)。
     ent 有 ccx(哪一張牌放出來的,03b-combat 的出手記錄)的話,
     這段時間的傷害也算回那一招,不會算到之後才出的牌上 */
  vcx(cx, fn, ent) {
    if (ent && ent.ccx) return this.inCast(ent.ccx, () => this.vcx(cx, fn));
    if (cx == null || typeof ArcVfx === 'undefined') return fn();
    const prev = ArcVfx._cur;
    ArcVfx._cur = cx;
    try { return fn(); } finally { ArcVfx._cur = prev; }
  },

  /* 把「現在是哪一招」暫時換成 cc:地形、子彈、延遲動作是哪一招放的,
     它們打出來的傷害(韌性、煉金疊層、塔羅分段)就算哪一招。
     這段時間裡新生出來的東西也記成同一招 */
  inCast(cc, fn) {
    const prev = this._cx, live = this._cxLive, n0 = this.later.length;
    this._cx = cc; this._cxLive = true;
    try { return fn(); } finally {
      /* 裡面又出了一張新牌的話,保留新的那一招 */
      if (this._cx === cc) this._cx = prev;
      this._cxLive = live;
      for (let k = n0; k < this.later.length; k++) if (!this.later[k].ccx) this.later[k].ccx = cc;
    }
  },
  /* 現在出手中(或在某一招的東西裡面)就回傳那一招,新生的東西記著它 */
  liveCast() { return this._cxLive ? this._cx || null : null; },

  tickHand(dt) {
    let changed = false;
    while (this.hand.length < this.stat('Hand_Capacity')) { this.hand.push({ id: null, t: 0.3 }); changed = true; }
    this.hand.forEach(h => {
      if (h.id) return;
      h.t -= dt;
      if (h.t <= 0) { h.id = this.drawCard(); changed = true; }
    });
    if (changed) ArcUI.refreshHand();
  },

  /* ---------- 每一幀 ---------- */
  update(dt) {
    this.time += dt;
    if (this.bt > 0) {
      this.bt -= dt;
      this.timeScale = 1 - Math.max(this.btK || 0, this.stat('Time_Stop_Intensity'));
      if (this.bt <= 0) { this.timeScale = 1; this.btK = 0; }
    }
    const edt = dt * this.timeScale;          // 敵人與敵方子彈用的時間
    for (let i = this.later.length - 1; i >= 0; i--) {
      const l = this.later[i];
      if (!l) continue;   // 換房間時 clearArena 會把 later 整個換掉
      l.t -= dt;
      if (l.t <= 0) {
        this.later.splice(i, 1);
        const prevR = this._relicNow, n0 = this.later.length;
        if (l.relic) this._relicNow = l.relic;
        try {
          if (l.cx == null && !l.ccx) l.fn();
          else {
            this.vcx(l.cx, l.fn, l);
            for (let k = n0; k < this.later.length; k++) if (this.later[k].cx == null) this.later[k].cx = l.cx;
          }
        } finally {
          this._relicNow = prevR;
          if (l.relic) for (let k = n0; k < this.later.length; k++) if (this.later[k] && !this.later[k].relic) this.later[k].relic = l.relic;
        }
      }
    }
    if (this.phase === 'intro') {
      this.phaseT -= dt;
      if (this.phaseT <= 0) this.nextStep();
    }
    if (this.phase !== 'dead') {
      this.updatePlayer(dt);
      this.tickHand(dt);
    }
    this.updateEnemies(edt);
    this.updateHazards(edt);
    if (this.foeFx && this.foeFx.length) this.updateFoeFx(edt);
    if (this.fmod && this.fmod.ally && this.phase === 'fight') this.updateAlly(dt);
    this.updateBullets(dt, edt);
    this.updateZones(dt);
    this.updatePickups(dt);
    this.updateFx(dt);
    if (typeof ArcVfx !== 'undefined') ArcVfx.update(dt);
    this.updateDecoys(dt);
    this.updateOrbit(dt);
    this.emit('tick', dt);
    /* 探索:貼到開著的門就換房間 */
    if (this.phase === 'explore') this.checkDoors();
    if (this.trial && this.updateTrial) this.updateTrial(dt);
    /* 這一波打完了 → 下一步 */
    if (this.phase === 'fight' && this.enemies.length === 0) {
      this.phase = 'gap';
      this.later.push({ t: 0.8, fn: () => this.nextStep() });
    }
    if (this.p.gold > this.run.maxGold) this.run.maxGold = this.p.gold;
    ArcUI.tick(dt);
  },

  updatePlayer(dt) {
    const p = this.p;
    p.iframe = Math.max(0, p.iframe - dt);
    p.invuln = Math.max(0, p.invuln - dt);
    for (let i = p.buffs.length - 1; i >= 0; i--) {
      const b = p.buffs[i];
      b.t -= dt;
      if (b.tick) { if (b.cx == null && !b.ccx) b.tick(dt); else this.vcx(b.cx, () => b.tick(dt), b); }
      if (b.t <= 0) { p.buffs.splice(i, 1); if (b.end) b.end(); ArcUI.refresh(); }
    }
    if (p.slow.t > 0) p.slow.t -= dt;
    if (p.stealth > 0) p.stealth -= dt;
    if (p.dash) { this.updateDash(dt); return; }
    if (p.buffs.some(b => b.root)) { p.moving = false; p.moveTarget = null; return; }
    let dx = 0, dz = 0;
    const k = this.keys;
    if (k.w || k.arrowup) dz -= 1;
    if (k.s || k.arrowdown) dz += 1;
    if (k.a || k.arrowleft) dx -= 1;
    if (k.d || k.arrowright) dx += 1;
    /* 手機平板的搖桿(ArcUI 設):畫面往上 = -z、往右 = +x(鏡頭從 +z 那邊斜看下來);推不到兩成當作沒推 */
    const j = this.joy;
    if (j && Math.hypot(j.x, j.y) > 0.2) { dx += j.x; dz += j.y; }
    const len = Math.hypot(dx, dz);
    p.moving = len > 0.01;
    if (p.moving) {
      let sp = this.stat('Move_Speed') * (1 + this.speedBuff());
      if (p.slow.t > 0) sp *= 1 - p.slow.p;
      const step = sp * dt;
      this.moveCircle(p, dx / len * step, dz / len * step);
      p.face = this.turnTo(p.face, Math.atan2(dx, dz), dt * 14);
      p.still = 0;
      p.movedFor = (p.movedFor || 0) + dt;
    } else {
      p.still += dt;
      p.movedFor = 0;
    }
  },

  speedBuff() {
    return this.p.buffs.reduce((a, b) => a + (b.speed || 0), 0);
  },

  turnTo(a, b, k) {
    let d = b - a;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    return a + d * Math.min(1, k);
  },

  /* 圓形在場地裡移動:撞牆、撞柱子就沿著滑過去 */
  moveCircle(o, dx, dz) {
    if (!isFinite(o.x) || !isFinite(o.z)) { o.x = 0; o.z = 0; }   // 壞掉的座標拉回中間,不要整局卡死
    o.x += dx; o.z += dz;
    const clamp = () => {
      o.x = Math.max(-this.W + o.r, Math.min(this.W - o.r, o.x));
      o.z = Math.max(-this.H + o.r, Math.min(this.H - o.r, o.z));
    };
    clamp();
    /* 被推出柱子之後再夾一次牆:以前先夾牆再推柱子,靠牆的柱子會把人推到牆外,
       下一格又被夾回柱子裡,來回拉扯就卡住。剛好站在柱子正中間(讀檔回到有擺設的房間)也要推得出來。 */
    (this.pillars || []).forEach(pl => {
      let ddx = o.x - pl.x, ddz = o.z - pl.z, d = Math.hypot(ddx, ddz);
      const min = pl.r + o.r;
      if (d >= min) return;
      if (d <= 1e-4) { ddx = 0; ddz = 1; d = 1; }
      o.x = pl.x + ddx / d * min; o.z = pl.z + ddz / d * min;
    });
    clamp();
  },

  blocked(x, z, r) {
    if (Math.abs(x) > this.W - r || Math.abs(z) > this.H - r) return true;
    return (this.pillars || []).some(pl => Math.hypot(x - pl.x, z - pl.z) < pl.r + r);
  },

  /* ---------- 衝撞 / 瞬移 ---------- */
  dash(ang, dist, speed, o) {
    this.p.dash = Object.assign({ ang, left: dist, speed, hit: new Set(), cx: typeof ArcVfx !== 'undefined' ? ArcVfx._cur : null,
                                  ccx: this.liveCast() }, o || {});
    this.emitCard('onDash', { x: this.p.x, z: this.p.z, ang, dist });
    this.p.face = ang;
    this.p.moveTarget = null;
  },

  updateDash(dt) {
    return this.vcx(this.p.dash && this.p.dash.cx, () => this._updateDash(dt), this.p.dash);
  },
  _updateDash(dt) {
    const p = this.p, d = p.dash;
    const step = Math.min(d.left, d.speed * dt);
    const ox = p.x, oz = p.z;
    this.moveCircle(p, Math.sin(d.ang) * step, Math.cos(d.ang) * step);
    const moved = Math.hypot(p.x - ox, p.z - oz);
    d.left -= step;
    p.iframe = Math.max(p.iframe, 0.1);
    if (d.dmg) {
      this.enemies.forEach(e => {
        if (e.spawn > 0 || d.hit.has(e)) return;
        if (Math.hypot(e.x - p.x, e.z - p.z) < e.r + p.r + 0.3) {
          d.hit.add(e);
          /* 天賦「衝鋒陷陣」:衝撞類傷害 +15%,穿身突刺也會擊退 */
          this.damage(e, d.dmg * (1 + this.stat('T_DashDmg')), { elem: d.elem || 'phys', src: 'card', card: d.card });
          if (d.onHit) d.onHit(e);
          if (!d.pass || this.stat('T_DashKnock')) this.knock(e, d.ang, 1.2);   // 穿身突刺(v3.0):直接穿過去,不把怪撞開
        }
      });
    }
    if (d.trail && (d._tt = (d._tt || 0) - dt) <= 0) { d._tt = 0.08; d.trail(p.x, p.z); }
    /* 躍起砸地(v3.0):照衝了多遠畫一道拋物線,主角離地 */
    if (d.leap) { d.len0 = d.len0 || d.left + step; p.lift = Math.sin(Math.PI * Math.min(1, 1 - d.left / d.len0)) * d.leap; }
    if (d.left <= 0 || moved < step * 0.3) {
      const end = d.end;
      p.dash = null;
      p.lift = 0;
      if (end) end();
      /* 天賦「衝鋒陷陣 II」:衝撞類技能結束時,落點震一圈 */
      const wv = this.stat('T_DashWave');
      if (wv && (d.dmg || d.leap) && this.phase !== 'dead') {
        this.shock(p.x, p.z, 2.2, 0xffc070);
        this.enemies.slice().forEach(e => {
          if (e.spawn > 0 || e.hp <= 0 || Math.hypot(e.x - p.x, e.z - p.z) > 2.2 + e.r) return;
          this.damage(e, wv, { elem: 'phys', src: 'talent', noCrit: true });
          if (e.hp > 0 && this.enemies.includes(e)) this.knock(e, Math.atan2(e.x - p.x, e.z - p.z), 1);
        });
      }
    }
  },

  /* ---------- 敵人 ---------- */
  updateEnemies(dt) {
    const p = this.p;
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (!e) continue;
      if (e.spawn > 0) {
        e.spawn -= dt;
        if (e.spawn <= 0) { e.mesh.visible = true; this.removeMesh(e.tele); e.tele = null; this.puff(e.x, e.z, e.def.color, e.r * 2); }
        continue;
      }
      e.t += dt;
      const st = e.st;
      Object.keys(st).forEach(k => { if (st[k] && st[k].t > 0) st[k].t -= dt; });
      const frozen = (st.freeze && st.freeze.t > 0) || (st.stun && st.stun.t > 0);
      if (e.knock) {
        this.moveCircle(e, e.knock.x * dt, e.knock.z * dt);
        e.knock.x *= Math.pow(0.02, dt); e.knock.z *= Math.pow(0.02, dt);
        if (Math.hypot(e.knock.x, e.knock.z) < 0.3) e.knock = null;
      }
      /* 被環繞物推開的那一下會停住腳步(stun),不然怪邊被推邊往前走,推開等於沒推 */
      if (!frozen && !(e.knock && e.knock.stun)) {
        if (e.boss) this.bossAI(e, dt); else this.enemyAI(e, dt);
      }
      if (this.enemies[i] !== e) continue;     // 自爆了,或被遺物反擊打死(Boss 死會清場)
      /* 怪物之間互相推開,不要疊成一坨 */
      for (let j = i - 1; j >= 0; j--) {
        const o = this.enemies[j];
        if (!o || o.spawn > 0) continue;
        const dx = e.x - o.x, dz = e.z - o.z, d = Math.hypot(dx, dz), min = e.r + o.r;
        if (d < min && d > 1e-4) {
          const push = (min - d) / 2;
          if (!e.boss) this.moveCircle(e, dx / d * push, dz / d * push);
          if (!o.boss) this.moveCircle(o, -dx / d * push, -dz / d * push);
        }
      }
      /* 碰到主角:接觸傷害 */
      if (!frozen && !(st.charm && st.charm.t > 0) && !(st.turn && st.turn.t > 0) && e.ai !== 'none'
          && !(this.p.stealth > 0 && !e.boss)
          && Math.hypot(e.x - p.x, e.z - p.z) < e.r + p.r && (e.hitCd || 0) <= 0 && e.type !== 'bomber') {
        e.hitCd = 0.9;
        if (this.missRoll()) { this.puff(p.x, p.z, 0xc0c8ff, 0.6); }
        else this.hurt(e.dmg * this.weak(e), { from: e });
        if (this.enemies[i] !== e) continue;
      }
      if (e.hitCd > 0) e.hitCd -= dt;
      this.poseEnemy(e, frozen);
    }
  },

  /* 月亮:怪物命中率 -50% */
  missRoll() {
    const m = this.p.buffs.some(b => b.miss) && this.rand() < 0.5;
    if (m) this.emit('onDodge');
    return m;
  },

  weak(e) { return e.st.weaken && e.st.weaken.t > 0 ? 1 - e.st.weaken.p : 1; },
  slowK(e) {
    let k = 1;
    if (e.st.slow && e.st.slow.t > 0) k *= 1 - e.st.slow.p;
    return k;
  },

  /* 怪物要追誰:有分身就先追分身 */
  targetOf(e) {
    const d = this.decoys.find(x => x.hp > 0);
    return d || this.p;
  },

  enemyAI(e, dt) {
    const def = e.def, st = e.st;
    if (st.charm && st.charm.t > 0) { e.vx = e.vz = 0; return; }    // 發呆
    /* 倒戈(戀人):去打最近的同伴 */
    if (st.turn && st.turn.t > 0) {
      const o = this.nearest(e.x, e.z, 10, x => x !== e && !(x.st.turn && x.st.turn.t > 0));
      if (!o) return;
      const ddx = o.x - e.x, ddz = o.z - e.z, dd = Math.hypot(ddx, ddz) || 1;
      if (dd > e.r + o.r + 0.1) { this.moveCircle(e, ddx / dd * e.speed * 1.2 * dt, ddz / dd * e.speed * 1.2 * dt); e.face = Math.atan2(ddx, ddz); }
      else if ((e.turnCd = (e.turnCd || 0) - dt) <= 0) {
        e.turnCd = 0.7;
        const hit = () => this.damage(o, Math.max(8, e.dmg * 1.5), { elem: 'true', src: 'card', card: 'lovers', noCrit: true });
        if (st.turn.ccx) this.inCast(st.turn.ccx, hit); else hit();
        this.puff(o.x, o.z, 0xffa0d0, 0.8);
      }
      return;
    }
    /* 隱身(隱士):小怪看不到主角,原地東張西望 */
    if (this.p.stealth > 0 && !this.decoys.some(x => x.hp > 0)) { e.windup = false; return; }
    const blind = st.blind && st.blind.t > 0;
    const tg = this.targetOf(e);
    const dx = tg.x - e.x, dz = tg.z - e.z, d = Math.hypot(dx, dz) || 1;
    const sp = e.speed * this.slowK(e);
    const go = (sx, sz, k) => {
      this.moveCircle(e, sx * sp * k * dt, sz * sp * k * dt);
      e.face = Math.atan2(sx, sz);
    };
    e.cd -= dt;
    switch (def.ai) {
      case 'chase':
        go(dx / d, dz / d, 1);
        /* 精英霧魂:每 3 秒往主角撲一小段(最多約 3 格)。
           以前寫成 knock(朝主角的角度, -8):方向反了、力道又是卡牌擊退的好幾倍,
           變成每 3 秒往後「瞬移」十幾格,還會觸發玩家擊退才有的效果 */
        if (e.elite && e.cd <= 0 && d < 6 && d > 1.5 && !blind) {
          e.cd = 3;
          const v = Math.min(d - 1, 3) * 3.9;   // 撲的距離約 v / 3.9(跟擊退一樣的減速)
          e.knock = { x: dx / d * v, z: dz / d * v };
          this.puff(e.x, e.z, def.color, 0.8);
        }
        break;
      case 'shoot':
      case 'cast': {
        const want = def.range * 0.7;
        if (d > def.range) go(dx / d, dz / d, 1);
        else if (d < want * 0.6) go(-dx / d, -dz / d, 0.8);
        else go(-dz / d, dx / d, 0.35 * (e.strafe || (e.strafe = this.rand() < 0.5 ? 1 : -1)));
        e.face = Math.atan2(dx, dz);
        if (e.cd <= 0.45 && !e.windup && !blind && d < def.range + 2) { e.windup = true; }
        if (e.cd <= 0 && !blind) {
          e.windup = false;
          e.cd = def.fire * (0.85 + this.rand() * 0.3);
          const b = def.bullet, a0 = Math.atan2(dx, dz);
          const n = (b.n || 1) + (e.elite ? 2 : 0), spread = b.spread || (e.elite ? 0.5 : 0);
          for (let k = 0; k < n; k++) {
            const a = n === 1 ? a0 : a0 - spread / 2 + spread * k / (n - 1);
            this.enemyShot(e.x, e.z, a, b.speed, b.dmg * this.scale(this.floor).dmg * this.weak(e),
                           b.color || (def.ai === 'cast' ? 0x5ad0b0 : 0xff8866),
                           Object.assign({ kind: b.kind || 'orb', reach: def.range + 4 }, def.ai === 'cast' ? { slow: 0.3 } : null));
          }
        }
        break;
      }
      case 'charge':
        if (e.charging) {
          e.charging.t -= dt;
          this.moveCircle(e, Math.sin(e.charging.a) * 11 * dt, Math.cos(e.charging.a) * 11 * dt);
          if (e.charging.t <= 0) { e.charging = null; e.cd = 2.6 + this.rand(); }
        } else if (e.winding) {
          e.winding -= dt;
          if (e.winding <= 0) {
            e.winding = 0;
            e.charging = { a: e.face, t: 0.55 };
            this.removeMesh(e.lineMark); e.lineMark = null;
          }
        } else if (e.cd <= 0 && d < 7 && !blind) {
          e.winding = 0.75;
          e.face = Math.atan2(dx, dz);
          e.lineMark = this.lineMark(e.x, e.z, e.face, 6.5, e.r * 1.6, 0xff5a6a, 0.75);
        } else go(dx / d, dz / d, 1);
        break;
      case 'zigzag': {
        /* 霜翼蝠:左右擺盪著衝過來,撞到會讓主角變慢 */
        const sw = Math.sin(e.t * 6 + (e.seed || (e.seed = this.rand() * 6))) * 0.9;
        go(dx / d - dz / d * sw, dz / d + dx / d * sw, 1);
        if (d < e.r + this.p.r + 0.1 && !e.chill) { e.chill = 1; this.p.slow = { p: 0.3, t: 1.2 }; }
        if (d > 2) e.chill = 0;
        break;
      }
      case 'trail':
        /* 熔岩蛞蝓:慢慢追,沿路留下會燙人的岩漿 */
        go(dx / d, dz / d, 1);
        if (e.cd <= 0) { e.cd = 0.8; this.hazard(e.x, e.z, 0.7, 3, e.dmg * 0.6 * this.weak(e), 0xff6a2a); }
        break;
      case 'blink':
        /* 影刺客:先在主角旁邊畫圈,0.7 秒後瞬移過去砍一刀 */
        if (e.blinkTo) {
          e.blinkTo.t -= dt;
          if (e.blinkTo.t <= 0) {
            this.puff(e.x, e.z, 0x5a3a8a, 1.2);
            e.x = e.blinkTo.x; e.z = e.blinkTo.z;
            this.removeMesh(e.blinkTo.mark);
            this.boom(e.x, e.z, 1.3, e.dmg * this.weak(e), 0x8a5ad0);
            e.blinkTo = null; e.cd = 3 + this.rand();
          }
        } else if (e.cd <= 0 && !blind && d < 10) {
          const a = this.rand() * Math.PI * 2;
          const x = Math.max(-this.W + 1, Math.min(this.W - 1, tg.x + Math.sin(a) * 1.2));
          const z = Math.max(-this.H + 1, Math.min(this.H - 1, tg.z + Math.cos(a) * 1.2));
          e.blinkTo = { x, z, t: 0.7, mark: this.ringMark(x, z, 1.3, 0x8a5ad0, 0.7) };
        } else go(dx / d, dz / d, 0.7);
        break;
      case 'bubble': {
        /* 泡泡水母(41 層起):慢慢飄過來,每 3 秒朝主角吐 3 顆又大又慢的泡泡(飄 4 秒),碰到緩速 */
        const sw = Math.sin(e.t * 1.7 + (e.seed || (e.seed = this.rand() * 6))) * 0.6;
        if (d > 3) go(dx / d - dz / d * sw, dz / d + dx / d * sw, 1); else go(-dz / d, dx / d, 0.5);
        if (e.cd <= 0.45 && !e.windup && !blind && d < 12) e.windup = true;
        if (e.cd <= 0 && !blind && d < 12) {
          e.windup = false;
          e.cd = def.fire * (0.85 + this.rand() * 0.3);
          const b = def.bullet, a0 = Math.atan2(dx, dz), n = b.n + (e.elite ? 2 : 0), sp2 = b.spread + (e.elite ? 0.3 : 0);
          for (let k = 0; k < n; k++) {
            this.enemyShot(e.x, e.z, a0 - sp2 / 2 + sp2 * k / (n - 1), b.speed, b.dmg * this.scale(this.floor).dmg * this.weak(e), b.color,
                           { kind: 'bubble', r: 0.42, reach: b.speed * 4, slow: 0.2 });
          }
        }
        break;
      }
      case 'shell': {
        /* 螺殼鐵蟹(精英限定):每 6 秒縮進殼 1.5 秒(受傷 −80%),出殼時噴一圈水彈;縮殼時被擊破會被打出殼 */
        if (e.shellT > 0) {
          e.shellT -= dt;
          if (e.shellT <= 0) {
            e.shellT = 0;
            this.removeMesh(e.shellMark); e.shellMark = null;
            const S2 = this.scale(this.floor).dmg * this.weak(e);
            for (let k = 0; k < 10; k++) this.enemyShot(e.x, e.z, k / 10 * Math.PI * 2 + e.t, 5, 7 * S2, 0x8fe8ff, { kind: 'orb', reach: 9 });
            e.cd = 6 + this.rand();
          }
          break;
        }
        go(dx / d, dz / d, 1);
        if (e.cd <= 0 && d < 9 && !blind) {
          e.shellT = 1.5;
          e.shellMark = this.ringMark(e.x, e.z, e.r * 1.35, 0x9fe8ff, 1.5);
        }
        break;
      }
      case 'march': {
        /* 發條兵(51 層起):走 1 秒、停 0.6 秒,停下時對準主角射一發軟木塞;每 6 秒停下來上發條 1.5 秒(受傷 +50%) */
        e.wind = (e.wind == null ? 4 + this.rand() * 2 : e.wind) - dt;
        if (e.windT > 0) { e.windT -= dt; e.winding = e.windT > 0 ? e.windT : 0; break; }
        if (e.wind <= 0) { e.wind = 6; e.windT = 1.5; e.winding = 1.5; break; }
        e.mt = (e.mt == null ? this.rand() : e.mt) - dt;
        if (e.mt > 0 && !e.halt) { go(dx / d, dz / d, d > 4 ? 1 : 0.3); break; }
        if (!e.halt) {
          e.halt = 0.6;
          e.face = Math.atan2(dx, dz);
          if (!blind && d < def.range) {
            const b = def.bullet;
            this.enemyShot(e.x, e.z, e.face, b.speed, b.dmg * this.scale(this.floor).dmg * this.weak(e), b.color, { kind: 'cork', reach: def.range + 4 });
            if (e.elite) [-0.25, 0.25].forEach(o2 => this.enemyShot(e.x, e.z, e.face + o2, b.speed, b.dmg * this.scale(this.floor).dmg * this.weak(e), b.color, { kind: 'cork', reach: def.range + 4 }));
          }
        }
        e.halt -= dt;
        if (e.halt <= 0) { e.halt = 0; e.mt = 1; }
        break;
      }
      case 'turret': {
        /* 齒輪砲蛛(精英限定):走到 6~8 格停下架砲,3 秒內砲塔轉一圈、四個方向連射;架砲時不能動、受傷 +30% */
        if (e.plant) {
          const P = e.plant;
          if (P.pre > 0) { P.pre -= dt; break; }
          P.t -= dt;
          P.a += dt * Math.PI * 2 / 3;
          if ((P.f -= dt) <= 0) {
            P.f = 0.3;
            const b = def.bullet;
            for (let k = 0; k < 4; k++) this.enemyShot(e.x, e.z, P.a + k * Math.PI / 2, b.speed, b.dmg * this.scale(this.floor).dmg * this.weak(e), b.color, { kind: 'gear', reach: 11 });
          }
          e.face = P.a;
          if (P.t <= 0) { this.removeMesh(P.mark); e.plant = null; e.cd = 3 + this.rand() * 1.5; }
          break;
        }
        if (d > 8) go(dx / d, dz / d, 1);
        else if (d < 5) go(-dx / d, -dz / d, 0.8);
        else go(-dz / d, dx / d, 0.4 * (e.strafe || (e.strafe = this.rand() < 0.5 ? 1 : -1)));
        e.face = Math.atan2(dx, dz);
        if (e.cd <= 0 && d <= 9.5 && !blind) {
          e.plant = { t: 3, pre: 0.5, a: Math.atan2(dx, dz), f: 0, mark: this.ringMark(e.x, e.z, e.r * 1.6, 0xffd070, 3.5) };
        }
        break;
      }
      case 'hop': {
        /* 孢子蟾蜍(61 層起):每 2.5 秒朝主角跳一次,落點先畫圈 0.6 秒(半徑 1.4),落地留 3 秒毒水窪 */
        if (e.jump) {
          const J = e.jump;
          J.t -= dt;
          const k = Math.min(1, 1 - J.t / J.T);
          e.x = J.sx + (J.tx - J.sx) * k; e.z = J.sz + (J.tz - J.sz) * k;
          e.hop = Math.sin(k * Math.PI) * 1.4;
          if (J.t <= 0) {
            e.jump = null; e.hop = 0;
            this.removeMesh(J.mark);
            this.shock(J.tx, J.tz, 1.4, 0xb07ad0);
            if (Math.hypot(this.p.x - J.tx, this.p.z - J.tz) < 1.4 + this.p.r) this.hurt(e.dmg * this.weak(e), { from: e });
            this.hazard(J.tx, J.tz, 1.0, 3, 4 * this.scale(this.floor).dmg * this.weak(e), 0x9a5ad0, 'poison');
            e.cd = 2.5 * (0.85 + this.rand() * 0.3);
          }
          break;
        }
        if (e.cd <= 0 && d < 10 && !blind) {
          let tx = tg.x, tz = tg.z;
          if (this.blocked(tx, tz, e.r)) { tx = e.x + dx / d * Math.min(d, 4); tz = e.z + dz / d * Math.min(d, 4); }
          e.face = Math.atan2(dx, dz);
          e.jump = { t: 0.6, T: 0.6, sx: e.x, sz: e.z, tx, tz, mark: this.ringMark(tx, tz, 1.4, 0xff5a6a, 0.6) };
        } else go(dx / d, dz / d, 0.4);
        break;
      }
      case 'burrow': {
        /* 紫藤食人花(精英限定):鑽進地下 1 秒(打不到),從主角附近冒出來咬(圈 1.3),再原地 2 秒吐扇形種子 */
        e.face = Math.atan2(dx, dz);
        if (e.popBite) {
          e.popBite = false;
          this.shock(e.x, e.z, 1.3, 0xe080c0);
          if (Math.hypot(this.p.x - e.x, this.p.z - e.z) < 1.3 + this.p.r) this.hurt(e.dmg * this.weak(e), { from: e });
          e.spit = { t: 2, f: 0.3 };
          break;
        }
        if (e.spit) {
          e.spit.t -= dt;
          if ((e.spit.f -= dt) <= 0 && !blind) {
            e.spit.f = 0.66;
            const b = def.bullet, a0 = Math.atan2(dx, dz);
            [-0.3, 0, 0.3].forEach(o2 => this.enemyShot(e.x, e.z, a0 + o2, b.speed, b.dmg * this.scale(this.floor).dmg * this.weak(e), b.color, { kind: 'thorn', reach: 10 }));
          }
          if (e.spit.t <= 0) { e.spit = null; e.cd = 3 + this.rand(); }
          break;
        }
        if (e.cd <= 0 && !blind) {
          this.puff(e.x, e.z, def.color, 1.2);
          let x = tg.x + (this.rand() - 0.5) * 2, z = tg.z + (this.rand() - 0.5) * 2;
          for (let i = 0; i < 6 && this.blocked(x, z, e.r); i++) { x = tg.x + (this.rand() - 0.5) * 3; z = tg.z + (this.rand() - 0.5) * 3; }
          if (!this.blocked(x, z, e.r)) { e.x = x; e.z = z; }
          e.mesh.visible = false;
          e.spawn = 1.0;                       // 在地下:打不到、不會被瞄準(跟出生前一樣)
          e.tele = this.ringMark(e.x, e.z, 1.3, 0xff5a6a, 1.0);
          e.popBite = true;
        }
        break;
      }
      case 'storm': {
        /* 雷雲寶寶(71 層起):保持 6~9 格;每 4 秒在主角腳下「當下的位置」畫雷擊圈 1 秒後劈下 */
        if (d > 9) go(dx / d, dz / d, 1);
        else if (d < 6) go(-dx / d, -dz / d, 0.8);
        else go(-dz / d, dx / d, 0.5 * (e.strafe || (e.strafe = this.rand() < 0.5 ? 1 : -1)));
        if (e.cd <= 0 && !blind && d < 13) {
          const x = tg.x, z = tg.z, ex = e.x, ez = e.z;
          if (this.dropCircle) this.dropCircle(x, z, 1.2, 1.0, e.dmg * this.weak(e), 0xffe14a, () => { this.bolt(ex, ez, x, z, 0xffe14a); this.shock(x, z, 1.2, 0xffe14a); });
          e.cd = 4 * (0.85 + this.rand() * 0.3);
        }
        break;
      }
      case 'page': {
        /* 飛書怪(81 層起):在主角周圍 5~8 格飛;每 2.4 秒射 3 張紙片(精英 5 張),紙片 1.5 秒內每秒最多轉 1.2 弧度追主角 */
        if (d > 8) go(dx / d, dz / d, 1);
        else if (d < 5) go(-dx / d, -dz / d, 0.8);
        else go(-dz / d, dx / d, 0.7 * (e.strafe || (e.strafe = this.rand() < 0.5 ? 1 : -1)));
        e.face = Math.atan2(dx, dz);
        if (e.cd <= 0 && !blind && d < 12) {
          const b = def.bullet, a0 = Math.atan2(dx, dz), n = b.n + (e.elite ? 2 : 0);
          for (let i = 0; i < n; i++) this.enemyShot(e.x, e.z, a0 + (i - (n - 1) / 2) * b.spread, b.speed, b.dmg * this.scale(this.floor).dmg * this.weak(e), b.color,
            { kind: 'page', seek: 1.5, seekTurn: 1.2, reach: 14 });
          e.cd = def.fire * (0.85 + this.rand() * 0.3);
        }
        break;
      }
      case 'ink': {
        /* 墨水羽筆偶(精英限定):追著主角走,腳下一路滴墨(0.8 秒後變成傷人的墨跡、停 3 秒);
           每 5 秒在主角腳下畫一個「×」(兩條長 6、半寬 0.4),0.9 秒後一起亮 */
        if (d > 2.5) go(dx / d, dz / d, 1); else go(-dz / d, dx / d, 0.6);
        if ((e.inkT = (e.inkT || 0) - dt) <= 0) {
          e.inkT = this.low ? 0.5 : 0.35;
          const x = e.x, z = e.z, S = this.scale(this.floor).dmg * this.weak(e);
          const m = this.ringMark(x, z, 0.5, 0x3a2a6a, 0.8);
          this.later.push({ t: 0.8, fn: () => { this.removeMesh(m); this.hazard(x, z, 0.5, 3, 5 * S, 0x2a1a4a, 'dark'); } });
        }
        if (e.cd <= 0 && !blind && d < 12 && this.strikeLines) {
          const L = 6, x = tg.x, z = tg.z, a = this.rand() * Math.PI / 2;
          this.strikeLines([a, a + Math.PI / 2].map(an => ({ x: x - Math.sin(an) * L / 2, z: z - Math.cos(an) * L / 2, a: an, len: L })),
            { warn: 0.9, half: 0.4, dmg: e.dmg * this.weak(e), color: 0x3a2a8a });
          e.cd = 5;
        }
        break;
      }
      case 'prism': {
        /* 稜鏡精靈(91 層起):保持 5~7 格;每 3 秒朝主角畫預告 0.7 秒,光束長 4 後分成 3 道(各 2.5) */
        if (d > 7) go(dx / d, dz / d, 1);
        else if (d < 5) go(-dx / d, -dz / d, 0.8);
        else go(-dz / d, dx / d, 0.5 * (e.strafe || (e.strafe = this.rand() < 0.5 ? 1 : -1)));
        e.face = Math.atan2(dx, dz);
        if (e.cd <= 0 && !blind && d < 11 && this.strikeLines) {
          const a = Math.atan2(dx, dz), sx = e.x + Math.sin(a) * 4, sz = e.z + Math.cos(a) * 4;
          this.strikeLines([{ x: e.x, z: e.z, a, len: 4 }].concat([-0.45, 0, 0.45].map(o2 => ({ x: sx, z: sz, a: a + o2, len: 2.5 }))),
            { warn: 0.7, half: 0.3, dmg: e.dmg * this.weak(e), bolt: true, color: 0xfff4d0 });
          e.cd = 3 * (0.85 + this.rand() * 0.3);
        }
        break;
      }
      case 'twin': {
        /* 光影雙子(精英限定):兩隻從兩邊繞著主角轉(一隻順時針、一隻逆時針),中間連一條光線,碰到 8 點(0.5 秒一次) */
        const dir = e.shadow ? -1 : 1;
        if (d > 5) go(dx / d, dz / d, 1); else if (d < 3) go(-dx / d, -dz / d, 0.8); else go(-dz / d * dir, dx / d * dir, 0.9);
        e.face = Math.atan2(dx, dz);
        const m = e.twin;
        if (!e.shadow && m && this.enemies.includes(m) && e.spawn <= 0 && m.spawn <= 0) {
          const L = Math.hypot(m.x - e.x, m.z - e.z), a = Math.atan2(m.x - e.x, m.z - e.z);
          if (!e.linkMesh) { e.linkMesh = this.beamMesh(e.x, e.z, a, 1, 0.22); e.linkMesh.material.color.setHex(0xfff0c0); e.linkMesh.scale.y = 0.4; }
          e.linkMesh.position.set(e.x, 0.6, e.z); e.linkMesh.rotation.y = a; e.linkMesh.scale.z = Math.max(0.1, L);
          const px = this.p.x - e.x, pz = this.p.z - e.z, al = px * Math.sin(a) + pz * Math.cos(a);
          if (al > 0 && al < L && Math.abs(px * Math.cos(a) - pz * Math.sin(a)) < 0.25 + this.p.r && this.foeHit)
            this.foeHit(e.linkHit = e.linkHit || { every: 0.5 }, 8 * this.scale(this.floor).dmg * this.weak(e), e);
        } else if (e.linkMesh) { this.removeMesh(e.linkMesh); e.linkMesh = null; }
        break;
      }
      case 'dive': {
        /* 疾風隼(精英限定):畫一條橫越房間的預告線 0.9 秒,沿線俯衝(判定 = 預告線),路上留 1.5 秒風刃;衝 2 次後落地休息 2 秒(受傷 +30%) */
        if (e.rest > 0) { e.rest -= dt; break; }
        if (e.diving) break;
        if (e.cd <= 0 && d < 16 && !blind && this.diveAt) { this.diveAt(e, Math.atan2(dx, dz)); break; }
        go(-dz / d, dx / d, 0.7 * (e.strafe || (e.strafe = this.rand() < 0.5 ? 1 : -1)));
        if (d > 10) go(dx / d, dz / d, 0.8);
        break;
      }
      case 'bomb':
        if (e.fuse != null) {
          e.fuse -= dt;
          if (e.fuse <= 0) {
            this.boom(e.x, e.z, 2.1, e.dmg * this.weak(e), 0xff7040);
            e.hp = 0;
            this.kill(e, true);
          }
        } else if (d < 1.3 && !blind) {
          e.fuse = 0.6;
          e.fuseMark = this.ringMark(e.x, e.z, 2.1, 0xff5a3a, 0.6);
        } else go(dx / d, dz / d, 1);
        break;
    }
  },

  /* 地上會燙人的東西(熔岩蛞蝓的岩漿) */
  hazard(x, z, r, life, dmg, color, elem) {
    this.hazards = this.hazards || [];
    this.hazards.push({ x, z, r, life, dmg, elem, mark: this.ringMark(x, z, r, color, life) });
  },
  updateHazards(dt) {
    const hz = this.hazards || [];
    this.p.hazCd = Math.max(0, (this.p.hazCd || 0) - dt);
    for (let i = hz.length - 1; i >= 0; i--) {
      const h = hz[i];
      h.life -= dt;
      if (h.life <= 0) { hz.splice(i, 1); continue; }
      if (this.p.hazCd <= 0 && !this.p.dash && Math.hypot(h.x - this.p.x, h.z - this.p.z) < h.r + this.p.r * 0.5) {
        this.p.hazCd = 0.6;
        this.hurt(h.dmg, { elem: h.elem || 'fire' });
      }
    }
  },

  /* 怪物的爆炸:傷害主角(和分身) */
  boom(x, z, r, dmg, color) {
    this.puff(x, z, color, r * 1.6);
    if (Math.hypot(this.p.x - x, this.p.z - z) < r + this.p.r) this.hurt(dmg, { from: { x, z } });
    this.decoys.forEach(d => { if (Math.hypot(d.x - x, d.z - z) < r) d.hp -= dmg; });
  },

  /* ---------- Boss ---------- */
  bossAI(e, dt) {
    const p = this.targetOf(e);
    const dx = p.x - e.x, dz = p.z - e.z, d = Math.hypot(dx, dz) || 1;
    const aTo = Math.atan2(dx, dz);
    const sp = e.speed * this.slowK(e) * (e.phase >= 2 ? 1.35 : 1);
    const blind = e.st.blind && e.st.blind.t > 0;
    const dmgK = this.weak(e);
    e.cd -= dt * (e.phase >= 2 ? 1.4 : 1);
    /* 多階段:兩階段的血量掉到一半變身;三階段(第 100 層)每掉 1/3 換一階 */
    const PH = e.def.phases || 1;
    if (PH > 1 && e.phase < PH && e.hp < e.maxHp * (1 - e.phase / PH)) {
      e.phase++;
      e.cd = 1.5;
      this.bulletTime(1.2);
      this.clearEnemyBullets(0, 0, 99);
      ArcUI.banner(e.def.name, e.phase === 3 ? '第三階段 · 起源之光' : '第二階段 · 狂怒');
      ArcUI.bossBar(e);
      e.mesh.userData.enrage = true;
      this.puff(e.x, e.z, 0xff40a0, 6);
      try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_energy_burst', e.x, 1, e.z, { size: 7, life: 1, color: 0xff80c0 }); } catch (_) {}   // 3.36.18:Boss 招式疊上特效庫看板圖(只改長相,判定不變)
    }
    if (e.act) {
      e.act.t -= dt;
      e.act.run(dt);
      if (e.act && e.act.t <= 0) { const end = e.act.end; e.act = null; if (end) end(); }
      return;
    }
    /* 沒在出招:慢慢靠近,保持一點距離 */
    if (d > 4.5) { this.moveCircle(e, dx / d * sp * dt, dz / d * sp * dt); }
    e.face = aTo;
    if (e.cd > 0 || blind) return;
    const S = this.scale(this.floor).dmg;
    const shotKind = { knight: 'blade', treant: 'thorn', warden: 'chaos', clockmaster: 'gear', mechwarden: 'gear', whale: 'bubble', bellwarden: 'orb', mushqueen: 'bubble', sporewarden: 'thorn', skywarden: 'blade',
      owlsage: 'page', starwarden: 'orb', prismdragon: 'shard', chaostrue: 'chaos' }[e.type] || 'orb';
    /* 判定半徑跟著子彈本體的大小(光暈不算):彎刃、混沌環比小怪的子彈大,用 0.22 會「看起來打到了卻沒事」 */
    const shotR = { blade: 0.3, thorn: 0.2, chaos: 0.3, gear: 0.24, bubble: 0.42 }[shotKind] || 0.22;
    const shot = (a, speed, dmg, color, extra) => this.enemyShot(e.x, e.z, a, speed, dmg * S * dmgK, color,
      Object.assign({ kind: shotKind, boss: true, r: shotR }, extra));
    const ring = (n, speed, dmg, color, off) => { for (let i = 0; i < n; i++) shot((off || 0) + i / n * Math.PI * 2, speed, dmg, color); };
    /* 41 層以後的 Boss(3.28.0):招式在 03f-deep-foes.js。縮小版(上一區的大 Boss 當小 Boss)冷卻慢 30% */
    /* 混沌守門者·真身第一階段:混沌守門者原本的三招,冷卻快 20%(在下面 warden 那一段) */
    if (this.DEEP_BOSS && this.DEEP_BOSS[e.type] && !(e.type === 'chaostrue' && e.phase === 1)) {
      this.DEEP_BOSS[e.type].call(this, e, { aTo, S, dmgK, shot, ring, n: e.step++ });
      if (e.mini) e.cd *= 1.3;
      return;
    }
    const type = e.type, k = e.step++ % 3;
    if (type === 'knight') {
      if (k === 0) {                         // 預告一條線,然後衝過去
        /* 預告線 = 真正會被撞到的範圍(3.14.0):寬 = 騎士身體 + 0.2 的兩倍,
           長 = 這一次真的衝得到的距離(撞牆、撞柱子就停)+ 身體前緣。主角身體碰到這條線就會被撞。 */
        const a = aTo, hb = this.knightHalf(e);
        const len = this.dashReach(e, a, this.KNIGHT_DASH);
        const mark = this.lineMark(e.x, e.z, a, len + hb, hb * 2, 0xff5a6a, 0.8);
        e.lineMark = mark;
        e.act = { t: 0.8, run: () => {}, end: () => {
          this.removeMesh(mark); e.lineMark = null;
          try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('dash_afterimage_trail', e.x, 0.9, e.z, { size: 4.6, life: 0.6, color: 0xc0a0ff, rot: Math.atan2(-Math.cos(a) * 0.85, Math.sin(a)) }); } catch (_) {}   // 3.36.18:Boss 招式疊上特效庫看板圖(只改長相,判定不變)
          let left = len;
          e.act = { t: 0.5, run: dt2 => {
            const step = Math.min(left, 17 * dt2);
            left -= step;
            if (step > 0) { e.x += Math.sin(a) * step; e.z += Math.cos(a) * step; }
            if (Math.hypot(this.p.x - e.x, this.p.z - e.z) < hb + this.p.r) this.hurt(e.dmg * dmgK, { from: e });
            if (left <= 0 && e.act) e.act.t = 0;
          } };
        } };
        e.cd = 1.6;
      } else if (k === 1) { ring(14, 5.5, 9, 0xb090ff); e.cd = 1.8; }
      else {
        let n = 0;
        e.act = { t: 1.2, run: dt2 => {
          if ((e._fan = (e._fan || 0) - dt2) > 0) return;
          e._fan = 0.4; n++;
          for (let i = -3; i <= 3; i++) shot(aTo + i * 0.16 + (n % 2) * 0.08, 7, 8, 0xd0a0ff);
        } };
        e.cd = 2;
      }
    } else if (type === 'treant') {
      if (k === 0) {                         // 叫小怪
        for (let i = 0, n = this.bossAdds(3); i < n; i++) this.spawnAt(this.edgeSpot(), 'wisp', { delay: 0.3 + i * 0.2 });
        e.cd = 2.5;
      } else if (k === 1) {                  // 螺旋彈幕
        let a = 0;
        e.act = { t: 3, run: dt2 => {
          if ((e._sp = (e._sp || 0) - dt2) > 0) return;
          e._sp = 0.12; a += 0.42;
          shot(a, 4.5, 8, 0x9be070); shot(a + Math.PI, 4.5, 8, 0x9be070);
        } };
        e.cd = 1.5;
      } else {                               // 樹根:主角腳下預告,然後竄出
        for (let i = 0; i < 4; i++) {
          const x = this.p.x + (this.rand() * 2 - 1) * 2.2, z = this.p.z + (this.rand() * 2 - 1) * 2.2;
          const m = this.ringMark(x, z, this.ROOT_R, 0xff5a6a, 1.0);
          this.later.push({ t: 1.0, fn: () => {
            this.removeMesh(m);
            this.rootFx(x, z, this.ROOT_R, 0x6a8a3a);
            if (Math.hypot(this.p.x - x, this.p.z - z) < this.ROOT_R + this.p.r) this.hurt(e.dmg * 1.1 * dmgK, { from: { x, z } });
          } });
        }
        e.cd = 2.2;
      }
    } else if (type === 'warden' || type === 'chaostrue') {
      const P2 = e.phase === 2 && type === 'warden';
      if (type === 'chaostrue') this.later.push({ t: 0, fn: () => { e.cd *= 0.8; } });
      if (k === 0) {
        let a = 0;
        e.act = { t: P2 ? 3.5 : 2.8, run: dt2 => {
          if ((e._sp = (e._sp || 0) - dt2) > 0) return;
          e._sp = P2 ? 0.09 : 0.13; a += P2 ? 0.33 : 0.27;
          const arms = P2 ? 4 : 3;
          for (let i = 0; i < arms; i++) shot(a + i / arms * Math.PI * 2, 4.8, 8, P2 ? 0xff60b0 : 0xc080ff);
        } };
        e.cd = 1.4;
      } else if (k === 1) {
        if (P2) {                            // 旋轉雷射:先畫預告線,再掃過去
          const a0 = aTo - 1.2;
          /* 預告線、光束、判定三者同寬同長(3.14.0):半寬 LASER_HALF,長度蓋過整間房 */
          const LEN = this.laserLen(), HW = this.LASER_HALF;
          const marks = [0, Math.PI].map(o => this.lineMark(e.x, e.z, a0 + o, LEN, HW * 2, 0xff5a6a, 0.9));
          e.act = { t: 0.9, run: () => {}, end: () => {
            marks.forEach(m => this.removeMesh(m));
            let a = a0;
            const beams = [0, Math.PI].map(o => this.beamMesh(e.x, e.z, a + o, LEN, HW * 2));
            let beamOn = true;
            [0, Math.PI].forEach(o => { try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('laser_beam', e.x + Math.sin(a + o) * LEN / 2, 0.55, e.z + Math.cos(a + o) * LEN / 2, { size: LEN / 4, flat: true, add: true, loop: true, life: 2.3, rot: a + o - Math.PI / 2, color: 0xff70c0, track: () => (beamOn && e.hp > 0 ? { x: e.x + Math.sin(a + o) * LEN / 2, z: e.z + Math.cos(a + o) * LEN / 2, rot: a + o - Math.PI / 2 } : null) }); } catch (_) {} });   // 3.36.18:Boss 招式疊上特效庫看板圖(只改長相,判定不變)
            e.act = { t: 2.2, run: dt2 => {
              a += dt2 * 1.15;
              beams.forEach((b, i) => { b.rotation.y = a + i * Math.PI; b.position.set(e.x, 0.6, e.z); });
              [a, a + Math.PI].forEach(ba => {
                const px = this.p.x - e.x, pz = this.p.z - e.z;
                const along = px * Math.sin(ba) + pz * Math.cos(ba);
                const across = Math.abs(px * Math.cos(ba) - pz * Math.sin(ba));
                if (along > 0 && along < LEN + this.p.r && across < HW + this.p.r) this.hurt(e.dmg * 0.9 * dmgK, { from: e });
              });
            }, end: () => { beamOn = false; beams.forEach(b => this.removeMesh(b)); } };
          } };
          e.cd = 1.2;
        } else {
          for (let i = 0, n = this.bossAdds(4); i < n; i++) this.spawnAt(this.edgeSpot(), this.pick(['wisp', 'archer', 'bomber']), { delay: 0.3 + i * 0.2 });
          e.cd = 2.6;
        }
      } else {
        ring(P2 ? 22 : 16, 5, 9, P2 ? 0xff60b0 : 0xc080ff);
        this.later.push({ t: 0.45, fn: () => { if (e.hp > 0) ring(P2 ? 22 : 16, 4, 9, 0xffb0e0, Math.PI / (P2 ? 22 : 16)); } });
        e.cd = 1.8;
      }
    }
  },

  /* ---------- Boss 招式的範圍(預告、特效、判定共用同一組數字,3.14.0) ---------- */
  KNIGHT_DASH: 8.5,       // 霧影騎士衝 0.5 秒 × 17 m/s
  ROOT_R: 1.3,            // 深淵樹妖的樹根半徑
  LASER_HALF: 0.55,       // 混沌守門者雷射的半寬
  knightHalf(e) { return e.r + 0.2; },
  laserLen() { return Math.hypot(this.W * 2, this.H * 2); },
  /* 從 e 朝 ang 最多衝 max 公尺,撞到牆或柱子前停下來的距離 */
  dashReach(e, ang, max) {
    const sx = Math.sin(ang), sz = Math.cos(ang);
    let d = 0;
    for (let t = 0.25; t <= max + 1e-6; t += 0.25) {
      if (this.blocked(e.x + sx * t, e.z + sz * t, e.r)) break;
      d = t;
    }
    return d;
  },
  /* 樹根竄出:一圈地刺鋪滿整個預告圈,再補一道和判定一樣大的衝擊環 */
  rootFx(x, z, r, color) {
    this.spikeFx(x, z, color);
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_thorn_crown', x, 0.4, z, { size: r * 2.4, life: 1, color: 0xc8ffb0 }); } catch (_) {}   // 3.36.18:Boss 招式疊上特效庫看板圖(只改長相,判定不變)
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2 + 0.3;
      this.spikeFx(x + Math.sin(a) * r * 0.62, z + Math.cos(a) * r * 0.62, color);
    }
    this.shock(x, z, r, color);
  },

  /* 從主角往外推開,推的那一下怪停住腳步(繞身技能用;不然怪邊被推邊走,推開等於沒推) */
  knockStun(e, power) {
    this.knock(e, Math.atan2(e.x - this.p.x, e.z - this.p.z), power);
    if (e.knock) e.knock.stun = true;
  },

  knock(e, ang, power) {
    if (e.boss) return;
    e.knock = { x: Math.sin(ang) * power * 6, z: Math.cos(ang) * power * 6 };
    this.emitCard('onKnock', e, ang, power);
  },

  /* 異常狀態。控場時間吃 CC_Duration_Multiplier;Boss 免疫硬控,改成減速 */
  status(e, kind, dur, p) {
    const hard = kind === 'freeze' || kind === 'stun' || kind === 'charm' || kind === 'turn';
    /* 控制抗性(03b-combat.js):每被控一次更難控,滿了免疫 4 秒 */
    if (hard && typeof ArcCombat !== 'undefined') { dur = ArcCombat.ccDur(this, e, dur); if (dur <= 0) return; }
    if (this._inRelic) this._relicAct = (this._relicAct || 0) + 1;
    if (e.boss && hard) { kind = 'slow'; p = 0.35; dur *= 0.6; }
    const t = dur * (hard || kind === 'slow' ? this.stat('CC_Duration_Multiplier') : 1);
    const cur = e.st[kind];
    if (!cur || cur.t < t || (p || 0) > (cur.p || 0)) e.st[kind] = { t, p: p || 0, ccx: this.liveCast() };
    if (kind === 'freeze') e.windup = false;
    if (hard || kind === 'slow') this.emitCard('onCC', e, kind, t);
  },

  /* ---------- 傷害 ---------- */
  damage(e, amt, o) {
    if (!e || e.hp <= 0 || e.spawn > 0) return 0;
    o = o || {};
    /* 屬性弱點、韌性條、流派機制(03b-combat.js):先決定這一下算哪一招、什麼屬性;
       塔羅會在這裡把一下拆成好幾段 */
    const CB = typeof ArcCombat !== 'undefined' ? ArcCombat : null;
    if (CB) {
      o = CB.prep(this, e, o);
      const seg = CB.split(this, e, amt, o);
      if (seg != null) return seg;
    }
    /* 雷暴祭壇(41 層以後的事件):這一層卡牌打中時 20% 追加一道 18 點的雷 */
    if (o.src === 'card' && this.fmod && this.fmod.zap && this.rand() < 0.2) {
      this.later.push({ t: 0.08, fn: () => { if (e.hp > 0) { this.bolt(e.x, e.z - 3, e.x, e.z, 0xffe14a); this.damage(e, 18, { src: 'relic', elem: 'thunder', noCrit: true }); } } });
    }
    let v = amt;
    if (o.elem !== 'true') {
      v *= this.stat('Base_Attack_Multiplier') + (this.opt.school === 'rune' ? this.goldPower() : 0)
         + this.p.buffs.reduce((a, b) => a + (b.atk || 0), 0) + this.p.extraAtk;
    }
    /* 遺物打出的傷害:越深越強 */
    if (o.src === 'relic') v *= this.relicK();
    else v *= this.talDmgK(e);
    let crit = !!o.crit;
    if (!crit && !o.noCrit && o.elem !== 'true') {
      if (this._maskCrit && o.src === 'card') { crit = true; this._maskCrit = false; }
      else crit = this.rand() < this.stat('Crit_Rate');
    }
    if (crit) v *= this.stat('Crit_Damage');
    if (e.st.vuln && e.st.vuln.t > 0) v *= 1 + e.st.vuln.p;
    if (o.src == null || o.src === 'card') v *= this.boostK('dmg');
    /* 潮濕(占星水象):火、雷 +30% */
    if (e.st.wet && e.st.wet.t > 0 && (o.elem === 'fire' || o.elem === 'thunder')) v *= 1 + e.st.wet.p;
    if (CB) v = CB.mul(this, e, v, o);
    for (const R of this.relics) {
      const h = ArcRelicFx[R.def.id];
      if (h && h.dmgMod && o.src !== 'relic') {
        const v0 = v;
        v = h.dmgMod(this, R, v, e, o);
        /* 遺物加的倍率也越深越強(+30% 的遺物在第 100 層是 +60%) */
        if (v !== v0 && v0 > 0) v = v0 * (1 + (v / v0 - 1) * this.relicK());
        if (v !== v0) this.relicFired(R.def.id, true);
      }
    }
    /* 41 層以後的怪(3.28.0):縮殼 −80%、架砲 +30%、上發條 +50%。被擊破(暈)就打出殼、收砲 */
    if (e.shellT > 0) {
      if (e.st.stun && e.st.stun.t > 0) { e.shellT = 0; this.removeMesh(e.shellMark); e.shellMark = null; e.cd = 4; }
      else v *= 0.2;
    }
    if (e.plant) {
      if (e.st.stun && e.st.stun.t > 0) { this.removeMesh(e.plant.mark); e.plant = null; e.cd = 3; }
      else v *= 1.3;
    }
    if (e.windT > 0) v *= 1.5;
    if (e.rest > 0) v *= 1.3;
    if (o.elem === 'phys' && e.armor) v = Math.max(1, v - e.armor);
    if (CB) v = CB.absorb(this, e, v, o);
    v = Math.max(o._absorbed ? 0 : 1, Math.round(v));
    e.hp -= v;
    /* 3.69.0 多階段 Boss 的換階段必殺技還沒放之前,生命停在下一階段的門檻(03g-boss-kit.js 的 hpFloor),不會一口氣跳過一整個階段 */
    if (e.hpFloor != null && e.hp < e.hpFloor) { v = Math.max(0, v - (e.hpFloor - e.hp)); e.hp = e.hpFloor; }
    e.flash = 0.12;
    if (this._inRelic || o.src === 'relic') this._relicAct = (this._relicAct || 0) + 1;
    if (typeof o.relic === 'string') this.relicFired(o.relic);
    ArcUI.dmgNum(e.x, e.z, v, crit || !!o.segCrit, o.elem, o._tag);
    /* 塔羅爆擊多打的那一段(segCrit)不乘爆傷,但對遺物來說也算爆擊 */
    const info = { amt: v, crit: crit || !!o.segCrit, elem: o.elem, src: o.src || 'card', card: o.card };
    /* 3.70.0:打中回能量的兩個限制 —— 大招打中不回能量;同一招打同一隻怪只回 1 次(打到幾隻就回幾次)。
       以前持續傷害的招每一跳都回 2 點,大招打中又回能量可以連放:模擬裡占星、易經每分鐘拿 300~360 點、
       別的流派 115~140 點,占星一場放 6~10 次大招 */
    if (info.src === 'card' && !o.noEnergy) {
      const cx = o._cx;
      if (!cx || (cx.kind !== 'ult' && (!CB || CB.countHit(e, '_enN', cx.serial) <= 1))) {
        this.p.energy = Math.min(this.stat('Energy_Max'), this.p.energy + ARC_ENERGY.hit + this.stat('T_HitEnergy'));
      }
    }
    this._lastHitSrc = info.src;
    if (typeof ArcVfx !== 'undefined' && ArcVfx.P) ArcVfx.hit(e, info);
    if (info.src === 'card') {
      for (const zz of this.zones) if (!zz.relic && Math.hypot(e.x - zz.x, e.z - zz.z) < zz.r + e.r) zz.dmgSum += v;
    }
    this.emit('onHit', e, info);
    if (CB) CB.after(this, e, v, o);
    if (e.boss) ArcUI.bossBar(e);
    if (e.hp <= 0) this.kill(e);
    return v;
  },

  kill(e, silent) {
    const i = this.enemies.indexOf(e);
    if (i < 0) return;
    this.enemies.splice(i, 1);
    this.removeMesh(e);
    this.removeMesh(e.tele); this.removeMesh(e.lineMark); this.removeMesh(e.fuseMark); this.removeMesh(e.shellMark);
    if (e.plant) this.removeMesh(e.plant.mark);
    if (e.blinkTo) this.removeMesh(e.blinkTo.mark);
    if (e.linkMesh) { this.removeMesh(e.linkMesh); e.linkMesh = null; }
    /* 光影雙子:另一隻還活著,5 秒內沒打倒它,這一隻就用一半生命復活 */
    if (e.def.ai === 'twin' && e.twin && this.enemies.includes(e.twin) && !e.boss && this.phase !== 'dead') {
      const mate = e.twin, x = e.x, z = e.z, shadow = e.shadow, elite = e.elite;
      if (mate.linkMesh) { this.removeMesh(mate.linkMesh); mate.linkMesh = null; }
      const mark = this.ringMark(x, z, 0.9, shadow ? 0x9a5ad0 : 0xfff0c0, 5);
      mate.lone = this.time;
      this.later.push({ t: 5, fn: () => {
        this.removeMesh(mark);
        if (!this.enemies.includes(mate) || this.phase === 'dead') return;
        const n = this.spawnAt({ x, z }, 'twins', { elite, twinOf: shadow ? mate : null, noPair: true, delay: 0.3 });
        if (!shadow) { n.twin = mate; mate.twin = n; }
        else mate.twin = n;
        n.hp = n.maxHp * 0.5;
        mate.lone = 0;
        ArcUI.toast('光影雙子復活了!要兩隻一起打倒');
      } });
    }
    if (typeof ArcVfx !== 'undefined' && ArcVfx.P) ArcVfx.death(e); else this.puff(e.x, e.z, e.def.color, e.r * 2.4);
    /* 冥王星死光:2 秒內死掉會屍爆 */
    if (e._pluto && this.time - e._pluto < 2) {
      e._pluto = 0;
      const x = e.x, z = e.z;
      this.later.push({ t: 0.05, fn: () => this.aoe(x, z, 1.8, 40, { elem: 'dark', card: 'pPluto', color: 0x9050d0 }) });
    }
    if ((silent && e.type === 'bomber') || e.noLoot) { /* 自爆的、試煉時間到消失的不掉錢、不算擊敗 */ } else {
      this.run.kills++;
      this.p.energy = Math.min(this.stat('Energy_Max'), this.p.energy + ARC_ENERGY.kill);
      this.talOnKill();
      const gold = (e.def.gold || 1) * (e.elite ? 4 : 1);
      this.dropGold(e.x, e.z, gold);
      if (this.rand() < (e.elite ? 0.5 : 0.04)) this.dropHeart(e.x, e.z);
      this.emit('onKill', e);
    }
    if (e.boss) {
      this.run.bosses++;
      if (e.def.gate) this.run.gate10++;
      this.clearEnemyBullets(0, 0, 99);
      /* Boss 倒下:小怪一起散掉,不然要追著最後一隻跑 */
      this.enemies.slice().forEach(o => { o.hp = 0; this.kill(o, true); });
      this.bulletTime(1.0);
    }
    /* 戰場號角:剩 3 隻以下 */
    if (!this.hornUsed && this.phase === 'fight' && this.enemies.length > 0 && this.enemies.length <= 3) {
      this.emit('onFew');
    }
  },

  hurt(amt, o) {
    const p = this.p;
    if (['dead', 'clear', 'reward', 'node', 'pick', 'done', 'explore', 'move'].includes(this.phase)) return;
    if (p.invuln > 0 || p.iframe > 0) return;
    o = o || {};
    if (o.bullet && p.blockers > 0) { p.blockers--; this.puff(p.x, p.z, 0xffe080, 1.2); ArcUI.refresh(); return; }
    let v = amt;
    p.lastHurt = amt;
    if (this.zones.some(z => z.ward && Math.hypot(z.x - p.x, z.z - p.z) < z.r)) v *= 0.8;
    /* 增益的減傷(倒吊人 +80%)與易傷(惡魔 -30%) */
    const dr = p.buffs.reduce((a, b) => a + (b.dr || 0), 0);
    if (dr) v *= Math.max(0.05, 1 - dr);
    /* 因果報應:受到的傷害 300% 反彈給打你的那隻 */
    if (p.buffs.some(b => b.id === 'karma') && o.from && o.from.hp > 0 && o.from.def) {
      this.damage(o.from, amt * 3, { elem: 'holy', src: 'card', card: 'tKarma', noCrit: true });
    }
    v = this.emitHurtMod(v);
    if (v <= 0) { p.iframe = 0.45; ArcUI.refresh(); return; }      // 白鴿羽:整下擋掉
    if (this.p.buffs.some(b => b.id === 'sunShield')) {
      p.buffs = p.buffs.filter(b => b.id !== 'sunShield');
      this.puff(p.x, p.z, 0xffd060, 1.6);
      ArcUI.refresh();
      return;
    }
    /* 天賦「守護神獸」:身上有護盾時受到的傷害 -15% */
    if (p.shield > 0 && this.stat('T_ShieldDR')) v *= 1 - this.stat('T_ShieldDR');
    if (o.elem && o.elem !== 'phys') v *= 1 - Math.min(0.75, this.stat('Elemental_Resistance'));
    else v = Math.max(1, v - this.stat('Armor'));
    v = Math.round(v);
    this.floorHurt = true; this.waveHurt = true; this.run.hurt = true;
    if (p.shield > 0) {
      const s = Math.min(p.shield, v);
      p.shield -= s; v -= s;
      if (s > 0) this.emit('onShieldAbsorb', s);
      if (p.shield <= 0) { this.emit('onShieldBreak'); this.talShieldBurst(); }
    }
    p.hp -= v;
    p.iframe = 0.45;
    ArcUI.hurtFlash();
    this.emit('onHurt', amt, o.from, o);
    if (p.hp <= 0) {
      this.emit('onLethal');
      /* 煉金術「不死鳥」:限時內第一次致命傷改成浴火重生 */
      if (p.hp <= 0 && p.phoenix > this.time) {
        p.phoenix = 0;
        p.hp = Math.min(this.stat('Max_HP'), 30);
        p.iframe = 1.2;
        this.puff(p.x, p.z, 0xff7040, 2.4);
        ArcUI.toast('不死鳥:浴火重生!');
      }
      /* 天賦「不屈」:每層一次,倒下時改回 30%(II:50%)生命、2 秒無敵 */
      if (p.hp <= 0 && this.stat('T_Revive') > 0 && !(this.talFlags || {}).revived) {
        this.talFlags = Object.assign(this.talFlags || {}, { revived: true });
        p.hp = Math.max(1, Math.round(this.stat('Max_HP') * Math.min(1, this.stat('T_Revive'))));
        p.invuln = Math.max(p.invuln || 0, 2);
        this.puff(p.x, p.z, 0xffe08a, 2.4);
        ArcUI.toast('不屈:再站起來!');
      }
      if (p.hp <= 0) this.die();
    }
    ArcUI.refresh();
  },

  /* 遺物改受到的傷害(誓約徽記、獅牙) */
  emitHurtMod(v) {
    for (const R of this.relics) {
      const h = ArcRelicFx[R.def.id];
      if (h && h.hurtMod) {
        const v0 = v;
        v = h.hurtMod(this, R, v);
        if (v !== v0) this.relicFired(R.def.id);
      }
    }
    return v;
  },

  heal(n) {
    const p = this.p, max = this.stat('Max_HP');
    const over = Math.max(0, p.hp + n - max);
    p.hp = Math.min(max, p.hp + n);
    this.puff(p.x, p.z, 0x80ff9a, 1.2);
    /* 3.36.30:補到 5 點以上時身上飄起特效庫新畫的回復光點(0.8 秒最多一次,只改長相) */
    if (n >= 5 && (!this._healFxT || this.time - this._healFxT > 0.8 || this.time < this._healFxT)) {
      this._healFxT = this.time;
      try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('heal_rise', p.x, 1.1, p.z, { size: 2.8, life: 0.8, add: true, track: () => ({ x: p.x, z: p.z }) }); } catch (_) {}
    }
    ArcUI.refresh();
    return over;
  },

  /* 天賦「厚盾」:每次獲得護盾 +15% */
  addShield(n) {
    this.p.shield += n > 0 ? n * (1 + this.stat('T_ShieldGain')) : n;
    /* 3.36.30:得到護盾時張開一顆特效庫新畫的護盾泡泡(0.8 秒最多一次,只改長相) */
    if (n > 0 && (!this._shFxT || this.time - this._shFxT > 0.8 || this.time < this._shFxT)) {
      this._shFxT = this.time;
      const p = this.p;
      try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('shield_up', p.x, 0.9, p.z, { size: 2.6, life: 0.8, add: true, track: () => ({ x: p.x, z: p.z }) }); } catch (_) {}
    }
    ArcUI.refresh();
  },

  buff(id, dur, o) {
    this.p.buffs = this.p.buffs.filter(b => b.id !== id);
    this.p.buffs.push(Object.assign({ id, t: dur, max: dur, cx: typeof ArcVfx !== 'undefined' ? ArcVfx._cur : null,
                                      ccx: this.liveCast() }, o));
    ArcUI.refresh();
  },

  /* k:敵人慢多少(1 = 完全停止,世界牌);沒給就用 Time_Stop_Intensity */
  bulletTime(dur, k) {
    if (this.bt <= 0) this.btK = 0;
    this.bt = Math.max(this.bt, dur);
    if (k) this.btK = Math.max(this.btK || 0, k);
    ArcUI.bulletTime(dur);
  },

  die() {
    this.phase = 'dead';
    this.p.hp = 0;
    this.puff(this.p.x, this.p.z, 0x9be8ff, 3);
    this.pHolder.visible = false;
    this.later.push({ t: 1.4, fn: () => this.fell() });
  },

  /* ---------- 倒下與結算(3.14.0,使用者 12/21 決定) ----------
     有沒有存檔點決定是哪一段:還沒有 = 第 1~5 間(a),有了 = 第 6~10 間(b)。
     · 那一段第一次倒下:ArcUI.fallen 問「再站起來 / 離開並結算」,不結算、不給星塵。
         a → 整層從起點重打(同一個流派);b → 回到存檔點(第 5 間打完的樣子)。
     · 那一段第二次倒下:直接結算(settleFail),這一層從頭開始。
     倒下的次數存在快照裡(falls),關掉分頁再開不會重算。以前每次倒下都能無限「重新挑戰」,會一直卡在同一間。 */
  fallSeg() { return this.cp && this.cp.floor === this.floor ? 'b' : 'a'; },

  fell() {
    if (this._settled) return;
    this.falls = Object.assign({ a: 0, b: 0 }, this.falls || {});
    const seg = this.fallSeg();
    if (!this.falls[seg]) {
      this.falls[seg] = 1;
      this._fallSeg = seg;
      /* 馬上存:不存的話,停在「倒下了」的畫面關掉分頁再開,倒下次數就不算了 */
      if (this._snap && this.opt.onSave) {
        this._snap.falls = Object.assign({}, this.falls);
        this.opt.onSave({ save: this._snap, cp: this.cp });
      }
      ArcUI.fallen(seg, this.mz ? this.mz.done.size : 0);
      return;
    }
    this.settleFail({ forced: true });
  },

  /* 第一次倒下之後再站起來 */
  respawn() {
    if (this._settled || this.phase !== 'dead') return;
    const seg = this._fallSeg || this.fallSeg();
    const falls = Object.assign({ a: 0, b: 0 }, this.falls || {});
    ArcUI.closeModal();
    this.paused = false;
    this.pHolder.visible = true;
    if (seg === 'b' && this.cp && this.cp.floor === this.floor) {
      this.opt.cp = this.cp;
      this.restore(this.cp);
      ArcUI.banner('回到存檔點', '第 6~10 間再倒下一次就會結算');
    } else {
      this.opt.picked = true;           // 同一個流派重打,不再問一次
      this.beginFloor(this.floor);
      ArcUI.banner(`第 ${this.floor} 層 · 回到起點`, '第 1~5 間再倒下一次就會結算');
    }
    this.falls = falls;
    this.saveTower();
    ArcUI.refresh();
    ArcUI.refreshHand();
  },

  /* 這一層以失敗結算:照打完的房間數給部分星塵,存檔清掉(這一層從頭開始,可以換流派)。
     o.forced:第二次倒下;o.quit:自己按「離開並結算」 */
  settleFail(o) {
    if (this._settled || this.phase === 'done') return;
    o = o || {};
    this._settled = true;
    this.later = [];                    // 房間收尾排好的(選遺物、開門、存檔)都不要再跑
    if (this.phase !== 'dead') this.phase = 'done';
    this.paused = false;
    const r = this.run;
    r.cleared = false;
    r.quit = !!o.quit;
    r.wavesDone = this.mz ? this.mz.done.size : Math.max(0, this.wave - 1);
    r.secs = Math.round((Date.now() - r.t0) / 1000);
    const res = this.opt.onFloorEnd ? this.opt.onFloorEnd(r, { back: null, quit: r.quit }) : { dust: 0, got: [] };
    ArcUI.floorResult(r, res, null);
  },

  /* 中途離開:存這一間的開頭(生命照現在的),下次從這一間接著打。
     還沒打完的戰鬥房一定會重打,所以金幣、能量、遺物計數、擊殺數都回到進這一間時的樣子 ——
     以前存的是離開那一刻,打到一半離開再進來可以一直刷金幣(使用者 12/22 決定改成存開頭)。
     這一間已經打完、或在商店 / 事件 / 營火房,就照現在的樣子存。 */
  leave() {
    if (this.phase === 'dead' || this.phase === 'done') return;
    const start = this._snap, m = this.mz;
    const midRoom = start && start.floor === this.floor && m && !m.done.has(m.cur)
      && start.maze && start.maze.cur === m.cur;
    const snap = midRoom ? JSON.parse(JSON.stringify(start)) : this.snapshot();
    snap.hp = Math.max(1, Math.ceil(this.p.hp));
    snap.falls = Object.assign({ a: 0, b: 0 }, this.falls || {});
    if (this.opt.onSave) this.opt.onSave({ save: snap, cp: this.cp, leave: true });
  },

  /* ---------- 子彈 ---------- */
  /* 主角的子彈。o:{ x,z,ang,speed,dmg,elem,r,life,pierce,color,homing,onHit,size,card,src,ignoreWalls } */
  shoot(o) {
    const S = this.shared();
    const b = Object.assign({ x: this.p.x, z: this.p.z, speed: 12, r: 0.3, life: 1.6, pierce: 0, elem: 'phys',
                              color: 0xffffff, size: 0.8, src: 'card', hit: new Set() }, o);
    if (this._pierceCast && b.src === 'card') { b.pierce = 99; b.dmg += 5; }
    b.vx = Math.sin(b.ang) * b.speed; b.vz = Math.cos(b.ang) * b.speed;
    if (b.cx == null && b.src === 'card' && typeof ArcVfx !== 'undefined') b.cx = ArcVfx._cur;
    if (b.ccx == null && b.src === 'card') b.ccx = this.liveCast();
    /* 3.18.3 遺物打出來的子彈:記下是哪一件、什麼稀有度(只給特效用,判定半徑照舊 b.r) */
    if (b.src === 'relic' || this._relicNow) {
      const R = this._relicNow;
      b.relicId = b.relicId || (R && R.def.id);
      b.relicTier = b.relicTier || (R ? arcRelicTier(R.def, R.lv) : 3);
      b.size = Math.max(b.size || 0.8, 0.85);
    }
    const g = new THREE.Group();
    const glow = new THREE.Sprite(this.glowMat(b.color, 0.95));
    glow.scale.setScalar(b.size * 1.6);
    g.add(glow);
    const core = new THREE.Mesh(S.lowSphere, new THREE.MeshBasicMaterial({ color: 0xffffff }));
    core.scale.setScalar(b.size * 0.22);
    g.add(core);
    if (b.glyph) {
      const gs = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glyphTex(b.glyph), transparent: true, depthWrite: false }));
      gs.scale.setScalar(b.size * 1.1);
      g.add(gs);
    }
    g.position.set(b.x, 0.8, b.z);
    this.scene.add(g);
    b.mesh = g;
    if (typeof ArcVfx !== 'undefined' && ArcVfx.P) ArcVfx.bullet(b);
    this.bullets.push(b);
    if (b.src === 'card') this.emitCard('onShoot', b);
    return b;
  },

  glyphTex(ch) {
    this._glyphs = this._glyphs || {};
    if (this._glyphs[ch]) return this._glyphs[ch];
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    g.font = 'bold 44px serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#fff';
    g.fillText(ch, 32, 34);
    const t = new THREE.CanvasTexture(c);
    this._glyphs[ch] = t;
    return t;
  },

  /* ---------- 敵方子彈 ----------
     子彈長相跟著是誰射的(extra.kind):
       arrow 骨弓手的箭矢、hex 咒術師的咒印球、blade 霧影騎士的月刃、
       thorn 深淵樹妖的棘刺、chaos 混沌守門者的混沌球、shard 反射彈回來的碎光。
     沒寫 kind 的照舊是一顆發光圓球(orb)。判定半徑不跟長相走,一律 b.r。
     children[0] 一定是光暈(閃避時把它調淡)。
     彈幕太滿:同時最多 EB_CAP 顆(省電畫質更少)。滿了小怪就先不射;
     Boss 照射,但會擠掉最舊的一顆小怪子彈。小怪的子彈飛到射程 + 4 格就消失(extra.reach)。 */
  EB_CAP: 70, EB_CAP_LOW: 45,

  ebKit() {
    if (this._ebKit) return this._ebKit;
    const T = THREE;
    const geo = g => { g.userData.shared = true; return g; };
    const mat = (c, o) => Object.assign(new T.MeshBasicMaterial(Object.assign({ color: c }, o || {})), { userData: { shared: true } });
    const cone = geo(new T.ConeGeometry(1, 1, 6)); cone.rotateX(Math.PI / 2);      // 尖端朝 +z
    const crescent = geo(new T.TorusGeometry(1, 0.16, 5, 14, Math.PI)); crescent.rotateX(Math.PI / 2);   // 平躺,弧頂朝 +z(飛的方向)
    const ring = geo(new T.TorusGeometry(1, 0.12, 5, 20)); ring.rotateX(Math.PI / 2);
    const fin = geo(new T.PlaneGeometry(1, 1)); fin.rotateX(-Math.PI / 2);
    const gem = geo(new T.OctahedronGeometry(1, 0));
    this._ebKit = {
      cone, crescent, ring, fin, gem,
      white: mat(0xffffff),
      shaft: mat(0xd9c9a3), tip: mat(0xdfe6ec), feather: mat(0xc84a3a, { side: T.DoubleSide }),
      hexCore: mat(0x123a33), hexRing: mat(0x7ff0d2),
      blade: mat(0xe4d2ff),
      thorn: mat(0x7a9a3a), thornTip: mat(0xd8f0a0),
      chaosCore: mat(0x2a0d36), chaosRing: mat(0xff8ad0),
      shard: mat(0xf2f7ff)
    };
    return this._ebKit;
  },

  /* 一顆敵方子彈的模型(平放在地上方,+z 是飛的方向) */
  ebMesh(kind, color) {
    const T = THREE, K = this.ebKit(), S = this.shared();
    const g = new T.Group();
    const part = (geo, m, sx, sy, sz, px, py, pz) => {
      const o = new T.Mesh(geo, m);
      o.scale.set(sx, sy, sz); o.position.set(px || 0, py || 0, pz || 0);
      g.add(o); return o;
    };
    const glow = new T.Sprite(this.glowMat(color, 1));
    g.add(glow);
    g.userData.ebKind = kind;
    if (kind === 'arrow') {
      glow.material.opacity = 0.55; glow.scale.setScalar(0.6);
      part(S.box, K.shaft, 0.06, 0.06, 0.8, 0, 0, -0.1);
      part(K.cone, K.tip, 0.1, 0.1, 0.24, 0, 0, 0.38);
      part(K.fin, K.feather, 0.22, 1, 0.16, 0, 0.01, -0.44);
    } else if (kind === 'hex') {
      glow.scale.setScalar(0.95);
      part(S.lowSphere, K.hexCore, 0.17, 0.17, 0.17);
      g.userData.spin = part(K.ring, K.hexRing, 0.3, 0.3, 0.3);
    } else if (kind === 'blade') {
      glow.scale.setScalar(0.85);
      part(K.crescent, K.blade, 0.32, 0.32, 0.32);
    } else if (kind === 'thorn') {
      glow.material.opacity = 0.8; glow.scale.setScalar(0.7);
      part(K.cone, K.thorn, 0.12, 0.12, 0.5, 0, 0, -0.05);
      part(K.cone, K.thornTip, 0.06, 0.06, 0.16, 0, 0, 0.24);
    } else if (kind === 'chaos') {
      glow.scale.setScalar(1.1);
      part(S.lowSphere, K.chaosCore, 0.2, 0.2, 0.2);
      g.userData.spin = part(K.ring, K.chaosRing, 0.34, 0.34, 0.34);
    } else if (kind === 'shard') {
      glow.scale.setScalar(0.7);
      part(K.gem, K.shard, 0.1, 0.1, 0.28);
    } else if (kind === 'bubble') {
      /* 泡泡水母的大泡泡:跟判定一樣大(半徑 0.42) */
      glow.material.opacity = 0.5; glow.scale.setScalar(1.1);
      if (!K.bubble) K.bubble = new T.MeshStandardMaterial({ color: 0xcff8ff, transparent: true, opacity: 0.45, roughness: 0.1, metalness: 0.2, emissive: 0x3a8a9a, emissiveIntensity: 0.3 });
      part(S.lowSphere, K.bubble, 0.42, 0.42, 0.42);
    } else if (kind === 'cork') {
      glow.material.opacity = 0.5; glow.scale.setScalar(0.55);
      if (!K.cork) K.cork = new T.MeshStandardMaterial({ color: 0xc8a070, roughness: 0.9, flatShading: true });
      const c = part(S.cyl, K.cork, 0.12, 0.2, 0.12);
      c.rotation.x = Math.PI / 2;
    } else if (kind === 'page') {
      glow.scale.setScalar(0.6); glow.material.opacity = 0.5;
      if (!K.pageM) K.pageM = new T.MeshBasicMaterial({ color: 0xfff4d8, side: T.DoubleSide });
      g.userData.spin = part(S.box, K.pageM, 0.32, 0.02, 0.24);
    } else if (kind === 'gear') {
      glow.scale.setScalar(0.75);
      if (!K.gearM) K.gearM = new T.MeshStandardMaterial({ color: 0xe0b050, roughness: 0.4, metalness: 0.7, flatShading: true });
      g.userData.spin = part(K.ring, K.gearM, 0.24, 0.24, 0.24);
    } else {
      glow.scale.setScalar(0.9);
      part(S.lowSphere, K.white, 0.16, 0.16, 0.16);
    }
    return g;
  },

  enemyShot(x, z, ang, speed, dmg, color, extra) {
    const boss = !!(extra && extra.boss);
    const cap = this.low ? this.EB_CAP_LOW : this.EB_CAP;
    if (this.ebullets.length >= cap) {
      if (!boss) return null;
      const i = this.ebullets.findIndex(o => !o.boss);
      if (i < 0) return null;
      this.removeMesh(this.ebullets[i]); this.ebullets.splice(i, 1);
    }
    const b = Object.assign({ x, z, vx: Math.sin(ang) * speed, vz: Math.cos(ang) * speed, dmg, r: 0.22, life: 6, kind: 'orb' }, extra || {});
    if (b.reach) b.life = Math.min(b.life, b.reach / Math.max(0.1, speed));
    b.life0 = b.life;
    const g = this.ebMesh(b.kind, color);
    g.position.set(x, 0.7, z);
    g.rotation.y = ang;
    this.scene.add(g);
    b.mesh = g;
    this.ebullets.push(b);
    return b;
  },

  /* 子彈每一幀的樣子:朝飛的方向、會轉的轉、快消失時縮小 */
  poseEnemyShot(b, dt) {
    const m = b.mesh;
    m.position.set(b.x, 0.7, b.z);
    m.rotation.y = Math.atan2(b.vx, b.vz);
    const sp = m.userData.spin;
    if (sp) sp.rotation.y += dt * 5;
    const k = b.life < 0.25 ? Math.max(0.05, b.life / 0.25) : 1;
    m.scale.setScalar(k);
  },

  updateBullets(dt, edt) {
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      b.life -= dt;
      if (b.homing) {
        const t = (b.homing.hp > 0 && b.homing) || this.nearest(b.x, b.z, 12 * (1 + (b.src === 'card' ? this.stat('T_Seek') : 0)), e => !b.hit.has(e));
        if (t) {
          const want = Math.atan2(t.x - b.x, t.z - b.z);
          b.ang = this.turnTo(b.ang, want, dt * (b.turn || 7));
          b.vx = Math.sin(b.ang) * b.speed; b.vz = Math.cos(b.ang) * b.speed;
        }
      }
      if (b.steer) b.steer(b, dt, this);
      b.x += b.vx * dt; b.z += b.vz * dt;
      let dead = b.life <= 0 || b.done || (!b.ignoreWalls && this.blocked(b.x, b.z, 0.05));
      if (!dead) {
        for (const e of this.enemies) {
          if (e.spawn > 0 || b.hit.has(e)) continue;
          if (Math.hypot(e.x - b.x, e.z - b.z) < e.r + b.r) {
            b.hit.add(e);
            this.vcx(b.cx, () => {
              this.damage(e, b.dmg, { elem: b.elem, src: b.src, card: b.card, crit: b.crit });
              if (b.onHit) b.onHit(e, b);
            }, b);
            if (b.pierce-- <= 0) {
              /* 天賦「鷹眼 II」:追蹤彈打中後再去找下一隻怪(每顆一次) */
              if (b.homing && b.src === 'card' && !b._bounced && this.stat('T_Bounce')) {
                b._bounced = true;
                const t2 = this.nearest(b.x, b.z, 12 * (1 + this.stat('T_Seek')), x => !b.hit.has(x) && x.hp > 0);
                if (t2) { b.homing = t2; b.pierce = 0; b.life = Math.max(b.life, 1.2); break; }
              }
              dead = true; break;
            }
          }
        }
      }
      if (dead) {
        this.vcx(b.cx, () => {
          if (b.onEnd) b.onEnd(b);
          if (typeof ArcVfx !== 'undefined') ArcVfx.bulletEnd(b);
        }, b);
        this.removeMesh(b);
        this.bullets.splice(i, 1);
      } else {
        b.mesh.position.set(b.x, 0.8, b.z);
        b.mesh.rotation.y += dt * 4;
        if (typeof ArcVfx !== 'undefined') ArcVfx.trail(b, dt);
      }
    }
    const p = this.p;
    for (let i = this.ebullets.length - 1; i >= 0; i--) {
      const b = this.ebullets[i];
      b.life -= edt;
      /* 慢慢轉向主角的子彈(飛書怪的紙片):seek 秒內每秒最多轉 seekTurn 弧度 */
      if (b.seek > 0) {
        b.seek -= edt;
        const sp2 = Math.hypot(b.vx, b.vz), a2 = this.turnTo(Math.atan2(b.vx, b.vz), Math.atan2(p.x - b.x, p.z - b.z), edt * (b.seekTurn || 1.2));
        b.vx = Math.sin(a2) * sp2; b.vz = Math.cos(a2) * sp2;
      }
      b.x += b.vx * edt; b.z += b.vz * edt;
      let dead = b.life <= 0 || this.blocked(b.x, b.z, 0.05);
      /* 會反彈的子彈(萬機守門者的齒輪飛盤):碰到牆或柱子彈回來,次數用完才消失 */
      if (dead && b.life > 0 && b.bounce > 0) {
        b.x -= b.vx * edt; b.z -= b.vz * edt;
        const bx = this.blocked(b.x + b.vx * edt, b.z, 0.05), bz = this.blocked(b.x, b.z + b.vz * edt, 0.05);
        if (bx || !bz) b.vx = -b.vx;
        if (bz || !bx) b.vz = -b.vz;
        b.bounce--;
        dead = false;
      }
      if (!dead) {
        /* 環繞的鱗片、鏡片、符片會擋子彈 */
        for (const o of this.orbit) {
          if (o.blocks && !o.dead && Math.hypot(o.x - b.x, o.z - b.z) < 0.55) { dead = true; if (o.onBlock) o.onBlock(b); if (!o.keep) o.dead = true; break; }
        }
      }
      if (!dead) {
        const dd = this.decoys.find(d => d.hp > 0 && Math.hypot(d.x - b.x, d.z - b.z) < 0.6);
        if (dd) { dd.hp -= b.dmg; dead = true; }
      }
      if (!dead && !b.missed && Math.hypot(p.x - b.x, p.z - b.z) < p.r + b.r && this.phase !== 'dead') {
        if (this.missRoll()) { b.missed = true; b.mesh.children[0].material.opacity = 0.3; }
        else if (this.emitBlock(b)) dead = true;
        else if (p.iframe <= 0 && p.invuln <= 0) {
          this.hurt(b.dmg, { bullet: true, elem: b.slow ? 'ice' : 'dark', from: b });
          if (b.slow) { p.slow = { p: b.slow, t: 1.5 }; }
          dead = true;
        }
      }
      if (dead) { this.removeMesh(b); this.ebullets.splice(i, 1); }
      else this.poseEnemyShot(b, edt);
    }
  },

  /* 遺物攔子彈(捕夢網、符片) */
  emitBlock(b) {
    for (const R of this.relics) {
      const h = ArcRelicFx[R.def.id];
      if (h && h.onBullet && h.onBullet(this, R, b)) return true;
    }
    return false;
  },

  clearEnemyBullets(x, z, r) {
    for (let i = this.ebullets.length - 1; i >= 0; i--) {
      const b = this.ebullets[i];
      if (Math.hypot(b.x - x, b.z - z) < r) { this.removeMesh(b); this.ebullets.splice(i, 1); }
    }
  },

  /* ---------- 範圍與地形 ---------- */
  aoe(x, z, r, dmg, o) {
    o = o || {};
    if ((o.src || 'card') === 'card' && !this._inRelic) r *= this.boostK('range');
    const hit = [];
    this.enemies.slice().forEach(e => {
      if (e.spawn > 0) return;
      if (Math.hypot(e.x - x, e.z - z) < r + e.r) {
        hit.push(e);
        this.damage(e, dmg, { elem: o.elem || 'phys', src: o.src || 'card', card: o.card, crit: o.crit, tKey: o.tKey, tough: o.tough });
        if (o.onHit && e.hp > 0) o.onHit(e);
      }
    });
    if (o.color != null) this.shock(x, z, r, o.color);
    if ((o.src || 'card') === 'card' && hit.length) this.emitCard('onAoe', hit, { x, z, r, card: o.card, elem: o.elem });
    return hit;
  },

  /* 地形:每 tick 秒對範圍內的怪物做一次事 */
  zone(o) {
    const S = this.shared();
    const z = Object.assign({ tick: 0.5, tt: 0, life: 3, r: 2, color: 0xffffff }, o);
    /* mech:出手方式用的看不見的判定區(光束、印記、陷阱、屏障牆…),不算流派地形 */
    if (!z.mech) z.life *= this.stat('Terrain_Duration_Multiplier');
    if (!o.relic && !this._inRelic && !z.mech) { z.life *= this.boostK('dur'); z.r *= this.boostK('range'); }
    z.max = z.life;
    /* 遺物自己生的地形不算「流派地形」,不會再觸發地形類遺物 */
    z.relic = !!(o.relic || this._inRelic);
    if (z.cx == null && !z.relic && typeof ArcVfx !== 'undefined') z.cx = ArcVfx._cur;
    if (z.ccx == null && !z.relic) z.ccx = this.liveCast();
    z.t0 = this.time;
    z.r0 = z.r;
    z.dmgSum = 0;
    const m = new THREE.Mesh(S.plane, (typeof ArcVfx !== 'undefined' && ArcVfx.P) ? ArcVfx.zoneLook(z)
      : new THREE.MeshBasicMaterial({ map: S.ringTex, color: z.color, transparent: true,
      opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending }));
    m.rotation.x = -Math.PI / 2;
    m.scale.setScalar(z.r * 2);
    m.position.set(z.x, 0.05, z.z);
    if (z.mech) m.visible = false;
    this.scene.add(m);
    z.mesh = m;
    if (z.deco) z.deco(z);
    this.zones.push(z);
    if (!z.relic && !z.mech) this.emit('onZone', z);
    return z;
  },

  updateZones(dt) {
    for (let i = this.zones.length - 1; i >= 0; i--) {
      const z = this.zones[i];
      if (z.cx != null || z.ccx) { this.vcx(z.cx, () => this.updateZone(z, i, dt), z); continue; }
      this.updateZone(z, i, dt);
    }
  },
  updateZone(z, i, dt) {
    z.life -= dt;
    if (z.follow) { z.x = this.p.x; z.z = this.p.z; z.mesh.position.set(z.x, 0.05, z.z); }
    z.tt -= dt;
    if (z.tt <= 0) {
      z.tt = z.tick;
      if (z.onEnemy) this.enemies.slice().forEach(e => {
        if (e.spawn <= 0 && e.hp > 0 && Math.hypot(e.x - z.x, e.z - z.z) < z.r + e.r * 0.5) z.onEnemy(e, z);
      });
      if (z.onTick) z.onTick(z);
    }
    if (z.spin) z.mesh.rotation.z += dt * z.spin;
    z.mesh.material.opacity = 0.85 * Math.min(1, z.life / 0.4) * (0.85 + Math.sin(this.time * 6) * 0.15);
    if (z.anim) z.anim(z, dt);
    if (typeof ArcVfx !== 'undefined' && ArcVfx.P) ArcVfx.zoneTick(z, dt);
    if (z.life <= 0) {
      if (z.end) z.end(z);
      if (!z.relic && !z.mech) this.emit('onZoneEnd', z);
      this.removeMesh(z);
      (z.extra || []).forEach(m => this.removeMesh(m));
      this.zones.splice(i, 1);
    }
  },

  /* ---------- 掉落物 ---------- */
  dropGold(x, z, n) {
    let k = n;
    if (this.zones.some(zz => zz.wealth)) k *= 2;
    this.emit('onGoldDrop', { n: k, add: m => { k += m; this._relicAct = (this._relicAct || 0) + 1; } });
    for (let i = 0; i < k; i++) this.pickup(x, z, 'gold', 1);
  },

  dropHeart(x, z) { this.pickup(x, z, 'heart', 8); },

  /* kind:gold / heart / energy,或遺物自訂的(o.color、靠 onPickup 處理) */
  pickup(x, z, kind, val, o) {
    const S = this.shared();
    const g = new THREE.Group();
    const color = kind === 'gold' ? 0xffd060 : kind === 'heart' ? 0xff6a8a : (o && o.color) || 0x8fe8ff;
    const glow = new THREE.Sprite(this.glowMat(color, 0.8));
    glow.scale.setScalar(kind === 'gold' ? 0.6 : 0.9);
    g.add(glow);
    const mesh = kind === 'gold'
      ? new THREE.Mesh(S.cyl, this._goldMat || (this._goldMat = Object.assign(new THREE.MeshStandardMaterial({ color: 0xffc940, metalness: 0.7, roughness: 0.3, emissive: 0x553300 }), { userData: { shared: true } })))
      : new THREE.Mesh(S.lowSphere, new THREE.MeshStandardMaterial({ color, emissive: kind === 'heart' ? 0x802030 : 0x204060 }));
    if (kind === 'gold') { mesh.scale.set(0.16, 0.04, 0.16); mesh.rotation.x = Math.PI / 2; }
    else mesh.scale.setScalar(0.2);
    g.add(mesh);
    const a = this.rand() * Math.PI * 2, s = 1 + this.rand() * 2.5;
    const pk = { x, z, kind, val, data: o, vx: Math.sin(a) * s, vz: Math.cos(a) * s, y: 0.4, vy: 3, mesh: g, age: 0 };
    g.position.set(x, 0.4, z);
    this.scene.add(g);
    this.pickups.push(pk);
  },

  updatePickups(dt) {
    const p = this.p;
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const k = this.pickups[i];
      k.age += dt;
      if (k.vy !== 0 || k.y > 0.3) {
        k.vy -= 14 * dt; k.y += k.vy * dt;
        if (k.y <= 0.3) { k.y = 0.3; k.vy = 0; }
        k.x += k.vx * dt; k.z += k.vz * dt;
        k.vx *= 0.92; k.vz *= 0.92;
        k.x = Math.max(-this.W + 0.3, Math.min(this.W - 0.3, k.x));
        k.z = Math.max(-this.H + 0.3, Math.min(this.H - 0.3, k.z));
      }
      const d = Math.hypot(p.x - k.x, p.z - k.z);
      if ((k.magnet || d < 2.4) && k.age > 0.35) {
        const sp = (k.magnet ? 14 : 9) * dt;
        k.x += (p.x - k.x) / (d || 1) * Math.min(d, sp);
        k.z += (p.z - k.z) / (d || 1) * Math.min(d, sp);
      }
      if (d < 0.6 && k.age > 0.35) {
        if (k.kind === 'gold') { p.gold += k.val; this.emit('onGold'); }
        else if (k.kind === 'energy') { p.energy = Math.min(this.stat('Energy_Max'), p.energy + k.val); ArcUI.refresh(); }
        else if (k.kind === 'heart') this.heal(k.val);
        this.emit('onPickup', k.kind, k);
        this.removeMesh(k);
        this.pickups.splice(i, 1);
        continue;
      }
      k.mesh.position.set(k.x, k.y + Math.sin(this.time * 4 + i) * 0.05, k.z);
      k.mesh.children[1].rotation.z += dt * 5;
    }
  },

  /* ---------- 分身(Mannaz) ---------- */
  decoy(hp, dur, pos) {
    const a = this.p.face;
    const x = pos ? pos.x : this.p.x + Math.sin(a) * 1.5, z = pos ? pos.z : this.p.z + Math.cos(a) * 1.5;
    const g = new THREE.Group();
    const s = new THREE.Sprite(this.glowMat(0x9be8ff, 0.9));
    s.scale.setScalar(1.6);
    s.position.y = 0.7;
    g.add(s);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.55, 24),
      new THREE.MeshBasicMaterial({ color: 0x9be8ff, transparent: true, opacity: 0.8, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.04;
    g.add(ring);
    g.position.set(x, 0, z);
    this.scene.add(g);
    this.decoys.push({ x, z, r: 0.5, hp, t: dur, mesh: g });
  },

  updateDecoys(dt) {
    for (let i = this.decoys.length - 1; i >= 0; i--) {
      const d = this.decoys[i];
      d.t -= dt;
      this.enemies.forEach(e => {
        if (e.spawn <= 0 && Math.hypot(e.x - d.x, e.z - d.z) < e.r + d.r && (e.dHit = (e.dHit || 0) - dt) <= 0) {
          e.dHit = 0.6; d.hp -= e.dmg;
        }
      });
      d.mesh.children[0].material.opacity = 0.5 + Math.sin(this.time * 10) * 0.3;
      if (d.t <= 0 || d.hp <= 0) { this.puff(d.x, d.z, 0x9be8ff, 1.5); this.removeMesh(d); this.decoys.splice(i, 1); }
    }
  },

  /* ---------- 環繞主角的東西(鱗片、鏡片、符片、護盾泡泡) ----------
     o:{ life, rad, speed, blocks, dmg, onBlock, color, size, path, knock }
     path 轉法(3.10.6;沒寫就是 ring):
       ring    固定半徑繞身轉(原本的轉法)
       in      由外往內收網:從 4.2 格外收到 1.4 格,之後貼身守住
       out     由內往外再收回:從身邊旋出去到 4.3 格,再轉回來
       breathe 交錯呼吸:同一批一顆內一顆外,在 1.3～3.8 格來回伸縮
       dual    雙層反轉:同一批單數顆在外圈 3.4 格、偶數顆在內圈 1.4 格,反方向轉
       seek    待命追擊:平常照 rad 繞身,怪進到 4.5 格就飛過去撞,撞完飛回來
       bounce  彈跳(3.19.2):像 seek,撞到之後再隨機彈向 5 格內另一隻,最多彈 2 次才回來
       chain   蛇行撲咬(3.19.2):同一批排成一條蛇繞身,第一顆撲出去,後面的一顆接一顆跟上同一隻
       guard   擋路(3.19.2):第 1 顆擋在最近那隻怪跟主角中間(1.4 格)、第 2 顆擋第 2 近的…,沒有怪就照 rad 繞身
       eight   8 字(3.19.2):沿著 8 字形交錯飛,最遠約 3.2 格
     hitR:碰撞半徑(預設 0.4),大顆的旋風、齒輪設大一點。
     knock:打到就把怪往外推(Boss 不吃),數字是推的力道,0.8 約推開 1.2 格。
     為什麼要這樣改:怪走過一圈固定半徑的環只要 0.6 秒,常常只挨一下就貼到主角身上,
     半徑 2 的環連貼身的怪都打不到;只把半徑加大,怪鑽進圈內就完全打不到。 */
  orbitAdd(o) {
    const s = new THREE.Sprite(this.glowMat(o.color || 0xffffff, 0.95));
    s.scale.setScalar(o.size || 0.7);
    this.scene.add(s);
    const it = Object.assign({ ang: this.rand() * Math.PI * 2, rad: 1.2, speed: 3, life: 5, x: this.p.x, z: this.p.z,
                               path: 'ring', knock: 0, age: 0, idx: 0, hitT: new Map(), mesh: s,
                               cx: typeof ArcVfx !== 'undefined' ? ArcVfx._cur : null,
                               ccx: this.liveCast() }, o);
    /* 天賦「星環延展」:技能放出來的環繞物(不是遺物的)持續更久、擊退更強,還多一顆 */
    if (!this._inRelic && (this._castCtx || this._cxLive) && it.life <= 30 && !it._extra) {
      it.life *= 1 + this.stat('T_Orbit');
      if (it.knock) it.knock *= 1 + this.stat('T_OrbitKnock');
      if (this.stat('T_OrbitExtra') && it.group && this._orbX && !this._orbX.has(it.group)) {
        this._orbX.add(it.group);
        this.later.push({ t: 0, fn: () => {
          const same = this.orbit.filter(x => x.group === it.group && !x._extra);
          const src = same[same.length - 1];
          if (!src || src.dead) return;
          const c = Object.assign({}, src);
          ['mesh', 'hitT', 'x', 'z', 'ang', 'idx', 'age', 'life0', 'st', 'tgt', 'cd', 'r'].forEach(k => delete c[k]);
          c.life = src.life;
          c._extra = true;
          this.orbitAdd(c);
        } });
      }
    }
    this.orbit.push(it);
    /* 同一批平均分布在圓上 */
    const same = this.orbit.filter(x => x.group && x.group === it.group);
    /* 蛇行的排成一串(每顆差 0.42 弧度),其他平均分布在圓上 */
    same.forEach((x, i) => { x.ang = (same[0].ang || 0) + (it.path === 'chain' ? -i * 0.42 : i / same.length * Math.PI * 2); x.idx = i; });
    if (it.path === 'seek' || it.path === 'bounce' || it.path === 'chain') { it.x = this.p.x + Math.sin(it.ang) * it.rad; it.z = this.p.z + Math.cos(it.ang) * it.rad; it.st = 'home'; it.cd = 0; }
    return it;
  },

  /* 這種轉法會掃過的半徑範圍 [最近, 最遠](施放提示畫範圍用) */
  orbitSpan(o) {
    const r = o.rad == null ? 1.2 : o.rad;
    switch (o.path) {
      case 'guard': return [1.3, 1.5];
      case 'eight': return [0.6, 3.2];
      case 'in': return [1.4, 4.2];
      case 'out': return [1.3, 4.3];
      case 'breathe': return [1.3, 3.8];
      case 'dual': return [1.4, 3.4];
      /* 待命追擊只畫平常繞身的那一圈:使用者之前要兩儀的提示是「繞身的一圈環」,不要一大圈 */
      case 'seek': case 'bounce': case 'chain': return [r, r];
      default: return [r, r];
    }
  },

  /* 照轉法算出這一顆現在離主角多遠、轉到哪個角度 */
  orbitRing(o, dt) {
    const R0 = o.rad, T = o.age, TAU = Math.PI * 2;
    const spin = r => o.speed * R0 / Math.max(r, R0);      // 外圈轉慢一點,外緣速度跟原本差不多
    let r = R0, w = o.speed;
    switch (o.path) {
      case 'in': { const k = Math.min(1, T / (Math.min(o.life0, 4) * 0.6)); r = 4.2 - 2.8 * k; w = spin(r); break; }
      case 'out': { const k = Math.sin(Math.PI * Math.min(1, T / Math.min(o.life0, 3))); r = 1.3 + 3 * k; w = spin(r); break; }
      case 'breathe': r = 2.55 + 1.25 * Math.sin(T * TAU / 1.8 + (o.idx % 2) * Math.PI); w = spin(2.5); break;
      case 'dual': { const outer = o.idx % 2 === 1; r = outer ? 3.4 : 1.4; w = (outer ? -1 : 1) * spin(r); break; }
      case 'guard': {
        /* 擋路:第 i 顆擋在第 i 近那隻怪跟主角中間(1.4 格),沒有怪就照 rad 繞身 */
        const P = this.p, near = this.enemies.filter(e => e.spawn <= 0 && e.hp > 0 && Math.hypot(e.x - P.x, e.z - P.z) < 5)
          .sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z));
        const t = near[o.idx % Math.max(1, near.length)];
        const tr = t ? 1.4 : R0, ta = t ? Math.atan2(t.x - P.x, t.z - P.z) : o.ang + o.speed * dt;
        let d = ta - o.ang; d = Math.atan2(Math.sin(d), Math.cos(d));
        o.ang += Math.max(-9 * dt, Math.min(9 * dt, d));
        o.r = (o.r == null ? R0 : o.r) + (tr - (o.r == null ? R0 : o.r)) * Math.min(1, dt * 8);
        return;
      }
      case 'eight': {
        const u = T * 1.6 + (o.idx % 2) * Math.PI, q = 1 + Math.sin(u) * Math.sin(u);
        const lx = 3.2 * Math.cos(u) / q, lz = 3.2 * Math.sin(u) * Math.cos(u) / q;
        o.r = Math.hypot(lx, lz); o.ang = Math.atan2(lx, lz);
        return;
      }
    }
    o.r = r;
    o.ang += w * dt;
  },

  /* 待命追擊:平常繞身,怪靠近就飛過去撞,撞完回到自己的位置 */
  orbitSeek(o, dt) {
    o.ang += o.speed * dt;
    const hx = this.p.x + Math.sin(o.ang) * o.rad, hz = this.p.z + Math.cos(o.ang) * o.rad;
    o.cd = Math.max(0, o.cd - dt);
    const fly = (tx, tz, v) => {
      const dx = tx - o.x, dz = tz - o.z, d = Math.hypot(dx, dz);
      if (d <= v * dt) { o.x = tx; o.z = tz; return true; }
      o.x += dx / d * v * dt; o.z += dz / d * v * dt; return false;
    };
    if (o.st === 'go') {
      const e = o.tgt;
      if (!e || e.hp <= 0 || !this.enemies.includes(e)) { o.st = 'back'; o.tgt = null; }
      else if (fly(e.x, e.z, 16) || Math.hypot(e.x - o.x, e.z - o.z) < e.r) {
        /* 彈跳:撞完隨機彈向 5 格內另一隻,最多 2 次 */
        if (o.path === 'bounce' && (o.bounce = (o.bounce || 0) + 1) <= 2) {
          const pool = this.enemies.filter(f => f !== e && f.spawn <= 0 && f.hp > 0 && Math.hypot(f.x - this.p.x, f.z - this.p.z) < 5);
          if (pool.length) { o.tgt = pool[Math.floor(this.rand() * pool.length)]; return; }
        }
        o.st = 'back'; o.tgt = null; o.cd = 0.4;
      }
      return;
    }
    if (o.st === 'back') { if (fly(hx, hz, 13)) o.st = 'home'; return; }
    o.x = hx; o.z = hz;
    if (o.cd > 0 || o.life < 0.2) return;
    /* 蛇行:後面的鱗片等前一顆撲出去 0.1 秒後跟上同一隻 */
    if (o.path === 'chain' && o.idx > 0) {
      const h = this.orbit.find(q => q.group === o.group && q.idx === o.idx - 1 && !q.dead);
      if (h) {
        const t = h.lastTgt;
        if (h.goT != null && h.goT !== o.followed && this.time - h.goT >= 0.1 && t && t.hp > 0 && this.enemies.includes(t)) {
          o.followed = h.goT; o.st = 'go'; o.tgt = t; o.lastTgt = t; o.goT = this.time;
        }
        return;
      }
    }
    const busy = new Set(this.orbit.filter(q => q !== o && q.st === 'go' && q.tgt).map(q => q.tgt));
    const t = this.nearest(this.p.x, this.p.z, o.seekR || ARC_ORBIT_SEEK_R, e => !busy.has(e));
    if (t) { o.st = 'go'; o.tgt = t; o.lastTgt = t; o.goT = this.time; o.bounce = 0; }
  },

  updateOrbit(dt) {
    for (let i = this.orbit.length - 1; i >= 0; i--) {
      const o = this.orbit[i];
      if (o.life0 == null) o.life0 = o.life;
      o.life -= dt;
      o.age += dt;
      if (o.path === 'seek' || o.path === 'bounce' || o.path === 'chain') this.orbitSeek(o, dt);
      else {
        this.orbitRing(o, dt);
        o.x = this.p.x + Math.sin(o.ang) * o.r;
        o.z = this.p.z + Math.cos(o.ang) * o.r;
      }
      o.mesh.position.set(o.x, 0.8, o.z);
      if (o.dmg || o.onTouch) {
        this.enemies.slice().forEach(e => {
          if (e.spawn > 0 || Math.hypot(e.x - o.x, e.z - o.z) > e.r + (o.hitR || 0.4)) return;
          const last = o.hitT.get(e) || -9;
          if (this.time - last < 0.5) return;
          o.hitT.set(e, this.time);
          if (o.onTouch) this.vcx(o.cx, () => o.onTouch(e), o);
          else this.damage(e, o.dmg, { elem: o.elem || 'phys', src: 'relic' });
          if (o.knock && e.hp > 0 && this.enemies.includes(e)) this.knockStun(e, o.knock);
        });
      }
      if (o.life <= 0 || o.dead) { this.removeMesh(o); this.orbit.splice(i, 1); }
    }
  },

  /* ---------- 找目標 ---------- */
  nearest(x, z, maxR, filter) {
    let best = null, bd = maxR == null ? 1e9 : maxR;
    this.enemies.forEach(e => {
      if (e.spawn > 0 || e.hp <= 0 || (filter && !filter(e))) return;
      const d = Math.hypot(e.x - x, e.z - z);
      if (d < bd) { bd = d; best = e; }
    });
    return best;
  },

  /* 正前方扇形裡最近的一隻;沒有就找最近的 */
  inCone(ang, range, width) {
    let best = null, bd = range;
    this.enemies.forEach(e => {
      if (e.spawn > 0) return;
      const dx = e.x - this.p.x, dz = e.z - this.p.z, d = Math.hypot(dx, dz);
      let da = Math.atan2(dx, dz) - ang;
      da = Math.abs(Math.atan2(Math.sin(da), Math.cos(da)));
      if (d < bd && da < (width || 0.7)) { bd = d; best = e; }
    });
    return best || this.nearest(this.p.x, this.p.z, range);
  },

  /* ---------- 視覺效果(不影響遊戲) ---------- */
  removeMesh(o) {
    const m = o && (o.mesh || (o.isObject3D ? o : null));
    if (!m) return;
    if (m.parent) m.parent.remove(m);
    m.traverse(c => {
      if (c.isSkinnedMesh && c.skeleton && c.skeleton.dispose) c.skeleton.dispose();
      if (c.material && !c.material.userData.shared) [].concat(c.material).forEach(mt => mt.dispose());
      if (c.geometry && !c.geometry.userData.shared) c.geometry.dispose();
    });
  },

  addFx(mesh, life, update) {
    this.fxLayer.add(mesh);
    this.fx.push({ mesh, life, max: life, update });
  },

  updateFx(dt) {
    for (let i = this.fx.length - 1; i >= 0; i--) {
      const f = this.fx[i];
      f.life -= dt;
      if (f.update) f.update(f, 1 - f.life / f.max, dt);
      if (f.life <= 0) { this.removeMesh(f.mesh); this.fx.splice(i, 1); }
    }
  },

  /* 爆開的一團光 */
  puff(x, z, color, size) {
    if (typeof ArcVfx !== 'undefined' && ArcVfx.P) return ArcVfx.puff(x, z, color, size);
    const s = new THREE.Sprite(this.glowMat(color, 1));
    s.position.set(x, 0.7, z);
    this.addFx(s, 0.4, (f, k) => { s.scale.setScalar(size * (0.4 + k)); s.material.opacity = 1 - k; });
  },

  /* 地上擴散的一圈 */
  shock(x, z, r, color) {
    if (typeof ArcVfx !== 'undefined' && ArcVfx.P) return ArcVfx.shock(x, z, r, color);
    const S = this.shared();
    const m = new THREE.Mesh(S.plane, new THREE.MeshBasicMaterial({ map: S.ringTex, color, transparent: true,
      depthWrite: false, blending: THREE.AdditiveBlending }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.08, z);
    this.addFx(m, 0.45, (f, k) => { m.scale.setScalar(r * 2 * (0.3 + 0.7 * k)); m.material.opacity = 1 - k; });
  },

  /* 預告圈:紅圈會在 dur 秒內填滿 */
  ringMark(x, z, r, color, dur) {
    const g = new THREE.Group();
    const edge = new THREE.Mesh(new THREE.RingGeometry(r * 0.92, r, 40),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8, depthWrite: false }));
    const fill = new THREE.Mesh(new THREE.CircleGeometry(r, 40),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.22, depthWrite: false }));
    [edge, fill].forEach(m => { m.rotation.x = -Math.PI / 2; g.add(m); });
    edge.position.y = 0.06; fill.position.y = 0.05;
    g.position.set(x, 0, z);
    this.fxLayer.add(g);
    this.fx.push({ mesh: g, life: dur, max: dur, update: (f, k) => { fill.scale.setScalar(Math.max(0.01, k)); } });
    return g;
  },

  /* 預告線:衝撞、雷射 */
  lineMark(x, z, ang, len, w, color, dur) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, len),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.3, depthWrite: false }));
    m.rotation.x = -Math.PI / 2;
    m.geometry.translate(0, len / 2, 0);
    const g = new THREE.Group();
    g.add(m);
    g.position.set(x, 0.06, z);
    g.rotation.y = ang;
    m.rotation.z = Math.PI;
    this.fxLayer.add(g);
    this.fx.push({ mesh: g, life: dur, max: dur, update: (f, k) => { m.material.opacity = 0.2 + 0.35 * k; } });
    return g;
  },

  beamMesh(x, z, ang, len, w) {
    len = len || 20; w = w || 0.7;
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.5, len),
      new THREE.MeshBasicMaterial({ color: 0xff70c0, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
    m.geometry.translate(0, 0, len / 2);
    m.position.set(x, 0.6, z);
    m.rotation.y = ang;
    this.scene.add(m);
    return m;
  },

  /* 閃電:兩點之間一條折線 */
  bolt(x1, z1, x2, z2, color) {
    if (typeof ArcVfx !== 'undefined' && ArcVfx.P) return ArcVfx.zap(x1, 0.9, z1, x2, 0.8, z2, color);
    const pts = [];
    const n = 7;
    for (let i = 0; i <= n; i++) {
      const k = i / n;
      const j = i === 0 || i === n ? 0 : (this.rand() - 0.5) * 0.7;
      pts.push(new THREE.Vector3(x1 + (x2 - x1) * k + j, 0.9 + (this.rand() - 0.5) * 0.3, z1 + (z2 - z1) * k + j));
    }
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({ color, transparent: true }));
    this.addFx(line, 0.22, (f, k) => { line.material.opacity = 1 - k; });
    this.puff(x2, z2, color, 1.1);
  },

  /* 地刺 */
  spikeFx(x, z, color) {
    const S = this.shared();
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color, flatShading: true, emissive: color, emissiveIntensity: 0.25 });
    for (let i = 0; i < 4; i++) {
      const c = new THREE.Mesh(S.cone, mat);
      c.scale.set(0.18, 0.9 + this.rand() * 0.5, 0.18);
      c.position.set((this.rand() - 0.5) * 0.7, 0, (this.rand() - 0.5) * 0.7);
      c.rotation.set((this.rand() - 0.5) * 0.4, 0, (this.rand() - 0.5) * 0.4);
      g.add(c);
    }
    g.position.set(x, 0, z);
    /* 招牌自己畫了地刺(回傳 true)就藏起這組共用的錐子 */
    if (typeof ArcVfx !== 'undefined' && ArcVfx.P && ArcVfx.spike(x, z, color) === true) g.visible = false;
    this.addFx(g, 0.6, (f, k) => {
      const up = k < 0.2 ? k / 0.2 : k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1;
      g.children.forEach(c => { c.position.y = c.scale.y * 0.5 * up - 0.1; });
    });
  },

  /* 斬擊:一道弧光 */
  arcFx(x, z, ang, r, color, wide) {
    if (typeof ArcVfx !== 'undefined' && ArcVfx.P) return ArcVfx.slash({ x, z, ang, r, wide: wide || 1.2, color });
    const m = new THREE.Mesh(new THREE.RingGeometry(r * 0.55, r, 32, 1, -(wide || 1.2) / 2, wide || 1.2),
      new THREE.MeshBasicMaterial({ color, transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
    m.rotation.x = -Math.PI / 2;
    const g = new THREE.Group();
    g.add(m);
    g.position.set(x, 0.5, z);
    g.rotation.y = ang - Math.PI / 2;
    m.rotation.z = 0;
    this.addFx(g, 0.3, (f, k) => { m.material.opacity = 1 - k; g.scale.setScalar(0.8 + 0.3 * k); });
  },

  /* ---------- 怪物的 3D 模型(Meshy) ----------
     assets/arcade3d/mon-<type>.js 是 base64 包起來的 GLB(同 pillar.js)。
     每一層開始時只載這一層會出現的怪與這一層的 Boss(全班一起連線,不要一次載 4MB)。
     載好之前、或載不到時,照舊用程式畫的幾何體;模型的大小是量那個幾何體來的,碰撞與手感不變。 */
  MON_MODELS: ['wisp', 'archer', 'bomber', 'brute', 'caster', 'frostbat', 'lavaslug', 'shade', 'knight', 'treant', 'warden', 'jelly', 'hermit', 'windup', 'gearspider', 'whale', 'bellwarden', 'clockmaster', 'mechwarden',
    'sporetoad', 'chomper', 'thundercloud', 'galefalcon', 'mushqueen', 'sporewarden', 'drumbeast', 'skywarden',
    'bookmon', 'inkquill', 'prismling', 'twins', 'owlsage', 'starwarden', 'prismdragon', 'chaostrue'],
  loadMonsters() {
    if (typeof PetRoom === 'undefined' || typeof atob === 'undefined' || typeof document === 'undefined') return;
    const f = this.floor || 1;
    const boss = this.bossType(f);
    this._mon = this._mon || {};
    const need = Object.keys(ARC_ENEMIES).filter(k => ARC_ENEMY_FROM[k] <= f).concat(boss ? [boss] : [])
      .filter(k => this.MON_MODELS.includes(k) && !this._mon[k]);
    if (!need.length) return;
    need.forEach(k => { this._mon[k] = { loading: true }; });
    const drop = k => { delete this._mon[k]; };
    PetRoom.loadJs(PetRoom.GLTF_SRC).then(ok => {
      if (!ok || !THREE.GLTFLoader) { need.forEach(drop); return; }
      need.forEach(k => PetRoom.loadJs(`${ART_BASE}arcade3d/mon-${k}.js`).then(ok2 => {
        const store = window.ARC_MODEL_DATA || {}, b64 = ok2 && store['mon-' + k];
        if (!b64) { drop(k); return; }
        const bin = atob(b64), buf = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
        new THREE.GLTFLoader().parse(buf.buffer, '', g => {
          /* 3.42.0:模型的網格是每一隻共用的(clone 不複製網格),標成 shared:打倒一隻時才不會把整群的網格丟掉、下一格又重傳 */
          g.scene.traverse(m => { if (m.isMesh) { m.castShadow = true; if (m.geometry) m.geometry.userData.shared = true; } });
          /* 有骨架的模型(Meshy 自動綁骨)會帶一段走路動作 */
          let skinned = false;
          g.scene.traverse(m => { if (m.isSkinnedMesh) skinned = true; });
          /* 3.59.2:老師從 Meshy 網站下載的 GLB 有骨架但沒有動作,也要照骨架的方式複製,不然每一隻都會指回第一隻的骨頭 */
          this._mon[k] = { scene: g.scene, box: this.modelBox(g.scene), clip: (g.animations || [])[0] || null, skinned };
        }, err => { console.warn('怪物模型載入失敗,用程式畫的', k, err); drop(k); });
      }));
    });
  },

  /* 把程式畫的身體換成模型:腳踩在原本的最低點,高度是原本的 1.4 倍(比較有份量),
     寬度不超過原本的 1.6 倍;Boss 另有最低身高。材質每隻複製一份,打中閃白時才不會整群一起閃 */
  useMonModel(body, md, e) {
    const T = THREE;
    const pb = new T.Box3().setFromObject(body), ps = pb.getSize(new T.Vector3());
    const ms = md.box.getSize(new T.Vector3()), mc = md.box.getCenter(new T.Vector3());
    const wide = Math.max(ps.x, ps.z, e.r * 2) * 1.6;
    let k = Math.min(ps.y * 1.4 / ms.y, wide / Math.max(ms.x, ms.z));
    const minH = { knight: 2.2, treant: 3.0, warden: 3.2 }[e.type] || (e.boss ? (e.def.gate ? 3.2 : 2.8) * (e.mini ? 0.85 : 1) : 0);   // Boss 要一眼看得出是 Boss
    if (minH) k = Math.max(k, minH / ms.y);
    const m = (md.clip || md.skinned) ? this.cloneSkinned(md.scene) : md.scene.clone(true);
    /* 暗色的怪(影刺客、霧影騎士)在暗地板上會糊掉:補一點自發光墊底 */
    m.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); if (o.material.emissive) { o.material.emissive.setHex(0x16141f); o.userData.em = 0x16141f; } } });
    m.scale.setScalar(k);
    m.position.set(-mc.x * k, pb.min.y - md.box.min.y * k, -mc.z * k);
    body.clear();
    body.add(m);
    if (!md.clip && md.skinned) e.rig = this.procRig(m);
    /* 3.61.4 沒骨架的模型(霧魂、爆裂菇、岩甲蟲、霜翼蝠、熔岩蛞蝓…)整隻左右搖、上下輕微伸縮 */
    if (!md.clip && !md.skinned) {
      const pv = new T.Group();   // 支點放在腳底中間,搖和伸縮時腳才不會離地
      body.remove(m); pv.add(m); body.add(pv);
      pv.position.y = pb.min.y; m.position.y -= pb.min.y;
      e.sway = { m: pv, k: 1 };
    }
    if (md.clip) {
      e.mixer = new T.AnimationMixer(m);
      e.mixer.clipAction(md.clip).play();
      e.mixer.update(Math.random() * md.clip.duration);   // 每隻起步不同拍,不要整群同步踏步
    }
  },

  /* 3.61.3 有骨架、沒動作的模型(老師從 Meshy 網站下載的)用程式擺骨頭:
     人形(有 LeftUpLeg)走路:大腿前後擺、膝蓋彎、手臂反向擺、身體微轉;
     其他(Bone_000… 一串串的觸手、蟹腳、鯨尾、鐘擺)每一節照離根部的距離晚一點擺,看起來像波浪。
     每根骨頭記住原本的姿勢 q0,每一幀 = q0 × 小角度,所以不會越擺越歪 */
  procRig(root) {
    const bones = [];
    root.traverse(o => { if (o.isBone) bones.push(o); });
    if (!bones.length) return null;
    const human = bones.some(b => /LeftUpLeg/.test(b.name));
    const depth = b => { let d = 0, o = b.parent; while (o && o.isBone) { d++; o = o.parent; } return d; };
    const list = bones.map((b, i) => {
      const n = b.name, side = /^Left/.test(n) ? 1 : /^Right/.test(n) ? -1 : 0;
      const kind = !human ? 'chain' : /UpLeg$/.test(n) ? 'thigh' : /Leg$/.test(n) ? 'knee'
        : /Arm$/.test(n) && !/Fore/.test(n) ? 'arm' : /ForeArm$/.test(n) ? 'fore' : /^Spine$/.test(n) ? 'spine' : '';
      return { o: b, q0: b.quaternion.clone(), d: depth(b), side, kind, ph: (i * 2.399) % 6.283 };
    }).filter(x => x.kind && (x.kind !== 'chain' || x.d > 0));
    return { human, list, t: Math.random() * 6 };
  },

  poseRig(e, dt) {
    const R = e.rig, T = THREE;
    R.t += dt;
    const w = R.t * (R.human ? 7 : 3.2), q = this._rq || (this._rq = new T.Quaternion()), eu = this._re || (this._re = new T.Euler());
    R.list.forEach(b => {
      let x = 0, z = 0, y = 0;
      const s = Math.sin(w * (b.kind === 'chain' ? 1 : 1) + (b.side < 0 ? Math.PI : 0));
      if (b.kind === 'thigh') x = s * 0.5;
      else if (b.kind === 'knee') x = Math.max(0, -s) * 0.7;
      else if (b.kind === 'arm') x = -s * 0.4;
      else if (b.kind === 'fore') x = -0.15 - Math.max(0, s) * 0.25;
      else if (b.kind === 'spine') y = Math.sin(w) * 0.08;
      else { x = Math.sin(w - b.d * 0.9 + b.ph * 0.3) * 0.16; z = Math.cos(w * 0.8 - b.d * 0.9 + b.ph) * 0.1; }
      q.setFromEuler(eu.set(x, y, z));
      b.o.quaternion.copy(b.q0).multiply(q);
    });
  },

  /* 模型的外框:有骨架的網格要照骨頭擺好的姿勢算(頂點本身是綁骨前的座標,直接量會差上百倍) */
  modelBox(root) {
    const T = THREE, box = new T.Box3(), v = new T.Vector3();
    root.updateMatrixWorld(true);
    let skinned = false;
    root.traverse(o => {
      if (!o.isSkinnedMesh) return;
      skinned = true;
      o.skeleton.update();
      const pos = o.geometry.attributes.position, step = Math.max(1, Math.floor(pos.count / 2000));
      for (let i = 0; i < pos.count; i += step) {
        v.fromBufferAttribute(pos, i);
        o.boneTransform(i, v);
        box.expandByPoint(v.applyMatrix4(o.matrixWorld));
      }
    });
    return skinned ? box : box.setFromObject(root);
  },

  /* 有骨架的模型不能直接 clone(骨頭還會指向原本那一份):照 SkeletonUtils.clone 的做法重新綁一次 */
  cloneSkinned(src) {
    const c = src.clone(true), map = new Map();
    const walk = (a, b) => { map.set(a, b); a.children.forEach((ch, i) => walk(ch, b.children[i])); };
    walk(src, c);
    src.traverse(a => {
      if (!a.isSkinnedMesh) return;
      const b = map.get(a), sk = a.skeleton;
      b.bind(new THREE.Skeleton(sk.bones.map(x => map.get(x)), sk.boneInverses), a.bindMatrix);
    });
    return c;
  },

  /* ---------- 怪物的長相 ---------- */
  buildEnemyMesh(e) {
    const T = THREE, S = this.shared(), def = e.def;
    const g = new T.Group();
    const body = new T.Group();
    g.add(body);
    const mat = (c, o) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.55, flatShading: true }, o || {}));
    const add = (geo, m, sx, sy, sz, x, y, z) => {
      const o = new T.Mesh(geo, m);
      o.scale.set(sx, sy, sz); o.position.set(x, y, z);
      o.castShadow = true;
      body.add(o);
      return o;
    };
    const eyeMat = new T.MeshBasicMaterial({ color: e.elite ? 0xffd060 : 0xff3a5a });
    const c = def.color;
    switch (def.shape) {
      case 'wisp': {
        add(S.lowSphere, mat(c, { emissive: c, emissiveIntensity: 0.35, transparent: true, opacity: 0.9 }), 0.42, 0.5, 0.42, 0, 0.75, 0);
        add(S.cone, mat(c, { emissive: c, emissiveIntensity: 0.3, transparent: true, opacity: 0.7 }), 0.3, 0.6, 0.3, 0, 0.3, 0).rotation.x = Math.PI;
        add(S.sphere, eyeMat, 0.07, 0.09, 0.07, -0.14, 0.85, 0.36);
        add(S.sphere, eyeMat, 0.07, 0.09, 0.07, 0.14, 0.85, 0.36);
        break;
      }
      case 'archer': {
        const bone = mat(c);
        add(S.cyl, bone, 0.18, 0.55, 0.14, 0, 0.6, 0);
        add(S.lowSphere, bone, 0.24, 0.26, 0.24, 0, 1.08, 0);
        add(S.sphere, eyeMat, 0.05, 0.05, 0.05, -0.08, 1.1, 0.2);
        add(S.sphere, eyeMat, 0.05, 0.05, 0.05, 0.08, 1.1, 0.2);
        const bow = add(S.torus, mat(0x6a4a2a), 0.4, 0.4, 0.4, 0.32, 0.75, 0.15);
        bow.rotation.y = Math.PI / 2;
        add(S.box, mat(0x3a2a3a), 0.5, 0.35, 0.3, 0, 0.25, 0);
        break;
      }
      case 'brute': {
        add(S.lowSphere, mat(c), 0.75, 0.5, 0.9, 0, 0.5, 0);
        const sp = mat(0xd8c8a0);
        for (let i = 0; i < 5; i++) add(S.cone, sp, 0.12, 0.35, 0.12, (i - 2) * 0.22, 0.98, (i % 2) * 0.2 - 0.1);
        add(S.sphere, eyeMat, 0.08, 0.08, 0.08, -0.22, 0.55, 0.82);
        add(S.sphere, eyeMat, 0.08, 0.08, 0.08, 0.22, 0.55, 0.82);
        add(S.cone, sp, 0.1, 0.4, 0.1, -0.3, 0.45, 0.95).rotation.x = Math.PI / 2;
        add(S.cone, sp, 0.1, 0.4, 0.1, 0.3, 0.45, 0.95).rotation.x = Math.PI / 2;
        break;
      }
      case 'caster': {
        add(S.cone, mat(0x2a3a4a), 0.45, 1.1, 0.45, 0, 0.55, 0);
        add(S.lowSphere, mat(0x1a1a24), 0.24, 0.26, 0.24, 0, 1.22, 0);
        add(S.cone, mat(0x2a3a4a), 0.3, 0.45, 0.3, 0, 1.5, -0.05);
        add(S.sphere, eyeMat, 0.05, 0.05, 0.05, -0.08, 1.24, 0.2);
        add(S.sphere, eyeMat, 0.05, 0.05, 0.05, 0.08, 1.24, 0.2);
        const orb = add(S.lowSphere, mat(c, { emissive: c, emissiveIntensity: 0.8 }), 0.14, 0.14, 0.14, 0.42, 1.0, 0.3);
        orb.userData.orb = true;
        break;
      }
      case 'bat': {
        add(S.lowSphere, mat(c, { emissive: c, emissiveIntensity: 0.2 }), 0.3, 0.3, 0.3, 0, 0.8, 0);
        const wing = mat(0x6ab0d8, { emissive: 0x2a5070, emissiveIntensity: 0.3 });
        const wl = add(S.box, wing, 0.55, 0.04, 0.3, -0.38, 0.85, 0); wl.rotation.z = 0.35; wl.userData.wing = -1;
        const wr = add(S.box, wing, 0.55, 0.04, 0.3, 0.38, 0.85, 0); wr.rotation.z = -0.35; wr.userData.wing = 1;
        add(S.cone, mat(0xe0f6ff), 0.06, 0.14, 0.06, -0.1, 1.05, 0.05);
        add(S.cone, mat(0xe0f6ff), 0.06, 0.14, 0.06, 0.1, 1.05, 0.05);
        add(S.sphere, eyeMat, 0.05, 0.05, 0.05, -0.09, 0.86, 0.26);
        add(S.sphere, eyeMat, 0.05, 0.05, 0.05, 0.09, 0.86, 0.26);
        break;
      }
      case 'slug': {
        add(S.lowSphere, mat(0x3a2420), 0.55, 0.32, 0.8, 0, 0.3, 0);
        const lava = mat(c, { emissive: c, emissiveIntensity: 0.6 });
        for (let i = 0; i < 4; i++) add(S.sphere, lava, 0.14, 0.06, 0.14, (i % 2 ? 0.2 : -0.2), 0.58, -0.4 + i * 0.25);
        add(S.cyl, mat(0x3a2420), 0.05, 0.25, 0.05, -0.15, 0.6, 0.6);
        add(S.cyl, mat(0x3a2420), 0.05, 0.25, 0.05, 0.15, 0.6, 0.6);
        add(S.sphere, eyeMat, 0.06, 0.06, 0.06, -0.15, 0.75, 0.6);
        add(S.sphere, eyeMat, 0.06, 0.06, 0.06, 0.15, 0.75, 0.6);
        break;
      }
      case 'shade': {
        add(S.cone, mat(c, { emissive: 0x2a1a4a, emissiveIntensity: 0.4 }), 0.42, 0.9, 0.42, 0, 0.45, 0);
        add(S.lowSphere, mat(0x2a1a3a), 0.26, 0.26, 0.26, 0, 1.0, 0);
        add(S.box, mat(0xc0c0d8), 0.05, 0.05, 0.55, 0.35, 0.7, 0.2);
        add(S.box, mat(0xc0c0d8), 0.05, 0.05, 0.55, -0.35, 0.7, 0.2);
        add(S.sphere, eyeMat, 0.05, 0.03, 0.05, -0.08, 1.02, 0.22);
        add(S.sphere, eyeMat, 0.05, 0.03, 0.05, 0.08, 1.02, 0.22);
        break;
      }
      case 'bomber': {
        add(S.cyl, mat(0xf0e0c0), 0.2, 0.4, 0.2, 0, 0.2, 0);
        const cap = add(S.sphere, mat(c, { emissive: c, emissiveIntensity: 0.15 }), 0.45, 0.32, 0.45, 0, 0.5, 0);
        cap.userData.cap = true;
        const dot = mat(0xfff0d0);
        for (let i = 0; i < 5; i++) {
          const a = i / 5 * Math.PI * 2;
          add(S.sphere, dot, 0.07, 0.04, 0.07, Math.sin(a) * 0.28, 0.7, Math.cos(a) * 0.28);
        }
        add(S.sphere, eyeMat, 0.05, 0.05, 0.05, -0.08, 0.32, 0.19);
        add(S.sphere, eyeMat, 0.05, 0.05, 0.05, 0.08, 0.32, 0.19);
        break;
      }
      case 'knight': {
        const ar = mat(0x4a4660, { metalness: 0.6, roughness: 0.35 });
        add(S.box, ar, 0.8, 0.9, 0.5, 0, 1.0, 0);
        add(S.lowSphere, ar, 0.32, 0.36, 0.32, 0, 1.7, 0);
        add(S.box, new T.MeshBasicMaterial({ color: 0xb090ff }), 0.4, 0.06, 0.05, 0, 1.72, 0.3);
        add(S.box, ar, 0.25, 0.7, 0.25, -0.3, 0.35, 0);
        add(S.box, ar, 0.25, 0.7, 0.25, 0.3, 0.35, 0);
        const sw = add(S.box, mat(0xd0d0ff, { emissive: 0x6a5acd, emissiveIntensity: 0.6, metalness: 0.8 }), 0.12, 0.08, 1.5, 0.6, 1.0, 0.6);
        sw.userData.sword = true;
        add(S.box, mat(c, { side: T.DoubleSide }), 0.9, 1.2, 0.05, 0, 1.0, -0.3);
        break;
      }
      case 'treant': {
        const bark = mat(0x4a3424);
        add(S.cyl, bark, 0.6, 1.6, 0.6, 0, 0.8, 0);
        const leaf = mat(c, { emissive: 0x1a3a10 });
        add(S.lowSphere, leaf, 1.1, 0.8, 1.1, 0, 2.0, 0);
        add(S.lowSphere, leaf, 0.7, 0.6, 0.7, -0.7, 1.8, 0.2);
        add(S.lowSphere, leaf, 0.7, 0.6, 0.7, 0.7, 1.9, -0.2);
        add(S.cyl, bark, 0.12, 1.0, 0.12, -0.75, 1.1, 0.2).rotation.z = 0.9;
        add(S.cyl, bark, 0.12, 1.0, 0.12, 0.75, 1.1, 0.2).rotation.z = -0.9;
        const ey = new T.MeshBasicMaterial({ color: 0xc0ff60 });
        add(S.sphere, ey, 0.1, 0.12, 0.08, -0.2, 1.2, 0.56);
        add(S.sphere, ey, 0.1, 0.12, 0.08, 0.2, 1.2, 0.56);
        break;
      }
      default:
        if (this.deepMesh) this.deepMesh(e, add, mat, eyeMat, S);
        break;
      case 'warden': {
        const eye = add(S.sphere, mat(0xe8e0f0, { roughness: 0.3 }), 1.0, 1.0, 1.0, 0, 1.6, 0);
        eye.userData.eye = true;
        add(S.sphere, new T.MeshBasicMaterial({ color: c }), 0.45, 0.45, 0.2, 0, 1.6, 0.88);
        add(S.sphere, new T.MeshBasicMaterial({ color: 0x100010 }), 0.22, 0.32, 0.1, 0, 1.6, 0.98);
        const rm = mat(c, { emissive: c, emissiveIntensity: 0.5, metalness: 0.5 });
        [1.5, 1.8].forEach((r, i) => {
          const ring = add(S.torus, rm, r, r, r, 0, 1.6, 0);
          ring.userData.spin = i ? -1 : 1;
          ring.rotation.x = i ? 1.2 : 0.3;
        });
        for (let i = 0; i < 6; i++) {
          const a = i / 6 * Math.PI * 2;
          const sp = add(S.cone, rm, 0.14, 0.6, 0.14, Math.sin(a) * 1.05, 1.6 + Math.cos(a) * 1.05, -0.1);
          sp.rotation.z = -a;
        }
        break;
      }
    }
    const md = this._mon && this._mon[e.type];
    if (md && md.scene) {
      try { this.useMonModel(body, md, e); } catch (err) { console.warn('怪物模型擺不上去,用程式畫的', err); }
    }
    /* 精英:腳下金圈;Boss:大一圈暗紅光 */
    if (e.elite || e.boss) {
      const ring = new T.Mesh(new T.RingGeometry(e.r * 1.05, e.r * 1.25, 32),
        new T.MeshBasicMaterial({ color: e.elite ? 0xffd060 : 0xff4a6a, transparent: true, opacity: 0.8, depthWrite: false }));
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.04;
      g.add(ring);
    }
    if (e.elite) body.scale.setScalar(1.3);
    /* 影子 */
    const sh = new T.Sprite(new T.SpriteMaterial({ map: S.glowTex, color: 0x000000, transparent: true, opacity: 0.5, depthWrite: false }));
    sh.scale.set(e.r * 2.4, e.r * 2.4, 1);
    sh.position.y = 0.02;
    g.add(sh);
    g.userData.body = body;
    g.position.set(e.x, 0, e.z);
    /* 打中時閃白:記下原本的自發光 */
    body.traverse(m => { if (m.isMesh && m.material.emissive) m.userData.em = m.material.emissive.getHex(); });
    return g;
  },

  poseEnemy(e, frozen) {
    const g = e.mesh, body = g.userData.body;
    g.position.set(e.x, 0, e.z);
    if (e.face != null) g.rotation.y = this.turnTo(g.rotation.y, e.face, 0.25);
    const t = e.t;
    /* 有走路動作的模型:凍住/暈眩就停格,緩速就走慢一點;不再另外上下彈 */
    if (e.mixer) {
      const dt = Math.min(0.1, t - (e._mt == null ? t : e._mt));
      e._mt = t;
      if (!frozen) e.mixer.update(dt * this.slowK(e));
    }
    if (e.sway && !frozen) {
      const w = t * 6 * this.slowK(e), W = e.sway, fly = ['wisp', 'frostbat', 'thundercloud', 'galefalcon', 'bookmon', 'prismling'].includes(e.type);
      W.m.rotation.z = Math.sin(w) * (fly ? 0.1 : 0.14);
      W.m.rotation.x = Math.sin(w * 0.5) * 0.05;
      const sq = fly ? 0 : Math.abs(Math.cos(w)) * 0.07;
      W.m.scale.set(W.k * (1 + sq * 0.5), W.k * (1 - sq), W.k * (1 + sq * 0.5));
    }
    if (e.rig && !frozen) {
      const dt = Math.min(0.1, t - (e._rt == null ? t : e._rt));
      e._rt = t;
      this.poseRig(e, dt * this.slowK(e));
    }
    const bob = frozen || e.mixer ? 0 : (['wisp', 'frostbat', 'jelly', 'thundercloud', 'galefalcon', 'bookmon', 'prismling'].includes(e.type) ? Math.sin(t * 5) * 0.12 + 0.1 : Math.abs(Math.sin(t * 7)) * 0.06);
    body.position.y = bob + (e.type === 'warden' && !e.mixer ? Math.sin(t * 1.5) * 0.2 : 0) + (e.hop || 0)
      + (e.type === 'thundercloud' || e.type === 'galefalcon' ? 0.6 : e.type === 'bookmon' || e.type === 'prismling' ? 0.45 : 0);
    if (e.type === 'bomber' && e.fuse != null) body.scale.setScalar((e.elite ? 1.3 : 1) * (1 + Math.sin(t * 40) * 0.12));
    if (e.windup || e.winding) body.rotation.z = Math.sin(t * 40) * 0.08; else body.rotation.z = 0;
    body.children.forEach(m => {
      if (m.userData.spin) m.rotation.y += m.userData.spin * 0.04;
      if (m.userData.orb) m.position.y = 1.0 + Math.sin(t * 4) * 0.1;
      if (m.userData.wing) m.rotation.z = -m.userData.wing * (0.35 + Math.sin(t * 18) * 0.5);
      if (m.userData.spinZ) m.rotation.z += 0.05;
      if (m.userData.pend) m.position.x = Math.sin(t * 3) * 0.2;
      if (m.userData.shell) m.scale.y = e.shellT > 0 ? 0.75 : 0.62;
      if (m.userData.flap) m.rotation.z = -m.userData.flap * (0.2 + Math.sin(t * (e.diving ? 6 : 14)) * 0.4);
      if (m.userData.turret && e.plant) m.rotation.y = e.plant.a - (e.face || 0);
    });
    const fl = e.flash > 0;
    if (e.flash > 0) e.flash -= 1 / 60;
    const frz = e.st.freeze && e.st.freeze.t > 0;
    body.traverse(m => {
      if (!m.isMesh || m.userData.em === undefined) return;
      m.material.emissive.setHex(fl ? 0xffffff : frz ? 0x4ab0ff : (g.userData.enrage ? 0x801040 : m.userData.em));
    });
  },

  /* ---------- 畫面 ---------- */
  draw() {
    if (!this.scene) return;
    const p = this.p, k = (this._camK || 1) * (this._camPush || 1);   // _camPush:大招出手時鏡頭推近一下
    /* 鏡頭跟著主角(房間比畫面大很多),走到牆邊才停,不要看到太多牆外的深淵 */
    const cx = Math.max(-this.W + 9, Math.min(this.W - 9, p.x));
    const cz = Math.max(-this.H + 5, Math.min(this.H - 4, p.z));
    const want = new THREE.Vector3(cx, this.CAM.y * k, cz + this.CAM.z * k);
    this.camera.position.lerp(want, this._camInit ? 0.12 : 1);
    this._camInit = true;
    if (this.shake > 0) {
      this.shake -= 1 / 60;
      this.camera.position.x += (Math.random() - 0.5) * 0.25;
      this.camera.position.z += (Math.random() - 0.5) * 0.25;
    }
    this.camera.lookAt(cx, 0, cz);
    this.sun.position.set(p.x - 6, 18, p.z + 8);
    this.sun.target.position.set(p.x, 0, p.z);
    this.sun.target.updateMatrixWorld();
    /* 主角 */
    const hold = this.pHolder;
    hold.position.set(p.x, p.lift || 0, p.z);
    this.pArrow.rotation.y = p.face;
    const blink = p.iframe > 0 && Math.floor(this.time * 20) % 2 === 0;
    this.pBody.visible = !blink;
    const a = this.actor;
    if (a && a.petModel) {
      a._walking = p.moving || !!p.dash;
      a.view = { x: Math.sin(p.face), y: -Math.cos(p.face) };
      a.drawPetModel(this.time, 0, { x: 0, y: 0 });
      a.petModel.rotation.y = p.face;
    } else if (this.pTemp.visible) {
      this.pTemp.position.y = 0.55 + Math.sin(this.time * 3) * 0.06;
    } else if (this.pSprite) {
      this.pSprite.position.y = (p.moving ? Math.abs(Math.sin(this.time * 9)) * 0.12 : 0);
    }
    if (this.motes) this.motes.rotation.y += 0.0008;
    if (this._roomAnim) for (const f of this._roomAnim) f(this.time);   // 牆上水晶、門的火盆、傳送門漩渦
    if (this._floorAnim) for (const f of this._floorAnim) f(this.time); // 地區粒子、地霧、發光層呼吸
    this.renderer.render(this.scene, this.camera);
    ArcUI.project(this.camera, this.renderer.domElement);
  }
};
