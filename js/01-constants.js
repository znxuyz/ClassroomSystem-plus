/* ============================================
   守護獸資料:先分系列,選的時候先選系列再選物種(一次擺 120 隻太多)
   新增物種:assets/pets/ 放好四張圖(去背工具 tools/clean-pet.py)→ 這裡加一行 → STAGE_ICONS 加一行。
   prompt 與檔名:docs/美術提示詞/守護獸/(每系一份)
============================================ */
const PET_SERIES = [
  { id: 'taiwan',  name: '台灣特有種', desc: '牠們都是台灣特有種,真實住在這座島上。' },
  { id: 'china',   name: '中國神話',   desc: '古書裡記載的神獸,守護四方、帶來好運。' },
  { id: 'greek',   name: '希臘神話',   desc: '希臘英雄故事裡的奇幻生物。' },
  { id: 'western', name: '歐美傳說',   desc: '歐洲和美洲流傳的神祕生物。' },
  { id: 'cthulhu', name: '克蘇魯神話', desc: '從深海與星空來的古神,其實很可愛。' },
  { id: 'norse',   name: '北歐神話',   desc: '世界樹上下的神獸,陪著北歐眾神冒險。' },
  { id: 'paleo',   name: '古生物',     desc: '很久很久以前真的活在地球上的生物。' },
  { id: 'element', name: '元素精靈',   desc: '火、水、風、土……每一種元素都有一位精靈。' },
  { id: 'zodiac',  name: '星座守護獸', desc: '十二星座各有一位守護獸,找找你的星座。' },
  { id: 'flower',  name: '花之精靈',   desc: '花朵變成的小動物,一年四季輪流開。' }
];

/* 遊戲大廳裡,同一個系列的守護獸拿到同一種開局加成。
   放在這裡(而不是 js/arcade/)是因為選守護獸的畫面要先讀得到 ——
   孩子選系列的時候就看得到「在秘儀地城裡有什麼加成」。
   十個系列各加一種不同的屬性,強度刻意拉平:沒有哪一系是「選錯了」。
   mod 的鍵對到 ARC_STATS(js/arcade/01-data.js)。 */
const PET_SERIES_GAME = {
  taiwan:  { game: '秘儀地城', name: '山林韌性', text: '生命上限 +15',       mod: { Max_HP: 15 } },
  china:   { game: '秘儀地城', name: '天機',     text: '大招只要 45 能量,每層可免費重洗手牌 1 次', mod: { T_UltCost: 5, Free_Reroll: 1 } },
  greek:   { game: '秘儀地城', name: '英雄之力', text: '所有傷害 +8%',       mod: { Base_Attack_Multiplier: 0.08 } },
  western: { game: '秘儀地城', name: '古老魔法', text: '爆擊率 +6%',         mod: { Crit_Rate: 0.06 } },
  cthulhu: { game: '秘儀地城', name: '不可名狀', text: '控制效果時間 +25%', mod: { CC_Duration_Multiplier: 0.25 } },
  norse:   { game: '秘儀地城', name: '狂戰之血', text: '爆擊傷害 +30%',     mod: { Crit_Damage: 0.3 } },
  paleo:   { game: '秘儀地城', name: '遠古甲殼', text: '每層開頭護盾 +20',  mod: { startShield: 20 } },
  element: { game: '秘儀地城', name: '元素調和', text: '受到的元素傷害 -15%', mod: { Elemental_Resistance: 0.15 } },
  zodiac:  { game: '秘儀地城', name: '星軌',     text: '每層開頭能量 +30',  mod: { startEnergy: 30 } },
  flower:  { game: '秘儀地城', name: '花之輕步', text: '移動速度 +10%、地形持續時間 +15%', mod: { Move_Speed: 0.5, Terrain_Duration_Multiplier: 0.15 } }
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
  { id: 'xiezhi',   series: 'china', name: '獬豸',   icon: '🐏', desc: '明辨是非的神獸' },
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
  { id: 'cockatrice', series: 'western', name: '雞蛇',   icon: '🐓', desc: '公雞和龍的混合體' },
  { id: 'faerie',   series: 'western', name: '精靈龍',   icon: '🧚', desc: '有蝴蝶翅膀的小小龍' },
  { id: 'selkie',   series: 'western', name: '塞爾凱',   icon: '🦭', desc: '脫下海豹皮就變成人' },
  { id: 'gargoyle', series: 'western', name: '石像鬼',   icon: '🗿', desc: '屋頂上守夜的石像' },
  { id: 'kelpie',   series: 'western', name: '凱爾派',   icon: '🐎', desc: '水草鬃毛的水中馬' },

  { id: 'cthulhu',  series: 'cthulhu', name: '克蘇魯',       icon: '🐙', desc: '沉睡在海底城市的古神' },
  { id: 'shoggoth', series: 'cthulhu', name: '修格斯',       icon: '🫧', desc: '會變形的黏黏果凍' },
  { id: 'deepone',  series: 'cthulhu', name: '深潛者',       icon: '🐸', desc: '住在深海的魚人' },
  { id: 'migo',     series: 'cthulhu', name: '米戈',         icon: '🍄', desc: '從冥王星飛來的蕈菇' },
  { id: 'elderthing', series: 'cthulhu', name: '古老者',     icon: '⭐', desc: '星形頭的遠古學者' },
  { id: 'nightgaunt', series: 'cthulhu', name: '夜魘',       icon: '🦇', desc: '沒有臉的夜之飛行者' },
  { id: 'yith',     series: 'cthulhu', name: '伊斯人',       icon: '🐚', desc: '穿越時間的圖書館員' },
  { id: 'ulthar',   series: 'cthulhu', name: '烏撒之貓',     icon: '🐈‍⬛', desc: '夢境裡守護的貓' },
  { id: 'hastur',   series: 'cthulhu', name: '哈斯塔',       icon: '👑', desc: '披著黃色斗篷的王' },
  { id: 'byakhee',  series: 'cthulhu', name: '拜亞基',       icon: '🪽', desc: '在星星之間飛行' },
  { id: 'tindalos', series: 'cthulhu', name: '廷達羅斯獵犬', icon: '🔷', desc: '從角落鑽出來的獵犬' },
  { id: 'zoog',     series: 'cthulhu', name: '祖格',         icon: '🐭', desc: '夢境森林的小老鼠' },

  { id: 'fenrir',   series: 'norse', name: '芬里爾',     icon: '🐺', desc: '越長越大的巨狼' },
  { id: 'sleipnir', series: 'norse', name: '斯雷普尼爾', icon: '🐴', desc: '奧丁的八足神駒' },
  { id: 'jormungandr', series: 'norse', name: '耶夢加得', icon: '🐍', desc: '繞住世界的大海蛇' },
  { id: 'ratatoskr', series: 'norse', name: '拉塔托斯克', icon: '🐿️', desc: '在世界樹上跑來跑去傳話' },
  { id: 'huginn',   series: 'norse', name: '奧丁的渡鴉', icon: '🐦‍⬛', desc: '每天飛遍世界帶回消息' },
  { id: 'tanngrisnir', series: 'norse', name: '索爾的山羊', icon: '🐐', desc: '幫雷神拉戰車' },
  { id: 'nidhogg',  series: 'norse', name: '尼德霍格',   icon: '🐉', desc: '啃咬世界樹根的黑龍' },
  { id: 'eikthyrnir', series: 'norse', name: '埃克休尼爾', icon: '🦌', desc: '角上流出河水的雄鹿' },
  { id: 'gullinbursti', series: 'norse', name: '古林博斯帝', icon: '🐗', desc: '金色鬃毛會發光的野豬' },
  { id: 'freyjacats', series: 'norse', name: '芙蕾雅的貓', icon: '🐈', desc: '幫女神拉車的森林貓' },
  { id: 'audhumla', series: 'norse', name: '奧德姆拉',   icon: '🐄', desc: '世界最初的大母牛' },
  { id: 'vidofnir', series: 'norse', name: '維德佛尼爾', icon: '🐓', desc: '站在世界樹頂的金雞' },

  { id: 'trex',     series: 'paleo', name: '暴龍',     icon: '🦖', desc: '最有名的大肉食恐龍' },
  { id: 'triceratops', series: 'paleo', name: '三角龍', icon: '🦏', desc: '頭上有三支角' },
  { id: 'stegosaurus', series: 'paleo', name: '劍龍', icon: '🦕', desc: '背上一排骨板' },
  { id: 'pteranodon', series: 'paleo', name: '無齒翼龍', icon: '🪶', desc: '會飛的大翼龍' },
  { id: 'ankylosaurus', series: 'paleo', name: '甲龍', icon: '🛡️', desc: '尾巴有大骨鎚' },
  { id: 'mammoth',  series: 'paleo', name: '長毛象',   icon: '🦣', desc: '冰河時期的毛毛大象' },
  { id: 'smilodon', series: 'paleo', name: '劍齒虎',   icon: '🐯', desc: '兩根長長的大牙' },
  { id: 'ammonite', series: 'paleo', name: '菊石',     icon: '🐚', desc: '螺旋殼的古代海洋生物' },
  { id: 'brachiosaurus', series: 'paleo', name: '腕龍', icon: '🦒', desc: '脖子長到樹頂' },
  { id: 'velociraptor', series: 'paleo', name: '迅猛龍', icon: '🦎', desc: '跑得很快的聰明獵手' },
  { id: 'megalodon', series: 'paleo', name: '巨齒鯊',  icon: '🦈', desc: '史上最大的鯊魚' },
  { id: 'dodo',     series: 'paleo', name: '渡渡鳥',   icon: '🐦', desc: '不會飛的胖胖鳥' },

  { id: 'salamander', series: 'element', name: '火精靈', icon: '🔥', desc: '尾巴燒著小火焰' },
  { id: 'undine',   series: 'element', name: '水精靈',   icon: '💧', desc: '水滴做成的精靈' },
  { id: 'sylph',    series: 'element', name: '風精靈',   icon: '🍃', desc: '乘著風飛翔' },
  { id: 'gnome',    series: 'element', name: '土精靈',   icon: '🪨', desc: '住在地底的小工匠' },
  { id: 'raiju',    series: 'element', name: '雷精靈',   icon: '⚡', desc: '跟著閃電一起落下' },
  { id: 'frost',    series: 'element', name: '冰精靈',   icon: '❄️', desc: '摸起來涼涼的' },
  { id: 'lumen',    series: 'element', name: '光精靈',   icon: '✨', desc: '照亮黑暗的小光點' },
  { id: 'umbra',    series: 'element', name: '闇精靈',   icon: '🌑', desc: '躲在影子裡的害羞精靈' },
  { id: 'steel',    series: 'element', name: '鋼精靈',   icon: '⚙️', desc: '亮晶晶的金屬身體' },
  { id: 'cosmo',    series: 'element', name: '星精靈',   icon: '🌟', desc: '身上有一片星空' },
  { id: 'dream',    series: 'element', name: '夢精靈',   icon: '💤', desc: '晚上帶來好夢' },
  { id: 'venom',    series: 'element', name: '毒精靈',   icon: '☠️', desc: '看起來可怕其實很溫柔' },

  { id: 'aries',    series: 'zodiac', name: '牡羊座', icon: '♈', desc: '3/21–4/19,勇敢衝第一' },
  { id: 'taurus',   series: 'zodiac', name: '金牛座', icon: '♉', desc: '4/20–5/20,穩重可靠' },
  { id: 'gemini',   series: 'zodiac', name: '雙子座', icon: '♊', desc: '5/21–6/21,點子最多' },
  { id: 'cancer',   series: 'zodiac', name: '巨蟹座', icon: '♋', desc: '6/22–7/22,最會照顧人' },
  { id: 'leo',      series: 'zodiac', name: '獅子座', icon: '♌', desc: '7/23–8/22,天生的領袖' },
  { id: 'virgo',    series: 'zodiac', name: '處女座', icon: '♍', desc: '8/23–9/22,細心又整齊' },
  { id: 'libra',    series: 'zodiac', name: '天秤座', icon: '♎', desc: '9/23–10/23,公平的和事佬' },
  { id: 'scorpio',  series: 'zodiac', name: '天蠍座', icon: '♏', desc: '10/24–11/22,神祕又專注' },
  { id: 'sagittarius', series: 'zodiac', name: '射手座', icon: '♐', desc: '11/23–12/21,愛冒險' },
  { id: 'capricorn', series: 'zodiac', name: '摩羯座', icon: '♑', desc: '12/22–1/19,一步一步往上爬' },
  { id: 'aquarius', series: 'zodiac', name: '水瓶座', icon: '♒', desc: '1/20–2/18,與眾不同' },
  { id: 'pisces',   series: 'zodiac', name: '雙魚座', icon: '♓', desc: '2/19–3/20,溫柔愛幻想' },

  { id: 'blossom',  series: 'flower', name: '櫻花兔',     icon: '🌸', desc: '春天櫻花樹下的兔子' },
  { id: 'bellflower', series: 'flower', name: '桔梗貓',   icon: '🪻', desc: '戴著桔梗花的小貓' },
  { id: 'sunflower', series: 'flower', name: '向日葵倉鼠', icon: '🌻', desc: '永遠面向太陽' },
  { id: 'lavender', series: 'flower', name: '薰衣草羊',   icon: '💜', desc: '身上香香的小羊' },
  { id: 'rose',     series: 'flower', name: '玫瑰狐',     icon: '🌹', desc: '尾巴是一朵玫瑰' },
  { id: 'lotus',    series: 'flower', name: '睡蓮鴨',     icon: '🪷', desc: '坐在睡蓮上的小鴨' },
  { id: 'hydrangea', series: 'flower', name: '繡球蝸牛',  icon: '🐌', desc: '殼上開滿繡球花' },
  { id: 'plum',     series: 'flower', name: '梅花鶴',     icon: '🏵️', desc: '冬天開梅花的鶴' },
  { id: 'tulip',    series: 'flower', name: '鬱金香刺蝟', icon: '🌷', desc: '刺是一片片花瓣' },
  { id: 'lily',     series: 'flower', name: '百合天鵝',   icon: '🦢', desc: '百合花一樣潔白' },
  { id: 'dandelion', series: 'flower', name: '蒲公英小雞', icon: '🐥', desc: '一吹就飄起來' },
  { id: 'morningglory', series: 'flower', name: '牽牛花蜂鳥', icon: '🐦', desc: '早上最早起床' }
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
/* 卡牌收藏伺服器(cards-worker/,部署在 Cloudflare)的網址。
   部署完填上,例如 'https://guardian-cards.你的帳號.workers.dev'。
   空的時候卡牌收藏的點數入帳不會跑。 */
const CARDS_API = 'https://guardian-cards.znxuyz103111.workers.dev';

/* 網站用的圖與 3D(守護獸、徽章、技能圖示、遊戲大廳)放在私人倉庫 guardian-art 的 site/,
   部署成 Cloudflare 的靜態檔案(不算請求次數、免費)。正式網站從 ART_CDN 讀;
   自己電腦上跑或跑測試時讀 assets/(tools/link-art.sh 會把它連到 guardian-art/site)。
   ART_CDN 空著 = 一律讀 assets/。2026-12-17 起正式網站從 Cloudflare 讀。 */
const ART_CDN = 'https://guardian-art.znxuyz103111.workers.dev/';
const ART_BASE = (ART_CDN && typeof location !== 'undefined' && /\.github\.io$/.test(location.hostname)) ? ART_CDN : 'assets/';

/* 預設關著的遊戲:老師在「功能開關」打開之前,學生看到的是維護中、也買不到。
   (state.arcade.off[id] === false 才算打開) */
/* 一個遊戲裡面還分好幾款的(拼圖指揮隊),每一款也有自己的開關,id 是「遊戲.款」。
   新加的一款寫進來(預設關);3.37.0 就在用的 push、duel、pen 不寫,不會因為更新突然關掉。 */
const ARCADE_DEFAULT_OFF = ['cards', 'cards.film', 'puzzle',
  'puzzle.tile', 'puzzle.music', 'puzzle.guard', 'puzzle.farm', 'puzzle.sort', 'puzzle.race'];

const ARCADE_DEFAULTS = { enabled: false, price: 100, prices: {} };

/* 功能開關(設定 → 功能開關)。off 裡面寫 true 的就是「維護中」:
   學生端選單照樣看得到,點進去是一張維護中的圖,不會整個消失 ——
   孩子看到功能不見會以為自己被擋掉了。
   預設全部開著,已經在跑的班不會因為更新就少了東西。
     war / blocks / logic / shop / room
   遊戲大廳本身用 arcade.enabled、每個遊戲用 arcade.off,
   技能果實每個領域用 skills.off —— 開關跟著它管的資料放,學生端本來就讀得到。
   見 js/feature-toggles.js */
const FEATURE_DEFAULTS = { off: {} };
