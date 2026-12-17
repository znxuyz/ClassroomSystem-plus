/* ============================================
   「我在跑的是不是最新版?」
   ────────────────────────────────────────────
   這個系統放在 GitHub Pages,沒有伺服器可以設快取標頭。
   每一支 js/css 都帶 ?v= 版號,所以改了程式就會重新下載 ——
   **前提是 index.html 本身是新的**。而 index.html 正是最容易被
   瀏覽器留住的那一個。

   後果很難查:程式明明修好了、也推上去了,老師和學生看到的還是舊行為。
   實際發生過一次 —— 判題的修正推上去四天,學生還是卡在同一題,
   而畫面上沒有任何線索說「你在跑舊版」。

   做法:向伺服器要一份**不經過快取**的 index.html,
   把裡面的 ?v= 和自己手上這一份比。不一樣就是舊的。

   · 用的是 index.html 自己,不必另外維護版本檔,也不會忘記更新
   · 單機模式(file://)讀不到 —— 那時本來就沒有「新版」這回事,安靜跳過
   · 按下更新時換一個新網址(加 ?r=時間),而不是 reload ——
     reload 不保證繞過快取,換網址一定繞得過
============================================ */

const Version = {
  /* 這一份 index.html 用的版號。從自己的 <script> 標籤讀,
     所以不必在兩個地方各寫一次版本。 */
  mine() {
    const s = [...document.scripts]
      .map(x => (x.getAttribute('src') || '').match(/[?&]v=([^&"']+)/))
      .find(Boolean);
    return s ? s[1] : '';
  },

  /* 伺服器上那一份。no-store 保證不吃快取。 */
  async latest() {
    const url = 'index.html?probe=' + Date.now();
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const html = await res.text();
    /* 跟 mine() 一樣只看 <script> 的版號。以前抓的是整份檔案的第一個 ?v=,
       那其實是最上面的 css;只要 css 和 js 的版號差一個字,
       就會永遠判定「舊版」,按了更新還是一直跳。 */
    const m = html.match(/<script[^>]*\ssrc=["'][^"']*[?&]v=([^&"']+)/i);
    return m ? m[1] : '';
  },

  /* 比兩個版號:正數 = a 比較新。版號是「日期 + 字母」(20261217j),
     字母用完會變兩個字母(…z、aa),所以先比長度再比字。看不懂的格式就只看一不一樣。 */
  cmp(a, b) {
    const pa = /^(\d{8})([a-z]*)$/.exec(a || ''), pb = /^(\d{8})([a-z]*)$/.exec(b || '');
    if (!pa || !pb) return a === b ? 0 : 1;
    if (pa[1] !== pb[1]) return pa[1] > pb[1] ? 1 : -1;
    if (pa[2].length !== pb[2].length) return pa[2].length - pb[2].length;
    return pa[2] === pb[2] ? 0 : (pa[2] > pb[2] ? 1 : -1);
  },

  /* 檢查一次。回傳 'ok' / 'stale' / 'unknown'。
     只有伺服器上的**比較新**才算舊版。GitHub Pages 前面有一層快取,剛推完的那幾分鐘,
     不同的快取點可能還在給上一版 —— 以前只要「不一樣」就跳提示,
     手上已經是最新的,也會因為問到一份舊的而一直被叫去更新。 */
  async check() {
    if (location.protocol === 'file:') return 'unknown';   // 單機模式
    try {
      const mine = this.mine();
      const latest = await this.latest();
      if (!mine || !latest) return 'unknown';
      this.latestSeen = latest;
      return this.cmp(latest, mine) > 0 ? 'stale' : 'ok';
    } catch (e) {
      /* 離線、或 GitHub Pages 一時連不到。不是舊版,只是問不到 ——
         這種時候**不要**跳更新提示,不然沒網路的教室會一直被打擾。 */
      return 'unknown';
    }
  },

  /* 載入後檢查一次,之後每半小時再看一次 ——
     一節課中間老師推了修正,下一節課不必請全班手動重整。 */
  start() {
    const run = () => this.tick();
    setTimeout(run, 3000);          // 讓畫面先載完,不要和開場搶資源
    setInterval(run, 30 * 60 * 1000);
  },

  /* 檢查一次、需要就跳提示。
     剛按過「立刻更新」、拿回來的還是同一個舊版:快取還沒換完。
     這一次先不要再跳,等下一輪(半小時後)再看,不然會變成按了又跳、跳了又按。 */
  async tick() {
    const r = await this.check();
    let tried = '';
    try { tried = sessionStorage.getItem('verTried') || ''; } catch (e) { /* 無痕模式 */ }
    if (r === 'stale' && tried === this.latestSeen) {
      try { sessionStorage.removeItem('verTried'); } catch (e) { /* 無痕模式 */ }
      return 'waiting';
    }
    if (r === 'stale') this.show();
    return r;
  },

  /* 要跳去哪個網址。拆成一支是為了測得到 ——
     location.replace 在測試環境換不掉,但這一段的邏輯才是重點。 */
  updateUrl() {
    const u = new URL(location.href);
    u.searchParams.set('r', String(Date.now()));
    return u.toString();
  },

  /* 換一個網址重新載入。reload() 不保證繞過快取,換網址一定繞得過。 */
  update() {
    try { if (this.latestSeen) sessionStorage.setItem('verTried', this.latestSeen); } catch (e) { /* 無痕模式 */ }
    location.replace(this.updateUrl());
  },

  show() {
    if (document.getElementById('verBar')) return;
    const bar = document.createElement('div');
    bar.id = 'verBar';
    bar.className = 'ver-bar';
    bar.innerHTML = `
      <strong>有新版本</strong>
      <span>你現在看到的是舊的畫面 —— 老師修好的東西要更新才會生效。</span>
      <button type="button" onclick="Version.update()">立刻更新</button>
      <button type="button" class="ghost"
              onclick="document.getElementById('verBar').remove()">待會再說</button>`;
    document.body.appendChild(bar);
  },

  /* 系統設定裡顯示的那一行 */
  async describe() {
    const mine = this.mine() || '(讀不到)';
    if (location.protocol === 'file:') {
      return `目前版本 ${mine}(單機模式,不會檢查更新)`;
    }
    const r = await this.check();
    if (r === 'ok') return `目前版本 ${mine} —— 已經是最新的`;
    if (r === 'stale') {
      return `目前版本 ${mine},伺服器上是 ${this.latestSeen} —— **你在跑舊版**`;
    }
    return `目前版本 ${mine}(現在問不到伺服器,可能是離線)`;
  }
};
