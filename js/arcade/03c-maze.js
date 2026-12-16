/* ============================================================
   地下城迷宮(3.8.0)
   ────────────────────────────────────────────
   一層 = 9×7 格的迷宮。主路線 12 格:起點 → 10 間戰鬥房 → 傳送門,
   另外有分支房(商店一定有、事件一定有、一半機率再多一間營火或事件),
   分支房都是死路,從主路線的戰鬥房旁邊岔出去。
   · 每一間房 52×34 公尺(以前場地的四倍大),鏡頭只看得到大約四分之一。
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
  COLOR: { start: '#6d63a0', fight: '#4f4880', boss: '#ff5a6a', portal: '#d060ff', shop: '#e0b24a', event: '#3fb8a0', camp: '#e07a3a' },
  NAME: { start: '起點', fight: '戰鬥房', boss: 'Boss 房', portal: '傳送門', shop: '商店', event: '事件', camp: '營火' },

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
      if (m) { m.seed = seed; m.floor = floor; return m; }
    }
    return this.line(floor, seed);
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
    return { seed: this.maze.seed, cur: m.cur, done: [...m.done], used: [...m.used], seen: [...m.seen] };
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
    } else { p.x = 0; p.z = room.kind === 'portal' ? 5 : 0; p.face = Math.PI; }
    p.moveTarget = null; p.dash = null;
    p.iframe = Math.max(p.iframe || 0, 0.8);
    this._camInit = false;
    const fight = room.kind === 'fight' || room.kind === 'boss';
    if (fight && !this.mz.done.has(id)) { this.startWave(room.d, resumed); return; }
    this.phase = 'explore';
    if (['shop', 'event', 'camp'].includes(room.kind) && !this.mz.used.has(id)) {
      this.later.push({ t: 0.35, fn: () => {
        if (this.mz.cur !== id || this.phase !== 'explore') return;
        this.betweenWaves(() => {
          this.mz.used.add(id);
          this.phase = 'explore';
          this.buildRoom();
          this.saveTower();
          ArcUI.refresh();
        }, room.kind);
      } });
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
    if (this.roomGrp) { this.disposeTree(this.roomGrp); this.world.remove(this.roomGrp); }
    const grp = this.roomGrp = new T.Group();
    this.world.add(grp);
    this._portal = null;
    const band = this.band || this.BANDS[0];
    const W = this.W, H = this.H, D = this.DOOR, open = this.doorsOpen();
    const wallMat = new T.MeshStandardMaterial({ color: band.wall, roughness: 0.9, flatShading: true });
    const glowMat = new T.MeshBasicMaterial({ color: band.glow });
    const wall = (w, d, x, z) => {
      if (w <= 0.05 || d <= 0.05) return;
      const m = new T.Mesh(new T.BoxGeometry(w, 1.1, d), wallMat);
      m.position.set(x, 0.55, z);
      m.castShadow = true; m.receiveShadow = true;
      grp.add(m);
      /* 牆頂的符文光條:長的那一邊整條,薄的那一邊三成寬 */
      const top = new T.Mesh(new T.BoxGeometry(w > d ? w : w * 0.3, 0.06, w > d ? d * 0.3 : d), glowMat);
      top.position.set(x, 1.13, z);
      grp.add(top);
    };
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
    ['n', 's', 'w', 'e'].forEach(side);
    /* 柱子:同一間每次一樣(房間自己的種子),避開門口、正中間 */
    const R = this.roomRand(room);
    this.pillars = [];
    const kind = room.kind;
    const n = kind === 'fight' ? 4 + Math.floor(R() * 5) : kind === 'boss' ? 4 : kind === 'start' ? 2 : 2 + Math.floor(R() * 2);
    const pMat = new T.MeshStandardMaterial({ color: band.wall, roughness: 0.8, flatShading: true });
    const doors = Object.keys(room.links).map(d => { const [dx, dz] = ArcMaze.DIRS[d]; return { x: dx * W, z: dz * H }; });
    for (let i = 0; i < n * 10 && this.pillars.length < n; i++) {
      const x = (R() * 2 - 1) * (W - 4), z = (R() * 2 - 1) * (H - 3.5);
      if (Math.hypot(x, z) < (kind === 'fight' ? 4 : 7)) continue;
      if (doors.some(d => Math.hypot(d.x - x, d.z - z) < 8)) continue;
      if (this.pillars.some(p => Math.hypot(p.x - x, p.z - z) < 5)) continue;
      const big = R() < 0.3;
      const p = { x, z, r: big ? 1.15 : 0.75 };
      this.pillars.push(p);
      const m = new T.Mesh(new T.CylinderGeometry(big ? 1.1 : 0.7, big ? 1.25 : 0.85, 2.4, 7), pMat);
      m.position.set(x, 1.2, z);
      m.castShadow = true; m.receiveShadow = true;
      grp.add(m);
      const rg = new T.Mesh(new T.TorusGeometry(big ? 1.18 : 0.78, 0.05, 6, 24), glowMat);
      rg.rotation.x = Math.PI / 2;
      rg.position.set(x, 1.6, z);
      grp.add(rg);
    }
    this.buildProp(grp, room);
  },

  /* 門:兩根門柱 + 地上的光條。關著的時候中間是一排紅色光柵(擋路) */
  buildDoor(grp, dir, pos, open, to) {
    const T = THREE, S = this.shared(), D = this.DOOR;
    const horiz = dir === 'n' || dir === 's';
    const g = new T.Group();
    if (horiz) g.position.set(0, 0, pos); else { g.position.set(pos, 0, 0); g.rotation.y = Math.PI / 2; }
    const lockedPortal = to && to.kind === 'portal' && this.mz.done.size < this.WAVES;
    const isOpen = open && !lockedPortal;
    const hexOf = s => parseInt(s.slice(1), 16);
    const known = to && (this.mz.seen.has(to.id) || ['shop', 'event', 'camp', 'portal'].includes(to.kind));
    const color = !isOpen ? 0xff4a5a : known && to.kind !== 'fight' && to.kind !== 'start' ? hexOf(ArcMaze.COLOR[to.kind]) : 0xffd060;
    const postMat = new T.MeshStandardMaterial({ color: (this.band || this.BANDS[0]).wall, roughness: 0.7, flatShading: true });
    [-1, 1].forEach(s => {
      const m = new T.Mesh(new T.BoxGeometry(0.9, 2.2, 0.9), postMat);
      m.position.set(s * (D + 0.3), 1.1, 0);
      m.castShadow = true;
      g.add(m);
      const cap = new T.Sprite(this.glowMat(color, 0.9));
      cap.scale.setScalar(1.3);
      cap.position.set(s * (D + 0.3), 2.5, 0);
      g.add(cap);
    });
    const strip = new T.Mesh(S.plane, new T.MeshBasicMaterial({ color, transparent: true, opacity: isOpen ? 0.55 : 0.35,
      depthWrite: false, blending: T.AdditiveBlending }));
    strip.rotation.x = -Math.PI / 2;
    strip.scale.set(D * 2, 1.6, 1);
    strip.position.set(0, 0.04, 0);
    g.add(strip);
    if (!isOpen) {
      const barMat = new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.75, depthWrite: false, blending: T.AdditiveBlending });
      for (let i = 0; i < 7; i++) {
        const b = new T.Mesh(new T.BoxGeometry(0.08, 1.8, 0.08), barMat);
        b.position.set(-D + (i + 0.5) * (D * 2 / 7), 0.9, 0);
        g.add(b);
      }
    }
    grp.add(g);
  },

  /* 房間中間的擺設:商店攤位、事件石碑、營火、傳送門 */
  buildProp(grp, room) {
    const T = THREE, S = this.shared(), kind = room.kind;
    if (!['shop', 'event', 'camp', 'portal'].includes(kind)) return;
    const used = this.mz.used.has(room.id);
    const col = parseInt(ArcMaze.COLOR[kind].slice(1), 16);
    const g = new T.Group();
    const stone = new T.MeshStandardMaterial({ color: (this.band || this.BANDS[0]).wall, roughness: 0.8, flatShading: true });
    const glow = (y, s, o) => { const sp = new T.Sprite(this.glowMat(col, used ? 0.25 : (o || 0.8))); sp.scale.setScalar(s); sp.position.y = y; g.add(sp); return sp; };
    if (kind === 'portal') {
      const ring = new T.Mesh(new T.TorusGeometry(1.6, 0.16, 8, 40), new T.MeshBasicMaterial({ color: col }));
      ring.position.y = 1.9;
      g.add(ring);
      const disc = new T.Mesh(new T.CircleGeometry(1.5, 40), new T.MeshBasicMaterial({ color: 0xa040ff, transparent: true, opacity: 0.45,
        depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide }));
      disc.position.y = 1.9;
      g.add(disc);
      const base = new T.Mesh(new T.RingGeometry(1.2, 1.9, 40), new T.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.6, depthWrite: false }));
      base.rotation.x = -Math.PI / 2; base.position.y = 0.05;
      g.add(base);
      glow(1.9, 5, 0.7);
      this._portal = { ring, disc };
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
    grp.add(g);
    if (kind !== 'portal') this.pillars.push({ x: 0, z: 0, r: kind === 'shop' ? 1.5 : 0.8 });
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
