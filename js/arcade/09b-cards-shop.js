/* ============================================
   遊戲大廳 · 守護獸卡牌收藏 —— 卡牌商店(學生端)
   ────────────────────────────────────────────
   收購 / 販售 / 交換 / 拍賣。規則與成交都在卡牌伺服器
   (cards-worker/src/market.js),這裡只負責畫面與確認:
   · 收購:賣掉最後一張要先提醒(圖鑑會少一格)
   · 販售:價錢只能在收購價的 0.5～3 倍之間;神話與隱藏不能定價賣
   · 交換:差兩個等級以上要先確認
   · 拍賣:只有神話與隱藏卡;出價就先凍結點數,被超過會退回,最後 10 分鐘出價會延長
   上架中的卡會鎖住,圖鑑上標「上架中」。
============================================ */

const CARD_BUYBACK = { N: 1, R: 1, SR: 3, SSR: 8, UR: 20, H: 30 };
const CARD_RANK = { N: 0, R: 1, SR: 2, SSR: 3, UR: 4, H: 5 };
const cardSaleRange = tier => {
  const p = CARD_BUYBACK[tier];
  return [Math.max(1, Math.ceil(p * 0.5)), p * 3];
};

/* ---------- 伺服器 ---------- */
Object.assign(CardApi, {
  market(kind) {
    return this.demo() ? CardDemo.market(kind)
      : this.req(`/v1/market?classId=${encodeURIComponent(this.classId())}&kind=${kind}`);
  },
  shop(path, body) {
    return this.demo() ? CardDemo.shop(path, body) : this.req(path, { classId: this.classId(), ...body });
  }
});

/* ---------- 學生模擬:假的市場(別班的「示範同學」在賣東西) ---------- */
Object.assign(CardDemo, {
  locked: {}, mySales: [], myTrades: [], myAuctions: [], seq: 0,
  others: null,
  lockedOf(card) { return this.locked[card] || 0; },
  myListings() {
    this.seed();
    const bidding = this.others.auction.filter(x => x.iBid).map(x => ({ ...x }));
    return { sales: this.mySales.map(x => ({ ...x })), trades: this.myTrades.map(x => ({ ...x })),
      auctions: this.myAuctions.map(x => ({ ...x })), bidding,
      frozen: bidding.filter(x => x.myTop).reduce((a, x) => a + x.topBid, 0) };
  },
  seed() {
    if (this.others) return;
    const day = 86400e3, now = Date.now();
    const who = [{ name: '示範同學甲', className: '602' }, { name: '示範同學乙', className: '603' }];
    /* 示範的卡用這個月真的開著的包(A = 本月新包、B = 前一包,只開一包時兩個一樣) */
    const open = this.packs(), A = (open[0] || { code: 'Y1-01' }).code, B = (open[1] || open[0] || { code: A }).code;
    this.others = {
      sale: [
        { id: 'd-s1', card: `${A}-022`, price: 6, seller: who[0], expiresAt: now + 5 * day },
        { id: 'd-s2', card: `${A}-013`, price: 2, seller: who[1], expiresAt: now + 2 * day },
        { id: 'd-s3', card: `${B}-027`, price: 15, seller: who[0], expiresAt: now + 6 * day }
      ],
      trade: [
        { id: 'd-t1', card: `${A}-028`, wants: [`${A}-001`, `${A}-002`, `${A}-013`], seller: who[1], expiresAt: now + 4 * day },
        { id: 'd-t2', card: `${A}-005`, wants: [`${A}-027`], seller: who[0], expiresAt: now + 3 * day }
      ],
      auction: [
        { id: 'd-a1', card: `${A}-030`, startPrice: 20, topBid: 34, bids: 3, minBid: 35, seller: who[1], endsAt: now + 2 * day + 5 * 3600e3 },
        { id: 'd-a2', card: `${B}-X`, startPrice: 30, topBid: 0, bids: 0, minBid: 30, seller: who[0], endsAt: now + 47 * 60e3 }
      ]
    };
  },
  async market(kind) {
    this.seed();
    const own = { sale: this.mySales, trade: this.myTrades, auction: this.myAuctions }[kind] || [];
    const mine = own.map(x => ({ ...x, mine: true, seller: { name: '我', className: '' } }));
    return { kind, list: mine.concat(this.others[kind]) };
  },
  avail(card) { return (this.owned[card] || 0) - this.lockedOf(card); },
  err(code, msg) { return Object.assign(new Error(msg), { code }); },
  async shop(path, b) {
    this.seed();
    const now = Date.now(), tier = c => CardCodes.tierOf(CardCodes.split(c).no);
    const bal = async () => (await this.state()).balance;
    if (path === '/v1/buyback') {
      if (this.avail(b.card) < b.n) throw this.err('gone', '你手上沒有這麼多張可以賣');
      this.owned[b.card] -= b.n;
      const gain = CARD_BUYBACK[tier(b.card)] * b.n;
      this.spent -= gain;
      return { gain, balance: await bal() };
    }
    if (path === '/v1/sale') {
      if (this.mySales.length >= 3 || this.avail(b.card) < 1) throw this.err('gone', '最多同時上架 3 張');
      this.locked[b.card] = this.lockedOf(b.card) + 1;
      this.mySales.push({ id: 'm-s' + (++this.seq), card: b.card, price: b.price, expiresAt: now + 7 * 86400e3 });
      return {};
    }
    if (path === '/v1/trade') {
      if (this.myTrades.length >= 1 || this.avail(b.card) < 1) throw this.err('gone', '交換區一次只能放一張');
      this.locked[b.card] = this.lockedOf(b.card) + 1;
      this.myTrades.push({ id: 'm-t' + (++this.seq), card: b.card, wants: b.wants, expiresAt: now + 7 * 86400e3 });
      return {};
    }
    if (path === '/v1/sale/cancel' || path === '/v1/trade/cancel') {
      const list = path === '/v1/sale/cancel' ? this.mySales : this.myTrades;
      const i = list.findIndex(x => x.id === b.id);
      if (i < 0) throw this.err('gone', '這筆已經不在架上了');
      this.locked[list[i].card] -= 1;
      list.splice(i, 1);
      return {};
    }
    if (path === '/v1/sale/buy') {
      const i = this.others.sale.findIndex(x => x.id === b.id);
      if (i < 0) throw this.err('gone', '這張已經被買走了');
      const s = this.others.sale[i];
      if ((await bal()) < s.price) throw this.err('poor', '點數不夠');
      this.spent += s.price;
      this.owned[s.card] = (this.owned[s.card] || 0) + 1;
      this.others.sale.splice(i, 1);
      return { balance: await bal() };
    }
    if (path === '/v1/trade/accept') {
      const i = this.others.trade.findIndex(x => x.id === b.id);
      if (i < 0) throw this.err('gone', '這筆交換已經被換走了');
      const t = this.others.trade[i];
      if (Math.abs(CARD_RANK[tier(t.card)] - CARD_RANK[tier(b.give)]) >= 2 && !b.confirm) throw this.err('confirm', '差兩個等級以上');
      if (this.avail(b.give) < 1) throw this.err('gone', '你手上的那張已經沒有了');
      this.owned[b.give] -= 1;
      this.owned[t.card] = (this.owned[t.card] || 0) + 1;
      this.others.trade.splice(i, 1);
      return { got: t.card, gave: b.give };
    }
    if (path === '/v1/auction') {
      if (this.avail(b.card) < 1) throw this.err('gone', '這張卡已經沒有了');
      this.locked[b.card] = this.lockedOf(b.card) + 1;
      this.myAuctions.push({ id: 'm-a' + (++this.seq), card: b.card, startPrice: b.start, topBid: 0, bids: 0,
        minBid: b.start, endsAt: now + 10 * 86400e3 });
      return {};
    }
    if (path === '/v1/auction/cancel') {
      const i = this.myAuctions.findIndex(x => x.id === b.id);
      if (i < 0) throw this.err('gone', '這筆拍賣已經結束了');
      this.locked[this.myAuctions[i].card] -= 1;
      this.myAuctions.splice(i, 1);
      return {};
    }
    if (path === '/v1/auction/bid') {
      const a = this.others.auction.find(x => x.id === b.id);
      if (!a) throw this.err('gone', '這筆拍賣已經結束了');
      if (a.myTop) throw this.err('already_top', '你已經是最高出價了');
      if (b.amount < a.minBid) throw this.err('too_low', `出價至少要 ${a.minBid} 點`);
      if ((await bal()) < b.amount) throw this.err('poor', '點數不夠');
      this.spent += b.amount;
      const extended = a.endsAt - now < 10 * 60e3;
      Object.assign(a, { topBid: b.amount, bids: a.bids + 1, minBid: b.amount + 1, myTop: true, iBid: true,
        endsAt: extended ? now + 10 * 60e3 : a.endsAt });
      return { extended, endsAt: a.endsAt };
    }
    throw this.err('bad', '沒有這個功能');
  }
});

/* ---------- 畫面 ---------- */
Object.assign(CardGame, {
  shopTab: 'buyback',     // buyback / sale / trade / auction
  onlyDupes: true,        // 收購:只看重複的
  onlyNeed: false,        // 販售:只看我還沒有的
  onlyCan: false,         // 交換:只看我換得起的
  market: {},             // kind → { list, at }
  marketLoading: {},

  shopCfg() { return (this.st && this.st.shop) || { buyback: CARD_BUYBACK, maxSales: 3, maxTrades: 1, days: 7 }; },
  listings() { return { sales: [], trades: [], auctions: [], bidding: [], frozen: 0, ...((this.st && this.st.listings) || {}) }; },
  split(code) { const x = CardCodes.split(code); return x ? { ...x, tier: CardCodes.tierOf(x.no) } : null; },
  nameOf(code) { const x = CardCodes.split(code); return x ? this.cardName(x.pack, x.no) : code; },
  daysTo(t) { return Math.max(0, Math.ceil((t - Date.now()) / 86400000)); },
  mini(code, opt) { const x = CardCodes.split(code); return x ? this.cardHtml(x.pack, x.no, opt) : ''; },

  /* 我手上可以動的卡(扣掉上架中的),新的在前 */
  myCards(filter) {
    return ((this.st && this.st.owned) || [])
      .map(o => ({ code: o.card, count: o.count, avail: o.count - (o.locked || 0), ...this.split(o.card) }))
      .filter(o => o.pack && o.avail > 0 && (!filter || filter(o)))
      .sort((a, b) => b.pack.localeCompare(a.pack) || CARD_RANK[b.tier] - CARD_RANK[a.tier] || a.no.localeCompare(b.no));
  },

  /* 3.82.0 市場清單的搜尋、稀有度、排序(只影響畫面,伺服器給的清單不變) */
  mkt(key, list) {
    if (!list) return { list: null, bar: '' };
    const row = x => ({ ...this.split(x.card), code: x.card, price: x.price != null ? x.price : (x.topBid || x.startPrice),
      ends: x.endsAt || x.expiresAt || 0, x });
    const rows = list.map(row);
    const base = rows.filter(o => this.fltMatch(key, o, { tier: true }));
    const shown = this.fltSort(key, base.filter(o => this.fltMatch(key, o)));
    const sorts = key === 'trade' ? [['', '新上架的在前'], ['soon', '快到期的在前'], ['rare', '稀有的在前']]
      : [['', '新上架的在前'], ['cheap', '便宜的在前'], ['dear', '貴的在前'], ['soon', key === 'auc' ? '快結束的在前' : '快到期的在前'], ['rare', '稀有的在前']];
    const tiers = (key === 'auc' ? ['UR', 'H'] : key === 'sale' ? ['N', 'R', 'SR', 'SSR'] : CARD_TIER_ORDER);
    return {
      list: shown.map(o => o.x),
      bar: rows.length ? this.filterBar(key, { tiers: tiers.map(t => [t, base.filter(o => o.tier === t).length]), sorts, shown: shown.length, total: rows.length }) : '',
      none: rows.length && !shown.length
    };
  },

  isMarketTab(k) { return k === 'sale' || k === 'trade' || k === 'auction'; },
  setShopTab(k) { this.shopTab = k; this.redraw(); if (this.isMarketTab(k)) this.loadMarket(k); },

  loadMarket(kind, force) {
    const m = this.market[kind];
    if (this.marketLoading[kind] || (m && !force && Date.now() - m.at < 60000)) return;
    this.marketLoading[kind] = true;
    CardApi.market(kind).then(async res => {
      this.market[kind] = { list: res.list || [], at: Date.now() };
      const packs = new Set();
      res.list.forEach(x => [x.card].concat(x.wants || []).forEach(c => { const s = CardCodes.split(c); if (s) packs.add(s.pack); }));
      await Promise.all([...packs].map(p => this.loadInfo(p)));
    }).catch(e => {
      this.market[kind] = { list: [], at: Date.now(), err: e.message || '讀不到' };
    }).then(() => { this.marketLoading[kind] = false; this.redraw(); });
  },

  shopHtml() {
    const ls = this.listings();
    const mineN = { buyback: 0, sale: ls.sales.length, trade: ls.trades.length, auction: ls.auctions.length + ls.bidding.length };
    const sub = (k, label) => `<button class="cg-subtab cg-st-${k} ${this.shopTab === k ? 'is-on' : ''}" role="tab"
      aria-selected="${this.shopTab === k}" onclick="CardGame.setShopTab('${k}')"><i aria-hidden="true"></i>${label}${mineN[k] ? `<small>${mineN[k]}</small>` : ''}</button>`;
    /* 3.82.0 每個分頁一條標題帶:圖示、名稱、一句話講這裡在做什麼(規則照舊) */
    const HERO = {
      buyback: ['收購櫃台', '把卡賣給系統,馬上拿到點數'],
      sale: ['交易市集', '自己訂價錢賣給同學,也能買同學的卡'],
      trade: ['交換所', '放一張卡、寫下想換的,有人剛好有就直接換'],
      auction: ['拍賣廳', '神話與隱藏卡在這裡競標']
    }[this.shopTab] || ['', ''];
    const body = this.shopTab === 'sale' ? this.saleHtml() : this.shopTab === 'trade' ? this.tradeHtml()
      : this.shopTab === 'auction' ? this.auctionHtml() : this.buybackHtml();
    if (this.isMarketTab(this.shopTab)) setTimeout(() => this.loadMarket(this.shopTab), 0);
    return `<div class="cg-shop">
      <div class="cg-subtabs" role="tablist" aria-label="卡牌商店">
        ${sub('buyback', '收購')}${sub('sale', '販售')}${sub('trade', '交換')}${sub('auction', '拍賣')}
      </div>
      <div class="cg-shop-hero cg-st-${this.shopTab}" aria-hidden="true"><i></i><div><strong>${HERO[0]}</strong><span>${HERO[1]}</span></div>
        <b><i class="cg-coin"></i>${this.st.balance}</b></div>
      ${body}
    </div>`;
  },

  /* ----- 收購 ----- */
  buybackHtml() {
    const bb = this.shopCfg().buyback;
    const all = this.myCards(o => !this.onlyDupes || o.count > 1);
    const base = all.filter(o => this.fltMatch('bb', o, { tier: true }));
    const list = this.fltSort('bb', base.filter(o => this.fltMatch('bb', o)), o => ({ ...o, n: o.count }));
    return `
      <p class="cg-shop-lead">把卡賣給系統,馬上拿到可用積分。收購價:
        ${CARD_TIER_ORDER.map(t => `<span class="cg-book-tier t-${t}">${CARD_TIERS[t].name} ${bb[t]} 點</span>`).join(' ')}</p>
      <div class="cg-shop-bar">
        <label class="cg-check"><input type="checkbox" ${this.onlyDupes ? 'checked' : ''}
          onchange="CardGame.onlyDupes = this.checked; CardGame.redraw()"> 只看重複的卡</label>
        ${this.myCards(o => o.count > 1).length ? `<button class="btn btn-ghost" onclick="CardGame.sellDupes()">把重複的全部賣掉</button>` : ''}
      </div>
      ${all.length ? this.filterBar('bb', { tiers: CARD_TIER_ORDER.map(t => [t, base.filter(o => o.tier === t).length]),
        sorts: [['', '新的卡包在前'], ['rare', '稀有的在前'], ['count', '張數多的在前']], shown: list.length, total: all.length }) : ''}
      ${list.length ? `<div class="cg-book-grid">
        ${list.map(o => `<button class="cg-slot" onclick="CardGame.askBuyback('${o.code}')"
            aria-label="賣掉 ${escapeHtml(this.nameOf(o.code))}">${this.mini(o.code, { count: o.avail, price: bb[o.tier] })}</button>`).join('')}
      </div>` : all.length ? StudentApp.pageEmpty('🔍', '沒有符合的卡', '換個字找找看,或按「清除」看全部。')
      : StudentApp.pageEmpty('🃏', this.onlyDupes ? '沒有重複的卡' : '還沒有可以賣的卡',
        this.onlyDupes ? '把「只看重複的卡」取消,就能看到全部的卡。' : '上架中的卡不能賣。')}`;
  },

  askBuyback(code) {
    const o = this.myCards(x => x.code === code)[0];
    if (!o) return;
    const each = this.shopCfg().buyback[o.tier];
    this.dialog(`
      <div class="cg-ask-card">${this.mini(code, { big: true })}</div>
      <div class="cg-ask-body">
        <h3>賣給系統</h3>
        <p>「${escapeHtml(this.nameOf(code))}」一張 <strong>${each}</strong> 點。你有 ${o.count} 張${o.count > o.avail ? `(${o.count - o.avail} 張上架中)` : ''}。</p>
        <label class="cg-qty">要賣幾張
          <input type="number" id="cgQty" min="1" max="${o.avail}" value="${Math.max(1, Math.min(o.avail, o.count - 1))}"
                 oninput="CardGame.qtyHint('${code}')"></label>
        <p class="cg-ask-sum" id="cgQtySum"></p>
        <p class="cg-ask-warn" id="cgQtyWarn" hidden>這是你的最後一張,賣掉之後圖鑑會少一格。</p>
        <div class="cg-ask-foot">
          <button class="btn btn-ghost" onclick="CardGame.closeLayer(true)">取消</button>
          <button class="btn btn-accent" id="cgAskOk" onclick="CardGame.doBuyback('${code}')">賣掉</button>
        </div>
      </div>`);
    this.qtyHint(code);
  },
  qtyHint(code) {
    const o = this.myCards(x => x.code === code)[0], el = document.getElementById('cgQty');
    if (!o || !el) return;
    const n = Math.max(1, Math.min(o.avail, parseInt(el.value, 10) || 1));
    document.getElementById('cgQtySum').textContent = `可以拿到 ${n * this.shopCfg().buyback[o.tier]} 點`;
    document.getElementById('cgQtyWarn').hidden = n < o.count;
  },
  async doBuyback(code) {
    const o = this.myCards(x => x.code === code)[0], el = document.getElementById('cgQty');
    if (!o || !el) return;
    const n = Math.max(1, Math.min(o.avail, parseInt(el.value, 10) || 1));
    await this.act(() => CardApi.shop('/v1/buyback', { card: code, n }),
      r => `賣掉 ${n} 張「${this.nameOf(code)}」,拿到 ${r.gain} 點`);
  },
  async sellDupes() {
    const list = this.myCards(o => o.count > 1).map(o => ({ ...o, n: Math.min(o.avail, o.count - 1) })).filter(o => o.n > 0);
    const total = list.reduce((a, o) => a + o.n * this.shopCfg().buyback[o.tier], 0);
    const ok = await this.confirm('把重複的全部賣掉',
      `每一種留一張,其他 ${list.reduce((a, o) => a + o.n, 0)} 張賣給系統,可以拿到 ${total} 點。上架中的卡不會賣。`, '全部賣掉');
    if (!ok) return;
    let got = 0;
    this.busy = true;
    try {
      for (const o of list) { const r = await CardApi.shop('/v1/buyback', { card: o.code, n: o.n }); got += r.gain || 0; }
      toast(`賣掉重複的卡,拿到 ${got} 點`);
    } catch (e) {
      toast(e.message || '有幾張沒賣成,請再試一次');
    } finally {
      this.busy = false;
      await this.load(true);
    }
  },

  /* ----- 販售 ----- */
  saleHtml() {
    const cfg = this.shopCfg(), mine = this.listings().sales;
    const m = this.market.sale;
    const F = this.mkt('sale', m ? m.list.filter(x => !x.mine && (!this.onlyNeed || !this.count(x.card))) : null);
    const list = F.list;
    const bal = this.st.balance;
    return `
      <section class="cg-mine">
        <div class="cg-mine-head">
          <h3>我的上架 <small>${mine.length} / ${cfg.maxSales}</small></h3>
          <button class="btn btn-accent" ${mine.length >= cfg.maxSales ? 'disabled' : ''} onclick="CardGame.pickToSell()">
            ${mine.length >= cfg.maxSales ? '已經放滿 3 張' : '＋ 上架一張'}</button>
        </div>
        ${mine.length ? `<div class="cg-mine-list">${mine.map(x => `
          <div class="cg-listing">
            ${this.mini(x.card)}
            <div class="cg-listing-info"><strong>${escapeHtml(this.nameOf(x.card))}</strong>
              <span>${x.price} 點 · 還剩 ${this.daysTo(x.expiresAt)} 天</span></div>
            <button class="btn btn-ghost" onclick="CardGame.cancelListing('sale', '${x.id}')">下架</button>
          </div>`).join('')}</div>`
          : `<p class="cg-shop-lead">自己訂價錢,賣給其他同學(別班也看得到)。神話和隱藏卡不能定價賣。${cfg.days} 天沒賣掉會自動下架。</p>`}
      </section>
      <div class="cg-shop-bar">
        <h3>大家在賣</h3>
        <label class="cg-check"><input type="checkbox" ${this.onlyNeed ? 'checked' : ''}
          onchange="CardGame.onlyNeed = this.checked; CardGame.redraw()"> 只看我還沒有的</label>
        <button class="btn btn-ghost" onclick="CardGame.loadMarket('sale', true)">重新整理</button>
      </div>
      ${F.bar}
      ${!list ? '<div class="cg-loading">讀取中……</div>'
        : m.err ? `<p class="cg-shop-lead">${escapeHtml(m.err)}</p>`
        : F.none ? StudentApp.pageEmpty('🔍', '沒有符合的卡', '換個字找找看,或按「清除」看全部。')
        : !list.length ? StudentApp.pageEmpty('🛒', '現在沒有人在賣', '等一下再來看看,或自己上架一張。')
        : `<div class="cg-market">${list.map(x => {
            const short = x.price - bal;
            return `<div class="cg-listing">
              ${this.mini(x.card, { count: 0 })}
              <div class="cg-listing-info"><strong>${escapeHtml(this.nameOf(x.card))}</strong>
                <span>${escapeHtml(x.seller.className)} ${escapeHtml(x.seller.name)} · 還剩 ${this.daysTo(x.expiresAt)} 天</span>
                ${this.count(x.card) ? `<span class="cg-have">你有 ${this.count(x.card)} 張</span>` : '<span class="cg-need">你還沒有</span>'}</div>
              <button class="btn btn-accent" ${short > 0 || this.busy ? 'disabled' : ''}
                onclick="CardGame.buy('${x.id}')">${short > 0 ? `還差 ${short} 點` : `${x.price} 點買`}</button>
            </div>`;
          }).join('')}</div>`}`;
  },

  pickToSell() {
    const no = this.shopCfg().noFixedPrice || ['UR', 'H'];
    const list = this.myCards(o => !no.includes(o.tier));
    this.picker('選一張要賣的卡', list, code => this.askPrice(code),
      '神話和隱藏卡不能定價賣,可以交換或拍賣。');
  },
  askPrice(code) {
    const x = this.split(code), [lo, hi] = cardSaleRange(x.tier), def = Math.min(hi, Math.max(lo, CARD_BUYBACK[x.tier] * 2));
    this.dialog(`
      <div class="cg-ask-card">${this.mini(code, { big: true })}</div>
      <div class="cg-ask-body">
        <h3>訂一個價錢</h3>
        <p>${CARD_TIERS[x.tier].name}卡可以賣 <strong>${lo}～${hi}</strong> 點(系統收購是 ${CARD_BUYBACK[x.tier]} 點)。</p>
        <label class="cg-qty">價錢
          <input type="number" id="cgPrice" min="${lo}" max="${hi}" value="${def}"> 點</label>
        ${this.count(code) - this.lockedOf(code) <= 1 ? '<p class="cg-ask-warn">這是你的最後一張,賣掉之後圖鑑會少一格。</p>' : ''}
        <div class="cg-ask-foot">
          <button class="btn btn-ghost" onclick="CardGame.closeLayer(true)">取消</button>
          <button class="btn btn-accent" onclick="CardGame.doSale('${code}', ${lo}, ${hi})">上架</button>
        </div>
      </div>`);
  },
  async doSale(code, lo, hi) {
    const p = parseInt((document.getElementById('cgPrice') || {}).value, 10);
    if (!(p >= lo && p <= hi)) { toast(`價錢要在 ${lo}～${hi} 點之間`); return; }
    await this.act(() => CardApi.shop('/v1/sale', { card: code, price: p }), () => `「${this.nameOf(code)}」上架了,${p} 點`, 'sale');
  },
  async buy(id) {
    const x = ((this.market.sale || {}).list || []).find(y => y.id === id);
    if (!x) return;
    const ok = await this.confirm('買下這張卡', `用 ${x.price} 點買「${this.nameOf(x.card)}」?`, `${x.price} 點買`, x.card);
    if (!ok) return;
    await this.act(() => CardApi.shop('/v1/sale/buy', { id }), () => `買到「${this.nameOf(x.card)}」了`, 'sale');
  },
  async cancelListing(kind, id) {
    await this.act(() => CardApi.shop(`/v1/${kind}/cancel`, { id }), () => '已經下架,卡回到你的圖鑑', kind);
  },

  /* ----- 交換 ----- */
  tradeHtml() {
    const cfg = this.shopCfg(), mine = this.listings().trades;
    const m = this.market.trade;
    const canGive = x => (x.wants || []).filter(w => this.availOf(w) > 0);
    const F = this.mkt('trade', m ? m.list.filter(x => !x.mine && (!this.onlyCan || canGive(x).length)) : null);
    const list = F.list;
    const chip = c => `<span class="cg-want t-${this.split(c).tier}">${escapeHtml(this.nameOf(c))}</span>`;
    return `
      <section class="cg-mine">
        <div class="cg-mine-head">
          <h3>我的交換 <small>${mine.length} / ${cfg.maxTrades}</small></h3>
          <button class="btn btn-accent" ${mine.length >= cfg.maxTrades ? 'disabled' : ''} onclick="CardGame.pickToTrade()">
            ${mine.length >= cfg.maxTrades ? '一次只能放一張' : '＋ 放一張到交換區'}</button>
        </div>
        ${mine.length ? mine.map(x => `
          <div class="cg-listing">
            ${this.mini(x.card)}
            <div class="cg-listing-info"><strong>${escapeHtml(this.nameOf(x.card))}</strong>
              <span>想換:${x.wants.map(chip).join('')}</span><span>還剩 ${this.daysTo(x.expiresAt)} 天</span></div>
            <button class="btn btn-ghost" onclick="CardGame.cancelListing('trade', '${x.id}')">下架</button>
          </div>`).join('')
          : `<p class="cg-shop-lead">放一張卡,寫下想換的(最多 3 種)。有同學剛好有,就會直接換走。${cfg.days} 天沒人換會自動下架。</p>`}
      </section>
      <div class="cg-shop-bar">
        <h3>交換區</h3>
        <label class="cg-check"><input type="checkbox" ${this.onlyCan ? 'checked' : ''}
          onchange="CardGame.onlyCan = this.checked; CardGame.redraw()"> 只看我換得起的</label>
        <button class="btn btn-ghost" onclick="CardGame.loadMarket('trade', true)">重新整理</button>
      </div>
      ${F.bar}
      ${!list ? '<div class="cg-loading">讀取中……</div>'
        : m.err ? `<p class="cg-shop-lead">${escapeHtml(m.err)}</p>`
        : F.none ? StudentApp.pageEmpty('🔍', '沒有符合的卡', '換個字找找看,或按「清除」看全部。')
        : !list.length ? StudentApp.pageEmpty('🔁', this.onlyCan ? '沒有你換得起的' : '交換區現在是空的', '等一下再來看看,或自己放一張。')
        : `<div class="cg-market">${list.map(x => {
            const can = canGive(x);
            return `<div class="cg-listing is-trade">
              ${this.mini(x.card)}
              <div class="cg-listing-info"><strong>${escapeHtml(this.nameOf(x.card))}</strong>
                <span>${escapeHtml(x.seller.className)} ${escapeHtml(x.seller.name)} · 還剩 ${this.daysTo(x.expiresAt)} 天</span>
                <span>想換:${x.wants.map(chip).join('')}</span></div>
              <div class="cg-listing-acts">
                ${can.length ? can.map(w => `<button class="btn btn-accent" ${this.busy ? 'disabled' : ''}
                    onclick="CardGame.accept('${x.id}', '${w}')">用「${escapeHtml(this.nameOf(w))}」換</button>`).join('')
                  : '<button class="btn btn-ghost" disabled>你沒有對方想要的</button>'}
              </div>
            </div>`;
          }).join('')}</div>`}`;
  },

  pickToTrade() {
    this.picker('選一張要拿去換的卡', this.myCards(), code => this.pickWants(code));
  },
  /* 想換哪幾張:對話框只開一次。
     以前每點一張就整個對話框重開(浮層重新淡入、31 張卡圖重建、列表捲回最上面、焦點跳走),
     看起來就是一直閃。現在點一張只切換那一張的選取狀態,上面的計數、下面的已選列、送出鈕跟著改;
     只有換卡包時才重畫格子(浮層不動)。 */
  pickWants(offer, pack, chosen) {
    const packs = this.knownPacks();
    const p = pack || this.split(offer).pack;
    this._wants = { offer, pack: p, sel: chosen || [] };
    if (!this.info[p]) { this.loadInfo(p).then(() => this.pickWants(offer, p, this._wants.sel)); return; }
    this.dialog(`
      <div class="cg-pick">
        <h3>想換哪幾張?<small id="cgWantN">最多 3 種,已選 ${this._wants.sel.length}</small></h3>
        <div class="cg-pick-bar">
          <div class="cg-pick-offer">${this.mini(offer)}<span>要拿去換:<b>${escapeHtml(this.nameOf(offer))}</b></span></div>
          <label class="cg-book-pick"><span>卡包</span>
            <select onchange="CardGame.wantPack(this.value)">
              ${packs.map(k => `<option value="${k}" ${k === p ? 'selected' : ''}>${k} ${escapeHtml(this.packName(k))}</option>`).join('')}
            </select></label>
        </div>
        <div class="cg-pick-grid ${this._wants.sel.length ? 'has-sel' : ''}" id="cgWantGrid">${this.wantGridHtml()}</div>
        <div class="cg-want-sum" id="cgWantSum" aria-live="polite">${this.wantSumHtml()}</div>
        <div class="cg-ask-foot">
          <button class="btn btn-ghost" onclick="CardGame.closeLayer(true)">取消</button>
          <button class="btn btn-accent" id="cgWantOk" ${this._wants.sel.length ? '' : 'disabled'} onclick="CardGame.doTrade()">
            拿「${escapeHtml(this.nameOf(offer))}」去換</button>
        </div>
      </div>`);
  },
  wantGridHtml() {
    const w = this._wants;
    return CardCodes.all().map(no => {
      const code = `${w.pack}-${no}`, on = w.sel.includes(code);
      if (code === w.offer) return '';
      return `<button class="cg-slot ${on ? 'is-picked' : ''}" data-code="${code}" aria-pressed="${on}"
          onclick="CardGame.toggleWant('${code}')" aria-label="${escapeHtml(this.cardName(w.pack, no))}">
        ${this.cardHtml(w.pack, no, { count: this.count(code), missing: !this.count(code) && no === 'X' })}
        <span class="cg-picked" aria-hidden="true">✓ 已選擇</span></button>`;
    }).join('');
  },
  wantSumHtml() {
    const sel = this._wants.sel;
    if (!sel.length) return '<span>點上面的卡來選,最多 3 種。再點一次可以取消。</span>';
    return '<span>想換到:</span>' + sel.map(c => `<button class="cg-want-pill" onclick="CardGame.toggleWant('${c}')"
        aria-label="取消 ${escapeHtml(this.nameOf(c))}">${this.mini(c)}${escapeHtml(this.nameOf(c))}<em aria-hidden="true">×</em></button>`).join('');
  },
  wantPack(pack) {
    const w = this._wants;
    if (!w) return;
    w.pack = pack;
    const fill = () => {
      const grid = document.getElementById('cgWantGrid');
      if (!grid || this._wants !== w) return;
      grid.innerHTML = this.wantGridHtml();
      grid.classList.toggle('has-sel', w.sel.length > 0);
      grid.scrollTop = 0;
      this.hydrate(grid);
    };
    if (this.info[pack]) fill(); else this.loadInfo(pack).then(fill);
  },
  toggleWant(code) {
    const w = this._wants;
    if (!w) return;
    const i = w.sel.indexOf(code);
    if (i >= 0) w.sel.splice(i, 1);
    else if (w.sel.length < 3) w.sel.push(code);
    else { toast('最多選 3 種,先點一張取消'); return; }
    const on = i < 0;
    const b = this.layer && this.layer.querySelector(`.cg-pick-grid .cg-slot[data-code="${code}"]`);
    if (b) { b.classList.toggle('is-picked', on); b.setAttribute('aria-pressed', on); }
    const grid = document.getElementById('cgWantGrid'), sum = document.getElementById('cgWantSum');
    if (grid) grid.classList.toggle('has-sel', w.sel.length > 0);
    if (sum) { sum.innerHTML = this.wantSumHtml(); this.hydrate(sum); }
    const n = document.getElementById('cgWantN'); if (n) n.textContent = `最多 3 種,已選 ${w.sel.length}`;
    const ok = document.getElementById('cgWantOk'); if (ok) ok.disabled = !w.sel.length;
  },
  async doTrade() {
    const w = this._wants;
    if (!w || !w.sel.length) return;
    await this.act(() => CardApi.shop('/v1/trade', { card: w.offer, wants: w.sel }),
      () => `「${this.nameOf(w.offer)}」放進交換區了`, 'trade');
  },
  async accept(id, give) {
    const x = ((this.market.trade || {}).list || []).find(y => y.id === id);
    if (!x) return;
    const a = this.split(x.card).tier, b = this.split(give).tier;
    const gap = Math.abs(CARD_RANK[a] - CARD_RANK[b]) >= 2;
    const last = this.count(give) <= 1;
    const ok = await this.confirm('交換',
      `用你的「${this.nameOf(give)}」(${CARD_TIERS[b].name})換「${this.nameOf(x.card)}」(${CARD_TIERS[a].name})?`
      + (gap ? `\n兩張差了兩個等級以上,換了就換不回來喔。` : '')
      + (last ? '\n這是你最後一張「' + this.nameOf(give) + '」。' : ''),
      gap ? '我確定要換' : '交換', x.card);
    if (!ok) return;
    await this.act(() => CardApi.shop('/v1/trade/accept', { id, give, confirm: gap }),
      () => `換到「${this.nameOf(x.card)}」了`, 'trade');
  },

  /* ----- 拍賣 ----- */
  /* 還剩多久:超過一天說天,一天內說小時,一小時內說分鐘 */
  timeLeft(t) {
    const ms = t - Date.now();
    if (ms <= 0) return '結算中';
    if (ms >= 86400e3) return `還剩 ${Math.floor(ms / 86400e3)} 天 ${Math.floor(ms % 86400e3 / 3600e3)} 小時`;
    if (ms >= 3600e3) return `還剩 ${Math.floor(ms / 3600e3)} 小時 ${Math.floor(ms % 3600e3 / 60e3)} 分`;
    return `還剩 ${Math.max(1, Math.ceil(ms / 60e3))} 分鐘`;
  },
  auctionInfo(x) {
    const soon = x.endsAt - Date.now() < 3600e3;
    return `<span class="${soon ? 'cg-soon' : ''}">${this.timeLeft(x.endsAt)}</span>
      <span>${x.bids ? `最高 <strong>${x.topBid}</strong> 點 · ${x.bids} 次出價` : `起標 ${x.startPrice} 點 · 還沒有人出價`}</span>`;
  },

  auctionHtml() {
    const cfg = this.shopCfg(), ls = this.listings();
    const only = cfg.auctionOnly || ['UR', 'H'];
    const m = this.market.auction;
    const F = this.mkt('auc', m ? m.list.filter(x => !x.mine) : null);
    const list = F.list;
    const bal = this.st.balance;
    const canSell = this.myCards(o => only.includes(o.tier)).length;
    return `
      <section class="cg-mine">
        <div class="cg-mine-head">
          <h3>我的拍賣 <small>${ls.auctions.length} 張</small></h3>
          <button class="btn btn-accent" ${canSell ? '' : 'disabled'} onclick="CardGame.pickToAuction()">
            ${canSell ? '＋ 拍賣一張' : '沒有神話或隱藏卡'}</button>
        </div>
        ${ls.auctions.length ? `<div class="cg-mine-list">${ls.auctions.map(x => `
          <div class="cg-listing">
            ${this.mini(x.card)}
            <div class="cg-listing-info"><strong>${escapeHtml(this.nameOf(x.card))}</strong>${this.auctionInfo(x)}</div>
            ${x.bids ? '<span class="cg-have">有人出價,不能下架</span>'
              : `<button class="btn btn-ghost" onclick="CardGame.cancelAuction('${x.id}')">下架</button>`}
          </div>`).join('')}</div>`
          : `<p class="cg-shop-lead">神話和隱藏卡可以拍賣:訂一個起標價,${cfg.auctionDays || 10} 天後出價最高的同學得標,點數歸你。沒人出價,卡會回到你的圖鑑。</p>`}
      </section>
      ${ls.bidding.length ? `<section class="cg-mine">
        <div class="cg-mine-head"><h3>我出過價的 <small>凍結 ${ls.frozen} 點</small></h3></div>
        <div class="cg-mine-list">${ls.bidding.map(x => `
          <div class="cg-listing">
            ${this.mini(x.card, { count: 0 })}
            <div class="cg-listing-info"><strong>${escapeHtml(this.nameOf(x.card))}</strong>${this.auctionInfo(x)}
              ${x.myTop ? '<span class="cg-have">你是最高出價</span>' : '<span class="cg-outbid">被超過了,點數已經退回</span>'}</div>
            ${x.myTop ? '' : this.bidButton(x, bal)}
          </div>`).join('')}</div>
      </section>` : ''}
      <div class="cg-shop-bar">
        <h3>拍賣場</h3>
        <button class="btn btn-ghost" onclick="CardGame.loadMarket('auction', true)">重新整理</button>
      </div>
      ${F.bar}
      ${!list ? '<div class="cg-loading">讀取中……</div>'
        : m.err ? `<p class="cg-shop-lead">${escapeHtml(m.err)}</p>`
        : F.none ? StudentApp.pageEmpty('🔍', '沒有符合的卡', '換個字找找看,或按「清除」看全部。')
        : !list.length ? StudentApp.pageEmpty('🔨', '現在沒有拍賣', '有同學拍賣神話或隱藏卡時,會出現在這裡。')
        : `<div class="cg-market">${list.map(x => `
            <div class="cg-listing">
              ${this.mini(x.card, { count: 0 })}
              <div class="cg-listing-info"><strong>${escapeHtml(this.nameOf(x.card))}</strong>
                <span>${escapeHtml(x.seller.className)} ${escapeHtml(x.seller.name)}</span>${this.auctionInfo(x)}
                ${x.myTop ? '<span class="cg-have">你是最高出價</span>' : ''}</div>
              ${x.myTop ? '' : this.bidButton(x, bal)}
            </div>`).join('')}</div>`}`;
  },
  bidButton(x, bal) {
    const short = x.minBid - bal;
    return `<button class="btn btn-accent" ${short > 0 || this.busy ? 'disabled' : ''}
      onclick="CardGame.askBid('${x.id}')">${short > 0 ? `還差 ${short} 點` : '出價'}</button>`;
  },

  pickToAuction() {
    const only = this.shopCfg().auctionOnly || ['UR', 'H'];
    this.picker('選一張要拍賣的卡', this.myCards(o => only.includes(o.tier)), code => this.askStart(code),
      '只有神話和隱藏卡可以拍賣。');
  },
  askStart(code) {
    const x = this.split(code), lo = CARD_BUYBACK[x.tier];
    const days = this.shopCfg().auctionDays || 10;
    this.dialog(`
      <div class="cg-ask-card">${this.mini(code, { big: true })}</div>
      <div class="cg-ask-body">
        <h3>訂起標價</h3>
        <p>至少 <strong>${lo}</strong> 點(系統收購價)。${days} 天後出價最高的同學得標。</p>
        <label class="cg-qty">起標價
          <input type="number" id="cgStart" min="${lo}" max="9999" value="${lo}"> 點</label>
        <p class="cg-ask-warn">有人出價之後就不能下架了。${this.count(code) - this.lockedOf(code) <= 1 ? '這是你的最後一張,賣掉之後圖鑑會少一格。' : ''}</p>
        <div class="cg-ask-foot">
          <button class="btn btn-ghost" onclick="CardGame.closeLayer(true)">取消</button>
          <button class="btn btn-accent" onclick="CardGame.doAuction('${code}', ${lo})">開始拍賣</button>
        </div>
      </div>`);
  },
  async doAuction(code, lo) {
    const p = parseInt((document.getElementById('cgStart') || {}).value, 10);
    if (!(p >= lo && p <= 9999)) { toast(`起標價要在 ${lo}～9999 點之間`); return; }
    await this.act(() => CardApi.shop('/v1/auction', { card: code, start: p }),
      () => `「${this.nameOf(code)}」開始拍賣,起標 ${p} 點`, 'auction');
  },
  async cancelAuction(id) {
    await this.act(() => CardApi.shop('/v1/auction/cancel', { id }), () => '已經下架,卡回到你的圖鑑', 'auction');
  },
  findAuction(id) {
    const ls = this.listings();
    return ((this.market.auction || {}).list || []).concat(ls.bidding).find(y => y.id === id);
  },
  askBid(id) {
    const x = this.findAuction(id);
    if (!x) return;
    const bal = this.st.balance, ext = this.shopCfg().extendMinutes || 10;
    this.dialog(`
      <div class="cg-ask-card">${this.mini(x.card, { big: true })}</div>
      <div class="cg-ask-body">
        <h3>出價</h3>
        <p>${x.bids ? `現在最高 <strong>${x.topBid}</strong> 點,` : `起標 <strong>${x.startPrice}</strong> 點,`}你至少要出 <strong>${x.minBid}</strong> 點。你有 ${bal} 點。</p>
        <label class="cg-qty">出價
          <input type="number" id="cgBid" min="${x.minBid}" max="${bal}" value="${x.minBid}"> 點</label>
        <p class="cg-ask-sum">出價的點數會先凍結起來;被別人超過,會馬上退回給你。最後 ${ext} 分鐘有人出價,結束時間會延長 ${ext} 分鐘。</p>
        <div class="cg-ask-foot">
          <button class="btn btn-ghost" onclick="CardGame.closeLayer(true)">取消</button>
          <button class="btn btn-accent" onclick="CardGame.doBid('${x.id}')">出價</button>
        </div>
      </div>`);
  },
  async doBid(id) {
    const x = this.findAuction(id);
    const p = parseInt((document.getElementById('cgBid') || {}).value, 10);
    if (!x) return;
    if (!(p >= x.minBid)) { toast(`出價至少要 ${x.minBid} 點`); return; }
    if (p > this.st.balance) { toast(`點數不夠:你有 ${this.st.balance} 點`); return; }
    await this.act(() => CardApi.shop('/v1/auction/bid', { id, amount: p }),
      r => `出價 ${p} 點,先凍結起來` + (r && r.extended ? ',結束時間延長了' : ''), 'auction');
  },

  /* ----- 共用:選卡、對話框、確認、送出 ----- */
  picker(title, list, onPick, note) {
    this._pick = onPick;
    this.dialog(`
      <div class="cg-pick">
        <h3>${escapeHtml(title)}</h3>
        ${note ? `<p class="cg-shop-lead">${escapeHtml(note)}</p>` : ''}
        ${list.length ? `<div class="cg-pick-grid">${list.map(o => `
          <button class="cg-slot" onclick="CardGame._pick('${o.code}')" aria-label="${escapeHtml(this.nameOf(o.code))}">
            ${this.mini(o.code, { count: o.avail })}</button>`).join('')}</div>`
          : '<p class="cg-shop-lead">沒有可以用的卡(上架中的卡不能再用)。</p>'}
        <div class="cg-ask-foot"><button class="btn btn-ghost" onclick="CardGame.closeLayer(true)">取消</button></div>
      </div>`);
  },
  dialog(html) {
    this.openLayer(`<div class="cg-modal cg-ask" role="dialog" aria-modal="true">${html}</div>`);
    this.hydrate(this.layer);
    const f = this.layer.querySelector('input, .cg-ask-foot .btn-accent, .cg-slot');
    if (f) f.focus();
  },
  confirm(title, text, okLabel, code) {
    return new Promise(res => {
      /* 先開視窗再登記:開視窗會先關掉舊的那一層,關的時候會把「還在等的確認」當成取消(closeLayer) */
      const done = (v, closing) => { this._confirm = null; if (!closing && this.layer) this.closeLayer(true); res(v); };
      this.dialog(`
        ${code ? `<div class="cg-ask-card">${this.mini(code, { big: true })}</div>` : ''}
        <div class="cg-ask-body">
          <h3>${escapeHtml(title)}</h3>
          ${String(text).split('\n').map((t, i) => `<p class="${i ? 'cg-ask-warn' : ''}">${escapeHtml(t)}</p>`).join('')}
          <div class="cg-ask-foot">
            <button class="btn btn-ghost" onclick="CardGame._confirm(false)">取消</button>
            <button class="btn btn-accent" onclick="CardGame._confirm(true)">${escapeHtml(okLabel || '確定')}</button>
          </div>
        </div>`);
      this._confirm = done;
      const ok = this.layer.querySelector('.cg-ask-foot .btn-accent');
      if (ok) ok.focus();
    });
  },
  /* 送出一個動作:成功就重新讀一次狀態(點數、手上的卡、上架),
     伺服器說「已經被買走了」之類的,也重新讀一次讓畫面跟上 */
  async act(fn, okMsg, kind) {
    if (this.busy) return;
    this.busy = true;
    const btn = this.layer && this.layer.querySelector('.cg-ask-foot .btn-accent');
    if (btn) btn.disabled = true;
    try {
      const r = await fn();
      this.closeLayer(true);
      toast(okMsg(r));
    } catch (e) {
      this.closeLayer(true);
      toast(e.message || '沒有成功,請再試一次');
    } finally {
      this.busy = false;
      await this.load(true);
      if (kind) this.loadMarket(kind, true);
    }
  }
});
