/* ============================================================
   秘儀地城 · 41 層以後的 Boss 招式與新怪的樣子(3.28.0)
   ────────────────────────────────────────────────────────────
   使用者 12/23:41~100 層要新的地板、小怪、精英、Boss、事件、商店,「照你的步調做」。
   規劃在 docs/遊戲設計/秘儀地城-41到100層規劃.md。這支檔案放:
     · DEEP_BOSS:潮汐鯨王、沉鐘守門者、大鐘匠、萬機守門者的招式(bossAI 在 03-engine.js 叫這裡)
     · 幾種新的「預告 = 判定」招式:浪牆、擴散鐘聲環、扇形掃擊、旋轉光線、漩渦、反彈子彈
     · 新怪沒有 3D 模型時程式畫的樣子(deepMesh)
   規則(秘儀地城.md 第 0 節第 14 條):預告畫多大,就打多大;主角身體(半徑 0.5)碰到才算。
   ============================================================ */

Object.assign(ArcGame, {
  /* ---------- 會動的招式:每一幀用敵人的時間(edt)更新,換房間清掉 ---------- */
  foeFx: [],
  addFoeFx(o) { (this.foeFx = this.foeFx || []).push(o); return o; },
  updateFoeFx(dt) {
    const list = this.foeFx || [];
    for (let i = list.length - 1; i >= 0; i--) {
      const o = list[i];
      o.t = (o.t || 0) + dt;
      let done = false;
      try { done = o.tick(dt, o) === true; } catch (err) { done = true; console.warn('foeFx', err); }
      if (done || o.t > (o.max || 12)) {
        (o.meshes || []).forEach(m => this.removeMesh(m));
        list.splice(i, 1);
      }
    }
  },
  clearFoeFx() {
    (this.foeFx || []).forEach(o => (o.meshes || []).forEach(m => this.removeMesh(m)));
    this.foeFx = [];
  },

  /* 主角的身體碰到 → 受傷(每一招各自的冷卻,同一招不會一幀扣好幾次) */
  foeHit(o, dmg, from) {
    if (this.phase === 'dead' || (o.hitCd || 0) > this.time) return;
    o.hitCd = this.time + (o.every || 0.6);
    this.hurt(dmg, { from: from || null });
  },

  /* 地上一個圈:delay 秒後打一下(水滴、噴泉、落雷都用這個) */
  dropCircle(x, z, r, delay, dmg, color, fx) {
    const m = this.ringMark(x, z, r, 0xff5a6a, delay);
    this.later.push({ t: delay, fn: () => {
      this.removeMesh(m);
      if (fx) fx(x, z); else this.shock(x, z, r, color);
      if (Math.hypot(this.p.x - x, this.p.z - z) < r + this.p.r) this.hurt(dmg, { from: { x, z } });
    } });
  },

  /* 扇形預告:ang 是中心方向(跟 atan2(dx, dz) 同一套),wide 是整個扇形的角度 */
  fanMark(x, z, ang, r, wide, color, dur) {
    const T = THREE;
    const m = new T.Mesh(new T.CircleGeometry(r, 32, ang - wide / 2 - Math.PI / 2, wide),
      new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.3, depthWrite: false, side: T.DoubleSide }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.06, z);
    this.fxLayer.add(m);
    this.fx.push({ mesh: m, life: dur, max: dur, update: (f, k) => { m.material.opacity = 0.2 + 0.35 * k; } });
    return m;
  },
  inFan(x, z, ang, r, wide) {
    const px = this.p.x - x, pz = this.p.z - z, d = Math.hypot(px, pz);
    if (d > r + this.p.r) return false;
    if (d < this.p.r + 0.3) return true;
    let da = Math.atan2(px, pz) - ang;
    da = Math.atan2(Math.sin(da), Math.cos(da));
    return Math.abs(da) < wide / 2 + Math.asin(Math.min(1, this.p.r / d));
  },

  /* 浪牆:從房間一邊的牆推到另一邊,留一條 gapW 寬的缺口。
     預告 = 浪會推過的整片(缺口那一條不畫),浪本身厚 3 公尺 */
  waveSweep(e, o) {
    const W = this.W, H = this.H, alongX = o.alongX, sgn = o.sgn || 1;
    const Ls = alongX ? W : H, Lp = alongX ? H : W;   // 沿著推的方向 / 垂直方向的半長
    const gap = Math.max(-Lp + o.gapW, Math.min(Lp - o.gapW, o.gap)), gh = o.gapW / 2;
    const ang = alongX ? (sgn > 0 ? Math.PI / 2 : -Math.PI / 2) : (sgn > 0 ? 0 : Math.PI);
    const segs = [[-Lp, gap - gh], [gap + gh, Lp]].filter(([a, b]) => b - a > 0.2);
    const pos = (s, p) => alongX ? { x: s, z: p } : { x: p, z: s };
    const marks = segs.map(([a, b]) => {
      const c = pos(-sgn * Ls, (a + b) / 2);
      return this.lineMark(c.x, c.z, ang, Ls * 2, b - a, 0xff5a6a, o.warn);
    });
    const T = THREE, THICK = 3;
    const mat = new T.MeshBasicMaterial({ color: o.color || 0x6fd8ff, transparent: true, opacity: 0.55, depthWrite: false });
    this.later.push({ t: o.warn, fn: () => {
      marks.forEach(m => this.removeMesh(m));
      const meshes = segs.map(([a, b]) => {
        const m = new T.Mesh(new T.BoxGeometry(alongX ? THICK : b - a, 1.1, alongX ? b - a : THICK), mat);
        const c = pos(-sgn * Ls, (a + b) / 2);
        m.position.set(c.x, 0.55, c.z);
        this.scene.add(m);
        return m;
      });
      let s = -sgn * Ls;
      const hit = {};
      this.addFoeFx({ meshes, max: 2 * Ls / o.speed + 0.5, tick: dt => {
        s += sgn * o.speed * dt;
        meshes.forEach(m => { if (alongX) m.position.x = s; else m.position.z = s; });
        const ps = alongX ? this.p.x : this.p.z, pp = alongX ? this.p.z : this.p.x;
        if (Math.abs(ps - s) < THICK / 2 + this.p.r && Math.abs(pp - gap) > gh - this.p.r) this.foeHit(hit, o.dmg, e);
        return sgn > 0 ? s > Ls + 2 : s < -Ls - 2;
      } });
    } });
  },

  /* 擴散的環(鐘聲、鼓聲):從 (x, z) 往外擴,環上留一段 gap 弧度的缺口。環的樣子 = 判定(厚 0.6) */
  sweepRing(x, z, o) {
    const T = THREE, N = o.low ? 28 : 40, THICK = 0.6;
    const geo = this._ringSegGeo || (this._ringSegGeo = new T.BoxGeometry(1, 0.7, THICK));
    const mat = new T.MeshBasicMaterial({ color: o.color || 0xffd890, transparent: true, opacity: 0.75, depthWrite: false, blending: T.AdditiveBlending });
    const segs = [];
    for (let i = 0; i < N; i++) {
      const a = i / N * Math.PI * 2;
      let da = a - o.gapA; da = Math.atan2(Math.sin(da), Math.cos(da));
      if (Math.abs(da) < o.gapW / 2) continue;
      const m = new T.Mesh(geo, mat);
      m.userData.a = a;
      this.scene.add(m);
      segs.push(m);
    }
    let R = o.r0 || 1.5;
    const hit = {};
    this.addFoeFx({ meshes: segs, max: (o.maxR - R) / o.speed + 0.3, tick: dt => {
      R += o.speed * dt;
      const L = 2 * Math.PI * R / N + 0.05;
      segs.forEach(m => {
        const a = m.userData.a;
        m.position.set(x + Math.sin(a) * R, 0.45, z + Math.cos(a) * R);
        m.rotation.y = a + Math.PI / 2;
        m.scale.x = L;
      });
      const px = this.p.x - x, pz = this.p.z - z, d = Math.hypot(px, pz);
      if (Math.abs(d - R) < THICK / 2 + this.p.r) {
        let da = Math.atan2(px, pz) - o.gapA; da = Math.atan2(Math.sin(da), Math.cos(da));
        const half = o.gapW / 2 - Math.asin(Math.min(1, this.p.r / Math.max(0.5, d)));
        if (Math.abs(da) > half) this.foeHit(hit, o.dmg, { x, z });
      }
      return R >= o.maxR;
    } });
  },

  /* 從 Boss 身上射出的幾條細光線,一起轉 dur 秒(大鐘匠的時針)。預告線 = 光束 = 判定 */
  spinBeams(e, o) {
    const LEN = this.laserLen(), HW = o.half || 0.3;
    const marks = o.angs.map(a => this.lineMark(e.x, e.z, a, LEN, HW * 2, 0xff5a6a, o.warn));
    e.act = { t: o.warn, run: () => {}, end: () => {
      marks.forEach(m => this.removeMesh(m));
      let rot = 0;
      const beams = o.angs.map(a => { const b = this.beamMesh(e.x, e.z, a, LEN, HW * 2); b.material.color.setHex(o.color || 0xffe090); return b; });
      const hit = {};
      e.act = { t: o.dur, run: dt2 => {
        const w = o.flip && e.act && e.act.t < o.dur / 2 ? -o.speed : o.speed;
        rot += w * dt2;
        o.angs.forEach((a0, i) => {
          const ba = a0 + rot;
          beams[i].rotation.y = ba; beams[i].position.set(e.x, 0.6, e.z);
          const px = this.p.x - e.x, pz = this.p.z - e.z;
          const along = px * Math.sin(ba) + pz * Math.cos(ba);
          const across = Math.abs(px * Math.cos(ba) - pz * Math.sin(ba));
          if (along > 0 && along < LEN + this.p.r && across < HW + this.p.r) this.foeHit(hit, o.dmg, e);
        });
      }, end: () => beams.forEach(b => this.removeMesh(b)) };
    } };
  },

  /* 幾條從 Boss 往外的直線,預告後一起噴(萬機守門者的蒸汽) */
  burstLines(e, angs, o) {
    const x = e.x, z = e.z, LEN = o.len || 16, HW = o.half || 0.7;
    const marks = angs.map(a => this.lineMark(x, z, a, LEN, HW * 2, 0xff5a6a, o.warn));
    this.later.push({ t: o.warn, fn: () => {
      marks.forEach(m => this.removeMesh(m));
      let hitOnce = false;
      angs.forEach(a => {
        for (let t = 1; t < LEN; t += 2.2) this.puff(x + Math.sin(a) * t, z + Math.cos(a) * t, o.color || 0xe8eef2, 1.3);
        const px = this.p.x - x, pz = this.p.z - z;
        const along = px * Math.sin(a) + pz * Math.cos(a);
        const across = Math.abs(px * Math.cos(a) - pz * Math.sin(a));
        if (!hitOnce && along > 0 && along < LEN + this.p.r && across < HW + this.p.r) { hitOnce = true; this.hurt(o.dmg, { from: e }); }
      });
    } });
  },

  /* 漩渦:中心 r 碰到受傷,pullR 裡慢慢把主角往中心拉(主角走得出來) */
  vortex(x, z, o) {
    this.ringMark(x, z, o.r, 0xff5a6a, o.dur);
    const T = THREE;
    const swirl = new T.Mesh(new T.RingGeometry(o.r + 0.2, o.pullR, 48),
      new T.MeshBasicMaterial({ color: o.color || 0x5ad8e8, transparent: true, opacity: 0.12, depthWrite: false }));
    swirl.rotation.x = -Math.PI / 2; swirl.position.set(x, 0.04, z);
    this.scene.add(swirl);
    const hit = { every: 0.6 };
    this.addFoeFx({ meshes: [swirl], max: o.dur, tick: dt => {
      swirl.rotation.z += dt * 1.2;
      const px = this.p.x - x, pz = this.p.z - z, d = Math.hypot(px, pz);
      if (d < o.pullR && d > 0.05 && !this.p.dash && this.phase === 'fight') this.moveCircle(this.p, -px / d * o.pull * dt, -pz / d * o.pull * dt);
      if (d < o.r + this.p.r) this.foeHit(hit, o.dmg, { x, z });
    } });
  },

  /* 叫小怪 */
  callAdds(type, n) {
    for (let i = 0; i < n; i++) this.spawnAt(this.edgeSpot(), type, { delay: 0.3 + i * 0.2 });
  },

  /* 直線衝撞(同霧影騎士:預告線 = 衝得到的距離 + 身體前緣) */
  bossDash(e, aTo, dmg, color) {
    const a = aTo, hb = this.knightHalf(e);
    const len = this.dashReach(e, a, this.KNIGHT_DASH);
    const mark = this.lineMark(e.x, e.z, a, len + hb, hb * 2, 0xff5a6a, 0.8);
    e.lineMark = mark;
    e.act = { t: 0.8, run: () => {}, end: () => {
      this.removeMesh(mark); e.lineMark = null;
      let left = len;
      e.act = { t: 0.5, run: dt2 => {
        const step = Math.min(left, 17 * dt2);
        left -= step;
        if (step > 0) { e.x += Math.sin(a) * step; e.z += Math.cos(a) * step; }
        if (Math.hypot(this.p.x - e.x, this.p.z - e.z) < hb + this.p.r) this.hurt(dmg, { from: e });
        if (left <= 0 && e.act) e.act.t = 0;
      } };
    } };
  },

  /* ---------- 41 層以後的 Boss ----------
     h:{ aTo 朝主角的角度, S 樓層傷害倍率, dmgK 虛弱, shot(a, speed, dmg, color, extra), ring(n, speed, dmg, color, off), n 第幾招 }
     每一招設定 e.cd(縮小版小 Boss 在外面再 × 1.3)。rage = 生命低於一半的加強(小 Boss 沒有) */
  DEEP_BOSS: {
    whale(e, h) {
      const k = h.n % 3, rage = !e.mini && e.hp < e.maxHp * 0.5, D = e.dmg * h.dmgK;
      if (k === 0) {
        /* 潮浪:預告 1 秒,浪從牆推到另一邊的牆,缺口 4 公尺(在主角附近) */
        const p = this.p, alongX = Math.abs(p.x - e.x) > Math.abs(p.z - e.z) * 0.8;
        const sgn = (alongX ? p.x - e.x : p.z - e.z) >= 0 ? 1 : -1;
        const pp = alongX ? p.z : p.x;
        this.waveSweep(e, { alongX, sgn, gap: pp + (this.rand() * 2 - 1) * 4, gapW: 4, warn: 1, speed: 11, dmg: D });
        if (rage) this.later.push({ t: 1.4, fn: () => { if (e.hp > 0) this.waveSweep(e, { alongX, sgn, gap: pp + (this.rand() * 2 - 1) * 8, gapW: 4, warn: 1, speed: 11, dmg: D }); } });
        e.cd = rage ? 3.2 : 2.4;
      } else if (k === 1) {
        /* 噴泉連發:跟著主角依序冒 5 個水柱 */
        for (let i = 0; i < 5; i++) this.later.push({ t: i * 0.35, fn: () => { if (e.hp > 0) this.dropCircle(this.p.x, this.p.z, 1.2, 0.8, D * 0.9, 0x8fe8ff); } });
        e.cd = 2.4;
      } else {
        this.callAdds('jelly', 3);
        e.cd = 2.6;
      }
    },
    bellwarden(e, h) {
      const P2 = e.phase === 2, k = h.n % (P2 ? 4 : 3), D = e.dmg * h.dmgK;
      const bell = t0 => {
        const ga = this.rand() * Math.PI * 2;
        [0, 0.55, 1.1].forEach((t, i) => this.later.push({ t: t0 + t, fn: () => {
          if (e.hp > 0) this.sweepRing(e.x, e.z, { speed: 7, maxR: 26, gapA: ga + i * 2.1, gapW: 0.9, dmg: D * 0.8, color: 0xffd890, low: this.low });
        } }));
      };
      if (k === 0) {
        /* 鐘聲:三圈往外擴的震波環,每圈缺口不一樣;二階連響兩次 */
        this.ringMark(e.x, e.z, e.r + 0.6, 0xffd890, 0.8);
        bell(0.8);
        if (P2) bell(2.8);
        e.cd = P2 ? 3.6 : 2.6;
      } else if (k === 1) {
        /* 落水滴:全場 8 個(二階 12 個) */
        const n = P2 ? 12 : 8;
        for (let i = 0; i < n; i++) {
          const x = (this.rand() * 2 - 1) * (this.W - 2), z = (this.rand() * 2 - 1) * (this.H - 2);
          this.dropCircle(i < 3 ? this.p.x + (this.rand() - 0.5) * 4 : x, i < 3 ? this.p.z + (this.rand() - 0.5) * 4 : z, 1.4, 1.0 + i * 0.05, D, 0x8fe8ff);
        }
        e.cd = 2.2;
      } else if (k === 2) {
        this.callAdds('jelly', P2 ? 3 : 4);
        e.cd = 2.6;
      } else {
        /* 二階:漩渦 —— 房間中央 6 秒,慢慢把主角往中心拉 */
        this.vortex(0, 0, { r: 1.8, pullR: 14, pull: 1.6, dur: 6, dmg: D * 0.6 });
        e.cd = 2.2;
      }
    },
    clockmaster(e, h) {
      const k = h.n % 3, rage = !e.mini && e.hp < e.maxHp * 0.5, D = e.dmg * h.dmgK;
      if (k === 0) {
        /* 鐘擺掃擊:預告扇形 1 秒(120 度、半徑 7) */
        const a = h.aTo, W2 = Math.PI * 2 / 3, R2 = 7;
        const m = this.fanMark(e.x, e.z, a, R2, W2, 0xff5a6a, 1.0);
        const x = e.x, z = e.z;
        e.act = { t: 1.0, run: () => {}, end: () => {
          this.removeMesh(m);
          this.arcFx(x, z, a, R2, 0xffd070, true);
          if (this.inFan(x, z, a, R2, W2)) this.hurt(D * 1.1, { from: e });
        } };
        e.cd = 1.8;
      } else if (k === 1) {
        /* 十二點鐘:12 條細光線慢慢轉 3 秒;生命低於一半變 8 條、轉到一半反過來 */
        const n = rage ? 8 : 12, off = this.rand() * Math.PI;
        this.spinBeams(e, { angs: Array.from({ length: n }, (_, i) => off + i / n * Math.PI * 2), warn: 1.2, dur: 3, speed: 0.4, flip: rage, half: 0.3, dmg: D * 0.8 });
        e.cd = 1.6;
      } else {
        this.callAdds('windup', 3);
        e.cd = 2.6;
      }
    },
    mechwarden(e, h) {
      const P2 = e.phase === 2, k = h.n % 3, D = e.dmg * h.dmgK;
      if (k === 0) {
        /* 齒輪飛盤:大齒輪沿牆反彈 2 次 */
        const n = P2 ? 5 : 3;
        for (let i = 0; i < n; i++) h.shot(h.aTo + (i - (n - 1) / 2) * 0.45, 7.5, 12, 0xffd070, { kind: 'gear', r: 0.5, bounce: 2, life: 7, big: true });
        e.cd = 1.8;
      } else if (k === 1) {
        /* 蒸汽:十字 4 條(二階米字 8 條) */
        const n = P2 ? 8 : 4, off = (this.rand() < 0.5 ? 0 : Math.PI / 4);
        this.burstLines(e, Array.from({ length: n }, (_, i) => off + i / n * Math.PI * 2), { warn: 0.9, len: 18, half: 0.7, dmg: D });
        e.cd = 2.0;
      } else if (P2) {
        this.bossDash(e, h.aTo, D, 0xffd070);
        e.cd = 1.6;
      } else {
        this.callAdds('windup', 2);
        e.cd = 2.6;
      }
    }
  },

  /* ---------- 新怪程式畫的樣子(還沒有 3D 模型時用) ---------- */
  deepMesh(e, add, mat, eyeMat, S) {
    const T = THREE, c = e.def.color;
    switch (e.def.shape) {
      case 'jelly': {
        add(S.lowSphere, mat(c, { emissive: c, emissiveIntensity: 0.25, transparent: true, opacity: 0.85 }), 0.46, 0.34, 0.46, 0, 0.95, 0);
        const ten = mat(0x9ff0f8, { transparent: true, opacity: 0.8 });
        for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + 0.4; add(S.cyl, ten, 0.06, 0.5, 0.06, Math.sin(a) * 0.22, 0.5, Math.cos(a) * 0.22); }
        add(S.sphere, eyeMat, 0.06, 0.06, 0.06, -0.14, 0.95, 0.4);
        add(S.sphere, eyeMat, 0.06, 0.06, 0.06, 0.14, 0.95, 0.4);
        return true;
      }
      case 'hermit': {
        const shell = add(S.lowSphere, mat(0xf0a0a8, { roughness: 0.4 }), 0.6, 0.62, 0.6, 0, 0.75, -0.15);
        shell.userData.shell = true;
        add(S.cone, mat(0xfff0e0), 0.3, 0.5, 0.3, 0, 1.4, -0.2);
        add(S.lowSphere, mat(c), 0.45, 0.25, 0.4, 0, 0.3, 0.25);
        add(S.lowSphere, mat(c), 0.24, 0.18, 0.18, 0.5, 0.35, 0.55);
        add(S.lowSphere, mat(c), 0.16, 0.12, 0.12, -0.42, 0.32, 0.5);
        add(S.sphere, eyeMat, 0.06, 0.06, 0.06, -0.12, 0.62, 0.55);
        add(S.sphere, eyeMat, 0.06, 0.06, 0.06, 0.12, 0.62, 0.55);
        return true;
      }
      case 'windup': {
        add(S.cyl, mat(c), 0.26, 0.55, 0.22, 0, 0.75, 0);
        add(S.cyl, mat(0x2a3a6a), 0.22, 0.4, 0.2, 0, 0.25, 0);
        add(S.lowSphere, mat(0xb8bcc4, { metalness: 0.5 }), 0.24, 0.24, 0.24, 0, 1.25, 0);
        add(S.cyl, mat(0x1a1a1e), 0.22, 0.42, 0.22, 0, 1.6, 0);
        const key = add(S.torus, mat(0xe0b050, { metalness: 0.7, roughness: 0.3 }), 0.2, 0.2, 0.2, 0, 0.85, -0.38);
        key.userData.spin = 1;
        add(S.sphere, eyeMat, 0.04, 0.04, 0.04, -0.08, 1.27, 0.21);
        add(S.sphere, eyeMat, 0.04, 0.04, 0.04, 0.08, 1.27, 0.21);
        return true;
      }
      case 'gearspider': {
        const brass = mat(c, { metalness: 0.7, roughness: 0.35 });
        add(S.lowSphere, brass, 0.5, 0.3, 0.5, 0, 0.6, 0);
        const tur = add(S.box, mat(0x5a4a3a, { metalness: 0.5 }), 0.3, 0.2, 0.5, 0, 0.95, 0.1);
        tur.userData.turret = true;
        for (let i = 0; i < 6; i++) {
          const a = i / 6 * Math.PI * 2 + 0.5;
          const leg = add(S.cyl, brass, 0.04, 0.55, 0.04, Math.sin(a) * 0.55, 0.3, Math.cos(a) * 0.55);
          leg.rotation.z = Math.sin(a) * 0.7; leg.rotation.x = -Math.cos(a) * 0.7;
        }
        add(S.sphere, new T.MeshBasicMaterial({ color: 0xff3a3a }), 0.12, 0.12, 0.08, 0, 0.65, 0.48);
        return true;
      }
      case 'whale': {
        add(S.lowSphere, mat(c), 1.0, 1.15, 0.9, 0, 1.25, 0);
        add(S.lowSphere, mat(0xf0e6d0), 0.7, 0.85, 0.5, 0, 1.1, 0.45);
        add(S.cone, mat(c), 0.45, 0.6, 0.2, 0, 0.25, -0.5).rotation.x = -0.8;
        add(S.box, mat(c), 0.7, 0.12, 0.35, -0.95, 1.0, 0).rotation.z = 0.5;
        add(S.box, mat(c), 0.7, 0.12, 0.35, 0.95, 1.0, 0).rotation.z = -0.5;
        add(S.cone, mat(0xff8aa8), 0.12, 0.3, 0.12, -0.2, 2.45, 0.1);
        add(S.cone, mat(0xff8aa8), 0.14, 0.38, 0.14, 0, 2.5, 0.1);
        add(S.cone, mat(0xff8aa8), 0.12, 0.3, 0.12, 0.2, 2.45, 0.1);
        add(S.sphere, eyeMat, 0.1, 0.08, 0.08, -0.35, 1.7, 0.78);
        add(S.sphere, eyeMat, 0.1, 0.08, 0.08, 0.35, 1.7, 0.78);
        return true;
      }
      case 'bellwarden': {
        const bronze = mat(c, { metalness: 0.75, roughness: 0.35 });
        add(S.cone, bronze, 1.1, 1.7, 1.1, 0, 1.45, 0);
        add(S.lowSphere, bronze, 0.5, 0.35, 0.5, 0, 2.35, 0);
        add(S.torus, bronze, 1.0, 1.0, 0.6, 0, 0.65, 0).rotation.x = Math.PI / 2;
        add(S.box, mat(0x5a5a64), 0.3, 0.6, 0.3, -0.5, 0.3, 0);
        add(S.box, mat(0x5a5a64), 0.3, 0.6, 0.3, 0.5, 0.3, 0);
        add(S.lowSphere, mat(0x6a6a72), 0.38, 0.38, 0.38, -1.3, 1.0, 0.2);
        add(S.lowSphere, mat(0x6a6a72), 0.38, 0.38, 0.38, 1.3, 1.0, 0.2);
        const ey = new T.MeshBasicMaterial({ color: 0x7fe6f0 });
        add(S.sphere, ey, 0.14, 0.14, 0.06, -0.3, 1.6, 0.78);
        add(S.sphere, ey, 0.14, 0.14, 0.06, 0.3, 1.6, 0.78);
        add(S.torus, mat(0x6a6a72), 1.7, 1.7, 1.7, 0, 1.6, -0.6);
        return true;
      }
      case 'clockmaster': {
        add(S.box, mat(c), 1.0, 1.7, 0.7, 0, 1.15, 0);
        add(S.cyl, mat(0xf4efe0), 0.36, 0.06, 0.36, 0, 1.55, 0.37).rotation.x = Math.PI / 2;
        const hand = add(S.box, mat(0xd0a040, { metalness: 0.7 }), 0.04, 0.3, 0.03, 0, 1.6, 0.42);
        hand.userData.spinZ = 1;
        add(S.lowSphere, mat(0xb07a40, { metalness: 0.7, roughness: 0.3 }), 0.3, 0.3, 0.3, 0, 2.25, 0);
        add(S.sphere, eyeMat, 0.09, 0.09, 0.05, -0.12, 2.28, 0.26);
        add(S.sphere, eyeMat, 0.09, 0.09, 0.05, 0.12, 2.28, 0.26);
        const pend = add(S.lowSphere, mat(0xd0a040, { metalness: 0.8 }), 0.18, 0.18, 0.08, 0, 0.6, 0.38);
        pend.userData.pend = true;
        add(S.cyl, mat(0xb07a40, { metalness: 0.6 }), 0.1, 0.9, 0.1, -0.75, 1.1, 0).rotation.z = 0.6;
        add(S.cyl, mat(0xb07a40, { metalness: 0.6 }), 0.1, 0.9, 0.1, 0.75, 1.1, 0).rotation.z = -0.6;
        return true;
      }
      case 'mechwarden': {
        const brass = mat(c, { metalness: 0.7, roughness: 0.35 }), iron = mat(0x4a4a52, { metalness: 0.6 });
        add(S.box, brass, 1.4, 1.3, 0.9, 0, 1.3, 0);
        add(S.lowSphere, iron, 0.45, 0.4, 0.45, 0, 2.2, 0);
        add(S.box, new T.MeshBasicMaterial({ color: 0x6ac8ff }), 0.55, 0.1, 0.05, 0, 2.22, 0.42);
        const gear = add(S.torus, mat(0xe8c060, { metalness: 0.8 }), 0.4, 0.4, 0.4, 0, 1.35, 0.46);
        gear.userData.spinZ = 1;
        add(S.box, iron, 0.35, 0.7, 0.35, -0.45, 0.35, 0);
        add(S.box, iron, 0.35, 0.7, 0.35, 0.45, 0.35, 0);
        add(S.box, iron, 0.3, 1.0, 0.3, -1.0, 1.1, 0.1).rotation.z = 0.4;
        add(S.box, iron, 0.3, 1.0, 0.3, 1.0, 1.1, 0.1).rotation.z = -0.4;
        add(S.torus, brass, 1.8, 1.8, 1.8, 0, 1.6, -0.6);
        return true;
      }
    }
    return false;
  }
});
