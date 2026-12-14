/* ============================================
   蜂巢戰紀 — 老師端介面
   ────────────────────────────────────────────
   題庫管理、戰況看板、遊戲中調整設定、手動開放/封鎖。
   只有老師會用到,學生端不載入這一段也能運作。
============================================ */

/* ============================================
   老師端
============================================ */

function createTerritoryQuestion() {
  const text = document.getElementById('tqText').value.trim();
  const diff = document.getElementById('tqDifficulty').value;
  const opts = ['tqA', 'tqB', 'tqC', 'tqD'].map(id => document.getElementById(id).value.trim());
  const answer = parseInt(document.querySelector('input[name="tqAnswer"]:checked')?.value ?? '0');

  if (!text) { toast('請輸入題目'); return; }
  if (opts.filter(Boolean).length < 2) { toast('至少要有兩個選項'); return; }
  if (!opts[answer]) { toast('被標為正確答案的那一格是空的'); return; }

  state.territoryQuestions.unshift({
    id: 'tq_' + Date.now(), text, options: opts, answer,
    difficulty: diff, createdAt: Date.now()
  });

  document.getElementById('tqText').value = '';
  ['tqA', 'tqB', 'tqC', 'tqD'].forEach(id => { document.getElementById(id).value = ''; });

  save();
  renderTerritoryQuestions();
  publishTerritoryQuestions();
  toast(`已新增${DIFFICULTY[diff].label}題目`);
}

function deleteTerritoryQuestion(id) {
  state.territoryQuestions = state.territoryQuestions.filter(q => q.id !== id);
  save();
  renderTerritoryQuestions();
  publishTerritoryQuestions();
}

/* 題庫有三份:
     · classes/{id}/tqbank/s0..s7   老師的本體,含答案,分片(改一題只動一片)
     · territory/questions          給學生看的,不含答案
     · territory/answers            給安全規則核對的答案表
   三份都要更新,但只有第一份是「資料」—— 後兩份是從它衍生出來的,
   所以順序是:先存本體,再發布。本體存失敗就不發布,免得學生看到的
   題目和老師手上的對不起來。

   all = true 代表整批取代(匯入、還原備份),八片全部重寫。 */
async function publishTerritoryQuestions(all) {
  if (!isCloudMode()) return;
  try {
    const changed = await QuestionBank.persist(state.classId, all);
    if (changed > 0) {
      // 讓別台知道題庫動了(它們只看得到主文件)
      state.tqRev = QuestionBank.rev();
      save();
    }
    await Cloud.publishTerritoryQuestions(state.classId, state.territoryQuestions);
  } catch (e) {
    console.error('[蜂巢戰紀] 題庫發布失敗:', e);
    toast('題庫同步失敗:' + e.message);
  }
}

function renderTerritoryQuestions() {
  const el = document.getElementById('tqList');
  if (!el) return;

  const qs = state.territoryQuestions;
  if (qs.length === 0) {
    el.innerHTML = '<div class="empty-state"><div class="empty-state-icon">◆</div><div>題庫是空的,先新增幾題</div></div>';
    return;
  }

  const byDiff = {};
  qs.forEach(q => { byDiff[q.difficulty] = (byDiff[q.difficulty] || 0) + 1; });

  el.innerHTML = `
    <div class="tq-summary">
      共 ${qs.length} 題 ·
      ${Object.entries(DIFFICULTY).map(([k, d]) =>
        `<span style="color:${d.color}">${d.label} ${byDiff[k] || 0}</span>`).join(' · ')}
    </div>` +
    qs.map(q => `
      <div class="tq-row">
        <span class="tq-diff" style="background:${DIFFICULTY[q.difficulty].color}">
          ${DIFFICULTY[q.difficulty].label} +${DIFFICULTY[q.difficulty].points}
        </span>
        <span class="tq-text">${escapeHtml(q.text)}</span>
        <span class="tq-answer">答:${'ABCD'[q.answer]}</span>
        <button class="btn btn-ghost btn-small" onclick="deleteTerritoryQuestion('${q.id}')">✕</button>
      </div>`).join('');
}

/* ---------- 開局 / 控制 ---------- */

async function startTerritoryGame() {
  if (!isCloudMode()) { toast('需要登入雲端才能進行蜂巢戰紀'); return; }

  const groups = state.currentGroups && state.currentGroups.length
    ? state.currentGroups
    : (state.groupSets.length ? state.groupSets[state.groupSets.length - 1].groups : []);

  if (groups.length < 2) { toast('請先到「班級管理 → 隨機分組」分出至少兩組'); return; }
  if (state.territoryQuestions.length === 0) { toast('題庫是空的,先新增幾題'); return; }
  if (TerritoryGame.config && !confirm('目前有一局進行中,重新開始會清空現有戰況。確定嗎?')) return;

  const sizeId = document.getElementById('tgSize').value;
  const size = MAP_SIZES.find(s => s.id === sizeId) || MAP_SIZES[1];
  const config = Territory.createConfig(groups, {
    shape: document.getElementById('tgShape').value,
    radius: size.radius,
    seed: Date.now() % 2147483647,
    threshold: parseInt(document.getElementById('tgThreshold').value) || 5,
    battleSeconds: parseInt(document.getElementById('tgBattle').value) || 90,
    answerSeconds: Math.max(0, parseInt(document.getElementById('tgAnswerSeconds').value) || 0),
    wrongPenalty: parseInt(document.getElementById('tgWrongPenalty').value) || 0,
    penaltyFloor: parseInt(document.getElementById('tgPenaltyFloor').value) || 0,
    maxSwaps: Math.max(0, parseInt(document.getElementById('tgMaxSwaps').value) || 0),
    cooldownWrong: Math.max(0, parseInt(document.getElementById('tgCooldownWrong').value) || 0),
    cooldownSeconds: Math.max(0, parseInt(document.getElementById('tgCooldownSeconds').value) || 0),
    openFrom: (document.getElementById('tgOpenFrom') || {}).value || '',
    openTo: (document.getElementById('tgOpenTo') || {}).value || '',
    stageMode: document.getElementById('tgStageMode').value,
    stageSeconds: parseInt(document.getElementById('tgStageSeconds').value) || 300
  });

  try {
    await publishTerritoryQuestions();
    await Cloud.clearTerritoryEvents(state.classId);
    await Cloud.saveTerritoryConfig(state.classId, config);  // config 本身不含 snapshot,等於重置
    toast(`✦ 蜂巢戰紀開始!${MAP_SHAPES[config.shape].name} ${Territory.cellsOf(config).length} 格,${groups.length} 組`);
  } catch (e) {
    console.error(e);
    toast('開局失敗:' + e.message);
  }
}

async function endTerritoryGame() {
  if (!TerritoryGame.config) return;
  if (!confirm('確定結束這一局?')) return;
  await Cloud.saveTerritoryConfig(state.classId,
    { ...TerritoryGame.config, status: 'ended', endedAt: Date.now() });
  toast('蜂巢戰紀已結束');
}

/* 手動模式下,老師按一次往中心多開一圈 */
async function openNextRing() {
  const c = TerritoryGame.config;
  if (!c) return;
  const depth = Math.min(c.maxDepth + 1, (c.openDepth || 1) + 1);
  await Cloud.saveTerritoryConfig(state.classId, { ...c, openDepth: depth });
  toast(`已開放到基地外第 ${depth} 圈`);
}

function renderTerritoryBoard() {
  const el = document.getElementById('territoryBoard');
  if (!el) return;

  if (!isCloudMode()) {
    el.innerHTML = '<div class="empty-state">需要登入雲端才能進行蜂巢戰紀</div>';
    return;
  }
  const c = TerritoryGame.config;
  if (!c) {
    el.innerHTML = '<div class="empty-state"><div class="empty-state-icon">⬡</div><div>尚未開局。設定好上方選項後按「開始新的一局」</div></div>';
    return;
  }

  const nextAt = Territory.nextStageAt(c);
  const depth = Territory.openDepthAt(c, Date.now());

  el.innerHTML = `
    <div class="territory-status">
      <span class="territory-badge ${c.status}">${c.status === 'running' ? '進行中' : '已結束'}</span>
      <span>${MAP_SHAPES[c.shape] ? MAP_SHAPES[c.shape].name : ''} ·
            ${Object.keys(TerritoryGame.map).length} 格 · 門檻 ${c.threshold} 分 ·
            爭奪 ${c.battleSeconds} 秒</span>
      <span class="territory-stage">
        基地外 ${depth}/${c.maxDepth} 圈${
          nextAt ? ` · 下一圈 ${formatCountdown(nextAt - Date.now())}` : ' · 已全部開放'}
      </span>
      <div style="flex:1"></div>
      ${c.stageMode === 'manual' && depth <= c.maxDepth
        ? '<button class="btn btn-accent btn-small" onclick="openNextRing()">往外開一圈</button>' : ''}
      ${c.status === 'running' && !TerritoryEdit.active
        ? '<button class="btn btn-ghost btn-small" onclick="TerritoryEdit.enter()">手動開放/封鎖</button>' : ''}
      ${c.status === 'running'
        ? '<button class="btn btn-ghost btn-small" onclick="toggleLiveSettings()">調整設定</button>' : ''}
      ${TerritoryGame.events.length >= COMPACT_SUGGEST_AT
        ? `<button class="btn btn-accent btn-small" onclick="compactTerritory()"
             title="作答紀錄已累積 ${TerritoryGame.events.length} 筆,壓縮可加快所有人的載入">
             壓縮戰況(${TerritoryGame.events.length})</button>`
        : ''}
      ${c.status === 'running'
        ? '<button class="btn btn-ghost btn-small" onclick="endTerritoryGame()">結束這一局</button>' : ''}
      ${typeof SFX !== 'undefined' ? sfxToggleHtml() : ''}
      ${c.status === 'running' && (c.maxSwaps || 0) > 0 ? `
        <div class="tg-swap-warn">
          這一局<strong>全班都能換題(每次攻擊 ${c.maxSwaps} 次)</strong>——
          換題現在是「✋ 巧手」那個技能的能力,這一局是在改成技能之前開的,
          所以還留著舊的設定。
          <button class="btn btn-ghost btn-small" onclick="swapsToSkillOnly()">
            改成只有巧手能換</button>
        </div>` : ''}
    </div>
    ${_liveSettingsOpen ? renderLiveSettings(c) : ''}
    ${/* 排名蓋在地圖上了(renderMapHud),這裡不再重複一份 */''}
    ${renderHexMap(c, TerritoryGame.map, {
        zoom: _territoryZoom,
        editMode: TerritoryEdit.active,
        selected: TerritoryEdit.selected
      })}`;
}

/* ============================================
   遊戲中調整設定
   ────────────────────────────────────────────
   地圖不是存檔、是由事件重播出來的,所以門檻、爭奪秒數、答錯倒扣
   這幾項「改了會連過去一起重算」—— 把門檻調高,之前打下來的地可能
   直接被吐回去。所以改這些之前會先把目前戰況存成快照鎖住,
   改動只從現在開始生效。
============================================ */

let _liveSettingsOpen = false;

function toggleLiveSettings() {
  _liveSettingsOpen = !_liveSettingsOpen;
  _lastMapSig = null;
  renderTerritoryBoard();
}

function renderLiveSettings(c) {
  return `
    <div class="tg-live-settings">
      <div class="tg-live-title">遊戲中調整設定</div>
      <div class="tg-live-row">
        <label>佔領門檻</label>
        <input type="number" id="lsThreshold" class="rule-editor-input" style="width:80px;"
               value="${c.threshold}" min="1" max="30" />
        <label>分</label>

        <label style="margin-left:10px;">爭奪時間</label>
        <input type="number" id="lsBattle" class="rule-editor-input" style="width:90px;"
               value="${c.battleSeconds}" min="15" max="600" />
        <label>秒</label>

        <label style="margin-left:10px;">每題限時</label>
        <input type="number" id="lsAnswer" class="rule-editor-input" style="width:90px;"
               value="${c.answerSeconds || 0}" min="0" max="300" />
        <label>秒(0=不限)</label>

        <label style="margin-left:10px;">答錯倒扣</label>
        <input type="number" id="lsPenalty" class="rule-editor-input" style="width:80px;"
               value="${c.wrongPenalty || 0}" min="0" max="10" />
        <label>分,最多扣到</label>
        <input type="number" id="lsFloor" class="rule-editor-input" style="width:80px;"
               value="${c.penaltyFloor || 0}" min="0" max="30" />
        <label>分(0=無下限)</label>
      </div>

      <div class="tg-live-row">
        <label>可換題</label>
        <input type="number" id="lsSwaps" class="rule-editor-input" style="width:80px;"
               value="${Math.max(0, c.maxSwaps || 0)}" min="0" max="5" />
        <label>次(0 = 只有巧手能換)</label>

        <label style="margin-left:10px;">連錯</label>
        <input type="number" id="lsCoolN" class="rule-editor-input" style="width:80px;"
               value="${c.cooldownWrong === undefined ? 3 : c.cooldownWrong}" min="0" max="10" />
        <label>題,冷卻</label>
        <input type="number" id="lsCoolSec" class="rule-editor-input" style="width:80px;"
               value="${c.cooldownSeconds === undefined ? 60 : c.cooldownSeconds}" min="0" max="600" />
        <label>秒(0=不冷卻)</label>

        <label style="margin-left:10px;">開放</label>
        <input type="time" id="lsOpenFrom" class="rule-editor-input" style="width:120px;"
               value="${c.openFrom || ''}" />
        <label>～</label>
        <input type="time" id="lsOpenTo" class="rule-editor-input" style="width:120px;"
               value="${c.openTo || ''}" />
        <label>(都空 = 全天)</label>

        <label class="tg-live-check" style="margin-left:10px;">
          <input type="checkbox" id="lsStrict" ${c.strictMode !== false ? 'checked' : ''} />
          嚴格作答(全螢幕,離開或切分頁就作廢)
        </label>
        <div style="flex:1"></div>
        <button class="btn btn-ghost btn-small" onclick="toggleLiveSettings()">取消</button>
        <button class="btn btn-primary btn-small" onclick="applyLiveSettings()">套用</button>
      </div>

      <div class="tg-live-note">
        門檻、爭奪時間、答錯倒扣會影響「重新計算整場戰況」的結果。
        套用前系統會先把目前的地圖鎖成快照,所以<strong>已經打下來的地不會被吐回去</strong>,
        改動從現在開始算。
      </div>
    </div>`;
}

/* 把這一局的換題次數歸零 —— 換題就只剩「✋ 巧手」那一條路。
   做成一顆按鈕而不是自動改:老師也可能是故意開放給全班的,
   不該替他決定。 */
async function swapsToSkillOnly() {
  const c = TerritoryGame.config;
  if (!c) return;
  if (!confirm('把這一局的「可換題」改成 0 嗎?\n\n'
    + '改完之後,只有學會「✋ 巧手」的孩子能換題。\n'
    + '已經打下來的地不受影響。')) return;
  try {
    await Cloud.saveTerritoryConfig(state.classId, { ...c, maxSwaps: 0 });
    toast('✦ 換題已改成只有巧手能用');
  } catch (e) {
    toast('改不了:' + e.message);
  }
}

async function applyLiveSettings() {
  const c = TerritoryGame.config;
  if (!c) return;

  const next = {
    threshold: parseInt(document.getElementById('lsThreshold').value) || c.threshold,
    battleSeconds: parseInt(document.getElementById('lsBattle').value) || c.battleSeconds,
    answerSeconds: Math.max(0, parseInt(document.getElementById('lsAnswer').value) || 0),
    wrongPenalty: parseInt(document.getElementById('lsPenalty').value) || 0,
    penaltyFloor: parseInt(document.getElementById('lsFloor').value) || 0,
    maxSwaps: Math.max(0, parseInt(document.getElementById('lsSwaps').value) || 0),
    cooldownWrong: Math.max(0, parseInt(document.getElementById('lsCoolN').value) || 0),
    cooldownSeconds: Math.max(0, parseInt(document.getElementById('lsCoolSec').value) || 0),
    strictMode: document.getElementById('lsStrict').checked,
    openFrom: (document.getElementById('lsOpenFrom') || {}).value || '',
    openTo: (document.getElementById('lsOpenTo') || {}).value || ''
  };

  // 會影響重播結果的三項,改了就得先鎖住現況
  const rewrites = next.threshold !== c.threshold
                || next.battleSeconds !== c.battleSeconds
                || next.wrongPenalty !== (c.wrongPenalty || 0)
                || next.penaltyFloor !== (c.penaltyFloor || 0);

  const inBattle = Object.values(TerritoryGame.map).filter(x => x.battle).length;
  if (rewrites && !confirm(
      `這次調整會影響整場戰況的重新計算,所以會先把目前的地圖鎖成快照。\n\n` +
      `· 已經打下來的地維持不變\n` +
      `· 作答紀錄不會被刪,舊題目不會重新開放\n` +
      (inBattle > 0 ? `· 目前有 ${inBattle} 格正在交戰,累積的分數和剩下的時間都會保留,時間到時用新的門檻判定\n` : '') +
      `· 新的設定從現在開始生效\n\n要套用嗎?`)) return;

  try {
    toast('套用中…');
    const merged = { ...c, ...next };
    if (rewrites) {
      /* 鎖住現況:存成快照,並把壓縮點推到最後一筆事件。
         舊紀錄不刪 —— 刪了「誰答過哪一題」就跟著消失,舊題目會重新開放。
         不讀就等於不算,效果一樣,而且順便省下大家的讀取量。 */
      Object.assign(merged, TerritoryGame.compaction());
    }
    await Cloud.saveTerritoryConfig(state.classId, merged);

    _liveSettingsOpen = false;
    _lastMapSig = null;
    toast('✦ 設定已更新');
  } catch (e) {
    console.error(e);
    toast('套用失敗:' + e.message);
  }
}

function renderTerritoryFeed() {
  const el = document.getElementById('territoryFeed');
  if (!el) return;

  const log = [...TerritoryGame.log].reverse().slice(0, 20);
  if (log.length === 0) {
    el.innerHTML = '<div class="empty-state" style="padding:20px;">還沒有任何地塊易主</div>';
    return;
  }

  el.innerHTML = log.map(e => e.draw
    ? `<div class="feed-row void"><span class="feed-msg">${e.hexKey} 平手,無人佔領</span></div>`
    : `<div class="feed-row correct">
         <span class="feed-name" style="color:${GROUP_COLORS[e.to % GROUP_COLORS.length]}">
           第 ${e.to + 1} 組</span>
         <span class="feed-msg">以 ${e.points} 分拿下 ${e.hexKey}${
           e.from !== null ? `(原屬第 ${e.from + 1} 組)` : ''}</span>
       </div>`).join('');
}

function renderTerritoryView() {
  fillTerritoryOptions();
  const activeSubtab = document.querySelector('#territoryView .sub-tab.active');
  const name = activeSubtab ? activeSubtab.dataset.subtab : 'tgBoard';
  if (name === 'tgBoard') { renderTerritoryBoard(); renderTerritoryFeed(); }
  if (name === 'tgQuestions') renderTerritoryQuestions();
}

/* 手動開放模式下,倒數秒數的欄位沒有意義 */
function toggleStageSeconds() {
  const auto = document.getElementById('tgStageMode').value === 'auto';
  document.getElementById('tgStageSeconds').style.display = auto ? '' : 'none';
  document.getElementById('tgStageUnit').style.display = auto ? '' : 'none';
}

/* 把形狀與規模的選項填進下拉選單,並顯示這一組合有幾格 */
function fillTerritoryOptions() {
  const shapeSel = document.getElementById('tgShape');
  const sizeSel = document.getElementById('tgSize');
  if (!shapeSel || shapeSel.options.length > 0) return;

  Object.entries(MAP_SHAPES)
    .filter(([k]) => !k.startsWith('_'))
    .forEach(([id, sh]) => {
      shapeSel.insertAdjacentHTML('beforeend',
        `<option value="${id}">${sh.name}</option>`);
    });

  MAP_SIZES.forEach(sz => {
    sizeSel.insertAdjacentHTML('beforeend',
      `<option value="${sz.id}" ${sz.id === 'M' ? 'selected' : ''}>${sz.label} · ${sz.note}</option>`);
  });

  describeShape();
}

function describeShape() {
  const el = document.getElementById('tgShapeDesc');
  if (!el) return;
  const shape = MAP_SHAPES[document.getElementById('tgShape').value];
  const size = MAP_SIZES.find(s => s.id === document.getElementById('tgSize').value);
  if (!shape || !size) return;

  // 不規則地圖的格子數會因種子而異,這裡取一個樣本讓老師有概念
  const count = shape.build(size.radius, 20260810).length;
  el.innerHTML = `
    <strong>${shape.name}</strong> · ${shape.desc}<br>
    這個組合約 <strong>${count}</strong> 格,預估可玩 <strong>${size.note}</strong>。`;
}

/* ============================================
   老師手動編輯開放區域
   ────────────────────────────────────────────
   進入編輯模式後,點地圖上的格子加入選取,再一次套用。
   個別指定會蓋過階段開放 —— 可以提早開放某片區域當獎勵,
   也可以把某些格子封起來當禁區或障礙。
============================================ */

const TerritoryEdit = {
  active: false,
  selected: new Set(),

  enter() {
    if (!TerritoryGame.config) { toast('尚未開局'); return; }
    this.active = true;
    this.selected.clear();
    _lastMapSig = null;
    renderTerritoryBoard();
    toast('點地圖上的格子選取,可連續點多格');
  },

  exit() {
    this.active = false;
    this.selected.clear();
    _lastMapSig = null;
    renderTerritoryBoard();
  },

  clear() {
    this.selected.clear();
    _lastMapSig = null;
    renderTerritoryBoard();
  },

  toggle(hexKey) {
    if (this.selected.has(hexKey)) this.selected.delete(hexKey);
    else this.selected.add(hexKey);
    _lastMapSig = null;
    renderTerritoryBoard();
  }
};

function territoryPick(hexKey) {
  TerritoryEdit.toggle(hexKey);
}

/* value: true = 強制開放 / false = 強制封鎖 / null = 交還給階段開放 */
async function territoryApplyPick(value) {
  const c = TerritoryGame.config;
  if (!c) return;
  if (TerritoryEdit.selected.size === 0) { toast('請先選取格子'); return; }

  const overrides = { ...(c.overrides || {}) };
  TerritoryEdit.selected.forEach(k => {
    if (value === null) delete overrides[k];
    else overrides[k] = value;
  });

  const n = TerritoryEdit.selected.size;
  TerritoryEdit.selected.clear();

  try {
    await Cloud.saveTerritoryConfig(state.classId, { ...c, overrides });
    toast(value === null ? `${n} 格恢復自動開放`
        : value ? `已開放 ${n} 格` : `已封鎖 ${n} 格`);
  } catch (e) {
    console.error(e);
    toast('儲存失敗:' + e.message);
  }
}

/* ============================================
   壓縮戰況
   ────────────────────────────────────────────
   作答事件是這一局的完整歷史,不壓縮的話會一路累積:
   一學期下來可能上萬筆,而每位學生每次開啟頁面都要把它們全部
   下載回來重播。壓縮的做法是把當下的戰況存成一份快照放進設定,
   再刪掉已經反映在快照裡的事件 —— 地圖不變,重播成本歸零。

   代價:正在交戰中的格子會從頭開始,所以壓縮前會先提醒老師。
============================================ */

const COMPACT_SUGGEST_AT = 600;   // 超過這個事件數就提示老師壓縮

async function compactTerritory() {
  const c = TerritoryGame.config;
  if (!c) return;

  const inBattle = Object.values(TerritoryGame.map).filter(x => x.battle).length;
  const n = TerritoryGame.events.length;

  if (!confirm(
    `把目前戰況壓縮成快照?\n\n` +
    `地圖不會改變,之後所有人載入只需要讀新的紀錄,會快很多。\n` +
    `目前累積 ${n} 筆。\n\n` +
    `不會刪掉任何資料 —— 舊紀錄留著,所以「誰答過哪一題」還是擋得住,` +
    `舊題目不會重新開放。\n\n` +
    (inBattle > 0 ? `目前有 ${inBattle} 格正在交戰,會連同累積的分數與倒數一起保留。\n\n` : '') +
    `(平常不用自己按:累積到一定筆數系統就會自動壓縮。)`
  )) return;

  try {
    toast('壓縮中…');
    await Cloud.saveTerritoryConfig(state.classId, {
      ...c,
      // 用壓縮點那一刻的伺服器時間重播,不受這台電腦時鐘快慢影響(見 TerritoryGame.compaction)
      ...TerritoryGame.compaction()
    });
    toast(`✦ 已壓縮 ${n} 筆戰況`);
  } catch (e) {
    console.error(e);
    toast('壓縮失敗:' + e.message);
  }
}
