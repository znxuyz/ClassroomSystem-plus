/* ============================================
   島上的建築內部 · 2.5D 插畫(3.46.0)
   ────────────────────────────────────────────
   測驗(學習塔)、積木冒險、蜂巢戰紀、作業(交作品佈告欄)的背景。
   一張 SVG(viewBox 1600×900,preserveAspectRatio slice 蓋滿)分遠景、近景兩層,
   滑鼠移動時兩層差一點點位移(視差)。沒有 WebGL、沒有動畫迴圈,舊電腦也順。
   3D 房間畫不出來時,3D 那幾頁也退回這裡(用 FALLBACK 的色調)。
   插畫裡不放任何可以點的東西 —— 可以點的都是上面那一頁原本的按鈕。
============================================ */
const ScenePaint = (() => {
  const g = (id, stops, x2 = 0, y2 = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`;
  const rg = (id, stops, cx = 0.5, cy = 0.5, r = 0.5) => `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</radialGradient>`;
  /* 固定種子:每次畫出來都一樣,不會一換頁書架就變 */
  const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
  const books = (x, y, w, h, rows, rnd) => {
    let o = ''; const C = ['#8a3b2e', '#2e5a7a', '#c9a24a', '#3f6b3a', '#6b3f7a', '#a85a2a'];
    for (let r = 0; r < rows; r++) {
      let cx = x + 8; const yy = y + r * (h / rows), bh = h / rows - 16;
      o += `<rect x="${x}" y="${yy + bh + 4}" width="${w}" height="10" fill="#2e1a0e"/>`;
      while (cx < x + w - 24) { const bw = 14 + rnd() * 18, hh = bh * (0.7 + rnd() * 0.3); o += `<rect x="${cx}" y="${yy + bh - hh + 4}" width="${bw}" height="${hh}" rx="2" fill="${C[Math.floor(rnd() * C.length)]}"/>`; cx += bw + 3; }
    }
    return o;
  };

  /* far:遠景(牆、窗、遠處的東西);near:近景(地板、桌子、前面的東西) */
  const PAINT = {
    quiz() {
      const rnd = seeded(7);
      return {
        far: `<defs>${g('sqw', [[0, '#3b2f4a'], [1, '#1f1a2b']])}${g('sqs', [[0, '#7fd0ff'], [1, '#2a5a9a']])}${rg('sqg', [[0, '#ffe7a8', 0.75], [1, '#ffe7a8', 0]])}</defs>
          <rect width="1600" height="900" fill="url(#sqw)"/>
          ${[180, 520, 1080, 1420].map(x => `<g><rect x="${x - 70}" y="110" width="140" height="300" rx="70" fill="url(#sqs)"/><path d="M${x - 70} 260h140M${x} 110v300" stroke="#2b2238" stroke-width="10"/><rect x="${x - 82}" y="100" width="164" height="320" rx="82" fill="none" stroke="#8b7a96" stroke-width="16"/></g>`).join('')}
          ${[[20, 430], [1280, 430]].map(([x, y]) => `<g><rect x="${x}" y="${y}" width="300" height="320" fill="#4a2c18"/>${books(x + 12, y + 10, 276, 300, 3, rnd)}</g>`).join('')}
          <circle cx="800" cy="420" r="340" fill="url(#sqg)"/>`,
        near: `<defs>${g('sqf', [[0, '#6b4a30'], [1, '#3a2618']])}</defs><ellipse cx="800" cy="900" rx="980" ry="200" fill="url(#sqf)"/>
          <g transform="translate(800 760)" opacity=".9"><ellipse cx="0" cy="-30" rx="150" ry="26" fill="none" stroke="#ffe08a" stroke-width="5"/><ellipse cx="0" cy="-66" rx="96" ry="16" fill="none" stroke="#9af0ff" stroke-width="4"/></g>`
      };
    },
    blocks() {
      return {
        far: `<defs>${g('sbw', [[0, '#1e3a5a'], [1, '#132438']])}</defs><rect width="1600" height="900" fill="url(#sbw)"/>
          ${Array.from({ length: 31 }, (_, k) => `<path d="M0 ${k * 30}H1600" stroke="#2f557c" stroke-width="1" opacity=".5"/>`).join('')}${Array.from({ length: 54 }, (_, k) => `<path d="M${k * 30} 0V900" stroke="#2f557c" stroke-width="1" opacity=".5"/>`).join('')}
          ${[[160, 220], [1380, 260], [1300, 620]].map(([x, y]) => `<g transform="translate(${x} ${y})" opacity=".55"><rect x="-70" y="-56" width="140" height="112" rx="10" fill="#1c2733" stroke="#8fd0ff" stroke-width="3"/>${[0, 1, 2, 3, 4].map(r => [0, 1, 2, 3, 4].map(c => `<rect x="${-46 + c * 20}" y="${-42 + r * 18}" width="10" height="10" rx="2" fill="${(r * 5 + c) % 3 ? '#2f557c' : '#ff5a4a'}"/>`).join('')).join('')}</g>`).join('')}
          <path d="M120 520 L380 420 L300 300 L560 220" fill="none" stroke="#f2c14e" stroke-width="12" stroke-linecap="round" stroke-linejoin="round" opacity=".25"/>`,
        near: `<rect y="790" width="1600" height="110" fill="#6b4a30"/><rect x="0" y="770" width="1600" height="26" fill="#8a6038"/>
          ${[[260, 760, '#f2c14e'], [330, 760, '#4aa3e0'], [1260, 760, '#5ac06a'], [1330, 760, '#d9576b']].map(([x, y, c]) => `<rect x="${x}" y="${y - 40}" width="60" height="40" rx="6" fill="${c}"/><rect x="${x + 12}" y="${y - 50}" width="14" height="10" rx="3" fill="${c}"/>`).join('')}`
      };
    },
    war() {
      let far = `<defs>${g('sww', [[0, '#5a3a14'], [1, '#2a1a08']])}${rg('swg', [[0, '#ffcf5a', 0.4], [1, '#ffcf5a', 0]])}</defs><rect width="1600" height="900" fill="url(#sww)"/>`;
      for (let y = 0; y < 14; y++) for (let x = 0; x < 22; x++) { const cx = x * 80 + (y % 2) * 40, cy = y * 70; far += `<path d="M${cx} ${cy - 40}l35 20v40l-35 20-35-20v-40Z" fill="#7a5420" stroke="#4a3010" stroke-width="4" opacity="${0.35 + ((x * 7 + y * 3) % 5) * 0.08}"/>`; }
      far += `<circle cx="800" cy="420" r="560" fill="url(#swg)"/>`;
      return {
        far,
        near: [[150, 140], [1440, 180], [110, 780], [1480, 760]].map(([x, y]) => `<g opacity=".85"><path d="M${x} ${y} q30 -40 60 0 q-30 40 -60 0Z" fill="#ffd66b"/><circle cx="${x + 30}" cy="${y}" r="9" fill="#3a2a10"/></g>`).join('')
      };
    },
    homework() {
      return {
        far: `<defs>${g('shw', [[0, '#cfe8d8'], [1, '#a9cdb6']])}${g('shc', [[0, '#c9925a'], [1, '#a8723e']])}</defs>
          <rect width="1600" height="900" fill="url(#shw)"/>
          <rect x="140" y="230" width="1320" height="520" rx="14" fill="#6b4128"/><rect x="164" y="254" width="1272" height="472" fill="url(#shc)"/>
          ${Array.from({ length: 90 }, (_, k) => `<circle cx="${180 + (k * 97) % 1240}" cy="${270 + (k * 53) % 440}" r="2.5" fill="#8a5a30" opacity=".6"/>`).join('')}
          <path d="M110 230 L800 120 L1490 230Z" fill="#c8503a" stroke="#8a3020" stroke-width="8"/><rect x="730" y="150" width="140" height="44" rx="8" fill="#fff4dc" stroke="#8a5a34" stroke-width="4"/>
          ${[[240, 300, -4], [1250, 320, 5], [260, 560, 3], [1230, 580, -3]].map(([x, y, r]) => `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="-60" y="-70" width="120" height="150" fill="#fffbe9"/><circle cx="0" cy="-62" r="7" fill="#d9576b"/><path d="M-40 -30h80M-40 -6h70M-40 18h76" stroke="#b8a88e" stroke-width="5"/></g>`).join('')}`,
        near: `<rect y="770" width="1600" height="130" fill="#7a5a3a"/>${[0, 1, 2, 3, 4, 5, 6, 7, 8].map(k => `<rect x="${k * 190}" y="770" width="5" height="130" fill="#5a3a20" opacity=".4"/>`).join('')}`
      };
    }
  };
  /* 3D 畫不出來時,3D 那幾頁用的色調(簡單的牆與地板) */
  const FALLBACK = { achieve: ['#6e2a32', '#3a1418'], room: ['#e9d3a8', '#a8794a'], fruit: ['#2f4a46', '#1c2e2c'],
                     prize: ['#f3d9b0', '#a8723e'], rank: ['#ffb86a', '#6a5ab8'], arcade: ['#3a2a48', '#1c1424'], help: ['#8fd4f0', '#2a9ab8'] };
  function paintOf(scene) {
    if (PAINT[scene]) return PAINT[scene]();
    const [a, b] = FALLBACK[scene] || ['#4a3a30', '#2a1e18'];
    return { far: `<defs>${g('sfb', [[0, a], [1, b]])}</defs><rect width="1600" height="900" fill="url(#sfb)"/>`, near: `<rect y="760" width="1600" height="140" fill="${b}" opacity=".7"/>` };
  }

  function mount(host, scene) {
    const p = paintOf(scene);
    host.innerHTML = `<div class="scn-paint">
      <svg class="scn-far" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">${p.far}</svg>
      <svg class="scn-near" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">${p.near}</svg></div>`;
    const far = host.querySelector('.scn-far'), near = host.querySelector('.scn-near');
    let fine = false, still = false;
    try { fine = matchMedia('(pointer: fine)').matches; still = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { /* 舊瀏覽器 */ }
    const move = e => {
      const dx = e.clientX / innerWidth - 0.5, dy = e.clientY / innerHeight - 0.5;
      far.style.transform = `translate(${dx * -10}px, ${dy * -6}px)`;
      near.style.transform = `translate(${dx * -22}px, ${dy * -12}px)`;
    };
    if (fine && !still) addEventListener('pointermove', move, { passive: true });
    return { dispose() { removeEventListener('pointermove', move); host.innerHTML = ''; }, webgl: false };
  }

  return { mount, PAINT };
})();
