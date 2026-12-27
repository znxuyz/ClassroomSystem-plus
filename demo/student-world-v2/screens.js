/* ============================================
   各建築裡的功能畫面(兩個方案共用的內容與操作)
   ────────────────────────────────────────────
   每一個畫面:
     spots   場景裡可以點的東西(卷軸、關卡石、徽章、果實、家具、名次、傳送門、告示)
     side    右邊的木框清單面板
     pick()  點了一樣東西之後下面跳出來的詳細卡
   場景本身(3D 室內或 2.5D 插畫)由 Stage 畫,點到東西回呼 pick(id)。
============================================ */
const Screens = (() => {
  const { ic, esc } = UI;
  const D = DEMO_DATA;
  let ctx = null;   // { layer, stage, plan, demoState }

  const sheet = html => {
    UI.close('.gw-sheet');
    if (!html) return;
    const el = document.createElement('div'); el.className = 'gw-panel gw-sheet'; el.setAttribute('role', 'dialog');
    el.innerHTML = `<button class="gw-btn is-ghost is-sm" data-x style="position:absolute;right:12px;top:12px" aria-label="關閉">${ic('close')}</button>${html}`;
    el.querySelector('[data-x]').onclick = () => { el.remove(); ctx.stage.select && ctx.stage.select(null); };
    ctx.layer.appendChild(el); return el;
  };
  const side = html => { const el = document.createElement('aside'); el.className = 'gw-side'; el.innerHTML = `<div class="gw-panel">${html}</div>`; ctx.layer.appendChild(el); return el; };
  const title = (t, s) => { const el = document.createElement('div'); el.className = 'gw-title'; el.innerHTML = `<span class="gw-ribbon">${t}</span>${s ? `<small>${s}</small>` : ''}`; ctx.layer.appendChild(el); };

  /* ================= 學習塔(測驗) ================= */
  const quiz = {
    name: '測驗', sub: '學習塔',
    /* 狀態和正式版一樣:開始作答 / 已交卷(等老師結算)/ +N 分(結算後) */
    st(q) { return q.status === 'done' ? ['is-ok', `+${q.awarded} 分`] : q.status === 'sent' ? ['', q.scoreMode === 'perQuestion' ? '已答完' : '已交卷'] : ['is-warn', '開始作答']; },
    meta(q) { return `${q.questions ? q.questions.length : q.n} 題${q.dueDate ? ' · 截止 ' + q.dueDate : ''}${q.scoreMode === 'perQuestion' ? ` · 逐題搶答,每題前 ${q.topN} 名答對得分` : ''}`; },
    mount() {
      title('測驗', '老師開放測驗時會出現在這裡');
      const list = ctx.demoState.quizEmpty ? [] : Mock.quizzes;
      ctx.stage.show('quiz', list.map(q => ({ id: q.id, kind: 'scroll', label: q.title, state: q.status === 'open' ? 'hot' : q.status === 'done' ? 'done' : '' })), id => this.pick(id));
      side(`<h3 class="gw-h">測驗</h3><p class="gw-sub">點卷軸或清單上的測驗看內容。</p>
        ${list.length ? `<ul class="gw-list">${list.map(q => `<li class="gw-item ${q.status === 'open' ? 'is-hot' : ''}"><span class="ic">${ic('scroll')}</span><div><b>${esc(q.title)}</b><small>${esc(this.meta(q))}</small></div><button class="gw-btn is-sm ${q.status === 'open' ? '' : 'is-ghost'}" data-q="${q.id}">${esc(this.st(q)[1])}</button></li>`).join('')}</ul>`
          : UI.state('empty', '目前沒有待作答的測驗', '老師開放測驗時會出現在這裡。答對拿到的分數會變成守護獸的經驗。')}
        <p style="margin-top:14px"><button class="gw-btn is-ghost is-sm" data-empty>${ctx.demoState.quizEmpty ? '看有測驗的樣子' : '看沒有測驗的樣子'}</button></p>`)
        .addEventListener('click', e => {
          const b = e.target.closest('[data-q]'); if (b) this.pick(b.dataset.q);
          if (e.target.closest('[data-empty]')) { ctx.demoState.quizEmpty = !ctx.demoState.quizEmpty; Demo.reopen(); }
        });
    },
    pick(id) {
      const q = Mock.quizzes.find(x => x.id === id), t = this.st(q); ctx.stage.select && ctx.stage.select(id);
      const race = q.scoreMode === 'perQuestion';
      const el = sheet(`<span class="gw-tag ${t[0]}">${esc(t[1])}</span>
        <h3 class="gw-h" style="margin-top:8px">${esc(q.title)}</h3>
        <p class="gw-sub">${esc(this.meta(q))}</p>
        ${q.status === 'sent' ? '<p class="gw-sub" style="margin-top:8px">老師結算後就會看到成績。</p>' : ''}
        ${q.status === 'done' ? `<p class="gw-sub" style="margin-top:8px">老師結算好了,這份拿到 ${q.awarded} 分,已經加到守護獸。</p>` : ''}
        ${q.status === 'open' ? `<p class="gw-sub" style="margin-top:10px">${race ? '一次只給一題,送出才看得到下一題,不能回頭改。' : '可以前後翻著寫,交卷後就不能修改。'}對錯不會當場告訴你,老師結算時才批改。</p>
          <p class="gw-sub">你有技能果實「刪去」:守護獸現在是成獸,這週還能用 ${Mock.cut.left} 次,每次對一題畫掉 1 個一定不對的選項,不會告訴你答案。</p>
          <div style="display:flex;gap:10px;margin-top:14px"><button class="gw-btn is-gold" data-go>${ic('scroll')}開始作答</button></div>` : ''}`);
      const g = el.querySelector('[data-go]'); if (g) g.onclick = () => { el.remove(); this.play(q); };
    },
    /* 刪去畫掉哪一個:照題目 id 固定算出來(重新整理不會換);最少留兩個選項(js/student/03-quiz.js cutPick) */
    cutPick(q, it) {
      const wrong = it.a.map((_, k) => k).filter(k => k !== it.ok); if (it.a.length - 1 < 2) return null;
      let h = 2166136261; for (const ch of q.id + it.q) h = ((h ^ ch.charCodeAt(0)) * 16777619) >>> 0;
      return wrong[h % wrong.length];
    },
    /* 作答:題目大、選項大,背景暗下來;一題一頁。逐題搶答不能回上一題 */
    play(q) {
      const race = q.scoreMode === 'perQuestion', pick = []; let i = 0;
      const box = document.createElement('div'); box.className = 'qz'; document.body.appendChild(box);
      const draw = () => {
        const it = q.questions[i], K = 'ABCD';
        box.innerHTML = `<div class="qz-card" role="dialog" aria-modal="true" aria-label="作答">
          <div class="qz-top"><b class="gw-h" style="margin:0;font-size:20px">${esc(q.title)}</b><div class="qz-steps" aria-label="第 ${i + 1} 題,共 ${q.questions.length} 題">${q.questions.map((_, k) => `<i class="${k === i ? 'is-on' : pick[k] != null ? 'is-done' : ''}"></i>`).join('')}</div><button class="gw-btn is-ghost is-sm" data-close>${ic('back')}返回</button></div>
          <p class="qz-q">${i + 1}. ${esc(it.q)}</p>
          <div class="qz-opts" role="radiogroup">${it.a.map((a, k) => `<button class="qz-opt ${pick[i] === k ? 'is-pick' : ''} ${it.cut === k ? 'is-cut' : ''}" data-k="${K[k]}" data-o="${k}" role="radio" aria-checked="${pick[i] === k}" ${it.cut === k ? 'disabled' : ''}>${esc(a)}</button>`).join('')}</div>
          <div class="qz-foot"><div style="display:flex;gap:8px;flex-wrap:wrap">${race ? '' : `<button class="gw-btn is-ghost" data-prev ${i ? '' : 'disabled'}>${ic('back')}上一題</button>`}
            ${Mock.cut.have && Mock.cut.left > 0 && it.cut == null ? `<button class="gw-btn is-wood" data-cut>${ic('fruit')}刪去 1 個錯的(剩 ${Mock.cut.left})</button>` : ''}</div>
            ${race ? `<button class="gw-btn is-gold" data-race ${pick[i] == null ? 'disabled' : ''}>送出這一題</button>`
              : i < q.questions.length - 1 ? `<button class="gw-btn" data-next>下一題</button>` : `<button class="gw-btn is-gold" data-send>交卷</button>`}</div></div>`;
      };
      const finish = msg => {
        q.status = 'sent'; q.n = q.questions.length;
        box.innerHTML = `<div class="qz-card"><div class="qz-reward"><div class="qz-burst"><img src="${petImg(Mock.me.pet, Mock.stage())}" alt=""></div>
          <span class="gw-ribbon is-sea">${race ? `${q.questions.length} 題都答完了` : '已交卷'}</span>
          <p class="gw-sub" style="margin-top:10px">${msg}</p>
          <p class="gw-sub" style="font-size:13px">(這是 DEMO,不會真的送出,也不會加分)</p>
          <button class="gw-btn is-gold" data-ok>回到測驗列表</button></div></div>`;
      };
      box.addEventListener('click', async e => {
        const o = e.target.closest('[data-o]'); if (o) { pick[i] = +o.dataset.o; draw(); return; }
        if (e.target.closest('[data-next]')) { i++; draw(); } if (e.target.closest('[data-prev]')) { i--; draw(); }
        if (e.target.closest('[data-close]')) { box.remove(); return; }
        if (e.target.closest('[data-cut]')) { const it = q.questions[i]; it.cut = this.cutPick(q, it); if (it.cut == null) return UI.toast('刪去現在用不了'); if (pick[i] === it.cut) pick[i] = null; Mock.cut.left--; UI.toast('畫掉了 1 個一定不對的選項'); draw(); }
        if (e.target.closest('[data-race]')) { if (i < q.questions.length - 1) { i++; draw(); } else finish('老師結算後就會看到成績'); }
        if (e.target.closest('[data-send]')) {
          const miss = q.questions.filter((_, k) => pick[k] == null).length;
          if (!(await UI.confirm({ title: '確定要交卷嗎?', body: `<p>${miss ? `還有 ${miss} 題沒作答。` : ''}交卷後無法修改。</p>`, ok: '交卷' }))) return;
          finish('老師結算後積分會加到你的守護獸。');
        }
        if (e.target.closest('[data-ok]')) { box.remove(); Demo.reopen(); }
      });
      draw();
    }
  };

  /* ================= 冒險地圖(邏輯挑戰) ================= */
  const STG = ['S0', 'S1', 'S2', 'S3', 'S4'], STG_NAME = { S0: '學園', S1: '淺山森林', S2: '霧林溪谷', S3: '海岸濕地', S4: '高山雲海' };
  const logic = {
    name: '邏輯挑戰', sub: '邏輯挑戰石陣',
    mount() {
      title('邏輯挑戰', '35 位夥伴各有 10 個問題,哪一題都可以先做');
      const groups = D.logic, st = g => { const n = Mock.solved[g.code] || 0; return n >= g.n ? 'done' : n ? 'part' : ''; };
      const cur = groups.find(g => st(g) === 'part') || groups.find(g => !st(g));
      ctx.stage.show('logic', groups.map(g => ({ id: g.code, kind: 'node', label: g.name, state: st(g), stage: g.stage, cur: g === cur })), id => this.pick(id));
      const per = STG.map(s => { const gs = groups.filter(g => g.stage === s), n = gs.reduce((a, g) => a + (Mock.solved[g.code] || 0), 0), all = gs.reduce((a, g) => a + g.n, 0); return { s, gs, n, all }; });
      side(`<h3 class="gw-h">進度</h3><p class="gw-sub">守護獸站在你正在幫的夥伴旁邊。金色是已經認識的夥伴。</p>
        <ul class="gw-list">${per.map(p => `<li class="gw-item"><span class="ic">${ic('map')}</span><div><b>${STG_NAME[p.s]}</b><small>${p.gs.length} 位夥伴 · 解了 ${p.n} / ${p.all} 題</small><div class="gw-bar" style="margin-top:6px"><i style="width:${(p.n / p.all * 100).toFixed(0)}%"></i></div></div><span class="gw-tag ${p.n === p.all ? 'is-ok' : ''}">${p.n === p.all ? '全部認識' : Math.round(p.n / p.all * 100) + '%'}</span></li>`).join('')}</ul>`);
    },
    pick(code) {
      const g = D.logic.find(x => x.code === code), n = Mock.solved[code] || 0; ctx.stage.select && ctx.stage.select(code);
      const el = sheet(`<span class="gw-tag ${n >= g.n ? 'is-ok' : n ? 'is-warn' : ''}">${n >= g.n ? '已經認識' : n ? '進行中' : '還沒開始'}</span>
        <h3 class="gw-h" style="margin-top:8px">${esc(g.name)}</h3><p class="gw-sub">${STG_NAME[g.stage]} · 第 ${g.code.split('-')[1]} 位夥伴</p>
        <dl class="gw-kv"><dt>題目</dt><dd>${n} / ${g.n} 題解完</dd><dt>積分</dt><dd>這一組一共 ${g.score} 分(看提示會少拿,最少 1 分)</dd></dl>
        <div class="gw-bar" style="margin-top:10px"><i style="width:${n / g.n * 100}%"></i></div>
        <div style="display:flex;gap:10px;margin-top:14px"><button class="gw-btn is-gold" data-go>${ic('blocks')}${n ? '繼續幫忙' : '開始幫忙'}</button></div>`);
      el.querySelector('[data-go]').onclick = () => UI.confirm({ title: '要開始作答了', body: '<p>正式版會打開積木畫面並進入全螢幕;離開全螢幕或切到別的分頁會作廢(和現在的規則一樣)。這是 DEMO,不會真的開始。</p>', ok: '', cancel: '知道了' });
    }
  };

  /* ================= 榮耀展示館(成就) ================= */
  const allBadges = () => D.schoolBadges.map(b => ({ ...b, cat: b.g })).concat(D.arcadeAch.map(a => ({ ...a, id: 'a:' + a.id, cat: 'arcade' })));
  const CATS = () => D.badgeGroups.concat([{ id: 'arcade', name: '遊戲大廳' }]);
  const face = b => D.schoolBadges.some(x => x.id === b.id) ? `<img class="bd-face" src="${ART}badges/badge-${b.id}.webp" alt="" onerror="this.replaceWith(Object.assign(document.createElement('span'),{textContent:'${b.icon}'}))">` : `<span>${b.icon}</span>`;
  const achieve = {
    name: '成就', sub: '典藏展示間',
    mount() {
      const cat = ctx.demoState.achCat || 'pet', bs = allBadges(), cats = CATS(), here = bs.filter(b => b.cat === cat);
      title('成就', `已拿到 ${bs.filter(b => Mock.got.has(b.id)).length} / ${bs.length} 個`);
      ctx.stage.show('achieve', here.map(b => ({ id: b.id, kind: 'badge', label: b.name, state: Mock.got.has(b.id) ? 'done' : 'lock', tier: b.tier, b })), id => this.pick(id));
      const s = side(`<h3 class="gw-h">分類</h3><div class="rk-tabs">${cats.map(c => `<button class="gw-btn is-ghost is-sm ${c.id === cat ? 'is-on' : ''}" data-cat="${c.id}">${esc(c.name)} ${bs.filter(b => b.cat === c.id && Mock.got.has(b.id)).length}/${bs.filter(b => b.cat === c.id).length}</button>`).join('')}</div>
        <h3 class="gw-h" style="margin-top:16px;font-size:20px">我的徽章牆</h3><p class="gw-sub">房間左牆掛 6 個(和正式版一樣)。按「布置」換。</p>
        <div class="bd-grid" style="margin-top:10px">${Mock.wall.map(id => { const b = bs.find(x => x.id === id); return `<button class="bd" data-b="${id}">${TierFrame.html(b.tier, face(b), { id: b.id })}<span class="nm">${esc(b.name)}</span></button>`; }).join('')}</div>
        <p style="margin-top:12px"><button class="gw-btn is-wood is-sm" data-wall>${ic('swap')}布置徽章牆</button></p>`);
      s.addEventListener('click', e => { const c = e.target.closest('[data-cat]'); if (c) { ctx.demoState.achCat = c.dataset.cat; Demo.reopen(); } const b = e.target.closest('[data-b]'); if (b) this.pick(b.dataset.b); if (e.target.closest('[data-wall]')) this.wall(); });
      if (!ctx.demoState.sawNew) { ctx.demoState.sawNew = true; setTimeout(() => this.pick(Mock.newBadge, true), 700); }
    },
    pick(id, isNew) {
      const b = allBadges().find(x => x.id === id), has = Mock.got.has(id), pr = Mock.prog[id]; ctx.stage.select && ctx.stage.select(id);
      sheet(`<div class="bd-detail ${isNew ? 'is-new' : ''}" style="text-align:center">${TierFrame.html(b.tier, has ? face(b) : '<span>?</span>', { id: b.id, cls: has ? '' : 'is-locked' })}
        ${isNew ? '<span class="gw-ribbon" style="margin-top:12px">拿到新徽章!</span>' : ''}
        <h3 class="gw-h" style="margin-top:10px">${has ? esc(b.name) : '還沒拿到:' + esc(b.name)}</h3>
        <p><span class="gw-tag">${TierFrame.name(b.tier)}級</span> <span class="gw-tag ${has ? 'is-ok' : 'is-lock'}">${has ? '已拿到' : '未解鎖'}</span></p>
        <p class="gw-sub">怎麼拿:${esc(b.text)}</p>
        ${!has && pr ? `<div class="gw-bar" style="margin:10px auto 0;max-width:280px"><i style="width:${Math.min(100, pr[0] / pr[1] * 100)}%"></i></div><p class="gw-sub">進度 ${pr[0]} / ${pr[1]}</p>` : ''}</div>`);
    },
    wall() {
      const got = allBadges().filter(b => Mock.got.has(b.id)), sel = new Set(Mock.wall);
      const s = document.createElement('div'); s.className = 'gw-scrim';
      const draw = () => { s.innerHTML = `<div class="gw-panel gw-dialog" style="width:min(640px,100%)" role="dialog" aria-modal="true"><h3 class="gw-h">布置徽章牆(${sel.size} / 6)</h3><p class="gw-sub">從拿到的徽章裡挑最多 6 個。</p>
        <div class="bd-grid" style="margin-top:12px">${got.map(b => `<button class="bd ${sel.has(b.id) ? '' : 'is-locked'}" data-p="${b.id}" aria-pressed="${sel.has(b.id)}">${TierFrame.html(b.tier, face(b), { id: b.id })}<span class="nm">${esc(b.name)}</span></button>`).join('')}</div>
        <div class="gw-row"><button class="gw-btn is-ghost" data-r="0">取消</button><button class="gw-btn" data-r="1">掛上去</button></div></div>`; };
      s.addEventListener('click', e => { const p = e.target.closest('[data-p]'); if (p) { const id = p.dataset.p; if (sel.has(id)) sel.delete(id); else if (sel.size < 6) sel.add(id); else UI.toast('最多 6 個,先拿下一個', true); draw(); }
        const r = e.target.closest('[data-r]'); if (r) { if (r.dataset.r === '1') { Mock.wall.splice(0, 9, ...sel); UI.toast('徽章牆換好了(DEMO 不會存)'); } s.remove(); Demo.reopen(); } });
      draw(); document.body.appendChild(s);
    }
  };

  /* ================= 魔法果實店(技能果實) ================= */
  const fruit = {
    name: '技能果實', sub: '兌換市集',
    mount() {
      title('技能果實', '果實讓守護獸學會技能;守護獸長大,技能也變強');
      const st = Mock.stage(), list = D.skills;
      ctx.stage.show('fruit', list.map(s => ({ id: s.id, kind: 'fruit', label: s.name, state: Mock.ownedFruits.has(s.id) ? 'done' : '', img: `${ART}skill/${s.img}.webp`, area: s.area })), id => this.pick(id));
      side(`${shopTabs('fruit')}<h3 class="gw-h">技能果實</h3><p class="gw-sub">你的守護獸是「${STAGE_NAMES[st]}」。每一種果實一人一顆,有了就不能再買。</p>
        ${Object.keys(D.skillAreas).map(a => `<h4 style="margin:14px 0 6px;font:700 17px var(--f-title)">${esc(D.skillAreas[a].name)}</h4><ul class="gw-list" style="margin:0">${list.filter(s => s.area === a).map(s => `<li class="gw-item"><span class="ic"><img src="${ART}skill/${s.img}.webp" alt="" style="width:40px;height:40px"></span><div><b>${esc(s.name)}</b><small>${esc(s.short)}</small></div><button class="gw-btn is-sm ${Mock.ownedFruits.has(s.id) ? 'is-ghost' : ''}" data-f="${s.id}">${Mock.ownedFruits.has(s.id) ? '已擁有' : s.price + ' 點'}</button></li>`).join('')}</ul>`).join('')}`)
        .addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (b) this.pick(b.dataset.f); });
    },
    pick(id) {
      const s = D.skills.find(x => x.id === id), st = Mock.stage(), owned = Mock.ownedFruits.has(id), star = s.starPrice != null ? s.starPrice : Math.max(3, Math.round((s.price || 20) / 3)); ctx.stage.select && ctx.stage.select(id);
      const lv = s.levels.map((l, k) => `<tr style="${k === st ? 'background:#fff1c4;font-weight:700' : ''}"><td style="padding:6px 8px">${STAGE_NAMES[k]}${k === st ? '(現在)' : ''}</td><td style="padding:6px 8px">${l.n ? esc(l.text) : '<span style="color:var(--ink-3)">這一階還用不了</span>'}</td></tr>`).join('');
      const el = sheet(`<div style="display:grid;grid-template-columns:96px 1fr;gap:14px;align-items:center"><img src="${ART}skill/${s.img}.webp" alt="" style="width:96px;height:96px">
        <div><span class="gw-tag">${esc(D.skillAreas[s.area].name)}</span> ${owned ? '<span class="gw-tag is-ok">已擁有</span>' : ''}<h3 class="gw-h" style="margin-top:6px">${esc(s.name)}</h3><p class="gw-sub">${esc(s.desc)}</p></div></div>
        <table style="width:100%;border-collapse:collapse;margin-top:12px;font-size:15px"><tbody>${lv}</tbody></table>
        <p class="gw-sub" style="margin-top:12px">用積分或星星都可以換(星星價是積分價的三分之一、最少 3 顆,老師可以改)。</p>
        <div style="display:flex;gap:10px;margin-top:10px;flex-wrap:wrap">${owned ? '<button class="gw-btn" disabled>已擁有</button>' : `<button class="gw-btn is-gold" data-c="point">${s.price} 點</button><button class="gw-btn is-wood" data-c="star">★ ${star}</button>`}</div>`);
      el.querySelectorAll('[data-c]').forEach(b => b.onclick = async () => {
        const cur = b.dataset.c, item = Object.assign({}, s, { star }), price = cur === 'star' ? star : s.price, have = cur === 'star' ? Mock.me.stars : Mock.me.currentPoints;
        if (have < price) { UI.toast(cur === 'star' ? `星星還差 ${price - have} 顆。積木冒險拿星星` : `可用積分還差 ${price - have} 點。上課表現好、交作業都會加分喔`, true); return; }
        if (!(await UI.confirm({ title: `用 ${cur === 'star' ? '★ ' + price : price + ' 點'}換「${esc(s.name)}」?`, body: `<p>${cur === 'star' ? `兌換後星星剩 ${have - price} 顆(星星榜看的是總共拿到幾顆,不會掉名次)。` : `兌換後可用積分剩 ${have - price} 點(累積積分不會少,守護獸不會退化)。`}</p>`, ok: '兌換', tone: 'is-gold' }))) return;
        const r = Mock.buy('fruit', item, cur); if (!r.ok) { UI.toast(r.why, true); return; }
        UI.refreshMoney(); UI.toast(`換到「${s.name}」了!(DEMO 不會真的扣)`); Demo.reopen(); setTimeout(() => this.pick(id), 50);
      });
    }
  };

  /* ================= 家具工坊(家具裝飾、房間風格) ================= */
  const room = {
    name: '家具裝飾', sub: '兌換市集',
    mount() {
      title('家具裝飾', '換到的家具會送到你的房間,點房間就能擺');
      const items = (window.PET_ROOM_ITEMS || []).map(i => ({ ...i, cat: '家具' })).concat((window.PET_ROOM_STYLES || []).filter(s => !s.free).map(s => ({ ...s, cat: '房間風格' })));
      ctx.stage.show('room', items.map(i => ({ id: i.id, kind: 'furn', label: i.name, state: Mock.ownedRoom.has(i.id) ? 'done' : '', cat: i.cat })), id => this.pick(id, items));
      side(`${shopTabs('room')}<h3 class="gw-h">家具裝飾</h3><p class="gw-sub">家具一件只需要一個。用積分或星星都可以換。</p>
        ${['家具', '房間風格'].map(c => `<h4 style="margin:14px 0 6px;font:700 17px var(--f-title)">${c}</h4><ul class="gw-list" style="margin:0">${items.filter(i => i.cat === c).map(i => `<li class="gw-item"><span class="ic">${ic(c === '家具' ? 'workshop' : 'home')}</span><div><b>${esc(i.name)}</b><small>${esc(i.desc)}</small></div><button class="gw-btn is-sm ${Mock.ownedRoom.has(i.id) ? 'is-ghost' : ''}" data-i="${i.id}">${Mock.ownedRoom.has(i.id) ? '已擁有' : i.price + ' 點'}</button></li>`).join('')}</ul>`).join('')}`)
        .addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) this.pick(b.dataset.i, items); });
    },
    pick(id, items) {
      const it = items.find(x => x.id === id), owned = Mock.ownedRoom.has(id); ctx.stage.select && ctx.stage.select(id);
      const el = sheet(`<span class="gw-tag">${it.cat}</span> ${owned ? '<span class="gw-tag is-ok">已擁有</span>' : ''}<h3 class="gw-h" style="margin-top:6px">${esc(it.name)}</h3><p class="gw-sub">${esc(it.desc)}</p>
        <p class="gw-sub" style="margin-top:6px">${ctx.plan === 'A' ? '上面的工作台正在轉著給你看;' : '上面的小房間是擺進去的樣子;'}買了以後到房間點一下就能擺。</p>
        <div style="display:flex;gap:10px;margin-top:14px;flex-wrap:wrap">${owned ? '<button class="gw-btn" disabled>已擁有</button>' : `<button class="gw-btn is-gold" data-c="point">${it.price} 點</button><button class="gw-btn is-wood" data-c="star">★ ${it.star}</button>`}</div>`);
      el.querySelectorAll('[data-c]').forEach(b => b.onclick = async () => {
        const cur = b.dataset.c, price = cur === 'star' ? it.star : it.price, have = cur === 'star' ? Mock.me.stars : Mock.me.currentPoints;
        if (have < price) { UI.toast(cur === 'star' ? `星星還差 ${price - have} 顆` : `可用積分還差 ${price - have} 點`, true); return; }
        if (!(await UI.confirm({ title: `換「${esc(it.name)}」?`, body: `<p>用 ${cur === 'star' ? '★ ' + price : price + ' 點'}。換好會直接送到房間。</p>`, ok: '換', tone: 'is-gold' }))) return;
        Mock.buy('room', it, cur); UI.refreshMoney(); UI.toast(`「${it.name}」送到房間了(DEMO)`); Demo.reopen();
      });
    }
  };

  /* ================= 榮耀廣場(排行榜) ================= */
  const rank = {
    name: '排行榜', sub: '排行榜石碑',
    mount() {
      const tab = ctx.demoState.rankTab || 'individual', rows = tab === 'group' ? Mock.rankGroups() : tab === 'star' ? Mock.rankStars() : Mock.rankIndividual();
      const myId = tab === 'group' ? Mock.groups.find(g => g.ids.includes('s1')).name : 's1', me = rows.find(r => r.id === myId);
      title('排行榜', tab === 'star' ? '照拿到的星星排' : '照「累積積分」排(兌換花掉的不會扣);同分同名次');
      ctx.stage.show('rank', rows.slice(0, 3).map(r => ({ id: r.id, kind: 'podium', label: r.name, rank: r.rank, score: r.score, img: r.img, me: r.id === myId })), () => {});
      side(`<div class="rk-tabs">${[['individual', '個人榜'], ['group', '小組榜'], ['star', '星星榜']].map(([k, n]) => `<button class="gw-btn is-ghost is-sm ${k === tab ? 'is-on' : ''}" data-t="${k}">${n}</button>`).join('')}</div>
        <div class="gw-item is-hot" style="margin-top:12px;grid-template-columns:auto 1fr auto"><span class="ic">${ic('rank')}</span><div><b>${tab === 'group' ? '我這組的名次' : tab === 'star' ? '我的星星' : '我的名次'}</b><small>${esc(me.name)} · ${me.score} ${tab === 'star' ? '顆' : '分'}</small></div><b style="font-size:26px">第 ${me.rank} 名</b></div>
        <div style="margin-top:10px">${rows.map(r => `<div class="rk-row ${r.id === myId ? 'is-me' : ''}"><span class="n">${r.rank}</span><img src="${r.img}" alt=""><span><b>${esc(r.name)}</b></span><span>${r.score} ${tab === 'star' ? '★' : '分'}</span></div>`).join('')}</div>`)
        .addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (b) { ctx.demoState.rankTab = b.dataset.t; Demo.reopen(); } });
    }
  };

  /* ================= 冒險者公會(遊戲大廳) ================= */
  const GAMES = [
    { id: 'dungeon', name: '守護神獸 · 秘儀地城', icon: 'dungeon', tags: ['動作', '牌組', '爬塔'], blurb: '守護獸變身成守護神獸,用符文、塔羅、卦象等六種流派的牌組,一層一層往地底的塔打下去。', prog: '目前在第 12 層 · 已通關 11 層', c1: '#7a4bd8', c2: '#2ad0c8' },
    { id: 'cards', name: '守護獸卡牌收藏', icon: 'cards', tags: ['收集', '交換'], blurb: '用星塵抽卡包,收集守護獸卡牌,和同學交換。', prog: '收集 38 / 62 張', c1: '#e0a030', c2: '#d9576b' },
    { id: 'puzzle', name: '拼圖指揮隊', icon: 'puzzle', tags: ['解謎', '指揮'], blurb: '指揮守護獸小隊推方塊、開機關,用最少步數過關。', prog: '已過 24 關', c1: '#3aa0e0', c2: '#4fc07a' }
  ];
  const arcade = {
    name: '遊戲大廳', sub: '卡牌收藏館',
    mount() {
      title('遊戲大廳', '三個遊戲;老師關起來的會顯示維護中');
      const off = ctx.demoState.gameOff;
      ctx.stage.show('arcade', GAMES.map(g => ({ id: g.id, kind: 'portal', label: g.name, state: off === g.id ? 'lock' : '', c1: g.c1, c2: g.c2 })), id => this.pick(id));
      side(`<h3 class="gw-h">遊戲</h3><ul class="gw-list">${GAMES.map(g => `<li class="gw-item"><span class="ic">${ic(g.icon)}</span><div><b>${esc(g.name)}</b><small>${off === g.id ? '維護中' : esc(g.prog)}</small></div><button class="gw-btn is-sm" data-g="${g.id}">看看</button></li>`).join('')}</ul>
        <p style="margin-top:12px"><button class="gw-btn is-ghost is-sm" data-off>${off ? '看全部開放的樣子' : '看「卡牌收藏維護中」的樣子'}</button></p>`)
        .addEventListener('click', e => { const b = e.target.closest('[data-g]'); if (b) this.pick(b.dataset.g); if (e.target.closest('[data-off]')) { ctx.demoState.gameOff = off ? null : 'cards'; Demo.reopen(); } });
    },
    pick(id) {
      const g = GAMES.find(x => x.id === id), off = ctx.demoState.gameOff === id; ctx.stage.select && ctx.stage.select(id);
      const el = sheet(`${off ? '<span class="gw-tag is-lock">維護中</span>' : `<span class="gw-tag is-ok">開放中</span>`} ${g.tags.map(t => `<span class="gw-tag">${t}</span>`).join(' ')}
        <h3 class="gw-h" style="margin-top:8px">${esc(g.name)}</h3><p class="gw-sub">${esc(g.blurb)}</p><p style="font-weight:700;margin:10px 0 0">${off ? '老師暫時關起來了' : esc(g.prog)}</p>
        <div style="margin-top:14px"><button class="gw-btn is-gold" data-go ${off ? 'disabled' : ''}>${ic('guild')}進入遊戲</button></div>`);
      const b = el.querySelector('[data-go]'); if (b) b.onclick = () => UI.confirm({ title: '要進遊戲了', body: '<p>正式版會打開原本的遊戲畫面(規則、存檔都不變)。這是 DEMO,不會真的進去。</p>', ok: '', cancel: '知道了' });
    }
  };

  /* ================= 島嶼公告欄與冒險者手冊(說明、版本更新、意見回饋) ================= */
  const MANUAL = [
    ['守護獸怎麼長大', '老師幫你加分,累積積分就會變多。累積 15 分變幼獸、50 分變成獸、150 分變守護神獸。兌換花掉的是「可用積分」,累積積分不會少,守護獸不會退化。'],
    ['積分與星星', '可用積分拿來兌換。星星是積木冒險過關拿的,有些家具也能用星星換。排行榜看的是累積積分,星星另外有一個榜。'],
    ['兌換', '兌換裡有家具裝飾、技能果實、獎品三種。家具和果實是系統的,換了馬上就有;獎品是老師上架的,換了要等老師發。果實和家具一樣一個就夠,有了就不能再買。'],
    ['測驗', '老師出的測驗在這裡。一般測驗交卷後等老師結算才加分;搶答類照名次給分。'],
    ['邏輯挑戰', '邏輯挑戰有 35 位夥伴,每位有 10 個問題,哪一題都能先做。看提示會少拿一點分,最少 1 分。作答時離開全螢幕會作廢。'],
    ['遊戲大廳', '遊戲大廳的三個遊戲:秘儀地城、卡牌收藏、拼圖指揮隊。老師可以分別關起來。'],
    ['在島上走', '點地面走過去、點建築名牌直接走到門口,或用家門口的傳送石。下面那一排可以直接到每一棟。']
  ];
  const help = {
    name: '說明', sub: '碼頭告示',
    mount() {
      const tab = ctx.demoState.helpTab || 'notice';
      title('說明', tab === 'manual' ? '不會的事情看這裡' : tab === 'states' ? '每一頁遇到這些情況都長一樣' : '版本更新:每次更新都貼在這裡');
      const notes = D.changelog.filter(v => v.items.some(i => i.who !== '老師')).slice(0, 6);
      ctx.stage.show('help', notes.map((v, k) => ({ id: v.version, kind: 'note', label: v.version, state: k === 0 ? 'hot' : '' })), id => this.pick(id));
      const s = side(`<div class="rk-tabs"><button class="gw-btn is-ghost is-sm ${tab === 'notice' ? 'is-on' : ''}" data-t="notice">版本更新</button><button class="gw-btn is-ghost is-sm ${tab === 'manual' ? 'is-on' : ''}" data-t="manual">說明</button><button class="gw-btn is-ghost is-sm ${tab === 'states' ? 'is-on' : ''}" data-t="states">畫面狀態</button><button class="gw-btn is-ghost is-sm" data-fb>意見回饋</button></div>
        ${tab === 'states' ? `<p class="gw-sub" style="margin-top:12px">每一棟建築遇到這些情況都長一樣:</p><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-top:8px"><div class="gw-panel" style="padding:4px">${UI.state('loading')}</div><div class="gw-panel" style="padding:4px">${UI.state('empty', '還沒有東西', '老師出了就會出現。')}</div><div class="gw-panel" style="padding:4px">${UI.state('error')}</div><div class="gw-panel" style="padding:4px">${UI.state('locked')}</div></div>`
          : tab === 'notice' ? `<div class="nt-board" style="margin-top:14px">${notes.map((v, k) => `<div class="nt" style="--rot:${[-1.5, 1, -0.5, 1.4, -1, 0.6][k]}deg"><b>${esc(v.version)} · ${esc(v.date)}</b><ul>${v.items.filter(i => i.who !== '老師').slice(0, 2).map(i => `<li>${esc(i.text.length > 70 ? i.text.slice(0, 70) + '…' : i.text)}</li>`).join('')}</ul></div>`).join('')}</div>`
          : `<div class="mn-book" style="margin-top:14px"><nav>${MANUAL.map((m, k) => `<button data-m="${k}" class="${(ctx.demoState.mn || 0) === k ? 'is-on' : ''}">${m[0]}</button>`).join('')}</nav><div><h3 class="gw-h">${MANUAL[ctx.demoState.mn || 0][0]}</h3><p>${MANUAL[ctx.demoState.mn || 0][1]}</p></div></div>`}`);
      s.addEventListener('click', e => {
        const t = e.target.closest('[data-t]'); if (t) { ctx.demoState.helpTab = t.dataset.t; Demo.reopen(); }
        const m = e.target.closest('[data-m]'); if (m) { ctx.demoState.mn = +m.dataset.m; Demo.reopen(); }
        if (e.target.closest('[data-fb]')) UI.confirm({ title: '意見回饋', body: '<p>正式版這顆會打開老師設定的意見回饋表單(和現在一樣)。</p>', ok: '', cancel: '知道了' });
      });
    },
    pick(ver) {
      const v = D.changelog.find(x => x.version === ver); ctx.stage.select && ctx.stage.select(ver);
      sheet(`<span class="gw-tag is-new">版本 ${esc(v.version)}</span><h3 class="gw-h" style="margin-top:8px">${esc(v.date)} 的更新</h3><ul>${v.items.filter(i => i.who !== '老師').map(i => `<li style="margin:6px 0">${esc(i.text)}</li>`).join('')}</ul>`);
    }
  };

  /* ================= 更多(作業、積木冒險、蜂巢戰紀、獎品):正式版照原樣搬進對應的建築 ================= */
  const more = {
    name: '更多建築', sub: '作業、積木冒險、蜂巢戰紀、獎品',
    mount() {
      title('其他建築', '這幾個功能進到建築裡也用同一套介面');
      ctx.stage.show('more', [], () => {});
      const rows = [
        ['hw', '交作品佈告欄', '作業', '2 份可以交:「我的家鄉」小書(還沒交)、自然觀察紀錄(已交,老師看過了)', 'is-warn', '1 份還沒交'],
        ['blocks', '學習塔 · 積木冒險', '積木冒險', '老師開了 3 個任務,你過了 1 個(★★)', 'is-warn', '2 個還沒過'],
        ['hive', '蜂巢', '蜂巢戰紀', '目前沒有在打。老師開戰時蜂巢會亮起來', 'is-lock', '沒有在打'],
        ['market', '市集櫃台', '獎品', '老師上架的實體獎品(兌換要等老師確認)', '', '3 樣上架中']
      ];
      side(`<h3 class="gw-h">其他建築</h3><ul class="gw-list">${rows.map(r => `<li class="gw-item"><span class="ic">${ic(r[0])}</span><div><b>${r[1]}</b><small>${r[3]}</small></div><span class="gw-tag ${r[4]}">${r[5]}</span></li>`).join('')}</ul>
        <h3 class="gw-h" style="margin-top:18px;font-size:20px">四種狀態的樣子</h3><p class="gw-sub">每一棟建築遇到這些情況都長一樣:</p>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-top:8px">
          <div class="gw-panel" style="padding:4px">${UI.state('loading')}</div><div class="gw-panel" style="padding:4px">${UI.state('empty', '還沒有東西', '老師出了就會出現。')}</div>
          <div class="gw-panel" style="padding:4px">${UI.state('error')}</div><div class="gw-panel" style="padding:4px;position:relative">${UI.state('locked')}</div></div>`);
    }
  };


  /* 市集三間店(果實店、家具工坊、獎品櫃台)上面共用的切換 */
  const shopTabs = cur => `<div class="rk-tabs" style="margin-bottom:10px">${[['room', '家具裝飾'], ['fruit', '技能果實'], ['prize', '獎品']].map(([k, n]) => `<button class="gw-btn is-ghost is-sm ${k === cur ? 'is-on' : ''}" data-shop="${k}">${n}</button>`).join('')}</div>`;
  document.addEventListener('click', e => { const b = e.target.closest('[data-shop]'); if (b && !b.classList.contains('is-on')) Demo.go(b.dataset.shop, e); });

  /* 作答小視窗(蜂巢戰紀用):一題、四個大選項 */
  function askOne(q, title) {
    return new Promise(res => {
      const box = document.createElement('div'); box.className = 'qz';
      box.innerHTML = `<div class="qz-card" role="dialog" aria-modal="true" aria-label="作答"><div class="qz-top"><b class="gw-h" style="margin:0;font-size:20px">${esc(title)}</b></div>
        <p class="qz-q">${esc(q.q)}</p><div class="qz-opts">${q.a.map((a, k) => `<button class="qz-opt" data-k="${'ABCD'[k]}" data-o="${k}">${esc(a)}</button>`).join('')}</div>
        <div class="qz-foot"><button class="gw-btn is-ghost" data-x>先不要</button><span class="gw-sub">選一個就送出</span></div></div>`;
      box.addEventListener('click', e => { const o = e.target.closest('[data-o]'); if (o) { box.remove(); res(+o.dataset.o); } if (e.target.closest('[data-x]')) { box.remove(); res(null); } });
      document.body.appendChild(box);
    });
  }

  /* ================= 蜂巢(蜂巢戰紀) ================= */
  const war = {
    name: '蜂巢戰紀', sub: '蜂巢',
    stand() {
      const W = Mock.war, n = W.groups.map((g, i) => ({ i, g, n: W.tiles.filter(t => t.owner === i).length })).sort((a, b) => b.n - a.n);
      let last = null, lr = 0; n.forEach((x, k) => { x.rank = x.n === last ? lr : k + 1; last = x.n; lr = x.rank; }); return n;
    },
    adj(t) { const W = Mock.war, D = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]]; return t.owner !== W.my && D.some(([a, b]) => { const x = W.tiles.find(u => u.q === t.q + a && u.r === t.r + b); return x && x.owner === W.my; }); },
    mount() {
      const W = Mock.war;
      W.tiles.forEach(t => { if (t.ends && t.ends < Date.now()) this.resolve(t, true); });   // 倒數到了就結算(正式版是重播時算)
      title('蜂巢戰紀', '和自己組相鄰的格子才能打');
      if (!W.running || ctx.demoState.warOff) {
        ctx.stage.show('war', [], () => {});
        side(`${UI.state('locked', '蜂巢戰紀現在沒有在打', '正式版這時候進不來:蜂巢門口會寫「蜂巢戰紀現在沒有在打」,進去的按鈕是灰的。老師開戰以後才打得開。')}<p style="margin-top:10px"><button class="gw-btn is-ghost is-sm" data-off>看開戰中的樣子</button></p>`)
          .addEventListener('click', e => { if (e.target.closest('[data-off]')) { ctx.demoState.warOff = false; Demo.reopen(); } });
        return;
      }
      ctx.stage.show('war', W.tiles.map(t => ({ id: t.id, kind: 'hex', q: t.q, r: t.r, label: t.owner != null ? W.groups[t.owner].name : '空地', owner: t.owner, base: t.base >= 0, color: t.owner != null ? W.groups[t.owner].c : null, state: this.adj(t) ? 'hot' : t.owner === W.my ? 'done' : '', prog: t.prog[W.my] || 0 })), id => this.pick(id));
      const st = this.stand();
      side(`<h3 class="gw-h">戰況</h3><p class="gw-sub">你是 <b style="color:${W.groups[W.my].c}">${W.groups[W.my].name}</b>。發亮的格子和你們的領地相鄰,點一格答一題,答對替你們組加 1 分。第一題答對開始 ${W.battle} 秒爭奪:空地有一組湊滿 ${W.threshold} 分立刻拿下;別組的地等倒數結束,滿 ${W.threshold} 分又最高分的那組拿下(最高分同分就沒人拿)。時間到沒湊滿,分數歸零。</p>
        <ul class="gw-list">${st.map(x => `<li class="gw-item ${x.i === W.my ? 'is-hot' : ''}"><span class="ic" style="background:${x.g.c};color:#fff;font-weight:700">${x.rank}</span><div><b>${x.g.name}${x.i === W.my ? '(你們)' : ''}</b><small>佔領 ${x.n} 格</small></div><span class="gw-tag">${W.weekly && W.reward[x.rank - 1] ? '週結算 +' + W.reward[x.rank - 1] : '—'}</span></li>`).join('')}</ul>
        <p class="gw-sub" style="margin-top:8px">答題本身不加個人積分。老師打開「每週結算」以後(預設關著),每週依佔領格數排名給整組每個人加分(預設 +5 / +3 / +1),同格數同名次。</p>
        <p style="margin-top:10px"><button class="gw-btn is-ghost is-sm" data-off>看沒有在打的樣子</button></p>`)
        .addEventListener('click', e => { if (e.target.closest('[data-off]')) { ctx.demoState.warOff = true; Demo.reopen(); } });
    },
    /* 倒數結束:滿門檻的組裡最高分而且唯一的那組拿下;同分沒人拿;不論結果分數歸零 */
    resolve(t, quiet) {
      const W = Mock.war, ok = Object.entries(t.prog).filter(([, v]) => v >= W.threshold).sort((a, b) => b[1] - a[1]);
      if (ok.length && !(ok[1] && ok[1][1] === ok[0][1])) { t.owner = +ok[0][0]; if (!quiet) UI.toast(`倒數結束:${W.groups[t.owner].name}拿下這一格`); }
      else if (!quiet) UI.toast(ok.length ? '倒數結束:最高分同分,這一格沒人拿' : '倒數結束:沒有一組湊滿,分數歸零');
      t.prog = {}; t.ends = 0;
    },
    pick(id) {
      const W = Mock.war, t = W.tiles.find(x => x.id === id); ctx.stage.select && ctx.stage.select(id);
      const can = this.adj(t), mine = t.owner === W.my, my = t.prog[W.my] || 0;
      const el = sheet(`<span class="gw-tag ${mine ? 'is-ok' : can ? 'is-warn' : ''}">${mine ? '你們的領地' : can ? '可以進攻' : '還不能打'}</span>
        <h3 class="gw-h" style="margin-top:8px">${t.base >= 0 ? W.groups[t.base].name + '的基地' : t.owner != null ? W.groups[t.owner].name + '的格子' : '空地'}</h3>
        ${Object.keys(t.prog).length ? `<dl class="gw-kv">${Object.entries(t.prog).map(([g, v]) => `<dt>${W.groups[g].name}</dt><dd><div class="gw-bar" style="width:160px;display:inline-block;vertical-align:middle"><i style="width:${v / W.threshold * 100}%;background:${W.groups[g].c}"></i></div> ${v} / ${W.threshold}</dd>`).join('')}</dl>` : ''}
        ${t.ends ? `<p class="gw-sub" style="color:#8a5307;font-weight:700">爭奪中,還剩 ${Math.max(0, Math.round((t.ends - Date.now()) / 1000))} 秒</p>` : ''}
        <p class="gw-sub">${mine ? '這一格是你們的。沒有「防守」這個動作,被別組搶走就要搶回來。' : can ? (t.owner == null ? `空地:你們湊滿 ${W.threshold} 分就立刻拿下(現在 ${my} 分)。` : `別組的地:倒數結束時,你們滿 ${W.threshold} 分又是最高分才拿得下(現在 ${my} 分)。`) : '這一格沒有和你們的領地相鄰,先拿下旁邊的格子。'}</p>
        <div style="display:flex;gap:10px;margin-top:12px;flex-wrap:wrap">${can ? `<button class="gw-btn is-gold" data-go>${ic('hive')}答一題</button>` : ''}${t.ends ? '<button class="gw-btn is-ghost is-sm" data-end>(DEMO)快轉到倒數結束</button>' : ''}</div>`);
      const end = el.querySelector('[data-end]'); if (end) end.onclick = () => { this.resolve(t); Demo.reopen(); setTimeout(() => this.pick(id), 60); };
      const g = el.querySelector('[data-go]'); if (g) g.onclick = async () => {
        el.remove(); const q = W.qs[W.qi++ % W.qs.length], k = await askOne(q, '蜂巢戰紀 · 進攻');
        if (k == null) return;
        if (k !== q.ok) { UI.toast('答錯了,這一格先不加分。換一題再試試', true); return Demo.reopen(); }
        if (!t.ends) t.ends = Date.now() + W.battle * 1000;   // 這一格沒有爭奪就開一場
        t.prog[W.my] = (t.prog[W.my] || 0) + 1;
        if (t.owner == null && t.prog[W.my] >= W.threshold) { t.owner = W.my; t.prog = {}; t.ends = 0; UI.toast(`拿下一格!${W.groups[W.my].name}現在有 ${W.tiles.filter(x => x.owner === W.my).length} 格(DEMO)`); }
        else UI.toast(`答對了!你們在這一格 ${t.prog[W.my]} 分${t.owner != null && t.prog[W.my] >= W.threshold ? ',倒數結束時最高分就拿下' : ''}(DEMO)`);
        Demo.reopen(); setTimeout(() => this.pick(id), 60);
      };
    }
  };

  /* ================= 交作品佈告欄(作業) ================= */
  const homework = {
    name: '作業', sub: '交作品佈告欄',
    mount() {
      title('作業', '老師開放繳交的作業貼在這裡');
      const list = ctx.demoState.hwEmpty ? [] : Mock.homework, tag = h => h.sub ? ['is-ok', '已繳交'] : h.overdue ? ['is-bad', '已逾期'] : ['is-warn', '還沒交'];
      ctx.stage.show('homework', list.map(h => ({ id: h.id, kind: 'paper', label: h.name, state: h.sub ? 'done' : 'hot', tag: tag(h)[1] })), id => this.pick(id));
      side(`<h3 class="gw-h">作業</h3>${list.length ? `<ul class="gw-list">${list.map(h => `<li class="gw-item ${!h.sub ? 'is-hot' : ''}"><span class="ic">${ic('hw')}</span><div><b>${esc(h.name)}</b><small>期限 ${esc(h.due)}${h.pts ? ` · 繳交可得 ${h.pts} 分` : ''}</small></div><span class="gw-tag ${tag(h)[0]}">${tag(h)[1]}</span></li>`).join('')}</ul>` : UI.state('empty', '現在沒有要交的作業', '正式版這時候進不來:佈告欄門口會寫「現在沒有要交的作業」,進去的按鈕是灰的。老師開放繳交以後才打得開。')}
        <p style="margin-top:12px"><button class="gw-btn is-ghost is-sm" data-empty>${ctx.demoState.hwEmpty ? '看有作業的樣子' : '看沒有作業的樣子'}</button></p>`)
        .addEventListener('click', e => { const b = e.target.closest('.gw-item'); if (b) { const i = [...b.parentNode.children].indexOf(b); this.pick(list[i].id); } if (e.target.closest('[data-empty]')) { ctx.demoState.hwEmpty = !ctx.demoState.hwEmpty; Demo.reopen(); } });
    },
    pick(id) {
      const h = Mock.homework.find(x => x.id === id); ctx.stage.select && ctx.stage.select(id);
      const el = sheet(`<span class="gw-tag ${h.sub ? 'is-ok' : h.overdue ? 'is-bad' : 'is-warn'}">${h.sub ? '已繳交' : h.overdue ? '已逾期' : '還沒交'}</span>
        <h3 class="gw-h" style="margin-top:8px">${esc(h.name)}</h3><p class="gw-sub">${esc(h.desc)}</p>
        <dl class="gw-kv"><dt>期限</dt><dd>${esc(h.due)}</dd>${h.pts ? `<dt>繳交可得</dt><dd>${h.pts} 分</dd>` : ''}${h.sub ? `<dt>你交的</dt><dd>${esc(h.sub.fileName)}(${esc(h.sub.at)})</dd>` : ''}</dl>
        <p class="gw-sub">${h.sub ? '再傳一次會換成新的那一份。' : h.overdue ? '過了期限還是可以交,老師會看到。' : ''}檔名會自動改成你的班級和座號,一個檔案最大 50 MB。</p>
        <div style="margin-top:12px"><button class="gw-btn ${h.sub ? 'is-ghost' : 'is-gold'}" data-up>${ic('hw')}${h.sub ? '重新繳交' : '選擇檔案繳交'}</button></div>`);
      el.querySelector('[data-up]').onclick = () => {
        const bar = document.createElement('div'); bar.innerHTML = `<div class="gw-bar" style="margin-top:12px"><i style="width:0%"></i></div><p class="gw-sub" style="margin-top:6px" data-p>上傳中 0%…先別關掉這一頁</p>`; el.appendChild(bar);
        let p = 0; const tk = setInterval(() => { p = Math.min(100, p + 20); bar.querySelector('i').style.width = p + '%'; bar.querySelector('[data-p]').textContent = `上傳中 ${p}%…先別關掉這一頁`;
          if (p >= 100) { clearInterval(tk); h.sub = { fileName: `五年三班07_${h.name.replace(/[「」]/g, '')}.jpg`, at: '剛剛' }; h.overdue = false; UI.toast('交出去了!(DEMO,沒有真的上傳)'); Demo.reopen(); setTimeout(() => this.pick(id), 60); } }, 260);
      };
    }
  };

  /* ================= 學習塔 · 積木工坊(積木冒險) ================= */
  const blocks = {
    name: '積木冒險', sub: '學習塔',
    mount() {
      title('積木冒險', '拼積木讓 micro:bit 動起來');
      const L = Mock.blocks, total = L.reduce((a, t) => a + t.stars, 0), cur = L.findIndex((t, i) => Mock.bkUnlocked(i) && t.stars === 0);
      ctx.stage.show('blocks', L.map((t, i) => ({ id: t.id, kind: 'level', n: i + 1, label: `第 ${i + 1} 關 · ${t.name}`, stars: t.stars, state: !Mock.bkUnlocked(i) ? 'lock' : t.stars ? 'done' : 'hot', cur: i === cur, free: !!t.free })), id => this.pick(id));
      side(`<h3 class="gw-h">關卡</h3><p class="gw-sub">★ ${total} / ${L.length * 3}。上一關拿到至少一顆星,下一關才會打開;老師標「隨時可挑戰」的不用等。</p>
        <ul class="gw-list">${L.map((t, i) => { const lk = !Mock.bkUnlocked(i); return `<li class="gw-item ${i === cur ? 'is-hot' : ''}" data-b="${t.id}"><span class="ic">${ic(lk ? 'lock' : 'blocks')}</span><div><b>第 ${i + 1} 關 · ${esc(t.name)}</b><small>${'★'.repeat(t.stars)}${'☆'.repeat(3 - t.stars)} · ${t.pts} 分${t.free ? ' · 隨時可挑戰' : ''}</small></div><span class="gw-tag ${lk ? 'is-lock' : t.stars ? 'is-ok' : 'is-warn'}">${lk ? '還沒開' : t.stars ? '過了' : '可以玩'}</span></li>`; }).join('')}</ul>`)
        .addEventListener('click', e => { const b = e.target.closest('[data-b]'); if (b) this.pick(b.dataset.b); });
    },
    pick(id) {
      const L = Mock.blocks, i = L.findIndex(x => x.id === id), t = L[i], lk = !Mock.bkUnlocked(i); ctx.stage.select && ctx.stage.select(id);
      const el = sheet(`<span class="gw-tag ${lk ? 'is-lock' : t.stars ? 'is-ok' : 'is-warn'}">${lk ? '還沒開' : t.stars ? '過了' : '可以玩'}</span>
        <h3 class="gw-h" style="margin-top:8px">第 ${i + 1} 關 · ${esc(t.name)}</h3><p class="gw-sub">${esc(t.spec)}</p>
        <dl class="gw-kv"><dt>星星</dt><dd style="color:#c98a12;font-size:20px">${'★'.repeat(t.stars)}<span style="color:#c9bfae">${'☆'.repeat(3 - t.stars)}</span></dd><dt>過關</dt><dd>${t.pts} 分${t.paid ? '(已經拿過了,分數只發一次;星星還可以再往上)' : '(交了以後老師那邊重新檢查才算)'}</dd></dl>
        ${lk ? `<p class="gw-sub">先在第 ${i} 關拿到一顆星,這一關就會打開。技能果實「開路」可以先打開一關。</p>` : `<div style="margin-top:12px"><button class="gw-btn is-gold" data-go>${ic('blocks')}開始拼</button></div>`}`);
      const g = el.querySelector('[data-go]'); if (g) g.onclick = () => UI.confirm({ title: '要開始拼了', body: '<p>正式版會打開原本的積木編輯器(左邊積木、右邊模擬 micro:bit,「檢查看看」判對錯)。這是 DEMO,不會真的打開。</p>', ok: '', cancel: '知道了' });
    }
  };

  /* ================= 市集 · 獎品櫃台(獎品) ================= */
  const prize = {
    name: '獎品', sub: '兌換市集',
    mount() {
      title('獎品', '老師上架的獎品;換了以後等老師發給你');
      const L = ctx.demoState.prizeEmpty ? [] : Mock.prizes, me = Mock.me;
      const st = p => p.stock === 0 ? ['is-lock', '已兌完'] : Mock.prizeWait.has(p.id) ? ['is-warn', '處理中'] : (p.price && me.currentPoints >= p.price) || (p.star && me.stars >= p.star) ? ['is-ok', '換得起'] : ['', '還差一點'];
      ctx.stage.show('prize', L.map(p => ({ id: p.id, kind: 'prize', icon: p.icon, label: p.name, state: p.stock === 0 ? 'lock' : Mock.prizeWait.has(p.id) ? 'done' : '', price: p.price, star: p.star })), id => this.pick(id));
      side(`${shopTabs('prize')}<h3 class="gw-h">獎品</h3>${L.length ? `<ul class="gw-list">${L.map(p => `<li class="gw-item" data-p="${p.id}"><span class="ic" style="font-size:24px">${p.icon}</span><div><b>${esc(p.name)}</b><small>${p.price ? p.price + ' 點' : ''}${p.price && p.star ? ' 或 ' : ''}${p.star ? '★ ' + p.star : ''}${p.stock != null ? ` · ${p.stock ? '剩 ' + p.stock + ' 份' : '已兌完'}` : ''}</small></div><span class="gw-tag ${st(p)[0]}">${st(p)[1]}</span></li>`).join('')}</ul>` : UI.state('empty', '櫃台還沒有獎品', '老師上架之後就會擺出來。')}
        <p style="margin-top:12px"><button class="gw-btn is-ghost is-sm" data-empty>${ctx.demoState.prizeEmpty ? '看有獎品的樣子' : '看沒有獎品的樣子'}</button></p>`)
        .addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (b) this.pick(b.dataset.p); if (e.target.closest('[data-empty]')) { ctx.demoState.prizeEmpty = !ctx.demoState.prizeEmpty; Demo.reopen(); } });
    },
    pick(id) {
      const p = Mock.prizes.find(x => x.id === id), me = Mock.me, wait = Mock.prizeWait.has(id), out = p.stock === 0; ctx.stage.select && ctx.stage.select(id);
      const btn = (cur, price, have, unit) => price ? (have >= price ? `<button class="gw-btn ${cur === 'star' ? 'is-wood' : 'is-gold'}" data-buy="${cur}">${cur === 'star' ? '★ ' + price : price + ' 點'}換</button>` : `<button class="gw-btn" data-short="${price - have}${unit}">還差 ${price - have} ${unit}</button>`) : '';
      const el = sheet(`<div style="display:grid;grid-template-columns:72px 1fr;gap:14px;align-items:center"><span style="font-size:58px;text-align:center">${p.icon}</span><div>${wait ? '<span class="gw-tag is-warn">處理中</span>' : out ? '<span class="gw-tag is-lock">已兌完</span>' : ''}<h3 class="gw-h" style="margin-top:4px">${esc(p.name)}</h3><p class="gw-sub">${esc(p.desc)}</p></div></div>
        <dl class="gw-kv">${p.price ? `<dt>積分</dt><dd>${p.price} 點(你有 ${me.currentPoints} 點可用)</dd>` : ''}${p.star ? `<dt>星星</dt><dd>★ ${p.star}(你有 ${me.stars} 顆)</dd>` : ''}${p.stock != null ? `<dt>庫存</dt><dd>${p.stock ? '剩 ' + p.stock + ' 份' : '已兌完'}</dd>` : ''}</dl>
        <p class="gw-sub">換了以後老師那邊會收到,老師把東西給你以後才算完成。</p>
        <div style="display:flex;gap:10px;margin-top:12px;flex-wrap:wrap">${wait ? '<button class="gw-btn" disabled>處理中</button>' : out ? '<button class="gw-btn" disabled>已兌完</button>' : btn('point', p.price, me.currentPoints, '點') + btn('star', p.star, me.stars, '★')}</div>`);
      el.querySelectorAll('[data-short]').forEach(b => b.onclick = () => UI.toast(`還差 ${b.dataset.short}。上課表現好、交作業都會加分喔`, true));
      el.querySelectorAll('[data-buy]').forEach(b => b.onclick = async () => {
        const cur = b.dataset.buy, price = cur === 'star' ? p.star : p.price;
        if (!(await UI.confirm({ title: `用 ${cur === 'star' ? '★ ' + price : price + ' 點'}換「${esc(p.name)}」?`, body: `<p>${cur === 'star' ? `換完星星剩 ${me.stars - price} 顆` : `換完可用積分剩 ${me.currentPoints - price} 點(累積積分不會少)`}。老師確認以前會顯示「處理中」。</p>`, ok: '換', tone: 'is-gold' }))) return;
        if (cur === 'star') me.stars -= price; else me.currentPoints -= price; if (p.stock) p.stock--; Mock.prizeWait.add(id);
        UI.refreshMoney(); UI.toast(`換了「${p.name}」,等老師發給你(DEMO 不會真的扣點)`); Demo.reopen(); setTimeout(() => this.pick(id), 60);
      });
    }
  };

  const ALL = { quiz, blocks, logic, war, homework, achieve, fruit, room, prize, rank, arcade, help, more };
  return { ALL, mount(id, c) { ctx = c; ALL[id].mount(); }, GAMES, STG, STG_NAME };
})();
