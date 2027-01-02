/* ============================================================
   三座熔爐的畫面、合成配方圖鑑(3.95.0)
   ────────────────────────────────────────────
   左邊(手機直拿在上面)選一件,右邊看清楚會變怎樣、要多少錢,再按那一顆大按鈕才真的做。
   規則在 03j-forge.js;外框樣式用美術庫的 forge-v1/forge.css(class .af),載不到就用 arcade.css 裡的。
   按下去:交易當下就完成、存檔,接著畫面讓開 1.2 秒看爐子啟動(ArcForgeKit),最後顯示得到什麼。
   ============================================================ */

Object.assign(ArcUI, {
  KILN_DO: { upgrade: '升級', fusion: '合成', reforge: '重鑄' },

  kilnCss() {
    if (this._kilnCss || typeof document === 'undefined' || !document.createElement) return;
    this._kilnCss = true;
    try { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = ArcForgeKit.url('forge.css');
      document.head.insertBefore(l, document.head.querySelector('link[rel="stylesheet"]'));   /* 插在最前面:同樣強度的規則以 arcade.css 的排版為準 */ }
    catch (e) { /* 用自己的樣式 */ }
  },

  /* 走到熔爐旁邊(03-engine betweenWaves 叫的) */
  kiln(kind, go) {
    this.kilnCss();
    ArcForgeKit.play('open');
    this._kilnGo = go;
    const v = this._kv = { kind, sel: null, out: null };
    this._shopGo = () => { clearTimeout(this._kilnT); this._kv = null; this.closeModal(); go(); };
    if (kind === 'fusion') { const r = this.kilnRows()[0]; if (r && r.p.state !== 'none') v.sel = r.def.id; }
    else { const r = this.kilnRelics(kind).find(x => x.p.ok); if (r) v.sel = r.R.def.id; }
    this.kilnDraw();
    const m = this.$('arcModal'), on = m && m.querySelector && m.querySelector('.arc-kchip.is-on');
    if (on && on.focus) on.focus({ preventScroll: true });   // 鍵盤焦點落在選到的那一件,不是「離開」,也不是花錢的按鈕
  },

  /* 升級、重鑄:身上每一件和它放進去會怎樣;能做的排前面 */
  kilnRelics(kind) {
    return ArcGame.looseRelics().map(R => ({ R, p: ArcGame.forgePeek(kind, R.def.id) })).sort((a, b) => (b.p.ok ? 1 : 0) - (a.p.ok ? 1 : 0));
  },
  /* 合成:配方和收集到哪裡。可以合成 → 差一件 → 合成過 → 都沒有 */
  kilnRows() {
    const O = { ready: 0, half: 1, done: 2, none: 3 };
    return ArcGame.fuseRecipes().map(def => ({ def, p: ArcGame.fusePeek(def) })).sort((a, b) => O[a.p.state] - O[b.p.state]);
  },

  relicPic(def, lv, cls) { return `<span class="arc-relic-big ${cls || ''} r${arcRelicTier(def, lv)}">${this.relicIcon(def)}</span>`; },
  /* 一件遺物的說明卡(不能按):圖、名字、稀有度、能力 */
  kilnCard(id, lv, tag) {
    const d = arcRelicDef(id);
    return `<div class="arc-kcard">${this.relicPic(d, lv)}<div class="arc-kcard-b">
      <div class="arc-relic-name">${tag ? `<em>${tag}</em>` : ''}${escapeHtml(d.name)}${d.up ? this.relicLv(lv) : ''}</div>
      <div class="arc-relic-meta">${this.relicMeta(d, lv)}</div>
      <div class="arc-relic-text">${escapeHtml(ArcGame.relicText(d, lv))}</div></div></div>`;
  },

  kilnHead(kind, title, sub) {
    return `<header class="arc-khead"><h2>${ArcForgeKit.ico(kind)}${title}</h2><small>${sub}</small>
      <div class="arc-purse" aria-label="你有 ${ArcGame.p.gold} 金幣">🪙 <strong>${ArcGame.p.gold}</strong></div>
      <button class="arc-kx" data-fk="go" onclick="ArcUI._shopGo()">離開</button></header>`;
  },

  kilnDraw() {
    const v = this._kv, G = ArcGame;
    if (!v) return;
    const kind = v.kind, fee = G.forgeFee(kind), poor = G.p.gold < fee, ver = G.kilnState().v;
    const SUB = { upgrade: '可升級的遺物升一階;固定的遺物換成品質高一級的。', fusion: '兩件對的遺物熔成一件,能力都留著,還多一個。', reforge: '換成另一件,品質可能變高也可能變低。' };
    const empty = t => `<div class="arc-kempty">${t}</div>`;
    const btn = (on, why) => `<button class="primary arc-kgo" data-fk="do" ${on && !poor ? '' : 'disabled'} onclick="ArcUI.kilnDo(${ver})">${on ? (poor ? `金幣不夠(要 🪙 ${fee})` : `${this.KILN_DO[kind]} · 🪙 ${fee}`) : why}</button>`;
    let list = '', main = '';
    if (v.out) {
      const d = arcRelicDef(v.out.id);
      list = '';
      main = `<div class="arc-kout"><div class="arc-kgot">${kind === 'fusion' ? '合成完成!' : kind === 'upgrade' ? '升級完成!' : '重鑄完成!'}</div>${this.kilnCard(v.out.id, v.out.lv)}
        ${d.fusion ? this.fuseParts(d) : ''}</div>
        <footer><button class="arc-kalt" data-fk="more" onclick="ArcUI.kilnAgain()">再用一次</button><button class="primary" data-fk="go2" onclick="ArcUI._shopGo()">離開</button></footer>`;
    } else if (kind === 'fusion') {
      const rows = this.kilnRows(), cur = rows.find(r => r.def.id === v.sel);
      list = rows.map(r => this.fuseChip(r, v.sel, 'kilnPick')).join('');
      main = cur ? `<div class="arc-kview">${this.fuseInfo(cur)}</div><footer>${btn(cur.p.state === 'ready', { done: '已經合成過了', half: '還缺一件', none: '兩件都還沒有' }[cur.p.state])}</footer>`
        : empty('從左邊選一個配方看看。集滿兩件素材就可以合成。');
    } else {
      const rows = this.kilnRelics(kind), cur = rows.find(r => r.R.def.id === v.sel);
      list = rows.length ? rows.map(({ R, p }) => `<button class="arc-kchip${v.sel === R.def.id ? ' is-on' : ''}${p.ok ? '' : ' is-no'}" data-fk="c-${R.def.id}" aria-pressed="${v.sel === R.def.id}" onclick="ArcUI.kilnPick('${R.def.id}')">
          ${this.relicPic(R.def, R.lv)}<span><b>${escapeHtml(R.def.name)}</b><small>${R.def.up ? `等級 ${'I'.repeat(R.lv)}` : ARC_RARITY[arcRelicTier(R.def, R.lv)]}${p.ok ? '' : ' · ' + p.why}</small></span></button>`).join('')
        : empty('身上沒有可以放進去的遺物。');
      if (cur) {
        const d = cur.R.def, lv = cur.R.lv, p = cur.p;
        let to = empty(p.why);
        if (p.sure) to = this.kilnCard(p.sure.id, p.sure.lv, '會變成');
        else if (p.ok && kind === 'upgrade') to = `<div class="arc-kodds"><b>隨機變成一件${ARC_RARITY[arcRelicTier(d, lv) + 1]}遺物</b><small>${p.list.length} 件裡面抽一件,越常掉的機會越大</small>${this.kilnPool(p.list)}</div>`;
        else if (p.ok) to = `<div class="arc-kodds"><b>隨機變成另一件</b>${this.kilnOdds(p.odds)}<small>從 ${p.list.length} 件裡面抽</small></div>`;
        main = `<div class="arc-kview">${this.kilnCard(d.id, lv, '放進去')}<div class="arc-karrow" aria-hidden="true">▼</div>${to}</div><footer>${btn(p.ok, p.why)}</footer>`;
      } else main = empty(rows.length ? '從左邊選一件遺物。' : '先去打怪、逛商店拿幾件遺物再來。');
    }
    this.nodeModal('kiln', `<div class="af arc-kiln${v.out ? ' is-out' : ''}" data-kind="${kind}">
      ${this.kilnHead(kind, ArcMaze.KILN_NAME[kind], SUB[kind])}
      <div class="arc-kbody">${list ? `<div class="arc-klist" data-keep-scroll="1">${list}</div>` : ''}<div class="arc-kmain">${main}</div></div></div>`);
  },

  /* 會抽到的那些:小圖排一排 */
  kilnPool(list) {
    const a = list.slice().sort((x, y) => y.w - x.w);
    return `<div class="arc-kpool">${a.slice(0, 14).map(c => { const d = arcRelicDef(c.id); return `<span class="arc-relic r${arcRelicTier(d, c.lv)}" title="${escapeHtml(d.name)}">${this.relicIcon(d)}</span>`; }).join('')}${a.length > 14 ? `<small>還有 ${a.length - 14} 件</small>` : ''}</div>`;
  },
  kilnOdds(odds) {
    return `<div class="arc-kbars">${[1, 2, 3, 4].map(t => { const n = Math.round((odds[t] || 0) * 1000) / 10; return `<div class="arc-kbar r${t}"><span>${ARC_RARITY[t]}</span><i><u style="width:${n}%"></u></i><b>${n}%</b></div>`; }).join('')}</div>`;
  },

  /* ---------- 合成配方 ---------- */
  fuseChip(r, sel, fn) {
    const d = r.def, T = { ready: '可以合成', half: '差一件', none: '還沒有', done: '合成過了' };
    return `<button class="arc-kchip is-${r.p.state}${sel === d.id ? ' is-on' : ''}" data-fk="c-${d.id}" aria-pressed="${sel === d.id}" onclick="ArcUI.${fn}('${d.id}')">
      <span class="arc-kpair">${d.of.map((x, i) => `<i class="${r.p.has[i] ? 'has' : ''}">${this.relicIcon(arcRelicDef(x))}</i>`).join('')}</span>
      <span><b>${escapeHtml(d.name)}</b><small>${r.p.state === 'half' ? '還缺 ' + escapeHtml(arcRelicDef(r.p.miss).name) : T[r.p.state]}</small></span></button>`;
  },
  /* 兩件素材的能力(合成後都留著) */
  fuseParts(d, has) {
    return `<div class="arc-kparts">${d.of.map((x, i) => { const s = arcRelicDef(x); return `<div class="arc-kpart${has && !has[i] ? ' is-miss' : ''}">${this.relicPic(s, 0)}<div><b>${escapeHtml(s.name)}${has ? `<small>${has[i] ? '有了' : '還沒有'}</small>` : ''}</b><span>${escapeHtml(ArcGame.relicText(s, 0))}</span></div></div>`; }).join('')}</div>`;
  },
  fuseInfo(r) {
    const d = r.def;
    return `${this.fuseParts(d, r.p.has)}<div class="arc-karrow" aria-hidden="true">▼</div>
      <div class="arc-kcard is-fuse">${this.relicPic(d, 0)}<div class="arc-kcard-b"><div class="arc-relic-name">${escapeHtml(d.name)}</div>
      <div class="arc-relic-meta">合成限定 · ${d.pool === 'gen' ? '通用' : ((ARC_SCHOOLS.find(x => x.id === d.pool) || {}).name || '')} · 上面兩件的能力都留著</div>
      <div class="arc-relic-text"><em>多一個能力</em>${escapeHtml(d.text)}</div></div></div>`;
  },

  kilnPick(id) { const v = this._kv; if (!v || v.out) return; v.sel = id; this.kilnDraw(); },
  kilnAgain() { const v = this._kv; if (v) this.kiln(v.kind, this._kilnGo || (() => { })); },

  /* 真的做下去:交易(03j)→ 爐子啟動、音效 → 1.2 秒後顯示結果 */
  kilnDo(ver) {
    const v = this._kv, G = ArcGame;
    if (!v || v.out || !v.sel || this.nodeBusy()) return;
    const r = v.kind === 'fusion' ? G.forgeFuse(v.sel, ver) : G.forgeDo(v.kind, v.sel, ver);
    if (!r.ok) { ArcForgeKit.play('error'); if (r.why) this.toast(r.why); this.kilnDraw(); return; }
    v.out = r.got;
    G.kilnActivate();
    ArcForgeKit.play(v.kind);
    const m = this.$('arcModal'), show = () => { if (this._kv !== v) return; if (m) m.classList.remove('is-forging'); this.kilnDraw(); };
    if (!m || ArcForgeKit.reduced()) { show(); return; }
    m.classList.add('is-forging');
    clearTimeout(this._kilnT);
    this._kilnT = setTimeout(show, ArcForgeKit.LEN * 1000);
  },

  /* ---------- 圖鑑:暫停選單打開,只能看 ---------- */
  fuseBook(back) {
    this.kilnCss();
    this._fbBack = back || this._fbBack;
    const rows = this.kilnRows(), sel = this._fbSel && rows.some(r => r.def.id === this._fbSel) ? this._fbSel : rows[0].def.id, cur = rows.find(r => r.def.id === sel);
    const n = k => rows.filter(r => r.p.state === k).length;
    this.nodeModal('fuse-book', `<div class="af arc-kiln" data-kind="fusion">
      <header class="arc-khead"><h2>${ArcForgeKit.ico('book')}合成配方</h2><small>${n('ready') ? `現在可以合成 ${n('ready')} 種。` : ''}兩件素材帶到合成爐就能熔成一件;合成爐每三層會出現一次。</small>
        <button class="arc-kx" data-fk="go" onclick="ArcUI.fuseBookBack()">返回</button></header>
      <div class="arc-kbody"><div class="arc-klist" data-keep-scroll="1">${rows.map(r => this.fuseChip(r, sel, 'fuseBookPick')).join('')}</div>
      <div class="arc-kmain"><div class="arc-kview">${this.fuseInfo(cur)}</div></div></div></div>`);
  },
  fuseBookPick(id) { this._fbSel = id; this.fuseBook(); },
  fuseBookBack() { const f = this._fbBack; this._fbSel = null; this.closeModal(); if (f) f(); }
});
