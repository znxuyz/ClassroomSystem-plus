/* ============================================================
   商店的貨架(3.95.0)
   ────────────────────────────────────────────
   同一層可以一直進出同一間商店:貨架記在 mz.shops[房間 id],跟著迷宮一起存檔
   (存檔欄位 save.maze.shops)。每一格:{ id, lv, price, hpCost, sold, lock }。
   · 一次六件,同一批不重複;候選不夠就留空格(null)。
   · 付費刷新:5 / 10 / 15 / 20 / 25(到頂)枚金幣。鎖住的留著、賣掉的補上、其他換新;
     一件都換不了就不收錢。
   · 最多鎖 2 件還沒賣掉的;買走、失效就自動解鎖。
   · 失效:貨架上的遺物在別的地方拿到了(或階級對不上)→ 買不了、不扣錢、解鎖,不免費補貨。
   · 亂數只看「迷宮種子 + 房間 + 第幾次刷新」,跟 ArcGame.rand 分開:重開網頁、讀檔重骰都是同一批。
   · 特殊商店(41 層起)「這間只能一次」的限制也記在這裡,離開再進來不會重來:
     cash 紅心換金幣、forged 鐵匠升過的、traded / trade 以物易物、blessed 買過的祝福。
   ============================================================ */

const ARC_SHOP_CFG = { slots: 6, locks: 2, refresh: [5, 10, 15, 20, 25] };

Object.assign(ArcGame, {
  /* 這一間(room 沒給就是現在站的這一間)的貨架狀態;沒有就開一份空的 */
  shopState(room) {
    room = room || this.room;
    const id = room ? room.id : 0, m = this.mz || (this.mz = { cur: id, done: new Set(), used: new Set(), seen: new Set([id]) });
    m.shops = m.shops || {};
    return m.shops[id] || (m.shops[id] = { n: 0, v: 0, slots: null, cash: false, forged: [], traded: false, trade: null, blessed: [] });
  },

  /* 貨架、三座熔爐共用的獨立亂數:同一個 key 永遠同一串 */
  nodeRng(room, salt, n) {
    const s = ((this.maze && this.maze.seed) | 0) + Math.imul(this.floor || 1, 7919) + Math.imul(room ? room.id : 0, 104729)
      + Math.imul(salt | 0, 15485863) + Math.imul(n | 0, 32452843);
    return ArcMaze.rng(s | 0);
  },

  shopPrice(o) {
    const d = arcRelicDef(o.id), off = 1 - this.stat('T_ShopOff');   // 天賦「老主顧」:打 9 折
    const p = d.up ? (arcRelicTier(d, o.lv) === 4 ? 200 : [0, 70, 100, 140][o.lv]) : [0, 60, 95, 140, 200][d.rarity];
    return Math.round(p * off);
  },

  /* 這一格現在的樣子:'empty' 空格、'sold' 賣掉了、'gone' 在別處拿到了、'ok' 買得到 */
  shopSlot(o) {
    if (!o) return 'empty';
    if (o.sold) return 'sold';
    const d = arcRelicDef(o.id), have = this.ownedRelic(o.id);
    if (!d || (d.up ? (have ? have.lv : 0) + 1 !== o.lv : !!have)) return 'gone';
    return 'ok';
  },

  /* 從候選抽 n 件(不和 avoid 重複);不夠時再從 spare(剛剛架上的)補 */
  shopDraw(n, rng, exclude, avoid) {
    const mk = o => ({ id: o.id, lv: o.lv, price: this.shopPrice(o), sold: false, lock: false });
    const out = this.relicOffer(n, null, { rng, exclude: new Set([...exclude, ...avoid]) });
    if (out.length < n) out.push(...this.relicOffer(n - out.length, null, { rng, exclude: new Set([...exclude, ...out.map(o => o.id)]) }));
    return out.map(mk);
  },

  /* 貨架(第一次打開才上貨) */
  shopStock(room) {
    room = room || this.room;
    const st = this.shopState(room), N = ARC_SHOP_CFG.slots;
    if (!st.slots) {
      const a = this.shopDraw(N, this.nodeRng(room, 11, 0), [], []);
      st.slots = Array.from({ length: N }, (_, i) => a[i] || null);
    }
    st.slots.forEach(o => { if (o && o.lock && this.shopSlot(o) !== 'ok') o.lock = false; });
    return st.slots;
  },

  shopFee(room) { const r = ARC_SHOP_CFG.refresh; return r[Math.min(r.length - 1, this.shopState(room).n)]; },

  /* 下一批會長什麼樣(不改狀態);null = 沒有任何一格換得了 */
  shopNext(room) {
    room = room || this.room;
    const st = this.shopState(room), cur = this.shopStock(room);
    const keep = cur.filter(o => o && o.lock), old = cur.filter(o => o && !o.lock && !o.sold);
    const a = this.shopDraw(cur.length - keep.length, this.nodeRng(room, 11, st.n + 1), keep.map(o => o.id), old.map(o => o.id));
    const next = cur.map(o => (o && o.lock ? o : a.shift() || null));
    const key = o => (o ? o.id + ':' + o.lv : '-');
    const now = new Set(cur.filter(o => o && !o.sold).map(key));
    return next.some(o => o && !now.has(key(o))) ? next : null;
  },

  /* 付費刷新。ver:畫面上看到的那一版,對不上(連點、舊畫面)就不做 */
  shopRefresh(ver) {
    const st = this.shopState(), fee = this.shopFee();
    if (ver != null && ver !== st.v) return false;
    if (this.p.gold < fee) return false;
    const next = this.shopNext();
    if (!next) return false;
    this.p.gold -= fee;
    st.slots.splice(0, st.slots.length, ...next);
    st.n++; st.v++;
    this.saveTower();
    return true;
  },

  shopLock(i) {
    const st = this.shopState(), o = this.shopStock()[i];
    if (this.shopSlot(o) !== 'ok') return false;
    if (!o.lock && st.slots.filter(x => x && x.lock).length >= ARC_SHOP_CFG.locks) return false;
    o.lock = !o.lock;
    st.v++;
    return true;
  },

  /* 買一件。pay:付錢的方法(一般商店扣金幣;紅心商人扣最大生命),付不出來回 false。
     先查貨、再扣錢、再給遺物;任何一步不成立都不會扣 */
  shopBuy(i, pay) {
    const st = this.shopState(), o = this.shopStock()[i], s = this.shopSlot(o);
    if (s !== 'ok') { if (o && s === 'gone') { o.lock = false; st.v++; } return false; }
    if (pay ? !pay(o) : this.p.gold < o.price) return false;
    if (!pay) this.p.gold -= o.price;
    o.sold = true; o.lock = false;
    st.v++;
    this.addRelic(o.id);
    this.saveTower();
    return true;
  },

  /* ---------- 存檔 ---------- */
  nodeSave() {
    const m = this.mz || {}, o = {};
    if (m.shops && Object.keys(m.shops).length) o.shops = JSON.parse(JSON.stringify(m.shops));
    if (m.kiln) o.kiln = JSON.parse(JSON.stringify(m.kiln));
    return o;
  },
  /* 舊存檔沒有這兩個欄位 → 從沒逛過的樣子開始;認不得的遺物代碼當空格 */
  nodeLoad(o) {
    const m = this.mz, rooms = this.maze.rooms, arr = x => (Array.isArray(x) ? x.filter(s => typeof s === 'string') : []);
    const num = x => Math.max(0, Math.floor(+x || 0));
    m.shops = {};
    Object.entries((o && o.shops) || {}).forEach(([id, s]) => {
      if (!rooms[id] || rooms[id].kind !== 'shop' || !s) return;
      const slot = x => (x && arcRelicDef(x.id) ? { id: x.id, lv: num(x.lv), price: num(x.price), sold: !!x.sold, lock: !!x.lock } : null);
      const tr = s.trade && Array.isArray(s.trade.offer) ? { from: String(s.trade.from), offer: s.trade.offer.filter(x => x && arcRelicDef(x.id)).map(x => ({ id: x.id, lv: num(x.lv) })) } : null;
      m.shops[id] = { n: num(s.n), v: num(s.v), slots: Array.isArray(s.slots) ? Array.from({ length: ARC_SHOP_CFG.slots }, (_, i) => slot(s.slots[i])) : null,
        cash: !!s.cash, forged: arr(s.forged), traded: !!s.traded, trade: tr && tr.offer.length ? tr : null, blessed: arr(s.blessed) };
    });
    m.kiln = o && o.kiln && typeof o.kiln === 'object' ? { n: num(o.kiln.n), k: num(o.kiln.k), v: num(o.kiln.v) } : null;
  }
});
