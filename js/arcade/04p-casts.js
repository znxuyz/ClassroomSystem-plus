/* ============================================
   秘儀地城 · 新出手方式(v3.0)
   ────────────────────────────────────────────
   原本 227 招的出手方式多半是「發射、斬擊、繞身、地面圈」幾種,
   看起來很像。這裡加上 12 種新的出手方式,並把一部分招式改用新的方式出手:
     反彈彈、分裂彈、陷阱、持續光束、標記後引爆、蓄力重擊、
     躍起砸地、穿身突刺、屏障牆、吸入、迴旋、連段(自動二段、三段)。
   ArcCast 是共用的做法;下面的 Object.assign(ArcFx, …) 是改過的招式,
   會蓋掉 04-effects.js 等檔案裡同名的效果。長相在 04m-vfx-casts.js。

   每個做法會在生出來的子彈、地形上留下記號(b.cast、z.cast)與
   掛勾(z.onTrigger、z.onBlock、z.onStage…),特效層包住這些掛勾來畫畫面,
   這裡只管傷害與判定。
============================================ */

const ArcCast = {
  /* 連段各段的時間(特效層照同一張表對拍子) */
  T: {
    hagalaz: [0.35, 0.65, 0.95],
    fateSpikes: [0, 0.38, 0.8],
    stormSym: [0, 0.3, 0.62],
    magician: [0, 0.18, 0.36],
    tScepter: [0, 0.38],
    tCrown: [0, 0.4, 0.8],
    tGallows: [0, 0.6],
    qian: [0, 0.2, 0.4],
    iDual: [0, 0.5],
    iShi: [0, 0.35],
    scorpio: [0, 0.16, 0.32],
    taurus: 0.5,
    aNova: [0, 1.4],
    aTide: [0, 0.45],
    gzHeWood: [0, 0.22, 0.44],
    gzQiHeaven: [0, 0.4, 0.8],
    gzQiHuman: [0, 0.4, 0.8],
    alCalcine: [0, 0.45],
    alProject: 0.35,
    alPewter: 0.45,
    alOpus: [0, 1]
  },

  /* 反彈彈:打中後找下一隻還沒打過的怪彈過去,最多 n 次,每次傷害乘 k */
  bounce(G, o, n, k, range) {
    const hit = new Set();
    const fire = (opt, left) => {
      const user = opt.onHit;
      return G.shoot(Object.assign({}, opt, { hit: new Set(hit), cast: 'bounce', hop: n - left,
        onHit: (e, b) => {
          hit.add(e);
          if (user) user(e, b);
          if (left <= 0) return;
          const t = G.nearest(e.x, e.z, range || 6, x => !hit.has(x));
          if (!t) return;
          b.done = true;
          const nb = fire(Object.assign({}, opt, { x: e.x, z: e.z, ang: Math.atan2(t.x - e.x, t.z - e.z), dmg: Math.max(1, Math.round(opt.dmg * k)),
            life: 0.8, homing: t, turn: 14 }), left - 1);
          if (b.onBounce) b.onBounce(b, nb, e);
        } }));
    };
    return fire(o, n);
  },

  /* 分裂彈:打中(或飛到盡頭)時在那一點裂成 n 顆小彈,往前方散開 */
  split(G, o, n, sub) {
    const user = o.onHit;
    const burst = (b, x, z, skip) => {
      if (b.splitDone) return;
      b.splitDone = true;
      const spread = sub.spread == null ? 1.2 : sub.spread;
      for (let i = 0; i < n; i++) {
        const a = b.ang + (n === 1 ? 0 : (i / (n - 1) - 0.5) * spread);
        const s = G.shoot(Object.assign({ x, z, ang: a, speed: 11, life: 0.5, size: 0.5, cast: 'splitChild', cx: b.childCx }, sub, { hit: new Set(skip ? [skip] : []) }));
        s.parentB = b;
      }
      if (b.onSplit) b.onSplit(b, x, z);
    };
    return G.shoot(Object.assign({}, o, { cast: 'split',
      onHit: (e, b) => { if (user) user(e, b); b.done = true; burst(b, e.x, e.z, e); },
      onEnd: b => { if (!b.splitDone && b.life <= 0 && sub.atEnd) burst(b, b.x, b.z, null); } }));
  },

  /* 陷阱:先埋在地上,過 arm 秒後有怪踩進 r 就觸發 */
  trap(G, o) {
    return G.zone({ x: o.x, z: o.z, r: o.r || 1.2, life: o.life || 6, tick: 0.05, color: o.color, cast: 'trap', mech: true, armT: o.arm == null ? 0.3 : o.arm,
      onTick: z => {
        if (z.fired || G.time - z.t0 < z.armT) return;
        const e = G.enemies.find(x => x.spawn <= 0 && x.hp > 0 && Math.hypot(x.x - z.x, x.z - z.z) < z.r + x.r * 0.5);
        if (!e) return;
        z.fired = true;
        z.life = 0;
        if (o.trigger) o.trigger(z, e);
        if (z.onTrigger) z.onTrigger(z, e);
      } });
  },

  /* 持續光束:從主角身上射出,持續 dur 秒,可以左右掃;同一隻怪每 cd 秒吃一次 */
  beam(G, o) {
    const last = new Map();
    const a0 = o.ang, sweep = o.sweep || 0;
    /* o.track(3.27.1):光束在提示的扇形裡(±sweep/2)自動轉向最近的怪,沒有怪才照原本左右掃 */
    let cur = o.still ? a0 : a0 - sweep / 2, prevT = null;
    const z = G.zone({ x: G.p.x, z: G.p.z, r: 0.5, life: o.dur, tick: o.tick || 0.05, color: o.color, cast: 'beam', mech: true, follow: true,
      len: o.len, w: o.w, ang: cur,
      anim: (z) => {
        const k = 1 - Math.max(0, z.life) / z.max;
        const dt = prevT == null ? 0 : Math.max(0, G.time - prevT); prevT = G.time;
        /* o.lock(3.62.0,使用者 12/28:鎖定敵人的鎖鏈根本沒有鎖在同一個敵人上):
           鎖住一隻怪,鏈條(光束)每一幀從主角連到牠身上,判定也跟著;牠倒下或跑出 len + 2 格才換最近的另一隻,
           都沒有就照原本的方向直直往前 */
        if (o.lock) {
          const ok = t => t && t.hp > 0 && t.spawn <= 0 && G.enemies.includes(t) && Math.hypot(t.x - G.p.x, t.z - G.p.z) <= o.len + 2;
          if (!ok(z.lockT)) z.lockT = z.lockT === undefined
            ? (G.nearest(G.p.x, G.p.z, o.len + 0.5, e => { const d = Math.atan2(e.x - G.p.x, e.z - G.p.z) - a0; return Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) < 0.6; })
               || G.nearest(G.p.x, G.p.z, o.len) || null)
            : (G.nearest(G.p.x, G.p.z, o.len) || null);
          const t = z.lockT;
          if (t) {
            z.ang = cur = Math.atan2(t.x - G.p.x, t.z - G.p.z);
            z.len = Math.min(o.len + 2, Math.hypot(t.x - G.p.x, t.z - G.p.z) + 0.3);
            return;
          }
        }
        const tg = o.track ? G.nearest(G.p.x, G.p.z, o.len, e => {
          const d = Math.atan2(e.x - G.p.x, e.z - G.p.z) - a0; return Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) <= sweep / 2 + 0.25; }) : null;
        if (tg || (o.track && prevT != null && z._turned)) {
          /* 3.62.0:會轉向的光束,目標倒下或走出扇形時也是慢慢轉回左右掃的位置,不會一下跳過去 */
          const want = tg ? Math.atan2(tg.x - G.p.x, tg.z - G.p.z) : o.still ? a0 : a0 + (k - 0.5) * sweep, d = Math.atan2(Math.sin(want - cur), Math.cos(want - cur));
          cur += Math.max(-3 * dt, Math.min(3 * dt, d));
          const off = Math.atan2(Math.sin(cur - a0), Math.cos(cur - a0));
          cur = a0 + Math.max(-sweep / 2, Math.min(sweep / 2, off));
          if (tg) z._turned = true;
        } else cur = o.still ? a0 : a0 + (k - 0.5) * sweep;
        z.ang = cur;
        /* 打到牆就停 */
        let d = o.len;
        while (d > 0.6 && G.blocked(G.p.x + Math.sin(z.ang) * d, G.p.z + Math.cos(z.ang) * d, 0.05)) d -= 0.4;
        z.len = d;
      },
      onTick: z => {
        arcInLine(G, G.p.x, G.p.z, z.ang, z.len, o.w).forEach(e => {
          if (G.time - (last.get(e) || -9) < (o.cd || 0.2)) return;
          last.set(e, G.time);
          G.damage(e, o.dmg, { elem: o.elem, src: 'card', card: o.card });
          if (o.onHit && e.hp > 0) o.onHit(e, z);
        });
      } });
    /* 3.62.0:放出去的那一刻就先定好方向與長度(鎖住的怪、牆),第一下判定和特效才會在同一條線上 */
    if (z && z.anim) try { z.anim(z, 0); } catch (_) {}
    /* 3.36.6:o.sheet 給了就沿著光束平貼一張光束圖,跟著光束轉向(只改長相) */
    if (o.sheet && z) try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx(o.sheet, G.p.x, 0.5, G.p.z, { size: o.len / 4, flat: true, add: true, loop: true, life: o.dur, color: o.sheetColor,
      track: () => (z.life > 0 ? { x: G.p.x + Math.sin(z.ang) * z.len / 2, z: G.p.z + Math.cos(z.ang) * z.len / 2, rot: z.ang - Math.PI / 2 } : null) }); } catch (_) {}
    return z;
  },

  /* 標記後引爆:印記跟著目標,時間到或目標死掉時炸開 */
  mark(G, t, o) {
    return G.zone({ x: t.x, z: t.z, r: 0.6, life: o.dur, tick: 9, color: o.color, cast: 'mark', mech: true, target: t,
      anim: z => {
        if (t.hp > 0 && G.enemies.includes(t)) { z.x = t.x; z.z = t.z; z.mesh.position.set(z.x, 0.05, z.z); }
        else if (!z.lost) { z.lost = true; z.life = Math.min(z.life, 0.001); }
      },
      end: z => { o.boom(z); if (z.onBoom) z.onBoom(z); } });
  },

  /* 屏障牆:在 (x,z) 立一道垂直於 ang、長 len 的牆,擋下敵方子彈,把碰到的怪推回去 */
  wall(G, o) {
    const sa = Math.sin(o.ang), ca = Math.cos(o.ang);
    const z = G.zone({ x: o.x, z: o.z, r: o.len / 2, life: o.life, tick: 0.02, color: o.color, cast: 'wall', mech: true, ang: o.ang, len: o.len, blocked: 0,
      onTick: z => {
        for (let i = G.ebullets.length - 1; i >= 0; i--) {
          const b = G.ebullets[i];
          const dx = b.x - z.x, dz = b.z - z.z;
          const across = dx * sa + dz * ca;          // 離牆面多遠(牆的正前方是 +)
          const along = Math.abs(dx * ca - dz * sa);  // 沿著牆多遠
          if (Math.abs(across) < 0.45 && along < z.len / 2 + 0.2) {
            z.blocked++;
            if (z.onBlock) z.onBlock(z, b);
            G.removeMesh(b); G.ebullets.splice(i, 1);
          }
        }
        G.enemies.forEach(e => {
          if (e.spawn > 0 || e.boss) return;
          const dx = e.x - z.x, dz = e.z - z.z;
          const across = dx * sa + dz * ca, along = Math.abs(dx * ca - dz * sa);
          if (Math.abs(across) < 0.4 + e.r && along < z.len / 2 + e.r) {
            const push = (across >= 0 ? 1 : -1) * (0.4 + e.r - Math.abs(across) + 0.05);
            G.moveCircle(e, sa * push, ca * push);
          }
        });
      } });
    return z;
  },

  /* 吸入:r 範圍內的小怪往中心拉,life 秒後 end */
  vortex(G, o) {
    return G.zone({ x: o.x, z: o.z, r: o.r, life: o.life, tick: 0.1, color: o.color, cast: 'vortex', mech: true,
      onEnemy: (e, z) => {
        const d = Math.hypot(z.x - e.x, z.z - e.z);
        if (d > 0.35 && !e.boss) G.knock(e, Math.atan2(z.x - e.x, z.z - e.z), Math.min(o.pull || 1.1, d * 0.45));
        if (o.onEnemy) o.onEnemy(e, z);
      },
      end: z => o.end && o.end(z) });
  },

  /* 蓄力:等 t 秒才出手(方向在按下的那一刻就定了) */
  charge(G, t, fn) {
    G.p.charging = Math.max(G.p.charging || 0, t);
    G.later.push({ t, fn });
  },

  /* 躍起砸地:跳到 ang 方向 dist 格,落地時叫 land */
  leap(G, ang, dist, dur, h, land) {
    let d = dist;
    while (d > 0.5 && G.blocked(G.p.x + Math.sin(ang) * d, G.p.z + Math.cos(ang) * d, G.p.r)) d -= 0.5;
    const from = { x: G.p.x, z: G.p.z };
    G.dash(ang, d, d / dur, { leap: h, pass: true, cast: 'leap', from, end: () => land(from) });
    G.p.iframe = Math.max(G.p.iframe, dur + 0.15);
    return G.p.dash;
  },

  /* 迴旋:飛出去 out 秒後轉回主角手上,去程、回程各打一次 */
  boomerang(G, o, out) {
    return G.shoot(Object.assign({ pierce: 99, ignoreWalls: true, life: 2, cast: 'boomerang' }, o, {
      steer: (b, dt) => {
        b.age = (b.age || 0) + dt;
        if (!b.back) {
          b.ang += (o.curve || 0) * dt;
          if (b.age > out) { b.back = true; b.hit.clear(); if (b.onTurn) b.onTurn(b); }
        } else {
          const want = Math.atan2(G.p.x - b.x, G.p.z - b.z);
          b.ang = G.turnTo(b.ang, want, dt * 9);
          b.speed = Math.min(o.backSpeed || 20, b.speed + dt * 18);
          if (Math.hypot(G.p.x - b.x, G.p.z - b.z) < 0.7) b.done = true;
        }
        b.vx = Math.sin(b.ang) * b.speed; b.vz = Math.cos(b.ang) * b.speed;
      } }));
  },

  /* 直線光束(一瞬間):從主角往 ang 打出一道長 len、寬 w 的光,碰到牆就停;回傳打到的怪 */
  line(G, ang, len, w, fn) {
    let d = len;
    while (d > 0.6 && G.blocked(G.p.x + Math.sin(ang) * d, G.p.z + Math.cos(ang) * d, 0.05)) d -= 0.4;
    const hits = arcInLine(G, G.p.x, G.p.z, ang, d, w);
    hits.forEach(e => fn(e));
    G._lineLen = d;
    return hits;
  },

  /* 穿身突刺:往前衝,穿過一排怪(不撞開),每隻打一次;衝完叫 end(打到的怪, 起點) */
  pierce(G, ang, dist, speed, o) {
    const hits = [], from = { x: G.p.x, z: G.p.z };
    G.dash(ang, dist, speed, Object.assign({}, o, { pass: true, cast: 'pierce', from,
      onHit: e => { hits.push(e); if (o.onHit) o.onHit(e); },
      end: () => o.end && o.end(hits, from) }));
    return G.p.dash;
  }
};

/* ═════════ 盧恩 ═════════ */
Object.assign(ArcFx, {
  /* 財富 ᚠ:金幣彈打中後彈向下一隻,最多彈 2 次 */
  goldBolt(G, c) {
    gdTrail(G, ArcCast.bounce(G, { ang: c.aim, dmg: 12, elem: 'phys', color: ARC_ELEM_COLOR.gold, glyph: 'ᚠ', card: 'fehu', coin: true,
      onHit: e => { if (G.rand() < 0.15) G.dropGold(e.x, e.z, 1); if ((c._bf = (c._bf || 0) + 1) <= 3) try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_fireworks_bloom', e.x, 1, e.z, { size: 2, life: 0.8, color: 0xffe0a0 }); } catch (_) {} } }, 2, 0.75, 6), 'gd_electric_magic_arrow_strike', 2.2, 0xffe08a);   // 3.35.37:用 00GameDevs 錄成的看板圖(只改長相)   // 3.36.16:子彈本體跟著特效庫的飛彈(只改長相)
  },
  /* 收穫 ᛃ:荊棘先埋在地上,怪踩到才長出來 */
  thorns(G, c) {
    /* 3.27.1:有怪就丟在牠往你走 0.6 秒會到的地方(怪都會朝主角走,這就是預判),不超過 5.5 格;沒怪照原本丟前方 */
    const tg = G.inCone(c.aim, 5.5, 0.6);
    let pt = arcTargetPoint(G, c.aim, 3.5);
    if (tg && !tg.boss) {
      const dx = G.p.x - tg.x, dz = G.p.z - tg.z, D = Math.hypot(dx, dz) || 1;
      const step = Math.max(0, Math.min(D - 1.2, (tg.speed || 0) * 0.6));
      const px = tg.x + dx / D * step, pz = tg.z + dz / D * step;
      if (!G.blocked(px, pz, 0.3)) pt = { x: px, z: pz };
    }
    ArcCast.trap(G, { x: pt.x, z: pt.z, r: 1.3, life: 6, arm: 0.3, color: 0x9be070,
      trigger: z => {
        G.aoe(z.x, z.z, 1.7, 8, { elem: 'phys', card: 'jera', onHit: e => G.status(e, 'slow', 1.2, 0.6) });
        G.zone({ x: z.x, z: z.z, r: 1.7, life: 3, tick: 1, tt: 1, color: 0x9be070, cast: 'thornBed',
          onEnemy: e => G.damage(e, 5, { elem: 'phys', src: 'card', card: 'jera' }) });
        /* 3.35.16:荊棘床長出 00GameDevs 的棘蔓綻冠(看板圖,只改長相) */
        try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_thorn_crown', z.x, 0.4, z.z, { size: 3.6, life: 2.4 }); } catch (_) {}
      } });
  },
  /* 冰雹 ᚺ:自動三段,三顆冰雹依序砸在同一處,一顆比一顆大;每顆各削一次韌,第三顆削韌 ×2(12/15) */
  hail(G, c) {
    const pt = arcTargetPoint(G, c.aim, 4);
    const R = [0.8, 1.05, 1.45], D = [6, 8, 12];
    /* 3.35.8:特效庫為這招畫的三段冰雹,三次砸落跟著三段傷害的時間(只改長相) */
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('hail_burst', pt.x, 0.08, pt.z, { size: 3, flat: true, add: true, life: 1.2 }); } catch (_) {}
    ArcCast.T.hagalaz.forEach((t, i) => G.later.push({ t, fn: () => {
      G.aoe(pt.x, pt.z, R[i], D[i], { elem: 'ice', card: 'hagalaz', tKey: 'hail' + i, tough: i === 2 ? 2 : 1,
        onHit: e => { if (i === 2) G.status(e, 'slow', 1.5, 0.3); } });
      if (G.ownedRelic('hailCore')) {
        G.relicFired('hailCore');
        for (let k = 0; k < 3; k++) {
          G.shoot({ x: pt.x, z: pt.z, ang: k / 3 * Math.PI * 2 + G.rand(), speed: 8, life: 0.4, dmg: 5,
                    elem: 'ice', color: ARC_ELEM_COLOR.ice, size: 0.45, src: 'relic' });
        }
      }
    } }));
    G._hailPt = pt;
  },
  /* 冰 ᛁ:寒冰射線持續 1 秒,往前左右掃過 */
  iceRay(G, c) {
    const notch = G.ownedRelic('isaNotch');
    /* 3.62.0:跟隨型,扇形裡有怪就自動轉向它(使用者 12/28:跟隨角色的光束最好可以自動轉向) */
    const bz = ArcCast.beam(G, { ang: c.aim, sweep: 0.7, dur: 1, len: 9, w: 0.9, dmg: 3, cd: 0.2, elem: 'ice', card: 'isa', color: ARC_ELEM_COLOR.ice, track: true,
      onHit: e => {
        const wasSlow = e.st.slow && e.st.slow.t > 0;
        G.status(e, 'slow', 2, 0.3);
        if (notch && wasSlow && (e._notch || -9) < G.time - 4) { e._notch = G.time; G.status(e, 'freeze', 0.4); G.relicFired('isaNotch'); if (e.st.freeze && e.st.freeze.t > 0) G.fuse('isaNotch', 'freeze', e); }
      } });
    /* 3.35.3:光束上鋪一條特效庫為這招畫的寒冰射線,跟著光束轉、碰到牆就縮短(只改長相) */
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx && bz) ArcVfx.sheetFx('frost_beam', G.p.x, 0.9, G.p.z, { size: 9.5 / 4, flat: true, add: true, loop: true, life: 1.05,
      track: () => { if (!(bz.life > 0)) return null; const W = Math.max(1.2, bz.len || 9) / 0.95, off = 0.47 * W;
        return { x: G.p.x + Math.sin(bz.ang) * off, z: G.p.z + Math.cos(bz.ang) * off, rot: bz.ang - Math.PI / 2 }; } }); } catch (_) {}
  },
  /* 匱乏 ᚾ:打上詛咒印記(攻擊減半 5 秒),印記結束或目標倒下時炸開 */
  curse(G, c) {
    const t = G.inCone(c.aim, 10, 0.6);
    if (!t) { G.puff(G.p.x, G.p.z, ARC_ELEM_COLOR.dark, 1.4); return; }
    G.bolt(G.p.x, G.p.z, t.x, t.z, ARC_ELEM_COLOR.dark);
    G.status(t, 'weaken', 5, 0.5);
    /* 12/15:全部屬性抗性 -25% 5 秒 */
    t.resDown = G.time + 5;
    ArcUI.dmgNum(t.x, t.z, '抗性 -25%', false, 'dark', 'info');
    G.damage(t, 6, { elem: 'dark', src: 'card', card: 'nauthiz' });
    t._cursed = true;
    ArcCast.mark(G, t, { dur: 5, color: ARC_ELEM_COLOR.dark,
      boom: z => G.aoe(z.x, z.z, 1.8, 14, { elem: 'dark', card: 'nauthiz' }) });
    /* 3.35.17:詛咒打中時怪身上纏一圈 00GameDevs 的鉤咒縛陣,跟著怪走(看板圖,只改長相) */
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_binding_curse', t.x, 0.9, t.z, { size: 2.4, life: 2.4,
      track: () => (t.hp > 0 && G.enemies.indexOf(t) >= 0 ? { x: t.x, z: t.z } : null) }); } catch (_) {}
  },
  /* 野牛 ᚢ:衝過一排怪,身後再補一圈震波 */
  charge(G, c) {
    const horn = G.ownedRelic('uruzHorn');
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_smoke_puff', G.p.x, 0.6, G.p.z, { size: 3.2, life: 1, color: 0xe8d0a8 }); } catch (_) {}   // 3.35.37:用 00GameDevs 錄成的看板圖(只改長相)
    ArcCast.pierce(G, c.aim, 5.5, 17, { dmg: 18, card: 'uruz', elem: 'phys',
      trail: (x, z) => G.puff(x, z, 0xc8a070, 0.8),
      end: (hits, from) => {
        G.later.push({ t: 0.12, fn: () => {
          try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_shockwave', (from.x + G.p.x) / 2, 0.5, (from.z + G.p.z) / 2, { size: 4.4, life: 1 }); } catch (_) {}   // 3.35.37:用 00GameDevs 錄成的看板圖(只改長相)
          const a = c.aim, sa = Math.cos(a), ca = -Math.sin(a);
          G.fuse('uruzHorn', 'charge', new Set(hits).size);
          hits.forEach(e => {
            if (e.hp <= 0) return;
            /* 12/15:衝過擊破中的怪,擊破時間 +1 秒(僵直也 +1 秒) */
            if (e.tough && e.tough.broken) {
              e.tough.broken += 1;
              if (e.st.stun && e.st.stun.t > 0) e.st.stun.t += 1;
              ArcUI.dmgNum(e.x, e.z, '擊破 +1 秒', false, 'phys', 'info');
            }
            G.damage(e, 8, { elem: 'phys', src: 'card', card: 'uruz' });
            const side = (e.x - from.x) * sa + (e.z - from.z) * ca >= 0 ? 1 : -1;
            if (e.hp > 0) G.knock(e, Math.atan2(sa * side, ca * side), 1.1);
            if (horn) G.relicFired('uruzHorn');
            if (horn) for (let k = 0; k < 3; k++) G.shoot({ x: e.x, z: e.z, ang: G.rand() * Math.PI * 2, speed: 9, life: 0.35,
              dmg: 8, color: 0xc8a070, size: 0.45, src: 'relic' });
          });
        } });
      } });
    G.shake = 0.12;
  },
  /* 火炬 ᚲ:火球打中後裂成 3 顆小火球 */
  fireball(G, c) {
    const wick = G.ownedRelic('kenazWick');
    const fb = ArcCast.split(G, { ang: c.aim, dmg: 15, elem: 'fire', color: ARC_ELEM_COLOR.fire, size: 1.05, glyph: 'ᚲ', card: 'kenaz',
      onHit: e => { if (wick) e._wick = G.time;
        /* 3.35.21:主火球打中時炸開 00GameDevs 的翻焰爆破(看板圖,只改長相) */
        try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_rolling_fireburst', e.x, 0.8, e.z, { size: 3, life: 1.1 }); } catch (_) {} } }, 3,
      { dmg: 6, elem: 'fire', color: ARC_ELEM_COLOR.fire, card: 'kenaz', speed: 10, life: 0.5, size: 0.5, spread: 1.3,
        onHit: e => { if (wick) e._wick = G.time; } });
    if (typeof gdTrail === 'function') gdTrail(G, fb, 'gd_plasma_bolt', 2.4, 0xffa060);   // 3.36.11:特效庫看板圖(只改長相)
  },
  /* 保護 ᛉ:前方立一道符文牆,擋子彈 4 秒 */
  aegis(G, c) {
    const pt = arcAhead(G, c.aim, 1.6);
    const wz = ArcCast.wall(G, { x: pt.x, z: pt.z, ang: c.aim, len: 3.4, life: 4, color: 0xffe080 });
    /* 3.35.8:牆上鋪一條特效庫為這招畫的符文牆,沿著牆的方向(只改長相) */
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('rune_wall', pt.x, 0.12, pt.z, { size: 0.95, flat: true, add: true, loop: true, life: 4, rot: c.aim,
      track: () => (wz && wz.life > 0 ? { x: wz.x, z: wz.z } : null) }); } catch (_) {}
  },
  /* 太陽 ᛋ:三顆小太陽繞著身邊轉,怪一靠近就飛過去撞(待命追擊,3.10.6) */
  sunAura(G) {
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('sun_runes_orbit', G.p.x, 0.6, G.p.z, { size: 3.6, loop: true, life: 3, track: () => ({ x: G.p.x, z: G.p.z }) }); } catch (_) {}   // 3.36.4:用特效庫的序列圖(只改長相)
    for (let i = 0; i < 3; i++) {
      G.orbitAdd({ rad: 1.7, speed: 4, life: 3, color: 0xffb040, size: 0.9, group: 'sowilo', cast: 'orbitSun', path: 'seek', knock: 1.2,
        onTouch: e => G.damage(e, 6, { elem: 'fire', src: 'card', card: 'sowilo' }) });
    }
  },
  /* 信使 ᚨ:蓄力 0.35 秒,風波變大 */
  gust(G, c) {
    const a = c.aim;
    ArcCast.charge(G, 0.35, () => {
      const b = G.shoot({ ang: a, dmg: 12, elem: 'wind', color: ARC_ELEM_COLOR.wind, speed: 15, life: 0.6, r: 1.4, size: 2.6,
        pierce: 99, card: 'ansuz', glyph: 'ᚨ', cast: 'charged', onHit: e => G.knock(e, a, 2.5) });
      /* 3.35.8:風波下面跟著一道特效庫為這招畫的風刃(只改長相) */
      /* 3.35.40:風波本體換成 00GameDevs 的螺旋疾風看板圖,照飛行方向轉(只改長相) */
      try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx && b) ArcVfx.sheetFx('gd_spiral_gale', b.x, 0.9, b.z, { size: 2.6, loop: true, life: 0.65, rot: Math.atan2(-Math.cos(b.ang) * 0.85, Math.sin(b.ang)),
        track: () => (G.bullets.indexOf(b) >= 0 ? { x: b.x, z: b.z, rot: Math.atan2(-Math.cos(b.ang) * 0.85, Math.sin(b.ang)) } : null) }); } catch (_) {}
      try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx && b) ArcVfx.sheetFx('wind_crescent', b.x, 0.25, b.z, { size: 3, flat: true, add: true, loop: true, life: 0.65,
        track: () => (G.bullets.indexOf(b) >= 0 ? { x: b.x - Math.sin(b.ang) * 0.9, z: b.z - Math.cos(b.ang) * 0.9, rot: b.ang - Math.PI / 2 } : null) }); } catch (_) {}
    });
  },
  /* 命運突刺暴劫(大招):自動三段 —— 八方地刺、外圈地刺、中心巨刺擊飛 */
  fateSpikes(G) {
    const [t1, t2, t3] = ArcCast.T.fateSpikes;
    const x = G.p.x, z = G.p.z;
    G.later.push({ t: t1, fn: () => {
      for (let i = 0; i < 8; i++) arcSpikeLine(G, x, z, i / 8 * Math.PI * 2, 4, 12, { color: 0xc0a0ff, card: 'fateSpikes', sheet: i % 2 ? null : 'gd_ice_pillar_skill', every: 3, sheetSize: 2, sheetColor: 0xd8c0ff });   // 3.36.14:組合技用特效庫看板圖(只改長相)
      G.shake = 0.15;
    } });
    G.later.push({ t: t2, fn: () => {
      for (let i = 0; i < 8; i++) {
        const a = (i + 0.5) / 8 * Math.PI * 2;
        arcSpikeLine(G, x + Math.sin(a) * 2.4, z + Math.cos(a) * 2.4, a, 5, 12, { color: 0xc0a0ff, card: 'fateSpikes', sheet: i % 2 ? 'gd_ice_pillar_skill' : null, every: 3, sheetSize: 2, sheetColor: 0xd8c0ff });
      }
      G.shake = 0.2;
    } });
    G.later.push({ t: t3, fn: () => {
      try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_energy_burst', x, 0.9, z, { size: 6, life: 0.9, color: 0xd0b0ff }); } catch (_) {}
      G.aoe(x, z, 3, 40, { elem: 'phys', card: 'fateSpikes',
        onHit: e => { G.knock(e, Math.atan2(e.x - x, e.z - z), 1.6); G.status(e, 'stun', 0.6); } });
      G.shake = 0.4;
    } });
  },
  /* 諸神黃昏(大招):蓄力 0.4 秒,巨劍再劈下 */
  ragnarok(G, c) {
    const a = c.aim;
    ArcCast.charge(G, 0.4, () => {
      const R = 5.5, W = 2.3;
      G.arcFx(G.p.x, G.p.z, a, R, 0xff9a3a, W);
      try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_flame_surge', G.p.x + Math.sin(a) * 2.8, 1, G.p.z + Math.cos(a) * 2.8, { size: 6.4, life: 1.1 }); } catch (_) {}   // 3.36.14:組合技用特效庫看板圖(只改長相)
      try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_rolling_fireburst', G.p.x + Math.sin(a) * 4.2, 0.8, G.p.z + Math.cos(a) * 4.2, { size: 4.6, life: 1 }); } catch (_) {}
      G.later.push({ t: 0.08, fn: () => G.arcFx(G.p.x, G.p.z, a, R * 0.8, 0xfff0a0, W) });
      arcInFan(G, G.p.x, G.p.z, a, R, W).forEach(e => G.damage(e, 220, { elem: 'fire', src: 'card', card: 'ragnarok', crit: true }));
      G.shake = 0.45;
    });
  },
  /* 連鎖風暴交響曲(大招):自動三段,三道閃電一道比一道強,各自連鎖 */
  stormSym(G) {
    const D = [35, 45, 60], J = [4, 5, 6];
    ArcCast.T.stormSym.forEach((t, k) => G.later.push({ t, fn: () => {
      let from = { x: G.p.x, z: G.p.z };
      const seen = new Set();
      for (let j = 0; j <= J[k]; j++) {
        const e = G.nearest(from.x, from.z, j === 0 ? 12 : 6, x => !seen.has(x));
        if (!e) break;
        seen.add(e);
        G.bolt(from.x, from.z, e.x, e.z, ARC_ELEM_COLOR.thunder);
        if (j < 3) try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_thunder_strike', e.x, 1.2, e.z, { size: 2.6 + k * 0.6, life: 0.8, add: true }); } catch (_) {}   // 3.36.14:組合技用特效庫看板圖(只改長相)
        G.damage(e, D[k], { elem: 'thunder', src: 'card', card: 'stormSym' });
        from = { x: e.x, z: e.z };
      }
      G.shake = 0.15 + k * 0.08;
    } }));
  },
  /* 歡愉的饋贈:前方捲起旋風,把怪吸到中間,再 10 點並發呆 2 秒 */
  joyGift(G, c) {
    const pt = arcAhead(G, c.aim, 3.2);
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_wind_vortex', pt.x, 0.7, pt.z, { size: 7, life: 0.9, color: 0xffd0e8 }); } catch (_) {}   // 3.36.14:組合技用特效庫看板圖(只改長相)
    ArcCast.vortex(G, { x: pt.x, z: pt.z, r: 3.6, life: 0.7, pull: 1.3, color: ARC_ELEM_COLOR.wind,
      end: z => { try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('heart_pop', z.x, 1, z.z, { size: 3.4, life: 1 }); } catch (_) {} G.aoe(z.x, z.z, 2.2, 10, { elem: 'phys', card: 'joyGift', onHit: e => G.status(e, 'charm', 2) }); } });
  },
  /* 白馬躍遷:躍向前方,回 15 血,落地震暈周圍 */
  whiteHorse(G, c) {
    G.heal(15);
    ArcCast.leap(G, c.aim, 4, 0.38, 1.6, () => {
      G.aoe(G.p.x, G.p.z, 2.3, 14, { elem: 'holy', card: 'whiteHorse', onHit: e => G.status(e, 'stun', 1) });
      G.shake = 0.2;
      try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('holy_burst', G.p.x, 0.8, G.p.z, { size: 4.6, life: 0.9 }); } catch (_) {}   // 3.36.11:特效庫看板圖(只改長相)
    });
  }
});

/* ═════════ 塔羅 ═════════ */
Object.assign(ArcFx, {
  /* 魔術師 I:自動三段,火、冰、雷三顆元素球依序射出 */
  tMagician(G, c) {
    ARC_TRI_ELEM.forEach((el, i) => G.later.push({ t: ArcCast.T.magician[i], fn: () => {
      gdTrail(G, G.shoot({ ang: c.aim + (i - 1) * 0.08, dmg: 8, elem: el, color: ARC_ELEM_COLOR[el], size: 0.8, glyph: 'I', card: 'magician', cast: 'combo', stage: i,
        onHit: e => { if (el === 'ice') G.status(e, 'slow', 1.5, 0.3); G.puff(e.x, e.z, ARC_ELEM_COLOR[el], 1);
          try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx(el === 'fire' ? 'gd_fire_explosion' : el === 'ice' ? 'gd_ice_shatter' : 'gd_energy_burst', e.x, 0.8, e.z, { size: 2.4, life: 0.8 }); } catch (_) {} } }), 'gd_arcane_missile', 1.8);   // 3.36.8:用特效庫的序列圖(只改長相)   // 3.36.16:子彈本體跟著特效庫的飛彈(只改長相)
    } }));
    /* 12/15:三顆各自擲段數(03b-combat.js 的 segBy),三顆都 2 段以上再補一顆雷球 */
    const by = G._cx && G._cx.segBy;
    if (by && by.fire >= 2 && by.ice >= 2 && by.thunder >= 2) {
      G.later.push({ t: 0.56, fn: () => {
        gdTrail(G, G.shoot({ ang: c.aim, dmg: 8, elem: 'thunder', color: ARC_ELEM_COLOR.thunder, size: 1, glyph: 'I', card: 'magician', cast: 'combo', stage: 2,
          onHit: e => G.puff(e.x, e.z, ARC_ELEM_COLOR.thunder, 1.2) }), 'gd_plasma_bolt', 2, 0xc8f0ff);   // 3.36.16:子彈本體跟著特效庫的飛彈(只改長相)
      } });
    }
  },
  /* 皇帝 IV:躍起砸地 */
  tEmperor(G, c) {
    ArcCast.leap(G, c.aim, 2.4, 0.32, 1.4, () => {
      const x = G.p.x, z = G.p.z;
      G.aoe(x, z, 2.2, 22, { elem: 'phys', card: 'emperor', color: 0xf2c85a, onHit: e => G.knock(e, Math.atan2(e.x - x, e.z - z), 2.5) });
      G.shake = 0.22;
      /* 3.35.9:落地處裂出特效庫為這招畫的皇帝砸地(只改長相) */
      try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('emperor_slam', x, 0.08, z, { size: 4.8, flat: true, add: true, life: 0.9 }); } catch (_) {}
    });
  },
  /* 教皇 V:釘住目標,符燒完時炸開 */
  tHierophant(G, c) {
    const t = G.inCone(c.aim, 10, 0.6) || G.nearest(G.p.x, G.p.z, 8);
    if (!t) return;
    G.bolt(G.p.x, G.p.z, t.x, t.z, 0xfff2a0);
    G.status(t, 'stun', 1.5);
    ArcCast.mark(G, t, { dur: 1.5, color: 0xfff2a0,
      boom: z => G.aoe(z.x, z.z, 1.6, 12, { elem: 'holy', card: 'hierophant', color: 0xfff2a0 }) });
    /* 3.35.9:被釘住的怪腳下轉一個特效庫為這招畫的教皇封印,跟著怪走(只改長相) */
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('papal_seal', t.x, 0.06, t.z, { size: (t.r || 0.5) * 2 + 1.2, flat: true, add: true, loop: true, life: 1.5,
      track: () => (t.hp > 0 && G.enemies.indexOf(t) >= 0 ? { x: t.x, z: t.z } : null) }); } catch (_) {}
  },
  /* 戀人 VI:愛心打中後分成兩顆小愛心 */
  tLovers(G, c) {
    gdTrail(G, ArcCast.split(G, { ang: c.aim, dmg: 4, elem: 'holy', color: 0xff9ac8, size: 0.9, glyph: '♥', card: 'lovers',
      onHit: e => { G.status(e, 'turn', 3); G.puff(e.x, e.z, 0xff9ac8, 1); try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('heart_pop', e.x, 1.2, e.z, { size: 2, life: 1 }); } catch (_) {} } }, 2,
      { dmg: 3, elem: 'holy', color: 0xff9ac8, size: 0.55, card: 'lovers', spread: 1.4, speed: 10, life: 0.7, homing: null,
        onHit: e => G.status(e, 'turn', 3) }), 'gd_arcane_missile', 1.8, 0xffa8d0);   // 3.36.16:子彈本體跟著特效庫的飛彈(只改長相)
  },
  /* 正義 VIII:往前一道正義光束,把受過的傷還給整排的怪 */
  tJustice(G, c) {
    const amt = Math.max(10, (G.p.lastHurt || 0) * 1.5);
    ArcCast.line(G, c.aim, 10, 1.1, e => G.damage(e, amt, { elem: 'holy', src: 'card', card: 'justice', noCrit: true }));
    G.shake = 0.15;
    /* 3.35.9:沿著這條線劈出特效庫為這招畫的審判之刃,碰到牆就短一點(只改長相) */
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetLink) { const d = G._lineLen || 10;
      ArcVfx.sheetLink('justice_blade', G.p.x, G.p.z, G.p.x + Math.sin(c.aim) * d, G.p.z + Math.cos(c.aim) * d, { y: 0.3, add: true, life: 0.65, a0: 0.03, a1: 0.97 }); } } catch (_) {}
  },
  /* 惡魔 XV:鎖鏈光束連住前方 1 秒,每 0.25 秒吸血 */
  tDevil(G, c) {
    /* 3.62.0:鎖鏈鎖住前方一隻怪(使用者 12/28:鎖定敵人的鏈條沒有鎖在同一個敵人上),
       主角邊走,鏈條一直從身上連到牠身上;牠倒下才換最近的另一隻,前方沒有怪就直直往前 */
    const bz = ArcCast.beam(G, { ang: c.aim, dur: 1, len: 7, w: 0.8, dmg: 4, cd: 0.25, elem: 'dark', card: 'devil', color: 0xc04060, lock: true,
      onHit: () => G.heal(4) });
    /* 3.35.2:光束上鋪一條特效庫的鎖鏈(只改長相);3.62.0 起兩頭跟著主角和鎖住的怪,長度跟著拉長縮短 */
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx && bz) { const K = 1 / 0.83, a = c.aim, L0 = bz.len || 7;
      ArcVfx.sheetFx('tether_chain', G.p.x + Math.sin(a) * 0.42 * K * L0, 0.8, G.p.z + Math.cos(a) * 0.42 * K * L0, { size: K * L0 / 2.5, flat: true, add: true, rot: a - Math.PI / 2, life: 1.1,
        track: () => { if (!(bz.life > 0)) return null; const L = bz.len || 7, off = 0.42 * K * L;
          return { x: G.p.x + Math.sin(bz.ang) * off, z: G.p.z + Math.cos(bz.ang) * off, rot: bz.ang - Math.PI / 2, size: K * L / 2.5 }; } }); } } catch (_) {}
    G.buff('devil', 3, { dr: -0.3, icon: 'XV' });
  },

  /* 帝國權杖:自動二段,先震地,再推出一圈元素波 */
  tcScepter(G, c) {
    const el = G.pick(ARC_TRI_ELEM);
    const pt = arcAhead(G, c.aim, 1.4);
    G._scepterEl = el;
    G.aoe(pt.x, pt.z, 2.2, 15, { elem: 'phys', card: 'tScepter', color: 0xf2c85a });
    G.shake = 0.15;
    /* 3.35.23:權杖震地用 00GameDevs 的揚塵震波,第二段元素波依元素換成炎爆、霜爆或雷爆(看板圖,只改長相) */
    const gdFx = (id, sz, o) => { try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx(id, pt.x, 0.6, pt.z, Object.assign({ size: sz, life: 1.2 }, o)); } catch (_) {} };
    gdFx('gd_shockwave', 4.4);
    G.later.push({ t: ArcCast.T.tScepter[1], fn: () => {
      G.aoe(pt.x, pt.z, 3.4, 30, { elem: el, card: 'tScepter', color: ARC_ELEM_COLOR[el],
        onHit: e => G.knock(e, Math.atan2(e.x - pt.x, e.z - pt.z), 3) });
      gdFx(el === 'fire' ? 'gd_fire_explosion' : el === 'ice' ? 'gd_ice_shatter' : 'gd_energy_burst', 6, el === 'thunder' ? { add: true } : {});
      G.shake = 0.25;
    } });
  },
  /* 三位一體‧聖王加冕:自動三段 */
  tcCrown(G) {
    const T = ArcCast.T.tCrown;
    G.addShield(30);
    G.aoe(G.p.x, G.p.z, 3, 30, { elem: 'holy', card: 'tCrown', color: 0xffe070 });
    G.shake = 0.2;
    G.later.push({ t: T[1], fn: () => {
      G.aoe(G.p.x, G.p.z, 5, 60, { elem: 'holy', card: 'tCrown', color: 0xffe070, onHit: e => G.status(e, 'stun', 2) });
      G.shake = 0.35;
    } });
    G.later.push({ t: T[2], fn: () => {
      for (let i = 0; i < 2; i++) {
        const a = i * Math.PI + G.rand();
        G.dropHeart(G.p.x + Math.sin(a) * 1.5, G.p.z + Math.cos(a) * 1.5);
      }
    } });
  },
  /* 鋼鐵戰車:穿身衝過一整排,衝完身後再碾一次 */
  tcIron(G, c) {
    G.p.invuln = Math.max(G.p.invuln, 0.7);
    ArcCast.pierce(G, c.aim, 7, 28, { dmg: 60, card: 'tIron', elem: 'phys',
      end: hits => G.later.push({ t: 0.15, fn: () => hits.forEach(e => {
        if (e.hp > 0 && G.enemies.includes(e)) G.damage(e, 20, { elem: 'phys', src: 'card', card: 'tIron' });
      }) }) });
    G.shake = 0.2;
  },
  /* 審判日的因果報應:天秤蓄力 0.5 秒後落下 */
  tcKarma(G) {
    ArcCast.charge(G, 0.5, () => {
      G.aoe(G.p.x, G.p.z, 6, 120, { elem: 'holy', card: 'tKarma', color: 0xff8a7a });
      G.enemies.forEach(e => { if (!e.boss && e.hp > 0) G.status(e, 'turn', 3); });
      G.buff('karma', 5, { icon: '⚖' });
      G.shake = 0.4;
    });
  },
  /* 靈魂死神:鐮刀飛出去再繞回手上,去回各打一次;打死回血 */
  tcReaper(G, c) {
    gdTrail(G, ArcCast.boomerang(G, { ang: c.aim, dmg: 25, elem: 'dark', color: 0xc04080, speed: 14, size: 1.3, r: 0.8, glyph: '☠', card: 'tReaper', curve: 0,
      onHit: e => { if (e.hp <= 0) G.heal(20); } }, 0.36), 'gd_shadow_glaive', 2.6, 0xff90c0);   // 3.36.16:子彈本體跟著特效庫的飛彈(只改長相)
  },
  /* 倒懸之鐮:自動二段,先倒吊定住,再十字鐮刀環掃 */
  tcGallows(G) {
    G.aoe(G.p.x, G.p.z, 3.5, 20, { elem: 'dark', card: 'tGallows', color: 0xa98cff, onHit: e => G.status(e, 'stun', 0.8) });
    /* 3.35.15:身邊落下一圈特效庫為這招畫的絞刑鎖鏈,0.6 秒處決時一起收緊(只改長相) */
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gallows_chains', G.p.x, 0.12, G.p.z, { size: 7.6, flat: true, add: true, life: 0.93,
      track: () => ({ x: G.p.x, z: G.p.z }) }); } catch (_) {}
    G.later.push({ t: ArcCast.T.tGallows[1], fn: () => {
      for (let k = 0; k < 4; k++) G.arcFx(G.p.x, G.p.z, k * Math.PI / 2, 3.5, 0xb0a0ff, 1.7);
      G.aoe(G.p.x, G.p.z, 3.5, 40, { elem: 'dark', card: 'tGallows',
        onHit: e => { if (!e.boss && e.hp < e.maxHp * 0.2) G.damage(e, e.hp + 99, { elem: 'true', src: 'card', card: 'tGallows', noCrit: true }); } });
      G.shake = 0.25;
    } });
  },
  /* 末日審判‧月蝕:時停期間全場打上印記,時間一動一起引爆 */
  tcDoom(G) {
    G.bulletTime(1.5, 1);
    G.enemies.slice().forEach(e => {
      if (e.spawn > 0) return;
      ArcCast.mark(G, e, { dur: 1.5, color: 0x8090d0, boom: () => {
        if (e.hp <= 0 || !G.enemies.includes(e)) return;
        /* 3.70.0:對 Boss 改成目前生命 8%、最多 200 點 × 樓層加成(以前 15% 沒上限) */
        G.damage(e, Math.max(5, e.boss ? Math.min(e.hp * 0.08, 200 * G.relicK()) : e.hp * 0.3), { elem: 'true', src: 'card', card: 'tDoom', noCrit: true });
        if (e.hp > 0) G.damage(e, 60, { elem: 'dark', src: 'card', card: 'tDoom' });
      } });
    });
    G.later.push({ t: 1.5, fn: () => { G.shock(G.p.x, G.p.z, 12, 0xfff2a0); G.shake = 0.45; } });
    /* 3.35.15:結算前在身邊撕開一道特效庫為這招畫的末日裂隙,1.5 秒結算時正好合上炸開(只改長相) */
    G.later.push({ t: 1.05, fn: () => { try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('doom_rift', G.p.x, 0.2, G.p.z, { size: 8, flat: true, add: true, life: 0.85, rot: G.rand() * Math.PI }); } catch (_) {} } });
  }
});

/* ═════════ 易經 ═════════ */
Object.assign(ArcFx, {
  /* 乾 ☰:自動三段推掌,最後一掌把怪推開 */
  iQian(G, c) {
    const D = [8, 8, 12];
    ArcCast.T.qian.forEach((t, i) => G.later.push({ t, fn: () => {
      /* 12/18:第三掌打到的怪身上是 3 陽 0 陰(含這一爻)時,這一掌再多打一次(×2) */
      const b = G.shoot({ ang: c.aim, dmg: D[i], elem: 'phys', color: 0xf0d27a, speed: 15, life: 0.45, size: 1 + i * 0.2, r: 0.5 + i * 0.1, glyph: '☰', card: 'qian', cast: 'combo', stage: i,
        onHit: e => {
          const h = e.hex;
          if (i === 2 && h && h.yang === 3 && h.yin === 0 && e.hp > 0) {
            ArcUI.dmgNum(e.x, e.z, '純陽', false, 'phys', 'info');
            G.damage(e, D[i], { elem: 'phys', src: 'card', card: 'qian' });
          }
          if (e.hp > 0) G.knock(e, c.aim, i === 2 ? 2 : 0.5);
        } });
      gdTrail(G, b, 'gd_plasma_bolt', 2 + i * 0.5, 0xffe0a0);   // 3.36.17:子彈本體跟著特效庫的飛彈(只改長相)
      /* 3.35.6:每一掌下面跟著一面特效庫為這招畫的乾卦金輪,一掌比一掌大(只改長相) */
      try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx && b) ArcVfx.sheetFx('qian_disc', b.x, 0.3, b.z, { size: 1.2 + i * 0.3, flat: true, add: true, loop: true, life: 0.5,
        track: () => (G.bullets.indexOf(b) >= 0 ? { x: b.x, z: b.z, rot: b.ang - Math.PI / 2 } : null) }); } catch (_) {}
    } }));
  },
  /* 坤 ☷:前方隆起一道黃土牆,擋子彈 4 秒 */
  iKun(G, c) {
    const pt = arcAhead(G, c.aim, 1.6);
    ArcCast.wall(G, { x: pt.x, z: pt.z, ang: c.aim, len: 3.6, life: 4, color: 0xc8a050 });
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_smoke_puff', pt.x, 0.6, pt.z, { size: 4, life: 1.2, color: 0xe8d0a0 }); } catch (_) {}   // 3.35.33:用 00GameDevs 錄成的看板圖(只改長相)
    /* 12/15:土牆還在時卦象爆炸,牆這裡也跟著爆(03b-combat.js explodeHex) */
    ArcCombat.kunWall = { x: pt.x, z: pt.z, until: G.time + 4 };
    /* 12/18:牆隆起時壓在牆邊、之後被牆推回去的怪記一陰 */
    const cx = G._cx, sa = Math.sin(c.aim), ca = Math.cos(c.aim);
    G.zone({ x: pt.x, z: pt.z, r: 0.01, life: 4, tick: 0.2, mech: true,
      onTick: () => G.enemies.forEach(e => {
        if (e.spawn > 0 || e.hp <= 0) return;
        const dx = e.x - pt.x, dz = e.z - pt.z;
        if (Math.abs(dx * sa + dz * ca) < 0.9 + e.r && Math.abs(dx * ca - dz * sa) < 1.8 + e.r) ArcCombat.touchYao(G, e, cx);
      }) });
  },
  /* 震 ☳:化成閃電穿身衝過一排怪,衝過後每隻再落雷 */
  iZhen(G, c) {
    ArcCast.pierce(G, c.aim, 4, 20, { dmg: 18, elem: 'thunder', card: 'zhen',
      end: hits => G.later.push({ t: 0.12, fn: () => {
        hits.forEach((e, k) => {
          if (e.hp <= 0 || !G.enemies.includes(e)) return;
          G.bolt(e.x, e.z - 4, e.x, e.z, ARC_ELEM_COLOR.thunder);
          /* 3.35.16:前 3 隻再落一道 00GameDevs 的渦雷落擊(看板圖,只改長相) */
          if (k < 3) try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_thunder_strike', e.x, 1.1, e.z, { size: 3, add: true, life: 0.9, from: 0.15 }); } catch (_) {}
          G.damage(e, 8, { elem: 'thunder', src: 'card', card: 'zhen' });
        });
        /* 12/18:衝完立刻引爆衝過的每一隻怪身上的卦象(含這一爻),不用等時間到 */
        if (ArcCombat.school(G) === 'iching') hits.forEach(e => ArcCombat.explodeHex(G, e));
      } }) });
  },
  /* 兌 ☱:毒囊埋在地上,踩到才爆成毒沼 */
  iDui(G, c) {
    const pt = arcTargetPoint(G, c.aim, 3);
    ArcCast.trap(G, { x: pt.x, z: pt.z, r: 1.4, life: 6, arm: 0.3, color: ARC_ELEM_COLOR.poison,
      trigger: z => {
        G.zone({ x: z.x, z: z.z, r: 1.9, life: 4, tick: 1, color: ARC_ELEM_COLOR.poison, field: true,
          onEnemy: e => G.damage(e, 6, { elem: 'poison', src: 'card', card: 'dui' }) });
        /* 3.35.6:毒囊爆開後地上鋪一池特效庫為這招畫的兌澤毒沼(循環,只改長相) */
        try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('marsh_bubbles', z.x, 0.07, z.z, { size: 4.2, flat: true, loop: true, life: 4, alpha: 0.85 }); } catch (_) {}
      } });
  },

  /* 天崩地裂:一大塊岩石砸出去,打中或到盡頭裂成 5 塊碎石 */
  icSplit(G, c) {
    const sp = ArcCast.split(G, { ang: c.aim, dmg: 20, elem: 'phys', color: 0xd8b070, speed: 14, life: 0.55, size: 1.4, r: 0.7, card: 'iSplit' }, 5,
      { dmg: 8, elem: 'phys', color: 0xd8b070, speed: 14, life: 0.4, size: 0.6, card: 'iSplit', spread: 1.6, atEnd: true });
    if (typeof gdTrail === 'function') gdTrail(G, sp, 'gd_plasma_bolt', 2.8, 0xffd890);   // 3.36.14:組合技用特效庫看板圖(只改長相)
    G.shake = 0.15;
  },
  /* 水火既濟(大招,二段):先降冰雹,接著地火燒起 */
  icDual(G, c) {
    const pt = arcTargetPoint(G, c.aim, 4);
    G._dualPt = pt;
    G.aoe(pt.x, pt.z, 4.5, 40, { elem: 'ice', card: 'iDual', color: ARC_ELEM_COLOR.ice, onHit: e => G.status(e, 'slow', 2, 0.4) });
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('hail_burst', pt.x, 0.8, pt.z, { size: 9, life: 1 }); } catch (_) {}   // 3.36.14:組合技用特效庫看板圖(只改長相)
    G.shake = 0.2;
    G.later.push({ t: ArcCast.T.iDual[1], fn: () => {
      G.zone({ x: pt.x, z: pt.z, r: 4.5, life: 3.5, tick: 0.5, color: 0xff9a7a, spin: 1.2, field: true,
        onEnemy: e => G.damage(e, 16, { elem: 'fire', src: 'card', card: 'iDual' }) });
      try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_burning_ground', pt.x, 0.3, pt.z, { size: 9, loop: true, life: 3.5, alpha: 0.85 }); } catch (_) {}
      G.shake = 0.25;
    } });
  },
  /* 地水師(二段):先立土盾,盾後再射出三道水鞭 */
  icShi(G, c) {
    const pt = arcAhead(G, c.aim, 1.4);
    G.decoy(60, 4, pt);
    G.spikeFx(pt.x, pt.z, 0xc8a050);
    /* 3.35.26:土盾用 00GameDevs 的符網結界染成土黃,甩出水鞭時盾前湧起潮浪(看板圖,只改長相) */
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_magic_barrier', pt.x, 0.6, pt.z, { size: 3.6, add: true, life: 4, color: 0xf0d8a0 }); } catch (_) {}
    G.later.push({ t: ArcCast.T.iShi[1], fn: () => {
      try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_tidal_surge', pt.x + Math.sin(c.aim) * 1.2, 0.5, pt.z + Math.cos(c.aim) * 1.2, { size: 4, life: 1.1 }); } catch (_) {}
      [-0.3, 0, 0.3].forEach(d => G.shoot({ x: pt.x, z: pt.z, ang: c.aim + d, dmg: 14, elem: 'water', color: ARC_ELEM_COLOR.water, speed: 17,
        life: 0.5, size: 0.9, pierce: 99, glyph: '☵', card: 'iShi', onHit: e => G.knock(e, c.aim + d, 2) }));
    } });
  },
  /* 山天大畜:躍到鎖定處砸下,落地留下重力場 */
  icDaxu(G, c) {
    const pt = arcTargetPoint(G, c.aim, 3.5);
    const dist = Math.hypot(pt.x - G.p.x, pt.z - G.p.z), ang = Math.atan2(pt.x - G.p.x, pt.z - G.p.z);
    ArcCast.leap(G, dist > 0.3 ? ang : c.aim, Math.max(0.5, dist), 0.4, 1.8, () => {
      const x = G.p.x, z = G.p.z;
      G.aoe(x, z, 1.8, 30, { elem: 'phys', card: 'iDaxu', color: 0xf0d27a });
      G.spikeFx(x, z, 0xb0a080);
      G.zone({ x, z, r: 2.4, life: 3, tick: 0.25, color: 0xb0a080, spin: -1.2, field: true,
        onEnemy: e => G.status(e, 'slow', 0.4, 0.8) });
      try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) { ArcVfx.sheetFx('gd_shockwave', x, 0.5, z, { size: 4.4, life: 1.2 }); ArcVfx.sheetFx('gd_quicksand_seal', x, 0.3, z, { size: 5.4, life: 3 }); } } catch (_) {}   // 3.35.24:落地震波和重力場用 00GameDevs 的特效(只改長相)
      G.shake = 0.2;
    });
  }
});

/* ═════════ 西洋占星 ═════════ */
(() => {
  const baseWater = ArcFx.aWater, baseEarth = ArcFx.aEarth;
  Object.assign(ArcFx, {
    /* 天蠍:自動三連刺,一刺一隻(怪不夠就回頭刺同一隻),每刺潮濕 + 中毒,第三刺多 8 點 */
    aWater(G, c, big) {
      if (big || c.def.sign !== 'scorpio') return baseWater(G, c, big);
      const near = G.enemies.filter(e => e.spawn <= 0 && Math.hypot(e.x - G.p.x, e.z - G.p.z) <= 5)
        .sort((a, b) => Math.hypot(a.x - G.p.x, a.z - G.p.z) - Math.hypot(b.x - G.p.x, b.z - G.p.z));
      G._sting = [];
      ArcCast.T.scorpio.forEach((t, i) => G.later.push({ t, fn: () => {
        const live = near.filter(e => e.hp > 0 && G.enemies.includes(e));
        const e = live[i % Math.max(1, live.length)];
        G._sting[i] = e || null;
        if (!e) return;
        e._sting = G.time;
        G.status(e, 'wet', 5, 0.3);
        G.zone({ x: e.x, z: e.z, r: 0.01, life: 3, tick: 1, mech: true,
          onTick: () => { if (e.hp > 0) G.damage(e, 4, { elem: 'poison', src: 'card', card: 'scorpio', noCrit: true }); } });
        /* 3.35.22:螫中的怪腳下冒 00GameDevs 的沸泡毒陣,跟著怪 3 秒(看板圖,只改長相) */
        try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_venom_pool', e.x, 0.3, e.z, { size: (e.r || 0.5) * 2 + 1.4, life: 3,
          track: () => (e.hp > 0 && G.enemies.indexOf(e) >= 0 ? { x: e.x, z: e.z } : null) }); } catch (_) {}
        if (i === 2) G.damage(e, 8, { elem: 'poison', src: 'card', card: 'scorpio' });
      } }));
    },
    /* 金牛(蓄力):低頭蓄力 0.5 秒,一腳踏地 2.6 格 24 點必暈 0.6 秒,再留下石化地 3 秒
       摩羯(陷阱):石角埋在地上,怪踩到才破土 22 點暈 0.6 秒,再留石化地 3 秒;出手就有 Armor +2 4 秒 */
    aEarth(G, c, big) {
      const sign = c.def.sign;
      if (big || (sign !== 'taurus' && sign !== 'capricorn')) return baseEarth(G, c, big);
      const pt = arcTargetPoint(G, c.aim, 3);
      const field = (x, z) => G.zone({ x, z, r: 2.3, life: 3, tick: 1, color: 0xd8b070, field: true,
        onEnemy: e => {
          G.damage(e, 10, { elem: 'phys', src: 'card', card: c.def.id });
          if (e.hp > 0 && G.rand() < (sign === 'taurus' ? 0.35 : 0.2)) G.status(e, 'stun', 1);
        },
        onTick: zz => G.spikeFx(zz.x + (G.rand() - 0.5) * zz.r, zz.z + (G.rand() - 0.5) * zz.r, 0xb09060) });
      if (sign === 'taurus') {
        G._taurusPt = pt;
        ArcCast.charge(G, ArcCast.T.taurus, () => {
          G.aoe(pt.x, pt.z, 2.6, 24, { elem: 'phys', card: 'taurus', onHit: e => G.status(e, 'stun', 0.6) });
          field(pt.x, pt.z);
          try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) { ArcVfx.sheetFx('gd_shockwave', pt.x, 0.5, pt.z, { size: 5.6, life: 1.3 }); ArcVfx.sheetFx('gd_quicksand_seal', pt.x, 0.3, pt.z, { size: 5.2, life: 3 }); } } catch (_) {}   // 3.35.22 只改長相
          G.shake = 0.3;
        });
        return;
      }
      G.buff('capricorn', 4, { mod: { Armor: 2 }, icon: '♑︎' });
      ArcCast.trap(G, { x: pt.x, z: pt.z, r: 1.3, life: 6, arm: 0.3, color: 0xd8b070,
        trigger: z => {
          G.aoe(z.x, z.z, 1.9, 22, { elem: 'phys', card: 'capricorn', onHit: e => G.status(e, 'stun', 0.6) });
          field(z.x, z.z);
          try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) { ArcVfx.sheetFx('gd_shockwave', z.x, 0.5, z.z, { size: 4.6, life: 1.3 }); ArcVfx.sheetFx('gd_quicksand_seal', z.x, 0.3, z.z, { size: 5.2, life: 3 }); } } catch (_) {}   // 3.35.22 只改長相
          G.shake = 0.2;
        } });
    },
    /* 冥王星(印記):死光 20 點,打中的怪身上留下冥印 1.5 秒,到時引爆 20 點(周圍 1.6 格);
       印記期間死掉就照舊屍爆 40 點 */
    pPluto(G, c) {
      const pb = G.shoot({ ang: c.aim, dmg: 20, elem: 'dark', color: 0x9050d0, speed: 26, life: 0.5, size: 0.7, glyph: '♇', card: 'pPluto',
        onHit: e => {
          e._pluto = G.time;
          if (e.hp <= 0) return;
          const mz = ArcCast.mark(G, e, { dur: 1.5, color: 0x9050d0, boom: z => {
            if (z.lost) return;
            G.aoe(z.x, z.z, 1.6, 20, { elem: 'dark', card: 'pPluto' });
          } });
          if (mz) mz.tag = 'pluto';
          /* 3.35.11:冥印期間怪腳下燒一個特效庫為這招畫的死印,跟著怪走(只改長相;3.35.5 裝在被蓋掉的舊寫法) */
          try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx && mz && !(e._plutoFx > G.time)) { e._plutoFx = G.time + 1.5;
            ArcVfx.sheetFx('death_brand', e.x, 0.06, e.z, { size: (e.r || 0.5) * 2 + 1, flat: true, add: true, loop: true, life: 1.5,
              track: () => (mz.life > 0 && G.enemies.indexOf(e) >= 0 ? { x: e.x, z: e.z } : null) }); } } catch (_) {}
        } });
      /* 3.35.40:死光本體跟著一道 00GameDevs 的暗影迴旋刃看板圖,照飛行方向轉(只改長相) */
      try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx && pb) ArcVfx.sheetFx('gd_shadow_glaive', pb.x, 0.9, pb.z, { size: 2.2, loop: true, life: 0.5, rot: Math.atan2(-Math.cos(pb.ang) * 0.85, Math.sin(pb.ang)),
        track: () => (G.bullets.indexOf(pb) >= 0 ? { x: pb.x, z: pb.z, rot: Math.atan2(-Math.cos(pb.ang) * 0.85, Math.sin(pb.ang)) } : null) }); } catch (_) {}
    },
    /* 日月同輝(迴旋):太陽輪貫穿出去 65 點,轉回來變成月輪再打一次 30 點 */
    acSunMoon(G, c) {
      const sb = ArcCast.boomerang(G, { ang: c.aim, dmg: 65, elem: 'fire', color: 0xfff0c0, speed: 13, size: 1.8, r: 0.9, glyph: '☯', card: 'aSunMoon', life: 2.6, backSpeed: 18,
        onTurn: b => { b.dmg = 30; b.elem = 'dark'; } }, 0.55);
      if (typeof gdTrail === 'function') gdTrail(G, sb, 'gd_rainbow_black_hole', 2.6);   // 3.36.11:特效庫看板圖(只改長相)
    },
    /* 重力超新星(二段):黑洞先把怪吸在一起,1.4 秒後炸成超新星 80 點並把怪往外震開 */
    acNova(G, c) {
      const pt = arcAhead(G, c.aim, 3.5);
      G._novaPt = pt;
      try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_dark_gravity_sphere', pt.x, 0.6, pt.z, { size: 4.6, life: ArcCast.T.aNova[1] + 0.1 }); } catch (_) {}   // 3.35.38:用 00GameDevs 錄成的看板圖(只改長相)
      G.zone({ x: pt.x, z: pt.z, r: 1.6, life: ArcCast.T.aNova[1], tick: 0.05, color: 0x6040a0, spin: 9,
        onTick: () => arcPull(G, pt.x, pt.z, 6, 0.35),
        end: () => {
          G.aoe(pt.x, pt.z, 3.2, 80, { elem: 'fire', card: 'aNova', color: 0xff6040,
            onHit: e => { if (e.hp > 0 && !e.boss) G.knock(e, Math.atan2(e.x - pt.x, e.z - pt.z), 2.2); } });
          G.puff(pt.x, pt.z, 0xffa060, 3.5);
          G.shake = 0.4;
          /* 3.35.20:超新星炸開用 00GameDevs 的星焰爆破(看板圖,只改長相) */
          try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_starblade_explosion', pt.x, 1.2, pt.z, { size: 6, life: 1.6 }); } catch (_) {}
        } });
      for (let i = 0; i < 5; i++) {
        G.later.push({ t: 0.6 + i * 0.1, fn: () => G.shoot({ ang: Math.atan2(pt.x - G.p.x, pt.z - G.p.z) + (G.rand() - 0.5), dmg: 6,
          elem: 'fire', color: 0xff6040, speed: 14, size: 0.5, card: 'aNova', homing: { x: pt.x, z: pt.z, hp: 1 }, life: 1 }) });
      }
    },
    /* 潮汐死光破(二段):先推出巨浪 55 點,浪頭一停,死光從浪裡跳出連鎖 4 個目標各 20 點 */
    acTide(G, c) {
      G.shoot({ ang: c.aim, dmg: 55, elem: 'water', color: ARC_ELEM_COLOR.water, speed: 13, life: 0.7, r: 1.5, size: 2.6,
        pierce: 99, card: 'aTide', onHit: e => G.knock(e, c.aim, 3) });
      /* 3.35.26:巨浪用 00GameDevs 的怒潮,跟著浪頭往前推;死光每跳一個目標爆一下暗鏈(看板圖,只改長相) */
      try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) { const t0w = G.time, x0 = G.p.x, z0 = G.p.z, aw = c.aim;
        ArcVfx.sheetFx('gd_tidal_surge', x0 + Math.sin(aw) * 1.5, 0.5, z0 + Math.cos(aw) * 1.5, { size: 5.4, life: 0.9,
          track: () => { const d = 1.5 + Math.min(0.7, G.time - t0w) * 13 * 0.6; return { x: x0 + Math.sin(aw) * d, z: z0 + Math.cos(aw) * d }; } }); } } catch (_) {}
      const t0 = ArcCast.T.aTide[1];
      G.later.push({ t: t0, fn: () => {
        const crest = arcAhead(G, c.aim, 5.5);
        G._tideFrom = crest;
        let from = crest;
        const seen = new Set();
        for (let j = 0; j < 4; j++) {
          const t = G.nearest(from.x, from.z, j ? 6 : 10, e => !seen.has(e));
          if (!t) break;
          seen.add(t);
          const a = from;
          G.later.push({ t: j * 0.12, fn: () => {
            G.bolt(a.x, a.z, t.x, t.z, 0x9050d0);
            G.aoe(t.x, t.z, 1.2, 20, { elem: 'dark', card: 'aTide', color: 0x9050d0 });
            try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_darkchain_detonation', t.x, 0.8, t.z, { size: 2.8, life: 0.9 }); } catch (_) {}
          } });
          from = { x: t.x, z: t.z };
        }
      } });
    }
  });
})();

/* 撞牆反彈:子彈碰到牆或柱子就照鏡面反射彈回來,最多 n 次;每彈一次可以再打同一隻怪 */
ArcCast.rebound = function (G, o, n) {
  const b = G.shoot(Object.assign({ ignoreWalls: true, cast: 'rebound' }, o, {
    steer: (b, dt) => {
      const nx = b.x + b.vx * dt, nz = b.z + b.vz * dt;
      if (!G.blocked(nx, nz, 0.05)) return;
      if ((b.rb || 0) >= n) { b.done = true; return; }
      const bx = G.blocked(nx, b.z, 0.05), bz = G.blocked(b.x, nz, 0.05);
      if (bx || !bz) b.vx = -b.vx;
      if (bz || !bx) b.vz = -b.vz;
      if (!bx && !bz) {
        /* 撞到圓柱:沿柱心法線反射 */
        const pl = (G.pillars || []).find(q => Math.hypot(nx - q.x, nz - q.z) < q.r + 0.05);
        if (pl) {
          const a = Math.atan2(b.x - pl.x, b.z - pl.z), ux = Math.sin(a), uz = Math.cos(a);
          const vx0 = -b.vx, vz0 = -b.vz, d = vx0 * ux + vz0 * uz;
          b.vx = vx0 - 2 * d * ux; b.vz = vz0 - 2 * d * uz;
        }
      }
      b.ang = Math.atan2(b.vx, b.vz);
      b.rb = (b.rb || 0) + 1;
      b.hit.clear();
      if (o.onRebound) o.onRebound(b);
      if (b.onRebound) b.onRebound(b);
    } }));
  return b;
};

/* 天馬的一衝(3.27.0,使用者 12/23 施放方式規則:卡牌出一次就放完,後面自動接):
   這一衝打倒了怪,就自動轉向 5 格內最近的下一隻再衝,最多連 3 衝;每衝一樣 16 點、身後火路 */
function gzHorseRun(G, aim, n) {
  const x0 = G.p.x, z0 = G.p.z;
  /* 3.34.1:每一衝鋪一張特效庫的突進殘影(只改長相) */
  try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('dash_afterimage_trail', x0 + Math.sin(aim) * 1.98, 0.15, z0 + Math.cos(aim) * 1.98, { size: 1.8, flat: true, add: true, rot: aim - Math.PI / 2, life: 0.7 }); } catch (_) {}
  ArcCast.pierce(G, aim, 4.5, 20, { dmg: 16, elem: 'fire', card: 'horse',
    end: hits => {
      const L = Math.hypot(G.p.x - x0, G.p.z - z0);
      for (let d = 0.6; d < L; d += 1.1) {
        G.zone({ x: x0 + Math.sin(aim) * d, z: z0 + Math.cos(aim) * d, r: 0.7, life: 2, tick: 0.5, color: GZ_C.fire, field: true, horseTrail: true,
          onEnemy: e => G.damage(e, 4, { elem: 'fire', src: 'card', card: 'horse', noCrit: true }) });
      }
      if (n >= 3 || G.phase === 'dead' || G.phase === 'done' || !(hits || []).some(e => e.hp <= 0)) return;
      const nx = G.nearest(G.p.x, G.p.z, 5);
      if (!nx) return;
      G.later.push({ t: 0.08, fn: () => { if (G.phase !== 'dead' && G.phase !== 'done' && !G.p.dash) gzHorseRun(G, Math.atan2(nx.x - G.p.x, nx.z - G.p.z), n + 1); } });
    } });
}

/* ═════════ 天干地支 ═════════ */
Object.assign(ArcFx, {
  /* 丁火(持續光束):燭龍睜眼吐出 1.5 秒火光,左右掃過前方 6 格,同一隻怪每 0.25 秒 5 點 */
  gzDing(G, c) {
    gzFlow(G, c);
    ArcCast.beam(G, { ang: c.aim, sweep: 0.7, dur: 1.5, len: 6, w: 1, dmg: 5, cd: 0.25, elem: 'fire', card: 'ding', color: GZ_C.fire, track: true, sheet: 'laser_beam', sheetColor: 0xffa050 });
  },
  /* 午火(穿身):天馬穿過一排怪衝 4.5 格,沿路 16 點,身後留下 2 秒火路;移速 +40% 3 秒 */
  gzHorse(G, c) {
    gzFlow(G, c);
    gzHorseRun(G, c.aim, 1);
    G.buff('horse', 3, { speed: 0.4, icon: '午' });
  },
  /* 戌土(印記):天狗追咬 20 點並易傷 3 秒;咬痕會在這隻怪下一次受傷時炸開 18 點(3 秒沒挨打就自己炸) */
  gzDog(G, c) {
    gzFlow(G, c);
    const db = gzBeast(G, c.aim, { dmg: 20, elem: 'dark', color: 0x9a7ad8, speed: 13, homing: true, glyph: '犬', card: 'dog',
      onHit: e => {
        /* 3.34.5:咬到的那一下多一張特效庫的撲咬(只改長相) */
        try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('spirit_fox_bite', e.x, 1, e.z, { size: 1.8, add: true, color: 0xd8c8ff }); } catch (_) {}
        G.status(e, 'vuln', 3, 0.2);
        if (e.hp <= 0) return;
        /* 12/15:咬痕爆炸隨連擊變大(每 1 連擊 +1 點、範圍 +0.04 格,最多 25) */
        const ch = Math.min(25, G._gzChain || 0);
        const mz = ArcCast.mark(G, e, { dur: 3, color: 0x9a7ad8, boom: z => {
          if (z.lost) return;
          G.aoe(z.x, z.z, 1.5 + ch * 0.04, 18 + ch, { elem: 'dark', card: 'dog' });
        } });
        if (!mz) return;
        mz.tag = 'dog';
        const hp0 = e.hp, a0 = mz.anim;
        mz.anim = (z, dt) => {
          if (a0) a0(z, dt);
          if (!z.trig && !z.lost && e.hp < hp0 - 0.5) { z.trig = true; z.life = Math.min(z.life, 0.001); }
        };
      } });
    if (typeof gdTrail === 'function') gdTrail(G, db, 'gd_shadow_glaive', 2.2, 0xc8b0ff);   // 3.36.11:特效庫看板圖(只改長相)
  },
  /* 乙庚合・萬劍歸宗(反彈):8 把飛劍射向四面八方,撞到牆會彈回來 2 次,各 16 點穿透 */
  gcHeMetal(G, c) {
    gzFlow(G, c);
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_energy_sword_wave', G.p.x, 0.9, G.p.z, { size: 4.6, life: 1.2 }); } catch (_) {}   // 3.35.38(原 3.35.33 爆光換成扇形劍氣):用 00GameDevs 錄成的看板圖(只改長相)
    for (let i = 0; i < 8; i++) {
      ArcCast.rebound(G, { ang: c.aim + i * Math.PI / 4, dmg: 16, elem: 'phys', color: GZ_C.metal, speed: 16, pierce: 99, life: 1.6,
        size: 0.8, glyph: '劍', card: 'gzHeMetal' }, 2);
    }
  },
  /* 丁壬合・萬木森羅(三段):左排、右排木刺先後破土,最後正中一排最長的 30 點 */
  gcHeWood(G, c) {
    gzFlow(G, c);
    const [t1, t2, t3] = ArcCast.T.gzHeWood, x = G.p.x, z = G.p.z;
    const line = (d, n, dmg) => arcSpikeLine(G, x, z, c.aim + d, n, dmg,
      { color: GZ_C.wood, elem: 'phys', card: 'gzHeWood', sheet: 'gd_thorn_crown', every: 3, sheetSize: 2.4, sheetY: 0.6, sheetColor: 0xc8ffb0, onHit: e => G.status(e, 'slow', 2, 0.5) });   // 3.36.14:組合技用特效庫看板圖(只改長相)
    G.later.push({ t: t1, fn: () => line(-0.4, 6, 16) });
    G.later.push({ t: t2, fn: () => line(0.4, 6, 16) });
    G.later.push({ t: t3, fn: () => { line(0, 9, 30); G.shake = 0.2; } });
  }
});
(() => {
  const baseQi = ArcFx.gcQi;
  ArcFx.gcQi = function (G, c) {
    if (c.def.id !== 'gzQiHuman') return baseQi(G, c);
    /* 人中三奇(三段):北冥巨浪推開全場 40 點 → 鯤化為鵬,回 20 血、得 20 護盾 → 6 把莫邪飛劍追擊各 22 點 */
    gzFlow(G, c);
    const id = c.def.id, [, t2, t3] = ArcCast.T.gzQiHuman;
    G.enemies.slice().forEach(e => {
      if (e.spawn > 0) return;
      G.damage(e, 40, { elem: 'water', src: 'card', card: id });
      if (e.hp > 0) { G.status(e, 'wet', 4, 0.3); G.knock(e, Math.atan2(e.x - G.p.x, e.z - G.p.z), 3); }
    });
    G.shock(G.p.x, G.p.z, 12, GZ_C.water);
    G.shake = 0.35;
    G.later.push({ t: t2, fn: () => { G.heal(20); G.addShield(20); } });
    for (let i = 0; i < 6; i++) {
      G.later.push({ t: t3 + i * 0.06, fn: () => gzBeast(G, c.aim + i * Math.PI / 3, { dmg: 22, elem: 'phys', color: GZ_C.metal,
        homing: true, speed: 13, life: 2, size: 0.8, glyph: '劍', card: id }) });
    }
  };
})();

/* ═════════ 煉金術 ═════════ */
(() => {
  const base = { alMultiply: ArcFx.alMultiply, acStage2: ArcFx.acStage2, acStage3: ArcFx.acStage3 };
  Object.assign(ArcFx, {
    /* 鉛(反彈):慢速大鉛球撞牆彈回來 2 次,打中 18 點並減速 50% 3 秒;每彈一次可以再打同一隻 */
    alLead(G, c) {
      const b = ArcCast.rebound(G, { ang: c.aim, dmg: 18, elem: 'phys', color: 0x8890a0, speed: 8, size: 1.4, r: 0.6, life: 3, pierce: 99, glyph: '♄', card: 'lead',
        onHit: e => G.status(e, 'slow', 3, 0.5) }, 2);
      /* 3.35.11:鉛球下面跟著一顆特效庫為這招畫的鉛球,撞牆彈回也跟著(只改長相) */
      try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx && b) ArcVfx.sheetFx('lead_orb', b.x, 0.3, b.z, { size: 1.7, flat: true, loop: true, life: 3,
        track: () => (G.bullets.indexOf(b) >= 0 ? { x: b.x, z: b.z } : null) }); } catch (_) {}
    },
    /* 煅燒(二段):腳下火環 2.4 格 16 點 → 燒剩的灰炸開 3.4 格 10 點(燃燒層數由 ARC_ALC_STACK 疊) */
    alCalcine(G) {
      const [, t2] = ArcCast.T.alCalcine;
      G.aoe(G.p.x, G.p.z, 2.4, 16, { elem: 'fire', card: 'calcine', color: ARC_ELEM_COLOR.fire });
      /* 3.35.17:腳下燒起 00GameDevs 的炎紋灼地,染回橘色(看板圖,只改長相) */
      try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_burning_ground', G.p.x, 0.3, G.p.z, { size: 5, add: true, life: t2 + 0.5, color: 0xffa060 }); } catch (_) {}
      G.later.push({ t: t2, fn: () => {
        try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_smoke_puff', G.p.x, 0.8, G.p.z, { size: 6, life: 1.4, alpha: 0.7, color: 0x6a5a5a }); } catch (_) {}
        G.aoe(G.p.x, G.p.z, 3.4, 10, { elem: 'fire', card: 'calcine', color: 0x3a3030 });
        G.shake = 0.15;
      } });
    },
    /* 增殖(分裂):一顆紅丹 10 點,打中或飛到盡頭裂成 4 顆追蹤小紅丹各 9 點 */
    alMultiply(G, c, n, dmg, id, healHit) {
      if (n || (c.def && c.def.id !== 'multiply')) return base.alMultiply(G, c, n, dmg, id, healHit);
      /* 12/15:小紅丹每打中一隻,再疊 1 層它身上已經有的其中一種 */
      const more = e => {
        const tps = Object.keys(e.dot || {}).filter(tp => e.dot[tp].n);
        if (tps.length) arcStack(G, e, tps[Math.floor(G.rand() * tps.length)], 1);
      };
      gdTrail(G, ArcCast.split(G, { ang: c.aim, dmg: 10, elem: 'holy', color: 0xff5050, speed: 12, size: 1, life: 0.55, glyph: '殖', card: 'multiply' }, 4,
        { dmg: 9, elem: 'holy', color: 0xff5050, speed: 10, homing: true, life: 1.6, size: 0.6, spread: 3.2, card: 'multiply', atEnd: true, onHit: more }), 'gd_plasma_bolt', 2, 0xff7070);   // 3.36.17:子彈本體跟著特效庫的飛彈(只改長相)
    },
    /* 投射(二段):紅色酊劑穿透 34 點,落點炸開 12 點 → 0.35 秒後同一點再噴一道火柱 14 點並推開 */
    alProject(G, c) {
      gdTrail(G, G.shoot({ ang: c.aim, dmg: 34, elem: 'fire', color: 0xff4040, speed: 14, pierce: 99, life: 0.9, size: 1.2, glyph: '投', card: 'project',
        onEnd: b => {
          G.aoe(b.x, b.z, 1.6, 12, { elem: 'fire', card: 'project', color: 0xff6040 });
          const x = b.x, z = b.z;
          G.later.push({ t: ArcCast.T.alProject, fn: () => {
            G.aoe(x, z, 2.2, 14, { elem: 'fire', card: 'project', color: 0xff3020, onHit: e => G.knock(e, Math.atan2(e.x - x, e.z - z), 1.4) });
            try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_fire_explosion', x, 0.8, z, { size: 4.6, life: 1.2 }); } catch (_) {}   // 3.35.33:用 00GameDevs 錄成的看板圖(只改長相)
            G.shake = 0.2;
          } });
        } }), 'gd_plasma_bolt', 2.6, 0xff8060);   // 3.36.16:子彈本體跟著特效庫的飛彈(只改長相)
    },
    /* 灰錫重錘(蓄力):先得 12 護盾,蓄力 0.45 秒後重錘砸下 2.4 格 44 點,減速 60% 3 秒 */
    acPewter(G, c) {
      const pt = arcTargetPoint(G, c.aim, 4);
      G._pewterPt = pt;
      G.addShield(12);
      try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_magic_barrier', G.p.x, 0.6, G.p.z, { size: 4, add: true, life: 1.2, color: 0xd0d6e4, track: () => ({ x: G.p.x, z: G.p.z }) }); } catch (_) {}   // 3.36.7:用 00GameDevs 錄成的看板圖(只改長相)
      ArcCast.charge(G, ArcCast.T.alPewter, () => {
        G.aoe(pt.x, pt.z, 2.4, 44, { elem: 'phys', card: 'alPewter', color: 0x8890a0, onHit: e => G.status(e, 'slow', 3, 0.6) });
        G.shake = 0.35;
        try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_shockwave', pt.x, 0.5, pt.z, { size: 5.4, life: 1.2, color: 0xd8dce8 }); } catch (_) {}   // 3.36.7:用 00GameDevs 錄成的看板圖(只改長相)
      });
    },
    /* 腐土(陷阱):埋下腐土 8 秒,有怪踩到就炸開 14 點,並冒出 3 格毒沼 4 秒(每 0.5 秒 7 點、受傷 +15%) */
    acStage2(G, c) {
      if (c.def.st !== 'nigredo') return base.acStage2(G, c);
      const pt = arcTargetPoint(G, c.aim, 4), id = c.def.id;
      ArcCast.trap(G, { x: pt.x, z: pt.z, r: 1.4, life: 8, color: 0x7a5aa8,
        trigger: z => {
          G.aoe(z.x, z.z, 2, 14, { elem: 'poison', card: id, color: 0x7a5aa8 });
          try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_venom_pool', z.x, 0.3, z.z, { size: 6.2, loop: true, life: 4, color: 0xb090e0 }); } catch (_) {}   // 3.36.14:組合技用特效庫看板圖(只改長相)
          G.zone({ x: z.x, z: z.z, r: 3, life: 4, tick: 0.5, color: 0x7a5aa8,
            onEnemy: e => { G.damage(e, 7, { elem: 'poison', src: 'card', card: id }); G.status(e, 'vuln', 0.7, 0.15); } });
        } });
    },
    /* 不死鳥(穿身):化成火鳳穿過前方 7 格,沿路 60 點,身後火路 2 秒每 0.5 秒 6 點,盡頭炸開 30 點;5 秒內第一次致命傷改成回 30 血 */
    acStage3(G, c) {
      if (c.def.st !== 'rubedo') return base.acStage3(G, c);
      const id = c.def.id, x0 = G.p.x, z0 = G.p.z;
      G.p.phoenix = G.time + 5;
      G.buff('phoenix', 5, { icon: '🔥' });
      try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_flame_surge', G.p.x, 1, G.p.z, { size: 4.4, life: 0.8, rot: Math.atan2(-Math.cos(c.aim) * 0.85, Math.sin(c.aim)), track: () => ({ x: G.p.x, z: G.p.z }) }); } catch (_) {}   // 3.36.14:組合技用特效庫看板圖(只改長相)
      ArcCast.pierce(G, c.aim, 7, 22, { dmg: 60, elem: 'fire', card: id, phoenix: true,
        end: () => {
          const L = Math.hypot(G.p.x - x0, G.p.z - z0);
          for (let d = 0.6; d < L; d += 1.1) {
            G.zone({ x: x0 + Math.sin(c.aim) * d, z: z0 + Math.cos(c.aim) * d, r: 0.8, life: 2, tick: 0.5, color: 0xff6030, field: true, phoenixTrail: true,
              onEnemy: e => G.damage(e, 6, { elem: 'fire', src: 'card', card: id, noCrit: true }) });
          }
          G.aoe(G.p.x, G.p.z, 2.4, 30, { elem: 'fire', card: id, color: 0xff6030 });
          try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_fire_explosion', G.p.x, 0.9, G.p.z, { size: 5, life: 0.9 }); } catch (_) {}
          try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_burning_ground', (x0 + G.p.x) / 2, 0.3, (z0 + G.p.z) / 2, { size: Math.max(2.4, L), life: 2 }); } catch (_) {}
          G.shake = 0.35;
        } });
      G.p.iframe = Math.max(G.p.iframe, 0.5);
    },
    /* 大業(二段):全場灌鉛 20 點、減速 60% 3 秒並往你身邊拉 → 1 秒後金光灑落全場 90 點,打倒的怪各掉 3 枚金幣 */
    acOpus(G) {
      const [, t2] = ArcCast.T.alOpus;
      G.enemies.slice().forEach(e => {
        if (e.spawn > 0) return;
        G.damage(e, 20, { elem: 'phys', src: 'card', card: 'alOpus' });
        if (e.hp <= 0) return;
        G.status(e, 'slow', 3, 0.6);
        const d = Math.hypot(G.p.x - e.x, G.p.z - e.z);
        if (!e.boss && d > 2) G.knock(e, Math.atan2(G.p.x - e.x, G.p.z - e.z), Math.min(2.5, d * 0.4));
      });
      G.shock(G.p.x, G.p.z, 12, 0x8a8aa0);
      try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_shockwave', G.p.x, 0.5, G.p.z, { size: 12, life: 0.9, color: 0xc0c0d8 }); } catch (_) {}   // 3.36.14:組合技用特效庫看板圖(只改長相)
      G.later.push({ t: t2, fn: () => {
        try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_sacred_relic_descent', G.p.x, 1.2, G.p.z, { size: 8, life: 1.4 }); } catch (_) {}
        try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_golden_chain_rain', G.p.x, 1.4, G.p.z, { size: 10, life: 1.4 }); } catch (_) {}
        G.enemies.slice().forEach(e => {
          if (e.spawn > 0) return;
          G.damage(e, 90, { elem: 'holy', src: 'card', card: 'alOpus' });
          alGoldOnKill(G, e, 3);
        });
        G.shock(G.p.x, G.p.z, 12, 0xffd040);
        G.shake = 0.4;
      } });
    }
  });
})();
