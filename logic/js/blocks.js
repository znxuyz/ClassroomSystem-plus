// 官方 scratch-blocks 的設定、工具箱，以及「積木 ⇄ 語法樹」互轉
import * as B from '../vendor/scratch-blocks/main.js';
import { SPEC, CATS, MENUS, REPLACED, opOf, isInput, isBody } from './spec.js?v=20261222h';
import { h } from './dom.js?v=20261222h';
export { B };

B.ScratchMsgs.setLocale('zh-tw');
const T = (key) => B.Msg[key] ?? key;
const HAT = 'event_whenflagclicked';
const MEDIA = 'vendor/scratch-blocks/media/';

// 比賽用積木：官方套件沒有的幾塊，用同一套積木引擎自己定義
const val = (name, check) => ({ type: 'input_value', name, ...(check && { check }) }), drop = (menu) => ({ type: 'field_dropdown', name: 'OP', options: MENUS[menu] });
const define = (type, message0, args0, extensions, more) => ({ type, message0, args0, extensions, ...more });
B.common.defineBlocksWithJsonArray([
  define('contest_debug', '輸出至訊息視窗 %1', [val('MESSAGE')], ['colours_looks', 'shape_statement']),
  define('contest_answer', T('SENSING_ANSWER'), [], ['colours_sensing', 'output_string']),
  define('contest_loop', '重複 %1 %2', [drop('loop'), val('CONDITION', 'Boolean')], ['colours_control', 'shape_statement'], { message1: '%1', args1: [{ type: 'input_statement', name: 'SUBSTACK' }] }),
  define('contest_flow', '%1', [drop('flow')], ['colours_control', 'shape_end']),
  define('contest_bool', '%1', [drop('bool')], ['colours_operators', 'output_boolean']),
  define('contest_compare', '%1 %2 %3', [val('OPERAND1'), drop('compare'), val('OPERAND2')], ['colours_operators', 'output_boolean']),
  define('contest_logic', '%1 %2 %3', [val('OPERAND1', 'Boolean'), drop('logic'), val('OPERAND2', 'Boolean')], ['colours_operators', 'output_boolean']),
  define('contest_arithmetic', '%1 %2 %3', [val('NUM1'), drop('arith'), val('NUM2')], ['colours_operators', 'output_number']),
  define('contest_length', '取得 %1 的長度', [val('STRING')], ['colours_operators', 'output_number']),
]);

// Scratch 的分類顏色
const COLOURS = {
  motion: ['#4C97FF', '#4280D7', '#3373CC'], looks: ['#9966FF', '#855CD6', '#774DCB'], sounds: ['#CF63CF', '#C94FC9', '#BD42BD'],
  control: ['#FFAB19', '#EC9C13', '#CF8B17'], event: ['#FFBF00', '#E6AC00', '#CC9900'], sensing: ['#5CB1D6', '#47A8D1', '#2E8EB8'],
  pen: ['#0fBD8C', '#0DA57A', '#0B8E69'], operators: ['#59C059', '#46B946', '#389438'], data: ['#FF8C1A', '#FF8000', '#DB6E00'],
  data_lists: ['#FF661A', '#FF5500', '#E64D00'], more: ['#FF6680', '#FF4D6A', '#FF3355'], textField: ['#FFFFFF', '#FFFFFF', '#FFFFFF'],
};
const styles = Object.fromEntries(Object.entries(COLOURS).map(([k, [colourPrimary, colourSecondary, colourTertiary]]) => [k, { colourPrimary, colourSecondary, colourTertiary, colourQuaternary: colourTertiary }]));
const theme = new B.Theme('default', styles);
const THEME_OF = { looks: 'looks', control: 'control', operators: 'operators', variables: 'data', myBlocks: 'more' };

const xml = (s) => String(s).replace(/[<>&"']/g, (c) => `&#${c.charCodeAt(0)};`).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
const def = (a) => (typeof a.def === 'string' && a.def.startsWith('@') ? a.def.slice(1).replace(/^\w+/, (k) => T(k)) : String(a.def));
function shadow(a, value) {
  const number = a.shadow !== 'text' && (value === '' || (value.trim() !== '' && Number.isFinite(Number(value))));
  return number ? `<shadow type="${a.shadow}"><field name="NUM">${xml(value)}</field></shadow>` : `<shadow type="text"><field name="TEXT">${xml(value)}</field></shadow>`;
}

function toolbox() {
  const block = (op) => `<block type="${SPEC[op].type}">${SPEC[op].args.some((a) => a.type === 'pick') ? `<field name="OP">${op}</field>` : ''}${SPEC[op].args.filter((a) => a.shadow).map((a) => `<value name="${a.slot}">${shadow(a, def(a))}</value>`).join('')}</block>`;
  const items = {
    special: ['ask', 'answer', 'say'],
    looks: ['debug'],
    control: ['if', 'ifelse', 'repeat', 'while', 'until', 'break'],
    operators: ['bool', 'eq', 'and', 'not', 'add', 'random', 'mod', 'round', 'math', 'join', 'letter', 'length', 'contains'],
  };
  return `<xml>${Object.entries(CATS).map(([id, msg]) => {
    const [c, , c3] = COLOURS[THEME_OF[id]] ?? ['#EF4444', '', '#DC2626'];
    const custom = { variables: ' custom="VARIABLE"', myBlocks: ' custom="PROCEDURE"' }[id] ?? '';
    const body = (id === 'special' ? `<block type="${HAT}"/>` : '') + (items[id] ?? []).map(block).join('');
    return `<category name="${msg}" toolboxitemid="${id}" colour="${c}" secondaryColour="${c3}"${custom}>${body}</category>`;
  }).join('')}</xml>`;
}

const common = () => ({
  theme, media: MEDIA, comments: true, collapse: false, sounds: false, trashcan: false, modalInputs: false,
  grid: { spacing: 40, length: 2, colour: '#ddd' }, move: { wheel: true, drag: true, scrollbars: true },
});
export function injectEditor(el) {
  // 和官方一樣,變數和清單在同一類。沒有舞台,所以不放顯示和隱藏
  const dataBlocks = () => B.ScratchVariables.getVariablesCategory(ws).filter((x) => !/^data_(show|hide)/.test(x.getAttribute('type') ?? ''));
  const ws = B.inject(el, { ...common(), toolbox: '<xml><category name="專用"></category></xml>', maxInstances: { [HAT]: 1 }, zoom: { controls: true, wheel: true, pinch: true, startScale: 0.675 } });
  // 右鍵刪除函式定義時,也要先檢查有沒有正在使用(套件只有 Delete 鍵會檢查)
  const del = B.ContextMenuRegistry.registry.getItem('blockDelete');
  if (del && !del.checked) { const run = del.callback; del.checked = true; del.callback = (scope, ...rest) => (scope.block?.checkAndDelete ? scope.block.checkAndDelete() : run(scope, ...rest)); }
  ws.registerToolboxCategoryCallback('VARIABLE', dataBlocks);
  ws.registerToolboxCategoryCallback('PROCEDURE', B.ScratchProcedures.getProceduresCategory);
  ws.getFlyout().setRecyclingEnabled(false); // 「重複 當」和「重複 直到」型別相同，回收再用會混在一起
  ws.updateToolbox(toolbox()); // 分類的內容要先登記，才能放進完整的工具箱
  // 變數和清單旁的勾選框預設勾選；試跑時只顯示勾選的
  const flyout = ws.getFlyout(), off = new Set();
  const isData = (b) => b.type === 'data_variable' || b.type === 'data_listcontents';
  const sync = () => { for (const b of flyout.getWorkspace().getTopBlocks()) if (isData(b)) flyout.setCheckboxState(b.id, !off.has(b.id)); };
  flyout.getWorkspace().addChangeListener((e) => {
    if (e.element !== 'checkbox') return;
    const b = flyout.getWorkspace().getBlockById(e.blockId);
    if (b && isData(b)) off[e.newValue ? 'delete' : 'add'](b.id);
  });
  const key = (v) => (v.getType() === 'list' ? 'l:' : 'v:') + v.getName();
  ws.monitors = {
    hidden: () => new Set(ws.getVariableMap().getAllVariables().filter((v) => off.has(v.getId())).map(key)),
    setHidden(keys) { for (const v of ws.getVariableMap().getAllVariables()) off[keys.has(key(v)) ? 'add' : 'delete'](v.getId()); sync(); },
  };
  // 變數、清單、函式有增減時，更新工具箱
  let timer;
  const refresh = () => { clearTimeout(timer); timer = setTimeout(() => { const tb = ws.getToolbox(); if (!ws.rendered || !tb) return; tb.runAfterRerender(sync); tb.forceRerender(); }, 30); };
  const E = B.Events, isProto = (x) => x === 'procedures_prototype' || x === 'procedures_definition';
  ws.addChangeListener((e) => {
    if ([E.VAR_CREATE, E.VAR_RENAME, E.VAR_DELETE].includes(e.type)) refresh();
    if (e.type === E.BLOCK_CREATE || e.type === E.BLOCK_DELETE) { if (/procedures_|event_whenflag/.test(JSON.stringify(e.json ?? e.oldJson ?? ''))) refresh(); }
    if (e.type === E.BLOCK_CHANGE && e.element === 'mutation' && isProto(ws.getBlockById(e.blockId)?.type)) refresh();
  });
  ws.refreshPalette = refresh;
  return ws;
}
export const injectViewer = (el) => B.inject(el, { ...common(), readOnly: true, zoom: { controls: true, startScale: 0.6 } });

// ---- 對話框:版面、顏色和文字照官方 Scratch 3 ----
// 不用瀏覽器內建的 alert / confirm / prompt:它們會讓全螢幕結束,作答就作廢了
let boxes = 0;
function scratchBox(title, body, { cls = '', ok, cancel = true, onclose }) {
  const id = 'sc-title-' + ++boxes, shut = () => box.close();
  const box = h('dialog', { class: 'sc-box ' + cls, 'aria-labelledby': id, onclose: () => { onclose?.(); box.remove(); } },
    h('div', { class: 'sc-head' }, h('h2', { id }, title), h('button', { type: 'button', class: 'sc-x', 'aria-label': '關閉', onclick: shut })),
    h('form', { class: 'sc-body', onsubmit: (e) => { e.preventDefault(); ok(); shut(); } }, body,
      h('div', { class: 'sc-btns' }, cancel && h('button', { type: 'button', onclick: shut }, '取消'), h('button', { class: 'sc-ok' }, '確定'))));
  // 在框裡打字時,按鍵不要傳到後面的積木
  box.addEventListener('keydown', (e) => e.stopPropagation());
  document.body.append(box); box.showModal();
  return box;
}
function ask(title, text, { value, scope, cancel, done }) {
  const input = value === undefined ? null : h('input', { type: 'text', class: 'sc-input', value, maxlength: 40, autocomplete: 'off', spellcheck: 'false', 'aria-label': text || title });
  const option = (v, label, on) => h('label', {}, h('input', { type: 'radio', name: 'sc-scope', value: v, checked: on }), label);
  let result = null;
  const box = scratchBox(title, [text && h('p', { class: 'sc-label' }, text), input, scope && h('div', { class: 'sc-scope' }, option('global', '適用於所有角色', true), option('local', '僅適用當前角色'))],
    { cancel, ok: () => { result = input ? input.value.trim() : true; }, onclose: () => done(result) });
  if (input) { input.focus(); input.select(); } else box.querySelector('.sc-ok').focus();
}
B.dialog.setAlert((text, done) => ask('Scratch', text, { cancel: false, done: () => done?.() }));
// 套件裡有幾處直接叫瀏覽器的 alert(例如刪除還在使用的積木),只把這幾句接過來
const native = window.alert.bind(window);
window.alert = (text) => (text === T('PROCEDURE_USED') ? ask('Scratch', text, { cancel: false, done() {} }) : native(text));
B.dialog.setConfirm((text, done) => ask('Scratch', text, { done: (ok) => done(!!ok) }));
B.dialog.setPrompt((text, value, done) => ask('Scratch', text, { value: value ?? '', done }));
B.ScratchVariables.setPromptHandler((message, value, done, title) => {
  // 只有一個角色,所以兩種適用範圍的效果相同;重新命名時官方也不顯示
  const scope = title === T('VARIABLE_MODAL_TITLE') || title === T('LIST_MODAL_TITLE');
  ask(title || message, title ? message : '', { value: value ?? '', scope, done: (v) => done(v ?? '', [], {}) });
});
// 「建立一個積木」
B.ScratchProcedures.externalProcedureDefCallback = (mutation, done) => {
  const area = h('div', { class: 'proc-area' });
  let result = null, ws = null;
  const PIC = {
    round: '<rect x="2" y="8" width="96" height="44" rx="22" fill="#ff6680" stroke="#ff3355" stroke-width="2"/><rect x="16" y="16" width="68" height="28" rx="14" fill="#fff" stroke="#ff3355" stroke-width="2"/>',
    hex: '<rect x="2" y="8" width="96" height="44" rx="6" fill="#ff6680" stroke="#ff3355" stroke-width="2"/><path d="M30 16h40l14 14-14 14H30L16 30z" fill="#ff4d6a" stroke="#ff3355" stroke-width="2"/>',
    label: '<rect x="2" y="8" width="96" height="44" rx="6" fill="#ff6680" stroke="#ff3355" stroke-width="2"/><text x="50" y="37" text-anchor="middle" font-size="20" font-weight="700" fill="#fff">text</text>',
  };
  const card = (title, sub, icon, method) => { const p = h('span', { 'aria-hidden': 'true' }); p.innerHTML = `<svg viewBox="0 0 100 60" width="100" height="60">${PIC[icon]}</svg>`; return h('button', { type: 'button', class: 'proc-card', onclick: () => root[method]() }, p, h('b', {}, title), sub && h('small', {}, sub)); };
  const warp = h('input', { type: 'checkbox', onchange: () => root.setWarp(warp.checked) });
  const main = B.getMainWorkspace();
  const box = scratchBox('建立一個積木', [area, h('div', { class: 'proc-cards' }, card('添加輸入方塊', '數字或文字', 'round', 'addStringNumberExternal'), card('添加輸入方塊', '布林值', 'hex', 'addBooleanExternal'), card('添加說明文字', '', 'label', 'addLabelExternal')),
    h('label', { class: 'sc-check' }, warp, '執行完畢再更新畫面')], { cls: 'proc-dlg',
    ok: () => { B.WidgetDiv.hide(); result = root.mutationToDom(true); },
    onclose: () => { B.WidgetDiv.hide(); if (main) B.getFocusManager().focusTree(main); ws.dispose(); B.common.setParentContainer(document.body); B.WidgetDiv.createDom(); B.DropDownDiv.createDom(); if (main) B.common.setMainWorkspace(main); if (result) done(result); } });
  // 積木的文字輸入框預設放在 body,會被對話框蓋住,所以先移進對話框
  B.common.setParentContainer(box);
  B.WidgetDiv.createDom(); B.DropDownDiv.createDom();
  ws = B.inject(area, { theme, media: MEDIA, comments: false, sounds: false, trashcan: false, modalInputs: false, scrollbars: true, zoom: { controls: false, wheel: false, startScale: 0.9 } });
  const root = ws.newBlock('procedures_declaration');
  root.setMovable(false); root.setDeletable(false); root.contextMenu = false;
  ws.addChangeListener(() => {
    root.onChangeFn();
    const m = ws.getMetrics(), { x, y } = root.getRelativeToSurfaceXY(), s = ws.scale;
    const w = m.viewWidth / s, wide = root.width > w - 20;
    root.moveBy((wide ? w - root.width - 10 : (w - root.width) / 2) - x, (m.viewHeight / s - root.height) / 2 - y);
  });
  root.domToMutation(mutation); root.initSvg(); root.render();
  warp.checked = root.getWarp();
  setTimeout(() => root.focusLastEditor_());
};

// 給提示文字用的積木名稱：官方文字，空格畫成 ◯ 或 ⬡
const slots = (code) => code.replace(/%b/g, '⬡').replace(/%[sn]/g, '◯');
export function label(node) {
  if (node.op === 'call') return slots(node.name);
  if (node.op === 'arg' || node.op === 'argb') return node.N;
  const s = SPEC[node.op];
  if (s.msg === '%1' && (node.V ?? node.L)) return node.V ?? node.L;
  const args = s.args.filter((a) => !isBody(a));
  if (node.op === 'stop') return `${T(s.msg)} ${T(args[0].options[node.M])}`;
  const text = T(s.msg).replace(/%(\d)/g, (_, i) => {
    const a = args[i - 1];
    if (a.type === 'pick') return MENUS[a.menu].find((x) => x[1] === node.op)[0];
    return a.type === 'menu' ? T(a.options[node[a.name]]) : a.type === 'var' || a.type === 'list' ? node[a.name] : a.type === 'bool' ? '⬡' : '◯';
  });
  return (node.op === 'ifelse' ? `${text} ${T('CONTROL_ELSE')}` : text).trim();
}

// ---- 積木 → 語法樹 ----
export function toProgram(ws) {
  const read = (b) => {
    if (b.isShadow() || b.type === 'text' || b.type.startsWith('math_')) return { op: 'lit', v: String(b.getFieldValue('TEXT') ?? b.getFieldValue('NUM') ?? '') };
    if (b.type === 'procedures_call') {
      const kinds = b.getProcCode().match(/%[sbn]/g) ?? [];
      return { op: 'call', id: b.id, name: b.getProcCode(), args: b.argumentIds_.map((x, i) => { const c = b.getInputTargetBlock(x); return c ? read(c) : kinds[i] === '%b' ? { op: 'false' } : { op: 'lit', v: '' }; }) };
    }
    const op = opOf(b.type, b.getField('OP')?.getValue());
    if (!op) throw new Error(`不支援的積木：${b.type}`);
    if (op === 'arg' || op === 'argb') return { op, id: b.id, N: b.getFieldValue('VALUE') };
    const node = { op, id: b.id };
    for (const a of SPEC[op].args) {
      if (a.type === 'pick') continue;
      if (isBody(a)) node[a.name] = chain(b.getInputTargetBlock(a.slot));
      else if (isInput(a)) { const c = b.getInputTargetBlock(a.slot); node[a.name] = c ? read(c) : a.type === 'bool' ? { op: 'false' } : { op: 'lit', v: '' }; }
      else node[a.name] = a.type === 'menu' ? b.getFieldValue(a.slot) : b.getField(a.slot).getText();
    }
    return node;
  };
  const chain = (b) => { const out = []; for (; b; b = b.getNextBlock()) out.push(read(b)); return out; };
  const top = ws.getTopBlocks(true), hat = top.find((b) => b.type === HAT);
  return {
    hasHat: !!hat, main: chain(hat?.getNextBlock() ?? null),
    procs: top.filter((b) => b.type === 'procedures_definition').map((d) => {
      const m = d.getInputTargetBlock('custom_block');
      return { name: m.getProcCode(), params: [...m.displayNames_], body: chain(d.getNextBlock()) };
    }),
  };
}

// ---- 語法樹 → 積木 XML。limit：只顯示前幾個積木（參考解答逐步顯示） ----
export function toXml(prog, limit = Infinity) {
  const vars = new Map();
  const field = (slot, name, type) => { const k = `${type}/${name}`; if (!vars.has(k)) vars.set(k, { name, type, id: `v${type}_${name}` }); return `<field name="${slot}" id="${xml(vars.get(k).id)}" variabletype="${type}">${xml(name)}</field>`; };
  const kinds = (code) => (code.match(/%[sbn]/g) ?? []);
  const argId = (p, i) => `arg_${p.name}_${i}`;
  let left = limit;
  const value = (slot, e, a) => (e.op === 'false' ? '' : `<value name="${xml(slot)}">${a.type === 'bool' ? '' : shadow(a, e.op === 'lit' ? e.v : def(a))}${e.op === 'lit' ? '' : build(e)}</value>`);
  function build(e, next = '', pos = '') {
    const wrap = (type, inner) => `<block type="${type}"${pos}>${inner}${next && `<next>${next}</next>`}</block>`;
    if (e.op === 'arg' || e.op === 'argb') return wrap(SPEC[e.op].type, `<field name="VALUE">${xml(e.N)}</field>`);
    if (e.op === 'call') {
      const p = prog.procs.find((x) => x.name === e.name) ?? { name: e.name };
      const ks = kinds(e.name);
      return wrap('procedures_call', `<mutation proccode="${xml(e.name)}" argumentids="${xml(JSON.stringify(ks.map((_, i) => argId(p, i))))}" warp="false"/>` + e.args.map((x, i) => value(argId(p, i), x, { type: ks[i] === '%b' ? 'bool' : 'text', shadow: 'text', def: '' })).join(''));
    }
    // 先處理格子，再處理內層，內層的積木才會照順序算進 limit
    const s = SPEC[e.op];
    const inner = s.args.map((a) => {
      if (isInput(a)) return value(a.slot, e[a.name], a);
      if (isBody(a)) { const c = chain(e[a.name]); return c && `<statement name="${a.slot}">${c}</statement>`; }
      if (a.type === 'pick') return `<field name="OP">${e.op}</field>`;
      return a.type === 'menu' ? `<field name="${a.slot}">${xml(e[a.name])}</field>` : field(a.slot, e[a.name], a.type === 'list' ? 'list' : '');
    }).join('');
    return wrap(s.type, inner);
  }
  function chain(list) {
    const shown = [];
    for (const s of list) { if (left <= 0) break; left--; shown.push(countingBuild(s)); }
    return shown.reduceRight((next, make) => make(next), '');
  }
  const countingBuild = (s) => { const base = build(s, '\u0001'); return (next) => (next ? base.replace('\u0001', () => next) : base.replace('<next>\u0001</next>', '')); };
  let y = 30, out = '';
  const at = () => ` x="30" y="${y}"`;
  for (const p of prog.procs) {
    const ks = kinds(p.name), ids = JSON.stringify(ks.map((_, i) => argId(p, i)));
    const args = ks.map((k, i) => `<value name="${xml(argId(p, i))}"><block type="argument_reporter_${k === '%b' ? 'boolean' : 'string_number'}"><field name="VALUE">${xml(p.params[i])}</field></block></value>`).join('');
    const body = chain(p.body);
    out += `<block type="procedures_definition"${at()}><statement name="custom_block"><block type="procedures_prototype"><mutation proccode="${xml(p.name)}" argumentids="${xml(ids)}" argumentnames="${xml(JSON.stringify(p.params))}" argumentdefaults="${xml(JSON.stringify(ks.map((k) => (k === '%b' ? 'false' : ''))))}" warp="false"/>${args}</block></statement>${body && `<next>${body}</next>`}</block>`;
    y += 200 + 70 * statements(p.body);
  }
  const main = chain(prog.main);
  out += `<block type="${HAT}"${at()}>${main && `<next>${main}</next>`}</block>`;
  y += 200 + 70 * statements(prog.main);
  for (const l of prog.loose ?? []) { out += (Array.isArray(l) ? chain(l) : build(l)).replace(/^<block type="(\w+)"/, `<block type="$1"${at()}`); y += 200; }
  return `<xml><variables>${[...vars.values()].map((v) => `<variable type="${v.type}" id="${xml(v.id)}" islocal="false" iscloud="false">${xml(v.name)}</variable>`).join('')}</variables>${out}</xml>`;
}
const statements = (l) => l.reduce((k, s) => k + 1 + (s.op === 'call' ? 0 : SPEC[s.op].args.filter(isBody).reduce((m, a) => m + statements(s[a.name]), 0)), 0);
export const countStatements = (prog) => statements(prog.main) + prog.procs.reduce((k, p) => k + statements(p.body), 0);
export const EMPTY = `<xml><block type="${HAT}" x="40" y="40"/></xml>`;

export function load(ws, text) {
  const dom = B.utils.xml.textToDom(text);
  // 以前存檔裡的官方積木，換成對應的比賽用積木（輸入欄位名稱相同）
  for (const el of dom.querySelectorAll('block')) {
    const to = REPLACED[el.getAttribute('type')];
    if (!to) continue;
    el.setAttribute('type', to[0]);
    if (to[1]) { const f = B.utils.xml.createElement('field'); f.setAttribute('name', 'OP'); f.textContent = to[1]; el.prepend(f); }
  }
  B.Events.disable();
  try { B.clearWorkspaceAndLoadFromXml(dom, ws); } finally { B.Events.enable(); }
  ws.clearUndo();
  ws.refreshPalette?.();
}
export const save = (ws) => B.utils.xml.domToText(B.Xml.workspaceToDom(ws));
// 送給老師端的程式:拿掉積木的 id,一題通常不到 2 KB
export const pack = (prog) => JSON.stringify({ main: prog.main, procs: prog.procs }, (k, v) => (k === 'id' ? undefined : v));
