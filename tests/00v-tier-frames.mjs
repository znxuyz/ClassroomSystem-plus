/* 成就等級外框(3.44.0,js/feature-tier-frames.js)
   ────────────────────────────────────────────
     · 遊戲大廳 60 個成就 + 學園 36 個徽章都是 1~5 級,每一級(銅銀金鑽石傳說)都有
     · 舊的 57 個成就、35 個徽章 id 與順序沒變,新的加在最後
     · 每一個成就找得到外框圖檔(各層 + 疊好的一張),傳說級各有專屬框
     · 外框圖都是 SVG、洞的比例一致(裁切 192 / 洞 132)、沒有外部連結
     · 三檔畫質:低只放一張圖;小圖示(老師總覽)只放一張;還沒登記的手繪插畫不影響
     · 四個顯示成就的地方都改用 TierFrame.html

     node tests/00v-tier-frames.mjs */
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { report } from './lib.mjs';
import { bootArcade } from './arcade-vm.mjs';

const root = new URL('..', import.meta.url).pathname;
const read = p => readFileSync(root + p, 'utf8');
const lines = [];
const ok = (n, c, e) => lines.push((c ? '✓ ' : '✗ ') + n + (e ? ' — ' + e : ''));

const OLD_ARC = 'first,f3,f5,f10,f15,kill100,kill1k,ult10,relic8,rich,noHit,combo15,tarot1,iching1,astro1,rune1,allFour,f25,gate3,kill300,relic15,forge3,clean3,runs10,dust1k,ganzhi1,alchemy1,wuxing,stone3,allSix,f50,f70,f90,f100,deep12,awaken1,awaken4,gradeS,gradeSSS,super30,det30,hex5,star50,fate40,trial1,trade1,cg10,cg50,cgSSR,cgUR,cgH,cgSet,pz1,pz50,pzStar,pzRace,pzAll';
const OLD_SCHOOL = 'hatch,grown,guardian,named,exp300,exp600,first,hand20,help10,kinds5,day10,streak5,streak20,att20,fullm1,fullm3,hw1,hw20,hwrun10,quiz1,full1,full5,war1,war5,blk1,blk10,shop1,save100,skill1,furn5,style,team1,team5,pat50,early';

const { run, loadErr, errs } = bootArcade();
ok('載入沒有錯誤', loadErr.length === 0, loadErr.join('; '));
if (loadErr.length) process.exit(report('成就等級外框', lines, []) ? 0 : 1);

const r = JSON.parse(await run(`(async () => {
  const out = {};
  const A = ARC_ACHIEVEMENTS, S = SCHOOL_BADGES;
  out.arc = A.map(a => a.id); out.school = S.map(b => b.id);
  out.tiers = [...A.map(a => a.tier), ...S.map(b => b.tier)];
  out.keys = [...A.map(a => [a.id, a.tier, TierFrame.key(a.tier, 'a:' + a.id)]), ...S.map(b => [b.id, b.tier, TierFrame.key(b.tier, b.id)])];
  out.files = [];
  out.keys.forEach(([, , k]) => { (TierFrame.LAYERS[k] || []).concat('all').forEach(l => out.files.push(TierFrame.src(k, l))); });
  out.legendFallback = TierFrame.key(5, 'nope');
  out.names = [1, 2, 3, 4, 5].map(t => TierFrame.name(t)).join('');
  out.same = BADGE_TIER === TIER_NAMES && ARC_ACH_TIER === TIER_NAMES;
  const h = TierFrame.html(5, '<span>🐉</span>', { id: 'a:f100' });
  out.hLegend = [/tf-t5/.test(h), /tier-5/.test(h), /L-f100-body\.svg/.test(h), /L-f100-blink\.svg/.test(h), /L-f100-all\.svg/.test(h), /tf-face/.test(h)].join(',');
  const f = TierFrame.html(2, '<span>x</span>', { tag: 'span', cls: 'tb-icon', flat: true, attrs: 'title="a"' });
  out.hFlat = [/^<span /.test(f), /tf-flat/.test(f), !/tf-lay/.test(f), /t2-all\.svg/.test(f), /title="a"/.test(f), !/aria-hidden/.test(f)].join(',');
  TierFrame.PAINTED['t3'] = { src: 'frames/frame-t3.webp' };
  const p = TierFrame.html(3, '', {});
  out.painted = [p.includes(ART_BASE + 'frames/frame-t3.webp'), !p.includes('assets/frames/t3'), /tf-flat/.test(p)].join(',');
  delete TierFrame.PAINTED['t3'];
  out.cardsFull = typeof ArcAchCards !== 'undefined' && 'fullSets' in ArcAchCards.ctx({ cards: {} });
  return JSON.stringify(out);
})()`));

ok('舊的 57 個遊戲成就 id 與順序沒變,新的在最後', r.arc.slice(0, 57).join(',') === OLD_ARC && r.arc.length === 60, r.arc.slice(57).join(','));
ok('舊的 35 個學園徽章 id 與順序沒變,新的在最後', r.school.slice(0, 35).join(',') === OLD_SCHOOL && r.school.length === 36, r.school.slice(35).join(','));
ok('新增的 4 個:無盡之塔、雙冊收藏家、百關總指揮、班上的小天使', ['tower120', 'cgSet2', 'pz150'].every(id => r.arc.includes(id)) && r.school.includes('help30'));
ok('全部都是 1~5 級', r.tiers.every(t => [1, 2, 3, 4, 5].includes(t)), r.tiers.filter(t => ![1, 2, 3, 4, 5].includes(t)).join(','));
ok('五級都有成就', [1, 2, 3, 4, 5].every(t => r.tiers.includes(t)));
ok('等級名字:銅銀金鑽石傳說,成就頁和徽章用同一組', r.names === '銅銀金鑽石傳說' && r.same, r.names);
const legends = r.keys.filter(k => k[1] === 5);
ok('傳說級每一個都有自己的專屬框(不是共用的起源之光)', legends.every(([id, , k]) => k === 'L-' + id), legends.map(k => k.join(':')).join(' '));
ok('沒登記的傳說成就用起源之光', r.legendFallback === 'L-f100');
const miss = [...new Set(r.files)].filter(f => !existsSync(root + f));
ok('每一個成就的外框圖檔都在(' + new Set(r.files).size + ' 張)', miss.length === 0, miss.join(', '));
const svgs = readdirSync(root + 'assets/frames').filter(f => f.endsWith('.svg'));
const badSvg = svgs.filter(f => { const s = read('assets/frames/' + f); return !s.startsWith('<svg') || !s.includes('viewBox="24 24 192 192"') || /href="http|xlink:href="(?!#)|<script|<image/.test(s); });
ok('外框圖都是同一個裁切、沒有外部連結或程式', badSvg.length === 0, badSvg.join(', '));
ok('傳說框分層:光暈、會轉的圈、本體、眨眼,另有疊好的一張', r.hLegend === 'true,true,true,true,true,true', r.hLegend);
ok('小圖示只放一張疊好的圖,可以帶 title', r.hFlat === 'true,true,true,true,true,true', r.hFlat);
ok('手繪插畫登記後改用插畫(走美術倉庫),不用程式畫的', r.painted === 'true,true,true', r.painted);
ok('卡牌收藏的統計有「收齊幾包」', r.cardsFull);

const use = { 'js/arcade/07-achievements.js': 1, 'js/feature-badges.js': 2, 'js/student/10-badges.js': 2 };
const notUsed = Object.entries(use).filter(([f, n]) => (read(f).match(/TierFrame\.html\(/g) || []).length < n || /class="ach-badge tier-/.test(read(f))).map(([f]) => f);
ok('成就頁、徽章牆、老師總覽都改用外框元件', notUsed.length === 0, notUsed.join(', '));
ok('房間 3D 徽章牆畫外框圖', /TierFrame\.image\(/.test(read('js/feature-petroom-themes.js')));
const html = read('index.html');
ok('index.html 先載外框再載徽章,也載了外框樣式', html.indexOf('feature-tier-frames.js') > 0 && html.indexOf('src="js/feature-tier-frames.js') < html.indexOf('src="js/feature-badges.js') && /css\/tier-frames\.css/.test(html));
const css = read('css/tier-frames.css');
ok('外框樣式:三檔畫質、還沒拿到不動、減少動態效果不動', /\[data-tf="low"\]/.test(css) && /\[data-tf="mid"\]/.test(css) && /\[data-tf="high"\]/.test(css) && /is-got\) \.tf \*/.test(css) && /prefers-reduced-motion/.test(css));
ok('動畫只動 transform 和 opacity', [...css.matchAll(/@keyframes[^{]+\{([^@]*?)\}\s*\n/g)].every(m => !/(width|height|left|top|filter|box-shadow)\s*:/.test(m[1])));
ok('沒有 console.error', errs.length === 0, errs.slice(0, 3).join(' | '));

process.exit(report('成就等級外框', lines, []) ? 0 : 1);
