/* ============================================
   驗證 Firebase 的登入憑證（ID token）
   ────────────────────────────────────────────
   學生和老師都用原本的 Google 登入。瀏覽器把 Firebase 給的 ID token
   放在 Authorization: Bearer … 送過來，這裡檢查：
     · 簽章是 Google 的（公開金鑰從 Google 拿，依 Cache-Control 快取）
     · 發給的是我們自己的 Firebase 專案（aud / iss）
     · 還沒過期
   通過之後才知道「這是哪個帳號」。帳號是哪一班幾號，另外去 Firestore 查。
============================================ */

export const JWK_URL = 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';

let keyCache = { keys: null, until: 0 };

async function googleKeys(force) {
  if (!force && keyCache.keys && Date.now() < keyCache.until) return keyCache.keys;
  const r = await fetch(JWK_URL);
  if (!r.ok) throw new AuthError('拿不到 Google 的驗證金鑰');
  const j = await r.json();
  const m = /max-age=(\d+)/.exec(r.headers.get('cache-control') || '');
  keyCache = { keys: j.keys || [], until: Date.now() + (m ? Number(m[1]) : 3600) * 1000 };
  return keyCache.keys;
}

export class AuthError extends Error {}

function b64urlBytes(s) {
  const b = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4));
  const out = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) out[i] = b.charCodeAt(i);
  return out;
}
const b64urlJson = s => JSON.parse(new TextDecoder().decode(b64urlBytes(s)));

export async function verifyIdToken(token, projects, now = Date.now()) {
  const parts = (token || '').split('.');
  if (parts.length !== 3) throw new AuthError('登入憑證格式不對');
  let header, payload;
  try { header = b64urlJson(parts[0]); payload = b64urlJson(parts[1]); }
  catch (e) { throw new AuthError('登入憑證讀不懂'); }
  if (header.alg !== 'RS256' || !header.kid) throw new AuthError('登入憑證的簽章方式不對');

  let jwk = (await googleKeys(false)).find(k => k.kid === header.kid);
  if (!jwk) jwk = (await googleKeys(true)).find(k => k.kid === header.kid);   // Google 換金鑰了
  if (!jwk) throw new AuthError('登入憑證的金鑰不認得');

  const key = await crypto.subtle.importKey('jwk', { kty: jwk.kty, n: jwk.n, e: jwk.e, alg: 'RS256', ext: true },
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64urlBytes(parts[2]),
    new TextEncoder().encode(parts[0] + '.' + parts[1]));
  if (!ok) throw new AuthError('登入憑證的簽章不對');

  const sec = Math.floor(now / 1000);
  if (!projects.includes(payload.aud)) throw new AuthError('不是這個系統的登入');
  if (payload.iss !== 'https://securetoken.google.com/' + payload.aud) throw new AuthError('登入憑證的發行者不對');
  if (!(payload.exp > sec)) throw new AuthError('登入過期了，請重新整理頁面');
  if (!(payload.iat <= sec + 300)) throw new AuthError('登入憑證的時間不對');
  if (!payload.sub) throw new AuthError('登入憑證沒有帳號');

  return { uid: payload.sub, email: (payload.email || '').toLowerCase(), project: payload.aud, token };
}
