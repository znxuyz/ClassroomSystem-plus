/* ============================================
   守護獸房間的五種風格
   ────────────────────────────────────────────
   換風格不是換牆壁的顏色,是**整間房間換一套**:
     · 牆、地板、天花板的花紋(全部用 canvas 畫,不載圖檔)
     · 窗戶的形狀(方窗、和風圓窗、潛水艇舷窗)與窗外的景色
     · 天花板的燈(吊燈、提燈、星球、和紙方燈、水母)
     · 那張電腦桌(木書桌、樹幹桌、懸浮控制台、日式矮桌、貝殼桌)
     · 地毯與牆上的畫

   為什麼全部用程式畫:這個專案沒有 build step,而且 file:// 下
   fetch 會被擋 —— 一張外部貼圖都載不進來。canvas 畫的貼圖沒有這個問題,
   也不必維護一堆圖檔。

   ── 怎麼加一種新風格 ──
   1. assets/room/shells-data.js 多一筆
   2. 這裡的 SPEC 多一筆(窗、燈、桌、地毯、畫各用哪一種)
   3. 補它的牆/地板/天花板/窗外(paint 開頭的那幾支)
   4. js/feature-petroom.js 的 LOOKS 補它的光

   ── 座標 ──
   和 feature-petroom.js 一樣:地板 (x, y) = three (x, 0, -y),
   後牆(有窗那一面)在 y = +ROOM/2。
============================================ */

const RoomThemes = {

  /* 每一種風格由哪幾個零件組成。測試讀這一份確認五種真的不一樣 */
  SPEC: {
    wood:   { window: 'rect',     lamp: 'cone',    desk: 'classic',  rug: 'round',
              pics: ['hills', 'flowers', 'paw'], board: 'cork', door: 'panel', mailbox: 'postbox' },
    forest: { window: 'cabin',    lamp: 'lantern', desk: 'log',      rug: 'leaf',
              pics: ['mushroom', 'leaf', 'tree'], board: 'map', door: 'plank', mailbox: 'birdhouse' },
    sakura: { window: 'round',    lamp: 'washi',   desk: 'lowtable', rug: 'bamboo',
              pics: ['scrollBranch', 'scrollMountain', 'seigaiha'], board: 'seigaiha', door: 'shoji', mailbox: 'kotobako' },
    ocean:  { window: 'porthole', lamp: 'jelly',   desk: 'shell',    rug: 'starfish',
              pics: ['fish', 'shell', 'whale'], board: 'chart', door: 'hatch', mailbox: 'porthole' },
    night:  { window: 'space',    lamp: 'planet',  desk: 'console',  rug: 'magic',
              pics: ['constellation', 'saturn', 'rocket'], board: 'starmap', door: 'scifi', mailbox: 'capsule' }
  },

  spec(id) { return this.SPEC[id] || this.SPEC.wood; },

  /* ================= 小工具 ================= */

  rng(seed) {
    let s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return () => (s = (s * 16807) % 2147483647) / 2147483647;
  },

  cv(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return [c, c.getContext('2d')];
  },

  /* sRGB 0–255 → three 的線性顏色(renderer 輸出時才轉回 sRGB) */
  lin(r, g, b) {
    return new THREE.Color(r / 255, g / 255, b / 255).convertSRGBToLinear();
  },

  tex(c, rx, ry) {
    const T = THREE;
    const t = new T.CanvasTexture(c);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.encoding = T.sRGBEncoding;
    t.anisotropy = 4;
    if (rx) t.repeat.set(rx, ry || rx);
    return t;
  },

  /* 畫在接縫附近的東西要在另一邊再畫一次,貼圖接起來才看不出縫 */
  wrap9(w, h, fn) {
    for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) fn(ox, oy);
  },

  noise(g, w, h, amt, seed) {
    const img = g.getImageData(0, 0, w, h), d = img.data, rnd = this.rng(seed || 9);
    for (let i = 0; i < d.length; i += 4) {
      const n = (rnd() - 0.5) * 2 * amt;
      d[i] += n; d[i + 1] += n; d[i + 2] += n;
    }
    g.putImageData(img, 0, 0);
  },

  /* 這一套風格自己建的材質,換風格時要釋放 */
  own(m) { m.userData.own = true; return m; },
  std(o) {
    return this.own(new THREE.MeshStandardMaterial(
      Object.assign({ roughness: 0.85, metalness: 0 }, o)));
  },
  basic(o) { return this.own(new THREE.MeshBasicMaterial(o)); },
  glow(rgb, k, o) {
    const c = this.lin(...rgb);
    return this.std(Object.assign({ color: c, emissive: c, emissiveIntensity: k || 1 }, o || {}));
  },

  /* ShapeGeometry 的 UV 是公尺;要整張貼上去時重新攤成 0–1 */
  fitUV(geo) {
    geo.computeBoundingBox();
    const bb = geo.boundingBox, p = geo.attributes.position, uv = geo.attributes.uv;
    const w = bb.max.x - bb.min.x || 1, h = bb.max.y - bb.min.y || 1;
    for (let i = 0; i < p.count; i++) {
      uv.setXY(i, (p.getX(i) - bb.min.x) / w, (p.getY(i) - bb.min.y) / h);
    }
    uv.needsUpdate = true;
    return geo;
  },

  /* 一張平面,地板座標。face 是它貼在哪一面牆上('back'|'front'|'left'|'right'),
     正面一律朝房間裡;'up' 是平放在地上、'down' 是貼在天花板 */
  plane(parent, w, h, x, y, z, mat, face) {
    const T = THREE;
    const m = new T.Mesh(new T.PlaneGeometry(w, h), mat);
    m.position.set(x, z, -y);
    const rot = { back: 0, front: Math.PI, left: Math.PI / 2, right: -Math.PI / 2 };
    if (face === 'up') m.rotation.x = -Math.PI / 2;
    else if (face === 'down') m.rotation.x = Math.PI / 2;
    else m.rotation.y = rot[face] || 0;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  },

  /* ================= 牆、地板、天花板的花紋 =================
     每一支回傳 { map, emissiveMap?, tile: [寬, 高](公尺), ... } */

  floorWood(tone, seed) {
    const S = 1024, [c, g] = this.cv(S, S), rnd = this.rng(seed || 11);
    const rows = 10, rh = S / rows;
    const lo = tone || [204, 164, 112], span = [34, 36, 38];
    for (let i = 0; i < rows; i++) {
      const start = rnd() * S;
      let x = start;
      while (x < start + S - 1) {
        const len = Math.min(260 + rnd() * 420, start + S - x);
        const t = rnd();
        const base = lo.map((v, k) => Math.round(v + t * span[k]));
        const grains = Array.from({ length: 14 }, () => ({
          y: rnd() * rh, a: 0.04 + rnd() * 0.09, w: 0.8 + rnd() * 1.6,
          amp: rnd() * 3, f: 1 + rnd() * 3, ph: rnd() * 6, dark: rnd() > 0.35 }));
        const knot = rnd() < 0.22 ? { x: rnd() * len, y: rh * (0.3 + rnd() * 0.4), r: 4 + rnd() * 6 } : null;
        for (const ox of [x, x - S]) {
          g.save();
          g.beginPath(); g.rect(ox, i * rh, len, rh); g.clip();
          g.fillStyle = `rgb(${base})`;
          g.fillRect(ox, i * rh, len, rh);
          for (const gr of grains) {
            g.strokeStyle = gr.dark ? `rgba(110,70,35,${gr.a})` : `rgba(255,240,210,${gr.a})`;
            g.lineWidth = gr.w;
            g.beginPath();
            for (let k = 0; k <= len + 16; k += 16) {
              const yy = i * rh + gr.y + Math.sin(k / len * Math.PI * gr.f + gr.ph) * gr.amp;
              if (k) g.lineTo(ox + k, yy); else g.moveTo(ox, yy);
            }
            g.stroke();
          }
          if (knot) {
            const kg = g.createRadialGradient(ox + knot.x, i * rh + knot.y, 0,
                                              ox + knot.x, i * rh + knot.y, knot.r * 2);
            kg.addColorStop(0, 'rgba(90,55,25,.7)');
            kg.addColorStop(1, 'rgba(90,55,25,0)');
            g.fillStyle = kg;
            g.beginPath(); g.ellipse(ox + knot.x, i * rh + knot.y, knot.r * 2.4, knot.r, 0, 0, 7); g.fill();
          }
          g.restore();
          g.fillStyle = 'rgba(70,40,20,.5)';
          g.fillRect(ox, i * rh, 2, rh);
        }
        x += len;
      }
      g.fillStyle = 'rgba(70,40,20,.55)';
      g.fillRect(0, i * rh, S, 2);
    }
    this.noise(g, S, S, 5, 5);
    return { map: this.tex(c), tile: [3, 3] };
  },

  plaster(rgb, seed) {
    const S = 512, [c, g] = this.cv(S, S), rnd = this.rng(seed || 21);
    g.fillStyle = `rgb(${rgb})`;
    g.fillRect(0, 0, S, S);
    for (let i = 0; i < 70; i++) {
      const x = rnd() * S, y = rnd() * S, r = 30 + rnd() * 90, light = rnd() > 0.5;
      this.wrap9(S, S, (ox, oy) => {
        const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
        gr.addColorStop(0, light ? 'rgba(255,255,255,.035)' : 'rgba(120,100,70,.025)');
        gr.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = gr;
        g.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
      });
    }
    this.noise(g, S, S, 7, seed || 4);
    return { map: this.tex(c), tile: [2, 2] };
  },

  /* 星空永夜:深藍的銀河,有星雲與一條銀河帶 */
  galaxy(seed) {
    const W = 2048, Hh = 1024, [c, g] = this.cv(W, Hh), rnd = this.rng(seed || 31);
    const bg = g.createLinearGradient(0, 0, 0, Hh);
    bg.addColorStop(0, 'rgb(10,14,46)');
    bg.addColorStop(1, 'rgb(26,22,68)');
    g.fillStyle = bg;
    g.fillRect(0, 0, W, Hh);
    g.globalCompositeOperation = 'lighter';
    const neb = [[80, 50, 170], [30, 110, 190], [170, 60, 150], [40, 160, 180]];
    for (let i = 0; i < 46; i++) {
      const x = rnd() * W, y = rnd() * Hh, r = 120 + rnd() * 320, col = neb[i % 4];
      this.wrap9(W, Hh, (ox, oy) => {
        const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
        gr.addColorStop(0, `rgba(${col},.13)`);
        gr.addColorStop(1, `rgba(${col},0)`);
        g.fillStyle = gr;
        g.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
      });
    }
    // 銀河帶:沿一條正弦曲線的細碎星點
    for (let i = 0; i < 2600; i++) {
      const x = rnd() * W;
      const y = Hh / 2 + Math.sin(x / W * Math.PI * 2) * 200 + (rnd() + rnd() + rnd() - 1.5) * 120;
      g.fillStyle = `rgba(220,215,255,${0.12 + rnd() * 0.35})`;
      g.fillRect(x, (y + Hh) % Hh, 1.4, 1.4);
    }
    for (let i = 0; i < 1800; i++) {
      const tint = rnd();
      g.fillStyle = tint < 0.15 ? `rgba(255,230,180,${0.3 + rnd() * 0.7})`
                  : tint < 0.3 ? `rgba(180,210,255,${0.3 + rnd() * 0.7})`
                  : `rgba(255,255,255,${0.3 + rnd() * 0.7})`;
      g.beginPath(); g.arc(rnd() * W, rnd() * Hh, 0.4 + rnd() * 1.2, 0, 7); g.fill();
    }
    for (let i = 0; i < 60; i++) {
      const x = 20 + rnd() * (W - 40), y = 20 + rnd() * (Hh - 40), r = 7 + rnd() * 9;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, 'rgba(255,255,255,.9)');
      gr.addColorStop(1, 'rgba(160,190,255,0)');
      g.fillStyle = gr;
      g.fillRect(x - r, y - r, r * 2, r * 2);
      g.strokeStyle = 'rgba(255,255,255,.55)';
      g.lineWidth = 1;
      g.beginPath(); g.moveTo(x - r * 1.4, y); g.lineTo(x + r * 1.4, y);
      g.moveTo(x, y - r * 1.4); g.lineTo(x, y + r * 1.4); g.stroke();
    }
    g.globalCompositeOperation = 'source-over';
    const t = this.tex(c);
    return { map: t, emissiveMap: t, tile: [8, 4] };
  },

  /* 星空的地板:深色金屬地磚 + 會發光的幾何線條 */
  techFloor() {
    const S = 1024, [c, g] = this.cv(S, S), [ce, ge] = this.cv(S, S), rnd = this.rng(41);
    g.fillStyle = 'rgb(16,19,34)';
    g.fillRect(0, 0, S, S);
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
      const v = Math.round(rnd() * 8);
      g.fillStyle = `rgb(${22 + v},${26 + v},${44 + v})`;
      g.fillRect(i * 128 + 3, j * 128 + 3, 122, 122);
      g.fillStyle = 'rgba(255,255,255,.04)';
      g.fillRect(i * 128 + 3, j * 128 + 3, 122, 3);
    }
    ge.fillStyle = '#000';
    ge.fillRect(0, 0, S, S);
    const lines = (ctx, k) => {
      ctx.lineCap = 'round';
      ctx.shadowBlur = 14;
      // 大方格
      ctx.strokeStyle = `rgba(60,220,255,${0.95 * k})`;
      ctx.shadowColor = 'rgba(60,220,255,1)';
      ctx.lineWidth = 3;
      for (let i = 0; i <= 4; i++) {
        ctx.beginPath(); ctx.moveTo(i * 256, 0); ctx.lineTo(i * 256, S); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, i * 256); ctx.lineTo(S, i * 256); ctx.stroke();
      }
      // 方格裡的菱形
      ctx.strokeStyle = `rgba(170,110,255,${0.9 * k})`;
      ctx.shadowColor = 'rgba(170,110,255,1)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
        const x0 = i * 256, y0 = j * 256;
        ctx.beginPath();
        ctx.moveTo(x0 + 128, y0 + 28); ctx.lineTo(x0 + 228, y0 + 128);
        ctx.lineTo(x0 + 128, y0 + 228); ctx.lineTo(x0 + 28, y0 + 128); ctx.closePath();
        ctx.stroke();
        ctx.beginPath(); ctx.arc(x0 + 128, y0 + 128, 22, 0, 7); ctx.stroke();
      }
      // 交叉點
      ctx.fillStyle = `rgba(200,250,255,${k})`;
      ctx.shadowColor = 'rgba(60,220,255,1)';
      for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) {
        ctx.beginPath(); ctx.arc(i * 256, j * 256, 7, 0, 7); ctx.fill();
      }
      ctx.shadowBlur = 0;
    };
    lines(g, 0.55);
    lines(ge, 1);
    return { map: this.tex(c), emissiveMap: this.tex(ce), tile: [3, 3] };
  },

  /* 森林小屋:一根一根橫放的原木 */
  logWall() {
    const S = 1024, [c, g] = this.cv(S, S), rnd = this.rng(51);
    const n = 16, lh = S / n;
    for (let i = 0; i < n; i++) {
      const y0 = i * lh, m = 0.85 + rnd() * 0.3;
      const col = (r, gg, b) => `rgb(${Math.round(r * m)},${Math.round(gg * m)},${Math.round(b * m)})`;
      const gr = g.createLinearGradient(0, y0, 0, y0 + lh);
      gr.addColorStop(0, col(62, 38, 18));
      gr.addColorStop(0.16, col(122, 82, 46));
      gr.addColorStop(0.42, col(162, 114, 68));
      gr.addColorStop(0.78, col(124, 84, 46));
      gr.addColorStop(1, col(58, 36, 16));
      g.fillStyle = gr;
      g.fillRect(0, y0, S, lh);
      for (let k = 0; k < 18; k++) {
        const yy = y0 + 6 + rnd() * (lh - 12), cyc = 1 + Math.floor(rnd() * 4), ph = rnd() * 6;
        g.strokeStyle = rnd() > 0.4 ? `rgba(70,42,20,${0.06 + rnd() * 0.08})`
                                    : `rgba(230,190,140,${0.05 + rnd() * 0.06})`;
        g.lineWidth = 1 + rnd() * 1.5;
        g.beginPath();
        for (let x = 0; x <= S; x += 16) {
          const v = yy + Math.sin(x / S * Math.PI * 2 * cyc + ph) * 3;
          if (x) g.lineTo(x, v); else g.moveTo(x, v);
        }
        g.stroke();
      }
      for (let k = 0; k < 2; k++) {
        if (rnd() < 0.4) continue;
        const kx = rnd() * S, ky = y0 + lh * (0.3 + rnd() * 0.4), kr = 5 + rnd() * 6;
        for (const ox of [-S, 0, S]) {
          const kg = g.createRadialGradient(kx + ox, ky, 0, kx + ox, ky, kr * 2);
          kg.addColorStop(0, 'rgba(60,35,15,.85)');
          kg.addColorStop(0.5, 'rgba(90,55,28,.5)');
          kg.addColorStop(1, 'rgba(90,55,28,0)');
          g.fillStyle = kg;
          g.beginPath(); g.ellipse(kx + ox, ky, kr * 2.2, kr, 0, 0, 7); g.fill();
        }
      }
      // 原木之間的縫:深色一條 + 填縫的淺色
      g.fillStyle = 'rgba(30,18,8,.9)';
      g.fillRect(0, y0, S, 3);
      g.fillStyle = 'rgba(196,178,140,.55)';
      g.fillRect(0, y0 + 3, S, 2);
    }
    this.noise(g, S, S, 5, 52);
    const t = this.tex(c);
    return { map: t, bumpMap: t, bumpScale: 0.04, tile: [4, 4] };
  },

  /* 森林的地板:石板 + 縫裡長出來的草 */
  stoneFloor() {
    const S = 1024, [c, g] = this.cv(S, S), rnd = this.rng(61);
    g.fillStyle = 'rgb(70,108,46)';
    g.fillRect(0, 0, S, S);
    for (let i = 0; i < 9000; i++) {
      const x = rnd() * S, y = rnd() * S, l = 6 + rnd() * 10, a = -Math.PI / 2 + (rnd() - 0.5) * 1.1;
      g.strokeStyle = `rgba(${60 + rnd() * 60 | 0},${100 + rnd() * 70 | 0},${36 + rnd() * 40 | 0},.85)`;
      g.lineWidth = 1.4;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
    const n = 5, cell = S / n, jit = cell * 0.17;
    const P = [];
    for (let i = 0; i <= n; i++) {
      P[i] = [];
      for (let j = 0; j <= n; j++) {
        if (i === n) P[i][j] = [P[0][j % n][0] + S, P[0][j % n][1] + (j === n ? S : 0)];
        else if (j === n) P[i][j] = [P[i][0][0], P[i][0][1] + S];
        else P[i][j] = [i * cell + (rnd() - 0.5) * 2 * jit, j * cell + (rnd() - 0.5) * 2 * jit];
      }
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const q = [P[i][j], P[i + 1][j], P[i + 1][j + 1], P[i][j + 1]];
      const cx = q.reduce((a, p) => a + p[0], 0) / 4, cy = q.reduce((a, p) => a + p[1], 0) / 4;
      const pts = q.map(p => [cx + (p[0] - cx) * 0.86, cy + (p[1] - cy) * 0.86]);
      const v = 132 + Math.round(rnd() * 40);
      const specks = Array.from({ length: 160 }, () => [rnd(), rnd(), rnd() > 0.5, 1 + rnd() * 2.5]);
      const moss = Array.from({ length: 10 }, () => [Math.floor(rnd() * 4), rnd(), 4 + rnd() * 8]);
      this.wrap9(S, S, (ox, oy) => {
        if (cx + ox < -cell || cx + ox > S + cell || cy + oy < -cell || cy + oy > S + cell) return;
        const p = pts.map(([x, y]) => [x + ox, y + oy]);
        const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        g.save();
        g.beginPath();
        let m0 = mid(p[3], p[0]);
        g.moveTo(m0[0], m0[1]);
        for (let k = 0; k < 4; k++) {
          const m1 = mid(p[k], p[(k + 1) % 4]);
          g.quadraticCurveTo(p[k][0], p[k][1], m1[0], m1[1]);
        }
        g.closePath();
        g.fillStyle = `rgb(${v},${v - 2},${v - 10})`;
        g.fill();
        g.clip();
        const minx = Math.min(...p.map(a => a[0])), maxx = Math.max(...p.map(a => a[0]));
        const miny = Math.min(...p.map(a => a[1])), maxy = Math.max(...p.map(a => a[1]));
        for (const [sx, sy, dark, r] of specks) {
          g.fillStyle = dark ? 'rgba(60,60,50,.18)' : 'rgba(255,255,240,.16)';
          g.fillRect(minx + sx * (maxx - minx), miny + sy * (maxy - miny), r, r);
        }
        const sh = g.createLinearGradient(minx, miny, maxx, maxy);
        sh.addColorStop(0, 'rgba(255,255,255,.12)');
        sh.addColorStop(1, 'rgba(0,0,0,.16)');
        g.fillStyle = sh;
        g.fillRect(minx, miny, maxx - minx, maxy - miny);
        g.restore();
        g.strokeStyle = 'rgba(40,40,28,.45)';
        g.lineWidth = 3;
        g.stroke();
        for (const [k, t, r] of moss) {
          const a = p[k], b = p[(k + 1) % 4];
          g.fillStyle = 'rgba(90,140,60,.55)';
          g.beginPath(); g.arc(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, r, 0, 7); g.fill();
        }
      });
    }
    return { map: this.tex(c), tile: [2.4, 2.4] };
  },

  /* 櫻花和室的牆:下面一段木板、中間木格柵配和紙、上面一根長押 */
  shojiWall() {
    const W = 512, Hh = 1024, [c, g] = this.cv(W, Hh), rnd = this.rng(71);
    const Z = z => (3.2 - z) * 320;            // 公尺 → 畫布的 y(由上往下)
    g.fillStyle = 'rgb(236,226,208)';
    g.fillRect(0, 0, W, Hh);
    // 和紙
    g.fillStyle = 'rgb(247,240,224)';
    g.fillRect(0, Z(2.45), W, Z(0.45) - Z(2.45));
    for (let i = 0; i < 420; i++) {
      const x = rnd() * W, y = Z(2.45) + rnd() * (Z(0.45) - Z(2.45));
      g.strokeStyle = `rgba(200,184,150,${0.12 + rnd() * 0.2})`;
      g.lineWidth = 0.8;
      g.beginPath(); g.moveTo(x, y);
      g.quadraticCurveTo(x + (rnd() - 0.5) * 20, y + (rnd() - 0.5) * 20, x + (rnd() - 0.5) * 30, y + (rnd() - 0.5) * 30);
      g.stroke();
    }
    // 木格柵
    const wood = 'rgb(112,78,48)';
    g.fillStyle = wood;
    for (let x = 0; x <= W; x += 128) g.fillRect(x - 4, Z(2.45), 8, Z(0.45) - Z(2.45));
    g.fillRect(0, Z(2.45), 12, Z(0.45) - Z(2.45));
    g.fillRect(W - 12, Z(2.45), 12, Z(0.45) - Z(2.45));
    for (let y = Z(2.45); y <= Z(0.45); y += 80) g.fillRect(0, y - 3, W, 6);
    g.fillRect(0, Z(2.45) - 8, W, 16);
    g.fillRect(0, Z(0.45) - 10, W, 20);
    // 格子的立體感:每一根下緣一條暗線
    g.fillStyle = 'rgba(40,24,12,.35)';
    for (let y = Z(2.45); y <= Z(0.45); y += 80) g.fillRect(0, y + 3, W, 2);
    // 腰板
    g.fillStyle = 'rgb(152,106,66)';
    g.fillRect(0, Z(0.45) + 10, W, Hh - Z(0.45) - 10);
    for (let x = 0; x < W; x += 64) {
      g.fillStyle = 'rgba(60,36,18,.55)';
      g.fillRect(x, Z(0.45) + 10, 2, Hh);
      for (let k = 0; k < 4; k++) {
        g.fillStyle = `rgba(80,50,26,${0.08 + rnd() * 0.1})`;
        g.fillRect(x + 8 + rnd() * 48, Z(0.45) + 10, 1.5, Hh);
      }
    }
    // 長押
    g.fillStyle = 'rgb(98,66,40)';
    g.fillRect(0, Z(2.62), W, Z(2.45) - Z(2.62) - 8);
    g.fillStyle = 'rgba(255,230,190,.25)';
    g.fillRect(0, Z(2.62), W, 3);
    this.noise(g, W, Hh, 4, 72);
    return { map: this.tex(c), tile: [1.6, 3.2] };
  },

  /* 榻榻米:草蓆的編織紋 + 長邊的深色布邊 */
  tatami() {
    const S = 1024, [c, g] = this.cv(S, S), rnd = this.rng(81);
    const k = S / 3.6;                                    // 每公尺幾 px
    const mats = [
      [0, 0, 1.8, 0.9], [1.8, 0, 1.8, 0.9],
      [0, 0.9, 0.9, 1.8], [0.9, 0.9, 0.9, 1.8], [1.8, 0.9, 0.9, 1.8], [2.7, 0.9, 0.9, 1.8],
      [0.9, 2.7, 1.8, 0.9], [2.7, 2.7, 1.8, 0.9]
    ];
    g.fillStyle = 'rgb(90,80,50)';
    g.fillRect(0, 0, S, S);
    for (const [mx, my, mw, mh] of mats) {
      const v = Math.round((rnd() - 0.5) * 14);
      for (const ox of [0, -S]) {
        const x = mx * k + ox, y = my * k, w = mw * k, h = mh * k;
        if (x > S || x + w < 0) continue;
        const horiz = w > h;
        g.save();
        g.beginPath(); g.rect(x, y, w, h); g.clip();
        g.fillStyle = `rgb(${200 + v},${194 + v},${130 + v})`;
        g.fillRect(x, y, w, h);
        // 藺草:沿著短邊方向一條一條
        for (let t = 0; t < (horiz ? w : h); t += 3) {
          g.fillStyle = (t / 3) % 2 ? 'rgba(120,110,50,.13)' : 'rgba(255,250,210,.10)';
          if (horiz) g.fillRect(x + t, y, 1.5, h); else g.fillRect(x, y + t, w, 1.5);
        }
        // 經線
        g.fillStyle = 'rgba(110,100,50,.12)';
        for (let t = 6; t < (horiz ? h : w); t += 12) {
          if (horiz) g.fillRect(x, y + t, w, 1); else g.fillRect(x + t, y, 1, h);
        }
        // 長邊的布邊
        const hw = 0.035 * k;
        g.fillStyle = 'rgb(34,38,54)';
        if (horiz) { g.fillRect(x, y, w, hw); g.fillRect(x, y + h - hw, w, hw); }
        else { g.fillRect(x, y, hw, h); g.fillRect(x + w - hw, y, hw, h); }
        g.fillStyle = 'rgba(190,175,130,.35)';
        if (horiz) {
          for (let t = 0; t < w; t += 10) { g.fillRect(x + t, y + hw / 2 - 1, 5, 2); g.fillRect(x + t, y + h - hw / 2 - 1, 5, 2); }
        } else {
          for (let t = 0; t < h; t += 10) { g.fillRect(x + hw / 2 - 1, y + t, 2, 5); g.fillRect(x + w - hw / 2 - 1, y + t, 2, 5); }
        }
        g.restore();
        g.strokeStyle = 'rgba(70,60,30,.7)';
        g.lineWidth = 2;
        g.strokeRect(x + 1, y + 1, w - 2, h - 2);
      }
    }
    return { map: this.tex(c), tile: [3.6, 3.6] };
  },

  /* 海底的牆:上淺下深的水色 */
  waterWall() {
    const W = 512, Hh = 1024, [c, g] = this.cv(W, Hh);
    const gr = g.createLinearGradient(0, 0, 0, Hh);
    gr.addColorStop(0, 'rgb(118,204,230)');
    gr.addColorStop(0.5, 'rgb(62,154,200)');
    gr.addColorStop(1, 'rgb(30,96,148)');
    g.fillStyle = gr;
    g.fillRect(0, 0, W, Hh);
    g.globalAlpha = 0.42;
    this.causticDraw(g, W, Hh, 5, 91);
    g.globalAlpha = 1;
    this.noise(g, W, Hh, 4, 92);
    return { map: this.tex(c), tile: [2, 3.2] };
  },

  /* 水波的光紋:一張透明的網,疊在牆與地板上慢慢流動 */
  causticDraw(g, W, Hh, n, seed) {
    const rnd = this.rng(seed), cw = W / n, chh = Hh / n;
    const P = [];
    for (let i = 0; i <= n; i++) {
      P[i] = [];
      for (let j = 0; j <= n; j++) {
        const ii = i % n, jj = j % n;
        if (i < n && j < n) P[i][j] = [i * cw + (rnd() - 0.5) * cw * 0.7, j * chh + (rnd() - 0.5) * chh * 0.7];
        else P[i][j] = [P[ii][jj][0] + (i === n ? W : 0), P[ii][jj][1] + (j === n ? Hh : 0)];
      }
    }
    const ctrl = Array.from({ length: (n + 1) * (n + 1) * 2 }, () => [(rnd() - 0.5) * cw * 0.6, (rnd() - 0.5) * chh * 0.6]);
    g.strokeStyle = 'rgba(255,255,255,.9)';
    g.lineCap = 'round';
    g.shadowColor = 'rgba(255,255,255,1)';
    g.shadowBlur = 6;
    this.wrap9(W, Hh, (ox, oy) => {
      let q = 0;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        const a = P[i][j];
        for (const b of [P[i + 1][j], P[i][j + 1]]) {
          const cc = ctrl[q++];
          g.lineWidth = 1.4;
          g.beginPath();
          g.moveTo(a[0] + ox, a[1] + oy);
          g.quadraticCurveTo((a[0] + b[0]) / 2 + cc[0] + ox, (a[1] + b[1]) / 2 + cc[1] + oy, b[0] + ox, b[1] + oy);
          g.stroke();
        }
      }
    });
    g.shadowBlur = 0;
  },

  causticTex(seed) {
    const S = 512, [c, g] = this.cv(S, S);
    this.causticDraw(g, S, S, 9, seed);
    return this.tex(c);
  },

  /* 海底的地板:細沙 + 一道一道的沙紋 */
  sandFloor() {
    const S = 1024, [c, g] = this.cv(S, S), rnd = this.rng(101);
    g.fillStyle = 'rgb(228,210,166)';
    g.fillRect(0, 0, S, S);
    this.noise(g, S, S, 12, 102);
    const rows = 26;
    for (let r = 0; r < rows; r++) {
      const base = r * S / rows, ph = rnd() * 6, ph2 = rnd() * 6;
      const path = oy => {
        g.beginPath();
        for (let x = 0; x <= S; x += 8) {
          const y = base + oy + Math.sin(x / S * Math.PI * 4 + ph) * 10 + Math.sin(x / S * Math.PI * 10 + ph2) * 4;
          if (x) g.lineTo(x, y); else g.moveTo(x, y);
        }
      };
      for (const oy of [-S, 0, S]) {
        g.strokeStyle = 'rgba(255,246,214,.5)'; g.lineWidth = 5; path(oy); g.stroke();
        g.strokeStyle = 'rgba(150,120,80,.26)'; g.lineWidth = 3; path(oy + 6); g.stroke();
      }
    }
    for (let i = 0; i < 40; i++) {
      const x = 20 + rnd() * (S - 40), y = 20 + rnd() * (S - 40), r = 3 + rnd() * 5;
      if (rnd() < 0.5) {
        g.fillStyle = `rgba(${240 + rnd() * 15 | 0},${210 + rnd() * 30 | 0},${200 + rnd() * 30 | 0},.9)`;
        g.beginPath(); g.moveTo(x, y + r);
        g.arc(x, y + r, r * 1.6, Math.PI * 1.2, Math.PI * 1.8); g.closePath(); g.fill();
      } else {
        g.fillStyle = 'rgba(120,100,80,.45)';
        g.beginPath(); g.ellipse(x, y, r, r * 0.7, rnd() * 3, 0, 7); g.fill();
      }
    }
    return { map: this.tex(c), tile: [3, 3] };
  },

  /* ================= 窗外的景色 =================
     一張 16 × 4 公尺的大圖放在後牆外面,三扇窗看出去是同一片風景,
     走動的時候有一點視差 —— 比每扇窗各貼一張照片像真的窗外。
     畫布 2048×512 = 每公尺 128 px;窗戶大約在 y 160–360 之間。 */

  backdrop(id) {
    const W = 2048, Hh = 512, [c, g] = this.cv(W, Hh), rnd = this.rng(200 + id.length);
    const sky = (stops) => {
      const gr = g.createLinearGradient(0, 0, 0, Hh);
      stops.forEach(([t, col]) => gr.addColorStop(t, col));
      g.fillStyle = gr;
      g.fillRect(0, 0, W, Hh);
    };
    const hills = (y0, amp, cyc, ph, col) => {
      g.fillStyle = col;
      g.beginPath(); g.moveTo(0, Hh);
      for (let x = 0; x <= W; x += 16) {
        g.lineTo(x, y0 + Math.sin(x / W * Math.PI * 2 * cyc + ph) * amp
                      + Math.sin(x / W * Math.PI * 2 * cyc * 3.3 + ph * 2) * amp * 0.3);
      }
      g.lineTo(W, Hh); g.closePath(); g.fill();
    };

    if (id === 'night') {
      sky([[0, 'rgb(4,8,30)'], [0.7, 'rgb(18,26,70)'], [1, 'rgb(30,40,90)']]);
      for (let i = 0; i < 1100; i++) {
        g.fillStyle = `rgba(255,255,255,${0.3 + rnd() * 0.7})`;
        g.beginPath(); g.arc(rnd() * W, rnd() * Hh * 0.85, 0.5 + rnd() * 1.4, 0, 7); g.fill();
      }
      // 彎月:先畫一個滿月,再用另一個圓挖掉
      const mx = 1310, my = 175, mr = 58;
      const halo = g.createRadialGradient(mx, my, mr * 0.6, mx, my, mr * 3.4);
      halo.addColorStop(0, 'rgba(255,240,200,.35)');
      halo.addColorStop(1, 'rgba(255,240,200,0)');
      g.fillStyle = halo;
      g.fillRect(mx - mr * 4, my - mr * 4, mr * 8, mr * 8);
      const [mc, mg] = this.cv(mr * 2 + 4, mr * 2 + 4);
      mg.fillStyle = 'rgb(255,244,206)';
      mg.beginPath(); mg.arc(mr + 2, mr + 2, mr, 0, 7); mg.fill();
      mg.fillStyle = 'rgba(230,214,170,.5)';
      for (let i = 0; i < 6; i++) { mg.beginPath(); mg.arc(mr - 20 + rnd() * 30, mr - 25 + rnd() * 50, 4 + rnd() * 7, 0, 7); mg.fill(); }
      mg.globalCompositeOperation = 'destination-out';
      mg.beginPath(); mg.arc(mr + 2 + mr * 0.55, mr + 2 - mr * 0.25, mr * 0.95, 0, 7); mg.fill();
      g.drawImage(mc, mx - mr - 2, my - mr - 2);
      hills(440, 22, 2, 1, 'rgb(14,20,46)');
      hills(470, 16, 3, 2, 'rgb(8,12,30)');
    } else if (id === 'forest') {
      sky([[0, 'rgb(206,232,196)'], [0.6, 'rgb(226,240,206)'], [1, 'rgb(170,206,150)']]);
      g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 7; i++) {
        const x = 700 + i * 180;
        g.fillStyle = 'rgba(255,250,210,.07)';
        g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 60, 0); g.lineTo(x + 260, Hh); g.lineTo(x + 120, Hh); g.fill();
      }
      g.globalCompositeOperation = 'source-over';
      const pine = (x, base, h, col) => {
        g.fillStyle = 'rgb(70,48,30)';
        g.fillRect(x - h * 0.03, base - h * 0.2, h * 0.06, h * 0.2);
        g.fillStyle = col;
        for (let t = 0; t < 4; t++) {
          const top = base - h + t * h * 0.2, bw = h * (0.18 + t * 0.07);
          g.beginPath(); g.moveTo(x, top); g.lineTo(x + bw, top + h * 0.34); g.lineTo(x - bw, top + h * 0.34); g.fill();
        }
      };
      for (let i = 0; i < 70; i++) pine(rnd() * W, 420 + rnd() * 20, 110 + rnd() * 70, 'rgb(132,172,122)');
      g.fillStyle = 'rgb(100,146,92)'; g.fillRect(0, 430, W, Hh);
      for (let i = 0; i < 44; i++) pine(rnd() * W, 470 + rnd() * 20, 190 + rnd() * 90, 'rgb(78,126,74)');
      g.fillStyle = 'rgb(66,104,56)'; g.fillRect(0, 480, W, Hh);
      for (let i = 0; i < 24; i++) pine(rnd() * W, 540, 300 + rnd() * 140, 'rgb(42,82,46)');
    } else if (id === 'sakura') {
      sky([[0, 'rgb(232,222,240)'], [0.6, 'rgb(250,236,242)'], [1, 'rgb(240,226,226)']]);
      hills(400, 40, 1, 2.4, 'rgb(214,198,220)');
      hills(450, 18, 2, 0.4, 'rgb(196,214,176)');
      // 樹枝:從樹幹往上分岔
      const blossoms = [];
      const branch = (x, y, a, len, w, depth) => {
        const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
        g.strokeStyle = 'rgb(84,54,46)';
        g.lineWidth = w;
        g.lineCap = 'round';
        g.beginPath(); g.moveTo(x, y);
        g.quadraticCurveTo((x + x2) / 2 + (rnd() - 0.5) * len * 0.4, (y + y2) / 2 + (rnd() - 0.5) * len * 0.3, x2, y2);
        g.stroke();
        if (depth <= 2) for (let k = 0; k < 4; k++) blossoms.push([x + (x2 - x) * rnd(), y + (y2 - y) * rnd()]);
        if (depth > 0) {
          const kids = 2 + (rnd() < 0.4 ? 1 : 0);
          for (let k = 0; k < kids; k++) {
            branch(x2, y2, a + (rnd() - 0.5) * 1.3, len * (0.62 + rnd() * 0.15), w * 0.66, depth - 1);
          }
        }
      };
      branch(1120, Hh + 20, -Math.PI / 2 - 0.05, 170, 34, 5);
      branch(700, Hh + 20, -Math.PI / 2 + 0.25, 150, 26, 4);
      branch(1620, Hh + 20, -Math.PI / 2 - 0.3, 160, 28, 5);
      const pinks = ['rgba(250,196,212,.92)', 'rgba(244,160,186,.92)', 'rgba(255,226,234,.95)', 'rgba(236,140,170,.9)'];
      for (const [bx, by] of blossoms) {
        for (let k = 0; k < 9; k++) {
          g.fillStyle = pinks[(rnd() * 4) | 0];
          g.beginPath(); g.arc(bx + (rnd() - 0.5) * 50, by + (rnd() - 0.5) * 36, 5 + rnd() * 9, 0, 7); g.fill();
        }
      }
      for (let i = 0; i < 160; i++) {
        g.fillStyle = pinks[(rnd() * 4) | 0];
        g.beginPath(); g.ellipse(rnd() * W, rnd() * Hh, 4, 2.4, rnd() * 3, 0, 7); g.fill();
      }
    } else if (id === 'ocean') {
      sky([[0, 'rgb(76,176,222)'], [0.55, 'rgb(28,110,166)'], [1, 'rgb(10,52,96)']]);
      g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 12; i++) {
        const x = rnd() * W, w = 30 + rnd() * 60;
        g.fillStyle = 'rgba(255,255,255,.06)';
        g.beginPath(); g.moveTo(x, 0); g.lineTo(x + w, 0); g.lineTo(x + w * 3 + 100, Hh); g.lineTo(x + 60, Hh); g.fill();
      }
      g.globalCompositeOperation = 'source-over';
      // 魚
      const fishCols = ['rgb(250,150,60)', 'rgb(250,210,80)', 'rgb(120,200,240)', 'rgb(240,110,120)'];
      for (let i = 0; i < 16; i++) {
        const x = rnd() * W, y = 110 + rnd() * 260, s = 10 + rnd() * 14, dir = rnd() > 0.5 ? 1 : -1;
        g.fillStyle = fishCols[i % 4];
        g.beginPath(); g.ellipse(x, y, s * 1.6, s, 0, 0, 7); g.fill();
        g.beginPath(); g.moveTo(x - dir * s * 1.4, y); g.lineTo(x - dir * s * 2.6, y - s); g.lineTo(x - dir * s * 2.6, y + s); g.fill();
        g.fillStyle = 'rgba(255,255,255,.9)';
        g.beginPath(); g.arc(x + dir * s * 0.8, y - s * 0.2, s * 0.25, 0, 7); g.fill();
        g.fillStyle = 'rgb(20,20,30)';
        g.beginPath(); g.arc(x + dir * s * 0.85, y - s * 0.2, s * 0.12, 0, 7); g.fill();
      }
      // 沙地
      hills(476, 10, 3, 1, 'rgb(196,180,134)');
      // 海草
      const greens = ['rgb(40,140,90)', 'rgb(64,170,100)', 'rgb(30,110,80)', 'rgb(90,160,70)'];
      for (let i = 0; i < 54; i++) {
        const x = rnd() * W, h = 140 + rnd() * 220, w = 8 + rnd() * 8, ph = rnd() * 6;
        g.strokeStyle = greens[i % 4];
        g.lineCap = 'round';
        let px = x, py = Hh;
        for (let s = 1; s <= 12; s++) {
          const t = s / 12;
          const nx = x + Math.sin(t * 5 + ph) * 16 * t, ny = Hh - h * t;
          g.lineWidth = w * (1 - t * 0.7);
          g.beginPath(); g.moveTo(px, py); g.lineTo(nx, ny); g.stroke();
          px = nx; py = ny;
        }
      }
      // 珊瑚
      const corals = ['rgb(240,120,110)', 'rgb(250,170,90)', 'rgb(210,100,170)'];
      for (let i = 0; i < 18; i++) {
        const x = rnd() * W, col = corals[i % 3];
        g.fillStyle = col;
        for (let k = 0; k < 7; k++) {
          g.beginPath(); g.arc(x + (rnd() - 0.5) * 50, Hh - 20 - rnd() * 60, 8 + rnd() * 12, 0, 7); g.fill();
        }
      }
    } else {
      // 原木:藍天白雲、遠處的山丘
      sky([[0, 'rgb(118,184,236)'], [0.72, 'rgb(214,236,250)'], [1, 'rgb(230,242,250)']]);
      const sun = g.createRadialGradient(620, 120, 0, 620, 120, 260);
      sun.addColorStop(0, 'rgba(255,250,220,.9)');
      sun.addColorStop(1, 'rgba(255,250,220,0)');
      g.fillStyle = sun;
      g.fillRect(360, 0, 520, 380);
      this.clouds(g, W, 300, 18, rnd);
      hills(360, 26, 2, 1, 'rgb(150,200,132)');
      hills(410, 20, 3, 2.2, 'rgb(110,172,90)');
      for (let i = 0; i < 46; i++) {
        const x = rnd() * W, y = 400 + rnd() * 70, r = 10 + rnd() * 14;
        g.fillStyle = 'rgb(90,64,40)';
        g.fillRect(x - 2, y, 4, r);
        g.fillStyle = `rgb(${60 + rnd() * 30 | 0},${120 + rnd() * 30 | 0},${56 + rnd() * 20 | 0})`;
        g.beginPath(); g.arc(x, y - r * 0.2, r, 0, 7); g.fill();
      }
    }
    const t = this.tex(c);
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    return t;
  },

  clouds(g, W, maxY, n, rnd) {
    for (let i = 0; i < n; i++) {
      const cx = rnd() * W, cy = 40 + rnd() * (maxY - 120), s = 24 + rnd() * 30;
      g.fillStyle = 'rgba(205,220,236,.6)';
      for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(cx + (k - 2.5) * s * 0.7, cy + 6, s * (0.7 + rnd() * 0.4), 0, 7); g.fill(); }
      g.fillStyle = 'rgba(255,255,255,.95)';
      for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(cx + (k - 2.5) * s * 0.7, cy - (k % 2) * s * 0.4, s * (0.7 + rnd() * 0.4), 0, 7); g.fill(); }
    }
  },

  /* 窗外會動的那一層:雲飄過去、氣泡往上冒、花瓣往下掉 */
  driftLayer(id) {
    const rnd = this.rng(300 + id.length);
    if (id === 'wood') {
      const [c, g] = this.cv(1024, 256);
      this.clouds(g, 1024, 200, 4, rnd);
      return { tex: this.tex(c, 2, 1), vx: 0.004, vy: 0 };
    }
    if (id === 'ocean') {
      const [c, g] = this.cv(512, 512);
      for (let i = 0; i < 70; i++) {
        const x = rnd() * 512, y = rnd() * 512, r = 2 + rnd() * 6;
        g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1.4;
        g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke();
        g.fillStyle = 'rgba(255,255,255,.5)';
        g.beginPath(); g.arc(x - r * 0.35, y - r * 0.35, r * 0.25, 0, 7); g.fill();
      }
      return { tex: this.tex(c, 4, 1), vx: 0, vy: -0.05 };
    }
    if (id === 'sakura') {
      const [c, g] = this.cv(512, 512);
      for (let i = 0; i < 40; i++) {
        g.fillStyle = rnd() > 0.5 ? 'rgba(250,190,210,.95)' : 'rgba(255,226,236,.95)';
        g.beginPath(); g.ellipse(rnd() * 512, rnd() * 512, 5, 3, rnd() * 3, 0, 7); g.fill();
      }
      return { tex: this.tex(c, 4, 1), vx: 0.012, vy: 0.03 };
    }
    return null;
  },

  /* ================= 牆上的畫 ================= */

  pic(kind, w, h) {
    const W = Math.round(256 * (w || 1)), Hh = Math.round(256 * (h || 1));
    const [c, g] = this.cv(W, Hh), rnd = this.rng(400 + kind.length * 7);
    const fill = col => { g.fillStyle = col; g.fillRect(0, 0, W, Hh); };
    const star = (x, y, r) => {
      g.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r;
        g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
      }
      g.closePath(); g.fill();
    };
    switch (kind) {
      case 'hills': {
        const gr = g.createLinearGradient(0, 0, 0, Hh);
        gr.addColorStop(0, 'rgb(150,200,240)'); gr.addColorStop(1, 'rgb(230,240,250)');
        g.fillStyle = gr; g.fillRect(0, 0, W, Hh);
        g.fillStyle = 'rgb(255,210,90)'; g.beginPath(); g.arc(W * 0.75, Hh * 0.28, W * 0.1, 0, 7); g.fill();
        g.fillStyle = 'rgb(130,190,110)'; g.beginPath(); g.ellipse(W * 0.3, Hh, W * 0.6, Hh * 0.42, 0, 0, 7); g.fill();
        g.fillStyle = 'rgb(96,160,84)'; g.beginPath(); g.ellipse(W * 0.85, Hh * 1.05, W * 0.55, Hh * 0.36, 0, 0, 7); g.fill();
        g.fillStyle = 'rgb(230,90,70)'; g.fillRect(W * 0.22, Hh * 0.6, W * 0.14, Hh * 0.1);
        g.beginPath(); g.moveTo(W * 0.2, Hh * 0.6); g.lineTo(W * 0.29, Hh * 0.52); g.lineTo(W * 0.38, Hh * 0.6); g.fill();
        break;
      }
      case 'flowers': {
        fill('rgb(246,238,222)');
        g.fillStyle = 'rgb(90,140,190)';
        g.beginPath(); g.moveTo(W * 0.38, Hh * 0.62); g.lineTo(W * 0.62, Hh * 0.62); g.lineTo(W * 0.58, Hh * 0.92); g.lineTo(W * 0.42, Hh * 0.92); g.fill();
        const cols = ['rgb(240,110,110)', 'rgb(250,200,80)', 'rgb(230,140,200)', 'rgb(250,160,90)', 'rgb(160,120,220)'];
        for (let i = 0; i < 5; i++) {
          const x = W * (0.25 + i * 0.125), y = Hh * (0.22 + (i % 2) * 0.1);
          g.strokeStyle = 'rgb(80,140,70)'; g.lineWidth = 4;
          g.beginPath(); g.moveTo(W * 0.5, Hh * 0.64); g.quadraticCurveTo(x, Hh * 0.5, x, y); g.stroke();
          g.fillStyle = cols[i];
          for (let k = 0; k < 5; k++) { const a = k * 1.256; g.beginPath(); g.arc(x + Math.cos(a) * 12, y + Math.sin(a) * 12, 10, 0, 7); g.fill(); }
          g.fillStyle = 'rgb(255,230,120)'; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill();
        }
        break;
      }
      case 'paw': {
        fill('rgb(250,236,214)');
        g.fillStyle = 'rgb(160,110,70)';
        g.beginPath(); g.ellipse(W / 2, Hh * 0.62, W * 0.2, Hh * 0.16, 0, 0, 7); g.fill();
        [[-0.22, 0.36], [-0.08, 0.26], [0.08, 0.26], [0.22, 0.36]].forEach(([dx, dy]) => {
          g.beginPath(); g.ellipse(W * (0.5 + dx), Hh * dy, W * 0.07, Hh * 0.09, 0, 0, 7); g.fill();
        });
        break;
      }
      case 'mushroom': {
        fill('rgb(226,236,206)');
        g.fillStyle = 'rgb(110,160,80)'; g.fillRect(0, Hh * 0.8, W, Hh * 0.2);
        [[0.35, 0.55, 0.22], [0.68, 0.66, 0.14]].forEach(([x, y, r]) => {
          g.fillStyle = 'rgb(246,236,216)'; g.fillRect(W * (x - r * 0.25), Hh * y, W * r * 0.5, Hh * (0.8 - y));
          g.fillStyle = 'rgb(214,64,52)';
          g.beginPath(); g.ellipse(W * x, Hh * y, W * r, Hh * r * 0.8, 0, Math.PI, 0); g.fill();
          g.fillStyle = 'rgb(255,250,240)';
          for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(W * (x + (rnd() - 0.5) * r * 1.4), Hh * (y - rnd() * r * 0.6), W * r * 0.12, 0, 7); g.fill(); }
        });
        break;
      }
      case 'leaf': {
        fill('rgb(240,236,214)');
        g.fillStyle = 'rgb(84,150,72)';
        g.beginPath(); g.moveTo(W * 0.5, Hh * 0.1);
        g.bezierCurveTo(W * 0.95, Hh * 0.3, W * 0.8, Hh * 0.8, W * 0.5, Hh * 0.9);
        g.bezierCurveTo(W * 0.2, Hh * 0.8, W * 0.05, Hh * 0.3, W * 0.5, Hh * 0.1); g.fill();
        g.strokeStyle = 'rgb(200,230,170)'; g.lineWidth = 3;
        g.beginPath(); g.moveTo(W * 0.5, Hh * 0.12); g.lineTo(W * 0.5, Hh * 0.95); g.stroke();
        g.lineWidth = 2;
        for (let k = 1; k < 6; k++) {
          const y = Hh * (0.15 + k * 0.12);
          g.beginPath(); g.moveTo(W * 0.5, y); g.lineTo(W * 0.72, y - Hh * 0.08); g.moveTo(W * 0.5, y); g.lineTo(W * 0.28, y - Hh * 0.08); g.stroke();
        }
        break;
      }
      case 'tree': {
        const gr = g.createLinearGradient(0, 0, 0, Hh);
        gr.addColorStop(0, 'rgb(250,226,170)'); gr.addColorStop(1, 'rgb(220,236,200)');
        g.fillStyle = gr; g.fillRect(0, 0, W, Hh);
        [[0.3, 0.9, 0.7, 'rgb(60,110,64)'], [0.62, 0.92, 0.55, 'rgb(80,134,76)'], [0.82, 0.9, 0.4, 'rgb(100,150,90)']].forEach(([x, b, h, col]) => {
          g.fillStyle = col;
          for (let t = 0; t < 3; t++) {
            const top = Hh * (b - h + t * h * 0.24), bw = W * h * (0.14 + t * 0.06);
            g.beginPath(); g.moveTo(W * x, top); g.lineTo(W * x + bw, top + Hh * h * 0.36); g.lineTo(W * x - bw, top + Hh * h * 0.36); g.fill();
          }
        });
        break;
      }
      case 'scrollBranch': case 'scrollMountain': {
        fill('rgb(244,236,214)');
        this.noise(g, W, Hh, 6, 410);
        if (kind === 'scrollBranch') {
          g.strokeStyle = 'rgba(40,30,30,.85)'; g.lineCap = 'round';
          const seg = (x, y, a, l, w, d) => {
            const x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l;
            g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke();
            if (d > 0) { seg(x2, y2, a - 0.5, l * 0.7, w * 0.7, d - 1); seg(x2, y2, a + 0.4, l * 0.65, w * 0.7, d - 1); }
            else {
              g.fillStyle = 'rgba(236,130,160,.9)';
              for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(x2 + (rnd() - 0.5) * 20, y2 + (rnd() - 0.5) * 20, 5 + rnd() * 4, 0, 7); g.fill(); }
            }
          };
          seg(W * 0.15, Hh * 0.95, -1.2, Hh * 0.22, 9, 4);
        } else {
          g.fillStyle = 'rgb(200,60,50)'; g.beginPath(); g.arc(W * 0.65, Hh * 0.22, W * 0.12, 0, 7); g.fill();
          [[0.55, 'rgba(60,60,70,.35)'], [0.68, 'rgba(50,50,60,.55)'], [0.8, 'rgba(30,30,40,.8)']].forEach(([y, col], i) => {
            g.fillStyle = col; g.beginPath(); g.moveTo(0, Hh);
            for (let x = 0; x <= W; x += 8) g.lineTo(x, Hh * y - Math.abs(Math.sin(x / W * Math.PI * (2 + i) + i)) * Hh * 0.14);
            g.lineTo(W, Hh); g.fill();
          });
        }
        g.fillStyle = 'rgb(190,40,40)'; g.fillRect(W * 0.78, Hh * 0.82, W * 0.1, W * 0.1);
        break;
      }
      case 'seigaiha': {
        fill('rgb(236,230,216)');
        const r = W / 8;
        for (let row = 0; row < Hh / (r * 0.5) + 2; row++) {
          for (let col = -1; col < 9; col++) {
            const x = col * r * 2 + (row % 2 ? r : 0), y = row * r * 0.5;
            for (let k = 4; k >= 1; k--) {
              g.fillStyle = k % 2 ? 'rgb(52,90,150)' : 'rgb(236,230,216)';
              g.beginPath(); g.arc(x, y, r * k / 4, Math.PI, 0); g.fill();
            }
          }
        }
        break;
      }
      case 'fish': {
        fill('rgb(150,216,236)');
        g.fillStyle = 'rgb(250,150,60)';
        g.beginPath(); g.ellipse(W * 0.48, Hh * 0.5, W * 0.28, Hh * 0.18, 0, 0, 7); g.fill();
        g.beginPath(); g.moveTo(W * 0.72, Hh * 0.5); g.lineTo(W * 0.92, Hh * 0.32); g.lineTo(W * 0.92, Hh * 0.68); g.fill();
        g.fillStyle = 'rgb(255,255,255)';
        [0.42, 0.56].forEach(x => g.fillRect(W * x, Hh * 0.34, W * 0.04, Hh * 0.32));
        g.beginPath(); g.arc(W * 0.3, Hh * 0.46, W * 0.04, 0, 7); g.fill();
        g.fillStyle = 'rgb(20,20,30)'; g.beginPath(); g.arc(W * 0.3, Hh * 0.46, W * 0.02, 0, 7); g.fill();
        g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 2;
        [[0.2, 0.25, 8], [0.15, 0.15, 5], [0.24, 0.08, 4]].forEach(([x, y, rr]) => { g.beginPath(); g.arc(W * x, Hh * y, rr, 0, 7); g.stroke(); });
        break;
      }
      case 'shell': {
        fill('rgb(240,226,196)');
        g.fillStyle = 'rgb(250,190,170)';
        g.beginPath(); g.moveTo(W * 0.5, Hh * 0.82); g.arc(W * 0.5, Hh * 0.82, W * 0.36, Math.PI * 1.05, Math.PI * 1.95); g.closePath(); g.fill();
        g.strokeStyle = 'rgb(220,140,120)'; g.lineWidth = 3;
        for (let k = 0; k <= 8; k++) {
          const a = Math.PI * (1.08 + k * 0.105);
          g.beginPath(); g.moveTo(W * 0.5, Hh * 0.82); g.lineTo(W * 0.5 + Math.cos(a) * W * 0.34, Hh * 0.82 + Math.sin(a) * W * 0.34); g.stroke();
        }
        break;
      }
      case 'whale': {
        fill('rgb(70,150,210)');
        g.fillStyle = 'rgb(40,80,140)';
        g.beginPath(); g.ellipse(W * 0.45, Hh * 0.58, W * 0.3, Hh * 0.17, 0, 0, 7); g.fill();
        g.beginPath(); g.moveTo(W * 0.72, Hh * 0.55); g.lineTo(W * 0.9, Hh * 0.38); g.lineTo(W * 0.86, Hh * 0.56); g.lineTo(W * 0.92, Hh * 0.7); g.fill();
        g.fillStyle = 'rgb(220,236,246)';
        g.beginPath(); g.ellipse(W * 0.42, Hh * 0.66, W * 0.22, Hh * 0.07, 0, 0, Math.PI); g.fill();
        g.strokeStyle = 'rgb(220,240,255)'; g.lineWidth = 4;
        g.beginPath(); g.moveTo(W * 0.33, Hh * 0.4); g.quadraticCurveTo(W * 0.3, Hh * 0.25, W * 0.24, Hh * 0.2);
        g.moveTo(W * 0.33, Hh * 0.4); g.quadraticCurveTo(W * 0.36, Hh * 0.25, W * 0.42, Hh * 0.2); g.stroke();
        g.fillStyle = 'rgb(255,255,255)'; g.beginPath(); g.arc(W * 0.27, Hh * 0.56, 4, 0, 7); g.fill();
        break;
      }
      case 'constellation': case 'starmap': {
        fill('rgb(16,22,56)');
        g.fillStyle = 'rgba(255,255,255,.6)';
        for (let i = 0; i < 80; i++) { g.beginPath(); g.arc(rnd() * W, rnd() * Hh, rnd() * 1.4, 0, 7); g.fill(); }
        const groups = kind === 'starmap' ? 4 : 1;
        for (let k = 0; k < groups; k++) {
          const pts = Array.from({ length: 6 }, (_, i) => [
            W * (0.12 + (k % 2) * 0.45 + rnd() * 0.38), Hh * (0.12 + Math.floor(k / 2) * 0.45 + rnd() * 0.35 + (groups === 1 ? i * 0.06 : 0))]);
          g.strokeStyle = 'rgba(140,200,255,.7)'; g.lineWidth = 1.6;
          g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke();
          g.fillStyle = 'rgb(255,240,200)';
          pts.forEach(([x, y]) => star(x, y, 6));
        }
        if (kind === 'starmap') {
          g.strokeStyle = 'rgba(140,200,255,.3)'; g.lineWidth = 1;
          for (let r = 1; r <= 3; r++) { g.beginPath(); g.ellipse(W / 2, Hh / 2, W * 0.15 * r, Hh * 0.15 * r, 0, 0, 7); g.stroke(); }
        }
        break;
      }
      case 'saturn': {
        fill('rgb(20,16,48)');
        g.fillStyle = 'rgba(255,255,255,.6)';
        for (let i = 0; i < 50; i++) { g.beginPath(); g.arc(rnd() * W, rnd() * Hh, rnd() * 1.4, 0, 7); g.fill(); }
        const pg = g.createRadialGradient(W * 0.45, Hh * 0.42, 4, W * 0.5, Hh * 0.5, W * 0.24);
        pg.addColorStop(0, 'rgb(250,214,150)'); pg.addColorStop(1, 'rgb(210,130,70)');
        g.fillStyle = pg; g.beginPath(); g.arc(W * 0.5, Hh * 0.5, W * 0.22, 0, 7); g.fill();
        g.strokeStyle = 'rgba(240,210,160,.9)'; g.lineWidth = 7;
        g.beginPath(); g.ellipse(W * 0.5, Hh * 0.5, W * 0.4, Hh * 0.09, -0.3, 0, 7); g.stroke();
        break;
      }
      case 'rocket': {
        fill('rgb(26,30,70)');
        g.fillStyle = 'rgba(255,255,255,.6)';
        for (let i = 0; i < 50; i++) { g.beginPath(); g.arc(rnd() * W, rnd() * Hh, rnd() * 1.4, 0, 7); g.fill(); }
        g.save(); g.translate(W / 2, Hh / 2); g.rotate(0.5);
        g.fillStyle = 'rgb(250,140,60)';
        g.beginPath(); g.moveTo(-W * 0.06, Hh * 0.22); g.lineTo(0, Hh * 0.42); g.lineTo(W * 0.06, Hh * 0.22); g.fill();
        g.fillStyle = 'rgb(236,236,246)';
        g.beginPath(); g.moveTo(0, -Hh * 0.36); g.quadraticCurveTo(W * 0.14, -Hh * 0.1, W * 0.09, Hh * 0.22);
        g.lineTo(-W * 0.09, Hh * 0.22); g.quadraticCurveTo(-W * 0.14, -Hh * 0.1, 0, -Hh * 0.36); g.fill();
        g.fillStyle = 'rgb(220,70,70)';
        g.beginPath(); g.moveTo(-W * 0.09, Hh * 0.08); g.lineTo(-W * 0.18, Hh * 0.26); g.lineTo(-W * 0.08, Hh * 0.22); g.fill();
        g.beginPath(); g.moveTo(W * 0.09, Hh * 0.08); g.lineTo(W * 0.18, Hh * 0.26); g.lineTo(W * 0.08, Hh * 0.22); g.fill();
        g.fillStyle = 'rgb(90,170,240)'; g.beginPath(); g.arc(0, -Hh * 0.08, W * 0.05, 0, 7); g.fill();
        g.restore();
        break;
      }
      case 'cork': {
        fill('rgb(176,128,80)');
        this.noise(g, W, Hh, 18, 420);
        [['rgb(255,240,150)', 0.12, 0.14, -0.08], ['rgb(170,220,250)', 0.42, 0.22, 0.05], ['rgb(250,190,200)', 0.68, 0.12, -0.04]].forEach(([col, x, y, a]) => {
          g.save(); g.translate(W * (x + 0.12), Hh * (y + 0.2)); g.rotate(a);
          g.fillStyle = col; g.fillRect(-W * 0.1, -Hh * 0.18, W * 0.2, Hh * 0.36);
          g.fillStyle = 'rgba(80,80,90,.4)';
          for (let k = 0; k < 4; k++) g.fillRect(-W * 0.07, -Hh * 0.08 + k * Hh * 0.06, W * 0.14, 2);
          g.fillStyle = 'rgb(220,60,60)'; g.beginPath(); g.arc(0, -Hh * 0.15, 4, 0, 7); g.fill();
          g.restore();
        });
        break;
      }
      case 'map': {
        fill('rgb(236,222,186)');
        g.fillStyle = 'rgb(140,190,110)';
        g.beginPath(); g.ellipse(W * 0.5, Hh * 0.5, W * 0.38, Hh * 0.36, 0.3, 0, 7); g.fill();
        g.fillStyle = 'rgb(110,160,200)';
        g.beginPath(); g.ellipse(W * 0.62, Hh * 0.6, W * 0.1, Hh * 0.08, 0, 0, 7); g.fill();
        g.fillStyle = 'rgb(60,110,60)';
        for (let i = 0; i < 14; i++) {
          const x = W * (0.25 + rnd() * 0.5), y = Hh * (0.25 + rnd() * 0.5);
          g.beginPath(); g.moveTo(x, y - 9); g.lineTo(x + 6, y + 5); g.lineTo(x - 6, y + 5); g.fill();
        }
        g.strokeStyle = 'rgb(190,60,50)'; g.lineWidth = 2.5; g.setLineDash([6, 5]);
        g.beginPath(); g.moveTo(W * 0.2, Hh * 0.8); g.bezierCurveTo(W * 0.4, Hh * 0.5, W * 0.5, Hh * 0.8, W * 0.75, Hh * 0.3); g.stroke();
        g.setLineDash([]);
        g.fillStyle = 'rgb(190,60,50)';
        g.font = `bold ${Math.round(W * 0.08)}px sans-serif`;
        g.fillText('X', W * 0.73, Hh * 0.3);
        break;
      }
      case 'chart': {
        fill('rgb(232,220,190)');
        g.strokeStyle = 'rgba(80,110,140,.35)'; g.lineWidth = 1;
        for (let x = 0; x < W; x += W / 8) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, Hh); g.stroke(); }
        for (let y = 0; y < Hh; y += Hh / 6) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
        g.fillStyle = 'rgb(180,160,110)';
        [[0.3, 0.4, 0.12], [0.62, 0.62, 0.09], [0.75, 0.3, 0.06]].forEach(([x, y, r]) => {
          g.beginPath(); g.ellipse(W * x, Hh * y, W * r, Hh * r * 0.8, rnd(), 0, 7); g.fill();
        });
        g.strokeStyle = 'rgb(60,80,120)'; g.lineWidth = 2;
        g.beginPath(); g.arc(W * 0.85, Hh * 0.78, W * 0.07, 0, 7); g.stroke();
        for (let k = 0; k < 4; k++) {
          const a = k * Math.PI / 2;
          g.beginPath(); g.moveTo(W * 0.85, Hh * 0.78); g.lineTo(W * 0.85 + Math.cos(a) * W * 0.1, Hh * 0.78 + Math.sin(a) * W * 0.1); g.stroke();
        }
        break;
      }
      default: fill('rgb(220,220,220)');
    }
    return this.tex(c);
  },

  /* ================= 門 ================= */

  doorTex(kind) {
    const W = 256, Hh = 512, [c, g] = this.cv(W, Hh), [ce, ge] = this.cv(W, Hh);
    ge.fillStyle = '#000'; ge.fillRect(0, 0, W, Hh);
    let glow = false;
    if (kind === 'scifi') {
      g.fillStyle = 'rgb(46,52,78)'; g.fillRect(0, 0, W, Hh);
      g.fillStyle = 'rgb(36,40,62)'; g.fillRect(14, 14, W / 2 - 18, Hh - 28); g.fillRect(W / 2 + 4, 14, W / 2 - 18, Hh - 28);
      for (const ctx of [g, ge]) {
        ctx.fillStyle = 'rgb(80,230,255)';
        ctx.fillRect(W / 2 - 2, 20, 4, Hh - 40);
        ctx.fillRect(30, Hh * 0.45, 40, 6); ctx.fillRect(W - 70, Hh * 0.45, 40, 6);
      }
      glow = true;
    } else if (kind === 'plank') {
      for (let x = 0; x < W; x += 52) {
        g.fillStyle = `rgb(${120 + (x % 3) * 8},${80 + (x % 3) * 6},${46})`;
        g.fillRect(x, 0, 52, Hh);
        g.fillStyle = 'rgba(40,24,10,.6)'; g.fillRect(x, 0, 3, Hh);
      }
      g.fillStyle = 'rgb(96,62,34)';
      g.fillRect(0, Hh * 0.15, W, 30); g.fillRect(0, Hh * 0.8, W, 30);
      g.save(); g.translate(W / 2, Hh / 2); g.rotate(-0.95); g.fillRect(-Hh * 0.34, -14, Hh * 0.68, 28); g.restore();
      g.fillStyle = 'rgb(50,50,56)';
      g.fillRect(0, Hh * 0.15 + 6, 70, 18); g.fillRect(0, Hh * 0.8 + 6, 70, 18);
    } else if (kind === 'shoji') {
      g.fillStyle = 'rgb(246,238,220)'; g.fillRect(0, 0, W, Hh);
      g.fillStyle = 'rgb(108,74,44)';
      g.fillRect(0, 0, 14, Hh); g.fillRect(W - 14, 0, 14, Hh); g.fillRect(0, 0, W, 14); g.fillRect(0, Hh - 60, W, 60);
      for (let x = 14; x < W; x += 57) g.fillRect(x, 0, 5, Hh);
      for (let y = 14; y < Hh - 60; y += 56) g.fillRect(0, y, W, 5);
      g.fillStyle = 'rgb(60,40,24)'; g.beginPath(); g.ellipse(W - 40, Hh * 0.5, 9, 16, 0, 0, 7); g.fill();
    } else if (kind === 'hatch') {
      g.fillStyle = 'rgb(70,120,130)'; g.fillRect(0, 0, W, Hh);
      g.fillStyle = 'rgb(90,148,156)';
      g.fillRect(16, 16, W - 32, Hh - 32);
      g.fillStyle = 'rgb(200,180,110)';
      for (let y = 30; y < Hh; y += 40) { g.beginPath(); g.arc(28, y, 5, 0, 7); g.arc(W - 28, y, 5, 0, 7); g.fill(); }
      g.fillStyle = 'rgb(200,170,90)'; g.beginPath(); g.arc(W / 2, Hh * 0.24, 50, 0, 7); g.fill();
      g.fillStyle = 'rgb(60,150,200)'; g.beginPath(); g.arc(W / 2, Hh * 0.24, 40, 0, 7); g.fill();
      g.strokeStyle = 'rgb(200,170,90)'; g.lineWidth = 8;
      g.beginPath(); g.arc(W / 2, Hh * 0.6, 44, 0, 7); g.stroke();
      for (let k = 0; k < 4; k++) {
        const a = k * Math.PI / 4;
        g.beginPath(); g.moveTo(W / 2 - Math.cos(a) * 56, Hh * 0.6 - Math.sin(a) * 56); g.lineTo(W / 2 + Math.cos(a) * 56, Hh * 0.6 + Math.sin(a) * 56); g.stroke();
      }
    } else {
      g.fillStyle = 'rgb(150,102,62)'; g.fillRect(0, 0, W, Hh);
      g.fillStyle = 'rgb(132,88,52)';
      g.fillRect(30, 30, W - 60, Hh * 0.4); g.fillRect(30, Hh * 0.52, W - 60, Hh * 0.42);
      g.fillStyle = 'rgba(255,230,190,.25)';
      g.fillRect(30, 30, W - 60, 4); g.fillRect(30, Hh * 0.52, W - 60, 4);
      this.noise(g, W, Hh, 6, 430);
    }
    return { map: this.tex(c), emissiveMap: glow ? this.tex(ce) : null };
  },

  /* ================= 蓋整間房間 ================= */

  build(P, id) {
    const T = THREE, sp = this.spec(id);
    const R = P.ROOM, H = P.WALL_H, half = R / 2, th = 0.2;
    const G = new T.Group();
    const anim = [];
    const pm = P.mats;

    /* ---- 牆、地板、天花板 ---- */
    const surf = this.surfaces(id);
    const fl = surf.floor;
    fl.map.repeat.set(R / fl.tile[0], R / fl.tile[1]);
    if (fl.emissiveMap) fl.emissiveMap.repeat.copy(fl.map.repeat);
    const floorMat = this.std(Object.assign({ map: fl.map, roughness: fl.rough || 0.6 },
      fl.emissiveMap ? { emissiveMap: fl.emissiveMap, emissive: new T.Color(1, 1, 1), emissiveIntensity: 0.9 } : {}));
    const floor = new T.Mesh(new T.PlaneGeometry(R, R), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    floor.name = 'floor';
    G.add(floor);

    const wl = surf.wall;
    wl.map.repeat.set(1 / wl.tile[0], 1 / wl.tile[1]);
    const wallMat = this.std(Object.assign({ map: wl.map, roughness: wl.rough || 0.92 },
      wl.emissiveMap ? { emissiveMap: wl.emissiveMap, emissive: new T.Color(1, 1, 1), emissiveIntensity: wl.glow || 0.8 } : {},
      wl.bumpMap ? { bumpMap: wl.bumpMap, bumpScale: wl.bumpScale } : {}));
    P.mats.wall = wallMat;

    const cl = surf.ceil;
    cl.map.repeat.set(R / cl.tile[0], R / cl.tile[1]);
    const ceilMat = this.std(Object.assign({ map: cl.map, roughness: 0.95 },
      cl.emissiveMap ? { emissiveMap: cl.emissiveMap, emissive: new T.Color(1, 1, 1), emissiveIntensity: cl.glow || 0.5 } : {}));
    const ceil = new T.Mesh(new T.PlaneGeometry(R, R), ceilMat);
    ceil.rotation.x = Math.PI / 2;
    ceil.position.y = H;
    G.add(ceil);

    /* 四面牆用「擠出來的形狀」蓋:後牆的窗洞可以是方的也可以是圓的,
       太陽從洞照進來,地上的光斑就是窗的形狀。
       形狀的 UV 是公尺,所以貼圖的 repeat = 1 / 每一張幾公尺。 */
    const W = P.WIN, kind = sp.window;
    const round = kind === 'round' || kind === 'porthole';
    const rr = kind === 'porthole' ? 0.62 : 0.78;
    const holes = P.WINDOWS.map(x => round ? { x, z: W.z, r: rr } : { x, z: W.z, w: W.w, h: W.h });
    const shape = (x0, x1, hs) => {
      const s = new T.Shape();
      s.moveTo(x0, 0); s.lineTo(x1, 0); s.lineTo(x1, H); s.lineTo(x0, H); s.lineTo(x0, 0);
      (hs || []).forEach(h => {
        const p = new T.Path();
        if (h.r) p.absarc(h.x, h.z, h.r, 0, Math.PI * 2, true);
        else {
          p.moveTo(h.x - h.w / 2, h.z - h.h / 2); p.lineTo(h.x - h.w / 2, h.z + h.h / 2);
          p.lineTo(h.x + h.w / 2, h.z + h.h / 2); p.lineTo(h.x + h.w / 2, h.z - h.h / 2);
          p.lineTo(h.x - h.w / 2, h.z - h.h / 2);
        }
        s.holes.push(p);
      });
      return s;
    };
    const walls = [
      { s: shape(-half - th, half + th, holes), pos: [0, 0, -half - th], ry: 0 },
      { s: shape(-half - th, half + th), pos: [0, 0, half + th], ry: Math.PI },
      { s: shape(-half, half), pos: [-half - th, 0, 0], ry: Math.PI / 2 },
      { s: shape(-half, half), pos: [half + th, 0, 0], ry: -Math.PI / 2 }
    ];
    walls.forEach(w => {
      const geo = new T.ExtrudeGeometry(w.s, { depth: th, bevelEnabled: false, curveSegments: 40 });
      const m = new T.Mesh(geo, wallMat);
      m.position.set(...w.pos);
      m.rotation.y = w.ry;
      m.castShadow = m.receiveShadow = true;
      G.add(m);
    });

    /* 海底:流動的水波光紋。
       牆:光紋直接畫在牆的貼圖裡,整張貼圖往旁邊慢慢流 —— 牆的底色是
       上下的漸層,左右流動看不出來,只看得到光紋在動。不另外疊一層透明的,
       因為整面牆多畫一層,舊筆電的顯示卡會明顯變慢(量過:慢將近一倍)。
       地板:疊一層光紋往另一個方向流,兩個方向交錯才像水。 */
    if (surf.caustic) {
      const t = this.causticTex(131);
      t.repeat.set(R / 2.2, R / 2.2);
      const fm = this.basic({ map: t, transparent: true, opacity: 0.13, depthWrite: false,
        blending: T.AdditiveBlending, color: new T.Color(0.8, 1, 1), toneMapped: false });
      const fo = new T.Mesh(new T.PlaneGeometry(R, R), fm);
      fo.rotation.x = -Math.PI / 2;
      fo.position.y = 0.004;
      G.add(fo);
      anim.push(sec => {
        t.offset.set(sec * 0.02, -sec * 0.025);
        wl.map.offset.set(sec * 0.025, 0);
        cl.map.offset.set(-sec * 0.02, sec * 0.015);
      });
    }

    /* 星空:牆上與天花板上一閃一閃的星星。兩群輪流亮暗 */
    if (id === 'night') {
      const dot = this.cv(32, 32);
      const dg = dot[1].createRadialGradient(16, 16, 0, 16, 16, 16);
      dg.addColorStop(0, 'rgba(255,255,255,1)');
      dg.addColorStop(0.3, 'rgba(200,220,255,.8)');
      dg.addColorStop(1, 'rgba(200,220,255,0)');
      dot[1].fillStyle = dg; dot[1].fillRect(0, 0, 32, 32);
      const dotTex = this.tex(dot[0]);
      const rnd = this.rng(77);
      const inWindow = (x, z) => P.WINDOWS.some(wx => Math.abs(x - wx) < W.w / 2 + 0.1 && Math.abs(z - W.z) < W.h / 2 + 0.1);
      [0, 1].forEach(k => {
        const pos = [];
        for (let i = 0; i < 260; i++) {
          const side = Math.floor(rnd() * 5), a = (rnd() - 0.5) * (R - 0.2), z = 0.3 + rnd() * (H - 0.4);
          if (side === 0) { if (!inWindow(a, z)) pos.push(a, z, -half + 0.03); }
          else if (side === 1) pos.push(a, z, half - 0.03);
          else if (side === 2) pos.push(-half + 0.03, z, a);
          else if (side === 3) pos.push(half - 0.03, z, a);
          else pos.push(a, H - 0.03, (rnd() - 0.5) * (R - 0.2));
        }
        const geo = new T.BufferGeometry();
        geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
        const mat = this.own(new T.PointsMaterial({ size: 0.07, map: dotTex, transparent: true,
          depthWrite: false, blending: T.AdditiveBlending, toneMapped: false,
          color: k ? new T.Color(1, 0.92, 0.75) : new T.Color(0.8, 0.9, 1) }));
        G.add(new T.Points(geo, mat));
        anim.push(sec => { mat.opacity = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(sec * (1.7 + k * 0.6) + k * 2)); });
      });
      // 地板的發光線條一起呼吸
      anim.push(sec => { floorMat.emissiveIntensity = 0.75 + Math.sin(sec * 1.4) * 0.25; });
    }

    /* ---- 窗外 ---- */
    const bd = this.basic({ map: this.backdrop(id), toneMapped: false });
    const back = new T.Mesh(new T.PlaneGeometry(R + 4, 4), bd);
    back.position.set(0, 2.0, -(half + 0.9));
    G.add(back);
    const drift = this.driftLayer(id);
    if (drift) {
      const dm = this.basic({ map: drift.tex, transparent: true, depthWrite: false, toneMapped: false });
      const dp = new T.Mesh(new T.PlaneGeometry(R + 4, 4), dm);
      dp.position.set(0, 2.0, -(half + 0.6));
      G.add(dp);
      anim.push(sec => drift.tex.offset.set(sec * drift.vx, sec * drift.vy));
    }

    /* ---- 窗框 ---- */
    this.windows(P, G, sp.window, rr, anim);

    /* ---- 踢腳板 ---- */
    if (id !== 'sakura') {
      const k = 0.18;
      P.box(G, R, 0.04, k, 0, half - 0.02, k / 2, pm.trim, { noCast: true });
      P.box(G, R, 0.04, k, 0, -half + 0.02, k / 2, pm.trim, { noCast: true });
      P.box(G, 0.04, R, k, -half + 0.02, 0, k / 2, pm.trim, { noCast: true });
      P.box(G, 0.04, R, k, half - 0.02, 0, k / 2, pm.trim, { noCast: true });
    }

    /* ---- 天花板的梁(森林、和室) ---- */
    if (id === 'forest' || id === 'sakura') {
      const beam = id === 'forest' ? 0.24 : 0.1;
      for (let x = -half + 2; x < half; x += id === 'forest' ? 3 : 1.5) {
        P.box(G, beam, R, beam, x, 0, H - beam / 2, pm.woodD, { noCast: true });
      }
      if (id === 'sakura') {
        for (let y = -half + 1.5; y < half; y += 1.5) P.box(G, R, 0.06, 0.06, 0, y, H - 0.05, pm.woodD, { noCast: true });
      }
    }

    /* ---- 門、布告欄、畫、時鐘、矮櫃 ---- */
    this.decor(P, G, id, sp);

    /* ---- 燈 ---- */
    P.lampSpots = [[0, 0], [-3, -3], [3, -3], [-3, 3], [3, 3]];
    P.lampSpots.forEach(([x, y], i) => this.lamp(P, G, sp.lamp, x, y, i, anim));

    /* ---- 電腦桌 ---- */
    P.screen = this.desk(P, G, sp.desk, anim);
    P.screen.name = 'screen';

    /* ---- 意見回饋信箱(前牆,門和布告欄中間)----
       老師設定了表單網址才掛;沒設定的話點了也沒地方去,乾脆不放 */
    P.mailbox = (typeof APP_INFO !== 'undefined' && APP_INFO.feedbackUrl) ? this.mailbox(P, G, sp.mailbox, anim) : null;

    return { group: G, floor, anim };
  },

  /* 每一種風格的牆、地板、天花板 */
  surfaces(id) {
    if (id === 'night') {
      const gx = this.galaxy(31), cx = this.galaxy(37);
      return { wall: Object.assign(gx, { glow: 0.95, rough: 0.9 }),
               floor: Object.assign(this.techFloor(), { rough: 0.35 }),
               ceil: Object.assign(cx, { tile: [6, 6], glow: 0.8 }) };
    }
    if (id === 'forest') {
      return { wall: this.logWall(), floor: Object.assign(this.stoneFloor(), { rough: 0.9 }),
               ceil: this.floorWood([128, 86, 50], 13) };
    }
    if (id === 'sakura') {
      return { wall: this.shojiWall(), floor: Object.assign(this.tatami(), { rough: 0.9 }),
               ceil: this.floorWood([196, 160, 116], 17) };
    }
    if (id === 'ocean') {
      return { wall: this.waterWall(), floor: Object.assign(this.sandFloor(), { rough: 0.95 }),
               ceil: Object.assign(this.waterWall(), { tile: [2, 2] }), caustic: true };
    }
    return { wall: this.plaster([238, 228, 206], 21), floor: this.floorWood(),
             ceil: this.plaster([246, 244, 238], 23) };
  },

  /* ================= 窗框 ================= */
  windows(P, G, kind, rr, anim) {
    const T = THREE, half = P.ROOM / 2, W = P.WIN, pm = P.mats;
    const top = W.z + W.h / 2, bot = W.z - W.h / 2, fy = half - 0.02;
    P.WINDOWS.forEach(wx => {
      if (kind === 'round' || kind === 'porthole') {
        const metal = kind === 'porthole';
        const frameMat = metal
          ? this.std({ color: this.lin(196, 160, 90), metalness: 0.85, roughness: 0.3 })
          : pm.woodD;
        // 洞的內側:一圈圓筒蓋住牆的厚度
        const sleeve = new T.Mesh(new T.CylinderGeometry(rr, rr, 0.22, 48, 1, true),
          metal ? this.std({ color: this.lin(196, 160, 90), metalness: 0.85, roughness: 0.3, side: T.DoubleSide })
                : this.std({ color: pm.trim.color.clone(), roughness: 0.6, side: T.DoubleSide }));
        sleeve.rotation.x = Math.PI / 2;
        sleeve.position.set(wx, W.z, -half - 0.1);
        G.add(sleeve);
        const ring = new T.Mesh(new T.TorusGeometry(rr + 0.02, metal ? 0.09 : 0.06, 16, 64), frameMat);
        ring.position.set(wx, W.z, -half + 0.02);
        ring.castShadow = true;
        G.add(ring);
        if (metal) {
          for (let k = 0; k < 12; k++) {
            const a = k / 12 * Math.PI * 2;
            const b = new T.Mesh(new T.SphereGeometry(0.035, 10, 8), frameMat);
            b.position.set(wx + Math.cos(a) * (rr + 0.2), W.z + Math.sin(a) * (rr + 0.2), -half + 0.02);
            G.add(b);
          }
          const outer = new T.Mesh(new T.RingGeometry(rr + 0.1, rr + 0.28, 48), frameMat);
          outer.position.set(wx, W.z, -half + 0.012);
          G.add(outer);
          const glass = new T.Mesh(new T.CircleGeometry(rr, 48),
            this.std({ color: this.lin(160, 220, 240), transparent: true, opacity: 0.16,
                       roughness: 0.05, metalness: 0.2, depthWrite: false }));
          glass.position.set(wx, W.z, -half - 0.08);
          G.add(glass);
        } else {
          // 和風圓窗:下面一根細細的竹格
          for (const dx of [-0.25, 0.25]) {
            const h = 2 * Math.sqrt(rr * rr - dx * dx);
            P.box(G, 0.035, 0.04, h, wx + dx, half + 0.02, W.z, pm.woodD);
          }
          P.box(G, rr * 2 - 0.1, 0.04, 0.035, wx, half + 0.02, W.z - 0.35, pm.woodD);
        }
        return;
      }
      const thick = kind === 'cabin' ? 0.2 : 0.12;
      const fm = kind === 'space'
        ? this.std({ color: this.lin(40, 46, 70), metalness: 0.7, roughness: 0.35 })
        : pm.trim;
      P.box(G, W.w + thick * 2, 0.14, thick, wx, fy, top + thick / 2 - 0.06, fm);
      P.box(G, W.w + thick * 2 + 0.1, 0.24, thick * 0.9, wx, fy - 0.05, bot - thick / 2 + 0.06, fm);
      P.box(G, thick, 0.14, W.h, wx - W.w / 2 - thick / 2 + 0.06, fy, W.z, fm);
      P.box(G, thick, 0.14, W.h, wx + W.w / 2 + thick / 2 - 0.06, fy, W.z, fm);
      P.box(G, 0.07, 0.10, W.h - 0.12, wx, fy, W.z, fm);
      if (kind === 'cabin') P.box(G, W.w, 0.08, 0.06, wx, fy, W.z + 0.2, fm);
      if (kind === 'space') {
        const neon = this.glow([90, 220, 255], 2.2, { toneMapped: false });
        P.box(G, W.w + 0.1, 0.02, 0.025, wx, fy - 0.075, top + 0.0, neon, { noCast: true });
        P.box(G, W.w + 0.1, 0.02, 0.025, wx, fy - 0.075, bot - 0.0, neon, { noCast: true });
      }
    });
  },

  /* ================= 牆上的東西 ================= */
  decor(P, G, id, sp) {
    const half = P.ROOM / 2, wy = half - 0.01, pm = P.mats;
    const frameMat = id === 'night'
      ? this.std({ color: this.lin(60, 66, 100), metalness: 0.7, roughness: 0.3 })
      : id === 'ocean' ? this.std({ color: this.lin(222, 214, 196), roughness: 0.9 }) : pm.trim;
    const picMat = tex => this.std({ map: tex, roughness: 0.85,
      emissiveMap: id === 'night' ? tex : null, emissive: id === 'night' ? new THREE.Color(1, 1, 1) : new THREE.Color(0, 0, 0),
      emissiveIntensity: id === 'night' ? 0.55 : 0 });

    /* 右牆:三幅畫。和室換成三軸掛軸 */
    const spots = [[-2.2, 1.95, 0.62, 0.78], [0.2, 1.8, 0.9, 0.64], [2.6, 2.0, 0.6, 0.6]];
    sp.pics.forEach((kind, i) => {
      let [y, z, w, h] = spots[i];
      const scroll = kind.indexOf('scroll') === 0;
      if (scroll) { w = 0.5; h = 1.25; z = 1.75; }
      if (kind === 'seigaiha' && id === 'sakura') { w = 0.9; h = 0.55; z = 2.0; }
      const tex = this.pic(kind, w / Math.max(w, h), h / Math.max(w, h));
      if (scroll) {
        const cloth = this.std({ color: this.lin(120, 150, 130), roughness: 0.9 });
        this.plane(G, w + 0.12, h + 0.3, wy - 0.012, y, z, cloth, 'right');
        this.plane(G, w, h, wy - 0.018, y, z, picMat(tex), 'right');
        for (const dz of [h / 2 + 0.17, -h / 2 - 0.17]) {
          const rod = P.cyl(G, 0.025, 0.025, w + 0.24, wy - 0.04, y, z + dz, pm.woodD, 12);
          rod.rotation.x = Math.PI / 2;
        }
      } else {
        P.box(G, 0.05, w + 0.1, h + 0.1, wy - 0.025, y, z, frameMat, { noCast: true });
        this.plane(G, w, h, wy - 0.052, y, z, picMat(tex), 'right');
      }
    });

    /* 前牆:門 + 布告欄 */
    const door = this.doorTex(sp.door);
    const dm = this.std({ map: door.map, roughness: 0.6,
      emissiveMap: door.emissiveMap, emissive: door.emissiveMap ? new THREE.Color(1, 1, 1) : new THREE.Color(0, 0, 0),
      emissiveIntensity: door.emissiveMap ? 1.4 : 0 });
    P.box(G, 1.05, 0.06, 2.12, 2.0, -wy + 0.03, 1.06, pm.trim, { noCast: true });
    this.plane(G, 1.05, 2.12, 2.0, -wy + 0.062, 1.06, dm, 'front').userData.door = true;   // 我的島:點門出去(PetRoom.doorRect)
    P.box(G, 1.25, 0.05, 0.12, 2.0, -wy + 0.025, 2.18, frameMat);
    P.box(G, 0.09, 0.05, 2.12, 1.4, -wy + 0.025, 1.06, frameMat);
    P.box(G, 0.09, 0.05, 2.12, 2.6, -wy + 0.025, 1.06, frameMat);
    if (sp.door === 'panel' || sp.door === 'plank') P.ball(G, 0.055, 2.38, -wy + 0.12, 1.02, pm.knob);
    P.box(G, 1.8, 0.04, 1.1, -2.6, -wy + 0.02, 1.6, frameMat, { noCast: true });
    this.plane(G, 1.66, 0.96, -2.6, -wy + 0.042, 1.6, picMat(this.pic(sp.board, 1, 0.58)), 'front');

    /* 左牆:時鐘 + 海報 + 一排矮櫃 */
    const T = THREE;
    const clock = new T.Group();
    const rim = new T.Mesh(new T.CylinderGeometry(0.28, 0.28, 0.05, 40), frameMat);
    const face = new T.Mesh(new T.CylinderGeometry(0.24, 0.24, 0.06, 40), pm.clock);
    rim.rotation.z = face.rotation.z = Math.PI / 2;
    clock.add(rim, face);
    const hh = new T.Mesh(new T.BoxGeometry(0.02, 0.14, 0.02), pm.hand);
    hh.position.set(0.035, 0.06, 0);
    const mh = new T.Mesh(new T.BoxGeometry(0.02, 0.02, 0.18), pm.hand);
    mh.position.set(0.035, 0, 0.07);
    clock.add(hh, mh);
    clock.position.set(-wy + 0.03, 2.15, 1.0);
    G.add(clock);
    P.box(G, 0.04, 0.9, 1.2, -wy + 0.02, 1.4, 1.65, frameMat, { noCast: true });
    this.plane(G, 0.8, 1.1, -wy + 0.042, 1.4, 1.65, picMat(this.pic(sp.pics[1], 0.73, 1)), 'left');
    P.box(G, 0.45, 2.4, 0.8, -half + 0.23, -2.6, 0.4, pm.trim);
    P.box(G, 0.47, 2.44, 0.05, -half + 0.23, -2.6, 0.82, pm.woodD);

    /* 徽章牆:矮櫃正上方。點它可以選要掛哪幾個徽章(學生端接 onBadgeWall) */
    this.badgeBoard(P, G, id, frameMat, picMat);
  },

  /* ================= 徽章牆 =================
     一塊木框板子,上面的圖是一張畫布 —— 換徽章只重畫畫布,
     不用整間房間重蓋。畫布與貼圖掛在 P 上,PetRoom.drawBadgeWall() 會用到。 */
  BADGE_W: 1.7, BADGE_H: 1.0,
  badgeBoard(P, G, id, frameMat, picMat) {
    const T = THREE, wy = P.ROOM / 2 - 0.01;
    const Y = -2.6, Z = 1.85, w = this.BADGE_W, h = this.BADGE_H;
    const g = new T.Group();
    P.box(g, 0.05, w + 0.12, h + 0.12, -wy + 0.025, Y, Z, frameMat, { noCast: true });
    const [c] = this.cv(680, 400);
    const tex = this.tex(c);
    tex.wrapS = tex.wrapT = T.ClampToEdgeWrapping;
    this.plane(g, w, h, -wy + 0.052, Y, Z, picMat(tex), 'left');
    g.traverse(o => { if (o.isMesh) o.userData.badgeWall = true; });
    g.name = 'badgeWall';
    G.add(g);
    P.badgeWall = g;
    P.badgeCanvas = c;
    P.badgeTex = tex;
    this.drawBadges(c, P.badgeItems || [], id);
  },

  /* 徽章圖:讀好了才回傳;還在讀就先用 emoji,讀好之後整面牆重畫一次 */
  _badgeImgs: {},
  badgeImg(b) {
    const src = (typeof Badges !== 'undefined') ? Badges.art(b) : '';
    if (!src) return null;
    let im = this._badgeImgs[src];
    if (!im) {
      im = this._badgeImgs[src] = new Image();
      im.crossOrigin = 'anonymous';
      im.onload = () => { if (typeof PetRoom !== 'undefined' && PetRoom.setBadgeWall) PetRoom.setBadgeWall(PetRoom.badgeItems); };
      im.src = src;
    }
    return im.complete && im.naturalWidth ? im : null;
  },

  /* 畫徽章牆的畫布。items: [{ icon, name, tier }],最多 6 個(3 × 2) */
  drawBadges(c, items, id) {
    const g = c.getContext('2d'), W = c.width, H = c.height;
    const dark = id === 'night' || id === 'ocean';
    const bg = { night: '#1d2340', ocean: '#16405a', forest: '#5b4630', sakura: '#efe3cf' }[id] || '#7a5a3a';
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    // 布紋
    g.globalAlpha = 0.08;
    g.fillStyle = dark ? '#ffffff' : '#000000';
    for (let y = 0; y < H; y += 6) g.fillRect(0, y, W, 2);
    g.globalAlpha = 1;
    const ink = id === 'sakura' ? '#3b2a1e' : '#fbf3e4';
    g.fillStyle = ink;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = 'bold 34px "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif';
    g.fillText('我的徽章', W / 2, 40);
    /* 3.44.0:五級外框(js/feature-tier-frames.js);外框圖還沒讀好時先畫一圈等級色 */
    const tierCol = { 1: '#c98a5a', 2: '#a9b8c8', 3: '#f2c14e', 4: '#7fd0f0', 5: '#e07ad0' };
    const list = (items || []).slice(0, 6);
    if (!list.length) {
      g.globalAlpha = 0.85;
      g.font = '26px "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif';
      g.fillText('點這裡,選要展示的徽章', W / 2, H / 2 + 20);
      g.globalAlpha = 1;
      return;
    }
    const redraw = () => { if (typeof PetRoom !== 'undefined' && PetRoom.setBadgeWall) PetRoom.setBadgeWall(PetRoom.badgeItems); };
    list.forEach((b, i) => {
      const col = i % 3, row = Math.floor(i / 3);
      const cx = W / 6 + col * W / 3, cy = 118 + row * 152, r = 40, fr = r / 0.6875;
      const frame = typeof TierFrame !== 'undefined' ? TierFrame.image(b.tier, b.id, redraw) : null;
      if (!frame) {
        g.beginPath(); g.arc(cx, cy, r + 6, 0, Math.PI * 2);
        g.fillStyle = tierCol[Math.min(5, Math.max(1, b.tier || 1))] || tierCol[1]; g.fill();
      }
      g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2);
      g.fillStyle = '#fffaf0'; g.fill();
      const img = this.badgeImg(b);
      if (img) {
        g.save();
        g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.clip();
        g.drawImage(img, cx - r, cy - r, r * 2, r * 2);
        g.restore();
      } else {
        g.fillStyle = '#000';
        g.font = '44px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
        g.fillText(b.icon || '⭐', cx, cy + 3);
      }
      if (frame) g.drawImage(frame, cx - fr, cy - fr, fr * 2, fr * 2);
      g.fillStyle = ink;
      g.font = 'bold 22px "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif';
      let name = b.name || '';
      while (name.length > 1 && g.measureText(name).width > W / 3 - 16) name = name.slice(0, -1);
      g.fillText(name, cx, cy + fr + 14);
    });
  },

  /* ================= 意見回饋信箱 =================
     掛在前牆上、門和布告欄中間。跟著房間風格換一個樣子:
       postbox 紅色郵筒 · birdhouse 長青苔的樹屋信箱 · kotobako 和風木箱
       porthole 舷窗信箱 · capsule 會發光的太空艙
     每一塊都標 userData.mail,點到哪一塊都算點到信箱(PetRoom.pick)。 */
  mailbox(P, G, kind, anim) {
    const T = THREE, half = P.ROOM / 2;
    const X = 0.4, Z = 1.3, Y0 = -(half - 0.01);      // 牆面
    const g = new T.Group();
    // 盒子:寬 sx、往房間凸出 sd、高 sh;dy 是離牆多遠(中心)、dz 是相對 Z 的高度
    const B = (sx, sd, sh, dx, dy, dz, mat, opt) => P.box(g, sx, sd, sh, X + dx, Y0 + dy, Z + dz, mat, opt || { noCast: true });
    const C = (r, len, dx, dy, dz, mat, axis, seg) => {
      const m = P.cyl(g, r, r, len, X + dx, Y0 + dy, Z + dz, mat, seg || 24);
      if (axis === 'x') m.rotation.z = Math.PI / 2;
      if (axis === 'y') m.rotation.x = Math.PI / 2;      // 朝房間
      m.castShadow = false;
      return m;
    };
    const S = (r, dx, dy, dz, mat) => { const m = P.ball(g, r, X + dx, Y0 + dy, Z + dz, mat); m.castShadow = false; return m; };
    const plate = (w, h, dy, dz, bg, line, ink, text) => {
      const [c, k] = this.cv(256, 128);
      k.fillStyle = bg; k.fillRect(0, 0, 256, 128);
      k.strokeStyle = line; k.lineWidth = 8; k.strokeRect(4, 4, 248, 120);
      k.fillStyle = ink; k.textAlign = 'center'; k.textBaseline = 'middle';
      k.font = 'bold 56px "Noto Sans TC", "Microsoft JhengHei", sans-serif';
      k.fillText(text || '意見信箱', 128, 68);
      return this.plane(g, w, h, X, Y0 + dy, Z + dz, this.std({ map: this.tex(c), roughness: 0.8 }), 'front');
    };
    const col = (r, gg, b, o) => this.std(Object.assign({ color: this.lin(r, gg, b), roughness: 0.6 }, o || {}));

    if (kind === 'birdhouse') {
      /* 森林:原木小屋 + 長青苔的斜屋頂 + 圓洞 + 一根長葉子的小樹枝 + 紅旗 */
      const wood = col(196, 150, 100, { roughness: 0.8 }), woodD = col(120, 82, 50, { roughness: 0.8 });
      const moss = col(108, 160, 72, { roughness: 0.95 }), red = col(206, 64, 56, { roughness: 0.5 });
      B(0.58, 0.36, 0.56, 0, 0.18, -0.04, wood);
      // 正面的三角形山牆
      const tri = new T.Shape([new T.Vector2(-0.29, 0), new T.Vector2(0.29, 0), new T.Vector2(0, 0.24)]);
      const gab = new T.Mesh(new T.ShapeGeometry(tri), wood);
      gab.position.set(X, Z + 0.24, -(Y0 + 0.361)); gab.rotation.y = Math.PI; g.add(gab);
      for (const s of [-1, 1]) {
        const r = B(0.44, 0.46, 0.06, s * 0.17, 0.2, 0.36, moss);
        r.rotation.z = -s * 0.62;
      }
      C(0.085, 0.02, 0, 0.365, 0.1, col(40, 28, 22), 'y', 28);
      C(0.1, 0.02, 0, 0.362, 0.1, woodD, 'y', 28);
      const br = C(0.018, 0.34, 0.24, 0.12, 0.46, woodD, null, 8); br.rotation.z = -0.5;
      S(0.05, 0.34, 0.12, 0.6, moss); S(0.04, 0.2, 0.12, 0.55, moss);
      B(0.02, 0.02, 0.3, 0.3, 0.26, -0.02, woodD);
      B(0.012, 0.12, 0.08, 0.3, 0.33, 0.1, red);
      B(0.62, 0.4, 0.04, 0, 0.2, -0.33, woodD);
      plate(0.36, 0.17, 0.362, -0.17, '#f6eedb', '#7a5230', '#4a3220');
    } else if (kind === 'kotobako') {
      /* 和室:深色木框 + 和紙面 + 小小的瓦屋頂 + 紅色流蘇 */
      const dark = col(70, 46, 34, { roughness: 0.7 }), paper = col(244, 236, 214, { roughness: 0.95 });
      const tile = col(70, 78, 92, { roughness: 0.5 }), red = col(196, 48, 48, { roughness: 0.6 });
      B(0.56, 0.3, 0.62, 0, 0.15, 0, dark);
      B(0.46, 0.01, 0.5, 0, 0.302, -0.02, paper);
      B(0.012, 0.012, 0.5, 0, 0.31, -0.02, dark);
      B(0.46, 0.012, 0.012, 0, 0.31, 0.06, dark);
      for (const s of [-1, 1]) {
        const r = B(0.42, 0.42, 0.045, s * 0.17, 0.18, 0.37, tile);
        r.rotation.z = -s * 0.33;
      }
      B(0.06, 0.44, 0.05, 0, 0.18, 0.44, tile);
      B(0.3, 0.02, 0.035, 0, 0.312, 0.23, col(30, 22, 18));
      C(0.012, 0.22, 0.31, 0.2, -0.05, red, null, 8);
      S(0.035, 0.31, 0.2, -0.18, red);
      C(0.028, 0.1, 0.31, 0.2, -0.25, red, null, 10);
      plate(0.32, 0.16, 0.315, -0.15, '#fbf6ea', '#3c2a20', '#3c2a20');
    } else if (kind === 'porthole') {
      /* 海底:圓筒信箱朝房間、黃銅圈、深藍的玻璃、旁邊一顆海星 */
      const body = col(64, 150, 160, { roughness: 0.45 }), brass = col(214, 170, 80, { metalness: 0.8, roughness: 0.3 });
      const glass = this.std({ color: this.lin(30, 70, 120), roughness: 0.1, metalness: 0.2 });
      C(0.33, 0.3, 0, 0.15, 0, body, 'y', 40);
      const rim = new T.Mesh(new T.TorusGeometry(0.3, 0.035, 10, 40), brass);
      rim.position.set(X, Z, -(Y0 + 0.31)); g.add(rim);
      C(0.27, 0.01, 0, 0.305, 0, glass, 'y', 40);
      for (let i = 0; i < 8; i++) {
        const a = i / 8 * Math.PI * 2;
        S(0.018, Math.cos(a) * 0.3, 0.335, Math.sin(a) * 0.3, brass);
      }
      B(0.26, 0.02, 0.04, 0, 0.312, 0.14, brass);
      const st = new T.Shape();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 ? 0.035 : 0.09, a = Math.PI / 2 + i * Math.PI / 5;
        i ? st.lineTo(Math.cos(a) * r, Math.sin(a) * r) : st.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      const star = new T.Mesh(new T.ExtrudeGeometry(st, { depth: 0.025, bevelEnabled: false }), col(240, 130, 80));
      star.position.set(X + 0.3, Z - 0.26, -(Y0 + 0.3)); star.rotation.set(0, Math.PI, 0.3); g.add(star);
      plate(0.36, 0.17, 0.316, -0.06, '#e8f6f6', '#2a6c78', '#1e4c58');
    } else if (kind === 'capsule') {
      /* 星空:深色金屬太空艙、會發光的投信口、天線頂端一閃一閃 */
      const metal = this.std({ color: this.lin(54, 60, 84), metalness: 0.7, roughness: 0.3 });
      const neon = this.glow([90, 230, 255], 2.2, { toneMapped: false });
      B(0.56, 0.32, 0.5, 0, 0.16, 0, metal);
      C(0.16, 0.56, 0, 0.16, 0.25, metal, 'x', 28);
      C(0.16, 0.56, 0, 0.16, -0.25, metal, 'x', 28);
      B(0.34, 0.02, 0.03, 0, 0.322, 0.2, neon);
      B(0.5, 0.012, 0.012, 0, 0.322, -0.3, neon);
      C(0.012, 0.26, -0.2, 0.16, 0.5, metal, null, 8);
      const tip = S(0.035, -0.2, 0.16, 0.64, this.glow([255, 120, 200], 2.4, { toneMapped: false }));
      if (anim) anim.push(sec => { tip.material.emissiveIntensity = 1 + Math.max(0, Math.sin(sec * 3)) * 2.2; });
      plate(0.38, 0.18, 0.324, -0.06, '#141a30', '#5ae6ff', '#8ff0ff');
    } else {
      /* 木頭房間:紅色郵筒、圓頂、投信口、黃色小旗 */
      const red = col(206, 72, 60, { roughness: 0.45 }), dark = col(40, 30, 30), flag = col(246, 196, 64, { roughness: 0.5 });
      B(0.6, 0.34, 0.62, 0, 0.17, 0, red);
      C(0.17, 0.6, 0, 0.17, 0.31, red, 'x', 24);
      B(0.36, 0.02, 0.045, 0, 0.345, 0.17, dark);
      B(0.025, 0.025, 0.44, 0.33, 0.06, 0.15, dark);
      B(0.012, 0.16, 0.1, 0.33, 0.16, 0.33, flag);
      plate(0.48, 0.24, 0.342, -0.12, '#fbf6ea', '#8a3a2e', '#5a2a22');
    }
    g.traverse(o => { if (o.isMesh) o.userData.mail = true; });
    g.name = 'mailbox';
    G.add(g);
    return g;
  },

  /* ================= 燈 ================= */
  lamp(P, G, kind, x, y, i, anim) {
    const T = THREE, H = P.WALL_H, pm = P.mats;
    const at = (o, z) => { o.position.set(x, z, -y); G.add(o); return o; };
    if (kind === 'lantern') {
      P.cyl(G, 0.012, 0.012, 0.5, x, y, H - 0.25, pm.hand, 6);
      const g = at(new T.Group(), H - 0.72);
      const wood = pm.woodD;
      const roof = new T.Mesh(new T.ConeGeometry(0.26, 0.16, 4), wood);
      roof.rotation.y = Math.PI / 4; roof.position.y = 0.27; g.add(roof);
      const glass = new T.Mesh(new T.BoxGeometry(0.24, 0.32, 0.24), this.glow([255, 196, 120], 1.6));
      glass.position.y = 0.04; g.add(glass);
      for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        const post = new T.Mesh(new T.BoxGeometry(0.035, 0.36, 0.035), wood);
        post.position.set(dx * 0.125, 0.04, dz * 0.125); g.add(post);
      }
      const base = new T.Mesh(new T.BoxGeometry(0.3, 0.04, 0.3), wood);
      base.position.y = -0.14; g.add(base);
      return;
    }
    if (kind === 'planet') {
      P.cyl(G, 0.006, 0.006, 0.55, x, y, H - 0.27, pm.metal, 6);
      const cols = [[255, 190, 110], [140, 170, 255], [230, 130, 200], [120, 220, 200], [250, 220, 140]];
      const c = cols[i % cols.length];
      const g = at(new T.Group(), H - 0.78);
      const [cc, cg] = this.cv(128, 64);
      for (let k = 0; k < 8; k++) {
        const f = 0.75 + (k % 3) * 0.12;
        cg.fillStyle = `rgb(${c.map(v => Math.min(255, Math.round(v * f)))})`;
        cg.fillRect(0, k * 8, 128, 8);
      }
      const ptex = this.tex(cc);
      const planet = new T.Mesh(new T.SphereGeometry(0.2, 32, 20),
        this.std({ map: ptex, emissiveMap: ptex, emissive: new T.Color(1, 1, 1), emissiveIntensity: 1.1, toneMapped: false }));
      g.add(planet);
      const ring = new T.Mesh(new T.RingGeometry(0.28, 0.4, 64),
        this.glow([255, 240, 220], 1.2, { side: T.DoubleSide, transparent: true, opacity: 0.8, toneMapped: false }));
      ring.rotation.x = -Math.PI / 2 + 0.4;
      g.add(ring);
      anim.push(sec => { planet.rotation.y = sec * 0.4 + i; g.rotation.y = Math.sin(sec * 0.3 + i) * 0.3; });
      return;
    }
    if (kind === 'washi') {
      const tex = (() => {
        const [c, g] = this.cv(128, 128);
        g.fillStyle = 'rgb(255,246,226)'; g.fillRect(0, 0, 128, 128);
        g.fillStyle = 'rgb(130,90,54)';
        for (let k = 0; k <= 4; k++) { g.fillRect(k * 32 - 2, 0, 4, 128); g.fillRect(0, k * 32 - 2, 128, 4); }
        return this.tex(c);
      })();
      P.box(G, 0.78, 0.78, 0.1, x, y, H - 0.05, pm.woodD, { noCast: true });
      const panel = P.box(G, 0.68, 0.68, 0.04, x, y, H - 0.11,
        this.std({ map: tex, emissiveMap: tex, emissive: new T.Color(1, 0.95, 0.85), emissiveIntensity: 1.2 }), { noCast: true });
      panel.castShadow = false;
      return;
    }
    if (kind === 'jelly') {
      const g = at(new T.Group(), H - 0.5);
      const cols = [[255, 170, 220], [150, 220, 255], [200, 170, 255], [170, 255, 220], [255, 200, 170]];
      const c = cols[i % cols.length];
      const bellMat = this.glow(c, 1.3, { transparent: true, opacity: 0.55, side: T.DoubleSide, depthWrite: false, toneMapped: false });
      const bell = new T.Mesh(new T.SphereGeometry(0.3, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), bellMat);
      bell.scale.y = 0.75;
      g.add(bell);
      const core = new T.Mesh(new T.SphereGeometry(0.14, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
        this.glow(c.map(v => Math.min(255, v + 40)), 2, { toneMapped: false }));
      core.position.y = 0.02;
      g.add(core);
      const tMat = this.glow(c, 1.4, { transparent: true, opacity: 0.6, depthWrite: false, toneMapped: false });
      const tents = [];
      for (let k = 0; k < 8; k++) {
        const a = k / 8 * Math.PI * 2, r = 0.2;
        const pts = [];
        for (let s = 0; s <= 6; s++) {
          pts.push(new T.Vector3(Math.cos(a) * r * (1 - s * 0.08) + Math.sin(s + k) * 0.04,
                                 -s * 0.065, Math.sin(a) * r * (1 - s * 0.08)));
        }
        const tube = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 16, 0.008, 5), tMat);
        g.add(tube);
        tents.push(tube);
      }
      anim.push(sec => {
        g.position.y = H - 0.5 + Math.sin(sec * 1.1 + i * 1.3) * 0.05;
        const s = 1 + Math.sin(sec * 2.2 + i) * 0.05;
        bell.scale.set(s, 0.75 / s, s);
        tents.forEach((t, k) => { t.rotation.z = Math.sin(sec * 1.6 + k + i) * 0.08; });
      });
      return;
    }
    // 原木:圓錐燈罩的吊燈
    P.cyl(G, 0.02, 0.02, 0.3, x, y, H - 0.15, pm.metal, 8);
    const sh = P.cyl(G, 0.2, 0.42, 0.34, x, y, H - 0.45, pm.lampsh);
    sh.castShadow = false;
  },

  /* ================= 電腦桌 =================
     回傳螢幕那一塊(點它會打開學生的資料)。外型不同,但都在同一個位置、
     同一塊不能走進去的範圍裡(PetRoom.DESK)。 */
  desk(P, G, kind, anim) {
    const T = THREE, d = P.DESK, dx = d.x, dy = d.y, pm = P.mats;

    if (kind === 'log') {
      const top = this.std({ map: this.floorWood([170, 120, 72], 19).map, roughness: 0.6 });
      top.map.repeat.set(0.6, 0.25);
      const bark = (() => {
        const [c, g] = this.cv(128, 256), rnd = this.rng(501);
        g.fillStyle = 'rgb(84,56,34)'; g.fillRect(0, 0, 128, 256);
        for (let i = 0; i < 40; i++) {
          g.fillStyle = `rgba(${rnd() > 0.5 ? '40,26,14' : '130,96,62'},.5)`;
          g.fillRect(rnd() * 128, 0, 2 + rnd() * 4, 256);
        }
        return this.std({ map: this.tex(c), roughness: 0.95 });
      })();
      P.box(G, 1.6, 0.72, 0.1, dx, dy, 0.72, top);
      P.box(G, 1.62, 0.04, 0.12, dx, dy - 0.36, 0.72, bark);
      for (const sx of [-0.55, 0.55]) {
        const leg = P.cyl(G, 0.17, 0.2, 0.67, dx + sx, dy, 0.335, bark, 16);
        leg.castShadow = true;
      }
      // 樹墩旁邊的小盆栽
      P.cyl(G, 0.08, 0.1, 0.14, dx + 0.62, dy + 0.15, 0.84, pm.pot, 16);
      P.ball(G, 0.12, dx + 0.62, dy + 0.15, 1.0, pm.leaf);
      P.ball(G, 0.08, dx + 0.7, dy + 0.1, 0.95, pm.leaf);
      // 木框螢幕
      P.cyl(G, 0.06, 0.08, 0.26, dx, dy + 0.1, 0.9, bark, 12);
      P.box(G, 1.0, 0.08, 0.66, dx, dy + 0.11, 1.34, pm.woodD);
      P.box(G, 0.42, 0.12, 0.02, dx, dy - 0.2, 0.78, pm.woodD);
      return P.box(G, 0.84, 0.02, 0.5, dx, dy + 0.065, 1.34, this.screenMat([70, 150, 90], [170, 230, 160]), { noCast: true });
    }

    if (kind === 'lowtable') {
      const lacquer = this.std({ color: this.lin(96, 54, 32), roughness: 0.35 });
      P.box(G, 1.45, 0.78, 0.06, dx, dy, 0.40, lacquer);
      for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        P.box(G, 0.07, 0.07, 0.37, dx + sx * 0.64, dy + sy * 0.32, 0.185, lacquer);
      }
      // 坐墊(在桌子前面,地上)
      const zab = this.std({ color: this.lin(150, 52, 84), roughness: 0.95 });
      P.box(G, 0.64, 0.64, 0.09, dx, dy - 0.82, 0.045, zab);
      P.ball(G, 0.035, dx, dy - 0.82, 0.095, this.std({ color: this.lin(230, 200, 120) }));
      // 茶杯
      P.cyl(G, 0.04, 0.035, 0.08, dx + 0.55, dy - 0.15, 0.47, this.std({ color: this.lin(110, 140, 110), roughness: 0.4 }), 16);
      // 筆電:底座 + 往後仰一點的螢幕
      P.box(G, 0.5, 0.34, 0.02, dx, dy - 0.02, 0.44, pm.dark);
      const lid = new T.Group();
      lid.position.set(dx, 0.45, -(dy + 0.15));
      lid.rotation.x = -0.22;
      G.add(lid);
      const shell = new T.Mesh(new T.BoxGeometry(0.5, 0.34, 0.02), pm.dark);
      shell.position.y = 0.17;
      shell.castShadow = true;
      lid.add(shell);
      const scr = new T.Mesh(new T.PlaneGeometry(0.44, 0.28), this.screenMat([200, 110, 140], [252, 214, 222]));
      scr.position.set(0, 0.17, 0.012);
      lid.add(scr);
      return scr;
    }

    if (kind === 'console') {
      const g = new T.Group();
      G.add(g);
      const metal = this.std({ color: this.lin(30, 34, 58), metalness: 0.65, roughness: 0.3 });
      const neon = this.glow([80, 230, 255], 2.4, { toneMapped: false });
      P.box(g, 1.5, 0.62, 0.07, dx, dy, 0.8, metal);
      P.box(g, 1.52, 0.02, 0.02, dx, dy - 0.31, 0.83, neon, { noCast: true });
      P.box(g, 1.52, 0.02, 0.02, dx, dy + 0.31, 0.83, neon, { noCast: true });
      P.box(g, 0.02, 0.62, 0.02, dx - 0.75, dy, 0.83, neon, { noCast: true });
      P.box(g, 0.02, 0.62, 0.02, dx + 0.75, dy, 0.83, neon, { noCast: true });
      // 地上的光圈 + 往上的光柱
      const [c, cg] = this.cv(128, 128);
      const rg = cg.createRadialGradient(64, 64, 10, 64, 64, 64);
      rg.addColorStop(0, 'rgba(80,230,255,.9)'); rg.addColorStop(0.6, 'rgba(80,140,255,.35)'); rg.addColorStop(1, 'rgba(80,140,255,0)');
      cg.fillStyle = rg; cg.fillRect(0, 0, 128, 128);
      const pad = new T.Mesh(new T.CircleGeometry(0.85, 40),
        this.basic({ map: this.tex(c), transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }));
      pad.rotation.x = -Math.PI / 2;
      pad.position.set(dx, 0.006, -dy);
      G.add(pad);
      const ringM = new T.Mesh(new T.TorusGeometry(0.5, 0.015, 8, 64), neon);
      ringM.rotation.x = Math.PI / 2;
      ringM.position.set(dx, 0.04, -dy);
      G.add(ringM);
      // 全像螢幕
      const [sc, sg] = this.cv(256, 160);
      sg.fillStyle = 'rgba(30,120,200,.85)'; sg.fillRect(0, 0, 256, 160);
      sg.strokeStyle = 'rgba(160,240,255,.9)'; sg.lineWidth = 2; sg.strokeRect(4, 4, 248, 152);
      sg.fillStyle = 'rgba(160,240,255,.6)';
      for (let k = 0; k < 5; k++) sg.fillRect(20, 30 + k * 22, 80 + (k * 37) % 120, 6);
      sg.beginPath(); sg.arc(200, 80, 30, 0, 7); sg.stroke();
      const stex = this.tex(sc);
      const scr = P.box(g, 0.96, 0.02, 0.58, dx, dy + 0.12, 1.34,
        this.std({ map: stex, emissiveMap: stex, emissive: new T.Color(1, 1, 1), emissiveIntensity: 1.4,
                   transparent: true, opacity: 0.9, toneMapped: false }), { noCast: true });
      P.box(g, 1.0, 0.01, 0.01, dx, dy + 0.12, 1.64, neon, { noCast: true });
      P.box(g, 1.0, 0.01, 0.01, dx, dy + 0.12, 1.04, neon, { noCast: true });
      // 全像鍵盤
      const kb = this.plane(g, 0.6, 0.22, dx, dy - 0.12, 0.84,
        this.basic({ color: new T.Color(0.3, 0.9, 1), transparent: true, opacity: 0.35, toneMapped: false }), 'up');
      kb.receiveShadow = false;
      anim.push(sec => { g.position.y = Math.sin(sec * 1.3) * 0.025; ringM.rotation.z = sec * 0.6; });
      return scr;
    }

    if (kind === 'shell') {
      const ribs = (() => {
        const [c, g] = this.cv(256, 256);
        const rg = g.createRadialGradient(128, 128, 0, 128, 128, 128);
        rg.addColorStop(0, 'rgb(250,226,214)'); rg.addColorStop(1, 'rgb(244,176,168)');
        g.fillStyle = rg; g.fillRect(0, 0, 256, 256);
        g.strokeStyle = 'rgba(200,120,110,.55)'; g.lineWidth = 5;
        for (let k = 0; k < 18; k++) {
          const a = k / 18 * Math.PI * 2;
          g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.cos(a) * 128, 128 + Math.sin(a) * 128); g.stroke();
        }
        return this.tex(c);
      })();
      const shellMat = this.std({ map: ribs, roughness: 0.4, side: T.DoubleSide });
      const shellSide = this.std({ color: this.lin(236, 170, 160), roughness: 0.5 });
      // 桌面:半個扇形的貝殼(圓的那一邊朝房間)
      const base = new T.Mesh(new T.CylinderGeometry(0.85, 0.85, 0.08, 48, 1, false, -Math.PI / 2, Math.PI),
        [shellSide, shellMat, shellMat]);
      base.scale.z = 0.95;
      base.position.set(dx, 0.72, -(dy + 0.42));
      base.castShadow = base.receiveShadow = true;
      G.add(base);
      // 珊瑚的腳
      const coral = this.std({ color: this.lin(236, 120, 110), roughness: 0.7 });
      [[-0.45, 0.1], [0.45, 0.1], [0, -0.2]].forEach(([sx, sy], k) => {
        const c = P.cyl(G, 0.05, 0.09, 0.68, dx + sx, dy + sy, 0.34, coral, 10);
        c.rotation.z = (k - 1) * 0.12;
        P.ball(G, 0.06, dx + sx * 1.15, dy + sy, 0.5, coral);
      });
      // 背後立起來的上殼
      const top = new T.Mesh(new T.CylinderGeometry(0.75, 0.75, 0.05, 48, 1, false, Math.PI / 2, Math.PI),
        [shellSide, shellMat, shellMat]);
      top.rotation.x = Math.PI / 2;
      top.position.set(dx, 0.76, -(dy + 0.4));
      top.castShadow = true;
      G.add(top);
      // 珍珠螢幕
      const pearl = this.std({ color: this.lin(248, 244, 240), roughness: 0.12, metalness: 0.35,
        emissive: this.lin(255, 220, 235), emissiveIntensity: 0.15 });
      const ring = new T.Mesh(new T.TorusGeometry(0.32, 0.045, 16, 64), pearl);
      ring.position.set(dx, 1.12, -(dy + 0.32));
      ring.castShadow = true;
      G.add(ring);
      const [pc, pg] = this.cv(256, 256);
      const prg = pg.createRadialGradient(110, 100, 10, 128, 128, 128);
      prg.addColorStop(0, 'rgb(240,255,255)'); prg.addColorStop(0.5, 'rgb(170,230,240)'); prg.addColorStop(1, 'rgb(200,180,240)');
      pg.fillStyle = prg; pg.fillRect(0, 0, 256, 256);
      pg.fillStyle = 'rgba(60,120,150,.5)';
      for (let k = 0; k < 4; k++) pg.fillRect(70, 90 + k * 22, 60 + (k * 31) % 60, 7);
      const ptex = this.tex(pc);
      const scr = new T.Mesh(new T.CircleGeometry(0.31, 48),
        this.std({ map: ptex, emissiveMap: ptex, emissive: new T.Color(1, 1, 1), emissiveIntensity: 0.9, toneMapped: false }));
      scr.position.set(dx, 1.12, -(dy + 0.31));
      G.add(scr);
      // 一排小珍珠當鍵盤
      for (let k = 0; k < 7; k++) P.ball(G, 0.035, dx - 0.27 + k * 0.09, dy - 0.15, 0.79, pearl);
      return scr;
    }

    // 原木:木書桌 + 電腦
    const deskMat = this.std({ map: this.floorWood([150, 100, 58], 23).map, roughness: 0.5 });
    deskMat.map.repeat.set(0.5, 0.25);
    P.box(G, 1.5, 0.66, 0.07, dx, dy, 0.74, deskMat);
    P.box(G, 0.08, 0.6, 0.74, dx - 0.68, dy, 0.37, pm.desk);
    P.box(G, 0.08, 0.6, 0.74, dx + 0.68, dy, 0.37, pm.desk);
    P.box(G, 0.46, 0.22, 0.04, dx, dy + 0.02, 0.80, pm.dark);
    P.box(G, 0.08, 0.08, 0.26, dx, dy + 0.06, 0.93, pm.dark);
    P.box(G, 0.92, 0.07, 0.58, dx, dy + 0.11, 1.34, pm.dark);
    P.box(G, 0.42, 0.12, 0.02, dx, dy - 0.2, 0.79, pm.keys);
    P.cyl(G, 0.05, 0.045, 0.12, dx + 0.6, dy + 0.12, 0.84, pm.bookB, 16);
    return P.box(G, 0.84, 0.02, 0.5, dx, dy + 0.07, 1.34, this.screenMat([70, 140, 210], [150, 210, 250]), { noCast: true });
  },

  /* 螢幕上的畫面:一點漸層、幾行字、一個守護獸的腳印 ——
     純色的螢幕看起來像關著的,孩子不會想點 */
  screenMat(top, bottom) {
    const [c, g] = this.cv(256, 160);
    const gr = g.createLinearGradient(0, 0, 0, 160);
    gr.addColorStop(0, `rgb(${top})`); gr.addColorStop(1, `rgb(${bottom})`);
    g.fillStyle = gr; g.fillRect(0, 0, 256, 160);
    g.fillStyle = 'rgba(255,255,255,.85)';
    g.fillRect(0, 0, 256, 16);
    g.fillStyle = 'rgba(255,255,255,.7)';
    [[24, 40, 110], [24, 60, 80], [24, 80, 96], [24, 100, 60]].forEach(([x, y, w]) => g.fillRect(x, y, w, 8));
    g.beginPath(); g.ellipse(190, 96, 22, 18, 0, 0, 7); g.fill();
    [[-20, -28], [-7, -36], [7, -36], [20, -28]].forEach(([ox, oy]) => {
      g.beginPath(); g.arc(190 + ox, 96 + oy, 7, 0, 7); g.fill();
    });
    const t = this.tex(c);
    return this.std({ map: t, emissiveMap: t, emissive: new THREE.Color(1, 1, 1),
      emissiveIntensity: 0.95, roughness: 0.2, toneMapped: false });
  },

  /* ================= 家具(跟著風格換外型) =================
     原木那一套在 feature-petroom.js 的 buildItem();這裡是其他四種。
     每一件都蓋在原點、面向後牆,大小和原木那一件差不多 ——
     擋路的半徑(PetRoom.RADIUS)與擺好的位置不必跟著改。
     回傳 false = 這個風格沒有特別的樣子,用原木那一套。 */
  item(P, style, id, g) {
    const fn = this.FURNITURE[style] && this.FURNITURE[style][id];
    if (!fn) return false;
    const T = THREE;
    const b = (...a) => P.box(g, ...a);
    const c = (...a) => P.cyl(g, ...a);
    const s = (...a) => P.ball(g, ...a);
    const M = (rgb, o) => this.std(Object.assign({ color: this.lin(...rgb) }, o || {}));
    const G = (rgb, k, o) => this.glow(rgb, k, o);
    fn.call(this, { T, P, g, b, c, s, M, G });
    /* 碗裡的飯、水面這種很薄的圓片,收自己的影子會出現一圈放射條紋 */
    g.traverse(o => {
      const pr = o.geometry && o.geometry.parameters;
      if (o.isMesh && o.geometry.type === 'CylinderGeometry' && pr.height <= 0.03) o.receiveShadow = false;
      /* 小零件(花瓣、按鈕、纏線)的影子看不出來,卻每一格都要多畫一次 */
      if (o.isMesh) {
        o.geometry.computeBoundingSphere();
        const sc = o.scale, r = o.geometry.boundingSphere.radius * Math.max(sc.x, sc.y, sc.z);
        if (r < 0.1 || o.geometry.type === 'TorusGeometry') o.castShadow = false;
      }
    });
    return true;
  },

  /* 幾個家具會用到的小貼圖 */
  stripeTex(cols, vertical) {
    const [c, g] = this.cv(256, 128);
    const n = cols.length;
    cols.forEach((col, i) => {
      g.fillStyle = `rgb(${col})`;
      if (vertical) g.fillRect(i * 256 / n, 0, 256 / n + 1, 128);
      else g.fillRect(0, i * 128 / n, 256, 128 / n + 1);
    });
    return this.tex(c);
  },

  /* 繞著一顆球纏幾圈(毛線球、手鞠) */
  wraps(k, r, z, mats, n) {
    const { T, g } = k;
    for (let i = 0; i < n; i++) {
      const t = new T.Mesh(new T.TorusGeometry(r * 1.003, r * 0.07, 8, 40), mats[i % mats.length]);
      t.position.y = z;
      t.rotation.set(i * 0.9, i * Math.PI / n, i * 0.5);
      g.add(t);
    }
  },

  FURNITURE: {
    /* ---------- 森林小屋 ---------- */
    forest: {
      bed(k) {   // 乾草窩
        const { T, g, M } = k;
        const straw = M([214, 178, 96], { roughness: 1 });
        const ring = new T.Mesh(new T.TorusGeometry(0.55, 0.2, 12, 40), straw);
        ring.rotation.x = Math.PI / 2;
        ring.scale.set(1.2, 1, 0.7);
        ring.position.y = 0.14;
        ring.castShadow = ring.receiveShadow = true;
        g.add(ring);
        k.c(0.62, 0.62, 0.08, 0, 0, 0.05, M([186, 150, 80], { roughness: 1 }), 32).scale.z = 0.8;
        for (let i = 0; i < 14; i++) {
          const a = i / 14 * Math.PI * 2;
          const st = k.b(0.02, 0.3, 0.02, Math.cos(a) * 0.68, Math.sin(a) * 0.55, 0.24, straw);
          st.rotation.y = a; st.rotation.z = 0.5;
        }
      },
      bowl(k) {
        const wood = k.M([140, 92, 50], { roughness: 0.7 });
        k.c(0.32, 0.24, 0.16, 0, 0, 0.08, wood, 24);
        k.c(0.27, 0.27, 0.02, 0, 0, 0.17, k.M([170, 110, 60]), 24);
        k.s(0.06, 0.05, 0.03, 0.18, k.M([200, 60, 50])); k.s(0.05, -0.06, -0.04, 0.18, k.M([220, 170, 60]));
      },
      water(k) {
        k.c(0.3, 0.24, 0.18, 0, 0, 0.09, k.M([140, 92, 50], { roughness: 0.7 }), 24);
        k.c(0.25, 0.25, 0.02, 0, 0, 0.185, k.M([110, 170, 190], { roughness: 0.1 }), 24);
        k.s(0.05, 0.22, 0.12, 0.2, k.M([90, 150, 70]), 1.6, 0.6, 0.3);
      },
      lamp(k) {  // 樹枝燈
        const bark = k.M([96, 64, 38], { roughness: 0.95 });
        k.c(0.05, 0.08, 1.4, 0, 0, 0.7, bark, 10);
        k.c(0.24, 0.28, 0.06, 0, 0, 0.03, bark, 16);
        [[0.7, 0.9, 1], [-0.8, 1.05, -1], [0.5, 1.25, 1]].forEach(([a, z, sgn]) => {
          const br = k.c(0.02, 0.03, 0.42, sgn * 0.14, 0, z + 0.12, bark, 6);
          br.rotation.z = -sgn * a;
          k.s(0.07, sgn * 0.28, 0, z + 0.27, k.G([255, 200, 120], 1.8));
          k.s(0.06, sgn * 0.22, 0.05, z + 0.2, k.M([96, 150, 70]));
        });
        k.s(0.1, 0, 0, 1.45, k.G([255, 210, 130], 2));
      },
      plant(k) { // 蘑菇
        const stem = k.M([240, 230, 210]);
        const cap = k.M([200, 56, 44], { roughness: 0.5 });
        const dot = k.M([255, 250, 240]);
        [[0, 0, 0.5, 0.3], [0.28, 0.12, 0.3, 0.2], [-0.24, -0.1, 0.36, 0.22]].forEach(([x, y, h, r]) => {
          k.c(r * 0.32, r * 0.42, h, x, y, h / 2, stem, 12);
          k.s(r, x, y, h, cap, 1, 1, 0.6);
          for (let i = 0; i < 5; i++) {
            const a = i * 1.3;
            k.s(r * 0.13, x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6, h + r * 0.38, dot);
          }
        });
        k.c(0.5, 0.55, 0.06, 0, 0, 0.03, k.M([90, 130, 60], { roughness: 1 }), 20);
      },
      ball(k) {  // 毛線球
        const wool = k.M([120, 170, 90], { roughness: 1 });
        k.s(0.28, 0, 0, 0.28, wool);
        this.wraps(k, 0.28, 0.28, [k.M([150, 200, 110], { roughness: 1 }), k.M([96, 140, 70], { roughness: 1 })], 6);
        const tail = k.c(0.015, 0.015, 0.5, 0.35, 0, 0.02, wool, 6);
        tail.rotation.x = Math.PI / 2;
      },
      toybox(k) { // 樹墩箱
        const bark = k.M([100, 66, 38], { roughness: 0.95 });
        k.c(0.52, 0.58, 0.6, 0, 0, 0.3, bark, 20);
        const [cv, cg] = this.cv(256, 256);
        cg.fillStyle = 'rgb(214,170,110)'; cg.fillRect(0, 0, 256, 256);
        cg.strokeStyle = 'rgba(140,96,52,.7)'; cg.lineWidth = 3;
        for (let r = 12; r < 128; r += 14) { cg.beginPath(); cg.arc(128, 128, r, 0, 7); cg.stroke(); }
        const top = k.M([255, 255, 255], { map: this.tex(cv), roughness: 0.7 });
        k.c(0.53, 0.53, 0.06, 0, 0, 0.63, [bark, top, top], 20);
        k.s(0.08, 0.2, 0.15, 0.7, k.M([90, 140, 70]));
      },
      shelf(k) { // 樹枝架
        const bark = k.M([96, 64, 38], { roughness: 0.95 });
        const plank = k.M([170, 120, 72], { roughness: 0.7 });
        for (const x of [-0.48, 0.48]) for (const y of [-0.12, 0.12]) k.c(0.035, 0.045, 1.1, x, y, 0.55, bark, 8);
        [0.05, 0.52, 1.0].forEach(z => k.b(1.08, 0.34, 0.05, 0, 0, z, plank));
        const books = [k.M([150, 70, 50]), k.M([80, 110, 70]), k.M([200, 160, 80])];
        for (let i = 0; i < 4; i++) k.b(0.11, 0.24, 0.36, -0.32 + i * 0.15, 0, 0.26, books[i % 3]);
        k.c(0.08, 0.1, 0.14, 0.28, 0, 1.1, k.M([170, 100, 70]), 12);
        k.s(0.12, 0.28, 0, 1.25, k.M([90, 140, 70]));
        k.s(0.1, -0.25, 0, 0.62, k.M([150, 100, 60]), 1, 1, 1.2);   // 松果
      }
    },

    /* ---------- 櫻花和室 ---------- */
    sakura: {
      bed(k) {   // 蒲團
        const [cv, cg] = this.cv(256, 256);
        cg.fillStyle = 'rgb(246,236,232)'; cg.fillRect(0, 0, 256, 256);
        const rnd = this.rng(711);
        for (let i = 0; i < 26; i++) {
          const x = rnd() * 256, y = rnd() * 256;
          cg.fillStyle = 'rgba(236,140,170,.85)';
          for (let p = 0; p < 5; p++) { const a = p * 1.256; cg.beginPath(); cg.arc(x + Math.cos(a) * 6, y + Math.sin(a) * 6, 5, 0, 7); cg.fill(); }
        }
        const futon = k.M([255, 255, 255], { map: this.tex(cv), roughness: 0.95 });
        k.b(1.5, 1.0, 0.14, 0, 0, 0.07, k.M([240, 232, 220], { roughness: 1 }));
        k.b(1.1, 0.96, 0.08, 0.18, 0, 0.18, futon);
        k.b(0.32, 0.6, 0.12, -0.55, 0, 0.2, k.M([190, 210, 200], { roughness: 1 }));
      },
      bowl(k) {  // 漆器碗
        k.c(0.3, 0.2, 0.17, 0, 0, 0.085, k.M([40, 22, 20], { roughness: 0.25 }), 28);
        k.c(0.26, 0.26, 0.02, 0, 0, 0.175, k.M([180, 40, 36], { roughness: 0.25 }), 28);
        k.c(0.14, 0.16, 0.03, 0, 0, 0.015, k.M([40, 22, 20], { roughness: 0.25 }), 20);
        k.s(0.05, 0.04, 0, 0.19, k.M([250, 246, 236]), 1.2, 0.8, 0.6);
      },
      water(k) {
        k.c(0.28, 0.2, 0.18, 0, 0, 0.09, k.M([180, 40, 36], { roughness: 0.25 }), 28);
        k.c(0.24, 0.24, 0.02, 0, 0, 0.185, k.M([130, 170, 180], { roughness: 0.1 }), 28);
        k.s(0.035, 0.08, 0.06, 0.185, k.M([250, 170, 190]), 1, 1, 0.3);   // 漂著一片花瓣
      },
      lamp(k) {  // 和紙行燈
        const wood = k.M([70, 44, 28], { roughness: 0.5 });
        for (const x of [-0.18, 0.18]) for (const y of [-0.18, 0.18]) k.b(0.04, 0.04, 0.95, x, y, 0.475, wood);
        k.b(0.4, 0.4, 0.04, 0, 0, 0.3, wood);
        k.b(0.4, 0.4, 0.04, 0, 0, 0.94, wood);
        const [cv, cg] = this.cv(128, 192);
        cg.fillStyle = 'rgb(255,244,220)'; cg.fillRect(0, 0, 128, 192);
        cg.fillStyle = 'rgb(140,96,60)';
        for (let x = 0; x <= 128; x += 64) cg.fillRect(x - 2, 0, 4, 192);
        for (let y = 0; y <= 192; y += 48) cg.fillRect(0, y - 2, 128, 4);
        const t = this.tex(cv);
        const paper = k.M([255, 255, 255], { map: t, emissiveMap: t, emissive: new THREE.Color(1, 0.92, 0.75), emissiveIntensity: 1.3 });
        const box = k.b(0.32, 0.32, 0.6, 0, 0, 0.62, paper);
        box.castShadow = false;
      },
      plant(k) { // 盆景松
        k.b(0.62, 0.38, 0.12, 0, 0, 0.06, k.M([90, 110, 130], { roughness: 0.4 }));
        k.b(0.56, 0.32, 0.02, 0, 0, 0.12, k.M([110, 90, 60], { roughness: 1 }));
        const bark = k.M([90, 64, 46], { roughness: 0.9 });
        const t1 = k.c(0.04, 0.06, 0.4, -0.06, 0, 0.3, bark, 8); t1.rotation.z = 0.35;
        const t2 = k.c(0.03, 0.04, 0.34, 0.06, 0, 0.6, bark, 8); t2.rotation.z = -0.6;
        const t3 = k.c(0.02, 0.03, 0.3, -0.12, 0, 0.62, bark, 8); t3.rotation.z = 0.9;
        const pine = k.M([52, 92, 56], { roughness: 0.9 });
        [[0.2, 0.74, 0.2], [-0.24, 0.72, 0.16], [0.0, 0.88, 0.17], [-0.08, 0.5, 0.13]].forEach(([x, z, r]) =>
          k.s(r, x, 0, z, pine, 1.6, 1.1, 0.45));
        k.s(0.05, 0.22, 0.1, 0.14, k.M([140, 140, 130]));
      },
      ball(k) {  // 手鞠
        k.s(0.26, 0, 0, 0.26, k.M([200, 40, 50], { roughness: 0.6 }));
        this.wraps(k, 0.26, 0.26, [k.M([250, 210, 90]), k.M([250, 250, 245]), k.M([60, 90, 160]), k.M([120, 180, 120])], 8);
        k.c(0.012, 0.012, 0.25, 0, 0, 0.62, k.M([250, 210, 90]), 6);
        k.s(0.03, 0, 0, 0.52, k.M([250, 210, 90]));
      },
      toybox(k) { // 漆盒
        const black = k.M([30, 20, 20], { roughness: 0.25 });
        const red = k.M([170, 36, 34], { roughness: 0.3 });
        const gold = k.M([214, 176, 90], { roughness: 0.3, metalness: 0.8 });
        k.b(1.06, 0.76, 0.5, 0, 0, 0.25, black);
        k.b(1.1, 0.8, 0.1, 0, 0, 0.55, red);
        k.b(1.12, 0.06, 0.62, 0, 0, 0.3, gold);
        k.b(0.06, 0.82, 0.62, 0, 0, 0.3, gold);
        k.c(0.06, 0.06, 0.02, 0, -0.41, 0.4, gold, 16).rotation.x = Math.PI / 2;
      },
      shelf(k) { // 和式矮櫃
        const wood = k.M([110, 70, 40], { roughness: 0.5 });
        k.b(1.1, 0.4, 0.7, 0, 0, 0.35, wood);
        k.b(1.14, 0.44, 0.04, 0, 0, 0.72, k.M([70, 44, 28], { roughness: 0.5 }));
        const [cv, cg] = this.cv(128, 128);
        cg.fillStyle = 'rgb(246,238,220)'; cg.fillRect(0, 0, 128, 128);
        cg.fillStyle = 'rgb(110,76,48)';
        for (let x = 0; x <= 128; x += 32) cg.fillRect(x - 2, 0, 4, 128);
        for (let y = 0; y <= 128; y += 42) cg.fillRect(0, y - 2, 128, 4);
        const shoji = k.M([255, 255, 255], { map: this.tex(cv) });
        k.b(0.5, 0.02, 0.56, -0.26, -0.205, 0.36, shoji);
        k.b(0.5, 0.02, 0.56, 0.26, -0.21, 0.36, shoji);
        k.c(0.07, 0.09, 0.3, 0.32, 0, 0.89, k.M([60, 90, 130], { roughness: 0.3 }), 16);
        const br = k.c(0.01, 0.01, 0.3, 0.36, 0, 1.12, k.M([80, 50, 40]), 6); br.rotation.z = -0.3;
        k.s(0.05, 0.4, 0, 1.26, k.M([248, 180, 200])); k.s(0.04, 0.34, 0.03, 1.2, k.M([250, 200, 214]));
        k.b(0.3, 0.2, 0.08, -0.3, 0, 0.78, k.M([214, 176, 90], { roughness: 0.4 }));
      }
    },

    /* ---------- 海底 ---------- */
    ocean: {
      bed(k) {   // 半開的大貝殼
        const { T, g } = k;
        const [cv, cg] = this.cv(256, 256);
        const rg = cg.createRadialGradient(128, 128, 0, 128, 128, 128);
        rg.addColorStop(0, 'rgb(250,230,226)'); rg.addColorStop(1, 'rgb(240,170,170)');
        cg.fillStyle = rg; cg.fillRect(0, 0, 256, 256);
        cg.strokeStyle = 'rgba(200,120,120,.5)'; cg.lineWidth = 6;
        for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; cg.beginPath(); cg.moveTo(128, 128); cg.lineTo(128 + Math.cos(a) * 128, 128 + Math.sin(a) * 128); cg.stroke(); }
        const t = this.tex(cv);
        const inner = k.M([255, 255, 255], { map: t, roughness: 0.35, side: T.DoubleSide });
        const half = up => new T.SphereGeometry(0.8, 36, 12, 0, Math.PI * 2, up ? 0 : Math.PI / 2, Math.PI / 2);
        const low = new T.Mesh(half(false), inner);
        low.scale.set(1, 0.3, 0.9);
        low.position.y = 0.25;
        low.castShadow = low.receiveShadow = true;
        g.add(low);
        const hinge = new T.Group();
        hinge.position.set(0, 0.25, -0.7);
        hinge.rotation.x = -1.1;
        g.add(hinge);
        const lid = new T.Mesh(half(true), inner);
        lid.scale.set(1, 0.3, 0.9);
        lid.position.z = 0.7;
        lid.castShadow = true;
        hinge.add(lid);
        k.c(0.5, 0.55, 0.06, 0, 0, 0.2, k.M([250, 214, 220], { roughness: 1 }), 28);
        k.s(0.13, 0, 0.35, 0.3, k.M([250, 246, 240], { roughness: 0.15, metalness: 0.3 }));
      },
      bowl(k) {  // 貝殼碗
        const { T, g } = k;
        const sh = new T.Mesh(new T.SphereGeometry(0.32, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
          k.M([240, 190, 170], { roughness: 0.4, side: T.DoubleSide }));
        sh.scale.y = 0.55; sh.position.y = 0.18; sh.castShadow = true;
        g.add(sh);
        k.c(0.28, 0.28, 0.02, 0, 0, 0.16, k.M([170, 110, 70]), 24);
        k.s(0.05, 0.08, 0.05, 0.18, k.M([250, 140, 60]), 1.6, 0.8, 0.6);
      },
      water(k) {
        const { T, g } = k;
        const sh = new T.Mesh(new T.SphereGeometry(0.3, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
          k.M([220, 220, 240], { roughness: 0.3, side: T.DoubleSide }));
        sh.scale.y = 0.6; sh.position.y = 0.18; sh.castShadow = true;
        g.add(sh);
        k.c(0.27, 0.27, 0.02, 0, 0, 0.16, k.M([120, 200, 230], { roughness: 0.05 }), 24);
        k.s(0.03, -0.1, 0.05, 0.2, k.G([220, 250, 255], 1, { transparent: true, opacity: 0.7 }));
      },
      lamp(k) {  // 珊瑚燈
        const coral = k.M([240, 120, 100], { roughness: 0.6 });
        k.c(0.22, 0.28, 0.08, 0, 0, 0.04, k.M([150, 140, 120], { roughness: 1 }), 14);
        k.c(0.05, 0.07, 0.8, 0, 0, 0.44, coral, 10);
        [[0.5, 0.75, 0.3], [-0.6, 0.85, 0.34], [0.2, 1.05, 0.28], [-0.25, 1.15, 0.24]].forEach(([a, z, l], i) => {
          const br = k.c(0.025, 0.04, l, Math.sin(a) * l / 2, 0, z, coral, 8);
          br.rotation.z = -a;
          k.s(0.07, Math.sin(a) * l, 0, z + Math.cos(a) * l / 2, k.G(i % 2 ? [190, 240, 255] : [255, 230, 240], 2));
        });
        k.s(0.09, 0, 0, 0.9, k.G([200, 245, 255], 2.2));
      },
      plant(k) { // 海草(會搖)
        const { T, g } = k;
        k.s(0.28, 0, 0, 0.04, k.M([130, 124, 110], { roughness: 1 }), 1.2, 1, 0.45);
        const greens = [[50, 150, 90], [80, 180, 100], [40, 120, 80]];
        const fronds = [];
        for (let i = 0; i < 7; i++) {
          const a = i / 7 * Math.PI * 2, r = 0.12, h = 0.7 + (i % 3) * 0.2;
          const pts = [];
          for (let t = 0; t <= 6; t++) pts.push(new T.Vector3(Math.sin(t * 1.1 + i) * 0.06, t / 6 * h, 0));
          const f = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 20, 0.03, 6),
            k.M(greens[i % 3], { roughness: 0.6 }));
          f.position.set(Math.cos(a) * r, 0.05, Math.sin(a) * r);
          f.scale.z = 0.4;
          f.rotation.y = a;
          f.castShadow = true;
          g.add(f);
          fronds.push(f);
        }
        g.userData.tick = sec => fronds.forEach((f, i) => { f.rotation.z = Math.sin(sec * 1.3 + i) * 0.12; });
      },
      ball(k) {  // 海灘球
        const t = this.stripeTex([[230, 60, 60], [250, 250, 250], [250, 200, 60], [250, 250, 250], [60, 130, 220], [250, 250, 250]], true);
        k.s(0.28, 0, 0, 0.28, k.M([255, 255, 255], { map: t, roughness: 0.3 }));
        k.s(0.06, 0, 0, 0.555, k.M([250, 250, 250]), 1, 1, 0.3);
      },
      toybox(k) { // 寶箱
        const { T, g } = k;
        const wood = k.M([120, 74, 40], { roughness: 0.7 });
        const gold = k.M([226, 184, 80], { roughness: 0.3, metalness: 0.85 });
        k.b(1.06, 0.72, 0.46, 0, 0, 0.23, wood);
        const lid = new T.Mesh(new T.CylinderGeometry(0.36, 0.36, 1.06, 24, 1, false, 0, Math.PI), wood);
        lid.rotation.z = Math.PI / 2;
        lid.position.y = 0.46;
        lid.castShadow = true;
        g.add(lid);
        for (const x of [-0.4, 0.4]) {
          k.b(0.07, 0.74, 0.47, x, 0, 0.235, gold);
          const band = new T.Mesh(new T.CylinderGeometry(0.37, 0.37, 0.07, 24, 1, true, 0, Math.PI), gold);
          band.rotation.z = Math.PI / 2; band.position.set(x, 0.46, 0); g.add(band);
        }
        k.b(0.14, 0.04, 0.18, 0, -0.37, 0.42, gold);
        k.s(0.05, 0.3, -0.3, 0.5, k.G([255, 230, 140], 1.6));
      },
      shelf(k) { // 沉船木架
        const old = k.M([140, 122, 100], { roughness: 1 });
        const dark = k.M([100, 86, 70], { roughness: 1 });
        for (const x of [-0.48, 0.48]) k.b(0.07, 0.34, 1.08, x, 0, 0.54, dark);
        [0.04, 0.52, 1.0].forEach((z, i) => {
          const p = k.b(1.0, 0.32, 0.05, 0, 0, z, old);
          p.rotation.z = (i - 1) * 0.04;
        });
        k.c(0.05, 0.06, 0.26, -0.3, 0, 0.68, k.M([90, 170, 120], { roughness: 0.1, transparent: true, opacity: 0.75 }), 12);
        k.c(0.02, 0.025, 0.08, -0.3, 0, 0.85, k.M([150, 110, 70]), 8);
        k.s(0.08, 0.1, 0, 0.58, k.M([240, 180, 170]), 1.3, 1, 0.6);
        k.s(0.06, 0.32, 0, 1.07, k.M([250, 220, 200]), 1, 1, 0.8);
        k.s(0.1, -0.2, 0, 0.13, k.M([240, 130, 90]), 1.4, 1, 0.5);
        k.s(0.14, 0.25, 0, 0.16, k.M([220, 210, 180]), 1, 1, 0.7);
      }
    },

    /* ---------- 星空夜晚 ---------- */
    night: {
      bed(k) {   // 浮空月亮床
        const { T, g } = k;
        /* 月牙:外圈左半圓 + 往右偏的內圈,兩圈在上下兩點接起來 */
        const sh = new T.Shape();
        const a1 = 100 * Math.PI / 180, a2 = 260 * Math.PI / 180, cx = 0.5;
        const px = 0.8 * Math.cos(a1), py = 0.8 * Math.sin(a1);
        const R = Math.hypot(px - cx, py), b1 = Math.atan2(py, px - cx);
        sh.absarc(0, 0, 0.8, a1, a2, false);
        sh.absarc(cx, 0, R, -b1 + Math.PI * 2, b1, true);
        const geo = new T.ExtrudeGeometry(sh, { depth: 0.3, bevelEnabled: true, bevelThickness: 0.06,
          bevelSize: 0.05, bevelSegments: 3, curveSegments: 40 });
        const moon = new T.Mesh(geo, k.G([255, 236, 170], 0.7, { roughness: 0.6 }));
        moon.rotation.x = -Math.PI / 2;
        moon.castShadow = true;
        const float = new T.Group();
        float.add(moon);
        g.add(float);
        const pillow = new T.Mesh(new T.BoxGeometry(0.42, 0.1, 0.26), k.M([180, 190, 250], { roughness: 1 }));
        pillow.position.set(-0.62, 0.42, 0);
        pillow.rotation.y = Math.PI / 2;
        float.add(pillow);
        const [cv, cg] = this.cv(128, 128);
        const rg = cg.createRadialGradient(64, 64, 4, 64, 64, 64);
        rg.addColorStop(0, 'rgba(255,230,160,.8)'); rg.addColorStop(1, 'rgba(255,230,160,0)');
        cg.fillStyle = rg; cg.fillRect(0, 0, 128, 128);
        const glowPad = new T.Mesh(new T.CircleGeometry(0.95, 32),
          this.basic({ map: this.tex(cv), transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }));
        glowPad.rotation.x = -Math.PI / 2; glowPad.position.y = 0.008;
        g.add(glowPad);
        g.userData.tick = sec => { float.position.y = 0.16 + Math.sin(sec * 1.2) * 0.04; };
      },
      bowl(k) {
        const metal = k.M([150, 160, 190], { metalness: 0.8, roughness: 0.25 });
        k.c(0.32, 0.24, 0.15, 0, 0, 0.075, metal, 28);
        const { T, g } = k;
        const rim = new T.Mesh(new T.TorusGeometry(0.32, 0.015, 8, 48), k.G([90, 230, 255], 2.2, { toneMapped: false }));
        rim.rotation.x = Math.PI / 2; rim.position.y = 0.15; g.add(rim);
        k.c(0.27, 0.27, 0.02, 0, 0, 0.155, k.M([200, 150, 90]), 24);
        k.s(0.04, 0.06, 0.03, 0.16, k.G([255, 220, 120], 1.5));
      },
      water(k) {
        const metal = k.M([150, 160, 190], { metalness: 0.8, roughness: 0.25 });
        k.c(0.3, 0.24, 0.17, 0, 0, 0.085, metal, 28);
        k.c(0.25, 0.25, 0.02, 0, 0, 0.175, k.G([120, 200, 255], 1.3, { toneMapped: false }), 28);
        const { T, g } = k;
        const rim = new T.Mesh(new T.TorusGeometry(0.3, 0.015, 8, 48), k.G([170, 120, 255], 2, { toneMapped: false }));
        rim.rotation.x = Math.PI / 2; rim.position.y = 0.17; g.add(rim);
      },
      lamp(k) {  // 火箭燈
        const { T, g } = k;
        const white = k.M([236, 236, 246], { roughness: 0.4 });
        const red = k.M([220, 70, 70], { roughness: 0.4 });
        k.c(0.15, 0.17, 0.85, 0, 0, 0.6, white, 20);
        const nose = new T.Mesh(new T.ConeGeometry(0.15, 0.34, 20), red);
        nose.position.y = 1.2; nose.castShadow = true; g.add(nose);
        for (let i = 0; i < 3; i++) {
          const a = i / 3 * Math.PI * 2;
          const fin = k.b(0.03, 0.2, 0.3, Math.cos(a) * 0.19, Math.sin(a) * 0.19, 0.32, red);
          fin.rotation.y = a;
        }
        const win = new T.Mesh(new T.CircleGeometry(0.07, 20), k.G([120, 220, 255], 2.2, { toneMapped: false }));
        win.position.set(0, 0.85, 0.171); g.add(win);
        const ring = new T.Mesh(new T.TorusGeometry(0.075, 0.015, 8, 24), k.M([200, 200, 210], { metalness: 0.8, roughness: 0.3 }));
        ring.position.set(0, 0.85, 0.17); g.add(ring);
        const flame = new T.Mesh(new T.ConeGeometry(0.11, 0.3, 16), k.G([255, 170, 70], 2.5, { transparent: true, opacity: 0.85, toneMapped: false }));
        flame.rotation.x = Math.PI; flame.position.y = 0.17; g.add(flame);
        g.userData.tick = sec => { const s = 1 + Math.sin(sec * 12) * 0.1; flame.scale.set(s, 1 + Math.sin(sec * 9) * 0.15, s); };
      },
      plant(k) { // 發光水晶
        const { T, g } = k;
        k.s(0.3, 0, 0, 0.05, k.M([60, 60, 80], { roughness: 0.9 }), 1.2, 1, 0.4);
        const cols = [[170, 120, 255], [90, 230, 255], [255, 140, 220]];
        [[0, 0, 0.62, 0], [0.16, 0.06, 0.42, 0.35], [-0.14, -0.05, 0.48, -0.3], [0.05, -0.16, 0.34, -0.2], [-0.08, 0.15, 0.36, 0.25]].forEach(([x, y, h, tilt], i) => {
          const cr = new T.Mesh(new T.OctahedronGeometry(0.1, 0),
            k.G(cols[i % 3], 1.4, { transparent: true, opacity: 0.85, roughness: 0.1, flatShading: true, toneMapped: false }));
          cr.scale.set(0.9, h / 0.2, 0.9);
          cr.position.set(x, 0.08 + h / 2, -y);
          cr.rotation.z = tilt;
          g.add(cr);
        });
        g.userData.tick = sec => g.children.forEach((o, i) => {
          if (o.material && o.material.emissiveIntensity !== undefined && i > 0) o.material.emissiveIntensity = 1.1 + Math.sin(sec * 2 + i) * 0.4;
        });
      },
      ball(k) {  // 小行星
        const { T, g } = k;
        const rock = new T.Mesh(new T.DodecahedronGeometry(0.28, 1),
          k.M([130, 124, 140], { roughness: 0.95, flatShading: true }));
        rock.position.y = 0.28; rock.castShadow = true; g.add(rock);
        [[0.12, 0.38, 0.2], [-0.15, 0.3, 0.2], [0.05, 0.2, -0.22]].forEach(([x, z, y]) =>
          k.s(0.07, x, y, z, k.M([90, 86, 100], { roughness: 1 })));
        const ring = new T.Mesh(new T.RingGeometry(0.34, 0.37, 40),
          k.G([150, 130, 220], 0.8, { side: T.DoubleSide, transparent: true, opacity: 0.35, toneMapped: false }));
        ring.rotation.x = -Math.PI / 2 + 0.4; ring.position.y = 0.28; g.add(ring);
        g.userData.tick = sec => { rock.rotation.y = sec * 0.4; };
      },
      toybox(k) { // 太空貨櫃
        const metal = k.M([70, 78, 110], { metalness: 0.7, roughness: 0.35 });
        const neon = k.G([90, 230, 255], 2.4, { toneMapped: false });
        k.b(1.06, 0.76, 0.6, 0, 0, 0.3, metal);
        k.b(1.1, 0.8, 0.04, 0, 0, 0.62, k.M([50, 56, 84], { metalness: 0.7, roughness: 0.35 }));
        for (const z of [0.12, 0.48]) k.b(1.08, 0.78, 0.02, 0, 0, z, neon, { noCast: true });
        const t = this.stripeTex([[250, 200, 60], [30, 30, 40], [250, 200, 60], [30, 30, 40], [250, 200, 60], [30, 30, 40]], true);
        k.b(0.5, 0.02, 0.14, 0, -0.39, 0.3, k.M([255, 255, 255], { map: t }));
      },
      shelf(k) { // 全息書架
        const metal = k.M([60, 66, 96], { metalness: 0.7, roughness: 0.3 });
        for (const x of [-0.5, 0.5]) k.b(0.05, 0.3, 1.1, x, 0, 0.55, metal);
        const glowShelf = k.G([90, 230, 255], 1.8, { transparent: true, opacity: 0.8, toneMapped: false });
        [0.05, 0.52, 1.0].forEach(z => k.b(1.0, 0.3, 0.025, 0, 0, z, glowShelf, { noCast: true }));
        const cols = [[170, 120, 255], [90, 230, 255], [255, 140, 220], [120, 255, 180]];
        [[0.1, 0.07], [0.58, 0.54]].forEach(([z0]) => {
          for (let i = 0; i < 5; i++) {
            const h = 0.28 + (i % 3) * 0.05;
            k.b(0.1, 0.22, h, -0.34 + i * 0.17, 0, z0 + h / 2 + 0.02,
              k.G(cols[i % 4], 1, { transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false }), { noCast: true });
          }
        });
      }
    }
  },

  /* ================= 地毯(跟著風格換外型) ================= */
  rug(P, id, g) {
    this.rugTop(P, id, g);
    /* 底下墊一層深色、大一圈的底:地毯才有一點厚度,邊緣看得出來 */
    const top = g.children[0];
    if (!top) return;
    const back = new THREE.Mesh(top.geometry.clone(),
      this.std({ color: this.lin(60, 48, 40), roughness: 1 }));
    back.rotation.x = -Math.PI / 2;
    back.scale.set(1.04, 1.04, 1);
    back.position.y = 0.006;
    back.receiveShadow = true;
    g.add(back);
  },

  rugTop(P, id, g) {
    const T = THREE, kind = this.spec(id).rug;
    const lay = (geo, mat, y) => {
      const m = new T.Mesh(geo, mat);
      m.rotation.x = -Math.PI / 2;
      m.position.y = y || 0.012;
      m.receiveShadow = true;
      g.add(m);
      return m;
    };
    const flatTex = (w, h, draw) => { const [c, cg] = this.cv(w, h); draw(cg, w, h); return this.tex(c); };

    if (kind === 'magic') {
      const draw = (cg, W) => {
        cg.clearRect(0, 0, W, W);
        const c = W / 2;
        cg.fillStyle = 'rgba(20,18,60,.92)'; cg.beginPath(); cg.arc(c, c, c - 2, 0, 7); cg.fill();
        cg.strokeStyle = 'rgb(130,220,255)'; cg.lineWidth = 6;
        cg.shadowColor = 'rgb(130,220,255)'; cg.shadowBlur = 12;
        [0.96, 0.84, 0.5].forEach(r => { cg.beginPath(); cg.arc(c, c, c * r, 0, 7); cg.stroke(); });
        cg.strokeStyle = 'rgb(250,210,120)'; cg.lineWidth = 5; cg.shadowColor = 'rgb(250,210,120)';
        cg.beginPath();
        for (let k = 0; k <= 5; k++) {
          const a = -Math.PI / 2 + k * Math.PI * 4 / 5;
          cg.lineTo(c + Math.cos(a) * c * 0.82, c + Math.sin(a) * c * 0.82);
        }
        cg.stroke();
        cg.fillStyle = 'rgb(220,240,255)';
        for (let k = 0; k < 24; k++) {
          const a = k / 24 * Math.PI * 2;
          cg.beginPath(); cg.arc(c + Math.cos(a) * c * 0.9, c + Math.sin(a) * c * 0.9, 5, 0, 7); cg.fill();
        }
        cg.shadowBlur = 0;
      };
      const tex = flatTex(512, 512, draw);
      const mat = this.std({ map: tex, emissiveMap: tex, emissive: new T.Color(1, 1, 1), emissiveIntensity: 1.0,
        transparent: true, roughness: 0.9, toneMapped: false });
      const disc = lay(new T.CircleGeometry(1.35, 64), mat);
      g.userData.tick = sec => { disc.rotation.z = sec * 0.15; mat.emissiveIntensity = 0.8 + Math.sin(sec * 2) * 0.25; };
      return;
    }
    if (kind === 'starfish') {
      const s = new T.Shape();
      for (let k = 0; k <= 10; k++) {
        const a = Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 0.55 : 1.35;
        const x = Math.cos(a) * r, y = Math.sin(a) * r;
        if (k) s.lineTo(x, y); else s.moveTo(x, y);
      }
      const geo = this.fitUV(new T.ShapeGeometry(s));
      const tex = flatTex(256, 256, (cg, W) => {
        cg.fillStyle = 'rgb(240,130,80)'; cg.fillRect(0, 0, W, W);
        const rnd = this.rng(601);
        for (let k = 0; k < 260; k++) {
          cg.fillStyle = rnd() > 0.5 ? 'rgba(255,220,170,.8)' : 'rgba(200,90,60,.6)';
          cg.beginPath(); cg.arc(rnd() * W, rnd() * W, 2 + rnd() * 4, 0, 7); cg.fill();
        }
      });
      lay(geo, this.std({ map: tex, roughness: 0.95 }));
      return;
    }
    if (kind === 'bamboo') {
      const tex = flatTex(256, 256, (cg, W) => {
        for (let y = 0; y < W; y += 12) {
          cg.fillStyle = (y / 12) % 2 ? 'rgb(206,190,120)' : 'rgb(194,178,108)';
          cg.fillRect(0, y, W, 12);
          cg.fillStyle = 'rgba(120,100,50,.4)'; cg.fillRect(0, y + 10, W, 2);
        }
        cg.fillStyle = 'rgba(80,60,30,.6)';
        for (let x = 30; x < W; x += 60) cg.fillRect(x, 0, 3, W);
        cg.fillStyle = 'rgb(60,40,30)';
        cg.fillRect(0, 0, W, 10); cg.fillRect(0, W - 10, W, 10);
      });
      lay(new T.PlaneGeometry(2.2, 1.5), this.std({ map: tex, roughness: 0.9 }));
      return;
    }
    if (kind === 'leaf') {
      const s = new T.Shape();
      s.moveTo(0, -1.45);
      s.bezierCurveTo(1.1, -0.8, 1.1, 0.8, 0, 1.45);
      s.bezierCurveTo(-1.1, 0.8, -1.1, -0.8, 0, -1.45);
      const geo = this.fitUV(new T.ShapeGeometry(s, 24));
      const tex = flatTex(256, 256, (cg, W) => {
        cg.fillStyle = 'rgb(96,150,70)'; cg.fillRect(0, 0, W, W);
        const rnd = this.rng(611);
        for (let k = 0; k < 900; k++) {
          cg.fillStyle = rnd() > 0.5 ? 'rgba(130,180,90,.5)' : 'rgba(70,120,50,.5)';
          cg.fillRect(rnd() * W, rnd() * W, 3, 3);
        }
        cg.strokeStyle = 'rgb(200,224,150)'; cg.lineWidth = 6;
        cg.beginPath(); cg.moveTo(W / 2, 0); cg.lineTo(W / 2, W); cg.stroke();
        cg.lineWidth = 3;
        for (let k = 1; k < 7; k++) {
          const y = k * W / 7;
          cg.beginPath(); cg.moveTo(W / 2, y + 20); cg.lineTo(W * 0.15, y - 10);
          cg.moveTo(W / 2, y + 20); cg.lineTo(W * 0.85, y - 10); cg.stroke();
        }
      });
      lay(geo, this.std({ map: tex, roughness: 0.95 }));
      return;
    }
    // 原木:圓地毯
    const tex = flatTex(512, 512, (cg, W) => {
      const c = W / 2;
      const ring = (r, col) => { cg.fillStyle = col; cg.beginPath(); cg.arc(c, c, c * r, 0, 7); cg.fill(); };
      ring(1, 'rgb(150,90,70)'); ring(0.92, 'rgb(236,214,170)'); ring(0.86, 'rgb(90,140,110)');
      ring(0.62, 'rgb(236,214,170)'); ring(0.56, 'rgb(200,120,90)'); ring(0.3, 'rgb(236,214,170)');
      cg.fillStyle = 'rgb(236,214,170)';
      for (let k = 0; k < 16; k++) {
        const a = k / 16 * Math.PI * 2;
        cg.beginPath(); cg.arc(c + Math.cos(a) * c * 0.74, c + Math.sin(a) * c * 0.74, 14, 0, 7); cg.fill();
      }
    });
    lay(new T.CircleGeometry(1.35, 64), this.std({ map: tex, roughness: 0.95 }));
  }
};
