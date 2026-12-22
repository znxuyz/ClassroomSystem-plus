/* 3.15.0 操作方式:鍵盤動作 + 手機平板(左下搖桿、右下一排手牌、右下角放招大圓鈕;3.16.4 起一排,原本是扇形),
   以及圖示化的操作說明(第一次出發一頁一個動作、備戰「操作」頁、遊戲設定 → 操作說明)。
   不開瀏覽器,用 tests/arcade-vm.mjs。

     node tests/00j-arcade-touch.mjs */
import { report } from './lib.mjs';
import { bootArcade } from './arcade-vm.mjs';
import { readFileSync } from 'node:fs';

const lines = [];
const ok = (n, c, e) => lines.push((c ? '✓ ' : '✗ ') + n + (e ? ' — ' + e : ''));

const { run, loadErr, errs } = bootArcade();
ok('載入沒有錯誤', loadErr.length === 0, loadErr.join('; '));
if (loadErr.length) process.exit(report('手機平板模式與操作說明', lines, []) ? 0 : 1);

const r0 = JSON.parse(await run(`(async () => {
  const G = ArcGame, out = { err: [] };
  const note = (w, e) => out.err.push(w + ' :: ' + ((e && e.message) || e));
  const els = {};
  ArcUI.$ = id => els[id] || (els[id] = __fake(id));
  ArcUI.toast = () => {}; ArcUI.banner = () => {};
  out.ids = ARC_CONTROLS.map(c => c.id).join(',');
  const d = ArcMeta.migrate(Object.assign(ArcMeta.blank(), { control: 'mouse' }));
  out.migrated = d.control;
  ArcMeta.data = ArcMeta.migrate(ArcMeta.blank()); ArcMeta.data.schools = ['rune']; ArcMeta._key = { classId: null, uid: 'guest' };
  ArcMeta.save = () => {};
  try {
    out.ctrlDefault = ArcMeta.ctrl();
    out.setBad = ArcMeta.setCtrl('mouse');
    out.setTouch = ArcMeta.setCtrl('touch') && ArcMeta.ctrl() === 'touch' && ArcMeta.data.control === 'touch';
    ArcMeta.setCtrl('keyboard');
  } catch (e) { note('ctrl', e); }

  try {
    await G.start(__fake('host'), { stats: ArcMeta.startStats(), school: 'rune', schools: ['rune'], picked: true, floor: 1, control: 'touch',
      onSave: () => {}, onFloorEnd: () => ({ dust: 0, got: [] }) });
    G.W = 40; G.H = 40; G.pillars = [];
    G.enemies.slice().forEach(e => G.removeMesh(e)); G.enemies.length = 0;
    G.phase = 'explore'; G.paused = false;
    /* 搖桿往右 → +x;往上 → -z;推不到兩成不動 */
    G.p.x = 0; G.p.z = 0; G.p.dash = null; G.p.buffs = [];
    G.joy = { x: 1, y: 0 }; for (let i = 0; i < 15; i++) G.updatePlayer ? G.updatePlayer(1 / 30) : G.update(1 / 30);
    out.right = G.p.x; out.rightZ = Math.abs(G.p.z);
    G.p.x = 0; G.p.z = 0;
    G.joy = { x: 0, y: -1 }; for (let i = 0; i < 15; i++) G.updatePlayer ? G.updatePlayer(1 / 30) : G.update(1 / 30);
    out.up = G.p.z;
    G.p.x = 0; G.p.z = 0;
    G.joy = { x: 0.1, y: 0.1 }; for (let i = 0; i < 15; i++) G.updatePlayer ? G.updatePlayer(1 / 30) : G.update(1 / 30);
    out.dead = Math.hypot(G.p.x, G.p.z);
    G.joy = null;
    /* 瞄準:拖曳的方向優先,沒拖就自動找最近的怪 */
    const e = G.spawnAt({ x: 0, z: 5 }, 'wisp', { delay: 0 }); e.spawn = 0;
    G._touchAim = 1.234;
    out.aimDrag = G.aim();
    G._touchAim = null;
    out.aimAuto = G.aim();
    /* 手機平板的手牌:每張都用 pointerdown 選 */
    if (!ArcUI.root) ArcUI.root = __fake("arcRoot");
    ArcUI.refreshHand();
    const h = String(els.arcHand.innerHTML || '');
    out.fanN = (h.match(/ data-i="/g) || []).length;
    out.tapDown = (h.match(/onpointerdown="ArcUI.tapCard/g) || []).length; out.tapClick = /onclick="ArcGame.toggleSel/.test(h);
    const s0 = G.sel.length; ArcUI.tapCard({ preventDefault() {}, stopPropagation() {} }, 0); out.tapSel = G.sel.length - s0; G.sel = [];
    out.hand = G.hand.length;
    out.keys = String(els.arcKeys.textContent || '');
    out.castLbl = String(els.arcBigCastLbl.textContent || '');
    /* 鍵盤動作:照舊用 click */
    G.opt.control = 'keyboard';
    ArcUI.refreshHand();
    out.kbFan = (String(els.arcHand.innerHTML || '').match(/onpointerdown=/g) || []).length;
    G.opt.control = 'touch';
  } catch (e) { note('遊戲', e); }

  /* 遊戲設定 → 操作說明:Esc 回到設定 */
  try {
    const seen = {};
    const om = ArcUI.openModal;
    ArcUI.openModal = function (kind, html) { seen[kind] = html; return om.apply(this, arguments); };
    ArcUI.settings();
    out.setHas = ['操作方式', '操作說明', '鍵盤動作', '手機平板'].filter(t => !(seen.settings || '').includes(t));
    out.setMouse = /滑鼠戰術/.test(seen.settings || '');
    ArcUI.showControls();
    out.ctlModal = ArcUI._modal;
    out.ctlHas = ['看懂戰鬥畫面', '搖桿', '手牌和放招鈕', '其他按鍵'].filter(t => !(seen.controls || '').includes(t));
    ArcUI.togglePause();
    out.ctlEsc = ArcUI._modal;
    ArcUI.closeModal(); G.paused = false;
    ArcUI.openModal = om;
  } catch (e) { note('設定', e); }

  /* 大廳:備戰「操作」頁與第一次出發的說明 */
  try {
    const tab = ArcLobby.controlTab();
    out.tabHas = ['鍵盤動作', '手機平板', '看懂戰鬥畫面', '其他按鍵', '看到這些代表什麼'].filter(t => !tab.includes(t));
    out.tabMouse = /滑鼠戰術|右鍵/.test(tab);
    const kb = ArcLobby.ctrlGuideHtml('keyboard'), tp = ArcLobby.ctrlGuideHtml('touch');
    out.kbPins = (kb.match(/<li>/g) || []).length;
    out.tpPins = (tp.match(/<li>/g) || []).length;
    out.kbEsc = kb.includes('Esc'); out.tpEsc = tp.includes('Esc');
    ArcMeta.setCtrl('touch');
    const help = ArcLobby.ctrlHelpHtml();
    out.pages = (help.match(/class="arc-ctrl-page is-/g) || []).length;
    out.helpTouch = help.includes('推左下的搖桿') && help.includes('點右下角的大圓鈕') && help.includes('點右下那一排牌');
    ArcMeta.setCtrl('keyboard');
    out.pics = ['joy', 'row', 'btn'].map(k => /<svg[^>]*>.+<\\/svg>/s.test(ArcLobby.ctrlPic({ kind: k })) ? '' : k).join('');
  } catch (e) { note('大廳', e); }
  return JSON.stringify(out);
})()`));
const r = Object.assign({ keys: "", setHas: [], ctlHas: [], tabHas: [], castLbl: "", pics: "?" }, r0);
if (r.err.length) console.log(r.err);

ok('操作方式只剩鍵盤動作、手機平板', r.ids === 'keyboard,touch', r.ids);
ok('舊存檔的滑鼠戰術換成鍵盤動作', r.migrated === 'keyboard', r.migrated);
ok('電腦上沒選過 = 鍵盤動作', r.ctrlDefault === 'keyboard', r.ctrlDefault);
ok('不認得的操作方式存不進去', r.setBad === false);
ok('換成手機平板記在這台裝置', r.setTouch === true);
ok('搖桿往右推 → 往右走', r.right > 1 && r.rightZ < 0.01, `x=${r.right} z=${r.rightZ}`);
ok('搖桿往上推 → 往畫面上方走(-z)', r.up < -1, `z=${r.up}`);
ok('搖桿推不到兩成不動', r.dead < 0.01, `${r.dead}`);
ok('按住放招鈕拖曳 → 朝拖的方向', Math.abs(r.aimDrag - 1.234) < 1e-9, `${r.aimDrag}`);
ok('點一下 → 自動對準最近的怪', Math.abs(r.aimAuto) < 0.01, `${r.aimAuto}`);
ok('手機平板:每張手牌都畫出來', r.fanN === r.hand && r.hand >= 5, `${r.fanN}/${r.hand}`);
ok('手機平板的按鍵說明講搖桿與大圓鈕', r.keys.includes('搖桿') && r.keys.includes('大圓鈕'), r.keys);
ok('大圓鈕寫放招', r.castLbl === '放招', r.castLbl);
ok('手機平板點牌用 pointerdown(按著搖桿也點得到),不用 click', r.tapDown === r.hand && !r.tapClick && r.tapSel === 1, `${r.tapDown}/${r.hand} click=${r.tapClick} sel=${r.tapSel}`);
ok('鍵盤動作的手牌照舊用 click', r.kbFan === 0, `${r.kbFan}`);
ok('遊戲設定有操作方式與操作說明,沒有滑鼠戰術', !r.setHas.length && !r.setMouse, r.setHas.join(','));
ok('遊戲設定 → 操作說明打得開、圖都在', r.ctlModal === 'controls' && !r.ctlHas.length, r.ctlModal + ' ' + r.ctlHas.join(','));
ok('操作說明按 Esc 回到設定', r.ctlEsc === 'settings', r.ctlEsc);
ok('備戰「操作」頁:兩張卡 + 畫面說明 + 其他按鍵 + 提示', !r.tabHas.length && !r.tabMouse, r.tabHas.join(','));
ok('戰鬥畫面說明:鍵盤 6 號、手機平板 7 號', r.kbPins === 6 && r.tpPins === 7, `${r.kbPins}/${r.tpPins}`);
ok('手機平板的說明不提 Esc,鍵盤的有', r.kbEsc && !r.tpEsc);
ok('第一次出發的說明一頁一個動作(4 頁)', r.pages === 4, `${r.pages}`);
ok('手機平板的說明頁講搖桿與大圓鈕', r.helpTouch === true);
ok('搖桿、一排手牌、大圓鈕都畫得出小圖', r.pics === '', r.pics);
ok('沒有例外', !r.err.length, r.err.join(' | '));
const css = readFileSync(new URL('../css/arcade.css', import.meta.url), 'utf8');
ok('備戰的分頁列不會被長內容擠掉(flex: none)', /\.arc-home-tabs \{[^}]*flex: none/.test(css) && /\.arc-home-prep-head \{[^}]*flex: none/.test(css));
ok('視窗開著時搖桿、手牌、大圓鈕、招式名稱都收起來', /\.has-modal \.arc-joy[\s\S]{0,200}\.has-modal \.arc-bigcast[\s\S]{0,200}\.has-modal \.arc-hand[\s\S]{0,200}\.has-modal \.arc-recipe \{ display: none/.test(css));
ok('視窗在觸控按鈕上面(z-index)', /\.arc-modal \{\s*position: absolute; inset: 0; z-index: 20/.test(css));
ok('觸控按鈕大小從短邊算、有上下限', /--tu: min\(var\(--vw1\), var\(--vh1\)\)/.test(css) && /--tc-s: clamp\(64px, calc\(var\(--tu\) \* 19\), 120px\)/.test(css) && /--tc-joy: clamp\(/.test(css) && /--tc-cw: min\(clamp\(/.test(css));
ok('手牌是右下一排:flex、不轉角度、在大圓鈕左邊', /\.arc-root\.is-touch \.arc-hand \{[^}]*display: flex[^}]*right: calc\(var\(--tc-r\) \+ var\(--tc-s\) \* 1\.2\)/.test(css) && !/rotate: var\(--rot\)/.test(css));
ok('牌寬至少 48px、一排擺不下會縮(看張數 --fn)', /--tc-cw: min\(clamp\(48px/.test(css) && /var\(--fn, 5\) \* 1\.12/.test(css));
ok('直拿時一排牌放在搖桿上面', /@media \(orientation: portrait\)[\s\S]{0,600}\.arc-hand \{ left: var\(--tc-l\)/.test(css));
ok('大廳的主要按鈕在下緣,不擋守護神獸', /\.arc-home-head \.arc-home-go \{ margin-top: auto/.test(css));
/* 3.18.2 轉向:1% 的寬高由 ArcViewport 量(iOS 的 vh 比畫面高),沒有 JS 時退回 dvh / vh */
ok('畫面 1% 寬高由 ArcViewport 量、退路 dvh / vh', /:root \{ --vw1: 1vw; --vh1: 1vh; \}/.test(css) && /--vh1: 1dvh/.test(css) && !/min\(1vw, 1vh\)/.test(css));
ok('大廳與戰鬥抬頭顯示也從短邊縮放', /\.arc-home, \.arc-root \{\s*--tu: min\(var\(--vw1\), var\(--vh1\)\)/.test(css) && /--dock-w: clamp\(/.test(css) && /\.arc-icon-btn \{ width: clamp\(/.test(css));
ok('沒有 console.error', !errs.length, errs.slice(0, 3).join(' | '));

process.exit(report('手機平板模式與操作說明', lines, []) ? 0 : 1);
