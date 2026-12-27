/* ============================================
   方案 B:2.5D 場景(效能優先)
   ────────────────────────────────────────────
   每棟建築裡是一張分層的 SVG 插畫(遠景、中景、近景),滑鼠/手指移動時微微視差;
   可以點的東西(卷軸、關卡石、徽章、果實、家具、頒獎台、傳送門、告示)是放在插畫上的 HTML 按鈕。
   沒有 WebGL,學校的舊電腦也跑得動;島上本身還是 3D。
============================================ */
const StageB = (() => {
  let root = null, bg = null, spotsEl = null, onPick = null, scene = '', move = null;
  const { esc, ic } = UI;
  const W = 1600, Hh = 900;

  /* ---------- 插畫(viewBox 1600×900) ---------- */
  const g = (id, stops, x2 = 0, y2 = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`;
  const rg = (id, stops, cx = 0.5, cy = 0.5, r = 0.5) => `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</radialGradient>`;
  const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(7);
  const books = (x, y, w, h, rows) => { let o = ''; const C = ['#8a3b2e', '#2e5a7a', '#c9a24a', '#3f6b3a', '#6b3f7a', '#a85a2a']; for (let r = 0; r < rows; r++) { let cx = x + 8; const yy = y + r * (h / rows); o += `<rect x="${x}" y="${yy + h / rows - 10}" width="${w}" height="10" fill="#5a3520"/>`; while (cx < x + w - 14) { const bw = 10 + rnd() * 14, bh = h / rows - 18 - rnd() * 20; o += `<rect x="${cx}" y="${yy + h / rows - 10 - bh}" width="${bw}" height="${bh}" rx="2" fill="${C[Math.floor(rnd() * C.length)]}"/><rect x="${cx + 2}" y="${yy + h / rows - 10 - bh + 8}" width="${bw - 4}" height="3" fill="#f2d18a" opacity=".6"/>`; cx += bw + 2; } } return o; };
  const BK_POS = [[300, 650], [520, 520], [330, 390], [620, 290], [880, 420]];   // 積木工坊五關的位置(插畫座標)
  const PAINT = {
    quiz: () => `<defs>${g('qw', [[0, '#3b2f4a'], [1, '#1f1a2b']])}${g('qf', [[0, '#6b4a30'], [1, '#3a2618']])}${rg('qg', [[0, '#ffe7a8', .9], [1, '#ffe7a8', 0]])}${g('qs', [[0, '#7fd0ff'], [1, '#2a5a9a']])}</defs>
      <rect width="1600" height="900" fill="url(#qw)"/>
      ${[200, 560, 1040, 1400].map(x => `<g><rect x="${x - 70}" y="120" width="140" height="300" rx="70" fill="url(#qs)"/><path d="M${x - 70} 270h140M${x} 120v300" stroke="#2b2238" stroke-width="10"/><rect x="${x - 82}" y="110" width="164" height="320" rx="82" fill="none" stroke="#8b7a96" stroke-width="16"/></g>`).join('')}
      ${[[40, 420], [1260, 420]].map(([x, y]) => `<g><rect x="${x}" y="${y}" width="300" height="300" fill="#4a2c18"/>${books(x + 12, y + 10, 276, 280, 3)}</g>`).join('')}
      <ellipse cx="800" cy="860" rx="900" ry="160" fill="url(#qf)"/>
      <ellipse cx="800" cy="700" rx="420" ry="90" fill="#2d2240" opacity=".55"/>
      <circle cx="800" cy="520" r="260" fill="url(#qg)"/>
      <g transform="translate(800 640)"><path d="M-60 0h120l-30 120h-60Z" fill="#6b4a30"/><path d="M-90 -10h180l-20 30h-140Z" fill="#8a6038"/><ellipse cx="0" cy="-40" rx="110" ry="22" fill="none" stroke="#ffe08a" stroke-width="5" opacity=".9"/><ellipse cx="0" cy="-70" rx="70" ry="14" fill="none" stroke="#9af0ff" stroke-width="4" opacity=".8"/></g>`,
    logic: () => {
      const reg = [['學園', '#bfe3a0', '#8cc070'], ['淺山森林', '#7fbf6a', '#4f8a3e'], ['霧林溪谷', '#9fc3b8', '#6a9a8e'], ['海岸濕地', '#e8d9a0', '#7cc9d0'], ['高山雲海', '#c8d4e0', '#8a9ab0']];
      let o = `<defs>${g('lsea', [[0, '#5ab8d0'], [1, '#2a7a9a']])}${g('lpar', [[0, '#f6e7c4'], [1, '#e9d2a2']])}</defs><rect width="1600" height="900" fill="url(#lsea)"/><rect x="30" y="40" width="1540" height="820" rx="30" fill="url(#lpar)" stroke="#8a6038" stroke-width="10"/>`;
      reg.forEach(([n, c1, c2], i) => { const x = 60 + i * 296; o += `<path d="M${x} 80 h296 v740 h-296Z" fill="${c1}" opacity=".9"/><path d="M${x} 80 h296 v740 h-296Z" fill="none" stroke="#fff" stroke-dasharray="10 10" opacity=".5"/><text x="${x + 148}" y="140" text-anchor="middle" font-family="Huninn, sans-serif" font-size="34" font-weight="700" fill="#4a2e18">${n}</text>`;
        for (let k = 0; k < 14; k++) { const px = x + 20 + rnd() * 256, py = 180 + rnd() * 620; if (i === 0) o += `<g transform="translate(${px} ${py})"><rect x="-16" y="-14" width="32" height="24" fill="#f4ead6"/><path d="M-22 -12 0 -32 22 -12Z" fill="#c8503a"/></g>`; else if (i === 1) o += `<g transform="translate(${px} ${py})"><rect x="-3" y="0" width="6" height="16" fill="#6b4128"/><circle r="18" cy="-8" fill="${c2}"/></g>`; else if (i === 2) o += `<ellipse cx="${px}" cy="${py}" rx="40" ry="12" fill="#fff" opacity=".45"/>`; else if (i === 3) o += `<path d="M${px - 30} ${py} q15 -10 30 0 t30 0" stroke="#3aa0c0" stroke-width="5" fill="none"/>`; else o += `<path d="M${px - 30} ${py + 20} L${px} ${py - 30} L${px + 30} ${py + 20}Z" fill="${c2}"/><path d="M${px - 10} ${py - 14} L${px} ${py - 30} L${px + 10} ${py - 14}Z" fill="#fff"/>`; }
      });
      return o + `<path id="lpath" d="${pathD()}" fill="none" stroke="#8a6038" stroke-width="12" stroke-dasharray="2 20" stroke-linecap="round" opacity=".7"/>`;
    },
    achieve: () => `<defs>${g('aw', [[0, '#5a3a28'], [1, '#3a2418']])}${g('af', [[0, '#8a5a38'], [1, '#4a2e1c']])}${rg('al', [[0, '#fff2c8', .55], [1, '#fff2c8', 0]], .5, 0, .7)}</defs>
      <rect width="1600" height="900" fill="url(#aw)"/>${[0, 1, 2, 3, 4, 5, 6, 7].map(k => `<rect x="${k * 200}" y="0" width="14" height="760" fill="#2a1810" opacity=".5"/>`).join('')}
      <rect x="60" y="120" width="1020" height="600" rx="16" fill="#6e2a32" stroke="#e3b45a" stroke-width="10"/><rect x="80" y="140" width="980" height="560" rx="10" fill="#7d3039"/>
      <rect y="760" width="1600" height="140" fill="url(#af)"/><rect width="1600" height="900" fill="url(#al)"/>
      ${[180, 560, 940].map(x => `<path d="M${x} 0 L${x - 80} 300 L${x + 80} 300Z" fill="#fff6d0" opacity=".08"/>`).join('')}`,
    fruit: () => `<defs>${g('fw', [[0, '#2f4a46'], [1, '#1c2e2c']])}${g('fc', [[0, '#9a6338'], [1, '#5a3520']])}${rg('fg', [[0, '#a8fff0', .5], [1, '#a8fff0', 0]])}</defs>
      <rect width="1600" height="900" fill="url(#fw)"/>${[0, 1, 2, 3].map(r => `<rect x="60" y="${260 + r * 140}" width="1020" height="18" rx="4" fill="#8a5a34"/><rect x="60" y="${278 + r * 140}" width="1020" height="8" fill="#4a2c18" opacity=".6"/>`).join('')}
      <rect x="40" y="170" width="22" height="590" fill="#6b4128"/><rect x="1078" y="170" width="22" height="590" fill="#6b4128"/><path d="M30 170h1080l-40-40H70Z" fill="#9a6338"/>
      <rect y="760" width="1600" height="140" fill="url(#fc)"/><circle cx="560" cy="420" r="520" fill="url(#fg)"/>
      ${[[1300, 300], [1450, 520], [1240, 640]].map(([x, y]) => `<g opacity=".7"><circle cx="${x}" cy="${y}" r="60" fill="none" stroke="#7fffe8" stroke-width="2"/><circle cx="${x}" cy="${y}" r="6" fill="#bfffef"/></g>`).join('')}`,
    room: () => `<defs>${g('rw', [[0, '#e9d3a8'], [1, '#c9a874']])}${g('rf', [[0, '#a8794a'], [1, '#6b4a2a']])}</defs>
      <rect width="1600" height="900" fill="url(#rw)"/><rect y="700" width="1600" height="200" fill="url(#rf)"/>
      ${[0, 1, 2, 3, 4, 5, 6, 7, 8].map(k => `<rect x="${k * 180}" y="700" width="4" height="200" fill="#5a3a20" opacity=".4"/>`).join('')}
      <rect x="250" y="350" width="420" height="16" fill="#7a4a2a"/><rect x="250" y="490" width="420" height="16" fill="#7a4a2a"/><rect x="250" y="630" width="420" height="16" fill="#7a4a2a"/>
      <g transform="translate(860 230)"><path d="M0 120 L180 30 L360 120 L360 380 L180 470 L0 380Z" fill="#f6e9cf" stroke="#8a6038" stroke-width="6"/><path d="M0 120 L180 210 L360 120 M180 210 L180 470" stroke="#8a6038" stroke-width="4" fill="none"/><path d="M0 380 L180 470 L360 380 L180 290Z" fill="#c99b66"/></g>
      <path d="M60 760h560l-30 40H90Z" fill="#5a3520"/><rect x="70" y="720" width="540" height="40" fill="#8a5a34"/>`,
    rank: () => `<defs>${g('ks', [[0, '#ffb86a'], [.5, '#ff8aa0'], [1, '#6a5ab8']])}${g('kg', [[0, '#d9d0c0'], [1, '#a89880']])}</defs>
      <rect width="1600" height="900" fill="url(#ks)"/><circle cx="560" cy="300" r="140" fill="#fff3c0" opacity=".8"/>
      ${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(k => `<path d="M${k * 170} 0 L${k * 170 + 50} 0 L${k * 170 + 25} 220Z" fill="${['#d9576b', '#f2c14e', '#1b8d8a'][k % 3]}" opacity=".85"/>`).join('')}
      <path d="M0 560 Q800 470 1600 560 V900 H0Z" fill="url(#kg)"/>${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(k => `<circle cx="${80 + k * 130}" cy="${600 + (k % 3) * 18}" r="${26 + (k % 2) * 6}" fill="#6a5a50" opacity=".55"/>`).join('')}
      <ellipse cx="560" cy="760" rx="420" ry="60" fill="#8a7a68" opacity=".6"/>`,
    arcade: () => `<defs>${g('gw2', [[0, '#3a2a48'], [1, '#1c1424']])}${g('gf2', [[0, '#5a4a40'], [1, '#2a201a']])}</defs>
      <rect width="1600" height="900" fill="url(#gw2)"/>${[0, 1, 2, 3, 4, 5].map(k => `<rect x="${60 + k * 210}" y="80" width="40" height="660" fill="#4a3a52"/>`).join('')}
      <rect y="740" width="1600" height="160" fill="url(#gf2)"/>${[200, 560, 920].map(x => `<g><rect x="${x - 6}" y="200" width="12" height="40" fill="#6b4128"/><circle cx="${x}" cy="190" r="14" fill="#ffb84a"/><circle cx="${x}" cy="190" r="40" fill="#ffb84a" opacity=".2"/></g>`).join('')}
      `,
    help: () => `<defs>${g('hs', [[0, '#8fd4f0'], [1, '#d9f2f8']])}${g('hsea', [[0, '#2a9ab8'], [1, '#1a6a8a']])}</defs>
      <rect width="1600" height="900" fill="url(#hs)"/><rect y="600" width="1600" height="300" fill="url(#hsea)"/>
      <g transform="translate(1380 260)"><rect x="-30" y="0" width="60" height="280" fill="#f4f0e8"/><rect x="-30" y="60" width="60" height="40" fill="#d9576b"/><rect x="-30" y="160" width="60" height="40" fill="#d9576b"/><rect x="-40" y="-40" width="80" height="44" fill="#ffe08a"/><path d="M-46 -40 L0 -80 L46 -40Z" fill="#c8503a"/></g>
      ${[0, 1, 2, 3, 4, 5].map(k => `<path d="M${k * 300} 600 q40 -16 80 0 t80 0" stroke="#fff" stroke-width="4" fill="none" opacity=".5"/>`).join('')}
      <rect x="60" y="640" width="1100" height="40" fill="#8a5a34"/>${[100, 400, 700, 1000].map(x => `<rect x="${x}" y="680" width="24" height="260" fill="#5a3520"/>`).join('')}
      <rect x="120" y="220" width="920" height="400" rx="14" fill="#a8794a" stroke="#6b4128" stroke-width="14"/><rect x="140" y="240" width="880" height="360" fill="#c99a62"/>
      <path d="M100 220 L580 150 L1060 220Z" fill="#c8503a" stroke="#8a3020" stroke-width="8"/>`,
    war: () => { let o = `<defs>${g('ww', [[0, '#5a3a14'], [1, '#2a1a08']])}${rg('wg', [[0, '#ffcf5a', .45], [1, '#ffcf5a', 0]])}</defs><rect width="1600" height="900" fill="url(#ww)"/>`;
      for (let y = 0; y < 12; y++) for (let x = 0; x < 22; x++) { const cx = x * 80 + (y % 2) * 40, cy = y * 70; o += `<path d="M${cx} ${cy - 40}l35 20v40l-35 20-35-20v-40Z" fill="#7a5420" stroke="#4a3010" stroke-width="4" opacity="${0.35 + ((x * 7 + y * 3) % 5) * 0.08}"/>`; }
      return o + `<circle cx="560" cy="450" r="520" fill="url(#wg)"/>${[[150, 120], [980, 140], [120, 780], [1000, 760]].map(([x, y]) => `<g opacity=".8"><path d="M${x} ${y} q30 -40 60 0 q-30 40 -60 0Z" fill="#ffd66b"/><circle cx="${x + 30}" cy="${y}" r="9" fill="#3a2a10"/></g>`).join('')}`; },
    homework: () => `<defs>${g('hw1', [[0, '#cfe8d8'], [1, '#a9cdb6']])}${g('hwc', [[0, '#c9925a'], [1, '#a8723e']])}</defs>
      <rect width="1600" height="900" fill="url(#hw1)"/><rect y="720" width="1600" height="180" fill="#7a5a3a"/>${[0, 1, 2, 3, 4, 5, 6, 7, 8].map(k => `<rect x="${k * 190}" y="720" width="5" height="180" fill="#5a3a20" opacity=".4"/>`).join('')}
      <rect x="160" y="220" width="840" height="460" rx="14" fill="#6b4128"/><rect x="184" y="244" width="792" height="412" fill="url(#hwc)"/>
      ${Array.from({ length: 60 }, (_, k) => `<circle cx="${200 + (k * 97) % 760}" cy="${260 + (k * 53) % 380}" r="2.5" fill="#8a5a30" opacity=".6"/>`).join('')}
      <path d="M140 220 L580 140 L1020 220Z" fill="#c8503a" stroke="#8a3020" stroke-width="8"/><rect x="520" y="160" width="120" height="40" rx="8" fill="#fff4dc" stroke="#8a5a34" stroke-width="4"/>
      <rect x="1120" y="420" width="260" height="300" fill="#8a5a34"/><rect x="1140" y="440" width="220" height="120" fill="#f4ead6"/><path d="M1150 470h200M1150 500h170M1150 530h190" stroke="#8a7a68" stroke-width="5"/>`,
    blocks: () => { const P = BK_POS.map(p => p.join(' ')).join(' L'); return `<defs>${g('bw', [[0, '#1e3a5a'], [1, '#132438']])}</defs><rect width="1600" height="900" fill="url(#bw)"/>
      ${Array.from({ length: 30 }, (_, k) => `<path d="M0 ${k * 30}H1600" stroke="#2f557c" stroke-width="1" opacity=".5"/>`).join('')}${Array.from({ length: 54 }, (_, k) => `<path d="M${k * 30} 0V900" stroke="#2f557c" stroke-width="1" opacity=".5"/>`).join('')}
      <rect y="760" width="1600" height="140" fill="#6b4a30"/><rect x="60" y="740" width="1040" height="30" fill="#8a6038"/>
      <path d="M${P}" fill="none" stroke="#f2c14e" stroke-width="16" stroke-linecap="round" stroke-linejoin="round" opacity=".35"/><path d="M${P}" fill="none" stroke="#fff4dc" stroke-width="5" stroke-dasharray="6 18" stroke-linecap="round"/>
`; },
    prize: () => `<defs>${g('pw', [[0, '#f3d9b0'], [1, '#d9b07a']])}${g('pc', [[0, '#a8723e'], [1, '#6b4128']])}</defs>
      <rect width="1600" height="900" fill="url(#pw)"/>${[0, 1].map(r => `<rect x="260" y="${330 + r * 170}" width="760" height="18" rx="4" fill="#8a5a34"/>`).join('')}
      <rect x="240" y="180" width="20" height="520" fill="#6b4128"/><rect x="1020" y="180" width="20" height="520" fill="#6b4128"/>
      <path d="M200 180 h880 l-30 -60 h-820Z" fill="#d9576b"/>${[0, 1, 2, 3, 4, 5, 6, 7].map(k => `<path d="M${230 + k * 105} 180 q52 50 105 0" fill="#fff" opacity=".85"/>`).join('')}
      <rect x="120" y="690" width="1040" height="210" fill="url(#pc)"/><rect x="100" y="672" width="1080" height="26" rx="6" fill="#c9925a"/>
      <g transform="translate(1260 520)"><rect x="-10" y="0" width="20" height="200" fill="#6b4128"/><circle r="70" fill="#f2c14e" stroke="#8a5a34" stroke-width="8"/><text y="12" text-anchor="middle" font-family="Huninn, sans-serif" font-size="40" font-weight="700" fill="#6b4128">獎</text></g>`,
    more: () => `<defs>${g('ms', [[0, '#9fd8ec'], [1, '#e8f6e0']])}</defs><rect width="1600" height="900" fill="url(#ms)"/><path d="M0 600 Q400 500 800 580 T1600 560 V900 H0Z" fill="#8cc070"/><path d="M0 680 Q500 620 1000 690 T1600 670 V900 H0Z" fill="#6aa856"/>`
  };
  /* 邏輯挑戰地圖:35 位夥伴沿著一條蛇形路排;回傳 SVG path 與每一點的位置 */
  function nodePos(list) {
    const pts = []; const per = { S0: [], S1: [], S2: [], S3: [], S4: [] }; list.forEach(n => per[n.stage].push(n));
    Object.keys(per).forEach((s, i) => { const L = per[s], x0 = 60 + i * 296; L.forEach((n, k) => { const row = Math.floor(k / 2), col = k % 2, rows = Math.ceil(L.length / 2); const y = 200 + (rows > 1 ? row / (rows - 1) : 0.5) * 580, x = x0 + 80 + (row % 2 ? 1 - col : col) * 136; pts.push({ n, x, y }); }); });
    return pts;
  }
  let lastNodes = [];
  function pathD() { return lastNodes.length ? 'M' + lastNodes.map(p => `${p.x} ${p.y}`).join(' L') : ''; }

  /* 家具的小圖(B 方案用 SVG 畫) */
  const FURN = {
    rug: '<ellipse cx="50" cy="66" rx="40" ry="16" fill="#d9576b"/><ellipse cx="50" cy="66" rx="28" ry="10" fill="#f2c14e"/>', bowl: '<path d="M22 54h56l-8 18H30Z" fill="#3aa0c0"/><ellipse cx="50" cy="54" rx="28" ry="7" fill="#f4d58a"/>',
    water: '<path d="M22 54h56l-8 18H30Z" fill="#6aa8d8"/><ellipse cx="50" cy="54" rx="28" ry="7" fill="#bfefff"/>', bed: '<rect x="14" y="50" width="72" height="22" rx="10" fill="#8a6ad8"/><rect x="18" y="44" width="30" height="14" rx="7" fill="#fff"/>',
    ball: '<circle cx="50" cy="56" r="20" fill="#d9576b"/><path d="M32 52q18 10 36 0" stroke="#fff" stroke-width="4" fill="none"/>', plant: '<path d="M36 60h28l-4 18H40Z" fill="#c8703a"/><circle cx="44" cy="44" r="12" fill="#4f8a3e"/><circle cx="58" cy="40" r="14" fill="#5aa04a"/>',
    toybox: '<rect x="22" y="40" width="56" height="34" rx="4" fill="#f2c14e"/><rect x="22" y="36" width="56" height="10" fill="#d9576b"/>', lamp: '<rect x="47" y="30" width="6" height="44" fill="#5a3520"/><path d="M34 34h32l-6-18H40Z" fill="#ffe08a"/>',
    shelf: '<rect x="26" y="18" width="48" height="60" fill="#8a5a34"/><rect x="30" y="24" width="40" height="14" fill="#2e5a7a"/><rect x="30" y="44" width="40" height="14" fill="#c9a24a"/>',
    forest: '<rect x="20" y="30" width="60" height="44" fill="#7a5a3a"/><path d="M14 32 50 10 86 32Z" fill="#4f8a3e"/>', sakura: '<rect x="20" y="30" width="60" height="44" fill="#f4e4d0"/><circle cx="50" cy="52" r="14" fill="#ffb8c8"/>',
    ocean: '<rect x="20" y="30" width="60" height="44" fill="#2a7a9a"/><circle cx="50" cy="52" r="12" fill="#bfefff"/>', night: '<rect x="20" y="30" width="60" height="44" fill="#1a1a3a"/><circle cx="60" cy="44" r="6" fill="#ffe08a"/><circle cx="36" cy="58" r="2" fill="#fff"/>'
  };

  function show(id, spots, pick) {
    scene = id; onPick = pick;
    if (id === 'logic') lastNodes = nodePos(spots);
    root.innerHTML = `<div class="b-scene"><svg class="b-bg" viewBox="0 0 ${W} ${Hh}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${PAINT[id]()}</svg><div class="b-spots"></div></div>`;
    bg = root.querySelector('.b-bg'); spotsEl = root.querySelector('.b-spots');
    const fb = fitBox(); if (fb) { bg.setAttribute('preserveAspectRatio', 'xMidYMid meet'); Object.assign(bg.style, { position: 'absolute', left: fb[0] + 'px', top: fb[1] + 'px', width: fb[2] + 'px', height: fb[3] + 'px' }); root.querySelector('.b-scene').style.background = scene === 'war' ? '#2a1a08' : '#2a7a9a'; }
    place(spots);
  }
  /* 把 1600×900 的插畫座標換成畫面上的位置(和 preserveAspectRatio slice 一樣的算法) */
  /* 邏輯挑戰的地圖在寬螢幕上要整張看得到:放在右邊面板的左邊(meet);其他場景鋪滿(slice) */
  const fitBox = () => { if (scene !== 'logic' && scene !== 'war') return null; const w = root.clientWidth, h = root.clientHeight;
    return innerWidth > 760 && innerWidth / innerHeight > 1.15 ? [16, 76, w - Math.min(400, w - 32) - 48, h - 76 - 96]
      : [8, 128, w - 16, Math.max(160, h - Math.min(h * 0.46, 9999) - 92 - 128 - 12)]; };   // 直拿:放在上半部,下面是進度面板
  function toScreen(x, y) {
    const b = fitBox();
    if (b) { const s = Math.min(b[2] / W, b[3] / Hh), ox = b[0] + (b[2] - W * s) / 2, oy = b[1] + (b[3] - Hh * s) / 2; return [ox + x * s, oy + y * s]; }
    const w = root.clientWidth, h = root.clientHeight, s = Math.max(w / W, h / Hh) * 1.08, ox = (w - W * s) / 2, oy = (h - Hh * s) / 2;
    return [ox + x * s, oy + y * s];
  }
  /* 寬螢幕:可以點的東西排在插畫裡對應的地方(牆面、架子、告示板),用插畫座標;窄螢幕排在上半部 */
  const AREA = { quiz: [200, 250, 1000, 560], achieve: [230, 300, 930, 600], fruit: [330, 215, 1010, 635], room: [330, 305, 600, 585], homework: [330, 340, 860, 560], prize: [360, 290, 920, 460], help: [330, 300, 900, 520], arcade: [300, 430, 900, 430], more: [200, 300, 900, 300] };
  const ROWS = { fruit: [215, 355, 495, 635], room: [305, 445, 585], prize: [290, 460] };
  function place(spots) {
    const wide = innerWidth > 760 && innerWidth / innerHeight > 1.15, right = wide ? 0.62 : 0.98, top = wide ? 0.16 : 0.2, bot = wide ? 0.84 : 0.5;
    const cell = (k, n, cols) => { const c = k % cols, r = Math.floor(k / cols), rows = Math.ceil(n / cols);
      const a = AREA[scene];
      if (wide && a) { const x = a[0] + (a[2] - a[0]) * (cols > 1 ? c / (cols - 1) : 0.5), y = ROWS[scene] && ROWS[scene][r] != null ? ROWS[scene][r] : a[1] + (a[3] - a[1]) * (rows > 1 ? r / (rows - 1) : 0.5); const [sx, sy] = toScreen(x, y); return [sx / root.clientWidth, sy / root.clientHeight]; }
      return [0.12 + (right - 0.22) * (cols > 1 ? c / (cols - 1) : 0.5), top + (bot - top) * (rows > 1 ? r / (rows - 1) : 0.5)]; };
    const html = [];
    if (scene === 'war') {   // 六角格:放在地圖框裡,大小跟著框
      const b = fitBox(), cx = b[0] + b[2] / 2, cy = b[1] + b[3] / 2, R = Math.min(b[2] / (Math.sqrt(3) * 7.6), b[3] / 11.8), sz = R * 1.72;
      spots.forEach(t => { const x = cx + R * Math.sqrt(3) * (t.q + t.r / 2), y = cy + R * 1.5 * t.r;
        html.push(`<button class="b-spot hx is-${t.state || 'new'}" style="left:${x}px;top:${y}px;--s:${sz}px;--c:${t.color || '#e9dcc0'}" data-id="${t.id}" aria-label="${esc(t.label)}${t.state === 'hot' ? ',可以進攻' : ''}"><span class="hx-in">${t.base ? '🏰' : t.prog ? `<i>${t.prog}/3</i>` : ''}</span></button>`); });
    } else if (scene === 'blocks') spots.forEach((s, k) => { const wd = innerWidth > 760 && innerWidth / innerHeight > 1.15, w = root.clientWidth, h = root.clientHeight, top = 150, bot = h - Math.min(h * 0.46, 9999) - 92 - 40;
      const [x, y] = wd ? toScreen(...BK_POS[k]) : [w * (0.14 + 0.72 * k / Math.max(1, spots.length - 1)), k % 2 ? top + (bot - top) * 0.25 : top + (bot - top) * 0.85];   // 直拿:排在上半部,一上一下
      html.push(`<button class="b-spot is-${s.state}" style="left:${x}px;top:${y}px" data-id="${s.id}" aria-label="${esc(s.label)}"><span class="bk-board ${s.state === 'lock' ? 'is-lock' : ''}">${s.state === 'lock' ? UI.ic('lock') : s.n}</span><span class="bk-stars">${'★'.repeat(s.stars)}${'☆'.repeat(3 - s.stars)}</span><span class="lbl">${esc(s.label)}${s.free ? '(隨時)' : ''}</span></button>${s.cur ? `<img class="lg-pet" src="${petImg(Mock.me.pet, Mock.stage())}" alt="" style="left:${x + 44}px;top:${y - 10}px">` : ''}`); });
    else if (scene === 'logic') lastNodes.forEach(p => { const [x, y] = toScreen(p.x, p.y), n = p.n; html.push(`<button class="b-spot is-${n.state || 'new'}" style="left:${x}px;top:${y}px" data-id="${n.id}" aria-label="${esc(n.label)}"><span class="lg-node ${n.state === 'done' ? 'is-done' : n.state === 'part' ? 'is-part' : ''}">${n.id.split('-')[1]}</span></button>${n.cur ? `<img class="lg-pet" src="${petImg(Mock.me.pet, Mock.stage())}" alt="" style="left:${x}px;top:${y - 18}px">` : ''}`); });
    else if (scene === 'rank') { const top3 = spots; html.push(`<div class="pd" style="left:${wide ? 32 : 50}%">${[1, 0, 2].map(k => top3[k] ? `<div class="n${top3[k].rank > 3 ? 3 : top3[k].rank}"><img src="${top3[k].img}" alt=""><span class="who">${esc(top3[k].label)}${top3[k].me ? '(我)' : ''}</span><div class="blk">${top3[k].rank}<span class="sc">${top3[k].score}</span></div></div>` : '').join('')}</div>`); }
    else spots.forEach((s, k) => {
      const cols = scene === 'achieve' ? Math.min(5, Math.ceil(Math.sqrt(spots.length * 1.6))) : scene === 'fruit' ? 6 : scene === 'room' ? 5 : scene === 'help' || scene === 'homework' ? 3 : scene === 'prize' ? 3 : Math.min(spots.length, 4);
      const [fx, fy] = cell(k, spots.length, Math.max(1, cols)), x = fx * root.clientWidth, y = fy * root.clientHeight;
      let inner = '';
      if (s.kind === 'scroll') inner = `<span class="b-scroll">${ic('scroll')}</span>`;
      else if (s.kind === 'badge') inner = TierFrame.html(s.tier, s.state === 'lock' ? '<span>?</span>' : badgeFace(s.b), { id: s.id, cls: s.state === 'lock' ? 'is-locked' : '' });
      else if (s.kind === 'fruit') inner = `<span class="b-item ${s.state === 'done' ? 'is-owned' : ''}" style="position:relative"><img src="${s.img}" alt=""></span>`;
      else if (s.kind === 'furn') inner = `<span class="b-item ${s.state === 'done' ? 'is-owned' : ''}" style="position:relative;background:radial-gradient(circle,#fff8e4,#f0d9a8 70%,transparent 72%)"><svg viewBox="0 0 100 90" width="72" height="66">${FURN[s.id] || ''}</svg></span>`;
      else if (s.kind === 'portal') inner = `<span class="gd-portal ${s.state === 'lock' ? 'is-off' : ''}" style="--c1:${s.c1};--c2:${s.c2}"></span>`;
      else if (s.kind === 'paper') inner = `<span class="nt hw-paper" style="width:min(170px, 27vw);--rot:${(k % 2 ? 1 : -1) * 2.5}deg"><b>${esc(s.label)}</b><small>${esc(s.tag)}</small></span>`;
      else if (s.kind === 'prize') inner = `<span class="b-item pz ${s.state === 'lock' ? 'is-out' : ''}" style="position:relative"><span style="font-size:46px;line-height:1">${s.icon}</span><em class="pz-tag">${s.price ? s.price + ' 點' : ''}${s.price && s.star ? ' / ' : ''}${s.star ? '★' + s.star : ''}</em></span>`;
      else if (s.kind === 'note') inner = `<span class="nt" style="width:150px;--rot:${(k % 2 ? 1 : -1) * 2}deg"><b>${esc(s.label)}</b><small>點一下看內容</small></span>`;
      html.push(`<button class="b-spot is-${s.state || 'new'} ${scene === 'achieve' ? 'bd ' + (s.state === 'lock' ? 'is-locked' : '') : ''}" style="left:${x}px;top:${y}px" data-id="${s.id}" aria-label="${esc(s.label)}">${inner}${s.kind === 'paper' ? '' : `<span class="lbl">${esc(s.label)}${s.state === 'lock' && scene === 'arcade' ? '(維護中)' : ''}</span>`}</button>`);
    });
    spotsEl.innerHTML = html.join('');
    spotsEl.querySelectorAll('[data-id]').forEach(b => b.addEventListener('click', () => onPick && onPick(b.dataset.id)));
    if (scene === 'room') drawRoom();
  }
  const badgeFace = b => D_BADGE_IDS.has(b.id) ? `<img class="bd-face" src="${ART}badges/badge-${b.id}.webp" alt="">` : `<span>${b.icon}</span>`;
  const D_BADGE_IDS = new Set(DEMO_DATA.schoolBadges.map(b => b.id));
  /* 家具工坊右邊的小房間:擺著已經有的家具;選到的那一件用金框標出來 */
  let roomSel = null;
  function drawRoom() {
    const old = root.querySelector('.b-roomprev'); if (old) old.remove();
    const [x, y] = toScreen(1040, 470), el = document.createElement('div'); el.className = 'b-roomprev';
    el.style.cssText = `position:absolute;left:${x}px;top:${y}px;transform:translate(-50%,-50%);display:grid;grid-template-columns:repeat(3,70px);gap:2px;pointer-events:none`;
    const ids = [...Mock.ownedRoom].filter(i => FURN[i] && !['forest', 'sakura', 'ocean', 'night'].includes(i)); if (roomSel && FURN[roomSel] && !ids.includes(roomSel)) ids.push(roomSel);
    el.innerHTML = ids.slice(0, 9).map(i => `<svg viewBox="0 0 100 90" width="70" height="63" style="${i === roomSel ? 'filter:drop-shadow(0 0 6px #f2c14e)' : ''}">${FURN[i]}</svg>`).join('');
    if (innerWidth > 760 && innerWidth / innerHeight > 1.15) root.querySelector('.b-scene').appendChild(el);
  }
  function select(id) { spotsEl && spotsEl.querySelectorAll('.b-spot').forEach(b => b.classList.toggle('is-sel', b.dataset.id === id)); if (scene === 'room') { roomSel = id; drawRoom(); } }

  return {
    mount(host) {
      root = document.createElement('div'); root.className = 'gw-stage'; host.appendChild(root);
      move = e => { if (!bg) return; const dx = (e.clientX / innerWidth - 0.5) * -18, dy = (e.clientY / innerHeight - 0.5) * -10; bg.style.transform = `translate(${dx}px, ${dy}px)`; };
      addEventListener('pointermove', move);
      this._rs = () => { if (scene && spotsEl) Demo.reopen(true); }; addEventListener('resize', this._rs);
    },
    show, select,
    dispose() { removeEventListener('pointermove', move); removeEventListener('resize', this._rs); if (root) root.remove(); root = bg = spotsEl = null; },
    info: () => ({ webgl: false })
  };
})();
