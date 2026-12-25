/* ============================================
   遊戲大廳 · 卡牌效果與遺物效果
   ────────────────────────────────────────────
   ArcFx[key](G, ctx):一張牌或一個組合真的發動時做的事。
     ctx = { aim: 施法方向, kind: 'single'|'combo', def: 那張牌或那個組合, cards }
   ArcRelicFx[id]:遺物掛在引擎事件上的效果(G.emit 會叫):
     init / onCast / onHit / onKill / onHurt / onLethal / onShieldBreak /
     onGold / onGoldDrop / onFew / onRoom / onBullet / tick

   遺物造成的傷害一律標 src:'relic' —— 規則表寫的:遺物追加彈可以觸發
   命中事件,但不能再觸發施法事件,而且「命中時再生東西」的遺物要看到
   src:'relic' 就不再生,不然兩件遺物互相觸發會無限增殖。
============================================ */

const ARC_ELEM_COLOR = {
  phys: 0xe8d8b0, fire: 0xff7a3a, ice: 0x8fdcff, wind: 0xa8f0c0, dark: 0xa070ff,
  holy: 0xfff2a0, thunder: 0xa0c8ff, gold: 0xffd060, none: 0xffffff, true: 0xffffff
};
const ARC_FEHU = ['fehu', 'goldRain', 'wealthField'];

/* 前方幾公尺的那一點(打不到牆外) */
function arcAhead(G, a, d) {
  const x = G.p.x + Math.sin(a) * d, z = G.p.z + Math.cos(a) * d;
  return { x: Math.max(-G.W + 0.5, Math.min(G.W - 0.5, x)), z: Math.max(-G.H + 0.5, Math.min(G.H - 0.5, z)) };
}

/* 鎖定點:有怪就落在怪身上,沒有就落在前方 */
function arcTargetPoint(G, a, d) {
  const t = G.inCone(a, d + 2, 0.6);
  return t ? { x: t.x, z: t.z } : arcAhead(G, a, d);
}

/* 一排地刺:沿著方向依序冒出來,同一隻怪只吃一次 */
function arcSpikeLine(G, x, z, a, n, dmg, o) {
  const hit = new Set();
  for (let i = 0; i < n; i++) {
    G.later.push({ t: i * 0.05, fn: () => {
      const px = x + Math.sin(a) * (1 + i * 0.8), pz = z + Math.cos(a) * (1 + i * 0.8);
      if (G.blocked(px, pz, 0.1)) return;
      G.spikeFx(px, pz, o.color);
      /* 3.35.34:o.sheet 給了就每隔 o.every 根(預設 2)冒一張看板圖(只改長相) */
      if (o.sheet && i % (o.every || 2) === 0) try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx(o.sheet, px, o.sheetY || 0.8, pz, { size: o.sheetSize || 2.2, life: o.sheetLife || 1, color: o.sheetColor }); } catch (_) {}
      G.enemies.slice().forEach(e => {
        if (e.spawn > 0 || hit.has(e) || Math.hypot(e.x - px, e.z - pz) > 0.75 + e.r) return;
        hit.add(e);
        G.damage(e, dmg, { elem: o.elem || 'phys', src: 'card', card: o.card });
        if (o.onHit && e.hp > 0) o.onHit(e);
      });
    } });
  }
}

const ArcFx = {
  /* ═══ 物質豐盛 ═══ */
  goldBolt(G, c) {
    G.shoot({ ang: c.aim, dmg: 12, elem: 'phys', color: ARC_ELEM_COLOR.gold, glyph: 'ᚠ', card: 'fehu', coin: true,
      onHit: e => { if (G.rand() < 0.15) G.dropGold(e.x, e.z, 1); } });
  },
  thorns(G, c) {
    const pt = arcTargetPoint(G, c.aim, 3.5);
    G.zone({ x: pt.x, z: pt.z, r: 1.7, life: 3, tick: 1, color: 0x9be070,
      onEnemy: e => G.damage(e, 5, { elem: 'phys', src: 'card', card: 'jera' }),
      onTick: z => { for (let i = 0; i < 3; i++) G.spikeFx(z.x + (G.rand() - 0.5) * 2.2, z.z + (G.rand() - 0.5) * 2.2, 0x5a8a3a); } });
  },
  ward(G) {
    G.zone({ x: G.p.x, z: G.p.z, r: 2.8, life: 5, tick: 9, ward: true, color: 0xffd060, spin: 0.6 });
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_magic_barrier', G.p.x, 0.6, G.p.z, { size: 6, add: true, life: 5, color: 0xffe8a0 }); } catch (_) {}   // 3.35.31:用 00GameDevs 錄成的看板圖(只改長相)
  },

  /* ═══ 環境挑戰 ═══ */
  hail(G, c) {
    const pts = [];
    const near = G.enemies.filter(e => e.spawn <= 0 && Math.hypot(e.x - G.p.x, e.z - G.p.z) < 9);
    for (let i = 0; i < 3; i++) {
      const t = near.length ? near[Math.floor(G.rand() * near.length)] : null;
      const base = t ? t : arcAhead(G, c.aim, 3.5);
      pts.push({ x: base.x + (G.rand() - 0.5) * 1.2, z: base.z + (G.rand() - 0.5) * 1.2 });
    }
    pts.forEach((pt, i) => {
      const m = G.ringMark(pt.x, pt.z, 0.9, ARC_ELEM_COLOR.ice, 0.35 + i * 0.1);
      G.later.push({ t: 0.35 + i * 0.1, fn: () => {
        G.removeMesh(m);
        G.aoe(pt.x, pt.z, 0.9, 8, { elem: 'ice', card: 'hagalaz', color: ARC_ELEM_COLOR.ice });
        G.puff(pt.x, pt.z, ARC_ELEM_COLOR.ice, 1.4);
        if (G.ownedRelic('hailCore')) {
          for (let k = 0; k < 3; k++) {
            G.shoot({ x: pt.x, z: pt.z, ang: k / 3 * Math.PI * 2 + G.rand(), speed: 8, life: 0.4, dmg: 5,
                      elem: 'ice', color: ARC_ELEM_COLOR.ice, size: 0.45, src: 'relic' });
          }
        }
      } });
    });
  },
  iceRay(G, c) {
    const notch = G.ownedRelic('isaNotch');
    G.shoot({ ang: c.aim, dmg: 10, elem: 'ice', color: ARC_ELEM_COLOR.ice, speed: 24, pierce: 99, life: 0.6,
      size: 0.7, glyph: 'ᛁ', card: 'isa',
      onHit: e => {
        const wasSlow = e.st.slow && e.st.slow.t > 0;
        G.status(e, 'slow', 2, 0.3);
        if (notch && wasSlow && (e._notch || -9) < G.time - 4) { e._notch = G.time; G.status(e, 'freeze', 0.4); }
      } });
  },
  curse(G, c) {
    const t = G.inCone(c.aim, 10, 0.6);
    if (!t) { G.puff(G.p.x, G.p.z, ARC_ELEM_COLOR.dark, 1.4); return; }
    G.bolt(G.p.x, G.p.z, t.x, t.z, ARC_ELEM_COLOR.dark);
    G.status(t, 'weaken', 5, 0.5);
    G.damage(t, 6, { elem: 'dark', src: 'card', card: 'nauthiz' });
    t._cursed = true;
  },
  spikes(G, c) {
    /* 3.34.1(施放方式規則,地刺擊飛):被刺到的怪暈 0.6 秒(照控制抗性;Boss 改成緩速) */
    arcSpikeLine(G, G.p.x, G.p.z, c.aim, 7, 15, { color: 0xc8b090, card: 'thurisaz', onHit: e => G.status(e, 'stun', 0.6),
      sheet: 'gd_smoke_puff', every: 3, sheetSize: 2.4, sheetY: 0.5, sheetColor: 0xe8d4a8 });   // 3.35.35:用 00GameDevs 錄成的看板圖(只改長相)
  },
  /* 命運之杯(12/15):優先抽到前方目標弱點屬性的盧恩,沒有的話才完全隨機 */
  random(G, c) {
    const pool = ARC_RUNES.filter(r => r.id !== 'perthro');
    const t = G.inCone(c.aim, 10, 0.7) || G.nearest(G.p.x, G.p.z, 9);
    const weak = t && t.weak ? pool.filter(r => r.elem && t.weak.includes(r.elem)) : [];
    const from = weak.length ? weak : pool;
    const r = from[Math.floor(G.rand() * from.length)];
    ArcUI.toast(`命運之杯:${r.glyph} ${r.name}` + (weak.length ? '(弱點)' : ''));
    G.castFx(r.fx, Object.assign({}, c, { def: r }));
  },

  /* ═══ 行動力量 ═══ */
  charge(G, c) {
    const horn = G.ownedRelic('uruzHorn');
    const shards = [];
    G.dash(c.aim, 5, 16, { dmg: 20, card: 'uruz', elem: 'phys',
      onHit: e => { if (horn) shards.push({ x: e.x, z: e.z }); },
      trail: (x, z) => G.puff(x, z, 0xc8a070, 0.8),
      end: () => shards.forEach(s => {
        for (let k = 0; k < 3; k++) G.shoot({ x: s.x, z: s.z, ang: G.rand() * Math.PI * 2, speed: 9, life: 0.35,
          dmg: 8, color: 0xc8a070, size: 0.45, src: 'relic' });
      }) });
    G.shake = 0.12;
  },
  fireball(G, c) {
    const wick = G.ownedRelic('kenazWick');
    G.shoot({ ang: c.aim, dmg: 18, elem: 'fire', color: ARC_ELEM_COLOR.fire, size: 1.05, glyph: 'ᚲ', card: 'kenaz',
      onHit: e => { G.puff(e.x, e.z, ARC_ELEM_COLOR.fire, 1.6); if (wick) e._wick = G.time; } });
  },
  aegis(G) {
    G.p.blockers = (G.p.blockers || 0) + 1;
    const s = G.orbitAdd({ rad: 0, speed: 0, life: 4, color: 0xffe080, size: 2.2, group: 'aegis' });
    s.mesh.material.opacity = 0.35;
    G.buff('algiz', 4, { icon: 'ᛉ', end: () => { G.p.blockers = 0; s.dead = true; },
      tick: () => { if (!G.p.blockers) { s.dead = true; } } });
  },
  slash(G, c) {
    const R = 2.8, W = 1.7;
    G.arcFx(G.p.x, G.p.z, c.aim, R, 0xffc060, W);
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_thousand_slashes', G.p.x + Math.sin(c.aim) * 1.6, 0.9, G.p.z + Math.cos(c.aim) * 1.6, { size: 3.6, life: 1 }); } catch (_) {}   // 3.35.38:用 00GameDevs 錄成的看板圖(只改長相)
    G.enemies.slice().forEach(e => {
      if (e.spawn > 0) return;
      const dx = e.x - G.p.x, dz = e.z - G.p.z, d = Math.hypot(dx, dz);
      let da = Math.atan2(dx, dz) - c.aim;
      da = Math.abs(Math.atan2(Math.sin(da), Math.cos(da)));
      /* 12/15:打擊破中的怪 ×1.5,超擊破 ×2 */
      const br = e.tough && e.tough.broken;
      if (d < R + e.r && da < W / 2 + 0.2) G.damage(e, br ? 52.5 : 35, { elem: 'phys', src: 'card', card: 'tiwaz', superK: br ? 2 : 1 });
    });
    G.shake = 0.15;
  },
  sunAura(G) {
    G.zone({ follow: true, x: G.p.x, z: G.p.z, r: 2.3, life: 3, tick: 0.5, color: ARC_ELEM_COLOR.fire, spin: 2,
      onEnemy: e => G.damage(e, 6, { elem: 'fire', src: 'card', card: 'sowilo' }) });
  },

  /* ═══ 人際溝通 ═══ */
  gust(G, c) {
    G.shoot({ ang: c.aim, dmg: 8, elem: 'wind', color: ARC_ELEM_COLOR.wind, speed: 14, life: 0.55, r: 1.0, size: 1.8,
      pierce: 99, card: 'ansuz', glyph: 'ᚨ', onHit: e => G.knock(e, c.aim, 2) });
  },
  haste(G) { G.buff('raidho', 3, { speed: 0.3, icon: 'ᚱ' }); try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_wind_vortex', G.p.x, 0.6, G.p.z, { size: 2.8, life: 1.1, color: 0xd8fff0, track: () => ({ x: G.p.x, z: G.p.z }) }); } catch (_) {} },   // 3.35.31:用 00GameDevs 錄成的看板圖(只改長相)
  hook(G, c) {
    const t = G.inCone(c.aim, 9, 0.6);
    if (!t) return;
    G.bolt(G.p.x, G.p.z, t.x, t.z, ARC_ELEM_COLOR.wind);
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetLink) ArcVfx.sheetLink('tether_chain', G.p.x, G.p.z, t.x, t.z, { y: 0.6, life: 0.45 }); } catch (_) {}   // 3.35.31:勾索用特效庫的鎖鏈(只改長相)
    G.damage(t, 5, { elem: 'phys', src: 'card', card: 'gebo' });
    const a = Math.atan2(G.p.x - t.x, G.p.z - t.z);
    const d = Math.min(3, Math.max(0, Math.hypot(G.p.x - t.x, G.p.z - t.z) - t.r - G.p.r - 0.2));
    if (!t.boss) G.moveCircle(t, Math.sin(a) * d, Math.cos(a) * d);
  },
  charm(G, c) {
    G.arcFx(G.p.x, G.p.z, c.aim, 6, 0xffa0d0, 1.1);
    G.enemies.forEach(e => {
      if (e.spawn > 0) return;
      const dx = e.x - G.p.x, dz = e.z - G.p.z;
      let da = Math.atan2(dx, dz) - c.aim;
      da = Math.abs(Math.atan2(Math.sin(da), Math.cos(da)));
      if (Math.hypot(dx, dz) < 6 && da < 0.6) { G.status(e, 'charm', 1.5); G.puff(e.x, e.z, 0xffa0d0, 1);
        if ((c._cf = (c._cf || 0) + 1) <= 4) try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_fireworks_bloom', e.x, 1, e.z, { size: 2.2, life: 0.9, color: 0xffb0d8 }); } catch (_) {} }
    });   // 3.35.29:用 00GameDevs 錄成的看板圖(只改長相)
  },
  decoy(G) { G.decoy(30, 3); try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_smoke_puff', G.p.x, 0.6, G.p.z, { size: 3, life: 1, color: 0xd8d0f0 }); } catch (_) {} },   // 3.36.7:用 00GameDevs 錄成的看板圖(只改長相)

  /* ═══ 靈性循環 ═══ */
  /* 紅豆杉(12/21 使用者:不要補牌類效果):扣血換一圈暗傷和能量 */
  sacrifice(G) {
    G.p.hp = Math.max(1, G.p.hp - Math.ceil(G.p.hp * 0.05));
    G.puff(G.p.x, G.p.z, 0xc04040, 1.2);
    G.aoe(G.p.x, G.p.z, 2.5, 18, { elem: 'dark', card: 'eihwaz', color: ARC_ELEM_COLOR.dark });
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_dark_pillar_burst', G.p.x, 1, G.p.z, { size: 4.6, life: 1.3 }); } catch (_) {}   // 3.35.31:用 00GameDevs 錄成的看板圖(只改長相)
    G.p.energy = Math.min(G.stat('Energy_Max'), G.p.energy + 10);
    ArcUI.refresh();
  },
  blink(G, c) {
    const from = { x: G.p.x, z: G.p.z };
    let d = 4;
    while (d > 0 && G.blocked(G.p.x + Math.sin(c.aim) * d, G.p.z + Math.cos(c.aim) * d, G.p.r)) d -= 0.5;
    G.p.x += Math.sin(c.aim) * d; G.p.z += Math.cos(c.aim) * d;
    G.p.iframe = Math.max(G.p.iframe, 0.3);
    G.p.moveTarget = null;
    G.puff(from.x, from.z, 0xc9a2f0, 1.5);
    G.puff(G.p.x, G.p.z, 0xc9a2f0, 1.5);
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_smoke_puff', from.x, 0.6, from.z, { size: 2.8, life: 0.9, color: 0xd8c0f8 }); } catch (_) {}   // 3.35.29:用 00GameDevs 錄成的看板圖(只改長相)
    G.emitCard('onDash', { x: from.x, z: from.z, ang: c.aim, dist: d });
    return from;
  },
  heal(G) { G.heal(10); },
  cleanse(G) {
    G.p.slow.t = 0;
    G.addShield(4);
    G.puff(G.p.x, G.p.z, ARC_ELEM_COLOR.holy, 1.8);
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_sacred_relic_descent', G.p.x, 1.2, G.p.z, { size: 3.6, life: 1.4, track: () => ({ x: G.p.x, z: G.p.z }) }); } catch (_) {}   // 3.35.29:用 00GameDevs 錄成的看板圖(只改長相)
  },

  /* ═══ 組合技 ═══ */
  goldRain(G, c) {
    const pt = arcTargetPoint(G, c.aim, 3);
    let gold = 0;
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('coin_rain', pt.x, 2, pt.z, { size: 4.6, loop: true, life: 3 }); } catch (_) {}   // 3.36.8:用特效庫的序列圖(只改長相)
    G.zone({ x: pt.x, z: pt.z, r: 2.6, life: 3, tick: 0.2, color: ARC_ELEM_COLOR.gold,
      onTick: z => {
        const x = z.x + (G.rand() - 0.5) * 4, zz = z.z + (G.rand() - 0.5) * 4;
        G.puff(x, zz, ARC_ELEM_COLOR.gold, 0.7);
        const t = G.nearest(x, zz, 1.2);
        if (t) G.damage(t, 10, { elem: 'phys', src: 'card', card: 'goldRain' });
        if ((z.n = (z.n || 0) + 1) % 2 === 0 && gold < 6) { gold++; G.p.gold++; G.emit('onGold'); }
      } });
  },
  wealthField(G) {
    G.zone({ x: G.p.x, z: G.p.z, r: 3.2, life: 6, tick: 9, wealth: true, ward: true, color: ARC_ELEM_COLOR.gold, spin: -0.8 });
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_magic_barrier', G.p.x, 0.5, G.p.z, { size: 6.6, loop: true, life: 6, alpha: 0.6, color: 0xffe08a }); } catch (_) {}   // 3.36.12:盧恩組合技用特效庫看板圖(只改長相)
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('coin_rain', G.p.x, 1.6, G.p.z, { size: 4.4, life: 1.6 }); } catch (_) {}
  },
  earthDomain(G) {
    G.p.invuln = 2;
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_quicksand_seal', G.p.x, 0.3, G.p.z, { size: 11, life: 1.6, color: 0xffd890 }); } catch (_) {}   // 3.36.12:盧恩組合技用特效庫看板圖(只改長相)
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_shockwave', G.p.x, 0.5, G.p.z, { size: 11, life: 0.9 }); } catch (_) {}
    G.aoe(G.p.x, G.p.z, 5.5, 80, { elem: 'phys', card: 'earthDomain', color: ARC_ELEM_COLOR.gold,
      onHit: e => G.status(e, 'stun', 3) });
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * Math.PI * 2;
      G.spikeFx(G.p.x + Math.sin(a) * 3, G.p.z + Math.cos(a) * 3, 0xd8b060);
    }
    G.shake = 0.35;
  },
  absZero(G, c) {
    const pt = arcTargetPoint(G, c.aim, 3);
    G.aoe(pt.x, pt.z, 2.9, 10, { elem: 'ice', card: 'absZero', color: ARC_ELEM_COLOR.ice,
      onHit: e => G.status(e, 'freeze', 2) });
    G.puff(pt.x, pt.z, ARC_ELEM_COLOR.ice, 4);
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_ice_shatter', pt.x, 0.8, pt.z, { size: 6, life: 1 }); } catch (_) {}   // 3.36.12:盧恩組合技用特效庫看板圖(只改長相)
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_frost_field', pt.x, 0.3, pt.z, { size: 5.8, life: 2 }); } catch (_) {}
  },
  frostSpike(G, c) {
    arcSpikeLine(G, G.p.x, G.p.z, c.aim, 8, 15, { color: ARC_ELEM_COLOR.ice, elem: 'ice', card: 'frostSpike', sheet: 'gd_ice_pillar_skill', sheetSize: 2.4, sheetY: 1,   // 3.35.34:00GameDevs 冰柱
      onHit: e => G.status(e, 'slow', 3, 0.5) });
  },
  blizzard(G, c) {
    const pt = arcTargetPoint(G, c.aim, 4);
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_frost_field', pt.x, 0.3, pt.z, { size: 9.4, life: 5, loop: true, alpha: 0.85 }); } catch (_) {}   // 3.36.12:盧恩組合技用特效庫看板圖(只改長相)
    G.zone({ x: pt.x, z: pt.z, r: 4.6, life: 5, tick: 1, color: ARC_ELEM_COLOR.ice, spin: 1.5,
      onEnemy: e => {
        G.damage(e, 12, { elem: 'ice', src: 'card', card: 'blizzard' });
        G.status(e, 'vuln', 1.2, 0.4);
        G.status(e, 'slow', 1.2, 0.3);
      },
      onTick: z => { for (let i = 0; i < 8; i++) G.puff(z.x + (G.rand() - 0.5) * 8, z.z + (G.rand() - 0.5) * 8, 0xe0f4ff, 0.6); } });
    G.shake = 0.2;
  },
  fateSpikes(G) {
    for (let i = 0; i < 8; i++) {
      arcSpikeLine(G, G.p.x, G.p.z, i / 8 * Math.PI * 2, 7, 30, { color: 0xc0a0ff, card: 'fateSpikes',
        onHit: e => { G.status(e, 'stun', 0.6); } });
    }
    G.shake = 0.3;
  },
  fireChariot(G, c) {
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('dash_afterimage_trail', G.p.x, 0.8, G.p.z, { size: 4, life: 0.6, color: 0xffa060, rot: Math.atan2(-Math.cos(c.aim) * 0.85, Math.sin(c.aim)) }); } catch (_) {}   // 3.36.12:盧恩組合技用特效庫看板圖(只改長相)
    G.later.push({ t: 0.38, fn: () => { try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_fire_explosion', G.p.x, 0.9, G.p.z, { size: 3.6, life: 0.8 }); } catch (_) {} } });
    G.dash(c.aim, 6.5, 17, { dmg: 30, elem: 'fire', card: 'fireChariot',
      trail: (x, z) => G.zone({ x, z, r: 0.8, life: 3, tick: 1, color: ARC_ELEM_COLOR.fire,
        onEnemy: e => G.damage(e, 8, { elem: 'fire', src: 'card', card: 'fireChariot' }) }) });
    G.shake = 0.15;
  },
  sunShield(G) {
    G.buff('sunShield', 6, { icon: '☀' });
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('holy_burst', G.p.x, 0.8, G.p.z, { size: 8, life: 0.9 }); } catch (_) {}   // 3.36.12:盧恩組合技用特效庫看板圖(只改長相)
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('sun_runes_orbit', G.p.x, 0.6, G.p.z, { size: 3.6, loop: true, life: 6, track: () => ({ x: G.p.x, z: G.p.z }) }); } catch (_) {}
    G.enemies.forEach(e => { if (Math.hypot(e.x - G.p.x, e.z - G.p.z) < 4.8) G.status(e, 'blind', 2); });
    G.shock(G.p.x, G.p.z, 4.8, ARC_ELEM_COLOR.holy);
  },
  ragnarok(G, c) {
    const R = 5.5, W = 2.3;
    G.arcFx(G.p.x, G.p.z, c.aim, R, 0xff9a3a, W);
    G.later.push({ t: 0.08, fn: () => G.arcFx(G.p.x, G.p.z, c.aim, R * 0.8, 0xfff0a0, W) });
    G.enemies.slice().forEach(e => {
      if (e.spawn > 0) return;
      const dx = e.x - G.p.x, dz = e.z - G.p.z;
      let da = Math.atan2(dx, dz) - c.aim;
      da = Math.abs(Math.atan2(Math.sin(da), Math.cos(da)));
      if (Math.hypot(dx, dz) < R + e.r && da < W / 2 + 0.2) G.damage(e, 220, { elem: 'fire', src: 'card', card: 'ragnarok', crit: true });
    });
    G.shake = 0.45;
  },
  berserk(G) {
    G.buff('berserk', 6, { atk: 0.7, speed: 0.3, icon: '⚔' });
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_energy_burst', G.p.x, 0.9, G.p.z, { size: 4, life: 0.9, color: 0xff7050, track: () => ({ x: G.p.x, z: G.p.z }) }); } catch (_) {}   // 3.36.12:盧恩組合技用特效庫看板圖(只改長相)
    G.shock(G.p.x, G.p.z, 2.5, 0xff5030);
  },
  windTrail(G) {
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_wind_vortex', G.p.x, 0.7, G.p.z, { size: 4.6, loop: true, life: 4, alpha: 0.8, track: () => ({ x: G.p.x, z: G.p.z }) }); } catch (_) {}   // 3.36.12:盧恩組合技用特效庫看板圖(只改長相)
    G.buff('windTrail', 4, { speed: 0.4, icon: '🌀', tick: dt => {
      if ((G._wt = (G._wt || 0) - dt) > 0) return;
      G._wt = 0.5;
      G.shock(G.p.x, G.p.z, 2.2, ARC_ELEM_COLOR.wind);
      G.enemies.slice().forEach(e => {
        if (e.spawn > 0 || Math.hypot(e.x - G.p.x, e.z - G.p.z) > 2.2 + e.r) return;
        G.damage(e, 4, { elem: 'wind', src: 'card', card: 'windTrail' });
        G.knock(e, Math.atan2(e.x - G.p.x, e.z - G.p.z), 1);
      });
    } });
  },
  stormSym(G) {
    for (let k = 0; k < 3; k++) {
      G.later.push({ t: k * 0.18, fn: () => {
        let from = { x: G.p.x, z: G.p.z };
        const seen = new Set();
        for (let j = 0; j <= 6; j++) {
          const t = G.nearest(from.x, from.z, j === 0 ? 12 : 6, e => !seen.has(e));
          if (!t) break;
          seen.add(t);
          G.bolt(from.x, from.z, t.x, t.z, ARC_ELEM_COLOR.thunder);
          G.damage(t, 45, { elem: 'thunder', src: 'card', card: 'stormSym' });
          from = { x: t.x, z: t.z };
        }
      } });
    }
    G.shake = 0.25;
  },
  whiteHorse(G, c) {
    ArcFx.blink(G, c);
    G.heal(15);
    G.aoe(G.p.x, G.p.z, 2.3, 10, { elem: 'holy', card: 'whiteHorse', color: 0xffffff, onHit: e => G.status(e, 'stun', 1) });
  },
  /* v2.9.6 補的三個組合技 */
  giantChain(G, c) {
    arcSpikeLine(G, G.p.x, G.p.z, c.aim, 8, 18, { color: 0xb8a070, elem: 'phys', card: 'giantChain', sheet: 'pillar_crater', sheetSize: 2.4, sheetColor: 0xffe0b0,
      onHit: e => G.status(e, 'weaken', 4, 0.5) });
    G.shake = 0.15;
  },
  joyGift(G, c) {
    const front = arcAhead(G, c.aim, 1.3);
    const foes = arcInFan(G, G.p.x, G.p.z, c.aim, 7, 1.8);
    foes.forEach((e, i) => {
      G.bolt(G.p.x, G.p.z, e.x, e.z, ARC_ELEM_COLOR.wind);
      if (!e.boss) {
        const ox = front.x + (i % 3 - 1) * 0.5, oz = front.z + (Math.floor(i / 3) % 3 - 1) * 0.5;
        G.moveCircle(e, ox - e.x, oz - e.z);
      }
      G.damage(e, 10, { elem: 'phys', src: 'card', card: 'joyGift' });
      if (e.hp > 0) G.status(e, 'charm', 2);
    });
    G.puff(front.x, front.z, 0xffd0e8, 1.6);
  },
  dawnCycle(G) {
    G.p.hp = Math.max(1, G.p.hp - Math.ceil(G.p.hp * 0.05));
    G.p.slow.t = 0;
    G.addShield(15);
    G.p.energy = Math.min(G.stat('Energy_Max'), G.p.energy + 20);
    G.aoe(G.p.x, G.p.z, 3, 30, { elem: 'holy', card: 'dawnCycle', color: ARC_ELEM_COLOR.holy });
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_revival_bloom', G.p.x, 0.8, G.p.z, { size: 5, life: 1.6, track: () => ({ x: G.p.x, z: G.p.z }) }); } catch (_) {}   // 3.36.8:用特效庫的序列圖(只改長相)
    ArcUI.refresh();
  },
  nirvana(G) {
    G.heal(G.stat('Max_HP'));
    G.enemies.slice().forEach(e => { if (e.spawn <= 0) G.damage(e, 50, { elem: 'holy', src: 'card', card: 'nirvana' }); });
    G.shock(G.p.x, G.p.z, 10, ARC_ELEM_COLOR.holy);
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_revival_bloom', G.p.x, 0.8, G.p.z, { size: 6.4, life: 1.4 }); } catch (_) {}   // 3.36.15:大招用特效庫看板圖(只改長相)
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('holy_burst', G.p.x, 0.8, G.p.z, { size: 10, life: 1 }); } catch (_) {}
    G.shake = 0.3;
  }
};

/* ============================================
   遺物
============================================ */
const arcRelicShot = (G, o) => G.shoot(Object.assign({ src: 'relic', size: 0.55, speed: 11, life: 1.6 }, o));
const arcNear = (G, x, z, r) => G.nearest(x, z, r == null ? 14 : r);
const arcAngTo = (G, t, from) => Math.atan2(t.x - (from || G.p).x, t.z - (from || G.p).z);

const ArcRelicFx = {
  dawnStone: {
    onLethal(G, R) {
      if (R.st.used) return;
      R.st.used = true;
      G.p.hp = 1; G.p.invuln = 3;
      G.shock(G.p.x, G.p.z, 3, 0xffffff);
      ArcUI.toast('破曉生命石碎了 —— 保住一命');
    }
  },
  turtle: {
    init(G, R) { R.mod = { Armor: 3 }; },
    onHurt(G, R, amt, from) {
      if (!from || from.x == null) return;
      arcRelicShot(G, { ang: arcAngTo(G, from), dmg: 12, color: 0x7ac08a });
    }
  },
  eclipse: {
    onKill(G, R) { if (++R.st.n >= 6) { R.st.n = 0; R.st.ready = true; } },
    init(G, R) { R.st.n = 0; },
    onCast(G, R, c) {
      if (!R.st.ready) return;
      R.st.ready = false;
      arcRelicShot(G, { ang: c.aim, dmg: 26, elem: 'dark', color: ARC_ELEM_COLOR.dark, homing: true, size: 0.8 });
    }
  },
  echoFlute: {
    onCast(G, R, c) {
      const dmg = Math.max(4, Math.round((c.def.dmg || 20) * 0.5));
      G.later.push({ t: 0.6, fn: () => arcRelicShot(G, { ang: c.aim, dmg, color: 0xe0e0ff, pierce: 2 }) });
    }
  },
  ashHeart: {
    onHit(G, R, e, i) {
      if (i.src === 'relic' || i.elem !== 'fire' || G.p.hp > G.stat('Max_HP') * 0.35) return;
      if ((e._ash || -9) > G.time - 1) return;
      e._ash = G.time;
      G.zone({ x: e.x, z: e.z, r: 1, life: 2, tick: 0.5, color: 0x804020,
        onEnemy: t => G.damage(t, 4, { elem: 'fire', src: 'relic' }) });
    }
  },
  dreamNet: {
    init(G, R) { R.st.cd = 0; },
    tick(G, R, dt) { R.st.cd -= dt; },
    onBullet(G, R) {
      if (R.st.cd > 0) return false;
      R.st.cd = 9;
      const t = arcNear(G, G.p.x, G.p.z);
      if (t) arcRelicShot(G, { ang: arcAngTo(G, t), dmg: 18, color: 0xffc070, homing: t });
      G.puff(G.p.x, G.p.z, 0xffc070, 1.4);
      return true;
    }
  },
  quiver: {
    init(G, R) { R.st.n = 0; },
    onCast(G, R, c) {
      if (++R.st.n < 3) return;
      R.st.n = 0;
      const ts = G.enemies.filter(e => e.spawn <= 0).sort((a, b) =>
        Math.hypot(a.x - G.p.x, a.z - G.p.z) - Math.hypot(b.x - G.p.x, b.z - G.p.z)).slice(0, 3);
      for (let i = 0; i < 3; i++) {
        const t = ts[i % Math.max(1, ts.length)];
        G.later.push({ t: i * 0.08, fn: () => arcRelicShot(G, { ang: t ? arcAngTo(G, t) : c.aim, dmg: 12, color: 0xfff0b0, homing: t || true, speed: 15 }) });
      }
    }
  },
  bell: {
    init(G, R) { R.st.t = 8; },
    tick(G, R, dt) {
      if ((R.st.t -= dt) > 0) return;
      R.st.t = 8;
      G.aoe(G.p.x, G.p.z, 2, 16, { src: 'relic', color: 0xd0a060, onHit: e => {
        if (!e.boss) { e.windup = false; e.winding = 0; e.cd = Math.max(e.cd, 1); G.status(e, 'stun', 0.3); }
      } });
    }
  },
  mask: {
    tick(G, R) {
      if (G.p.moving) { if (R.st.on) { R.st.on = false; G._maskCrit = false; } return; }
      if (G.p.still >= 0.8 && !R.st.on) { R.st.on = true; G._maskCrit = true; G.puff(G.p.x, G.p.z, 0x8080a0, 1); }
      if (R.st.on && !G._maskCrit) R.st.on = false;
    },
    onHurt(G, R) { R.st.on = false; G._maskCrit = false; G.p.still = 0; }
  },
  thunderRing: {
    onHit(G, R, e, i) {
      if (!i.crit || i.src !== 'card') return;
      const t = G.nearest(e.x, e.z, 4, o => o !== e);
      if (!t) return;
      G.bolt(e.x, e.z, t.x, t.z, ARC_ELEM_COLOR.thunder);
      G.damage(t, 22, { elem: 'thunder', src: 'relic', noCrit: true });
    }
  },
  mirror: {
    init(G, R) { R.st.t = 2; },
    tick(G, R, dt) {
      if (R.st.m && !R.st.m.dead) return;
      if ((R.st.t -= dt) > 0) return;
      R.st.t = 5;
      R.st.m = G.orbitAdd({ rad: 1.1, speed: 2.5, life: 999, blocks: true, color: 0xd0e8ff, size: 0.8,
        onBlock: b => {
          const back = Math.atan2(-b.vx, -b.vz);
          arcRelicShot(G, { x: b.x, z: b.z, ang: back, dmg: 24, color: 0xd0e8ff });
        } });
    }
  },
  frostCompass: {
    init(G, R) { R.st.t = 5; },
    tick(G, R, dt) {
      if ((R.st.t -= dt) > 0) return;
      R.st.t = 5;
      const t = arcNear(G, G.p.x, G.p.z);
      if (!t) return;
      G.status(t, 'freeze', 1.5);
      G.puff(t.x, t.z, ARC_ELEM_COLOR.ice, 1.6);
    }
  },
  greedPurse: {
    onRoom(G, R) { R.st.n = 0; },
    onGoldDrop(G, R, o) {
      for (let i = 0; i < o.n; i++) {
        if ((R.st.n || 0) >= 5) return;
        if (G.rand() < 0.2) { o.add(1); R.st.n = (R.st.n || 0) + 1; }
      }
    }
  },
  warHorn: {
    onFew(G) {
      G.hornUsed = true;
      G.enemies.slice().forEach(e => G.damage(e, 45, { elem: 'phys', src: 'relic' }));
      G.shock(G.p.x, G.p.z, 8, 0xffd080);
    }
  },
  candle: {
    onHit(G, R, e, i) {
      if (i.src !== 'card' || G.p.hp >= G.stat('Max_HP') * 0.5) return;
      if ((R.st.t || -9) > G.time - 0.5) return;
      R.st.t = G.time;
      G.p.hp = Math.min(G.stat('Max_HP'), G.p.hp + 2);
    }
  },
  odinEye: {
    tick(G, R) { if ((G.p.movedFor || 0) >= 1) R.st.ready = true; },
    onCast(G, R, c) {
      if (!R.st.ready) return;
      R.st.ready = false;
      arcRelicShot(G, { ang: c.aim, dmg: R.L.dmg, elem: 'holy', color: ARC_ELEM_COLOR.holy, homing: true, size: 0.8 });
    }
  },
  norns: {
    onHit(G, R, e, i) {
      if (i.src !== 'card') return;
      if ((R.st.n = (R.st.n || 0) + 1) < R.L.need) return;
      R.st.n = 0;
      arcRelicShot(G, { ang: arcAngTo(G, e), dmg: R.L.dmg, elem: 'true', color: 0xf0f0ff, homing: e, speed: 16 });
    }
  },
  ouroboros: {
    onCast(G, R, c) {
      const dmg = Math.max(4, Math.round((c.def.dmg || 20) * R.L.pct));
      G.later.push({ t: R.L.delay, fn: () => arcRelicShot(G, { ang: c.aim, dmg, color: 0x80e0a0, homing: true }) });
    }
  },
  yggFruit: {
    onKill(G, R) {
      if ((R.st.n = (R.st.n || 0) + 1) < R.L.need) return;
      R.st.n = 0;
      const over = G.heal(R.L.heal);
      if (over > 0) G.addShield(over);
    }
  },
  drum: {
    onCast(G, R, c) {
      R.st.chain = R.st.last && R.st.last !== c.def.id ? (R.st.chain || 1) + 1 : 1;
      R.st.last = c.def.id;
      if (R.st.chain < 2) return;
      R.st.chain = 0;
      for (let i = 0; i < R.L.n; i++) arcRelicShot(G, { ang: c.aim + (i - (R.L.n - 1) / 2) * 0.35, dmg: R.L.dmg, color: 0xffb070, pierce: 1 });
    }
  },
  thorBelt: {
    onHurt(G, R) {
      if ((R.st.t || -99) > G.time - R.L.cd) return;
      R.st.t = G.time;
      const ts = G.enemies.filter(e => e.spawn <= 0).sort((a, b) =>
        Math.hypot(a.x - G.p.x, a.z - G.p.z) - Math.hypot(b.x - G.p.x, b.z - G.p.z)).slice(0, R.L.n);
      ts.forEach(t => { G.bolt(G.p.x, G.p.z, t.x, t.z, ARC_ELEM_COLOR.thunder); G.damage(t, R.L.dmg, { elem: 'thunder', src: 'relic' }); });
    }
  },
  freyaRobe: {
    tick(G, R, dt) {
      if (G.p.hp >= G.stat('Max_HP') * 0.4) return;
      if ((R.st.t = (R.st.t == null ? 0 : R.st.t) - dt) > 0) return;
      R.st.t = R.L.every;
      G.addShield(R.L.sh);
      for (let i = 0; i < R.L.n; i++) arcRelicShot(G, { ang: i / R.L.n * Math.PI * 2, dmg: 8, color: 0xffe0f0, life: 0.8 });
    }
  },
  cyclops: {
    onHit(G, R, e, i) {
      if (i.src !== 'card' || !(e.elite || e.boss)) return;
      if ((e._hammer || -9) > G.time - R.L.cd) return;
      e._hammer = G.time;
      G.later.push({ t: 0.25, fn: () => { if (e.hp > 0) { G.damage(e, R.L.dmg, { elem: 'phys', src: 'relic' }); G.shock(e.x, e.z, 1.2, 0xd0c0a0); } } });
    }
  },
  hourglass: {
    init(G, R) { R.st.t = 5; },
    tick(G, R, dt) {
      if ((R.st.t -= dt) > 0) return;
      R.st.t = 5;
      if (G.p.shield < R.L.cap) { G.p.shield = Math.min(R.L.cap, G.p.shield + R.L.add); ArcUI.refresh(); }
    },
    onShieldBreak(G, R) {
      if (R.lv < 3 || (R.st.clear || -9) > G.time - 5) return;
      R.st.clear = G.time;
      G.clearEnemyBullets(G.p.x, G.p.z, 99);
      G.shock(G.p.x, G.p.z, 6, 0xfff0c0);
    }
  },
  urdWell: {
    onCast(G, R, c) {
      if (c.kind !== 'combo') return;
      if ((R.st.n = (R.st.n || 0) + 1) < R.L.need) return;
      R.st.n = 0;
      G.p.energy = Math.min(G.stat('Energy_Max'), G.p.energy + R.L.en);
    }
  },
  serpent: {
    tick(G, R, dt) {
      if ((R.st.t = (R.st.t == null ? 1 : R.st.t) - dt) > 0) return;
      R.st.t = R.L.every;
      const grp = 'serpent' + G.time;
      for (let i = 0; i < R.L.n; i++) {
        G.orbitAdd({ group: grp, rad: 1.5, speed: 3.2, life: 4, blocks: true, keep: true, dmg: R.L.dmg, color: 0x70e0a0, size: 0.6, path: 'chain', knock: 1.2 });
      }
    }
  },
  helVeil: {
    onKill(G, R, e) {
      if (G.rand() >= R.L.p) return;
      arcRelicShot(G, { x: e.x, z: e.z, ang: G.rand() * Math.PI * 2, dmg: R.L.dmg, elem: 'dark', color: ARC_ELEM_COLOR.dark, homing: true, turn: 10 });
    }
  },
  /* ── 盧恩專用 ── */
  fehuCoin: {
    onCast(G, R) { R.st.n = 0; },
    onHit(G, R, e, i) {
      if (!ARC_FEHU.includes(i.card) || (R.st.n || 0) >= 3) return;
      R.st.n = (R.st.n || 0) + 1;
      G.dropGold(e.x, e.z, 1);
    }
  },
  iceFire: {
    onHit(G, R, e, i) {
      if (i.src !== 'card') return;
      if (i.elem === 'ice') e._ice = G.time;
      if (i.elem === 'fire') e._fire = G.time;
      const both = e._ice > G.time - 3 && e._fire > G.time - 3;
      if (!both || (e._clash || -9) > G.time - 3) return;
      e._clash = G.time;
      G.puff(e.x, e.z, 0xff80ff, 2);
      G.damage(e, 40, { elem: 'true', src: 'relic' });
    }
  },
  /* 12/15 改:跟著擊破、超擊破走 */
  stag: {
    onBreak(G, R, e) {
      const x = e.x, z = e.z;
      for (let k = 0; k < 5; k++) {
        G.later.push({ t: 0.12 + k * 0.12, fn: () => {
          const near = G.enemies.filter(o => o.spawn <= 0 && o.hp > 0 && Math.hypot(o.x - x, o.z - z) < 4 + o.r);
          const t = near.indexOf(e) >= 0 && k === 0 ? e : (near.length ? near[k % near.length] : null);
          if (!t) return;
          G.bolt(t.x, t.z - 0.01, t.x, t.z, ARC_ELEM_COLOR.thunder);
          G.shock(t.x, t.z, 1, ARC_ELEM_COLOR.thunder);
          G.damage(t, 22, { elem: 'thunder', src: 'relic', noCrit: true });
        } });
      }
    }
  },
  warBanner: {
    onSuper(G, R) {
      G.p.energy = Math.min(G.stat('Energy_Max'), G.p.energy + 5);
      ArcUI.refresh && ArcUI.refresh();
      if (G.orbit.filter(o => o.group === 'warBanner' && !o.dead).length >= 3) return;
      G.orbitAdd({ group: 'warBanner', rad: 1.3, speed: 2, life: 6, blocks: true, color: 0xffe0a0, size: 0.7 });
    }
  },
  raven: {},                                    // 效果寫在 03b-combat.js 的削韌裡(精英、Boss 削韌 +50%)
  cornucopia: {
    onHit(G, R, e, i) {
      if (!ARC_FEHU.includes(i.card)) return;
      if ((R.st.n = (R.st.n || 0) + 1) < R.L.every) return;
      R.st.n = 0;
      for (let k = 0; k < 3; k++) arcRelicShot(G, { x: e.x, z: e.z, ang: G.rand() * Math.PI * 2, dmg: 8, color: ARC_ELEM_COLOR.gold, life: 0.6 });
    }
  },
  thorHammer: {
    onCast(G, R, c) {
      for (let i = 0; i < R.L.n; i++) {
        arcRelicShot(G, { ang: c.aim + (i - (R.L.n - 1) / 2) * 0.5, dmg: R.L.dmg, elem: 'thunder',
                          color: ARC_ELEM_COLOR.thunder, homing: true, speed: 8 + R.lv * 2, life: 2.2 });
      }
    }
  },
  runeStele: {
    onHit(G, R, e, i) {
      if (i.src !== 'card' || !i.card) return;
      if (e._mark) {
        e._mark = false; e._runes = null;
        G.shock(e.x, e.z, 1.4, 0xc0a0ff);
        G.damage(e, R.L.dmg, { elem: 'true', src: 'relic' });
        return;
      }
      e._runes = e._runes || new Set();
      e._runes.add(i.card);
      if (e._runes.size >= 2) { e._mark = true; G.puff(e.x, e.z, 0xc0a0ff, 1.2); }
    }
  },
  fimbul: {
    onHit(G, R, e, i) {
      if (i.src !== 'card' || i.elem !== 'ice' || (e._fimbul || -9) > G.time - 1) return;
      e._fimbul = G.time;
      G.aoe(e.x, e.z, R.L.r, R.L.dmg, { elem: 'ice', src: 'relic', color: ARC_ELEM_COLOR.ice,
        onHit: t => G.status(t, 'slow', 2, R.L.slow) });
    }
  },
  surtr: {
    onHit(G, R, e, i) {
      if (i.src !== 'card' || i.elem !== 'fire' || (R.st.t || -9) > G.time - 0.5) return;
      R.st.t = G.time;
      G.zone({ x: e.x, z: e.z, r: 0.9, life: R.L.dur, tick: 0.5, color: ARC_ELEM_COLOR.fire,
        onEnemy: t => G.damage(t, R.L.dmg, { elem: 'fire', src: 'relic' }) });
    }
  },
  /* Kenaz 火炬芯:有印記的目標再吃火傷 +8(火球自己不算) */
  kenazWick: {
    onHit(G, R, e, i) {
      if (i.elem !== 'fire' || i.card === 'kenaz' || i.src === 'relic' || !e._wick || e._wick < G.time - 2) return;
      e._wick = 0;
      G.damage(e, 8, { elem: 'fire', src: 'relic' });
    }
  }
};

/* ============================================
   樓層之間的事件(隨機出現)
   choices[i].go(G) 回傳結果的一句話
============================================ */
const ArcEvents = [
  { id: 'altar', icon: '🗿', title: '古老祭壇', text: '石台上刻滿褪色的符文。它好像在等你獻上什麼。',
    choices: [
      { label: '獻上 15% 生命,換一件遺物', go: G => {
        G.p.hp = Math.max(1, Math.round(G.p.hp - G.stat('Max_HP') * 0.15));
        const o = G.relicOffer(1)[0];
        if (!o) return '祭壇沒有回應。';
        G.addRelic(o.id);
        return `祭壇亮了起來 —— 得到「${ARC_RELICS.find(d => d.id === o.id).name}」。`;
      } },
      { label: '轉身離開', go: () => '你決定不冒險。' }
    ] },
  { id: 'sprite', icon: '🧚', title: '迷路的小精靈', text: '小精靈說牠的燈籠沒油了,能不能給牠一點金幣?',
    choices: [
      { label: '給牠 30 金幣', need: G => G.p.gold >= 30, go: G => {
        G.p.gold -= 30;
        G.heal(G.stat('Max_HP'));
        return '小精靈開心地轉了一圈 —— 你的生命全滿了!';
      } },
      { label: '不好意思,沒辦法', go: () => '小精靈揮揮手飛走了。' }
    ] },
  { id: 'spring', icon: '⛲', title: '符文泉水', text: '泉水閃著奇怪的光。喝下去會怎樣?',
    choices: [
      { label: '喝一口', go: G => {
        if (G.rand() < 0.6) { G.base.Max_HP += 10; G.heal(10); return '一股暖流 —— 最大生命 +10!'; }
        G.p.hp = Math.max(1, G.p.hp - 12);
        return '好苦!生命 -12。';
      } },
      { label: '不喝', go: () => '你把水壺收起來。' }
    ] },
  { id: 'chest', icon: '🧰', title: '上鎖的寶箱', text: '寶箱的鎖已經生鏽了,用力一點應該打得開。',
    choices: [
      { label: '撬開它', go: G => {
        if (G.rand() < 0.2) { G.p.hp = Math.max(1, G.p.hp - 15); return '是陷阱!生命 -15。'; }
        const n = 40 + Math.floor(G.rand() * 41);
        G.p.gold += n;
        return `裡面有 ${n} 枚金幣!`;
      } },
      { label: '不碰它', go: () => '小心駛得萬年船。' }
    ] },
  { id: 'wheel', icon: '🎡', title: '命運之輪', text: '一個會自己轉的輪子。要不要推它一把?',
    choices: [
      { label: '轉轉看', go: G => {
        const r = G.rand();
        if (r < 0.4) { G.p.energy = G.stat('Energy_Max'); return '能量全滿!'; }
        if (r < 0.75) {
          const o = G.relicOffer(1)[0];
          if (o) { G.addRelic(o.id); return `掉出一件遺物:「${ARC_RELICS.find(d => d.id === o.id).name}」!`; }
        }
        const lose = Math.min(G.p.gold, 20);
        G.p.gold -= lose;
        return `輪子吃掉了 ${lose} 枚金幣。`;
      } },
      { label: '算了', go: () => '輪子慢慢停了下來。' }
    ] },
  /* ---- 41 層以後(3.28.0,規劃文件第 4 節)。from:幾層起;band:只在第幾區(0 起算)出現,沒寫是 41 層起每一區都有 ----
     效果只到這一層結束(存在 G.fmod,跟著存檔走) */
  { id: 'pact', from: 41, icon: '💗', title: '生命契約石碑', text: '石碑上刻著一顆大大的心。它說:「給我一點生命,我給你力量。」',
    choices: [
      { label: '最大生命 −15,換這一層傷害 +12%', need: G => G.stat('Max_HP') > 45, go: G => {
        G.base.Max_HP -= 15;
        G.p.hp = Math.min(G.p.hp, G.stat('Max_HP'));
        G.p.extraAtk += 0.12;
        return '石碑亮了起來 —— 這一層傷害 +12%,最大生命少了 15。';
      } },
      { label: '轉身離開', go: () => '你把手收了回來。' }
    ] },
  { id: 'otter', from: 41, band: 4, icon: '🦦', title: '受傷的小水獺', text: '一隻小水獺抱著空空的貝殼碗,腳上包著繃帶,抬頭看著你。',
    choices: [
      { label: '分牠 25 金幣', need: G => G.p.gold >= 25, go: G => {
        G.p.gold -= 25;
        G.fmod.ally = { kind: 'otter', rooms: 3 };
        return '小水獺開心地跳上你的肩膀 —— 接下來 3 間戰鬥房,牠會丟貝殼幫你打最近的怪!';
      } },
      { label: '摸摸頭就走', go: G => { G.heal(10); return '小水獺蹭了蹭你的手 —— 生命 +10。'; } }
    ] },
  { id: 'hourglass', from: 41, band: 5, icon: '⏳', title: '倒轉沙漏', text: '一個巨大的黃銅沙漏,沙子正往上流。把它倒過來會怎樣?',
    choices: [
      { label: '倒轉它:生命回滿,但下一間戰鬥房多一波怪', go: G => {
        G.heal(G.stat('Max_HP'));
        G.fmod.extraWave = 1;
        return '沙子嘩啦啦往下流 —— 生命全滿了!遠處傳來更多腳步聲……';
      } },
      { label: '不碰它', go: () => '你看著沙子繼續往上流。' }
    ] },
  /* ---- 61 層以後(3.29.0) ---- */
  { id: 'picnic', from: 61, band: 6, icon: '🍄', title: '蘑菇野餐墊', text: '一張格子野餐墊上擺著三朵蘑菇,旁邊插著牌子:「請拿一朵。」',
    choices: [
      { label: '紅蘑菇:回復 40% 生命', go: G => { G.heal(G.stat('Max_HP') * 0.4); return '甜甜的 —— 生命回復了不少!'; } },
      { label: '藍蘑菇:能量補滿', go: G => { G.p.energy = G.stat('Energy_Max'); return '涼涼的 —— 能量滿了!'; } },
      { label: '斑點蘑菇:賭一把', go: G => {
        if (G.rand() < 0.5) { G.base.Max_HP += 15; G.heal(15); return '好吃!最大生命 +15!'; }
        G.p.hp = Math.max(1, G.p.hp - 15); return '有點怪怪的……生命 −15。';
      } }
    ] },
  { id: 'storm', from: 61, band: 7, icon: '⚡', title: '雷暴祭壇', text: '祭壇上的避雷針劈啪作響。把手放上去,雷就會跟著你。',
    choices: [
      { label: '握住避雷針:生命 −20%,這一層卡牌打中時 20% 追加落雷', need: G => G.p.hp > G.stat('Max_HP') * 0.25, go: G => {
        G.p.hp = Math.max(1, G.p.hp - G.stat('Max_HP') * 0.2);
        G.fmod.zap = 1;
        return '一陣麻 —— 雷電纏上了你的手!這一層打中敵人時有機會追加落雷。';
      } },
      { label: '不碰它', go: () => '你繞過了祭壇。' }
    ] },
  /* ---- 3.30.0:試煉之門(41 層起每一區)、會說話的書(第 9 區)、許願水晶(第 10 區) ---- */
  { id: 'trial', from: 41, icon: '🚪', title: '試煉之門', text: '一扇發著金光裂縫的石門。門上寫著:「30 秒內打倒兩名守衛,寶物歸你。」',
    choices: [
      { label: '接受試煉:30 秒內打倒 2 隻精英,成功得一件金色以上的遺物', go: G => { G._trialGo = true; return '石門緩緩打開,兩名守衛走了出來……準備好了嗎?'; } },
      { label: '不挑戰', go: () => '你決定先保留體力。' }
    ] },
  /* 會說話的書:每次打開出一道題(九九乘法、國語、自然小常識),答對 +60 金幣,答錯沒事 */
  { id: 'book', from: 81, band: 8, icon: '📖', title: '會說話的書', text: '一本大書飄在空中,翻到一頁對你說:「答對我的問題,就送你金幣!」',
    prep(G) {
      const q = arcBookQuestion(G);
      const opts = q.opts.map(o => ({ label: o, go: G2 => {
        if (o === q.ans) { G2.p.gold += 60; return `答對了!「${q.ans}」—— 書送你 60 枚金幣。`; }
        return `答案是「${q.ans}」。書說:「沒關係,下次再來!」`;
      } }));
      return Object.assign({}, this, { text: '書問你:' + q.q, choices: opts });
    },
    choices: [{ label: '翻開書', go: () => '書頁沙沙作響。' }] },
  /* 許願水晶:獻上手上一件遺物(列出最低階的三件),換一件高一階的;或許個願就走,能量全滿 */
  { id: 'wish', from: 91, band: 9, icon: '💎', title: '許願水晶', text: '一顆巨大的彩虹水晶。輕聲說:「獻上一件寶物,我還你一件更好的。」',
    prep(G) {
      const tier = R => arcRelicTier(R.def, R.lv);
      const mine = G.relics.slice().sort((a, b) => tier(a) - tier(b)).slice(0, 3);
      const offer = mine.map(R => ({ label: `獻上「${R.def.name}」換一件更好的`, go: G2 => {
        const t = tier(R);
        let o = G2.relicOffer(1, null, { minTier: Math.min(4, t + 1) }).filter(x => x.id !== R.def.id);
        if (!o.length) o = G2.relicOffer(1).filter(x => x.id !== R.def.id);
        if (!o.length) return '水晶閃了一下,好像沒有更好的寶物可以給你了。';
        G2.removeRelic(R.def.id);
        G2.addRelic(o[0].id);
        const def = ARC_RELICS.find(d => d.id === o[0].id);
        return `「${R.def.name}」化成光點,水晶還給你「${def ? def.name : o[0].id}」!`;
      } }));
      return Object.assign({}, this, { choices: offer.concat([{ label: '許個願就走:能量全滿', go: G2 => { G2.p.energy = G2.stat('Energy_Max'); return '水晶亮了一下 —— 能量全滿!'; } }]) });
    },
    choices: [{ label: '許個願就走:能量全滿', go: G => { G.p.energy = G.stat('Energy_Max'); return '水晶亮了一下 —— 能量全滿!'; } }] }
];

/* 會說話的書的題目:一半九九乘法,一半國語、自然小常識(都是國小學過的) */
const ARC_BOOK_QUIZ = [
  ['「日」加「月」是什麼字?', '明', ['朋', '昌']], ['「木」加「木」是什麼字?', '林', ['森', '本']],
  ['「高」的相反詞是哪一個?', '矮', ['大', '長']], ['「開心」的意思最接近哪一個?', '快樂', ['生氣', '害怕']],
  ['一個星期有幾天?', '7 天', ['5 天', '10 天']], ['一年有幾個月?', '12 個月', ['10 個月', '24 個月']],
  ['植物用哪裡吸水?', '根', ['花', '葉子']], ['水結成冰是在幾度以下?', '0 度', ['10 度', '100 度']],
  ['太陽從哪個方向升起?', '東方', ['西方', '北方']], ['昆蟲有幾隻腳?', '6 隻', ['4 隻', '8 隻']],
  ['蜘蛛有幾隻腳?', '8 隻', ['6 隻', '10 隻']], ['哪一個是哺乳類?', '鯨魚', ['鯊魚', '鱷魚']],
  ['月亮自己會發光嗎?', '不會,是反射太陽光', ['會', '只有滿月會']], ['磁鐵會吸住哪一個?', '鐵釘', ['塑膠尺', '木頭筷子']],
  ['彩虹最外面一圈是什麼顏色?', '紅色', ['紫色', '綠色']], ['人呼吸時吸進最需要的氣體是?', '氧氣', ['二氧化碳', '氮氣']],
  ['「三人行,必有我師焉」是誰說的?', '孔子', ['孟子', '老子']], ['「森」這個字有幾個「木」?', '3 個', ['2 個', '4 個']]
];
function arcBookQuestion(G) {
  const R = () => G.rand();
  if (R() < 0.5) {
    const a = 2 + Math.floor(R() * 8), b = 2 + Math.floor(R() * 8), ans = a * b;
    const wrong = new Set();
    while (wrong.size < 2) { const w = ans + (Math.floor(R() * 7) - 3) * (R() < 0.5 ? 1 : a); if (w !== ans && w > 0) wrong.add(w); }
    const opts = [ans, ...wrong].map(String);
    for (let i = opts.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [opts[i], opts[j]] = [opts[j], opts[i]]; }
    return { q: `${a} × ${b} = ?`, ans: String(ans), opts };
  }
  const [q, ans, wrong] = ARC_BOOK_QUIZ[Math.floor(R() * ARC_BOOK_QUIZ.length)];
  const opts = [ans, ...wrong];
  for (let i = opts.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [opts[i], opts[j]] = [opts[j], opts[i]]; }
  return { q, ans, opts };
}
