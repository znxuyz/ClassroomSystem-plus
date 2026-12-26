/* ============================================
   學生端 · 成就選單(遊戲大廳的成就:秘儀地城 46、卡牌收藏 6、拼圖指揮隊 5)

   成就**不放在遊戲裡面**:學生從左邊選單的「成就」進來看,
   遊戲大廳只在結算時告訴他「解鎖了什麼」。
   老師在這個班打開遊戲大廳才看得到這一頁(和遊戲大廳同一個開關)。
   3.42.0:卡牌收藏、拼圖指揮隊的成就(game: 'cards' / 'puzzle')只在那款遊戲開著時列出來
   (已經拿到的照樣顯示),徽章右上角標是哪一款遊戲;這兩款不送星塵,獎勵那一行寫「紀念徽章」。

   徽章圖:ARC_ACH_ART 列出已經放進 assets/arcade/ 的檔名(ach-<id>.png);
   沒有圖的先用 emoji。圖到了把 id 加進來就會換上,不用改別的地方。
============================================ */

const ARC_ACH_ART = [
  'alchemy1', 'allFour', 'allSix', 'astro1', 'awaken1', 'awaken4', 'cg10', 'cg50', 'cgH', 'cgSet',
  'cgSSR', 'cgUR', 'clean3', 'combo15', 'deep12', 'det30', 'dust1k', 'f10', 'f100', 'f15',
  'f25', 'f3', 'f5', 'f50', 'f70', 'f90', 'fate40', 'first', 'forge3', 'ganzhi1',
  'gate3', 'gradeS', 'gradeSSS', 'hex5', 'iching1', 'kill100', 'kill1k', 'kill300', 'noHit', 'pz1',
  'pz50', 'pzAll', 'pzRace', 'pzStar', 'relic15', 'relic8', 'rich', 'rune1', 'runs10', 'star50',
  'stone3', 'super30', 'tarot1', 'trade1', 'trial1', 'ult10', 'wuxing'
];
/* 3.44.0 起照難度分五級(銅銀金鑽石傳說),每一級的外框在 js/feature-tier-frames.js */
const ARC_ACH_TIER = TIER_NAMES;

Object.assign(StudentApp, {
  /* 要列出來的成就:遊戲關著(或還沒上架)的那一款,沒拿到的先不列(成就頁和分類鈕上的數字共用) */
  arcAchList(got) {
    got = got || new Set(((typeof ArcMeta !== 'undefined' && ArcMeta.data) || {}).achievements || []);
    const gameOn = g => !g || g === 'dungeon' || !(this.gameOff && this.gameOff(g));
    return ARC_ACHIEVEMENTS.filter(a => got.has(a.id) || gameOn(a.game));
  },

  /* 成就頁「遊戲大廳」那一類(分類分頁在 js/student/10-badges.js) */
  renderArcadeAchieve() {
    const s = this.student;
    if (!s) return this.pageEmpty('🏆', '資料還在讀', '等一下就好。');
    if (!ArcLobby.ready()) {
      ArcLobby.load().then(() => { if (this.tab === 'achieve') this.render(); });
      return this.pageEmpty('🏆', '正在讀取成就', '讀取你的冒險紀錄……');
    }
    const m = ArcMeta.data;
    const got = new Set(m.achievements || []);
    const all = this.arcAchList(got);
    const cardCtx = (typeof ArcAchCards !== 'undefined' && typeof CardGame !== 'undefined' && CardGame.st && !CardGame.st.demo) ? ArcAchCards.ctx(CardGame.st) : null;
    const GAME_TAG = { cards: '卡牌收藏', puzzle: '拼圖指揮隊' };
    const earned = all.filter(a => got.has(a.id)).reduce((t, a) => t + a.dust, 0);
    const pct = Math.round(got.size / all.length * 100);
    const owned = this.gameOwned('dungeon');

    const badge = a => {
      const art = ARC_ACH_ART.includes(a.id)
        ? `<img src="${ART_BASE}arcade/ach-${a.id}.png" alt="" loading="lazy">`
        : `<span>${a.icon}</span>`;
      return TierFrame.html(a.tier, art, { id: a.id });
    };
    const card = a => {
      const have = got.has(a.id);
      const pr = !have && a.prog ? a.prog(m, cardCtx) : null;
      const bar = pr ? `
        <div class="ach-prog" role="progressbar" aria-valuemin="0" aria-valuemax="${pr[1]}" aria-valuenow="${Math.min(pr[0], pr[1])}">
          <i style="width:${Math.min(100, Math.round(pr[0] / pr[1] * 100))}%"></i>
        </div>
        <small class="ach-prog-num">${Math.min(pr[0], pr[1])} / ${pr[1]}</small>` : '';
      return `
        <div class="ach-card ${have ? 'is-got' : ''}">
          ${badge(a)}
          <div class="ach-body">
            <b>${escapeHtml(a.name)}${GAME_TAG[a.game] ? ` <small class="ach-game">${GAME_TAG[a.game]}</small>` : ''}</b>
            <span class="ach-how">${escapeHtml(a.text)}</span>
            ${bar}
            <span class="ach-reward">${have ? '已解鎖 · ' : ''}${a.dust > 0 ? `✦ ${a.dust} 星塵` : '紀念徽章'}</span>
          </div>
        </div>`;
    };
    const groups = [1, 2, 3, 4, 5].map(t => {
      const list = all.filter(a => TierFrame.tier(a.tier) === t);
      if (!list.length) return '';
      const n = list.filter(a => got.has(a.id)).length;
      return `
        <section class="student-section">
          <div class="student-section-title">${ARC_ACH_TIER[t]} <small>${n} / ${list.length}</small></div>
          <div class="ach-grid">${list.map(card).join('')}</div>
        </section>`;
    }).join('');

    return `
      <section class="ach-hero">
        <div class="ach-hero-num"><strong>${got.size}</strong><span>/ ${all.length}</span></div>
        <div class="ach-hero-copy">
          <h2>成就</h2>
          <p>在遊戲大廳的遊戲裡達成條件就會解鎖。秘儀地城的成就會送星塵,卡牌收藏和拼圖指揮隊的是紀念徽章。</p>
          <div class="ach-prog is-big" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></div>
          <p class="ach-hero-note">已從成就拿到 ✦ ${earned} 星塵${owned ? '' : ' · 先到「遊戲大廳」開啟秘儀地城,就能開始收集'}</p>
          ${owned ? '' : `<button class="btn btn-accent" onclick="StudentApp.setTab('arcade')">去遊戲大廳</button>`}
        </div>
      </section>
      ${groups}`;
  }
});
