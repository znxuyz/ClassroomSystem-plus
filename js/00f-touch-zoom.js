/* ============================================
   TouchZoom:連點畫面不會被放大(3.89.2,使用者 12/31 回報:手機連續點畫面,整頁被放大跑出螢幕)
   ────────────────────────────────────────────
   規則在 css/base.css「觸控」那一段:全站 `* { touch-action: var(--touch-base) }`,
   遊戲和 3D 畫面把 --touch-base 換成 pan-x pan-y(連兩指放大也關)。
   那一段在 Android / Chromium 已經夠了,這支檔補 iPhone、iPad 的 Safari 不夠的地方:

   1. Safari 要「點到的東西是有掛 click 的元素」才會照 manipulation 關掉連點放大。
      這個網站的 click 都掛在 document(不是元素),所以點空白處、文字、背景還是會放大。
      → 在 <html> 掛一個什麼都不做的 click。只是掛著,不攔任何一下點擊,連打照樣每一下都有。
   2. iPhone 點到字小於 16px 的輸入框會自己放大整頁,之後再連點就會越放越大。
      → 字級在 CSS 補到 16px;Safari 再加 maximum-scale=1(Safari 只拿它擋自動放大,兩指放大照樣可以)。
        其他瀏覽器不加:它們會把兩指放大也關掉。
   3. 帶著放大的畫面走進遊戲:遊戲關了兩指,會縮不回來。
      → 偵測到就先請瀏覽器回到原本大小(iPhone Safari 不給網頁這樣做),
        還是大的話把兩指放大暫時打開,並顯示一行「兩指往內捏」的提示,縮回去就收掉。

   logic/index.html、privacy.html、copyright.html 也各載入一次(各自是獨立的一頁)。
   遊戲畫面規範 11.2。檢查:tests/74-touch-zoom.mjs。
============================================ */
const TouchZoom = {
  LIMIT: 1.05,          // 比這個大才算「被放大」
  WAIT: 600,            // 請瀏覽器縮回去,每一步最多等這麼久(毫秒)
  FRAMES: 12,           // 而且至少要畫過這麼多格
  _tip: null,
  _trying: false,

  init() {
    if (this._init) return;
    this._init = true;
    document.documentElement.addEventListener('click', () => {});
    this.meta = document.querySelector('meta[name="viewport"]');
    if (this.meta && this.isPhoneSafari(navigator.userAgent)) this.meta.content += ', maximum-scale=1';
    const vv = window.visualViewport;
    if (!vv || window.top !== window) return;      // iframe 裡的比例永遠是 1,交給外層
    const check = () => this.check();
    vv.addEventListener('resize', check);
    vv.addEventListener('scroll', () => { if (this._tip) this.place(); });
    /* 換頁不一定有 resize:點了之後畫面換成遊戲,隔一下再看一次 */
    document.addEventListener('click', () => { if (this.zoomed()) setTimeout(check, 350); }, true);
  },

  /* iPhone 的 Safari 本尊(只有它會自動放大輸入框、又不理 maximum-scale 對兩指的限制)。
     iPhone 上的 Chrome、Edge、LINE 等 App 內瀏覽器都不算 */
  isPhoneSafari(ua) {
    return /iPhone|iPod/.test(ua) && /Version\/\d/.test(ua) && /Safari\//.test(ua)
      && !/CriOS|FxiOS|EdgiOS|OPiOS|OPT\/|Line\/|FBA[NV]|Instagram|DuckDuckGo/.test(ua);
  },

  scale() { return (window.visualViewport && window.visualViewport.scale) || 1; },
  zoomed() { return this.scale() > this.LIMIT; },

  /* 現在這一頁是不是關掉兩指放大的(遊戲、3D 畫面) */
  locked() {
    return getComputedStyle(document.documentElement).getPropertyValue('--touch-base').includes('pan-');
  },

  check() {
    if (!this.zoomed() || !this.locked()) { this.release(); return; }
    if (this._tip) { this.place(); return; }
    if (this._trying) return;
    this._trying = true;
    this.reset(() => {
      this._trying = false;
      if (this.zoomed() && this.locked()) this.hold(); else this.release();
    });
  },

  /* 請瀏覽器縮回原本大小:先夾到 1.01、再夾到 1,每一步都等到真的縮了才往下。
     不能直接夾到 1:Chrome 有時以為自己已經是 1,就什麼都不做,畫面一直是大的(3.93.1 的自動檢查抓到,大約一半的機會)。
     iPhone Safari 兩步都會忽略,等 WAIT 還沒縮回去就放棄 */
  reset(done) {
    if (!this.meta) { done(); return; }
    const old = this.meta.content;
    const pin = (n, next) => {
      const end = Date.now() + this.WAIT;
      this.meta.content = `width=device-width, initial-scale=${n}, minimum-scale=${n}, maximum-scale=${n}`;
      let frames = 0;      // 慢的裝置剛進 3D 房間會卡住,時間到了也要先真的畫過幾格才算數(最多再等 4 秒)
      const count = () => { if (++frames < this.FRAMES) requestAnimationFrame(count); };
      requestAnimationFrame(count);
      const late = () => Date.now() > end && (frames >= this.FRAMES || Date.now() > end + 4000);
      const wait = () => (Math.abs(this.scale() - n) > .004 && !late() ? setTimeout(wait, 40) : next());
      setTimeout(wait, 40);
    };
    pin(1.01, () => pin(1, () => { this.meta.content = old; setTimeout(done, 80); }));
  },

  /* 縮不回來:兩指暫時打開(css/base.css 的 .is-zoomed),告訴學生怎麼縮 */
  hold() {
    this.mark(true);
    const t = document.createElement('div');
    t.className = 'zoom-tip';
    t.setAttribute('role', 'status');
    t.textContent = '畫面被放大了,兩指往內捏就會變回來';
    document.body.appendChild(t);
    this._tip = t;
    this.place();
  },

  release() {
    if (!this._tip) return;
    this._tip.remove();
    this._tip = null;
    this.mark(false);
  },

  mark(on) {
    const docs = [document];
    document.querySelectorAll('iframe').forEach(f => { try { if (f.contentDocument) docs.push(f.contentDocument); } catch (e) { /* 別的網站的,不用管 */ } });
    docs.forEach(d => { if (d.documentElement) d.documentElement.classList.toggle('is-zoomed', on); });
  },

  /* 提示貼在「看得到的那一塊」的上緣,大小不跟著放大 */
  place() {
    const vv = window.visualViewport;
    this._tip.style.left = (vv.offsetLeft + vv.width / 2) + 'px';
    this._tip.style.top = (vv.offsetTop + 12 / vv.scale) + 'px';
    this._tip.style.transform = `translateX(-50%) scale(${1 / vv.scale})`;
  }
};
TouchZoom.init();
