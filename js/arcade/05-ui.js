/* ============================================
   遊戲大廳 · 遊戲畫面上的介面
   ────────────────────────────────────────────
   全部是蓋在 3D 畫面上的 HTML(#arcRoot),不在學生端的 render() 裡 ——
   學生端每次老師加分都會整頁重畫,遊戲放在那裡面的話會被洗掉。

   一個畫面一個主角:打怪的時候是場地本身,所以介面都貼邊、半透明;
   選遺物、商店、事件、結算這些「停下來想」的畫面才佔中間。
============================================ */

/* 已經有大招特寫的組合 id(六派 42 張,2026-12-15 收到;原圖在 guardian-art/originals/arcade/ults/) */
const ARC_ULT_ART = Object.values(ARC_DECKS).flatMap(d => d.combos.filter(c => c.ult).map(c => c.id));

/* 開場動畫六張背景與大廳主視覺(assets/arcade/intro/)已經到齊 */
const ARC_INTRO_ART = true;

/* 遺物圖示(assets/arcade/relics/relic-<id>.webp,原圖在 guardian-art/originals/arcade/relics/)。
   列在這裡的還沒有圖,照舊用 emoji。可升級的 I/II/III 共用一張。 */
const ARC_RELIC_NOART = [];  /* 230 件都有圖了(2026-12-16) */
/* 流派徽章(assets/arcade/schools/school-<id>.webp)六張都有 */
const ARC_SCHOOL_ART = true;

/* 已經有卡牌插畫的流派(六派 119 張,2026-12-15 收到) */
const ARC_CARD_ART = ['rune', 'tarot', 'iching', 'astro', 'ganzhi', 'alchemy'];

const ArcUI = {
  root: null,
  _modal: null,

  /* ---------- 開關 ---------- */
  mount() {
    let r = document.getElementById('arcRoot');
    if (r) r.remove();
    r = document.createElement('div');
    r.id = 'arcRoot';
    r.className = 'arc-root';
    r.innerHTML = `
      <div class="arc-stage" id="arcStage"></div>
      <div class="arc-vignette" id="arcVig"></div>
      <div class="arc-nums" id="arcNums"></div>
      <div class="arc-hud-tl">
        <div class="arc-floor" id="arcFloor"></div>
        <div class="arc-bar arc-hp" title="生命"><i id="arcHpFill"></i><b id="arcShFill"></b><span id="arcHpText"></span></div>
        <div class="arc-bar arc-en" title="能量(大招要 ${this.ultCost()})"><i id="arcEnFill"></i><em style="left:${this.ultCost()}%"></em><span id="arcEnText"></span></div>
        <div class="arc-gold" id="arcGold"></div>
        <div class="arc-buffs" id="arcBuffs"></div>
      </div>
      <div class="arc-hud-tr">
        <button class="arc-icon-btn" onclick="ArcUI.showRecipes()" title="組合表" aria-label="組合表">📖</button>
        <button class="arc-icon-btn" onclick="ArcUI.togglePause()" title="暫停(Esc)" aria-label="暫停">⏸</button>
        <div class="arc-relics" id="arcRelics"></div>
      </div>
      <div class="arc-boss" id="arcBoss" hidden><span id="arcBossName"></span><div class="arc-bar"><i id="arcBossFill"></i></div></div>
      <div class="arc-banner" id="arcBanner"></div>
      <div class="arc-ultcut" id="arcUltCut" aria-hidden="true"></div>
      <div class="arc-castname" id="arcCast"></div>
      <div class="arc-toast" id="arcToast"></div>
      <div class="arc-joy" id="arcJoy" aria-hidden="true"><div class="arc-joy-base"><i class="arc-joy-knob" id="arcJoyKnob"></i></div></div>
      <div class="arc-hand-wrap">
        <div class="arc-recipe" id="arcRecipe"></div>
        <div class="arc-hand" id="arcHand"></div>
        <div class="arc-keys" id="arcKeys"></div>
      </div>
      <div class="arc-cardtip" id="arcCardTip" hidden></div>
      <button class="arc-bigcast" id="arcBigCast" aria-label="放招"><span id="arcBigCastLbl">放招</span></button>
      <div class="arc-minimap" id="arcMap" aria-label="小地圖"></div>
      <div class="arc-fade" id="arcFade" aria-hidden="true"></div>
      <div class="arc-modal" id="arcModal" hidden></div>`;
    document.body.appendChild(r);
    document.body.classList.add('arc-open');
    this.root = r;
    this._modal = null;
    this.nums = [];
    this._relicHtml = null;
    this._relicPing = {};
    this.wireTouch(r);
    return r.querySelector('#arcStage');
  },

  /* ---------- 手機平板模式(3.15.0) ----------
     左下搖桿:左下那一塊任何地方按下去都能推,方向從底盤中心算,設 ArcGame.joy({x,y},-1~1)。
     右下大圓鈕:點一下 = ArcGame.cast()(自動打最近的怪);按住往外拖超過 14px 就自己瞄準,
     放開才出手,拖的方向設在 ArcGame._touchAim(施放範圍提示會跟著轉)。
     手牌在大圓鈕左邊排成一排(3.16.4 起;CSS .is-touch .arc-hand)。只有 .is-touch 時看得到。 */
  isTouch() { return !!(ArcGame.opt && ArcGame.opt.control === 'touch'); },

  wireTouch(r) {
    const G = ArcGame, busy = () => G.paused || this.modalOpen();
    const joy = r.querySelector('#arcJoy'), base = joy.querySelector('.arc-joy-base'), knob = r.querySelector('#arcJoyKnob');
    let jid = null;
    const jMove = e => {
      const b = base.getBoundingClientRect(), max = b.width / 2 || 1;
      let dx = e.clientX - (b.left + b.width / 2), dy = e.clientY - (b.top + b.height / 2);
      const d = Math.hypot(dx, dy);
      if (d > max) { dx *= max / d; dy *= max / d; }
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      G.joy = { x: dx / max, y: dy / max };
    };
    const jEnd = e => {
      if (e.pointerId !== jid) return;
      jid = null; G.joy = null; knob.style.transform = ''; joy.classList.remove('is-on');
    };
    joy.addEventListener('pointerdown', e => {
      if (busy()) return;
      e.preventDefault(); jid = e.pointerId;
      try { joy.setPointerCapture(jid); } catch (_) { /* 舊瀏覽器 */ }
      joy.classList.add('is-on'); jMove(e);
    });
    joy.addEventListener('pointermove', e => { if (e.pointerId === jid) jMove(e); });
    joy.addEventListener('pointerup', jEnd);
    joy.addEventListener('pointercancel', jEnd);

    const btn = r.querySelector('#arcBigCast');
    let cid = null, c0 = null;
    const cReset = () => { cid = null; G._touchAim = null; btn.classList.remove('is-down', 'is-aim'); };
    btn.addEventListener('pointerdown', e => {
      e.preventDefault();
      if (busy()) return;
      cid = e.pointerId; c0 = { x: e.clientX, y: e.clientY };
      try { btn.setPointerCapture(cid); } catch (_) { /* 舊瀏覽器 */ }
      btn.classList.add('is-down');
    });
    btn.addEventListener('pointermove', e => {
      if (e.pointerId !== cid) return;
      const dx = e.clientX - c0.x, dy = e.clientY - c0.y;
      if (Math.hypot(dx, dy) > 14) { G._touchAim = Math.atan2(dx, dy); btn.classList.add('is-aim'); }
    });
    btn.addEventListener('pointerup', e => {
      if (e.pointerId !== cid) return;
      if (!G.sel.length) this.toast('先點右下的牌');
      else G.cast();
      cReset();
    });
    btn.addEventListener('pointercancel', e => { if (e.pointerId === cid) cReset(); });
    /* 滑鼠點或鍵盤 Enter(沒有 pointer 事件的情況)也能放 */
    btn.addEventListener('click', e => { if (e.detail === 0) G.cast(); });
  },

  unmount() {
    if (this.root) this.root.remove();
    this.root = null;
    this._modal = null;
    document.body.classList.remove('arc-open');
  },

  $(id) { return document.getElementById(id); },

  /* ---------- 抬頭顯示 ---------- */
  refresh() {
    const G = ArcGame;
    if (!this.root || !G.p) return;
    const p = G.p, max = G.stat('Max_HP');
    const inFight = ['intro', 'fight', 'gap'].includes(G.phase) && G.subN;
    const done = G.mz ? G.mz.done.size : 0;
    this.$('arcFloor').innerHTML = `第 <strong>${G.floor}</strong> 層<small> · ${inFight
      ? `第 ${G.wave}/${G.WAVES} 間 · 第 ${Math.max(1, G.sub || 0)}/${G.subN} 波`
      : `打完 ${done}/${G.WAVES} 間`}</small>`;
    this.minimap();
    this.$('arcHpFill').style.width = Math.max(0, p.hp / max * 100) + '%';
    this.$('arcShFill').style.width = Math.min(100, p.shield / max * 100) + '%';
    this.$('arcHpText').textContent = `${Math.max(0, Math.ceil(p.hp))} / ${max}${p.shield > 0 ? `  ＋${Math.ceil(p.shield)} 盾` : ''}`;
    const emax = G.stat('Energy_Max');
    this.$('arcEnFill').style.width = (p.energy / emax * 100) + '%';
    this.$('arcEnText').textContent = `能量 ${Math.floor(p.energy)}`;
    const ult = this.ultCost(), enBar = this.$('arcEnFill').parentNode, enMark = enBar.querySelector('em');
    enBar.classList.toggle('is-ready', p.energy >= ult);
    /* 3.36.31:能量剛好集滿可以放大招的那一下,身上竄起特效庫新畫的大招就緒光(只改長相) */
    const ready = p.energy >= ult;
    if (ready && this._ultWas === false && G.phase === 'fight') {
      try { if (typeof ArcVfx !== 'undefined' && ArcVfx.sheetFx) ArcVfx.sheetFx('ult_ready', p.x, 1.1, p.z, { size: 3, life: 0.8, add: true, track: () => ({ x: p.x, z: p.z }) }); } catch (_) {}
    }
    this._ultWas = ready;
    if (enMark && enMark.dataset.ult !== String(ult)) { enMark.dataset.ult = ult; enMark.style.left = (ult / emax * 100) + '%'; enBar.title = `能量(大招要 ${ult})`; }
    const gp = G.opt.school === 'rune' ? Math.round(G.goldPower() * 100) : 0;
    this.$('arcGold').innerHTML = `<span>🪙 ${p.gold}</span>${gp ? `<small title="每 50 金幣符文傷害 +${Math.round((0.03 + G.stat('T_rune_Gold')) * 100)}%">符文 +${gp}%</small>` : ''}`;
    this.$('arcBuffs').innerHTML = p.buffs.map(b =>
      `<span class="arc-buff" title="${escapeHtml(b.id)}">${b.icon || '✦'}<i style="width:${Math.max(0, b.t / b.max * 100)}%"></i></span>`).join('');
    /* 12/18:內容有變才重畫,不然遺物發動時的閃光(relicPing)會被每 0.1 秒的重畫洗掉 */
    const relicHtml = G.relics.map(R =>
      `<span class="arc-relic r${arcRelicTier(R.def, R.lv)}" data-relic="${R.def.id}" title="${escapeHtml(R.def.name + (R.def.up ? ' ' + 'I'.repeat(R.lv) : '') + '\n' + G.relicText(R.def, R.lv))}">${this.relicIcon(R.def)}${R.def.up ? this.relicLv(R.lv, 'is-mini') : ''}</span>`).join('');
    if (relicHtml !== this._relicHtml) { this.$('arcRelics').innerHTML = relicHtml; this._relicHtml = relicHtml; }
    this._lastRefresh = performance.now();
  },

  tick() {
    /* 能量、增益倒數這些一直在變的,每 0.1 秒更新一次就夠了 */
    if (!this._lastRefresh || performance.now() - this._lastRefresh > 100) this.refresh();
    this.refreshHandTimers();
  },

  /* 遺物/流派的圖示:有圖放圖,沒圖(或載不到)放原本的 emoji/符號 */
  iconImg(src, fallback) {
    return `<img class="arc-ico" src="${src}" alt="" loading="lazy" data-e="${escapeHtml(fallback)}" onerror="this.outerHTML=this.dataset.e">`;
  },
  /* 商店、營火、事件視窗最上面的場景插畫(docs/美術提示詞/秘儀地城/地城場景.md);圖載不到就退回原本的 emoji */
  sceneArt(name, fallback) {
    return `<div class="arc-scene-art"><img src="${ART_BASE}arcade/scenes/${name}.webp" alt="" data-e="${escapeHtml(fallback)}"
      onerror="this.parentNode.outerHTML='<div class=&quot;arc-event-icon&quot;>'+this.dataset.e+'</div>'"></div>`;
  },
  relicIcon(def) {
    return ARC_RELIC_NOART.includes(def.id) ? def.icon : this.iconImg(`${ART_BASE}arcade/relics/relic-${def.id}.webp`, def.icon);
  },
  schoolIcon(s) {
    return ARC_SCHOOL_ART ? this.iconImg(`${ART_BASE}arcade/schools/school-${s.id}.webp`, s.icon) : s.icon;
  },

  catColor(cat) { return '#' + cat.color.toString(16).padStart(6, '0'); },

  /* 卡牌插畫(assets/arcade/cards/card-<流派>-<id>.webp,原圖在 guardian-art/originals/arcade/cards/)。
     ARC_CARD_ART 列出已經有圖的流派;沒有的照舊只顯示符號。 */
  cardArt(id) { return this.cardArtOf(ArcGame.opt.school, id); },
  cardArtOf(s, id) {
    return ARC_CARD_ART.includes(s) ? `${ART_BASE}arcade/cards/card-${s}-${id}.webp` : '';
  },

  /* ---------- 組合表 / 圖鑑共用:用卡牌插畫說明「哪幾張牌湊成什麼」 ----------
     版面規則:圖在上、字在下,字只放在圖的外面,不疊在圖上;窄的時候整列往下換行,
     不會擠成一團(遊戲中的組合表與大廳圖鑑都用這一套)。 */
  comboThumb(school, id, small) {
    const d = arcDeck(school), r = d.cards.find(x => x.id === id);
    if (!r) return '';
    const art = this.cardArtOf(school, id), cat = d.cats[r.cat];
    return `<span class="arc-cthumb ${small ? 'is-sm' : ''}" style="--cat:${this.catColor(cat)}" title="${escapeHtml(r.zh + ':' + (r.text || ''))}">
      <span class="arc-cthumb-pic">${art ? `<img src="${art}" alt="" loading="lazy" onerror="this.nextElementSibling.hidden=false;this.remove()">` : ''}<b ${art ? 'hidden' : ''}>${r.glyph}</b></span>
      <small>${escapeHtml(r.zh)}</small></span>`;
  },

  comboRowHtml(school, c) {
    const d = arcDeck(school);
    let pics;
    if (c.need) {
      const cat = d.cats[c.need.cat];
      const list = d.cards.filter(r => r.cat === c.need.cat);
      pics = `<span class="arc-combo-any" style="--cat:${this.catColor(cat)}">
          <span class="arc-combo-anyhead">${escapeHtml(cat.name)} 任選 <strong>${c.need.n}</strong> 張</span>
          <span class="arc-combo-anycards">${list.map(r => this.comboThumb(school, r.id, true)).join('')}</span></span>`;
    } else {
      pics = c.cards.map(id => this.comboThumb(school, id)).join('<i class="arc-combo-plus" aria-hidden="true">+</i>');
    }
    return `<div class="arc-combo ${c.ult ? 'is-ult' : ''}">
        <div class="arc-combo-cards">${pics}</div>
        <div class="arc-combo-info"><strong>${escapeHtml(c.name)}${c.ult ? ' <em>大招</em>' : ''}</strong>
          <p>${escapeHtml(c.text || '')}</p></div>
      </div>`;
  },

  /* 一派的組合,按「第一張牌」的分類分組(同類任選的歸在那一類) */
  combosByCat(school) {
    const d = arcDeck(school);
    const catOf = c => c.need ? c.need.cat : ((d.cards.find(r => r.id === c.cards[0]) || {}).cat);
    return Object.keys(d.cats).map(cat => ({ cat, def: d.cats[cat], combos: d.combos.filter(c => catOf(c) === cat) }));
  },

  /* 卡面只留:插畫(沒插畫的用符號)、右上角屬性、下方效果數值、最下面的中文技能名色條
     (色條底色是分類顏色,分類名稱不寫在卡上;滑過去會出現分類與說明)。
     屬性與效果數值由 05b-ui-combat.js 接在後面 */
  cardHtml(id) {
    const G = ArcGame;
    const r = G.card(id);
    const cat = G.S.cats[r.cat];
    /* 羅馬數字(XVIII)比單一符號寬,字要小一點才放得進卡片 */
    const long = r.glyph.replace('\uFE0E', '').length > 2;
    const art = this.cardArt(id);
    /* 有插畫的牌只留插畫(符號先藏著,插畫載不到才露出來);沒有插畫的牌用符號當圖案。英文名不再放 */
    const glyph = `<span class="arc-card-glyph ${long ? 'is-long' : ''}" ${art ? 'hidden' : ''}>${r.glyph}</span>`;
    return `${art ? `<img class="arc-card-art" src="${art}" alt="" loading="lazy" onerror="this.nextElementSibling.hidden=false;this.remove()">` : ''}${glyph}
      <span class="arc-card-cat" style="--cat:${this.catColor(cat)}" title="${escapeHtml(cat.name)}">${r.zh}</span>`;
  },

  /* 天機:重洗按鈕(12/21 拿掉了「預知下一張」) */
  peekHtml() {
    const G = ArcGame, rr = G.stat('Free_Reroll');
    if (!rr) return '';
    const left = Math.max(0, rr - (G.rerolls || 0));
    const kb = !this.isTouch();
    return `<div class="arc-peek" aria-label="重洗">
      <button class="arc-peek-btn" ${left ? '' : 'disabled'} onclick="ArcGame.reroll()">重洗 ${left}${kb ? ' <kbd>R</kbd>' : ''}</button>
    </div>`;
  },

  /* 手機平板點牌:按下去那一刻就選(不等放開),多指同時按也算 */
  tapCard(e, i) {
    if (e) { e.preventDefault(); e.stopPropagation(); }
    if (ArcGame.paused || this.modalOpen()) return;
    const G = ArcGame, before = G.sel.slice(), h = G.hand[i];
    G.toggleSel(i);
    if (h && h.id) this.holdTip(e, i, h.id, before);
  },

  /* 手機平板看牌的說明(3.18.3,使用者 12/22:「手機模式技能說明不見了」):
     滑鼠的 title 在觸控螢幕上不會出現,3.15.0 又把招式說明那一行藏起來,手機上就完全看不到說明。
     現在按住一張牌 0.42 秒 → 牌上面跳出說明(名字、類別、屬性、效果全文),放開就收;
     按住只是看,不算選(把剛剛那一下的選取還原)。手指滑開 18px 以上就不跳。 */
  holdTip(e, i, id, before) {
    clearTimeout(this._tipT);
    this.hideTip();
    if (!e || e.pointerId == null || typeof addEventListener !== 'function') return;
    const pid = e.pointerId, x0 = e.clientX, y0 = e.clientY;
    const off = () => {
      removeEventListener('pointerup', end, true);
      removeEventListener('pointercancel', end, true);
      removeEventListener('pointermove', move, true);
    };
    const end = ev => { if (ev.pointerId !== pid) return; clearTimeout(this._tipT); this.hideTip(); off(); };
    const move = ev => { if (ev.pointerId === pid && Math.hypot(ev.clientX - x0, ev.clientY - y0) > 18) clearTimeout(this._tipT); };
    addEventListener('pointerup', end, true);
    addEventListener('pointercancel', end, true);
    addEventListener('pointermove', move, true);
    this._tipT = setTimeout(() => {
      const G = ArcGame, h = G.hand[i];
      if (!this.root || !h || h.id !== id || this.modalOpen()) return;
      G.sel = before.filter(k => G.hand[k] && G.hand[k].id);
      this.refreshHand();
      this.showTip(i, id);
    }, 420);
  },

  cardTipHtml(id) {
    const G = ArcGame, r = G.card(id);
    if (!r) return '';
    const cat = G.S.cats[r.cat];
    const el = r.elem && ARC_ELEM_ZH[r.elem] ? `<b class="arc-card-el e-${r.elem}">${ARC_ELEM_ZH[r.elem]}</b>` : '';
    return `<div class="arc-cardtip-head"><span class="arc-cardtip-glyph">${r.glyph}</span><strong>${escapeHtml(r.zh)}</strong>
        ${cat ? `<span class="arc-cardtip-cat" style="--cat:${this.catColor(cat)}">${escapeHtml(cat.name)}</span>` : ''}${el}</div>
      <p>${escapeHtml(r.text)}</p>`;
  },

  showTip(i, id) {
    const tip = this.$('arcCardTip'), card = this.root && this.root.querySelector(`#arcHand .arc-card[data-i="${i}"]`);
    if (!tip || !card) return;
    tip.innerHTML = this.cardTipHtml(id);
    tip.hidden = false;
    const R = this.root.getBoundingClientRect(), c = card.getBoundingClientRect();
    const w = tip.offsetWidth || 260;
    const cx = c.left + c.width / 2 - R.left;
    tip.style.left = Math.max(8, Math.min(R.width - w - 8, cx - w / 2)) + 'px';
    tip.style.bottom = Math.max(8, R.bottom - c.top + 10) + 'px';
    if (tip.style.setProperty) tip.style.setProperty('--ax', Math.max(14, Math.min(w - 14, cx - parseFloat(tip.style.left))) + 'px');
  },

  hideTip() {
    const tip = this.root && this.$('arcCardTip');
    if (tip) tip.hidden = true;
  },

  refreshHand() {
    const G = ArcGame;
    if (!this.root) return;
    const touch = this.isTouch(), kb = !touch, n = G.hand.length;
    this.root.classList.toggle('is-touch', touch);
    /* 手機平板:手牌在大圓鈕左邊排一排(3.16.4,使用者選的),牌寬要看張數才知道擺不擺得下(CSS --fn) */
    if (touch && this.root.style && this.root.style.setProperty) this.root.style.setProperty('--fn', n);
    const fit = this.hintOn() ? this.comboFits() : null;
    this.$('arcHand').innerHTML = G.hand.map((h, i) => {
      if (!h.id) return `<div class="arc-card is-empty" data-i="${i}"><i class="arc-card-refill"></i></div>`;
      const r = G.card(h.id);
      /* 手機平板用 pointerdown 選牌(3.16.3):iPhone 另一根手指按著搖桿時不會送 click,
         而且 click 要等手指放開才來,中間手牌一補牌(整排重畫)就丟了。鍵盤動作照舊用 click。 */
      const tap = touch ? `onpointerdown="ArcUI.tapCard(event, ${i})"` : `onclick="ArcGame.toggleSel(${i})"`;
      return `<button class="arc-card ${this.cardArt(h.id) ? 'has-art' : ''} ${G.sel.includes(i) ? 'is-sel' : ''} ${fit && fit.has(i) ? 'is-fit' : ''}" data-i="${i}"
                ${tap} title="${escapeHtml(G.S.cats[r.cat].name + ':' + r.text)}">
          ${kb ? `<kbd>${i + 1}</kbd>` : ''}${this.cardHtml(h.id)}
        </button>`;
    }).join('') + this.peekHtml();
    const rc = G.recipe();
    const box = this.$('arcRecipe');
    if (!G.sel.length) {
      box.innerHTML = touch ? '<span class="arc-recipe-hint">點牌選取,選 2~3 張可以組合 · 按住牌看說明</span>'
        : '<span class="arc-recipe-hint">按數字鍵或用滑鼠點牌,選 2~3 張可以組合(Esc 暫停 → 遊戲設定可看組合表)</span>';
    } else {
      const name = rc.def ? (rc.kind === 'single' ? `${rc.def.glyph} ${rc.def.zh}` : rc.def.name) : '';
      box.innerHTML = `
        <span class="arc-recipe-name ${rc.kind === 'combo' && rc.def && rc.def.ult ? 'is-ult' : ''}">${escapeHtml(name || '—')}</span>
        <span class="arc-recipe-text">${escapeHtml(rc.ok ? rc.def.text : rc.why)}</span>
        <button class="arc-cast-btn" ${rc.ok ? '' : 'disabled'} onclick="ArcGame.cast()">
          ${rc.kind === 'combo' && rc.def && rc.def.ult ? '大招!' : '發動'} <kbd>空白鍵</kbd></button>`;
    }
    const isUlt = !!(rc.kind === 'combo' && rc.def && rc.def.ult);
    const big = this.$('arcBigCast');
    if (big) {
      big.classList.toggle('is-ult', isUlt);
      big.classList.toggle('is-off', !!G.sel.length && !rc.ok);
      this.$('arcBigCastLbl').textContent = isUlt ? '大招!' : '放招';
    }
    this.$('arcKeys').textContent = kb
      ? `WASD 移動 · 數字鍵或滑鼠選牌 · 空白鍵發動 · X 取消${G.stat('Free_Reroll') ? ' · R 重洗' : ''} · Esc 暫停(自動瞄準最近的怪)`
      : '左下搖桿走路 · 點牌選取 · 點大圓鈕放招(按住拖曳自己瞄準)';
  },

  /* ---------- 出牌提示 ----------
     學生自己在「遊戲設定」開關,存在 ArcMeta.data.hint(沒設過 = 開)。
     選了一或兩張牌時,手上還能跟它們湊成 2~3 張組合的牌會微微發亮(.is-fit)。
     大招能量不夠也照樣亮 —— 提示的是「能組合」,能不能放由下面的說明列講。 */
  hintOn() { return !(ArcMeta.data && ArcMeta.data.hint === false); },

  comboFits() {
    const G = ArcGame, sel = G.sel, out = new Set();
    if (!sel.length || sel.length >= 3) return out;
    const school = G.opt.school;
    const idOf = i => G.hand[i] && G.hand[i].id;
    const base = sel.map(idOf).filter(Boolean);
    if (base.length !== sel.length) return out;
    const free = G.hand.map((h, i) => i).filter(i => idOf(i) && !sel.includes(i));
    free.forEach(i => {
      if (arcFindCombo(school, base.concat(idOf(i)))) { out.add(i); return; }
      if (base.length === 1 && free.some(k => k !== i && arcFindCombo(school, base.concat(idOf(i), idOf(k))))) out.add(i);
    });
    return out;
  },

  toggleHint() {
    if (!ArcMeta.data) return;
    ArcMeta.data.hint = !this.hintOn();
    ArcMeta.save();
    this.refreshHand();
    if (this._modal === 'settings') this.settings();
  },

  refreshHandTimers() {
    const G = ArcGame;
    if (!this.root) return;
    const d = G.stat('Draw_Delay');
    this.root.querySelectorAll('.arc-card.is-empty').forEach(el => {
      const h = G.hand[Number(el.dataset.i)];
      const i = el.firstElementChild;
      if (h && i) i.style.height = Math.max(0, Math.min(100, (1 - h.t / d) * 100)) + '%';
    });
  },

  /* ---------- 一閃而過的字 ---------- */
  banner(title, sub) {
    const el = this.$('arcBanner');
    if (!el) return;
    el.innerHTML = `<strong>${escapeHtml(title)}</strong>${sub ? `<span>${escapeHtml(sub)}</span>` : ''}`;
    el.classList.remove('is-on');
    void el.offsetWidth;
    el.classList.add('is-on');
  },

  /* 換房間時畫面暗一下 */
  fade() {
    const el = this.$('arcFade');
    if (!el) return;
    el.classList.remove('is-on');
    void el.offsetWidth;
    el.classList.add('is-on');
  },

  /* 右下角的小地圖:去過的房間塗顏色、旁邊還沒去過的只畫外框,現在這一間有白框。
     只有房間變了才重畫 */
  minimap() {
    const el = this.$('arcMap'), G = ArcGame;
    if (!el || !G.mz || !G.maze || typeof ArcMaze === 'undefined') return;
    const m = G.mz, key = [G.maze.seed, m.cur, m.seen.size, m.done.size, m.used.size, G.phase === 'explore'].join(',');
    if (key === this._mapKey) return;
    this._mapKey = key;
    const list = G.mapRooms();
    if (!list.length) { el.innerHTML = ''; return; }
    const xs = list.map(o => o.r.x), ys = list.map(o => o.r.y);
    let x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    /* 至少 5×4 格大小,房間少的時候不會放得太大 */
    while (x1 - x0 < 4) { if (x0 > 0) x0--; if (x1 - x0 < 4) x1++; }
    while (y1 - y0 < 3) { if (y0 > 0) y0--; if (y1 - y0 < 3) y1++; }
    const C = 20, at = r => [(r.x - x0) * C + C / 2, (r.y - y0) * C + C / 2];
    const shown = new Set(list.map(o => o.r.id));
    let svg = '';
    list.forEach(({ r }) => Object.entries(r.links).forEach(([, to]) => {
      if (to < r.id || !shown.has(to)) return;
      const [ax, ay] = at(r), [bx, by] = at(G.maze.rooms[to]);
      svg += `<line x1="${ax}" y1="${ay}" x2="${bx}" y2="${by}" class="mm-link"/>`;
    }));
    const lab = { boss: 'B', portal: '門', shop: '商', event: '事', camp: '營' };
    list.forEach(({ r, known }) => {
      const [cx, cy] = at(r), cur = r.id === m.cur, done = m.done.has(r.id) || m.used.has(r.id);
      /* 商店、事件、營火、傳送門、Boss 房:鄰近就看得到是什麼(門的顏色也會提示) */
      const reveal = known || ['shop', 'event', 'camp', 'portal', 'boss'].includes(r.kind);
      const fill = reveal ? ArcMaze.COLOR[r.kind] : 'transparent';
      svg += `<rect x="${cx - 7}" y="${cy - 7}" width="14" height="14" rx="3" fill="${fill}"
        class="mm-room${known ? '' : ' is-unknown'}${done ? ' is-done' : ''}${cur ? ' is-cur' : ''}"/>`;
      if (reveal && lab[r.kind]) svg += `<text x="${cx}" y="${cy + 3.5}" class="mm-lab">${lab[r.kind]}</text>`;
    });
    const w = (x1 - x0 + 1) * C, h = (y1 - y0 + 1) * C;
    el.innerHTML = `<svg viewBox="-2 -2 ${w + 4} ${h + 4}" role="img" aria-label="小地圖:打完 ${m.done.size} / ${G.WAVES} 間">${svg}</svg>`;
  },

  castName(def, kind) {
    if (kind !== 'combo') return;
    const el = this.$('arcCast');
    el.textContent = def.name;
    el.className = 'arc-castname is-on' + (def.ult ? ' is-ult' : '');
    /* 大招特寫:從畫面中間閃過約 1 秒(assets/arcade/ults/ult-<組合id>.webp) */
    const cut = this.$('arcUltCut');
    if (cut && def.ult && ARC_ULT_ART.includes(def.id)) {
      cut.innerHTML = `<img src="${ART_BASE}arcade/ults/ult-${def.id}.webp" alt="" onerror="this.remove()">`;
      cut.classList.remove('is-on');
      void cut.offsetWidth;
      cut.classList.add('is-on');
    }
    clearTimeout(this._castT);
    this._castT = setTimeout(() => { el.className = 'arc-castname'; }, 1100);
  },

  toast(msg) {
    const el = this.$('arcToast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-on');
    clearTimeout(this._toastT);
    this._toastT = setTimeout(() => el.classList.remove('is-on'), 1800);
  },

  hurtFlash() {
    const v = this.$('arcVig');
    if (!v) return;
    v.classList.remove('is-hurt');
    void v.offsetWidth;
    v.classList.add('is-hurt');
  },

  bulletTime(dur) {
    const v = this.$('arcVig');
    if (!v) return;
    v.classList.add('is-slow');
    clearTimeout(this._btT);
    this._btT = setTimeout(() => v.classList.remove('is-slow'), dur * 1000);
  },

  bossBar(e) {
    const box = this.$('arcBoss');
    if (!box) return;
    if (!e) { box.hidden = true; return; }
    box.hidden = false;
    this.$('arcBossName').textContent = e.def.name + (e.def.phases === 2 ? (e.phase === 2 ? ' · 狂怒' : ' · 第一階段') : '');
    this.$('arcBossFill').style.width = Math.max(0, e.hp / e.maxHp * 100) + '%';
  },

  /* ---------- 傷害數字 ----------
     最多同時 40 個;多的直接丟掉(一大群怪同時被打時,字會蓋住畫面) */
  dmgNum(x, z, v, crit, elem, tag) {
    /* 遺物名字(3.18.3)不受 40 個的上限:怪多、數字滿天飛時以前會被直接丟掉 */
    if (!this.root || (this.nums.length > 40 && tag !== 'relic')) return;
    const el = document.createElement('span');
    el.className = 'arc-num' + (crit ? ' is-crit' : '') + (elem ? ' e-' + elem : '');
    el.textContent = v;
    this.$('arcNums').appendChild(el);
    this.nums.push({ el, x: x + (Math.random() - 0.5) * 0.4, z, t: 0 });
  },

  project(camera, canvas) {
    if (!this.root || !this.nums.length) return;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const v = new THREE.Vector3();
    for (let i = this.nums.length - 1; i >= 0; i--) {
      const n = this.nums[i];
      n.t += 1 / 60;
      /* life / rise:遺物名字(3.18.3)停久一點、飄慢一點,其他照舊 0.8 秒 */
      const life = n.life || 0.8;
      if (n.t > life) { n.el.remove(); this.nums.splice(i, 1); continue; }
      v.set(n.x, (n.y0 || 1.4) + n.t * (n.rise || 1.6), n.z).project(camera);
      n.el.style.transform = `translate(${(v.x + 1) / 2 * w}px, ${(1 - v.y) / 2 * h}px) translate(-50%, -50%)`;
      n.el.style.opacity = n.t < life * 0.75 ? 1 : 1 - (n.t - life * 0.75) / (life * 0.25);
    }
  },

  /* ---------- 停下來的畫面 ---------- */
  modalOpen() { return !!this._modal; },

  openModal(kind, html, wide) {
    const m = this.$('arcModal');
    m.hidden = false;
    m.className = 'arc-modal' + (wide ? ' is-wide' : '') + (kind === 'relic' ? ' is-relic-pick' : '');
    m.dataset.kind = kind;   /* 3.30.0:商店、事件、營火在手機上另外縮(css 用 [data-kind]) */
    m.innerHTML = `<div class="arc-panel">${html}</div>`;
    this._modal = kind;
    this.touchIdle(true);
    ArcGame.sel = [];
    ArcGame.keys = {};
    this.refreshHand();
    const first = m.querySelector('button:not([disabled])');
    if (first) first.focus({ preventScroll: true });
  },

  closeModal() {
    const m = this.$('arcModal');
    if (m) { m.hidden = true; m.innerHTML = ''; }
    this._modal = null;
    this.touchIdle(false);
  },

  /* 視窗開著:手機平板的搖桿、手牌、大圓鈕收起來(CSS .has-modal),推到一半的搖桿與瞄準放掉 */
  touchIdle(on) {
    if (this.root) this.root.classList.toggle('has-modal', !!on);
    if (!on) return;
    clearTimeout(this._tipT);
    this.hideTip();
    ArcGame.joy = null;
    ArcGame._touchAim = null;
    const k = this.$('arcJoyKnob');
    if (k) k.style.transform = '';
    const j = this.$('arcJoy'), b = this.$('arcBigCast');
    if (j) j.classList.remove('is-on');
    if (b) b.classList.remove('is-down', 'is-aim');
  },

  /* 可升級遺物的等級標籤(3.93.1):所有畫面都用這一個,class 是 arc-rlv。
     不要叫 arc-lv —— 那是「特效/音效」低中高滑桿的整塊面板,3.91.0 撞名,等級標籤被撐成跟名字一樣寬的空框。
     kind:'' 一般(等級 II)、'is-up' 這次會升級(I → II)、'is-mini' 貼在小圖示角落(只有數字) */
  relicLv(lv, kind) {
    const n = Math.max(1, Math.min(3, lv || 1)), R = k => 'I'.repeat(k);
    const txt = kind === 'is-mini' ? `<b>${R(n)}</b>` : kind === 'is-up' && n > 1 ? `升級 <b>${R(n - 1)}</b> → <b>${R(n)}</b>` : `等級 <b>${R(n)}</b>`;
    return `<span class="arc-rlv lv-${n}${kind ? ' ' + kind : ''}" aria-label="等級 ${n}">${txt}</span>`;
  },

  relicCard(o, extra) {
    const G = ArcGame, def = ARC_RELICS.find(d => d.id === o.id);
    return `
      <span class="arc-relic-big is-lg r${arcRelicTier(def, o.lv)}">${this.relicIcon(def)}</span>
      <span class="arc-relic-name">${escapeHtml(def.name)}${def.up ? ' <br>' + this.relicLv(o.lv, o.lv > 1 ? 'is-up' : '') : ''}</span>
      <span class="arc-relic-meta">${this.relicMeta(def, o.lv)}</span>
      <span class="arc-relic-text">${escapeHtml(G.relicText(def, o.lv))}</span>
      ${extra || ''}`;
  },

  /* 遺物卡的稀有度外觀(rar-1 銅、rar-2 銀、rar-3 金、rar-4 幻彩):
     方框底色、框線跟著圓形外框一起變。可升級的遺物看這次拿到的等級(III 階可能是幻彩) */
  relicRar(o) {
    const def = ARC_RELICS.find(d => d.id === o.id);
    if (!def) return '';
    return 'is-rar rar-' + arcRelicTier(def, o.lv);
  },

  relicMeta(def, lv) {
    const rar = ARC_RARITY[arcRelicTier(def, lv)];
    return `${def.pool === 'gen' ? '通用' : ((ARC_SCHOOLS.find(x => x.id === def.pool) || {}).name || '') + '專用'} · ${def.up ? '可升級' : '固定'} · ${rar}`;
  },

  /* 每間戰鬥房打完選遺物。旁邊的「我的遺物」按鈕切到持有清單,看完回來三件還在 */
  relicChoice(offers, done, opts) {
    if (!offers.length) { done(null); return; }
    this._relicOffers = offers;
    this._relicOpts = opts || {};
    this._relicDone = (id) => { this._relicOffers = null; this.closeModal(); done(id); };
    this.relicPick();
  },

  relicPick() {
    const offers = this._relicOffers;
    if (!offers) return;
    this.openModal('relic', `
      <div class="arc-relic-head">
        <div class="arc-panel-title">${escapeHtml((this._relicOpts && this._relicOpts.title) || '這一間打完了!選一件遺物(只在這一層有效)')}</div>
        <button class="arc-btn arc-held-btn" onclick="ArcUI.relicHeld()">🎒 我的遺物 ${ArcGame.relics.length} 件</button>
      </div>
      ${ArcGame.canRelicReroll && ArcGame.canRelicReroll() ? `<div class="arc-panel-foot"><button class="arc-btn" onclick="ArcUI.relicReroll()">🔄 再看看(天賦:這一層還能換 ${ArcGame.canRelicReroll()} 次)</button></div>` : ''}
      <div class="arc-choice-row arc-relic-row">
        ${offers.map(o => `<button class="arc-choice ${this.relicRar(o)}" onclick="ArcUI._relicDone('${o.id}')">${this.relicCard(o)}</button>`).join('')}
      </div>`, true);
    /* 鍵盤焦點照舊落在第一件遺物,不是「我的遺物」按鈕 */
    const first = this.$('arcModal').querySelector('.arc-choice');
    if (first) first.focus({ preventScroll: true });
  },

  /* 天賦「再看看」:把這一組遺物換一組新的 */
  relicReroll() {
    if (!this._relicOffers || !ArcGame.canRelicReroll()) return;
    const next = ArcGame.relicReroll(this._relicOffers, (this._relicOpts || {}).pick);
    if (next && next.length) this._relicOffers = next;
    this.relicPick();
  },

  /* 大招要多少能量(天賦「蓄勢」會降低) */
  ultCost() {
    try { return typeof ArcGame !== 'undefined' && ArcGame.base && ArcGame.ultCost ? ArcGame.ultCost() : ARC_ENERGY.ultimate; }
    catch (e) { return ARC_ENERGY.ultimate; }
  },

  relicHeld() {
    if (!this._relicOffers) return;
    this.openModal('relic-held', `
      <div class="arc-panel-title">🎒 我現在的遺物</div>
      <div class="arc-panel-sub">看完按「回去選遺物」,剛剛那 ${this._relicOffers.length} 件還在等你選。</div>
      ${this.heldRelicsHtml()}
      <div class="arc-panel-foot"><button class="arc-btn is-main" onclick="ArcUI.relicPick()">回去選遺物</button></div>`, true);
  },

  heldRelicsHtml() {
    const G = ArcGame;
    if (!G.relics.length) return `<div class="arc-held-empty">還沒有遺物,這次選的就是你的第一件!</div>`;
    return `<div class="arc-held-list">${G.relics.map(R => {
      const def = R.def, lv = R.lv || 1;
      return `<div class="arc-held">
        <span class="arc-relic-big r${arcRelicTier(def, lv)}">${this.relicIcon(def)}</span>
        <div class="arc-held-body">
          <span class="arc-relic-name">${escapeHtml(def.name)}${def.up ? this.relicLv(lv) : ''}</span>
          <span class="arc-relic-meta">${this.relicMeta(def, lv)}</span>
          <span class="arc-relic-text">${escapeHtml(G.relicText(def, lv))}</span>
        </div>
      </div>`;
    }).join('')}</div>`;
  },

  shop(stock, go, type) {
    const G = ArcGame;
    this._shopStock = stock;
    this._shopGo = () => { this.closeModal(); go(); };
    if (type === 'heart') return this.heartShop(stock);
    if (type === 'forge') return this.forgeShop();
    if (type === 'trade') return this.tradeShop();
    if (type === 'bless') return this.blessShop();
    const render = () => {
      const p = G.p, healCost = 40, temper = 80 + G.run.shopBuys * 20;
      this.openModal('shop', `
        ${this.sceneArt('shop', '🛒')}
        <div class="arc-panel-title">地城商人</div>
        <div class="arc-panel-sub">你有 <strong>🪙 ${p.gold}</strong> 金幣。
          ${G.opt.school === 'rune' ? '提醒:盧恩的金幣越多傷害越高,花掉就會變弱一點。' : ''}</div>
        <div class="arc-choice-row">
          ${this._shopStock.map((o, i) => o.sold
            ? `<div class="arc-choice is-sold">已售出</div>`
            : `<button class="arc-choice ${this.relicRar(o)}" ${p.gold < o.price ? 'disabled' : ''} onclick="ArcUI.buy(${i})">
                ${this.relicCard(o, `<span class="arc-price">🪙 ${o.price}</span>`)}</button>`).join('')}
        </div>
        <div class="arc-shop-bottom"><div class="arc-shop-extra">
          <button class="arc-btn" ${p.gold < healCost || p.hp >= G.stat('Max_HP') ? 'disabled' : ''}
                  onclick="ArcUI.buyHeal(${healCost})">❤️ 回復 30% 生命 · 🪙 ${healCost}</button>
          <button class="arc-btn" ${p.gold < temper ? 'disabled' : ''}
                  onclick="ArcUI.buyTemper(${temper})">⚒️ 淬鍊:傷害 +8% · 🪙 ${temper}</button>
        </div>
        <div class="arc-panel-foot"><button class="arc-btn is-main" onclick="ArcUI._shopGo()">離開商店</button></div></div>`, true);
    };
    this._shopRender = render;
    render();
  },

  /* ---------- 41 層起的商店(3.28.0,規劃文件第 5 節) ----------
     紅心商人:用「這一層的最大生命」買遺物(銅 8 / 銀 12 / 金 18 / 幻彩 25),最大生命最少留 40;
     也可以最大生命 −10 換 60 金幣一次。每一層開頭本來就滿血重來,只影響這一層 */
  HEART_COST: [0, 8, 12, 18, 25],
  HEART_MIN: 40,
  heartShop(stock) {
    const G = ArcGame;
    stock.forEach(o => { o.hpCost = this.HEART_COST[arcRelicTier(ARC_RELICS.find(d => d.id === o.id), o.lv)] || 12; });
    this._heartCash = false;
    const render = () => {
      const max = Math.round(G.stat('Max_HP')), can = c => max - c >= this.HEART_MIN;
      this.openModal('shop', `
        ${this.sceneArt('shop-heart', '💗')}
        <div class="arc-panel-title">紅心商人</div>
        <div class="arc-panel-sub">這裡不收金幣,收這一層的最大生命。你現在最大生命 <strong>❤️ ${max}</strong>(最少要留 ${this.HEART_MIN})。</div>
        <div class="arc-choice-row">
          ${this._shopStock.map((o, i) => o.sold
            ? `<div class="arc-choice is-sold">已售出</div>`
            : `<button class="arc-choice ${this.relicRar(o)}" ${can(o.hpCost) ? '' : 'disabled'} onclick="ArcUI.buyHeart(${i})">
                ${this.relicCard(o, `<span class="arc-price">❤️ −${o.hpCost} 最大生命</span>`)}</button>`).join('')}
        </div>
        <div class="arc-shop-bottom"><div class="arc-shop-extra">
          <button class="arc-btn" ${this._heartCash || !can(10) ? 'disabled' : ''} onclick="ArcUI.heartCash()">🪙 最大生命 −10,換 60 金幣</button>
        </div>
        <div class="arc-panel-foot"><button class="arc-btn is-main" onclick="ArcUI._shopGo()">離開商店</button></div></div>`, true);
    };
    this._shopRender = render;
    render();
  },
  payMaxHp(c) {
    const G = ArcGame;
    if (G.stat('Max_HP') - c < this.HEART_MIN) return false;
    G.base.Max_HP -= c;
    G.p.hp = Math.max(1, Math.min(G.p.hp, G.stat('Max_HP')));
    return true;
  },
  buyHeart(i) {
    const G = ArcGame, o = this._shopStock[i];
    if (!o || o.sold || !this.payMaxHp(o.hpCost)) return;
    o.sold = true;
    G.addRelic(o.id);
    this._shopRender();
  },
  heartCash() {
    if (this._heartCash || !this.payMaxHp(10)) return;
    this._heartCash = true;
    ArcGame.p.gold += 60;
    this._shopRender();
  },

  /* 鐵匠鋪:用金幣把手上的可升級遺物升一階(I → II 80、II → III 130,老主顧打折),每一件一次;也有淬鍊 */
  forgeCost(lv) { return Math.round([0, 80, 130][lv] * (1 - ArcGame.stat('T_ShopOff'))); },
  forgeShop() {
    const G = ArcGame;
    this._forged = new Set();
    const render = () => {
      const p = G.p, temper = 80 + G.run.shopBuys * 20;
      const ups = G.relics.filter(R => R.def.up && R.lv < 3);
      this.openModal('shop', `
        ${this.sceneArt('shop-forge', '⚒️')}
        <div class="arc-panel-title">鐵匠鋪</div>
        <div class="arc-panel-sub">你有 <strong>🪙 ${p.gold}</strong> 金幣。可以升級的遺物(I、II 階)在這裡升一階,每一件一次。</div>
        <div class="arc-choice-row">
          ${ups.length ? ups.map(R => {
            const o = { id: R.def.id, lv: R.lv + 1 }, cost = this.forgeCost(R.lv), done = this._forged.has(R.def.id);
            return done ? `<div class="arc-choice is-sold">升好了</div>`
              : `<button class="arc-choice ${this.relicRar(o)}" ${p.gold < cost ? 'disabled' : ''} onclick="ArcUI.forgeUp('${R.def.id}')">
                  ${this.relicCard(o, `<span class="arc-price">🪙 ${cost}</span>`)}</button>`;
          }).join('') : '<div class="arc-panel-sub">身上沒有能升級的遺物(可升級的遺物拿到 III 階就滿了)。</div>'}
        </div>
        <div class="arc-shop-bottom"><div class="arc-shop-extra">
          <button class="arc-btn" ${p.gold < temper ? 'disabled' : ''}
                  onclick="ArcUI.buyTemper(${temper})">⚒️ 淬鍊:傷害 +8% · 🪙 ${temper}</button>
        </div>
        <div class="arc-panel-foot"><button class="arc-btn is-main" onclick="ArcUI._shopGo()">離開鐵匠鋪</button></div></div>`, true);
    };
    this._shopRender = render;
    render();
  },
  forgeUp(id) {
    const G = ArcGame, R = G.relics.find(x => x.def.id === id);
    if (!R || !R.def.up || R.lv >= 3 || this._forged.has(id)) return;
    const cost = this.forgeCost(R.lv);
    if (G.p.gold < cost) return;
    G.p.gold -= cost;
    this._forged.add(id);
    G.addRelic(id);
    this._shopRender();
  },

  /* 以物易物攤(61 層起):交出一件遺物,從 3 件「同等級以上」的遺物挑一件,整間店只能換一次 */
  tradeShop() {
    const G = ArcGame;
    this._traded = false; this._tradeFrom = null; this._tradeOffer = null;
    const render = () => {
      const tier = R => arcRelicTier(R.def, R.lv);
      let body;
      if (this._traded) body = '<div class="arc-panel-sub">交換好了。攤主把你的遺物收進了箱子。</div>';
      else if (this._tradeOffer) body = `<div class="arc-panel-sub">選一件帶走:</div><div class="arc-choice-row">${this._tradeOffer.map((o, i) =>
        `<button class="arc-choice ${this.relicRar(o)}" onclick="ArcUI.tradePick(${i})">${this.relicCard(o, '')}</button>`).join('')}</div>`;
      else body = G.relics.length ? `<div class="arc-panel-sub">先選一件要交出去的遺物:</div><div class="arc-choice-row">${G.relics.map(R => {
        const o = { id: R.def.id, lv: R.lv };
        return `<button class="arc-choice ${this.relicRar(o)}" onclick="ArcUI.tradeGive('${R.def.id}')">${this.relicCard(o, `<span class="arc-price">換 ${['', '銅', '銀', '金', '幻彩'][tier(R)] || ''} 以上</span>`)}</button>`;
      }).join('')}</div>` : '<div class="arc-panel-sub">你身上還沒有遺物可以換。</div>';
      this.openModal('shop', `
        ${this.sceneArt('shop-trade', '🔄')}
        <div class="arc-panel-title">以物易物攤</div>
        <div class="arc-panel-sub">這裡不收金幣:拿一件遺物來,換一件同等級或更好的。只能換一次。</div>
        ${body}
        <div class="arc-panel-foot"><button class="arc-btn is-main" onclick="ArcUI._shopGo()">離開</button></div>`, true);
    };
    this._shopRender = render;
    render();
  },
  tradeGive(id) {
    const G = ArcGame, R = G.relics.find(x => x.def.id === id);
    if (!R || this._traded || this._tradeOffer) return;
    const t = arcRelicTier(R.def, R.lv);
    let offer = G.relicOffer(3, null, { minTier: t }).filter(o => o.id !== id);
    if (!offer.length) offer = G.relicOffer(3).filter(o => o.id !== id);
    if (!offer.length) return;
    this._tradeFrom = id; this._tradeOffer = offer;
    this._shopRender();
  },
  tradePick(i) {
    const G = ArcGame, o = this._tradeOffer && this._tradeOffer[i];
    if (!o || this._traded) return;
    G.removeRelic(this._tradeFrom);
    G.addRelic(o.id);
    if (G.run) G.run.trades = (G.run.trades || 0) + 1;   // 成就「以物易物」
    this._traded = true; this._tradeOffer = null;
    this._shopRender();
  },

  /* 祝福攤(61 層起):用金幣買這一層的祝福,每一種一次 */
  BLESS: [
    { id: 'swift', icon: '💨', name: '疾風', text: '這一層移動速度 +15%', cost: 60, go: G => { G.fmod.stat = G.fmod.stat || {}; G.fmod.stat.Move_Speed = (G.fmod.stat.Move_Speed || 0) + 0.75; } },
    { id: 'guard', icon: '🛡️', name: '守護', text: '這一層每進一間戰鬥房,先拿 30 護盾', cost: 70, go: G => { G.fmod.stat = G.fmod.stat || {}; G.fmod.stat.Room_Shield = (G.fmod.stat.Room_Shield || 0) + 30; } },
    { id: 'keen', icon: '🎯', name: '銳眼', text: '這一層爆擊率 +8%', cost: 90, go: G => { G.fmod.stat = G.fmod.stat || {}; G.fmod.stat.Crit_Rate = (G.fmod.stat.Crit_Rate || 0) + 0.08; } }
  ],
  blessShop() {
    const G = ArcGame;
    this._blessed = new Set();
    const render = () => {
      const p = G.p;
      this.openModal('shop', `
        ${this.sceneArt('shop-bless', '⛲')}
        <div class="arc-panel-title">祝福攤</div>
        <div class="arc-panel-sub">你有 <strong>🪙 ${p.gold}</strong> 金幣。投幾枚金幣,換這一層的祝福(每一種一次)。</div>
        <div class="arc-choice-row">
          ${this.BLESS.map(b => this._blessed.has(b.id) ? `<div class="arc-choice is-sold">${b.icon} ${b.name}:已祝福</div>`
            : `<button class="arc-choice" ${p.gold < b.cost ? 'disabled' : ''} onclick="ArcUI.buyBless('${b.id}')">
                <div class="arc-relic-name">${b.icon} ${b.name}</div><div class="arc-relic-text">${b.text}</div><span class="arc-price">🪙 ${b.cost}</span></button>`).join('')}
        </div>
        <div class="arc-panel-foot"><button class="arc-btn is-main" onclick="ArcUI._shopGo()">離開祝福攤</button></div>`, true);
    };
    this._shopRender = render;
    render();
  },
  buyBless(id) {
    const G = ArcGame, b = this.BLESS.find(x => x.id === id);
    if (!b || this._blessed.has(id) || G.p.gold < b.cost) return;
    G.p.gold -= b.cost;
    this._blessed.add(id);
    b.go(G);
    this._shopRender();
  },

  buy(i) {
    const G = ArcGame, o = this._shopStock[i];
    if (!o || o.sold || G.p.gold < o.price) return;
    G.p.gold -= o.price;
    o.sold = true;
    G.addRelic(o.id);
    this._shopRender();
  },
  buyHeal(cost) {
    const G = ArcGame;
    if (G.p.gold < cost) return;
    G.p.gold -= cost;
    G.heal(Math.round(G.stat('Max_HP') * 0.3));
    this._shopRender();
  },
  buyTemper(cost) {
    const G = ArcGame;
    if (G.p.gold < cost) return;
    G.p.gold -= cost;
    G.p.extraAtk += 0.08;
    G.run.shopBuys++;
    this._shopRender();
  },

  event(ev, go) {
    const G = ArcGame;
    /* 有的事件每次打開內容不一樣(會說話的書的題目、許願水晶列出手上的遺物) */
    if (ev && ev.prep) ev = ev.prep(G);
    this._ev = ev;
    this._evGo = () => { this.closeModal(); go(); };
    this.openModal('event', `
      ${this.sceneArt('event-' + ev.id, ev.icon)}
      <div class="arc-scene-body">
      <div class="arc-panel-title">${escapeHtml(ev.title)}</div>
      <div class="arc-panel-sub">${escapeHtml(ev.text)}</div>
      <div class="arc-event-choices">
        ${ev.choices.map((c, i) => `<button class="arc-btn ${i === 0 ? 'is-main' : ''}"
            ${c.need && !c.need(G) ? 'disabled' : ''} onclick="ArcUI.pickEvent(${i})">${escapeHtml(c.label)}</button>`).join('')}
      </div></div>`);
  },

  pickEvent(i) {
    const msg = this._ev.choices[i].go(ArcGame);
    this.refresh();
    this.openModal('event', `
      ${this.sceneArt('event-' + this._ev.id, this._ev.icon)}
      <div class="arc-scene-body">
      <div class="arc-panel-title">${escapeHtml(this._ev.title)}</div>
      <div class="arc-panel-sub">${escapeHtml(msg)}</div>
      <div class="arc-panel-foot"><button class="arc-btn is-main" onclick="ArcUI._evGo()">繼續探索</button></div></div>`);
  },

  camp(go) {
    const G = ArcGame;
    this._campGo = k => {
      if (k === 'heal') G.heal(Math.round(G.stat('Max_HP') * 0.35));
      if (k === 'hp') { G.base.Max_HP += 6; G.heal(6); }
      this.closeModal();
      go();
    };
    this.openModal('camp', `
      ${this.sceneArt('camp', '🔥')}
      <div class="arc-scene-body">
      <div class="arc-panel-title">守護營火</div>
      <div class="arc-panel-sub">溫暖的火光讓守護神獸放鬆下來。要做什麼?</div>
      <div class="arc-event-choices">
        <button class="arc-btn is-main" onclick="ArcUI._campGo('heal')">休息:回復 35% 生命</button>
        <button class="arc-btn" onclick="ArcUI._campGo('hp')">鍛鍊:最大生命 +6</button>
      </div></div>`);
  },

  /* ---------- 暫停 ----------
     暫停放四件事:繼續遊戲、遊戲設定、先離開(下次接著打)、離開並結算(3.14.0)。
     操作方式、組合表、聲音、出牌提示都收在「遊戲設定」裡。
     Esc:組合表(從設定打開的)→ 設定 → 暫停 → 回到戰鬥 */
  togglePause() {
    const G = ArcGame;
    if (this._modal === 'relic-held') { this.relicPick(); return; }  /* Esc = 回去選遺物 */
    if (this._modal === 'result') { ArcSettle.skip(); return; }      /* Esc = 跳過結算動畫 */
    if (this._modal && !['pause', 'settings', 'recipes', 'settle', 'controls'].includes(this._modal)) return;
    if (this._modal === 'settings' || this._modal === 'settle') { this.pauseMenu(); return; }
    if (this._modal === 'controls') { this.settings(); return; }
    if (this._modal === 'recipes' && this._recipesFrom === 'settings') { this.settings(); return; }
    if (this._modal) { this.closeModal(); G.paused = false; return; }
    this.pauseMenu();
  },

  pauseMenu() {
    ArcGame.paused = true;
    this.openModal('pause', `
      <div class="arc-panel-title">暫停</div>
      <div class="arc-event-choices">
        <button class="arc-btn is-main" onclick="ArcUI.resume()">繼續遊戲</button>
        <button class="arc-btn" onclick="ArcUI.settings()">遊戲設定</button>
        <button class="arc-btn" onclick="ArcUI.quit()">先離開(下次從這一間接著打)</button>
        <button class="arc-btn is-danger" onclick="ArcUI.askSettle()">離開並結算(這一層重新開始,可以換流派)</button>
      </div>`);
  },

  /* 現在結算拿得到多少星塵(和 ArcMeta.settleFloor 同一條算式) */
  settleDust(quit) {
    const G = ArcGame, done = G.mz ? G.mz.done.size : 0;
    const d = ArcMeta.failDust ? ArcMeta.failDust(done, G.floor, quit) : 0;
    return { done, dust: Math.round(d * (G.opt.guardian ? ARC_GUARDIAN_BONUS : 1)) };
  },

  /* 離開並結算:先確認一次(按錯就回不去了) */
  askSettle() {
    ArcGame.paused = true;
    const v = this.settleDust(true);
    this.openModal('settle', `
      <div class="arc-panel-title">離開並結算?</div>
      <div class="arc-panel-sub">這一層會結束,下次<strong>從第 1 間重新開始</strong>;回到大廳就能換流派。<br>
        已經打完 ${v.done} 間,結算可以拿到 <strong>✦ ${v.dust}</strong> 星塵。</div>
      <div class="arc-panel-foot">
        <button class="arc-btn" onclick="ArcUI.pauseMenu()">返回</button>
        <button class="arc-btn is-danger" onclick="ArcUI.settleNow()">確定結算</button>
      </div>`);
  },

  settleNow() {
    this.closeModal();
    ArcGame.paused = false;
    ArcGame.settleFail({ quit: true });
  },

  /* 第一次倒下(這一段):再站起來,或乾脆結算 */
  fallen(seg, done) {
    const v = this.settleDust(true);
    const where = seg === 'b'
      ? '會回到這一層的<strong>存檔點(第 5 間打完)</strong>,從第 6 間接著打。'
      : '會回到這一層的<strong>起點</strong>,從第 1 間重新打。';
    const range = seg === 'b' ? '第 6~10 間' : '第 1~5 間';
    this.openModal('fallen', `
      <div class="arc-panel-title">守護神獸倒下了</div>
      <div class="arc-panel-sub">${where}<br>${range}<strong>再倒下一次就會直接結算</strong>。</div>
      <div class="arc-panel-foot">
        <button class="arc-btn" onclick="ArcUI.closeModal(); ArcGame.settleFail({ quit: true })">離開並結算(✦ ${v.dust})</button>
        <button class="arc-btn is-main" id="arcRespawnBtn" onclick="ArcGame.respawn()">再站起來</button>
      </div>`);
    /* 預設焦點放在「再站起來」:按 Enter / 空白鍵不會一不小心就結算掉 */
    const b = document.getElementById('arcRespawnBtn');
    if (b) b.focus({ preventScroll: true });
  },

  resume() {
    this.closeModal();
    ArcGame.paused = false;
  },

  settings() {
    const G = ArcGame;
    G.paused = true;
    const hint = this.hintOn();
    const sound = typeof ArcAudio !== 'undefined' && ArcAudio.pauseBtnHtml() ? ArcAudio.on() : null;
    const tog = (on, click, label) => `<button class="arc-toggle" aria-pressed="${on}" aria-label="${label}" onclick="${click}">
        <span class="arc-toggle-knob" aria-hidden="true"></span>${on ? '開' : '關'}</button>`;
    this.openModal('settings', `
      <div class="arc-panel-title">遊戲設定</div>
      ${typeof ArcLevels === 'undefined' ? '' : ArcLevels.panelHtml()}
      <div class="arc-set">
        <div class="arc-set-row">
          <span class="arc-set-label">操作方式<small>${escapeHtml((ARC_CONTROLS.find(c => c.id === G.opt.control) || ARC_CONTROLS[0]).short)}</small></span>
          <span class="arc-set-ctl">${ARC_CONTROLS.map(c => `<button class="arc-seg" aria-pressed="${c.id === G.opt.control}"
            onclick="ArcUI.switchControl('${c.id}')">${escapeHtml(c.name)}</button>`).join('')}</span>
        </div>
        <div class="arc-set-row">
          <span class="arc-set-label">操作說明<small>看圖:走路、選牌、放招、畫面上每個東西是什麼</small></span>
          <span class="arc-set-ctl"><button class="arc-seg" onclick="ArcUI.showControls()">打開</button></span>
        </div>
        <div class="arc-set-row">
          <span class="arc-set-label">出牌提示<small>選一張牌時,能一起組合的牌會微微發亮</small></span>
          <span class="arc-set-ctl">${tog(hint, 'ArcUI.toggleHint()', '出牌提示')}</span>
        </div>
        ${typeof ArcAim === 'undefined' ? '' : `<div class="arc-set-row">
          <span class="arc-set-label">施放範圍<small>選好技能時,地上用灰色標出方向與範圍</small></span>
          <span class="arc-set-ctl">${tog(ArcAim.on(), 'ArcAim.toggle()', '施放範圍')}</span>
        </div>`}
        ${sound === null ? '' : `<div class="arc-set-row">
          <span class="arc-set-label">聲音<small>在教室裡記得戴耳機</small></span>
          <span class="arc-set-ctl">${tog(sound, 'ArcAudio.toggle(); ArcUI.settings()', '聲音')}</span>
        </div>`}
        <div class="arc-set-row">
          <span class="arc-set-label">組合表<small>每一種組合要哪幾張牌</small></span>
          <span class="arc-set-ctl"><button class="arc-seg" onclick="ArcUI.showRecipes('settings')">打開</button></span>
        </div>
      </div>
      <div class="arc-panel-foot"><button class="arc-btn is-main" onclick="ArcUI.pauseMenu()">返回</button></div>`);
  },

  /* 遊戲設定 → 操作說明:和備戰「操作」頁同一份圖(ArcLobby.ctrlGuideHtml),Esc 回設定 */
  showControls() {
    if (this._modal !== 'settings' || typeof ArcLobby === 'undefined') return;
    ArcGame.paused = true;
    this.openModal('controls', `
      <div class="arc-panel-title">操作說明</div>
      <div class="arc-ctrl">${ArcLobby.ctrlGuideHtml(ArcGame.opt.control)}</div>
      <div class="arc-panel-foot"><button class="arc-btn is-main" onclick="ArcUI.settings()">回到設定</button></div>`, true);
  },

  /* 在設定裡換操作方式:留在設定畫面,看得到換成哪一種。記在這台裝置上(ArcMeta.setCtrl) */
  switchControl(k) {
    const G = ArcGame;
    const c = ARC_CONTROLS.find(x => x.id === k) || ARC_CONTROLS.find(x => x.id !== G.opt.control);
    G.opt.control = c.id;
    ArcMeta.setCtrl(c.id);
    G.p.moveTarget = null;
    G.joy = null;
    G._touchAim = null;
    this.refreshHand();
    if (this._modal === 'settings') { this.settings(); return; }
    this.closeModal();
    G.paused = false;
    this.toast(`換成${c.name}:${c.short}`);
  },

  /* 先離開:存在這一間的開頭,下次接著打;不結算 */
  quit() {
    this.closeModal();
    ArcGame.paused = false;
    ArcGame.leave();
    ArcLobby.exit();
  },

  /* 一層的最開頭:選這一層要用的流派 */
  schoolPick(owned, cur, done) {
    this._pickDone = id => { this.closeModal(); done(id); };
    const list = ARC_SCHOOLS.filter(s => owned.includes(s.id));
    this.openModal('school', `
      <div class="arc-panel-title">第 ${ArcGame.floor} 層 · 這一層用哪個流派?</div>
      <div class="arc-panel-sub">只有現在能換;這一層的 10 間戰鬥房都用同一派。遺物會跟著流派掉落。</div>
      <div class="arc-choice-row">
        ${list.map(s => `<button class="arc-choice ${s.id === cur ? 'is-cur' : ''}" onclick="ArcUI._pickDone('${s.id}')">
            <span class="arc-relic-big">${this.schoolIcon(s)}</span>
            <span class="arc-relic-name">${escapeHtml(s.name)}${s.id === cur ? ' <small>(上一次用的)</small>' : ''}</span>
            <span class="arc-relic-text">${escapeHtml(s.blurb)}</span></button>`).join('')}
      </div>
      <div class="arc-panel-foot"><button class="arc-btn" onclick="ArcLobby.exit()">先回遊戲大廳</button></div>`, true);
  },

  /* from = 'settings':從遊戲設定打開的,關掉回設定;否則(右上角 📖)回到戰鬥 */
  showRecipes(from) {
    const G = ArcGame;
    if (this._modal && this._modal !== 'pause' && this._modal !== 'settings') return;
    this._recipesFrom = from === 'settings' ? 'settings' : null;
    G.paused = true;
    const S = G.S, school = G.opt.school;
    const byCat = this.combosByCat(school).filter(g => g.combos.length).map(g => `<section class="arc-rec-cat">
        <div class="arc-rec-head" style="--cat:${this.catColor(g.def)}">${escapeHtml(g.def.name)}</div>
        ${g.combos.map(c => this.comboRowHtml(school, c)).join('')}
      </section>`).join('');
    this.openModal('recipes', `
      <div class="arc-panel-title">📖 ${S.title}</div>
      <div class="arc-panel-sub">${S.hint}3 張的大招要 ${this.ultCost()} 能量,會讓時間變慢。</div>
      <div class="arc-recipes">${byCat}</div>
      <div class="arc-panel-foot">${this._recipesFrom
        ? '<button class="arc-btn is-main" onclick="ArcUI.settings()">回到設定</button>'
        : '<button class="arc-btn is-main" onclick="ArcUI.resume()">回到戰鬥</button>'}</div>`, true);
  },

  /* ---------- 結算 ----------
     通關:遺物換成星塵,前往下一層;失敗(第二次倒下 / 離開並結算):照打完的房間數給部分星塵,
     這一層從頭開始,回大廳可以換流派(3.14.0) */
  /* 結算:3.18.0 起是路線動畫 + 數據牆 + 評價章(js/arcade/05d-settle.js) */
  floorResult(run, res, back) {
    return ArcSettle.show(run, res, back);
  },

  /* ---------- 開場動畫 ----------
     第一次進遊戲一定要看完(不給跳過),之後大廳有「重看」。
     已經是守護神獸的學生,故事換成「牠本來就是這個樣子」。 */
  intro(info, done) {
    const name = escapeHtml(info.petName || '守護獸');
    const slides = info.guardian ? [
      { t: '學園的地下室,傳來低沉的震動……', s: 'dark' },
      { t: '一道裂縫打開了。黑霧魔物從地底湧了出來。', s: 'rift' },
      { t: `${name} 早就是守護神獸了。牠站到你的前面,一步也不退。`, s: 'pet' },
      { t: '「交給我。」牠說,「把符文借給我 —— 我們一起把裂縫封起來。」', s: 'rune' },
      { t: '秘儀地城,開門。', s: 'gate' }
    ] : [
      { t: '學園的地下室,傳來低沉的震動……', s: 'dark' },
      { t: '一道裂縫打開了。黑霧魔物從地底湧了出來。', s: 'rift' },
      { t: `${name} 還沒長大,但牠擋在你前面,全身發出光。`, s: 'pet' },
      { t: '為了保護你,牠暫時解放了「守護神獸」的力量。', s: 'transform' },
      { t: '變身撐不了多久。趁現在,用符文把裂縫封起來!', s: 'gate' }
    ];
    let r = document.getElementById('arcIntro');
    if (r) r.remove();
    r = document.createElement('div');
    r.id = 'arcIntro';
    r.className = 'arc-intro';
    document.body.appendChild(r);
    let i = 0;
    const show = () => {
      const sl = slides[i];
      const img = sl.s === 'pet' ? info.nowSrc : (sl.s === 'transform' || sl.s === 'gate' || sl.s === 'rune') ? info.guardSrc : '';
      /* 背景插畫:assets/arcade/intro/intro-<s>.webp;有圖就不再疊程式畫的裂縫與符文圈 */
      const art = ARC_INTRO_ART ? `${ART_BASE}arcade/intro/intro-${sl.s}.webp` : '';
      r.innerHTML = `
        <div class="arc-intro-scene s-${sl.s} ${art ? 'has-art' : ''}">
          ${art ? `<img src="${art}" alt="" class="arc-intro-bg">` : ''}
          ${img ? `<img src="${escapeHtml(img)}" alt="" class="arc-intro-pet">` : ''}
          ${!art && sl.s === 'rift' ? '<div class="arc-intro-rift"></div>' : ''}
          ${!art && (sl.s === 'rune' || sl.s === 'gate') ? `<div class="arc-intro-runes">${ARC_RUNES.slice(0, 12).map(x => `<span>${x.glyph}</span>`).join('')}</div>` : ''}
        </div>
        <p class="arc-intro-text">${sl.t}</p>
        <div class="arc-intro-foot">
          <span class="arc-intro-dots">${slides.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</span>
          <button class="arc-btn is-main" id="arcIntroNext">${i < slides.length - 1 ? '繼續' : '出發!'}</button>
        </div>`;
      const b = r.querySelector('#arcIntroNext');
      b.focus({ preventScroll: true });
      b.onclick = () => {
        i++;
        if (i >= slides.length) { r.remove(); done(); } else show();
      };
    };
    show();
  }
};
