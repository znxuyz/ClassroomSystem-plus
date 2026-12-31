/* ============================================
   卡牌收藏 · 音效與背景音樂(3.12.2)
   ────────────────────────────────────────────
   聲音本身全部在 vendor/sound-kit/(從 sfx-library 倉庫複製過來,
   Web Audio 當場合成,沒有音檔)。這一支和地下城的 08-audio.js 同一個做法:
   只負責「什麼時候響什麼」,把 CardGame、CardApi 的幾個方法包一層,
   原本的方法照常跑完再出聲,每個掛勾都包 try/catch —— 聲音壞了遊戲照跑。

   · 開關和音量跟地下城是同一份(SoundKit 的 'arc_audio',ArcAudio 設定的):
     老師端預設開、學生端預設關。卡牌收藏右上角一顆喇叭鈕可以開關;
     音量在秘儀地城的「備戰 → 聲音特效」調。
   · 用的全是音效庫裡已經有的聲音,沒有改 vendor 的副本。
     要換聲音:先在 sfx-library 做好、量過,再複製過來,然後改下面的對照。

   開包演出的聲音(時間軸見 09-cards.js 的 showResult):
     卡包升起 tarotShuffle → 撕口 cardPlay + astroStar → 光束起 comboUp 1
     → 每升一階 comboUp 2、3、4… → 落地 tarotFlip → 發牌 tarotShuffle
     → 翻普通/稀有 tarotDraw;史詩以上的特寫先 warnCast(剪影),亮起來時
       史詩 tarotMajor、傳說 relicPick、神話/隱藏 record 短樂句;第一次拿到再加 pickup
     → 總覽:傳說以上 floorClear,其他 waveClear
   其他:看卡、翻面 tarotFlip;商店成交 buy;被拒絕 denied;按鈕 click;
        背景音樂在展示間裡放 shop(音樂盒)。
============================================ */

const CardAudio = (() => {
  const K = typeof SoundKit !== 'undefined' ? SoundKit : null;
  const safe = fn => { try { return fn(); } catch (e) { return undefined; } };
  let unlocked = false, stage = 1, playing = false;

  const on = () => !!(K && K.isOn());
  const sfx = (n, o) => { if (K && unlocked && on()) safe(() => K.sfx(n, o)); };
  const sting = n => { if (K && unlocked && on()) safe(() => K.sting(n)); };
  const later = (ms, fn) => setTimeout(() => safe(fn), ms);
  const rank = tier => (typeof CARD_TIER_ORDER !== 'undefined' ? CARD_TIER_ORDER.indexOf(tier) : 0);
  const cur = () => {
    const s = typeof CardGame !== 'undefined' && CardGame.show;
    return s ? s.cards[s.cur != null ? s.cur : s.order[s.at]] : null;
  };

  /* ---------- 右上角的喇叭鈕 ---------- */
  const ICON_ON = '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z M15.5 9a4 4 0 0 1 0 6 M18 6.5a7.5 7.5 0 0 1 0 11"/>';
  const ICON_OFF = '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z M16 9.5l5 5 M21 9.5l-5 5"/>';
  function btnHtml() {
    if (!K) return '';
    const v = on();
    return `<button class="cg-sound-btn" id="cgSoundBtn" aria-pressed="${v}" onclick="CardAudio.toggle()"
        title="聲音:${v ? '開著' : '關著'}" aria-label="聲音:${v ? '開著' : '關著'}">
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor"
           stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${v ? ICON_ON : ICON_OFF}</svg></button>`;
  }
  function toggle() {
    if (!K) return;
    unlocked = true;                       // 這是一次點擊,可以出聲
    if (typeof ArcAudio !== 'undefined') ArcAudio.setOn(!on()); else safe(() => K.setOn(!on()));
    playing = false;
    tick();
    const b = document.getElementById('cgSoundBtn');
    if (b) b.outerHTML = btnHtml();        // 只換這一顆,不重畫整個展示間
    const nb = document.getElementById('cgSoundBtn');
    if (nb) nb.focus();
  }

  /* ---------- 背景音樂:展示間開著就放 shop ---------- */
  function tick() {
    if (!K || !unlocked) return;
    const app = document.querySelector('.cg-app');
    const dungeon = typeof ArcAudio !== 'undefined' && ArcAudio._music && ArcAudio._music();
    if (app && app.isConnected && on()) {
      if (dungeon) return;                 // 地下城的音樂還沒讓開,等它停
      safe(() => K.music('shop'));         // 同一首不會重來
      playing = true;
    } else if (playing) {
      playing = false;
      if (!dungeon) safe(() => K.stopMusic(1.2));
    }
  }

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
  /* 非同步的伺服器呼叫:成功響一聲、失敗響另一聲,結果和錯誤照樣往外丟 */
  const wrapAsync = (obj, name, ok, bad) => {
    if (!obj || typeof obj[name] !== 'function') return;
    const orig = obj[name];
    obj[name] = async function (...a) {
      try { const r = await orig.apply(this, a); if (ok) safe(() => ok(r, a)); return r; }
      catch (e) { if (bad) safe(() => bad(e, a)); throw e; }
    };
  };

  function install() {
    if (!K || typeof CardGame === 'undefined') return;
    const G = CardGame;
    wrap(G, 'showResult', () => { stage = 1; sfx('tarotShuffle'); });
    wrap(G, 'burst', () => { sfx('cardPlay'); later(60, () => sfx('astroStar')); });
    wrap(G, 'beam', () => sfx('comboUp', { level: 1 }));
    /* quake 在兩個地方叫:光束升一階(step = beam)、揭曉亮起來(light 自己出聲) */
    wrap(G, 'quake', function () {
      if (this.show && this.show.step === 'beam') sfx('comboUp', { level: Math.min(8, ++stage) });
    });
    wrap(G, 'land', () => sfx('tarotFlip'));
    /* 3.32.0 攤牌:發牌洗一聲;普通、稀有原地翻 tarotDraw(第一次拿到加 pickup),
       跳過或特寫回來的安靜翻牌(quiet)不出聲 */
    wrap(G, 'deal', () => sfx('tarotShuffle'));
    wrap(G, 'flipCard', function (r, a, was) {
      if (!was || a[1]) return;
      const c = this.show && this.show.cards[a[0]];
      if (!c) return;
      sfx('tarotDraw');
      if (c.isNew) later(200, () => sfx('pickup'));
    }, function (i) { return !!(this.show && !this.show.up[i]); });
    wrap(G, 'showCard', () => {
      const c = cur();
      if (!c) return;
      if (rank(c.tier) >= 2) sfx('warnCast');
      else { sfx('tarotDraw'); if (c.isNew) later(220, () => sfx('pickup')); }
    });
    wrap(G, 'light', (r, a, wasDark) => {
      const c = cur();
      if (!c || !wasDark) return;
      const k = rank(c.tier);
      if (k >= 4) sting('record');
      else if (k === 3) sfx('relicPick');
      else sfx('tarotMajor');
      if (c.isNew) later(320, () => sfx('pickup'));
    }, function () { return !!(this.show && !this.show.lit); });
    wrap(G, 'endShow', function (r, a, wasShowing) {
      if (!wasShowing || !this.show) return;
      if (this.show.best >= 3) sting('floorClear'); else sting('waveClear');
    }, function () { return !!(this.show && this.show.step !== 'summary'); });
    wrap(G, 'view3d', () => sfx('tarotFlip'));
    wrap(G, 'toggleForm', () => sfx('tarotFlip'));

    if (typeof CardApi !== 'undefined') {
      wrapAsync(CardApi, 'draw', null, () => sfx('denied'));
      wrapAsync(CardApi, 'shop', () => sfx('buy'), () => sfx('denied'));
    }
  }

  /* ---------- 3.81.0 主題世界的電影式開包:每個主題自己的聲音 ----------
     目前都是音效庫裡已經有的聲音,挑最接近主題的;原創的主題音效與配樂列在
     docs/美術提示詞/卡牌收藏/抽卡主題資產需求.md 第 2 節 ⑦,做好後先放進 sfx-library、量過音量,
     複製到 vendor/sound-kit/,再改這張表(enter 進入世界、dive 穿越、gather 能量聚集、burst 爆發)。 */
  const THEME_SFX = {
    zodiac:    { enter: ['gzGong'], dive: ['astroFollow'], gather: ['icHexagram'], burst: ['ultBoom', 'gzGong'] },
    candy:     { enter: ['alcBubble'], dive: ['astroFollow'], gather: ['astroStar'], burst: ['alcBurst', 'pickup'] },
    fireworks: { enter: ['fuse'], dive: ['ultCharge'], gather: ['fuse'], burst: ['ultBoom', 'alcBurst'] }
  };
  function cue(pack, k) {
    const key = typeof CardTheme !== 'undefined' ? CardTheme.of(pack).key : '';
    const list = (THEME_SFX[key] || {})[k];
    if (!list) return;
    list.forEach((n, i) => (i ? later(140 * i, () => sfx(n)) : sfx(n)));
  }

  if (typeof document !== 'undefined' && document.addEventListener) {
    const go = () => { if (!on()) return; unlocked = true; safe(() => K.unlock()); tick(); };
    document.addEventListener('pointerdown', go, true);
    document.addEventListener('keydown', go, true);
    /* 按鈕的小喀一聲:只在卡牌收藏裡(展示間、浮層)。喇叭鈕自己會響。 */
    document.addEventListener('click', e => {
      const t = e.target && e.target.closest && e.target.closest('button');
      if (t && t.closest('.cg-app, .cg-layer') && t.id !== 'cgSoundBtn') sfx('click');
    }, true);
  }
  setInterval(() => safe(tick), 1500);

  install();

  return { btnHtml, toggle, on, cue, THEME_SFX, _tick: tick, _install: install };
})();
