// 不用伺服器就能測的部分：卡包時程、機率、保底
import test from 'node:test';
import assert from 'node:assert/strict';
import { openPacks, packCode, packNumber, parseCard, monthIndex, packOrder, packSchedule } from '../src/packs.js';
import { pullOne, pullMany, rollTier } from '../src/gacha.js';
import { list } from '../src/core.js';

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

test('wrangler.toml 的設定：2027/1/1 起 Y1-01 第一包，照編號每月一包、每包 3 個月，24 包一輪', async () => {
  const { readFileSync } = await import('node:fs');
  const toml = readFileSync(new URL('../wrangler.toml', import.meta.url), 'utf8');
  const v = k => (new RegExp(`^${k} = "([^"]*)"`, 'm').exec(toml) || [])[1];
  assert.equal(v('START'), '2027-01');
  assert.equal(v('ORDER'), '', '不再指定順序');
  const ready = list(v('READY_PACKS')), order = list(v('ORDER'));
  assert.deepEqual(order, [], '空的 ORDER 讀起來是空清單');
  const at = d => openPacks(tw(d), v('START'), ready, order).map(p => p.code);
  assert.deepEqual(at('2026-12-31T23:59:00'), [], '12/31 23:59(台灣)還沒開');
  assert.deepEqual(at('2027-01-01T00:00:00'), ['Y1-01'], '1/1 00:00(台灣)開 Y1-01');
  assert.deepEqual(at('2027-01-31T23:59:00'), ['Y1-01']);
  assert.deepEqual(at('2027-02-01T00:00:00'), ['Y1-02', 'Y1-01']);
  assert.deepEqual(at('2027-03-15T12:00:00'), ['Y1-03', 'Y1-02', 'Y1-01']);
  assert.deepEqual(at('2027-03-31T23:59:00'), ['Y1-03', 'Y1-02', 'Y1-01'], 'Y1-01 開滿 3 個月');
  assert.deepEqual(at('2027-04-01T00:00:00'), ['Y1-04', 'Y1-03', 'Y1-02'], '4/1 Y1-01 關、Y1-04 開');
  assert.deepEqual(at('2027-12-01T00:00:00'), ['Y1-12', 'Y1-11', 'Y1-10']);
  assert.deepEqual(at('2028-01-01T00:00:00'), ['Y2-01', 'Y1-12', 'Y1-11'], '2028-01 Y2-01');
  assert.deepEqual(at('2028-12-10T00:00:00'), ['Y2-12', 'Y2-11', 'Y2-10'], '2028-12 Y2-12');
  assert.deepEqual(at('2029-01-01T00:00:00'), ['Y1-01', 'Y2-12', 'Y2-11'], '2029-01 從 Y1-01 再輪一次');
  assert.deepEqual(at('2029-03-01T00:00:00'), ['Y1-03', 'Y1-02', 'Y1-01']);
  // 每包都剛好開 3 個月、一輪 24 包每包出現一次
  const first = openPacks(tw('2027-01-01T00:00:00'), v('START'), ready, order)[0];
  assert.equal(first.opensAt, tw('2027-01-01T00:00:00'));
  assert.equal(first.closesAt, tw('2027-04-01T00:00:00'));
  const seen = [];
  for (let k = 0; k < 24; k++) { const d = new Date(Date.UTC(2027, k, 10)); seen.push(openPacks(d.getTime(), v('START'), ready, order).find(p => p.isNew).code); }
  assert.deepEqual(seen, Array.from({ length: 24 }, (_, i) => packCode(i + 1)));
  assert.equal(ready.length, 24, '24 包的圖都到齊了，都要列進 READY_PACKS');
});

test('開包只看日期：老師關掉抽卡遊戲幾個月再打開，開著的包跟一直開著一樣', () => {
  /* 時程是純粹用日期算的(沒有存「開到第幾包」),功能開關不影響輪到哪一包 */
  const start = '2027-01', ready = null, order = [];
  const months = ['2027-01-05', '2027-02-05', '2027-03-05', '2027-04-05', '2027-05-05', '2027-06-05', '2027-07-05'];
  const always = months.map(d => openPacks(tw(d + 'T09:00:00'), start, ready, order));
  // 關掉的月份不問伺服器(什麼都不算),打開後第一次問
  const gameOn = [true, false, false, false, false, true, true];
  months.forEach((d, i) => {
    if (!gameOn[i]) return;
    assert.deepEqual(openPacks(tw(d + 'T09:00:00'), start, ready, order), always[i], d);
  });
  assert.deepEqual(always[5].map(p => p.code), ['Y1-06', 'Y1-05', 'Y1-04'], '6 月打開看到的是 6 月該開的包');
});

test('前端那一份時程（老師的學生模擬用）跟 wrangler.toml、packs.js 一樣', async () => {
  const { readFileSync, readdirSync } = await import('node:fs');
  const vm = await import('node:vm');
  const toml = readFileSync(new URL('../wrangler.toml', import.meta.url), 'utf8');
  const v = k => (new RegExp(`^${k} = "([^"]*)"`, 'm').exec(toml) || [])[1];
  const src = readFileSync(new URL('../../js/arcade/09-cards-schedule.js', import.meta.url), 'utf8');
  const fe = vm.runInNewContext(src + '\n;({ CARD_SCHEDULE, CARD_PACK_NAMES, CardSchedule })', {});
  const cfg = fe.CARD_SCHEDULE;
  assert.equal(cfg.start, v('START'), 'js/arcade/09-cards-schedule.js 的 start 要跟 wrangler.toml 的 START 一樣');
  assert.equal(cfg.order.join(','), v('ORDER'), 'order 要跟 ORDER 一樣');
  assert.equal(cfg.ready.join(','), v('READY_PACKS'), 'ready 要跟 READY_PACKS 一樣');
  const ready = list(v('READY_PACKS')), order = list(v('ORDER'));
  // 從開始前一個月起，每個月月初、月中、月底前一分鐘都比一次，跑超過兩輪
  for (let k = -1; k < 52; k++) {
    for (const t of [packMonth(v('START'), k), packMonth(v('START'), k) + 15 * 864e5, packMonth(v('START'), k + 1) - 60e3]) {
      assert.deepEqual(JSON.parse(JSON.stringify(fe.CardSchedule.open(t))), openPacks(t, v('START'), ready, order), `第 ${k} 個月`);
    }
  }
  // 卡包名稱與雙形態主題，跟上傳到 R2 的 packs/*.json 一樣
  const dir = new URL('../../docs/卡牌收藏/卡圖倉庫範本/packs/', import.meta.url);
  const files = readdirSync(dir).filter(f => /^Y\d-\d{2}\.json$/.test(f));
  assert.equal(files.length, 24);
  for (const f of files) {
    const j = JSON.parse(readFileSync(new URL(f, dir), 'utf8'));
    assert.deepEqual([...fe.CARD_PACK_NAMES[j.code]], [j.name, j.dual], j.code);
  }
});
const packMonth = (start, k) => {
  const [y, m] = start.split('-').map(Number), total = y * 12 + (m - 1) + k;
  return Date.UTC(Math.floor(total / 12), total % 12, 1) - 8 * 3600e3;
};

test('卡包總覽的時程：開著的、下一次開的、還沒準備好的', () => {
  const order = ['Y1-01', 'Y1-04', 'Y1-02'];
  const s = packSchedule(tw('2027-02-10T00:00:00'), '2026-12', ['Y1-01', 'Y1-02', 'Y1-04', 'Y1-03'], order);
  assert.equal(s.length, 24);
  const by = Object.fromEntries(s.map(p => [p.code, p]));
  assert.deepEqual(s.slice(0, 4).map(p => p.code), ['Y1-01', 'Y1-04', 'Y1-02', 'Y1-03']);
  assert.ok(by['Y1-01'].open && by['Y1-04'].open && by['Y1-02'].open);
  assert.equal(by['Y1-03'].open, false);
  assert.equal(by['Y1-03'].opensAt, tw('2027-03-01T00:00:00'));
  assert.equal(by['Y1-01'].closesAt, tw('2027-03-01T00:00:00'));
  assert.equal(by['Y1-05'].ready, false);
  // Y1-01 下架之後，看的是下一輪（兩年後）
  const later = packSchedule(tw('2027-03-10T00:00:00'), '2026-12', null, order);
  assert.equal(later.find(p => p.code === 'Y1-01').opensAt, tw('2028-12-01T00:00:00'));
  // 還沒到 START：第一輪
  assert.equal(packSchedule(tw('2026-11-01T00:00:00'), '2026-12', null, order)[0].opensAt, tw('2026-12-01T00:00:00'));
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

/* ---------- 地下城流派數據(網站 3.35.0):伺服器的合計要跟遊戲裡 ArcStats 算的一模一樣 ---------- */
import { readFileSync as readFile } from 'node:fs';
import vm from 'node:vm';
import { aggregate as statAgg, summary as statSum, cleanStats } from '../src/arcade-stats.js';
import { SCHOOLS } from '../src/arcade.js';

function loadArcStats() {
  const src = readFile(new URL('../../js/arcade/08c-stats.js', import.meta.url), 'utf8');
  const ctx = vm.createContext({
    ARC_TUNE_EPOCH: 'ep-now', ARC_TUNE_LOG: [{ id: 'ep-now' }, { id: 'ep-old' }],
    ARC_SCHOOLS: SCHOOLS.map(id => ({ id, name: id })), console
  });
  vm.runInContext(src + '\n;this.ArcStats = ArcStats;', ctx);
  return ctx.ArcStats;
}

function fakeStudents(n, seed) {
  let x = seed;
  const rnd = () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; };
  const out = [];
  for (let i = 0; i < n; i++) {
    const s = {};
    for (const id of SCHOOLS) {
      if (rnd() < 0.35) continue;
      const top = 1 + Math.floor(rnd() * 30), die = {}, clr = {}, dmg = {}, rpick = {};
      for (let f = 1; f <= top; f++) { clr[f] = 1 + Math.floor(rnd() * 2); if (rnd() < 0.3) die[f] = 1; }
      for (let k = 0; k < 14; k++) dmg[['c:', 'k:', 'u:', 'm:', 'r:'][k % 5] + id + k] = Math.floor(rnd() * 5000);
      dmg['r:?'] = Math.floor(rnd() * 100);
      for (let k = 0; k < 8; k++) rpick['relic' + k] = 1 + Math.floor(rnd() * 3);
      const wv = 10 + Math.floor(rnd() * 200);
      s[id] = { die, clr, wv, wt: Math.round(wv * (5 + rnd() * 20) * 10) / 10, clean: Math.floor(wv * rnd()),
        hit: Math.floor(rnd() * 90000), dmg, rpick };
    }
    out.push(s);
  }
  return out;
}

test('流派數據:伺服器合計 = 遊戲裡 ArcStats.aggregate + pubSummary', () => {
  const A = loadArcStats();
  for (const [n, seed] of [[3, 1], [12, 7], [40, 99]]) {
    const list = fakeStudents(n, seed);
    const docs = list.map((s, i) => ({ studentId: 's' + i, stats: { by: { 'ep-now': s, 'ep-old': { rune: { clr: { 1: 9 } } } } } }));
    const game = JSON.parse(JSON.stringify(A.pubSummary(A.aggregate(docs, 'ep-now', 5), 123)));
    const server = statSum(statAgg(list.map(s => cleanStats({ ep: 'ep-now', s }).s), 'ep-now', 5), 123);
    assert.deepEqual(server, game);
  }
});

test('流派數據:一個人亂填,合計不會被他拉走(3.42.3)', () => {
  const norm = { die: { 1: 1 }, clr: { 2: 1 }, wv: 10, wt: 100, clean: 5, hit: 300 };
  const list = [1, 2, 3, 4].map(() => ({ rune: norm }));
  list.push({ rune: { die: { 1: 5000 }, clr: { 2: 1 }, wv: 10, wt: 100, clean: 9999, hit: 999999999, rpick: { amber: 20000 } } });
  const A = statAgg(list, 'e', 5).bySchool.rune;
  assert.equal(A.die[1], 4 + 30);                               // 每人每層最多算 30 次
  assert.equal(A.rpick.amber, 30);                               // 每人每件遺物最多 30 次
  assert.ok(A.cleanRate <= 1);                                   // 無傷波數不超過波數
  assert.equal(A.hit, 900);                                      // 第一名和第二名 ×3 取小的
});

test('流派數據:清理學生送來的數字', () => {
  const ok = cleanStats({ ep: 'auto-aim-3.27.1', s: {
    rune: { die: { 3: 1, x: 5, '0': 2 }, clr: { 1: 2, 2: 2 }, wv: 10, wt: 80.5, clean: 12, hit: 300,
      dmg: { 'c:fehu': 100, 'zz': 5, 'r:?': 3, '<b>': 1 }, rpick: { amber: 2, 'bad id': 1 }, extra: 1 },
    fake: { clr: { 1: 1 } } } });
  assert.deepEqual(Object.keys(ok.s), ['rune']);                  // 不認得的流派丟掉
  assert.deepEqual(ok.s.rune.die, { 3: 1 });                       // 層數不是 1~1000 的丟掉
  assert.deepEqual(ok.s.rune.dmg, { 'c:fehu': 100, 'r:?': 3 });
  assert.deepEqual(ok.s.rune.rpick, { amber: 2 });
  assert.equal(ok.s.rune.extra, undefined);
  assert.equal(ok.s.rune.clean, 12);                               // 超過 600 秒那一波不算 wv,無傷照算
  const no = s => assert.throws(() => cleanStats({ ep: 'e1', s: { rune: s } }), /不合理/);
  no({ wv: 1e9 });
  no({ wv: 1, wt: 5000 });                                         // 一波平均超過 600 秒
  no({ clr: { 1: 99999 } });
  no({ hit: 1e12 });
  no({ wv: -1 });
  no({ dmg: { 'c:a': 'abc' } });
  assert.throws(() => cleanStats({ ep: '../x', s: {} }), /期別/);
});
