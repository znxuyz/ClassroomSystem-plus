/* 地下城:沒有加速補牌、預知下一張、複製牌的效果(使用者 12/21)
   ────────────────────────────────────────────
   使用者說學生不會看下一張是什麼,牌本來就補得很快,所以把「補牌變快、立刻補牌、
   預知下一張、複製 / 返還牌」的遺物和招式都換掉了。這一套檢查:
     · 牌、組合技、遺物、天賦、守護獸系列加成的說明裡沒有這類效果,也沒有加快補牌的屬性
     · 換上去的新效果真的有作用(命運之輪、愚者創世物語、隱密之輪、無底的布袋、
       愚者的空白牌、紅豆杉、命運碎片)

     node tests/00k-arcade-no-draw.mjs */
import { report } from './lib.mjs';
import { bootArcade } from './arcade-vm.mjs';

const lines = [];
const ok = (n, c, e) => lines.push((c ? '✓ ' : '✗ ') + n + (e ? ' — ' + e : ''));

const { run, loadErr } = bootArcade();
ok('載入沒有錯誤', loadErr.length === 0, loadErr.join('; '));
if (loadErr.length) process.exit(report('地下城:沒有補牌、預知、複製牌', lines, []) ? 0 : 1);

const r = JSON.parse(await run(`(async () => {
  const out = {};
  const bad = /補牌|立刻補|補一張|補 \\d+ 張|補回|預知接下來|預知.*牌|下一張補進|複製|返還.*張|換成新的一手|整手牌換新/;
  const txt = d => typeof d.text === 'function' ? [1, 2, 3].map(lv => d.text(ArcGame.relicLevelData(d, lv))).join(' ') : (d.text || '');
  out.badText = [];
  ARC_RELICS.forEach(d => { if (bad.test(txt(d))) out.badText.push(d.id); });
  ARC_SCHOOLS.forEach(s => { const D = arcDeck(s.id); D.cards.concat(D.combos).forEach(c => { if (bad.test(c.text || '')) out.badText.push(s.id + ':' + c.id); }); });
  Object.keys(PET_SERIES_GAME).forEach(k => { const b = PET_SERIES_GAME[k]; if (bad.test(b.text) || b.mod.Foresight || b.mod.Draw_Delay) out.badText.push('series:' + k); });
  out.smod = Object.keys(ARC_RELIC_SMOD).filter(k => ARC_RELIC_SMOD[k].Draw_Delay);
  out.tree = ARC_TREE.filter(n => n.key === 'Draw_Delay' || (n.mod && (n.mod.Draw_Delay || n.mod.Foresight))).map(n => n.id);
  out.foresight = 'Foresight' in ARC_STATS;

  const G = ArcGame, C = ArcCombat;
  ArcMeta.data = ArcMeta.blank(); ArcMeta.data.schools = ['tarot', 'rune']; ArcMeta._key = { classId: null, uid: 'guest' };
  ArcMeta.save = () => {};
  ArcUI.toast = () => {}; ArcUI.banner = () => {};
  const begin = async school => {
    await G.start(__fake('host'), { stats: ArcMeta.startStats(), school, schools: [school], picked: true, floor: 1, control: 'keyboard',
      onSave: () => {}, onFloorEnd: () => ({ dust: 0, got: [] }) });
    G.enemies.slice().forEach(e => G.removeMesh(e)); G.enemies.length = 0;
    G.W = 40; G.H = 40; G.pillars = [];
    G.enemyAI = () => {}; G.hurt = () => {};
    /* 一隻不會動、打不死的怪,房間才不會清空 */
    const e = G.spawnAt({ x: 0, z: 12 }, 'wisp', { delay: 0 });
    e.spawn = 0; e.hp = e.maxHp = 1e9; e.speed = 0; e.dmg = 0; e.tough = null;
  };
  const roll = (id, kind) => C.tarotRoll(G, { kind: kind || 'single', def: { id } });
  const cast = (...ids) => {
    G.p.x = 0; G.p.z = 0; G.p.dash = null; G.p.moveTarget = null;
    while (G.hand.length < ids.length) G.hand.push({ id: null, t: 9 });
    ids.forEach((id, i) => { G.hand[i] = { id, t: 0 }; });
    G.sel = ids.map((_, i) => i);
    G.phase = 'fight';
    G.cast();
  };
  const step = s => { for (let t = 0; t < s; t += 1 / 30) G.update(1 / 30); };

  await begin('tarot');
  /* 命運之輪:接下來 2 張擲兩次取高,手牌不換 */
  G.hand[3] = { id: 'sun', t: 0 }; G.hand[4] = { id: 'moon', t: 0 };
  cast('wheel');
  out.wheel = { adv: C.tarotAdv, kept: G.hand[3].id === 'sun' && G.hand[4].id === 'moon' };
  roll('tower'); roll('tower');
  out.wheelAfter = C.tarotAdv;
  /* 愚者創世物語:6 秒內都是最多段 */
  G.buff('genesis', 6, {});
  out.genesis = [0, 1, 2, 3, 4, 5].map(() => roll('tower')).map(x => x.n === x.mx);
  out.genesisDelay = G.stat('Draw_Delay');
  G.p.buffs = G.p.buffs.filter(b => b.id !== 'genesis');
  /* 隱密之輪:隱身結束後下一招必定最多段 */
  C.tarotBreak = false;
  cast('hermit', 'wheel'); step(2.3);
  out.hidden = C.tarotBreak;
  /* 愚者的空白牌:每間房第一次大招返還 15 能量 */
  G.addRelic('blankCard');
  G.p.energy = 60; cast('fool', 'magician', 'priestess'); step(0.2);
  out.blank = G.p.energy;
  /* 無底的布袋 I:每用掉 5 張牌 +6 能量 */
  G.addRelic('bottomless');
  G.p.energy = 0;
  ['sun', 'moon', 'star', 'tower', 'death'].forEach(id => { cast(id); step(0.05); });
  out.bag = G.p.energy;
  /* 命運碎片:觸發時這一招傷害 ×2 */
  G.addRelic('fateShard');
  const r0 = G.rand; G.rand = () => 0.01;
  G.emit('preCast');
  out.shard = G.boostK('dmg');
  G.rand = r0;

  await begin('rune');
  const hp0 = G.p.hp; G.p.energy = 0;
  const hand0 = JSON.stringify(G.hand.map(h => h.id).slice(1));
  cast('eihwaz');
  out.eihwaz = { energy: G.p.energy, hp: G.p.hp < hp0, empty: !G.hand[0].id };
  return JSON.stringify(out);
})()`));

ok('牌、組合技、遺物、守護獸系列的說明裡沒有補牌、預知、複製牌', r.badText.length === 0, r.badText.join(', '));
ok('遺物附帶屬性沒有加快補牌', r.smod.length === 0, r.smod.join(', '));
ok('天賦樹沒有補牌延遲的格子', r.tree.length === 0, r.tree.join(', '));
ok('沒有「預知」屬性', !r.foresight);
ok('命運之輪:接下來 2 張擲兩次取高,手牌不換', r.wheel.adv === 2 && r.wheel.kept, JSON.stringify(r.wheel));
ok('命運之輪:擲過兩張就用完', r.wheelAfter === 0, r.wheelAfter);
ok('愚者創世物語:期間每張都最多段', r.genesis.every(Boolean), JSON.stringify(r.genesis));
ok('愚者創世物語:補牌速度不變', r.genesisDelay >= 0.8, r.genesisDelay);
ok('隱密之輪:隱身結束後下一招最多段', r.hidden === true);
ok('愚者的空白牌:第一次大招返還 15 能量', r.blank >= 60 - 50 + 15, r.blank);
ok('無底的布袋:用掉 5 張牌得 6 能量', r.bag >= 6, r.bag);
ok('命運碎片:觸發時傷害 ×2', r.shard === 2, r.shard);
ok('紅豆杉:扣血、得能量、不補牌', r.eihwaz.energy >= 10 && r.eihwaz.hp && r.eihwaz.empty, JSON.stringify(r.eihwaz));

process.exit(report('地下城:沒有補牌、預知、複製牌', lines, []) ? 0 : 1);
