/* 3.15.0 操作方式:鍵盤動作 + 手機平板(左下搖桿、右下扇形手牌、中間放招大圓鈕),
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
    /* 扇形手牌:每張牌都有位置,0 號在左邊、最後一張在上面 */
    if (!ArcUI.root) ArcUI.root = __fake("arcRoot");
    ArcUI.refreshHand();
    const h = String(els.arcHand.innerHTML || '');
    out.fanN = (h.match(/--fx:/g) || []).length;
    out.hand = G.hand.length;
    out.first = ArcUI.fanPos(0, 5); out.last = ArcUI.fanPos(4, 5);
    out.keys = String(els.arcKeys.textContent || '');
    out.castLbl = String(els.arcBigCastLbl.textContent || '');
    /* 鍵盤動作:沒有扇形位置,手牌照舊排一排 */
    G.opt.control = 'keyboard';
    ArcUI.refreshHand();
    out.kbFan = (String(els.arcHand.innerHTML || '').match(/--fx:/g) || []).length;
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
    out.ctlHas = ['看懂戰鬥畫面', '搖桿', '扇形手牌', '其他按鍵'].filter(t => !(seen.controls || '').includes(t));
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
    out.helpTouch = help.includes('推左下的搖桿') && help.includes('點中間的大圓鈕');
    ArcMeta.setCtrl('keyboard');
    out.pics = ['joy', 'fan', 'btn'].map(k => /<svg[^>]*>.+<\\/svg>/s.test(ArcLobby.ctrlPic({ kind: k })) ? '' : k).join('');
  } catch (e) { note('大廳', e); }
  return JSON.stringify(out);
})()`));
const r = Object.assign({ keys: "", setHas: [], ctlHas: [], tabHas: [], first: "", last: "", castLbl: "", pics: "?" }, r0);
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
ok('手機平板:每張手牌都在扇形上', r.fanN === r.hand && r.hand >= 5, `${r.fanN}/${r.hand}`);
ok('扇形:第一張在大圓鈕左邊、最後一張在上面', /--fx:-0\.99/.test(r.first) && /--fy:-0\.99/.test(r.last), r.first + ' | ' + r.last);
ok('手機平板的按鍵說明講搖桿與大圓鈕', r.keys.includes('搖桿') && r.keys.includes('大圓鈕'), r.keys);
ok('大圓鈕寫放招', r.castLbl === '放招', r.castLbl);
ok('鍵盤動作的手牌沒有扇形位置', r.kbFan === 0, `${r.kbFan}`);
ok('遊戲設定有操作方式與操作說明,沒有滑鼠戰術', !r.setHas.length && !r.setMouse, r.setHas.join(','));
ok('遊戲設定 → 操作說明打得開、圖都在', r.ctlModal === 'controls' && !r.ctlHas.length, r.ctlModal + ' ' + r.ctlHas.join(','));
ok('操作說明按 Esc 回到設定', r.ctlEsc === 'settings', r.ctlEsc);
ok('備戰「操作」頁:兩張卡 + 畫面說明 + 其他按鍵 + 提示', !r.tabHas.length && !r.tabMouse, r.tabHas.join(','));
ok('戰鬥畫面說明:鍵盤 6 號、手機平板 7 號', r.kbPins === 6 && r.tpPins === 7, `${r.kbPins}/${r.tpPins}`);
ok('手機平板的說明不提 Esc,鍵盤的有', r.kbEsc && !r.tpEsc);
ok('第一次出發的說明一頁一個動作(4 頁)', r.pages === 4, `${r.pages}`);
ok('手機平板的說明頁講搖桿與大圓鈕', r.helpTouch === true);
ok('搖桿、扇形、大圓鈕都畫得出小圖', r.pics === '', r.pics);
ok('沒有例外', !r.err.length, r.err.join(' | '));
const css = readFileSync(new URL('../css/arcade.css', import.meta.url), 'utf8');
ok('備戰的分頁列不會被長內容擠掉(flex: none)', /\.arc-home-tabs \{[^}]*flex: none/.test(css) && /\.arc-home-prep-head \{[^}]*flex: none/.test(css));
ok('沒有 console.error', !errs.length, errs.slice(0, 3).join(' | '));

process.exit(report('手機平板模式與操作說明', lines, []) ? 0 : 1);
