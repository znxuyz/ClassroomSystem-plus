/* ============================================
   學生端 — 積木冒險
   ────────────────────────────────────────────
   孩子在這裡做的事:讀題目 → 拼積木 → 自己按按鈕試 → 按「檢查」
   → 對了就交出去。

   ── 為什麼要讓他自己檢查 ──
   練習最重要的是**立刻知道哪裡不對**。等老師批改,下一節課才知道,
   那時候他早就忘了自己當初在想什麼。
   所以老師發下來的是一份「考卷」(劇本 + 每一步預期的畫面),
   學生的裝置拿著考卷就能自己判 —— 但考卷裡沒有老師的積木,
   所以也抄不到答案(見 js/blocks/03-judge.js)。

   ── 分數還是老師發 ──
   交出去的是**程式本身**,不是「我過了」。老師那一端會自己再判一次
   才給分 —— 和測驗、兌換一樣,前端說的話不算數。
============================================ */

Object.assign(StudentApp, {
  blockTasks: [],        // 老師發下來的考卷
  myBlockWork: {},       // { taskId: { program, at, pass } }
  bkTask: null,          // 正在做的那一題
  bkResult: null,        // 這次檢查的結果
  bkHints: 0,            // 這一題用掉幾條提示(換一條少一顆星)

  watchBlockTasks() {
    if (this.unsubBlocks) this.unsubBlocks();
    if (!Cloud.db) return;        // 單機 / 測試環境:沒有雲端就不接監聽
    this.unsubBlocks = Cloud.watchBlockTasks(this.classInfo.classId, data => {
      this.blockTasks = (data && data.tasks) || [];
      /* 已經進到題目裡面的人也要跟著更新。
         bkTask 是進去那一刻抄下來的一份 —— 不更新的話,老師之後改的
         題目敘述、提示、甚至「圖案自己畫」那個設定,他都拿不到。
         他會對著舊考卷一直被判錯,而老師看自己的畫面是對的,
         兩邊永遠對不起來(實際發生過:老師改了標題、勾了圖案自己畫,
         學生那邊完全沒變,還一直卡在同一個地方)。

         **只換考卷,不要碰他正在寫的程式** —— 程式在編輯器裡,
         重新 mount 會把他的進度洗掉。 */
      if (this.bkTask) {
        const fresh = this.blockTasks.find(t => t.id === this.bkTask.id);
        if (fresh) {
          const sameJudge = JSON.stringify(fresh.script) === JSON.stringify(this.bkTask.script)
            && fresh.drawFree === this.bkTask.drawFree;
          this.bkTask = fresh;
          // 判法變了,上一次的結果就不算數了
          if (!sameJudge) this.bkResult = null;
        } else {
          // 老師把這一題收回去了
          this.bkTask = null;
          this.bkResult = null;
          toast('老師把這一題收起來了');
        }
        if (!this.activeQuiz && this.tab === 'blocks') this.render();
        return;
      }
      if (!this.activeQuiz && this.tab === 'blocks') this.render();
    });
  },

  async loadMyBlockWork() {
    if (!Cloud.db) { this.myBlockWork = {}; return; }
    try {
      const d = await Cloud.getMyBlockWork(this.classInfo.classId, Cloud.uid);
      this.myBlockWork = (d && d.work) || {};
      this.myLogic = (d && d.logic) || {};      // 邏輯挑戰:送出了、老師端還沒給分的
      LogicStage.sync();
    } catch (e) {
      this.myBlockWork = {};
    }
  },

  /* ---------- 進出一題 ---------- */
  /* 我這一題拿幾顆星 */
  bkStars(id) {
    const w = this.myBlockWork[id];
    return (w && w.stars) || 0;
  },

  bkLocked(id) {
    const i = this.blockTasks.findIndex(t => t.id === id);
    return !taskUnlocked(this.blockTasks, i, x => this.bkStars(x), this.bkOpened());
  },

  /* ---------- 積木冒險的三個技能 ----------
     偵錯、工具箱、開路都是「對某一題用一次」,所以紀錄的 ref 就是題目 id。
     每次都從 skillUses 重算,不另外存 —— 換裝置、重新整理都接得回來,
     而且老師那一端看的是同一批紀錄,算出來的星星不會和學生看到的不一樣。 */
  bkUse(skillId, taskId) {
    return (this.skillUses || []).find(u => u.skillId === skillId && u.ref === taskId) || null;
  },

  /* 🔍 偵錯:這一題有幾條提示不扣星 */
  bkHintFree(taskId) {
    const u = this.bkUse('bk_debug', taskId);
    return u ? (u.power || 1) : 0;
  },

  /* 🧰 工具箱:這一題第三顆星的積木上限多幾塊 */
  bkLimitBonus(taskId) {
    const u = this.bkUse('bk_room', taskId);
    return u ? (u.power || 0) : 0;
  },

  /* 🔓 開路:被先開起來的那幾關。
     在第 i 關用開路,開的是它後面的 power 關。 */
  bkOpened() {
    const out = new Set();
    (this.skillUses || []).forEach(u => {
      if (u.skillId !== 'bk_open') return;
      const i = this.blockTasks.findIndex(t => t.id === u.ref);
      if (i < 0) return;
      for (let k = 1; k <= (u.power || 1); k++) {
        const t = this.blockTasks[i + k];
        if (t) out.add(t.id);
      }
    });
    return out;
  },

  async bkUseSkill(skillId) {
    const t = this.bkTask;
    if (!t) return;
    if (!this.canUse(skillId)) { toast('這個技能現在用不了'); return; }
    if (this.bkUse(skillId, t.id)) { toast('這一題已經用過這個技能了'); return; }
    try {
      await this.spendSkill(skillId, t.id);
      const sk = SkillEngine.byId(skillId);
      toast(`${sk.icon} ${sk.name}!`);
      if (skillId === 'bk_open') { this.render(); return; }
      // 偵錯與工具箱會改變星數,所以當場重算一次
      this.bkCheck();
      this.bkSyncButtons();
    } catch (e) {
      toast(this.skillError(e));
    }
  },

  bkOpen(id) {
    if (this.bkLocked(id)) { toast('先把前一關做出來,這一關就開了'); return; }
    this.bkTask = this.blockTasks.find(t => t.id === id) || null;
    this.bkResult = null;
    this.bkHints = (this.myBlockWork[id] || {}).hintsUsed || 0;
    this.render();
    if (!this.bkTask) return;
    const saved = this.myBlockWork[id];
    BlockEditor.mount('bkStuEditor', {
      program: (saved && saved.program) || [],
      palette: this.bkTask.palette || null,
      onChange: p => { BlockSim.setProgram(p); this.bkResult = null; this.bkSyncButtons(); }
    });
    BlockSim.mount('bkStuSim', BlockEditor.value());
  },

  bkClose() {
    this.bkTask = null;
    this.bkResult = null;
    this.render();
  },

  /* 檢查之後只改那兩塊,不整頁重畫 —— 重畫會把學生正在拼的工作區
     捲動位置與選取的插入點弄掉,他得重新找自己做到哪裡。 */
  bkSyncButtons() {
    const box = document.getElementById('bkStuResult');
    if (box) box.innerHTML = this.renderBkResult();
  },

  bkCheck() {
    const t = this.bkTask;
    if (!t) return;
    const program = BlockEditor.value();
    const bad = BlockJudge.precheck(program);
    if (bad) { this.bkResult = { kind: 'hint', text: bad }; this.bkSyncButtons(); return; }

    /* **整份考卷都要傳進去。**
       這裡本來是自己重組一份 { script, expect } —— 結果把 drawFree、
       expectAll、seeds 全部丟掉了:
         · drawFree 沒了 → 「圖案自己畫」完全沒生效。橫幅照樣顯示
           (那是讀題目畫的),但判定嚴格比對每一張圖,學生畫得再對也過不了。
         · expectAll / seeds 沒了 → 只用一種亂數判,少寫一支的作品會矇混過關。
       老師改的設定要生效,就不能在這裡挑欄位。 */
    const r = BlockJudge.runCompiled(t, program);
    const stars = starsFor(t, program, {
      pass: r.pass, hintsUsed: this.bkHints,
      hintFree: this.bkHintFree(t.id), limitBonus: this.bkLimitBonus(t.id) });
    this.bkResult = {
      kind: r.pass ? 'pass' : 'fail',
      text: BlockJudge.explain(r),
      score: BlockJudge.score(r),
      stars,
      blocks: blockCount(program),
      steps: r.steps
    };
    this.bkSyncButtons();
  },

  async bkSubmit() {
    const t = this.bkTask;
    if (!t) return;
    const program = BlockEditor.value();
    try {
      await Cloud.saveBlockWork(this.classInfo.classId, Cloud.uid, {
        uid: Cloud.uid,
        studentId: this.classInfo.studentId,
        name: this.classInfo.name,
        work: { ...this.myBlockWork,
                [t.id]: { program, at: Date.now(),
                          hintsUsed: this.bkHints,
                          stars: (this.bkResult && this.bkResult.stars) || 1 } }
      });
      this.myBlockWork[t.id] = { program, at: Date.now(),
                                 hintsUsed: this.bkHints,
                                 stars: (this.bkResult && this.bkResult.stars) || 1 };
      toast('✦ 交出去了!老師看過就會給分');
      this.bkSyncButtons();
    } catch (e) {
      toast('交不出去:' + (e.code || e.message));
    }
  },

  bkUseHint() {
    const t = this.bkTask;
    if (!t) return;
    const hints = t.hints || [];
    if (this.bkHints >= hints.length) return;
    this.bkHints++;
    this.bkSyncButtons();
  },

  /* ---------- 畫面 ---------- */
  renderBlocksTab() {
    if (this.bkTask) return this.renderBkWork();

    const list = this.blockTasks;
    if (!list.length) {
      return this.pageEmpty('⬚', '目前沒有積木冒險',
        '老師開放題目時會出現在這裡。做出來的功能對了就有分數。');
    }

    const d = this.blocksData();
    return `
      <div class="bk-map-head">
        <span class="bk-map-title">積木冒險</span>
        <span class="bk-map-stars">★ ${d.total} / ${d.max}</span>
      </div>
      <div class="bk-map">
        ${d.items.map(x => x.nodeHtml).join('')}
      </div>
      <div class="bk-map-legend">
        ★ 做出來了　★★ 而且沒用提示　★★★ 而且積木夠精簡 ——
        做完回頭整理一下,第三顆星隨時補得回來。
      </div>`;
  },

  /* 3.55.0:關卡地圖的資料拆出來,原本那一頁和島上的冒險地圖(js/student/13k-scene-blocks.js)共用。
     關卡地圖:一條往下走的路,守護獸站在「現在該挑戰的那一關」。
     鎖住的關卡還是看得到 —— 看得到才有往前走的理由,
     只是點不開(點了會告訴他「先把前一關做出來」)。 */
  blocksData() {
    const list = this.blockTasks || [];
    const petIcon = this.student ? PetEngine.getIcon(this.student) : '🐣';
    const total = list.reduce((n, t) => n + this.bkStars(t.id), 0);
    // 🔓 開路開起來的關卡也要算進去,不然用了技能地圖上還是鎖著、點不進去
    const opened = this.bkOpened();
    const here = list.findIndex((t, i) =>
      this.bkStars(t.id) === 0 && taskUnlocked(list, i, x => this.bkStars(x), opened));
    const items = list.map((t, i) => {
      const stars = this.bkStars(t.id);
      const locked = !taskUnlocked(list, i, x => this.bkStars(x), opened);
      const cur = i === here;
      const note = locked ? '過了前一關就開' : (stars ? '可以再挑戰拿更多星' : t.points + ' 分');
      const nodeHtml = `
          <div class="bk-node ${locked ? 'is-locked' : ''} ${stars ? 'is-done' : ''}
                      ${cur ? 'is-here' : ''}">
            <button class="bk-node-dot" ${locked ? 'disabled' : ''}
                    onclick="StudentApp.bkOpen('${t.id}')">
              ${locked ? '🔒' : (stars ? starText(stars).slice(0, 1) : (i + 1))}
            </button>
            <button class="bk-node-card" ${locked ? 'disabled' : ''}
                    onclick="StudentApp.bkOpen('${t.id}')">
              <div class="bk-node-name">第 ${i + 1} 關 · ${escapeHtml(t.name)}</div>
              ${t.spec ? `<div class="bk-node-spec">${escapeHtml(t.spec)}</div>` : ''}
              <div class="bk-node-meta">
                <span class="bk-node-stars ${stars ? 'on' : ''}">${starText(stars)}</span>
                <span>${note}</span>
              </div>
            </button>
            ${cur ? `<span class="bk-node-pet">${petIcon}</span>` : ''}
          </div>`;
      return { id: t.id, n: i + 1, name: t.name || '', spec: t.spec || '', stars, locked, cur, note, points: t.points || 0, nodeHtml };
    });
    return { total, max: list.length * 3, petIcon, items };
  },

  renderBkWork() {
    const t = this.bkTask;
    return `
      <div class="bk-stu-head">
        <button class="btn btn-ghost btn-small" onclick="StudentApp.bkClose()">← 回題目</button>
        <div class="bk-stu-title">${escapeHtml(t.name)}</div>
      </div>
      <div class="bk-stu-spec-box">${escapeHtml(t.spec || '')}</div>
      ${t.drawFree ? `
        <div class="bk-stu-draw-note">
          🎨 <strong>圖案自己畫</strong>:不用和老師畫得一樣。但<strong>同一種情況
          每次要顯示同一張</strong>,<strong>不同情況要畫得看得出差別</strong>,
          而且每張至少亮 ${BlockJudge.MIN_LIT} 顆燈。
        </div>` : ''}

      <div class="bk-stu-grid">
        <div class="bk-stu-sim">
          <div id="bkStuSim"></div>
          <div id="bkStuResult">${this.renderBkResult()}</div>
        </div>
        <div id="bkStuEditor"></div>
      </div>`;
  },

  /* 提示。換一條少一顆星,所以要先講清楚再換;
     但沒有任何責備的字 —— 換提示永遠比放棄好。 */
  renderBkHints() {
    const t = this.bkTask;
    const hints = (t && t.hints) || [];
    if (!hints.length) return '';
    const used = hints.slice(0, this.bkHints);
    const left = hints.length - this.bkHints;
    const free = this.bkHintFree(t.id);
    return `
      <div class="bk-stu-hints">
        ${used.map((h, i) => `
          <div class="bk-stu-hint"><b>提示 ${i + 1}</b>${escapeHtml(h)}</div>`).join('')}
        ${left > 0 ? `
          <button class="btn btn-ghost btn-block btn-small" onclick="StudentApp.bkUseHint()">
            卡住了?看一條提示(還有 ${left} 條 · ${free > 0 ? '🔍 這一題不扣星' : '會少一顆星'})
          </button>` : ''}
      </div>`;
  },

  /* 這一題用得上的技能。
     已經用過的就標出來,不給再按 —— 按了只會被擋,那很差。 */
  renderBkSkills() {
    const t = this.bkTask;
    if (!t || !this.skillsOn()) return '';
    const btn = (id, label, hint) => {
      if (!this.owns(id)) return '';
      const used = this.bkUse(id, t.id);
      const sk = SkillEngine.byId(id);
      if (used) return `<span class="bk-skill-on">${sk.icon} ${sk.name}已生效</span>`;
      if (this.skillLeft(id) <= 0) return '';
      return `<button class="btn btn-ghost btn-small"
                 onclick="StudentApp.bkUseSkill('${id}')" title="${hint}"
                 >${sk.icon} ${label}(剩 ${this.skillLeft(id)})</button>`;
    };
    const parts = [
      btn('bk_debug', '偵錯', '這一題看提示不扣星'),
      btn('bk_room', `工具箱 +${this.skillPower('bk_room')}`, '第三顆星的積木上限放寬'),
      btn('bk_open', '開路', '沒過也先把下一關開起來'),
      /* 放大鏡只有「檢查沒過」時才有意義 */
      (this.bkResult && this.bkResult.kind === 'fail')
        ? btn('bk_scope', '放大鏡', '把每一步攤開來看,不只第一個錯的地方') : ''
    ].filter(Boolean);
    return parts.length ? `<div class="bk-stu-skills">${parts.join('')}</div>` : '';
  },

  /* 🔬 放大鏡:把每一步攤開。
     平常只講「第一個不一樣的地方」就夠了,但有時候錯的是一個規律
     (每次都少 1、順序反了),只看一步看不出來。整排攤開才看得見。 */
  renderBkTrace(r) {
    const steps = r.steps || [];
    if (!steps.length) return '';
    const deep = (this.bkUse('bk_scope', (this.bkTask || {}).id) || {}).power >= 2;
    return `
      <div class="bk-trace">
        <div class="bk-trace-head">🔬 每一步攤開來看</div>
        ${steps.map(s => `
          <div class="bk-trace-row ${s.ok ? 'ok' : 'bad'}">
            <span class="bk-trace-step">${escapeHtml(s.label)}</span>
            <span class="bk-trace-got">${escapeHtml(BlockVM.describeScreen(s.got))}</span>
            ${!s.ok && deep
              ? `<span class="bk-trace-want">應該是 ${
                   escapeHtml(BlockVM.describeScreen(s.expect))}</span>` : ''}
          </div>`).join('')}
      </div>`;
  },

  renderBkResult() {
    const r = this.bkResult;
    const t = this.bkTask;
    const done = t && this.myBlockWork[t.id];
    const limit = t
      ? ((t.starLimitPublic || 0) + (t.starLimitPublic ? this.bkLimitBonus(t.id) : 0))
      : 0;
    const actions = `
      <div class="bk-stu-acts">
        <button class="btn btn-primary btn-block" onclick="StudentApp.bkCheck()">檢查看看</button>
        ${r && r.kind === 'pass'
          ? `<button class="btn btn-accent btn-block" onclick="StudentApp.bkSubmit()">${
               done ? '再交一次' : '交出去'}</button>`
          : ''}
      </div>
      ${this.renderBkSkills()}
      ${this.renderBkHints()}`;

    if (!r) {
      return `<div class="bk-stu-hint">
        先用上面那台 micro:bit 按按看,覺得做出來了就按「檢查看看」。
      </div>${actions}`;
    }
    if (r.kind === 'hint') {
      return `<div class="bk-stu-msg hint">${escapeHtml(r.text)}</div>${actions}`;
    }
    if (r.kind === 'pass') {
      /* 過了就告訴他離下一顆星還差什麼 —— 三顆星永遠拿得到,
         所以每一次過關都還有下一個目標。 */
      let next = '';
      if (r.stars === 1) next = '用了提示,所以這一次是一顆星。下次不用提示就有兩顆。';
      else if (r.stars === 2 && limit) {
        next = `你用了 ${r.blocks} 塊積木 —— 減到 ${limit} 塊以內就是三顆星,`
             + '回頭看看有沒有多做了什麼。';
      }
      return `
        <div class="bk-stu-msg pass">
          <div class="bk-stu-got">${starText(r.stars)}</div>
          ✦ ${escapeHtml(r.text)}
          ${next ? `<div class="bk-stu-next">${escapeHtml(next)}</div>` : ''}
        </div>${actions}`;
    }
    /* 沒過:講清楚卡在哪一步,並且讓他看到自己已經對了幾步 ——
       「全錯」和「只差最後一步」感覺差很多。 */
    return `
      <div class="bk-stu-msg fail">
        <div class="bk-stu-bar"><span style="width:${r.score}%"></span></div>
        <div class="bk-stu-bar-label">已經對了 ${r.score}%</div>
        ${escapeHtml(r.text)}
        ${this.bkUse('bk_scope', t.id) ? this.renderBkTrace(r) : ''}
      </div>${actions}`;
  }
});
