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
  'cgSet2', 'cgSSR', 'cgUR', 'clean3', 'combo15', 'deep12', 'det30', 'dust1k', 'f10', 'f100',
  'f15', 'f25', 'f3', 'f5', 'f50', 'f70', 'f90', 'fate40', 'first', 'forge3',
  'ganzhi1', 'gate3', 'gradeS', 'gradeSSS', 'hex5', 'iching1', 'kill100', 'kill1k', 'kill300', 'noHit',
  'pz1', 'pz150', 'pz50', 'pzAll', 'pzRace', 'pzStar', 'relic15', 'relic8', 'rich', 'rune1',
  'runs10', 'star50', 'stone3', 'super30', 'tarot1', 'tower120', 'trade1', 'trial1', 'ult10', 'wuxing'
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

  /* 成就頁「遊戲大廳」那一類的資料(3.51.0 抽出來:原本那一頁和島上的展示館共用)。
     還沒讀到就開始讀,先回 null。 */
  arcadeAch() {
    if (!this.student) return null;
    if (!ArcLobby.ready()) {
      ArcLobby.load().then(() => { if (this.tab === 'achieve') this.render(); });
      return null;
    }
    const m = ArcMeta.data;
    const got = new Set(m.achievements || []);
    const all = this.arcAchList(got);
    const cardCtx = (typeof ArcAchCards !== 'undefined' && typeof CardGame !== 'undefined' && CardGame.st && !CardGame.st.demo) ? ArcAchCards.ctx(CardGame.st) : null;
    const GAME_TAG = { cards: '卡牌收藏', puzzle: '拼圖指揮隊' };
    const item = a => {
      const have = got.has(a.id);
      const art = ARC_ACH_ART.includes(a.id)
        ? `<img src="${ART_BASE}arcade/ach-${a.id}.png" alt="" loading="lazy">`
        : `<span>${a.icon}</span>`;
      const badgeHtml = TierFrame.html(a.tier, art, { id: a.id });
      const pr = !have && a.prog ? a.prog(m, cardCtx) : null;
      const bar = pr ? `
        <div class="ach-prog" role="progressbar" aria-valuemin="0" aria-valuemax="${pr[1]}" aria-valuenow="${Math.min(pr[0], pr[1])}">
          <i style="width:${Math.min(100, Math.round(pr[0] / pr[1] * 100))}%"></i>
        </div>
        <small class="ach-prog-num">${Math.min(pr[0], pr[1])} / ${pr[1]}</small>` : '';
      return {
        id: a.id, got: have, name: a.name, badgeHtml,
        cardHtml: `
        <div class="ach-card ${have ? 'is-got' : ''}">
          ${badgeHtml}
          <div class="ach-body">
            <b>${escapeHtml(a.name)}${GAME_TAG[a.game] ? ` <small class="ach-game">${GAME_TAG[a.game]}</small>` : ''}</b>
            <span class="ach-how">${escapeHtml(a.text)}</span>
            ${bar}
            <span class="ach-reward">${have ? '已解鎖 · ' : ''}${a.dust > 0 ? `✦ ${a.dust} 星塵` : '紀念徽章'}</span>
          </div>
        </div>`
      };
    };
    const sections = [1, 2, 3, 4, 5].map(t => {
      const items = all.filter(a => TierFrame.tier(a.tier) === t).map(item);
      return { name: ARC_ACH_TIER[t], got: items.filter(x => x.got).length, items };
    }).filter(x => x.items.length);
    return {
      n: got.size, total: all.length, sections, owned: this.gameOwned('dungeon'),
      earned: all.filter(a => got.has(a.id)).reduce((t, a) => t + a.dust, 0)
    };
  },

  /* 成就頁「遊戲大廳」那一類(分類分頁在 js/student/10-badges.js) */
  renderArcadeAchieve() {
    if (!this.student) return this.pageEmpty('🏆', '資料還在讀', '等一下就好。');
    const d = this.arcadeAch();
    if (!d) return this.pageEmpty('🏆', '正在讀取成就', '讀取你的冒險紀錄……');
    const pct = Math.round(d.n / d.total * 100);
    const groups = d.sections.map(g => `
        <section class="student-section">
          <div class="student-section-title">${g.name} <small>${g.got} / ${g.items.length}</small></div>
          <div class="ach-grid">${g.items.map(x => x.cardHtml).join('')}</div>
        </section>`).join('');

    return `
      <section class="ach-hero">
        <div class="ach-hero-num"><strong>${d.n}</strong><span>/ ${d.total}</span></div>
        <div class="ach-hero-copy">
          <h2>成就</h2>
          <p>在遊戲大廳的遊戲裡達成條件就會解鎖。秘儀地城的成就會送星塵,卡牌收藏和拼圖指揮隊的是紀念徽章。</p>
          <div class="ach-prog is-big" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></div>
          <p class="ach-hero-note">已從成就拿到 ✦ ${d.earned} 星塵${d.owned ? '' : ' · 先到「遊戲大廳」開啟秘儀地城,就能開始收集'}</p>
          ${d.owned ? '' : `<button class="btn btn-accent" onclick="StudentApp.setTab('arcade')">去遊戲大廳</button>`}
        </div>
      </section>
      ${groups}`;
  }
});
