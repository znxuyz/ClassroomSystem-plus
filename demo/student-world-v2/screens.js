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
    name: '學習塔', sub: '測驗任務',
    mount() {
      title('學習塔', '老師出的測驗會變成卷軸掛在這裡');
      const list = ctx.demoState.quizEmpty ? [] : Mock.quizzes;
      const stat = q => q.status === 'open' ? ['is-warn', '待作答'] : q.status === 'sent' ? ['', '等老師結算'] : ['is-ok', '已結算'];
      ctx.stage.show('quiz', list.map(q => ({ id: q.id, kind: 'scroll', label: q.title, state: q.status === 'open' ? 'hot' : q.status === 'done' ? 'done' : '' })), id => this.pick(id));
      side(`<h3 class="gw-h">任務清單</h3><p class="gw-sub">點卷軸或清單上的任務看內容。</p>
        ${list.length ? `<ul class="gw-list">${list.map(q => `<li class="gw-item ${q.status === 'open' ? 'is-hot' : ''}"><span class="ic">${ic('scroll')}</span><div><b>${esc(q.title)}</b><small>${esc(q.due)} · ${esc(q.mode)}</small></div><button class="gw-btn is-sm ${q.status === 'open' ? '' : 'is-ghost'}" data-q="${q.id}">${q.status === 'open' ? '查看' : '看結果'}</button></li>`).join('')}</ul>`
          : UI.state('empty', '目前沒有待作答的測驗', '老師出新的測驗時,卷軸會出現在這裡,通知也會響。')}
        <p style="margin-top:14px"><button class="gw-btn is-ghost is-sm" data-empty>${ctx.demoState.quizEmpty ? '看有測驗的樣子' : '看沒有測驗的樣子'}</button></p>`)
        .addEventListener('click', e => {
          const b = e.target.closest('[data-q]'); if (b) this.pick(b.dataset.q);
          if (e.target.closest('[data-empty]')) { ctx.demoState.quizEmpty = !ctx.demoState.quizEmpty; Demo.reopen(); }
        });
    },
    pick(id) {
      const q = Mock.quizzes.find(x => x.id === id); ctx.stage.select && ctx.stage.select(id);
      const el = sheet(`<span class="gw-tag ${q.status === 'open' ? 'is-warn' : q.status === 'done' ? 'is-ok' : ''}">${q.status === 'open' ? '待作答' : q.status === 'sent' ? '等老師結算' : '已結算'}</span>
        <h3 class="gw-h" style="margin-top:8px">${esc(q.title)}</h3>
        <dl class="gw-kv"><dt>科目</dt><dd>${esc(q.subj)}</dd><dt>期限</dt><dd>${esc(q.due)}</dd><dt>方式</dt><dd>${esc(q.mode)}${q.questions ? ` · ${q.questions.length} 題` : ''}</dd>
        ${q.reward ? `<dt>獎勵</dt><dd>${esc(q.reward)}(老師結算後才加分)</dd>` : ''}${q.got ? `<dt>結果</dt><dd>${esc(q.got)}${q.pts ? ` · 拿到 ${q.pts} 分` : ''}</dd>` : ''}</dl>
        ${q.status === 'open' ? `<p class="gw-sub" style="margin-top:10px">你有技能果實「刪去」:作答時可以對一題用一次,畫掉一個錯的選項。</p><div style="display:flex;gap:10px;margin-top:14px"><button class="gw-btn is-gold" data-go>${ic('scroll')}開始作答</button></div>` : ''}`);
      const g = el.querySelector('[data-go]'); if (g) g.onclick = () => { el.remove(); this.play(q); };
    },
    /* 作答:題目大、選項大,背景暗下來;一題一頁 */
    play(q) {
      const pick = []; let i = 0;
      const box = document.createElement('div'); box.className = 'qz'; document.body.appendChild(box);
      const draw = () => {
        const it = q.questions[i], K = 'ABCD';
        box.innerHTML = `<div class="qz-card" role="dialog" aria-modal="true" aria-label="作答">
          <div class="qz-top"><b class="gw-h" style="margin:0;font-size:20px">${esc(q.title)}</b><div class="qz-steps" aria-label="第 ${i + 1} 題,共 ${q.questions.length} 題">${q.questions.map((_, k) => `<i class="${k === i ? 'is-on' : pick[k] != null ? 'is-done' : ''}"></i>`).join('')}</div></div>
          <p class="qz-q">${i + 1}. ${esc(it.q)}</p>
          <div class="qz-opts" role="radiogroup">${it.a.map((a, k) => `<button class="qz-opt ${pick[i] === k ? 'is-pick' : ''} ${it.cut === k ? 'is-cut' : ''}" data-k="${K[k]}" data-o="${k}" role="radio" aria-checked="${pick[i] === k}" ${it.cut === k ? 'disabled' : ''}>${esc(a)}</button>`).join('')}</div>
          <div class="qz-foot"><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="gw-btn is-ghost" data-prev ${i ? '' : 'disabled'}>${ic('back')}上一題</button>
            ${Mock.cut.have && !Mock.cut.used ? `<button class="gw-btn is-wood" data-cut>${ic('fruit')}用「刪去」</button>` : ''}</div>
            ${i < q.questions.length - 1 ? `<button class="gw-btn" data-next ${pick[i] == null ? 'disabled' : ''}>下一題</button>` : `<button class="gw-btn is-gold" data-send ${pick.filter(v => v != null).length < q.questions.length ? 'disabled' : ''}>交卷</button>`}</div></div>`;
      };
      box.addEventListener('click', async e => {
        const o = e.target.closest('[data-o]'); if (o) { pick[i] = +o.dataset.o; draw(); return; }
        if (e.target.closest('[data-next]')) { i++; draw(); } if (e.target.closest('[data-prev]')) { i--; draw(); }
        if (e.target.closest('[data-cut]')) { const it = q.questions[i]; it.cut = it.a.findIndex((_, k) => k !== it.ok && k !== pick[i]); Mock.cut.used = true; UI.toast('畫掉了一個一定不對的選項'); draw(); }
        if (e.target.closest('[data-send]')) {
          if (!(await UI.confirm({ title: '確定要交卷了嗎?', body: '<p>交出去以後就不能改了。老師結算之後才會加分。</p>', ok: '交卷' }))) return;
          const right = q.questions.filter((it, k) => pick[k] === it.ok).length;
          box.innerHTML = `<div class="qz-card"><div class="qz-reward"><div class="qz-burst"><img src="${petImg(Mock.me.pet, Mock.stage())}" alt=""></div>
            <span class="gw-ribbon is-sea">交卷完成</span><div class="big">${right} / ${q.questions.length}</div>
            <p class="gw-sub">答對 ${right} 題。照老師設定「${esc(q.reward)}」,結算後會加 ${right * 2} 分;老師結算前,這份會顯示「等老師結算」。</p>
            <p class="gw-sub" style="font-size:13px">(這是 DEMO,不會真的送出,也不會加分)</p>
            <button class="gw-btn is-gold" data-ok>回到學習塔</button></div></div>`;
          q.status = 'sent'; q.due = '老師結算中'; q.got = `${right} / ${q.questions.length} 題`;
        }
        if (e.target.closest('[data-ok]')) { box.remove(); Demo.reopen(); }
      });
      draw();
    }
  };

  /* ================= 冒險地圖(邏輯挑戰) ================= */
  const STG = ['S0', 'S1', 'S2', 'S3', 'S4'], STG_NAME = { S0: '學園', S1: '淺山森林', S2: '霧林溪谷', S3: '海岸濕地', S4: '高山雲海' };
  const logic = {
    name: '冒險地圖', sub: '邏輯挑戰',
    mount() {
      title('冒險地圖', '35 位夥伴各有 10 個問題,哪一題都可以先做');
      const groups = D.logic, st = g => { const n = Mock.solved[g.code] || 0; return n >= g.n ? 'done' : n ? 'part' : ''; };
      const cur = groups.find(g => st(g) === 'part') || groups.find(g => !st(g));
      ctx.stage.show('logic', groups.map(g => ({ id: g.code, kind: 'node', label: g.name, state: st(g), stage: g.stage, cur: g === cur })), id => this.pick(id));
      const per = STG.map(s => { const gs = groups.filter(g => g.stage === s), n = gs.reduce((a, g) => a + (Mock.solved[g.code] || 0), 0), all = gs.reduce((a, g) => a + g.n, 0); return { s, gs, n, all }; });
      side(`<h3 class="gw-h">冒險進度</h3><p class="gw-sub">守護獸站在你正在幫的夥伴旁邊。金色是已經認識的夥伴。</p>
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
    name: '榮耀展示館', sub: '成就',
    mount() {
      const cat = ctx.demoState.achCat || 'pet', bs = allBadges(), cats = CATS(), here = bs.filter(b => b.cat === cat);
      title('榮耀展示館', `已拿到 ${bs.filter(b => Mock.got.has(b.id)).length} / ${bs.length} 個`);
      ctx.stage.show('achieve', here.map(b => ({ id: b.id, kind: 'badge', label: b.name, state: Mock.got.has(b.id) ? 'done' : 'lock', tier: b.tier, b })), id => this.pick(id));
      const s = side(`<h3 class="gw-h">展區</h3><div class="rk-tabs">${cats.map(c => `<button class="gw-btn is-ghost is-sm ${c.id === cat ? 'is-on' : ''}" data-cat="${c.id}">${esc(c.name)} ${bs.filter(b => b.cat === c.id && Mock.got.has(b.id)).length}/${bs.filter(b => b.cat === c.id).length}</button>`).join('')}</div>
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
    name: '魔法果實店', sub: '技能果實',
    mount() {
      title('魔法果實店', '果實讓守護獸學會技能;守護獸長大,技能也變強');
      const st = Mock.stage(), list = D.skills;
      ctx.stage.show('fruit', list.map(s => ({ id: s.id, kind: 'fruit', label: s.name, state: Mock.ownedFruits.has(s.id) ? 'done' : '', img: `${ART}skill/${s.img}.webp`, area: s.area })), id => this.pick(id));
      side(`<h3 class="gw-h">貨架</h3><p class="gw-sub">你的守護獸是「${STAGE_NAMES[st]}」。每一種果實一人一顆,有了就不能再買。</p>
        ${Object.keys(D.skillAreas).map(a => `<h4 style="margin:14px 0 6px;font:700 17px var(--f-title)">${esc(D.skillAreas[a].name)}</h4><ul class="gw-list" style="margin:0">${list.filter(s => s.area === a).map(s => `<li class="gw-item"><span class="ic"><img src="${ART}skill/${s.img}.webp" alt="" style="width:40px;height:40px"></span><div><b>${esc(s.name)}</b><small>${esc(s.short)}</small></div><button class="gw-btn is-sm ${Mock.ownedFruits.has(s.id) ? 'is-ghost' : ''}" data-f="${s.id}">${Mock.ownedFruits.has(s.id) ? '已擁有' : s.price + ' 點'}</button></li>`).join('')}</ul>`).join('')}`)
        .addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (b) this.pick(b.dataset.f); });
    },
    pick(id) {
      const s = D.skills.find(x => x.id === id), st = Mock.stage(), owned = Mock.ownedFruits.has(id), short = Math.max(0, s.price - Mock.me.currentPoints); ctx.stage.select && ctx.stage.select(id);
      const lv = s.levels.map((l, k) => `<tr style="${k === st ? 'background:#fff1c4;font-weight:700' : ''}"><td style="padding:6px 8px">${STAGE_NAMES[k]}${k === st ? '(現在)' : ''}</td><td style="padding:6px 8px">${l.n ? esc(l.text) : '<span style="color:var(--ink-3)">這一階還用不了</span>'}</td></tr>`).join('');
      const el = sheet(`<div style="display:grid;grid-template-columns:96px 1fr;gap:14px;align-items:center"><img src="${ART}skill/${s.img}.webp" alt="" style="width:96px;height:96px">
        <div><span class="gw-tag">${esc(D.skillAreas[s.area].name)}</span> ${owned ? '<span class="gw-tag is-ok">已擁有</span>' : ''}<h3 class="gw-h" style="margin-top:6px">${esc(s.name)}</h3><p class="gw-sub">${esc(s.desc)}</p></div></div>
        <table style="width:100%;border-collapse:collapse;margin-top:12px;font-size:15px"><tbody>${lv}</tbody></table>
        <div style="display:flex;gap:10px;align-items:center;justify-content:space-between;margin-top:14px;flex-wrap:wrap"><span class="gw-pill"><span class="gw-coin">分</span>${s.price}</span>
          ${owned ? '<button class="gw-btn" disabled>已擁有</button>' : short ? `<button class="gw-btn" data-buy>還差 ${short} 點</button>` : `<button class="gw-btn is-gold" data-buy>兌換</button>`}</div>`);
      const b = el.querySelector('[data-buy]'); if (b) b.onclick = async () => {
        if (short) { UI.toast(`可用積分還差 ${short} 點。上課表現好、交作業都會加分喔`, true); return; }
        if (!(await UI.confirm({ title: `用 ${s.price} 點換「${esc(s.name)}」?`, body: `<p>兌換後可用積分剩 ${Mock.me.currentPoints - s.price} 點(累積積分不會少,守護獸不會退化)。</p>`, ok: '兌換', tone: 'is-gold' }))) return;
        const r = Mock.buy('fruit', s, 'point'); if (!r.ok) { UI.toast(r.why, true); return; }
        UI.refreshMoney(); UI.toast(`換到「${s.name}」了!(DEMO 不會真的扣點)`); Demo.reopen(); setTimeout(() => this.pick(id), 50);
      };
    }
  };

  /* ================= 家具工坊(家具裝飾、房間風格) ================= */
  const room = {
    name: '家具工坊', sub: '家具裝飾',
    mount() {
      title('家具工坊', '做好的家具會送到你的房間,點房間就能擺');
      const items = (window.PET_ROOM_ITEMS || []).map(i => ({ ...i, cat: '家具' })).concat((window.PET_ROOM_STYLES || []).filter(s => !s.free).map(s => ({ ...s, cat: '房間風格' })));
      ctx.stage.show('room', items.map(i => ({ id: i.id, kind: 'furn', label: i.name, state: Mock.ownedRoom.has(i.id) ? 'done' : '', cat: i.cat })), id => this.pick(id, items));
      side(`<h3 class="gw-h">型錄</h3><p class="gw-sub">家具一件只需要一個。用積分或星星都可以換。</p>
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
    name: '榮耀廣場', sub: '排行榜',
    mount() {
      const tab = ctx.demoState.rankTab || 'individual', rows = tab === 'group' ? Mock.rankGroups() : tab === 'star' ? Mock.rankStars() : Mock.rankIndividual();
      const myId = tab === 'group' ? Mock.groups.find(g => g.ids.includes('s1')).name : 's1', me = rows.find(r => r.id === myId);
      title('榮耀廣場', tab === 'star' ? '照拿到的星星排' : '照「累積積分」排(兌換花掉的不會扣);同分同名次');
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
    name: '冒險者公會', sub: '遊戲大廳',
    mount() {
      title('冒險者公會', '三道傳送門通往三個遊戲;老師關起來的會顯示維護中');
      const off = ctx.demoState.gameOff;
      ctx.stage.show('arcade', GAMES.map(g => ({ id: g.id, kind: 'portal', label: g.name, state: off === g.id ? 'lock' : '', c1: g.c1, c2: g.c2 })), id => this.pick(id));
      side(`<h3 class="gw-h">委託板</h3><ul class="gw-list">${GAMES.map(g => `<li class="gw-item"><span class="ic">${ic(g.icon)}</span><div><b>${esc(g.name)}</b><small>${off === g.id ? '維護中' : esc(g.prog)}</small></div><button class="gw-btn is-sm" data-g="${g.id}">看看</button></li>`).join('')}</ul>
        <p style="margin-top:12px"><button class="gw-btn is-ghost is-sm" data-off>${off ? '看全部開放的樣子' : '看「卡牌收藏維護中」的樣子'}</button></p>`)
        .addEventListener('click', e => { const b = e.target.closest('[data-g]'); if (b) this.pick(b.dataset.g); if (e.target.closest('[data-off]')) { ctx.demoState.gameOff = off ? null : 'cards'; Demo.reopen(); } });
    },
    pick(id) {
      const g = GAMES.find(x => x.id === id), off = ctx.demoState.gameOff === id; ctx.stage.select && ctx.stage.select(id);
      const el = sheet(`${off ? '<span class="gw-tag is-lock">維護中</span>' : `<span class="gw-tag is-ok">開放中</span>`} ${g.tags.map(t => `<span class="gw-tag">${t}</span>`).join(' ')}
        <h3 class="gw-h" style="margin-top:8px">${esc(g.name)}</h3><p class="gw-sub">${esc(g.blurb)}</p><p style="font-weight:700;margin:10px 0 0">${off ? '老師暫時關起來了' : esc(g.prog)}</p>
        <div style="margin-top:14px"><button class="gw-btn is-gold" data-go ${off ? 'disabled' : ''}>${ic('guild')}穿過傳送門</button></div>`);
      const b = el.querySelector('[data-go]'); if (b) b.onclick = () => UI.confirm({ title: '要進遊戲了', body: '<p>正式版會打開原本的遊戲畫面(規則、存檔都不變)。這是 DEMO,不會真的進去。</p>', ok: '', cancel: '知道了' });
    }
  };

  /* ================= 島嶼公告欄與冒險者手冊(說明、版本更新、意見回饋) ================= */
  const MANUAL = [
    ['守護獸怎麼長大', '老師幫你加分,累積積分就會變多。累積 15 分變幼獸、50 分變成獸、150 分變守護神獸。兌換花掉的是「可用積分」,累積積分不會少,守護獸不會退化。'],
    ['積分與星星', '可用積分拿來兌換。星星是積木冒險過關拿的,有些家具也能用星星換。排行榜看的是累積積分,星星另外有一個榜。'],
    ['兌換', '魔法果實店換技能果實,家具工坊換家具與房間風格,市集的櫃台換老師上架的獎品。果實和家具一樣一個就夠,有了就不能再買。'],
    ['學習塔', '老師出的測驗在這裡。一般測驗交卷後等老師結算才加分;搶答類照名次給分。'],
    ['冒險地圖', '邏輯挑戰有 35 位夥伴,每位有 10 個問題,哪一題都能先做。看提示會少拿一點分,最少 1 分。作答時離開全螢幕會作廢。'],
    ['冒險者公會', '遊戲大廳的三個遊戲:秘儀地城、卡牌收藏、拼圖指揮隊。老師可以分別關起來。'],
    ['在島上走', '點地面走過去、點建築名牌直接走到門口,或用家門口的傳送石。下面那一排可以直接到每一棟。']
  ];
  const help = {
    name: '公告欄與手冊', sub: '說明與版本更新',
    mount() {
      const tab = ctx.demoState.helpTab || 'notice';
      title(tab === 'notice' ? '島嶼公告欄' : '冒險者手冊', tab === 'notice' ? '每次更新都貼在這裡' : '不會的事情翻這本');
      const notes = D.changelog.filter(v => v.items.some(i => i.who !== '老師')).slice(0, 6);
      ctx.stage.show('help', notes.map((v, k) => ({ id: v.version, kind: 'note', label: v.version, state: k === 0 ? 'hot' : '' })), id => this.pick(id));
      const s = side(`<div class="rk-tabs"><button class="gw-btn is-ghost is-sm ${tab === 'notice' ? 'is-on' : ''}" data-t="notice">公告欄</button><button class="gw-btn is-ghost is-sm ${tab === 'manual' ? 'is-on' : ''}" data-t="manual">手冊</button><button class="gw-btn is-ghost is-sm" data-fb>意見回饋</button></div>
        ${tab === 'notice' ? `<div class="nt-board" style="margin-top:14px">${notes.map((v, k) => `<div class="nt" style="--rot:${[-1.5, 1, -0.5, 1.4, -1, 0.6][k]}deg"><b>${esc(v.version)} · ${esc(v.date)}</b><ul>${v.items.filter(i => i.who !== '老師').slice(0, 2).map(i => `<li>${esc(i.text.length > 70 ? i.text.slice(0, 70) + '…' : i.text)}</li>`).join('')}</ul></div>`).join('')}</div>`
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

  const ALL = { quiz, logic, achieve, fruit, room, rank, arcade, help, more };
  return { ALL, mount(id, c) { ctx = c; ALL[id].mount(); }, GAMES, STG, STG_NAME };
})();
