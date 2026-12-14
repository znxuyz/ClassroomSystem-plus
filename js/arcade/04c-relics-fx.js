/* ============================================
   遊戲大廳 · 秘儀地城 —— 補完遺物的效果(對應 01c-relics.js)

   用到的掛勾(03-engine.js 的 emit):
     tick / onRoom / preCast / onCast / onHit / onKill / onHurt / onLethal
     onDraw(o) 抽牌時可改 o.id   onDash({x,z,ang,dist}) 衝撞與瞬移
     onPickup(kind, k)           onZone(z) / onZoneEnd(z) 流派地形生成與結束
     onCC(e, kind, t)            onShoot(b) 技能射出的子彈
     onAoe(hit, o)               onKnock(e, ang, power)
     onDodge()                   onShieldAbsorb(n)
     dmgMod / hurtMod            G.addBoost({dmg,range,dur}) 這一次施法的加成
   遺物自己打出去的傷害一律 src:'relic',不會再觸發其他遺物。
============================================ */

/* ---------- 小工具 ---------- */
const arcFoes = G => G.enemies.filter(e => e.spawn <= 0 && e.hp > 0);
const arcSchoolZones = G => G.zones.filter(z => !z.relic && !z.mech && z.life > 0);
const arcInZone = (z, x, zz, pad) => Math.hypot(x - z.x, zz - z.z) < z.r + (pad || 0);
/* 每隻怪碰一次的小地形(殘影、殘根、符刃、卦位) */
function arcTouchZone(G, x, z, r, life, dmg, o) {
  const hit = new Set();
  return G.zone(Object.assign({ x, z, r, life, tick: 0.2, relic: true, color: 0xffffff,
    onEnemy: e => { if (hit.has(e)) return; hit.add(e); G.damage(e, dmg, { elem: (o && o.elem) || 'phys', src: 'relic' }); } }, o));
}
/* 從某一點放射出去的小彈 */
function arcBurst(G, x, z, n, dmg, o) {
  const a0 = G.rand() * Math.PI * 2;
  for (let k = 0; k < n; k++) {
    arcRelicShot(G, Object.assign({ x, z, ang: a0 + k / n * Math.PI * 2, dmg, speed: 9, life: 0.45, size: 0.45 }, o));
  }
}
/* 中毒:每秒真實傷害。兩件天蠍遺物共用,同一幀只結算一次 */
function arcPoison(G, e, dps, dur) {
  e._poison = { dps: Math.max(dps, (e._poison && e._poison.until > G.time) ? e._poison.dps : 0), until: G.time + dur, tt: 1 };
  G.puff(e.x, e.z, ARC_ELEM_COLOR.poison || 0x80e060, 1);
}
function arcPoisonTick(G, dt) {
  if (G._poisonAt === G.time) return;
  G._poisonAt = G.time;
  arcFoes(G).forEach(e => {
    const p = e._poison;
    if (!p || p.until < G.time) return;
    if ((p.tt -= dt) <= 0) { p.tt = 1; G.damage(e, p.dps, { elem: 'true', src: 'relic', noCrit: true }); }
  });
}
/* 手上的牌能不能和這張湊成組合(命運之輪軸心、無底布袋) */
function arcComboFit(G, id) {
  const school = G.opt.school || 'rune';
  return G.hand.some(h => h.id && h.id !== id && arcFindCombo(school, [h.id, id]));
}
const arcIsYang = id => { const c = (ARC_DECKS.iching.cards || []).find(x => x.id === id); return c && c.zh === '陽爻'; };
const arcIsYin = id => { const c = (ARC_DECKS.iching.cards || []).find(x => x.id === id); return c && c.zh === '陰爻'; };
const arcHasCard = (c, ids) => c && c.cards && c.cards.some(x => ids.indexOf(x) >= 0);
const arcCastElem = c => (c.def && c.def.elem && c.def.elem !== 'none') ? c.def.elem : null;

Object.assign(ArcRelicFx, {
  /* ═══ 通用・固定 ═══ */
  compass: {
    onRoom(G, R) { R.st.t = 0.5; },
    tick(G, R, dt) {
      if ((R.st.t = (R.st.t || 0) - dt) > 0) return;
      R.st.t = 0.5;
      const e = arcFoes(G).find(x => x.elite && !x._compassSeen);
      if (!e) return;
      e._compassSeen = true; e._compass = true;
      G.ringMark(e.x, e.z, e.r * 1.8, 0xffd060, 1.2);
    },
    onHit(G, R, e, i) {
      if (!e._compass || i.src === 'relic') return;
      e._compass = false;
      G.damage(e, 20, { elem: 'phys', src: 'relic' });
    }
  },
  brokenCrown: {
    onHurt(G, R, amt, from) { if (from && from.boss) { R.st.n = Math.min(3, (R.st.n || 0) + 1); ArcUI.refresh(); } },
    preCast(G, R) {
      if ((R.st.n || 0) < 3) return;
      R.st.n = 0;
      G.addBoost({ dmg: 1.4 });
      G.puff(G.p.x, G.p.z, 0xffd060, 1.6);
    }
  },
  deepLung: {
    init(G, R) { R.mod = { Move_Speed: 0 }; R.st.acc = 0; },
    tick(G, R, dt) {
      const wet = arcSchoolZones(G).some(z => (z.color === ARC_ELEM_COLOR.ice || z.color === ARC_ELEM_COLOR.water)
        && arcInZone(z, G.p.x, G.p.z));
      R.mod.Move_Speed = wet ? 0.6 : 0;
      if (!wet) return;
      if ((R.st.acc += dt) >= 1) { R.st.acc = 0; G.addShield(1); }
    }
  },
  shadowCloak: {
    leave(G, x, z) {
      arcTouchZone(G, x, z, 0.8, 1.5, 14, { elem: 'dark', color: ARC_ELEM_COLOR.dark });
    },
    onDodge(G, R) { this.leave(G, G.p.x, G.p.z); },
    onDash(G, R, o) { this.leave(G, o.x, o.z); }
  },
  copperDice: {
    onRoom(G, R) { R.st.used = false; },
    preCast(G, R) {
      if (R.st.used) return;
      R.st.used = true;
      const k = G.pick(['dmg', 'range', 'dur']);
      G.addBoost({ [k]: 1.3 });
      ArcUI.toast('赤銅骰子:' + { dmg: '傷害', range: '範圍', dur: '持續時間' }[k] + ' +30%');
    }
  },
  boneCup: {
    onKill(G, R, e) { if (e.elite) G.pickup(e.x, e.z, 'bone', 1, { color: 0xf0e8d0 }); },
    onPickup(G, R, kind) { if (kind === 'bone') R.st.n = (R.st.n || 0) + 1; },
    onCast(G, R, c) {
      if (!R.st.n) return;
      R.st.n--;
      for (let k = 0; k < 5; k++) arcRelicShot(G, { ang: c.aim + (k - 2) * 0.18, dmg: 7, color: 0xf0e8d0, speed: 13 });
    }
  },
  lavaCharm: {
    onHit(G, R, e, i) {
      if (i.elem !== 'fire' || i.src === 'relic') return;
      e._lava = (e._lava || 0) + 1;
      if (e._lava < 5 || (e._lavaT || -9) > G.time - 5) return;
      e._lava = 0; e._lavaT = G.time;
      G.zone({ x: e.x, z: e.z, r: 1, life: 3, tick: 1, relic: true, color: 0xff5020,
        onEnemy: t => G.damage(t, 9, { elem: 'fire', src: 'relic' }) });
    }
  },
  frostPin: {
    onHit(G, R, e, i) {
      if (i.elem !== 'ice' || i.src === 'relic' || !(e.st.slow && e.st.slow.t > 0)) return;
      if ((e._pin || -9) > G.time - 0.5) return;
      e._pin = G.time;
      arcBurst(G, e.x, e.z, 3, 6, { elem: 'ice', color: ARC_ELEM_COLOR.ice });
    }
  },
  inkDrop: {
    onCast(G, R, c) {
      if (G.rand() >= 0.08) return;
      const t = G.inCone(c.aim, 9, 0.7);
      const x = t ? t.x : G.p.x + Math.sin(c.aim) * 3, z = t ? t.z : G.p.z + Math.cos(c.aim) * 3;
      G.zone({ x, z, r: 1.5, life: 4, tick: 0.3, relic: true, color: 0x302050,
        onEnemy: e => G.status(e, 'slow', 0.5, 0.25) });
    }
  },
  silverNeedle: {
    init(G, R) { R.st.sum = 0; },
    onHit(G, R, e, i) {
      if (i.src === 'relic') return;
      R.st.sum += i.amt;
      if (R.st.sum < 300) return;
      R.st.sum -= 300;
      const t = arcNear(G, G.p.x, G.p.z);
      if (t) R.st.link = { e: t, until: G.time + 3, tt: 0 };
    },
    tick(G, R, dt) {
      const L = R.st.link;
      if (!L) return;
      if (L.until < G.time || L.e.hp <= 0) { R.st.link = null; return; }
      if ((L.tt -= dt) > 0) return;
      L.tt = 0.25;
      G.bolt(G.p.x, G.p.z, L.e.x, L.e.z, 0xe0e8ff);
      G.damage(L.e, 5, { elem: 'true', src: 'relic', noCrit: true });
    }
  },
  windBoots: {
    init(G, R) { R.st.m = 0; R.st.n = 0; },
    tick(G, R, dt) {
      if (!G.p.moving) { R.st.m = 0; return; }
      if ((R.st.m += dt) >= 2) { R.st.m = 0; R.st.n = Math.min(2, R.st.n + 1); }
    },
    onDash(G, R, o) {
      if (!R.st.n) return;
      R.st.n--;
      arcRelicShot(G, { x: o.x, z: o.z, ang: o.ang, dmg: 16, elem: 'wind', color: ARC_ELEM_COLOR.wind, pierce: 99, speed: 14, life: 0.5, size: 1.1 });
    }
  },
  styxCoin: {
    onHurt(G, R) { R.st.until = G.time + 6; },
    onPickup(G, R, kind) {
      if (kind !== 'gold' || !(R.st.until > G.time)) return;
      R.st.until = 0;
      const over = G.heal(2);
      if (over > 0) G.addShield(over);
    }
  },
  emberSeed: {
    onHit(G, R, e, i) { if (i.elem === 'fire') e._fireT = G.time; },
    onKill(G, R, e) {
      if (!(e._fireT > G.time - 2)) return;
      let from = e;
      const done = new Set([e]);
      for (let k = 0; k < 3; k++) {
        const t = G.nearest(from.x, from.z, 5, x => !done.has(x));
        if (!t) break;
        done.add(t);
        const fx = from.x, fz = from.z;
        G.later.push({ t: k * 0.12, fn: () => {
          if (t.hp <= 0) return;
          G.bolt(fx, fz, t.x, t.z, ARC_ELEM_COLOR.fire);
          G.damage(t, 20, { elem: 'fire', src: 'relic' });
        } });
        from = t;
      }
    }
  },
  foldPage: {
    onRoom(G, R) { R.st.used = false; this.clear(G, R); },
    clear(G, R) { if (R.st.rift) { G.removeMesh(R.st.rift.mark); R.st.rift = null; } },
    onDash(G, R, o) {
      if (R.st.used) return;
      R.st.used = true;
      G.later.push({ t: 0.4, fn: () => {
        this.clear(G, R);
        R.st.rift = { x: G.p.x, z: G.p.z, bx: o.x, bz: o.z, away: false,
          mark: G.ringMark(G.p.x, G.p.z, 0.6, 0xc9a2f0, 999) };
      } });
    },
    tick(G, R) {
      const r = R.st.rift;
      if (!r) return;
      const d = Math.hypot(G.p.x - r.x, G.p.z - r.z);
      if (d > 1.2) r.away = true;
      else if (r.away && d < 0.6 && !G.p.dash) {
        G.puff(G.p.x, G.p.z, 0xc9a2f0, 1.4);
        G.p.x = r.bx; G.p.z = r.bz; G.p.moveTarget = null;
        G.puff(G.p.x, G.p.z, 0xc9a2f0, 1.4);
        this.clear(G, R);
      }
    }
  },
  fateShard: {
    onDraw(G, R, o) {
      if (G.rand() >= 0.05) return;
      const h = G.hand.find(x => !x.id);
      if (!h) return;
      h.id = o.id; h.t = 0;
      ArcUI.toast('命運碎片:多複製了一張');
    }
  },

  /* ═══ 通用・可升級 ═══ */
  bottomless: {
    init(G, R) { R.st.n = 0; },
    onCast(G, R, c) {
      R.st.n += c.cards.length;
      if (R.st.n >= R.L.need) { R.st.n -= R.L.need; R.st.ready = true; }
    },
    tick(G, R) {
      if (!R.st.ready) return;
      const h = G.hand.find(x => !x.id);
      if (!h) return;
      R.st.ready = false;
      const a = G.drawCard(), b = G.drawCard();
      const keepB = !arcComboFit(G, a) && arcComboFit(G, b);
      h.id = keepB ? b : a; h.t = 0;
      G.deck.unshift(keepB ? a : b);
      ArcUI.refreshHand();
    }
  },
  nibelung: {
    onGold(G, R) { R.st.ready = true; },
    onCast(G, R, c) {
      if (!R.st.ready) return;
      R.st.ready = false;
      for (let k = 0; k < R.L.n; k++) {
        arcRelicShot(G, { ang: c.aim + (k - (R.L.n - 1) / 2) * 0.15, dmg: R.L.dmg, color: ARC_ELEM_COLOR.gold || 0xffd060, speed: 14 });
      }
    }
  },
  lokiMask: {
    init(G, R) { R.st.t = 3; },
    tick(G, R, dt) {
      if ((R.st.t -= dt) > 0 || !arcFoes(G).length) return;
      R.st.t = R.L.every;
      const a = G.rand() * Math.PI * 2;
      const pos = { x: G.p.x + Math.sin(a) * 2.2, z: G.p.z + Math.cos(a) * 2.2 };
      if (G.blocked(pos.x, pos.z, 0.5)) { pos.x = G.p.x; pos.z = G.p.z; }
      G.decoy(999, R.L.dur, pos);
      G.later.push({ t: R.L.dur, fn: () => G.aoe(pos.x, pos.z, 1.8, R.L.dmg, { elem: 'dark', src: 'relic', color: ARC_ELEM_COLOR.dark }) });
    }
  },
  valkyrie: {
    onDash(G, R, o) {
      const n = R.L.n, len = o.dist || 3;
      for (let k = 0; k < n; k++) {
        const d = len * (k + 1) / (n + 1);
        arcTouchZone(G, o.x + Math.sin(o.ang) * d, o.z + Math.cos(o.ang) * d, 0.8, 1.5, R.L.dmg, { color: 0xe0f0ff });
      }
    }
  },
  tyrBandage: {
    init(G, R) { R.st.acc = 0; },
    onShieldAbsorb(G, R, n) {
      R.st.acc += n * R.L.pct;
      if (R.st.acc < 20) return;
      const v = Math.round(R.st.acc);
      R.st.acc = 0;
      G.aoe(G.p.x, G.p.z, 2.6, v, { elem: 'phys', src: 'relic', color: 0xffe0b0 });
    }
  },
  bifrost: {
    preCast(G, R, c) {
      const el = arcCastElem(c);
      if (!el) return;
      if (R.st.last && R.st.last !== el) {
        const pool = ['fire', 'ice', 'thunder', 'wind', 'holy', 'dark'];
        for (let k = 0; k < R.L.n; k++) {
          const e2 = G.pick(pool);
          G.later.push({ t: 0.05 * k, fn: () => arcRelicShot(G, { ang: c.aim + (G.rand() - 0.5) * 0.8, dmg: R.L.dmg, elem: e2,
            color: ARC_ELEM_COLOR[e2] || 0xffffff, homing: true, speed: 12 }) });
        }
      }
      R.st.last = el;
    }
  },
  goldBrick: {
    init(G, R) { R.st.n = 0; },
    onPickup(G, R, kind) {
      if (kind !== 'gold' || ++R.st.n < R.L.need) return;
      R.st.n = 0;
      for (let k = 0; k < R.L.n; k++) {
        G.orbitAdd({ rad: 1.3, speed: 2.2, life: 30, blocks: true, dmg: 8, color: 0xffd060, size: 0.6, group: 'goldBrick' });
      }
    }
  },
  fenrir: {
    onHit(G, R, e, i) {
      if (i.src === 'relic' || e.boss || G.rand() >= R.L.p || (e._fen || -9) > G.time - 1) return;
      e._fen = G.time;
      G.status(e, 'stun', R.L.dur);
      G.ringMark(e.x, e.z, e.r * 1.4, 0x9098a8, R.L.dur);
      G.damage(e, R.L.dmg, { elem: 'phys', src: 'relic' });
    }
  },

  /* ═══ 盧恩・固定 ═══ */
  jeraRing: {
    onHit(G, R, e, i) {
      if (i.card !== 'jera' || G.rand() >= 0.1) return;
      const a = G.rand() * Math.PI * 2;
      G.zone({ x: e.x + Math.sin(a) * 1.2, z: e.z + Math.cos(a) * 1.2, r: 0.8, life: 2, tick: 0.5, relic: true, color: 0x9be070,
        onEnemy: t => G.damage(t, 5, { elem: 'phys', src: 'relic' }),
        onTick: z => G.spikeFx(z.x, z.z, 0x5a8a3a) });
    }
  },
  othalaStone: {
    tick(G, R, dt) {
      if (!G.zones.some(z => z.ward && arcInZone(z, G.p.x, G.p.z))) { R.st.acc = 0; return; }
      if ((R.st.acc = (R.st.acc || 0) + dt) >= 1) { R.st.acc = 0; G.addShield(1); }
    }
  },
  nauthizNail: {
    onKill(G, R, e) {
      if (!e._cursed) return;
      arcFoes(G).forEach(t => { if (Math.hypot(t.x - e.x, t.z - e.z) < 2 + t.r) G.status(t, 'weaken', 3, 0.2); });
      G.shock(e.x, e.z, 2, ARC_ELEM_COLOR.dark);
    }
  },
  tiwazSheath: {
    preCast(G, R, c) { R.st.go = arcHasCard(c, ['tiwaz']) && G.p.still >= 1; },
    onCast(G, R, c) {
      if (!R.st.go) return;
      R.st.go = false;
      G.later.push({ t: 0.15, fn: () => {
        G.arcFx(G.p.x, G.p.z, c.aim + 0.4, 3, 0xfff0c0, 1.7);
        G.enemies.slice().forEach(e => {
          if (e.spawn > 0) return;
          const dx = e.x - G.p.x, dz = e.z - G.p.z;
          let da = Math.atan2(dx, dz) - c.aim;
          da = Math.abs(Math.atan2(Math.sin(da), Math.cos(da)));
          if (Math.hypot(dx, dz) < 3 + e.r && da < 1.05) G.damage(e, 18, { elem: 'phys', src: 'relic' });
        });
      } });
    }
  },
  sowiloBadge: {
    onHit(G, R, e, i) {
      if (i.card !== 'sowilo') return;
      if ((R.st.n = (R.st.n || 0) + 1) < 4) return;
      R.st.n = 0;
      G.aoe(G.p.x, G.p.z, 2.8, 18, { elem: 'fire', src: 'relic', color: ARC_ELEM_COLOR.fire,
        onHit: t => G.knock(t, Math.atan2(t.x - G.p.x, t.z - G.p.z), 2) });
    }
  },
  runeStone: {
    preCast(G, R, c) {
      const s = R.st.seq = (R.st.seq || []);
      const id = c.cards[0];
      if (s.length >= 2 && s[0] !== s[1]) { G.addBoost({ range: 1.2 }); R.st.seq = []; return; }
      if (s.length && s[s.length - 1] === id) { R.st.seq = [id]; return; }
      s.push(id);
    }
  },
  northKnife: {
    onZone(G, R, z) {
      for (let k = 0; k < 4; k++) {
        const a = k / 4 * Math.PI * 2 + 0.4;
        arcTouchZone(G, z.x + Math.sin(a) * z.r, z.z + Math.cos(a) * z.r, 0.5, 2, 7, { color: 0xd0d8e8 });
      }
    }
  },
  goldScroll: {
    onHit(G, R, e, i) { if (i.card === 'fehu' || i.card === 'goldRain') e._coinT = G.time; },
    onKill(G, R, e) { if (e._coinT > G.time - 0.3) G.pickup(e.x, e.z, 'runeBit', 1, { color: 0xffe9a0 }); },
    onPickup(G, R, kind) {
      if (kind !== 'runeBit') return;
      if ((R.st.n = (R.st.n || 0) + 1) < 5) return;
      R.st.n = 0;
      G.p.energy = Math.min(G.stat('Energy_Max'), G.p.energy + 10);
      ArcUI.refresh();
    }
  },
  yggResin: {
    onZoneEnd(G, R, z) {
      if (z.follow) return;
      arcTouchZone(G, z.x, z.z, z.r, 2, 12, { color: 0x8a6a3a });
    }
  },
  winterHorn: {
    onCast(G, R, c) { if (arcHasCard(c, ['isa', 'hagalaz'])) R.st.ready = true; },
    onHit(G, R, e, i) {
      if (!R.st.ready || i.elem !== 'fire' || i.src === 'relic') return;
      R.st.ready = false;
      G.damage(e, 15, { elem: 'fire', src: 'relic' });
    }
  },
  hunterEye: {
    onShoot(G, R, b) {
      if (!b.homing) return;
      const t = arcFoes(G).sort((a, c) => a.hp - c.hp)[0];
      if (t) { b.homing = t; t._hunt = true; }
    },
    onHit(G, R, e, i) {
      if (!e._hunt || i.src === 'relic') return;
      e._hunt = false;
      G.damage(e, 10, { elem: 'phys', src: 'relic' });
    }
  },

  /* ═══ 盧恩・可升級 ═══ */
  deadBranch: {
    tick(G, R, dt) {
      arcSchoolZones(G).forEach(z => {
        if ((z._branch = (z._branch == null ? 2 : z._branch) - dt) > 0) return;
        z._branch = 2;
        arcBurst(G, z.x, z.z, R.L.n, R.L.dmg, { color: 0x8a6a3a, life: 0.35 + z.r * 0.05 });
      });
    }
  },
  goldBoar: {
    onDash(G, R, o) {
      if (!arcHasCard(G._castCtx, ['uruz'])) return;
      for (let k = 0; k < R.L.n; k++) {
        const side = (k - (R.L.n - 1) / 2) * 0.7;
        const x = o.x + Math.cos(o.ang) * side, z = o.z - Math.sin(o.ang) * side;
        arcRelicShot(G, { x, z, ang: o.ang, dmg: R.L.dmg, color: 0xffc940, pierce: 99, speed: 14, life: 0.55, size: 1.2 });
      }
    }
  },
  heimdall: {
    onCast(G, R, c) {
      if (!arcHasCard(c, ['isa', 'hagalaz'])) return;
      const t = arcNear(G, G.p.x, G.p.z, 10);
      if (!t) return;
      const m = G.ringMark(t.x, t.z, 1.1, 0xb0e0ff, 0.5);
      G.later.push({ t: 0.5, fn: () => {
        G.removeMesh(m);
        G.bolt(t.x, t.z + 0.01, t.x, t.z, ARC_ELEM_COLOR.thunder);
        G.aoe(t.x, t.z, 1.1, R.L.dmg, { elem: 'thunder', src: 'relic', color: 0xb0e0ff, onHit: e => G.status(e, 'slow', 1.5, 0.3) });
      } });
    }
  },
  gungnir: {
    onShoot(G, R, b) {
      if (b.homing || b.pierce >= 99) return;
      b.pierce += R.L.n;
      const keep = R.L.keep, hit0 = b.onHit;
      b.onHit = (e, bb) => { if (hit0) hit0(e, bb); bb.dmg = Math.max(1, Math.round(bb.dmg * keep)); };
    }
  },
  bragiHarp: {
    onCast(G, R) {
      if ((R.st.n = (R.st.n || 0) + 1) < R.L.need) return;
      R.st.n = 0;
      const t = arcNear(G, G.p.x, G.p.z);
      if (!t) return;
      arcRelicShot(G, { ang: arcAngTo(G, t), homing: t, dmg: R.L.dmg, elem: 'wind', color: 0xe8d0ff, speed: 13,
        onHit: e => { if (!e.boss) { e.windup = false; e.winding = 0; G.status(e, 'stun', 0.3); } } });
    }
  },

  /* ═══ 塔羅・固定 ═══ */
  blankCard: {
    onRoom(G, R) { R.st.used = false; },
    onCast(G, R, c) {
      if (R.st.used || c.cards.length < 3) return;
      R.st.used = true;
      const h = G.hand.find(x => !x.id);
      if (!h) return;
      h.id = G.pick(c.cards); h.t = 0;
      ArcUI.refreshHand();
      ArcUI.toast('愚者的空白牌:返還一張');
    }
  },
  moonVeil: {
    init(G, R) { R.st.t = 8; },
    tick(G, R, dt) {
      if ((R.st.t -= dt) > 0) return;
      R.st.t = 8;
      const t = arcNear(G, G.p.x, G.p.z, 10);
      if (t) G.ringMark(t.x, t.z, t.r * 1.6, 0xc8d8ff, 0.8);
      G.addShield(1);
    }
  },
  empressCup: {
    onAoe(G, R, hit) {
      R.st.n = (R.st.n || 0) + hit.length;
      while (R.st.n >= 3) {
        R.st.n -= 3;
        const over = G.heal(1);
        if (over > 0) G.addShield(1);
      }
    }
  },
  emperorRod: {
    onRoom(G, R) { R.st.used = false; },
    onCC(G, R, e, kind) {
      if (R.st.used || kind === 'slow') return;
      R.st.used = true;
      if (e.boss) G.status(e, 'slow', 2, 0.25);
      else { const cur = e.st[kind]; if (cur) cur.t += 1.2; else G.status(e, 'stun', 1.2); }
      G.ringMark(e.x, e.z, e.r * 1.5, 0xf2c85a, 1.2);
    }
  },
  twinRing: {
    onHit(G, R, e, i) {
      if (i.src === 'relic') return;
      if (R.st.last === e && R.st.t > G.time - 3) {
        R.st.last = null;
        const t = G.nearest(e.x, e.z, 10, x => x !== e);
        if (t) arcRelicShot(G, { x: e.x, z: e.z, ang: arcAngTo(G, t, e), homing: t, dmg: 14, elem: 'holy', color: 0xff9ac8 });
      } else { R.st.last = e; R.st.t = G.time; }
    }
  },
  chariotWheel: {
    tick(G, R, dt) {
      if ((R.st.cd = (R.st.cd || 0) - dt) > 0 || !(G.p.moving || G.p.dash)) return;
      const hit = arcFoes(G).filter(e => Math.hypot(e.x - G.p.x, e.z - G.p.z) < e.r + 1);
      if (!hit.length) return;
      R.st.cd = 0.4;
      hit.forEach(e => G.damage(e, 10, { elem: 'phys', src: 'relic' }));
      G.puff(G.p.x, G.p.z, 0xf2c85a, 1);
    }
  },
  hermitLamp: {
    tick(G, R, dt) {
      const foes = arcFoes(G);
      if (!foes.length || foes.some(e => e._lamp)) return;
      if (foes.some(e => Math.hypot(e.x - G.p.x, e.z - G.p.z) < 4)) { R.st.q = 0; return; }
      if ((R.st.q = (R.st.q || 0) + dt) < 2) return;
      R.st.q = 0;
      const far = foes.sort((a, b) => Math.hypot(b.x - G.p.x, b.z - G.p.z) - Math.hypot(a.x - G.p.x, a.z - G.p.z))[0];
      far._lamp = true;
      G.ringMark(far.x, far.z, far.r * 1.7, 0xffe080, 1.5);
    },
    onHit(G, R, e, i) {
      if (!e._lamp || i.src === 'relic') return;
      e._lamp = false;
      G.damage(e, 20, { elem: 'holy', src: 'relic' });
    }
  },
  wheelAxle: {
    onCast(G, R, c) {
      R.st.n = (R.st.n || 0) + c.cards.length;
      if (R.st.n < 5) return;
      R.st.n -= 5;
      const cds = G.relics.filter(x => x !== R && x.st && x.st.cd > 0);
      if (!cds.length) return;
      G.pick(cds).st.cd = 0;
      G.puff(G.p.x, G.p.z, 0xd0c0ff, 1.2);
    }
  },
  hangedKnot: {
    preCast(G, R) {
      if (G.p.still < 1) return;
      G.addBoost({ dmg: 1.25 });
      G.puff(G.p.x, G.p.z, 0xb0c8ff, 1.6);
    }
  },
  obsidianScythe: {
    onKill(G, R, e) {
      if (G.pickups.filter(k => k.kind === 'soul').length >= 2) return;
      G.pickup(e.x, e.z, 'soul', 1, { color: 0x9050d0 });
    },
    onPickup(G, R, kind) { if (kind === 'soul') R.st.n = Math.min(3, (R.st.n || 0) + 1); },
    onCast(G, R, c) {
      if (!R.st.n) return;
      R.st.n--;
      [-0.25, 0.25].forEach(d => arcRelicShot(G, { ang: c.aim + d, dmg: 6, elem: 'dark', color: 0xe0d8f0, speed: 14 }));
    }
  },
  twoVials: {
    preCast(G, R, c) {
      const el = arcCastElem(c);
      if (!el) return;
      if (R.st.last && R.st.last !== el) {
        G.zone({ x: G.p.x, z: G.p.z, r: 1.6, life: 2, tick: 0.5, relic: true, color: 0xc0a0ff,
          onTick: z => { if (arcInZone(z, G.p.x, G.p.z)) G.addShield(1); } });
      }
      R.st.last = el;
    }
  },
  devilChain: {
    onHit(G, R, e, i) {
      if (i.src === 'relic') return;
      const L = R.st.link;
      if (L && L.until > G.time) {
        const other = e === L.a ? L.b : e === L.b ? L.a : null;
        if (other && other.hp > 0) {
          G.bolt(e.x, e.z, other.x, other.z, 0xc04040);
          G.damage(other, Math.max(1, Math.round(i.amt * 0.3)), { elem: 'true', src: 'relic', noCrit: true });
        }
        return;
      }
      if (G.rand() >= 0.12) return;
      const b = G.nearest(e.x, e.z, 5, x => x !== e);
      if (b) R.st.link = { a: e, b, until: G.time + 2 };
    }
  },
  wishBottle: {
    preCast(G, R) { R.st.left = 2; },
    onHit(G, R, e, i) {
      if (i.src === 'relic' || !/star/i.test(i.card || '') || !(R.st.left > 0)) return;
      R.st.left--;
      G.pickup(e.x, e.z, 'energy', 3);
    }
  },
  sunFeather: {
    onHit(G, R, e, i) {
      if (i.src === 'relic' || (i.elem !== 'fire' && i.elem !== 'holy')) return;
      if (R.st.ready) {
        R.st.ready = false;
        G.aoe(e.x, e.z, 1.5, 20, { elem: 'holy', src: 'relic', color: 0xffd060 });
        return;
      }
      if ((R.st.n = (R.st.n || 0) + 1) >= 5) { R.st.n = 0; R.st.ready = true; }
    }
  },

  /* ═══ 塔羅・可升級 ═══ */
  wheelHub: {
    onCast(G, R, c) {
      R.st.n = (R.st.n || 0) + c.cards.length;
      if (R.st.n >= R.L.need) { R.st.n -= R.L.need; R.st.ready = true; }
    },
    onDraw(G, R, o) {
      if (!R.st.ready || arcComboFit(G, o.id)) return;
      const pick = G.S.cards.map(c => c.id).find(id => arcComboFit(G, id));
      if (!pick) return;
      R.st.ready = false;
      G.deck.unshift(o.id);
      o.id = pick;
    }
  },
  magicHat: {
    onHit(G, R, e, i) {
      if (i.card !== 'magician') return;
      const a0 = G.rand() * Math.PI * 2;
      for (let k = 0; k < R.L.n; k++) {
        const el = G.pick(ARC_TRI_ELEM);
        arcRelicShot(G, { x: e.x, z: e.z, ang: a0 + k / R.L.n * Math.PI * 2, dmg: R.L.dmg, elem: el,
          color: ARC_ELEM_COLOR[el], speed: 10, life: 0.6, size: 0.5 });
      }
    }
  },
  chronosGlass: {
    onCast(G, R, c) { if (arcHasCard(c, ['world'])) G.bt += R.L.add; }
  },
  ironCrown: {
    onCast(G, R, c) {
      if (!arcHasCard(c, ['emperor'])) return;
      const x = G.p.x, z = G.p.z, L = R.L;
      G.zone({ x, z, r: 2.6, life: L.dur, tick: 0.3, relic: true, color: 0xf2c85a, spin: 0.5,
        onEnemy: e => { if (!e.boss) G.status(e, 'slow', 0.4, L.slow); },
        onTick: zz => {
          if (arcInZone(zz, G.p.x, G.p.z)) G.buff('ironCrown', 0.35, { mod: { Armor: L.arm }, icon: '♛' });
        } });
    }
  },
  devilScroll: {
    preCast(G, R, c) {
      if (c.kind !== 'combo' || G.p.hp <= R.L.hp + 1) return;
      G.p.hp -= R.L.hp;
      G.addBoost({ dmg: 1 + R.L.pct });
      G.puff(G.p.x, G.p.z, 0xc04040, 1.2);
      ArcUI.refresh();
    }
  },
  stardust: {
    onAoe(G, R, hit, o) {
      if (!/star/i.test(o.card || '')) return;
      for (let k = 0; k < R.L.n; k++) {
        G.later.push({ t: 0.15 + k * 0.12, fn: () => {
          const t = G.nearest(o.x + (G.rand() - 0.5) * 3, o.z + (G.rand() - 0.5) * 3, 4);
          const x = t ? t.x : o.x + (G.rand() - 0.5) * 3, z = t ? t.z : o.z + (G.rand() - 0.5) * 3;
          G.aoe(x, z, 0.8, R.L.dmg, { elem: 'holy', src: 'relic', color: 0x7fd8ff });
        } });
      }
    }
  },

  /* ═══ 易經・固定 ═══ */
  qianPivot: {
    onCast(G, R, c) {
      if (arcHasCard(c, ['li'])) R.st.kanWide = true;
      if (arcHasCard(c, ['kan'])) R.st.liExtra = true;
    },
    onShoot(G, R, b) {
      if (b.card !== 'kan' || !R.st.kanWide) return;
      R.st.kanWide = false;
      b.r *= 1.3;
      b.mesh.scale.setScalar(1.3);
    },
    onAoe(G, R, hit, o) {
      if (o.card !== 'li' || !R.st.liExtra) return;
      R.st.liExtra = false;
      const t = G.nearest(o.x, o.z, 6, e => hit.indexOf(e) < 0) || hit[0];
      if (!t) return;
      const x = t.x, z = t.z;
      G.later.push({ t: 0.2, fn: () => G.aoe(x, z, 1.2, 24, { elem: 'fire', src: 'relic', color: ARC_ELEM_COLOR.fire }) });
    }
  },
  kunPillar: {
    onZone(G, R, z) {
      if (z.follow) return;
      G.spikeFx(z.x, z.z, 0xb0a080);
      G.aoe(z.x, z.z, z.r, 10, { elem: 'phys', src: 'relic', onHit: e => { if (!e.boss) G.status(e, 'stun', 1.5); } });
    }
  },
  xunCharm: {
    init(G, R) { R.mod = { Move_Speed: 0 }; },
    tick(G, R) { R.mod.Move_Speed = arcSchoolZones(G).some(z => arcInZone(z, G.p.x, G.p.z)) ? 0.8 : 0; }
  },
  kanMirror: {
    onHit(G, R, e, i) {
      if (i.card !== 'kan' || (R.st.m && !R.st.m.dead)) return;
      R.st.m = G.orbitAdd({ rad: 1, speed: 2.4, life: 8, blocks: true, color: ARC_ELEM_COLOR.water, size: 0.8 });
    }
  },
  liSpark: {
    onHit(G, R, e, i) {
      if (i.card !== 'li') return;
      if ((e._liN = (e._liN || 0) + 1) < 3) return;
      e._liN = 0;
      arcBurst(G, e.x, e.z, 3, 5, { elem: 'fire', color: ARC_ELEM_COLOR.fire });
    }
  },
  duiBell: {
    onHit(G, R, e, i) {
      if (i.src === 'relic' || G.rand() >= 0.15) return;
      G.shock(e.x, e.z, 1.2, 0xc0e0ff);
      if (e.boss) G.damage(e, 8, { elem: 'wind', src: 'relic' });
      else { e.windup = false; e.winding = 0; G.status(e, 'stun', 0.5); }
    }
  },
  baguaCompass: {
    onCast(G, R, c) {
      if (c.kind !== 'combo') return;
      const yang = c.cards.filter(arcIsYang).length, yin = c.cards.filter(arcIsYin).length;
      const n = Math.max(2, Math.min(4, 2 + Math.abs(yang - yin)));
      for (let k = 0; k < n; k++) {
        const side = G.rand() < 0.5;
        const x = side ? (G.rand() < 0.5 ? -1 : 1) * (G.W - 1.2) : (G.rand() - 0.5) * 2 * (G.W - 1.2);
        const z = side ? (G.rand() - 0.5) * 2 * (G.H - 1.2) : (G.rand() < 0.5 ? -1 : 1) * (G.H - 1.2);
        arcTouchZone(G, x, z, 0.9, 6, 12, { color: 0xe0d090, spin: 1.5 });
      }
    }
  },
  hetuScroll: {
    tick(G, R) {
      arcSchoolZones(G).forEach(z => {
        z._hetu = z._hetu || 0;
        if (z._hetu >= 3 || z.dmgSum < 100 * (z._hetu + 1)) return;
        z._hetu++;
        G.aoe(z.x, z.z, z.r, 20, { elem: 'true', src: 'relic', color: 0xfff0c0 });
      });
    }
  },
  fuxiKnot: {
    onCC(G, R, e, kind, t) {
      if (e.boss) return;
      const o = G.nearest(e.x, e.z, 6, x => x !== e && !x.boss);
      if (!o) return;
      G.bolt(e.x, e.z, o.x, o.z, 0xd0c090);
      G.status(o, kind, t * 0.2, e.st[kind] && e.st[kind].p);
    }
  },
  heartMirror: {
    onHurt(G, R, amt, from, o) { if (o && o.elem && o.elem !== 'phys') R.st.ready = true; },
    preCast(G, R) {
      if (!R.st.ready) return;
      R.st.ready = false;
      G.addShield(12);
    }
  },
  baguaChain: {
    tick(G, R, dt) {
      if ((R.st.t = (R.st.t || 0) - dt) > 0) return;
      R.st.t = 0.25;
      const zs = arcSchoolZones(G);
      if (zs.length < 2) return;
      arcFoes(G).forEach(e => {
        if ((e._bc || -9) > G.time - 4) return;
        if (zs.filter(z => arcInZone(z, e.x, e.z, e.r)).length < 2) return;
        e._bc = G.time;
        G.status(e, 'stun', 1);
        G.damage(e, 15, { elem: 'phys', src: 'relic' });
        G.ringMark(e.x, e.z, e.r * 1.5, 0xe0d090, 1);
      });
    }
  },
  yinBlade: {
    onCast(G, R, c) { if (arcHasCard(c, ['kan'])) R.st.until = G.time + 0.8; },
    onKnock(G, R, e, ang, power) {
      if (!(R.st.until > G.time) || (e._yb || -9) > G.time - 0.6) return;
      const d = power * 1.6;
      if (!G.blocked(e.x + Math.sin(ang) * d, e.z + Math.cos(ang) * d, e.r)) return;
      e._yb = G.time;
      G.later.push({ t: 0.2, fn: () => { if (e.hp > 0) { G.puff(e.x, e.z, ARC_ELEM_COLOR.water, 1.2); G.damage(e, 12, { elem: 'phys', src: 'relic' }); } } });
    }
  },
  yangSoul: {
    onHit(G, R, e, i) {
      if (i.card !== 'li') { if (i.elem === 'fire') e._fireT = G.time; return; }
      const burning = e._fireT > G.time - 3;
      e._fireT = G.time;
      if (!burning) return;
      G.zone({ x: e.x, z: e.z, r: 1.2, life: 1.2, tick: 0.4, relic: true, color: ARC_ELEM_COLOR.fire,
        onEnemy: t => G.damage(t, 6, { elem: 'fire', src: 'relic' }) });
    }
  },
  taijiFlow: {
    onZoneEnd(G, R, z) {
      const v = Math.round(z.dmgSum * 0.2);
      if (v < 3) return;
      G.aoe(z.x, z.z, z.r + 0.6, v, { elem: 'water', src: 'relic', color: 0xa0e0ff });
    }
  },

  /* ═══ 易經・可升級 ═══ */
  taijiSeal: {
    onHit(G, R, e, i) {
      if (i.card !== 'li' && i.card !== 'kan') return;
      if (R.st.last && R.st.last !== i.card && R.st.t > G.time - 4) {
        R.st.last = null;
        G.aoe(e.x, e.z, 1.8, R.L.dmg, { elem: 'water', src: 'relic', color: 0xffffff,
          onHit: t => G.knock(t, Math.atan2(t.x - e.x, t.z - e.z), 2) });
        return;
      }
      R.st.last = i.card; R.st.t = G.time;
    }
  },
  wenCup: {
    onCast(G, R, c) {
      if (c.kind !== 'combo') return;
      const yangMore = c.cards.filter(arcIsYang).length >= c.cards.filter(arcIsYin).length;
      for (let k = 0; k < R.L.n; k++) {
        G.later.push({ t: 0.2 + k * 0.15, fn: () => {
          const t = arcNear(G, G.p.x, G.p.z, 9);
          if (yangMore) {
            if (t) G.aoe(t.x, t.z, 1, 18, { elem: 'fire', src: 'relic', color: ARC_ELEM_COLOR.fire });
          } else {
            arcRelicShot(G, { ang: t ? arcAngTo(G, t) : c.aim, dmg: 12, elem: 'water', color: ARC_ELEM_COLOR.water, pierce: 99, speed: 16, life: 0.5, size: 1 });
          }
        } });
      }
    }
  },
  fuxiMirror: {
    init(G, R) { R.st.t = 3; },
    tick(G, R, dt) {
      if ((R.st.t -= dt) > 0) return;
      R.st.t = R.L.every;
      const near = G.ebullets.map(b => ({ b, d: Math.hypot(b.x - G.p.x, b.z - G.p.z) })).filter(o => o.d < 3)
        .sort((a, b) => a.d - b.d).slice(0, R.L.n);
      if (!near.length) return;
      near.forEach(o => { const i = G.ebullets.indexOf(o.b); if (i >= 0) { G.removeMesh(o.b); G.ebullets.splice(i, 1); } });
      G.shock(G.p.x, G.p.z, 3, 0xe0d090);
    }
  },
  qianJade: {
    onAoe(G, R, hit, o) {
      if (o.card !== 'li') return;
      const more = arcFoes(G).filter(e => hit.indexOf(e) < 0)
        .sort((a, b) => Math.hypot(a.x - o.x, a.z - o.z) - Math.hypot(b.x - o.x, b.z - o.z))
        .filter(e => Math.hypot(e.x - o.x, e.z - o.z) < 3.5).slice(0, R.L.n);
      more.forEach(e => { G.bolt(o.x, o.z, e.x, e.z, ARC_ELEM_COLOR.fire); G.damage(e, Math.round(24 * R.L.keep), { elem: 'fire', src: 'relic' }); });
    }
  },
  kanVase: {
    onShoot(G, R, b) {
      if (b.card !== 'kan') return;
      const pct = R.L.pct, end0 = b.onEnd;
      b.onEnd = bb => {
        if (end0) end0(bb);
        const d = Math.hypot(G.p.x - bb.x, G.p.z - bb.z);
        arcRelicShot(G, { x: bb.x, z: bb.z, ang: Math.atan2(G.p.x - bb.x, G.p.z - bb.z), dmg: Math.max(1, Math.round(12 * pct)),
          elem: 'water', color: ARC_ELEM_COLOR.water, pierce: 99, speed: 16, life: Math.max(0.1, d / 16), size: 0.9 });
      };
    }
  },
  genRing: {
    tick(G, R, dt) {
      if ((R.st.t = (R.st.t || 0) - dt) > 0) return;
      R.st.t = 1;
      const zs = arcSchoolZones(G);
      arcFoes(G).forEach(e => {
        if (!zs.some(z => arcInZone(z, e.x, e.z, e.r))) return;
        if ((e._grav = (e._grav || 0) + 1) < R.L.need) return;
        e._grav = 0;
        G.status(e, 'stun', R.L.dur);
        G.ringMark(e.x, e.z, e.r * 1.4, 0xb0a080, R.L.dur);
      });
    }
  },

  /* ═══ 占星・固定 ═══ */
  mercuryRetro: {
    onShoot(G, R, b) {
      if (!b.homing || b._retro) return;
      b._retro = true;
      b.pierce += 1;
      b.turn = Math.max(b.turn || 7, 10);
      b.life += 0.5;
    }
  },
  jupiterCore: {
    tick(G, R) {
      arcSchoolZones(G).forEach(z => {
        const k = 1 + Math.min(0.25, 0.05 * Math.floor(G.time - z.t0));
        const r = z.r0 * k * G.boostK('range');
        if (Math.abs(r - z.r) < 0.01 || r < z.r) return;
        z.r = r;
        z.mesh.scale.setScalar(z.r * 2);
      });
    }
  },
  saturnRing: {
    onCast(G) {
      if (G.orbit.filter(o => o.group === 'saturnRing' && !o.dead).length >= 3) return;
      G.orbitAdd({ rad: 1.4, speed: 2.6, life: 25, dmg: 8, color: 0xd8c090, size: 0.55, group: 'saturnRing' });
    }
  },
  uranusStone: {
    onHit(G, R, e, i) {
      if (i.elem !== 'thunder' || i.src === 'relic') return;
      let best = -1, bd = 3;
      G.ebullets.forEach((b, k) => { const d = Math.hypot(b.x - e.x, b.z - e.z); if (d < bd) { bd = d; best = k; } });
      if (best < 0) return;
      const b = G.ebullets[best];
      G.bolt(e.x, e.z, b.x, b.z, ARC_ELEM_COLOR.thunder);
      G.removeMesh(b);
      G.ebullets.splice(best, 1);
    }
  },
  neptuneVial: {
    onHit(G, R, e, i) {
      if (i.src === 'relic' || (R.st.t || -9) > G.time - 0.8) return;
      R.st.t = G.time;
      const x = e.x, z = e.z;
      G.zone({ x, z, r: 1.6, life: 1.5, tick: 0.05, relic: true, color: ARC_ELEM_COLOR.water, spin: -3,
        onTick: () => arcPull(G, x, z, 2.2, 0.08) });
    }
  },
  moonTide: {
    init(G, R) { R.st.t = 2; },
    tick(G, R, dt) {
      if (R.st.on || (R.st.t -= dt) > 0) return;
      R.st.on = true;
      R.st.orb = G.orbitAdd({ rad: 0, speed: 0, life: 999, color: 0xa0c8ff, size: 2 });
      R.st.orb.mesh.material.opacity = 0.3;
    },
    hurtMod(G, R, v) {
      if (!R.st.on || v > 10) return v;
      R.st.on = false; R.st.t = 9;
      if (R.st.orb) R.st.orb.dead = true;
      G.aoe(G.p.x, G.p.z, 2, 10, { elem: 'water', src: 'relic', color: ARC_ELEM_COLOR.water });
      return 0;
    },
    onRoom(G, R) { if (R.st.orb) R.st.orb.dead = true; R.st.on = false; R.st.t = 2; }
  },
  sunFlare: {
    onHit(G, R, e, i) {
      if (!i.crit || i.src === 'relic') return;
      G.aoe(e.x, e.z, 1.3, 12, { elem: 'fire', src: 'relic', color: 0xffb040 });
    }
  },
  zodiacDisk: {
    onCast(G, R, c) {
      if (R.st.ready) {
        R.st.ready = false;
        for (let k = 0; k < 4; k++) {
          G.later.push({ t: 0.06 * k, fn: () => arcRelicShot(G, { ang: c.aim + (k - 1.5) * 0.2, dmg: 10, elem: 'holy', color: 0xd8c0ff, homing: true, speed: 13 }) });
        }
      }
      const s = R.st.seq = (R.st.seq || []).concat([c.cards[0]]).slice(-3);
      if (s.length === 3 && new Set(s).size === 3) { R.st.ready = true; R.st.seq = []; G.shock(G.p.x, G.p.z, 2, 0xd8c0ff); }
    }
  },
  virgoBroom: {
    onRoom(G, R) { G.clearEnemyBullets(G.p.x, G.p.z, 1.5); R.st.t = 6; },
    tick(G, R, dt) {
      if ((R.st.t = (R.st.t == null ? 6 : R.st.t) - dt) > 0) return;
      R.st.t = 6;
      G.clearEnemyBullets(G.p.x, G.p.z, 1.5);
      G.aoe(G.p.x, G.p.z, 1.5, 6, { elem: 'holy', src: 'relic', color: 0xfff0d0 });
    }
  },
  libraStar: {
    ratio(G) { return (G.p.hp + G.p.shield) / G.stat('Max_HP'); },
    dmgMod(G, R, v) { return this.ratio(G) > 0.8 ? v * 1.1 : v; },
    onHit(G, R, e, i) {
      if (i.src === 'relic' || this.ratio(G) >= 0.4 || (R.st.t || -9) > G.time - 0.4) return;
      R.st.t = G.time;
      G.addShield(2);
    }
  },
  scorpioTail: {
    onHit(G, R, e, i) {
      if (i.src === 'relic') return;
      if (R.st.last === e) R.st.n++; else { R.st.last = e; R.st.n = 1; }
      if (R.st.n < 3) return;
      R.st.n = 0;
      arcPoison(G, e, 5, 3);
    },
    tick(G, R, dt) { arcPoisonTick(G, dt); }
  },
  capricornHorn: {
    onHurt(G, R, amt, from) {
      if (!from || !from.def || (R.st.cd || 0) > 0) return;
      R.st.cd = 6;
      const a = arcAngTo(G, from);
      const x = G.p.x + Math.sin(a), z = G.p.z + Math.cos(a);
      G.aoe(x, z, 1.4, 14, { elem: 'phys', src: 'relic', color: 0xd8c090, onHit: e => G.knock(e, a, 2) });
    },
    tick(G, R, dt) { if (R.st.cd > 0) R.st.cd -= dt; }
  },
  aquaSpring: {
    onPickup(G, R, kind, k) {
      if ((kind !== 'gold' && kind !== 'heart') || (R.st.t || -9) > G.time - 1.5) return;
      R.st.t = G.time;
      const energy = kind === 'gold';
      G.zone({ x: k.x, z: k.z, r: 0.9, life: 2, tick: 0.2, relic: true, color: energy ? 0x8fe8ff : 0xa0c8ff,
        onTick: z => {
          if (z.used || !arcInZone(z, G.p.x, G.p.z)) return;
          z.used = true;
          if (energy) { G.p.energy = Math.min(G.stat('Energy_Max'), G.p.energy + 3); ArcUI.refresh(); } else G.addShield(2);
        } });
    }
  },
  piscesBubble: {
    onHit(G, R, e, i) {
      if (i.src === 'relic' || e.boss || G.rand() >= 0.08 || (e._bub || -9) > G.time - 2) return;
      e._bub = G.time;
      G.status(e, 'stun', 1.2);
      G.ringMark(e.x, e.z, e.r * 1.6, 0xa0e8ff, 1.2);
      G.later.push({ t: 1.2, fn: () => { if (e.hp > 0) { G.puff(e.x, e.z, ARC_ELEM_COLOR.water, 1.3); G.damage(e, 10, { elem: 'water', src: 'relic' }); } } });
    }
  },

  /* ═══ 占星・可升級 ═══ */
  nineOrbit: {
    dmgMod(G, R, v, e, o) { return o.card === 'aNine' || o.card === 'sun' ? v + R.L.add * 5 : v; }
  },
  ariesSpark: {
    onHit(G, R, e, i) {
      if (i.card !== 'pMars') return;
      for (let k = 0; k < R.L.n; k++) {
        arcRelicShot(G, { x: e.x, z: e.z, ang: G.rand() * Math.PI * 2, dmg: R.L.dmg, elem: 'fire', color: 0xff6040,
          homing: true, turn: 6, speed: 10, life: 0.9, size: 0.4 });
      }
    }
  },
  scorpioNeedle: {
    onHit(G, R, e, i) {
      if (i.src === 'relic') return;
      if ((e._sn = (e._sn || 0) + 1) < R.L.need) return;
      e._sn = 0;
      arcPoison(G, e, R.L.dmg, R.L.dur);
    },
    tick(G, R, dt) { arcPoisonTick(G, dt); }
  },
  blackHole: {
    onCast(G, R, c) {
      if ((R.st.n = (R.st.n || 0) + 1) < R.L.need) return;
      R.st.n = 0;
      const t = G.inCone(c.aim, 9, 0.8);
      const x = t ? t.x : G.p.x + Math.sin(c.aim) * 3.5, z = t ? t.z : G.p.z + Math.cos(c.aim) * 3.5;
      const L = R.L;
      G.zone({ x, z, r: 1.4, life: L.dur, tick: 0.05, relic: true, color: 0x6040a0, spin: 8,
        onTick: () => arcPull(G, x, z, 3.5, 0.3),
        end: () => G.aoe(x, z, 2.2, L.dmg, { elem: 'dark', src: 'relic', color: 0x9050d0 }) });
    }
  },
  neptuneCharm: {
    tick(G, R, dt) {
      arcSchoolZones(G).forEach(z => {
        if ((z._tide = (z._tide == null ? 1 : z._tide) - dt) > 0) return;
        z._tide = 1;
        G.aoe(z.x, z.z, z.r + 0.6, R.L.dmg, { elem: 'water', src: 'relic', color: ARC_ELEM_COLOR.water,
          onHit: e => G.status(e, 'slow', 1, R.L.slow) });
      });
    }
  },
  plutoSoul: {
    preCast(G, R) { R.st.left = R.L.n; },
    onKill(G, R, e) {
      if (G._lastHitSrc !== 'card' || !(R.st.left > 0)) return;
      const t = G.nearest(e.x, e.z, 10, x => x !== e);
      if (!t) return;
      R.st.left--;
      arcRelicShot(G, { x: e.x, z: e.z, ang: arcAngTo(G, t, e), homing: t, dmg: R.L.dmg, elem: 'dark', color: 0x9050d0 });
    }
  }
});
