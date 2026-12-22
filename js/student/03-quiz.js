/* ============================================
   學生端 — 測驗作答
   ────────────────────────────────────────────
   一般交卷與逐題搶答兩種流程。逐題搶答一次只給一題、
   送出才看得到下一題,而且不當場告知對錯 ——
   否則先答完的人可以把答案傳出去。
============================================ */

Object.assign(StudentApp, {
  /* ---------- 作答 ---------- */

  async openQuiz(quizId) {
    const quiz = this.quizzes.find(q => q.id === quizId);
    if (!quiz) return;
    this.activeQuiz = quiz;
    this.draftAnswers = {};
    this.restoreCuts(quiz);

    // 逐題搶答:先查自己已經答過哪幾題,重新整理或換裝置都接得回去
    if (quiz.scoreMode === 'perQuestion') {
      try {
        this.qAnswered = await Cloud.listMyQuizAnswers(
          this.classInfo.classId, quiz.id, Cloud.uid);
      } catch (e) {
        /* 讀不到答過哪幾題就先不進去:進去的話會從第 1 題重來,送出又被擋 */
        console.error(e);
        this.activeQuiz = null;
        this.qAnswered = {};
        toast('讀不到你的作答紀錄,請再按一次');
        this.render();
        return;
      }
      this.qPicked = null;
    }
    this.render();
  },

  async closeQuiz() {
    const quiz = this.activeQuiz;
    this.activeQuiz = null;
    this.draftAnswers = {};
    this.cutMap = {};
    this.redo = null;
    this.qPicked = null;
    // 逐題搶答離開時把進度更新回列表,不然還是顯示舊的題數
    if (quiz && quiz.scoreMode === 'perQuestion') {
      this.qProgress[quiz.id] = Object.keys(this.qAnswered).length;
    }
    this.qAnswered = {};
    this.render();
  },

  /* ---------- 選項順序隨機 ----------
     和蜂巢戰紀同一個理由:選項順序固定的話,學生記「那題選 B」就好,
     而且一句話就能傳給同學。題目再多也擋不住,因為記的是位置不是內容。

     但這裡不能像蜂巢戰紀那樣「每次點開都重排」——
     測驗是一邊看一邊作答的,每次重繪都換順序,學生選到一半會錯亂。
     所以用「學號 + 測驗 + 題號」當種子算出固定的順序:
       · 同一個學生、同一題,重新整理也是同一個順序
       · 不同學生拿到的順序不一樣
       · 不必存任何東西,算出來的
     送出的仍然是原本的索引,所以批改完全不受影響。 */
  optionOrder(quizId, q) {
    if (!q.options || q.type !== 'choice') return null;
    const key = `${quizId}::${q.id}`;
    if (!this.qOrder) this.qOrder = {};
    if (this.qOrder[key]) return this.qOrder[key];

    // 字串雜湊 → 種子。帶上學號,所以每個學生的順序都不一樣
    const seedStr = `${this.classInfo.studentId}::${key}`;
    let h = 2166136261;
    for (let i = 0; i < seedStr.length; i++) {
      h ^= seedStr.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    const rnd = seededRandom(h);

    const idx = q.options.map((o, i) => (o ? i : -1)).filter(i => i >= 0);
    for (let i = idx.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [idx[i], idx[j]] = [idx[j], idx[i]];
    }
    this.qOrder[key] = idx;
    return idx;
  },

  setAnswer(qId, value) {
    this.draftAnswers[qId] = value;
  },

  /* ---------- 逐題搶答 ----------
     一次只看一題,送出才看得到下一題,不能回頭改。
     每一題的時間戳由伺服器蓋,所以「誰最快答對這一題」是伺服器認定的。
     對錯不會當場告訴學生 —— 正確答案留在老師那裡,結算時才批改,
     否則先答的人可以把答案傳給還沒答的人。 */

  currentQIndex() {
    const quiz = this.activeQuiz;
    const i = quiz.questions.findIndex(q => !this.qAnswered[q.id]);
    return i;                                  // -1 = 全部答完
  },

  pickQAnswer(value) {
    this.qPicked = value;
    this.render();
  },

  /* 簡答題邊打字邊切換送出鈕。這裡不整頁重繪 —— 會把游標踢掉。 */
  syncQSendBtn() {
    const btn = document.getElementById('qSendBtn');
    if (btn) btn.disabled = !String(this.qPicked || '').trim();
  },

  async sendQAnswer() {
    if (this.qPicked === null || this.qPicked === undefined || this.qSending) return;
    const quiz = this.activeQuiz;
    const q = quiz.questions[this.currentQIndex()];
    if (!q) return;

    this.qSending = true;
    this.render();
    try {
      await Cloud.sendQuizAnswer(this.classInfo.classId, quiz.id, Cloud.uid, {
        studentId: this.classInfo.studentId,
        studentName: this.classInfo.name,
        questionId: q.id,
        answer: this.qPicked
      });
      this.qAnswered[q.id] = { answer: this.qPicked };
      this.qPicked = null;
    } catch (e) {
      console.error(e);
      toast(e.code === 'permission-denied'
        ? '這一題已經答過了,或測驗已經結束'
        : '送出失敗:' + e.message);
    } finally {
      this.qSending = false;
      this.render();
    }
  },

  renderPerQuestionPage() {
    const quiz = this.activeQuiz;
    const idx = this.currentQIndex();
    const total = quiz.questions.length;
    const doneCount = total - quiz.questions.filter(q => !this.qAnswered[q.id]).length;

    const head = `
      <header class="student-header">
        <div class="student-class">${escapeHtml(quiz.title)}</div>
        <button class="btn btn-ghost btn-small" onclick="StudentApp.closeQuiz()">← 返回</button>
      </header>`;

    if (idx < 0) {
      return `${head}
        <main class="student-main">
          <div class="qrace-done">
            <div class="qrace-done-mark">✓</div>
            <div class="qrace-done-text">${total} 題都答完了</div>
            <div class="qrace-done-note">
              ${quiz.settleAt && Date.now() < quiz.settleAt
                ? formatSettleAt(quiz.settleAt) + ' 公布成績'
                : '老師結算後就會看到成績'}
            </div>
          </div>
          <button class="btn btn-primary btn-block btn-large"
                  onclick="StudentApp.closeQuiz()">回到測驗列表</button>
        </main>`;
    }

    const q = quiz.questions[idx];
    const picked = this.qPicked;

    let options = '';
    if (q.type === 'choice') {
      const cut = this.cutOf(q.id);
      // 顯示順序打亂,但送出的仍是原本的索引
      options = this.optionOrder(quiz.id, q).map((oi, pos) => cut.includes(oi) ? `
        <div class="student-option is-cut">
          <span class="student-option-letter">${'ABCD'[pos]}</span>
          <span>${escapeHtml(q.options[oi])}</span>
        </div>` : `
        <div class="student-option ${picked === oi ? 'picked' : ''}"
             onclick="StudentApp.pickQAnswer(${oi})">
          <span class="student-option-letter">${'ABCD'[pos]}</span>
          <span>${escapeHtml(q.options[oi])}</span>
        </div>`).join('');
    } else if (q.type === 'truefalse') {
      options = `
        <div class="student-option ${picked === true ? 'picked' : ''}"
             onclick="StudentApp.pickQAnswer(true)">○ 正確</div>
        <div class="student-option ${picked === false ? 'picked' : ''}"
             onclick="StudentApp.pickQAnswer(false)">✕ 錯誤</div>`;
    } else {
      options = `<input type="text" class="student-short-input" placeholder="在這裡作答"
                   value="${picked ? escapeHtml(String(picked)) : ''}"
                   oninput="StudentApp.qPicked = this.value; StudentApp.syncQSendBtn()" />`;
    }

    return `${head}
      <main class="student-main">
        <div class="qrace-bar">
          <div class="qrace-progress">第 ${idx + 1} / ${total} 題</div>
          <div class="qrace-hint">每題各自比快 · 前 ${quiz.topN} 名答對得分</div>
        </div>
        <div class="qrace-track">
          ${quiz.questions.map((_, i) =>
            `<span class="qrace-dot ${i < doneCount ? 'done' : i === idx ? 'now' : ''}"></span>`
          ).join('')}
        </div>

        <div class="student-question">
          <div class="student-question-text">${escapeHtml(q.text)}</div>
          ${this.cutButton(quiz, q)}
          ${options}
        </div>

        <button class="btn btn-primary btn-block btn-large" id="qSendBtn"
                ${this.qSending || picked === null || picked === undefined || picked === '' ? 'disabled' : ''}
                onclick="StudentApp.sendQAnswer()">
          ${this.qSending ? '送出中…' : idx + 1 === total ? '送出最後一題' : '送出,下一題'}
        </button>
        <div class="student-note">送出後不能修改,也不會馬上告訴你對不對。</div>
      </main>`;
  },

  renderQuizPage() {
    const quiz = this.activeQuiz;
    if (quiz.scoreMode === 'perQuestion') {
      document.getElementById('studentView').innerHTML = this.renderPerQuestionPage();
      return;
    }
    const questions = quiz.questions.map((q, i) => `
      <div class="student-question">
        <div class="student-question-text">
          <span class="student-question-num">${i + 1}</span>${escapeHtml(q.text)}
        </div>

        ${this.redo && this.redoLocked(q.id)
          ? '<div class="student-note">這一題不能再改了(重來的題數用完了)</div>' : ''}
        ${q.type === 'choice' ? this.cutButton(quiz, q) : ''}
        ${q.type === 'choice' ? this.optionOrder(quiz.id, q).map((oi, pos) =>
          this.cutOf(q.id).includes(oi) ? `
          <label class="student-option is-cut">
            <span class="student-option-letter">${'ABCD'[pos]}</span>
            <span>${escapeHtml(q.options[oi])}</span>
          </label>` : `
          <label class="student-option ${this.draftAnswers[q.id] === oi ? 'picked' : ''}">
            <input type="radio" name="sq_${q.id}" value="${oi}"
                   ${this.draftAnswers[q.id] === oi ? 'checked' : ''}
                   ${this.redo && this.redoLocked(q.id) ? 'disabled' : ''}
                   onchange="StudentApp.setAnswer('${q.id}', ${oi})" />
            <span class="student-option-letter">${'ABCD'[pos]}</span>
            <span>${escapeHtml(q.options[oi])}</span>
          </label>`).join('') : ''}

        ${q.type === 'truefalse' ? `
          <label class="student-option">
            <input type="radio" name="sq_${q.id}"
                   ${this.draftAnswers[q.id] === true ? 'checked' : ''}
                   ${this.redo && this.redoLocked(q.id) ? 'disabled' : ''}
                   onchange="StudentApp.setAnswer('${q.id}', true)" /> ○ 正確
          </label>
          <label class="student-option">
            <input type="radio" name="sq_${q.id}"
                   ${this.draftAnswers[q.id] === false ? 'checked' : ''}
                   ${this.redo && this.redoLocked(q.id) ? 'disabled' : ''}
                   onchange="StudentApp.setAnswer('${q.id}', false)" /> ✕ 錯誤
          </label>` : ''}

        ${q.type === 'short' ? `
          <input type="text" class="student-short-input" placeholder="在這裡作答"
                 value="${escapeHtml(this.draftAnswers[q.id] == null ? '' : this.draftAnswers[q.id])}"
                 ${this.redo && this.redoLocked(q.id) ? 'disabled' : ''}
                 oninput="StudentApp.setAnswer('${q.id}', this.value)" />` : ''}
      </div>
    `).join('');

    document.getElementById('studentView').innerHTML = `
      <header class="student-header">
        <div class="student-class">${escapeHtml(quiz.title)}</div>
        <button class="btn btn-ghost btn-small" onclick="StudentApp.closeQuiz()">← 返回</button>
      </header>
      <main class="student-main">
        ${questions}
        <button class="btn btn-primary btn-block btn-large" id="submitQuizBtn"
                onclick="StudentApp.${this.redo ? 'sendRedo' : 'submit'}()">${
                  this.redo ? '送出修改' : '交 卷'}</button>
        <div class="student-note">${this.redo
          ? `🔁 重來中:最多改 ${this.redo.left} 題,只會算比較好的那一次。`
          : '交卷後無法修改,請確認每題都作答了。'}</div>
      </main>
    `;
  },

  /* ---------- 🧹 刪去 ----------
     畫掉幾個一定不對的選項。做在前端是可以的:選項本來就都在學生那裡,
     刪去沒有多給他任何資訊,只是幫他把「一定不對」的那幾個收起來。
     真正要守住的是**次數**,那一筆在伺服器上(spendSkill 會擋)。

     只對四選一這種題目開放:剩兩個選項再刪就等於直接給答案。 */
  cutOf(qid) { return (this.cutMap || {})[qid] || []; },

  /* 畫掉哪幾個,用題目 id 當種子算出來 ——
     **不能用 Math.random**:學生重新整理一次就會換一組,
     等於同一次技能可以看兩套不同的刪法,慢慢就把答案刪出來了。
     固定下來之後,重新整理只是把同一個結果再畫一次。
     最少留兩個選項:剩兩個再刪就等於直接送答案。 */
  cutPick(q, n) {
    const wrong = q.options
      .map((o, i) => (o && i !== q.answer) ? i : -1).filter(i => i >= 0);
    const live = q.options.filter(o => o).length;
    const take = Math.max(0, Math.min(n, wrong.length, live - 2));
    let h = 2166136261;
    for (const ch of String(q.id)) { h = ((h ^ ch.charCodeAt(0)) * 16777619) >>> 0; }
    const order = wrong.map((v, i) => {
      h = (h * 1103515245 + 12345) >>> 0;
      return { v, k: h };
    }).sort((a, b) => a.k - b.k).map(x => x.v);
    return order.slice(0, take);
  },

  /* 重新整理之後要把畫掉的那幾個畫回來 ——
     技能已經扣掉了,畫面卻復原的話等於白花一次。
     紀錄在 skillUses 裡(ref = 測驗 id # 題目 id),所以換裝置也接得回來。 */
  restoreCuts(quiz) {
    this.cutMap = {};
    if (!this.skillsOn()) return;
    const p = this.skillPower('quiz_cut') || 1;
    (this.skillUses || []).forEach(u => {
      if (u.skillId !== 'quiz_cut') return;
      const [qz, qid] = String(u.ref || '').split('#');
      if (qz !== quiz.id || !qid) return;
      const q = quiz.questions.find(x => x.id === qid);
      if (q) this.cutMap[qid] = this.cutPick(q, u.power || p);
    });
  },

  cutButton(quiz, q) {
    if (q.type !== 'choice') return '';
    const live = (q.options || []).filter(o => o).length;
    if (live < 3 || !this.canUse('quiz_cut')) return '';
    if (this.cutOf(q.id).length) return '';
    return `
      <button class="btn btn-ghost btn-small quiz-cut-btn"
              onclick="StudentApp.useCut('${quiz.id}','${q.id}')"
              title="用掉一次刪去,畫掉 ${this.skillPower('quiz_cut')} 個錯的選項">
        🧹 刪去 ${this.skillPower('quiz_cut')} 個錯的(剩 ${this.skillLeft('quiz_cut')})
      </button>`;
  },

  async useCut(quizId, qid) {
    const quiz = this.activeQuiz;
    const q = quiz && quiz.questions.find(x => x.id === qid);
    if (!q || !this.canUse('quiz_cut')) { toast('刪去現在用不了'); return; }
    try {
      await this.spendSkill('quiz_cut', quizId + '#' + qid);
      this.cutMap = this.cutMap || {};
      this.cutMap[qid] = this.cutPick(q, this.skillPower('quiz_cut') || 1);
      const take = this.cutMap[qid].length;
      // 畫掉的剛好是他選的,就把選擇清掉
      if (this.cutMap[qid].includes(this.qPicked)) this.qPicked = null;
      if (this.draftAnswers && this.cutMap[qid].includes(this.draftAnswers[qid])) {
        delete this.draftAnswers[qid];
      }
      toast(`🧹 畫掉了 ${take} 個錯的選項`);
      this.render();
    } catch (e) {
      toast(this.skillError(e));
    }
  },

  /* ---------- 🔁 重來 ----------
     交卷之後、老師結算之前,挑幾題重答。

     幾個刻意的決定:
       · 第一次交的那一份(answersFirst)原樣帶著 —— 老師結算時要靠它
         比「哪一次比較好」,安全規則也會驗這一條。
       · 畫面上只讓他改**技能強度**那麼多題,改滿了其他題就鎖起來。
         真正算數的仍然是老師那一端(effectiveAnswers),這裡只是先講清楚。
       · 只取比較好的那一次 —— 不這樣的話沒有人敢用。 */
  async openRedo(quizId) {
    const quiz = this.quizzes.find(q => q.id === quizId);
    if (!quiz || !this.canUse('quiz_redo')) { toast('重來現在用不了'); return; }
    const sub = this.submissions[quizId]
      || await Cloud.getMySubmission(this.classInfo.classId, quizId, Cloud.uid);
    if (!sub) { toast('找不到你的作答'); return; }

    const n = this.skillPower('quiz_redo') || 1;
    if (!confirm(`挑 ${n} 題重答嗎?\n\n`
      + `· 只會取比較好的那一次,改完反而錯了就算原本那次\n`
      + `· 最多改 ${n} 題,改完要再送出一次\n\n用了就不能收回。`)) return;

    try {
      this.redoUseId = await this.spendSkill('quiz_redo', quizId);
    } catch (e) {
      toast(this.skillError(e));
      return;
    }
    this.redo = {
      quizId,
      left: n,
      first: sub.answersFirst || sub.answers || {},
      base: sub.answers || {}
    };
    this.activeQuiz = quiz;
    this.draftAnswers = { ...(sub.answers || {}) };
    this.restoreCuts(quiz);
    this.render();
  },

  /* 這一題在重來模式下改得了嗎 */
  redoLocked(qid) {
    const r = this.redo;
    if (!r) return false;
    const changed = Object.keys(this.draftAnswers).filter(k =>
      JSON.stringify(this.draftAnswers[k]) !== JSON.stringify(r.base[k]));
    return changed.length >= r.left && !changed.includes(qid);
  },

  async sendRedo() {
    const r = this.redo;
    const quiz = this.activeQuiz;
    if (!r || !quiz) return;
    const changed = quiz.questions.filter(q =>
      JSON.stringify(this.draftAnswers[q.id]) !== JSON.stringify(r.base[q.id]));
    if (!changed.length) { toast('還沒有改任何一題'); return; }
    if (changed.length > r.left) { toast(`最多只能改 ${r.left} 題`); return; }

    const btn = document.getElementById('submitQuizBtn');
    if (btn) { btn.disabled = true; btn.textContent = '送出中…'; }
    try {
      await Cloud.redoAnswers(this.classInfo.classId, quiz.id, Cloud.uid, {
        answers: this.draftAnswers,
        answersFirst: r.first,
        useId: this.redoUseId || ''
      });
      toast(`🔁 改了 ${changed.length} 題。只會算比較好的那一次`);
      this.redo = null;
      this.activeQuiz = null;
      await this.refresh();
    } catch (e) {
      console.error(e);
      toast('送不出去:' + e.message);
      if (btn) { btn.disabled = false; btn.textContent = '送出修改'; }
    }
  },

  async submit() {
    const quiz = this.activeQuiz;
    const unanswered = quiz.questions.filter(q => {
      const a = this.draftAnswers[q.id];
      return a === undefined || a === null || a === '';
    });

    if (unanswered.length > 0) {
      if (!confirm(`還有 ${unanswered.length} 題沒作答,確定要交卷嗎?`)) return;
    }

    const btn = document.getElementById('submitQuizBtn');
    if (btn) { btn.disabled = true; btn.textContent = '送出中…'; }

    try {
      await Cloud.submitAnswers(this.classInfo.classId, quiz.id, Cloud.uid, {
        studentId: this.classInfo.studentId,
        studentName: this.classInfo.name,
        answers: this.draftAnswers
      });
      toast(quiz.settleAt && Date.now() < quiz.settleAt
        ? `✦ 已交卷!交卷順序已記錄,成績 ${formatSettleAt(quiz.settleAt)} 公布`
        : '✦ 已交卷!老師結算後積分會加到你的守護獸');
      this.activeQuiz = null;
      await this.refresh();
    } catch (e) {
      console.error(e);
      toast('交卷失敗:' + e.message);
      if (btn) { btn.disabled = false; btn.textContent = '交 卷'; }
    }
  }
});
