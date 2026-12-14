/* ============================================
   守護獸資料:先分系列,選的時候先選系列再選物種(一次擺 44 隻太多)
   新增物種:assets/pets/ 放好四張圖(去背工具 tools/clean-pet.py)→ 這裡加一行 → STAGE_ICONS 加一行。
   prompt 與檔名:docs/守護獸生成prompt.md
============================================ */
const PET_SERIES = [
  { id: 'taiwan',  name: '台灣特有種', desc: '牠們都是台灣特有種,真實住在這座島上。' },
  { id: 'china',   name: '中國神話',   desc: '古書裡記載的神獸,守護四方、帶來好運。' },
  { id: 'greek',   name: '希臘神話',   desc: '希臘英雄故事裡的奇幻生物。' },
  { id: 'western', name: '歐美傳說',   desc: '歐洲和美洲流傳的神祕生物。' }
];

/* 遊戲大廳裡,同一個系列的守護獸拿到同一種開局加成。
   放在這裡(而不是 js/arcade/)是因為選守護獸的畫面要先讀得到 ——
   孩子選系列的時候就看得到「在秘儀地城裡有什麼加成」。
   四個系列各加一種不同的屬性,強度刻意拉平:沒有哪一系是「選錯了」。
   mod 的鍵對到 ARC_STATS(js/arcade/01-data.js)。 */
const PET_SERIES_GAME = {
  taiwan:  { game: '秘儀地城', name: '山林韌性', text: '生命上限 +15',       mod: { Max_HP: 15 } },
  china:   { game: '秘儀地城', name: '天機',     text: '預知接下來 2 張牌,每層可免費重洗手牌 1 次', mod: { Foresight: 2, Free_Reroll: 1 } },
  greek:   { game: '秘儀地城', name: '英雄之力', text: '所有傷害 +8%',       mod: { Base_Attack_Multiplier: 0.08 } },
  western: { game: '秘儀地城', name: '古老魔法', text: '爆擊率 +6%',         mod: { Crit_Rate: 0.06 } }
};

const PET_SPECIES = [
  { id: 'bear',     series: 'taiwan', name: '台灣黑熊',     icon: '🐻', desc: '胸前有 V 形白毛,森林之王' },
  { id: 'cat',      series: 'taiwan', name: '石虎',         icon: '🐱', desc: '夜行獵手,瀕危山林精靈' },
  { id: 'salmon',   series: 'taiwan', name: '櫻花鉤吻鮭',   icon: '🐟', desc: '冰河時期遺族,清流貴族' },
  { id: 'pheasant', series: 'taiwan', name: '帝雉',         icon: '🦃', desc: '霧中之鳥,千元紙鈔代言' },
  { id: 'magpie',   series: 'taiwan', name: '台灣藍鵲',     icon: '🐦', desc: '長尾國寶,團隊行動之鳥' },
  { id: 'pangolin', series: 'taiwan', name: '穿山甲',       icon: '🦔', desc: '鱗甲護身,夜晚的工程師' },
  { id: 'deer',     series: 'taiwan', name: '山羌',         icon: '🦌', desc: '小巧山林獸,叫聲如犬' },
  { id: 'macaque',  series: 'taiwan', name: '台灣獼猴',     icon: '🐵', desc: '群居靈長,聰穎山中靈' },
  { id: 'leopard',  series: 'taiwan', name: '台灣雲豹',     icon: '🐆', desc: '雲朵花紋,山林的隱者' },
  { id: 'serow',    series: 'taiwan', name: '台灣長鬃山羊', icon: '🐐', desc: '峭壁上的攀岩高手' },
  { id: 'spoonbill', series: 'taiwan', name: '黑面琵鷺',    icon: '🦢', desc: '湯匙嘴的冬季旅客' },
  { id: 'dolphin',  series: 'taiwan', name: '台灣白海豚',   icon: '🐬', desc: '粉紅色的海洋精靈' },

  { id: 'qilin',    series: 'china', name: '麒麟',   icon: '🦌', desc: '仁慈的瑞獸,帶來好運' },
  { id: 'fenghuang', series: 'china', name: '鳳凰',  icon: '🐦', desc: '百鳥之王,浴火重生' },
  { id: 'pixiu',    series: 'china', name: '貔貅',   icon: '🦁', desc: '只進不出的招財獸' },
  { id: 'ninetail', series: 'china', name: '九尾狐', icon: '🦊', desc: '九條尾巴的靈狐' },
  { id: 'baize',    series: 'china', name: '白澤',   icon: '🐐', desc: '通曉萬物的智慧神獸' },
  { id: 'xiezhi',   series: 'china', name: '獬豸',   icon: '🐏', desc: '明辨是非的獨角神獸' },
  { id: 'nian',     series: 'china', name: '年獸',   icon: '🏮', desc: '最怕紅色和鞭炮' },
  { id: 'xuanwu',   series: 'china', name: '玄武',   icon: '🐢', desc: '守護北方的龜與蛇' },
  { id: 'qinglong', series: 'china', name: '青龍',   icon: '🐉', desc: '守護東方的神龍' },
  { id: 'baihu',    series: 'china', name: '白虎',   icon: '🐯', desc: '守護西方的猛虎' },
  { id: 'zhuque',   series: 'china', name: '朱雀',   icon: '🔥', desc: '守護南方的火鳥' },
  { id: 'kunpeng',  series: 'china', name: '鯤鵬',   icon: '🐋', desc: '從大魚變成大鳥' },

  { id: 'pegasus',  series: 'greek', name: '天馬',           icon: '🐴', desc: '長著翅膀的白馬' },
  { id: 'owl',      series: 'greek', name: '雅典娜的貓頭鷹', icon: '🦉', desc: '智慧女神的好夥伴' },
  { id: 'griffin',  series: 'greek', name: '獅鷲',           icon: '🦅', desc: '獅身鷹首的寶藏守衛' },
  { id: 'hippocampus', series: 'greek', name: '海馬駒',      icon: '🌊', desc: '前半是馬、後半是魚' },
  { id: 'chimera',  series: 'greek', name: '奇美拉',         icon: '🦁', desc: '會噴火的獅子' },
  { id: 'sphinx',   series: 'greek', name: '斯芬克斯',       icon: '🐈', desc: '最愛出謎語的守衛' },
  { id: 'boar',     series: 'greek', name: '厄律曼托斯野豬', icon: '🐗', desc: '雪山上的大野豬' },
  { id: 'goldenram', series: 'greek', name: '金羊',          icon: '🐏', desc: '金色羊毛的飛羊' },
  { id: 'nemean',   series: 'greek', name: '涅墨亞獅',       icon: '🦁', desc: '刀槍不入的金獅' },
  { id: 'hind',     series: 'greek', name: '金角鹿',         icon: '🦌', desc: '跑得比箭還快' },
  { id: 'stymphalian', series: 'greek', name: '銅羽鳥',      icon: '🐦', desc: '羽毛像銅片的怪鳥' },
  { id: 'argus',    series: 'greek', name: '赫拉的孔雀',     icon: '🦚', desc: '尾羽上有好多眼睛' },

  { id: 'unicorn',  series: 'western', name: '獨角獸',   icon: '🦄', desc: '純潔的獨角白馬' },
  { id: 'dragon',   series: 'western', name: '西方龍',   icon: '🐲', desc: '守護寶藏的飛龍' },
  { id: 'kraken',   series: 'western', name: '克拉肯',   icon: '🐙', desc: '深海裡的巨大章魚' },
  { id: 'jackalope', series: 'western', name: '鹿角兔',  icon: '🐇', desc: '長著鹿角的兔子' },
  { id: 'nessie',   series: 'western', name: '尼斯水怪', icon: '🦕', desc: '湖裡的神祕長頸怪' },
  { id: 'carbuncle', series: 'western', name: '卡邦克爾', icon: '💎', desc: '額頭有紅寶石的小獸' },
  { id: 'bigfoot',  series: 'western', name: '大腳怪',   icon: '🦍', desc: '森林裡的大腳毛怪' },
  { id: 'cockatrice', series: 'western', name: '雞蛇',   icon: '🐓', desc: '公雞和龍的混合體' }
];

const STAGE_NAMES = ['靈卵', '幼獸', '成獸', '守護神獸'];
const STAGE_THRESHOLDS = [0, 15, 50, 150]; // 累積積分達到此值時進化

/* 圖片檔名用的階段代號,對應 assets/pets/{物種}-{階段}.png */
const STAGE_KEYS = ['egg', 'baby', 'adult', 'guardian'];

/* 圖片載不到時的 emoji。原本 8 隻的幼獸/成獸有分開挑過,其他物種三階用同一個 */
const STAGE_ICONS = {
  bear:     ['🥚', '🐻', '🐻', '🐻'],
  cat:      ['🥚', '🐱', '🐱', '🐱'],
  salmon:   ['🥚', '🐟', '🐟', '🐟'],
  pheasant: ['🥚', '🐣', '🦃', '🦃'],
  magpie:   ['🥚', '🐤', '🐦', '🐦'],
  pangolin: ['🥚', '🦔', '🦔', '🦔'],
  deer:     ['🥚', '🦌', '🦌', '🦌'],
  macaque:  ['🥚', '🐒', '🐵', '🐵']
};
PET_SPECIES.forEach(p => { if (!STAGE_ICONS[p.id]) STAGE_ICONS[p.id] = ['🥚', p.icon, p.icon, p.icon]; });

const DEFAULT_RULES = [
  { name: '上課專心', points: 1 },
  { name: '舉手發言', points: 2 },
  { name: '完成作業', points: 2 },
  { name: '主動幫助同學', points: 3 },
  { name: '閱讀心得分享', points: 5 },
  { name: '小組合作優異', points: 3 },
  { name: '生活常規良好', points: 1 },
  { name: '違反班規', points: -2 }
];

/* 蜂巢戰紀每週結算的預設值。
   放在這裡而不是 territory/07-weekly.js —— 因為 02-state.js 在「載入時」
   就要用它當預設值,而那個檔案載入得比 territory 早很多。
   (同樣的坑踩過一次:常數定義在後面的檔案,開啟就 ReferenceError。) */
const TERRITORY_WEEKLY_DEFAULTS = {
  enabled: false,        // 預設關閉,由老師決定什麼時候開始
  prizes: [5, 3, 1]      // 第一、二、三名
};

/* ============================================
   蜂巢戰紀地圖的配色
   ────────────────────────────────────────────
   「自然地形」路線:藍海、綠地、灰霧。

   挑這一組不只是為了好看 —— 這三者的**明度差最大**,所以
   投影機色偏、或是從教室後排看,還是分得出哪裡是海、哪裡是空地、
   哪裡還沒開放。暖土色那一組在投影下會糊成一片。

   放在常數檔是因為 territory/04-map-view.js 用得到,
   而那支檔案載入得比較晚 —— 常數一律放最早載入的這裡。
============================================ */
const TERRITORY_ART = {
  sea:      '#2f6f8f',   // 地圖外的海
  seaDeep:  '#1d4c66',
  land:     '#cbd98b',   // 已開放、沒人佔的陸地
  landAlt:  '#b9cd79',   // 同色系深一階,交錯用,地表才不會像一片塑膠
  landLock: '#8d9a6d',   // 未開放的陸地(褪色,不是黑色)
  fog:      'rgba(26,36,30,0.5)',
  fogLine:  'rgba(255,255,255,0.5)',
  hill:     'rgba(60,90,50,0.35)',
  grid:     'rgba(60,80,45,0.2)',
  outline:  2.4,         // 領地輪廓的粗細

  /* 地圖畫質升級(雲層、海岸、立體感)用的顏色。
     上面那幾個不動:圖例的「空地」「海洋」要和地圖同色,測試會比對。 */
  seaLight:   '#3b86a6', // 海的中心亮一點,外圍才顯得深
  landHi:     '#c7dd88', // 草地第三種深淺,三種交錯才不會看出規律
  coast:      '#8fd0d6', // 島邊的淺水
  foam:       '#e9f7f2', // 島邊的白浪
  cliff:      '#7d6a48', // 島的側面(深)
  cliffTop:   '#a48a5c', // 島的側面(淺)
  cloud:      '#eef3f4', // 未開放區域的雲
  cloudShade: '#5b7a8a'  // 雲落在地上的影子
};


/* ============================================
   改名卡
   ────────────────────────────────────────────
   學生兌換之後可以幫守護獸改一次名字。

   id 寫死是刻意的:結算的時候要認得出「這一件是改名卡」才能發放
   改名次數,而一般獎品的 id 是帶時間戳產生的。
   技能果實也是同一個做法(SKILL_FRUIT_PREFIX)。
============================================ */
const RENAME_CARD_ID = 'special_rename';

const RENAME_CARD = {
  id: RENAME_CARD_ID,
  name: '守護獸改名卡',
  icon: '✎',
  price: 20,
  description: '幫自己的守護獸換一個名字,兌換成功後在守護獸頁面改'
};

/* 守護獸的名字長度上限。
   太長的話排行榜、投影模式、報表的版面都會被撐開 —— 而那是全班一起看的。 */
const PET_NAME_MAX = 8;

/* 出席分。本來寫死 +1、遲到不給 ——
   但每個班的規矩不一樣(有的班出席 2 分、有的遲到也給 1 分鼓勵他來),
   所以改成老師自己設。0 分就是不發(按鈕會跟著收起來)。 */
const ATTENDANCE_AWARD_DEFAULTS = { present: 1, late: 0 };

/* 遊戲大廳:每個班自己開關,預設關閉(老師先在測試班試玩)。
   prices 是每個遊戲各自的開啟價(可用積分,0 = 免費);沒訂的遊戲用 price。
   見 js/arcade/06-lobby.js */
const ARCADE_DEFAULTS = { enabled: false, price: 100, prices: {} };
