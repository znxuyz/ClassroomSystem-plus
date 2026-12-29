/* ============================================
   地下城 · 背景音樂 2.0(sfx-library 2.0,3.66.0)
   ────────────────────────────────────────────
   33 首新配樂(vendor/sound-kit/music/,一樣是 Web Audio 當場合成、沒有音檔):
   十個地區、大廳、商店、營火、15 位 Boss 各有自己的原創主題,加上 5 段短樂句。
   每一段有四層:探索 / 戰鬥 / 激烈 / 高潮,場上越緊張,戰鼓、低音、銅管、合唱一層一層在下一拍進來。

   · 這一支只接線:把 SoundKit 的 music / stopMusic / setPhase / setIntensity / sting / setOn 換成新版播放器
     (SoundKitMusic),08-audio.js 什麼時候放哪一首的規則照舊。關掉新版就完全回到原本的寫法。
   · Boss:08-audio.js 只認得騎士 / 樹妖 / 守門者三首;新版照 ArcGame.bossType(這一層) 放那一位 Boss 自己的主題
     (41 層以後的小 Boss 是上一區大 Boss 的縮小版,也放那一位的主題)。多階段的 Boss 換階段時,音樂在下一個小節線接過場再進高潮。
   · 強度:不看 08-audio.js 傳進來的數字,自己看場上:沒在打 = 探索;打起來 = 戰鬥;
     5 隻以上或有精英 = 激烈;9 隻以上、生命低於 30%、或 Boss 在場 = 高潮。往下退要穩定 3 秒才退。
   · 曲子要先在背景執行緒算好(一段 1~5 秒):進地下城就載,換層時先把 Boss、商店、營火的開頭算好;
     新的一首第一段還沒算好時,上一首繼續放到好了才交叉淡出。沒有背景執行緒的瀏覽器(在主執行緒算會卡)一律用原本的音樂。
   · 大招讓位照舊:08b-audio-pro.js 叫 SoundKit.duck,新版接在 SoundKit 的音樂匯流排上,一起壓低。
   · 「聲音」分頁可以切回原本的背景音樂(記在這台裝置,localStorage 'arc_music_v2' = '0')。
   · 每一個掛勾都包在 try/catch 裡:新版壞掉也不能讓遊戲或原本的聲音壞掉。
============================================ */

const ArcMusic2 = (() => {
  const K = typeof SoundKit !== 'undefined' ? SoundKit : null;
  const safe = fn => { try { return fn(); } catch (e) { return undefined; } };
  const KEY = 'arc_music_v2';
  const FILES = ['music/mdsp.js', 'music/minst.js', 'music/mscore.js', 'music/songs.js', 'music/songs-00-kit.js',
    'music/songs-mist.js', 'music/songs-regions.js', 'music/songs-warden.js', 'music/songs-bosses.js', 'music/songs-places.js',
    'music/levels.js', 'sound-kit-music.js'];
  const SONG_FILES = ['songs-mist.js', 'songs-regions.js', 'songs-warden.js', 'songs-bosses.js', 'songs-places.js'];
  /* 新版音樂接在音樂匯流排上的音量:新曲混音比舊曲大聲,乘這個之後跟原本的音樂差不多大聲(sfx-library 量過) */
  const VOL = 1.6;
  const base = (() => {
    const s = typeof document !== 'undefined' && document.querySelector && document.querySelector('script[src*="sound-kit/sound-kit.js"]');
    const src = s && s.getAttribute('src') || 'vendor/sound-kit/sound-kit.js';
    return { dir: src.replace(/sound-kit\.js.*$/, ''), q: (src.match(/\?.*$/) || [''])[0] };
  })();
  let state = 'idle';          // idle → loading → ready / failed
  let M = null;                // SoundKitMusic(接好之後)
  let want = null;             // 現在該放哪一首 { id, o }(遊戲問的,還沒換成 Boss 主題)
  let playing = null;          // 新版真的在放的那一首
  let bossFloor = null;        // 這一層有 Boss(打完的短樂句換成「打倒 Boss」)
  let lastX = 0, lowSince = 0;
  const has = typeof localStorage !== 'undefined';
  const enabled = () => { try { return !has || localStorage.getItem(KEY) !== '0'; } catch (e) { return true; } };
  const G = () => typeof ArcGame !== 'undefined' ? ArcGame : null;
  const tier = () => { try { return typeof ArcRoomDecor !== 'undefined' ? ArcRoomDecor.tier(G()) : 'mid'; } catch (e) { return 'mid'; } };
  const songOk = id => typeof SfxMSongs !== 'undefined' && !!SfxMSongs.get(id);
  const now = () => (typeof performance !== 'undefined' && performance.now) ? performance.now() / 1000 : Date.now() / 1000;

  /* 原本的方法(切回舊版時照舊用) */
  const O = K ? { music: K.music, stopMusic: K.stopMusic, setPhase: K.setPhase, setIntensity: K.setIntensity, sting: K.sting, setOn: K.setOn } : {};

  /* ---------- 載入(第一次進地下城或大廳才載) ---------- */
  function load() {
    if (state !== 'idle' || !enabled() || typeof document === 'undefined' || !document.createElement) return;
    if (typeof SoundKitMusic !== 'undefined' && typeof SfxMSongs !== 'undefined') { state = 'ready'; return; }
    state = 'loading';
    let i = 0;
    const next = () => {
      if (i >= FILES.length) { state = typeof SoundKitMusic !== 'undefined' ? 'ready' : 'failed'; if (state === 'ready') safe(boot); return; }
      const s = document.createElement('script');
      s.src = base.dir + FILES[i++] + base.q;
      s.onload = next;
      s.onerror = () => { state = 'failed'; };
      (document.head || document.body).appendChild(s);
    };
    next();
  }
  /* 接上 SoundKit 的同一個 AudioContext、音樂音量(要點過畫面、聲音開著才建) */
  function boot() {
    if (M) return true;
    if (state !== 'ready' || !K || !K.out || !K.isOn()) return false;
    const o = safe(() => K.out());
    if (!o || !o.ctx || !o.music) return false;
    M = SoundKitMusic;
    M.init({ ctx: o.ctx, destination: o.music, base: base.dir + 'music/', ver: base.q, songs: SONG_FILES, quality: tier(), volume: VOL });
    /* 音軌記憶體上限比試聽台小一點(招式音效也要用):省電 32 / 中 56 / 高 88 MB,超過就丟最久沒用的樂段,要用時再算 */
    if (M._S) M._S.budget = { low: 32, mid: 56, high: 88 }[tier()] || 56;
    /* 背景執行緒開不起來:在主執行緒算會讓遊戲卡,改回原本的音樂 */
    const ready = M._S && M._S.ready;
    if (ready && ready.then) ready.then(okW => { if (!okW) { state = 'failed'; handOff(false); } });
    if (want) handOff(true);
    return true;
  }
  const active = () => enabled() && state === 'ready' && !!K && K.isOn() && (!!M || boot()) && !(M._S && M._S.mainThread);

  /* 遊戲要的那一首 → 新版要放的那一首 */
  function pick(id, o) {
    const g = G();
    if (!id) return null;
    if ((id === 'knight' || id === 'treant' || id === 'warden') && g && g.running && g.bossType) {
      const t = safe(() => g.bossType(g.floor));
      if (t && songOk(t)) { bossFloor = g.floor; return t; }
    }
    return songOk(id) ? id : null;
  }
  function playNew(id, o) {
    const s = pick(id, o);
    if (!s) return false;
    if (playing !== s) {
      safe(() => { M.setQuality(tier()); if (M._S) M._S.budget = { low: 32, mid: 56, high: 88 }[tier()] || 56; });
      const g = G(), boss = SfxMSongs.get(s).kind === 'boss';
      try { M.play(s, { fade: boss ? 1.2 : 2.5, phase: boss && g && g.boss && g.boss.phase > 1 ? g.boss.phase : undefined }); }
      catch (e) { playing = null; return false; }
      playing = s;
      lastX = -1; safe(tick);
    }
    return true;
  }
  /* 新舊交接:on = 要不要用新版放現在這一首 */
  function handOff(on) {
    if (!K) return;
    if (on && active() && want && playNew(want.id, want.o)) { safe(() => O.stopMusic.call(K, 1.2)); return; }
    if (M) safe(() => M.stop(1.2));
    playing = null;
    if (want && K.isOn()) safe(() => O.music.call(K, want.id, want.o));
  }

  /* ---------- 換掉 SoundKit 的音樂方法 ---------- */
  function patch() {
    if (!K || K.music.__m2) return;
    K.music = function (id, opt) {
      want = id ? { id, o: opt || {} } : null;
      if (!id) { if (M) safe(() => M.stop(1.2)); playing = null; return O.music.call(K, id, opt); }
      load();
      if (active() && playNew(id, opt)) return;
      if (M && playing) { safe(() => M.stop(1.2)); playing = null; }
      return O.music.call(K, id, opt);
    };
    K.music.__m2 = true;
    K.stopMusic = function (sec) {
      want = null;
      if (M) safe(() => M.stop(sec == null ? 0.8 : sec));
      playing = null;
      return O.stopMusic.call(K, sec);
    };
    K.setPhase = function (p) {
      if (want) want.o.phase = p;
      if (playing && M) return safe(() => M.setPhase(p));
      return O.setPhase.call(K, p);
    };
    K.setIntensity = function (x) {
      if (playing && M) return safe(tick);
      return O.setIntensity.call(K, x);
    };
    K.sting = function (name) {
      if (playing && M && K.isOn()) {
        let n = name;
        const g = G();
        if (n === 'floorClear' && g && (bossFloor === g.floor || safe(() => g.bossType(g.floor))) && songOk('bossClear')) n = 'bossClear';
        if (songOk(n)) return safe(() => M.sting(n));
      }
      return O.sting.call(K, name);
    };
    K.setOn = function (on) {
      /* 原本的 setOn(true) 會接著放它自己記得的那一首:先清掉,由這裡決定放新版還是原本的 */
      const w = want;
      if (on) safe(() => O.stopMusic.call(K, 0));
      const r = O.setOn.call(K, on);
      want = w;
      if (!on) { if (M) safe(() => M.stop(0.2)); playing = null; }
      else if (want) { load(); playing = null; handOff(true); }
      return r;
    };
  }

  /* ---------- 強度(每秒,08-audio.js 叫 setIntensity 時算) ---------- */
  function level() {
    const g = G();
    if (!g || !g.running) return 0;
    const live = (g.enemies || []).filter(e => e && e.hp > 0);
    const fight = g.phase === 'fight' || live.length > 0;
    if (!fight) return 0;
    const p = g.p, max = safe(() => g.stat('Max_HP')) || 0;
    const low = p && max > 0 && p.hp > 0 && p.hp < max * 0.3;
    if (live.some(e => e.boss) || live.length >= 9 || low) return 1;
    if (live.length >= 5 || live.some(e => e.elite)) return 0.85;
    return 0.5;
  }
  function tick() {
    if (!M || !playing) return;
    const x = level(), t = now();
    if (x >= lastX || lastX < 0) { lastX = x; lowSince = 0; M.setIntensity(x); return; }
    if (!lowSince) lowSince = t;
    if (t - lowSince >= 3) { lastX = x; lowSince = 0; M.setIntensity(x); }
  }

  /* ---------- 包一層 ---------- */
  const wrap = (obj, name, after, before) => {
    if (!obj || typeof obj[name] !== 'function' || obj[name].__m2) return;
    const orig = obj[name];
    const f = function (...a) {
      const pre = before ? safe(() => before.apply(this, a)) : undefined;
      const r = orig.apply(this, a);
      if (after) safe(() => after.call(this, r, a, pre));
      return r;
    };
    f.__m2 = true;
    obj[name] = f;
  };

  function install() {
    const g = G();
    if (!K) return;
    patch();
    if (typeof ArcLobbyScene !== 'undefined') wrap(ArcLobbyScene, 'mount', () => load());
    if (!g) return;
    wrap(g, 'start', () => load());
    /* 換層:先在背景算這一層 Boss 的開頭、商店、營火(要換過去時不用等) */
    wrap(g, 'beginFloor', function () {
      load(); bossFloor = null;
      if (!M || !active()) return;
      const t = safe(() => this.bossType(this.floor));
      setTimeout(() => safe(() => { if (t && songOk(t)) M.prefetch(t); M.prefetch('shop'); M.prefetch('camp'); }), 4000);
    });
    /* 多階段 Boss:血量換階段那一下,音樂在下一個小節線接過場(08-audio.js 只管混沌守門者) */
    wrap(g, 'bossAI', function (r, [e], was) {
      if (!e || !playing || !M || !(e.phase > was)) return;
      safe(() => M.setPhase(e.phase));
    }, function (e) { return e && e.phase; });

    /* 「聲音」分頁:多一個「背景音樂:新版 / 原本的」 */
    if (typeof ArcAudio !== 'undefined' && ArcAudio.tabHtml && !ArcAudio.tabHtml.__m2) {
      const t0 = ArcAudio.tabHtml;
      ArcAudio.tabHtml = function () {
        const h = t0.apply(this, arguments);
        if (!K || h.indexOf('arc-sound-switch') < 0) return h;
        const v = enabled();
        const row = `<div class="arc-sound-row">
          <label for="arcMusic2">背景音樂</label>
          <select id="arcMusic2" onchange="ArcMusic2.setEnabled(this.value === '1')">
            <option value="1" ${v ? 'selected' : ''}>新版(每個地區、每位 Boss 自己的配樂)</option>
            <option value="0" ${v ? '' : 'selected'}>原本的</option>
          </select>
        </div>`;
        return h.replace(/(<p class="arc-home-sub">在教室裡)/, row + '$1');
      };
      ArcAudio.tabHtml.__m2 = true;
    }
  }
  function setEnabled(v) {
    try { localStorage.setItem(KEY, v ? '1' : '0'); } catch (e) { }
    if (v) { load(); handOff(true); } else handOff(false);
  }

  install();

  return { setEnabled, enabled, load, state: () => state, ready: () => !!M, playing: () => playing, level,
    /* 測試用:VM 裡沒有 <script> 載入,檔案自己塞進去之後叫這個 */
    _boot() { if (typeof SoundKitMusic !== 'undefined') { state = 'ready'; return boot(); } return false; }, _install: install };
})();
