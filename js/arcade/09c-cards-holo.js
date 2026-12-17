/* ============================================
   遊戲大廳 · 守護獸卡牌收藏 —— 拿起來看的 WebGL 光效
   ────────────────────────────────────────────
   跟「卡牌版型預覽」那一頁同一套(霓光終端版型):
   · 卡框是畫出來的灰階金屬,依等級在 shader 裡染色,等級越高裝飾越多
   · 鐳射箔、閃粒、掃光、反光點,強度依等級
   · 傳說／神話／隱藏是雙形態光柵卡:轉到 CardCodes.flipAt 的角度換成第二型態
   · 可以翻到背面看卡背(卡包資料的 back,預設學園紋章)
   瀏覽器沒有 WebGL2、或繪圖環境掉了,就退回原本的 CSS 傾斜(09-cards.js 的 bindTilt)。

   注意:卡面上的顏色(框的染色、卡背的花紋)是「卡的內容」,不是介面,
   所以直接寫在這裡,不走 css/base.css 的 token。
============================================ */

const CardHolo = (() => {
  const W = 1200, H = 1800, PX = 800 / 1200;          // 畫的時候用 1200×1800 的座標,實際貼圖 800×1200
  const SERIF = '"Noto Serif TC", serif', SANS = 'Rajdhani, "Noto Sans TC", sans-serif';

  /* 等級的光效(與預覽頁相同的數值) */
  const LOOK = {
    N:   { idx: 0, scan: 0,   en: 'COMMON',    tag: 'N',   stars: 1, tint: [.74, .76, .8], accent: '#c9ced6', holo: 0,   foil: 0,   spark: 0,   glare: .13 },
    R:   { idx: 1, scan: 0,   en: 'RARE',      tag: 'R',   stars: 2, tint: [.55, .74, 1],  accent: '#8fc2ff', holo: .3,  foil: .06, spark: 0,   glare: .16 },
    SR:  { idx: 2, scan: .3,  en: 'EPIC',      tag: 'SR',  stars: 3, tint: [.8, .64, 1],   accent: '#cfa8ff', holo: .7,  foil: .2,  spark: .45, glare: .18 },
    SSR: { idx: 3, scan: .7,  en: 'LEGENDARY', tag: 'SSR', stars: 4, tint: [1, .8, .42],   accent: '#f2c45a', holo: .5,  foil: .28, spark: 1,   glare: .2,  band: 1.2 },
    UR:  { idx: 4, scan: 1,   en: 'MYTHIC',    tag: 'UR',  stars: 5, tint: [1, 1, 1],      accent: '#ffffff', holo: 1,   foil: .3,  spark: 1.2, glare: .2,  band: 3.5 },
    H:   { idx: 5, scan: 1,   en: 'SECRET',    tag: 'SEC', stars: 5, tint: [1, .82, .45],  accent: '#e8c46a', holo: .75, foil: .24, spark: .9,  glare: .22, band: 3 }
  };
  const FORM_ACCENT = ['#7ff3cf', '#ffb357'];

  /* ---------- 2D 畫圖小工具 ---------- */
  function canvas() {
    const c = document.createElement('canvas');
    c.width = Math.round(W * PX); c.height = Math.round(H * PX);
    const x = c.getContext('2d');
    x.scale(PX, PX);
    return [c, x];
  }
  const poly = (x, pts) => { x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); };
  function T(x, s, px, py, font, col, align = 'left', sp = 0) {
    x.font = font; x.fillStyle = col; x.textAlign = align;
    if ('letterSpacing' in x) x.letterSpacing = sp + 'px';
    x.fillText(s, px, py);
    if ('letterSpacing' in x) x.letterSpacing = '0px';
  }
  /* 字太長就縮小,縮到 min 還是太長就截斷 */
  function fit(x, s, maxW, size, min, weight, family) {
    let n = size;
    for (; n > min; n -= 2) { x.font = `${weight} ${n}px ${family}`; if (x.measureText(s).width <= maxW) return [s, n]; }
    x.font = `${weight} ${min}px ${family}`;
    let t = s;
    while (t.length > 1 && x.measureText(t + '…').width > maxW) t = t.slice(0, -1);
    return [t === s ? s : t + '…', min];
  }
  function star(x, cx, cy, r) {
    x.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r; x.lineTo(cx + rr * Math.cos(a), cy + rr * Math.sin(a)); }
    x.closePath(); x.fill();
  }
  function stars(x, n, cx, cy, r, col) {
    x.fillStyle = col;
    const gap = r * 2.5, sx = cx - gap * 2;
    for (let i = 0; i < 5; i++) { x.globalAlpha = i < n ? 1 : .22; star(x, sx + i * gap, cy, r); }
    x.globalAlpha = 1;
  }
  function shade(x, y0, y1, a0, a1) {
    const g = x.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, `rgba(0,0,0,${a0})`); g.addColorStop(1, `rgba(0,0,0,${a1})`);
    x.fillStyle = g; x.fillRect(0, Math.min(y0, y1), W, Math.abs(y1 - y0));
  }
  function hex(x, cx, cy, r) {
    x.beginPath();
    for (let i = 0; i < 6; i++) { const a = Math.PI / 3 * i - Math.PI / 2; x.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a)); }
    x.closePath();
  }
  function dia(x, cx, cy, r) { poly(x, [[cx, cy - r], [cx + r, cy], [cx, cy + r], [cx - r, cy]]); x.fill(); }
  const PLATE = [[56, 1400], [1144, 1400], [1144, 1700], [1100, 1744], [56, 1744]];
  const PLATE_IN = [[60, 1405], [1139, 1405], [1139, 1698], [1098, 1739], [60, 1739]];

  /* ---------- 卡框:灰階金屬(shader 染色),等級越高裝飾越多 ---------- */
  function metal(x, ti) {
    x.strokeStyle = x.fillStyle = '#fff';
    const c = 64, i = 24, j = 44;
    x.lineWidth = 10; poly(x, [[i + c, i], [W - i - c * .5, i], [W - i, i + c * .5], [W - i, H - i - c], [W - i - c, H - i], [i + c * .5, H - i], [i, H - i - c * .5], [i, i + c]]); x.stroke();
    x.lineWidth = 3; poly(x, [[j + c, j], [W - j, j], [W - j, H - j - c], [W - j - c, H - j], [j, H - j], [j, j + c]]); x.stroke();
    x.lineWidth = 4; x.beginPath(); x.moveTo(84, 122); x.lineTo(620, 122); x.lineTo(658, 84); x.stroke();
    hex(x, 1060, 150, 90); x.lineWidth = 6; x.stroke();
    x.lineWidth = 5; poly(x, PLATE); x.stroke(); poly(x, [[80, 1350], [336, 1350], [368, 1400], [80, 1400]]); x.fill();
    if (ti >= 1) for (const sx of [30, W - 38]) for (let k = 0; k < 6; k++) x.fillRect(sx, 560 + k * 90, 8, 46);
    if (ti >= 2) {
      x.lineWidth = 8; const L = 100;
      for (const [cx, cy, sx, sy] of [[74, 250, 1, 1], [1126, 300, -1, 1], [74, 1320, 1, -1], [1126, 1320, -1, -1]]) {
        x.beginPath(); x.moveTo(cx, cy + sy * L); x.lineTo(cx, cy); x.lineTo(cx + sx * L, cy); x.stroke();
      }
    }
    if (ti >= 3) { x.lineWidth = 6; x.beginPath(); x.moveTo(W / 2 - 110, 26); x.lineTo(W / 2, 78); x.lineTo(W / 2 + 110, 26); x.stroke(); dia(x, W / 2, 92, 14); x.fillRect(420, 1394, 360, 12); }
    if (ti >= 4) {
      for (const [a, b] of [[88, 24], [24, 88], [W - 24, H - 88], [W - 88, H - 24], [24, H / 2], [W - 24, H / 2], [W / 2, H - 24]]) dia(x, a, b, 16);
      x.lineWidth = 2; hex(x, 1060, 150, 104); x.stroke();
    }
  }

  /* ---------- 卡面上的字:卡包、等級徽章、名牌 ---------- */
  function over(x, d) {
    const L = d.look;
    shade(x, H * .6, H, 0, .86); shade(x, H * .17, 0, 0, .64);
    T(x, 'GUARDIAN ACADEMY', 84, 102, '700 30px ' + SANS, '#f4f6f8', 'left', 5);
    const [pk, ps] = fit(x, d.pack, 820, 36, 24, 700, SERIF);
    T(x, pk, 84, 172, `700 ${ps}px ${SERIF}`, d.accent);
    hex(x, 1060, 150, 82); x.fillStyle = 'rgba(6,9,14,.84)'; x.fill();
    T(x, L.tag, 1060, 162, `700 ${L.tag.length > 2 ? 52 : 64}px ${SANS}`, L.accent, 'center', 2);
    T(x, d.tierName, 1060, 204, '900 28px ' + SERIF, '#fff', 'center', 4);
    x.fillStyle = 'rgba(6,9,14,.6)'; x.beginPath();
    if (x.roundRect) x.roundRect(976, 250, 168, 40, 20); else x.rect(976, 250, 168, 40);
    x.fill(); stars(x, L.stars, 1060, 270, 12, L.accent);
    poly(x, PLATE_IN); x.fillStyle = 'rgba(6,9,14,.82)'; x.fill();
    T(x, d.code, 102, 1388, '700 32px ' + SANS, '#0b0d12', 'left', 3);
    const [nm, ns] = fit(x, d.name, 740, 140, 70, 900, SERIF);
    x.shadowColor = d.accent; x.shadowBlur = 26; T(x, nm, 94, 1546, `900 ${ns}px ${SERIF}`, '#fff'); x.shadowBlur = 0;
    if (d.en) { const [en] = fit(x, d.en, 760, 30, 22, 600, SANS); T(x, en, 100, 1604, '600 30px ' + SANS, '#c9ced6', 'left', 6); }
    if (d.text) { const [tx, ts] = fit(x, d.text, 760, 36, 26, 500, SERIF); T(x, tx, 100, 1678, `500 ${ts}px ${SERIF}`, '#eef0f3'); }
    x.fillStyle = 'rgba(255,255,255,.25)'; x.fillRect(882, 1440, 2, 210);
    T(x, '收藏編號', 1102, 1464, '700 26px ' + SERIF, '#9aa1ab', 'right', 2);
    T(x, d.no, 1102, 1566, '700 92px ' + SANS, '#fff', 'right');
    T(x, '/ 030', 1102, 1614, '600 32px ' + SANS, '#9aa1ab', 'right', 3);
    if (d.tag) {
      poly(x, [[748, 1350], [1120, 1350], [1120, 1400], [722, 1400]]); x.fillStyle = d.accent; x.fill();
      T(x, d.tag, 1100, 1386, '700 28px ' + SERIF, '#0b0d12', 'right', 2);
    }
  }

  /* ---------- 還沒有卡圖時的底圖 ---------- */
  function placeholder(x, d, si) {
    const g = x.createRadialGradient(W / 2, H * .42, 60, W / 2, H * .45, 1100);
    g.addColorStop(0, si ? '#3a2416' : '#1c2c3a'); g.addColorStop(1, '#07090e');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.globalAlpha = .18; T(x, d.no, W / 2, 900, '700 520px ' + SANS, d.look.accent, 'center'); x.globalAlpha = 1;
    T(x, '卡圖準備中', W / 2, 1060, '700 56px ' + SERIF, '#c9ced6', 'center', 8);
  }
  /* 圖片鋪滿 2:3(多出來的裁掉) */
  function cover(x, img) {
    const s = Math.max(W / img.width, H / img.height), w = img.width * s, h = img.height * s;
    x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
    x.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
  }

  /* ---------- 卡背(每個卡包一種,卡包資料的 back) ---------- */
  let seed = 1;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function bg(x, c0, c1) { const g = x.createRadialGradient(W / 2, H / 2, 80, W / 2, H / 2, 1150); g.addColorStop(0, c0); g.addColorStop(1, c1); x.fillStyle = g; x.fillRect(0, 0, W, H); }
  function rr(x, a, b, w, h, r) { x.beginPath(); if (x.roundRect) x.roundRect(a, b, w, h, r); else x.rect(a, b, w, h); }
  function bframe(x, col, w = 8) { x.strokeStyle = col; x.lineWidth = w; rr(x, 34, 34, W - 68, H - 68, 24); x.stroke(); x.lineWidth = 2; rr(x, 60, 60, W - 120, H - 120, 14); x.stroke(); }
  function titles(x, col, sub, y = 1420) { T(x, '守護獸學園', W / 2, y, '900 80px ' + SERIF, col, 'center', 8); T(x, sub, W / 2, y + 66, '700 32px ' + SANS, col, 'center', 10); }
  function gear(x, cx, cy, r, n) {
    x.beginPath();
    for (let i = 0; i < n * 2; i++) { const a0 = i * Math.PI / n, a1 = (i + 1) * Math.PI / n, R = i % 2 ? r : r * 1.14; x.arc(cx, cy, R, a0 + .06, a1 - .06); }
    x.closePath(); x.moveTo(cx + r * .35, cy); x.arc(cx, cy, r * .35, 0, Math.PI * 2, true); x.fill('evenodd');
  }
  const BACK = {
    crest(x) {
      bg(x, '#1a2440', '#070a12'); x.strokeStyle = 'rgba(232,195,106,.16)'; x.lineWidth = 2;
      for (let yy = -H; yy < H * 2; yy += 46) { x.beginPath(); x.moveTo(0, yy); x.lineTo(W, yy + W * .58); x.stroke(); }
      x.strokeStyle = '#e8c36a';
      for (let r = 150; r <= 440; r += 58) { x.lineWidth = r === 440 ? 6 : 2; x.globalAlpha = r === 440 ? 1 : .55; hex(x, W / 2, 760, r); x.stroke(); }
      x.globalAlpha = 1; x.fillStyle = '#e8c36a'; x.beginPath(); x.arc(W / 2, 760, 120, 0, 7); x.fill();
      T(x, '獸', W / 2, 806, '900 130px ' + SERIF, '#141a28', 'center');
      titles(x, '#e8c36a', 'GUARDIAN CARDS'); bframe(x, '#e8c36a', 10);
    },
    star(x) {
      bg(x, '#1d1533', '#06050c'); seed = 7;
      for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(255,255,255,${.25 + rnd() * .7})`; x.beginPath(); x.arc(rnd() * W, rnd() * H, rnd() * 2.6 + .4, 0, 7); x.fill(); }
      const pts = [[240, 300], [380, 420], [330, 600], [520, 680], [700, 560], [880, 640], [960, 820], [860, 1080], [1000, 1250], [760, 1380], [560, 1300], [380, 1460], [230, 1340]];
      x.strokeStyle = 'rgba(180,200,255,.45)'; x.lineWidth = 2; x.beginPath(); pts.forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](a, b)); x.stroke();
      x.fillStyle = '#dfe8ff'; pts.forEach(([a, b]) => { x.beginPath(); x.arc(a, b, 7, 0, 7); x.fill(); });
      x.strokeStyle = '#cdb8ff'; x.lineWidth = 3; for (const r of [330, 300]) { x.beginPath(); x.arc(W / 2, H / 2, r, 0, 7); x.stroke(); }
      for (let i = 0; i < 72; i++) { const a = i * Math.PI / 36, l = i % 6 ? 14 : 34; x.beginPath(); x.moveTo(W / 2 + 300 * Math.cos(a), H / 2 + 300 * Math.sin(a)); x.lineTo(W / 2 + (300 - l) * Math.cos(a), H / 2 + (300 - l) * Math.sin(a)); x.stroke(); }
      x.fillStyle = '#cdb8ff'; poly(x, [[W / 2, H / 2 - 150], [W / 2 + 70, H / 2], [W / 2, H / 2 + 150], [W / 2 - 70, H / 2]]); x.fill();
      T(x, '獸', W / 2, H / 2 + 30, '900 80px ' + SERIF, '#06050c', 'center');
      T(x, 'GUARDIAN ACADEMY', W / 2, 170, '700 40px ' + SANS, '#cdb8ff', 'center', 14);
      T(x, 'COLLECTIBLE CARD', W / 2, H - 140, '700 32px ' + SANS, '#9aa1ab', 'center', 10); bframe(x, '#cdb8ff', 6);
    },
    cloud(x) {
      bg(x, '#7a1520', '#2a0508'); x.strokeStyle = 'rgba(240,196,106,.3)'; x.lineWidth = 4;
      for (let r = 0; r < 12; r++) for (let c = 0; c < 6; c++) {
        const cx = c * 240 + (r % 2) * 120, cy = r * 170;
        x.beginPath(); x.arc(cx - 40, cy, 40, Math.PI, Math.PI * 2.25); x.stroke();
        x.beginPath(); x.arc(cx + 30, cy - 10, 56, Math.PI * .95, Math.PI * 2.05); x.stroke();
        x.beginPath(); x.arc(cx + 30, cy - 10, 24, Math.PI, Math.PI * 2.6); x.stroke();
        x.beginPath(); x.moveTo(cx - 90, cy + 16); x.lineTo(cx + 100, cy + 16); x.stroke();
      }
      x.fillStyle = 'rgba(42,5,8,.9)'; x.beginPath(); x.arc(W / 2, 760, 300, 0, 7); x.fill();
      x.strokeStyle = '#f0c46a'; x.lineWidth = 8; x.beginPath(); x.arc(W / 2, 760, 300, 0, 7); x.stroke();
      x.lineWidth = 3; x.beginPath(); x.arc(W / 2, 760, 268, 0, 7); x.stroke();
      x.fillStyle = '#f0c46a'; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; x.beginPath(); x.arc(W / 2 + 300 * Math.cos(a), 760 + 300 * Math.sin(a), 12, 0, 7); x.fill(); }
      T(x, '獸', W / 2, 840, '900 230px ' + SERIF, '#f0c46a', 'center');
      x.strokeStyle = '#f0c46a'; x.lineWidth = 6;
      for (const [cx, cy, sx, sy] of [[90, 90, 1, 1], [W - 90, 90, -1, 1], [90, H - 90, 1, -1], [W - 90, H - 90, -1, -1]]) {
        x.beginPath(); x.moveTo(cx, cy + sy * 60); x.lineTo(cx, cy); x.lineTo(cx + sx * 60, cy); x.lineTo(cx + sx * 60, cy + sy * 36); x.lineTo(cx + sx * 24, cy + sy * 36); x.lineTo(cx + sx * 24, cy + sy * 18); x.stroke();
      }
      titles(x, '#f0c46a', 'AUSPICIOUS · 祥雲國風'); bframe(x, '#f0c46a', 10);
    },
    wave(x) {
      x.fillStyle = '#14275a'; x.fillRect(0, 0, W, H); const R0 = 70;
      for (let r = -1; r < H / 35 + 2; r++) for (let c = -1; c < W / (R0 * 2) + 2; c++) {
        const cx = c * R0 * 2 + (r % 2) * R0, cy = r * 35;
        for (let k = 4; k >= 1; k--) { const R = R0 * k / 4; x.beginPath(); x.arc(cx, cy, R, Math.PI, 0); x.fillStyle = k % 2 ? '#14275a' : '#1d3672'; x.fill(); x.strokeStyle = 'rgba(220,232,255,.35)'; x.lineWidth = 2; x.stroke(); }
      }
      x.fillStyle = '#f3ead8'; x.beginPath(); x.arc(W / 2, 740, 250, 0, 7); x.fill();
      x.fillStyle = '#c8372d'; x.beginPath(); x.arc(W / 2, 740, 190, 0, 7); x.fill();
      T(x, '獸', W / 2, 810, '900 200px ' + SERIF, '#f3ead8', 'center');
      x.fillStyle = 'rgba(10,20,48,.8)'; x.fillRect(200, 1330, 800, 180); titles(x, '#f3ead8', 'SEIGAIHA · 青海波'); bframe(x, '#f3ead8', 10);
    },
    circuit(x) {
      x.fillStyle = '#03080c'; x.fillRect(0, 0, W, H); seed = 11; x.lineCap = 'round';
      for (let i = 0; i < 90; i++) {
        let px = Math.round(rnd() * 30) * 40, py = Math.round(rnd() * 45) * 40, dir = Math.floor(rnd() * 4) * Math.PI / 2;
        x.strokeStyle = `rgba(70,225,255,${.2 + rnd() * .4})`; x.lineWidth = 3; x.beginPath(); x.moveTo(px, py);
        for (let s = 0; s < 4; s++) { const len = 40 + Math.floor(rnd() * 4) * 40; px += Math.round(Math.cos(dir) * len); py += Math.round(Math.sin(dir) * len); x.lineTo(px, py); dir += (rnd() < .5 ? -1 : 1) * Math.PI / 4; }
        x.stroke(); x.fillStyle = x.strokeStyle; x.beginPath(); x.arc(px, py, 7, 0, 7); x.fill();
      }
      x.shadowColor = '#46e1ff'; x.shadowBlur = 40; x.fillStyle = '#061a22'; hex(x, W / 2, 760, 240); x.fill();
      x.strokeStyle = '#46e1ff'; x.lineWidth = 8; x.stroke(); x.shadowBlur = 0; x.lineWidth = 2; hex(x, W / 2, 760, 200); x.stroke();
      T(x, '獸', W / 2, 830, '900 190px ' + SERIF, '#46e1ff', 'center');
      T(x, 'GUARDIAN.SYS', W / 2, 1420, '700 76px ' + SANS, '#46e1ff', 'center', 10);
      T(x, '守護獸學園 · 數位收藏卡', W / 2, 1486, '700 34px ' + SERIF, '#9fe9ff', 'center', 6);
      x.strokeStyle = '#46e1ff'; x.lineWidth = 6; poly(x, [[94, 34], [W - 34, 34], [W - 34, H - 94], [W - 94, H - 34], [34, H - 34], [34, 94]]); x.stroke();
    },
    magic(x) {
      bg(x, '#0f3328', '#030a08'); const g = '#d8c27a', cy = 780; x.strokeStyle = g;
      for (const [r, w] of [[430, 6], [400, 2], [270, 4], [248, 2]]) { x.lineWidth = w; x.beginPath(); x.arc(W / 2, cy, r, 0, 7); x.stroke(); }
      const p = [...Array(7)].map((_, i) => [W / 2 + 400 * Math.cos(i * 2 * Math.PI / 7 - Math.PI / 2), cy + 400 * Math.sin(i * 2 * Math.PI / 7 - Math.PI / 2)]);
      x.lineWidth = 3; x.beginPath(); for (let i = 0; i <= 7; i++) { const q = p[(i * 3) % 7]; x[i ? 'lineTo' : 'moveTo'](q[0], q[1]); } x.stroke();
      const gly = 'ΑΒΓΔΕΖΗΘΙΚΛΜΝΞΟΠΡΣΤΥΦΧΨΩ'; x.fillStyle = g; x.font = '700 28px serif'; x.textAlign = 'center';
      for (let i = 0; i < 36; i++) { const a = i * Math.PI / 18; x.save(); x.translate(W / 2 + 415 * Math.cos(a), cy + 415 * Math.sin(a)); x.rotate(a + Math.PI / 2); x.fillText(gly[i % gly.length], 0, 10); x.restore(); }
      x.fillStyle = '#0b241c'; x.beginPath(); x.arc(W / 2, cy, 150, 0, 7); x.fill();
      T(x, '獸', W / 2, cy + 56, '900 150px ' + SERIF, g, 'center');
      for (const [a, b] of [[110, 110], [W - 110, 110], [110, H - 110], [W - 110, H - 110]]) { x.lineWidth = 3; x.beginPath(); x.arc(a, b, 40, 0, 7); x.stroke(); dia(x, a, b, 14); }
      titles(x, g, 'ARCANUM · 魔法陣', 1440); bframe(x, g, 8);
    },
    candy(x) {
      x.fillStyle = '#ffd6e4'; x.fillRect(0, 0, W, H); seed = 5; const cols = ['#ffffff', '#bff2e2', '#fff1a6', '#cdd9ff'];
      for (let r = 0; r < 20; r++) for (let c = 0; c < 14; c++) { x.fillStyle = cols[(r + c) % 4]; x.beginPath(); x.arc(c * 92 + (r % 2) * 46 + rnd() * 10, r * 96 + rnd() * 10, 14 + rnd() * 12, 0, 7); x.fill(); }
      x.save(); x.translate(W / 2, 740); x.fillStyle = '#ffd84d'; x.strokeStyle = '#ff7fa8'; x.lineWidth = 14; x.lineJoin = 'round';
      x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 150 : 330; x.lineTo(r * Math.cos(a), r * Math.sin(a)); } x.closePath(); x.fill(); x.stroke(); x.restore();
      T(x, '獸', W / 2, 800, '900 160px ' + SERIF, '#e0447a', 'center');
      x.fillStyle = '#ff6f9c'; x.beginPath(); x.arc(W / 2 - 120, 800, 16, 0, 7); x.arc(W / 2 + 120, 800, 16, 0, 7); x.fill();
      x.fillStyle = 'rgba(255,255,255,.85)'; rr(x, 180, 1330, 840, 190, 40); x.fill(); titles(x, '#ff6f9c', 'SWEET PALS · 萌萌糖果');
      x.strokeStyle = '#ffffff'; x.lineWidth = 30; rr(x, 30, 30, W - 60, H - 60, 36); x.stroke();
      x.strokeStyle = '#ff9cbc'; x.lineWidth = 5; x.setLineDash([22, 16]); rr(x, 62, 62, W - 124, H - 124, 26); x.stroke(); x.setLineDash([]);
    },
    gears(x) {
      bg(x, '#46301a', '#120a04');
      const br = x.createLinearGradient(0, 0, W, H); br.addColorStop(0, '#f2c46b'); br.addColorStop(.5, '#a8702e'); br.addColorStop(1, '#e3b35c');
      x.globalAlpha = .35; x.fillStyle = '#b8693a'; gear(x, 220, 300, 170, 12); gear(x, 1020, 1200, 210, 14); gear(x, 980, 330, 110, 9); gear(x, 180, 1350, 140, 10); x.globalAlpha = 1;
      x.fillStyle = br; gear(x, W / 2, 760, 300, 16);
      x.fillStyle = '#1a1006'; x.beginPath(); x.arc(W / 2, 760, 200, 0, 7); x.fill();
      x.strokeStyle = '#f2c46b'; x.lineWidth = 4; x.beginPath(); x.arc(W / 2, 760, 200, 0, 7); x.stroke();
      T(x, '獸', W / 2, 830, '900 190px ' + SERIF, '#f2c46b', 'center');
      x.fillStyle = '#e3b35c';
      for (let p = 110; p < W - 80; p += 110) for (const yy of [48, H - 48]) { x.beginPath(); x.arc(p, yy, 8, 0, 7); x.fill(); }
      for (let p = 120; p < H - 80; p += 120) for (const xx of [48, W - 48]) { x.beginPath(); x.arc(xx, p, 8, 0, 7); x.fill(); }
      titles(x, '#f2c46b', 'CLOCKWORK · 機關齒輪'); bframe(x, '#e3b35c', 10);
    }
  };

  /* ---------- shader(與預覽頁相同,多一個 uForce:按按鈕直接看某一型態) ---------- */
  const VS = `#version 300 es
in vec2 aPos;uniform mat4 uMVP;out vec2 vUv;out vec3 vPos;
void main(){vUv=aPos/vec2(2.,3.)+.5;vUv.y=1.-vUv.y;vPos=vec3(aPos,0.);gl_Position=uMVP*vec4(aPos,0.,1.);}`;
  const FS = `#version 300 es
precision highp float;
in vec2 vUv;in vec3 vPos;out vec4 o;
uniform sampler2D tA,tB,tM,tFA,tFB,tBack;
uniform vec3 uCam,uTint;uniform float uScan,uTime,uFoil,uSpark,uGlare,uHolo,uDual,uFlip,uBand,uForce;uniform int uMode;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
vec3 spectrum(float t){t=fract(t);vec3 a=vec3(1.,.36,.66),b=vec3(1.,.86,.36),c=vec3(.25,.64,1.),d=vec3(.5,1.,.85);
 if(t<.25)return mix(a,b,t/.25);if(t<.5)return mix(b,d,(t-.25)/.25);if(t<.75)return mix(d,c,(t-.5)/.25);return mix(c,a,(t-.75)/.25);}
vec3 overlay(vec3 b,vec3 f){return mix(2.*b*f,1.-2.*(1.-b)*(1.-f),step(vec3(.5),b));}
float sdr(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float star(vec2 uv,vec3 V){vec2 q=uv*vec2(70.,105.),id=floor(q),f=fract(q)-.5;float s=hash(id);
 vec2 off=vec2(hash(id+3.1),hash(id+7.7))-.5;f-=off*.5;float d=length(f);
 float core=1.-smoothstep(.0,.09,d);float cr=(1.-smoothstep(.0,.03,min(abs(f.x),abs(f.y))))*(1.-smoothstep(.05,.32,max(abs(f.x),abs(f.y))));
 float tw=pow(.5+.5*sin(uTime*1.6+s*40.+V.x*30.+V.y*20.),10.);return max(core,cr*.7)*step(.93,s)*tw;}
void main(){
 if(sdr(vPos.xy,vec2(1.,1.5),.06)>0.)discard;
 vec3 V=normalize(uCam-vPos);
 vec2 fa=vUv+V.xy*2.4;
 float w=.5+.5*sin((fa.x*.848-fa.y*.53)*6.283*.55+7.*noise(fa*1.5));
 vec3 sp=spectrum(w*.8+noise(vUv*5.)*.12+V.x*.3);
 float sweep=pow(max(0.,sin((vUv.x*.83+vUv.y*.35+V.x*1.8+V.y*.9)*6.283)),12.);
 vec2 hl=vec2(.5)-vec2(V.x,-V.y)*2.2;float glare=pow(max(0.,1.-length((vUv-hl)*vec2(1.,.7))),3.);
 if(uMode==1){o=vec4(mix(uTint*.75,sp*.85,uHolo*.6),1.);return;}
 if(uMode==2){vec3 c=texture(tBack,vUv).rgb;c=mix(c,overlay(c,sp),.22);c+=sp*sweep*.14+glare*.12;o=vec4(c,1.);return;}
 float ang=degrees(atan(V.x,max(V.z,.05)))+(vUv.x-.5)*4.;
 float lens=fract(vUv.x*120.)-.5;float aa=clamp(1.-fwidth(vUv.x*120.)*1.5,0.,1.);
 float m=0.;
 if(uDual>.5){float t=abs(ang)+lens*uBand*.5*aa;m=smoothstep(uFlip-uBand,uFlip+uBand,t);}
 if(uForce>-.5)m=uForce;
 vec2 au=(vUv-.5)*.97+.5+V.xy/max(V.z,.35)*vec2(1.,-1.)*.012;
 vec3 c=mix(texture(tA,au).rgb,texture(tB,au).rgb,m);
 if(uDual>.5&&uForce<-.5){c*=1.-(1.-abs(2.*m-1.))*.08;c*=1.-.07*smoothstep(.3,.5,abs(lens))*aa*min(abs(ang)/8.,1.);}
 c=mix(c,overlay(c,sp),uFoil);
 c+=sp*sweep*uFoil*.7;
 c+=vec3(1.,.96,.88)*star(vUv,V)*uSpark;
 c+=vec3(1.)*glare*uGlare;
 vec4 mt=texture(tM,vUv);
 vec3 metal=mix(mt.rgb*uTint*(.75+.35*glare),mt.rgb*(.6+.6*sp),uHolo)+sp*sweep*.6*uHolo+vec3(pow(max(0.,V.x*.7+V.y*.4+.3),6.))*.25+glare*.25;
 metal+=vec3(1.,.97,.9)*pow(max(0.,sin((vUv.y*.9+vUv.x*.4-uTime*.22)*3.1416)),70.)*uScan*.9;
 c=mix(c,metal,mt.a);
 vec4 fr=mix(texture(tFA,vUv),texture(tFB,vUv),m);
 vec3 fc=mix(fr.rgb,overlay(fr.rgb,sp),uHolo*.12)+glare*uGlare*.35;
 c=mix(c,fc,fr.a);
 o=vec4(c,1.);
}`;

  const mul = (a, b) => { const r = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; r[i * 4 + j] = s; } return r; };
  const persp = (f, a, n, far) => { const t = 1 / Math.tan(f / 2); return new Float32Array([t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (far + n) / (n - far), -1, 0, 0, 2 * far * n / (n - far), 0]); };
  const tr = (x, y, z) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]);
  const rx = a => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]); };
  const ry = a => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]); };

  let support = null;
  const MAX_Y = 0.6, MAX_X = 0.3;      // 左右最多轉 34°,上下 17°

  return {
    BACKS: Object.keys(BACK),
    disabled: false,

    ok() {
      if (this.disabled) return false;
      if (support === null) {
        try { const c = document.createElement('canvas'); support = !!c.getContext('webgl2'); } catch (e) { support = false; }
      }
      return support;
    },

    /* 在 stage 裡放一張 3D 卡。d = { tier, name, en, text, pack, code, no, forms, flipAt, back }
       回傳控制器;失敗回傳 null(呼叫的人退回 CSS 版) */
    mount(stage, d, hooks = {}) {
      const cv = document.createElement('canvas');
      cv.className = 'cg-holo';
      cv.setAttribute('role', 'img');
      cv.setAttribute('aria-label', `${d.name}(${d.tierName}卡)`);
      stage.appendChild(cv);
      const gl = cv.getContext('webgl2', { antialias: true, premultipliedAlpha: true });
      if (!gl) { cv.remove(); return null; }
      const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s)); return s; };
      let prog;
      try {
        prog = gl.createProgram();
        gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(prog));
      } catch (e) {
        console.warn('[卡牌] 光效載入失敗,改用一般檢視:', e.message);
        cv.remove(); return null;
      }
      gl.useProgram(prog);
      const U = {};
      ['uMVP', 'uCam', 'uTint', 'uScan', 'uTime', 'uFoil', 'uSpark', 'uGlare', 'uHolo', 'uDual', 'uFlip', 'uBand', 'uForce', 'uMode',
        'tA', 'tB', 'tM', 'tFA', 'tFB', 'tBack'].forEach(n => { U[n] = gl.getUniformLocation(prog, n); });
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1.5, 1, -1.5, 1, 1.5, -1, -1.5, 1, 1.5, -1, 1.5]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(prog, 'aPos');
      gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      gl.enable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 0);

      const texs = [];
      const mkTex = src => {
        const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8);
        texs.push(t); return t;
      };
      const paint = fn => { const [c, x] = canvas(); fn(x); return mkTex(c); };

      const look = LOOK[d.tier] || LOOK.N;
      const dual = !!d.forms;
      const face = si => {
        const accent = dual ? FORM_ACCENT[si] : look.accent;
        return paint(x => over(x, { ...d, look, accent, tag: dual ? d.forms[si] : '' }));
      };
      const T0 = {
        A: paint(x => placeholder(x, { ...d, look }, 0)),
        M: paint(x => metal(x, look.idx)),
        FA: face(0),
        back: paint(x => (BACK[d.back] || BACK.crest)(x))
      };
      T0.B = dual ? paint(x => placeholder(x, { ...d, look }, 1)) : T0.A;
      T0.FB = dual ? face(1) : T0.FA;

      const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
      const st = { rotY: 0, rotX: 0, tY: 0, tX: 0, flipped: false, force: -1, t: 0, lt: 0, raf: 0, dead: false, lastAng: -1 };
      let dist = 7;
      const resize = () => {
        const r = cv.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
        cv.width = Math.max(1, Math.round(r.width * dpr)); cv.height = Math.max(1, Math.round(r.height * dpr));
        gl.viewport(0, 0, cv.width, cv.height);
        const a = cv.width / cv.height, f = Math.tan(Math.PI / 12);
        dist = Math.max(1.72 / f, 1.2 / (f * a));
      };
      const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
      if (ro) ro.observe(cv);
      resize();

      const bind = (u, t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(U[u], i); };
      const quad = (M, mode, cull) => { gl.uniformMatrix4fv(U.uMVP, false, M); gl.uniform1i(U.uMode, mode); cull ? gl.enable(gl.CULL_FACE) : gl.disable(gl.CULL_FACE); gl.drawArrays(gl.TRIANGLES, 0, 6); };

      const frame = now => {
        if (st.dead) return;
        const dt = Math.min((now - st.lt) / 1000, .1) || 0; st.lt = now; st.t += dt;
        const e = reduced ? 1 : 1 - Math.exp(-dt * 9);
        st.rotY += (st.tY - st.rotY) * e; st.rotX += (st.tX - st.rotX) * e;
        const PV = mul(persp(Math.PI / 6, cv.width / cv.height, .1, 200), tr(0, 0, -dist));
        const R = mul(rx(st.rotX), ry(st.rotY)), M = mul(PV, R);
        gl.uniform3f(U.uCam, R[2] * dist, R[6] * dist, R[10] * dist);
        gl.uniform1f(U.uTime, reduced ? 0 : st.t);
        bind('tA', T0.A, 0); bind('tB', T0.B, 1); bind('tM', T0.M, 2); bind('tFA', T0.FA, 3); bind('tFB', T0.FB, 4); bind('tBack', T0.back, 5);
        gl.uniform3fv(U.uTint, look.tint);
        gl.uniform1f(U.uHolo, look.holo); gl.uniform1f(U.uFoil, look.foil); gl.uniform1f(U.uSpark, look.spark);
        gl.uniform1f(U.uGlare, look.glare); gl.uniform1f(U.uScan, look.scan);
        gl.uniform1f(U.uDual, dual ? 1 : 0); gl.uniform1f(U.uFlip, d.flipAt || 15); gl.uniform1f(U.uBand, look.band || 2);
        gl.uniform1f(U.uForce, st.force);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        for (let k = 1; k <= 5; k++) quad(mul(M, tr(0, 0, -.006 * k)), 1, false);   // 卡的厚度
        quad(mul(M, mul(tr(0, 0, -.036), ry(Math.PI))), 2, true);                     // 背面
        quad(M, 0, true);
        /* 現在轉了幾度(正面那一側),給外面換「第一／第二型態」的字 */
        const ang = Math.round(Math.abs((st.rotY - (st.flipped ? Math.PI : 0)) * 180 / Math.PI) * 10) / 10;
        if (ang !== st.lastAng) { st.lastAng = ang; if (hooks.onAngle) hooks.onAngle(ang, st.flipped); }
        st.raf = requestAnimationFrame(frame);
      };

      /* 跟著滑鼠／手指:位置對應角度(放開手指就慢慢回正) */
      const base = () => (st.flipped ? Math.PI : 0);
      const move = e => {
        const r = stage.getBoundingClientRect();
        const mx = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
        const my = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
        st.tY = base() + (mx - .5) * 2 * MAX_Y; st.tX = (my - .5) * 2 * MAX_X;
      };
      const leave = () => { st.tY = base(); st.tX = 0; };
      const key = e => {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        e.preventDefault();
        st.tY = Math.max(base() - MAX_Y, Math.min(base() + MAX_Y, st.tY + (e.key === 'ArrowLeft' ? -.06 : .06)));
      };
      stage.addEventListener('pointermove', move);
      stage.addEventListener('pointerdown', move);
      stage.addEventListener('pointerleave', leave);
      stage.addEventListener('keydown', key);
      const lost = e => { e.preventDefault(); ctl.destroy(); if (hooks.onLost) hooks.onLost(); };
      cv.addEventListener('webglcontextlost', lost);

      const swap = (k, src) => {
        if (st.dead || !src) return Promise.resolve(false);
        return new Promise(res => {
          const img = new Image();
          img.onload = () => {
            if (st.dead) return res(false);
            const old = T0[k];
            T0[k] = paint(x => cover(x, img));
            if (k === 'A' && !dual) T0.B = T0.A;
            if (old && old !== T0.A && old !== T0.B) gl.deleteTexture(old);
            res(true);
          };
          img.onerror = () => res(false);
          img.src = src;
        });
      };

      const ctl = {
        canvas: cv,
        setArt(side, src) { return swap(side === 'b' ? 'B' : 'A', src); },
        /* -1 = 跟著角度;0 / 1 = 固定看某一型態 */
        force(v) { st.force = v; },
        flip() { st.flipped = !st.flipped; st.tY = base(); st.tX = 0; return st.flipped; },
        get flipped() { return st.flipped; },
        get angle() { return st.lastAng; },
        /* 測試與鍵盤用:直接轉到某個角度(度) */
        turn(deg) { st.tY = base() + deg * Math.PI / 180; },
        destroy() {
          if (st.dead) return;
          st.dead = true;
          cancelAnimationFrame(st.raf);
          if (ro) ro.disconnect();
          stage.removeEventListener('pointermove', move);
          stage.removeEventListener('pointerdown', move);
          stage.removeEventListener('pointerleave', leave);
          stage.removeEventListener('keydown', key);
          cv.removeEventListener('webglcontextlost', lost);
          texs.forEach(t => gl.deleteTexture(t));
          const ext = gl.getExtension('WEBGL_lose_context');
          if (ext) ext.loseContext();
          cv.remove();
        }
      };
      st.raf = requestAnimationFrame(frame);
      return ctl;
    }
  };
})();

/* ---------- 接進 CardGame 的「拿起來看」 ---------- */
(function hookViewer() {
  const G = CardGame;
  const view = G.view3d, closeLayer = G.closeLayer, closeViewer = G.closeViewer, toggle = G.toggleForm;
  const drop = () => { if (G.viewing && G.viewing.holo) { G.viewing.holo.destroy(); G.viewing.holo = null; } };

  G.view3d = function (code, opt) {
    view.call(this, code, opt);
    const v = this.viewing;
    if (!v || !CardHolo.ok()) return;
    const stage = document.getElementById('cgStage'), card = document.getElementById('cgViewCard');
    if (!stage || !card) return;
    const info = this.info[v.pack] || {};
    const meta = (info.cards || {})[v.no] || {};
    const ctl = CardHolo.mount(stage, {
      tier: v.tier, tierName: CARD_TIERS[v.tier].name,
      name: this.cardName(v.pack, v.no), en: meta.en ? String(meta.en).toUpperCase() : '', text: meta.zh || '',
      pack: `${v.pack} · ${this.packName(v.pack)}`, code: v.code, no: v.no === 'X' ? '★' : v.no,
      forms: v.forms, flipAt: CardCodes.flipAt[v.tier], back: CardHolo.BACKS.includes(info.back) ? info.back : 'crest'
    }, {
      onAngle: (ang, flipped) => {
        if (!this.viewing || this.viewing.holo !== ctl || !v.forms || v.forced || flipped) return;
        this.setForm(ang >= CardCodes.flipAt[v.tier]);
      },
      onLost: () => { if (this.viewing) this.viewing.holo = null; stage.classList.remove('is-holo'); }
    });
    if (!ctl) return;
    v.holo = ctl;
    stage.classList.add('is-holo');
    stage.tabIndex = 0;
    stage.setAttribute('aria-label', '移動滑鼠或手指轉動卡片,左右方向鍵也可以');
    /* 卡圖:跟原本的 DOM 卡同一個來源(有快取,不會再下載一次) */
    CardApi.art(v.pack, v.no, '', info.ver).then(src => ctl.setArt('a', src));
    if (v.forms) CardApi.art(v.pack, v.no, 'b', info.ver).then(src => ctl.setArt('b', src));
    /* 翻到背面看卡背 */
    const foot = this.layer && [...this.layer.querySelectorAll('.cg-view-info')].pop();
    const closeBtn = foot && [...foot.querySelectorAll('.btn-accent')].pop();
    if (closeBtn) {
      closeBtn.insertAdjacentHTML('beforebegin', '<button class="btn btn-ghost" id="cgBackBtn" onclick="CardGame.flipBack()">看背面</button>');
    }
  };

  G.flipBack = function () {
    const v = this.viewing;
    if (!v || !v.holo) return;
    const back = v.holo.flip();
    const b = document.getElementById('cgBackBtn');
    if (b) b.textContent = back ? '看正面' : '看背面';
  };

  G.toggleForm = function () {
    toggle.call(this);
    const v = this.viewing;
    if (v && v.holo) v.holo.force(v.flip ? 1 : 0);
  };

  G.closeViewer = function () { drop(); return closeViewer.apply(this, arguments); };
  G.closeLayer = function () { drop(); return closeLayer.apply(this, arguments); };
})();
