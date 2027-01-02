/* ============================================================
   六格貨架的商店畫面(3.95.0):一般商店、紅心商人共用
   ────────────────────────────────────────────
   規則和存檔在 03i-shop.js,這裡只畫:六張卡(點卡片就買)、每張右上角一顆鎖、
   下面一排:補血、淬鍊(紅心商人是換金幣)、換一批、離開。
   版面:手機一排兩件、平板和電腦一排三件,六件加上所有按鈕一個畫面看完(tests/60)。
   ============================================================ */

Object.assign(ArcUI, {
  looseRelics() { return ArcGame.looseRelics(); },
  heartCost(o) { return this.HEART_COST[arcRelicTier(arcRelicDef(o.id), o.lv)] || 12; },

  /* 花錢的按鈕按下去之後同一個位置還是花錢的按鈕(補血、淬鍊、換一批、熔爐):0.35 秒內的第二下不算 */
  nodeBusy(ms) {
    const now = Date.now();
    if (this._nodeAt && now >= this._nodeAt && now - this._nodeAt < (ms || 350)) return true;
    this._nodeAt = now;
    return false;
  },
  /* 商店、熔爐的聲音:買到的金幣聲在 08-audio.js,其他用熔爐那一套 */
  shopSay(k) { if (k !== 'buy') ArcForgeKit.play(k); },

  /* 同一個畫面重畫:只換框裡面的東西(不重播彈出動畫),鍵盤焦點留在原本那一顆 */
  nodeModal(kind, html) {
    const m = this.$('arcModal');
    if (this._modal !== kind || !m || !m.querySelector('.arc-panel')) { this.openModal(kind, html, true); return; }
    const a = document.activeElement, key = a && a.dataset ? a.dataset.fk : null, pan = m.querySelector('.arc-panel');
    const sc = pan.querySelector('[data-keep-scroll]'), top = sc ? sc.scrollTop : 0;      // 清單捲到哪裡也留著
    pan.innerHTML = html;
    const sc2 = pan.querySelector('[data-keep-scroll]');
    if (sc2) sc2.scrollTop = top;
    const el = key && m.querySelector(`[data-fk="${key}"]:not([disabled])`) || m.querySelector('button:not([disabled])');
    if (el) el.focus({ preventScroll: true });
  },

  shopSix(type) {
    const G = ArcGame, heart = type === 'heart';
    const render = () => {
      const p = G.p, st = G.shopState(), slots = this._shopStock = G.shopStock(), fee = G.shopFee(), next = G.shopNext();
      const max = Math.round(G.stat('Max_HP')), can = c => max - c >= this.HEART_MIN, locks = slots.filter(o => o && o.lock).length;
      const healCost = 40, temper = 80 + G.run.shopBuys * 20;
      const card = (o, i) => {
        const s = G.shopSlot(o);
        if (s === 'empty') return `<div class="arc-slot is-empty"><div class="arc-choice is-sold">這一格沒有貨</div></div>`;
        if (s === 'sold') return `<div class="arc-slot"><div class="arc-choice is-sold">已售出</div></div>`;
        if (s === 'gone') return `<div class="arc-slot"><div class="arc-choice is-sold">${escapeHtml(arcRelicDef(o.id).name)}<small>你已經有了,換一批才會補貨</small></div></div>`;
        const ok = heart ? can(this.heartCost(o)) : p.gold >= o.price, name = arcRelicDef(o.id).name;
        return `<div class="arc-slot${o.lock ? ' is-locked' : ''}">
          <button class="arc-choice ${this.relicRar(o)}" data-fk="b${i}" ${ok ? '' : 'disabled'} onclick="ArcUI.${heart ? 'buyHeart' : 'buy'}(${i})">
            ${this.relicCard(o, `<span class="arc-price">${heart ? `❤️ −${this.heartCost(o)} 最大生命` : `🪙 ${o.price}`}</span>`)}</button>
          <button class="arc-lock" data-fk="k${i}" aria-pressed="${!!o.lock}" aria-label="${o.lock ? '解鎖' : '鎖住'}${escapeHtml(name)}" title="${o.lock ? '鎖住了:換一批時會留著' : '鎖住:換一批時留著(最多 ' + ARC_SHOP_CFG.locks + ' 件)'}"
            ${!o.lock && locks >= ARC_SHOP_CFG.locks ? 'disabled' : ''} onclick="ArcUI.shopLock(${i})">${ArcForgeKit.ico(o.lock ? 'lock' : 'unlock')}</button>
        </div>`;
      };
      this.nodeModal('six', `
        ${this.sceneArt(heart ? 'shop-heart' : 'shop', heart ? '💗' : '🛒')}
        <div class="arc-six-head">
          <div class="arc-panel-title">${heart ? '紅心商人' : '地城商人'}</div>
          <div class="arc-panel-sub">${heart ? `遺物不收金幣,收這一層的最大生命(現在 <strong>❤️ ${max}</strong>,最少留 ${this.HEART_MIN})。`
            : G.opt.school === 'rune' ? '提醒:盧恩的金幣越多傷害越高,花掉就會變弱一點。' : '這一層可以一直回來,貨架會留著。'}</div>
          <div class="arc-purse" aria-label="你有 ${p.gold} 金幣">🪙 <strong>${p.gold}</strong></div>
        </div>
        <div class="arc-choice-row arc-six">${slots.map(card).join('')}</div>
        <div class="arc-shop-bottom"><div class="arc-shop-extra">
          ${heart ? `<button class="arc-btn" data-fk="cash" ${st.cash || !can(10) ? 'disabled' : ''} onclick="ArcUI.heartCash()">最大生命 −10 換 🪙 60</button>`
            : `<button class="arc-btn" data-fk="heal" ${p.gold < healCost || p.hp >= G.stat('Max_HP') ? 'disabled' : ''} onclick="ArcUI.buyHeal(${healCost})">❤️ 補血 30% · 🪙 ${healCost}</button>
          <button class="arc-btn" data-fk="temper" ${p.gold < temper ? 'disabled' : ''} onclick="ArcUI.buyTemper(${temper})">⚒️ 傷害 +8% · 🪙 ${temper}</button>`}
          <button class="arc-btn arc-shop-re" data-fk="re" ${next && p.gold >= fee ? '' : 'disabled'} title="沒鎖住的換成別的,賣掉的補上" onclick="ArcUI.shopRefresh(${st.v})">${ArcForgeKit.ico('refresh')}${next ? `換一批 · 🪙 ${fee}` : '沒有別的貨了'}</button>
        </div>
        <div class="arc-panel-foot"><button class="arc-btn is-main" data-fk="go" onclick="ArcUI._shopGo()">離開商店</button></div></div>`);
    };
    this._shopRender = render;
    render();
  },

  shopRefresh(ver) {
    if (this.nodeBusy()) return;
    this.shopSay(ArcGame.shopRefresh(ver) ? 'refresh' : 'error');
    this._shopRender();
  },
  shopLock(i) {
    const ok = ArcGame.shopLock(i), o = ArcGame.shopStock()[i];
    this.shopSay(ok ? (o.lock ? 'lock' : 'unlock') : 'error');
    this._shopRender();
  }
});
