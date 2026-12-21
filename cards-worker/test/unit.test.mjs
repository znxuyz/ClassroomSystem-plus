// 不用伺服器就能測的部分：卡包時程、機率、保底
import test from 'node:test';
import assert from 'node:assert/strict';
import { openPacks, packCode, packNumber, parseCard, monthIndex, packOrder } from '../src/packs.js';
import { pullOne, pullMany, rollTier } from '../src/gacha.js';

const tw = s => Date.parse(s + '+08:00');

test('卡包代號', () => {
  assert.equal(packCode(1), 'Y1-01');
  assert.equal(packCode(12), 'Y1-12');
  assert.equal(packCode(13), 'Y2-01');
  assert.equal(packCode(24), 'Y2-12');
  for (let n = 1; n <= 24; n++) assert.equal(packNumber(packCode(n)), n);
  assert.equal(packNumber('Y3-01'), 0);
  assert.equal(parseCard('Y3-01-001'), null);
  assert.deepEqual(parseCard('Y1-03-030'), { pack: 'Y1-03', no: '030', tier: 'UR' });
  assert.deepEqual(parseCard('Y1-03-X'), { pack: 'Y1-03', no: 'X', tier: 'H' });
  assert.equal(parseCard('Y1-03-031'), null);
});

test('還沒開始的時候沒有卡包', () => {
  assert.deepEqual(openPacks(tw('2026-12-31T23:59:00'), '2027-01'), []);
});

test('以台灣時間換月，每包開三個月', () => {
  const jan = openPacks(tw('2027-01-01T00:00:00'), '2027-01');
  assert.deepEqual(jan.map(p => p.code), ['Y1-01']);
  const mar = openPacks(tw('2027-03-15T12:00:00'), '2027-01');
  assert.deepEqual(mar.map(p => p.code), ['Y1-03', 'Y1-02', 'Y1-01']);
  assert.equal(mar[0].isNew, true);
  const apr = openPacks(tw('2027-04-01T00:00:00'), '2027-01');
  assert.deepEqual(apr.map(p => p.code), ['Y1-04', 'Y1-03', 'Y1-02']);
  // 第一包在 4/1 台灣時間 00:00 收掉
  assert.equal(mar[2].closesAt, tw('2027-04-01T00:00:00'));
});

test('兩年後自動從頭循環', () => {
  assert.equal(monthIndex(tw('2029-01-05T00:00:00'), '2027-01'), 24);
  const p = openPacks(tw('2029-02-05T00:00:00'), '2027-01');
  assert.deepEqual(p.map(x => x.code), ['Y1-02', 'Y1-01', 'Y2-12']);
});

test('沒準備好圖的卡包不開', () => {
  const p = openPacks(tw('2027-03-15T12:00:00'), '2027-01', ['Y1-01', 'Y1-02']);
  assert.deepEqual(p.map(x => x.code), ['Y1-02', 'Y1-01']);
});

test('ORDER：照指定順序開包，其他照編號接在後面', () => {
  const order = ['Y1-01', 'Y1-04', 'Y1-02'];
  const seq = packOrder(order);
  assert.equal(seq.length, 24);
  assert.equal(new Set(seq).size, 24);
  assert.deepEqual(seq.slice(0, 5), ['Y1-01', 'Y1-04', 'Y1-02', 'Y1-03', 'Y1-05']);
  // 不認得的、重複的略過
  assert.deepEqual(packOrder(['Y9-01', 'Y1-04', 'Y1-04']).slice(0, 3), ['Y1-04', 'Y1-01', 'Y1-02']);
  // 沒給 ORDER 跟原本一樣
  assert.deepEqual(packOrder([]).slice(0, 3), ['Y1-01', 'Y1-02', 'Y1-03']);

  const dec = openPacks(tw('2026-12-18T22:00:00'), '2026-12', null, order);
  assert.deepEqual(dec.map(p => p.code), ['Y1-01']);
  assert.equal(dec[0].opensAt, tw('2026-12-01T00:00:00'));
  assert.equal(dec[0].closesAt, tw('2027-03-01T00:00:00'));
  const jan = openPacks(tw('2027-01-01T00:00:00'), '2026-12', null, order);
  assert.deepEqual(jan.map(p => p.code), ['Y1-04', 'Y1-01']);
  assert.equal(jan[0].n, 4);
  const feb = openPacks(tw('2027-02-10T00:00:00'), '2026-12', null, order);
  assert.deepEqual(feb.map(p => p.code), ['Y1-02', 'Y1-04', 'Y1-01']);
  const mar = openPacks(tw('2027-03-01T00:00:00'), '2026-12', null, order);
  assert.deepEqual(mar.map(p => p.code), ['Y1-03', 'Y1-02', 'Y1-04']);
  // 煙火龍族的圖還沒放：2 月只開前兩包
  const feb2 = openPacks(tw('2027-02-10T00:00:00'), '2026-12', ['Y1-01', 'Y1-04'], order);
  assert.deepEqual(feb2.map(p => p.code), ['Y1-04', 'Y1-01']);
  // 11 月還沒開始
  assert.deepEqual(openPacks(tw('2026-11-30T23:59:00'), '2026-12', null, order), []);
});

test('wrangler.toml 的設定：12 月生肖瑞獸、1 月糖果王國、2 月煙火龍族', async () => {
  const { readFileSync } = await import('node:fs');
  const toml = readFileSync(new URL('../wrangler.toml', import.meta.url), 'utf8');
  const v = k => (new RegExp(`^${k} = "([^"]*)"`, 'm').exec(toml) || [])[1];
  const ready = v('READY_PACKS').split(','), order = v('ORDER').split(',');
  const at = d => openPacks(tw(d), v('START'), ready, order).map(p => p.code);
  assert.deepEqual(at('2026-12-18T12:00:00'), ['Y1-01']);
  assert.deepEqual(at('2027-01-15T12:00:00'), ['Y1-04', 'Y1-01']);
});

function seeded(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

test('機率大致正確（20 萬次，不算保底）', () => {
  const rng = seeded(42), n = 200000, c = {};
  for (let i = 0; i < n; i++) { const t = rollTier(rng, 0); c[t] = (c[t] || 0) + 1; }
  const want = { H: .002, N: .518, R: .30, SR: .12, SSR: .05, UR: .01 };
  for (const [t, p] of Object.entries(want)) {
    const got = c[t] / n, sd = Math.sqrt(p * (1 - p) / n);
    assert.ok(Math.abs(got - p) < 5 * sd, `${t} 應該約 ${p}，實際 ${got}`);
  }
});

test('十連一定有史詩以上', () => {
  const rng = seeded(7);
  let pity = {};
  for (let r = 0; r < 3000; r++) {
    const res = pullMany(rng, 'Y1-01', pity, 10);
    // 每一次十連裡面至少一張史詩以上
    assert.ok(res.cards.some(c => ['SR', 'SSR', 'UR'].includes(c.tier)));
    pity = res.pity;
  }
});

test('保底：第 10、51、121 抽', () => {
  const low = () => 0.5;   // 永遠抽到普通
  let r = pullOne(low, 'Y1-01', { c10: 9, c50: 9, c120: 9 });
  assert.ok(['SR', 'SSR', 'UR'].includes(r.tier)); assert.equal(r.forced, 'c10');
  r = pullOne(low, 'Y1-01', { c10: 3, c50: 50, c120: 50 });
  assert.ok(['SSR', 'UR'].includes(r.tier)); assert.equal(r.forced, 'c50');
  assert.equal(r.pity.c50, 0); assert.equal(r.pity.c10, 0);
  r = pullOne(low, 'Y1-01', { c10: 3, c50: 3, c120: 120 });
  assert.equal(r.tier, 'UR'); assert.deepEqual(r.pity, { c10: 0, c50: 0, c120: 0 });
});

test('保底抽不到隱藏卡，隱藏卡也不重置保底', () => {
  const zero = () => 0;   // 第一格：沒有保底時是隱藏卡
  let r = pullOne(zero, 'Y1-01', { c10: 4, c50: 4, c120: 4 });
  assert.equal(r.tier, 'H'); assert.equal(r.code, 'Y1-01-X');
  assert.deepEqual(r.pity, { c10: 5, c50: 5, c120: 5 });
  r = pullOne(zero, 'Y1-01', { c10: 9 });
  assert.notEqual(r.tier, 'H');
});

test('卡號落在等級的範圍裡', () => {
  const rng = seeded(3);
  for (let i = 0; i < 5000; i++) {
    const r = pullOne(rng, 'Y2-05', {});
    const c = parseCard(r.code);
    assert.ok(c, r.code); assert.equal(c.tier, r.tier);
  }
});

import { cleanScore } from '../src/arcade.js';
test('排行榜成績:只留認得的欄位、負數算 0', () => {
  const s = cleanScore({ total: 5.7, clean: -3, sch: { rune: { f: 2, h: 10 }, astro: { f: 0, h: 0 }, x: { f: 1 } }, extra: 1 });
  assert.deepEqual(s, { total: 5, clean: 0, sch: { rune: { f: 2, h: 10 } } });
});
