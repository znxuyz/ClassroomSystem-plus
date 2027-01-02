/* ============================================
   卡牌收藏 · 抽卡演出驗收台 CardBench(3.81.0)
   ────────────────────────────────────────────
   使用者 2026-12-30 規格第六節:指定卡包、卡號與稀有度;原版與新版 A/B;完整播放;
   慢動作與逐段檢查;單抽與十連模擬;高中低畫質;音效與配樂同步;效能監測。
   測試不能扣正式學生的積分、不能改收藏 ——

   · 只在老師的「學生模擬」裡出現(CardGame.st.demo),右上角「驗收台」。
   · 播的是「假的抽卡結果」:直接交給 CardGame.showResult,不經過 CardApi.draw,
     不扣點、不進圖鑑、不動保底(連示範模式的 CardDemo 也不寫)。
   · 用的是正式的同一套程式(09-cards.js 的開包流程 + 09e-cards-cine.js 的電影演出 +
     09d-cards-audio.js 的聲音),不是另外做一份。
   · A 原版 = 3.33 的光束演出(animMode short);B 新版 = 主題世界電影演出(animMode full)。
   · C 星藏 = 3.92.0 的 24 個月主題演出(09h-cards-film.js,素材要在美術庫裡);3.93.3 起可指定三級(自動、完整版、簡化版、舊場景);
     「低動態」= 只放靜態場景、直接攤牌。音效時間點記在下面,可以對分鏡。
============================================ */

const CardBench = {
  open: false,
  o: { pack: '', no: '030', count: 10, ver: 'C', gfx: '', speed: 1, auto: true, still: false, tier: '' },
  cues: [],
  _tick: 0,

  can() { return !!(CardGame.st && CardGame.st.demo); },

  btnHtml() {
    if (!this.can()) return '';
    return `<button class="cg-chip cg-bench-btn" onclick="CardBench.toggle()" aria-expanded="${this.open}" title="指定卡包與卡號播演出,不扣點、不進圖鑑">驗收台</button>`;
  },
  toggle() {
    this.open = !this.open;
    if (!this.o.pack) this.o.pack = (CardGame.curPack() || {}).code || 'Y1-01';
    this.render();
  },

  /* 浮在最上面的一塊小面板(不會被演出的浮層蓋住) */
  render() {
    let el = document.getElementById('cgBench');
    if (!this.open) { if (el) el.remove(); clearInterval(this._tick); this._tick = 0; return; }
    if (!el) { el = document.createElement('aside'); el.id = 'cgBench'; el.className = 'cg-bench'; el.setAttribute('aria-label', '抽卡演出驗收台'); document.body.appendChild(el); }
    const o = this.o;
    const packs = Object.keys(typeof CARD_PACK_NAMES !== 'undefined' ? CARD_PACK_NAMES : CARD_THEMES);
    const name = c => (typeof CARD_PACK_NAMES !== 'undefined' && CARD_PACK_NAMES[c] ? CARD_PACK_NAMES[c][0] : c);
    const nos = CardCodes.all();
    const seg = (key, cur, list) => `<div class="cg-seg">${list.map(([v, l]) =>
      `<button class="${String(cur) === String(v) ? 'is-on' : ''}" onclick="CardBench.set('${key}','${v}')">${l}</button>`).join('')}</div>`;
    const marks = [['enter', '進入世界'], ['dive', '穿越'], ['gather', '能量聚集'], ['rank', '稀有度'], ['burst', '爆發']];
    el.innerHTML = `
      <header><strong>抽卡演出驗收台</strong><small>不扣點、不進圖鑑</small>
        <button class="cg-bench-x" onclick="CardBench.toggle()" aria-label="關掉驗收台">×</button></header>
      <label>卡包<select onchange="CardBench.set('pack', this.value)">${packs.map(c =>
        `<option value="${c}" ${c === o.pack ? 'selected' : ''}>${c} ${escapeHtml(name(c))}${CardTheme.hasWorld(c) ? ' · 有主題世界' : ''}</option>`).join('')}</select></label>
      <label>卡號(等級)<select onchange="CardBench.set('no', this.value)">${nos.map(n =>
        `<option value="${n}" ${n === o.no ? 'selected' : ''}>${n} · ${CARD_TIERS[CardCodes.tierOf(n)].name}</option>`).join('')}</select></label>
      ${seg('count', o.count, [[1, '單抽'], [10, '十連']])}
      ${seg('ver', o.ver, [['A', 'A 原版光束'], ['B', 'B 樣板電影'], ['C', 'C 星藏 24 月']])}
      ${o.ver === 'C' ? seg('tier', o.tier, [['', '自動'], ['full', '完整版'], ['lite', '簡化版'], ['old', '舊場景']]) : ''}
      ${o.ver === 'C' ? `<p class="cg-bench-lbl" id="cgBenchTier">${this.tierLine()}</p>` : ''}
      ${o.ver === 'C' ? seg('still', o.still ? 1 : 0, [[0, '完整演出'], [1, '低動態']]) : ''}
      ${seg('gfx', o.gfx, [['', '照設定'], ['low', '低'], ['mid', '中'], ['high', '高']])}
      ${seg('speed', o.speed, [[0.25, '¼ 倍'], [0.5, '½ 倍'], [1, '1 倍'], [1.5, '1.5 倍']])}
      <div class="cg-bench-row"><button class="btn btn-accent" onclick="CardBench.play()">▶ 播放</button>
        <button class="btn btn-ghost" onclick="CardBench.pause()">⏯ 暫停／繼續</button></div>
      <p class="cg-bench-lbl">從這一段開始看(新版)</p>
      <div class="cg-bench-row is-wrap">${marks.map(([k, l]) => `<button class="cg-chip" onclick="CardBench.play('${k}')">${l}</button>`).join('')}
        <button class="cg-chip" onclick="CardBench.reveal()">揭曉</button></div>
      <label class="cg-bench-chk"><input type="checkbox" ${o.auto ? 'checked' : ''} onchange="CardBench.o.auto=this.checked"> 自動劃開封口</label>
      <dl class="cg-bench-perf" id="cgBenchPerf"></dl>
      <pre class="cg-bench-cues" id="cgBenchCues"></pre>`;
    if (!this._tick) this._tick = setInterval(() => this.perf(), 300);
  },
  set(k, v) {
    if (k === 'count' || k === 'speed') v = Number(v);
    if (k === 'still') v = v === '1' || v === 1 || v === true;
    this.o[k] = v;
    if (k === 'speed') { const c = CardGame.show && CardGame.show.cine; if (c) c.setSpeed(v); }
    this.render();
  },

  /* 假的抽卡結果:指定的那張 + 十連時另外 9 張普通、稀有(指定的那張一定是最好的) */
  result() {
    const o = this.o, tier = CardCodes.tierOf(o.no);
    const cards = [{ code: `${o.pack}-${o.no}`, tier, isNew: true }];
    if (o.count === 10) {
      for (let i = 0; i < 9; i++) {
        const t = Math.random() < 0.62 ? 'N' : 'R', [a, b] = CARD_RANGE[t];
        const no = String(a + Math.floor(Math.random() * (b - a + 1))).padStart(3, '0');
        cards.push({ code: `${o.pack}-${no}`, tier: t, isNew: Math.random() < 0.3 });
      }
      const k = Math.floor(Math.random() * 10); [cards[0], cards[k]] = [cards[k], cards[0]];
    }
    return { id: 'bench', pack: o.pack, cost: 0, cards, pity: {}, balance: CardGame.st ? CardGame.st.balance : 0, bench: true };
  },

  async play(from) {
    const o = this.o;
    CardGame.closeLayer(true);
    const old = o.ver === 'C' && o.tier === 'old';            // 三級裡的「舊場景」= 素材讀不到時的備援(樣板電影或光束)
    const C = o.ver === 'C' && !old;
    CardGame.benchMode = { anim: C ? (o.still ? 'short' : 'full') : from ? 'full' : (o.ver === 'A' ? 'short' : 'full'), gfx: o.gfx || null,
      film: C, speed: o.speed, tier: C && o.tier ? o.tier : null };
    if (old && CardCine.has(o.pack)) await CardCine.warm(o.pack);
    this.cues = []; this.showCues();
    if (!CardGame.info[o.pack]) await CardGame.loadInfo(o.pack).catch(() => {});
    if (C) {
      const ok = await CardFilm.warm(o.pack, CardGame.filmGfx());
      if (!ok) { toast(`${o.pack} 的星藏素材讀不到(美術庫還沒有這個月,或網路斷了),先用原本的演出`); }
    } else if (o.ver === 'B' || from) await CardCine.warm(o.pack);
    CardGame.showResult(this.result());
    const s = CardGame.show;
    if (!s) return;
    if (!s.film && (o.auto || from)) setTimeout(() => { if (CardGame.show === s) CardGame.cut(); }, from ? 50 : 500);
    if (from) {
      const wait = () => {
        if (CardGame.show !== s) return;
        if (!s.cine) { if (s.step === 'beam' || s.step === 'cut') setTimeout(wait, 60); return; }
        s.cine.setSpeed(o.speed);
        if (from !== 'enter') s.cine.seek(s.cine.marks[from]);
      };
      setTimeout(wait, 120);
    } else {
      const w2 = () => { if (CardGame.show !== s) return; if (s.cine) s.cine.setSpeed(o.speed); else if (s.step !== 'spread') setTimeout(w2, 80); };
      setTimeout(w2, 600);
    }
  },
  pause() {
    const c = CardGame.show && CardGame.show.cine;
    if (!c) return;
    this._paused = !this._paused; c.pause(this._paused);
    const s = CardGame.show;   // 暫停時把「保險攤牌」的計時拿掉,不然停太久會自己攤牌
    if (this._paused && s && s.timers) { s.timers.forEach(clearTimeout); s.timers = []; }
  },
  /* 直接看揭曉:跳過開包,攤牌後把最好的那張拿去特寫 */
  async reveal() {
    await this.play();
    const s = CardGame.show;
    if (!s) return;
    setTimeout(() => {
      if (CardGame.show !== s) return;
      CardGame.land();
      setTimeout(() => { if (CardGame.show === s) CardGame.tapCard(s.order[s.order.length - 1]); }, 700);
    }, 700);
  },
  /* 音效時間點(09h 的 onCue):時間 · 事件,跟分鏡的節點對照 */
  cue(k, c) { this.cues.push(`${(c ? c.t : 0).toFixed(2)}s  ${k}`); this.showCues(); },
  showCues() { const el = document.getElementById('cgBenchCues'); if (el) el.textContent = this.cues.length ? '聲音時間點\n' + this.cues.join('\n') : ''; },
  /* 星藏三級:目前用哪一級、為什麼(自動判斷的結果,或這次指定的) */
  tierLine() {
    if (typeof CardFilm === 'undefined' || !CardFilm.tier) return '';
    const o = this.o, name = { full: '完整版', lite: '簡化版', old: '舊場景' };
    const B = CardGame.benchMode; CardGame.benchMode = o.tier && o.tier !== 'old' ? { tier: o.tier, gfx: o.gfx || null } : null;
    let t; try { t = CardFilm.tier(); } finally { CardGame.benchMode = B; }
    const auto = (() => { const k = CardGame.benchMode; CardGame.benchMode = null; try { return CardFilm.tier(); } finally { CardGame.benchMode = k; } })();
    return o.tier === 'old' ? '這次指定:舊場景(素材讀不到時的備援)' : o.tier ? `這次指定:${name[t.t]}(畫質${t.gfx})· 這台自動會用 ${name[auto.t]}:${auto.why}`
      : `這台自動會用 ${name[auto.t]}(畫質${auto.gfx}):${auto.why}`;
  },
  perf() {
    const box = document.getElementById('cgBenchPerf');
    if (!box) return;
    const s = CardGame.show, c = s && s.cine, st = c ? c.stats : null;
    box.innerHTML = c ? `<dt>段落</dt><dd>${c.mode === 'play' ? c.t.toFixed(2) + ' / ' + c.duration.toFixed(2) + ' 秒' : '演完(背景待機)'}</dd>
      <dt>每秒畫面</dt><dd>${st.fps ? Math.round(st.fps) : '—'}</dd>
      <dt>一幀</dt><dd>平均 ${st.ms.toFixed(1)} ms · 最慢 ${st.worst.toFixed(1)} ms</dd>
      <dt>粒子</dt><dd>${st.parts}</dd><dt>繪製次數</dt><dd>${st.calls}</dd><dt>畫質</dt><dd>${c.gfx}</dd>`
      : `<dt>狀態</dt><dd>${s ? (s.world || s.film ? '準備中' : '原版光束(沒有電影演出)') : '還沒播'}</dd>`;
    if (c && c.film) box.innerHTML += `<dt>月份</dt><dd>第 ${c.year} 年 ${c.month} 月${st.err ? ` · 錯誤 ${escapeHtml(st.err)}` : ''}</dd>
      <dt>級別</dt><dd>${st.tier === 'lite' ? '簡化版' : '完整版'}${st.to ? `(播放時太慢,在鏡頭交接處從${st.downgraded}降到${st.to})` : ''}</dd>`;
  }
};
