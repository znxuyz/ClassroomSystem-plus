/* ============================================================
   三座熔爐的模型、圖示、聲音(3.95.0)
   ────────────────────────────────────────────
   素材在美術庫 site/arcade/forge-v1/(GPT 製作,不放進這個公開的 repo),照其他美術一樣走 ART_BASE:
     forge.js   window.ArcForgeArt.create(THREE, kind, { low, reduced }) → { group, update(秒), activate(), dispose() }
     *.svg      upgrade / fusion / reforge / book / lock / unlock / refresh
     *.wav      upgrade / fusion / reforge / open / error / lock / unlock / refresh
   載不到:模型換成這裡用基本形狀搭的爐子,圖示換成 emoji,聲音就不放;玩法照樣能用。
   聲音接在 SoundKit 的音效那一條,跟著遊戲的音量和靜音走。
   ============================================================ */

const ArcForgeKit = {
  BASE: 'arcade/forge-v1/',
  EMOJI: { upgrade: '🔆', fusion: '🔮', reforge: '🔨', book: '📖', lock: '🔒', unlock: '🔓', refresh: '🔄' },
  HIT: 0.36,      // 啟動動畫的重點(爐子敲下去那一下),秒
  LEN: 1.2,       // 啟動動畫多長
  _buf: {},

  url(f) { return (typeof ART_BASE === 'string' ? ART_BASE : 'assets/') + this.BASE + f; },
  reduced() { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } },
  ico(name) { return ArcUI.iconImg(this.url(name + '.svg'), this.EMOJI[name] || '✦'); },

  /* 模型程式:第一次走進有熔爐的那一層才載 */
  load() {
    if (typeof window !== 'undefined' && window.ArcForgeArt) return Promise.resolve(true);
    if (typeof PetRoom === 'undefined' || !PetRoom.loadJs) return Promise.resolve(false);
    return PetRoom.loadJs(this.url('forge.js')).then(ok => !!(ok && window.ArcForgeArt)).catch(() => false);
  },

  /* ---------- 聲音 ---------- */
  buf(name, ctx) {
    return this._buf[name] || (this._buf[name] = fetch(this.url(name + '.wav')).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
      .then(ab => new Promise((ok, no) => ctx.decodeAudioData(ab, ok, no))).catch(() => { delete this._buf[name]; return null; }));
  },
  play(name) {
    try {
      const K = typeof SoundKit !== 'undefined' ? SoundKit : null;
      if (!K || !K.isOn || !K.isOn() || !K.out || typeof fetch === 'undefined') return;
      const o = K.out();
      if (!o || !o.ctx || !o.ctx.decodeAudioData) return;
      this.buf(name, o.ctx).then(b => {
        if (!b || !K.isOn()) return;
        const s = o.ctx.createBufferSource(), g = o.ctx.createGain();
        s.buffer = b; g.gain.value = 0.8; s.connect(g); g.connect(o.sfx);
        s.onended = () => { try { g.disconnect(); } catch (e) { } };
        s.start();
      });
    } catch (e) { /* 聲音壞了照玩 */ }
  },
  /* 先把這座爐子要用的聲音拿下來,按下去才跟得上動畫 */
  warm(kind) {
    try {
      const K = typeof SoundKit !== 'undefined' ? SoundKit : null, o = K && K.isOn && K.isOn() && K.out && K.out();
      if (o && o.ctx && typeof fetch !== 'undefined') [kind, 'open', 'error'].forEach(n => this.buf(n, o.ctx));
    } catch (e) { }
  },

  /* ---------- 替代模型:圓台、三根柱子、中間一顆浮著的晶體(沒有圖、或低階裝置載不到時) ---------- */
  fallback(T, kind, col) {
    const g = new T.Group(), std = (c, e) => new T.MeshStandardMaterial({ color: c, roughness: 0.7, flatShading: true, emissive: e || 0, emissiveIntensity: e ? 0.7 : 0 });
    const stone = std(0x38374d), gold = std(0xd8a265), gem = std(col, col);
    const add = (geo, m, x, y, z) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; };
    add(new T.CylinderGeometry(1.45, 1.65, 0.35, 12), stone, 0, 0.18, 0);
    add(new T.CylinderGeometry(0.6, 0.9, 0.9, 8), stone, 0, 0.8, 0);
    add(new T.CylinderGeometry(0.95, 0.6, 0.25, 12), gold, 0, 1.35, 0);
    for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283 + 0.5; add(new T.CylinderGeometry(0.1, 0.16, 1.7, 6), gold, Math.sin(a) * 1.15, 1.1, Math.cos(a) * 1.15); }
    const core = add(kind === 'reforge' ? new T.BoxGeometry(0.7, 0.45, 0.45) : new T.OctahedronGeometry(0.36), gem, 0, 2.15, 0);
    let t0 = -9, now = 0;
    return { group: g, activate() { t0 = now; }, dispose() { },
      update: t => { now = t; const a = t - t0, k = a < 1.2 ? Math.sin(Math.PI * a / 1.2) : 0; core.rotation.y = t * 0.8 + k * 6; core.position.y = 2.15 + Math.sin(t * 1.6) * 0.07 + k * 0.35; core.scale.setScalar(1 + k * 0.5); } };
  }
};

Object.assign(ArcGame, {
  /* 03c buildProp 叫的:g 是房間中間的群組。先放替代模型,正式模型載好就換上去(人還在這一間才換) */
  buildKiln(g, room, col) {
    const T = THREE, kind = room.kiln;
    const use = art => {
      this.dropKiln();
      const fn = t => { try { art.update(t); } catch (e) { this.dropKiln(); } };
      const anim = this._art && this._art.anim;
      this._kiln = { art, anim, fn, kind, room: room.id };
      g.add(art.group);
      if (anim) anim.push(fn);
      fn(this.time || 0);
    };
    const make = () => window.ArcForgeArt.create(T, kind, { low: this.gfx === 'low' || !!this.low, reduced: ArcForgeKit.reduced() });
    const real = typeof window !== 'undefined' && window.ArcForgeArt;
    try { use(real ? make() : ArcForgeKit.fallback(T, kind, col)); } catch (e) { use(ArcForgeKit.fallback(T, kind, col)); }
    if (!real) ArcForgeKit.load().then(ok => {
      if (!ok || !this._kiln || !g.parent || this.room !== room) return;
      try { use(make()); } catch (e) { /* 留著替代模型 */ }
    });
    ArcForgeKit.warm(kind);
    this._specialLights = [{ x: 0, z: 0.3, r: 6, rgb: [(col >> 16) & 255, (col >> 8) & 255, col & 255].join(','), a: 0.24 }];
  },

  /* 換房間、重建房間、離開地下城:先從動畫清單拿掉再釋放 */
  dropKiln() {
    const k = this._kiln;
    if (!k) return;
    this._kiln = null;
    if (k.anim) { const i = k.anim.indexOf(k.fn); if (i >= 0) k.anim.splice(i, 1); }
    const gr = k.art.group;
    try { k.art.dispose(); } catch (e) { }
    if (gr && gr.parent) gr.parent.remove(gr);
    if (gr) this.disposeTree(gr);
  },

  kilnActivate() { const k = this._kiln; if (k) try { k.art.activate(); } catch (e) { } }
});
