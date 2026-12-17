/* ============================================
   抽卡：等級機率與保底
   ────────────────────────────────────────────
   機率（見 docs/卡牌收藏/卡包規劃.md）：
     普通 51.8%、稀有 30%、史詩 12%、傳說 5%、神話 1%、隱藏 0.2%
   保底（每個卡包各自算）：
     · 連續 9 抽沒有史詩以上 → 第 10 抽必定史詩以上
     · 連續 50 抽沒有傳說以上 → 下一抽必定傳說以上
     · 連續 120 抽沒有神話 → 下一抽必定神話
   保底抽出來的卡只在「史詩以上」裡面照原本的比例分，不會出隱藏卡。
   隱藏卡不在保底範圍內，抽到隱藏卡對保底計數來說等於沒抽到好卡。

   rng 是傳進來的（0 ≤ x < 1），伺服器用 crypto，測試可以換成固定的數列。
============================================ */
import { TIER_RANGE, cardCode } from './packs.js';

export const RATES = [['H', 0.002], ['N', 0.518], ['R', 0.30], ['SR', 0.12], ['SSR', 0.05], ['UR', 0.01]];
const RANK = { H: 0, N: 0, R: 1, SR: 2, SSR: 3, UR: 4 };

export function cryptoRng() {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return a[0] / 4294967296;
}

export function rollTier(rng, minRank) {
  const list = RATES.filter(([t]) => (t === 'H' ? minRank === 0 : RANK[t] >= minRank));
  const sum = list.reduce((a, [, p]) => a + p, 0);
  let x = rng() * sum;
  for (const [t, p] of list) { if (x < p) return t; x -= p; }
  return list[list.length - 1][0];
}

/* 抽一張。pity = { c10, c50, c120 }，回傳新的計數，不改原本的物件 */
export function pullOne(rng, pack, pity) {
  const p = { c10: 0, c50: 0, c120: 0, ...pity };
  let min = 0, forced = null;
  if (p.c120 >= 120) { min = 4; forced = 'c120'; }
  else if (p.c50 >= 50) { min = 3; forced = 'c50'; }
  else if (p.c10 >= 9) { min = 2; forced = 'c10'; }
  const tier = rollTier(rng, min);
  let no;
  if (tier === 'H') no = 'X';
  else {
    const [a, b] = TIER_RANGE[tier];
    no = a + Math.floor(rng() * (b - a + 1));
  }
  const r = RANK[tier];
  const good = tier !== 'H';
  const next = {
    c10: good && r >= 2 ? 0 : p.c10 + 1,
    c50: good && r >= 3 ? 0 : p.c50 + 1,
    c120: good && r >= 4 ? 0 : p.c120 + 1
  };
  return { code: cardCode(pack, no), tier, forced, pity: next };
}

export function pullMany(rng, pack, pity, count) {
  const out = [];
  let p = pity;
  for (let i = 0; i < count; i++) {
    const one = pullOne(rng, pack, p);
    out.push(one);
    p = one.pity;
  }
  return { cards: out, pity: p };
}
