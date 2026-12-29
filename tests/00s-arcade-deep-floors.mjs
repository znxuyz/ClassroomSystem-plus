/* 3.28.0 地下城 41 層以後:沉沒水殿、齒輪鐘樓(使用者 12/23:「照你的步調做」,規劃在
   docs/遊戲設計/秘儀地城-41到100層規劃.md)
   ────────────────────────────────────────────
     · 區號:1~40 層照舊,41 層起是新區,超過最後一區在新區之間循環
     · Boss:45 鯨王、50 沉鐘守門者、53/58 鯨王縮小版、55 大鐘匠、60 萬機守門者
     · 新怪每一種都跑得起來(水母吐泡泡、鐵蟹縮殼、發條兵射擊、砲蛛架砲)
     · Boss 每一招都出得來,守門者第二階段也是;預告 = 判定(浪牆的缺口)
     · 精英限定怪不會以一般怪出現;40 層以前出怪的亂數順序不變
     · 事件、商店:只在該出現的地方出現;紅心商人收最大生命、最少留 40;鐵匠升一階
     · 這一層的事件效果(fmod)跟著存檔走

     node tests/00s-arcade-deep-floors.mjs */
import { report } from './lib.mjs';
import { bootArcade } from './arcade-vm.mjs';

const lines = [];
const ok = (n, c, e) => lines.push((c ? '✓ ' : '✗ ') + n + (e ? ' — ' + e : ''));

const { run, loadErr, errs } = bootArcade();
ok('載入沒有錯誤', loadErr.length === 0, loadErr.join('; '));
if (loadErr.length) process.exit(report('41 層以後', lines, []) ? 0 : 1);

const res = await run(`(async () => {
  const G = ArcGame, out = { err: [] };
  const note = (w, e) => { const k = w + ' :: ' + ((e && e.message) || e) + ((e && e.stack) ? ' @ ' + String(e.stack).split('\\n')[1] : ''); if (!out.err.includes(k)) out.err.push(k); };
  let now = 0;
  const step = (secs, w) => {
    for (let t = 0; t < secs; t += 1 / 30) {
      now += 33; __now = now;
      try { G.update(1 / 30); } catch (e) { note(w + ' / update', e); }
      const due = __timers.filter(x => x.t <= now); __timers = __timers.filter(x => x.t > now);
      due.forEach(x => { try { x.fn(); } catch (e) { note(w + ' / timer', e); } });
    }
  };
  ['shop', 'event'].forEach(k => { ArcUI[k] = (s, go) => go(); });
  ArcUI.camp = go => go();
  ArcUI.relicChoice = (o, done) => done(null);
  ArcMeta.data = ArcMeta.migrate(ArcMeta.blank()); ArcMeta.data.schools = ['rune']; ArcMeta._key = { classId: null, uid: 'guest' };
  ArcMeta.save = () => {};
  const start = async f => {
    ArcMeta.data.tower = { floor: f, save: null, cp: null };
    const opt = { stats: ArcMeta.startStats(), school: 'rune', schools: ['rune'], picked: true, floor: f, control: 'keys',
      onSave: o => {}, onFloorEnd: (r, o) => {} };
    await G.start(__fake('host'), opt);
    step(1.5, f + ' 開場');
  };
  /* 主角站著不動、不會死:專心看怪和 Boss 的招 */
  const tank = () => { G.p.hp = 1e9; G.base.Max_HP = 1e9; };
  try {
    /* 區號與 Boss */
    out.region = [1, 10, 11, 40, 41, 50, 51, 60, 61, 71, 100].map(f => G.region(f));
    out.boss = [43, 45, 48, 50, 53, 55, 58, 60, 41, 33, 35, 40].map(f => G.bossType(f));
    out.mini = [43, 53, 58, 63, 45].map(f => G.bossIsMini(f));

    /* 40 層以前的出怪:跟以前一樣是平均抽、不會有新怪 */
    await start(30);
    const pool30 = Object.keys(ARC_ENEMIES).filter(k => ARC_ENEMY_FROM[k] <= 30 && !ARC_ENEMIES[k].eliteOnly);
    out.pool30 = pool30.join(',');
    out.events30 = G.eventPool().map(e => e.id).join(',');
    out.shop30 = G.maze.rooms.filter(r => r.kind === 'shop').map(r => ArcMaze.shopType(30, r)).join(',');

    /* 41 層:新怪的行為 */
    await start(45);
    out.theme45 = G.theme && G.theme.id;
    out.events45 = G.eventPool().map(e => e.id).join(',');
    G.clearArena(); G.phase = 'fight'; tank();
    const types = ['jelly', 'hermit', 'windup', 'gearspider'];
    const mobs = types.map((t, i) => G.spawnAt({ x: -8 + i * 5, z: -6 }, t, { elite: t === 'hermit' || t === 'gearspider' }));
    const seen = { shell: false, plant: false, bubble: 0, cork: 0, gear: 0, wind: false };
    for (let i = 0; i < 300; i++) {
      step(1 / 15, '新怪');
      mobs.forEach(e => { if (e.shellT > 0) seen.shell = true; if (e.plant) seen.plant = true; if (e.windT > 0) seen.wind = true; });
      G.ebullets.forEach(b => { if (b.kind === 'bubble') seen.bubble++; if (b.kind === 'cork') seen.cork++; if (b.kind === 'gear') seen.gear++; });
      G.ebullets.forEach(b => G.removeMesh(b)); G.ebullets = [];
      G.p.x = 0; G.p.z = 3; tank();
    }
    out.seen = seen;
    out.mobsAlive = mobs.filter(e => G.enemies.includes(e)).length;
    /* 縮殼時受傷 −80% */
    const crab = G.spawnAt({ x: 6, z: 6 }, 'hermit', { elite: true });
    crab.spawn = 0; crab.hp = crab.maxHp = 1e6; crab.tough = null; crab.affix = []; crab.shield = 0; crab.reflCd = 99; crab.resist = []; crab.weak = [];
    crab.shellT = 1; crab.st = {};
    const hp0 = crab.hp; G.damage(crab, 100, { elem: 'fire', noCrit: true });
    const shellLoss = hp0 - crab.hp;
    crab.shellT = 0;
    const hp1 = crab.hp; G.damage(crab, 100, { elem: 'fire', noCrit: true });
    out.shellRatio = shellLoss / Math.max(1, hp1 - crab.hp);

    /* 出一波怪:精英限定怪只會是精英 */
    let eliteOnlyPlain = 0, hermits = 0, jellies = 0;
    for (let k = 0; k < 20; k++) {
      G.clearArena(); G.phase = 'fight';
      G.spawnWave({ n: 18, elite: true, big: true });
      G.enemies.forEach(e => { if (e.def.eliteOnly && !e.elite) eliteOnlyPlain++; if (e.type === 'hermit') hermits++; if (e.type === 'jelly') jellies++; });
    }
    out.wave = { eliteOnlyPlain, hermits, jellies };

    /* Boss:每一層的 Boss 打 30 秒,每一招都出得來;守門者打到一半進第二階段 */
    out.fights = {};
    for (const f of [45, 50, 53, 55, 60]) {
      await start(f);
      G.clearArena(); G.phase = 'fight'; tank();
      G.spawnBoss(G.floorKind(f));
      const e = G.boss;
      const r = { type: e.type, mini: !!e.mini, steps: 0, phase2: false, hurts: 0 };
      const hurt0 = G.hurt; let hurts = 0;
      G.hurt = function () { hurts++; };
      for (let i = 0; i < 30 * 15; i++) {
        step(1 / 15, f + ' Boss');
        if (i === 15 * 15 && e.def.phases === 2) { e.hp = e.maxHp * 0.45; }
        G.enemies.filter(x => x !== e).forEach(x => { x.hp = 0; G.kill(x, true); });
        G.p.x = Math.sin(i / 20) * 8; G.p.z = Math.cos(i / 20) * 6;   // 走來走去
        if (G.enemies.indexOf(e) < 0) break;
      }
      G.hurt = hurt0;
      r.steps = e.step; r.phase2 = e.phase === 2; r.hurts = hurts; r.alive = G.enemies.indexOf(e) >= 0;
      r.aff = arcBossAffinity(f);
      out.fights[f] = r;
    }

    /* 浪牆:站在缺口裡不受傷,站在浪的路上受傷 */
    await start(45);
    G.clearArena(); G.phase = 'fight'; tank();
    const hurtW = G.hurt; let wh = 0; G.hurt = function () { wh++; };
    const fake = { x: 0, z: 0, hp: 1 };
    const keep = G.spawnAt({ x: -20, z: -14 }, 'windup', {}); keep.speed = 0; keep.def = Object.assign({}, keep.def, { ai: 'none' });
    G.p.x = 0; G.p.z = 0;
    G.waveSweep(fake, { alongX: true, sgn: 1, gap: 0, gapW: 4, warn: 0.5, speed: 11, dmg: 10 });
    step(7, '浪牆 缺口');
    out.waveGap = wh;
    wh = 0; G.p.x = 0; G.p.z = 8;
    G.waveSweep(fake, { alongX: true, sgn: 1, gap: 0, gapW: 4, warn: 0.5, speed: 11, dmg: 10 });
    step(7, '浪牆 路上');
    out.waveHit = wh;
    G.hurt = hurtW;

    /* 事件效果跟著存檔走;小水獺會幫忙打 */
    await start(55);
    out.events55 = G.eventPool().map(e => e.id).join(',');
    G.fmod.ally = { kind: 'otter', rooms: 2 };
    G.fmod.extraWave = 1;
    G.fmod.stat = { Move_Speed: 0.75 };
    const sp0 = G.stat('Move_Speed');
    const snap = G.snapshot();
    G.fmod = {};
    G.restore(JSON.parse(JSON.stringify(snap)));
    step(0.5, '讀檔');
    out.fmodKept = !!(G.fmod.ally && G.fmod.ally.rooms === 2 && G.fmod.extraWave === 1 && Math.abs(G.stat('Move_Speed') - sp0) < 1e-9);
    G.clearArena(); G.phase = 'fight'; tank();
    const dummy = G.spawnAt({ x: 3, z: 0 }, 'windup', {});
    dummy.ai = 'none';
    step(0.5, '小水獺出場');
    const dhp = dummy.hp;
    G.p.x = 0; G.p.z = 0;
    for (let i = 0; i < 90; i++) { step(1 / 30, '小水獺'); dummy.x = 3; dummy.z = 0; }
    out.otter = dhp - dummy.hp;

    /* ===== 第二批(3.29.0):61~80 層 ===== */
    await start(65);
    out.theme65 = G.theme && G.theme.id;
    out.events65 = G.eventPool().map(e => e.id).join(',');
    G.clearArena(); G.phase = 'fight'; tank();
    const types2 = ['sporetoad', 'chomper', 'thundercloud', 'galefalcon'];
    const mobs2 = types2.map((t, i) => G.spawnAt({ x: -8 + i * 5, z: -6 }, t, { elite: t === 'chomper' || t === 'galefalcon' }));
    const seen2 = { jump: false, poison: false, under: false, thorn: 0, drops: 0, dive: false, rest: false };
    const drop0 = G.dropCircle; G.dropCircle = function () { seen2.drops++; return drop0.apply(this, arguments); };
    for (let i = 0; i < 360; i++) {
      step(1 / 15, '新怪2');
      mobs2.forEach(e => { if (e.jump) seen2.jump = true; if (e.type === 'chomper' && e.spawn > 0 && e.mesh && !e.mesh.visible) seen2.under = true; if (e.diving) seen2.dive = true; if (e.rest > 0) seen2.rest = true; });
      if ((G.hazards || []).some(z => z.elem === 'poison')) seen2.poison = true;
      G.ebullets.forEach(b => { if (b.kind === 'thorn') seen2.thorn++; });
      G.ebullets.forEach(b => G.removeMesh(b)); G.ebullets = [];
      G.p.x = 0; G.p.z = 3; tank();
    }
    G.dropCircle = drop0;
    out.seen2 = seen2;

    out.fights2 = {};
    for (const f of [65, 70, 73, 75, 80]) {
      await start(f);
      G.clearArena(); G.phase = 'fight'; tank();
      G.spawnBoss(G.floorKind(f));
      const e = G.boss;
      const r2 = { type: e.type, mini: !!e.mini, steps: 0, phase2: false, hurts: 0 };
      const hurt0 = G.hurt; let hurts = 0;
      G.hurt = function () { hurts++; };
      for (let i = 0; i < 30 * 15; i++) {
        step(1 / 15, f + ' Boss');
        if (i === 15 * 15 && e.def.phases === 2) { e.hp = e.maxHp * 0.45; }
        if (i === 20 * 15 && !e.def.phases) { e.hp = e.maxHp * 0.45; }
        G.enemies.filter(x => x !== e).forEach(x => { x.hp = 0; G.kill(x, true); });
        G.p.x = Math.sin(i / 20) * 8; G.p.z = Math.cos(i / 20) * 6;
        if (G.enemies.indexOf(e) < 0) break;
      }
      G.hurt = hurt0;
      r2.steps = e.step; r2.phase2 = e.phase === 2; r2.hurts = hurts;
      r2.aff = arcBossAffinity(f);
      out.fights2[f] = r2;
    }

    /* 毒霧守門者二階的安全圈:站在圈裡不會被毒到 */
    await start(70);
    G.clearArena(); G.phase = 'fight'; tank();
    G.spawnBoss('gate');
    const sw = G.boss; sw.phase = 2; sw.cd = 99; sw.speed = 0; sw.kitOff = true;   // 3.69.0:只看原本那一招(不放 03g 的必殺技)
    const hurtS = G.hurt; let sh = 0; G.hurt = function () { sh++; };
    G.p.x = 0; G.p.z = 0; sw.step = 0;
    G.DEEP_BOSS.sporewarden.call(G, sw, { aTo: 0, S: 1, dmgK: 1, shot: () => {}, ring: () => {}, n: 0 });
    step(4, '安全圈');
    out.safeIn = sh;
    G.clearFoeFx(); sh = 0;
    G.DEEP_BOSS.sporewarden.call(G, sw, { aTo: 0, S: 1, dmgK: 1, shot: () => {}, ring: () => {}, n: 0 });
    step(1.6, '安全圈外'); G.p.x = G.W - 2; G.p.z = 0; step(2, '安全圈外');
    out.safeOut = sh;
    G.hurt = hurtS;

    /* 雷暴祭壇:卡牌打中有機會追加落雷 */
    await start(75);
    out.events75 = G.eventPool().map(e => e.id).join(',');
    G.clearArena(); G.phase = 'fight'; tank();
    const tgt = G.spawnAt({ x: 4, z: 0 }, 'windup', {}); tgt.spawn = 0; tgt.hp = tgt.maxHp = 1e7; tgt.ai = 'none';
    const ev = ArcEvents.find(x => x.id === 'storm');
    ev.choices[0].go(G);
    let zaps = 0; const dmg0 = G.damage;
    G.damage = function (e, a, o) { if (o && o.src === 'relic' && o.elem === 'thunder' && a === 18) zaps++; return dmg0.apply(this, arguments); };
    for (let i = 0; i < 60; i++) { G.damage(tgt, 5, { src: 'card', noCrit: true }); step(1 / 15, '落雷'); }
    G.damage = dmg0;
    out.zaps = zaps;

    /* 以物易物、祝福攤 */
    G.addRelic(ARC_RELICS.find(d => d.pool === 'gen' && !d.up).id);
    const before = G.relics.map(R => R.def.id);
    const realUI = { open: ArcUI.openModal };
    ArcUI.openModal = () => {}; ArcUI._shopGo = () => {};
    ArcUI.tradeShop(); ArcUI.tradeGive(before[0]); const offerN = (ArcUI._tradeOffer || []).length; ArcUI.tradePick(0);
    out.trade = { offerN, gone: !G.relics.some(R => R.def.id === before[0]), n: G.relics.length, n0: before.length };
    G.p.gold = 500;
    const ms0 = G.stat('Move_Speed'), cr0 = G.stat('Crit_Rate'), rs0 = G.stat('Room_Shield');
    ArcUI.blessShop(); ['swift', 'guard', 'keen', 'keen'].forEach(id => ArcUI.buyBless(id));
    out.bless = { ms: +(G.stat('Move_Speed') - ms0).toFixed(3), cr: +(G.stat('Crit_Rate') - cr0).toFixed(3), rs: G.stat('Room_Shield') - rs0, gold: G.p.gold };
    ArcUI.openModal = realUI.open;

    /* ===== 第三批(3.30.0):81~100 層 ===== */
    await start(85);
    out.theme85 = G.theme && G.theme.id;
    out.events85 = G.eventPool().map(e => e.id).join(',');
    G.clearArena(); G.phase = 'fight'; tank();
    const seen3 = { page: 0, seek: false, inkHaz: false, lines: 0 };
    const sl0 = G.strikeLines; G.strikeLines = function () { seen3.lines++; return sl0.apply(this, arguments); };
    const mobs3 = [G.spawnAt({ x: -6, z: -6 }, 'bookmon', {}), G.spawnAt({ x: 6, z: -6 }, 'inkquill', { elite: true }), G.spawnAt({ x: 0, z: -8 }, 'prismling', {})];
    for (let i = 0; i < 300; i++) {
      step(1 / 15, '新怪3');
      G.ebullets.forEach(b => { if (b.kind === 'page') { seen3.page++; if (b.seek > 0) seen3.seek = true; } });
      if ((G.hazards || []).some(z => z.elem === 'dark')) seen3.inkHaz = true;
      G.ebullets.forEach(b => G.removeMesh(b)); G.ebullets = [];
      G.p.x = 0; G.p.z = 3; tank();
    }
    G.strikeLines = sl0;
    out.seen3 = seen3;

    /* 光影雙子:一次兩隻、影之子弱點相反;連線會打人;只打倒一隻 5 秒後復活,兩隻一起打倒就不會 */
    G.clearArena(); G.phase = 'trial'; tank();   // 試煉中:會受傷、但打完不會接下一波
    const tw = G.spawnAt({ x: -3, z: 0 }, 'twins', { elite: true });
    const pair = G.enemies.filter(e => e.type === 'twins');
    const sh2 = pair.find(e => e.shadow);
    out.twins = { n: pair.length, shadowWeak: sh2 && sh2.weak.join(','), lightWeak: tw.weak.join(',') };
    const hurtT = G.hurt; let th = 0; G.hurt = function () { th++; };
    for (let i = 0; i < 120; i++) { step(1 / 30, '雙子連線'); const a = pair[0], b = pair[1]; G.p.x = (a.x + b.x) / 2; G.p.z = (a.z + b.z) / 2; }
    G.hurt = hurtT;
    out.twins.linkHits = th;
    tw.hp = 0; G.kill(tw);
    step(5.6, '雙子復活');
    out.twins.revived = G.enemies.filter(e => e.type === 'twins').length;
    G.enemies.filter(e => e.type === 'twins').forEach(e => { e.hp = 0; G.kill(e); });
    step(6, '雙子一起倒');
    out.twins.after = G.enemies.filter(e => e.type === 'twins').length;
    G.phase = 'fight';

    out.fights3 = {};
    for (const f of [85, 90, 93, 95, 100]) {
      await start(f);
      G.clearArena(); G.phase = 'fight'; tank();
      G.spawnBoss(G.floorKind(f));
      const e = G.boss;
      const r3 = { type: e.type, mini: !!e.mini, steps: 0, maxPhase: 1, hurts: 0, k: [] };
      const hurt0 = G.hurt; let hurts = 0;
      G.hurt = function () { hurts++; };
      /* 3.69.0:第 100 層每一階段開頭都有必殺技 + 破綻,三階段要打久一點 */
      for (let i = 0; i < (e.def.phases === 3 ? 58 : 36) * 15; i++) {
        step(1 / 15, f + ' Boss');
        if (e.def.phases === 2 && i === 15 * 15) e.hp = e.maxHp * 0.45;
        if (e.def.phases === 3 && i === 10 * 15) e.hp = e.maxHp * 0.6;
        if (e.def.phases === 3 && i === 22 * 15) e.hp = e.maxHp * 0.3;
        if (!e.def.phases && i === 20 * 15) e.hp = e.maxHp * 0.45;
        if (e.def.phases === 3 && i % 15 === 0) r3.k.push(e.phase + ':' + e.schoolK);
        r3.maxPhase = Math.max(r3.maxPhase, e.phase);
        G.enemies.filter(x => x !== e).forEach(x => { x.hp = 0; G.kill(x, true); });
        G.p.x = Math.sin(i / 20) * 6; G.p.z = Math.cos(i / 20) * 5;
        if (G.enemies.indexOf(e) < 0) break;
      }
      G.hurt = hurt0;
      r3.steps = e.step; r3.hurts = hurts;
      r3.aff = arcBossAffinity(f);
      if (e.def.phases === 3) { r3.originR = G.originFx && +G.originFx.R.toFixed(1); r3.k = [...new Set(r3.k)].join(' '); }
      else delete r3.k;
      out.fights3[f] = r3;
    }

    /* 試煉之門:打倒兩隻精英 → 選金色以上的遺物;時間到 → 精英消失、沒有獎勵 */
    await start(85);
    G.clearArena(); G.phase = 'explore'; tank();
    let offered = null;
    const rc0 = ArcUI.relicChoice;
    ArcUI.relicChoice = (o, done) => { offered = o; done(o[0] && o[0].id); };
    G.startTrial();
    const tf = G.trial.foes.slice();
    out.trialPhase = G.phase;
    step(1, '試煉');
    tf.forEach(e => { e.hp = 0; G.kill(e); });
    step(0.2, '試煉成功');
    out.trialWin = { offered: offered ? offered.map(o => arcRelicTier(ARC_RELICS.find(d => d.id === o.id), o.lv)).join(',') : null, phase: G.phase, trial: !!G.trial };
    G.startTrial(); offered = null;
    const tf2 = G.trial.foes.slice();
    const k0 = G.run.kills, pk0 = (G.pickups || []).length;
    step(31, '試煉時間到');
    out.trialLose = { offered, phase: G.phase, foes: tf2.filter(e => G.enemies.includes(e)).length, trial: !!G.trial,
      kills: G.run.kills - k0, drops: (G.pickups || []).length - pk0, trials: G.run.trials };
    ArcUI.relicChoice = rc0;

    /* 會說話的書、許願水晶 */
    const bookEv = ArcEvents.find(x => x.id === 'book').prep(G);
    const g0 = G.p.gold;
    const msgs = bookEv.choices.map(c => { const g = G.p.gold; const m = c.go(G); return { m, dg: G.p.gold - g }; });
    out.book = { n: bookEv.choices.length, right: msgs.filter(x => x.dg === 60).length, q: bookEv.text };
    G.addRelic(ARC_RELICS.find(d => d.pool === 'gen' && !d.up && d.rarity === 1).id);
    const before3 = G.relics.map(R => R.def.id);
    const wishEv = ArcEvents.find(x => x.id === 'wish').prep(G);
    out.wish = { n: wishEv.choices.length, msg: wishEv.choices[0].go(G), changed: JSON.stringify(G.relics.map(R => R.def.id)) !== JSON.stringify(before3) };

    /* 紅心商人、鐵匠鋪 */
    const real = window.__realShop;
    out.shopKinds = [];
    for (let s = 0; s < 400; s++) out.shopKinds.push(ArcMaze.shopType(45, { kind: 'shop', seed: s * 7919 }));
    out.shopKinds = [...new Set(out.shopKinds)].sort().join(',');
    out.shopKinds65 = [];
    for (let s = 0; s < 400; s++) out.shopKinds65.push(ArcMaze.shopType(65, { kind: 'shop', seed: s * 7919 }));
    out.shopKinds65 = [...new Set(out.shopKinds65)].sort().join(',');
  } catch (e) { note('41 層以後', e); }
  return out;
})()`);

const r = res || {};
ok('執行沒有例外', !(r.err || []).length, (r.err || []).slice(0, 4).join(' | '));
ok('區號:1~40 層照舊,41~100 層每十層一個新區', JSON.stringify(r.region) === JSON.stringify([0, 0, 1, 3, 4, 4, 5, 5, 6, 7, 9]), JSON.stringify(r.region));
ok('每一層的 Boss 對', JSON.stringify(r.boss) === JSON.stringify(['knight', 'whale', 'knight', 'bellwarden', 'whale', 'clockmaster', 'whale', 'mechwarden', null, 'knight', 'treant', 'warden']), JSON.stringify(r.boss));
ok('53、58 層的鯨王、63 層的大鐘匠是縮小版,43 層的騎士本來就是小 Boss', JSON.stringify(r.mini) === JSON.stringify([false, true, true, true, false]), JSON.stringify(r.mini));
ok('30 層的怪種沒有新怪', r.pool30 === 'wisp,archer,brute,caster,bomber,frostbat,lavaslug', r.pool30);
ok('30 層的事件只有原本 5 個', r.events30 === 'altar,sprite,spring,chest,wheel', r.events30);
ok('30 層的商店都是一般商店', /^(normal,?)+$/.test(r.shop30 || 'normal'), r.shop30);
ok('45 層的地區是沉沒水殿', r.theme45 === 'tide', r.theme45);
ok('45 層的事件:原本 5 個 + 生命契約 + 小水獺 + 試煉之門(沒有沙漏)', r.events45 === 'altar,sprite,spring,chest,wheel,pact,otter,trial', r.events45);
ok('55 層的事件:有沙漏、沒有小水獺', r.events55 === 'altar,sprite,spring,chest,wheel,pact,hourglass,trial', r.events55);
const s = r.seen || {};
ok('泡泡水母會吐泡泡', s.bubble > 0, JSON.stringify(s));
ok('螺殼鐵蟹會縮殼', s.shell);
ok('發條兵會射軟木塞、會停下來上發條', s.cork > 0 && s.wind);
ok('齒輪砲蛛會架砲連射', s.plant && s.gear > 0);
ok('縮殼時傷害只剩兩成', r.shellRatio > 0.15 && r.shellRatio < 0.25, String(r.shellRatio));
const w = r.wave || {};
ok('精英限定怪不會以一般怪出現', w.eliteOnlyPlain === 0, JSON.stringify(w));
ok('45 層的波裡有泡泡水母,精英裡有螺殼鐵蟹', w.jellies > 0 && w.hermits > 0, JSON.stringify(w));
const want = { 45: 'whale', 50: 'bellwarden', 53: 'whale', 55: 'clockmaster', 60: 'mechwarden' };
for (const f of [45, 50, 53, 55, 60]) {
  const x = (r.fights || {})[f] || {};
  ok(`${f} 層 Boss 是 ${want[f]}${x.mini ? '(縮小版)' : ''},30 秒出了 6 招以上`, x.type === want[f] && x.steps >= 6, JSON.stringify(x));
  if (f === 50 || f === 60) ok(`${f} 層守門者會進第二階段`, x.phase2, JSON.stringify(x));
  ok(`${f} 層 Boss 的招打得到走來走去的主角`, x.hurts > 0, JSON.stringify(x));
  ok(`${f} 層 Boss 有流派相性`, x.aff && x.aff.weak && x.aff.resist, JSON.stringify(x.aff));
}
ok('53 層的鯨王是縮小版', ((r.fights || {})[53] || {}).mini);
ok('浪牆:站在缺口裡不會被打到', r.waveGap === 0, String(r.waveGap));
ok('浪牆:站在浪的路上會被打到', r.waveHit === 1, String(r.waveHit));
ok('這一層的事件效果(同伴、多一波、祝福)跟著存檔走', r.fmodKept);
ok('小水獺會丟貝殼打怪', r.otter > 0, String(r.otter));
ok('45 層的商店有一般、紅心、鐵匠三種', r.shopKinds === 'forge,heart,normal', r.shopKinds);
ok('65 層的地區是菇菇毒沼', r.theme65 === 'marsh', r.theme65);
ok('65 層的事件:原本 5 個 + 生命契約 + 蘑菇野餐', r.events65 === 'altar,sprite,spring,chest,wheel,pact,picnic,trial', r.events65);
ok('75 層的事件:原本 5 個 + 生命契約 + 雷暴祭壇', r.events75 === 'altar,sprite,spring,chest,wheel,pact,storm,trial', r.events75);
const s2 = r.seen2 || {};
ok('孢子蟾蜍會跳、落地留毒', s2.jump && s2.poison, JSON.stringify(s2));
ok('紫藤食人花會鑽地、冒出來吐荊棘', s2.under && s2.thorn > 0, JSON.stringify(s2));
ok('雷雲寶寶會叫落雷', s2.drops > 0, JSON.stringify(s2));
ok('疾風隼會俯衝、衝完會停下來喘氣', s2.dive && s2.rest, JSON.stringify(s2));
const want2 = { 65: 'mushqueen', 70: 'sporewarden', 73: 'mushqueen', 75: 'drumbeast', 80: 'skywarden' };
for (const f of [65, 70, 73, 75, 80]) {
  const x = (r.fights2 || {})[f] || {};
  ok(`${f} 層 Boss 是 ${want2[f]}${x.mini ? '(縮小版)' : ''},30 秒出了 6 招以上`, x.type === want2[f] && x.steps >= 6, JSON.stringify(x));
  if (f === 70 || f === 80) ok(`${f} 層守門者會進第二階段`, x.phase2, JSON.stringify(x));
  ok(`${f} 層 Boss 的招打得到走來走去的主角`, x.hurts > 0, JSON.stringify(x));
  ok(`${f} 層 Boss 有流派相性`, x.aff && x.aff.weak && x.aff.resist, JSON.stringify(x.aff));
}
ok('73 層的菇菇女王是縮小版', ((r.fights2 || {})[73] || {}).mini);
ok('毒霧全場時,站在安全圈裡不會被毒到', r.safeIn === 0, String(r.safeIn));
ok('毒霧全場時,站在安全圈外會被毒到', r.safeOut > 0, String(r.safeOut));
ok('雷暴祭壇:卡牌打中有時追加 18 點落雷', r.zaps > 3 && r.zaps < 25, String(r.zaps));
const tr = r.trade || {};
ok('以物易物:交出的遺物不見了,換到一件新的', tr.offerN > 0 && tr.gone && tr.n === tr.n0, JSON.stringify(tr));
const bl = r.bless || {};
ok('祝福攤:移速 +0.75、爆擊 +8%(只能買一次)、每間房護盾 +30,共花 220 金幣', bl.ms === 0.75 && bl.cr === 0.08 && bl.rs === 30 && bl.gold === 280, JSON.stringify(bl));
ok('45 層的商店只有一般、紅心、鐵匠;65 層多了以物易物和祝福攤', r.shopKinds65 === 'bless,forge,heart,normal,trade', r.shopKinds65);
ok('85 層的地區是星界書庫', r.theme85 === 'archive', r.theme85);
ok('85 層的事件:原本 5 個 + 生命契約 + 試煉之門 + 會說話的書', r.events85 === 'altar,sprite,spring,chest,wheel,pact,trial,book', r.events85);
const s3 = r.seen3 || {};
ok('飛書怪會射轉彎追人的紙片', s3.page > 0 && s3.seek, JSON.stringify(s3));
ok('墨水羽筆偶會留墨跡、畫「×」', s3.inkHaz && s3.lines > 0, JSON.stringify(s3));
const tw = r.twins || {};
ok('光影雙子一次兩隻,影之子弱點跟光之子相反', tw.n === 2 && tw.shadowWeak === 'holy' && tw.lightWeak === 'dark', JSON.stringify(tw));
ok('光影雙子中間的光線會打人', tw.linkHits > 0, JSON.stringify(tw));
ok('只打倒一隻,5 秒後會復活;兩隻一起打倒就不會', tw.revived === 2 && tw.after === 0, JSON.stringify(tw));
const want3 = { 85: 'owlsage', 90: 'starwarden', 93: 'owlsage', 95: 'prismdragon', 100: 'chaostrue' };
for (const f of [85, 90, 93, 95, 100]) {
  const x = (r.fights3 || {})[f] || {};
  ok(`${f} 層 Boss 是 ${want3[f]}${x.mini ? '(縮小版)' : ''},36 秒出了 6 招以上`, x.type === want3[f] && x.steps >= 6, JSON.stringify(x));
  if (f === 90) ok('90 層守門者會進第二階段', x.maxPhase === 2, JSON.stringify(x));
  ok(`${f} 層 Boss 的招打得到走來走去的主角`, x.hurts > 0, JSON.stringify(x));
  ok(`${f} 層 Boss 有流派相性`, x.aff && x.aff.weak, JSON.stringify(x.aff));
}
const c100 = (r.fights3 || {})[100] || {};
ok('第 100 層:三個階段都打得到', c100.maxPhase === 3, JSON.stringify(c100));
ok('第 100 層:相性輪換(3.72.0)—— 盧恩第一階段開場被抗 0.85、第二階段開場被怕 1.3、第三階段開場被抗', /^1:0\.85/.test(c100.k) && /2:1\.3/.test(c100.k) && /3:0\.85/.test(c100.k), c100.k);
ok('第 100 層第三階段:光牆往內縮到半徑 8 附近', c100.originR >= 8 && c100.originR < 12, String(c100.originR));
ok('93 層的星辰鴞賢者是縮小版', ((r.fights3 || {})[93] || {}).mini);
ok('試煉之門:開始後是試煉中(門關著)', r.trialPhase === 'trial', r.trialPhase);
const tw2 = r.trialWin || {};
ok('試煉之門:兩隻精英都倒 → 選金色以上的遺物,回到探索', tw2.offered && tw2.offered.split(',').every(t => +t >= 3) && tw2.phase === 'explore' && !tw2.trial, JSON.stringify(tw2));
const tl = r.trialLose || {};
ok('試煉之門:30 秒到了精英消失、沒有獎勵,回到探索', !tl.offered && tl.phase === 'explore' && tl.foes === 0 && !tl.trial, JSON.stringify(tl));
ok('試煉之門:時間到消失的精英不算擊敗、不掉金幣與愛心;成功一次記在 run.trials(3.42.0)', tl.kills === 0 && tl.drops <= 0 && tl.trials === 1, JSON.stringify(tl));
const bk = r.book || {};
ok('會說話的書:三個答案,只有一個對,答對 +60 金幣', bk.n === 3 && bk.right === 1, JSON.stringify(bk));
const ws = r.wish || {};
ok('許願水晶:獻上遺物換一件新的,也可以只拿能量', ws.n >= 2 && ws.changed, JSON.stringify(ws));
ok('沒有 console.error', errs.length === 0, errs.slice(0, 3).join(' | '));

process.exit(report('41 層以後的新內容', lines, []) ? 0 : 1);
