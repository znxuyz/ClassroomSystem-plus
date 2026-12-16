/* ============================================
   地下城 · 背景音樂與音效(12/16)
   ────────────────────────────────────────────
   聲音本身全部在 vendor/sound-kit/(從 sfx-library 倉庫複製過來,
   用 Web Audio 當場合成,沒有任何音檔)。這一支只負責「什麼時候響什麼」:
   把 ArcGame、ArcCombat、ArcUI、ArcLobbyScene 的幾個方法包一層,
   原本的方法照常跑完,再依結果出聲。

   · 預設:老師端開、學生端關(和 SFX.defaultOn() 一樣),記在這台裝置
     (localStorage 'arc_audio')。開關與兩個音量在備戰視窗「聲音」分頁,
     暫停 → 遊戲設定裡也有一顆開關。
   · 關著的時候完全不建立音訊、不跑節拍器;瀏覽器規定要點過畫面才能出聲,
     所以第一次 pointerdown / keydown 之後才開始放。
   · 每一個掛勾都包在 try/catch 裡:聲音壞掉也不能讓遊戲壞掉。
   · 大招原本在 04q-vfx-ult-gl.js 有自己的幾聲(跟著 SFX 開關);
     這裡的聲音開著時那幾聲會讓開,不會疊兩次。

   音樂:大廳 lobby;每一層照地貌(霧之地 / 冰原 / 熔岩 / 影域);
         Boss 出場才換:小 Boss = 地貌的激烈版、大 Boss = 深淵樹妖、守門者 = 兩階段;
         商店、事件、營火 = shop。
============================================ */

const ArcAudio = (() => {
  const K = typeof SoundKit !== 'undefined' ? SoundKit : null;
  let unlocked = false;
  const safe = fn => { try { return fn(); } catch (e) { return undefined; } };

  if (K) {
    K.configure({
      storageKey: 'arc_audio',
      defaultOn: () => (typeof SFX !== 'undefined' && SFX.defaultOn) ? SFX.defaultOn() : true
    });
    /* 同一時間一大群怪出場、一直撿錢,不要每一隻都響 */
    K.define({}, {}, { spawn: 0.25, elite: 0.6, dash: 0.12, heal: 0.3, shield: 0.25, pickup: 0.06,
                       alcBurst: 0.12, alcBubble: 0.3, astroFollow: 0.06, runeBreak: 0.12, runeSuper: 0.08,
                       icYin: 0.05, icYang: 0.05, click: 0.05, hurt: 0.12,
                       hit: 0.06, enemyDie: 0.08, coin: 0.06 });
  }

  const on = () => !!(K && K.isOn());
  const sfx = (n, o) => { if (unlocked && on()) safe(() => K.sfx(n, o)); };
  const sting = n => { if (unlocked && on()) safe(() => K.sting(n)); };
  const later = (ms, fn) => setTimeout(() => safe(fn), ms);

  /* 現在該放哪一首:先記下來,點過畫面(unlocked)而且開著才真的放 */
  let want = null;
  const music = (id, o) => {
    want = id ? { id, o: o || {} } : null;
    if (!K || !unlocked) return;
    safe(() => id ? K.music(id, o || {}) : K.stopMusic(1.2));
  };
  const phase = p => { if (want) want.o.phase = p; if (K && unlocked) safe(() => K.setPhase(p)); };

  const BAND_TRACK = ['mist', 'frost', 'lava', 'shadow'];
  const terrain = floor => {
    const i = Math.max(0, Math.floor((floor - 1) / 10));
    return BAND_TRACK[Math.min(i, BAND_TRACK.length - 1)] || 'mist';
  };

  function unlock() {
    if (!K || !on()) return;
    if (!unlocked) {
      unlocked = true;
      safe(() => K.unlock());
      if (want) music(want.id, want.o);
    } else safe(() => K.unlock());     // iPhone 有時會被系統暫停,點一下再叫醒
  }

  /* ---------- 開關與音量(備戰視窗、暫停選單) ---------- */
  function setOn(v) {
    if (!K) return;
    unlocked = true;                     // 這是一次點擊,可以出聲
    safe(() => K.setOn(!!v));
    if (v) { if (want) safe(() => K.music(want.id, want.o)); later(60, () => K.sfx('click')); }
  }
  function toggle(btn) {
    setOn(!on());
    if (btn) { btn.textContent = '聲音:' + (on() ? '開' : '關'); btn.setAttribute('aria-pressed', String(on())); }
    if (typeof ArcLobby !== 'undefined' && ArcLobby.prep === 'sound') safe(() => ArcLobby.redraw());
  }
  function setVol(kind, v) {
    if (!K) return;
    safe(() => K.setVol(kind, Math.max(0, Math.min(100, +v || 0)) / 100));
    const out = document.getElementById(kind === 'music' ? 'arcVolMusicOut' : 'arcVolSfxOut');
    if (out) out.textContent = Math.round(+v || 0);
  }
  function test(kind) {
    if (!K) return;
    unlocked = true;
    if (kind === 'music') safe(() => K.sting('waveClear'));
    else safe(() => K.sfx('crit'));
  }

  /* 備戰視窗「聲音」分頁 */
  function tabHtml() {
    if (!K) return '<p class="arc-home-sub">這台裝置的瀏覽器放不出聲音。</p>';
    const c = K.cfg(), isOn = !!c.on;
    const vol = (kind, label, val) => `
      <div class="arc-sound-row ${isOn ? '' : 'is-off'}">
        <label for="arcVol-${kind}">${label}</label>
        <input id="arcVol-${kind}" type="range" min="0" max="100" step="5" value="${Math.round(val * 100)}"
               ${isOn ? '' : 'disabled'} oninput="ArcAudio.setVol('${kind}', this.value)"
               onchange="ArcAudio.test('${kind}')" aria-describedby="arcVol${kind === 'music' ? 'Music' : 'Sfx'}Out">
        <output id="arcVol${kind === 'music' ? 'Music' : 'Sfx'}Out">${Math.round(val * 100)}</output>
      </div>`;
    return `<div class="arc-sound">
      <p class="arc-ctrl-lead">背景音樂和招式音效都在這裡調。只會記在<strong>這一台</strong>裝置上。</p>
      <button class="arc-sound-switch ${isOn ? 'is-on' : ''}" role="switch" aria-checked="${isOn}"
              onclick="ArcAudio.toggle()">
        <span class="arc-sound-knob" aria-hidden="true"></span>
        <span><strong>聲音${isOn ? '開著' : '關著'}</strong><small>${isOn ? '點一下關掉' : '點一下打開'}</small></span>
      </button>
      ${vol('music', '背景音樂', c.music)}
      ${vol('sfx', '招式音效', c.sfx)}
      <p class="arc-home-sub">在教室裡記得戴耳機。遊戲中按 Esc 暫停 → 遊戲設定,也可以開關聲音。</p>
    </div>`;
  }
  const pauseBtnHtml = () => K
    ? `<button class="arc-btn" aria-pressed="${on()}" onclick="ArcAudio.toggle(this)">聲音:${on() ? '開' : '關'}</button>` : '';

  /* ---------- 包一層:原本的方法先跑完,再出聲 ---------- */
  const wrap = (obj, name, after, before) => {
    if (!obj || typeof obj[name] !== 'function') return;
    const orig = obj[name];
    obj[name] = function (...a) {
      const pre = before ? safe(() => before.apply(this, a)) : undefined;
      const r = orig.apply(this, a);
      if (after) safe(() => after.call(this, r, a, pre));
      return r;
    };
  };

  /* 單張牌的聲音:照流派、牌的分類或屬性挑 */
  const GZ = { wood: 'gzElWood', fire: 'gzElFire', earth: 'gzElEarth', metal: 'gzElMetal', water: 'gzElWater' };
  function singleSound(school, def) {
    if (!def) return 'cardPlay';
    switch (school) {
      case 'rune': return 'runeCarve';
      case 'tarot': return def.cat === 't4' ? 'tarotDraw' : 'tarotFlip';
      case 'iching': return def.zh === '陽爻' ? 'icYang' : def.zh === '陰爻' ? 'icYin'
        : (def.id === 'taiji' || def.zh === '陰陽') ? 'icTaiji' : 'icTrigram';
      case 'astro': return 'astroStar';
      case 'ganzhi': return GZ[def.cat] || 'gzGong';
      case 'alchemy': return def.elem === 'fire' ? 'alcBurn' : def.elem === 'poison' ? 'alcAcid' : 'alcPour';
      default: return 'cardPlay';
    }
  }

  function install() {
    const G = typeof ArcGame !== 'undefined' ? ArcGame : null;
    if (!K || !G) return;
    const CB = typeof ArcCombat !== 'undefined' ? ArcCombat : null;

    /* 音樂 */
    wrap(G, 'beginFloor', function () { music(terrain(this.floor)); });
    wrap(G, 'startWave', function (r, [w]) {
      const cur = want && want.id;
      if (cur !== terrain(this.floor) || (want.o && want.o.intense)) music(terrain(this.floor));
      sfx('waveStart');
    });
    wrap(G, 'spawnBoss', function (r, [kind]) {
      if (kind === 'mini') music(terrain(this.floor), { intense: true });
      else music(kind === 'gate' ? 'warden' : 'treant');
      sfx('bossIntro');
    });
    wrap(G, 'bossAI', function (r, [e], was) {
      if (e && was === 1 && e.phase === 2) { sfx('bossPhase'); if (want && want.id === 'warden') phase(2); }
    }, function (e) { return e && e.phase; });
    wrap(G, 'betweenWaves', function () { if (this.phase === 'node') music('shop'); });
    /* 離開商店走進別間:換回這一層的音樂 */
    wrap(G, 'enterRoom', function () { if (want && want.id === 'shop' && this.phase !== 'node') music(terrain(this.floor)); });
    wrap(G, 'waveCleared', function () { if (this.wave < this.WAVES) sting('waveClear'); });
    wrap(G, 'floorCleared', function () { music(null); later(300, () => sting('floorClear')); });
    wrap(G, 'die', function () { music(null); sfx('playerDown'); later(900, () => sting('defeat')); });
    wrap(G, 'stop', () => music(null));
    /* 學生端資料一更新就會重畫大廳(也會叫 mount):打到一半不能被換成大廳的音樂 */
    if (typeof ArcLobbyScene !== 'undefined') wrap(ArcLobbyScene, 'mount', () => { if (!G.running) music('lobby'); });

    /* 出招 */
    wrap(G, 'cast', function (r, a, pre) {
      if (!pre) return;
      if (!pre.rc.ok) { if (pre.rc.why) sfx('denied'); return; }
      const school = this.opt && this.opt.school, def = pre.rc.def;
      if (pre.rc.kind === 'combo') {
        if (K.SFX_LIST[def.id]) sfx(def.id); else sfx(def.ult ? 'ultBoom' : 'comboFire');
      } else sfx(singleSound(school, def));
      /* 干支連擊:數字往上加就升一階,斷掉就是斷鏈聲 */
      const c0 = pre.gz || 0, c1 = this._gzChain || 0;
      if (school === 'ganzhi' && c1 > c0) later(140, () => sfx('gzOrder', { level: Math.min(10, c1) }));
    }, function () {
      if (this.phase === 'intro' || this.phase === 'dead' || this.phase === 'pick' || this.phase === 'done') return null;
      if (typeof ArcUI !== 'undefined' && ArcUI.modalOpen && ArcUI.modalOpen()) return null;
      return { rc: this.recipe(), gz: this._gzChain || 0 };
    });

    /* 擊倒(打到、爆擊在下面的 onHit) */
    wrap(G, 'kill', function (r, [e], pre) {
      if (!pre) return;
      if (e.boss) sfx('bossDown');
      else sfx('enemyDie');
    }, function (e) { return e && this.enemies.indexOf(e) >= 0; });
    wrap(G, 'spawnAt', function (e, [pos, type, o]) {
      if (o && o.boss) return;
      sfx(o && o.elite ? 'elite' : 'spawn');
    });

    /* 自己:受傷、心跳、補血、護盾、衝刺 */
    wrap(G, 'hurt', function (r, a, pre) {
      if (!pre) return;
      const p = this.p, max = this.stat('Max_HP');
      if (p.hp < pre.hp) {
        sfx('hurt');
        if (p.hp > 0 && p.hp < max * 0.3) later(250, () => sfx('heartbeat'));
      } else if (p.shield < pre.sh) sfx('shield');
    }, function () { return { hp: this.p.hp, sh: this.p.shield }; });
    wrap(G, 'heal', () => sfx('heal'));
    wrap(G, 'addShield', () => sfx('shield'));
    wrap(G, 'dash', () => sfx('dash'));

    /* 遺物的掛勾事件:打到(含爆擊)、撿東西、擊破、超擊破 */
    wrap(G, 'emit', function (r, [hook, x, info]) {
      if (hook === 'onHit') {
        if (!info) return;
        if (info.src === 'follow') sfx('astroFollow');
        else if (info.crit) sfx(this.opt && this.opt.school === 'tarot' ? 'tarotCrit' : 'crit');
        else sfx('hit');
      }
      else if (hook === 'onPickup') { if (x !== 'gold') sfx('pickup'); }
      else if (hook === 'onGold') sfx('coin');
      else if (hook === 'onBreak') sfx('runeBreak');
      else if (hook === 'onSuper') sfx('runeSuper');
      else if (hook === 'onShieldBreak') sfx('comboBreak');
    });

    /* 流派機制 */
    if (CB) {
      wrap(CB, 'beginCast', function (r, [Gm]) {
        const cx = Gm && Gm._cx;
        if (!cx || !cx.seg || this.school(Gm) !== 'tarot') return;
        const n = Math.min(8, cx.seg.n || 1);
        for (let i = 1; i <= n; i++) later(90 + i * 75, () => sfx('tarotHit', { n: i }));
        if (cx.seg.n >= cx.seg.mx) later(130 + n * 75, () => sfx('tarotFinish'));
      });
      wrap(CB, 'explodeHex', function (r, a, pre) { sfx('icHexagram', { n: pre || 6 }); },
        function () { return this.hex ? (this.hex.yang || 0) + (this.hex.yin || 0) : 0; });
      wrap(CB, 'astroCast', function (r, a, pre) {
        const h = this.heat || 0;
        sfx('astroHeat', { heat: h / 100 });
        if (h >= 100 && pre < 100) later(200, () => sfx('astroOverheat'));
      }, function () { return this.heat || 0; });
      wrap(CB, 'detonate', function (hit, [Gm, e, types, o]) { if (hit) sfx('alcBurst', { big: !!(o && o.k >= 2) }); });
      wrap(CB, 'addDot', () => sfx('alcBubble'));
      wrap(CB, 'schoolTick', function (r, [Gm], pre) {
        if (pre > 0 && !(Gm._gzChain > 0)) sfx('gzBreak');
      }, function (Gm) { return (Gm && Gm._gzChain) || 0; });
    }

    /* 遺物、商店 */
    if (typeof ArcUI !== 'undefined') {
      wrap(ArcUI, 'relicChoice', function (r, [offers]) {
        if (offers && offers.length) sfx('relicAppear');
        const d = this._relicDone;
        if (d) this._relicDone = id => { if (id) sfx('relicPick'); return d(id); };
      });
      wrap(ArcUI, 'buy', function (r, [i], pre) { if (pre) sfx('buy'); },
        function (i) { const o = this._shopStock && this._shopStock[i]; return o && !o.sold && ArcGame.p.gold >= o.price; });
      wrap(ArcUI, 'buyHeal', function (r, [c], pre) { if (pre) sfx('buy'); }, c => ArcGame.p.gold >= c);
      wrap(ArcUI, 'buyTemper', function (r, [c], pre) { if (pre) sfx('buy'); }, c => ArcGame.p.gold >= c);
    }
  }

  /* 第一次點畫面才放;分頁切到背景就暫停;離開地下城就停 */
  if (typeof document !== 'undefined' && document.addEventListener) {
    const go = () => unlock();
    document.addEventListener('pointerdown', go, true);
    document.addEventListener('keydown', go, true);
    document.addEventListener('visibilitychange', () => { if (K) safe(() => K.pause(document.hidden)); });
    /* 按鈕的小喀一聲:只在地下城裡(遊戲畫面、大廳)的按鈕 */
    document.addEventListener('click', e => {
      const t = e.target && e.target.closest && e.target.closest('button');
      if (t && t.closest('.arc-root, .arc-home') && !t.closest('.arc-hand')) sfx('click');
    }, true);
  }
  setInterval(() => safe(() => {
    if (!want || typeof ArcGame === 'undefined' || ArcGame.running) return;
    const lobby = document.getElementById('arcHomeStage');
    if (!(lobby && lobby.isConnected)) music(null);
    else if (want.id !== 'lobby') music('lobby');
  }), 1500);

  install();

  return { setOn, toggle, setVol, test, tabHtml, pauseBtnHtml, on, unlock, _music: () => want, _install: install };
})();
