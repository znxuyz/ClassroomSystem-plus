/* ============================================
   兌換商店
   ────────────────────────────────────────────
   老師上架獎品並訂價,學生用自己的可用積分兌換。

   為什麼扣點不在學生端做?
   學生沒有權限改班級資料,而且就算給了權限,前端的數字也擋不住
   有心人改。學生送出的只是一張「兌換申請」,實際的餘額檢查、扣點、
   扣庫存全部在老師端執行,這也是唯一有完整資料可以判斷的地方。

   積分是雙軌的:
   · 累積經驗 totalPoints — 只增不減,決定守護獸進化到哪一階
   · 可用積分 currentPoints — 兌換獎品時扣的就是這個
   學生每得一分,兩邊同時增加,所以兌換獎品不會讓守護獸退化。
============================================ */

/* 舊版內建商品。保留是為了讓先前的兌換紀錄仍查得到名稱,
   新的班級不會用到。 */
const LEGACY_SHOP_ITEMS = [
  { id: 'heal_fruit',   name: '療癒果實',     icon: '🍎', price: 8 },
  { id: 'energy_fruit', name: '元氣果實',     icon: '🍊', price: 15 },
  { id: 'growth_fruit', name: '成長果實',     icon: '🍓', price: 30 },
  { id: 'crown',        name: '黃金王冠',     icon: '👑', price: 50 },
  { id: 'scarf',        name: '溫暖圍巾',     icon: '🧣', price: 20 },
  { id: 'flower',       name: '山林花環',     icon: '🌸', price: 18 },
  { id: 'glasses',      name: '智慧之眼',     icon: '👓', price: 25 },
  { id: 'bowtie',       name: '紳士領結',     icon: '🎀', price: 22 },
  { id: 'star',         name: '榮耀之星',     icon: '⭐', price: 35 },
  { id: 'rename',       name: '靈獸命名卷軸', icon: '📜', price: 12 }
];

/* 舊程式碼(報表、AI 分析)還在用這個名字查商品 */
const SHOP_ITEMS = LEGACY_SHOP_ITEMS;

/* 新班級的建議起手式,老師可以直接改或刪掉 */
const STARTER_SHOP_ITEMS = [
  { name: '免寫一項作業', icon: '📝', price: 30, description: '任選一項當日作業免寫' },
  { name: '和老師吃午餐', icon: '🍱', price: 50, description: '和老師一起吃午餐聊天' },
  { name: '當一日小老師', icon: '🎓', price: 40, description: '協助老師帶領一節課的活動' },
  { name: '選座位優先權', icon: '💺', price: 60, description: '下次換座位時優先選擇' },
  { name: '小點心一份',   icon: '🍪', price: 20, description: '老師準備的小點心' },
  { name: '播放一首歌',   icon: '🎵', price: 25, description: '下課時間播放你點的歌' },
  /* 改名卡的 id 必須固定(見 js/01-constants.js)——
     結算時要認得出它才能發放改名次數。 */
  { id: RENAME_CARD_ID, name: RENAME_CARD.name, icon: RENAME_CARD.icon,
    price: RENAME_CARD.price, description: RENAME_CARD.description }
];

/* 單獨上架改名卡。
   給「已經載過範例獎品」的班級用 —— 他們不會想為了一張卡再載一次六項。 */
/* 系統內建的獎品:技能果實與守護獸改名卡。
   它們不是老師要親手交出去的東西 —— 果實買了就直接會用那個技能,
   改名卡買了就能在守護獸頁面改名。所以不必經過「標記已發放」,
   扣點成功就直接記成已發放,也不會佔著老師的待發放清單。
   老師自己上架的獎品(鉛筆、免寫一次作業、和老師吃午餐)照舊要發。 */
/* 家具與房間風格也是:它們只存在於系統裡,老師沒有東西要親手交出去,
   放進「待發放」只會讓老師多按一次、學生多等一次(老師回報過)。 */
function isSystemShopItem(itemId) {
  return itemId === RENAME_CARD_ID || SkillEngine.isFruit(itemId)
      || (typeof RoomShop !== 'undefined' && RoomShop.isRoomThing(itemId))
      || (typeof ArcadeShop !== 'undefined' && ArcadeShop.isPass(itemId));
}

function addRenameCard() {
  if (state.shopItems.some(i => i.id === RENAME_CARD_ID)) {
    toast('改名卡已經在架上了');
    return;
  }
  state.shopItems.push({
    ...RENAME_CARD, stock: null, active: true, createdAt: Date.now()
  });
  save();
  renderShopItems();
  toast('✦ 已上架守護獸改名卡');
}

function findShopItem(itemId) {
  return (state.shopItems || []).find(i => i.id === itemId)
      || LEGACY_SHOP_ITEMS.find(i => i.id === itemId)
      || null;
}

/* ============================================
   獎品管理(老師端)
============================================ */

function addShopItem() {
  const name  = document.getElementById('shopItemName').value.trim();
  const icon  = document.getElementById('shopItemIcon').value.trim() || '🎁';
  const price = parseInt(document.getElementById('shopItemPrice').value);
  const starRaw = (document.getElementById('shopItemStars') || {}).value || '';
  const stockRaw = document.getElementById('shopItemStock').value.trim();
  const desc  = document.getElementById('shopItemDesc').value.trim();

  if (!name) { toast('請輸入獎品名稱'); return; }
  const starPrice = starRaw.trim() === '' ? 0 : Math.max(0, parseInt(starRaw) || 0);
  /* 兩種價錢至少要有一種 —— 兩種都空的獎品誰也買不到 */
  if ((isNaN(price) || price < 0) && !starPrice) { toast('請輸入有效的點數'); return; }

  state.shopItems.unshift({
    id: 'item_' + Date.now(),
    name,
    icon,
    price: isNaN(price) ? 0 : price,
    starPrice,     // 0 = 不能用星星換
    // 留空代表數量不限,例如「免寫作業」這種不會用完的獎勵
    stock: stockRaw === '' ? null : Math.max(0, parseInt(stockRaw) || 0),
    description: desc,
    active: true,
    createdAt: Date.now()
  });

  ['shopItemName', 'shopItemIcon', 'shopItemPrice', 'shopItemStars',
   'shopItemStock', 'shopItemDesc']
    .forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });

  save();
  renderShopItems();
  toast(`已上架「${name}」`);
}

function loadStarterShopItems() {
  if (state.shopItems.length > 0 &&
      !confirm('這會在現有獎品之後加入 6 項範例,確定嗎?')) return;

  STARTER_SHOP_ITEMS.forEach((item, i) => {
    // 已經有的不要重複上架(改名卡可能是單獨加過的)
    if (item.id && state.shopItems.some(x => x.id === item.id)) return;
    state.shopItems.push({
      id: item.id || ('item_' + Date.now() + '_' + i),
      ...item,
      stock: null,
      active: true,
      createdAt: Date.now()
    });
  });
  save();
  renderShopItems();
  toast('已加入 6 項範例獎品,可自行修改或刪除');
}

function updateShopItem(itemId, field, value) {
  const item = state.shopItems.find(i => i.id === itemId);
  if (!item) return;

  if (field === 'price' || field === 'starPrice') {
    const n = value === '' ? 0 : parseInt(value);
    if (isNaN(n) || n < 0) return;
    item[field] = n;
    /* 老師親手改過的星星價不再是「系統算的」——
       之後換算方式再怎麼改,都不會把這一顆蓋回去。 */
    if (field === 'starPrice') item.starAuto = false;
  } else if (field === 'stock') {
    item.stock = value === '' ? null : Math.max(0, parseInt(value) || 0);
  } else {
    item[field] = value;
  }
  save();
}

function toggleShopItem(itemId) {
  const item = state.shopItems.find(i => i.id === itemId);
  if (!item) return;
  item.active = !item.active;
  save();
  renderShopItems();
  toast(item.active ? `「${item.name}」已上架` : `「${item.name}」已下架`);
}

function deleteShopItem(itemId) {
  const item = state.shopItems.find(i => i.id === itemId);
  if (!item) return;
  if (!confirm(`確定刪除「${item.name}」?已兌換的紀錄會保留。`)) return;
  state.shopItems = state.shopItems.filter(i => i.id !== itemId);
  save();
  renderShopItems();
}

/* 哪一件獎品正在編輯。一次只開一件 ——
   全部同時可編輯就是原本那個「整頁都是輸入框」的樣子。 */
let _editingShopItem = null;

function editShopItem(id) {
  _editingShopItem = id;
  renderShopItems();
}

/* 快捷列。目前只有「上架改名卡」—— 它是固定 id 的特殊商品,
   沒辦法像一般獎品那樣用上面的表單新增。 */
function renderShopQuickRow() {
  const el = document.getElementById('shopQuickRow');
  if (!el) return;
  const has = state.shopItems.some(i => i.id === RENAME_CARD_ID);
  el.innerHTML = has ? '' : `
    <button class="btn btn-ghost btn-small" onclick="addRenameCard()">
      ✎ 上架守護獸改名卡(${RENAME_CARD.price} 點)</button>`;
}

function renderShopItems() {
  renderShopQuickRow();
  const el = document.getElementById('shopItemList');
  if (!el) return;

  if (state.shopItems.length === 0) {
    el.innerHTML = `<div class="empty-state">
      <div class="empty-state-icon">🎁</div>
      <div>還沒有獎品。用上方表單新增,或
        <a href="#" onclick="loadStarterShopItems(); return false;">載入範例獎品</a>
      </div>
    </div>`;
    return;
  }

  el.innerHTML = renderShopGroups(state.shopItems, shopItemCard);
}

/* 照「在哪裡用得到」把技能果實分區,一般獎品放最前面。
   十七顆果實平鋪成一長條時,老師要調某一區的價錢得一顆一顆找。
   學生端用的是同一套分法(見 StudentApp.shopFruitGroups)——
   兩邊看到的順序一樣,老師講「第二區那顆」學生才找得到。 */
function renderShopGroups(items, card) {
  const isFruit = id => typeof SkillEngine !== 'undefined' && SkillEngine.isFruit(id);
  const isRoom = id => typeof RoomShop !== 'undefined' && RoomShop.isRoomThing(id);
  /* 遊戲大廳通行證在「設定 → 遊戲設定」管,不列在這裡 */
  const isPass = id => typeof ArcadeShop !== 'undefined' && ArcadeShop.isPass(id);
  const normal = items.filter(i => !isFruit(i.id) && !isRoom(i.id) && !isPass(i.id));
  const fruits = items.filter(i => isFruit(i.id));
  const rooms = items.filter(i => isRoom(i.id));

  const groups = groupByArea(fruits, it => {
    const sk = SkillEngine.skillOfFruit(it.id);
    return sk && sk.area;
  });

  const grid = list => `<div class="shop-item-grid">${list.map(card).join('')}</div>`;

  return `
    ${normal.length ? `
      ${groups.length || rooms.length
         ? '<div class="shop-group-title">🎁 一般獎品</div>' : ''}
      ${grid(normal)}` : ''}
    ${rooms.length ? `
      <div class="shop-group-title">🪑 守護獸的房間
        <small>家具可以自由擺放,風格可以隨時切換</small></div>
      ${grid(rooms)}` : ''}
    ${groups.length ? `
      <div class="shop-group-title">✦ 技能果實
        <small>學生買一次就永久擁有,守護獸每進化一階就更強</small></div>
      ${groups.map(g => `
        <div class="shop-subgroup">
          <div class="shop-subtitle">${g.info.icon} ${escapeHtml(g.info.name)}
            <span>${g.items.length} 顆</span></div>
          ${grid(g.items)}
        </div>`).join('')}` : ''}`;
}

/* 一張獎品卡(老師端)。平常長得像一件獎品,按了「編輯」才變成表單。 */
function shopItemCard(item) {
    const out = item.stock !== null && item.stock <= 0;
    /* 技能果實用技能自己的圖,不要用 emoji 欄位。
       學生端本來就是這樣畫的,只有老師端這邊還停在「一格 emoji 輸入框」——
       於是同一件東西,老師看到 ⚔️,學生看到真正的圖。 */
    const fruit = (typeof SkillEngine !== 'undefined')
      ? SkillEngine.skillOfFruit(item.id) : null;

    /* 平常長得像一件獎品,按了「編輯」才變成表單。
       以前四個輸入框永遠攤在那裡 —— 功能沒問題,但整頁看起來像
       沒做完的後台,而且老師一眼看不出「這件獎品長什麼樣」。 */
    if (_editingShopItem !== item.id) {
      return `
      <div class="shop-item-card ${item.active ? '' : 'inactive'} ${out ? 'is-out' : ''}
                  ${fruit ? 'is-fruit' : ''}">
        <div class="shop-item-view">
          <div class="shop-item-emoji">${fruit
            ? skillIconHtml(fruit, 38)
            : escapeHtml(item.icon || '🎁')}</div>
          <div class="shop-item-main">
            <div class="shop-item-title">${escapeHtml(item.name)}</div>
            ${item.description
              ? `<div class="shop-item-desc">${escapeHtml(item.description)}</div>` : ''}
            <div class="shop-item-tags">
              ${item.price > 0 || !(item.starPrice > 0)
                ? `<span class="shop-tag is-price">${item.price} 點</span>` : ''}
              ${item.starPrice > 0
                ? `<span class="shop-tag is-star">★ ${item.starPrice}</span>` : ''}
              <span class="shop-tag ${out ? 'is-out' : ''}">${
                item.stock === null ? '不限' : '剩 ' + item.stock + ' 份'}</span>
              ${item.active ? '' : '<span class="shop-tag is-off">已下架</span>'}
            </div>
          </div>
        </div>
        <div class="shop-item-actions">
          <button class="btn btn-ghost btn-small"
                  onclick="editShopItem('${item.id}')">編輯</button>
          <button class="btn btn-ghost btn-small" onclick="toggleShopItem('${item.id}')">
            ${item.active ? '下架' : '上架'}</button>
          <button class="btn btn-ghost btn-small"
                  onclick="deleteShopItem('${item.id}')">刪除</button>
        </div>
      </div>`;
    }

    return `
      <div class="shop-item-card is-editing">
        <div class="field-row">
          ${fruit ? `
            <div class="field" style="flex:0 0 62px;">
              <span class="field-label">圖示</span>
              <div class="shop-item-emoji">${skillIconHtml(fruit, 34)}</div>
            </div>`
          : `
            <label class="field" style="flex:0 0 62px;">
              <span class="field-label">圖示</span>
              <input type="text" class="rule-editor-input" value="${escapeHtml(item.icon || '')}"
                     maxlength="4" style="text-align:center;"
                     onchange="updateShopItem('${item.id}','icon',this.value)" />
            </label>`}
          <label class="field grow">
            <span class="field-label">獎品名稱</span>
            <input type="text" class="rule-editor-input" value="${escapeHtml(item.name)}"
                   onchange="updateShopItem('${item.id}','name',this.value)" />
          </label>
        </div>
        <label class="field">
          <span class="field-label">說明(選填)</span>
          <input type="text" class="rule-editor-input" placeholder="學生看得到的一句話"
                 value="${escapeHtml(item.description || '')}"
                 onchange="updateShopItem('${item.id}','description',this.value)" />
        </label>
        <div class="field-row">
          <label class="field grow">
            <span class="field-label">點數</span>
            <input type="number" class="rule-editor-input" min="0" value="${item.price}"
                   onchange="updateShopItem('${item.id}','price',this.value)" />
          </label>
          <label class="field grow">
            <span class="field-label">星星價(留空 = 不收星星)</span>
            <input type="number" class="rule-editor-input" min="0" placeholder="—"
                   value="${item.starPrice > 0 ? item.starPrice : ''}"
                   onchange="updateShopItem('${item.id}','starPrice',this.value)" />
          </label>
          <label class="field grow">
            <span class="field-label">庫存(留空 = 不限)</span>
            <input type="number" class="rule-editor-input" min="0" placeholder="不限"
                   value="${item.stock === null ? '' : item.stock}"
                   onchange="updateShopItem('${item.id}','stock',this.value)" />
          </label>
        </div>
        <div class="shop-item-actions">
          <button class="btn btn-primary btn-small" onclick="editShopItem(null)">完成</button>
        </div>
      </div>`;
}

/* ============================================
   兌換申請的處理(老師端)
   ────────────────────────────────────────────
   學生一送出申請就自動結算,老師只需要負責實際把獎品給出去。
============================================ */

const PurchaseWatch = {
  unsub: null,
  all: [],
  processing: false,

  start() {
    this.stop();
    if (!isCloudMode()) return;
    this.unsub = Cloud.watchPurchases(state.classId, list => {
      this.all = list;
      this.process();
      renderPurchaseList();
      updatePurchaseBadge();
    });
  },

  stop() {
    if (this.unsub) { this.unsub(); this.unsub = null; }
    this.all = [];
  },

  /* 把還沒結算的申請一次處理完。
     同時只跑一輪,否則連續兩筆申請可能都讀到扣款前的餘額。 */
  async process() {
    if (this.processing) return;
    const pending = this.all.filter(p => p.status === 'pending');
    if (pending.length === 0) return;

    this.processing = true;
    try {
      /* 先把卡牌收藏花掉的點數入帳,才不會讓同一份點數在商店再花一次 */
      if (typeof CardSync !== 'undefined' && CardSync.enabled()) await CardSync.run();
      // 依送出時間處理,先按的人先扣,庫存只剩一份時才公平
      pending.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));

      for (const p of pending) {
        const { result, revert } = this.settle(p);
        try {
          await Cloud.updatePurchase(state.classId, p.id, result);
        } catch (e) {
          // 點數已經扣了但申請單還停在 pending —— 不還原的話,
          // 下一次快照會把同一筆再結算一次,學生等於被扣兩次。
          console.error('[Shop] 兌換結算寫回失敗,已還原:', e);
          if (revert) revert();
          toast('兌換結算寫回失敗,已還原點數');
        }
      }
      save();
      renderAll();
    } finally {
      this.processing = false;
    }

    // 處理期間進來的新申請,它們的快照被上面的鎖擋掉了,這裡補跑一輪。
    // 只看這一輪沒碰過的,否則寫回一直失敗時會無限重試。
    const tried = new Set(pending.map(p => p.id));
    if (this.all.some(p => p.status === 'pending' && !tried.has(p.id))) this.process();
  },

  /* 檢查並實際扣點。
     回傳 { result: 要寫回申請單的狀態, revert: 寫回失敗時的還原函式 }。 */
  settle(p) {
    const no = reason => ({ result: { status: 'rejected', reason }, revert: null });

    const student = state.students.find(s => s.id === p.studentId);
    if (!student) return no('找不到這位學生');

    const item = findShopItem(p.itemId);
    if (!item) return no('這項獎品已被移除');
    if (!item.active) return no('這項獎品已下架');
    if (item.stock !== null && item.stock <= 0) return no('獎品已兌換完畢');

    /* 技能果實:一個技能買一次就永久擁有,所以重複申請要擋下來 ——
       不然學生多按幾次就白白被扣好幾次點數。 */
    const fruit = SkillEngine.skillOfFruit(item.id);
    if (fruit && SkillEngine.owns(student, fruit.id)) {
      return no('已經有這顆果實了,一個技能買一次就好');
    }

    /* 家具同理:房間裡一樣的東西只需要一件。 */
    const furniture = (typeof RoomShop !== 'undefined') ? RoomShop.rawId(item.id) : null;
    if (furniture && RoomShop.has(student, furniture)) {
      return no('房間裡已經有這一件了');
    }
    if (typeof ArcadeShop !== 'undefined' && ArcadeShop.isPass(item.id)
        && ArcadeShop.owns(student, ArcadeShop.gameOf(item.id))) {
      return no('這個遊戲已經開啟了');
    }
    const style = (typeof RoomShop !== 'undefined') ? RoomShop.rawStyleId(item.id) : null;
    if (style && RoomShop.hasStyle(student, style)) {
      return no('已經有這一種房間風格了');
    }

    /* 議價:價格打折。折扣倍率記在技能使用紀錄上(已被安全規則核對),
       而且同一筆技能只能吃掉一次 —— 所以重複結算不會重複打折。
       果實本身不給打折。 */
    /* 雙貨幣:學生申請時選的那一種。
       能不能用星星付,以**老師這一端的獎品設定**為準 ——
       申請單上寫什麼不算數(學生送出後老師可能把星星價拿掉)。 */
    const byStar = p.currency === 'star';
    if (byStar && !(Number(item.starPrice) > 0)) {
      return no('這項獎品現在不能用星星換');
    }

    let price = byStar ? Number(item.starPrice) : item.price;
    let discountNote = '';
    if (!byStar && !fruit && p.skillUseId && typeof SkillAdmin !== 'undefined' && SkillAdmin.on()) {
      const use = SkillAdmin.byId(p.skillUseId);
      if (use && use.skillId === 'shop_discount' && use.power > 0
          && SkillAdmin.claim(p.skillUseId, student.id, 'shop_discount')) {
        price = Math.floor(item.price * use.power);
        discountNote = `(🏷️ 議價 ${Math.round(use.power * 10)} 折,原價 ${item.price})`;
      }
    }

    // 以老師端的價格為準,不採用申請單上的 —— 學生送出後老師可能改價
    if (byStar) {
      if (!StarBank.spend(student, price)) {
        return no(`星星不夠(需要 ${price} 顆,還有 ${StarBank.available(student)} 顆)`);
      }
    } else {
      if (student.currentPoints < price) {
        return no(`可用積分不足(需要 ${price} 分)`);
      }
      student.currentPoints -= price;
    }
    if (item.stock !== null) item.stock -= 1;

    if (!student.inventory) student.inventory = [];
    student.inventory.push(item.id);

    /* 改名卡:兌換成功就多一次改名機會。
       次數記在老師這邊(學生寫不了班級資料),學生改名時送請求過來,
       由這一端核對次數再套用 —— 所以買一張就只能改一次。 */
    const isRename = item.id === RENAME_CARD_ID;
    if (isRename) student.renameLeft = (student.renameLeft || 0) + 1;

    const record = {
      studentId: student.id,
      itemId: item.id,
      itemName: item.name,
      time: Date.now(),
      price,
      currency: byStar ? 'star' : 'point'
    };
    state.shopHistory.push(record);

    /* 系統內建的獎品直接記成已發放(見 isSystemShopItem)。
       auto 留著,清單上才能寫「自動發放」而不是讓老師以為自己發過了。 */
    const auto = isSystemShopItem(item.id);
    toast(`${student.name} 用 ${price} ${byStar ? '顆星' : '點'}兌換了「${item.name}」${discountNote}`);
    return {
      result: auto
        ? { status: 'delivered', settledPrice: price, settledAt: Date.now(),
            deliveredAt: Date.now(), auto: true }
        : { status: 'paid', settledPrice: price, settledAt: Date.now() },
      revert: () => {
        if (byStar) StarBank.refund(student, price);
        else student.currentPoints += price;
        if (isRename) student.renameLeft = Math.max(0, (student.renameLeft || 0) - 1);
        if (item.stock !== null) item.stock += 1;
        const i = student.inventory.lastIndexOf(item.id);
        if (i >= 0) student.inventory.splice(i, 1);
        const h = state.shopHistory.indexOf(record);
        if (h >= 0) state.shopHistory.splice(h, 1);
      }
    };
  },

  markDelivered(purchaseId) {
    Cloud.updatePurchase(state.classId, purchaseId, {
      status: 'delivered',
      deliveredAt: Date.now()
    }).catch(e => toast('更新失敗:' + e.message));
  },

  /* 退回已扣的點數。獎品發不出來時用。 */
  async refund(purchaseId) {
    const p = this.all.find(x => x.id === purchaseId);
    if (!p) return;
    const student = state.students.find(s => s.id === p.studentId);
    if (!student) return;
    const byStar = p.currency === 'star';
    const unit = byStar ? '顆星' : '點';
    if (!confirm(`確定退還「${p.itemName}」的 ${p.settledPrice} ${unit}給 ${student.name}?`)) return;

    /* 星星也要退得回去 —— 退不回去的話,被退過一次的孩子
       下次就不敢用星星付了。 */
    if (byStar) StarBank.refund(student, p.settledPrice || 0);
    else student.currentPoints += p.settledPrice || 0;
    const idx = student.inventory ? student.inventory.indexOf(p.itemId) : -1;
    if (idx >= 0) student.inventory.splice(idx, 1);
    /* 改名卡退點要把改名次數一起收回 —— 不收的話學生退了點數還能改名字。
       技能果實不必特別處理:會不會用那個技能看的就是背包。 */
    if (p.itemId === RENAME_CARD_ID) {
      student.renameLeft = Math.max(0, (student.renameLeft || 0) - 1);
    }

    const item = findShopItem(p.itemId);
    if (item && item.stock !== null) item.stock += 1;

    save();
    renderAll();
    await Cloud.updatePurchase(state.classId, purchaseId, {
      status: 'refunded', refundedAt: Date.now()
    });
    toast(`已退還 ${p.settledPrice} ${unit}`);
  }
};

function updatePurchaseBadge() {
  const el = document.getElementById('purchaseBadge');
  if (!el) return;
  const n = PurchaseWatch.all.filter(p => p.status === 'paid').length;
  el.textContent = n > 0 ? n : '';
  el.style.display = n > 0 ? '' : 'none';
}

function renderPurchaseList() {
  const el = document.getElementById('purchaseList');
  if (!el) return;

  if (!isCloudMode()) {
    el.innerHTML = '<div class="empty-state">需要登入雲端,學生才能自行兌換</div>';
    return;
  }

  /* 家具、房間風格、技能果實是系統自動發的,老師不必一筆一筆看;
     果實只看「哪一顆換得多」的統計(fruitStatsHtml) */
  const isAutoKind = id => SkillEngine.isFruit(id)
    || (typeof RoomShop !== 'undefined' && RoomShop.isRoomThing(id));
  const shown = PurchaseWatch.all.filter(p => !isAutoKind(p.itemId));
  const waiting = shown.filter(p => p.status === 'paid')
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  const done = shown.filter(p => p.status !== 'paid' && p.status !== 'pending')
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
    .slice(0, 30);

  const row = (p, isWaiting) => `
    <div class="purchase-row ${p.status}">
      <span class="purchase-icon">${escapeHtml(p.itemIcon || '🎁')}</span>
      <span class="purchase-main">
        <strong>${escapeHtml(p.studentName)}</strong> · ${escapeHtml(p.itemName)}
        <span class="purchase-meta">
          ${p.settledPrice != null
            ? (p.currency === 'star' ? '★ ' + p.settledPrice : p.settledPrice + ' 點') : ''}
          ${p.status === 'rejected' ? ' · 未成立:' + escapeHtml(p.reason || '') : ''}
          ${p.status === 'delivered' ? (p.auto ? ' · 自動發放' : ' · 已發放') : ''}
          ${p.status === 'refunded' ? (p.currency === 'star' ? ' · 已退星星' : ' · 已退點') : ''}
        </span>
      </span>
      ${isWaiting ? `
        <button class="btn btn-primary btn-small"
                onclick="PurchaseWatch.markDelivered('${p.id}')">標記已發放</button>` : ''}
      ${isWaiting || p.status === 'delivered' ? `
        <button class="btn btn-ghost btn-small"
                onclick="PurchaseWatch.refund('${p.id}')"
                >退${p.currency === 'star' ? '星星' : '點'}</button>` : ''}
    </div>`;

  el.innerHTML = `
    <div class="purchase-section-title">待發放 ${waiting.length > 0 ? `(${waiting.length})` : ''}</div>
    ${waiting.length > 0
      ? waiting.map(p => row(p, true)).join('')
      : '<div class="empty-state" style="padding:20px;">目前沒有待發放的獎品</div>'}

    ${done.length > 0 ? `
      <div class="purchase-section-title" style="margin-top:24px;">最近紀錄</div>
      ${done.map(p => row(p, false)).join('')}` : ''}

    ${FruitStats.html()}
  `;
  FruitStats.load();
}

/* 技能果實兌換統計:進這一頁時讀一次(整頁重新整理才會再讀),
   只讀果實的兌換單,不訂閱 */
const FruitStats = {
  counts: null, loading: false,
  async load() {
    if (this.counts || this.loading || !isCloudMode()) return;
    const fruits = state.shopItems.filter(i => SkillEngine.isFruit(i.id));
    if (!fruits.length) return;
    this.loading = true;
    try {
      this.counts = await Cloud.countPurchasesByItem(state.classId, fruits.map(f => f.id));
    } catch (e) {
      console.warn('[果實統計] 讀取失敗:', e.message);
      this.counts = {};
    }
    this.loading = false;
    renderPurchaseList();
  },
  html() {
    const fruits = state.shopItems.filter(i => SkillEngine.isFruit(i.id));
    if (!fruits.length) return '';
    if (!this.counts) return `<div class="purchase-section-title" style="margin-top:24px;">技能果實兌換統計</div>
      <div class="empty-state" style="padding:20px;">讀取中…</div>`;
    const rows = fruits.map(f => ({ f, n: this.counts[f.id] || 0 })).sort((a, b) => b.n - a.n);
    const max = Math.max(1, ...rows.map(r => r.n));
    return `
      <div class="purchase-section-title" style="margin-top:24px;">技能果實兌換統計(這學期)</div>
      <div class="fruit-stats">
        ${rows.map(({ f, n }) => `
          <div class="fruit-stat-row">
            <span class="fruit-stat-name">${escapeHtml(f.icon || '🍎')} ${escapeHtml(f.name)}</span>
            <span class="fruit-stat-bar"><span style="width:${Math.round(n / max * 100)}%"></span></span>
            <span class="fruit-stat-n">${n}</span>
          </div>`).join('')}
      </div>`;
  }
};

/* 進入商店分頁時的總渲染 */
function renderShopView() {
  const activeSubtab = document.querySelector('#shopView .sub-tab.active');
  const name = activeSubtab ? activeSubtab.dataset.subtab : 'shopItems';
  if (name === 'shopItems') renderShopItems();
  if (name === 'purchases') renderPurchaseList();
  if (name === 'tasks') renderTasksList();
}
