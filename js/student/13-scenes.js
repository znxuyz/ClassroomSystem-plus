/* ============================================
   島上的建築內部(3.46.0,預設關著)
   ────────────────────────────────────────────
   使用者 12/27 選的「混合版」:學生從島上進到建築裡,原本的功能畫面
   外面換成那棟建築的場景。規則、設定、資料一個都不動 ——
   場景只是背景,裡面放的就是原本那一頁(render 出來的同一份 HTML)。

     2.5D(分層插畫,js/student/13a-scene-paint.js):測驗、積木冒險、蜂巢戰紀、作業
     3D(室內,js/student/13b-scene-3d.js):成就、家具裝飾、技能果實、獎品、排行榜、遊戲大廳、說明
     場景裡可以點的東西(js/student/13c-scene-spots.js,3.47.0):從下面那一頁的卡片長出來
     邏輯挑戰:本來就是一張全螢幕的冒險地圖(iframe),它自己就是 2.5D 場景,這裡不再疊一層

   什麼時候有場景:老師打開「我的島」、這台畫得出島(3.47.1 起和我的島同一個開關,使用者 12/27 要求)。
   名稱一律用原本的功能名稱(使用者要求:學生才看得懂)。

   做法:背景放在 #studentView 外面(#sceneBg,position: fixed),
   StudentApp.render() 整頁重畫時背景不會跟著重建 —— 老師加分、名冊更新一直在 render,
   3D 場景要是每次都重蓋,一節課下來會卡死。換頁才換背景。
   從島上按「進去」會先播一個圓形的轉場(prefers-reduced-motion 就直接切)。
============================================ */
const SceneShell = (() => {
  /* 分頁 → 場景。name 就是左邊選單上的名字(js/student/02-tabs.js NAV) */
  const MAP = {
    quiz:      { look: 'paint', name: '測驗',     scene: 'quiz', native: 'quiz' },   // 3.53.0:學習塔(js/student/13i-scene-quiz.js),一份測驗一層樓
    blocks:    { look: 'paint', name: '積木冒險', scene: 'blocks', native: 'blocks' },   // 3.55.0:冒險地圖(js/student/13k-scene-blocks.js)
    war:       { look: 'paint', name: '蜂巢戰紀', scene: 'war', table: true },   // 3.56.0:地圖攤在蜂巢大廳的作戰桌上(css/scenes.css 的 scene-wartable)
    homework:  { look: 'paint', name: '作業',     scene: 'homework', native: 'homework' },   // 3.54.0:交作品佈告欄(js/student/13j-scene-homework.js)
    achieve:   { look: '3d',    name: '成就',     scene: 'achieve', native: 'achieve' }, // 3.51.0:典藏展示館(js/student/13h-scene-achieve.js)
    shopRoom:  { look: '3d',    name: '家具裝飾', scene: 'room',  shop: 'room' },
    shopFruit: { look: '3d',    name: '技能果實', scene: 'fruit', shop: 'fruit' },
    shop:      { look: '3d',    name: '獎品',     scene: 'prize', shop: 'normal' },
    rank:      { look: '3d',    name: '排行榜',   scene: 'rank', native: 'rank' },   // 3.49.0:榮耀廣場(js/student/13f-scene-rank.js),場景本身就是排行榜
    arcade:    { look: '3d',    name: '遊戲大廳', scene: 'arcade', native: 'arcade' }, // 3.50.0:傳送門大廳(js/student/13g-scene-arcade.js)
    help:      { look: 'book',  name: '說明',     scene: 'help' }   // 3.52.0:攤開在書桌上的冒險手冊(css/scenes.css 的 scene-book),不是 3D 房間
  };
  let bg = null, ui = null, cur = '', stage = null, shopKey = '', natFail = {};

  const still = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };

  /* 兩個開關都開著、這台畫得出島 */
  function on(A) {
    return !!A && typeof A.islandReady === 'function' && A.islandReady();   // 3.47.1 起跟著「我的島」一個開關
  }
  /* 這一頁現在要不要場景。積木冒險打開某一題時是全寬的編輯器,不要背景 */
  function want(A) {
    if (!on(A)) return null;
    const m = MAP[A.tab];
    if (!m) return null;
    if (A.tab === 'blocks' && A.bkTask) return null;
    if (A.activeQuiz) return null;      // 作答畫面是全頁的題目,不要背景
    if (A.tab === 'arcade' && A.arcadeGame) return null;   // 已經進到遊戲裡了
    return A.tab;
  }

  function off() {
    if (stage) { try { stage.dispose(); } catch (e) { console.warn('[場景]', e.message); } }
    stage = null; cur = '';
    if (bg) { bg.remove(); bg = null; }
    if (ui) { ui.remove(); ui = null; }
    shopKey = '';
    document.body.classList.remove('has-scene', 'scene-paint', 'scene-3d', 'scene-shop', 'scene-native', 'scene-book', 'scene-wartable');
    delete document.body.dataset.scene;
  }

  /* 技能果實、家具裝飾、獎品:整間店就是那一頁(3.48.0,js/student/13d-scene-shop.js)。
     維護中就不開店,照原本那張「維護中」 */
  const shopOn = (A, key) => !!MAP[key].shop && typeof SceneShop !== 'undefined' && !(A.tabMaint && A.tabMaint(key));
  /* 場景本身就是那一頁的(3.49.0 起排行榜):維護中就照原本那張「維護中」 */
  const NATIVE = () => ({ rank: typeof SceneRank !== 'undefined' && SceneRank, arcade: typeof SceneArcade !== 'undefined' && SceneArcade, achieve: typeof SceneAchieve !== 'undefined' && SceneAchieve, quiz: typeof SceneQuiz !== 'undefined' && SceneQuiz, homework: typeof SceneHomework !== 'undefined' && SceneHomework, blocks: typeof SceneBlocks !== 'undefined' && SceneBlocks });
  const nativeOn = (A, key) => {
    const k = MAP[key].native; if (!k || !NATIVE()[k]) return false;
    if (k === 'rank') return typeof A.rankData === 'function' && !(A.tabMaint && A.tabMaint(key));
    if (k === 'achieve') return typeof A.achData === 'function' && !(A.tabMaint && A.tabMaint(key));
    if (k === 'quiz') return typeof A.quizData === 'function' && !(A.tabMaint && A.tabMaint(key));
    if (k === 'homework') return typeof A.homeworkData === 'function' && !(A.tabMaint && A.tabMaint(key));
    if (k === 'blocks') return typeof A.blocksData === 'function' && !(A.tabMaint && A.tabMaint(key));
    return typeof ArcHub !== 'undefined';   // 遊戲大廳沒開:場景裡每道門封著(不是退回原本那一頁)
  };
  /* 左邊那條選單佔掉的寬度(店裡的鏡頭要讓開) */
  function railRight() {
    const r = document.querySelector('#studentView .side-rail');
    if (!r) return 0;
    const b = r.getBoundingClientRect();
    return b.width && b.left < innerWidth / 2 && b.height > innerHeight * 0.4 ? Math.round(b.right + 8) : 0;
  }
  function mountShop(A, key) {
    const m = MAP[key];
    if (!ui) { ui = document.createElement('div'); ui.className = 'shp-ui'; ui.id = 'sceneUi'; document.body.appendChild(ui); }
    const narrow = () => innerWidth <= 760 && innerHeight > 520;   // 直拿的手機:牌子排在重新整理、登出下面
    const st = SceneShop.mount(bg, ui, {
      kind: m.shop, title: m.name, adapter: SceneShop.liveAdapter(A, m.shop),
      insets: () => { const l = railRight(); ui.style.setProperty('--shp-left', l + 'px'); const low = innerHeight <= 420 && innerWidth > innerHeight * 1.5;   // 3.61.1 手機橫拿:積分移到上面那一排,貨架往上長
        return { left: l, top: narrow() ? 156 : low ? 58 : 92, bottom: low ? 60 : 76 }; },
      records: () => { const sec = [...document.querySelectorAll('#studentView .student-main .student-section')].find(x => x.querySelector('.student-history')); return sec ? sec.innerHTML : ''; },
      onBack: () => A.setTab('island')
    });
    if (!st) { if (ui) { ui.remove(); ui = null; } return null; }
    shopKey = key;
    return st;
  }

  function build(key, A) {
    const m = MAP[key];
    if (stage) { try { stage.dispose(); } catch (e) { console.warn('[場景]', e.message); } stage = null; }
    if (!bg) {
      bg = document.createElement('div');
      bg.id = 'sceneBg'; bg.setAttribute('aria-hidden', 'true');
      document.body.insertBefore(bg, document.body.firstChild);
    }
    bg.innerHTML = ''; bg.dataset.scene = m.scene;
    if (ui) { ui.remove(); ui = null; }
    shopKey = '';
    let look = m.look;
    if (A && shopOn(A, key)) { stage = mountShop(A, key); if (stage) look = 'shop'; }
    if (A && nativeOn(A, key) && !natFail[key]) {
      try { stage = NATIVE()[m.native].mount(bg, A, { left: railRight, top: () => (innerWidth <= 760 && innerHeight > 520 ? 112 : 76) }); }
      catch (e) { console.warn('[場景] ' + m.name, e.message); stage = null; }
      if (stage) look = 'native'; else natFail[key] = true;   // 蓋不出來就退回原本的(不要每次 render 都重試)
    }
    if (look === '3d') {
      stage = typeof SceneRoom3D !== 'undefined' ? SceneRoom3D.mount(bg, m.scene) : null;
      if (!stage) look = 'paint';     // 畫不出 3D(沒有 WebGL):退回插畫
    }
    if (look === 'book') bg.innerHTML = '<div class="scn-desk"><i class="scn-lamp"></i><i class="scn-map"></i><i class="scn-quill"></i><i class="scn-ink"></i><i class="scn-books"></i><i class="scn-compass"></i></div>';   // 書桌是畫的,手冊就是那一頁
    if (look === 'paint') stage = ScenePaint.mount(bg, m.scene);
    bg.dataset.look = look;
    document.body.classList.add('has-scene');
    document.body.dataset.scene = m.scene;     // 面板的樣式跟著那一棟(css/scenes.css)
    document.body.classList.toggle('scene-paint', look === 'paint');
    document.body.classList.toggle('scene-3d', look === '3d' || look === 'shop' || look === 'native');
    document.body.classList.toggle('scene-shop', look === 'shop');
    document.body.classList.toggle('scene-native', look === 'native');
    document.body.classList.toggle('scene-book', look === 'book');
    document.body.classList.toggle('scene-wartable', !!m.table && look === 'paint');
    cur = key;
    if (m.table && look === 'paint') fitWarTable(0);
  }

  /* 3.59.0 蜂巢戰紀的作戰桌:大螢幕一進來,地圖放大到剛好填滿桌面(原本固定 100%,寬螢幕上桌子大、地圖小)。
     只動一次、只在還是 100% 的時候(學生自己按過放大縮小就不管);手機不動。縮放本身用原本的 _territoryZoom */
  function fitWarTable(n) {
    if (cur !== 'war' || typeof _territoryZoom === 'undefined' || _territoryZoom !== 1 || innerWidth <= 760 || innerHeight <= 520) return;
    const box = document.querySelector('body.scene-wartable .hex-map-scroll'), svg = box && box.querySelector('.hex-map');
    if (!box || !svg) { if (n < 6) setTimeout(() => fitWarTable(n + 1), 250); return; }
    const r = svg.getBoundingClientRect(), b = box.getBoundingClientRect(), cs = getComputedStyle(box);
    const maxH = Math.min(parseFloat(cs.maxHeight) || 1e9, innerHeight - b.top - 30), aw = box.clientWidth - 40, ah = maxH - 40;
    if (!r.width || !r.height || aw <= 0 || ah <= 0) return;
    const z = Math.min(2, Math.floor(Math.min(aw / r.width, ah / r.height) * 20) / 20);
    if (z < 1.15) return;
    _territoryZoom = z; if (typeof _lastMapSig !== 'undefined') _lastMapSig = null;
    if (typeof StudentApp !== 'undefined' && StudentApp.tab === 'war') StudentApp.render();
  }

  /* 標題和「回到島上」:每次 render 都會被洗掉,所以每次補回去 */
  /* 3.61.0 作戰桌上的道具(指南針、作戰令、骰子)只在地圖上下真的空著的時候擺出來;放大地圖蓋滿桌面就收起來 */
  function warProps() {
    if (cur !== 'war') return;
    requestAnimationFrame(() => {
      const box = document.querySelector('body.scene-wartable .hex-map-scroll'), svg = box && box.querySelector('.hex-map'), wrap = box && box.closest('.hex-map-wrap');
      if (!wrap) return;
      const room = box.clientHeight - svg.getBoundingClientRect().height;
      document.body.classList.toggle('war-props', room > 230 && box.scrollWidth <= box.clientWidth + 2);   // 掛在 body:地圖每次重畫都換掉整個 .hex-map-wrap
    });
  }
  function head(A, key) {
    if (key === 'war') warProps();
    const main = document.querySelector('#studentView .student-main');
    if (!main || main.parentNode.querySelector(':scope > .scn-head')) return;
    const el = document.createElement('div');
    el.className = 'scn-head';
    el.innerHTML = `<span class="scn-ribbon">${escapeHtml(MAP[key].name)}</span>
      <button type="button" class="scn-back" onclick="StudentApp.setTab('island')">
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>回到島上</button>`;
    main.before(el);   // 3.48.0:標題和場景裡的東西在面板外面(面板在右邊,場景在左邊)
    if (MAP[key].native && stage && stage.native) return;   // 場景本身就是那一頁,不用另外一排
    if (MAP[key].look === 'book') return;   // 手冊沒有場景裡的東西
    /* 場景裡可以點的東西(3.47.0,js/student/13c-scene-spots.js):從下面那一頁長出來 */
    const row = document.createElement('div');
    row.className = 'scn-stage';
    const sp = typeof SceneSpots !== 'undefined' ? SceneSpots.build(MAP[key].scene) : null;
    if (sp && sp.html) {
      row.classList.add('has-spots');
      row.innerHTML = `<div class="scn-spots" role="group" aria-label="${escapeHtml(MAP[key].name)}">${sp.html}</div>`;
      SceneSpots.bind(row, MAP[key].scene, sp.cards);
    }
    el.after(row);
  }

  /* render() 之後呼叫:該有場景就補上,不該有就收掉 */
  function sync(A) {
    const key = want(A);
    if (!key) { if (bg || cur) off(); return; }
    // 這一次 render 走的是一般頁面才有 .student-main;房間、島、全螢幕遊戲都沒有
    if (!document.querySelector('#studentView .student-main')) { off(); return; }
    const shopNow = shopOn(A, key), natNow = nativeOn(A, key) && !natFail[key];
    const same = cur && MAP[cur].scene === MAP[key].scene && bg && bg.isConnected && (shopKey === key) === shopNow && !!(stage && stage.native) === natNow;
    if (!same) build(key, A); else { cur = key; if (shopKey && stage && stage.refresh) stage.refresh(); if (stage && stage.native) stage.update(A); }
    head(A, key);
  }

  /* 從島上進建築:圓形的轉場蓋起來 → 換頁 → 打開 */
  function iris(go) {
    if (still()) { go(); return; }
    const el = document.createElement('div');
    el.className = 'scn-iris';
    document.body.appendChild(el);
    requestAnimationFrame(() => el.classList.add('is-close'));
    setTimeout(() => {
      go();
      requestAnimationFrame(() => { el.classList.remove('is-close'); el.classList.add('is-open'); });
      setTimeout(() => el.remove(), 420);
    }, 300);
  }

  return { MAP, on, want, sync, off, iris, get key() { return cur; }, get stage() { return stage; } };
})();

(function () {
  const A = StudentApp;
  const render = A.render;
  A.render = function () {
    const r = render.apply(this, arguments);
    try { SceneShell.sync(this); } catch (e) { console.warn('[場景]', e.message); SceneShell.off(); }
    return r;
  };
  /* 從島上走進一棟建築才播轉場;左邊選單換頁照舊直接換 */
  const setTab = A.setTab;
  A.setTab = function (tab) {
    const args = arguments;
    if (this.tab === 'island' && SceneShell.MAP[tab] && SceneShell.on(this)) {
      SceneShell.iris(() => setTab.apply(this, args));
      return;
    }
    return setTab.apply(this, args);
  };
})();
