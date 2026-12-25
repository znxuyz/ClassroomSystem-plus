/* ============================================
   拼圖指揮隊 · 賽車棋(規則、電腦對手、一輪一輪的流程)
   ────────────────────────────────────────────
   兩台車同時跑。每一輪兩邊各自偷偷排 5 塊,排好一起翻開執行,直到有人衝過終點。
   可以和電腦比,也可以兩個人輪流用同一台裝置排(排的時候對方不能看)。
   編輯器、棋盤借用 PuzGame(view 還是 'play'),這裡只管賽車棋自己的事。

   規則:F 前進一格、O 快衝兩格(一輪最多 2 塊)、L R 轉彎、j 在腳下放油漬(一輪最多 1 塊)。
     撞牆 = 停在原地。兩台車要進同一格、或擦身對換 = 都停在原地。
     開進油漬 = 停下來,而且下一塊拼圖不會動,油漬就不見了。
============================================ */
const PuzRace = {
  PER: 5, ROUNDS: 12, LIMIT: { O: 2, j: 1 },
  l: null, s: null, mode: 'cpu', turn: 0, progs: null, clean: [true, true],

  /* ════════ 規則(不碰畫面) ════════ */
  begin(l) {
    const cars = ['1', '2'].map(k => { const y = l.map.findIndex(r => r.includes(k)); return { x: l.map[y].indexOf(k), y, d: 0, skip: false }; });
    return { cars, oil: [], round: 1 };
  },
  /* 每一格、每個方向離終點還要幾拍(不算油漬和對手);電腦選路、最後比遠近都用它 */
  far(l) {
    if (this._far && this._far.l === l) return this._far.m;
    const w = l.map[0].length, road = (x, y) => l.map[y] && l.map[y][x] && l.map[y][x] !== '#', m = new Map(), key = (x, y, d) => (y * w + x) * 4 + d;
    const rev = new Map(), q = [], link = (a, b) => { if (!rev.has(b)) rev.set(b, []); rev.get(b).push(a); };
    l.map.forEach((r, y) => [...r].forEach((c, x) => {
      if (c === '#') return;
      for (let d = 0; d < 4; d++) {
        const k = key(x, y, d), X = x + PuzRules.DX[d], Y = y + PuzRules.DY[d];
        if (c === 'o') { m.set(k, 0); q.push(k); }
        link(k, key(x, y, (d + 1) % 4)); link(k, key(x, y, (d + 3) % 4));
        if (road(X, Y)) link(k, key(X, Y, d));
      }
    }));
    for (let i = 0; i < q.length; i++) for (const p of rev.get(q[i]) || []) if (!m.has(p)) { m.set(p, m.get(q[i]) + 1); q.push(p); }
    this._far = { l, m };
    return m;
  },
  dist(l, c) { return this.far(l).get((c.y * l.map[0].length + c.x) * 4 + c.d); },
  /* 一拍:回傳 [{ state, crash, slip, wall }…](快衝有兩小步)和 win(1、2、3 = 同時到) */
  beat(l, s0, ops) {
    let s = { ...s0, cars: s0.cars.map(c => ({ ...c })), oil: s0.oil.slice() };
    const frames = [], run = ops.map((op, i) => { const c = s.cars[i]; if (c.skip) { c.skip = false; return 0; } if (op === 'L' || op === 'R') c.d = (c.d + (op === 'L' ? 3 : 1)) % 4; if (op === 'j') s.oil.push({ x: c.x, y: c.y }); return op === 'F' ? 1 : op === 'O' ? 2 : 0; });
    for (let k = 0; k < Math.max(1, ...run); k++) {
      const f = { crash: false, slip: [], wall: [] }, cars = s.cars.map(c => ({ ...c }));
      const to = cars.map((c, i) => {
        if (run[i] <= k) return null;
        const p = { x: c.x + PuzRules.DX[c.d], y: c.y + PuzRules.DY[c.d] };
        if ((l.map[p.y] || '')[p.x] === '#' || !(l.map[p.y] || '')[p.x]) { run[i] = 0; f.wall.push(i); return null; }
        return p;
      });
      const same = (a, b) => a && b && a.x === b.x && a.y === b.y, [a, b] = cars;
      if (same(to[0], to[1]) || (same(to[0], b) && (!to[1] || same(to[1], a))) || (same(to[1], a) && !to[0])) { f.crash = true; run[0] = run[1] = 0; to[0] = to[1] = null; }
      let oil = s.oil;
      to.forEach((p, i) => {
        if (!p) return;
        cars[i].x = p.x; cars[i].y = p.y;
        if (oil.some(o => same(o, p))) { oil = oil.filter(o => !same(o, p)); cars[i].skip = true; run[i] = 0; f.slip.push(i); }
      });
      s = { ...s, cars, oil }; f.state = s; frames.push(f);
      const win = cars.reduce((n, c, i) => n + ((l.map[c.y] || '')[c.x] === 'o' ? i + 1 : 0), 0);
      if (win) return { frames, state: s, win };
    }
    return { frames, state: s, win: 0 };
  },
  /* 電腦:試過所有 5 塊的排法,挑跑完離終點最近的。前三張賽道偶爾會排錯一塊 */
  think(l, s, i, rnd = Math.random) {
    let best = [], score = 1e9;
    const alone = { ...s, cars: s.cars.map(c => ({ ...c })) }, OP = ['F', 'O', 'L', 'R'];
    const dfs = (st, prog, dash) => {
      const c = st.cars[i], done = l.map[c.y][c.x] === 'o';
      if (done || prog.length === this.PER) {
        const v = this.dist(l, c) + (done ? prog.length / 10 - 1 : 0) + (c.skip ? 1 : 0);
        if (v < score - 1e-9) { score = v; best = [prog]; } else if (Math.abs(v - score) < 1e-9 && best.length < 40) best.push(prog);
        return;
      }
      for (const op of OP) {
        if (op === 'O' && dash >= this.LIMIT.O) continue;
        const c2 = { ...c }, sim = { ...st, cars: st.cars.map((q, j) => j === i ? c2 : { x: -9, y: -9, d: 0 }) }, ops = ['W', 'W'];
        ops[i] = op;
        dfs(this.beat(l, sim, ops).state, prog + op, dash + (op === 'O'));
      }
    };
    dfs(alone, '', 0);
    let p = [...best[rnd() * best.length | 0]];
    const k = PUZ_LEVELS.race[0].levels.indexOf(l), other = this.dist(l, s.cars[1 - i]), mine = this.dist(l, s.cars[i]);
    /* 兩台車靠很近:有時先讓一拍,不然兩邊都走最短的路會一直撞在一起 */
    const [a, b] = s.cars, near = Math.abs(a.x - b.x) + Math.abs(a.y - b.y) < 5;
    if (near && rnd() < .5) p = ['W', ...p].slice(0, this.PER);
    else if (k < 3 && rnd() < .4) p[rnd() * p.length | 0] = 'W';
    else if (mine < other && rnd() < .5 && p.length === this.PER) { p.splice(rnd() * 3 | 0, 0, 'j'); p.pop(); }
    return p;
  },

  /* ════════ 流程 ════════ */
  start(mode) {
    const G = PuzGame;
    this.l = G.level; this.mode = mode; this.s = this.begin(this.l); this.turn = 0; this.progs = [[], []]; this.clean = [true, true];
    G.modal = null; G.view = 'play';
    this.plan(0);
    G.show();
  },
  plan(i) {
    const G = PuzGame;
    this.turn = i; G.prog = []; G.past = []; G.sel = null; G.caret = { c: [], i: 0 }; G.state = this.s;
  },
  who(i) { return this.mode === 'cpu' ? (i ? '電腦' : '你') : `${i + 1} 號`; },
  tip() { return `第 ${this.s.round} 輪,${this.mode === 'cpu' ? '你開 1 號車' : `輪到 ${this.turn + 1} 號排`}。最多 ${this.PER} 塊,想想對方會走哪裡。`; },
  /* 一輪裡數量有限的拼圖用完了沒 */
  spent(op) { return !!this.LIMIT[op] && PuzGame.prog.filter(x => x === op).length >= this.LIMIT[op]; },
  ready() {
    const G = PuzGame;
    this.progs[this.turn] = G.prog.slice();
    if (this.mode === 'two' && this.turn === 0) { this.plan(1); G.reset(); G.paint(); G.openModal('swap'); return; }
    if (this.mode === 'cpu') this.progs[1] = this.think(this.l, this.s, 1);
    G.openModal('reveal');
  },
  async go() {
    const G = PuzGame, l = this.l, s0 = this.s, me = ++G.token;
    /* 跑到一半離開畫面:退回這一輪開始的樣子,回來重排 */
    const gone = () => { if (me === G.token && G.live()) return false; if (me === G.token) { G.stop(); this.s = s0; this.plan(0); } return true; };
    G.modal = null; G.showModal(); G.busy = true; G.prog = this.progs[0].slice(); G.sel = null; G.paint(); G.say('一起出發!');
    PuzAudio.sfx('waveStart');
    const ms = G.fast() ? 200 : 420, name = op => op === 'W' || !op ? '停著' : PuzArt.OPS[op].name;
    await G.wait(ms); if (gone()) return;
    for (let t = 0; t < this.PER; t++) {
      const ops = this.progs.map(p => p[t] || 'W');
      G.strip.querySelectorAll('.is-now').forEach(x => x.classList.remove('is-now'));
      const el = G.strip.querySelector(`[data-p="${t}"]`); if (el) el.classList.add('is-now');
      const r = this.beat(l, this.s, ops);
      let note = '';
      for (const f of r.frames) {
        G.state = this.s = f.state; G.drawBoard({}, ms);
        if (f.crash) { note = ',兩台車撞在一起,都停住了'; this.clean = [false, false]; PuzAudio.sfx('resisted'); }
        else if (f.slip.length) { note = `,${this.who(f.slip[0])}踩到油漬,下一塊不會動`; f.slip.forEach(i => { this.clean[i] = false; }); PuzAudio.sfx('denied'); }
        else PuzAudio.sfx('uiTab');
        G.say(`第 ${t + 1} 拍:${this.who(0)}${name(ops[0])}、${this.who(1)}${name(ops[1])}${note}`);
        await G.wait(ms); if (gone()) return;
      }
      await G.wait(ms); if (gone()) return;
      if (r.win) return this.end(r.win);
    }
    G.busy = false;
    if (this.s.round >= this.ROUNDS) { const [a, b] = this.s.cars.map(c => this.dist(l, c)); return this.end(a < b ? 1 : b < a ? 2 : 3); }
    this.s = { ...this.s, round: this.s.round + 1 };
    this.plan(0); G.reset(); G.paint(); G.say(this.tip());
    if (this.mode === 'two') G.openModal('swap');
  },
  end(win) {
    const G = PuzGame, l = this.l;
    G.busy = false; G.paint();
    const gap = this.dist(l, this.s.cars[1]);
    this.result = { win, bits: 0 };
    if (this.mode === 'cpu' && win === 1) {
      const d = G.data(), old = d.lv[l.id] || [0, 0], bits = 1 | (gap >= 4 ? 2 : 0) | (this.clean[0] ? 4 : 0);
      this.result.bits = bits;
      d.lv[l.id] = [old[0] | bits, old[1] ? Math.min(old[1], this.s.round) : this.s.round];
      if (d.lv[l.id].join() !== old.join()) ArcMeta.save(); else ArcMeta.saveLocal();
      G.checkAch();
    }
    PuzAudio.sting(this.mode === 'cpu' && win === 2 ? 'defeat' : 'waveClear');
    G.openModal('raceEnd');
  },

  /* ════════ 視窗 ════════ */
  MODALS: {
    mode() {
      return [PuzGame.level.name, `<ol class="pz-how"><li><b>排</b><span>兩邊各自偷偷排 5 塊,排好一起出發。</span></li><li><b>撞</b><span>兩台車要進同一格,就都停在原地。</span></li><li><b>滑</b><span>踩到油漬,下一塊拼圖不會動。</span></li></ol>
        <div class="pz-row"><button class="pz-line" data-do="raceTwo">兩個人比</button><button class="pz-big" data-do="raceCpu">和電腦比</button></div>`];
    },
    swap() {
      const i = PuzRace.turn;
      return [`換 ${i + 1} 號排`, `<p>把裝置交給 ${i + 1} 號,${2 - i} 號先不要看。</p><div class="pz-row"><button class="pz-big" data-do="close">我是 ${i + 1} 號,開始排</button></div>`];
    },
    reveal() {
      return ['都排好了', `<p>${PuzRace.mode === 'cpu' ? '電腦也排好了。' : '兩個人一起看!'}翻開之後就不能改了。</p><div class="pz-row"><button class="pz-big" data-do="raceGo">一起翻開</button></div>`];
    },
    raceEnd() {
      const r = PuzRace.result, cpu = PuzRace.mode === 'cpu', li = (b, t) => `<li class="${r.bits & b ? 'is-on' : ''}">${PuzArt.star(r.bits & b)}<span>${t}</span></li>`;
      const title = r.win === 3 ? '同時到,平手' : cpu ? (r.win === 1 ? '你贏了' : '電腦先到了') : `${r.win} 號贏了`;
      return [title, `${cpu ? `<ul class="pz-win">${li(1, '先到終點')}${li(2, '電腦還差 4 拍以上')}${li(4, '沒撞車、沒踩油漬')}</ul>` : `<p>一共跑了 ${PuzRace.s.round} 輪。</p>`}
        <div class="pz-row"><button class="pz-line" data-do="levels">換賽道</button><button class="pz-big" data-do="${cpu ? 'raceCpu' : 'raceTwo'}">再比一次</button></div>`];
    }
  },
  ACTS: { raceCpu() { PuzRace.start('cpu'); }, raceTwo() { PuzRace.start('two'); PuzGame.openModal('swap'); }, raceGo() { PuzRace.go(); } }
};
PuzRules.GAMES.race = { start: l => PuzRace.begin(l) };
