/* ============================================
   遊戲大廳 · 守護獸卡牌收藏(學生端畫面,js/arcade/09-cards.js)
   ────────────────────────────────────────────
   學生模擬裡用示範伺服器(CardDemo)跑:
   1. 遊戲大廳裡有卡牌收藏;開了之後點進去是抽卡頁,看得到卡包、保底、價錢。
   2. 十連抽(3.32.0):劃開封口 → 光束 → 攤牌(蓋著、卡背光是等級)→ 點翻 / 史詩以上特寫 / 全部翻開,可以跳過;總覽十張、有史詩以上、點數扣掉。
   3. 點數不夠時按鈕是灰的,寫「還差 N 點」。
   4. 圖鑑:31 格(30 + 隱藏),沒有的卡是暗的,隱藏卡沒抽到是問號。
   5. 看卡:傳說轉一點點就換成第二型態;按鈕也能切換;Esc 關掉。
   6. 卡牌花掉、老師還沒入帳的點數,商店顯示的可用積分也要扣掉。
   7. 老師端遊戲設定:單抽、十連的價錢存進 arcade.cards。
   8. 三種寬度都沒有水平捲動。
============================================ */
import { loadPlaywright, openApp, prepare, report } from './lib.mjs';

const chromium = await loadPlaywright();
const { page, errors, close } = await openApp(chromium, { width: 1440, height: 1000 });
await prepare(page);

const lines = [];
const ok = (n, c, e) => lines.push((c ? '✓ ' : '✗ ') + n + (e ? ' — ' + e : ''));

await page.evaluate(() => {
  window.__apply(window.__fixture({ students: 4, historyPer: 1, questions: 1 }));
  state.arcade = { enabled: true, price: 100, prices: { cards: 0 }, off: {}, cards: { single: 5, ten: 45 } };
  state.students[0].currentPoints = 120;
  showApp();
  StudentPreview.studentId = state.students[0].id;
  navGoItem('preview', 'preview', '');
});
await page.waitForTimeout(2600);
const frame = () => page.frames().find(f => f !== page.mainFrame());
await page.evaluate(() => StudentPreview.setDevice('desktop'));
await page.waitForTimeout(1200);

const hub = await frame().evaluate(async () => {
  StudentApp.dockOpen = StudentApp.groupOf('arcade');
  StudentApp.setTab('arcade');
  await new Promise(r => setTimeout(r, 600));
  return [...document.querySelectorAll('.arc-game-title')].map(e => e.textContent);
});
ok('遊戲大廳裡有卡牌收藏', hub.includes('守護獸卡牌收藏'), hub.join(' / '));
const maint = await frame().evaluate(() => [...document.querySelectorAll('.arc-game.is-maint .arc-game-title')].map(e => e.textContent));
ok('預設是關著的(老師還沒在功能開關打開 → 維護中)', maint.includes('守護獸卡牌收藏'), maint.join(' / '));
const shelf = await page.evaluate(() => {
  /* 老師端:伺服器網址填了才會上架(測試裡沒有網址,這裡當成填了) */
  Object.defineProperty(ARC_GAMES.find(x => x.id === 'cards'), 'ready', { get: () => true, configurable: true });
  ArcadeShop.syncShelf(state.arcade);
  const before = (state.shopItems.find(i => i.id === 'arcade_game_cards') || {}).active;
  applyFeatureGame('cards', true);
  const after = (state.shopItems.find(i => i.id === 'arcade_game_cards') || {}).active;
  StudentPreview.push();
  return { before: !!before, after: !!after, off: JSON.stringify(state.arcade.off) };
});
ok('關著的時候兌換品不上架,打開才上架', !shelf.before && shelf.after && shelf.off === '{"cards":false}', JSON.stringify(shelf));
await page.waitForTimeout(1500);
await frame().evaluate(async () => {
  StudentApp.dockOpen = StudentApp.groupOf('arcade'); StudentApp.setTab('arcade');
  await new Promise(r => setTimeout(r, 400));
});

const d = await frame().evaluate(async () => {
  ArcHub.open('cards');
  await new Promise(r => setTimeout(r, 400));
  return {
    title: (document.querySelector('.cg-title') || {}).textContent,
    packs: document.querySelectorAll('.cg-pack').length,
    /* 2026-12-25:學生模擬的卡包照 24 包輪流時程(09-cards-schedule.js),跟伺服器同一套 */
    chips: [...document.querySelectorAll('.cg-pack')].map(e => e.textContent.replace(/\s+/g, ' ').trim()),
    want: CardSchedule.open(Date.now()).map(p => ({ code: p.code, name: CARD_PACK_NAMES[p.code][0],
      days: Math.max(0, Math.ceil((p.closesAt - Date.now()) / 864e5)) })),
    pity: document.querySelectorAll('.cg-rates-pop .cg-pity-row').length,
    btns: [...document.querySelectorAll('.cg-draw-btn')].map(b => b.textContent.replace(/\s+/g, ' ').trim()),
    bal: (document.querySelector('.cg-balance strong') || {}).textContent,
    rail: (() => {
      const rail = document.querySelector('.side-rail'), btn = document.getElementById('cgRailBtn');
      if (!rail || !btn) return null;
      const before = getComputedStyle(rail).display;
      btn.click();
      const open = getComputedStyle(rail).display, z = Number(getComputedStyle(rail).zIndex);
      btn.click();
      return { before, open, z, after: getComputedStyle(rail).display };
    })(),
    /* 3.12.2:右上角喇叭鈕,點一下開關聲音,只換那一顆鈕、不重畫展示間 */
    sound: (() => {
      const b = document.getElementById('cgSoundBtn');
      if (!b) return null;
      const app = document.querySelector('.cg-app'), before = b.getAttribute('aria-pressed');
      b.click();
      const nb = document.getElementById('cgSoundBtn'), mid = nb && nb.getAttribute('aria-pressed');
      nb.click();
      const last = document.getElementById('cgSoundBtn');
      const r = last.getBoundingClientRect();
      return { before, mid, after: last.getAttribute('aria-pressed'), sameApp: document.querySelector('.cg-app') === app,
               w: Math.round(r.width), h: Math.round(r.height) };
    })(),
    /* 3.12.0 上線時卡包整包看不見:卡包的 class 跟看卡的彩虹箔(.cg-foil,opacity 0)撞名 */
    pack: (() => { const p = document.querySelector('.cg-pack-wrap .cg-pk'), art = p && p.querySelector('.cg-pk-art.is-on');
      if (!p || !art) return null;
      const r = p.getBoundingClientRect();
      return { op: getComputedStyle(p).opacity, artOp: getComputedStyle(art).opacity, h: Math.round(r.height) }; })()
  };
});
ok('左邊選單平常收起來,左上角的鈕展開在展示間上面(和秘儀地城一樣)', d.rail && d.rail.before === 'none' && d.rail.open === 'flex' && d.rail.z > 45 && d.rail.after === 'none', JSON.stringify(d.rail));
ok('右上角喇叭鈕可以開關聲音,只換那一顆鈕(44px)', d.sound && d.sound.before !== d.sound.mid && d.sound.after === d.sound.before
   && d.sound.sameApp && d.sound.w >= 44 && d.sound.h >= 44, JSON.stringify(d.sound));
ok('中間的卡包看得到(不透明、有高度、正面卡圖亮著)', d.pack && d.pack.op === '1' && d.pack.artOp === '1' && d.pack.h > 150, JSON.stringify(d.pack));
ok('點進去是抽卡頁', d.title === '守護獸卡牌收藏', d.title);
ok('看得到開著的卡包;三條保底收在左下角', d.packs >= 1 && d.packs === d.want.length && d.pity === 3, JSON.stringify(d));
ok('卡包照 24 包輪流時程:代號、名稱、還剩幾天都對', d.chips.length === d.want.length
   && d.want.every((w, i) => d.chips[i].includes(w.code) && d.chips[i].includes(w.name) && d.chips[i].includes(`還剩 ${w.days} 天`)),
   JSON.stringify({ chips: d.chips, want: d.want }));
const sched = await frame().evaluate(() => {
  const tw = s => Date.parse(s + '+08:00'), at = s => CardSchedule.open(tw(s)).map(p => p.code).join(',');
  const jan = CardSchedule.open(tw('2027-01-01T00:00:00'))[0];
  return { dec: at('2026-12-31T23:59:00'), jan: at('2027-01-01T00:00:00'), janClose: jan.closesAt === tw('2027-04-01T00:00:00'),
    feb: at('2027-02-10T00:00:00'), mar: at('2027-03-01T00:00:00'), apr: at('2027-04-01T00:00:00'),
    y2: at('2028-01-05T00:00:00'), again: at('2029-01-05T00:00:00'), names: Object.keys(CARD_PACK_NAMES).length };
});
/* 2027-01-01 使用者:從 2027/1/1 開始,Y1-01 是第一包,照編號每月一包、每包開 3 個月,24 包輪完再從頭 */
ok('時程:1 月生肖瑞獸、2 月煙火龍族、3 月春櫻花精、4 月糖果王國,生肖瑞獸 4/1 下架,兩年後再輪一次',
   sched.dec === '' && sched.jan === 'Y1-01' && sched.janClose && sched.feb === 'Y1-02,Y1-01' && sched.mar === 'Y1-03,Y1-02,Y1-01'
   && sched.apr === 'Y1-04,Y1-03,Y1-02' && sched.y2 === 'Y2-01,Y1-12,Y1-11' && sched.again === 'Y1-01,Y2-12,Y2-11' && sched.names === 24, JSON.stringify(sched));
ok('單抽 5 點、十連 45 點', d.btns[0].includes('5 點') && d.btns[1].includes('45 點'), d.btns.join(' | '));
ok('顯示可用積分', d.bal === '120', d.bal);

const r = await frame().evaluate(async () => {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  document.querySelectorAll('.cg-draw-btn')[1].click();
  await wait(400);
  const show = !!document.querySelector('.cg-layer .cg-show');
  /* 3.32.0:卡包升到中間等玩家劃開封口(不會自己開) */
  const waiting = CardGame.show && CardGame.show.step === 'pack' && !!document.querySelector('.cg-layer .cg-cut-hint');
  await wait(800);
  const stillWaiting = CardGame.show && CardGame.show.step === 'pack';
  /* 手指沿著封口劃過去 */
  const sh = document.querySelector('.cg-layer .cg-show'), pk = document.querySelector('.cg-layer .cg-show-pack').getBoundingClientRect();
  const ev = (t, x) => sh.dispatchEvent(new PointerEvent(t, { bubbles: true, pointerId: 1, clientX: x, clientY: pk.top + pk.height * 0.1 }));
  ev('pointerdown', pk.left + 10);
  for (let k = 1; k <= 6; k++) ev('pointermove', pk.left + 10 + k * pk.width * 0.12);
  const swiped = CardGame.show.step;
  ev('pointerup', pk.right);
  await wait(250);
  const sunk = !!document.querySelector('.cg-layer .cg-show-pack.is-sink');
  /* 撕開、光束跑完之後是攤牌:十張蓋著,卡背有等級的光 */
  for (let i = 0; i < 60 && !(CardGame.show && CardGame.show.step === 'spread'); i++) await wait(250);   // 樣板月份的電影開包約 8 秒,等到攤牌為止
  await wait(300);
  const spread = CardGame.show && CardGame.show.step === 'spread';
  const down = document.querySelectorAll('.cg-layer .cg-res.is-down').length;
  const backImg = document.querySelector('.cg-layer').classList.contains('has-back')
    && getComputedStyle(document.querySelector('.cg-layer .cg-res .cg-back')).backgroundImage.startsWith('url("data:image/png');
  const auraOn = [...document.querySelectorAll('.cg-layer .cg-res.is-down:not(.t-N) .cg-aura')].every(a => +getComputedStyle(a).opacity > 0.3);   // 史詩以上在呼吸,不會一直是 1
  /* 點一張普通/稀有:原地翻開 */
  const lowI = CardGame.show.order.find(i => CardGame.rankOf(CardGame.show.cards[i].tier) < 2);
  document.querySelector(`.cg-layer .cg-res[data-i="${lowI}"]`).click();
  const flipped = document.querySelector(`.cg-layer .cg-res[data-i="${lowI}"]`).classList.contains('is-up') && CardGame.show.step === 'spread';
  /* 點史詩以上:進特寫(剪影 → 亮) */
  const hiI = CardGame.show.order.find(i => CardGame.rankOf(CardGame.show.cards[i].tier) >= 2);
  document.querySelector(`.cg-layer .cg-res[data-i="${hiI}"]`).click();
  const closeUp = CardGame.show.step === 'reveal' && !document.querySelector('.cg-layer .cg-reveal').hidden;
  const first = (document.querySelector('.cg-layer .cg-rv-name') || {}).textContent;
  document.querySelector('.cg-layer .cg-reveal').click();      // 剪影時點 = 馬上亮
  const lit = CardGame.show.lit;
  document.querySelector('.cg-layer .cg-reveal').click();      // 亮著點 = 回到桌上,這張翻好
  const back = CardGame.show.step === 'spread' && document.querySelector(`.cg-layer .cg-res[data-i="${hiI}"]`).classList.contains('is-up');
  document.querySelector('.cg-layer .cg-skip').click();          // 跳過動畫
  await wait(200);
  const n = document.querySelectorAll('.cg-layer .cg-res').length;
  const allUp = document.querySelectorAll('.cg-layer .cg-res.is-up').length;
  const tiers = [...document.querySelectorAll('.cg-layer .cg-res')].map(b => [...b.classList].find(c => c.startsWith('t-')));
  const news = document.querySelectorAll('.cg-layer .cg-new').length;
  const stopped = !CardGame.show.raf && !CardGame.show.fx && !CardGame.show.timers.length;
  const foot = !document.querySelector('.cg-done-foot').hidden && document.querySelector('.cg-spread-foot').hidden;
  document.querySelector('.cg-layer .cg-res').click();           // 點一張拿起來看
  const viewer = !!document.querySelector('.cg-layer .cg-sub .cg-viewer');
  CardGame.closeViewer();
  document.querySelector('.cg-result-foot .btn-accent').click();
  await wait(200);
  return { show, waiting, stillWaiting, swiped, sunk, spread, down, backImg, auraOn, flipped, closeUp, first, lit, back, n, allUp, tiers, news, stopped, foot,
    viewer, layer: !!document.querySelector('.cg-layer'), bal: document.querySelector('.cg-balance strong').textContent };
});
ok('十連抽:卡包升到中間,等玩家劃開封口(不會自己開)', r.show && r.waiting && r.stillWaiting, JSON.stringify(r));
ok('手指沿著封口劃過去就撕開、卡包下沉', r.swiped === 'cut' && r.sunk, JSON.stringify(r));
ok('光束之後攤牌:十張蓋著,卡背亮著等級的光', r.spread && r.down === 10 && r.auraOn, JSON.stringify(r));
ok('蓋著的卡是使用者選定的電路晶片卡背(和看卡翻到背面同一張)', r.backImg, JSON.stringify(r));
ok('點普通/稀有:原地翻開', r.flipped);
ok('點史詩以上:全螢幕特寫,剪影點一下就亮,再點回到桌上', r.closeUp && !!r.first && r.lit && r.back, JSON.stringify(r));
ok('跳過動畫:十張全部翻開變總覽,動畫停掉,按鈕換成再抽一次/收進卡冊', r.n === 10 && r.allUp === 10 && r.stopped && r.foot, JSON.stringify(r));
ok('十連一定有史詩以上', r.tiers.some(t => ['t-SR', 't-SSR', 't-UR', 't-H'].includes(t)), r.tiers.join(','));
ok('第一次抽到的卡標 NEW', r.news >= 1, String(r.news));
ok('總覽點一張可以拿起來看', r.viewer);
ok('收進卡冊後浮層關掉、點數扣 45', !r.layer && r.bal === '75', r.bal);

/* 3.32.0 全部翻開:普通稀有一口氣翻,史詩以上排隊特寫;空白鍵也走得完 */
const all = await frame().evaluate(async () => {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const out = {};
  document.querySelectorAll('.cg-draw-btn')[1].click();
  await wait(300);
  CardGame.keyShow();                                             // 空白鍵 = 劃開
  out.cut = CardGame.show.step;
  /* 等到攤牌(光束約 4 秒;樣板月份的電影開包約 8 秒,保險 14 秒),不要只等固定秒數 */
  for (let k = 0; k < 160 && CardGame.show && CardGame.show.step !== 'spread'; k++) await wait(100);
  out.spread = CardGame.show.step;
  const hi = CardGame.show.cards.filter(c => CardGame.rankOf(c.tier) >= 2).length;
  document.getElementById('cgFlipAll').click();
  await wait(1400);
  out.lowUp = CardGame.show.cards.every((c, i) => CardGame.rankOf(c.tier) >= 2 || CardGame.show.up[i]);
  out.inClose = CardGame.show.step === 'reveal';
  let guard = 0;
  while (CardGame.show && CardGame.show.step === 'reveal' && guard++ < 30) { CardGame.keyShow(); CardGame.keyShow(); await wait(30); }
  out.closeUps = guard;
  await wait(600);
  out.end = CardGame.show && CardGame.show.step;
  out.hi = hi;
  CardGame.closeLayer();
  return out;
});
ok('空白鍵劃開封口;全部翻開:普通稀有先翻完,史詩以上一張一張特寫,看完自動變總覽', all.cut === 'cut' && all.spread === 'spread' && all.lowUp && all.inClose
   && all.closeUps >= all.hi && all.end === 'summary', JSON.stringify(all));

/* 3.19.1 開包演出不能卡住:演到一半點畫面直接攤牌;畫布拿不到(iPad 記憶體不夠時 getContext 會給 null)
   光束跳過、跳過動畫也跳得出去;保險計時 6 秒內一定進攤牌 */
const stuck = await frame().evaluate(async () => {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const out = {};
  const open = async () => { document.querySelectorAll('.cg-draw-btn')[0].click(); await wait(250); document.querySelector('.cg-layer .cg-show').click(); };
  await open();                                                   // 單抽 5 點;點一下 = 劃開
  await wait(900);
  out.before = CardGame.show && CardGame.show.step;
  document.querySelector('.cg-layer .cg-show').click();          // 光束演到一半點畫面
  await wait(400);
  out.tapped = CardGame.show && CardGame.show.step;
  CardGame.closeLayer();
  /* 3.21.1 第一幀的時間可能比 performance.now() 早:光束要照演,不能出錯跳過 */
  const pn = performance.now;
  performance.now = () => pn.call(performance) + 60;
  await open();
  await wait(900);
  out.earlyFrame = CardGame.show && CardGame.show.step;
  performance.now = pn;
  CardGame.closeLayer();
  const gc = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function () { return null; };
  await open();
  await wait(1300);
  out.noCanvas = CardGame.show && CardGame.show.step;
  document.querySelector('.cg-layer .cg-skip').click();          // 沒有畫布也跳得出去
  await wait(100);
  out.skipNoCanvas = CardGame.show && CardGame.show.step === 'summary' && !document.querySelector('.cg-layer .cg-summary').hidden;
  HTMLCanvasElement.prototype.getContext = gc;
  CardGame.closeLayer();
  const raf = window.requestAnimationFrame;
  window.requestAnimationFrame = () => 0;                         // 分頁切走時 rAF 不會跑
  await open();
  await wait(6500);
  out.watchdog = CardGame.show && CardGame.show.step;
  window.requestAnimationFrame = raf;
  CardGame.closeLayer();
  return out;
});
ok('開包演出到一半點畫面:直接攤牌', stuck.before === 'beam' && stuck.tapped === 'spread', JSON.stringify(stuck));
ok('第一幀時間比較早時,光束照樣演(不會直接跳到攤牌)', stuck.earlyFrame === 'beam', JSON.stringify(stuck));
ok('畫布拿不到也不會卡住:直接攤牌、跳過動畫跳得出去', stuck.noCanvas === 'spread' && stuck.skipNoCanvas, JSON.stringify(stuck));
ok('光束停住(rAF 不跑)時,保險計時 6 秒內進攤牌', stuck.watchdog === 'spread', JSON.stringify(stuck));

/* 3.33.1 神話、隱藏:特寫先一片黑、裂開一道光;隱藏卡一開始假裝是神話,亮起來才變成隱藏 */
const myth = await frame().evaluate(async () => {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const pk = CardGame.curPack().code;
  CardGame.showResult({ pack: pk, cards: [{ code: pk + '-001', tier: 'N', isNew: false }, { code: pk + '-X', tier: 'H', isNew: true }, { code: pk + '-030', tier: 'UR', isNew: true }] });
  CardGame.cut(); await wait(100); CardGame.land(); await wait(400);
  const auraSame = getComputedStyle(document.querySelector('.cg-res[data-i="1"] .cg-aura')).backgroundImage === getComputedStyle(document.querySelector('.cg-res[data-i="2"] .cg-aura')).backgroundImage;
  CardGame.tapCard(1);
  const rv = document.querySelector('.cg-layer .cg-reveal');
  const dark = { rift: rv.classList.contains('is-myth') && !!rv.querySelector('.cg-rift'), badge: rv.querySelector('.cg-rv-badge').textContent };
  await wait(1500);
  const lit = { badge: rv.querySelector('.cg-rv-badge').textContent, big: rv.querySelector('.cg-rv-big').textContent, myth: rv.classList.contains('is-myth') };
  CardGame.nextCard();
  CardGame.tapCard(2);
  const urBadge = rv.querySelector('.cg-rv-badge').textContent, urRift = rv.classList.contains('is-myth');
  CardGame.closeLayer();
  return { auraSame, dark, lit, urBadge, urRift };
});
ok('隱藏卡蓋著時和神話一樣;特寫先黑、裂開一道光,寫「神話」,亮起來才變「隱藏」', myth.auraSame && myth.dark.rift && myth.dark.badge === '神話'
   && myth.lit.badge === '隱藏' && myth.lit.big === '隱藏' && !myth.lit.myth && myth.urBadge === '神話' && myth.urRift, JSON.stringify(myth));

/* 3.32.0 畫質三檔:讀 arc-gfx(和地下城同一個設定);低畫質光束沒有速度線、沒有模糊 */
const gfx = await frame().evaluate(async () => {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const out = {};
  for (const t of ['low', 'mid', 'high']) {
    localStorage.setItem('arc-gfx', t);
    const pk = CardGame.curPack().code;           // 不扣點:直接演一次假的結果
    CardGame.showResult({ pack: pk, cards: [{ code: pk + '-001', tier: 'N', isNew: false }] });
    await wait(150);
    out[t] = { cls: document.querySelector('.cg-layer').classList.contains('gfx-' + t), lines: CardGame.show.q.lines, blur: CardGame.show.q.blur };
    CardGame.closeLayer();
    await wait(100);
  }
  localStorage.removeItem('arc-gfx');
  out.app = !!document.querySelector('.cg-app[class*="gfx-"]');
  return out;
});
ok('畫質三檔:低/中/高各自套到開包浮層,低畫質沒有速度線與模糊', gfx.low.cls && gfx.mid.cls && gfx.high.cls && gfx.low.lines === 0 && gfx.low.blur === 0
   && gfx.high.lines > gfx.mid.lines && gfx.app, JSON.stringify(gfx));

const poor = await frame().evaluate(async () => {
  CardDemo.spent = 118;   // 剩 2 點
  await CardGame.load(true);
  return [...document.querySelectorAll('.cg-draw-btn')].map(b => ({ dis: b.disabled, t: b.textContent.replace(/\s+/g, ' ').trim() }));
});
ok('點數不夠:按鈕是灰的,寫還差幾點', poor.every(b => b.dis) && poor[0].t.includes('還差 3 點'), JSON.stringify(poor));

const book = await frame().evaluate(async () => {
  CardDemo.owned = { 'Y1-03-027': 2, 'Y1-03-001': 1 };
  await CardGame.load(true);
  CardGame.bookPack = 'Y1-03';
  CardGame.setView('book');
  await new Promise(r => setTimeout(r, 300));
  return {
    slots: document.querySelectorAll('.cg-book-grid > *').length,
    owned: document.querySelectorAll('.cg-book-grid .cg-slot:not(.is-empty)').length,
    missing: document.querySelectorAll('.cg-book-grid .cg-card.is-missing').length,
    q: !!document.querySelector('.cg-book-grid .cg-card-q'),
    ring: (document.querySelector('.cg-ring') || {}).getAttribute && document.querySelector('.cg-ring').getAttribute('aria-label'),
    count: (document.querySelector('.cg-card-count') || {}).textContent
  };
});
ok('圖鑑 31 格:30 張 + 隱藏卡', book.slots === 31, String(book.slots));
ok('有的卡可以點、沒有的是暗的', book.owned === 2 && book.missing === 29, JSON.stringify(book));
ok('隱藏卡沒抽到是問號', book.q);
ok('收集進度 2 / 30', book.ring === '已收集 2 / 30', book.ring);
ok('重複的卡寫張數', book.count === '×2', book.count);

const v = await frame().evaluate(async () => {
  CardHolo.disabled = true;           // 這裡驗的是沒有 WebGL 時的 CSS 版;光效版在 58
  CardGame.view3d('Y1-03-027');
  await new Promise(r => setTimeout(r, 200));
  const stage = document.getElementById('cgStage'), card = document.getElementById('cgViewCard');
  const rc = stage.getBoundingClientRect();
  const ev = (x, y) => stage.dispatchEvent(new PointerEvent('pointermove', { clientX: rc.left + rc.width * x, clientY: rc.top + rc.height * y, bubbles: true }));
  ev(0.5, 0.5); const flat = card.classList.contains('is-b');
  ev(0.6, 0.5); const tilted = card.classList.contains('is-b');     // 約 6 度
  ev(0.5, 0.5); const back = card.classList.contains('is-b');
  const hint = (document.querySelector('.cg-view-hint') || {}).textContent;
  document.getElementById('cgFormBtn').click();
  const forced = card.classList.contains('is-b');
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
  await new Promise(r => setTimeout(r, 100));
  CardHolo.disabled = false;
  return { flat, tilted, back, forced, hint, gone: !document.querySelector('.cg-layer') };
});
ok('傳說:平放是第一型態,稍微傾斜就換成第二型態', !v.flat && v.tilted && !v.back, JSON.stringify(v));
ok('說明寫出第二型態的名字', /動作後/.test(v.hint || ''), v.hint);
ok('按鈕也能切換(不能用滑鼠的也看得到)', v.forced);
ok('Esc 關掉', v.gone);

const shop = await frame().evaluate(() => {
  CardGame.st.demo = false;
  CardGame.st.cardSeq = Number(StudentApp.student.cardSeq) || 0;
  CardGame.st.unsynced = -30;
  const a = StudentApp.pendingCost('point');
  CardGame.st.cardSeq += 1;          // 老師入帳了:不能再扣一次
  const b = StudentApp.pendingCost('point');
  CardGame.st.demo = true;
  return [a, b];
});
ok('還沒入帳的卡牌花費算進商店的待扣點數', shop[0] === 30, String(shop[0]));
ok('老師入帳之後就不再重複扣', shop[1] === 0, String(shop[1]));

/* 2026-12-25:學生模擬跟老師那一頁借導師的登入,以導師身分拿真的卡名與卡圖(這裡把伺服器換成假的) */
const real = await frame().evaluate(async () => {
  const P = CardDemo.packs()[0].code, calls = [];
  const png = await (await fetch('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==')).blob();
  const orig = window.fetch, origTok = CardApi.teacherToken;
  window.fetch = async (u, o) => {
    const url = String(u);
    if (!CardApi.base() || !url.startsWith(CardApi.base())) return orig(u, o);
    calls.push(url + ' | ' + ((o && o.headers && o.headers.authorization) || ''));
    if (url.includes('/v1/pack/')) {
      const code = url.split('/v1/pack/')[1].split('?')[0], cards = {};
      CardCodes.all().forEach(no => { cards[no] = { tier: CardCodes.tierOf(no), name: no === 'X' ? '真身秘密' : '真名' + no }; });
      return new Response(JSON.stringify({ code, name: '伺服器包名', dual: '覺醒', ver: 3, cards }), { status: 200 });
    }
    if (url.includes('/v1/art/')) return new Response(png, { status: 200, headers: { 'content-type': 'image/png' } });
    return new Response('{}', { status: 404 });
  };
  const reset = () => { CardApi._art.clear(); CardApi.artNow.clear(); CardGame.info = {}; };
  try {
    CardApi.teacherToken = async () => 'TEACHER';
    reset();
    CardDemo.owned = { [P + '-001']: 1, [P + '-027']: 1 };
    await CardGame.load(true);
    CardGame.bookPack = P;
    CardGame.setView('book');
    await new Promise(r => setTimeout(r, 800));
    const grid = document.querySelector('.cg-book-grid');
    const out = {
      P, base: !!CardApi.base(),
      names: [...grid.querySelectorAll('.cg-card-plate strong')].map(e => e.textContent),
      imgs: grid.querySelectorAll('.cg-card-art img').length,
      secretLeak: document.body.textContent.includes('真身秘密'),
      calls: calls.slice()
    };
    /* 拿不到導師登入:退回示範卡 */
    CardApi.teacherToken = async () => null;
    reset();
    await CardGame.load(true);
    CardGame.setView('book');
    await new Promise(r => setTimeout(r, 500));
    out.fallback = [...document.querySelectorAll('.cg-book-grid .cg-card-plate strong')].map(e => e.textContent)[0];
    out.fallbackImgs = document.querySelectorAll('.cg-book-grid .cg-card-art img').length;
    return out;
  } finally {
    window.fetch = orig; CardApi.teacherToken = origTok; reset();
  }
});
ok('學生模擬:用導師身分拿到真的卡名與卡圖', real.base && real.names[0] === '真名001' && real.imgs >= 30, JSON.stringify({ n: real.names.slice(0, 2), imgs: real.imgs }));
ok('學生模擬:要求都帶 as=teacher、班級和導師的憑證', real.calls.length > 0
   && real.calls.every(c => /as=teacher/.test(c) && /classId=/.test(c) && /Bearer TEACHER$/.test(c)), real.calls.slice(0, 2).join(' / '));
ok('學生模擬:隱藏卡和第二型態沒抽到就不拿,名字也是問號', !real.secretLeak
   && !real.calls.some(c => /\/v1\/art\/[^/]+\/(X|\d{3}b)\?/.test(c)), real.calls.filter(c => /\/(X|\d{3}b)\?/.test(c)).join(' / '));
ok('學生模擬:拿不到導師登入就退回示範卡', real.fallback === '示範卡 001' && real.fallbackImgs === 0, `${real.fallback} ${real.fallbackImgs}`);

/* 三種寬度 */
const widths = {};
for (const w of [390, 1024, 1440]) {
  await page.setViewportSize({ width: w, height: 900 });
  await page.evaluate(() => StudentPreview.setDevice && StudentPreview.setDevice('desktop'));
  await page.waitForTimeout(300);
  widths[w] = await frame().evaluate(async () => {
    const res = {};
    for (const v of ['draw', 'book']) {
      CardGame.setView(v);
      await new Promise(r => setTimeout(r, 150));
      res[v] = document.documentElement.scrollWidth - document.documentElement.clientWidth;
    }
    return res;
  });
}
ok('沒有水平捲動(390 / 1024 / 1440)', Object.values(widths).every(x => x.draw <= 1 && x.book <= 1), JSON.stringify(widths));

/* 老師端:抽卡價錢 */
await page.setViewportSize({ width: 1440, height: 1000 });
const set = await page.evaluate(() => {
  let box = document.getElementById('arcadeBoard');
  if (!box) { box = document.createElement('div'); box.id = 'arcadeBoard'; document.body.appendChild(box); }
  renderArcadeSettings();
  const a = document.getElementById('cgSingle'), b = document.getElementById('cgTen');
  if (!a) return null;
  a.value = '6'; b.value = '50';
  applyArcadeSettings();
  return JSON.stringify(state.arcade.cards);
});
ok('老師端遊戲設定:單抽、十連的價錢存進 arcade.cards', set === '{"single":6,"ten":50}', set);

await close();
process.exit(report('卡牌收藏畫面', lines, errors) ? 0 : 1);
