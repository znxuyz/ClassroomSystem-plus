/* ============================================
   蜂巢戰紀 — 地圖繪製
   ────────────────────────────────────────────
   把地圖畫成 SVG,以及縮放、捲動、定位到某一組的領地。
   老師端與學生端共用。
============================================ */

/* ============================================
   地圖繪製(老師端與學生端共用)
============================================ */

/* 大地圖有上千格,重繪成本高。指紋沒變就整段跳過。 */
let _lastMapSig = null;

/* ============================================
   「剛剛被搶下來」
   ────────────────────────────────────────────
   戰況每秒重繪一次,所以只要和上一次的歸屬比一比,就知道哪幾格
   剛剛易主 —— 不需要任何事件系統,也不怕漏接。

   為什麼要做:原本一格被拿下就只是靜靜地換個顏色。對小學生來說,
   「我們拿下了!」那一秒完全沒有被看見,而那正是這個遊戲最該有的瞬間。

   第一次繪製時不播 —— 不然一進畫面全圖都在閃。
============================================ */
let _lastOwners = null;

let _lostByMe = null;

/* 最近一次繪製時,「我這一組」剛拿下幾格、被搶走幾格。
   學生端畫完地圖後拿去決定要不要跳出佔領橫幅。每次繪製都會重設。 */
let _mapCapture = null;

function _takenSince(map, myGroup) {
  const taken = new Set();
  const lost = new Set();
  const now = {};
  Object.keys(map).forEach(k => { now[k] = map[k].owner; });
  if (_lastOwners) {
    Object.keys(now).forEach(k => {
      const was = _lastOwners[k];
      if (now[k] !== null && was !== undefined && was !== now[k]) {
        taken.add(k);
        // 原本是我的、現在變成別人的 —— 這是「被搶走」
        if (myGroup != null && was === myGroup && now[k] !== myGroup) lost.add(k);
      }
    });
  }
  _lastOwners = now;
  _lostByMe = lost;
  return taken;
}

/* 換一局(或換班)時要忘掉上一局的歸屬,否則新地圖會整片閃。 */
function resetMapAnimState() {
  _lastOwners = null;
  _lostByMe = null;
}

/* 捲動位置要跨重繪保留。
   地圖每秒會因為戰況更新而重畫,如果不記住捲動位置,學生一放大想看別的地方
   就會被彈回原點,根本沒辦法看地圖。
   重繪的 innerHTML 由呼叫端負責,所以這裡排一個 microtask,等新的 DOM 進去了再還原。
   捲動幅度也要一起記:縮放後畫布變大變小,用比例還原才會停在同一塊地。 */
let _hexScroll = { l: 0, t: 0, w: 0, h: 0 };
let _hexScrollLock = false;

function _hexScrollSave(el) {
  if (_hexScrollLock) return;
  _hexScroll = {
    l: el.scrollLeft, t: el.scrollTop,
    w: Math.max(1, el.scrollWidth - el.clientWidth),
    h: Math.max(1, el.scrollHeight - el.clientHeight)
  };
}

function _hexScrollRestore() {
  const el = document.querySelector('.hex-map-scroll');
  if (!el || (!_hexScroll.l && !_hexScroll.t)) return;
  const w = Math.max(1, el.scrollWidth - el.clientWidth);
  const h = Math.max(1, el.scrollHeight - el.clientHeight);
  _hexScrollLock = true;                       // 還原本身會觸發 onscroll,別讓它蓋掉紀錄
  el.scrollLeft = (_hexScroll.l / _hexScroll.w) * w;
  el.scrollTop  = (_hexScroll.t / _hexScroll.h) * h;
  _hexScrollLock = false;
}

/* ============================================
   慢的電腦:自動降低特效
   ────────────────────────────────────────────
   學校的電腦快慢差很多。快的電腦照樣有柔邊的雲與會呼吸的可攻擊格;
   慢的電腦會在第一次打開地圖時量一下畫面順不順(mapFxProbe),
   太卡就改成「省電畫法」:雲不模糊、可攻擊的格子不呼吸(見 CSS 的 .tg-lowfx)。
   外觀上的東西一樣都不少,只是少了這兩種最吃效能的效果。

   量到慢就記在這台電腦上(localStorage),下次一打開就直接用省電畫法,
   不用每次都先卡一下。 */
let _mapLowFx = null;
let _mapFxProbing = false;

function _mapFxStore(v) {
  try {
    if (v == null) localStorage.removeItem('tgLowFx');
    else localStorage.setItem('tgLowFx', v);
  } catch (e) { /* 無痕模式或停用儲存:只在這一次有效 */ }
}

function _mapFxApply() {
  if (typeof document === 'undefined' || !document.documentElement) return;
  document.documentElement.classList.toggle('tg-lowfx', !!_mapLowFx);
}

function mapLowFx() {
  if (_mapLowFx === null) {
    let saved = null;
    try { saved = localStorage.getItem('tgLowFx'); } catch (e) { saved = null; }
    const cores = (typeof navigator !== 'undefined' && navigator.hardwareConcurrency) || 8;
    // 只有雙核心以下才先猜它慢;其他的一律量過再說
    _mapLowFx = saved === '1' ? true : saved === '0' ? false : cores <= 2;
    _mapFxApply();
  }
  return _mapLowFx;
}

/* 地圖畫好之後量大約一秒半的畫面間隔。
   平均一格超過 40ms(一秒不到 25 格)就算卡,改成省電畫法並重畫一次。
   頭 0.8 秒不量 —— 剛把地圖放進畫面的那一下本來就慢,不算。
   視窗在背景時瀏覽器會暫停畫面,那時量不準,等下次再量。 */
function mapFxProbe() {
  if (mapLowFx() || _mapFxProbing) return;
  if (typeof requestAnimationFrame === 'undefined' || typeof document === 'undefined') return;
  _mapFxProbing = true;
  setTimeout(() => {
    if (document.visibilityState === 'hidden' || !document.querySelector('.hex-map-fx')) {
      _mapFxProbing = false;                      // 下次畫地圖時再量
      return;
    }
    const gaps = [];
    let first = 0, last = 0;
    const step = t => {
      if (!first) first = t;
      if (last) gaps.push(t - last);
      last = t;
      // 最多量 90 格或 3 秒,哪個先到就停
      if (gaps.length < 90 && t - first < 3000) {
        requestAnimationFrame(step);
        return;
      }
      const avg = gaps.reduce((a, b) => a + b, 0) / Math.max(1, gaps.length);
      if (gaps.length >= 20 && avg > 40 && document.visibilityState !== 'hidden') {
        _mapLowFx = true;
        _mapFxStore('1');
        _mapFxApply();
        _lastMapSig = null;
        if (typeof StudentApp !== 'undefined' && StudentApp.tab === 'war') StudentApp.render();
        else if (typeof renderTerritoryLive === 'function') renderTerritoryLive();
      }
      // 順的話什麼都不記:這次順不代表永遠順,下次打開再量一次也不花什麼
    };
    requestAnimationFrame(step);
  }, 800);
}

function renderHexMap(config, map, opts) {
  const o = opts || {};
  // microtask 通常就緊接在 innerHTML 之後,不會閃;若呼叫端中間有 await
  // 導致那時 DOM 還沒進去,再用 rAF 補一次。
  Promise.resolve().then(_hexScrollRestore);
  requestAnimationFrame(_hexScrollRestore);
  requestAnimationFrame(mapFxProbe);
  const now = Date.now();
  const size = 26;
  const cells = Object.keys(map);

  const pos = {};
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  cells.forEach(k => {
    const { q, r } = Hex.parse(k);
    const p = Hex.toPixel(q, r, size);
    pos[k] = p;
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  });
  const pad = size * 1.4;
  const vw = (maxX - minX) + pad * 2;
  const vh = (maxY - minY) + pad * 2;
  const vb = [minX - pad, minY - pad, vw, vh];

  const targets = o.groupIdx != null
    ? Territory.targetsFor(config, map, o.groupIdx, now) : new Set();
  const editing = !!o.editMode;
  const selected = o.selected || new Set();

  const A = TERRITORY_ART;
  const gc = i => GROUP_COLORS[i % GROUP_COLORS.length];
  /* 同一格永遠配到同一種地表(交錯色、有沒有小山丘)。
     用亂數的話每秒重繪一次地表就會閃。 */
  const hashOf = k => {
    let h = 2166136261;
    for (let i = 0; i < k.length; i++) { h ^= k.charCodeAt(i); h = Math.imul(h, 16777619); }
    return Math.abs(h);
  };

  /* 大地圖特效會拖慢重繪(戰況每秒更新一次),所以格子一多就收斂:
     霧的模糊與地表顆粒都關掉,顏色與輪廓保留 —— 那兩樣才是看得懂的關鍵。 */
  const heavy = cells.length <= 600;
  /* 慢的電腦(見 mapFxProbe)連小地圖也不模糊。雲照樣是雲,只是邊緣沒那麼柔。 */
  const softFx = heavy && !mapLowFx();

  /* 剛易主的格子。放在這裡算(每次繪製一次),
     所以老師端與學生端各自都會在自己那一次重繪時看到動畫。 */
  const justTaken = o.noAnim ? new Set() : _takenSince(map, o.groupIdx);
  /* 自己的地被搶走和自己搶下別人的地,聽起來要不一樣 ——
     同一個聲音的話,學生會以為被搶走是好事。
     算出來的數字也留給學生端的「佔領橫幅」用(見 warCaptureBanner)。 */
  let gained = 0, lost = 0;
  justTaken.forEach(k => {
    if (o.groupIdx == null) { gained++; return; }
    if (map[k].owner === o.groupIdx) gained++;
    else if (_lostByMe && _lostByMe.has(k)) lost++;
  });
  _mapCapture = o.groupIdx == null ? null : { gained, lost };
  if (justTaken.size > 0 && typeof SFX !== 'undefined') {
    if (lost > 0) SFX.play('lost');
    if (gained > 0) SFX.playCaptures(gained);
  }

  const openOf = {};
  cells.forEach(k => { openOf[k] = Territory.isOpenCell(config, k, map[k].depth, now); });

  /* 每一格的六個角。輪廓與旗幟都要用,算一次就好。 */
  const cornersOf = k => {
    const c = pos[k];
    const out = [];
    for (let i = 0; i < 6; i++) {
      const a = Math.PI / 180 * (60 * i - 90);
      out.push([c.x + size * Math.cos(a), c.y + size * Math.sin(a)]);
    }
    return out;
  };

  /* 共用的那條邊 = 離鄰居中心最近的兩個角。
     這樣寫就不必去記「第幾個方向對應第幾條邊」—— 那是最容易寫錯的地方。 */
  const sharedEdge = (corners, np) =>
    corners.map((pt, i) => ({ i, d: (pt[0] - np.x) ** 2 + (pt[1] - np.y) ** 2 }))
           .sort((a, b) => a.d - b.d).slice(0, 2).map(e => e.i);

  const centerOf = nk => map[nk]
    ? pos[nk]
    : Hex.toPixel(Hex.parse(nk).q, Hex.parse(nk).r, size);

  /* ============================================
     地圖的「畫質」
     ────────────────────────────────────────────
     以前整張地圖是一格一格平塗的色塊:像一張填了顏色的表格,
     看不出哪裡是島、哪裡是海,領地也只是「換了顏色的格子」。
     現在照桌遊地圖的做法,分成幾層由下往上疊:

       海與浪紋 → 海岸的白浪與土色崖邊 → 陸地(接點擊)
       → 領地(往下多畫一層深色,看起來像高出地面一塊)
       → 森林、山丘、小花 → 領地邊框 → 雲(未開放) → 交戰、城堡 → 組別旗
       上層另一張 SVG:可攻擊的格子(這幾格也接點擊)→ 剛拿下的閃光 → 老師的選取框

     每一層都是整片合成少數幾個 path,不是每格各自一份 ——
     上千格的地圖每秒重繪一次,元素一多就卡。
  ============================================ */

  /* 一格六角形的 path。size 稍微放大一點點,相鄰的格子之間才不會露出細縫。 */
  const hexD = (k, s) => {
    const c = pos[k];
    let d = '';
    for (let i = 0; i < 6; i++) {
      const a = Math.PI / 180 * (60 * i - 90);
      d += (i ? 'L' : 'M') + (c.x + s * Math.cos(a)).toFixed(1) + ' '
         + (c.y + s * Math.sin(a)).toFixed(1);
    }
    return d + 'Z';
  };
  /* 同一個顏色調深或調淺。f < 0 變深,f > 0 變淺。
     各組的顏色是老師端統一訂的,所以陰影與邊框都從它算出來,不另外寫死。 */
  const shade = (hex, f) => {
    const n = parseInt(String(hex).slice(1), 16);
    const ch = [n >> 16, (n >> 8) & 255, n & 255].map(v =>
      Math.max(0, Math.min(255, Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f))));
    return '#' + ch.map(v => v.toString(16).padStart(2, '0')).join('');
  };
  const island = cells.map(k => hexD(k, size + 0.6)).join('');
  /* 海岸線:只有「外面沒有格子」的那幾條邊。
     白浪與淺水是很寬的線,以前是沿著每一格描一圈(上千格就是上千圈,
     裡面那些反正會被陸地蓋掉),在慢的電腦上光畫這兩層就要好一陣子。 */
  const coastD = (() => {
    let d = '';
    cells.forEach(k => {
      const { q, r } = Hex.parse(k);
      const corners = cornersOf(k);
      Hex.neighbors(q, r).forEach(nk => {
        if (map[nk]) return;
        const [i1, i2] = sharedEdge(corners, centerOf(nk));
        d += `M${corners[i1][0].toFixed(1)} ${corners[i1][1].toFixed(1)}`
           + `L${corners[i2][0].toFixed(1)} ${corners[i2][1].toFixed(1)}`;
      });
    });
    return d;
  })();

  /* ---------- 1. 格子本體(這一層才接點擊) ---------- */
  const grass = [A.land, A.landAlt, A.landHi];
  const targetHexes = [];
  const polys = cells.map(k => {
    const cell = map[k];
    const p = pos[k];
    const open = openOf[k];
    const owned = cell.owner !== null;
    const canAttack = targets.has(k);
    const pts = Hex.corners(p.x, p.y, size);
    const h = hashOf(k);

    if (!open) {
      /* 未開放 = 褪色的陸地,上面再蓋一層雲(見下面的雲層)。 */
      return `<g class="hex locked ${selected.has(k) ? 'picked' : ''}"
        ${editing ? `onclick="territoryPick('${k}')"` : ''}>
        <polygon points="${pts}" fill="${A.landLock}" stroke="${A.grid}" stroke-width="1" />
      </g>`;
    }

    /* 已佔領的格子在這一層先塗上組別色,上面的領地層會再蓋一次立體的版本。
       這一層留著顏色是為了:領地層萬一沒畫出來,地圖照樣看得懂。 */
    const fill = owned ? gc(cell.owner) : grass[h % 3];

    /* 可以打的格子:地面照樣畫在這一層,但「可以點的那一格」移到領地與邊框的上面。
       否則別組的領地會整片蓋住它,金色的呼吸框與 hover 都看不到。 */
    if (canAttack && !editing) {
      targetHexes.push(`<g class="hex attackable ${cell.battle ? 'in-battle' : ''}
          ${justTaken.has(k) ? 'just-taken' : ''}"
        ${owned ? `data-owner="${cell.owner}"` : ''} data-attackable="1"
        ${o.onClick ? `onclick="${o.onClick}('${k}')"` : ''}>
        <polygon class="tg-target" points="${Hex.corners(p.x, p.y, size - 3)}" />
      </g>`);
      return `<polygon points="${pts}" fill="${fill}" stroke="${A.grid}" stroke-width="1" />`;
    }

    return `<g class="hex ${canAttack && !editing ? 'attackable' : ''} ${cell.isBase ? 'base' : ''}
                 ${cell.battle ? 'in-battle' : ''} ${selected.has(k) ? 'picked' : ''}
                 ${justTaken.has(k) ? 'just-taken' : ''}"
      ${owned ? `data-owner="${cell.owner}"` : ''}
      ${canAttack ? 'data-attackable="1"' : ''}
      ${editing ? `onclick="territoryPick('${k}')"`
                : (canAttack && o.onClick ? `onclick="${o.onClick}('${k}')"` : '')}>
      <polygon points="${pts}" fill="${fill}"
               stroke="${owned ? 'rgba(255,255,255,.16)' : A.grid}" stroke-width="1" />
    </g>`;
  }).join('');

  /* ---------- 2. 領地:高出地面一塊 ----------
     同一組的格子合成一塊,先往下錯開幾像素畫一層深色(側面),
     再畫本體,最上面一層由亮到暗的漸層(光從上面來)。
     看起來就像一塊一塊擺在島上的板子,而不是塗了顏色的格子。 */
  const byGroup = {};
  cells.forEach(k => {
    const o2 = map[k].owner;
    if (o2 !== null && openOf[k]) (byGroup[o2] = byGroup[o2] || []).push(k);
  });
  const terrain = Object.keys(byGroup).map(gs => {
    const g = Number(gs), c = gc(g);
    const d = byGroup[g].map(k => hexD(k, size + 0.4)).join('');
    const inner = byGroup[g].map(k => hexD(k, size * 0.86)).join('');
    return `<path d="${d}" fill="${shade(c, -0.35)}" transform="translate(0 6)" />
      <path d="${d}" fill="${c}" />
      <path d="${d}" fill="url(#tgTerrLight)" />
      <path d="${inner}" fill="none" stroke="rgba(255,255,255,.13)" stroke-width="1.2" />`;
  }).join('');

  /* ---------- 3. 地形小圖示:森林、山丘、小花 ----------
     同一格永遠是同一種地形(用格子的編號算,不用亂數,否則每秒重繪會跳)。
     別組的領地上照樣看得到,只是淡一點 —— 地形是島本來就有的,不會因為誰佔了就消失。
     基地與交戰中的格子不放,那兩種格子上面另外有東西要看。 */
  const decor = cells.map(k => {
    const cell = map[k];
    if (!openOf[k] || cell.isBase || cell.battle) return '';
    const h = hashOf(k), p = pos[k];
    const t = h % 9 === 0 ? 'Tree' : h % 7 === 0 ? 'Hill' : h % 5 === 0 ? 'Flowers' : '';
    if (!t) return '';
    const id = '#tg' + t + (cell.owner !== null ? 'T' : '');
    const at = (dx, dy) => `<use href="${id}" x="${(p.x + dx).toFixed(1)}" y="${(p.y + dy).toFixed(1)}" />`;
    if (t === 'Tree') return at(-9, -2) + at(5, -6) + at(1, 7);
    if (t === 'Hill') return at(0, 5);
    return at(0, 0);
  }).join('');

  /* ---------- 4. 雲:未開放區域 ----------
     以前是一層半透明的深色霧,整片看起來髒髒的,而且分不出「還沒開」和「沒東西」。
     改成白色的雲:一眼就知道是「還看不見、等一下會散開」的地方。
     一整片合成「一個 path」再模糊一次,不要每格各自模糊 ——
     上千格的地圖那樣會卡到不能用。 */
  const lockedKeys = cells.filter(k => !openOf[k]);
  let fogLayer = '';
  if (lockedKeys.length > 0) {
    const veil = lockedKeys.map(k => hexD(k, size * 1.15)).join('');
    const soft = softFx ? 'filter="url(#tgSoft)"' : '';
    // 老師在編輯開放區域時要看得到底下選了哪幾格,雲就放薄一點
    const thick = editing ? '.55' : (heavy ? '.93' : '.86');
    // 大地圖的雲朵放稀一點:一整片都是同一朵雲反而看起來像壁紙
    const every = heavy ? 3 : 9;
    const puffs = lockedKeys.map(k => {
      const h = hashOf(k), p = pos[k];
      return h % every === 0
        ? `<use href="#tgCloud" x="${(p.x + (h % 7 - 3)).toFixed(1)}" y="${(p.y + (h % 5 - 2)).toFixed(1)}" />`
        : '';
    }).join('');
    fogLayer = `
      <g class="tg-fog" pointer-events="none">
        <g ${soft}>
          <path d="${veil}" fill="${A.cloudShade}" opacity=".35" transform="translate(0 10)" />
          <path d="${veil}" fill="${A.cloud}" opacity="${thick}" />
        </g>
        ${editing ? '' : puffs}
      </g>`;
  }

  /* ---------- 5. 領地輪廓 ----------
     只畫「和鄰居不同主人」的那幾條邊,整塊領地就有一圈輪廓。
     外圈用組別色調深,裡面一條米白線 —— 在淺色的草地上和深色的海邊都看得清楚。 */
  const edgesByGroup = {};
  cells.forEach(k => {
    const cell = map[k];
    if (cell.owner === null || !openOf[k]) return;
    const { q, r } = Hex.parse(k);
    const corners = cornersOf(k);
    Hex.neighbors(q, r).forEach(nk => {
      if (map[nk] && map[nk].owner === cell.owner) return;
      const [i1, i2] = sharedEdge(corners, centerOf(nk));
      (edgesByGroup[cell.owner] = edgesByGroup[cell.owner] || []).push(
        `M${corners[i1][0].toFixed(1)} ${corners[i1][1].toFixed(1)}`
        + `L${corners[i2][0].toFixed(1)} ${corners[i2][1].toFixed(1)}`);
    });
  });
  const outlines = Object.keys(edgesByGroup).map(g => {
    const d = edgesByGroup[g].join('');
    return `<path d="${d}" fill="none" stroke="${shade(gc(Number(g)), -0.45)}"
                  stroke-width="6" stroke-linecap="round" stroke-linejoin="round" />
            <path d="${d}" fill="none" stroke="#fff" stroke-width="${A.outline}"
                  stroke-linecap="round" stroke-linejoin="round" opacity=".92" />`;
  }).join('');

  /* ---------- 6. 組別旗 ----------
     地圖上只有顏色的話,老師得自己記「紫色是第幾組」。
     旗面寬度跟著字長算,重心不算基地那一格,太小的領地不插旗。
     旗子是橫的而且不短,所以不能只看「重心離基地多遠」—— 要比的是旗面實際蓋到的範圍。
     城堡往上有一根旗桿,所以基地上方要多留一點空。壓到就整面移到城堡上方或下方。 */
  const flags = Object.keys(edgesByGroup).map(gs => {
    const g = Number(gs);
    const own = cells.filter(k => map[k].owner === g);
    const body = own.filter(k => !map[k].isBase);
    if (body.length < 4) return '';
    let cx = body.reduce((t, k) => t + pos[k].x, 0) / body.length;
    let cy = body.reduce((t, k) => t + pos[k].y, 0) / body.length;
    const label = `第 ${g + 1} 組 · ${own.length} 格`;
    const fs = 12;
    const w = label.length * fs * 0.78 + 24;
    const hh = 24, rr = hh / 2;
    const baseKey = own.find(k => map[k].isBase);
    if (baseKey) {
      const bx = pos[baseKey].x, by = pos[baseKey].y;
      const UP = 48, DOWN = 24;                  // 城堡連旗桿往上、往下各佔多少
      const overlapX = Math.abs(cx - bx) < w / 2 + size * 0.75;
      const overlapY = cy - hh / 2 < by + DOWN && cy + hh / 2 > by - UP;
      if (overlapX && overlapY) cy = cy >= by ? by + DOWN + rr + 4 : by - UP - rr - 4;
    }
    const pill = dy => `M${(-w / 2 + rr).toFixed(1)} ${(-rr + dy).toFixed(1)}`
      + `h${(w - hh).toFixed(1)}a${rr} ${rr} 0 0 1 0 ${hh}`
      + `h${(-(w - hh)).toFixed(1)}a${rr} ${rr} 0 0 1 0 ${-hh}z`;
    return `
      <g transform="translate(${cx.toFixed(1)} ${cy.toFixed(1)})">
        <path d="${pill(3)}" fill="rgba(0,0,0,.28)" />
        <path d="${pill(0)}" fill="${shade(gc(g), -0.25)}" stroke="#fffaf0" stroke-width="2" />
        <text y="4.5" text-anchor="middle" font-size="${fs}" font-weight="900" fill="#fff">${label}</text>
      </g>`;
  }).join('');

  /* ---------- 7. 城堡 / 交戰 / 剛拿下 ----------
     「剛拿下」的閃光會動,所以另外收在 flashes,畫在上層(見最後的圖層說明)。 */
  const flashes = [];
  const marks = cells.map(k => {
    const cell = map[k];
    const p = pos[k];
    let out = '';

    if (cell.isBase && cell.owner !== null) {
      /* 基地是一座小城堡,插著自己組的旗子。
         底下那塊圓台用組別色 —— 縮小看整張地圖時,城堡細節看不清,顏色還認得出來。 */
      const c = gc(cell.owner);
      out += `
        <g class="tg-base">
          <circle cx="${p.x}" cy="${(p.y + 4).toFixed(1)}" r="${(size * 0.62).toFixed(1)}"
                  fill="${shade(c, -0.2)}" stroke="#fffaf0" stroke-width="2" />
          <g transform="translate(${p.x} ${(p.y + 2).toFixed(1)}) scale(1.3)">
            <ellipse cx="0" cy="10" rx="15" ry="4" fill="rgba(0,0,0,.25)" />
            <use href="#tgKeep" />
            <path d="M8 -6V-30" stroke="#4a3a2a" stroke-width="1.8" />
            <path d="M8.5 -30h16l-4.5 5.5 4.5 5.5h-16z" fill="${c}" stroke="#fffaf0" stroke-width="1.4" />
          </g>
        </g>`;
    }

    if (cell.battle) {
      /* 交戰中:橘色外框 + 各組佔比的分環 + 還差幾分 + 右上角一個交叉的劍。
         劍是畫出來的,不是 ⚔ 這個字 —— 那個字在字型裡沒有,會變成方框。 */
      const ranked = Object.entries(cell.battle.points)
        .map(([g, v]) => ({ g: Number(g), v })).sort((a, b) => b.v - a.v);
      const total = ranked.reduce((t, e) => t + Math.max(0, e.v), 0) || 1;
      const lead = ranked[0] || { g: 0, v: 0 };
      const need = Math.max(0, (config.threshold || 5) - lead.v);
      const R = size * 0.62, C = 2 * Math.PI * R;
      let off = 0;
      const arcs = ranked.filter(e => e.v > 0).map(e => {
        const len = C * (e.v / total);
        const seg = `<circle cx="${p.x}" cy="${p.y}" r="${R.toFixed(1)}" fill="none"
          stroke="${gc(e.g)}" stroke-width="5"
          stroke-dasharray="${Math.max(0, len - 1.5).toFixed(1)} ${(C - len + 1.5).toFixed(1)}"
          stroke-dashoffset="${(-off).toFixed(1)}"
          transform="rotate(-90 ${p.x} ${p.y})" />`;
        off += len;
        return seg;
      }).join('');
      out += `
        <g class="tg-battle">
          <path d="${hexD(k, size - 2)}" fill="rgba(255,150,60,.25)" stroke="#ff9a3c"
                stroke-width="3" stroke-linejoin="round" />
          <circle cx="${p.x}" cy="${p.y}" r="${(R + 3).toFixed(1)}" fill="#fff" opacity=".9" />
          <circle cx="${p.x}" cy="${p.y}" r="${(R - 2.5).toFixed(1)}" fill="#3b2f2a" />
          ${arcs}
          <text x="${p.x}" y="${(p.y + 5.5).toFixed(1)}" text-anchor="middle"
                font-size="16" font-weight="900" fill="#fff">${need}</text>
          <use href="#tgSwords" x="${(p.x + 12).toFixed(1)}" y="${(p.y - 13).toFixed(1)}" />
        </g>`;
    }
    if (justTaken.has(k) && cell.owner !== null) {
      /* 擴散出去的光環,加上整格閃一下白光。
         格子本身的閃光(.just-taken)現在會被上面的領地蓋住,所以閃光也畫在這一層。
         用 SVG 動畫而不是 CSS,因為 CSS 的 transform 在 SVG 裡以使用者座標為準,
         換算起來很容易在縮放後跑掉。 */
      flashes.push(`
        <g class="tg-taken" pointer-events="none">
          <path d="${hexD(k, size)}" fill="#fff" opacity="0">
            <animate attributeName="opacity" values="0;.6;0" dur="0.6s" fill="freeze" />
          </path>
          <circle cx="${p.x}" cy="${p.y}" r="${(size * 0.3).toFixed(1)}" fill="none"
                  stroke="${gc(cell.owner)}" stroke-width="4">
            <animate attributeName="r" from="${(size * 0.3).toFixed(1)}"
                     to="${(size * 2.6).toFixed(1)}" dur="0.75s" fill="freeze" />
            <animate attributeName="stroke-width" from="5" to="0" dur="0.75s" fill="freeze" />
            <animate attributeName="opacity" from=".95" to="0" dur="0.75s" fill="freeze" />
          </circle>
        </g>`);
    }
    return out;
  }).join('');

  /* 老師編輯開放區域時,選中的格子要浮在雲和領地上面才看得到 */
  const pickRings = editing ? [...selected].filter(k => pos[k])
    .map(k => `<polygon points="${Hex.corners(pos[k].x, pos[k].y, size)}" class="pick-ring" />`)
    .join('') : '';

  /* 大地圖放進可捲動的容器,並提供縮放。
     關鍵是用「地圖的原始尺寸」當 100%,不要硬塞進固定寬度 ——
     以前是 min(vw, 1100),於是半徑 15 的世界地圖被壓到 1100px 寬,
     每一格只剩十幾像素,學生根本看不清楚,也因為塞得下而完全不能捲動,
     「帶我回自己的領地」自然也就沒有意義。 */
  const zoom = o.zoom || 1;
  const width = Math.round(vw * zoom);

  /* ============================================
     兩層 SVG:靜態的底圖 + 會動的上層
     ────────────────────────────────────────────
     可以打的格子一直在「呼吸」,剛拿下的格子會閃。以前它們和整張地圖
     在同一個 SVG 裡,瀏覽器每一格畫面(一秒 60 次)都要把附近的地圖
     重畫一遍 —— 包括雲的模糊。快的電腦看不出來,慢的電腦就會卡。

     現在分成兩張疊在一起的 SVG:
       · 底圖(.hex-map):海、島、領地、地形、雲、城堡、旗子。
         戰況沒變就不會動,瀏覽器畫一次之後就整張留著(見 CSS 的 will-change)。
       · 上層(.hex-map-fx):可以打的格子、剛拿下的閃光、老師選取的框。
         會動的只有這一層,而這一層很小、沒有模糊,重畫很便宜。
     兩張用同一個 viewBox 與寬度,所以格子對得一模一樣。 */

  return `
    <div class="hex-map-wrap">
      <div class="hex-map-tools">
        <button class="btn btn-ghost btn-small" onclick="territoryZoom(-1)">－</button>
        <span class="hex-zoom-label">${Math.round(zoom * 100)}%</span>
        <button class="btn btn-ghost btn-small" onclick="territoryZoom(1)">＋</button>
        <button class="btn btn-ghost btn-small" onclick="territoryFit()" title="縮到看得見整張地圖">整張</button>
        ${editing ? `
          <span class="hex-edit-count">已選 ${selected.size} 格</span>
          <button class="btn btn-primary btn-small" onclick="territoryApplyPick(true)">開放選取</button>
          <button class="btn btn-ghost btn-small" onclick="territoryApplyPick(false)">封鎖選取</button>
          <button class="btn btn-ghost btn-small" onclick="territoryApplyPick(null)">恢復自動</button>
          <button class="btn btn-ghost btn-small" onclick="TerritoryEdit.clear()">清除選取</button>
          <button class="btn btn-accent btn-small" onclick="TerritoryEdit.exit()">完成</button>
        ` : `
          <span class="hex-legend">
            <span class="lg lg-open"></span>空地
            <span class="lg lg-lock"></span>未開放
            <span class="lg lg-battle"></span>交戰中
            <span class="lg lg-sea"></span>海洋
          </span>`}
      </div>
      ${o.hud === false ? '' : renderMapHud(config, map, o.groupIdx)}
      <div class="hex-map-scroll" onscroll="_hexScrollSave(this)">
       <div class="hex-map-layers" style="width:${width}px">
        <svg class="hex-map" width="${width}" viewBox="${vb.join(' ')}"
             preserveAspectRatio="xMidYMid meet">
          <defs>
            <radialGradient id="tgSea" cx="50%" cy="45%" r="75%">
              <stop offset="0%" stop-color="${A.seaLight}" />
              <stop offset="100%" stop-color="${A.seaDeep}" />
            </radialGradient>
            <pattern id="tgWave" width="60" height="34" patternUnits="userSpaceOnUse">
              <path d="M6 12q6-5 12 0t12 0M36 28q6-5 12 0t12 0" fill="none" stroke="#fff"
                    stroke-opacity=".14" stroke-width="1.6" stroke-linecap="round" />
            </pattern>
            <radialGradient id="tgSun" cx="30%" cy="22%" r="85%">
              <stop offset="0%" stop-color="#fff" stop-opacity=".22" />
              <stop offset="55%" stop-color="#fff" stop-opacity="0" />
              <stop offset="100%" stop-color="#000" stop-opacity=".12" />
            </radialGradient>
            <linearGradient id="tgTerrLight" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#fff" stop-opacity=".22" />
              <stop offset="100%" stop-color="#000" stop-opacity=".06" />
            </linearGradient>
            <filter id="tgSoft"><feGaussianBlur stdDeviation="6" /></filter>
            <g id="tgTree"><ellipse cx="0" cy="7" rx="5" ry="1.8" fill="rgba(0,0,0,.18)" />
              <rect x="-1" y="2" width="2" height="5" fill="#6b4f33" />
              <path d="M0 -9L6 3H-6Z" fill="#4f8a43" /><path d="M0 -9L6 3H0Z" fill="#3f7536" /></g>
            <g id="tgTreeT" opacity=".55"><path d="M0 -9L6 3H-6Z" fill="rgba(0,0,0,.25)" />
              <path d="M0 -9L-6 3H-2Z" fill="rgba(255,255,255,.25)" /></g>
            <g id="tgHill"><path d="M-14 0Q-6 -14 2 0Z" fill="#9fbf62" /><path d="M-4 0Q5 -18 14 0Z" fill="#8fb257" />
              <path d="M5 -9Q8 -11 10 -6" fill="none" stroke="#fff" stroke-opacity=".5"
                    stroke-width="1.5" stroke-linecap="round" /></g>
            <g id="tgHillT" opacity=".5"><path d="M-14 0Q-6 -14 2 0Z" fill="rgba(0,0,0,.2)" />
              <path d="M-4 0Q5 -18 14 0Z" fill="rgba(0,0,0,.14)" /></g>
            <g id="tgFlowers"><circle cx="-6" cy="2" r="1.8" fill="#fff6d0" /><circle cx="4" cy="-4" r="1.8" fill="#f6b6c4" />
              <circle cx="7" cy="5" r="1.8" fill="#fff6d0" /><circle cx="-2" cy="-7" r="1.5" fill="#f9d76b" /></g>
            <g id="tgFlowersT" opacity=".4"><circle cx="-6" cy="2" r="1.8" fill="#fff" />
              <circle cx="4" cy="-4" r="1.8" fill="#fff" /><circle cx="7" cy="5" r="1.8" fill="#fff" /></g>
            <g id="tgCloud"><ellipse cx="0" cy="6" rx="20" ry="5" fill="#9fb3bd" opacity=".35" />
              <circle cx="-9" cy="0" r="8" fill="#fff" /><circle cx="2" cy="-4" r="10" fill="#fff" />
              <circle cx="12" cy="1" r="7" fill="#fff" /><rect x="-17" y="0" width="36" height="7" rx="3.5" fill="#fff" /></g>
            <g id="tgSwords"><circle r="9" fill="#ff9a3c" stroke="#fff" stroke-width="1.6" />
              <path d="M-4.5 -4.5L4 4M4.5 -4.5L-4 4" stroke="#fff" stroke-width="2.2" stroke-linecap="round" />
              <path d="M1.5 5.5l3.5-3.5M-1.5 5.5l-3.5-3.5" stroke="#fff" stroke-width="1.6" stroke-linecap="round" /></g>
            <g id="tgKeep"><rect x="-13" y="-6" width="26" height="16" rx="2" fill="#e9e1cf" stroke="#6f604a" stroke-width="1.4" />
              <rect x="-8" y="-16" width="12" height="12" fill="#f3ecdc" stroke="#6f604a" stroke-width="1.4" />
              <path d="M-13 -6h4v-3h3v3h4v-3h3v3h4v-3h3v3h3" fill="none" stroke="#6f604a" stroke-width="1.2" />
              <path d="M-3 10v-7a3 3 0 016 0v7z" fill="#6f604a" /><rect x="-5" y="-12" width="3" height="4" fill="#6f604a" /></g>
          </defs>

          <!-- 海。地圖外面不是「背景」,是海 -->
          <rect x="${vb[0]}" y="${vb[1]}" width="${vb[2]}" height="${vb[3]}" fill="url(#tgSea)" />
          <rect x="${vb[0]}" y="${vb[1]}" width="${vb[2]}" height="${vb[3]}" fill="url(#tgWave)" />

          <!-- 海岸:淺水、白浪,再往下錯開兩層土色 —— 島就有了厚度 -->
          <g pointer-events="none">
            <path d="${coastD}" fill="none" stroke="${A.coast}" stroke-opacity=".45"
                  stroke-width="30" stroke-linecap="round" stroke-linejoin="round" />
            <path d="${coastD}" fill="none" stroke="${A.foam}" stroke-opacity=".6"
                  stroke-width="10" stroke-linecap="round" stroke-linejoin="round" />
            <path d="${island}" fill="${A.cliff}" transform="translate(0 9)" />
            <path d="${island}" fill="${A.cliffTop}" transform="translate(0 4)" />
          </g>

          <!-- 格子在這一層,而且只有這一層接點擊;
               上面的裝飾一律 pointer-events:none,否則城堡、交戰環
               會把攻擊的點擊吃掉。 -->
          ${polys}

          <g pointer-events="none">${terrain}</g>
          <g pointer-events="none">${decor}</g>
          <path d="${island}" fill="url(#tgSun)" pointer-events="none" />
          <g pointer-events="none">${outlines}</g>
          ${fogLayer}
          <g pointer-events="none">${marks}</g>
          <g pointer-events="none">${flags}</g>
        </svg>
        <!-- 上層:會動、會換的東西都在這裡(見上面的圖層說明)。
             整層不接點擊,只有可以打的格子接。 -->
        <svg class="hex-map-fx" width="${width}" viewBox="${vb.join(' ')}"
             preserveAspectRatio="xMidYMid meet" aria-hidden="${targetHexes.length ? 'false' : 'true'}">
          ${targetHexes.join('')}
          ${flashes.length ? `<g pointer-events="none">${flashes.join('')}</g>` : ''}
          ${pickRings ? `<g pointer-events="none">${pickRings}</g>` : ''}
        </svg>
       </div>
      </div>
    </div>`;
}

/* 把畫面捲到某一組的領地中央。
   地圖動輒上千格,學生打開常常不知道自己在哪一角 —— 與其叫他們找,
   不如直接帶過去。用畫面實際座標算,不必再推一次六角座標。 */
function centerOnGroup(groupIdx, opts) {
  const box = document.querySelector('.hex-map-scroll');
  if (!box) return false;

  let marks = [...box.querySelectorAll(`.hex[data-owner="${groupIdx}"]`)];
  // 還沒佔到任何格子(或剛被打下來)就退而求其次,帶到可攻擊的地方
  if (marks.length === 0) marks = [...box.querySelectorAll('.hex[data-attackable="1"]')];
  if (marks.length === 0) return false;

  const bb = box.getBoundingClientRect();
  let sx = 0, sy = 0;
  marks.forEach(el => {
    const r = el.getBoundingClientRect();
    sx += r.left + r.width / 2;
    sy += r.top + r.height / 2;
  });
  const cx = sx / marks.length - bb.left + box.scrollLeft;
  const cy = sy / marks.length - bb.top + box.scrollTop;

  box.scrollTo({
    left: Math.max(0, cx - box.clientWidth / 2),
    top: Math.max(0, cy - box.clientHeight / 2),
    behavior: (opts && opts.instant) ? 'auto' : 'smooth'
  });
  _hexScrollSave(box);
  return true;
}

/* 縮放級距。上千格的地圖預設會縮得很小,放大才看得清楚 */
let _territoryZoom = 1;
function territoryZoom(dir) {
  // 下限放到 0.25:史詩尺寸的地圖要縮很多才看得到全貌
  const step = _territoryZoom <= 0.5 ? 0.125 : 0.25;
  _territoryZoom = Math.max(0.25, Math.min(4, _territoryZoom + dir * step));
  _territoryZoom = Math.round(_territoryZoom * 1000) / 1000;
  _lastMapSig = null;                       // 強制重繪
  if (typeof StudentApp !== 'undefined' && StudentApp.tab === 'war') StudentApp.render();
  else renderTerritoryLive();
}

/* 縮到整張地圖剛好看得見 */
function territoryFit() {
  const box = document.querySelector('.hex-map-scroll');
  const svg = box && box.querySelector('.hex-map');
  if (!box || !svg) return;
  const natural = svg.getBoundingClientRect().width / _territoryZoom;
  if (!natural) return;
  _territoryZoom = Math.max(0.25, Math.min(4,
    Math.floor((box.clientWidth - 8) / natural * 100) / 100));
  _lastMapSig = null;
  if (typeof StudentApp !== 'undefined' && StudentApp.tab === 'war') StudentApp.render();
  else renderTerritoryLive();
}

/* ============================================
   地圖上的戰況牌
   ────────────────────────────────────────────
   蓋在地圖左上角,常駐。

   為什麼不只靠地圖下面那份排名:投影到教室大螢幕的時候,學生抬頭
   看到的是地圖那一塊,下面的排名根本不在視線裡 —— 而「誰在贏」
   正是他們最想知道的事。做成浮在地圖上,一抬頭就看得到。
============================================ */
function renderMapHud(config, map, highlightGroup) {
  const rows = Territory.standings(config, map);
  if (rows.length === 0) return '';
  const top = rows[0].count || 1;
  return `
    <div class="tg-hud">
      ${rows.map((s, i) => {
        const c = GROUP_COLORS[s.groupIdx % GROUP_COLORS.length];
        return `
          <div class="tg-hud-row ${s.groupIdx === highlightGroup ? 'is-me' : ''}">
            <span class="tg-hud-rank">${i + 1}</span>
            <span class="tg-hud-dot" style="background:${c}"></span>
            <span class="tg-hud-name">第 ${s.groupIdx + 1} 組</span>
            <span class="tg-hud-bar">
              <span class="tg-hud-fill" style="width:${(s.count / top * 100).toFixed(1)}%;
                    background:${c}"></span>
            </span>
            <span class="tg-hud-count">${s.count}</span>
          </div>`;
      }).join('')}
    </div>`;
}

function renderStandings(config, map, highlightGroup) {
  const total = Object.keys(map).length;
  return `<div class="territory-standings">` +
    Territory.standings(config, map).map(s => {
      const pct = total > 0 ? (s.count / total * 100) : 0;
      const color = GROUP_COLORS[s.groupIdx % GROUP_COLORS.length];
      return `
        <div class="standing-row ${s.groupIdx === highlightGroup ? 'is-me' : ''}">
          <span class="standing-name" style="color:${color}">第 ${s.groupIdx + 1} 組</span>
          <span class="standing-bar">
            <span class="standing-fill" style="width:${pct}%; background:${color}"></span>
          </span>
          <span class="standing-count">${s.count}</span>
        </div>`;
    }).join('') + `</div>`;
}

/* 剩餘時間寫成 3:05 */
function formatCountdown(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
