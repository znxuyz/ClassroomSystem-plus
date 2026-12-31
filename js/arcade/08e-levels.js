/* ============================================
   地下城 · 「特效」「音效」兩條低 / 中 / 高滑桿(3.91.0,使用者 12/31)
   ────────────────────────────────────────────
   在哪裡調:備戰 →「聲音特效」分頁最上面、遊戲中 暫停 → 遊戲設定 最上面。兩處是同一份,記在這台裝置。

   · 特效(localStorage 'arc_fx_level'):招式、怪物、遺物、命中的光效多寡 → ArcVfx.pickTier。
     只管特效。場地外觀、解析度、影子、卡牌收藏還是看 arc-gfx,兩邊互不影響。
   · 音效(localStorage 'arc_sfx_level'):同時幾個聲音、聲音疊幾層、有沒有回音
     → SoundKit.setSfxQuality + ArcAudioPro.setLevel。大小聲還是用音量那兩條;背景音樂不受影響。
   · 沒選過:兩個都照原本的規則由裝置決定(ArcRoomDecor.tier:省電低、觸控中、電腦高),滑桿停在現在用的那一檔。
   · 太慢自動降檔(04e、04q、04u、04uY)照舊,只降那一局,不改玩家存的選擇;
     下面那行字會說現在先用哪一檔,再點一次同一檔就重新試。
   · 每一檔都看得到、聽得到:危險圈、預告線、敵彈、Boss 招式、受傷、狀態
     (畫面在引擎裡畫,不看等級;聲音的優先順序 PRI 3 一定響)。
============================================ */
const ArcLevels = (() => {
  const L = ['low', 'mid', 'high'], ZH = { low: '低', mid: '中', high: '高' };
  const DEF = {
    fx: { key: 'arc_fx_level', name: '特效',
      note: { low: '光效最少、最順,打起來不容易卡', mid: '光效適中,看起來漂亮也順', high: '光效最華麗,打起來最熱鬧' } },
    sfx: { key: 'arc_sfx_level', name: '音效',
      note: { low: '聲音最簡單,一次響的最少', mid: '聲音比較豐富,一次可以響多一點', high: '聲音最豐富、有回音,一次響最多' } }
  };
  const safe = fn => { try { return fn(); } catch (e) { return undefined; } };
  const val = {};
  Object.keys(DEF).forEach(k => { const v = safe(() => localStorage.getItem(DEF[k].key)); val[k] = L.includes(v) ? v : null; });

  /* 沒選過時這台裝置用哪一檔 */
  const auto = () => safe(() => ArcRoomDecor.tier({ low: !!(PetRoom.savedLow && PetRoom.savedLow()) })) || 'mid';
  const picked = k => val[k];
  const get = k => val[k] || auto();

  /* ---------- 真的換 ---------- */
  function apply(k) {
    const v = val[k]; if (!v) return;
    if (k === 'fx') { if (typeof ArcVfx !== 'undefined') safe(() => ArcVfx.pickTier(v)); return; }
    if (typeof SoundKit !== 'undefined' && SoundKit.setSfxQuality) safe(() => SoundKit.setSfxQuality(v));
    if (typeof ArcAudioPro !== 'undefined' && ArcAudioPro.setLevel) safe(() => ArcAudioPro.setLevel(v));
  }
  function set(k, v, demo) {
    if (!DEF[k] || !L.includes(v)) return;
    val[k] = v;
    safe(() => localStorage.setItem(DEF[k].key, v));
    apply(k);
    paint(k);
    if (demo && k === 'sfx') safe(() => ArcAudio.demo());
  }

  /* 太慢自動降下來時,現在真的在用哪一檔(沒降就回傳 null) */
  function dropped() {
    if (typeof ArcVfx === 'undefined' || typeof ArcGame === 'undefined' || !ArcGame.running) return null;
    const now = ArcVfx.tier, want = get('fx');
    return ArcVfx._autoDrops > 0 && L.indexOf(now) < L.indexOf(want) ? now : null;
  }
  function note(k) {
    const v = get(k);
    if (k === 'fx') { const d = dropped(); if (d) return `這一局有點跑不動,先用「${ZH[d]}」。再點一次「${ZH[v]}」可以重試`; }
    if (k === 'sfx' && !(typeof ArcAudio !== 'undefined' && ArcAudio.on())) return `聲音現在關著,打開之後會用「${ZH[v]}」`;
    return DEF[k].note[v];
  }

  /* ---------- 畫面 ----------
     整條(線、圓鈕、低中高三個字)是同一個 role="slider":按哪裡就跳到最近的一檔,按住可以拖,方向鍵也可以。
     用自己的滑桿而不是 <input type="range">:iPhone 的 Safari 點軌道不會跳過去,一定要捏到圓鈕。 */
  function html(k) {
    const d = DEF[k], v = get(k), i = L.indexOf(v);
    return `<div class="arc-lv" data-lv="${k}" style="--v:${i}">
      <div class="arc-lv-head"><b>${d.name}</b><strong class="arc-lv-now">${ZH[v]}</strong></div>
      <div class="arc-lv-ctl" role="slider" tabindex="0" aria-label="${d.name}等級" aria-valuemin="0" aria-valuemax="2" aria-valuenow="${i}" aria-valuetext="${ZH[v]}"
        onpointerdown="ArcLevels.down(event, '${k}')" onkeydown="ArcLevels.key(event, '${k}')">
        <span class="arc-lv-line" aria-hidden="true"><i></i></span>
        <span class="arc-lv-stops" aria-hidden="true">${L.map((x, n) => `<span class="${n === i ? 'is-on' : ''}"><i></i>${ZH[x]}</span>`).join('')}</span>
        <span class="arc-lv-knob" aria-hidden="true"></span>
      </div>
      <small class="arc-lv-note">${note(k)}</small>
    </div>`;
  }
  const panelHtml = () => `<div class="arc-lvs">${html('fx')}${html('sfx')}</div>`;

  /* 就地更新,不重畫(拖到一半重畫手指就斷了);畫面上有幾條就更新幾條 */
  function paint(k, at) {
    if (typeof document === 'undefined') return;
    const v = get(k), i = L.indexOf(v);
    document.querySelectorAll(`.arc-lv[data-lv="${k}"]`).forEach(el => {
      el.style.setProperty('--v', at == null ? i : at);
      const c = el.querySelector('.arc-lv-ctl');
      c.setAttribute('aria-valuenow', i); c.setAttribute('aria-valuetext', ZH[v]);
      el.querySelector('.arc-lv-now').textContent = ZH[v];
      el.querySelectorAll('.arc-lv-stops > span').forEach((s, n) => s.classList.toggle('is-on', n === i));
      el.querySelector('.arc-lv-note').textContent = note(k);
    });
  }

  function down(e, k) {
    if (e.button) return;
    const c = e.currentTarget, r = c.getBoundingClientRect(), pad = 24;
    const at = x => Math.max(0, Math.min(2, (x - r.left - pad) / Math.max(1, r.width - pad * 2) * 2));
    e.preventDefault();
    c.focus({ preventScroll: true });
    safe(() => c.setPointerCapture(e.pointerId));
    const box = c.closest('.arc-lv');
    let first = true;
    const go = ev => {
      const x = at(ev.clientX), v = L[Math.round(x)];
      if (first || v !== get(k)) set(k, v);           // 點同一檔也算一次:被自動降檔的時候用來重試
      first = false;
      paint(k, x);
    };
    const end = () => {
      c.onpointermove = c.onpointerup = c.onpointercancel = c.onlostpointercapture = null;
      box.classList.remove('is-drag');
      paint(k);
      if (k === 'sfx') safe(() => ArcAudio.demo());
    };
    go(e);
    paint(k);                                          // 點一下:圓鈕滑到那一檔;真的開始拖才跟著手指
    let moved = false;
    c.onpointermove = ev => {
      if (!moved && Math.abs(ev.clientX - e.clientX) < 5) return;
      moved = true; box.classList.add('is-drag'); go(ev);
    };
    c.onpointerup = c.onpointercancel = c.onlostpointercapture = end;
  }
  function key(e, k) {
    const i = L.indexOf(get(k));
    const n = { ArrowRight: i + 1, ArrowUp: i + 1, PageUp: i + 1, ArrowLeft: i - 1, ArrowDown: i - 1, PageDown: i - 1, Home: 0, End: 2 }[e.key];
    if (n == null) return;
    e.preventDefault(); e.stopPropagation();            // 方向鍵不要傳到遊戲裡
    const j = Math.max(0, Math.min(2, n));
    if (j !== i) set(k, L[j], true);
  }

  apply('fx'); apply('sfx');
  return { get, picked, set, html, panelHtml, paint, down, key, note, dropped, LIST: L, ZH };
})();
