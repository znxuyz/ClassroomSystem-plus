/* ============================================
   天賦樹(3.11.0):基礎修練併進來,做到第 100 層
   ────────────────────────────────────────────
   十段,每段對應 10 層(通關 0、10、20…90 層開放):
     · 小天賦:每條路 3 格,每格最多 3 級(護甲那一格只有 1 級),就是以前的「基礎修練」
     · 大天賦:每條路 1 格,玩法效果;有「系列」的(堅盾開局 I、II…)效果會疊加
     · 核心天賦:一段一格,同一段任一條路的大天賦點亮後才能點
   最後一格「無盡星輝」給全部點完的學生繼續花星塵。
   流派的強化另外放在「流派覺醒」(3.13.0):看總通關層數,10 / 30 / 60 / 90 層開一階,
   每一階點一次六派一起學會(data.awaken = 點了幾階)。

   玩法效果一律用 T_ 開頭的屬性(T_ShieldGain…)放進開局屬性,
   同一系列兩格就是兩個數字相加;引擎用 G.stat('T_…') 讀。
   T_ 屬性不會被遺物加成,遺物也不會給。
============================================ */

const ARC_TAL_LANES = { life: '生命', might: '力量', arcane: '秘儀' };

/* 小天賦的屬性名字和數字怎麼寫 */
const ARC_TAL_STAT = (() => {
  const r = v => Math.round(v * 1000) / 1000;
  const pct = v => (v >= 0 ? '+' : '') + r(v * 100) + '%';
  const plus = v => (v >= 0 ? '+' : '') + r(v);
  return {
    Max_HP: ['最大生命', plus],
    Base_Attack_Multiplier: ['攻擊', pct],
    Crit_Rate: ['爆擊率', pct],
    Crit_Damage: ['爆擊傷害', pct],
    Room_Shield: ['每間房開頭護盾', plus],
    startShield: ['每層開頭護盾', plus],
    Armor: ['護甲', plus],
    Elemental_Resistance: ['元素抗性', pct],
    startEnergy: ['每層開頭能量', plus],
    Energy_Max: ['能量上限', plus],
    Draw_Delay: ['補牌延遲', v => r(v) + ' 秒'],
    Move_Speed: ['移動速度', plus],
    CC_Duration_Multiplier: ['控場時間', pct],
    Terrain_Duration_Multiplier: ['地形持續', pct],
    Hand_Capacity: ['手牌上限', plus],
    Free_Reroll: ['每層免費重洗', v => '+' + r(v) + ' 次'],
    Auto_Aim_Radius: ['自動瞄準範圍', v => '+' + r(v) + ' 格'],
    Time_Stop_Intensity: ['子彈時間敵人變慢', pct]
  };
})();

/* 每段的開放層數與價錢 */
const ARC_TAL_STAGES = [...Array(10)].map((_, k) => ({ gate: k * 10, base: 15 + 5 * k, big: 120 + 42 * k, core: 300 + 66 * k }));

const ARC_TREE = (() => {
  const tierOf = k => k < 3 ? 0 : k < 6 ? 1 : 2;
  const HP = [2, 3, 4], ATK = [0.01, 0.02, 0.03];
  const LIFE_MID = [['Room_Shield', 2], ['Elemental_Resistance', 0.008], ['startShield', 3], ['Room_Shield', 2], ['Armor', 1, 1],
    ['Elemental_Resistance', 0.008], ['startShield', 3], ['Room_Shield', 2], ['Elemental_Resistance', 0.008], ['Armor', 1, 1]];
  const MIGHT_MID = [['Crit_Rate', 0.005], ['Crit_Damage', 0.03], ['Crit_Rate', 0.005], ['Crit_Damage', 0.03], ['Crit_Rate', 0.008],
    ['Crit_Damage', 0.04], ['Crit_Rate', 0.008], ['Crit_Damage', 0.04], ['Crit_Rate', 0.008], ['Crit_Damage', 0.04]];
  const ARC = [
    [['startEnergy', 2], ['Move_Speed', 0.05], ['startEnergy', 2]],
    [['Auto_Aim_Radius', 0.1], ['CC_Duration_Multiplier', 0.02], ['Terrain_Duration_Multiplier', 0.02]],
    [['Energy_Max', 3], ['startEnergy', 2], ['Auto_Aim_Radius', 0.1]],
    [['CC_Duration_Multiplier', 0.02], ['Move_Speed', 0.05], ['Terrain_Duration_Multiplier', 0.02]],
    [['startEnergy', 2], ['Energy_Max', 3], ['Auto_Aim_Radius', 0.1]],
    [['Terrain_Duration_Multiplier', 0.02], ['CC_Duration_Multiplier', 0.02], ['startEnergy', 2]],
    [['Energy_Max', 3], ['Move_Speed', 0.05], ['Auto_Aim_Radius', 0.1]],
    [['startEnergy', 2], ['CC_Duration_Multiplier', 0.02], ['Terrain_Duration_Multiplier', 0.02]],
    [['Energy_Max', 3], ['Auto_Aim_Radius', 0.1], ['startEnergy', 2]],
    [['CC_Duration_Multiplier', 0.02], ['Terrain_Duration_Multiplier', 0.02], ['Energy_Max', 3]]
  ];
  /* 大天賦:[名字, 效果, 屬性, 系列] */
  const BIG = {
    life: [
      ['堅盾開局 I', '每層開頭先有 15 護盾', { startShield: 15 }, '堅盾開局'],
      ['厚盾 I', '每次獲得護盾,量 +15%', { T_ShieldGain: 0.15 }, '厚盾'],
      ['不屈 I', '每層一次:生命歸零時改回 30% 生命,2 秒無敵', { T_Revive: 0.3 }, '不屈'],
      ['堅盾開局 II', '每層開頭護盾再 +20(合計 35)', { startShield: 20 }, '堅盾開局'],
      ['反震護盾', '護盾被打破時震開身邊的怪:20 點傷害並擊退', { T_ShieldBurst: 20 }, ''],
      ['厚盾 II', '每次獲得護盾,量再 +15%(合計 +30%)', { T_ShieldGain: 0.15 }, '厚盾'],
      ['吸取', '每擊殺 5 隻怪回 1 生命', { T_KillHeal: 1 }, ''],
      ['不屈 II', '倒下時改回 50% 生命(還是每層一次)', { T_Revive: 0.2 }, '不屈'],
      ['以盾為矛', '身上有護盾時攻擊 +8%', { T_ShieldAtk: 0.08 }, ''],
      ['守護神獸', '身上有護盾時受到的傷害 -15%', { T_ShieldDR: 0.15 }, '']],
    might: [
      ['鷹眼 I', '自動瞄準範圍 +1.5 格;追蹤彈找敵人的距離 +30%', { Auto_Aim_Radius: 1.5, T_Seek: 0.3 }, '鷹眼'],
      ['衝鋒陷陣 I', '衝撞、突刺、躍擊類技能打中會擊退(Boss 不吃),傷害 +15%', { T_DashKnock: 1, T_DashDmg: 0.15 }, '衝鋒陷陣'],
      ['時之長息 I', '大招的子彈時間 +0.5 秒', { T_UltTime: 0.5 }, '時之長息'],
      ['獵首 I', '對精英、小 Boss、大 Boss 傷害 +10%', { T_EliteDmg: 0.1 }, '獵首'],
      ['鷹眼 II', '追蹤彈打中後,再去找下一隻怪(每顆一次)', { T_Bounce: 1 }, '鷹眼'],
      ['衝鋒陷陣 II', '衝撞類技能結束時,落點多一圈 12 點震波', { T_DashWave: 12 }, '衝鋒陷陣'],
      ['乘勝追擊', '打空韌性條的怪受到傷害 +15%', { T_BrokenDmg: 0.15 }, ''],
      ['獵首 II', '對精英和 Boss 傷害再 +10%(合計 +20%)', { T_EliteDmg: 0.1 }, '獵首'],
      ['背水', '生命低於 30% 時傷害 +15%', { T_LowHpDmg: 0.15 }, ''],
      ['時之長息 II', '大招子彈時間再 +0.5 秒,敵人變慢的程度 +5%', { T_UltTime: 0.5, Time_Stop_Intensity: 0.05 }, '時之長息']],
    arcane: [
      ['蓄勢待發 I', '每層開頭能量 +20', { startEnergy: 20 }, '蓄勢待發'],
      ['星環延展 I', '環繞自身的技能持續時間 +20%', { T_Orbit: 0.2 }, '星環延展'],
      ['博學 I', '手牌上限 +1', { Hand_Capacity: 1 }, '博學'],
      ['充能', '打中怪的能量從 2 變 3', { T_HitEnergy: 1 }, ''],
      ['星環延展 II', '環繞時間再 +20%,擊退力道 +50%', { T_Orbit: 0.2, T_OrbitKnock: 0.5 }, '星環延展'],
      ['大招迴響', '放完大招 3 秒內,每擊殺 1 隻怪返還 4 能量(一次最多 20)', { T_UltRefund: 4 }, ''],
      ['蓄勢待發 II', '每層開頭能量再 +20(合計 +40,接近一次大招)', { startEnergy: 20 }, '蓄勢待發'],
      ['省力', '大招只要 42 能量(原本 50)', { T_UltCost: 8 }, ''],
      ['星環延展 III', '每個環繞技能多 1 顆環繞物', { T_OrbitExtra: 1 }, '星環延展'],
      ['博學 II', '手牌上限再 +1(到 7 張上限)', { Hand_Capacity: 1 }, '博學']]
  };
  const CORE = [
    ['有備而來 I', '每層開頭先選 1 件遺物(三選一,銅或銀)', { T_StartRelics: 1, T_StartTier: 1 }, '有備而來'],
    ['慧眼識寶 I', '打完每間房的遺物從 3 選 1 變成 4 選 1', { T_OfferN: 1 }, '慧眼識寶'],
    ['有備而來 II', '每層開頭選 2 件遺物,可能出金', { T_StartRelics: 1, T_StartTier: 1 }, '有備而來'],
    ['再看看', '每層一次,可以把遺物選項整組重抽', { T_RelicReroll: 1 }, ''],
    ['天機', '每層可以免費整手重洗 1 次', { Free_Reroll: 1 }, ''],
    ['有備而來 III', '每層開頭選 3 件遺物,可能出幻彩', { T_StartRelics: 1, T_StartTier: 1 }, '有備而來'],
    ['慧眼識寶 II', '金、幻彩遺物出現的機率提高一半', { T_Luck: 0.5 }, '慧眼識寶'],
    ['老主顧', '每層開頭 30 金幣,商店打 9 折', { T_StartGold: 30, T_ShopOff: 0.1 }, ''],
    ['餘威', '放完大招 1.5 秒無敵', { T_UltInvuln: 1.5 }, ''],
    ['有備而來 IV', '開局選的遺物裡,至少一件是金或幻彩', { T_StartGood: 1 }, '有備而來']
  ];
  const N = [];
  let prevCore = 'root';
  ARC_TAL_STAGES.forEach((S, k) => {
    const t = tierOf(k);
    const smalls = {
      life: [['Max_HP', HP[t]], LIFE_MID[k], ['Max_HP', HP[t]]],
      might: [['Base_Attack_Multiplier', ATK[t]], MIGHT_MID[k], ['Base_Attack_Multiplier', ATK[t]]],
      arcane: ARC[k]
    };
    Object.keys(ARC_TAL_LANES).forEach(ln => {
      let prev = prevCore;
      smalls[ln].forEach(([key, per, mx], i) => {
        mx = mx || 3;
        const id = `s${k}${ln}${i}`;
        N.push({ id, kind: 'small', lane: ln, stage: k, key, per, max: mx, base: mx === 1 ? S.base * 4 : S.base,
                 need: prev, gate: S.gate, name: ARC_TAL_STAT[key][0] });
        prev = id;
      });
      const b = BIG[ln][k];
      N.push({ id: `b${k}${ln}`, kind: 'big', lane: ln, stage: k, name: b[0], text: b[1], mod: b[2], series: b[3],
               max: 1, base: S.big, need: prev, gate: S.gate });
    });
    const c = CORE[k];
    N.push({ id: `c${k}`, kind: 'core', stage: k, name: c[0], text: c[1], mod: c[2], series: c[3], max: 1, base: S.core,
             needAny: Object.keys(ARC_TAL_LANES).map(l => `b${k}${l}`), gate: S.gate });
    prevCore = `c${k}`;
  });
  N.push({ id: 'end', kind: 'end', stage: 10, name: '無盡星輝', text: '每級最大生命 +3、攻擊 +1%',
           per: { Max_HP: 3, Base_Attack_Multiplier: 0.01 }, max: 30, base: 800, need: prevCore, gate: 100 });
  return N;
})();

/* 流派覺醒(3.13.0):看總通關層數(data.cleared),每一階點一次六派一起學會。
   每派每階一格,只在用那一派的時候有作用(T_ 屬性的名字都帶流派)。
   3.11.0 的「流派天賦」是每派分開、看那一派自己的層數(x_ 開頭的格子),改版時退星塵。 */
const ARC_AWAKEN_GATE = [10, 30, 60, 90];
const ARC_AWAKEN_COST = [500, 1200, 2500, 4000];
const ARC_AWAKEN_NAME = ['第一覺醒', '第二覺醒', '第三覺醒', '第四覺醒'];
const ARC_SCHOOL_TALENTS = (() => {
  const T = {
    rune: [['碎岩', '打韌性條削得多 15%', { T_rune_Tough: 0.15 }],
           ['金符', '金幣加成從每 50 金幣 +3% 變 +4%(上限一樣 +60%)', { T_rune_Gold: 0.01 }],
           ['超擊破', '超擊破傷害 +30%', { T_rune_Super: 0.3 }],
           ['符文共鳴', '每擊破一隻怪回 6 能量', { T_rune_Break: 6 }]],
    tarot: [['多重命運', '每次出牌 10% 機率多打一段', { T_tarot_Extra: 0.1 }],
            ['命運加冕', '爆擊多出的那一段傷害 +25%', { T_tarot_Crit: 0.25 }],
            ['大牌', '大招的段數 +1', { T_tarot_Ult: 1 }],
            ['世界', '爆擊率 +8%(爆擊就是多一段)', { T_tarot_World: 0.08 }]],
    iching: [['爻象綿長', '怪身上陰陽的倒數從 7 秒變 8.5 秒', { T_iching_Time: 1.5 }],
             ['陰陽調和', '三陰三陽成卦的傷害從 1.5 倍變 1.9 倍', { T_iching_Full: 0.4 }],
             ['卦象擴散', '陰陽爆開時 30% 機率把一爻傳到旁邊的怪', { T_iching_Spread: 0.3 }],
             ['八卦連環', '成卦時,旁邊 3 格內的怪各記一陰一陽', { T_iching_Chain: 1 }]],
    astro: [['餘溫', '每間戰鬥房開頭熱度 20,熱度降得慢 20%', { T_astro_Warm: 20 }],
            ['星火', '追加攻擊從熱度 40 改成 35 就開始', { T_astro_Early: 5 }],
            ['超新星', '熱度滿的超新星傷害 +30%', { T_astro_Nova: 0.3 }],
            ['恆星不滅', '超新星之後熱度從 40 開始,不用等 3 秒', { T_astro_Star: 40 }]],
    ganzhi: [['生生不息', '五行相生連擊斷掉的時間多 1.5 秒', { T_ganzhi_Window: 1.5 }],
             ['五行加護', '連擊每多一段傷害再 +3%(最多 +15%)', { T_ganzhi_Chain: 0.03 }],
             ['三合', '連擊到 10 段時回 10 能量', { T_ganzhi_Three: 10 }],
             ['五行歸元', '連擊時間到斷掉時,只掉一半段數', { T_ganzhi_Keep: 0.5 }]],
    alchemy: [['緩釋', '燃燒、中毒等持續傷害多 1 秒', { T_alch_Slow: 1 }],
              ['催化', '引爆持續傷害的傷害 +20%', { T_alch_Det: 0.2 }],
              ['傳染', '傳染的範圍 +1 格', { T_alch_Spread: 1 }],
              ['賢者之石', '怪身上每多一種持續傷害,持續傷害再 +10%', { T_alch_Stone: 0.1 }]]
  };
  const out = [];
  Object.keys(T).forEach(sc => T[sc].forEach((x, i) => out.push({
    id: `w_${sc}${i}`, kind: 'school', school: sc, tier: i, name: x[0], text: x[1], mod: x[2]
  })));
  return out;
})();

/* 3.11.0 的流派天賦(每派分開買)價錢:改成流派覺醒時退星塵用 */
const ARC_OLD_SCHOOL_TAL_COST = [500, 1200, 2500];

/* 第 lv 級要多少星塵 */
function arcTalCost(n, lv) {
  if (n.kind === 'small' && n.max > 1) return n.base * lv;
  if (n.kind === 'end') return n.base + 80 * (lv - 1);
  return n.base;
}
function arcTalNode(id) { return ARC_TREE.find(n => n.id === id) || null; }

/* 舊的 9 格天賦和 5 種基礎修練(3.10 以前)的價錢:改版時全額退星塵用 */
const ARC_OLD_TALENT_COST = { hp1: 30, hp2: 70, arm1: 120, atk1: 30, crit1: 70, atk2: 120, draw1: 30, en1: 70, hand1: 160 };
const ARC_OLD_TRAIN = { hp: [40, 20], atk: [50, 25], shield: [40, 20], crit: [60, 30], energy: [40, 20] };
