/* 不開瀏覽器的地下城快速測試
   ────────────────────────────────────────────
   用 Node 的 vm 把 index.html 載入的每一支程式依序跑一遍(假的 DOM、
   真的 three.js 但不畫圖),然後在裡面真的開一場地下城:
     · 六個流派的每一張牌、每一個組合技、大招都實際施放一次
     · 每一件遺物裝上之後施放、受傷、衝刺
     · 自動打完第 1 層(十波、商店、事件、營火、Boss)
     · 先後出兩張牌,前一張留在場上的東西打到的傷害要算回前一張
   只要有任何例外、console.error、console.warn 就算失敗。

   為什麼要這一套:3.2.0 那次兩支檔案的頂層 const 同名,整支戰鬥程式被
   瀏覽器略過,所有招式都沒反應;那種錯在這裡第一行就會抓到。這一套不需要
   playwright / chromium,十秒左右跑完,改完地下城可以先跑這一套:
     node tests/00b-arcade-smoke.mjs

   這裡只檢查「會不會壞掉」,不檢查數值平衡。 */
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { report } from './lib.mjs';

const root = new URL('..', import.meta.url).pathname;
const read = p => readFileSync(root + p, 'utf8');
const lines = [];
const ok = (n, c, e) => lines.push((c ? '✓ ' : '✗ ') + n + (e ? ' — ' + e : ''));
const t0 = Date.now();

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

/* three.js:用真的,只把 WebGL 換成什麼都不做的替身 */
run(read('vendor/three/three.min.js'), 'three.min.js');
run(`(() => { const R = function () { this.domElement = __fake('<canvas>'); this.shadowMap = {}; this.info = { render: {}, memory: {} };
  this.capabilities = { isWebGL2: true, getMaxAnisotropy() { return 1; } }; this.xr = {}; };
  R.prototype = new Proxy({}, { get(t, k) { if (k in t) return t[k]; if (typeof k === 'symbol') return undefined; return function () { return __fake('r.' + String(k)); }; } });
  THREE.WebGLRenderer = R; })();`, 'webgl-stub');
run(read('vendor/three/GLTFLoader.js'), 'GLTFLoader.js');

/* ── 1. index.html 載入的每一支程式都跑得起來 ── */
const html = read('index.html');
const srcs = [...html.matchAll(/<script[^>]*src="([^"?]+)[^"]*"/g)].map(m => m[1]).filter(s => !s.startsWith('http'));
const loadErr = [];
for (const f of srcs) {
  try { run(read(f), f); } catch (e) { loadErr.push(f + ': ' + String(e && e.message || e)); }
}
ok(`index.html 的 ${srcs.length} 支程式在 Node 裡載入都沒有錯誤`, loadErr.length === 0, loadErr.join('; '));
if (loadErr.length) process.exit(report('地下城快速測試(不開瀏覽器)', lines, []) ? 0 : 1);

/* ── 2. 牌、組合技、遺物都接得到效果 ── */
const arcSrc = srcs.filter(f => f.startsWith('js/arcade/')).map(read).join('\n');
const data = run(`(() => {
  const noFx = [], badCombo = [], noRelic = [];
  for (const s of ARC_SCHOOLS) {
    const D = arcDeck(s.id);
    D.cards.forEach(c => { if (!ArcFx[c.fx]) noFx.push(s.id + ':' + c.id); });
    D.combos.forEach(c => {
      if (!ArcFx[c.fx]) noFx.push(s.id + ':' + c.id);
      if (c.cards && c.cards.some(id => !D.cards.find(x => x.id === id))) badCombo.push(s.id + ':' + c.id);
    });
  }
  return { noFx, badCombo, relics: ARC_RELICS.filter(d => !ArcRelicFx[d.id]).map(d => d.id) };
})()`);
ok('每一張牌、每一個組合技都有對應的招式效果', data.noFx.length === 0, data.noFx.join(', '));
ok('組合技用到的牌都在同一派的牌組裡', data.badCombo.length === 0, data.badCombo.join(', '));
/* 有些遺物的效果直接寫在招式裡(G.ownedRelic('isaNotch')),沒有獨立的 ArcRelicFx */
const noRelic = data.relics.filter(id => !new RegExp(`ownedRelic\\(\\s*['"]${id}['"]`).test(arcSrc));
ok('每一件遺物都有效果(ArcRelicFx 或招式裡的 ownedRelic)', noRelic.length === 0, noRelic.join(', '));

/* ── 3. 真的開一場來打 ── */
const res = await run(`(async () => {
  const G = ArcGame, R = { err: new Map(), silent: [], casts: 0, fx: 0, cards: 0, relics: 0, floor: 0, held: 0 };
  const note = (where, e) => {
    const k = where + ' :: ' + ((e && e.message) || e);
    if (!R.err.has(k)) R.err.set(k, ((e && e.stack) || '').split('\\n').slice(1, 3).join(' | '));
  };
  let now = 0;
  const step = (secs, where) => {
    for (let t = 0; t < secs; t += 1 / 30) {
      now += 33; __now = now;
      try { G.update(1 / 30); } catch (e) { note(where + ' / update', e); }
      try { G.draw && G.draw(); } catch (e) { note(where + ' / draw', e); }
      const due = __timers.filter(x => x.t <= now); __timers = __timers.filter(x => x.t > now);
      due.forEach(x => { try { x.fn(); } catch (e) { note(where + ' / timer', e); } });
    }
  };
  const schools = ARC_SCHOOLS.map(s => s.id);
  /* 跳出來的選單(遺物、商店、事件、營火)照樣畫,然後直接選第一個 */
  const ui = (k, fn) => { const orig = ArcUI[k].bind(ArcUI); ArcUI[k] = (...a) => fn(orig, ...a); };
  ui('relicChoice', (o, offers, done) => {
    try {
      o(offers, () => {});
      /* 「我的遺物」:每件持有的遺物都要列出來,Esc 回到選遺物、三件還在 */
      ArcUI.relicHeld();
      const h = ArcUI.heldRelicsHtml();
      const miss = ArcGame.relics.filter(r => !h.includes(escapeHtml(r.def.name)));
      if (miss.length) note('持有遺物清單', new Error('少了 ' + miss.map(r => r.def.name).join('、')));
      R.held++;
      ArcUI.togglePause();
      if (ArcUI._modal !== 'relic' || ArcUI._relicOffers !== offers) note('持有遺物清單', new Error('Esc 沒有回到選遺物'));
    } catch (e) { note('遺物選單', e); }
    ArcUI.closeModal(); done(offers[0] && offers[0].id);
  });
  ui('shop', (o, s, go) => { try { o(s, () => {}); } catch (e) { note('商店', e); } ArcUI.closeModal(); go(); });
  ui('event', (o, s, go) => { try { o(s, () => {}); } catch (e) { note('事件', e); } ArcUI.closeModal(); go(); });
  ui('camp', (o, go) => { try { o(() => {}); } catch (e) { note('營火', e); } ArcUI.closeModal(); go(); });
  ArcMeta.data = ArcMeta.blank(); ArcMeta.data.schools = schools.slice(); ArcMeta._key = { classId: null, uid: 'guest' };
  const opt = { stats: ArcMeta.startStats(), school: 'rune', schools, picked: true, floor: 1, control: 'keys',
    onSave: o => { try { ArcMeta.saveTower(o); } catch (e) { note('存檔', e); } },
    onFloorEnd: r => { try { return ArcMeta.settleFloor(r, 'bear-guardian'); } catch (e) { note('結算', e); return { dust: 0, got: [] }; } } };
  try { await G.start(__fake('host'), opt); } catch (e) { note('開場', e); return R; }
  step(2, '開場');

  /* 2b. 暫停只有三項;其他都在「遊戲設定」;Esc 一層一層退回去 */
  R.menu = [];
  try {
    const bad = m => R.menu.push(m);
    const seen = {};
    const om = ArcUI.openModal;
    ArcUI.openModal = function (kind, html) { seen[kind] = html; return om.apply(this, arguments); };
    ArcUI.togglePause();
    const ph = seen.pause || '';
    if (ArcUI._modal !== 'pause' || !G.paused) bad('Esc 沒有打開暫停');
    ['繼續遊戲', '遊戲設定', '先離開'].forEach(t => { if (!ph.includes(t)) bad('暫停少了「' + t + '」'); });
    ['組合表', '換成', '聲音', '出牌提示'].forEach(t => { if (ph.includes(t)) bad('暫停上不該有「' + t + '」'); });
    if ((ph.match(/class="arc-btn/g) || []).length !== 3) bad('暫停不是三顆按鈕');
    ArcUI.settings();
    const sh = seen.settings || '';
    ['操作方式', '出牌提示', '組合表', '聲音'].concat(ARC_CONTROLS.map(c => c.name)).forEach(t => { if (!sh.includes(t)) bad('設定少了「' + t + '」'); });
    const was = G.opt.control, other = ARC_CONTROLS.find(c => c.id !== was).id;
    ArcUI.switchControl(other);
    if (G.opt.control !== other || ArcUI._modal !== 'settings' || !G.paused) bad('在設定裡換操作方式後應該留在設定');
    ArcUI.switchControl(was);
    const h0 = ArcUI.hintOn();
    ArcUI.toggleHint();
    if (ArcUI.hintOn() === h0 || ArcMeta.data.hint !== !h0 || ArcUI._modal !== 'settings') bad('出牌提示開關沒有作用');
    ArcUI.toggleHint();
    ArcUI.showRecipes('settings');
    if (ArcUI._modal !== 'recipes' || !(seen.recipes || '').includes('回到設定')) bad('從設定打開組合表');
    ArcUI.togglePause();
    if (ArcUI._modal !== 'settings') bad('組合表按 Esc 沒有回到設定');
    ArcUI.togglePause();
    if (ArcUI._modal !== 'pause') bad('設定按 Esc 沒有回到暫停');
    ArcUI.togglePause();
    if (ArcUI._modal || G.paused) bad('暫停按 Esc 沒有回到戰鬥');
    ArcUI.showRecipes();
    if (!(seen.recipes || '').includes('回到戰鬥')) bad('右上角組合表應該回到戰鬥');
    ArcUI.togglePause();
    if (ArcUI._modal || G.paused) bad('右上角組合表按 Esc 沒有回到戰鬥');
    ArcUI.openModal = om;
  } catch (e) { R.menu.push('例外:' + e.message); note('暫停與設定', e); }

  /* 2c. 出牌提示:選了組合裡的一張,同組合的其他牌要亮;不能組合的不亮 */
  R.hint = { n: 0, miss: [] };
  try {
    const hand0 = G.hand, school0 = G.opt.school, sel0 = G.sel;
    for (const s of schools) {
      const D = arcDeck(s);
      G.opt.school = s;
      for (const c of D.combos) {
        const ids = c.cards || D.cards.filter(r => r.cat === c.need.cat).slice(0, c.need.n).map(r => r.id);
        if (ids.length < c.need?.n) continue;
        /* 手上放組合的牌,再補一張跟第一張湊不成任何組合的牌 */
        const lone = D.cards.find(r => !ids.includes(r.id) && !D.combos.some(x => arcFindCombo(s, [ids[0], r.id]))
          && !ids.slice(1).some(o => arcFindCombo(s, [ids[0], o, r.id])));
        G.hand = ids.map(id => ({ id, t: 0 })).concat(lone ? [{ id: lone.id, t: 0 }] : []);
        G.sel = [0];
        const fit = ArcUI.comboFits();
        R.hint.n++;
        for (let i = 1; i < ids.length; i++) if (!fit.has(i)) { R.hint.miss.push(s + ' ' + c.id + ' 少亮第 ' + (i + 1) + ' 張'); break; }
        if (lone && fit.has(ids.length)) R.hint.miss.push(s + ' ' + c.id + ' 不該亮的 ' + lone.id + ' 亮了');
      }
      G.sel = [];
      if (ArcUI.comboFits().size) R.hint.miss.push(s + ' 沒選牌也亮了');
    }
    G.hand = hand0; G.opt.school = school0; G.sel = sel0;
    ArcUI.refreshHand();
  } catch (e) { R.hint.miss.push('例外:' + e.message); note('出牌提示', e); }

  /* 3a. 自動打完第 1 層:玩家不會死,能出牌就出 */
  for (let f = 0; f < 30 * 600 && G.phase !== 'done'; f++) {
    if (G.p) G.p.hp = Math.max(G.p.hp, 500);
    if (G.phase === 'fight' && f % 10 === 0) {
      const i = G.hand.findIndex(h => h.id);
      if (i >= 0) { G.sel = [i]; G.p.energy = Math.max(G.p.energy, 60); try { G.cast(); } catch (e) { note('第 1 層出牌', e); } }
    }
    step(1 / 30, '第 1 層 第 ' + G.wave + ' 波');
  }
  R.floor = G.phase === 'done' ? 1 : 0;
  /* 通關畫面還開著的話 cast() 會直接不做事,要先關掉 */
  ArcUI.closeModal();

  /* 每次 cast() 都要真的走到招式效果,不然下面「沒有例外」只是什麼都沒跑 */
  const castFx = G.castFx;
  G.castFx = function () { R.fx++; return castFx.apply(this, arguments); };

  /* 3b. 每一派的每一張牌、每一個組合技、大招 */
  const fill = where => {
    if (G.enemies.filter(e => e.hp > 0).length < 6) {
      const types = Object.keys(ARC_ENEMIES);
      for (let i = 0; i < 6; i++) {
        try { const e = G.spawnAt({ x: -6 + i * 2.4, z: -3 + (i % 2) * 2 }, types[i % types.length], { elite: i % 2 === 0 }); e.spawn = 0; }
        catch (e) { note(where + ' / 生怪', e); }
      }
    }
    if (!G.boss || G.boss.hp <= 0) {
      try { G.spawnBoss(['mini', 'boss', 'gate'][R.casts % 3]); G.boss.spawn = 0; } catch (e) { note(where + ' / 生 Boss', e); }
    }
    G.phase = 'fight';
    if (G.p) G.p.hp = Math.max(G.p.hp, 500);
    /* 3d 要怪打不死:怪死掉時的連鎖(例如冥王星屍爆)是殺死牠的那一招觸發的,不在這裡檢查 */
    if (R.tanky) G.enemies.forEach(e => { if (e.hp > 0) { e.hp = e.maxHp = 1e6; } });
  };
  const cast = (ids, where, secs) => {
    fill(where);
    G.p.energy = 999;
    while (G.hand.length < ids.length) G.hand.push({ id: null, t: 9 });
    ids.forEach((id, i) => { G.hand[i] = { id, t: 0 }; });
    G.sel = ids.map((_, i) => i);
    const r = G.recipe();
    if (!r.ok) { note(where + ' / 組不出來', r.why); G.sel = []; return; }
    const fx0 = R.fx;
    try { G.cast(); R.casts++; } catch (e) { note(where + ' / 施放', e); }
    if (R.fx === fx0) R.silent.push(where);
    step(secs, where);
  };
  for (const s of schools) {
    try { G.setSchool(s); } catch (e) { note('換流派 ' + s, e); continue; }
    const D = arcDeck(s);
    for (const c of D.cards) { cast([c.id], s + ' ' + c.id, 0.6); R.cards++; }
    for (const cb of D.combos) {
      const ids = cb.cards || D.cards.filter(c => c.cat === cb.need.cat).slice(0, cb.need.n).map(c => c.id);
      cast(ids, s + ' ' + cb.id, 0.8); R.cards++;
    }
    /* 3c. 這一派拿得到的每一件遺物(通用 + 本派),滿級 */
    for (const d of ARC_RELICS.filter(x => x.pool === s || (x.pool === 'gen' && s === schools[0]))) {
      G.relics = [];
      try { G.addRelic(d.id); if (d.up) { G.addRelic(d.id); G.addRelic(d.id); } } catch (e) { note('裝上遺物 ' + d.id, e); continue; }
      R.relics++;
      cast([D.cards[0].id], s + ' 遺物 ' + d.id, 0.3);
      const ult = D.combos.find(x => x.ult);
      if (ult) cast(ult.cards || D.cards.filter(c => c.cat === ult.need.cat).slice(0, ult.need.n).map(c => c.id), s + ' 遺物 ' + d.id + ' + 大招', 0.4);
      G.p.hp = 80;
      try { G.hurt(50, { elem: 'fire' }); } catch (e) { note('遺物 ' + d.id + ' / 受傷', e); }
      try { G.dash && G.dash(0, 2, 10); } catch (e) { note('遺物 ' + d.id + ' / 衝刺', e); }
      step(0.3, s + ' 遺物 ' + d.id);
    }
    G.relics = [];
  }

  /* 3d. 持續效果(地形、子彈、延遲爆炸、倒戈)的傷害要算回放出它的那張牌:
     先出 A、馬上出 B,之後 A 留在場上的東西打到的每一下都要記在 A 名下。
     算錯的話煉金疊層、削韌性、塔羅分段會跟著算到 B 頭上 */
  const prep = ArcCombat.prep;
  const log = [];
  ArcCombat.prep = function (G2, e, o) {
    const r = prep.apply(this, arguments);
    if (r._cx && o.card && r._cx.kind === 'single') log.push([o.card, r._cx.def.id]);
    return r;
  };
  R.wrongBy = []; R.attrHits = 0; R.tanky = true;
  for (const s of schools) {
    G.setSchool(s);
    const D = arcDeck(s);
    D.cards.forEach((a, i) => {
      /* B 不能是「隨機放一張別的牌」那種(命運之杯),它可能剛好放出 A */
      const b = [1, 2, 3].map(k => D.cards[(i + k) % D.cards.length]).find(x => x.fx !== 'random' && x.id !== a.id);
      log.length = 0;
      cast([a.id], s + ' ' + a.id + ' 再接 ' + b.id, 0.2);
      cast([b.id], s + ' ' + b.id, 2);
      log.forEach(([card, by]) => {
        if (card !== a.id) return;
        R.attrHits++;
        if (by !== a.id && !R.wrongBy.includes(s + ' ' + a.id)) R.wrongBy.push(s + ' ' + a.id);
      });
    });
  }
  ArcCombat.prep = prep;
  return R;
})()`, 'arcade-smoke');

const fmt = m => [...m].slice(0, 8).map(([k, v]) => k + (v ? ' (' + v + ')' : '')).join('; ');
ok('自動打完第 1 層(十波、選單、Boss)', res.floor === 1);
ok('暫停只有繼續遊戲 / 遊戲設定 / 先離開;操作、組合表、聲音、出牌提示都在遊戲設定,Esc 一層層退回', res.menu.length === 0, res.menu.slice(0, 6).join('; '));
ok(`出牌提示:選一張牌,能一起組合的牌發亮、不能的不亮(六派 ${res.hint.n} 個組合)`, res.hint.n > 0 && res.hint.miss.length === 0, res.hint.miss.slice(0, 6).join('; '));
ok(`選遺物時「我的遺物」列出每一件持有的遺物,Esc 回到選遺物(看了 ${res.held} 次)`, res.held > 0);
ok('每一次出牌都真的放出了招式', res.casts > 0 && res.silent.length === 0, res.silent.slice(0, 8).join(', '));
ok(`六派 ${res.cards} 張牌和組合技、${res.relics} 件遺物實際施放都沒有例外(共 ${res.casts} 次)`, res.err.size === 0, fmt(res.err));
ok(`持續效果的傷害算回放出它的那張牌(檢查了 ${res.attrHits} 下)`, res.attrHits > 0 && res.wrongBy.length === 0,
   '算到下一張牌上的:' + res.wrongBy.slice(0, 8).join(', '));
ok('沒有 console.error', errs.length === 0, errs.slice(0, 5).map(e => e.split('\n').slice(0, 2).join(' | ')).join('; '));
ok('沒有 console.warn', warns.length === 0, warns.slice(0, 5).map(e => e.split('\n').slice(0, 2).join(' | ')).join('; '));
lines.push(`  (花了 ${((Date.now() - t0) / 1000).toFixed(0)} 秒)`);

process.exit(report('地下城快速測試(不開瀏覽器)', lines, []) ? 0 : 1);
