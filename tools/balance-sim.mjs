/* ============================================================
   秘儀地城 · 六派平衡模擬(3.67.0,使用者 12/29 大型改版第五階段「自動化測試與品質驗收」)
   ────────────────────────────────────────────────────────────
   在 Node 裡開真的地下城引擎(tests/arcade-vm.mjs,和 00b 冒煙測試同一套假瀏覽器),
   讓機器人用「一樣的亂數種子、一樣的資源」打同一場戰鬥,比較六派。不改任何遊戲數值。

   一場戰鬥 = 一個情境 { 流派, 樓層, 構築, 操作, 對手, 種子 }:
     構築 tier:none 無遺物 / basic 基礎(3 件)/ built 一般成型(8 件,偏好本派)/
               full 完整天賦 + 覺醒 + 8 件 / max 極限(full + 只拿金、幻彩)
     操作 skill:novice 新手(1 秒出一張、很少組合、不會躲)/ normal 一般(0.6 秒、多半組合、躲子彈)/
               skilled 熟練(0.4 秒、組合與大招都用、躲子彈也躲預告圈線扇形)
     對手 enc:boss 這一層的 Boss / group 群怪 2 波 / elite 精英 1 隻 / single 木樁(只量單體輸出)
   量到的數字:擊殺秒數、DPS、最高一秒爆發、承受傷害、倒下次數(機器人不會真的死,倒下就記一次補滿)、
   被動觸發次數、被動傷害佔比、遺物傷害佔比、能量取得、大招次數、各 dmgKey 的傷害(08c-stats 同一套 key)。

   用法:
     node tools/balance-sim.mjs --floors 5,10,15 --tiers built --skills normal --enc boss --seeds 3
     node tools/balance-sim.mjs --preset quick|boss100|full   (預設的組合,見 PRESETS)
     --schools rune,tarot   只跑幾派(預設六派);--jobs 4 平行(預設 CPU 數);--out 檔名.json
     --neutral              把 Boss 的流派相性全部當 1(量流派本身強弱,不看這層怕誰)
     --fuse 0 | 1           每一派都帶同樣的六件(自己這一派三個合成配方的素材);0 = 不合成、1 = 三組都合成(3.95.0)
   結果:每個情境一行 JSON(--out 會存成陣列);最後印六派彙總表。
   機器人不是學生,數字只拿來「互相比較」,不是學生真的會打出來的秒數(見 docs/遊戲設計/秘儀地城-平衡報告.md)。
   ============================================================ */
import { bootArcade } from '../tests/arcade-vm.mjs';
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import os from 'node:os';

const SCHOOLS = ['rune', 'tarot', 'iching', 'astro', 'ganzhi', 'alchemy'];
const BOSS_FLOORS = [];
for (let f = 1; f <= 100; f++) if ([0, 3, 5, 8].includes(f % 10)) BOSS_FLOORS.push(f);
export const PRESETS = {
  quick:   { floors: [5, 25, 55, 85, 100], tiers: ['built'], skills: ['normal'], enc: ['boss'], seeds: 2 },
  boss100: { floors: BOSS_FLOORS, tiers: ['built'], skills: ['normal'], enc: ['boss'], seeds: 2 },
  /* 六派比較的基準:每 20 層挑一層大 Boss 或守門者 + 第 100 層,三個種子 */
  bench:   { floors: [5, 25, 45, 65, 85, 100], tiers: ['built'], skills: ['normal'], enc: ['boss'], seeds: 3 },
  full:    { floors: [3, 10, 20, 35, 50, 65, 80, 95, 100], tiers: ['none', 'basic', 'built', 'full', 'max'], skills: ['novice', 'normal', 'skilled'],
             enc: ['boss', 'group', 'elite', 'single'], seeds: 2 }
};

function parseArgs(argv) {
  const a = {};
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (k.startsWith('--')) { const v = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : '1'; a[k.slice(2)] = v; }
  }
  return a;
}
const list = (v, d) => v == null ? d : String(v).split(',').map(s => s.trim()).filter(Boolean);

/* ── 在假瀏覽器裡跑的那一半:一次開好引擎,之後一場一場打 ── */
const VM_CODE = String.raw`
(() => {
  const G = ArcGame;
  /* 亂數一律可重現:Math.random 換成種子版(特效、小怪 AI 也用得到) */
  let mseed = 1;
  Math.random = () => { mseed = (mseed + 0x6D2B79F5) | 0; let t = mseed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  ArcUI.toast = () => {}; ArcUI.banner = () => {}; ArcUI.dmgNum = () => {};
  const keep = ['relicChoice', 'shop', 'event', 'camp'];
  keep.forEach(k => { if (ArcUI[k]) ArcUI[k] = (...a) => { const go = a[a.length - 1]; try { ArcUI.closeModal(); } catch (_) {} if (typeof go === 'function') go(); }; });
  ArcMeta._key = { classId: null, uid: 'guest' }; ArcMeta.save = () => {};

  /* 預告圈、線、扇形記下來給機器人躲(只讀,不改判定) */
  const danger = [];
  const wrapMark = (name, mk) => { const o = G[name]; G[name] = function () { const r = o.apply(this, arguments); try { danger.push(Object.assign(mk.apply(null, arguments), { until: G.time + (arguments[arguments.length - 1] || 1) + 0.15 })); } catch (_) {} return r; }; };
  wrapMark('ringMark', (x, z, r) => ({ k: 'c', x, z, r }));
  wrapMark('lineMark', (x, z, ang, len, w) => ({ k: 'l', x, z, ang, len, w }));
  if (G.fanMark) wrapMark('fanMark', (x, z, ang, r, wide) => ({ k: 'f', x, z, ang, r, wide }));

  /* 傷害、承受、倒下 */
  let M = null;
  const dmg0 = G.damage;
  G.damage = function (e, amt, o) {
    const hp0 = e && e.hp, en0 = G.p ? G.p.energy : 0;
    const v = dmg0.apply(this, arguments);
    if (M && e && typeof v === 'number' && v > 0 && hp0 > 0) {
      const info = { src: (o && o.src) || 'card', card: o && o.card };
      let key = '?';
      try { key = ArcStats.MECH[info.src] ? 'm:' + info.src : info.src === 'relic' ? 'r:' + (G._statRid || '?') : (() => {
        const cx = G.liveCast ? G.liveCast() : null;
        if (cx && cx.def) return ({ single: 'c:', combo: 'k:', ult: 'u:' }[cx.kind] || 'c:') + cx.def.id;
        return info.card ? 'c:' + info.card : 'c:?'; })(); } catch (_) {}
      const real = Math.min(v, hp0);
      const de = G.p ? G.p.energy - en0 : 0;
      if (de > 0) M.enBy[key] = (M.enBy[key] || 0) + de;
      M.dmg += real; M.by[key] = (M.by[key] || 0) + real;
      const sec = Math.floor(G.time - M.t0);
      M.sec[sec] = (M.sec[sec] || 0) + real;
      if (e.boss) { M.bossDmg += real; M.bossBy[key] = (M.bossBy[key] || 0) + real; }
    }
    return v;
  };
  const hurt0 = G.hurt;
  G.hurt = function () {
    const p = G.p, a = p ? p.hp + (p.shield || 0) : 0;
    const r = hurt0.apply(this, arguments);
    if (M && p) M.taken += Math.max(0, a - (p.hp + (p.shield || 0)));
    return r;
  };
  G.die = function () { if (M) { M.falls++; G.p.hp = G.stat('Max_HP'); G.p.iframe = 1.5; } };
  const en0 = G.addEnergy;

  /* 機器人 */
  const SKILL = { novice: { cd: 1.0, combo: 0.25, ult: 0.3, dodge: 0, keep: 2.5, smart: 0 },
                  normal: { cd: 0.6, combo: 0.75, ult: 1, dodge: 1, keep: 6, smart: 0.7 },
                  skilled: { cd: 0.4, combo: 1, ult: 1, dodge: 2, keep: 6.5, smart: 1 } };
  /* 出哪一手:單牌 1 分、組合 2、大招 3;一般與熟練的機器人會照遊戲給的提示走流派機制
     (天干地支照「下一個該出的五行」、煉金術身上有層數才引爆),新手亂出 */
  function flowOk(c, kind) {
    if (G.opt.school !== 'ganzhi') return 0;
    const cat = kind === 'combo' ? c.el : c.cat;
    const alive = G._gzUntil != null && G.time <= G._gzUntil;
    if (kind !== 'combo' && ['dragon', 'dog', 'ox', 'goat'].includes(c.id)) return 1;
    if (!alive || !G._gzLast) return 0.5;
    return ARC_WUXING_NEXT[G._gzLast] === cat ? 1 : cat === G._gzLast ? 0.4 : -1;
  }
  function stacked() {
    const e = G.boss && G.boss.hp > 0 ? G.boss : G.enemies.find(x => x.hp > 0);
    if (!e || !e.dot) return 0;
    return Object.values(e.dot).reduce((a, d) => a + ((d && d.n) || 0), 0);
  }
  function pickCast(sk) {
    const H = G.hand.map((h, i) => [h.id, i]).filter(x => x[0]);
    if (!H.length) return null;
    const D = arcDeck(G.opt.school);
    const card = id => D.cards.find(c => c.id === id);
    const smart = Math.random() < sk.smart;
    /* 看得到 Boss 的弱點屬性(血條下面有寫):會玩的人挑打得到弱點的牌 */
    const tgt = G.boss && G.boss.hp > 0 ? G.boss : null;
    const weakOf = id => { const c = card(id); const el = c && (ARC_ELEM_SWAP && ARC_ELEM_SWAP[id] || c.elem); return tgt && el && (tgt.weak || []).includes(el) ? 1 : 0; };
    const cands = H.map(([id, i]) => ({ pick: [i], v: 1 + (smart ? flowOk(card(id) || {}, 'single') * 2 + weakOf(id) * 0.8 : 0) + Math.random() * 0.3 }));
    if (Math.random() < sk.combo) {
      for (let a = 0; a < H.length; a++) for (let b = a + 1; b < H.length; b++) for (let c = b + 1; c <= H.length; c++) {
        const ids = c < H.length ? [H[a][0], H[b][0], H[c][0]] : [H[a][0], H[b][0]];
        const cb = arcFindCombo(G.opt.school, ids);
        if (!cb) continue;
        if (cb.ult && (G.p.energy < G.ultCost() || Math.random() > sk.ult)) continue;
        let v = cb.ult ? 3.2 : 2;
        if (smart) {
          v += ids.some(id => weakOf(id)) ? 0.6 : 0;
          v += flowOk(cb, 'combo') * 2;
          if (G.opt.school === 'alchemy' && !cb.ult && stacked() < 6) v -= 1.2;
        }
        cands.push({ pick: c < H.length ? [H[a][1], H[b][1], H[c][1]] : [H[a][1], H[b][1]], v: v + Math.random() * 0.3 });
      }
    }
    cands.sort((x, y) => y.v - x.v);
    return cands[0].pick;
  }
  function inDanger(x, z, r) {
    let d = 0;
    const now = G.time;
    for (let i = danger.length - 1; i >= 0; i--) {
      const m = danger[i];
      if (m.until < now) { danger.splice(i, 1); continue; }
      if (m.k === 'c') { if (Math.hypot(x - m.x, z - m.z) < m.r + r + 0.2) d += 3; }
      else if (m.k === 'l') {
        const px = x - m.x, pz = z - m.z, along = px * Math.sin(m.ang) + pz * Math.cos(m.ang), across = Math.abs(px * Math.cos(m.ang) - pz * Math.sin(m.ang));
        if (along > -r && along < m.len + r && across < m.w / 2 + r + 0.2) d += 3;
      } else if (m.k === 'f') {
        const px = x - m.x, pz = z - m.z, dd = Math.hypot(px, pz);
        if (dd < m.r + r) { let da = Math.atan2(px, pz) - m.ang; da = Math.atan2(Math.sin(da), Math.cos(da)); if (Math.abs(da) < m.wide / 2 + 0.25) d += 3; }
      }
    }
    for (const b of G.ebullets) {
      for (const tt of [0, 0.2, 0.4]) { if (Math.hypot(x - (b.x + b.vx * tt), z - (b.z + b.vz * tt)) < (b.r || 0.22) + r + 0.25) { d += 1.5 - tt * 2; break; } }
    }
    (G.hazards || []).forEach(h => { if (Math.hypot(x - h.x, z - h.z) < h.r + r) d += 1; });
    return d;
  }
  function moveBot(sk, dt) {
    const p = G.p;
    if (!p || p.dash) return;
    const sp = G.stat('Move_Speed') * (p.slow && p.slow.t > 0 ? 1 - p.slow.p : 1);
    const foes = G.enemies.filter(e => e.hp > 0 && !(e.spawn > 0));
    const tgt = G.boss && G.boss.hp > 0 ? G.boss : foes[0];
    const cands = [[0, 0]];
    for (let i = 0; i < 8; i++) cands.push([Math.sin(i / 8 * Math.PI * 2), Math.cos(i / 8 * Math.PI * 2)]);
    let bestC = cands[0], bestV = Infinity;
    for (const [dx, dz] of cands) {
      const nx = p.x + dx * sp * 0.35, nz = p.z + dz * sp * 0.35;
      if (Math.abs(nx) > G.W - 1 || Math.abs(nz) > G.H - 1 || G.blocked(nx, nz, p.r)) continue;
      let v = 0;
      if (sk.dodge >= 1) v += inDanger(nx, nz, p.r) * (sk.dodge >= 2 ? 3 : 1.2);
      if (tgt) {
        const dd = Math.hypot(nx - tgt.x, nz - tgt.z);
        v += Math.abs(dd - Math.min(sk.keep, G.__reach)) * 0.35;
      }
      foes.forEach(e => { const dd = Math.hypot(nx - e.x, nz - e.z); if (dd < e.r + 1.2 && sk.dodge >= 1) v += 1; });
      if (sk.dodge === 0 && !(dx === 0 && dz === 0)) v += 0.05;
      v += Math.random() * 0.05;
      if (v < bestV) { bestV = v; bestC = [dx, dz]; }
    }
    if (bestC[0] || bestC[1]) G.moveCircle(p, bestC[0] * sp * dt, bestC[1] * sp * dt);
  }

  /* 這一派的招大概打多遠(施法範圍表的中位數):機器人站在打得到的距離 */
  function reachOf(school) {
    const D = arcDeck(school), L = [];
    D.cards.concat(D.combos).forEach(c => {
      const sh = (typeof ARC_CAST_SHAPES !== 'undefined' && ARC_CAST_SHAPES[c.fx]) || [];
      let r = 0;
      sh.forEach(x => { const k = x[0]; r = Math.max(r, k === 'c' ? x[2] + x[3] : k === 'l' ? x[4] : k === 's' ? x[4] : k === 'k' ? x[1] : k === 'n' ? x[1] : k === 'o' ? x[1] + x[2] : k === 'a' ? 20 : 0); });
      if (r > 0) L.push(r);
    });
    L.sort((a, b) => a - b);
    return L.length ? L[Math.floor(L.length / 2)] : 5;
  }
  const ALL_TIERS = ['none', 'basic', 'built', 'full', 'max'];
  function metaFor(floor, tier) {
    ArcMeta.data = ArcMeta.blank();
    ArcMeta.data.schools = ARC_SCHOOLS.map(s => s.id);
    if (tier === 'full' || tier === 'max') {
      const cleared = Math.max(0, floor - 1);
      ArcMeta.data.cleared = cleared;
      ArcMeta.data.tal = {};
      ARC_TREE.forEach(n => { if ((n.gate || 0) <= cleared) ArcMeta.data.tal[n.id] = n.max || 1; });
      ArcMeta.data.awaken = ARC_AWAKEN_GATE.filter(g => g <= cleared).length;
    }
  }
  function giveRelics(tier, school) {
    const n = { none: 0, basic: 3, built: 8, full: 8, max: 8 }[tier] || 0;
    for (let i = 0; i < n; i++) {
      const offer = G.relicOffer(3, null, tier === 'max' ? { minTier: 3 } : null);
      if (!offer.length) break;
      const tierOf = c => arcRelicTier(ARC_RELICS.find(d => d.id === c.id), c.lv);
      offer.sort((a, b) => {
        const da = ARC_RELICS.find(d => d.id === a.id), db = ARC_RELICS.find(d => d.id === b.id);
        const sa = tierOf(a) + (tier !== 'basic' && da.pool === school ? 1.5 : 0), sb = tierOf(b) + (tier !== 'basic' && db.pool === school ? 1.5 : 0);
        return sb - sa;
      });
      G.addRelic(offer[0].id);
    }
  }

  globalThis.__simFight = async function (cfg) {
    const sk = SKILL[cfg.skill] || SKILL.normal;
    G.__reach = Math.max(2.6, reachOf(cfg.school) * 0.8);
    metaFor(cfg.floor, cfg.tier);
    mseed = cfg.seed * 7919 + cfg.floor * 31 + 1;
    danger.length = 0;
    let ended = null;
    await G.start(__fake('host'), { stats: ArcMeta.startStats(), school: cfg.school, schools: ArcMeta.data.schools, picked: true, floor: cfg.floor,
      control: 'keys', onSave: () => {}, onFloorEnd: r => { ended = r; return { dust: 0, got: [] }; } });
    G._seed = (cfg.seed * 104729 + cfg.floor) | 1;
    G.enemies.slice().forEach(e => { try { G.removeMesh(e); } catch (_) {} }); G.enemies.length = 0;
    /* relic-audit.mjs:只帶這一件遺物(relicLv 次 = 升到幾級) */
    if (cfg.relic) { for (let i = 0; i < (cfg.relicLv || 1); i++) G.addRelic(cfg.relic); }
    else if (cfg.fuse != null) {
      const L = ARC_FUSIONS.filter(d => d.pool === cfg.school);
      L.forEach(d => d.of.forEach(x => G.addRelic(x)));
      if (cfg.fuse) L.forEach(d => { G.p.gold += 60; const r = G.forgeFuse(d.id); if (!r.ok) throw new Error('合成失敗 ' + d.id + ' ' + r.why); });
    }
    else giveRelics(cfg.tier, cfg.school);
    const kind = G.floorKind(cfg.floor);
    if (cfg.enc === 'boss') {
      if (kind === 'normal') return { skip: 'no boss on floor' };
      G.room = { id: 'sim', kind: 'boss', links: {}, d: 10 };
      G.startWave(10);
    } else if (cfg.enc === 'group') {
      const n = Math.min(18, Math.round(3 + 0.35 * cfg.floor + 0.45 * 6));
      G.room = { id: 'sim', kind: 'fight', links: {}, cnt: [n, n + 1], d: 6 };
      G.startWave(6);
    } else if (cfg.enc === 'elite') {
      G.room = { id: 'sim', kind: 'fight', links: {}, cnt: [1], d: 6, elite: true };
      G.startWave(6);
      G.spawnWave = function () { const e = G.spawnAt(G.edgeSpot(), 'brute', { elite: true, delay: 0.3 }); return e; };
    } else {
      G.room = { id: 'sim', kind: 'fight', links: {}, cnt: [1], d: 6 };
      G.startWave(6);
      G.spawnWave = function () {
        const e = G.spawnAt({ x: G.p.x, z: G.p.z + 6 }, 'brute', { delay: 0 });
        /* 木樁:生命很多,但最大生命照一般精英(打百分比、斬殺的效果才不會算爆);不動、不打人 */
        e.maxHp = e.hp = Math.round(2000 * G.scale(cfg.floor).hp); e.speed = 0; e.dmg = 0; e.cd = 1e9; e.bullet = null; e.dummy = true; e.boss = true;
        return e;
      };
    }
    M = { gzMax: 0, gzSum: 0, gzN: 0, heatSum: 0, heatN: 0, dmg: 0, bossDmg: 0, bossBy: {}, enBy: {}, taken: 0, falls: 0, by: {}, sec: {}, t0: G.time, casts: 0, combos: 0, ults: 0, energy: 0, killT: 0, started: false };
    const cap = cfg.enc === 'boss' ? 240 : cfg.enc === 'single' ? 30 : 150;
    let castCd = 0.5, eLast = G.p.energy, tStart = null;
    const dt = 1 / 30;
    for (let f = 0; f < cap * 30 + 200; f++) {
      __now += 33;
      try { G.update(dt); } catch (err) { M.err = M.err || String(err && err.message); }
      const due = __timers.filter(x => x.t <= __now); __timers = __timers.filter(x => x.t > __now); due.forEach(x => { try { x.fn(); } catch (_) {} });
      if (G.phase === 'fight' && tStart == null) { tStart = G.time; M.t0 = G.time; }
      if (G.p && G.p.energy > eLast) M.energy += G.p.energy - eLast;
      if (G.p) eLast = G.p.energy;
      if (cfg.enc === 'single') G.enemies.forEach(e => { if (e.dummy && e.hp < e.maxHp * 0.5) e.hp = e.maxHp; });
      /* --neutral:把 Boss 的流派相性全部當成 1,量流派本身的強弱(不看這一層怕誰) */
      if (cfg.neutral) G.enemies.forEach(e => { e.schoolK = 1; });
      if (G.phase === 'fight') {
        if (G.opt.school === 'ganzhi') { const c = G._gzUntil != null && G.time <= G._gzUntil ? (G._gzChain || 0) : 0; M.gzMax = Math.max(M.gzMax, c); M.gzSum += c; M.gzN++; }
        if (G.opt.school === 'astro') { M.heatSum += ArcCombat.heat || 0; M.heatN++; }
        { const na = G.enemies.filter(e => !e.boss && e.spawn <= 0).length; M.addSum = (M.addSum || 0) + na; M.addN = (M.addN || 0) + 1; M.addMax = Math.max(M.addMax || 0, na); }
        moveBot(sk, dt);
        if ((castCd -= dt) <= 0) {
          castCd = sk.cd * (0.85 + Math.random() * 0.3);
          const pick = pickCast(sk);
          if (pick) {
            G.sel = pick;
            const isUlt = pick.length > 1 && (() => { const cb = arcFindCombo(G.opt.school, pick.map(i => G.hand[i].id)); return cb && cb.ult; })();
            try { G.cast(); M.casts++; if (pick.length > 1) M.combos++; if (isUlt) M.ults++; } catch (err) { M.err = M.err || 'cast ' + err.message; }
          }
        }
        if (cfg.enc === 'single' && tStart != null && G.time - tStart >= cap) break;
      }
      if (tStart != null && (G.phase === 'clear' || G.phase === 'reward' || G.phase === 'done' || ended)) { M.killT = G.time - tStart; break; }
      if (tStart != null && G.time - tStart > cap) { M.killT = 0; M.timeout = true; break; }
    }
    const T = tStart == null ? 0 : (M.killT || (G.time - tStart));
    const secs = Object.values(M.sec);
    const mech = Object.keys(M.by).filter(k => k.startsWith('m:')).reduce((a, k) => a + M.by[k], 0);
    const relic = Object.keys(M.by).filter(k => k.startsWith('r:')).reduce((a, k) => a + M.by[k], 0);
    const R = G.run || {};
    const boss = G.bossType ? G.bossType(cfg.floor) : null;
    const top = Object.entries(M.by).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, v]) => [k, Math.round(v)]);
    return Object.assign({}, cfg, { boss: cfg.enc === 'boss' ? boss : null, t: +T.toFixed(2), timeout: !!M.timeout, dps: T ? Math.round(M.dmg / T) : 0, bossDps: T ? Math.round(M.bossDmg / T) : 0,
      enTop: Object.entries(M.enBy).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => [k, Math.round(v)]),
      bossTop: Object.entries(M.bossBy).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([k, v]) => [k, Math.round(v)]),
      burst: Math.round(secs.length ? Math.max(...secs) : 0), taken: Math.round(M.taken), takenPerMin: T ? Math.round(M.taken / T * 60) : 0,
      falls: M.falls, maxHp: Math.round(G.stat('Max_HP')), casts: M.casts, combos: M.combos, ults: M.ults, energy: Math.round(M.energy),
      mechPct: M.dmg ? +(mech / M.dmg).toFixed(3) : 0, relicPct: M.dmg ? +(relic / M.dmg).toFixed(3) : 0,
      triggers: { breaks: R.breaks || 0, supers: R.supers || 0, dets: R.dets || 0, hexFull: R.hexFull || 0, stars: R.stars || 0, fates: R.fates || 0, flow: R.flow || 0, stones: R.stones || 0 },
      gz: M.gzN ? { max: M.gzMax, avg: +(M.gzSum / M.gzN).toFixed(1) } : null, heat: M.heatN ? +(M.heatSum / M.heatN).toFixed(0) : null,
      adds: M.addN ? { avg: +(M.addSum / M.addN).toFixed(1), max: M.addMax } : null,
      relics: (G.relics || []).map(r => r.def.id + (r.lv ? '@' + r.lv : '')), top, err: M.err || null });
  };
  return 'ok';
})()`;

async function worker(jobs) {
  const { run, loadErr } = bootArcade();
  if (loadErr.length) { console.error(loadErr.join('\n')); process.exit(1); }
  await run(VM_CODE);
  for (const cfg of jobs) {
    let r;
    try { r = await run('__simFight(' + JSON.stringify(cfg) + ').then(x => JSON.stringify(x))'); }
    catch (e) { r = JSON.stringify(Object.assign({}, cfg, { err: String(e && e.message || e) })); }
    process.stdout.write('@@' + r + '\n');
  }
}

export function scenarios(o) {
  const out = [];
  for (const enc of o.enc) for (const floor of o.floors) for (const tier of o.tiers) for (const skill of o.skills) for (const school of o.schools)
    for (let seed = 1; seed <= o.seeds; seed++) {
      if (enc === 'boss' && ![0, 3, 5, 8].includes(floor % 10)) continue;
      out.push(Object.assign({ school, floor, tier, skill, enc, seed }, o.neutral ? { neutral: true } : null, o.fuse != null ? { fuse: +o.fuse } : null));
    }
  return out;
}

export function summarize(rows) {
  const g = {};
  rows.filter(r => !r.skip).forEach(r => {
    const k = r.school;
    const s = g[k] = g[k] || { n: 0, t: 0, dps: 0, taken: 0, falls: 0, timeout: 0, mech: 0, relic: 0 };
    s.n++; s.t += r.t; s.dps += r.dps; s.taken += r.takenPerMin; s.falls += r.falls ? 1 : 0; s.timeout += r.timeout ? 1 : 0; s.mech += r.mechPct; s.relic += r.relicPct;
  });
  return Object.fromEntries(Object.entries(g).map(([k, s]) => [k, { n: s.n, t: +(s.t / s.n).toFixed(1), dps: Math.round(s.dps / s.n), takenPerMin: Math.round(s.taken / s.n),
    fallRate: +(s.falls / s.n).toFixed(2), timeout: s.timeout, mechPct: +(s.mech / s.n).toFixed(3), relicPct: +(s.relic / s.n).toFixed(3) }]));
}

export async function runSim(o) {
  const all = o.list || scenarios(o);
  const jobs = Math.max(1, Math.min(o.jobs || os.cpus().length, all.length));
  const chunks = Array.from({ length: jobs }, () => []);
  all.forEach((c, i) => chunks[i % jobs].push(c));
  const rows = [];
  await Promise.all(chunks.map(ch => new Promise(res => {
    const cp = spawn(process.execPath, [new URL(import.meta.url).pathname, '--worker', JSON.stringify(ch)], { stdio: ['ignore', 'pipe', 'inherit'] });
    let buf = '';
    cp.stdout.on('data', d => {
      buf += d; let i;
      while ((i = buf.indexOf('\n')) >= 0) { const line = buf.slice(0, i); buf = buf.slice(i + 1);
        if (line.startsWith('@@')) { const r = JSON.parse(line.slice(2)); rows.push(r); if (o.onRow) o.onRow(r, rows.length, all.length); } }
    });
    cp.on('close', res);
  })));
  return rows;
}

if (process.argv[1] && process.argv[1].endsWith('balance-sim.mjs')) {
  const a = parseArgs(process.argv.slice(2));
  if (a.worker) { await worker(JSON.parse(a.worker)); process.exit(0); }
  const P = a.preset ? PRESETS[a.preset] : {};
  const o = { floors: list(a.floors, P.floors || [5]).map(Number), tiers: list(a.tiers, P.tiers || ['built']), skills: list(a.skills, P.skills || ['normal']),
    enc: list(a.enc, P.enc || ['boss']), seeds: +(a.seeds || P.seeds || 1), schools: list(a.schools, SCHOOLS), jobs: a.jobs ? +a.jobs : undefined, neutral: !!a.neutral, fuse: a.fuse,
    onRow: (r, i, n) => { if (!a.quiet) process.stderr.write(`\r${i}/${n} ${r.school} f${r.floor} ${r.enc} ${r.tier}/${r.skill} t=${r.t}s dps=${r.dps}      `); } };
  const t0 = Date.now();
  const rows = await runSim(o);
  process.stderr.write(`\n${rows.length} 場,${((Date.now() - t0) / 1000).toFixed(0)} 秒\n`);
  if (a.out) writeFileSync(a.out, JSON.stringify(rows, null, 0));
  console.table(summarize(rows));
}
