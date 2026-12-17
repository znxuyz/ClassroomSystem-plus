/* 產生 js/arcade/01e-cast-shapes.js:每一招「打在哪裡」的形狀,給施放提示畫灰色範圍用。

   做法:在 Node 裡開一場地下城(tests/arcade-vm.mjs),主角站在原點、面向 +z、
   場上沒有怪、沒有遺物、沒有柱子,把六派每一張牌和每一個組合都真的放一次,
   記下招式叫了哪些「有範圍的動作」:
     子彈 shoot / 範圍傷害 aoe / 地形 zone / 斬擊扇形 arcFx / 衝撞 dash /
     地面記號 ringMark、lineMark / 地刺 spikeFx / 鎖定 inCone、nearest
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
    await G.start(__fake('host'), { stats: ArcMeta.startStats(), school: 'rune', schools, picked: true, floor: 1, control: 'mouse',
      onSave: () => {}, onFloorEnd: () => ({ dust: 0, got: [] }) });

    const r1 = v => Math.round(v * 10) / 10;
    let rec = null, depth = 0;
    const tap = (name, fn) => {
      const orig = G[name];
      G[name] = function (...a) {
        if (rec && !depth) { try { fn.apply(this, a); } catch (e) { } }
        depth++;
        try { return orig.apply(this, a); } finally { depth--; }
      };
    };
    const atMe = (x, z) => Math.hypot((x || 0) - G.p.x, (z || 0) - G.p.z) < 0.05;
    tap('shoot', o => {
      if (o.src && o.src !== 'card') return;
      const sp = o.speed == null ? 12 : o.speed, life = o.life == null ? 1.6 : o.life;
      rec.push(['l', o.x == null ? 0 : o.x, o.z == null ? 0 : o.z, o.ang || 0, sp * life, Math.max(0.6, 2 * (o.r == null ? 0.3 : o.r))]);
    });
    tap('aoe', (x, z, r, dmg, o) => { if (o && o.src && o.src !== 'card') return; rec.push(['c', x, z, r]); });
    tap('zone', o => { if (o.relic) return; rec.push(['c', o.follow ? G.p.x : o.x, o.follow ? G.p.z : o.z, o.r == null ? 2 : o.r]); });
    tap('arcFx', (x, z, ang, r, color, wide) => rec.push(['s', x, z, ang, r, wide == null ? 1.6 : wide]));
    tap('dash', (ang, dist) => rec.push(['l', G.p.x, G.p.z, ang, dist, 1.2]));
    tap('ringMark', (x, z, r) => rec.push(['c', x, z, r]));
    tap('lineMark', (x, z, ang, len, w) => rec.push(['l', x, z, ang, len, w || 1]));
    tap('spikeFx', (x, z) => rec.push(['p', x, z]));
    tap('inCone', (ang, range, width) => { if (range < 40) rec.push(['k', range, 2 * (width || 0.7)]); });
    tap('nearest', (x, z, maxR) => { if (maxR != null && maxR < 40 && atMe(x, z)) rec.push(['n', maxR]); });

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
      });
      /* 被同一個點上更大的圓蓋住的圓不用畫 */
      const cs = out.filter(s => s[0] === 'c');
      const keep = out.filter(s => s[0] !== 'c' || !cs.some(o => o !== s && o[3] >= s[3] && Math.hypot(o[1] - s[1], o[2] - s[2]) + s[3] <= o[3] + 0.01 && (o[3] > s[3] || cs.indexOf(o) < cs.indexOf(s))));
      /* 有真的打出去的形狀時,鎖定範圍只留最大的一個;太多形狀就留前面 14 個 */
      const real = keep.filter(s => s[0] !== 'k' && s[0] !== 'n');
      const locks = keep.filter(s => s[0] === 'k' || s[0] === 'n').sort((a, b) => b[1] - a[1]);
      return real.slice(0, 14).concat(locks.slice(0, real.length ? 1 : 2));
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
        G.phase = 'fight';
        while (G.hand.length < ids.length) G.hand.push({ id: null, t: 9 });
        ids.forEach((id, i) => { G.hand[i] = { id, t: 0 }; });
        G.sel = ids.map((_, i) => i);
        rec = [];
        try { G.cast(); } catch (e) { }
        for (let f = 0; f < 60; f++) {
          for (let i = G.later.length - 1; i >= 0; i--) {
            const l = G.later[i];
            l.t -= 1 / 30;
            if (l.t <= 0) { G.later.splice(i, 1); try { l.fn(); } catch (e) { } }
          }
        }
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
