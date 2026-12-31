/* 房間的樣子做細一點:石磚牆、拱門、終點傳送門。
   只管「長什麼樣子」,碰撞、門開關、走過門都還是 03c-maze.js 在管。
   牆磚、城垛、扶壁都用 InstancedMesh(一種東西一次畫完),手機也跑得動。
   ctx = { T: THREE, band, low, glowMat(color, opacity), glowTex, anim: [] }
   anim 裡放每一格畫面要跑的小動畫 f(time),引擎的 draw() 會一個一個叫。 */
const ArcRoomArt = {
  /* 同一間房共用的材質:顏色跟著這一層的色調走 */
  mats(ctx) {
    const T = ctx.T, b = ctx.band, th = ctx.theme;   // th:地區(03e-room-decor.js),有的話牆用地區的石頭顏色
    const mix = (a, c, k) => new T.Color(a).lerp(new T.Color(c), k);
    /* ctx.grit:石頭紋理(03e-room-decor.js,中、高畫質才有) */
    const std = (color, extra) => new T.MeshStandardMaterial(Object.assign({ color, roughness: 0.88, flatShading: true }, ctx.grit ? { map: ctx.grit } : {}, extra || {}));
    /* 地區的石色是「畫面上看到的顏色」(sRGB),材質要的是線性的,先換過去;不然畫出來會淡一大截 */
    const lin = hex => new T.Color(hex).convertSRGBToLinear();
    return {
      dark: std(th ? lin(th.wallDark) : mix(b.wall, 0x000000, 0.25)),
      stone: std(0xffffff),                          // 牆磚:顏色放在每一塊磚自己身上
      stoneCol: th ? lin(th.wall) : mix(b.wall, b.line, 0.38),
      light: std(th ? lin(th.wallCap) : mix(b.wall, b.line, 0.62)),
      iron: std(0x2a2630, { roughness: 0.45, metalness: 0.7 }),
      glow: new T.MeshBasicMaterial({ color: b.glow }),
      glowAdd: (color, opacity) => new T.MeshBasicMaterial({ color, transparent: true, opacity: opacity == null ? 0.8 : opacity,
        depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide })
    };
  },

  /* 一堆一樣形狀的東西 → 一個 InstancedMesh。list 每一項 {x,y,z,sx,sy,sz,ry,c} */
  inst(ctx, geo, mat, list, shadow) {
    const T = ctx.T;
    if (!list.length) return null;
    const m = new T.InstancedMesh(geo, mat, list.length);
    const o = new T.Object3D();
    list.forEach((it, i) => {
      o.position.set(it.x, it.y, it.z);
      o.rotation.set(it.rx || 0, it.ry || 0, it.rz || 0);
      o.scale.set(it.sx || 1, it.sy || 1, it.sz || 1);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      if (it.c && m.setColorAt) m.setColorAt(i, it.c);
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.castShadow = !!shadow && !ctx.noCast; m.receiveShadow = true;   // noCast:中畫質不算牆和柱子的即時影子(已烘在地板)
    return m;
  },

  /* 四面牆。segs:每一段牆 {w, d, x, z}(跟原本的方塊一樣大),corners:四個角落 */
  walls(ctx, grp, segs, corners, R) {
    const T = ctx.T, M = ctx.mats;
    const box = new T.BoxGeometry(1, 1, 1);
    const blocks = [], plinth = [], caps = [], merlons = [], buttress = [], roofs = [], runes = [], gems = [], lights = [], kitWalls = [];
    const base = M.stoneCol;
    const shade = k => base.clone().multiplyScalar(k);
    segs.forEach(s => {
      if (s.w <= 0.05 || s.d <= 0.05) return;
      const alongX = s.w > s.d, L = alongX ? s.w : s.d, t = alongX ? s.d : s.w;
      /* 牆往房間裡的方向(+1 / -1) */
      const inward = alongX ? -Math.sign(s.z) : -Math.sign(s.x);
      const at = (u, y, v, it) => Object.assign(alongX ? { x: s.x + u, y, z: s.z + v } : { x: s.x + v, y, z: s.z + u }, it || {});
      const dim = (along, h, thick) => alongX ? { sx: along, sy: h, sz: thick } : { sx: thick, sy: h, sz: along };
      /* 底座:比牆厚一點、顏色深 */
      plinth.push(at(0, 0.11, 0, dim(L, 0.22, t + 0.24)));
      /* Blender 的牆段(兩排錯縫倒角石磚 + 壓頂,長 2、厚 0.6):照長度平均分段 */
      if (ctx.kit && ctx.kit.wall) {
        const n = Math.max(1, Math.round(L / 2)), seg = L / n;
        for (let i = 0; i < n; i++) {
          const u = -L / 2 + seg * (i + 0.5);
          kitWalls.push(at(u, 0.12, 0, { sx: seg / 2 * (alongX ? 1 : 1), sy: 1, sz: t / 0.6, ry: alongX ? (inward > 0 ? 0 : Math.PI) : (inward > 0 ? Math.PI / 2 : -Math.PI / 2), c: shade(0.9 + R() * 0.2) }));   // 模型正面(+z)朝房間裡,背面沒做
        }
      }
      /* 兩排石磚:長短不一、錯縫,每塊深淺有一點不同 */
      if (!(ctx.kit && ctx.kit.wall)) [0.42, 0.82].forEach((y, row) => {
        let u = -L / 2 + (row ? R() * 0.7 : 0);
        if (row) {   // 第二排先補一塊短的,讓縫錯開
          const first = u + L / 2;
          if (first > 0.15) blocks.push(at(-L / 2 + first / 2, y, 0, Object.assign(dim(first - 0.04, 0.38, t), { c: shade(0.85 + R() * 0.25) })));
        }
        while (u < L / 2 - 0.1) {
          const len = Math.min(1.1 + R() * 1.1, L / 2 - u);
          const bulge = (R() - 0.5) * 0.05;
          blocks.push(at(u + len / 2, y, inward * bulge, Object.assign(dim(len - 0.05, 0.38, t), { c: shade(0.82 + R() * 0.3) })));
          u += len;
        }
      });
      /* 壓頂石 + 城垛(用 Blender 牆段時壓頂已經在模型裡) */
      if (!(ctx.kit && ctx.kit.wall)) caps.push(at(0, 1.09, 0, dim(L, 0.14, t + 0.18)));
      for (let u = -L / 2 + 0.6; u < L / 2 - 0.3; u += 1.9) merlons.push(at(u + 0.35, 1.3, 0, dim(0.7, 0.28, t - 0.1)));
      /* 底座上的符文光(一段一段),在牆的內側 */
      for (let u = -L / 2 + 0.3; u < L / 2 - 0.5; u += 1.3) runes.push(at(u + 0.45, 0.235, inward * (t / 2 + 0.08), dim(0.9, 0.03, 0.05)));
      /* 扶壁:每隔一段一根,頂上尖帽,內側有一顆發光水晶 */
      const nB = Math.max(0, Math.floor(L / 6.2));
      for (let i = 1; i <= nB; i++) {
        const u = -L / 2 + i * (L / (nB + 1));
        buttress.push(at(u, 0.78, 0, dim(0.95, 1.56, t + 0.5)));
        roofs.push(at(u, 1.78, 0, Object.assign(dim(0.95, 0.45, t + 0.5), { ry: alongX ? Math.PI / 4 : Math.PI / 4 })));
        const g = at(u, 1.05, inward * (t / 2 + 0.32));
        gems.push(Object.assign({}, g, { sx: 0.14, sy: 0.22, sz: 0.14 }));
        lights.push(g);
      }
    });
    /* 四個角落的小塔 */
    (corners || []).forEach(c => {
      buttress.push({ x: c.x, y: 0.95, z: c.z, sx: 1.6, sy: 1.9, sz: 1.6 });
      roofs.push({ x: c.x, y: 2.15, z: c.z, sx: 1.6, sy: 0.6, sz: 1.6, ry: Math.PI / 4 });
    });
    const roofGeo = new T.ConeGeometry(0.72, 1, 4);
    const gemGeo = new T.OctahedronGeometry(1, 0);
    if (kitWalls.length) {
      const kM = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, flatShading: true, map: (ctx.grit && ArcRoomDecor.kitGrit({ gfx: ctx.low ? 'low' : 'high' })) || null });
      const km = this.inst(ctx, ctx.kit.wall, kM, kitWalls, true);
      if (km) { km.frustumCulled = false; grp.add(km); }
    }
    [this.inst(ctx, box, M.dark, plinth, false),
     this.inst(ctx, box, M.stone, blocks, true),
     this.inst(ctx, box, M.light, caps, true),
     this.inst(ctx, box, M.light, merlons, true),
     this.inst(ctx, box, M.stone, buttress.map(b => Object.assign(b, { c: shade(0.95) })), true),
     this.inst(ctx, roofGeo, M.light, roofs, true),
     this.inst(ctx, box, M.glowAdd(ctx.band.glow, ctx.theme ? 0.45 : 0.85), runes, false),
     this.inst(ctx, gemGeo, M.glow, gems, false)].forEach(m => m && grp.add(m));
    /* 水晶的光暈:全部放在一個 Points 裡,一次畫完,會微微閃 */
    if (lights.length && ctx.glowTex) {
      const pts = new T.BufferGeometry();
      pts.setAttribute('position', new T.Float32BufferAttribute(lights.flatMap(l => [l.x, l.y, l.z]), 3));
      const pm = new T.PointsMaterial({ map: ctx.glowTex, color: ctx.band.glow, size: ctx.low ? 1.6 : 2.2, transparent: true,
        opacity: 0.75, depthWrite: false, blending: T.AdditiveBlending });
      grp.add(new T.Points(pts, pm));
      ctx.anim.push(t => { pm.opacity = 0.6 + Math.sin(t * 2.3) * 0.08 + Math.sin(t * 7.1) * 0.04; });
    }
  },

  /* 門:石柱 + 弧形拱門 + 拱心發光寶石 + 火盆 + 地上的門檻和箭頭。
     關著的時候放下鐵柵欄,前面一層紅色光幕。
     inward:+1 / -1,房間裡面在門的哪一邊(群組自己的 z 方向) */
  /* 高畫質:套件裡的模型(頂點色 = 遮蔽與每塊深淺),乘上這一區的石色、貼石紋 */
  kitMesh(ctx, g, geo, color) {
    const T = ctx.T;
    const m = new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, color, roughness: 0.85, flatShading: true, map: ArcRoomDecor.kitGrit({ gfx: 'high' }) }));
    m.castShadow = true; m.receiveShadow = true; g.add(m); return m;
  },

  door(ctx, g, o) {
    const T = ctx.T, M = ctx.mats, D = o.D, col = o.color, inward = o.inward;
    const add = (geo, mat, x, y, z, shadow) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); if (shadow) m.castShadow = true; g.add(m); return m; };
    const kit = o.region || (ctx.kit && ctx.kit.doorFrame && D === 2.6 ? ctx.kit : null);   // 模型照 DOOR = 2.6 做的
    if (kit && !o.region) this.kitMesh(ctx, g, o.lowArch ? kit.doorFrameLow : kit.doorFrame, M.light.color.clone().multiplyScalar(1.15));
    const box = (w, h, d) => new T.BoxGeometry(w, h, d);
    const runeMat = M.glowAdd(col, 0.85);
    const px = D + 0.35;
    /* 門檻:深色石板,中間一條發光線 */
    add(box(D * 2 + 0.8, 0.08, 1.5), M.dark, 0, 0.04, 0);
    const seam = add(new T.PlaneGeometry(D * 2, 0.14), runeMat, 0, 0.09, 0);
    seam.rotation.x = -Math.PI / 2;
    [-1, 1].forEach(s => {
      const x = s * px;
      if (o.region) {
        /* 地區門框(03h-room-region.js):兩邊柱子前面各一顆燈,顏色 = 門通往哪裡 */
        const lg = add(new T.OctahedronGeometry(0.16, 0), new T.MeshBasicMaterial({ color: col }), x, 1.75, inward * 0.72); lg.scale.y = 1.7;
        const gs = new T.Sprite(ctx.glowMat(col, 0.7)); gs.scale.setScalar(1.3); gs.position.copy(lg.position); g.add(gs);
        const ph = s * 1.7;
        ctx.anim.push(t => { gs.scale.setScalar(1.25 + Math.sin(t * 3 + ph) * 0.1); lg.rotation.y = t; });
        return;
      }
      if (!kit) {
        add(box(1.3, 0.35, 1.3), M.dark, x, 0.175, 0, true);
        add(box(0.9, 2.1, 0.9), M.light, x, 1.4, 0, true);
        [0.85, 1.95].forEach(y => add(box(1.02, 0.1, 1.02), M.dark, x, y, 0));
        add(box(1.2, 0.25, 1.2), M.light, x, 2.575, 0, true);
      }
      /* 柱子朝門口、朝房間的兩面都有一條符文光 */
      add(new T.PlaneGeometry(0.13, 1.3), runeMat, x - s * 0.46, 1.4, 0).rotation.y = Math.PI / 2;
      add(new T.PlaneGeometry(0.13, 1.3), runeMat, x, 1.4, inward * 0.46);
      /* 火盆 + 火光 */
      add(new T.CylinderGeometry(0.34, 0.2, 0.24, 8), M.iron, x, 2.82, 0);
      const fl = new T.Sprite(ctx.glowMat(col, 0.95));
      fl.scale.setScalar(1.4); fl.position.set(x, 3.1, 0);
      g.add(fl);
      const ph = s * 1.7;
      ctx.anim.push(t => { fl.scale.setScalar(1.3 + Math.sin(t * 9 + ph) * 0.08 + Math.sin(t * 23 + ph) * 0.05); });
    });
    /* 弧形拱:9 塊拱石沿著弧線排,中間那塊大一點 */
    const rise = o.lowArch ? 0.8 : 1.1, top = 2.7;
    const Rr = (px * px + rise * rise) / (2 * rise), cy = top + rise - Rr;
    const th0 = Math.asin(px / Rr), N = 9, thick = 0.5;
    if (!kit) for (let i = 0; i < N; i++) {
      const a = -th0 + (i + 0.5) * (2 * th0 / N), key = i === (N - 1) / 2;
      const len = (2 * th0 / N) * (Rr + thick / 2) * 0.93;
      const m = add(box(len * (key ? 1.15 : 1), thick * (key ? 1.3 : 1), key ? 1.0 : 0.85), i % 2 ? M.light : M.dark,
        Math.sin(a) * (Rr + thick / 2), cy + Math.cos(a) * (Rr + thick / 2), 0, true);
      m.rotation.z = -a;
    }
    /* 拱心寶石(顏色 = 門通往哪裡) */
    const gem = add(new T.OctahedronGeometry(0.26, 0), new T.MeshBasicMaterial({ color: col }), 0, o.region ? o.region.gem * (o.lowArch ? 0.82 : 1) : top + rise + 0.2, inward * (o.region ? 0.62 : 0.55));
    const gl = new T.Sprite(ctx.glowMat(col, 0.8));
    gl.scale.setScalar(1.6); gl.position.copy(gem.position);
    g.add(gl);
    ctx.anim.push(t => { gem.rotation.y = t * 1.5; });
    if (o.isOpen) {
      /* 地上三個箭頭,一個接一個亮,指向門外 */
      const chev = new T.CircleGeometry(0.42, 3);
      [0, 1, 2].forEach(i => {
        const m = new T.Mesh(chev, M.glowAdd(col, 0.5));
        m.rotation.x = -Math.PI / 2;
        m.rotation.z = inward > 0 ? Math.PI / 2 : -Math.PI / 2;   // 三角形尖端朝門外
        m.scale.set(1, 1.25, 1);
        m.position.set(0, 0.06, inward * (1.3 + i * 0.75));
        g.add(m);
        ctx.anim.push(t => { m.material.opacity = 0.18 + 0.55 * Math.max(0, Math.sin(t * 3.2 - i * 0.9)); });
      });
    } else {
      /* 鐵柵欄:直條 + 兩條橫條 + 底下尖刺 */
      const n = 7, bars = [];
      const barMat = new T.MeshStandardMaterial({ color: 0x3a2c34, roughness: 0.4, metalness: 0.75, emissive: col, emissiveIntensity: 0.35 });
      for (let i = 0; i < n; i++) {
        const x = -D + (i + 0.5) * (D * 2 / n);
        bars.push(add(box(0.13, 2.35, 0.13), barMat, x, 1.28, 0, true));
        const sp = add(new T.ConeGeometry(0.11, 0.3, 4), barMat, x, 0.05, 0);
        sp.rotation.x = Math.PI;
      }
      [0.75, 1.75].forEach(y => add(box(D * 2, 0.1, 0.16), barMat, 0, y, 0, true));
      /* 紅色光幕,會呼吸 */
      const veil = add(new T.PlaneGeometry(D * 2, 2.5), M.glowAdd(col, 0.25), 0, 1.25, inward * 0.1);
      ctx.anim.push(t => { veil.material.opacity = 0.16 + Math.sin(t * 2.6) * 0.08; });
    }
  },

  /* 終點傳送門:三層石台 + 符文圈 + 石環門框(有符文石)+ 旋轉的漩渦 + 繞圈的碎晶 + 往上的光柱和光點 */
  portal(ctx, g, col) {
    const T = ctx.T, M = ctx.mats, low = ctx.low;
    const add = (geo, mat, x, y, z, shadow) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); if (shadow) m.castShadow = true; g.add(m); return m; };
    const kit = ctx.kit && ctx.kit.portalBase ? ctx.kit : null;
    if (kit) { this.kitMesh(ctx, g, kit.portalBase, M.dark.color.clone().lerp(M.light.color, 0.45)); this.kitMesh(ctx, g, kit.portalRing, M.light.color.clone().multiplyScalar(1.1)); }
    /* 石台 */
    if (!kit) [[3.1, M.dark], [2.6, M.light], [2.1, M.dark]].forEach(([r, mat], i) => {
      add(new T.CylinderGeometry(r, r + 0.08, 0.14, 16), mat, 0, 0.07 + i * 0.14, 0, true);
    });
    /* 每一層邊上的符文圈,一圈正轉、一圈反轉 */
    const runeTex = low ? null : this.runeRingTex(ctx);
    [[3.05, 0.14, 0.18], [2.55, 0.28, -0.25], [2.05, 0.43, 0.12]].forEach(([r, y, sp]) => {
      const m = runeTex
        ? add(new T.PlaneGeometry(r * 2, r * 2), new T.MeshBasicMaterial({ color: col, map: runeTex, transparent: true, opacity: 0.8,
          depthWrite: false, blending: T.AdditiveBlending }), 0, y + 0.006, 0)
        : add(new T.RingGeometry(r - 0.28, r - 0.06, 48), M.glowAdd(col, 0.6), 0, y + 0.006, 0);
      m.rotation.x = -Math.PI / 2;
      ctx.anim.push(t => { m.rotation.z = t * sp; });
    });
    /* 直立的石環門框 */
    const cy = 2.3, ringR = 1.75;
    const ring = new T.Group();
    ring.position.y = cy;
    g.add(ring);
    if (!kit) {
      const frame = new T.Mesh(new T.TorusGeometry(ringR, 0.3, 10, 40), M.light);
      frame.castShadow = true;
      ring.add(frame);
    }
    const inner = new T.Mesh(new T.TorusGeometry(ringR - 0.3, 0.05, 6, 48), new T.MeshBasicMaterial({ color: col }));
    ring.add(inner);
    /* 十二顆符文石鑲在環上,一顆一顆輪流亮 */
    const studMats = [];
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2;
      const mat = new T.MeshStandardMaterial({ color: 0x1c1826, emissive: col, emissiveIntensity: 0.6, flatShading: true });
      studMats.push(mat);
      const s = new T.Mesh(new T.BoxGeometry(0.22, 0.34, 0.72), mat);
      s.position.set(Math.cos(a) * ringR, Math.sin(a) * ringR, 0);
      s.rotation.z = a;
      ring.add(s);
    }
    ctx.anim.push(t => studMats.forEach((m, i) => { m.emissiveIntensity = 0.35 + 0.9 * Math.max(0, Math.sin(t * 2.2 - i * 0.52)); }));
    /* 兩邊的支腳,把石環架在台子上 */
    if (!kit) [-1, 1].forEach(s => {
      const f = add(new T.BoxGeometry(0.55, 1.2, 0.8), M.dark, s * 1.15, 0.75, 0, true);
      f.rotation.z = s * 0.5;
    });
    /* 外面兩圈細光環:一圈轉、一圈反轉 */
    const halo = new T.Mesh(new T.TorusGeometry(ringR + 0.45, 0.035, 6, 64), M.glowAdd(col, 0.7));
    ring.add(halo);
    const dots = new T.Group();
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * Math.PI * 2;
      const d = new T.Mesh(new T.OctahedronGeometry(0.07, 0), new T.MeshBasicMaterial({ color: 0xffffff }));
      d.position.set(Math.cos(a) * (ringR + 0.45), Math.sin(a) * (ringR + 0.45), 0);
      dots.add(d);
    }
    ring.add(dots);
    /* 漩渦:螺旋臂往中間轉,中心最亮 */
    const vortex = new T.Mesh(new T.CircleGeometry(ringR - 0.25, 48), new T.ShaderMaterial({
      uniforms: { uT: { value: 0 }, uA: { value: new T.Color(col) }, uB: { value: new T.Color(0x5a1cff) } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: [
        'uniform float uT; uniform vec3 uA; uniform vec3 uB; varying vec2 vUv;',
        'void main(){',
        '  vec2 p = vUv * 2.0 - 1.0; float r = length(p); float a = atan(p.y, p.x);',
        '  float arms = sin(a * 3.0 + log(r + 0.05) * 6.0 + uT * 3.0) * 0.5 + 0.5;',
        '  float fine = sin(a * 7.0 - r * 18.0 + uT * 5.0) * 0.5 + 0.5;',
        '  float core = pow(1.0 - clamp(r, 0.0, 1.0), 3.0);',
        '  vec3 c = mix(uB, uA, arms * 0.8 + fine * 0.2) * (0.55 + arms * 0.6) + vec3(1.0) * core * 0.9;',
        '  float edge = smoothstep(1.0, 0.82, r);',
        '  gl_FragColor = vec4(c, edge * (0.45 + arms * 0.4 + core));',
        '}'].join('\n'),
      transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide
    }));
    ring.add(vortex);
    const gl = new T.Sprite(ctx.glowMat(col, 0.55));
    gl.scale.setScalar(5.5);
    ring.add(gl);
    /* 繞著石環飛的碎晶 */
    const shards = new T.Group();
    shards.position.y = cy;
    if (!low) {
      for (let i = 0; i < 7; i++) {
        const s = new T.Mesh(new T.OctahedronGeometry(0.16, 0), new T.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.7, flatShading: true }));
        s.userData.a = i / 7 * Math.PI * 2; s.userData.r = 2.5 + (i % 3) * 0.25; s.scale.y = 1.8;
        shards.add(s);
      }
      g.add(shards);
    }
    /* 往上的光柱 + 光點 */
    let sparks = null;
    if (!low) {
      const beam = add(new T.CylinderGeometry(1.5, 2.1, 7, 24, 1, true), new T.ShaderMaterial({
        uniforms: { uC: { value: new T.Color(col) }, uT: { value: 0 } },
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'uniform vec3 uC; uniform float uT; varying vec2 vUv; void main(){ float a = (1.0 - vUv.y) * 0.22 * (0.8 + 0.2 * sin(vUv.x * 40.0 + uT * 2.0)); gl_FragColor = vec4(uC, a); }',
        transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide
      }), 0, 3.5, 0);
      ctx.anim.push(t => { beam.material.uniforms.uT.value = t; });
      const n = 60, arr = new Float32Array(n * 3), seed = [];
      for (let i = 0; i < n; i++) seed.push({ a: Math.random() * 6.283, r: 0.4 + Math.random() * 1.8, s: 0.6 + Math.random() * 1.2, o: Math.random() * 5 });
      const pg = new T.BufferGeometry();
      pg.setAttribute('position', new T.BufferAttribute(arr, 3));
      sparks = new T.Points(pg, new T.PointsMaterial({ map: ctx.glowTex, color: col, size: 0.45, transparent: true, opacity: 0.9,
        depthWrite: false, blending: T.AdditiveBlending }));
      g.add(sparks);
      ctx.anim.push(t => {
        seed.forEach((s, i) => {
          const y = (t * s.s + s.o) % 5.5, a = s.a + t * 0.6;
          arr[i * 3] = Math.cos(a) * s.r; arr[i * 3 + 1] = 0.4 + y; arr[i * 3 + 2] = Math.sin(a) * s.r;
        });
        pg.attributes.position.needsUpdate = true;
      });
    }
    ctx.anim.push(t => {
      vortex.material.uniforms.uT.value = t;
      halo.rotation.z = t * 0.5;
      dots.rotation.z = -t * 0.8;
      gl.material.opacity = 0.45 + Math.sin(t * 3) * 0.12;
      shards.children.forEach((s, i) => {
        const a = s.userData.a + t * 0.7;
        s.position.set(Math.cos(a) * s.userData.r, Math.sin(a) * s.userData.r * 0.55 + Math.sin(t * 2 + i) * 0.15, Math.sin(a) * 0.6);
        s.rotation.y = t * 2 + i;
      });
    });
  },

  /* 符文圈的貼圖:外緣兩圈細線,中間一圈刻好的符號(只畫一次,透明底) */
  runeRingTex(ctx) {
    if (this._runeTex) return this._runeTex;
    if (typeof document === 'undefined') return null;
    const T = ctx.T, c = document.createElement('canvas');
    c.width = c.height = 512;
    const g = c.getContext('2d');
    if (!g) return null;
    const C = 256;
    g.clearRect(0, 0, 512, 512);
    g.strokeStyle = '#fff'; g.lineCap = 'round';
    g.lineWidth = 4;
    [0.97, 0.9].forEach(k => { g.beginPath(); g.arc(C, C, C * k, 0, Math.PI * 2); g.stroke(); });
    g.lineWidth = 2;
    g.beginPath(); g.arc(C, C, C * 0.8, 0, Math.PI * 2); g.stroke();
    let s = 7;
    const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    g.lineWidth = 3.5;
    for (let i = 0; i < 20; i++) {
      const a = i / 20 * Math.PI * 2;
      g.save();
      g.translate(C + Math.cos(a) * C * 0.85, C + Math.sin(a) * C * 0.85);
      g.rotate(a + Math.PI / 2);
      g.beginPath();
      for (let k = 0; k < 3; k++) { g.moveTo((r() - 0.5) * 26, (r() - 0.5) * 16); g.lineTo((r() - 0.5) * 26, (r() - 0.5) * 16); }
      g.stroke();
      g.restore();
    }
    const tex = new T.CanvasTexture(c);
    this._runeTex = tex;
    return tex;
  }
};
