/* ============================================
   成就等級外框(3.44.0)
   ────────────────────────────────────────────
   所有成就(遊戲大廳 + 學園徽章)照難度分五級:1 銅、2 銀、3 金、4 鑽石、5 傳說。
   每一級一款圓形外框;傳說級每個成就各有一款專屬框(LEGEND),沒列到的傳說成就用「起源之光」。

   圖:assets/frames/<key>-<層>.svg(程式畫的 2D 插畫,原始碼 tools/tier-frames/,不是付費美術,可以放這個倉庫)
       key = t1~t4 或 L-<成就 id>;層 = back 光暈 / base 底環 / magic 會轉的圈 / body 本體 / fx 會閃的光 / blink 守護獸眨眼
       <key>-all.svg 是全部疊好的一張(省電低、縮圖、房間 3D 徽章牆用)。
   外框裡面的洞是外框寬度的 68.75%(中間放徽章圖),最外圍不超過徽章圖的 1.4 倍。

   ★ 之後換成手繪插畫:把圖放 guardian-art 的 site/frames/,然後在 TierFrame.PAINTED 登記
       PAINTED['t3'] = { src: 'frames/frame-t3.webp' }            // 一張圖,照樣有 CSS 光效
       PAINTED['L-f100'] = { src: 'frames/frame-L-f100.webp', layers: { body: '...', fx: '...' } }   // 也可以分層
     登記了就用插畫(走 ART_BASE),沒登記的照舊用程式畫的。洞的比例要一樣(68.75%)。

   畫質:跟秘儀地城同一個選擇(localStorage arc-gfx;沒選就觸控中、電腦高)。
     低:只放一張靜態圖、不動。中:分層,只有鑽石和傳說會動。高:全部會動。
     還沒拿到的徽章是灰的、不會動;系統開了「減少動態效果」也不動(css/tier-frames.css)。
============================================ */

const TIER_NAMES = { 1: '銅', 2: '銀', 3: '金', 4: '鑽石', 5: '傳說' };
const FRAME_BASE = 'assets/frames/';

const TierFrame = {
  LAYERS: {
    t1: ['body'], t2: ['body', 'fx'], t3: ['body', 'fx'], t4: ['back', 'base', 'magic', 'body'],
    'L-f100': ['back', 'magic', 'body', 'blink'], 'L-exp600': ['back', 'magic', 'body', 'blink'],
    'L-deep12': ['back', 'magic', 'body', 'fx'], 'L-gradeSSS': ['back', 'magic', 'body', 'fx'],
    'L-cgH': ['back', 'magic', 'body', 'fx'], 'L-war5': ['back', 'magic', 'body', 'fx'],
    'L-tower120': ['back', 'magic', 'body', 'fx'], 'L-cgSet2': ['back', 'magic', 'body', 'fx']
  },
  /* 傳說成就 id(遊戲大廳的不帶 a:)→ 專屬框 */
  LEGEND: { f100: 1, deep12: 1, gradeSSS: 1, cgH: 1, tower120: 1, cgSet2: 1, exp600: 1, war5: 1 },
  /* 手繪插畫(見檔頭);空的 = 全部用程式畫的 */
  PAINTED: {},
  CLS: { back: 'tf-bk', base: 'tf-base', magic: 'tf-mg', body: 'tf-body', fx: 'tf-fx', blink: 'tf-bl' },

  tier(t) { t = Number(t) || 1; return t < 1 ? 1 : t > 5 ? 5 : Math.round(t); },
  name(t) { return TIER_NAMES[this.tier(t)]; },

  key(tier, id) {
    const t = this.tier(tier);
    if (t < 5) return 't' + t;
    const raw = String(id || '').replace(/^a:/, '');
    return 'L-' + (this.LEGEND[raw] ? raw : 'f100');
  },

  src(key, layer) {
    const p = this.PAINTED[key];
    if (p) {
      const base = typeof ART_BASE !== 'undefined' ? ART_BASE : 'assets/';
      if (layer === 'all') return base + p.src;
      if (p.layers && p.layers[layer]) return base + p.layers[layer];
      return null;
    }
    return `${FRAME_BASE}${key}-${layer}.svg`;
  },

  /* 畫質(秘儀地城的同一個選擇) */
  gfx() {
    let v = null;
    try { v = localStorage.getItem('arc-gfx'); } catch (e) { }
    if (v === 'low' || v === 'mid' || v === 'high') return v;
    const touch = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
    return touch ? 'mid' : 'high';
  },
  applyGfx() {
    try { if (typeof document !== 'undefined' && document.documentElement) document.documentElement.dataset.tf = this.gfx(); } catch (e) { }
  },

  /* 外框加徽章:face 是中間那一塊的 HTML(Badges.faceHtml 給的)。
     opt.id 成就 id(傳說找專屬框)、opt.cls 多加的 class、opt.tag 外層標籤、opt.flat 只放一張圖不分層(很小的地方)、opt.attrs 換掉預設的 aria-hidden(例如 title) */
  html(tier, face, opt) {
    opt = opt || {};
    this.applyGfx();
    const t = this.tier(tier), key = this.key(t, opt.id), tag = opt.tag || 'div';
    const p = this.PAINTED[key];
    const layers = opt.flat ? [] : (p ? Object.keys(p.layers || {}) : (this.LAYERS[key] || ['body']));
    const img = (cls, s) => s ? `<img class="${cls}" src="${s}" alt="" loading="lazy" decoding="async">` : '';
    const lays = layers.map(l => img('tf-lay ' + (this.CLS[l] || ''), this.src(key, l))).join('');
    const one = img('tf-one', this.src(key, 'all'));
    return `<${tag} class="ach-badge tf tf-t${t}${t === 5 ? ' tf-legend' : ''}${opt.flat || !lays ? ' tf-flat' : ''} tier-${t} ${opt.cls || ''}"${opt.attrs ? ' ' + opt.attrs : ' aria-hidden="true"'}>`
      + `<span class="tf-face">${face}</span>${lays}${one}</${tag}>`;
  },

  /* 房間 3D 徽章牆的畫布用:疊好的一張圖(載好之前回 null,載好後 cb()) */
  _img: {},
  image(tier, id, cb) {
    const key = this.key(tier, id), s = this.src(key, 'all');
    if (!s || typeof Image === 'undefined') return null;
    let im = this._img[key];
    if (!im) {
      im = this._img[key] = new Image();
      im.onload = () => { try { cb && cb(); } catch (e) { } };
      im.src = s;
    }
    return im.complete && im.naturalWidth ? im : null;
  }
};
