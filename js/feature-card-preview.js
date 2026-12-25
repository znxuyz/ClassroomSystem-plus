/* ============================================
   卡牌收藏 · 卡包總覽(老師端)
   ────────────────────────────────────────────
   設定 → 功能開關 → 「卡包總覽」(交易紀錄下面)。卡牌收藏打開的班才會出現,只有導師看得到。
   · 24 包照開包順序列出:這一輪幾月開、現在開著沒、圖準備好了沒
   · 選一包看全部 31 張卡(含隱藏卡)的卡圖、卡名、等級;傳說、神話、隱藏可以切換看 B 圖
   伺服器:GET /v1/teacher/packs 拿時程;/v1/pack、/v1/art 加 as=teacher 才拿得到
   隱藏卡的名字與 B 圖(cards-worker/src/index.js 的 mustTeach)。學生端看不到這些。
============================================ */

const CardPreview = {
  sched: null, names: {}, pack: '', info: null, err: '', loading: false, classId: '',
  imgs: {}, side: {},       // imgs[no+side] = blob 網址;side[no] = 'b' 表示在看 B 圖

  on() { return typeof CardDeals !== 'undefined' && CardDeals.on(); },
  q(extra) {
    return new URLSearchParams({ as: 'teacher', classId: state.classId, ...(extra || {}) });
  },

  async loadSched() {
    if (this.loading || !isCloudMode()) return;
    const classId = state.classId;
    this.classId = classId; this.loading = true; this.err = '';
    this.render();
    try {
      const res = await CardDeals.req('/v1/teacher/packs?classId=' + encodeURIComponent(classId));
      if (state.classId !== classId) return;
      this.sched = res.packs || [];
      await Promise.all(this.sched.map(p => CardDeals.req(`/v1/pack/${p.code}?${this.q()}`)
        .then(j => { this.names[p.code] = j.name || p.code; })
        .catch(() => { this.names[p.code] = ''; })));
    } catch (e) {
      this.err = e.message || '讀不到卡包時程';
    } finally {
      this.loading = false;
      this.render();
    }
  },

  async open(code) {
    this.forget();
    this.pack = code; this.info = null; this.err = '';
    if (!code) return this.render();
    this.loading = true;
    this.render();
    try {
      const j = await CardDeals.req(`/v1/pack/${code}?${this.q()}`);
      if (this.pack !== code) return;
      this.info = j;
    } catch (e) {
      this.err = e.message || '讀不到這包的資料';
    } finally {
      this.loading = false;
      this.render();
    }
    this.loadArt(code);
  },

  /* 一次抓 6 張;抓到一張就把那一格換上去,不重畫整片 */
  async loadArt(code) {
    const jobs = CardCodes.all().map(no => [no, '']);
    const ver = (this.info && this.info.ver) || 1;
    const one = async ([no, side]) => {
      const u = Cloud.auth && Cloud.auth.currentUser;
      if (!u || this.pack !== code) return;
      try {
        const r = await fetch(`${CardDeals.base()}/v1/art/${code}/${no}${side}?${this.q({ v: ver })}`,
          { headers: { authorization: 'Bearer ' + await u.getIdToken() } });
        if (this.pack !== code) return;
        this.imgs[no + side] = r.ok ? URL.createObjectURL(await r.blob()) : null;
      } catch (e) { this.imgs[no + side] = null; }
      this.paint(no);
    };
    const run = async () => { while (jobs.length) await one(jobs.shift()); };
    await Promise.all([1, 2, 3, 4, 5, 6].map(run));
  },

  async flip(no) {
    const code = this.pack;
    this.side[no] = this.side[no] ? '' : 'b';
    const key = no + this.side[no];
    if (!(key in this.imgs)) {
      this.imgs[key] = undefined;
      this.paint(no);
      const u = Cloud.auth && Cloud.auth.currentUser;
      try {
        const r = await fetch(`${CardDeals.base()}/v1/art/${code}/${key}?${this.q({ v: (this.info && this.info.ver) || 1 })}`,
          { headers: { authorization: 'Bearer ' + await u.getIdToken() } });
        if (this.pack !== code) return;
        this.imgs[key] = r.ok ? URL.createObjectURL(await r.blob()) : null;
      } catch (e) { this.imgs[key] = null; }
    }
    this.paint(no);
  },

  forget() {
    Object.values(this.imgs).forEach(u => { if (u) URL.revokeObjectURL(u); });
    this.imgs = {}; this.side = {};
  },

  month(t) {
    const d = new Date(t + 8 * 3600e3);       // 台灣時間
    return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
  },
  status(p) {
    if (!p.ready) return '圖還沒準備好,不會開';
    if (p.open) return `開放中,${this.month(p.closesAt)} 下架`;
    return `${this.month(p.opensAt)} 開`;
  },

  tile(no) {
    const tier = CardCodes.tierOf(no);
    const c = (this.info && this.info.cards && this.info.cards[no]) || {};
    const dual = ['SSR', 'UR', 'H'].includes(tier);
    const side = this.side[no] || '';
    const url = this.imgs[no + side];
    const label = no === 'X' ? '隱藏' : Number(no);
    const name = c.name || (no === 'X' ? '隱藏卡' : `第 ${Number(no)} 號`);
    const pic = url ? `<a class="cpv-pic" href="${url}" target="_blank" rel="noopener" aria-label="開大圖:${escapeHtml(name)}"><img src="${url}" alt=""></a>`
      : `<div class="cpv-pic is-empty">${url === null ? '沒有圖' : '讀取中'}</div>`;
    return `<li class="cpv-card" data-no="${no}">
        ${pic}
        <div class="cpv-meta">
          <span class="cpv-no">${label}</span>
          <span class="cpv-name">${escapeHtml(name)}</span>
          <span class="cpv-tier">${CARD_TIERS[tier].name}</span>
        </div>
        ${dual ? `<button class="btn btn-ghost cpv-flip" onclick="CardPreview.flip('${no}')">${side ? '看 A 圖' : '看 B 圖'}</button>` : ''}
      </li>`;
  },
  paint(no) {
    const li = document.querySelector(`#cardPreviewBoard .cpv-card[data-no="${no}"]`);
    if (li) li.outerHTML = this.tile(no);
  },

  render() {
    const panel = document.getElementById('cardPreviewPanel');
    const box = document.getElementById('cardPreviewBoard');
    if (!panel || !box) return;
    panel.hidden = !this.on();
    if (panel.hidden) return;
    if (!isCloudMode()) {
      box.innerHTML = '<p class="cd-note">登入雲端之後才看得到卡包(卡圖都在卡牌伺服器上)。</p>';
      return;
    }
    if (this.classId !== state.classId && !this.loading) {
      this.sched = null; this.pack = ''; this.info = null; this.forget();
      setTimeout(() => this.loadSched(), 0);
    }
    const opts = (this.sched || []).map(p => `<option value="${p.code}" ${p.code === this.pack ? 'selected' : ''}>`
      + `${p.code} ${escapeHtml(this.names[p.code] || '')}(${escapeHtml(this.status(p))})</option>`).join('');
    const cur = this.sched && this.sched.find(p => p.code === this.pack);
    box.innerHTML = `
      <div class="cd-bar">
        <label class="cd-field cpv-field"><span>卡包(照開包順序)</span>
          <select class="rule-editor-input" onchange="CardPreview.open(this.value)" ${this.sched ? '' : 'disabled'}>
            <option value="">${this.sched ? '選一包來看' : '讀取中……'}</option>${opts}</select></label>
      </div>
      ${this.err ? `<p class="cd-note">${escapeHtml(this.err)}</p>` : ''}
      ${cur && this.info ? `<p class="cd-note cpv-sum">${escapeHtml(this.info.name)} · ${escapeHtml(this.info.style || '')} · ${escapeHtml(this.status(cur))}</p>
        <ul class="cpv-grid">${CardCodes.all().map(no => this.tile(no)).join('')}</ul>`
        : this.pack && this.loading ? '<p class="cd-note">讀取中……</p>' : ''}
      <p class="cd-note">只有導師看得到這裡,學生端還是抽到才看得到卡。點圖可以開大圖。</p>`;
  }
};

/* 遊戲設定那一頁畫完,順便畫卡包總覽 */
(function hookArcadeSettings() {
  if (typeof renderArcadeSettings !== 'function') return;
  const orig = renderArcadeSettings;
  renderArcadeSettings = function () {
    orig.apply(this, arguments);
    CardPreview.render();
  };
})();
