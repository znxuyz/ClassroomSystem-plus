/* ============================================================
   工坊的資料(3.95.0):三座熔爐的費用、30 件合成限定遺物
   ────────────────────────────────────────────
   配方來自美術庫的 forge-v1/recipes.json(GPT 建立)。代碼、檔名、配方組合不要改。
   一筆 = [代碼, 流派池, 素材一, 素材二, 名字, 額外加成]。
   · 合成限定遺物不在 ARC_RELICS 裡:掉落、商店、事件、獎勵都抽不到,只有合成爐做得出來。
   · 能力 = 兩件素材原本的能力(素材還在 G.relics 裡,記號 R.in)+ 額外加成(04y-fusion-fx.js)。
   · 圖:ART_BASE + 'arcade/relics/relic-<代碼>.webp';還沒畫好就用兩件素材的圖(ArcUI.relicIcon)。
   ============================================================ */

const ARC_FORGE_CFG = {
  upgrade: 40,                                  // 升級爐:一次
  fusion: 60,                                   // 合成爐:一次
  reforge: { base: 15, step: 10, max: 55 }      // 重鑄爐:同一層每用一次多 10,最多 55
};

const ARC_FUSION_ROWS = [
  ['fusionGen01', 'gen', 'dawnStone', 'turtle', '不滅玄武之心', '免死觸發後獲得20護盾，每層一次'],
  ['fusionGen02', 'gen', 'lavaCharm', 'frostPin', '冰炎雙極核心', '同一敵人3秒內先後受到火與冰傷時爆發半徑2格30傷害，每目標冷卻4秒'],
  ['fusionGen03', 'gen', 'eclipse', 'quiver', '月狩星匣', '月刃觸發時追加兩支各12傷害的星矢'],
  ['fusionGen04', 'gen', 'dreamNet', 'mirror', '琉璃返照網', '成功反射投射物時獲得4護盾，冷卻2秒'],
  ['fusionGen05', 'gen', 'mask', 'thunderRing', '無聲霆面', '靜止蓄力爆擊命中後追加一道26點雷擊，每次蓄力限一次'],
  ['fusionGen06', 'gen', 'compass', 'boneCup', '獵王骰盤', '每房首次命中被標記精英時額外發射3枚各10傷害的骨刺'],
  ['fusionGen07', 'gen', 'shadowCloak', 'windBoots', '逐影風靴', '位移後2秒移速增加0.4，不疊加'],
  ['fusionGen08', 'gen', 'greedPurse', 'styxCoin', '渡魂金囊', '消耗渡幣時額外獲得4護盾'],
  ['fusionGen09', 'gen', 'inkDrop', 'silverNeedle', '墨海縫星針', '銀線首次連上目標時在其腳下生成半徑1.8格墨池，減速35%持續2秒，冷卻4秒'],
  ['fusionGen10', 'gen', 'ashHeart', 'emberSeed', '餘燼蓮心', '擊敗燃燒中的敵人回2生命，冷卻3秒'],
  ['fusionGen11', 'gen', 'bell', 'warHorn', '破陣鳴鐘', '戰場號角震波命中時打斷範圍內可打斷敵人，每波一次'],
  ['fusionGen12', 'gen', 'copperDice', 'fateShard', '命運稜骰', '每房首次施法觸發命運的機率增加15個百分點'],
  ['fusionRune01', 'rune', 'isaNotch', 'hailCore', '永冬霰晶', 'Isa 成功凍結時追加3枚各6傷害的冰晶，冷卻2秒'],
  ['fusionRune02', 'rune', 'kenazWick', 'sowiloBadge', '白晝火印', '日輪脈衝命中帶燃燒印記的目標時追加16火傷，每次脈衝每目標一次'],
  ['fusionRune03', 'rune', 'uruzHorn', 'warBanner', '先鋒王角', '衝撞命中至少3名不同敵人時獲得8護盾，每次施法一次'],
  ['fusionTarot01', 'tarot', 'blankCard', 'wandMagi', '愚者奇杖', '每房首次大招追加3枚各12傷害的元素魔彈'],
  ['fusionTarot02', 'tarot', 'twinRing', 'twoVials', '戀人調和瓶', '調和區生成時立即給予6護盾，冷卻3秒'],
  ['fusionTarot03', 'tarot', 'wishBottle', 'sunFeather', '晨星願羽', '撿起星塵後下一次耀斑額外造成18傷害，最多儲存一次'],
  ['fusionIching01', 'iching', 'yinBlade', 'yangSoul', '兩儀斷月刃', '卦象爆炸同時含陰陽兩種爻時額外造成25傷害，每目標一次'],
  ['fusionIching02', 'iching', 'kanMirror', 'liSpark', '水火既濟鏡', '水鏡擋下子彈時放出3枚各8傷害的火星'],
  ['fusionIching03', 'iching', 'qianPivot', 'kunPillar', '天地鎮軸', '陣法石柱生成時給予8護盾，冷卻5秒'],
  ['fusionAstro01', 'astro', 'sunFlare', 'moonTide', '日蝕潮核', '潮汐護盾成功抵擋後下一次超新星傷害額外增加15個百分點，不疊加'],
  ['fusionAstro02', 'astro', 'marsBadge', 'cometBow', '赤星穿雲弓', '追加攻擊穿透命中第二名敵人時額外造成16傷害，每枚一次'],
  ['fusionAstro03', 'astro', 'twinStar', 'piscesBubble', '雙曜夢珠', '泡泡破裂時額外射出2枚各8傷害的追蹤星彈'],
  ['fusionGanzhi01', 'ganzhi', 'gzWheel', 'gzKeRing', '太極生剋盤', '相剋玉環的保護冷卻由8秒縮短為6秒'],
  ['fusionGanzhi02', 'ganzhi', 'gzBell', 'gzBrush', '五韻鳴毫', '相生使連擊首次跨過每個5的倍數時必響鈴，與原隨機響鈴合計每招最多一次'],
  ['fusionGanzhi03', 'ganzhi', 'gzRedCord', 'gzLock', '天地同心結', '8秒內交替施放天干五合與地支六合，回6能量，冷卻4秒'],
  ['fusionAlchemy01', 'alchemy', 'arCrucible', 'arAlembic', '白化蒸餾鼎', '白化後下一次引爆傷害額外增加15個百分點，不疊加'],
  ['fusionAlchemy02', 'alchemy', 'arRaven', 'arDove', '黑白翼契', '每層首次免傷觸發後，附近3格敵人減速35%持續3秒'],
  ['fusionAlchemy03', 'alchemy', 'arSilverMirror', 'arGoldLeaf', '鎏金碎冰鏡', '碎冰命中時獲得3護盾，全局冷卻2秒']
];
const ARC_FUSIONS = ARC_FUSION_ROWS.map(([id, pool, a, b, name, text]) => {
  const d = [a, b].map(x => ARC_RELICS.find(r => r.id === x));
  return { id, pool, of: [a, b], name, text: text.replace(/，/g, ','), fusion: true, icon: d.map(x => x.icon).join(''), rarity: Math.max(...d.map(x => x.rarity || 1)) };
});
const ARC_FUSION_BY = Object.fromEntries(ARC_FUSIONS.map(d => [d.id, d]));
/* 素材代碼 → 用到它的配方(每件素材只在一個配方裡) */
const ARC_FUSION_OF = Object.fromEntries(ARC_FUSIONS.flatMap(d => d.of.map(x => [x, d])));

/* 遺物代碼 → 定義(一般遺物和合成限定都找得到) */
const ARC_RELIC_BY = Object.fromEntries(ARC_RELICS.map(d => [d.id, d]));
function arcRelicDef(id) { return ARC_RELIC_BY[id] || ARC_FUSION_BY[id]; }
