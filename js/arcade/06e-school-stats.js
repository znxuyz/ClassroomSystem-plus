/* ============================================
   遊戲大廳 → 流派數據(左下角最上面那一顆,12/18)
   給學生看全校合起來的流派玩況,三頁:
   · 概況:每個流派的選用率、到達層數(中位數)、每波平均秒數、無傷波比例
   · 流派細節:每一層的陣亡率、哪些牌 / 組合技 / 遺物打出最多傷害、大家常選的遺物
   · 調整紀錄:程式端的流派調整紀錄(01f-tune-log.js);老師自己記的不放這裡
   資料(3.35.0 起,使用者 12/24:「不需要老師開啟就會自動更新」):
   · 主要來源:卡牌收藏的伺服器 GET /v1/arcade/stats(cards-worker/src/arcade-stats.js)隨時算好的全校合計。
     每位學生自己這一期的數字用 ArcStatsApi.send 送上去(進大廳、存檔時、打開流派數據時)。
   · 補位:classes/{班}/arcadeStats/pub —— 老師端開著時整理的那份(ArcStatsPub,舊做法,先留著)。
     兩份都是這一期的,取「挑戰次數比較多」的那份(剛上線時伺服器還沒收齊)。伺服器連不上就只剩這份。
   兩份格式一樣(ArcStats.pubSummary):只有數字,沒有名字;不到 5 位同學玩過的流派只顯示「資料不足」。
   學生模擬(老師預覽):老師不在名冊上、伺服器不給讀,只讀補位那份。單機:只用自己的存檔算。
   視窗沿用圖鑑的外框,redraw() 的換法一樣。
============================================ */
Object.assign(ArcLobby, {
  sstats: null,           // 開著的話是哪一頁:sum / school / log
  sstatsSchool: null,
  _sstatsPub: null,
  _sstatsAt: 0,
  _sstatsKey: null,
  _sstatsLoading: false,
  _sstatsFailed: false,

  SSTATS_TABS: [['sum', '概況'], ['school', '流派細節'], ['log', '調整紀錄']],

  openSchoolStats(k) {
    this.prep = null;
    this.codex = null;
    this.board = null;
    this.ctrlHelp = false;
    if (!this.sstats) this.sstatsSchool = null;
    this.sstats = k || this.sstats || 'sum';
    this.loadSchoolStats();
    this.redraw();
  },
  closeSchoolStats() { this.sstats = null; this.redraw(); },
  setSStatsSchool(id) { this.sstatsSchool = id; this.sstats = 'school'; this.redraw(); },

  curSStatsSchool() {
    const id = this.sstatsSchool || this.curSchool() || 'rune';
    return ARC_SCHOOLS.some(s => s.id === id) ? id : 'rune';
  },

  /* 讀哪一班的全校合計。學生模擬(老師端預覽)的存檔不上雲,但這份合計只是讀,
     老師也讀得到,所以預覽裡一樣讀雲端那份 —— 老師在預覽看到的就是學生看到的 */
  sstatsClass() {
    if (typeof Cloud === 'undefined' || !Cloud.loadArcadeStatsPub || !Cloud.uid) return null;
    const cid = StudentApp.preview ? (StudentApp.classInfo || {}).classId : (ArcMeta._key || {}).classId;
    return cid && cid !== 'preview' ? cid : null;
  },

  async loadSchoolStats(force) {
    const cid = this.sstatsClass();
    if (!cid || this._sstatsLoading) return;
    if (!force && this._sstatsKey === cid && Date.now() - this._sstatsAt < 5 * 60000) return;
    this._sstatsLoading = true; this._sstatsFailed = false;
    try {
      const server = ArcStatsApi.on() ? (async () => {
        await ArcStatsApi.send(ArcMeta.data, cid, true).catch(() => {});   // 自己的先算進去
        return ArcStatsApi.get(cid);
      })().catch(e => { console.warn('[遊戲大廳] 伺服器的流派數據讀不到,改讀老師端整理的', e.code || e.message); return null; }) : null;
      const FAIL = {};
      const [sv, pub] = await Promise.all([server, Cloud.loadArcadeStatsPub(cid).catch(() => FAIL)]);
      if (!sv && pub === FAIL) throw new Error('流派數據讀不到');
      this._sstatsPub = this.pickStatsSum(sv, pub === FAIL ? null : pub);
      this._sstatsKey = cid; this._sstatsAt = Date.now();
    } catch (e) {
      console.warn('[遊戲大廳] 流派數據讀不到', e.code || e.message);
      this._sstatsFailed = true;
    } finally { this._sstatsLoading = false; }
    if (this.sstats) this.redraw();
  },

  /* 伺服器的和老師端的:只算這一期的,兩份都有取挑戰次數多的(一樣多用伺服器的,比較新) */
  pickStatsSum(sv, pub) {
    const cur = x => x && x.ep === ARC_TUNE_EPOCH && x.s ? x : null;
    const a = cur(sv), b = cur(pub);
    if (a && b) return (b.total || 0) > (a.total || 0) ? b : a;
    return a || b || pub || null;
  },

  /* 要畫的那一份合計:雲端的(這一期才算),沒有就用自己的存檔算 */
  sstatsData() {
    const cloud = !!this.sstatsClass();
    const P = this._sstatsPub;
    if (cloud) return { cloud, sum: P && P.ep === ARC_TUNE_EPOCH ? P : null };
    const A = ArcStats.aggregate([ArcMeta.data], ARC_TUNE_EPOCH, 1);
    return { cloud, sum: ArcStats.pubSummary(A) };
  },

  sstatsBtnHtml() {
    return `<button class="arc-home-stats-btn arc-home-dock-btn" style="--dock-i:3" onclick="ArcLobby.openSchoolStats()" title="流派數據">
        <span class="arc-home-dock-ico"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 3a9 9 0 1 0 9 9h-9zM14 3.3V10h6.7A7 7 0 0 0 14 3.3z"
          fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg></span>
        <span class="arc-home-codex-text"><strong>流派數據</strong><small>全校合計</small></span>
      </button>`;
  },

  sstatsKeyStr() { return 'sstats-' + this.sstats + (this.sstats === 'school' ? '-' + this.curSStatsSchool() : ''); },

  _pct(v) { return v == null ? '—' : Math.round(v * 100) + '%'; },

  sstatsSumHtml(sum) {
    const tiles = ARC_SCHOOLS.filter(s => ARC_DECKS[s.id]).map(s => {
      const S = sum.s[s.id] || { n: 0 };
      const ok = S.pick != null;
      const figs = ok ? `
          <span><small>選用率</small><b>${this._pct(S.pick)}</b></span>
          <span><small>到達層數</small><b>${S.med == null ? '—' : S.med}<i>層</i></b></span>
          <span><small>每波</small><b>${S.ws == null ? '—' : S.ws}<i>秒</i></b></span>
          <span><small>無傷波</small><b>${this._pct(S.cr)}</b></span>`
        : `<span class="is-wide"><small>${S.n ? S.n + ' 位同學玩過' : '還沒有人玩'}</small><b class="is-dim">資料不足</b></span>`;
      return `<button class="arc-sstat-tile ${ok ? '' : 'is-thin'}" onclick="ArcLobby.setSStatsSchool('${s.id}')">
          <span class="arc-sstat-name"><span class="arc-dex-chip-ico">${ArcUI.schoolIcon(s)}</span>${escapeHtml(s.name)}</span>
          <span class="arc-sstat-figs">${figs}</span>
        </button>`;
    }).join('');
    return `<div class="arc-sstat-grid">${tiles}</div>
      <p class="arc-board-hint" onclick="this.classList.toggle('is-open')">選用率:全部挑戰裡用這個流派的比例。到達層數:一半的同學打得到這一層。
        無傷波:一波怪從出現到打完都沒受傷的比例。點一個流派看細節。</p>`;
  },

  sstatsBar(label, p, extra) {
    const w = Math.max(0, Math.min(100, Math.round((p || 0) * 100)));
    return `<li class="arc-sstat-bar"><span class="arc-sstat-bar-l">${label}</span>
        <span class="arc-sstat-bar-t"><i style="width:${w}%"></i></span>
        <b>${w}%${extra ? `<small>${extra}</small>` : ''}</b></li>`;
  },

  sstatsSchoolHtml(sum) {
    const id = this.curSStatsSchool();
    const S = sum.s[id] || { n: 0 };
    const chips = this.dexChips(this.schoolChipList(), id, 'setSStatsSchool');
    if (S.pick == null) {
      return `${chips}<p class="arc-board-empty">${S.n ? `${S.n} 位同學玩過,` : ''}要 ${sum.minN} 位以上才顯示數字。</p>`;
    }
    const fl = (S.fl || []).map(([f, r, n]) => this.sstatsBar(`第 ${f} 層`, r, `${n} 次`)).join('');
    const sh = (S.sh || []).map(([k, p]) => this.sstatsBar(escapeHtml(ArcStats.keyName(k, id)), p)).join('');
    /* 3.42.3:只列遊戲裡真的有的遺物(id 是學生送來的,認不得的不顯示) */
    const rpList = (S.rp || []).filter(([rid]) => ARC_RELICS.some(x => x.id === rid));
    const rpMax = Math.max(1, ...rpList.map(x => x[1]));
    const rp = rpList.map(([rid, n]) => {
      const d = ARC_RELICS.find(x => x.id === rid);
      return `<li class="arc-sstat-relic"><span class="arc-sstat-relic-ico">${ArcUI.relicIcon(d)}</span>
          <span>${escapeHtml(d.name)}</span><b>${n}<small>次</small></b>
          <span class="arc-sstat-bar-t"><i style="width:${Math.round(n / rpMax * 100)}%"></i></span></li>`;
    }).join('');
    return `${chips}
      <div class="arc-sstat-head">${S.n} 位同學 · 選用率 ${this._pct(S.pick)} · 到達第 ${S.med == null ? '—' : S.med} 層
        · 每波 ${S.ws == null ? '—' : S.ws} 秒 · 無傷波 ${this._pct(S.cr)}${S.hit ? ` · 單次最高 ${S.hit.toLocaleString()}` : ''}</div>
      <h4 class="arc-sstat-h">每一層的陣亡率</h4>
      ${fl ? `<ul class="arc-sstat-bars">${fl}</ul>` : `<p class="arc-board-hint" onclick="this.classList.toggle('is-open')">每一層要有 ${sum.minN} 次以上的挑戰才列出來。</p>`}
      <h4 class="arc-sstat-h">傷害占比</h4>
      ${sh ? `<ul class="arc-sstat-bars">${sh}</ul>` : '<p class="arc-board-hint" onclick="this.classList.toggle('is-open')">還沒有傷害紀錄。</p>'}
      ${rp ? `<h4 class="arc-sstat-h">大家常選的遺物</h4><ul class="arc-sstat-relics">${rp}</ul>` : ''}`;
  },

  /* 方向標籤:增強 / 削弱 / 調整(ARC_TUNE_KINDS,3.34.2;3.34.3 起每一派各自一組) */
  sstatsKindsHtml(kind) {
    const K = typeof ARC_TUNE_KINDS !== 'undefined' ? ARC_TUNE_KINDS : {};
    const ks = (Array.isArray(kind) ? kind : [kind]).filter(k => K[k]);
    if (!ks.length) return '';
    return `<span class="arc-sstat-kinds">${ks.map(k => `<span class="arc-sstat-kind is-${k}">${
      typeof svgIcon === 'function' ? svgIcon(K[k].icon, 14) : `<i aria-hidden="true">${K[k].glyph}</i>`}${K[k].name}</span>`).join('')}</span>`;
  },

  /* 調整紀錄只看哪一派('all' = 全部;選了某一派時,「全部流派」那幾段也一起列,因為也會影響這一派) */
  sstatsLogSchool: 'all',
  setSStatsLogSchool(id) { this.sstatsLogSchool = id; this.redraw(); },

  /* 一筆紀錄的各派段落(舊寫法 { school, kind, text } 當成只有一段) */
  tuneParts(t) {
    return Array.isArray(t.parts) ? t.parts : [{ school: t.school || null, kind: t.kind, text: t.text || '' }];
  },

  sstatsLogHtml() {
    const sch = id => id ? ARC_SCHOOLS.find(s => s.id === id) : null;
    const f = ARC_SCHOOLS.some(s => s.id === this.sstatsLogSchool) ? this.sstatsLogSchool : 'all';
    const chips = this.dexChips([['all', '全部']].concat(this.schoolChipList()), f, 'setSStatsLogSchool');
    const part = p => {
      const s = sch(p.school);
      return `<div class="arc-sstat-part${s ? '' : ' is-all'}">
          <div class="arc-sstat-part-h"><span class="arc-sstat-part-sch">${s ? `<span class="arc-sstat-part-ico">${ArcUI.schoolIcon(s)}</span>${escapeHtml(s.name)}` : '全部流派'}</span>${this.sstatsKindsHtml(p.kind)}</div>
          <p>${escapeHtml(p.text)}</p></div>`;
    };
    const items = ARC_TUNE_LOG.map((t, i) => {
      const ps = this.tuneParts(t).filter(p => f === 'all' || !p.school || p.school === f);
      if (f !== 'all' && !ps.some(p => p.school === f)) return '';
      return `
        <li><div class="arc-sstat-log-h"><b>${escapeHtml(t.date)}</b>
          <small>${i === 0 ? '現在這一期' : '版本 ' + escapeHtml(t.version)}</small></div>
          ${t.note ? `<p class="arc-sstat-log-note">${escapeHtml(t.note)}</p>` : ''}
          ${ps.map(part).join('')}</li>`;
    }).join('');
    return `${chips}
      ${items ? `<ol class="arc-sstat-log">${items}</ol>` : '<p class="arc-board-empty">這一派還沒有調整過。</p>'}
      <p class="arc-board-hint" onclick="this.classList.toggle('is-open')">每次調整流派強弱就會多一筆,每一派分開寫;上面的數字從最新那一筆開始重新算。
        綠色往上是增強、紅色往下是削弱、黃色左右箭頭是換放法或換效果、強度差不多的調整。</p>`;
  },

  schoolStatsHtml() {
    const k = this.sstats;
    const { cloud, sum } = this.sstatsData();
    let body;
    if (k === 'log') body = this.sstatsLogHtml();
    else if (!sum) {
      body = `<p class="arc-board-empty">${cloud && this._sstatsLoading ? '正在讀取…'
        : cloud && this._sstatsFailed ? '流派數據暫時讀不到,等一下再打開看看。'
        : '這一期的數字還沒整理出來,等一下再打開看看。'}</p>`;
    } else body = k === 'school' ? this.sstatsSchoolHtml(sum) : this.sstatsSumHtml(sum);
    const note = k === 'log' ? ''
      : !cloud ? '這裡沒有全校的資料,只用你自己玩的紀錄算。'
      : sum ? `全校同學合起來的數字,不會顯示是誰;一個流派要 ${sum.minN} 位以上同學玩過才有數字。更新時間 ${new Date(sum.at).toLocaleString('zh-TW', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}。`
      : '';
    return `<div class="arc-home-modal" data-kind="sstats" onclick="if (event.target === this) ArcLobby.closeSchoolStats()">
      <section class="arc-home-prep is-dex is-sstats" role="dialog" aria-modal="true" aria-label="流派數據">
        <div class="arc-home-prep-head">
          <strong class="arc-home-banner">流派數據</strong>
          <button class="arc-home-x" style="margin-left:auto" onclick="ArcLobby.closeSchoolStats()" aria-label="關閉" title="關閉(Esc)">✕</button>
        </div>
        <div class="arc-home-tabs" role="tablist">${this.SSTATS_TABS.map(([id, n]) =>
          `<button role="tab" aria-selected="${k === id}" class="${k === id ? 'is-on' : ''}"
                   onclick="ArcLobby.openSchoolStats('${id}')">${n}</button>`).join('')}</div>
        <div class="arc-home-prep-body is-dex" data-key="${this.sstatsKeyStr()}">
          ${note ? `<p class="arc-board-hint" onclick="this.classList.toggle('is-open')">${note}</p>` : ''}
          ${body}
        </div>
      </section>
    </div>`;
  }
});

/* ---------- 跟卡牌收藏的伺服器講話(流派數據,3.35.0) ----------
   送:自己存檔裡「這一期」的那一包(stats.by[ARC_TUNE_EPOCH]),跟上次送的一樣就不送;
   打一場數字一直變,所以平常最快 2 分鐘送一次(最後一次會在 2 分鐘到時補送),打開流派數據時馬上送。
   讀:GET /v1/arcade/stats?classId=…&ep=…,伺服器把全校這一期的合計算好給(格式同 ArcStats.pubSummary)。
   用 CardApi(09-cards.js)的登入與網址;伺服器還沒部署(CARDS_API 空的)、學生模擬時不送也不讀。 */
const ArcStatsApi = {
  LS: 'arcStatsSent',
  GAP: 2 * 60 * 1000,
  _last: 0,
  _timer: null,
  on() { return typeof CardApi !== 'undefined' && !!CardApi.base() && !StudentApp.preview && typeof fetch === 'function'; },
  key(cid) { return this.LS + ':' + cid + ':' + (((typeof Cloud !== 'undefined' && Cloud.uid) || '')); },
  mine(d) {
    const st = d && d.stats;
    const s = st && st.by && st.by[ARC_TUNE_EPOCH];
    return s && Object.keys(s).length ? { ep: ARC_TUNE_EPOCH, s } : null;
  },
  async send(d, cid, now) {
    if (!this.on() || !cid) return false;
    const m = this.mine(d);
    if (!m) return false;
    const sig = JSON.stringify(m);
    let last = null;
    try { last = localStorage.getItem(this.key(cid)); } catch (e) { /* 私密瀏覽 */ }
    if (last === sig) return false;
    const wait = this._last + this.GAP - Date.now();
    if (!now && wait > 0) {
      if (!this._timer) this._timer = setTimeout(() => {
        this._timer = null;
        this.send(typeof ArcMeta !== 'undefined' ? ArcMeta.data : d, cid, true)
          .catch(e => console.warn('[遊戲大廳] 流派數據送不上去:', e.code || e.message));
      }, wait);
      return false;
    }
    if (this._timer) { clearTimeout(this._timer); this._timer = null; }
    this._last = Date.now();
    await CardApi.req('/v1/arcade/stats', Object.assign({ classId: cid }, m));
    try { localStorage.setItem(this.key(cid), sig); } catch (e) { /* 存不了下次再送一次也沒關係 */ }
    return true;
  },
  get(cid) {
    return CardApi.req('/v1/arcade/stats?classId=' + encodeURIComponent(cid) + '&ep=' + encodeURIComponent(ARC_TUNE_EPOCH));
  }
};
