/* ============================================
   守護獸島 · 世界(IslandWorld):地形、路、廣場、溪、海、天空、生活動態
   ────────────────────────────────────────────
   2026-12-26 美術重製。ctx 是 12-island.js 給的:
     ctx.I(狀態)、S(這座島的系列)、P(配色)、T(畫質)、H(x,y)、rnAt、shoreAt、FAC、PATHS、R0、river(溪的折線)
   座標同 12-island.js:島上 (x, y),three 裡 (x, 高, −y)。
============================================ */
const IslandWorld = (() => {
  const K = () => IslandKit;
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const wrap = a => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };
  function hash(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
  function vnoise(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  const fbm = (x, y) => vnoise(x, y) * 0.55 + vnoise(x * 2.1 + 5.2, y * 2.1 - 3.1) * 0.3 + vnoise(x * 4.3 - 1.7, y * 4.3 + 8.3) * 0.15;
  function segDist(px, py, ax, ay, bx, by) {
    const ex = bx - ax, ey = by - ay, l = ex * ex + ey * ey;
    const t = l ? clamp(((px - ax) * ex + (py - ay) * ey) / l, 0, 1) : 0;
    return Math.hypot(px - ax - ex * t, py - ay - ey * t);
  }
  const C = c => new THREE.Color(c);

  /* ================= 路:每一段是一條微彎的曲線 ================= */
  function pathCurves(ctx) {
    if (ctx.I._curves && ctx.I._curvesFor === ctx.I.seriesId) return ctx.I._curves;
    const out = ctx.PATHS.map((path, i) => {
      const pl = path.pts || path, ctrl = [];
      for (let k = 0; k < pl.length; k += 2) ctrl.push([pl[k], pl[k + 1]]);
      let pts = [];
      if (ctrl.length === 2) {   // 兩點:中間往旁邊彎一點,兩端固定在門口
        const [[ax, ay], [bx, by]] = ctrl, len = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / len, ny = (bx - ax) / len;
        const off = (hash(i * 3.1, 7.7) - 0.5) * Math.min(1.6, len * 0.12), n = Math.max(4, Math.ceil(len / 0.45));
        for (let k = 0; k <= n; k++) { const t = k / n, w = Math.sin(t * Math.PI); pts.push([ax + (bx - ax) * t + nx * off * w * (1 + Math.sin(t * Math.PI * 2) * 0.25), ay + (by - ay) * t + ny * off * w * (1 + Math.sin(t * Math.PI * 2) * 0.25)]); }
      } else {   // 三點以上:Catmull-Rom 曲線經過每一個控制點(繞過建築、從正面走到門口)
        for (let j = 0; j < ctrl.length - 1; j++) {
          const p0 = ctrl[Math.max(0, j - 1)], p1 = ctrl[j], p2 = ctrl[j + 1], p3 = ctrl[Math.min(ctrl.length - 1, j + 2)];
          const n = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 0.45));
          for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; pts.push([0, 1].map(c => 0.5 * (2 * p1[c] + (-p0[c] + p2[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t2 + (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * t3))); }
        }
        pts.push(ctrl[ctrl.length - 1]);
      }
      const cv = { pts, w: 1.15 + 0.2 * hash(i, 1.3), main: !!path.main };
      if (ctx.river) straightBridge(ctx, cv);
      return cv;
    });
    ctx.I._curves = out; ctx.I._curvesFor = ctx.I.seriesId;
    return out;
  }
  /* 路過溪:在交點把路拉直,垂直跨過溪(溪床半寬 1.6 m,兩頭各多 0.5 m 落在岸上),橋的位置與角度就從這裡來 */
  const BANK = 1.6, ABUT = 0.55;
  function straightBridge(ctx, cv) {
    const p = cv.pts, rv = ctx.river;
    let hit = null;
    for (let i = 0; i < p.length - 1 && !hit; i++) for (let j = 0; j < rv.length - 1; j++) {
      const r = segX(p[i], p[i + 1], rv[j], rv[j + 1]); if (r) { hit = { x: r[0], y: r[1], i, j }; break; }
    }
    if (!hit || ctx.rnAt(hit.x, hit.y) > 0.95) return;
    const [ra, rb] = [rv[hit.j], rv[hit.j + 1]], rl = Math.hypot(rb[0] - ra[0], rb[1] - ra[1]);
    let nx = -(rb[1] - ra[1]) / rl, ny = (rb[0] - ra[0]) / rl;
    const pdx = p[hit.i + 1][0] - p[hit.i][0], pdy = p[hit.i + 1][1] - p[hit.i][1];
    if (nx * pdx + ny * pdy < 0) { nx = -nx; ny = -ny; }
    const hs = BANK + ABUT, app = 1.0, E1 = [hit.x - nx * hs, hit.y - ny * hs], E2 = [hit.x + nx * hs, hit.y + ny * hs];
    const far = hs + app + 0.9;
    let iA = hit.i; while (iA > 0 && Math.hypot(p[iA][0] - hit.x, p[iA][1] - hit.y) < far) iA--;
    let iB = hit.i + 1; while (iB < p.length - 1 && Math.hypot(p[iB][0] - hit.x, p[iB][1] - hit.y) < far) iB++;
    const mid = [], add = (a, b) => { const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.45)); for (let k = 1; k <= n; k++) mid.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); };
    const A1 = [E1[0] - nx * app, E1[1] - ny * app], B1 = [E2[0] + nx * app, E2[1] + ny * app];
    add(p[iA], A1); add(A1, E1); const k0 = iA + mid.length; add(E1, E2); const k1 = iA + mid.length; add(E2, B1); add(B1, p[iB]);
    cv.pts = p.slice(0, iA + 1).concat(mid.slice(0, -1), p.slice(iB));
    const H0 = ctx.H0 || ctx.H;
    const hb = (H0(E1[0], E1[1]) + H0(E2[0], E2[1])) / 2;   // 橋面水平:兩頭的岸用路面抹到同一個高度
    cv.bridge = { x: hit.x, y: hit.y, ang: Math.atan2(nx, ny), len: hs * 2, hA: hb, hB: hb, k0, k1 };
  }
  function segX(a, b, c, d) {
    const r1 = b[0] - a[0], r2 = b[1] - a[1], s1 = d[0] - c[0], s2 = d[1] - c[1], den = r1 * s2 - r2 * s1;
    if (Math.abs(den) < 1e-9) return null;
    const t = ((c[0] - a[0]) * s2 - (c[1] - a[1]) * s1) / den, u = ((c[0] - a[0]) * r2 - (c[1] - a[1]) * r1) / den;
    return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? [a[0] + r1 * t, a[1] + r2 * t] : null;
  }
  /* 路面的高度:沿著路把地形抹平(移動平均 + 最陡 30%),路經過台地、山坡就不會一階一階;橋上那一段不抹(溪床不填) */
  function roadProfile(ctx, cv) {
    const H0 = ctx.H0 || ctx.H, p = cv.pts, n = p.length, h = p.map(q => H0(q[0], q[1]));
    const pin = p.map(q => ctx.padAt ? ctx.padAt(q[0], q[1]) : null);   // 在設施平台、廣場上:路面就是那裡的高度
    const fixA = h[0], fixB = h[n - 1], br = cv.bridge;
    if (br) for (let k = br.k0; k <= br.k1; k++) h[k] = br.hA + (br.hB - br.hA) * (k - br.k0) / Math.max(1, br.k1 - br.k0);
    for (let pass = 0; pass < 3; pass++) {
      const o = h.slice();
      for (let k = 1; k < n - 1; k++) { if (br && k >= br.k0 && k <= br.k1) continue; let sum = 0, c = 0; for (let j = Math.max(0, k - 4); j <= Math.min(n - 1, k + 4); j++) { sum += o[j]; c++; } h[k] = sum / c; }
      h[0] = fixA; h[n - 1] = fixB;
      for (let k = 0; k < n; k++) if (pin[k] != null) h[k] = pin[k];
    }
    const g = 0.24, ds = k => Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1]);
    const inB = k => (br && k >= br.k0 && k <= br.k1) || pin[k] != null;   // 橋上、平台上的高度不動
    for (let it = 0; it < 8; it++) {   // 兩個方向來回幾次,釘住的點(橋、平台)兩邊都不超過最陡坡度
      for (let k = 1; k < n; k++) if (!inB(k)) h[k] = Math.max(Math.min(h[k], h[k - 1] + g * ds(k)), h[k - 1] - g * ds(k));
      for (let k = n - 2; k >= 0; k--) if (!inB(k)) h[k] = Math.max(Math.min(h[k], h[k + 1] + g * ds(k + 1)), h[k + 1] - g * ds(k + 1));
    }
    return h;
  }
  /* 到路邊的距離:先烤成一張 0.25 m 的距離圖(地形每個頂點都要問,直接算太慢) */
  const DF_RES = 0.25, DF_MAX = 3;
  function distField(L, segs) {
    const N = Math.ceil(2 * L / DF_RES) + 1, f = new Float32Array(N * N).fill(DF_MAX), fr = new Float32Array(N * N).fill(DF_MAX), hh = new Float32Array(N * N).fill(NaN);
    for (const [ax, ay, bx, by, hw, ha, hb, nob] of segs) {
      const x0 = Math.max(0, Math.floor((Math.min(ax, bx) - DF_MAX - hw + L) / DF_RES)), x1 = Math.min(N - 1, Math.ceil((Math.max(ax, bx) + DF_MAX + hw + L) / DF_RES));
      const y0 = Math.max(0, Math.floor((Math.min(ay, by) - DF_MAX - hw + L) / DF_RES)), y1 = Math.min(N - 1, Math.ceil((Math.max(ay, by) + DF_MAX + hw + L) / DF_RES));
      const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1;
      for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
        const px = -L + i * DF_RES, py = -L + j * DF_RES, t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2));
        const d = Math.hypot(px - ax - dx * t, py - ay - dy * t) - hw, k = j * N + i;
        if (d < f[k]) f[k] = d;
        if (!nob && d < fr[k]) { fr[k] = d; hh[k] = ha + (hb - ha) * t; }   // 路面高度只看「不是橋」的那幾段
      }
    }
    return { f, fr, hh, N, L };
  }
  function sampleDF(df, x, y, arr) {
    const a = arr || df.f, u = (x + df.L) / DF_RES, v = (y + df.L) / DF_RES, i = Math.floor(u), j = Math.floor(v);
    if (i < 0 || j < 0 || i >= df.N - 1 || j >= df.N - 1) return arr ? NaN : DF_MAX;
    const fu = u - i, fv = v - j, N = df.N, k = j * N + i;
    return (a[k] * (1 - fu) + a[k + 1] * fu) * (1 - fv) + (a[k + N] * (1 - fu) + a[k + N + 1] * fu) * fv;
  }
  function ensureDF(ctx) {
    const I = ctx.I;
    if (!I._pdf || I._pdfFor !== I.seriesId) {
      const segs = [];
      for (const c of pathCurves(ctx)) {
        const h = roadProfile(ctx, c), br = c.bridge;
        c.h = h;
        for (let i = 0; i < c.pts.length - 1; i++) segs.push([c.pts[i][0], c.pts[i][1], c.pts[i + 1][0], c.pts[i + 1][1], c.w * 0.5, h[i], h[i + 1], br && i >= br.k0 && i < br.k1]);
      }
      I._pdf = distField(ctx.L, segs); I._pdfFor = I.seriesId;
    }
    return I._pdf;
  }
  /* 到路邊的距離(先烤成一張 0.25 m 的距離圖,地形每個頂點都要問,直接算太慢) */
  function pathDist(ctx, x, y) { return sampleDF(ensureDF(ctx), x, y); }
  /* 這一點附近的路面高度與到路邊的距離(H() 用來把路經過的地抹平);離路太遠回傳 null */
  function roadAt(ctx, x, y) {
    const df = ctx.I._pdf; if (!df || ctx.I._pdfFor !== ctx.I.seriesId) return null;
    const d = sampleDF(df, x, y, df.fr); if (!(d <= 1.6)) return null;
    const u = (x + df.L) / DF_RES, v = (y + df.L) / DF_RES, i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j;
    if (i < 0 || j < 0 || i >= df.N - 1 || j >= df.N - 1) return null;
    let sw = 0, sh = 0;   // 四個格點的路面高度做雙線性內插(沒有路面的格點不算)
    for (const [di, dj, w] of [[0, 0, (1 - fu) * (1 - fv)], [1, 0, fu * (1 - fv)], [0, 1, (1 - fu) * fv], [1, 1, fu * fv]]) { const h = df.hh[(j + dj) * df.N + i + di]; if (!isNaN(h)) { sw += w; sh += w * h; } }
    return sw > 0.01 ? { d, h: sh / sw } : null;
  }

  /* ================= 地面的顏色 ================= */
  function groundColor(ctx, x, y, h, slope, ao) {
    const { S, P } = ctx, th = Math.atan2(y, x), rn = ctx.rnAt(x, y);
    const g1 = C(P.grass), g2 = C(P.grass2), c = g1.clone();
    const n1 = fbm(x * 0.12 + 3, y * 0.12 - 7), n2 = vnoise(x * 0.55, y * 0.55);
    c.lerp(g2, sstep(0.38, 0.72, n1));
    c.lerp(C(P.meadow || 0xc8c860), 0.18 * sstep(0.6, 0.85, vnoise(x * 0.09 - 9, y * 0.09 + 4)));   // 一片片偏黃的草原
    c.multiplyScalar(0.94 + n2 * 0.12);
    if (ctx.forest && ctx.forest(x, y) > 0.3) c.lerp(C(P.forest || 0x3f6a3a), 0.35 * ctx.forest(x, y));
    if (S.quad) {
      const q = [[Math.PI / 4, 0xd99a5a], [3 * Math.PI / 4, 0xb2dc8e], [-3 * Math.PI / 4, 0x7fc8b8], [-Math.PI / 4, 0xc0a46a]];
      for (const [a, col] of q) c.lerp(C(col), 0.6 * sstep(0.9, 0.2, Math.abs(wrap(th - a))) * sstep(0.35, 0.7, rn));
    }
    if (S.heather) c.lerp(C(0x8a6aa0), 0.5 * sstep(0.62, 0.78, vnoise(x * 0.15 + 11, y * 0.15 + 5)));
    // 泥土小塊
    c.lerp(C(P.dirt || 0xa88a62), 0.55 * sstep(0.74, 0.86, vnoise(x * 0.3 + 40, y * 0.3 - 13)));
    // 坡度大 → 岩壁(加一層層的地層紋)
    const rockC = C(P.rock).multiplyScalar(0.9 + 0.2 * (0.5 + 0.5 * Math.sin(h * 5.5 + vnoise(x * 0.4, y * 0.4) * 3)));
    c.lerp(rockC, sstep(0.6, 1.05, slope));
    const clf = ctx.cliffAt(th); if (clf > 0.05 && rn > 0.88) c.lerp(rockC, clf * sstep(0.9, 0.955, rn) * sstep(-0.6, 0.4, h));   // 懸崖的岩壁
    const m = S.mtn, dm = Math.hypot(x - m.x, y - m.y);
    c.lerp(C(P.rock), 0.6 * sstep(4.5, 6.5, h) * sstep(m.r + 2, m.r - 2, dm));
    c.lerp(C(S.snowPeak ? 0xf4f8fb : P.peak), sstep(7.0, 8.6, h + n2 * 0.6));
    if (S.crater && dm < 2.0) c.set(0xff7a3a);
    // 沙灘:乾沙 → 濕沙 → 水下的沙
    const sand = C(P.sand);
    const beach = ctx.beachAt(th);
    c.lerp(sand, sstep(0.985 - beach * 0.8, 0.995 - beach * 0.25, rn) * (1 - ctx.cliffAt(th)));
    c.lerp(sand.clone().multiplyScalar(0.78), sstep(0.62, 0.3, h) * (1 - ctx.cliffAt(th) * 0.7));
    if (h < 0.25) { const sea = C(P.seabed || P.sand).lerp(C(P.deep), sstep(-0.2, -5, h) * 0.65); c.lerp(sea, sstep(0.25, -0.6, h)); }
    // 溪床
    if (ctx.riverD) { const rd = ctx.riverD(x, y); if (rd < 2.2) c.lerp(C(P.riverbed || 0x9a8a70), sstep(2.2, 0.9, rd)); }
    // 路邊踩出來的泥土
    const pd = pathDist(ctx, x, y);
    if (pd < 0.9 && rn < 0.99) c.lerp(C(P.dirt || 0xa88a62), sstep(0.9, 0.05, pd) * 0.45);
    c.lerp(C(P.plaza), sstep(6.4, 5.2, Math.hypot(x, y + 13)) * 0.5);
    // 接觸陰影(建築、樹底下)
    c.multiplyScalar(1 - ao);
    return c.convertSRGBToLinear();
  }

  /* ================= 地形 ================= */
  function buildTerrain(ctx) {
    const { I, T } = ctx, N = T.grid, L = ctx.L, step = 2 * L / N;
    const pos = new Float32Array((N + 1) * (N + 1) * 3), col = new Float32Array((N + 1) * (N + 1) * 3), hs = new Float32Array((N + 1) * (N + 1));
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
      const x = -L + i * step, y = -L + j * step, k = j * (N + 1) + i;
      hs[k] = ctx.H(x, y); pos[k * 3] = x; pos[k * 3 + 1] = hs[k]; pos[k * 3 + 2] = -y;
    }
    const aoList = ctx.aoList || [];
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
      const k = j * (N + 1) + i, x = pos[k * 3], y = -pos[k * 3 + 2];
      const hx = (hs[j * (N + 1) + Math.min(N, i + 1)] - hs[j * (N + 1) + Math.max(0, i - 1)]) / (2 * step);
      const hy = (hs[Math.min(N, j + 1) * (N + 1) + i] - hs[Math.max(0, j - 1) * (N + 1) + i]) / (2 * step);
      let ao = 0;
      for (const a of aoList) { const d = a.box ? Math.max(Math.abs(x - a.x) - a.w / 2, Math.abs(y - a.y) - a.d / 2, 0) : Math.max(0, Math.hypot(x - a.x, y - a.y) - a.r); if (d < a.f) ao = Math.max(ao, a.k * (1 - d / a.f) * (1 - d / a.f)); }
      // 凹處暗、凸處亮(曲率近似)
      const lap = (hs[j * (N + 1) + Math.min(N, i + 1)] + hs[j * (N + 1) + Math.max(0, i - 1)] + hs[Math.min(N, j + 1) * (N + 1) + i] + hs[Math.max(0, j - 1) * (N + 1) + i] - 4 * hs[k]) / (step * step);
      ao = clamp(ao + clamp(lap * 0.05, -0.06, 0.12), -0.06, 0.5);
      const c = groundColor(ctx, x, y, hs[k], Math.hypot(hx, hy), ao);
      col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b;
    }
    const idx = [];
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1;
      if (Math.max(hs[a], hs[b], hs[c], hs[d]) < -5.5) continue;   // 深海底下看不到,不畫
      if ((i + j) % 2) idx.push(a, b, c, b, d, c); else idx.push(a, b, d, a, d, c);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setIndex(idx); g.computeVertexNormals();
    const m = K().material('terrain', { tier: T.id, rough: 0.96, grain: 0.1, scale: 1.1, env: 0.25 });
    const t = new THREE.Mesh(g, m); t.receiveShadow = T.shadow; t.name = 'terrain';
    I.world.add(t); I.disposables.push(g);
    I.heightGrid = { hs, N, L, step };
    return t;
  }

  /* 給海的 shader 用:高度圖(R = 高度,−8 ~ +4 公尺) */
  function heightTex(ctx) {
    const S = 192, L = 60, d = new Uint8Array(S * S * 4);
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      const x = -L + (i + 0.5) / S * 2 * L, y = -L + (j + 0.5) / S * 2 * L, h = ctx.H(x, y), v = clamp((h + 8) / 12, 0, 1);
      const k = (j * S + i) * 4, v16 = Math.round(v * 65535);
      d[k] = v16 >> 8; d[k + 1] = v16 & 255; d[k + 2] = 0; d[k + 3] = 255;
    }
    const t = new THREE.DataTexture(d, S, S, THREE.RGBAFormat); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
    return { tex: t, L };
  }

  /* ================= 海 ================= */
  const WATER_VS = `
    uniform float t; uniform float amp; varying vec3 vW; varying float vFog;
    float waveH(vec2 p){ return sin(p.x*0.42+t*0.9)*0.5 + sin(p.y*0.37-t*0.75+1.3)*0.4 + sin((p.x+p.y)*0.8+t*1.6)*0.18; }
    void main(){ vec4 w = modelMatrix * vec4(position,1.0);
      float far = smoothstep(20.0, 6.0, abs(length(w.xz) - 34.0));
      w.y += waveH(w.xz) * amp * (0.35 + 0.65*far);
      vW = w.xyz; vec4 mv = viewMatrix * w; vFog = -mv.z; gl_Position = projectionMatrix * mv; }`;
  const WATER_FS = `
    uniform float t; uniform sampler2D hmap; uniform float hL;
    uniform vec3 cShallow, cMid, cDeep, cSky, cFoam, sunDir, sunCol, fogC; uniform float fogN, fogF, spec, waves; uniform vec3 camP;
    varying vec3 vW; varying float vFog;
    ${'__NOISE__'}
    float terrH(vec2 xz){ vec2 uv = vec2(xz.x, -xz.y) / (2.0*hL) + 0.5; vec4 c = texture2D(hmap, uv); return (c.r + c.g/255.0) * 12.0 - 8.0; }
    void main(){
      float h = terrH(vW.xz), depth = max(0.0, vW.y - h);
      vec3 col = mix(cShallow, cMid, smoothstep(0.05, 1.4, depth));
      col = mix(col, cDeep, smoothstep(1.4, 5.5, depth));
      // 法線:幾組斜向的波 + 雜訊
      vec2 p = vW.xz; float e = 0.0;
      vec2 g = vec2(0.0);
      g += vec2(0.42, 0.0) * cos(p.x*0.42+t*0.9) * 0.5;
      g += vec2(0.0, 0.37) * cos(p.y*0.37-t*0.75+1.3) * 0.4;
      g += vec2(0.8, 0.8) * cos((p.x+p.y)*0.8+t*1.6) * 0.18;
      float n1 = isl_n3(vec3(p*0.9, t*0.35)), n2 = isl_n3(vec3(p*2.3 + 7.0, t*0.6));
      g += vec2(n1 - 0.5, n2 - 0.5) * 0.9 * waves;
      vec3 N = normalize(vec3(-g.x * 0.12, 1.0, -g.y * 0.12));
      vec3 V = normalize(camP - vW);
      float fres = pow(1.0 - max(dot(N, V), 0.0), 4.0);
      col = mix(col, cSky, fres * 0.55);
      vec3 Hh = normalize(sunDir + V);
      float sp = pow(max(dot(N, Hh), 0.0), 120.0) * spec;
      col += sunCol * sp * 0.9;
      // 岸邊浪花:貼岸一圈 + 一道道往岸上推的浪線
      float nb = isl_n3(vec3(p * 1.6, t * 0.4));
      float shore = 1.0 - smoothstep(0.0, 0.22 + nb * 0.12, depth);
      float band = smoothstep(0.72, 0.95, sin(depth * 7.0 - t * 1.7 + nb * 3.0)) * (1.0 - smoothstep(0.15, 0.95, depth));
      float foam = clamp(shore * 0.95 + band * 0.55 * smoothstep(0.35, 0.6, nb), 0.0, 1.0);
      col = mix(col, cFoam, foam);
      float a = mix(0.42, 0.97, smoothstep(0.0, 2.2, depth));
      a = max(a, foam * 0.95);
      a *= smoothstep(-0.02, 0.06, depth + foam * 0.05);
      float fg = smoothstep(fogN, fogF, vFog);
      col = mix(col, fogC, fg);
      gl_FragColor = vec4(col, mix(a, 1.0, fg));
    }`;
  function buildSea(ctx) {
    const { I, P, T } = ctx, ht = heightTex(ctx);
    const seg = T.id === 'low' ? 60 : T.id === 'mid' ? 110 : 160;
    const g = new THREE.PlaneGeometry(260, 260, seg, seg); g.rotateX(-Math.PI / 2); g.deleteAttribute('uv');
    const lin = K().lin;
    const m = new THREE.ShaderMaterial({
      uniforms: {
        t: K().U.time, amp: { value: T.id === 'high' ? 0.09 : T.id === 'mid' ? 0.05 : 0 }, hmap: { value: ht.tex }, hL: { value: ht.L },
        cShallow: { value: lin(P.shallow || 0x6fe0d8) }, cMid: { value: lin(P.water) }, cDeep: { value: lin(P.deep) }, cSky: { value: lin(P.skyTop || P.sky) },
        cFoam: { value: lin(0xffffff) }, sunDir: { value: new THREE.Vector3(-0.45, 0.75, 0.5).normalize() }, sunCol: { value: lin(P.light || 0xffffff) },
        fogC: { value: lin(P.haze || P.sky) }, fogN: { value: 110 }, fogF: { value: 250 }, spec: { value: T.id === 'low' ? 0.25 : 0.7 }, waves: { value: T.id === 'low' ? 0.4 : 1 },
        camP: { value: new THREE.Vector3() }
      },
      vertexShader: WATER_VS, fragmentShader: WATER_FS.replace("'__NOISE__'", '').replace('__NOISE__', K().NOISE),
      transparent: true, depthWrite: false
    });
    const sea = new THREE.Mesh(g, m); sea.renderOrder = 2; sea.name = 'sea';
    I.world.add(sea); I.disposables.push(g, m, ht.tex);
    I.seaMat = m;
    // 遠方一大片(網格外面)
    const fg = new THREE.RingGeometry(125, 900, 48, 1); fg.rotateX(-Math.PI / 2);
    const fm = new THREE.MeshBasicMaterial({ color: lin(P.deep), fog: true });
    const far = new THREE.Mesh(fg, fm); far.position.y = -0.02; I.world.add(far); I.disposables.push(fg, fm);
    return sea;
  }

  /* ================= 天空(漸層球 + 太陽光暈)、雲、遠方小島 ================= */
  function buildSky(ctx) {
    const { I, P, T, S } = ctx, lin = K().lin;
    const g = new THREE.SphereGeometry(480, 32, 16);
    const m = new THREE.ShaderMaterial({
      uniforms: { top: { value: lin(P.skyTop || P.sky) }, mid: { value: lin(P.sky) }, hor: { value: lin(P.haze || P.sky) }, sunD: { value: new THREE.Vector3(-0.45, 0.42, 0.78).normalize() }, sunC: { value: lin(P.sunGlow || 0xfff4d6) } },
      vertexShader: 'varying vec3 vD;void main(){vD=normalize(position);vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;}',
      fragmentShader: 'uniform vec3 top,mid,hor,sunD,sunC;varying vec3 vD;void main(){float e=vD.y;vec3 c=mix(hor,mid,smoothstep(-0.02,0.18,e));c=mix(c,top,smoothstep(0.18,0.7,e));float s=max(dot(normalize(vD),sunD),0.);c+=sunC*(pow(s,8.)*0.35+pow(s,64.)*0.6);gl_FragColor=vec4(c,1.);}',
      side: THREE.BackSide, depthWrite: false, fog: false
    });
    const sky = new THREE.Mesh(g, m); sky.renderOrder = -1; sky.name = 'sky';
    sky.onBeforeRender = (r, sc, cam) => sky.position.copy(cam.position);
    I.world.add(sky); I.disposables.push(g, m);
    // 雲:一團團白色(慢慢飄)
    I.clouds = [];
    const nC = Math.round((T.id === 'low' ? 4 : 9) * (S.cloudy || 1));
    const cm = K().material('cloud', { tier: T.id, rough: 1, grain: 0, env: 0, emis: P.cloudEmis || 0x5a6470 });
    for (let i = 0; i < nC; i++) {
      const b = new (K().Builder)(400 + i);
      for (let k = 0; k < 4; k++) b.add(K().blob(500 + i * 5 + k, 4, 1, 0.65), P.cloud || 0xffffff, { x: (k - 1.5) * 3.2, y: (hash(i, k) - 0.5) * 1.2, z: (hash(k, i) - 0.5) * 3, s: 2.4 + hash(i * 3, k) * 1.6, tone: 0.03 });
      b.ao = 0;
      const grp = b.build(T.id, { mat: { rough: 1, grain: 0, env: 0 } });
      if (grp.userData.solid) grp.userData.solid.material = cm;
      const a = i / nC * TAU + hash(i, 9) * 0.6, r = 120 + hash(i, 4) * 90;
      grp.position.set(Math.cos(a) * r, 34 + hash(i, 7) * 22, -Math.sin(a) * r - 30);
      grp.scale.setScalar(1 + hash(i, 2) * 0.8); grp.userData.drift = 0.6 + hash(i, 5) * 0.8;
      I.world.add(grp); I.clouds.push(grp);
      if (grp.userData.solid) I.disposables.push(grp.userData.solid.geometry);
    }
    // 遠方的小島(霧裡的剪影,增加遠景)
    for (let i = 0; i < 5; i++) {
      const a = 0.7 + i * 0.55 + hash(i, 12) * 0.3, r = 150 + hash(i, 13) * 60;
      const b = new (K().Builder)(700 + i); b.ao = 0;
      b.add(K().blob(800 + i, 5, 1, 0.45), mixHex(P.rock, P.haze || P.sky, 0.35), { s: 9 + hash(i, 14) * 8, sy: 4 + hash(i, 15) * 4, flat: true });
      b.add(K().blob(810 + i, 4, 1, 0.8), mixHex(P.crownA, P.haze || P.sky, 0.45), { y: 2.5, s: 6 + hash(i, 16) * 5, sy: 3, flat: true });
      const grp = b.build(T.id); grp.position.set(Math.cos(a) * r, -1, -Math.sin(a) * r); I.world.add(grp);
      if (grp.userData.solid) I.disposables.push(grp.userData.solid.geometry);
    }
  }
  const mixHex = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t).getHex();

  /* ================= 路(蜿蜒的土路 + 石板 + 卵石邊)================= */
  function buildPaths(ctx) {
    const { I, P, T } = ctx, curves = pathCurves(ctx), lin = K().lin;
    const pos = [], col = [], nor = [], idx = [];
    const cBase = C(P.path), cEdge = C(P.path).lerp(C(P.dirt || 0xa88a62), 0.45);
    curves.forEach((cv, ci) => {
      const p = cv.pts, base = pos.length / 3, lift = 0.05 + ci * 0.0015;
      for (let k = 0; k < p.length; k++) {
        const a = p[Math.max(0, k - 1)], b = p[Math.min(p.length - 1, k + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
        const nx = -dy / l, ny = dx / l, w = cv.w * (0.92 + 0.16 * vnoise(k * 0.4, ci * 3)) * (k === 0 || k === p.length - 1 ? 0.85 : 1);
        for (let s = 0; s <= 4; s++) {
          const u = s / 4 - 0.5, ox = nx * u * w, oy = ny * u * w, x = p[k][0] + ox, y = p[k][1] + oy;
          const inPlaza = Math.hypot(x, y + 13) < 5.6;   // 廣場上面是石板,路藏在底下
          if (ctx.rnAt(x, y) > 1.0) { pos.push(x, -9, -y); } else pos.push(x, ctx.H(x, y) + (inPlaza ? -0.15 : lift + (0.5 - Math.abs(u)) * 0.03), -y);
          const edge = Math.abs(u) * 2, c = cBase.clone().lerp(cEdge, sstep(0.45, 1, edge));
          c.multiplyScalar(0.9 + 0.18 * vnoise(x * 1.3, y * 1.3)); c.convertSRGBToLinear();
          col.push(c.r, c.g, c.b); nor.push(0, 1, 0);
        }
      }
      const br = cv.bridge;
      for (let k = 0; k < p.length - 1; k++) { if (br && k >= br.k0 && k < br.k1) continue; for (let s = 0; s < 4; s++) {
        const a = base + k * 5 + s, b = a + 1, c = a + 5, d = c + 1; idx.push(a, c, b, b, c, d);
      } }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx); g.computeVertexNormals();
    const m = K().material('path', { tier: T.id, rough: 0.97, grain: 0.22, scale: 3.2, env: 0.2, po: 2 });
    const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = T.shadow; I.world.add(mesh); I.disposables.push(g);
    // 石板與卵石(中高畫質):主要的路鋪石板,兩邊一排小卵石
    if (T.id === 'low') return;
    const slabs = [], pebbles = [];
    curves.forEach((cv, ci) => {
      const p = cv.pts;
      for (let k = 1; k < p.length - 1; k++) {
        const a = p[k - 1], b = p[k + 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, ang = Math.atan2(dx, dy);
        if (Math.hypot(p[k][0], p[k][1] + 13) < 5.8) continue;
        if (cv.bridge && k >= cv.bridge.k0 - 1 && k <= cv.bridge.k1 + 1) continue;
        if (cv.main && k % 2 === 0) for (const u of [-0.24, 0.24]) {
          const x = p[k][0] + nx * (u + (hash(k, ci) - 0.5) * 0.12), y = p[k][1] + ny * (u + (hash(ci, k) - 0.5) * 0.12);
          if (ctx.rnAt(x, y) < 0.97 && hash(k * 1.7, ci + u) > 0.18) slabs.push([x, y, ang + (hash(k, u) - 0.5) * 0.5, 0.32 + hash(u, k) * 0.12]);
        }
        if (T.id === 'high' || k % 2) for (const sd of [-1, 1]) {
          if (hash(k * 2.3, ci * 1.1 + sd) < 0.35) continue;
          const u = sd * cv.w * 0.52, x = p[k][0] + nx * u, y = p[k][1] + ny * u;
          if (ctx.rnAt(x, y) < 0.97) pebbles.push([x, y, hash(k, sd) * TAU, 0.08 + hash(sd, k) * 0.08]);
        }
      }
    });
    inst(ctx, K().bbox(1, 0.12, 1, 0.04), slabs.map(s => [s[0], s[1], ctx.H(s[0], s[1]) + 0.04, s[2], s[3], 0.6, s[3] * 1.25]), P.slab || 0xc8c0b0, { rough: 0.9, grain: 0.25, scale: 5 }, 0.12);
    inst(ctx, K().rock(5), pebbles.map(s => [s[0], s[1], ctx.H(s[0], s[1]) + 0.02, s[2], s[3], s[3] * 0.7, s[3]]), P.pebble || 0xb0a898, { rough: 0.9, grain: 0.2, flat: true }, 0.18);
  }

  /* InstancedMesh 小工具:list = [x, y, h, rotY, sx, sy, sz] */
  function inst(ctx, geo, list, color, mopt, tone = 0.1, chunk) {
    if (!list.length) return null;
    // 很多棵的(草、花)切成一塊塊 16 m 的區,鏡頭看不到的那幾塊整塊不畫
    if (chunk && ctx.T.id !== 'low' && list.length > 200) {
      const cells = new Map();
      for (const it of list) { const k = Math.floor(it[0] / chunk) + ',' + Math.floor(it[1] / chunk); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(it); }
      let last = null; for (const sub of cells.values()) last = inst(ctx, geo, sub, color, mopt, tone, 0) || last;
      return last;
    }
    const { I, T } = ctx;
    const g = geo.clone(); if (!g.attributes.color) { const n = g.attributes.position.count, c = new Float32Array(n * 3).fill(1); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
    const m = K().material('inst', Object.assign({ tier: T.id }, mopt || {}));
    const im = new THREE.InstancedMesh(g, m, list.length), M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), ax = new THREE.Vector3(0, 1, 0);
    const base = K().lin(color);
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9, smax = 0;
    list.forEach((it, i) => {
      q.setFromAxisAngle(ax, it[3] || 0); s.set(it[4] || 1, it[5] || it[4] || 1, it[6] || it[4] || 1);
      M4.compose(v.set(it[0], it[2], -it[1]), q, s); im.setMatrixAt(i, M4);
      const c = it[7] != null ? K().lin(it[7]) : base.clone(); c.multiplyScalar(1 + (hash(i * 1.3, it[0]) - 0.5) * 2 * tone); im.setColorAt(i, c);
      x0 = Math.min(x0, it[0]); x1 = Math.max(x1, it[0]); y0 = Math.min(y0, it[2]); y1 = Math.max(y1, it[2]); z0 = Math.min(z0, -it[1]); z1 = Math.max(z1, -it[1]); smax = Math.max(smax, s.x, s.y, s.z);
    });
    // r147 的 InstancedMesh 用「一棵」的範圍判斷在不在畫面裡;改成全部那些棵的範圍,才不會轉個鏡頭整片樹不見
    g.computeBoundingSphere();
    const r0 = g.boundingSphere ? g.boundingSphere.radius * smax : 3;
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2 + r0 + 0.5);
    im.castShadow = T.shadow; im.receiveShadow = T.shadow;
    I.world.add(im); I.disposables.push(g);
    return im;
  }

  /* ================= 家門口的石板廣場 ================= */
  function buildPlaza(ctx) {
    const { I, P, T } = ctx, b = new (K().Builder)(91), cx = 0, cy = -13, h0 = ctx.I.plazaH + 0.03;
    b.ao = 0;
    b.at(cx, h0, -cy);
    // 一圈圈的扇形石板
    const rings = [[0.9, 1], [1.9, 9], [3.0, 15], [4.1, 21], [5.25, 27]];
    let r0 = 0;
    rings.forEach(([r1, n], ri) => {
      if (ri === 0) { b.add(K().bcyl(r1, r1, 0.12, 20, 0.03), P.slabDark || 0xa69c8c, { y: 0.0 }); r0 = r1; return; }
      for (let i = 0; i < n; i++) {
        const a0 = i / n * TAU + ri * 0.3, a1 = (i + 0.93) / n * TAU + ri * 0.3, s = new THREE.Shape();
        const rr0 = r0 + 0.05, rr1 = r1 - 0.05;
        s.moveTo(Math.cos(a0) * rr0, Math.sin(a0) * rr0); s.lineTo(Math.cos(a0) * rr1, Math.sin(a0) * rr1);
        s.absarc(0, 0, rr1, a0, a1, false); s.lineTo(Math.cos(a1) * rr0, Math.sin(a1) * rr0); s.absarc(0, 0, rr0, a1, a0, true);
        const g = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 1, curveSegments: 3 });
        g.rotateX(-Math.PI / 2); g.deleteAttribute('uv');
        b.add(g, (i * 7 + ri * 3) % 5 === 0 ? (P.slabDark || 0xa69c8c) : (P.slab || 0xc8c0b0), { y: -0.07 - hash(i, ri) * 0.025, tone: 0.16 });
      }
      r0 = r1;
    });
    // 外圈的路緣石(比較深的石頭,一塊一塊)
    for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; b.add(K().bbox(0.78, 0.2, 0.34, 0.05), i % 3 ? (P.slabDark || 0xa69c8c) : (P.curb || 0x8a8274), { x: Math.cos(a) * 5.45, y: -0.02, z: Math.sin(a) * 5.45, ry: -a + Math.PI / 2, tone: 0.1 }); }
    // 中間的羅盤星徽(北方指向地下城)
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * TAU, L2 = i % 2 ? 0.55 : 0.85, s = new THREE.Shape();
      s.moveTo(0, 0.12); s.lineTo(L2, 0); s.lineTo(0, -0.12); s.lineTo(-0.05, 0);
      const g = new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.rotateY(a); g.deleteAttribute('uv');
      b.add(g, i === 2 ? 0xd8a840 : (i % 2 ? 0x8a7a68 : 0xe8dcc4), { y: 0.065 });
    }
    b.end();
    const grp = b.build(T.id, { mat: { rough: 0.88, grain: 0.2, scale: 4 } });
    grp.traverse(o => { if (o.isMesh) { o.receiveShadow = T.shadow; } });
    I.world.add(grp);
    if (grp.userData.solid) I.disposables.push(grp.userData.solid.geometry);
    if (grp.userData.glow) I.disposables.push(grp.userData.glow.geometry);
  }

  /* ================= 溪(從山上流到海)+ 橋 ================= */
  function buildRiver(ctx) {
    const { I, P, T } = ctx, rv = ctx.river; if (!rv) return;
    // 沿著折線取樣,寬度往下游變寬
    const pts = [];
    for (let i = 0; i < rv.length - 1; i++) {
      const [ax, ay] = rv[i], [bx, by] = rv[i + 1], n = Math.ceil(Math.hypot(bx - ax, by - ay) / 0.5);
      for (let k = 0; k < n; k++) pts.push([ax + (bx - ax) * k / n, ay + (by - ay) * k / n]);
    }
    pts.push(rv[rv.length - 1]);
    while (pts.length > 4 && ctx.rnAt(...pts[pts.length - 1]) > 1.0) pts.pop();   // 溪流到海邊就停(不要一片溪水蓋在海上)
    const pos = [], uv = [], fd = [], idx = []; let s = 0, lastH = 99;
    for (let k = 0; k < pts.length; k++) {
      const a = pts[Math.max(0, k - 1)], b = pts[Math.min(pts.length - 1, k + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
      const w = (0.9 + 1.1 * k / pts.length) * (ctx.S.riverW || 1);
      let h = ctx.riverBed(pts[k][0], pts[k][1]) + 0.32; h = Math.min(h, lastH); lastH = h;
      if (ctx.rnAt(pts[k][0], pts[k][1]) > 0.97) h = Math.min(h, 0.12);
      if (k) s += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]);
      const endF = Math.min(1, (pts.length - 1 - k) / 4);   // 最後幾公尺慢慢變透明,融進海裡
      for (const u of [-1, 0, 1]) { pos.push(pts[k][0] + nx * u * w / 2, h, -(pts[k][1] + ny * u * w / 2)); uv.push(u, s); fd.push(endF); }
    }
    for (let k = 0; k < pts.length - 1; k++) for (let c = 0; c < 2; c++) { const a = k * 3 + c, b = a + 1, d = a + 3, e = d + 1; idx.push(a, d, b, b, d, e); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('fade', new THREE.Float32BufferAttribute(fd, 1)); g.setIndex(idx);
    const lin = K().lin;
    const m = new THREE.ShaderMaterial({
      uniforms: { t: K().U.time, c1: { value: lin(P.shallow || 0x6fe0d8) }, c2: { value: lin(P.water) }, fogC: { value: lin(P.haze || P.sky) } },
      vertexShader: 'attribute float fade;varying vec2 vU;varying float vF;varying float vFd;void main(){vU=uv;vFd=fade;vec4 mv=modelViewMatrix*vec4(position,1.);vF=-mv.z;gl_Position=projectionMatrix*mv;}',
      fragmentShader: `uniform float t;uniform vec3 c1,c2,fogC;varying vec2 vU;varying float vF;varying float vFd;${K().NOISE}
        void main(){float e=abs(vU.x);vec3 c=mix(c2,c1,e*0.8);
        float fl=isl_n3(vec3(vU.x*2.0,vU.y*1.2-t*1.6,t*0.3));float st=smoothstep(0.62,0.82,fl);c=mix(c,vec3(0.95,1.0,1.0),st*0.45);
        float edge=smoothstep(0.7,0.98,e+(isl_n3(vec3(vU.y*3.0-t*2.0,e,1.))-0.5)*0.2);c=mix(c,vec3(1.0),edge*0.75);
        c=mix(c,fogC,smoothstep(110.,250.,vF));float fade=vFd;gl_FragColor=vec4(c,mix(0.82,0.95,edge)*fade);}`,
      transparent: true, depthWrite: false
    });
    m.polygonOffset = true; m.polygonOffsetFactor = -3; m.polygonOffsetUnits = -3;
    const river = new THREE.Mesh(g, m); river.renderOrder = 1; I.world.add(river); I.disposables.push(g, m);
    // 岸邊卵石、蘆葦
    const peb = [], reeds = [];
    for (let k = 2; k < pts.length - 2; k += 1) {
      const a = pts[k - 1], b = pts[k + 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, w = (0.9 + 1.1 * k / pts.length);
      for (const sd of [-1, 1]) {
        if (hash(k, sd * 3) > 0.55) { const u = sd * (w / 2 + 0.15 + hash(sd, k) * 0.35), x = pts[k][0] + nx * u, y = pts[k][1] + ny * u; peb.push([x, y, ctx.H(x, y) + 0.03, hash(k, sd) * TAU, 0.12 + hash(sd, k * 2) * 0.16, 0.08, 0.14]); }
        if (T.id !== 'low' && hash(k * 1.9, sd) > 0.82) { const u = sd * (w / 2 + 0.35), x = pts[k][0] + nx * u, y = pts[k][1] + ny * u; reeds.push([x, y, ctx.H(x, y), hash(k, sd) * TAU, 0.8 + hash(k, 5) * 0.5]); }
      }
    }
    inst(ctx, K().rock(11), peb, P.pebble || 0xb8b0a0, { flat: true, grain: 0.2 }, 0.2);
    if (reeds.length && typeof IslandNature !== 'undefined') IslandNature.reeds(ctx, reeds);
    ctx.riverPts = pts;
  }

  /* ================= 光暈(窗、燈、符文):一次畫完 ================= */
  function buildHalos(ctx, list) {
    const { I, T } = ctx; if (!list.length) return;
    const n = list.length, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), sz = new Float32Array(n), ph = new Float32Array(n);
    list.forEach((h, i) => { pos.set([h.p.x, h.p.y, h.p.z], i * 3); const c = K().lin(h.c); col.set([c.r, c.g, c.b], i * 3); sz[i] = h.s; ph[i] = hash(i, 3) * 6.28; });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('size', new THREE.BufferAttribute(sz, 1)); g.setAttribute('ph', new THREE.BufferAttribute(ph, 1));
    const tex = K().radialTex(2.2);
    const m = new THREE.ShaderMaterial({
      uniforms: { t: K().U.time, map: { value: tex }, scale: { value: 300 }, k: { value: ctx.S.dusk ? 0.75 : 0.42 } },
      vertexShader: 'attribute float size;attribute float ph;attribute vec3 color;uniform float t,scale;varying vec3 vC;varying float vA;void main(){vC=color;vA=0.85+0.15*sin(t*2.3+ph);vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=min(160.,size*scale/max(1.,-mv.z));gl_Position=projectionMatrix*mv;}',
      fragmentShader: 'uniform sampler2D map;uniform float k;varying vec3 vC;varying float vA;void main(){float a=texture2D(map,gl_PointCoord).a;gl_FragColor=vec4(vC*a*vA*k,1.);}',
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
    });
    const pts = new THREE.Points(g, m); pts.renderOrder = 5; pts.frustumCulled = false;
    I.world.add(pts); I.disposables.push(g, m, tex); I.haloMat = m;
  }

  /* ================= 生活動態:海鷗、蝴蝶、炊煙、光點 ================= */
  function buildLife(ctx, opts) {
    const { I, T, P } = ctx; I.life = [];
    if (T.id === 'low') return;
    // 海鷗:一個 InstancedMesh,翅膀在 shader 裡拍
    const nB = T.id === 'high' ? 9 : 5, bg = new THREE.BufferGeometry();
    const bv = [0, 0, 0.35, -0.08, 0.02, -0.25, 0.08, 0.02, -0.25,  0, 0.02, 0.15, -0.85, 0.12, -0.05, -0.05, 0.03, -0.15,  0, 0.02, 0.15, 0.05, 0.03, -0.15, 0.85, 0.12, -0.05];
    bg.setAttribute('position', new THREE.Float32BufferAttribute(bv, 3)); bg.computeVertexNormals();
    const bm = new THREE.MeshBasicMaterial({ color: K().lin(0xf4f4f0), side: THREE.DoubleSide });
    bm.onBeforeCompile = sh => {
      sh.uniforms.islTime = K().U.time;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float islTime;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat ip = instanceMatrix[3][0] * 0.7 + instanceMatrix[3][2];\nfloat fl = sin(islTime * 7.0 + ip) * 0.55;\ntransformed.y += abs(position.x) * fl;');
    };
    const birds = new THREE.InstancedMesh(bg, bm, nB); birds.frustumCulled = false;
    I.world.add(birds); I.disposables.push(bg, bm);
    I.birds = { mesh: birds, list: Array.from({ length: nB }, (_, i) => ({ r: 18 + hash(i, 1) * 22, h: 11 + hash(i, 2) * 8, sp: (0.12 + hash(i, 3) * 0.1) * (i % 3 ? 1 : -1), ph: hash(i, 4) * TAU, cx: (hash(i, 5) - 0.5) * 16, cy: (hash(i, 6) - 0.5) * 10 - 4, s: 0.9 + hash(i, 7) * 0.5 })) };
    // 蝴蝶:花圃與草地上飛來飛去(翅膀在 shader 裡拍)
    {
      const nF = T.id === 'high' ? 12 : 6, fg = new THREE.BufferGeometry();
      const fv = [0, 0, 0, -0.16, 0.0, 0.1, -0.13, 0, -0.1,  0, 0, 0, 0.13, 0, -0.1, 0.16, 0.0, 0.1,  0, 0, 0, -0.1, 0, -0.06, -0.08, 0, -0.17,  0, 0, 0, 0.08, 0, -0.17, 0.1, 0, -0.06];
      fg.setAttribute('position', new THREE.Float32BufferAttribute(fv, 3));
      const fm = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, vertexColors: false });
      fm.onBeforeCompile = sh => {
        sh.uniforms.islTime = K().U.time;
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float islTime;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat ip = instanceMatrix[3][0] * 3.1 + instanceMatrix[3][2] * 1.7;\nfloat fl = sin(islTime * 16.0 + ip);\ntransformed.y += abs(position.x) * 1.6 * fl;\ntransformed.x *= 0.55 + 0.45 * abs(cos(islTime * 16.0 + ip));');
      };
      const flies = new THREE.InstancedMesh(fg, fm, nF); flies.frustumCulled = false;
      const cols = [0xffd166, 0xff8fb0, 0x8fd0ff, 0xffffff, 0xffa060, 0xc8a0ff];
      const homes = [[-5.9, -10.4], [5.9, -10.4], [10, 11.5], [-4, -5], [4, -4], [-12, -11], [7, 4], [-7, 5], [14, -6], [-14, 9], [3, 8], [-9, -15]];
      for (let i = 0; i < nF; i++) flies.setColorAt(i, K().lin(cols[i % cols.length]));
      I.world.add(flies); I.disposables.push(fg, fm);
      I.flies = { mesh: flies, list: Array.from({ length: nF }, (_, i) => { const [x, y] = homes[i % homes.length]; return { x, y, h: ctx.H(x, y), r: 0.8 + hash(i, 31) * 1.4, sp: 0.5 + hash(i, 32) * 0.6, ph: hash(i, 33) * TAU }; }) };
    }
    // 炊煙、飄的光點/葉子:Points
    const smokes = (opts && opts.smoke) || [];
    if (smokes.length) {
      const per = 14, n = smokes.length * per, pos = new Float32Array(n * 3), seed = new Float32Array(n), org = new Float32Array(n * 3);
      smokes.forEach((s, j) => { for (let i = 0; i < per; i++) { const k = j * per + i; org.set([s.x, s.y, s.z], k * 3); pos.set([s.x, s.y, s.z], k * 3); seed[k] = i / per; } });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('org', new THREE.BufferAttribute(org, 3)); g.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
      const tex = K().radialTex(1.4);
      const m = new THREE.ShaderMaterial({
        uniforms: { t: K().U.time, map: { value: tex }, c: { value: K().lin(0xf2f0ec) } },
        vertexShader: 'attribute vec3 org;attribute float seed;uniform float t;varying float vA;void main(){float u=fract(t*0.12+seed);vec3 p=org+vec3(sin(u*6.+seed*20.)*0.35+u*1.6,u*4.2,-u*0.8);vA=smoothstep(0.,0.12,u)*(1.-u);vec4 mv=modelViewMatrix*vec4(p,1.);gl_PointSize=(0.6+u*2.2)*260./max(1.,-mv.z);gl_Position=projectionMatrix*mv;}',
        fragmentShader: 'uniform sampler2D map;uniform vec3 c;varying float vA;void main(){float a=texture2D(map,gl_PointCoord).a*vA*0.55;gl_FragColor=vec4(c,a);}',
        transparent: true, depthWrite: false
      });
      const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = 4; I.world.add(p); I.disposables.push(g, m, tex);
    }
    // 光點/花粉(高畫質)
    if (T.id === 'high') {
      const n = 90, pos = new Float32Array(n * 3), seed = new Float32Array(n);
      for (let i = 0; i < n; i++) { const a = hash(i, 21) * TAU, r = Math.sqrt(hash(i, 22)) * 24; const x = Math.cos(a) * r, y = Math.sin(a) * r; pos.set([x, ctx.H(x, y) + 0.5 + hash(i, 23) * 2.5, -y], i * 3); seed[i] = hash(i, 24); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
      const tex = K().radialTex(2.5);
      const m = new THREE.ShaderMaterial({
        uniforms: { t: K().U.time, map: { value: tex }, c: { value: K().lin(P.mote || 0xfff2b0) } },
        vertexShader: 'attribute float seed;uniform float t;varying float vA;void main(){vec3 p=position+vec3(sin(t*0.4+seed*30.)*0.8,sin(t*0.7+seed*11.)*0.4,cos(t*0.33+seed*17.)*0.8);vA=0.5+0.5*sin(t*1.5+seed*40.);vec4 mv=modelViewMatrix*vec4(p,1.);gl_PointSize=7.*30./max(1.,-mv.z)+1.5;gl_Position=projectionMatrix*mv;}',
        fragmentShader: 'uniform sampler2D map;uniform vec3 c;varying float vA;void main(){float a=texture2D(map,gl_PointCoord).a*vA;gl_FragColor=vec4(c*a*0.9,1.);}',
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
      });
      const p = new THREE.Points(g, m); p.frustumCulled = false; I.world.add(p); I.disposables.push(g, m, tex);
    }
  }
  const _M = { m: null, q: null, v: null, s: null };
  function tick(ctx, dt, time) {
    const I = ctx.I;
    if (I.clouds) for (const c of I.clouds) { c.position.x += dt * c.userData.drift; if (c.position.x > 190) c.position.x = -190; }
    if (!_M.m) { _M.m = new THREE.Matrix4(); _M.q = new THREE.Quaternion(); _M.v = new THREE.Vector3(); _M.s = new THREE.Vector3(); _M.e = new THREE.Euler(); }
    if (I.birds) {
      if (!_M.m) { _M.m = new THREE.Matrix4(); _M.q = new THREE.Quaternion(); _M.v = new THREE.Vector3(); _M.s = new THREE.Vector3(); _M.e = new THREE.Euler(); }
      I.birds.list.forEach((b, i) => {
        const a = b.ph + time * b.sp, x = b.cx + Math.cos(a) * b.r, z = -(b.cy + Math.sin(a) * b.r * 0.7), y = b.h + Math.sin(time * 0.6 + i) * 1.2;
        const dx = -Math.sin(a) * b.r * Math.sign(b.sp), dz = -Math.cos(a) * b.r * 0.7 * Math.sign(b.sp);
        _M.e.set(0, Math.atan2(dx, dz), -Math.sign(b.sp) * 0.25); _M.q.setFromEuler(_M.e);
        _M.m.compose(_M.v.set(x, y, z), _M.q, _M.s.set(b.s, b.s, b.s)); I.birds.mesh.setMatrixAt(i, _M.m);
      });
      I.birds.mesh.instanceMatrix.needsUpdate = true;
    }
    if (I.flies) {
      I.flies.list.forEach((f, i) => {
        const a = f.ph + time * f.sp, x = f.x + Math.cos(a) * f.r + Math.sin(a * 2.3) * 0.3, z = -(f.y + Math.sin(a * 1.3) * f.r), y = f.h + 0.7 + Math.sin(time * 2.1 + i) * 0.25 + Math.abs(Math.sin(a * 3)) * 0.3;
        _M.e.set(0, -a + Math.PI / 2, 0); _M.q.setFromEuler(_M.e); _M.m.compose(_M.v.set(x, y, z), _M.q, _M.s.set(1, 1, 1)); I.flies.mesh.setMatrixAt(i, _M.m);
      });
      I.flies.mesh.instanceMatrix.needsUpdate = true;
    }
    if (I.seaMat) { I.seaMat.uniforms.camP.value.copy(I.camera.position); }
  }

  return { pathCurves, pathDist, roadAt, ensureDF, buildTerrain, buildSea, buildSky, buildPaths, buildPlaza, buildRiver, buildHalos, buildLife, tick, inst, vnoise, fbm, hash };
})();
