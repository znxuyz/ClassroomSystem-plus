/* ============================================================
   施放範圍提示(ArcAim)
   選好牌、還沒放出去的時候,地上畫一層淡淡的灰色:
   這一招會往哪個方向、打多遠、打多大一片。
   - 形狀來自 01e-cast-shapes.js(tools/build-cast-shapes.mjs 試放每一招記下來的),
     這裡只負責畫,不碰任何判定。
   - 跟著 ArcGame.aim() 轉:自動吸附的那隻怪;手機平板按住放招鈕拖曳時 = 拖的方向。
   - 學生可以在「遊戲設定 → 施放範圍」關掉(ArcMeta.data.aimHint,沒設過 = 開)。
   形狀格式(以「面向 +z」為準,出手點在原點):
     ['c',x,z,r]          圓形範圍
     ['l',x,z,ang,len,w]  直線(子彈、衝撞、雷射)
     ['s',x,z,ang,R,W]    扇形(揮砍),W 是整個角度
     ['k',range,width]    只鎖定這個錐形裡最近的怪,width 是半角
     ['n',r]              自動鎖定 r 以內最近的怪
     ['o',r,w]            繞著自己轉的球:半徑 r、寬 ±w 的一圈環
     ['a']                打整個房間(畫一大片)
     []                   只作用在自己身上(補血、加速…)
   ============================================================ */
const ArcAim = {
  _scene: null,     // 目前畫在哪個場景(換局會換新場景,快取就要整個重來)
  _root: null,      // 掛在場景上的那一組
  _cache: {},       // fx → THREE.Group
  _cur: null,       // 正在顯示的 fx

  on() { return !(typeof ArcMeta !== 'undefined' && ArcMeta.data && ArcMeta.data.aimHint === false); },

  /* 現在要顯示哪一招的範圍;不該顯示就回 null */
  want(G) {
    if (!this.on() || !G.opt || !G.sel || !G.sel.length || G.paused) return null;
    if (G.phase === 'intro' || G.phase === 'dead' || G.phase === 'pick' || G.phase === 'done') return null;
    if (typeof ArcUI !== 'undefined' && ArcUI.modalOpen && ArcUI.modalOpen()) return null;
    const rc = G.recipe();
    return rc && rc.def && rc.def.fx ? rc.def.fx : null;
  },

  /* 一個多邊形(local xz 座標)→ 淡灰填色 + 亮一點的外框 */
  poly(pts, dim) {
    const T = THREE, g = new T.Group();
    const shape = new T.Shape(pts.map(p => new T.Vector2(p[0], p[1])));
    const geo = new T.ShapeGeometry(shape);
    geo.rotateX(Math.PI / 2);             // 平面的 y 變成地面的 z
    const fill = new T.Mesh(geo, new T.MeshBasicMaterial({ color: 0xcfd3dc, transparent: true,
      opacity: dim ? 0.07 : 0.17, side: T.DoubleSide, depthWrite: false }));
    const line = new T.LineLoop(new T.BufferGeometry().setFromPoints(pts.map(p => new T.Vector3(p[0], 0.01, p[1]))),
      new T.LineBasicMaterial({ color: 0xe6e9f0, transparent: true, opacity: dim ? 0.3 : 0.6, depthWrite: false }));
    fill.renderOrder = line.renderOrder = 2;
    g.add(fill); g.add(line);
    return g;
  },

  circle(x, z, r, dim) {
    const n = Math.max(24, Math.min(64, Math.round(r * 10))), pts = [];
    for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2; pts.push([x + r * Math.sin(t), z + r * Math.cos(t)]); }
    return this.poly(pts, dim);
  },

  /* 從 (x,z) 出發、朝 ang 的扇形;半角 half */
  sector(x, z, ang, R, half, dim) {
    const n = Math.max(8, Math.round(half * 16)), pts = [[x, z]];
    for (let i = 0; i <= n; i++) { const t = ang - half + 2 * half * i / n; pts.push([x + R * Math.sin(t), z + R * Math.cos(t)]); }
    return this.poly(pts, dim);
  },

  /* 一圈環(繞身旋轉的球打得到的地方);內圈太小就畫實心圓 */
  ring(r, w) {
    const ri = r - w, ro = r + w;
    if (ri < 0.3) return this.circle(0, 0, ro);
    const T = THREE, g = new T.Group(), n = Math.max(32, Math.min(72, Math.round(ro * 12)));
    const outer = [], inner = [];
    for (let i = 0; i < n; i++) {
      const t = i / n * Math.PI * 2;
      outer.push([ro * Math.sin(t), ro * Math.cos(t)]);
      inner.push([ri * Math.sin(t), ri * Math.cos(t)]);
    }
    const shape = new T.Shape(outer.map(p => new T.Vector2(p[0], p[1])));
    shape.holes.push(new T.Path(inner.slice().reverse().map(p => new T.Vector2(p[0], p[1]))));
    const geo = new T.ShapeGeometry(shape);
    geo.rotateX(Math.PI / 2);
    const fill = new T.Mesh(geo, new T.MeshBasicMaterial({ color: 0xcfd3dc, transparent: true,
      opacity: 0.17, side: T.DoubleSide, depthWrite: false }));
    fill.renderOrder = 2;
    g.add(fill);
    [outer, inner].forEach(pts => {
      const l = new T.LineLoop(new T.BufferGeometry().setFromPoints(pts.map(p => new T.Vector3(p[0], 0.01, p[1]))),
        new T.LineBasicMaterial({ color: 0xe6e9f0, transparent: true, opacity: 0.6, depthWrite: false }));
      l.renderOrder = 2;
      g.add(l);
    });
    return g;
  },

  line(x, z, ang, len, w) {
    const s = Math.sin(ang), c = Math.cos(ang), h = Math.max(0.25, w / 2);
    const px = c * h, pz = -s * h;          // 跟前進方向垂直的半寬
    return this.poly([[x + px, z + pz], [x - px, z - pz], [x - px + s * len, z - pz + c * len], [x + px + s * len, z + pz + c * len]]);
  },

  build(fx) {
    const T = THREE, g = new T.Group();
    const list = (typeof ARC_CAST_SHAPES !== 'undefined' && ARC_CAST_SHAPES[fx]) || [];
    const real = list.filter(s => 'clsoa'.includes(s[0]));
    list.forEach(s => {
      if (s[0] === 'a') g.add(this.circle(0, 0, 14));
      else if (s[0] === 'o') g.add(this.ring(s[1], s[2]));
      else if (s[0] === 'c') g.add(this.circle(s[1], s[2], s[3]));
      else if (s[0] === 'l') g.add(this.line(s[1], s[2], s[3], s[4], s[5]));
      else if (s[0] === 's') g.add(this.sector(s[1], s[2], s[3], s[4], s[5] / 2));
      else if (s[0] === 'k') g.add(this.sector(0, 0, 0, s[1], s[2], true));
      else if (s[0] === 'n' && !real.length) g.add(this.circle(0, 0, s[1], true));
    });
    if (!list.length) g.add(this.circle(0, 0, 1.1));   // 只作用在自己身上:腳下一圈
    g.visible = false;
    return g;
  },

  /* 每一幀(在畫面算圖之前)呼叫 */
  update(G) {
    if (!G.scene || typeof THREE === 'undefined') return;
    if (this._scene !== G.scene) {         // 換了新場景:舊的跟著舊場景一起丟掉
      this._scene = G.scene; this._cache = {}; this._cur = null;
      this._root = new THREE.Group();
      this._root.name = 'arc-aim';
      G.scene.add(this._root);
    }
    const fx = this.want(G);
    if (fx !== this._cur) {
      if (this._cur && this._cache[this._cur]) this._cache[this._cur].visible = false;
      if (fx && !this._cache[fx]) { this._cache[fx] = this.build(fx); this._root.add(this._cache[fx]); }
      if (fx) this._cache[fx].visible = true;
      this._cur = fx;
    }
    if (!fx) return;
    this._root.position.set(G.p.x, 0.07, G.p.z);
    this._root.rotation.y = G.aim();
  },

  toggle() {
    if (typeof ArcMeta === 'undefined' || !ArcMeta.data) return;
    ArcMeta.data.aimHint = !this.on();
    ArcMeta.save();
    if (typeof ArcUI !== 'undefined' && ArcUI._modal === 'settings') ArcUI.settings();
  }
};

/* 掛在畫面更新上:先擺好提示,再讓原本的 draw 算圖 */
(function () {
  const orig = ArcGame.draw;
  ArcGame.draw = function () {
    try { ArcAim.update(this); } catch (e) { console.warn('ArcAim', e); }
    return orig.apply(this, arguments);
  };
})();
