/* ============================================
   地下城 · 技能特效 2.0 的保險與設定(3.68.0)
   ────────────────────────────────────────────
   · 自動退回:新版特效在這一局出錯(導演層 / 典藏層收到的例外累積到 6 個,或典藏層每格更新本身出錯),
     當場關掉新版(ArcDirector.on = false、典藏後製停用),之後出手全部走原本的特效,遊戲不停。
     同時在這台裝置記下 'arc_vfx_v2_auto' = 特效版號,下次直接用原本的;特效版號換新會再試。
   · 設定:備戰 →「操作」分頁最下面「技能特效:新版 / 原本的」。
     換成原本的:當場生效。換成新版:要重新整理頁面(新版要在進地下城之前就裝好)。
   · 效能:典藏層照畫質三檔(低 / 中 / 高)調整、場上光效物件有上限,太慢會自己降一檔、再慢就關後製(04u-vfx-legend.js);
     原本的引擎太慢會把畫質降到低,降到低還是每格超過 45ms(連續 3 秒),這一局就換回原本的特效(不記在裝置上)。
============================================ */
const ArcVfx2 = (() => {
  const KEY = 'arc_vfx_v2', AUTO = 'arc_vfx_v2_auto', ERR_MAX = 6;
  const st = { on: typeof ARC_VFX2 !== 'undefined' ? ARC_VFX2.on : false, why: typeof ARC_VFX2 !== 'undefined' ? ARC_VFX2.why : '', fellBack: false, errs: [] };
  const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { } return null; };
  const D = () => (typeof ArcDirector !== 'undefined' ? ArcDirector : null);
  const X = () => { const d = D(); return d && d.X; };

  /* 關掉新版:之後出手走原本的特效;已經在畫面上的新版物件自己放完 */
  let keep = null;     // 太慢才關的:留著原本的樣子,玩家自己重選等級時裝回去
  function off(reason) {
    const d = D(), x = X();
    keep = reason === 'slow' ? { lp: x && x.LP ? x.LP.ok : null, dim: x && x.DIM ? Object.assign({}, x.DIM) : null } : null;
    if (d) d.on = false;
    if (x) { if (x.LP) x.LP.ok = false; if (x.DIM) Object.keys(x.DIM).forEach(k => { delete x.DIM[k]; }); }
    st.on = false;
    return reason;
  }
  function fallBack(reason) {
    if (st.fellBack || !st.on) return;
    st.fellBack = true; st.errs.push(reason);
    off(reason);
    ls(AUTO, typeof ARC_VFX2_VER !== 'undefined' ? ARC_VFX2_VER : '1');
    try { if (typeof console !== 'undefined') console.info('技能特效 2.0 出錯,這台裝置先換回原本的特效:', reason); } catch (e) { }
    try { if (typeof ArcUI !== 'undefined' && ArcUI.toast) ArcUI.toast('新版技能特效出了點問題,先換回原本的特效'); } catch (e) { }
  }

  /* 太慢:這一局換回原本的(不記在裝置上,下次還是先用新版) */
  function slowOff(avg) {
    if (!st.on) return;
    st.fellBack = true; st.errs.push('slow ' + Math.round(avg * 1000) + 'ms'); off('slow');
    try { if (typeof ArcUI !== 'undefined' && ArcUI.toast) ArcUI.toast('這台裝置跑新版特效比較吃力,這一局先換回原本的特效'); } catch (e) { }
  }
  /* 玩家自己重選特效等級:因為太慢換回原本的那一次可以再試(出錯退回的、玩家選「原本的」不算) */
  function retrySlow() {
    if (!keep || st.on || !st.fellBack) return;
    const d = D(), x = X();
    if (d) d.on = true;
    if (x && x.LP) x.LP.ok = keep.lp;
    if (x && x.DIM && keep.dim) Object.assign(x.DIM, keep.dim);
    keep = null; st.on = true; st.fellBack = false; st.errs = [];
  }
  if (typeof ArcVfx !== 'undefined' && ArcVfx.onPick) ArcVfx.onPick.push(retrySlow);
  /* 每 0.5 秒看一次導演層、典藏層收集到的錯誤 */
  function watch() {
    if (typeof ArcVfx === 'undefined' || ArcVfx.__vfx2Guard) return;
    const V = ArcVfx, up0 = V.update; let acc = 0, last = 0, slowT = 0, slowN = 0;
    const now = () => (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now());
    V.__vfx2Guard = true;
    V.update = function (dt) {
      const r = up0.apply(this, arguments);
      acc += dt || 0;
      /* 太慢的保險:原本的引擎已經降到低畫質了,真實每格還是超過 45ms(連續 3 秒)→ 這一局先換回原本的特效。
         只看真的時間(假時鐘的測試環境不量);切到背景回來那一格(超過 0.25 秒)不算 */
      if (st.on && !st.fellBack && typeof __now === 'undefined') {
        const t = now(), d = last ? (t - last) / 1000 : 0; last = t;
        if (d > 0 && d < 0.25 && V.tier === 'low') { slowT += d; slowN++; if (slowT > 3) { const avg = slowT / slowN; slowT = 0; slowN = 0; if (avg > 0.045) slowOff(avg); } }
        else if (V.tier !== 'low') { slowT = 0; slowN = 0; }
      }
      if (acc > 0.5 && st.on && !st.fellBack) {
        acc = 0;
        const d = D(), x = X();
        const q = typeof arcVfx2Defer !== 'undefined' ? arcVfx2Defer.errs : null;
        if (q && q.length) fallBack('裝新版特效時出錯:' + String(q[0]).slice(0, 160));
        else if (d && d.errs && d.errs.length >= ERR_MAX) fallBack('錯誤 ' + d.errs.length + ' 個:' + String(d.errs[0]).slice(0, 160));
        else if (x && x._warn) fallBack('典藏層每格更新出錯');
      }
      return r;
    };
  }

  /* 設定列:插在「操作」分頁最下面那行說明前面 */
  function install() {
    watch();
    if (typeof ArcLobby === 'undefined' || !ArcLobby.controlTab || ArcLobby.controlTab.__v2) return;
    const t0 = ArcLobby.controlTab;
    ArcLobby.controlTab = function () {
      const h = t0.apply(this, arguments);
      const want = ls(KEY) !== '0';
      const note = st.fellBack || (!st.on && st.why === 'auto') ? '新版特效在這台裝置出過問題,現在用原本的;想再試一次可以選回新版。'
        : want !== st.on ? '重新整理頁面之後換成你選的。' : '新版:每張牌照牌名做的主體與神獸、華麗光效;平板太慢時會自動降低畫質。';
      const row = `<div class="arc-sound-row arc-vfx2-row">
          <label for="arcVfx2">技能特效</label>
          <select id="arcVfx2" onchange="ArcVfx2.setEnabled(this.value === '1')">
            <option value="1" ${want ? 'selected' : ''}>新版(典藏特效)</option>
            <option value="0" ${want ? '' : 'selected'}>原本的</option>
          </select>
        </div>
        <p class="arc-home-sub arc-vfx2-note" id="arcVfx2Note">${note}</p>`;
      const i = h.lastIndexOf('<p class="arc-home-sub">');
      return i < 0 ? h : h.slice(0, i) + row + h.slice(i);
    };
    ArcLobby.controlTab.__v2 = true;
  }

  function setEnabled(v) {
    ls(KEY, v ? '1' : '0');
    const n = typeof document !== 'undefined' && document.getElementById ? document.getElementById('arcVfx2Note') : null;
    if (!v) { off('user'); if (n) n.textContent = '已換成原本的特效。'; return; }
    ls(AUTO, null);
    if (n) n.textContent = st.on ? '使用新版特效。' : '重新整理頁面之後換成新版特效。';
  }
  const enabled = () => st.on;

  install();
  return { setEnabled, enabled, state: () => Object.assign({}, st), _fallBack: fallBack, _install: install };
})();
