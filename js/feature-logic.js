/* ============================================
   邏輯挑戰 — 給分與進度表(老師端)
   ────────────────────────────────────────────
   題目、畫面都在 logic/(獨立的一頁,學生點進去才載入);
   這一支只管老師這一端:

   · 收:學生第一次答對時,程式和「看了幾個提示」寫在自己的
     blockWork/{uid} 的 logic 欄位。和積木冒險共用同一份文件、同一個監聽
     (BlockWork.start),所以沒有多花讀取。
   · 給分:這裡把程式重跑一次全部的測驗才發 —— 前端說的話不算數。
     一人一題只發一次。提示用了幾個沒辦法驗證,採信學生端
     (少看不出來,只差一兩分)。
   · 記:student.logic = { 'S0-1': '0-2-------' },一組一串、一格一題,
     '-' 是還沒,數字是看了幾個提示。跟著學生存進主文件,也送到他自己的
     mine/{學號};學生端看到就知道哪些已經入帳。
     **題目的 id 和順序不能改**,改了舊紀錄會對到別題。
============================================ */

const LogicWork = {
  busy: false,
  again: false,
  bad: new Set(),        // 重跑沒過的,這一次開著就不再重跑
  openKid: null,         // 進度表展開的是哪一位

  /* 題庫 + 引擎。有新紀錄要判、或打開進度表才載入 */
  lib() {
    /* 直接點開 index.html(單機模式)時瀏覽器不給載入模組 */
    if (location.protocol === 'file:') return Promise.reject(new Error('單機模式沒有邏輯挑戰'));
    const at = f => new URL('logic/js/' + f + '.js?v=' + Version.mine(), document.baseURI).href;
    return Promise.all([import(at('course')), import(at('engine'))]).then(([c, e]) => ({ ...c, ...e }));
  },

  /* 這一題給過分沒:沒有是 null,有就是看了幾個提示。學生端也用這一支 */
  used(logic, id) {
    const cut = id.lastIndexOf('-');
    const c = ((logic || {})[id.slice(0, cut)] || '')[Number(id.slice(cut + 1)) - 1];
    return c === undefined || c === '-' ? null : Number(c);
  },

  mark(student, id, hints) {
    const cut = id.lastIndexOf('-'), g = id.slice(0, cut), n = Number(id.slice(cut + 1)) - 1;
    const row = ((student.logic || {})[g] || '').padEnd(10, '-').split('');
    row[n] = String(hints);
    student.logic = { ...(student.logic || {}), [g]: row.join('') };
    student.logicAt = Date.now();
  },

  /* 送來了、還沒給分的 */
  waiting() {
    const out = [];
    BlockWork.all.forEach(doc => {
      const student = (state.students || []).find(s => s.id === doc.studentId);
      if (!student) return;
      Object.entries(doc.logic || {}).forEach(([id, w]) => {
        if (this.used(student.logic, id) === null && !this.bad.has(doc.uid + id + (w && w.at))) {
          out.push({ student, uid: doc.uid, id, w });
        }
      });
    });
    return out;
  },

  passed(lib, problem, x) {
    try {
      if (typeof x !== 'string' || x.length > 300000) return false;
      const program = JSON.parse(x);
      return problem.cases.every(c => lib.grade(program, [c])[0].ok);   // 錯一種就停,不必跑完
    } catch (e) { return false; }
  },

  async settle() {
    if (this.busy) { this.again = true; return; }
    if (!this.waiting().length) return;
    this.busy = true;
    const classId = state.classId;
    try {
      const lib = await this.lib();
      if (state.classId !== classId) return;      // 載入的時候換班了
      const byKid = new Map();
      this.waiting().forEach(({ student, uid, id, w }) => {
        const p = lib.COURSE_PROBLEMS.find(q => q.id === id);
        if (this.used(student.logic, id) !== null) return;
        if (!p || !this.passed(lib, p, w && w.x)) { this.bad.add(uid + id + (w && w.at)); return; }
        const hints = Math.max(0, Math.min(3, Math.floor(Number(w.h) || 0)));
        this.mark(student, id, hints);
        const got = byKid.get(student.id) || { points: 0, titles: [] };
        got.points += lib.after(p, hints);
        got.titles.push(p.title);
        byKid.set(student.id, got);
      });
      /* 同一位一次補好幾題就合成一筆,積分紀錄才不會被洗掉 */
      byKid.forEach((g, sid) => applyPointsToStudent(sid, g.points,
        g.titles.length === 1 ? `邏輯挑戰「${g.titles[0]}」` : `邏輯挑戰 ${g.titles.length} 題`));
      if (byKid.size) {
        renderAll();
        if (document.querySelector('#logicView.view.active')) renderLogicView();
      }
    } catch (e) {
      console.warn('[邏輯挑戰] 給分失敗,下次再試:', e.message);
    } finally {
      this.busy = false;
      if (this.again) { this.again = false; this.settle(); }
    }
  }
};

/* ---------- 進度表 ---------- */
async function renderLogicView() {
  const box = document.getElementById('logicBody');
  if (!box) return;
  if (!box.children.length) box.innerHTML = '<div class="empty-state">載入中…</div>';
  let lib;
  try { lib = await LogicWork.lib(); } catch (e) {
    if (location.protocol === 'file:') {
      box.innerHTML = '<div class="empty-state">邏輯挑戰要在網站上才能用,單機模式打不開</div>';
      return;
    }
    box.innerHTML = `<div class="empty-state"><div>題庫沒有載入成功,可能是網路不穩</div>
      <div class="empty-state-action"><button class="btn btn-ghost" onclick="renderLogicView()">再試一次</button></div></div>`;
    return;
  }
  const { COURSE, COURSE_PROBLEMS: ALL, STAGES, after } = lib;
  const kids = (state.students || []).map(s => {
    const on = p => LogicWork.used(s.logic, p.id);
    const done = ALL.filter(p => on(p) !== null);
    return { s, on, done, points: done.reduce((n, p) => n + after(p, on(p)), 0),
             tips: done.filter(p => on(p) > 0).length };
  });
  if (!kids.length) {
    box.innerHTML = '<div class="empty-state"><div class="empty-state-icon">⌸</div><div>這個班還沒有學生</div></div>';
    return;
  }
  const total = kids.reduce((n, k) => n + k.done.length, 0);
  const cell = (n, all) => `<td class="${n === all ? 'is-full' : ''}">${n} / ${all}
    <span class="lgt-bar"><i style="width:${n / all * 100}%"></i></span></td>`;
  const day = t => { const d = new Date(t); return `${d.getMonth() + 1}/${d.getDate()}`; };

  const detail = k => `<tr class="lgt-detail"><td colspan="${Object.keys(STAGES).length + 6}"><div class="lgt-groups">${
    COURSE.map(g => `<div class="lgt-group"><span>${escapeHtml(g.name)}</span><span class="lgt-dots">${
      g.problems.map((p, i) => {
        const u = k.on(p), say = u === null ? '還沒答對' : u ? `答對,看了 ${u} 個提示` : '答對,沒看提示';
        return `<i class="${u === null ? '' : u ? 'is-tip' : 'is-on'}" title="${escapeHtml(p.title)}:${say}"
                   aria-label="第 ${i + 1} 題 ${say}">${i + 1}</i>`;
      }).join('')}</span></div>`).join('')}</div>
    <div class="lgt-legend"><span class="lgt-dots"><i class="is-on">1</i></span>答對,沒看提示
      <span class="lgt-dots"><i class="is-tip">1</i></span>答對,看過提示
      <span class="lgt-dots"><i>1</i></span>還沒答對</div></td></tr>`;

  box.innerHTML = `
    <div class="lgt-sum">${[
      [`${kids.filter(k => k.done.length).length} / ${kids.length}`, '答對過題目的學生'],
      [total, '全班答對題數'],
      [(total / kids.length).toFixed(1), '平均每人答對'],
      [kids.reduce((n, k) => n + k.points, 0), '已自動發出的積分']
    ].map(([n, t]) => `<div class="lgt-stat"><strong>${n}</strong><span>${t}</span></div>`).join('')}</div>
    <div class="lgt-scroll"><table class="lgt-table">
      <thead><tr><th>座號</th><th>學生</th><th>全部</th>${
        Object.values(STAGES).map(r => `<th>${r.name}</th>`).join('')
      }<th>看過提示</th><th>積分</th><th>最近一次</th></tr></thead>
      <tbody>${kids.map(k => `<tr>
        <td>${escapeHtml(String(k.s.seatNumber || ''))}</td>
        <td><button type="button" class="lgt-name" aria-expanded="${LogicWork.openKid === k.s.id}"
              data-kid="${escapeHtml(k.s.id)}">${escapeHtml(k.s.name)}</button></td>
        ${cell(k.done.length, ALL.length)}
        ${Object.keys(STAGES).map(st => cell(k.done.filter(p => p.id.startsWith(st)).length,
          ALL.filter(p => p.id.startsWith(st)).length)).join('')}
        <td>${k.tips} 題</td><td>${k.points}</td><td>${k.s.logicAt ? day(k.s.logicAt) : '—'}</td>
      </tr>${LogicWork.openKid === k.s.id ? detail(k) : ''}`).join('')}</tbody>
    </table></div>
    <p class="lgt-note">老師的系統開著時,學生一答對就入帳;沒開著的時候紀錄會先存著,下次打開自動補發。</p>`;
  box.onclick = e => {
    const b = e.target.closest('.lgt-name');
    if (!b) return;
    LogicWork.openKid = LogicWork.openKid === b.dataset.kid ? null : b.dataset.kid;
    renderLogicView();
  };
}
