/* ============================================
   地下城 · 結算動畫(3.18.0,使用者 12/21 從四個預覽裡選了「A+C」)
   ────────────────────────────────────────────
   上:一條路線,左邊起點、1~10 間、第 5 間存檔點、最右邊是 Boss(或精英大波)。
       守護神獸從起點一間一間走到這一次打到的房間;經過的房間亮起來,
       在那一間拿的遺物從路線掉到它下面(出發前拿的掉在起點下面)。
   下左:造成 / 承受 / 回復+護盾三條長條,和一面數據牆(擊敗、平均傷害、最高一擊…)。
   下右:評價章(D~SSS,3.20.0 六項滿分 120,ArcRunStats.grade)與每一項的分數。數據牆下面:Boss 擊敗時間、解鎖券與成就。
   數字來自 ArcRunStats(08d-run-stats.js)記的 run.st。

   演出照遊戲畫面規範 6.2:能跳過(「跳過」鈕、點畫面、Esc),跳過或關掉時停掉所有計時;
   prefers-reduced-motion 直接到結果。
============================================ */

const ArcSettle = {
  _tok: 0,
  _fast: false,

  /* 介面圖示:24 格、1.6 線寬、圓端點(和 js/10c-icons.js 同規格) */
  ICON: {
    house: '<path d="M4 11l8-7 8 7M6 10v10h12V10M10 20v-5h4v5"/>',
    flag: '<path d="M6 21V4M6 4h11l-2 4 2 4H6"/>',
    clock: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',
    skull: '<path d="M12 3a7 7 0 0 0-7 7c0 2.6 1.4 4.2 3 5v3h8v-3c1.6-.8 3-2.4 3-5a7 7 0 0 0-7-7z"/><circle cx="9.5" cy="10.5" r="1.4"/><circle cx="14.5" cy="10.5" r="1.4"/><path d="M11 18v3M13 18v3"/>',
    crown: '<path d="M4 18l1.5-10 4.5 4 2-6 2 6 4.5-4L20 18z"/><path d="M4 21h16"/>',
    card: '<rect x="6" y="3" width="12" height="18" rx="2"/><path d="M9 8h6M9 12h4"/>',
    combo: '<rect x="4" y="5" width="10" height="14" rx="2"/><path d="M10 3h8a2 2 0 0 1 2 2v12"/>',
    bolt: '<path d="M13 2L5 14h6l-1 8 8-12h-6z"/>',
    coin: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4.5"/>',
    star: '<path d="M12 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2z"/>',
    ticket: '<path d="M4 8a2 2 0 0 0 0 4v4h16v-4a2 2 0 0 0 0-4V4H4z"/><path d="M14 4v12"/>',
    trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 20h8"/>'
  },
  svg(k) {
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${this.ICON[k] || ''}</svg>`;
  },

  /* 第 i 個點(0 = 起點,10 = 第 10 間)在路線上的位置 % */
  nx(i) { return 2 + i * 9.6; },
  fmt(n) { return Math.round(n || 0).toLocaleString('en-US'); },
  /* 成就一個一格;兩個以上合成一格,手機上結算才放得下(3.42.3) */
  achChips(got) {
    if (!got.length) return [];
    if (got.length === 1) { const a = got[0]; return [`<div class="arc-st-chip">${this.svg('trophy')}<div><b>解鎖成就:${escapeHtml(a.name)}</b><small>+${a.dust} 星塵 · 到左邊的「成就」看全部</small></div></div>`]; }
    const dust = got.reduce((t, a) => t + (a.dust || 0), 0);
    return [`<div class="arc-st-chip">${this.svg('trophy')}<div><b>解鎖 ${got.length} 個成就:${got.map(a => escapeHtml(a.name)).join('、')}</b><small>+${dust} 星塵 · 到左邊的「成就」看全部</small></div></div>`];
  },
  mmss(s) {
    s = Math.round(s || 0);
    const h = Math.floor(s / 3600), mm = Math.floor(s / 60) % 60, ss = String(s % 60).padStart(2, '0');
    return h ? `${h}:${String(mm).padStart(2, '0')}:${ss}` : `${mm}:${ss}`;
  },

  /* 準備畫面要的資料(純函式,測試也用) */
  model(run, res) {
    const G = ArcGame, st = ArcRunStats.of(run);
    const ok = !!run.cleared;
    const reached = ok ? 10 : Math.max(0, Math.min(10, run.wavesDone || 0));
    const kind = G.floorKind ? G.floorKind(run.floor) : 'normal';
    const bossType = (G.bossType ? G.bossType(run.floor) : { mini: 'knight', boss: 'treant', gate: 'warden' }[kind]) || null;
    const school = run.school || (G.opt && G.opt.school);
    /* 每一件拿到的遺物(可升級的每升一次也算一次);舊存檔沒有 picks,就用現在身上的(不知道是哪一間) */
    let picks = (st.picks || []).map(p => Object.assign({}, p, { def: ARC_RELICS.find(d => d.id === p.id) })).filter(p => p.def);
    const mine = (G.relics || []).filter(R => !R.in);
    const strip = !picks.length && mine.length > 0;
    if (strip) picks = mine.map(R => ({ id: R.def.id, lv: R.lv, room: 0, def: R.def }));
    const secs = st.play > 0 ? Math.round(st.play) : (run.secs || 0);
    const falls = G.falls ? (G.falls.a || 0) + (G.falls.b || 0) : 0;
    /* 3.20.0 以前的存檔沒有 hpLost / light:扣血用承受傷害代替、輕傷房間用無傷房間代替 */
    const old = !(st.hpLost > 0 || st.light > 0 || st.maxHp > 0);
    const g = ArcRunStats.grade({
      rooms: reached, cleared: ok, floor: run.floor, secs, falls,
      maxHp: st.maxHp || (G.stat ? G.stat('Max_HP') : 100), hpLost: old ? st.taken : st.hpLost,
      light: old ? (run.cleanWaves || 0) : st.light,
      casts: st.casts, combos: st.combos, ults: run.ults || 0, elite: st.elite,
      bossFloor: !!bossType, boss: st.boss });
    return {
      ok, quit: !!run.quit, floor: run.floor, reached, kind, bossType, school, st, picks, strip, grade: g,
      bossName: bossType && ARC_BOSSES[bossType] ? ARC_BOSSES[bossType].name : '',
      avg: st.cards ? Math.round(st.dmg / st.cards) : 0,
      bestName: ArcRunStats.hitName(st.bestKey, school),
      /* 時間用真的在玩的秒數(st.play);舊存檔沒有才用開始到現在(會把關掉分頁的時間也算進去) */
      ults: run.ults || 0, secs, res: res || { dust: 0, got: [] }
    };
  },

  html(m) {
    const S = m.st, U = ArcUI, I = k => this.svg(k);
    const sch = (typeof ARC_SCHOOLS !== 'undefined' ? ARC_SCHOOLS : []).find(s => s.id === m.school);
    const info = typeof ArcLobby !== 'undefined' && ArcLobby.petInfo ? (ArcLobby.petInfo() || {}) : {};
    const petSrc = info.guardSrc || info.nowSrc || '';
    /* 3.42.3:第 100 層通關是整座塔的結局(以前跟一般樓層一樣,直接「前往第 101 層」)。
       之後的樓層照舊往下(區域從沉沒水殿循環、怪照樣變強),畫面上叫「無盡之塔」 */
    const finale = m.ok && m.floor === 100;   // 3.42.3 第 100 層結局:金色標題列,按鈕進入無盡之塔
    const title = finale ? '第 100 層通關!抵達起源之光' : m.ok ? `第 ${m.floor} 層通關!` : m.quit ? `第 ${m.floor} 層 · 已結算` : `第 ${m.floor} 層 · 守護神獸力竭了`;
    const sub = finale ? '整座塔走完了!再往下是無盡之塔,怪物會一直變強。'
      : m.ok ? '這一層的遺物化成了星塵。下一層重新收集,也可以換流派。'
             : `下次從第 ${m.floor} 層的第 1 間重新開始,回大廳就能換流派。`;
    /* 路線 */
    let nodes = '';
    for (let i = 0; i <= 10; i++) {
      const cls = i === 0 ? 'is-home is-lit' : i === 10 ? 'is-end' : i === 5 ? 'is-cp' : '';
      const end = i === 10 ? (m.bossType ? U.iconImg(`${ART_BASE}arcade/monsters/mon-${m.bossType}.webp`, '👹') : `<span class="arc-st-elite">${I('crown')}</span>`) : '';
      nodes += `<div class="arc-st-node ${cls}" data-i="${i}" style="left:${this.nx(i)}%">
        ${i === 0 ? I('house') : '<span class="arc-st-dot"></span>'}
        ${i === 5 ? `<span class="arc-st-tag">${I('flag')}存檔點</span>` : ''}${end}
        ${i > 0 ? `<span class="arc-st-num">${i}</span>` : ''}</div>`;
    }
    /* 遺物:掉在拿到的那一間下面(3.30.0,使用者 12/23 回報同一間兩件疊在一起):
       同一間好幾件不再壓著疊。路線夠寬(手機橫拿、平板、電腦)兩件並排、多的往下一排;
       路線窄(手機直拿)一件一列往下排。--pc / --pr 是並排時的欄、列,--cr 是窄的時候第幾列,CSS 用容器查詢選一種 */
    const cnt = {};
    m.picks.forEach(p => { cnt[p.room] = (cnt[p.room] || 0) + 1; });
    const seen = {};
    const relics = m.picks.map((p, k) => {
      const n = seen[p.room] = (seen[p.room] || 0) + 1, c = cnt[p.room], i = n - 1;
      const row = Math.floor(i / 2), lastOdd = c % 2 === 1 && i === c - 1;
      /* 並排:兩欄在點的左右各半格(單數的最後一件放中間) */
      const pc = c < 2 || lastOdd ? 0 : (i % 2) - 0.5;
      const tier = arcRelicTier(p.def, p.lv);
      const name = p.def.name + (p.def.up ? ' ' + 'I'.repeat(Math.max(1, p.lv || 1)) : '');
      return `<span class="arc-st-relic arc-relic-big r${tier}${c > 1 ? ' is-multi' : ''}" data-k="${k}" data-room="${p.room}"
        style="${m.strip ? '' : `--x:${this.nx(p.room)}%;--pc:${pc};--pr:${row};--cr:${i}`}" title="${escapeHtml(name)}(${ARC_RARITY[tier]})">${U.relicIcon(p.def)}${p.def.up ? U.relicLv(p.lv, 'is-mini') : ''}</span>`;
    }).join('');
    const most = Math.max(1, ...Object.values(cnt));
    const multi = Object.values(cnt).some(c => c > 1);
    /* 標籤一行放不下就省略(… ),完整的字在 title 裡 */
    const stat = (k, ic, c, label, v, big, tip) =>
      `<div class="arc-st-stat${big ? ' is-big' : ''}" data-k="${k}" data-v="${v}" style="--c:${c}"><span class="arc-st-ic">${I(ic)}</span><div><b>0</b><span title="${escapeHtml(tip || '')}">${label}</span></div></div>`;
    const bar = (k, label, v, c, w) =>
      `<div class="arc-st-bar" data-k="${k}" data-v="${v}" data-w="${w}"><span><span class="arc-st-bl" title="${escapeHtml(label)}">${label}</span><b>0</b></span><i><em style="--c:${c}"></em></i></div>`;
    const mx = Math.max(1, S.dmg);
    const pct = v => Math.min(100, v / mx * 100).toFixed(1);
    const res = m.res;
    const chips = [
      m.bossType && m.ok && S.boss ? `<div class="arc-st-chip">${U.iconImg(`${ART_BASE}arcade/monsters/mon-${m.bossType}.webp`, '👹')}<div><b>${escapeHtml(m.bossName)} ${this.mmss(S.boss)}</b><small>Boss 擊敗時間</small></div></div>` : '',
      res.ticket ? `<div class="arc-st-chip">${I('ticket')}<div><b>得到一張流派解鎖券!</b><small>回大廳就能開啟新的流派</small></div></div>` : '',
      m.ok && res.relicDust ? `<div class="arc-st-chip">${I('star')}<div><b>遺物換來 ${res.relicDust} 星塵</b><small>已經算進右上角的星塵</small></div></div>` : '',
      ...this.achChips(res.got || [])
    ].filter(Boolean);
    const chipCls = chips.length >= 3 ? ' is-many' : '';   // 3 格以上手機直拿兩格一排
    const g = m.grade;
    return `
      <button class="arc-btn arc-st-skip" type="button" onclick="ArcSettle.skip()">跳過</button>
      <div class="arc-st-head ${m.ok ? '' : 'is-fail'}${finale ? ' is-finale' : ''}">
        ${sch ? `<span class="arc-st-school">${U.schoolIcon(sch)}</span>` : ''}
        <div><div class="arc-st-title">${title}</div><div class="arc-st-sub">${sub}</div></div>
        <div class="arc-st-dust">${I('star')}<b data-v="${res.dust || 0}">0</b><small>星塵${ArcGame.opt && ArcGame.opt.guardian ? '(守護神獸 ×1.2)' : ''}</small></div>
      </div>
      <div class="arc-st-route">
      <div class="arc-st-roomlbl">${m.ok ? '打到第' : '打完'}<b>0</b>間 / 10 · 用了 ${this.mmss(m.secs)}</div>
      <div class="arc-st-track">
        <div class="arc-st-rail"><i></i></div>
        ${nodes}
        <div class="arc-st-walker" style="left:${this.nx(0)}%">${petSrc ? `<img src="${escapeHtml(petSrc)}" alt="守護神獸" onerror="this.remove()">` : ''}</div>
      </div>
      <div class="arc-st-under ${m.strip ? 'is-strip' : ''}" style="--rows:${m.strip ? 1 : most};--prows:${m.strip || !multi ? 0 : Math.ceil(most / 2)}">${relics || '<span class="arc-st-none">這一層沒有拿到遺物</span>'}</div>
      </div>
      <div class="arc-st-cols">
        <div class="arc-st-box">
          <div class="arc-st-bars">
            ${bar('dmg', '造成傷害', S.dmg, 'linear-gradient(90deg,#7fe0f0,#b48cff)', pct(S.dmg))}
            ${bar('taken', '承受傷害', S.taken, 'var(--arc-hp)', pct(S.taken * 40))}
            ${bar('heal', `回復 ${this.fmt(S.heal)} + 護盾 ${this.fmt(S.shield)}`, S.heal + S.shield, 'var(--arc-shield)', pct((S.heal + S.shield) * 40))}
          </div>
          <div class="arc-st-grid is-big">
            ${stat('mob', 'skull', 'var(--arc-muted)', '擊敗小怪', S.mob, 1)}
            ${stat('elite', 'crown', '#ff9cf0', '擊敗精英', S.elite, 1)}
            ${stat('avg', 'card', 'var(--arc-energy)', '每張牌平均傷害', m.avg, 1)}
            ${stat('best', 'bolt', 'var(--arc-ult)', m.bestName ? `最高一擊 · ${escapeHtml(m.bestName)}` : '最高一擊', S.best, 1, m.bestName)}
          </div>
          <div class="arc-st-grid">
            ${stat('casts', 'card', 'var(--arc-muted)', '出牌次數', S.casts)}
            ${stat('combos', 'combo', 'var(--arc-energy)', '組合技', S.combos)}
            ${stat('ults', 'star', 'var(--arc-ult)', '大招', m.ults)}
            ${stat('gold', 'coin', 'var(--arc-gold)', '撿到金幣', S.gold)}
          </div>
          ${chips.length ? `<div class="arc-st-chips${chipCls}">${chips.join('')}</div>` : ''}
        </div>
        <div class="arc-st-box arc-st-side">
          <div class="arc-st-grade g-${g.g}">${g.g}</div>
          <div class="arc-st-gl">這一層的評價 · <b>0</b> / ${g.max || 100} 分</div>
          <div class="arc-st-parts">${g.parts.map(p => `<div><span>${p.name}</span><span><b>${p.v}</b> / ${p.max}</span></div>`).join('')}</div>
        </div>
      </div>
      <div class="arc-panel-foot arc-st-foot">
        <button class="arc-btn" onclick="ArcSettle.stop();ArcLobby.exit()">回遊戲大廳</button>
        ${m.ok ? `<button class="arc-btn is-main" onclick="ArcSettle.stop();ArcGame.nextFloor()">${finale ? '進入無盡之塔(第 101 層)' : `前往第 ${m.floor + 1} 層`}</button>`
               : `<button class="arc-btn is-main" onclick="ArcSettle.stop();ArcLobby.again()">重新開始第 ${m.floor} 層</button>`}
      </div>`;
  },

  show(run, res) {
    const m = this.model(run, res);
    ArcUI.openModal('result', this.html(m), true);
    const modal = ArcUI.$('arcModal');
    modal.classList.add('is-settle');
    const p = modal.querySelector('.arc-panel');
    p.classList.add('arc-settle');
    p.addEventListener('pointerdown', e => { if (!e.target.closest('button')) this.skip(); });
    this._tok++;
    this._fast = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.play(m, p, this._tok).catch(() => {});
    return m;
  },

  skip() { this._fast = true; },
  stop() { this._tok++; },
  sfx(n) { if (typeof ArcAudio !== 'undefined' && ArcAudio.sfx) ArcAudio.sfx(n); },
  alive(tok) { return tok === this._tok && ArcUI._modal === 'result'; },

  wait(ms, tok) {
    return new Promise((res, rej) => {
      if (this._fast) return res();
      const t0 = performance.now();
      const tick = () => {
        if (!this.alive(tok)) return rej('stop');
        if (this._fast || performance.now() - t0 >= ms) return res();
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  },
  /* 數字從 0 跑到 v;跳過時直接到 */
  count(el, v, ms, tok, f) {
    f = f || (n => this.fmt(n));
    if (!el) return Promise.resolve();
    if (this._fast) { el.textContent = f(v); return Promise.resolve(); }
    const t0 = performance.now();
    return new Promise(res => {
      const step = () => {
        if (!this.alive(tok)) return res();
        const k = this._fast ? 1 : Math.min(1, (performance.now() - t0) / ms);
        el.textContent = f(v * (1 - (1 - k) ** 3));
        k < 1 ? requestAnimationFrame(step) : res();
      };
      step();
    });
  },

  async play(m, p, tok) {
    const $ = s => p.querySelector(s), nx = i => this.nx(i);
    const w = $('.arc-st-walker'), fill = $('.arc-st-rail i'), roomN = $('.arc-st-roomlbl b');
    const fillTo = x => { fill.style.width = (x - nx(0)) / (nx(10) - nx(0)) * 100 + '%'; };
    const drop = room => p.querySelectorAll(`.arc-st-relic[data-room="${room}"]`).forEach(r => {
      r.classList.add('is-in');
      this.sfx('relicAppear');
    });
    await this.wait(250, tok);
    drop(0);
    if (m.strip) p.querySelectorAll('.arc-st-relic').forEach(r => r.classList.add('is-in'));
    /* 1. 走路線 */
    for (let i = 1; i <= m.reached; i++) {
      const from = nx(i - 1), to = nx(i), dur = 300;
      w.classList.remove('is-hop'); void w.offsetWidth; w.classList.add('is-hop');
      if (!this._fast) {
        const t0 = performance.now();
        await new Promise(res => {
          const step = () => {
            if (!this.alive(tok)) return res();
            const k = this._fast ? 1 : Math.min(1, (performance.now() - t0) / dur);
            const x = from + (to - from) * k;
            w.style.left = x + '%'; fillTo(x);
            k < 1 ? requestAnimationFrame(step) : res();
          };
          step();
        });
      }
      if (!this.alive(tok)) return;
      w.style.left = to + '%'; fillTo(to);
      const n = $(`.arc-st-node[data-i="${i}"]`);
      n.classList.add('is-lit', 'is-pop');
      roomN.textContent = i;
      if (!this._fast) this.sfx('pickup');
      drop(i);
      await this.wait(m.picks.some(x => x.room === i) ? 200 : 60, tok);
    }
    const end = $('.arc-st-node[data-i="10"]');
    if (m.ok) { end.classList.add('is-beat'); w.classList.add('is-win'); }
    else w.classList.add('is-fell');
    await this.wait(350, tok);
    /* 2. 三條長條 */
    for (const b of p.querySelectorAll('.arc-st-bar')) {
      b.querySelector('em').style.width = b.dataset.w + '%';
      this.count(b.querySelector('b'), +b.dataset.v, 700, tok);
      await this.wait(200, tok);
    }
    await this.wait(250, tok);
    /* 3. 數據牆 */
    for (const s of p.querySelectorAll('.arc-st-stat')) {
      s.classList.add('is-on');
      this.count(s.querySelector('b'), +s.dataset.v, 500, tok);
      await this.wait(s.classList.contains('is-big') ? 130 : 70, tok);
    }
    /* 4. 評價章 */
    $('.arc-st-side').classList.add('is-on');
    await this.count($('.arc-st-gl b'), m.grade.pts, 500, tok, n => String(Math.round(n)));
    $('.arc-st-grade').classList.add('is-on');
    if (!this._fast) this.sfx(/^S/.test(m.grade.g) ? 'ultBoom' : 'relicPick');
    await this.wait(400, tok);
    await this.count($('.arc-st-dust b'), +$('.arc-st-dust b').dataset.v, 700, tok);
    this.end(p);
  },

  /* 收尾:不管跳過或播完,畫面都是同一個樣子 */
  end(p) {
    p.classList.add('is-done');
    const sk = p.querySelector('.arc-st-skip');
    if (sk) sk.remove();
    const main = p.querySelector('.arc-st-foot .is-main');
    if (main) main.focus({ preventScroll: true });
  }
};
