/* ============================================
   我的島 · 場景空間檢查(IslandCheck)
   ────────────────────────────────────────────
   蓋完島以後,把「每一樣東西放在哪、佔多大」(ctx.reg 登記的)拿來對照
   道路、設施、入口淨空、溪、橋,找出不合理的配置。
   開發與驗收用:StudentIsland._check() 回傳問題清單,
   StudentIsland._debugView(true) 在 3D 畫面上畫出道路中心線、保留範圍、入口、橋頭、河岸、包圍圈與問題點。

   每一種東西有自己的容許規則(KIND):
   · r   佔地半徑(樹是樹幹,用來判斷擋不擋路)
   · c   樹冠/上半部半徑(用來判斷擋不擋鏡頭看入口)
   · h   高度
   · road  'off' 不能碰到路面、'edge' 可以貼著路邊(路燈、長椅、花)、'on' 本來就在路上(橋、路面石板)
   · water true 可以在溪裡(蘆葦、溪石、橋)
   · low   矮的東西(草、花),入口淨空區裡允許
============================================ */
const IslandCheck = (() => {
  const TREE = { r: 0.32, c: 1.5, h: 4.2, road: 'off' };
  const KIND = {
    broad: TREE, poplar: { ...TREE, c: 0.9, h: 5 }, pine: { ...TREE, c: 1.2, h: 4.8 }, palm: { ...TREE, r: 0.25, c: 1.6 }, bamboo: { ...TREE, r: 0.5, c: 1.0 },
    blossom: TREE, olive: TREE, mush: { ...TREE, c: 1.2, h: 3 }, coral: { ...TREE, r: 0.5, c: 1.0, h: 2.6 }, crystal: { ...TREE, r: 0.5, c: 0.8, h: 2.6 },
    cycad: { ...TREE, c: 1.2, h: 2.4 }, fernTree: { ...TREE, c: 1.3, h: 3.4 }, birch: { ...TREE, c: 1.1 },
    bush: { r: 0.55, c: 0.7, h: 0.9, road: 'off' }, flowerBush: { r: 0.55, c: 0.7, h: 0.9, road: 'off' },
    rock: { r: 0.45, c: 0.5, h: 0.6, road: 'off' }, bigRock: { r: 0.9, c: 1.0, h: 1.2, road: 'off' }, cliffRock: { r: 0.9, c: 1.0, h: 1.4, road: 'off' },
    stack: { r: 1.2, c: 1.2, h: 4, road: 'off', water: true }, log: { r: 0.5, c: 0.5, h: 0.4, road: 'off' },
    fern: { r: 0.3, c: 0.4, h: 0.6, road: 'edge', low: true }, shroom: { r: 0.25, c: 0.3, h: 0.5, road: 'edge', low: true },
    grass: { r: 0.08, c: 0.1, h: 0.3, road: 'edge', low: true }, flower: { r: 0.08, c: 0.1, h: 0.25, road: 'edge', low: true },
    reed: { r: 0.15, c: 0.2, h: 1, road: 'edge', water: true, low: true },
    lamp: { r: 0.16, c: 0.3, h: 2.3, road: 'edge' }, bench: { r: 0.75, c: 0.75, h: 0.8, road: 'edge' }, flowerbed: { r: 0.85, c: 0.85, h: 0.7, road: 'edge' },
    signpost: { r: 0.15, c: 0.6, h: 2.5, road: 'edge' }, landmark: { r: 0.8, c: 0.9, h: 2, road: 'off' },
    bridge: { r: 0, c: 0, h: 0.6, road: 'on', water: true }, waterfall: { r: 1.6, c: 1.6, h: 2.2, road: 'off', water: true }
  };
  const kindOf = k => KIND[k] || { r: 0.5, c: 0.6, h: 1, road: 'off' };

  /* 道路保留範圍:路面一半的寬度 + 這一點點(路邊的植物不算擋路) */
  const ROAD_TOL = { off: 0.08, edge: -0.12, on: -99 };

  function run(ctx) {
    const { I, FAC, H } = ctx, out = [], add = (type, sev, o) => out.push({ type, sev, ...o });
    const curves = IslandWorld.pathCurves(ctx), pd = (x, y) => IslandWorld.pathDist(ctx, x, y);
    const FOOT = ctx.FOOT, rd = ctx.riverD;
    const riverHW = () => 1.25;   // 溪床(挖下去的那一段)的半寬;水面在 0.45~1.0
    const entr = FAC.filter(f => f.id !== 'dock');

    /* 1. 每一樣登記的東西:擋路、壓到設施、佔到入口、掉進溪裡 */
    for (const o of I.reg || []) {
      const k = kindOf(o.kind), r = o.r != null ? o.r : k.r;
      if (k.road !== 'on') {
        const d = pd(o.x, o.y) - r;
        if (d < ROAD_TOL[k.road] && !(o.onPlaza)) add('擋路', o.kind === 'grass' || o.kind === 'flower' ? 'low' : 'high', { id: o.id, kind: o.kind, x: o.x, y: o.y, d: +d.toFixed(2), note: `離路面 ${d.toFixed(2)} m` });
      }
      for (const f of entr) {
        if (o.fac === f.id) continue;
        const dc = Math.hypot(o.x - f.x, o.y - f.y) - r - FOOT[f.id];
        if (dc < -0.05 && k.road !== 'on') add('壓到設施', 'high', { id: o.id, kind: o.kind, x: o.x, y: o.y, fac: f.id, d: +dc.toFixed(2) });
        if (!k.low) {
          const de = Math.min(Math.hypot(o.x - f.ax, o.y - f.ay), segD(o.x, o.y, f.x, f.y - FOOT[f.id], f.ax, f.ay)) - r;
          if (de < 1.3 && o.fac !== f.id) add('入口不淨空', 'high', { id: o.id, kind: o.kind, x: o.x, y: o.y, fac: f.id, d: +de.toFixed(2) });
        }
      }
      if (rd && !k.water) {
        const dr = rd(o.x, o.y) - r - riverHW();
        if (dr < 0 && ctx.rnAt(o.x, o.y) < 0.98) add('在溪裡', 'high', { id: o.id, kind: o.kind, x: o.x, y: o.y, d: +dr.toFixed(2) });
      }
    }

    /* 2. 道路:有沒有穿過設施、有沒有接到入口、坡度、有沒有斷頭路 */
    const ends = [];
    curves.forEach((cv, ci) => {
      const p = cv.pts, a = p[0], b = p[p.length - 1];
      ends.push({ ci, x: a[0], y: a[1] }, { ci, x: b[0], y: b[1] });
      for (const f of entr) {
        for (let k = 0; k < p.length; k++) {
          const de = Math.hypot(p[k][0] - f.ax, p[k][1] - f.ay);
          if (de < 1.3) continue;   // 走到門口的最後一段
          const dc = Math.hypot(p[k][0] - f.x, p[k][1] - f.y) - FOOT[f.id] - cv.w * 0.5;
          if (dc < -0.1) { add('路穿過設施', 'high', { id: 'path#' + ci, fac: f.id, x: p[k][0], y: p[k][1], d: +dc.toFixed(2) }); break; }
        }
      }
      let worst = 0, wx = 0, wy = 0;
      for (let k = 1; k < p.length; k++) {
        if (cv.bridge && k >= cv.bridge.k0 && k <= cv.bridge.k1 + 1) continue;   // 橋上量橋面,不量溪床
        const s = Math.abs(H(p[k][0], p[k][1]) - H(p[k - 1][0], p[k - 1][1])) / (Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1]) || 1);
        if (s > worst) { worst = s; wx = p[k][0]; wy = p[k][1]; }
      }
      if (worst > 0.42) add('路太陡', 'mid', { id: 'path#' + ci, x: wx, y: wy, d: +worst.toFixed(2), note: `坡度 ${(worst * 100).toFixed(0)}%` });
      for (let k = 0; k < p.length; k++) if (ctx.rnAt(p[k][0], p[k][1]) > 0.985 && !cv.toSea) { add('路走進海裡', 'high', { id: 'path#' + ci, x: p[k][0], y: p[k][1] }); break; }
      // 過溪:要有橋,橋要垂直跨過、兩頭落在岸上
      if (rd) {
        const cross = crossing(p, ctx.river);
        if (cross) {
          const br = cv.bridge;
          if (!br) add('過溪沒有橋', 'high', { id: 'path#' + ci, x: cross.x, y: cross.y });
          else {
            const ang = Math.abs(Math.sin(br.ang - cross.rAng));   // 橋的方向和溪的夾角:1 = 垂直
            if (ang < 0.9) add('橋斜斜的', 'high', { id: 'bridge#' + ci, x: br.x, y: br.y, d: +ang.toFixed(2), note: `和溪的夾角 ${(Math.asin(Math.min(1, ang)) * 180 / Math.PI).toFixed(0)}°` });
            for (const s of [-1, 1]) {
              const ex = br.x + Math.sin(br.ang) * br.len / 2 * s, ey = br.y + Math.cos(br.ang) * br.len / 2 * s;
              if (rd(ex, ey) < riverHW()) add('橋頭落在水裡', 'high', { id: 'bridge#' + ci, x: ex, y: ey, d: +rd(ex, ey).toFixed(2) });
              const gap = Math.abs((s < 0 ? br.hA : br.hB) - H(ex, ey));
              if (gap > 0.25) add('橋頭懸空或埋進地裡', 'high', { id: 'bridge#' + ci, x: ex, y: ey, d: +gap.toFixed(2) });
              if (pd(ex, ey) > 0.05) add('橋頭沒接到路', 'high', { id: 'bridge#' + ci, x: ex, y: ey, d: +pd(ex, ey).toFixed(2) });
            }
          }
        }
      }
    });
    // 斷頭路:路的端點要接到別的路、廣場或設施入口
    for (const e of ends) {
      const nearRoad = ends.some(o => o.ci !== e.ci && Math.hypot(o.x - e.x, o.y - e.y) < 0.8) || curves.some((cv, ci) => ci !== e.ci && polyD(e.x, e.y, cv.pts) < 0.8);
      const nearFac = FAC.some(f => Math.hypot(f.ax - e.x, f.ay - e.y) < 1.0 || (f.id === 'dock' && Math.hypot(f.x - e.x, f.y - e.y) < 1.0));   // 碼頭:路接到棧橋
      const onPlaza = Math.hypot(e.x, e.y + 13) < 5.8;
      if (!nearRoad && !nearFac && !onPlaza) add('斷頭路', 'mid', { id: 'path#' + e.ci, x: e.x, y: e.y });
    }
    // 每一個設施入口:要有路接到(廣場上的除外)
    for (const f of FAC) {
      if (Math.hypot(f.ax, f.ay + 13) < 5.8) continue;
      const d = Math.min(...curves.map(cv => polyD(f.ax, f.ay, cv.pts)));
      if (d > 0.8) add('入口沒有路', 'high', { id: 'fac:' + f.id, fac: f.id, x: f.ax, y: f.ay, d: +d.toFixed(2) });
    }

    /* 3. 設施貼不貼地:佔地圓周上量地形高度,和設施的地基高度差多少 */
    for (const f of entr) {
      const pad = (I.pads || []).find(p => p.id === f.id); if (!pad) continue;
      let worst = 0;
      for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, x = f.x + Math.cos(a) * FOOT[f.id] * 0.9, y = f.y + Math.sin(a) * FOOT[f.id] * 0.9; worst = Math.max(worst, pad.h - H(x, y)); }
      if (worst > 0.3) add('設施懸空', 'high', { id: 'fac:' + f.id, fac: f.id, x: f.x, y: f.y, d: +worst.toFixed(2) });
    }

    /* 4. 視線:特寫鏡頭的位置看不看得到入口(被樹冠、岩石、地標擋住) */
    for (const f of entr) {
      const cam = ctx.camFac ? ctx.camFac(f.id) : null; if (!cam) continue;
      const [cx, cy, ch] = cam, tx = f.ax, ty = f.ay, th = (pad => pad ? pad.h : H(tx, ty))((I.pads || []).find(p => p.id === f.id)) + 1.0;
      let hit = null;
      for (const o of I.reg || []) {
        const k = kindOf(o.kind); if (k.low || o.fac === f.id || k.road === 'on') continue;
        const t = projT(o.x, o.y, cx, cy, tx, ty); if (t < 0.05 || t > 0.92) continue;
        const px = cx + (tx - cx) * t, py = cy + (ty - cy) * t, d = Math.hypot(o.x - px, o.y - py);
        const top = (o.h0 != null ? o.h0 : H(o.x, o.y)) + (o.hh || k.h) * (o.s || 1), lineH = ch + (th - ch) * t;
        if (d < (o.c || k.c) * (o.s || 1) * 0.8 && top > lineH) { hit = o; break; }
      }
      if (hit) add('入口被擋住', 'mid', { id: hit.id, kind: hit.kind, fac: f.id, x: hit.x, y: hit.y });
    }

    /* 5. 走得到嗎:從家門口沿著路走到每一個設施門口 */
    if (ctx.nav) for (const f of FAC) {
      if (f.id === 'home') continue;
      const r = ctx.nav(FAC[0].ax, FAC[0].ay, f.ax, f.ay);
      if (!r) { add('走不到', 'high', { id: 'fac:' + f.id, fac: f.id, x: f.ax, y: f.ay }); continue; }
      for (let i = 0; i < r.length - 1; i++) {
        const [ax, ay] = r[i], [bx, by] = r[i + 1], n = Math.ceil(Math.hypot(bx - ax, by - ay) / 0.4);
        let bad = null;
        for (let k = 0; k <= n && !bad; k++) {
          const x = ax + (bx - ax) * k / n, y = ay + (by - ay) * k / n;
          if (ctx.walkable && !ctx.walkable(x, y, f.id)) bad = [x, y];
        }
        if (bad) { add('路線走不過去', 'high', { id: 'fac:' + f.id, fac: f.id, x: bad[0], y: bad[1] }); break; }
      }
    }

    // 同一種問題在同一個位置只留一筆
    const seen = new Set();
    return out.filter(o => { const key = o.type + '|' + o.id; if (seen.has(key)) return false; seen.add(key); return true; });
  }

  function segD(px, py, ax, ay, bx, by) { const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l)); return Math.hypot(px - ax - dx * t, py - ay - dy * t); }
  function projT(px, py, ax, ay, bx, by) { const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy || 1; return ((px - ax) * dx + (py - ay) * dy) / l; }
  function polyD(x, y, pl) { let d = 1e9; for (let i = 0; i < pl.length - 1; i++) d = Math.min(d, segD(x, y, pl[i][0], pl[i][1], pl[i + 1][0], pl[i + 1][1])); return d; }
  /* 折線 p 和溪 rv 的第一個交點,附溪在那裡的方向(弧度,和橋的 ang 一樣用 atan2(dx, dy)) */
  function crossing(p, rv) {
    for (let i = 0; i < p.length - 1; i++) for (let j = 0; j < rv.length - 1; j++) {
      const r = segX(p[i], p[i + 1], rv[j], rv[j + 1]);
      if (r) return { x: r[0], y: r[1], i, rAng: Math.atan2(rv[j + 1][0] - rv[j][0], rv[j + 1][1] - rv[j][1]) };
    }
    return null;
  }
  function segX(a, b, c, d) {
    const r1 = b[0] - a[0], r2 = b[1] - a[1], s1 = d[0] - c[0], s2 = d[1] - c[1], den = r1 * s2 - r2 * s1;
    if (Math.abs(den) < 1e-9) return null;
    const t = ((c[0] - a[0]) * s2 - (c[1] - a[1]) * s1) / den, u = ((c[0] - a[0]) * r2 - (c[1] - a[1]) * r1) / den;
    return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? [a[0] + r1 * t, a[1] + r2 * t] : null;
  }

  /* ---------- 除錯畫面 ---------- */
  function view(ctx, issues) {
    const T = THREE, g = new T.Group(); g.name = 'island-debug';
    const { I, FAC, H } = ctx, FOOT = ctx.FOOT, lift = 0.12;
    const line = (pts, color, dy = lift) => { const geo = new T.BufferGeometry().setFromPoints(pts.map(([x, y]) => new T.Vector3(x, H(x, y) + dy, -y))); const m = new T.Line(geo, new T.LineBasicMaterial({ color, depthTest: false, transparent: true })); m.renderOrder = 20; g.add(m); return m; };
    const ring = (x, y, r, color, dy = lift, n = 28) => line(Array.from({ length: n + 1 }, (_, i) => [x + Math.cos(i / n * Math.PI * 2) * r, y + Math.sin(i / n * Math.PI * 2) * r]), color, dy);
    const off = (pts, d) => pts.map((p, k) => { const a = pts[Math.max(0, k - 1)], b = pts[Math.min(pts.length - 1, k + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [p[0] - dy / l * d, p[1] + dx / l * d]; });
    for (const cv of IslandWorld.pathCurves(ctx)) {
      line(cv.pts, 0xffe04a);                                         // 道路中心線(黃)
      line(off(cv.pts, cv.w / 2), 0xff9a2a); line(off(cv.pts, -cv.w / 2), 0xff9a2a);   // 路面邊界(橘)
      if (cv.bridge) { const b = cv.bridge, ex = Math.sin(b.ang) * b.len / 2, ey = Math.cos(b.ang) * b.len / 2; ring(b.x + ex, b.y + ey, 0.35, 0x3aff7a, 0.5); ring(b.x - ex, b.y - ey, 0.35, 0x3aff7a, 0.5); }   // 橋頭(綠)
    }
    if (ctx.river) { const rv = ctx.river; line(rv, 0x2aa8ff, 0.3); line(off(rv, 1.25), 0x7ad0ff, 0.3); line(off(rv, -1.25), 0x7ad0ff, 0.3); }   // 溪中心(藍)與河岸(淺藍)
    for (const f of FAC) {
      if (f.id !== 'dock') ring(f.x, f.y, FOOT[f.id], 0xff4ad8);         // 設施佔地(粉紅)
      ring(f.ax, f.ay, 0.3, 0xffffff, 0.2); ring(f.ax, f.ay, 1.3, 0xb0b0ff, 0.15);   // 入口(白)與入口淨空(淡紫)
    }
    for (const o of I.reg || []) { const k = kindOf(o.kind); if (k.low || k.road === 'on') continue; ring(o.x, o.y, Math.max(0.12, o.r != null ? o.r : k.r), 0x9adcff, 0.08, 10); }   // 東西的佔地(淺藍小圈)
    for (const it of issues || []) { ring(it.x, it.y, 0.6, it.sev === 'high' ? 0xff2a2a : 0xffaa2a, 0.4, 16); line([[it.x - 0.5, it.y - 0.5], [it.x + 0.5, it.y + 0.5]], 0xff2a2a, 0.4); line([[it.x - 0.5, it.y + 0.5], [it.x + 0.5, it.y - 0.5]], 0xff2a2a, 0.4); }   // 問題(紅叉)
    return g;
  }

  return { run, view, KIND, crossing };
})();
