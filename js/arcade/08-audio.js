/* ============================================
   地下城 · 背景音樂與音效(12/16)
   ────────────────────────────────────────────
   聲音本身全部在 vendor/sound-kit/(從 sfx-library 倉庫複製過來,
   用 Web Audio 當場合成,沒有任何音檔)。這一支只負責「什麼時候響什麼」:
   把 ArcGame、ArcCombat、ArcUI、ArcLobbyScene 的幾個方法包一層,
   原本的方法照常跑完,再依結果出聲。

   · 「音效」低中高滑桿(3.91.0)在 08e-levels.js;這裡只多一個拉完放的示範 demo()。
   · 預設:老師端開、學生端關(和 SFX.defaultOn() 一樣),記在這台裝置
     (localStorage 'arc_audio')。開關與兩個音量在備戰視窗「聲音」分頁,
     暫停 → 遊戲設定裡也有一顆開關。
   · 關著的時候完全不建立音訊、不跑節拍器;瀏覽器規定要點過畫面才能出聲,
     所以第一次 pointerdown / keydown 之後才開始放。
   · 每一個掛勾都包在 try/catch 裡:聲音壞掉也不能讓遊戲壞掉。
   · 大招原本在 04q-vfx-ult-gl.js 有自己的幾聲(跟著 SFX 開關);
     這裡的聲音開著時那幾聲會讓開,不會疊兩次。

   音樂:大廳 lobby;每一層照地貌(霧之地 / 冰原 / 熔岩 / 影域),同一個地貌越深越快一點;
         Boss 出場才換:小 Boss = 霧影騎士、大 Boss = 深淵樹妖、守門者 = 兩階段;
         商店 = shop,事件、營火 = camp。
   0.4.0(sfx-library):
   · 畫質跟場地外觀同一個選擇(ArcRoomDecor.tier):低 / 中 / 高,同時最多 8 / 14 / 22 個音效
   · 戰鬥強度:場上還活著幾隻怪 → 音樂的鼓和低音慢慢加大,清完一波收回來
   · 敵人:預告圈、預告線、敵彈、爆炸、各種怪自己的出手和倒下、Boss 的招式(sound-kit-foes.js)
   · 大招照特效的演出時間表對拍(sound-kit-casts.js,自動讀 ArcVfx.ultGL.ULT)
   · 左右聲道:怪在主角左邊就偏左
============================================ */

const ArcAudio = (() => {
  const K = typeof SoundKit !== 'undefined' ? SoundKit : null;
  let unlocked = false;
  const safe = fn => { try { return fn(); } catch (e) { return undefined; } };

  if (K) {
    try { if (typeof ArcRoomDecor !== 'undefined' && K.setQuality) K.setQuality(ArcRoomDecor.tier(typeof ArcGame !== 'undefined' ? ArcGame : null)); } catch (e) { }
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
  const has = n => !!(K && K.SFX_LIST && K.SFX_LIST[n]);
  /* 怪在主角左右哪一邊:-1 ~ 1 */
  const panOf = x => { try { const p = ArcGame.p; return Math.max(-0.8, Math.min(0.8, (x - p.x) / 9)); } catch (e) { return 0; } };
  const sting = n => { if (unlocked && on()) safe(() => K.sting(n)); };
  /* 3.63.0 招式音效專業版(08b-audio-pro.js)接手這一招時,舊的同一種聲音讓開 */
  const pro = ev => typeof ArcAudioPro !== 'undefined' && !!safe(() => ArcAudioPro.owns(ev));
  const later = (ms, fn) => setTimeout(() => safe(fn), ms);

  /* 現在該放哪一首:先記下來,點過畫面(unlocked)而且開著才真的放 */
  let want = null;
  const music = (id, o) => {
    want = id ? { id, o: o || {} } : null;
    if (!K || !unlocked) return;
    safe(() => id ? K.music(id, o || {}) : K.stopMusic(1.2));
  };
  const phase = p => { if (want) want.o.phase = p; if (K && unlocked) safe(() => K.setPhase(p)); };

  /* 每一區一首(3.28.0 起 41 層以後也有自己的):區號跟畫面同一套(ArcGame.region);
     音效庫還沒有那一首就退回影域 */
  const BAND_TRACK = ['mist', 'frost', 'lava', 'shadow', 'tide', 'clock', 'marsh', 'storm', 'archive', 'origin'];
  const depth = floor => (((floor || 1) - 1) % 10) / 9;
  const terrain = floor => {
    const G = typeof ArcGame !== 'undefined' ? ArcGame : null;
    const i = G && G.region ? G.region(floor) : Math.max(0, Math.floor((floor - 1) / 10));
    const id = BAND_TRACK[Math.min(i, BAND_TRACK.length - 1)] || 'mist';
    return i < 4 || (K && K.TRACKS && K.TRACKS[id]) ? id : 'shadow';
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

  /* 拉完「音效」滑桿放一小段:打中、爆擊、倒下、撿錢、一招大的,聽得出低中高差在哪 */
  let demoT = 0;
  function demo() {
    if (!K || !on()) return;
    const t = Date.now(); if (t - demoT < 700) return; demoT = t;
    unlocked = true; safe(() => K.unlock());
    [[0, 'hit', -0.4], [90, 'crit', 0.3], [190, 'enemyDie', 0.5], [260, 'hit', -0.2], [330, 'coin', 0], [430, has('ultBoom') ? 'ultBoom' : 'crit', 0]]
      .forEach(([ms, n, pan]) => later(ms, () => { if (on()) K.sfx(n, { pan }); }));
  }

  /* 備戰視窗「聲音特效」分頁:左邊(手機直拿在上面)兩條低中高滑桿(08e-levels.js),右邊聲音開關和音量 */
  function tabHtml() {
    const lv = typeof ArcLevels !== 'undefined' ? ArcLevels.panelHtml() : '';
    if (!K) return `<div class="arc-sound">${lv}<p class="arc-home-sub">這台裝置的瀏覽器放不出聲音。</p></div>`;
    const c = K.cfg(), isOn = !!c.on;
    const vol = (kind, label, val) => `
      <div class="arc-sound-row ${isOn ? '' : 'is-off'}">
        <label for="arcVol-${kind}">${label}</label>
        <input id="arcVol-${kind}" type="range" min="0" max="100" step="5" value="${Math.round(val * 100)}"
               ${isOn ? '' : 'disabled'} oninput="ArcAudio.setVol('${kind}', this.value)"
               onchange="ArcAudio.test('${kind}')" aria-describedby="arcVol${kind === 'music' ? 'Music' : 'Sfx'}Out">
        <output id="arcVol${kind === 'music' ? 'Music' : 'Sfx'}Out">${Math.round(val * 100)}</output>
      </div>`;
    return `<div class="arc-sound">${lv}<div class="arc-sound-main">
      <button class="arc-sound-switch ${isOn ? 'is-on' : ''}" role="switch" aria-checked="${isOn}"
              onclick="ArcAudio.toggle()">
        <span class="arc-sound-knob" aria-hidden="true"></span>
        <span><strong>聲音${isOn ? '開著' : '關著'}</strong><small>${isOn ? '點一下關掉' : '點一下打開'}</small></span>
      </button>
      ${vol('music', '音樂音量', c.music)}
      ${vol('sfx', '音效音量', c.sfx)}
      <p class="arc-home-sub">在教室裡記得戴耳機。設定只記在這台裝置。</p>
    </div></div>`;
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
    wrap(G, 'beginFloor', function () { music(terrain(this.floor), { depth: depth(this.floor) }); });
    wrap(G, 'startWave', function (r, [w]) {
      const cur = want && want.id;
      if (cur !== terrain(this.floor) || (want.o && want.o.intense)) music(terrain(this.floor), { depth: depth(this.floor) });
      sfx('waveStart');
    });
    wrap(G, 'spawnBoss', function (r, [kind]) {
      if (kind === 'mini') music(K.TRACKS && K.TRACKS.knight ? 'knight' : terrain(this.floor), { intense: true });
      else music(kind === 'gate' ? 'warden' : 'treant');
      sfx('bossIntro');
    });
    wrap(G, 'bossAI', function (r, [e], was) {
      if (e && was === 1 && e.phase === 2) { sfx('bossPhase'); if (want && want.id === 'warden') phase(2); }
    }, function (e) { return e && e.phase; });
    wrap(G, 'betweenWaves', function (r, [go, kind], pre) {
      if (this.phase !== 'node') return;
      // 商店 = shop;事件、營火 = camp(沒有這首就照舊 shop)
      const k = this._nodeKind;
      music(k && k !== 'shop' && k !== 'kiln' && K.TRACKS && K.TRACKS.camp ? 'camp' : 'shop');
    });
    /* 記下這一次是商店、事件還是營火(betweenWaves 自己抽的,看它叫了哪一個畫面) */
    if (typeof ArcUI !== 'undefined') ['shop', 'event', 'camp', 'kiln'].forEach(k => wrap(ArcUI, k, null, () => { G._nodeKind = k; }));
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
      if (typeof ArcAudioPro !== 'undefined' && safe(() => ArcAudioPro.tookCast())) { /* 新版放了這一招自己的出手聲 */ }
      else if (pre.rc.kind === 'combo') {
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
    const DIE = { wisp: 'dieWisp', archer: 'dieBone', brute: 'dieRock', caster: 'dieCaster', bomber: 'dieShroom', frostbat: 'dieBat', lavaslug: 'dieSlug', shade: 'dieShade' };
    wrap(G, 'kill', function (r, [e], pre) {
      if (!pre) return;
      if (e.boss) sfx('bossDown');
      else if (e.type === 'bomber' && e.fuse != null && e.fuse <= 0) return;   // 自爆:爆炸聲已經響過
      else sfx(has(DIE[e.type]) ? DIE[e.type] : 'enemyDie', { pan: panOf(e.x) });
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
    wrap(G, 'heal', () => { if (!pro('heal')) sfx('heal'); });
    wrap(G, 'addShield', () => { if (!pro('shield')) sfx('shield'); });
    wrap(G, 'dash', () => { if (!pro('dash')) sfx('dash'); });

    /* 遺物的掛勾事件:打到(含爆擊)、撿東西、擊破、超擊破 */
    wrap(G, 'emit', function (r, [hook, x, info]) {
      if (hook === 'onHit') {
        if (!info) return;
        const pn = { pan: x && x.x != null ? panOf(x.x) : 0 };
        if (info.src === 'follow') sfx('astroFollow');
        else if (info.crit) sfx(this.opt && this.opt.school === 'tarot' ? 'tarotCrit' : 'crit', pn);
        else if (!(info.src === 'card' && pro('hit'))) sfx('hit', pn);
      }
      else if (hook === 'onPickup') { if (x !== 'gold') sfx('pickup'); }
      else if (hook === 'onGold') sfx('coin');
      else if (hook === 'onBreak') sfx('runeBreak');
      else if (hook === 'onSuper') sfx('runeSuper');
      else if (hook === 'onShieldBreak') sfx(has('toughBreak') ? 'toughBreak' : 'comboBreak');
    });

    /* ---------- 施放方式的後段聲音(sound-kit-casts.js)----------
       出牌那一刻已經有流派的聲音,這裡只補「之後才發生」的那一下:陷阱被踩、印記炸開、彈到下一隻。 */
    if (has('trapTrigger') && typeof ArcCast !== 'undefined' && !ArcCast._snd) {
      ArcCast._snd = true;
      const t0 = ArcCast.trap, m0 = ArcCast.mark, b0 = ArcCast.bounce;
      ArcCast.trap = function (G2, o) {
        const tr = o && o.trigger;
        return t0.call(this, G2, Object.assign({}, o, { trigger: (z, e) => { if (!pro('hit')) sfx('trapTrigger', { pan: panOf(z.x) }); if (tr) return tr(z, e); } }));
      };
      ArcCast.mark = function (G2, t, o) {
        const bm = o && o.boom;
        return m0.call(this, G2, t, Object.assign({}, o, { boom: z => { if (!z.lost && !pro('hit')) sfx('markDetonate', { pan: panOf(z.x) }); if (bm) return bm(z); } }));
      };
      ArcCast.bounce = function (G2, o, n, k, range) {
        const user = o && o.onHit;
        let hits = 0;
        return b0.call(this, G2, Object.assign({}, o, { onHit: (e, b) => { if (hits++ > 0 && !pro('hit')) sfx('castBounce', { pan: panOf(e.x) }); if (user) return user(e, b); } }), n, k, range);
      };
    }

    /* ---------- 敵人(0.4.0,要有 sound-kit-foes.js)---------- */
    if (has('teleRing')) {
      /* 預告圈:出現的預告、樹根、影刺客、爆裂菇、熔岩;用顏色和時間分辨是哪一種 */
      wrap(G, 'ringMark', function (r, [x, z, rad, color, dur]) {
        if (this._inSpawn) return;
        const o = { dur: dur || 0.8, pan: panOf(x) };
        if (dur > 2) return;                                   // 熔岩那種留很久的,在 hazard 那邊響
        if (color === 0x8a5ad0) sfx('foeBlinkMark', o);        // 影刺客
        else if (color === 0xff5a3a && dur <= 0.7) sfx('foeFuse', o);   // 爆裂菇引信
        else sfx('teleRing', Object.assign(o, { big: rad > 2 }));
      }, function () { return null; });
      /* 怪冒出來前的那一圈:spawnAt 自己會響 spawn / elite,這裡不要再響預警 */
      wrap(G, 'spawnAt', () => { G._inSpawn = false; }, () => { G._inSpawn = true; });
      wrap(G, 'lineMark', function (r, [x, z, ang, len, w, color, dur]) { sfx('teleLine', { dur: dur || 0.75, pan: panOf(x) }); });
      wrap(G, 'enemyShot', function (r, [x, z, ang, speed, dmg, color, extra]) {
        const k = extra && extra.kind;
        sfx(k === 'arrow' ? 'foeArrow' : k === 'hex' ? 'foeHex' : 'foeShot', { kind: k, pan: panOf(x) });
      });
      wrap(G, 'boom', function (r, [x, z, rad, dmg, color]) {
        if (color === 0x8a5ad0) sfx('foeBlink', { pan: panOf(x) }); else sfx('foeBoom', { big: rad > 2, pan: panOf(x) });
      });
      wrap(G, 'hazard', function (r, [x]) { sfx('foeLava', { pan: panOf(x) }); });
      wrap(G, 'rootFx', function (r, [x]) { sfx('bossRoots', { pan: panOf(x) }); });
      wrap(G, 'beamMesh', function () { sfx('bossLaser', { dur: 2.2 }); });
      /* 小怪的出手:比對這一格前後的狀態(拉弓、念咒、衝撞、咬到) */
      wrap(G, 'enemyAI', function (r, [e], pre) {
        if (!pre || !e) return;
        const o = { pan: panOf(e.x) };
        if (!pre.windup && e.windup) sfx(e.type === 'caster' ? 'foeHexWind' : 'foeBowDraw', o);
        if (!pre.winding && e.winding) sfx('foeBruteWind', o);
        if (!pre.charging && e.charging) sfx('foeCharge', o);
        if (!pre.chill && e.chill) sfx('foeChill', o);
        if (e.type === 'frostbat' && (e._flap = (e._flap || 0) + 1) % 40 === 0) sfx('foeBatFlap', o);
        if (e.elite && e.type === 'wisp' && !pre.knock && e.knock) sfx('foeWispLunge', o);
      }, function (e) { return e && { windup: e.windup, winding: e.winding, charging: !!e.charging, chill: e.chill, knock: !!e.knock }; });
    }

    /* 戰鬥強度:場上還活著的怪越多,鼓和低音越大;沒在打就收回來 */
    if (K.setIntensity) setInterval(() => safe(() => {
      if (!unlocked || !on() || !G.running) return;
      const n = (G.enemies || []).filter(e => e.hp > 0).length;
      K.setIntensity(G.phase === 'fight' || n ? Math.min(1, 0.3 + n * 0.14) : 0.3);
    }), 1000);

    /* 流派機制 */
    if (CB) {
      wrap(CB, 'beginCast', function (r, [Gm]) {
        const cx = Gm && Gm._cx;
        if (!cx || !cx.seg || this.school(Gm) !== 'tarot') return;
        const n = Math.min(8, cx.seg.n || 1);
        for (let i = 1; i <= n; i++) later(90 + i * 75, () => sfx('tarotHit', { n: i }));
        if (cx.seg.n >= cx.seg.mx) later(130 + n * 75, () => sfx('tarotFinish'));
      });
      /* 12/18:卦象記在每隻怪身上,explodeHex 回傳爆了幾爻(0 = 沒爆) */
      wrap(CB, 'explodeHex', function (r) { if (r) sfx('icHexagram', { n: r }); });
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
        function (i) { const o = this._shopStock && this._shopStock[i]; return ArcGame.shopSlot(o) === 'ok' && ArcGame.p.gold >= o.price; });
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

  return { setOn, toggle, setVol, test, demo, tabHtml, pauseBtnHtml, on, unlock, sfx, _music: () => want, _install: install };
})();
