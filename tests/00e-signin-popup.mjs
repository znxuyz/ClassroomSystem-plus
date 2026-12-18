/* Google 登入視窗(12/18)
   ────────────────────────────────────────────
   使用者在學校 Windows 電腦上看到:
     登入失敗:Firebase: This operation has been cancelled due to another
     conflicting popup being opened. (auth/cancelled-popup-request)
   原因是登入視窗開得慢、按鈕被按了第二下:Firebase 會取消第一個視窗,
   第一個的錯誤被當成「登入失敗」跳出來。不開瀏覽器,用 vm 檢查:
     · 連按兩下只開一個登入視窗,按鈕在登入中是鎖住的
     · signInWithGoogle 是在點擊當下同步呼叫的(不然瀏覽器會擋彈出視窗)
     · 「重新開啟」會開新視窗;舊的被取消時不跳錯誤,按鈕也不會被舊的解鎖
     · 自己關掉視窗不跳錯誤,按鈕恢復
     · 被瀏覽器擋住、沒網路、網域沒授權,各自給看得懂的話
     · 登入中畫面重畫,按鈕維持鎖住

     node tests/00e-signin-popup.mjs */
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { report } from './lib.mjs';

const root = new URL('..', import.meta.url).pathname;
const lines = [];
const ok = (n, c, e) => lines.push((c ? '✓ ' : '✗ ') + n + (e ? ' — ' + e : ''));

/* 極簡 DOM:只認 id,showGate 寫 innerHTML 時把裡面的 id 抓出來建元素 */
function makeDom() {
  const els = {};
  const mk = id => (els[id] = { id, disabled: false, hidden: false, textContent: '',
    classList: { add() {}, remove() {} }, innerHTML: '' });
  ['gateView', 'setupView', 'appView', 'studentView'].forEach(mk);
  const gate = els.gateView;
  let html = '';
  Object.defineProperty(gate, 'innerHTML', {
    get: () => html,
    set: v => {
      html = v;
      for (const m of v.matchAll(/id="([^"]+)"([^>]*)>/g)) {
        const el = mk(m[1]);
        el.hidden = /\shidden(\s|$)/.test(m[2]);
        el.textContent = (v.slice(m.index).split('>')[1] || '').split('<')[0].trim();
      }
    }
  });
  return { els, document: { getElementById: id => els[id] || null } };
}

/* 假的 Firebase:模仿 signInWithPopup 的行為 ——
   新的一次會把還在等的那一次以 auth/cancelled-popup-request 取消 */
function makeCloud() {
  const calls = [];
  const C = {
    calls,
    signInWithGoogle() {
      const prev = calls.filter(c => !c.done).pop();
      let res, rej;
      const p = new Promise((a, b) => { res = a; rej = b; });
      const c = { done: false,
        ok: () => { c.done = true; res({}); },
        fail: code => { c.done = true; const e = new Error('Firebase: ' + code); e.code = code; rej(e); } };
      if (prev) prev.fail('auth/cancelled-popup-request');
      calls.push(c);
      return p;
    }
  };
  return C;
}

function boot() {
  const { els, document } = makeDom();
  const toasts = [];
  const timers = [];
  const ctx = {
    document, console: { error() {}, warn() {}, log() {} },
    toast: m => toasts.push(m),
    location: { hostname: 'znxuyz.github.io' },
    setTimeout: (f, ms) => { timers.push(f); return timers.length; },
    clearTimeout: () => {},
    Cloud: makeCloud(),
    flushTimers: () => { while (timers.length) timers.shift()(); }
  };
  vm.createContext(ctx);
  const src = ['js/00c-auth-ui.js', 'js/00b-session.js']
    .map(f => readFileSync(root + f, 'utf8')).join('\n')
    + '\n;this.Session = Session; this.showAuthView = showAuthView;'
    + 'this.signInErrorMessage = signInErrorMessage;';
  vm.runInContext(src, ctx);
  ctx.showAuthView();
  return { ctx, els, toasts };
}
const tick = () => new Promise(r => setImmediate(r));

/* 1. 連按兩下 */
{
  const { ctx, els, toasts } = boot();
  ctx.Session.signIn();
  ok('點擊當下就呼叫 signInWithGoogle(同步)', ctx.Cloud.calls.length === 1);
  ok('登入中按鈕鎖住', els.authGoogleBtn.disabled === true);
  ctx.Session.signIn();
  ok('連按第二下不會再開一個視窗', ctx.Cloud.calls.length === 1,
     ctx.Cloud.calls.length + ' 次');
  ctx.Cloud.calls[0].ok(); await tick(); await tick();
  ok('成功後沒有任何錯誤提示', toasts.length === 0, toasts.join(' / '));
  ok('成功後按鈕維持鎖住,等畫面換掉', els.authGoogleBtn.disabled === true);
}

/* 2. 視窗藏起來 → 重新開啟 */
{
  const { ctx, els, toasts } = boot();
  ctx.Session.signIn();
  ok('一開始不顯示「重新開啟」', els.authReopen.hidden === true);
  ctx.flushTimers();
  ok('等一下還沒登入好就出現「重新開啟」', els.authReopen.hidden === false);
  ctx.Session.signIn({ reopen: true });
  ok('「重新開啟」真的開了新視窗', ctx.Cloud.calls.length === 2);
  await tick(); await tick();
  ok('舊視窗被取消不跳「登入失敗」', toasts.length === 0, toasts.join(' / '));
  ok('舊視窗被取消不會把按鈕解鎖', els.authGoogleBtn.disabled === true);
  ctx.Cloud.calls[1].ok(); await tick(); await tick();
  ok('新視窗登入成功,仍然沒有錯誤', toasts.length === 0);
}

/* 3. 自己關掉視窗 */
{
  const { ctx, els, toasts } = boot();
  ctx.Session.signIn();
  ctx.Cloud.calls[0].fail('auth/popup-closed-by-user'); await tick(); await tick();
  ok('自己關掉視窗不跳錯誤', toasts.length === 0);
  ok('關掉後按鈕恢復可以按', els.authGoogleBtn.disabled === false
     && els.authGoogleBtn.textContent === '使用 Google 帳號登入');
  ctx.Session.signIn();
  ok('恢復後可以再登入一次', ctx.Cloud.calls.length === 2);
}

/* 4. 錯誤訊息 */
{
  const { ctx, toasts } = boot();
  const msg = code => ctx.signInErrorMessage({ code, message: 'x' });
  ok('cancelled-popup-request 不跳提示', msg('auth/cancelled-popup-request') === '');
  ok('被瀏覽器擋住:教他允許彈出視窗', /允許.*彈出視窗/.test(msg('auth/popup-blocked')));
  ok('沒網路:講網路', /網路/.test(msg('auth/network-request-failed')));
  ok('網域沒授權:指出授權網域和這個網址',
     /授權網域/.test(msg('auth/unauthorized-domain'))
     && msg('auth/unauthorized-domain').includes('znxuyz.github.io'));
  ok('其他錯誤照樣顯示「登入失敗」', /^登入失敗/.test(msg('auth/internal-error')));
  ctx.Session.signIn();
  ctx.Cloud.calls[0].fail('auth/popup-blocked'); await tick(); await tick();
  ok('被擋住時真的跳提示', toasts.length === 1 && /彈出視窗/.test(toasts[0]));
}

/* 5. 登入中畫面重畫 */
{
  const { ctx, els } = boot();
  ctx.Session.signIn();
  ctx.showAuthView();
  ok('登入中重畫登入畫面,按鈕還是鎖住', els.authGoogleBtn.disabled === true);
}

process.exit(report('Google 登入視窗', lines) ? 0 : 1);
