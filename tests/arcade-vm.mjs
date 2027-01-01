/* 地下城在 Node 裡跑的假瀏覽器環境(00b 快速測試與 tools/build-cast-shapes.mjs 共用)。
   bootArcade() 回傳 { ctx, run, srcs, loadErr, errs, warns }。 */
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const root = new URL('..', import.meta.url).pathname;
const read = p => readFileSync(root + p, 'utf8');

export function bootArcade(opt = {}) {
  /* 3.68.1:正式網站的 three.js 是進遊戲才載的(PetRoom.loadThree),網頁剛打開時沒有 THREE。
     預設照正式網站的順序:先載完 index.html 的每一支程式,再載 three.js(ArcGame.buildScene 才裝要用 THREE 的特效)。
     opt.earlyThree = true 才照以前先載 three.js。 */
  /* ── 假的瀏覽器環境 ──
     DOM 元素一律是「什麼都接得住」的 Proxy:讀任何屬性都有東西、呼叫任何方法都不會丟錯。
     這樣才能專心抓產品程式自己的錯,而不是假環境缺東西。 */
  const NUMS = { clientWidth: 1280, clientHeight: 720, offsetWidth: 1280, offsetHeight: 720, width: 1280, height: 720,
    innerWidth: 1280, innerHeight: 720, scrollTop: 0, scrollLeft: 0, scrollHeight: 720, scrollWidth: 1280, devicePixelRatio: 1,
    left: 0, top: 0, right: 1280, bottom: 720, x: 0, y: 0, length: 0, nodeType: 1, readyState: 4, status: 200 };
  function fake(name = 'el') {
    const data = {};
    return new Proxy(function () {}, {
      get(_, k) {
        if (k in data) return data[k];
        if (k === Symbol.toPrimitive) return h => h === 'number' ? 0 : '';
        if (k === Symbol.iterator) return function* () {};
        if (k === 'then') return undefined;
        if (k === 'toString' || k === 'valueOf') return () => '';
        if (k === 'toJSON') return () => null;
        if (typeof k === 'symbol') return undefined;
        if (k in NUMS) return NUMS[k];
        if (k === 'style' || k === 'dataset') return (data[k] = {});
        if (k === 'classList') return (data[k] = { add() {}, remove() {}, toggle() { return false; }, contains() { return false; } });
        if (k === 'children' || k === 'childNodes' || k === 'files') return (data[k] = []);
        if (k === 'querySelectorAll' || k === 'getElementsByClassName' || k === 'getElementsByTagName') return () => [];
        if (k === 'getBoundingClientRect') return () => ({ left: 0, top: 0, width: 1280, height: 720, right: 1280, bottom: 720, x: 0, y: 0 });
        if (k === 'getContext') return type => fake('ctx:' + type);
        if (k === 'measureText') return () => ({ width: 10 });
        if (k === 'getImageData' || k === 'createImageData') return (x, y, w, h) =>
          ({ data: new Uint8ClampedArray(Math.max(4, ((w | 0) || 1) * ((h | 0) || 1) * 4)), width: w || 1, height: h || 1 });
        if (['value', 'textContent', 'innerHTML', 'innerText', 'src', 'href', 'id', 'className', 'tagName'].includes(k)) return '';
        if (k === 'checked' || k === 'disabled' || k === 'hidden') return false;
        if (k === 'firstChild' || k === 'nextSibling' || k === 'offsetParent') return null;
        if (k === 'complete') return true;
        return (data[k] = fake(name + '.' + k));
      },
      set(_, k, v) { data[k] = v; return true; },
      has() { return true; },
      apply() { return fake(name + '()'); },
      construct() { return fake('new ' + name); }
    });
  }

  const errs = [], warns = [];
  const byId = {};
  const document = fake('document');
  Object.assign(document, {
    body: fake('body'), head: fake('head'), documentElement: fake('html'), readyState: 'complete', cookie: '',
    hidden: false, visibilityState: 'visible',
    getElementById: id => (byId[id] = byId[id] || fake('#' + id)),
    querySelector: q => (byId['q:' + q] = byId['q:' + q] || fake(q)),
    createElement: t => fake('<' + t + '>'), createElementNS: (n, t) => fake('<' + t + '>'), createTextNode: () => fake('text'),
    addEventListener() {}, removeEventListener() {},
    fonts: { ready: Promise.resolve(), load: () => Promise.resolve() }
  });
  const store = new Map();
  if (opt.store) Object.entries(opt.store).forEach(([k, v]) => store.set(k, String(v)));   // 載入前先放好的設定(例如 arc_vfx_v2 = 0 → 原本的特效)
  const localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)),
    removeItem: k => store.delete(k), clear: () => store.clear(), key: i => [...store.keys()][i], get length() { return store.size; } };
  const str = a => a.map(x => (x && x.stack) || String(x)).join(' ');
  const ctx = {
    console: { log() {}, info() {}, debug() {}, warn: (...a) => warns.push(str(a)), error: (...a) => errs.push(str(a)) },
    document, localStorage, sessionStorage: localStorage,
    navigator: { userAgent: 'node', language: 'zh-TW', onLine: true, clipboard: { writeText: () => Promise.resolve() }, maxTouchPoints: 0, hardwareConcurrency: 4 },
    location: { href: 'http://localhost/', search: '', hash: '', pathname: '/', origin: 'http://localhost', reload() {}, protocol: 'http:', host: 'localhost', hostname: 'localhost' },
    history: { replaceState() {}, pushState() {} },
    __now: 0, __timers: [],
    requestAnimationFrame: () => 0, cancelAnimationFrame() {},
    setInterval: () => 0, clearInterval() {}, clearTimeout() {},
    matchMedia: () => ({ matches: false, addEventListener() {}, addListener() {} }),
    getComputedStyle: () => fake('cs'),
    addEventListener() {}, removeEventListener() {}, dispatchEvent() {},
    innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1,
    alert() {}, confirm: () => true, prompt: () => null,
    fetch: () => Promise.reject(new Error('測試環境沒有網路')),
    Image: function () { return fake('img'); }, Audio: function () { return fake('audio'); }, AudioContext: function () { return fake('audioctx'); },
    ResizeObserver: function () { return { observe() {}, disconnect() {} }; },
    IntersectionObserver: function () { return { observe() {}, disconnect() {} }; },
    MutationObserver: function () { return { observe() {}, disconnect() {} }; },
    HTMLElement: function () {}, HTMLCanvasElement: function () {}, HTMLImageElement: function () {}, HTMLVideoElement: function () {}, ImageBitmap: function () {},
    Event: function (t) { this.type = t; }, CustomEvent: function (t, o) { this.type = t; this.detail = o && o.detail; },
    Blob: function () {}, FileReader: function () { return fake('fr'); },
    URL: Object.assign(function (u) { return new URL(u, 'http://localhost/'); }, { createObjectURL: () => 'blob:x', revokeObjectURL() {} }),
    btoa: s => Buffer.from(s, 'binary').toString('base64'), atob: s => Buffer.from(s, 'base64').toString('binary'),
    TextEncoder, TextDecoder, structuredClone, queueMicrotask, crypto: globalThis.crypto,
    XLSX: fake('XLSX'), google: fake('google'), firebase: fake('firebase'), speechSynthesis: fake('ss')
  };
  ctx.performance = { now: () => ctx.__now };
  ctx.setTimeout = (fn, t) => { ctx.__timers.push({ fn, t: ctx.__now + (t || 0) }); return ctx.__timers.length; };
  ctx.window = ctx.self = ctx.globalThis = ctx;
  ctx.__fake = fake;
  vm.createContext(ctx);
  const run = (code, file) => vm.runInContext(code, ctx, { filename: file });

  /* ── 1. index.html 載入的每一支程式都跑得起來 ── */
  const html = read('index.html');
  const srcs = [...html.matchAll(/<script[^>]*src="([^"?]+)[^"]*"/g)].map(m => m[1]).filter(s => !s.startsWith('http'));
  const loadErr = [];
  const loadThree = () => {
    /* three.js:用真的,只把 WebGL 換成什麼都不做的替身 */
    run(read('vendor/three/three.min.js'), 'three.min.js');
    run(`(() => { const R = function () { this.domElement = __fake('<canvas>'); this.shadowMap = {}; this.info = { render: {}, memory: {} };
      this.capabilities = { isWebGL2: true, getMaxAnisotropy() { return 1; } }; this.xr = {}; };
      R.prototype = new Proxy({}, { get(t, k) { if (k in t) return t[k]; if (typeof k === 'symbol') return undefined; return function () { return __fake('r.' + String(k)); }; } });
      THREE.WebGLRenderer = R; })();`, 'webgl-stub');
    run(read('vendor/three/GLTFLoader.js'), 'GLTFLoader.js');

  };
  if (opt.earlyThree) loadThree();
  for (const f of srcs) {
    try { run(read(f), f); } catch (e) { loadErr.push(f + ': ' + String(e && e.message || e)); }
  }
  if (!opt.earlyThree) loadThree();
  return { ctx, run, srcs, loadErr, errs, warns, read };
}
