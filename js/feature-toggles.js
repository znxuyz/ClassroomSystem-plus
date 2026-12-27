/* ============================================
   功能開關(設定 → 功能開關)
   ────────────────────────────────────────────
   功能越來越多,老師要能一個一個關掉:某個班還沒教到積木、
   某個遊戲出了問題要先停一下、這學期不想開商店……

   關掉 ≠ 消失。學生端的選單照樣看得到那一格,點進去是一張
   「XX 正在維護中」的圖。孩子看到功能整個不見,會以為是自己
   被擋掉了、或是電腦壞了;看到「維護中」就知道是老師那邊的事。

   開關放在哪裡 —— 跟著它管的那份資料走,學生端本來就讀得到:
     state.features.off[war|blocks|logic|shop|room]  整個功能(新的,見 FEATURE_DEFAULTS)
     state.arcade.enabled                       遊戲大廳(原本就有)
     state.arcade.off[遊戲 id]                   每一個遊戲
     state.skills.off[領域]                      每一個領域的技能果實
   預設全部開著(遊戲大廳例外,本來就是預設關),已經在跑的班不受影響。

   技能果實關掉的效果:那個領域的果實在商店裡標「維護中」不能買,
   已經買過的技能暫時用不了(老師發的授權表也會拿掉,伺服器那端一起擋)。
   再打開就全部回來,買過的不會不見。
============================================ */

/* 有技能果實的領域,各自一個開關。順序 = 設定頁上的順序 */
const FEATURE_LIST = [
  { key: 'war',    name: '蜂巢戰紀', fruit: 'war' },
  { key: 'quiz',   name: '測驗',     fruit: 'quiz', always: true },
  { key: 'blocks', name: '積木冒險', fruit: 'blocks' },
  { key: 'logic',  name: '邏輯挑戰', hint: '關掉之後,已經答對的紀錄和積分都還在' },
  { key: 'shop',   name: '商店',     fruit: 'shop', hint: '老師上架的獎品與技能果實' },
  { key: 'room',   name: '家具',     hint: '家具與房間風格的兌換;已經擺好的家具不受影響' },
  { key: 'pet',    name: '守護獸',   fruit: 'pet', always: true },
  { key: 'island', name: '我的島',   hint: '學生從守護獸房間開門走出去,是自己的一座島,島上的設施就是原本的功能(新功能,預設關著)' },
  { key: 'scenes', name: '島上的建築內部', hint: '從島上進到建築裡,原本的功能畫面外面是那棟建築的場景;規則和設定都不變。要先打開「我的島」(新功能,預設關著)' }
];

/* 新功能預設關著(CLAUDE.md:新功能上線一律預設關閉)。這幾個是「沒設定 = 關著」,
   打開時存 off[key] = false;其他舊功能照舊是「沒設定 = 開著」 */
const FEATURE_DEFAULT_OFF = ['island', 'scenes'];
function featureOffIn(cfg, key) {
  const v = cfg && cfg.off ? cfg.off[key] : undefined;
  return v === undefined ? FEATURE_DEFAULT_OFF.includes(key) : !!v;
}

/* 技能果實某個領域開著沒。skills = state.skills 或學生端的 classSkills */
SkillEngine.areaOn = function (skills, area) {
  return !(skills && skills.off && skills.off[area]);
};

/* 老師發的授權表只發開著的領域 —— 關掉的那幾個,伺服器那端也用不了 */
(function () {
  const orig = SkillEngine.grantsFor;
  SkillEngine.grantsFor = function (students, skills, now) {
    const out = orig.call(this, students, skills, now);
    Object.keys(out.g).forEach(sid => {
      const row = out.g[sid];
      Object.keys(row).forEach(id => {
        const sk = this.byId(id);
        if (sk && !this.areaOn(skills, sk.area)) delete row[id];
      });
      if (!Object.keys(row).length) delete out.g[sid];
    });
    return out;
  };
})();

/* ---------- 維護中的圖 ----------
   一個扳手靠在齒輪上,前面一支三角錐。線條用 currentColor,
   兩種主題都跟著換色;三角錐那一塊用 --mild,意思是「注意」。 */
const MAINT_ART = `
  <svg class="maint-art" viewBox="0 0 120 96" aria-hidden="true" focusable="false">
    <g class="maint-gear">
      <path d="M52 14l4-6h8l4 6 7 3 7-2 5 5-2 7 3 7 6 4v8l-6 4-3 7 2 7-5 5-7-2-7 3-4 6h-8l-4-6-7-3-7 2-5-5 2-7-3-7-6-4v-8l6-4 3-7-2-7 5-5 7 2z"/>
      <circle cx="60" cy="40" r="11"/>
    </g>
    <path class="maint-wrench" d="M86 22a10 10 0 0 0-13 12L48 59a5 5 0 1 0 7 7l25-25a10 10 0 0 0 12-13l-6 6-6-1-1-6z"/>
    <g class="maint-cone">
      <path d="M22 88l12-40h6l12 40z"/>
      <path class="maint-cone-band" d="M27 72h20l-2.4-8H29.4z"/>
      <path d="M16 88h42"/>
    </g>
  </svg>`;

Object.assign(StudentApp, {
  /* 整個功能有沒有被老師關掉。war / blocks / logic / shop / room */
  featureOff(key) {
    return featureOffIn(this.featureCfg, key);
  },

  /* 這個遊戲是不是單獨關掉了(遊戲大廳開著,這一個在維護) */
  gameOff(gameId) {
    const c = this.arcadeCfg;
    const v = c && c.off ? c.off[gameId] : undefined;
    if (v === undefined) return ARCADE_DEFAULT_OFF.includes(gameId);
    return !!v;
  },

  /* 這個領域的技能果實開著沒 */
  fruitAreaOn(area) {
    return SkillEngine.areaOn(this.classSkills, area);
  },

  /* 這一格現在是不是維護中(tabState 與左邊選單用) */
  tabMaint(key) {
    if (key === 'war' || key === 'blocks' || key === 'logic' || key === 'room' || key === 'island') return this.featureOff(key);
    if (key === 'shopRoom') return this.featureOff('room');
    if (key === 'shop' || key === 'shopFruit') return this.featureOff('shop');
    if (key === 'arcade') return !(this.arcadeOn && this.arcadeOn());
    return false;
  },

  /* 整頁的「維護中」。name 是功能的名字;沒給就寫「功能」 */
  maintPage(name, hint) {
    return `
      <div class="student-empty is-page is-maint" role="status">
        ${MAINT_ART}
        <div class="student-empty-title">${escapeHtml(name || '功能')}正在維護中</div>
        <div class="student-empty-hint">${escapeHtml(hint ||
          '老師暫時把這裡關起來了,打開之後就會恢復。你的積分和收藏都還在,不會不見。')}</div>
      </div>`;
  },

  /* 每一格維護中時顯示的名字 */
  MAINT_NAME: { war: '蜂巢戰紀', blocks: '積木冒險', logic: '邏輯挑戰', shop: '商店', shopFruit: '商店',
                shopRoom: '家具商店', arcade: '遊戲大廳', island: '我的島' }
});

/* ---------- 把「維護中」接到各個分頁上 ----------
   用包一層的方式,不去改每一頁自己的畫法:
   維護中的時候直接回那張圖,不是的時候照原本的走。 */
(function () {
  const A = StudentApp;

  /* 維護中的格子一定看得到(live),上面不掛數字 */
  const tabState = A.tabState;
  A.tabState = function (key, pending) {
    if (this.tabMaint(key)) {
      /* 兌換的兩類只有「有上架東西」的時候才算一格 —— 本來就看不到的,
         維護中也不必冒出來 */
      if (key === 'shopRoom' || key === 'shopFruit') {
        const s = tabState.call(this, key, pending);
        return { live: s.live, badge: 0, maint: true };
      }
      return { live: true, badge: 0, maint: true };
    }
    return tabState.call(this, key, pending);
  };

  const wrap = (fn, key) => {
    const orig = A[fn];
    A[fn] = function () {
      const k = typeof key === 'function' ? key.call(this) : key;
      if (this.tabMaint(k)) return this.maintPage(this.MAINT_NAME[k]);
      return orig.apply(this, arguments);
    };
  };
  wrap('renderWarTab', 'war');
  wrap('renderBlocksTab', 'blocks');
  wrap('renderLogicTab', 'logic');
  wrap('renderArcadeTab', 'arcade');
  wrap('renderIslandTab', 'island');
  wrap('renderShopTab', function () { return this.tab; });

  /* 遊戲大廳關著 / 這個遊戲在維護 → 不進全螢幕的遊戲畫面 */
  const full = A.arcadeFullPage;
  A.arcadeFullPage = function () {
    if (this.arcadeGame && this.gameOff(this.arcadeGame)) return false;
    return full.apply(this, arguments);
  };

  /* 技能果實關掉的領域:買過的技能暫時當作沒有 —— 技能列、按鈕、
     加成全部跟著收起來(它們都是先問 owns 的) */
  const owns = A.owns;
  A.owns = function (skillId) {
    const sk = SkillEngine.byId(skillId);
    if (sk && !this.fruitAreaOn(sk.area)) return false;
    return owns.call(this, skillId);
  };
  const mySkills = A.mySkills;
  A.mySkills = function () {
    return mySkills.call(this).filter(s => this.fruitAreaOn(s.area));
  };

  /* 兌換的最後一道:維護中的東西不送出申請 */
  const buy = A.buy;
  A.buy = function (itemId, currency) {
    const kind = this.SHOP_KIND(itemId);
    const fruit = SkillEngine.skillOfFruit(itemId);
    if ((kind === 'room' && this.featureOff('room'))
        || ((kind === 'normal' || kind === 'fruit') && this.featureOff('shop'))
        || (fruit && !this.fruitAreaOn(fruit.area))) {
      toast('這一項正在維護中,老師打開之後就能換');
      return;
    }
    return buy.call(this, itemId, currency);
  };
})();

/* 遊戲大廳裡,單獨關掉的遊戲:封面蓋一層「維護中」,點了不會進去 */
(function () {
  const open = ArcHub.open;
  ArcHub.open = function (id) {
    if (StudentApp.gameOff(id)) {
      const g = ARC_GAMES.find(x => x.id === id);
      toast(`「${g ? g.name : '這個遊戲'}」正在維護中,老師打開之後就能玩`);
      return;
    }
    return open.call(this, id);
  };
  const buy = ArcHub.buy;
  ArcHub.buy = function (id) {
    if (StudentApp.gameOff(id)) return ArcHub.open(id);
    return buy.call(this, id);
  };
})();

/* ============================================
   老師端:設定 → 功能開關
============================================ */
const FeatureAdmin = {
  off(key) { return featureOffIn(state.features, key); },
  fruitOn(area) { return SkillEngine.areaOn(state.skills, area); },
  gameOn(id) {
    const v = ((state.arcade || {}).off || {})[id];
    return v === undefined ? !ARCADE_DEFAULT_OFF.includes(id) : !v;
  },
  skillsOn() { return !!SkillEngine.cfg(state.skills).enabled; }
};

function renderFeatureToggles() {
  const box = document.getElementById('featureBoard');
  if (!box) return;
  const skillsOn = FeatureAdmin.skillsOn();
  const arcadeOn = !!(state.arcade && state.arcade.enabled);
  const games = (typeof ARC_GAMES !== 'undefined' ? ARC_GAMES : []).filter(g => g.ready);

  /* 一列 = 一個開關。sub 是掛在上一列底下的(那個功能的技能果實、某一個遊戲) */
  const row = ({ id, label, hint, on, sub, part, disabled, onchange }) => `
    <label class="ft-row ${sub ? 'is-sub' : ''} ${part ? 'is-part' : ''} ${disabled ? 'is-disabled' : ''}" for="${id}">
      <input type="checkbox" id="${id}" ${on ? 'checked' : ''} ${disabled ? 'disabled' : ''}
             onchange="${onchange}" />
      <span class="ft-text">
        <span class="ft-name">${escapeHtml(label)}</span>
        ${hint ? `<span class="ft-hint">${escapeHtml(hint)}</span>` : ''}
      </span>
      <span class="ft-state ${on ? 'is-on' : 'is-off'}">${on ? '開放中' : '維護中'}</span>
    </label>`;

  const fruitRow = (f, parentName) => row({
    id: `ftFruit-${f.fruit}`,
    label: `${parentName}的技能果實`,
    hint: skillsOn ? '' : '守護獸技能還沒啟用(在「設定 → 遊戲設定」打開)',
    on: skillsOn && FeatureAdmin.fruitOn(f.fruit),
    sub: !f.always, disabled: !skillsOn,
    onchange: `applyFeatureFruit('${f.fruit}', this.checked)`
  });

  const learn = FEATURE_LIST.filter(f => ['war', 'quiz', 'blocks', 'logic'].includes(f.key));
  const store = FEATURE_LIST.filter(f => ['shop', 'room', 'pet', 'island', 'scenes'].includes(f.key));
  const group = list => list.map(f => f.always
    ? fruitRow(f, f.name)
    : row({ id: `ft-${f.key}`, label: f.name, hint: f.hint, on: !FeatureAdmin.off(f.key),
            onchange: `applyFeatureToggle('${f.key}', this.checked)` })
      + (f.fruit ? fruitRow(f, f.name) : '')).join('');

  /* 一個遊戲裡面的每一款(拼圖指揮隊):掛在那個遊戲底下 */
  const partRows = g => (g.parts ? g.parts() : []).map(p => {
    const id = `${g.id}.${p.id}`, up = arcadeOn && FeatureAdmin.gameOn(g.id);
    return row({
      id: `ftGame-${g.id}-${p.id}`, label: p.name, sub: true, part: true,
      hint: up ? p.hint : `${g.name}關著的時候,每一款都是維護中`,
      on: up && FeatureAdmin.gameOn(id), disabled: !up,
      onchange: `applyFeatureGame('${id}', this.checked)`
    });
  }).join('');

  box.innerHTML = `
    <div class="quiz-mode-hint">
      關掉的功能,學生端<strong>選單上仍然看得到</strong>,點進去是「正在維護中」的畫面 ——
      這樣孩子知道是老師暫停的,不會以為自己被擋掉。
      只影響<strong>這一個班</strong>;打開之後一切照舊,買過的東西不會不見。
    </div>

    <div class="ft-section">
      <div class="ft-title">學習挑戰</div>
      <div class="rules-editor">${group(learn)}</div>
    </div>

    <div class="ft-section">
      <div class="ft-title">兌換與守護獸</div>
      <div class="rules-editor">${group(store)}</div>
    </div>

    <div class="ft-section">
      <div class="ft-title">遊戲大廳</div>
      <div class="rules-editor">
        ${row({ id: 'ft-arcade', label: '遊戲大廳',
                hint: '每個遊戲的開啟價在下面那一張卡調整',
                on: arcadeOn, onchange: 'applyFeatureArcade(this.checked)' })}
        ${games.map(g => row({
          id: `ftGame-${g.id}`, label: g.name, sub: true,
          hint: arcadeOn ? '' : '遊戲大廳關著的時候,每個遊戲都是維護中',
          on: arcadeOn && FeatureAdmin.gameOn(g.id), disabled: !arcadeOn,
          onchange: `applyFeatureGame('${g.id}', this.checked)`
        }) + partRows(g)).join('')}
      </div>
    </div>`;
}

function featureSaved(name, on) {
  save();
  renderFeatureToggles();
  toast(on ? `${name}已開放` : `${name}改成維護中`);
}

function applyFeatureToggle(key, on) {
  const off = { ...((state.features || {}).off || {}) };
  if (on) { if (FEATURE_DEFAULT_OFF.includes(key)) off[key] = false; else delete off[key]; }
  else if (FEATURE_DEFAULT_OFF.includes(key)) delete off[key];   // 回到預設(關著),舊資料不多一筆
  else off[key] = true;
  state.features = { ...(state.features || {}), off };
  const f = FEATURE_LIST.find(x => x.key === key);
  featureSaved(f ? f.name : '功能', on);
}

function applyFeatureFruit(area, on) {
  const prev = SkillEngine.cfg(state.skills);
  const off = { ...(prev.off || {}) };
  if (on) delete off[area]; else off[area] = true;
  state.skills = { ...prev, off };
  /* 授權表跟著重發,關掉的領域伺服器那端也用不了 */
  if (typeof SkillAdmin !== 'undefined') SkillAdmin.publishIfStale();
  if (typeof renderSkillBoard === 'function') renderSkillBoard();
  const f = FEATURE_LIST.find(x => x.fruit === area);
  featureSaved(`${f ? f.name : ''}的技能果實`, on);
}

function applyFeatureArcade(on) {
  state.arcade = { ...ARCADE_DEFAULTS, ...(state.arcade || {}), enabled: on };
  if (typeof ArcadeShop !== 'undefined') ArcadeShop.syncShelf(state.arcade);
  if (typeof renderArcadeSettings === 'function') renderArcadeSettings();
  featureSaved('遊戲大廳', on);
}

function applyFeatureGame(id, on) {
  const off = { ...((state.arcade || {}).off || {}) };
  if (on) { if (ARCADE_DEFAULT_OFF.includes(id)) off[id] = false; else delete off[id]; }
  else off[id] = true;
  state.arcade = { ...ARCADE_DEFAULTS, ...(state.arcade || {}), off };
  if (typeof ArcadeShop !== 'undefined') ArcadeShop.syncShelf(state.arcade);   // 預設關著的遊戲,打開才上架
  const [gid, pid] = id.split('.'), g = ARC_GAMES.find(x => x.id === gid);
  const p = pid && g && g.parts ? g.parts().find(x => x.id === pid) : g;
  featureSaved(p ? `「${p.name}」` : '遊戲', on);
}
