/* 3.18.3(使用者 12/22):
   「遺物效果觸發畫面上不太明顯」→ 遺物飄名字那一次,主角腳下多一圈遺物光環(ArcVfx.relicBurst),
     名字改成有底色的小牌子、停久一點,而且不受傷害數字 40 個的上限(以前怪多時會被丟掉)。
   「手機模式技能說明不見了」→ 手機平板模式選牌時招式名稱下面一行說明,按住一張牌跳出完整說明。
   不開瀏覽器,用 tests/arcade-vm.mjs。

     node tests/00n-arcade-relic-tip.mjs */
import { report } from './lib.mjs';
import { bootArcade } from './arcade-vm.mjs';
import { readFileSync } from 'node:fs';

const lines = [];
const ok = (n, c, e) => lines.push((c ? '✓ ' : '✗ ') + n + (e ? ' — ' + e : ''));

const { run, loadErr } = bootArcade();
ok('載入沒有錯誤', loadErr.length === 0, loadErr.join('; '));
if (loadErr.length) process.exit(report('遺物光環與手機看牌說明', lines, []) ? 0 : 1);

const r = JSON.parse(await run(`(async () => {
  const G = ArcGame, out = { err: [] };
  const note = (w, e) => out.err.push(w + ' :: ' + ((e && e.message) || e));
  ArcMeta.data = ArcMeta.blank(); ArcMeta.data.schools = ['iching']; ArcMeta._key = { classId: null, uid: 'guest' };
  ArcMeta.save = () => {};
  await G.start(__fake('host'), { stats: ArcMeta.startStats(), school: 'iching', schools: ['iching'], picked: true, floor: 1, control: 'touch',
    onSave: () => {}, onFloorEnd: () => ({ dust: 0, got: [] }) });
  G.enemies.slice().forEach(e => G.removeMesh(e)); G.enemies.length = 0;
  G.phase = 'explore'; G.paused = false;
  ArcUI.toast = () => {}; ArcUI.banner = () => {};

  /* ---- 遺物光環 ---- */
  try {
    const n0 = ArcVfx.items.length;
    ArcVfx.relicBurst(3); ArcVfx.relicBurst(4); ArcVfx.relicSpark(2);
    out.burstItems = ArcVfx.items.length - n0;
  } catch (e) { note('relicBurst', e); }

  try {
    const calls = [];
    const rb = ArcVfx.relicBurst, rs = ArcVfx.relicSpark;
    ArcVfx.relicBurst = t => calls.push('burst' + t);
    ArcVfx.relicSpark = t => calls.push('spark' + t);
    if (!ArcUI.root) ArcUI.root = __fake('arcRoot');
    G.addRelic('kunPillar');
    ArcUI._relicHtml = null; ArcUI.refresh();
    ArcUI._relicPing = {}; ArcUI._relicTextAt = 0;
    /* 傷害數字已經滿 40 個:遺物名字照樣要出來 */
    ArcUI.nums = Array.from({ length: 45 }, () => ({ el: __fake('n'), x: 0, z: 0, t: 0 }));
    const nBefore = ArcUI.nums.length;
    G.time += 10; G.relicFired('kunPillar');
    out.capBypass = ArcUI.nums.length - nBefore;
    const last = ArcUI.nums[ArcUI.nums.length - 1];
    out.callLife = last && last.life;
    out.first = calls.slice(); calls.length = 0;
    G.time += 0.6; G.relicFired('kunPillar');
    out.second = calls.slice(); calls.length = 0;
    G.time += 0.6; G.relicFired('kunPillar', true);
    out.quiet = calls.slice(); calls.length = 0;
    G.time += 5; G.relicFired('kunPillar');
    out.third = calls.slice();
    ArcVfx.relicBurst = rb; ArcVfx.relicSpark = rs;
    ArcUI.nums = [];
  } catch (e) { note('relicPing', e); }

  /* ---- 遺物打出來的東西(3.18.3 第二次:使用者說的是遺物額外發射的子彈不明顯) ---- */
  try {
    G.relics.length = 0;
    G.addRelic('thorHammer');
    const R = G.relics.find(x => x.def.id === 'thorHammer');
    const b0 = G.bullets.length, i0 = ArcVfx.items.length;
    G.emit('onCast', { aim: 0, def: { dmg: 20 } });
    const bs = G.bullets.slice(b0);
    out.relicShots = bs.length;
    out.relicTier = bs.length ? bs[0].relicTier : null;
    out.relicTierWant = arcRelicTier(R.def, R.lv);
    out.relicSize = bs.length ? bs[0].size : null;
    out.relicKids = bs.length ? bs[0].mesh.children.length : null;
    out.relicItems = ArcVfx.items.length - i0;
    /* 一般卡牌子彈不帶遺物樣式 */
    const cb = G.shoot({ ang: 0, dmg: 5 });
    out.cardTier = cb.relicTier || 0;
    out.nowAfter = G._relicNow == null;
    /* 遺物排進 later 的延遲子彈也認得出來(迴音之笛) */
    G.relics.length = 0;
    G.addRelic('echoFlute');
    G.emit('onCast', { aim: 0, def: { dmg: 20 } });
    const L = G.later.filter(l => l.relic && l.relic.def.id === 'echoFlute');
    out.laterTagged = L.length;
    const b1 = G.bullets.length;
    L.forEach(l => { l.t = 0; });
    G.update && G.update(1 / 60);
    out.laterShotTier = (G.bullets.slice(b1).find(b => b.src === 'relic') || {}).relicTier || 0;
    /* 遺物地形多一圈環 */
    const i1 = ArcVfx.items.length;
    G._relicNow = R; G._inRelic = true; G.zone({ x: 0, z: 0, r: 1.5, life: 2 }); G._relicNow = null; G._inRelic = false;
    const due0 = __timers.slice(); __timers.length = 0; due0.forEach(x => x.fn());
    G.later.slice().forEach(l => { if (l.t <= 0.01) { try { l.fn(); } catch (e) {} } });
    out.zoneItems = ArcVfx.items.length - i1;
    G.relics.length = 0;
  } catch (e) { note('relicShot', e); }

  /* ---- 手機平板:看牌說明 ---- */
  try {
    const els = {};
    ArcUI.$ = id => els[id] || (els[id] = __fake(id));
    const card = { getBoundingClientRect: () => ({ left: 500, top: 600, width: 60, height: 80, right: 560, bottom: 680 }) };
    ArcUI.root = Object.assign(__fake('arcRoot'), {});
    ArcUI.root.querySelector = q => (/arcHand/.test(q) ? card : null);
    ArcUI.root.getBoundingClientRect = () => ({ left: 0, top: 0, width: 1280, height: 720, right: 1280, bottom: 720 });
    G.sel = [];
    ArcUI.refreshHand();
    const h0 = G.hand[0];
    /* 點一下:選起來 */
    __timers.length = 0;
    ArcUI.tapCard({ preventDefault() {}, stopPropagation() {}, pointerId: 1, clientX: 530, clientY: 640 }, 0);
    out.tapSel = G.sel.slice();
    /* 招式名稱下面有說明 */
    out.recipe = String(els.arcRecipe.innerHTML || '');
    out.cardText = G.card(h0.id).text;
    /* 按住不放 0.42 秒:說明跳出來,選取還原 */
    const due = __timers.slice(); __timers.length = 0;
    due.forEach(x => x.fn());
    out.holdSel = G.sel.slice();
    out.tipHidden = els.arcCardTip.hidden;
    out.tip = String(els.arcCardTip.innerHTML || '');
    ArcUI.hideTip();
    out.tipHidden2 = els.arcCardTip.hidden;
    /* 視窗打開時收起來 */
    els.arcCardTip.hidden = false;
    ArcUI.touchIdle(true);
    out.tipModal = els.arcCardTip.hidden;
    ArcUI.touchIdle(false);
  } catch (e) { note('tip', e); }
  return JSON.stringify(out);
})()`));

ok('沒有錯誤', r.err.length === 0, r.err.join('; '));
ok('遺物光環畫得出來(稀有度 3、幻彩、小光點)', r.burstItems > 3, 'items +' + r.burstItems);
ok('傷害數字滿 40 個時遺物名字照樣出來', r.capBypass === 1, String(r.capBypass));
ok('遺物名字停久一點(1.6 秒)', r.callLife === 1.6, String(r.callLife));
ok('飄名字那一次:腳下光環(依稀有度)', /^\["burst[1-4]"\]$/.test(JSON.stringify(r.first)), JSON.stringify(r.first));
ok('3 秒內再發動:只冒小光點', /^\["spark[1-4]"\]$/.test(JSON.stringify(r.second)), JSON.stringify(r.second));
ok('一直在加成的被動(quiet):沒有特效', r.quiet.length === 0, JSON.stringify(r.quiet));
ok('過了 3 秒:光環再一次', /^\["burst[1-4]"\]$/.test(JSON.stringify(r.third)), JSON.stringify(r.third));
ok('遺物子彈認得出是哪一件、什麼稀有度', r.relicShots > 0 && r.relicTier === r.relicTierWant, r.relicShots + ' 顆,稀有度 ' + r.relicTier);
ok('遺物子彈至少 0.85 大、多了光暈和 ✦', r.relicSize >= 0.85 && r.relicKids >= 4, 'size ' + r.relicSize + ' 子物件 ' + r.relicKids);
ok('遺物子彈有光帶拖尾等特效', r.relicItems >= r.relicShots, 'items +' + r.relicItems);
ok('一般卡牌子彈不套遺物樣式', r.cardTier === 0);
ok('遺物做完事記號清掉', r.nowAfter === true);
ok('遺物排進 later 的延遲子彈也套遺物樣式', r.laterTagged > 0 && r.laterShotTier > 0, r.laterTagged + ' / ' + r.laterShotTier);
ok('遺物地形邊上多一圈環', r.zoneItems > 0, 'items +' + r.zoneItems);
ok('手機點一下牌就選起來', JSON.stringify(r.tapSel) === '[0]', JSON.stringify(r.tapSel));
ok('手機選牌時招式名稱下面有說明', r.recipe.includes('arc-recipe-text') && r.recipe.includes(r.cardText.slice(0, 6)), r.recipe.slice(0, 80));
ok('按住牌:跳出完整說明', r.tipHidden === false && r.tip.includes(r.cardText.slice(0, 10)), r.tip.slice(0, 80));
ok('按住只是看,不算選', JSON.stringify(r.holdSel) === '[]', JSON.stringify(r.holdSel));
ok('放開就收', r.tipHidden2 === true);
ok('視窗打開時收起來', r.tipModal === true);

const css = readFileSync(new URL('../css/arcade.css', import.meta.url), 'utf8');
ok('手機平板模式不再藏招式說明', !/\.arc-root\.is-touch \.arc-recipe-text[^{]*\{\s*display:\s*none/.test(css) && /\.arc-root\.is-touch \.arc-recipe-text \{\s*display: block/.test(css));
ok('看牌說明不擋點擊(pointer-events: none)', /\.arc-cardtip:not\(\[hidden\]\) \{[^}]*pointer-events: none/.test(css));

process.exit(report('遺物光環與手機看牌說明', lines, []) ? 0 : 1);
