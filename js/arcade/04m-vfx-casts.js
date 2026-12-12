/* ============================================
   秘儀地城 · 新出手方式的長相(v3.0)
   ────────────────────────────────────────────
   04p-casts.js 改了出手方式的招式,在這裡換上配合新打法的特效:
   反彈的金幣、埋在地上的荊棘、三段冰雹、持續的寒冰光束、會爆的詛咒印記、
   穿身衝撞、分裂火球、符文屏障牆、繞身小太陽、蓄力風波、三段地刺、
   蓄力巨斬、三段雷、旋風、白馬躍起。
   另外:所有大招出手時都加上電影黑邊、招式名牌、鏡頭推近與集中線
   (已經自己做了這一套的大招列在 V.ultSelf)。
   只改畫面,不碰傷害與判定。省電模式數量減半。
============================================ */

(() => {
  if (typeof ArcVfx === 'undefined') return;
  const V = ArcVfx;
  const SK = ArcVfxSkill;
  const SG = ArcVfxSig;
  const TAU = Math.PI * 2;
  const rand = (a, b) => a + Math.random() * (b - a);
  const ahead = (G, a, d) => ({ x: G.p.x + Math.sin(a) * d, z: G.p.z + Math.cos(a) * d });
  const alive = (G, e) => () => (e && e.hp > 0 && G.enemies.includes(e) ? e : null);
  const rings = (x, z, r, c, h, o) => V.shockRings && V.shockRings(x, z, r, c, h, o);

  /* ═════════ 所有大招:黑邊、名牌、推鏡、集中線 ═════════ */
  const SCHOOL = { rune: '盧恩', tarot: '塔羅', iching: '易經', astro: '占星', ganzhi: '干支', alchemy: '鍊金' };
  V.ultSelf = { aSunThrone: 1 };
  V.ultCine = function (G, def, color) {
    const parts = String(def.name || '').split(' · ');
    const title = parts[parts.length - 1];
    const sch = SCHOOL[G.opt && G.opt.school] || '';
    const sub = (parts.length > 1 ? parts[0] + '　' : '') + (sch ? sch + ' · ' : '') + '大招';
    V.letterbox(1.35, 0.085);
    V.banner(title, color, 1.3, { sub });
    V.push(0.87, 0.22, 0.06, 0.36);
    V.speedLines(color, 0.55, 0.5);
    V.later(0.05, () => V.speedLines(0xffffff, 0.3, 0.4));
  };
  const baseCast = V.castMark;
  V.castMark = function (G, ctx) {
    baseCast.call(this, G, ctx);
    try {
      const def = ctx && ctx.def;
      if (!def || !def.ult || V.ultSelf[def.id]) return;
      const key = V.keyOf ? V.keyOf(def) : def.fx;
      const S = SG[key] || SG[def.fx] || {};
      V.ultCine(G, def, S.ultLight || 0xffd070);
    } catch (e) { if (!this._warnCine) { this._warnCine = true; console.warn('vfx cine', e); } }
  };

  /* ═════════ 盧恩 ═════════ */
  const GOLD = 0xffc23a, ICE = 0x8fdcff, FIRE = 0xff6a20, HOLY = 0xffe9a0, DARK = 0x9a5cff, WIND = 0x9ff0c0;
  const MOSS = 0x6a9a48, FATE = 0xc0a0ff, PINK = 0xff9ad0, STORM = 0x9ab8ff;
  const base = {};
  ['goldBolt', 'curse', 'charge', 'fireball'].forEach(k => { base[k] = SK[k]; });

  Object.assign(SK, {
    /* 財富 ᚠ(反彈彈):金幣打中一隻就翻個身、拖著金光彈向下一隻 */
    goldBolt(G, c, m) {
      if (base.goldBolt) base.goldBolt(G, c, m);
      const onB = (b, nb, e) => {
        nb.onBounce = onB;
        V.streak(e.x, 0.9, e.z, GOLD, 1.4, 0.25);
        V.flash(e.x, 0.9, e.z, 0xfff0b0, 1.6, 0.12);
        rings(e.x, e.z, 0.9, GOLD, 0xffffff, { life: 0.25, y: 0.5 });
        V.burst(e.x, 0.9, e.z, { n: V.N(8), cell: 'twinkle', color: 0xffffff, color1: GOLD, speed: 4, up: 1, size: 0.35, life: 0.4, drag: 3 });
        V.glyph(e.x, 1.7, e.z, nb.hop === 1 ? '×2' : '×3', GOLD, { size: 0.7, life: 0.45, rise: 0.5 });
        /* 兩點之間先閃一道細金線,看得出往哪彈 */
        const t = nb.homing;
        if (t) V.beam(e.x, 0.85, e.z, t.x, 0.85, t.z, { w: 0.14, color: GOLD, hot: 0xffffff, life: 0.18, grow: 0.05, scroll: 18, op: 0.8 });
      };
      m.bullets.forEach(b => { b.onBounce = onB; });
    },

    /* 收穫 ᛃ(陷阱):地上埋著一枚會呼吸的綠色符文,怪一踩,一圈荊棘破土 */
    thorns(G, c, m) {
      m.zones.filter(z => z.cast === 'trap').forEach(z => {
        const on = () => (z.fired || z.life <= 0 ? null : z);
        V.tele(z.x, z.z, { r: z.r, color: MOSS, dur: 0.12, hold: 0.25, op: 0.7 });
        V.mark(z.x, z.z, { map: 'swirl', r: z.r * 1.15, color: 0x2a4a18, alpha: 0.6, normal: true, life: z.life + 0.3, grow: 0.3, spin: 0.25, track: on });
        V.glyph(z.x, 0.12, z.z, 'ᛃ', 0x9be070, { size: 1.4, life: z.life, rise: 0, track: () => { const p = on(); return p ? { x: p.x, z: p.z } : null; } });
        V.halo({ track: () => { const p = on(); return p ? { x: p.x, y: 0.15, z: p.z } : null; }, color: MOSS, hot: 0xc8ff90, size: 2.2, layers: [[1, 0.25], [0.45, 0.45]], life: z.life, pulse: 4 });
        V.burst(z.x, 0.2, z.z, { n: V.N(10), cell: 'leaf', color: 0xcfff9a, color1: MOSS, speed: 2, up: 1.5, size: 0.35, life: 0.7, grav: -4, spin: 5, blend: 1 });
        const prev = z.onTrigger;
        z.onTrigger = (zz, e) => {
          if (prev) prev(zz, e);
          V.spires(zz.x, zz.z, { n: V.N(12), r: 1.6, ring: true, kind: 'spire', color: 0x4a7a2a, h: 1.5, w: 0.26, lean: 0.55, hold: 0.7, dustColor: 0x5a4a30 });
          V.spires(zz.x, zz.z, { n: 4, r: 0.5, kind: 'spire', color: 0x5a8a34, h: 2.2, w: 0.34, lean: 0.25, hold: 0.7, dust: false });
          V.nova(zz.x, 0.4, zz.z, { r: 1.9, color: 0x8ad050, life: 0.28, flatY: 0.4 });
          V.streak(zz.x, 0.6, zz.z, 0xb8ff80, 1.6, 0.3);
          rings(zz.x, zz.z, 2, MOSS, 0xe0ffc0);
          V.burst(zz.x, 0.4, zz.z, { n: V.N(20), cell: 'leaf', color: 0xe0ffb0, color1: MOSS, speed: 5, up: 3, size: 0.42, life: 0.9, grav: -5, spin: 6, blend: 1 });
          V.mark(zz.x, zz.z, { map: 'cracks', r: 1.8, color: 0x2a2010, alpha: 0.6, normal: true, life: 3 });
          V.glyph(zz.x, 1.6, zz.z, 'ᛃ', 0xc8ff90, { size: 1.8, life: 0.6, rise: 0.6 });
          V.light(zz.x, zz.z, 0x9be070, 1.6, 0.4);
          V.kick(0.14);
          V.hitstop(0.05);
        };
      });
    },

    /* 冰雹 ᚺ(三段):同一點連砸三塊冰,一塊比一塊大,最後一下冰晶炸開 */
    hail(G, c) {
      const pt = G._hailPt || ahead(G, c.aim, 4);
      const T = ArcCast.T.hagalaz, R = [0.8, 1.05, 1.45];
      V.mark(pt.x, pt.z, { map: 'frost', r: 1.7, color: 0x5aa8e0, alpha: 0.4, normal: true, life: T[2] + 1.6, grow: 0.8 });
      T.forEach((t, i) => {
        V.tele(pt.x, pt.z, { r: R[i], color: ICE, dur: t, hold: 0.1, op: 0.5 + i * 0.2 });
        V.meteor(pt.x, pt.z, t, { h: 6 + i * 2, lean: 1.8, ang: c.aim + Math.PI + (i - 1) * 0.5, kind: 'shard', size: 0.45 + i * 0.25, color: ICE, hot: 0xffffff, rockColor: 0xd8f4ff, trail: 0.4 + i * 0.25, sparkle: 'snow',
          land: () => {
            const r = R[i];
            V.nova(pt.x, 0.4, pt.z, { r: r * 1.5, color: ICE, hot: 0xffffff, life: 0.28, flatY: 0.4 });
            rings(pt.x, pt.z, r * 1.6, 0x5aa8e0, 0xffffff, { life: 0.25 + i * 0.05 });
            V.debris(pt.x, 0.5, pt.z, { kind: 'shard', n: V.N(5 + i * 3), color: 0xd8f4ff, speed: 4 + i, up: 4 + i, size: 0.16 + i * 0.05 });
            V.burst(pt.x, 0.3, pt.z, { n: 4 + i * 2, cell: 'smoke', color: 0xe0f6ff, speed: 1.6 + i, size: 0.8, size1: 1.8, life: 0.7, alpha: 0.35, flat: true });
            V.glyph(pt.x, 1.6 + i * 0.3, pt.z, ['一', '二', '三'][i], 0xd8f4ff, { size: 0.8 + i * 0.25, life: 0.45, rise: 0.4 });
            V.kick(0.06 + i * 0.06);
            if (i === 2) {
              V.spires(pt.x, pt.z, { n: V.N(9), r: 1.3, kind: 'shard', color: 0xbfeaff, h: 1.5, w: 0.4, lean: 0.55, hold: 0.9, sink: 0.4, dustColor: 0xd8f4ff });
              V.spires(pt.x, pt.z, { n: 3, r: 0.3, kind: 'shard', color: 0xe8f8ff, h: 2.4, w: 0.6, lean: 0.2, hold: 0.9, sink: 0.4, dust: false });
              V.streak(pt.x, 0.8, pt.z, ICE, 2.2, 0.35);
              V.flash(pt.x, 1, pt.z, 0xe8f8ff, 3.5, 0.15);
              V.light(pt.x, pt.z, 0x80d4ff, 2, 0.5);
              V.hitstop(0.07);
            }
          } });
      });
    },

    /* 冰 ᛁ(持續光束):一道寒冰光束從手上射出、左右掃過,沿路結冰、末端噴霜 */
    iceRay(G, c, m) {
      const z = m.zones.find(q => q.cast === 'beam');
      if (!z) return;
      const live = z.max + 0.12;
      const ends = () => {
        if (z.life <= -0.1) return null;
        const a = z.ang, h = 0.85;
        return [G.p.x + Math.sin(a) * 0.6, h, G.p.z + Math.cos(a) * 0.6, G.p.x + Math.sin(a) * z.len, h, G.p.z + Math.cos(a) * z.len];
      };
      const e0 = ends();
      V.gather(e0[0], 0.9, e0[2], { color: ICE, n: 10, r: 0.9, dur: 0.1, cell: 'snow' });
      V.beam(e0[0], e0[1], e0[2], e0[3], e0[4], e0[5], { w: 0.45, color: ICE, hot: 0xffffff, life: live, grow: 0.08, scroll: 16, track: ends, fade: 0.15 });
      V.beam(e0[0], e0[1], e0[2], e0[3], e0[4], e0[5], { w: 1.3, color: 0x3a8ac8, hot: ICE, life: live, grow: 0.08, noise: 0.9, track: ends, fade: 0.15, op: 0.8 });
      V.halo({ track: () => { const p = ends(); return p ? { x: p[0], y: p[1], z: p[2] } : null; }, color: ICE, hot: 0xffffff, size: 1.6, layers: [[1, 0.35], [0.4, 0.9]], life: live, fade: 0.15 });
      V.halo({ track: () => { const p = ends(); return p ? { x: p[3], y: p[4], z: p[5] } : null; }, color: 0x5aa8e0, hot: 0xe8f8ff, size: 2.2, layers: [[1, 0.3], [0.35, 0.8]], life: live, fade: 0.15, pulse: 16 });
      let acc = 0;
      z.vfxTick = (zz, dt) => {
        const p = ends();
        if (!p) return;
        acc += dt;
        V.emit({ x: p[3] + rand(-0.3, 0.3), y: 0.85, z: p[5] + rand(-0.3, 0.3), vx: rand(-2, 2), vy: rand(0.5, 2.5), vz: rand(-2, 2), cell: 'snow', color: 0xffffff, color1: ICE, size: 0.35, life: 0.5, spin: 4 });
        if (acc > 0.07) {
          acc = 0;
          const k = rand(0.2, 0.95), px = p[0] + (p[3] - p[0]) * k, pz = p[2] + (p[5] - p[2]) * k;
          V.solid({ kind: 'shard', mode: 'grow', x: px + rand(-0.3, 0.3), y: 0, z: pz + rand(-0.3, 0.3), color: 0xbfeaff, h: rand(0.4, 0.8), w: 0.24, t: 0.06, hold: 0.45, sink: 0.4, rx: rand(-0.4, 0.4), rz: rand(-0.4, 0.4) });
          V.mark(p[3], p[5], { map: 'frost', r: 0.9, color: 0x5aa8e0, alpha: 0.5, normal: true, life: 1.2, grow: 0.1 });
        }
      };
    },

    /* 匱乏 ᚾ(標記後引爆):印記纏在目標身上,時間一到黑紫色的符文炸開 */
    curse(G, c, m) {
      if (base.curse) base.curse(G, c, m);
      m.zones.filter(z => z.cast === 'mark').forEach(z => {
        const t = z.target;
        V.halo({ track: () => { const e = alive(G, t)(); return e && z.life > 0 ? { x: e.x, y: 0.9, z: e.z } : null; }, color: DARK, hot: 0xe0c8ff, size: 1.8, layers: [[1, 0.25], [0.4, 0.5]], life: z.life, pulse: 5 });
        const prev = z.onBoom;
        z.onBoom = (zz) => {
          if (prev) prev(zz);
          const x = zz.x, y = zz.z;
          V.gather(x, 0.9, y, { color: DARK, c0: 0xe0c8ff, n: 10, r: 1.4, dur: 0.06, cell: 'wisp' });
          V.nova(x, 0.8, y, { r: 2.1, color: DARK, hot: 0xe8d8ff, life: 0.3 });
          V.wall(x, y, { r0: 0.4, r1: 1.9, h: 2, color: 0x6a2ab0, hot: 0xe0c8ff, life: 0.45, twist: 3, spin: -6, op: 0.75 });
          rings(x, y, 2.1, DARK, 0xf0e0ff);
          V.streak(x, 0.9, y, 0xc8a0ff, 1.8, 0.3);
          V.glyph(x, 1.8, y, 'ᚾ', 0xe0c8ff, { size: 2, life: 0.5, rise: 0.7 });
          V.burst(x, 0.8, y, { n: V.N(16), cell: 'wisp', color: 0xe0c8ff, color1: DARK, speed: 5, up: 1, size: 0.6, life: 0.6, spin: 5, drag: 2 });
          V.mark(x, y, { map: 'cracks', r: 1.8, color: 0x2a0a40, alpha: 0.7, normal: true, life: 2.5 });
          V.light(x, y, 0xa070ff, 1.8, 0.4);
          V.kick(0.15);
          V.hitstop(0.05);
        };
      });
    },

    /* 野牛 ᚢ(穿身突刺):衝過一排怪,衝完後整條路一起炸起土浪 */
    charge(G, c, m) {
      if (base.charge) base.charge(G, c, m);
      const from = m.from || G.p, d = G.p.dash;
      V.streak(from.x, 0.8, from.z, 0xffe0b0, 1.6, 0.25);
      V.aura({ life: 0.4, every: 0.025, fn: (x, z) => {
        if (!G.p.dash) return;
        const s = c.aim + Math.PI / 2;
        [-0.6, 0.6].forEach(o => V.emit({ x: x + Math.sin(s) * o, y: 0.3, z: z + Math.cos(s) * o, vx: Math.sin(s) * o * 6, vy: rand(1, 2.5), vz: Math.cos(s) * o * 6, cell: 'smoke', color: 0x9a8060, size: 0.6, size1: 1.3, life: 0.45, alpha: 0.5, blend: 1, drag: 3 }));
      } });
      if (!d) return;
      const old = d.end;
      d.end = () => {
        if (old) old();
        const ex = G.p.x, ez = G.p.z;
        V.later(0.12, () => {
          const len = Math.hypot(ex - from.x, ez - from.z), n = V.N(Math.max(3, Math.floor(len / 0.7)));
          for (let i = 0; i <= n; i++) {
            const k = i / n, px = from.x + (ex - from.x) * k, pz = from.z + (ez - from.z) * k;
            V.later(k * 0.08, () => {
              V.spires(px, pz, { n: 2, r: 0.6, kind: 'spire', color: 0x8a7458, h: 0.9, w: 0.4, lean: 0.8, hold: 0.25, dustColor: 0x7a6a50 });
              V.debris(px, 0.3, pz, { n: 2, color: 0x8a7458, speed: 3, up: 4, size: 0.14 });
            });
          }
          V.tele(from.x, from.z, { shape: 'line', ang: c.aim, w: 1.8, len, color: 0xffd8a0, dur: 0.04, hold: 0.2 });
          V.mark((from.x + ex) / 2, (from.z + ez) / 2, { map: 'cracks', r: len * 0.55, color: 0x3a2a18, alpha: 0.5, normal: true, life: 1.8 });
          V.glyph(ex, 1.9, ez, 'ᚢ', 0xffe0b0, { size: 1.4, life: 0.5, rise: 0.5 });
          V.kick(0.18);
        });
      };
    },

    /* 火炬 ᚲ(分裂彈):大火球撞上去炸開,裂成三顆小火流星往前散 */
    fireball(G, c, m) {
      if (base.fireball) base.fireball(G, c, m);
      m.bullets.forEach(b => {
        b.childCx = 'kenazMini';
        b.onSplit = (bb, x, z) => {
          V.streak(x, 0.9, z, 0xffa040, 2, 0.3);
          rings(x, z, 1.6, FIRE, 0xfff0b0, { life: 0.25 });
          V.flash(x, 0.9, z, 0xffe0a0, 2.6, 0.12);
          V.glyph(x, 1.7, z, 'ᚲ', 0xffc060, { size: 1.2, life: 0.4, rise: 0.5 });
          V.hitstop(0.04);
        };
      });
    },

    /* 保護 ᛉ(屏障牆):前方升起一面刻滿 ᛉ 的金色符文牆,子彈打上去濺出金光 */
    aegis(G, c, m) {
      m.zones.filter(z => z.cast === 'wall').forEach(z => {
        const a = z.ang, sa = Math.cos(a), ca = -Math.sin(a), L = z.len;
        V.later(0, () => runeWall(z, a, L));
        const n = 5;
        for (let i = 0; i < n; i++) {
          const k = (i / (n - 1) - 0.5) * L;
          V.later(i * 0.03, () => V.solid({ kind: 'slab', mode: 'grow', x: z.x + sa * k, y: 0, z: z.z + ca * k, ang: a, color: 0x9a8a6a, h: 0.55, w: 0.6, t: 0.12, hold: Math.max(0.3, z.life - 0.5), sink: 0.4 }));
        }
        V.tele(z.x - sa * L / 2, z.z - ca * L / 2, { shape: 'line', ang: a + Math.PI / 2, w: 0.7, len: L, color: 0xffd880, dur: 0.06, hold: 0.25 });
        V.burst(z.x, 0.3, z.z, { n: V.N(14), cell: 'twinkle', color: 0xffffff, color1: 0xffd880, speed: 3, up: 3, size: 0.32, life: 0.6, drag: 2 });
        V.glyph(G.p.x, 0.25, G.p.z, 'ᛉ', HOLY, { size: 1.8, life: 0.5, rise: 0.15 });
        z.onBlock = (zz, b) => {
          V.flash(b.x, 0.8, b.z, 0xfff0c0, 1.4, 0.12);
          V.burst(b.x, 0.8, b.z, { n: V.N(8), cell: 'spark', stretch: true, color: 0xffffff, color1: 0xffc040, speed: 5, up: 1, size: 0.35, life: 0.3, drag: 3 });
          V.decal(b.x, b.z, { tex: 'ring', r: 0.9, r0: 0.2, color: 0xffe080, life: 0.25, alpha: 0.8, y: 0.8 });
        };
      });
    },

    /* 太陽 ᛋ(繞身):三顆小太陽拖著火尾繞身轉,地上照出一輪日紋 */
    sunAura(G) {
      const suns = G.orbit.filter(o => o.group === 'sowilo' && !o._vfx);
      suns.forEach(o => {
        o._vfx = true;
        const on = () => (o.life > 0 && !o.dead && G.orbit.includes(o) ? { x: o.x, y: 0.8, z: o.z } : null);
        V.halo({ track: on, color: 0xff9a30, hot: 0xfff0c0, size: 1.6, layers: [[1, 0.35], [0.5, 0.6], [0.22, 1]], life: o.life + 0.1, fade: 0.2 });
        V.ribbon({ track: on, color: 0xff7a20, hot: 0xffe0a0, w: 0.5, n: 14, life: 0.22 });
        V.aura({ life: o.life, every: 0.04, track: on, fn: (x, z) => V.emit({ x, y: 0.8, z, vx: rand(-0.5, 0.5), vy: rand(0.6, 1.4), vz: rand(-0.5, 0.5), cell: 'flame', rot: 0, color: 0xffc040, color1: 0xc8300a, size: 0.5, size1: 0.05, life: 0.35, blend: 1 }) });
      });
      if (!suns.length) return;
      const life = suns[0].life;
      V.mark(G.p.x, G.p.z, { map: 'rays', r: 2.1, color: 0xffb040, alpha: 0.4, life, spin: 1.5, grow: 0.2, track: () => G.p });
      V.wall(G.p.x, G.p.z, { r0: 1.7, r1: 1.75, h: 0.35, color: 0xff9a30, hot: 0xfff0b0, life, follow: true, op: 0.35, spin: 4, rep: 8, fade: 0.15, fin: 0.15 });
      V.rays(G.p.x, 1.2, G.p.z, { color: 0xffd070, size: 4, life: 0.35 });
    },

    /* 信使 ᚨ(蓄力重擊):風往手上收、身邊捲起氣旋,0.35 秒後放出一道大風波 */
    gust(G, c) {
      const t = 0.35, a = c.aim;
      const hand = () => { const h = ahead(G, a, 0.7); return { x: h.x, y: 0.9, z: h.z }; };
      V.wall(G.p.x, G.p.z, { r0: 1.6, r1: 0.6, h: 1.6, color: WIND, hot: 0xf0fff6, life: t + 0.05, twist: 3, spin: 10, follow: true, op: 0.55, grow: 1 });
      V.halo({ track: hand, color: WIND, hot: 0xffffff, size: 1.8, layers: [[1, 0.3], [0.4, 0.8]], life: t + 0.04, pulse: 20 });
      V.aura({ life: t, every: 0.02, fn: (x, z) => {
        const aa = rand(0, TAU), r = rand(1.4, 2.2), h = hand();
        V.emit({ x: x + Math.sin(aa) * r, y: rand(0.3, 1.4), z: z + Math.cos(aa) * r, vx: (h.x - x - Math.sin(aa) * r) * 5, vy: 0, vz: (h.z - z - Math.cos(aa) * r) * 5, cell: 'wisp', color: 0xffffff, color1: WIND, size: 0.6, life: 0.2, spin: 8 });
      } });
      V.glyph(G.p.x, 2, G.p.z, 'ᚨ', WIND, { size: 1.2, life: t + 0.2, rise: 0.3 });
      V.later(t + 0.02, () => {
        const b = G.bullets.filter(x => x.card === 'ansuz' && x.cast === 'charged').pop();
        const h = hand();
        V.streak(h.x, 0.9, h.z, WIND, 2, 0.3);
        V.nova(h.x, 0.8, h.z, { r: 1.6, color: WIND, life: 0.25 });
        V.tele(G.p.x, G.p.z, { shape: 'line', ang: a, w: 2.8, len: 9, color: WIND, dur: 0.05, hold: 0.15, op: 0.6 });
        V.kick(0.12);
        if (!b) return;
        const sa = a + Math.PI / 2;
        [-1, -0.5, 0, 0.5, 1].forEach(off => V.ribbon({ track: () => (b.dead || b.life <= 0 ? null : { x: b.x + Math.sin(sa) * off, y: 0.5 + Math.abs(off) * 0.4, z: b.z + Math.cos(sa) * off }), color: 0x4ab888, hot: WIND, w: 0.3, n: 16, life: 0.22, ov: 0.45 }));
      });
    },

    /* 命運突刺暴劫(大招,三段):八方紫晶 → 外圈紫晶 → 中心一根巨大命運之晶衝天 */
    fateSpikes(G) {
      const x = G.p.x, z = G.p.z, T = ArcCast.T.fateSpikes, R = ['ᛈ', 'ᚦ', 'ᚺ'];
      V.gather(x, 1, z, { color: FATE, n: 20, r: 2.5, dur: 0.12 });
      V.mark(x, z, { map: 'swirl', r: 6, color: 0x3a2460, alpha: 0.45, normal: true, life: 1.8, grow: 0.3, spin: 0.8 });
      for (let i = 0; i < 8; i++) V.tele(x, z, { shape: 'line', ang: i / 8 * TAU, w: 0.8, len: 4.2, color: 0x8a60e0, dur: 0.06, hold: 0.25, op: 0.5 });
      T.forEach((t, k) => V.later(t + 0.02, () => {
        V.glyph(x, 2.4 + k * 0.3, z, R[k], 0xd8c0ff, { size: 1.4 + k * 0.4, life: 0.55, rise: 0.5 });
        V.nova(x, 0.6, z, { r: 2 + k * 1.4, color: FATE, life: 0.3, flatY: 0.4 });
        rings(x, z, 2.5 + k * 1.5, 0x8a60e0, 0xf0e0ff);
        if (k === 1) for (let i = 0; i < 8; i++) V.tele(x, z, { shape: 'line', ang: (i + 0.5) / 8 * TAU, w: 0.8, len: 6.4, color: 0x8a60e0, dur: 0.04, hold: 0.2, op: 0.5 });
        if (k === 2) {
          V.spires(x, z, { n: 5, r: 0.5, kind: 'shard', color: 0xc0a0ff, h: 4.2, w: 1.1, lean: 0.12, hold: 0.9, sink: 0.5, dust: false });
          V.spires(x, z, { n: V.N(10), r: 2.2, ring: true, kind: 'shard', color: 0x9a70e0, h: 1.8, w: 0.5, lean: 0.6, hold: 0.7, sink: 0.4, dust: false });
          V.wall(x, z, { r0: 0.4, r1: 3.2, h: 2.4, color: 0x8a60e0, hot: 0xffffff, life: 0.5, pow: 2.2, op: 0.7 });
          V.streak(x, 1, z, 0xd8c0ff, 3, 0.4);
          V.flash(x, 1.5, z, 0xf0e0ff, 5, 0.18, 'flare');
          V.rays(x, 1.2, z, { color: 0x9a70ff, size: 7, life: 0.45, op: 0.7 });
          V.rain(x, z, { n: 24, r: 4, dur: 0.5, cell: 'twinkle', color: 0xffffff, color1: FATE, size: 0.4 });
          V.light(x, z, 0xb090ff, 3, 0.7);
          V.kick(0.45);
          V.hitstop(0.1, 0.9);
        } else { V.kick(0.15 + k * 0.08); V.hitstop(0.04); }
      }));
    },

    /* 諸神黃昏‧曜日斬(大招,蓄力):背後升起巨大的 ᛏ,火往刀上聚,0.4 秒後一刀燒穿扇形 */
    ragnarok(G, c) {
      const x = G.p.x, z = G.p.z, a = c.aim, t = 0.4;
      V.glyph(x - Math.sin(a) * 1.2, 3, z - Math.cos(a) * 1.2, 'ᛏ', 0xffb040, { size: 3.6, life: 1.3, rise: 0.8 });
      V.gather(x, 1.2, z, { color: FIRE, c0: 0xffc060, n: 28, r: 3, dur: t, cell: 'flame', size: 0.6, core: false });
      V.wall(x, z, { r0: 2.4, r1: 0.7, h: 3, color: FIRE, hot: 0xfff0b0, life: t + 0.05, twist: 2.5, spin: 6, follow: true, op: 0.6, grow: 1 });
      V.halo({ track: () => ({ x: G.p.x, y: 1.2, z: G.p.z }), color: 0xff7a20, hot: 0xfff0c0, size: 3.2, layers: [[1, 0.25], [0.45, 0.5], [0.2, 0.9]], life: t + 0.05, pulse: 22 });
      V.tele(x, z, { shape: 'cone', ang: a, r: 5.6, arc: 1.2, color: 0xe04010, dur: t, hold: 0.35, op: 0.75 });
      V.later(t + 0.06, () => {
        for (let i = 0; i < V.N(9); i++) {
          const aa = a + (i / 8 - 0.5) * 2.1, d = rand(2, 5.2), px = G.p.x + Math.sin(aa) * d, pz = G.p.z + Math.cos(aa) * d;
          V.later(i * 0.015, () => {
            V.wall(px, pz, { r0: 0.2, r1: 0.7, h: 2.6, color: FIRE, hot: 0xfff0b0, life: 0.6, twist: 2, scroll: 4, rise: 0.25 });
            V.mark(px, pz, { map: 'scorch', r: 1.1, color: 0x1a0a04, alpha: 0.7, normal: true, life: 2.5 });
          });
        }
        const cx = G.p.x + Math.sin(a) * 3, cz = G.p.z + Math.cos(a) * 3;
        V.debris(cx, 0.3, cz, { n: 14, ang: a, spread: 1.6, color: 0xff7a20, speed: 7, up: 6, size: 0.22 });
        V.streak(cx, 1, cz, 0xffa040, 3.5, 0.4);
        rings(cx, cz, 4, FIRE, 0xfff0b0);
        V.rays(cx, 1, cz, { color: 0xff8030, size: 7, life: 0.45, op: 0.6 });
        V.light(cx, cz, 0xff6a20, 2.4, 0.8);
        V.rain(cx, cz, { n: 30, r: 4, dur: 0.6, cell: 'spark', color: 0xffe0a0, color1: FIRE, size: 0.35 });
        V.kick(0.55);
        V.hitstop(0.13, 0.95);
      });
    },

    /* 連鎖風暴交響曲(大招,三段):雷雲越壓越低,三道天雷一道比一道粗 */
    stormSym(G) {
      const x = G.p.x, z = G.p.z, T = ArcCast.T.stormSym, R = ['ᚨ', 'ᚱ', 'ᛗ'];
      V.mark(x, z, { map: 'swirl', r: 5, color: 0x6a80d0, alpha: 0.25, life: 1.4, grow: 0.3, spin: 1.5 });
      V.gather(x, 1, z, { color: STORM, n: 16, r: 2, dur: 0.12 });
      V.aura({ life: T[2] + 0.4, every: 0.05, fn: (px, pz) => { const aa = rand(0, TAU), d = rand(1, 6); V.emit({ x: px + Math.sin(aa) * d, y: 5.5, z: pz + Math.cos(aa) * d, vx: rand(-1, 1), vz: rand(-1, 1), cell: 'smoke', color: 0x8a9ad8, color1: 0x4a5a98, size: 2.2, size1: 3, life: 0.8, alpha: 0.18 }); } });
      T.forEach((t, k) => V.later(t + 0.02, () => {
        V.glyph(G.p.x, 2.4, G.p.z, R[k], 0xd8e4ff, { size: 1.2 + k * 0.35, life: 0.45, rise: 0.5 });
        V.flash(G.p.x, 5, G.p.z, 0xa8b8ff, 3 + k * 1.5, 0.1, 'flare');
        V.light(G.p.x, G.p.z, 0x9ab8ff, 2 + k, 0.3);
        if (k === 2) { V.speedLines(0xc8d8ff, 0.45, 0.35); V.hitstop(0.08, 0.9); }
        V.kick(0.12 + k * 0.1);
      }));
    },

    /* 歡愉的饋贈(吸入):前方捲起粉色旋風,緞帶和花瓣把怪捲進中心,最後綁成一朵花炸開 */
    joyGift(G, c, m) {
      m.zones.filter(z => z.cast === 'vortex').forEach(z => {
        V.tele(z.x, z.z, { r: z.r, color: PINK, dur: 0.08, hold: 0.2, op: 0.6 });
        V.wall(z.x, z.z, { r0: z.r, r1: 0.7, h: 2.2, top: 1.3, color: PINK, hot: 0xffffff, life: z.life + 0.05, twist: 3.5, spin: 9, op: 0.6, grow: 1, rep: 7 });
        V.mark(z.x, z.z, { map: 'swirl', r: z.r, color: 0xff70b0, alpha: 0.45, life: z.life + 0.2, spin: 4, grow: 0.15 });
        V.aura({ life: z.life, every: 0.02, follow: false, x: z.x, z: z.z, fn: (px, pz) => {
          const aa = rand(0, TAU), r = rand(1.5, z.r);
          const tx = Math.cos(aa), tz = -Math.sin(aa);
          V.emit({ x: px + Math.sin(aa) * r, y: rand(0.2, 1.5), z: pz + Math.cos(aa) * r, vx: -Math.sin(aa) * r * 2 + tx * 5, vy: 0.5, vz: -Math.cos(aa) * r * 2 + tz * 5, cell: Math.random() < 0.5 ? 'petal' : 'heart', color: 0xffe0f0, color1: PINK, size: 0.4, life: 0.45, spin: 6, blend: 1, drag: 1 });
        } });
        const prev = z.end;
        z.end = (zz) => {
          if (prev) prev(zz);
          V.nova(zz.x, 0.8, zz.z, { r: 2.4, color: PINK, hot: 0xffffff, life: 0.3 });
          rings(zz.x, zz.z, 2.4, PINK, 0xffffff);
          V.streak(zz.x, 0.9, zz.z, 0xffb0d8, 1.8, 0.3);
          V.rays(zz.x, 1, zz.z, { color: PINK, size: 4.5, life: 0.4 });
          V.burst(zz.x, 1, zz.z, { n: V.N(14), cell: 'heart', color: 0xffffff, color1: PINK, speed: 4, up: 2, size: 0.5, life: 0.9, grav: -1, blend: 1 });
          V.burst(zz.x, 1, zz.z, { n: V.N(12), cell: 'petal', color: 0xffe0f0, color1: PINK, speed: 5, size: 0.42, life: 0.9, spin: 6, blend: 1, grav: -2 });
          V.glyph(zz.x, 1.9, zz.z, 'ᚷᚹ', 0xffd0e8, { size: 1.3, life: 0.6, rise: 0.5 });
          V.kick(0.12);
        };
      });
    },

    /* 白馬躍遷(躍起砸地):化成白光躍起,羽毛一路飄落,落地一記踏地震開 */
    whiteHorse(G, c, m) {
      const d = G.p.dash, from = m.from || G.p;
      V.gather(from.x, 0.8, from.z, { color: 0xf0f4ff, n: 12, r: 1.3, dur: 0.08, cell: 'twinkle' });
      V.nova(from.x, 0.5, from.z, { r: 1.4, color: 0xffffff, life: 0.25, flatY: 0.4 });
      V.wall(from.x, from.z, { r0: 0.3, r1: 1.4, h: 0.5, color: 0xe0e8ff, hot: 0xffffff, life: 0.3, pow: 2.5 });
      const on = () => (G.p.dash === d && d ? { x: G.p.x, y: (G.p.lift || 0) + 0.8, z: G.p.z } : null);
      V.ribbon({ track: on, color: 0xe0e8ff, hot: 0xffffff, w: 1.1, n: 16, life: 0.3 });
      V.halo({ track: on, color: 0xd8e4ff, hot: 0xffffff, size: 2.4, layers: [[1, 0.3], [0.4, 0.8]], life: 0.6 });
      V.aura({ life: 0.5, every: 0.03, track: on, fn: (x, z) => V.emit({ x: x + rand(-0.4, 0.4), y: (G.p.lift || 0) + 0.8, z: z + rand(-0.4, 0.4), vx: rand(-1, 1), vy: -0.5, vz: rand(-1, 1), cell: 'feather', color: 0xffffff, color1: 0xe0e8ff, size: 0.4, life: 1, grav: -1.2, spin: 3, blend: 1, drag: 1.5 }) });
      if (!d) return;
      const old = d.end;
      d.end = () => {
        if (old) old();
        const x = G.p.x, z = G.p.z;
        V.wall(x, z, { r0: 0.3, r1: 2.4, h: 0.8, color: 0xf0f4ff, hot: 0xffffff, life: 0.45, pow: 2.5 });
        V.nova(x, 0.6, z, { r: 2.4, color: 0xffffff, life: 0.28, flatY: 0.4 });
        rings(x, z, 2.6, 0xc8d8ff, 0xffffff);
        V.streak(x, 0.7, z, 0xffffff, 2.2, 0.3);
        V.mark(x, z, { map: 'cracks', r: 2, color: 0xe8f0ff, alpha: 0.6, life: 1 });
        V.mark(x, z, { map: 'cracks', r: 2, color: 0x2a2a3a, alpha: 0.5, normal: true, life: 2 });
        V.debris(x, 0.3, z, { n: V.N(10), color: 0x9a9aa8, speed: 5, up: 5, size: 0.16 });
        V.burst(x, 1, z, { n: V.N(14), cell: 'feather', color: 0xffffff, color1: 0xe0e8ff, speed: 3.5, up: 2, size: 0.45, life: 1.1, grav: -1.5, spin: 3, blend: 1, drag: 1.5 });
        V.glyph(x, 1.9, z, 'ᛖ', 0xf0f4ff, { size: 1.5, life: 0.55, rise: 0.5 });
        V.light(x, z, 0xe8f0ff, 1.8, 0.4);
        V.kick(0.22);
        V.hitstop(0.06);
      };
    }
  });

  /* 保護 ᛉ 的符文牆:一面直立的光幕,上面一排 ᛉ 慢慢流動,邊緣是兩根光柱 */
  let wallTex = null;
  const runeWallTex = () => {
    if (wallTex) return wallTex;
    const W = 512, H = 256, cv = V.canvas(W, H), g = cv.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, 'rgba(255,220,140,0)'); gr.addColorStop(0.55, 'rgba(255,210,120,0.35)'); gr.addColorStop(1, 'rgba(255,240,190,0.85)');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.font = 'bold 120px serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.shadowColor = '#ffd070'; g.shadowBlur = 24; g.fillStyle = 'rgba(255,250,230,0.95)';
    for (let i = 0; i < 4; i++) g.fillText('ᛉ', W * (i + 0.5) / 4, H * 0.58);
    g.fillStyle = 'rgba(255,255,255,0.9)'; g.fillRect(0, H - 6, W, 6);
    wallTex = new THREE.CanvasTexture(cv);
    wallTex.wrapS = THREE.RepeatWrapping;
    return wallTex;
  };
  const runeWall = (z, a, L) => {
    const tex = runeWallTex();
    const mat = new THREE.MeshBasicMaterial({ map: tex, color: 0xffd890, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, opacity: 0 });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(L, 1.9), mat);
    m.position.set(z.x, 0.95, z.z);
    m.rotation.y = a;
    m.renderOrder = 22;
    const life = Math.max(0.4, z.life + 0.05);
    V.add(m, life, (k, dt, it) => {
      const el = it.max - it.life;
      const up = Math.min(1, el / 0.16);
      m.scale.y = 0.2 + 0.8 * V.ease.out(up);
      m.position.y = 0.95 * m.scale.y;
      mat.opacity = Math.min(up, it.life / 0.3) * (0.75 + Math.sin(el * 7) * 0.1) * (z.blockedFlash > 0 ? 1.3 : 1);
      tex.offset.x = el * 0.08;
    });
    const sa = Math.cos(a), ca = -Math.sin(a);
    [-1, 1].forEach(s => V.wall(z.x + sa * s * L / 2, z.z + ca * s * L / 2, { r0: 0.22, r1: 0.26, h: 2.2, color: 0xffc040, hot: 0xffffff, life, op: 0.7, rep: 3, scroll: 2, fin: 0.12, fade: 0.1 }));
    V.light(z.x, z.z, 0xffd880, 1.2, life);
  };

  /* ═════════ 招牌 ═════════ */
  Object.assign(SG, {
    /* 分裂出來的小火流星:比大火球小一號,炸開也小 */
    kenazMini: {
      orb: { color: FIRE, hot: 0xffe6a0, halo: 1.1, core: 0.45, ribbon: { w: 0.35 },
        trail: (b) => { if (Math.random() < 0.5) V.emit({ x: b.x, y: 0.8, z: b.z, vx: -b.vx * 0.05, vy: rand(0.8, 1.6), vz: -b.vz * 0.05, cell: 'flame', rot: 0, color: 0xffc040, color1: 0xc8300a, size: 0.5, size1: 0.05, life: 0.28, blend: 1 }); },
        end: (b) => {
          V.nova(b.x, 0.6, b.z, { r: 0.9, color: FIRE, hot: 0xfff0b0, life: 0.22 });
          V.burst(b.x, 0.6, b.z, { n: 6, cell: 'flame', rot: 0, color: 0xffd060, color1: 0xd8380c, speed: 3, up: 1.2, size: 0.6, size1: 0.1, life: 0.35, grav: 2, blend: 1 });
          V.mark(b.x, b.z, { map: 'scorch', r: 0.7, color: 0x140804, alpha: 0.6, normal: true, life: 1.8 });
        } },
      hit: (e) => V.burst(e.x, 0.8, e.z, { n: 5, cell: 'flame', rot: 0, color: 0xffe6a0, color1: FIRE, speed: 3, up: 1.4, size: 0.5, size1: 0.05, life: 0.3, grav: 3 })
    },
    /* 太陽改成繞身之後,地上不再有地形圈 */
    sunAura: Object.assign({}, SG.sunAura, { zone: undefined }),
    /* 白馬躍遷落地的震波在 d.end 自己畫 */
    whiteHorse: Object.assign({}, SG.whiteHorse, { shock: false }),
    /* 歡愉的饋贈:收尾的爆開自己畫 */
    joyGift: Object.assign({}, SG.joyGift, { puff: () => {} }),
    ultLightDefault: 0xffd070
  });
  delete SG.ultLightDefault;
})();
