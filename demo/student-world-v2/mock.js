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
  const me = { id: 's1', name: '林小安', seat: 7, pet: 'bear', petName: '墨墨', totalPoints: 128, currentPoints: 64, stars: 9, starsEarned: 9 };
  const people = [
    ['s2', '陳雨晴', 'pegasus', 'guardian', 182], ['s3', '王柏宇', 'qilin', 'adult', 151], ['s4', '張以樂', 'rose', 'guardian', 151], ['s1'],
    ['s5', '李承恩', 'fenrir', 'adult', 117], ['s6', '黃芊芊', 'cat', 'guardian', 104], ['s7', '吳宥辰', 'leopard', 'adult', 96], ['s8', '劉品妤', 'dolphin', 'adult', 88],
    ['s9', '蔡子晴', 'unicorn', 'baby', 41], ['s10', '鄭宇翔', 'qilin', 'adult', 66], ['s11', '許書瑜', 'pegasus', 'guardian', 160], ['s12', '周承翰', 'fenrir', 'adult', 73]
  ].map(r => r[0] === 's1' ? { ...me, img: petImg(me.pet, stageOf(me.totalPoints)) } : { id: r[0], name: r[1], pet: r[2], img: `${ART}pets/${r[2]}-${r[3]}.webp`, totalPoints: r[4], stars: Math.round(r[4] / 14), starsEarned: Math.round(r[4] / 14) });
  const groups = [{ name: '海豚隊', ids: ['s1', 's2', 's5', 's9'] }, { name: '雲豹隊', ids: ['s3', 's6', 's7', 's10'] }, { name: '黑熊隊', ids: ['s4', 's8', 's11', 's12'] }];

  /* 測驗:一份待作答、一份已交卷待結算、一份已結算 */
  /* 測驗:欄位照正式版(js/student/02-tabs.js renderQuizTab)。對錯不會當場說,老師結算後才看到成績 */
  const quizzes = [
    { id: 'q1', title: '數學 · 分數的加減', dueDate: '12/27', scoreMode: 'normal', status: 'open', questions: [
      { q: '3/8 + 2/8 = ?', a: ['5/8', '5/16', '1/8', '6/8'], ok: 0 },
      { q: '1/2 + 1/4 = ?', a: ['2/6', '3/4', '1/6', '2/4'], ok: 1 },
      { q: '5/6 − 1/3 = ?', a: ['4/3', '1/2', '4/6', '2/3'], ok: 1 },
      { q: '小明吃了一個披薩的 3/8,小華吃了 1/4,兩人一共吃了多少?', a: ['4/12', '5/8', '4/8', '1/2'], ok: 1 },
      { q: '7/10 − 2/5 = ?', a: ['5/5', '3/10', '1/2', '5/10'], ok: 1 }
    ] },
    { id: 'q3', title: '英語 · 動物單字', dueDate: '', scoreMode: 'perQuestion', topN: 5, status: 'open', questions: [
      { q: 'bear 是哪一種動物?', a: ['熊', '鹿', '鳥', '魚'], ok: 0 },
      { q: '「海豚」的英文是?', a: ['dolphin', 'tiger', 'rabbit', 'monkey'], ok: 0 },
      { q: 'owl 是哪一種動物?', a: ['老鷹', '貓頭鷹', '鴨子', '孔雀'], ok: 1 }
    ] },
    { id: 'q2', title: '自然 · 植物的構造', dueDate: '12/26', scoreMode: 'normal', status: 'sent', n: 5 },
    { id: 'q0', title: '國語 · 第三課生字', dueDate: '12/23', scoreMode: 'normal', status: 'done', n: 10, awarded: 18 }
  ];
  const cut = { have: true, left: 3 };   // 成獸:每週 3 次、一次去掉 1 個(js/skills/01-defs.js quiz_cut)   // 技能果實「刪去」:作答時去掉一個錯的選項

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

  /* 蜂巢戰紀(docs/遊戲設計/蜂巢戰紀.md):六角格地圖、各組從基地出發,只能打「和自己組領地相鄰」的格子;
     答對一題替自己組在那一格加佔領分,湊滿門檻就拿下;沒有「防守」,被搶只能搶回來;
     答題不加個人積分,每週結算依佔領格數給整組加分(預設 +5 / +3 / +1,同分同名次) */
  const war = (() => {
    const R = 3, G = [{ name: '海豚隊', c: '#2fa4c9', base: [-3, 0] }, { name: '雲豹隊', c: '#e0913a', base: [3, -3] }, { name: '黑熊隊', c: '#6b5a8e', base: [0, 3] }];
    const dist = (a, b) => (Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[0] + a[1] - b[0] - b[1])) / 2;
    const tiles = [];
    for (let q = -R; q <= R; q++) for (let r = -R; r <= R; r++) if (Math.abs(q + r) <= R) {
      let owner = null; G.forEach((g, i) => { const d = dist([q, r], g.base); if (d <= (i === 0 ? 2 : i === 1 ? 2 : 1) && (owner == null || d < dist([q, r], G[owner].base))) owner = i; });
      if (q === -1 && r === 2) owner = 0; if (q === 1 && r === -1) owner = null;
      tiles.push({ id: `h${q}_${r}`, q, r, owner, base: G.findIndex(g => g.base[0] === q && g.base[1] === r), prog: {} });
    }
    const T = id => tiles.find(t => t.id === id);
    T('h0_0').prog = { 0: 2, 1: 1 }; T('h-1_1').prog = { 0: 1 }; T('h1_-1').prog = { 1: 2 }; T('h0_1').prog = { 2: 1, 0: 1 };
    const qs = [{ q: '36 × 4 = ?', a: ['124', '144', '134', '154'], ok: 1 }, { q: '一盒有 12 顆蛋,5 盒有幾顆?', a: ['50', '60', '62', '17'], ok: 1 }, { q: '0.4 + 0.25 = ?', a: ['0.29', '0.65', '0.6', '6.5'], ok: 1 }, { q: '下面哪一個是質數?', a: ['21', '27', '29', '33'], ok: 2 }];
    T('h0_2').prog = { 0: 2, 2: 1 };   // 黑熊隊的地,你們正在搶
    tiles.forEach((t, k) => { if (Object.keys(t.prog).length) t.ends = Date.now() + (40 + k % 5 * 10) * 1000; });   // 有分數的格子都在爭奪中(真的規則:分數只存在一場爭奪裡)
    return { weekly: false, groups: G, my: 0, threshold: 3, battle: 90, tiles, qs, qi: 0, running: true, reward: [5, 3, 1] };
  })();

  /* 作業(js/student/08-homework.js):期限、已繳交 / 已逾期、繳交可得分數、再傳一次會換成新的那一份、檔名自動改、最大 50MB */
  const homework = [
    { id: 'hw1', name: '「我的家鄉」小書', desc: '畫 4 頁介紹家鄉的小書,拍照或掃描上傳', due: '2027-01-08', pts: 3, sub: null },
    { id: 'hw2', name: '自然觀察紀錄', desc: '觀察一種植物一週,寫下每天的變化', due: '2026-12-24', pts: 2, sub: { fileName: '五年三班07_自然觀察紀錄.jpg', at: '12/23 19:42' } },
    { id: 'hw3', name: '寒假閱讀心得', desc: '讀完一本書,寫 300 字心得', due: '2026-12-20', pts: 2, sub: null, overdue: true }
  ];

  /* 積木冒險(docs/遊戲設計/積木冒險.md):關卡照順序,上一關拿到至少一顆星才解鎖;老師勾「隨時可挑戰」的不鎖;
     每關最多 3 顆星(可以一直往上),分數一人一關只發一次;交了以後老師端重判才算 */
  const blocks = [
    { id: 'b1', name: '開機打招呼', spec: '開機時顯示愛心,再捲動你的名字', pts: 5, stars: 3, paid: true },
    { id: 'b2', name: '計步器', spec: '搖一下就加一,按 A 顯示步數', pts: 5, stars: 1, paid: true },
    { id: 'b3', name: '心跳燈', spec: '愛心一大一小,一直重複', pts: 5, stars: 0 },
    { id: 'b4', name: '猜拳機', spec: '搖一下隨機出剪刀、石頭或布', pts: 8, stars: 0 },
    { id: 'b5', name: '自己畫畫', spec: 'LED 圖案自己畫,畫三張輪流顯示', pts: 3, stars: 0, free: true }
  ];
  const bkUnlocked = i => i === 0 || blocks[i].free || blocks[i - 1].stars > 0;

  /* 獎品(js/student/02-tabs.js prizeCard):積分或星星兩種價錢、庫存、已兌完;一般獎品要等老師確認(處理中) */
  const prizes = [
    { id: 'p1', name: '免寫一次作業', icon: '📝', desc: '可以少寫一次回家作業(老師決定哪一次)', price: 30, star: 0, stock: 3 },
    { id: 'p2', name: '換座位一天', icon: '🪑', desc: '自己選一天坐想坐的位子', price: 40, star: 6, stock: null },
    { id: 'p3', name: '小餅乾', icon: '🍪', desc: '老師準備的小點心', price: 15, star: 0, stock: 8 },
    { id: 'p4', name: '當一天小老師', icon: '🎓', desc: '幫老師發作業、帶早自習', price: 80, star: 0, stock: 1 },
    { id: 'p5', name: '貼紙一張', icon: '⭐', desc: '守護獸貼紙,隨機一款', price: 10, star: 2, stock: 0 }
  ];
  const prizeWait = new Set(['p3']);

  const notes = [
    { t: '老師幫你加了 3 分(舉手發言)', when: '10 分鐘前', icon: 'star' },
    { t: '新的測驗:數學 · 分數的加減', when: '今天 08:12', icon: 'tower' },
    { t: '你拿到新徽章「第一次用技能」', when: '昨天', icon: 'gallery' },
    { t: '島嶼公告:版本 ' + DEMO_DATA.version + ' 更新了', when: '12/26', icon: 'dock' }
  ];

  return {
    me, people, groups, quizzes, cut, solved, got, prog, wall, newBadge, ownedFruits, ownedRoom, pending, notes, war, homework, blocks, bkUnlocked, prizes, prizeWait,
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
      /* 星星榜排「總共拿到幾顆」,不是餘額:花掉星星不會掉名次(js/feature-leaderboard.js) */
      const E = p => p.id === me.id ? me.starsEarned : p.starsEarned;
      const rows = people.filter(p => E(p) > 0).sort((a, b) => E(b) - E(a) || a.name.localeCompare(b.name, 'zh-Hant'));
      let last = null, lr = 0; return rows.map((s, i) => { const r = E(s) === last ? lr : i + 1; last = E(s); lr = r; return { ...s, score: E(s), rank: r }; });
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
