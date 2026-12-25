/* ============================================
   遊戲大廳 · 塔羅 / 易經 / 占星 的卡牌與遺物效果
   ────────────────────────────────────────────
   寫法和 04-effects.js 一樣:ArcFx[key](G, ctx)、ArcRelicFx[id] 掛事件。
   盧恩的在 04-effects.js,這裡只補另外三派。
============================================ */

Object.assign(ARC_ELEM_COLOR, { water: 0x5ab0ff, poison: 0x9be060 });

/* 扇形內的怪(角度 w 是全寬) */
function arcInFan(G, x, z, a, r, w) {
  return G.enemies.filter(e => {
    if (e.spawn > 0) return false;
    const dx = e.x - x, dz = e.z - z;
    let da = Math.atan2(dx, dz) - a;
    da = Math.abs(Math.atan2(Math.sin(da), Math.cos(da)));
    return Math.hypot(dx, dz) < r + e.r && da < w / 2 + 0.15;
  });
}

/* 直線上的怪(寬度 w) */
function arcInLine(G, x, z, a, len, w) {
  return G.enemies.filter(e => {
    if (e.spawn > 0) return false;
    const dx = e.x - x, dz = e.z - z;
    const along = dx * Math.sin(a) + dz * Math.cos(a);
    const across = Math.abs(dx * Math.cos(a) - dz * Math.sin(a));
    return along > -0.3 && along < len && across < w / 2 + e.r;
  });
}

/* 把範圍內的小怪往某一點拉(Boss 不動) */
function arcPull(G, x, z, r, k) {
  G.enemies.forEach(e => {
    if (e.spawn > 0 || e.boss) return;
    const dx = x - e.x, dz = z - e.z, d = Math.hypot(dx, dz);
    if (d > r || d < 0.3) return;
    G.moveCircle(e, dx / d * Math.min(d - 0.3, k), dz / d * Math.min(d - 0.3, k));
  });
}

/* 全場血最多的怪(審判) */
function arcFattest(G) {
  return G.enemies.filter(e => e.spawn <= 0).sort((a, b) => b.hp - a.hp)[0] || null;
}

/* 日光束、黃道射線:一條持續的光 */
function arcBeam(G, a, len, w, dur, tick, dmg, o) {
  const m = G.lineMark(G.p.x, G.p.z, a, len, w, o.color, dur);
  let t = 0;
  G.zone({ x: G.p.x, z: G.p.z, r: 0.01, life: dur, tick, color: o.color,
    onTick: () => {
      arcInLine(G, G.p.x, G.p.z, a, len, w).forEach(e => G.damage(e, dmg, { elem: o.elem, src: 'card', card: o.card }));
      t += tick;
    },
    end: () => G.removeMesh(m) });
  return m;
}

/* 旋轉光束(琥珀金):從人身上射出,dur 秒轉完一圈(dir 1 逆時針、-1 順時針),
   每幀跟著人的位置與目前角度判定;同一道光對同一隻怪只打一次(轉回起點不重打) */
function arcSpinAng(a0, dir, t, dur) { return a0 + dir * Math.PI * 2 * Math.min(1, t / dur); }
function arcSpinBeam(G, a0, dir, len, w, dur, dmg, o) {
  const m = G.lineMark(G.p.x, G.p.z, a0, len, w, o.color, dur);
  const hit = new Set();
  let t = 0;
  /* o.sheet 給了就沿著光束平貼一張特效庫的光束圖,跟著轉(只改長相) */
  if (o.sheet) try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx(o.sheet, G.p.x, 0.5, G.p.z, { size: len / 4, flat: true, add: true, loop: true, life: dur, color: o.sheetColor,
    track: () => { const a = arcSpinAng(a0, dir, t, dur); return { x: G.p.x + Math.sin(a) * len / 2, z: G.p.z + Math.cos(a) * len / 2, rot: a - Math.PI / 2 }; } }); } catch (_) {}
  G.zone({ x: G.p.x, z: G.p.z, r: 0.01, life: dur, tick: 99, color: o.color, mech: true, follow: true,
    anim: (z, dt) => {
      t += dt;
      const a = arcSpinAng(a0, dir, t, dur);
      m.position.set(G.p.x, 0.06, G.p.z);
      m.rotation.y = a;
      arcInLine(G, G.p.x, G.p.z, a, len, w).forEach(e => {
        if (hit.has(e)) return;
        hit.add(e);
        G.damage(e, dmg, { elem: o.elem, src: 'card', card: o.card });
      });
    },
    end: () => G.removeMesh(m) });
  return m;
}

const ARC_TRI_ELEM = ['fire', 'ice', 'thunder'];

Object.assign(ArcFx, {
  /* ═════════ 大阿爾克納 ═════════ */
  /* 愚者(12/15):下一張牌不是最少段就是最多段 */
  tFool(G) {
    ArcCombat.tarotAll = true;
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_arcane_matrix', G.p.x, 0.4, G.p.z, { size: 3.4, life: 1.2, color: 0xfff4d0, track: () => ({ x: G.p.x, z: G.p.z }) }); } catch (_) {}   // 3.35.30:用 00GameDevs 錄成的看板圖(只改長相)
    G.buff('foolSeg', 20, { icon: '0', end: () => { ArcCombat.tarotAll = false; } });
    ArcUI.toast('愚者:下一張全有或全無');
    G.puff(G.p.x, G.p.z, 0xfff0c0, 1.4);
  },
  tMagician(G, c) {
    const el = G.pick(ARC_TRI_ELEM);
    G.shoot({ ang: c.aim, dmg: 20, elem: el, color: ARC_ELEM_COLOR[el], size: 1, glyph: 'I', card: 'magician',
      onHit: e => { if (el === 'ice') G.status(e, 'slow', 1.5, 0.3); G.puff(e.x, e.z, ARC_ELEM_COLOR[el], 1.2); } });
  },
  /* 女祭司(12/15):接下來 3 次出牌最低段數 +1 */
  tPriestess(G) {
    ArcCombat.tarotMinUp = 3;
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_arcane_matrix', G.p.x, 0.4, G.p.z, { size: 3.4, life: 1.2, color: 0xc8d8ff, track: () => ({ x: G.p.x, z: G.p.z }) }); } catch (_) {}   // 3.35.30:用 00GameDevs 錄成的看板圖(只改長相)
    G.buff('priestessSeg', 20, { icon: 'II', end: () => { ArcCombat.tarotMinUp = 0; } });
    G.puff(G.p.x, G.p.z, 0xc8d8ff, 1.6);
  },
  tEmpress(G, c) {
    const pt = arcAhead(G, c.aim, 1.6);
    G.spikeFx(pt.x, pt.z, 0xffd040);
    G.later.push({ t: 0.4, fn: () => G.dropHeart(pt.x, pt.z) });
    /* 3.35.5:地上開一朵特效庫為這招畫的向日葵(只改長相) */
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('sunflower_bloom', pt.x, 0.08, pt.z, { size: 1.7, flat: true, life: 1 }); } catch (_) {}
  },
  tEmperor(G, c) {
    const pt = arcAhead(G, c.aim, 1.4);
    G.aoe(pt.x, pt.z, 2.2, 22, { elem: 'phys', card: 'emperor', color: 0xf2c85a,
      onHit: e => G.knock(e, Math.atan2(e.x - pt.x, e.z - pt.z), 2.5) });
    G.shake = 0.2;
  },
  tHierophant(G, c) {
    const t = G.inCone(c.aim, 10, 0.6) || G.nearest(G.p.x, G.p.z, 8);
    if (!t) return;
    G.bolt(G.p.x, G.p.z, t.x, t.z, 0xfff2a0);
    G.status(t, 'stun', 1.5);
    G.ringMark(t.x, t.z, t.r * 1.5, 0xfff2a0, 1.5);
  },
  tLovers(G, c) {
    G.shoot({ ang: c.aim, dmg: 4, elem: 'holy', color: 0xff9ac8, size: 0.9, glyph: '♥', card: 'lovers', pierce: 1,
      onHit: e => { G.status(e, 'turn', 3); G.puff(e.x, e.z, 0xff9ac8, 1); } });
  },
  tChariot(G, c) {
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_smoke_puff', G.p.x, 0.6, G.p.z, { size: 3.4, life: 1.1, color: 0xffc8b8 }); } catch (_) {}   // 3.35.30:用 00GameDevs 錄成的看板圖(只改長相)
    G.dash(c.aim, 5, 16, { dmg: 25, card: 'chariot', elem: 'phys', trail: (x, z) => G.puff(x, z, 0xff8a7a, 0.8) });
    G.shake = 0.12;
  },
  tJustice(G, c) {
    const amt = Math.max(10, (G.p.lastHurt || 0) * 1.5);
    const t = G.inCone(c.aim, 10, 0.7) || G.nearest(G.p.x, G.p.z, 9);
    if (!t) { ArcUI.toast('正義:附近沒有可以反彈的對象'); return; }
    G.bolt(G.p.x, G.p.z, t.x, t.z, 0xfff2a0);
    G.damage(t, amt, { elem: 'holy', src: 'card', card: 'justice', noCrit: true });
    G.shock(t.x, t.z, 1.4, 0xfff2a0);
  },
  tHermit(G) {
    G.p.stealth = 2;
    G.buff('hermit', 2, { icon: 'IX' });
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_smoke_column', G.p.x, 1.1, G.p.z, { size: 3.6, life: 1.6, color: 0xb8a8f0 }); } catch (_) {}   // 3.35.39:隱身用 00GameDevs 的煙柱(只改長相)
    G.puff(G.p.x, G.p.z, 0x8070c0, 2);
  },
  /* 命運之輪(12/21):接下來 2 張牌段數擲兩次取高(原本會換一手新牌,使用者說學生不看牌,拿掉) */
  tWheel(G) {
    ArcCombat.tarotAdv = 2;
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_rainbow_flame', G.p.x, 0.8, G.p.z, { size: 3.6, life: 1.4, track: () => ({ x: G.p.x, z: G.p.z }) }); } catch (_) {}   // 3.35.30:用 00GameDevs 錄成的看板圖(只改長相)
    G.buff('wheelSeg', 20, { icon: 'X', end: () => { ArcCombat.tarotAdv = 0; } });
    G.shock(G.p.x, G.p.z, 1.6, 0xffd060);
  },
  /* 力量(12/15):4 秒內出的牌段數上限 +2 */
  tStrength(G) {
    ArcCombat.tarotMaxUntil = G.time + 4;
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_arcane_matrix', G.p.x, 0.4, G.p.z, { size: 3.4, life: 1.2, color: 0xffa898, track: () => ({ x: G.p.x, z: G.p.z }) }); } catch (_) {}   // 3.35.30:用 00GameDevs 錄成的看板圖(只改長相)
    G.buff('strength', 4, { icon: 'XI' });
    G.shock(G.p.x, G.p.z, 1.8, 0xff8a7a);
  },
  tHanged(G) {
    G.buff('hanged', 1.5, { dr: 0.8, root: true, icon: 'XII' });
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_binding_curse', G.p.x, 0.4, G.p.z, { size: 3.6, life: 1.5, color: 0xd0c0ff, track: () => ({ x: G.p.x, z: G.p.z }) }); } catch (_) {}   // 3.35.30:用 00GameDevs 錄成的看板圖(只改長相)
    G.shock(G.p.x, G.p.z, 1.2, 0xa98cff);
  },
  tDeath(G, c) {
    G.arcFx(G.p.x, G.p.z, c.aim, 3.2, 0xb0a0ff, 2.4);
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_energy_blade_flying_slash', G.p.x + Math.sin(c.aim) * 1.8, 0.9, G.p.z + Math.cos(c.aim) * 1.8, { size: 4.2, life: 1, color: 0xd0c8ff }); } catch (_) {}   // 3.35.38:用 00GameDevs 錄成的看板圖(只改長相)
    arcInFan(G, G.p.x, G.p.z, c.aim, 3.2, 2.4).forEach(e => {
      if (!e.boss && e.hp < e.maxHp * 0.15) { try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_darkchain_detonation', e.x, 0.8, e.z, { size: (e.r || 0.5) * 2 + 2, life: 0.9 }); } catch (_) {} G.damage(e, e.hp + 99, { elem: 'true', src: 'card', card: 'death', noCrit: true }); return; }   // 3.35.30:用 00GameDevs 錄成的看板圖(只改長相)
      G.damage(e, 40, { elem: 'dark', src: 'card', card: 'death' });
      if (e.hp > 0 && !e.boss && e.hp < e.maxHp * 0.15) G.damage(e, e.hp + 99, { elem: 'true', src: 'card', card: 'death', noCrit: true });
    });
    G.shake = 0.15;
  },
  tTemperance(G) {
    const s = G.p.shield;
    if (s <= 0) { ArcUI.toast('節制:身上沒有護盾可以轉換'); return; }
    G.p.shield = 0;
    G.heal(s);
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_healing_field', G.p.x, 0.4, G.p.z, { size: 3.6, life: 1.4, color: 0x9ff0c0, track: () => ({ x: G.p.x, z: G.p.z }) }); } catch (_) {}   // 3.35.30:用 00GameDevs 錄成的看板圖(只改長相)
  },
  tDevil(G, c) {
    const t = G.inCone(c.aim, 7, 0.7) || G.nearest(G.p.x, G.p.z, 6);
    if (t) {
      G.bolt(t.x, t.z, G.p.x, G.p.z, 0xc04060);
      G.damage(t, 15, { elem: 'dark', src: 'card', card: 'devil' });
      G.heal(15);
    }
    G.buff('devil', 3, { dr: -0.3, icon: 'XV' });
  },
  /* 3.27.0(使用者 12/23 施放方式規則):全場落雷改成每隻怪腳下先出雷圈,由近到遠一道一道劈(傷害不變) */
  tTower(G) {
    G.p.hp = Math.max(1, G.p.hp - 5);
    const L = G.enemies.filter(e => !(e.spawn > 0) && e.hp > 0)
      .sort((a, b) => Math.hypot(a.x - G.p.x, a.z - G.p.z) - Math.hypot(b.x - G.p.x, b.z - G.p.z));
    const step = L.length ? Math.min(0.06, 0.6 / L.length) : 0;
    L.forEach((e, i) => {
      const t = 0.25 + i * step;
      try { G.ringMark(e.x, e.z, (e.r || 0.6) * 1.5, ARC_ELEM_COLOR.thunder, t); } catch (_) {}
      G.later.push({ t, fn: () => {
        if (e.hp <= 0) return;
        G.bolt(e.x, e.z - 4, e.x, e.z, ARC_ELEM_COLOR.thunder);
        /* 3.28.0:特效庫的預警落雷圖(只改長相,圖沒載到或畫質低就跳過) */
        try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('global_lightning_strike', e.x, 1.5, e.z, { size: 4.2, add: true, life: 0.9 }); } catch (_) {}
        G.damage(e, 30, { elem: 'thunder', src: 'card', card: 'tower' });
      } });
    });
    G.shake = 0.25;
    ArcUI.refresh();
  },
  /* 星星(12/15):2~5 段,擲到 5 段以上再落一顆大流星 */
  tStar(G, c) {
    const pt = arcTargetPoint(G, c.aim, 4);
    const m = G.ringMark(pt.x, pt.z, 1.6, 0x7fd8ff, 0.45);
    const big = G._cx && G._cx.seg && G._cx.seg.n >= 5;
    /* 3.35.14:特效庫為這招畫的星星墜落,0.45 秒砸中跟傷害同時;大流星那顆晚 0.35 秒、大一號(只改長相) */
    const star = (sz) => { try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('falling_star', pt.x, 0.1, pt.z, { size: sz, flat: true, add: true, life: 1 }); } catch (_) {} };
    star(3.5);
    if (big) G.later.push({ t: 0.35, fn: () => star(5) });
    G.later.push({ t: 0.45, fn: () => {
      G.removeMesh(m);
      G.aoe(pt.x, pt.z, 1.6, 28, { elem: 'holy', card: 'star', color: 0x7fd8ff });
      G.puff(pt.x, pt.z, 0xd8f4ff, 2.4);
      G.shake = 0.15;
    } });
    if (big) {
      const m2 = G.ringMark(pt.x, pt.z, 2.3, 0xbfe8ff, 0.8);
      G.later.push({ t: 0.8, fn: () => {
        G.removeMesh(m2);
        G.aoe(pt.x, pt.z, 2.3, 28, { elem: 'holy', card: 'star', color: 0xbfe8ff });
        G.puff(pt.x, pt.z, 0xffffff, 3.2);
        G.shake = 0.25;
      } });
    }
  },
  tMoon(G) {
    G.buff('moon', 4, { miss: true, icon: '☾' });
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_frost_field', G.p.x, 0.3, G.p.z, { size: 8, life: 4, color: 0xa8b0f0, track: () => ({ x: G.p.x, z: G.p.z }) }); } catch (_) {}   // 3.35.30:用 00GameDevs 錄成的看板圖(只改長相)
    G.shock(G.p.x, G.p.z, 8, 0x8090d0);
  },
  tSun(G, c) {
    arcBeam(G, c.aim, 9, 1.1, 2.5, 0.5, 8, { color: 0xffb040, elem: 'fire', card: 'sun' });
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('laser_beam', G.p.x + Math.sin(c.aim) * 4.5, 0.5, G.p.z + Math.cos(c.aim) * 4.5, { size: 9 / 4, flat: true, add: true, loop: true, life: 2.5, rot: c.aim - Math.PI / 2, color: 0xffc870, track: () => ({ x: G.p.x + Math.sin(c.aim) * 4.5, z: G.p.z + Math.cos(c.aim) * 4.5, rot: c.aim - Math.PI / 2 }) }); } catch (_) {}   // 3.36.4:用特效庫的序列圖(只改長相)
  },
  tJudgement(G) {
    const t = arcFattest(G);
    if (!t) return;
    const amt = Math.max(5, t.hp * (t.boss ? 0.075 : 0.15));
    G.bolt(t.x, t.z - 5, t.x, t.z, 0xfff2a0);
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_thunder_strike', t.x, 1.6, t.z, { size: (t.r || 0.5) * 2 + 3, life: 1, color: 0xfff4c0 }); } catch (_) {}   // 3.35.30:用 00GameDevs 錄成的看板圖(只改長相)
    G.damage(t, amt, { elem: 'true', src: 'card', card: 'judgement', noCrit: true });
    G.shock(t.x, t.z, 1.2, 0xfff2a0);
  },
  tWorld(G) {
    G.bulletTime(1.5, 1);
    G.shock(G.p.x, G.p.z, 9, 0xffffff);
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_arcane_matrix', G.p.x, 0.4, G.p.z, { size: 9, life: 1.5, color: 0xffffff }); } catch (_) {}   // 3.35.30:用 00GameDevs 錄成的看板圖(只改長相)
    ArcUI.toast('世界:時間停止');
  },

  /* 塔羅組合 */
  tcScepter(G, c) {
    const el = G.pick(ARC_TRI_ELEM);
    const pt = arcAhead(G, c.aim, 1.4);
    G.aoe(pt.x, pt.z, 3.4, 40, { elem: el, card: 'tScepter', color: ARC_ELEM_COLOR[el],
      onHit: e => G.knock(e, Math.atan2(e.x - pt.x, e.z - pt.z), 3) });
    G.later.push({ t: 0.12, fn: () => G.shock(pt.x, pt.z, 4.2, ARC_ELEM_COLOR[el]) });
    G.shake = 0.25;
  },
  tcGarden(G) {
    G.aoe(G.p.x, G.p.z, 3.6, 5, { elem: 'holy', card: 'tGarden', color: 0xb0f080, onHit: e => G.status(e, 'stun', 2) });
    /* 3.35.23:定身用 00GameDevs 的金鏈驟雨,鎖鏈落在你身邊(看板圖,只改長相) */
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_golden_chain_rain', G.p.x, 1.2, G.p.z, { size: 5.4, life: 2.2 }); } catch (_) {}
    for (let i = 0; i < 3; i++) {
      const a = i / 3 * Math.PI * 2 + G.rand();
      G.dropHeart(G.p.x + Math.sin(a) * 1.4, G.p.z + Math.cos(a) * 1.4);
    }
  },
  tcGenesis(G) {
    /* 12/21:6 秒內每張牌都擲最多段(03b-combat.js tarotRoll 看 genesis);原本是打出的牌立刻補回 */
    G.buff('genesis', 6, { speed: 0.2, icon: '✶' });
    G.shock(G.p.x, G.p.z, 3, 0xf2c85a);
  },
  tcIron(G, c) {
    G.p.invuln = Math.max(G.p.invuln, 0.7);
    G.dash(c.aim, 7, 28, { dmg: 60, card: 'tIron', elem: 'phys', trail: (x, z) => G.puff(x, z, 0xd0d0e0, 0.9) });
    G.shake = 0.2;
  },
  tcHidden(G) {
    G.p.stealth = 2;
    G.buff('hidden', 2, { icon: 'IX', end: () => { ArcCombat.tarotBreak = true; ArcUI.dmgNum(G.p.x, G.p.z, '下一招最多段', false, 'holy', 'info'); } });
    G.puff(G.p.x, G.p.z, 0x8070c0, 2);
  },
  tcKarma(G) {
    G.aoe(G.p.x, G.p.z, 6, 120, { elem: 'holy', card: 'tKarma', color: 0xff8a7a });
    G.enemies.forEach(e => { if (!e.boss && e.hp > 0) G.status(e, 'turn', 3); });
    G.buff('karma', 5, { icon: '⚖' });
    G.shake = 0.35;
  },
  tcReaper(G, c) {
    G.arcFx(G.p.x, G.p.z, c.aim, 3.8, 0xc04080, 2.8);
    arcInFan(G, G.p.x, G.p.z, c.aim, 3.8, 2.8).forEach(e => {
      G.damage(e, 50, { elem: 'dark', src: 'card', card: 'tReaper' });
      if (e.hp <= 0) G.heal(20);
    });
    G.shake = 0.2;
  },
  tcBalance(G) {
    G.addShield(10);
    G.aoe(G.p.x, G.p.z, 3.2, 60, { elem: 'thunder', card: 'tBalance', color: ARC_ELEM_COLOR.thunder });
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2;
      G.bolt(G.p.x, G.p.z, G.p.x + Math.sin(a) * 3, G.p.z + Math.cos(a) * 3, ARC_ELEM_COLOR.thunder);
    }
    G.shake = 0.25;
  },
  tcBabel(G) {
    G.p.invuln = Math.max(G.p.invuln, 2);
    G.buff('babel', 1.2, { root: true, icon: '🗼' });
    G.enemies.slice().forEach(e => { if (e.spawn <= 0) G.damage(e, 150, { elem: 'dark', src: 'card', card: 'tBabel' }); });
    G.shock(G.p.x, G.p.z, 10, 0x6020a0);
    G.later.push({ t: 0.15, fn: () => G.shock(G.p.x, G.p.z, 7, 0xa040ff) });
    G.shake = 0.45;
  },
  tcEclipse(G) {
    G.buff('moon', 4, { miss: true, icon: '☾' });
    G.zone({ follow: true, x: G.p.x, z: G.p.z, r: 4.5, life: 4, tick: 0.5, color: 0xff7a3a, spin: 1,
      onEnemy: e => G.damage(e, 15, { elem: 'fire', src: 'card', card: 'tEclipse' }) });
  },
  tcStarJudge(G, c) {
    const pt = arcTargetPoint(G, c.aim, 4);
    const m = G.ringMark(pt.x, pt.z, 2.8, 0x7fd8ff, 0.5);
    /* 3.35.23:巨型流星用 00GameDevs 的流星墜擊,染成星光藍白,砸下來的那一下對上 0.5 秒的傷害(看板圖,只改長相) */
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_meteor_strike', pt.x, 0.5, pt.z, { size: 7.4, life: 2.2, from: 0.3, color: 0xc8ecff }); } catch (_) {}
    G.later.push({ t: 0.5, fn: () => {
      G.removeMesh(m);
      G.aoe(pt.x, pt.z, 2.8, 85, { elem: 'holy', card: 'tStarJudge', color: 0x7fd8ff });
      G.puff(pt.x, pt.z, 0xffffff, 3.5);
      const t = arcFattest(G);
      if (t) G.damage(t, t.maxHp * 0.1, { elem: 'true', src: 'card', card: 'tStarJudge', noCrit: true });
      G.shake = 0.3;
    } });
  },
  tcSupernova(G) {
    G.bulletTime(1.5, 1);
    const glow = G.orbitAdd({ rad: 0, speed: 0, life: 1.5, color: 0xfff0b0, size: 3, group: 'nova' });
    G.later.push({ t: 1.5, fn: () => {
      glow.dead = true;
      G.enemies.slice().forEach(e => { if (e.spawn <= 0) G.damage(e, 250, { elem: 'holy', src: 'card', card: 'tSupernova' }); });
      G.clearEnemyBullets(G.p.x, G.p.z, 99);
      G.shock(G.p.x, G.p.z, 12, 0xfff0b0);
      G.shake = 0.5;
    } });
  },

  /* v2.9.6 補的塔羅組合技與大招 */
  tcRevelation(G, c) {
    ArcFx.blink(G, c);
    G.buff('revelation', 3, { speed: 0.3, icon: '0' });
    G.p.pierceN = 3;
    G.buff('priestess', 20, { icon: 'II', end: () => { G.p.pierceN = 0; } });
  },
  tcCrown(G) {
    G.addShield(30);
    G.aoe(G.p.x, G.p.z, 5, 90, { elem: 'holy', card: 'tCrown', color: 0xffe070, onHit: e => G.status(e, 'stun', 2) });
    for (let i = 0; i < 2; i++) {
      const a = i * Math.PI + G.rand();
      G.later.push({ t: 0.3, fn: () => G.dropHeart(G.p.x + Math.sin(a) * 1.5, G.p.z + Math.cos(a) * 1.5) });
    }
    G.shake = 0.35;
  },
  tcVow(G, c) {
    G.arcFx(G.p.x, G.p.z, c.aim, 4.2, 0xff9ac8, 2);
    arcInFan(G, G.p.x, G.p.z, c.aim, 4.2, 2).forEach(e => {
      G.damage(e, 30, { elem: 'holy', src: 'card', card: 'tVow' });
      if (e.hp > 0 && !e.boss) G.status(e, 'turn', 3);
    });
  },
  tcReverse(G) {
    ArcCombat.tarotBreak = true;
    G.p.stealth = 2;
    G.buff('reverseHide', 2, { icon: 'IX' });
    G.aoe(G.p.x, G.p.z, 3.4, 60, { elem: 'holy', card: 'tReverse', color: 0xffd060 });
    G.buff('reverse', 6, { atk: 0.6, icon: 'X' });
    G.shake = 0.3;
  },
  tcGallows(G) {
    G.buff('hanged', 1, { dr: 0.8, root: true, icon: 'XII' });
    G.later.push({ t: 1, fn: () => {
      for (let k = 0; k < 4; k++) G.arcFx(G.p.x, G.p.z, k * Math.PI / 2, 3.5, 0xb0a0ff, 1.7);
      G.aoe(G.p.x, G.p.z, 3.5, 55, { elem: 'dark', card: 'tGallows',
        onHit: e => { if (!e.boss && e.hp < e.maxHp * 0.2) G.damage(e, e.hp + 99, { elem: 'true', src: 'card', card: 'tGallows', noCrit: true }); } });
      G.shake = 0.2;
    } });
  },
  tcDoom(G) {
    G.bulletTime(1.5, 1);
    G.shock(G.p.x, G.p.z, 9, 0x8090d0);
    G.later.push({ t: 1.5, fn: () => {
      G.enemies.slice().forEach(e => {
        if (e.spawn > 0) return;
        G.damage(e, Math.max(5, e.hp * (e.boss ? 0.15 : 0.3)), { elem: 'true', src: 'card', card: 'tDoom', noCrit: true });
        if (e.hp > 0) G.damage(e, 60, { elem: 'dark', src: 'card', card: 'tDoom' });
      });
      G.shock(G.p.x, G.p.z, 12, 0xfff2a0);
      G.shake = 0.45;
    } });
  },

  /* ═════════ 易經卜卦 ═════════ */
  iQian(G, c) {
    G.shoot({ ang: c.aim, dmg: 20, elem: 'phys', color: 0xf0d27a, speed: 15, life: 0.45, size: 1.3, r: 0.6, glyph: '☰', card: 'qian',
      onHit: e => G.knock(e, c.aim, 1) });
  },
  iKun(G, c) {
    const pt = arcAhead(G, c.aim, 1.6);
    G.decoy(50, 4, pt);
    G.spikeFx(pt.x, pt.z, 0xc8a050);
  },
  iLi(G, c) {
    const pt = arcTargetPoint(G, c.aim, 3.5);
    const m = G.ringMark(pt.x, pt.z, 1.2, ARC_ELEM_COLOR.fire, 0.25);
    /* 3.35.18:火印上噴出 00GameDevs 的獄炎火柱,噴起來的那一下對上 0.25 秒的傷害(看板圖,只改長相) */
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_hellfire_pillar', pt.x, 1.4, pt.z, { size: 4.2, life: 1.6, from: 0.4 }); } catch (_) {}
    /* 3.35.6:特效庫為這招畫的離卦火印,0.25 秒預警後在同一處炸開(只改長相) */
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('li_fire_seal', pt.x, 0.08, pt.z, { size: 3, flat: true, add: true, life: 0.8, from: 0.1 }); } catch (_) {}
    G.later.push({ t: 0.25, fn: () => {
      G.removeMesh(m);
      G.aoe(pt.x, pt.z, 1.2, 24, { elem: 'fire', card: 'li', color: ARC_ELEM_COLOR.fire });
      G.puff(pt.x, pt.z, ARC_ELEM_COLOR.fire, 2);
      const core = G.ownedRelic('liCore');
      if (core) { ArcRelicFx.liCore.ember(G, core, pt); G.relicFired('liCore'); }
    } });
  },
  /* 坎(12/18):打到的那隻怪身上每有 1 陰(含這一爻),水鞭多 4 點 */
  iKan(G, c) {
    G.shoot({ ang: c.aim, dmg: 12, elem: 'water', color: ARC_ELEM_COLOR.water, speed: 18, life: 0.4, size: 1.2, r: 0.55,
      pierce: 99, glyph: '☵', card: 'kan', onHit: e => {
        const yin = e.hex && G.time < e.hex.until ? e.hex.yin : 0;
        if (yin && e.hp > 0) G.damage(e, 4 * yin, { elem: 'water', src: 'card', card: 'kan' });
        if ((c._kf = (c._kf || 0) + 1) <= 3) try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_tidal_surge', e.x, 0.5, e.z, { size: 2.8, life: 0.8 }); } catch (_) {}   // 3.35.34:用 00GameDevs 錄成的看板圖(只改長相)
        if (e.hp > 0) G.knock(e, c.aim, 3);
      } });
  },
  iZhen(G, c) {
    G.dash(c.aim, 3.5, 20, { dmg: 18, elem: 'thunder', card: 'zhen', trail: (x, z) => G.puff(x, z, ARC_ELEM_COLOR.thunder, 0.7) });
  },
  /* 巽(12/15):旋風期間所有怪的卦象倒數停住;12/18:旋風碰到的怪記一陰 */
  iXun(G) {
    const cx = G._cx;
    ArcCombat.hexPause = G.time + 3;
    G.buff('xun', 3, { icon: '☴', tick: () => G.clearEnemyBullets(G.p.x, G.p.z, 1.7) });
    /* 3.19.2:小旋風不再黏在身上,改成繞著你 1.8 格外轉;掃到的怪記一陰並推開 */
    let ang = G.rand() * Math.PI * 2;
    const xz = G.zone({ x: G.p.x + Math.sin(ang) * 1.8, z: G.p.z + Math.cos(ang) * 1.8, r: 1.2, life: 3, tick: 0.25, color: ARC_ELEM_COLOR.wind, spin: 4, xunSwirl: true, hint: ['o', 1.8, 1.4],
      anim: (z, dt) => { ang += 3.2 * dt; z.x = G.p.x + Math.sin(ang) * 1.8; z.z = G.p.z + Math.cos(ang) * 1.8; z.mesh.position.set(z.x, 0.05, z.z); },
      onEnemy: e => { ArcCombat.touchYao(G, e, cx); if (e.hp > 0 && G.enemies.includes(e)) G.knockStun(e, 1.2); } });
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_wind_vortex', xz.x, 0.6, xz.z, { size: 2.6, life: 3, color: 0xd8fff0, track: () => (xz && xz.life > 0 ? { x: xz.x, z: xz.z } : null) }); } catch (_) {}   // 3.35.31:用 00GameDevs 錄成的看板圖(只改長相)
  },
  /* 艮:重力石;12/18:被壓住的怪記一陽 */
  iGen(G, c) {
    const cx = G._cx;
    const pt = arcTargetPoint(G, c.aim, 3.5);
    G.zone({ x: pt.x, z: pt.z, r: 2.2, life: 2.5, tick: 0.25, color: 0xb0a080, spin: -1, field: true,
      onEnemy: e => { G.status(e, 'slow', 0.4, 0.8); ArcCombat.touchYao(G, e, cx); } });
    /* 3.35.3:地上鋪一張特效庫為這招畫的重力井(循環,只改長相;低畫質不載) */
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gravity_well', pt.x, 0.08, pt.z, { size: 4.8, flat: true, add: true, loop: true, life: 2.5, alpha: 0.85 }); } catch (_) {}
  },
  iDui(G, c) {
    const pt = arcTargetPoint(G, c.aim, 3);
    G.zone({ x: pt.x, z: pt.z, r: 1.9, life: 4, tick: 1, color: ARC_ELEM_COLOR.poison, field: true,
      onEnemy: e => G.damage(e, 6, { elem: 'poison', src: 'card', card: 'dui' }) });
  },
  /* 太極:回血加護盾;12/18:身邊 3 格內的怪各記一陰一陽 */
  iTaiji(G) {
    G.heal(6);
    G.addShield(6);
    /* 3.35.16:身上綻開 00GameDevs 的生機光綻,跟著你走(看板圖,只改長相) */
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_revival_bloom', G.p.x, 0.6, G.p.z, { size: 2.6, life: 2.2, track: () => ({ x: G.p.x, z: G.p.z }) }); } catch (_) {}
    G.shock(G.p.x, G.p.z, 3, 0xe8e8f0);
    const cx = G._cx;
    G.enemies.slice().forEach(e => {
      if (e.spawn <= 0 && e.hp > 0 && Math.hypot(e.x - G.p.x, e.z - G.p.z) <= 3 + e.r) ArcCombat.touchYao(G, e, cx);
    });
  },

  /* 易經組合 */
  icSplit(G, c) {
    for (let i = 0; i < 7; i++) {
      const a = c.aim - 0.5 + i / 6;
      G.shoot({ ang: a, dmg: 9, elem: 'phys', color: 0xd8b070, speed: 15, life: 0.5, size: 0.6, card: 'iSplit' });
    }
    G.shake = 0.15;
  },
  icShift(G, c) {
    const pt = arcAhead(G, c.aim, 2.5);
    /* 3.35.25:太極吸怪時地上轉 00GameDevs 的符文法陣,1.2 秒收束砸下時冒震波(看板圖,只改長相) */
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) { ArcVfx.sheetFx('gd_arcane_matrix', pt.x, 0.4, pt.z, { size: 6.4, life: 1.3, color: 0xfff4d8 }); ArcVfx.sheetFx('gd_rainbow_black_hole', pt.x, 1, pt.z, { size: 4.4, life: 1.3, from: 0.15 }); } } catch (_) {}   // 3.36.2:中心加 00GameDevs 的彩虹黑洞(只改長相)
    G.zone({ x: pt.x, z: pt.z, r: 3, life: 1.2, tick: 0.05, color: 0xf0f0f0, spin: 5,
      onTick: () => arcPull(G, pt.x, pt.z, 8, 0.45),
      end: () => {
        G.aoe(pt.x, pt.z, 3, 95, { elem: 'phys', card: 'iShift', color: 0xf0d27a, onHit: e => G.status(e, 'stun', 1) });
        G.shake = 0.4;
        try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_shockwave', pt.x, 0.5, pt.z, { size: 6.4, life: 1.2 }); } catch (_) {}
      } });
  },
  icSteam(G, c) {
    const pt = arcTargetPoint(G, c.aim, 3);
    G.aoe(pt.x, pt.z, 2.6, 35, { elem: 'fire', card: 'iSteam', color: 0xffffff });
    /* 3.35.20:水火爆炸用 00GameDevs 的白熱炎爆,之後冒 00GameDevs 的煙團(看板圖,只改長相) */
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) { ArcVfx.sheetFx('gd_fire_explosion', pt.x, 0.8, pt.z, { size: 4.4, life: 1.2 });
      ArcVfx.sheetFx('gd_steam_jet', pt.x, 1, pt.z, { size: 4.6, life: 1.8 }); ArcVfx.sheetFx('gd_smoke_puff', pt.x, 0.9, pt.z, { size: 5.5, life: 3, alpha: 0.6, color: 0xeef4ff }); } } catch (_) {}   // 3.35.39 加 00GameDevs 的蒸氣噴發
    G.zone({ x: pt.x, z: pt.z, r: 2.6, life: 3, tick: 1, color: 0xe0f0ff, field: true,
      onEnemy: e => G.damage(e, 5, { elem: 'water', src: 'card', card: 'iSteam' }),
      onTick: z => { for (let i = 0; i < 4; i++) G.puff(z.x + (G.rand() - 0.5) * 4, z.z + (G.rand() - 0.5) * 4, 0xffffff, 0.8); } });
  },
  icDual(G, c) {
    const pt = arcTargetPoint(G, c.aim, 4);
    G.zone({ x: pt.x, z: pt.z, r: 4.5, life: 4, tick: 0.5, color: 0xff9a7a, spin: 1.2, field: true,
      onEnemy: (e, z) => G.damage(e, 16, { elem: (z.n = (z.n || 0) + 1) % 2 ? 'fire' : 'ice', src: 'card', card: 'iDual' }),
      onTick: z => {
        G.puff(z.x + (G.rand() - 0.5) * 7, z.z + (G.rand() - 0.5) * 7, ARC_ELEM_COLOR.ice, 0.8);
        G.puff(z.x + (G.rand() - 0.5) * 7, z.z + (G.rand() - 0.5) * 7, ARC_ELEM_COLOR.fire, 0.8);
      } });
    G.shake = 0.25;
  },
  icRush(G, c) {
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('dash_afterimage_trail', G.p.x, 0.8, G.p.z, { size: 4.2, life: 0.6, color: 0xb8f0ff, rot: Math.atan2(-Math.cos(c.aim) * 0.85, Math.sin(c.aim)) }); } catch (_) {}   // 3.36.13:易經、占星組合技用特效庫看板圖(只改長相)
    G.later.push({ t: 0.32, fn: () => { try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_lightning_fire_tornado', G.p.x, 1, G.p.z, { size: 3.6, life: 0.9, color: 0xc0f0ff }); } catch (_) {} } });
    G.dash(c.aim, 7, 24, { dmg: 40, elem: 'thunder', card: 'iRush', trail: (x, z) => G.puff(x, z, ARC_ELEM_COLOR.wind, 0.9) });
    G.shake = 0.15;
  },
  icThunder(G, c) {
    const pt = arcTargetPoint(G, c.aim, 4);
    G.zone({ x: pt.x, z: pt.z, r: 3.4, life: 3.5, tick: 0.5, color: ARC_ELEM_COLOR.thunder, spin: 6, field: true,
      onEnemy: e => { G.damage(e, 15, { elem: 'thunder', src: 'card', card: 'iThunder' }); G.status(e, 'stun', 0.55); },
      onTick: z => {
        arcPull(G, z.x, z.z, 6, 0.4);
        const t = G.nearest(z.x, z.z, 3.4);
        if (t) G.bolt(t.x, t.z - 5, t.x, t.z, ARC_ELEM_COLOR.thunder);
      } });
    G.shake = 0.3;
    /* 3.35.19:通天龍捲換上 00GameDevs 的捲葉風旋,疊一層符環渦流(看板圖,只改長相) */
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) { ArcVfx.sheetFx('gd_wind_vortex', pt.x, 1.6, pt.z, { size: 6, life: 3.5, color: 0xd8ecff });
      ArcVfx.sheetFx('gd_energy_vortex', pt.x, 0.6, pt.z, { size: 5, add: true, life: 3.5, alpha: 0.7 }); } } catch (_) {}
  },
  icGravity(G, c) {
    const pt = arcTargetPoint(G, c.aim, 3.5);
    G.zone({ x: pt.x, z: pt.z, r: 2.6, life: 4, tick: 0.5, color: 0x9be060, spin: -1, field: true,
      onEnemy: e => { G.status(e, 'slow', 0.6, 0.8); G.damage(e, 8, { elem: 'poison', src: 'card', card: 'iGravity' }); } });
    /* 3.35.15:地上開一個特效庫為這招畫的重力透鏡,方格被往中心拉彎(循環,只改長相) */
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gravity_lens', pt.x, 0.08, pt.z, { size: 5.6, flat: true, add: true, loop: true, life: 4 }); } catch (_) {}
  },
  icSwamp(G) {
    let sw = 0;
    G.enemies.slice().forEach(e => {
      if (e.spawn > 0) return;
      if (sw++ < 8) try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_venom_pool', e.x, 0.3, e.z, { size: (e.r || 0.5) * 2 + 2.4, life: 3, color: 0xc8e070 }); } catch (_) {}   // 3.36.13:易經、占星組合技用特效庫看板圖(只改長相)
      G.damage(e, 140, { elem: 'poison', src: 'card', card: 'iSwamp' });
      if (e.hp > 0) G.status(e, 'stun', 4);
      G.puff(e.x, e.z, 0x6a8a30, 1.4);
    });
    G.zone({ x: 0, z: 0, r: Math.max(G.W, G.H), life: 4, tick: 9, color: 0x6a8a30 });
    G.shake = 0.4;
  },
  icTwo(G) {
    const dmg = 10;
    for (let k = 0; k < 2; k++) {
      const o = G.orbitAdd({ rad: 1.6, speed: 3.2, phase: k * Math.PI, life: 5, color: k ? 0x222230 : 0xffffff, size: 0.9, group: 'twofish', path: 'seek', knock: 1.2 });
      o.onTouch = e => G.damage(e, dmg, { elem: 'holy', src: 'card', card: 'iTwo' });
      try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_energy_vortex', o.x, 0.9, o.z, { size: 1.8, loop: true, life: o.life, color: k ? 0x6a6ab0 : 0xffffff, track: () => (G.orbit.indexOf(o) >= 0 ? { x: o.x, z: o.z } : null) }); } catch (_) {}   // 3.36.15:大招用特效庫看板圖(只改長相)
    }
  },

  /* v2.9.6 補的重卦(兩卦疊成六十四卦) */
  icDayou(G, c) {
    const pt = arcTargetPoint(G, c.aim, 4);
    const m = G.ringMark(pt.x, pt.z, 3, ARC_ELEM_COLOR.fire, 0.3);
    /* 3.35.24:天火用 00GameDevs 的獄炎火柱,噴起來的那一下對上 0.3 秒的傷害(看板圖,只改長相) */
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_hellfire_pillar', pt.x, 1.6, pt.z, { size: 5.6, life: 1.5, from: 0.35 }); } catch (_) {}
    G.later.push({ t: 0.3, fn: () => {
      G.removeMesh(m);
      G.aoe(pt.x, pt.z, 3, 40, { elem: 'fire', card: 'iDayou', color: ARC_ELEM_COLOR.fire,
        onHit: e => G.knock(e, Math.atan2(e.x - pt.x, e.z - pt.z), 2.5) });
      G.shake = 0.2;
    } });
  },
  icShi(G, c) {
    const pt = arcAhead(G, c.aim, 1.4);
    G.decoy(60, 4, pt);
    G.spikeFx(pt.x, pt.z, 0xc8a050);
    [-0.3, 0, 0.3].forEach(d => G.shoot({ ang: c.aim + d, dmg: 14, elem: 'water', color: ARC_ELEM_COLOR.water, speed: 17,
      life: 0.5, size: 0.9, pierce: 99, glyph: '☵', card: 'iShi', onHit: e => G.knock(e, c.aim + d, 2) }));
  },
  icFeng(G, c) {
    const sx = G.p.x, sz = G.p.z, a = c.aim;
    G.dash(a, 4.5, 22, { dmg: 24, elem: 'thunder', card: 'iFeng', trail: (x, z) => G.puff(x, z, ARC_ELEM_COLOR.fire, 0.8) });
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_lightning_fire_tornado', sx + Math.sin(a) * 4.5, 1.2, sz + Math.cos(a) * 4.5, { size: 3.8, life: 1.6, from: 0.1 }); } catch (_) {}   // 3.35.38:用 00GameDevs 錄成的看板圖(只改長相)
    const m = G.lineMark(sx, sz, a, 4.5, 1.2, ARC_ELEM_COLOR.fire, 2.2);
    /* 3.35.25:突進留下的火路用 00GameDevs 的竄焰,沿路三團(看板圖,只改長相) */
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) [1, 2.4, 3.8].forEach((d, i) => ArcVfx.sheetFx('gd_flame_surge', sx + Math.sin(a) * d, 0.8, sz + Math.cos(a) * d, { size: 2.6, life: 1.4, from: i * 0.08 })); } catch (_) {}
    G.zone({ x: sx, z: sz, r: 0.01, life: 2.2, tick: 0.5, color: ARC_ELEM_COLOR.fire,
      onTick: () => arcInLine(G, sx, sz, a, 4.5, 1.2).forEach(e => G.damage(e, 5, { elem: 'fire', src: 'card', card: 'iFeng', noCrit: true })),
      end: () => G.removeMesh(m) });
  },
  icJing(G) {
    G.buff('jing', 4, { icon: '䷯', tick: () => G.clearEnemyBullets(G.p.x, G.p.z, 1.9) });
    /* 3.35.26:井水湧動時腳下鋪 00GameDevs 的霜域,染成井水藍,跟著你走 4 秒(看板圖,只改長相) */
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_frost_field', G.p.x, 0.3, G.p.z, { size: 5.6, life: 4, color: 0x9fd8ff, track: () => ({ x: G.p.x, z: G.p.z }) }); } catch (_) {}
    /* 3.19.2:改成每秒從身邊推出一圈水波(0.8 → 3.4 格),水波經過的怪 6 點並推開 */
    const wave = { r: 0.8, hit: new Set() };
    G.zone({ follow: true, x: G.p.x, z: G.p.z, r: 0.8, life: 4, tick: 0.05, color: ARC_ELEM_COLOR.water, spin: 4, jingWave: true, hint: ['o', 2.1, 1.6],
      anim: (z, dt) => {
        const k = z.r0 / 0.8;                    // 範圍加成照比例放大
        wave.r += 2.6 * k * dt;
        if (wave.r > 3.4 * k) { wave.r = 0.8 * k; wave.hit = new Set(); }
        z.r = wave.r; z.mesh.scale.setScalar(z.r * 2);
      },
      onTick: z => G.enemies.slice().forEach(e => {
        if (e.spawn > 0 || e.hp <= 0 || wave.hit.has(e) || Math.abs(Math.hypot(e.x - z.x, e.z - z.z) - wave.r) > e.r + 0.35) return;
        wave.hit.add(e);
        G.damage(e, 6, { elem: 'water', src: 'card', card: 'iJing' });
        if (e.hp > 0 && G.enemies.includes(e)) G.knockStun(e, 1.2);
      }) });
  },
  icDaxu(G, c) {
    const pt = arcTargetPoint(G, c.aim, 3.5);
    G.aoe(pt.x, pt.z, 1.8, 30, { elem: 'phys', card: 'iDaxu', color: 0xf0d27a });
    G.spikeFx(pt.x, pt.z, 0xb0a080);
    G.zone({ x: pt.x, z: pt.z, r: 2.4, life: 3, tick: 0.25, color: 0xb0a080, spin: -1.2, field: true,
      onEnemy: e => G.status(e, 'slow', 0.4, 0.8) });
    G.shake = 0.15;
  },
  icDaguo(G, c) {
    const a = c.aim, start = arcAhead(G, a, 1.5);
    const dz = G.zone({ x: start.x, z: start.z, r: 1.8, life: 3, tick: 0.5, color: ARC_ELEM_COLOR.poison, spin: 5, field: true,
      anim: (z, dt) => {
        const nx = z.x + Math.sin(a) * 2.4 * dt, nz = z.z + Math.cos(a) * 2.4 * dt;
        if (G.blocked(nx, nz, 0.5)) return;
        z.x = nx; z.z = nz;
        z.mesh.position.set(z.x, 0.05, z.z);
      },
      onEnemy: e => G.damage(e, 6, { elem: 'poison', src: 'card', card: 'iDaguo' }),
      onTick: z => arcPull(G, z.x, z.z, 3, 0.4) });
    /* 3.35.20:毒旋風換上 00GameDevs 的飛砂風旋,染成毒綠,跟著旋風往前走(看板圖,只改長相) */
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx && dz) ArcVfx.sheetFx('gd_dust_devil', start.x, 1.2, start.z, { size: 4.2, life: 3, color: 0xb8f080,
      track: () => (dz.life > 0 ? { x: dz.x, z: dz.z } : null) }); } catch (_) {}
  },
  icLiangyi(G) {
    const x = G.p.x, z = G.p.z, R = 4;
    G.aoe(x, z, R, 40, { elem: 'holy', card: 'iLiangyi', color: 0xf0f0f0 });
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('holy_burst', x, 0.8, z, { size: 8, life: 0.9 }); } catch (_) {}   // 3.36.13:易經、占星組合技用特效庫看板圖(只改長相)
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_magic_barrier', x, 0.5, z, { size: 8.4, loop: true, life: 6, alpha: 0.55, color: 0xf4f4ff }); } catch (_) {}
    G.zone({ x, z, r: R, life: 6, tick: 1, color: 0xe8e8f0, spin: 0.8, field: true,
      onEnemy: e => G.damage(e, 15, { elem: 'holy', src: 'card', card: 'iLiangyi' }),
      onTick: zz => { if (Math.hypot(G.p.x - zz.x, G.p.z - zz.z) < zz.r) G.heal(3); } });
    G.shake = 0.3;
  },
  icTaishan(G, c) {
    const pt = arcTargetPoint(G, c.aim, 4);
    const m = G.ringMark(pt.x, pt.z, 4, 0xc8a050, 0.5);
    G.later.push({ t: 0.5, fn: () => {
      G.removeMesh(m);
      G.aoe(pt.x, pt.z, 4, 120, { elem: 'phys', card: 'iTaishan', color: 0xd8b070, onHit: e => G.status(e, 'stun', 2) });
      try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('emperor_slam', pt.x, 0.08, pt.z, { size: 8.6, flat: true, add: true, life: 1, color: 0xffe0b0 }); } catch (_) {}   // 3.36.13:易經、占星組合技用特效庫看板圖(只改長相)
      try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_shockwave', pt.x, 0.5, pt.z, { size: 8.4, life: 0.9 }); } catch (_) {}
      for (let i = 0; i < 8; i++) {
        const k = i / 8 * Math.PI * 2;
        G.spikeFx(pt.x + Math.sin(k) * 3, pt.z + Math.cos(k) * 3, 0xb09060);
      }
      G.shake = 0.5;
    } });
  },
  icFengyu(G) {
    G.zone({ x: 0, z: 0, r: Math.max(G.W, G.H) * 1.2, life: 5, tick: 1, color: ARC_ELEM_COLOR.water, spin: 0.4,
      onEnemy: e => {
        G.damage(e, 14, { elem: 'water', src: 'card', card: 'iFengyu' });
        G.status(e, 'wet', 1.2, 0.3);
        G.status(e, 'slow', 1.2, 0.4);
      },
      onTick: () => { for (let i = 0; i < 5; i++) G.puff((G.rand() * 2 - 1) * G.W, (G.rand() * 2 - 1) * G.H, ARC_ELEM_COLOR.water, 1); } });
    G.buff('fengyu', 5, { icon: '☴', tick: () => G.clearEnemyBullets(G.p.x, G.p.z, 1.9) });
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('storm_vortex', G.p.x, 0.7, G.p.z, { size: 4, loop: true, life: 5, alpha: 0.85, track: () => ({ x: G.p.x, z: G.p.z }) }); } catch (_) {}   // 3.36.13:易經、占星組合技用特效庫看板圖(只改長相)
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('rain_circle', G.p.x, 0.2, G.p.z, { size: 11, loop: true, life: 5, alpha: 0.7, track: () => ({ x: G.p.x, z: G.p.z }) }); } catch (_) {}
    G.zone({ follow: true, x: G.p.x, z: G.p.z, r: 1.9, life: 5, tick: 9, color: ARC_ELEM_COLOR.wind, spin: 5 });
    G.shake = 0.35;
  },

  /* ═════════ 西洋占星 ═════════ */
  aFire(G, c, big) {
    const sign = c.def.sign;
    const k = big ? 2 : 1;
    const pt = sign === 'leo' ? { x: G.p.x, z: G.p.z }
      : sign === 'sagittarius' ? arcTargetPoint(G, c.aim, 5.5) : arcTargetPoint(G, c.aim, 2.8);
    const r = (sign === 'leo' ? 2.4 : 1.7) * Math.sqrt(k);
    if (sign === 'aries') G.aoe(pt.x, pt.z, r, 10, { elem: 'fire', card: 'aries', color: ARC_ELEM_COLOR.fire,
      onHit: e => G.knock(e, Math.atan2(e.x - G.p.x, e.z - G.p.z), 2) });
    /* 獅子(12/15):熱度額外 +15(出牌本身的熱度另外算) */
    if (sign === 'leo' && !big && G.time >= ArcCombat.heatLock) {
      ArcCombat.heat = Math.min(100, ArcCombat.heat + 15);
      ArcUI.dmgNum(G.p.x, G.p.z, '熱度 +15', false, 'fire', 'info');
    }
    /* 獅子:出手時身邊爆出一圈火環,把貼身的怪推開 */
    if (sign === 'leo') G.enemies.forEach(e => {
      if (e.spawn <= 0 && Math.hypot(e.x - G.p.x, e.z - G.p.z) < r + e.r) G.knock(e, Math.atan2(e.x - G.p.x, e.z - G.p.z), 1.5);
    });
    if (sign === 'sagittarius') gdTrail(G, G.shoot({ ang: c.aim, dmg: 10, elem: 'fire', color: ARC_ELEM_COLOR.fire, homing: true, size: 0.7, card: 'sagittarius' }), 'gd_plasma_bolt', 2, 0xffa060);   // 3.36.16:子彈本體跟著特效庫的飛彈(只改長相)
    /* 3.35.21:射手的火雨用 00GameDevs 的星穹箭雨、獅子的火環用捲焰風旋、牡羊用白熱炎爆(看板圖,只改長相) */
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) {
      if (sign === 'sagittarius') ArcVfx.sheetFx('gd_celestial_arrow_rain', pt.x, 0.8, pt.z, { size: 4.6 * Math.sqrt(k), life: 2.4, color: 0xffc8a0 });
      else if (sign === 'leo') ArcVfx.sheetFx('gd_fire_vortex', pt.x, 1, pt.z, { size: 4.8 * Math.sqrt(k), life: 1.6, track: () => ({ x: G.p.x, z: G.p.z }) });
      else if (sign === 'aries') ArcVfx.sheetFx('gd_fire_explosion', pt.x, 0.8, pt.z, { size: 3.4 * Math.sqrt(k), life: 1.2 });
    } } catch (_) {}
    G.zone({ x: pt.x, z: pt.z, r, life: big ? 7 : 3, tick: 1, color: ARC_ELEM_COLOR.fire, field: true,
      onEnemy: e => G.damage(e, 8, { elem: 'fire', src: 'card', card: c.def.id || 'aFire' }),
      onTick: z => G.puff(z.x + (G.rand() - 0.5) * z.r, z.z + (G.rand() - 0.5) * z.r, ARC_ELEM_COLOR.fire, 0.8) });
  },
  aWater(G, c, big) {
    const sign = c.def.sign;
    const R = big ? 99 : 5;
    /* 天蠍:不是一圈水波,而是毒針螫最近的 3 隻怪 */
    const stung = sign === 'scorpio' ? new Set(G.enemies.filter(e => e.spawn <= 0 && Math.hypot(e.x - G.p.x, e.z - G.p.z) <= R)
      .sort((a, b) => Math.hypot(a.x - G.p.x, a.z - G.p.z) - Math.hypot(b.x - G.p.x, b.z - G.p.z)).slice(0, 3)) : null;
    G.enemies.forEach(e => {
      if (e.spawn > 0 || Math.hypot(e.x - G.p.x, e.z - G.p.z) > R) return;
      if (stung && !stung.has(e)) return;
      if (stung) e._sting = G.time;
      G.status(e, 'wet', big ? 8 : 5, 0.3);
      if (big) G.status(e, 'slow', 8, 0.3);
      if (sign === 'scorpio') G.zone({ x: e.x, z: e.z, r: 0.01, life: 3, tick: 1,
        onTick: () => { if (e.hp > 0) G.damage(e, 4, { elem: 'poison', src: 'card', card: 'scorpio', noCrit: true }); } });
    });
    if (sign === 'cancer') G.addShield(4);
    if (sign === 'pisces') G.heal(4);
    G.shock(G.p.x, G.p.z, big ? 10 : R, ARC_ELEM_COLOR.water);
    /* 3.35.22:水象的水波用 00GameDevs 的翻浪衝潮(看板圖,只改長相) */
    if (sign !== 'scorpio') try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_tidal_surge', G.p.x, 0.5, G.p.z, { size: big ? 9 : 6.5, life: 1.3 }); } catch (_) {}
  },
  aAir(G, c, big) {
    const sign = c.def.sign;
    G.buff(big ? 'airRes' : 'air', big ? 8 : 4, { speed: 0.25, icon: '♒︎', tick: big ? dt => {
      if ((G._ar = (G._ar || 0) - dt) > 0) return;
      G._ar = 1;
      G.shock(G.p.x, G.p.z, 2.4, ARC_ELEM_COLOR.wind);
      G.enemies.forEach(e => { if (e.spawn <= 0 && Math.hypot(e.x - G.p.x, e.z - G.p.z) < 2.4 + e.r) G.knock(e, Math.atan2(e.x - G.p.x, e.z - G.p.z), 1.4); });
    } : null });
    if (sign === 'gemini') G.decoy(15, 2.5, { x: G.p.x, z: G.p.z });
    if (sign === 'libra') {
      G.addShield(5);
      /* 天秤(12/15):4 秒內熱度不會下降 */
      if (!big) { ArcCombat.heatHold = G.time + 4; ArcUI.dmgNum(G.p.x, G.p.z, '熱度鎖住', false, 'wind', 'info'); }
    }
    if (sign === 'aquarius') {
      G.p.slow.t = 0;
      /* 水瓶(12/15):倒掉一半熱度,每倒 10 點水風多 6 點 */
      let extra = 0;
      if (!big && ArcCombat.heat >= 10) {
        const poured = Math.floor(ArcCombat.heat / 2);
        ArcCombat.heat -= poured;
        extra = Math.floor(poured / 10) * 6;
        ArcUI.dmgNum(G.p.x, G.p.z, '倒出熱度 ' + poured, false, 'water', 'info');
      }
      try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_wind_vortex', G.p.x, 1.2, G.p.z, { size: 4.4 + (extra ? 1 : 0), life: 1.3, color: 0xc8f0ff }); } catch (_) {}   // 3.35.22:水瓶的水風用 00GameDevs 的捲葉風旋(只改長相)
      G.aoe(G.p.x, G.p.z, 2.2 + (extra ? 0.6 : 0), 4 + extra, { elem: 'wind', card: 'aquarius', color: ARC_ELEM_COLOR.wind,
        onHit: e => G.knock(e, Math.atan2(e.x - G.p.x, e.z - G.p.z), 2) });
    }
    G.puff(G.p.x, G.p.z, ARC_ELEM_COLOR.wind, 1.4);
  },
  aEarth(G, c, big) {
    const sign = c.def.sign;
    const pt = arcTargetPoint(G, c.aim, 3);
    const stun = sign === 'taurus' ? 0.35 : 0.2;
    G.zone({ x: pt.x, z: pt.z, r: 2.3 * (big ? 1.45 : 1), life: big ? 6 : 3, tick: 1, color: 0xd8b070, field: true,
      onEnemy: e => {
        G.damage(e, 10, { elem: 'phys', src: 'card', card: c.def.id || 'aEarth' });
        if (e.hp > 0 && G.rand() < stun) G.status(e, 'stun', 1);
      },
      onTick: z => G.spikeFx(z.x + (G.rand() - 0.5) * z.r, z.z + (G.rand() - 0.5) * z.r, 0xb09060) });
    /* 3.35.22:土象的流沙地用 00GameDevs 的聚砂咒印(看板圖,只改長相) */
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_quicksand_seal', pt.x, 0.3, pt.z, { size: 5.2 * (big ? 1.45 : 1), life: big ? 6 : 3 }); } catch (_) {}
    if (sign === 'virgo') G.heal(4);
    if (sign === 'capricorn') G.buff('capricorn', 4, { mod: { Armor: 2 }, icon: '♑︎' });
  },
  /* 太陽(12/15):熱度越高越大越痛(熱度 100 時 ×1.6);熱度 70 以上放出,5 秒內追加攻擊變成會炸開的火球 */
  pSun(G, c) {
    const h = ArcCombat.heat;
    G.shoot({ ang: c.aim, dmg: Math.round(26 * (1 + h / 100 * 0.6)), elem: 'fire', color: 0xffb040, size: 1.4 * (1 + h / 200), speed: 9, homing: true, life: 2.2, glyph: '☉', card: 'pSun',
      onHit: e => { try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_fire_explosion', e.x, 0.8, e.z, { size: 3.2 * (1 + h / 200), life: 1.1 }); } catch (_) {} } });   // 3.35.34:用 00GameDevs 錄成的看板圖(只改長相)
    if (h >= 70) { ArcCombat.sunFire = G.time + 5; G.buff('sunFire', 5, { icon: '☉' }); }
  },
  pMoon(G, c) {
    const first = G.inCone(c.aim, 9, 0.6) || G.nearest(G.p.x, G.p.z, 9);
    if (!first) { G.shoot({ ang: c.aim, dmg: 16, elem: 'dark', color: 0xc8d0ff, size: 0.8, card: 'pMoon' }); return; }
    let from = { x: G.p.x, z: G.p.z }, t = first;
    const seen = new Set();
    for (let j = 0; j < 4 && t; j++) {
      const a = from, b = t;
      G.later.push({ t: j * 0.12, fn: () => { G.bolt(a.x, a.z, b.x, b.z, 0xc8d0ff); G.damage(b, 16, { elem: 'dark', src: 'card', card: 'pMoon' });
        try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_ice_shatter', b.x, 0.7, b.z, { size: 2.4, life: 0.8, color: 0xd8dcff }); } catch (_) {} } });
      seen.add(t);
      from = { x: t.x, z: t.z };
      t = G.nearest(from.x, from.z, 5, e => !seen.has(e));
    }
  },
  pMercury(G, c) {
    const from = ArcFx.blink(G, Object.assign({}, c, { aim: c.aim }));
    G.aoe(from.x, from.z, 1.8, 12, { elem: 'ice', card: 'pMercury', color: ARC_ELEM_COLOR.ice, onHit: e => G.status(e, 'slow', 2, 0.4) });
    /* 3.35.12:原地炸開特效庫為這招畫的水銀飛濺(只改長相) */
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('quicksilver_splash', from.x, 0.1, from.z, { size: 4, flat: true, add: true, life: 0.8 }); } catch (_) {}
  },
  pVenus(G, c) {
    const b = G.shoot({ ang: c.aim, dmg: 10, elem: 'holy', color: 0xff9ac8, speed: 22, pierce: 99, life: 0.5, size: 0.7, glyph: '♀', card: 'pVenus',
      onHit: e => G.status(e, 'weaken', 4, 0.2) });
    /* 3.35.14:光彈後面拖一條特效庫為這招畫的金星緞帶(只改長相) */
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx && b) ArcVfx.sheetFx('venus_ribbon', b.x, 0.35, b.z, { size: 0.9, flat: true, add: true, loop: true, life: 0.5,
      track: () => (G.bullets.indexOf(b) >= 0 ? { x: b.x - Math.sin(b.ang) * 0.54, z: b.z - Math.cos(b.ang) * 0.54, rot: b.ang - Math.PI / 2 } : null) }); } catch (_) {}
  },
  /* 火星(12/15):熱度每 20 點多 1 枚 */
  pMars(G, c) {
    const badge = G.ownedRelic('marsBadge');
    const n = 5 + Math.floor(ArcCombat.heat / 20);
    for (let i = 0; i < n; i++) {
      G.later.push({ t: i * 0.07, fn: () => G.shoot({ ang: c.aim + (G.rand() - 0.5) * 0.35, dmg: 6, elem: 'fire', color: 0xff6040,
        speed: 16, size: 0.5, card: 'pMars', homing: true, turn: 4,
        onHit: e => { if ((c._rf = (c._rf || 0) + 1) <= 4) try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_fire_explosion', e.x, 0.7, e.z, { size: 2, life: 0.8 }); } catch (_) {}   // 3.35.35:火箭命中的小炎爆(00GameDevs,最多 4 發;只改長相)
          if (badge) { G.aoe(e.x, e.z, 1.1, 4, { elem: 'fire', src: 'relic', color: 0xff6040 }); G.relicFired('marsBadge', true); } } }) });
    }
  },
  /* 木星(12/15):巨大化期間,熱度滿了放完超新星不會歸零 */
  pJupiter(G) {
    ArcCombat.heatKeep = G.time + 4;
    G.addShield(40);
    if (G.pHolder) G.pHolder.scale.setScalar(1.6);
    /* 3.35.17:巨大化時身邊撐起 00GameDevs 的符網結界,跟著你走(看板圖,只改長相) */
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_magic_barrier', G.p.x, 0.6, G.p.z, { size: 4, add: true, life: 3, color: 0xd8c8ff, track: () => ({ x: G.p.x, z: G.p.z }) }); } catch (_) {}
    G.buff('jupiter', 4, { mod: { Armor: 3 }, icon: '♃︎', end: () => {
      G.p.shield = Math.max(0, G.p.shield - 40);
      if (G.pHolder) G.pHolder.scale.setScalar(1);
      ArcUI.refresh();
    } });
  },
  pSaturn(G) {
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('orbit_rocks', G.p.x, 0.7, G.p.z, { size: 3.6, loop: true, life: 4, track: () => ({ x: G.p.x, z: G.p.z }) }); } catch (_) {}   // 3.36.4:用特效庫的序列圖(只改長相)
    for (let k = 0; k < 4; k++) {
      const o = G.orbitAdd({ rad: 1.7, speed: 2.4, phase: k / 4 * Math.PI * 2, life: 4, color: 0xd8c090, size: 0.7, group: 'saturn', path: 'in', knock: 1.2 });
      o.onTouch = e => G.damage(e, 14, { elem: 'phys', src: 'card', card: 'pSaturn' });
    }
  },
  pUranus(G, c) {
    const pt = arcAhead(G, c.aim, 3);
    G.zone({ x: pt.x, z: pt.z, r: 1, life: 2, tick: 0.05, color: 0x6040a0, spin: 8,
      onTick: () => arcPull(G, pt.x, pt.z, 4, 0.25) });
    /* 3.35.10:地上轉一個特效庫為這招畫的風暴漩渦,染成天王星的青色,大小對上吸怪的範圍(只改長相) */
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('storm_vortex', pt.x, 0.14, pt.z, { size: 5, flat: true, add: true, loop: true, life: 2, color: 0xa8ffff }); } catch (_) {}
  },
  pNeptune(G, c) {
    const b = G.shoot({ ang: c.aim, dmg: 15, elem: 'water', color: ARC_ELEM_COLOR.water, speed: 13, life: 0.6, r: 1.3, size: 2.2,
      pierce: 99, glyph: '♆', card: 'pNeptune', onHit: e => G.knock(e, c.aim, 4) });
    /* 3.35.5:浪頭鋪一道特效庫為這招畫的三叉浪,跟著飛(只改長相) */
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx && b) ArcVfx.sheetFx('trident_wave', b.x, 0.25, b.z, { size: 2.8, flat: true, add: true, loop: true, life: 0.65,
      track: () => (G.bullets.indexOf(b) >= 0 ? { x: b.x - Math.sin(b.ang) * 0.9, z: b.z - Math.cos(b.ang) * 0.9, rot: b.ang - Math.PI / 2 } : null) }); } catch (_) {}
  },
  pPluto(G, c) {
    G.shoot({ ang: c.aim, dmg: 20, elem: 'dark', color: 0x9050d0, speed: 26, life: 0.5, size: 0.7, glyph: '♇', card: 'pPluto',
      onHit: e => { e._pluto = G.time; } });
  },

  /* 占星組合 */
  acRes(G, c) {
    const pick = { fire: 'leo', water: 'cancer', air: 'libra', earth: 'taurus' }[c.def.el];
    const def = Object.assign({}, G.card(pick), { id: c.def.id });
    ArcFx[{ fire: 'aFire', water: 'aWater', air: 'aAir', earth: 'aEarth' }[c.def.el]](G, Object.assign({}, c, { def }), true);
  },
  acRealm(G, c) {
    const el = c.def.el;
    const elem = { fire: 'fire', water: 'water', air: 'wind', earth: 'phys' }[el];
    const color = ARC_ASTRO_CATS[el].color;
    G.zone({ x: 0, z: 0, r: Math.max(G.W, G.H) * 1.2, life: 5, tick: 1, color, spin: 0.3,
      onEnemy: e => {
        G.damage(e, 15, { elem, src: 'card', card: c.def.id });
        if (el === 'water') { G.status(e, 'wet', 1.2, 0.3); G.status(e, 'slow', 1.2, 0.5); }
        if (el === 'earth' && G.rand() < 0.3) G.status(e, 'stun', 0.8);
      },
      onTick: () => {
        for (let i = 0; i < 4; i++) {
          const x = (G.rand() * 2 - 1) * G.W, z = (G.rand() * 2 - 1) * G.H;
          if (el === 'fire') { G.puff(x, z, ARC_ELEM_COLOR.fire, 1.6);
            /* 3.35.19:每秒挑 2 處在你附近 9 格內的噴出 00GameDevs 的獄炎火柱(看板圖,只改長相) */
            if (i < 2 && Math.hypot(x - G.p.x, z - G.p.z) < 9) try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_hellfire_pillar', x, 1.4, z, { size: 3.6, life: 1.4, from: 0.4 }); } catch (_) {} }
          else if (el === 'air') { const t = G.nearest(x, z, 5); if (t) { G.bolt(t.x, t.z - 5, t.x, t.z, ARC_ELEM_COLOR.thunder);
            if (i < 2) try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_thunder_strike', t.x, 1.1, t.z, { size: 3, add: true, life: 0.9, from: 0.15 }); } catch (_) {} G.damage(t, 10, { elem: 'thunder', src: 'card', card: c.def.id }); } }
          else if (el === 'earth') G.spikeFx(x, z, 0xb09060);
          else G.puff(x, z, ARC_ELEM_COLOR.water, 1.2);
        }
      } });
    G.shake = 0.35;
  },
  acSunMoon(G, c) {
    G.shoot({ ang: c.aim, dmg: 65, elem: 'fire', color: 0xfff0c0, speed: 11, life: 2.6, size: 1.8, r: 0.9, pierce: 99,
      ignoreWalls: true, glyph: '☯', card: 'aSunMoon' });
  },
  acNova(G, c) {
    const pt = arcAhead(G, c.aim, 3.5);
    G.zone({ x: pt.x, z: pt.z, r: 1.6, life: 1.4, tick: 0.05, color: 0x6040a0, spin: 9,
      onTick: () => arcPull(G, pt.x, pt.z, 6, 0.35),
      end: () => {
        G.aoe(pt.x, pt.z, 3.2, 80, { elem: 'fire', card: 'aNova', color: 0xff6040 });
        G.puff(pt.x, pt.z, 0xffa060, 3.5);
        G.shake = 0.35;
      } });
    for (let i = 0; i < 5; i++) {
      G.later.push({ t: 0.6 + i * 0.1, fn: () => G.shoot({ ang: Math.atan2(pt.x - G.p.x, pt.z - G.p.z) + (G.rand() - 0.5), dmg: 6,
        elem: 'fire', color: 0xff6040, speed: 14, size: 0.5, card: 'aNova', homing: { x: pt.x, z: pt.z, hp: 1 }, life: 1 }) });
    }
  },
  acTide(G, c) {
    G.shoot({ ang: c.aim, dmg: 55, elem: 'water', color: ARC_ELEM_COLOR.water, speed: 13, life: 0.7, r: 1.5, size: 2.6,
      pierce: 99, card: 'aTide', onHit: e => G.knock(e, c.aim, 3) });
    let from = { x: G.p.x, z: G.p.z };
    const seen = new Set();
    for (let j = 0; j < 4; j++) {
      const t = G.nearest(from.x, from.z, j ? 6 : 10, e => !seen.has(e));
      if (!t) break;
      seen.add(t);
      const a = from;
      G.later.push({ t: 0.2 + j * 0.12, fn: () => {
        G.bolt(a.x, a.z, t.x, t.z, 0x9050d0);
        G.aoe(t.x, t.z, 1.2, 20, { elem: 'dark', card: 'aTide', color: 0x9050d0 });
      } });
      from = { x: t.x, z: t.z };
    }
  },
  acNine(G, c) {
    arcBeam(G, c.aim, 14, 1.6, 3, 0.5, 45, { color: 0xffe08a, elem: 'true', card: 'aNine' });
    { const a = c.aim; try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('laser_beam', G.p.x + Math.sin(a) * 7, 0.5, G.p.z + Math.cos(a) * 7, { size: 14 / 4, flat: true, add: true, loop: true, life: 3, rot: a - Math.PI / 2, color: 0xffe08a, track: () => ({ x: G.p.x + Math.sin(a) * 7, z: G.p.z + Math.cos(a) * 7 }) }); } catch (_) {} }   // 3.36.13:易經、占星組合技用特效庫看板圖(只改長相)
    G.shake = 0.3;
  },
  /* v2.9.6 補的行星配對與大招 */
  acVenusMars(G, c) {
    for (let i = 0; i < 8; i++) {
      G.later.push({ t: i * 0.06, fn: () => G.shoot({ ang: c.aim + (i - 3.5) * 0.12, dmg: 9, elem: 'fire', color: i % 2 ? 0xff6040 : 0xff9ac8,
        speed: 15, size: 0.55, glyph: '♥', card: 'aVenusMars', homing: true, turn: 4,
        onHit: e => { G.status(e, 'weaken', 4, 0.2); if ((c._vf = (c._vf || 0) + 1) <= 4) try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_fireworks_bloom', e.x, 1, e.z, { size: 2.2, life: 0.9, color: 0xffb0d0 }); } catch (_) {} } }) });   // 3.35.36:命中特效用 00GameDevs 錄成的看板圖(只改長相)
    }
  },
  acGreatConj(G) {
    G.addShield(30);
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('orbit_rocks', G.p.x, 0.8, G.p.z, { size: 4.6, loop: true, life: 5, color: 0xffe2a0, track: () => ({ x: G.p.x, z: G.p.z }) }); } catch (_) {}   // 3.36.4:用特效庫的序列圖(只改長相)
    if (G.pHolder) G.pHolder.scale.setScalar(1.6);
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_magic_barrier', G.p.x, 0.8, G.p.z, { size: 5.4, add: true, life: 5, color: 0xffe0a0, track: () => ({ x: G.p.x, z: G.p.z }) }); } catch (_) {}   // 3.35.33:用 00GameDevs 錄成的看板圖(只改長相)
    G.buff('greatConj', 5, { mod: { Armor: 3 }, icon: '♃︎', end: () => {
      G.p.shield = Math.max(0, G.p.shield - 30);
      if (G.pHolder) G.pHolder.scale.setScalar(1);
      ArcUI.refresh();
    } });
    for (let k = 0; k < 6; k++) {
      G.orbitAdd({ rad: 2, speed: 2.6, life: 5, color: 0xd8c090, size: 0.8, group: 'greatConj', path: 'dual', knock: 1.2,
        onTouch: e => G.damage(e, 16, { elem: 'phys', src: 'card', card: 'aGreatConj' }) });
    }
  },
  acMercGemini(G, c) {
    const from = ArcFx.blink(G, c);
    const side = c.aim + Math.PI / 2;
    [-1, 1].forEach(k => G.decoy(20, 3, { x: from.x + Math.sin(side) * k * 0.8, z: from.z + Math.cos(side) * k * 0.8 }));
    G.aoe(from.x, from.z, 2, 20, { elem: 'ice', card: 'aMercGemini', color: ARC_ELEM_COLOR.ice, onHit: e => G.status(e, 'slow', 2, 0.4) });
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_ice_shatter', from.x, 0.6, from.z, { size: 4.2, life: 1.2 }); } catch (_) {}   // 3.35.24:冰晶爆裂用 00GameDevs 的裂晶霜爆(只改長相)
  },
  acPlutoScorp(G, c) {
    [-0.25, 0, 0.25].forEach(d => G.shoot({ ang: c.aim + d, dmg: 24, elem: 'dark', color: 0x9050d0, speed: 26, life: 0.5, size: 0.7,
      glyph: '♇', card: 'aPlutoScorp', onHit: e => {
        e._pluto = G.time;
        arcStack(G, e, 'poison', 3);
        /* 3.35.25:死光打中時在怪身上爆 00GameDevs 的暗鏈爆(同一隻一次;看板圖,只改長相) */
        try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) { if (!(e._psFx > G.time)) { e._psFx = G.time + 0.6; ArcVfx.sheetFx('gd_darkchain_detonation', e.x, 0.8, e.z, { size: (e.r || 0.5) * 2 + 2, life: 1 }); } } } catch (_) {}
      } }));
  },
  acSunThrone(G) {
    G.enemies.slice().forEach(e => { if (e.spawn <= 0) G.damage(e, 100, { elem: 'fire', src: 'card', card: 'aSunThrone' }); });
    G.shock(G.p.x, G.p.z, 12, 0xffb040);
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('sun_runes_orbit', G.p.x, 0.6, G.p.z, { size: 6.6, loop: true, life: 5, track: () => ({ x: G.p.x, z: G.p.z }) }); } catch (_) {}   // 3.36.13:易經、占星組合技用特效庫看板圖(只改長相)
    G.enemies.slice(0, 8).forEach(e => { if (e.spawn <= 0) try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_hellfire_pillar', e.x, 1.2, e.z, { size: (e.r || 0.5) * 2 + 2.4, life: 1 }); } catch (_) {} });
    G.zone({ follow: true, x: G.p.x, z: G.p.z, r: 3.2, life: 5, tick: 1, color: ARC_ELEM_COLOR.fire, spin: 1,
      onEnemy: e => G.damage(e, 12, { elem: 'fire', src: 'card', card: 'aSunThrone' }) });
    G.shake = 0.4;
  },
  acMoonTide(G) {
    G.enemies.forEach(e => {
      if (e.spawn > 0) return;
      G.status(e, 'wet', 5, 0.3);
      G.status(e, 'slow', 5, 0.5);
    });
    G.shock(G.p.x, G.p.z, 12, ARC_ELEM_COLOR.water);
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_tidal_surge', G.p.x, 0.5, G.p.z, { size: 8, life: 1.2, color: 0xc8d0ff }); } catch (_) {}   // 3.36.13:易經、占星組合技用特效庫看板圖(只改長相)
    G.heal(20);
    let from = { x: G.p.x, z: G.p.z }, last = null;
    for (let j = 0; j < 10; j++) {
      G.later.push({ t: 0.1 + j * 0.12, fn: () => {
        const t = G.nearest(from.x, from.z, j ? 7 : 12, e => e !== last);
        if (!t) return;
        G.bolt(from.x, from.z, t.x, t.z, 0xc8d0ff);
        G.damage(t, 28, { elem: 'dark', src: 'card', card: 'aMoonTide' });
        from = { x: t.x, z: t.z };
        last = t;
      } });
    }
    G.shake = 0.3;
  }
});

/* ═════════ 三派遺物 ═════════ */
Object.assign(ArcRelicFx, {
  /* 大阿爾克納 */
  wandMagi: {
    onCast(G, R, c) {
      const el = G.pick(ARC_TRI_ELEM);
      arcRelicShot(G, { ang: c.aim + (G.rand() - 0.5) * 0.4, dmg: 12, elem: el, color: ARC_ELEM_COLOR[el], homing: true });
    }
  },
  vowSeal: {
    onCast(G, R, c) { if (c.kind === 'combo') R.st.until = G.time + 3; },
    hurtMod(G, R, v) {
      if (R.st.until > G.time) { R.st.until = 0; G.puff(G.p.x, G.p.z, 0xfff2a0, 1.2); return v * 0.5; }
      return v;
    }
  },
  /* 12/15 改:兩件都跟著段數走,效果寫在 03b-combat.js 的擲段數 */
  lionFang: {},
  scales: {},
  towerStone: {
    init(G, R) { R.st.cd = 0; },
    tick(G, R, dt) { R.st.cd -= dt; },
    onShieldBreak(G, R) {
      if (R.st.cd > 0) return;
      R.st.cd = 8;
      for (let k = 0; k < 6; k++) arcRelicShot(G, { ang: k / 6 * Math.PI * 2, dmg: 8, color: 0xb0a090, speed: 10, life: 0.6 });
    }
  },
  moonMask: {
    init(G, R) { R.st.t = 12; },
    tick(G, R, dt) {
      if ((R.st.t -= dt) > 0) return;
      R.st.t = 12;
      if (G.enemies.length) G.decoy(20, 2, { x: G.p.x + (G.rand() - 0.5) * 3, z: G.p.z + (G.rand() - 0.5) * 3 });
    }
  },
  empressRod: {
    onHit(G, R, e, i) {
      if (i.src === 'relic' || G.rand() >= G.relicLevelData(R.def, R.lv).p) return;
      if (G.p.hp >= G.stat('Max_HP')) G.addShield(1); else G.heal(1);
    }
  },
  foolTop: {
    init(G, R) { R.st.made = 0; },
    onRoom(G, R) {
      G.orbit.forEach(o => { if (o.group === 'foolTop') o.dead = true; });
      const L = G.relicLevelData(R.def, R.lv);
      for (let k = 0; k < L.n; k++) {
        const o = G.orbitAdd({ rad: 1.5, speed: 2.2, phase: k / L.n * Math.PI * 2, life: 9999, color: 0xf2c85a, size: 0.55, group: 'foolTop', path: 'bounce', knock: 1.2 });
        o.onTouch = e => G.damage(e, L.dmg, { elem: 'holy', src: 'relic' });
      }
    }
  },
  reaperCloak: {
    onHit(G, R, e, i) {
      if (i.src === 'relic' || e.boss || e.hp <= 0) return;
      const L = G.relicLevelData(R.def, R.lv);
      if (e.hp < e.maxHp * L.hp) G.damage(e, L.dmg, { elem: 'dark', src: 'relic' });
    }
  },
  judgeScale: {
    onHit(G, R, e, i) {
      if (i.src === 'relic' || e.hp <= 0) return;
      const L = G.relicLevelData(R.def, R.lv);
      if ((e._judge = (e._judge || 0) + 1) < L.need) return;
      e._judge = 0;
      G.bolt(e.x, e.z - 5, e.x, e.z, 0xfff2a0);
      G.damage(e, L.dmg, { elem: 'holy', src: 'relic' });
    }
  },
  /* 易經 */
  fishPair: {
    onHit(G, R, e, i) {
      if (i.src === 'relic' || G.rand() >= 0.03) return;
      G.puff(e.x, e.z, 0xffffff, 0.8);
      if (G.p.hp >= G.stat('Max_HP')) G.addShield(1); else G.heal(1);
    }
  },
  yinYangJade: {
    onHit(G, R, e, i) {
      if (i.src === 'relic' || e.hp <= 0) return;
      if (i.elem === 'fire') e._yy = 'fire';
      else if (i.elem === 'water') {
        if (e._yy === 'fire') { e._yy = null; G.aoe(e.x, e.z, 1.2, 18, { elem: 'water', src: 'relic', color: 0xffffff }); }
      }
    }
  },
  thunderWood: {
    onCast(G, R) { R.st.hits = new Set(); R.st.t = G.time; },
    onHit(G, R, e, i) {
      if (i.src === 'relic' || !R.st.hits || G.time - R.st.t > 0.6) return;
      R.st.hits.add(e);
      if (R.st.hits.size === 3) {
        const t = G.pick(Array.from(R.st.hits).filter(x => x.hp > 0));
        if (t) { G.bolt(t.x, t.z - 5, t.x, t.z, ARC_ELEM_COLOR.thunder); G.damage(t, 16, { elem: 'thunder', src: 'relic' }); }
      }
    }
  },
  mountSeal: {
    tick(G, R) {
      const inField = G.zones.some(z => z.field && Math.hypot(z.x - G.p.x, z.z - G.p.z) < z.r);
      R.mod = inField ? { Armor: 4 } : null;
    }
  },
  wuji: {},                                     // 效果寫在 03b-combat.js 的 explodeHex(成卦回 10 能量)
  cuplots: {
    onCast(G, R, c) {
      if (c.kind !== 'combo' || G.firstCombo) return;
      G.firstCombo = true;
      if (G.rand() < 0.5) {
        const pt = arcTargetPoint(G, c.aim, 3.5);
        G.later.push({ t: 0.3, fn: () => G.aoe(pt.x, pt.z, 1.2, 24, { elem: 'fire', src: 'relic', color: ARC_ELEM_COLOR.fire }) });
      } else {
        arcRelicShot(G, { ang: c.aim, dmg: 14, elem: 'water', color: ARC_ELEM_COLOR.water, pierce: 99, speed: 16, life: 0.5 });
      }
    }
  },
  liCore: {
    ember(G, R, pt) {
      const L = G.relicLevelData(R.def, R.lv);
      G.zone({ x: pt.x, z: pt.z, r: 1.1, life: L.dur, tick: 0.5, color: 0x804020,
        onEnemy: e => G.damage(e, L.dmg, { elem: 'fire', src: 'relic' }) });
    }
  },
  zhenWhisk: {
    onHit(G, R, e, i) {
      if (i.src === 'relic') return;
      const L = G.relicLevelData(R.def, R.lv);
      if (G.rand() >= L.p) return;
      let from = e;
      const seen = new Set([e]);
      for (let j = 0; j < L.n; j++) {
        const t = G.nearest(from.x, from.z, 4, x => !seen.has(x));
        if (!t) break;
        seen.add(t);
        G.bolt(from.x, from.z, t.x, t.z, ARC_ELEM_COLOR.thunder);
        G.damage(t, L.dmg, { elem: 'thunder', src: 'relic' });
        from = t;
      }
    }
  },
  xunFan: {
    tick(G, R, dt) {
      const k = G.relicLevelData(R.def, R.lv).k;
      G.zones.forEach(z => { if (z.field) arcPull(G, z.x, z.z, z.r + 0.5, k * dt * 2); });
    }
  },
  kunStele: {
    init(G, R) { R.st.t = 1; },
    tick(G, R, dt) {
      if ((R.st.t -= dt) > 0) return;
      R.st.t = 1;
      const L = G.relicLevelData(R.def, R.lv);
      G.zones.filter(z => z.field).forEach(z => {
        for (let k = 0; k < L.n; k++) {
          const x = z.x + (G.rand() - 0.5) * z.r * 1.4, zz = z.z + (G.rand() - 0.5) * z.r * 1.4;
          G.spikeFx(x, zz, 0xc8a050);
          const t = G.nearest(x, zz, 0.9);
          if (t) G.damage(t, L.dmg, { elem: 'phys', src: 'relic' });
        }
      });
    }
  },
  /* 占星 */
  marsBadge: {},
  venusMirror: {
    onHit(G, R, e, i) { if (i.src !== 'relic' && G.rand() < 0.07) G.addShield(3); }
  },
  plutoGem: {
    onKill(G, R, e) {
      if (G._lastHitSrc === 'relic') return;
      const t = G.nearest(e.x, e.z, 10);
      if (t) arcRelicShot(G, { x: e.x, z: e.z, ang: arcAngTo(G, t, e), dmg: 16, elem: 'dark', color: 0x9050d0, homing: t });
    }
  },
  twinStar: {
    onCast(G, R, c) {
      if (c.kind !== 'single') return;
      const dmg = Math.max(4, Math.round((c.def.dmg || 15) * 0.7));
      arcRelicShot(G, { ang: c.aim + Math.PI, dmg, color: 0xfff0c0, homing: true, size: 0.6 });
    }
  },
  crabShell: {
    init(G, R) { R.st.cd = 0; },
    tick(G, R, dt) { R.st.cd -= dt; },
    onShieldBreak(G, R) {
      if (R.st.cd > 0) return;
      R.st.cd = 15;
      G.addShield(15);
      G.puff(G.p.x, G.p.z, 0xd0e0ff, 1.6);
    }
  },
  cometBow: {},                                 // 效果寫在 03b-combat.js 的 astroCast(追加攻擊穿透)
  gravCore: {
    onHit(G, R, e, i) {
      if (i.src === 'relic' || (e._grav || -9) > G.time - 1) return;
      e._grav = G.time;
      arcPull(G, e.x, e.z, G.relicLevelData(R.def, R.lv).r, 0.6);
    }
  },
  zodiacMap: {
    init(G, R) { R.st.n = 0; },
    onCast(G, R) {
      const L = G.relicLevelData(R.def, R.lv);
      if (++R.st.n < L.need) return;
      R.st.n = 0;
      G.addShield(L.sh);
    }
  },
  saturnShard: {
    onHit(G, R, e, i) {
      if (i.src === 'relic') return;
      const L = G.relicLevelData(R.def, R.lv);
      if (G.rand() >= L.p) return;
      const x = e.x, z = e.z;
      G.later.push({ t: 0.3, fn: () => G.aoe(x, z, 1.3, L.dmg, { elem: 'phys', src: 'relic', color: 0xd8c090 }) });
    }
  },
  lionMane: {
    onCast(G, R, c) {
      if (c.kind !== 'combo') return;
      const L = G.relicLevelData(R.def, R.lv);
      for (let k = 0; k < L.n; k++) {
        const o = G.orbitAdd({ rad: 1.5, speed: 3, phase: k / L.n * Math.PI * 2, life: 5, color: 0xffb040, size: 0.55, group: 'lionMane', path: 'in', knock: 1.2 });
        o.onTouch = e => G.damage(e, L.dmg, { elem: 'fire', src: 'relic' });
      }
    }
  }
});
