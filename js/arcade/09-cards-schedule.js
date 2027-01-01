/* ============================================
   遊戲大廳 · 守護獸卡牌收藏 · 卡包時程(前端那一份)
   ────────────────────────────────────────────
   學生真的登入時,開著哪幾包、還剩幾天,都是卡牌伺服器說了算
   (cards-worker/src/packs.js 的 openPacks)。
   老師的「學生模擬」沒有學生的登入,問不了伺服器,所以這裡照同一套規則再算一次,
   讓老師看到的就是學生這個月會看到的那幾包(2026-12-25 使用者要求:
   老師模擬和學生畫面都照 24 包的預設輪流日期顯示,不要寫死的示範包)。

   ⚠ CARD_SCHEDULE 必須跟 cards-worker/wrangler.toml 的 START、ORDER、READY_PACKS 一樣。
     改了那邊就要改這裡;cards-worker/test/unit.test.mjs 會比對兩邊,對不上測試就紅。
     卡包名稱照 docs/卡牌收藏/卡圖倉庫範本/packs/*.json(上傳到 R2 的那一份),同一個測試也會比對。
============================================ */

const CARD_SCHEDULE = {
  start: '2027-01',          // 2027-01-01 使用者:從 2027/1/1 開始,Y1-01 是第一包,之後照編號每月一包
  order: [],
  ready: ['Y1-01', 'Y1-02', 'Y1-03', 'Y1-04', 'Y1-05', 'Y1-06', 'Y1-07', 'Y1-08', 'Y1-09', 'Y1-10', 'Y1-11', 'Y1-12',
    'Y2-01', 'Y2-02', 'Y2-03', 'Y2-04', 'Y2-05', 'Y2-06', 'Y2-07', 'Y2-08', 'Y2-09', 'Y2-10', 'Y2-11', 'Y2-12']
};

/* 卡包名稱與神話卡的雙形態主題(覺醒/晝夜/成長) */
const CARD_PACK_NAMES = {
  'Y1-01': ['生肖瑞獸', '覺醒'], 'Y1-02': ['煙火龍族', '覺醒'], 'Y1-03': ['春櫻花精', '成長'],
  'Y1-04': ['糖果王國', '成長'], 'Y1-05': ['機甲獸戰隊', '覺醒'], 'Y1-06': ['天空浮島', '晝夜'],
  'Y1-07': ['夏日海洋樂園', '晝夜'], 'Y1-08': ['星際寵物', '覺醒'], 'Y1-09': ['月光森林', '成長'],
  'Y1-10': ['幽光鬼屋', '晝夜'], 'Y1-11': ['魔法學院使魔', '成長'], 'Y1-12': ['冰雪聖誕', '晝夜'],
  'Y2-01': ['蛋蛋孵化所', '成長'], 'Y2-02': ['怪奇混搭獸', '覺醒'], 'Y2-03': ['變異花園', '成長'],
  'Y2-04': ['雷雨天氣精靈', '覺醒'], 'Y2-05': ['寶石巨獸', '覺醒'], 'Y2-06': ['功夫動物', '成長'],
  'Y2-07': ['極限運動', '成長'], 'Y2-08': ['霓虹夜市', '晝夜'], 'Y2-09': ['古代遺跡守衛', '覺醒'],
  'Y2-10': ['南瓜怪物派對', '覺醒'], 'Y2-11': ['玩具箱大冒險', '晝夜'], 'Y2-12': ['極光雪原', '晝夜']
};

/* 跟 packs.js 一模一樣的算法:每個月開 1 包、每包開 3 個月,24 包一輪自動循環,台灣時間換月 */
const CardSchedule = {
  CYCLE: 24,
  TZ: 8 * 3600e3,
  code(n) { return `Y${Math.floor((n - 1) / 12) + 1}-${String(((n - 1) % 12) + 1).padStart(2, '0')}`; },
  number(code) {
    const m = /^Y([1-2])-(0[1-9]|1[0-2])$/.exec(code || '');
    return m ? (Number(m[1]) - 1) * 12 + Number(m[2]) : 0;
  },
  start(s) {
    const m = /^(\d{4})-(\d{2})$/.exec(s || '2027-01');
    return { y: Number(m[1]), m: Number(m[2]) };
  },
  order(list) {
    const first = [];
    (list || []).forEach(c => { if (this.number(c) && !first.includes(c)) first.push(c); });
    const rest = [];
    for (let n = 1; n <= this.CYCLE; n++) if (!first.includes(this.code(n))) rest.push(this.code(n));
    return first.concat(rest);
  },
  monthIndex(now, start) {
    const s = this.start(start), d = new Date(now + this.TZ);
    return (d.getUTCFullYear() - s.y) * 12 + (d.getUTCMonth() + 1 - s.m);
  },
  monthStart(k, start) {
    const s = this.start(start), total = s.y * 12 + (s.m - 1) + k;
    return Date.UTC(Math.floor(total / 12), total % 12, 1) - this.TZ;
  },
  /* 現在開著的包:本月新包 + 前兩個月的包;還沒到 START 的月份不算,沒準備好圖的包不開 */
  open(now, cfg) {
    const c = cfg || CARD_SCHEDULE;
    const k = this.monthIndex(now, c.start), seq = this.order(c.order), out = [];
    for (let back = 0; back < 3; back++) {
      const i = k - back;
      if (i < 0) continue;
      const code = seq[i % this.CYCLE];
      if (c.ready && !c.ready.includes(code)) continue;
      out.push({ code, n: this.number(code), opensAt: this.monthStart(i, c.start),
        closesAt: this.monthStart(i + 3, c.start), isNew: back === 0 });
    }
    return out;
  }
};
