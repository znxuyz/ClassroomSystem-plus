/* ============================================
   守護神獸的特效(房間裡用程式畫,不做進 3D 模型)
   ────────────────────────────────────────────
   Meshy 做出來的特效是一圈不透明的硬塑膠,不會發光也不會動;
   這裡用 three.js 畫:半透明、疊加變亮、會轉、會閃,而且幾乎不佔檔案。

   一隻守護神獸的特效 = 幾種零件的組合,寫在 PetRoom.MODELS[key].fx:
     swirl   繞著身體轉的水流(彎彎的光帶,兩端變細;scroll:寫滿字的金色長卷)
     stars   身邊一閃一閃的四角星芒(金色、青色)
     gem     胸口寶石的光暈 + 一圈小金環(黏在胸口的骨頭上,走路會跟著晃)
     drops   往上飄、慢慢淡掉的小光點
     orbs    飄在身邊慢慢繞的水晶珠(fire:狐火;lantern:紅燈籠;at:固定在身體前面不繞;
             art:泡泡、雪花、羽毛…,畫法在 ART)
     circle  腳下慢慢轉的魔法陣
   換一隻守護神獸只要換顏色、換組合,不用寫新的程式。

   省電畫質時:不畫光點、星芒減半。
   點牠跳的時候(PetRoom._hop)整套亮一下。
============================================ */
const PetFx = {

  /* 畫在 canvas 上的貼圖,同一種只做一次 */
  _tex: {},
  tex(key, draw, w, h) {
    if (this._tex[key]) return this._tex[key];
    const c = document.createElement('canvas');
    c.width = w || 64; c.height = h || 64;
    draw(c.getContext('2d'), c.width, c.height);
    const t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding;
    return (this._tex[key] = t);
  },

  /* 四角星芒:中間亮、四個尖角細長 */
  starTex(rgb) {
    return this.tex('star' + rgb, (g, w) => {
      const c = w / 2;
      const glow = g.createRadialGradient(c, c, 0, c, c, c);
      glow.addColorStop(0, `rgba(${rgb},.9)`);
      glow.addColorStop(0.25, `rgba(${rgb},.25)`);
      glow.addColorStop(1, `rgba(${rgb},0)`);
      g.fillStyle = glow;
      g.fillRect(0, 0, w, w);
      g.fillStyle = `rgba(${rgb},1)`;
      g.beginPath();
      const r = c * 0.95, k = c * 0.12;
      g.moveTo(c, c - r);
      g.quadraticCurveTo(c + k, c - k, c + r, c);
      g.quadraticCurveTo(c + k, c + k, c, c + r);
      g.quadraticCurveTo(c - k, c + k, c - r, c);
      g.quadraticCurveTo(c - k, c - k, c, c - r);
      g.fill();
      g.fillStyle = '#fff';
      g.beginPath(); g.arc(c, c, c * 0.1, 0, Math.PI * 2); g.fill();
    }, 64, 64);
  },

  /* 圓形光暈 */
  dotTex(rgb) {
    return this.tex('dot' + rgb, (g, w) => {
      const c = w / 2, gr = g.createRadialGradient(c, c, 0, c, c, c);
      gr.addColorStop(0, 'rgba(255,255,255,1)');
      gr.addColorStop(0.3, `rgba(${rgb},.8)`);
      gr.addColorStop(1, `rgba(${rgb},0)`);
      g.fillStyle = gr;
      g.fillRect(0, 0, w, w);
    }, 64, 64);
  },

  /* 水晶珠:左上亮、右下深,邊緣一圈反光 */
  orbTex(rgb, dark) {
    return this.tex('orb' + rgb + dark, (g, w) => {
      const c = w / 2, R = c * 0.94;
      const ball = g.createRadialGradient(c * 0.75, c * 0.65, R * 0.05, c, c, R);
      ball.addColorStop(0, 'rgba(235,252,255,.95)');
      ball.addColorStop(0.35, `rgba(${rgb},.92)`);
      ball.addColorStop(0.85, `rgba(${dark},.95)`);
      ball.addColorStop(1, `rgba(${rgb},.9)`);
      g.fillStyle = ball;
      g.beginPath(); g.arc(c, c, R, 0, Math.PI * 2); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.7)';
      g.lineWidth = w * 0.025;
      g.beginPath(); g.arc(c, c, R * 0.84, 0.25, 1.35); g.stroke();
      g.fillStyle = 'rgba(255,255,255,.9)';
      g.beginPath(); g.ellipse(c * 0.68, c * 0.55, R * 0.2, R * 0.11, -0.6, 0, Math.PI * 2); g.fill();
    }, 128, 128);
  },

  /* 狐火:水滴形的火焰,尖端往上飄;一層一層往裡面變亮,邊緣是柔的 */
  fireTex(rgb, dark) {
    return this.tex('fire' + rgb + dark, (g, w) => {
      const c = w / 2, base = w * 0.66;
      const halo = g.createRadialGradient(c, base, 0, c, base, w * 0.34);
      halo.addColorStop(0, `rgba(${rgb},.6)`);
      halo.addColorStop(1, `rgba(${rgb},0)`);
      g.fillStyle = halo;
      g.fillRect(0, 0, w, w);
      const drop = (r, top, color) => {      // 圓底 + 往上收成一個微微歪的尖
        g.fillStyle = color;
        g.beginPath();
        g.moveTo(c - r, base);
        g.bezierCurveTo(c - r, base + r * 1.33, c + r, base + r * 1.33, c + r, base);
        g.bezierCurveTo(c + r, base - r * 0.9, c + r * 0.15, base - top * 0.5, c + r * 0.35, base - top);
        g.bezierCurveTo(c - r * 0.35, base - top * 0.65, c - r, base - r * 0.8, c - r, base);
        g.fill();
      };
      for (let k = 0; k < 14; k++) {
        const t = k / 13, r = w * (0.25 - t * 0.17);
        drop(r, r * (2.35 - t * 0.7), t < 0.45 ? `rgba(${dark},.16)` : t < 0.8 ? `rgba(${rgb},.32)` : 'rgba(240,253,255,.5)');
      }
    }, 128, 128);
  },

  /* 紅燈籠:金色上下蓋、直的骨架線、下面一條流蘇 */
  lanternTex(rgb, dark) {
    return this.tex('lantern' + rgb + dark, (g, w) => {
      const c = w / 2, y = w * 0.42, rx = w * 0.29, ry = w * 0.22;
      const halo = g.createRadialGradient(c, y, 0, c, y, w * 0.42);
      halo.addColorStop(0, `rgba(${rgb},.55)`);
      halo.addColorStop(1, `rgba(${rgb},0)`);
      g.fillStyle = halo;
      g.fillRect(0, 0, w, w);
      const body = g.createRadialGradient(c, y, 0, c, y, rx);
      body.addColorStop(0, 'rgba(255,205,120,1)');
      body.addColorStop(0.5, `rgba(${rgb},1)`);
      body.addColorStop(1, `rgba(${dark},1)`);
      g.fillStyle = body;
      g.beginPath(); g.ellipse(c, y, rx, ry, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = `rgba(${dark},.75)`;
      g.lineWidth = w * 0.012;
      [0.35, 0.72].forEach(k => { g.beginPath(); g.ellipse(c, y, rx * k, ry, 0, 0, Math.PI * 2); g.stroke(); });
      g.fillStyle = '#e0a83a';
      g.fillRect(c - w * 0.12, y - ry - w * 0.03, w * 0.24, w * 0.055);
      g.fillRect(c - w * 0.12, y + ry - w * 0.025, w * 0.24, w * 0.055);
      g.fillRect(c - w * 0.008, y - ry - w * 0.13, w * 0.016, w * 0.1);
      g.fillStyle = `rgba(${dark},1)`;
      g.fillRect(c - w * 0.03, y + ry + w * 0.03, w * 0.06, w * 0.24);
    }, 128, 128);
  },

  /* 金色長卷:寫著千字文開頭的字,上下金邊,尾端慢慢透明變青色。
     flip:左右反過來的一張,貼在另一面 —— 光帶兩面共用一張圖的話,有一面的字會是反的 */
  scrollTex(flip) {
    return this.tex('scroll' + (flip ? 'F' : ''), (g, w, h) => {
      if (flip) { g.translate(w, 0); g.scale(-1, 1); }
      const bg = g.createLinearGradient(0, 0, w, 0);
      bg.addColorStop(0, 'rgba(110,235,215,0)');
      bg.addColorStop(0.1, 'rgba(205,215,130,.85)');
      bg.addColorStop(0.25, 'rgba(240,200,105,.96)');
      bg.addColorStop(0.75, 'rgba(232,184,88,.96)');
      bg.addColorStop(0.9, 'rgba(205,215,130,.85)');
      bg.addColorStop(1, 'rgba(110,235,215,0)');
      g.fillStyle = bg;
      g.fillRect(0, 0, w, h);
      const line = g.createLinearGradient(0, 0, w, 0);
      [[0, 0], [0.12, 0.9], [0.88, 0.9], [1, 0]].forEach(([p, a]) => line.addColorStop(p, `rgba(140,88,25,${a})`));
      g.fillStyle = line;
      g.fillRect(0, h * 0.07, w, h * 0.05);
      g.fillRect(0, h * 0.88, w, h * 0.05);
      g.font = `700 ${Math.round(h * 0.56)}px "Noto Serif TC", serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      const t = '天地玄黃宇宙洪荒日月盈昃辰宿列張', n = t.length;
      for (let i = 0; i < n; i++) g.fillText(t[i], w * (0.08 + 0.84 * (i + 0.5) / n), h * 0.51);
    }, 1024, 64);
  },

  /* 飄在身邊的小東西(orbs 裡寫 art: '名字')。g 畫布、w 邊長、c 中心,rgb 主色、dark 深色 */
  ART: {
    bubble(g, w, c, rgb) {                 // 泡泡:中間透明、邊緣亮
      const R = c * 0.9, b = g.createRadialGradient(c, c, R * 0.55, c, c, R);
      b.addColorStop(0, `rgba(${rgb},.08)`); b.addColorStop(0.85, `rgba(${rgb},.55)`); b.addColorStop(1, 'rgba(255,255,255,.95)');
      g.fillStyle = b; g.beginPath(); g.arc(c, c, R, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,.95)';
      g.beginPath(); g.ellipse(c * 0.62, c * 0.55, R * 0.2, R * 0.12, -0.7, 0, 7); g.fill();
    },
    snow(g, w, c, rgb, dark) {             // 六角雪花
      [[`rgba(${dark},.9)`, 0.085], ['rgba(245,252,255,1)', 0.045]].forEach(([col, lw]) => {
        g.strokeStyle = col; g.lineWidth = w * lw; g.lineCap = 'round';
        for (let i = 0; i < 6; i++) {
          g.save(); g.translate(c, c); g.rotate(i * Math.PI / 3);
          g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -c * 0.85);
          [0.4, 0.62].forEach(k => { g.moveTo(-c * 0.2, -c * (k + 0.17)); g.lineTo(0, -c * k); g.lineTo(c * 0.2, -c * (k + 0.17)); });
          g.stroke(); g.restore();
        }
      });
    },
    feather(g, w, c, rgb, dark) {          // 一根羽毛
      const f = g.createLinearGradient(0, w * 0.05, 0, w * 0.9);
      f.addColorStop(0, `rgba(${dark},1)`); f.addColorStop(0.45, `rgba(${rgb},1)`); f.addColorStop(1, 'rgba(255,240,205,1)');
      g.translate(c, c); g.rotate(0.5); g.translate(-c, -c);
      g.fillStyle = f; g.beginPath(); g.moveTo(c, w * 0.04);
      g.bezierCurveTo(c + w * 0.24, w * 0.3, c + w * 0.17, w * 0.65, c, w * 0.8);
      g.bezierCurveTo(c - w * 0.17, w * 0.65, c - w * 0.24, w * 0.3, c, w * 0.04); g.fill();
      g.strokeStyle = 'rgba(255,250,230,.95)'; g.lineWidth = w * 0.02;
      g.beginPath(); g.moveTo(c, w * 0.12); g.lineTo(c, w * 0.96); g.stroke();
    },
    peacock(g, w, c, rgb, dark) {          // 一根孔雀尾羽:細長的羽枝 + 上面一顆藍紫色的圓斑
      const y = w * 0.33;
      g.translate(c, c); g.rotate(0.35); g.translate(-c, -c);
      g.lineCap = 'round';
      for (let i = 0; i < 26; i++) {
        const t = i / 25, py = w * (0.9 - t * 0.55), L = w * (0.1 + 0.2 * Math.sin(Math.PI * (0.15 + t * 0.75)));
        g.strokeStyle = i % 3 ? `rgba(${rgb},.95)` : 'rgba(226,178,72,.95)'; g.lineWidth = w * 0.018;
        [-1, 1].forEach(q => { g.beginPath(); g.moveTo(c, py); g.quadraticCurveTo(c + q * L * 0.6, py - w * 0.03, c + q * L, py - w * 0.13); g.stroke(); });
      }
      g.strokeStyle = 'rgba(250,225,150,1)'; g.lineWidth = w * 0.022;
      g.beginPath(); g.moveTo(c, w * 0.98); g.lineTo(c, y); g.stroke();
      [[0.25, 0.29, rgb], [0.2, 0.235, '226,178,72'], [0.155, 0.18, '70,215,215']].forEach(([a, b, col]) => {
        g.fillStyle = `rgba(${col},1)`; g.beginPath(); g.ellipse(c, y, w * a, w * b, 0, 0, 7); g.fill();
      });
      g.fillStyle = `rgba(${dark},1)`; g.beginPath();                 // 圓斑中間是愛心形,不是圓的瞳孔
      g.moveTo(c, y + w * 0.13); g.bezierCurveTo(c - w * 0.2, y, c - w * 0.08, y - w * 0.13, c, y - w * 0.04);
      g.bezierCurveTo(c + w * 0.08, y - w * 0.13, c + w * 0.2, y, c, y + w * 0.13); g.fill();
    },
    moon(g, w, c, rgb, dark) {             // 彎彎的月亮
      const h = g.createRadialGradient(c, c, 0, c, c, c);
      h.addColorStop(0, `rgba(${rgb},.55)`); h.addColorStop(1, `rgba(${rgb},0)`);
      g.fillStyle = h; g.fillRect(0, 0, w, w);
      const m = g.createLinearGradient(0, w * 0.2, w, w * 0.8);
      m.addColorStop(0, `rgba(${rgb},1)`); m.addColorStop(1, `rgba(${dark},1)`);
      g.fillStyle = m; g.beginPath();
      g.arc(c, c, c * 0.62, -1.9, 1.9, true); g.arc(c + c * 0.24, c, c * 0.6, 1.75, -1.75, false); g.fill();
      g.strokeStyle = 'rgba(255,250,225,.9)'; g.lineWidth = w * 0.02; g.stroke();
    },
    riddle(g, w, c, rgb, dark) {           // 謎語的問號
      const h = g.createRadialGradient(c, c, 0, c, c, c);
      h.addColorStop(0, `rgba(${rgb},.5)`); h.addColorStop(1, `rgba(${rgb},0)`);
      g.fillStyle = h; g.fillRect(0, 0, w, w);
      g.font = `900 ${Math.round(w * 0.74)}px "Noto Sans TC", Arial, sans-serif`;
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
      g.lineWidth = w * 0.11; g.strokeStyle = `rgba(${dark},1)`; g.strokeText('?', c, c * 1.04);
      g.fillStyle = `rgba(${rgb},1)`; g.fillText('?', c, c * 1.04);
    }
  },
  artTex(name, rgb, dark) {
    return this.tex(name + rgb + dark, (g, w) => this.ART[name](g, w, w / 2, rgb, dark), 128, 128);
  },

  /* 腳下的魔法陣:兩圈細線 + 一圈刻度 + 八角星 */
  circleTex(rgb) {
    return this.tex('circle' + rgb, (g, w) => {
      const c = w / 2, ring = (r, lw, a) => { g.lineWidth = lw; g.strokeStyle = `rgba(${rgb},${a})`; g.beginPath(); g.arc(c, c, c * r, 0, 7); g.stroke(); };
      const h = g.createRadialGradient(c, c, 0, c, c, c);
      h.addColorStop(0, `rgba(${rgb},.35)`); h.addColorStop(0.9, `rgba(${rgb},.18)`); h.addColorStop(1, `rgba(${rgb},0)`);
      g.fillStyle = h; g.fillRect(0, 0, w, w);
      ring(0.93, 7, 1); ring(0.77, 4, 0.95); ring(0.4, 4, 0.9);
      g.lineWidth = 4;
      for (let i = 0; i < 48; i++) {
        const a = i / 48 * Math.PI * 2, r = i % 4 ? 0.83 : 0.8, s = i % 4 ? 0.87 : 0.9;
        g.beginPath(); g.moveTo(c + Math.cos(a) * c * r, c + Math.sin(a) * c * r); g.lineTo(c + Math.cos(a) * c * s, c + Math.sin(a) * c * s); g.stroke();
      }
      g.lineWidth = 3;
      for (let n = 0; n < 2; n++) {
        g.beginPath();
        for (let i = 0; i <= 4; i++) { const a = (i / 4 + n / 8) * Math.PI * 2; g.lineTo(c + Math.cos(a) * c * 0.76, c + Math.sin(a) * c * 0.76); }
        g.stroke();
      }
    }, 512, 512);
  },

  /* 水流的貼圖:橫的(沿著光帶)幾條亮紋,上下兩邊淡掉 */
  streakTex(rgb) {
    return this.tex('streak' + rgb, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      for (let i = 0; i < 9; i++) {
        const y = h * (0.15 + 0.7 * ((i * 37) % 9) / 9);
        const a = 0.25 + ((i * 53) % 7) / 10;
        g.strokeStyle = i % 3 === 0 ? `rgba(255,255,255,${a})` : `rgba(${rgb},${a})`;
        g.lineWidth = 2 + (i % 3) * 2;
        g.beginPath();
        for (let x = 0; x <= w; x += 8) {
          const yy = y + Math.sin(x / w * Math.PI * 4 + i) * h * 0.06;
          x ? g.lineTo(x, yy) : g.moveTo(x, yy);
        }
        g.stroke();
      }
      // 上下兩邊淡掉
      const fade = g.createLinearGradient(0, 0, 0, h);
      fade.addColorStop(0, 'rgba(0,0,0,1)');
      fade.addColorStop(0.35, 'rgba(0,0,0,0)');
      fade.addColorStop(0.65, 'rgba(0,0,0,0)');
      fade.addColorStop(1, 'rgba(0,0,0,1)');
      g.globalCompositeOperation = 'destination-out';
      g.fillStyle = fade;
      g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = 'source-over';
    }, 256, 64);
  },

  /* normal=true:一般疊色(淺色房間裡才看得出藍色,疊加會整片變白) */
  glowMat(map, opacity, normal) {
    return new THREE.MeshBasicMaterial({
      map, transparent: true, opacity: opacity === undefined ? 1 : opacity,
      depthWrite: false, blending: normal ? THREE.NormalBlending : THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false
    });
  },
  spriteMat(map, opacity) {
    return new THREE.SpriteMaterial({
      map, transparent: true, opacity: opacity === undefined ? 1 : opacity,
      depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false
    });
  },

  /* 一條彎彎的光帶:沿著半徑 R 的圓,從 a0 到 a1,寬度兩端變細 */
  ribbon(R, a0, a1, W, wobble) {
    const N = 48, pos = [], uv = [], idx = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N, a = a0 + (a1 - a0) * t;
      const w = W * Math.pow(Math.sin(Math.PI * t), 0.7);
      const r = R * (1 + Math.sin(t * Math.PI * 3) * (wobble || 0));
      const x = Math.cos(a) * r, z = Math.sin(a) * r, y = Math.sin(t * Math.PI * 2) * W * 0.4;
      pos.push(x, y - w / 2, z, x, y + w / 2, z);
      uv.push(t, 0, t, 1);
      if (i < N) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    return geo;
  },

  /* 不要讓特效擋住點擊(點到光帶也該算點到後面的東西) */
  noPick(o) { o.raycast = () => {}; return o; },

  /* ---------- 組一整套 ----------
     root:跟著守護獸位置與面向的那個 group(PetRoom.petModel)
     h:守護獸在房間裡的高度(公尺)
     anchor:胸口那根骨頭(可以沒有) */
  build(spec, root, h, anchor) {
    const T = THREE, parts = [], fx = new T.Group();
    fx.name = 'petFx';
    root.add(fx);

    (spec.swirl || []).forEach(s => {
      const m = this.noPick(new T.Mesh(
        this.ribbon(h * s.r, s.from, s.to, h * s.w, s.wobble),
        this.glowMat(s.scroll ? this.scrollTex() : this.streakTex(s.color), s.opacity, true)));
      let back = null;
      if (s.scroll) {                     // 內外兩面各貼一張,字都是正的
        m.material.side = T.BackSide;
        back = this.noPick(new T.Mesh(m.geometry, this.glowMat(this.scrollTex(true), s.opacity, true)));
        back.material.side = T.FrontSide;
        m.add(back);
      }
      const pivot = new T.Group();
      pivot.position.y = h * s.y;
      pivot.rotation.set(s.tiltX || 0, 0, s.tiltZ || 0);
      pivot.add(m);
      fx.add(pivot);
      parts.push((sec, k) => {
        m.rotation.y = sec * s.speed;
        m.material.opacity = s.opacity * k * (0.85 + Math.sin(sec * 2 + s.from) * 0.15);
        if (back) back.material.opacity = m.material.opacity;
      });
    });

    const cr = spec.circle;
    if (cr) {
      const m = this.noPick(new T.Mesh(new T.PlaneGeometry(2, 2), this.glowMat(this.circleTex(cr.color), 0.9, true)));
      m.scale.setScalar(h * cr.r);
      m.rotation.order = 'YXZ';
      m.position.y = 0.015;                // 貼著地板,高一點點才不會閃
      m.rotation.x = -Math.PI / 2;
      fx.add(m);
      parts.push((sec, k) => {
        m.rotation.y = sec * cr.speed;
        m.material.opacity = Math.min(1, (0.7 + 0.15 * Math.sin(sec * 1.8)) * k);
      });
    }

    const st = spec.stars;
    if (st) {
      const list = [];
      for (let i = 0; i < st.n; i++) {
        const rgb = st.colors[i % st.colors.length];
        const sp = this.noPick(new T.Sprite(this.spriteMat(this.starTex(rgb))));
        const o = {
          sp, a: i / st.n * Math.PI * 2 + (i % 3) * 0.4,
          r: h * (st.r[0] + ((i * 37) % 10) / 10 * (st.r[1] - st.r[0])),
          y: h * (st.y[0] + ((i * 53) % 10) / 10 * (st.y[1] - st.y[0])),
          s: h * (st.size[0] + ((i * 29) % 10) / 10 * (st.size[1] - st.size[0])),
          ph: i * 1.7, low: i % 2 === 1
        };
        fx.add(sp);
        list.push(o);
      }
      parts.push((sec, k, low) => list.forEach(o => {
        o.sp.visible = !(low && o.low);
        const a = o.a + sec * st.speed;
        o.sp.position.set(Math.cos(a) * o.r, o.y + Math.sin(sec * 1.3 + o.ph) * h * 0.03, Math.sin(a) * o.r);
        const tw = 0.55 + 0.45 * Math.pow(Math.max(0, Math.sin(sec * 2.2 + o.ph)), 2);
        o.sp.scale.setScalar(o.s * tw * (0.8 + 0.2 * k));
        o.sp.material.opacity = tw * k;
      }));
    }

    const gm = spec.gem;
    if (gm) {
      /* 胸口的光:黏在胸口骨頭上(走路會跟著上下晃),沒有骨頭就放在固定位置 */
      const holder = new T.Group();
      holder.userData.petFx = true;
      const glow = this.noPick(new T.Sprite(this.spriteMat(this.dotTex(gm.color), 0.9)));
      const ring = this.noPick(new T.Mesh(new T.TorusGeometry(1, 0.035, 6, 48),
        this.glowMat(null, 0.8)));
      ring.material.color = new T.Color(`rgb(${gm.ring})`);
      holder.add(glow, ring);
      if (anchor) {
        anchor.add(holder);
        // 骨頭的座標系縮放很怪(Meshy 的骨架單位是公分):把世界上的位置與大小換算進去
        anchor.updateMatrixWorld(true);
        const want = new T.Vector3(0, h * gm.y, h * gm.z);
        root.localToWorld(want);
        holder.position.copy(anchor.worldToLocal(want));
        const ws = new T.Vector3();
        anchor.getWorldScale(ws);
        holder.scale.setScalar(1 / (ws.x || 1));
        // 骨頭可能是轉過的:把 holder 的方向轉回和 root 一樣
        const q = new T.Quaternion(), qr = new T.Quaternion();
        anchor.getWorldQuaternion(q);
        root.getWorldQuaternion(qr);
        holder.quaternion.copy(q.invert().multiply(qr));
      } else {
        holder.position.set(0, h * gm.y, h * gm.z);
        fx.add(holder);
      }
      parts.push((sec, k) => {
        const p = 0.8 + 0.2 * Math.sin(sec * 3);
        glow.scale.setScalar(h * gm.size * p * (0.8 + 0.4 * k));
        glow.material.opacity = 0.9 * k;
        ring.scale.setScalar(h * gm.size * 0.55);
        ring.rotation.set(1.2, sec * 1.6, 0.3);
        ring.material.opacity = 0.75 * k;
      });
      fx.userData.gem = holder;
    }

    const ob = spec.orbs;
    if (ob) {
      /* 一般疊色才像實心的珠子(疊加在淺色房間裡會變白) */
      const list = ob.list.map((o, i) => {
        const sp = this.noPick(new T.Sprite(new T.SpriteMaterial({
          map: o.art ? this.artTex(o.art, ob.color, ob.dark) : o.lantern ? this.lanternTex(ob.color, ob.dark) : o.fire ? this.fireTex(ob.color, ob.dark) : this.orbTex(ob.color, ob.dark), transparent: true, depthWrite: false, toneMapped: false })));
        sp.scale.setScalar(h * o.size);
        fx.add(sp);
        return { sp, o, a: i / ob.list.length * Math.PI * 2 };
      });
      parts.push((sec, k, low) => list.forEach(({ sp, o, a }, i) => {
        sp.visible = !(low && i % 2 === 1);
        sp.scale.setScalar(h * o.size * (0.9 + 0.1 * k));
        if (o.fire) {                     // 火苗一晃一晃、一高一矮
          sp.material.rotation = Math.sin(sec * 3.1 + i * 2) * 0.14;
          sp.scale.y *= 1 + 0.1 * Math.sin(sec * 7 + i * 3);
        }
        if (o.art) sp.material.rotation = Math.sin(sec * 0.9 + i * 2) * 0.22;
        if (o.at) {                       // 固定在身體前面的(九尾狐胸前的狐火)
          sp.position.set(h * o.at[0], h * (o.at[1] + Math.sin(sec * 1.8) * 0.015), h * o.at[2]);
          return;
        }
        const t = a + sec * ob.speed;
        sp.position.set(Math.cos(t) * h * o.r, h * (o.y + Math.sin(sec * 1.1 + i * 2) * 0.04), Math.sin(t) * h * o.r);
      }));
    }

    const dr = spec.drops;
    if (dr) {
      const n = dr.n, geo = new T.BufferGeometry(), pos = new Float32Array(n * 3), seed = [];
      for (let i = 0; i < n; i++) seed.push({ a: i * 2.39996, r: h * (dr.r[0] + ((i * 37) % 10) / 10 * (dr.r[1] - dr.r[0])), t: i / n });
      geo.setAttribute('position', new T.BufferAttribute(pos, 3));
      const pts = this.noPick(new T.Points(geo, new T.PointsMaterial({
        map: this.dotTex(dr.color), size: h * dr.size, transparent: true, depthWrite: false,
        blending: T.AdditiveBlending, toneMapped: false, opacity: 0.8
      })));
      fx.add(pts);
      parts.push((sec, k, low) => {
        pts.visible = !low;
        if (low) return;
        seed.forEach((s, i) => {
          const t = (s.t + sec * dr.speed) % 1;
          pos[i * 3] = Math.cos(s.a + t * 2) * s.r;
          pos[i * 3 + 1] = h * (0.05 + t * 1.1);
          pos[i * 3 + 2] = Math.sin(s.a + t * 2) * s.r;
        });
        geo.attributes.position.needsUpdate = true;
        pts.material.opacity = 0.8 * k;
      });
    }

    return {
      group: fx,
      /* k:亮度(平常 1,跳起來時亮一下);low:省電畫質 */
      tick(sec, k, low) { parts.forEach(f => f(sec, k, low)); },
      dispose() {
        const kill = o => {
          if (o.geometry) o.geometry.dispose();
          if (o.material) o.material.dispose();       // 貼圖共用(PetFx._tex),不在這裡丟
        };
        fx.traverse(kill);
        if (fx.userData.gem) { fx.userData.gem.traverse(kill); fx.userData.gem.removeFromParent(); }
        fx.removeFromParent();
      }
    };
  }
};

/* 每一種守護神獸的特效組合 */
PetFx.PRESETS = {
  /* 台灣黑熊・守護神獸:原圖是一圈藍色水流 + 金色、青色星芒 + 胸口發光的寶石 */
  waterGuardian: {
    swirl: [
      { r: 0.62, y: 0.52, w: 0.22, from: 0, to: 4.4, speed: 1.1, tiltX: 0.35, tiltZ: -0.2, color: '90,200,255', opacity: 0.95, wobble: 0.06 },
      { r: 0.72, y: 0.36, w: 0.14, from: 2.2, to: 5.6, speed: -0.8, tiltX: -0.25, tiltZ: 0.3, color: '120,230,255', opacity: 0.7, wobble: 0.08 },
      { r: 0.55, y: 0.78, w: 0.1, from: 4, to: 6.8, speed: 1.6, tiltX: 0.15, tiltZ: 0.4, color: '180,240,255', opacity: 0.6, wobble: 0.05 }
    ],
    stars: { n: 10, colors: ['255,214,90', '255,214,90', '110,240,220'], r: [0.5, 0.85], y: [0.15, 1.05], size: [0.08, 0.17], speed: 0.35 },
    gem: { color: '255,200,80', ring: '255,214,120', y: 0.4, z: 0.2, size: 0.22 },
    drops: { n: 26, color: '120,220,255', r: [0.3, 0.7], size: 0.05, speed: 0.18 }
  },
  /* 石虎・守護神獸:原圖是綠色的火焰繞身 + 綠寶石;寶石模型身上本來就有,這裡不另外畫 */
  forestGuardian: {
    swirl: [
      { r: 0.7, y: 0.35, w: 0.2, from: 0, to: 4.2, speed: 1.0, tiltX: 0.3, tiltZ: -0.25, color: '60,220,120', opacity: 0.9, wobble: 0.08 },
      { r: 0.8, y: 0.55, w: 0.12, from: 2.6, to: 6, speed: -0.75, tiltX: -0.2, tiltZ: 0.3, color: '120,255,170', opacity: 0.65, wobble: 0.1 }
    ],
    stars: { n: 8, colors: ['140,255,190', '140,255,190', '255,220,110'], r: [0.55, 0.9], y: [0.1, 0.95], size: [0.07, 0.15], speed: 0.3 },
    drops: { n: 22, color: '110,240,150', r: [0.3, 0.75], size: 0.05, speed: 0.22 }
  },
  /* 櫻花鉤吻鮭・守護神獸:原圖是一圈藍色水流 + 粉紅櫻花 + 金色星芒。
     魚是橫的(h 只有 0.5、身體比高長很多),半徑要比較大才不會穿過身體 */
  sakuraGuardian: {
    swirl: [
      { r: 1.35, y: 0.5, w: 0.34, from: 0, to: 4.4, speed: 0.9, tiltX: 0.3, tiltZ: -0.15, color: '90,200,255', opacity: 0.85, wobble: 0.1 },
      { r: 1.5, y: 0.3, w: 0.22, from: 2.4, to: 5.8, speed: -0.7, tiltX: -0.25, tiltZ: 0.25, color: '255,140,200', opacity: 0.7, wobble: 0.12 }
    ],
    stars: { n: 8, colors: ['255,214,90', '255,214,90', '255,190,230'], r: [1.0, 1.6], y: [-0.2, 1.3], size: [0.12, 0.25], speed: 0.3 },
    drops: { n: 22, color: '255,150,210', r: [0.6, 1.3], size: 0.09, speed: 0.15 }
  },
  /* 帝雉・守護神獸:原圖是紫色閃電 + 紫色星星 + 腳邊一圈金色的風 */
  thunderGuardian: {
    swirl: [
      { r: 0.75, y: 0.55, w: 0.16, from: 0, to: 4.6, speed: 1.3, tiltX: 0.35, tiltZ: -0.2, color: '190,120,255', opacity: 0.85, wobble: 0.12 },
      { r: 0.8, y: 0.08, w: 0.14, from: 1.5, to: 5.5, speed: -0.6, tiltX: 0.05, tiltZ: 0.05, color: '255,200,140', opacity: 0.6, wobble: 0.05 }
    ],
    stars: { n: 10, colors: ['200,140,255', '200,140,255', '255,255,255'], r: [0.55, 0.95], y: [0.2, 1.1], size: [0.08, 0.16], speed: 0.4 },
    drops: { n: 18, color: '200,150,255', r: [0.3, 0.8], size: 0.05, speed: 0.2 }
  },
  /* 台灣藍鵲・守護神獸:原圖是藍紫色的風 + 橘色星芒 + 胸口一團光 */
  starGuardian: {
    swirl: [
      { r: 0.8, y: 0.5, w: 0.18, from: 0, to: 4.4, speed: 1.2, tiltX: 0.3, tiltZ: -0.25, color: '120,140,255', opacity: 0.85, wobble: 0.1 },
      { r: 0.9, y: 0.2, w: 0.14, from: 2.5, to: 5.9, speed: -0.8, tiltX: -0.2, tiltZ: 0.3, color: '255,150,200', opacity: 0.6, wobble: 0.1 }
    ],
    stars: { n: 10, colors: ['255,170,90', '255,170,90', '170,150,255'], r: [0.6, 1.0], y: [0.1, 1.1], size: [0.09, 0.18], speed: 0.35 },
    drops: { n: 18, color: '150,160,255', r: [0.3, 0.8], size: 0.05, speed: 0.2 }
  },
  /* 山羌・守護神獸:原圖是金黃色的光從角和身上冒出來 + 綠色的葉子、藤蔓 */
  leafGuardian: {
    swirl: [
      { r: 0.75, y: 0.3, w: 0.18, from: 0, to: 4.4, speed: 0.9, tiltX: 0.25, tiltZ: -0.2, color: '150,230,90', opacity: 0.8, wobble: 0.1 },
      { r: 0.85, y: 0.7, w: 0.14, from: 2.4, to: 5.8, speed: -0.7, tiltX: -0.2, tiltZ: 0.25, color: '255,210,90', opacity: 0.65, wobble: 0.08 }
    ],
    stars: { n: 9, colors: ['255,220,110', '255,220,110', '170,240,120'], r: [0.55, 0.95], y: [0.2, 1.2], size: [0.08, 0.16], speed: 0.35 },
    drops: { n: 20, color: '255,215,100', r: [0.3, 0.8], size: 0.05, speed: 0.2 }
  },
  /* 台灣獼猴・守護神獸:原圖是粉紅色的風 + 金色符紙 + 腳下青色的電光 + 額頭一顆發光的珠子 */
  scrollGuardian: {
    swirl: [
      { r: 0.7, y: 0.55, w: 0.18, from: 0, to: 4.4, speed: 1.0, tiltX: 0.3, tiltZ: -0.2, color: '255,150,200', opacity: 0.8, wobble: 0.1 },
      { r: 0.75, y: 0.08, w: 0.12, from: 2, to: 5.6, speed: -1.2, tiltX: 0.05, tiltZ: 0.05, color: '110,230,255', opacity: 0.7, wobble: 0.06 }
    ],
    stars: { n: 9, colors: ['255,215,130', '255,215,130', '255,170,220'], r: [0.5, 0.9], y: [0.2, 1.15], size: [0.08, 0.16], speed: 0.35 },
    drops: { n: 18, color: '255,200,140', r: [0.3, 0.75], size: 0.05, speed: 0.2 }
  },
  /* 穿山甲・守護神獸:金色鱗甲 + 青色寶石;用金色的沙塵和青色的光點 */
  earthGuardian: {
    swirl: [
      { r: 1.25, y: 0.25, w: 0.24, from: 0, to: 4.2, speed: 0.9, tiltX: 0.15, tiltZ: -0.1, color: '255,190,90', opacity: 0.75, wobble: 0.08 },
      { r: 1.4, y: 0.6, w: 0.16, from: 2.6, to: 5.8, speed: -0.7, tiltX: -0.2, tiltZ: 0.2, color: '120,230,240', opacity: 0.6, wobble: 0.1 }
    ],
    stars: { n: 8, colors: ['255,214,110', '255,214,110', '120,240,240'], r: [0.9, 1.5], y: [0.1, 1.3], size: [0.12, 0.24], speed: 0.3 },
    drops: { n: 18, color: '255,200,110', r: [0.5, 1.2], size: 0.08, speed: 0.15 }
  },
  /* 台灣雲豹・守護神獸:原圖是冰藍色的晶體 + 藍白色電光;身體長,圈要比石虎大一點 */
  iceGuardian: {
    swirl: [
      { r: 0.9, y: 0.35, w: 0.18, from: 0, to: 4.4, speed: 1.2, tiltX: 0.3, tiltZ: -0.2, color: '90,190,255', opacity: 0.85, wobble: 0.12 },
      { r: 1.0, y: 0.65, w: 0.12, from: 2.4, to: 5.8, speed: -0.9, tiltX: -0.2, tiltZ: 0.3, color: '200,240,255', opacity: 0.65, wobble: 0.1 }
    ],
    stars: { n: 10, colors: ['150,220,255', '150,220,255', '255,255,255'], r: [0.65, 1.1], y: [0.1, 1.05], size: [0.08, 0.16], speed: 0.4 },
    drops: { n: 22, color: '140,210,255', r: [0.4, 0.95], size: 0.05, speed: 0.2 }
  },
  /* 台灣長鬃山羊・守護神獸:原圖是青色電光 + 金色光芒 + 紫色岩石碎晶 */
  cliffGuardian: {
    swirl: [
      { r: 0.8, y: 0.2, w: 0.16, from: 0, to: 4.4, speed: 1.2, tiltX: 0.2, tiltZ: -0.15, color: '80,220,240', opacity: 0.85, wobble: 0.12 },
      { r: 0.9, y: 0.42, w: 0.12, from: 2.4, to: 5.8, speed: -0.8, tiltX: -0.12, tiltZ: 0.15, color: '255,210,100', opacity: 0.65, wobble: 0.08 }
    ],
    stars: { n: 10, colors: ['255,220,110', '120,235,245', '185,140,255'], r: [0.6, 1.0], y: [0.1, 1.2], size: [0.08, 0.16], speed: 0.35 },
    drops: { n: 20, color: '180,140,255', r: [0.35, 0.85], size: 0.05, speed: 0.2 }
  },
  /* 麒麟・守護神獸:原圖是橘金色的火焰繞身 + 金色星芒 */
  fireGuardian: {
    swirl: [
      { r: 0.8, y: 0.12, w: 0.2, from: 0, to: 4.4, speed: 1.2, tiltX: 0.12, tiltZ: -0.12, color: '255,130,50', opacity: 0.9, wobble: 0.14 },
      { r: 0.9, y: 0.38, w: 0.14, from: 2.4, to: 5.8, speed: -0.9, tiltX: -0.12, tiltZ: 0.18, color: '255,200,90', opacity: 0.75, wobble: 0.12 },
      { r: 0.75, y: 0.24, w: 0.09, from: 4, to: 6.8, speed: 1.6, tiltX: 0.1, tiltZ: 0.12, color: '255,90,60', opacity: 0.65, wobble: 0.1 }
    ],
    stars: { n: 10, colors: ['255,220,110', '255,220,110', '255,160,80'], r: [0.6, 1.0], y: [0.1, 1.25], size: [0.08, 0.17], speed: 0.35 },
    drops: { n: 24, color: '255,170,80', r: [0.35, 0.85], size: 0.055, speed: 0.28 }
  },
  /* 年獸・守護神獸:原圖是一盞紅燈籠 + 金色的光帶和星星 */
  festivalGuardian: {
    swirl: [
      { r: 0.85, y: 0.3, w: 0.17, from: 0, to: 4.4, speed: 1.0, tiltX: 0.18, tiltZ: -0.16, color: '255,190,60', opacity: 0.85, wobble: 0.1 },
      { r: 0.95, y: 0.18, w: 0.13, from: 2.4, to: 5.8, speed: -0.8, tiltX: -0.1, tiltZ: 0.12, color: '255,70,50', opacity: 0.75, wobble: 0.1 }
    ],
    orbs: { color: '255,80,50', dark: '190,25,25', speed: 0.3, list: [
      { r: 0.95, y: 0.95, size: 0.42, lantern: true }, { r: 1.0, y: 0.75, size: 0.3, lantern: true }] },
    stars: { n: 11, colors: ['255,214,80', '255,214,80', '255,140,80'], r: [0.65, 1.1], y: [0.1, 1.2], size: [0.08, 0.17], speed: 0.35 },
    drops: { n: 24, color: '255,170,60', r: [0.4, 0.95], size: 0.055, speed: 0.3 }
  },
  /* 玄武・守護神獸:原圖是腳下一大片藍綠色的浪 + 白色十字星芒。身體長、矮,半徑大一點 */
  tideGuardian: {
    swirl: [
      { r: 1.05, y: 0.08, w: 0.3, from: 0, to: 4.6, speed: 0.8, tiltX: 0.05, tiltZ: -0.05, color: '40,190,220', opacity: 0.9, wobble: 0.12 },
      { r: 1.2, y: 0.22, w: 0.2, from: 2.2, to: 5.8, speed: -0.6, tiltX: -0.08, tiltZ: 0.1, color: '50,120,240', opacity: 0.75, wobble: 0.12 }
    ],
    orbs: { color: '70,200,230', dark: '25,90,170', speed: 0.4, list: [
      { r: 1.1, y: 0.7, size: 0.12 }, { r: 1.2, y: 0.4, size: 0.08 }, { r: 1.05, y: 0.95, size: 0.07 }] },
    stars: { n: 11, colors: ['200,245,255', '200,245,255', '255,205,110'], r: [0.8, 1.3], y: [0.1, 1.2], size: [0.09, 0.19], speed: 0.25 },
    drops: { n: 24, color: '90,215,240', r: [0.5, 1.1], size: 0.055, speed: 0.22 }
  },
  /* 白虎・守護神獸:原圖是冰藍色、銀白色的風 */
  galeGuardian: {
    swirl: [
      { r: 0.95, y: 0.32, w: 0.18, from: 0, to: 4.4, speed: 1.4, tiltX: 0.18, tiltZ: -0.16, color: '90,220,250', opacity: 0.85, wobble: 0.1 },
      { r: 1.05, y: 0.16, w: 0.14, from: 2.4, to: 5.8, speed: -1.1, tiltX: -0.08, tiltZ: 0.12, color: '150,170,210', opacity: 0.75, wobble: 0.1 }
    ],
    stars: { n: 10, colors: ['190,240,255', '190,240,255', '255,215,130'], r: [0.7, 1.15], y: [0.1, 1.15], size: [0.08, 0.17], speed: 0.4 },
    drops: { n: 22, color: '140,230,255', r: [0.4, 1.0], size: 0.05, speed: 0.3 }
  },
  /* 朱雀・守護神獸:紅色羽毛的火鳥,繞著紅橘色的火和小火苗(跟鳳凰的金色火焰分開) */
  emberGuardian: {
    swirl: [
      { r: 0.85, y: 0.2, w: 0.18, from: 0, to: 4.5, speed: 1.2, tiltX: 0.12, tiltZ: -0.12, color: '255,80,50', opacity: 0.85, wobble: 0.14 },
      { r: 0.95, y: 0.34, w: 0.12, from: 2.4, to: 5.8, speed: -0.9, tiltX: -0.12, tiltZ: 0.16, color: '255,160,70', opacity: 0.7, wobble: 0.12 }
    ],
    orbs: { color: '255,150,50', dark: '235,50,30', speed: 0.55, list: [
      { r: 0.95, y: 0.8, size: 0.2, fire: true }, { r: 1.0, y: 0.5, size: 0.16, fire: true }, { r: 0.95, y: 1.0, size: 0.14, fire: true }] },
    stars: { n: 9, colors: ['255,225,140', '255,225,140', '255,130,90'], r: [0.6, 1.05], y: [0.1, 1.2], size: [0.08, 0.16], speed: 0.4 },
    drops: { n: 24, color: '255,130,60', r: [0.35, 0.9], size: 0.055, speed: 0.32 }
  },
  /* 鯤鵬・守護神獸:原圖是一圈水花 + 水珠 + 金色星芒 */
  skyseaGuardian: {
    swirl: [
      { r: 0.75, y: 0.12, w: 0.2, from: 0, to: 4.6, speed: 1.0, tiltX: 0.1, tiltZ: -0.1, color: '70,170,255', opacity: 0.9, wobble: 0.12 },
      { r: 0.85, y: 0.3, w: 0.13, from: 2.3, to: 5.8, speed: -0.8, tiltX: -0.15, tiltZ: 0.16, color: '255,205,110', opacity: 0.65, wobble: 0.1 }
    ],
    orbs: { color: '110,200,255', dark: '40,110,220', speed: 0.45, list: [
      { r: 0.8, y: 0.75, size: 0.1 }, { r: 0.85, y: 0.35, size: 0.075 }, { r: 0.8, y: 0.95, size: 0.055 }, { r: 0.9, y: 0.55, size: 0.065 }] },
    stars: { n: 10, colors: ['255,214,90', '255,214,90', '150,225,255'], r: [0.55, 0.95], y: [0.1, 1.15], size: [0.07, 0.15], speed: 0.3 },
    drops: { n: 24, color: '120,210,255', r: [0.35, 0.85], size: 0.05, speed: 0.25 }
  },
  /* 青龍・守護神獸:原圖是青色的雲氣 + 金色的圓月、星芒;月亮做成繞著飄的龍珠 */
  azureGuardian: {
    swirl: [
      { r: 1.15, y: 0.2, w: 0.24, from: 0, to: 4.5, speed: 0.8, tiltX: 0.08, tiltZ: -0.08, color: '60,205,235', opacity: 0.85, wobble: 0.14 },
      { r: 1.3, y: 0.45, w: 0.15, from: 2.4, to: 5.8, speed: -0.6, tiltX: -0.1, tiltZ: 0.12, color: '255,205,100', opacity: 0.65, wobble: 0.1 }
    ],
    orbs: { color: '255,205,80', dark: '225,140,40', speed: 0.35, list: [
      { r: 1.25, y: 0.95, size: 0.22 }] },
    stars: { n: 11, colors: ['255,220,110', '255,220,110', '130,235,255'], r: [0.8, 1.4], y: [0.1, 1.2], size: [0.09, 0.18], speed: 0.3 },
    drops: { n: 26, color: '110,225,245', r: [0.5, 1.2], size: 0.06, speed: 0.22 }
  },
  /* ── 希臘神話 ── */
  /* 天馬:原圖是青藍色的星光 + 腳下金色的光 */
  pegasusGuardian: {
    circle: { r: 0.78, color: '255,200,80', speed: 0.25 },
    swirl: [
      { r: 0.85, y: 0.2, w: 0.17, from: 0, to: 4.4, speed: 1.0, tiltX: 0.12, tiltZ: -0.12, color: '70,175,255', opacity: 0.85, wobble: 0.12 },
      { r: 0.97, y: 0.34, w: 0.13, from: 2.4, to: 5.8, speed: -0.75, tiltX: -0.1, tiltZ: 0.14, color: '255,214,90', opacity: 0.7, wobble: 0.1 }
    ],
    stars: { n: 10, colors: ['255,214,90', '255,214,90', '150,225,255'], r: [0.6, 1.05], y: [0.1, 1.2], size: [0.08, 0.17], speed: 0.33 },
    drops: { n: 22, color: '130,210,255', r: [0.4, 0.85], size: 0.052, speed: 0.24 }
  },
  /* 雅典娜的貓頭鷹:原圖是一圈金色的光,上面有迷宮花紋 */
  owlGuardian: {
    circle: { r: 0.8, color: '235,165,40', speed: 0.25 },
    swirl: [
      { r: 0.85, y: 0.2, w: 0.17, from: 0, to: 4.4, speed: 1.0, tiltX: 0.12, tiltZ: -0.12, color: '245,180,50', opacity: 0.85, wobble: 0.12 },
      { r: 0.97, y: 0.34, w: 0.13, from: 2.4, to: 5.8, speed: -0.75, tiltX: -0.1, tiltZ: 0.14, color: '255,215,120', opacity: 0.7, wobble: 0.1 }
    ],
    orbs: { color: '225,165,75', dark: '120,75,35', speed: 0.4, list: [
      { r: 0.9, y: 0.85, size: 0.27, art: 'feather' }, { r: 1.0, y: 0.45, size: 0.22, art: 'feather' }] },
    stars: { n: 10, colors: ['255,214,90', '255,214,90', '255,240,190'], r: [0.6, 1.05], y: [0.1, 1.2], size: [0.08, 0.17], speed: 0.33 },
    drops: { n: 22, color: '255,205,100', r: [0.4, 0.85], size: 0.052, speed: 0.24 }
  },
  /* 獅鷲:原圖是金色的光帶和星星 + 藍橘色羽毛 */
  griffinGuardian: {
    swirl: [
      { r: 0.88, y: 0.2, w: 0.17, from: 0, to: 4.4, speed: 1.0, tiltX: 0.12, tiltZ: -0.12, color: '255,185,60', opacity: 0.85, wobble: 0.12 },
      { r: 1.0, y: 0.34, w: 0.13, from: 2.4, to: 5.8, speed: -0.75, tiltX: -0.1, tiltZ: 0.14, color: '70,180,240', opacity: 0.7, wobble: 0.1 }
    ],
    orbs: { color: '255,150,60', dark: '40,90,200', speed: 0.4, list: [
      { r: 0.95, y: 0.9, size: 0.27, art: 'feather' }, { r: 1.0, y: 0.5, size: 0.23, art: 'feather' }, { r: 0.95, y: 0.7, size: 0.19, art: 'feather' }] },
    stars: { n: 10, colors: ['255,214,90', '255,214,90', '255,170,90'], r: [0.63, 1.08], y: [0.1, 1.2], size: [0.08, 0.17], speed: 0.33 },
    drops: { n: 22, color: '255,200,90', r: [0.4, 0.88], size: 0.052, speed: 0.24 }
  },
  /* 海馬駒:原圖是水花、泡泡 + 粉紅色的浪 */
  seafoamGuardian: {
    swirl: [
      { r: 0.95, y: 0.2, w: 0.17, from: 0, to: 4.4, speed: 0.9, tiltX: 0.12, tiltZ: -0.12, color: '80,205,240', opacity: 0.85, wobble: 0.12 },
      { r: 1.07, y: 0.34, w: 0.13, from: 2.4, to: 5.8, speed: -0.68, tiltX: -0.1, tiltZ: 0.14, color: '255,140,185', opacity: 0.7, wobble: 0.1 }
    ],
    orbs: { color: '130,220,250', dark: '60,150,220', speed: 0.3, list: [
      { r: 0.95, y: 0.8, size: 0.23, art: 'bubble' }, { r: 1.05, y: 0.45, size: 0.16, art: 'bubble' }, { r: 0.95, y: 1.0, size: 0.14, art: 'bubble' }, { r: 1.05, y: 0.25, size: 0.19, art: 'bubble' }] },
    stars: { n: 10, colors: ['255,190,215', '190,240,255', '255,214,90'], r: [0.7, 1.15], y: [0.1, 1.2], size: [0.08, 0.17], speed: 0.33 },
    drops: { n: 22, color: '150,230,250', r: [0.4, 0.95], size: 0.052, speed: 0.24 }
  },
  /* 奇美拉:會噴火,原圖是紫色的火 + 青色、粉紅色的光 */
  chimeraGuardian: {
    swirl: [
      { r: 1.0, y: 0.2, w: 0.17, from: 0, to: 4.4, speed: 1.1, tiltX: 0.12, tiltZ: -0.12, color: '165,95,240', opacity: 0.85, wobble: 0.12 },
      { r: 1.12, y: 0.34, w: 0.13, from: 2.4, to: 5.8, speed: -0.83, tiltX: -0.1, tiltZ: 0.14, color: '255,140,60', opacity: 0.7, wobble: 0.1 }
    ],
    orbs: { color: '185,110,255', dark: '110,50,200', speed: 0.5, list: [
      { r: 1.0, y: 0.8, size: 0.3, fire: true }, { r: 1.05, y: 0.5, size: 0.23, fire: true }, { r: 1.0, y: 1.0, size: 0.2, fire: true }] },
    stars: { n: 10, colors: ['255,214,90', '205,150,255', '255,214,90'], r: [0.75, 1.2], y: [0.1, 1.2], size: [0.08, 0.17], speed: 0.33 },
    drops: { n: 22, color: '190,130,255', r: [0.4, 1.0], size: 0.052, speed: 0.24 }
  },
  /* 斯芬克斯:最愛出謎語 → 問號繞著飄;原圖是藍色的水 + 金色的光 */
  riddleGuardian: {
    swirl: [
      { r: 0.95, y: 0.2, w: 0.17, from: 0, to: 4.4, speed: 1.0, tiltX: 0.12, tiltZ: -0.12, color: '60,165,245', opacity: 0.85, wobble: 0.12 },
      { r: 1.07, y: 0.34, w: 0.13, from: 2.4, to: 5.8, speed: -0.75, tiltX: -0.1, tiltZ: 0.14, color: '245,190,80', opacity: 0.7, wobble: 0.1 }
    ],
    orbs: { color: '255,200,80', dark: '40,85,165', speed: 0.35, list: [
      { r: 0.98, y: 0.95, size: 0.32, art: 'riddle' }, { r: 1.05, y: 0.6, size: 0.26, art: 'riddle' }, { r: 1.0, y: 0.8, size: 0.22, art: 'riddle' }] },
    stars: { n: 10, colors: ['255,214,90', '255,214,90', '140,215,255'], r: [0.7, 1.15], y: [0.1, 1.2], size: [0.08, 0.17], speed: 0.33 },
    drops: { n: 22, color: '120,205,255', r: [0.4, 0.95], size: 0.052, speed: 0.24 }
  },
  /* 厄律曼托斯野豬:雪山上的野豬,原圖是冰藍色的水花 + 雪花 */
  snowGuardian: {
    swirl: [
      { r: 1.0, y: 0.2, w: 0.17, from: 0, to: 4.4, speed: 1.0, tiltX: 0.12, tiltZ: -0.12, color: '90,195,245', opacity: 0.85, wobble: 0.12 },
      { r: 1.12, y: 0.34, w: 0.13, from: 2.4, to: 5.8, speed: -0.75, tiltX: -0.1, tiltZ: 0.14, color: '190,230,255', opacity: 0.7, wobble: 0.1 }
    ],
    orbs: { color: '150,220,255', dark: '70,150,215', speed: 0.25, list: [
      { r: 1.0, y: 0.95, size: 0.24, art: 'snow' }, { r: 1.1, y: 0.6, size: 0.19, art: 'snow' }, { r: 1.0, y: 0.35, size: 0.16, art: 'snow' }, { r: 1.1, y: 1.1, size: 0.15, art: 'snow' }] },
    stars: { n: 10, colors: ['200,240,255', '200,240,255', '255,214,90'], r: [0.75, 1.2], y: [0.1, 1.2], size: [0.08, 0.17], speed: 0.33 },
    drops: { n: 22, color: '200,238,255', r: [0.4, 1.0], size: 0.052, speed: 0.24 }
  },
  /* 金羊:原圖是腳下一個金色的魔法陣 + 金色星芒 */
  fleeceGuardian: {
    circle: { r: 0.92, color: '240,170,30', speed: 0.25 },
    swirl: [
      { r: 0.95, y: 0.2, w: 0.17, from: 0, to: 4.4, speed: 1.0, tiltX: 0.12, tiltZ: -0.12, color: '250,190,50', opacity: 0.85, wobble: 0.12 },
      { r: 1.07, y: 0.34, w: 0.13, from: 2.4, to: 5.8, speed: -0.75, tiltX: -0.1, tiltZ: 0.14, color: '255,225,130', opacity: 0.7, wobble: 0.1 }
    ],
    stars: { n: 10, colors: ['255,214,90', '255,214,90', '255,240,180'], r: [0.7, 1.15], y: [0.1, 1.2], size: [0.08, 0.17], speed: 0.33 },
    drops: { n: 22, color: '255,210,100', r: [0.4, 0.95], size: 0.052, speed: 0.24 }
  },
  /* 涅墨亞獅:原圖是金色的光 + 藍色的電光 */
  nemeanGuardian: {
    swirl: [
      { r: 0.98, y: 0.2, w: 0.17, from: 0, to: 4.4, speed: 1.3, tiltX: 0.12, tiltZ: -0.12, color: '250,190,50', opacity: 0.85, wobble: 0.12 },
      { r: 1.1, y: 0.34, w: 0.13, from: 2.4, to: 5.8, speed: -0.98, tiltX: -0.1, tiltZ: 0.14, color: '70,190,255', opacity: 0.7, wobble: 0.1 }
    ],
    stars: { n: 10, colors: ['255,214,90', '255,214,90', '140,220,255'], r: [0.73, 1.18], y: [0.1, 1.2], size: [0.08, 0.17], speed: 0.33 },
    drops: { n: 22, color: '255,205,90', r: [0.4, 0.98], size: 0.052, speed: 0.24 }
  },
  /* 金角鹿:月亮女神的鹿,原圖是粉紫色、薄荷綠的星雲 + 月亮 */
  moonGuardian: {
    swirl: [
      { r: 0.82, y: 0.2, w: 0.17, from: 0, to: 4.4, speed: 0.8, tiltX: 0.12, tiltZ: -0.12, color: '195,140,245', opacity: 0.85, wobble: 0.12 },
      { r: 0.94, y: 0.34, w: 0.13, from: 2.4, to: 5.8, speed: -0.6, tiltX: -0.1, tiltZ: 0.14, color: '120,220,205', opacity: 0.7, wobble: 0.1 }
    ],
    orbs: { color: '255,205,80', dark: '225,120,190', speed: 0.3, list: [
      { r: 0.85, y: 0.95, size: 0.32, art: 'moon' }, { r: 0.9, y: 0.5, size: 0.2, art: 'moon' }] },
    stars: { n: 10, colors: ['255,205,130', '235,200,255', '255,205,130'], r: [0.57, 1.02], y: [0.1, 1.2], size: [0.08, 0.17], speed: 0.33 },
    drops: { n: 22, color: '215,175,255', r: [0.4, 0.82], size: 0.052, speed: 0.24 }
  },
  /* 銅羽鳥:原圖是金色、藍色兩道風 + 像銅片的羽毛 */
  bronzeGuardian: {
    swirl: [
      { r: 0.85, y: 0.2, w: 0.17, from: 0, to: 4.4, speed: 1.2, tiltX: 0.12, tiltZ: -0.12, color: '240,165,55', opacity: 0.85, wobble: 0.12 },
      { r: 0.97, y: 0.34, w: 0.13, from: 2.4, to: 5.8, speed: -0.9, tiltX: -0.1, tiltZ: 0.14, color: '60,165,245', opacity: 0.7, wobble: 0.1 }
    ],
    orbs: { color: '225,140,60', dark: '130,70,30', speed: 0.5, list: [
      { r: 0.9, y: 0.9, size: 0.27, art: 'feather' }, { r: 1.0, y: 0.55, size: 0.24, art: 'feather' }, { r: 0.92, y: 0.7, size: 0.19, art: 'feather' }] },
    stars: { n: 10, colors: ['255,214,90', '255,214,90', '140,215,255'], r: [0.6, 1.05], y: [0.1, 1.2], size: [0.08, 0.17], speed: 0.33 },
    drops: { n: 22, color: '255,190,90', r: [0.4, 0.85], size: 0.052, speed: 0.24 }
  },
  /* 赫拉的孔雀:尾羽上有好多眼睛 → 尾羽繞著飄;原圖是金色、紫藍色的光 */
  peacockGuardian: {
    swirl: [
      { r: 0.82, y: 0.2, w: 0.17, from: 0, to: 4.4, speed: 1.0, tiltX: 0.12, tiltZ: -0.12, color: '90,95,235', opacity: 0.85, wobble: 0.12 },
      { r: 0.94, y: 0.34, w: 0.13, from: 2.4, to: 5.8, speed: -0.75, tiltX: -0.1, tiltZ: 0.14, color: '245,195,95', opacity: 0.7, wobble: 0.1 }
    ],
    orbs: { color: '20,150,140', dark: '60,35,150', speed: 0.4, list: [
      { r: 0.88, y: 0.9, size: 0.23, art: 'peacock' }, { r: 0.95, y: 0.55, size: 0.19, art: 'peacock' }, { r: 0.88, y: 0.72, size: 0.16, art: 'peacock' }] },
    stars: { n: 10, colors: ['255,214,90', '255,214,90', '190,150,255'], r: [0.57, 1.02], y: [0.1, 1.2], size: [0.08, 0.17], speed: 0.33 },
    drops: { n: 22, color: '130,170,255', r: [0.4, 0.82], size: 0.052, speed: 0.24 }
  },
  /* 白澤・守護神獸:原圖是一條寫滿字的金色長卷繞著身體 + 青綠色的光 */
  wisdomGuardian: {
    swirl: [
      { r: 0.88, y: 0.34, w: 0.15, from: 0, to: 4.9, speed: 0.5, tiltX: 0.1, tiltZ: -0.13, color: '240,200,105', opacity: 0.97, wobble: 0.05, scroll: true },
      { r: 0.98, y: 0.12, w: 0.14, from: 2.4, to: 5.9, speed: -0.7, tiltX: -0.06, tiltZ: 0.08, color: '60,215,195', opacity: 0.75, wobble: 0.12 }
    ],
    stars: { n: 10, colors: ['255,220,120', '255,220,120', '120,245,220'], r: [0.65, 1.05], y: [0.15, 1.2], size: [0.08, 0.16], speed: 0.3 },
    drops: { n: 24, color: '100,235,205', r: [0.4, 0.95], size: 0.055, speed: 0.22 }
  },
  /* 獬豸・守護神獸:原圖是青藍色的靈氣往上竄 + 金色星芒 + 腳邊揚起的沙塵 */
  justiceGuardian: {
    swirl: [
      { r: 0.85, y: 0.36, w: 0.2, from: 0, to: 4.4, speed: 1.1, tiltX: 0.22, tiltZ: -0.16, color: '40,205,245', opacity: 0.9, wobble: 0.14 },
      { r: 0.95, y: 0.28, w: 0.12, from: 2.4, to: 5.6, speed: -0.8, tiltX: 0.1, tiltZ: 0.14, color: '60,130,255', opacity: 0.7, wobble: 0.1 },
      { r: 0.85, y: 0.06, w: 0.13, from: 1, to: 6, speed: 0.6, tiltX: 0.03, tiltZ: -0.03, color: '225,185,130', opacity: 0.6, wobble: 0.1 }
    ],
    stars: { n: 11, colors: ['255,214,80', '255,214,80', '120,235,255'], r: [0.65, 1.05], y: [0.15, 1.2], size: [0.08, 0.17], speed: 0.3 },
    drops: { n: 24, color: '90,225,255', r: [0.4, 0.9], size: 0.055, speed: 0.3 }
  },
  /* 九尾狐・守護神獸:原圖是胸前一團藍色狐火 + 藍色、紫色的靈氣 + 粉紅星芒 */
  foxfireGuardian: {
    swirl: [
      { r: 0.85, y: 0.25, w: 0.18, from: 0, to: 4.4, speed: 0.9, tiltX: 0.2, tiltZ: -0.18, color: '70,190,255', opacity: 0.85, wobble: 0.12 },
      { r: 0.95, y: 0.55, w: 0.13, from: 2.4, to: 5.8, speed: -0.7, tiltX: -0.18, tiltZ: 0.22, color: '185,130,255', opacity: 0.7, wobble: 0.1 }
    ],
    orbs: { color: '80,205,255', dark: '40,110,235', speed: 0.45, list: [
      { at: [0, 0.33, 0.5], size: 0.36, fire: true }, { r: 0.9, y: 0.75, size: 0.24, fire: true },
      { r: 0.95, y: 0.5, size: 0.18, fire: true }, { r: 0.9, y: 0.95, size: 0.16, fire: true }] },
    stars: { n: 10, colors: ['255,170,215', '255,170,215', '150,215,255'], r: [0.7, 1.1], y: [0.1, 1.1], size: [0.08, 0.16], speed: 0.3 },
    drops: { n: 22, color: '110,205,255', r: [0.4, 0.95], size: 0.055, speed: 0.22 }
  },
  /* 貔貅・守護神獸:原圖是身邊飄著幾顆藍色水晶珠 + 金色的光帶 + 金色星芒。
     身體比高長很多,半徑要大一點才不會穿過身體 */
  pearlGuardian: {
    swirl: [
      { r: 1.0, y: 0.3, w: 0.16, from: 0, to: 4.4, speed: 0.9, tiltX: 0.2, tiltZ: -0.18, color: '255,205,90', opacity: 0.85, wobble: 0.08 },
      { r: 1.1, y: 0.55, w: 0.12, from: 2.4, to: 5.8, speed: -0.7, tiltX: -0.18, tiltZ: 0.22, color: '80,190,255', opacity: 0.7, wobble: 0.1 }
    ],
    orbs: { color: '70,185,245', dark: '20,85,175', speed: 0.35, list: [
      { r: 1.0, y: 0.85, size: 0.24 }, { r: 1.12, y: 0.4, size: 0.11 }, { r: 1.05, y: 0.55, size: 0.2 },
      { r: 1.0, y: 1.05, size: 0.09 }, { r: 1.15, y: 0.75, size: 0.14 }] },
    stars: { n: 10, colors: ['255,214,90', '255,214,90', '120,225,255'], r: [0.75, 1.2], y: [0.1, 1.15], size: [0.08, 0.17], speed: 0.3 },
    drops: { n: 18, color: '255,215,120', r: [0.5, 1.0], size: 0.05, speed: 0.18 }
  },
  /* 鳳凰・守護神獸:原圖是金黃色的火焰從腳邊捲上來 + 白金色星芒、紫色羽毛 */
  phoenixGuardian: {
    swirl: [
      { r: 0.8, y: 0.08, w: 0.22, from: 0, to: 4.6, speed: 1.3, tiltX: 0.06, tiltZ: -0.08, color: '255,175,50', opacity: 0.9, wobble: 0.14 },
      { r: 0.9, y: 0.3, w: 0.15, from: 2.4, to: 5.8, speed: -0.9, tiltX: -0.12, tiltZ: 0.18, color: '255,85,45', opacity: 0.75, wobble: 0.12 },
      { r: 0.85, y: 0.42, w: 0.08, from: 4.2, to: 6.8, speed: 1.5, tiltX: 0.1, tiltZ: -0.14, color: '190,110,255', opacity: 0.55, wobble: 0.08 }
    ],
    stars: { n: 10, colors: ['255,235,150', '255,235,150', '255,150,70'], r: [0.6, 1.05], y: [0.1, 1.25], size: [0.08, 0.17], speed: 0.4 },
    drops: { n: 26, color: '255,160,60', r: [0.35, 0.9], size: 0.055, speed: 0.3 }
  },
  /* 台灣白海豚・守護神獸:原圖是青藍色的浪 + 粉紅水花 + 金色星芒、泡泡。身體是橫的,圈要大一點 */
  oceanGuardian: {
    swirl: [
      { r: 1.1, y: 0.12, w: 0.28, from: 0, to: 4.6, speed: 1.0, tiltX: 0.12, tiltZ: -0.08, color: '60,190,250', opacity: 0.9, wobble: 0.12 },
      { r: 1.2, y: 0.3, w: 0.18, from: 2.2, to: 5.8, speed: -0.8, tiltX: -0.12, tiltZ: 0.15, color: '255,150,205', opacity: 0.7, wobble: 0.12 },
      { r: 1.05, y: 0.0, w: 0.14, from: 3.6, to: 6.6, speed: 1.4, tiltX: 0.05, tiltZ: 0.08, color: '110,240,235', opacity: 0.7, wobble: 0.08 }
    ],
    stars: { n: 9, colors: ['255,220,110', '255,175,220', '130,235,245'], r: [0.9, 1.4], y: [0.1, 1.4], size: [0.1, 0.2], speed: 0.3 },
    drops: { n: 24, color: '140,225,255', r: [0.5, 1.2], size: 0.07, speed: 0.2 }
  },
  /* 黑面琵鷺・守護神獸:原圖是腳邊一圈青色的水 + 粉紅、金色的彩帶繞身 + 藍紫色星星 */
  rainbowGuardian: {
    swirl: [
      { r: 0.75, y: 0.08, w: 0.16, from: 0, to: 4.8, speed: 1.0, tiltX: 0.05, tiltZ: -0.05, color: '80,215,250', opacity: 0.85, wobble: 0.08 },
      { r: 0.85, y: 0.3, w: 0.13, from: 2.4, to: 5.8, speed: -0.8, tiltX: -0.12, tiltZ: 0.18, color: '255,150,205', opacity: 0.7, wobble: 0.1 },
      { r: 0.8, y: 0.38, w: 0.08, from: 4.2, to: 6.8, speed: 1.3, tiltX: 0.1, tiltZ: -0.15, color: '255,215,120', opacity: 0.6, wobble: 0.06 }
    ],
    stars: { n: 10, colors: ['150,200,255', '195,160,255', '255,190,230'], r: [0.6, 1.0], y: [0.1, 1.2], size: [0.08, 0.17], speed: 0.35 },
    drops: { n: 20, color: '130,220,255', r: [0.35, 0.85], size: 0.05, speed: 0.2 }
  }
};
