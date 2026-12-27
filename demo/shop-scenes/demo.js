/* ============================================
   技能果實、家具裝飾 DEMO(場景即介面)
   ────────────────────────────────────────────
   #fruit       技能果實(預設)
   #room        家具裝飾
   #fruit-empty / #room-empty  老師還沒上架任何東西的樣子
   畫面用正式的 SceneShop(js/student/13d-scene-shop.js)+ 正式的資料讀法(liveAdapter);
   這裡只放一位假學生、假的兌換(只改這一頁的記憶體,重新整理就回到原樣)。
============================================ */
const Demo = (() => {
  const me = { id: 's1', name: '林小安', totalPoints: 128, currentPoints: 64, starsEarned: 9, starSpent: 0,
    inventory: ['fruit_quiz_cut', 'fruit_war_focus', 'room_rug', 'room_bowl', 'room_water', 'roomstyle_forest'] };
  const allItems = () => SkillEngine.fruitItems().concat(RoomShop.shopItems(), RoomShop.styleShopItems());

  Object.assign(StudentApp, {
    student: me, myPurchases: [], shopItems: allItems(),
    useRoster: false, myPrivate: null,
    /* 正式版的 buy 會跳原生確認框、寫雲端。DEMO 用同樣的檢查與同樣的句子,確認框畫成遊戲樣式 */
    async buy(itemId, currency) {
      const item = this.shopItems.find(i => i.id === itemId); if (!item) return;
      const cur = currency === 'star' ? 'star' : 'point', cost = cur === 'star' ? Number(item.starPrice) : Number(item.price), unit = cur === 'star' ? '★' : '點';
      const have = cur === 'star' ? Math.max(0, this.myStars() - this.pendingCost('star')) : Math.max(0, me.currentPoints - this.pendingCost('point'));
      if (cost > have) { await ask(`${cur === 'star' ? '星星' : '點數'}不夠喔!`, `「${item.name}」要 ${cost} ${unit},你現在有 ${have} ${unit},還差 ${cost - have} ${unit}。`, null); return; }
      const fruit = SkillEngine.skillOfFruit(item.id);
      if (fruit && SkillEngine.owns(me, fruit.id)) { toast('這顆果實你已經有了,一個技能買一次就永久擁有'); return; }
      const name = RoomShop.isStyle(item.id) && PetRoom.styleById(item.roomStyle) ? PetRoom.styleById(item.roomStyle).name : item.name;
      const ok = await ask(`用 ${cost} ${unit}${fruit ? '買' : '兌換'}「${name}」嗎?`, fruit ? '買一次就永久擁有,守護獸每進化一次這個技能就更強。' : '', '兌換');
      if (!ok) return;
      this.myPurchases.push({ itemId, currency: cur, requestedPrice: cost, status: 'pending' });
      toast(`送出了!${fruit ? '技能果實' : '家具'}不用等老師確認(DEMO 不會真的扣)`);
      scene && scene.refresh();
    }
  });
  PetRoom.styles = window.PET_ROOM_STYLES || [];

  /* 遊戲樣式的確認框(正式版是瀏覽器原生的 confirm) */
  function ask(title, body, okText) {
    return new Promise(res => {
      const el = document.createElement('div'); el.className = 'shp-pop dm-ask';
      el.innerHTML = `<div class="shp-scrim"></div><div class="shp-card" role="alertdialog" aria-label="${escapeHtml(title)}">
        <h3 class="dm-ask-h">${escapeHtml(title)}</h3>${body ? `<p class="shp-desc">${escapeHtml(body)}</p>` : ''}
        <div class="shp-buy">${okText ? `<button class="btn btn-accent" data-ok>${escapeHtml(okText)}</button><button class="btn" data-no>先不要</button>` : '<button class="btn btn-accent" data-no>知道了</button>'}</div></div>`;
      document.body.appendChild(el);
      el.addEventListener('click', e => { if (e.target.closest('[data-ok]')) { el.remove(); res(true); } else if (e.target.closest('[data-no]') || e.target.classList.contains('shp-scrim')) { el.remove(); res(false); } });
      (el.querySelector('[data-ok]') || el.querySelector('[data-no]')).focus();
    });
  }
  let toastT = 0;
  function toastFn(msg) {
    let t = document.querySelector('.dm-toast'); if (!t) { t = document.createElement('div'); t.className = 'dm-toast'; document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('is-on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('is-on'), 2600);
  }

  let scene = null;
  const NAMES = { fruit: '技能果實', room: '家具裝飾' };
  function rail() {
    const mobile = innerWidth <= 760;
    return mobile ? 0 : 76;
  }
  function open() {
    const h = (location.hash || '#fruit').slice(1), kind = h.startsWith('room') ? 'room' : 'fruit', empty = h.endsWith('-empty');
    StudentApp.shopItems = empty ? [] : allItems();
    if (scene) { scene.dispose(); scene = null; }
    const app = document.getElementById('app');
    app.innerHTML = `<nav class="dm-rail" aria-label="選單">
        <button data-go="island" title="我的島"><span>🏝️</span>我的島</button>
        <button data-go="fruit" class="${kind === 'fruit' ? 'is-on' : ''}"><span>🍎</span>技能果實</button>
        <button data-go="room" class="${kind === 'room' ? 'is-on' : ''}"><span>🪑</span>家具裝飾</button>
        <button data-go="${kind}-empty" title="老師還沒上架的樣子"><span>📭</span>空的樣子</button>
      </nav>
      <div class="dm-stage" id="dmStage"></div><div class="shp-ui" id="dmUi"></div>`;
    document.body.dataset.scene = kind;
    const ui = document.getElementById('dmUi');
    ui.style.setProperty('--shp-left', rail() + 'px');
    scene = SceneShop.mount(document.getElementById('dmStage'), ui, {
      kind, title: NAMES[kind], adapter: SceneShop.liveAdapter(StudentApp, kind),
      insets: () => ({ left: rail(), top: innerWidth <= 760 ? 120 : 76, bottom: 76 }),
      onBack: () => toast('這裡會回到島上(DEMO 只有這兩棟)')
    });
    if (!scene) app.insertAdjacentHTML('beforeend', '<p class="dm-nogl">這台裝置畫不出 3D。正式版會改用原本的兌換頁。</p>');
    window.__scene = scene;
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-go]'); if (!b) return;
    if (b.dataset.go === 'island') { toast('這裡會回到島上(DEMO 只有這兩棟)'); return; }
    location.hash = b.dataset.go;
  });
  addEventListener('hashchange', open);
  addEventListener('resize', () => { const u = document.getElementById('dmUi'); if (u) u.style.setProperty('--shp-left', rail() + 'px'); });
  open();
  return { toast: toastFn, open, me };
})();
