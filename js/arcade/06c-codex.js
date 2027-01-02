/* ============================================
   遊戲大廳 → 圖鑑(左下角「備戰」上面那顆鈕)
   三頁:卡牌(每派的牌與組合技,組合技用卡牌插畫說明)、怪物、遺物。
   視窗沿用備戰視窗的外框(.arc-home-modal / .arc-home-prep),
   所以 ArcLobby.redraw() 換內容、保留捲動位置的方式和備戰一樣。
   版面規則:圖在上或在左、字在旁邊,字一律不疊在圖上;窄螢幕自動換行。
============================================ */
Object.assign(ArcLobby, {
  codex: null,          // 圖鑑開著的話是哪一頁:card / mon / relic
  dexSchool: null,      // 卡牌頁看哪一派(沒選就看現在用的)
  dexPool: 'gen',       // 遺物頁看哪一組:gen 通用,或某一派專用

  DEX_TABS: [
    ['card', '卡牌', 'M7 4h10v16H7zM4 7v13h10'],
    ['mon', '怪物', 'M12 3c4 0 7 3 7 7v9l-2.3-1.6L14.4 19 12 17.4 9.6 19l-2.3-1.6L5 19v-9c0-4 3-7 7-7zM9.5 10h.01M14.5 10h.01'],
    ['relic', '遺物', 'M12 3l7 5-2.7 11H7.7L5 8zM5 8h14M12 3v16']
  ],

  /* 怪物沒有 2D 插畫,先用圓章 + 符號代表 */
  DEX_MON_ICON: { wisp: '👻', archer: '💀', brute: '🪲', caster: '🧙', bomber: '🍄', frostbat: '🦇',
                  lavaslug: '🐌', shade: '🥷', knight: '⚔️', treant: '🌳', warden: '🌀',
                  jelly: '🪼', hermit: '🦀', windup: '🪖', gearspider: '🕷️',
                  whale: '🐋', bellwarden: '🔔', clockmaster: '🕰️', mechwarden: '⚙️',
                  sporetoad: '🐸', chomper: '🌺', thundercloud: '🌩️', galefalcon: '🦅',
                  mushqueen: '👑', sporewarden: '🗿', drumbeast: '🥁', skywarden: '🪽',
                  bookmon: '📕', inkquill: '🪶', prismling: '💠', twins: '👯',
                  owlsage: '🦉', starwarden: '🌌', prismdragon: '🐉', chaostrue: '👁️' },
  DEX_MON_AI: {
    chase: '飄過來貼身撞你',
    shoot: '站遠遠的射箭',
    charge: '低頭蓄力,直線衝撞',
    cast: '遠距離放出扇形的咒印球',
    bomb: '衝到身邊自爆',
    zigzag: '忽左忽右飛過來',
    trail: '慢慢爬,爬過的地方留下熔岩',
    blink: '瞬間移動到你身邊偷襲',
    bubble: '慢慢飄,吐出又大又慢的泡泡,碰到會變慢',
    shell: '精英限定。縮進殼裡很難打,出殼噴一圈水彈;擊破能把牠打出殼',
    march: '走走停停,停下來就射軟木塞;上發條的時候特別好打',
    turret: '精英限定。停下來架砲,轉一圈往四個方向連射;架砲時很好打',
    hop: '跳到你身邊,落地震一下,留下一灘毒',
    burrow: '精英限定。鑽進地底,紅圈冒出來咬人,再吐荊棘',
    storm: '離你遠遠的,在你腳下叫落雷',
    dive: '精英限定。畫一條線俯衝,路上留下風刃;連衝兩次會停下來喘氣,這時特別好打',
    page: '飛來飛去,射出會慢慢轉彎追你的紙片',
    ink: '精英限定。走過的路留下墨跡;在你腳下畫一個「×」,過一下就亮',
    prism: '射一道短光束,光束中途分成三道',
    twin: '精英限定,一次兩隻,中間連著一條光線。打倒一隻後 5 秒內要打倒另一隻,不然會復活'
  },
  DEX_BOSS: {
    knight: { when: '第 3、8、13、18… 層的 Boss', how: '先畫一條紅線再衝過來;放一圈劍氣;連續扇形斬擊。每十層換一型:二式學會殘月斬(前方大扇形),三式學會霧影分身(兩道交叉衝過你),四式以後必殺技更長。必殺技「霧影千刃」連衝好幾次,衝完會喘(破綻)' },
    treant: { when: '第 5、15、25… 層的 Boss', how: '叫霧魂幫忙;螺旋彈幕;腳下冒出紅圈後樹根竄出。第二型起甩三條荊棘鞭,第三型起丟種子(落地留荊棘地)。必殺技「深淵根海」整排整排竄出樹根,找空的那排站' },
    warden: { when: '第 10、20、30、40 層的守門者', how: '兩個階段。旋轉彈幕;第二階段會掃射旋轉雷射。第二型起放混沌星(先中間後外圈),第三型起第二階段身上裂出六道裂隙。一換第二階段就放必殺技「混沌崩界」(三圈混沌環,從缺口穿過)' },
    whale: { when: '第 45 層的大 Boss;第 53、58 層的小 Boss', how: '一道浪從牆推過來,找缺口躲;跟著你冒水柱;往你那邊一路冒噴泉;叫泡泡水母。必殺技「深海潮嘯」兩道互相垂直的浪,放完會擱淺(破綻)' },
    bellwarden: { when: '第 50 層的守門者', how: '兩個階段。三圈鐘聲往外擴,從缺口穿過去;全場落水滴;潮線橫過房間,站空的那條;第二階段中間有漩渦會把你拉過去。必殺技「沉鐘鎮魂」大鐘砸下來,先走出鐘的範圍' },
    clockmaster: { when: '第 55 層的大 Boss;第 63、68 層的小 Boss', how: '擺錘掃一個扇形;12 條時針光線慢慢轉,跟著空隙走;三道齒輪軌往前滾;叫發條兵。必殺技「十二時辰」十二個鐘點照順時針砸下' },
    mechwarden: { when: '第 60 層的守門者', how: '兩個階段。齒輪會沿著牆反彈;十字蒸汽;鍛造壓床先壓三排再壓兩排,換到剛壓過的那排;第二階段直線衝撞。必殺技「萬機總動員」放完會過熱(破綻)' },
    mushqueen: { when: '第 65 層的大 Boss;第 73、78 層的小 Boss', how: '孢子雲圍住你,從缺口走出去;彈跳孢子球;米字菌絲穿過你;叫毒菇蛙;低血會下孢子雨。必殺技「孢子女皇之舞」連三圈孢子雲,每圈出口不一樣' },
    sporewarden: { when: '第 70 層的守門者', how: '兩個階段。半邊房間冒毒霧;菌絲線竄出;第二階段全場毒霧,只有一個會移動的圓是安全的。必殺技「萬孢歸一」中間漩渦拉人、外圈孢子雨' },
    drumbeast: { when: '第 75 層的大 Boss;第 83、88 層的小 Boss', how: '一圈圈雷環往外擴,從缺口穿過;腳下一路落雷,一直走就好;雷十字先正後斜;低血插導雷針連成雷線。必殺技「雷神鼓陣」四角雷鼓輪流擂響,放完鼓皮破了(破綻)' },
    skywarden: { when: '第 80 層的守門者', how: '兩個階段。天柱落下;一圈石羽;扇形三排裂羽;第二階段十字天柱、全場落雷、直線衝撞。必殺技「天穹裂羽」' },
    owlsage: { when: '第 85 層的大 Boss;第 93、98 層的小 Boss', how: '星座連線,站在星星圍起來的圈裡面就安全;兩臂螺旋紙片;一路星落,往旁邊閃;角落開黑洞把你吸過去。必殺技「星辰預言」連三組星座' },
    starwarden: { when: '第 90 層的守門者', how: '兩個階段。流星雨;慢慢轉的星環雷射;一路星落;第二階段房間分四格輪流亮,流星追著你落。必殺技「群星墜落」' },
    prismdragon: { when: '第 95 層的大 Boss', how: '稜鏡吐息會分成五道;全場水晶雨;六片水晶繞著龍轉,轉完往外飛;鏡面六角圍住你(站在裡面)。必殺技「曙光審判」連吐三次,放完鱗片碎裂(破綻 3.5 秒)' },
    chaostrue: { when: '第 100 層,最後一戰', how: '三個階段。怕和抗的流派每 20 秒輪換一次(換之前 3 秒會預告,血條下面一直看得到現在怕誰、抗誰),六派輪到的好處和壞處一樣多;必殺技和破綻中不會換。每個階段都有自己的必殺技,剩 10% 時放「終焉」,撐過去就是最後的破綻。第二階段借用五位守門者的招,身上先亮那一位的顏色;第三階段光牆從外面往內縮' }
  },

  openCodex(k) {
    this.prep = null;
    this.board = null;
    this.sstats = null;
    this.ctrlHelp = false;
    if (!this.codex) this.dexSchool = null;
    this.codex = k || this.codex || 'card';
    this.redraw();
  },
  closeCodex() { this.codex = null; this.redraw(); },
  setDexSchool(id) { this.dexSchool = id; this.redraw(); },
  setDexPool(id) { this.dexPool = id; this.redraw(); },

  curDexSchool() {
    const id = this.dexSchool || this.curSchool() || 'rune';
    return ARC_DECKS[id] ? id : 'rune';
  },

  /* 內容換了哪一塊(用來判斷要不要保留捲動位置) */
  dexKey() {
    const k = this.codex;
    return 'dex-' + k + (k === 'card' ? '-' + this.curDexSchool() : k === 'relic' ? '-' + this.dexPool : '');
  },

  codexBtnHtml() {
    return `<button class="arc-home-codex-btn arc-home-dock-btn" style="--dock-i:1" onclick="ArcLobby.openCodex()" title="圖鑑">
        <span class="arc-home-dock-ico"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 5.5C6.5 4.3 9.5 4.3 12 6c2.5-1.7 5.5-1.7 8-.5V19c-2.5-1.2-5.5-1.2-8 .5-2.5-1.7-5.5-1.7-8-.5zM12 6v13.5"
          fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
        <span class="arc-home-codex-text"><strong>圖鑑</strong><small>卡牌 · 怪物 · 遺物</small></span>
      </button>`;
  },

  codexHtml() {
    const k = this.codex;
    const body = k === 'mon' ? this.dexMonHtml() : k === 'relic' ? this.dexRelicHtml() : this.dexCardHtml();
    return `<div class="arc-home-modal" data-kind="codex" onclick="if (event.target === this) ArcLobby.closeCodex()">
      <section class="arc-home-prep is-dex" role="dialog" aria-modal="true" aria-label="圖鑑">
        <div class="arc-home-prep-head">
          <strong class="arc-home-banner">圖鑑</strong>
          <button class="arc-home-x" style="margin-left:auto" onclick="ArcLobby.closeCodex()" aria-label="關閉" title="關閉(Esc)">✕</button>
        </div>
        <div class="arc-home-tabs" role="tablist">${this.DEX_TABS.map(([id, n, d]) =>
          `<button role="tab" aria-selected="${k === id}" class="${k === id ? 'is-on' : ''}"
                   onclick="ArcLobby.openCodex('${id}')">
             <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="${d}" fill="none"
               stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>${n}</button>`).join('')}</div>
        <div class="arc-home-prep-body is-dex" data-key="${this.dexKey()}">${body}</div>
      </section>
    </div>`;
  },

  /* 一排可以點的小籤(流派、遺物分組) */
  /* 3.62.0:手機上說明文字收成一行,點一下展開、再點一下收起 */
  openHint(el) { if (el && el.classList) el.classList.toggle('is-open'); },

  dexChips(list, cur, fn) {
    return `<div class="arc-dex-chips" role="tablist">${list.map(([id, label]) =>
      `<button role="tab" aria-selected="${id === cur}" class="arc-dex-chip ${id === cur ? 'is-on' : ''}"
               onclick="ArcLobby.${fn}('${id}')">${label}</button>`).join('')}</div>`;
  },

  schoolChipList() {
    return ARC_SCHOOLS.filter(s => ARC_DECKS[s.id]).map(s =>
      [s.id, `<span class="arc-dex-chip-ico">${ArcUI.schoolIcon(s)}</span>${escapeHtml(s.name)}`]);
  },

  /* ---------- 卡牌:每一類先放牌,再放這一類的組合技 ---------- */
  dexCardHtml() {
    const school = this.curDexSchool(), d = arcDeck(school);
    const elemZh = typeof ARC_ELEM_ZH !== 'undefined' ? ARC_ELEM_ZH : {};
    const groups = ArcUI.combosByCat(school).map(g => {
      const cards = d.cards.filter(r => r.cat === g.cat);
      return `<section class="arc-dex-group">
        <h3 class="arc-dex-head" style="--cat:${ArcUI.catColor(g.def)}">${escapeHtml(g.def.name)}<small>${cards.length} 張牌 · ${g.combos.length} 個組合</small></h3>
        <div class="arc-dex-cards">${cards.map(r => {
          const art = ArcUI.cardArtOf(school, r.id);
          const el = r.elem && r.elem !== 'none' && elemZh[r.elem] ? `<span class="arc-dex-tag">${elemZh[r.elem]}屬性</span>` : '';
          return `<article class="arc-dex-card" style="--cat:${ArcUI.catColor(g.def)}">
            <span class="arc-dex-card-pic">${art ? `<img src="${art}" alt="" loading="lazy" onerror="this.nextElementSibling.hidden=false;this.remove()">` : ''}<b ${art ? 'hidden' : ''}>${r.glyph}</b></span>
            <span class="arc-dex-card-info">
              <strong>${escapeHtml(r.zh)}</strong>
              ${r.name && r.name !== r.zh ? `<small>${escapeHtml(r.name)}</small>` : ''}
              ${el}
              <span class="arc-dex-card-text">${escapeHtml(r.text || '')}</span>
            </span>
          </article>`;
        }).join('')}</div>
        ${g.combos.length ? `<div class="arc-dex-combos">${g.combos.map(c => ArcUI.comboRowHtml(school, c)).join('')}</div>` : ''}
      </section>`;
    }).join('');
    return `${this.dexChips(this.schoolChipList(), school, 'setDexSchool')}
      <p class="arc-dex-lead" onclick="ArcLobby.openHint(this)"><strong>${escapeHtml(d.title)}</strong> ${escapeHtml(d.hint)}</p>
      ${groups}`;
  },

  /* 3.67.0:同一隻 Boss 在不同區怕的流派不一樣;怕與抗一樣的樓層併成一格(例:3、8 層) */
  affGroups(list) {
    const out = [];
    list.forEach(x => {
      const k = x.weaks.join() + '|' + x.resists.join();
      const g = out.find(o => o.k === k);
      if (g) g.fs.push(x.f); else out.push({ k, fs: [x.f], weaks: x.weaks, resists: x.resists });
    });
    return out;
  },

  /* ---------- 怪物 ---------- */
  dexMonHtml() {
    const zh = typeof ARC_ELEM_ZH !== 'undefined' ? ARC_ELEM_ZH : {};
    const chips = (arr, cls) => (arr || []).map(e => `<span class="arc-dex-tag ${cls}">${zh[e] || e}</span>`).join('');
    const tile = (id, m, when, how, boss) => {
      const col = '#' + (m.color || 0x888888).toString(16).padStart(6, '0');
      const weak = boss && m.gate ? '<span class="arc-dex-tag is-weak">每個階段隨機兩個</span>' : chips(m.weak, 'is-weak');
      const aff = typeof ARC_BOSS_AFF !== 'undefined' && ARC_BOSS_AFF[id];
      return `<article class="arc-dex-mon ${boss ? 'is-boss' : ''}" style="--mon:${col}">
        <span class="arc-dex-mon-pic" aria-hidden="true">${ArcUI.iconImg(`${ART_BASE}arcade/monsters/mon-${id}.webp`, this.DEX_MON_ICON[id] || '❔')}</span>
        <span class="arc-dex-mon-info">
          <strong>${escapeHtml(m.name)}${boss ? ' <em>Boss</em>' : ''}</strong>
          <small>${escapeHtml(when)}</small>
          <span class="arc-dex-mon-how">${escapeHtml(how)}</span>
          <span class="arc-dex-mon-stats">生命 ${m.hp} · 攻擊 ${m.dmg}<i>(第 1 層的數值,越深越強)</i></span>
          ${weak || (m.resist || []).length ? `<span class="arc-dex-mon-el">
            ${weak ? `<span class="arc-dex-lbl">弱點</span>${weak}` : ''}
            ${(m.resist || []).length ? `<span class="arc-dex-lbl">抗性</span>${chips(m.resist, 'is-res')}` : ''}</span>` : ''}
          ${aff ? `<span class="arc-dex-mon-el"><span class="arc-dex-lbl">流派</span>${this.affGroups(aff.list).map(x => `<span class="arc-dex-tag is-weak">${x.fs.join('、')} 層怕${escapeHtml(x.weaks.map(arcSchoolName).join('、'))}</span>${x.resists.length ? `<span class="arc-dex-tag is-res">抗${escapeHtml(x.resists.map(arcSchoolName).join('、'))}</span>` : ''}`).join('')}</span>` : ''}
        </span>
      </article>`;
    };
    const mobs = Object.keys(ARC_ENEMIES).sort((a, b) => (ARC_ENEMY_FROM[a] || 1) - (ARC_ENEMY_FROM[b] || 1))
      .map(id => { const m = ARC_ENEMIES[id], f = ARC_ENEMY_FROM[id] || 1;
        return tile(id, m, m.eliteOnly ? `第 ${f}~${f + 9} 層的精英限定` : `第 ${f} 層起出現`, this.DEX_MON_AI[m.ai] || '', false); }).join('');
    const bosses = Object.keys(ARC_BOSSES).map(id => {
      const b = this.DEX_BOSS[id] || { when: '', how: '' };
      return tile(id, ARC_BOSSES[id], b.when, b.how, true);
    }).join('');
    return `<p class="arc-dex-lead" onclick="ArcLobby.openHint(this)">弱點屬性多 20% 傷害、削韌也多;抗性屬性少 30% 傷害。</p>
      <section class="arc-dex-group"><h3 class="arc-dex-head" style="--cat:#9b8cff">小怪<small>${Object.keys(ARC_ENEMIES).length} 種</small></h3>
        <div class="arc-dex-mons">${mobs}</div></section>
      <section class="arc-dex-group"><h3 class="arc-dex-head" style="--cat:#ff9a3a">Boss<small>第 10 間戰鬥房</small></h3>
        <div class="arc-dex-mons">${bosses}</div></section>`;
  },

  /* ---------- 遺物 ---------- */
  dexRelicHtml() {
    const pools = [['gen', '通用']].concat(ARC_SCHOOLS.filter(s => ARC_RELICS.some(r => r.pool === s.id))
      .map(s => [s.id, `<span class="arc-dex-chip-ico">${ArcUI.schoolIcon(s)}</span>${escapeHtml(s.name)}`]));
    const pool = pools.some(p => p[0] === this.dexPool) ? this.dexPool : 'gen';
    const list = ARC_RELICS.filter(r => r.pool === pool);
    const tile = def => {
      const lvs = def.up ? [1, 2, 3] : [0];
      const text = def.up
        ? lvs.map(lv => `<span class="arc-dex-relic-lv"><b>${'I'.repeat(lv)}</b>${escapeHtml(ArcGame.relicText(def, lv))}</span>`).join('')
        : `<span class="arc-dex-relic-lv">${escapeHtml(ArcGame.relicText(def, 1))}</span>`;
      return `<article class="arc-dex-relic r${arcRelicTier(def, 3)}">
        <span class="arc-dex-relic-pic">${ArcUI.relicIcon(def)}</span>
        <span class="arc-dex-relic-info">
          <strong>${escapeHtml(def.name)}</strong>
          <small>${def.up ? `可升級 · 銅 → 銀 → ${ARC_RARITY[arcRelicTier(def, 3)]}` : ArcUI.relicMeta(def, 1)}</small>
          ${text}
        </span>
      </article>`;
    };
    const fixed = list.filter(r => !r.up), up = list.filter(r => r.up), fuse = ARC_FUSIONS.filter(d => d.pool === pool);
    return `${this.dexChips(pools, pool, 'setDexPool')}
      <p class="arc-dex-lead" onclick="ArcLobby.openHint(this)">每打完一間戰鬥房,從三件遺物挑一件。遺物只在這一層有效,通關時換成星塵。</p>
      ${fixed.length ? `<section class="arc-dex-group"><h3 class="arc-dex-head" style="--cat:#ffd060">固定遺物<small>${fixed.length} 件</small></h3>
        <div class="arc-dex-relics">${fixed.map(tile).join('')}</div></section>` : ''}
      ${up.length ? `<section class="arc-dex-group"><h3 class="arc-dex-head" style="--cat:#7fd8ff">可升級遺物<small>${up.length} 組,同一件再拿到會升一階</small></h3>
        <div class="arc-dex-relics">${up.map(tile).join('')}</div></section>` : ''}
      ${fuse.length ? `<section class="arc-dex-group"><h3 class="arc-dex-head" style="--cat:#c79bff">合成限定<small>${fuse.length} 件,把兩件素材帶到合成爐熔成一件,兩件的能力都留著,再多一個</small></h3>
        <div class="arc-dex-relics">${fuse.map(tile).join('')}</div></section>` : ''}`;
  }
});
