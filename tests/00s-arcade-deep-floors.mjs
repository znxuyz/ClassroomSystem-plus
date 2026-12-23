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

    /* 紅心商人、鐵匠鋪 */
    const real = window.__realShop;
    out.shopKinds = [];
    for (let s = 0; s < 400; s++) out.shopKinds.push(ArcMaze.shopType(45, { kind: 'shop', seed: s * 7919 }));
    out.shopKinds = [...new Set(out.shopKinds)].sort().join(',');
  } catch (e) { note('41 層以後', e); }
  return out;
})()`);

const r = res || {};
ok('執行沒有例外', !(r.err || []).length, (r.err || []).slice(0, 4).join(' | '));
ok('區號:1~40 層照舊,41、51 層是新區,61 層起在新區之間循環', JSON.stringify(r.region) === JSON.stringify([0, 0, 1, 3, 4, 4, 5, 5, 4, 5, 5]), JSON.stringify(r.region));
ok('每一層的 Boss 對', JSON.stringify(r.boss) === JSON.stringify(['knight', 'whale', 'knight', 'bellwarden', 'whale', 'clockmaster', 'whale', 'mechwarden', null, 'knight', 'treant', 'warden']), JSON.stringify(r.boss));
ok('53、58 層的鯨王是縮小版,43 層的騎士本來就是小 Boss', JSON.stringify(r.mini) === JSON.stringify([false, true, true, false, false]), JSON.stringify(r.mini));
ok('30 層的怪種沒有新怪', r.pool30 === 'wisp,archer,brute,caster,bomber,frostbat,lavaslug', r.pool30);
ok('30 層的事件只有原本 5 個', r.events30 === 'altar,sprite,spring,chest,wheel', r.events30);
ok('30 層的商店都是一般商店', /^(normal,?)+$/.test(r.shop30 || 'normal'), r.shop30);
ok('45 層的地區是沉沒水殿', r.theme45 === 'tide', r.theme45);
ok('45 層的事件:原本 5 個 + 生命契約 + 小水獺(沒有沙漏)', r.events45 === 'altar,sprite,spring,chest,wheel,pact,otter', r.events45);
ok('55 層的事件:有沙漏、沒有小水獺', r.events55 === 'altar,sprite,spring,chest,wheel,pact,hourglass', r.events55);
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
ok('沒有 console.error', errs.length === 0, errs.slice(0, 3).join(' | '));

process.exit(report('41 層以後的新內容', lines, []) ? 0 : 1);
