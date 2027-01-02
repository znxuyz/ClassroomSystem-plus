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
     · 易經  (12/18 改)陰陽爻記在「被打到的怪」身上,每隻怪各算各的:第一爻上身後 7 秒內累積,
             時間到在那隻怪身上依數量爆炸(只打那一隻);三陰三陽立刻成卦;陰多傷害 ×0.8 換冰凍
             同一招打同一隻只記一次;怪死掉時身上的卦象就散掉
             擊破:那隻怪的卦象倒數多 2 秒
     · 占星  熱度:每次出牌結算,40 / 70 以上追加 1 / 2 道星光,滿 100 再超新星,之後冷卻 3 秒
             擊破:熱度 +15
     其他技能裡舊的「之後幾秒每秒幾點」持續傷害(arcDot)也改成疊這裡的層數

   三、每派 6 張「操作機制」的牌(12/15,牌的效果本身在 04*-fx.js,這裡放共用的狀態)
     · 盧恩  冰雹三顆各削一次韌(第三顆 ×2)、巨人削韌 ×2、匱乏降抗、戰神打擊破中 ×1.5 + 超擊破 ×2、
             命運之杯挑弱點、野牛延長擊破
     · 塔羅  女祭司最低段 +1(3 次)、力量 4 秒段數上限 +2、命運之輪下一張擲兩次取高、
             愚者下一張全有或全無、魔術師三顆各自擲段、星星 2~5 段(5 段再落一顆)
     · 易經  太極算一陰一陽、震衝完引爆衝過的怪、巽暫停卦象倒數、坤的土牆跟著爆、坎看那隻怪的陰爻加傷、
             乾打到純陽的怪第三掌 ×2;不直接傷人的牌(坤、巽、艮、太極)記在碰到的怪身上
     · 干支  金雞連擊時間 +3 秒、月兔暫停連擊倒數、嘯虎 / 天狗看連擊加傷、蒼龍 10 連擊雙龍、建木相生多 2 根
     · 煉金  錫盾強化下一次引爆、固定讓持續傷害停住、結晶鹽延長持續傷害、凝結讓下一次引爆 ×1.5、
             分離分層數、增殖小紅丹再疊層
     · 占星  獅子熱度 +15、天秤熱度不降、水瓶倒熱度換傷害、太陽高熱時追加變火球、火星看熱度多發、
             木星期間超新星後熱度不歸零

   畫面:怪頭上的小標籤(韌性條、護盾、蓄力、弱點、狀態、詞綴)、左上角的流派狀態列、
   牌上的屬性與段數 / 疊層、選流派畫面的 Boss 相性。
============================================ */

const ARC_ELEM_ZH = { phys: '物', fire: '火', ice: '冰', thunder: '雷', wind: '風', water: '水', poison: '毒', holy: '聖', dark: '暗' };
const ARC_ELEMS = Object.keys(ARC_ELEM_ZH);
const ARC_HIT_COLOR = { phys: 0xd8d0c0, fire: 0xff7a3a, ice: 0x8fd8ff, thunder: 0xffd84a, wind: 0x8fe0b0,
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

/* 削韌特別多的牌(12/15) */
const ARC_TOUGH_CARD = { thurisaz: 2 };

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
  judgement: [2, 3], sun: [2, 4], world: [3, 4], star: [2, 5], magician: [1, 2]
};

/* 易經:幾爻爆多少 */
const ARC_HEX_DMG = [0, 10, 22, 36, 52, 70, 100];   // 3.70.0:原本 [0,10,24,40,60,80,120](易經打王、小怪群、精英都是六派最快)
const ARC_HEX_FULL = 1.35;   // 成卦倍率:原本 2,3.70.0 1.5,3.72.0 1.35
const ARC_HEX_TIME = 7;   // 12/18:第一爻上身後幾秒爆炸(原本 5 秒、全場共用一個)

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
/* Boss 流派相性(3.67.0 重排,使用者 12/29:「不得存在某個流派長期享有系統性優勢」)
   以前每一隻 Boss 固定怕一派,霧影騎士在 1~48 層出現 10 次都怕盧恩 → 盧恩有利 15 層、易經不利 10 層。
   現在照「第幾區」排:每一區(10 層)的小 Boss、大 Boss、守門者各怕兩派,三組剛好把六派分完,
   所以每一區每一派都「被怕一次」;抗性(不利)= 另一組的兩派(小 Boss 抗守門者那組、大 Boss 抗小 Boss 那組、
   守門者抗大 Boss 那組),每一區每一派也剛好「被抗一次」,同一隻 Boss 不會又怕又抗同一派。
   十區的分組是 tools/balance-inventory.mjs --aff 對照、用權重(小 Boss 每層 1、大 Boss 1.25、守門者 1.5)
   讓每 20 層、全部 100 層六派的「有利 − 不利」都差不多再排的;小 Boss 一區有兩層,所以輪流給不同的兩派。
   第 100 層三階段各怕兩派(占星+煉金 → 盧恩+易經 → 塔羅+干支),六派各一次,沒有抗性(中立)。
   怕 → 這一派打牠 ×1.3;抗只在 20 層起生效 → ×0.85。真實傷害照樣不吃相性(秘儀地城.md 第 5 節)。 */
const ARC_BOSS_AFF_BY_REGION = [
  { mini: ['rune', 'iching'],    boss: ['ganzhi', 'alchemy'], gate: ['tarot', 'astro'] },     // 1–10
  { mini: ['tarot', 'ganzhi'],   boss: ['rune', 'iching'],    gate: ['astro', 'alchemy'] },   // 11–20
  { mini: ['ganzhi', 'alchemy'], boss: ['rune', 'tarot'],     gate: ['iching', 'astro'] },    // 21–30
  { mini: ['rune', 'iching'],    boss: ['tarot', 'astro'],    gate: ['ganzhi', 'alchemy'] },  // 31–40
  { mini: ['astro', 'alchemy'],  boss: ['rune', 'iching'],    gate: ['tarot', 'ganzhi'] },    // 41–50
  { mini: ['rune', 'ganzhi'],    boss: ['tarot', 'iching'],   gate: ['astro', 'alchemy'] },   // 51–60
  { mini: ['tarot', 'alchemy'],  boss: ['rune', 'astro'],     gate: ['iching', 'ganzhi'] },   // 61–70
  { mini: ['iching', 'ganzhi'],  boss: ['astro', 'alchemy'],  gate: ['rune', 'tarot'] },      // 71–80
  { mini: ['ganzhi', 'alchemy'], boss: ['tarot', 'astro'],    gate: ['rune', 'iching'] },     // 81–90
  { mini: ['tarot', 'astro'],    boss: ['rune', 'iching'],    gate: ['ganzhi', 'alchemy'] }   // 91–100(守門者那組只在 100 層以後的循環用)
];
/* 第 100 層(混沌守門者·真身)每一階段怕的兩派 */
const ARC_FINAL_AFF = [['astro', 'alchemy'], ['rune', 'iching'], ['tarot', 'ganzhi']];
/* 3.72.0 第 100 層相性輪換(使用者 12/29:每過一段時間換一次怕的流派和抗的流派)。
   三組兩派 ARC_FINAL_AFF[0..2];一輪 6 步,每一步 [怕哪一組, 抗哪一組],剩下那組中性。
   6 步裡每一組都剛好怕 2 次、抗 2 次、中性 2 次,所以一整輪六派吃到的好處、壞處一樣多。
   每 ARC_AFF_PERIOD 秒換一步,換之前 ARC_AFF_WARN 秒預告;必殺技蓄力 / 放招 / 破綻中不換,等結束再換。
   換階段時從那一階段的起點重新開始:第一階段第 0 步(怕占星煉金)、第二階段第 2 步(怕盧恩易經)、第三階段第 4 步(怕塔羅干支) */
const ARC_FINAL_CYCLE = [[0, 1], [2, 0], [1, 2], [0, 2], [2, 1], [1, 0]];
const ARC_FINAL_START = [0, 2, 4];
const ARC_AFF_PERIOD = 20, ARC_AFF_WARN = 3;
function arcFinalAff(step) {
  const c = ARC_FINAL_CYCLE[((step % 6) + 6) % 6];
  return { weaks: ARC_FINAL_AFF[c[0]].slice(), resists: ARC_FINAL_AFF[c[1]].slice() };
}
const ARC_AFF_RESIST_OF = { mini: 'gate', boss: 'mini', gate: 'boss' };
/* 圖鑑用:這一隻 Boss 在哪幾層、各怕哪兩派(同一隻在不同區怕的流派不一樣) */
const ARC_BOSS_AFF = new Proxy({}, { get(_, type) {
  if (typeof type !== 'string' || typeof ArcGame === 'undefined' || !ArcGame.bossType) return undefined;
  const list = [];
  for (let f = 1; f <= 100; f++) if (ArcGame.floorKind(f) !== 'normal' && ArcGame.bossType(f) === type) {
    const a = arcBossAffinity(f); if (a) list.push({ f, weaks: a.weaks, resists: a.resists });
  }
  return list.length ? { weak: list[0].weaks[0], resist: list[0].resists[0], list } : undefined;
} });
const ARC_STATUS_ICON = { freeze: '❄️', stun: '💫', slow: '🐌', vuln: '💔', wet: '💧', weaken: '🥀', charm: '💗', blind: '🌑', turn: '💞' };

function arcSchoolName(id) {
  const s = ARC_SCHOOLS.find(x => x.id === id);
  return s ? s.name : id;
}

/* 這一層的 Boss 怕哪兩派、抗哪兩派;沒有 Boss 的層回 null。
   回傳 { type, name, weaks:[], resists:[], weak, weak2, resist, resist2 }(weak/resist 是第一個,舊的畫面還在讀) */
function arcBossAffinity(floor, phase) {
  const kind = ArcGame.floorKind(floor);
  const type = ArcGame.bossType ? ArcGame.bossType(floor) : { mini: 'knight', boss: 'treant', gate: 'warden' }[kind];
  if (!type || !ARC_BOSSES[type] || kind === 'normal') return null;
  let weaks, resists;
  if (ARC_BOSSES[type].schoolCycle) {
    /* 第 100 層:相性每 20 秒輪換(3.72.0)。場上那一隻有輪到第幾步就看那一步;
       沒有(選流派畫面、圖鑑)就看那一階段的起點 */
    const live = ArcGame.boss && ArcGame.boss.type === type ? ArcGame.boss : null;
    const ph = phase || (live ? (live.phase || 1) : 1);
    const step = live && live.affStep != null && (!phase || phase === live.phase) ? live.affStep : ARC_FINAL_START[Math.min(3, ph) - 1];
    const fa = arcFinalAff(step);
    weaks = fa.weaks; resists = fa.resists;
  } else {
    const ri = ArcGame.region ? ArcGame.region(floor) : Math.floor((floor - 1) / 10);
    const R = ARC_BOSS_AFF_BY_REGION[Math.min(ARC_BOSS_AFF_BY_REGION.length - 1, ri)];
    weaks = R[kind].slice();
    resists = floor >= 20 ? R[ARC_AFF_RESIST_OF[kind]].slice() : [];
  }
  return { type, name: ARC_BOSSES[type].name, weaks, resists, weak: weaks[0], weak2: weaks[1] || null, resist: resists[0] || null, resist2: resists[1] || null };
}
/* 這一派打這一隻 Boss 的倍率(怕 1.3、抗 0.85、其他 1) */
function arcAffK(a, school) {
  if (!a) return 1;
  if (a.weaks.includes(school)) return 1.3;
  if (a.resists.includes(school)) return 0.85;
  return 1;
}

const ArcCombat = {
  serial: 0,
  tags: new Map(),
  hexed: new Set(),    // 易經:身上有卦象的怪(卦象記在 e.hex)
  hexFocus: null,      // 易經:最近一次被加爻的怪(左上角顯示它的卦象)
  heat: 0,
  heatLock: 0,
  tarotLow: 0,
  tarotBreak: false,
  /* 12/15 改牌用的狀態 */
  tarotMinUp: 0,       // 女祭司:接下來幾次最低段數 +1
  tarotMaxUntil: 0,    // 力量:這個時間以前段數上限 +2
  tarotAdv: 0,         // 命運之輪:接下來幾張擲兩次取高
  tarotAll: false,     // 愚者:下一張不是最少段就是最多段
  hexPause: 0,         // 巽:這個時間以前卦象不倒數
  kunWall: null,       // 坤:土牆的位置(卦象爆炸時跟著爆)
  heatHold: 0,         // 天秤:這個時間以前熱度不降
  heatKeep: 0,         // 木星:這個時間以前超新星後熱度不歸零
  sunFire: 0,          // 太陽:這個時間以前追加攻擊變火球
  alcTin: false,       // 錫盾:下一次引爆加強
  lionNext: false,     // 力量的獅牙:下一招爆擊率 +15%
  satRing: false,      // 土星環帶碎片:熱度每秒只降 5

  reset() {
    this.hexed = new Set();
    this.hexFocus = null;
    this.heat = 0;
    this.heatLock = 0;
    this.tarotLow = 0;
    this.tarotBreak = false;
    this.tarotMinUp = 0;
    this.tarotMaxUntil = 0;
    this.tarotAdv = 0;
    this.tarotAll = false;
    this.hexPause = 0;
    this.kunWall = null;
    this.heatHold = 0;
    this.heatKeep = 0;
    this.sunFire = 0;
    this.alcTin = false;
    this.lionNext = false;
  },

  school(G) { return G.opt && G.opt.school; },

  /* ════════ 生怪 ════════ */
  initEnemy(G, e) {
    const def = e.def, f = G.floor || 1;
    e.weak = (def.weak || []).slice();
    e.resist = (def.resist || []).slice();
    if (e.shadow) { const w = e.weak; e.weak = e.resist; e.resist = w; }   // 影之子:弱點抗性跟光之子相反
    if (def.gate) this.rollWarden(G, e);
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
    if (e.boss) max = def.mini || e.mini ? ARC_TOUGH.mini : ARC_TOUGH.boss;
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
      const a = arcBossAffinity(f, e.phase || 1);
      if (a && a.type === e.type) e.schoolK = arcAffK(a, this.school(G));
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
    if (sc === 'tarot') {
      /* 力量的獅牙:上一招擲到最多段,這一招爆擊率 +15% */
      if (this.lionNext) { this.lionNext = false; cx.critUp = 0.15; G.relicFired('lionFang'); }
      cx.seg = this.tarotRoll(G, cx);
      if (cx.seg.n >= cx.seg.mx && G.ownedRelic('lionFang')) this.lionNext = true;
      /* 魔術師:火、冰、雷三顆各自擲段數(用同一個區間,只有第一顆吃女祭司、命運之輪那些效果) */
      if (kind === 'single' && ctx.def.id === 'magician') {
        const s = cx.seg, roll = () => s.mn + Math.floor(G.rand() * (s.mx - s.mn + 1));
        cx.segBy = { fire: s.n, ice: roll(), thunder: roll() };
        ArcUI.dmgNum(G.p.x, G.p.z, `${cx.segBy.fire}/${cx.segBy.ice}/${cx.segBy.thunder} 段`, false, null, 'info');
      } else {
        ArcUI.dmgNum(G.p.x, G.p.z, cx.seg.n + ' 段' + (cx.seg.pity === 'break' ? '(擊破)' : cx.seg.pity ? '(保底)' : cx.seg.tag || ''), false, null, 'info');
      }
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
          /* 錫盾:這一次引爆範圍 +50%,兩張的組合技也會傳染 */
          const tin = this.alcTin && list.length > 0;
          if (tin) this.alcTin = false;
          const o = { k: cx.kind === 'ult' ? 2 : 1.5, spread: cx.kind === 'ult' || tin, r: tin ? 5.25 : 3.5 };
          list.forEach(e => { if (e.hp > 0 && this.detonate(G, e, types, o, skip)) n++; });
          if (n) ArcUI.toast((cx.kind === 'ult' ? `引爆全部、傳染開來(${n} 隻)` : `引爆${ARC_DOT[types[0]].name}(${n} 隻)`) + (tin ? '・錫盾加強' : ''));
        } });
      }
    }
    if (sc === 'astro') this.astroCast(G, cx);
    ArcUI.refreshSchool && ArcUI.refreshSchool();
  },

  /* 同一招、同一隻只算一次:記住這隻怪最近被哪幾招打過。
     地形、子彈會留到下一張牌出手之後,兩招的傷害交錯打到同一隻,所以要記好幾招,不能只記最後一招 */
  seenHit(e, key, v) {
    const a = e[key] || (e[key] = []);
    if (a.includes(v)) return true;
    a.push(v);
    if (a.length > 12) a.shift();
    return false;
  },
  /* 同一招打同一隻是第幾下 */
  countHit(e, key, v) {
    const m = e[key] || (e[key] = {});
    m[v] = (m[v] || 0) + 1;
    const ks = Object.keys(m);
    if (ks.length > 12) delete m[ks[0]];
    return m[v];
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
    return o;
  },

  /* 塔羅:一下拆成好幾段。回傳第一段的傷害;不拆就回 null */
  split(G, e, amt, o) {
    if (this.school(G) !== 'tarot' || (o.src || 'card') !== 'card' || o.seg || o.elem === 'true') return null;
    const cx = o._cx;
    if (!cx || !cx.seg || amt < 6) return null;
    /* 同一招打同一隻:前 3 下才拆(持續地形每一跳都拆的話數字會滿天飛) */
    if (this.countHit(e, '_segN', cx.serial) > 3) return null;
    let crit = false;
    if (!o.noCrit) {
      if (o.crit || G._maskCrit) { crit = true; G._maskCrit = false; }
      else crit = G.rand() < G.stat('Crit_Rate') + (cx.critUp || 0);
    }
    let extra = 0;
    if (crit) {
      extra = 1;
      if (G.rand() < Math.max(0, Math.min(1, G.stat('Crit_Damage') - 1.5))) extra = 2;
    }
    const n = (cx.segBy && cx.segBy[o.elem]) || cx.seg.n, total = n + extra;
    /* 3.36.27:爆擊多出段數時,怪身上閃一張特效庫新畫的命運連斬(同一瞬間最多 6 隻,只改長相) */
    if (crit) {
      if (G.run) G.run.fates = (G.run.fates || 0) + 1;   // 成就「命運連斬」
      if (G._fsT !== G.time) { G._fsT = G.time; G._fsN = 0; }
      if (G._fsN++ < 6) try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('fate_slash', e.x, 1, e.z, { size: (e.r || 0.5) * 2 + 2, life: 0.8, add: true, color: 0xf2dcff }); } catch (_) {}
    }
    /* 正義的天秤:擲到最少段數,這一招每段 +40% */
    const per = amt / cx.seg.avg * 1.1 * (cx.seg.scales ? 1.7 : 1);
    let first = 0;
    const fullSeg = cx.seg.n >= cx.seg.mx && cx.seg.mx >= 3 && n === cx.seg.n;
    if (fullSeg && this.countHit(e, '_segFull', cx.serial) === 1) ArcUI.dmgNum(e.x, e.z, '命運滿段!', true, 'holy', 'info');
    for (let i = 0; i < total; i++) {
      const oo = Object.assign({}, o, { seg: true, noCrit: true, crit: false, segCrit: i >= n, noEnergy: i > 0 });
      /* 天賦「命運加冕」:爆擊多出的那一段傷害 +25% */
      let pi = i >= n ? per * (1 + G.stat('T_tarot_Crit')) : per;
      /* 3.70.0「命運滿段」:擲到最多段(上限 3 段以上)時,最後一段 +60%,打出來字比較大 */
      if (fullSeg && i === n - 1) pi *= 1.6;
      if (i === 0) first = G.damage(e, pi, oo);
      else G.later.push({ t: i * 0.09, fn: () => { if (e.hp > 0) G.damage(e, pi, oo); } });
    }
    return first;
  },

  tarotRoll(G, cx) {
    let r;
    if (cx.kind === 'ult') r = [3, 5];
    else if (cx.kind === 'combo') r = [3, 5];
    else r = ARC_TAROT_SEG[cx.def.id] || [1, 3];
    let [mn, mx] = r, tag = '';
    /* 力量:4 秒內上限 +2;女祭司:最低段數 +1 */
    if (G.time < this.tarotMaxUntil) { mx += 2; tag = '(力量)'; }
    if (this.tarotMinUp > 0) { this.tarotMinUp--; mn = Math.min(mn + 1, mx); tag = '(女祭司)'; if (!this.tarotMinUp && G.p && G.p.buffs) { G.p.buffs = G.p.buffs.filter(x => x.id !== 'priestessSeg'); ArcUI.refresh && ArcUI.refresh(); } }
    const roll = () => mn + Math.floor(G.rand() * (mx - mn + 1));
    let n = roll(), pity = false;
    /* 命運之輪:擲兩次取高;愚者:不是最少就是最多 */
    const drop = id => { if (G.p && G.p.buffs) { G.p.buffs = G.p.buffs.filter(x => x.id !== id); ArcUI.refresh && ArcUI.refresh(); } };
    if (this.tarotAdv > 0) { this.tarotAdv--; n = Math.max(n, roll()); tag = '(命運)'; if (!this.tarotAdv) drop('wheelSeg'); }
    if (this.tarotAll) { this.tarotAll = false; n = G.rand() < 0.5 ? mn : mx; tag = '(愚者)'; drop('foolSeg'); }
    /* 愚者創世物語(12/21):6 秒內每張都最多段,不吃掉擊破保底 */
    const genesis = G.p && G.p.buffs && G.p.buffs.some(b => b.id === 'genesis');
    if (genesis) { n = mx; tag += '(創世)'; this.tarotLow = 0; }
    else if (this.tarotBreak) { n = mx; this.tarotBreak = false; this.tarotLow = 0; pity = 'break'; }
    else if (this.tarotLow >= this.tarotNeed(G)) { n = mx; this.tarotLow = 0; pity = true; }
    else if (n === mn) this.tarotLow++;
    else this.tarotLow = 0;
    const scales = n === mn && !!G.ownedRelic('scales');
    if (scales) { tag += '(天秤)'; G.relicFired('scales'); }
    if (pity === true && this.tarotNeed(G) < 3) G.relicFired('wheelAxle');
    /* 倒吊人的繩結:站著不動 1 秒後施法,段數 +1 */
    if (G.p && G.p.still >= 1 && G.ownedRelic('hangedKnot')) { n++; tag += '(倒吊)'; G.relicFired('hangedKnot'); }
    /* 天賦「大牌」:大招段數 +1;「多重命運」:每次出牌 10% 機率多一段 */
    if (cx.kind === 'ult' && G.stat('T_tarot_Ult')) n += G.stat('T_tarot_Ult');
    if (G.stat('T_tarot_Extra') && G.rand() < G.stat('T_tarot_Extra')) { n++; tag += '(多重命運)'; }
    return { n, mn, mx, avg: (mn + mx) / 2, pity, tag, scales };
  },
  /* 連續幾次最少段數就保底(命運之輪輪軸:2 次) */
  tarotNeed(G) { return G.ownedRelic && G.ownedRelic('wheelAxle') ? 2 : 3;
  },

  mul(G, e, v, o) {
    const el = o.elem, src = o.src || 'card';
    /* 3.70.0:真實傷害不吃屬性弱點/抗性,但要吃 Boss 的流派相性(以前直接跳過,塔羅的 % 血真傷在怕塔羅的王和抗塔羅的王身上一樣痛) */
    if (el === 'true') return src !== 'relic' && e.schoolK && e.schoolK !== 1 ? v * e.schoolK : v;
    let k = 1;
    if (el && el !== 'none') {
      if (e.weak && e.weak.includes(el)) {
        k += 0.2; o._tag = 'weak';
        if (src === 'card' && G.ownedRelic('hunterEye')) { k += 0.1; G.relicFired('hunterEye', true); }
      }
      else if (e.resist && e.resist.includes(el)) { k -= 0.3; o._tag = 'resist'; }
    }
    /* 匱乏:全部屬性抗性 -25% */
    if (e.resDown > G.time && el && el !== 'none') k += 0.25;
    const c = e.dot && e.dot.corrode ? e.dot.corrode.n : 0;
    if (c) k += Math.min(0.3, 0.03 * c);
    v *= Math.max(0.5, k);
    if (e.tough && e.tough.broken) v *= 1 + (e.tough.vuln || ARC_TOUGH.vuln);
    if (src !== 'relic' && e.schoolK && e.schoolK !== 1) v *= e.schoolK;
    if (src === 'card' && this.school(G) === 'ganzhi' && G._gzChain > 0) {
      const wheel = !!G.ownedRelic('gzWheel');
      /* 3.70.0:每 1 連擊 +4% → +8%(五行輪盤 +5% → +9%);照順序接上的那一招(相生)再 +50%。
         模擬(不看相性):干支打王 121 秒,六派中位數 75 秒,平均連擊 4.8 段、68% 的招有接上 */
      v *= 1 + (wheel ? 0.09 : 0.08) * Math.min(25, G._gzChain);
      if (o._cx && o._cx.gzFlow) v *= 1.5;
      if (wheel) G.relicFired('gzWheel', true);
      /* 天賦「五行加護」:連擊每一段再 +3%,最多 +15% */
      const gk = G.stat('T_ganzhi_Chain');
      if (gk) v *= 1 + Math.min(5 * gk, gk * G._gzChain);
    }
    /* 反射:這 1 秒裡打它的傷害只剩兩成,還會彈一發回來 */
    if (src === 'card' && e.reflOn > G.time) {
      v *= 0.2;
      o._tag = 'resist';
      if (!e._reflShot || G.time - e._reflShot > 0.3) {
        e._reflShot = G.time;
        G.enemyShot(e.x, e.z, Math.atan2(G.p.x - e.x, G.p.z - e.z), 7, e.dmg * 0.5, 0xe0e8ff, { kind: 'shard', reach: 12 });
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
    /* 易經:這一招第一次打到這隻怪,把這一招的爻記在牠身上 */
    if (sc === 'iching') this.touchYao(G, e, cx);
    /* 韌性條與超擊破:同一招、同一隻只算一次 */
    /* tKey:同一招裡分好幾下各削一次(冰雹);tough:這一下削韌倍數 */
    const tKey = o.tKey != null ? cx.serial + ':' + o.tKey : cx.serial;
    if (e.tough && !this.seenHit(e, '_tSeen', tKey)) {
      const base = ARC_TOUGH.hit[cx.kind] || 10;
      const isWeak = e.weak && e.weak.includes(o.elem);
      let amt = base * (sc === 'rune' ? (isWeak ? 3 : 1) : (isWeak ? 1.5 : 0.5)) * (o.tough || 1) * (ARC_TOUGH_CARD[o.card] || 1);
      /* 符文獵手之眼:弱點 +5 削韌;奧丁渡鴉羽:精英、Boss 削韌 +50% */
      if (isWeak && G.ownedRelic('hunterEye')) { amt += 5; G.relicFired('hunterEye', true); }
      if ((e.elite || e.boss) && G.ownedRelic('raven')) { amt *= 1.5; G.relicFired('raven', true); }
      /* 天賦「碎岩」(盧恩):削韌 +15% */
      if (sc === 'rune') amt *= 1 + G.stat('T_rune_Tough');
      /* 3.69.0 Boss 破綻(必殺技放完、或蓄力被打斷):削韌 ×2(03g-boss-kit.js) */
      if (e.boss && e.rest > 0) amt *= 2;
      if (e.tough.broken) {
        if (sc === 'rune') {
          /* 天賦「超擊破」:超擊破傷害 +30% */
          /* 3.70.0:超擊破 ×1.2 → ×3,而且跟遺物一樣越深越強(×樓層加成,第 100 層 ×1.99)。
             模擬:盧恩打王幾乎一直是擊破狀態,超擊破只占王身上傷害 8%,61~80 層打王要 179 秒(六派最慢) */
          const x = Math.round(amt * 3 * (G.relicK ? G.relicK() : 1) * (o.superK || 1) * (1 + (G.goldPower ? G.goldPower() : 0)) * (1 + G.stat('T_rune_Super')));
          G.later.push({ t: 0.06, fn: () => {
            /* 3.36.23:超擊破閃一下特效庫新畫的金色 X 裂痕(同一隻 0.5 秒最多一次,只改長相) */
            if (e.hp > 0 && (!e._sbT || G.time - e._sbT > 0.5)) { e._sbT = G.time; try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('super_break', e.x, 1, e.z, { size: (e.r || 0.5) * 2 + 2, life: 0.7, add: true }); } catch (_) {} }
            G.damage(e, x, { elem: 'true', src: 'super', noCrit: true, _super: true });
          } });
          G.emit('onSuper', e);
          if (G.run) G.run.supers = (G.run.supers || 0) + 1;   // 成就「超擊破」
        }
      } else {
        e.tough.v -= amt;
        if (e.tough.v <= 0) this.breakEnemy(G, e, o.elem || 'none');
      }
    }
    /* 煉金:疊層(同一招、同一隻只疊一次) */
    if (sc === 'alchemy' && e.hp > 0 && !this.seenHit(e, '_aSeen', cx.serial)) {
      const ids = cx.kind === 'single' ? [cx.def.id] : cx.cards;
      ids.forEach(id => {
        const tbl = ARC_ALC_STACK[id];
        if (!tbl) return;
        if (tbl.mult) {
          Object.keys(e.dot || {}).forEach(tp => { const d = e.dot[tp]; d.n = Math.min(ARC_DOT_CAP, Math.ceil(d.n * 1.5)); d.t = ARC_DOT[tp].dur + G.stat('T_alch_Slow'); });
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
    /* 3.70.0:盧恩打出來的擊破,易傷 +25% → +35%(暗屬性 +40% → +50%);擊破是盧恩的本事 */
    const rv = this.school(G) === 'rune' ? 0.1 : 0;
    T.vuln = (elem === 'dark' ? 0.4 : ARC_TOUGH.vuln) + rv;
    const dur = e.boss ? 1.5 : e.elite ? 2.5 : 1.2;
    /* 擊破的僵直不吃控制抗性,Boss 也不會換成減速 */
    e.st.stun = { t: dur, p: 0 };
    this.interrupt(G, e);
    if (G.run) G.run.breaks = (G.run.breaks || 0) + 1;
    ArcUI.dmgNum(e.x, e.z, '擊破!', true, elem, 'break');
    /* 流派覺醒「符文共鳴」:盧恩每擊破一隻怪回能量 */
    const rb = this.school(G) === 'rune' ? G.stat('T_rune_Break') : 0;
    if (rb) G.p.energy = Math.min(G.stat('Energy_Max'), G.p.energy + rb);
    G.emit('onBreak', e, elem);
    G.shock(e.x, e.z, e.r * 2.6, ARC_HIT_COLOR[elem] || 0xffffff);
    /* 3.36.23:護甲殼裂開飛散,染上這次擊破的屬性色(特效庫新畫的,只改長相) */
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('tough_break', e.x, 1, e.z, { size: e.r * 2 + 2.8, life: 0.8, add: true, color: ARC_HIT_COLOR[elem] || 0xffffff }); } catch (_) {}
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
    if (sc === 'iching' && e.hex) {
      e.hex.until += 2;
      ArcUI.dmgNum(e.x, e.z, '卦象 +2 秒', false, 'holy', 'info');
    }
    if (sc === 'astro' && G.time >= this.heatLock) {
      this.heat = Math.min(100, this.heat + 15);
      ArcUI.dmgNum(G.p.x, G.p.z, '熱度 +15', false, 'fire', 'info');
    }
    ArcUI.refreshSchool && ArcUI.refreshSchool();
    /* 干支:擊破 +3 連擊 */
    if (sc === 'ganzhi') {
      G._gzChain = (G._gzChain || 0) + 3;
      G._gzUntil = Math.max(G._gzUntil || 0, G.time + 3 + G.stat('T_ganzhi_Window'));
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
    /* 3.69.0 Boss 的破綻(03g-boss-kit)不會被擊破打斷 */
    if (e.boss && e.act && !e.act.rest) {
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
    /* 天賦「緩釋」(煉金):持續傷害多 1 秒 */
    d.t = ARC_DOT[tp].dur + this.talK('T_alch_Slow');
  },
  /* 天賦的 T_ 屬性(沒有遊戲在跑就是 0) */
  talK(k) { return typeof ArcGame !== 'undefined' && ArcGame.base && ArcGame.stat ? ArcGame.stat(k) || 0 : 0; },

  tickDots(G, e, dt) {
    if (!e.dot) return;
    let due = false;
    e._dotT = (e._dotT || 0) - dt;
    if (e._dotT <= 0) { e._dotT = 0.5; due = true; }
    /* 固定:被定住的時候持續傷害不會倒數 */
    const held = e._fixUntil > G.time;
    const merc = due && !!G.ownedRelic('arMercFlask');
    /* 流派覺醒「賢者之石」:煉金時,怪身上每多一種持續傷害,持續傷害再 +10% */
    const stone = due && this.school(G) === 'alchemy' ? G.stat('T_alch_Stone') : 0;
    const kinds = stone ? Object.keys(e.dot).filter(tp => e.dot[tp].n > 0).length : 0;
    const dk = 1 + stone * Math.max(0, kinds - 1);
    for (const tp of Object.keys(e.dot)) {
      const d = e.dot[tp];
      if (!held) d.t -= dt;
      d.acc += ARC_DOT[tp].rate * d.n * dt;
      if (due && d.acc >= 1) {
        const x = Math.floor(d.acc);
        d.acc -= x;
        G.damage(e, x * dk, { elem: ARC_DOT[tp].elem, src: 'dot', noCrit: true, _dot: true });
        if (e.hp <= 0) return;
        /* 汞瓶:每跳一次 5% 多疊 1 層 */
        if (merc && d.n < ARC_DOT_CAP && G.rand() < 0.05) { d.n++; G.relicFired('arMercFlask'); }
      }
      if (d.t <= 0 || !d.n) delete e.dot[tp];
    }
  },

  /* 引爆:剩下的持續傷害 ×k(組合 1.5、大招 2)一次打完;spread 的話先把一半的層數傳給 r 格內的怪
     (舊寫法 detonate(G, e, types, true/false, skip) 也還能用) */
  detonate(G, e, types, o, skip) {
    if (!e.dot) return false;
    if (typeof o !== 'object' || !o) o = { k: o ? 2 : 1.5, spread: !!o, r: 3.5 };
    let total = 0, main = null, best = 0;
    /* 銜尾蛇環要用:引爆前身上的層數 */
    const had = {};
    Object.keys(e.dot).forEach(tp => { if (e.dot[tp].n) had[tp] = e.dot[tp].n; });
    types.forEach(tp => {
      const d = e.dot[tp];
      if (!d || !d.n) return;
      const v = ARC_DOT[tp].rate * d.n * Math.max(1, d.t) * o.k;
      total += v;
      if (v > best) { best = v; main = tp; }
      if (o.spread) {
        G.enemies.forEach(x => {
          if (x !== e && !(skip && skip.has(x)) && x.spawn <= 0 && x.hp > 0 && Math.hypot(x.x - e.x, x.z - e.z) < (o.r || 3.5) + G.stat('T_alch_Spread') + x.r) this.addDot(x, tp, Math.ceil(d.n / 2), ARC_DOT_CAP);
        });
      }
      delete e.dot[tp];
    });
    if (!total) return false;
    /* 凝結:這隻的下一次引爆 ×1.5 */
    if (e._coag > G.time) { total *= 1.5; e._coag = 0; ArcUI.dmgNum(e.x, e.z, '凝結', false, 'phys', 'info'); }
    /* 煉金坩堝:引爆 +20% */
    if (G.ownedRelic('arCrucible')) { total *= 1.2 + G.fuse('arCrucible', 'det'); G.relicFired('arCrucible'); }
    /* 天賦「催化」:引爆 +20% */
    total *= 1 + G.stat('T_alch_Det');
    if (G.run) G.run.dets = (G.run.dets || 0) + 1;   // 成就「煉成引爆」
    /* 3.72.0「煉成回春」:引爆時回血 1 + 引爆掉的層數 × 0.1(最多 6),每秒最多一次。
       煉金很多招要貼近(2.4~3 格),模擬裡受到的傷害是六派最多(每分鐘約 410 點,別派 230~360) */
    if (G._detHealT == null || G.time - G._detHealT >= 1) {
      let n = 0; types.forEach(tp => { n += had[tp] || 0; });
      G._detHealT = G.time; G.heal(Math.min(6, Math.round(1 + n * 0.1)));
    }
    G.shock(e.x, e.z, e.r * 2.4, ARC_DOT[main].color);
    /* 3.36.24:特效庫新畫的煉成引爆,染上這種持續傷害的顏色(同一瞬間最多 6 隻,只改長相) */
    if (G._detT !== G.time) { G._detT = G.time; G._detN = 0; }
    if (G._detN++ < 6) try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('dot_detonate', e.x, 0.9, e.z, { size: e.r * 2 + 2.4, life: 0.8, add: true, color: ARC_DOT[main].color }); } catch (_) {}
    G.damage(e, total, { elem: ARC_DOT[main].elem, src: 'det', noCrit: true });
    /* 銜尾蛇環:引爆打倒的話,牠身上的層數整包傳給最近的怪 */
    if (e.hp <= 0 && G.ownedRelic('arOuroboros')) {
      const t = G.nearest(e.x, e.z, 6, x => x !== e && x.hp > 0);
      if (t) {
        G.bolt(e.x, e.z, t.x, t.z, 0xe0b040);
        Object.keys(had).forEach(tp => this.addDot(t, tp, had[tp], ARC_DOT_CAP));
        ArcUI.dmgNum(t.x, t.z, '銜尾蛇', false, 'poison', 'info');
        G.relicFired('arOuroboros', true);
      }
    }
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
        if (e.def.gate) { this.rollWarden(G, e); ArcUI.toast('守門者換了弱點:' + e.weak.map(x => ARC_ELEM_ZH[x]).join('、')); }
        if (e.def.schoolCycle) {
          e.affStep = ARC_FINAL_START[Math.min(3, e.phase || 1) - 1];
          e.affNext = now + ARC_AFF_PERIOD; e.affWarn = false;
          this.affApply(G, e, true);
        }
      }
      if (e.def.schoolCycle && e.boss) {
        if (e.affStep == null) { e.affStep = ARC_FINAL_START[Math.min(3, e.phase || 1) - 1]; e.affNext = now + ARC_AFF_PERIOD; e.affWarn = false; this.affApply(G, e, false); }
        else this.affTick(G, e, now);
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
    this.satRing = sc === 'astro' && !!G.ownedRelic('saturnRing');
    /* 月兔:替身在場時連擊倒數停住;巽:旋風期間卦象倒數停住 */
    if (sc === 'ganzhi' && G._gzUntil != null && G.time < (G._gzPause || 0)) G._gzUntil += dt;
    if (sc === 'ganzhi' && G._gzChain > 0 && G._gzUntil != null && G.time > G._gzUntil) {
      /* 流派覺醒「五行歸元」:時間到只掉一半段數,下一招接什麼五行都能繼續 */
      const keep = G.stat('T_ganzhi_Keep') ? Math.floor(G._gzChain * (1 - G.stat('T_ganzhi_Keep'))) : 0;
      if (keep > 0) {
        G._gzChain = keep; G._gzLast = null; G._gzUntil = G.time + 4 + G.stat('T_ganzhi_Window'); G._gzKeep = true;
        ArcUI.dmgNum(G.p.x, G.p.z, '五行歸元 連擊 ' + keep, false, 'holy', 'info');
      } else { G._gzChain = 0; G._gzLast = null; G._gzUntil = null; }
      ArcUI.refreshHand();
    } else if (sc === 'ganzhi' && G._gzLast && G._gzUntil != null && G.time > G._gzUntil) {
      G._gzLast = null; G._gzUntil = null;
      ArcUI.refreshHand();
    }
    if (sc === 'iching' && this.hexed.size) {
      const pause = G.time < this.hexPause;
      this.hexed.forEach(e => {
        const h = e.hex;
        if (!h) { this.hexed.delete(e); return; }
        /* 怪死了(或消失了):卦象散掉 */
        if (e.hp <= 0 || !G.enemies.includes(e)) { e.hex = null; this.hexed.delete(e); if (this.hexFocus === e) this.hexFocus = null; this.passYao(G, e, h); return; }
        if (pause) h.until += dt;
        else if (G.time >= h.until) this.explodeHex(G, e);
      });
    }
    /* 天賦「餘溫」:熱度降得慢 20% */
    if (sc === 'astro' && this.heat > 0 && G.time >= this.heatLock && G.time >= this.heatHold) this.heat = Math.max(0, this.heat - (this.satRing ? 5 : 8) * (G.stat('T_astro_Warm') ? 0.8 : 1) * dt);
  },

  /* 第 100 層相性輪換(3.72.0):必殺技蓄力、放招、破綻中不換也不開始預告 */
  affBusy(G, e) {
    return e.rest > 0 || !!(e.act && (e.act.ult || e.act.rest)) || !!(e.kit && e.kit.ult && G.time < e.kit.ult.until);
  },
  affTick(G, e, now) {
    if (!e.affWarn && now >= e.affNext - ARC_AFF_WARN) {
      if (this.affBusy(G, e)) { e.affNext = now + ARC_AFF_WARN; return; }
      e.affWarn = true;
      const nx = arcFinalAff(e.affStep + 1), nm = L => L.map(arcSchoolName).join('、');
      ArcUI.toast(ARC_AFF_WARN + ' 秒後換相性:怕' + nm(nx.weaks) + '、抗' + nm(nx.resists));
      ArcUI.bossBar(e);
      return;
    }
    if (e.affWarn && now >= e.affNext && !this.affBusy(G, e)) {
      e.affStep++; e.affNext = now + ARC_AFF_PERIOD; e.affWarn = false;
      this.affApply(G, e, true);
    }
  },
  affApply(G, e, say) {
    const a = arcBossAffinity(G.floor);
    e.schoolK = a && a.type === e.type ? arcAffK(a, this.school(G)) : 1;
    if (say && a && a.type === e.type) {
      const k = e.schoolK > 1 ? '(怕你的流派 +30%)' : e.schoolK < 1 ? '(抗你的流派 -15%)' : '';
      ArcUI.toast('相性換了:怕' + a.weaks.map(arcSchoolName).join('、') + ',抗' + a.resists.map(arcSchoolName).join('、') + k);
      if (typeof ArcBossKit !== 'undefined' && ArcBossKit.onAff) try { ArcBossKit.onAff(G, e); } catch (_) {}
    }
    ArcUI.bossBar(e);
  },

  /* 易經(12/18):爻記在被打到(或碰到)的怪身上;同一招、同一隻只記一次 */
  touchYao(G, e, cx) {
    if (!e || !cx || e.hp <= 0 || e.spawn > 0 || this.school(G) !== 'iching') return;
    if (this.seenHit(e, '_hexSeen', cx.serial)) return;
    this.addYao(G, e, cx);
  },

  addYao(G, e, cx) {
    if (!e.hex || G.time >= e.hex.until) e.hex = { yang: 0, yin: 0, until: G.time + ARC_HEX_TIME + G.stat('T_iching_Time') };
    const h = e.hex;
    this.hexed.add(e);
    this.hexFocus = e;
    let over = 0;
    cx.cards.forEach(id => {
      const r = G.card(id);
      if (!r) return;
      /* 太極:同時算一陰一陽 */
      if (r.id === 'taiji' || r.zh === '陰陽') {
        ['yang', 'yin'].forEach(k => { if (h[k] < 3) h[k]++; else over++; });
        return;
      }
      let k = r.zh === '陽爻' ? 'yang' : r.zh === '陰爻' ? 'yin' : (h.yang <= h.yin ? 'yang' : 'yin');
      if (r.zh !== '陽爻' && r.zh !== '陰爻' && h[k] >= 3) k = k === 'yang' ? 'yin' : 'yang';
      if (h[k] < 3) h[k]++; else over++;
    });
    /* 滿了還多出來的爻:從主角身上射一道光打這隻怪 */
    for (let i = 0; i < over; i++) {
      G.later.push({ t: 0.1 + i * 0.1, fn: () => {
        if (e.hp <= 0 || !G.enemies.includes(e)) return;
        G.bolt(G.p.x, G.p.z, e.x, e.z, 0xe8e8f0);
        G.damage(e, 8, { elem: 'holy', src: 'hex', noCrit: true });
      } });
    }
    if (h.yang >= 3 && h.yin >= 3 && !h.boom) {
      h.boom = true;
      G.later.push({ t: 0.25, fn: () => { if (e.hex === h) this.explodeHex(G, e); } });
    }
    ArcUI.refreshSchool && ArcUI.refreshSchool();
  },

  /* 3.70.0「爻氣流轉」:記著爻的怪還沒成卦就死了,一半的爻(無條件進位)流到 4 格內最近的怪身上,
     以前直接散掉 → 小怪多的房間爻常常白疊。流過去的爻算新的一卦,重新倒數 */
  passYao(G, e, h) {
    if (!h || h.boom || !(h.yang + h.yin)) return;
    const t = G.nearest(e.x, e.z, 4, o => o !== e && o.hp > 0 && o.spawn <= 0);
    if (!t) return;
    const yang = Math.ceil(h.yang / 2), yin = Math.ceil(h.yin / 2);
    if (!t.hex || G.time >= t.hex.until) t.hex = { yang: 0, yin: 0, until: G.time + ARC_HEX_TIME + G.stat('T_iching_Time') };
    const th = t.hex;
    th.yang = Math.min(3, th.yang + yang); th.yin = Math.min(3, th.yin + yin);
    this.hexed.add(t);
    G.bolt(e.x, e.z, t.x, t.z, 0xe8e8f0);
    if (th.yang >= 3 && th.yin >= 3 && !th.boom) {
      th.boom = true;
      G.later.push({ t: 0.3, fn: () => { if (t.hex === th) this.explodeHex(G, t); } });
    }
  },

  /* 在這隻怪身上爆開牠自己的卦象(只打牠);回傳爆了幾爻 */
  explodeHex(G, e) {
    const h = e && e.hex;
    if (!h) return 0;
    e.hex = null;
    this.hexed.delete(e);
    if (this.hexFocus === e) this.hexFocus = null;
    const n = h.yang + h.yin;
    if (!n || e.hp <= 0 || !G.enemies.includes(e)) return 0;
    const full = h.yang === 3 && h.yin === 3;
    const mode = h.yang > h.yin ? 'thunder' : h.yin > h.yang ? 'ice' : 'holy';
    /* 陰多:爆炸小一點(×0.8),換冰凍、減速 */
    /* 天賦「陰陽調和」:成卦 2 倍 → 2.4 倍 */
    /* 3.70.0:成卦 2 倍 → 1.5 倍(模擬不看相性:易經打王 45 秒,六派中位數 75 秒;卦象爆炸占王身上傷害 43%) */
    const k = full ? ARC_HEX_FULL + G.stat('T_iching_Full') : h.yang === h.yin ? 1.5 : mode === 'ice' ? 0.8 : 1;
    /* 陽爻燃魂:陽 2 個以上,傷害 +50%、再疊 3 層燃燒 */
    const yangUp = h.yang >= 2 && !!G.ownedRelic('yangSoul');
    /* 陰爻藏鋒:陰 2 個以上,冰凍多 1 秒 */
    const yinUp = h.yin >= 2 && !!G.ownedRelic('yinBlade');
    const dmg = ARC_HEX_DMG[n] * k * (yangUp ? 1.5 : 1);
    if (yangUp) G.relicFired('yangSoul');
    const x = e.x, z = e.z, r = full ? 1.8 : 1.3;
    G.shock(x, z, r, ARC_HIT_COLOR[mode]);
    G.puff(x, z, ARC_HIT_COLOR[mode], r * 1.4);
    /* 3.36.24:特效庫新畫的卦象爆發,染上陰或陽的顏色;成卦更大(只改長相) */
    try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('hex_burst', x, 0.9, z, { size: r * 2.6, life: 0.8, add: true, color: ARC_HIT_COLOR[mode] }); } catch (_) {}
    ArcUI.dmgNum(x, z, full ? '成卦!' : `${h.yang} 陽 ${h.yin} 陰`, full, mode, 'info');
    if (full) { G.bulletTime(0.5); if (G.run) G.run.hexFull = (G.run.hexFull || 0) + 1; }
    /* 無極歸元珠:成卦回 10 能量 */
    if (full && G.ownedRelic('wuji')) {
      G.p.energy = Math.min(G.stat('Energy_Max'), G.p.energy + 10);
      ArcUI.dmgNum(G.p.x, G.p.z, '能量 +10', false, 'holy', 'info');
      G.relicFired('wuji', true);
      ArcUI.refresh && ArcUI.refresh();
    }
    G.damage(e, dmg, { elem: mode, src: 'hex', noCrit: true });
    G.fuse('yinBlade', 'hex', e, h);      // 合成「兩儀斷月刃」:有陰有陽再 +25
    /* 天賦「卦象擴散」:30% 機率把一爻傳給 3 格內最近的另一隻怪 */
    if (G.stat('T_iching_Spread') && G.rand() < G.stat('T_iching_Spread')) {
      const t = G.nearest(x, z, 3, o => o !== e && o.hp > 0 && o.spawn <= 0);
      if (t) {
        if (!t.hex || G.time >= t.hex.until) t.hex = { yang: 0, yin: 0, until: G.time + ARC_HEX_TIME + G.stat('T_iching_Time') };
        const kk = h.yang >= h.yin ? 'yang' : 'yin';
        if (t.hex[kk] < 3) { t.hex[kk]++; this.hexed.add(t); G.bolt(x, z, t.x, t.z, 0xe8e8f0); }
      }
    }
    /* 流派覺醒「八卦連環」:成卦時,3 格內的怪各記一陰一陽(湊滿也會接著成卦) */
    if (full && G.stat('T_iching_Chain')) {
      G.enemies.slice().forEach(o => {
        if (o === e || o.hp <= 0 || o.spawn > 0 || Math.hypot(o.x - x, o.z - z) > 3 + o.r) return;
        if (!o.hex || G.time >= o.hex.until) o.hex = { yang: 0, yin: 0, until: G.time + ARC_HEX_TIME + G.stat('T_iching_Time') };
        const oh = o.hex;
        if (oh.yang < 3) oh.yang++;
        if (oh.yin < 3) oh.yin++;
        this.hexed.add(o);
        G.bolt(x, z, o.x, o.z, 0xe8e8f0);
        if (oh.yang >= 3 && oh.yin >= 3 && !oh.boom) {
          oh.boom = true;
          G.later.push({ t: 0.35, fn: () => { if (o.hex === oh) this.explodeHex(G, o); } });
        }
      });
    }
    if (e.hp > 0) {
      if (mode === 'ice') G.status(e, 'slow', 3, 0.5);
      const fr = (mode === 'ice' && h.yin >= 3 ? 1 : 0) + (yinUp ? 1 : 0);
      if (fr) G.status(e, 'freeze', fr);
      if (yinUp) G.relicFired('yinBlade');
      if (mode === 'holy') { G.status(e, 'slow', 2, 0.4); G.status(e, 'stun', 0.6); }
      if (yangUp && e.hp > 0) this.addDot(e, 'burn', 3, ARC_DOT_CAP);
    }
    /* 太極回流盤:1 秒後同一隻再震一次(60% 傷害) */
    if (G.ownedRelic('taijiFlow')) {
      G.later.push({ t: 1, fn: () => {
        if (e.hp <= 0 || !G.enemies.includes(e)) return;
        G.shock(e.x, e.z, r, 0xa0e0ff);
        G.damage(e, dmg * 0.6, { elem: mode, src: 'relic', noCrit: true, relic: 'taijiFlow' });
      } });
    }
    /* 坤:土牆還在的話,牆那裡再爆一次(一半傷害,打牆邊一圈) */
    const w = this.kunWall;
    if (w && G.time < w.until) {
      this.kunWall = null;
      const wr = 3.5;
      G.later.push({ t: 0.2, fn: () => {
        G.shock(w.x, w.z, wr, ARC_HIT_COLOR[mode]);
        G.puff(w.x, w.z, 0xc8a050, wr * 1.2);
        G.enemies.slice().forEach(o => {
          if (o.spawn > 0 || o.hp <= 0 || Math.hypot(o.x - w.x, o.z - w.z) > wr + o.r) return;
          G.damage(o, dmg * 0.5, { elem: mode, src: 'hex', noCrit: true });
        });
      } });
    }
    ArcUI.refreshSchool && ArcUI.refreshSchool();
    return n;
  },

  /* 占星 */
  astroCast(G, cx) {
    if (G.time >= this.heatLock) this.heat = Math.min(100, this.heat + ({ single: 10, combo: 20, ult: 35 }[cx.kind] || 10));
    const h = this.heat;
    /* 黃道十二宮星盤:熱度 70 以上多 2 次 */
    const disk = h >= 70 && !!G.ownedRelic('zodiacDisk');
    /* 天賦「星火」:追加攻擊從熱度 40 改成 35 就開始 */
    const n = (h >= 100 ? 3 : h >= 70 ? 2 : h >= 40 - G.stat('T_astro_Early') ? 1 : 0) + (disk ? 2 : 0);
    if (disk) G.relicFired('zodiacDisk');
    /* 射手座彗星弓:追加攻擊穿透,打到後面 1 隻 */
    const bow = !!G.ownedRelic('cometBow');
    const pierce = (t, dmg, el2, c2) => {
      if (!bow) return;
      const ax = t.x - G.p.x, az = t.z - G.p.z, L = Math.hypot(ax, az) || 1;
      let best = null, bd = 9;
      G.enemies.forEach(o => {
        if (o === t || o.spawn > 0 || o.hp <= 0) return;
        const along = ((o.x - t.x) * ax + (o.z - t.z) * az) / L;
        const side = Math.abs((o.x - t.x) * az - (o.z - t.z) * ax) / L;
        if (along > 0 && along < 4 && side < 1 + o.r && along < bd) { bd = along; best = o; }
      });
      if (!best) return;
      G.bolt(t.x, t.z, best.x, best.z, c2);
      G.damage(best, dmg, { elem: el2, src: 'follow', noCrit: true });
      G.fuse('cometBow', 'pierce', best);
      G.relicFired('cometBow');
    };
    if (!n) return;
    const elem = this.castElem(G, cx);
    const el = elem && elem !== 'none' ? elem : 'holy';
    const col = ARC_HIT_COLOR[el] || 0xd0a8ff;
    const targets = G.enemies.filter(e => e.spawn <= 0 && e.hp > 0 && Math.hypot(e.x - G.p.x, e.z - G.p.z) < 10)
      .sort((a, b) => Math.hypot(a.x - G.p.x, a.z - G.p.z) - Math.hypot(b.x - G.p.x, b.z - G.p.z));
    for (let i = 0; i < n; i++) {
      G.later.push({ t: 0.18 + i * 0.12, fn: () => {
        const alive = targets.filter(e => e.hp > 0 && G.enemies.indexOf(e) >= 0);
        const t = alive.length ? alive[i % alive.length] : G.nearest(G.p.x, G.p.z, 10);
        if (!t) return;
        if (G.run) G.run.stars = (G.run.stars || 0) + 1;   // 成就「星芒追擊」
        /* 太陽:追加攻擊變成會炸開的火球 */
        if (G.time < this.sunFire) {
          G.bolt(G.p.x, G.p.z, t.x, t.z, ARC_HIT_COLOR.fire);
          G.damage(t, 12, { elem: 'fire', src: 'follow', noCrit: true });
          pierce(t, 12, 'fire', ARC_HIT_COLOR.fire);
          G.shock(t.x, t.z, 1.3, ARC_HIT_COLOR.fire);
          G.enemies.slice().forEach(o => {
            if (o === t || o.spawn > 0 || o.hp <= 0 || Math.hypot(o.x - t.x, o.z - t.z) > 1.3 + o.r) return;
            G.damage(o, 6, { elem: 'fire', src: 'follow', noCrit: true });
          });
          return;
        }
        G.bolt(G.p.x, G.p.z, t.x, t.z, col);
        try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('star_strike', t.x, 1, t.z, { size: (t.r || 0.5) * 2 + 1.8, life: 0.6, add: true, color: col }); } catch (_) {}   // 3.36.25:特效庫新畫的星芒追擊(只改長相)
        G.damage(t, 12, { elem: el, src: 'follow', noCrit: true });
        pierce(t, 12, el, col);
      } });
    }
    if (h >= 100) {
      /* 木星:巨大化期間放完超新星熱度不歸零 */
      if (G.time < this.heatKeep) ArcUI.dmgNum(G.p.x, G.p.z, '熱度保持', false, 'fire', 'info');
      /* 流派覺醒「恆星不滅」:熱度從 40 開始,不用等 3 秒 */
      else if (G.stat('T_astro_Star')) this.heat = G.stat('T_astro_Star');
      else { this.heat = 0; this.heatLock = G.time + 3; }
      /* 太陽耀斑核心:超新星傷害 +30%、範圍 +1 */
      const flare = !!G.ownedRelic('sunFlare');
      /* 天賦「超新星」:傷害 +30% */
      const R0 = flare ? 6 : 5, D0 = (flare ? 45 * (1.3 + G.fuse('sunFlare', 'nova')) : 45) * (1 + G.stat('T_astro_Nova'));
      if (flare) G.relicFired('sunFlare');
      G.later.push({ t: 0.6, fn: () => {
        const x = G.p.x, z = G.p.z;
        G.shock(x, z, R0, 0xffd84a);
        G.puff(x, z, 0xfff0a0, R0 + 1);
        try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('gd_starblade_explosion', x, 1, z, { size: R0 * 2.2, life: 1.2 }); } catch (_) {}   // 3.36.25:超新星疊上 00GameDevs 的星刃爆裂(只改長相)
        ArcUI.dmgNum(x, z, '超新星!', true, 'fire', 'info');
        G.enemies.slice().forEach(e => {
          if (e.spawn > 0 || e.hp <= 0 || Math.hypot(e.x - x, e.z - z) > R0 + e.r) return;
          G.damage(e, D0, { elem: 'fire', src: 'follow', noCrit: true });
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
    /* 出手中:這一招生出來的子彈、地形、延遲動作都記著這一招(ccx),
       之後它們打出來的傷害算回這一招,不會算到下一張牌上 */
    const live = this._cxLive, n0 = this.later.length;
    try {
      ArcCombat.beginCast(this, ctx);
      this._cxLive = true;
      return castFx.apply(this, arguments);
    } finally {
      this._cxDepth = 0;
      try { ArcCombat.endCast(this, ctx); } catch (err) { console.warn('combat cast', err); }
      const cc = this._cx;
      if (cc) for (let k = n0; k < this.later.length; k++) if (!this.later[k].ccx) this.later[k].ccx = cc;
      this._cxLive = live;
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
    /* 天賦「餘溫」(占星):每間戰鬥房開頭熱度 20 */
    if (this.opt && this.opt.school === 'astro' && this.stat('T_astro_Warm')) ArcCombat.heat = this.stat('T_astro_Warm');
    this._cx = null;
    this._gzChain = 0; this._gzLast = null; this._gzUntil = null; this._gzKeep = false;
    return startWave.apply(this, arguments);
  };
})();
