/* 混沌守門者(每 10 層的守門 Boss,兩階段):專屬主題、史詩管弦樂、戰鬥節奏
   F 小調,每分鐘 144 拍。主題:法國號從 F 往上跳五度到 C、再碰 Db(小六度的痛)回 C,
   第四小節出現 E 還原 → Db 的增二度(「混沌」的裂縫);合唱段由女高音唱、男聲撐住;
   C 段低音銅管在 F 上爬半音(F–Gb–F–E)像守門者在呼吸。
   第二階段:升半音到 F# 小調、每分鐘 150 拍,主題由全合唱 + 法國號 + 小號一起唱(高潮)。
   L0 主題與和聲 / L1 弦樂十六分音符頑固音型、低音弦八分音符、小鼓 / L2 太鼓、定音鼓、小號、鈸 / L3 合唱、高音弦 */
(function (root) {
  'use strict';
  const D = root.SfxMSongs || require('./songs.js'), K = D.kit || require('./songs-00-kit.js');

  const MEL = {
    A: 'F4:1.5^ C5:.5 Db5:1 C5:1 | Bb4:.75 Ab4:.75 G4:.5 C5:2 | F4:1.5 C5:.5 Db5:1 Eb5:1 | E5:2^ Db5:1 C5:1 | F5:1.5 Eb5:.5 Db5:1 C5:1 | Bb4:1 Db5:1 C5:1 Bb4:.5 Ab4:.5 | G4:1 Ab4:1 B4:1 C5:1 | C5:4',
    B: 'Db5:2 C5:2 | Ab4:4 | Bb4:2 Db5:2 | C5:4 | Db5:2 F5:2 | Eb5:2 C5:2 | Db5:2 Bb4:2 | C5:4',
    Bans: 'r:4 | r:2 F5:.5 Eb5:.5 C5:1 | r:4 | r:2 G5:.5 F5:.5 E5:1 | r:4 | r:2 Ab5:.5 G5:.5 F5:1 | r:4 | r:2 C6:.5 Bb5:.5 G5:1',
    C: 'F2:1^ Gb2:1 F2:1 E2:1 | F2:1.5 Ab2:.5 Gb2:2 | F2:1^ Gb2:1 F2:1 E2:1 | F2:1.5 C3:.5 Db3:2 | Eb3:1.5 Db3:.5 C3:1 Bb2:1 | Ab2:1.5 Bb2:.5 Db3:2 | C3:2 Db3:1 B2:1 | C3:4'
  };
  const CH = {
    A: 'Fm | Db | Fm | C7b9/E | Db | Bbm | Db:2 Bdim7:2 | C',
    B: 'Bbm | Fm/Ab | Gb | C7 | Bbm | Fm/Ab | Db | C7sus4:2 C7:2',
    C: 'Fm | Gb/F | Fm | Gb/F | Eb | Db | C | C'
  };
  // 第二階段:全部升半音
  const up = s => s.replace(/([A-G])(#|b)?/g, (m, n, a) => { const pcs = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']; const P = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }; let p = P[n] + (a === '#' ? 1 : a === 'b' ? -1 : 0) + 1; return pcs[(p + 12) % 12]; });

  function core(S, mel, o) {
    o = o || {};
    // 和聲:中提琴 + 大提琴長音(每兩拍換弓,保持張力)
    const vla = S.tr('L0', 'vla', { pan: 0.2, send: 0.35, vol: 0.8 });
    S.pad(vla, { n: 3, lo: 53, hi: 67, v: 0.5, art: 'sus', every: 2 });
    const cb = S.tr('L0', 'cb', { pan: 0.25, send: 0.3, vol: 0.85 });
    S.bass(cb, 'b:4', { base: 29, hi: 41, v: 0.62, legato: 1.0 });
    if (mel && o.lead !== false) {
      const hn = S.tr('L0', o.lead || 'horn', { pan: -0.15, send: 0.45, vol: 1.05, brass: { V: 3 }, lead: true });
      hn.mel(mel, { art: o.art });
    }
  }
  function drive(S, o) {
    o = o || {};
    // 十六分音符頑固音型:根音、根音、五度、根音、小六度(混沌)…
    const vn = S.tr('L1', 'vln', { key: 'ost', pan: -0.35, send: 0.3, vol: 0.75 });
    K.ost(S, vn, o.pat || [12, 0, 7, 0, 8, 0, 7, 0, 12, 0, 7, 0, 13, 12, 8, 7], { base: 65, hi: 72, step: 0.25, v: 0.5, art: 'stac' });
    const vla = S.tr('L1', 'vla', { key: 'ost', pan: 0.1, send: 0.3, vol: 0.6 });
    K.ost(S, vla, [0, 0, 7, 0, 0, 0, 7, 0], { base: 53, hi: 60, step: 0.25, v: 0.45, art: 'stac' });
    const lo = S.tr('L1', 'vc', { key: 'marc', pan: 0.3, send: 0.25, vol: 0.85 });
    S.bass(lo, 'R:.5:^ R:.5 R:.5 R:.5 8:.5 R:.5 5:.5 R:.5', { base: 41, hi: 48, v: 0.62, art: 'stac' });
    const sn = S.tr('L1', 'snare', { pan: 0.15, send: 0.25, vol: 0.6, hit: 0.45 });
    S.grid(sn, o.snare || '..-.x..-..-.x.--', { step: 0.25, v: 0.7, drum: 'snare' });
    const tm = S.tr('L1', 'tom', { pan: -0.1, send: 0.3, vol: 0.6, hit: 0.55 });
    S.grid(tm, 'x.....x...x.....', { step: 0.25, v: 0.6, drum: 'tom', p: 95 });
  }
  function power(S, mel, o) {
    o = o || {};
    const tk = S.tr('L2', 'taiko', { send: 0.35, vol: 0.85, hit: 0.75 });
    S.grid(tk, o.taiko || 'x..x..x.x...x.o.', { step: 0.25, v: 0.8, drum: 'taiko', p: 58 });
    const bd = S.tr('L2', 'bassdrum', { send: 0.4, vol: 0.7, hit: 0.7 });
    S.grid(bd, 'x.......x.......', { step: 0.25, v: 0.75, drum: 'bassdrum' });
    const ti = S.tr('L2', 'timp', { pan: 0.25, send: 0.4, vol: 0.75, hit: 0.65 });
    S.grid(ti, 'x...o...x.o.o...', { step: 0.25, v: 0.75, drum: 'timp', p: (b, x) => 41 + ((x.c.root - 41) % 12 + 12) % 12 - (((x.c.root - 41) % 12 + 12) % 12 > 6 ? 12 : 0) });
    if (mel && o.tpt !== false) S.tr('L2', 'tpt', { pan: 0.2, send: 0.45, vol: 0.7 }).mel(o.tptMel || mel, { art: 'marc' });
    const tb = S.tr('L2', 'tbn', { pan: 0.3, send: 0.4, vol: 0.75 });
    K.stabs(S, tb, o.stabs || [0, 1.5, 3].flatMap(b => [0, 2, 4, 6].map(bar => bar * 4 + b)), { lo: 41, hi: 58, n: 3, d: 0.5, v: 0.8 });
    const cy = S.tr('L2', 'crash', { send: 0.35, vol: 0.45 });
    if (!o.noCrash) cy.hit(0, 0.85, { drum: 'crash' });
    cy.hit(16, 0.6, { drum: 'crash' });
  }
  function choirs(S, mel, o) {
    o = o || {};
    const w = S.tr('L3', 'choir', { key: 'w', pan: -0.15, send: 0.55, vol: 0.9, vowel: 'a', sex: 'f', voices: 6 });
    if (o.sing && mel) w.mel(mel, { art: 'sus' }); else S.pad(w, { n: 3, lo: 63, hi: 79, v: 0.55, art: 'sus', every: o.every || 4 });
    const m = S.tr('L3', 'choir', { key: 'm', pan: 0.15, send: 0.55, vol: 0.85, vowel: 'o', sex: 'm', voices: 5 });
    S.pad(m, { n: 3, lo: 45, hi: 60, v: 0.6, art: 'sus', every: o.every || 4 });
    if (o.vln !== false && mel) S.tr('L3', 'vln', { key: 'hi', pan: -0.3, send: 0.5, vol: 0.7 }).mel(K.octave(mel, 1).filter(n => n.m <= 96), { art: 'sus' });
  }

  D.def('warden', {
    name: '混沌守門者', kind: 'boss', bpm: 144, bar: 4, key: 'F 小調 → F# 小調', lv: 1, phases: 2,
    desc: '法國號主題 F→C→Db→C,第四小節 E 還原到 Db 的增二度是「混沌的裂縫」;合唱段、低音銅管半音爬行;第二階段升半音、全合唱唱主題。',
    space: { t60: 2.6, size: 1.25, damp: 0.38, pre: 0.025, mod: 0.5, er: [[17, 0.14, -0.5], [29, 0.12, 0.6], [44, 0.08, 0]], lp: 8000, warm: 1 },
    form: { intro: 'I', loop: ['A', 'B', ['A2', 'A'], 'C'], t2: 'T2', p2: ['D', 'E', ['D2', 'D']] },
    blocks: {
      I: {
        bars: 2, chords: 'Fm | C7', arr(S) {
          const b = S.tr('L0', 'boom', { send: 0.4, vol: 0.9, hit: 0.8 }); b.hit(0, 1, { drum: 'boom' });
          const lb = S.tr('L0', 'tbn', { send: 0.4, vol: 0.9 }); [0, 1.5, 3].forEach(x => { lb.note(x, 0.6, 41, 0.9, { art: 'marc' }); lb.note(x, 0.6, 29, 0.9, { art: 'marc' }); });
          lb.note(4, 4, 36, 0.8, { art: 'swell' }); lb.note(4, 4, 43, 0.7, { art: 'swell' });
          S.tr('L0', 'timp', { send: 0.4, vol: 0.8, hit: 0.7 }).roll(4, 3.8, 0.9, { drum: 'timp', m: 36, end: false });
          S.tr('L0', 'fx', { send: 0.5, vol: 0.6 }).swell(4, 4, 0.8, 'riser');
          const ch = S.tr('L3', 'choir', { pan: 0, send: 0.6, vol: 0.9, vowel: 'a', sex: 'm', voices: 6 });
          [48, 55, 60, 64].forEach(m => ch.note(4, 4, m, 0.7, { art: 'swell' }));
          drive(S, { snare: '................' });
        }
      },
      A: {
        bars: 8, chords: CH.A, arr(S) {
          const m = S.mel(MEL.A, { v: 0.8 });
          core(S, m); drive(S); power(S, m, { tptMel: K.octave(m, 0) }); choirs(S, m, { every: 4 });
        }
      },
      A2: {
        bars: 8, chords: CH.A, arr(S) {
          // 第二次:主題給小號 + 法國號高八度,弦樂頑固音型換成往上爬的那一種
          const m = S.mel(MEL.A, { v: 0.82 });
          core(S, m, { lead: 'horn' });
          S.tr('L0', 'tpt', { key: 'lead', pan: 0.15, send: 0.45, vol: 0.55, lead: true }).mel(K.octave(m, 0), { art: 'sus' });
          drive(S, { pat: [0, 7, 8, 7, 12, 7, 8, 7, 0, 7, 8, 7, 13, 12, 8, 7], snare: 'x.-.x.-.x.-.x-xx' });
          power(S, m, { tpt: false, noCrash: true, taiko: 'x.x.x...x.x.x.oo' }); choirs(S, m, { every: 2 });
        }
      },
      B: {
        bars: 8, chords: CH.B, arr(S) {
          const m = S.mel(MEL.B, { v: 0.72 });
          core(S, m, { lead: false });
          const sop = S.tr('L0', 'choir', { key: 'sop', pan: -0.1, send: 0.55, vol: 1.0, vowel: 'a', sex: 'f', voices: 6, lead: true });
          sop.mel(m, { art: 'sus' });
          const ten = S.tr('L0', 'choir', { key: 'ten', pan: 0.15, send: 0.55, vol: 0.8, vowel: 'o', sex: 'm', voices: 5 });
          S.pad(ten, { n: 2, lo: 50, hi: 62, v: 0.55, art: 'sus' });
          S.tr('L0', 'horn', { pan: -0.2, send: 0.45, vol: 0.8 }).mel(K.octave(m, -1), { art: 'sus' });
          drive(S, { pat: [12, 0, 7, 0, 10, 0, 7, 0] });
          power(S, null, { tptMel: S.mel(MEL.Bans, { v: 0.85 }) });
          S.tr('L2', 'tpt', { key: 'ans', pan: 0.25, send: 0.45, vol: 0.75 }).mel(S.mel(MEL.Bans, { v: 0.88 }), { art: 'marc' });
          choirs(S, m, { sing: false, vln: true, every: 2 });
        }
      },
      C: {
        bars: 8, chords: CH.C, arr(S) {
          const m = S.mel(MEL.C, { v: 0.85 });
          const lb = S.tr('L0', 'tbn', { key: 'lead', pan: 0.1, send: 0.4, vol: 1.0, lead: true }); lb.mel(K.octave(m, 1), { art: 'marc' });
          S.tr('L0', 'tuba', { send: 0.35, vol: 0.9 }).mel(m, { art: 'marc' });
          // 高音弦樂顫弓的不和諧和聲(守門者在呼吸)
          const tr = S.tr('L0', 'vln', { key: 'trem', pan: -0.3, send: 0.5, vol: 0.55 });
          S.pad(tr, { n: 3, lo: 72, hi: 86, v: 0.45, art: 'trem', every: 4 });
          const tk = S.tr('L1', 'taiko', { key: 'solo', send: 0.35, vol: 0.85, hit: 0.7 });
          S.grid(tk, 'x..x..x...x.x.x.', { step: 0.25, v: 0.75, drum: 'taiko', p: 64 });
          S.tr('L1', 'taikoKa', { send: 0.3, vol: 0.5, hit: 0.5 }).hit(3.5, 0.6, { drum: 'taikoKa' });
          const lo = S.tr('L1', 'vc', { key: 'marc', pan: 0.3, send: 0.25, vol: 0.8 });
          S.bass(lo, 'R:.5:^ R:.5 R:.5 R:.5', { base: 41, hi: 48, v: 0.6, art: 'stac' });
          power(S, null, { noCrash: true, stabs: [0, 8, 16, 24, 28, 30] });
          const ch = S.tr('L3', 'choir', { key: 'm', pan: 0, send: 0.55, vol: 0.9, vowel: 'u', sex: 'm', voices: 5 });
          S.pad(ch, { n: 3, lo: 41, hi: 55, v: 0.55, art: 'sus' });
          const sw = S.tr('L2', 'fx', { send: 0.5, vol: 0.55 }); sw.swell(28, 4, 0.75, 'riser');
        }
      },
      T2: {
        bars: 2, bpm: 150, chords: 'C#7 | C#7', arr(S) {
          S.tr('L0', 'tamtam', { send: 0.5, vol: 0.9, hit: 0.8 }).hit(0, 1, { drum: 'tamtam' });
          S.tr('L0', 'boom', { send: 0.4, vol: 0.9, hit: 0.8 }).hit(0, 1, { drum: 'boom' });
          const ch = S.tr('L0', 'choir', { send: 0.6, vol: 1.0, vowel: 'a', sex: 'f', voices: 6 });
          [61, 65, 68, 71, 73].forEach(m => ch.note(0, 4, m, 0.75, { art: 'swell' }));
          S.tr('L0', 'fx', { send: 0.5, vol: 0.6 }).swell(0, 4, 0.8, 'riser');
          const all = S.tr('L0', 'tbn', { send: 0.4, vol: 1.0 }), hn = S.tr('L0', 'horn', { send: 0.4, vol: 0.9 });
          [4, 5.5, 7].forEach(b => { [37, 49].forEach(m => all.note(b, 0.5, m, 0.95, { art: 'marc' })); [61, 65, 68].forEach(m => hn.note(b, 0.5, m, 0.95, { art: 'marc' })); });
          const tk = S.tr('L0', 'taiko', { send: 0.35, vol: 0.9, hit: 0.8 }); [4, 5.5, 7].forEach(b => tk.hit(b, 1, { drum: 'taiko', p: 55 }));
          S.tr('L0', 'snare', { send: 0.3, vol: 0.6, hit: 0.5 }).roll(7.25, 0.75, 0.8, { drum: 'snare' });
        }
      },
      D: {
        bars: 8, bpm: 150, chords: up(CH.A), arr(S) {
          const m = S.mel(MEL.A, { v: 0.88, tp: 1 });
          core(S, m, { lead: 'horn' });
          drive(S, { pat: [12, 0, 7, 0, 8, 0, 7, 0, 12, 0, 7, 0, 13, 12, 8, 7], snare: 'x.-.x.-.x.-.x-xx' });
          power(S, m, { taiko: 'x.x.x..xx.x.x.oo' });
          choirs(S, m, { sing: true, every: 2 });
          const mc = S.tr('L3', 'choir', { key: 'm2', pan: 0.05, send: 0.55, vol: 0.85, vowel: 'a', sex: 'm', voices: 6 });
          mc.mel(K.octave(m, -1), { art: 'sus' });
        }
      },
      D2: {
        bars: 8, bpm: 150, chords: up(CH.A), arr(S) {
          const m = S.mel(MEL.A, { v: 0.9, tp: 1 });
          core(S, m, { lead: 'tpt' });
          S.tr('L0', 'horn', { key: 'h8', pan: -0.2, send: 0.45, vol: 0.8 }).mel(K.octave(m, -1), { art: 'sus' });
          drive(S, { pat: [0, 7, 8, 7, 12, 7, 8, 7, 0, 7, 8, 7, 13, 12, 8, 7], snare: 'x-x-x.-.x-x-x-xx' });
          power(S, m, { tpt: false, noCrash: true, taiko: 'x.x.x.x.x.x.x.oo' });
          choirs(S, m, { sing: true, every: 2 });
        }
      },
      E: {
        bars: 8, bpm: 150, chords: up(CH.B), arr(S) {
          const m = S.mel(MEL.B, { v: 0.85, tp: 1 });
          core(S, null);
          // 小號號角在上面、合唱全開
          S.tr('L0', 'tpt', { key: 'fan', pan: 0.2, send: 0.45, vol: 0.8, lead: true }).mel(K.octave(m, 0), { art: 'marc' });
          S.tr('L0', 'horn', { pan: -0.2, send: 0.45, vol: 0.85 }).mel(K.octave(m, -1), { art: 'sus' });
          drive(S, { pat: [12, 0, 7, 0, 10, 0, 7, 0], snare: 'x.x.x.-.x.x.x-xx' });
          power(S, null, { taiko: 'x.x.x..xx.x.x.oo' });
          S.tr('L2', 'tpt', { key: 'ans', pan: 0.3, send: 0.45, vol: 0.7 }).mel(S.mel(MEL.Bans, { v: 0.9, tp: 1 }), { art: 'marc' });
          choirs(S, m, { sing: true, every: 2 });
        }
      }
    }
  });
})(typeof self !== 'undefined' ? self : globalThis);
