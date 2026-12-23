/* ============================================
   遊戲大廳 · 四個流派的牌組
   ────────────────────────────────────────────
   盧恩的資料在 01-data.js(第一版就做好的那一份),這裡補上另外三派,
   再把四派收進同一個 ARC_DECKS,引擎只認 ARC_DECKS —— 不再寫死盧恩。

   每一派:
     cats   意義分類(組合技只看分類;顏色同時是卡片邊框色)
     cards  單牌:{ id, glyph, name, zh, cat, elem, fx, text }
     combos 組合:
              cards:['a','b']          指定哪幾張(可重複,例如易經的「乾陽 ×2 + 坤陰」)
              need:{ cat:'fire', n:2 } 同一分類任選 n 張(占星的「任意同星象 ×2」)
              ult:true                 三張的大招:要 50 能量,觸發子彈時間
     deck   牌庫(一局用的 22 張,可以重複)

   牌庫張數:老師定的是「以盧恩的 22 張為準,不夠的補到一樣」——
     · 塔羅:大阿爾克納剛好 22 張。
     · 易經:表上只有 8 張卦牌。組合要「同一張 ×2」,所以本來就要有重複:
             陽爻 3 張、陰爻 2 張(艮兌那一組反過來,因為大招要兌陰 ×2),
             再加 2 張新設計的「太極」→ 22 張。
     · 占星:表上的「火象卡(牡羊/獅子/射手)」拆成 12 張星座各一張,
             每張保留元素的效果、再加一點星座自己的個性;加上 10 顆行星 → 22 張。
============================================ */

/* ═════════ 大阿爾克納 ═════════ */
const ARC_TAROT_CATS = {
  t1: { name: '生命歷程 Ⅰ', color: 0xf2c85a },   // 0~V:起點與權柄
  t2: { name: '生命歷程 Ⅱ', color: 0xff8a7a },   // VI~XI:選擇與力量
  t3: { name: '生命歷程 Ⅲ', color: 0xa98cff },   // XII~XVI:犧牲與崩壞
  t4: { name: '生命歷程 Ⅳ', color: 0x7fd8ff }    // XVII~XXI:天體與完成
};

const ARC_TAROT = [
  { id: 'fool',       glyph: '0',     name: 'The Fool',        zh: '愚者',   cat: 't1', elem: 'none',  fx: 'tFool',
    text: '下一張牌不是最少段就是最多段' },
  { id: 'magician',   glyph: 'I',     name: 'The Magician',    zh: '魔術師', cat: 't1', elem: 'none',  fx: 'tMagician', dmg: 20,
    text: '自動三段:火、冰、雷三顆元素球依序射出(各 8 點),每顆各自擲 1~2 段,三顆都 2 段再補一顆雷球' },
  { id: 'priestess',  glyph: 'II',    name: 'High Priestess',  zh: '女祭司', cat: 't1', elem: 'none',  fx: 'tPriestess',
    text: '接下來 3 次出牌,最低段數 +1' },
  { id: 'empress',    glyph: 'III',   name: 'The Empress',     zh: '皇后',   cat: 't1', elem: 'holy',  fx: 'tEmpress',
    text: '種下一株向日葵,掉落補 8 血的小愛心' },
  { id: 'emperor',    glyph: 'IV',    name: 'The Emperor',     zh: '皇帝',   cat: 't1', elem: 'phys',  fx: 'tEmperor', dmg: 22,
    text: '皇帝躍向前方 2.4 格砸下:22 點並把周圍的怪震開' },
  { id: 'hierophant', glyph: 'V',     name: 'The Hierophant',  zh: '教皇',   cat: 't1', elem: 'holy',  fx: 'tHierophant',
    text: '天降金光釘住目標暈 1.5 秒,金符燒完時炸開 12 點' },
  { id: 'lovers',     glyph: 'VI',    name: 'The Lovers',      zh: '戀人',   cat: 't2', elem: 'none',  fx: 'tLovers',
    text: '射出愛心 4 點讓怪倒戈 3 秒,打中後分成兩顆小愛心再魅惑兩隻' },
  { id: 'chariot',    glyph: 'VII',   name: 'The Chariot',     zh: '戰車',   cat: 't2', elem: 'phys',  fx: 'tChariot', dmg: 25,
    text: '化身戰車向前猛衝,碾壓 25 點' },
  { id: 'justice',    glyph: 'VIII',  name: 'Justice',         zh: '正義',   cat: 't2', elem: 'holy',  fx: 'tJustice',
    text: '往前打出一道正義光束,把上次受到的傷害 ×1.5 還給整排的怪(至少 10 點)' },
  { id: 'hermit',     glyph: 'IX',    name: 'The Hermit',      zh: '隱士',   cat: 't2', elem: 'none',  fx: 'tHermit',
    text: '隱身 2 秒,小怪失去目標' },
  { id: 'wheel',      glyph: 'X',     name: 'Wheel of Fortune',zh: '命運之輪',cat: 't2', elem: 'none', fx: 'tWheel',
    text: '接下來 2 張牌的段數都擲兩次取高的' },
  { id: 'strength',   glyph: 'XI',    name: 'Strength',        zh: '力量',   cat: 't2', elem: 'none',  fx: 'tStrength',
    text: '4 秒內出的牌,段數上限 +2' },
  { id: 'hanged',     glyph: 'XII',   name: 'The Hanged Man',  zh: '倒吊人', cat: 't3', elem: 'none',  fx: 'tHanged',
    text: '原地定住 1.5 秒,期間受到的傷害 -80%' },
  { id: 'death',      glyph: 'XIII',  name: 'Death',           zh: '死神',   cat: 't3', elem: 'dark',  fx: 'tDeath', dmg: 40,
    text: '鐮刀橫掃 40 點,斬殺生命低於 15% 的小怪' },
  { id: 'temperance', glyph: 'XIV',   name: 'Temperance',      zh: '節制',   cat: 't3', elem: 'holy',  fx: 'tTemperance',
    text: '把身上的護盾全部轉成生命' },
  { id: 'devil',      glyph: 'XV',    name: 'The Devil',       zh: '惡魔',   cat: 't3', elem: 'dark',  fx: 'tDevil',
    text: '惡魔鎖鏈連住前方 1 秒,每 0.25 秒吸 4 點血;之後 3 秒受到的傷害 +30%' },
  { id: 'tower',      glyph: 'XVI',   name: 'The Tower',       zh: '塔',     cat: 't3', elem: 'thunder', fx: 'tTower',
    text: '自己受 5 點傷,全場每隻怪腳下先出雷圈,由近到遠一道一道劈下 30 點雷擊' },
  { id: 'star',       glyph: 'XVII',  name: 'The Star',        zh: '星星',   cat: 't4', elem: 'holy',  fx: 'tStar', dmg: 28,
    text: '流星砸向目標區域,28 點範圍傷害(2~5 段);擲到 5 段再落一顆大流星' },
  { id: 'moon',       glyph: 'XVIII', name: 'The Moon',        zh: '月亮',   cat: 't4', elem: 'dark',  fx: 'tMoon',
    text: '月光迷霧:全場怪物命中率 -50%,4 秒' },
  { id: 'sun',        glyph: 'XIX',   name: 'The Sun',         zh: '太陽',   cat: 't4', elem: 'fire',  fx: 'tSun',
    text: '日光束燒灼直線上的敵人,每 0.5 秒 8 點,2.5 秒' },
  { id: 'judgement',  glyph: 'XX',    name: 'Judgement',       zh: '審判',   cat: 't4', elem: 'holy',  fx: 'tJudgement',
    text: '削去全場血最多的怪目前生命的 15%(Boss 減半)' },
  { id: 'world',      glyph: 'XXI',   name: 'The World',       zh: '世界',   cat: 't4', elem: 'none',  fx: 'tWorld',
    text: '時間停止 1.5 秒,怪物與子彈完全靜止' }
];

const ARC_TAROT_COMBOS = [
  { id: 'tScepter',  name: '帝國權杖',         cards: ['emperor', 'magician'],            fx: 'tcScepter',
    text: '自動二段:權杖震地 15 點,再推出一圈隨機元素波 30 點並擊退' },
  { id: 'tGarden',   name: '皇家溫室',         cards: ['empress', 'hierophant'],          fx: 'tcGarden',
    text: '周圍定身 2 秒,長出 3 顆小愛心共補 24 血' },
  { id: 'tGenesis',  name: '愚者創世物語',     cards: ['fool', 'magician', 'priestess'],  fx: 'tcGenesis', ult: true,
    text: '6 秒內打出的牌都是最多段,移速 +20%' },
  { id: 'tRevelation', name: '天真的啟示',     cards: ['fool', 'priestess'],              fx: 'tcRevelation',
    text: '向前瞬移 4 格、移速 +30% 3 秒;接下來 3 次技能的彈幕穿透' },
  { id: 'tCrown',    name: '三位一體‧聖王加冕', cards: ['empress', 'emperor', 'hierophant'], fx: 'tcCrown', ult: true,
    text: '自動三段:加冕護盾 30 並聖光 30 點 → 聖光爆發 60 點定身 2 秒 → 落下兩顆愛心' },
  { id: 'tIron',     name: '鋼鐵戰車',         cards: ['chariot', 'strength'],            fx: 'tcIron',
    text: '霸體穿身衝過一整排 60 點,衝過後身後再碾一次 20 點' },
  { id: 'tHidden',   name: '隱密之輪',         cards: ['hermit', 'wheel'],                fx: 'tcHidden',
    text: '隱身 2 秒,結束後下一招必定最多段' },
  { id: 'tVow',      name: '愛的誓約',         cards: ['lovers', 'justice'],              fx: 'tcVow',
    text: '前方扇形 30 點,打中的小怪互相攻擊 3 秒' },
  { id: 'tReverse',  name: '命運逆轉‧王者之輪', cards: ['hermit', 'wheel', 'strength'],   fx: 'tcReverse', ult: true,
    text: '隱身 2 秒、下一招必定最多段;周圍 60 點,6 秒內攻擊力 +60%' },
  { id: 'tKarma',    name: '審判日的因果報應', cards: ['justice', 'lovers', 'chariot'],   fx: 'tcKarma', ult: true,
    text: '天秤蓄力 0.5 秒後落下審判:周圍 6 格 120 點;之後 5 秒受到的傷害 300% 反彈' },
  { id: 'tReaper',   name: '靈魂死神',         cards: ['death', 'devil'],                 fx: 'tcReaper',
    text: '死神鐮刀飛出去再繞回手上,去回各 25 點;打死怪回 20 血' },
  { id: 'tBalance',  name: '節制天平之塔',     cards: ['temperance', 'tower'],            fx: 'tcBalance',
    text: '得 10 護盾,周圍 60 點雷擊' },
  { id: 'tGallows',  name: '倒懸之鐮',         cards: ['hanged', 'death'],                fx: 'tcGallows',
    text: '自動二段:先倒吊定住周圍 0.8 秒(20 點),再十字鐮刀環掃 40 點,血少於 20% 直接斬殺' },
  { id: 'tBabel',    name: '巴別塔之大崩壞',   cards: ['hanged', 'devil', 'tower'],       fx: 'tcBabel', ult: true,
    text: '無敵 2 秒,全場 150 點暗黑地獄火' },
  { id: 'tEclipse',  name: '日月交輝',         cards: ['moon', 'sun'],                    fx: 'tcEclipse',
    text: '日蝕火霧:每 0.5 秒 15 點火傷 4 秒,怪物命中率 -50%' },
  { id: 'tStarJudge',name: '星光審判',         cards: ['star', 'judgement'],              fx: 'tcStarJudge',
    text: '巨型流星 85 點,另削血最多的怪 10% 最大生命' },
  { id: 'tSupernova',name: '宇宙超新星大爆炸', cards: ['star', 'sun', 'world'],           fx: 'tcSupernova', ult: true,
    text: '時間停止 1.5 秒,結束瞬間全場 250 點並清除子彈' },
  { id: 'tDoom',     name: '末日審判‧月蝕',   cards: ['moon', 'judgement', 'world'],     fx: 'tcDoom', ult: true,
    text: '時停 1.5 秒,全場打上月蝕印記;時間一動一起引爆:扣 30% 血(王 15%)再 60 點' }
];

/* ═════════ 易經卜卦 ═════════ */
const ARC_ICHING_CATS = {
  qk: { name: '乾天坤地', color: 0xf0d27a },
  lk: { name: '離火坎水', color: 0xff8a5a },
  zx: { name: '震雷巽風', color: 0x9fd0ff },
  gd: { name: '艮山兌澤', color: 0x9fe08a },
  tj: { name: '太極',     color: 0xe8e8f0 }
};

const ARC_ICHING = [
  { id: 'qian', glyph: '☰', name: '乾・天', zh: '陽爻', cat: 'qk', elem: 'phys',    fx: 'iQian', dmg: 20,
    text: '天罡八卦掌:自動三連掌 8、8、12 點,第三掌把怪推開 2 格;打到的怪身上是 3 陽 0 陰時第三掌 ×2' },
  { id: 'kun',  glyph: '☷', name: '坤・地', zh: '陰爻', cat: 'qk', elem: 'phys',    fx: 'iKun',
    text: '前方隆起一道 3.6 格長的黃土牆 4 秒,擋下飛過來的子彈,碰到牆的怪記一陰;牆還在時有卦象爆炸,牆這裡再爆一圈(一半傷害)' },
  { id: 'li',   glyph: '☲', name: '離・火', zh: '陽爻', cat: 'lk', elem: 'fire',    fx: 'iLi', dmg: 24,
    text: '地面噴出沖天火柱,24 點火傷' },
  { id: 'kan',  glyph: '☵', name: '坎・水', zh: '陰爻', cat: 'lk', elem: 'water',   fx: 'iKan', dmg: 12,
    text: '高壓水鞭 12 點,擊退 3 格;打到的怪身上每有 1 陰 +4 點' },
  { id: 'zhen', glyph: '☳', name: '震・雷', zh: '陽爻', cat: 'zx', elem: 'thunder', fx: 'iZhen', dmg: 18,
    text: '化成閃電穿過一排怪衝 4 格,沿路 18 點;衝完每隻再落雷 8 點,並立刻引爆牠們身上的卦象' },
  { id: 'xun',  glyph: '☴', name: '巽・風', zh: '陰爻', cat: 'zx', elem: 'wind',    fx: 'iXun',
    text: '小旋風在身邊 1.8 格外繞轉 3 秒,彈開飛過來的子彈,掃到的怪記一陰並推開;旋風期間所有怪的卦象倒數停住' },
  { id: 'gen',  glyph: '☶', name: '艮・山', zh: '陽爻', cat: 'gd', elem: 'phys',    fx: 'iGen',
    text: '重力石:區域內怪物移速 -80%,2.5 秒,被壓住的怪記一陽' },
  { id: 'dui',  glyph: '☱', name: '兌・澤', zh: '陰爻', cat: 'gd', elem: 'poison',  fx: 'iDui',
    text: '埋下毒囊(6 秒),怪一踩就破成毒沼,每秒 6 點 4 秒' },
  { id: 'taiji',glyph: '☯︎', name: '太極', zh: '陰陽', cat: 'tj', elem: 'holy', fx: 'iTaiji',
    text: '陰陽調和:回 6 血、得 6 護盾,身邊 3 格內的怪各記一陰一陽' }
];

const ARC_ICHING_COMBOS = [
  { id: 'iSplit',   name: '天崩地裂',           cards: ['qian', 'kun'],          fx: 'icSplit',
    text: '巨石砸出 20 點,撞上或飛到盡頭裂成 5 塊碎石,各 8 點' },
  { id: 'iShift',   name: '宇宙混沌‧乾坤挪移', cards: ['qian', 'qian', 'kun'],  fx: 'icShift', ult: true,
    text: '巨型太極圖把 8 格內的怪吸到中心,95 點重擊' },
  { id: 'iSteam',   name: '蒸汽大爆炸',         cards: ['li', 'kan'],            fx: 'icSteam',
    text: '35 點水火爆炸,留下每秒 5 點燙傷 3 秒' },
  { id: 'iDual',    name: '水火既濟‧冰火兩重天', cards: ['li', 'li', 'kan'],      fx: 'icDual', ult: true,
    text: '二段:先降冰雹 40 點並緩速,接著地火燒 3.5 秒,每 0.5 秒 16 點' },
  { id: 'iRush',    name: '風馳電掣',           cards: ['zhen', 'xun'],          fx: 'icRush',
    text: '雷風突進距離加倍,40 點' },
  { id: 'iThunder', name: '九天玄雷巨捲風',     cards: ['zhen', 'zhen', 'xun'],  fx: 'icThunder', ult: true,
    text: '通天龍捲風把怪捲起,每秒 30 點雷擊 3.5 秒' },
  { id: 'iGravity', name: '重力毒殺',           cards: ['gen', 'dui'],           fx: 'icGravity',
    text: '移速 -80%,毒傷提高到每秒 16 點 4 秒' },
  { id: 'iSwamp',   name: '澤山咸‧大地萬劫陣', cards: ['gen', 'dui', 'dui'],    fx: 'icSwamp', ult: true,
    text: '全場化為毒泥潭,140 點並定身 4 秒' },
  { id: 'iTwo',     name: '兩儀',               cards: ['taiji', 'taiji'],       fx: 'icTwo',
    text: '黑白雙魚繞身 5 秒,怪一靠近就游過去撞,每次 10 點並推開' },
  /* 不同組的兩卦疊成六十四卦裡的重卦(v2.9.6 補齊 11 個組合技、7 個大招) */
  { id: 'iDayou',   name: '火天大有',           cards: ['qian', 'li'],           fx: 'icDayou',
    text: '天火從天降下,鎖定處 3 格 40 點火傷並擊退' },
  { id: 'iShi',     name: '地水師',             cards: ['kun', 'kan'],           fx: 'icShi',
    text: '二段:先立 60 血土盾 4 秒,隔一拍盾後甩出 3 道水鞭各 14 點並擊退' },
  { id: 'iFeng',    name: '雷火豐',             cards: ['zhen', 'li'],           fx: 'icFeng',
    text: '雷火突進 4.5 格沿路 24 點,留下 2 秒火路每 0.5 秒 5 點' },
  { id: 'iJing',    name: '水風井',             cards: ['xun', 'kan'],           fx: 'icJing',
    text: '水井湧動 4 秒:彈開子彈,每秒從身邊推出一圈水波擴到 3.4 格,經過的怪 6 點並推開' },
  { id: 'iDaxu',    name: '山天大畜',           cards: ['gen', 'qian'],          fx: 'icDaxu',
    text: '躍到鎖定處砸下 30 點,落點留 3 秒重力場讓怪移速 -80%' },
  { id: 'iDaguo',   name: '澤風大過',           cards: ['dui', 'xun'],           fx: 'icDaguo',
    text: '毒旋風往前推進 3 秒,每 0.5 秒 6 點毒傷,把怪捲在一起' },
  { id: 'iLiangyi', name: '無極生太極‧兩儀陣', cards: ['taiji', 'qian', 'kun'], fx: 'icLiangyi', ult: true,
    text: '腳下太極陣:先 40 點,之後 6 秒陣內的怪每秒 15 點,站在陣裡每秒回 3 血' },
  { id: 'iTaishan', name: '重艮‧泰山壓頂',     cards: ['gen', 'gen', 'kun'],    fx: 'icTaishan', ult: true,
    text: '巨山從天砸下,鎖定處 4 格 120 點並暈眩 2 秒' },
  { id: 'iFengyu',  name: '重巽‧風雨大作',     cards: ['xun', 'xun', 'kan'],    fx: 'icFengyu', ult: true,
    text: '全場暴風雨 5 秒:每秒 14 點水傷、潮濕、減速 40%;身邊旋風彈開子彈' }
];

/* 陽 3 陰 2;艮兌那一組是陽 2 陰 3(大招要兌陰 ×2);太極 2 → 22 張 */
const ARC_ICHING_DECK = [
  'qian', 'qian', 'qian', 'kun', 'kun',
  'li', 'li', 'li', 'kan', 'kan',
  'zhen', 'zhen', 'zhen', 'xun', 'xun',
  'gen', 'gen', 'dui', 'dui', 'dui',
  'taiji', 'taiji'
];

/* ═════════ 西洋占星 ═════════
   符號後面加 ︎:要求「文字樣式」,不然有些電腦會畫成彩色 emoji */
const ARC_ASTRO_CATS = {
  fire:   { name: '火象', color: 0xff7a4a },
  water:  { name: '水象', color: 0x6ab8ff },
  air:    { name: '風象', color: 0xb8f0d0 },
  earth:  { name: '土象', color: 0xd8b070 },
  planet: { name: '行星', color: 0xd0a8ff }
};

const ARC_ASTRO = [
  /* 火象:地上留下火海(每秒 8 點,3 秒) */
  { id: 'aries',  glyph: '♈︎', name: 'Aries',       zh: '牡羊', cat: 'fire', elem: 'fire', fx: 'aFire', sign: 'aries',
    text: '火焰羊角衝撞:前方爆炸 10 點並把怪撞退,留下火海每秒 8 點 3 秒' },
  { id: 'leo',    glyph: '♌︎', name: 'Leo',         zh: '獅子', cat: 'fire', elem: 'fire', fx: 'aFire', sign: 'leo',
    text: '獅鬃火環:熱度額外 +15;身邊爆出火環推開貼身的怪,腳下大片火海每秒 8 點 3 秒' },
  { id: 'sagittarius', glyph: '♐︎', name: 'Sagittarius', zh: '射手', cat: 'fire', elem: 'fire', fx: 'aFire', sign: 'sagittarius',
    text: '火焰神箭:射出 10 點追蹤火箭,遠處落下火雨,火海每秒 8 點 3 秒' },
  /* 水象:潮濕,火與雷傷害 +30%(5 秒) */
  { id: 'cancer', glyph: '♋︎', name: 'Cancer',      zh: '巨蟹', cat: 'water', elem: 'water', fx: 'aWater', sign: 'cancer',
    text: '蟹殼水盾:周圍怪物潮濕(受火、雷傷 +30%)5 秒,自己得 4 護盾' },
  { id: 'scorpio',glyph: '♏︎', name: 'Scorpio',     zh: '天蠍', cat: 'water', elem: 'water', fx: 'aWater', sign: 'scorpio',
    text: '毒針自動三連刺:一刺一隻(怪不夠就回頭刺),每刺潮濕 5 秒並中毒每秒 4 點 3 秒,第三刺多 8 點' },
  { id: 'pisces', glyph: '♓︎', name: 'Pisces',      zh: '雙魚', cat: 'water', elem: 'water', fx: 'aWater', sign: 'pisces',
    text: '雙魚迴游:兩條水魚繞身游開,周圍怪物潮濕 5 秒,自己回 4 血' },
  /* 風象:順風,移速 +25%(4 秒) */
  { id: 'gemini', glyph: '♊︎', name: 'Gemini',      zh: '雙子', cat: 'air', elem: 'wind', fx: 'aAir', sign: 'gemini',
    text: '星影分身:移速 +25% 4 秒,原地留下一個分身吸引怪物' },
  { id: 'libra',  glyph: '♎︎', name: 'Libra',       zh: '天秤', cat: 'air', elem: 'wind', fx: 'aAir', sign: 'libra',
    text: '天秤平衡:4 秒內熱度不會下降;移速 +25% 4 秒,兩邊秤盤化成 5 護盾' },
  { id: 'aquarius', glyph: '♒︎', name: 'Aquarius',  zh: '水瓶', cat: 'air', elem: 'wind', fx: 'aAir', sign: 'aquarius',
    text: '水瓶傾注:倒掉一半熱度,倒出一圈水風推開周圍怪物(每倒 10 點熱度多 6 點);移速 +25% 4 秒並解除減速' },
  /* 土象:石化地面,10 點、20% 暈眩 1 秒 */
  { id: 'taurus', glyph: '♉︎', name: 'Taurus',      zh: '金牛', cat: 'earth', elem: 'phys', fx: 'aEarth', sign: 'taurus',
    text: '蠻牛蓄力 0.5 秒後踏地:2.6 格 24 點必暈 0.6 秒,地面石化 3 秒每秒 10 點,35% 暈眩' },
  { id: 'virgo',  glyph: '♍︎', name: 'Virgo',       zh: '處女', cat: 'earth', elem: 'phys', fx: 'aEarth', sign: 'virgo',
    text: '豐收晶田:前方長出金色晶石 3 秒,每秒 10 點,20% 暈眩;回 4 血' },
  { id: 'capricorn', glyph: '♑︎', name: 'Capricorn', zh: '摩羯', cat: 'earth', elem: 'phys', fx: 'aEarth', sign: 'capricorn',
    text: '山羊石角陷阱(6 秒):怪踩到才破土 22 點暈 0.6 秒,再石化 3 秒每秒 10 點;Armor +2 4 秒' },
  /* 行星 */
  { id: 'pSun',     glyph: '☉︎', name: 'Sun',     zh: '太陽',   cat: 'planet', elem: 'fire',    fx: 'pSun',     dmg: 26,
    text: '巨大追蹤小太陽,26 點火傷,熱度越高越大越痛;熱度 70 以上放出,5 秒內追加攻擊變成會炸開的火球' },
  { id: 'pMoon',    glyph: '☽︎', name: 'Moon',    zh: '月亮',   cat: 'planet', elem: 'dark',    fx: 'pMoon',    dmg: 16,
    text: '月刃在怪物之間彈跳 3 次,每次 16 點' },
  { id: 'pMercury', glyph: '☿︎', name: 'Mercury', zh: '水星',   cat: 'planet', elem: 'ice',     fx: 'pMercury',
    text: '向前閃現 3 格,原地冰晶爆裂 12 點並減速' },
  { id: 'pVenus',   glyph: '♀︎', name: 'Venus',   zh: '金星',   cat: 'planet', elem: 'holy',    fx: 'pVenus',   dmg: 10,
    text: '愛心射線 10 點,命中的怪攻擊力 -20% 4 秒' },
  { id: 'pMars',    glyph: '♂︎', name: 'Mars',    zh: '火星',   cat: 'planet', elem: 'fire',    fx: 'pMars',
    text: '連發 5 枚微型火箭,每枚 6 點;熱度每 20 點多 1 枚' },
  { id: 'pJupiter', glyph: '♃︎', name: 'Jupiter', zh: '木星',   cat: 'planet', elem: 'none',    fx: 'pJupiter',
    text: '巨大化 4 秒:得 40 臨時護盾、Armor +3;期間熱度滿了放完超新星不會歸零' },
  { id: 'pSaturn',  glyph: '♄︎', name: 'Saturn',  zh: '土星',   cat: 'planet', elem: 'phys',    fx: 'pSaturn',
    text: '隕石星環從外往內收緊,繞身 4 秒,每顆撞擊 14 點並推開' },
  { id: 'pUranus',  glyph: '♅︎', name: 'Uranus',  zh: '天王星', cat: 'planet', elem: 'dark',    fx: 'pUranus',
    text: '前方微型黑洞,把 4 格內小怪吸過來 2 秒' },
  { id: 'pNeptune', glyph: '♆︎', name: 'Neptune', zh: '海王星', cat: 'planet', elem: 'water',   fx: 'pNeptune', dmg: 15,
    text: '巨浪 15 點,把前方怪物推開 4 格' },
  { id: 'pPluto',   glyph: '♇︎', name: 'Pluto',   zh: '冥王星', cat: 'planet', elem: 'dark',    fx: 'pPluto',   dmg: 20,
    text: '死光 20 點並留下冥王印,1.5 秒後引爆 20 點;目標 2 秒內死亡會屍爆 40 點' }
];

const ARC_ASTRO_COMBOS = [
  /* 同星象 ×2:共鳴(地形範圍 ×2、持續 6~8 秒);×3:星河結界(大招) */
  { id: 'aResFire',   name: '星象共鳴・火', need: { cat: 'fire',  n: 2 }, fx: 'acRes', el: 'fire',
    text: '火海範圍 ×2、持續 7 秒' },
  { id: 'aResWater',  name: '星象共鳴・水', need: { cat: 'water', n: 2 }, fx: 'acRes', el: 'water',
    text: '全場怪物潮濕 8 秒,並減速 30%' },
  { id: 'aResAir',    name: '星象共鳴・風', need: { cat: 'air',   n: 2 }, fx: 'acRes', el: 'air',
    text: '移速 +25% 8 秒,每秒推開周圍怪物' },
  { id: 'aResEarth',  name: '星象共鳴・土', need: { cat: 'earth', n: 2 }, fx: 'acRes', el: 'earth',
    text: '石化地面範圍 ×2、持續 6 秒' },
  { id: 'aRealmFire', name: '星河結界・熔岩煉獄', need: { cat: 'fire',  n: 3 }, fx: 'acRealm', el: 'fire',  ult: true,
    text: '全場每秒 15 點火傷 5 秒,火柱四處噴發' },
  { id: 'aRealmWater',name: '星河結界・深海漩渦', need: { cat: 'water', n: 3 }, fx: 'acRealm', el: 'water', ult: true,
    text: '全場每秒 15 點水傷 5 秒,潮濕並減速 50%' },
  { id: 'aRealmAir',  name: '星河結界・天穹風暴', need: { cat: 'air',   n: 3 }, fx: 'acRealm', el: 'air',   ult: true,
    text: '全場每秒 15 點風傷 5 秒,雷電隨機劈落' },
  { id: 'aRealmEarth',name: '星河結界・大地震怒', need: { cat: 'earth', n: 3 }, fx: 'acRealm', el: 'earth', ult: true,
    text: '全場每秒 15 點 5 秒,每次 30% 暈眩' },
  /* 行星 */
  { id: 'aSunMoon',   name: '日月同輝',     cards: ['pSun', 'pMoon'],       fx: 'acSunMoon',
    text: '太陽輪貫穿出去 65 點,在盡頭翻成月輪飛回來再打 30 點' },
  { id: 'aNova',      name: '重力超新星',   cards: ['pUranus', 'pMars'],    fx: 'acNova',
    text: '二段:黑洞聚怪 1.4 秒、火箭轉向飛進去,接著炸成超新星 80 點並把怪震開' },
  { id: 'aTide',      name: '潮汐死光破',   cards: ['pNeptune', 'pPluto'],  fx: 'acTide',
    text: '二段:巨浪 55 點推開怪,浪頭一停冥王死光連鎖 4 個目標各 20 點' },
  { id: 'aVenusMars', name: '金火相會',     cards: ['pVenus', 'pMars'],     fx: 'acVenusMars',
    text: '8 枚愛心火箭追蹤各 9 點,命中的怪攻擊力 -20% 4 秒' },
  { id: 'aGreatConj', name: '木土大合相',   cards: ['pJupiter', 'pSaturn'], fx: 'acGreatConj',
    text: '巨大化 5 秒:30 護盾、Armor +3,6 顆隕石分內外兩圈反方向繞身,各 16 點並推開' },
  /* 行星和它守護的星座 */
  { id: 'aMercGemini',name: '水星入雙子',   cards: ['pMercury', 'gemini'],  fx: 'acMercGemini',
    text: '向前閃現 4 格,原地留下 2 個分身 3 秒,冰晶爆裂 20 點並減速' },
  { id: 'aPlutoScorp',name: '冥王入天蠍',   cards: ['pPluto', 'scorpio'],   fx: 'acPlutoScorp',
    text: '前方 3 道死光各 24 點並疊 3 層中毒;2 秒內死亡會屍爆' },
  { id: 'aSunThrone', name: '烈日王座‧太陽歸位', cards: ['pSun', 'leo', 'aries'], fx: 'acSunThrone', ult: true,
    text: '太陽歸位:全場 100 點火傷,之後腳下大火海 5 秒每秒 12 點' },
  { id: 'aMoonTide',  name: '滿月潮汐‧月神降臨', cards: ['pMoon', 'cancer', 'taurus'], fx: 'acMoonTide', ult: true,
    text: '全場潮濕並減速 50% 5 秒,月刃彈跳 10 次各 28 點;自己回 20 血' },
  { id: 'aNine',      name: '九星連珠‧黃道天罰', need: { cat: 'planet', n: 3 }, fx: 'acNine', ult: true,
    text: '任意 3 顆行星:黃道射線每 0.5 秒 45 點真實傷害 3 秒' }
];

/* ═════════ 三派專用遺物(表三的子集,code 對回原表) ═════════ */
ARC_RELICS.push(
  /* 大阿爾克納 */
  { id: 'wandMagi',   code: '大阿爾_FIX_2',  pool: 'tarot', rarity: 2, icon: '🪄', name: '魔術師的萬用權杖',
    text: '每次施放塔羅技能,多一枚隨機元素魔彈 12 點' },
  { id: 'vowSeal',    code: '大阿爾_FIX_6',  pool: 'tarot', rarity: 2, icon: '📿', name: '教皇的誓約徽記',
    text: '施放組合技後 3 秒內,第一次受到的傷害減半' },
  { id: 'lionFang',   code: '大阿爾_FIX_9',  pool: 'tarot', rarity: 2, icon: '🦁', name: '力量的獅牙',
    text: '擲出最多段數時,下一招爆擊率 +15%' },
  { id: 'scales',     code: '大阿爾_FIX_12', pool: 'tarot', rarity: 4, icon: '⚖️', name: '正義的天秤',
    text: '擲出最少段數時,這一招每一段傷害 +70%' },
  { id: 'towerStone', code: '大阿爾_FIX_17', pool: 'tarot', rarity: 3, icon: '🗼', name: '高塔的裂縫石',
    text: '護盾被打破時噴出 6 枚碎石各 8 點(8 秒一次)' },
  { id: 'moonMask',   code: '大阿爾_FIX_19', pool: 'tarot', rarity: 2, icon: '🌙', name: '月亮的幻象面具',
    text: '每 12 秒生成一個幻影吸引怪物 2 秒' },
  { id: 'empressRod', code: '大阿爾_UP_1',   pool: 'tarot', up: true, icon: '👑', name: '女皇的豐盛權杖',
    lv: { p: [0.05, 0.08, 0.12] }, text: l => `塔羅技能命中時 ${Math.round(l.p * 100)}% 回 1 血(滿血轉護盾)` },
  { id: 'foolTop',    code: '大阿爾_UP_5',   pool: 'tarot', up: true, icon: '🪀', name: '愚者的顛倒陀螺',
    lv: { n: [2, 4, 4], dmg: [5, 7, 9] }, text: l => `${l.n} 顆陀螺繞身,怪一靠近就彈出去撞,撞完再隨機彈向另一隻(最多兩次),每下 ${l.dmg} 點並推開` },
  { id: 'reaperCloak',code: '大阿爾_UP_7',   pool: 'tarot', up: true, icon: '🧥', name: '死神的破舊斗篷',
    lv: { hp: [0.2, 0.25, 0.3], dmg: [15, 20, 25] }, text: l => `命中生命低於 ${Math.round(l.hp * 100)}% 的小怪追加 ${l.dmg} 點` },
  { id: 'judgeScale', code: '大阿爾_UP_10',  pool: 'tarot', up: true, icon: '🔆', name: '審判的黃金天平',
    lv: { need: [4, 3, 2], dmg: [25, 35, 50] }, text: l => `同一隻怪被命中 ${l.need} 次後降下審判光束 ${l.dmg} 點` },
  /* 易經卜卦 */
  { id: 'fishPair',   code: '易經卜_FIX_1',  pool: 'iching', rarity: 2, icon: '🐟', name: '太極兩儀吸血魚',
    text: '命中時 3% 生成黑白游魚,游回來回 1 血' },
  { id: 'yinYangJade',code: '易經卜_FIX_2',  pool: 'iching', rarity: 2, icon: '☯', name: '陰陽魚玉佩',
    text: '同一隻怪先後被火、水打中,爆出 18 點陰陽爆點' },
  { id: 'thunderWood',code: '易經卜_FIX_5',  pool: 'iching', rarity: 2, icon: '🪵', name: '震卦雷木',
    text: '一次技能命中 3 隻以上,追加一道 16 點雷擊' },
  { id: 'mountSeal',  code: '易經卜_FIX_9',  pool: 'iching', rarity: 1, icon: '⛰️', name: '艮卦鎮山印',
    text: '站在自己的陣法(地形)裡時 Armor +4' },
  { id: 'wuji',       code: '易經卜_FIX_20', pool: 'iching', rarity: 3, icon: '🔮', name: '無極歸元珠',
    text: '成卦(3 陽 3 陰)時回 10 能量' },
  { id: 'cuplots',    code: '易經卜_FIX_13', pool: 'iching', rarity: 2, icon: '🥢', name: '文王筊杯',
    text: '每層第一次組合技,隨機追加一道火柱或水刃' },
  { id: 'liCore',     code: '易經卜_UP_6',   pool: 'iching', up: true, icon: '🔥', name: '離火內丹',
    lv: { dur: [2, 3, 4], dmg: [5, 7, 9] }, text: l => `火柱結束留下 ${l.dur} 秒餘燼,每 0.5 秒 ${l.dmg} 點` },
  { id: 'zhenWhisk',  code: '易經卜_UP_8',   pool: 'iching', up: true, peak: 4, icon: '🪶', name: '震雷拂塵',
    lv: { p: [0.15, 0.25, 0.4], n: [2, 3, 5], dmg: [8, 10, 16] }, text: l => `命中時 ${Math.round(l.p * 100)}% 連鎖雷電跳 ${l.n} 次各 ${l.dmg} 點` },
  { id: 'xunFan',     code: '易經卜_UP_9',   pool: 'iching', up: true, icon: '🪭', name: '巽風羽扇',
    lv: { k: [0.2, 0.3, 0.4] }, text: l => `陣法(地形)會把小怪以 ${Math.round(l.k * 100)}% 強度拉向中心` },
  { id: 'kunStele',   code: '易經卜_UP_5',   pool: 'iching', up: true, icon: '🗿', name: '坤地石碑',
    lv: { n: [1, 2, 2], dmg: [8, 10, 14] }, text: l => `陣法(地形)內每秒升起 ${l.n} 根石刺各 ${l.dmg} 點` },
  /* 西洋占星 */
  { id: 'marsBadge',  code: '西洋占_FIX_1',  pool: 'astro', rarity: 1, icon: '🔴', name: '火星赤紅徽章',
    text: '火星火箭命中時多炸一圈 4 點' },
  { id: 'venusMirror',code: '西洋占_FIX_2',  pool: 'astro', rarity: 1, icon: '💗', name: '金星晨昏鏡',
    text: '占星技能命中時 7% 得 3 護盾' },
  { id: 'plutoGem',   code: '西洋占_FIX_8',  pool: 'astro', rarity: 2, icon: '🟣', name: '冥王星冥火晶',
    text: '占星技能擊殺時射出冥火追蹤彈 16 點' },
  { id: 'twinStar',   code: '西洋占_FIX_12', pool: 'astro', rarity: 4, icon: '✨', name: '雙子座鏡像星',
    text: '單發技能施放後,從背後再射一枚 70% 傷害的鏡像彈' },
  { id: 'crabShell',  code: '西洋占_FIX_13', pool: 'astro', rarity: 3, icon: '🦀', name: '巨蟹座月殼',
    text: '護盾歸零時生成月殼:立刻 15 護盾(15 秒一次)' },
  { id: 'cometBow',   code: '西洋占_FIX_17', pool: 'astro', rarity: 3, icon: '☄️', name: '射手座彗星弓',
    text: '追加攻擊會穿透,再打到後面 1 隻' },
  { id: 'gravCore',   code: '西洋占_UP_1',   pool: 'astro', up: true, icon: '🌀', name: '星體引力核心',
    lv: { r: [1.5, 2, 2.5] }, text: l => `占星技能命中時把 ${l.r} 公尺內小怪吸過來` },
  { id: 'zodiacMap',  code: '西洋占_UP_2',   pool: 'astro', up: true, icon: '🗺️', name: '黃道守護星圖',
    lv: { need: [3, 3, 2], sh: [8, 12, 16] }, text: l => `每施法 ${l.need} 次得 ${l.sh} 護盾` },
  { id: 'saturnShard',code: '西洋占_UP_7',   pool: 'astro', up: true, icon: '🪐', name: '土星的隕石碎片',
    lv: { p: [0.1, 0.15, 0.2], dmg: [20, 28, 36] }, text: l => `命中時 ${Math.round(l.p * 100)}% 追加隕石 ${l.dmg} 點` },
  { id: 'lionMane',   code: '西洋占_UP_6',   pool: 'astro', up: true, icon: '🌞', name: '獅子座的曜日鬃毛',
    lv: { n: [3, 4, 5], dmg: [8, 10, 12] }, text: l => `施放組合技後 ${l.n} 枚日冕火球從外往內收、繞身 5 秒,各 ${l.dmg} 點並推開` }
);

/* ═════════ 四派收在一起 ═════════ */
const ARC_DECKS = {
  rune:   { cats: ARC_RUNE_CATS,   cards: ARC_RUNES,  combos: ARC_RUNE_COMBOS,   title: '盧恩組合表',
            hint: '同一類的 2 張是組合技,3 張是大招。盧恩是擊破派:削韌最多(打到弱點 3 倍),連小怪都有韌性條;打空會擊破,擊破中的怪每招再吃一次超擊破。' },
  tarot:  { cats: ARC_TAROT_CATS,  cards: ARC_TAROT,  combos: ARC_TAROT_COMBOS,  title: '塔羅組合表',
            hint: '指定的 2 張是組合技,3 張是大招。每一招隨機打好幾段(牌上寫著段數,組合技 3~5 段);爆擊會多打一段;連續 3 次最少段,或打出擊破,下一招必定最多段。' },
  iching: { cats: ARC_ICHING_CATS, cards: ARC_ICHING, combos: ARC_ICHING_COMBOS, title: '卦象組合表',
            hint: '同一組的陽爻 + 陰爻是組合技;不同組的兩卦也能疊成重卦(火天大有、地水師…);多疊一爻是大招。牌庫裡同一張卦會有好幾張。陰爻、陽爻記在打中的怪身上,每隻怪各算各的(同一招打同一隻只記一次):第一爻上身後 7 秒,在那隻怪身上依數量爆炸;湊滿三陰三陽立刻成卦、傷害兩倍;陽多是雷傷、陰多傷害小一點但會冰凍減速、一樣多兩種都有。怪死掉卦象就散掉。擊破那隻怪時牠的卦象倒數多 2 秒。',
            deck: ARC_ICHING_DECK },
  astro:  { cats: ARC_ASTRO_CATS,  cards: ARC_ASTRO,  combos: ARC_ASTRO_COMBOS,  title: '星盤組合表',
            hint: '同星象任選 2 張是共鳴、3 張是星河結界;行星有指定的配對,也能和自己守護的星座配對;任 3 顆行星是九星連珠。每一招讓熱度上升,熱度 40、70 以上分別多追加 1、2 道星光;滿 100 再引發超新星,之後冷卻 3 秒。打出擊破熱度 +15。' }
};

function arcDeck(school) { return ARC_DECKS[school] || ARC_DECKS.rune; }

/* 一局用的 22 張(有寫 deck 的照寫,沒寫的每張一張) */
function arcDeckList(school) {
  const d = arcDeck(school);
  return (d.deck || d.cards.map(c => c.id)).slice();
}

/* 選了這幾張(可重複) → 哪一個組合 */
function arcFindCombo(school, ids) {
  const d = arcDeck(school);
  const key = ids.slice().sort().join('+');
  return d.combos.find(c => {
    if (c.cards) return c.cards.slice().sort().join('+') === key;
    if (c.need) {
      if (ids.length !== c.need.n) return false;
      return ids.every(id => { const r = d.cards.find(x => x.id === id); return r && r.cat === c.need.cat; });
    }
    return false;
  }) || null;
}

/* 組合表上要怎麼寫「要哪幾張」 */
function arcComboLabel(school, c) {
  const d = arcDeck(school);
  if (c.need) return `任意${d.cats[c.need.cat].name} ×${c.need.n}`;
  return c.cards.map(id => (d.cards.find(r => r.id === id) || {}).glyph || id).join(' + ');
}
