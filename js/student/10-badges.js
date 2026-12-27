/* ============================================
   學生端 · 學園徽章與房間的徽章牆
   ────────────────────────────────────────────
   徽章的定義與老師端的計算在 js/feature-badges.js。這一支負責:
     · 成就頁的分類分頁(學園 / 遊戲大廳)與「學園」那一頁
     · 房間那一類徽章(擺家具、換風格、摸守護獸、早起)—— 學生端自己算,
       存進 rooms/{uid}
     · 徽章牆:點房間左牆的板子,選最多 6 個已經拿到的徽章掛上去
     · 新拿到徽章時跳一句提示(哪些已經提示過記在這台裝置上)
============================================ */
Object.assign(StudentApp, {

  achCat: 'school',
  roomBadges: null,     // { wall: [], got: {}, taps: 0, early: 0 }
  bwOpen: false,
  bwDraft: null,

  /* ---------- 載入與存檔 ---------- */

  /* 學生端登入時,房間資料讀完之後呼叫 */
  initRoomBadges(saved) {
    saved = saved || {};
    this.roomBadges = {
      wall: Array.isArray(saved.badgeWall) ? saved.badgeWall.slice(0, Badges.WALL_MAX) : [],
      got: Object.assign({}, saved.badgeGot || {}),
      taps: saved.taps || 0,
      early: saved.early || 0
    };
    const d = new Date();
    if (!this.roomBadges.early && d.getHours() * 60 + d.getMinutes() < 7 * 60 + 30) this.roomBadges.early = 1;
    PetRoom.onPoke = () => this.notePetTap();
    // 舊的房間文件沒有學號:補一次,老師的徽章總覽才對得到人
    if (!saved.studentId && this.classInfo && this.classInfo.studentId) this.saveRoomBadges({});
    this.checkRoomBadges();
    this.paintBadgeWall();
    this.announceBadges();
  },

  saveRoomBadges(fields) {
    if (this.preview || !this.classInfo || typeof Cloud === 'undefined' || !Cloud.uid) return;
    // 帶上學號:老師的徽章總覽靠它對到是哪一位
    fields = Object.assign({ studentId: this.classInfo.studentId }, fields);
    Cloud.saveRoomBadges(this.classInfo.classId, Cloud.uid, fields)
      .catch(e => console.warn('[徽章] 存不起來:', e.message));
  },

  /* 房間那一類:看現在的房間,有新拿到的就存起來 */
  checkRoomBadges() {
    const rb = this.roomBadges;
    if (!rb || typeof PetRoom === 'undefined') return;
    const facts = {
      furn: (PetRoom.placed || []).length,
      style: PetRoom.style && PetRoom.freeStyle && PetRoom.style !== PetRoom.freeStyle() ? 1 : 0,
      taps: rb.taps,
      early: rb.early
    };
    const fresh = Badges.syncLocal(rb.got, facts);
    if (fresh.length) {
      this.saveRoomBadges({ badgeGot: rb.got, taps: rb.taps, early: rb.early });
      this.announceBadges();
    }
  },

  /* 摸守護獸:數字每點一下都加,但存檔最多十秒一次 */
  notePetTap() {
    const rb = this.roomBadges;
    if (!rb) return;
    rb.taps++;
    if (rb.taps === 50) { this.checkRoomBadges(); return; }
    clearTimeout(this._tapSave);
    this._tapSave = setTimeout(() => this.saveRoomBadges({ taps: rb.taps }), 10000);
  },

  /* ---------- 拿到哪些 ---------- */

  arcadeGotIds() {
    if (typeof ArcLobby === 'undefined' || !ArcLobby.ready || !ArcLobby.ready()) return [];
    return (ArcMeta.data && ArcMeta.data.achievements) || [];
  },

  myBadges() {
    const s = this.student || {};
    return Badges.allGot(s.badges, this.roomBadges && this.roomBadges.got, this.arcadeGotIds());
  },

  /* 新拿到的跳一句提示。第一次在這台裝置打開時(補發的那一批)
     只說一共拿到幾個,不要一口氣跳十幾句 */
  announceBadges() {
    if (this.preview || typeof toast !== 'function') return;
    const got = this.myBadges();
    const key = 'sgp-badges-seen:' + ((this.classInfo && this.classInfo.classId) || '') + ':' + (Cloud && Cloud.uid || '');
    let seen = null;
    try { seen = JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { seen = null; }
    const ids = Object.keys(got).filter(id => id.indexOf('a:') !== 0);
    const fresh = seen ? ids.filter(id => seen.indexOf(id) < 0) : [];
    try { localStorage.setItem(key, JSON.stringify(ids)); } catch (e) { /* 存不了就下次再說一次 */ }
    if (!seen) {
      if (ids.length) toast(`你已經拿到 ${ids.length} 個學園徽章,到「成就」看看`, 5000);
      return;
    }
    if (fresh.length === 1) {
      const b = Badges.byId(fresh[0]);
      if (b) toast(`${b.icon} 拿到新徽章「${b.name}」`, 5000);
    } else if (fresh.length > 1) {
      toast(`拿到 ${fresh.length} 個新徽章,到「成就」看看`, 5000);
    }
  },

  /* ---------- 徽章牆 ---------- */

  wallIds() {
    return Badges.cleanWall(this.roomBadges ? this.roomBadges.wall : [], this.myBadges());
  },

  paintBadgeWall() {
    if (typeof PetRoom === 'undefined' || !PetRoom.setBadgeWall) return;
    PetRoom.setBadgeWall(this.wallIds().map(id => Badges.byId(id)));
  },

  openBadgeWall() {
    if (!this.roomBadges) this.initRoomBadges({});
    this.bwDraft = this.wallIds();
    this.bwOpen = true;
    this.render();
    setTimeout(() => { const b = document.querySelector('.bw-win .bw-done'); if (b) b.focus(); }, 0);
  },

  closeBadgeWall() {
    this.bwOpen = false;
    this.bwDraft = null;
    this.render();
  },

  bwToggle(id) {
    const d = this.bwDraft || [];
    const i = d.indexOf(id);
    if (i >= 0) d.splice(i, 1);
    else if (d.length < Badges.WALL_MAX) d.push(id);
    else { toast(`最多掛 ${Badges.WALL_MAX} 個,先拿下一個再選`); return; }
    this.bwDraft = d;
    this.render();
  },

  bwSave() {
    if (!this.roomBadges) return;
    this.roomBadges.wall = Badges.cleanWall(this.bwDraft || [], this.myBadges());
    this.saveRoomBadges({ badgeWall: this.roomBadges.wall });
    this.bwOpen = false;
    this.bwDraft = null;
    this.render();
    this.paintBadgeWall();
    toast(this.roomBadges.wall.length ? '徽章牆換好了' : '徽章牆清空了');
  },

  badgeWallHtml() {
    if (!this.bwOpen) return '';
    const got = this.myBadges();
    const draft = this.bwDraft || [];
    const list = SCHOOL_BADGES.filter(b => got[b.id]).map(b => b.id)
      .concat(this.arcadeGotIds().map(id => 'a:' + id).filter(id => Badges.byId(id)));
    const chip = id => {
      const b = Badges.byId(id);
      const on = draft.indexOf(id) >= 0;
      return `
        <button type="button" class="bw-chip ${on ? 'is-on' : ''}" aria-pressed="${on}"
                onclick="StudentApp.bwToggle('${id}')">
          ${TierFrame.html(b.tier, Badges.faceHtml(b), { id: b.id, tag: 'span' })}
          <span class="bw-chip-name">${escapeHtml(b.name)}</span>
          ${on ? `<span class="bw-chip-n">${draft.indexOf(id) + 1}</span>` : ''}
        </button>`;
    };
    return `
      <div class="pc-back bw-back" onclick="StudentApp.closeBadgeWall()">
        <div class="bw-win" role="dialog" aria-modal="true" aria-labelledby="bwTitle"
             onclick="event.stopPropagation()">
          <div class="bw-head">
            <h2 id="bwTitle">徽章牆</h2>
            <span class="bw-count">${draft.length} / ${Badges.WALL_MAX}</span>
            <button class="pc-x" onclick="StudentApp.closeBadgeWall()" aria-label="關閉">✕</button>
          </div>
          <p class="bw-hint">點徽章掛上去或拿下來,照點的順序排在牆上。</p>
          ${list.length ? `<div class="bw-grid">${list.map(chip).join('')}</div>` : `
            <div class="bw-empty">
              <b>還沒有徽章</b>
              <span>上課被加分、交作業、完成測驗都會拿到。</span>
              <button class="btn btn-ghost" onclick="StudentApp.closeBadgeWall(); StudentApp.setTab('achieve')">看看有哪些徽章</button>
            </div>`}
          <div class="bw-foot">
            <button class="btn btn-ghost" onclick="StudentApp.closeBadgeWall()">取消</button>
            <button class="btn btn-primary bw-done" onclick="StudentApp.bwSave()">掛上去</button>
          </div>
        </div>
      </div>`;
  },

  /* ---------- 成就頁 ---------- */

  setAchCat(cat) {
    this.achCat = cat;
    this.render();
  },

  renderAchieveTab() {
    const arcade = this.arcadeOn ? this.arcadeOn() : false;
    const cat = arcade && this.achCat === 'arcade' ? 'arcade' : 'school';
    const nSchool = SCHOOL_BADGES.length;
    const tabs = arcade ? `
      <div class="pet-series-tabs ach-cat-tabs" role="tablist" aria-label="成就分類">
        <button class="pet-series-tab ${cat === 'school' ? 'active' : ''}" role="tab"
                aria-selected="${cat === 'school'}" onclick="StudentApp.setAchCat('school')">
          學園 <span class="pet-series-count">${nSchool}</span></button>
        <button class="pet-series-tab ${cat === 'arcade' ? 'active' : ''}" role="tab"
                aria-selected="${cat === 'arcade'}" onclick="StudentApp.setAchCat('arcade')">
          遊戲大廳 <span class="pet-series-count">${this.arcAchList().length}</span></button>
      </div>` : '';
    return tabs + (cat === 'arcade' ? this.renderArcadeAchieve() : this.renderSchoolAchieve());
  },

  /* 3.51.0:原本那一頁和島上的展示館(js/student/13h-scene-achieve.js)共用同一份資料。
     schoolAch() 列出學園徽章的分區、每一個徽章的外框 HTML 和原本那張卡。 */
  schoolAch() {
    const s = this.student;
    if (!s) return null;
    const got = this.myBadges();
    const f = Object.assign({}, (s.badges && s.badges.f) || {});
    if (this.roomBadges) {
      f.furn = (PetRoom.placed || []).length;
      f.taps = this.roomBadges.taps;
      f.early = this.roomBadges.early;
    }
    const all = SCHOOL_BADGES;
    const item = b => {
      const have = !!got[b.id];
      const secret = b.hidden && !have;
      const cur = Math.min(f[b.key] || 0, b.need);
      const bar = !have && !secret && b.need > 1 ? `
        <div class="ach-prog" role="progressbar" aria-valuemin="0" aria-valuemax="${b.need}" aria-valuenow="${cur}">
          <i style="width:${Math.round(cur / b.need * 100)}%"></i>
        </div>
        <small class="ach-prog-num">${cur} / ${b.need}</small>` : '';
      const badgeHtml = TierFrame.html(b.tier, Badges.faceHtml(b, secret), { id: b.id });
      return {
        id: b.id, got: have, name: secret ? '???' : b.name, badgeHtml,
        cardHtml: `
        <div class="ach-card ${have ? 'is-got' : ''}">
          ${badgeHtml}
          <div class="ach-body">
            <b>${secret ? '???' : escapeHtml(b.name)}</b>
            <span class="ach-how">${secret ? '隱藏徽章,達成了才知道是什麼' : escapeHtml(b.text)}</span>
            ${bar}
            <span class="ach-reward">${have ? '已拿到 · ' + escapeHtml(BADGE_TIER[b.tier]) : escapeHtml(BADGE_TIER[b.tier])}</span>
          </div>
        </div>`
      };
    };
    const sections = BADGE_GROUPS.map(g => {
      const items = all.filter(b => b.g === g.id).map(item);
      return { name: g.name, got: items.filter(x => x.got).length, items };
    }).filter(x => x.items.length);
    return { n: all.filter(b => got[b.id]).length, total: all.length, sections };
  },

  renderSchoolAchieve() {
    const d = this.schoolAch();
    if (!d) return this.pageEmpty('🏆', '資料還在讀', '等一下就好。');
    const pct = Math.round(d.n / d.total * 100);
    const groups = d.sections.map(g => `
        <section class="student-section">
          <div class="student-section-title">${escapeHtml(g.name)} <small>${g.got} / ${g.items.length}</small></div>
          <div class="ach-grid">${g.items.map(x => x.cardHtml).join('')}</div>
        </section>`).join('');

    return `
      <section class="ach-hero">
        <div class="ach-hero-num"><strong>${d.n}</strong><span>/ ${d.total}</span></div>
        <div class="ach-hero-copy">
          <h2>學園徽章</h2>
          <p>上課、交作業、做測驗、照顧守護獸都會拿到徽章。拿到的可以掛在房間的徽章牆上。</p>
          <div class="ach-prog is-big" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></div>
          <button class="btn btn-accent" onclick="StudentApp.setTab('pet'); setTimeout(() => StudentApp.openBadgeWall(), 0)">布置徽章牆</button>
        </div>
      </section>
      ${groups}`;
  },

  /* 島上的成就展示館用:目前這一類(學園 / 遊戲大廳)的分區與徽章,資料和原本那一頁同一份 */
  achData() {
    const arcade = this.arcadeOn ? this.arcadeOn() : false;
    const cat = arcade && this.achCat === 'arcade' ? 'arcade' : 'school';
    const cats = arcade ? [
      { id: 'school', name: '學園 ' + SCHOOL_BADGES.length, short: '學園' },
      { id: 'arcade', name: '遊戲大廳 ' + this.arcAchList().length, short: '遊戲大廳' }
    ] : [];
    const base = { cat, cats, n: 0, total: 0, sections: [], action: null };
    if (cat === 'arcade') {
      const d = this.arcadeAch();
      if (!d) return Object.assign(base, { title: '正在讀取成就', loading: true });
      return Object.assign(base, { title: '遊戲大廳成就', n: d.n, total: d.total, sections: d.sections,
        action: d.owned ? null : { icon: '🎮', label: '去遊戲大廳', run: () => this.setTab('arcade') } });
    }
    const d = this.schoolAch();
    if (!d) return Object.assign(base, { title: '資料還在讀', loading: true });
    return Object.assign(base, { title: '學園徽章', n: d.n, total: d.total, sections: d.sections,
      action: { icon: '🖼️', label: '布置徽章牆', run: () => { this.setTab('pet'); setTimeout(() => this.openBadgeWall(), 0); } } });
  }
});
