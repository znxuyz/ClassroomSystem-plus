/* ============================================
   sound-kit.js:遊戲背景音樂 + 音效(sfx-library)
   ────────────────────────────────────────────
   全部用 Web Audio 當場合成,不載任何音檔:
   · 教室網路不穩,音檔沒載到就是靜悄悄;合成的一定有聲
   · 不讓 GitHub Pages 變重
   · 想改短一點、低一點,改一個數字就好

   結構:
     ctx → master(總音量)→ 壓縮器 → 喇叭
           ├ music(音樂音量)── 每首曲子自己一個 gain,換曲時交叉淡入淡出
           ├ sfx(音效音量)
           └ rev(殘響,音樂和部分音效送一點過去)

   音樂是「每 16 分音符叫一次 step()」的小編曲器:
   每首曲子 = 速度 + 調式 + 和弦進行 + 幾層樂器(旋律、琶音、和聲墊、低音、鼓)。
   同一首重複時會換旋律變奏,不會一直一模一樣。

   對外只有這些:
     SoundKit.music('mist')            放某首(會淡入淡出)
     SoundKit.music('mist', {intense:true})  小 Boss 版
     SoundKit.setPhase(2)              守門者第二階段
     SoundKit.stopMusic()
     SoundKit.sting('floorClear')      短樂句(勝利、失敗…)
     SoundKit.sfx('hit', {level})      音效
     SoundKit.setVol('music'|'sfx', 0..1)、SoundKit.setOn(bool)
     SoundKit.configure({ storageKey, defaultOn })  第一次發聲前呼叫,可省略
============================================ */

const SoundKit = (() => {
  let KEY = 'sound_kit';
  let DEF_ON = null;
  const A = {
    ctx: null, master: null, comp: null, musicBus: null, sfxBus: null, rev: null, revIn: null, noiseBuf: null,
    cfg: null, cur: null, timer: null, last: {}, voices: 0,
    q: null,              // 音樂和音效的品質 low / mid / high(跟遊戲的 arc-gfx 同一個選擇)
    qs: null,             // 只給音效的等級(玩家在「音效」滑桿選的);null = 跟 q 一樣
    active: [],           // 正在響的音效 { end, pri, g }:超過上限就讓小聲的讓位
    intensity: 1,         // 音樂的戰鬥強度 0(探索)~1(打起來)
    _pf: 1                // 這一次音效的音高倍數(每次播放隨機一點,同一個音不會像機關槍)
  };
  const R = Math.random;

  /* ---------- 畫質(0.4.0) ----------
     low:不送殘響、樂器少疊幾層、同時最多 8 個音效;mid 14 個;high 22 個。
     沒設定時照遊戲場地外觀的規則:學生自己選的 arc-gfx → 觸控裝置 mid → 電腦 high。 */
  const QCAP = { low: 8, mid: 14, high: 22 };
  function quality() {
    if (A.q) return A.q;
    let o = null;
    try { o = localStorage.getItem('arc-gfx'); } catch (e) { }
    if (o === 'low' || o === 'mid' || o === 'high') return (A.q = o);
    let touch = false;
    try { touch = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches; } catch (e) { }
    return (A.q = touch ? 'mid' : 'high');
  }
  const sfxQ = () => A.qs || quality();
  // 正在畫音效(A._out 有東西)就看音效的等級,其他(音樂、短樂句)看 q
  const lowQ = () => (A._out ? sfxQ() : quality()) === 'low';

  /* ---------- 設定(記在這台裝置) ---------- */
  function defaultOn() {
    if (DEF_ON != null) return typeof DEF_ON === 'function' ? !!DEF_ON() : !!DEF_ON;
    try { if (typeof SFX !== 'undefined' && SFX.defaultOn) return SFX.defaultOn(); } catch (e) { }
    return true;
  }
  function cfg() {
    // 還沒自己選過開或關:每次都重新看預設(例如學生登入之後預設才變成關)
    if (A.cfg) { if (A.cfgDef) A.cfg.on = defaultOn(); return A.cfg; }
    let c = null;
    try { c = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { }
    A.cfgDef = !(c && 'on' in c);
    A.cfg = Object.assign({ on: defaultOn(), music: 0.55, sfx: 0.75 }, c || {});
    return A.cfg;
  }
  function save() { A.cfgDef = false; try { localStorage.setItem(KEY, JSON.stringify(A.cfg)); } catch (e) { } }

  /* ---------- 建立音訊(一定要在使用者點過之後) ---------- */
  function ctx() {
    if (!A.ctx) {
      const AC = (typeof window !== 'undefined') && (window.AudioContext || window.webkitAudioContext);
      if (!AC) return null;
      // iPhone 靜音鍵會把 Web Audio 也關掉;設成 playback 就不受影響
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { }
      build(new AC());
    }
    if (A.ctx.state === 'suspended') A.ctx.resume().catch(() => { });
    return A.ctx;
  }

  function build(c) {
    A.ctx = c;
    const k = cfg();
    A.master = c.createGain(); A.master.gain.value = k.on ? 0.9 : 0;
    A.comp = c.createDynamicsCompressor();
    A.comp.threshold.value = -16; A.comp.knee.value = 10; A.comp.ratio.value = 5;
    A.comp.attack.value = 0.004; A.comp.release.value = 0.2;
    // 最後一道:很快的限幅,大招疊大招也不會破音
    A.lim = c.createDynamicsCompressor();
    A.lim.threshold.value = -2; A.lim.knee.value = 0; A.lim.ratio.value = 20;
    A.lim.attack.value = 0.001; A.lim.release.value = 0.08;
    A.master.connect(A.comp).connect(A.lim).connect(c.destination);
    // 音樂 → 讓位(大招、Boss 出場時壓低一點)→ 總音量
    A.duckG = c.createGain(); A.duckG.gain.value = 1; A.duckG.connect(A.master);
    A.musicBus = c.createGain(); A.musicBus.gain.value = k.music * 0.6; A.musicBus.connect(A.duckG);
    A.sfxBus = c.createGain(); A.sfxBus.gain.value = k.sfx; A.sfxBus.connect(A.master);
    // 殘響:自己做一段兩聲道衰減噪音當脈衝響應(省電畫質不做)
    A.revIn = c.createGain(); A.revIn.gain.value = 0.32; A.rev = A.revOut = null; A.revSec = 0;
    reverb();
    const nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), nd = nb.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    A.noiseBuf = nb;
    // 輕微失真(tanh):給低音加泛音,手機、平板的小喇叭也聽得到「碰」
    const n = 1024, cv = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; cv[i] = Math.tanh(x * 2.2) / Math.tanh(2.2); }
    A.sat = cv;
  }

  // 殘響:音樂和音效裡比較高的那一檔決定做不做、多長(中 1.7 秒、高 2.4 秒;兩個都低就不做)。
  // 玩家把音效從低往上拉時才補做;往下拉不拆(低的音效自己不送過去)
  function reverb() {
    const c = A.ctx, q = [quality(), sfxQ()], sec = q.includes('high') ? 2.4 : q.includes('mid') ? 1.7 : 0;
    if (!sec || (A.rev && A.revSec >= sec)) return;
    const len = Math.floor(c.sampleRate * sec), ir = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch);
      // 前 12 毫秒幾乎沒有(像空間的預延遲),左右不一樣 → 寬一點
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2) * Math.min(1, i / (c.sampleRate * 0.012));
    }
    if (A.rev) A.rev.disconnect();
    A.rev = c.createConvolver(); A.rev.buffer = ir; A.revSec = sec;
    if (!A.revOut) { A.revOut = c.createGain(); A.revOut.gain.value = 0.9; A.revOut.connect(A.master); }
    A.revIn.disconnect(); A.revIn.connect(A.rev).connect(A.revOut);
  }

  /* ---------- 小零件 ---------- */
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  const SCALE = {
    major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10],
    harm: [0, 2, 3, 5, 7, 8, 11], phryg: [0, 1, 3, 5, 7, 8, 10], lydian: [0, 2, 4, 6, 7, 9, 11]
  };
  const deg = (root, sc, d) => {
    const n = sc.length, o = Math.floor(d / n), i = ((d % n) + n) % n;
    return root + sc[i] + 12 * o;
  };
  // 包絡:快速起音、指數收尾(避免喀一聲)
  function env(g, t, a, peak, dec, sus, hold, rel) {
    const p = g.gain;
    p.cancelScheduledValues(t);
    p.setValueAtTime(0.0001, t);
    p.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t + a);
    const s = Math.max(peak * (sus == null ? 0.0001 : sus), 0.0001);
    p.exponentialRampToValueAtTime(s, t + a + dec);
    if (hold != null) {
      p.setValueAtTime(s, t + a + dec + hold);
      p.exponentialRampToValueAtTime(0.0001, t + a + dec + hold + (rel || 0.2));
      return t + a + dec + hold + (rel || 0.2);
    }
    return t + a + dec;
  }
  function out(node, bus, send) {
    node.connect(bus);
    if (send && A.rev && !lowQ()) { const s = A.ctx.createGain(); s.gain.value = send; node.connect(s); s.connect(A.revIn); }
  }
  function osc(type, f, t, end) {
    const o = A.ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t);
    o.start(t); o.stop(end + 0.05); return o;
  }
  function shaper() { const w = A.ctx.createWaveShaper(); w.curve = A.sat; return w; }
  function noise(t, end) {
    const s = A.ctx.createBufferSource(); s.buffer = A.noiseBuf; s.loop = true;
    s.start(t, Math.random() * 1.5); s.stop(end + 0.05); return s;
  }
  function filt(type, f, q) { const b = A.ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; if (q != null) b.Q.value = q; return b; }
  function gain(v) { const g = A.ctx.createGain(); g.gain.value = v == null ? 1 : v; return g; }
  function pan(p) {
    if (!A.ctx.createStereoPanner) return gain(1);
    const n = A.ctx.createStereoPanner(); n.pan.value = p; return n;
  }

  /* ============ 樂器 ============
     每個樂器:(t 開始時間, m MIDI 音高, d 長度秒, v 力度 0..1, bus, o 其他) */
  const INS = {
    // 木琴:基音 + 第四倍泛音,很短
    marimba(t, m, d, v, bus, o) {
      const f = mtof(m), g = gain(0), g2 = gain(0), p = pan((o && o.pan) || 0);
      const e = env(g, t, 0.004, 0.32 * v, 0.55, 0.0001);
      env(g2, t, 0.002, 0.1 * v, 0.08, 0.0001);
      osc('sine', f, t, e).connect(g); osc('sine', f * 4, t, e).connect(g2);
      g.connect(p); g2.connect(p); out(p, bus, 0.25);
    },
    // 鈴:FM,泛音不整齊所以像金屬
    bell(t, m, d, v, bus, o) {
      // 0.4.0:振盪器只活到聲音真的消失(原本不管多短都跑 2.4 秒,很耗電)
      const life = Math.min(2.4, ((o && o.dec) || 2.2) * 0.8 + 0.1);
      const f = mtof(m), c = osc('sine', f, t, t + life), mo = osc('sine', f * 3.5, t, t + life);
      const mg = gain(0); mg.gain.setValueAtTime(f * 2.2, t); mg.gain.exponentialRampToValueAtTime(f * 0.1, t + 1.2);
      mo.connect(mg).connect(c.frequency);
      const g = gain(0), p = pan((o && o.pan) || 0);
      env(g, t, 0.003, 0.16 * v, (o && o.dec) || 2.2, 0.0001);
      c.connect(g).connect(p); out(p, bus, 0.5);
    },
    // 撥弦:三角波 + 鋸齒經過往下掃的低通
    pluck(t, m, d, v, bus, o) {
      const f = mtof(m), lp = filt('lowpass', 4000, 2), g = gain(0), p = pan((o && o.pan) || 0);
      lp.frequency.setValueAtTime(Math.min(9000, f * 8), t); lp.frequency.exponentialRampToValueAtTime(Math.max(200, f * 1.2), t + 0.35);
      const e = env(g, t, 0.003, 0.2 * v, Math.max(0.25, Math.min(d, 0.9)), 0.0001);
      osc('triangle', f, t, e).connect(lp); const s = osc('sawtooth', f * 1.003, t, e), sg = gain(0.35); s.connect(sg).connect(lp);
      lp.connect(g).connect(p); out(p, bus, (o && o.send) || 0.3);
    },
    // 和聲墊:三支走音的鋸齒波 + 慢起音
    pad(t, m, d, v, bus, o) {
      const f = mtof(m), lp = filt('lowpass', (o && o.cut) || 900, 0.7), g = gain(0);
      const end = env(g, t, (o && o.att) || 0.5, 0.06 * v, 0.3, 0.8, Math.max(0.1, d - 0.8), (o && o.rel) || 1.0);
      (lowQ() ? [0] : [-7, 0, 7]).forEach(dc => { const s = osc((o && o.wave) || 'sawtooth', f, t, end); s.detune.value = dc; s.connect(lp); });
      if (lowQ()) g.gain.value *= 1.6;
      lp.connect(g); out(g, bus, 0.55);
    },
    // 弦樂:鋸齒 + 顫音,比 pad 亮
    strings(t, m, d, v, bus, o) {
      const f = mtof(m), lp = filt('lowpass', 2200, 0.5), g = gain(0);
      const end = env(g, t, (o && o.att) || 0.12, 0.07 * v, 0.2, 0.75, Math.max(0.05, d - 0.3), 0.35);
      const lfo = osc('sine', 5.2, t, end), lg = gain(f * 0.006); lfo.connect(lg);
      (lowQ() ? [0] : [-5, 5]).forEach(dc => { const s = osc('sawtooth', f, t, end); s.detune.value = dc; lg.connect(s.frequency); s.connect(lp); });
      lp.connect(g); out(g, bus, 0.4);
    },
    // 銅管:鋸齒,低通慢慢打開
    brass(t, m, d, v, bus, o) {
      const f = mtof(m), lp = filt('lowpass', 400, 1.5), g = gain(0);
      lp.frequency.setValueAtTime(f * 1.2, t); lp.frequency.exponentialRampToValueAtTime(f * 6, t + 0.08); lp.frequency.exponentialRampToValueAtTime(f * 3, t + 0.4);
      const end = env(g, t, 0.03, 0.12 * v, 0.2, 0.7, Math.max(0.05, d - 0.25), 0.18);
      [-6, 6].forEach(dc => { const s = osc('sawtooth', f, t, end); s.detune.value = dc; s.connect(lp); });
      lp.connect(g); out(g, bus, 0.3);
    },
    // 長笛:正弦 + 一點氣音 + 顫音
    flute(t, m, d, v, bus, o) {
      const f = mtof(m), g = gain(0);
      const end = env(g, t, 0.06, 0.13 * v, 0.15, 0.8, Math.max(0.05, d - 0.25), 0.25);
      const s = osc('sine', f, t, end), lfo = osc('sine', 5.5, t, end), lg = gain(0);
      lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.008, t + 0.3);
      lfo.connect(lg).connect(s.frequency); s.connect(g);
      const n = noise(t, end), bp = filt('bandpass', f * 2, 3), ng = gain(0.05); n.connect(bp).connect(ng).connect(g);
      out(g, bus, 0.45);
    },
    // 方波主旋律(熔岩、Boss)
    lead(t, m, d, v, bus, o) {
      const f = mtof(m), lp = filt('lowpass', 2600, 2), g = gain(0);
      const end = env(g, t, 0.01, 0.07 * v, 0.15, 0.6, Math.max(0.05, d - 0.2), 0.15);
      const s = osc('square', f, t, end), lfo = osc('sine', 6, t, end), lg = gain(0);
      lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.01, t + 0.25);
      lfo.connect(lg).connect(s.frequency); s.connect(lp).connect(g); out(g, bus, 0.3);
    },
    // 低音
    bass(t, m, d, v, bus, o) {
      const f = mtof(m), lp = filt('lowpass', (o && o.cut) || 500, 3), g = gain(0);
      if (o && o.pluck) { lp.frequency.setValueAtTime(f * 10, t); lp.frequency.exponentialRampToValueAtTime(f * 2, t + 0.15); }
      const end = env(g, t, 0.006, 0.22 * v, 0.12, 0.6, Math.max(0.02, d - 0.15), 0.08);
      const so = osc('sine', f, t, end); so.connect(g);
      const s = osc((o && o.wave) || 'square', f, t, end), sg = gain(0.25); s.connect(sg).connect(lp).connect(g);
      // 小喇叭放不出 80 Hz 以下:用失真補一點二、三倍泛音,聽起來低音還在
      if (!lowQ() && f < 140) { const w = shaper(), hg = gain(0.18), hp = filt('highpass', 160); so.connect(w).connect(hp).connect(hg).connect(g); }
      out(g, bus, 0);
    },
    // 合唱聲:鋸齒經過兩個母音共振峰
    choir(t, m, d, v, bus, o) {
      const f = mtof(m), g = gain(0);
      const end = env(g, t, 0.6, 0.11 * v, 0.4, 0.8, Math.max(0.1, d - 1), 1.2);
      const mix = gain(1);
      (lowQ() ? [0] : [-8, 0, 9]).forEach(dc => { const s = osc('sawtooth', f, t, end); s.detune.value = dc; s.connect(mix); });
      (lowQ() ? [[700, 8, 1.6]] : [[700, 8, 1], [1150, 10, 0.5], [2700, 12, 0.18]]).forEach(([fq, q, lv]) => { const b = filt('bandpass', fq, q), bg = gain(lv); mix.connect(b).connect(bg).connect(g); });
      out(g, bus, 0.7);
    },
    // 音樂盒(商店)
    musicbox(t, m, d, v, bus, o) {
      const f = mtof(m), g = gain(0), p = pan((o && o.pan) || 0);
      const e = env(g, t, 0.002, 0.13 * v, 1.4, 0.0001);
      osc('sine', f, t, e).connect(g); const h = osc('sine', f * 5.04, t, e), hg = gain(0.25); hg.gain.setValueAtTime(0.25, t); hg.gain.exponentialRampToValueAtTime(0.001, t + 0.15); h.connect(hg).connect(g);
      g.connect(p); out(p, bus, 0.55);
    },
    // 鑼
    gong(t, m, d, v, bus, o) {
      const f = mtof(m), g = gain(0);
      env(g, t, 0.02, 0.12 * v, (o && o.dec) || 4, 0.0001);
      const life = Math.min(5, ((o && o.dec) || 4) * 0.8 + 0.2);
      (lowQ() ? [1, 1.48, 2.11] : [1, 1.48, 2.11, 2.72, 3.36, 4.1]).forEach((r, i) => {
        const s = osc('sine', f * r, t, t + life), sg = gain(1 / (i + 1.3));
        s.frequency.setValueAtTime(f * r * 1.01, t); s.frequency.exponentialRampToValueAtTime(f * r, t + 0.6);
        s.connect(sg).connect(g);
      });
      const n = noise(t, t + 0.3), nb = filt('bandpass', 400, 1), ng = gain(0); env(ng, t, 0.002, 0.15 * v, 0.25, 0.0001);
      n.connect(nb).connect(ng).connect(g);
      out(g, bus, 0.6);
    },
    // ---- 打擊 ----
    // 大鼓(0.4.0):起音一聲「喀」+ 往下掉的身體 + 一點失真泛音,小喇叭也聽得到
    kick(t, m, d, v, bus) {
      const g = gain(0), s = osc('sine', 165, t, t + 0.5);
      s.frequency.exponentialRampToValueAtTime(48, t + 0.09); s.frequency.exponentialRampToValueAtTime(40, t + 0.3);
      env(g, t, 0.002, 0.55 * v, 0.36, 0.0001); s.connect(g);
      if (!lowQ()) {
        const h = gain(0), w = shaper(); env(h, t, 0.001, 0.12 * v, 0.1, 0.0001); s.connect(w).connect(h).connect(g);
      }
      const c = gain(0), n = noise(t, t + 0.02), cb = filt('bandpass', 3200, 0.8); env(c, t, 0.0005, 0.12 * v, 0.012, 0.0001);
      n.connect(cb).connect(c).connect(g);
      out(g, bus, 0);
    },
    // 小鼓:身體(兩個音)+ 響線(帶通噪音)+ 很短的殘響
    snare(t, m, d, v, bus) {
      const g = gain(0), n = noise(t, t + 0.25), hp = filt('highpass', 1400), bp = filt('peaking', 4500, 1); bp.gain.value = 5;
      env(g, t, 0.001, 0.22 * v, 0.16, 0.0001); n.connect(hp).connect(bp).connect(g);
      const b = gain(0), s = osc('triangle', 210, t, t + 0.15), s2 = osc('sine', 330, t, t + 0.08);
      s.frequency.exponentialRampToValueAtTime(150, t + 0.08); s2.frequency.exponentialRampToValueAtTime(240, t + 0.05);
      env(b, t, 0.001, 0.2 * v, 0.08, 0.0001); s.connect(b); s2.connect(b);
      out(g, bus, 0.22); out(b, bus, 0.1);
    },
    hat(t, m, d, v, bus, o) {
      const g = gain(0), n = noise(t, t + 0.3), hp = filt('highpass', 7000), pk = filt('peaking', 10000, 2), p = pan((o && o.pan) || 0.2);
      pk.gain.value = 6;
      env(g, t, 0.001, 0.085 * v, (o && o.open) ? 0.25 : 0.04, 0.0001); n.connect(hp).connect(pk).connect(g).connect(p); out(p, bus, 0.05);
    },
    // 拍手:三下很近的噪音 + 尾巴
    clap(t, m, d, v, bus) {
      const g = gain(0), n = noise(t, t + 0.3), bp = filt('bandpass', 1500, 1.2), p = g.gain;
      p.setValueAtTime(0.0001, t);
      [0, 0.011, 0.022].forEach(o => { p.setValueAtTime(0.18 * v, t + o); p.exponentialRampToValueAtTime(0.02 * v, t + o + 0.009); });
      p.setValueAtTime(0.14 * v, t + 0.033); p.exponentialRampToValueAtTime(0.0001, t + 0.22);
      n.connect(bp).connect(g); out(g, bus, 0.3);
    },
    // 銅鈸:亮的噪音 + 幾個不整齊的金屬泛音,長尾
    crash(t, m, d, v, bus, o) {
      const g = gain(0), n = noise(t, t + 2.2), hp = filt('highpass', 4500), p = pan((o && o.pan) || -0.25);
      env(g, t, 0.002, 0.11 * v, 1.8, 0.0001); n.connect(hp).connect(g);
      if (!lowQ()) [1, 1.42, 1.79, 2.37].forEach((r, i) => { const s = osc('square', 410 * r, t, t + 1.4), sg = gain(0), b = filt('highpass', 3000); env(sg, t, 0.001, 0.012, 1.2, 0.0001); s.connect(b).connect(sg).connect(g); });
      g.connect(p); out(p, bus, 0.35);
    },
    // 往上掃的噪音(接到下一段前的「咻——」)
    riser(t, m, d, v, bus) {
      const g = gain(0), n = noise(t, t + d), bp = filt('bandpass', 400, 1.6);
      bp.frequency.setValueAtTime(400, t); bp.frequency.exponentialRampToValueAtTime(5000, t + d);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.09 * v, t + d * 0.95); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.03);
      n.connect(bp).connect(g); out(g, bus, 0.3);
    },
    // 次低音:純正弦,只在高、中畫質加(省電時跳過)
    sub(t, m, d, v, bus) {
      if (lowQ()) return;
      const f = mtof(m), g = gain(0);
      const end = env(g, t, 0.01, 0.2 * v, 0.1, 0.8, Math.max(0.02, d - 0.15), 0.08);
      osc('sine', f, t, end).connect(g); out(g, bus, 0);
    },
    // 古箏/撥弦(東方的段落用):亮的起音、很快變暗,有一點顫
    koto(t, m, d, v, bus, o) {
      const f = mtof(m), lp = filt('lowpass', 5000, 1.5), g = gain(0), p = pan((o && o.pan) || 0);
      lp.frequency.setValueAtTime(Math.min(10000, f * 10), t); lp.frequency.exponentialRampToValueAtTime(Math.max(300, f * 1.5), t + 0.6);
      const e = env(g, t, 0.002, 0.2 * v, Math.max(0.5, Math.min(d, 1.4)), 0.0001);
      const s = osc('sawtooth', f, t, e), s2 = osc('triangle', f * 2.003, t, e), sg = gain(0.3);
      if (o && o.bend) { s.frequency.setValueAtTime(f * 0.94, t); s.frequency.exponentialRampToValueAtTime(f, t + 0.12); }
      s.connect(lp); s2.connect(sg).connect(lp); lp.connect(g).connect(p); out(p, bus, 0.35);
    },
    // 火堆劈啪聲(營火)
    crackle(t, m, d, v, bus) {
      const n = Math.max(1, Math.round((d || 1) * 7));
      for (let k = 0; k < n; k++) {
        const tt = t + Math.random() * (d || 1), g = gain(0), nn = noise(tt, tt + 0.03), b = filt('bandpass', 2000 + Math.random() * 4000, 2);
        env(g, tt, 0.0005, (0.05 + Math.random() * 0.08) * v, 0.012 + Math.random() * 0.02, 0.0001); nn.connect(b).connect(g); out(g, bus, 0.1);
      }
    },
    shaker(t, m, d, v, bus) {
      const g = gain(0), n = noise(t, t + 0.12), bp = filt('bandpass', 6000, 1.5), p = pan(-0.25);
      env(g, t, 0.015, 0.06 * v, 0.06, 0.0001); n.connect(bp).connect(g).connect(p); out(p, bus, 0.05);
    },
    tom(t, m, d, v, bus) {
      const f = mtof(m || 45), g = gain(0), s = osc('sine', f * 1.6, t, t + 0.6);
      s.frequency.exponentialRampToValueAtTime(f, t + 0.12);
      env(g, t, 0.002, 0.4 * v, 0.45, 0.0001); s.connect(g); out(g, bus, 0.25);
    },
    // 太鼓:低、長、帶一點皮的噪音
    taiko(t, m, d, v, bus) {
      const g = gain(0), s = osc('sine', 110, t, t + 1);
      s.frequency.exponentialRampToValueAtTime(48, t + 0.25);
      env(g, t, 0.003, 0.6 * v, 0.7, 0.0001); s.connect(g);
      const n = noise(t, t + 0.2), lp = filt('lowpass', 900), ng = gain(0); env(ng, t, 0.001, 0.2 * v, 0.12, 0.0001); n.connect(lp).connect(ng).connect(g);
      out(g, bus, 0.35);
    },
    woodblock(t, m, d, v, bus, o) {
      const g = gain(0), s = osc('sine', mtof(m || 79), t, t + 0.1), p = pan((o && o.pan) || 0.3);
      env(g, t, 0.001, 0.2 * v, 0.06, 0.0001); s.connect(g).connect(p); out(p, bus, 0.2);
    },
    // 心跳般的低鼓(影域)
    thump(t, m, d, v, bus) {
      const g = gain(0), s = osc('sine', 70, t, t + 0.4); s.frequency.exponentialRampToValueAtTime(38, t + 0.2);
      const lp = filt('lowpass', 200); env(g, t, 0.01, 0.4 * v, 0.3, 0.0001); s.connect(lp).connect(g); out(g, bus, 0.1);
    },
    // 長音嗡嗡聲
    drone(t, m, d, v, bus) {
      const f = mtof(m), lp = filt('lowpass', 300, 1), g = gain(0);
      const end = env(g, t, 1.5, 0.09 * v, 0.5, 0.8, Math.max(0.1, d - 2), 1.5);
      [-4, 4].forEach(dc => { const s = osc('sawtooth', f, t, end); s.detune.value = dc; s.connect(lp); });
      const lfo = osc('sine', 0.15, t, end), lg = gain(160); lfo.connect(lg).connect(lp.frequency);
      lp.connect(g); out(g, bus, 0.5);
    }
  };

  /* ============ 曲子 ============
     旋律寫法:'起步:音級:長度'(以 16 分音符計),每小節一串。
     音級是調內第幾個音(0 = 主音,7 = 高八度主音,負數往下)。 */
  const mel = bars => bars.map(b => b.trim() ? b.trim().split(/\s+/).map(x => { const [s, d, l] = x.split(':').map(Number); return { s, d, l }; }) : []);

  // 依和弦(調內音級 c)取和弦內音
  const chordTones = (c) => [c, c + 2, c + 4];

  const TRACKS = {
    /* 1. 備戰:C 大調,木琴 + 鈴 + 撥弦琶音,溫暖輕快 */
    lobby: {
      name: '備戰', lv: 1, bpm: 104, root: 60, sc: SCALE.major, prog: [0, 5, 3, 4, 0, 5, 1, 4],
      melA: mel(['0:4:2 2:5:2 4:7:4 8:6:2 10:5:2 12:4:4', '0:2:2 2:4:2 4:5:6 12:4:4', '0:3:2 2:4:2 4:5:2 6:7:2 8:9:4 12:8:4', '0:7:4 4:6:4 8:4:8',
        '0:4:2 2:5:2 4:7:4 8:9:2 10:8:2 12:7:4', '0:5:2 2:4:2 4:2:4 8:4:4 12:5:4', '0:3:2 2:5:2 4:8:4 8:7:2 10:5:2 12:4:4', '0:2:4 4:4:4 8:7:8']),
      melB: mel(['0:7:3 3:9:1 4:11:4 8:9:4 12:7:4', '0:5:4 4:7:2 6:9:2 8:7:8', '0:5:2 2:7:2 4:8:4 8:10:4 12:9:4', '0:8:4 4:9:4 8:11:8',
        '0:9:4 4:11:2 6:9:2 8:7:4 12:9:4', '0:7:2 2:5:2 4:4:4 8:5:4 12:7:4', '0:8:2 2:10:2 4:8:4 8:7:4 12:5:4', '0:4:4 4:2:4 8:0:8']),
      step(t, i, T, P) {
        const bar = Math.floor(i / 16), s = i % 16, c = this.prog[bar % 8], loop = Math.floor(bar / 8), sp = T / 4;
        const R = this.root, sc = this.sc, ct = chordTones(c);
        const M = (loop % 2 ? this.melB : this.melA)[bar % 8];
        M.forEach(n => { if (n.s === s) P('marimba', t, deg(R + 12, sc, n.d), n.l * sp, 0.9, { pan: -0.1 }); });
        if (s % 2 === 0) P('pluck', t, deg(R, sc, ct[[0, 1, 2, 1, 0, 2, 1, 2][(s / 2) | 0]] + (s >= 8 ? 7 : 0)), sp * 2, 0.45, { pan: 0.35 });
        if (s === 0 && loop > 0) P('bell', t, deg(R + 24, sc, ct[bar % 3]), 1, 0.4, { pan: 0.4 });
        if (s === 0 || s === 8) P('bass', t, deg(R - 24, sc, c), sp * 6, 0.7, { wave: 'triangle', cut: 400 });
        if (s === 12) P('bass', t, deg(R - 24, sc, c + 4), sp * 3, 0.5, { wave: 'triangle', cut: 400 });
        if (s % 2 === 0) P('shaker', t, 0, 0, s % 4 ? 0.7 : 1);
        if (s === 6 || s === 14) P('woodblock', t, 84, 0, 0.6);
        if (s === 0) P('kick', t, 0, 0, 0.45);
        if (s === 8) P('kick', t, 0, 0, 0.3);
      }
    },

    /* 2. 第 1–10 層 霧之地:D 多利安,長笛 + 霧氣和聲墊 + 迴音撥弦 */
    mist: {
      name: '霧之地', lv: 1, fill: 'x', bpm: 92, root: 62, sc: SCALE.dorian, prog: [0, 6, 3, 0, 0, 6, 4, 3],
      mel: mel(['0:4:6 6:3:2 8:2:4 12:0:4', '0:1:4 4:2:4 8:-1:8', '0:3:6 6:4:2 8:5:4 12:4:4', '0:2:12',
        '0:4:4 4:7:4 8:6:2 10:5:2 12:4:4', '0:5:4 4:4:4 8:1:8', '0:2:2 2:3:2 4:4:4 8:5:2 10:4:2 12:2:4', '0:0:12']),
      step(t, i, T, P, o) {
        const bar = Math.floor(i / 16), s = i % 16, c = this.prog[bar % 8], loop = Math.floor(bar / 8), sp = T / 4;
        const R = this.root, sc = this.sc, ct = chordTones(c), X = o.intense;
        if (s === 0) ct.forEach(d => P('pad', t, deg(R - 12, sc, d), sp * 16, 0.8, { cut: X ? 1400 : 900 }));
        if (loop % 2 === 1 || X) this.mel[bar % 8].forEach(n => { if (n.s === s) P('flute', t, deg(R + 12, sc, n.d), n.l * sp, 0.85); });
        else if (s === 0 && bar % 2 === 0) P('bell', t, deg(R + 12, sc, ct[2]), 2, 0.5, { pan: -0.3 });
        // 琶音:十六分音符,一高一低,像霧裡的回聲
        const arp = [0, 1, 2, 4, 2, 1][s % 6];
        if (s % (X ? 1 : 2) === 0) P('pluck', t, deg(R, sc, (arp === 4 ? ct[0] + 7 : ct[arp])), sp, X ? 0.4 : 0.32, { pan: (s % 4 < 2) ? -0.4 : 0.4, send: 0.5 });
        if (s === 0) P('bass', t, deg(R - 24, sc, c), sp * (X ? 3 : 10), 0.7, { cut: 350 });
        if (X && s % 4 === 0 && s) P('bass', t, deg(R - 24, sc, s === 8 ? c + 7 : c), sp * 2, 0.6, { cut: 450, pluck: true });
        if (s === 0 || s === 10 || (X && s % 4 === 0)) P('kick', t, 0, 0, X ? 0.7 : 0.45);
        if (X && (s === 4 || s === 12)) P('snare', t, 0, 0, 0.7);
        if (s % 4 === 2) P('hat', t, 0, 0, X ? 0.8 : 0.5);
        if (X && bar % 4 === 3 && s >= 12) P('tom', t, 50 - (s - 12) * 3, 0, 0.6);
      }
    },

    /* 3. 第 11–20 層 冰原:E 小調,高音鈴 + 弦樂 + 冰晶琶音 */
    frost: {
      name: '冰原', lv: 1.1, fill: 'x', bpm: 88, root: 64, sc: SCALE.minor, prog: [0, 5, 2, 6, 0, 5, 3, 4],
      mel: mel(['0:7:4 4:9:4 8:11:6 14:9:2', '0:10:8 8:7:8', '0:9:4 4:11:2 6:12:2 8:14:8', '0:13:4 4:11:4 8:10:8',
        '0:7:4 4:11:4 8:14:4 12:12:4', '0:12:4 4:11:4 8:9:8', '0:10:2 2:9:2 4:7:4 8:9:4 12:10:4', '0:7:16']),
      step(t, i, T, P, o) {
        const bar = Math.floor(i / 16), s = i % 16, c = this.prog[bar % 8], loop = Math.floor(bar / 8), sp = T / 4;
        const R = this.root, sc = this.sc, ct = chordTones(c), X = o.intense;
        if (s === 0) ct.forEach((d, k) => P('strings', t, deg(R - 12, sc, d + (k === 0 ? 7 : 0)), sp * 16, 0.6, { att: 0.6 }));
        this.mel[bar % 8].forEach(n => { if (n.s === s) P('bell', t, deg(R, sc, n.d), n.l * sp, loop % 2 ? 0.8 : 0.6, { pan: 0.1, dec: 1.6 }); });
        // 冰晶:每兩拍一串往上的小音
        if ((s === 6 || s === 7 || s === 14 || s === 15) && (X || bar % 2)) P('musicbox', t, deg(R + 24, sc, ct[(s + bar) % 3]), sp, 0.35, { pan: s % 2 ? 0.6 : -0.6 });
        if (s === 0 || s === 8) P('bass', t, deg(R - 24, sc, c), sp * 7, 0.65, { wave: 'triangle', cut: 300 });
        if (s % 4 === 2) P('hat', t, 0, 0, 0.35, { pan: -0.3 });
        if (X) {
          if (s % 4 === 0) P('kick', t, 0, 0, 0.6);
          if (s === 4 || s === 12) P('snare', t, 0, 0, 0.55);
          if (s % 2 === 0) P('pluck', t, deg(R - 12, sc, ct[(s / 2) % 3]), sp * 2, 0.35, { pan: 0.3 });
        } else if (s === 0) P('kick', t, 0, 0, 0.35);
      }
    },

    /* 4. 第 21–30 層 熔岩:A 和聲小調,太鼓 + 低音頑固音型 + 方波主旋律 */
    lava: {
      name: '熔岩', lv: 0.72, fill: 'full', bpm: 112, root: 57, sc: SCALE.harm, prog: [0, 0, 5, 4, 0, 0, 3, 4],
      mel: mel(['0:7:3 3:8:3 6:7:2 8:6:4 12:4:4', '0:7:12', '0:5:3 3:7:3 6:8:2 8:9:4 12:8:4', '0:6:8 8:4:8',
        '0:7:2 2:9:2 4:10:4 8:9:2 10:8:2 12:7:4', '0:8:4 4:9:4 8:7:8', '0:5:2 2:4:2 4:3:4 8:4:4 12:6:4', '0:7:16']),
      step(t, i, T, P, o) {
        const bar = Math.floor(i / 16), s = i % 16, c = this.prog[bar % 8], loop = Math.floor(bar / 8), sp = T / 4;
        const R = this.root, sc = this.sc, ct = chordTones(c), X = o.intense;
        if (s % 2 === 0) P('bass', t, deg(R - 12, sc, c) + [0, 0, 12, 0, 0, 7, 0, 10][s / 2], sp * 1.6, 0.75, { wave: 'sawtooth', cut: 700, pluck: true });
        if (s === 0) { P('strings', t, deg(R - 12, sc, ct[0]), sp * 16, 0.5, { att: 0.2 }); P('strings', t, deg(R - 12, sc, ct[1]), sp * 16, 0.45, { att: 0.2 }); }
        if (loop % 2 === 1 || X) this.mel[bar % 8].forEach(n => { if (n.s === s) P('lead', t, deg(R, sc, n.d), n.l * sp, 0.9); });
        else if (s === 0 && bar % 2 === 1) P('brass', t, deg(R, sc, ct[2]), sp * 8, 0.7);
        if ([0, 3, 6, 10].includes(s)) P('taiko', t, 0, 0, s === 0 ? 1 : 0.6);
        if (s === 8 || (X && s === 4)) P('snare', t, 0, 0, 0.6);
        if (X) { if (s % 2) P('hat', t, 0, 0, 0.6); if (s === 12 || s === 14) P('tom', t, s === 12 ? 52 : 47, 0, 0.7); }
        else if (s % 4 === 2) P('hat', t, 0, 0, 0.5);
      }
    },

    /* 5. 第 31 層以後 影域:B 弗里吉亞,合唱 + 嗡嗡低音 + 鑼 + 心跳 */
    shadow: {
      name: '影域', lv: 1, fill: 'x', bpm: 70, root: 59, sc: SCALE.phryg, prog: [0, 1, 0, 6, 0, 1, 5, 6],
      mel: mel(['0:7:8 8:8:8', '0:7:16', '0:5:8 8:4:8', '0:3:12 12:1:4', '0:7:4 4:8:4 8:10:8', '0:8:16', '0:5:4 4:4:4 8:3:8', '0:1:16']),
      step(t, i, T, P, o) {
        const bar = Math.floor(i / 16), s = i % 16, c = this.prog[bar % 8], loop = Math.floor(bar / 8), sp = T / 4;
        const R = this.root, sc = this.sc, ct = chordTones(c), X = o.intense;
        if (s === 0 && bar % 4 === 0) P('drone', t, R - 24, sp * 64, 0.9);
        if (s === 0) [ct[0], ct[2]].forEach(d => P('choir', t, deg(R - 12, sc, d), sp * 16, 0.75));
        if (s === 0 && bar % 4 === 0) P('gong', t, R - 24, 0, 0.8);
        if (bar % 2 === 1 || X) this.mel[bar % 8].forEach(n => { if (n.s === s) P('bell', t, deg(R, sc, n.d), n.l * sp, 0.55, { pan: -0.2, dec: 3 }); });
        if (s === 0 || s === 3) P('thump', t, 0, 0, s ? 0.6 : 1);
        if (s === 8 && loop > 0) P('musicbox', t, deg(R + 12, sc, ct[(bar * 2) % 3]), 0, 0.3, { pan: 0.5 });
        if (X) {
          if (s === 8 || s === 11) P('thump', t, 0, 0, s === 8 ? 0.9 : 0.5);
          if (s % 2 === 0) P('pluck', t, deg(R - 12, sc, ct[(s / 2) % 3] + (s >= 8 ? 1 : 0)), sp * 2, 0.35, { send: 0.6 });
          if (s === 12 || s === 14 || s === 15) P('tom', t, 43 - (s - 12) * 2, 0, 0.55);
        }
      }
    },

    /* 5b. 第 41–50 層 沉沒水殿(0.5.0 新):G 利底亞,水滴般的音樂盒琶音 + 長和聲墊 + 慢慢的鐘,像在水底 */
    tide: {
      name: '沉沒水殿', lv: 1.1, fill: 'x', bpm: 84, root: 55, sc: SCALE.lydian, prog: [0, 1, 0, 4, 5, 1, 3, 4],
      mel: mel(['0:4:6 6:3:2 8:6:8', '0:5:4 4:4:4 8:1:8', '0:4:4 4:6:4 8:8:6 14:7:2', '0:6:12 12:4:4',
        '0:8:4 4:7:2 6:6:2 8:4:8', '0:5:6 6:6:2 8:7:8', '0:6:4 4:4:4 8:3:4 12:1:4', '0:0:16']),
      step(t, i, T, P, o) {
        const bar = Math.floor(i / 16), s = i % 16, c = this.prog[bar % 8], loop = Math.floor(bar / 8), sp = T / 4;
        const R = this.root, sc = this.sc, ct = chordTones(c), X = o.intense;
        if (s === 0) ct.forEach(d => P('pad', t, deg(R - 12, sc, d), sp * 16, 0.75, { cut: X ? 1300 : 800, att: 0.9 }));
        // 水滴:兩拍一串往上的音樂盒,左右輪流
        if (s % 2 === 0) P('musicbox', t, deg(R + 12, sc, ct[(s / 2) % 3] + ((s / 2) % 4 === 3 ? 7 : 0)), sp * 2, X ? 0.42 : 0.32, { pan: (s % 4) ? 0.5 : -0.5 });
        if (loop % 2 === 1 || X) this.mel[bar % 8].forEach(n => { if (n.s === s) P('flute', t, deg(R + 12, sc, n.d), n.l * sp, 0.8, { send: 0.6 }); });
        else if (s === 0 && bar % 2 === 0) P('bell', t, deg(R + 12, sc, ct[1]), 3, 0.45, { pan: 0.3, dec: 3 });
        if (s === 0 || s === 10) P('bass', t, deg(R - 24, sc, c), sp * (X ? 4 : 9), 0.65, { wave: 'triangle', cut: 320 });
        if (s === 0 || (X && s === 8)) P('kick', t, 0, 0, X ? 0.65 : 0.38);
        if (X && (s === 4 || s === 12)) P('snare', t, 0, 0, 0.5);
        if (s % 4 === 2) P('shaker', t, 0, 0, X ? 0.55 : 0.35);
        if (s === 14 && bar % 4 === 3) P('koto', t, deg(R, sc, ct[2] + 7), sp * 2, 0.35, { pan: -0.4 });
      }
    },

    /* 5c. 第 51–60 層 齒輪鐘樓(0.5.0 新):E 小調,滴答的木魚 + 木琴頑固音型 + 撥弦低音,像一座一直在轉的大鐘 */
    clock: {
      name: '齒輪鐘樓', lv: 0.9, fill: 'x', bpm: 108, root: 64, sc: SCALE.minor, prog: [0, 5, 3, 4, 0, 5, 6, 4],
      mel: mel(['0:7:3 3:6:1 4:7:4 8:9:4 12:7:4', '0:5:8 8:4:8', '0:7:2 2:9:2 4:10:4 8:9:2 10:7:2 12:5:4', '0:4:12 12:6:4',
        '0:7:3 3:6:1 4:7:4 8:11:4 12:10:4', '0:9:8 8:7:8', '0:5:2 2:7:2 4:9:4 8:7:4 12:6:4', '0:7:16']),
      step(t, i, T, P, o) {
        const bar = Math.floor(i / 16), s = i % 16, c = this.prog[bar % 8], loop = Math.floor(bar / 8), sp = T / 4;
        const R = this.root, sc = this.sc, ct = chordTones(c), X = o.intense;
        // 滴答:每拍一聲木魚,一高一低
        if (s % 4 === 0) P('woodblock', t, (s % 8) ? 78 : 84, 0, 0.6, { pan: (s % 8) ? 0.4 : -0.4 });
        // 齒輪:木琴八分音符頑固音型
        if (s % 2 === 0) P('marimba', t, deg(R, sc, [ct[0], ct[2], ct[1], ct[2]][(s / 2) % 4] + (s >= 8 ? 7 : 0)), sp * 1.5, X ? 0.5 : 0.38, { pan: -0.2 });
        if (loop % 2 === 1 || X) this.mel[bar % 8].forEach(n => { if (n.s === s) P('musicbox', t, deg(R + 12, sc, n.d), n.l * sp, 0.8, { pan: 0.2 }); });
        else if (s === 0 && bar % 2 === 1) P('bell', t, deg(R + 12, sc, ct[0]), 1.5, 0.4, { pan: 0.3 });
        if (s === 0 || s === 6 || s === 8) P('bass', t, deg(R - 24, sc, c) + (s === 6 ? 7 : 0), sp * 1.8, 0.7, { wave: 'triangle', cut: 500, pluck: true });
        if (s === 0) P('strings', t, deg(R - 12, sc, ct[1]), sp * 16, 0.4, { att: 0.4 });
        if (s === 0 || (X && s === 8)) P('kick', t, 0, 0, X ? 0.7 : 0.45);
        if (X && (s === 4 || s === 12)) P('snare', t, 0, 0, 0.6);
        if (X && s % 2) P('hat', t, 0, 0, 0.45);
        if (bar % 8 === 7 && s === 12) P('bell', t, deg(R + 24, sc, ct[0]), 2, 0.4);
      }
    },

    /* 5d. 第 61–70 層 菇菇毒沼(0.6.0 新):D 多利亞,彈跳的撥弦 + 咕嘟咕嘟的低音 + 搖鈴,有點調皮又有點毒 */
    marsh: {
      name: '菇菇毒沼', lv: 1.0, fill: 'x', bpm: 96, root: 62, sc: SCALE.dorian, prog: [0, 3, 0, 4, 5, 3, 6, 4],
      mel: mel(['0:4:2 2:5:2 4:7:4 8:6:2 10:4:2 12:2:4', '0:3:6 6:4:2 8:5:8', '0:7:2 2:9:2 4:8:4 8:7:4 12:4:4', '0:5:12 12:4:4',
        '0:4:2 2:5:2 4:7:4 8:9:4 12:7:4', '0:8:6 6:7:2 8:5:8', '0:4:4 4:2:4 8:3:4 12:1:4', '0:0:16']),
      step(t, i, T, P, o) {
        const bar = Math.floor(i / 16), s = i % 16, c = this.prog[bar % 8], loop = Math.floor(bar / 8), sp = T / 4;
        const R = this.root, sc = this.sc, ct = chordTones(c), X = o.intense;
        if (s === 0) ct.forEach(d => P('pad', t, deg(R - 12, sc, d), sp * 16, 0.55, { cut: X ? 1100 : 650, att: 0.6 }));
        // 冒泡:低音一跳一跳往上
        if ([0, 3, 6, 10, 12].includes(s)) P('bass', t, deg(R - 24, sc, c) + (s === 6 || s === 12 ? 12 : 0), sp * 1.5, 0.7, { wave: 'triangle', cut: 420, pluck: true });
        // 菇菇:兩拍一串跳躍的撥弦
        if (s % 2 === 0) P('pluck', t, deg(R, sc, ct[[0, 2, 1, 2, 0, 2, 1, 2][s / 2]] + (s === 14 ? 7 : 0)), sp * 1.5, X ? 0.45 : 0.36, { pan: (s % 4) ? 0.4 : -0.4 });
        if (loop % 2 === 1 || X) this.mel[bar % 8].forEach(n => { if (n.s === s) P('marimba', t, deg(R + 12, sc, n.d), n.l * sp, 0.75, { pan: 0.15 }); });
        else if (s === 8 && bar % 2 === 1) P('musicbox', t, deg(R + 12, sc, ct[2]), sp * 4, 0.4, { pan: -0.3 });
        if (s % 4 === 2) P('shaker', t, 0, 0, X ? 0.5 : 0.32);
        if (s === 0 || (X && s === 8)) P('kick', t, 0, 0, X ? 0.65 : 0.4);
        if (X && (s === 4 || s === 12)) P('clap', t, 0, 0, 0.5);
        if (s === 14 && bar % 4 === 3) P('woodblock', t, 80, 0, 0.45, { pan: 0.4 });
      }
    },

    /* 5e. 第 71–80 層 雷霆天階(0.6.0 新):A 和聲小調,太鼓滾奏 + 弦樂頑固音 + 銅管長音,像暴風雨裡往上爬 */
    storm: {
      name: '雷霆天階', lv: 0.8, fill: 'crash', bpm: 120, root: 57, sc: SCALE.harm, prog: [0, 0, 5, 4, 0, 3, 6, 4],
      mel: mel(['0:4:8 8:6:4 12:7:4', '0:8:6 6:7:2 8:6:8', '0:4:4 4:6:4 8:9:6 14:8:2', '0:7:16',
        '0:4:8 8:6:4 12:7:4', '0:9:6 6:10:2 8:11:8', '0:9:4 4:8:4 8:7:4 12:6:4', '0:7:16']),
      step(t, i, T, P, o) {
        const bar = Math.floor(i / 16), s = i % 16, c = this.prog[bar % 8], loop = Math.floor(bar / 8), sp = T / 4;
        const R = this.root, sc = this.sc, ct = chordTones(c), X = o.intense;
        // 雨:弦樂十六分音符頑固音
        if (s % (X ? 1 : 2) === 0) P('strings', t, deg(R - 12, sc, [ct[0], ct[0] + 7, ct[1], ct[0] + 7][s % 4 === 0 ? 0 : s % 4 === 2 ? 2 : 1]), sp, X ? 0.42 : 0.32, { pan: (s % 4 < 2) ? -0.3 : 0.3 });
        if (s === 0) P('strings', t, deg(R - 24, sc, c), sp * 16, 0.45, { att: 0.5 });
        // 雷:太鼓
        if ([0, 6, 10].includes(s)) P('taiko', t, 0, 0, s === 0 ? 0.9 : 0.55);
        if (X && (s === 4 || s === 12)) P('snare', t, 0, 0, 0.6);
        if (X && s % 2) P('hat', t, 0, 0, 0.4);
        if (loop % 2 === 1 || X) this.mel[bar % 8].forEach(n => { if (n.s === s) P('brass', t, deg(R, sc, n.d), n.l * sp, 0.6); });
        else if (s === 0 && bar % 2 === 0) P('choir', t, deg(R, sc, ct[1]), sp * 16, 0.4);
        if (s === 0 || s === 8) P('bass', t, deg(R - 24, sc, c), sp * 6, 0.65, { wave: 'sawtooth', cut: 380 });
        if (bar % 8 === 7 && s === 0) P('gong', t, R - 24, 0, 0.5);
      }
    },

    /* 5f. 第 81–90 層 星界書庫(0.7.0 新):B 弗里吉亞,音樂盒(像鋼片琴)的神祕琶音 + 低音長音 + 翻書似的沙鈴,安靜又有點懸疑 */
    archive: {
      name: '星界書庫', lv: 1.1, fill: 'x', bpm: 88, root: 59, sc: SCALE.phryg, prog: [0, 1, 0, 6, 5, 1, 3, 4],
      mel: mel(['0:4:6 6:5:2 8:4:8', '0:2:4 4:1:4 8:2:8', '0:4:4 4:7:4 8:6:4 12:5:4', '0:4:16',
        '0:7:6 6:8:2 8:7:8', '0:5:4 4:4:4 8:2:8', '0:1:4 4:2:4 8:4:4 12:1:4', '0:0:16']),
      step(t, i, T, P, o) {
        const bar = Math.floor(i / 16), s = i % 16, c = this.prog[bar % 8], loop = Math.floor(bar / 8), sp = T / 4;
        const R = this.root, sc = this.sc, ct = chordTones(c), X = o.intense;
        if (s === 0) ct.forEach(d => P('pad', t, deg(R - 12, sc, d), sp * 16, 0.6, { cut: X ? 1200 : 700, att: 1 }));
        if (s === 0 && bar % 2 === 0) P('drone', t, deg(R - 24, sc, c), sp * 32, 0.6);
        // 星點:音樂盒三連音般的琶音,高低交錯
        if (s % 2 === 0) P('musicbox', t, deg(R + 12, sc, ct[[0, 1, 2, 1, 2, 0, 1, 2][s / 2]] + (s % 8 === 6 ? 7 : 0)), sp * 2, X ? 0.4 : 0.3, { pan: (s % 4) ? 0.45 : -0.45, send: 0.6 });
        if (loop % 2 === 1 || X) this.mel[bar % 8].forEach(n => { if (n.s === s) P('flute', t, deg(R, sc, n.d), n.l * sp, 0.7, { send: 0.6 }); });
        else if (s === 8 && bar % 2 === 1) P('bell', t, deg(R + 12, sc, ct[2]), 3, 0.4, { pan: -0.3, dec: 3 });
        if (s % 4 === 3) P('shaker', t, 0, 0, X ? 0.45 : 0.25);
        if (X && (s === 0 || s === 8)) P('kick', t, 0, 0, 0.55);
        if (X && (s === 4 || s === 12)) P('snare', t, 0, 0, 0.45);
        if (X && (s === 0 || s === 10)) P('bass', t, deg(R - 24, sc, c), sp * 4, 0.6, { wave: 'triangle', cut: 340 });
      }
    },

    /* 5g. 第 91–100 層 起源聖殿(0.7.0 新):C 大調,合唱長和聲 + 弦樂上行 + 銅管主題 + 定音鼓,最後一區的壯闊感 */
    origin: {
      name: '起源聖殿', lv: 0.75, fill: 'crash', bpm: 96, root: 60, sc: SCALE.major, prog: [0, 5, 3, 4, 0, 5, 1, 4],
      mel: mel(['0:4:8 8:5:4 12:6:4', '0:7:12 12:6:4', '0:5:4 4:4:4 8:3:4 12:4:4', '0:4:16',
        '0:4:8 8:5:4 12:7:4', '0:9:12 12:8:4', '0:7:4 4:6:4 8:5:4 12:6:4', '0:7:16']),
      step(t, i, T, P, o) {
        const bar = Math.floor(i / 16), s = i % 16, c = this.prog[bar % 8], loop = Math.floor(bar / 8), sp = T / 4;
        const R = this.root, sc = this.sc, ct = chordTones(c), X = o.intense;
        if (s === 0) [ct[0], ct[1], ct[2]].forEach(d => P('choir', t, deg(R - 12, sc, d), sp * 16, 0.6));
        // 弦樂上行琶音
        if (s % 2 === 0) P('strings', t, deg(R, sc, ct[(s / 2) % 3] + (s >= 8 ? 7 : 0)), sp * 2, X ? 0.4 : 0.3, { pan: (s % 4) ? 0.3 : -0.3 });
        if (loop % 2 === 1 || X) this.mel[bar % 8].forEach(n => { if (n.s === s) P('brass', t, deg(R, sc, n.d), n.l * sp, 0.6); });
        else if (s === 0 && bar % 2 === 1) P('bell', t, deg(R + 12, sc, ct[0]), 3, 0.45, { pan: 0.3, dec: 3 });
        if (s === 0 || s === 8) P('bass', t, deg(R - 24, sc, c), sp * 7, 0.6, { wave: 'triangle', cut: 360 });
        if (s === 0 || (X && (s === 6 || s === 10))) P('taiko', t, 0, 0, s === 0 ? 0.8 : 0.5);
        if (X && (s === 4 || s === 12)) P('snare', t, 0, 0, 0.5);
        if (bar % 8 === 7 && s === 0) P('gong', t, R - 24, 0, 0.45);
      }
    },

    /* 7. 樹妖 Boss(第 5 層):G 小調,弦樂斷奏 + 銅管 + 太鼓小鼓 */
    treant: {
      name: '深淵樹妖', lv: 0.75, fill: 'crash', bpm: 128, root: 55, sc: SCALE.minor, prog: [0, 5, 2, 6, 0, 3, 4, 4],
      mel: mel(['0:7:6 6:8:2 8:9:4 12:7:4', '0:10:8 8:9:8', '0:9:4 4:10:2 6:11:2 8:12:6 14:11:2', '0:10:8 8:8:8',
        '0:7:4 4:12:4 8:11:2 10:10:2 12:9:4', '0:8:6 6:9:2 8:10:8', '0:11:4 4:10:4 8:9:4 12:8:4', '0:7:8 8:6:8']),
      step(t, i, T, P, o) {
        const bar = Math.floor(i / 16), s = i % 16, c = this.prog[bar % 8], loop = Math.floor(bar / 8), sp = T / 4;
        const R = this.root, sc = this.sc, ct = chordTones(c);
        // 弦樂斷奏:八分音符,和弦內音上下跳
        if (s % 2 === 0) P('strings', t, deg(R - 12, sc, ct[[0, 2, 1, 2][(s / 2) % 4]] + 7), sp * 1.3, 0.75, { att: 0.01 });
        if (s % 2 === 0) P('bass', t, deg(R - 24, sc, c) + (s % 4 ? 12 : 0), sp * 1.6, 0.8, { cut: 600, pluck: true });
        if (s === 0) P('choir', t, deg(R - 12, sc, ct[0]), sp * 16, 0.6);
        this.mel[bar % 8].forEach(n => { if (n.s === s) P(loop % 2 ? 'lead' : 'brass', t, deg(R, sc, n.d), n.l * sp, 0.9); });
        if (s === 0 || s === 6 || s === 8 || s === 10) P('taiko', t, 0, 0, s === 0 ? 1 : 0.7);
        if (s === 4 || s === 12) P('snare', t, 0, 0, 0.8);
        if (s % 2 === 1) P('hat', t, 0, 0, 0.55);
        if (bar % 8 === 7 && s >= 8) P('snare', t, 0, 0, 0.3 + (s - 8) * 0.08);
      }
    },

    /* 8. 守門者(第 10 層):升 F 小調,兩段式。第二段更快、雙倍鼓、十六分琶音 */
    warden: {
      name: '混沌守門者', lv: 0.75, fill: 'crash', bpm: 118, root: 54, sc: SCALE.harm, prog: [0, 0, 5, 4, 3, 3, 4, 4],
      mel: mel(['0:7:4 4:8:4 8:7:4 12:6:4', '0:7:16', '0:9:4 4:8:4 8:7:4 12:5:4', '0:6:16',
        '0:5:4 4:7:4 8:8:4 12:9:4', '0:10:8 8:9:8', '0:8:4 4:7:4 8:6:4 12:5:4', '0:6:8 8:4:8']),
      step(t, i, T, P, o) {
        const bar = Math.floor(i / 16), s = i % 16, c = this.prog[bar % 8], sp = T / 4;
        const R = this.root, sc = this.sc, ct = chordTones(c), ph2 = o.phase === 2;
        if (s === 0) { P('choir', t, deg(R - 12, sc, ct[0]), sp * 16, 0.7); P('choir', t, deg(R - 12, sc, ct[2]), sp * 16, 0.55); }
        if (s === 0 && bar % 4 === 0) P('gong', t, R - 24, 0, ph2 ? 1 : 0.7);
        this.mel[bar % 8].forEach(n => { if (n.s === s) { P('brass', t, deg(R, sc, n.d), n.l * sp, 0.9); if (ph2) P('lead', t, deg(R + 12, sc, n.d), n.l * sp, 0.55); } });
        if (ph2) {
          P('pluck', t, deg(R, sc, ct[s % 3] + (s % 6 >= 3 ? 7 : 0)), sp, 0.35, { pan: s % 2 ? 0.5 : -0.5 });
          if (s % 2 === 0) P('bass', t, deg(R - 24, sc, c) + (s % 4 ? 12 : 0), sp * 1.5, 0.85, { wave: 'sawtooth', cut: 800, pluck: true });
          if (s % 4 === 0) P('kick', t, 0, 0, 0.9);
          if (s === 4 || s === 12) P('snare', t, 0, 0, 0.9);
          if (s === 2 || s === 10) P('taiko', t, 0, 0, 0.7);
          P('hat', t, 0, 0, s % 2 ? 0.4 : 0.7);
          if (bar % 4 === 3 && s >= 8) P('tom', t, 55 - (s - 8) * 2, 0, 0.7);
        } else {
          if (s % 4 === 0) P('bass', t, deg(R - 24, sc, c), sp * 3.5, 0.8, { cut: 500 });
          if (s === 0 || s === 10) P('taiko', t, 0, 0, s ? 0.6 : 1);
          if (s === 8) P('snare', t, 0, 0, 0.6);
          if (s % 4 === 2) P('hat', t, 0, 0, 0.5);
          if (s % 4 === 0) P('strings', t, deg(R - 12, sc, ct[(s / 4) % 3] + 7), sp * 1.2, 0.55, { att: 0.01 });
        }
      }
    },

    /* 9. 商店和挑遺物:F 大調,音樂盒 + 撥弦 + 暖和聲墊,不打鼓 */
    shop: {
      name: '商店', lv: 1.4, bpm: 84, root: 65, sc: SCALE.major, prog: [0, 3, 1, 4, 0, 5, 3, 4],
      mel: mel(['0:4:4 4:2:2 6:4:2 8:7:8', '0:5:4 4:4:2 6:3:2 8:2:8', '0:1:4 4:2:2 6:3:2 8:5:4 12:4:4', '0:2:12',
        '0:4:4 4:7:2 6:9:2 8:8:4 12:7:4', '0:5:4 4:7:4 8:5:8', '0:3:2 2:4:2 4:5:4 8:6:4 12:8:4', '0:7:12']),
      step(t, i, T, P) {
        const bar = Math.floor(i / 16), s = i % 16, c = this.prog[bar % 8], sp = T / 4;
        const R = this.root, sc = this.sc, ct = chordTones(c);
        this.mel[bar % 8].forEach(n => { if (n.s === s) P('musicbox', t, deg(R + 12, sc, n.d), n.l * sp, 0.85, { pan: 0.15 }); });
        if (s % 2 === 0) P('pluck', t, deg(R - 12, sc, ct[[0, 1, 2, 1][(s / 2) % 4]] + (s >= 8 ? 7 : 0)), sp * 3, 0.35, { pan: -0.3 });
        if (s === 0) ct.forEach(d => P('pad', t, deg(R - 12, sc, d), sp * 16, 0.55, { cut: 700, wave: 'triangle', att: 0.8 }));
        if (s === 0 || s === 8) P('bass', t, deg(R - 24, sc, s ? ct[2] : c), sp * 7, 0.55, { wave: 'triangle', cut: 300 });
      }
    },

    /* 10. 小 Boss 霧影騎士(0.4.0 新):D 和聲小調,低音「噠—噠噠」像馬蹄的三連,銅管英雄旋律、弦樂重音 */
    knight: {
      name: '霧影騎士', lv: 0.62, fill: 'full', bpm: 136, root: 62, sc: SCALE.harm, prog: [0, 0, 5, 6, 3, 3, 4, 4],
      mel: mel(['0:7:6 6:8:2 8:9:4 12:7:4', '0:11:8 8:10:4 12:9:4', '0:9:6 6:10:2 8:11:4 12:12:4', '0:13:12 12:11:4',
        '0:14:6 6:13:2 8:12:4 12:11:4', '0:10:8 8:9:4 12:8:4', '0:9:4 4:11:4 8:10:4 12:8:4', '0:7:12']),
      step(t, i, T, P) {
        const bar = Math.floor(i / 16), s = i % 16, c = this.prog[bar % 8], loop = Math.floor(bar / 8), sp = T / 4;
        const R = this.root, sc = this.sc, ct = chordTones(c);
        // 馬蹄:每拍「噠 · 噠噠」
        if (s % 4 !== 1) P('bass', t, deg(R - 24, sc, c) + (s % 8 === 6 ? 12 : 0), sp * 0.9, s % 4 ? 0.6 : 0.85, { wave: 'sawtooth', cut: 900, pluck: true });
        if (s === 0 || s === 6 || s === 10) ct.forEach((d, k) => P('strings', t, deg(R - 12, sc, d + (k === 0 ? 7 : 0)), sp * 1.4, 0.7, { att: 0.01 }));
        if (s === 0 && bar % 2 === 0) P('choir', t, deg(R - 12, sc, ct[0]), sp * 32, 0.55);
        this.mel[bar % 8].forEach(n => { if (n.s === s) { P('brass', t, deg(R, sc, n.d), n.l * sp, 0.9); if (loop % 2) P('lead', t, deg(R + 12, sc, n.d), n.l * sp, 0.4); } });
        if (s === 0 && bar % 4 === 0) P('bell', t, deg(R + 12, sc, ct[0]), 2, 0.45, { pan: 0.3 });
        if (s === 0 || s === 8 || s === 10) P('kick', t, 0, 0, s ? 0.75 : 0.95);
        if (s === 4 || s === 12) { P('snare', t, 0, 0, 0.8); if (loop % 2) P('clap', t, 0, 0, 0.5); }
        if (s % 2 === 0) P('hat', t, 0, 0, s % 4 ? 0.45 : 0.7);
        if (s === 0 && bar % 2 === 0) P('taiko', t, 0, 0, 0.8);
      }
    },

    /* 11. 營火、事件(0.4.0 新):A 大調,吉他撥弦分解和弦 + 長笛 + 火堆劈啪聲,讓人喘口氣 */
    camp: {
      name: '營火', lv: 2.6, bpm: 76, root: 57, sc: SCALE.major, prog: [0, 3, 4, 0, 5, 3, 4, 4],
      mel: mel(['0:4:4 4:5:2 6:4:2 8:2:8', '0:3:4 4:4:2 6:5:2 8:7:8', '0:6:4 4:5:4 8:4:4 12:2:4', '0:4:16',
        '0:7:4 4:9:2 6:7:2 8:5:8', '0:3:4 4:5:4 8:4:8', '0:2:4 4:4:4 8:1:4 12:2:4', '0:0:16']),
      step(t, i, T, P) {
        const bar = Math.floor(i / 16), s = i % 16, c = this.prog[bar % 8], loop = Math.floor(bar / 8), sp = T / 4;
        const R = this.root, sc = this.sc, ct = chordTones(c);
        // 吉他:低音拇指在 0、8,其他手指輪流撥和弦內音
        if (s === 0 || s === 8) P('pluck', t, deg(R - 12, sc, s ? ct[2] - 7 : c), sp * 6, 0.6, { pan: -0.2 });
        if (s % 2 === 0 && s !== 0 && s !== 8) P('pluck', t, deg(R, sc, ct[[0, 1, 2, 1, 2, 1, 0, 2][(s / 2) | 0]] + (s >= 10 ? 7 : 0)), sp * 3, 0.4, { pan: 0.25 });
        if (loop % 2 === 1) this.mel[bar % 8].forEach(n => { if (n.s === s) P('flute', t, deg(R + 12, sc, n.d), n.l * sp, 0.75); });
        else if (s === 0 && bar % 2 === 1) P('bell', t, deg(R + 12, sc, ct[2]), 1.5, 0.35, { pan: 0.4 });
        if (s === 0) ct.forEach(d => P('pad', t, deg(R - 12, sc, d), sp * 16, 0.4, { cut: 800, wave: 'triangle', att: 0.9 }));
        if (s === 0) P('crackle', t, 0, sp * 16, 0.9);
        if (s % 4 === 2) P('shaker', t, 0, 0, 0.45);
      }
    }
  };

  /* ---------- 播放器(提前排程) ----------
     0.4.0:每首曲子分成三層(打擊、低音、其他),戰鬥強度 setIntensity() 只調打擊和低音的音量,
     不換曲、不斷拍;力度和時間每個音隨機差一點點,聽起來像人在彈。 */
  const PERC = { kick: 1, snare: 1, hat: 1, shaker: 1, tom: 1, taiko: 1, woodblock: 1, thump: 1, clap: 1, crash: 1, riser: 1 };
  const LAYER_K = x => ({ perc: 0.12 + 0.88 * x, bass: 0.6 + 0.4 * x });
  function playNote(bus, job) {
    return (ins, t, m, d, v, o) => {
      try {
        let b = bus;
        if (job) {
          if (PERC[ins]) { if (job.L.k.perc < 0.2 && lowQ()) return; b = job.L.perc; }
          else if (ins === 'bass' || ins === 'sub') b = job.L.bass;
          else t += (R() - 0.5) * 0.006;
          v *= 0.94 + R() * 0.12;
        }
        INS[ins](t, m, d, v, b, o);
      } catch (e) { }
    };
  }

  function startTrack(id, opt) {
    const c = ctx(); if (!c) return;
    const tr = TRACKS[id]; if (!tr) return;
    const o = Object.assign({ intense: false, phase: 1 }, opt || {});
    const g = gain(0); g.connect(A.musicBus);
    g.gain.setValueAtTime(0.0001, c.currentTime); g.gain.exponentialRampToValueAtTime(tr.lv || 1, c.currentTime + 1.2);
    const k = LAYER_K(A.intensity);
    const L = { perc: gain(k.perc), bass: gain(k.bass), k };
    L.perc.connect(g); L.bass.connect(g);
    const job = { id, tr, o, g, L, i: 0, next: c.currentTime + 0.12 };
    job.P = playNote(g, job);
    A.cur = job;
    if (!A.timer) A.timer = setInterval(tick, 25);
    tick();
  }
  function bpmOf(job) {
    // depth:這個地貌的第幾層(0~1),越深快一點(最多 6%)
    const b = job.tr.bpm * (job.o.intense ? 1.12 : 1) * (job.o.phase === 2 ? 1.2 : 1) * (1 + 0.06 * Math.max(0, Math.min(1, job.o.depth || 0)));
    return b;
  }
  /* 每八小節的過門:最後兩拍往上掃 + 小鼓滾奏,下一段第一拍銅鈸 */
  function fill(job, t, i, T) {
    const f = job.tr.fill; if (!f) return;
    const go = f === 'x' ? job.o.intense : true;
    const bar = Math.floor(i / 16), s = i % 16, P = job.P;
    if (s === 0 && bar % 8 === 0 && bar > 0 && (go || f === 'crash')) P('crash', t, 0, 0, 0.9);
    if (!go || f === 'crash' || bar % 8 !== 7) return;
    if (s === 8 && !lowQ()) P('riser', t, 0, T * 2, 0.9);
    if (s >= 12) P('snare', t, 0, 0, 0.35 + (s - 12) * 0.12);
  }
  function tick() {
    if (A.ctx) gc(A.ctx.currentTime);
    const j = A.cur; if (!j || !A.ctx) return;
    const ahead = A.ctx.currentTime + 0.18;
    // 分頁在背景時計時器會變慢:落後太多就跳過,不要一次補一大串音
    if (j.next < A.ctx.currentTime - 0.3) j.next = A.ctx.currentTime + 0.05;
    while (j.next < ahead) {
      const T = 60 / bpmOf(j);           // 一拍的秒數
      fill(j, j.next, j.i, T);
      j.tr.step(j.next, j.i, T, j.P, j.o);
      j.i++; j.next += T / 4;
    }
  }
  function fadeOut(job, sec) {
    if (!job || !A.ctx) return;
    const t = A.ctx.currentTime, p = job.g.gain;
    p.cancelScheduledValues(t); p.setValueAtTime(Math.max(p.value, 0.0001), t); p.exponentialRampToValueAtTime(0.0001, t + sec);
    setTimeout(() => { try { job.g.disconnect(); } catch (e) { } }, (sec + 6) * 1000);
  }

  /* ============ 短樂句 ============ */
  const STINGS = {
    // 清完一波:輕快往上的木琴 + 鈴
    waveClear(t, P) {
      [72, 76, 79, 84].forEach((m, k) => P('marimba', t + k * 0.07, m, 0.3, 0.9));
      P('bell', t + 0.3, 88, 1, 0.5);
    },
    // 通關:銅管和弦號角 + 鼓 + 往上琶音
    floorClear(t, P) {
      const ch = [60, 64, 67, 72];
      [[0, 0.12], [0.18, 0.12], [0.36, 0.9]].forEach(([d, l], k) => ch.forEach(m => P('brass', t + d, m + (k === 2 ? 5 : 0), l + 0.1, 0.8)));
      ch.concat([76, 79, 84]).forEach((m, k) => P('marimba', t + 0.36 + k * 0.05, m + 5, 0.4, 0.7));
      P('taiko', t, 0, 0, 0.8); P('snare', t + 0.18, 0, 0, 0.6); P('taiko', t + 0.36, 0, 0, 1);
      P('bell', t + 0.7, 89, 2, 0.6); P('hat', t + 0.36, 0, 0, 0.8, { open: true });
    },
    // 失敗:慢慢往下的小調,弦樂 + 鑼
    defeat(t, P) {
      [[67, 0], [65, 0.45], [63, 0.9], [62, 1.35]].forEach(([m, d]) => { P('strings', t + d, m, 0.6, 0.8); P('strings', t + d, m - 7, 0.6, 0.5); });
      P('choir', t + 1.35, 50, 2.6, 0.7); P('gong', t + 1.35, 38, 0, 0.6);
    },
    // 破紀錄:閃亮的往上音階 + 鈴 + 號角
    record(t, P) {
      [72, 74, 76, 77, 79, 81, 83, 84, 86, 88].forEach((m, k) => P('musicbox', t + k * 0.045, m, 0.3, 0.8, { pan: (k % 2 ? 0.4 : -0.4) }));
      [72, 76, 79, 84].forEach(m => P('brass', t + 0.5, m, 0.9, 0.7));
      [84, 88, 91, 96].forEach((m, k) => P('bell', t + 0.5 + k * 0.12, m, 1, 0.5));
      P('taiko', t + 0.5, 0, 0, 0.8); P('hat', t + 0.5, 0, 0, 1, { open: true });
    }
  };

  /* ============ 音效 ============
     每個音效 (t, o) → 直接接到 sfxBus。o.level 之類的參數讓同一個音效有高低變化 */
  const S = {};
  const sb = () => A._out || A.sfxBus;
  // 一個滑音
  function tn(t, fr, dur, o) {
    o = o || {};
    const pf = A._pf, list = (Array.isArray(fr) ? fr : [fr]).map(f => f * pf);
    const s = osc(o.type || 'sine', list[0], t, t + dur);
    list.slice(1).forEach((f, i) => s.frequency.exponentialRampToValueAtTime(f, t + dur * (o.curve ? Math.pow((i + 1) / (list.length - 1), o.curve) : (i + 1) / (list.length - 1))));
    const g = gain(0); env(g, t, o.a || 0.005, o.vol == null ? 0.2 : o.vol, dur, 0.0001);
    let node = s;
    if (o.lp) { const f = filt('lowpass', o.lp, o.q || 1); node.connect(f); node = f; }
    if (o.hp) { const f = filt('highpass', o.hp, o.q || 1); node.connect(f); node = f; }
    if (o.dist && !lowQ()) { const w = shaper(); node.connect(w); node = w; }
    node.connect(g);
    if (o.pan && !lowQ()) { const p = pan(o.pan); g.connect(p); out(p, sb(), o.send || 0); } else out(g, sb(), o.send || 0);
    return s;
  }
  // 一陣噪音
  function nz(t, dur, o) {
    o = o || {};
    const pf = A._pf, n = noise(t, t + dur), f = filt(o.f || 'bandpass', Math.min(18000, (o.f0 || 1000) * pf), o.q == null ? 1 : o.q), g = gain(0);
    if (o.f1) f.frequency.exponentialRampToValueAtTime(Math.min(18000, o.f1 * pf), t + dur);
    env(g, t, o.a || 0.003, o.vol == null ? 0.2 : o.vol, dur, 0.0001);
    n.connect(f).connect(g);
    if (o.pan && !lowQ()) { const p = pan(o.pan); g.connect(p); out(p, sb(), o.send || 0); } else out(g, sb(), o.send || 0);
  }
  const I = (name, t, m, d, v, o) => { try { INS[name](t, m + (A._pf !== 1 ? 12 * Math.log2(A._pf) : 0), d, v, sb(), o); } catch (e) { } };

  /* ===== 打擊感零件(0.4.0) =====
     商業遊戲的「打到」通常疊四層:起音(很短的喀)、身體(往下掉的音)、質感(碎、脆)、尾巴(空間)。
     hitKit 照這個疊,w 是重量 0.5~2,el 是屬性的「甜味」 */
  function hitKit(t, w, o) {
    o = o || {}; w = w || 1;
    const p = o.pan || 0;
    nz(t, 0.012, { f: 'highpass', f0: 3500, vol: 0.32 * Math.min(1.3, w), pan: p });                       // 起音
    tn(t, [240 * (o.pitch || 1) / Math.sqrt(w), 70], 0.06 + 0.05 * w, { vol: 0.32 * Math.min(1.4, w), pan: p, dist: w > 1.2 }); // 身體
    if (!lowQ()) tn(t, [520 * (o.pitch || 1), 200], 0.05, { type: 'triangle', vol: 0.07 * w, pan: p }); // 身體的泛音(小喇叭)
    nz(t + 0.004, 0.05 + 0.03 * w, { f0: 1300 + R() * 600, q: 1.4, vol: 0.17 * Math.min(1.3, w), pan: p });   // 質感
    if (w >= 1.2) tn(t, [110, 38], 0.18 * w, { vol: 0.22 * w, dist: true });                       // 重擊多一下低的
    if (quality() === 'high') nz(t + 0.02, 0.1 + 0.08 * w, { f: 'lowpass', f0: 900, f1: 200, vol: 0.05 * w, pan: p, send: 0.18 }); // 尾巴
  }
  // 往下掉的「碰」(爆炸、落地),小喇叭用失真的泛音補
  function thud(t, w, o) {
    o = o || {}; w = w || 1;
    tn(t, [150 * (o.pitch || 1), 34], 0.35 * w, { vol: 0.38 * Math.min(1.3, w), dist: true });
    nz(t, 0.5 * w, { f: 'lowpass', f0: 2200, f1: 70, vol: 0.32 * Math.min(1.3, w), send: 0.15 });
    nz(t, 0.015, { f: 'highpass', f0: 2500, vol: 0.28 });
  }

  Object.assign(S, {
    /* ---- 介面 ---- */
    // 0.4.0:按鈕改成兩層(軟的「啵」+ 很短的亮點),比較像手機遊戲的按鍵,不刺耳
    click: t => { tn(t, [900, 620], 0.035, { vol: 0.1, type: 'sine' }); tn(t + 0.004, [2600, 2200], 0.018, { vol: 0.04, type: 'triangle' }); },
    // 不行:兩聲往下、悶悶的,前緣清楚
    denied: t => { tn(t, [300, 240], 0.07, { type: 'square', vol: 0.06, lp: 1100 }); tn(t + 0.09, [240, 170], 0.1, { type: 'square', vol: 0.06, lp: 1000 }); nz(t, 0.02, { f0: 1800, q: 2, vol: 0.08 }); },
    coin: t => { tn(t, 1568, 0.06, { type: 'square', vol: 0.045, lp: 5000 }); tn(t + 0.055, 2093, 0.2, { type: 'square', vol: 0.045, lp: 5000 }); I('bell', t + 0.055, 100, 0.5, 0.22); nz(t, 0.03, { f: 'highpass', f0: 6000, vol: 0.05 }); },
    uiOpen: t => { nz(t, 0.16, { f0: 900, f1: 3500, q: 1.2, vol: 0.08, a: 0.05 }); I('bell', t + 0.06, 88, 0.5, 0.25, { dec: 0.5 }); tn(t + 0.06, [700, 1050], 0.08, { vol: 0.06, type: 'triangle' }); },
    uiClose: t => { nz(t, 0.12, { f0: 3000, f1: 800, q: 1.2, vol: 0.07 }); tn(t, [900, 600], 0.07, { vol: 0.05, type: 'triangle' }); },
    uiTab: t => { tn(t, [1200, 1350], 0.03, { vol: 0.07, type: 'triangle' }); tn(t + 0.035, [1600], 0.03, { vol: 0.05, type: 'triangle' }); },
    cardSelect: t => { nz(t, 0.05, { f0: 4000, f1: 2500, q: 1, vol: 0.1 }); tn(t + 0.01, [660, 990], 0.06, { vol: 0.07, type: 'triangle' }); },
    buy: t => { [0, 0.05, 0.1].forEach((d, k) => tn(t + d, [1800 + k * 300], 0.06, { type: 'triangle', vol: 0.09 })); nz(t + 0.14, 0.12, { f0: 5000, q: 2, vol: 0.12 }); I('bell', t + 0.16, 91, 0.8, 0.5); },

    /* ---- 移動 ---- */
    // 衝刺:往上掃的風聲左右掠過 + 衣服一甩
    dash: t => { nz(t, 0.2, { f0: 500, f1: 3200, q: 1.1, vol: 0.2, pan: -0.4, a: 0.04 }); nz(t + 0.05, 0.18, { f0: 1500, f1: 900, q: 1.3, vol: 0.14, pan: 0.4 }); nz(t, 0.05, { f0: 2500, q: 3, vol: 0.08 }); tn(t, [300, 900], 0.13, { vol: 0.04, type: 'sine' }); },
    pickup: t => { tn(t, [880, 1320], 0.08, { type: 'triangle', vol: 0.12 }); tn(t + 0.07, [1320, 1760], 0.12, { type: 'triangle', vol: 0.1 }); },

    /* ---- 出牌和連段 ---- */
    cardPlay: t => { nz(t, 0.12, { f0: 2500, f1: 800, q: 0.8, vol: 0.16 }); tn(t, [500, 750], 0.1, { type: 'triangle', vol: 0.08 }); },
    comboUp: (t, o) => { const lv = Math.min(8, (o && o.level) || 1); const m = [72, 74, 76, 79, 81, 84, 86, 88][lv - 1]; I('marimba', t, m, 0.3, 0.9); I('bell', t, m + 12, 0.4, 0.25); },
    comboBreak: t => { tn(t, [600, 200], 0.28, { type: 'sawtooth', vol: 0.06, lp: 1200 }); nz(t, 0.15, { f0: 1500, q: 2, vol: 0.06 }); },
    comboFire: t => { [60, 64, 67, 72, 76].forEach((m, k) => I('pluck', t + k * 0.03, m + 12, 0.4, 0.8)); tn(t, [200, 1600], 0.3, { type: 'sawtooth', vol: 0.06, lp: 3000 }); I('taiko', t + 0.15, 0, 0, 0.7); I('bell', t + 0.15, 96, 1, 0.5); },

    /* ---- 煉金:冒泡的毒、引爆 ---- */
    alcBubble: t => { for (let k = 0; k < 4; k++) { const f = 300 + Math.random() * 500; tn(t + k * 0.05 + Math.random() * 0.02, [f, f * 2.2], 0.06, { vol: 0.09, type: 'sine' }); } },
    alcBurst: (t, o) => { const big = o && o.big; nz(t, big ? 0.7 : 0.4, { f: 'lowpass', f0: 3000, f1: 120, vol: big ? 0.45 : 0.3 }); tn(t, [140, 40], big ? 0.6 : 0.35, { vol: 0.35 }); for (let k = 0; k < (big ? 8 : 4); k++) tn(t + 0.05 + k * 0.04, [400 + Math.random() * 600, 1400], 0.06, { vol: 0.05 }); if (big) I('gong', t + 0.05, 47, 0, 0.4); },

    /* ---- 塔羅:翻牌、每段叮、爆擊 ---- */
    tarotFlip: t => { nz(t, 0.05, { f0: 3500, q: 1, vol: 0.18 }); nz(t + 0.06, 0.05, { f0: 4500, q: 1, vol: 0.14 }); I('bell', t + 0.05, 91, 0.6, 0.25); },
    tarotHit: (t, o) => { const n = (o && o.n) || 0; I('bell', t, 84 + [0, 2, 4, 7, 9, 12, 14, 16][n % 8], 0.4, 0.5, { dec: 0.5 }); },
    tarotCrit: t => { [88, 91, 95, 100].forEach((m, k) => I('bell', t + k * 0.03, m, 0.4, 0.45, { dec: 0.8 })); nz(t, 0.25, { f0: 7000, q: 3, vol: 0.1 }); },

    /* ---- 干支:鑼、木魚,順序升降 ---- */
    gzGong: t => { I('gong', t, 50, 0, 0.7, { dec: 2.5 }); },
    gzWood: t => { I('woodblock', t, 76, 0, 1); I('woodblock', t + 0.09, 81, 0, 0.7); },
    gzOrder: (t, o) => { const lv = Math.min(5, (o && o.level) || 1); const m = [67, 69, 72, 74, 76][lv - 1]; I('woodblock', t, m + 12, 0, 1); I('pluck', t, m, 0.5, 0.8); if (lv === 5) I('gong', t + 0.05, 55, 0, 0.6, { dec: 2 }); },
    gzBreak: t => { [79, 74, 69, 62].forEach((m, k) => I('woodblock', t + k * 0.06, m, 0, 0.7)); },

    /* ---- 盧恩:刻石、擊破、超擊破 ---- */
    runeCarve: t => { nz(t, 0.18, { f0: 2200, f1: 1200, q: 6, vol: 0.18 }); tn(t, [180, 160], 0.15, { type: 'triangle', vol: 0.12 }); I('bell', t + 0.05, 69, 0.6, 0.25); },
    runeBreak: t => { nz(t, 0.35, { f: 'highpass', f0: 1500, vol: 0.3 }); for (let k = 0; k < 6; k++) tn(t + Math.random() * 0.15, [2000 + Math.random() * 2500], 0.05, { type: 'triangle', vol: 0.07 }); tn(t, [120, 50], 0.3, { vol: 0.3 }); },
    runeSuper: t => { S.runeBreak(t); nz(t + 0.05, 0.8, { f: 'lowpass', f0: 2500, f1: 80, vol: 0.4 }); I('taiko', t, 0, 0, 1); I('gong', t + 0.08, 43, 0, 0.6, { dec: 2 }); for (let k = 0; k < 10; k++) tn(t + 0.1 + Math.random() * 0.4, [1500 + Math.random() * 3000], 0.06, { type: 'triangle', vol: 0.05 }); },

    /* ---- 易經:陰低、陽高、成卦和弦 ---- */
    icYin: t => { I('bell', t, 57, 0.8, 0.6, { dec: 1.2 }); tn(t, 110, 0.4, { vol: 0.12 }); },
    icYang: t => { I('bell', t, 81, 0.8, 0.6, { dec: 1.2 }); tn(t, 880, 0.25, { vol: 0.06, type: 'triangle' }); },
    icHexagram: (t, o) => { const n = Math.max(1, Math.min(6, (o && o.n) || 6)); [57, 62, 65, 69, 74, 81].slice(0, n).forEach((m, k) => I('bell', t + k * 0.06, m, 1.5, 0.55)); [45, 52, 57].forEach(m => I('pad', t, m, 1.6, 1.2, { att: 0.05, cut: 1500 })); I('gong', t + 0.3, 45, 0, 0.4); },

    /* ---- 占星:星光、過熱、追加攻擊 ---- */
    astroStar: t => { [96, 100, 103].forEach((m, k) => I('musicbox', t + k * 0.04, m, 0.3, 0.5, { pan: k - 1 })); nz(t, 0.3, { f0: 8000, q: 4, vol: 0.06 }); },
    astroHeat: (t, o) => { const h = Math.max(0.1, Math.min(1, (o && o.heat) || 0.5)); nz(t, 0.4, { f0: 1500 + h * 4000, f1: 2500 + h * 6000, q: 3, vol: 0.06 + h * 0.12, a: 0.1 }); tn(t, [200 + h * 300, 260 + h * 500], 0.4, { type: 'sawtooth', vol: 0.03 + h * 0.04, lp: 1500, a: 0.1 }); },
    astroFollow: t => { tn(t, [2400, 600], 0.18, { type: 'sine', vol: 0.12 }); I('bell', t + 0.03, 93, 0.5, 0.35, { dec: 0.6 }); nz(t, 0.15, { f0: 5000, f1: 1500, q: 2, vol: 0.1 }); },

    /* ---- 命中 ---- */
    // 0.4.0:命中都改成四層疊起來(起音、身體、質感、尾巴),每次音高隨機差一點
    hit: (t, o) => { hitKit(t, 1, o); },
    hitHeavy: (t, o) => { hitKit(t, 1.6, o); nz(t + 0.03, 0.25, { f: 'lowpass', f0: 1500, f1: 150, vol: 0.12, send: 0.2 }); },
    // 爆擊:重一點的命中 + 金屬「鏘」+ 一道很短的亮光聲(跟特效的停頓一起)
    crit: (t, o) => { hitKit(t, 1.35, o); [1, 2.76, 5.4].forEach((r, k) => tn(t + 0.006, 1450 * r, 0.32 - k * 0.08, { type: 'sine', vol: 0.05 - k * 0.012, send: 0.25 })); nz(t, 0.09, { f: 'highpass', f0: 6000, vol: 0.12 }); },
    // 打到弱點:命中 + 往上兩個亮音(好消息的聲音)
    weak: (t, o) => { hitKit(t, 1.1, o); tn(t + 0.02, [1200, 1800], 0.09, { type: 'triangle', vol: 0.08 }); tn(t + 0.08, [1800, 2000], 0.12, { type: 'triangle', vol: 0.07 }); },
    // 被抗性擋住:悶、短、有一點金屬「噹」(像打在盾上)
    resisted: t => { nz(t, 0.06, { f: 'lowpass', f0: 600, vol: 0.22 }); tn(t, [170, 120], 0.07, { vol: 0.14, type: 'triangle' }); [1, 2.4].forEach((r, k) => tn(t, 700 * r, 0.14 - k * 0.04, { type: 'triangle', vol: 0.03, lp: 2500 })); },
    // 敵人韌性條被打破:玻璃碎 + 低的「碰」,很明顯
    toughBreak: t => { thud(t, 0.9); nz(t, 0.3, { f: 'highpass', f0: 3000, vol: 0.3 }); for (let k = 0; k < 9; k++) tn(t + R() * 0.2, [2500 + R() * 4000], 0.05, { type: 'triangle', vol: 0.05, pan: R() * 2 - 1 }); I('bell', t + 0.02, 96, 0.6, 0.3, { dec: 0.6 }); },

    /* ---- 玩家 ---- */
    // 受傷:前緣很尖(一定聽得到)+ 低的「咚」+ 悶悶往下的方波,短,不要蓋住下一聲
    hurt: t => { nz(t, 0.015, { f: 'highpass', f0: 2500, vol: 0.3 }); tn(t, [180, 60], 0.12, { vol: 0.3, dist: true }); tn(t, [440, 170], 0.18, { type: 'square', vol: 0.07, lp: 1500 }); nz(t, 0.1, { f0: 900, q: 1.2, vol: 0.14 }); },
    heartbeat: t => { I('thump', t, 0, 0, 1); I('thump', t + 0.22, 0, 0, 0.7); },
    heal: t => { [72, 76, 79, 84].forEach((m, k) => I('bell', t + k * 0.07, m, 1, 0.35, { dec: 1 })); nz(t, 0.6, { f0: 6000, q: 3, vol: 0.05, a: 0.2 }); },
    shield: t => { tn(t, [300, 600], 0.35, { type: 'sawtooth', vol: 0.06, lp: 1600, send: 0.3 }); I('bell', t + 0.1, 79, 1, 0.4, { dec: 1 }); nz(t, 0.35, { f0: 3000, f1: 6000, q: 5, vol: 0.06 }); },
    playerDown: t => { tn(t, [500, 70], 1.2, { type: 'sawtooth', vol: 0.08, lp: 900, curve: 0.6 }); I('strings', t + 0.1, 55, 1.2, 0.6); I('strings', t + 0.1, 58, 1.2, 0.5); I('gong', t + 0.3, 38, 0, 0.5, { dec: 3 }); },

    /* ---- 敵人 ---- */
    // 敵人出現:從地裡冒上來(低 → 高)+ 一點煙
    spawn: t => { tn(t, [160, 420], 0.28, { type: 'sine', vol: 0.11, send: 0.3 }); nz(t, 0.3, { f0: 300, f1: 1500, q: 2.5, vol: 0.09, a: 0.1 }); nz(t + 0.2, 0.15, { f: 'lowpass', f0: 800, vol: 0.05 }); },
    // 預警都放在 1.5~3 kHz、前緣很尖:跟命中、音樂不同頻段,打得很亂也聽得出來
    warnShot: t => { tn(t, [1760, 1980], 0.09, { type: 'sine', vol: 0.09 }); tn(t + 0.11, [1980, 2350], 0.12, { type: 'sine', vol: 0.08 }); nz(t, 0.25, { f0: 2500, f1: 4000, q: 8, vol: 0.04, a: 0.15 }); },
    warnCast: t => { tn(t, [300, 640], 0.45, { type: 'sawtooth', vol: 0.05, lp: 1500, a: 0.2, send: 0.3 }); tn(t, 1760, 0.06, { vol: 0.07 }); I('bell', t + 0.3, 79, 0.5, 0.25); },
    fuse: t => { nz(t, 0.6, { f: 'highpass', f0: 4500, vol: 0.07 }); for (let k = 0, tt = 0; k < 7; k++) { tn(t + tt, [1700 + k * 150], 0.035, { type: 'square', vol: 0.05, lp: 4500 }); tt += Math.max(0.045, 0.14 - k * 0.018); } },
    // 敵人倒下:「啵」+ 散掉的亮粉 + 一點碎屑(各種怪自己的版本在 sound-kit-foes.js)
    enemyDie: (t, o) => { hitKit(t, 0.8, o); nz(t + 0.03, 0.25, { f0: 900, f1: 3500, q: 1, vol: 0.12 }); tn(t + 0.05, [900, 1900], 0.14, { type: 'sine', vol: 0.05, send: 0.3 }); },
    elite: t => { I('brass', t, 50, 0.5, 0.8); I('brass', t, 57, 0.5, 0.6); I('taiko', t, 0, 0, 0.8); tn(t + 0.2, [400, 800, 400], 0.5, { type: 'sawtooth', vol: 0.04, lp: 1200 }); },

    /* ---- Boss ---- */
    bossIntro: t => { I('gong', t, 36, 0, 1, { dec: 4 }); I('taiko', t, 0, 0, 1); I('taiko', t + 0.4, 0, 0, 0.9); [43, 50, 55].forEach(m => I('brass', t + 0.4, m, 1.4, 0.8)); I('choir', t + 0.4, 55, 2.5, 0.8); tn(t, [60, 40], 2, { vol: 0.2 }); },
    bossCharge: t => { tn(t, [80, 320], 1, { type: 'sawtooth', vol: 0.07, lp: 900, a: 0.6, curve: 1.6 }); nz(t, 1, { f0: 300, f1: 2500, q: 2, vol: 0.12, a: 0.7 }); },
    bossPhase: t => { nz(t, 1.2, { f: 'lowpass', f0: 4000, f1: 80, vol: 0.4 }); I('gong', t, 34, 0, 1, { dec: 4 }); [42, 49, 54, 58].forEach(m => I('choir', t + 0.1, m, 2, 0.6)); tn(t, [200, 40], 1, { vol: 0.25 }); },
    bossDown: t => { nz(t, 1.6, { f: 'lowpass', f0: 3000, f1: 60, vol: 0.5 }); tn(t, [150, 30], 1.5, { vol: 0.35 }); I('gong', t + 0.2, 36, 0, 0.8, { dec: 4 }); [60, 64, 67, 72].forEach((m, k) => I('bell', t + 0.9 + k * 0.1, m + 12, 1.5, 0.5)); },

    /* ---- 遺物和波次 ---- */
    relicAppear: t => { nz(t, 0.8, { f0: 3000, f1: 8000, q: 4, vol: 0.06, a: 0.3 }); [79, 83, 86, 91].forEach((m, k) => I('bell', t + 0.2 + k * 0.08, m, 1, 0.35)); },
    relicPick: t => { [67, 71, 74, 79].forEach(m => I('pad', t, m, 1, 1.1, { att: 0.02, cut: 2500, wave: 'triangle' })); I('bell', t, 91, 1, 0.5); tn(t, [400, 1200], 0.25, { type: 'triangle', vol: 0.08 }); },
    waveStart: t => { I('taiko', t, 0, 0, 0.8); I('taiko', t + 0.18, 0, 0, 0.6); I('brass', t + 0.18, 55, 0.6, 0.6); I('brass', t + 0.18, 62, 0.6, 0.5); },

    /* ---- 大招(加強版:吸氣 → 爆 → 閃光) ---- */
    ultCharge: t => { nz(t, 0.7, { f0: 250, f1: 3000, q: 1.4, vol: 0.2, a: 0.5 }); tn(t, [100, 700], 0.7, { type: 'sawtooth', vol: 0.05, lp: 2000, a: 0.5, curve: 1.5 }); },
    ultBoom: t => { thud(t, 1.4); nz(t, 1.1, { f: 'lowpass', f0: 1200, f1: 60, vol: 0.3 }); I('taiko', t, 0, 0, 1); [1, 1.5, 2, 2.52].forEach((r, k) => tn(t + 0.05 + k * 0.05, 880 * r, 1, { vol: 0.04, send: 0.4 })); },
    ultZap: t => { nz(t, 0.18, { f: 'highpass', f0: 1800, vol: 0.25 }); tn(t, [3000, 800], 0.12, { type: 'square', vol: 0.04, lp: 6000 }); }
  });

  /* 同一個音效太密就略過(例如一次打到二十隻怪) */
  /* 每個音效的音量校正(用離線算圖量過,讓小聲的不會聽不到、大聲的不會蓋掉一切) */
  const LV = /*LV-START*/{click:2.27,denied:3.01,coin:1.41,buy:2.07,dash:2.23,pickup:2.21,cardPlay:2.82,comboUp:0.77,comboBreak:4,comboFire:0.65,alcBubble:2.6,alcBurst:1.02,tarotFlip:3.72,tarotHit:1.53,tarotCrit:1.46,gzGong:1.3,gzWood:4,gzOrder:1.35,gzBreak:4,runeCarve:3.2,runeBreak:1.4,runeSuper:0.53,icYin:1.35,icYang:1.5,icHexagram:0.85,astroStar:1.57,astroHeat:2.09,astroFollow:2.4,hit:0.63,crit:0.5,weak:0.89,resisted:1.88,hurt:1.08,heartbeat:0.56,heal:2.11,shield:2.75,playerDown:2.45,spawn:1.15,warnShot:3.22,warnCast:3.35,fuse:2.76,enemyDie:0.79,elite:0.58,bossIntro:0.49,bossCharge:3.09,bossPhase:0.84,bossDown:0.73,relicAppear:1.74,relicPick:0.76,waveStart:0.61,ultCharge:2.75,ultBoom:0.54,ultZap:1.8,uiOpen:2.19,uiClose:4.25,uiTab:3.44,cardSelect:2.69,hitHeavy:0.45,toughBreak:0.46}/*LV-END*/;
  /* ===== 0.4.0:誰先響(優先順序)、每次差一點(變化)、多久(估計)、音樂要不要讓位 =====
     PRI 3 = 一定要聽到(受傷、預警、大招、Boss);2 = 自己的招式;1 = 很常發生的(命中、撿錢、怪死掉)。
     同時響的音效超過畫質上限時:1 先略過;3 來了會把最舊的 1 淡掉讓位。 */
  const PRI = { hurt: 3, playerDown: 3, heartbeat: 3, denied: 3, bossIntro: 3, bossPhase: 3, bossDown: 3, bossCharge: 3, warnShot: 3, warnCast: 3, fuse: 3,
    ultCharge: 3, ultBoom: 3, ultZap: 2, comboFire: 3, toughBreak: 3, crit: 2, weak: 2, hitHeavy: 2, heal: 2, shield: 2, dash: 2, elite: 2,
    hit: 1, resisted: 1, enemyDie: 1, coin: 1, pickup: 1, spawn: 1, click: 1, cardPlay: 2, cardSelect: 1, uiTab: 1 };
  const VAR = { hit: 1.2, hitHeavy: 0.8, crit: 0.6, weak: 0.6, resisted: 1, enemyDie: 1.8, coin: 0.6, pickup: 0.5, spawn: 1.5, click: 0.4, cardPlay: 1, cardSelect: 0.6, dash: 0.8, hurt: 0.6, alcBubble: 1.5, runeChip: 1.2 };
  // 每個音效大約多長(秒):tools/calibrate.mjs 離線量出來的(-40 dB 以下算結束,殘響尾巴在共用的殘響裡自己會響完),用來算「同時幾個」和什麼時候收掉
  const DUR = /*DUR-START*/{click:0.05,denied:0.19,coin:1.61,uiOpen:1.1,uiClose:0.1,uiTab:0.08,cardSelect:0.08,buy:1.7,dash:0.19,pickup:0.18,cardPlay:0.1,comboUp:1.26,comboBreak:0.23,comboFire:1.39,alcBubble:0.23,alcBurst:1.85,tarotFlip:1.4,tarotHit:1.06,tarotCrit:1.27,gzGong:1.91,gzWood:0.15,gzOrder:0.54,gzBreak:0.24,runeCarve:1.3,runeBreak:0.22,runeSuper:1.23,icYin:0.85,icYang:0.96,icHexagram:2.44,astroStar:1.25,astroHeat:0.4,astroFollow:0.42,hit:0.11,hitHeavy:0.18,crit:0.18,weak:0.16,resisted:0.11,toughBreak:0.27,hurt:0.12,heartbeat:0.75,heal:1.14,shield:0.98,playerDown:2.42,spawn:0.84,warnShot:0.29,warnCast:1.88,fuse:0.62,enemyDie:0.18,elite:1.43,bossIntro:3.27,bossCharge:1.07,bossPhase:2.8,bossDown:2.51,relicAppear:2.13,relicPick:1.7,waveStart:1.6,ultCharge:0.77,ultBoom:0.96,ultZap:0.13}/*DUR-END*/;
  const DUCK = { bossIntro: [-9, 2], bossPhase: [-9, 1.4], bossDown: [-9, 2], playerDown: [-12, 2.2], ultBoom: [-6, 0.9], comboFire: [-3, 0.5], hurt: [-2, 0.2] };
  const db = x => Math.pow(10, x / 20);
  function duck(dB, hold) {
    if (!A.duckG || !A.ctx) return;
    const t = A.ctx.currentTime, p = A.duckG.gain, lv = db(dB);
    // 已經壓得比較低、還沒放開:不要往回拉
    if (A.duckTill && A.duckTill > t && A.duckLv <= lv) { A.duckTill = Math.max(A.duckTill, t + hold); }
    else { A.duckLv = lv; A.duckTill = t + hold; }
    p.cancelScheduledValues(t); p.setTargetAtTime(A.duckLv, t, 0.03); p.setTargetAtTime(1, A.duckTill, 0.3);
  }
  // 音效響完就把它的節點拆掉(照音訊時間,不靠 setTimeout;分頁在背景時 setTimeout 會變慢)
  const live = [];
  function gc(now) {
    for (let i = live.length - 1; i >= 0; i--) if (live[i].end < now) { try { live[i].g.disconnect(); } catch (e) { } live.splice(i, 1); }
  }
  function runSfx(name, t, o) {
    o = o || {};
    const g = gain((LV[name] || 1) * (o.vol == null ? 1 : o.vol));
    let head = g;
    if (o.pan && sfxQ() !== 'low' && A.ctx.createStereoPanner) { const p = A.ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, o.pan)); g.connect(p); head = p; }
    head.connect(A.sfxBus);
    A._out = g;
    const v = VAR[name];
    A._pf = v ? Math.pow(2, ((R() * 2 - 1) * v) / 12) : 1;
    try { S[name](t, o); } catch (e) { } finally { A._out = null; A._pf = 1; }
    const d = Math.max(DUR[name] || 0.8, (o.dur || 0) + 0.3);
    A.active.push({ end: t + d * 0.6, pri: PRI[name] || 2, g });     // 「還在響」= 前 60%(尾巴不算佔位子)
    live.push({ end: t + d + 0.5, g });
    const dk = DUCK[name]; if (dk) duck(dk[0], dk[1]);
    setTimeout(() => { try { g.disconnect(); } catch (e) { } }, d * 1000 + 3000);   // 保險
  }
  const GAP = { hit: 0.035, hitHeavy: 0.05, crit: 0.05, enemyDie: 0.05, tarotHit: 0.03, coin: 0.04, resisted: 0.06, weak: 0.05, alcBubble: 0.08, astroHeat: 0.25, heartbeat: 0.7, click: 0.03, toughBreak: 0.1 };
  // 現在同時在響幾個;超過上限就決定要不要讓位
  function admit(name, now) {
    A.active = A.active.filter(a => a.end > now);
    const cap = QCAP[sfxQ()], pri = PRI[name] || 2, n = A.active.length;
    if (n < cap) return true;
    if (pri <= 1) return false;
    if (pri === 2 && n >= cap + 4) return false;
    if (pri >= 3) {
      const old = A.active.find(a => a.pri <= 1);
      if (old) { try { old.g.gain.setTargetAtTime(0, now, 0.02); } catch (e) { } old.end = now; }
    }
    return true;
  }

  const api = {
    TRACKS, STINGS, SFX_LIST: S,
    cfg,
    // 換存設定的名字、預設要不要有聲音(學生端可以設 false)
    configure(o) {
      o = o || {};
      if (o.storageKey) KEY = o.storageKey;
      if ('defaultOn' in o) DEF_ON = o.defaultOn;
      A.cfg = null;
      return api;
    },
    unlock() { return ctx(); },
    // 加一組音效(擴充包用):map 是 { 名字: (t, o) => {...} },lv 是音量倍數,gap 是最短間隔(秒)
    // meta(0.4.0,可省略):{ pri: {名字: 1~3}, vary: {名字: 半音}, dur: {名字: 秒}, duck: {名字: [dB, 秒]} }
    define(map, lv, gap, meta) {
      Object.assign(S, map || {}); Object.assign(LV, lv || {}); Object.assign(GAP, gap || {});
      if (meta) { Object.assign(PRI, meta.pri || {}); Object.assign(VAR, meta.vary || {}); Object.assign(DUR, meta.dur || {}); Object.assign(DUCK, meta.duck || {}); }
      return api;
    },
    // 擴充包畫聲音用的筆:tn 滑音、nz 噪音、I 樂器、S 已有的音效、mtof 音高換頻率、hitKit 打擊四層、thud 落地碰、lowQ 是不是省電
    kit: { tn: (...a) => tn(...a), nz: (...a) => nz(...a), I: (...a) => I(...a), S, mtof: m => mtof(m), hitKit: (...a) => hitKit(...a), thud: (...a) => thud(...a), lowQ: () => lowQ(), R: () => R(),
      // layer(音量, fn, shape):fn 裡畫的聲音整組乘上這個音量;shape(gainParam) 可以再排音量變化(大招裡把「味道」壓小、讓「打到」站前面)
      layer(v, fn, shape) { const prev = A._out; if (!prev) return fn(); const g = gain(v); g.connect(prev); if (shape) shape(g.gain); A._out = g; try { fn(); } finally { A._out = prev; } } },
    // 擴充包之間互相接的地方(例如大招對拍:casts 包放 ultScore,schools 包來叫)
    hooks: {},
    VERSION: '0.4.0',
    // 畫質:'low' | 'mid' | 'high';要在第一次出聲前設(殘響長短在建立音訊時決定)
    setQuality(q) { if (q === 'low' || q === 'mid' || q === 'high') A.q = q; return api; },
    quality() { return quality(); },
    // 只換音效的等級(音樂不變),玩的時候隨時可以換,下一聲就是新的;null = 跟 setQuality 一樣
    setSfxQuality(q) { A.qs = QCAP[q] ? q : null; if (A.ctx) reverb(); return api; },
    sfxQuality() { return sfxQ(); },
    // 戰鬥強度 0~1:0 = 探索(鼓和低音收起來),1 = 打起來。慢慢變,不會突然跳
    setIntensity(x) {
      A.intensity = Math.max(0, Math.min(1, +x || 0));
      const j = A.cur; if (!j || !A.ctx) return;
      const k = LAYER_K(A.intensity), t = A.ctx.currentTime; j.L.k = k;
      j.L.perc.gain.setTargetAtTime(k.perc, t, 0.6); j.L.bass.gain.setTargetAtTime(k.bass, t, 0.6);
    },
    // 讓音樂讓位(dB 負數、秒數),例如過場動畫
    duck(dB, hold) { duck(dB == null ? -6 : dB, hold == null ? 1 : hold); },
    // 現在同時響幾個音效(試聽頁、效能檢查用)
    voices() { const now = A.ctx ? A.ctx.currentTime : 0; return A.active.filter(a => a.end > now).length; },
    music(id, opt) {
      const o = opt || {};
      // 關著聲音時只記住「現在該放哪一首」,不建立音訊、不跑節拍器;打開時再從這首開始
      A.want = id ? { id, o } : null;
      if (!cfg().on || !ctx()) return;
      if (A.cur && A.cur.id === id && !!A.cur.o.intense === !!o.intense) { if (o.depth != null) A.cur.o.depth = o.depth; return; }
      fadeOut(A.cur, 1.0); A.cur = null;
      if (id) startTrack(id, o);
    },
    current() { return A.cur ? { id: A.cur.id, intense: A.cur.o.intense, phase: A.cur.o.phase } : null; },
    setPhase(p) {
      if (!A.cur) return;
      A.cur.o.phase = p;
      const L = (A.cur.tr.lv || 1) * (p === 2 ? 1.25 : 1), t = A.ctx.currentTime;
      A.cur.g.gain.setTargetAtTime(L, t, 0.3);
    },
    stopMusic(sec) { A.want = null; fadeOut(A.cur, sec == null ? 0.8 : sec); A.cur = null; },
    sting(name) {
      if (!cfg().on || !STINGS[name]) return;
      const c = ctx(); if (!c) return;
      // 樂句時把背景音樂壓低一點
      if (A.cur) { const p = A.cur.g.gain, t = c.currentTime; p.cancelScheduledValues(t); p.setValueAtTime(Math.max(p.value, 0.0001), t); const L = A.cur.tr.lv || 1; p.exponentialRampToValueAtTime(0.35 * L, t + 0.1); p.setValueAtTime(0.35 * L, t + 1.8); p.exponentialRampToValueAtTime(L, t + 2.8); }
      const sg = gain(0.6); sg.connect(A.sfxBus);
      STINGS[name](c.currentTime + 0.03, playNote(sg));
      setTimeout(() => { try { sg.disconnect(); } catch (e) { } }, 8000);
    },
    sfx(name, o) {
      if (!S[name] || !cfg().on) return;
      const c = ctx(); if (!c) return;
      const now = c.currentTime;
      if (GAP[name] && A.last[name] && now - A.last[name] < GAP[name]) return;
      gc(now);
      if (!admit(name, now)) return;
      A.last[name] = now;
      runSfx(name, now + 0.005 + ((o && o.delay) || 0), o);
    },
    setVol(kind, v) {
      const k = cfg(); k[kind] = Math.max(0, Math.min(1, v)); save();
      if (!A.ctx) return;
      const t = A.ctx.currentTime;
      if (kind === 'music') A.musicBus.gain.setTargetAtTime(k.music * 0.6, t, 0.05);
      if (kind === 'sfx') A.sfxBus.gain.setTargetAtTime(k.sfx, t, 0.05);
    },
    setOn(on) {
      const k = cfg(); k.on = !!on; save();
      if (!on) {
        // 關掉:音樂淡出停下(記著該放哪一首),音訊暫停省電
        const w = A.want;
        if (A.ctx) A.master.gain.setTargetAtTime(0, A.ctx.currentTime, 0.05);
        fadeOut(A.cur, 0.2); A.cur = null; A.want = w;
        return;
      }
      // 打開(要在使用者點擊時呼叫):接著放該放的那一首
      if (!ctx()) return;
      A.master.gain.setTargetAtTime(0.9, A.ctx.currentTime, 0.05);
      if (A.want && !A.cur) { const w = A.want; api.music(w.id, w.o); if (w.o.phase === 2) api.setPhase(2); }
    },
    isOn() { return !!cfg().on; },
    // 分頁切到背景時暫停、回來再繼續(沒建立過音訊就什麼都不做)
    pause(p) {
      if (!A.ctx) return;
      try { if (p) A.ctx.suspend(); else if (cfg().on) A.ctx.resume(); } catch (e) { }
    },
    // 試聽頁的跳動長條用
    analyser() {
      const c = ctx(); if (!c) return null;
      if (!A.an) { A.an = c.createAnalyser(); A.an.fftSize = 256; A.an.smoothingTimeConstant = 0.75; A.comp.connect(A.an); }
      return A.an;
    },
    // 測試用:接一個現成的 AudioContext(例如離線算圖)
    // 專業版(sound-kit-pro.js)要接在同一個 AudioContext 上:共用總音量、音效音量、開關
    out() { const c = ctx(); return c ? { ctx: c, sfx: A.sfxBus, music: A.musicBus, master: A.master } : null; },
    _attach(c) { build(c); return A; },
    // 測試用:在離線算圖裡照真的排程器把一首曲子排 sec 秒(含分層、過門、隨機力度)
    _renderTrack(id, o, sec) {
      const tr = TRACKS[id], o2 = Object.assign({ intense: false, phase: 1 }, o || {});
      const g = gain(tr.lv || 1); g.connect(A.musicBus);
      const k = LAYER_K(A.intensity), L = { perc: gain(k.perc), bass: gain(k.bass), k }; L.perc.connect(g); L.bass.connect(g);
      const job = { id, tr, o: o2, g, L, i: 0, next: 0.05 }; job.P = playNote(g, job);
      while (job.next < sec - 2) { const T = 60 / bpmOf(job); fill(job, job.next, job.i, T); tr.step(job.next, job.i, T, job.P, job.o); job.i++; job.next += T / 4; }
      return job.i;
    },
    _A: A, _INS: INS, _LV: LV, _runSfx: runSfx, _admit: admit, _PRI: PRI, _DUR: DUR, _gc: gc
  };
  return api;
})();

if (typeof module !== 'undefined') module.exports = SoundKit;
