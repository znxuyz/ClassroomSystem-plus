/* ============================================
   卡牌收藏 · 交易紀錄(老師端)
   ────────────────────────────────────────────
   設定 → 遊戲設定 → 「卡牌交易紀錄」。卡牌收藏打開的班才會出現。
   · 收購、販售、交換、拍賣,只要有這個班的學生參與就列出來(跨班的兩邊導師都看得到)
   · 預設最新 10 筆,「再看 10 筆」往前翻;可以只看一位學生、只看一種
   · 撤銷:卡與點數照原路退回。卡已經不在對方手上(賣掉、上架中)伺服器會拒絕。
     點數照實記帳,可能讓學生的可用積分變負的 —— 按下去之前會先說。
   規則與檢查都在卡牌伺服器(cards-worker/src/market.js 的 teacherDeals / teacherRevoke)。
============================================ */

const CardDeals = {
  KIND: { buyback: '收購', sale: '販售', trade: '交換', auction: '拍賣' },
  list: [], more: false, loading: false, err: '', sid: '', kind: '', classId: '', busy: false,

  base() { return typeof CardSync !== 'undefined' ? CardSync.base() : ''; },
  /* 這個班有開卡牌收藏嗎(預設關著,功能開關打開才算) */
  on() {
    const a = state.arcade || {};
    return !!this.base() && !!a.enabled && !!a.off && a.off.cards === false;
  },

  async req(path, body) {
    const u = typeof Cloud !== 'undefined' && Cloud.auth && Cloud.auth.currentUser;
    if (!u) throw new Error('請先登入');
    const r = await fetch(this.base() + path, {
      method: body ? 'POST' : 'GET',
      headers: { authorization: 'Bearer ' + await u.getIdToken(), ...(body ? { 'content-type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined
    }).catch(() => { throw new Error('連不上卡牌伺服器,請檢查網路'); });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(j.message || ('卡牌伺服器回應 ' + r.status)), { code: j.error });
    return j;
  },

  async load(more) {
    if (this.loading || !isCloudMode()) return;
    const classId = state.classId;
    if (!more || this.classId !== classId) { this.list = []; this.more = false; }
    this.classId = classId;
    this.loading = true; this.err = '';
    this.render();
    const last = more && this.list[this.list.length - 1];
    const q = new URLSearchParams({ classId, limit: 10 });
    if (last) { q.set('before', last.at); q.set('beforeId', last.id); }
    if (this.sid) q.set('sid', this.sid);
    if (this.kind) q.set('kind', this.kind);
    try {
      const res = await this.req('/v1/teacher/deals?' + q);
      if (state.classId !== classId) return;
      this.list = this.list.concat(res.list || []);
      this.more = !!res.more;
      const packs = new Set();
      this.list.forEach(d => [d.card, d.card2].forEach(c => { const x = c && CardCodes.split(c); if (x) packs.add(x.pack); }));
      await Promise.all([...packs].map(p => CardGame.loadInfo(p)));
    } catch (e) {
      this.err = e.message || '讀不到交易紀錄';
    } finally {
      this.loading = false;
      this.render();
    }
  },

  filter(key, v) { this[key] = v; this.load(false); },

  /* 「601 王小明」:自己班的用名單上的座號與名字,別班的用伺服器記的 */
  who(p) {
    if (!p) return '系統';
    if (p.mine) {
      const s = (state.students || []).find(x => String(x.id) === p.sid);
      if (s) return (s.seatNumber ? s.seatNumber + ' ' : '') + s.name;
    }
    return `${p.className ? p.className + ' ' : ''}${p.name || '同學'}`;
  },
  card(code) {
    const x = code && CardCodes.split(code);
    if (!x) return code || '';
    const tier = CardCodes.tierOf(x.no);
    const name = x.no === 'X' ? '隱藏卡' : CardGame.cardName(x.pack, x.no);
    return `「${name}」(${CARD_TIERS[tier].name})`;
  },
  text(d) {
    const A = escapeHtml(this.who(d.a)), B = escapeHtml(this.who(d.b));
    const c = escapeHtml(this.card(d.card)), c2 = escapeHtml(this.card(d.card2));
    if (d.kind === 'buyback') return `<b>${A}</b> 把 ${d.n} 張${c}賣給系統`;
    if (d.kind === 'sale') return `<b>${A}</b> 把${c}賣給 <b>${B}</b>`;
    if (d.kind === 'auction') return `<b>${B}</b> 標下 <b>${A}</b> 拍賣的${c}`;
    if (d.kind === 'trade') return `<b>${A}</b> 用${c}換 <b>${B}</b> 的${c2}`;
    return c;
  },
  when(t) {
    const d = new Date(t), p = n => String(n).padStart(2, '0');
    return `${d.getMonth() + 1}/${d.getDate()} ${p(d.getHours())}:${p(d.getMinutes())}`;
  },

  async revoke(id) {
    const d = this.list.find(x => x.id === id);
    if (!d || this.busy) return;
    const A = this.who(d.a), B = this.who(d.b), c = this.card(d.card), c2 = this.card(d.card2);
    const what = {
      buyback: `${A} 拿回 ${d.n} 張${c},退還 ${d.price} 點。`,
      sale: `${c}回到 ${A} 手上,${A} 退還 ${d.price} 點給 ${B}。`,
      auction: `${c}回到 ${A} 手上,${A} 退還 ${d.price} 點給 ${B}。`,
      trade: `${c}回到 ${A} 手上,${c2}回到 ${B} 手上。`
    }[d.kind];
    const pts = d.price > 0 ? '\n點數照實扣回,學生的可用積分有可能變成負的。' : '';
    if (!confirm(`撤銷這筆${this.KIND[d.kind] || '交易'}?\n\n${what}${pts}`)) return;
    this.busy = true;
    try {
      await this.req('/v1/teacher/revoke', { classId: state.classId, id });
      d.revoked = Date.now();
      toast('已撤銷,卡與點數都退回去了(點數下次入帳時更新)');
      if (typeof CardSync !== 'undefined') CardSync.run();
    } catch (e) {
      toast(e.message || '沒有撤銷成功');
    } finally {
      this.busy = false;
      this.render();
    }
  },

  render() {
    const panel = document.getElementById('cardDealsPanel');
    const box = document.getElementById('cardDealsBoard');
    if (!panel || !box) return;
    panel.hidden = !this.on();
    if (panel.hidden) return;
    if (!isCloudMode()) {
      box.innerHTML = '<p class="cd-note">登入雲端之後才看得到交易紀錄(卡牌的買賣都在卡牌伺服器上)。</p>';
      return;
    }
    if (this.classId !== state.classId && !this.loading) { setTimeout(() => this.load(false), 0); }
    const opt = (v, label, cur) => `<option value="${escapeHtml(v)}" ${v === cur ? 'selected' : ''}>${escapeHtml(label)}</option>`;
    const studs = (state.students || []).map(s => opt(String(s.id), (s.seatNumber ? s.seatNumber + ' ' : '') + s.name, this.sid)).join('');
    box.innerHTML = `
      <div class="cd-bar">
        <label class="cd-field"><span>學生</span>
          <select class="rule-editor-input" onchange="CardDeals.filter('sid', this.value)">${opt('', '全班', this.sid)}${studs}</select></label>
        <label class="cd-field"><span>種類</span>
          <select class="rule-editor-input" onchange="CardDeals.filter('kind', this.value)">${opt('', '全部', this.kind)}
            ${Object.entries(this.KIND).map(([k, v]) => opt(k, v, this.kind)).join('')}</select></label>
        <button class="btn btn-ghost" onclick="CardDeals.load(false)" ${this.loading ? 'disabled' : ''}>重新整理</button>
      </div>
      ${this.err ? `<p class="cd-note">${escapeHtml(this.err)}</p>` : ''}
      ${this.list.length ? `<ul class="cd-list">${this.list.map(d => `
        <li class="cd-row ${d.revoked ? 'is-revoked' : ''}">
          <time class="cd-time">${this.when(d.at)}</time>
          <span class="cd-kind">${this.KIND[d.kind] || d.kind}</span>
          <span class="cd-text">${this.text(d)}</span>
          <span class="cd-price">${d.price ? d.price + ' 點' : ''}</span>
          ${d.revoked ? '<span class="cd-done">已撤銷</span>'
            : `<button class="btn btn-ghost cd-undo" onclick="CardDeals.revoke('${escapeHtml(d.id)}')" ${this.busy ? 'disabled' : ''}>撤銷</button>`}
        </li>`).join('')}</ul>`
        : this.loading ? '<p class="cd-note">讀取中……</p>'
        : this.err ? '' : `<p class="cd-note">${this.sid || this.kind ? '沒有符合的交易。' : '還沒有交易紀錄。學生收購、販售、交換、拍賣卡牌之後,會出現在這裡。'}</p>`}
      ${this.more ? `<button class="btn btn-ghost cd-more" onclick="CardDeals.load(true)" ${this.loading ? 'disabled' : ''}>再看 10 筆</button>` : ''}
      <p class="cd-note">撤銷會把卡與點數照原路退回;卡已經被賣掉或正在上架就撤銷不了。</p>`;
  }
};

/* 遊戲設定那一頁畫完,順便畫交易紀錄 */
(function hookArcadeSettings() {
  if (typeof renderArcadeSettings !== 'function') return;
  const orig = renderArcadeSettings;
  renderArcadeSettings = function () {
    orig.apply(this, arguments);
    CardDeals.render();
  };
})();
