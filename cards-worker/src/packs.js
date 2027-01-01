/* ============================================
   卡包排程與卡號
   ────────────────────────────────────────────
   24 包，每個月開 1 包、每包開 3 個月，2 年一輪，自動循環：
   從 START（預設 2027 年 1 月）算起，第 k 個月（0 起算）開第 (k mod 24)+1 包。
   （原本規劃 6 年 72 包，2026-12-17 改成 2 年 24 包。）
   月份照台灣時間（UTC+8）切換。

   ORDER（選填）可以改開包的順序：列出的包照列的順序先開，其他的包照編號接在後面，
   一輪還是 24 包、每包只出現一次。例如 START = 2026-12、ORDER = Y1-01,Y1-04,Y1-02：
   2026-12 生肖瑞獸 → 2027-01 糖果王國 → 2027-02 煙火龍族 → 2027-03 Y1-03 → 2027-04 Y1-05 …
   (2026-12-18 到 2026-12-31 用的就是上面這組。2027-01-01 使用者改成 START = 2027-01、不指定 ORDER:
    1 月 Y1-01、2 月 Y1-02 … 照編號,空的 ORDER 等於沒指定。)

   每包 30 張 + 1 張隱藏卡，卡號固定對應等級，所以不必另外存卡片清單：
     001–012 普通、013–021 稀有、022–026 史詩、027–029 傳說、030 神話、X 隱藏
============================================ */

export const CYCLE = 24;
export const TZ_OFFSET = 8 * 3600 * 1000;

export const TIER_RANGE = {
  N: [1, 12], R: [13, 21], SR: [22, 26], SSR: [27, 29], UR: [30, 30]
};
export const TIER_NAMES = { N: '普通', R: '稀有', SR: '史詩', SSR: '傳說', UR: '神話', H: '隱藏' };

/* 第 n 包（1–24）的代號：Y1-01 … Y2-12 */
export function packCode(n) {
  const y = Math.floor((n - 1) / 12) + 1;
  const m = ((n - 1) % 12) + 1;
  return `Y${y}-${String(m).padStart(2, '0')}`;
}

export function packNumber(code) {
  const m = /^Y([1-2])-(0[1-9]|1[0-2])$/.exec(code || '');
  return m ? (Number(m[1]) - 1) * 12 + Number(m[2]) : 0;
}

function parseStart(start) {
  const m = /^(\d{4})-(\d{2})$/.exec(start || '2027-01');
  if (!m) throw new Error('START 格式要像 2027-01');
  return { y: Number(m[1]), m: Number(m[2]) };
}

/* 一輪 24 包的開包順序：ORDER 裡的包先（不認得的、重複的略過），其他照編號 */
export function packOrder(order) {
  const first = [];
  for (const c of order || []) if (packNumber(c) && !first.includes(c)) first.push(c);
  const rest = [];
  for (let n = 1; n <= CYCLE; n++) if (!first.includes(packCode(n))) rest.push(packCode(n));
  return [...first, ...rest];
}

/* 台灣時間的「第幾個月」（從 START 那個月 = 0） */
export function monthIndex(now, start) {
  const s = parseStart(start);
  const d = new Date(now + TZ_OFFSET);
  return (d.getUTCFullYear() - s.y) * 12 + (d.getUTCMonth() + 1 - s.m);
}

/* 第 k 個月的開始時間（台灣時間該月 1 日 00:00）換成時間戳 */
export function monthStart(k, start) {
  const s = parseStart(start);
  const total = s.y * 12 + (s.m - 1) + k;
  return Date.UTC(Math.floor(total / 12), total % 12, 1) - TZ_OFFSET;
}

/* 現在開著的包：本月的新包 + 前兩個月的包（還沒到 START 的月份不算）。
   ready 是已經準備好圖的卡包代號；沒有圖的包不開，免得抽出一張沒有圖的卡。
   order 見上面的 ORDER。 */
export function openPacks(now, start, ready, order) {
  const k = monthIndex(now, start);
  const seq = packOrder(order);
  const out = [];
  for (let back = 0; back < 3; back++) {
    const i = k - back;
    if (i < 0) continue;
    const code = seq[i % CYCLE];
    const n = packNumber(code);
    if (ready && !ready.includes(code)) continue;
    out.push({ code, n, opensAt: monthStart(i, start), closesAt: monthStart(i + 3, start), isNew: back === 0 });
  }
  return out;
}

/* 老師的卡包總覽：24 包各自「這一輪」的上架時間（正在開的、或下一次要開的）。
   ready 沒列的包 ready=false：月份到了也不會開。 */
export function packSchedule(now, start, ready, order) {
  const k = monthIndex(now, start);
  const seq = packOrder(order);
  return seq.map(code => {
    let i = seq.indexOf(code);
    while (i + 2 < k) i += CYCLE;              // 已經下架的，看下一輪
    const opensAt = monthStart(i, start), closesAt = monthStart(i + 3, start);
    const ok = !ready || ready.includes(code);
    return { code, n: packNumber(code), opensAt, closesAt, ready: ok, open: ok && i <= k && k < i + 3 };
  });
}

export function tierOfNo(no) {
  if (no === 'X') return 'H';
  const n = Number(no);
  for (const [t, [a, b]] of Object.entries(TIER_RANGE)) if (n >= a && n <= b) return t;
  return null;
}

export function cardCode(pack, no) {
  return `${pack}-${no === 'X' ? 'X' : String(no).padStart(3, '0')}`;
}

export function parseCard(code) {
  const m = /^(Y[1-2]-\d{2})-(\d{3}|X)$/.exec(code || '');
  if (!m || !packNumber(m[1])) return null;
  const tier = tierOfNo(m[2]);
  return tier ? { pack: m[1], no: m[2], tier } : null;
}
