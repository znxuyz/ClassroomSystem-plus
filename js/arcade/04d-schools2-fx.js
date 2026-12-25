/* ============================================
   遊戲大廳 · 天干地支 / 煉金術 的卡牌效果
   ────────────────────────────────────────────
   寫法和 04b-schools-fx.js 一樣:ArcFx[key](G, ctx)。
   牌的「是什麼」在 01d-decks2.js。
============================================ */

/* 疊持續傷害(12/15 起統一用 03b-combat.js 的燃燒 / 中毒 / 腐蝕 / 流血層數)。
   tp:'burn' | 'poison' | 'corrode' | 'bleed';n:幾層 */
function arcStack(G, e, tp, n) {
  if (!e || e.hp <= 0 || G.enemies.indexOf(e) < 0) return;
  ArcCombat.addDot(e, tp, n, ARC_DOT_CAP);
}
/* 舊寫法相容:之後 n 次、每 iv 秒 dmg 點 → 換成差不多總傷害的層數 */
function arcDot(G, e, dmg, n, iv, o) {
  const tp = ArcCombat.dotOfElem(o && o.elem);
  arcStack(G, e, tp, ArcCombat.dotLayers(tp, dmg * n));
}

/* 天干地支「五行相生」連擊(12/15 改):
   · 這次的五行剛好是上一次「生」出來的(木→火→土→金→水→木)→ 連擊 +1,接下一招的時間 4 秒
   · 出同一個五行 → 連擊不變,接下一招的時間 3 秒
   · 出其他五行、或時間到 → 連擊歸零
   · 辰戌丑未(四庫土)不看五行,一定 +1,也不改變「下一個該出什麼」
   每 1 連擊傷害 +4%(五行輪盤 +5%),最多算 25 連擊;傷害加成算在 03b-combat.js 的 ArcCombat.mul */
const GZ_WILD = ['dragon', 'dog', 'ox', 'goat'];
function gzFlow(G, c) {
  const cat = c.kind === 'combo' ? c.def.el : c.def.cat;
  const alive = G._gzUntil != null && G.time <= G._gzUntil;
  const prev = alive ? G._gzLast : null;
  c.wx = cat; c.prevWx = G._gzLast;
  let chain = alive ? (G._gzChain || 0) : 0;
  const wild = c.kind !== 'combo' && GZ_WILD.includes(c.def.id);
  let flow = false;
  /* 流派覺醒「五行歸元」:斷掉後留下一半段數,下一招不管什麼五行都接得上 */
  const kept = alive && G._gzKeep && !prev;
  G._gzKeep = false;
  /* 天賦「生生不息」:連擊斷掉的時間多 1.5 秒 */
  const win = G.stat('T_ganzhi_Window'), chain0 = alive ? (G._gzChain || 0) : 0;
  if (wild) { chain++; flow = true; if (!prev) G._gzLast = cat; G._gzUntil = G.time + 4 + win; }
  else if (cat && prev && ARC_WUXING_NEXT[prev] === cat) { chain++; flow = true; G._gzLast = cat; G._gzUntil = G.time + 4 + win; }
  else if (cat && prev === cat) { G._gzLast = cat; G._gzUntil = G.time + 3 + win; }
  else if (cat && prev && GZ_KE[cat] === prev && gzKeSave(G)) { G._gzLast = cat; G._gzUntil = G.time + 4 + win; }
  else if (kept && cat) { G._gzLast = cat; G._gzUntil = G.time + 4 + win; }
  else { chain = 0; G._gzLast = cat; G._gzUntil = G.time + 4 + win; }
  G._gzChain = chain;
  /* 天賦「三合」:連擊到 10 段時回 10 能量 */
  if (chain >= 10 && chain0 < 10 && G.stat('T_ganzhi_Three')) {
    G.p.energy = Math.min(G.stat('Energy_Max'), G.p.energy + G.stat('T_ganzhi_Three'));
    ArcUI.dmgNum(G.p.x, G.p.z, '三合 能量 +' + G.stat('T_ganzhi_Three'), false, 'holy', 'info');
  }
  if (!flow) return false;
  c.flow = true;
  if (G.run) G.run.flow = (G.run.flow || 0) + 1;
  const col = ARC_GANZHI_CATS[cat] ? ARC_GANZHI_CATS[cat].color : 0xd8b060;
  G.ringMark(G.p.x, G.p.z, 1.3, col, 0.6);
  G.puff(G.p.x, G.p.z, col, 1.4);
  /* 3.36.26:腳下亮一圈特效庫新畫的五行相生,染上這一招的五行色;每 5 連擊大一圈(只改長相) */
  try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('wuxing_flow', G.p.x, 0.08, G.p.z, { size: chain % 5 === 0 ? 4.6 : 3.2, flat: true, add: true, life: 0.8, color: col, track: () => ({ x: G.p.x, z: G.p.z }) }); } catch (_) {}
  return true;
}

/* 相剋玉環:這次的五行剋上一次的,連擊不歸零(8 秒一次) */
function gzKeSave(G) {
  const R = G.ownedRelic && G.ownedRelic('gzKeRing');
  if (!R || (R.st.saveAt != null && G.time - R.st.saveAt < 8)) return false;
  R.st.saveAt = G.time;
  ArcUI.dmgNum(G.p.x, G.p.z, '剋而不斷', false, null, 'info');
  G.relicFired('gzKeRing', true);
  return true;
}

/* 帶著字的召喚獸彈 */
/* 3.36.9:子彈本體跟著一張 00GameDevs 錄成的飛彈看板圖,照飛行方向轉(只改長相) */
function gdTrail(G, b, id, size, color) {
  if (!b) return;
  const dirOf = () => (b.vx != null && (b.vx || b.vz) ? Math.atan2(b.vx, b.vz) : b.ang);
  const rotOf = () => { const a = dirOf(); return Math.atan2(-Math.cos(a) * 0.85, Math.sin(a)); };
  try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx(id, b.x, 0.9, b.z, { size, loop: true, life: (b.life || 1.5) + 0.1, color, rot: rotOf(),
    track: () => (G.bullets.indexOf(b) >= 0 ? { x: b.x, z: b.z, rot: rotOf() } : null) }); } catch (_) {}
}
function gzBeast(G, ang, o) {
  return G.shoot(Object.assign({ ang, speed: 12, size: 1, life: 1.8, src: 'card' }, o));
}

/* 打倒時掉金幣 */
function alGoldOnKill(G, e, n) {
  G.later.push({ t: 0.01, fn: () => { if (e.hp <= 0) G.dropGold(e.x, e.z, n); } });
}

const GZ_C = { wood: 0x6fd08a, fire: 0xff7a4a, earth: 0xd8b060, metal: 0xe6e6f2, water: 0x5ab0ff };

Object.assign(ArcFx, {
  /* ═════════ 天干 ═════════ */
  /* 建木(12/15):照相生順序打出時木刺多 2 根 */
  gzJia(G, c) {
    const flow = gzFlow(G, c);
    arcSpikeLine(G, G.p.x, G.p.z, c.aim, flow ? 9 : 7, 18, { color: GZ_C.wood, elem: 'phys', card: 'jia', sheet: 'gd_thorn_crown', sheetSize: 2.4, sheetY: 0.6, sheetColor: 0xc8ffb0 });   // 3.35.34:00GameDevs 荊棘(只改長相)
  },
  gzYi(G, c) {
    gzFlow(G, c);
    const pt = arcTargetPoint(G, c.aim, 4);
    G.zone({ x: pt.x, z: pt.z, r: 1.8, life: 3, tick: 0.5, color: GZ_C.wood, spin: 0.6,
      onEnemy: e => { G.damage(e, 5, { elem: 'poison', src: 'card', card: 'yi' }); G.status(e, 'slow', 0.7, 0.5); } });
    /* 3.35.4:地上鋪特效庫為這招畫的纏龍藤(循環,只改長相) */
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('vine_patch', pt.x, 0.08, pt.z, { size: 4, flat: true, loop: true, life: 3, alpha: 0.9 }); } catch (_) {}
  },
  gzBing(G, c) {
    gzFlow(G, c);
    const b = G.shoot({ ang: c.aim, dmg: 24, elem: 'fire', color: 0xffb040, size: 1.2, speed: 10, homing: true, life: 2, glyph: '丙', card: 'bing',
      onHit: e => { G.aoe(e.x, e.z, 1.4, 10, { elem: 'fire', card: 'bing', color: ARC_ELEM_COLOR.fire });
        /* 3.35.16:落地炸開 00GameDevs 的白熱炎爆(看板圖,只改長相) */
        try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_fire_explosion', e.x, 0.8, e.z, { size: 3, life: 1.3 }); } catch (_) {} } });
    /* 3.35.14:火球化成特效庫為這招畫的三足金烏,轉彎追怪時跟著轉頭(只改長相) */
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx && b) ArcVfx.sheetFx('sun_crow_flame', b.x, 0.4, b.z, { size: 1.8, flat: true, add: true, loop: true, life: 2,
      track: () => (G.bullets.indexOf(b) >= 0 ? { x: b.x - Math.sin(b.ang) * 0.22, z: b.z - Math.cos(b.ang) * 0.22, rot: b.ang - Math.PI / 2 } : null) }); } catch (_) {}
  },
  gzDing(G, c) {
    gzFlow(G, c);
    G.arcFx(G.p.x, G.p.z, c.aim, 4.5, GZ_C.fire, 1.5);
    arcInFan(G, G.p.x, G.p.z, c.aim, 4.5, 1.2).forEach(e => {
      G.damage(e, 14, { elem: 'fire', src: 'card', card: 'ding' });
      arcStack(G, e, 'burn', 3);
    });
  },
  gzWu(G, c) {
    gzFlow(G, c);
    const pt = arcTargetPoint(G, c.aim, 4);
    G.spikeFx(pt.x, pt.z, GZ_C.earth);
    G.aoe(pt.x, pt.z, 2, 22, { elem: 'phys', card: 'wu', color: GZ_C.earth, onHit: e => { if (G.rand() < 0.4) G.status(e, 'stun', 1); } });
    G.buff('buzhou', 4, { mod: { Armor: 3 }, icon: '戊' });
    G.shake = 0.2;
    /* 3.35.12:砸落處壓出特效庫為這招畫的天柱隕坑(只改長相) */
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('pillar_crater', pt.x, 0.08, pt.z, { size: 4.4, flat: true, life: 0.9, from: 0.12 }); } catch (_) {}
  },
  gzJi(G, c) {
    gzFlow(G, c);
    G.zone({ x: G.p.x, z: G.p.z, r: 1.6, life: 4, tick: 0.5, color: GZ_C.earth, follow: true,
      anim: (z, dt) => { z.r = Math.min(2.6, z.r + dt * 0.3); z.mesh.scale.setScalar(z.r * 2); },
      onEnemy: e => G.status(e, 'slow', 0.7, 0.3),
      onTick: z => { z.hp = (z.hp || 0) + 1; if (z.hp % 2 === 0) G.heal(2); } });
    /* 3.35.12:腳下跟著一片特效庫為這招畫的息壤(循環,只改長相) */
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('living_soil', G.p.x, 0.07, G.p.z, { size: 4.4, flat: true, loop: true, life: 4, alpha: 0.85,
      track: () => ({ x: G.p.x, z: G.p.z }) }); } catch (_) {}
  },
  /* 干將三段劍(v2.9.8):橫斬 → 回斬 → 突刺,自動連出,主角移動時跟著主角 */
  gzGeng(G, c) {
    gzFlow(G, c);
    const a = c.aim, C = { elem: 'phys', src: 'card', card: 'geng' };
    /* 3.35.13:前兩段斬鋪特效庫為這招畫的劍弧(跟著你走),最後一段沿線鋪突刺(只改長相) */
    const slash = () => { try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('sword_arc_slash', G.p.x, 0.3, G.p.z, { size: 6.7, flat: true, add: true, life: 0.4, rot: a - Math.PI / 2,
      track: () => ({ x: G.p.x, z: G.p.z }) }); } catch (_) {} };
    slash();
    G.arcFx(G.p.x, G.p.z, a, 3.2, GZ_C.metal, 2.2);
    arcInFan(G, G.p.x, G.p.z, a, 3.2, 2.2).forEach(e => G.damage(e, 8, C));
    G.later.push({ t: 0.22, fn: () => {
      slash();
      G.arcFx(G.p.x, G.p.z, a, 3.2, GZ_C.metal, 2.2);
      arcInFan(G, G.p.x, G.p.z, a, 3.2, 2.2).forEach(e => G.damage(e, 8, C));
    } });
    G.later.push({ t: 0.5, fn: () => {
      G.arcFx(G.p.x, G.p.z, a, 5, GZ_C.metal, 0.3);
      try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetLink) ArcVfx.sheetLink('sword_thrust', G.p.x, G.p.z, G.p.x + Math.sin(a) * 5, G.p.z + Math.cos(a) * 5, { y: 0.35, add: true, life: 0.5, a0: 0.03, a1: 0.97 }); } catch (_) {}
      arcInLine(G, G.p.x, G.p.z, a, 5, 1.4).forEach(e => { G.damage(e, 12, C); if (e.hp > 0) G.knock(e, a, 1.2); });
    } });
  },
  /* 莫邪迴旋飛劍(v2.9.8):兩把劍往外飛、繞回主角手上,去程和回程各打一次 */
  gzXin(G, c) {
    gzFlow(G, c);
    [-1, 1].forEach(side => { const b = G.shoot({ ang: c.aim + side * 0.35, dmg: 7, elem: 'holy', color: 0xd8e8ff, speed: 13, pierce: 99, life: 1.8,
      size: 0.8, glyph: '辛', card: 'xin', ignoreWalls: true, side,
      steer: (b, dt) => {
        b.age = (b.age || 0) + dt;
        if (!b.back) {
          /* 去程:往外側彎一點 */
          b.ang += side * -0.9 * dt;
          if (b.age > 0.42) { b.back = true; b.hit.clear(); }
        } else {
          const want = Math.atan2(G.p.x - b.x, G.p.z - b.z);
          b.ang = G.turnTo(b.ang, want, dt * 9);
          b.speed = Math.min(20, b.speed + dt * 18);
          if (Math.hypot(G.p.x - b.x, G.p.z - b.z) < 0.7) b.done = true;
        }
        b.vx = Math.sin(b.ang) * b.speed; b.vz = Math.cos(b.ang) * b.speed;
      } });
      /* 3.35.13:每把飛劍下面跟著一把特效庫為這招畫的旋轉飛劍,飛回來也跟著(只改長相) */
      try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx && b) ArcVfx.sheetFx('spinning_sword', b.x, 0.4, b.z, { size: 1.6, flat: true, add: true, loop: true, life: 1.8,
        track: () => (G.bullets.indexOf(b) >= 0 ? { x: b.x, z: b.z } : null) }); } catch (_) {}
    });
    G.addShield(10);
  },
  /* 北冥漩渦(v2.9.8):前方捲起漩渦把怪吸到中間,再爆開 16 點並弄濕(Boss 不會被吸) */
  gzRen(G, c) {
    gzFlow(G, c);
    const pt = arcTargetPoint(G, c.aim, 3.5);
    G.zone({ x: pt.x, z: pt.z, r: 2.8, life: 0.75, tick: 0.1, color: GZ_C.water,
      onEnemy: (e, z) => {
        const d = Math.hypot(z.x - e.x, z.z - e.z);
        if (d > 0.35) G.knock(e, Math.atan2(z.x - e.x, z.z - e.z), Math.min(1.1, d * 0.45));
      },
      end: z => G.aoe(z.x, z.z, 2.2, 16, { elem: 'water', card: 'ren', color: GZ_C.water, onHit: e => G.status(e, 'wet', 4, 0.3) }) });
    /* 3.35.4:吸怪的那段鋪特效庫為這招畫的北冥漩渦(只改長相) */
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('abyss_whirlpool', pt.x, 0.08, pt.z, { size: 6, flat: true, add: true, loop: true, life: 0.8, alpha: 0.9 }); } catch (_) {}
  },
  gzGui(G, c) {
    gzFlow(G, c);
    const pt = arcTargetPoint(G, c.aim, 4);
    G.zone({ x: pt.x, z: pt.z, r: 2.4, life: 4, tick: 0.5, color: GZ_C.water,
      onEnemy: e => { G.damage(e, 4, { elem: 'water', src: 'card', card: 'gui' }); G.status(e, 'wet', 1.2, 0.3); G.status(e, 'slow', 0.7, 0.3); },
      onTick: z => G.puff(z.x + (G.rand() - 0.5) * z.r * 2, z.z + (G.rand() - 0.5) * z.r * 2, GZ_C.water, 0.6) });
    /* 3.35.4:地上鋪特效庫為這招畫的甘霖雨圈(循環,只改長相) */
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('rain_circle', pt.x, 0.08, pt.z, { size: 5.4, flat: true, add: true, loop: true, life: 4, alpha: 0.9 }); } catch (_) {}
    G.heal(6);
  },

  /* ═════════ 地支(生肖) ═════════ */
  gzRat(G, c) {
    gzFlow(G, c);
    for (let i = 0; i < 3; i++) {
      gdTrail(G, gzBeast(G, c.aim + (i - 1) * 0.35, { dmg: 8, elem: 'phys', color: GZ_C.water, speed: 15, homing: true, size: 0.8, glyph: '鼠', card: 'rat',
        onHit: e => { if (G.rand() < 0.25) G.dropGold(e.x, e.z, 1); } }), 'water_fish_bolt', 1.4);   // 3.36.10:靈鼠帶著特效庫的水靈飛彈(只改長相)
    }
  },
  gzOx(G, c) {
    gzFlow(G, c);
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_smoke_puff', G.p.x, 0.6, G.p.z, { size: 3.4, life: 1.1, color: 0xe8d0a0 }); } catch (_) {}   // 3.35.28:用 00GameDevs 錄成的看板圖(只改長相)
    G.dash(c.aim, 5, 15, { dmg: 24, card: 'ox', elem: 'phys', trail: (x, z) => G.puff(x, z, GZ_C.earth, 0.9) });
  },
  /* 嘯虎(12/15):每 1 連擊 +1 點,最多 +20 */
  gzTiger(G, c) {
    gzFlow(G, c);
    const add = Math.min(20, G._gzChain || 0);
    G.arcFx(G.p.x, G.p.z, c.aim, 3.6, GZ_C.wood, 1.9);
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_azure_sweep', G.p.x + Math.sin(c.aim) * 1.8, 0.8, G.p.z + Math.cos(c.aim) * 1.8, { size: 4.2, life: 0.9, color: 0xd0ffb8 }); } catch (_) {}   // 3.35.33:用 00GameDevs 錄成的看板圖(只改長相)
    arcInFan(G, G.p.x, G.p.z, c.aim, 3.6, 1.6).forEach(e => {
      G.damage(e, 20 + add, { elem: 'phys', src: 'card', card: 'tiger' });
      if (e.hp > 0) G.status(e, 'weaken', 3, 0.25);
    });
    G.shake = 0.15;
  },
  /* 月兔(12/15):替身在場的 2.5 秒,連擊倒數停住(03b-combat.js schoolTick) */
  gzRabbit(G, c) {
    gzFlow(G, c);
    G._gzPause = G.time + 2.5;
    const from = { x: G.p.x, z: G.p.z };
    G.decoy(30, 2.5, from);
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_smoke_puff', from.x, 0.6, from.z, { size: 3, life: 1, color: 0xf4f0ff }); } catch (_) {}   // 3.35.28:用 00GameDevs 錄成的看板圖(只改長相)
    /* 3.29.1(使用者 12/23:後期怪聚成一團跟著跑):往遠離 6 格內怪群中心的方向跳,撞牆就轉一點;沒怪照原本往後跳 */
    let ang = c.aim + Math.PI;
    const near = G.enemies.filter(e => !(e.spawn > 0) && e.hp > 0 && Math.hypot(e.x - from.x, e.z - from.z) < 6);
    if (near.length) {
      const cx = near.reduce((a, e) => a + e.x, 0) / near.length, cz = near.reduce((a, e) => a + e.z, 0) / near.length;
      if (Math.hypot(from.x - cx, from.z - cz) > 0.05) ang = Math.atan2(from.x - cx, from.z - cz);
    }
    const clear = a => { for (let d = 0.7; d <= 3.5; d += 0.7) if (G.blocked(from.x + Math.sin(a) * d, from.z + Math.cos(a) * d, 0.4)) return false; return true; };
    for (const da of [0, 0.5, -0.5, 1, -1, 1.5, -1.5]) if (clear(ang + da)) { ang += da; break; }
    G.dash(ang, 3.5, 20, { trail: (x, z) => G.puff(x, z, 0xf4f0ff, 0.6) });
  },
  /* 蒼龍(12/15):連擊 10 以上變成兩條龍 */
  gzDragon(G, c) {
    gzFlow(G, c);
    const twin = (G._gzChain || 0) >= 10;
    const o = { dmg: 24, elem: 'thunder', color: 0x7fe0ff, speed: 11, pierce: 99, size: 1.7, r: 0.7, life: 1.8, glyph: '龍', card: 'dragon',
      onHit: e => { if ((c._df = (c._df || 0) + 1) <= 4) try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_thunder_strike', e.x, 1.4, e.z, { size: (e.r || 0.5) * 2 + 2, life: 0.8 }); } catch (_) {} } };   // 3.35.36:命中特效用 00GameDevs 錄成的看板圖(只改長相)
    if (!twin) { gdTrail(G, gzBeast(G, c.aim, o), 'gd_plasma_bolt', 2.8); return; }
    ArcUI.dmgNum(G.p.x, G.p.z, '雙龍', false, 'thunder', 'info');
    gdTrail(G, gzBeast(G, c.aim - 0.12, o), 'gd_plasma_bolt', 2.8);
    G.later.push({ t: 0.15, fn: () => gzBeast(G, c.aim + 0.12, Object.assign({}, o, { color: 0xb0f0ff })) });
  },
  gzSnake(G, c) {
    gzFlow(G, c);
    gdTrail(G, gzBeast(G, c.aim, { dmg: 10, elem: 'poison', color: ARC_ELEM_COLOR.poison, speed: 10, homing: true, glyph: '蛇', card: 'snake',
      onHit: e => { arcStack(G, e, 'poison', 3); try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_venom_pool', e.x, 0.3, e.z, { size: (e.r || 0.5) * 2 + 1.4, life: 2, track: () => (e.hp > 0 && G.enemies.indexOf(e) >= 0 ? { x: e.x, z: e.z } : null) }); } catch (_) {} } }), 'gd_arcane_missile', 1.8, 0xb0ff90);   // 3.35.33:用 00GameDevs 錄成的看板圖(只改長相)   // 3.36.17:子彈本體跟著特效庫的飛彈(只改長相)
  },
  gzHorse(G, c) {
    gzFlow(G, c);
    G.dash(c.aim, 4, 18, { dmg: 16, card: 'horse', elem: 'fire', trail: (x, z) => G.puff(x, z, GZ_C.fire, 0.8) });
    G.buff('horse', 3, { speed: 0.4, icon: '午' });
  },
  gzGoat(G, c) {
    gzFlow(G, c);
    G.heal(10);
    G.addShield(6);
    G.ringMark(G.p.x, G.p.z, 1.2, 0xfff2c0, 0.6);
    /* 3.35.16:腳下亮起 00GameDevs 的療光法陣,染回它原本的綠,跟著你走(看板圖,只改長相) */
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_healing_field', G.p.x, 0.3, G.p.z, { size: 3.4, add: true, life: 2.4, color: 0x9ff0c0, track: () => ({ x: G.p.x, z: G.p.z }) }); } catch (_) {}
  },
  gzMonkey(G, c) {
    gzFlow(G, c);
    const pt = arcAhead(G, c.aim, 1.5);
    G.decoy(40, 3, pt);
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_smoke_puff', pt.x, 0.6, pt.z, { size: 3, life: 1, color: 0xffe4c8 }); } catch (_) {}   // 3.35.28:用 00GameDevs 錄成的看板圖(只改長相)
    for (let i = 0; i < 3; i++) {
      G.later.push({ t: 0.25 + i * 0.3, fn: () => {
        const t = G.nearest(pt.x, pt.z, 7);
        const a = t ? Math.atan2(t.x - pt.x, t.z - pt.z) : c.aim;
        gdTrail(G, G.shoot({ x: pt.x, z: pt.z, ang: a, dmg: 8, elem: 'phys', color: 0xffb0a0, size: 0.7, glyph: '桃', card: 'monkey' }), 'gd_arcane_missile', 1.4, 0xffc8a0);   // 3.36.17:子彈本體跟著特效庫的飛彈(只改長相)
      } });
    }
  },
  /* 金雞(12/15):報曉,連擊判定時間 +3 秒 */
  gzRooster(G, c) {
    gzFlow(G, c);
    if (G._gzUntil != null) { G._gzUntil += 3; ArcUI.dmgNum(G.p.x, G.p.z, '連擊 +3 秒', false, 'holy', 'info'); }
    G.aoe(G.p.x, G.p.z, 3, 10, { elem: 'holy', card: 'rooster', color: 0xffe080, onHit: e => G.status(e, 'stun', 0.8) });
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_shockwave', G.p.x, 0.5, G.p.z, { size: 6, life: 1.2, color: 0xfff0b0 }); } catch (_) {}   // 3.35.28:用 00GameDevs 錄成的看板圖(只改長相)
  },
  gzDog(G, c) {
    gzFlow(G, c);
    gzBeast(G, c.aim, { dmg: 20, elem: 'dark', color: 0x9a7ad8, speed: 13, homing: true, glyph: '犬', card: 'dog',
      onHit: e => G.status(e, 'vuln', 3, 0.2) });
  },
  gzPig(G, c) {
    gzFlow(G, c);
    G.addShield(18);
    G.buff('pig', 4, { mod: { Armor: 2 }, icon: '亥' });
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_magic_barrier', G.p.x, 0.6, G.p.z, { size: 4.2, add: true, life: 4, color: 0xffd4e0, track: () => ({ x: G.p.x, z: G.p.z }) }); } catch (_) {}   // 3.35.28:用 00GameDevs 錄成的看板圖(只改長相)
    G.puff(G.p.x, G.p.z, 0xffc0d0, 1.4);
  },

  /* ═════════ 天干五合 ═════════ */
  gcHeEarth(G, c) {
    gzFlow(G, c);
    const pt = arcTargetPoint(G, c.aim, 4);
    for (let i = 0; i < 6; i++) G.spikeFx(pt.x + Math.sin(i) * 1.5, pt.z + Math.cos(i) * 1.5, GZ_C.earth);
    G.aoe(pt.x, pt.z, 3, 30, { elem: 'phys', card: 'gzHeEarth', color: GZ_C.earth, onHit: e => G.status(e, 'stun', 1) });
    /* 3.35.20:山崩處揚起 00GameDevs 的揚塵震波(看板圖,只改長相) */
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_shockwave', pt.x, 0.5, pt.z, { size: 6.4, life: 1.4 }); } catch (_) {}
    G.shake = 0.3;
  },
  gcHeMetal(G, c) {
    gzFlow(G, c);
    for (let i = 0; i < 8; i++) {
      G.shoot({ ang: c.aim + i * Math.PI / 4, dmg: 16, elem: 'phys', color: GZ_C.metal, speed: 16, pierce: 99, life: 0.9,
        size: 0.8, glyph: '劍', card: 'gzHeMetal' });
    }
  },
  gcHeWater(G, c) {
    gzFlow(G, c);
    G.arcFx(G.p.x, G.p.z, c.aim, 6, GZ_C.water, 2.3);
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_tidal_surge', G.p.x + Math.sin(c.aim) * 3, 0.5, G.p.z + Math.cos(c.aim) * 3, { size: 6.4, life: 1.2 }); } catch (_) {}   // 3.35.28:用 00GameDevs 錄成的看板圖(只改長相)
    arcInFan(G, G.p.x, G.p.z, c.aim, 6, 2).forEach(e => {
      G.damage(e, 28, { elem: 'water', src: 'card', card: 'gzHeWater' });
      if (e.hp > 0) { G.status(e, 'wet', 5, 0.3); G.knock(e, Math.atan2(e.x - G.p.x, e.z - G.p.z), 2); }
    });
    G.shake = 0.2;
  },
  gcHeWood(G, c) {
    gzFlow(G, c);
    [-0.4, 0, 0.4].forEach(d => arcSpikeLine(G, G.p.x, G.p.z, c.aim + d, 7, 20,
      { color: GZ_C.wood, elem: 'phys', card: 'gzHeWood', onHit: e => G.status(e, 'slow', 2, 0.5) }));
  },
  gcHeFire(G, c) {
    gzFlow(G, c);
    const pt = arcTargetPoint(G, c.aim, 4);
    G.ringMark(pt.x, pt.z, 2.5, GZ_C.fire, 0.4);
    /* 3.35.18:00GameDevs 的流星墜擊,砸下來的那一下對上 0.35 秒的傷害(看板圖,只改長相) */
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_meteor_strike', pt.x, 0.5, pt.z, { size: 7, life: 1.5, from: 0.3 }); } catch (_) {}
    G.later.push({ t: 0.35, fn: () => {
      G.aoe(pt.x, pt.z, 2.5, 40, { elem: 'fire', card: 'gzHeFire', color: ARC_ELEM_COLOR.fire });
      G.zone({ x: pt.x, z: pt.z, r: 2.2, life: 3, tick: 0.5, color: GZ_C.fire,
        onEnemy: e => G.damage(e, 5, { elem: 'fire', src: 'card', card: 'gzHeFire' }) });
      G.shake = 0.3;
    } });
  },

  /* ═════════ 地支六合 ═════════ */
  gcRatOx(G, c) {
    gzFlow(G, c);
    G.dash(c.aim, 6, 16, { dmg: 30, card: 'gzRatOx', elem: 'phys', trail: (x, z) => G.puff(x, z, 0xffd060, 0.9),
      onHit: e => {
        G.dropGold(e.x, e.z, 1);
        /* 3.35.25:撞到的怪噴出 00GameDevs 的金色煙火,像金幣迸出來(看板圖,只改長相) */
        try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_fireworks_bloom', e.x, 1, e.z, { size: 2.6, life: 1, color: 0xffe0a0 }); } catch (_) {}
      } });
  },
  gcTigerPig(G, c) {
    gzFlow(G, c);
    G.addShield(25);
    G.aoe(G.p.x, G.p.z, 5, 15, { elem: 'phys', card: 'gzTigerPig', color: GZ_C.wood, onHit: e => G.status(e, 'weaken', 4, 0.3) });
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_magic_barrier', G.p.x, 0.6, G.p.z, { size: 5, add: true, life: 2.4, color: 0xd8ffc8, track: () => ({ x: G.p.x, z: G.p.z }) }); } catch (_) {}   // 3.35.24:護盾用 00GameDevs 的符網結界(只改長相)
    G.shake = 0.2;
  },
  gcRabbitDog(G, c) {
    gzFlow(G, c);
    const rd = arcAhead(G, c.aim, 1.5);
    G.decoy(40, 3, rd);
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_flame_surge', rd.x, 0.8, rd.z, { size: 3, life: 1.2 }); } catch (_) {}   // 3.35.28:用 00GameDevs 錄成的看板圖(只改長相)
    for (let i = 0; i < 4; i++) {
      G.later.push({ t: i * 0.12, fn: () => gzBeast(G, c.aim + (i - 1.5) * 0.4,
        { dmg: 14, elem: 'fire', color: GZ_C.fire, speed: 13, homing: true, glyph: '犬', card: 'gzRabbitDog' }) });
    }
  },
  gcDragonRooster(G, c) {
    gzFlow(G, c);
    let from = { x: G.p.x, z: G.p.z };
    const seen = new Set();
    let t = G.inCone(c.aim, 9, 0.7) || G.nearest(G.p.x, G.p.z, 9);
    for (let j = 0; j < 5 && t; j++) {
      const a = from, b = t;
      seen.add(b);
      G.later.push({ t: j * 0.1, fn: () => { G.bolt(a.x, a.z, b.x, b.z, 0xffe070);
        try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetLink) ArcVfx.sheetLink('chain_lightning_hop', a.x, a.z, b.x, b.z, { add: true, color: 0xffe890, life: 0.45 }); } catch (_) {}
        if (b.hp > 0) G.damage(b, 20, { elem: 'thunder', src: 'card', card: 'gzDragonRooster' }); } });
      from = { x: b.x, z: b.z };
      t = G.nearest(from.x, from.z, 6, e => !seen.has(e));
    }
  },
  gcSnakeMonkey(G, c) {
    gzFlow(G, c);
    G.decoy(40, 3, arcAhead(G, c.aim, 1.5));
    const pt = arcTargetPoint(G, c.aim, 4);
    G.zone({ x: pt.x, z: pt.z, r: 2.4, life: 4, tick: 0.5, color: ARC_ELEM_COLOR.poison,
      onEnemy: e => G.damage(e, 5, { elem: 'poison', src: 'card', card: 'gzSnakeMonkey' }) });
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_venom_pool', pt.x, 0.3, pt.z, { size: 5.4, life: 4 }); } catch (_) {}   // 3.35.24:毒瘴用 00GameDevs 的沸泡毒陣(只改長相)
  },
  gcHorseGoat(G, c) {
    gzFlow(G, c);
    G.heal(15);
    G.aoe(G.p.x, G.p.z, 3, 24, { elem: 'holy', card: 'gzHorseGoat', color: 0xfff0a0 });
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_sacred_relic_descent', G.p.x, 1.2, G.p.z, { size: 4.6, life: 1.8, track: () => ({ x: G.p.x, z: G.p.z }) }); } catch (_) {}   // 3.35.24:聖光用 00GameDevs 的聖遺物降臨(只改長相)
  },

  /* ═════════ 三合局(大招) ═════════ */
  gcSan(G, c) {
    gzFlow(G, c);
    const el = c.def.el, id = c.def.id, color = GZ_C[el];
    const R = Math.max(G.W, G.H) * 1.2;
    if (el === 'water') try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_tidal_surge', G.p.x, 0.5, G.p.z, { size: 12, life: 1.4, color: 0xa8e0ff }); } catch (_) {}   // 3.36.15:大招用特效庫看板圖(只改長相)
    if (el === 'water') try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('rain_circle', G.p.x, 0.2, G.p.z, { size: 13, loop: true, life: 5, alpha: 0.7, track: () => ({ x: G.p.x, z: G.p.z }) }); } catch (_) {}
    if (el === 'wood') try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_healing_field', G.p.x, 0.3, G.p.z, { size: 10, loop: true, life: 5, color: 0xc8ffb0, track: () => ({ x: G.p.x, z: G.p.z }) }); } catch (_) {}
    if (el === 'metal') try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('spinning_sword', G.p.x, 0.9, G.p.z, { size: 5.4, loop: true, life: 6, track: () => ({ x: G.p.x, z: G.p.z }) }); } catch (_) {}
    if (el === 'water') {
      G.zone({ x: 0, z: 0, r: R, life: 5, tick: 1, color, spin: 0.3,
        onEnemy: e => { G.damage(e, 15, { elem: 'water', src: 'card', card: id }); G.status(e, 'wet', 1.2, 0.3); G.status(e, 'slow', 1.2, 0.5); },
        onTick: () => { for (let i = 0; i < 4; i++) G.puff((G.rand() * 2 - 1) * G.W, (G.rand() * 2 - 1) * G.H, color, 1.4); } });
    } else if (el === 'wood') {
      G.zone({ x: 0, z: 0, r: R, life: 5, tick: 1, color, spin: 0.2,
        onEnemy: e => {
          G.spikeFx(e.x, e.z, color);
          G.damage(e, 15, { elem: 'phys', src: 'card', card: id });
          if (e.hp > 0 && G.rand() < 0.3) G.status(e, 'stun', 1);
        },
        onTick: () => G.heal(2) });
    } else if (el === 'fire') {
      for (let i = 0; i < 10; i++) {
        G.later.push({ t: 0.15 + i * 0.18, fn: () => {
          const foes = G.enemies.filter(e => e.spawn <= 0);
          const t = foes.length ? G.pick(foes) : null;
          const x = t ? t.x : G.p.x + (G.rand() - 0.5) * 8, z = t ? t.z : G.p.z + (G.rand() - 0.5) * 8;
          G.bolt(x, z - 6, x, z, 0xffc040);
          try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_meteor_strike', x, 1, z, { size: 3.2, life: 0.9 }); } catch (_) {}
          G.aoe(x, z, 1.4, 40, { elem: 'fire', card: id, color: ARC_ELEM_COLOR.fire });
        } });
      }
    } else {
      for (let i = 0; i < 12; i++) {
        G.orbitAdd({ group: 'gzSword', life: 6, rad: 1.8, speed: 3.5, dmg: 18, elem: 'phys', color, size: 0.7, path: 'out', knock: 1.2,
          onTouch: e => G.damage(e, 18, { elem: 'phys', src: 'card', card: id }) });
      }
      for (let i = 0; i < 12; i++) {
        G.shoot({ ang: c.aim + i * Math.PI / 6, dmg: 18, elem: 'phys', color, speed: 15, pierce: 99, life: 1, size: 0.8, glyph: '劍', card: id });
      }
    }
    G.shake = 0.35;
  },

  /* ═════════ 三奇(大招,v2.9.6) ═════════ */
  gcQi(G, c) {
    gzFlow(G, c);
    const id = c.def.id;
    if (id === 'gzQiHeaven') {
      arcSpikeLine(G, G.p.x, G.p.z, c.aim, 9, 40, { color: GZ_C.wood, elem: 'phys', card: id, sheet: 'gd_thorn_crown', every: 3, sheetSize: 2.6, sheetY: 0.6, sheetColor: 0xc8ffb0 });   // 3.36.15:大招用特效庫看板圖(只改長相)
      G.later.push({ t: 0.4, fn: () => {
        const pt = arcTargetPoint(G, c.aim, 4);
        G.spikeFx(pt.x, pt.z, GZ_C.earth);
        try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('emperor_slam', pt.x, 0.08, pt.z, { size: 5.6, flat: true, add: true, life: 0.9, color: 0xffe0b0 }); } catch (_) {}
        G.aoe(pt.x, pt.z, 2.6, 60, { elem: 'phys', card: id, color: GZ_C.earth, onHit: e => G.status(e, 'stun', 1.5) });
        G.shake = 0.3;
      } });
      G.later.push({ t: 0.8, fn: () => {
        G.arcFx(G.p.x, G.p.z, c.aim, 5, GZ_C.metal, 2.6);
        try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_energy_sword_wave', G.p.x + Math.sin(c.aim) * 2.6, 1, G.p.z + Math.cos(c.aim) * 2.6, { size: 5.4, life: 0.9 }); } catch (_) {}
        arcInFan(G, G.p.x, G.p.z, c.aim, 5, 2.6).forEach(e => G.damage(e, 60, { elem: 'phys', src: 'card', card: id }));
        G.shake = 0.25;
      } });
    } else if (id === 'gzQiEarth') {
      const R = Math.max(G.W, G.H) * 1.2;
      G.zone({ x: 0, z: 0, r: R, life: 4, tick: 0.5, color: GZ_C.fire, spin: 0.25,
        onEnemy: e => { G.damage(e, 8, { elem: 'fire', src: 'card', card: id, noCrit: true }); G.status(e, 'slow', 0.7, 0.6); } });
      for (let i = 0; i < 5; i++) {
        G.later.push({ t: 0.15 + i * 0.12, fn: () => gzBeast(G, c.aim + (i - 2) * 0.35, { dmg: 30, elem: 'fire', color: 0xffc040,
          homing: true, speed: 11, life: 2.4, glyph: '烏', card: id }) });
      }
      G.shake = 0.3;
    } else {
      G.enemies.slice().forEach(e => {
        if (e.spawn > 0) return;
        G.damage(e, 40, { elem: 'water', src: 'card', card: id });
        if (e.hp > 0) { G.status(e, 'wet', 4, 0.3); G.knock(e, Math.atan2(e.x - G.p.x, e.z - G.p.z), 3); }
      });
      G.shock(G.p.x, G.p.z, 12, GZ_C.water);
      G.heal(20);
      G.addShield(20);
      for (let i = 0; i < 6; i++) {
        G.later.push({ t: 0.35 + i * 0.1, fn: () => gzBeast(G, c.aim + i * Math.PI / 3, { dmg: 22, elem: 'phys', color: GZ_C.metal,
          homing: true, speed: 13, life: 2, size: 0.8, glyph: '劍', card: id }) });
      }
      G.shake = 0.35;
    }
  },

  /* ═════════ 煉金術:三原質 ═════════ */
  alSulfur(G, c) {
    const pt = arcTargetPoint(G, c.aim, 4);
    G.aoe(pt.x, pt.z, 1.8, 22, { elem: 'fire', card: 'sulfur', color: 0xffd040 });
    G.zone({ x: pt.x, z: pt.z, r: 1.6, life: 2, tick: 0.5, color: 0xffa030,
      onEnemy: e => G.damage(e, 4, { elem: 'fire', src: 'card', card: 'sulfur' }) });
    /* 3.34.5:火海上站一片特效庫的硫磺火(循環 2 秒,只改長相;低畫質不載) */
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('sulfur_flames', pt.x, 0.8, pt.z, { size: 3.2, add: true, loop: true, life: 2, alpha: 0.9 }); } catch (_) {}
  },
  /* 3.27.0(使用者 12/23 施放方式規則):三發自動分給自動瞄準範圍內最近的三隻怪,沒有怪才照原本往前散射 */
  alAzoth(G, c) {
    const R = G.stat('Auto_Aim_Radius') + 2, L = [];
    for (let k = 0; k < 3; k++) { const e = G.nearest(G.p.x, G.p.z, R, f => L.indexOf(f) < 0); if (e) L.push(e); }
    for (let i = 0; i < 3; i++) {
      G.later.push({ t: i * 0.08, fn: () => {
        const e = L.length ? L[i % L.length] : null;
        const ang = e && e.hp > 0 ? Math.atan2(e.x - G.p.x, e.z - G.p.z) + (L.length < 3 ? (i - 1) * 0.06 : 0) : c.aim + (i - 1) * 0.12;
        gdTrail(G, G.shoot({ ang, dmg: 10, elem: 'water', color: 0xd0e0f0, speed: 20, pierce: 1, size: 0.6, card: 'azoth',
          onHit: e => { try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_ice_shatter', e.x, 0.6, e.z, { size: 2, life: 0.7, color: 0xe0ecf8 }); } catch (_) {} } }), 'gd_arcane_missile', 1.6, 0xd8ecff);   // 3.35.35:用 00GameDevs 錄成的看板圖(只改長相)   // 3.36.16:子彈本體跟著特效庫的飛彈(只改長相)
      } });
    }
  },
  /* 結晶鹽(12/15):鹽圈裡的怪,身上的持續傷害每秒延長 1 秒(最多比原本長 4 秒) */
  alSalt(G, c) {
    G.addShield(14);
    G.zone({ x: G.p.x, z: G.p.z, r: 2, life: 3, tick: 0.5, color: 0xf0f0ff, follow: true,
      onEnemy: e => {
        G.status(e, 'slow', 0.7, 0.4);
        Object.keys(e.dot || {}).forEach(tp => { const d = e.dot[tp]; d.t = Math.min(ARC_DOT[tp].dur + 4, d.t + 0.5); });
      } });
    /* 3.35.3:跟著主角走的結晶鹽圈(特效庫為這招畫的,循環,只改長相) */
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('salt_crystal_ring', G.p.x, 0.08, G.p.z, { size: 4.4, flat: true, add: true, loop: true, life: 3, alpha: 0.85,
      track: () => ({ x: G.p.x, z: G.p.z }) }); } catch (_) {}
  },

  /* ═════════ 七金屬 ═════════ */
  alLead(G, c) {
    G.shoot({ ang: c.aim, dmg: 18, elem: 'phys', color: 0x8890a0, speed: 7, size: 1.4, r: 0.6, life: 2.4, glyph: '♄', card: 'lead',
      onHit: e => G.status(e, 'slow', 3, 0.5) });
  },
  /* 錫盾(12/15):下一次引爆範圍 +50%,兩張組合技引爆也會傳染(03b-combat.js endCast) */
  alTin(G) {
    G.addShield(16);
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_magic_barrier', G.p.x, 0.6, G.p.z, { size: 4.4, add: true, life: 2, color: 0xd8e0f0, track: () => ({ x: G.p.x, z: G.p.z }) }); } catch (_) {}   // 3.35.27:用 00GameDevs 錄成的看板圖(只改長相)
    ArcCombat.alcTin = true;
    G.buff('tin', 20, { icon: '♃', end: () => { ArcCombat.alcTin = false; } });
  },
  alIron(G, c) {
    for (let i = 0; i < 7; i++) {
      G.shoot({ ang: c.aim + (i - 3) * 0.1, dmg: 7, elem: 'phys', color: 0xc08070, speed: 17, size: 0.45, life: 0.6, card: 'iron',
        onHit: e => { if ((c._if = (c._if || 0) + 1) <= 3) try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_energy_burst', e.x, 0.7, e.z, { size: 1.8, life: 0.6, color: 0xffc8a0, add: true }); } catch (_) {} } });   // 3.35.35:用 00GameDevs 錄成的看板圖(只改長相)
    }
  },
  alCopper(G) {
    G.heal(8);
    const t = G.nearest(G.p.x, G.p.z, 7);
    if (t) { G.status(t, 'charm', 2); G.puff(t.x, t.z, 0xff9a70, 1.2); try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_fireworks_bloom', t.x, 1, t.z, { size: 2.6, life: 1, color: 0xffb8a8 }); } catch (_) {} }   // 3.35.27:用 00GameDevs 錄成的看板圖(只改長相)
  },
  alQuick(G, c, n, dmg, id, healEach) {
    n = n || 4; dmg = dmg || 14; id = id || 'quick';
    const first = G.inCone(c.aim, 9, 0.6) || G.nearest(G.p.x, G.p.z, 9);
    if (!first) { G.shoot({ ang: c.aim, dmg, elem: 'water', color: 0xd8e0ff, size: 0.8, card: id }); return; }
    let from = { x: G.p.x, z: G.p.z }, t = first;
    const seen = new Set();
    for (let j = 0; j < n && t; j++) {
      const a = from, b = t;
      G.later.push({ t: j * 0.12, fn: () => {
        G.bolt(a.x, a.z, b.x, b.z, 0xd8e0ff);
        try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('quicksilver_splash', b.x, 0.5, b.z, { size: 2, life: 0.7 }); } catch (_) {}   // 3.36.10:每跳一下濺出特效庫的水銀花(只改長相)
        if (b.hp > 0) G.damage(b, dmg, { elem: 'water', src: 'card', card: id });
        if (healEach) G.heal(healEach);
      } });
      seen.add(b);
      from = { x: b.x, z: b.z };
      t = G.nearest(from.x, from.z, 5, e => !seen.has(e)) || (seen.size > 1 ? first : null);
    }
  },
  alSilver(G, c) {
    const pt = arcTargetPoint(G, c.aim, 4);
    G.aoe(pt.x, pt.z, 1.8, 10, { elem: 'ice', card: 'silver', color: ARC_ELEM_COLOR.ice, onHit: e => G.status(e, 'freeze', 1.5) });
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_ice_shatter', pt.x, 0.6, pt.z, { size: 3.8, life: 1.2, color: 0xeef4ff }); } catch (_) {}   // 3.35.27:用 00GameDevs 錄成的看板圖(只改長相)
  },
  alGold(G, c) {
    const gb = G.shoot({ ang: c.aim, dmg: 30, elem: 'holy', color: 0xffd860, speed: 20, pierce: 99, life: 0.7, size: 1, glyph: '☉', card: 'gold',
      onHit: e => { alGoldOnKill(G, e, 2); if ((c._gf = (c._gf || 0) + 1) <= 3) try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_fireworks_bloom', e.x, 1, e.z, { size: 2.4, life: 0.9, color: 0xffe8a0 }); } catch (_) {} } });   // 3.35.36:命中特效用 00GameDevs 錄成的看板圖(只改長相)
    gdTrail(G, gb, 'gd_electric_magic_arrow_strike', 2.6, 0xffe6a0);
  },

  /* ═════════ 黑化 ═════════ */
  alCalcine(G) {
    G.aoe(G.p.x, G.p.z, 2.4, 16, { elem: 'fire', card: 'calcine', color: ARC_ELEM_COLOR.fire });
  },
  alDissolve(G, c) {
    const pt = arcTargetPoint(G, c.aim, 4);
    G.zone({ x: pt.x, z: pt.z, r: 1.9, life: 3, tick: 0.5, color: 0xa0e060,
      onEnemy: e => { G.damage(e, 5, { elem: 'poison', src: 'card', card: 'dissolve' }); G.status(e, 'vuln', 0.7, 0.15); } });
    /* 3.35.10:地上鋪一池特效庫為這招畫的溶解酸池(循環,只改長相) */
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('acid_pool', pt.x, 0.07, pt.z, { size: 4.4, flat: true, loop: true, life: 3, alpha: 0.85 }); } catch (_) {}
  },
  alPutrefy(G, c) {
    /* 中毒層數由 03b-combat.js 的 ARC_ALC_STACK.putrefy 疊(3 層) */
    const pb = G.shoot({ ang: c.aim, dmg: 8, elem: 'poison', color: 0x7a5aa8, speed: 11, homing: true, size: 1, glyph: '腐', card: 'putrefy',
      onHit: e => { try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_smoke_puff', e.x, 0.7, e.z, { size: 2.6, life: 1, color: 0xb090e0 }); } catch (_) {} } });   // 3.35.36:命中特效用 00GameDevs 錄成的看板圖(只改長相)
    gdTrail(G, pb, 'gd_arcane_missile', 2.2, 0xd8b8ff);
  },

  /* ═════════ 白化 ═════════ */
  /* 分離(12/15):彈開前,層數最多的那隻把每種層數的一半分給其他被彈開的怪 */
  alSeparate(G) {
    const near = G.enemies.filter(e => e.spawn <= 0 && e.hp > 0 && Math.hypot(e.x - G.p.x, e.z - G.p.z) < 3 + e.r);
    const sum = e => Object.values(e.dot || {}).reduce((a, d) => a + (d.n || 0), 0);
    const src = near.slice().sort((a, b) => sum(b) - sum(a))[0];
    if (src && sum(src) > 0) {
      near.forEach(e => {
        if (e === src) return;
        Object.keys(src.dot).forEach(tp => { const d = src.dot[tp]; if (d.n) arcStack(G, e, tp, Math.ceil(d.n / 2)); });
        G.bolt(src.x, src.z, e.x, e.z, 0xe8f4ff);
      });
    }
    G.aoe(G.p.x, G.p.z, 3, 8, { elem: 'wind', card: 'separate', color: 0xe8f4ff,
      onHit: e => G.knock(e, Math.atan2(e.x - G.p.x, e.z - G.p.z), 1.6) });
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_shockwave', G.p.x, 0.5, G.p.z, { size: 6, life: 1.2, color: 0xeaf6ff }); } catch (_) {}   // 3.35.27:用 00GameDevs 錄成的看板圖(只改長相)
  },
  alDistill(G) {
    G.aoe(G.p.x, G.p.z, 2.5, 10, { elem: 'water', card: 'distill', color: 0xd0f0ff, onHit: e => G.status(e, 'wet', 4, 0.3) });
    G.heal(6);
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_steam_jet', G.p.x, 1, G.p.z, { size: 4, life: 1.6 }); } catch (_) {}   // 3.35.39 換成蒸氣噴發;3.35.27:用 00GameDevs 錄成的看板圖(只改長相)
  },
  alSublime(G, c) {
    const from = ArcFx.blink(G, c);
    G.aoe(from.x, from.z, 1.8, 12, { elem: 'wind', card: 'sublime', color: 0xe8f4ff });
    /* 3.35.11:原地留下一團特效庫為這招畫的昇華白霧(只改長相) */
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('sublime_vapor', from.x, 0.1, from.z, { size: 4, flat: true, life: 0.9 }); } catch (_) {}
  },

  /* ═════════ 黃化 ═════════ */
  alConjoin(G, c) {
    const pt = arcTargetPoint(G, c.aim, 4);
    arcPull(G, pt.x, pt.z, 4, 3);
    G.aoe(pt.x, pt.z, 1.6, 12, { elem: 'holy', card: 'conjoin', color: 0xf0c040 });
    /* 3.35.11:特效庫為這招畫的結合金線,從 4 格外收到中心再炸開(只改長相) */
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('conjoin_pull', pt.x, 0.1, pt.z, { size: 8, flat: true, add: true, life: 0.6, from: 0.3 }); } catch (_) {}
  },
  alFerment(G, c) {
    const pt = arcTargetPoint(G, c.aim, 4);
    G.zone({ x: pt.x, z: pt.z, r: 1, life: 3, tick: 0.5, color: 0xe0d060,
      anim: (z, dt) => { z.r = Math.min(2.8, z.r + dt * 0.6); z.mesh.scale.setScalar(z.r * 2); },
      onEnemy: e => G.damage(e, 6, { elem: 'poison', src: 'card', card: 'ferment' }) });
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_venom_pool', pt.x, 0.3, pt.z, { size: 5, life: 3, color: 0xf4e890 }); } catch (_) {}   // 3.35.27:用 00GameDevs 錄成的看板圖(只改長相)
  },
  /* 凝結(12/15):把層數凝固,這隻下一次被引爆 ×1.5(10 秒內) */
  alCoagulate(G, c) {
    const pt = arcTargetPoint(G, c.aim, 4);
    G.aoe(pt.x, pt.z, 2, 8, { elem: 'phys', card: 'coagulate', color: 0xf0c040, onHit: e => { G.status(e, 'stun', 1.2); e._coag = G.time + 10; } });
    /* 3.35.10:特效庫為這招畫的凝結琥珀,炸開後地上凝出結晶(只改長相) */
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('amber_set', pt.x, 0.08, pt.z, { size: 4.4, flat: true, life: 1.2 }); } catch (_) {}
  },

  /* ═════════ 紅化 ═════════ */
  /* 固定(12/15):定住的 2 秒,身上的持續傷害不會倒數消失 */
  alFixate(G) {
    G.ringMark(G.p.x, G.p.z, 3, 0xff6060, 0.5);
    G.enemies.forEach(e => { if (e.spawn <= 0 && Math.hypot(e.x - G.p.x, e.z - G.p.z) < 3 + e.r) { G.status(e, 'slow', 2, 0.9); e._fixUntil = G.time + 2; } });
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_binding_curse', G.p.x, 0.4, G.p.z, { size: 6.4, life: 2, color: 0xffa0a0 }); } catch (_) {}   // 3.35.27:用 00GameDevs 錄成的看板圖(只改長相)
    G.buff('fixate', 3, { mod: { Armor: 3 }, icon: '固' });
  },
  alMultiply(G, c, n, dmg, id, healHit) {
    n = n || 4; dmg = dmg || 10; id = id || 'multiply';
    for (let i = 0; i < n; i++) {
      G.shoot({ ang: c.aim + (i - (n - 1) / 2) * 0.35, dmg, elem: 'holy', color: 0xff5050, speed: 11, homing: true, size: 0.7, card: id,
        onHit: healHit ? () => G.heal(healHit) : undefined });
    }
  },
  alProject(G, c) {
    G.shoot({ ang: c.aim, dmg: 34, elem: 'fire', color: 0xff4040, speed: 14, pierce: 99, life: 0.9, size: 1.2, glyph: '投', card: 'project',
      onEnd: b => G.aoe(b.x, b.z, 1.6, 12, { elem: 'fire', card: 'project', color: 0xff6040 }) });
  },

  /* ═════════ 金屬嬗變 ═════════ */
  acPewter(G, c) {
    const pt = arcTargetPoint(G, c.aim, 4);
    G.ringMark(pt.x, pt.z, 2, 0x8890a0, 0.3);
    G.later.push({ t: 0.25, fn: () => {
      G.aoe(pt.x, pt.z, 2, 36, { elem: 'phys', card: 'alPewter', color: 0x8890a0, onHit: e => G.status(e, 'slow', 3, 0.6) });
      G.shake = 0.3;
    } });
    G.addShield(12);
  },
  acSteel(G, c) {
    for (let i = 0; i < 12; i++) {
      G.later.push({ t: i * 0.04, fn: () => G.shoot({ ang: c.aim + (G.rand() - 0.5) * 0.7, dmg: 9, elem: 'phys', color: 0xc8d0e0,
        speed: 19, size: 0.45, life: 0.7, card: 'alSteel',
        onHit: e => { if ((c._sf = (c._sf || 0) + 1) <= 4) try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_energy_burst', e.x, 0.7, e.z, { size: 1.8, life: 0.6, color: 0xe8f0ff, add: true }); } catch (_) {} } }) });   // 3.35.36:命中特效用 00GameDevs 錄成的看板圖(只改長相)
    }
  },
  acBronze(G) {
    G.buff('bronze', 5, { mod: { Armor: 5 }, icon: '♀' });
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_magic_barrier', G.p.x, 0.6, G.p.z, { size: 4, add: true, life: 5, color: 0xf0c090, track: () => ({ x: G.p.x, z: G.p.z }) }); } catch (_) {}   // 3.35.29:用 00GameDevs 錄成的看板圖(只改長相)
    /* 3.19.2:兩個青銅齒輪在 1.9 格外對轉,碰到的怪 10 點並推開(原本是黏在身上 1.2 格的光圈) */
    for (let k = 0; k < 2; k++) {
      G.orbitAdd({ group: 'bronzeGear', rad: 1.9, speed: 2.2, life: 5, color: 0xd08a50, size: 1.4, hitR: 0.75, knock: 1.2,
        onTouch: e => G.damage(e, 10, { elem: 'phys', src: 'card', card: 'alBronze' }) });
    }
  },
  acAmalgam(G, c) { ArcFx.alQuick(G, c, 6, 16, 'alAmalgam', 1); },
  acLunar(G) {
    G.aoe(G.p.x, G.p.z, 3, 20, { elem: 'ice', card: 'alLunar', color: 0xd8e8ff, onHit: e => G.status(e, 'freeze', 2) });
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_ice_shatter', G.p.x, 0.6, G.p.z, { size: 6, life: 1.2, color: 0xeef0ff }); } catch (_) {}   // 3.35.29:用 00GameDevs 錄成的看板圖(只改長相)
  },
  acElectrum(G, c) {
    /* 金光順時針、銀光逆時針,跟著人繞身旁轉一圈;掃到的怪各吃一次 */
    arcSpinBeam(G, c.aim, -1, 10, 1.1, 4, 42, { color: 0xffd860, elem: 'holy', card: 'alElectrum', sheet: 'laser_beam', sheetColor: 0xffe08a });
    arcSpinBeam(G, c.aim, 1, 10, 1.1, 4, 42, { color: 0xd8e8ff, elem: 'ice', card: 'alElectrum', sheet: 'laser_beam', sheetColor: 0xe0ecff });
  },
  acMidas(G, c) {
    gdTrail(G, G.shoot({ ang: c.aim, dmg: 45, elem: 'holy', color: 0xffd040, speed: 16, pierce: 99, life: 1, size: 1.4, glyph: '金', card: 'alMidas',
      onHit: e => { G.dropGold(e.x, e.z, 2); if ((c._mf = (c._mf || 0) + 1) <= 4) try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_fireworks_bloom', e.x, 1, e.z, { size: 2.6, life: 1, color: 0xffe0a0 }); } catch (_) {} } }), 'gd_electric_magic_arrow_strike', 3, 0xffe080);   // 3.35.33:用 00GameDevs 錄成的看板圖(只改長相)   // 3.36.16:子彈本體跟著特效庫的飛彈(只改長相)
  },

  /* ═════════ 同階段反應(2 張) ═════════ */
  acStage2(G, c) {
    const st = c.def.st, id = c.def.id;
    if (st === 'nigredo') {
      const pt = arcTargetPoint(G, c.aim, 4);
      G.zone({ x: pt.x, z: pt.z, r: 3, life: 4, tick: 0.5, color: 0x7a5aa8,
        onEnemy: e => { G.damage(e, 7, { elem: 'poison', src: 'card', card: id }); G.status(e, 'vuln', 0.7, 0.15); } });
    } else if (st === 'albedo') {
      G.heal(12);
      G.aoe(G.p.x, G.p.z, 4, 14, { elem: 'holy', card: id, color: 0xe8f4ff,
        onHit: e => G.knock(e, Math.atan2(e.x - G.p.x, e.z - G.p.z), 1.5) });
    } else if (st === 'citrin') {
      const pt = arcTargetPoint(G, c.aim, 4);
      arcPull(G, pt.x, pt.z, 5, 4);
      G.later.push({ t: 0.2, fn: () => G.aoe(pt.x, pt.z, 2, 30, { elem: 'holy', card: id, color: 0xf0c040 }) });
    } else {
      ArcFx.alMultiply(G, c, 6, 14, id, 1);
    }
  },

  /* ═════════ 大招 ═════════ */
  acStone(G) {
    if (G.run) G.run.stones = (G.run.stones || 0) + 1;
    G.heal(Math.round(G.stat('Max_HP') * 0.3));
    G.addShield(30);
    G.ringMark(G.p.x, G.p.z, 2, 0xffd860, 0.8);
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_sacred_relic_descent', G.p.x, 1.2, G.p.z, { size: 7, life: 1.4 }); } catch (_) {}   // 3.36.15:大招用特效庫看板圖(只改長相)
    G.later.push({ t: 0.3, fn: () => { try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_shockwave', G.p.x, 0.5, G.p.z, { size: 12, life: 0.9, color: 0xffe08a }); } catch (_) {} } });
    for (let k = 1; k <= 3; k++) G.later.push({ t: k * 0.15, fn: () => G.shock(G.p.x, G.p.z, k * 4, 0xffd860) });
    G.enemies.slice().forEach(e => { if (e.spawn <= 0) G.damage(e, 50, { elem: 'holy', src: 'card', card: 'alStone' }); });
    G.shake = 0.4;
  },
  acStage3(G, c) {
    const st = c.def.st, id = c.def.id;
    const R = Math.max(G.W, G.H) * 1.2;
    if (st === 'nigredo') {
      G.zone({ x: 0, z: 0, r: R, life: 5, tick: 1, color: 0x7a5aa8, spin: 0.3,
        onEnemy: e => { G.damage(e, 12, { elem: 'poison', src: 'card', card: id }); G.status(e, 'vuln', 1.2, 0.25); } });
    } else if (st === 'albedo') {
      G.enemies.slice().forEach(e => {
        if (e.spawn > 0) return;
        G.damage(e, 40, { elem: 'holy', src: 'card', card: id });
        if (e.hp > 0) G.status(e, 'freeze', 1.5);
      });
      G.shock(G.p.x, G.p.z, 10, 0xffffff);
      G.heal(20);
    } else if (st === 'citrin') {
      for (let i = 0; i < 8; i++) {
        G.orbitAdd({ group: 'alSun', life: 6, rad: 2, speed: 2.6, color: 0xffd040, size: 0.8, path: 'breathe', knock: 1.2,
          onTouch: e => { G.damage(e, 20, { elem: 'holy', src: 'card', card: id }); alGoldOnKill(G, e, 1); } });
      }
    } else {
      G.p.phoenix = G.time + 5;
      G.buff('phoenix', 5, { icon: '🔥' });
      [-1, 0, 1].forEach(k => G.shoot({ ang: c.aim + k * 0.25, dmg: 60, elem: 'fire', color: 0xff6030, speed: 14, pierce: 99,
        life: 1.8, size: 1.8, r: 0.9, ignoreWalls: true, glyph: '鳳', card: id }));
    }
    G.shake = 0.35;
  },
  /* v2.9.6 補的兩個大招 */
  acOpus(G) {
    G.enemies.forEach(e => { if (e.spawn <= 0) G.status(e, 'slow', 3, 0.6); });
    G.shock(G.p.x, G.p.z, 12, 0x8a8aa0);
    G.later.push({ t: 1, fn: () => {
      G.enemies.slice().forEach(e => {
        if (e.spawn > 0) return;
        G.damage(e, 90, { elem: 'holy', src: 'card', card: 'alOpus' });
        alGoldOnKill(G, e, 3);
      });
      G.shock(G.p.x, G.p.z, 12, 0xffd040);
      G.shake = 0.4;
    } });
  },
  acWedding(G) {
    G.heal(20);
    /* 3.19.2:日王月后沿 8 字形交錯飛,碰到的怪推開(不另外算傷害) */
    const pair = { group: 'alWedding', life: 6, rad: 1.5, speed: 2.4, size: 1, path: 'eight', knock: 1.2, hitR: 0.55, onTouch: () => {} };
    const sun = G.orbitAdd(Object.assign({ color: 0xffb040 }, pair));
    const moon = G.orbitAdd(Object.assign({ color: 0xd8e8ff }, pair));
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('sun_crow_flame', sun.x, 1, sun.z, { size: 1.8, loop: true, life: 6, track: () => (G.orbit.indexOf(sun) >= 0 ? { x: sun.x, z: sun.z } : null) }); } catch (_) {}   // 3.36.15:大招用特效庫看板圖(只改長相)
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_energy_vortex', moon.x, 1, moon.z, { size: 1.8, loop: true, life: 6, color: 0xd8e8ff, track: () => (G.orbit.indexOf(moon) >= 0 ? { x: moon.x, z: moon.z } : null) }); } catch (_) {}
    G.zone({ follow: true, x: G.p.x, z: G.p.z, r: 0.01, life: 6, tick: 0.4, color: 0xffd860,
      onTick: z => {
        const isSun = (z.n = (z.n || 0) + 1) % 2 === 1;
        const o = isSun ? sun : moon;
        const t = G.nearest(o.x, o.z, 10);
        if (!t) return;
        G.shoot({ x: o.x, z: o.z, ang: Math.atan2(t.x - o.x, t.z - o.z), dmg: 20, elem: isSun ? 'fire' : 'ice',
          color: isSun ? 0xffb040 : 0xd8e8ff, speed: 15, size: 0.7, homing: true, glyph: isSun ? '☉' : '☽', card: 'alWedding',
          onHit: e => { if (!isSun) G.status(e, 'slow', 1, 0.3); } });
      } });
    G.shake = 0.2;
  }
});

/* ═════════ 兩派專用遺物 ═════════ */
const GZ_STEMS = ['jia', 'yi', 'bing', 'ding', 'wu', 'ji', 'geng', 'xin', 'ren', 'gui'];
const GZ_KE = { wood: 'earth', earth: 'water', water: 'fire', fire: 'metal', metal: 'wood' };   // 剋
const GZ_SAN = ['gzSanWater', 'gzSanWood', 'gzSanFire', 'gzSanMetal'];
const GZ_HE5 = ['gzHeEarth', 'gzHeMetal', 'gzHeWater', 'gzHeWood', 'gzHeFire'];
const GZ_HE6 = ['gzRatOx', 'gzTigerPig', 'gzRabbitDog', 'gzDragonRooster', 'gzSnakeMonkey', 'gzHorseGoat'];
const AL_TRANS = ['alPewter', 'alSteel', 'alBronze', 'alAmalgam', 'alLunar', 'alElectrum', 'alMidas'];
/* 某張牌或組合(id)的五行 */
function gzWx(id) {
  const c = ARC_GANZHI.find(x => x.id === id);
  if (c) return c.cat;
  const k = ARC_GANZHI_COMBOS.find(x => x.id === id);
  return k ? k.el : null;
}
const gzIsStem = id => GZ_STEMS.indexOf(id) >= 0;
const gzIsBranch = id => !gzIsStem(id) && ARC_GANZHI.some(x => x.id === id);
/* 煉金術:這張牌(或同階段組合)屬於哪一類 */
function alCatOf(id) {
  const c = ARC_ALCHEMY.find(x => x.id === id);
  if (c) return c.cat;
  const k = ARC_ALCHEMY_COMBOS.find(x => x.id === id);
  return k && k.st ? k.st : null;
}
const alSingleCat = c => c.kind === 'single' ? c.def.cat : (c.def.st || null);

Object.assign(ArcRelicFx, {
  /* ═══ 天干地支・固定 ═══ */
  gzWheel: {},                                   // 效果寫在 03b-combat.js 的連擊加成裡
  gzKeRing: {
    onCast(G, R, c) {
      if (!c.wx || !c.prevWx || GZ_KE[c.wx] !== c.prevWx) return;
      const t = arcNear(G, G.p.x, G.p.z, 9);
      if (!t) return;
      G.bolt(G.p.x, G.p.z, t.x, t.z, GZ_C[c.wx]);
      G.damage(t, 18, { elem: 'true', src: 'relic' });
    }
  },
  gzSeed: {
    onCast(G, R, c) {
      if (c.wx !== 'wood') return;
      G.zone({ x: G.p.x, z: G.p.z, r: 1.6, life: 2, tick: 0.3, relic: true, color: GZ_C.wood,
        onEnemy: e => G.status(e, 'slow', 0.5, 0.4) });
    }
  },
  gzCrowFeather: {
    onHit(G, R, e, i) {
      if (i.src === 'relic' || gzWx(i.card) !== 'fire' || G.rand() >= 0.2) return;
      arcStack(G, e, 'burn', 2);
    }
  },
  gzSoilJar: { onCast(G, R, c) { if (c.kind === 'single' && c.wx === 'earth') G.addShield(3); } },
  gzHilt: {
    onCast(G, R, c) {
      if (c.wx !== 'metal') return;
      const t = arcNear(G, G.p.x, G.p.z, 10);
      arcRelicShot(G, { ang: t ? arcAngTo(G, t) : c.aim, dmg: 12, elem: 'phys', color: GZ_C.metal, speed: 17, pierce: 2, glyph: '劍' });
    }
  },
  gzKunScale: {
    onHit(G, R, e, i) { if (i.src !== 'relic' && gzWx(i.card) === 'water' && e.hp > 0) G.status(e, 'wet', 3, 0.3); }
  },
  /* 12/21:原本 20% 立刻補一張牌,改成敲鈴震一圈 */
  gzBell: {
    onCast(G, R, c) {
      if (!c.flow || G.rand() >= 0.2) return;
      G.aoe(G.p.x, G.p.z, 2.5, 15, { elem: 'phys', src: 'relic', color: GZ_C.metal, onHit: e => { if (!e.boss) G.status(e, 'stun', 0.5); } });
    }
  },
  gzBrush: {
    preCast(G, R) {
      if (!R.st.ready) return;
      R.st.ready = false;
      G.addBoost({ dmg: 1.45 });
      G.puff(G.p.x, G.p.z, 0xff5a4a, 1.2);
    },
    onCast(G, R) {
      const m = Math.floor((G._gzChain || 0) / 5);
      if (m > (R.st.m || 0)) { R.st.ready = true; ArcUI.dmgNum(G.p.x, G.p.z, '硃筆:下一張 +45%', false, 'fire', 'info'); }
      R.st.m = m;
    }
  },
  gzRedCord: { onCast(G, R, c) { if (GZ_HE6.indexOf(c.def.id) >= 0) G.heal(8); } },
  gzLock: { onCast(G, R, c) { if (GZ_HE5.indexOf(c.def.id) >= 0) G.addShield(15); } },
  gzLuopan: {
    onCast(G, R, c) {
      if (GZ_SAN.indexOf(c.def.id) < 0) return;
      G.p.energy = Math.min(G.stat('Energy_Max'), G.p.energy + 35);
      ArcUI.refresh();
    }
  },
  gzRatPurse: { onPickup(G, R, kind) { if (kind === 'gold' && G.rand() < 0.1) { G.p.gold += 1; ArcUI.refresh(); } } },
  gzYoke: {
    onKnock(G, R, e) { if (G.p.dash && (e._yoke || -9) < G.time - 0.5) { e._yoke = G.time; G.status(e, 'stun', 0.6); } }
  },
  gzTiger: { dmgMod(G, R, v) { return G.p.hp < G.stat('Max_HP') * 0.4 ? v * 1.2 : v; } },
  gzPestle: {
    onRoom(G, R) { if (R.st.floor !== G.floor) { R.st.floor = G.floor; R.st.used = false; } },
    onHurt(G, R) {
      if (R.st.used || G.p.hp <= 0 || G.p.hp >= G.stat('Max_HP') * 0.5) return;
      R.st.used = true;
      G.heal(15);
    }
  },
  gzCollar: {
    onKill(G, R, e) {
      if (G.rand() >= 0.12) return;
      const t = G.nearest(e.x, e.z, 8, x => x !== e);
      if (t) arcRelicShot(G, { x: e.x, z: e.z, ang: arcAngTo(G, t, e), dmg: 16, elem: 'dark', color: 0x9a7ad8, homing: true, glyph: '犬', size: 0.8 });
    }
  },
  gzCrest: {
    onRoom(G) {
      G.later.push({ t: 1.2, fn: () => {
        arcFoes(G).forEach(e => G.status(e, 'stun', 0.8));
        G.shock(G.p.x, G.p.z, 6, 0xffe080);
      } });
    }
  },
  gzPiggy: {
    onPickup(G, R, kind) {
      if (kind !== 'gold') return;
      R.st.n = (R.st.n || 0) + 1;
      if (R.st.n >= 20) { R.st.n = 0; G.addShield(10); }
    }
  },
  gzCandle: {
    tick(G, R, dt) {
      if ((R.st.t = (R.st.t == null ? 10 : R.st.t) - dt) > 0) return;
      const t = arcNear(G, G.p.x, G.p.z, 10);
      if (!t) { R.st.t = 1; return; }
      R.st.t = 10;
      const a = arcAngTo(G, t);
      G.lineMark(G.p.x, G.p.z, a, 9, 0.9, GZ_C.fire, 0.4);
      const v = 45 + 3 * Math.min(25, G._gzChain || 0);
      arcInLine(G, G.p.x, G.p.z, a, 9, 0.9).forEach(e => G.damage(e, v, { elem: 'fire', src: 'relic' }));
    }
  },

  /* ═══ 天干地支・可升級 ═══ */
  gzSpringBud: {
    onHit(G, R, e, i) { if (i.src !== 'relic' && gzWx(i.card) === 'wood' && G.rand() < R.L.p) G.heal(1); }
  },
  gzVermilion: {
    onHit(G, R, e, i) {
      if (i.src === 'relic' || gzWx(i.card) !== 'fire' || (e._verm || -9) > G.time - 1) return;
      e._verm = G.time;
      arcStack(G, e, 'burn', R.L.n);
    }
  },
  gzYellowSeal: { onCast(G, R, c) { if (c.wx === 'earth') G.addShield(R.L.sh); } },
  gzWhiteFang: {
    onHit(G, R, e, i) {
      if (i.src === 'relic' || gzWx(i.card) !== 'metal' || G.rand() >= R.L.p) return;
      G.later.push({ t: 0.15, fn: () => { if (e.hp > 0) { G.arcFx(e.x, e.z, 0, 0.9, GZ_C.metal); G.damage(e, R.L.dmg, { elem: 'phys', src: 'relic' }); } } });
    }
  },
  gzTortoise: {
    onCast(G, R, c) { if (c.wx === 'water') R.st.until = G.time + 3; },
    hurtMod(G, R, v) { return R.st.until > G.time ? v * (1 - R.L.k) : v; }
  },
  gzJiazi: {
    onCast(G, R, c) {
      if (!c.flow || (G._gzChain || 0) < R.L.need) return;
      G._gzChain = 0;
      G.aoe(G.p.x, G.p.z, 3.2, R.L.dmg, { elem: 'true', src: 'relic', color: 0xfff0c0 });
      Object.values(GZ_C).forEach((col, k) => G.later.push({ t: k * 0.06, fn: () => G.shock(G.p.x, G.p.z, 1 + k * 0.5, col) }));
    }
  },
  gzZodiac: {
    onCast(G, R, c) {
      if (c.kind !== 'single' || !gzIsBranch(c.def.id)) return;
      R.st.n = (R.st.n || 0) + 1;
      if (R.st.n < R.L.need) return;
      R.st.n = 0;
      const pick = G.pick(ARC_GANZHI.filter(x => !gzIsStem(x.id)));
      const t = arcNear(G, G.p.x, G.p.z, 10);
      arcRelicShot(G, { ang: t ? arcAngTo(G, t) : c.aim, dmg: R.L.dmg, elem: 'phys', color: GZ_C[pick.cat], homing: true, glyph: pick.glyph, size: 0.9 });
    }
  },
  gzStemCrown: {
    preCast(G, R) { if (R.st.ready) { R.st.ready = false; G.addBoost({ dmg: 1 + R.L.k }); } },
    onCast(G, R, c) {
      if (c.kind !== 'single' || !gzIsStem(c.def.id)) return;
      R.st.n = (R.st.n || 0) + 1;
      if (R.st.n >= R.L.need) { R.st.n = 0; R.st.ready = true; }
    }
  },
  gzTaisui: { dmgMod(G, R, v, e) { return e && (e.elite || e.boss) ? v * (1 + R.L.k) : v; } },
  gzJupiterStaff: {
    onCast(G, R, c) { if (c.flow) { G.p.energy = Math.min(G.stat('Energy_Max'), G.p.energy + R.L.en); ArcUI.refresh(); } }
  },

  /* ═══ 煉金術・固定 ═══ */
  arCrucible: {},                               // 效果寫在 03b-combat.js 的引爆(+20%)
  arAlembic: { onCast(G, R, c) { if (alSingleCat(c) === 'albedo') G.heal(4); } },
  arAthanor: { onCast(G, R, c) { if (c.kind === 'combo' && c.def.ult) G.buff('athanor', 5, { mod: { Armor: 4 }, icon: '🔥' }); } },
  arOuroboros: {},                              // 效果寫在 03b-combat.js 的引爆(打倒時層數傳出去)
  arTablet: { dmgMod(G, R, v, e, o) { return o && AL_TRANS.indexOf(o.card) >= 0 ? v * 1.25 : v; } },
  arMercFlask: {},                              // 效果寫在 03b-combat.js 的持續傷害(每跳 5% 多 1 層)
  arMatch: {
    onHit(G, R, e, i) {
      if (i.src === 'relic' || i.elem !== 'fire' || G.rand() >= 0.15) return;
      G.aoe(e.x, e.z, 1.2, 10, { elem: 'fire', src: 'relic', color: 0xffd040 });
    }
  },
  arSaltRing: {
    onShieldBreak(G) {
      G.zone({ x: G.p.x, z: G.p.z, r: 2.2, life: 3, tick: 0.3, relic: true, color: 0xf0f0ff, follow: true,
        onEnemy: e => G.status(e, 'slow', 0.5, 0.5) });
    }
  },
  arLeadBoots: { hurtMod(G, R, v) { return Math.max(1, v - 1); } },
  arTinCrown: { onRoom(G) { G.addShield(10); } },
  arIronSand: {
    onHit(G, R, e, i) {
      if (i.src === 'relic' || i.elem !== 'phys' || G.rand() >= 0.1) return;
      arcBurst(G, e.x, e.z, 3, 6, { elem: 'phys', color: 0xc08070 });
    }
  },
  arCopperBell: {
    dmgMod(G, R, v, e) {
      if (!e || !e.st) return v;
      const on = k => e.st[k] && e.st[k].t > 0;
      return on('stun') || on('charm') || on('freeze') ? v * 1.2 : v;
    }
  },
  arSilverMirror: {
    onHit(G, R, e, i) {
      if (i.src === 'relic' || !(e.st.freeze && e.st.freeze.t > 0) || (e._mirror || -9) > G.time - 1) return;
      e._mirror = G.time;
      G.aoe(e.x, e.z, 1.3, 15, { elem: 'ice', src: 'relic', color: ARC_ELEM_COLOR.ice });
    }
  },
  arGoldLeaf: { onPickup(G, R, kind) { if (kind === 'gold' && G.rand() < 0.07) G.heal(1); } },
  arRaven: { onHit(G, R, e, i) { if (i.src !== 'relic' && i.elem === 'poison' && e.hp > 0) G.status(e, 'slow', 2, 0.2); } },
  arDove: {
    onRoom(G, R) { if (R.st.floor !== G.floor) { R.st.floor = G.floor; R.st.used = false; } },
    hurtMod(G, R, v) {
      if (R.st.used || v <= 0) return v;
      R.st.used = true;
      G.puff(G.p.x, G.p.z, 0xffffff, 1.6);
      return 0;
    }
  },
  arPelican: { onKill(G, R, e) { if (G.rand() < 0.06) G.dropHeart(e.x, e.z); } },
  arAsh: {
    onRoom(G, R) { if (R.st.floor !== G.floor) { R.st.floor = G.floor; R.st.used = false; } },
    onHurt(G, R) {
      if (R.st.used || G.p.hp <= 0 || G.p.hp >= G.stat('Max_HP') * 0.25) return;
      R.st.used = true;
      G.aoe(G.p.x, G.p.z, 3, 50, { elem: 'fire', src: 'relic', color: 0xff6030 });
      G.heal(30);
    }
  },
  arDust: { onGoldDrop(G, R, o) { if (G.rand() < 0.25) o.add(1); } },
  arHomunculus: {
    tick(G, R, dt) {
      if ((R.st.t = (R.st.t == null ? 6 : R.st.t) - dt) > 0) return;
      const t = arcNear(G, G.p.x, G.p.z, 10);
      if (!t) { R.st.t = 1; return; }
      R.st.t = 6;
      /* 12/15 改:藥瓶打中再疊 3 層燃燒、中毒或腐蝕(隨機一種) */
      arcRelicShot(G, { ang: arcAngTo(G, t), dmg: 24, elem: 'poison', color: 0x9be060, homing: true, glyph: '⚗', size: 0.8,
        onHit: e => arcStack(G, e, G.pick(['burn', 'poison', 'corrode']), 3) });
    }
  },

  /* ═══ 煉金術・可升級 ═══ */
  arNigredoUrn: {
    onHit(G, R, e, i) {
      if (i.src === 'relic' || alCatOf(i.card) !== 'nigredo' || G.rand() >= R.L.p || (e._urn || -9) > G.time - 1) return;
      e._urn = G.time;
      arcStack(G, e, 'poison', R.L.n);
    }
  },
  arAlbedoVeil: { onCast(G, R, c) { if (alSingleCat(c) === 'albedo') G.addShield(R.L.sh); } },
  arCitrinLens: { preCast(G, R, c) { if (alSingleCat(c) === 'citrin') G.addBoost({ range: 1 + R.L.k }); } },
  arRubedoDrop: { dmgMod(G, R, v, e, o) { return o && o.src !== 'relic' && alCatOf(o.card) === 'rubedo' ? v * (1 + R.L.k) : v; } },
  arTriad: {
    onRoom(G, R) { if (R.st.floor !== G.floor) { R.st.floor = G.floor; R.st.seen = {}; R.st.done = false; } },
    onCast(G, R, c) {
      if (R.st.done) return;
      R.st.seen = R.st.seen || {};
      (c.cards || []).forEach(id => { if (['sulfur', 'azoth', 'salt'].indexOf(id) >= 0) R.st.seen[id] = 1; });
      if (Object.keys(R.st.seen).length < 3) return;
      R.st.done = true;
      arcFoes(G).forEach(e => G.damage(e, R.L.dmg, { elem: 'true', src: 'relic' }));
      G.shock(G.p.x, G.p.z, 8, 0xffd860);
    }
  },
  arLadder: {
    onCast(G, R, c) {
      if (c.kind !== 'single' || c.def.cat !== 'metal') return;
      R.st.n = (R.st.n || 0) + 1;
      if (R.st.n < R.L.need) return;
      R.st.n = 0;
      G.p.gold += R.L.n;
      G.emit('onGold');
      ArcUI.refresh();
    }
  },
  arWheel: {
    onCast(G, R, c) { if (AL_TRANS.indexOf(c.def.id) >= 0) G.buff('alWheel', 4, { mod: { Base_Attack_Multiplier: R.L.k }, icon: '⚙' }); }
  },
  arAquaRegia: {
    onHit(G, R, e, i) { if (i.src !== 'relic' && e.hp > 0 && G.rand() < R.L.p) G.status(e, 'vuln', 3, 0.15); }
  },
  arStoneShard: { onCast(G, R, c) { if (c.kind === 'combo' && c.def.ult) G.heal(R.L.hp); } },
  arGoldRatio: { dmgMod(G, R, v) { return G.p.gold >= 50 ? v * (1 + R.L.k) : v; } }
});
