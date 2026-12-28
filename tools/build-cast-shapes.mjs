/* 產生 js/arcade/01e-cast-shapes.js:每一招「打在哪裡」的形狀,給施放提示畫灰色範圍用。

   做法:在 Node 裡開一場地下城(tests/arcade-vm.mjs),主角站在原點、面向 +z、
   場上沒有怪、沒有遺物、沒有柱子,把六派每一張牌和每一個組合都真的放一次,
   記下招式叫了哪些「有範圍的動作」:
     子彈 shoot / 範圍傷害 aoe / 地形 zone / 斬擊扇形 arcFx / 衝撞 dash /
     地面記號 ringMark、lineMark / 地刺 spikeFx、一排地刺 arcSpikeLine / 鎖定 inCone、nearest /
     繞身的球 orbitAdd / 光束 ArcCast.beam、ArcCast.line / 陷阱 ArcCast.trap / 繞身掃一圈 arcSpinBeam
   會轉彎、飛回來的子彈照它的轉法模擬;飛到盡頭才炸的(onEnd)、衝撞或躍起落地才做的事、
   會移動或長大的地形、每一下打身邊的增益,都跑到結束再記。
   打全場的招:另外在四周擺 8 隻假怪再放一次,打到 6 隻以上就記成 a。
   延遲出手的(later)也跑完 2 秒。用滑鼠操作來放(鍵盤的自動瞄準會多記一個「找最近的怪」)。座標都是「相對主角、朝前方」,遊戲裡再轉到瞄準方向。

   沒有怪的時候,「鎖定最近的怪」那種招不會打出東西,只會留下鎖定範圍(k / n)。

   用法:
     node tools/build-cast-shapes.mjs           重寫檔案
     node tools/build-cast-shapes.mjs --check   只比對,檔案過期就回傳 1(測試用) */
import { writeFileSync, readFileSync } from 'node:fs';
import { bootArcade } from '../tests/arcade-vm.mjs';

const root = new URL('..', import.meta.url).pathname;
const OUT = 'js/arcade/01e-cast-shapes.js';

export async function buildCastShapes() {
  const { run, loadErr } = bootArcade();
  if (loadErr.length) throw new Error('載入失敗:' + loadErr.join('; '));
  return await run(`(async () => {
    const G = ArcGame;
    const schools = ARC_SCHOOLS.map(s => s.id);
    ArcMeta.data = ArcMeta.blank(); ArcMeta.data.schools = schools.slice(); ArcMeta._key = { classId: null, uid: 'guest' };
    ArcMeta.save = () => {};
    await G.start(__fake('host'), { stats: ArcMeta.startStats(), school: 'rune', schools, picked: true, floor: 1, control: 'face',
      onSave: () => {}, onFloorEnd: () => ({ dust: 0, got: [] }) });

    const r1 = v => Math.round(v * 10) / 10;
    let rec = null, depth = 0;
    /* 在 obj.name 外面包一層:最外層的呼叫先記下形狀(pre),做完再補記(post);
       裡面再叫到的其他動作(depth > 0)不重複記 */
    const tapO = (obj, name, pre, post) => {
      const orig = obj[name];
      obj[name] = function (...a) {
        const top = rec && !depth;
        if (top && pre) { try { pre.apply(this, a); } catch (e) { } }
        depth++;
        let ret;
        try { ret = orig.apply(this, a); } finally { depth--; }
        if (top && post) { try { post.call(this, ret, ...a); } catch (e) { } }
        return ret;
      };
    };
    const tap = (name, fn, post) => tapO(G, name, fn, post);
    const atMe = (x, z) => Math.hypot((x || 0) - G.p.x, (z || 0) - G.p.z) < 0.05;
    const quiet = fn => { depth++; try { return fn(); } catch (e) { } finally { depth--; } };
    /* 子彈:會轉彎、會飛回來的(steer)照它的轉法模擬一遍,取飛得最遠的那一點 */
    tap('shoot', o => {
      if (o.src && o.src !== 'card') return;
      const sp = o.speed == null ? 12 : o.speed, life = o.life == null ? 1.6 : o.life, r = o.r == null ? 0.3 : o.r;
      const x0 = o.x == null ? G.p.x : o.x, z0 = o.z == null ? G.p.z : o.z, w = Math.max(0.6, 2 * r);
      if (!o.steer) { rec.push(['l', x0, z0, o.ang || 0, sp * life + r, w]); return; }
      /* 會轉彎的:每 0.15 秒記一段 */
      const b = { x: x0, z: z0, ang: o.ang || 0, speed: sp, hit: new Set(), vx: 0, vz: 0, age: 0 };
      const segs = [];
      let px = x0, pz = z0, acc = 0;
      quiet(() => {
        for (let t = 0; t < life; t += 1 / 30) {
          o.steer(b, 1 / 30);
          if (!b.vx && !b.vz) { b.vx = Math.sin(b.ang) * b.speed; b.vz = Math.cos(b.ang) * b.speed; }
          b.x += b.vx / 30; b.z += b.vz / 30; acc += 1 / 30;
          if (acc >= 0.15 || b.done) {
            const d = Math.hypot(b.x - px, b.z - pz);
            if (d > 0.2) segs.push(['l', px, pz, Math.atan2(b.x - px, b.z - pz), d + r, w]);
            px = b.x; pz = b.z; acc = 0;
          }
          if (b.done || Math.hypot(b.x - x0, b.z - z0) < 0.7 && t > 0.3) break;
        }
      });
      /* 同一個方向連著的幾段併成一條 */
      const out = [];
      segs.forEach(sg => {
        const lst = out[out.length - 1];
        if (lst && Math.abs(lst[3] - sg[3]) < 0.08) lst[4] = Math.hypot(sg[1] - lst[1], sg[2] - lst[2]) + sg[4];
        else out.push(sg.slice());
      });
      out.slice(0, 8).forEach(sg => rec.push(sg));
    }, (b, o) => {
      if (!b || o.steer || (o.src && o.src !== 'card')) return;
      const sp = o.speed == null ? 12 : o.speed, life = o.life == null ? 1.6 : o.life;
      const x0 = b.x, z0 = b.z, ex = x0 + Math.sin(b.ang || 0) * sp * life, ez = z0 + Math.cos(b.ang || 0) * sp * life;
      /* 打中就炸開的(onHit 裡有範圍傷害):整條路線都可能炸到,線加寬到爆炸那麼寬 */
      const hit = b.onHit || o.onHit;
      const line = rec.filter(s => s[0] === 'l').pop();
      if (hit && line) {
        const n0 = rec.length;
        const fake = { x: ex, z: ez, hp: 1, maxHp: 1, r: 0.4, st: {}, spawn: 0, weak: [], resist: [] };
        G.enemies.push(fake);
        try { hit(fake, b); } catch (e) { }
        try { G.zones.filter(z => z.target === fake && z.end && !z._probeEnd).forEach(z => { z._probeEnd = true; z.lost = false; z.x = ex; z.z = ez; z.end(z); }); } catch (e) { }
        G.enemies.splice(G.enemies.indexOf(fake), 1);
        const boom = rec.splice(n0).filter(s => s[0] === 'c' && s[3] < 6);
        const R = boom.reduce((m, s) => Math.max(m, s[3]), 0);
        if (R > line[5] / 2) line[5] = 2 * R;
      }
      /* 子彈飛到盡頭才炸的(onEnd):把它放到盡頭叫一次 */
      const end = b.onEnd || o.onEnd;
      if (!end) return;
      b.x = ex; b.z = ez; b.life = 0;
      end(b);
      b.x = x0; b.z = z0; b.done = true;
    });
    tap('aoe', (x, z, r, dmg, o) => { if (o && o.src && o.src !== 'card') return; rec.push(['c', x, z, r]); });
    /* 地形:蓋滿整個房間的記成 a;會移動、會長大的(anim)跑一遍看最後到哪、多大 */
    tap('zone', o => {
      if (o.relic) return;
      /* 地形自己說提示長什麼樣(繞身轉的旋風、往外擴的水波) */
      if (o.hint) { rec.push(o.hint.slice()); return; }
      const r = o.r == null ? 2 : o.r;
      if (r >= 12) { rec.push(['a']); return; }
      rec.push(['c', o.follow ? G.p.x : o.x, o.follow ? G.p.z : o.z, r]);
    }, (z, o) => {
      if (!z || o.relic || o.follow || o.hint || !z.anim || (o.r || 0) >= 12) return;
      const x0 = z.x, z0 = z.z, r0 = z.r;
      let maxR = r0;
      quiet(() => {
        for (let t = 0; t < Math.min(z.life || 0, 6); t += 1 / 30) { z.anim(z, 1 / 30); maxR = Math.max(maxR, z.r || 0); }
      });
      const d = Math.hypot(z.x - x0, z.z - z0);
      if (d > 0.5) rec.push(['l', x0, z0, Math.atan2(z.x - x0, z.z - z0), d, 2 * maxR]);
      if (d > 0.5 || maxR > r0 + 0.2) rec.push(['c', z.x, z.z, maxR]);
      z.x = x0; z.z = z0; z.r = r0;
    });
    /* 時間到才炸的地形(end):直接叫一次,看它炸多大 */
    const zoneTapped = G.zone;
    G.zone = function (o) {
      const top = rec && !depth;
      const z = zoneTapped.apply(this, arguments);
      if (top && z && !o.relic && !o.follow && (o.r || 0) < 12 && o.end && !z._probeEnd) {
        z._probeEnd = true;
        try { o.end(z); } catch (e) { }
      }
      return z;
    };
    tap('arcFx', (x, z, ang, r, color, wide) => rec.push(['s', x, z, ang, r, wide == null ? 1.6 : wide]));
    tap('dash', (ang, dist) => rec.push(['l', G.p.x, G.p.z, ang, dist, 1.2]));
    tap('ringMark', (x, z, r) => rec.push(['c', x, z, r]));
    tap('lineMark', (x, z, ang, len, w) => rec.push(['l', x, z, ang, len, w || 1]));
    tap('spikeFx', (x, z) => rec.push(['p', x, z]));
    tap('inCone', (ang, range, width) => { if (range < 40) rec.push(['k', range, 2 * (width || 0.7)]); });
    tap('nearest', (x, z, maxR) => { if (maxR != null && maxR < 40 && atMe(x, z)) rec.push(['n', maxR]); });
    /* 繞身旋轉的球:一圈環 */
    /* 繞身的球:照它的轉法(path)記下會掃過的那一圈,寬度含球本身大小 */
    tap('orbitAdd', o => { const [a, b] = G.orbitSpan(o); rec.push(['o', r1((a + b) / 2), r1((b - a) / 2 + (o.size || 0.7) / 2 + 0.4)]); });
    /* 光束、一瞬間的直線、陷阱 */
    tapO(ArcCast, 'beam', (G2, o) => {
      const sw = o.sweep || 0;
      /* still(3.62.0):沒有怪就直直往前,只有扇形裡有怪才轉過去 —— 提示畫沒有目標時的那一條直線 */
      if (sw > 0.05 && !o.still) rec.push(['s', G.p.x, G.p.z, o.ang, o.len, sw + 2 * Math.atan2(o.w / 2, o.len)]);
      else rec.push(['l', G.p.x, G.p.z, o.ang, o.len, o.w]);
    });
    tapO(ArcCast, 'line', (G2, ang, len, w) => rec.push(['l', G.p.x, G.p.z, ang, len, w]));
    tapO(ArcCast, 'trap', (G2, o) => rec.push(['c', o.x, o.z, o.r || 1.2]), (z, G2, o) => {
      /* 踩到才炸:在陷阱的位置觸發一次,看炸多大 */
      if (z && o.trigger) o.trigger(z, { x: z.x, z: z.z, hp: 1, r: 0.4, st: {}, spawn: 0 });
    });
    /* 一排地刺、繞身掃一圈的光 */
    const spikeLine = arcSpikeLine;
    arcSpikeLine = function (G2, x, z, a, n, dmg, o) {
      if (rec && !depth) rec.push(['l', x, z, a, 1 + (n - 1) * 0.8 + 0.75, 1.8]);
      const n0 = G.later.length;
      depth++;
      try { return spikeLine.apply(this, arguments); } finally {
        depth--;
        G.later.slice(n0).forEach(l => { const f = l.fn; l.fn = () => quiet(f); });
      }
    };
    const spin = arcSpinBeam;
    arcSpinBeam = function (G2, a0, dir, len, w) {
      if (rec && !depth) rec.push(['c', G.p.x, G.p.z, len + w / 2]);
      depth++;
      try { return spin.apply(this, arguments); } finally { depth--; }
    };
    /* 增益每一下打身邊一圈的(風之軌跡):用它畫的震波大小 */
    let inBuffTick = false;
    tap('shock', (x, z, r) => { if (inBuffTick && r < 12) rec.push(['c', x, z, r]); });

    /* 整理:四捨五入、去掉重複、被大圓蓋住的小圓、一排地刺併成一條 */
    const tidy = list => {
      const out = [], key = new Set();
      const add = s => { const k = s.join(','); if (!key.has(k)) { key.add(k); out.push(s); } };
      const spikes = list.filter(s => s[0] === 'p');
      if (spikes.length >= 3 && spikes.every(s => Math.abs(s[1]) < 0.4)) {
        const zs = spikes.map(s => s[2]);
        const lo = Math.max(0, Math.min(...zs) - 0.75), hi = Math.max(...zs) + 0.75;
        add(['l', 0, r1(lo), 0, r1(hi - lo), 1.5]);
      } else spikes.forEach(s => add(['c', r1(s[1]), r1(s[2]), 0.8]));
      list.filter(s => s[0] !== 'p').forEach(s => {
        if (s[0] === 'c') { if (s[3] > 0.2 && s[3] < 15) add(['c', r1(s[1]), r1(s[2]), r1(s[3])]); }
        else if (s[0] === 'l') add(['l', r1(s[1]), r1(s[2]), Math.round(s[3] * 100) / 100, r1(s[4]), r1(s[5])]);
        else if (s[0] === 's') add(['s', r1(s[1]), r1(s[2]), Math.round(s[3] * 100) / 100, r1(s[4]), Math.round(s[5] * 100) / 100]);
        else if (s[0] === 'k') add(['k', r1(s[1]), Math.round(s[2] * 100) / 100]);
        else if (s[0] === 'n') add(['n', r1(s[1])]);
        else if (s[0] === 'o') add(['o', r1(s[1]), r1(s[2])]);
        else if (s[0] === 'a') add(['a']);
      });
      /* 被同一個點上更大的圓蓋住的圓不用畫 */
      const cs = out.filter(s => s[0] === 'c');
      const keep = out.filter(s => s[0] !== 'c' || !cs.some(o => o !== s && o[3] >= s[3] && Math.hypot(o[1] - s[1], o[2] - s[2]) + s[3] <= o[3] + 0.01 && (o[3] > s[3] || cs.indexOf(o) < cs.indexOf(s))));
      /* 有真的打出去的形狀時,鎖定範圍只留最大的一個;太多形狀就留前面 14 個 */
      const real = keep.filter(s => s[0] !== 'k' && s[0] !== 'n');
      const locks = keep.filter(s => s[0] === 'k' || s[0] === 'n').sort((a, b) => b[1] - a[1]);
      return real.slice(0, 20).concat(locks.slice(0, real.length ? 1 : 2));
    };

    const shapes = {}, kinds = {};
    const W0 = G.W, H0 = G.H, pil0 = G.pillars;
    for (const s of schools) {
      G.setSchool(s);
      const D = arcDeck(s);
      const all = D.cards.map(c => ({ def: c, ids: [c.id] })).concat(D.combos.map(cb => ({ def: cb,
        ids: cb.cards || D.cards.filter(c => c.cat === cb.need.cat).slice(0, cb.need.n).map(c => c.id) })));
      for (const { def, ids } of all) {
        if (shapes[def.fx]) continue;
        G.enemies.length = 0; G.bullets.length = 0; G.later.length = 0;
        G.relics = []; G.W = 60; G.H = 60; G.pillars = [];
        G.p.x = 0; G.p.z = 0; G.p.face = 0; G.p.dash = null; G.p.energy = 999; G.p.moveTarget = null;
        G._seed = 12345; G._gzLast = null; G._gzChain = 0; G._tinBoost = false;
        if (typeof ArcCombat !== 'undefined' && ArcCombat.reset) { try { ArcCombat.reset(G); } catch (e) { } }
        G.phase = 'fight';
        while (G.hand.length < ids.length) G.hand.push({ id: null, t: 9 });
        ids.forEach((id, i) => { G.hand[i] = { id, t: 0 }; });
        G.sel = ids.map((_, i) => i);
        rec = [];
        const buffs0 = new Set(G.p.buffs);
        try { G.cast(); } catch (e) { }
        const runLater = () => {
          for (let f = 0; f < 60; f++) {
            for (let i = G.later.length - 1; i >= 0; i--) {
              const l = G.later[i];
              l.t -= 1 / 30;
              if (l.t <= 0) { G.later.splice(i, 1); try { l.fn(); } catch (e) { } }
            }
          }
        };
        runLater();
        /* 衝撞、躍起:直接放到終點,叫它落地要做的事(落地砸一圈之類) */
        for (let k = 0; k < 3 && G.p.dash; k++) {
          const d = G.p.dash;
          G.p.dash = null;
          G.p.x += Math.sin(d.ang) * d.left; G.p.z += Math.cos(d.ang) * d.left;
          try { if (d.end) d.end(d.hit ? [...d.hit] : [], d.from); } catch (e) { }
          runLater();
        }
        G.p.x = 0; G.p.z = 0;
        /* 新加的增益如果每一下會打人:跑它 4 秒 */
        G.p.buffs.filter(b => !buffs0.has(b) && b.tick).forEach(b => {
          inBuffTick = true;
          for (let t = 0; t < 4; t += 0.1) { try { b.tick(0.1); } catch (e) { } }
          inBuffTick = false;
        });
        G._wt = 0;
        /* 打全場的:四周 11 格擺 8 隻假怪,再放一次;打到 6 隻以上就算全場 */
        const shot = rec;
        rec = null;
        if (!shot.some(s => s[0] === 'a')) {
          G.p.buffs = G.p.buffs.filter(b => buffs0.has(b));
          G.later.length = 0; G.p.dash = null; G.p.energy = 999;
          const probes = [];
          for (let i = 0; i < 8; i++) {
            const a = i / 8 * Math.PI * 2;
            const e = G.spawnAt({ x: Math.sin(a) * 11, z: Math.cos(a) * 11 }, 'wisp', { delay: 0 });
            e.spawn = 0; e.hp = e.maxHp = 1e9; e.speed = 0;
            probes.push(e);
          }
          const hitP = new Set(), dmg0 = G.damage, z0 = G.zones.length;
          G.damage = function (e, amt, o) { if (probes.includes(e) && (!o || !o.src || o.src === 'card')) hitP.add(e); return dmg0.apply(this, arguments); };
          ids.forEach((id, i) => { G.hand[i] = { id, t: 0 }; });
          G.sel = ids.map((_, i) => i);
          G._seed = 12345; G._gzLast = null; G._gzChain = 0; G._tinBoost = false;
          try { G.cast(); } catch (e) { }
          runLater();
          G.zones.slice(z0).forEach(z => { if (z.end && !z._probeEnd) { z._probeEnd = true; try { z.end(z); } catch (e) { } } });
          G.damage = dmg0;
          if (hitP.size >= 6) shot.unshift(['a']);
          probes.forEach(e => { try { G.removeMesh(e); } catch (x) { } });
        }
        rec = shot;
        /* 衝撞會把主角帶走:形狀一律相對「出手那一刻」的原點 */
        shapes[def.fx] = tidy(rec);
        kinds[def.fx] = 1;
        rec = null;
        G.enemies.length = 0; G.bullets.length = 0; G.later.length = 0; G.p.dash = null;
      }
    }
    G.W = W0; G.H = H0; G.pillars = pil0;
    return JSON.stringify(shapes);
  })()`, 'build-cast-shapes');
}

function render(json) {
  const shapes = JSON.parse(json);
  const keys = Object.keys(shapes).sort();
  const body = keys.map(k => `  ${JSON.stringify(k)}: ${JSON.stringify(shapes[k])}`).join(',\n');
  return `/* ============================================
   遊戲大廳 · 每一招打在哪裡(施放提示用)
   ────────────────────────────────────────────
   **自動產生,不要手改**:node tools/build-cast-shapes.mjs
   改了招式的範圍、距離、子彈速度之後要重跑;tests/00b 會檢查這份有沒有過期。

   座標相對主角,朝前方是 +z;遊戲裡再轉到瞄準的方向(ArcAim)。
     ['c', x, z, r]            圓
     ['l', x, z, 角度, 長, 寬]  從 (x,z) 往那個角度的一條(子彈、衝撞、地刺)
     ['s', x, z, 角度, 半徑, 開角]  扇形(斬擊)
     ['k', 距離, 開角]          往前方鎖定最近的怪的範圍
     ['n', 半徑]                鎖定身邊最近的怪的範圍
     ['o', 半徑, 半寬]          繞著自己轉的球打得到的一圈環
     ['a']                      打整個房間
   空陣列 = 只作用在自己身上(增益、護盾、回血)。
============================================ */

const ARC_CAST_SHAPES = {
${body}
};
`;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const json = await buildCastShapes();
  const text = render(json);
  if (process.argv.includes('--check')) {
    let cur = '';
    try { cur = readFileSync(root + OUT, 'utf8'); } catch (e) { }
    if (cur !== text) { console.log('✗ ' + OUT + ' 過期了,請跑 node tools/build-cast-shapes.mjs'); process.exit(1); }
    console.log('✓ ' + OUT + ' 是最新的');
  } else {
    writeFileSync(root + OUT, text);
    console.log('寫好 ' + OUT + '(' + Object.keys(JSON.parse(json)).length + ' 招)');
  }
}
export { render };
