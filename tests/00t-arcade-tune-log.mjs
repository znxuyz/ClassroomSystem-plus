/* 地下城流派調整紀錄:分流派說明、各派自己標方向
   ────────────────────────────────────────────
   3.34.2 使用者 12/24:調整紀錄要看得出是增強、削弱還是調整。
   3.34.3 使用者 12/24:「調整紀錄要分流派去做說明,增強與削弱也是分流派表示」。
   · ARC_TUNE_LOG 每一筆有 parts(至少一段);每一段 school 是 null(全部流派)或真的流派 id,
     同一筆裡一派只出現一次;kind 是陣列,至少一個,只能是 up / down / adj,不重複;text 不是空的
   · id 不重複(id 就是流派數據的期別)
   · 「流派數據 → 調整紀錄」每一段都畫出流派名和對應的標籤、圖示,順序跟 kind 一樣
   · 只看某一派:只列有那一派的紀錄,裡面只有那一派和「全部流派」的段落

     node tests/00t-arcade-tune-log.mjs */
import { report } from './lib.mjs';
import { bootArcade } from './arcade-vm.mjs';

const lines = [];
const ok = (n, c, e) => lines.push((c ? '✓ ' : '✗ ') + n + (e ? ' — ' + e : ''));
const { run, loadErr } = bootArcade();
ok('載入沒有錯誤', loadErr.length === 0, loadErr.join('; '));
if (loadErr.length) process.exit(report('地下城:流派調整紀錄分流派', lines, []) ? 0 : 1);

const R = JSON.parse(await run(`(async () => {
  const out = { bad: [], dup: [], html: [], filt: [] };
  const K = ARC_TUNE_KINDS, seen = new Set(), ids = ARC_SCHOOLS.map(s => s.id);
  ARC_TUNE_LOG.forEach(t => {
    if (seen.has(t.id)) out.dup.push(t.id);
    seen.add(t.id);
    if (!Array.isArray(t.parts) || !t.parts.length) { out.bad.push(t.id + ':沒有 parts'); return; }
    const sch = new Set();
    t.parts.forEach((p, j) => {
      const where = t.id + '#' + j;
      if (p.school !== null && !ids.includes(p.school)) out.bad.push(where + ':流派 ' + p.school);
      if (sch.has(p.school)) out.bad.push(where + ':同一派寫兩段');
      sch.add(p.school);
      const ks = p.kind;
      if (!Array.isArray(ks) || !ks.length || ks.some(k => !K[k]) || new Set(ks).size !== ks.length) out.bad.push(where + ':kind');
      if (!p.text || !String(p.text).trim()) out.bad.push(where + ':沒有說明');
    });
  });
  out.kinds = Object.keys(K).map(k => [k, K[k].name, typeof ICON_PATHS !== 'undefined' && !!ICON_PATHS[K[k].icon]]);

  const L = ArcLobby;
  const name = id => id ? ARC_SCHOOLS.find(s => s.id === id).name : '全部流派';
  const partsOf = h => h.split(/class="arc-sstat-part(?: is-all)?"/).slice(1);
  L.sstatsLogSchool = 'all';
  const items = L.sstatsLogHtml().split('<li>').slice(1);
  out.items = items.length;
  items.forEach((h, i) => {
    const t = ARC_TUNE_LOG[i];
    const parts = partsOf(h);
    if (parts.length !== t.parts.length) { out.html.push(t.id + ':段數 ' + parts.length); return; }
    parts.forEach((ph, j) => {
      const p = t.parts[j];
      const got = [...ph.matchAll(/arc-sstat-kind is-([a-z]+)"/g)].map(m => m[1]);
      const icons = (ph.match(/<svg class="icon"/g) || []).length;
      if (JSON.stringify(got) !== JSON.stringify(p.kind) || icons !== p.kind.length || !ph.includes(name(p.school)))
        out.html.push(t.id + '#' + j + ':' + got.join(','));
    });
  });

  ids.forEach(id => {
    L.sstatsLogSchool = id;
    const h = L.sstatsLogHtml();
    const want = ARC_TUNE_LOG.filter(t => t.parts.some(p => p.school === id)).length;
    const lis = h.split('<li>').slice(1);
    if (lis.length !== want) out.filt.push(id + ':' + lis.length + '/' + want);
    lis.forEach(li => partsOf(li).forEach(ph => {
      ids.filter(o => o !== id).forEach(o => { if (ph.includes('</span>' + name(o) + '</span>')) out.filt.push(id + ' 混到 ' + o); });
    }));
  });
  L.sstatsLogSchool = 'all';
  out.n = ARC_TUNE_LOG.length;
  out.epoch = ARC_TUNE_EPOCH === ARC_TUNE_LOG[0].id;
  return JSON.stringify(out);
})()`));

ok('每一筆都有分流派的段落,流派、kind、說明都寫對', !R.bad.length, R.bad.join('、'));
ok('id 不重複', !R.dup.length, R.dup.join('、'));
ok('現在這一期是最上面那一筆', R.epoch);
ok('三種方向:增強、削弱、調整', JSON.stringify(R.kinds.map(k => k.slice(0, 2))) === JSON.stringify([['up', '增強'], ['down', '削弱'], ['adj', '調整']]),
  JSON.stringify(R.kinds));
ok('三種方向都有畫好的圖示', R.kinds.every(k => k[2]), JSON.stringify(R.kinds));
ok('調整紀錄頁每一筆都列出來', R.items === R.n, R.items + ' / ' + R.n);
ok('每一段都有流派名,標籤和圖示跟那一段的 kind 一樣、順序一樣', !R.html.length, R.html.join(';'));
ok('只看某一派時只列那一派(和全部流派)', !R.filt.length, R.filt.join(';'));

process.exit(report('地下城:流派調整紀錄分流派', lines, []) ? 0 : 1);
