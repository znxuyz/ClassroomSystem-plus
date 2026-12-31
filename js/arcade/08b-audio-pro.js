/* ============================================
   地下城 · 招式音效專業版(sfx-library 1.1,3.63.0)
   ────────────────────────────────────────────
   227 招每一招都有自己設計的聲音(vendor/sound-kit/pro/,一樣是 Web Audio 當場合成、沒有音檔),
   不再是「同一派共用一聲 + 通用命中聲」。每一招分成幾段:
     出手(蓄力、釋放)、每顆子彈飛行、每次真的打中、地形出現與每一跳、治療 / 護盾 / 衝刺那一刻、最後一下。
   段落跟著遊戲裡真的發生的事件響(打中幾隻就響幾下、子彈消失就停),所以聲音和特效、傷害同一個時間。

   · 這一支只接線:包住 ArcCombat.beginCast(哪一招)、ArcGame.damage / shoot / zone / updateZone /
     heal / addShield / dash、ArcVfx.bulletEnd。原本的方法照常跑完才出聲,全部 try/catch。
   · 招式是哪一招:引擎本來就把子彈、地形、延遲動作記在那一招身上(ccx,03-engine.js inCast),
     傷害、治療發生時 G._cx 就是那一招 → 用同一個 cx 找到這次出手的聲音。
   · 聲音要先算好(背景執行緒,一招 0.2~2 秒):進地下城就把這一派先排進去算;
     還沒算好的招,照舊放 08-audio.js 的舊聲音,不會沒聲音。沒有背景執行緒的瀏覽器只在不打怪時算,打怪時不搶時間。
   · 記憶體有上限(省電 24 / 中 48 / 高 80 MB),超過就丟掉最久沒用的,要用時再算。
   · 08-audio.js 的舊聲音:這一招新版接手時,出手那一聲、通用命中、彈射/陷阱/印記、治療/護盾/衝刺讓開;
     流派機制的聲音(塔羅段數、盧恩擊破、易經卦象、占星熱度、煉金引爆、干支連擊)照舊。
   · 「聲音」分頁可以切回舊版招式音效(記在這台裝置,localStorage 'arc_sfx_pro' = '0')。
   · 特效庫的導演層(之後裝的 04t*)也是包同一批引擎事件,兩邊互不影響。
============================================ */

const ArcAudioPro = (() => {
  const K = typeof SoundKit !== 'undefined' ? SoundKit : null;
  const safe = fn => { try { return fn(); } catch (e) { return undefined; } };
  const KEY = 'arc_sfx_pro';
  const FILES = ['pro/dsp.js', 'pro/voices.js', 'pro/designs.js', 'pro/designs-rune.js', 'pro/designs-tarot.js', 'pro/designs-iching.js',
    'pro/designs-astro.js', 'pro/designs-ganzhi.js', 'pro/designs-alchemy.js', 'pro/timeline-data.js', 'pro/render.js', 'sound-kit-pro.js'];
  /* 跟 sound-kit.js 同一個資料夾、同一個快取版本 */
  const base = (() => {
    const s = typeof document !== 'undefined' && document.querySelector && document.querySelector('script[src*="sound-kit/sound-kit.js"]');
    const src = s && s.getAttribute('src') || 'vendor/sound-kit/sound-kit.js';
    return { dir: src.replace(/sound-kit\.js.*$/, ''), q: (src.match(/\?.*$/) || [''])[0] };
  })();
  let state = 'idle';          // idle → loading → ready / failed
  let P = null;                // SoundKitPro
  let took = null;             // 這一次出手新版接手了(08-audio 看這個決定要不要放舊的出手聲)
  const live = new WeakMap();  // 出手記錄 cx → 這次出手的聲音
  const has = typeof localStorage !== 'undefined';
  const enabled = () => { try { return !has || localStorage.getItem(KEY) !== '0'; } catch (e) { return true; } };
  const G = () => typeof ArcGame !== 'undefined' ? ArcGame : null;
  const audioOn = () => typeof ArcAudio !== 'undefined' && ArcAudio.on();
  const panOf = x => { try { const p = G().p; return Math.max(-0.7, Math.min(0.7, (x - p.x) / 9)); } catch (e) { return 0; } };
  /* 玩家在「音效」滑桿選過(08e-levels.js)就用那一檔;沒選過照場地畫質 */
  const tier = () => { try { const v = typeof ArcLevels !== 'undefined' && ArcLevels.picked('sfx'); if (v) return v; return typeof ArcRoomDecor !== 'undefined' ? ArcRoomDecor.tier(G()) : 'mid'; } catch (e) { return 'mid'; } };
  const fighting = () => { const g = G(); return !!(g && g.running && g.phase === 'fight'); };

  /* ---------- 載入(第一次進地下城才載,一般頁面不多下載 0.5 MB) ---------- */
  function load() {
    if (state !== 'idle' || typeof document === 'undefined' || !document.createElement) return;
    if (typeof SoundKitPro !== 'undefined') { state = 'ready'; return; }
    state = 'loading';
    let i = 0;
    const next = () => {
      if (i >= FILES.length) { state = typeof SoundKitPro !== 'undefined' ? 'ready' : 'failed'; if (state === 'ready') boot(); return; }
      const s = document.createElement('script');
      s.src = base.dir + FILES[i++] + base.q;
      s.onload = next;
      s.onerror = () => { state = 'failed'; };
      (document.head || document.body).appendChild(s);
    };
    next();
  }
  /* 接上 SoundKit 的同一個 AudioContext、音效音量(要點過畫面、聲音開著才建) */
  function boot() {
    if (P || state !== 'ready' || !K || !K.out || !audioOn()) return !!P;
    const o = safe(() => K.out());
    if (!o || !o.ctx) return false;
    P = SoundKitPro;
    P.init({ ctx: o.ctx, destination: o.sfx, base: base.dir + 'pro/', quality: tier() });
    P.setVolume('sfx', 0.8);
    P.onMusicDuck((dB, hold, delay) => setTimeout(() => safe(() => K.duck(dB, hold)), Math.max(0, delay * 1000)));
    warm();
    return true;
  }
  const ok = () => enabled() && audioOn() && (P || boot());

  /* 這一派先算好:手上與牌庫的牌 → 組合技 → 大招;沒有背景執行緒時只在不打怪的時候算 */
  function warm() {
    const g = G();
    if (!P || !g || !g.opt || typeof SfxDesigns === 'undefined') return;
    if (!P.usingWorker() && fighting()) return;
    const sc = g.opt.school, DS = SfxDesigns;
    const mine = new Set([].concat((g.hand || []).map(h => h && h.id), g.deck || [], g.discard || []).filter(Boolean));
    const ids = DS.IDS.filter(id => DS.L[id].school === sc);
    const rank = id => mine.has(id) ? 0 : (DS.L[id].kind === 'card' || DS.L[id].kind === 'single') ? 1 : DS.L[id].kind === 'combo' ? 2 : 3;
    P.setQuality(tier());
    P.request(ids.slice().sort((a, b) => rank(a) - rank(b)));
  }

  /* ---------- 給 08-audio.js 問 ---------- */
  /* 剛剛那一次出手是不是新版接手了(問一次就清掉) */
  function tookCast() { const t = took; took = null; return !!t; }
  /* 現在這件事(打中、治療…)是不是某一招的,而且那一招的新版已經接手 */
  function cur() { const g = G(); const cx = g && (g._cx || (g.liveCast && g.liveCast())); return cx ? live.get(cx) : null; }
  function owns(ev) {
    if (!P) return false;
    const C = cur(); if (!C || !C.ready) return false;
    if (ev === 'hit') return true;
    const d = SfxDesigns.L[C.id];
    return !!(d && Object.values(d.stages).some(s => (s.on || 'cast') === ev));
  }

  /* ---------- 包一層 ---------- */
  const wrap = (obj, name, after, before) => {
    if (!obj || typeof obj[name] !== 'function' || obj[name].__pro) return;
    const orig = obj[name];
    const f = function (...a) {
      const pre = before ? safe(() => before.apply(this, a)) : undefined;
      const r = orig.apply(this, a);
      if (after) safe(() => after.call(this, r, a, pre));
      return r;
    };
    f.__pro = true;
    obj[name] = f;
  };

  function install() {
    const g = G();
    if (!K || !g) return;
    const CB = typeof ArcCombat !== 'undefined' ? ArcCombat : null;
    /* 進地下城就開始載、開始算 */
    wrap(g, 'start', () => { load(); setTimeout(() => safe(() => { if (ok()) warm(); }), 400); });
    wrap(g, 'beginFloor', () => { load(); if (ok()) warm(); });
    wrap(g, 'startWave', () => { if (ok()) warm(); });
    if (typeof ArcLobbyScene !== 'undefined') wrap(ArcLobbyScene, 'mount', () => load());

    /* 出手:記下這一招的聲音(還沒算好就照舊放舊聲音,並排進去算) */
    if (CB) wrap(CB, 'beginCast', function (r, [Gm]) {
      took = null;
      if (!ok()) return;
      const cx = Gm && Gm._cx, id = cx && cx.def && cx.def.id;
      if (!id || typeof SfxDesigns === 'undefined' || !SfxDesigns.L[id]) return;
      const C = P.cast(id, { q: tier(), noLoad: !P.usingWorker() && fighting() });
      live.set(cx, C);
      if (C.ready) took = cx;
    });

    /* 打中:招式本身的傷害(持續傷害不算),0.05 秒內同一招算一下 */
    wrap(g, 'damage', function (r, [e, amt, o]) {
      if (!P || !o || (o.src || 'card') !== 'card' || o.dot || o.tick) return;   // 塔羅分段也算打中(跟量時間表的規則一樣)
      const C = cur(); if (C && C.ready) C.on('hit', { pan: e ? panOf(e.x) : 0 });
    });
    /* 子彈:一群一起生出來的算一個聲音,最後一顆消失時停 */
    wrap(g, 'shoot', function (b) {
      if (!P || !b || b.src !== 'card' || !b.ccx) return;
      const C = live.get(b.ccx); if (!C || !C.ready) return;
      const now = this.time || 0;
      if (C._sg && now - C._sg.t < 0.05) { C._sg.n++; b.__psg = C._sg; return; }
      const hs = C.on('shot', { pan: panOf(b.x) });
      if (!hs.length) return;
      C._sg = { t: now, n: 1, hs }; b.__psg = C._sg;
    });
    if (typeof ArcVfx !== 'undefined') wrap(ArcVfx, 'bulletEnd', function (r, [b]) {
      const sg = b && b.__psg; if (!sg) return;
      b.__psg = null;
      if (--sg.n <= 0) sg.hs.forEach(h => safe(() => h.stop(0.04)));
    });
    /* 地形:出現那一刻;之後每一跳(第一跳是出現那一刻,不重複) */
    wrap(g, 'zone', function (z) {
      if (!P || !z || z.relic || z.mech || !z.ccx) return;
      const C = live.get(z.ccx); if (!C || !C.ready) return;
      z.__pc = C; z.__pt = 0;
      z.__ph = C.on('zone', { dur: z.life, pan: panOf(z.x) });
    });
    wrap(g, 'updateZone', function (r, [z, i, dt], pre) {
      const C = z && z.__pc; if (!C) return;
      if (pre <= dt && z.life > 0) { if (z.__pt++ > 0) C.on('tick', { pan: panOf(z.x) }); }
      if (z.life <= 0 && z.__ph) { z.__ph.forEach(h => safe(() => h.stop(0.25))); z.__ph = null; z.__pc = null; }
    }, function (z) { return z ? z.tt : 1; });
    /* 治療、護盾、衝刺:在某一招裡面發生的才算那一招的 */
    ['heal', 'addShield', 'dash'].forEach(n => wrap(g, n, function () {
      if (!P) return;
      const C = cur(); if (C && C.ready) C.on(n === 'addShield' ? 'shield' : n);
    }));

    /* 「聲音」分頁:多一顆切換新版 / 舊版招式音效 */
    if (typeof ArcAudio !== 'undefined' && ArcAudio.tabHtml && !ArcAudio.tabHtml.__pro) {
      const t0 = ArcAudio.tabHtml;
      ArcAudio.tabHtml = function () {
        const h = t0.apply(this, arguments);
        if (!K || h.indexOf('arc-sound-switch') < 0) return h;
        const v = enabled();
        const row = `<div class="arc-sound-row">
          <label for="arcSfxPro">招式音效</label>
          <select id="arcSfxPro" onchange="ArcAudioPro.setEnabled(this.value === '1')">
            <option value="1" ${v ? 'selected' : ''}>新版(每一招自己的聲音)</option>
            <option value="0" ${v ? '' : 'selected'}>舊版</option>
          </select>
        </div>`;
        return h.replace(/(<p class="arc-home-sub">在教室裡)/, row + '$1');
      };
      ArcAudio.tabHtml.__pro = true;
    }
  }
  /* 換音效等級:之後出的招用新的一檔。還沒重新算好之前先放原本那一檔算好的,不會掉回舊版的聲音 */
  function setLevel(q) {
    if (!P) return;
    P.setQuality(q);
    warm();
  }
  function setEnabled(v) {
    try { localStorage.setItem(KEY, v ? '1' : '0'); } catch (e) { }
    if (v) { load(); if (ok()) warm(); }
  }

  install();

  return { tookCast, owns, setEnabled, setLevel, enabled, warm, load, state: () => state, ready: () => !!P,
    /* 測試用:VM 裡沒有 <script> 載入,檔案自己塞進去之後叫這個 */
    _boot() { if (typeof SoundKitPro !== 'undefined') { state = 'ready'; return boot(); } return false; }, _install: install };
})();
