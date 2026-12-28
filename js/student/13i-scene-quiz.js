/* ============================================
   島上的測驗 · 學習塔(3.53.0,2.5D)
   ────────────────────────────────────────────
   使用者 12/27:學習塔、積木、蜂巢戰記、作業用 2.5D;「所有原本呆板的內容都要融入你的建築」。
   場景本身就是測驗頁:一座塔,每一份測驗是一層樓。每一層一扇拱窗,窗裡的光就是那份測驗的狀態
   (金光 = 可以作答、藍光 = 已交卷等公布、星星 = 成績出來了、木板釘起來 = 已結束),
   窗下一塊木牌寫測驗名、題數、截止和狀態。點一層樓跳出原本那張測驗卡
   (開始作答、重來、技能都是卡上原本的按鈕,不會替學生按)。
   塔比畫面高的時候上下捲;一進來停在最下面那一層可以作答的樓。
   資料:StudentApp.quizData()(js/student/02-tabs.js 的 quizItem,和原本那一頁同一份)。
   畫面全是 SVG 和 CSS,沒有 WebGL。
============================================ */
const SceneQuiz = (() => {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const still = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  const STATE = { open: '可以作答', done: '等成績', result: '成績出來了', closed: '已結束' };

  /* 遠景:黃昏的天空、遠處的島和海(固定不動,塔在前面捲) */
  const SKY = `<svg class="sq-sky" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>
      <linearGradient id="sqSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2c3f73"/><stop offset=".45" stop-color="#6f86c2"/><stop offset=".72" stop-color="#f2b98a"/><stop offset="1" stop-color="#ffd9a6"/></linearGradient>
      <radialGradient id="sqSun" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff3c8"/><stop offset=".35" stop-color="#ffd890" stop-opacity=".8"/><stop offset="1" stop-color="#ffb070" stop-opacity="0"/></radialGradient>
      <linearGradient id="sqSea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a7fb0"/><stop offset="1" stop-color="#2a4470"/></linearGradient></defs>
    <rect width="1600" height="900" fill="url(#sqSky)"/>
    ${Array.from({ length: 40 }, (_, i) => { const x = (i * 397) % 1600, y = (i * 211) % 330; return `<circle cx="${x}" cy="${y}" r="${1 + (i % 3) * 0.6}" fill="#fff" opacity="${0.25 + (i % 4) * 0.12}"/>`; }).join('')}
    <circle cx="1180" cy="610" r="260" fill="url(#sqSun)"/>
    <path d="M0 690 Q160 600 330 650 T640 640 Q760 590 900 660 T1220 650 Q1400 600 1600 660 V900 H0Z" fill="#8a7aa8" opacity=".55"/>
    <path d="M0 720 Q220 660 420 700 T860 700 Q1060 660 1260 706 T1600 700 V900 H0Z" fill="#5f5a88" opacity=".7"/>
    <rect y="735" width="1600" height="165" fill="url(#sqSea)"/>
    ${Array.from({ length: 18 }, (_, i) => `<path d="M${(i * 173) % 1560} ${760 + (i * 37) % 120}h${40 + (i % 4) * 22}" stroke="#ffe2b0" stroke-width="3" stroke-linecap="round" opacity=".35"/>`).join('')}
  </svg><i class="sq-cloud is-a"></i><i class="sq-cloud is-b"></i><i class="sq-cloud is-c"></i>`;

  /* 一層樓:石牆、腰線、拱窗(窗裡照狀態)、兩邊的小窗 */
  function floorSvg(y, fh, st, k) {
    const wy = y + fh * 0.12, wh = Math.min(170, fh * 0.48), ww = wh * 1.25, wx = 500 - ww / 2;
    const arch = `M${wx} ${wy + wh} V${wy + ww / 2} A${ww / 2} ${ww / 2} 0 0 1 ${wx + ww} ${wy + ww / 2} V${wy + wh} Z`;
    const glow = { open: 'url(#sqGlowOpen)', done: 'url(#sqGlowDone)', result: 'url(#sqGlowRes)', closed: '#241a14' }[st];
    let inside = '';
    /* 3.59.0:窗裡是畫的圖示(原本是表情符號,各家手機長得不一樣、看起來像貼上去的) */
    const ic = (body) => `<g transform="translate(500 ${wy + wh * 0.6}) scale(${(wh / 170).toFixed(3)})"><g class="sq-ico">${body}</g></g>`;   // 動畫的 transform 放在裡面那層,不會蓋掉位置
    if (st === 'open') inside = ic(ICON.scroll);
    if (st === 'done') inside = ic(ICON.letter);
    if (st === 'result') inside = ic(ICON.star);
    if (st === 'closed') inside = [0.3, 0.55, 0.8].map(f => `<rect x="${wx - 6}" y="${wy + wh * f - 12}" width="${ww + 12}" height="22" rx="4" fill="#6b4128" stroke="#3e2414" stroke-width="3" transform="rotate(${(f - 0.55) * 14} 500 ${wy + wh * f})"/>`).join('');
    const slit = x => `<rect x="${x - 12}" y="${wy + wh * 0.25}" width="24" height="${wh * 0.55}" rx="12" fill="${st === 'closed' ? '#241a14' : '#ffd88a'}" opacity="${st === 'closed' ? 1 : 0.55}"/>`;
    return `<g class="sq-floor is-${st}" data-k="${k}">
      <rect x="150" y="${y}" width="700" height="${fh}" fill="url(#${k % 2 ? 'sqBrickB' : 'sqBrick'})"/>${k % 3 === 2 ? `<rect x="150" y="${y}" width="700" height="${fh}" fill="#6a5a8a" opacity=".1"/>` : ''}<rect x="150" y="${y}" width="700" height="${fh}" fill="url(#sqRound)"/>
      ${floorDeco(y, fh, wy, wh, ww, k)}
      <path d="${arch}" fill="${glow}" stroke="#d9c7a3" stroke-width="16"/><path d="${arch}" fill="none" stroke="#7a6a58" stroke-width="5"/>
      ${inside}${slit(250)}${slit(750)}
      <rect x="120" y="${y + fh - 30}" width="760" height="30" rx="6" fill="#d9ccb4"/><rect x="120" y="${y + fh - 8}" width="760" height="8" fill="#8f7f68"/>
      <rect x="120" y="${y + fh - 30}" width="760" height="30" rx="6" fill="url(#sqLedge)"/>
    </g>`;
  }

  /* 窗裡的圖示(畫的):捲起來的考卷、蓋了蠟封的信、一顆金星 */
  const ICON = {
    scroll: `<rect x="-38" y="-40" width="76" height="80" rx="4" fill="#fbf0d2" stroke="#a07a40" stroke-width="4"/>
      <ellipse cx="0" cy="-42" rx="46" ry="10" fill="#e9d3a0" stroke="#a07a40" stroke-width="4"/><ellipse cx="0" cy="42" rx="46" ry="10" fill="#e9d3a0" stroke="#a07a40" stroke-width="4"/>
      ${[-22, -8, 6, 20].map(y => `<path d="M-24 ${y}h${y === 20 ? 30 : 48}" stroke="#8a6a3a" stroke-width="4" stroke-linecap="round" opacity=".7"/>`).join('')}
      <path d="M26 6l8 26-8-6-8 6z" fill="#c8323e"/><circle cx="26" cy="6" r="10" fill="#d9404c" stroke="#8a1e28" stroke-width="3"/>`,
    letter: `<rect x="-50" y="-34" width="100" height="68" rx="6" fill="#fff7e6" stroke="#8a6a44" stroke-width="4"/>
      <path d="M-50 -30 L0 6 L50 -30" fill="none" stroke="#8a6a44" stroke-width="4" stroke-linejoin="round"/>
      <path d="M-50 34 L-14 2 M50 34 L14 2" stroke="#c9b08a" stroke-width="3"/>
      <circle cx="0" cy="6" r="15" fill="#c8323e" stroke="#7a1820" stroke-width="3"/><path d="M-6 6h12M0 0v12" stroke="#ffd0c8" stroke-width="3" stroke-linecap="round"/>`,
    star: `<path d="M0 -52 L15 -16 L54 -14 L24 10 L34 48 L0 27 L-34 48 L-24 10 L-54 -14 L-15 -16 Z" fill="#ffd24a" stroke="#b0761a" stroke-width="5" stroke-linejoin="round"/>
      <path d="M0 -36 L9 -12 L34 -10 L14 4" fill="none" stroke="#fff6c8" stroke-width="5" stroke-linecap="round" opacity=".8"/>
      <circle cx="-10" cy="4" r="4" fill="#6a3a10"/><circle cx="10" cy="4" r="4" fill="#6a3a10"/><path d="M-8 16 q8 8 16 0" stroke="#6a3a10" stroke-width="3.5" fill="none" stroke-linecap="round"/>
      ${[[-62, -40], [60, -30], [-54, 40]].map(([x, y]) => `<path d="M${x} ${y - 9}v18M${x - 9} ${y}h18" stroke="#fff3b0" stroke-width="4" stroke-linecap="round"/>`).join('')}`
  };
  /* 3.59.0 每一層樓長得不一樣:輪流掛旗子、有小陽台、爬著常春藤、掛著盾牌(第幾層決定,不是亂數) */
  const BANNER = ['#d8444f', '#2f8a86', '#6a5ac8', '#e0a32a'];
  function floorDeco(y, fh, wy, wh, ww, k) {
    const kind = k % 4, c = BANNER[Math.floor(k / 4) % 4];
    if (kind === 0) return [330, 670].map(x => `<g><rect x="${x - 34}" y="${wy - 6}" width="68" height="8" rx="4" fill="#5a3a20"/>
      <path d="M${x - 28} ${wy} h56 v${wh * 0.78} l-28 -22 l-28 22 z" fill="${c}" stroke="#3a2010" stroke-width="3"/>
      <circle cx="${x}" cy="${wy + wh * 0.3}" r="12" fill="#ffe08a" opacity=".9"/></g>`).join('');
    if (kind === 1) { const by = wy + wh - 4; /* 3.60.1 陽台貼在窗台上(原本在窗下,被木牌蓋住) */ return `<g><rect x="${500 - ww / 2 - 40}" y="${by}" width="${ww + 80}" height="16" rx="4" fill="#bfae92" stroke="#7a6a58" stroke-width="3"/>
      ${Array.from({ length: 9 }, (_, i) => `<rect x="${500 - ww / 2 - 30 + i * (ww + 60) / 8 - 5}" y="${by - 34}" width="10" height="34" rx="3" fill="#d9ccb4" stroke="#7a6a58" stroke-width="2"/>`).join('')}
      <rect x="${500 - ww / 2 - 40}" y="${by - 42}" width="${ww + 80}" height="10" rx="4" fill="#d9ccb4" stroke="#7a6a58" stroke-width="2"/>
      ${[-1, 1].map(sx => `<circle cx="${500 + sx * (ww / 2 + 22)}" cy="${by - 50}" r="16" fill="#5fae55"/><circle cx="${500 + sx * (ww / 2 + 30)}" cy="${by - 58}" r="7" fill="#ff8fb0"/>`).join('')}</g>`; }
    if (kind === 2) return `<g fill="none" stroke="#3f7a3c" stroke-width="6" stroke-linecap="round">
      <path d="M170 ${y + fh} C200 ${y + fh * 0.7} 160 ${y + fh * 0.45} 210 ${y + fh * 0.2} S250 ${y + 10} 230 ${y}"/>
      <path d="M830 ${y + fh} C800 ${y + fh * 0.75} 845 ${y + fh * 0.5} 800 ${y + fh * 0.3}"/></g>
      ${Array.from({ length: 10 }, (_, i) => { const t = i / 10, x = i < 7 ? 175 + Math.sin(i * 1.7) * 28 + t * 40 : 820 - Math.sin(i) * 20, yy = i < 7 ? y + fh - t * fh * 1.3 : y + fh - (i - 7) * fh * 0.22;
        return `<ellipse cx="${x.toFixed(0)}" cy="${yy.toFixed(0)}" rx="15" ry="9" transform="rotate(${(i * 47) % 90 - 45} ${x.toFixed(0)} ${yy.toFixed(0)})" fill="${i % 2 ? '#5fae55' : '#4f9a4a'}"/>`; }).join('')}`;
    return [300, 700].map(x => `<g><path d="M${x - 30} ${wy + 10} h60 v34 q0 36 -30 52 q-30 -16 -30 -52 z" fill="${c}" stroke="#d9c7a3" stroke-width="6"/>
      <path d="M${x} ${wy + 22} v60 M${x - 20} ${wy + 44} h40" stroke="#ffe08a" stroke-width="7" stroke-linecap="round"/></g>`).join('');
  }

  function towerSvg(items, fh) {
    const n = Math.max(1, items.length), RH = 560, BH = 600, H = RH + n * fh + BH;
    let floors = '';
    /* 最上面是最新的一份?原本那一頁由上到下排,塔就由上到下照那個順序 */
    for (let i = 0; i < n; i++) floors += floorSvg(RH + i * fh, fh, items[i] ? items[i].state : 'closed', i);
    const by = RH + n * fh;
    return { H, svg: `<svg class="sq-tower-art" viewBox="0 0 1000 ${H}" overflow="visible" aria-hidden="true"><defs>
      <pattern id="sqBrick" width="120" height="56" patternUnits="userSpaceOnUse"><rect width="120" height="56" fill="#cdbfa6"/>
        <rect x="2" y="2" width="56" height="24" rx="3" fill="#d8cbb3"/><rect x="62" y="2" width="56" height="24" rx="3" fill="#c6b79c"/>
        <rect x="-28" y="30" width="56" height="24" rx="3" fill="#c9bba1"/><rect x="32" y="30" width="56" height="24" rx="3" fill="#d4c6ad"/><rect x="92" y="30" width="56" height="24" rx="3" fill="#cbbda3"/></pattern>
      <pattern id="sqBrickB" width="140" height="60" patternUnits="userSpaceOnUse"><rect width="140" height="60" fill="#bfb098"/>
        <rect x="2" y="2" width="66" height="26" rx="4" fill="#cbbda2"/><rect x="72" y="2" width="66" height="26" rx="4" fill="#b8a98e"/>
        <rect x="-33" y="32" width="66" height="26" rx="4" fill="#c4b59a"/><rect x="37" y="32" width="66" height="26" rx="4" fill="#cfc1a6"/><rect x="107" y="32" width="66" height="26" rx="4" fill="#bcad92"/></pattern>
      <linearGradient id="sqRound" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2a1a2a" stop-opacity=".55"/><stop offset=".3" stop-color="#fff2d8" stop-opacity=".12"/><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#2a1a2a" stop-opacity=".6"/></linearGradient>
      <linearGradient id="sqLedge" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3a2a2a" stop-opacity=".45"/><stop offset=".35" stop-color="#fff" stop-opacity=".15"/><stop offset="1" stop-color="#3a2a2a" stop-opacity=".5"/></linearGradient>
      <radialGradient id="sqGlowOpen" cx=".5" cy=".62" r=".6"><stop offset="0" stop-color="#fff6c8"/><stop offset=".6" stop-color="#ffc74a"/><stop offset="1" stop-color="#c9781e"/></radialGradient>
      <radialGradient id="sqGlowDone" cx=".5" cy=".62" r=".6"><stop offset="0" stop-color="#e6f4ff"/><stop offset=".6" stop-color="#7fb8e8"/><stop offset="1" stop-color="#3a5f8a"/></radialGradient>
      <radialGradient id="sqGlowRes" cx=".5" cy=".62" r=".6"><stop offset="0" stop-color="#fffbe0"/><stop offset=".55" stop-color="#ffe27a"/><stop offset="1" stop-color="#d9a43a"/></radialGradient>
      <linearGradient id="sqRoof" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3e2a5e"/><stop offset=".4" stop-color="#7a5aa8"/><stop offset="1" stop-color="#2e1e48"/></linearGradient>
      <linearGradient id="sqDoor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a5a34"/><stop offset="1" stop-color="#5a361e"/></linearGradient>
      <linearGradient id="sqGrass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7cc26a"/><stop offset="1" stop-color="#3f7a3c"/></linearGradient>
      <radialGradient id="sqOrb" cx=".4" cy=".35" r=".6"><stop offset="0" stop-color="#ffffff"/><stop offset=".4" stop-color="#9af0ff"/><stop offset="1" stop-color="#2a8fd0"/></radialGradient></defs>
      <!-- 屋頂:尖塔、瓦片、頂上一顆會亮的水晶和旗子 -->
      <path d="M90 ${RH} L500 70 L910 ${RH} Z" fill="url(#sqRoof)"/>
      ${Array.from({ length: 9 }, (_, i) => { const t = (i + 1) / 10, y = 70 + (RH - 70) * t, hw = 410 * t; return `<path d="M${500 - hw} ${y} Q500 ${y + 26} ${500 + hw} ${y}" fill="none" stroke="#2a1a40" stroke-width="5" opacity=".45"/>`; }).join('')}
      <rect x="70" y="${RH - 26}" width="860" height="40" rx="8" fill="#d9ccb4"/><rect x="70" y="${RH - 26}" width="860" height="40" rx="8" fill="url(#sqLedge)"/>
      <rect x="494" y="10" width="12" height="80" fill="#c9973a"/><circle cx="500" cy="64" r="30" fill="url(#sqOrb)" class="sq-orb"/>
      <path class="sq-flag" d="M506 14 q60 -6 110 10 q-50 16 -110 30 Z" fill="#e2525f"/>
      ${floors}
      <!-- 塔底:大門、台階、草地、燈籠 -->
      <path d="M-420 ${by + 410} Q-200 ${by + 330} 120 ${by + 350} L880 ${by + 350} Q1200 ${by + 330} 1420 ${by + 410} Q1300 ${H - 40} 900 ${H - 10} Q500 ${H + 20} 100 ${H - 10} Q-300 ${H - 40} -420 ${by + 410} Z" fill="#6a5a4a"/>
      <path d="M-420 ${by + 410} Q-200 ${by + 330} 120 ${by + 350} L880 ${by + 350} Q1200 ${by + 330} 1420 ${by + 410} Q1100 ${by + 470} 500 ${by + 460} Q-100 ${by + 470} -420 ${by + 410} Z" fill="url(#sqGrass)"/>
      ${[[-300, 395], [-150, 372], [1150, 372], [1300, 395]].map(([x, y]) => `<circle cx="${x}" cy="${by + y}" r="${46}" fill="#4f9a4a"/><circle cx="${x + 34}" cy="${by + y + 8}" r="34" fill="#5fae55"/>`).join('')}
      <rect x="150" y="${by}" width="700" height="350" fill="url(#sqBrick)"/><rect x="150" y="${by}" width="700" height="350" fill="url(#sqRound)"/>
      <path d="M390 ${by + 350} V${by + 150} A110 110 0 0 1 610 ${by + 150} V${by + 350} Z" fill="url(#sqDoor)" stroke="#d9c7a3" stroke-width="18"/>
      <path d="M500 ${by + 52} V${by + 350}" stroke="#3e2414" stroke-width="6"/><circle cx="470" cy="${by + 230}" r="9" fill="#e2b448"/><circle cx="530" cy="${by + 230}" r="9" fill="#e2b448"/>
      ${[0, 1, 2].map(i => `<rect x="${330 - i * 40}" y="${by + 350 + i * 30}" width="${340 + i * 80}" height="30" rx="6" fill="${['#cfc2a8', '#bfb196', '#ad9f84'][i]}"/>`).join('')}
      
      ${[[200, by + 390], [800, by + 390]].map(([x, y]) => `<g><rect x="${x - 6}" y="${y - 150}" width="12" height="150" fill="#3e2a1a"/><rect x="${x - 26}" y="${y - 196}" width="52" height="58" rx="10" fill="#ffd88a" class="sq-lamp"/><rect x="${x - 30}" y="${y - 204}" width="60" height="12" rx="4" fill="#3e2a1a"/></g>`).join('')}
      ${Array.from({ length: 16 }, (_, i) => `<circle cx="${40 + i * 62}" cy="${by + 420 - (i % 3) * 10}" r="${7 + (i % 2) * 3}" fill="${['#ff8fb0', '#ffe07a', '#ffffff', '#b98aff'][i % 4]}"/>`).join('')}
    </svg>` };
  }

  function mount(host, A, opts) {
    if (typeof A.quizData !== 'function') return null;
    const anim = !still();
    host.innerHTML = `<div class="sq-bg">${SKY}</div>`;
    const ui = document.createElement('div'); ui.className = 'sq-ui'; ui.id = 'sceneQuiz';
    ui.innerHTML = `<div class="sq-view"><div class="sq-tower"><div class="sq-art"></div><div class="sq-floors"></div><img class="sq-pet" alt="" hidden></div></div><div class="sr-pop sq-pop" hidden></div>`;
    document.body.appendChild(ui);
    const $ = s => ui.querySelector(s);
    const view = $('.sq-view'), tower = $('.sq-tower');
    let data = null, sig = '', openId = null, first = true, alive = true, H = 0, FH = 300, scale = 1;

    function layout() {
      const l = opts && opts.left ? opts.left() : 0, t0 = opts && opts.top ? opts.top() : 76, top = innerHeight <= 520 ? Math.max(t0, 104) : t0;   // 手機橫拿:「回到島上」疊在標題下面
      view.style.left = l + 'px'; view.style.top = top + 'px';   // 塔在標題和左邊選單讓出來的那一塊裡捲,不會蓋到上面的按鈕
      const fw = Math.max(260, (innerWidth - l)), vh = Math.max(300, innerHeight - top), TW = Math.round(Math.min(680, Math.max(300, Math.min(fw * (vh > fw ? 0.84 : 0.66), vh * 0.66))));   // 3.60.0 直拿的平板:塔寬一點(窗和每層的裝飾才不會被木牌蓋住)
      scale = TW / 1000;
      return TW;
    }
    function build() {
      const TW = layout(), items = data.items;
      FH = Math.max(300, 172 / scale);   // 一層樓在畫面上至少 172px 高(木牌的字才放得下)
      const t = towerSvg(items, FH); H = t.H;
      tower.style.width = TW + 'px'; tower.style.height = Math.round(H * scale) + 'px';
      $('.sq-art').innerHTML = t.svg;
      const px = v => (v * scale).toFixed(1) + 'px';
      $('.sq-floors').innerHTML = items.length ? items.map((it, i) => {
        const y = 560 + i * FH;
        return `<button type="button" class="sq-floor-btn is-${it.state}" data-i="${i}" style="top:${px(y)};height:${px(FH)}" aria-label="${esc(it.title)},${esc(it.tag)}">
          <span class="sq-plaque" style="top:${px(FH * 0.12 + Math.min(170, FH * 0.48) + 22)}"><b>${esc(it.title)}</b><small>${esc(it.meta)}</small><em class="sq-chip is-${it.state}">${esc(it.tag)}</em></span></button>`;
      }).join('') : `<div class="sq-empty" style="top:${px(560 + FH * 0.6)}"><b>目前沒有待作答的測驗</b><small>老師開放測驗時,塔裡會亮起一層樓。答對拿到的分數會變成守護獸的經驗。</small></div>`;
      /* 守護獸站在第一層可以作答的樓的窗台上(沒有的話站在塔門口) */
      const pet = $('.sq-pet'), src = A.student && typeof PetEngine !== 'undefined' ? PetEngine.getImageSrc(A.student) : '';
      const k = items.findIndex(x => x.state === 'open');
      pet.hidden = !src;
      if (src) { pet.src = src; const y = k >= 0 ? 560 + k * FH + FH * 0.12 + Math.min(170, FH * 0.48) + 4 : H - 200; pet.style.top = px(y); pet.style.left = px(k >= 0 ? 300 : 690); pet.classList.toggle('is-door', k < 0); }   // 站在窗台上(窗戶左邊)
      if (first) { first = false; requestAnimationFrame(() => scrollToFloor(k >= 0 ? k : items.length - 1)); }
    }
    function scrollToFloor(i) {
      if (i < 0) { view.scrollTop = view.scrollHeight; return; }
      const el = ui.querySelector(`.sq-floor-btn[data-i="${i}"]`); if (!el) return;
      const r = el.getBoundingClientRect(), vr = view.getBoundingClientRect();
      view.scrollTop += (r.top + r.height / 2) - (vr.top + vr.height / 2);
    }
    function update(A2) {
      data = A2.quizData();
      const nsig = JSON.stringify(data.items.map(x => [x.id, x.state, x.tag, x.title, x.meta]));
      if (nsig !== sig) { sig = nsig; build(); }
      refreshCard();
    }
    function open(i) {
      const it = data.items[i]; if (!it) return;
      openId = it.id;
      const p = $('.sq-pop');
      p.innerHTML = `<div class="sr-scrim" data-x></div><div class="sr-card sq-card" role="dialog" aria-modal="true" aria-label="${esc(it.title)}">
        <button type="button" class="sr-x" data-x aria-label="關閉">×</button><h3>${esc(it.title)}</h3><p class="sq-note is-${it.state}">${STATE[it.state]}</p><div class="sr-card-body sq-card-body">${it.cardHtml}</div></div>`;
      p.hidden = false; const x = p.querySelector('.sr-x'); if (x) x.focus({ preventScroll: true });
    }
    function refreshCard() {
      const p = $('.sq-pop'); if (p.hidden || !openId || !data) return;
      const i = data.items.findIndex(x => x.id === openId); if (i < 0) { close(); return; }
      const body = p.querySelector('.sq-card-body'); if (body && body.innerHTML !== data.items[i].cardHtml) open(i);
    }
    function close() { const p = $('.sq-pop'); p.hidden = true; p.innerHTML = ''; openId = null; }
    ui.addEventListener('click', e => {
      const f = e.target.closest('.sq-floor-btn'); if (f) { open(+f.dataset.i); return; }
      if (e.target.closest('[data-x]')) close();
    });
    const onKey = e => { if (e.key === 'Escape') close(); };
    addEventListener('keydown', onKey);
    let rz = 0; const onResize = () => { clearTimeout(rz); rz = setTimeout(() => { if (alive && data) build(); }, 120); };
    addEventListener('resize', onResize);
    if (!anim) ui.classList.add('is-still');

    update(A);
    return {
      webgl: false, native: true,
      update(A2) { update(A2); },
      refresh() { },
      debug: () => data ? data.items.map(x => x.state) : [],
      dispose() { alive = false; removeEventListener('keydown', onKey); removeEventListener('resize', onResize); ui.remove(); host.innerHTML = ''; }
    };
  }
  return { mount };
})();
