/* ============================================
   學生端:蜂巢戰紀
   ────────────────────────────────────────────
   地圖和老師端跑同一份重播,所以兩邊看到的必然一致。
   答錯時安全規則會擋下寫入(permission-denied),據此判定對錯 ——
   正確答案從頭到尾沒有離開伺服器。
============================================ */

Object.assign(StudentApp, {
  tQuestions: [],
  tTargetHex: null,
  tQuestion: null,
  tPickedAnswer: null,
  tSubmitting: false,
  tResult: null,
  unsubTQuestions: null,
  _warTabShown: false,
  _warSig: null,
  tTried: new Set(),      // 這次登入已經作答過的題目(含答錯的)
  tSolved: {},            // 已經答對的題目 { questionId: true },不會再抽到
  tAttemptId: null,
  tLastAttempt: null,     // 我最後一筆嘗試 { id, seq, questionId, streak, at } 連錯冷卻用
  tCooldownTimer: null,
  tSwapsLeft: 0,      // 沒學巧手、老師也沒開放的話就是 0
  tSwapping: false,
  tOpening: false,
  tDeadline: 0,
  tTimer: null,
  qProgress: {},          // { quizId: 已答題數 } 逐題搶答用
  qAnswered: {},          // 目前這份測驗自己答過的題目
  qPicked: null,
  qSending: false,

  watchTerritory() {
    // 重播引擎由老師端與學生端共用,這裡只是掛上自己的重繪
    // 老師開戰/收工時,分頁列本身要跟著出現或消失 —— 不能只在已經站在
    // 蜂巢戰紀分頁時才重繪,否則學生會一直看不到那個分頁。
    TerritoryGame.start(() => {
      const running = !!(TerritoryGame.config && TerritoryGame.config.status === 'running');
      /* 開了局才去讀自己的作答紀錄(答過哪些題、連錯幾題)。
         沒開局就讀的話,每個人每次登入都白白付那些讀取。 */
      this.syncSkillUseWatch();
      if (running && !this._warHistoryLoaded) {
        this._warHistoryLoaded = true;
        this.loadMyAttempts().then(() => { if (this.tab === 'war') this.render(); });
      }
      if (running !== this._warTabShown) {
        this._warTabShown = running;
        if (!running && this.tab === 'war') {
          this.tab = 'pet';
          // 被踢回守護獸就不用再接戰況了(這條路沒走 setTab)
          TerritoryGame.setLive(false);
        }
        this.render();
        return;
      }
      // 重播引擎每秒重算一次(倒數與階段開放靠它),但戰況沒變就不該重畫
      // 上千格的地圖 —— 那會讓學生正在看的位置一直被打斷。
      if (this.tab === 'war' && this.tQuestion) { this.tickWarTarget(); return; }
      if (this.tab === 'war' && !this.tQuestion) {
        const sig = TerritoryGame.config
          ? Territory.signature(TerritoryGame.config, TerritoryGame.map) : 'none';
        if (sig === this._warSig) { this.tickWarCountdown(); return; }
        this._warSig = sig;
        this.render();
      }
    }, this.classInfo.classId);

    if (this.unsubTQuestions) this.unsubTQuestions();
    this.unsubTQuestions = Cloud.watchTerritoryQuestions(
      this.classInfo.classId, qs => { this.tQuestions = qs; });
  },

  /* 戰況沒變時只更新倒數文字,不動地圖 */
  tickWarCountdown() {
    if (!TerritoryGame.config) return;
    const el = document.getElementById('warCountdown');
    const nextAt = Territory.nextStageAt(TerritoryGame.config);
    if (el && nextAt) el.textContent = formatCountdown(nextAt - Date.now());
    // 正在搶的地,每秒更新剩下的時間(用對過時的伺服器時間)
    document.querySelectorAll('.war-battles [data-ends]').forEach(x => {
      x.textContent = formatCountdown(Number(x.dataset.ends) - TerritoryGame.now());
    });
  },

  /* 搶地規則的一句話版本。數字一律從這一局的設定拿,
     老師在「調整設定」改了門檻或時間,這裡就跟著變。 */
  warRuleLine(c) {
    return `第一題答對就開始倒數 <strong>${c.battleSeconds} 秒</strong>,
      同組要在時間內湊滿 <strong>${c.threshold} 分</strong>。
      空地湊滿就立刻拿下;別組的地要等倒數結束,分數最高又滿 ${c.threshold} 分的那組拿下。
      時間到還沒湊滿,這一場的分數就歸零,下一題答對再重新開始。`;
  },

  /* 我們組正在搶的地:分數到哪裡、還剩幾秒。
     以前只有地圖格子上寫「還差幾分」,看不到時間,
     學生不知道是時間到了才歸零,以為是分數被吃掉。 */
  warBattlesHtml(c, map, groupIdx) {
    const g = String(groupIdx);
    const now = TerritoryGame.now();
    const rows = Object.entries(map)
      .filter(([, cell]) => cell.battle && cell.battle.points[g] !== undefined)
      .map(([k, cell]) => ({ k, cell }))
      .sort((a, b) => a.cell.battle.endsAt - b.cell.battle.endsAt);
    if (!rows.length) return '';
    return `
      <div class="war-battles" role="status" aria-label="正在搶的地">
        <div class="war-battles-title">我們正在搶的地</div>
        ${rows.slice(0, 4).map(({ cell }) => {
          const pts = cell.battle.points;
          const mine = pts[g] || 0;
          const best = Object.entries(pts)
            .filter(([x]) => x !== g)
            .map(([x, v]) => ({ x: Number(x), v }))
            .sort((a, b) => b.v - a.v)[0];
          const who = cell.owner === null ? '空地' : `第 ${cell.owner + 1} 組的地`;
          const need = Math.max(0, c.threshold - mine);
          return `
            <div class="war-battle-row">
              <span class="war-battle-who">${who}</span>
              <span class="war-battle-pts">我們 <strong>${mine}</strong> / ${c.threshold} 分${
                need > 0 ? `,還差 ${need}` : ',已滿'}${
                best && best.v > 0 ? `(第 ${best.x + 1} 組 ${best.v} 分)` : ''}</span>
              <span class="war-battle-clock">剩 <strong data-ends="${cell.battle.endsAt}">${
                formatCountdown(cell.battle.endsAt - now)}</strong></span>
            </div>`;
        }).join('')}
        ${rows.length > 4 ? `<div class="war-battles-more">還有 ${rows.length - 4} 格</div>` : ''}
      </div>`;
  },

  /* 作答畫面開著時地圖不重畫,所以「我方幾分、剩幾秒」要自己每秒更新 ——
     隊友在同一格答對,這裡才看得到分數往上加。 */
  tickWarTarget() {
    const c = TerritoryGame.config;
    const box = document.querySelector('.war-target');
    if (!c || !box || !this.tTargetHex) return;
    const cell = TerritoryGame.map[this.tTargetHex] || {};
    const mine = cell.battle ? (cell.battle.points[String(this.myGroupIdx())] || 0) : 0;
    const need = Math.max(0, c.threshold - mine);
    const set = (sel, html) => { const el = box.querySelector(sel); if (el) el.innerHTML = html; };
    set('.war-target-clock', this.warTargetClock(c, cell));
    set('.war-target-mine', String(mine));
    set('.war-target-need', need > 0 ? `還差 ${need} 分拿下` : '已達門檻!');
    const fill = box.querySelector('.war-target-fill');
    if (fill) fill.style.width = Math.min(100, Math.round(mine / c.threshold * 100)) + '%';
  },

  warTargetClock(c, cell) {
    return cell.battle
      ? `剩 ${formatCountdown(cell.battle.endsAt - TerritoryGame.now())}`
      : `答對就開始倒數 ${c.battleSeconds} 秒`;
  },

  myGroupIdx() {
    const c = TerritoryGame.config;
    if (!c || !c.memberGroup) return null;
    const g = c.memberGroup[this.classInfo.studentId];
    return g == null ? null : g;
  },

  renderWarTab() {
    const c = TerritoryGame.config;
    // 畫完之後把畫面帶到自己的領地。只做一次 —— 之後每次戰況更新都搶
    // 捲動位置的話,學生正在看別處會一直被拉回來。
    if (!this._warCentered) {
      requestAnimationFrame(() => {
        if (this.tab !== 'war' || this.tQuestion) return;
        const g = this.myGroupIdx();
        if (g != null && centerOnGroup(g, { instant: true })) this._warCentered = true;
      });
    }
    if (!c) return StudentApp.pageEmpty('⬡', '老師還沒開始蜂巢戰紀',
      '開始之後,你和組員要一起答題搶格子。');

    const map = TerritoryGame.map;
    const groupIdx = this.myGroupIdx();

    if (c.status !== 'running') {
      return `${renderStandings(c, map, groupIdx)}
              ${StudentApp.pageEmpty('⬡', '這一局已經結束了', '等老師開下一局。')}
              ${renderHexMap(c, map, { zoom: _territoryZoom })}`;
    }
    if (groupIdx == null) {
      return StudentApp.pageEmpty('⬡', '你不在這一局的任何一組',
        '請找老師確認分組。');
    }
    if (this.tQuestion) return this.renderWarQuestion();

    const targets = Territory.targetsFor(c, map, groupIdx);
    const color = GROUP_COLORS[groupIdx % GROUP_COLORS.length];
    const nextAt = Territory.nextStageAt(c);
    const pen = c.wrongPenalty || 0;
    const floor = c.penaltyFloor || 0;
    const maxSwaps = Math.max(0, c.maxSwaps || 0);
    const coolN = c.cooldownWrong || 0;
    const coolSec = c.cooldownSeconds || 0;
    const coolLeft = this.cooldownLeftMs();
    if (coolLeft > 0) requestAnimationFrame(() => this.startCooldownTimer());

    /* 開放時段:時段外地圖照樣看得到,只有攻擊停住。
       把整頁換成「現在不能打」會把孩子趕走 ——
       看得到戰況,他才會先想好等一下要打哪一格。 */
    const win = Territory.openWindow(c);
    const night = !win.open && this.canUse('war_night');
    // 地圖要先畫,畫的時候才知道「剛剛有沒有拿下格子」(佔領橫幅要用)
    const mapHtml = renderHexMap(c, map, { groupIdx, onClick: 'StudentApp.attackHex', zoom: _territoryZoom });

    return `
      ${win.open ? '' : `
        <div class="war-cooldown-bar is-closed">
          <span class="war-cooldown-icon">🌙</span>
          <div>
            <strong>現在是休息時間,不能攻擊</strong><br>
            每天 <strong>${win.from}</strong> 到 <strong>${win.to}</strong> 才打得了 ——
            地圖和戰況照樣看得到,先想好等一下要打哪一格。
          </div>
          ${night ? `<span class="war-bar-tip">可以用下面技能列的「夜襲」</span>` : ''}
        </div>`}
      ${coolLeft > 0 ? `
        <div class="war-cooldown-bar">
          <span class="war-cooldown-icon">⏳</span>
          <div>
            <strong>連續答錯 ${coolN} 題,先休息一下</strong><br>
            還要等 <strong id="warCooldown">${Math.ceil(coolLeft / 1000)} 秒</strong>
            才能再出手。趁這段時間把題目看清楚吧!
          </div>
          ${this.canUse('war_focus')
            ? `<span class="war-bar-tip">可以用下面技能列的「靜心」</span>` : ''}
        </div>` : ''}
      <div class="war-header" style="border-color:${color}">
        <div class="war-head-row">
          <div class="war-my-group" style="color:${color}">我是第 ${groupIdx + 1} 組</div>
          <div class="war-head-acts">
            <button class="btn btn-ghost btn-small"
                    onclick="centerOnGroup(${groupIdx})">${svgIcon('locate', 16)} 回到我的領地</button>
            <button class="btn btn-small ${this._warRulesOpen ? 'btn-accent' : 'btn-ghost'}"
                    aria-expanded="${this._warRulesOpen ? 'true' : 'false'}"
                    onclick="StudentApp.toggleWarRules()">${svgIcon('help', 16)} 規則</button>
            ${typeof SFX !== 'undefined' ? sfxToggleHtml() : ''}
          </div>
        </div>
        <div class="war-hint">
          ${win.open || this.nightLeft() > 0
            ? `點選<strong>亮起來</strong>的地塊發動攻擊(有 ${targets.size} 格可打)${
                !win.open ? `<br>🌙 夜襲中,還可以打 <strong>${this.nightLeft()}</strong> 格` : ''}`
            : '休息時間,攻擊先停住'}<br>
          ${nextAt
            ? `下一圈地圖在 <strong id="warCountdown">${formatCountdown(nextAt - Date.now())}</strong> 後開放`
            : '地圖已全部開放'}
        </div>
        <div class="war-rule-line">${this.warRuleLine(c)}</div>
        ${this.warBattlesHtml(c, map, groupIdx)}
      </div>
      ${/* 戰況排名改成蓋在地圖上(見 renderMapHud)——
            原本地圖上下各一份是重複的,而且投影時下面那份不在視線裡 */''}
      <div class="war-map-stage">
        ${mapHtml}
        ${this.warCaptureBanner()}
      </div>
      ${this._warRulesOpen ? `
      <div class="war-rules" role="region" aria-label="蜂巢戰紀規則">
        <div class="war-rules-head">
          <strong>怎麼玩</strong>
          <button class="btn btn-ghost btn-small" onclick="StudentApp.toggleWarRules()">收起來</button>
        </div>
        <div class="war-legend">
        <strong>空白的地</strong>:第一題答對就開始倒數 ${c.battleSeconds} 秒,
        時間內同組湊到 ${c.threshold} 分就立刻佔領。<br>
        <strong>別組的地</strong>:打下去會展開 ${c.battleSeconds} 秒的爭奪,
        時間到時分數最高且達到 ${c.threshold} 分的那一組拿下;最高分同分算平手,都拿不到。<br>
        <strong>時間到還沒湊滿 ${c.threshold} 分</strong>:這一場的分數歸零,下一題答對再重新倒數。<br>
        ${pen > 0 ? `<span class="war-penalty-note">答錯或作廢會倒扣 <strong>${pen}</strong> 佔領分${
            floor > 0 ? `,同一格最多扣到 −${floor} 分` : ''} ——
            <strong>只扣你答錯的那一格</strong>,其他正在打的地不會被扣。</span><br>` : ''}
        同一題答對一次就不會再出現,答錯可以再挑戰。<br>
        ${coolN > 0 && coolSec > 0 ? `<span class="war-penalty-note">連續答錯
          <strong>${coolN}</strong> 題要等 <strong>${coolSec}</strong> 秒才能再出手,
          答對一次就歸零(換題不算答錯)。</span><br>` : ''}
        ${maxSwaps > 0 ? `遇到<strong>還沒教過</strong>的題目可以<strong>換題</strong>,
          每次攻擊最多 ${maxSwaps} 次 —— 換到的題目難度與分數都降一階。<br>`
          : this.owns('war_hand') ? `遇到<strong>還沒教過</strong>的題目,
          用<strong>✋ 巧手</strong>就可以換題 —— 換到的題目難度與分數都降一階。<br>` : ''}
        被雲蓋住的是還沒開放的區域,有城堡的格子是各組基地,不能被攻佔。
        </div>
      </div>` : ''}
      ${this.renderWarSkillBar({ win, coolLeft })}`;
  },

  /* ============================================
     規則收進按鈕
     ────────────────────────────────────────────
     規則原本是一大段小字常駐在地圖下面。每次都在,所以沒有人看;
     真的想查的時候又得往下捲才找得到。改成標題列上一顆「規則」,
     要看才打開。開著的狀態跨重繪保留(戰況每秒會重畫)。
  ============================================ */
  toggleWarRules() {
    this._warRulesOpen = !this._warRulesOpen;
    this.render();
  },

  /* ============================================
     佔領橫幅
     ────────────────────────────────────────────
     拿下一格原本只有地圖上一圈光環,手機上一不注意就錯過。
     「我們拿下了!」是這個遊戲最該被看見的一秒,所以在地圖上方
     跳一條大字橫幅,兩秒多自己收掉,不擋點擊。被搶走也講,但語氣不同。
     資料來自地圖繪製時算出的 _mapCapture(見 04-map-view.js)——
     只有「這一次繪製剛好有易主」才會出現,其他重繪不會重播。
  ============================================ */
  warCaptureBanner() {
    const m = typeof _mapCapture !== 'undefined' ? _mapCapture : null;
    if (!m || (!m.gained && !m.lost)) return '';
    clearTimeout(this._warBannerTimer);
    this._warBannerTimer = setTimeout(() => {
      const el = document.querySelector('.war-capture');
      if (!el) return;
      el.classList.add('is-leaving');
      setTimeout(() => el.remove(), 320);
    }, 2600);
    const g = this.myGroupIdx();
    const color = GROUP_COLORS[(g || 0) % GROUP_COLORS.length];
    if (m.gained > 0) {
      return `
        <div class="war-capture" role="status" style="--team:${color}">
          <span class="war-capture-big">拿下 ${m.gained} 格!</span>
          <span class="war-capture-sub">第 ${g + 1} 組的領地變大了</span>
        </div>`;
    }
    return `
      <div class="war-capture is-lost" role="status">
        <span class="war-capture-big">被搶走 ${m.lost} 格</span>
        <span class="war-capture-sub">看看地圖,找機會搶回來</span>
      </div>`;
  },

  /* ============================================
     固定技能列
     ────────────────────────────────────────────
     技能原本散在四個地方:猛擊在標題列、夜襲在休息時間的提示條、
     靜心在冷卻的提示條、加時與巧手在答題畫面 —— 孩子不知道自己
     到底有哪些技能,也不知道哪一個「現在」能用。

     改成一條貼在畫面底部的技能列,買過的戰鬥技能全部排在這裡:
     現在能按的亮起來;要在別的時機才能用的(答題時、答錯時)
     灰著,底下寫什麼時候用。加時與巧手的按鈕仍然在答題畫面,
     那才是用得到它們的地方。
  ============================================ */
  renderWarSkillBar({ win, coolLeft }) {
    if (!this.skillsOn()) return '';
    const ORDER = ['war_power', 'war_night', 'war_focus', 'war_time', 'war_hand', 'war_shield'];
    const ids = ORDER.filter(id => this.owns(id) && this.skillPower(id) > 0);
    if (ids.length === 0) return '';

    const tile = (id, ready, onclick, note, armed) => {
      const sk = SkillEngine.byId(id);
      if (!sk) return '';
      return `
        <button class="war-skill ${ready ? 'is-ready' : ''} ${armed ? 'is-armed' : ''}"
                ${ready ? `onclick="${onclick}"` : 'disabled'}
                title="${escapeHtml(sk.short)}">
          ${skillIconHtml(sk, 30)}
          <span class="war-skill-text">
            <span class="war-skill-name">${escapeHtml(sk.name)}</span>
            <span class="war-skill-note">${note}</span>
          </span>
        </button>`;
    };

    const tiles = ids.map(id => {
      const left = this.skillLeft(id);
      const p = this.skillPower(id);
      const out = left > 0 ? '' : '次數用完了';
      if (id === 'war_power') {
        const armed = this.armedSkill === 'war_power';
        return tile(id, left > 0, 'StudentApp.armWarPower()',
          armed ? `已待命 ×${p}` : (out || `×${p} · 剩 ${left}`), armed);
      }
      if (id === 'war_night') {
        if (this.nightLeft() > 0) return tile(id, false, '', `夜襲中 · 還能打 ${this.nightLeft()} 格`, true);
        const ready = !win.open && left > 0;
        return tile(id, ready, 'StudentApp.useNight()',
          out || (win.open ? '休息時間才用' : `打 ${p} 格 · 剩 ${left}`));
      }
      if (id === 'war_focus') {
        const ready = coolLeft > 0 && left > 0;
        return tile(id, ready, 'StudentApp.useFocus()',
          out || (ready ? `解除冷卻 · 剩 ${left}` : '被罰等待時用'));
      }
      if (id === 'war_shield') return tile(id, false, '', out || `答錯時用 · 剩 ${left}`);
      return tile(id, false, '', out || `答題時用 · 剩 ${left}`);
    }).join('');

    return `
      <div class="war-skillbar" role="toolbar" aria-label="我的技能">
        <span class="war-skillbar-label">技能</span>
        <div class="war-skillbar-list">${tiles}</div>
      </div>`;
  },

  /* 已經答過的題目不再出現。答過的名單直接從戰況事件推出來,
     重新整理或換裝置都算數,不靠瀏覽器記憶。 */
  /* 可以再抽到的題目。
     只排除「已經答對」的 —— 同一題答對一次就夠了,再答也不該再得分。
     答錯過的仍然留在池子裡,題庫小的班級才不會很快就無題可答;
     但會排到最後面,不會一直拿同一題煩人。 */
  unusedQuestions(level) {
    const solved = this.tSolved || {};
    let pool = this.tQuestions.filter(q => !solved[q.id]);
    /* 全部答完的人也要有得打。
       真的有學生把 529 題全部答對,然後就再也按不動任何一格 ——
       對一個每天在玩的孩子來說,那等於遊戲結束了。
       所以沒有新題目時就從答過的裡面抽,**但只拿一半的佔領分**
       (見 repeatPoints)—— 背答案重刷的誘因就壓下去了。 */
    if (pool.length === 0) pool = this.tQuestions.slice();
    if (level) {
      const sameLevel = pool.filter(q => (q.difficulty || 'medium') === level);
      if (sameLevel.length > 0) pool = sameLevel;   // 該難度沒題目就退回全部
    }
    const fresh = pool.filter(q => !this.tTried.has(q.id));
    return fresh.length > 0 ? fresh : pool;
  },

  /* 這一題是第幾次答(1 = 還沒答對過) */
  roundOf(qid) { return ((this.tSolved || {})[qid] || 0) + 1; },

  isRepeat(qid) { return this.roundOf(qid) > 1; },

  /* 重複答的分數:一半,無條件捨去,但至少 1 分。
     安全規則用同一套算式核對,所以前端改不動真正拿到的分。 */
  repeatPoints(base) { return Math.max(1, Math.floor(base / 2)); },

  /* 換題:往下一個難度換。難度降了,分數也跟著降 —— 代價就在這裡,
     所以不另外罰。還沒教到的單元,學生不會被卡死。 */
  async swapQuestion() {
    if (!this.tQuestion || this.tSwapping) return;
    if (this.tSwapsLeft <= 0) { toast('這一次的換題次數用完了'); return; }

    const ORDER = ['hard', 'medium', 'easy'];
    const cur = this.tQuestion.difficulty || 'medium';
    const i = ORDER.indexOf(cur);
    const nextLevel = i >= 0 && i < ORDER.length - 1 ? ORDER[i + 1] : 'easy';

    const pool = this.unusedQuestions(nextLevel).filter(q => q.id !== this.tQuestion.id);
    if (pool.length === 0) {
      toast(nextLevel === cur ? '沒有更簡單的題目了' : `題庫裡沒有其他${DIFFICULTY[nextLevel].label}的題目`);
      return;
    }

    const q = pool[Math.floor(Math.random() * pool.length)];
    this.tSwapping = true;
    this.render();

    try {
      const prev = this.tAttemptId;
      // 換題不算答錯,連錯數維持原樣
      const streak = Territory.nextStreak(this.tLastAttempt, this.tSolved, true);
      // 換題次數由伺服器核對:接著前一筆往上加,上限是老師設的 maxSwaps
      const swapsUsed = ((this.tLastAttempt || {}).swaps || 0) + 1;
      this.tAttemptId = await Cloud.startTerritoryAttempt(
        this.classInfo.classId, Cloud.uid, {
          studentId: this.classInfo.studentId,
          studentName: this.classInfo.name,
          groupIdx: this.myGroupIdx(),
          hexKey: this.tTargetHex,
          questionId: q.id,
          seq: (this.tSeq || 0) + 1,
          prev,
          replaces: prev,         // 舊的那筆不算失手,不會倒扣
          streak,
          swaps: swapsUsed,
          attackId: this.tAttackId || prev,
          // 超過老師設的換題上限時,靠巧手放行
          skillUseId: this.handUseId || ''
        });
      this.rememberAttempt(q.id, streak, swapsUsed);
    } catch (e) {
      console.warn('[蜂巢戰紀] 換題失敗:', e.code || e.message);
      this.tSwapping = false;
      toast('換題失敗:' + (e.message || e.code));
      // 被擋下通常代表本機算的鏈接錯了,從伺服器重新接一次
      this.loadMyAttempts().then(() => { if (this.tab === 'war') this.render(); });
      return;
    }

    this.tSwapping = false;
    this.tSwapsLeft--;
    this.timeUseId = null;      // 換到的是新題目,加時可以再用一次
    this.tQuestion = q;
    this.shuffleOptions(q);
    this.tPickedAnswer = null;

    // 新題目重新計時,換到的題目才有完整的作答時間
    const limit = this.answerSeconds();
    this.tDeadline = limit > 0 ? Date.now() + limit * 1000 : 0;
    if (limit > 0) this.startAnswerTimer();
    this.render();
  },

  /* ---------- 加時 ----------
     做成「作答中按」而不是「開題前先開啟」:倒數跳出來才知道不夠用,
     要孩子預先決定等於要他賭。一題只能加一次。 */
  async useTime() {
    if (!this.canUse('war_time')) { toast('加時現在用不了'); return; }
    if (this.tDeadline <= 0) { toast('這一題沒有限時,不需要加時'); return; }
    if (this.timeUseId) { toast('這一題已經加過時間了'); return; }
    try {
      this.timeUseId = await this.spendSkill('war_time', this.tAttemptId || String(Date.now()));
      const add = this.skillPower('war_time') || 0;
      this.tDeadline += add * 1000;
      this.startAnswerTimer();
      toast(`⏱️ 加時 +${add} 秒`);
      this.render();
    } catch (e) {
      toast(this.skillError(e));
    }
  },

  /* 夜襲還剩幾格可以打(發動一次給 power 格,打一格少一格) */
  nightLeft() { return Math.max(0, this._nightLeft || 0); },

  /* 用掉一次夜襲 —— 和靜心同一條路:先登記到伺服器,再放行。
     登記不成功就不給打,不然改前端就能無限夜襲。 */
  async useNight() {
    if (!this.canUse('war_night')) { toast('夜襲現在用不了'); return; }
    try {
      await this.spendSkill('war_night', String(Date.now()));
      this._nightLeft = this.skillPower('war_night') || 1;
      toast(`🌙 夜襲!休息時間還可以打 ${this._nightLeft} 格`);
      this.render();
    } catch (e) {
      toast(this.skillError(e));
    }
  },

  async attackHex(hexKey) {
    if (this.tQuestions.length === 0) { toast('題庫是空的,請找老師'); return; }
    /* 休息時間只有夜襲過的才打得了。這一關是介面上的限制 ——
       真正算分的是事件重播,所以就算有人改了前端硬送出,
       也只是提早打一格,照樣要答對題目才拿得到分。 */
    /* 夜襲的格數等題目真的開出來才扣:中間被擋下(題庫空、冷卻、按取消、登記失敗)不算用掉 */
    const night = !Territory.openWindow(TerritoryGame.config).open;
    if (night && this.nightLeft() <= 0) {
      toast('現在是休息時間,還不能攻擊');
      return;
    }
    // 紀錄是開局後才讀的,萬一還沒讀完就被點到,先補讀 —— 否則會抽到
    // 已經答對過的題目,送出時被規則擋下來,看起來就像莫名其妙答錯
    if (!this._warHistoryLoaded) { this._warHistoryLoaded = true; await this.loadMyAttempts(); }
    const pool = this.unusedQuestions();
    if (pool.length === 0) {
      toast('題庫是空的,請找老師');
      return;
    }
    if (this.tOpening) return;

    const cool = this.cooldownLeftMs();
    if (cool > 0) {
      const c0 = TerritoryGame.config || {};
      toast(`連續答錯 ${c0.cooldownWrong} 題,要等 ${Math.ceil(cool / 1000)} 秒才能再出手`);
      return;
    }

    /* 規則要先講。嚴格模式下切個分頁題目就沒了,
       沒有事先說清楚會覺得被陰。 */
    const limitSec = this.answerSeconds();
    if (this.strictOn() && !confirm(
      '這一題開始之後:\n\n' +
      (limitSec > 0 ? `· 限時 ${limitSec} 秒\n` : '· 不限時,想清楚再答\n') +
      ((TerritoryGame.config || {}).wrongPenalty > 0
        ? `· 答錯或作廢會倒扣 ${TerritoryGame.config.wrongPenalty} 佔領分\n` : '') +
      '· 會進入全螢幕,離開全螢幕或切到別的分頁就作廢\n' +
      '· 答錯或作廢可以再挑戰這一題,但答對過的題目不會再出現\n' +
      ((TerritoryGame.config || {}).cooldownWrong > 0
        && (TerritoryGame.config || {}).cooldownSeconds > 0
        ? `· 連續答錯 ${TerritoryGame.config.cooldownWrong} 題要等 ${TerritoryGame.config.cooldownSeconds} 秒才能再出手\n` : '') +
      (((TerritoryGame.config || {}).maxSwaps || 0) > 0
        ? `· 沒學過的題目可以換題(最多 ${(TerritoryGame.config || {}).maxSwaps || 0} 次),難度與分數降一階\n` : '') +
      '\n準備好了就按確定')) return;

    const q = pool[Math.floor(Math.random() * pool.length)];
    this.tOpening = true;

    /* 先在伺服器登記「我點開了這一題」,拿到伺服器時間之後才顯示題目。
       每次點開都是新的一筆,所以答錯之後還可以再試這一題。 */
    const last = this.tLastAttempt;
    const streak = Territory.nextStreak(last, this.tSolved, false);
    try {
      this.tAttemptId = await Cloud.startTerritoryAttempt(
        this.classInfo.classId, Cloud.uid, {
          studentId: this.classInfo.studentId,
          studentName: this.classInfo.name,
          groupIdx: this.myGroupIdx(),
          hexKey,
          questionId: q.id,
          seq: (this.tSeq || 0) + 1,
          prev: last ? last.id : '',      // 第一筆沒有前一筆
          streak,
          swaps: 0,                       // 新的一次攻擊,換題次數歸零
          // 這一次攻擊的代號就是自己的 id(= {uid}_{seq}),換題時會一路帶著
          attackId: `${Cloud.uid}_${(this.tSeq || 0) + 1}`,
          // 靜心:用過就帶著它,規則據此放行這一次的冷卻
          skillUseId: this.focusUseId || ''
        });
      this.focusUseId = null;
      this.rememberAttempt(q.id, streak, 0);
      if (night) this._nightLeft = this.nightLeft() - 1;
    } catch (e) {
      console.warn('[蜂巢戰紀] 登記作答失敗:', e.code || e.message);
      this.tOpening = false;
      toast(e.code === 'permission-denied'
        ? '開啟題目被拒絕 —— 可能是冷卻還沒結束,或請老師確認 Firestore 安全性規則已重新發布'
        : '開啟題目失敗:' + (e.message || e.code));
      // 被擋下通常代表本機算的鏈接錯了,從伺服器重新接一次
      this.loadMyAttempts().then(() => { if (this.tab === 'war') this.render(); });
      return;
    }

    /* 猛擊要在「這一次攻擊」上生效,所以嘗試登記成功之後、顯示題目之前
       就把技能登記掉,並記著它指向哪一筆嘗試。 */
    /* 這一次攻擊的代號 = 第一筆嘗試的 id。換題時會一路帶著,
       所以技能可以綁定「就是這一次攻擊」,不會被挪去別次用。 */
    this.tAttackId = this.tAttemptId;
    this.handUseId = null;
    this.timeUseId = null;      // 加時一題只能用一次,換題也算新的一題

    this.warPowerUse = null;
    this.warPowerMult = 1;
    if (this.armedSkill === 'war_power') {
      try {
        const mult = this.skillPower('war_power');
        this.warPowerUse = await this.spendSkill('war_power', this.tAttemptId);
        this.warPowerMult = mult;
        toast(`⚔️ 猛擊已發動,這一題答對拿 ${mult} 倍`);
      } catch (e) {
        toast(this.skillError(e));
      }
      this.armedSkill = null;
    }

    this.tOpening = false;
    /* 老師沒開放就是 0 —— 要換題得先用「✋ 巧手」。
       這裡預設 3 的話,沒買技能的孩子一樣有三次,技能就白做了。 */
    this.tSwapsLeft = Math.max(0, (TerritoryGame.config || {}).maxSwaps || 0);
    this.tTargetHex = hexKey;
    this.tQuestion = q;
    this.shuffleOptions(q);
    this.tPickedAnswer = null;
    this.tResult = null;
    const limit = this.answerSeconds();
    this.tDeadline = limit > 0 ? Date.now() + limit * 1000 : 0;
    if (limit > 0) this.startAnswerTimer();
    this.render();
    await this.enterStrict();
  },

  async loadMyAttempts() {
    this.tSolved = await this.optional('作答紀錄',
      () => Cloud.listMySolvedQuestions(this.classInfo.classId, Cloud.uid), {});
    /* 連錯冷卻要接回自己那條鏈,才不會被「重新整理」繞過。
       只需要最後一筆,所以不把整串抓回來 —— 用上次記住的號碼去驗,
       通常 2 次讀取就夠(見 Cloud.getMyChainTip)。
       取不到就當成沒連錯過 —— 寧可少罰,也不要讓學生被卡住不能玩。
       就算接錯了也不會出事:安全規則會擋下來,擋下來就重接一次。 */
    const tip = await this.optional('嘗試紀錄',
      () => Cloud.getMyChainTip(this.classInfo.classId, Cloud.uid, this.chainHint()), null);
    this.tLastAttempt = tip && (tip.seq || 0) >= 1 ? tip : null;
    this.tSeq = this.tLastAttempt ? this.tLastAttempt.seq : 0;
    this.saveChainHint();
  },

  /* 上次答到第幾號,記在這台裝置上。只是個提示,錯了頂多多讀幾筆 */
  chainKey() {
    return `war:${this.classInfo.classId}:${(TerritoryGame.config || {}).startedAt || 0}:seq`;
  },

  chainHint() {
    try { return Number(localStorage.getItem(this.chainKey())) || 0; } catch (e) { return 0; }
  },

  saveChainHint() {
    try { localStorage.setItem(this.chainKey(), String(this.tSeq || 0)); } catch (e) { /* 無痕模式 */ }
  },

  /* ---------- 連錯冷卻 ----------
     連錯幾題就停幾秒,擋的是「不看題目一直猜」。
     算式在 Territory.cooldownUntil,安全規則用同一套,
     所以畫面上的倒數就是伺服器真正在等的時間。 */

  /* 記下剛剛登記成功的那一筆,接著當下一筆的 prev。
       seq 以伺服器真正收下的 id 為準(撞號時會往後挪) */
  rememberAttempt(questionId, streak, swaps) {
    const seq = Number(String(this.tAttemptId || '').split('_').pop()) || (this.tSeq || 0) + 1;
    this.tSeq = seq;
    this.tLastAttempt = {
      id: this.tAttemptId, seq, questionId, streak, swaps: swaps || 0, at: Date.now()
    };
    this.saveChainHint();
  },

  cooldownLeftMs() {
    const c = TerritoryGame.config;
    if (!c) return 0;
    return Math.max(0, Territory.cooldownUntil(c, this.tLastAttempt, this.tSolved) - Date.now());
  },

  /* 回報失手:答錯/超時/作廢/放棄都走這裡。
     扣分就發生在這一刻、扣在這一格 —— 不會波及我點開過的其他格子。
     寫不進去不要緊,重播還有寬鬆的期限兜底,所以不打擾學生。 */
  reportFail(why) {
    const id = this.tAttemptId;
    const hexKey = this.tTargetHex;
    const questionId = this.tQuestion ? this.tQuestion.id : null;
    if (!id || !hexKey) return;
    Cloud.sendTerritoryFail(this.classInfo.classId, Cloud.uid, id, {
      studentId: this.classInfo.studentId,
      studentName: this.classInfo.name,
      groupIdx: this.myGroupIdx(),
      hexKey, questionId, why
    }).catch(e => console.warn('[蜂巢戰紀] 回報失手失敗:', e.code || e.message));
  },

  /* 答錯之後要講清楚現在連錯幾題、還差幾題就要等 ——
     不說的話學生只會覺得莫名其妙被鎖住。 */
  cooldownNote() {
    const c = TerritoryGame.config || {};
    const n = c.cooldownWrong || 0;
    const sec = c.cooldownSeconds || 0;
    if (n <= 0 || sec <= 0) return '';
    const s = Territory.nextStreak(this.tLastAttempt, this.tSolved, false);
    if (s <= 0) return '';
    return s % n === 0
      ? `。已經連錯 ${s} 題,要等 ${sec} 秒才能再出手`
      : `。已經連錯 ${s} 題,再錯 ${n - (s % n)} 題就要等 ${sec} 秒`;
  },

  /* 冷卻中每秒只更新那一行字,不重畫地圖 */
  startCooldownTimer() {
    clearInterval(this.tCooldownTimer);
    this.tCooldownTimer = setInterval(() => {
      const left = this.cooldownLeftMs();
      const el = document.getElementById('warCooldown');
      if (!el) { this.stopCooldownTimer(); return; }
      if (left <= 0) {
        this.stopCooldownTimer();
        // 冷卻結束是「可以再出手了」—— 學生通常已經把視線移開,出個聲
        if (typeof SFX !== 'undefined') SFX.play('ready');
        if (this.tab === 'war' && !this.tQuestion) this.render();
        return;
      }
      el.textContent = Math.ceil(left / 1000) + ' 秒';
    }, 250);
  },

  stopCooldownTimer() { clearInterval(this.tCooldownTimer); this.tCooldownTimer = null; },

  /* 0 = 不限時。老師若覺得讀題慢的學生會吃虧,可以整個關掉;
     防作弊就只靠「一題一次機會」與嚴格作答。 */
  answerSeconds() {
    const c = TerritoryGame.config;
    const n = c ? c.answerSeconds : 45;
    return (n === 0 || n) ? n : 45;
  },

  /* ---------- 嚴格作答 ----------
     學生的手法是:在電腦上把題目複製下來,開另一個分頁貼給 AI。
     所以真正要擋的不是「複製」,是「離開這個畫面」。

     兩層偵測:
       · 全螢幕:作答時進入全螢幕,離開就作廢
       · 可見性:切到別的分頁、切到別的視窗(blur)一樣作廢
     第二層其實比第一層準 —— 就算沒進全螢幕,切走也抓得到。
     兩個都是前端判定,但伺服器那邊有作答時限當底,繞過前端也來不及查。 */

  strictOn() {
    const c = TerritoryGame.config;
    return !!(c && c.strictMode !== false);
  },

  async enterStrict() {
    if (!this.strictOn()) return;
    const box = document.getElementById('studentView');
    try {
      if (box && box.requestFullscreen && !document.fullscreenElement) {
        await box.requestFullscreen();
      }
    } catch (e) {
      console.warn('[蜂巢戰紀] 無法進入全螢幕:', e.message);
    }

    this._onLeave = () => {
      // 進入全螢幕的那一瞬間也會觸發一次,要排掉
      if (document.fullscreenElement) return;
      this.violate('離開了全螢幕');
    };
    this._onHide = () => {
      if (document.visibilityState === 'hidden') this.violate('切換到別的分頁或視窗');
    };
    document.addEventListener('fullscreenchange', this._onLeave);
    document.addEventListener('visibilitychange', this._onHide);
    window.addEventListener('blur', this._onHide);
  },

  exitStrict() {
    document.removeEventListener('fullscreenchange', this._onLeave || (() => {}));
    document.removeEventListener('visibilitychange', this._onHide || (() => {}));
    window.removeEventListener('blur', this._onHide || (() => {}));
    this._onLeave = this._onHide = null;
    if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  },

  /* 違規:題目作廢。機會本來就在點開時登記掉了,所以不用再寫什麼 */
  violate(why) {
    if (!this.tQuestion) return;
    this.stopAnswerTimer();
    this.exitStrict();
    this.reportFail('作廢:' + why);
    this.tQuestion = null;
    this.tTargetHex = null;
    this.tPickedAnswer = null;
    this.render();
    const pen4 = (TerritoryGame.config || {}).wrongPenalty || 0;
    showWarResult(false, `${why},這一次作廢` +
      (pen4 > 0 ? `,倒扣 ${pen4} 佔領分` : '') + '。可以再挑戰這一題' + this.cooldownNote());
  },

  /* 作答倒數。時間到就關掉題目 —— 機會已經用掉了,不能再回來慢慢查。 */
  startAnswerTimer() {
    clearInterval(this.tTimer);
    /* 圓環的「滿格」= 這一次開始計時時剩下的時間。
       開題、換題、加時都會重新呼叫這裡,所以加時之後圓環會補滿 —— 看得出「多了時間」。 */
    this.tRingTotal = Math.max(1, this.tDeadline - Date.now());
    this.tTimer = setInterval(() => {
      const ms = Math.max(0, this.tDeadline - Date.now());
      const left = Math.ceil(ms / 1000);
      const el = document.getElementById('warCountdownBig');
      if (el) {
        el.textContent = left + ' 秒';
        const ring = el.closest('.war-q-ring');
        (ring || el).classList.toggle('is-urgent', left <= 10);
        const arc = ring && ring.querySelector('.war-q-ring-arc');
        if (arc) arc.style.strokeDashoffset = this.ringOffset(ms);
      }
      if (left <= 0) this.timeUpWarAnswer();
    }, 250);
  },

  /* 圓環還剩多少。圓周 2π×20 ≈ 125.7,offset 越大代表剩越少。 */
  ringOffset(ms) {
    const C = 125.7;
    const frac = Math.max(0, Math.min(1, ms / (this.tRingTotal || ms || 1)));
    return (C * (1 - frac)).toFixed(1);
  },

  /* 作答倒數畫成一圈會變短的圓環,中間寫秒數。
     原本只是一顆寫著「38 秒」的小膠囊,孩子要讀數字才知道快沒時間了;
     圓環一眼就看得出「還剩多少」。最後 10 秒變紅。 */
  warTimerRing() {
    const ms = Math.max(0, this.tDeadline - Date.now());
    const left = Math.ceil(ms / 1000);
    return `
      <span class="war-q-ring ${left <= 10 ? 'is-urgent' : ''}">
        <svg viewBox="0 0 48 48" width="48" height="48" aria-hidden="true">
          <circle class="war-q-ring-track" cx="24" cy="24" r="20" />
          <circle class="war-q-ring-arc" cx="24" cy="24" r="20"
                  stroke-dasharray="125.7" style="stroke-dashoffset:${this.ringOffset(ms)}"
                  transform="rotate(-90 24 24)" />
        </svg>
        <span class="war-q-timer" id="warCountdownBig" role="timer">${left} 秒</span>
      </span>`;
  },

  stopAnswerTimer() { clearInterval(this.tTimer); this.tTimer = null; },

  timeUpWarAnswer() {
    this.stopAnswerTimer();
    this.exitStrict();
    if (!this.tQuestion) return;
    this.reportFail('時間到');
    this.tQuestion = null;
    this.tTargetHex = null;
    this.tPickedAnswer = null;
    this.render();
    const pen3 = (TerritoryGame.config || {}).wrongPenalty || 0;
    showWarResult(false, '時間到,這一次算答錯' +
      (pen3 > 0 ? `,倒扣 ${pen3} 佔領分` : '') + '。可以再挑戰這一題' + this.cooldownNote());
  },

  cancelWarQuestion() {
    this.stopAnswerTimer();
    this.exitStrict();
    this.reportFail('放棄');
    this.tQuestion = null;
    this.tTargetHex = null;
    this.tPickedAnswer = null;
    this.render();
  },

  /* ---------- 選項順序隨機 ----------
     題庫有 529 題、抽題也確認過是均勻隨機的,學生卻還是能「記住題目
     快速答題」—— 因為他們記的不是題目,是**位置**。選項順序固定的話,
     看過一次就記得「選 B」,而且這種資訊一句話就能傳給同學,
     題庫再大也擋不住。

     所以每次點開題目都把選項重新排過。送出時送的仍然是**原本的索引**,
     所以安全規則那邊完全不用改,正確答案也一樣沒有離開伺服器。 */
  shuffleOptions(q) {
    // 只排有內容的選項(題目可能只有三個選項)
    const idx = q.options.map((o, i) => (o ? i : -1)).filter(i => i >= 0);
    for (let i = idx.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [idx[i], idx[j]] = [idx[j], idx[i]];
    }
    this.tOptionOrder = idx;
  },

  pickWarAnswer(i) {
    this.tPickedAnswer = i;      // i 是原本的索引,不是畫面上的位置
    this.render();
  },

  renderWarQuestion() {
    const q = this.tQuestion;
    const d = DIFFICULTY[q.difficulty] || DIFFICULTY.easy;
    const c = TerritoryGame.config;
    const cell = TerritoryGame.map[this.tTargetHex] || {};
    const mine = cell.battle ? (cell.battle.points[String(this.myGroupIdx())] || 0) : 0;

    const mineColor = GROUP_COLORS[this.myGroupIdx() % GROUP_COLORS.length];
    const foe = (cell.owner === null || cell.owner === undefined) ? null : cell.owner;
    const foeColor = foe === null ? null : GROUP_COLORS[foe % GROUP_COLORS.length];
    const need = Math.max(0, (c.threshold || 5) - mine);
    const pct = Math.min(100, Math.round(mine / (c.threshold || 5) * 100));

    return `
      <div class="war-question">
        <!-- 攻打誰、打到哪裡了。這是整個畫面最該先看到的事 ——
             原本它是一行灰色小字,被難度標籤和按鈕蓋過去。 -->
        <div class="war-target" style="--foe:${foeColor || 'var(--moss)'}">
          <div class="war-target-top">
            <span class="war-target-label">攻打</span>
            <span class="war-target-who">
              ${foe === null ? '空白地塊' : `第 ${foe + 1} 組的地`}
            </span>
            <span class="war-target-clock">${this.warTargetClock(c, cell)}</span>
          </div>
          <div class="war-target-bar">
            <span class="war-target-fill" style="width:${pct}%; background:${mineColor}"></span>
          </div>
          <div class="war-target-foot">
            <span>我方 <strong class="war-target-mine">${mine}</strong> / ${c.threshold} 分</span>
            <span class="war-target-need">${need > 0 ? `還差 ${need} 分拿下` : '已達門檻!'}</span>
          </div>
        </div>

        <div class="war-q-head">
          ${/* 答過的題目只拿一半 —— 要先講,不然他答對了看到分數變少
                會以為系統壞了 */''}
          <span class="war-q-diff" style="background:${d.color}">
            ${d.label} · 答對 +${this.isRepeat(this.tQuestion.id)
              ? this.repeatPoints(d.points) : d.points} 佔領分</span>
          ${this.isRepeat(this.tQuestion.id)
            ? '<span class="war-q-again">這一題你答過了,所以只拿一半</span>' : ''}
          ${(c.wrongPenalty || 0) > 0
            ? `<span class="war-q-penalty">答錯 −${c.wrongPenalty}</span>` : ''}
          ${this.tDeadline > 0 ? this.warTimerRing() : ''}
        </div>

        <div class="war-q-acts">
          ${this.tDeadline > 0 && this.canUse('war_time') && !this.timeUseId ? `
            <button class="btn btn-ghost btn-small"
                    onclick="StudentApp.useTime()"
                    title="用掉一次加時,這一題多 ${this.skillPower('war_time')} 秒">
              ⏱️ 加時 +${this.skillPower('war_time')} 秒(剩 ${
                this.skillLeft('war_time')})</button>` : ''}
          ${this.canUse('war_hand') && !this.handUseId ? `
            <button class="btn btn-ghost btn-small"
                    onclick="StudentApp.useHand()"
                    title="用掉一次巧手,這次攻擊可以多換 ${this.skillPower('war_hand')} 題">
              ✋ 巧手 +${this.skillPower('war_hand')}(剩 ${this.skillLeft('war_hand')})</button>` : ''}
          ${this.tSwapsLeft > 0 ? `
            <button class="btn btn-ghost btn-small" ${this.tSwapping ? 'disabled' : ''}
                    onclick="StudentApp.swapQuestion()"
                    title="沒學過的單元可以換一題,但難度與分數都會降一階">
              ${this.tSwapping ? '換題中…' : `換題(還有 ${this.tSwapsLeft} 次)`}</button>` : ''}
          <button class="btn btn-ghost btn-small"
                  onclick="StudentApp.cancelWarQuestion()">放棄</button>
        </div>

        <div class="war-q-text noselect" oncopy="return false" oncontextmenu="return false"
             >${escapeHtml(q.text)}</div>

        ${/* 選項排成 2×2 的大按鈕,像遊戲的答題鍵,手指一按就中。
              有任何一個選項太長(一行放不下)就改回一排一個,免得字被擠成好幾行。 */''}
        <div class="war-q-options ${q.options.some(o => o && String(o).length > 14) ? 'is-long' : ''}"
             role="radiogroup" aria-label="選項">
        ${(this.tOptionOrder || q.options.map((o, i) => i))
            .map((orig, pos) => q.options[orig] ? `
          <label class="student-option war-q-option noselect ${this.tPickedAnswer === orig ? 'picked' : ''}"
                 role="radio" aria-checked="${this.tPickedAnswer === orig ? 'true' : 'false'}" tabindex="0"
                 oncopy="return false" oncontextmenu="return false"
                 onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();StudentApp.pickWarAnswer(${orig})}"
                 onclick="StudentApp.pickWarAnswer(${orig})">
            <span class="student-option-letter">${'ABCD'[pos]}</span>
            <span class="war-q-option-text">${escapeHtml(q.options[orig])}</span>
          </label>` : '').join('')}
        </div>

        <button class="btn btn-primary btn-block btn-large" style="margin-top:14px;"
                ${this.tPickedAnswer === null || this.tSubmitting ? 'disabled' : ''}
                onclick="StudentApp.submitWarAnswer()">
          ${this.tSubmitting ? '送出中…'
            : this.tPickedAnswer === null ? '請先選一個答案' : '送 出'}
        </button>
      </div>`;
  },

  /* 答錯時規則會拒絕寫入。這不是錯誤,而是判定結果 ——
     正確答案不需要送到學生端,也就無從偷看。 */
  async submitWarAnswer() {
    if (this.tPickedAnswer === null || this.tSubmitting) return;
    this.stopAnswerTimer();
    this.exitStrict();
    this.tSubmitting = true;
    this.render();

    const groupIdx = this.myGroupIdx();
    /* 答過的題目只拿一半 */
    const round = this.roundOf(this.tQuestion.id);
    const raw = DIFFICULTY[this.tQuestion.difficulty].points;
    const base = round > 1 ? this.repeatPoints(raw) : raw;
    // 猛擊:倍率看守護獸的階段。規則會拿技能紀錄上的強度核對,前端只是照著算
    const boosted = !!this.warPowerUse;
    const mult = boosted ? (this.warPowerMult || 1) : 1;
    const points = base * mult;
    this.tTried.add(this.tQuestion.id);

    try {
      await Cloud.sendTerritoryEvent(this.classInfo.classId, Cloud.uid, {
        studentId: this.classInfo.studentId,
        studentName: this.classInfo.name,
        groupIdx,
        hexKey: this.tTargetHex,
        questionId: this.tQuestion.id,
        attemptId: this.tAttemptId,
        answer: this.tPickedAnswer,
        points,
        round,
        skillId: boosted ? 'war_power' : '',
        skillUseId: boosted ? this.warPowerUse : ''
      });
      this.tSolved[this.tQuestion.id] = round;
      if (typeof SFX !== 'undefined') SFX.play('correct');
      showWarResult(true, `為第 ${groupIdx + 1} 組拿下 ${points} 佔領分` +
        (boosted ? `(⚔️ 猛擊 ×${mult})` : '') +
        (round > 1 ? '(這一題你答過了,只拿一半)' : ''));
    } catch (e) {
      if (e.code === 'permission-denied') {
        // 答案由安全規則在伺服器端比對,被拒絕就代表答錯
        if (typeof SFX !== 'undefined') SFX.play('wrong');
        this.reportFail('答錯');
        const pen = (TerritoryGame.config || {}).wrongPenalty || 0;
        showWarResult(false, '這一題答錯了' +
          (pen > 0 ? `,這一格倒扣 ${pen} 佔領分` : '') +
          '。可以再挑戰這一題,但會先輪到還沒做過的題目' + this.cooldownNote(),
          pen > 0 ? this.shieldOffer(this.tAttemptId) : '');
      } else {
        console.error(e);
        showWarResult(null, '送出失敗:' + e.message);
      }
    } finally {
      this.tSubmitting = false;
      this.tQuestion = null;
      this.tTargetHex = null;
      this.render();
    }
  }
});
