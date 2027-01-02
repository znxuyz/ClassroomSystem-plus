/* ============================================
   遊戲大廳 · 戰鬥第二層的畫面(12/15)
   ────────────────────────────────────────────
   規則在 03b-combat.js;這一支只負責「看得到」:
     · 怪頭上的小標籤:詞綴、韌性條、護盾、蓄力條、弱點、狀態圖示
     · 左上角的流派狀態列(干支連擊、易經爻、占星熱度、塔羅保底)
     · 牌上的屬性、塔羅段數、煉金疊層、干支下一個五行發亮
     · 選流派的畫面與 Boss 血條上的流派相性
   圖示先用 emoji 加屬性色;之後如果有畫好的 32×32 圖,換 ARC_STATUS_ICON / ARC_DOT 的 icon 就好。
============================================ */

(function wrapUI() {
  const U = ArcUI;
  const pct = (a, b) => Math.max(0, Math.min(100, Math.round(a / b * 50) * 2));
  const elChip = (el, cls) => `<b class="arc-el e-${el}${cls ? ' ' + cls : ''}">${ARC_ELEM_ZH[el] || ''}</b>`;

  const mount = U.mount;
  U.mount = function () {
    const stage = mount.apply(this, arguments);
    const nums = this.$('arcNums');
    const tags = document.createElement('div');
    tags.className = 'arc-tags';
    tags.id = 'arcTags';
    nums.parentNode.insertBefore(tags, nums);
    const sc = document.createElement('div');
    sc.className = 'arc-school';
    sc.id = 'arcSchool';
    sc.hidden = true;
    this.$('arcBuffs').after(sc);
    ArcCombat.tags = new Map();
    return stage;
  };

  /* 傷害數字:弱點大一點、抗性灰色、擊破與資訊字樣 */
  const dmgNum = U.dmgNum;
  U.dmgNum = function (x, z, v, crit, elem, tag) {
    const n0 = this.nums ? this.nums.length : 0;
    dmgNum.apply(this, arguments);
    if (!tag || !this.nums || this.nums.length === n0) return;
    const el = this.nums[this.nums.length - 1].el;
    el.classList.add('is-' + tag);
    if (tag === 'resist') el.textContent = '抗 ' + v;
    if (tag === 'shield') el.textContent = '盾';
    /* 遺物名字(3.18.3):圖示 + 名字放在一塊有底色的小牌子上,停 1.6 秒、飄慢一點,
       位置比傷害數字高,才不會混在一堆數字裡看不到 */
    if (tag === 'relic') {
      const n = this.nums[this.nums.length - 1];
      n.life = 1.6; n.rise = 0.55; n.y0 = 2.1;
      if (this._relicCallIco) el.innerHTML = `<i class="arc-num-ico">${this._relicCallIco}</i><b>${escapeHtml(String(v).replace(/^✦\s*/, ''))}</b>`;
      if (this._relicCallTier) el.classList.add('r' + this._relicCallTier);
    }
  };

  /* ---------- 遺物發動提示(12/18) ----------
     G.relicFired(id) 叫到這裡:HUD 上那件遺物的圖示亮一下,角色頭上飄遺物名字。
     同一件遺物:圖示最快 0.5 秒閃一次,名字最快 3 秒飄一次(全部加起來 0.6 秒一個);
     一直在加成的被動(quiet)只閃圖示 */
  U.relicPing = function (G, id, quiet) {
    if (!this.root || !G || !G.p) return;
    let R = G.relics.find(x => x.def.id === id);
    /* 已經熔進合成遺物的素材(3.95.0):畫面上只有合成那一件,閃它、飄它的名字 */
    if (R && R.in) { id = R.in; R = G.ownedRelic(id); }
    if (!R) return;
    const st = this._relicPing || (this._relicPing = {});
    const s = st[id] || (st[id] = { flash: -9, text: -9 });
    const now = G.time;
    if (now < s.flash) { s.flash = -9; s.text = -9; }
    const tier = arcRelicTier(R.def, R.lv);
    const vfx = typeof ArcVfx !== 'undefined' ? ArcVfx : null;
    let burst = false;
    if (now - s.flash >= 0.5) {
      s.flash = now;
      const el = this.root.querySelector(`#arcRelics [data-relic="${id}"]`);
      if (el) {
        el.classList.remove('is-fired');
        void el.offsetWidth;
        el.classList.add('is-fired');
        clearTimeout(el._firedT);
        el._firedT = setTimeout(() => el.classList.remove('is-fired'), 850);
      }
    }
    /* 名字:同一件 3 秒一次、全部遺物加起來 0.6 秒一次,其他時候只閃圖示 */
    if (now < (this._relicTextAt || 0)) this._relicTextAt = 0;
    if (!quiet && now - s.text >= 3 && now - (this._relicTextAt || -9) >= 0.6) {
      s.text = now;
      this._relicTextAt = now;
      /* 同時好幾件發動:往上錯開,字才不會疊在一起 */
      const k = (this.nums || []).filter(n => n.el.classList.contains('is-relic')).length;
      const n0 = this.nums ? this.nums.length : 0;
      this._relicCallIco = this.relicIcon ? this.relicIcon(R.def) : R.def.icon;
      this._relicCallTier = tier;
      this.dmgNum(G.p.x, G.p.z - 0.55 * k, '✦ ' + R.def.name, false, null, 'relic');
      this._relicCallIco = null; this._relicCallTier = null;
      if (this.nums && this.nums.length > n0) this.nums[this.nums.length - 1].x = G.p.x;
      /* 主角腳下的遺物光環(04e2-vfx-kit.js 最後,3.18.3) */
      burst = true;
      if (vfx && vfx.relicBurst) { try { vfx.relicBurst(tier); } catch (e) { /* 特效出錯不影響遊戲 */ } }
    }
    /* 不飄字的那幾次(不是 quiet 的):主角身上冒幾顆小光點,知道「又發動了」 */
    if (!burst && !quiet && s.flash === now && vfx && vfx.relicSpark) { try { vfx.relicSpark(tier); } catch (e) { /* 同上 */ } }
  };

  /* ---------- 怪頭上的標籤 ---------- */
  U.tagHtml = function (G, e) {
    const out = [];
    const big = e.elite || e.boss;
    if (e.affix && e.affix.length) {
      out.push(`<div class="arc-tag-aff">${e.affix.map(k => `<span title="${escapeHtml(ARC_AFFIXES[k].text)}">${ARC_AFFIXES[k].name}</span>`).join('')}${e.reflOn > G.time ? '<span class="is-hot">反射中</span>' : ''}</div>`);
    }
    const T = e.tough;
    if (T) {
      const left = T.broken ? Math.max(0, Math.ceil(T.broken - G.time)) : 0;
      out.push(`<div class="arc-tag-bar is-tough${T.broken ? ' is-broken' : ''}"><i style="width:${T.broken ? 100 - pct(T.broken - G.time, ARC_TOUGH.refill) : pct(T.v, T.max)}%"></i>${T.broken ? `<em>擊破 ${left}</em>` : ''}</div>`);
    }
    if (e.shield > 0) out.push(`<div class="arc-tag-bar is-shield"><i style="width:${pct(e.shield, e.shieldMax)}%"></i></div>`);
    /* 易經(12/18):這隻怪身上的卦象 —— 陽爻、陰爻各 3 格,下面一條倒數 */
    const hx = e.hex && G.time < e.hex.until ? e.hex : null;
    if (hx && (hx.yang || hx.yin)) {
      const slot = (k, c, ch) => [0, 1, 2].map(i => `<span class="arc-yao ${i < k ? 'on' : ''} ${c}">${ch}</span>`).join('');
      out.push(`<div class="arc-tag-hex">${slot(hx.yang, 'is-yang', '⚊')}${slot(hx.yin, 'is-yin', '⚋')}</div>` +
        `<div class="arc-tag-bar is-hex"><i style="width:${pct(hx.until - G.time, ARC_HEX_TIME)}%"></i></div>`);
    }
    let ch = null;
    if (e.slam) ch = 1 - e.slam.t / e.slam.max;
    else if (e.boss && e.act && e._actT0 && e.act.run && e.act.run.length === 0) ch = 1 - e.act.t / e._actT0;
    if (ch != null) out.push(`<div class="arc-tag-bar is-charge"><i style="width:${pct(ch, 1)}%"></i><em>蓄力</em></div>`);
    const row = [];
    (e.weak || []).forEach(el => row.push(elChip(el)));
    if (big) (e.resist || []).forEach(el => row.push(`<b class="arc-el is-res">抗${ARC_ELEM_ZH[el]}</b>`));
    Object.keys(e.dot || {}).forEach(tp => row.push(`<span class="arc-st" title="${ARC_DOT[tp].name}">${ARC_DOT[tp].icon}<sub>${e.dot[tp].n}</sub></span>`));
    Object.keys(ARC_STATUS_ICON).forEach(k => {
      const s = e.st[k];
      if (s && s.t > 0) row.push(`<span class="arc-st">${ARC_STATUS_ICON[k]}</span>`);
    });
    if (e.ccImm > G.time) row.push('<span class="arc-st is-imm">🛡免疫</span>');
    else if (e.ccRes > 0.01 && (e.boss || e.ccRes > e.ccBase)) row.push(`<span class="arc-st">🛡<sub>${Math.round(e.ccRes * 100)}%</sub></span>`);
    if (row.length) out.push(`<div class="arc-tag-row">${row.join('')}</div>`);
    return out.join('');
  };

  U.projectTags = function (camera, canvas) {
    const box = this.$('arcTags');
    const G = ArcGame;
    if (!box || !G.enemies) return;
    const tags = ArcCombat.tags;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const v = new THREE.Vector3();
    const live = new Set();
    G.enemies.forEach(e => {
      if (e.spawn > 0 || e.hp <= 0) return;
      live.add(e);
      let t = tags.get(e);
      if (!t) {
        t = { el: document.createElement('div'), html: '' };
        t.el.className = 'arc-tag' + (e.boss ? ' is-boss' : e.elite ? ' is-elite' : '');
        box.appendChild(t.el);
        tags.set(e, t);
      }
      const html = this.tagHtml(G, e);
      if (html !== t.html) { t.html = html; t.el.innerHTML = html; t.el.hidden = !html; }
      if (!html) return;
      v.set(e.x, 1.1 + e.r * 1.7, e.z).project(camera);
      if (v.z > 1) { t.el.hidden = true; return; }
      t.el.style.transform = `translate(${(v.x + 1) / 2 * w}px, ${(1 - v.y) / 2 * h}px) translate(-50%, -100%)`;
    });
    tags.forEach((t, e) => { if (!live.has(e)) { t.el.remove(); tags.delete(e); } });
  };

  const project = U.project;
  U.project = function (camera, canvas) {
    project.apply(this, arguments);
    if (this.root) this.projectTags(camera, canvas);
  };

  /* ---------- 左上角的流派狀態 ---------- */
  U.refreshSchool = function () {
    const box = this.$('arcSchool');
    const G = ArcGame, C = ArcCombat;
    if (!box || !G.p) return;
    const sc = G.opt.school;
    let html = '';
    if (sc === 'ganzhi') {
      const alive = G._gzUntil != null && G.time <= G._gzUntil;
      const chain = alive ? (G._gzChain || 0) : 0;
      const next = alive && G._gzLast ? ARC_WUXING_NEXT[G._gzLast] : null;
      const k = G.ownedRelic && G.ownedRelic('gzWheel') ? 9 : 8;   // 3.95.0:3.70.0 改成每段 +8% / +9%,這裡一直還寫 4 / 5
      html = `<span class="arc-school-k">連擊 <strong>${chain}</strong>${chain ? ` <small>傷害 +${Math.min(25, chain) * k}%</small>` : ''}</span>
        ${next ? `<span class="arc-school-next">下一個 <b class="arc-wx wx-${next}">${ARC_GANZHI_CATS[next].name}</b></span>` : '<span class="arc-school-next">先出任一張</span>'}
        ${alive ? `<i class="arc-school-time" style="width:${pct(G._gzUntil - G.time, 4)}%"></i>` : ''}`;
    } else if (sc === 'iching') {
      /* 12/18:卦象記在每隻怪頭上;這裡顯示最近被加爻的那一隻 */
      const f = C.hexFocus, hx = f && f.hp > 0 && f.hex && G.time < f.hex.until ? f.hex : null;
      const y = hx ? hx.yang : 0, n = hx ? hx.yin : 0;
      const many = [...C.hexed].filter(e => e.hp > 0 && e.hex && G.time < e.hex.until).length;
      const slots = (k, c, ch) => [0, 1, 2].map(i => `<span class="arc-yao ${i < k ? 'on' : ''} ${c}">${ch}</span>`).join('');
      html = `<span class="arc-school-k">卦象</span>${slots(y, 'is-yang', '⚊')}${slots(n, 'is-yin', '⚋')}
        ${hx ? `<small>剛打的那隻 · ${Math.ceil(hx.until - G.time)} 秒後爆${many > 1 ? ` · 共 ${many} 隻有卦` : ''}</small><i class="arc-school-time" style="width:${pct(hx.until - G.time, ARC_HEX_TIME)}%"></i>` : '<small>打中怪就在牠身上記爻</small>'}`;
    } else if (sc === 'astro') {
      const lock = G.time < C.heatLock;
      const h = Math.round(C.heat);
      html = `<span class="arc-school-k">熱度 <strong>${lock ? '冷卻' : h}</strong></span>
        <span class="arc-heat ${lock ? 'is-lock' : ''}"><i style="width:${lock ? pct(C.heatLock - G.time, 3) : h}%"></i><em style="left:40%"></em><em style="left:70%"></em></span>
        <small>${h >= 100 ? '超新星' : h >= 70 ? `追加 ${G.ownedRelic('zodiacDisk') ? 4 : 2} 道` : h >= 40 ? '追加 1 道' : '40 起追加'}</small>`;
    } else if (sc === 'tarot') {
      const need = C.tarotNeed(G);
      html = `<span class="arc-school-k">保底</span>${Array.from({ length: need }, (_, i) => `<span class="arc-dot ${i < C.tarotLow ? 'on' : ''}"></span>`).join('')}
        <small>${C.tarotLow >= need ? '下一招最多段' : `連續 ${need} 次最少段 → 下一招最多段`}</small>`;
    }
    box.hidden = !html;
    if (html !== box._html) { box._html = html; box.innerHTML = html; }
    this.gzHint();
  };

  /* ---------- 干支:選牌時的相生接續提示(3.95.0) ----------
     選好能放的招,說明列多一塊小標籤:這一招放出去是相生、同屬還是接不上,連擊幾段 → 幾段,下一招該接什麼。
     判定和真的出牌同一份(gzPreview → arcGzJudge),只看不改。時間一直在走,refreshSchool 每 0.1 秒叫一次更新。 */
  const wxChip = k => `<b class="arc-wx wx-${k}">${ARC_WUXING_ZH[k]}</b>`;
  U.gzHintHtml = function () {
    const G = ArcGame;
    if (!G.opt || G.opt.school !== 'ganzhi' || !G.sel || !G.sel.length) return '';
    const rc = G.recipe(), J = gzPreview(G, rc);
    if (!J) return '';
    const was = J.prev || J.kind === 'kept' || G._gzUntil != null && G.time <= G._gzUntil ? G._gzChain || 0 : 0;
    const next = `下一招接 ${wxChip(ARC_WUXING_NEXT[J.last])}`;
    const chain = J.chain === was ? `連擊 ${was} 不變` : `連擊 ${was} → ${J.chain}`;
    const head = J.kind === 'flow' ? (J.wild ? '✓ 四庫土,怎麼接都行' : `✓ 相生 ${wxChip(J.prev)}生${wxChip(J.last)}`)
      : J.kind === 'same' ? '同五行' : J.kind === 'save' ? '相剋玉環保住連擊' : J.kind === 'kept' ? '五行歸元,接著算'
      : J.kind === 'start' ? '第一招' : `✕ 接不上(要 ${wxChip(J.need)})`;
    return `<span class="arc-gzhint is-${J.kind}"><span>${head}</span>${J.kind === 'start' ? '' : `<span>${chain}</span>`}<span>${next}</span></span>`;
  };
  U.gzHint = function () {
    const box = this.root && this.$('arcRecipe');
    if (!box || !box.querySelector) return;
    const html = ArcGame.opt && ArcGame.opt.school === 'ganzhi' ? this.gzHintHtml() : '';
    if (box._gz === html && (!html || box.querySelector('.arc-gzhint'))) return;
    box._gz = html;
    const old = box.querySelector('.arc-gzhint');
    if (old && old.remove) old.remove();
    if (html) box.insertAdjacentHTML('afterbegin', html);
  };
  /* 選了 1~2 張時,手上哪幾張湊成組合技之後接得上相生(湊兩張、三張都算) */
  U.gzFits = function () {
    const G = ArcGame, sel = G.sel || [], out = new Set(), idOf = i => G.hand[i] && G.hand[i].id;
    if (!sel.length || sel.length >= 3) return out;
    const base = sel.map(idOf).filter(Boolean);
    if (base.length !== sel.length) return out;
    const good = ids => { const d = arcFindCombo('ganzhi', ids), J = d && gzPreview(G, { kind: 'combo', def: d }); return !!(J && J.flow); };
    const free = G.hand.map((h, i) => i).filter(i => idOf(i) && !sel.includes(i));
    free.forEach(i => {
      if (good(base.concat(idOf(i)))) out.add(i);
      else if (base.length === 1 && free.some(k => k !== i && good(base.concat(idOf(i), idOf(k))))) out.add(i);
    });
    return out;
  };

  const refresh = U.refresh;
  U.refresh = function () {
    refresh.apply(this, arguments);
    if (this.root && ArcGame.p) this.refreshSchool();
  };

  /* ---------- 牌 ---------- */
  U.cardMech = function (G, r) {
    const sc = G.opt.school;
    if (sc === 'tarot') { const s = ARC_TAROT_SEG[r.id] || [1, 3]; return `${s[0]}–${s[1]} 段`; }
    if (sc === 'alchemy') {
      const t = ARC_ALC_STACK[r.id];
      if (!t) return '';
      if (t.mult) return '層數 ×1.5';
      return Object.keys(t).map(tp => `${ARC_DOT[tp].icon}${t[tp][0]}`).join(' ');
    }
    return '';
  };

  const cardHtml = U.cardHtml;
  U.cardHtml = function (id) {
    const G = ArcGame, r = G.card(id);
    let html = cardHtml.apply(this, arguments);
    if (!r) return html;
    const el = r.id === 'perthro' ? '<b class="arc-card-el is-rand">隨</b>'
      : (r.elem && ARC_ELEM_ZH[r.elem] ? `<b class="arc-card-el e-${r.elem}">${ARC_ELEM_ZH[r.elem]}</b>` : '');
    const m = this.cardMech(G, r);
    return html + el + (m ? `<span class="arc-card-mech">${m}</span>` : '');
  };

  /* 干支:手上「下一個五行」與四庫土的牌發亮 */
  const refreshHand = U.refreshHand;
  U.refreshHand = function () {
    refreshHand.apply(this, arguments);
    const G = ArcGame;
    if (!this.root || G.opt.school !== 'ganzhi') return;
    const alive = G._gzUntil != null && G.time <= G._gzUntil;
    const next = alive && G._gzLast ? ARC_WUXING_NEXT[G._gzLast] : null;
    this.gzHint();
    if (!next) return;
    const link = this.hintOn() ? this.gzFits() : new Set();
    this.$('arcHand').querySelectorAll('.arc-card[data-i]').forEach(b => {
      const h = G.hand[+b.dataset.i];
      const r = h && h.id && G.card(h.id);
      if (!r) return;
      if (link.has(+b.dataset.i)) { b.classList.add('is-link'); b.insertAdjacentHTML('beforeend', '<span class="arc-card-link" title="湊成組合技就接得上相生">生</span>'); }
      if (r.cat === next || GZ_WILD.includes(r.id)) b.classList.add('is-next');
      else if (r.cat === G._gzLast) b.classList.add('is-keep');
    });
  };

  /* ---------- 流派相性 ---------- */
  U.affinityLine = function (a, id) {
    if (!a) return '';
    if ((a.weaks || [a.weak]).includes(id)) return `<span class="arc-aff is-good">打${escapeHtml(a.name)} +30%</span>`;
    if ((a.resists || [a.resist]).includes(id)) return `<span class="arc-aff is-bad">打${escapeHtml(a.name)} -15%</span>`;
    return '';
  };

  const schoolPick = U.schoolPick;
  U.schoolPick = function (owned, cur, done) {
    schoolPick.apply(this, arguments);
    const a = arcBossAffinity(ArcGame.floor);
    if (!a) return;
    const list = ARC_SCHOOLS.filter(s => owned.includes(s.id));
    const m = this.$('arcModal');
    const sub = m.querySelector('.arc-panel-sub');
    if (sub) sub.insertAdjacentHTML('beforeend', `<br>這一層最後有 <strong>${escapeHtml(a.name)}</strong>:怕${escapeHtml(a.weaks.map(arcSchoolName).join('、'))}(+30%)${a.resists.length ? `,抗${escapeHtml(a.resists.map(arcSchoolName).join('、'))}(-15%)` : ''}${a.type === 'chaostrue' ? '(這是第一階段開場的相性,之後每 20 秒輪換一次,血條下面會顯示)' : ''}。`);
    m.querySelectorAll('.arc-choice').forEach((b, i) => {
      const s = list[i];
      const line = s && this.affinityLine(a, s.id);
      if (line) b.insertAdjacentHTML('beforeend', line);
    });
  };

  /* 3.72.0 第 100 層:血條下面常駐一行「怕哪兩派、抗哪兩派」,換之前 3 秒多一段「待會換成…」(03b-combat.js affTick) */
  U.bossAffLine = function (e) {
    const box = this.$('arcBoss');
    if (!box) return;
    let el = this.$('arcBossAff');
    const on = !!(e && e.def && e.def.schoolCycle && e.affStep != null && typeof arcFinalAff === 'function');
    if (!on) { if (el) el.hidden = true; return; }
    if (!el) { el = document.createElement('div'); el.id = 'arcBossAff'; el.className = 'arc-boss-aff'; box.appendChild(el); }
    el.hidden = false;
    const ic = id => { const s = ARC_SCHOOLS.find(x => x.id === id); return escapeHtml((s ? s.icon + ' ' : '') + arcSchoolName(id)); };
    const me = ArcGame.opt && ArcGame.opt.school;
    const chip = (id, cls) => `<b class="${cls}${id === me ? ' is-me' : ''}">${ic(id)}</b>`;
    const cur = arcFinalAff(e.affStep);
    let h = `<span class="is-good">怕</span>${cur.weaks.map(x => chip(x, 'is-good')).join('')}<span class="is-bad">抗</span>${cur.resists.map(x => chip(x, 'is-bad')).join('')}`;
    if (e.affWarn) {
      const nx = arcFinalAff(e.affStep + 1);
      h += `<em class="arc-boss-aff-next">待會換:怕${escapeHtml(nx.weaks.map(arcSchoolName).join('、'))} · 抗${escapeHtml(nx.resists.map(arcSchoolName).join('、'))}</em>`;
    }
    if (el._h !== h) { el._h = h; el.innerHTML = h; }
  };

  const bossBar = U.bossBar;
  U.bossBar = function (e) {
    bossBar.apply(this, arguments);
    this.bossAffLine(e);
    if (!e || !e.schoolK || e.schoolK === 1) return;
    const n = this.$('arcBossName');
    if (n) n.textContent += e.schoolK > 1 ? ' · 怕你的流派 +30%' : ' · 抗你的流派 -15%';
  };
})();
