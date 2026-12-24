/* ============================================
   「我在跑的是不是最新版?」
   ────────────────────────────────────────────
   真的發生過,而且卡住一整個班:

     判題的修正推上去了,老師和學生看到的還是舊行為。
     四天後才查出來 —— 瀏覽器把 index.html 留住了,
     裡面每一支 js 的新 ?v= 版號從來沒送到。
     畫面上沒有任何線索說「你在跑舊版」,所以只能一路猜程式有沒有錯。
     我把七種學生可能的寫法全部重跑過,沒有一種會產生那個症狀 ——
     那是唯一能排除程式問題的辦法,但那花掉的時間本來不必花。

   所以這一套盯的是「發現得了舊版」這件事本身:

     1. 版號從自己的 <script> 讀 —— 不必在兩個地方各寫一次,也就不會忘記更新
     2. 問伺服器時要繞過快取,不然問到的也是舊的
     3. 一樣就安靜,不一樣才跳
     4. **問不到的時候不可以跳** —— 教室離線或 GitHub 一時連不上,
        跳更新提示只會變成每節課都在打擾
     5. 更新是換一個網址,不是 reload —— reload 不保證繞過快取
============================================ */
import { loadPlaywright, openApp, prepare, report } from './lib.mjs';

const chromium = await loadPlaywright();
const { page, errors, close } = await openApp(chromium);
await prepare(page);

const lines = [];
const ok = (n, c, e) => lines.push((c ? '✓ ' : '✗ ') + n + (e ? ' — ' + e : ''));

const r = await page.evaluate(async () => {
  const out = {};

  /* 版號是從自己的 script 標籤讀出來的 */
  out.mine = Version.mine();

  /* 測試頁是 file:// —— 本來就沒有「新版」這回事 */
  out.fileSkips = await Version.check();

  /* 下面把 location.protocol 的判斷繞過去,改用假的 fetch 來驗邏輯 */
  const realFetch = window.fetch;
  const asIf = async (html, proto) => {
    const keep = Version.check;
    window.fetch = async (url, opt) => {
      out.lastUrl = String(url);
      out.lastCache = opt && opt.cache;
      if (html === null) throw new Error('offline');
      return { ok: true, status: 200, text: async () => html };
    };
    /* check() 第一行會因為 file:// 直接回 unknown,所以這裡直接測
       latest() + 比對那一段邏輯 */
    try {
      const latest = await Version.latest();
      return Version.cmp(latest, Version.mine()) > 0 ? 'stale' : 'ok';
    } catch (e) {
      return 'unknown';
    } finally {
      window.fetch = realFetch;
      Version.check = keep;
    }
  };

  out.same = await asIf('<script src="js/a.js?v=' + out.mine + '"></script>');
  out.probeUrl = out.lastUrl;
  out.probeCache = out.lastCache;
  out.different = await asIf('<script src="js/a.js?v=99999999z"></script>');
  /* 踩過:最上面的 css 版號和 js 差一個字,以前會永遠判成舊版,按更新也一直跳 */
  out.cssFirst = await asIf('<link rel="stylesheet" href="css/a.css?v=99999999z"><script src="js/a.js?v=' + out.mine + '"></script>');
  out.offline = await asIf(null);
  /* 快取點還在給上一版:手上的比較新,不可以叫人更新 */
  out.older = await asIf('<script src="js/a.js?v=20000101a"></script>');

  /* 剛按過更新、拿回來的還是同一個舊版 → 這一輪先不跳,下一輪才跳 */
  const keepCheck = Version.check;
  Version.check = async () => { Version.latestSeen = '99999999z'; return 'stale'; };
  sessionStorage.setItem('verTried', '99999999z');
  out.tick1 = await Version.tick();
  out.tick1Bar = !!document.getElementById('verBar');
  out.tick2 = await Version.tick();
  out.tick2Bar = !!document.getElementById('verBar');
  document.getElementById('verBar') && document.getElementById('verBar').remove();
  Version.check = keepCheck;

  /* 橫幅 */
  out.noBarYet = !document.getElementById('verBar');
  Version.show();
  const bar = document.getElementById('verBar');
  out.hasBar = !!bar;
  out.saysWhy = bar ? /舊的畫面/.test(bar.textContent) : false;
  out.hasUpdate = bar ? /立刻更新/.test(bar.textContent) : false;
  Version.show();
  out.onlyOne = document.querySelectorAll('.ver-bar').length;

  /* 「待會再說」關得掉 */
  const later = [...bar.querySelectorAll('button')].find(b => /待會/.test(b.textContent));
  later.click();
  out.dismissable = !document.getElementById('verBar');

  /* 更新是換網址,不是 reload。
     location.replace 在測試環境換不掉,所以驗的是它要跳去哪裡。 */
  out.updateUrl = Version.updateUrl();
  out.usesNewUrl = /[?&]r=\d+/.test(out.updateUrl)
    && out.updateUrl !== location.href;

  return out;
});

ok('版號是從自己的 <script> 讀的(不必在兩個地方各寫一次)',
   /^\d{8}[a-z]+$/.test(r.mine || ''), r.mine);
ok('單機模式(file://)不檢查 —— 那時本來就沒有「新版」這回事',
   r.fileSkips === 'unknown', r.fileSkips);

ok('問伺服器時會繞過快取,不然問到的也是舊的',
   r.probeCache === 'no-store' && /probe=\d+/.test(r.probeUrl || ''),
   r.probeCache + ' · ' + r.probeUrl);
ok('版號一樣就安靜', r.same === 'ok', r.same);
ok('伺服器的比較新就是舊版', r.different === 'stale', r.different);
ok('伺服器給的比手上舊(快取還沒換完)不跳 —— 以前會一直叫人更新', r.older === 'ok', r.older);
ok('剛按過更新、還是同一個舊版:這一輪不跳,下一輪才跳',
   r.tick1 === 'waiting' && !r.tick1Bar && r.tick2 === 'stale' && r.tick2Bar,
   [r.tick1, r.tick1Bar, r.tick2, r.tick2Bar].join(','));
ok('只比 <script> 的版號 —— css 版號不同不會一直跳更新', r.cssFirst === 'ok', r.cssFirst);
ok('**問不到的時候不可以跳** —— 離線的教室會被一直打擾',
   r.offline === 'unknown', r.offline);

ok('沒事的時候畫面上沒有那一條', r.noBarYet === true);
ok('舊版時跳出來,而且講清楚為什麼',
   r.hasBar === true && r.saysWhy === true && r.hasUpdate === true);
ok('叫很多次也只有一條', r.onlyOne === 1, String(r.onlyOne));
ok('可以先關掉(上課中間不想被打斷)', r.dismissable === true);
ok('更新是換一個新網址,不是 reload —— reload 不保證繞過快取',
   r.usesNewUrl === true, r.updateUrl);

await close();
process.exit(report('發現得了舊版', lines, errors) ? 0 : 1);
