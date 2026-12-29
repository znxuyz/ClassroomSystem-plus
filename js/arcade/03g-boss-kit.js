/* ============================================================
   秘儀地城 · Boss 戰鬥機制第二層(3.69.0,使用者 12/29 大型改版第一階段「Boss 戰鬥機制重新設計」)
   ────────────────────────────────────────────────────────────
   使用者:「禁止只透過增加生命值、傷害、攻擊速度及模型尺寸來製造難度」,每種 Boss 要有
   專屬技能、可辨識的戰鬥風格、不同的節奏與組合、合理的預警與反制、普通 / 特殊 / 必殺技、
   高階 Boss 的階段轉換、明確的弱點與反擊時機;重複出現的 Boss 要有進階技能。

   這一層包在 ArcGame.bossAI 外面(原本 03-engine 的騎士 / 樹妖 / 守門者、03f 的 41 層以後 Boss 照舊),多四件事:
   1. 節奏 pattern:每一隻 Boss 照自己的順序出招(不再全部是 0→1→2 輪流),數字 = 原本那一招,文字 = 這裡的新招。
   2. 進階 tier:同一隻 Boss 在不同區重複出現時學會新招(霧影騎士 1~48 層有五型、樹妖與混沌守門者四型);
      41 層以後上一區大 Boss 在下一區當小 Boss 時是「回聲」:生命照舊 ×0.55,但多一招自己的、也會放一次必殺技。
   3. 必殺技 ult:血量到門檻(大 Boss 60% 與 25%、守門者每一階段一次、小 Boss 從第二型起 50%)放;
      先蓄力(Boss 發金光、腳下金圈、Boss 血條上的蓄力條),蓄力中被擊破 → 必殺技被打斷、破綻 4 秒。
      必殺技都用 03f 的「預告 = 判定」零件(預告圈、預告線、擴散環、旋轉光線、浪牆…),每一招都留安全的路。
   4. 破綻 rest:必殺技放完 Boss 停下來喘(2.5~3.5 秒;被打斷 4 秒):不出招、受傷 ×1.3(03-engine damage 的 e.rest)、
      削韌 ×2(03b-combat after)。腳下一圈金色的「破綻」圈,頭上飄「破綻!」。這是玩家反擊的時機。
   規則照秘儀地城.md 第 0 節第 14 條:預告畫多大就打多大,主角身體碰到才算。特效只改長相、不碰判定。
   ============================================================ */

const ArcBossKit = (() => {
  const TAU = Math.PI * 2;
  /* 第幾型:同一隻 Boss 第幾次換區出現(霧影騎士 0~4、樹妖與混沌守門者 0~3);41 層以後的 Boss 本尊 0、回聲 1 */
  function tierOf(type, f) {
    const G = ArcGame;
    const r = G.region ? G.region(f) : Math.floor((f - 1) / 10);
    if (type === 'knight') return Math.min(4, r);
    if (type === 'treant' || type === 'warden') return Math.min(3, r);
    if (G.bossIsMini && G.bossIsMini(f)) return 1;
    return 0;
  }
  const TITLES = {
    knight: ['', '二式 · 殘月', '三式 · 分身', '四式 · 千刃', '終式 · 霧王'],
    treant: ['', '荊棘', '種子', '世界樹'],
    warden: ['', '星核', '裂隙', '終焉'],
    echo: '回聲'
  };

  /* ── 必殺技:名字、什麼時候放、蓄力幾秒、放完破綻幾秒 ──
     at:大 Boss 看「目前生命 / 最大生命」;守門者看「這一階段」剩多少(phaseAt:這一階段的第幾成,1 = 一換階段就放) */
  const ULT = {
    knight:      { name: '霧影千刃', charge: 1.3, rest: 2.5 },
    treant:      { name: '深淵根海', charge: 1.6, rest: 3 },
    warden:      { name: '混沌崩界', charge: 1.6, rest: 3 },
    whale:       { name: '深海潮嘯', charge: 1.6, rest: 3, restName: '擱淺' },
    bellwarden:  { name: '沉鐘鎮魂', charge: 1.8, rest: 3, restName: '鐘裂' },
    clockmaster: { name: '十二時辰', charge: 1.6, rest: 3, restName: '發條鬆了' },
    mechwarden:  { name: '萬機總動員', charge: 1.8, rest: 3, restName: '過熱' },
    mushqueen:   { name: '孢子女皇之舞', charge: 1.6, rest: 3 },
    sporewarden: { name: '萬孢歸一', charge: 1.8, rest: 3.2 },
    drumbeast:   { name: '雷神鼓陣', charge: 1.6, rest: 3, restName: '鼓皮破了' },
    skywarden:   { name: '天穹裂羽', charge: 1.8, rest: 3 },
    owlsage:     { name: '星辰預言', charge: 1.6, rest: 3 },
    starwarden:  { name: '群星墜落', charge: 1.8, rest: 3 },
    prismdragon: { name: '曙光審判', charge: 1.8, rest: 3.5, restName: '鱗片碎裂' },
    chaostrue:   { name: '混沌原初', charge: 2.0, rest: 3.5 }
  };
  /* 什麼時候放:回傳這一隻目前該放的必殺技門檻 key(放過就記在 e.kit.done) */
  function ultDue(G, e) {
    const K = e.kit;
    if (!K || !ULT[e.type]) return null;
    const hpK = e.hp / e.maxHp, PH = e.def.phases || 1;
    const keys = [];
    if (e.type === 'chaostrue') {
      keys.push(['p1', e.phase === 1 && hpK < 0.85], ['p2', e.phase === 2], ['p3', e.phase === 3], ['last', e.phase === 3 && hpK < 0.1]);
    } else if (PH > 1) {
      /* 守門者:一換第二階段立刻放一次;第一階段掉到 75%(整體)也放一次(混沌守門者第二型起、41 層以後的守門者都有) */
      keys.push(['p1', e.phase === 1 && hpK < 0.75 && (K.tier >= 1 || e.type !== 'warden')], ['p2', e.phase >= 2]);
    } else if (e.type === 'knight') {
      /* 霧影騎士(小 Boss):一次;終式兩次 */
      if (K.tier >= 4) keys.push(['h80', hpK < 0.8]);
      keys.push(['h50', hpK < 0.5]);
    } else if (e.mini) {
      keys.push(['h50', hpK < 0.5]);            // 回聲:一次
    } else {
      keys.push(['h60', hpK < 0.6], ['h25', hpK < 0.25]);
      if (e.type === 'treant' && K.tier < 1) keys.splice(1, 1);   // 第一型樹妖只放一次
    }
    for (const [k, ok] of keys) if (ok && !K.done[k]) return k;
    return null;
  }

  /* ── 節奏:數字 = 原本的第幾招(step % 3),文字 = 新招。照第幾型挑一串 ── */
  function patternOf(e) {
    const t = e.kit.tier, P2 = e.phase >= 2;
    switch (e.type) {
      case 'knight': return [[0, 2, 0, 1], [0, 'crescent', 2, 0, 1], [0, 'crescent', 'clones', 2, 0, 1], [0, 'clones', 'crescent', 0, 2, 1], [0, 'clones', 0, 'crescent', 2, 1]][t];
      case 'treant': return [[2, 1, 0, 2, 1], [2, 'vines', 1, 0, 2], [2, 'vines', 'seeds', 1, 0], ['seeds', 2, 'vines', 1, 0, 2]][t];
      case 'warden': return P2 ? (t >= 2 ? [1, 0, 'rift', 2, 1] : [1, 0, 2]) : (t >= 1 ? [0, 2, 'orbs', 1] : [0, 2, 1]);
      case 'whale': return t ? [0, 'geysers', 1, 2] : [0, 1, 'geysers', 0, 2];
      case 'bellwarden': return P2 ? [0, 3, 1, 'tide', 2] : [0, 'tide', 1, 2];
      case 'clockmaster': return t ? [0, 'gears', 1, 2] : [1, 0, 'gears', 0, 2];
      case 'mechwarden': return P2 ? [1, 0, 'press', 2] : [0, 1, 'press', 2];
      case 'mushqueen': return t ? [0, 'mycel', 1, 2] : [0, 1, 'mycel', 0, 2];
      case 'sporewarden': return P2 ? [1, 0, 2, 1] : [0, 1, 'mycel', 2];
      case 'drumbeast': return t ? [1, 'cross', 0, 2] : [0, 1, 'cross', 1, 2];
      case 'skywarden': return P2 ? [0, 'feathers', 1, 2] : [0, 1, 'feathers', 2];
      case 'owlsage': return t ? [0, 'starfall', 1, 2] : [0, 1, 'starfall', 0, 2];
      case 'starwarden': return P2 ? [0, 1, 'starfall', 2] : [0, 'starfall', 1, 2];
      case 'prismdragon': return [0, 1, 'mirror', 0, 2];
      default: return null;
    }
  }

  /* ── 新招(普通與特殊招):全部用「預告 = 判定」的零件 ── */
  const MOVES = {
    /* 殘月斬:正前方 150 度、半徑 5.5 的扇形,0.9 秒後斬下,刀氣再往前飛一排 */
    crescent(G, e, h) {
      const a = h.aTo, W2 = Math.PI * 150 / 180, R = 5.5, x = e.x, z = e.z;
      const m = G.fanMark(x, z, a, R, W2, 0xff5a6a, 0.9);
      e.act = { t: 0.9, run: () => {}, end: () => {
        G.removeMesh(m);
        G.arcFx(x, z, a, R, 0xc8b0ff, W2);
        if (G.inFan(x, z, a, R, W2)) G.hurt(h.D * 1.05, { from: e });
        for (let i = -2; i <= 2; i++) h.shot(a + i * 0.22, 6.5, 8, 0xd0b8ff, { kind: 'blade' });
      } };
      return 1.7;
    },
    /* 霧影分身:兩道分身從 Boss 兩側斜斜衝過主角(兩條預告線交叉在主角身上),0.9 秒後一起衝 */
    clones(G, e, h) {
      const p = G.p, lines = [-0.75, 0.75].map(o => {
        const a = h.aTo + o, sx = p.x - Math.sin(a) * 7, sz = p.z - Math.cos(a) * 7;
        return { x: sx, z: sz, a, len: 14 };
      });
      G.strikeLines(lines, { warn: 0.9, half: 0.65, dmg: h.D * 0.9, color: 0xb090ff });
      lines.forEach(L => G.later.push({ t: 0.9, fn: () => { G.puff(L.x + Math.sin(L.a) * 7, L.z + Math.cos(L.a) * 7, 0x9a80ff, 1.6); } }));
      return 1.9;
    },
    /* 荊棘鞭:三條從樹妖往主角那一邊甩出去的荊棘(扇形 ±0.45),0.9 秒後抽下 */
    vines(G, e, h) {
      const lines = [-0.45, 0, 0.45].map(o => ({ x: e.x, z: e.z, a: h.aTo + o, len: 13 }));
      G.strikeLines(lines, { warn: 0.9, half: 0.55, dmg: h.D, color: 0x7ab048 });
      return 2;
    },
    /* 種子爆彈:5 顆種子落在主角附近(1.1 秒),落地留 2.5 秒的荊棘地 */
    seeds(G, e, h) {
      for (let i = 0; i < 5; i++) {
        const q = i === 0 ? { x: G.p.x, z: G.p.z } : { x: G.p.x + (G.rand() - 0.5) * 7, z: G.p.z + (G.rand() - 0.5) * 7 };
        G.dropCircle(q.x, q.z, 1.5, 1.1 + i * 0.08, h.D * 0.9, 0x8ac050, (x, z) => {
          G.rootFx(x, z, 1.5, 0x6a8a3a);
          G.hazard(x, z, 1.1, 2.5, h.D * 0.3, 0x6a8a3a);
        });
      }
      return 2.3;
    },
    /* 混沌星:主角周圍六顆星排成六角形(半徑 2.6)加正中央一顆,中間那一圈 1.1 秒後先爆,外圈晚 0.5 秒 —— 先往外走、再走回來 */
    orbs(G, e, h) {
      const cx = G.p.x, cz = G.p.z;
      G.dropCircle(cx, cz, 1.6, 1.1, h.D, 0xc080ff);
      const a0 = G.rand() * TAU;
      for (let i = 0; i < 6; i++) { const a = a0 + i / 6 * TAU; G.dropCircle(cx + Math.sin(a) * 3.4, cz + Math.cos(a) * 3.4, 1.4, 1.6, h.D, 0xff60b0); }
      return 2.4;
    },
    /* 裂隙:Boss 身上裂出 6 道往外的裂縫(預告 0.8 秒),接著再轉 30 度裂一次 */
    rift(G, e, h) {
      const off = G.rand() * TAU;
      G.burstLines(e, Array.from({ length: 6 }, (_, i) => off + i / 6 * TAU), { warn: 0.8, len: 18, half: 0.6, dmg: h.D, color: 0xff80c0 });
      G.later.push({ t: 1.1, fn: () => { if (e.hp > 0) G.burstLines(e, Array.from({ length: 6 }, (_, i) => off + (i + 0.5) / 6 * TAU), { warn: 0.8, len: 18, half: 0.6, dmg: h.D, color: 0xff80c0 }); } });
      return 2.6;
    },
    /* 噴泉列:從鯨王往主角那邊一個接一個冒 6 個水柱(往旁邊走就不會中) */
    geysers(G, e, h) {
      const a = h.aTo;
      for (let i = 0; i < 6; i++) G.later.push({ t: i * 0.22, fn: () => {
        if (e.hp <= 0) return;
        const d = 2.5 + i * 2;
        G.dropCircle(e.x + Math.sin(a) * d, e.z + Math.cos(a) * d, 1.4, 0.8, h.D * 0.9, 0x8fe8ff);
      } });
      return 2.4;
    },
    /* 潮線:四條橫過整間房間的水線,留一條空的(先預告 1 秒) */
    tide(G, e, h) {
      const W = G.W, H = G.H, alongX = G.rand() < 0.5, n = 5, gap = Math.floor(G.rand() * n), lines = [];
      for (let i = 0; i < n; i++) {
        if (i === gap) continue;
        const t = -1 + (i + 0.5) / n * 2;
        lines.push(alongX ? { x: -W, z: t * H, a: Math.PI / 2, len: W * 2 } : { x: t * W, z: -H, a: 0, len: H * 2 });
      }
      G.strikeLines(lines, { warn: 1.0, half: Math.min(W, H) * 2 / n * 0.42, dmg: h.D * 0.9, color: 0x6fd8ff });
      return 2.4;
    },
    /* 齒輪軌道:三道從大鐘匠往前的齒輪軌(±0.5),0.8 秒後齒輪滾過 */
    gears(G, e, h) {
      G.burstLines(e, [-0.5, 0, 0.5].map(o => h.aTo + o), { warn: 0.8, len: 16, half: 0.6, dmg: h.D, color: 0xffd070 });
      return 2;
    },
    /* 鍛造壓床:房間切成 5 條,先壓 3 條(預告 1.2 秒)、再壓另外 2 條 */
    press(G, e, h) {
      const W = G.W, H = G.H, n = 5, w = W * 2 / n, order = [0, 1, 2, 3, 4].sort(() => G.rand() - 0.5);
      const slam = (lanes, t0) => G.later.push({ t: t0, fn: () => {
        if (e.hp <= 0) return;
        const warns = lanes.map(i => G.floorPlane(-W + (i + 0.5) * w, 0, w, H * 2, 0xff5a6a, 0.18));
        G.later.push({ t: 1.2, fn: () => {
          warns.forEach(m => G.removeMesh(m));
          const lit = lanes.map(i => G.floorPlane(-W + (i + 0.5) * w, 0, w, H * 2, 0xffd070, 0.32));
          lanes.forEach(i => G.shock(-W + (i + 0.5) * w, G.p.z, 2, 0xffd070));
          G.areaFx({ dur: 0.4, every: 1, dmg: h.D * 1.1, meshes: lit, inside: px => lanes.some(i => Math.abs(px - (-W + (i + 0.5) * w)) < w / 2 + G.p.r * 0.3) });
        } });
      } });
      slam(order.slice(0, 3), 0); slam(order.slice(3), 1.6);
      return 3.4;
    },
    /* 菌絲星:四條穿過主角的菌絲線排成米字,0.9 秒後竄出 */
    mycel(G, e, h) {
      const a0 = G.rand() * Math.PI, L = 14;
      const lines = [0, 1, 2, 3].map(i => { const a = a0 + i / 4 * Math.PI; return { x: G.p.x - Math.sin(a) * L / 2, z: G.p.z - Math.cos(a) * L / 2, a, len: L }; });
      G.strikeLines(lines, { warn: 0.9, half: 0.45, dmg: h.D, color: 0xc080e0 });
      return 2.2;
    },
    /* 雷十字:主角腳下十字 + 斜十字各一次(先正後斜,中間 0.6 秒) */
    cross(G, e, h) {
      const L = 16, make = off => [0, 1].map(i => { const a = off + i * Math.PI / 2; return { x: G.p.x - Math.sin(a) * L / 2, z: G.p.z - Math.cos(a) * L / 2, a, len: L }; });
      G.strikeLines(make(0), { warn: 0.9, half: 0.5, dmg: h.D * 0.9, bolt: true, color: 0xffe14a });
      G.later.push({ t: 0.6, fn: () => { if (e.hp > 0) G.strikeLines(make(Math.PI / 4), { warn: 0.9, half: 0.5, dmg: h.D * 0.9, bolt: true, color: 0xffe14a }); } });
      return 2.4;
    },
    /* 裂羽:天穹守門者張翅,扇形三排石羽(每排 9 根,0.3 秒一排) */
    feathers(G, e, h) {
      for (let r = 0; r < 3; r++) G.later.push({ t: 0.5 + r * 0.3, fn: () => {
        if (e.hp <= 0) return;
        for (let i = -4; i <= 4; i++) h.shot(h.aTo + i * 0.14 + (r % 2) * 0.07, 7, 9, 0xe8e4d8, { kind: 'blade' });
      } });
      G.ringMark(e.x, e.z, e.r + 0.6, 0xfff0b0, 0.5);
      return 2;
    },
    /* 星落:從 Boss 往主角一路落下 6 顆星(一顆接一顆,往旁邊閃) */
    starfall(G, e, h) {
      const a = h.aTo, d0 = Math.hypot(G.p.x - e.x, G.p.z - e.z);
      for (let i = 0; i < 6; i++) G.later.push({ t: i * 0.2, fn: () => {
        if (e.hp <= 0) return;
        const d = Math.min(d0 + 3, 2 + i * (d0 + 3) / 6);
        G.dropCircle(e.x + Math.sin(a) * d, e.z + Math.cos(a) * d, 1.4, 0.8, h.D * 0.9, 0xa8c8ff);
      } });
      return 2.2;
    },
    /* 鏡面六角:主角周圍六條水晶線圍成六角形(半徑 3.8),0.9 秒後一起亮 —— 站在裡面安全 */
    mirror(G, e, h) {
      const cx = G.p.x, cz = G.p.z, R = 3.8, a0 = G.rand() * TAU;
      const pts = Array.from({ length: 6 }, (_, i) => ({ x: cx + Math.sin(a0 + i / 6 * TAU) * R, z: cz + Math.cos(a0 + i / 6 * TAU) * R }));
      G.strikeLines(pts.map((q, i) => G.lineBetween(q.x, q.z, pts[(i + 1) % 6].x, pts[(i + 1) % 6].z)), { warn: 0.9, half: 0.4, dmg: h.D, bolt: true, color: 0xfff4d0 });
      return 2.2;
    }
  };

  /* ── 必殺技本體:回傳這一招從蓄力結束到收尾要幾秒(之後才進破綻) ── */
  const ULTS = {
    knight(G, e, h) {
      /* 霧影千刃:連衝三次(每次預告 0.55 秒,追著主角);第四型以上衝完四周再落一圈 8 道刀光線 */
      const n = e.kit.tier >= 3 ? 4 : 3;
      let i = 0;
      const dashOnce = () => {
        if (e.hp <= 0) return;
        const a = Math.atan2(G.p.x - e.x, G.p.z - e.z), hb = G.knightHalf(e), len = G.dashReach(e, a, G.KNIGHT_DASH);
        const mark = G.lineMark(e.x, e.z, a, len + hb, hb * 2, 0xff5a6a, 0.55);
        G.later.push({ t: 0.55, fn: () => {
          G.removeMesh(mark);
          if (e.hp <= 0) return;
          let left = len;
          const hit = {};
          G.addFoeFx({ max: 1, tick: dt => {
            const st = Math.min(left, 18 * dt); left -= st;
            e.x += Math.sin(a) * st; e.z += Math.cos(a) * st;
            if (Math.hypot(G.p.x - e.x, G.p.z - e.z) < hb + G.p.r) G.foeHit(hit, h.D, e);
            return left <= 0;
          } });
          G.puff(e.x, e.z, 0x9a80ff, 1.4);
          if (++i < n) G.later.push({ t: 0.25, fn: dashOnce });
          else if (e.kit.tier >= 3) G.later.push({ t: 0.3, fn: () => {
            if (e.hp <= 0) return;
            const off = G.rand() * TAU, L = 12;
            G.strikeLines(Array.from({ length: 4 }, (_, k) => { const a2 = off + k / 4 * Math.PI; return { x: e.x - Math.sin(a2) * L / 2, z: e.z - Math.cos(a2) * L / 2, a: a2, len: L }; }),
              { warn: 0.8, half: 0.5, dmg: h.D, color: 0xc0a0ff });
          } });
        } });
      };
      dashOnce();
      return n * 0.95 + (e.kit.tier >= 3 ? 1.3 : 0.2);
    },
    treant(G, e, h) {
      /* 深淵根海:房間切成 7 排,根從一排一排竄出,每一波留兩排空的(會換位置);第三型起最後世界樹把主角往樹根吸 */
      const W = G.W, H = G.H, n = 7, alongX = Math.abs(G.p.x - e.x) < Math.abs(G.p.z - e.z);
      const wave = (t0, skip) => G.later.push({ t: t0, fn: () => {
        if (e.hp <= 0) return;
        for (let i = 0; i < n; i++) {
          if (skip.includes(i)) continue;
          const t = -1 + (i + 0.5) / n * 2;
          for (let k = -2; k <= 2; k++) {
            const x = alongX ? k / 2.4 * W : t * W, z = alongX ? t * H : k / 2.4 * H;
            G.dropCircle(x, z, G.ROOT_R * 1.05, 1.1, h.D, 0x6a8a3a, (xx, zz) => G.rootFx(xx, zz, G.ROOT_R, 0x6a8a3a));
          }
        }
      } });
      const s1 = Math.floor(G.rand() * (n - 1));
      wave(0, [s1, s1 + 1]);
      const s2 = (s1 + 3) % (n - 1);
      wave(1.6, [s2, s2 + 1]);
      if (e.kit.tier >= 3) G.later.push({ t: 3.0, fn: () => { if (e.hp > 0) G.vortex(e.x, e.z, { r: 1.6, pullR: 12, pull: 1.3, dur: 3, dmg: h.D * 0.6, color: 0x6a8a3a }); } });
      return e.kit.tier >= 3 ? 6 : 3.2;
    },
    warden(G, e, h) {
      /* 混沌崩界:三圈擴散的混沌環(缺口每圈轉一下);第三型起再加兩道慢轉的雷射 */
      const ga = Math.atan2(G.p.x - e.x, G.p.z - e.z);
      [0, 0.6, 1.2].forEach((t, i) => G.later.push({ t, fn: () => {
        if (e.hp > 0) G.sweepRing(e.x, e.z, { speed: 6.5, maxR: 26, gapA: ga + i * 1.9, gapW: 0.95, dmg: h.D * 0.85, color: 0xff60b0, low: G.low });
      } }));
      if (e.kit.tier >= 3) G.later.push({ t: 2.4, fn: () => { if (e.hp > 0) G.spinBeams(e, { angs: [ga + 1.2, ga + 1.2 + Math.PI], warn: 0.9, dur: 2.2, speed: 0.9, half: 0.5, dmg: h.D * 0.8, color: 0xff70c0 }); } });
      return e.kit.tier >= 3 ? 5.6 : 3;
    },
    whale(G, e, h) {
      /* 深海潮嘯:兩道互相垂直的浪牆(先橫後直,中間 1.3 秒,各留一個缺口),最後在缺口那裡冒噴泉 —— 走到缺口要快 */
      const p = G.p;
      G.waveSweep(e, { alongX: true, sgn: p.x >= e.x ? 1 : -1, gap: p.z + (G.rand() * 2 - 1) * 3, gapW: 4, warn: 1, speed: 10, dmg: h.D });
      G.later.push({ t: 1.3, fn: () => { if (e.hp > 0) G.waveSweep(e, { alongX: false, sgn: G.p.z >= e.z ? 1 : -1, gap: G.p.x + (G.rand() * 2 - 1) * 3, gapW: 4, warn: 1, speed: 10, dmg: h.D }); } });
      G.later.push({ t: 3.4, fn: () => { if (e.hp > 0) for (let i = 0; i < 4; i++) G.later.push({ t: i * 0.3, fn: () => { if (e.hp > 0) G.dropCircle(G.p.x, G.p.z, 1.2, 0.8, h.D * 0.8, 0x8fe8ff); } }); } });
      return 5;
    },
    bellwarden(G, e, h) {
      /* 沉鐘鎮魂:大鐘砸在守門者身上(半徑 5,1.6 秒,走出去),接著兩輪鐘聲環,最後四角四口小鐘各響一圈 */
      G.dropCircle(e.x, e.z, 5, 1.6, h.D * 1.2, 0xffd890);
      const ga = G.rand() * TAU;
      [1.8, 2.5].forEach((t, i) => G.later.push({ t, fn: () => { if (e.hp > 0) G.sweepRing(e.x, e.z, { speed: 7, maxR: 26, gapA: ga + i * 2.4, gapW: 0.95, dmg: h.D * 0.8, color: 0xffd890, low: G.low }); } }));
      const W = G.W - 3, H = G.H - 3;
      [[W, H], [-W, -H], [W, -H], [-W, H]].forEach(([x, z], i) => G.later.push({ t: 3.6 + i * 0.5, fn: () => {
        if (e.hp <= 0) return;
        G.ringMark(x, z, 1.2, 0xffd890, 0.6);
        G.later.push({ t: 0.6, fn: () => { if (e.hp > 0) G.sweepRing(x, z, { speed: 6, maxR: 14, gapA: Math.atan2(G.p.x - x, G.p.z - z), gapW: 1.1, dmg: h.D * 0.7, color: 0xffe8b0, low: G.low }); } });
      } }));
      return 6.6;
    },
    clockmaster(G, e, h) {
      /* 十二時辰:十二個鐘點照順時針一個一個砸下(繞著大鐘匠半徑 6.5),再四條時針慢慢轉 —— 跟著空出來的鐘點走 */
      const a0 = Math.atan2(G.p.x - e.x, G.p.z - e.z) + Math.PI;
      for (let i = 0; i < 12; i++) G.later.push({ t: i * 0.22, fn: () => {
        if (e.hp <= 0) return;
        const a = a0 + i / 12 * TAU;
        G.dropCircle(e.x + Math.sin(a) * 6.5, e.z + Math.cos(a) * 6.5, 1.9, 0.9, h.D, 0xffd070);
      } });
      G.later.push({ t: 3.6, fn: () => { if (e.hp > 0) G.spinBeams(e, { angs: [0, 1, 2, 3].map(i => a0 + 0.4 + i / 4 * TAU), warn: 1.0, dur: 2.6, speed: 0.55, half: 0.35, dmg: h.D * 0.8, color: 0xffe090 }); } });
      return 7.4;
    },
    mechwarden(G, e, h) {
      /* 萬機總動員:鍛造壓床兩輪 + 米字蒸汽 + 一圈大齒輪 */
      MOVES.press(G, e, h);
      G.later.push({ t: 3.4, fn: () => { if (e.hp > 0) G.burstLines(e, Array.from({ length: 8 }, (_, i) => i / 8 * TAU + Math.PI / 8), { warn: 0.9, len: 18, half: 0.7, dmg: h.D }); } });
      G.later.push({ t: 4.6, fn: () => { if (e.hp > 0) for (let i = 0; i < 6; i++) h.shot(i / 6 * TAU, 6.5, 12, 0xffd070, { kind: 'gear', r: 0.5, bounce: 1, life: 6, big: true }); } });
      return 5.6;
    },
    mushqueen(G, e, h) {
      /* 孢子女皇之舞:孢子圈連三圈(每一圈出口換一個位置,1.1 秒一圈),最後全場孢子雨 */
      for (let w = 0; w < 3; w++) G.later.push({ t: w * 1.1, fn: () => {
        if (e.hp <= 0) return;
        const cx = G.p.x, cz = G.p.z, gap = Math.floor(G.rand() * 7), R3 = 2.6, pts = [];
        for (let i = 0; i < 7; i++) { if (i === gap) continue; const a = i / 7 * TAU; pts.push({ x: cx + Math.sin(a) * R3, z: cz + Math.cos(a) * R3 }); }
        pts.forEach(q => G.dropCircle(q.x, q.z, 1.5, 1.0, h.D * 0.75, 0xc080e0));
      } });
      G.later.push({ t: 3.6, fn: () => { if (e.hp > 0) for (let i = 0; i < 10; i++) { const q = G.randSpot(2); G.dropCircle(q.x, q.z, 1.3, 1.0 + i * 0.06, h.D * 0.7, 0xc080e0); } } });
      return 5;
    },
    sporewarden(G, e, h) {
      /* 萬孢歸一:中央漩渦把人往裡拉(走得出來),外面一圈一圈的孢子雨,最後兩道往外擴的腐朽之環 */
      G.vortex(0, 0, { r: 2, pullR: 14, pull: 1.2, dur: 4.5, dmg: h.D * 0.5, color: 0x9a5ad0 });
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; G.dropCircle(Math.sin(a) * 8, Math.cos(a) * 8, 1.6, 1.2 + i * 0.15, h.D * 0.8, 0xc080e0); }
      const ga = G.rand() * TAU;
      [4.6, 5.4].forEach((t, i) => G.later.push({ t, fn: () => { if (e.hp > 0) G.sweepRing(0, 0, { speed: 6, maxR: 26, gapA: ga + i * 2.2, gapW: 1.1, dmg: h.D * 0.7, color: 0xb07ad0, low: G.low }); } }));
      return 7.2;
    },
    drumbeast(G, e, h) {
      /* 雷神鼓陣:四角四面雷鼓輪流擂響(每一面一圈擴散雷環,缺口朝房間中央),最後一聲雷十字 */
      const W = G.W - 2.5, H = G.H - 2.5;
      [[W, H], [-W, H], [-W, -H], [W, -H]].forEach(([x, z], i) => G.later.push({ t: i * 0.7, fn: () => {
        if (e.hp <= 0) return;
        G.ringMark(x, z, 1.1, 0xffe14a, 0.6);
        G.later.push({ t: 0.6, fn: () => { if (e.hp > 0) G.sweepRing(x, z, { speed: 7, maxR: 34, gapA: Math.atan2(-x, -z), gapW: 1.0, dmg: h.D * 0.8, color: 0xffe14a, low: G.low }); } });
      } }));
      G.later.push({ t: 3.6, fn: () => { if (e.hp > 0) MOVES.cross(G, e, h); } });
      return 5.6;
    },
    skywarden(G, e, h) {
      /* 天穹裂羽:三排扇形石羽 + 主角腳下十字天柱 + 一圈 24 根羽刃 */
      MOVES.feathers(G, e, h);
      G.later.push({ t: 1.4, fn: () => { if (e.hp > 0) [[0, 0], [3.4, 0], [-3.4, 0], [0, 3.4], [0, -3.4]].forEach(([x, z], i) => G.dropCircle(G.p.x + x, G.p.z + z, 1.8, 1.1 + (i ? 0.25 : 0), h.D, 0xfff0b0)); } });
      G.later.push({ t: 3.2, fn: () => { if (e.hp > 0) h.ring(24, 6, 9, 0xe8e4d8); } });
      return 4.2;
    },
    owlsage(G, e, h) {
      /* 星辰預言:三組星座圍著主角一組一組亮(1.2 秒一組,每組位置不一樣),最後從賢者射出三道星線 */
      for (let w = 0; w < 3; w++) G.later.push({ t: w * 1.25, fn: () => {
        if (e.hp <= 0) return;
        const n = 6, R = 3.8 + w * 0.7, a0 = G.rand() * TAU, cx = G.p.x, cz = G.p.z;
        const pts = Array.from({ length: n }, (_, i) => ({ x: Math.max(-G.W + 1, Math.min(G.W - 1, cx + Math.sin(a0 + i / n * TAU) * R)), z: Math.max(-G.H + 1, Math.min(G.H - 1, cz + Math.cos(a0 + i / n * TAU) * R)) }));
        pts.forEach(q => G.ringMark(q.x, q.z, 0.4, 0xffd27a, 1.2));
        G.strikeLines(pts.map((q, i) => G.lineBetween(q.x, q.z, pts[(i + 1) % n].x, pts[(i + 1) % n].z)), { warn: 1.2, half: 0.35, dmg: h.D, bolt: true, color: 0xffd27a });
      } });
      G.later.push({ t: 4.0, fn: () => { if (e.hp > 0) G.burstLines(e, [-0.4, 0, 0.4].map(o => Math.atan2(G.p.x - e.x, G.p.z - e.z) + o), { warn: 0.8, len: 20, half: 0.45, dmg: h.D, color: 0xffd27a }); } });
      return 5.2;
    },
    starwarden(G, e, h) {
      /* 群星墜落:房間四格,連三輪每輪兩格亮(預告 0.9 秒),最後 10 顆流星追著主角落 */
      const W = G.W, H = G.H;
      [0, 1.6, 3.2].forEach(t0 => G.later.push({ t: t0, fn: () => {
        if (e.hp <= 0) return;
        const qs = [[1, 1], [1, -1], [-1, 1], [-1, -1]].sort(() => G.rand() - 0.5).slice(0, 2);
        qs.forEach(([sx, sz]) => {
          const warn = G.floorPlane(sx * W / 2, sz * H / 2, W, H, 0xff5a6a, 0.16);
          G.later.push({ t: 0.9, fn: () => {
            G.removeMesh(warn);
            const lit = G.floorPlane(sx * W / 2, sz * H / 2, W, H, 0xa8c8ff, 0.32);
            G.areaFx({ dur: 0.6, every: 1, dmg: h.D * 0.85, meshes: [lit], inside: (px, pz) => px * sx > -G.p.r && pz * sz > -G.p.r });
          } });
        });
      } }));
      for (let i = 0; i < 10; i++) G.later.push({ t: 4.8 + i * 0.3, fn: () => { if (e.hp > 0) G.dropCircle(G.p.x, G.p.z, 1.3, 0.8, h.D * 0.8, 0xa8c8ff); } });
      return 8.6;
    },
    prismdragon(G, e, h) {
      /* 曙光審判:稜鏡吐息連三次(每次轉 ±0.7),之後水晶雨;放完龍身上的鱗片會碎(破綻 3.5 秒) */
      [0, 1.3, 2.6].forEach((t, i) => G.later.push({ t, fn: () => {
        if (e.hp <= 0) return;
        const a = Math.atan2(G.p.x - e.x, G.p.z - e.z) + [0, 0.7, -0.7][i], sx = e.x + Math.sin(a) * 5, sz = e.z + Math.cos(a) * 5;
        G.strikeLines([{ x: e.x, z: e.z, a, len: 5 }].concat([-0.6, -0.3, 0, 0.3, 0.6].map(o => ({ x: sx, z: sz, a: a + o, len: 14 }))), { warn: 1.0, half: 0.4, dmg: h.D, bolt: true, color: 0xfff4d0 });
      } }));
      G.later.push({ t: 4.0, fn: () => { if (e.hp > 0) for (let i = 0; i < 10; i++) { const q = i < 2 ? { x: G.p.x + (G.rand() - 0.5) * 3, z: G.p.z + (G.rand() - 0.5) * 3 } : G.randSpot(2); G.dropCircle(q.x, q.z, 1.3, 1.0 + i * 0.08, h.D * 0.85, 0xd8f0ff); } } });
      return 5.4;
    },
    chaostrue(G, e, h) {
      const key = e.kit.cur;
      if (key === 'p1') return ULTS.warden(G, Object.assign(e, { kit: Object.assign(e.kit, { tier: 3 }) }), h);
      if (key === 'p2') {
        /* 群主歸位:沉鐘的大鐘 + 萬機的米字蒸汽 + 星門的群星(縮短) */
        G.dropCircle(e.x, e.z, 5, 1.6, h.D * 1.2, 0xffd890);
        G.later.push({ t: 2.0, fn: () => { if (e.hp > 0) G.burstLines(e, Array.from({ length: 8 }, (_, i) => i / 8 * TAU), { warn: 0.9, len: 20, half: 0.7, dmg: h.D }); } });
        for (let i = 0; i < 8; i++) G.later.push({ t: 3.4 + i * 0.3, fn: () => { if (e.hp > 0) G.dropCircle(G.p.x, G.p.z, 1.3, 0.8, h.D * 0.8, 0xa8c8ff); } });
        return 6.4;
      }
      if (key === 'p3') {
        /* 起源之光開場:光牆一進第三階段就開始縮(03f originLight),再四道慢轉的光 + 兩圈混沌環 */
        if (!e.originOn) { e.originOn = true; G.originLight(e, h.D * 0.5); }
        const ga = G.rand() * TAU;
        [0, 0.7].forEach((t, i) => G.later.push({ t, fn: () => { if (e.hp > 0) G.sweepRing(e.x, e.z, { speed: 6.5, maxR: 26, gapA: ga + i * 2, gapW: 1.0, dmg: h.D * 0.8, color: 0xfff4d0, low: G.low }); } }));
        G.later.push({ t: 1.8, fn: () => { if (e.hp > 0) G.spinBeams(e, { angs: [0, 1, 2, 3].map(i => ga + 0.5 + i / 4 * TAU), warn: 1.0, dur: 3, speed: 0.6, half: 0.45, dmg: h.D * 0.8, color: 0xfff4d0 }); } });
        return 6;
      }
      /* 終焉(剩 10%):四輪米字裂縫(每輪轉 22.5 度),最後一個追著主角的大爆炸;放完破綻 5 秒 —— 最後的反擊機會 */
      for (let r = 0; r < 4; r++) G.later.push({ t: r * 1.0, fn: () => {
        if (e.hp > 0) G.burstLines(e, Array.from({ length: 8 }, (_, i) => (i + r * 0.25) / 8 * TAU), { warn: 0.8, len: 22, half: 0.6, dmg: h.D * 0.9, color: 0xff60b0 });
      } });
      G.later.push({ t: 4.4, fn: () => { if (e.hp > 0) G.dropCircle(G.p.x, G.p.z, 3, 1.4, h.D * 1.4, 0xfff4d0); } });
      return 6.2;
    }
  };

  /* ── 外觀:蓄力的金光、破綻的金圈(只改長相) ── */
  function ringFx(G, e, color, dur, r) {
    try { return G.ringMark(e.x, e.z, r || e.r + 1.2, color, dur); } catch (_) { return null; }
  }
  function say(G, e, text, color) {
    try { if (ArcUI.floatText) ArcUI.floatText(e.x, e.z, text, color); } catch (_) {}
  }

  function hpLock(e) {
    const PH = e.def.phases || 1, K = e.kit;
    if (PH <= 1 || !ArcBossKit.on) return null;
    const need = e.type === 'chaostrue' ? ['p1', 'p2', 'p3', 'last'][e.phase - 1] : e.phase === 1 && (K.tier >= 1 || e.type !== 'warden') ? 'p1' : null;
    if (e.type === 'chaostrue' && e.phase === 3) return K.done.last && !K.charge ? null : Math.max(1, Math.round(e.maxHp * 0.02));
    if (!need || (K.done[need] && !K.charge)) return null;
    /* 停在門檻上面一點點:原本的 bossAI 看「生命 < 門檻」才換階段,這一階段的必殺技放完才放行 */
    return Math.max(1, Math.ceil(e.maxHp * (1 - e.phase / PH)) + 1);
  }
  function init(G, e) {
    const f = G.floor;
    e.kit = { tier: tierOf(e.type, f), done: {}, pi: 0, ult: null, cur: null };
    if (e.mini && e.type !== 'knight' && !ARC_BOSSES[e.type].mini) e.kit.echo = true;
  }
  function h0(G, e) {
    const S = G.scale(G.floor).dmg, dmgK = G.weak(e), aTo = Math.atan2(G.p.x - e.x, G.p.z - e.z);
    const shotKind = { knight: 'blade', treant: 'thorn', warden: 'chaos', clockmaster: 'gear', mechwarden: 'gear', whale: 'bubble', mushqueen: 'bubble', sporewarden: 'thorn', skywarden: 'blade', owlsage: 'page', prismdragon: 'shard', chaostrue: 'chaos' }[e.type] || 'orb';
    const shotR = { blade: 0.3, thorn: 0.2, chaos: 0.3, gear: 0.24, bubble: 0.42 }[shotKind] || 0.22;
    const shot = (a, speed, dmg, color, extra) => G.enemyShot(e.x, e.z, a, speed, dmg * S * dmgK, color, Object.assign({ kind: shotKind, boss: true, r: shotR }, extra));
    const ring = (n, speed, dmg, color, off) => { for (let i = 0; i < n; i++) shot((off || 0) + i / n * TAU, speed, dmg, color); };
    return { S, dmgK, aTo, shot, ring, D: e.dmg * dmgK };
  }

  /* 開始放必殺技:蓄力(act 什麼都不做 → 被擊破會被 ArcCombat.interrupt 取消) */
  function castUlt(G, e, key) {
    const U = ULT[e.type];
    e.kit.done[key] = true;
    e.kit.cur = key;
    e.step = (e.step || 0) + 1;   // 必殺技也算出了一招
    const name = e.type === 'chaostrue' ? ({ p1: '混沌原初', p2: '群主歸位', p3: '起源開闢', last: '終焉' }[key] || U.name) : U.name;
    try { ArcUI.banner(name, (e.def.name || '') + ' · 必殺技'); } catch (_) {}
    try { if (G.bulletTime && e.type === 'chaostrue' && key === 'last') G.bulletTime(0.6); } catch (_) {}
    const mark = ringFx(G, e, 0xffd27a, U.charge, e.r + 1.4);
    e.mesh && e.mesh.userData && (e.mesh.userData.ultGlow = 1);
    const act = { t: U.charge, run: () => {}, ult: true, end: () => {
      if (mark) G.removeMesh(mark);
      if (e.hp <= 0) return;
      let dur = 3;
      try { dur = ULTS[e.type](G, e, h0(G, e)) || 3; } catch (err) { console.warn('boss ult', err); }
      e.kit.ult = { until: G.time + dur, name };
      /* 3.72.0 典藏特效(04v-vfx-boss.js):放出的那一刻 */
      if (typeof ArcBossKit !== 'undefined' && ArcBossKit.onRelease) try { ArcBossKit.onRelease(G, e, key, name, dur); } catch (_) {}
      /* 必殺技放的期間不出別的招;spinBeams 這類會自己接手 e.act */
      if (!e.act) e.act = { t: dur, run: () => {}, ult: true, keep: true };
      e.cd = Math.max(e.cd, 0.2);
    } };
    e.act = act;
    e.kit.charge = act;
    if (typeof ArcBossKit !== 'undefined' && ArcBossKit.onUlt) try { ArcBossKit.onUlt(G, e, key, name); } catch (_) {}
  }
  function startRest(G, e, dur, why) {
    const U = ULT[e.type] || {};
    e.kit.ult = null; e.kit.charge = null;
    if (e.mesh && e.mesh.userData) e.mesh.userData.ultGlow = 0;
    const m = ringFx(G, e, 0xffe08a, dur, e.r + 0.9);
    /* 破綻是一個不做事的 act(原本的 bossAI 照樣會檢查換階段、倒數 act):
       e.rest 給 damage(受傷 ×1.3)和 03b(削韌 ×2)看;擊破不會把破綻打斷(03b interrupt 看 act.rest) */
    e.rest = dur;
    e.act = { t: dur, rest: true, run: dt2 => { e.rest = Math.max(0, e.rest - dt2); e.face = Math.atan2(G.p.x - e.x, G.p.z - e.z); },
      end: () => { e.rest = 0; e.cd = Math.max(e.cd, 0.8); if (m) G.removeMesh(m); } };
    say(G, e, why === 'broken' ? '必殺技被打斷!破綻!' : (U.restName ? U.restName + '!破綻!' : '破綻!'), 0xffe08a);
    try { ArcUI.toast(why === 'broken' ? '打斷必殺技!Boss 破綻 ' + dur + ' 秒:受傷 +30%、削韌 ×2' : 'Boss 破綻 ' + dur + ' 秒:受傷 +30%、削韌 ×2'); } catch (_) {}
    if (typeof ArcBossKit !== 'undefined' && ArcBossKit.onRest) try { ArcBossKit.onRest(G, e, dur, why); } catch (_) {}
  }

  function install(G) {
    if (!G || G.__bossKitOn || typeof G.bossAI !== 'function') return;
    G.__bossKitOn = true;
    const orig = G.bossAI;
    G.bossAI = function (e, dt) {
      if (!ArcBossKit.on || !e || !e.boss || e.kitOff || !ARC_BOSSES[e.type]) return orig.apply(this, arguments);   // kitOff:測試要看原本那一招時用
      if (!e.kit) init(this, e);
      const K = e.kit;
      /* 生命鎖:這一階段的必殺技還沒放完,生命不會掉過下一階段的門檻(第 100 層剩 10% 的終焉放完之前不會倒) */
      e.hpFloor = hpLock(e);
      /* 必殺技蓄力被擊破打斷(act 被 interrupt 換掉了) */
      if (K.charge && e.act !== K.charge && !K.ult) { K.charge = null; if (e.mesh && e.mesh.userData) e.mesh.userData.ultGlow = 0; startRest(this, e, 4, 'broken'); }
      /* 必殺技放完 → 破綻 */
      if (K.ult && this.time >= K.ult.until && (!e.act || e.act.keep)) {
        e.act = null;
        startRest(this, e, (ULT[e.type] || {}).rest || 3, 'done');
      }
      /* 必殺技還在放(收尾被擊破打斷也一樣):不出別的招 */
      if (K.ult && this.time < K.ult.until && !e.act) e.act = { t: K.ult.until - this.time, run: () => {}, ult: true, keep: true };
      /* 正在出招、蓄力、放必殺技或破綻中:交給原本的 bossAI(它會檢查換階段、倒數 act) */
      if (e.act) return orig.apply(this, arguments);
      /* 該放必殺技了(沒在出招時) */
      if (!(e.st.blind && e.st.blind.t > 0)) {
        const key = ultDue(this, e);
        if (key && (e.def.phases || 1) > 1 && e.phase === 1 && key === 'p2') { /* 等換階段 */ }
        else if (key) { castUlt(this, e, key); return; }
      }
      /* 節奏:照這一隻的 pattern 決定下一招 */
      const P = patternOf(e);
      if (P && e.type !== 'chaostrue') {
        const want = P[K.pi % P.length];
        if (typeof want === 'string') {
          /* 新招:跟原本一樣先靠近、冷卻到了才出 */
          e.cd -= dt * (e.phase >= 2 ? 1.4 : 1);
          const dx = this.p.x - e.x, dz = this.p.z - e.z, d = Math.hypot(dx, dz) || 1;
          if (d > 4.5) this.moveCircle(e, dx / d * e.speed * this.slowK(e) * dt, dz / d * e.speed * this.slowK(e) * dt);
          e.face = Math.atan2(dx, dz);
          if (e.cd > 0) return;
          K.pi++; e.step = (e.step || 0) + 1;
          let cd = 2;
          try { cd = MOVES[want](this, e, h0(this, e)) || 2; } catch (err) { console.warn('boss move', want, err); }
          e.cd = cd * (e.mini ? 1.3 : 1) * (e.type === 'warden' && e.phase >= 2 ? 0.85 : 1);
          return;
        }
        /* e.step 照樣一直往上數(別的地方拿它算出了幾招),只是把餘數對到這一招 */
        const M = e.type === 'bellwarden' && e.phase >= 2 ? 4 : 3, s0 = e.step || 0;
        e.step = s0 + (((want - s0) % M) + M) % M;
        const before = e.step;
        const r = orig.apply(this, arguments);
        if (e.step !== before) K.pi++;
        return r;
      }
      return orig.apply(this, arguments);
    };
    /* 出場:橫幅寫上第幾型 / 回聲 */
    const spawn0 = G.spawnBoss;
    G.spawnBoss = function () {
      const r = spawn0.apply(this, arguments);
      try {
        const e = this.boss;
        if (e && ArcBossKit.on) {
          init(this, e);
          const t = e.kit.tier, title = e.kit.echo ? TITLES.echo : (TITLES[e.type] || [])[t];
          if (title) ArcUI.banner(e.def.name + ' · ' + title, e.def.phases > 1 ? '第一階段' : e.mini ? '小 Boss' : '');
        }
      } catch (_) {}
      return r;
    };
  }

  return { on: true, install, tierOf, patternOf, ultDue, ULT, ULTS, MOVES, TITLES, castUlt, startRest, onUlt: null, onRest: null, onRelease: null, onAff: null };
})();
ArcBossKit.install(ArcGame);
