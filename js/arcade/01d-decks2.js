/* ============================================
   遊戲大廳 · 第五、六個流派:天干地支、煉金術
   ────────────────────────────────────────────
   格式和 01b-decks.js 一樣;效果在 04d-schools2-fx.js。

   天干地支(ganzhi)
     · 十天干 = 十個上古神話的「術」,牌面是天干本字(甲乙丙丁…),
       名字換成神話:建木、纏龍藤、金烏、燭龍、不周山、息壤、干將、莫邪、北冥、甘霖。
     · 十二地支 = 十二生肖的「召喚」。
     · 分類照五行(木火土金水),顏色也是五行色。
     · 組合:天干五合(2 張)、地支六合(2 張)、三合局與三奇(3 張大招)。
     · 流派特性「五行相生」:這一次施法的五行,剛好是上一次「生」出來的
       (木→火→土→金→水→木),傷害 +25%。

   煉金術(alchemy)
     · 三原質(硫、汞、鹽)+ 七金屬(鉛錫鐵銅水銀銀金)+ 十二道工序
       (黑化、白化、黃化、紅化各三道)= 22 張。
     · 組合:相鄰金屬嬗變(2 張)、同一階段任 2 道工序(2 張)、
       同一階段 3 道工序(大招)、硫汞鹽 = 賢者之石(大招)、金 + 投射 = 點石成金、
       鉛 + 金 + 投射 = 大業、硫 + 汞 + 結合 = 化學婚禮(大招)。
============================================ */

/* ═════════ 天干地支 ═════════ */
const ARC_GANZHI_CATS = {
  wood:  { name: '木', color: 0x6fd08a },
  fire:  { name: '火', color: 0xff7a4a },
  earth: { name: '土', color: 0xd8b060 },
  metal: { name: '金', color: 0xe6e6f2 },
  water: { name: '水', color: 0x5ab0ff }
};
/* 五行相生:木生火、火生土、土生金、金生水、水生木 */
const ARC_WUXING_NEXT = { wood: 'fire', fire: 'earth', earth: 'metal', metal: 'water', water: 'wood' };
/* 五行相剋(剋):木剋土、土剋水、水剋火、火剋金、金剋木 */
const GZ_KE = { wood: 'earth', earth: 'water', water: 'fire', fire: 'metal', metal: 'wood' };
const GZ_WILD = ['dragon', 'dog', 'ox', 'goat'];   // 辰戌丑未(四庫土)單張:不看五行一定接得上
const ARC_WUXING_ZH = { wood: '木', fire: '火', earth: '土', metal: '金', water: '水' };

/* 天干地支的連擊判定(3.95.0 抽出來):只算、不改任何狀態,出牌(gzFlow)、選牌提示、出手特效共用同一份。
   s:{ last 上一招的連擊屬性, alive 還在時間內, chain 現在幾段, kept 五行歸元留著, save 相剋玉環現在能不能保住 }
   c:{ kind, def }(cast 的 ctx 或 recipe() 的結果都行)
   組合技:任何一張素材的五行、或組合技自己的五行,只要有一個剛好是「上一招生出來的」就算接上,
     整招只加 1(不逐張算、不逐張罰),連擊屬性記成接上的那個五行;技能自己的五行(傷害、特效)不變。
     四庫土的萬用只在單張時有效,放進組合技就照土算。
   回傳 { kind: start 起手 / flow 相生 / same 同屬 / save 相剋玉環保住 / kept 五行歸元 / break 接錯,
          flow, wild, el 這一招自己的五行, need 本來該接什麼, last 這一招之後記成什麼, chain 之後幾段, win 接下一招的秒數(不含天賦) } */
function arcGzJudge(s, c) {
  const combo = c.kind === 'combo', def = c.def || {};
  const el = combo ? def.el : def.cat;
  const prev = s.alive ? s.last || null : null, chain = s.alive ? s.chain || 0 : 0;
  const need = prev ? ARC_WUXING_NEXT[prev] : null;
  const r = (kind, last, n, win, o) => Object.assign({ kind, flow: kind === 'flow', wild: false, el, need, prev, last, chain: n, win }, o || {});
  if (!combo && GZ_WILD.includes(def.id)) return r('flow', prev || el, chain + 1, 4, { wild: true });
  if (need) {
    const cats = [el];
    if (combo) (def.cards || c.cards || []).forEach(id => { const k = ARC_GANZHI.find(x => x.id === id); if (k) cats.push(k.cat); });
    if (cats.includes(need)) return r('flow', need, chain + 1, 4);
  }
  if (el && prev === el) return r('same', el, chain, 3);
  if (el && prev && GZ_KE[el] === prev && s.save) return r('save', el, chain, 4);
  if (el && s.alive && s.kept && !prev) return r('kept', el, chain, 4);
  return r(prev ? 'break' : 'start', el, Math.floor(chain / 2), 4);
}

const ARC_GANZHI = [
  /* 十天干 */
  { id: 'jia',  glyph: '甲', name: '甲木 · 建木',   zh: '建木',   cat: 'wood',  elem: 'wind',    fx: 'gzJia',  dmg: 18,
    text: '通天神木從地底一路竄出,前方一排木刺各 18 點;照相生順序打出時多 2 根' },
  { id: 'yi',   glyph: '乙', name: '乙木 · 纏龍藤', zh: '纏龍藤', cat: 'wood',  elem: 'poison',  fx: 'gzYi',
    text: '鎖定處長出藤蔓 3 秒:每 0.5 秒 5 點,纏住的怪減速 50%' },
  { id: 'bing', glyph: '丙', name: '丙火 · 金烏',   zh: '金烏',   cat: 'fire',  elem: 'fire',    fx: 'gzBing', dmg: 24,
    text: '三足金烏化成追蹤火球 24 點,落地再炸一圈 10 點' },
  { id: 'ding', glyph: '丁', name: '丁火 · 燭龍',   zh: '燭龍',   cat: 'fire',  elem: 'fire',    fx: 'gzDing', dmg: 14,
    text: '燭龍睜眼:吐出 1.5 秒火光束跟著你走,前方 6 格有怪就自動轉向最近那隻燒,沒有怪就左右掃;同一隻怪每 0.25 秒 5 點' },
  { id: 'wu',   glyph: '戊', name: '戊土 · 不周山', zh: '不周山', cat: 'earth', elem: 'phys',    fx: 'gzWu',   dmg: 22,
    text: '天柱砸落:鎖定處 22 點、40% 暈眩 1 秒;自己 Armor +3 4 秒' },
  { id: 'ji',   glyph: '己', name: '己土 · 息壤',   zh: '息壤',   cat: 'earth', elem: 'phys',    fx: 'gzJi',
    text: '腳下長出會自己生長的神土 4 秒:每秒回 2 血,踩進來的怪減速 30%' },
  { id: 'geng', glyph: '庚', name: '庚金 · 干將',   zh: '干將',   cat: 'metal', elem: 'phys',    fx: 'gzGeng', dmg: 28,
    text: '干將三段劍:橫斬、回斬各 8 點,最後往前突刺 12 點並擊退' },
  { id: 'xin',  glyph: '辛', name: '辛金 · 莫邪',   zh: '莫邪',   cat: 'metal', elem: 'holy',    fx: 'gzXin',  dmg: 14,
    text: '莫邪化成兩把迴旋飛劍,飛出去和繞回來各打 7 點;得 10 護盾' },
  { id: 'ren',  glyph: '壬', name: '壬水 · 北冥',   zh: '北冥',   cat: 'water', elem: 'water',   fx: 'gzRen',  dmg: 16,
    text: '北冥漩渦把前方的怪吸到一處,再爆開 16 點並弄濕' },
  { id: 'gui',  glyph: '癸', name: '癸水 · 甘霖',   zh: '甘霖',   cat: 'water', elem: 'water',   fx: 'gzGui',
    text: '鎖定處降下甘霖 4 秒:每 0.5 秒 4 點、潮濕減速 30%;自己回 6 血' },
  /* 十二地支(生肖) */
  { id: 'rat',     glyph: '子', name: '子水 · 靈鼠', zh: '靈鼠', cat: 'water', elem: 'water',   fx: 'gzRat',     dmg: 8,
    text: '放出 3 隻追蹤靈鼠各 8 點,咬中 25% 叼回 1 枚金幣' },
  { id: 'ox',      glyph: '丑', name: '丑土 · 鐵牛', zh: '鐵牛', cat: 'earth', elem: 'phys',    fx: 'gzOx',      dmg: 24,
    text: '鐵牛衝鋒 5 格,撞到的怪 24 點並撞飛' },
  { id: 'tiger',   glyph: '寅', name: '寅木 · 嘯虎', zh: '嘯虎', cat: 'wood',  elem: 'wind',    fx: 'gzTiger',   dmg: 20,
    text: '虎嘯:前方扇形 20 點(每 1 連擊 +1,最多 +20),怪物攻擊力 -25% 3 秒' },
  { id: 'rabbit',  glyph: '卯', name: '卯木 · 月兔', zh: '月兔', cat: 'wood',  elem: 'none',    fx: 'gzRabbit',
    text: '自動往遠離怪群的方向跳開 3.5 格,原地留下月兔替身吸引怪物 2.5 秒;替身在場時連擊倒數停住' },
  { id: 'dragon',  glyph: '辰', name: '辰土 · 蒼龍', zh: '蒼龍', cat: 'earth', elem: 'thunder', fx: 'gzDragon',  dmg: 24,
    text: '蒼龍穿陣:巨大穿透雷龍 24 點;連擊 10 以上變成兩條龍' },
  { id: 'snake',   glyph: '巳', name: '巳火 · 騰蛇', zh: '騰蛇', cat: 'fire',  elem: 'poison',  fx: 'gzSnake',   dmg: 10,
    text: '追蹤騰蛇 10 點,再疊 3 層中毒' },
  { id: 'horse',   glyph: '午', name: '午火 · 天馬', zh: '天馬', cat: 'fire',  elem: 'fire',    fx: 'gzHorse',   dmg: 16,
    text: '天馬穿過一排怪衝 4.5 格,沿路 16 點,身後火路燒 2 秒每 0.5 秒 4 點;這一衝打倒了怪就自動衝向 5 格內下一隻(最多連 3 衝);移速 +40% 3 秒' },
  { id: 'goat',    glyph: '未', name: '未土 · 祥羊', zh: '祥羊', cat: 'earth', elem: 'holy',    fx: 'gzGoat',
    text: '祥羊祈福:回 10 血、得 6 護盾' },
  { id: 'monkey',  glyph: '申', name: '申金 · 靈猴', zh: '靈猴', cat: 'metal', elem: 'phys',    fx: 'gzMonkey',  dmg: 8,
    text: '拔毛變出分身 3 秒吸引怪物,分身丟出 3 顆仙桃各 8 點' },
  { id: 'rooster', glyph: '酉', name: '酉金 · 金雞', zh: '金雞', cat: 'metal', elem: 'holy',    fx: 'gzRooster', dmg: 10,
    text: '金雞報曉:連擊判定時間 +3 秒;身邊 3 格內 10 點,全部暈眩 0.8 秒' },
  { id: 'dog',     glyph: '戌', name: '戌土 · 天狗', zh: '天狗', cat: 'earth', elem: 'dark',    fx: 'gzDog',     dmg: 20,
    text: '天狗追咬 20 點並易傷 +20% 3 秒;咬痕在這隻怪下次挨打時炸開 18 點(每 1 連擊 +1 點、範圍變大;3 秒沒挨打也會炸)' },
  { id: 'pig',     glyph: '亥', name: '亥水 · 福豬', zh: '福豬', cat: 'water', elem: 'none',    fx: 'gzPig',
    text: '福豬護體:得 18 護盾,Armor +2 4 秒' }
];

const ARC_GANZHI_COMBOS = [
  /* 天干五合 */
  { id: 'gzHeEarth', name: '甲己合・化土 · 天柱崩', cards: ['jia', 'ji'],    fx: 'gcHeEarth', el: 'earth',
    text: '鎖定處山崩 3 格,30 點並暈眩 1 秒' },
  { id: 'gzHeMetal', name: '乙庚合・化金 · 萬劍歸宗', cards: ['yi', 'geng'], fx: 'gcHeMetal', el: 'metal',
    text: '8 把飛劍向四面八方射出,各 16 點穿透,撞到牆會彈回來 2 次' },
  { id: 'gzHeWater', name: '丙辛合・化水 · 滄海橫流', cards: ['bing', 'xin'], fx: 'gcHeWater', el: 'water',
    text: '前方大扇形巨浪 28 點,推開並弄濕' },
  { id: 'gzHeWood',  name: '丁壬合・化木 · 萬木森羅', cards: ['ding', 'ren'], fx: 'gcHeWood', el: 'wood',
    text: '三段:左排、右排木刺各 16 點,最後正中一排最長 30 點;刺中減速 50% 2 秒' },
  { id: 'gzHeFire',  name: '戊癸合・化火 · 天火流星', cards: ['wu', 'gui'],   fx: 'gcHeFire', el: 'fire',
    text: '鎖定處隕石 40 點,留下火海 3 秒每 0.5 秒 5 點' },
  /* 地支六合 */
  { id: 'gzRatOx',      name: '子丑合 · 鼠牛奔金', cards: ['rat', 'ox'],         fx: 'gcRatOx', el: 'earth',
    text: '鐵牛載著靈鼠衝鋒 6 格 30 點,撞到的怪各掉 1 枚金幣' },
  { id: 'gzTigerPig',   name: '寅亥合 · 虎嘯山林', cards: ['tiger', 'pig'],      fx: 'gcTigerPig', el: 'wood',
    text: '得 25 護盾;5 格內的怪 15 點,攻擊力 -30% 4 秒' },
  { id: 'gzRabbitDog',  name: '卯戌合 · 天狗逐月', cards: ['rabbit', 'dog'],     fx: 'gcRabbitDog', el: 'fire',
    text: '留下月兔替身 3 秒,4 隻火焰天狗追咬各 14 點' },
  { id: 'gzDragonRooster', name: '辰酉合 · 龍吟鳳鳴', cards: ['dragon', 'rooster'], fx: 'gcDragonRooster', el: 'metal',
    text: '金色雷電連鎖 5 個目標,各 20 點' },
  { id: 'gzSnakeMonkey',name: '巳申合 · 毒瘴幻身', cards: ['snake', 'monkey'],   fx: 'gcSnakeMonkey', el: 'water',
    text: '分身 3 秒 + 鎖定處毒瘴 4 秒,每 0.5 秒 5 點' },
  { id: 'gzHorseGoat',  name: '午未合 · 日月交輝', cards: ['horse', 'goat'],     fx: 'gcHorseGoat', el: 'fire',
    text: '回 15 血;身邊 3 格 24 點聖光' },
  /* 三合局(大招) */
  { id: 'gzSanWater', name: '申子辰・三合水局 · 北冥大潮', cards: ['monkey', 'rat', 'dragon'], fx: 'gcSan', el: 'water', ult: true,
    text: '全場每秒 15 點水傷 5 秒,潮濕並減速 50%' },
  { id: 'gzSanWood',  name: '亥卯未・三合木局 · 建木森羅', cards: ['pig', 'rabbit', 'goat'],  fx: 'gcSan', el: 'wood',  ult: true,
    text: '全場 5 秒:每秒木刺穿出 15 點,30% 定身 1 秒;自己每秒回 2 血' },
  { id: 'gzSanFire',  name: '寅午戌・三合火局 · 金烏焚天', cards: ['tiger', 'horse', 'dog'],  fx: 'gcSan', el: 'fire',  ult: true,
    text: '十隻金烏從天而降,每隻砸中 40 點火傷' },
  { id: 'gzSanMetal', name: '巳酉丑・三合金局 · 干將莫邪劍陣', cards: ['snake', 'rooster', 'ox'], fx: 'gcSan', el: 'metal', ult: true,
    text: '12 把劍從身邊旋出去再收回,6 秒各 18 點並推開,並朝四方齊射一輪' },
  /* 三奇(大招,v2.9.6 補齊 7 個):三張天干。el 是收尾那一招的五行(五行相生看這個) */
  { id: 'gzQiHeaven', name: '甲戊庚・天上三奇 · 開天闢地', cards: ['jia', 'wu', 'geng'], fx: 'gcQi', el: 'metal', ult: true,
    text: '自動三段:建木一排木刺 40 點 → 不周山砸落 60 點、暈眩 1.5 秒 → 干將劍氣橫掃前方 60 點' },
  { id: 'gzQiEarth',  name: '乙丙丁・地下三奇 · 燭照九幽', cards: ['yi', 'bing', 'ding'], fx: 'gcQi', el: 'fire', ult: true,
    text: '燭龍照亮全場 4 秒:每 0.5 秒 8 點火傷、藤蔓減速 60%;5 隻金烏追蹤各 30 點' },
  { id: 'gzQiHuman',  name: '壬癸辛・人中三奇 · 鯤鵬化劍', cards: ['ren', 'gui', 'xin'], fx: 'gcQi', el: 'water', ult: true,
    text: '自動三段:北冥巨浪推開全場 40 點並弄濕 → 鯤化為鵬回 20 血、得 20 護盾 → 6 把莫邪飛劍追擊各 22 點' }
];

/* ═════════ 煉金術 ═════════ */
const ARC_ALCHEMY_CATS = {
  prima:  { name: '三原質', color: 0xffd860 },
  metal:  { name: '七金屬', color: 0xb8c4d8 },
  nigredo:{ name: '黑化',   color: 0x9a7ad8 },
  albedo: { name: '白化',   color: 0xe8f4ff },
  citrin: { name: '黃化',   color: 0xf0c040 },
  rubedo: { name: '紅化',   color: 0xff6060 }
};

const ARC_ALCHEMY = [
  /* 三原質 */
  { id: 'sulfur', glyph: '硫', name: 'Sulfur · 硫',    zh: '焚魂硫', cat: 'prima', elem: 'fire',  fx: 'alSulfur', dmg: 22,
    text: '硫磺火彈:鎖定處爆炸 22 點,留下 2 秒火焰' },
  { id: 'azoth',  glyph: '汞', name: 'Azoth · 汞',     zh: '靈汞',   cat: 'prima', elem: 'water', fx: 'alAzoth',  dmg: 10,
    text: '三發高速汞珠各 10 點,自動分給最近的三隻怪,每發可再穿 1 隻' },
  { id: 'salt',   glyph: '鹽', name: 'Salt · 鹽',      zh: '結晶鹽', cat: 'prima', elem: 'phys',  fx: 'alSalt',
    text: '鹽晶護殼:得 14 護盾,身邊 2 格鹽圈 3 秒讓怪減速 40%,圈裡的怪持續傷害每秒延長 1 秒' },
  /* 七金屬(對應七曜) */
  { id: 'lead',   glyph: '♄︎', name: 'Lead · 鉛',      zh: '沉鉛', cat: 'metal', elem: 'phys',  fx: 'alLead',   dmg: 18,
    text: '慢速大鉛球 18 點並減速 50% 3 秒,撞到牆會彈回來 2 次(每彈一次可以再打同一隻)' },
  { id: 'tin',    glyph: '♃︎', name: 'Tin · 錫',       zh: '錫盾', cat: 'metal', elem: 'none',  fx: 'alTin',
    text: '得 16 護盾;下一次引爆範圍 +50%,兩張組合技引爆也會傳染' },
  { id: 'iron',   glyph: '♂︎', name: 'Iron · 鐵',      zh: '鐵屑', cat: 'metal', elem: 'phys',  fx: 'alIron',   dmg: 7,
    text: '鐵屑霰彈:前方 7 發各 7 點' },
  { id: 'copper', glyph: '♀︎', name: 'Copper · 銅',    zh: '赤銅', cat: 'metal', elem: 'holy',  fx: 'alCopper',
    text: '回 8 血;最近的怪被魅惑發呆 2 秒' },
  { id: 'quick',  glyph: '☿︎', name: 'Quicksilver · 水銀', zh: '流銀', cat: 'metal', elem: 'water', fx: 'alQuick', dmg: 14,
    text: '水銀在怪物之間彈跳 4 次,每次 14 點' },
  { id: 'silver', glyph: '☽︎', name: 'Silver · 銀',    zh: '月銀', cat: 'metal', elem: 'ice',   fx: 'alSilver', dmg: 10,
    text: '鎖定處月銀爆裂 10 點,凍結 1.5 秒' },
  { id: 'gold',   glyph: '☉︎', name: 'Gold · 金',      zh: '太陽金', cat: 'metal', elem: 'holy', fx: 'alGold',  dmg: 30,
    text: '穿透金光 30 點;被它打倒的怪多掉 2 枚金幣' },
  /* 黑化 Nigredo */
  { id: 'calcine',  glyph: '煅', name: 'Calcination · 煅燒',  zh: '煅燒', cat: 'nigredo', elem: 'fire',   fx: 'alCalcine',  dmg: 16,
    text: '二段:腳下火環 2.4 格內 16 點 → 燒剩的灰炸開 3.4 格內 10 點' },
  { id: 'dissolve', glyph: '溶', name: 'Dissolution · 溶解',  zh: '溶解', cat: 'nigredo', elem: 'poison', fx: 'alDissolve',
    text: '鎖定處王水池 3 秒:每 0.5 秒 5 點,泡到的怪受傷 +15%' },
  { id: 'putrefy',  glyph: '腐', name: 'Putrefaction · 腐化', zh: '腐化', cat: 'nigredo', elem: 'poison', fx: 'alPutrefy',  dmg: 8,
    text: '腐化黑霧彈 8 點,再疊 3 層中毒' },
  /* 白化 Albedo */
  { id: 'separate', glyph: '離', name: 'Separation · 分離',   zh: '分離', cat: 'albedo', elem: 'wind',  fx: 'alSeparate', dmg: 8,
    text: '3 格內的怪 8 點並全部彈開;彈開前層數最多的那隻,把每種層數的一半分給其他怪' },
  { id: 'distill',  glyph: '餾', name: 'Distillation · 蒸餾', zh: '蒸餾', cat: 'albedo', elem: 'water', fx: 'alDistill',  dmg: 10,
    text: '蒸氣噴發:2.5 格內 10 點並潮濕;自己回 6 血' },
  { id: 'sublime',  glyph: '昇', name: 'Sublimation · 昇華',  zh: '昇華', cat: 'albedo', elem: 'wind',  fx: 'alSublime',  dmg: 12,
    text: '化成煙往前閃現 4 格,原地爆開 12 點' },
  /* 黃化 Citrinitas */
  { id: 'conjoin',  glyph: '合', name: 'Conjunction · 結合',  zh: '結合', cat: 'citrin', elem: 'holy', fx: 'alConjoin',  dmg: 12,
    text: '把鎖定處 4 格內的小怪吸到一起,12 點' },
  { id: 'ferment',  glyph: '酵', name: 'Fermentation · 發酵', zh: '發酵', cat: 'citrin', elem: 'poison', fx: 'alFerment',
    text: '鎖定處發酵泡泡 3 秒:越脹越大,每 0.5 秒 6 點' },
  { id: 'coagulate',glyph: '凝', name: 'Coagulation · 凝結',  zh: '凝結', cat: 'citrin', elem: 'phys', fx: 'alCoagulate', dmg: 8,
    text: '鎖定處 2 格凝固 8 點,全部暈眩 1.2 秒;被凝固的怪下一次被引爆 ×1.5' },
  /* 紅化 Rubedo */
  { id: 'fixate',   glyph: '固', name: 'Fixation · 固定',     zh: '固定', cat: 'rubedo', elem: 'none', fx: 'alFixate',
    text: '3 格內的怪被定在原地(減速 90%)2 秒,期間身上的持續傷害不會倒數;自己 Armor +3 3 秒' },
  { id: 'multiply', glyph: '殖', name: 'Multiplication · 增殖', zh: '增殖', cat: 'rubedo', elem: 'holy', fx: 'alMultiply', dmg: 10,
    text: '一顆紅丹 10 點,打中或飛到盡頭裂成 4 顆追蹤小紅丹各 9 點;打中的怪層數 ×1.5,小紅丹每打中一隻再疊 1 層' },
  { id: 'project',  glyph: '投', name: 'Projection · 投射',   zh: '投射', cat: 'rubedo', elem: 'fire', fx: 'alProject', dmg: 34,
    text: '二段:紅色酊劑穿透 34 點,落點炸開 12 點 → 0.35 秒後同一點噴出火柱 14 點並推開' }
];

const ARC_ALCHEMY_COMBOS = [
  /* 相鄰金屬嬗變(鉛→錫→鐵→銅→水銀→銀→金) */
  { id: 'alPewter',   name: '鉛錫嬗變 · 灰錫重錘', cards: ['lead', 'tin'],     fx: 'acPewter',
    text: '先得 12 護盾,蓄力 0.45 秒後重錘砸下 2.4 格內 44 點,減速 60% 3 秒' },
  { id: 'alSteel',    name: '錫鐵嬗變 · 百煉鋼',   cards: ['tin', 'iron'],     fx: 'acSteel',
    text: '鋼針暴雨:前方 12 發各 9 點' },
  { id: 'alBronze',   name: '鐵銅嬗變 · 青銅巨人', cards: ['iron', 'copper'],  fx: 'acBronze',
    text: '青銅化 5 秒:Armor +5,兩個青銅齒輪在身邊 1.9 格外對轉,碰到的怪 10 點並撞開' },
  { id: 'alAmalgam',  name: '銅汞嬗變 · 汞齊',     cards: ['copper', 'quick'], fx: 'acAmalgam',
    text: '水銀彈跳 6 次各 16 點,每跳回 1 血' },
  { id: 'alLunar',    name: '汞銀嬗變 · 月華',     cards: ['quick', 'silver'], fx: 'acLunar',
    text: '3 格內的怪 20 點並凍結 2 秒' },
  { id: 'alElectrum', name: '銀金嬗變 · 琥珀金',   cards: ['silver', 'gold'],  fx: 'acElectrum',
    text: '金銀雙光束一順一逆,繞身旁轉一圈(4 秒),掃到的怪各 42 點' },
  { id: 'alMidas',    name: '點石成金',           cards: ['gold', 'project'], fx: 'acMidas',
    text: '金色酊劑 45 點穿透;被它打中的怪每隻掉 2 枚金幣' },
  /* 同一階段任兩道工序 */
  { id: 'alNigredo2', name: '黑化反應 · 腐土',     need: { cat: 'nigredo', n: 2 }, fx: 'acStage2', st: 'nigredo',
    text: '在鎖定處埋下腐土 8 秒,有怪踩到就炸開 14 點,並冒出 3 格毒沼 4 秒:每 0.5 秒 7 點,受傷 +15%' },
  { id: 'alAlbedo2',  name: '白化反應 · 淨化',     need: { cat: 'albedo', n: 2 },  fx: 'acStage2', st: 'albedo',
    text: '回 12 血;4 格內的怪 14 點並推開' },
  { id: 'alCitrin2',  name: '黃化反應 · 黃金比例', need: { cat: 'citrin', n: 2 },  fx: 'acStage2', st: 'citrin',
    text: '把 5 格內小怪吸到鎖定處,爆開 30 點' },
  { id: 'alRubedo2',  name: '紅化反應 · 硃砂',     need: { cat: 'rubedo', n: 2 },  fx: 'acStage2', st: 'rubedo',
    text: '6 顆追蹤紅丹各 14 點,命中回 1 血' },
  /* 大招 */
  { id: 'alStone',    name: '賢者之石',           cards: ['sulfur', 'azoth', 'salt'], fx: 'acStone', ult: true,
    text: '回 30% 生命、得 30 護盾,金色新星掃過全場 50 點' },
  { id: 'alNigredo3', name: '黑化大成 · 渡鴉之夜', need: { cat: 'nigredo', n: 3 }, fx: 'acStage3', st: 'nigredo', ult: true,
    text: '全場每秒 12 點毒傷 5 秒,受傷 +25%' },
  { id: 'alAlbedo3',  name: '白化大成 · 白鴿聖光', need: { cat: 'albedo', n: 3 },  fx: 'acStage3', st: 'albedo', ult: true,
    text: '全場 40 點聖光、凍結 1.5 秒,自己回 20 血' },
  { id: 'alCitrin3',  name: '黃化大成 · 黃金日輪', need: { cat: 'citrin', n: 3 },  fx: 'acStage3', st: 'citrin', ult: true,
    text: '日輪繞身 6 秒,8 道光刃一內一外伸縮,各 20 點並推開,打倒的怪掉金幣' },
  { id: 'alRubedo3',  name: '紅化大成 · 不死鳥',   need: { cat: 'rubedo', n: 3 },  fx: 'acStage3', st: 'rubedo', ult: true,
    text: '化成不死鳥向前衝 7 格,沿路 60 點火傷,身後火路燒 2 秒,盡頭炸開 30 點;5 秒內第一次致命傷改成回 30 血' },
  /* v2.9.6 補齊 7 個大招 */
  { id: 'alOpus',     name: '大業 · 鉛化黃金',     cards: ['lead', 'gold', 'project'],     fx: 'acOpus', ult: true,
    text: '二段:全場灌鉛 20 點、減速 60% 3 秒並往你身邊拉 → 1 秒後金光灑落全場 90 點,打倒的怪各掉 3 枚金幣' },
  { id: 'alWedding',  name: '化學婚禮 · 雌雄同體', cards: ['sulfur', 'azoth', 'conjoin'], fx: 'acWedding', ult: true,
    text: '日王與月后沿 8 字形交錯飛 6 秒,碰到的怪推開,並輪流朝最近的怪射出日炎、月霜(減速),每 0.4 秒一發 20 點;回 20 血' }
];

ARC_DECKS.ganzhi = { cats: ARC_GANZHI_CATS, cards: ARC_GANZHI, combos: ARC_GANZHI_COMBOS, title: '干支組合表',
  hint: '天干五合、地支六合是 2 張的組合技;三合局(三張地支)和三奇(三張天干)是大招。照「木→火→土→金→水」的順序施法,連擊 +1(手上下一個五行的牌會發亮);出同一個五行維持連擊,出其他的連擊掉一半、太久沒出牌才歸零。每 1 連擊傷害 +8%(最多 25 連擊),照順序接上的那一招再 +50%;手上一張都接不上時,下一張比較容易抽到接得上的牌;辰戌丑未四張「四庫土」不看五行,一定 +1。' };
ARC_DECKS.alchemy = { cats: ARC_ALCHEMY_CATS, cards: ARC_ALCHEMY, combos: ARC_ALCHEMY_COMBOS, title: '煉金配方表',
  hint: '相鄰的兩種金屬可以嬗變;同一階段任 2 道工序是反應,3 道是大成;硫 + 汞 + 鹽是賢者之石,鉛 + 金 + 投射是大業,硫 + 汞 + 結合是化學婚禮。每張牌會疊燃燒、中毒或腐蝕(牌上寫著疊幾層,腐蝕讓怪受到的傷害變多);2 張的組合技引爆其中一種(1.5 倍),大招引爆全部(2 倍)並傳染給附近的怪;打出擊破時身上的持續傷害立刻多跳一次。' };

ARC_SCHOOLS.push(
  { id: 'ganzhi', name: '天干地支', icon: '甲', ready: true,
    blurb: '十天干的上古神術、十二生肖的召喚;照五行相生的順序出牌累積連擊,越打越強。',
    unlock: null },
  { id: 'alchemy', name: '煉金術', icon: '☿︎', ready: true,
    blurb: '硫、汞、鹽與七種金屬。疊燃燒、中毒、腐蝕,再用組合技一口氣引爆。',
    unlock: null }
);

/* ═════════ 兩派專用遺物(規則和其他派一樣:每派固定 20 件 + 可升級 10 組 × 3 階) ═════════
   code 照表三的寫法往下編;可升級遺物每階附帶的屬性寫進 ARC_RELIC_SMOD。效果在 04d-schools2-fx.js。 */
Object.assign(ARC_RELIC_SMOD, {
  '天干地_UP_1': { Max_HP: [5, 10, 15] },
  '天干地_UP_2': { Crit_Rate: [0.01, 0.02, 0.03] },
  '天干地_UP_3': { Armor: [1, 2, 3] },
  '天干地_UP_4': { Crit_Damage: [0.1, 0.2, 0.3] },
  '天干地_UP_5': { Elemental_Resistance: [0.03, 0.06, 0.1] },
  '天干地_UP_6': { Base_Attack_Multiplier: [0.05, 0.1, 0.15] },
  '天干地_UP_7': { Move_Speed: [0.2, 0.4, 0.6] },
  '天干地_UP_8': { Energy_Max: [5, 10, 15] },
  '天干地_UP_9': { Crit_Rate: [0.01, 0.02, 0.03] },
  '天干地_UP_10': { Auto_Aim_Radius: [0.5, 1, 1.5] },
  '煉金術_UP_1': { Crit_Rate: [0.01, 0.02, 0.03] },
  '煉金術_UP_2': { Elemental_Resistance: [0.03, 0.06, 0.1] },
  '煉金術_UP_3': { Terrain_Duration_Multiplier: [0.1, 0.2, 0.3] },
  '煉金術_UP_4': { Base_Attack_Multiplier: [0.05, 0.1, 0.15] },
  '煉金術_UP_5': { Max_HP: [5, 10, 15] },
  '煉金術_UP_6': { Move_Speed: [0.2, 0.4, 0.6] },
  '煉金術_UP_7': { Crit_Damage: [0.1, 0.2, 0.3] },
  '煉金術_UP_8': { Auto_Aim_Radius: [0.5, 1, 1.5] },
  '煉金術_UP_9': { Energy_Max: [5, 10, 15] },
  '煉金術_UP_10': { Crit_Rate: [0.01, 0.02, 0.03] }
});

ARC_RELICS.push(
  /* ── 天干地支・固定 ── */
  { id: 'gzWheel',     code: '天干地_FIX_1',  pool: 'ganzhi', rarity: 3, icon: '☸️', name: '五行輪盤',
    text: '五行連擊的加成從每連擊 +8% 變成 +9%' },
  { id: 'gzKeRing',    code: '天干地_FIX_2',  pool: 'ganzhi', rarity: 2, icon: '⭕', name: '相剋玉環',
    text: '這次的五行剋上一次的(木剋土、土剋水、水剋火、火剋金、金剋木):對最近的怪追加 18 點,連擊也不會歸零(連擊不歸零 8 秒一次)' },
  { id: 'gzSeed',      code: '天干地_FIX_3',  pool: 'ganzhi', rarity: 2, icon: '🌱', name: '建木種子',
    text: '施放木屬性的牌後,腳下長出藤蔓 2 秒,踩到的怪減速 40%' },
  { id: 'gzCrowFeather', code: '天干地_FIX_4', pool: 'ganzhi', rarity: 2, icon: '🪶', name: '金烏之羽',
    text: '火屬性技能命中時 20% 點燃:疊 2 層燃燒' },
  { id: 'gzSoilJar',   code: '天干地_FIX_5',  pool: 'ganzhi', rarity: 1, icon: '🏺', name: '息壤陶罐',
    text: '施放土屬性的牌得 3 護盾' },
  { id: 'gzHilt',      code: '天干地_FIX_6',  pool: 'ganzhi', rarity: 2, icon: '🗡️', name: '干將劍柄',
    text: '施放金屬性的牌時,多射一把飛劍 12 點' },
  { id: 'gzKunScale',  code: '天干地_FIX_7',  pool: 'ganzhi', rarity: 2, icon: '🐋', name: '北冥鯤鱗',
    text: '水屬性技能命中的怪潮濕 3 秒(火、雷傷害 +30%)' },
  { id: 'gzBell',      code: '天干地_FIX_8',  pool: 'ganzhi', rarity: 2, icon: '🔔', name: '生肖銅鈴',
    text: '照五行相生順序出牌時,20% 敲響銅鈴:周圍 2.5 格 15 點並暈眩 0.5 秒' },
  { id: 'gzBrush',     code: '天干地_FIX_9',  pool: 'ganzhi', rarity: 3, icon: '🖌️', name: '天干硃筆',
    text: '連擊每到 5 的倍數,下一張牌傷害 +45%' },
  { id: 'gzRedCord',   code: '天干地_FIX_10', pool: 'ganzhi', rarity: 3, icon: '🧧', name: '六合紅繩',
    text: '施放地支六合後回 8 血' },
  { id: 'gzLock',      code: '天干地_FIX_11', pool: 'ganzhi', rarity: 3, icon: '🔒', name: '五合同心鎖',
    text: '施放天干五合後得 15 護盾' },
  { id: 'gzLuopan',    code: '天干地_FIX_12', pool: 'ganzhi', rarity: 4, icon: '🧭', name: '三合羅盤',
    text: '施放三合局大招後返還 35 能量' },
  { id: 'gzRatPurse',  code: '天干地_FIX_13', pool: 'ganzhi', rarity: 1, icon: '👛', name: '靈鼠錢袋',
    text: '撿到金幣時 10% 多拿 1 枚' },
  { id: 'gzYoke',      code: '天干地_FIX_14', pool: 'ganzhi', rarity: 2, icon: '🐂', name: '鐵牛軛',
    text: '衝刺撞到的怪暈眩 0.6 秒' },
  { id: 'gzTiger',     code: '天干地_FIX_15', pool: 'ganzhi', rarity: 3, icon: '🐯', name: '兵符虎符',
    text: '生命低於 40% 時傷害 +20%' },
  { id: 'gzPestle',    code: '天干地_FIX_16', pool: 'ganzhi', rarity: 2, icon: '🐇', name: '月兔搗藥杵',
    text: '每一層第一次生命低於 50% 時,回 15 血' },
  { id: 'gzCollar',    code: '天干地_FIX_17', pool: 'ganzhi', rarity: 2, icon: '🐕', name: '天狗項圈',
    text: '擊敗敵人時 12% 天狗撲向最近的怪,16 點' },
  { id: 'gzCrest',     code: '天干地_FIX_18', pool: 'ganzhi', rarity: 2, icon: '🐓', name: '金雞冠',
    text: '每進一個房間,怪物出現後全部暈眩 0.8 秒' },
  { id: 'gzPiggy',     code: '天干地_FIX_19', pool: 'ganzhi', rarity: 3, icon: '🐖', name: '福豬撲滿',
    text: '每撿 20 枚金幣得 10 護盾' },
  { id: 'gzCandle',    code: '天干地_FIX_20', pool: 'ganzhi', rarity: 4, icon: '🕯️', name: '燭龍之眼',
    text: '每 10 秒燭龍睜眼一次,朝最近的怪噴出火線 45 點,每 1 連擊多 3 點' },
  /* ── 天干地支・可升級 ── */
  { id: 'gzSpringBud', code: '天干地_UP_1',  pool: 'ganzhi', up: true, icon: '🌿', name: '青帝春芽',
    lv: { p: [0.1, 0.15, 0.2] }, text: l => `木屬性技能命中時 ${Math.round(l.p * 100)}% 回 1 血` },
  { id: 'gzVermilion', code: '天干地_UP_2',  pool: 'ganzhi', up: true, icon: '🪭', name: '朱雀羽扇',
    lv: { n: [1, 2, 3] }, text: l => `火屬性技能命中的怪疊 ${l.n} 層燃燒(同一隻 1 秒一次)` },
  { id: 'gzYellowSeal',code: '天干地_UP_3',  pool: 'ganzhi', up: true, icon: '🟨', name: '黃龍土印',
    lv: { sh: [5, 7, 10] }, text: l => `施放土屬性的牌或組合得 ${l.sh} 護盾` },
  { id: 'gzWhiteFang', code: '天干地_UP_4',  pool: 'ganzhi', up: true, icon: '🦷', name: '白虎金牙',
    lv: { p: [0.15, 0.2, 0.3], dmg: [10, 14, 18] }, text: l => `金屬性技能命中時 ${Math.round(l.p * 100)}% 再斬一刀 ${l.dmg} 點` },
  { id: 'gzTortoise',  code: '天干地_UP_5',  pool: 'ganzhi', up: true, icon: '🐢', name: '玄武水甲',
    lv: { k: [0.1, 0.15, 0.2] }, text: l => `施放水屬性的牌後 3 秒內,受到的傷害 -${Math.round(l.k * 100)}%` },
  { id: 'gzJiazi',     code: '天干地_UP_6',  pool: 'ganzhi', up: true, peak: 4, icon: '♾️', name: '甲子輪迴',
    lv: { need: [5, 4, 3], dmg: [30, 40, 80] }, text: l => `連續 ${l.need} 次五行相生,身邊爆出五色光 ${l.dmg} 點` },
  { id: 'gzZodiac',    code: '天干地_UP_7',  pool: 'ganzhi', up: true, icon: '🐉', name: '十二生肖符',
    lv: { need: [4, 3, 3], dmg: [14, 18, 24] }, text: l => `每施放 ${l.need} 張生肖牌,召喚一隻追蹤生肖 ${l.dmg} 點` },
  { id: 'gzStemCrown', code: '天干地_UP_8',  pool: 'ganzhi', up: true, icon: '👑', name: '十干冠',
    lv: { need: [4, 3, 3], k: [0.2, 0.3, 0.4] }, text: l => `每施放 ${l.need} 張天干牌,下一招傷害 +${Math.round(l.k * 100)}%` },
  { id: 'gzTaisui',    code: '天干地_UP_9',  pool: 'ganzhi', up: true, icon: '📜', name: '太歲令',
    lv: { k: [0.08, 0.12, 0.18] }, text: l => `對精英與 Boss 的傷害 +${Math.round(l.k * 100)}%` },
  { id: 'gzJupiterStaff', code: '天干地_UP_10', pool: 'ganzhi', up: true, icon: '🪄', name: '歲星木杖',
    lv: { en: [3, 5, 8] }, text: l => `每次五行相生回 ${l.en} 能量` },

  /* ── 煉金術・固定 ── */
  { id: 'arCrucible',  code: '煉金術_FIX_1',  pool: 'alchemy', rarity: 2, icon: '🫕', name: '煉金坩堝',
    text: '引爆傷害 +20%' },
  { id: 'arAlembic',   code: '煉金術_FIX_2',  pool: 'alchemy', rarity: 2, icon: '⚗️', name: '蒸餾器',
    text: '施放白化工序(分離、蒸餾、昇華)後回 4 血' },
  { id: 'arAthanor',   code: '煉金術_FIX_3',  pool: 'alchemy', rarity: 3, icon: '🔥', name: '賢者爐',
    text: '施放大招後 5 秒內 Armor +4' },
  { id: 'arOuroboros', code: '煉金術_FIX_4',  pool: 'alchemy', rarity: 3, icon: '🐍', name: '銜尾蛇環',
    text: '引爆打倒敵人時,牠身上的層數整包傳給最近的怪' },
  { id: 'arTablet',    code: '煉金術_FIX_5',  pool: 'alchemy', rarity: 3, icon: '🟩', name: '翡翠石板',
    text: '金屬嬗變組合與點石成金傷害 +25%' },
  { id: 'arMercFlask', code: '煉金術_FIX_6',  pool: 'alchemy', rarity: 2, icon: '🧪', name: '汞瓶',
    text: '燃燒、中毒、腐蝕、流血每跳一次,5% 機率多疊 1 層' },
  { id: 'arMatch',     code: '煉金術_FIX_7',  pool: 'alchemy', rarity: 2, icon: '🔥', name: '硫磺火柴',
    text: '火屬性技能命中時 15% 小爆炸 10 點' },
  { id: 'arSaltRing',  code: '煉金術_FIX_8',  pool: 'alchemy', rarity: 2, icon: '🧂', name: '鹽之結界',
    text: '護盾被打破時撒出鹽圈 3 秒,身邊的怪減速 50%' },
  { id: 'arLeadBoots', code: '煉金術_FIX_9',  pool: 'alchemy', rarity: 2, icon: '🥾', name: '鉛靴',
    text: '每次受到的傷害 -1' },
  { id: 'arTinCrown',  code: '煉金術_FIX_10', pool: 'alchemy', rarity: 2, icon: '♔', name: '錫冠',
    text: '每進一個房間得 10 護盾' },
  { id: 'arIronSand',  code: '煉金術_FIX_11', pool: 'alchemy', rarity: 2, icon: '🧲', name: '鐵砂袋',
    text: '物理技能命中時 10% 噴出 3 顆鐵砂各 6 點' },
  { id: 'arCopperBell',code: '煉金術_FIX_12', pool: 'alchemy', rarity: 2, icon: '🛎️', name: '赤銅鈴',
    text: '對暈眩、魅惑、凍結中的怪傷害 +20%' },
  { id: 'arSilverMirror', code: '煉金術_FIX_13', pool: 'alchemy', rarity: 3, icon: '🪞', name: '銀鏡',
    text: '凍結的怪被打到時碎冰爆開 15 點(每隻 1 秒一次)' },
  { id: 'arGoldLeaf',  code: '煉金術_FIX_14', pool: 'alchemy', rarity: 1, icon: '✨', name: '金箔',
    text: '撿到金幣時 7% 回 1 血' },
  { id: 'arRaven',     code: '煉金術_FIX_15', pool: 'alchemy', rarity: 1, icon: '🌑', name: '渡鴉羽',
    text: '毒屬性技能命中的怪減速 20% 2 秒' },
  { id: 'arDove',      code: '煉金術_FIX_16', pool: 'alchemy', rarity: 3, icon: '🕊️', name: '白鴿羽',
    text: '每一層第一次受到的傷害變成 0' },
  { id: 'arPelican',   code: '煉金術_FIX_17', pool: 'alchemy', rarity: 2, icon: '🦩', name: '鵜鶘之血',
    text: '擊敗敵人時 6% 掉一顆愛心' },
  { id: 'arAsh',       code: '煉金術_FIX_18', pool: 'alchemy', rarity: 4, icon: '🪶', name: '鳳凰灰燼',
    text: '每一層第一次生命低於 25% 時,周圍爆火 50 點並回 30 血' },
  { id: 'arDust',      code: '煉金術_FIX_19', pool: 'alchemy', rarity: 3, icon: '💫', name: '賢者之塵',
    text: '敵人掉金幣時 25% 多掉 1 枚' },
  { id: 'arHomunculus',code: '煉金術_FIX_20', pool: 'alchemy', rarity: 4, icon: '🧌', name: '燒瓶小人',
    text: '每 6 秒燒瓶小人朝最近的怪丟一顆追蹤藥瓶 24 點,打中再疊 3 層燃燒、中毒或腐蝕' },
  /* ── 煉金術・可升級 ── */
  { id: 'arNigredoUrn',code: '煉金術_UP_1',  pool: 'alchemy', up: true, icon: '⚱️', name: '黑化之甕',
    lv: { p: [0.2, 0.3, 0.4], n: [1, 2, 3] }, text: l => `黑化工序命中時 ${Math.round(l.p * 100)}% 疊 ${l.n} 層中毒` },
  { id: 'arAlbedoVeil',code: '煉金術_UP_2',  pool: 'alchemy', up: true, icon: '🤍', name: '白化紗巾',
    lv: { sh: [4, 6, 9] }, text: l => `施放白化工序得 ${l.sh} 護盾` },
  { id: 'arCitrinLens',code: '煉金術_UP_3',  pool: 'alchemy', up: true, icon: '🔍', name: '黃化透鏡',
    lv: { k: [0.15, 0.25, 0.35] }, text: l => `黃化工序的範圍 +${Math.round(l.k * 100)}%` },
  { id: 'arRubedoDrop',code: '煉金術_UP_4',  pool: 'alchemy', up: true, peak: 4, icon: '🩸', name: '紅化之滴',
    lv: { k: [0.1, 0.15, 0.4] }, text: l => `紅化工序傷害 +${Math.round(l.k * 100)}%` },
  { id: 'arTriad',     code: '煉金術_UP_5',  pool: 'alchemy', up: true, icon: '⚖️', name: '三原質天秤',
    lv: { dmg: [25, 35, 50] }, text: l => `同一層用過硫、汞、鹽三張,全場爆出 ${l.dmg} 點(每層一次)` },
  { id: 'arLadder',    code: '煉金術_UP_6',  pool: 'alchemy', up: true, icon: '🪜', name: '七金屬階梯',
    lv: { need: [3, 3, 2], n: [2, 3, 4] }, text: l => `每施放 ${l.need} 次金屬牌,得 ${l.n} 枚金幣` },
  { id: 'arWheel',     code: '煉金術_UP_7',  pool: 'alchemy', up: true, icon: '⚙️', name: '嬗變之輪',
    lv: { k: [0.1, 0.15, 0.2] }, text: l => `施放金屬嬗變後 4 秒內傷害 +${Math.round(l.k * 100)}%` },
  { id: 'arAquaRegia', code: '煉金術_UP_8',  pool: 'alchemy', up: true, icon: '🧴', name: '王水瓶',
    lv: { p: [0.1, 0.15, 0.2] }, text: l => `技能命中時 ${Math.round(l.p * 100)}% 讓怪受傷 +15% 3 秒` },
  { id: 'arStoneShard',code: '煉金術_UP_9',  pool: 'alchemy', up: true, icon: '🔴', name: '賢者之石碎片',
    lv: { hp: [8, 12, 16] }, text: l => `施放大招後回 ${l.hp} 血` },
  { id: 'arGoldRatio', code: '煉金術_UP_10', pool: 'alchemy', up: true, icon: '📐', name: '黃金比例尺',
    lv: { k: [0.06, 0.1, 0.15] }, text: l => `身上有 50 枚以上金幣時,傷害 +${Math.round(l.k * 100)}%` }
);
