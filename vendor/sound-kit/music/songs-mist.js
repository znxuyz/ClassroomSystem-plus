/* 霧之地(第 1–10 層):神秘森林、幽遠空靈
   D 多利亞(大六度 B 是森林的「光」),6/8 拍、每分鐘 81 拍(附點四分音符 54)。
   主題:中音長笛從 A 往上跳到 D、再往 E 推,像在霧裡往前看;B 段交給獨奏小提琴往高處唱;
   C 段沉到低處,尺八在 D 持續低音上吹出 Eb(弗里吉亞的陰影)。
   探索:長笛 / 小提琴 / 尺八 + 豎琴 6/8 琶音 + 弱音弦樂 + 女聲「嗚」+ 鋼片琴 + 森林風聲
   戰鬥:框鼓 6/8 + 大提琴撥奏頑固音型 + 中提琴跳弓 + 單簧管對位
   激烈:太鼓 + 定音鼓 + 法國號低八度唱主題 + 鈸
   高潮:小提琴高八度 + 合唱「啊」 */
(function (root) {
  'use strict';
  const D = root.SfxMSongs || require('./songs.js'), K = D.kit || require('./songs-00-kit.js');

  const MEL = {
    A: 'A4:1.5 D5:1 E5:.5 | F5:1 E5:.5 D5:.5 B4:1 | A4:2.5 G4:.5 | A4:1.5 C5:1 D5:.5 | F5:1.5 E5:1 D5:.5 | C5:1 D5:.5 A4:1.5 | Bb4:1 A4:.5 G4:1 F4:.5 | E4:1.5 r:1.5',
    B: 'C6:1.5 A5:1 G5:.5 | B5:1.5 A5:1 G5:.5 | E5:2.5 D5:.5 | F5:1 E5:.5 D5:1.5 | D6:1.5 C6:1 Bb5:.5 | A5:1 G5:.5 E5:1.5 | G5:1.5 F5:1 E5:.5 | D5:1 E5:2',
    C: 'D5:1.5 F5:1 E5:.5 | Eb5:3 | D5:1.5 A4:1.5 | C5:1 D5:.5 E5:1.5 | F5:1.5 E5:1 D5:.5 | E5:1.5 G5:1.5 | A5:3 | r:3'
  };
  const CH = {
    A: 'Dm9 | G/D | Dm9 | Am7/C | Bbmaj7 | F/A | Gm7 | Asus4:1.5 Am:1.5',
    B: 'Fmaj7 | G | Am7 | Dm | Bbmaj7 | C | Gm7/Bb | A7sus4',
    C: 'Dm | Eb/D | Dm | C/D | Bb/D | C/D | Dm9 | Dm9'
  };

  // 每一段都有的底:弱音弦樂、低音、豎琴、環境
  function bed(S, o) {
    o = o || {};
    const vla = S.tr('L0', 'vla', { pan: 0.15, send: 0.45, vol: 0.85, eq: [['highshelf', 2500, 0.7, -6]] });
    const vc = S.tr('L0', 'vc', { pan: 0.3, send: 0.4, vol: 0.85, eq: [['highshelf', 2200, 0.7, -5]] });
    S.pad(vla, { n: 2, lo: 57, hi: 69, v: o.padV || 0.38, art: 'sus' });
    S.pad(vc, { n: 1, lo: 45, hi: 57, v: (o.padV || 0.38) * 1.05, art: 'sus', noRoot: false });
    const cb = S.tr('L0', 'cb', { pan: 0.25, send: 0.35, vol: 0.8 });
    S.bass(cb, 'b:3', { base: 38, hi: 45, v: 0.42, legato: 1.02 });
    const hp = S.tr('L0', 'harp', { pan: -0.35, send: 0.5, vol: 0.9 });
    S.arp(hp, o.harp || [0, 1, 2, 3, 2, 1], { step: 0.5, n: 4, lo: 50, hi: 74, v: o.harpV || 0.42, dur: 1.5, acc: [1.1, 0.8, 0.9, 1, 0.8, 0.85] });
    S.tr('L0', 'amb', { amb: 'forest', send: 0.15, vol: 0.55 }).amb(0, S.beats + 1, 'forest', 0.5);
    return { vla, vc, cb, hp };
  }
  // 鋼片琴:和弦換的時候在高處亮一下(像霧裡的光點)
  function sparkle(S, o) {
    const ce = S.tr('L0', 'celesta', { pan: 0.45, send: 0.6, vol: 0.7 });
    S.arp(ce, ['.', '.', '3', '.', '2+', '.', '.', '1+', '.', '.', '3+', '.'], { step: 0.5, n: 4, lo: 74, hi: 88, v: (o && o.v) || 0.32, dur: 1 });
    return ce;
  }
  // 女聲「嗚」:每兩小節一個和聲,很輕
  function haze(S, v) {
    const ch = S.tr('L0', 'choir', { pan: -0.1, send: 0.7, vol: 0.75, vowel: 'u', sex: 'f', voices: 5 });
    S.pad(ch, { n: 3, lo: 62, hi: 76, v: v || 0.3, art: 'sus' });
  }

  // 戰鬥層(每一段都一樣的做法,跟著那一段的和弦走)
  function combat(S, mel) {
    const fr = S.tr('L1', 'frame', { pan: -0.2, send: 0.3, vol: 0.9, hit: 0.55 });
    S.grid(fr, 'x.-o.-x.-o-o', { step: 0.5, v: 0.7, drum: 'frame' });
    const tk = S.tr('L1', 'tek', { pan: 0.3, send: 0.3, vol: 0.6, hit: 0.4 });
    S.grid(tk, '.x.x.x.x.xxx', { step: 0.5, v: 0.45, drum: 'tek' });
    const pz = S.tr('L1', 'pizz', { pan: 0.25, send: 0.35, vol: 0.8 });
    S.bass(pz, 'R:.5 5:.5 8:.5 5:.5 3:.5 5:.5', { base: 38, hi: 50, v: 0.62, art: 'pizz' });
    const sp = S.tr('L1', 'vla', { key: 'spic', pan: -0.25, send: 0.35, vol: 0.75 });
    S.arp(sp, [1, 2, 1, 0, 1, 2], { step: 0.5, n: 3, lo: 57, hi: 69, v: 0.42, art: 'stac', acc: [1.15, 0.8, 0.9, 1.05, 0.8, 0.9] });
    const cl = S.tr('L1', 'clar', { pan: -0.4, send: 0.45, vol: 0.8 });
    S.counter(cl, mel, { step: 1.5, lo: 55, hi: 67, v: 0.42 });
  }
  function intense(S, mel, o) {
    o = o || {};
    const tk = S.tr('L2', 'taiko', { pan: 0, send: 0.35, vol: 0.85, hit: 0.7 });
    S.grid(tk, 'x..o..x..o.o', { step: 0.5, v: 0.75, drum: 'taiko', p: 60 });
    const od = S.tr('L2', 'odaiko', { send: 0.4, vol: 0.8 });
    for (let bar = 0; bar < S.bars; bar += 4) od.hit(bar * S.barLen, 0.8, { drum: 'odaiko' });
    const ti = S.tr('L2', 'timp', { pan: 0.2, send: 0.4, vol: 0.7, hit: 0.6 });
    S.grid(ti, 'x.....o.....', { step: 0.5, v: 0.7, drum: 'timp', p: (b, x) => 38 + ((x.c.root - 38) % 12 + 12) % 12 });
    const hn = S.tr('L2', 'horn', { pan: -0.15, send: 0.5, vol: 0.85 });
    if (mel) hn.mel(K.vel(K.octave(mel, -1), 1.05), { art: 'sus' });
    const cy = S.tr('L2', 'crash', { send: 0.4, vol: 0.5 });
    if (!o.noCrash) cy.hit(0, 0.7, { drum: 'crash' });
    const tm = S.tr('L2', 'tom', { pan: 0.1, send: 0.35, vol: 0.7, hit: 0.6 });
    K.fill(S, tm, S.bars - 1, { at: 1.5, len: 1.5, step: 0.25, v: 0.8, p: [130, 120, 110, 100, 90, 82] });
  }
  function climax(S, mel) {
    const vn = S.tr('L3', 'vln', { pan: -0.35, send: 0.55, vol: 0.8 });
    if (mel) vn.mel(K.octave(mel, 1).filter(n => n.m <= 96), { art: 'sus' });
    const ch = S.tr('L3', 'choir', { key: 'ah', pan: 0.1, send: 0.6, vol: 0.85, vowel: 'a', sex: 'f', voices: 6 });
    S.pad(ch, { n: 4, lo: 60, hi: 79, v: 0.5, art: 'sus' });
    const mc = S.tr('L3', 'choir', { key: 'men', pan: -0.1, send: 0.6, vol: 0.7, vowel: 'o', sex: 'm', voices: 5 });
    S.pad(mc, { n: 2, lo: 45, hi: 57, v: 0.5, art: 'sus' });
  }

  D.def('mist', {
    name: '霧之地', kind: 'region', bpm: 81, bar: 3, key: 'D 多利亞', lv: 1,
    desc: '中音長笛在霧裡往上探的主題(A→D→E),獨奏小提琴的 B 段往高處唱;豎琴 6/8 琶音、弱音弦樂、女聲、森林風聲。',
    space: { t60: 3.4, size: 1.35, damp: 0.42, pre: 0.035, mod: 0.8, er: [[23, 0.12, -0.6], [41, 0.1, 0.5], [67, 0.07, -0.2]], lp: 7000, warm: 1.5 },
    form: { intro: 'I', loop: ['A', 'B', ['A2', 'A'], 'C', ['B2', 'B']] },
    blocks: {
      I: {
        bars: 4, chords: 'Dm9 | G/D | Bbmaj7 | Asus4', arr(S) {
          bed(S, { harp: [0, '.', 2, '.', 3, '.'], harpV: 0.36, padV: 0.3 }); haze(S, 0.26); sparkle(S, { v: 0.26 });
          S.tr('L0', 'altoflute', { pan: -0.15, send: 0.55, vol: 1, lead: true }).mel('r:3 | r:3 | A4:1.5 D5:1 E5:.5 | E5:3', { v: 0.6 });
          const sw = S.tr('L0', 'fx', { send: 0.6, vol: 0.4 }); sw.swell(6, 6, 0.5, 'swell');
        }
      },
      A: {
        bars: 8, chords: CH.A, arr(S) {
          const m = S.mel(MEL.A, { v: 0.68 });
          bed(S); haze(S); sparkle(S);
          S.tr('L0', 'altoflute', { pan: -0.15, send: 0.5, vol: 1.05, lead: true }).mel(m, { glide: 2 });
          combat(S, m); intense(S, m); climax(S, m);
        }
      },
      A2: {
        bars: 8, chords: CH.A, arr(S) {
          // 第二次:主題交給小提琴聲部(高八度),長笛改吹對位
          const m = S.mel(MEL.A, { v: 0.6 });
          bed(S, { harp: [0, 2, 1, 3, 2, 1], harpV: 0.38 }); haze(S, 0.34); sparkle(S, { v: 0.28 });
          S.tr('L0', 'vln', { pan: -0.3, send: 0.5, vol: 0.85, lead: true, eq: [['highshelf', 3000, 0.7, -3]] }).mel(K.octave(m, 1), { art: 'sus' });
          const fl = S.tr('L0', 'flute', { pan: 0.35, send: 0.55, vol: 0.8 });
          S.counter(fl, K.octave(m, 1), { step: 1.5, lo: 69, hi: 81, v: 0.4 });
          combat(S, m); intense(S, m, { noCrash: true }); climax(S, m);
        }
      },
      B: {
        bars: 8, chords: CH.B, arr(S) {
          const m = S.mel(MEL.B, { v: 0.66 });
          bed(S, { harp: [0, 1, 2, 3, '3+', 2], harpV: 0.4, padV: 0.42 }); haze(S, 0.34);
          S.tr('L0', 'solo', { pan: 0.1, send: 0.55, vol: 0.95, lead: true }).mel(m, { glide: 3 });
          // 長笛在長音的地方回應
          S.tr('L0', 'altoflute', { pan: -0.3, send: 0.6, vol: 0.7 }).mel('r:3 | r:3 | r:1 A4:.5 C5:.5 D5:1 | r:3 | r:3 | r:1.5 C5:.5 D5:.5 E5:.5 | r:3 | r:1 A4:2', { v: 0.42 });
          combat(S, m); intense(S, K.octave(m, -1)); climax(S, K.octave(m, -1));
        }
      },
      B2: {
        bars: 8, chords: CH.B, arr(S) {
          // 第二次:獨奏大提琴低八度唱,鋼片琴回應,豎琴換成上行
          const m = S.mel(MEL.B, { v: 0.64 });
          bed(S, { harp: [0, 1, 2, 3, 2, '0+'], harpV: 0.36, padV: 0.36 }); haze(S, 0.3); sparkle(S, { v: 0.34 });
          S.tr('L0', 'solovc', { pan: 0.15, send: 0.5, vol: 1.0, lead: true }).mel(K.octave(m, -2), { glide: 3 });
          combat(S, K.octave(m, -1)); intense(S, K.octave(m, -1), { noCrash: true }); climax(S, K.octave(m, -1));
        }
      },
      C: {
        bars: 8, chords: CH.C, arr(S) {
          const m = S.mel(MEL.C, { v: 0.62 });
          bed(S, { harp: [0, '.', 1, '.', 2, '.'], harpV: 0.34, padV: 0.32 });
          const sh = S.tr('L0', 'shaku', { pan: -0.1, send: 0.65, vol: 1.0, lead: true }); sh.mel(m, { glide: 2 });
          // 低音的鐘(很遠的地方)
          const bl = S.tr('L0', 'tubular', { pan: 0.4, send: 0.7, vol: 0.45 });
          [0, 6, 12, 18].forEach(b => bl.note(b, 3, 50, 0.4));
          haze(S, 0.28);
          combat(S, m); intense(S, K.octave(m, -1), { noCrash: true }); climax(S, null);
        }
      }
    }
  });
})(typeof self !== 'undefined' ? self : globalThis);
