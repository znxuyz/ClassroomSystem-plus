// 學生端:步道地圖 + 作答(教會守護獸)畫面。學園的資料一律從 LOGIC 拿(見 main.js 和 js/student/11-logic.js)
import { h, $, dialog, toast } from './dom.js?v=20261224zzzj';
import { Machine, RunError, tokens, grade } from './engine.js?v=20261224zzzj';
import { COURSE, COURSE_PROBLEMS as ALL, OPEN, STAGES, after } from './course.js?v=20261224zzzj';
import { WORDS, picture, link } from './words.js?v=20261224zzzj';
import * as BK from './blocks.js?v=20261224zzzj';
import { backdrop, land, spot, SPAN, host, pic, HERO, paw, icon } from './art.js?v=20261224zzzj';
const { B } = BK, app = $('#app'), SK = SoundKit, HOME = window.LOGIC;

const PET = HOME.pet.name;
const worth = (p) => p.score;
const seen = (p) => Math.max(me.hints[p.id] ?? 0, solved(p) ? usedOn(p) : 0), gain = (p) => after(p, seen(p));
const word = (w) => win(WORDS[w].title, [picture(w), ...WORDS[w].text.map((s) => h('p', { class: 'lead' }, s))], 'word');
const rich = (text) => link(text, word);
const inStage = (k) => ALL.filter((p) => p.id.startsWith(k));
const groupOf = (p) => COURSE.find((g) => g.problems.includes(p));
const num = (p) => ALL.indexOf(p), hostOf = (g) => host(g.code);
const art = (cls, svg) => { const d = h('div', { class: cls }); d.innerHTML = svg; return d; };
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// ---- 存在這台裝置:草稿、看過的提示,還有「已經答對、還沒送上雲端」的那幾題(wait) ----
const KEY = HOME.key;
let me = { drafts: {}, hints: {}, wait: {}, stage: 'S0', taught: false };
try { me = { ...me, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { /* 沒有就用預設 */ }
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(me)); } catch { /* 無痕模式或空間滿了 */ } };
// 學會了沒:老師端已經給分(settled)、已送出等老師端收(sent)、或還留在這台裝置(wait)
const settled = (p) => HOME.settled(p.id), solved = (p) => settled(p) !== null || p.id in HOME.sent || p.id in me.wait, cleared = (g) => g.problems.every(solved);
const usedOn = (p) => settled(p) ?? HOME.sent[p.id]?.h ?? me.wait[p.id]?.h ?? me.hints[p.id] ?? 0;
const due = () => ALL.reduce((n, p) => n + (solved(p) && settled(p) === null ? after(p, usedOn(p)) : 0), 0);
// 送出答對的那一題。沒網路就留在 wait,下次打開再送一次
async function send(id) {
  const w = me.wait[id]; if (!w) return;
  try { await HOME.submit(id, w); delete me.wait[id]; keep(); } catch (e) { console.warn('[邏輯挑戰] 還沒送出,下次再試:', e.message); }
}
export const resend = async () => { for (const id of Object.keys(me.wait)) { if (HOME.settled(id) !== null) { delete me.wait[id]; keep(); } else await send(id); } };
let leave = null;
export function go(id) { leave?.(); leave = null; app.scrollTop = 0; const p = id && ALL.find((x) => x.id === id); HOME.playing(!!p); leave = p ? play(p) : map(); }
export const close = () => { leave?.(); leave = null; hush(); };

// ---- 聲音:點過畫面才會開始 ----
let first; try { first = !localStorage.getItem('logic_sound'); } catch { first = true; }
SK.configure({ storageKey: 'logic_sound', defaultOn: HOME.sound }); if (first) SK.setVol('music', 0.25);
let bgm = null, touched = false;
const music = (id) => { bgm = id; if (touched) SK.music(id); };
export const hush = () => { bgm = null; SK.stopMusic(); };
addEventListener('pointerdown', () => { if (!touched) { touched = true; SK.unlock(); if (bgm) SK.music(bgm); } });
document.addEventListener('visibilitychange', () => SK.pause(document.hidden));
const sfx = (n, o) => { if (touched) SK.sfx(n, o); };
app.addEventListener('click', (e) => { if (e.target.closest('button:not(.exam)')) sfx('click'); });
const soundBtn = () => { const b = h('button', { type: 'button', class: 'g-btn' }), draw = () => { b.innerHTML = icon(SK.isOn() ? 'sound' : 'mute') + (SK.isOn() ? '<span>聲音開著</span>' : '<span>聲音關著</span>'); }; b.addEventListener('click', () => { SK.setOn(!SK.isOn()); if (SK.isOn() && bgm) SK.music(bgm); draw(); }); draw(); return b; };
const btn = (ico, text, onclick, cls = '', label) => { const b = h('button', { type: 'button', class: 'g-btn ' + cls, onclick, 'aria-label': label, title: label }); b.innerHTML = icon(ico); if (text) b.append(h('span', {}, text)); return b; };

// ---- 視窗:✕、Esc、點外面都能關 ----
function win(title, kids, cls = '', onclose) {
  const d = h('dialog', { class: 'g-win ' + cls, onclose: () => { d.remove(); onclose?.(); }, onclick: (e) => { if (e.target === d) d.close(); } },
    h('div', { class: 'in' }, h('header', {}, h('h2', {}, title), h('button', { type: 'button', class: 'x', 'aria-label': '關閉', onclick: () => d.close() }, art('', icon('close')))), kids));
  document.body.append(d); d.showModal(); return d;
}
const howto = (done) => {
  const s = (t, x, a) => h('li', {}, art('pic', a), h('div', {}, h('b', {}, t), h('p', {}, x)));
  const d = win(`教會${PET}`, [h('p', { class: 'lead' }, `山林裡的夥伴有好多問題想問。${PET}很想幫忙,可是牠只會照你教的做。`), h('ol', { class: 'how' }, s('想一想', '先看夥伴問什麼:會給你哪些東西、要回答什麼。', icon('ask')), s('教給牠', `把你的想法拼成積木。${PET}會從上到下照著做。`, icon('box')), s('試試看', `讓${PET}做一次,看牠的回答和你想的一不一樣。不對就改,試幾次都可以。`, icon('play')), s('考考牠', `夥伴會換不同的題目問。每一種都答對,${PET}才算真的學會。`, paw), s('看不懂或卡住了', '藍色的字可以點,會有圖和說明,不扣分。提示有三個,看越多,積分越少,但一樣可以過關。', icon('help'))),
    h('button', { type: 'button', class: 'g-btn go wide', onclick: () => d.close() }, '開始教')], '', done);
};
const friends = () => win('夥伴圖鑑', [h('p', { class: 'dim' }, `幫一位夥伴解答完 10 個問題,牠就會住進圖鑑。已認識 ${COURSE.filter(cleared).length} / ${COURSE.length} 位`),
  h('div', { class: 'friends' }, COURSE.map((g) => { const on = cleared(g), who = hostOf(g); return h('div', { class: on ? 'on' : '' }, art('ph', pic(who.key)), h('b', {}, on ? who.name : '還不認識'), h('small', {}, on ? who.text : `${g.name} ${g.problems.filter(solved).length} / 10`)); }))], 'big');

// ---- 地圖 ----
let redraw = null; // 在地圖上的時候,學園那邊有新資料就重畫一次
export const refresh = () => { if (!document.querySelector('dialog[open]')) redraw?.(); };
function map(at) {
  const k = me.stage, groups = COURSE.filter((g) => g.stage === k), next = inStage(k).find((p) => !solved(p)) ?? ALL.find((p) => !solved(p));
  const W = groups.length * SPAN + 230, back = art('back', backdrop(k)), world = h('div', { class: 'world', style: `aspect-ratio:${W}/600` });
  world.append(art('land', land(k, groups.length)));
  const pos = ([x, y]) => `left:${x / W * 100}%;top:${y / 6}%`;
  let here = null;
  groups.forEach((g, gi) => {
    const [sx] = spot(gi, 0), who = hostOf(g), n = g.problems.filter(solved).length, [ex, ey] = spot(gi, 9);
    world.append(h('div', { class: 'sign' + (cleared(g) ? ' on' : ''), style: pos([sx + 20, 262]) }, h('b', {}, g.name), h('small', {}, `${n} / 10`)));
    const friend = art('friend', pic(who.key, who.name)); friend.style.cssText = pos([ex + 6, ey - 30]); friend.append(h('span', {}, cleared(g) ? '謝謝你!' : `${who.name}想問`)); world.append(friend);
    g.problems.forEach((p, i) => {
      const on = solved(p), now = p === next;
      const b = h('button', { type: 'button', class: `node${on ? ' done' : ''}${now ? ' now' : ''}`, style: pos(spot(gi, i)), 'aria-label': `第 ${i + 1} 題 ${p.title}${on ? ',已學會' : ''}`, onclick: () => go(p.id) },
        on ? art('st', paw) : h('i', { class: 'st' }, String(i + 1)), h('span', {}, p.title, h('em', {}, `${worth(p)} 分`)), now && art('me', pic(HERO)));
      if (now) here = b;
      world.append(b);
    });
  });
  const view = h('div', { class: 'view', tabindex: 0, 'aria-label': '步道地圖,可以左右捲動' }, world);
  app.replaceChildren(h('div', { class: 'game map' }, back, view,
    h('div', { class: 'main' }, h('div', { class: 'head' }, h('div', {}, h('h1', {}, '邏輯挑戰'), h('p', {}, `教會${PET},幫山林夥伴解答問題。已學會 ${ALL.filter(solved).length} / ${ALL.length} 題`, due() ? h('b', { class: 'due' }, `${due()} 分入帳中`) : null)), h('div', { class: 'links' }, btn('book', '夥伴圖鑑', friends), btn('help', '玩法', () => howto()), soundBtn())),
      h('div', { class: 'regions', role: 'group', 'aria-label': '選擇地方' }, Object.entries(STAGES).map(([s, r]) => { const l = inStage(s), n = l.filter(solved).length;
        return h('button', { type: 'button', 'aria-pressed': String(s === k), onclick: () => { me.stage = s; keep(); go(); } }, h('b', {}, r.name), h('small', {}, `${Math.min(...l.map(worth))}–${Math.max(...l.map(worth))} 分`), h('span', { class: 'xp' }, h('i', { style: `width:${n / l.length * 100}%` })), h('small', {}, `${n} / ${l.length}`)); }))),
    next && btn('next', `繼續闖關「${next.title}」`, () => go(next.id), 'go start')));
  const par = () => { back.firstChild.style.transform = `translateX(${-view.scrollLeft / Math.max(1, view.scrollWidth - view.clientWidth) * 8}%)`; };
  view.addEventListener('scroll', par, { passive: true });
  view.addEventListener('wheel', (e) => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && view.scrollHeight <= view.clientHeight + 1) { view.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
  let drag = null; // 用滑鼠按住拖曳;觸控直接用瀏覽器的捲動
  view.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse' && !e.target.closest('button')) drag = [e.clientX, view.scrollLeft]; });
  const mv = (e) => { if (drag) view.scrollLeft = drag[1] - e.clientX + drag[0]; }, up = () => { drag = null; };
  addEventListener('pointermove', mv); addEventListener('pointerup', up);
  if (at !== undefined) view.scrollLeft = at; else if (here) view.scrollLeft = here.offsetLeft - Math.max(260, view.clientWidth * 0.42);
  par(); music('lobby');
  redraw = () => { const x = view.scrollLeft; leave?.(); leave = map(x); };
  return () => { redraw = null; removeEventListener('pointermove', mv); removeEventListener('pointerup', up); };
}
// 第一次答對:記下來、送出去。積分由老師端重跑一次程式再發
function award(p, prog) {
  if (solved(p)) return 0;
  const n = me.hints[p.id] ?? 0; me.wait[p.id] = { h: n, x: BK.pack(prog) }; keep(); send(p.id);
  return after(p, n);
}

// ---- 作答:題目、積木、試跑、檢查都在同一個畫面 ----
function play(p) {
  const k = p.id.slice(0, 2), g = groupOf(p), who = hostOf(g), next = ALL[num(p) + 1], total = p.cases.length;
  me.stage = k; keep(); music(null); SK.stopMusic(); // 思考的時候不放音樂
  let alive = true, busy = false, skip = false, fails = 0;
  const stage = h('div', { class: 'blocks' }), bubble = h('div', { class: 'bubble mine', hidden: true }), quiz = h('div', { class: 'bubble ask', hidden: true }), msg = h('div', { class: 'msg', role: 'status' }), out = h('pre', { class: 'out' }), vars = h('div', { class: 'vars' }), report = h('div', { class: 'report', hidden: true }, h('h3', {}, `${PET}說出的內容`), out, vars);
  const pips = art('pips', p.cases.map(() => `<i>${paw}</i>`).join('')); pips.setAttribute('role', 'img'); pips.setAttribute('aria-label', `要答對 ${total} 種問法`);
  const hero = art('hero', pic(HERO, PET)), asker = art('asker', pic(who.key, who.name)), tally = h('b');
  const scene = h('div', { class: 'scene', onclick: () => { skip = true; } }, art('back', backdrop(k)), art('meadow', `<svg viewBox="0 0 400 60" preserveAspectRatio="none" aria-hidden="true"><path d="M0 60V18Q100-4 200 14T400 10V60Z"/></svg>`), h('div', { class: 'steps' }, tally, pips), hero, asker, bubble, quiz);
  scene.style.setProperty('--grass', ({ S0: '#8dcb74', S1: '#7cbd5e', S2: '#6fae8b', S3: '#f0d999', S4: '#a9c274' })[k]);
  const idleTalk = () => { bubble.hidden = true; quiz.hidden = false; quiz.textContent = solved(p) ? '謝謝你們教我!' : '可以幫我想想嗎?'; tally.textContent = `${total} 種問法都要會${total > OPEN ? `,${total - OPEN} 種不公開` : ''}`; [...pips.children].forEach((x) => { x.className = ''; }); };

  // 輸入:兩組範例 + 自己出
  let pick = 0; const own = h('textarea', { rows: 2, spellcheck: 'false', 'aria-label': '自己出的題目,一行一個數', placeholder: '自己想一題考牠,一行放一個' });
  const cards = p.cases.slice(0, OPEN).map((c, i) => h('label', { class: 'ex' }, h('input', { type: 'radio', name: 'ex', checked: i === 0, onchange: () => { pick = i; } }), h('span', { class: 't' }, `問法 ${i + 1}`), h('span', {}, h('small', {}, '給你'), h('pre', {}, c.in || '(沒有)')), h('span', {}, h('small', {}, '要回答'), h('pre', {}, c.out))));
  const mine = h('label', { class: 'ex own' }, h('input', { type: 'radio', name: 'ex', onchange: () => { pick = -1; own.focus(); } }), h('span', { class: 't' }, '自己出'), own);
  own.addEventListener('focus', () => { mine.querySelector('input').checked = true; pick = -1; });
  const tips = h('section', { class: 'tips', 'aria-label': '提示' });
  function drawTips() {
    const n = seen(p), cost = n < 3 && !solved(p) && after(p, n + 1) < gain(p);
    tips.replaceChildren(...p.hints.slice(0, n).map((t, i) => h('div', { class: 'tip' }, h('b', {}, `提示 ${i + 1}`), h('p', {}, rich(t)))),
      n < 3 ? h('button', { type: 'button', class: 'g-btn tip-btn', onclick: () => { me.hints[p.id] = n + 1; keep(); drawTips(); mark(); tips.children[n].scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' }); } }, art('', icon('help')), h('span', {}, `看提示 ${n + 1}`), h('small', {}, solved(p) ? '已學會,不影響積分' : cost ? `積分 ${gain(p)} → ${after(p, n + 1)}` : '積分不變')) : h('p', { class: 'dim' }, '三個提示都看完了。先用「一步一步」看看在哪裡卡住。'));
  }
  const mission = h('div', { class: 'mission' }, msg, h('p', { class: 'from' }, `${who.name}的問題`), h('p', { class: 'desc' }, rich(p.desc)),
    h('dl', { class: 'io' }, h('dt', {}, '給你'), h('dd', {}, p.give.length ? p.give.map((g, i) => h('span', {}, p.give.length > 1 && h('i', {}, String(i + 1)), rich(g))) : '沒有,直接說就好'), h('dt', {}, '說出'), h('dd', {}, h('span', {}, rich(p.want)))), report, cards, mine, tips);
  // 題目不能複製,和蜂巢戰紀一樣
  for (const ev of ['copy', 'cut', 'contextmenu', 'dragstart']) mission.addEventListener(ev, (e) => { if (e.target !== own) e.preventDefault(); });

  const stop = btn('stop', '停止', () => halt('已停止'), 'stop'), bTry = btn('play', '試試看', () => run(0)), bSlow = btn('slow', '一步一步', () => run(450)), bExam = btn('ask', '考考牠', exam, 'go exam'); stop.hidden = true;
  const chip = h('span', { class: 'prize' }), mark = () => { chip.textContent = solved(p) ? '已學會' : `學會 +${gain(p)} 分`; }; mark(); drawTips();
  const page = h('div', { class: 'game play' },
    h('div', { class: 'p-top' }, btn('menu', '地圖', () => go(), 'home', '回地圖'), h('h1', {}, h('small', {}, `${g.name} ${g.problems.indexOf(p) + 1}/10`), p.title), chip,
      h('div', { class: 'tools' }, btn('bulb', '提示', () => tips.scrollIntoView({ block: 'end', behavior: calm() ? 'auto' : 'smooth' }), 'hint'), btn('undo', '', () => ws.undo(false), 'sq', '復原'), btn('redo', '', () => ws.undo(true), 'sq', '重做'), btn('trash', '', clear, 'sq', '全部清除'), btn('help', '', () => howto(), 'sq', '玩法'))),
    stage, h('section', { class: 'side', 'aria-label': '任務' }, scene, mission), h('div', { class: 'acts' }, btn('box', '積木盒', palette, 'pal'), bTry, bSlow, stop, bExam));
  app.replaceChildren(page); idleTalk();
  const ws = BK.injectEditor(stage), small = matchMedia('(max-width:640px)').matches; ws.setScale(small ? 0.6 : 0.72);
  try { BK.load(ws, me.drafts[p.id] ?? BK.EMPTY); } catch { BK.load(ws, BK.EMPTY); }
  let timer; const store = () => { clearTimeout(timer); timer = null; me.drafts[p.id] = BK.save(ws); keep(); };
  ws.addChangeListener((e) => { if (!e.isUiEvent) { if (!busy && stop.hidden) tell(''); clearTimeout(timer); timer = setTimeout(store, 400); } });
  const ro = new ResizeObserver(() => B.svgResize(ws)); ro.observe(stage);
  function palette() { const off = page.classList.toggle('nopal'); stage.style.marginLeft = off ? `-${ws.getFlyout().getWidth()}px` : ''; B.hideChaff(); B.svgResize(ws); }
  async function clear() {
    if (!await dialog({ title: '清除全部積木?', text: '按「復原」可以救回來。', ok: '全部清除' })) return;
    B.Events.setGroup(true); for (const b of ws.getTopBlocks(false)) b.type === 'event_whenflagclicked' ? b.getNextBlock()?.dispose(false) : b.dispose(false); B.Events.setGroup(false);
  }
  const tell = (text, bad) => { msg.replaceChildren(text ? h('p', { class: bad ? 'bad' : '' }, text) : ''); if (text) mission.scrollTop = 0; };
  const program = () => { const g = BK.toProgram(ws); if (g.hasHat && g.main.length) return g; sfx('denied'); tell(g.hasHat ? '「當綠旗被點擊」下面還沒有積木,先拼一點再試。' : '先放一塊「當綠旗被點擊」,把積木接在它下面。', true); };

  // 試跑
  let runId = 0, wake = null, lit = null;
  const glow = (id) => { lit?.classList.remove('running'); lit = id ? ws.getBlockById(id)?.getSvgRoot() : null; lit?.classList.add('running'); };
  const idle = (x) => { bTry.hidden = bSlow.hidden = !x; stop.hidden = x; bExam.disabled = !x; };
  function halt(t) { runId++; wake?.(null); wake = null; glow(null); idle(true); idleTalk(); if (t) tell(t); }
  async function run(delay) {
    if (busy) return; halt(); const prog = program(); if (!prog) return;
    const id = runId, c = p.cases[pick], m = new Machine(prog, tokens(c ? c.in : own.value), { interactive: true });
    tell(''); report.hidden = false; idle(false); sfx('cardPlay');
    let said = 0; const given = (c ? c.in : own.value).trim(); quiz.hidden = !given; quiz.textContent = given.split(/\s+/).join('、').slice(0, 24);
    const paint = () => { out.textContent = m.output.join('\n'); const hid = ws.monitors.hidden(), on = (t) => ([k]) => !hid.has(t + k); vars.replaceChildren(...[...m.vars].filter(on('v:')).map(([k, v]) => h('span', {}, h('b', {}, k), String(v))), ...[...m.lists].filter(on('l:')).map(([k, l]) => h('span', {}, h('b', {}, k), l.slice(0, 40).join(', '))));
      if (m.output.length > said) { said = m.output.length; bubble.hidden = false; bubble.textContent = m.output.at(-1).slice(0, 40) || '(空白)'; if (delay) sfx('gzWood'); } };
    const nap = (ms) => new Promise((r) => { wake = r; setTimeout(r, ms); });
    const it = m.run(); let send, last = performance.now();
    try {
      for (;;) {
        const { value: e, done } = it.next(send); send = undefined; if (done) break;
        if (e.type === 'ask') { paint(); glow(e.id);
          send = await new Promise((r) => { wake = r; const f = h('input', { type: 'text', id: 'run-answer', 'aria-label': '回答', autocomplete: 'off' }); msg.replaceChildren(h('form', { class: 'row', onsubmit: (x) => { x.preventDefault(); msg.replaceChildren(); r(f.value.trim()); } }, e.prompt || '還要一個答案才能繼續:', f, h('button', { class: 'g-btn' }, '回答'))); mission.scrollTop = 0; f.focus(); });
        } else if (e.type === 'wait') { paint(); await nap(e.ms); }
        else if (delay) { paint(); glow(e.id); await nap(delay); }
        else if (performance.now() - last > 30) { paint(); await new Promise((r) => setTimeout(r)); last = performance.now(); }
        if (id !== runId) return;
      }
      paint();
      const same = c && grade(prog, [c])[0].ok;
      tell(!m.output.length ? `${PET}照著做完了,但沒有「說出」任何東西。` : same ? '這一種問法答對了!請夥伴換別的問法考考牠。' : c ? `${PET}照著做完了,可是和要回答的不一樣。看看是哪一步?` : `${PET}照著做完了。`, c && !same); sfx(same ? 'heal' : 'gzWood');
    } catch (e) { if (!(e instanceof RunError)) throw e; paint(); tell(e.message, true); sfx('denied'); }
    finally { if (id === runId) { glow(null); idle(true); } }
  }

  // 考考牠:真的跑完全部測驗,再一題一題演出來。只有第一次全對才需要寫資料庫
  async function exam() {
    if (busy) return; halt(); const prog = program(); if (!prog) return;
    B.hideChaff(); busy = true; skip = calm(); store(); tell(''); report.hidden = true; bExam.disabled = bTry.disabled = bSlow.disabled = true;
    const rs = grade(prog, p.cases), n = rs.filter((r) => r.ok).length, short = (t) => t.trim().split(/\s+/).join('、').slice(0, 16);
    let hit = 0; sfx('waveStart');
    for (let i = 0; i < total; i++) {
      const ok = rs[i].ok, open = i < OPEN;
      if (!skip) { // 前兩題慢慢問,後面的快快問;沒公開的題目不寫出來
        quiz.hidden = false; quiz.textContent = open ? short(p.cases[i].in) || '請說說看' : `第 ${i + 1} 題`; bubble.hidden = true; await wait(open ? 380 : 70); if (!alive) return;
        bubble.hidden = false; bubble.textContent = open && ok ? rs[i].output.trim().split('\n').at(-1).slice(0, 16) : ok ? '會!' : '嗯……?'; hero.className = 'hero ' + (ok ? 'yes' : 'no');
        sfx(ok ? 'comboUp' : 'gzWood', { level: hit + 1 }); }
      if (ok) hit++;
      pips.children[i].className = ok ? 'yes' : 'no'; tally.textContent = `答對 ${hit} / ${total}`;
      if (!skip) { await wait(open ? 420 : 110); if (!alive) return; hero.className = 'hero'; }
    }
    hero.className = 'hero'; busy = false; idle(true); bTry.disabled = bSlow.disabled = false; quiz.hidden = true;
    if (n < total) {
      const j = rs.findIndex((r) => !r.ok), bad = rs[j]; sfx('icYin'); bubble.hidden = false; bubble.textContent = '再教我一次!';
      msg.replaceChildren(h('div', { class: 'res' }, h('b', {}, `${total} 種問法答對 ${n} 種,還差一點`),
        bad.error ? h('p', {}, bad.error) : j < OPEN ? h('div', { class: 'cmp' }, h('div', {}, h('small', {}, `問法 ${j + 1} 要回答`), h('pre', {}, bad.out)), h('div', {}, h('small', {}, `${PET}回答`), h('pre', {}, bad.output.slice(0, 500) || '(沒有說話)'))) : h('p', {}, '看得到的問法都對了,還有別的情況沒想到。用「自己出」試試 0、負數、一樣大的數、很大的數,或只有一個數。'), ++fails > 1 && seen(p) < 3 && h('p', {}, h('b', {}, '卡住了嗎?'), '往下可以看提示。')));
      mission.scrollTop = 0; return;
    }
    const had = cleared(g), plus = award(p, prog), got = !had && cleared(g); mark();
    bubble.hidden = false; bubble.textContent = '我學會了!'; hero.classList.add('joy'); asker.classList.add('joy');
    if (!skip) await wait(700); if (!alive) return;
    if (touched) SK.sting(got ? 'record' : 'waveClear');
    const d = win(got ? `認識新夥伴:${who.name}` : `${PET}學會了!`, [h('div', { class: 'pair' }, art('', pic(HERO)), art('', pic(who.key))), got ? h('p', { class: 'lead' }, `${who.text}。牠住進你的夥伴圖鑑了。`) : h('p', { class: 'lead' }, `${total} 種問法都答對,${who.name}的問題解開了。`),
      plus ? h('div', { class: 'plus' }, `+${plus}`, h('small', {}, seen(p) ? `看了 ${seen(p)} 個提示,積分會自動入帳` : '沒有看提示,積分會自動入帳')) : h('p', { class: 'dim' }, '這一題的積分之前已經拿過了'),
      h('div', { class: 'row' }, btn('menu', '回地圖', () => { d.close(); go(); }), next && btn('next', '下一題', () => { d.close(); go(next.id); }, 'go'))], 'won', () => { hero.classList.remove('joy'); asker.classList.remove('joy'); if (alive) idleTalk(); });
  }
  const esc = (e) => { if (e.key === 'Escape' && !document.querySelector('dialog[open]')) { if (busy) skip = true; else if (!stop.hidden) halt('已停止'); } };
  addEventListener('keydown', esc);

  // ---- 專心作答:做法和蜂巢戰紀的嚴格作答相同 ----
  let strict = false;
  const leaveFull = () => { if (strict && !document.fullscreenElement) violate('離開了全螢幕'); }, leaveTab = () => { if (strict && document.visibilityState === 'hidden') violate('切換到別的分頁或視窗'); };
  document.addEventListener('fullscreenchange', leaveFull); document.addEventListener('visibilitychange', leaveTab); addEventListener('blur', leaveTab);
  const relax = () => { strict = false; navigator.keyboard?.unlock?.(); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); };
  async function focus() { try { await document.documentElement.requestFullscreen(); navigator.keyboard?.lock?.(['Escape']).catch(() => {}); } catch { /* 有些裝置不能全螢幕,離開畫面一樣抓得到 */ } if (alive) strict = true; }
  function violate(why) { relax(); clearTimeout(timer); timer = null; voided = true; delete me.drafts[p.id]; keep(); go(); setTimeout(() => win('這一次作廢', [h('p', { class: 'lead' }, `${why}。拼好的積木已經清掉,可以重新挑戰這一題。`), h('p', { class: 'dim' }, '看過的提示還會留著。'), h('button', { type: 'button', class: 'g-btn go wide', onclick: (e) => e.target.closest('dialog').close() }, '知道了')], 'void'), 60); }
  function ready() {
    if (solved(p) || !alive || !HOME.strict) return; let ok = false;
    const d = win(p.title, [h('p', { class: 'lead' }, `${who.name}有問題想問你,答對可以得到 ${gain(p)} 分。`), h('ul', { class: 'rules' }, h('li', {}, '會用全螢幕作答,請自己想、自己拼。'), h('li', {}, h('b', {}, '離開全螢幕(包括按 Esc)或切到別的分頁,這一次就作廢'), ',拼好的積木會清掉。'), h('li', {}, '要休息時按左上角的「地圖」,積木會幫你留著。')),
      h('div', { class: 'row' }, btn('menu', '回地圖', () => d.close()), btn('play', '開始作答', async () => { ok = true; await focus(); d.close(); }, 'go'))], 'ready', () => { if (!ok && alive) go(); });
  }
  let voided = false;
  if (!me.taught) howto(() => { me.taught = true; keep(); ready(); }); else ready();
  return () => { alive = false; removeEventListener('keydown', esc); halt(); B.hideChaff(); relax(); document.removeEventListener('fullscreenchange', leaveFull); document.removeEventListener('visibilitychange', leaveTab); removeEventListener('blur', leaveTab); if (timer && !voided) store(); ro.disconnect(); ws.dispose(); };
}
