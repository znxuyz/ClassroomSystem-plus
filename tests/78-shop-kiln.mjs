/* 商店六格貨架、工坊房間、存檔(3.95.0;派工單 A2、A3)
   不開瀏覽器:用 arcade-vm 跑遊戲的程式。
     node tests/78-shop-kiln.mjs */
import { bootArcade } from './arcade-vm.mjs';
import { report } from './lib.mjs';

const lines = [];
const ok = (n, c, e) => lines.push((c ? '✓ ' : '✗ ') + n + (!c && e ? ' — ' + e : ''));
const { run, loadErr, errs } = bootArcade();
ok('程式載入沒有錯誤', !loadErr || !loadErr.length, String(loadErr));

/* ---------- 地圖:1200 座 + 保險路線 ---------- */
const map = run(`(() => {
  const M = ArcMaze, out = { n: 0, noKiln: 0, two: 0, cut: 0, clash: 0, oneWay: 0, kinds: {}, blocks: 0, keep: 0, line: 0, fallback: 0 };
  const key = r => r.x + ',' + r.y;
  const check = m => {
    out.n++;
    const k = m.rooms.filter(r => r.kind === 'kiln');
    if (!k.length) out.noKiln++; if (k.length > 1) out.two++;
    if (new Set(m.rooms.map(key)).size !== m.rooms.length) out.clash++;
    const seen = new Set([m.start]), q = [m.start];
    while (q.length) { const r = m.rooms[q.pop()]; Object.entries(r.links).forEach(([d, to]) => {
      if (m.rooms[to].links[M.OPP[d]] !== r.id) out.oneWay++;
      if (!seen.has(to)) { seen.add(to); q.push(to); } }); }
    if (seen.size !== m.rooms.length) out.cut++;
  };
  for (let f = 1; f <= 120; f++) for (let s = 1; s <= 10; s++) {
    const seed = s * 7777 + f * 13, m = M.gen(f, seed); check(m);
    /* 原本的房間跟沒有工坊的時候一模一樣(舊存檔記的編號不會動) */
    let old = null; for (let a = 0; a < 60 && !old; a++) old = M.tryBuild(M.rng(seed * 9973 + f * 31 + a * 7919), f);
    const strip = rs => JSON.stringify(rs.map(r => [r.id, r.x, r.y, r.kind, r.seed, r.cnt]));
    if (old && strip(old.rooms) === strip(m.rooms.slice(0, -1)) && m.rooms[m.rooms.length - 1].kind === 'kiln') out.keep++;
    const k = m.rooms.find(r => r.kind === 'kiln'); out.kinds[k.kiln] = (out.kinds[k.kiln] || 0) + 1;
  }
  const gens = out.n;
  for (let f = 1; f <= 130; f++) { const m = M.addKiln(M.line(f, f * 5), f, f * 5); const k = m.rooms.filter(r => r.kind === 'kiln'); if (k.length === 1 && m.rooms[k[0].parent].links[M.OPP[Object.keys(k[0].links)[0]]] === k[0].id) out.line++; }
  const orders = new Set();
  for (let b = 0; b < 40; b++) { const a = [1, 2, 3].map(i => M.kilnKind(b * 3 + i)); if (new Set(a).size === 3) out.blocks++; orders.add(a.join()); }
  return Object.assign(out, { gens, orders: orders.size, same: M.kilnKind(77) === M.kilnKind(77) });
})()`);
ok(`${map.gens} 座迷宮,每一座剛好一間工坊`, map.gens >= 1000 && !map.noKiln && !map.two, JSON.stringify(map));
ok('每一間都走得到、門兩邊都通、沒有疊在一起', !map.cut && !map.oneWay && !map.clash, JSON.stringify(map));
ok('原本的房間完全沒變(舊存檔的房間編號還能用)', map.keep === map.gens, map.keep + '/' + map.gens);
ok('保險路線(排成一直線)也有工坊', map.line === 130, String(map.line));
ok('每三層升級、合成、重鑄各一次,順序會變', map.blocks === 40 && map.orders >= 4, JSON.stringify(map));

/* ---------- 商店 ---------- */
const shop = await run(`(async () => {
  const G = ArcGame, out = {};
  ArcMeta.data = ArcMeta.migrate(ArcMeta.blank()); ArcMeta.data.schools = ['rune']; ArcMeta._key = { classId: null, uid: 'guest' }; ArcMeta.save = () => {};
  let saved = null;
  const opt = () => ({ stats: ArcMeta.startStats(), school: 'rune', schools: ['rune'], picked: true, floor: 1, control: 'keys', onSave: o => { saved = JSON.parse(JSON.stringify(o.save)); }, onFloorEnd: () => ({ dust: 0, got: [] }) });
  await G.start(__fake('host'), opt());
  const enter = () => { const r = G.maze.rooms.find(x => x.kind === 'shop'); G.enterRoom(r.id, 'n'); G.phase = 'node'; return r; };
  const ids = () => G.shopStock().map(o => o && o.id + ':' + o.lv + (o.sold ? '$' : '') + (o.lock ? '*' : ''));
  enter(); G.p.gold = 1000;
  const a = ids(); out.six = a.length === 6 && a.every(Boolean) && new Set(a.map(x => x.split(':')[0])).size === 6;
  enter(); out.same = JSON.stringify(ids()) === JSON.stringify(a);
  /* 買 */
  const g0 = G.p.gold, pr = G.shopStock()[0].price, n0 = G.relics.length;
  out.buy = G.shopBuy(0) === true && G.p.gold === g0 - pr && G.relics.length === n0 + 1;
  out.again = G.shopBuy(0) === false && G.p.gold === g0 - pr && G.relics.length === n0 + 1;
  /* 鎖 */
  out.lock = G.shopLock(1) && G.shopLock(2) && !G.shopLock(3) && !G.shopLock(0) && G.shopStock().filter(o => o.lock).length === 2;
  /* 刷新:鎖住的留著、賣掉的補上、沒鎖的全換;費用 5/10/15/20/25/25 */
  const before = G.shopStock().map(o => Object.assign({}, o)), fees = [], v0 = G.shopState().v, g1 = G.p.gold;
  out.re = G.shopRefresh(v0); fees.push(g1 - G.p.gold);
  const af = G.shopStock();
  out.keep = af[1].id === before[1].id && af[1].lock && af[2].id === before[2].id && af[2].lock;
  /* 買到的是可升級遺物時,同一件的下一階可以再上架(等級不同),所以連等級一起比 */
  const key = o => o.id + ':' + o.lv;
  out.fill = af[0] && !af[0].sold && key(af[0]) !== key(before[0]);
  out.fresh = [3, 4, 5].every(i => af[i] && !before.some(b => key(b) === key(af[i])));
  out.stale = G.shopRefresh(v0) === false;             /* 舊畫面的按鈕(連點)不會再扣一次 */
  for (let i = 0; i < 5; i++) { const g = G.p.gold; G.shopRefresh(G.shopState().v); fees.push(g - G.p.gold); }
  out.fees = fees.join();
  out.uniq = (() => { for (let i = 0; i < 30; i++) { G.p.gold = 999; G.shopRefresh(); const L = G.shopStock().filter(Boolean).map(o => o.id); if (new Set(L).size !== L.length) return false; } return true; })();
  /* 買走自動解鎖 */
  G.p.gold = 999; G.shopBuy(1); out.unlock = G.shopStock()[1].sold && !G.shopStock()[1].lock;
  /* 別處拿到:失效、不扣錢、解鎖、不補貨 */
  const k2 = G.shopStock()[2]; G.addRelic(k2.id); const g3 = G.p.gold;
  out.gone = G.shopSlot(k2) === 'gone' && G.shopBuy(2) === false && G.p.gold === g3 && !G.shopStock()[2].lock && G.shopStock()[2].id === k2.id;
  /* 沒錢 */
  G.p.gold = 3; out.poor = G.shopRefresh() === false && G.p.gold === 3;
  /* 存檔 → 讀檔:一模一樣,刷新次數也在 */
  G.p.gold = 500; G.shopRefresh(); G.shopLock(4); G.saveTower();
  const keep = ids(), fee = G.shopFee(), n = G.shopState().n, sv = saved;
  const nextA = G.shopNext().map(o => o && o.id).join();
  const go2 = async save => { G.stop(); await G.start(__fake('host'), Object.assign(opt(), { save: JSON.parse(JSON.stringify(save)) })); };
  await go2(sv); out.load = JSON.stringify(ids()) === JSON.stringify(keep) && G.shopFee() === fee && G.shopState().n === n && G.room.kind === 'shop';
  out.noReroll = G.shopNext().map(o => o && o.id).join() === nextA;   /* 重新整理網頁再刷新,還是同一批 */
  /* 舊存檔:沒有 shops 欄位,商店還標成用過 → 照樣打得開,工坊也在 */
  const old = JSON.parse(JSON.stringify(sv)); delete old.maze.shops; delete old.maze.kiln; old.maze.used = [old.maze.cur];
  await go2(old); out.old = G.shopStock().filter(Boolean).length === 6 && !G.propUsed(G.room) && G.maze.rooms.some(r => r.kind === 'kiln');
  const noMaze = JSON.parse(JSON.stringify(sv)); delete noMaze.maze; noMaze.wave = 4;
  await go2(noMaze); out.older = G.mz.done.size === 3 && G.maze.rooms.some(r => r.kind === 'kiln');
  /* 壞掉的資料 */
  const bad = JSON.parse(JSON.stringify(sv)); const sid = Object.keys(bad.maze.shops)[0]; bad.maze.shops[sid].slots[0] = { id: 'noSuch', lv: 1 }; bad.maze.shops['999'] = {}; bad.maze.shops[sid].n = -4;
  await go2(bad); out.bad = G.shopStock()[0] === null && G.shopState().n === 0;
  /* 下一層重來 */
  G.beginFloor(2); enter(); out.next = G.shopState().n === 0 && G.shopStock().every(o => o && !o.sold && !o.lock);
  /* 候選不夠:留空格;全都換不了:不收錢 */
  const real = G.relicOffer, few = real.call(G, 4);
  G.relicOffer = function (n, x, o) { const ex = (o && o.exclude) || new Set(); return few.filter(c => !ex.has(c.id) && G.shopSlot({ id: c.id, lv: c.lv }) === 'ok').slice(0, n); };
  delete G.mz.shops[G.room.id]; G.p.gold = 100;
  const sm = G.shopStock(); out.few = sm.filter(Boolean).length === 4 && sm.length === 6;
  out.noNew = G.shopNext() === null && G.shopRefresh() === false && G.p.gold === 100;
  G.relicOffer = real;
  return out;
})()`);
const s = shop || {};
ok('六件、同一批不重複', s.six); ok('離開再進來貨架一樣', s.same);
ok('買一件:扣一次、給一件', s.buy); ok('連點同一件不會再扣', s.again);
ok('最多鎖兩件,賣掉的不能鎖', s.lock); ok('刷新:鎖住的留著', s.re && s.keep); ok('刷新:賣掉的補上、沒鎖的全換', s.fill && s.fresh);
ok('舊畫面的刷新鈕(連點)不會再扣錢', s.stale); ok('刷新費 5/10/15/20/25 到頂', s.fees === '5,10,15,20,25,25', s.fees);
ok('刷 30 次都不重複', s.uniq); ok('買走自動解鎖', s.unlock); ok('別處拿到的那一格:失效、不扣錢、解鎖、不補貨', s.gone);
ok('錢不夠不能刷新', s.poor); ok('存檔讀檔:貨架、鎖、刷新次數都在', s.load); ok('重新整理不會重骰下一批', s.noReroll);
ok('舊存檔(沒有貨架、商店用過)照樣打得開', s.old); ok('更舊的存檔(沒有迷宮)讀得進來', s.older); ok('壞掉的貨架資料不會當掉', s.bad);
ok('下一層重新開始', s.next); ok('候選不夠留空格', s.few); ok('一件都換不了就不收錢', s.noNew);

/* ---------- 特殊商店:只能一次的事,離開再進來還是只能一次 ---------- */
const sp = await run(`(async () => {
  const G = ArcGame, U = ArcUI, out = {};
  G.beginFloor(63);
  const r = G.maze.rooms.find(x => x.kind === 'shop'); G.enterRoom(r.id, 'n'); G.phase = 'node'; G.p.gold = 2000; G.base.Max_HP = 300; G.p.hp = 300;
  const st = () => G.shopState();
  U.shop(G.shopStock(), () => {}, 'heart'); const g0 = G.p.gold; U.heartCash(); U.shop(G.shopStock(), () => {}, 'heart'); U.heartCash(); out.cash = G.p.gold === g0 + 60;
  const m0 = G.base.Max_HP, g1 = G.p.gold, c = U.heartCost(G.shopStock()[0]); U.buyHeart(0); out.heart = G.base.Max_HP === m0 - c && G.p.gold === g1 && G.shopStock()[0].sold;
  const up = ARC_RELICS.find(d => d.up && d.pool === 'gen' && !G.ownedRelic(d.id)); G.addRelic(up.id);
  U.shop(G.shopStock(), () => {}, 'forge'); U.forgeUp(up.id); U.shop(G.shopStock(), () => {}, 'forge'); U.forgeUp(up.id); out.forge = G.ownedRelic(up.id).lv === 2;
  const fix = ARC_RELICS.find(d => !d.up && d.pool === 'gen' && !G.ownedRelic(d.id)); G.addRelic(fix.id);
  U.shop(G.shopStock(), () => {}, 'trade'); U.tradeGive(fix.id); const a = JSON.stringify(st().trade); U.shop(G.shopStock(), () => {}, 'trade'); out.tradeKeep = !!a && JSON.stringify(U._tradeOffer.map(o => o.id)) === JSON.stringify(JSON.parse(a).offer.map(o => o.id));
  const n = G.relics.length; U.tradePick(0); U.shop(G.shopStock(), () => {}, 'trade'); U.tradeGive(G.relics[0].def.id); out.trade = st().traded && !st().trade && !G.ownedRelic(fix.id) && G.relics.length <= n;
  U.shop(G.shopStock(), () => {}, 'bless'); const g2 = G.p.gold; U.buyBless('swift'); U.shop(G.shopStock(), () => {}, 'bless'); U.buyBless('swift'); out.bless = G.p.gold === g2 - 60;
  return out;
})()`);
for (const [k, n] of [['cash', '紅心商人:換金幣一次'], ['heart', '紅心商人:扣最大生命、不扣金幣'], ['forge', '鐵匠鋪:同一件一次'], ['tradeKeep', '以物易物:離開再進來還是同一組三件'], ['trade', '以物易物:只能換一次'], ['bless', '祝福攤:同一種一次']]) ok(n + '(離開再進來也一樣)', sp && sp[k], JSON.stringify(sp));
ok('沒有 console.error', errs.length === 0, errs.slice(0, 3).join(' | '));
process.exit(report('商店貨架與工坊', lines, []) ? 0 : 1);
