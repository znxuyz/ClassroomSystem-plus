/* ============================================
   設定頁 - API Key 管理
============================================ */

/* 錯誤框。原始訊息收在 <details> 裡 —— Gemini 的配額錯誤有四五行
   英文加網址,整段倒出來只會把「該怎麼辦」那一句埋掉。 */
function aiErrorHtml(e) {
  const msg = (e && e.message) || String(e);
  const detail = e && e.detail;
  return `<div class="ai-error">❌ ${escapeHtml(msg)}` +
    (detail && detail !== msg
      ? `<details class="hud-error-more"><summary>原始訊息</summary>
           <div>${escapeHtml(detail)}</div></details>` : '') +
    `</div>`;
}
/* ============================================
   送給 AI 之前把姓名換成代號
   ────────────────────────────────────────────
   學生都是小朋友。評語與行為分析會送出積分紀錄(含扣分原因)、出缺席,
   這些東西配上全名就是「某個孩子的行為紀錄」;拿掉名字之後,
   AI 那一端拿到的只是一段沒有身分的描述。

   特別是 Gemini 的免費方案:Google 的條款寫明送進去的內容會拿去改進產品、
   可能有人工檢視,並請使用者不要送個人資料進去。

   做法是可以換回來的對照表:這一次的主角是「○○」,其他同學依序是
   「同學A」「同學B」…(扣分原因裡常寫到別人的名字,例如「與王小明爭執」)。
   AI 回來的文字再由這台電腦把名字填回去,老師看到的跟以前一樣。
   只換得到全名 —— 老師在觀察欄裡寫小名或只寫名字的話換不到,
   畫面上有提醒用「他」或「○○」代替。
============================================ */
function aiNameMap(target) {
  const code = i => {
    let s = '';
    i += 1;
    while (i > 0) { i--; s = String.fromCharCode(65 + (i % 26)) + s; i = Math.floor(i / 26); }
    return '同學' + s;
  };
  const tName = target ? String(target.name || '').trim() : '';
  const map = [];
  let n = 0;
  (state.students || []).forEach(st => {
    const name = String(st.name || '').trim();
    if (name.length < 2 || map.some(m => m.name === name)) return;
    map.push({ name, code: name === tName ? '○○' : code(n++) });
  });
  // 長的先換:「王小明」要在「小明」之前,不然會被拆成兩半
  map.sort((a, b) => b.name.length - a.name.length);
  return map;
}

function aiMaskNames(text, map) {
  let out = String(text == null ? '' : text);
  map.forEach(m => { out = out.split(m.name).join(m.code); });
  return out;
}

function aiUnmaskNames(text, map) {
  let out = String(text == null ? '' : text);
  // 「同學AB」要在「同學A」之前換回來
  map.slice().sort((a, b) => b.code.length - a.code.length)
    .forEach(m => { out = out.split(m.code).join(m.name); });
  return out;
}

const AI_NAME_NOTE = '(為了保護學生隱私,姓名都換成了代號:這位學生是「○○」,其他同學是「同學A」「同學B」等。' +
  '回答時請照樣使用這些代號,不要自己取名字。)';

/* ============================================
   Gemini 免費方案的提醒關卡
   ────────────────────────────────────────────
   Google 的條款:免費方案(Unpaid Services)送進去的內容會拿去改進產品、
   可能有人工檢視,並請使用者不要送個人資料進去。付費方案(開了帳單)不會。
   評語和行為分析會送出扣分原因、出缺席等紀錄,姓名雖然換成代號了,
   那些紀錄還是學生的事,所以用免費方案時送出前要老師確認一次。

   系統分不出一把金鑰有沒有開帳單(API 沒有提供),所以由老師在設定頁勾選
   「這把 Gemini 金鑰已開帳單」;勾了就不再問。
   沒勾的話每次都問 —— 一次幫全班寫評語會問很多次,那正是提醒的用意:
   要嘛開付費,要嘛知道自己在送什麼。 */
const AI_GEMINI_PAID_STORAGE = 'guardian-gemini-paid';

function aiGeminiPaid() {
  return localStorage.getItem(AI_GEMINI_PAID_STORAGE) === '1';
}

function saveGeminiPaid() {
  const box = document.getElementById('aiGeminiPaid');
  const on = !!(box && box.checked);
  if (on) localStorage.setItem(AI_GEMINI_PAID_STORAGE, '1');
  else localStorage.removeItem(AI_GEMINI_PAID_STORAGE);
  toast(on ? '已記下:這把 Gemini 金鑰是付費方案,送出前不再提醒'
           : '已改回:用 Gemini 送出學生資料前會先提醒');
}

/* 回傳 true 才送出 */
function aiFreeTierGate(what) {
  if (AI.getProvider() !== 'gemini' || aiGeminiPaid()) return true;
  return confirm(
    `你用的是 Gemini 免費方案。\n\n` +
    `Google 會拿免費方案收到的內容改進它的產品,也可能由人工檢視。` +
    `這次的「${what}」會送出這位學生的扣分原因、出缺席、作業等紀錄` +
    `(姓名已換成代號)。\n\n` +
    `要繼續送出嗎?\n\n` +
    `(在設定的「AI 助手」幫這把金鑰開帳單、改成付費方案,或改用 Claude,就不會被拿去改進產品。` +
    `開了帳單之後,在設定裡勾「這把 Gemini 金鑰已開帳單」,這個提醒就不會再出現。)`
  );
}

/* AI 那一頁的狀態列/引導區要跟著變 —— 但那一頁可能根本還沒畫出來
   (老師現在在設定頁),所以先確認元素在不在。 */
function refreshAiStatus() {
  if (document.getElementById('aiKeySetupBox')) renderAiView();
}

function loadApiKeyToUI() {
  const p = AI.getProvider();
  const cfg = AI.cfg(p);

  const sel = document.getElementById('aiProviderSelect');
  if (sel) sel.value = p;

  const input = document.getElementById('apiKeyInput');
  if (input) {
    input.value = AI.getKey(p);
    input.type = 'password';
    input.placeholder = cfg.keyHint;
  }

  const note = document.getElementById('aiProviderNote');
  if (note) note.innerHTML = (cfg.free ? '✦ <strong>免費</strong>:' : '✦ ') + escapeHtml(cfg.note);

  const link = document.getElementById('aiConsoleLink');
  if (link) { link.href = cfg.console; link.textContent = cfg.consoleName; }

  const cost = document.getElementById('aiProviderCost');
  if (cost) {
    cost.textContent = cfg.free
      ? '不必付錢,也不必綁信用卡。'
      : '最低充值 USD $5(約 NT$160),一個學期通常用不完。';
  }

  const btn = document.getElementById('aiLoadModelsBtn');
  // 只有 Gemini 問得到型號清單;Claude 的就是那三個
  if (btn) btn.style.display = (p === 'gemini') ? '' : 'none';

  // 開了帳單的 Gemini 不會拿內容改進產品,勾了就不再跳提醒(見 aiFreeTierGate)
  const paidRow = document.getElementById('aiGeminiPaidRow');
  if (paidRow) paidRow.style.display = (p === 'gemini') ? '' : 'none';
  const paid = document.getElementById('aiGeminiPaid');
  if (paid) paid.checked = aiGeminiPaid();

  renderAiModelOptions();
}

function renderAiModelOptions() {
  const select = document.getElementById('aiModelSelect');
  if (!select) return;
  const p = AI.getProvider();
  const list = AI.getModelList(p);
  const cur = AI.getChoice(p);

  /* Gemini 的型號有二十幾個,還混著畫圖、向量、Gemma ——
     老師沒辦法分辨哪一個「免費方案真的能用」,而選錯會直接噴一整面英文。
     所以第一個選項是「自動」,而且是預設。 */
  let html = '';
  if (p === 'gemini') {
    const now = AI.goodModel();
    html += `<option value="${AI.AUTO}" ${cur === AI.AUTO ? 'selected' : ''}
      >自動挑一個能用的${now ? '(現在用 ' + escapeHtml(now) + ')' : ''}</option>`;
  }
  /* 目前選的那個若不在清單裡(例如老師手動改過、或 Google 收掉了某個型號),
     還是要列出來 —— 不然下拉會顯示別的型號,但實際用的是另一個。 */
  const all = (cur === AI.AUTO || list.some(m => m.id === cur))
    ? list : [{ id: cur, name: cur }].concat(list);
  html += all.map(m => {
    const bad = AI.isBad(m.id) ? ' ✕ 試過不能用' : '';
    return `<option value="${escapeHtml(m.id)}" ${m.id === cur ? 'selected' : ''}
      >${escapeHtml(m.name)}${bad}</option>`;
  }).join('');
  select.innerHTML = html;
}

function saveAiProvider() {
  const sel = document.getElementById('aiProviderSelect');
  AI.setProvider(sel.value);
  loadApiKeyToUI();
  refreshAiStatus();
  toast('已切換為 ' + AI.cfg().name + (AI.hasKey() ? '' : ' —— 還要貼上金鑰'));
}

async function loadAiModels() {
  if (!AI.hasKey()) {
    const typed = (document.getElementById('apiKeyInput').value || '').trim();
    if (!typed) { toast('請先貼上 API Key'); return; }
    AI.setKey(typed);
  }
  toast('查詢可用型號中…');
  try {
    const list = await AI.fetchModels();
    renderAiModelOptions();
    toast('✦ 找到 ' + list.length + ' 個可用型號');
  } catch (e) {
    toast(e.message === 'NO_KEY' ? '請先貼上 API Key' : '查不到型號:' + e.message);
  }
}

function saveApiKey() {
  const input = document.getElementById('apiKeyInput');
  const key = input.value.trim();
  if (!key) {
    toast('請輸入 API Key');
    return;
  }
  const cfg = AI.cfg();
  if (cfg.keyPrefix && !key.startsWith(cfg.keyPrefix)) {
    if (!confirm('這個 Key 看起來不像' + cfg.name + '的格式(應該以 '
                 + cfg.keyPrefix + ' 開頭),確定要儲存嗎?')) return;
  }
  AI.setKey(key);
  toast('API Key 已儲存');
  refreshAiStatus();

  /* Gemini:存完順手問一次現在有哪些型號可以用。
     內建的預設值總有一天會被改掉,問過一次就不會踩到。
     問不到也不要擋著 —— 真的要用的時候還會自己再試一次。 */
  if (AI.getProvider() === 'gemini') {
    AI.fetchModels().then(() => renderAiModelOptions())
      .catch(() => { /* 等真的要用的時候再說 */ });
  }
}

function clearApiKey() {
  if (!confirm('確定清除「' + AI.cfg().name + '」的 API Key?清除後 AI 功能將無法使用。')) return;
  AI.clearKey();
  document.getElementById('apiKeyInput').value = '';
  toast('API Key 已清除');
  refreshAiStatus();
}

function toggleApiKeyVisibility() {
  const input = document.getElementById('apiKeyInput');
  input.type = input.type === 'password' ? 'text' : 'password';
}

function saveAiModel() {
  const select = document.getElementById('aiModelSelect');
  AI.setModel(select.value);
  toast('已切換為:' + select.options[select.selectedIndex].text);
}

async function testApiKey() {
  if (!AI.hasKey()) {
    const inputKey = document.getElementById('apiKeyInput').value.trim();
    if (inputKey) AI.setKey(inputKey);
    else { toast('請先輸入 API Key'); return; }
  }

  /* Gemini 選「自動」時,這裡就是挑型號的時機 ——
     一個一個試到成功為止。先在設定頁試完,老師真的要用的時候
     才不會卡在一連串失敗上(而且那時他正等著一段評語)。 */
  if (AI.getProvider() === 'gemini' && AI.getChoice('gemini') === AI.AUTO) {
    toast('正在找一個能用的型號…');
    try {
      const m = await AI.autoPick(undefined, x => toast('試試 ' + x.id + '…'));
      renderAiModelOptions();
      toast('✦ 連線成功,之後會用「' + (m.name || m.id) + '」');
    } catch (e) {
      renderAiModelOptions();
      toast('連線失敗:' + (e.message || e));
    }
    return;
  }

  toast('測試中...');
  try {
    const response = await AI.call(null, '請只回覆「連線成功」四個字。', 30);
    toast('✦ ' + response.substring(0, 30));
  } catch (e) {
    toast('連線失敗:' + (e.message || e));
  }
}

/* ============================================
   AI 功能 1:評語生成
============================================ */
function renderAiCommentStudentList() {
  const select = document.getElementById('aiCommentStudent');
  if (!select) return;
  const current = select.value;
  select.innerHTML = '<option value="">— 選擇學生 —</option>' +
    state.students.map(s => `<option value="${s.id}" ${s.id === current ? 'selected' : ''}>${s.name}</option>`).join('');
  renderAiCommentContext();
}

function renderAiCommentContext() {
  const id = document.getElementById('aiCommentStudent').value;
  const box = document.getElementById('aiCommentContext');
  if (!id) { box.innerHTML = ''; return; }
  
  const s = getStudent(id);
  if (!s) { box.innerHTML = ''; return; }
  
  const stage = s.pet ? PetEngine.getStage(s.totalPoints) : 0;
  const species = s.pet ? PET_SPECIES.find(p => p.id === s.pet) : null;
  
  // 統計近 14 天積分
  const cutoff = Date.now() - 14 * 24 * 60 * 60 * 1000;
  // 14 天通常落在主文件保留的範圍內;真的不夠時這裡會少算,
  // 但評語是參考用的,不值得為它每次都多讀一次封存。
  const recent = (s.history || []).filter(h => h.time >= cutoff);
  const recentPts = recent.reduce((sum, h) => sum + h.points, 0);
  const recentReasons = {};
  recent.forEach(h => {
    if (!recentReasons[h.reason]) recentReasons[h.reason] = { count: 0, pts: 0 };
    recentReasons[h.reason].count++;
    recentReasons[h.reason].pts += h.points;
  });
  const topReasons = Object.entries(recentReasons).sort((a,b) => b[1].count - a[1].count).slice(0, 3);
  
  box.innerHTML = `
    <div class="ai-context-card">
      <strong>系統將自動帶入這些資料給 AI:</strong><br>
      ${PetEngine.getIcon(s)} 守護獸:${species ? species.name : '尚未選'} · ${STAGE_NAMES[stage]} · 累積經驗 ${s.totalPoints} 分<br>
      近兩週積分變動:${recentPts > 0 ? '+' : ''}${recentPts} 分 · 共 ${recent.length} 次發分<br>
      ${topReasons.length > 0 ? '主要得分理由:' + topReasons.map(r => r[0] + '(' + r[1].count + '次)').join('、') : ''}
    </div>
  `;
}

async function runAiComment() {
  const id = document.getElementById('aiCommentStudent').value;
  const obs = document.getElementById('aiCommentObservations').value.trim();
  const purpose = document.getElementById('aiCommentPurpose').value;
  const results = document.getElementById('aiCommentResults');
  
  if (!id) { toast('請選擇學生'); return; }
  if (!obs) { toast('請輸入觀察重點'); return; }
  
  const s = getStudent(id);
  if (!s) return;
  if (!aiFreeTierGate('評語生成')) return;
  
  // 組 context
  const stage = s.pet ? PetEngine.getStage(s.totalPoints) : 0;
  const species = s.pet ? PET_SPECIES.find(p => p.id === s.pet) : null;
  const cutoff = Date.now() - 14 * 24 * 60 * 60 * 1000;
  // 14 天通常落在主文件保留的範圍內;真的不夠時這裡會少算,
  // 但評語是參考用的,不值得為它每次都多讀一次封存。
  const recent = (s.history || []).filter(h => h.time >= cutoff);
  const recentPts = recent.reduce((sum, h) => sum + h.points, 0);
  
  const purposeMap = {
    parent: '給家長閱讀的聯絡簿評語',
    report: '學期成績單上的正式評語',
    encourage: '寫給學生本人的鼓勵話語'
  };
  
  const systemPrompt = `你是一位資深的台灣國小導師,擅長撰寫溫暖、具體、有教育意義的學生評語。請避免空洞的稱讚詞如「乖巧聽話」「表現良好」,要根據觀察給出具體、有畫面感的描述。語氣溫暖但不肉麻,專業但不冷漠。使用繁體中文。`;
  
  const names = aiNameMap(s);
  const userPrompt = aiMaskNames(`請為以下學生撰寫「${purposeMap[purpose]}」,提供三種不同風格的版本。
${AI_NAME_NOTE}

【學生資料】
姓名:${s.name}
守護獸:${species ? species.name : '尚未選擇'}(已養成至「${STAGE_NAMES[stage]}」階段)
近兩週積分變動:${recentPts > 0 ? '+' : ''}${recentPts} 分,共獲得 ${recent.length} 次發分

【老師的觀察重點】
${obs}

請輸出三個版本,格式如下(每版約 80-150 字):

【版本一:溫暖具體型】
(評語內容)

【版本二:著重成長型】
(評語內容)

【版本三:精簡專業型】
(評語內容)

注意:三個版本要有明顯不同的切入角度,不只是換詞而已。`, names);
  
  results.innerHTML = '';
  results.classList.add('active');
  
  try {
    const text = await runWithAiHUD('評語生成', s.name, 15000,
      signal => AI.call(systemPrompt, userPrompt, 2500, signal));
    if (text === null) { results.classList.remove('active'); return; }
    displayAiResults(results, aiUnmaskNames(text, names));
  } catch (e) {
    results.innerHTML = aiErrorHtml(e);
  }
}

/* ============================================
   AI 功能 2:訊息潤飾
============================================ */
async function runAiPolish() {
  const draft = document.getElementById('aiPolishInput').value.trim();
  const audience = document.getElementById('aiPolishAudience').value;
  const context = document.getElementById('aiPolishContext').value;
  const results = document.getElementById('aiPolishResults');
  
  if (!draft) { toast('請輸入訊息草稿'); return; }
  
  const audienceMap = {
    parent: '學生家長', student: '學生本人', colleague: '同事老師', principal: '校長或主任'
  };
  const contextMap = {
    report: '日常聯絡與通知',
    concern: '關心或提醒問題',
    praise: '表揚或好消息',
    apology: '致歉或解釋誤會',
    refuse: '委婉拒絕'
  };
  
  const systemPrompt = `你是一位專業的台灣國小教師溝通顧問,擅長將老師的原始想法潤飾成專業、有溫度、符合教育情境的訊息。要注意:
- 收件人是${audienceMap[audience]},情境是「${contextMap[context]}」
- 保留老師想表達的核心訊息,不改變立場
- 用詞溫和但不軟弱,專業但不冷漠
- 避免敬語過度堆砌,要自然
- 使用繁體中文,符合台灣教育界用語習慣`;
  
  const names = aiNameMap(null);
  const userPrompt = aiMaskNames(`請將以下老師的原始訊息草稿,潤飾成可直接寄出的版本,提供三種不同語氣的選擇。
${names.some(m => draft.includes(m.name)) ? '(為了保護學生隱私,學生姓名都換成了代號,例如「同學A」。回答時請照樣使用這些代號。)' : ''}

【原始草稿】
${draft}

請輸出三個版本,格式如下:

【版本一:溫和關懷型】
(訊息全文,可直接複製寄出)

【版本二:中性專業型】
(訊息全文)

【版本三:堅定明確型】
(訊息全文)

三個版本應該有明顯的語氣差異,讓老師根據情境選用。`, names);
  
  results.innerHTML = '';
  results.classList.add('active');
  
  try {
    const text = await runWithAiHUD('訊息潤飾', '', 15000,
      signal => AI.call(systemPrompt, userPrompt, 2500, signal));
    if (text === null) { results.classList.remove('active'); return; }
    displayAiResults(results, aiUnmaskNames(text, names));
  } catch (e) {
    results.innerHTML = aiErrorHtml(e);
  }
}

/* ============================================
   AI 功能 3:行為觀察分析
============================================ */
function renderAiAnalyzeStudentList() {
  const select = document.getElementById('aiAnalyzeStudent');
  if (!select) return;
  const current = select.value;
  select.innerHTML = '<option value="">— 選擇學生 —</option>' +
    state.students.map(s => `<option value="${s.id}" ${s.id === current ? 'selected' : ''}>${s.name}</option>`).join('');
  renderAiAnalyzeContext();
}

function renderAiAnalyzeContext() {
  const id = document.getElementById('aiAnalyzeStudent').value;
  const box = document.getElementById('aiAnalyzeContext');
  if (!id) { box.innerHTML = ''; return; }
  
  const s = getStudent(id);
  if (!s) return;
  
  const totalHistory = (s.history || []).length;
  box.innerHTML = `
    <div class="ai-context-card">
      <strong>${s.name}</strong> 目前累積 <strong>${totalHistory}</strong> 筆積分紀錄。<br>
      系統會將完整資料(含時間戳記)交給 AI 分析行為模式、變化趨勢與潛在隱憂。
    </div>
  `;
}

async function runAiAnalyze() {
  const id = document.getElementById('aiAnalyzeStudent').value;
  const range = document.getElementById('aiAnalyzeRange').value;
  const extra = document.getElementById('aiAnalyzeExtra').value.trim();
  const results = document.getElementById('aiAnalyzeResults');
  
  if (!id) { toast('請選擇學生'); return; }
  
  const s = getStudent(id);
  if (!s) return;
  if (!aiFreeTierGate('行為觀察分析')) return;
  
  // 計算範圍
  let cutoff = 0;
  if (range !== 'all') {
    cutoff = Date.now() - parseInt(range) * 24 * 60 * 60 * 1000;
  }
  
  /* 主文件只留最近幾筆(見 03b-history-archive.js),所以這裡要把封存的
     那段讀回來 —— 否則選「最近 30 天」卻只拿得到最近十幾天的資料,
     AI 會依據不完整的資料下結論,那比沒有分析更糟。 */
  const allHistory = await HistoryArchive.full(s);
  const history = allHistory.filter(h => h.time >= cutoff).sort((a,b) => a.time - b.time);
  const dailyPoints = {};
  history.forEach(h => {
    const day = new Date(h.time).toISOString().slice(0, 10);
    if (!dailyPoints[day]) dailyPoints[day] = { pts: 0, items: [] };
    dailyPoints[day].pts += h.points;
    dailyPoints[day].items.push(`${h.points > 0 ? '+' : ''}${h.points}(${h.reason})`);
  });
  
  // 出席
  const attendance = [];
  Object.entries(state.attendance).forEach(([date, day]) => {
    if (day[s.id] && new Date(date).getTime() >= cutoff) {
      attendance.push(`${date}:${day[s.id]}`);
    }
  });
  
  // 作業
  const homeworkData = [];
  state.homework.forEach(hw => {
    if (hw.submissions && hw.submissions[s.id]) {
      homeworkData.push(`${hw.name}(${hw.dueDate}):${hw.submissions[s.id].status}`);
    }
  });
  
  // 商店
  const shopData = state.shopHistory
    .filter(h => h.studentId === s.id && h.time >= cutoff)
    .map(h => {
      const item = findShopItem(h.itemId);
      return item ? item.name : h.itemId;
    });
  
  const stage = s.pet ? PetEngine.getStage(s.totalPoints) : 0;
  const species = s.pet ? PET_SPECIES.find(p => p.id === s.pet) : null;
  const health = PetEngine.getHealth(s);
  
  const systemPrompt = `你是一位資深的教育心理諮商師與班級輔導經驗豐富的資深教師。請根據老師提供的學生資料,做出深入的行為模式分析。要點:
- 找出資料中隱含的模式(週期性、趨勢、異常)
- 提出可能的成因假設(不要過度斷言)
- 給出具體可行的教學/輔導建議
- 標出值得關注的警訊
- 使用繁體中文,保持專業與同理`;
  
  const names = aiNameMap(s);
  const userPrompt = aiMaskNames(`請對以下學生進行行為觀察分析,從積分紀錄、出席、作業繳交、商店消費等行為資料,找出值得老師注意的模式與建議。
${AI_NAME_NOTE}

【學生資料】
姓名:${s.name}
守護獸:${species ? species.name : '尚未選'} · ${STAGE_NAMES[stage]} · 累積經驗 ${s.totalPoints} 分
當前健康狀態:${health === 'healthy' ? '健康' : health === 'mild' ? '微恙(3 天未獲積分)' : '生病(7 天以上未獲積分)'}

【積分歷史紀錄】(按時間排序)
${history.length > 0 ? history.map(h => {
  const d = new Date(h.time).toISOString().slice(0, 10);
  return `${d}: ${h.points > 0 ? '+' : ''}${h.points}(${h.reason})`;
}).join('\n') : '此期間無積分紀錄'}

【每日累積】
${Object.entries(dailyPoints).map(([d, v]) => `${d}: 共 ${v.pts > 0 ? '+' : ''}${v.pts} 分`).join('\n') || '無'}

【出席紀錄】
${attendance.length > 0 ? attendance.join('\n') : '無紀錄'}

【作業繳交】
${homeworkData.length > 0 ? homeworkData.join('\n') : '無紀錄'}

【商店消費】
${shopData.length > 0 ? shopData.join('、') : '無'}

${extra ? '【老師補充說明】\n' + extra : ''}

請輸出以下格式的分析報告:

【觀察到的模式】
(列出 3-5 個明確的行為模式,每點 1-2 行,要具體不要空泛)

【可能的成因假設】
(提出 2-3 個可能的成因,保持假設語氣)

【需要關注的訊號】
(若有警訊請列出,沒有則寫「目前未見明顯警訊」)

【建議的後續行動】
(給老師 3-5 條具體可行的建議)`, names);
  
  results.innerHTML = '';
  results.classList.add('active');

  try {
    // 分析要讀整段歷程,是三個功能裡最久的,預估抓 25 秒
    const text = await runWithAiHUD('行為觀察分析', s.name, 25000,
      signal => AI.call(systemPrompt, userPrompt, 3000, signal));
    if (text === null) { results.classList.remove('active'); return; }   // 使用者取消
    displayAiResults(results, aiUnmaskNames(text, names), true);
  } catch (e) {
    results.innerHTML = aiErrorHtml(e);
  }
}

/* ============================================
   AI 結果顯示與複製
============================================ */
function displayAiResults(container, text, single = false) {
  if (single) {
    container.innerHTML = `
      <div class="ai-result-card">
        <div class="ai-result-header">
          <div class="ai-result-tag">分析結果</div>
          <div class="ai-result-actions">
            <button class="btn btn-ghost btn-small" onclick="copyAiResult(this)">複製</button>
          </div>
        </div>
        <div class="ai-result-body">${text}</div>
      </div>
    `;
    return;
  }
  
  // 嘗試解析三個版本
  const sections = text.split(/【版本[一二三]：?([^】]*)】/);
  const parts = [];
  // 解析模式比較曖昧,先用簡單的字符串分割
  const m = text.match(/【版本一[^】]*】([\s\S]*?)【版本二[^】]*】([\s\S]*?)【版本三[^】]*】([\s\S]*)/);
  
  if (m) {
    const titles = ['溫和關懷 / 溫暖具體', '中性專業 / 著重成長', '堅定明確 / 精簡專業'];
    const bodies = [m[1].trim(), m[2].trim(), m[3].trim()];
    container.innerHTML = bodies.map((body, i) => `
      <div class="ai-result-card">
        <div class="ai-result-header">
          <div class="ai-result-tag">版本 ${['一','二','三'][i]} · ${titles[i]}</div>
          <div class="ai-result-actions">
            <button class="btn btn-ghost btn-small" onclick="copyAiResult(this)">複製</button>
          </div>
        </div>
        <div class="ai-result-body">${body}</div>
      </div>
    `).join('');
  } else {
    // 無法解析,直接顯示原文
    container.innerHTML = `
      <div class="ai-result-card">
        <div class="ai-result-header">
          <div class="ai-result-tag">AI 回應</div>
          <div class="ai-result-actions">
            <button class="btn btn-ghost btn-small" onclick="copyAiResult(this)">複製</button>
          </div>
        </div>
        <div class="ai-result-body">${text}</div>
      </div>
    `;
  }
}

function copyAiResult(btn) {
  const card = btn.closest('.ai-result-card');
  const body = card.querySelector('.ai-result-body').textContent;
  navigator.clipboard?.writeText(body).then(
    () => { toast('已複製到剪貼簿'); },
    () => { toast('複製失敗,請手動選取'); }
  );
}
