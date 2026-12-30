/* 卡牌收藏的聲音(3.12.2)
   ────────────────────────────────────────────
   使用者 12/19:卡牌收藏完全沒有音效,要補上。不開瀏覽器,在 node 的 vm 裡檢查:
     · 09d-cards-audio.js 用到的每一個音效、短樂句,音效庫(vendor/sound-kit)裡都真的有
       —— 打錯名字 SoundKit 只會安靜地不響,肉眼看不出來
     · 開包演出照順序出聲:蓄力 → 撕口 → 光束每升一階音往上爬 → 落地 → 揭曉依等級不同 → 總覽
     · 聲音關著的時候一聲都不響
     · 聲音壞掉(SoundKit 丟錯)也不會讓演出壞掉
     · 商店成交 buy、被拒絕 denied,而且錯誤照樣往外丟給畫面處理

     node tests/00h-cards-audio.mjs */
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { report } from './lib.mjs';

const DIR = new URL('../', import.meta.url).pathname;
const lines = [];
const ok = (n, c, e) => lines.push((c ? '✓ ' : '✗ ') + n + (e ? ' — ' + e : ''));
const src = f => readFileSync(DIR + f, 'utf8');

/* ---- 1. 真的音效庫:有哪些名字 ---- */
const real = { console, setTimeout, clearTimeout, navigator: {},
               localStorage: { getItem: () => null, setItem() {} } };
real.window = real;
vm.createContext(real);
for (const f of ['vendor/sound-kit/sound-kit.js', 'vendor/sound-kit/sound-kit-schools.js'])
  vm.runInContext(src(f) + '\n;this.SoundKit = SoundKit;', real, { filename: f });
const SFX = new Set(Object.keys(real.SoundKit.SFX_LIST)), STINGS = new Set(Object.keys(real.SoundKit.STINGS));

const code = src('js/arcade/09d-cards-audio.js');
const used = name => [...code.matchAll(new RegExp(name + "\\('([A-Za-z0-9_]+)'", 'g'))].map(m => m[1]);
/* 3.70.0 主題世界的聲音對照表(THEME_SFX)裡的名字也要都在音效庫裡 */
const themeBlock = (code.match(/const THEME_SFX = \{[\s\S]*?\n  \};/) || [''])[0];
const themeUsed = [...themeBlock.matchAll(/'([A-Za-z0-9_]+)'/g)].map(m => m[1]);
const sfxUsed = [...new Set(used('sfx').concat(themeUsed))], stingUsed = [...new Set(used('sting'))];
const missing = sfxUsed.filter(n => !SFX.has(n)).concat(stingUsed.filter(n => !STINGS.has(n)));
ok(`用到的 ${sfxUsed.length} 個音效、${stingUsed.length} 段短樂句,音效庫裡都有`, missing.length === 0, missing.join(', '));

/* ---- 2. 假的環境:記下響了什麼 ---- */
function boot({ on = true, broken = false } = {}) {
  const heard = [], handlers = {};
  const K = {
    isOn: () => on, unlock() {}, setOn(v) { on = v; }, music(id) { heard.push('music:' + id); }, stopMusic() {},
    sfx(n, o) { if (broken) throw new Error('boom'); heard.push(n + (o && o.level ? ':' + o.level : '')); },
    sting(n) { if (broken) throw new Error('boom'); heard.push('sting:' + n); }
  };
  const show = { step: 'pack', cards: [], order: [], at: 0, best: 0, lit: true };
  const G = {
    show: null,
    showResult(res) { this.show = Object.assign({}, show, { cards: res.cards, order: res.cards.map((c, i) => i), best: res.best }); },
    burst() {}, beam() { this.show.step = 'beam'; }, quake() {}, land() {},
    showCard() { this.show.step = 'reveal'; const c = this.show.cards[this.show.at]; this.show.lit = !(c.r >= 2); },
    light() { if (this.show.lit) return; this.show.lit = true; this.quake(); },
    endShow() { if (this.show.step === 'summary') return; this.show.step = 'summary'; },
    view3d() {}, toggleForm() {},
    deal() { this.show.step = 'spread'; this.show.up = this.show.cards.map(() => false); },
    flipCard(i) { if (this.show.up[i]) return; this.show.up[i] = true; }
  };
  const Api = {
    async draw() { const e = new Error('點數不夠'); e.code = 'poor'; throw e; },
    async shop(path) { if (path === '/bad') throw new Error('已經被買走了'); return { ok: 1 }; }
  };
  const ctx = {
    console, Error, Math, setTimeout: (fn) => fn(), setInterval: () => 0, clearTimeout() {},
    SoundKit: K, CardGame: G, CardApi: Api, CARD_TIER_ORDER: ['N', 'R', 'SR', 'SSR', 'UR', 'H'],
    document: { addEventListener: (t, fn) => { (handlers[t] = handlers[t] || []).push(fn); },
                querySelector: () => null, getElementById: () => null }
  };
  vm.createContext(ctx);
  vm.runInContext(code + '\n;this.CardAudio = CardAudio;', ctx, { filename: '09d-cards-audio.js' });
  handlers.pointerdown.forEach(fn => fn({}));   // 第一次點畫面才能出聲
  return { heard, G, Api, ctx };
}

/* 一次十連:兩張普通、一張史詩(新卡)、一張傳說、一張神話 */
const TIER = { N: 0, R: 1, SR: 2, SSR: 3, UR: 4, H: 5 };
const card = (tier, isNew) => ({ tier, r: TIER[tier], isNew });
function playShow(env, cards, stages) {
  const { G } = env;
  G.showResult({ cards, best: Math.max(...cards.map(c => c.r)) });
  G.burst(); G.beam();
  for (let i = 0; i < stages; i++) G.quake();       // 光束升階
  G.land();
  for (G.show.at = 0; G.show.at < cards.length; G.show.at++) { G.showCard(); G.light(); }
  G.endShow();
}

{
  const env = boot();
  playShow(env, [card('N'), card('N', true), card('SR', true), card('SSR'), card('UR')], 3);
  const h = env.heard.join(' ');
  ok('開包順序:蓄力 → 撕口 → 光束', /^tarotShuffle cardPlay astroStar comboUp:1/.test(h), h.slice(0, 60));
  ok('光束每升一階,音往上爬(2、3、4)', /comboUp:1 comboUp:2 comboUp:3 comboUp:4 tarotFlip/.test(h), h);
  ok('普通卡翻牌、第一次拿到多一聲', /tarotDraw tarotDraw pickup/.test(h), h);
  ok('史詩以上先出剪影的聲音,亮起來依等級不同', /warnCast tarotMajor pickup warnCast relicPick warnCast sting:record/.test(h), h);
  ok('總覽:這次有傳說以上 → 通關的號角', h.endsWith('sting:floorClear'), h.slice(-40));
  ok('揭曉亮起來時不會被當成光束升階', env.heard.filter(x => x.startsWith('comboUp')).length === 4);
}
{
  const env = boot();
  playShow(env, [card('R')], 0);
  ok('只有普通/稀有 → 總覽是清完一波的短樂句', env.heard.at(-1) === 'sting:waveClear', env.heard.join(' '));
}
{
  const env = boot();
  env.G.showResult({ cards: [card('N')], best: 0 });
  env.G.endShow(); env.G.endShow();
  ok('跳過動畫只響一次總覽', env.heard.filter(x => x.startsWith('sting:')).length === 1, env.heard.join(' '));
}
{
  /* 3.32.0 攤牌:發牌洗一聲;點開普通/稀有 tarotDraw(新卡加 pickup);跳過時安靜翻(quiet)不出聲;翻過的不再響 */
  const env = boot();
  env.G.showResult({ cards: [card('N', true), card('R'), card('SR')], best: 2 });
  env.heard.length = 0;
  env.G.deal();
  env.G.flipCard(0); env.G.flipCard(1); env.G.flipCard(1); env.G.flipCard(2, true);
  ok('攤牌:發牌一聲、點開普通稀有翻牌聲(新卡加 pickup),翻過的與安靜翻的不響', env.heard.join(' ') === 'tarotShuffle tarotDraw pickup tarotDraw', env.heard.join(' '));
}
{
  const env = boot({ on: false });
  playShow(env, [card('SSR')], 3);
  ok('聲音關著:一聲都不響', env.heard.length === 0, env.heard.join(' '));
}
{
  const env = boot({ broken: true });
  let threw = null;
  try { playShow(env, [card('SSR', true)], 2); } catch (e) { threw = e; }
  ok('聲音壞掉也不會讓演出壞掉', !threw && env.G.show.step === 'summary', threw && threw.message);
}
{
  const env = boot();
  await env.Api.shop('/v1/sale/buy');
  let err = null;
  try { await env.Api.shop('/bad'); } catch (e) { err = e; }
  try { await env.Api.draw('Y1-01', 1); } catch (e) { err = err && e; }
  ok('商店成交響 buy、被拒絕響 denied', env.heard.join(' ') === 'buy denied denied', env.heard.join(' '));
  ok('錯誤照樣往外丟(畫面才會顯示原因)', err && err.code === 'poor');
}

process.exit(report('卡牌收藏的聲音', lines, []) ? 0 : 1);
