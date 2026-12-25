/* ============================================
   拼圖指揮隊 · 主畫面、選關、排拼圖、執行、結果
   ────────────────────────────────────────────
   設計文件:docs/遊戲設計/拼圖指揮隊.md。規則在 10、10a,關卡在 10b、10b2,
   畫圖在 10c、10c2,聲音在 10e,賽車棋自己的流程在 10f。

   · 整個遊戲是**同一個 DOM 節點**(PuzGame.root),學生端重畫時只是把它接回去 ——
     老師加分、戰況更新都會跑 StudentApp.render(),重建的話排到一半的拼圖就不見了。
   · 遊戲結果不影響積分與守護獸;星星只是闖關進度。
   · 存檔併在 ArcMeta.data.puz(和地下城同一份文件,不多花 Firestore 額度)。
============================================ */
const PuzGame = {
  root: null,
  view: 'home',            // home 九款遊戲 / levels 選關 / play 遊玩
  game: 'push', ch: 0, level: null,
  modal: null,             // help / pause / win / sound
  railOpen: false,

  INFO: {
    push: { name: '石虎搬運隊', sub: '推箱子', how: '排好路線,讓石虎把箱子推進綠框。',
      win: '箱子全部到位',
      help: [['看', '先看清楚箱子要去哪裡、石虎面對哪一邊。左轉、右轉是以石虎的方向來算。'],
             ['推', '箱子在前面時,前進就會推它。一次推一個,只能推、不能拉。'],
             ['停', '撞到牆或推不動就停下來,那一塊拼圖會變紅。']] },
    duel: { name: '守護獸對戰', sub: '看懂怪獸的規律', how: '怪獸的動作全部看得到,排出能打贏的程式。',
      win: '打倒怪獸',
      help: [['看', '下面那一排是怪獸的動作,會一直重複。一塊拼圖就是一回合,雙方同時行動。'],
             ['打', '攻擊扣 1 滴。先蓄力,下一次攻擊扣 3 滴。硬殼會擋掉攻擊。'],
             ['擋', '揮拳扣 1 滴、大招扣 3 滴,防禦可以全部擋掉。打倒怪獸的那一回合不會受傷。']] },
    pen: { name: '畫圖機', sub: '找出圖形的規律', how: '排出程式,畫出和範本一模一樣的圖。',
      win: '畫得一模一樣',
      help: [['看', '淺色的線是範本,石虎站的地方是起點。'],
             ['畫', '「畫」往前一格並留下線,「跳過」往前一格不留線。同一條線畫兩次沒關係。'],
             ['轉', '左轉、右轉是九十度,「小右轉」是六十度。多畫一條、少畫一條都不算過。']] },
    tile: { name: '花磚工廠', sub: '加工的順序', how: '排好加工順序,把原本的花磚變成目標。',
      win: '花磚全部做對',
      help: [['看', '左邊是原本的花磚,右邊是目標。一塊拼圖就是一道加工。'],
             ['排', '先後順序不一樣,出來的花磚就不一樣。'],
             ['對', '有好幾片的時候,同一份程式每一片都要做對。']] },
    music: { name: '音樂盒', sub: '找出重複的樂句', how: '聽範例、看樂譜,用最少的拼圖彈出來。',
      win: '整首都彈對',
      help: [['聽', '按右上角的「聽範例」。樂譜一欄是一拍,越高的音畫在越上面。'],
             ['排', '一塊拼圖彈一拍,「休止」是安靜一拍。拼圖不夠用時,找找哪一段重複。'],
             ['停', '彈錯一個音就會停下來。「升一階」只在第 4 章出現,它不佔拍子。']] },
    guard: { name: '躲守衛', sub: '算準時間', how: '算好守衛走到哪裡,拿到鑰匙再走到出口。',
      win: '拿到鑰匙、走出去',
      help: [['看', '守衛沿著虛線一直來回。黃色格子是守衛現在看得到的地方。'],
             ['算', '石虎做一塊拼圖,守衛也走一步。轉彎、等一步都算一拍。'],
             ['躲', '守衛看得到前面兩格,牆會擋住視線。每一拍做完時不能站在黃色格子裡。']] },
    farm: { name: '小農場', sub: '先看再做', how: '空的播種、缺水的澆水、熟了的收成。',
      win: '每一格田都做完',
      help: [['看', '空的田要播種,乾的苗要澆水,熟的菜要收成,長得好的不用管。'],
             ['做', '石虎要走到那一格上面才能做事。在不對的田做事會停下來。'],
             ['問', '第 2 章有「如果」:腳下的田符合,才會做框裡面的拼圖。']] },
    sort: { name: '排隊小隊長', sub: '由矮排到高', how: '只能交換相鄰的兩隻,讓隊伍由矮到高。',
      win: '每一隊都排好',
      help: [['看', '亮框一次框住兩隻,一開始在最左邊。數字越大越高。'],
             ['換', '「往右看」「往左看」移動亮框,「交換」把框裡的兩隻對調。'],
             ['問', '第 2 章有「如果左邊高」。同一份程式,每一隊都要排好。']] },
    race: { name: '賽車棋', sub: '猜對手會怎麼走', how: '兩邊各排五塊,一起翻開,看誰先到終點。',
      win: '先到終點',
      help: [['排', '每一輪各排 5 塊。前進走一格,快衝走兩格,一輪最多 2 塊快衝。'],
             ['撞', '兩台車要進同一格,或迎面對撞,就都停在原地。撞到牆也是停在原地。'],
             ['滑', '「放油漬」放在自己腳下,一輪最多 1 塊。踩到的車會停住,而且下一塊拼圖不會動。']] }
  },
  HINT_AT: 3,              // 同一關失敗幾次出現提示

  /* ════════ 存檔 ════════
     ArcMeta.data.puz = { v:1, lv: { 關卡 id: [星星, 最少塊數] }, seen: { 遊戲: 1 }, runs, first }
     星星用位元記:1 過關、2 精簡、4 一次成功 —— 三顆可以分開拿。runs 執行次數、first 第一次執行就成功的次數。 */
  data() {
    const m = ArcMeta.data || (ArcMeta.data = ArcMeta.blank());
    return m.puz = this.migrate(m.puz);
  },
  migrate(d) {
    d = d && typeof d === 'object' ? d : {};
    if (!d.lv || typeof d.lv !== 'object') d.lv = {};
    if (!d.seen || typeof d.seen !== 'object') d.seen = {};
    d.v = 1; d.runs = d.runs || 0; d.first = d.first || 0;
    return d;
  },
  bits(id) { return (this.data().lv[id] || [0])[0] || 0; },
  stars(id) { const b = this.bits(id); return (b & 1) + (b >> 1 & 1) + (b >> 2 & 1); },
  chapters(game) { return PUZ_LEVELS[game]; },
  passed(game, c) { return this.chapters(game)[c].levels.filter(l => this.bits(l.id) & 1).length; },
  /* 一章過四分之三就開下一章(8 關過 6、6 關過 5、4 關過 3);老師試玩全部打開 */
  need(game, c) { return Math.ceil(this.chapters(game)[c].levels.length * .75); },
  open_(game, c) { return c === 0 || !!StudentApp.preview || this.passed(game, c - 1) >= this.need(game, c - 1); },
  /* 這一款老師還沒打開(設定 → 功能開關)。學生模擬裡照樣進得去,方便老師先試 */
  shut(game) { return StudentApp.gameOff('puzzle.' + game); },
  offs() { return Object.keys(this.INFO).filter(g => this.shut(g)).join(); },
  barred(game) { return !StudentApp.preview && this.shut(game); },
  tally(game) {
    const all = this.chapters(game).flatMap(c => c.levels);
    return { done: all.filter(l => this.bits(l.id) & 1).length, all: all.length, stars: all.reduce((n, l) => n + this.stars(l.id), 0) };
  },
  draftKey() { const k = ArcLobby.key(); return 'puz-draft:' + (k.classId || '-') + ':' + k.uid; },
  drafts() { try { return JSON.parse(localStorage.getItem(this.draftKey())) || {}; } catch (e) { return {}; } },
  saveDraft() {
    /* 3.42.0:過關之後(關掉過關視窗再改)不再存草稿 —— 不然下次打開就是做好的程式,「第一次執行就成功」白送(0.7) */
    if (this.game === 'race' || this.lead != null || this.won) return;
    const d = this.drafts();
    if (this.prog.length) d[this.level.id] = this.prog; else { delete d[this.level.id]; this.tried(this.level.id, false); }
    try { localStorage.setItem(this.draftKey(), JSON.stringify(d)); } catch (e) { /* 存不了就只留在畫面上 */ }
  },
  /* 3.42.0:哪幾關的草稿已經執行過(本機)。失敗後離開、再打開同一關,留著的草稿就不算「第一次執行」;清空或過關就拿掉 */
  triedKey() { return this.draftKey().replace('puz-draft:', 'puz-tried:'); },
  triedSet() { try { return new Set(JSON.parse(localStorage.getItem(this.triedKey())) || []); } catch (e) { return new Set(); } },
  tried(id, on) {
    const t = this.triedSet();
    if (on ? t.has(id) : !t.has(id)) return;
    if (on) t.add(id); else t.delete(id);
    try { localStorage.setItem(this.triedKey(), JSON.stringify([...t])); } catch (e) { /* 存不了就算了 */ }
  },

  /* ════════ 進出、重畫 ════════ */
  enter() {
    this.stop(); this.view = 'home'; this.modal = null; this.railOpen = false;
    StudentApp.arcadeGame = 'puzzle';
    StudentApp.render();
  },
  page(app, pending) {
    /* 換了學生(老師的學生模擬、共用電腦):從頭開始,不留上一位的畫面 */
    const who = this.draftKey();
    if (this._who !== who) { this.stop(); this._who = who; this.view = 'home'; this.modal = null; this.level = null; this.root = null; }
    if (!this.root) this.build();
    if (this.view !== 'home' && this.barred(this.game)) { toast(`「${this.INFO[this.game].name}」正在維護中`); this.go('home'); }
    this.chrome.innerHTML = app.sideRailHtml(app.student, pending) + app.topRightHtml();
    const host = document.getElementById('studentView');
    /* 3.42.0:程式正在跑(或一步一步停在半路)時只把節點接回去、不重畫:重畫會把棋盤放回起點,跑到一半的程式卻接著走,畫面和結果會對不上 */
    if (this.root.parentNode !== host) { host.innerHTML = ''; host.appendChild(this.root); if (!this.busy || !this.stage.firstChild) this.show(); }
    /* 停在主畫面時老師打開或關掉一款:卡片跟著換 */
    else if (this.view === 'home' && !this.modal && this._offs !== this.offs()) this.show();
  },
  build() {
    PuzArt.loadArt();
    const r = this.root = document.createElement('section');
    r.className = 'pz-app gs-app';
    r.innerHTML = `<div class="pz-scene" aria-hidden="true"><img src="${ART_BASE}arcade/puz/home.webp" alt="" onerror="this.remove()"></div><div class="pz-stage"></div><div class="pz-over"></div><div class="pz-chrome"></div>`;
    this.stage = r.querySelector('.pz-stage'); this.over = r.querySelector('.pz-over'); this.chrome = r.querySelector('.pz-chrome');
    r.addEventListener('click', e => this.click(e));
    r.addEventListener('pointerdown', e => this.dragStart(e));
    if (!this._keys) {
      this._keys = true;
      document.addEventListener('keydown', e => this.key(e));
      window.addEventListener('pointermove', e => this.dragMove(e));
      window.addEventListener('pointerup', e => this.dragEnd(e));
      window.addEventListener('pointercancel', e => this.dragEnd(e, true));
    }
  },
  live() { return !!(this.root && this.root.isConnected); },
  low() { return typeof ArcRoomDecor !== 'undefined' ? ArcRoomDecor.tier({ low: !!(typeof PetRoom !== 'undefined' && PetRoom.savedLow && PetRoom.savedLow()) }) === 'low' : false; },
  still() { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } },
  /* 只換 class,不重畫 */
  toggleRail(v) {
    this.railOpen = v == null ? !this.railOpen : v;
    this.root.classList.toggle('is-rail', this.railOpen);
    const b = this.root.querySelector('.gs-rail-btn');
    if (b) b.setAttribute('aria-expanded', this.railOpen);
  },
  $(q) { return this.root.querySelector(q); },

  RAIL: `<button class="gs-rail-btn is-corner" data-do="rail" aria-expanded="false" title="選單" aria-label="選單"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>`,
  ICO: {
    back: 'M15 5l-7 7 7 7', pause: 'M8 5v14M16 5v14', x: 'M6 6l12 12M18 6 6 18', help: 'M9 9a3 3 0 1 1 4.2 2.7c-.8.4-1.2 1-1.2 1.8M12 17h.01M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z',
    lock: 'M7 11V8a5 5 0 0 1 10 0v3M5 11h14v9H5Z', bulb: 'M9 18h6M10 21h4M8 14a6 6 0 1 1 8 0c-.7.7-1 1.2-1 2H9c0-.8-.3-1.3-1-2Z'
  },

  show() {
    const r = this.root;
    r.classList.toggle('is-play', this.view === 'play');
    r.classList.toggle('is-low', this.low());
    this.toggleRail(false);
    if (this.view === 'home') { this._offs = this.offs(); this.stage.innerHTML = this.homeHtml(); }
    else if (this.view === 'levels') { this.stage.innerHTML = this.levelsHtml(); this.thumbs(); }
    else this.mountPlay();
    this.showModal();
  },
  go(view) { this.stop(); this.view = view; this.modal = null; this.show(); this.stage.scrollTop = 0; },

  /* ════════ 主畫面 ════════ */
  homeHtml() {
    const cards = Object.keys(this.INFO).map(g => {
      const i = this.INFO[g], t = this.tally(g);
      const off = this.shut(g), bar = this.barred(g);
      return `<button class="pz-pick is-${g}${off ? ' is-off' : ''}" data-do="game" data-g="${g}" ${bar ? 'aria-disabled="true"' : ''}>
        <span class="pz-pick-art"><img class="pz-pick-img" src="${ART_BASE}arcade/puz/${g}.webp" alt="" onerror="PuzGame.noArt(this, '${g}')">${off ? '<b class="pz-pick-off">維護中</b>' : ''}</span>
        <span class="pz-pick-txt"><strong>${i.name}</strong><small>${i.how}</small>
          ${off ? `<em>${bar ? '老師打開之後就能玩' : '學生看到的是維護中,這裡可以先試玩'}</em></span></button>` : `<span class="pz-pick-prog"><i style="--p:${(t.done / t.all * 100).toFixed(1)}%"></i></span>
          <em>過了 ${t.done} / ${t.all} 關 · ${t.stars} 顆星</em></span></button>`}`;
    }).join('');
    const sum = Object.keys(this.INFO).map(g => this.tally(g)), add = k => sum.reduce((n, t) => n + t[k], 0);
    return `${this.RAIL}
      <header class="pz-head"><p class="pz-kicker">先在腦中走一遍,再按執行</p><h2>拼圖指揮隊</h2><p>過了 <b>${add('done')}</b> 關 · <b>${add('stars')}</b> 顆星</p></header>
      <div class="pz-picks">${cards}</div>
      <div class="pz-dock-row">
        <button class="pz-dockbtn" data-do="help"><i>${PuzArt.icon(this.ICO.help, 22)}</i><span><strong>怎麼玩</strong><small>規則和三顆星</small></span></button>
        <button class="pz-dockbtn" data-do="sound"><i>${PuzAudio.icon()}</i><span><strong>聲音</strong><small>${PuzAudio.on() ? '開著' : '關著'}</small></span></button>
      </div>`;
  },
  /* 封面圖載不到:換成程式畫的 */
  noArt(img, g) {
    const box = img.parentNode;
    img.outerHTML = this.pickArt(g);
    box.querySelectorAll('[data-art]').forEach(v => { const l = this.chapters(v.dataset.art)[0].levels[v.dataset.art === 'sort' ? 1 : 0]; PuzArt.draw(v.dataset.art, v, l, PuzRules.GAMES[v.dataset.art].start(l), { thumb: true }); });
  },
  pickArt(g) {
    if (g === 'push') return `<svg viewBox="0 0 192 96"><g transform="translate(46 52) rotate(90) scale(1.25)">${PuzArt.CAT}</g><g transform="translate(108 52)"><rect class="pm-crate" x="-24" y="-24" width="48" height="46" rx="5"/><path class="pm-lath" d="M-24-9h48M-24 7h48"/><rect class="pm-label" x="-9" y="-14" width="18" height="24" rx="2"/><path class="pm-up" d="M0 5v-13M-5-3l5-5 5 5"/></g><rect class="pm-goal is-dark" x="142" y="28" width="46" height="46" rx="6"/></svg>`;
    if (g === 'duel') return `<img src="${ART_BASE}arcade/monsters/mon-knight.webp" alt="" onerror="this.remove()"><svg viewBox="0 0 192 96"><rect class="pd-mv mv-rest" x="6" y="30" width="54" height="38" rx="9"/><rect class="pd-mv mv-hit" x="68" y="30" width="54" height="38" rx="9"/><text class="pd-mt" x="33" y="55">發呆</text><text class="pd-mt" x="95" y="55">揮拳</text></svg>`;
    if (g !== 'pen') return `<svg data-art="${g}"></svg>`;     // 其他款直接畫第一關
    const arm = a => { const x = Math.sin(a * Math.PI / 3), y = -Math.cos(a * Math.PI / 3); return `M96 48L${96 + x * 38} ${48 + y * 38}M${96 + x * 24} ${48 + y * 24}l${Math.sin((a + .75) * Math.PI / 3) * 15} ${-Math.cos((a + .75) * Math.PI / 3) * 15}M${96 + x * 24} ${48 + y * 24}l${Math.sin((a - .75) * Math.PI / 3) * 15} ${-Math.cos((a - .75) * Math.PI / 3) * 15}`; };
    return `<svg viewBox="0 0 192 96"><path class="pz-flake" d="${[0, 1, 2, 3, 4, 5].map(arm).join('')}"/></svg>`;
  },

  /* ════════ 選關 ════════ */
  levelsHtml() {
    const cs = this.chapters(this.game), c = cs[this.ch], i = this.INFO[this.game], ok = this.open_(this.game, this.ch);
    const left = this.ch ? this.need(this.game, this.ch - 1) - this.passed(this.game, this.ch - 1) : 0;
    return `${this.RAIL}
      <header class="pz-head is-levels"><button class="pz-chip" data-do="home">${PuzArt.icon(this.ICO.back, 20)}<span>換一款</span></button><h2>${i.name}</h2></header>
      <div class="pz-levels">
        <div class="pz-tabs" role="tablist" aria-label="章節">${cs.map((x, k) => `<button role="tab" data-do="ch" data-k="${k}" aria-selected="${k === this.ch}" class="${k === this.ch ? 'is-on' : ''}">
          <b>第 ${k + 1} 章</b><small>${this.open_(this.game, k) ? x.name : '還沒開'}</small></button>`).join('')}</div>
        <p class="pz-chline"><strong>${c.name}</strong><span>${ok ? `這一章練:${c.teach}` : `第 ${this.ch} 章再過 ${left} 關就會打開`}</span>${ok && c.lead ? '<button class="pz-chip" data-do="lead">帶著做:如果</button>' : ''}</p>
        <div class="pz-cards">${c.levels.map((l, k) => {
          const s = this.stars(l.id), best = (this.data().lv[l.id] || [])[1];
          return `<button class="pz-card${s === 3 ? ' is-full' : ''}" data-do="level" data-k="${k}" ${ok ? '' : 'disabled'} aria-label="第 ${k + 1} 關 ${l.name},${ok ? `${s} 顆星` : '還沒開'}">
            <span class="pz-card-map">${ok ? '<svg data-thumb aria-hidden="true"></svg>' : PuzArt.icon(this.ICO.lock, 30)}</span>
            <b>${k + 1}. ${l.name}</b>
            <span class="pz-stars">${[0, 1, 2].map(n => PuzArt.star(n < s)).join('')}${best ? `<small>${best} ${this.game === 'race' ? '輪' : '塊'}</small>` : ''}</span></button>`;
        }).join('')}</div>
      </div>`;
  },
  thumbs() {
    const ls = this.chapters(this.game)[this.ch].levels;
    this.stage.querySelectorAll('.pz-card').forEach((b, k) => {
      const svg = b.querySelector('[data-thumb]');
      if (svg) PuzArt.draw(this.game, svg, ls[k], PuzRules.GAMES[this.game].start(ls[k]), { thumb: true, pet: this.pet() });
    });
  },
  pet() { const i = ArcLobby.petInfo(); return i.guardSrc || ''; },

  /* ════════ 遊玩 ════════ */
  prog: [], caret: { c: [], i: 0 }, sel: null, past: [],
  tries: 0, fails: 0, hintLv: 0, busy: false, token: 0, stepping: false, release: null, state: null, last: null,

  /* k = -1:這一章的「帶著做」(chapter.lead)。lead 是做到第幾步,不是帶著做就是 null */
  lead: null, leadTo: 0,
  openLevel(k) {
    this.stop();
    const c = this.chapters(this.game)[this.ch], tag = 'if-' + this.game;
    /* 第一次進有「如果」的章節,先帶著做一次再回到選的那一關 */
    if (k >= 0) this.leadTo = k;
    if (k >= 0 && c.lead && !this.data().seen[tag] && !c.levels.some(l => this.bits(l.id))) k = -1;
    if (k < 0) { this.data().seen[tag] = 1; ArcMeta.saveLocal(); }
    this.lead = k < 0 ? 0 : null;
    this.level = k < 0 ? c.lead : c.levels[k]; this.k = k;
    this.tries = 0; this.fails = 0; this.hintLv = 0; this.past = []; this.sel = null; this.modal = null; this.last = null; this._hint = null; this.won = false; this._helpThenMode = false;
    this.prog = this.lead == null ? this.clean(this.drafts()[this.level.id]) : [];
    /* 3.42.0:留下來的草稿已經執行過(失敗後回去再打開),就不算「第一次執行」 */
    if (this.prog.length && this.triedSet().has(this.level.id)) this.tries = 1;
    this.caret = { c: [], i: this.prog.length };
    this.view = 'play';
    const d = this.data();
    if (!d.seen[this.game]) { d.seen[this.game] = 1; ArcMeta.saveLocal(); this.modal = 'help'; this._helpThenMode = this.game === 'race'; }
    if (this.game === 'race') { this.prog = []; PuzRace.l = this.level; PuzRace.s = PuzRace.begin(this.level); PuzRace.mode = 'cpu'; PuzRace.turn = 0; if (this.modal !== 'help') this.modal = 'mode'; }
    this.show();
  },
  /* 草稿是本機的字串:格式不對、超過上限就不要 */
  clean(p) {
    const ops = this.ops(), ok = a => Array.isArray(a) && a.every(x => typeof x === 'string' ? x !== 'N' && !!PuzArt.OPS[x] && ops.includes(x)
      : x && x.if ? ops.some(o => PuzArt.CONDS[o] && PuzArt.CONDS[o].if === x.if) && ok(x.body) : x && ops.includes('N') && Number.isInteger(x.n) && x.n >= 2 && x.n <= 9 && ok(x.body));
    return ok(p) && PuzRules.size(p) <= this.level.max && p.every(x => PuzRules.depth(x) <= 3) ? p : [];
  },
  ops() { return [...this.chapters(this.game)[this.ch].ops]; },
  copy(o) { return JSON.parse(JSON.stringify(o)); },
  list(path) { return path.reduce((a, i) => a[i].body, this.prog); },
  same(a, b) { return !!a && !!b && a.join() === b.join(); },

  mountPlay() {
    const l = this.level;
    this.stage.innerHTML = `<div class="pz-play">
      <header class="pz-top"><button class="pz-sq" data-do="levels" aria-label="回到選關" title="回到選關">${PuzArt.icon(this.ICO.back, 22)}</button>
        <div><h2>${l.name}</h2><p>${this.INFO[this.game].name}${this.lead == null ? ` ${this.ch + 1}-${this.k + 1}` : ''}${this.game === 'duel' ? ` · 對手:${PuzArt.monName(l.mon)}` : ''}</p></div>
        ${this.game === 'music' ? '<button class="pz-chip" data-do="listen">聽範例</button>' : ''}<button class="pz-sq" data-do="pause" aria-label="暫停" title="暫停">${PuzArt.icon(this.ICO.pause, 22)}</button></header>
      <div class="pz-board"><svg role="img" aria-label="${this.INFO[this.game].sub},${l.name}"></svg></div>
      <p class="pz-say" role="status"></p>
      <div class="pz-dock${this.lead == null ? '' : ' is-lead'}">
        <div class="pz-info"><span class="pz-count"></span>
          <button data-do="hint" hidden>${PuzArt.icon(this.ICO.bulb, 18)}提示</button><button data-do="undo">復原</button><button data-do="del">拿掉</button><button data-do="clear">清空</button></div>
        <div class="pz-strip" role="group" aria-label="程式"></div>
        <div class="pz-tray${this.ops().length > 10 ? ' is-many' : ''}" role="group" aria-label="可以用的拼圖">${this.ops().map(o => { const c = PuzArt.CONDS[o], p = c || PuzArt.OPS[o]; return `<button class="pz-pc ${c ? 'pIf' : 'p' + o}" data-new="${o}" ${c ? `aria-label="如果${c.name}"` : ''}>${c ? '<i>如果</i>' : PuzArt.icon(p.d)}<b>${p.name}</b></button>`; }).join('')}</div>
        <div class="pz-go"><button class="pz-line" data-do="step">一步一步</button><button class="pz-big" data-do="run">執行</button></div>
      </div></div>`;
    this.svg = this.$('.pz-board svg'); this.strip = this.$('.pz-strip');
    this.reset(); this.say(this.tip()); this.paint();
  },
  /* 帶著做:現在這一步要點什麼 */
  step_() { return this.lead == null ? null : this.level.steps[this.lead]; },
  leadNext() { this.lead++; this.paint(); this.say(this.tip()); },
  tip() { return this.lead != null ? this.step_().say : this.game === 'race' ? PuzRace.tip() : this.level.tip; },
  /* ms:有給就把 data-k 一樣的東西從舊位置滑到新位置(轉彎走近的那一邊) */
  drawBoard(opt, ms) {
    const old = new Map(), ang = t => { const m = /rotate\(([-\d.]+)deg/.exec(t); return m ? Number(m[1]) : null; };
    if (ms && !this.still()) this.svg.querySelectorAll('[data-k]').forEach(g => old.set(g.dataset.k, g.style.transform));
    PuzArt.draw(this.game, this.svg, this.level, this.state, Object.assign({ pet: this.pet(), last: this.last, view: [this.svg.clientWidth || 16, this.svg.clientHeight || 9], safe: this.game === 'duel' && this.hintLv > 1 }, opt));
    const go = [];
    this.svg.querySelectorAll('[data-k]').forEach(g => {
      const a = old.get(g.dataset.k);
      let b = g.style.transform;
      if (!a) return;
      const p = ang(a), q = ang(b);
      if (p != null && q != null) b = b.replace(/rotate\([^)]*\)/, `rotate(${p + ((q - p) % 360 + 540) % 360 - 180}deg)`);
      if (a === b) { g.style.transform = b; return; }
      g.style.transition = 'none'; g.style.transform = a; go.push([g, b]);
    });
    if (go.length) { this.svg.getBoundingClientRect(); go.forEach(([g, b]) => { g.style.transition = `transform ${ms}ms cubic-bezier(.3,.1,.3,1)`; g.style.transform = b; }); }
  },
  reset() {
    this.last = null;
    this.state = this.game === 'race' ? PuzRace.s : PuzRules.GAMES[this.game].start(this.level);
    this.turns = this.game === 'push' ? this.state.cat.d : 0;
    this.drawBoard(this._hint);
  },
  say(t, kind) { const p = this.$('.pz-say'); if (p) { p.textContent = t; p.className = 'pz-say' + (kind ? ' is-' + kind : ''); } },

  /* ---------- 畫拼圖 ---------- */
  pieces(items, base) {
    const O = PuzArt.OPS, here = !this.busy && this.same(this.caret.c, base);
    let h = '';
    items.forEach((p, i) => {
      if (here && this.caret.i === i) h += '<i class="pz-caret"></i>';
      const path = [...base, i], a = `data-p="${path.join()}"`, on = this.same(this.sel, path) ? ' is-sel' : '';
      if (typeof p === 'string') h += `<button class="pz-pc p${p}${on}" ${a}>${PuzArt.icon(O[p].d)}<b>${O[p].name}</b></button>`;
      else if (p.if) h += `<div class="pz-loop is-if${on}" ${a}><div class="pz-lh" data-head="${path.join()}"><i>如果</i><output>${PuzArt.condOf(p.if).name}</output></div><div class="pz-body" data-c="${path.join()}">${this.pieces(p.body, path)}</div><button class="pz-end" data-end="${path.join()}" aria-label="接在這個如果後面"></button></div>`;
      else h += `<div class="pz-loop${on}" ${a}><div class="pz-lh" data-head="${path.join()}">${PuzArt.icon(O.N.d, 22)}<output>${p.n} 次</output><button data-n="-1" aria-label="少一次" ${this.busy ? 'disabled' : ''}>−</button><button data-n="1" aria-label="多一次" ${this.busy ? 'disabled' : ''}>＋</button></div><div class="pz-body" data-c="${path.join()}">${this.pieces(p.body, path)}</div><button class="pz-end" data-end="${path.join()}" aria-label="接在這個重複後面"></button></div>`;
    });
    if (here && this.caret.i >= items.length) h += '<i class="pz-caret"></i>';
    return h;
  },
  paint() {
    const n = PuzRules.size(this.prog), l = this.level, race = this.game === 'race', busy = this.busy, top = this.strip.scrollTop;
    /* 重畫之後焦點還在同一顆上(用鍵盤操作的人) */
    const f = document.activeElement, mark = f && this.strip.contains(f) ? (f.dataset.p != null ? `[data-p="${f.dataset.p}"]` : f.dataset.n ? `[data-head="${f.parentNode.dataset.head}"] [data-n="${f.dataset.n}"]` : null) : null;
    this.strip.innerHTML = this.pieces(this.prog, []) + (this.prog.length ? '' : '<p class="pz-none">點下面的拼圖,或拖上來排。</p>');
    this.strip.scrollTop = top;
    const c = this.strip.querySelector('.pz-caret');
    if (c && !busy) { const a = c.getBoundingClientRect(), b = this.strip.getBoundingClientRect(); if (a.bottom > b.bottom) this.strip.scrollTop += a.bottom - b.bottom + 10; }
    if (mark) { const el = this.strip.querySelector(mark); if (el) el.focus({ preventScroll: true }); }
    this.$('.pz-count').innerHTML = race ? `用了 <b>${n}</b> 塊,最多 ${l.max} 塊` : `用了 <b>${n}</b> 塊,目標 ${l.t} 塊<small>,最多 ${l.max} 塊</small>`;
    const btn = k => this.$(`[data-do="${k}"]`);
    btn('undo').disabled = busy || !this.past.length; btn('del').disabled = busy || !this.sel; btn('clear').disabled = busy || !n;
    btn('hint').hidden = race || this.fails < this.HINT_AT; btn('hint').disabled = busy;
    this.root.querySelectorAll('.pz-tray .pz-pc').forEach(b => { b.disabled = busy || n >= l.max || (race && PuzRace.spent(b.dataset.new)); });
    btn('run').textContent = race ? '排好了' : busy ? '停止' : '執行'; btn('run').disabled = race ? busy || !n : !busy && !n;
    btn('step').hidden = race; btn('pause').disabled = race && busy;
    if (btn('listen')) btn('listen').disabled = busy;
    btn('step').textContent = busy && this.stepping ? '下一步' : '一步一步';
    /* 要先整份執行過一次才能逐步看:不然會變成排一塊看一塊,跳過規劃 */
    btn('step').disabled = busy ? !this.stepping : !this.tries || !n;
    const go = this.step_();
    if (go) {
      btn('run').disabled = !busy && !go.run; btn('run').classList.toggle('is-point', !!go.run && !busy);
      this.root.querySelectorAll('.pz-tray .pz-pc').forEach(b => { const on = b.dataset.new === go.put; b.disabled = busy || !on; b.classList.toggle('is-point', on && !busy); });
      if (go.end) { const e = [...this.strip.querySelectorAll('.pz-end')].filter(x => x.dataset.end === this.caret.c.join())[0]; if (e) e.classList.add('is-point'); }
    }
    btn('step').title = this.tries ? '' : '先整份執行過一次,才能一步一步看';
  },
  change(fn) {
    if (this.busy) return;
    const before = JSON.stringify(this.prog);
    fn();
    if (JSON.stringify(this.prog) === before) return this.paint();
    this.past.push(before);
    this.saveDraft(); this.reset(); this.paint();
  },
  insert(item, c, i) {
    if (this.game === 'race' && PuzRace.spent(item)) { this.say(`一輪最多 ${PuzRace.LIMIT[item]} 塊「${PuzArt.OPS[item].name}」。`, 'bad'); PuzAudio.sfx('denied'); return false; }
    if (PuzRules.size(this.prog) + PuzRules.size([item]) > this.level.max) { this.say(`最多只能放 ${this.level.max} 塊。${this.ops().includes('N') ? '想想哪裡可以用重複。' : ''}`, 'bad'); PuzAudio.sfx('denied'); return false; }
    if (c.length + PuzRules.depth(item) > 3) { this.say('最多疊三層。', 'bad'); PuzAudio.sfx('denied'); return false; }
    this.list(c).splice(i, 0, item);
    this.sel = [...c, i];
    this.caret = typeof item === 'string' ? { c, i: i + 1 } : { c: [...c, i], i: item.body.length };
    PuzAudio.sfx('cardPlay');
    return true;
  },
  make(op) { return op === 'N' ? { n: 3, body: [] } : PuzArt.CONDS[op] ? { if: PuzArt.CONDS[op].if, body: [] } : op; },
  removeAt(path) {
    const c = path.slice(0, -1), i = path[path.length - 1], it = this.list(c).splice(i, 1)[0];
    this.sel = null; this.caret = { c, i };
    return it;
  },

  /* ---------- 拖曳(點一下和拖曳用同一組 pointer 事件) ---------- */
  drag: null, lastDrag: -1e9,
  gaps() {
    const out = [];
    for (const box of [this.strip, ...this.strip.querySelectorAll('.pz-body')]) {
      if (this.drag.el && this.drag.el.contains(box)) continue;
      const c = box === this.strip ? [] : box.dataset.c.split(',').map(Number);
      const kids = [...box.children].filter(k => k.dataset.p), b = box.getBoundingClientRect();
      if (!kids.length) out.push({ c, i: 0, x: b.left + 14, y: b.top + b.height / 2, h: 44 });
      kids.forEach((k, i) => {
        const r = k.getBoundingClientRect();
        out.push({ c, i, x: r.left, y: r.top + r.height / 2, h: r.height });
        if (i === kids.length - 1) out.push({ c, i: i + 1, x: r.right, y: r.top + r.height / 2, h: r.height });
      });
    }
    return out;
  },
  dragStart(e) {
    if (this.view !== 'play' || this.modal || this.busy || this.lead != null || e.button || this.drag || !e.target.closest('.pz-dock') || e.target.closest('[data-n],.pz-end')) return;
    const fresh = e.target.closest('[data-new]'), old = e.target.closest('[data-p]');
    if ((fresh && fresh.disabled) || (!fresh && !old)) return;
    this.drag = { fresh, el: old, path: old && old.dataset.p.split(',').map(Number), x: e.clientX, y: e.clientY, id: e.pointerId, on: false };
  },
  dragMove(e) {
    const d = this.drag;
    if (!d || e.pointerId !== d.id) return;
    if (!this.live()) return this.dragDrop();
    if (!d.on) {
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 8) return;
      d.on = true;
      d.ghost = (d.fresh || d.el).cloneNode(true); d.ghost.classList.add('pz-ghost');
      d.bar = document.createElement('i'); d.bar.className = 'pz-dropbar';
      this.root.append(d.ghost, d.bar);
      if (d.el) d.el.classList.add('is-gone');
    }
    d.ghost.style.transform = `translate(${e.clientX - 28}px,${e.clientY - 28}px)`;
    const r = this.strip.getBoundingClientRect(), inside = e.clientX > r.left - 30 && e.clientX < r.right + 30 && e.clientY > r.top - 40 && e.clientY < r.bottom + 20;
    d.to = inside ? this.gaps().map(g => ({ ...g, s: Math.abs(g.x - e.clientX) + 2 * Math.max(0, Math.abs(g.y - e.clientY) - g.h / 4) })).sort((a, b) => a.s - b.s)[0] : null;
    d.bar.style.cssText = d.to ? `left:${d.to.x - 2}px;top:${d.to.y - d.to.h / 2}px;height:${d.to.h}px` : 'display:none';
  },
  dragDrop() { const d = this.drag; this.drag = null; if (d) { if (d.ghost) d.ghost.remove(); if (d.bar) d.bar.remove(); if (d.el) d.el.classList.remove('is-gone'); } return d; },
  dragEnd(e, cancel) {
    if (!this.drag || e.pointerId !== this.drag.id) return;
    const d = this.dragDrop();
    if (!d.on || cancel || this.busy || !this.live()) return;
    this.lastDrag = performance.now();
    if (d.fresh) { if (d.to) this.change(() => this.insert(this.make(d.fresh.dataset.new), d.to.c, d.to.i)); return; }
    this.change(() => {
      const keep = this.copy(this.prog), it = this.removeAt(d.path);
      if (!d.to) { PuzAudio.sfx('uiClose'); return; }        // 拖到外面 = 拿掉
      /* 拿走一塊之後,同一排後面的位置往前移 */
      const c = [...d.to.c], n = d.path.length - 1;
      let i = d.to.i;
      if (this.same(c, d.path.slice(0, n))) { if (i > d.path[n]) i--; }
      else if (c.length > n && this.same(c.slice(0, n), d.path.slice(0, n)) && c[n] > d.path[n]) c[n]--;
      if (!this.insert(it, c, i)) { this.prog = keep; this.sel = null; this.caret = { c: [], i: keep.length }; }
    });
  },

  /* ---------- 點擊 ---------- */
  click(e) {
    const t = e.target, d = t.closest('[data-do]');
    if (d && !d.disabled) return this.act(d.dataset.do, d);
    if (t.closest('.gs-modal') && !t.closest('.pz-panel')) return this.closeModal();
    if (this.railOpen && !t.closest('.side-rail')) return this.toggleRail(false);
    if (this.view !== 'play' || this.modal || this.busy || !t.closest('.pz-dock') || performance.now() - this.lastDrag < 80) return;
    const num = s => s.split(',').map(Number), end = a => a[a.length - 1];
    const nb = t.closest('[data-new]'), st = t.closest('[data-n]'), en = t.closest('.pz-end'), head = t.closest('[data-head]'), pc = t.closest('.pz-pc[data-p]'), body = t.closest('.pz-body');
    const go = this.step_();
    if (go) {
      if (nb && nb.dataset.new === go.put) { this.change(() => this.insert(this.make(go.put), this.caret.c, this.caret.i)); this.sel = null; this.leadNext(); }
      else if (en && go.end) { const p = num(en.dataset.end); this.sel = null; this.caret = { c: p.slice(0, -1), i: end(p) + 1 }; this.leadNext(); }
      return;
    }
    if (nb) { if (!nb.disabled) this.change(() => this.insert(this.make(nb.dataset.new), this.caret.c, this.caret.i)); return; }
    if (st) {
      const p = num(head.dataset.head), it = this.list(p.slice(0, -1))[end(p)];
      this.change(() => { it.n = Math.min(9, Math.max(2, it.n + Number(st.dataset.n))); this.sel = p; this.caret = { c: p, i: it.body.length }; });
      return;
    }
    if (en) { const p = num(en.dataset.end); this.sel = null; this.caret = { c: p.slice(0, -1), i: end(p) + 1 }; }
    else if (head) { this.sel = num(head.dataset.head); this.caret = { c: this.sel, i: this.list(this.sel).length }; }
    else if (pc) { this.sel = num(pc.dataset.p); this.caret = { c: this.sel.slice(0, -1), i: end(this.sel) + 1 }; }
    else if (body) { this.sel = null; const c = num(body.dataset.c); this.caret = { c, i: this.list(c).length }; }
    else if (t.closest('.pz-strip')) { this.sel = null; this.caret = { c: [], i: this.prog.length }; }
    else return;
    this.paint();
  },
  act(k, el) {
    const D = {
      rail: () => this.toggleRail(),
      home: () => this.go('home'), levels: () => this.go('levels'),
      game: () => { if (this.barred(el.dataset.g)) { toast(`「${this.INFO[el.dataset.g].name}」正在維護中,老師打開之後就能玩`); return; } this.game = el.dataset.g; this.ch = this.lastOpen(); this.go('levels'); },
      ch: () => { this.ch = Number(el.dataset.k); this.show(); const t = this.$('.pz-tabs .is-on'); if (t) t.focus({ preventScroll: true }); },
      level: () => this.openLevel(Number(el.dataset.k)), lead: () => { this.leadTo = this.lastUndone(); this.openLevel(-1); }, leadGo: () => this.openLevel(this.leadTo),
      help: () => this.openModal('help'), sound: () => this.openModal('sound'), pause: () => { this.stop(); this.reset(); this.paint(); this.openModal('pause'); },
      close: () => this.closeModal(),
      fast: () => { try { localStorage.setItem('puz-fast', this.fast() ? '0' : '1'); } catch (e) { /* 存不了就算了 */ } this.showModal(); },
      soundOn: () => { PuzAudio.toggle(); this.showModal(); },
      next: () => { const n = this.nextLevel(); if (n) { this.ch = n.c; this.openLevel(n.k); } else this.go('levels'); },
/* 清空從頭排:拼圖留著就再按執行的話,「第一次執行就成功」等於白送 */
      again: () => { this.modal = null; this.tries = 0; this.won = false; this.prog = []; this.past = []; this.sel = null; this.caret = { c: [], i: 0 }; this._hint = null; this.showModal(); this.reset(); this.paint(); this.say(this.tip()); },
      undo: () => { this.prog = JSON.parse(this.past.pop()); this.sel = null; this.caret = { c: [], i: this.prog.length }; this.saveDraft(); this.reset(); this.paint(); },
      del: () => this.change(() => this.removeAt(this.sel)),
      clear: () => this.change(() => { this.prog = []; this.sel = null; this.caret = { c: [], i: 0 }; }),
      hint: () => this.hint(), listen: () => this.listen(),
      run: () => { if (this.game === 'race') { if (!this.busy) PuzRace.ready(); } else if (this.busy) { this.stop(); this.reset(); this.paint(); this.say(this.tip()); } else this.run(false); },
      step: () => { if (this.busy) { const r = this.release; this.release = null; if (r) r(); } else this.run(true); }
    };
    if (D[k]) D[k]();
    else if (PuzRace.ACTS[k]) PuzRace.ACTS[k]();
  },
  /* 最後一個已經開、還沒全過的章節 */
  lastOpen() {
    const cs = this.chapters(this.game);
    /* 3.42.0:以前 findIndex 拿到的是「第一個」,做到第 2 章的人每次都被帶回第 1 章。
       「開了」只看自己的進度(老師的學生模擬全部打開,不算),所以模擬裡還是從第 1 章開始 */
    const earned = i => i === 0 || this.passed(this.game, i - 1) >= this.need(this.game, i - 1);
    let k = -1;
    cs.forEach((c, i) => { if (earned(i) && this.passed(this.game, i) < c.levels.length) k = i; });
    return k < 0 ? 0 : k;
  },
  lastUndone() { const k = this.chapters(this.game)[this.ch].levels.findIndex(l => !(this.bits(l.id) & 1)); return Math.max(0, k); },
  nextLevel() {
    const cs = this.chapters(this.game);
    if (this.k + 1 < cs[this.ch].levels.length) return { c: this.ch, k: this.k + 1 };
    if (this.ch + 1 < cs.length && this.open_(this.game, this.ch + 1)) return { c: this.ch + 1, k: 0 };
    return null;
  },
  fast() { try { return localStorage.getItem('puz-fast') === '1'; } catch (e) { return false; } },

  key(e) {
    if (!this.live() || StudentApp.arcadeGame !== 'puzzle' || e.ctrlKey || e.metaKey || e.altKey) return;
    /* 網站自己的對話框開著時不要搶 */
    if (e.key === 'Escape') {
      if (this.drag) this.dragDrop();
      else if (this.modal) this.closeModal();
      else if (this.railOpen) this.toggleRail(false);
      else if (this.view === 'play') { if (!(this.game === 'race' && this.busy)) this.act('pause'); }
      else if (this.view === 'levels') this.go('home');
      else return;
      e.preventDefault();
      return;
    }
    if (this.modal) return this.trap(e);
    if (this.view !== 'play' || this.busy || this.lead != null || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    const op = ['push', 'guard', 'farm'].includes(this.game) ? { ArrowUp: 'F', ArrowLeft: 'L', ArrowRight: 'R', ArrowDown: 'U' }[e.key] : null;
    if (op) { e.preventDefault(); this.change(() => this.insert(op, this.caret.c, this.caret.i)); }
    if ((e.key === 'Backspace' || e.key === 'Delete') && this.sel) { e.preventDefault(); this.act('del'); }
  },
  /* 視窗開著時,Tab 只在視窗裡繞 */
  trap(e) {
    if (e.key !== 'Tab') return;
    const f = [...this.over.querySelectorAll('button,input')].filter(b => !b.disabled);
    if (!f.length) return;
    const i = f.indexOf(document.activeElement), n = e.shiftKey ? (i <= 0 ? f.length - 1 : i - 1) : (i + 1) % f.length;
    e.preventDefault(); f[n].focus();
  },

  /* ---------- 提示:失敗 3 次才有,一次給一點 ---------- */
  hint() {
    const c = this.chapters(this.game)[this.ch];
    this.hintLv = Math.min(3, this.hintLv + 1);
    /* 自己排的程式從哪裡開始出錯:棋盤停在出錯的那一刻,那一塊拼圖變紅 */
    if (this.hintLv > 1 && this.prog.length && (['farm', 'sort'].includes(this.game) || (this.game === 'guard' && this.hintLv === 2))) {
      const f = PuzRules.fault(this.game, this.level, this.prog);
      this._hint = null; this.reset(); this.paint();
      if (!f) return this.say('這份程式走得通,按「執行」看看。', 'good');
      this.state = f.s; this.drawBoard(f.cell ? { cell: f.cell } : f.pair != null ? { pair: f.pair } : {});
      const el = f.at && this.strip.querySelector(`[data-p="${f.at.join()}"]`);
      if (el) el.classList.add('is-wrong');
      return this.say(f.say, 'bad');
    }
    if (this.hintLv === 1) this.say(c.hint);
    else if (this.game === 'push') {
      const h = this._first && this._first.id === this.level.id ? this._first.h : PuzRules.firstPush(this.level);
      this._first = { id: this.level.id, h };
      if (h) { this._hint = this.hintLv > 2 ? h : { box: h.box, d: h.d }; this.say(this.hintLv > 2 ? '紅色虛線是走到那個箱子的路。後面的要自己想。' : '先推亮起來的這個箱子,箭頭是推的方向。'); }
    } else if (this.game === 'duel') this.say('亮框的回合怪獸不會打你,蓄力和攻擊盡量排在這些地方。');
    else if (this.game === 'guard' && this.hintLv > 2) { const p = PuzRules.GAMES.guard.route(this.level); this._hint = { walk: p }; this.say('紅色虛線是拿鑰匙的一種走法。什麼時候走、什麼時候等,要自己算。'); }
    else if (this.game === 'music') { const m = PuzRules.GAMES.music.repeat(this.level.goal); if (m) { this._hint = { mark: m.at }; this.say(m.up ? '亮起來的這一段,後面高一階又出現一次。' : '亮起來的這一段,後面馬上又出現一次。'); } else this.say(this.tip()); }
    else if (this.game === 'tile' && this.hintLv > 2) { const f = PuzRules.GAMES.tile.first(this.level); this.say(f ? `第一塊可以用「${PuzArt.OPS[f].name}」。後面的要自己想。` : this.tip()); }
    else this.say(this.tip());
    this.reset();
  },

  /* ---------- 音樂盒:聽範例(聲音關著也會一拍一拍亮) ---------- */
  async listen() {
    if (this.busy) return;
    const me = ++this.token, g = [...this.level.goal].map(Number), ms = 380;
    this.say(PuzAudio.on() ? '仔細聽,哪一段重複了?' : '聲音關著,先看亮起來的音。暫停裡可以打開聲音。');
    for (let i = 0; i < g.length; i++) {
      this.drawBoard({ play: i }); if (g[i]) PuzAudio.note(g[i], ms / 1000);
      await this.wait(ms);
      if (me !== this.token || !this.live()) return;
    }
    this.drawBoard(this._hint);
  },

  /* ════════ 執行 ════════ */
  stop() { this.token++; this.busy = false; this.stepping = false; const r = this.release; this.release = null; if (r) r(); },
  wait(ms) { return new Promise(r => setTimeout(r, ms)); },
  place(g, x, y, ms) {
    g.style.transition = ms && !this.still() ? `transform ${ms}ms cubic-bezier(.3,.1,.3,1)` : 'none';
    g.style.transform = `translate(${x * PuzArt.C + 32}px,${y * PuzArt.C + 32}px)`;
  },
  async follow(g, path, ms) {
    for (const p of path) {
      if (p.jump) { this.place(g, p.x, p.y, 0); g.getBoundingClientRect(); PuzAudio.sfx('runeGlow'); }
      else { this.place(g, p.x, p.y, ms); if (p.bend) PuzAudio.sfx('tarotFlip'); await this.wait(ms); }
    }
  },
  async run(step) {
    const me = ++this.token, G = PuzRules.GAMES[this.game], ms = this.fast() ? 110 : 260;
    /* 畫面不在了(切分頁、進測驗)就停,不要在背景繼續跑 */
    const gone = () => { if (me !== this.token) return true; if (!this.live()) { this.stop(); return true; } return false; };
    this.busy = true; this.stepping = step; this.tries++; this.sel = null; this._hint = null;
    if (this.game !== 'race' && this.lead == null && !this.won) this.tried(this.level.id, true);
    const d = this.data(); d.runs++;
    this.reset(); this.paint();
    this.say(step ? '按「下一步」,看每一塊做了什麼。' : '照著程式跑。');
    PuzAudio.sfx('waveStart');
    let n = 0;
    /* 同一份程式要過好幾題的(農場、排隊、對戰第 4 章):跑完一題換下一題 */
    for (;;) {
      for (const { op, at, cond, yes } of PuzRules.unroll(this.prog, [], k => G.test(this.level, this.state, k))) {
        this.strip.querySelectorAll('.is-now').forEach(x => x.classList.remove('is-now', 'is-no'));
        let el = null;
        for (let k = 1; k <= at.length; k++) { el = this.strip.querySelector(`[data-p="${at.slice(0, k).join()}"]`); if (el) el.classList.add('is-now'); }
        if (el) { const a = el.getBoundingClientRect(), b = this.strip.getBoundingClientRect(); if (a.bottom > b.bottom || a.top < b.top) this.strip.scrollTop += a.top - b.top - 10; }
        if (step) { await new Promise(r => { this.release = r; }); if (gone()) return; }
        if (++n > 600) return this.fail(at, '這份程式太長了,走不完。');
        if (cond) {
          if (!yes && el) el.classList.add('is-no');
          if (step || this.lead != null) this.say(`如果${PuzArt.condOf(cond).name}?${yes ? '是,做框裡面的。' : '不是,跳過去。'}`);
          await this.wait(this.lead != null ? 1100 : ms * .7); if (gone()) return;
          continue;
        }
        const r = G.step(this.level, this.state, op);
        this.last = r;
        if (this.game === 'push') {
          if (r.bump) {
            this.$('[data-cat]').classList.add('is-bump'); PuzAudio.sfx('resisted');
            await this.wait(320); if (gone()) return;
            return this.fail(at, `${r.bump}。停在紅色的那一塊,看看問題出在它,還是出在前面。`);
          }
          const cat = this.$('[data-cat]'), jobs = [this.wait(ms)];
          if (r.turn) { this.turns += r.turn; const sp = cat.querySelector('.pm-spin'); sp.style.transition = this.still() ? 'none' : `transform ${ms}ms`; sp.style.transform = `rotate(${this.turns * 90}deg)`; PuzArt.turnCat(cat, this.turns); PuzAudio.sfx('uiTab'); }
          if (r.catPath) { jobs.push(this.follow(cat, r.catPath, ms)); if (r.box == null) PuzAudio.sfx('uiTab'); }
          if (r.box != null) { PuzAudio.sfx('gzElEarth'); jobs.push(this.follow(this.$(`[data-b="${r.box}"]`), r.boxPath, ms * .8)); }
          this.state = r.state;
          await Promise.all(jobs); if (gone()) return;
          await this.wait(ms * .25); if (gone()) return;
          continue;
        }
        this.state = r.state; this.drawBoard({}, ms);
        this.noise(op, r, ms);
        if (r.bump) return this.fail(at, `${r.bump}。停在紅色的那一塊。`);
        await this.wait(ms * (r.up ? .3 : this.PACE[this.game] || 1.2)); if (gone()) return;
        if (r.end) break;
      }
      const nx = G.next && G.next(this.level, this.state);
      if (!nx) break;
      this.say('這一題過了,同一份程式換下一題。', 'good'); PuzAudio.sfx('uiOpen');
      await this.wait(ms * 3); if (gone()) return;
      this.state = nx; this.last = null; this.drawBoard();
      await this.wait(ms * 1.5); if (gone()) return;
    }
    this.busy = false; this.stepping = false;
    this.paint();
    if (G.won(this.level, this.state)) return this.win();
    this.fails++; this.paint(); ArcMeta.saveLocal();
    this.say(G.miss(this.level, this.state), 'bad'); PuzAudio.sfx('denied');
  },
  PACE: { duel: 2.4, pen: 1.1, tile: 2.2, music: 1.25, guard: 1.5, sort: 1.4 },   // 一塊拼圖停多久(乘上基本速度)
  noise(op, r, ms) {
    const S = n => PuzAudio.sfx(n), g = this.game;
    if (g === 'music') { if (r.note) PuzAudio.note(r.note, ms / 700); return; }
    if (g === 'duel') {
      S(r.dealt === 3 ? 'hitHeavy' : r.dealt ? 'hit' : r.blocked ? 'resisted' : op === 'G' ? 'shield' : 'ultCharge');
      if (r.hurt) S('hurt');
      if (r.rage) this.say('怪獸換招了!');
      return;
    }
    S(r.bump ? 'resisted' : op === 'D' || r.job ? 'runeCarve' : g === 'tile' ? 'gzElEarth' : r.gotKey ? 'runeGlow' : r.swap ? 'tarotFlip' : 'uiTab');
  },
  fail(at, msg) {
    this.busy = false; this.stepping = false; this.fails++; this.paint(); ArcMeta.saveLocal();
    const el = this.strip.querySelector(`[data-p="${at.join()}"]`);
    if (el) el.classList.add('is-wrong');
    this.say(msg, 'bad'); PuzAudio.sfx('denied');
  },
  win() {
    if (this.lead != null) { this.say('做對了。', 'good'); PuzAudio.sting('waveClear'); return this.openModal('led'); }
    const l = this.level, d = this.data(), n = PuzRules.size(this.prog), old = d.lv[l.id] || [0, 0], hadNext = this.open_(this.game, this.ch + 1);
    const bits = 1 | (n <= l.t ? 2 : 0) | (this.tries === 1 ? 4 : 0);
    const rec = [old[0] | bits, old[1] ? Math.min(old[1], n) : n];
    if (this.tries === 1) d.first++;
    d.lv[l.id] = rec;
    /* 有進步才寫雲端,重玩一樣的成績只存本機 */
    if (rec[0] !== old[0] || rec[1] !== old[1]) ArcMeta.save(); else ArcMeta.saveLocal();
    this.fails = 0;
    this.won = true; this.tried(l.id, false);
    /* 過關的程式不留草稿:下次打開從空的開始,重新想一次 */
    const dr = this.drafts(); delete dr[l.id];
    try { localStorage.setItem(this.draftKey(), JSON.stringify(dr)); } catch (e) { /* 存不了就算了 */ }
    this.result = { bits, all: rec[0], n, opened: this.ch + 1 < this.chapters(this.game).length && !hadNext && this.open_(this.game, this.ch + 1) };
    this.checkAch();
    this.say('過關了。', 'good');
    PuzAudio.sting(bits === 7 ? 'floorClear' : 'waveClear');
    this.openModal('win');
  },

  /* 成就(3.42.0):過關、賽車棋贏電腦之後看一次 ARC_ACHIEVEMENTS 裡 game: 'puzzle' 的;只給徽章,不送星塵。學生模擬不算 */
  checkAch() {
    try {
      if (StudentApp.preview || typeof ArcMeta === 'undefined' || !ArcMeta.checkAch) return;
      const got = ArcMeta.checkAch('puzzle', null);
      if (got.length) toast(`🏆 解鎖成就「${got.map(a => a.name).join('」「')}」`);
    } catch (e) { /* 成就出錯不影響遊戲 */ }
  },

  /* ════════ 視窗 ════════ */
  openModal(k) { this._back = document.activeElement; this.modal = k; if (k !== 'win') PuzAudio.sfx('uiOpen'); this.showModal(); },
  closeModal() {
    if (!this.modal) return;
    const was = this.modal;
    this.modal = null; PuzAudio.sfx('uiClose'); this.showModal();
    if (was === 'mode' || was === 'raceEnd') return this.go('levels');
    /* 3.42.0:第一次玩賽車棋先看玩法,關掉玩法才選對手(以前玩法視窗被選對手蓋掉,看不到) */
    if (was === 'help' && this._helpThenMode) { this._helpThenMode = false; return this.openModal('mode'); }
    if (was === 'led') return this.go('levels');
    if (was === 'win') { this.reset(); this.paint(); this.say(this.tip()); }
    if (this._back && this._back.isConnected) this._back.focus({ preventScroll: true });
  },
  showModal() {
    this.stage.inert = !!this.modal;
    if (!this.modal) { this.over.innerHTML = ''; return; }
    const F = { help: () => this.helpHtml(), pause: () => this.pauseHtml(), win: () => this.winHtml(), led: () => ['會用「如果」了', `<p>${this.level.done}</p><div class="pz-row"><button class="pz-line" data-do="lead">再看一次</button><button class="pz-big" data-first data-do="leadGo">換我排第 ${this.leadTo + 1} 關</button></div>`], sound: () => this.soundHtml(), ...PuzRace.MODALS };
    const [title, body, cls] = F[this.modal]();
    this.over.innerHTML = `<div class="gs-modal"><div class="pz-panel is-${this.modal} ${cls || ''}" role="dialog" aria-modal="true" aria-labelledby="pzMt">
      <header><h3 id="pzMt">${title}</h3><button class="gs-x" data-do="close" aria-label="關閉">${PuzArt.icon(this.ICO.x, 20)}</button></header><div class="pz-panel-body">${body}</div></div></div>`;
    const f = this.over.querySelector('[data-first]') || this.over.querySelector('.pz-big') || this.over.querySelector('.gs-x');
    if (f) f.focus({ preventScroll: true });
  },
  helpHtml() {
    if (this.view === 'home') return ['怎麼玩', `<ol class="pz-how">
        <li><b>看</b><span>整張圖一次看完,沒有時間限制。</span></li>
        <li><b>排</b><span>點拼圖或拖上去,排成一排。</span></li>
        <li><b>跑</b><span>按執行,從第一塊照順序做到最後一塊。</span></li>
        <li><b>改</b><span>出錯的那一塊會變紅,從那裡往前找原因。</span></li></ol>
      <p class="pz-note">三顆星分開拿:過關、拼圖不超過目標、打開關卡後第一次執行就成功。一章過了四分之三的關卡,下一章就會打開。星星只是闖關進度,不會影響積分和守護獸。</p>
      <div class="pz-row"><button class="pz-big" data-do="close">知道了</button></div>`];
    const i = this.INFO[this.game];
    return [i.name, `<ol class="pz-how">${i.help.map(([a, b]) => `<li><b>${a}</b><span>${b}</span></li>`).join('')}</ol>
      <div class="pz-row"><button class="pz-big" data-do="close">開始</button></div>`];
  },
  pauseHtml() {
    return ['暫停', `<div class="pz-menu">
      <button class="pz-big" data-do="close">繼續</button>
      <button class="pz-line" data-do="help">規則說明</button>
      <button class="pz-line" data-do="fast" aria-pressed="${this.fast()}">走快一點:${this.fast() ? '開' : '關'}</button>
      <button class="pz-line" data-do="sound">聲音:${PuzAudio.on() ? '開' : '關'}</button>
      <button class="pz-line" data-do="levels">回到選關</button></div>`];
  },
  soundHtml() {
    const v = PuzAudio.vols(), on = PuzAudio.on();
    const row = (k, label) => `<label class="pz-vol"><span>${label}</span><input type="range" min="0" max="100" step="5" value="${Math.round(v[k] * 100)}" ${on ? '' : 'disabled'} oninput="PuzAudio.vol('${k}', this.value)"></label>`;
    return ['聲音', `<div class="pz-menu"><button class="pz-big" data-do="soundOn" aria-pressed="${on}">聲音${on ? '開著,點一下關掉' : '關著,點一下打開'}</button></div>
      ${row('music', '背景音樂')}${row('sfx', '音效')}<p class="pz-note">只記在這一台裝置上,和其他遊戲共用。在教室裡記得戴耳機。</p>`];
  },
  winHtml() {
    const r = this.result, l = this.level, less = r.n < l.t;
    const li = (bit, t) => `<li class="${r.bits & bit ? 'is-on' : ''}">${PuzArt.star(r.bits & bit)}<span>${t}${!(r.bits & bit) && r.all & bit ? '<small>之前拿到了</small>' : ''}</span></li>`;
    const nx = this.nextLevel();
    return [less ? '比目標還少!' : '過關', `<ul class="pz-win">${li(1, this.INFO[this.game].win)}${li(2, `用了 ${r.n} 塊,目標 ${l.t} 塊`)}${li(4, '第一次執行就成功')}</ul>
      ${r.opened ? `<p class="pz-note is-good">第 ${this.ch + 2} 章打開了</p>` : ''}
      <div class="pz-row"><button class="pz-line" data-do="again">重新排一次</button><button class="pz-big" data-first data-do="${nx ? 'next' : 'levels'}">${nx ? '下一關' : '回到選關'}</button></div>`];
  }
};

/* ---------- 大廳的卡片 ---------- */
ARC_GAMES.push({
  id: 'puzzle', name: '拼圖指揮隊', icon: '🧩', ready: true,
  tags: ['推箱子', '對戰', '音樂', '雙人', '邏輯'],
  blurb: '把前進、左轉、重複這些拼圖排成一排,指揮石虎推箱子、躲守衛、種菜、彈音樂,一共九款。先在腦中想好再執行!',
  shelfNote: '開啟遊戲大廳的「拼圖指揮隊」(推箱子、守護獸對戰、畫圖機、花磚工廠、音樂盒、躲守衛、小農場、排隊小隊長、賽車棋,共九款)。',
  /* 每一款自己的開關(設定 → 功能開關) */
  parts() { return Object.entries(PuzGame.INFO).map(([id, i]) => ({ id, name: i.name, hint: i.sub })); },
  cover() {
    return `<div class="arc-cover is-puzzle" aria-hidden="true"><img class="arc-cover-bg" src="${ART_BASE}arcade/puz/cover.webp" alt="" onerror="this.nextElementSibling.style.display = ''; this.remove()"><svg style="display:none" viewBox="0 0 320 180">
      ${['F', 'N', 'R', 'A'].map((o, i) => `<g class="pz-cv p${o}" transform="translate(${40 + i * 62} 26) rotate(${[-6, 4, -3, 6][i]} 26 26)"><rect width="52" height="52" rx="10"/><g transform="translate(12 12) scale(1.16)"><path d="${PuzArt.OPS[o].d}"/></g></g>`).join('')}
      <g transform="translate(112 118) rotate(90) scale(1.35)">${PuzArt.CAT}</g>
      <g transform="translate(186 118)"><rect class="pm-crate" x="-26" y="-26" width="52" height="50" rx="5"/><path class="pm-lath" d="M-26-9h52M-26 8h52"/><rect class="pm-label" x="-9" y="-14" width="18" height="24" rx="2"/><path class="pm-up" d="M0 5v-13M-5-3l5-5 5 5"/></g></svg></div>`;
  },
  progress() {
    if (!ArcMeta.data) return '';
    const t = Object.keys(PuzGame.INFO).filter(g => !PuzGame.shut(g)).map(g => PuzGame.tally(g)), n = t.reduce((a, x) => a + x.done, 0);
    return n ? `過了 ${n} / ${t.reduce((a, x) => a + x.all, 0)} 關 · ${t.reduce((a, x) => a + x.stars, 0)} 顆星` : '還沒開始';
  },
  page(app, pending) { PuzGame.page(app, pending); },
  open() { PuzGame.enter(); }
});
