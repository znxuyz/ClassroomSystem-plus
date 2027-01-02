/* 干支連擊判定(3.95.0):組合技用素材接相生,和選牌時的接續提示(不開瀏覽器)
   ────────────────────────────────────────────
     · 90 例(18 個組合 × 上一招 5 種五行)真的放一次招比對。下面的表是期望值:上一招 木 火 土 金 水、連擊 10 段時,
       放完變幾段、記成什麼五行。旁邊有 guardian-art 時另外跟任務資料的原檔對一次(原檔不放進這個公開倉庫)
     · 素材順序、多張都命中、超時、起手、五行歸元、相剋玉環、三段大招各只算一次
     · 選牌預覽和真的出牌結果一樣,而且不改任何狀態
     node tests/77-ganzhi-link.mjs */
import { readFileSync, existsSync } from 'node:fs';
import { report } from './lib.mjs';
import { bootArcade } from './arcade-vm.mjs';

const W = ['wood', 'fire', 'earth', 'metal', 'water'], ZH = '木火土金水';
const WANT = {
  gzHeEarth: '5土 11土 10土 5土 11木',
  gzHeMetal: '5金 5金 11金 10金 11木',
  gzHeWater: '11火 5水 11金 11水 10水',
  gzHeWood: '11火 5木 5木 11水 11木',
  gzHeFire: '11火 11土 5火 11水 5火',
  gzRatOx: '5土 11土 10土 11水 5土',
  gzTigerPig: '10木 5木 5木 11水 11木',
  gzRabbitDog: '11火 11土 5火 5火 11木',
  gzDragonRooster: '5金 11土 11金 10金 5金',
  gzSnakeMonkey: '11火 5水 11金 11水 10水',
  gzHorseGoat: '11火 11土 5火 5火 5火',
  gzSanWater: '5水 11土 11金 11水 10水',
  gzSanWood: '10木 11土 5木 11水 11木',
  gzSanFire: '11火 11土 5火 5火 11木',
  gzSanMetal: '11火 11土 11金 10金 5金',
  gzQiHeaven: '5金 11土 11金 10金 11木',
  gzQiEarth: '11火 10火 5火 5火 11木',
  gzQiHuman: '5水 5水 11金 11水 10水',
};
const table = Object.entries(WANT).flatMap(([combo, v]) => v.split(' ').map((x, i) =>
  ({ combo, previous: W[i], before: 10, after: parseInt(x, 10), last: W[ZH.indexOf(x.slice(-1))] })));
const cases = JSON.stringify(table);
const lines = [];
const ok = (n, c, e) => lines.push((c ? '✓ ' : '✗ ') + n + (!c && e ? ' — ' + e : ''));
const { run, loadErr, errs } = bootArcade();
ok('載入沒有錯誤', loadErr.length === 0, loadErr.join('; '));
const src = new URL('../../guardian-art/originals/arcade/forge-v1/combo-tests.json', import.meta.url);
if (existsSync(src)) {
  const raw = JSON.parse(readFileSync(src, 'utf8')), pick = x => [x.combo, x.previous, x.before, x.after, x.last].join();
  ok('期望值和任務資料原檔一致', JSON.stringify(raw.map(pick)) === JSON.stringify(table.map(pick)));
}

const R = JSON.parse(await run(`(async () => {
  const G = ArcGame, CASES = ${cases}, out = { bad: [], err: [] };
  ArcUI.relicChoice = (o, d) => { ArcUI.closeModal(); d(null); };
  ArcMeta.data = ArcMeta.migrate(ArcMeta.blank()); ArcMeta.save = () => {};
  await G.start(__fake('host'), { stats: ArcMeta.startStats(), school: 'ganzhi', schools: ['ganzhi'], picked: true, floor: 3, control: 'keys', onSave() {}, onFloorEnd: () => ({ dust: 0, got: [] }) });
  const D = ARC_DECKS.ganzhi, combo = id => D.combos.find(c => c.id === id), card = id => D.cards.find(c => c.id === id);
  G.phase = 'explore'; G.room = { kind: 'start', links: {}, id: 0 };
  const set = (last, chain, until) => { G._gzLast = last; G._gzChain = chain; G._gzUntil = until == null ? G.time + 3 : until; G._gzKeep = false; G.p.energy = 200; };
  const clean = () => { G.later.length = 0; G.zones.slice().forEach(z => G.removeMesh(z)); G.zones.length = 0; G.bullets.slice().forEach(z => G.removeMesh(z)); G.bullets.length = 0; G.p.buffs = []; G.p.dash = null; G.boost = null; };
  /* 從真的手牌選牌 → 預覽 → 出牌 */
  const play = ids => {
    ArcUI._modal = null; G.phase = 'explore'; clean();
    G.hand = ids.map(id => ({ id, t: 0 })); G.sel = ids.map((x, i) => i);
    const rc = G.recipe(); if (!rc.ok) { out.err.push(ids.join('+') + ' ' + rc.why); return null; }
    const snap = () => JSON.stringify([G._gzLast, G._gzChain, G._gzUntil, G._gzKeep, G.p.energy, G.relics.map(R => R.st), G.run.flow]);
    const s0 = snap(), pv = gzPreview(G, rc); ArcUI.gzHintHtml(); ArcUI.gzFits();
    const pure = snap() === s0, f0 = G.run.flow, t0 = G.time;
    let ctx = null; const em = G.emit; G.emit = function (h, a) { if (h === 'onCast') ctx = a; return em.apply(this, arguments); };
    try { G.cast(); } catch (e) { out.err.push(ids.join('+') + ' :: ' + (e.stack || e)); } finally { G.emit = em; }
    return { pv, pure, chain: G._gzChain, last: G._gzLast, flow: G.run.flow - f0, win: G._gzUntil - t0, ctx };
  };
  let n = 0, rev = 0, pure = true, same = true, once = true, el = true;
  for (const c of CASES) for (const r of [0, 1]) {
    const ids = r ? combo(c.combo).cards.slice().reverse() : combo(c.combo).cards;
    set(c.previous, c.before);
    const x = play(ids); if (!x) continue;
    if (x.chain === c.after && x.last === c.last) r ? rev++ : n++; else out.bad.push(c.combo + '/' + c.previous + (r ? '(倒著選)' : '') + ' → ' + x.chain + ' ' + x.last + ',要 ' + c.after + ' ' + c.last);
    if (!x.pure) pure = false;
    if (x.pv.chain !== x.chain || x.pv.last !== x.last || x.pv.flow !== !!x.ctx.flow) same = false;
    if (x.flow !== (c.after > c.before ? 1 : 0)) once = false;
    if (x.ctx.wx !== combo(c.combo).el) el = false;
  }
  Object.assign(out, { n, rev, total: CASES.length, pure, same, once, el });
  /* 使用者舉的兩個:木之後 丙辛合、戊癸合 都加一,下一步是土 */
  out.wood = ['gzHeWater', 'gzHeFire'].map(id => { set('wood', 4); const x = play(combo(id).cards); return x.chain + ARC_WUXING_NEXT[x.last]; }).join();
  /* 超時:連擊歸零、起手 */
  set('wood', 9, G.time - 0.1); { const x = play(['bing', 'xin']); out.late = [x.chain, x.last, x.flow, x.pv.kind].join(); }
  set(null, 0, null); { const x = play(['bing', 'xin']); out.start = [x.chain, x.last, x.flow, x.pv.kind].join(); }
  /* 五行歸元:留下的一半段數,下一招接什麼都不掉 */
  set(null, 5); G._gzKeep = true; { const x = play(['ding', 'ren']); out.kept = [x.chain, x.last, x.pv.kind].join(); }
  /* 單張:四庫土萬用照舊;放進組合技就照土算,不是萬用(金之後 龍+雞:土金都不是水 → 同金屬,不變;火之後才接得上) */
  set('water', 6); { const x = play(['dragon']); out.wild = [x.chain, x.last, x.flow].join(); }
  set('wood', 6); { const x = play(['dragon', 'rooster']); out.noWild = [x.chain, x.last, x.flow].join(); }
  /* 單張規則沒變:接錯掉一半、同屬不變 3 秒、接上 4 秒 */
  set('wood', 7); { const x = play(['geng']); out.single = [x.chain, x.last].join(); }
  set('wood', 7); { const x = play(['jia']); out.sameWin = [x.chain, x.win.toFixed(1)].join(); }
  set('wood', 7); { const x = play(['bing']); out.flowWin = [x.chain, x.win.toFixed(1)].join(); }
  /* 相剋玉環:接錯但相剋 → 保住;8 秒內第二次不行;素材接得上相生就不算相剋(也不用掉玉環、不追加 18 點) */
  G.addRelic('gzKeRing'); const ring = G.ownedRelic('gzKeRing');
  const dummy = G.spawnAt({ x: 2, z: 0 }, 'wisp', { delay: 0 }); dummy.spawn = 0; dummy.hp = dummy.maxHp = 1e6;
  let ke = 0; const dm = G.damage; G.damage = function (e, v, o) { if (o && o.src === 'relic' && v === 18) ke++; return dm.apply(this, arguments); };
  set('wood', 8); { const x = play(['geng']); out.ke1 = [x.chain, x.pv.kind, ke].join(); }
  set('wood', 8); { const x = play(['geng']); out.ke2 = [x.chain, x.pv.kind].join(); }
  ring.st.saveAt = null; ke = 0;
  set('wood', 8); { const x = play(['snake', 'rooster', 'ox']); out.ke3 = [x.chain, x.last, x.flow, ring.st.saveAt == null, ke].join(); }   // 三合金局:金剋木,但巳火接得上木
  G.damage = dm;
  /* 提示 */
  ArcUI._modal = null; set('wood', 4); G.hand = [{ id: 'bing', t: 0 }, { id: 'xin', t: 0 }, { id: 'rat', t: 0 }]; G.sel = [0];
  out.fits = [...ArcUI.gzFits()].join(); G.sel = [0, 1]; out.hint = ArcUI.gzHintHtml().replace(/<[^>]+>/g, '|').replace(/\\|+/g, '|');
  return JSON.stringify(out);
})()`));

ok(`任務資料 90 例都對(${R.n}/${R.total})`, R.n === 90, R.bad.slice(0, 6).join('; '));
ok(`倒著選牌結果一樣(${R.rev}/${R.total})`, R.rev === 90, R.bad.slice(0, 6).join('; '));
ok('出牌沒有例外', R.err.length === 0, R.err.slice(0, 3).join('; '));
ok('選牌預覽和真的出牌一樣', R.same); ok('預覽不改任何狀態(冷卻、連擊、遺物)', R.pure);
ok('素材兩張都接得上也只算一次相生', R.once); ok('技能自己的五行沒變', R.el);
ok('木之後:丙辛合、戊癸合都 +1,下一步是土', R.wood === '5earth,5earth', R.wood);
ok('超時:歸零重新起手', R.late === '0,water,0,start', R.late); ok('第一招不算相生', R.start === '0,water,0,start', R.start);
ok('五行歸元照舊', R.kept === '5,wood,kept', R.kept);
ok('單張四庫土照舊萬用', R.wild === '7,water,1', R.wild); ok('四庫土在組合技裡不是萬用', R.noWild === '3,metal,0', R.noWild);
ok('單張接錯掉一半', R.single === '3,metal', R.single); ok('單張同五行:不變、3 秒', R.sameWin === '7,3.0', R.sameWin); ok('單張接上:+1、4 秒', R.flowWin === '8,4.0', R.flowWin);
ok('相剋玉環保住連擊並追加 18 點', R.ke1 === '8,save,1', R.ke1); ok('玉環 8 秒一次', R.ke2 === '4,break', R.ke2);
ok('三段大招靠素材相生:只 +1,不同時算相剋', R.ke3 === '9,fire,1,true,0', R.ke3);
ok('手牌提示:丙之後選得到辛(接得上)', R.fits === '1', R.fits); ok('說明列寫出相生、段數、下一招', /相生.*木.*生.*火.*連擊 4 → 5.*下一招接.*土/.test(R.hint), R.hint);
process.exit(report('干支:組合技的相生接續', lines, errs) ? 0 : 1);
