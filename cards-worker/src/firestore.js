/* ============================================
   讀 Firestore（用登入者自己的憑證）
   ────────────────────────────────────────────
   Worker 不拿管理員權限，而是把學生（或老師）自己的 ID token 轉送給
   Firestore 的 REST API，所以讀得到什麼完全由 firestore.rules 決定 ——
   學生讀得到自己的可用積分，讀不到別人的；學生也無法偽造這份資料，
   因為那些文件只有老師寫得進去。
============================================ */

export const FS_BASE = 'https://firestore.googleapis.com/v1';

export class FsError extends Error {
  constructor(msg, status) { super(msg); this.status = status; }
}

const enc = path => path.split('/').map(encodeURIComponent).join('/');

export function decode(v) {
  if (!v || typeof v !== 'object') return null;
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return Number(v.doubleValue);
  if ('booleanValue' in v) return v.booleanValue;
  if ('nullValue' in v) return null;
  if ('timestampValue' in v) return Date.parse(v.timestampValue);
  if ('mapValue' in v) return decodeFields(v.mapValue.fields || {});
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(decode);
  return null;
}

export function decodeFields(fields) {
  const o = {};
  for (const [k, v] of Object.entries(fields || {})) o[k] = decode(v);
  return o;
}

async function call(url, token, init = {}) {
  const r = await fetch(url, { ...init, headers: { ...(init.headers || {}), Authorization: 'Bearer ' + token } });
  if (r.status === 404) return null;
  if (r.status === 403 || r.status === 401) throw new FsError('沒有權限讀這份資料', 403);
  if (r.status === 429) throw new FsError('今天的資料庫讀取額度用完了', 429);
  if (!r.ok) throw new FsError('資料庫暫時讀不到（' + r.status + '）', 502);
  return r.json();
}

/* 讀一份文件。沒有這份就回 null。fields 可以只拿某幾個欄位（省流量）。 */
export async function getDoc(project, path, token, fields) {
  let url = `${FS_BASE}/projects/${project}/databases/(default)/documents/${enc(path)}`;
  if (fields && fields.length) url += '?' + fields.map(f => 'mask.fieldPaths=' + encodeURIComponent(f)).join('&');
  const j = await call(url, token);
  return j ? decodeFields(j.fields) : null;
}

/* 在 parent 底下查 collection，條件全部是「等於」 */
export async function queryEq(project, parent, collection, eq, token) {
  const url = `${FS_BASE}/projects/${project}/databases/(default)/documents/${enc(parent)}:runQuery`;
  const filters = Object.entries(eq).map(([field, value]) => ({
    fieldFilter: { field: { fieldPath: field }, op: 'EQUAL', value: { stringValue: String(value) } }
  }));
  const where = filters.length === 1 ? filters[0] : { compositeFilter: { op: 'AND', filters } };
  const j = await call(url, token, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ structuredQuery: { from: [{ collectionId: collection }], where } })
  });
  return (j || []).filter(x => x.document).map(x => decodeFields(x.document.fields));
}
