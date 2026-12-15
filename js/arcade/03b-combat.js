/* ============================================
   遊戲大廳 · 戰鬥第二層(12/15)
   ────────────────────────────────────────────
   03-engine.js 只在 damage()、status() 裡留了掛勾,其餘都在這一支裡包起來:

   一、所有流派共用
     · 屬性弱點 / 抗性:打到弱點 +20%、抗性 -30%(腐蝕再加),最少 ×0.5;真實傷害不看
     · 韌性條:精英 60、小 Boss 120、Boss 每階段 200(每 10 層 +10%);盧恩派連小怪都有 20
       每一招對每隻怪只削一次:單牌 10 / 組合 20 / 大招 40
       盧恩:非弱點 ×1、弱點 ×3;其他流派:非弱點 ×0.5、弱點 ×1.5
       打空 → 擊破:僵直(Boss 1.5 秒、精英 2.5 秒)、打斷蓄力、受到傷害 +25%,6 秒後回滿
       擊破的屬性有各自的追加效果(火燃燒、冰凍住、雷連鎖、風擊退、物理流血、聖回血、暗加深易傷…)
     · 控制抗性:每被硬控一次 +25%、時間照比例縮短;滿了免疫 4 秒;3 秒沒被控每秒 -10%。Boss 從 50% 起
     · 蓄力預告:精英每 6 秒左右原地蓄力 1.2 秒砸地(紅圈);Boss 出招前的蓄力有進度條。擊破可以打斷
     · 精英詞綴:1~10 層 1 個,11 層起 2 個(反射、閃現 11 層起才有)
     · Boss 流派相性:每個 Boss 怕一派(+30%),20 層起還會抗一派(-15%)

   二、六派的主要機制
     · 盧恩  擊破 + 超擊破(擊破中的怪,每一招再吃一次以削韌量算的真實傷害)
     · 塔羅  每招隨機打 N 段(組合技 3~5);爆擊 = 多一段(也算爆擊);連續 3 次最少段 → 下一招最多段
             擊破:下一招必定最多段
     · 干支  五行相生連擊(gzFlow 在 04d-schools2-fx.js),這裡算連擊的傷害加成;擊破 +3 連擊
     · 煉金  燃燒 / 中毒 / 腐蝕疊層;2 張組合技引爆一種(×1.5),大招引爆全部(×2)並傳染
             擊破:身上的持續傷害立刻跳 2 秒份
     · 易經  5 秒內累積陰陽爻,時間到依數量爆炸;三陰三陽立刻成卦;陰多傷害 ×0.8 換冰凍
             擊破:卦象倒數停 2 秒
     · 占星  熱度:每次出牌結算,40 / 70 以上追加 1 / 2 道星光,滿 100 再超新星,之後冷卻 3 秒
             擊破:熱度 +15
     其他技能裡舊的「之後幾秒每秒幾點」持續傷害(arcDot)也改成疊這裡的層數

   畫面:怪頭上的小標籤(韌性條、護盾、蓄力、弱點、狀態、詞綴)、左上角的流派狀態列、
   牌上的屬性與段數 / 疊層、選流派畫面的 Boss 相性。
============================================ */

const ARC_ELEM_ZH = { phys: '物', fire: '火', ice: '冰', thunder: '雷', wind: '風', water: '水', poison: '毒', holy: '聖', dark: '暗' };
const ARC_ELEMS = Object.keys(ARC_ELEM_ZH);
const ARC_ELEM_COLOR = { phys: 0xd8d0c0, fire: 0xff7a3a, ice: 0x8fd8ff, thunder: 0xffd84a, wind: 0x8fe0b0,
                         water: 0x5ab0ff, poison: 0xa0d050, holy: 0xfff0a0, dark: 0xb08aff, none: 0xe8e0ff, true: 0xffffff };

/* 牌的屬性改了(12/15),效果程式裡寫死的屬性在這裡換掉:那一張牌打出來、而且還是舊屬性的那一下才換 */
const ARC_ELEM_SWAP = {
  thurisaz: { from: 'phys', to: 'thunder' },
  jia:      { from: 'phys', to: 'wind' },
  tiger:    { from: 'phys', to: 'wind' },
  rat:      { from: 'phys', to: 'water' }
};

const ARC_TOUGH = {
  elite: 60, mini: 120, boss: 200, rune: 20,
  hit: { single: 10, combo: 20, ult: 40 },
  refill: 6, vuln: 0.25
};

/* 持續傷害:rate 是每層每秒幾點 */
const ARC_DOT = {
  burn:    { name: '燃燒', icon: '🔥', elem: 'fire',   rate: 1.5, dur: 4, color: 0xff7a3a },
  poison:  { name: '中毒', icon: '🧪', elem: 'poison', rate: 1,   dur: 8, color: 0xa0d050 },
  corrode: { name: '腐蝕', icon: '🫧', elem: 'water',  rate: 0.8, dur: 6, color: 0x5ab0ff },
  bleed:   { name: '流血', icon: '🩸', elem: 'phys',   rate: 2,   dur: 4, color: 0xd04a4a }
};
const ARC_DOT_CAP = 10;

/* 煉金:每張牌疊什麼、疊幾層、這張牌最多疊到幾層 [層數, 上限] */
const ARC_ALC_STACK = {
  sulfur: { burn: [3, 8] }, azoth: { corrode: [2, 8] }, salt: { corrode: [1, 6] },
  lead: { poison: [2, 10] }, tin: {}, iron: { burn: [1, 5] }, copper: { poison: [1, 6] },
  quick: { poison: [2, 8], corrode: [1, 6] }, silver: { corrode: [2, 8] }, gold: { burn: [2, 8] },
  calcine: { burn: [3, 10] }, dissolve: { corrode: [3, 10] }, putrefy: { poison: [3, 10] },
  separate: { corrode: [1, 6] }, distill: { corrode: [2, 8] }, sublime: { burn: [1, 6] },
  conjoin: { burn: [1, 8], poison: [1, 8] }, ferment: { poison: [3, 10] }, coagulate: { corrode: [1, 6] },
  fixate: {}, multiply: { mult: true }, project: { burn: [3, 10] }
};
/* 煉金:2 張的組合技各引爆哪一種(大招引爆全部 + 傳染) */
const ARC_ALC_DETONATE = {
  alPewter: 'poison', alSteel: 'burn', alBronze: 'burn', alAmalgam: 'poison', alLunar: 'corrode',
  alElectrum: 'corrode', alMidas: 'burn', alNigredo2: 'poison', alAlbedo2: 'corrode', alCitrin2: 'burn', alRubedo2: 'burn'
};

/* 塔羅:每張牌的段數區間(沒寫的單牌 1~3;組合技 2~4;大招 3~5) */
const ARC_TAROT_SEG = {
  chariot: [2, 3], strength: [2, 4], tower: [1, 5], wheel: [1, 5], death: [2, 4],
  judgement: [2, 3], sun: [2, 4], world: [3, 4]
};

/* 易經:幾爻爆多少 */
const ARC_HEX_DMG = [0, 10, 24, 40, 60, 80, 120];

/* 精英詞綴(deep:11 層起才有) */
const ARC_AFFIXES = {
  hard:    { name: '堅硬',     text: '韌性條兩倍' },
  swift:   { name: '迅捷',     text: '移動快 40%' },
  split:   { name: '分裂',     text: '死掉會分成兩隻小的' },
  shield:  { name: '護盾',     text: '多一層生命 30% 的護盾' },
  reflect: { name: '反射',     text: '每 6 秒有 1 秒把傷害彈回來', deep: true },
  leech:   { name: '吸血',     text: '打到你會回血' },
  summon:  { name: '召喚',     text: '每 8 秒叫 2 隻小怪' },
  rage:    { name: '狂暴',     text: '血量低於 30% 攻擊變快' },
  aura:    { name: '治療光環', text: '每秒幫附近的怪回 2% 血' },
  bomb:    { name: '爆炸遺言', text: '死掉 1 秒後爆炸' },
  ward:    { name: '元素護體', text: '多一種抗性' },
  blink:   { name: '閃現',     text: '被打 5 下就瞬移', deep: true }
};

/* Boss 流派相性:怕哪一派(+30%)、20 層起抗哪一派(-15%) */
const ARC_SCHOOL_ORDER = ['rune', 'tarot', 'iching', 'astro', 'ganzhi', 'alchemy'];
const ARC_BOSS_AFF = { knight: { weak: 'rune', resist: 'iching' }, treant: { weak: 'alchemy', resist: 'astro' } };
const ARC_STATUS_ICON = { freeze: '❄️', stun: '💫', slow: '🐌', vuln: '💔', wet: '💧', weaken: '🥀', charm: '💗', blind: '🌑', turn: '💞' };

function arcSchoolName(id) {
  const s = ARC_SCHOOLS.find(x => x.id === id);
  return s ? s.name : id;
}

/* 這一層的 Boss 怕哪一派、抗哪一派;沒有 Boss 的層回 null */
function arcBossAffinity(floor) {
  const kind = ArcGame.floorKind(floor);
  const type = { mini: 'knight', boss: 'treant', gate: 'warden' }[kind];
  if (!type) return null;
  let a;
  if (type === 'warden') {
    const i = ((Math.floor(floor / 10) - 1) % 6 + 6) % 6;
    a = { weak: ARC_SCHOOL_ORDER[i], resist: ARC_SCHOOL_ORDER[(i + 3) % 6] };
  } else a = ARC_BOSS_AFF[type];
  return { type, name: ARC_BOSSES[type].name, weak: a.weak, resist: floor >= 20 ? a.resist : null };
}

const ArcCombat = {
  serial: 0,
  tags: new Map(),
  hex: null,
  heat: 0,
  heatLock: 0,
  tarotLow: 0,
  tarotBreak: false,

  reset() {
    this.hex = null;
    this.heat = 0;
    this.heatLock = 0;
    this.tarotLow = 0;
    this.tarotBreak = false;
  },

  school(G) { return G.opt && G.opt.school; },

  /* ════════ 生怪 ════════ */
  initEnemy(G, e) {
    const def = e.def, f = G.floor || 1;
    e.weak = (def.weak || []).slice();
    e.resist = (def.resist || []).slice();
    if (e.type === 'warden') this.rollWarden(G, e);
    e.ccRes = e.boss ? 0.5 : 0;
    e.ccBase = e.ccRes;
    e.ccLast = -99;
    e.ccImm = 0;
    e.affix = [];
    if (e.elite && !e.boss) {
      const pool = Object.keys(ARC_AFFIXES).filter(k => !ARC_AFFIXES[k].deep || f >= 11);
      const n = f >= 11 ? 2 : 1;
      while (e.affix.length < n && pool.length) e.affix.push(pool.splice(Math.floor(G.rand() * pool.length), 1)[0]);
      e.slamCd = 3 + G.rand() * 3;
    }
    const has = k => e.affix.includes(k);
    if (has('swift')) e.speed *= 1.4;
    if (has('shield')) { e.shield = e.maxHp * 0.3; e.shieldMax = e.shield; }
    if (has('ward')) {
      const left = ARC_ELEMS.filter(x => !e.weak.includes(x) && !e.resist.includes(x));
      if (left.length) e.resist.push(left[Math.floor(G.rand() * left.length)]);
    }
    if (has('reflect')) e.reflCd = 4 + G.rand() * 2;
    if (has('summon')) e.sumCd = 5;
    if (has('aura')) e.auraCd = 1;
    /* 韌性條 */
    let max = 0;
    if (e.boss) max = def.mini ? ARC_TOUGH.mini : ARC_TOUGH.boss;
    else if (e.elite) max = ARC_TOUGH.elite;
    else if (this.school(G) === 'rune' && !e.minion) max = ARC_TOUGH.rune;
    if (max) {
      max *= 1 + 0.1 * Math.floor(f / 10);
      if (has('hard')) max *= 2;
      max = Math.round(max);
      e.tough = { max, v: max, broken: 0, breaks: 0 };
    }
    /* Boss 流派相性 */
    e.schoolK = 1;
    if (e.boss) {
      const a = arcBossAffinity(f);
      const sc = this.school(G);
      if (a && a.type === e.type) {
        if (a.weak === sc) e.schoolK = 1.3;
        else if (a.resist === sc) e.schoolK = 0.85;
      }
    }
    e._ph = e.phase;
  },

  /* 混沌守門者:每個階段隨機兩個弱點、一個抗性 */
  rollWarden(G, e) {
    const pool = ARC_ELEMS.slice();
    const take = () => pool.splice(Math.floor(G.rand() * pool.length), 1)[0];
    e.weak = [take(), take()];
    e.resist = [take()];
  },

  /* ════════ 出手 ════════ */
  beginCast(G, ctx) {
    const kind = ctx.kind === 'combo' ? (ctx.def.ult ? 'ult' : 'combo') : 'single';
    const cx = { serial: ++this.serial, kind, def: ctx.def, cards: (ctx.cards || []).slice(), t: G.time };
    const sc = this.school(G);
    if (sc === 'rune' && kind === 'single' && ctx.def.id === 'perthro') {
      cx.elem = ARC_ELEMS[Math.floor(G.rand() * ARC_ELEMS.length)];
      ArcUI.dmgNum(G.p.x, G.p.z, '命運:' + ARC_ELEM_ZH[cx.elem], false, cx.elem, 'info');
    }
    if (sc === 'tarot') {
      cx.seg = this.tarotRoll(G, cx);
      ArcUI.dmgNum(G.p.x, G.p.z, cx.seg.n + ' 段' + (cx.seg.pity === 'break' ? '(擊破)' : cx.seg.pity ? '(保底)' : ''), false, null, 'info');
    }
    G._cx = cx;
  },

  endCast(G, ctx) {
    const cx = G._cx;
    if (!cx) return;
    const sc = this.school(G);
    if (sc === 'alchemy' && cx.kind !== 'single') {
      const types = cx.kind === 'ult' ? Object.keys(ARC_DOT) : [ARC_ALC_DETONATE[cx.def.id]].filter(Boolean);
      if (types.length) {
        G.later.push({ t: 0.35, fn: () => {
          let n = 0;
          /* 先記下這一刻身上有東西可以引爆的怪:傳染出去的層數留著,不會在同一招裡又被引爆、傳回來 */
          const list = G.enemies.filter(e => e.spawn <= 0 && e.hp > 0 && e.dot && types.some(tp => e.dot[tp] && e.dot[tp].n) &&
            Math.hypot(e.x - G.p.x, e.z - G.p.z) <= 11);
          const skip = new Set(list);
          list.forEach(e => { if (e.hp > 0 && this.detonate(G, e, types, cx.kind === 'ult', skip)) n++; });
          if (n) ArcUI.toast(cx.kind === 'ult' ? `引爆全部、傳染開來(${n} 隻)` : `引爆${ARC_DOT[types[0]].name}(${n} 隻)`);
        } });
      }
    }
    if (sc === 'iching') this.addYao(G, cx);
    if (sc === 'astro') this.astroCast(G, cx);
    ArcUI.refreshSchool && ArcUI.refreshSchool();
  },

  /* 這一招的屬性(組合技用第一張牌的) */
  castElem(G, cx) {
    if (cx.kind === 'single') return cx.def.elem;
    const r = cx.cards.map(id => G.card(id)).find(x => x && x.elem && x.elem !== 'none');
    return r ? r.elem : 'none';
  },

  /* ════════ 傷害的掛勾(03-engine.js damage()) ════════ */
  prep(G, e, o) {
    o = Object.assign({}, o);
    o._tag = '';
    const src = o.src || 'card';
    if (src !== 'card' || o.seg) return o;
    const cx = G._cx || null;
    o._cx = cx;
    const sw = o.card && ARC_ELEM_SWAP[o.card];
    if (sw && (o.elem || 'phys') === sw.from) o.elem = sw.to;
    else if (cx && cx.elem && o.elem !== 'true') o.elem = cx.elem;
    return o;
  },

  /* 塔羅:一下拆成好幾段。回傳第一段的傷害;不拆就回 null */
  split(G, e, amt, o) {
    if (this.school(G) !== 'tarot' || (o.src || 'card') !== 'card' || o.seg || o.elem === 'true') return null;
    const cx = o._cx;
    if (!cx || !cx.seg || amt < 6) return null;
    /* 同一招打同一隻:前 3 下才拆(持續地形每一跳都拆的話數字會滿天飛) */
    if (e._segSer !== cx.serial) { e._segSer = cx.serial; e._segN = 0; }
    if (++e._segN > 3) return null;
    let crit = false;
    if (!o.noCrit) {
      if (o.crit || G._maskCrit) { crit = true; G._maskCrit = false; }
      else crit = G.rand() < G.stat('Crit_Rate');
    }
    let extra = 0;
    if (crit) {
      extra = 1;
      if (G.rand() < Math.max(0, Math.min(1, G.stat('Crit_Damage') - 1.5))) extra = 2;
    }
    const n = cx.seg.n, total = n + extra;
    const per = amt / cx.seg.avg * 1.1;
    let first = 0;
    for (let i = 0; i < total; i++) {
      const oo = Object.assign({}, o, { seg: true, noCrit: true, crit: false, segCrit: i >= n, noEnergy: i > 0 });
      if (i === 0) first = G.damage(e, per, oo);
      else G.later.push({ t: i * 0.09, fn: () => { if (e.hp > 0) G.damage(e, per, oo); } });
    }
    return first;
  },

  tarotRoll(G, cx) {
    let r;
    if (cx.kind === 'ult') r = [3, 5];
    else if (cx.kind === 'combo') r = [3, 5];
    else r = ARC_TAROT_SEG[cx.def.id] || [1, 3];
    const [mn, mx] = r;
    let n = mn + Math.floor(G.rand() * (mx - mn + 1)), pity = false;
    if (this.tarotBreak) { n = mx; this.tarotBreak = false; this.tarotLow = 0; pity = 'break'; }
    else if (this.tarotLow >= 3) { n = mx; this.tarotLow = 0; pity = true; }
    else if (n === mn) this.tarotLow++;
    else this.tarotLow = 0;
    return { n, mn, mx, avg: (mn + mx) / 2, pity };
  },

  mul(G, e, v, o) {
    const el = o.elem, src = o.src || 'card';
    if (el === 'true') return v;
    let k = 1;
    if (el && el !== 'none') {
      if (e.weak && e.weak.includes(el)) { k += 0.2; o._tag = 'weak'; }
      else if (e.resist && e.resist.includes(el)) { k -= 0.3; o._tag = 'resist'; }
    }
    const c = e.dot && e.dot.corrode ? e.dot.corrode.n : 0;
    if (c) k += Math.min(0.3, 0.03 * c);
    v *= Math.max(0.5, k);
    if (e.tough && e.tough.broken) v *= 1 + (e.tough.vuln || ARC_TOUGH.vuln);
    if (src !== 'relic' && e.schoolK && e.schoolK !== 1) v *= e.schoolK;
    if (src === 'card' && this.school(G) === 'ganzhi' && G._gzChain > 0) {
      v *= 1 + (G.ownedRelic('gzWheel') ? 0.05 : 0.04) * Math.min(25, G._gzChain);
    }
    /* 反射:這 1 秒裡打它的傷害只剩兩成,還會彈一發回來 */
    if (src === 'card' && e.reflOn > G.time) {
      v *= 0.2;
      o._tag = 'resist';
      if (!e._reflShot || G.time - e._reflShot > 0.3) {
        e._reflShot = G.time;
        G.enemyShot(e.x, e.z, Math.atan2(G.p.x - e.x, G.p.z - e.z), 7, e.dmg * 0.5, 0xe0e8ff);
      }
    }
    return v;
  },

  /* 精英的護盾先吃掉 */
  absorb(G, e, v, o) {
    if (!(e.shield > 0) || o.elem === 'true') return v;
    const s = Math.min(e.shield, v);
    e.shield -= s;
    if (s >= v) { o._absorbed = true; o._tag = 'shield'; }
    return v - s;
  },

  after(G, e, v, o) {
    const src = o.src || 'card';
    if (src !== 'card' || e.hp <= 0) return;
    if (e.affix && e.affix.includes('blink')) this.blinkHit(G, e);
    const cx = o._cx;
    if (!cx) return;
    const sc = this.school(G);
    /* 韌性條與超擊破:同一招、同一隻只算一次 */
    if (e.tough && e._tSer !== cx.serial) {
      e._tSer = cx.serial;
      const base = ARC_TOUGH.hit[cx.kind] || 10;
      const isWeak = e.weak && e.weak.includes(o.elem);
      const amt = base * (sc === 'rune' ? (isWeak ? 3 : 1) : (isWeak ? 1.5 : 0.5));
      if (e.tough.broken) {
        if (sc === 'rune') {
          const x = Math.round(amt * 1.2 * (1 + (G.goldPower ? G.goldPower() : 0)));
          G.later.push({ t: 0.06, fn: () => G.damage(e, x, { elem: 'true', src: 'super', noCrit: true, _super: true }) });
        }
      } else {
        e.tough.v -= amt;
        if (e.tough.v <= 0) this.breakEnemy(G, e, o.elem || 'none');
      }
    }
    /* 煉金:疊層(同一招、同一隻只疊一次) */
    if (sc === 'alchemy' && e._aSer !== cx.serial && e.hp > 0) {
      e._aSer = cx.serial;
      const ids = cx.kind === 'single' ? [cx.def.id] : cx.cards;
      ids.forEach(id => {
        const tbl = ARC_ALC_STACK[id];
        if (!tbl) return;
        if (tbl.mult) {
          Object.keys(e.dot || {}).forEach(tp => { const d = e.dot[tp]; d.n = Math.min(ARC_DOT_CAP, Math.ceil(d.n * 1.5)); d.t = ARC_DOT[tp].dur; });
          return;
        }
        Object.keys(tbl).forEach(tp => this.addDot(e, tp, tbl[tp][0], tbl[tp][1]));
      });
    }
  },

  /* ════════ 擊破 ════════ */
  breakEnemy(G, e, elem) {
    const T = e.tough;
    T.v = 0;
    T.broken = G.time + ARC_TOUGH.refill;
    T.breaks++;
    T.vuln = elem === 'dark' ? 0.4 : ARC_TOUGH.vuln;
    const dur = e.boss ? 1.5 : e.elite ? 2.5 : 1.2;
    /* 擊破的僵直不吃控制抗性,Boss 也不會換成減速 */
    e.st.stun = { t: dur, p: 0 };
    this.interrupt(G, e);
    if (G.run) G.run.breaks = (G.run.breaks || 0) + 1;
    ArcUI.dmgNum(e.x, e.z, '擊破!', true, elem, 'break');
    G.shock(e.x, e.z, e.r * 2.6, ARC_ELEM_COLOR[elem] || 0xffffff);
    const near = (r, fn) => G.enemies.slice().forEach(o => {
      if (o !== e && o.spawn <= 0 && o.hp > 0 && Math.hypot(o.x - e.x, o.z - e.z) < r + o.r) fn(o);
    });
    switch (elem) {
      case 'fire':    this.addDot(e, 'burn', 5, ARC_DOT_CAP); break;
      case 'poison':  this.addDot(e, 'poison', 5, ARC_DOT_CAP); break;
      case 'water':   this.addDot(e, 'corrode', 4, ARC_DOT_CAP); e.st.wet = { t: 4, p: 0.3 }; break;
      case 'phys':    this.addDot(e, 'bleed', 4, ARC_DOT_CAP); break;
      case 'ice':     e.st.freeze = { t: dur + 1, p: 0 }; break;
      case 'thunder': {
        let n = 0;
        near(5, o => { if (n++ < 3) { G.bolt(e.x, e.z, o.x, o.z, 0xffd84a); G.damage(o, 15, { elem: 'thunder', src: 'break', noCrit: true }); } });
        break;
      }
      case 'wind': near(3.5, o => G.knock(o, Math.atan2(o.x - e.x, o.z - e.z), 1.4)); break;
      case 'holy': G.heal(Math.round(G.stat('Max_HP') * 0.05)); break;
      default: break;
    }
    /* 盧恩打小怪的擊破:爆一圈 */
    if (!e.elite && !e.boss) near(1.8, o => G.damage(o, 10, { elem: elem === 'none' ? 'phys' : elem, src: 'break', noCrit: true }));
    /* 各派的擊破加成 */
    const sc = this.school(G);
    if (sc === 'alchemy' && e.dot && e.hp > 0) {
      /* 身上的持續傷害立刻跳 2 秒份(不扣層數) */
      Object.keys(e.dot).forEach(tp => {
        const d = e.dot[tp];
        if (!d.n || e.hp <= 0) return;
        G.damage(e, Math.max(1, Math.round(ARC_DOT[tp].rate * d.n * 2)), { elem: ARC_DOT[tp].elem, src: 'dot', noCrit: true, _dot: true });
      });
    }
    if (sc === 'tarot' && !this.tarotBreak) {
      this.tarotBreak = true;
      ArcUI.dmgNum(G.p.x, G.p.z, '下一招最多段', false, null, 'info');
    }
    if (sc === 'iching' && this.hex) {
      this.hex.until += 2;
      ArcUI.dmgNum(G.p.x, G.p.z, '卦象 +2 秒', false, 'holy', 'info');
    }
    if (sc === 'astro' && G.time >= this.heatLock) {
      this.heat = Math.min(100, this.heat + 15);
      ArcUI.dmgNum(G.p.x, G.p.z, '熱度 +15', false, 'fire', 'info');
    }
    ArcUI.refreshSchool && ArcUI.refreshSchool();
    /* 干支:擊破 +3 連擊 */
    if (sc === 'ganzhi') {
      G._gzChain = (G._gzChain || 0) + 3;
      G._gzUntil = Math.max(G._gzUntil || 0, G.time + 3);
      if (!G._gzLast) G._gzLast = 'earth';
      ArcUI.refreshHand();
    }
  },

  /* 打斷正在蓄力的招式 */
  interrupt(G, e) {
    if (e.slam) { G.removeMesh(e.slam.mark); e.slam = null; e.slamCd = 4; }
    if (e.lineMark) { G.removeMesh(e.lineMark); e.lineMark = null; }
    e.winding = 0;
    e.charging = null;
    e.windup = false;
    if (e.blinkTo) { G.removeMesh(e.blinkTo.mark); e.blinkTo = null; e.cd = 2; }
    if (e.boss && e.act) {
      const a = e.act;
      e.act = null;
      /* 蓄力中(run 什麼都不做)直接取消;已經在放的招式,把收尾(收雷射)做完 */
      if (a.run && a.run.length > 0 && a.end) { try { a.end(); } catch (err) { console.warn(err); } e.act = null; }
      e.cd = Math.max(e.cd || 0, 1.2);
      ArcUI.toast('打斷了!');
    }
  },

  /* ════════ 持續傷害 ════════ */
  /* 舊技能的「每秒幾點、幾秒」換成層數:總傷害 ÷ 一層的總傷害,四捨五入,至少 1 層 */
  dotLayers(tp, total) { return Math.max(1, Math.round(total / (ARC_DOT[tp].rate * ARC_DOT[tp].dur))); },
  dotOfElem(elem) { return { fire: 'burn', poison: 'poison', water: 'corrode', phys: 'bleed' }[elem] || 'burn'; },

  addDot(e, tp, n, cap) {
    e.dot = e.dot || {};
    const d = e.dot[tp] || (e.dot[tp] = { n: 0, t: 0, acc: 0 });
    if (d.n < cap) d.n = Math.min(cap, d.n + n);
    d.t = ARC_DOT[tp].dur;
  },

  tickDots(G, e, dt) {
    if (!e.dot) return;
    let due = false;
    e._dotT = (e._dotT || 0) - dt;
    if (e._dotT <= 0) { e._dotT = 0.5; due = true; }
    for (const tp of Object.keys(e.dot)) {
      const d = e.dot[tp];
      d.t -= dt;
      d.acc += ARC_DOT[tp].rate * d.n * dt;
      if (due && d.acc >= 1) {
        const x = Math.floor(d.acc);
        d.acc -= x;
        G.damage(e, x, { elem: ARC_DOT[tp].elem, src: 'dot', noCrit: true, _dot: true });
        if (e.hp <= 0) return;
      }
      if (d.t <= 0 || !d.n) delete e.dot[tp];
    }
  },

  /* 引爆:剩下的持續傷害 ×1.5(大招 ×2)一次打完;spread 的話先把一半的層數傳給附近的怪 */
  detonate(G, e, types, spread, skip) {
    if (!e.dot) return false;
    let total = 0, main = null, best = 0;
    types.forEach(tp => {
      const d = e.dot[tp];
      if (!d || !d.n) return;
      const v = ARC_DOT[tp].rate * d.n * Math.max(1, d.t) * (spread ? 2 : 1.5);
      total += v;
      if (v > best) { best = v; main = tp; }
      if (spread) {
        G.enemies.forEach(o => {
          if (o !== e && !(skip && skip.has(o)) && o.spawn <= 0 && o.hp > 0 && Math.hypot(o.x - e.x, o.z - e.z) < 3.5 + o.r) this.addDot(o, tp, Math.ceil(d.n / 2), ARC_DOT_CAP);
        });
      }
      delete e.dot[tp];
    });
    if (!total) return false;
    G.shock(e.x, e.z, e.r * 2.4, ARC_DOT[main].color);
    G.damage(e, total, { elem: ARC_DOT[main].elem, src: 'det', noCrit: true });
    return true;
  },

  /* ════════ 控制抗性(03-engine.js status()) ════════ */
  ccDur(G, e, dur) {
    if (e.ccImm > G.time) {
      if (!e._immNum || G.time - e._immNum > 1) { e._immNum = G.time; ArcUI.dmgNum(e.x, e.z, '免疫', false, null, 'info'); }
      return 0;
    }
    const d = dur * (1 - e.ccRes);
    e.ccRes += 0.25;
    e.ccLast = G.time;
    if (e.ccRes >= 1 - 1e-6) { e.ccImm = G.time + 4; e.ccRes = e.ccBase; }
    return d;
  },

  /* ════════ 每一幀(敵人那邊的時間) ════════ */
  tick(G, dt) {
    const now = G.time;
    G.enemies.slice().forEach(e => {
      if (e.spawn > 0 || e.hp <= 0) return;
      this.tickDots(G, e, dt);
      if (e.hp <= 0 || G.enemies.indexOf(e) < 0) return;
      /* 韌性條回滿 */
      const T = e.tough;
      if (T && T.broken && now >= T.broken) {
        if (e.boss) T.max = Math.round(T.max * 1.25);
        T.v = T.max; T.broken = 0;
      }
      /* Boss 換階段:韌性條回滿,守門者換弱點 */
      if (e._ph !== e.phase) {
        e._ph = e.phase;
        if (T) { T.v = T.max; T.broken = 0; }
        if (e.type === 'warden') { this.rollWarden(G, e); ArcUI.toast('守門者換了弱點:' + e.weak.map(x => ARC_ELEM_ZH[x]).join('、')); }
      }
      /* 控制抗性慢慢退 */
      if (e.ccRes > e.ccBase && now - e.ccLast > 3) e.ccRes = Math.max(e.ccBase, e.ccRes - 0.1 * dt);
      /* Boss 蓄力條:記住這一招一開始有幾秒 */
      if (e.boss) {
        if (e.act && e.act !== e._actRef) { e._actRef = e.act; e._actT0 = e.act.t; }
        if (!e.act) e._actRef = null;
      }
      if (e.elite && !e.boss) this.eliteTick(G, e, dt);
    });
    this.schoolTick(G, dt);
  },

  frozen(e) { return (e.st.freeze && e.st.freeze.t > 0) || (e.st.stun && e.st.stun.t > 0); },

  eliteTick(G, e, dt) {
    const now = G.time, has = k => e.affix.includes(k);
    const frozen = this.frozen(e);
    const d = Math.hypot(G.p.x - e.x, G.p.z - e.z);
    /* 蓄力砸地:紅圈 1.2 秒,被擊破就取消 */
    if (e.slam) {
      if (!frozen) e.slam.t -= dt;
      if (e.slam.t <= 0) {
        G.removeMesh(e.slam.mark);
        const r = e.slam.r;
        e.slam = null;
        e.slamCd = (has('rage') && e.hp < e.maxHp * 0.3 ? 4 : 6) + G.rand() * 2;
        G.shock(e.x, e.z, r, 0xff5a6a);
        G.boom(e.x, e.z, r, e.dmg * 1.3 * G.weak(e), 0xff5a6a);
      }
    } else if (!frozen && e.def.ai !== 'bomb' && !e.charging && !e.winding && !e.blinkTo) {
      e.slamCd -= dt;
      if (e.slamCd <= 0 && d < 4.5) {
        const r = 2.2;
        e.slam = { t: 1.2, max: 1.2, r, mark: G.ringMark(e.x, e.z, r, 0xff5a6a, 1.2) };
      } else if (e.slamCd <= 0) e.slamCd = 0.5;
    }
    if (has('rage') && e.hp < e.maxHp * 0.3) {
      e.cd -= dt * 0.5;
      if (!e._raged) { e._raged = true; e.speed *= 1.2; ArcUI.dmgNum(e.x, e.z, '狂暴', false, 'fire', 'info'); }
    }
    if (has('reflect')) {
      e.reflCd -= dt;
      if (e.reflCd <= 0) { e.reflCd = 6; e.reflOn = now + 1; G.puff(e.x, e.z, 0xe0e8ff, e.r * 2.4); }
    }
    if (has('summon') && !frozen) {
      e.sumCd -= dt;
      if (e.sumCd <= 0) {
        e.sumCd = 8;
        if (G.enemies.length < 28) {
          for (let i = 0; i < 2; i++) {
            const a = G.rand() * Math.PI * 2;
            const x = Math.max(-G.W + 1, Math.min(G.W - 1, e.x + Math.sin(a) * 1.4));
            const z = Math.max(-G.H + 1, Math.min(G.H - 1, e.z + Math.cos(a) * 1.4));
            const m = G.spawnAt({ x, z }, 'wisp', { delay: 0.5 });
            m.minion = true;
          }
        }
      }
    }
    if (has('aura')) {
      e.auraCd -= dt;
      if (e.auraCd <= 0) {
        e.auraCd = 1;
        let any = false;
        G.enemies.forEach(o => {
          if (o.spawn > 0 || o.hp <= 0 || o.boss || o.hp >= o.maxHp || Math.hypot(o.x - e.x, o.z - e.z) > 3.5 + o.r) return;
          o.hp = Math.min(o.maxHp, o.hp + o.maxHp * 0.02); any = true;
        });
        if (any) G.puff(e.x, e.z, 0x80ff9a, 1.2);
      }
    }
  },

  blinkHit(G, e) {
    e._hits = (e._hits || 0) + 1;
    if (e._hits < 5) return;
    e._hits = 0;
    for (let i = 0; i < 8; i++) {
      const a = G.rand() * Math.PI * 2, r = 3 + G.rand() * 2;
      const x = G.p.x + Math.sin(a) * r, z = G.p.z + Math.cos(a) * r;
      if (Math.abs(x) > G.W - 1 || Math.abs(z) > G.H - 1 || G.blocked(x, z, e.r)) continue;
      G.puff(e.x, e.z, 0xc0a0ff, e.r * 2.4);
      if (e.slam) { G.removeMesh(e.slam.mark); e.slam = null; e.slamCd = 3; }
      e.x = x; e.z = z;
      G.puff(x, z, 0xc0a0ff, e.r * 2.4);
      return;
    }
  },

  /* ════════ 流派狀態 ════════ */
  schoolTick(G, dt) {
    const sc = this.school(G);
    if (sc === 'ganzhi' && G._gzChain > 0 && G._gzUntil != null && G.time > G._gzUntil) {
      G._gzChain = 0; G._gzLast = null; G._gzUntil = null;
      ArcUI.refreshHand();
    } else if (sc === 'ganzhi' && G._gzLast && G._gzUntil != null && G.time > G._gzUntil) {
      G._gzLast = null; G._gzUntil = null;
      ArcUI.refreshHand();
    }
    if (sc === 'iching' && this.hex && G.time >= this.hex.until) this.explodeHex(G);
    if (sc === 'astro' && this.heat > 0 && G.time >= this.heatLock) this.heat = Math.max(0, this.heat - 8 * dt);
  },

  /* 易經 */
  addYao(G, cx) {
    if (!this.hex || G.time >= this.hex.until) this.hex = { yang: 0, yin: 0, until: G.time + 5 };
    const h = this.hex;
    let over = 0;
    cx.cards.forEach(id => {
      const r = G.card(id);
      if (!r) return;
      let k = r.zh === '陽爻' ? 'yang' : r.zh === '陰爻' ? 'yin' : (h.yang <= h.yin ? 'yang' : 'yin');
      if (r.zh !== '陽爻' && r.zh !== '陰爻' && h[k] >= 3) k = k === 'yang' ? 'yin' : 'yang';
      if (h[k] < 3) h[k]++; else over++;
    });
    for (let i = 0; i < over; i++) {
      G.later.push({ t: 0.1 + i * 0.1, fn: () => {
        const t = G.nearest(G.p.x, G.p.z, 9);
        if (!t) return;
        G.bolt(G.p.x, G.p.z, t.x, t.z, 0xe8e8f0);
        G.damage(t, 8, { elem: 'holy', src: 'hex', noCrit: true });
      } });
    }
    if (h.yang >= 3 && h.yin >= 3) G.later.push({ t: 0.25, fn: () => this.explodeHex(G) });
  },

  explodeHex(G) {
    const h = this.hex;
    this.hex = null;
    if (!h) return;
    const n = h.yang + h.yin;
    if (!n) return;
    const full = h.yang === 3 && h.yin === 3;
    const mode = h.yang > h.yin ? 'thunder' : h.yin > h.yang ? 'ice' : 'holy';
    /* 陰多:爆炸小一點(×0.8),換冰凍、減速 */
    const k = full ? 2 : h.yang === h.yin ? 1.5 : mode === 'ice' ? 0.8 : 1;
    const dmg = ARC_HEX_DMG[n] * k;
    const t = G.nearest(G.p.x, G.p.z, 8);
    const x = t ? t.x : G.p.x, z = t ? t.z : G.p.z, r = full ? 4.5 : 3.5;
    G.shock(x, z, r, ARC_ELEM_COLOR[mode]);
    G.puff(x, z, ARC_ELEM_COLOR[mode], r * 1.4);
    ArcUI.dmgNum(G.p.x, G.p.z, full ? '成卦!' : `${h.yang} 陽 ${h.yin} 陰`, full, mode, 'info');
    if (full) { G.bulletTime(0.5); if (G.run) G.run.hexFull = (G.run.hexFull || 0) + 1; }
    G.enemies.slice().forEach(e => {
      if (e.spawn > 0 || e.hp <= 0 || Math.hypot(e.x - x, e.z - z) > r + e.r) return;
      G.damage(e, dmg, { elem: mode, src: 'hex', noCrit: true });
      if (e.hp <= 0) return;
      if (mode === 'ice') { G.status(e, 'slow', 3, 0.5); if (h.yin >= 3) G.status(e, 'freeze', 1); }
      if (mode === 'holy') { G.status(e, 'slow', 2, 0.4); G.status(e, 'stun', 0.6); }
    });
  },

  /* 占星 */
  astroCast(G, cx) {
    if (G.time >= this.heatLock) this.heat = Math.min(100, this.heat + ({ single: 10, combo: 20, ult: 35 }[cx.kind] || 10));
    const h = this.heat;
    const n = h >= 100 ? 3 : h >= 70 ? 2 : h >= 40 ? 1 : 0;
    if (!n) return;
    const elem = this.castElem(G, cx);
    const el = elem && elem !== 'none' ? elem : 'holy';
    const col = ARC_ELEM_COLOR[el] || 0xd0a8ff;
    const targets = G.enemies.filter(e => e.spawn <= 0 && e.hp > 0 && Math.hypot(e.x - G.p.x, e.z - G.p.z) < 10)
      .sort((a, b) => Math.hypot(a.x - G.p.x, a.z - G.p.z) - Math.hypot(b.x - G.p.x, b.z - G.p.z));
    for (let i = 0; i < n; i++) {
      G.later.push({ t: 0.18 + i * 0.12, fn: () => {
        const alive = targets.filter(e => e.hp > 0 && G.enemies.indexOf(e) >= 0);
        const t = alive.length ? alive[i % alive.length] : G.nearest(G.p.x, G.p.z, 10);
        if (!t) return;
        G.bolt(G.p.x, G.p.z, t.x, t.z, col);
        G.damage(t, 12, { elem: el, src: 'follow', noCrit: true });
      } });
    }
    if (h >= 100) {
      this.heat = 0;
      this.heatLock = G.time + 3;
      G.later.push({ t: 0.6, fn: () => {
        const x = G.p.x, z = G.p.z;
        G.shock(x, z, 5, 0xffd84a);
        G.puff(x, z, 0xfff0a0, 6);
        ArcUI.dmgNum(x, z, '超新星!', true, 'fire', 'info');
        G.enemies.slice().forEach(e => {
          if (e.spawn > 0 || e.hp <= 0 || Math.hypot(e.x - x, e.z - z) > 5 + e.r) return;
          G.damage(e, 45, { elem: 'fire', src: 'follow', noCrit: true });
          if (e.hp > 0) G.knock(e, Math.atan2(e.x - x, e.z - z), 1);
        });
      } });
    }
  }
};

/* ════════ 包住引擎與介面 ════════ */
(function wrapGame() {
  const G = ArcGame;

  const spawnAt = G.spawnAt;
  G.spawnAt = function (pos, type, o) {
    const e = spawnAt.apply(this, arguments);
    try { ArcCombat.initEnemy(this, e); } catch (err) { console.warn('combat init', err); }
    return e;
  };

  const castFx = G.castFx;
  G.castFx = function (fx, ctx) {
    if (this._cxDepth) return castFx.apply(this, arguments);
    this._cxDepth = 1;
    try {
      ArcCombat.beginCast(this, ctx);
      return castFx.apply(this, arguments);
    } finally {
      this._cxDepth = 0;
      try { ArcCombat.endCast(this, ctx); } catch (err) { console.warn('combat cast', err); }
    }
  };

  const updateEnemies = G.updateEnemies;
  G.updateEnemies = function (dt) {
    updateEnemies.apply(this, arguments);
    if (this.phase === 'dead') return;
    ArcCombat.tick(this, dt);
  };

  /* 精英蓄力砸地的時候站著不動 */
  const enemyAI = G.enemyAI;
  G.enemyAI = function (e, dt) {
    if (e.slam) { e.face = Math.atan2(this.p.x - e.x, this.p.z - e.z); return; }
    return enemyAI.apply(this, arguments);
  };

  const kill = G.kill;
  G.kill = function (e, silent) {
    const was = this.enemies.indexOf(e) >= 0;
    if (e && e.slam) { this.removeMesh(e.slam.mark); e.slam = null; }
    kill.apply(this, arguments);
    if (!was || silent || !e.affix || !e.affix.length) return;
    const x = e.x, z = e.z;
    if (e.affix.includes('split') && this.phase === 'fight') {
      [-1, 1].forEach(s => {
        const m = this.spawnAt({ x: x + s * 0.6, z }, e.type, { delay: 0.15 });
        m.minion = true;
        m.hp = m.maxHp = m.maxHp * 0.35;
        m.r *= 0.8;
        if (m.mesh) m.mesh.scale.multiplyScalar(0.8);
        m.tough = null;
      });
    }
    if (e.affix.includes('bomb')) {
      const mark = this.ringMark(x, z, 2.2, 0xff5a3a, 1);
      const dmg = e.dmg * 1.2;
      this.later.push({ t: 1, fn: () => { this.removeMesh(mark); this.boom(x, z, 2.2, dmg, 0xff7040); } });
    }
  };

  /* 吸血詞綴:打到主角回血 */
  const hurt = G.hurt;
  G.hurt = function (amt, o) {
    const p = this.p, before = p ? p.hp + p.shield : 0;
    hurt.apply(this, arguments);
    const f = o && o.from;
    if (f && f.affix && f.affix.includes('leech') && f.hp > 0 && p && p.hp + p.shield < before) {
      f.hp = Math.min(f.maxHp, f.hp + f.maxHp * 0.05 + (before - p.hp - p.shield));
      this.puff(f.x, f.z, 0xd04a4a, 1);
    }
  };

  const setSchool = G.setSchool;
  G.setSchool = function () {
    const r = setSchool.apply(this, arguments);
    this._gzUntil = null;
    ArcCombat.reset();
    return r;
  };

  const startWave = G.startWave;
  G.startWave = function () {
    ArcCombat.reset();
    this._cx = null;
    this._gzChain = 0; this._gzLast = null; this._gzUntil = null;
    return startWave.apply(this, arguments);
  };
})();
