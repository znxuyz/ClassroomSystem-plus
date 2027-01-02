/* ============================================================
   地下城迷宮(3.8.0)
   ────────────────────────────────────────────
   一層 = 9×7 格的迷宮。主路線 12 格:起點 → 10 間戰鬥房 → 傳送門,
   另外有分支房(商店一定有、事件一定有、一半機率再多一間營火或事件),
   分支房都是死路,從主路線的戰鬥房旁邊岔出去。
   · 每一間房 52×34 公尺(以前場地的四倍大),鏡頭只看得到大約四分之一。
   · 3.95.0:每層再多一間工坊(kind: 'kiln'),裡面是升級、合成、重鑄三座熔爐的其中一座;
     每三層(1–3、4–6…)三座各出現一次,順序由固定的獨立種子洗牌。排在所有房間的最後面,
     所以舊存檔記的房間編號不會動,同一個種子原本的房間也不會變。
   · 走進沒打過的戰鬥房,出口全部關上;打完 1~3 波 → 選遺物 → 出口打開。
   · 前幾間多半 1 波,後幾間多半 3 波(probs)。怪物數量看樓層、第幾間、這間有幾波(counts)。
   · 第 3、5、8、10 層的第 10 間是 Boss 房,只有 Boss。
   · 第 5 間打完是存檔點。打完第 10 間,傳送門那一間才走得進去。
   迷宮只用自己的種子算(跟 ArcGame.rand 分開),同一個種子永遠蓋出同一座迷宮,
   所以存檔只要記種子和哪幾間打過。
   ============================================================ */

const ArcMaze = {
  GW: 9, GH: 7,
  /* 方向:格子往下(y+1)= 場地的 +z = 畫面下方(南) */
  DIRS: { e: [1, 0], w: [-1, 0], s: [0, 1], n: [0, -1] },
  OPP: { e: 'w', w: 'e', s: 'n', n: 's' },
  /* 小地圖與門的顏色 */
  COLOR: { start: '#6d63a0', fight: '#4f4880', boss: '#ff5a6a', portal: '#d060ff', shop: '#e0b24a', event: '#3fb8a0', camp: '#e07a3a', kiln: '#8a5cff' },
  /* 三座熔爐各自的顏色(門、小地圖);圖和聲音在 ART_BASE + 'arcade/forge-v1/' */
  KILNS: ['upgrade', 'fusion', 'reforge'],
  KILN_COLOR: { upgrade: '#17a8ad', fusion: '#8a5cff', reforge: '#d9482b' },
  KILN_NAME: { upgrade: '升級爐', fusion: '合成爐', reforge: '重鑄爐' },
  KILN_HINT: { upgrade: '走到升級爐旁邊:花金幣把遺物升一階', fusion: '走到合成爐旁邊:把兩件對的遺物熔成一件', reforge: '走到重鑄爐旁邊:花金幣把一件遺物換成別的' },
  colorOf(room) { return (room && room.kind === 'kiln' && this.KILN_COLOR[room.kiln]) || this.COLOR[room.kind]; },
  nameOf(room) { return (room && room.kind === 'kiln' && this.KILN_NAME[room.kiln]) || this.NAME[room.kind]; },
  /* 商店、事件、營火的建築:放大倍數與碰撞半徑(碰到這個半徑才觸發) */
  PROP_SCALE: { shop: 1.4, event: 1.5, camp: 1.5, kiln: 1 },
  PROP_R: { shop: 2.1, event: 2.0, camp: 1.6, kiln: 1.85 },
  PROP_HINT: { shop: '走到商人的攤位旁邊就能買東西', event: '走到石碑旁邊看看會發生什麼', camp: '走到營火旁邊休息' },
  NAME: { start: '起點', fight: '戰鬥房', boss: 'Boss 房', portal: '傳送門', shop: '商店', event: '事件', camp: '營火', kiln: '工坊' },

  /* 41 層起商店有好幾種(3.28.0,規劃文件第 5 節):照房間的種子決定,同一間永遠同一種,
     攤位的樣子和打開的畫面才對得上。一般商店 40%,其他平分 */
  SHOP_TYPES: ['heart', 'forge', 'trade', 'bless'],
  SHOP_NAME: { normal: '商店', heart: '紅心商人', forge: '鐵匠鋪', trade: '以物易物攤', bless: '祝福攤' },
  SHOP_HINT: { heart: '走到紅心商人的攤位旁邊:用這一層的最大生命換遺物', forge: '走到鐵匠鋪旁邊:用金幣把遺物升一階',
    trade: '走到以物易物攤旁邊:拿一件遺物換一件同等級以上的', bless: '走到祝福攤旁邊:用金幣買這一層的祝福' },
  /* 41~60 層只有紅心和鐵匠;61 層起四種都有 */
  shopType(floor, room) {
    if (!room || room.kind !== 'shop' || (floor || 1) <= 40) return 'normal';
    const x = ((room.seed || 0) % 1000) / 1000;
    if (x < 0.4) return 'normal';
    const L = floor > 60 ? this.SHOP_TYPES : this.SHOP_TYPES.slice(0, 2);
    return L[Math.min(L.length - 1, Math.floor((x - 0.4) / 0.6 * L.length))];
  },

  rng(s) {
    return () => {
      s |= 0; s = s + 0x6D2B79F5 | 0;
      let t = Math.imul(s ^ s >>> 15, 1 | s);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  },

  /* 第 d 間(1~10)是 1、2、3 波的機率:第 1 間 70/25/5%,第 10 間 10/35/55% */
  probs(d) {
    const t = (d - 1) / 9, p1 = 0.7 - 0.6 * t, p3 = 0.05 + 0.5 * t;
    return [p1, 1 - p1 - p3, p3];
  },

  /* 這一間每一波幾隻:基數 3 + 0.35×樓層 + 0.45×第幾間;
     只有 1 波的多一點(×1.3)、3 波的每波少一點(×0.7);後面的波各多 1 隻;一波最多 18 隻 */
  counts(f, d, K) {
    const base = 3 + 0.35 * f + 0.45 * d, m = { 1: 1.3, 2: 0.9, 3: 0.7 }[K];
    return Array.from({ length: K }, (_, k) => Math.min(18, Math.round(base * m) + k));
  },

  isBossFloor(f) { return [0, 3, 5, 8].includes(f % 10); },

  gen(floor, seed) {
    for (let a = 0; a < 60; a++) {
      const m = this.tryBuild(this.rng(seed * 9973 + floor * 31 + a * 7919), floor);
      if (m) { m.seed = seed; m.floor = floor; return this.addKiln(m, floor, seed); }
    }
    return this.addKiln(this.line(floor, seed), floor, seed);
  },

  /* 這一層是哪一座熔爐:每三層一組洗牌,種子只看第幾組(跟迷宮、遊戲的亂數都無關,每個人都一樣) */
  kilnKind(floor) {
    const f = Math.max(1, Math.floor(floor || 1)) - 1, R = this.rng(Math.imul(Math.floor(f / 3) + 1, 2654435) ^ 0x3A7F), a = this.KILNS.slice();
    for (let i = 2; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a[f % 3];
  },

  /* 工坊:接在一間戰鬥房旁邊的空格,是死路。用自己的亂數、排在最後一間,不動到原本的房間 */
  addKiln(m, floor, seed) {
    const R = this.rng(Math.imul(seed | 0, 6151) + floor * 389 + 77), rooms = m.rooms, taken = new Set(rooms.map(r => r.x + ',' + r.y));
    const near = ok => {
      const out = [];
      rooms.filter(ok).forEach(r => Object.entries(this.DIRS).forEach(([dir, [dx, dy]]) => {
        const x = r.x + dx, y = r.y + dy;
        if (x >= 0 && y >= 0 && x < this.GW && y < this.GH && r.links[dir] == null && !taken.has(x + ',' + y)) out.push({ r, dir, x, y });
      }));
      return out;
    };
    let c = near(r => r.kind === 'fight' && r.d >= 2 && r.d <= 9);
    if (!c.length) c = near(r => r.kind === 'fight' || r.kind === 'start');
    if (!c.length) c = near(r => r.kind !== 'portal' && r.kind !== 'boss');
    if (!c.length) return m;
    const p = c[Math.floor(R() * c.length)];
    const room = { id: rooms.length, x: p.x, y: p.y, kind: 'kiln', kiln: this.kilnKind(floor), d: 0, parent: p.r.id, links: {}, seed: Math.floor(R() * 1e9) };
    p.r.links[p.dir] = room.id; room.links[this.OPP[p.dir]] = p.r.id;
    rooms.push(room);
    return m;
  },

  tryBuild(R, floor) {
    const GW = this.GW, GH = this.GH, dirs = Object.entries(this.DIRS);
    const key = (x, y) => x + ',' + y;
    const inside = (x, y) => x >= 0 && y >= 0 && x < GW && y < GH;
    /* 主路線:不回頭的隨機走 12 格,走進死路就重走 */
    let path = null;
    for (let tries = 0; tries < 400 && !path; tries++) {
      const p = [[Math.floor(R() * GW), Math.floor(R() * GH)]], used = new Set([key(...p[0])]);
      let ok = true;
      while (p.length < 12) {
        const [x, y] = p[p.length - 1];
        const opts = dirs.map(([, [dx, dy]]) => [x + dx, y + dy]).filter(([a, b]) => inside(a, b) && !used.has(key(a, b)));
        if (!opts.length) { ok = false; break; }
        const n = opts[Math.floor(R() * opts.length)];
        p.push(n); used.add(key(...n));
      }
      if (ok) path = p;
    }
    if (!path) return null;
    const rooms = path.map((c, i) => ({ id: i, x: c[0], y: c[1], kind: i === 0 ? 'start' : i === 11 ? 'portal' : 'fight',
      d: i >= 1 && i <= 10 ? i : 0, links: {} }));
    if (this.isBossFloor(floor)) rooms[10].kind = 'boss';
    const link = (a, b) => {
      const dir = Object.keys(this.DIRS).find(k => a.x + this.DIRS[k][0] === b.x && a.y + this.DIRS[k][1] === b.y);
      a.links[dir] = b.id; b.links[this.OPP[dir]] = a.id;
    };
    for (let i = 1; i < rooms.length; i++) link(rooms[i - 1], rooms[i]);
    const taken = new Set(rooms.map(r => key(r.x, r.y)));
    const branch = (kind, lo, hi) => {
      const cand = [];
      rooms.filter(r => r.kind === 'fight' && r.d >= lo && r.d <= hi).forEach(r =>
        dirs.forEach(([, [dx, dy]]) => {
          const x = r.x + dx, y = r.y + dy;
          if (inside(x, y) && !taken.has(key(x, y))) cand.push({ r, x, y });
        }));
      if (!cand.length) return false;
      const c = cand[Math.floor(R() * cand.length)];
      taken.add(key(c.x, c.y));
      const room = { id: rooms.length, x: c.x, y: c.y, kind, d: 0, parent: c.r.id, links: {} };
      rooms.push(room);
      link(c.r, room);
      return true;
    };
    if (!branch('shop', 3, 7) || !branch('event', 2, 9)) return null;
    if (R() < 0.5) branch(R() < 0.5 ? 'camp' : 'event', 2, 9);
    rooms.forEach(r => {
      if (r.kind !== 'fight') return;
      const p = this.probs(r.d), x = R();
      const K = x < p[0] ? 1 : x < p[0] + p[1] ? 2 : 3;
      r.cnt = this.counts(floor, r.d, K);
      r.elite = r.d >= 4;               // 第 4 間起,最後一波帶精英
      r.big = r.d === 10;               // 一般樓層的第 10 間:精英大波
      r.seed = Math.floor(R() * 1e9);
    });
    rooms.forEach(r => { if (r.seed == null) r.seed = Math.floor(R() * 1e9); });
    return { rooms, start: 0, portal: 11 };
  },

  /* 保險:真的蓋不出來(不會發生)就排成一直線 */
  line(floor, seed) {
    const rooms = Array.from({ length: 12 }, (_, i) => ({ id: i, x: i % 9, y: Math.floor(i / 9) * 2, kind: i === 0 ? 'start' : i === 11 ? 'portal' : 'fight',
      d: i >= 1 && i <= 10 ? i : 0, links: {}, seed: i * 7919 }));
    rooms.forEach(r => { if (r.kind === 'fight') { r.cnt = this.counts(floor, r.d, 1); r.elite = r.d >= 4; r.big = r.d === 10; } });
    if (this.isBossFloor(floor)) rooms[10].kind = 'boss';
    for (let i = 1; i < 12; i++) { rooms[i - 1].links.e = i; rooms[i].links.w = i - 1; }
    rooms[8].links.e = 9; rooms[9].links.w = 8;   // 第二排接起來(位置對不上也沒關係,只有保險用)
    return { rooms, start: 0, portal: 11, seed, floor };
  }
};

/* ---------- 房間的場景與進出(接在 ArcGame 上) ---------- */
Object.assign(ArcGame, {
  DOOR: 2.6,   // 門的半寬(公尺)

  /* 這一層的迷宮與「打過哪幾間、看過哪幾間」 */
  newMaze(seed) {
    this.maze = ArcMaze.gen(this.floor, seed == null ? Math.floor(this.rand() * 1e9) : seed);
    this.mz = { cur: this.maze.start, done: new Set(), used: new Set(), seen: new Set([this.maze.start]) };
  },

  mazeState() {
    const m = this.mz;
    return Object.assign({ seed: this.maze.seed, cur: m.cur, done: [...m.done], used: [...m.used], seen: [...m.seen] }, this.nodeSave());
  },

  /* 讀檔:舊存檔沒有迷宮(以前是「第幾波」)→ 前面幾間當作打過,從第 wave 間開始 */
  loadMaze(sv) {
    const o = sv.maze;
    this.newMaze(o && o.seed != null ? o.seed : Math.floor(this.rand() * 1e9));
    const rooms = this.maze.rooms, m = this.mz;
    if (o) {
      (o.done || []).forEach(id => { if (rooms[id]) m.done.add(id); });
      (o.used || []).forEach(id => { if (rooms[id]) m.used.add(id); });
      (o.seen || []).forEach(id => { if (rooms[id]) m.seen.add(id); });
      m.cur = rooms[o.cur] ? o.cur : this.maze.start;
      this.nodeLoad(o);
    } else {
      const w = Math.max(1, Math.min(10, sv.wave || 1));
      for (let i = 0; i <= w; i++) m.seen.add(i);
      for (let i = 1; i < w; i++) m.done.add(i);
      m.cur = w;
    }
    m.seen.add(m.cur);
  },

  /* 房間的亂數:同一間每次走進來長得一樣 */
  roomRand(room) { return ArcMaze.rng((this.maze.seed | 0) + room.id * 104729 + (room.seed | 0)); },

  /* 走進一間房。side:玩家從這一間的哪一面進來(沒有就站在正中間) */
  enterRoom(id, side, resumed) {
    const room = this.maze.rooms[id];
    if (!room) return;
    if (!resumed) this.grabPickups();
    this.mz.cur = id;
    this.mz.seen.add(id);
    this.room = room;
    this.clearArena();
    this.buildRoom();
    const p = this.p;
    if (side && ArcMaze.DIRS[side]) {
      const [dx, dz] = ArcMaze.DIRS[side];
      p.x = dx * (this.W - 2.2); p.z = dz * (this.H - 2.2);
      p.face = Math.atan2(-dx, -dz);
    } else { p.x = 0; p.z = ['portal', 'shop', 'event', 'camp', 'kiln'].includes(room.kind) ? 5 : 0; p.face = Math.PI; }
    p.moveTarget = null; p.dash = null;
    p.iframe = Math.max(p.iframe || 0, 0.8);
    /* 3.36.32:走進新房間時,角色腳下閃一下特效庫新畫的進房傳送光(只改長相) */
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('arrive_warp', p.x, 1.1, p.z, { size: 2.8, life: 0.65, add: true, track: () => ({ x: p.x, z: p.z }) }); } catch (_) {}
    this._camInit = false;
    this._propArm = true;
    const fight = room.kind === 'fight' || room.kind === 'boss';
    if (fight && !this.mz.done.has(id)) { this.startWave(room.d, resumed); return; }
    this.phase = 'explore';
    if (room.kind === 'kiln') ArcUI.banner(ArcMaze.nameOf(room), ArcMaze.KILN_HINT[room.kiln]);
    else if (['shop', 'event', 'camp'].includes(room.kind) && !this.propUsed(room)) {
      /* 使用者 12/23:碰到攤位/石碑/營火才打開(原本一進房間就跳出來) */
      const st = room.kind === 'shop' ? ArcMaze.shopType(this.floor, room) : 'normal';
      ArcUI.banner(st !== 'normal' ? ArcMaze.SHOP_NAME[st] : ArcMaze.NAME[room.kind], ArcMaze.SHOP_HINT[st] || ArcMaze.PROP_HINT[room.kind]);
    } else if (room.kind === 'portal') {
      ArcUI.banner('傳送門', '走進光圈:結算這一層,或前往下一層');
    } else if (room.kind === 'start' && !resumed && this.mz.done.size === 0) {
      ArcUI.banner(`第 ${this.floor} 層`, '找出口,打完 10 間戰鬥房會出現傳送門');
    }
    ArcUI.refresh();
  },

  /* 換房間前把地上的金幣、補血撿起來(不然走掉就沒了) */
  grabPickups() {
    const p = this.p;
    (this.pickups || []).forEach(k => {
      if (k.kind === 'gold') { p.gold += k.val; this.emit('onGold'); }
      else if (k.kind === 'heart') this.heal(k.val);
      else if (k.kind === 'energy') p.energy = Math.min(this.stat('Energy_Max'), p.energy + k.val);
    });
  },

  doorsOpen() {
    const r = this.room;
    if (!r) return false;
    const fight = r.kind === 'fight' || r.kind === 'boss';
    return !fight || this.mz.done.has(r.id);
  },

  /* 探索時:貼到開著的門就走到隔壁;傳送門房走進光圈就結算 */
  checkDoors() {
    const p = this.p, r = this.room;
    if (!r || this.phase !== 'explore' || !this.doorsOpen()) return;
    if (r.kind === 'portal' && Math.hypot(p.x, p.z) < 1.7) { this.floorCleared(); return; }
    if (ArcMaze.PROP_R[r.kind] && !this.propUsed(r)) {
      const d = Math.hypot(p.x, p.z), R0 = ArcMaze.PROP_R[r.kind] + p.r + 0.4;
      /* 商店、熔爐可以一直進出:關掉之後要先走開一段,再碰才會再打開(不會站在原地一直跳) */
      if (!this._propArm) { if (d > R0 + 0.9) this._propArm = true; }
      else if (d < R0) { this.useProp(r); return; }
    }
    for (const dir in r.links) {
      const to = this.maze.rooms[r.links[dir]];
      if (!to) continue;
      /* 傳送門那一間:十間都打完才進得去 */
      if (to.kind === 'portal' && this.mz.done.size < this.WAVES) continue;
      const [dx, dz] = ArcMaze.DIRS[dir];
      const along = dx ? p.z : p.x;
      if (Math.abs(along) > this.DOOR - 0.2) continue;
      const edge = dx ? dx * p.x : dz * p.z, lim = (dx ? this.W : this.H) - p.r - 0.3;
      if (edge >= lim) { this.travel(dir); return; }
    }
  },

  /* 事件、營火用過就是空房;商店、熔爐同一層可以反覆進出(3.95.0),不會變成「用過」 */
  propUsed(room) { return !['shop', 'kiln'].includes(room.kind) && this.mz.used.has(room.id); },

  /* 碰到商店攤位、事件石碑、營火、熔爐:打開那個畫面 */
  useProp(room) {
    const id = room.id;
    if (room.kind === 'shop' || room.kind === 'kiln') {
      this._propArm = false;
      this._shopType = room.kind === 'shop' ? ArcMaze.shopType(this.floor, room) : 'normal';
      this.betweenWaves(() => {
        this._propArm = false;
        this.phase = 'explore';
        this.saveTower();
        ArcUI.refresh();
      }, room.kind);
      return;
    }
    this._shopType = 'normal';
    this.betweenWaves(() => {
      this.mz.used.add(id);
      this.phase = 'explore';
      this.buildRoom();
      this.saveTower();
      /* 事件「試煉之門」:關掉畫面後這間變成限時戰鬥 */
      if (this._trialGo) { this._trialGo = false; this.startTrial(); }
      ArcUI.refresh();
    }, room.kind);
  },

  travel(dir) {
    const to = this.room && this.room.links[dir];
    if (to == null) return;
    this.phase = 'move';
    ArcUI.fade();
    this.later.push({ t: 0.22, fn: () => this.enterRoom(to, ArcMaze.OPP[dir]) });
  },

  /* 一間房打完、遺物選好:出口打開、存檔(第 5 間打完是存檔點) */
  roomDone(id) {
    this.mz.done.add(id);
    this.phase = 'explore';
    this.buildRoom();
    this.saveTower();
    const n = this.mz.done.size;
    if (n >= this.WAVES) ArcUI.banner('傳送門打開了', '看小地圖,走到傳送門那一間');
    else ArcUI.banner('出口打開了', n === 5 ? '存檔點:之後力竭會回到這裡' : `還有 ${this.WAVES - n} 間戰鬥房`);
    ArcUI.refresh();
  },

  /* ---------- 房間的樣子:牆(有門的地方留缺口)、門、柱子、房間擺設 ---------- */
  buildRoom() {
    const T = THREE, room = this.room;
    if (!room || !this.world) return;
    this.dropKiln();
    if (this.roomGrp) { this.disposeTree(this.roomGrp); this.world.remove(this.roomGrp); }
    const grp = this.roomGrp = new T.Group();
    this.world.add(grp);
    this._roomAnim = null;
    const band = this.band || this.BANDS[0];
    const W = this.W, H = this.H, D = this.DOOR, open = this.doorsOpen();
    /* 牆、門、傳送門的樣子在 03d-room-art.js;這裡只決定擺在哪裡 */
    this._doors = [];
    const art = this._art = { T, band, theme: this.theme, grit: ArcRoomDecor.grit(this), kit: ArcRoomDecor.kit(this), noCast: this.gfx === 'mid', low: this.low, glowMat: (c, o) => this.glowMat(c, o), glowTex: this.shared().glowTex, anim: [] };
    art.mats = ArcRoomArt.mats(art);
    this._roomAnim = art.anim;
    const segs = [];
    const wall = (w, d, x, z) => segs.push({ w, d, x, z });
    /* 四面牆:有門的那一面拆成兩段 */
    const side = (dir) => {
      const has = room.links[dir] != null;
      const horiz = dir === 'n' || dir === 's';
      const len = horiz ? W * 2 + 1.2 : H * 2, half = len / 2;
      const pos = horiz ? (dir === 'n' ? -H - 0.3 : H + 0.3) : (dir === 'w' ? -W - 0.3 : W + 0.3);
      if (!has) { horiz ? wall(len, 0.6, 0, pos) : wall(0.6, len, pos, 0); return; }
      const seg = half - D, c = D + seg / 2;
      if (horiz) { wall(seg, 0.6, -c, pos); wall(seg, 0.6, c, pos); }
      else { wall(0.6, seg, pos, -c); wall(0.6, seg, pos, c); }
      this.buildDoor(grp, dir, pos, open, this.maze.rooms[room.links[dir]]);
    };
    /* 這一區自己的模型(03h-room-region.js);還沒載好就用 03d 的城牆 */
    const rk = this._regKit = typeof ArcRegion !== 'undefined' ? ArcRegion.of(this) : null;
    ['n', 's', 'w', 'e'].forEach(side);
    const cx = W + 0.3, cz = H + 0.3;
    if (rk) ArcRegion.walls(this, rk, segs, this.roomRand(room));
    else ArcRoomArt.walls(art, grp, segs, [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => ({ x: a * cx, z: b * cz })), this.roomRand(room));
    /* 柱子:同一間每次一樣(房間自己的種子),避開門口、正中間。
       這裡只決定擺哪裡(碰撞);長相在 03e-room-decor.js */
    const R = this.roomRand(room);
    this.pillars = [];
    const kind = room.kind;
    const n = kind === 'fight' ? 4 + Math.floor(R() * 5) : kind === 'boss' ? 4 : kind === 'start' ? 2 : 2 + Math.floor(R() * 2);
    const doors = Object.keys(room.links).map(d => { const [dx, dz] = ArcMaze.DIRS[d]; return { x: dx * W, z: dz * H }; });
    for (let i = 0; i < n * 10 && this.pillars.length < n; i++) {
      const x = (R() * 2 - 1) * (W - 4), z = (R() * 2 - 1) * (H - 3.5);
      if (Math.hypot(x, z) < (kind === 'fight' ? 4 : 7)) continue;
      if (doors.some(d => Math.hypot(d.x - x, d.z - z) < 8)) continue;
      if (this.pillars.some(p => Math.hypot(p.x - x, p.z - z) < 5)) continue;
      const big = R() < 0.3;
      this.pillars.push({ x, z, r: big ? 1.15 : 0.75 });
    }
    this.buildProp(grp, room);
    /* 柱子、牆邊擺設的模型,然後重畫這一間的地板(影子、門口的光都烘進去) */
    ArcRoomDecor.room(this, grp, room, art);
    ArcRoomDecor.paint(this, room, this._floorImg);
  },

  /* 門:石柱、拱門、拱心寶石、門檻箭頭;關著的時候放下鐵柵欄(樣子在 03d-room-art.js) */
  buildDoor(grp, dir, pos, open, to) {
    const T = THREE, D = this.DOOR;
    const horiz = dir === 'n' || dir === 's';
    const g = new T.Group();
    if (horiz) g.position.set(0, 0, pos); else { g.position.set(pos, 0, 0); g.rotation.y = Math.PI / 2; }
    const lockedPortal = to && to.kind === 'portal' && this.mz.done.size < this.WAVES;
    const isOpen = open && !lockedPortal;
    const hexOf = s => parseInt(s.slice(1), 16);
    const known = to && (this.mz.seen.has(to.id) || ['shop', 'event', 'camp', 'portal', 'kiln'].includes(to.kind));
    const color = !isOpen ? 0xff4a5a : known && to.kind !== 'fight' && to.kind !== 'start' ? hexOf(ArcMaze.colorOf(to)) : 0xffd060;
    const inward = dir === 'n' || dir === 'w' ? 1 : -1;   // 群組自己的 z 方向上,房間在哪一邊
    ArcRoomArt.door(this._art, g, { D, color, isOpen, inward, lowArch: dir === 's', region: this._regKit ? ArcRegion.CFG[this.theme.id] : null });
    if (this._regKit) ArcRegion.door(this, dir, pos, color);
    /* 門口透進來的光,地板畫布要用(03e-room-decor.js) */
    const lim = k => Math.sign(k) * (Math.abs(k) - 0.6);
    this._doors.push(horiz ? { x: 0, z: lim(pos), color } : { x: lim(pos), z: 0, color });
    grp.add(g);
  },

  /* 房間中間的擺設:商店攤位、事件石碑、營火、傳送門 */
  buildProp(grp, room) {
    const T = THREE, S = this.shared(), kind = room.kind;
    if (!['shop', 'event', 'camp', 'portal', 'kiln'].includes(kind)) return;
    const used = this.propUsed(room);
    const col = parseInt(ArcMaze.colorOf(room).slice(1), 16);
    const g = new T.Group();
    const stone = new T.MeshStandardMaterial({ color: (this.band || this.BANDS[0]).wall, roughness: 0.8, flatShading: true });
    const glow = (y, s, o) => { const sp = new T.Sprite(this.glowMat(col, used ? 0.25 : (o || 0.8))); sp.scale.setScalar(s); sp.position.y = y; g.add(sp); return sp; };
    if (kind === 'portal') {
      ArcRoomArt.portal(this._art, g, col);
    } else if (kind === 'kiln') {
      this.buildKiln(g, room, col);
    } else if ((this._propShop = kind === 'shop' ? ArcMaze.shopType(this.floor, room) : 'normal', ArcRoomDecor.special(this, g, kind, used, col, this._art))) {
      /* 商店攤位、事件石碑、營火的樣子在 03e-room-decor.js */
    } else if (kind === 'shop') {
      const table = new T.Mesh(new T.BoxGeometry(3.2, 0.9, 1.4), stone);
      table.position.y = 0.45; table.castShadow = true;
      g.add(table);
      [-0.9, 0, 0.9].forEach((x, i) => {
        const m = new T.Mesh(S.lowSphere, new T.MeshStandardMaterial({ color: [0xffd060, 0x8fe8ff, 0xff8aa0][i], emissive: used ? 0x000000 : 0x332200 }));
        m.scale.setScalar(0.28); m.position.set(x, 1.15, 0);
        g.add(m);
      });
      glow(2.4, 2.2);
    } else if (kind === 'event') {
      const ob = new T.Mesh(new T.CylinderGeometry(0.35, 0.7, 3, 5), stone);
      ob.position.y = 1.5; ob.castShadow = true;
      g.add(ob);
      glow(3.3, 2.4);
    } else {
      for (let i = 0; i < 5; i++) {
        const log = new T.Mesh(new T.CylinderGeometry(0.14, 0.14, 1.4, 6), new T.MeshStandardMaterial({ color: 0x5a3a24, roughness: 1 }));
        log.rotation.z = Math.PI / 2; log.rotation.y = i / 5 * Math.PI;
        log.position.y = 0.16;
        g.add(log);
      }
      if (!used) {
        const fire = new T.Mesh(S.cone, new T.MeshBasicMaterial({ color: 0xff9a3a, transparent: true, opacity: 0.85, blending: T.AdditiveBlending, depthWrite: false }));
        fire.scale.set(0.5, 1.2, 0.5); fire.position.y = 0.8;
        g.add(fire);
      }
      glow(1, 3);
    }
    if (kind !== 'portal') {
      const k = ArcMaze.PROP_SCALE[kind];
      g.scale.setScalar(k);
      (this._specialLights || []).forEach(L => { L.r *= k; L.x *= k; L.z *= k; });
      this.pillars.push({ x: 0, z: 0, r: ArcMaze.PROP_R[kind], prop: true });
    }
    grp.add(g);
  },

  /* 小地圖要的資料:看過的房間 + 看過的房間旁邊還沒去過的(只畫外框) */
  mapRooms() {
    if (!this.maze || !this.mz) return [];
    const m = this.mz, rooms = this.maze.rooms, out = new Map();
    m.seen.forEach(id => out.set(id, { r: rooms[id], known: true }));
    m.seen.forEach(id => Object.values(rooms[id].links).forEach(n => { if (!out.has(n)) out.set(n, { r: rooms[n], known: false }); }));
    return [...out.values()];
  }
});
