/* ============================================================
   三座熔爐的規則(3.95.0):升級爐、合成爐、重鑄爐
   ────────────────────────────────────────────
   這裡只有「能不能做、會怎樣、要多少錢、真的做下去」;畫面在 05f-forge-ui.js,爐子的模型和聲音在 03k-forge-art.js,
   30 件合成遺物的額外加成在 04y-fusion-fx.js,費用和配方在 01h-forge-data.js。

   · 先看再做:forgePeek / fusePeek 只讀不改。真的做(forgeUpgrade / forgeReforge / forgeFuse)會先把
     「還在不在、符不符合、錢夠不夠、畫面是不是舊的(ver)、抽不抽得到」全部查完才動手,
     查不過就什麼都不變;做完馬上存檔。
   · 抽什麼只看「迷宮種子 + 房間 + 這座爐用過幾次 + 放進去哪一件」,重新整理網頁不會重骰。
   · 合成 = 兩件素材留在 G.relics 裡(R.in = 合成遺物的代碼),另外多一筆合成遺物本身(def.fusion,只有額外加成)。
     兩件素材原本的觸發、計數、每層次數、冷卻、用過沒,全部原封不動接著走;只是畫面上收成一件、
     不能再拿去換、升、熔,也不會再掉落。舊版遊戲讀到新存檔時,認不得合成遺物,會還原成兩件素材。
   ============================================================ */

Object.assign(ArcGame, {
  /* 可以拿去換、賣、升、熔的遺物:已經熔進合成遺物的素材(R.in)和合成遺物本身(def.fusion)都不算 */
  looseRelics() { return (this.relics || []).filter(R => !R.in && !R.def.fusion); },
  /* 畫面上的一排:合成遺物算一件,素材不另外列 */
  shownRelics() { return (this.relics || []).filter(R => !R.in); },
  /* 一層裡帶著幾件(成就、結算的星塵):照素材算,合成不會變多也不會變少 */
  relicCount() { return (this.relics || []).filter(R => !R.def.fusion).length; },

  /* 這一層熔爐的狀態(存在 save.maze.kiln):n 重鑄過幾次、k 總共用過幾次(亂數用)、v 版本(擋連點和舊畫面) */
  kilnState() { const m = this.mz || (this.mz = {}); return m.kiln || (m.kiln = { n: 0, k: 0, v: 0 }); },
  forgeFee(kind) {
    const c = ARC_FORGE_CFG;
    return kind === 'reforge' ? Math.min(c.reforge.max, c.reforge.base + c.reforge.step * this.kilnState().n) : c[kind];
  },

  /* 一件遺物放進升級爐 / 重鑄爐會怎樣(只讀)。
     回 { ok, why, sure:{id,lv} 一定變成這個, list:[{id,lv,w}], odds:{1:機率…4:機率} } */
  forgePeek(kind, id) {
    const R = this.looseRelics().find(x => x.def.id === id);
    if (!R) return { ok: false, why: '這件不在你身上' };
    const d = R.def, t = arcRelicTier(d, R.lv);
    if (kind === 'upgrade' && d.up) return R.lv >= 3 ? { ok: false, why: '已經是最高階了' } : { ok: true, sure: { id, lv: R.lv + 1 } };
    if (kind === 'upgrade' && t >= 4) return { ok: false, why: '已經是最高品質了' };
    const o = { list: true, exclude: new Set([id]) };
    if (kind === 'upgrade') o.minTier = o.maxTier = t + 1;
    const list = this.relicOffer(0, null, o), sum = list.reduce((a, c) => a + c.w, 0);
    if (!list.length || !(sum > 0)) return { ok: false, why: kind === 'upgrade' ? `沒有${ARC_RARITY[t + 1]}的遺物可以換了` : '沒有別的遺物可以換了' };
    const odds = {};
    list.forEach(c => { const k = arcRelicTier(arcRelicDef(c.id), c.lv); odds[k] = (odds[k] || 0) + c.w / sum; });
    return { ok: true, list, odds };
  },

  /* 每一座都先過這一關:畫面是不是舊的、錢夠不夠、這一層結算了沒 */
  forgeGate(kind, ver) {
    if (this._settled || this.phase === 'dead' || this.phase === 'done') return '這一層已經結束了';
    if (ver != null && ver !== this.kilnState().v) return '剛剛已經做過了';
    return this.p.gold < this.forgeFee(kind) ? '金幣不夠' : '';
  },
  forgePay(kind) {
    const st = this.kilnState();
    this.p.gold -= this.forgeFee(kind);
    if (kind === 'reforge') st.n++;
    st.k++; st.v++;
  },

  /* 升級爐、重鑄爐:回 { ok, why, got:{id,lv}, from:{id,lv} } */
  forgeDo(kind, id, ver) {
    const why = this.forgeGate(kind, ver);
    if (why) return { ok: false, why };
    const k = this.forgePeek(kind, id);
    if (!k.ok) return k;
    const from = { id, lv: this.ownedRelic(id).lv };
    let got = k.sure;
    if (!got) {
      const salt = [...id].reduce((a, c) => (Math.imul(a, 31) + c.charCodeAt(0)) | 0, kind === 'upgrade' ? 41 : 43);
      let x = this.nodeRng(this.room, salt, this.kilnState().k)() * k.list.reduce((a, c) => a + c.w, 0), i = 0;
      while (i < k.list.length - 1 && x > k.list[i].w) { x -= k.list[i].w; i++; }
      got = { id: k.list[i].id, lv: k.list[i].lv };
    }
    this.forgePay(kind);
    if (!k.sure) this.removeRelic(id);
    this.addRelic(got.id);
    this.p.hp = Math.min(this.p.hp, this.stat('Max_HP'));
    this.saveTower();
    return { ok: true, got, from };
  },

  /* ---------- 合成爐 ---------- */
  /* 現在這一派看得到的配方:通用 12 + 自己這一派 3 */
  fuseRecipes() { const s = this.opt.school || 'rune'; return ARC_FUSIONS.filter(d => d.pool === 'gen' || d.pool === s); },
  /* state:done 合成過了、ready 兩件都有、half 有一件(miss = 缺哪一件)、none 都沒有 */
  fusePeek(def) {
    if (this.ownedRelic(def.id)) return { state: 'done', has: [true, true] };
    const loose = this.looseRelics(), has = def.of.map(x => loose.some(R => R.def.id === x)), n = has.filter(Boolean).length;
    return { state: ['none', 'half', 'ready'][n], has, miss: n === 1 ? def.of[has[0] ? 1 : 0] : null };
  },
  forgeFuse(id, ver) {
    const def = ARC_FUSION_BY[id], why = this.forgeGate('fusion', ver);
    if (!def || !this.fuseRecipes().includes(def)) return { ok: false, why: '沒有這個配方' };
    if (why) return { ok: false, why };
    if (this.fusePeek(def).state !== 'ready') return { ok: false, why: '素材不齊' };
    this.forgePay('fusion');
    def.of.forEach(x => { this.ownedRelic(x).in = id; });
    this.fuseAdd(def, {});
    this.run.relics = this.relicCount();
    this.saveTower();
    if (typeof ArcUI !== 'undefined') ArcUI.refresh();
    return { ok: true, got: { id, lv: 0 } };
  },
  /* 合成遺物那一筆(合成當下、讀檔共用) */
  fuseAdd(def, st) {
    const R = { def, lv: 0, st: st || {}, mod: null, L: {} };
    this.relics.push(R);
    const h = ArcRelicFx[def.id];
    if (h && h.init) h.init(this, R);
    return R;
  },
  /* 讀檔:先照舊把認得的遺物放回來,再把合成的接起來;素材不齊的合成紀錄直接丟掉(素材還原成一般遺物) */
  fuseRestore(list) {
    (list || []).forEach(o => {
      const def = ARC_FUSION_BY[o && o.id];
      if (!def || this.ownedRelic(def.id)) return;
      const src = def.of.map(x => this.ownedRelic(x));
      if (src.some(R => !R || R.in)) return;
      src.forEach(R => { R.in = def.id; });
      this.fuseAdd(def, o.st);
    });
  },

  /* 素材的效果發動時叫一聲:這件已經熔進合成遺物的話,跑那件的額外加成(04y-fusion-fx.js 裡同名的函式)。
     沒有合成就什麼都不做。加成打出去的傷害都算遺物傷害,不會再觸發自己。回傳值給需要加成數字的地方用 */
  fuse(id, ev, ...args) {
    const A = this.ownedRelic(id);
    if (!A || !A.in) return 0;
    const F = this.ownedRelic(A.in), h = F && ArcRelicFx[A.in];
    if (!h || !h[ev]) return 0;
    const was = this._inRelic, prev = this._relicNow, s0 = this.relicSig(ev), n0 = this.later.length;
    this._inRelic = true; this._relicNow = F;
    let r = 0;
    try { r = h[ev](this, F, ...args) || 0; }
    finally {
      this._inRelic = was; this._relicNow = prev;
      for (let k = n0; k < this.later.length; k++) if (this.later[k] && !this.later[k].relic) this.later[k].relic = F;
    }
    if (r || this.relicSig(ev) !== s0) this.relicFired(A.in);
    return r;
  }
});
