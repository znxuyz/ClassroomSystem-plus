/* ============================================
   老師端 · 數據成果 → 流派數據(12/18)
   ────────────────────────────────────────────
   要不要調某個地下城流派的強度,看這一頁:
   · 每個流派:使用人數、選用率(這一期全部挑戰裡用它的比例)、
     到達層數的中位數、每波平均秒數、無傷波的比例、單次最高傷害
   · 展開:每一層的陣亡率、各張牌 / 組合技 / 流派機制 / 遺物的傷害占比、遺物選取次數
   · 調整紀錄:程式端的(01f-tune-log.js)加上老師自己補的(存在老師帳號 users/{uid})
     老師補一筆時,當下這個流派的數字會一起記下來,之後就能對照「調整前」。

   資料是學生自己的存檔 classes/{班}/arcade/{uid}(本來就只有本人和導師讀得到),
   數字由 08c-stats.js 記、ArcStats.aggregate 彙整。

   **最少樣本數 5 位學生**:一個流派不到 5 位學生玩過,只顯示人數、不顯示數字 ——
   太少看不出趨勢,而且人少的時候一看就知道是誰。每一層的陣亡率也一樣,
   那一層不到 5 次挑戰就不列。
============================================ */

const ARC_STATS_MIN = 5;

const _arcStats = {
  scope: 'class',          // class | all(我的全部班級)
  ep: null,                // 看哪一期;null = 現在這一期
  docs: { class: null, all: null },
  at: { class: 0, all: 0 },
  key: null,
  loading: false,
  failed: false,
  notes: null              // 老師自己補的調整紀錄
};

function arcStatsOn() {
  return typeof ArcStats !== 'undefined' && typeof ARC_TUNE_LOG !== 'undefined' && typeof ARC_SCHOOLS !== 'undefined';
}

async function loadArcStats(force) {
  if (!arcStatsOn() || _arcStats.loading) return;
  const scope = _arcStats.scope;
  const key = scope + ':' + (scope === 'all' ? Cloud.uid : state.classId);
  if (!force && _arcStats.key === key && Date.now() - _arcStats.at[scope] < 60000) return;
  if (typeof isCloudMode !== 'function' || !isCloudMode()) {
    /* 單機模式:沒有學生的雲端存檔,只看得到這台電腦自己玩的那一份 */
    let mine = null;
    try {
      Object.keys(localStorage).filter(k => k.startsWith('arcade:')).forEach(k => {
        const d = JSON.parse(localStorage.getItem(k) || 'null');
        if (d && d.stats && (!mine || (d.at || 0) > (mine.at || 0))) mine = d;
      });
    } catch (e) { /* 壞掉的就當沒有 */ }
    _arcStats.docs[scope] = mine ? [mine] : [];
    _arcStats.key = key; _arcStats.at[scope] = Date.now();
    return;
  }
  _arcStats.loading = true; _arcStats.failed = false;
  renderArcStats(true);
  try {
    let docs = [];
    if (scope === 'all') {
      const classes = await Cloud.listTeacherClasses(Cloud.uid);
      const lists = await Promise.all(classes.map(c => Cloud.listArcade(c.id).catch(() => [])));
      lists.forEach(l => { docs = docs.concat(l); });
      /* 學生大廳看的全校合計也順手更新(數字沒變就不寫) */
      ArcStatsPub.publish(classes.map(c => c.id), docs).catch(() => {});
    } else {
      docs = await Cloud.listArcade(state.classId);
    }
    _arcStats.docs[scope] = docs;
    _arcStats.key = key; _arcStats.at[scope] = Date.now();
  } catch (e) {
    console.warn('[流派數據] 讀不到學生的存檔', e.code || e.message);
    _arcStats.failed = true;
  } finally {
    _arcStats.loading = false;
  }
  if (_arcStats.notes == null) await loadArcTuneNotes();
  renderArcStats(true);
}

/* ---------- 老師自己補的調整紀錄 ---------- */
const ARC_NOTES_LOCAL = 'arcTuneNotes';

async function loadArcTuneNotes() {
  let list = [];
  try { list = JSON.parse(localStorage.getItem(ARC_NOTES_LOCAL) || '[]'); } catch (e) { list = []; }
  if (typeof isCloudMode === 'function' && isCloudMode() && Cloud.loadArcTuneNotes) {
    try { const c = await Cloud.loadArcTuneNotes(); if (Array.isArray(c)) list = c; }
    catch (e) { console.warn('[流派數據] 讀不到調整紀錄,先用這台電腦的', e.code || e.message); }
  }
  _arcStats.notes = Array.isArray(list) ? list : [];
}

async function saveArcTuneNotes() {
  const list = _arcStats.notes || [];
  try { localStorage.setItem(ARC_NOTES_LOCAL, JSON.stringify(list)); } catch (e) { /* 滿了也沒關係 */ }
  if (typeof isCloudMode === 'function' && isCloudMode() && Cloud.saveArcTuneNotes) {
    try { await Cloud.saveArcTuneNotes(list); }
    catch (e) { toast('調整紀錄沒存到雲端,這台電腦有留一份'); console.warn(e); }
  }
}

function addArcTuneNote() {
  const text = (document.getElementById('arcTuneText') || {}).value || '';
  const school = (document.getElementById('arcTuneSchool') || {}).value || '';
  if (!text.trim()) { toast('先寫這次調了什麼'); return; }
  /* 當下這個流派的數字一起記下來,之後才對照得到「調整前」 */
  const A = arcStatsAgg();
  const S = school && A ? A.bySchool[school] : null;
  const snap = S && S.enough ? {
    students: S.students, pick: +S.pick.toFixed(3), medianFloor: S.medianFloor,
    waveSecs: S.waveSecs == null ? null : +S.waveSecs.toFixed(1),
    cleanRate: S.cleanRate == null ? null : +S.cleanRate.toFixed(3)
  } : null;
  _arcStats.notes = (_arcStats.notes || []).concat([{
    id: 'n' + Date.now(), date: new Date().toISOString().slice(0, 10),
    version: (typeof APP_INFO !== 'undefined' && APP_INFO.version) || '',
    school: school || null, text: text.trim().slice(0, 300),
    scope: _arcStats.scope, snap
  }]).slice(-200);
  saveArcTuneNotes();
  renderArcStats(true);
  toast('已記下這次調整');
}

function removeArcTuneNote(id) {
  if (!confirm('刪掉這一筆調整紀錄?')) return;
  _arcStats.notes = (_arcStats.notes || []).filter(n => n.id !== id);
  saveArcTuneNotes();
  renderArcStats(true);
}

function setArcStatsScope(s) { _arcStats.scope = s; renderArcStats(); }
function setArcStatsEpoch(ep) { _arcStats.ep = ep || null; renderArcStats(true); }

/* 現在看的這一期,與它的上一期(調整前) */
function arcStatsEpochs() {
  const ids = ARC_TUNE_LOG.map(t => t.id);
  const cur = _arcStats.ep && ids.includes(_arcStats.ep) ? _arcStats.ep : ids[0];
  const i = ids.indexOf(cur);
  return { cur, prev: ids[i + 1] || null };
}

function arcStatsAgg(ep) {
  const docs = _arcStats.docs[_arcStats.scope];
  if (!docs) return null;
  return ArcStats.aggregate(docs, ep || arcStatsEpochs().cur, ARC_STATS_MIN);
}

/* ---------- 畫面 ---------- */
const _pct = v => v == null ? '—' : Math.round(v * 100) + '%';
const _num = (v, d) => v == null ? '—' : (+v).toFixed(d == null ? 0 : d).replace(/\.0$/, '');

function renderArcStats(fromLoad) {
  const el = document.getElementById('teacherArcStatsBody');
  if (!el) return;
  if (!arcStatsOn()) { el.innerHTML = '<div class="empty-state"><div>地下城沒有載入</div></div>'; return; }
  if (!fromLoad) loadArcStats();
  if (_arcStats.notes == null && !_arcStats.loading) loadArcTuneNotes().then(() => renderArcStats(true));

  const { cur, prev } = arcStatsEpochs();
  const A = arcStatsAgg(cur), P = prev ? arcStatsAgg(prev) : null;
  const cloud = typeof isCloudMode === 'function' && isCloudMode();
  const arcadeOff = !(state.arcade && state.arcade.enabled);

  const tab = (v, label) => `<button class="pet-series-tab ${_arcStats.scope === v ? 'active' : ''}" role="tab"
      aria-selected="${_arcStats.scope === v}" onclick="setArcStatsScope('${v}')">${label}</button>`;
  const epOpts = ARC_TUNE_LOG.map((t, i) =>
    `<option value="${escapeHtml(t.id)}" ${t.id === cur ? 'selected' : ''}>${i === 0 ? '這一期' : '第 ' + (ARC_TUNE_LOG.length - i) + ' 期'}(${escapeHtml(t.version)} 起)</option>`).join('');

  const note = _arcStats.loading ? '正在讀取學生的地下城存檔…'
    : _arcStats.failed ? '學生的存檔暫時讀不到,等一下再試。'
    : !cloud ? '單機模式沒有學生的存檔,這裡只算這台電腦自己玩的。'
    : `每個流派至少要有 ${ARC_STATS_MIN} 位學生玩過才顯示數字(人太少看不出趨勢,也一看就知道是誰);每一層也要 ${ARC_STATS_MIN} 次挑戰以上才列陣亡率。`;

  const head = `
    <div class="rank-toolbar">
      ${cloud ? `<div class="pet-series-tabs ach-cat-tabs tb-switch" role="tablist" aria-label="看哪些班">
        ${tab('class', '這個班')}${tab('all', '我的全部班級')}
      </div>` : ''}
      <label class="as-ep">期別
        <select onchange="setArcStatsEpoch(this.value)" aria-label="看哪一期">${epOpts}</select>
      </label>
      <span class="tb-sum">這一期共 <b>${A ? A.total : 0}</b> 次挑戰</span>
    </div>
    <p class="tb-note">${note}${arcadeOff && _arcStats.scope === 'class' && cloud ? ' 這個班還沒打開遊戲大廳。' : ''}</p>`;

  const list = A ? ARC_SCHOOLS.map(s => A.bySchool[s.id]).filter(Boolean) : [];
  const before = (S, key, fmt) => {
    const B = P && P.bySchool[S.id];
    if (!B || !B.enough || B[key] == null) return '';
    return `<small class="as-prev" title="上一期(調整前)">前 ${fmt(B[key])}</small>`;
  };
  const rows = list.map(S => S.enough ? `
      <tr>
        <td><b>${escapeHtml(S.name)}</b></td>
        <td class="rank-score">${S.students}</td>
        <td class="rank-score">${_pct(S.pick)}${before(S, 'pick', _pct)}</td>
        <td class="rank-score">${_num(S.medianFloor, 1)}${before(S, 'medianFloor', v => _num(v, 1))}</td>
        <td class="rank-score">${_num(S.waveSecs, 1)}${before(S, 'waveSecs', v => _num(v, 1))}</td>
        <td class="rank-score">${_pct(S.cleanRate)}${before(S, 'cleanRate', _pct)}</td>
        <td class="rank-score">${_num(S.hit)}</td>
      </tr>` : `
      <tr class="as-few">
        <td><b>${escapeHtml(S.name)}</b></td>
        <td class="rank-score">${S.students}</td>
        <td colspan="5">資料不足(要 ${ARC_STATS_MIN} 位以上)</td>
      </tr>`).join('');

  const table = `
    <div class="panel-card tb-scroll">
      <div class="panel-title">各流派一覽</div>
      <table class="rank-table as-table">
        <thead><tr><th>流派</th><th>人數</th><th>選用率</th><th>到達層數(中位數)</th>
          <th>每波平均秒數</th><th>無傷波比例</th><th>單次最高傷害</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <p class="tb-note as-hint">選用率是這一期所有挑戰裡用這一派的比例;各流派差 20~30% 以上再考慮調整。
        「前」是上一期(調整前)的數字。</p>
    </div>`;

  const detail = list.filter(S => S.enough).map(S => {
    const floors = S.floors.filter(f => f.n >= ARC_STATS_MIN);
    const cards = S.share.filter(x => x.kind === 'card').slice(0, 10);
    const relics = S.share.filter(x => x.kind === 'relic').slice(0, 6);
    const bar = x => `<li><span class="as-bar"><i style="width:${Math.max(2, Math.round(x.p * 100))}%"></i></span>
        <span class="as-name">${escapeHtml(x.name)}</span><b>${_pct(x.p)}</b></li>`;
    return `
      <details class="panel-card as-school">
        <summary class="panel-title">${escapeHtml(S.name)} · 細項</summary>
        <div class="as-grid">
          <section>
            <h4>每一層的陣亡率</h4>
            ${floors.length ? `<table class="rank-table as-mini"><thead><tr><th>層</th><th>挑戰</th><th>陣亡率</th></tr></thead>
              <tbody>${floors.map(f => `<tr><td>${f.floor}</td><td>${f.n}</td><td class="rank-score">${_pct(f.rate)}</td></tr>`).join('')}</tbody></table>`
              : `<p class="tb-note">每一層都還不到 ${ARC_STATS_MIN} 次挑戰。</p>`}
          </section>
          <section>
            <h4>牌與流派機制的傷害占比</h4>
            <ul class="as-bars">${cards.map(bar).join('') || '<li class="tb-note">還沒有</li>'}</ul>
          </section>
          <section>
            <h4>遺物的傷害占比</h4>
            <ul class="as-bars">${relics.map(bar).join('') || '<li class="tb-note">還沒有</li>'}</ul>
            <h4>最常選的遺物</h4>
            <ul class="as-list">${S.relics.slice(0, 6).map(r => `<li>${escapeHtml(r.name)} <b>${r.n}</b> 次</li>`).join('') || '<li class="tb-note">還沒有</li>'}</ul>
          </section>
        </div>
      </details>`;
  }).join('');

  /* 調整紀錄:程式端 + 老師補的,新的在上面 */
  const sname = id => id ? (ARC_SCHOOLS.find(s => s.id === id) || {}).name || id : '全部';
  const log = ARC_TUNE_LOG.map(t => ({ date: t.date, version: t.version, school: t.school, text: t.text, sys: true }))
    .concat((_arcStats.notes || []).map(n => Object.assign({}, n)))
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));
  const snapTxt = s => s ? `當時:${s.students} 人 · 選用率 ${_pct(s.pick)} · 到達 ${_num(s.medianFloor, 1)} 層 · 每波 ${_num(s.waveSecs, 1)} 秒 · 無傷 ${_pct(s.cleanRate)}` : '';
  const logHtml = `
    <div class="panel-card">
      <div class="panel-title">流派調整紀錄</div>
      <ul class="as-log">${log.map(n => `
        <li>
          <span class="as-log-meta">${escapeHtml(n.date || '')} · v${escapeHtml(n.version || '')} · ${escapeHtml(sname(n.school))}${n.sys ? ' · 程式' : ''}</span>
          <span class="as-log-text">${escapeHtml(n.text || '')}</span>
          ${n.snap ? `<small class="as-log-snap">${escapeHtml(snapTxt(n.snap))}</small>` : ''}
          ${n.sys ? '' : `<button class="btn btn-ghost btn-small" onclick="removeArcTuneNote('${escapeHtml(n.id)}')">刪除</button>`}
        </li>`).join('')}</ul>
      <div class="as-add">
        <select id="arcTuneSchool" aria-label="調整哪一派">
          <option value="">全部 / 不分流派</option>
          ${ARC_SCHOOLS.map(s => `<option value="${s.id}">${escapeHtml(s.name)}</option>`).join('')}
        </select>
        <input id="arcTuneText" type="text" maxlength="300" placeholder="這次調了什麼,例如:塔羅組合技段數 3~5 → 2~4" />
        <button class="btn btn-small" onclick="addArcTuneNote()">記下來</button>
      </div>
      <p class="tb-note as-hint">記下來的時候,這個流派現在的數字會一起存著,之後可以對照調整前後。</p>
    </div>`;

  el.innerHTML = head + table + detail + logHtml;
}

/* ============================================
   給學生看的全校合計(遊戲大廳左下「流派數據」,12/18)
   老師端開著時,每小時把「我的全部班級」合起來的數字算一次,寫進每一班的
   classes/{班}/arcadeStats/pub。只有合計(ArcStats.pubSummary):沒有名字、學號、
   任何一位學生自己的數字;不到 5 位學生的流派只給人數。數字沒變就不寫。
   老師打開「流派數據」看「我的全部班級」時,也順手更新一次。
============================================ */
const ArcStatsPub = {
  timer: null,
  busy: false,
  EVERY: 60 * 60 * 1000,
  LS: 'arcStatsPub',

  enabled() {
    return arcStatsOn() && typeof isCloudMode === 'function' && isCloudMode()
      && !!(Cloud.saveArcadeStatsPub && Cloud.uid);
  },

  start() {
    this.stop();
    if (!this.enabled()) return;
    setTimeout(() => this.run(), 20000);           // 開系統先讓別的東西讀完
    this.timer = setInterval(() => this.run(), this.EVERY);
  },
  stop() { if (this.timer) { clearInterval(this.timer); this.timer = null; } },

  last() { try { return JSON.parse(localStorage.getItem(this.LS) || '{}'); } catch (e) { return {}; } },

  async run(force) {
    if (!this.enabled() || this.busy) return;
    const L = this.last();
    if (!force && L.uid === Cloud.uid && Date.now() - (L.at || 0) < this.EVERY - 60000) return;
    this.busy = true;
    try {
      const classes = await Cloud.listTeacherClasses(Cloud.uid);
      let docs = [];
      const lists = await Promise.all(classes.map(c => Cloud.listArcade(c.id).catch(() => [])));
      lists.forEach(l => { docs = docs.concat(l); });
      await this.publish(classes.map(c => c.id), docs);
    } catch (e) {
      console.warn('[流派數據] 全校合計沒寫成', e.code || e.message);
    } finally { this.busy = false; }
  },

  /* docs = 我全部班級的學生存檔 */
  async publish(classIds, docs) {
    if (!this.enabled() || !classIds || !classIds.length) return 0;
    const A = ArcStats.aggregate(docs, ARC_TUNE_EPOCH, ARC_STATS_MIN);
    const sum = ArcStats.pubSummary(A);
    const sig = JSON.stringify([sum.ep, sum.total, sum.s]);
    const L = this.last();
    const ids = classIds.slice().sort().join(',');
    if (L.uid === Cloud.uid && L.sig === sig && L.ids === ids) {
      localStorage.setItem(this.LS, JSON.stringify(Object.assign(L, { at: Date.now() })));
      return 0;
    }
    let n = 0;
    for (const cid of classIds) {
      try { await Cloud.saveArcadeStatsPub(cid, sum); n++; }
      catch (e) { console.warn('[流派數據] 寫不進 ' + cid, e.code || e.message); }
    }
    if (n === classIds.length) {
      try { localStorage.setItem(this.LS, JSON.stringify({ uid: Cloud.uid, at: Date.now(), sig, ids })); } catch (e) { /* 滿了 */ }
    }
    return n;
  }
};
