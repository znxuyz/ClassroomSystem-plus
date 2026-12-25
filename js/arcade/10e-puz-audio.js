/* ============================================
   拼圖指揮隊 · 音效與背景音樂
   ────────────────────────────────────────────
   聲音全部在 vendor/sound-kit/。開關和音量跟其他遊戲同一份(ArcAudio 設定的 'arc_audio',
   老師端預設開、學生端預設關),這裡不要另外 configure。
   PuzGame 在該出聲的地方直接叫 PuzAudio.sfx(名字);每一個都包 try/catch,聲音壞了遊戲照跑。
   背景音樂:主畫面與選關放 shop(音樂盒)、遊玩放 camp(安靜,不打擾思考)。
============================================ */
const PuzAudio = (() => {
  const K = typeof SoundKit !== 'undefined' ? SoundKit : null;
  const safe = fn => { try { return fn(); } catch (e) { return undefined; } };
  let unlocked = false, playing = null;
  const on = () => !!(K && safe(() => K.isOn()));
  const sfx = (n, o) => { if (K && unlocked && on()) safe(() => K.sfx(n, o)); };
  /* 音樂盒:彈音階第 v 個音(1 = Do) */
  const STEP = [0, 0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19];
  if (K) safe(() => K.define({ puzNote: (t, o) => K.kit.I('marimba', t, 60 + STEP[o.v], o.dur || .4, .8) }));
  const note = (v, dur) => sfx('puzNote', { v: Math.min(12, v), dur });
  const sting = n => { if (K && unlocked && on()) safe(() => K.sting(n)); };

  function tick() {
    if (!K || !unlocked) return;
    const other = typeof ArcAudio !== 'undefined' && ArcAudio._music && ArcAudio._music();
    const live = typeof PuzGame !== 'undefined' && PuzGame.live() && on() && !document.hidden && !(PuzGame.game === 'music' && PuzGame.view === 'play');   // 音樂盒要聽旋律,背景音樂停掉
    if (live && !other) {
      const id = PuzGame.view === 'play' ? 'camp' : 'shop';
      if (playing !== id) { playing = id; safe(() => K.music(id)); }
    } else if (playing) {
      playing = null;
      /* 換進卡牌收藏或地下城:音樂由那邊接手,不要把人家的停掉 */
      if (!other && !document.querySelector('.cg-app')) safe(() => K.stopMusic(1.2));
    }
  }
  function toggle() {
    if (!K) return;
    unlocked = true;                       // 這是一次點擊,可以出聲
    const v = !on();
    if (typeof ArcAudio !== 'undefined') ArcAudio.setOn(v); else safe(() => K.setOn(v));
    playing = null; tick();
  }
  const ON = 'M4 9.5h3.5L12 5.5v13l-4.5-4H4ZM15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11', OFF = 'M4 9.5h3.5L12 5.5v13l-4.5-4H4ZM16 9.5l5 5M21 9.5l-5 5';

  if (typeof document !== 'undefined' && document.addEventListener) {
    const go = () => { if (!on()) return; unlocked = true; safe(() => K.unlock()); tick(); };
    document.addEventListener('pointerdown', go, true);
    document.addEventListener('keydown', go, true);
    /* 一般按鈕小喀一聲;拼圖、執行自己會響 */
    document.addEventListener('click', e => {
      const b = e.target && e.target.closest && e.target.closest('.pz-app button');
      if (b && !b.dataset.new && !['run', 'step', 'close', 'help', 'sound', 'pause', 'listen'].includes(b.dataset.do)) sfx('click');
    }, true);
  }
  setInterval(() => safe(tick), 1500);

  return {
    on, sfx, note, sting, toggle, _tick: tick,
    icon: () => PuzArt.icon(on() ? ON : OFF, 22),
    vols: () => { const c = (K && safe(() => K.cfg())) || {}; return { music: c.music == null ? .5 : c.music, sfx: c.sfx == null ? .8 : c.sfx }; },
    vol: (k, v) => { if (K) safe(() => K.setVol(k, Math.max(0, Math.min(100, Number(v) || 0)) / 100)); }
  };
})();
