/* ============================================
   遊戲大廳 · 守護神獸秘儀地城 —— 資料
   ────────────────────────────────────────────
   企劃來源:docs/遊戲設計/基礎設定_修正版.xlsx(老師交的表,已修正)。
   這裡只放「遊戲真的會用到」的那一份,寫成程式讀得懂的樣子:

     · ARC_STATS      玩家 16 項基礎屬性(表一)
     · ARC_SCHOOLS    四個流派;第一版只有盧恩符文做完,其他顯示「製作中」
     · ARC_RUNES      盧恩 22 張單牌 + 18 個組合(11 個組合技、7 個大招)
     · ARC_ENEMIES    一般敵人 / 精英 / 小 Boss / 大 Boss / 十層雙階段 Boss
     · ARC_RELICS     遺物(表三的子集:有程式效果的才進掉落池)
     · ARC_ACHIEVEMENTS  局外成長(天賦樹在 01g-talent-tree.js)

   卡牌效果的「怎麼做」在 js/arcade/04-effects.js,這裡只描述「是什麼」。
   數值照表;表裡沒寫清楚的(能量怎麼來、補牌多快)在這裡定案,並註明。
============================================ */

/* ---------- 表一:16 項基礎屬性 ----------
   Draw_Delay 表上是 0 秒。0 秒的話手牌永遠是滿的,沒有節奏可言 ——
   試玩時就是一直狂按。改成 0.9 秒,由遺物與天賦往下壓。 */
const ARC_STATS = {
  Max_HP: 100,
  Shield: 0,
  Armor: 0,
  Elemental_Resistance: 0,       // 0~0.75
  Move_Speed: 5.0,               // 公尺/秒
  Time_Stop_Intensity: 0.8,      // 子彈時間時敵人慢多少
  Auto_Aim_Radius: 6.0,          // 公尺(鍵盤模式的自動吸附)
  Hand_Capacity: 5,              // 最多 7
  Draw_Delay: 0.9,               // 秒
  Energy_Max: 100,
  Base_Attack_Multiplier: 1.0,
  Crit_Rate: 0.05,
  Crit_Damage: 2.0,
  CC_Duration_Multiplier: 1.0,
  Terrain_Duration_Multiplier: 1.0,
  /* 以下兩項不在表一裡,是「天機」(中國神話系列加成)用的 */
  Free_Reroll: 0                 // 每層可以免費整手重洗幾次
};
/* 能量:命中 +2、擊殺 +5;三張大招要 50 */
/* 環繞物「待命追擊」:怪進到這個距離(格)就飛過去撞 */
const ARC_ORBIT_SEEK_R = 4.5;
const ARC_ENERGY = { hit: 2, kill: 5, ultimate: 50 };

/* ---------- 流派 ----------
   第一次進遊戲自己選一個起始流派;之後每通關 10 層得一張解鎖券(ArcMeta.unlockSchool)。
   每一層的最開頭可以換流派,一層之內不能換。
   牌組資料在 01b-decks.js(ARC_DECKS)。 */
const ARC_SCHOOLS = [
  { id: 'rune',  name: '盧恩符文', icon: 'ᚱ', ready: true,
    blurb: '古老的北境刻文。擊破派:削韌最快,打空韌性條後再補超擊破;金幣越多,符文越強。',
    unlock: null },
  { id: 'tarot', name: '大阿爾克納', icon: '✶', ready: true,
    blurb: '二十二張生命歷程。每招隨機打好幾段,爆擊會多一段。',
    unlock: null },
  { id: 'iching', name: '易經卜卦', icon: '☯\uFE0E', ready: true,
    blurb: '打中的怪會在身上累積陰爻陽爻,每隻各算各的,7 秒後在牠身上爆炸;湊滿三陰三陽就成卦。',
    unlock: null },
  { id: 'astro', name: '西洋占星', icon: '☉\uFE0E', ready: true,
    blurb: '行星與星座的引力場。熱度越高追加越多道星光,滿了引發超新星。',
    unlock: null }
];

/* ---------- 盧恩:22 張單牌 ----------
   cat:意義分類(組合技只看「同一類」);elem:元素(遺物會看);
   fx:效果怎麼做(04-effects.js 的 key);其他數字照表二。 */
const ARC_RUNE_CATS = {
  wealth: { name: '物質豐盛', color: 0xe8c45a },
  trial:  { name: '環境挑戰', color: 0x7fd0f0 },
  might:  { name: '行動力量', color: 0xf07a4a },
  bond:   { name: '人際溝通', color: 0x9fe07a },
  spirit: { name: '靈性循環', color: 0xc9a2f0 }
};

const ARC_RUNES = [
  { id: 'fehu',    glyph: 'ᚠ', name: 'Fehu',    zh: '財富',   cat: 'wealth', elem: 'phys',  fx: 'goldBolt',  dmg: 12,
    text: '射出金幣彈 12 點,打中後彈向下一隻(最多 2 次),命中時 15% 掉金幣' },
  { id: 'jera',    glyph: 'ᛃ', name: 'Jera',    zh: '收穫',   cat: 'wealth', elem: 'phys',  fx: 'thorns',    dmg: 5, dur: 3,
    text: '荊棘陷阱自動丟在前方的怪正要走到的地方(6 秒),怪踩到就長出荊棘:8 點並纏住,之後每秒 5 點 3 秒' },
  { id: 'othala',  glyph: 'ᛟ', name: 'Othala',  zh: '領土',   cat: 'wealth', elem: 'none',  fx: 'ward',      dur: 5,
    text: '張開領域,站在裡面受傷 -20%,5 秒' },
  { id: 'hagalaz', glyph: 'ᚺ', name: 'Hagalaz', zh: '冰雹',   cat: 'trial',  elem: 'ice',   fx: 'hail',      dmg: 8, n: 3,
    text: '自動三段:三顆冰雹依序砸在同一處(6/8/12 點冰傷),每顆各削一次韌性,第三顆削韌 ×2' },
  { id: 'isa',     glyph: 'ᛁ', name: 'Isa',     zh: '冰',     cat: 'trial',  elem: 'ice',   fx: 'iceRay',    dmg: 10,
    text: '寒冰射線持續 1 秒,往前左右掃過:每 0.2 秒 3 點並減速 30%(穿透)' },
  { id: 'nauthiz', glyph: 'ᚾ', name: 'Nauthiz', zh: '匱乏',   cat: 'trial',  elem: 'dark',  fx: 'curse',     dur: 5,
    text: '詛咒前方目標:攻擊力減半、全部屬性抗性 -25% 5 秒,印記結束時炸開 14 點' },
  { id: 'thurisaz',glyph: 'ᚦ', name: 'Thurisaz',zh: '巨人',   cat: 'trial',  elem: 'thunder',  fx: 'spikes',    dmg: 15,
    text: '前方地面一排地刺,15 點並把怪頂得暈 0.6 秒,削韌 ×2' },
  { id: 'perthro', glyph: 'ᛈ', name: 'Perthro', zh: '命運之杯',cat: 'trial', elem: 'none',  fx: 'random',
    text: '施放另一張盧恩的單發技能,優先抽到前方目標弱點屬性的那張' },
  { id: 'uruz',    glyph: 'ᚢ', name: 'Uruz',    zh: '野牛',   cat: 'might',  elem: 'phys',  fx: 'charge',    dmg: 18,
    text: '向前霸體穿身衝撞 18 點,衝過後路徑再震一次 8 點並把怪往兩側推開;衝過擊破中的怪,擊破時間 +1 秒' },
  { id: 'kenaz',   glyph: 'ᚲ', name: 'Kenaz',   zh: '火炬',   cat: 'might',  elem: 'fire',  fx: 'fireball',  dmg: 15,
    text: '射出火球 15 點,打中後裂成 3 顆小火球(各 6 點)' },
  { id: 'algiz',   glyph: 'ᛉ', name: 'Algiz',   zh: '保護',   cat: 'might',  elem: 'none',  fx: 'aegis',     dur: 4,
    text: '前方立起一道符文牆 4 秒,擋下所有打過來的子彈,怪碰到會被推回去' },
  { id: 'tiwaz',   glyph: 'ᛏ', name: 'Tiwaz',   zh: '戰神',   cat: 'might',  elem: 'phys',  fx: 'slash',     dmg: 35,
    text: '前方重斬,35 點;打擊破中的怪 ×1.5,超擊破 ×2' },
  { id: 'sowilo',  glyph: 'ᛋ', name: 'Sowilo',  zh: '太陽',   cat: 'might',  elem: 'fire',  fx: 'sunAura',   dmg: 6, dur: 3,
    text: '三顆小太陽繞身 3 秒,怪一靠近就飛過去撞,6 點火傷並推開' },
  { id: 'ansuz',   glyph: 'ᚨ', name: 'Ansuz',   zh: '信使',   cat: 'bond',   elem: 'wind',  fx: 'gust',      dmg: 12,
    text: '蓄力 0.35 秒後放出大風波 12 點,擊退 2.5 格' },
  { id: 'raidho',  glyph: 'ᚱ', name: 'Raidho',  zh: '旅行',   cat: 'bond',   elem: 'wind',  fx: 'haste',     dur: 3,
    text: '移動速度 +30%,3 秒' },
  { id: 'gebo',    glyph: 'ᚷ', name: 'Gebo',    zh: '禮物',   cat: 'bond',   elem: 'phys',  fx: 'hook',      dmg: 5,
    text: '勾索 5 點,把目標拉近 3 格' },
  { id: 'wunjo',   glyph: 'ᚹ', name: 'Wunjo',   zh: '快樂',   cat: 'bond',   elem: 'none',  fx: 'charm',     dur: 1.5,
    text: '前方怪物原地發呆 1.5 秒' },
  { id: 'mannaz',  glyph: 'ᛗ', name: 'Mannaz',  zh: '人類',   cat: 'bond',   elem: 'none',  fx: 'decoy',     hp: 30, dur: 3,
    text: '召喚分身吸引怪物(30 血,3 秒)' },
  { id: 'eihwaz',  glyph: 'ᛇ', name: 'Eihwaz',  zh: '紅豆杉', cat: 'spirit', elem: 'dark',  fx: 'sacrifice',
    text: '消耗 5% 目前生命,周圍 2.5 格 18 點暗傷,得 10 能量' },
  { id: 'ehwaz',   glyph: 'ᛖ', name: 'Ehwaz',   zh: '馬',     cat: 'spirit', elem: 'none',  fx: 'blink',     dist: 4,
    text: '向前瞬移 4 格' },
  { id: 'berkano', glyph: 'ᛒ', name: 'Berkano', zh: '樺樹',   cat: 'spirit', elem: 'holy',  fx: 'heal',      heal: 10,
    text: '回復 10 點生命' },
  { id: 'dagaz',   glyph: 'ᛞ', name: 'Dagaz',   zh: '黎明',   cat: 'spirit', elem: 'holy',  fx: 'cleanse',
    text: '解除減速等異常,並獲得 4 護盾' }
];

/* ---------- 盧恩:組合技與大招 ----------
   cards:要選哪幾張(順序不拘);三張的是大招,要 50 能量並觸發子彈時間。
   表上兩個缺牌的組合已補:曜日護盾 = ᛉ+ᛋ,戰神狂暴怒火 = ᚢ+ᛉ+ᛏ。
   六派平衡(v2.9.6):每一派都是 11 個組合技、7 個大招。盧恩補了巨人的枷鎖、
   歡愉的饋贈、破曉輪迴三個組合技(都是同一類的兩張)。 */
const ARC_RUNE_COMBOS = [
  { id: 'goldRain',   name: '金幣雨',           cards: ['fehu', 'jera'],            fx: 'goldRain',
    text: '3 秒金幣雨,每枚 10 點,另得 6 金幣' },
  { id: 'wealthField',name: '財富領域',         cards: ['fehu', 'othala'],          fx: 'wealthField',
    text: '6 秒領域:金幣掉落 ×2,受傷 -20%' },
  { id: 'earthDomain',name: '大地的絕對領地',   cards: ['fehu', 'jera', 'othala'],  fx: 'earthDomain', ult: true,
    text: '80 點範圍傷害、暈眩 3 秒、無敵 2 秒' },
  { id: 'absZero',    name: '絕對零度',         cards: ['isa', 'hagalaz'],          fx: 'absZero',
    text: '前方範圍凍結 2 秒' },
  { id: 'frostSpike', name: '地刺冰霜',         cards: ['thurisaz', 'isa'],         fx: 'frostSpike',
    text: '冰地刺 15 點,減速 50% 3 秒' },
  { id: 'blizzard',   name: '末日寒冬暴風雪',   cards: ['hagalaz', 'isa', 'nauthiz'], fx: 'blizzard', ult: true,
    text: '暴風雪每秒 12 點 5 秒,敵人受傷 +40%' },
  { id: 'fateSpikes', name: '命運突刺暴劫',     cards: ['perthro', 'thurisaz', 'hagalaz'], fx: 'fateSpikes', ult: true,
    text: '自動三段:八方地刺 12 點 → 外圈地刺 12 點 → 中心巨刺 40 點擊飛' },
  { id: 'fireChariot',name: '烈火戰車',         cards: ['uruz', 'kenaz'],           fx: 'fireChariot',
    text: '衝撞 30 點,路徑燃燒每秒 8 點 3 秒' },
  { id: 'sunShield',  name: '曜日護盾',         cards: ['algiz', 'sowilo'],         fx: 'sunShield',
    text: '擋 1 次傷害,周圍怪物致盲 2 秒' },
  { id: 'ragnarok',   name: '諸神黃昏‧曜日斬', cards: ['kenaz', 'tiwaz', 'sowilo'], fx: 'ragnarok', ult: true,
    text: '蓄力 0.4 秒後劈下 220 點火焰巨斬,必定爆擊' },
  { id: 'berserk',    name: '戰神狂暴怒火',     cards: ['uruz', 'algiz', 'tiwaz'],  fx: 'berserk', ult: true,
    text: '6 秒:攻擊 +70%、移速 +30%、霸體' },
  { id: 'windTrail',  name: '風之軌跡',         cards: ['ansuz', 'raidho'],         fx: 'windTrail',
    text: '4 秒移速 +40%,每 0.5 秒推開周圍怪物' },
  { id: 'stormSym',   name: '連鎖風暴交響曲',   cards: ['ansuz', 'raidho', 'mannaz'], fx: 'stormSym', ult: true,
    text: '自動三段:三道閃電依序落下,一道比一道強(35/45/60 點),各自連鎖彈跳' },
  { id: 'giantChain', name: '巨人的枷鎖',       cards: ['thurisaz', 'nauthiz'],     fx: 'giantChain',
    text: '一排地刺 18 點,被刺中的怪攻擊力減半 4 秒' },
  { id: 'joyGift',    name: '歡愉的饋贈',       cards: ['gebo', 'wunjo'],           fx: 'joyGift',
    text: '前方捲起旋風,把怪吸到中間,接著 10 點並發呆 2 秒' },
  { id: 'dawnCycle',  name: '破曉輪迴',         cards: ['eihwaz', 'dagaz'],         fx: 'dawnCycle',
    text: '消耗 5% 生命:周圍 3 格 30 點聖傷、解除異常、得 15 護盾與 20 能量' },
  { id: 'whiteHorse', name: '白馬躍遷',         cards: ['ehwaz', 'berkano'],        fx: 'whiteHorse',
    text: '白馬躍向前方 4 格、回 15 血,落地震暈周圍 1 秒(14 點)' },
  { id: 'nirvana',    name: '世界樹之涅槃',     cards: ['eihwaz', 'berkano', 'dagaz'], fx: 'nirvana', ult: true,
    text: '生命全滿,全場怪物 50 點神聖傷害' }
];

/* ---------- 敵人 ----------
   hp/dmg 是第 1 層的值,往下每一層會再乘(見 ArcDungeon.scale)。
   weak/resist:屬性弱點 +20% 傷害(削韌也多)、抗性 -30%(03b-combat.js)。
   混沌守門者沒寫:每個階段隨機兩個弱點。
   shape:畫法(03-engine.js 的 buildEnemyMesh)
   bullet.kind:子彈長相(arrow 箭矢、hex 咒印球;見 03-engine.js 的 ebMesh) */
const ARC_ENEMIES = {
  wisp:    { name: '霧魂',   hp: 26, dmg: 8,  speed: 2.6, r: 0.42, ai: 'chase',  shape: 'wisp',   color: 0x8a7cff, gold: 1, weak: ['holy', 'wind'], resist: ['phys'] },
  archer:  { name: '骨弓手', hp: 22, dmg: 7,  speed: 2.0, r: 0.42, ai: 'shoot',  shape: 'archer', color: 0xd9d2c0, gold: 1,
             range: 7, fire: 1.8, bullet: { speed: 6.5, dmg: 7, kind: 'arrow', color: 0xffc070 }, weak: ['holy', 'phys'], resist: ['poison'] },
  brute:   { name: '岩甲蟲', hp: 70, dmg: 14, speed: 1.4, r: 0.7,  ai: 'charge', shape: 'brute',  color: 0x8a6a4a, gold: 2, armor: 2, weak: ['thunder', 'water'], resist: ['phys'] },
  caster:  { name: '咒術師', hp: 30, dmg: 6,  speed: 1.7, r: 0.45, ai: 'cast',   shape: 'caster', color: 0x5ad0b0, gold: 2,
             range: 8, fire: 2.6, bullet: { speed: 5, dmg: 6, n: 5, spread: 0.9, kind: 'hex', color: 0x5ad0b0 }, weak: ['phys'], resist: ['dark'] },
  bomber:  { name: '爆裂菇', hp: 16, dmg: 18, speed: 3.4, r: 0.38, ai: 'bomb',   shape: 'bomber', color: 0xe0704a, gold: 1, weak: ['fire'], resist: ['poison'] },
  /* 深層才出現的(每十層換一種地貌,也換一種新怪) */
  frostbat:{ name: '霜翼蝠', hp: 24, dmg: 8,  speed: 3.8, r: 0.4,  ai: 'zigzag', shape: 'bat',    color: 0x9fe0ff, gold: 1, weak: ['fire'], resist: ['ice'] },
  lavaslug:{ name: '熔岩蛞蝓', hp: 60, dmg: 10, speed: 1.3, r: 0.6, ai: 'trail',  shape: 'slug',   color: 0xff7a3a, gold: 2, weak: ['water', 'ice'], resist: ['fire'] },
  shade:   { name: '影刺客', hp: 34, dmg: 16, speed: 2.2, r: 0.42, ai: 'blink',  shape: 'shade',  color: 0x5a3a8a, gold: 2, weak: ['holy'], resist: ['dark'] },
  /* 41 層以後(3.28.0,使用者 12/23 說「照你的步調做」,規劃在 docs/遊戲設計/秘儀地城-41到100層規劃.md)
     每一區一種新小怪 + 一種精英限定(eliteOnly:只會以精英出現,而且只在自己那一區,band = 第幾區,0 起算) */
  jelly:   { name: '泡泡水母', hp: 30, dmg: 6,  speed: 1.5, r: 0.5,  ai: 'bubble', shape: 'jelly',  color: 0x7fe6f0, gold: 1, band: 4,
             fire: 3, bullet: { speed: 2.2, dmg: 7, n: 3, spread: 0.7, kind: 'bubble', color: 0xbff6ff }, weak: ['thunder'], resist: ['water'] },
  hermit:  { name: '螺殼鐵蟹', hp: 70, dmg: 12, speed: 1.6, r: 0.7,  ai: 'shell',  shape: 'hermit', color: 0xff8a6a, gold: 2, band: 4, eliteOnly: true,
             weak: ['thunder', 'phys'], resist: ['water', 'ice'] },
  windup:  { name: '發條兵', hp: 28, dmg: 8,  speed: 2.2, r: 0.42, ai: 'march',  shape: 'windup', color: 0xd84a3a, gold: 1, band: 5,
             range: 9, bullet: { speed: 7, dmg: 7, kind: 'cork', color: 0xe8c890 }, weak: ['water', 'thunder'], resist: ['phys'] },
  gearspider: { name: '齒輪砲蛛', hp: 60, dmg: 10, speed: 1.8, r: 0.65, ai: 'turret', shape: 'gearspider', color: 0xe0b050, gold: 2, band: 5, eliteOnly: true,
             bullet: { speed: 6, dmg: 6, kind: 'gear', color: 0xffd070 }, weak: ['water', 'thunder'], resist: ['phys', 'fire'] },
  sporetoad: { name: '孢子蟾蜍', hp: 40, dmg: 12, speed: 1.2, r: 0.5, ai: 'hop', shape: 'sporetoad', color: 0x8a5ab0, gold: 1, band: 6,
             weak: ['fire', 'ice'], resist: ['poison'] },
  chomper: { name: '紫藤食人花', hp: 70, dmg: 14, speed: 0, r: 0.6, ai: 'burrow', shape: 'chomper', color: 0xc04a9a, gold: 2, band: 6, eliteOnly: true,
             bullet: { speed: 6, dmg: 7, kind: 'thorn', color: 0xe080c0 }, weak: ['fire', 'ice'], resist: ['water', 'poison'] },
  thundercloud: { name: '雷雲寶寶', hp: 26, dmg: 10, speed: 2.0, r: 0.5, ai: 'storm', shape: 'thundercloud', color: 0xd8dce4, gold: 1, band: 7,
             weak: ['wind', 'ice'], resist: ['thunder'] },
  galefalcon: { name: '疾風隼', hp: 50, dmg: 15, speed: 2.6, r: 0.55, ai: 'dive', shape: 'galefalcon', color: 0x7a90b0, gold: 2, band: 7, eliteOnly: true,
             weak: ['ice', 'thunder'], resist: ['wind'] },
  /* 81 層以後(3.30.0) */
  bookmon: { name: '飛書怪', hp: 24, dmg: 7, speed: 2.8, r: 0.45, ai: 'page', shape: 'bookmon', color: 0x6a3a8a, gold: 1, band: 8,
             fire: 2.4, bullet: { speed: 4.5, dmg: 6, n: 3, spread: 0.5, kind: 'page', color: 0xfff4d8 }, weak: ['fire'], resist: ['dark'] },
  inkquill: { name: '墨水羽筆偶', hp: 60, dmg: 12, speed: 1.8, r: 0.55, ai: 'ink', shape: 'inkquill', color: 0x2a2a4a, gold: 2, band: 8, eliteOnly: true,
             weak: ['water'], resist: ['dark'] },
  prismling: { name: '稜鏡精靈', hp: 30, dmg: 10, speed: 1.8, r: 0.45, ai: 'prism', shape: 'prismling', color: 0xe8f4ff, gold: 1, band: 9,
             weak: ['dark'], resist: ['holy'] },
  /* 光影雙子:一次出兩隻(第二隻是影之子,黑紫色、弱點抗性相反),中間連一條光線;打倒一隻後 5 秒內沒打倒另一隻,倒下的那隻會用一半生命復活 */
  twins: { name: '光影雙子', hp: 45, dmg: 11, speed: 2.4, r: 0.45, ai: 'twin', shape: 'twins', color: 0xfff0c0, gold: 2, band: 9, eliteOnly: true,
             weak: ['dark'], resist: ['holy'] }
};
/* 第幾層開始出現 */
const ARC_ENEMY_FROM = { wisp: 1, archer: 1, bomber: 2, brute: 3, caster: 4, frostbat: 11, lavaslug: 21, shade: 31,
                         jelly: 41, hermit: 41, windup: 51, gearspider: 51, sporetoad: 61, chomper: 61, thundercloud: 71, galefalcon: 71,
                         bookmon: 81, inkquill: 81, prismling: 91, twins: 91 };

const ARC_BOSSES = {
  /* 個位數 3、8 */
  knight: { name: '霧影騎士', hp: 420, dmg: 14, speed: 2.4, r: 0.9, shape: 'knight', color: 0x6a5acd, gold: 15, mini: true, weak: ['holy'], resist: ['dark'] },
  /* 個位數 5 */
  treant: { name: '深淵樹妖', hp: 760, dmg: 16, speed: 1.2, r: 1.3, shape: 'treant', color: 0x4f7a3a, gold: 30, weak: ['fire'], resist: ['water', 'poison'] },
  /* 每十層:兩階段 */
  warden: { name: '混沌守門者', hp: 1100, dmg: 18, speed: 1.8, r: 1.4, shape: 'warden', color: 0xb04acd, gold: 50, phases: 2, gate: true },
  /* 41 層以後的地區 Boss(3.28.0)。gate:守門者(兩階段、每階段隨機弱點,跟混沌守門者一樣);
     大 Boss 在下一區的個位數 3、8 當小 Boss(縮小版:生命 ×0.55、冷卻慢 30%,見 ArcGame.bossType) */
  whale:       { name: '潮汐鯨王',   hp: 780,  dmg: 16, speed: 1.3, r: 1.4, shape: 'whale',       color: 0x2a5aa8, gold: 30, weak: ['thunder'], resist: ['water', 'ice'] },
  bellwarden:  { name: '沉鐘守門者', hp: 1100, dmg: 18, speed: 1.6, r: 1.5, shape: 'bellwarden',  color: 0xc8a050, gold: 50, phases: 2, gate: true },
  clockmaster: { name: '大鐘匠',     hp: 800,  dmg: 16, speed: 1.0, r: 1.3, shape: 'clockmaster', color: 0x8a5a34, gold: 30, weak: ['water', 'thunder'], resist: ['phys'] },
  mechwarden:  { name: '萬機守門者', hp: 1150, dmg: 18, speed: 1.5, r: 1.5, shape: 'mechwarden',  color: 0xd0a040, gold: 50, phases: 2, gate: true },
  mushqueen:   { name: '菌菇女王',   hp: 780,  dmg: 15, speed: 1.1, r: 1.3, shape: 'mushqueen',   color: 0xd84a4a, gold: 30, weak: ['fire'], resist: ['poison', 'water'] },
  sporewarden: { name: '孢林守門者', hp: 1150, dmg: 18, speed: 1.4, r: 1.5, shape: 'sporewarden', color: 0x8a6aa8, gold: 50, phases: 2, gate: true },
  drumbeast:   { name: '雷鼓獸',     hp: 820,  dmg: 17, speed: 1.6, r: 1.4, shape: 'drumbeast',   color: 0xf0f0f4, gold: 30, weak: ['ice'], resist: ['thunder', 'wind'] },
  skywarden:   { name: '天穹守門者', hp: 1150, dmg: 19, speed: 1.6, r: 1.5, shape: 'skywarden',   color: 0xe8e4d8, gold: 50, phases: 2, gate: true },
  owlsage:     { name: '星辰鴞賢者', hp: 800,  dmg: 16, speed: 1.4, r: 1.2, shape: 'owlsage',     color: 0x3a3a7a, gold: 30, weak: ['dark'], resist: ['holy'] },
  starwarden:  { name: '星門守門者', hp: 1200, dmg: 19, speed: 1.5, r: 1.5, shape: 'starwarden',  color: 0x2a3a6a, gold: 50, phases: 2, gate: true },
  prismdragon: { name: '曙光稜龍',   hp: 840,  dmg: 18, speed: 1.5, r: 1.4, shape: 'prismdragon', color: 0xf4f0ff, gold: 30, weak: ['dark'], resist: ['holy', 'ice'] },
  /* 第 100 層:三階段(每 1/3 生命換一階),每階段怕的流派輪流換 占星 → 盧恩 → 塔羅 */
  chaostrue:   { name: '混沌守門者·真身', hp: 1500, dmg: 20, speed: 1.8, r: 1.6, shape: 'chaostrue', color: 0x8a2acd, gold: 80, phases: 3, gate: true,
                 schoolCycle: ['astro', 'rune', 'tarot'] }
};
/* 每一區(第幾區 = floor(層 − 1) / 10,0 起算)的 Boss。沒列的區照 1~40 層:騎士、樹妖、混沌守門者 */
const ARC_BAND_BOSS = {
  4: { mini: 'knight', boss: 'whale', gate: 'bellwarden' },
  5: { mini: 'whale', boss: 'clockmaster', gate: 'mechwarden' },
  6: { mini: 'clockmaster', boss: 'mushqueen', gate: 'sporewarden' },
  7: { mini: 'mushqueen', boss: 'drumbeast', gate: 'skywarden' },
  8: { mini: 'drumbeast', boss: 'owlsage', gate: 'starwarden' },
  9: { mini: 'owlsage', boss: 'prismdragon', gate: 'chaostrue' }
};

/* ---------- 遺物 ----------
   表三的子集。每一件都有 hook,在 04-effects.js 的 ArcRelicFx 裡實作。
   up:true 的是可升級家族(I/II/III,數值陣列依階取),其餘固定。
   pool:'gen' 通用、'rune' 盧恩專用。rarity:銅 1 / 銀 2 / 金 3 / 幻彩 4。
   可升級的遺物 I 銅、II 銀、III 金;表三把 III 標成幻彩級的(質變型)加 peak: 4。
   code 對回表三的遺物代碼,以後要查原文就搜這個。 */
const ARC_RELICS = [
  /* 通用・固定 */
  { id: 'dawnStone',  code: 'GEN_FIX_1',  pool: 'gen', rarity: 2, icon: '💎', name: '破曉生命石',
    text: '受到致命傷害時保留 1 點生命並無敵 3 秒(每層一次)' },
  { id: 'turtle',     code: 'GEN_FIX_2',  pool: 'gen', rarity: 2, icon: '🐢', name: '玄武龜甲',
    text: 'Armor +3;受傷時向攻擊者彈出龜甲碎片 12 點' },
  { id: 'eclipse',    code: 'GEN_FIX_3',  pool: 'gen', rarity: 2, icon: '🌘', name: '月蝕鏡片',
    text: '每擊敗 4 隻敵人,下次施法多一枚追蹤月刃 36 點' },
  { id: 'echoFlute',  code: 'GEN_FIX_5',  pool: 'gen', rarity: 2, icon: '🦴', name: '回聲骨笛',
    text: '施法 0.6 秒後在原方向重播一道 50% 傷害的殘響' },
  { id: 'ashHeart',   code: 'GEN_FIX_6',  pool: 'gen', rarity: 1, icon: '❤️‍🔥', name: '灰燼心臟',
    text: '生命低於 35% 時,火焰命中留下灰燼地帶' },
  { id: 'dreamNet',   code: 'GEN_FIX_7',  pool: 'gen', rarity: 2, icon: '🕸️', name: '琥珀捕夢網',
    text: '每 6 秒攔下一枚子彈,反射回去 26 點' },
  { id: 'quiver',     code: 'GEN_FIX_10', pool: 'gen', rarity: 2, icon: '🏹', name: '獵星者箭袋',
    text: '每施法 3 次,追加 3 支星矢各 12 點' },
  { id: 'bell',       code: 'GEN_FIX_11', pool: 'gen', rarity: 2, icon: '🔔', name: '銅鐘碎片',
    text: '每 6 秒震盪周圍 2.5 公尺,22 點並打斷' },
  { id: 'mask',       code: 'GEN_FIX_15', pool: 'gen', rarity: 2, icon: '🎭', name: '靜默面具',
    text: '靜止 0.8 秒後,下一次攻擊必定爆擊' },
  { id: 'thunderRing',code: 'GEN_FIX_18', pool: 'gen', rarity: 3, icon: '💍', name: '雷鳴指環',
    text: '爆擊時跳一道 22 點雷電到附近敵人' },
  { id: 'mirror',     code: 'GEN_FIX_23', pool: 'gen', rarity: 3, icon: '🪞', name: '鏡面甲片',
    text: '每 5 秒一面鏡片擋子彈,並反射 24 點光彈' },
  { id: 'frostCompass',code:'GEN_FIX_25', pool: 'gen', rarity: 3, icon: '🧭', name: '寒霜羅盤',
    text: '每 5 秒定身最近的敵人 1.5 秒(Boss 改減速)' },
  { id: 'greedPurse', code: 'GEN_FIX_26', pool: 'gen', rarity: 2, icon: '👛', name: '貪婪錢袋',
    text: '金幣掉落 20% 機率多一枚' },
  { id: 'warHorn',    code: 'GEN_FIX_27', pool: 'gen', rarity: 3, icon: '📯', name: '戰場號角',
    text: '房間剩 3 隻以下時震波 70 點(每波一次)' },
  { id: 'candle',     code: 'GEN_FIX_29', pool: 'gen', rarity: 3, icon: '🕯️', name: '守夜燭台',
    text: '生命低於 50% 時,技能命中回 2 血' },
  /* 通用・可升級 */
  { id: 'odinEye',    code: 'GEN_UP_1',   pool: 'gen', up: true, icon: '👁️', name: '奧丁的殘缺眼罩',
    lv: { dmg: [10, 16, 24] }, text: l => `移動 1 秒後,下次施法多一發追蹤眼光彈 ${l.dmg} 點` },
  { id: 'norns',      code: 'GEN_UP_2',   pool: 'gen', up: true, icon: '🧵', name: '命運的三女神之線',
    lv: { need: [3, 3, 2], dmg: [18, 25, 35] }, text: l => `命中累積 ${l.need} 線,射出命運剪刃 ${l.dmg} 點真實傷害` },
  { id: 'ouroboros',  code: 'GEN_UP_3',   pool: 'gen', up: true, peak: 4, icon: '🐍', name: '銜尾蛇之環',
    lv: { delay: [1.0, 0.7, 0.4], pct: [0.3, 0.45, 0.8] }, text: l => `施法 ${l.delay} 秒後回返一發 ${Math.round(l.pct * 100)}% 傷害` },
  { id: 'yggFruit',   code: 'GEN_UP_5',   pool: 'gen', up: true, icon: '🍎', name: '世界樹之果',
    lv: { need: [8, 6, 5], heal: [5, 7, 10] }, text: l => `每擊敗 ${l.need} 名敵人回 ${l.heal} 血(滿血轉護盾)` },
  { id: 'drum',       code: 'GEN_UP_6',   pool: 'gen', up: true, icon: '🥁', name: '英靈殿的戰鼓',
    lv: { n: [2, 3, 4], dmg: [6, 8, 10] }, text: l => `連續施放不同技能,追加 ${l.n} 枚音波各 ${l.dmg} 點` },
  { id: 'thorBelt',   code: 'GEN_UP_8',   pool: 'gen', up: true, icon: '⚡', name: '雷神索爾的腰帶',
    lv: { n: [1, 2, 3], dmg: [8, 10, 12], cd: [5, 4, 3] }, text: l => `受傷時放出 ${l.n} 道雷弧各 ${l.dmg} 點(冷卻 ${l.cd} 秒)` },
  { id: 'freyaRobe',  code: 'GEN_UP_10',  pool: 'gen', up: true, icon: '🪶', name: '芙蕾雅的羽衣',
    lv: { every: [10, 8, 6], sh: [8, 12, 16], n: [3, 4, 5] }, text: l => `生命低於 40% 時每 ${l.every} 秒得 ${l.sh} 護盾並散射 ${l.n} 枚羽刃` },
  { id: 'cyclops',    code: 'GEN_UP_12',  pool: 'gen', up: true, icon: '🔨', name: '獨眼巨人的鍛錘',
    lv: { dmg: [15, 22, 30], cd: [2, 1.5, 1] }, text: l => `命中精英或 Boss 時追加落錘 ${l.dmg} 點` },
  { id: 'hourglass',  code: 'GEN_UP_14',  pool: 'gen', up: true, peak: 4, icon: '⏳', name: '命運之神的時間沙漏',
    lv: { add: [3, 5, 7], cap: [12, 20, 30] }, text: l => `每 5 秒 +${l.add} 護盾(上限 ${l.cap})` },
  { id: 'urdWell',    code: 'GEN_UP_15',  pool: 'gen', up: true, icon: '🏺', name: '命運泉水的容器',
    lv: { need: [3, 3, 2], en: [8, 12, 16] }, text: l => `每施放 ${l.need} 次組合技回 ${l.en} 能量` },
  { id: 'serpent',    code: 'GEN_UP_19',  pool: 'gen', up: true, icon: '🐉', name: '塵世巨蟒的鱗片',
    lv: { every: [8, 7, 6], n: [2, 3, 4], dmg: [6, 8, 10] }, text: l => `每 ${l.every} 秒生成 ${l.n} 枚鱗片排成一條蛇繞身,怪一靠近就一顆接一顆撲過去,${l.dmg} 點、推開並消彈` },
  { id: 'helVeil',    code: 'GEN_UP_20',  pool: 'gen', up: true, icon: '🖤', name: '死之國的黑紗',
    lv: { p: [0.2, 0.3, 0.4], dmg: [12, 16, 20] }, text: l => `擊殺時 ${Math.round(l.p * 100)}% 生成靈魂追蹤彈 ${l.dmg} 點` },
  /* 盧恩・固定 */
  { id: 'fehuCoin',   code: '盧恩符_FIX_1',  pool: 'rune', rarity: 2, icon: 'ᚠ', name: 'Fehu 豐饒金幣',
    text: 'Fehu 類命中時噴出金幣(每次施法最多 3 枚)' },
  { id: 'isaNotch',   code: '盧恩符_FIX_4',  pool: 'rune', rarity: 1, icon: 'ᛁ', name: 'Isa 永凍刻痕',
    text: 'Isa 命中已減速的敵人追加凍結 0.4 秒' },
  { id: 'hailCore',   code: '盧恩符_FIX_5',  pool: 'rune', rarity: 2, icon: 'ᚺ', name: 'Hagalaz 冰雹核心',
    text: '冰雹落地分裂 3 枚小冰晶各 5 點' },
  { id: 'kenazWick',  code: '盧恩符_FIX_7',  pool: 'rune', rarity: 2, icon: 'ᚲ', name: 'Kenaz 火炬芯',
    text: '火球留下燃燒印記,2 秒內再受火傷 +8' },
  { id: 'uruzHorn',   code: '盧恩符_FIX_8',  pool: 'rune', rarity: 2, icon: 'ᚢ', name: 'Uruz 野牛角',
    text: '衝撞每撞一隻留下碎片,結束時爆開各 8 點' },
  { id: 'iceFire',    code: '盧恩符_FIX_13', pool: 'rune', rarity: 4, icon: '☯', name: '冰火雙生環',
    text: '同一目標先後受火與冰傷,引爆 40 點' },
  { id: 'stag',       code: '盧恩符_FIX_14', pool: 'rune', rarity: 4, icon: '🦌', name: '雷霆鹿角',
    text: '擊破敵人時,落下 5 道雷,每道 22 點' },
  { id: 'warBanner',  code: '盧恩符_FIX_18', pool: 'rune', rarity: 3, icon: '🚩', name: '諸神戰旗',
    text: '超擊破時回 5 能量,並生成 1 枚守護符片擋子彈(最多 3 枚)' },
  { id: 'raven',      code: '盧恩符_FIX_20', pool: 'rune', rarity: 3, icon: '🐦‍⬛', name: '奧丁渡鴉羽',
    text: '對精英和 Boss 的削韌 +50%' },
  /* 盧恩・可升級 */
  { id: 'cornucopia', code: '盧恩符_UP_1',  pool: 'rune', up: true, peak: 4, icon: '🌽', name: '豐饒之角',
    lv: { every: [5, 4, 3] }, text: l => `金幣彈每命中 ${l.every} 次,噴出 3 枚散射金幣彈` },
  { id: 'thorHammer', code: '盧恩符_UP_3',  pool: 'rune', up: true, icon: '🔨', name: '索爾的風暴雷錘',
    lv: { n: [2, 3, 4], dmg: [10, 12, 14] }, text: l => `每次施法多發 ${l.n} 顆追蹤雷球各 ${l.dmg} 點` },
  { id: 'runeStele',  code: '盧恩符_UP_4',  pool: 'rune', up: true, icon: '🪨', name: '奧丁的盧恩石碑',
    lv: { dmg: [20, 30, 45] }, text: l => `敵人受兩種符文後被刻印,下次命中引爆 ${l.dmg} 點真實傷害` },
  { id: 'fimbul',     code: '盧恩符_UP_8',  pool: 'rune', up: true, icon: '❄️', name: '芬布爾之冬的寒流',
    lv: { r: [1.5, 2, 2.5], dmg: [10, 15, 20], slow: [0.2, 0.25, 0.3] }, text: l => `冰符文命中生成半徑 ${l.r} 冰環 ${l.dmg} 點` },
  { id: 'surtr',      code: '盧恩符_UP_9',  pool: 'rune', up: true, icon: '🗡️', name: '蘇爾特的烈焰巨劍',
    lv: { dur: [2, 3, 4], dmg: [5, 7, 9] }, text: l => `火符文命中留下 ${l.dur} 秒火徑,每 0.5 秒 ${l.dmg} 點` }
];
const ARC_RARITY = { 1: '銅', 2: '銀', 3: '金', 4: '幻彩' };
/* 一件遺物在某一階的稀有度(1~4)。固定遺物看 rarity;可升級的看階,III 階有 peak 就用 peak */
function arcRelicTier(def, lv) {
  if (!def.up) return def.rarity || 1;
  const t = Math.min(3, lv || 1);
  return t === 3 && def.peak ? def.peak : t;
}

/* ---------- 成就(30 個) ----------
   顯示在學生端左邊的「成就」選單(js/arcade/07-achievements.js),不在遊戲裡面。
   爬塔版:check(run, meta) 在每一層結束(通關或力竭)時判斷 ——
     run 是「這一層這一次挑戰」:cleared、floor、kills、ults、relics、maxGold、cleanWaves、
       cleanFloor、combosSeen/comboTotal、school、flow、stones、maxLv;
     meta 是累計:cleared(通關到第幾層)、schoolFloors(各流派通關幾層)、totalKills、attempts、dustTotal。
   prog(meta):累計型成就的進度 [現在, 目標],成就頁畫進度條用;
   tier:照難度 1 銅 / 2 銀 / 3 金 / 4 鑽石 / 5 傳說(3.44.0 起;外框在 js/feature-tier-frames.js,傳說級可以有專屬框)。
   順序就是成就頁的排列順序,新的只能加在最後(已拿到的用 id 記)。 */
const arcSF = (m, id) => ((m.schoolFloors || {})[id] || 0);
const arcSchool10 = id => ({ check: (r, m) => arcSF(m, id) >= 10, prog: m => [Math.min(10, arcSF(m, id)), 10] });
const arcCleared = n => ({ check: (r, m) => (m.cleared || 0) >= n, prog: m => [Math.min(n, m.cleared || 0), n] });
/* 「一層裡做到 n 次」:這一層的 run[key];進度條看 meta.achBest[key](一層裡最多做過幾次,settleFloor 記) */
const arcPerFloor = (key, n) => ({ check: r => (r[key] || 0) >= n, prog: m => [Math.min(n, ((m.achBest || {})[key]) || 0), n] });
const ARC_ACHIEVEMENTS = [
  { id: 'first',   tier: 1, icon: '🚪', name: '踏入地城',   text: '完成第一次挑戰(通關或力竭都算)', dust: 20, check: (r, m) => (m.attempts || 0) >= 1 },
  { id: 'f3',      tier: 1, icon: '⚔️', name: '騎士殞落',   text: '通關第 3 層(擊敗霧影騎士)',      dust: 30,  ...arcCleared(3) },
  { id: 'f5',      tier: 1, icon: '🌳', name: '伐倒樹妖',   text: '通關第 5 層(擊敗深淵樹妖)',      dust: 50,  ...arcCleared(5) },
  { id: 'f10',     tier: 2, icon: '👁️', name: '守門者之死', text: '通關第 10 層(擊敗混沌守門者)',   dust: 120, ...arcCleared(10) },
  { id: 'f15',     tier: 2, icon: '🕳️', name: '深淵行者',   text: '通關第 15 層',                    dust: 150, ...arcCleared(15) },
  { id: 'kill100', tier: 1, icon: '💀', name: '百鬼退散',   text: '一層裡擊敗 100 隻',               dust: 40,  check: r => r.kills >= 100 },
  { id: 'kill1k',  tier: 2, icon: '🏆', name: '千鬼退散',   text: '累計擊敗 1000 隻',                dust: 100, check: (r, m) => (m.totalKills || 0) >= 1000,
    prog: m => [Math.min(1000, m.totalKills || 0), 1000] },
  { id: 'ult10',   tier: 1, icon: '🌟', name: '大招連發',   text: '一層裡施放 10 次大招',            dust: 40,  check: r => r.ults >= 10 },
  { id: 'relic8',  tier: 1, icon: '🎒', name: '收藏家',     text: '一層裡同時帶著 8 件遺物',         dust: 40,  check: r => r.relics >= 8 },
  { id: 'rich',    tier: 1, icon: '💰', name: '北境富豪',   text: '一層裡身上同時有 300 金幣',       dust: 40,  check: r => r.maxGold >= 300 },
  { id: 'noHit',   tier: 1, icon: '🛡️', name: '毫髮無傷',   text: '一層裡有 3 間戰鬥房完全沒受傷',         dust: 30,  check: r => (r.cleanWaves || 0) >= 3 },
  { id: 'combo15', tier: 3, icon: '🔗', name: '組合大師',   text: '一層裡用過該流派全部的組合',      dust: 80,  check: r => r.comboTotal && r.combosSeen >= r.comboTotal },
  { id: 'tarot1',  tier: 2, icon: '✶', name: '命運翻開',   text: '用大阿爾克納累計通關 10 層',      dust: 60,  ...arcSchool10('tarot') },
  { id: 'iching1', tier: 2, icon: '☯', name: '卦象成陣',   text: '用易經卜卦累計通關 10 層',        dust: 60,  ...arcSchool10('iching') },
  { id: 'astro1',  tier: 2, icon: '☉', name: '星河行者',   text: '用西洋占星累計通關 10 層',        dust: 60,  ...arcSchool10('astro') },
  { id: 'rune1',   tier: 2, icon: 'ᚱ', name: '符文刻印師', text: '用盧恩符文累計通關 10 層',        dust: 60,  ...arcSchool10('rune') },
  { id: 'allFour', tier: 3, icon: '🔮', name: '四象歸一',   text: '盧恩、塔羅、易經、占星各通關 10 層', dust: 200,
    check: (r, m) => ['rune', 'tarot', 'iching', 'astro'].every(id => arcSF(m, id) >= 10),
    prog: m => [['rune', 'tarot', 'iching', 'astro'].filter(id => arcSF(m, id) >= 10).length, 4] },
  { id: 'f25',     tier: 3, icon: '🌋', name: '深淵之心',   text: '通關第 25 層',                    dust: 250, ...arcCleared(25) },
  { id: 'gate3',   tier: 3, icon: '🗝️', name: '守門者剋星', text: '擊敗守門者 3 次(每 10 層的最後一關,41 層以後的也算)', dust: 150,
    check: (r, m) => ((m.counts || {}).gate10 || 0) >= 3, prog: m => [Math.min(3, (m.counts || {}).gate10 || 0), 3] },
  { id: 'kill300', tier: 2, icon: '☠️', name: '萬鬼辟易',   text: '一層裡擊敗 200 隻',               dust: 90,  check: r => r.kills >= 200 },
  { id: 'relic15', tier: 2, icon: '🧰', name: '遺物獵人',   text: '一層裡同時帶著 12 件遺物',        dust: 80,  check: r => r.relics >= 12 },
  { id: 'forge3',  tier: 2, icon: '⚒️', name: '鍛造大師',   text: '一層裡把一件可升級遺物升到 III',  dust: 60,  check: r => (r.maxLv || 0) >= 3 },
  { id: 'clean3',  tier: 4, icon: '💠', name: '無瑕之舞',   text: '一整層 10 間戰鬥房完全沒受傷就通關',    dust: 150, check: r => r.cleared && r.cleanFloor },
  { id: 'runs10',  tier: 1, icon: '🎟️', name: '地城常客',   text: '累計挑戰 20 次',                  dust: 50,  check: (r, m) => (m.attempts || 0) >= 20,
    prog: m => [Math.min(20, m.attempts || 0), 20] },
  { id: 'dust1k',  tier: 3, icon: '✨', name: '星塵收藏家', text: '累計獲得 1000 星塵',              dust: 100, check: (r, m) => (m.dustTotal || 0) >= 1000,
    prog: m => [Math.min(1000, m.dustTotal || 0), 1000] },
  { id: 'ganzhi1', tier: 2, icon: '甲', name: '干支通曉',   text: '用天干地支累計通關 10 層',        dust: 60,  ...arcSchool10('ganzhi') },
  { id: 'alchemy1',tier: 2, icon: '⚗️', name: '煉金學徒',   text: '用煉金術累計通關 10 層',          dust: 60,  ...arcSchool10('alchemy') },
  { id: 'wuxing',  tier: 2, icon: '☯', name: '五行流轉',   text: '一層裡觸發 30 次五行相生',        dust: 80,  check: r => (r.flow || 0) >= 30 },
  { id: 'stone3',  tier: 3, icon: '🔴', name: '賢者之石',   text: '一層裡煉成 3 次賢者之石',         dust: 120, check: r => (r.stones || 0) >= 3 },
  { id: 'allSix',  tier: 4, icon: '🌌', name: '六道歸一',   text: '六個流派各通關 10 層',            dust: 300,
    check: (r, m) => ARC_SCHOOLS.every(s => arcSF(m, s.id) >= 10),
    prog: m => [ARC_SCHOOLS.filter(s => arcSF(m, s.id) >= 10).length, 6] },

  /* ── 3.42.0:跟著 3.13~3.41 的新功能加的 27 個(41~100 層、流派覺醒、評價、六派招牌機制、試煉與以物易物、卡牌收藏、拼圖指揮隊) ──
     game 沒寫 = 秘儀地城(每一層結束時檢查,買流派覺醒後也檢查一次);
     game: 'cards' 在卡牌收藏讀完卡冊、抽完卡時檢查(check 的第一個參數是 ArcAchCards.ctx() 的整理);
     game: 'puzzle' 在拼圖指揮隊過關、賽車棋贏電腦時檢查(第一個參數不用,讀 meta.puz)。
     卡牌收藏和拼圖指揮隊的成就 dust: 0 —— 那兩款遊戲不發點數(拼圖指揮隊.md 0.1),只給徽章。 */
  { id: 'f50',     tier: 4, icon: '🔔', name: '沉鐘之底',   text: '通關第 50 層(擊敗沉鐘守門者)',    dust: 300, ...arcCleared(50) },
  { id: 'f70',     tier: 4, icon: '🍄', name: '孢林淨化',   text: '通關第 70 層(擊敗孢林守門者)',    dust: 400, ...arcCleared(70) },
  { id: 'f90',     tier: 4, icon: '🌠', name: '星門彼岸',   text: '通關第 90 層(擊敗星門守門者)',    dust: 500, ...arcCleared(90) },
  { id: 'f100',    tier: 5, icon: '🌅', name: '起源之光',   text: '通關第 100 層(擊敗混沌守門者·真身)', dust: 800, ...arcCleared(100) },
  { id: 'deep12',  tier: 5, icon: '🐉', name: '深淵獵首',   text: '41~100 層的 12 位新頭目各擊敗一次', dust: 400,
    check: (r, m) => arcDeepBossN(m) >= ARC_DEEP_BOSSES.length, prog: m => [arcDeepBossN(m), ARC_DEEP_BOSSES.length] },
  { id: 'awaken1', tier: 2, icon: '🌱', name: '覺醒之始',   text: '點亮流派覺醒第一階',              dust: 50,
    check: (r, m) => (m.awaken || 0) >= 1, prog: m => [Math.min(1, m.awaken || 0), 1] },
  { id: 'awaken4', tier: 4, icon: '🌞', name: '六派全覺醒', text: '流派覺醒四階全部點亮',            dust: 300,
    check: (r, m) => (m.awaken || 0) >= 4, prog: m => [Math.min(4, m.awaken || 0), 4] },
  { id: 'gradeS',  tier: 3, icon: '🎖️', name: '漂亮的一層', text: '一層的結算評價拿到 S 以上',      dust: 80,  check: r => ['S', 'SS', 'SSS'].includes(r.grade) },
  { id: 'gradeSSS',tier: 5, icon: '👑', name: '完美評價',   text: '一層的結算評價拿到 SSS',          dust: 200, check: r => r.grade === 'SSS' },
  /* 3.42.3 門檻照模擬調過(node tools/sim-floor.mjs:機器人每一派各打一整層第 15 層,換算成學生約 350 次出牌):
     超擊破約 60、引爆約 60、成卦約 1.5、追加攻擊約 280、塔羅爆擊約 115。id 是 3.42.0 取的,不能改(跟次數對不上也一樣)。
     meta.achBest 記每一項「一層裡最多幾次」,成就頁畫進度條 */
  { id: 'super30', tier: 3, icon: '💥', name: '金裂超擊破', text: '盧恩符文:一層裡打出 40 次超擊破', dust: 60,  ...arcPerFloor('supers', 40) },
  { id: 'det30',   tier: 3, icon: '🧪', name: '煉成引爆',   text: '煉金術:一層裡引爆 40 次',         dust: 60,  ...arcPerFloor('dets', 40) },
  { id: 'hex5',    tier: 3, icon: '☯️', name: '六爻成卦',   text: '易經卜卦:一層裡湊滿 3 次三陰三陽', dust: 60,  ...arcPerFloor('hexFull', 3) },
  { id: 'star50',  tier: 3, icon: '💫', name: '星芒追擊',   text: '西洋占星:一層裡追加攻擊 150 次',  dust: 60,  ...arcPerFloor('stars', 150) },
  { id: 'fate40',  tier: 3, icon: '🃏', name: '命運連斬',   text: '大阿爾克納:一層裡爆擊 80 次',     dust: 60,  ...arcPerFloor('fates', 80) },
  { id: 'trial1',  tier: 2, icon: '⏳', name: '試煉之門',   text: '在時間內打倒試煉之門的全部精英',   dust: 80,  check: r => (r.trials || 0) >= 1 },
  { id: 'trade1',  tier: 1, icon: '🔄', name: '以物易物',   text: '在以物易物攤換一次遺物',          dust: 30,  check: r => (r.trades || 0) >= 1 },

  { id: 'cg10',    game: 'cards', tier: 1, icon: '🎴', name: '收藏起步', text: '卡牌收藏:收集 10 種不同的卡', dust: 0,
    check: c => c.kinds >= 10, prog: (m, c) => c ? [Math.min(10, c.kinds), 10] : null },
  { id: 'cg50',    game: 'cards', tier: 3, icon: '📚', name: '卡冊滿滿', text: '卡牌收藏:收集 50 種不同的卡', dust: 0,
    check: c => c.kinds >= 50, prog: (m, c) => c ? [Math.min(50, c.kinds), 50] : null },
  { id: 'cgSSR',   game: 'cards', tier: 2, icon: '🌟', name: '傳說降臨', text: '卡牌收藏:擁有一張傳說卡', dust: 0, check: c => !!c.tiers.SSR },
  { id: 'cgUR',    game: 'cards', tier: 3, icon: '🔱', name: '神話之證', text: '卡牌收藏:擁有一張神話卡', dust: 0, check: c => !!c.tiers.UR },
  { id: 'cgH',     game: 'cards', tier: 5, icon: '🎭', name: '隱藏真身', text: '卡牌收藏:擁有一張隱藏卡', dust: 0, check: c => !!c.tiers.H },
  { id: 'cgSet',   game: 'cards', tier: 4, icon: '🏛️', name: '整包集滿', text: '卡牌收藏:一個卡包的 30 張編號卡全部收齊', dust: 0,
    check: c => c.bestSet >= 30, prog: (m, c) => c ? [Math.min(30, c.bestSet), 30] : null },

  { id: 'pz1',     game: 'puzzle', tier: 1, icon: '🧩', name: '第一道指令', text: '拼圖指揮隊:第一次過關', dust: 0,
    check: (x, m) => arcPuz(m).done >= 1 },
  { id: 'pz50',    game: 'puzzle', tier: 2, icon: '🗺️', name: '小小指揮官', text: '拼圖指揮隊:累計過 50 關', dust: 0,
    check: (x, m) => arcPuz(m).done >= 50, prog: m => [Math.min(50, arcPuz(m).done), 50] },
  { id: 'pzStar',  game: 'puzzle', tier: 2, icon: '⭐', name: '三星指揮',   text: '拼圖指揮隊:10 關拿滿三顆星', dust: 0,
    check: (x, m) => arcPuz(m).full >= 10, prog: m => [Math.min(10, arcPuz(m).full), 10] },
  { id: 'pzRace',  game: 'puzzle', tier: 1, icon: '🏁', name: '賽車冠軍',   text: '拼圖指揮隊:賽車棋贏過電腦一次', dust: 0,
    check: (x, m) => arcPuz(m).race >= 1 },
  { id: 'pzAll',   game: 'puzzle', tier: 2, icon: '🏆', name: '九款全制霸', text: '拼圖指揮隊:九款遊戲各至少過一關', dust: 0,
    check: (x, m) => arcPuz(m).games >= 9, prog: m => [Math.min(9, arcPuz(m).games), 9] },

  /* 3.44.0 新增(五級分級時補的):徽章圖還沒到,先用 emoji */
  { id: 'tower120', tier: 5, icon: '🗼', name: '無盡之塔',   text: '通關第 120 層(無盡之塔)',          dust: 1000, ...arcCleared(120) },
  { id: 'cgSet2',  game: 'cards', tier: 5, icon: '📖', name: '雙冊收藏家', text: '卡牌收藏:兩個卡包的 30 張編號卡都收齊', dust: 0,
    check: c => (c.fullSets || 0) >= 2, prog: (m, c) => c ? [Math.min(2, c.fullSets || 0), 2] : null },
  { id: 'pz150',   game: 'puzzle', tier: 3, icon: '🧭', name: '百關總指揮', text: '拼圖指揮隊:累計過 150 關', dust: 0,
    check: (x, m) => arcPuz(m).done >= 150, prog: m => [Math.min(150, arcPuz(m).done), 150] }
];

/* 41~100 層的 12 位新頭目(成就「深淵獵首」;通關那一層就算打倒了,記在 meta.deepBoss) */
const ARC_DEEP_BOSSES = ['whale', 'clockmaster', 'mushqueen', 'drumbeast', 'owlsage', 'prismdragon',
  'bellwarden', 'mechwarden', 'sporewarden', 'skywarden', 'starwarden', 'chaostrue'];
function arcDeepBossN(m) { const d = (m && m.deepBoss) || {}; return ARC_DEEP_BOSSES.filter(k => d[k]).length; }
/* 拼圖指揮隊的進度整理:過了幾關、幾關三星、賽車棋贏過電腦幾張、幾款至少過一關 */
function arcPuz(m) {
  const lv = (m && m.puz && m.puz.lv) || {}, out = { done: 0, full: 0, race: 0, games: 0 };
  const L = typeof PUZ_LEVELS !== 'undefined' ? PUZ_LEVELS : null;
  if (!L) return out;
  Object.keys(L).forEach(g => {
    let any = 0;
    (L[g] || []).forEach(c => (c.levels || []).forEach(l => {
      const b = (lv[l.id] || [0])[0] || 0;
      if (!(b & 1)) return;
      any = 1;
      if (g === 'race') out.race++; else out.done++;
      if (b === 7) out.full++;
    }));
    out.games += any;
  });
  return out;
}

/* 天賦樹(含以前的基礎修練)在 01g-talent-tree.js */

/* 守護神獸的學生(已經是第四階)星塵 ×1.2:
   故事上牠「本來就是這個型態」,不是暫時變身,所以收穫多一點。 */
const ARC_GUARDIAN_BONUS = 1.2;

/* 操作方式:備戰的「操作」頁一張卡一種,暫停 → 遊戲設定也從這裡列。
   steps 是三件事(走路 / 選牌 / 放招),每一件配一張畫出來的小圖(ArcLobby.ctrlPic),
   給還不熟鍵盤滑鼠的小學生一眼看懂該按哪裡。
   kind 決定圖的樣子:keys = 鍵帽(click:旁邊加一個點牌的游標)、joy = 搖桿、row = 右下一排手牌、btn = 放招大圓鈕。
   3.15.0:滑鼠戰術拿掉(鍵盤動作本來就能用滑鼠點牌、點發動),換成手機平板(左下搖桿、右下一排手牌、右下角放招大圓鈕;3.16.4 起手牌從扇形改成一排)。
   用哪一種記在這台裝置上(ArcMeta.ctrl()),手機平板第一次打開自動選手機平板。 */
const ARC_CONTROLS = [
  { id: 'keyboard', name: '鍵盤動作', short: 'WASD 移動、數字鍵或滑鼠選牌、空白鍵發動',
    aim: '放招自動對準最近的怪;滑鼠也能點牌、點發動',
    steps: [
      { role: 'move', act: '走路', pic: { kind: 'keys', keys: ['W', 'A', 'S', 'D'], wasd: true }, text: '按住 W A S D' },
      { role: 'pick', act: '選牌', pic: { kind: 'keys', keys: ['1', '2'], click: true }, text: '數字鍵,或滑鼠點牌' },
      { role: 'cast', act: '放招', pic: { kind: 'keys', keys: ['空白鍵'], wide: true }, text: '按空白鍵' }
    ] },
  { id: 'touch', name: '手機平板', short: '左下搖桿移動、點右下的牌、點右下角大圓鈕放招',
    aim: '點大鈕自動打最近的怪;按住往外拖可以自己瞄準',
    steps: [
      { role: 'move', act: '走路', pic: { kind: 'joy' }, text: '推左下的搖桿' },
      { role: 'pick', act: '選牌', pic: { kind: 'row' }, text: '點右下那一排牌' },
      { role: 'cast', act: '放招', pic: { kind: 'btn' }, text: '點右下角的大圓鈕' }
    ] }
];
