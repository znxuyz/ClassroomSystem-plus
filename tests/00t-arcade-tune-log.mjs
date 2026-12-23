/* 地下城流派調整紀錄的方向標籤(3.34.2,使用者 12/24:調整紀錄要看得出是增強、削弱還是調整)
   ────────────────────────────────────────────
   · ARC_TUNE_LOG 每一筆都有 kind(陣列,至少一個,只能是 up / down / adj,不重複)
   · id 不重複(id 就是流派數據的期別)
   · 「流派數據 → 調整紀錄」每一筆都畫出對應的標籤和圖示,而且照 kind 的順序

     node tests/00t-arcade-tune-log.mjs */
import { report } from './lib.mjs';
import { bootArcade } from './arcade-vm.mjs';

const lines = [];
const ok = (n, c, e) => lines.push((c ? '✓ ' : '✗ ') + n + (e ? ' — ' + e : ''));
const { run, loadErr } = bootArcade();
ok('載入沒有錯誤', loadErr.length === 0, loadErr.join('; '));
if (loadErr.length) process.exit(report('地下城:流派調整紀錄的方向標籤', lines, []) ? 0 : 1);

const R = JSON.parse(await run(`(async () => {
  const out = { bad: [], dup: [], html: [] };
  const K = ARC_TUNE_KINDS, seen = new Set();
  ARC_TUNE_LOG.forEach(t => {
    const ks = t.kind;
    if (!Array.isArray(ks) || !ks.length || ks.some(k => !K[k]) || new Set(ks).size !== ks.length) out.bad.push(t.id);
    if (seen.has(t.id)) out.dup.push(t.id);
    seen.add(t.id);
  });
  out.kinds = Object.keys(K).map(k => [k, K[k].name, typeof ICON_PATHS !== 'undefined' && !!ICON_PATHS[K[k].icon]]);
  const html = ArcLobby.sstatsLogHtml();
  const items = html.split('<li>').slice(1);
  out.items = items.length;
  items.forEach((h, i) => {
    const t = ARC_TUNE_LOG[i];
    const got = [...h.matchAll(/arc-sstat-kind is-([a-z]+)"/g)].map(m => m[1]);
    const icons = (h.match(/<svg class="icon"/g) || []).length;
    const names = t.kind.every(k => h.includes(K[k].name));
    if (JSON.stringify(got) !== JSON.stringify(t.kind) || icons !== t.kind.length || !names) out.html.push(t.id + ':' + got.join(','));
  });
  out.n = ARC_TUNE_LOG.length;
  return JSON.stringify(out);
})()`));

ok('每一筆都有 kind(up / down / adj,至少一個、不重複)', !R.bad.length, R.bad.join('、'));
ok('id 不重複', !R.dup.length, R.dup.join('、'));
ok('三種方向:增強、削弱、調整', JSON.stringify(R.kinds.map(k => k.slice(0, 2))) === JSON.stringify([['up', '增強'], ['down', '削弱'], ['adj', '調整']]),
  JSON.stringify(R.kinds));
ok('三種方向都有畫好的圖示', R.kinds.every(k => k[2]), JSON.stringify(R.kinds));
ok('調整紀錄頁每一筆都列出來', R.items === R.n, R.items + ' / ' + R.n);
ok('每一筆前面的標籤和圖示跟 kind 一樣、順序一樣', !R.html.length, R.html.join(';'));

process.exit(report('地下城:流派調整紀錄的方向標籤', lines, []) ? 0 : 1);
