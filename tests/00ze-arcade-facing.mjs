/* 3.93.1 特效朝向(使用者 1/1:「部分技能特效展示的朝向並沒有正確」「柱狀技能特效會出現兩根(多一根殘影)」「所有流派都要檢查並修正」)
   ────────────────────────────────────────────
     · 六派 227 招,各朝三個方向放:龍頭、神獸、武器要跟著轉,尖端不能朝後,位置不能算成 NaN(tools/audit-facing.mjs)
     · 直線光束的招,新版和「原本的」特效都不能多出一根不在傷害線上的(tools/audit-beams.mjs,斜的方向放)
     · 程式裡不能再出現那幾種寫錯的樣子:
         1. 用「場地中心 − 主角」算方向 —— 場地跟著主角走時永遠是 0 = 正下方(燭龍的龍頭和第二根光束)
         2. 平躺的圖 rotation.z = -角度 —— 正上下左右看不出來,斜的方向左右相反
         3. 同時往前傾又轉向,卻沒寫轉的順序 'YXZ' —— 往畫面下方倒,不是往自己的前方倒
     · 遺物等級標籤有自己的樣式,不跟音效特效滑桿共用 class(共用過一次,變成一條空白的大色塊)
     node tests/00ze-arcade-facing.mjs */
import { readdirSync, readFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { report } from './lib.mjs';

const lines = [], ok = (n, c, e) => lines.push((c ? '✓ ' : '✗ ') + n + (e != null && e !== '' ? ' — ' + e : ''));
const root = new URL('../', import.meta.url).pathname;
const files = readdirSync(root + 'js/arcade').filter(f => /^04.*\.js$/.test(f)).map(f => [f, readFileSync(root + 'js/arcade/' + f, 'utf8')]);

/* 1 */
{ const bad = []; for (const [f, s] of files) s.split('\n').forEach((l, i) => { if (/Math\.atan2\(z\.x - (h|G\.p|H\(\)|hero)\.x/.test(l) && !/zoneA/.test(l)) bad.push(f + ':' + (i + 1)); });
  ok('場地的方向都走 X.zoneA(不直接用場地中心減主角)', !bad.length, bad.join('、')); }
/* 2 */
{ const bad = []; for (const [f, s] of files) s.split('\n').forEach((l, i) => { if (/rotation\.set\(-Math\.PI \/ 2, 0, -\s*(a|ang|face\(\)|o\.ang|h\.a|dir)\b(?!\w)/.test(l) || (/rotation\.x = -Math\.PI \/ 2/.test(l) && /rotation\.z = -\s*(a|ang|o\.ang|h\.a|dir)\b/.test(l))) bad.push(f + ':' + (i + 1)); });
  ok('平躺的圖沒有左右相反的角度(rotation.z = -角度)', !bad.length, bad.join('、')); }
/* 3:rotation.set(傾斜, 方向, …) 沒有寫順序,前面也沒設 rotation.order */
{ const bad = [], free = { '04uCb-aug-alchemy2.js': /Math\.sin\(a\) \* 0\.5, a, Math\.cos\(a\) \* 0\.5/, '04w4-fx3-world.js': /R\(\) - 0\.5\) \* 0\.9, a,/ };   // 亂插的晶簇、碎石:沒有前後
  for (const [f, s] of files) { const L = s.split('\n'); L.forEach((l, n) => {
    const re = /([\w$][\w$.[\]]*)\.rotation\.set\(/g; let m; while ((m = re.exec(l))) {
      let i = re.lastIndex, d = 1; const a = ['']; for (; i < l.length && d; i++) { const c = l[i]; if ('([{'.includes(c)) d++; if (')]}'.includes(c)) { d--; if (!d) break; } if (c === ',' && d === 1) a.push(''); else a[a.length - 1] += c; }
      const [x, y] = a.map(v => v.trim()); if (a.length !== 3 || x === '0' || /^-?Math\.PI$/.test(x)) continue;
      if (!/\b(a|ang|aa|yaw|dir|a0|a1|ry|face|atan2|an|fa)\b|h\.a\b/.test(y)) continue;
      if (free[f] && free[f].test(l)) continue;
      if (new RegExp('\\b' + m[1].replace(/[.$[\]]/g, '\\$&') + '\\.rotation\\.order').test(L.slice(Math.max(0, n - 10), n + 1).join('\n'))) continue;
      bad.push(f + ':' + (n + 1) + ' ' + m[1] + '(' + x.slice(0, 24) + ', ' + y.slice(0, 20) + ')'); } }); }
  ok("往前傾又轉向的物件都寫了順序 'YXZ'", !bad.length, bad.join('、')); }
/* 遺物等級 */
{ const ui = ['05-ui.js', '05d-settle.js', '09-cards.js'].map(f => { try { return readFileSync(root + 'js/arcade/' + f, 'utf8'); } catch (e) { return ''; } }).join('\n'), css = readFileSync(root + 'css/arcade.css', 'utf8');
  ok('遺物等級用自己的標籤 arc-rlv,沒有借滑桿的 arc-lv', /arc-rlv/.test(ui) && !/class="arc-lv[ "]/.test(ui) && /\.arc-rlv/.test(css)); }

/* 實際放一輪(各自開一個程序,同時跑) */
const tool = (f, ...a) => new Promise(r => { const p = spawn(process.execPath, [root + 'tools/' + f, '--check', ...a]); let o = ''; p.stdout.on('data', d => o += d); p.stderr.on('data', d => o += d); p.on('close', c => r({ c, o: o.trim().split('\n').slice(-8).join(' | ') })); });
const J = [
  ['六派 227 招:龍頭、神獸、武器都朝施放方向', 'audit-facing.mjs', '--dirs', '3'],
  ['邊走邊放、六派覺醒全開:一樣朝對方向', 'audit-facing.mjs', '--dirs', '3', '--move', '--awake'],
  ['遺物發動的特效:沒有出錯、沒有朝後', 'audit-facing.mjs', '--dirs', '3', '--relics'],
  ['「原本的」特效:直線光束沒有多一根', 'audit-beams.mjs', '--old'],
  ['特效「高」:直線光束沒有多一根', 'audit-beams.mjs', '--rich', '--face', '-2.6'],
];
for (let i = 0; i < J.length; i += 3) await Promise.all(J.slice(i, i + 3).map(async j => { const r = await tool(...j.slice(1)); ok(j[0], r.c === 0, r.c ? r.o : ''); }));
process.exit(report('特效朝向與多餘的光束', lines, []) ? 0 : 1);
