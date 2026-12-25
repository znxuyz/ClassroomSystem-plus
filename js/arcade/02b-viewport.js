/* ============================================
   ArcViewport:手機平板轉向(直 ↔ 橫)時,遊戲畫面跟著重新排(3.18.2,使用者 12/22 回報)
   ────────────────────────────────────────────
   使用者在手機上玩到一半不小心轉了方向,畫面整個跑掉。原因有三個,這支檔處理前兩個:

   1. iPhone / iPad 的 Safari 轉向時,resize 事件先到、新的大小晚一點才定下來。
      只在 resize 那一刻量一次,量到的常常還是轉之前的寬高,之後就再也不改了。
      → 這裡同時聽 resize、orientationchange、visualViewport、screen.orientation,
        每次有動靜就「立刻、下一幀、120ms、350ms、800ms」各量一次,量到不一樣才通知。
   2. iOS Safari 的 1vh 是「網址列收起來時」的大高度,橫拿時比畫面真的能用的高度大,
      用 vh 算大小的按鈕會掉到畫面外面。
      → 量到的寬高寫進 :root 的 --vw1 / --vh1(各是 1% 的 px),css/arcade.css 的 --tu 用它們。
        沒有 JS 的時候退回 1dvw / 1dvh,再退回 1vw / 1vh(css/arcade.css 開頭)。
   3. (在 03-engine.js / 06b-lobby-scene.js)3D 畫布被寫死成 px 寬高 —— 那兩支自己改。

   用法:ArcViewport.on(fn) 訂閱,回傳取消訂閱的函式。fn({ w, h, portrait, turned }),
   turned = 直橫方向變了。訂閱者自己的 resize 要能重複呼叫(會被叫好幾次)。
   遊戲畫面規範 11.1「轉向」一節。
============================================ */
const ArcViewport = {
  w: 0,
  h: 0,
  portrait: null,
  kickAt: 0,          // 最近一次有動靜的時間:轉向後一小段時間裡的 scroll 事件不算玩家捲的
  /* 剛轉完向(大小還在變)嗎 */
  settling(ms = 900) { return Date.now() - this.kickAt < ms; },
  subs: new Set(),
  _timers: [],

  init() {
    if (this._init || typeof window === 'undefined') return;
    this._init = true;
    const kick = () => this.kick();
    window.addEventListener('resize', kick);
    window.addEventListener('orientationchange', kick);
    try { if (window.visualViewport) window.visualViewport.addEventListener('resize', kick); } catch (e) { /* 舊瀏覽器沒有 */ }
    try { if (screen.orientation && screen.orientation.addEventListener) screen.orientation.addEventListener('change', kick); } catch (e) { /* 同上 */ }
    /* 從背景切回來時(轉向發生在背景)也量一次 */
    document.addEventListener('visibilitychange', () => { if (!document.hidden) kick(); });
    this.measure();
  },

  on(fn) {
    this.init();
    this.subs.add(fn);
    return () => this.subs.delete(fn);
  },

  /* 有動靜:分幾次量,iOS 轉向時大小要一下子才定 */
  kick() {
    this.kickAt = Date.now();
    this._timers.forEach(clearTimeout);
    this._timers = [];
    this.measure();
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(() => this.measure());
    [120, 350, 800].forEach(ms => this._timers.push(setTimeout(() => this.measure(), ms)));
  },

  /* 畫面真的能用的大小:innerWidth / innerHeight(iOS 上就是扣掉網址列之後的大小) */
  size() {
    const de = document.documentElement;
    const w = window.innerWidth || (de && de.clientWidth) || 0;
    const h = window.innerHeight || (de && de.clientHeight) || 0;
    return { w: Math.round(w), h: Math.round(h) };
  },

  measure() {
    const { w, h } = this.size();
    if (!w || !h) return;
    if (w === this.w && h === this.h) return;
    const portrait = h > w;
    const turned = this.portrait !== null && portrait !== this.portrait;
    this.w = w; this.h = h; this.portrait = portrait;
    const st = document.documentElement && document.documentElement.style;
    if (st && st.setProperty) {
      st.setProperty('--vw1', (w / 100) + 'px');
      st.setProperty('--vh1', (h / 100) + 'px');
    }
    /* iOS 轉向後頁面有時停在捲動到一半的位置,全螢幕的遊戲層看起來就歪了:遊戲開著時捲回頂端 */
    if (turned && this.gameOpen()) { try { window.scrollTo(0, 0); } catch (e) { /* 沒關係 */ } }
    const info = { w, h, portrait, turned };
    this.subs.forEach(fn => { try { fn(info); } catch (e) { console.warn('[ArcViewport]', e); } });
  },

  gameOpen() {
    return !!document.querySelector('.arc-root, .arc-home, .arc-hub, .cg-app, .pz-app');
  }
};

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => ArcViewport.init());
  else ArcViewport.init();
}
