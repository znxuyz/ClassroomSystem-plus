/* ============================================================
   30 件合成限定遺物的額外加成(3.95.0)
   ────────────────────────────────────────────
   這裡只寫「額外加成」;兩件素材原本的能力還在 04-effects / 04c / 04d / 04p / 03b 裡照跑(03j-forge.js 開頭有說明)。
   兩種寫法:
     · onHit、onKill、onCast、onRoom、onDash、onDodge、tick…:跟一般遺物一樣的時機,引擎 emit 時叫
     · 其他名字(saved、blade、reflect…):素材的效果真的發動時,由素材那邊叫 G.fuse('素材代碼', '名字', …) 進來
   數字照 recipes.json 的 bonus。傷害一律 src: 'relic',不會再觸發素材或自己。
   冷卻(R.st.cd)用 G.time 記「什麼時候可以再來」,存檔時跟著走;「每房」在 onRoom 重置。
   ============================================================ */

(function fusionFx() {
  const HOLY = 0xfff0b0;
  /* 冷卻:時間到了才做,順便記下一次(G.time 每次開局從 0 算,讀檔後比現在晚太多的就當作好了) */
  const cd = (G, R, sec, key) => {
    const k = key || 'cd', until = R.st[k] || 0;
    if (until > G.time && until - G.time <= sec) return false;
    R.st[k] = G.time + sec;
    return true;
  };
  const shots = (G, n, o) => { const a = o.ang || 0; for (let k = 0; k < n; k++) arcRelicShot(G, Object.assign({}, o, { ang: a + (k - (n - 1) / 2) * (o.gap == null ? 0.25 : o.gap) })); };
  const near = (G, x, z, r) => G.nearest(x, z, r || 12, e => e.hp > 0 && !(e.spawn > 0));

  Object.assign(ArcRelicFx, {
    /* ═══ 通用 ═══ */
    /* 不滅玄武之心:免死觸發後獲得 20 護盾(免死本身每層一次) */
    fusionGen01: { saved(G, R) { if (R.st.used) return; R.st.used = true; G.addShield(20); } },
    /* 冰炎雙極核心:同一敵人 3 秒內先後受到火與冰傷 → 半徑 2 格爆 30,每個目標冷卻 4 秒 */
    fusionGen02: {
      onHit(G, R, e, i) {
        if (i.elem !== 'fire' && i.elem !== 'ice') return;
        const o = e._fuIF || (e._fuIF = { fire: -9, ice: -9, cd: -9 });
        o[i.elem] = G.time;
        if (Math.abs(o.fire - o.ice) > 3 || o.fire < 0 || o.ice < 0 || o.cd > G.time) return;
        o.cd = G.time + 4; o.fire = o.ice = -9;
        G.aoe(e.x, e.z, 2, 30, { elem: 'phys', src: 'relic', color: 0xd0a0ff });
        G.puff(e.x, e.z, 0x8fe8ff, 2); G.puff(e.x, e.z, 0xff7a30, 1.4);
      }
    },
    /* 月狩星匣:月刃觸發時追加兩支各 12 的星矢 */
    fusionGen03: { blade(G, R, ang) { const t = near(G, G.p.x, G.p.z); shots(G, 2, { ang: t ? arcAngTo(G, t) : ang, gap: 0.5, dmg: 12, color: HOLY, homing: true, speed: 15 }); } },
    /* 琉璃返照網:成功反射投射物時得 4 護盾,冷卻 2 秒 */
    fusionGen04: { reflect(G, R) { if (cd(G, R, 2)) G.addShield(4); } },
    /* 無聲霆面:靜止蓄力的那一下爆擊打中後追加 26 點雷擊,每次蓄力一次 */
    fusionGen05: {
      tick(G, R) { const m = G.ownedRelic('mask'); R.st.arm = !!(m && m.st.on && G._maskCrit); },
      onHit(G, R, e, i) {
        if (!R.st.arm || G._maskCrit || i.src !== 'card' || !i.crit) return;
        R.st.arm = false;
        G.bolt(e.x, e.z - 3, e.x, e.z, ARC_ELEM_COLOR.thunder);
        G.damage(e, 26, { elem: 'thunder', src: 'relic', noCrit: true });
      }
    },
    /* 獵王骰盤:每房首次命中被標記的精英 → 3 枚各 10 的骨刺 */
    fusionGen06: {
      onRoom(G, R) { R.st.used = false; },
      mark(G, R, e) { if (R.st.used) return; R.st.used = true; shots(G, 3, { ang: arcAngTo(G, e), gap: 0.18, dmg: 10, color: 0xf0e8d0, speed: 13 }); }
    },
    /* 逐影風靴:位移後 2 秒移速 +0.4(同一個增益重新計時,不疊加) */
    fusionGen07: { onDash(G) { G.buff('fuseWind', 2, { mod: { Move_Speed: 0.4 }, icon: '👟' }); } },
    /* 渡魂金囊:消耗渡幣時額外 4 護盾 */
    fusionGen08: { coin(G) { G.addShield(4); } },
    /* 墨海縫星針:銀線連上目標時在腳下生成半徑 1.8 的墨池,減速 35% 持續 2 秒,冷卻 4 秒 */
    fusionGen09: {
      link(G, R, e) {
        if (!cd(G, R, 4)) return;
        G.zone({ x: e.x, z: e.z, r: 1.8, life: 2, tick: 0.3, relic: true, color: 0x302050, onEnemy: t => G.status(t, 'slow', 0.5, 0.35) });
      }
    },
    /* 餘燼蓮心:擊敗燃燒中的敵人回 2 生命,冷卻 3 秒 */
    fusionGen10: { onKill(G, R, e) { if (((e.dot && e.dot.burn) || e._fireT > G.time - 2) && cd(G, R, 3)) G.heal(2); } },
    /* 破陣鳴鐘:戰場號角的震波打斷所有可以打斷的敵人(號角本身每波一次) */
    fusionGen11: {
      horn(G) { let n = 0; G.enemies.forEach(e => { if (e.boss || e.hp <= 0 || e.spawn > 0) return; e.windup = false; e.winding = 0; e.cd = Math.max(e.cd || 0, 1); n++; }); return n; }
    },
    /* 命運稜骰:每房首次施法觸發命運的機率 +15 個百分點 */
    fusionGen12: {
      onRoom(G, R) { R.st.used = false; },
      luck(G, R) { if (R.st.used) return 0; R.st.used = true; return 0.15; }
    },

    /* ═══ 盧恩 ═══ */
    /* 永冬霰晶:Isa 成功凍結時追加 3 枚各 6 的冰晶,冷卻 2 秒 */
    fusionRune01: { freeze(G, R, e) { if (cd(G, R, 2)) arcBurst(G, e.x, e.z, 3, 6, { elem: 'ice', color: ARC_ELEM_COLOR.ice }); } },
    /* 白晝火印:日輪脈衝打中帶燃燒印記的目標,追加 16 火傷(每次脈衝每個目標一次) */
    fusionRune02: { pulse(G, R, e) { G.damage(e, 16, { elem: 'fire', src: 'relic', noCrit: true }); } },
    /* 先鋒王角:一次衝撞打中 3 名以上不同敵人得 8 護盾 */
    fusionRune03: { charge(G, R, n) { if (n >= 3) G.addShield(8); } },

    /* ═══ 塔羅 ═══ */
    /* 愚者奇杖:每房首次大招追加 3 枚各 12 的元素魔彈 */
    fusionTarot01: {
      onRoom(G, R) { R.st.used = false; },
      onCast(G, R, c) {
        if (R.st.used || !c.def || !c.def.ult) return;
        R.st.used = true;
        for (let k = 0; k < 3; k++) { const el = G.pick(ARC_TRI_ELEM); arcRelicShot(G, { ang: c.aim + (k - 1) * 0.35, dmg: 12, elem: el, color: ARC_ELEM_COLOR[el], homing: true }); }
      }
    },
    /* 戀人調和瓶:調和區生成時立即 6 護盾,冷卻 3 秒 */
    fusionTarot02: { zone(G, R) { if (cd(G, R, 3)) G.addShield(6); } },
    /* 晨星願羽:撿起星塵後,下一次耀斑 +18(最多存一次) */
    fusionTarot03: {
      onPickup(G, R, kind, k) { if (kind === 'energy' && k && k.data && k.data.star && !R.st.ready) { R.st.ready = true; G.puff(G.p.x, G.p.z, 0xffd060, 1); } },
      flare(G, R) { if (!R.st.ready) return 0; R.st.ready = false; return 18; }
    },

    /* ═══ 易經 ═══ */
    /* 兩儀斷月刃:卦象爆炸同時有陰有陽 → 額外 25(每次爆炸每個目標一次) */
    fusionIching01: { hex(G, R, e, h) { if (h.yang > 0 && h.yin > 0 && e.hp > 0) G.damage(e, 25, { elem: 'holy', src: 'relic', noCrit: true }); } },
    /* 水火既濟鏡:水鏡擋下子彈 → 3 枚各 8 的火星 */
    fusionIching02: { block(G, R, b) { arcBurst(G, b.x, b.z, 3, 8, { elem: 'fire', color: ARC_ELEM_COLOR.fire }); } },
    /* 天地鎮軸:陣法石柱生成時 8 護盾,冷卻 5 秒 */
    fusionIching03: { pillar(G, R) { if (cd(G, R, 5)) G.addShield(8); } },

    /* ═══ 占星 ═══ */
    /* 日蝕潮核:潮汐護盾擋下之後,下一次超新星 +15 個百分點(不疊加) */
    fusionAstro01: {
      tide(G, R) { R.st.ready = true; },
      nova(G, R) { if (!R.st.ready) return 0; R.st.ready = false; return 0.15; }
    },
    /* 赤星穿雲弓:追加攻擊穿透打中第二隻 → 額外 16(每枚一次) */
    fusionAstro02: { pierce(G, R, e) { if (e.hp > 0) { G.puff(e.x, e.z, 0xff6040, 1.2); G.damage(e, 16, { elem: 'fire', src: 'relic', noCrit: true }); } } },
    /* 雙曜夢珠:泡泡破裂 → 2 枚各 8 的追蹤星彈 */
    fusionAstro03: { pop(G, R, e) { shots(G, 2, { x: e.x, z: e.z, ang: G.rand() * 6.28, gap: 3.14, dmg: 8, color: 0xfff0c0, homing: true, size: 0.6 }); } },

    /* ═══ 干支 ═══ */
    /* 太極生剋盤:相剋玉環的保護冷卻 8 → 6 秒(04d-schools2-fx.js 的 gzKeCd 問這裡) */
    fusionGanzhi01: { keCd() { return 2; } },
    /* 五韻鳴毫:相生讓連擊第一次跨過 5 的倍數時一定響鈴(和原本 20% 合計每招最多一次) */
    fusionGanzhi02: {
      five(G, R, flow) {
        const m = Math.floor((G._gzChain || 0) / 5), up = flow && m > (R.st.m || 0);
        R.st.m = m;
        return up ? 1 : 0;
      }
    },
    /* 天地同心結:8 秒內交替放天干五合與地支六合 → 回 6 能量,冷卻 4 秒 */
    fusionGanzhi03: {
      onCast(G, R, c) {
        const id = c.def && c.def.id, k = GZ_HE5.indexOf(id) >= 0 ? 5 : GZ_HE6.indexOf(id) >= 0 ? 6 : 0;
        if (!k) return;
        const was = R.st.k, t = R.st.t;
        R.st.k = k; R.st.t = G.time;
        if (!was || was === k || t > G.time || G.time - t > 8 || !cd(G, R, 4)) return;
        G.p.energy = Math.min(G.stat('Energy_Max'), G.p.energy + 6);
        ArcUI.dmgNum(G.p.x, G.p.z, '能量 +6', false, 'holy', 'info');
      }
    },

    /* ═══ 煉金 ═══ */
    /* 白化蒸餾鼎:白化之後下一次引爆 +15 個百分點(不疊加) */
    fusionAlchemy01: {
      onCast(G, R, c) { if (alSingleCat(c) === 'albedo') R.st.ready = true; },
      det(G, R) { if (!R.st.ready) return 0; R.st.ready = false; return 0.15; }
    },
    /* 黑白翼契:每層首次免傷之後,附近 3 格敵人減速 35% 持續 3 秒 */
    fusionAlchemy02: {
      dove(G) {
        G.shock(G.p.x, G.p.z, 3, 0xe8e8ff);
        G.enemies.forEach(e => { if (e.hp > 0 && !(e.spawn > 0) && Math.hypot(e.x - G.p.x, e.z - G.p.z) < 3 + e.r) G.status(e, 'slow', 3, 0.35); });
      }
    },
    /* 鎏金碎冰鏡:碎冰打中時 3 護盾,全局冷卻 2 秒 */
    fusionAlchemy03: { shatter(G, R) { if (cd(G, R, 2)) G.addShield(3); } }
  });
})();
