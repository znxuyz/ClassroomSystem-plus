/* 技能特效 2.0(3.68.0,特效庫 vfx-library 0.86.1:導演層 04t* + 典藏層 04u* + 開關 04s2 + 保險 04uY):
   · 預設開:導演層、典藏層都裝上,建模的形狀清單在,版號對得上
   · 實際放招:典藏層真的畫了東西(建模的野牛出現在場上),每格更新沒有錯
   · 設定:「操作」分頁有「技能特效:新版 / 原本的」;換成原本的當場關掉
   · 出錯自動退回:導演層收到 6 個錯誤 → 當場關掉新版、記下這台裝置,下次載入就用原本的
   · 開關檔:'arc_vfx_v2' = '0' 或自動退回記號 = 這個版號 → 不開新版;記號是舊版號 → 再試新版
     node tests/00y-arcade-vfx2.mjs */
import vm from 'node:vm';
import { report } from './lib.mjs';
import { bootArcade } from './arcade-vm.mjs';
const lines = [];
const ok = (n, c, e) => lines.push((c ? '✓ ' : '✗ ') + n + (e ? ' — ' + e : ''));
const { run, loadErr, read, errs } = bootArcade();
ok('載入沒有錯誤', loadErr.length === 0, loadErr.join('; '));

/* 正式網站剛打開時還沒有 three.js:新版特效要排隊,不能在載入當下就裝(3.68.0 上線後網頁跳出「THREE is not defined」) */
const P = JSON.parse(run(`JSON.stringify({ pend: arcVfx2Defer.pending(), x: !!ArcDirector.X, errs: arcVfx2Defer.errs.length })`));
ok('網頁剛打開(還沒載 three.js):新版特效排隊等進遊戲才裝(' + P.pend + ' 支),載入沒有錯', P.pend >= 30 && !P.x && P.errs === 0, JSON.stringify(P));
await run(`(async () => { const G = ArcGame, schools = ARC_SCHOOLS.map(s => s.id);
  ArcMeta.data = ArcMeta.blank(); ArcMeta.data.schools = schools.slice(); ArcMeta._key = { classId: null, uid: 'guest' }; ArcMeta.save = () => {};
  await G.start(__fake('host'), { stats: ArcMeta.startStats(), school: 'rune', schools, picked: true, floor: 1, control: 'face', onSave: () => {}, onFloorEnd: () => ({ dust: 0, got: [] }) }); })()`);
const Q = JSON.parse(run(`JSON.stringify({ pend: arcVfx2Defer.pending(), errs: arcVfx2Defer.errs.slice(0, 3) })`));
ok('進遊戲蓋場景時全部裝上,裝的時候沒有錯', Q.pend === 0 && Q.errs.length === 0, JSON.stringify(Q));
const S = JSON.parse(run(`JSON.stringify({ on: ArcDirector.on, x: !!(ArcDirector.X && ArcDirector.X.on), ver: ArcDirector.ver, v2: ARC_VFX2_VER, pre: (ArcDirector.X.PREWARM || []).length,
  guard: typeof ArcVfx2 !== 'undefined', creature: typeof ArcDirector.X.creature === 'function' })`));
ok('預設開新版:導演層、典藏層都裝上', S.on && S.x && S.guard, JSON.stringify(S));
ok('特效版號一致(導演層 ' + S.ver + ',開關檔 ' + S.v2 + ')', S.ver === S.v2);
ok('建模工具與 227 招要用的形狀清單都在(' + S.pre + ' 種)', S.creature && S.pre >= 40);

const R = JSON.parse(await run(`(async () => {
  const G = ArcGame, out = {};
  const schools = ARC_SCHOOLS.map(s => s.id);
  ArcMeta.data = ArcMeta.blank(); ArcMeta.data.schools = schools.slice(); ArcMeta._key = { classId: null, uid: 'guest' }; ArcMeta.save = () => {};
  await G.start(__fake('host'), { stats: ArcMeta.startStats(), school: 'rune', schools, picked: true, floor: 1, control: 'face', onSave: () => {}, onFloorEnd: () => ({ dust: 0, got: [] }) });
  G.phase = 'fight'; G.time = 100; G.p.energy = 999; G.p.hp = G.p.maxHp = 9999; G.nextStep = () => {};   /* 只看特效,不讓波數前進 */
  const X = ArcDirector.X;
  /* 放一張 ᚢ 野牛:典藏層要畫出建模的野牛 */
  const before = new Set(); G.scene.traverse(o => before.add(o));
  while (G.hand.length < 1) G.hand.push({ id: null, t: 9 });
  G.hand[0] = { id: 'uruz', t: 0 }; G.sel = [0];
  let castErr = null; try { G.cast(); } catch (e) { castErr = 'cast: ' + String(e && e.stack || e).slice(0, 300); }
  let maxItems = 0, kinds = new Set();
  for (let f = 0; f < 30; f++) { try { G.update(1 / 30); } catch (e) { castErr = castErr || 'update: ' + String(e && e.stack || e).slice(0, 300); } maxItems = Math.max(maxItems, (X.items || []).length);
    G.scene.traverse(o => { if (!before.has(o) && o.userData && o.userData.kind) kinds.add(o.userData.kind); }); }
  out.castErr = castErr; out.maxItems = maxItems; out.kinds = [...kinds]; out.errs = ArcDirector.errs.slice(0, 3); out.warn = !!X._warn;
  /* 設定列 */
  const tab = ArcLobby.controlTab();
  out.row = tab.indexOf('技能特效') >= 0 && tab.indexOf('arcVfx2') >= 0 && tab.indexOf('原本的') >= 0;
  /* 出錯自動退回 */
  for (let i = 0; i < 6; i++) ArcDirector.errs.push('test ' + i);
  for (let f = 0; f < 30; f++) try { G.update(1 / 30); } catch (e) { }
  out.fell = { on: ArcDirector.on, lp: X.LP && X.LP.ok, auto: localStorage.getItem('arc_vfx_v2_auto'), st: ArcVfx2.state().fellBack };
  /* 學生自己選回新版:清掉記號;選原本的:當場關 */
  ArcVfx2.setEnabled(true); out.afterOn = { auto: localStorage.getItem('arc_vfx_v2_auto'), key: localStorage.getItem('arc_vfx_v2') };
  ArcVfx2.setEnabled(false); out.afterOff = { on: ArcDirector.on, key: localStorage.getItem('arc_vfx_v2') };
  return JSON.stringify(out);
})()`));
ok('放 ᚢ 野牛:沒有例外,典藏層畫了東西(' + R.maxItems + ' 個),場上出現建模的四足獸(' + R.kinds.join(',') + ')', !R.castErr && R.maxItems > 0 && R.kinds.indexOf('quad') >= 0, R.castErr || '');
ok('導演層、典藏層放招沒有錯', R.errs.length === 0 && !R.warn, R.errs.join(' | '));
ok('「操作」分頁有「技能特效:新版 / 原本的」', R.row);
ok('出錯 6 次自動退回:當場關掉新版、停用典藏後製、記下這台裝置', R.fell.on === false && R.fell.lp === false && R.fell.auto === S.v2 && R.fell.st, JSON.stringify(R.fell));
ok('選回新版會清掉自動退回的記號', R.afterOn.auto === null && R.afterOn.key === '1', JSON.stringify(R.afterOn));
ok('選原本的:當場關掉新版、記住選擇', R.afterOff.on === false && R.afterOff.key === '0', JSON.stringify(R.afterOff));

/* 開關檔本身:不同的記號 → 開或不開 */
const src = read('js/arcade/04s2-vfx-v2.js');
const sw = (store, search) => { const m = new Map(Object.entries(store)); const c = { localStorage: { getItem: k => (m.has(k) ? m.get(k) : null) }, location: { search: search || '' } };
  vm.createContext(c); vm.runInContext(src + ';this.__r = [ARC_VFX2.on, ARC_DIR_DEFAULT, ARC_LEGEND, ARC_VFX2.why];', c); return c.__r; };
const a = sw({}), b = sw({ arc_vfx_v2: '0' }), c = sw({ arc_vfx_v2_auto: S.v2 }), d = sw({ arc_vfx_v2_auto: '0.0.1' }), e = sw({ arc_vfx_v2: '0' }, '?vfx2=1');
ok('開關檔:沒設定 → 新版;選原本的 → 原本的;這一版出過錯 → 原本的;舊版出過錯 → 再試新版;網址 ?vfx2=1 優先',
  a[0] && a[1] && a[2] && !b[0] && !b[2] && b[3] === 'user' && !c[0] && c[3] === 'auto' && d[0] && e[0], JSON.stringify({ a, b, c, d, e }));
ok('沒有 console.error', errs.length === 0, errs.slice(0, 3).join(' | '));

process.exit(report('技能特效 2.0(新版開關、自動退回)', lines, []) ? 0 : 1);
