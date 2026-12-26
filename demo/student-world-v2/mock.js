/* ============================================
   DEMO 的模擬資料與動作(不連任何資料庫、不寫回任何地方)
   ────────────────────────────────────────────
   規則沿用正式程式:
   · 守護獸階段看「累積積分」totalPoints(STAGE_THRESHOLDS 0 / 15 / 50 / 150)
   · 兌換扣的是「可用積分」currentPoints;星星另外算
   · 排行榜照累積積分排、同分同名次(Leaderboard.individual)
   · 技能果實價格、各階段效果、一人一顆(js/skills/01-defs.js);家具價格(assets/room/items-data.js)
   · 邏輯挑戰 35 組 × 10 題,沒有鎖關(docs/遊戲設計/邏輯挑戰.md 第 3 節)
   名字都是編的。
============================================ */
const ART = 'demo/student-world-v2/art/';   // 圖是 guardian-art 的,不進這個倉庫(.gitignore 擋著);tools/build-demo-world.sh 會放進來
const STAGE_NAMES = ['靈卵', '幼獸', '成獸', '守護神獸'], STAGE_THRESHOLDS = [0, 15, 50, 150], STAGE_KEY = ['egg', 'baby', 'adult', 'guardian'];
const stageOf = p => { let s = 0; STAGE_THRESHOLDS.forEach((t, i) => { if (p >= t) s = i; }); return s; };
const petImg = (pet, stage) => `${ART}pets/${pet}-${STAGE_KEY[stage]}.webp`;

const Mock = (() => {
  const me = { id: 's1', name: '林小安', seat: 7, pet: 'bear', petName: '墨墨', totalPoints: 128, currentPoints: 64, stars: 9 };
  const people = [
    ['s2', '陳雨晴', 'pegasus', 'guardian', 182], ['s3', '王柏宇', 'qilin', 'adult', 151], ['s4', '張以樂', 'rose', 'guardian', 151], ['s1'],
    ['s5', '李承恩', 'fenrir', 'adult', 117], ['s6', '黃芊芊', 'cat', 'guardian', 104], ['s7', '吳宥辰', 'leopard', 'adult', 96], ['s8', '劉品妤', 'dolphin', 'adult', 88],
    ['s9', '蔡子晴', 'unicorn', 'baby', 41], ['s10', '鄭宇翔', 'qilin', 'adult', 66], ['s11', '許書瑜', 'pegasus', 'guardian', 160], ['s12', '周承翰', 'fenrir', 'adult', 73]
  ].map(r => r[0] === 's1' ? { ...me, img: petImg(me.pet, stageOf(me.totalPoints)) } : { id: r[0], name: r[1], pet: r[2], img: `${ART}pets/${r[2]}-${r[3]}.webp`, totalPoints: r[4], stars: Math.round(r[4] / 14) });
  const groups = [{ name: '海豚隊', ids: ['s1', 's2', 's5', 's9'] }, { name: '雲豹隊', ids: ['s3', 's6', 's7', 's10'] }, { name: '黑熊隊', ids: ['s4', 's8', 's11', 's12'] }];

  /* 測驗:一份待作答、一份已交卷待結算、一份已結算 */
  const quizzes = [
    { id: 'q1', title: '數學 · 分數的加減', subj: '數學', due: '今天 16:00 前', mode: '一般', reward: '每題 2 分', status: 'open', questions: [
      { q: '3/8 + 2/8 = ?', a: ['5/8', '5/16', '1/8', '6/8'], ok: 0 },
      { q: '1/2 + 1/4 = ?', a: ['2/6', '3/4', '1/6', '2/4'], ok: 1 },
      { q: '5/6 − 1/3 = ?', a: ['4/3', '1/2', '4/6', '2/3'], ok: 1 },
      { q: '小明吃了一個披薩的 3/8,小華吃了 1/4,兩人一共吃了多少?', a: ['4/12', '5/8', '4/8', '1/2'], ok: 1 },
      { q: '7/10 − 2/5 = ?', a: ['5/5', '3/10', '1/2', '5/10'], ok: 1 }
    ] },
    { id: 'q2', title: '自然 · 植物的構造', subj: '自然', due: '老師結算中', mode: '搶答', status: 'sent', got: '4 / 5 題' },
    { id: 'q0', title: '國語 · 第三課生字', subj: '國語', due: '12/23 已結算', mode: '一般', status: 'done', got: '9 / 10 題', pts: 18 }
  ];
  const cut = { have: true, used: false };   // 技能果實「刪去」:作答時去掉一個錯的選項

  /* 邏輯挑戰:每組解了幾題(10 題算認識這位夥伴) */
  const solved = { 'S0-1': 10, 'S0-2': 10, 'S0-3': 10, 'S1-1': 10, 'S1-2': 10, 'S1-3': 7, 'S1-4': 3, 'S2-1': 2 };

  /* 徽章:拿到的、進度、掛在房間徽章牆的(最多 6 個) */
  const got = new Set(['hatch', 'grown', 'named', 'first', 'hand20', 'kinds5', 'day10', 'early', 'quiz1', 'hw1', 'shop1', 'furn5', 'team1', 'blk1', 'skill1', 'a:first', 'a:f3', 'a:f5', 'a:kill100']);
  const prog = { guardian: [128, 150], exp300: [212, 300], exp600: [212, 600], help10: [6, 10], streak5: [3, 5], hw20: [9, 20], blk10: [4, 10], war1: [0, 1], att20: [14, 20], 'a:f10': [7, 10], 'a:kill1k': [430, 1000] };
  const wall = ['grown', 'hand20', 'quiz1', 'first', 'early', 'a:f5'];
  const newBadge = 'skill1';

  /* 兌換 */
  const ownedFruits = new Set(['quiz_cut']);
  const ownedRoom = new Set(['rug', 'bowl', 'water', 'plant', 'bed']);
  const pending = [];

  const notes = [
    { t: '老師幫你加了 3 分(舉手發言)', when: '10 分鐘前', icon: 'star' },
    { t: '新的測驗:數學 · 分數的加減', when: '今天 08:12', icon: 'tower' },
    { t: '你拿到新徽章「第一次用技能」', when: '昨天', icon: 'gallery' },
    { t: '島嶼公告:版本 ' + DEMO_DATA.version + ' 更新了', when: '12/26', icon: 'dock' }
  ];

  return {
    me, people, groups, quizzes, cut, solved, got, prog, wall, newBadge, ownedFruits, ownedRoom, pending, notes,
    stage: () => stageOf(me.totalPoints),
    /* 排行榜:照正式的 Leaderboard.individual —— 累積積分高到低、同分同名次、同分照名字排 */
    rankIndividual() {
      const rows = [...people].sort((a, b) => b.totalPoints - a.totalPoints || a.name.localeCompare(b.name, 'zh-Hant'));
      let last = null, lr = 0; return rows.map((s, i) => { const r = s.totalPoints === last ? lr : i + 1; last = s.totalPoints; lr = r; return { ...s, score: s.totalPoints, rank: r }; });
    },
    rankGroups() {
      const by = groups.map(g => ({ id: g.name, name: g.name, score: g.ids.reduce((a, id) => a + people.find(p => p.id === id).totalPoints, 0), img: people.find(p => p.id === g.ids[0]).img, ids: g.ids }));
      by.sort((a, b) => b.score - a.score); let last = null, lr = 0; return by.map((g, i) => { const r = g.score === last ? lr : i + 1; last = g.score; lr = r; return { ...g, rank: r }; });
    },
    rankStars() {
      const rows = people.filter(p => p.stars > 0).sort((a, b) => b.stars - a.stars || a.name.localeCompare(b.name, 'zh-Hant'));
      let last = null, lr = 0; return rows.map((s, i) => { const r = s.stars === last ? lr : i + 1; last = s.stars; lr = r; return { ...s, score: s.stars, rank: r }; });
    },
    /* 模擬兌換:只改這一頁記憶體裡的數字,重新整理就回到原樣 */
    buy(kind, item, cur) {
      const price = cur === 'star' ? item.star : item.price, have = cur === 'star' ? me.stars : me.currentPoints;
      if (have < price) return { ok: false, why: cur === 'star' ? `還差 ${price - have} 顆星星` : `還差 ${price - have} 點` };
      if (cur === 'star') me.stars -= price; else me.currentPoints -= price;
      if (kind === 'fruit') ownedFruits.add(item.id); else ownedRoom.add(item.id);
      pending.push({ kind, id: item.id, cur, price });
      return { ok: true };
    }
  };
})();
