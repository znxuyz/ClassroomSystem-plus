/* ============================================
   Boss 曲(混沌守門者在 songs-warden.js)
   每一位都有自己的主題(A、B,有的有 C)、調性、速度、主奏樂器與節奏;
   守門者(gate)有第二階段:過場後升調、加快、合唱全開(高潮);真身有第三階段。
   L0 主題與和聲 / L1 節奏核心(頑固音型、低音、鼓)/ L2 力量(大鼓、銅管重擊、加倍)/ L3 合唱、高音弦
============================================ */
(function (root) {
  'use strict';
  const D = root.SfxMSongs || require('./songs.js'), K = D.kit || require('./songs-00-kit.js');
  const boss = K.boss;
  // 共用的節奏核心
  const coreRec = (o) => Object.assign({
    bed: [{ inst: 'vla', n: 3, lo: 53, hi: 67, v: 0.42, pan: 0.15, send: 0.35, every: 2 }, { inst: 'vc', n: 2, lo: 41, hi: 53, v: 0.45, pan: 0.3, send: 0.3, every: 2 }],
    bass: { inst: 'cb', pat: 'R:.5:^ R:.5 R:.5 R:.5 R:.5:^ R:.5 R:.5 R:.5', base: 29, hi: 41, v: 0.5, art: 'stac' }
  }, o);

  /* ── 霧影騎士(小 Boss):E 小調、每分鐘 132 拍。附點節奏的騎士號角(E–B–A–G–F#),軍鼓;B 段弦樂唱,F 大調和弦(拿坡里)是霧。 */
  boss('knight', {
    def: { name: '霧影騎士', bpm: 132, bar: 4, key: 'E 小調', desc: '小號與法國號的附點騎士號角 E→B→A→G→F#,小鼓行軍;B 段弦樂在 F 大調(拿坡里)和弦上帶出霧的影子。', space: { t60: 2.4, size: 1.2, damp: 0.4, pre: 0.025, er: [[17, 0.13, -0.5], [33, 0.1, 0.5]] } },
    MEL: {
      A: 'E4:.75 E4:.25 B4:1 A4:.75 G4:.25 F#4:1 | G4:.75 E4:.25 C5:2 B4:1 | A4:.75 F#4:.25 D5:1 C5:.75 B4:.25 A4:1 | B4:3 D#5:1 | E5:.75 B4:.25 G4:1 B4:.75 E5:.25 G5:1 | F#5:.75 E5:.25 C5:1 A4:2 | B4:.75 C5:.25 D#5:1 F#5:1 A5:1 | B5:4',
      B: 'G5:2 E5:2 | D5:2 B4:2 | C5:1 E5:1 A5:2 | G5:4 | E5:2 G5:2 | B5:2 D5:2 | C5:1 A4:1 F5:2 | D#5:4'
    },
    CH: { A: 'Em | C | D | B7 | Em | Am | B | B', B: 'C | G | Am | Em | C | G | F | B' },
    lead: { A: { inst: 'tpt', pan: 0.15, dbl: { inst: 'horn', oct: -1, vol: 0.7, pan: -0.2 } }, B: { inst: 'vln', pan: -0.3, dbl: { inst: 'vla', oct: -1, vol: 0.5 } }, A2: { inst: 'horn', oct: -1, pan: -0.15, opts: { brass: { V: 3 } } } },
    rec: coreRec({
      combat: { drums: [{ inst: 'snare', grid: 'x.-x..x.x.-x.xxx', v: 0.6 }, { inst: 'bassdrum', grid: 'x.......x.......', v: 0.55 }], ost: { inst: 'vln', pat: [12, 7, 12, 7, 15, 12, 7, 12], base: 64, v: 0.42 } },
      intense: { drums: [{ inst: 'taiko', grid: 'x..x..x.x...x...', p: 62, v: 0.7 }], stabs: { inst: 'tbn', beats: [0, 2.5], lo: 45, hi: 62, n: 3 }, double: { inst: 'tpt', oct: 1, max: 86 }, timpGrid: 'x...x...x.x.x...', crash: true },
      climax: { choir: [{ vowel: 'a', sex: 'm', lo: 45, hi: 60, n: 3, v: 0.55 }], double: { inst: 'vln', oct: 1, max: 96 } }
    }),
    extra(S, b) { if (b === 'B') { const f = S.tr('L0', 'flute', { key: 'mist', pan: -0.5, send: 0.7, vol: 0.4 }); f.mel(S.mel('r:4 | r:4 | r:4 | r:2 B5:1 A5:1 | r:4 | r:4 | r:4 | r:2 A5:1 F#5:1', { v: 0.45 })); } }
  });

  /* ── 深淵樹妖:C 小調、每分鐘 96 拍(很重、很慢地走)。低音管與長號在低處:C–D–Eb–G 像樹根往上鑽;木魚像敲樹幹、踏地聲。 */
  boss('treant', {
    def: { name: '深淵樹妖', bpm: 96, bar: 4, key: 'C 小調', desc: '低音管與長號在低處唱 C→D→Eb→G(樹根往上鑽);木魚敲樹幹、踏地聲、男聲合唱;B 段法國號在 Ab 大調上撐開。', space: { t60: 3.0, size: 1.4, damp: 0.6, pre: 0.035, mod: 0.6, er: [[23, 0.14, -0.6], [49, 0.1, 0.5]], warm: 2 }, master: [['lowshelf', 110, 0.7, -3.5], ['peak', 260, 0.8, -2.5], ['peak', 1400, 0.9, 1.5], ['highshelf', 5000, 0.7, 2.5]] },
    MEL: {
      A: 'C3:1.5 D3:.5 Eb3:1 G3:1 | F3:2 D3:1 Bb2:1 | C3:1.5 Eb3:.5 Ab3:1 C4:1 | B3:2 G3:2 | C4:1 Bb3:.5 Ab3:.5 G3:1 Eb3:1 | F3:2 C3:2 | Db3:1 F3:1 Ab3:1 Db4:1 | D3:2 B2:2',
      B: 'C5:2 Eb5:2 | Bb4:2 G4:2 | Ab4:1.5 C5:.5 F5:2 | D5:4 | Eb5:2 C5:2 | Bb4:2 Eb5:2 | C5:1 Ab4:1 F4:2 | B4:2 D5:2'
    },
    CH: { A: 'Cm | Bb | Ab | G | Cm | Fm/Ab | Db | G', B: 'Ab | Eb | Fm | G | Ab | Eb/G | Fm | G7' },
    lead: { A: { inst: 'bassoon', oct: 0, pan: -0.1, dbl: { inst: 'vla', oct: 1, vol: 0.55, pan: 0.15 } }, B: { inst: 'horn', pan: -0.1, opts: { brass: { V: 3 } } }, A2: { inst: 'tbn', oct: 1, pan: 0.1, dbl: { inst: 'bassclar', oct: 0, vol: 0.6 } } },
    rec: coreRec({
      bass: { inst: 'cb', pat: 'R:1:^ R:1 5:1 R:1', base: 28, hi: 40, v: 0.55 },
      combat: { drums: [{ inst: 'woodblock', grid: 'x..x....x.x.....', p: 520, v: 0.55, pan: -0.3 }, { inst: 'stomp', grid: 'x.......x.......', v: 0.7 }, { inst: 'frame', grid: '....x.......x..x', p: 85, v: 0.55 }], ost: { inst: 'vc', pat: [0, 0, 2, 3], base: 36, step: 0.5, v: 0.5, art: 'stac' } },
      intense: { drums: [{ inst: 'odaiko', grid: 'x.......x.......', v: 0.8 }, { inst: 'taiko', grid: '....x.....x.x...', p: 56, v: 0.7 }], stabs: { inst: 'tbn', beats: [0, 3], lo: 40, hi: 58, n: 3 }, double: { inst: 'horn', oct: 1, max: 74 }, timpGrid: 'x.......x.......', crash: true },
      climax: { choir: [{ vowel: 'o', sex: 'm', lo: 40, hi: 55, n: 3, v: 0.6 }, { vowel: 'u', sex: 'f', lo: 60, hi: 72, n: 2, v: 0.45 }], double: { inst: 'vla', oct: 1 } }
    })
  });

  /* ── 潮汐鯨王:Bb 小調、6/8、每分鐘 120 拍。法國號的「鯨歌」從 F 往上滑到 Bb;弦樂像浪一樣往上湧。 */
  boss('whale', {
    def: { name: '潮汐鯨王', bpm: 120, bar: 3, key: 'Bb 小調', desc: '獨奏法國號的鯨歌 F→Bb→Db(滑上去),6/8 拍浪湧的弦樂琶音;B 段小提琴在高處、豎琴與鐘琴像浪花。', space: { t60: 3.6, size: 1.5, damp: 0.45, pre: 0.035, mod: 1.4, modRate: 0.3, er: [[29, 0.11, -0.5], [61, 0.08, 0.5]] } },
    MEL: {
      A: 'F4:1.5 Bb4:1.5 | Db5:2 Bb4:1 | Ab4:1.5 F4:1 Db4:.5 | Eb4:3 | F4:1 Bb4:.5 Db5:1.5 | Gb5:1.5 Eb5:1.5 | F5:2 Eb5:.5 C5:.5 | A4:3',
      B: 'Bb5:1.5 Ab5:1 Gb5:.5 | F5:3 | Gb5:1 Bb5:.5 Eb6:1.5 | Db6:3 | Bb5:1.5 Gb5:1.5 | Ab5:1 F5:.5 Db5:1.5 | Eb5:1 Gb5:.5 Bb5:1.5 | A5:3'
    },
    CH: { A: 'Bbm | Gb | Db | Ab | Bbm | Ebm | F | F', B: 'Gb | Db | Ebm | Bbm | Gb | Db/F | Ebm | F' },
    lead: { A: { inst: 'soloHorn', pan: -0.1, glide: 3 }, B: { inst: 'vln', pan: -0.3, dbl: { inst: 'glock', oct: 0, vol: 0.35, pan: 0.4 } }, A2: { inst: 'horn', oct: 0, pan: 0.1, opts: { brass: { V: 3 } }, dbl: { inst: 'vc', oct: -1, vol: 0.6 } } },
    rec: coreRec({
      bass: { inst: 'cb', pat: 'R:1.5 5:1.5', base: 34, hi: 46, v: 0.5 },
      arp: { inst: 'harp', idx: [0, 1, 2, 3, 2, 1], step: 0.5, n: 4, lo: 53, hi: 77, v: 0.4, dur: 1.5 },
      amb: 'water', ambVol: 0.6,
      combat: { drums: [{ inst: 'tom', grid: 'x.-o.-x.-o-o', step: 0.5, p: 90, v: 0.65 }, { inst: 'bassdrum', grid: 'x.....x.....', step: 0.5, v: 0.5 }], ost: { inst: 'vln', pat: [0, 7, 12, 15, 12, 7], base: 58, step: 0.5, v: 0.42 } },
      intense: { drums: [{ inst: 'taiko', grid: 'x..o..x..o.o', step: 0.5, p: 58, v: 0.75 }], stabs: { inst: 'tbn', beats: [0, 1.5], lo: 46, hi: 62, n: 3 }, double: { inst: 'tpt', oct: 0, max: 84 }, timpGrid: 'x.....o.....', timpStep: 0.5, crash: true },
      climax: { choir: [{ vowel: 'o', sex: 'm', lo: 41, hi: 56, n: 3, v: 0.55 }, { vowel: 'a', sex: 'f', lo: 61, hi: 77, n: 3, v: 0.5 }], double: { inst: 'vln', oct: 1, max: 96 } }
    })
  });

  /* ── 沉鐘守門者(兩階段):D 小調、每分鐘 126 拍。大鐘 D–A–F–D 的鐘聲動機;管風琴;第二階段升到 Eb 小調。 */
  boss('bellwarden', {
    phases: 2, up: 1,
    def: { name: '沉鐘守門者', bpm: 126, bar: 4, key: 'D 小調 → Eb 小調', desc: '沉在水底的大鐘敲 D→A→F→D,法國號接著唱主題;管風琴、合唱;第二階段升半音到 Eb 小調、合唱唱主題。', space: { t60: 3.4, size: 1.5, damp: 0.4, pre: 0.035, mod: 0.8, er: [[25, 0.12, -0.5], [53, 0.1, 0.5]] } },
    MEL: {
      A: 'D4:2 A4:1 F4:1 | E4:1 F4:1 G4:2 | F4:1.5 D4:.5 Bb4:2 | A4:4 | D5:2 C5:1 A4:1 | Bb4:1.5 A4:.5 G4:2 | G4:1 Bb4:1 Eb5:2 | C#5:4',
      B: 'Bb4:2 D5:2 | A4:4 | G4:2 Bb4:1 Eb5:1 | D5:4 | Bb4:2 G5:2 | F5:2 D5:2 | Eb5:1 D5:1 Bb4:2 | C#5:4'
    },
    CH: { A: 'Dm | Dm/C | Bb | A | Dm | Gm | Eb | A', B: 'Gm | Dm | Eb | Bb | Gm | Dm | Eb | A7' },
    lead: { A: { inst: 'horn', pan: -0.1, opts: { brass: { V: 3 } } }, B: { inst: 'choir', pan: 0, opts: { vowel: 'a', sex: 'f', voices: 6 }, dbl: { inst: 'horn', oct: -1, vol: 0.6 } }, A2: { inst: 'tpt', pan: 0.15, dbl: { inst: 'organ', oct: -1, vol: 0.5 } }, D: { inst: 'horn', pan: -0.1, opts: { brass: { V: 3 } }, dbl: { inst: 'tpt', oct: 0, vol: 0.6, pan: 0.2 } } },
    rec: coreRec({
      bed: [{ inst: 'organ', n: 3, lo: 50, hi: 65, v: 0.38, send: 0.5, every: 4 }, { inst: 'vc', n: 2, lo: 41, hi: 53, v: 0.42, pan: 0.3, send: 0.3, every: 2 }],
      combat: { drums: [{ inst: 'snare', grid: '..-.x..-..-.x.--', v: 0.55 }, { inst: 'tom', grid: 'x.....x...x.....', p: 92, v: 0.6 }], ost: { inst: 'vln', pat: [12, 0, 7, 0, 8, 0, 7, 0], base: 62, v: 0.45 } },
      intense: { drums: [{ inst: 'taiko', grid: 'x..x..x.x...x.o.', p: 58, v: 0.8 }, { inst: 'bassdrum', grid: 'x.......x.......', v: 0.65 }], stabs: { inst: 'tbn', beats: [0, 1.5, 3], lo: 41, hi: 58, n: 3 }, double: { inst: 'tpt', oct: 0, max: 86 }, timpGrid: 'x...o...x.o.o...', crash: true },
      climax: { choir: [{ vowel: 'a', sex: 'f', lo: 62, hi: 79, n: 3, v: 0.55 }, { vowel: 'o', sex: 'm', lo: 43, hi: 58, n: 3, v: 0.6 }], double: { inst: 'vln', oct: 1, max: 96 } }
    }),
    rec2: { combat: { drums: [{ inst: 'snare', grid: 'x.-.x.-.x.-.x-xx', v: 0.6 }, { inst: 'tom', grid: 'x...x.x...x.x...', p: 92, v: 0.65 }], ost: { inst: 'vln', pat: [12, 0, 7, 0, 8, 0, 7, 0, 12, 0, 7, 0, 13, 12, 8, 7], base: 62, v: 0.48 } } },
    extra(S, b) {
      const bell = S.tr('L0', 'bigbell', { key: 'toll', pan: -0.2, send: 0.7, vol: 0.55 });
      if (b === 'I' || b === 'T2') { bell.note(0, 6, 38, 0.7); return; }
      // 每兩小節敲一次鐘(那一刻的根音)
      for (let bar = 0; bar < S.bars; bar += 2) { const c = S.chordAt(bar * S.barLen).c; bell.note(bar * S.barLen, 6, 36 + ((c.root - 36) % 12 + 12) % 12, 0.55); }
    }
  });

  /* ── 大鐘匠:G 小調、7/8 拍(2+2+3)、每分鐘 150 拍。像一座壞掉的大鐘一直少一拍;木琴、撥奏、齒輪。 */
  boss('clockmaster', {
    bars: 8,
    def: { name: '大鐘匠', bpm: 150, bar: 3.5, key: 'G 小調(7/8 拍)', desc: '7/8 拍(2+2+3)的主題 G→D→C→Bb→A,像壞掉的大鐘少一拍;木琴與撥奏弦樂的齒輪、鐵砧;B 段小號在 Eb 大調上吹。', space: { t60: 2.0, size: 1.1, damp: 0.4, pre: 0.02, er: [[11, 0.15, -0.5], [23, 0.12, 0.5]] } },
    MEL: {
      A: 'G4:1 D5:1 C5:.5 Bb4:.5 A4:.5 | Bb4:1 G4:1 D4:1.5 | Eb4:1 G4:1 C5:.5 Bb4:.5 G4:.5 | F#4:2 D4:1.5 | G4:1 Bb4:1 D5:.5 F5:.5 Eb5:.5 | D5:1 C5:1 A4:1.5 | Bb4:.5 C5:.5 D5:1 Eb5:1 F#5:.5 | G5:3.5',
      B: 'Bb4:1 Eb5:1 G5:1.5 | F5:1.5 D5:2 | Eb5:1 G5:1 C6:1.5 | A5:3.5 | G5:1 Bb5:1 Eb6:1.5 | D6:1.5 F5:2 | G5:1 Eb5:1 C5:1.5 | F#5:3.5'
    },
    CH: { A: 'Gm | Gm | Cm | D | Gm | F | Eb | D', B: 'Eb | Bb | Cm | D | Eb | Bb/D | Cm | D7' },
    lead: { A: { inst: 'xylo', oct: 0, pan: 0.2, dbl: { inst: 'clar', oct: 0, vol: 0.7, pan: -0.2 } }, B: { inst: 'tpt', pan: 0.15 }, A2: { inst: 'bassoon', oct: -1, pan: -0.15, dbl: { inst: 'pizz', oct: 0, vol: 0.6 } } },
    rec: coreRec({
      bass: { inst: 'pizz', pat: 'R:1 5:1 R:.5 5:.5 8:.5', base: 31, hi: 43, v: 0.6 },
      arp: { inst: 'marimba', idx: [0, 2, 1, 3, 0, 2, 3], step: 0.5, n: 4, lo: 55, hi: 74, v: 0.35, dur: 0.5 },
      amb: 'clock', ambVol: 0.4,
      combat: { drums: [{ inst: 'snare', grid: 'x.-.x.-.x.-.-x', v: 0.55 }, { inst: 'gear', grid: '....x.......x.', v: 0.5, pan: 0.5 }, { inst: 'woodblock', grid: 'x...x...x.....', p: 1000, v: 0.5, pan: -0.4 }], ost: { inst: 'vln', pat: [12, 7, 3, 7, 12, 7, 3], base: 55, step: 0.5, v: 0.4, art: 'stac' } },
      intense: { drums: [{ inst: 'anvil', grid: 'x...x...x.....', p: 1050, v: 0.5, pan: 0.3 }, { inst: 'taiko', grid: 'x...x...x.x.x.', p: 60, v: 0.75 }], stabs: { inst: 'tbn', beats: [0, 1, 2], lo: 46, hi: 62, n: 3, art: 'stac' }, double: { inst: 'horn', oct: 0, art: 'marc' }, timpGrid: 'x...x...x.....', crash: true },
      climax: { choir: [{ vowel: 'a', sex: 'm', lo: 45, hi: 60, n: 3, v: 0.55 }], double: { inst: 'tpt', oct: 1, max: 86 } }
    })
  });

  /* ── 萬機守門者(兩階段):C 小調、每分鐘 152 拍。工業感:鐵砧與機械的十六分音符,銅管的重複動機 C–C–G–C–D–Eb;第二階段升到 C# 小調。 */
  boss('mechwarden', {
    phases: 2, up: 1,
    def: { name: '萬機守門者', bpm: 152, bar: 4, key: 'C 小調 → C# 小調', desc: '銅管的機械動機 C-C-G-C-D-Eb 一直往上換檔;鐵砧、齒輪、弦樂十六分音符;B 段合唱;第二階段升半音加快。', space: { t60: 2.3, size: 1.2, damp: 0.42, pre: 0.02, er: [[13, 0.15, -0.5], [27, 0.12, 0.5]] } },
    MEL: {
      A: 'C5:.5 C5:.5 G4:1 C5:.5 D5:.5 Eb5:1 | Eb5:.5 D5:.5 C5:1 Ab4:2 | Bb4:.5 Bb4:.5 F4:1 Bb4:.5 C5:.5 D5:1 | D5:.5 C5:.5 B4:1 G4:2 | C5:.5 Eb5:.5 G5:1 F5:.5 Eb5:.5 D5:1 | Eb5:1 C5:1 Ab4:2 | F4:.5 Ab4:.5 C5:1 F5:1 Eb5:1 | D5:2 B4:2',
      B: 'Ab4:2 C5:2 | G4:4 | F4:2 Ab4:1 Db5:1 | B4:4 | C5:2 F5:2 | Eb5:2 G4:2 | Ab4:1 Bb4:1 Db5:2 | D5:4'
    },
    CH: { A: 'Cm | Ab | Bb | G | Cm | Ab | Fm | G', B: 'Fm | Cm | Db | G | Fm | Cm/Eb | Db | G7' },
    lead: { A: { inst: 'tpt', pan: 0.15, dbl: { inst: 'horn', oct: -1, vol: 0.75, pan: -0.15 } }, B: { inst: 'choir', pan: 0, opts: { vowel: 'a', sex: 'm', voices: 6 }, dbl: { inst: 'tbn', oct: -1, vol: 0.6 } }, A2: { inst: 'horn', oct: -1, pan: -0.15, opts: { brass: { V: 3 } } } },
    rec: coreRec({
      combat: { drums: [{ inst: 'snare', grid: 'x.-.x.-.x.-.x-xx', v: 0.55 }, { inst: 'gear', grid: '..x...x...x...x.', v: 0.45, pan: -0.5 }, { inst: 'bassdrum', grid: 'x...x...x...x...', v: 0.55 }], ost: { inst: 'vln', pat: [12, 0, 7, 0, 12, 0, 8, 7], base: 60, v: 0.45 } },
      intense: { drums: [{ inst: 'anvil', grid: 'x.......x...x...', p: 880, v: 0.55, pan: 0.3 }, { inst: 'taiko', grid: 'x.x.x...x.x.x.oo', p: 58, v: 0.75 }], stabs: { inst: 'tbn', beats: [0, 0.5, 2, 3.5], lo: 41, hi: 58, n: 3, art: 'stac' }, double: { inst: 'tpt', oct: 0, max: 86 }, timpGrid: 'x...x...x...x.x.', crash: true },
      climax: { choir: [{ vowel: 'a', sex: 'f', lo: 62, hi: 79, n: 3, v: 0.55 }, { vowel: 'a', sex: 'm', lo: 43, hi: 58, n: 3, v: 0.6 }], double: { inst: 'vln', oct: 1, max: 96 } }
    }),
    rec2: { combat: { drums: [{ inst: 'snare', grid: 'x-x-x.-.x-x-x-xx', v: 0.6 }, { inst: 'gear', grid: 'x.x...x.x.x...x.', v: 0.5, pan: -0.5 }, { inst: 'bassdrum', grid: 'x.x.x...x.x.x...', v: 0.6 }] } }
  });

  /* ── 菌菇女王:A 小調、很快的怪誕圓舞曲(3/4、每分鐘 168 拍)。低音號與撥奏的「蹦-恰-恰」,弱音小號與雙簧管唱;女高音「嗚」在上面飄。 */
  boss('mushqueen', {
    bars: 16,
    def: { name: '菌菇女王', bpm: 168, bar: 3, key: 'A 小調(圓舞曲)', desc: '怪誕的快圓舞曲:弱音小號唱 E→C→A→E、G# 的導音很尖;低音號與撥奏「蹦-恰-恰」,鐘琴與女高音在上面飄。', space: { t60: 2.6, size: 1.2, damp: 0.5, pre: 0.025, mod: 1.2, er: [[17, 0.12, -0.5], [37, 0.1, 0.5]] } },
    MEL: {
      A: 'E5:2 C5:1 | A4:2 E4:1 | F4:1 G#4:1 B4:1 | D5:3 | C5:2 B4:1 | A4:2 C5:1 | B4:1 G#4:1 E4:1 | A4:3 | A5:2 G5:1 | F5:2 D5:1 | E5:1 G#5:1 B5:1 | D6:3 | C6:2 A5:1 | F5:2 D5:1 | E5:1 B4:1 G#4:1 | A4:3',
      B: 'F5:3 | D5:2 F5:1 | E5:3 | C5:2 E5:1 | D5:1 B4:1 G#4:1 | E4:3 | A4:1 C5:1 E5:1 | G5:2 C#5:1 | D5:2 F5:1 | A5:3 | G5:2 E5:1 | F5:2 C5:1 | D5:1 F5:1 Bb5:1 | G#5:3 | A5:2 E5:1 | A4:3'
    },
    CH: { A: 'Am | Am | E7/B | E7 | Am/C | Am | E7 | Am | F | Dm | E7 | E7 | Am | Dm | E7 | Am', B: 'Dm | Dm | Am | Am | E7 | E7 | Am | A7 | Dm | Dm | Am/C | F | Bb | E7 | Am | Am' },
    lead: { A: { inst: 'muted', pan: 0.15, dbl: { inst: 'oboe', oct: 0, vol: 0.6, pan: -0.2 } }, B: { inst: 'vln', pan: -0.3, dbl: { inst: 'glock', oct: 0, vol: 0.35, pan: 0.4 } }, A2: { inst: 'accordion', oct: 0, pan: -0.1, dbl: { inst: 'muted', oct: 0, vol: 0.5, pan: 0.2 } } },
    rec: coreRec({
      bed: [{ inst: 'vla', n: 2, lo: 57, hi: 69, v: 0.36, pan: 0.15, send: 0.4, art: 'trem' }],
      bass: { inst: 'tuba', pat: "R:1 r:2", base: 33, hi: 45, v: 0.6 },
      arp: { inst: 'pizz', idx: ['.', 0, 1], step: 1, n: 3, lo: 55, hi: 67, v: 0.5, dur: 0.5 },
      haze: { vowel: 'u', sex: 'f', lo: 69, hi: 81, v: 0.3, n: 2 },
      combat: { drums: [{ inst: 'bassdrum', grid: 'x.....', step: 0.5, v: 0.55 }, { inst: 'tamb', grid: '..x.x.', step: 0.5, v: 0.45, pan: 0.4 }], ost: { inst: 'clar', pat: [12, 15, 19, 15, 12, 11], base: 57, step: 0.5, v: 0.4, art: 'stac' } },
      intense: { drums: [{ inst: 'taiko', grid: 'x.....x.....', step: 0.5, p: 62, v: 0.7 }, { inst: 'snare', grid: '..x.x...x.x.', step: 0.5, v: 0.5 }], stabs: { inst: 'tbn', beats: [1, 2], lo: 48, hi: 62, n: 3, art: 'stac', d: 0.4 }, double: { inst: 'tpt', oct: 0, max: 86 }, crash: true },
      climax: { choir: [{ vowel: 'a', sex: 'f', lo: 64, hi: 81, n: 3, v: 0.55 }], double: { inst: 'vln', oct: 1, max: 98 } }
    })
  });

  /* ── 孢林守門者(兩階段):E 弗里吉亞、每分鐘 118 拍。杜杜克的部落旋律 E–F–G–F–E,手鼓;B 段合唱的安達盧西亞進行;第二階段升到 F 弗里吉亞。 */
  boss('sporewarden', {
    phases: 2, up: 1,
    def: { name: '孢林守門者', bpm: 118, bar: 4, key: 'E 弗里吉亞 → F 弗里吉亞', desc: '杜杜克與法國號的部落旋律 E→F→G→F→E(F 是弗里吉亞的苦),手鼓與框鼓;B 段合唱走安達盧西亞進行 Am-G-F-E;第二階段升半音。', space: { t60: 3.2, size: 1.4, damp: 0.55, pre: 0.03, mod: 1.2, er: [[19, 0.12, -0.6], [41, 0.1, 0.5]], warm: 1.5 } },
    MEL: {
      A: 'E4:1.5 F4:.5 G4:1 F4:1 | E4:2 C5:1 A4:1 | B4:1.5 C5:.5 B4:1 G4:1 | A4:2 F4:2 | G4:1 E4:1 C5:1 B4:1 | A4:1.5 C5:.5 F5:2 | E5:2 B4:2 | D#5:4',
      B: 'C5:2 E5:2 | D5:2 B4:2 | C5:1 A4:1 F4:2 | G#4:4 | A4:2 C5:1 E5:1 | D5:2 G5:2 | F5:1 E5:1 C5:2 | B4:2 G#4:2'
    },
    CH: { A: 'Em | F | Em | Dm | C | F | Em | B7', B: 'Am | G | F | E | Am | G | F | E' },
    lead: { A: { inst: 'duduk', pan: -0.1, glide: 2, dbl: { inst: 'horn', oct: 0, vol: 0.6, pan: 0.2 } }, B: { inst: 'choir', pan: 0, opts: { vowel: 'a', sex: 'f', voices: 6 }, dbl: { inst: 'choir', oct: -1, vol: 0.8, opts: { vowel: 'o', sex: 'm', voices: 5 } } }, A2: { inst: 'shaku', oct: 1, pan: -0.15, glide: 2, dbl: { inst: 'horn', oct: 0, vol: 0.6 } } },
    rec: coreRec({
      amb: 'marsh', ambVol: 0.5,
      combat: { drums: [{ inst: 'dum', grid: 'x..x..x...x.x...', v: 0.65 }, { inst: 'tek', grid: '..x.x..x.x..x.xx', v: 0.45 }, { inst: 'frame', grid: 'x.......x...x...', p: 100, v: 0.5 }], ost: { inst: 'vc', pat: [0, 1, 0, 3, 0, 1, 7, 1], base: 40, v: 0.5 } },
      intense: { drums: [{ inst: 'taiko', grid: 'x..x..x.x..x..x.', p: 60, v: 0.75 }, { inst: 'frameSlap', grid: '....x.......x...', v: 0.5 }], stabs: { inst: 'tbn', beats: [0, 1.5, 3], lo: 40, hi: 58, n: 3 }, double: { inst: 'tpt', oct: 1, max: 84 }, timpGrid: 'x..x..x.........', crash: true },
      climax: { choir: [{ vowel: 'a', sex: 'f', lo: 64, hi: 79, n: 3, v: 0.55 }, { vowel: 'o', sex: 'm', lo: 40, hi: 55, n: 3, v: 0.6 }], double: { inst: 'vln', oct: 1, max: 94 } }
    }),
    rec2: { combat: { drums: [{ inst: 'dum', grid: 'x.xx..x.x.xx..x.', v: 0.7 }, { inst: 'tek', grid: '.xx.x.xx.x..xxxx', v: 0.5 }, { inst: 'frame', grid: 'x...x...x...x...', p: 100, v: 0.55 }] } }
  });

  /* ── 雷鼓獸:B 小調、每分鐘 146 拍。以鼓為主角:太鼓群、大太鼓、雷聲;法國號的「吼」B–B–(休)–B–D–F#。 */
  boss('drumbeast', {
    def: { name: '雷鼓獸', bpm: 146, bar: 4, key: 'B 小調', desc: '鼓是主角:太鼓群、大太鼓、雷聲一直打;法國號的吼聲 B-B-(停)-B-D-F#;B 段小號在 G 大調上吹開。', space: { t60: 2.6, size: 1.35, damp: 0.42, pre: 0.025, er: [[19, 0.14, -0.5], [41, 0.1, 0.5]] }, mixT: { 'L0:perc': -4, 'L1:perc': -2.5, 'L2:perc': -1.5 } },
    MEL: {
      A: 'B3:.5 B3:.5 r:.5 B3:.5 D4:1 F#4:1 | E4:1 D4:1 C#4:1 A3:1 | B3:.5 B3:.5 r:.5 D4:.5 G4:1 B4:1 | A4:2 E4:2 | F#4:.5 F#4:.5 r:.5 A4:.5 B4:1 D5:1 | C#5:1 B4:1 G4:2 | F#4:1 A#4:1 C#5:1 E5:1 | F#5:4',
      B: 'D5:1.5 B4:.5 G4:2 | F#4:1.5 A4:.5 D5:2 | E5:1 G5:1 B5:2 | A#5:4 | B5:1.5 G5:.5 D5:2 | A5:1.5 F#5:.5 D5:2 | G5:1 E5:1 B4:2 | C#5:2 E5:2'
    },
    CH: { A: 'Bm | Bm | G | A | Bm | Em | F# | F#', B: 'G | D | Em | F# | G | D/F# | Em | F#7' },
    lead: { A: { inst: 'horn', oct: 1, pan: -0.1, opts: { brass: { V: 3 } }, dbl: { inst: 'tbn', oct: 0, vol: 0.7, pan: 0.2 } }, B: { inst: 'tpt', pan: 0.15, dbl: { inst: 'horn', oct: -1, vol: 0.6 } }, A2: { inst: 'tbn', oct: 1, pan: 0.15, dbl: { inst: 'tuba', oct: 0, vol: 0.6 } } },
    rec: coreRec({
      bed: [{ inst: 'vc', n: 2, lo: 41, hi: 53, v: 0.45, pan: 0.3, send: 0.3, every: 2 }],
      bass: { inst: 'cb', pat: 'R:.5:^ R:.5 r:.5 R:.5 R:.5:^ R:.5 r:.5 R:.5', base: 35, hi: 47, v: 0.55, art: 'stac' },
      amb: 'storm', ambVol: 0.5,
      combat: { drums: [{ inst: 'taiko', grid: 'x..x..x.x..x..x.', p: 62, v: 0.8 }, { inst: 'taikoKa', grid: '..x...x...x.x.x.', v: 0.5 }, { inst: 'odaiko', grid: 'x...............', v: 0.75 }], ost: { inst: 'vla', pat: [0, 0, 7, 0, 0, 0, 10, 12], base: 47, v: 0.45 } },
      intense: { drums: [{ inst: 'taiko', grid: 'xxx.x.x.xxx.x.xx', p: 70, v: 0.7, pan: 0.3 }, { inst: 'tom', grid: '........x.x.xxxx', p: 100, v: 0.65, pan: -0.3 }], stabs: { inst: 'tbn', beats: [0, 1.5, 3], lo: 42, hi: 59, n: 3 }, double: { inst: 'tpt', oct: 0, max: 86 }, timpGrid: 'x..x..x.x.......', crash: true },
      climax: { choir: [{ vowel: 'a', sex: 'm', lo: 42, hi: 59, n: 3, v: 0.6 }], double: { inst: 'vln', oct: 1, max: 96 } }
    }),
    extra(S, b) { if (b !== 'I') { const t = S.tr('L2', 'thunder', { pan: -0.4, send: 0.6, vol: 0.5 }); t.hit(0, 0.8, { drum: 'thunder' }); } }
  });

  /* ── 天穹守門者(兩階段):D 利底亞(G#)的英雄調、每分鐘 134 拍。小提琴與法國號往天上飛:A–D–E–F#–G#;B 段合唱借 Bb(bVI);第二階段升到 E。 */
  boss('skywarden', {
    phases: 2, up: 2,
    def: { name: '天穹守門者', bpm: 134, bar: 4, key: 'D 利底亞 → E 利底亞', desc: '小提琴與法國號往天上飛的主題 A→D→E→F#→G#(利底亞);B 段合唱在 Bb 大調(bVI)上撐開天空;第二階段升全音。', space: { t60: 3.2, size: 1.55, damp: 0.3, pre: 0.035, mod: 0.6, er: [[23, 0.11, -0.5], [47, 0.1, 0.5]], lp: 10000 } },
    MEL: {
      A: 'A4:1 D5:1.5 E5:.5 F#5:1 | G#5:3 E5:1 | F#5:1 A5:1.5 B5:.5 A5:1 | G#5:2 B5:2 | D6:1.5 C#6:.5 B5:1 F#5:1 | G5:2 B5:2 | A5:1.5 G5:.5 F#5:1 E5:1 | E5:2 C#5:2',
      B: 'D5:2 F#5:2 | G5:2 D5:2 | F#5:2 A5:2 | E5:4 | F#5:2 B5:2 | D6:2 B5:2 | D6:1 C6:1 Bb5:2 | A5:4'
    },
    CH: { A: 'D | E/D | D | E/D | Bm | G | Em | A', B: 'Bm | G | D | A | Bm | G | Bb | A' },
    lead: { A: { inst: 'vln', pan: -0.3, dbl: { inst: 'horn', oct: -1, vol: 0.75, pan: 0.15 } }, B: { inst: 'choir', pan: 0, opts: { vowel: 'a', sex: 'f', voices: 6 }, dbl: { inst: 'tpt', oct: -1, vol: 0.5 } }, A2: { inst: 'tpt', pan: 0.2, dbl: { inst: 'vln', oct: 0, vol: 0.6 } } },
    rec: coreRec({
      arp: { inst: 'harp', idx: [0, 1, 2, 3, '0+', 3, 2, 1], step: 0.5, n: 4, lo: 55, hi: 79, v: 0.38, dur: 1 },
      combat: { drums: [{ inst: 'snare', grid: '....x.......x.-x', v: 0.5 }, { inst: 'tom', grid: 'x.....x...x.....', p: 95, v: 0.6 }], ost: { inst: 'vln', pat: [12, 7, 12, 14, 12, 7, 12, 16], base: 62, v: 0.42 } },
      intense: { drums: [{ inst: 'taiko', grid: 'x..x..x.x...x.o.', p: 62, v: 0.75 }, { inst: 'bassdrum', grid: 'x.......x.......', v: 0.6 }], stabs: { inst: 'tbn', beats: [0, 2.5], lo: 45, hi: 62, n: 3 }, double: { inst: 'tpt', oct: 0, max: 88 }, timpGrid: 'x...o...x.o.o...', crash: true },
      climax: { choir: [{ vowel: 'a', sex: 'f', lo: 64, hi: 81, n: 3, v: 0.55 }, { vowel: 'a', sex: 'm', lo: 45, hi: 60, n: 3, v: 0.55 }], double: { inst: 'vln', oct: 1, max: 100 } }
    }),
    rec2: { combat: { drums: [{ inst: 'snare', grid: 'x.-.x.-.x.-.x-xx', v: 0.55 }, { inst: 'tom', grid: 'x...x.x...x.x...', p: 95, v: 0.65 }] } }
  });

  /* ── 星辰鴞賢者:F# 小調、6/8、每分鐘 138 拍。長笛與鋼片琴的星象琶音、C#→F#→G#→A;B 段合唱在 G 大調(bII)上像夜空翻開。 */
  boss('owlsage', {
    def: { name: '星辰鴞賢者', bpm: 138, bar: 3, key: 'F# 小調(6/8)', desc: '長笛與鋼片琴的星象旋律 C#→F#→G#→A,豎琴與水晶 6/8 琶音;B 段合唱在 G 大調(bII)上像夜空翻開。', space: { t60: 3.8, size: 1.5, damp: 0.35, pre: 0.04, mod: 1.0, er: [[31, 0.1, -0.6], [67, 0.08, 0.6]], lp: 10000 } },
    MEL: {
      A: 'C#5:1.5 F#5:1 G#5:.5 | A5:1.5 F#5:1.5 | D5:1 F#5:.5 B5:1.5 | G#5:1.5 F5:1.5 | F#5:1 A5:.5 C#6:1.5 | E6:1.5 C#6:1 A5:.5 | B5:1 D6:.5 F#6:1.5 | F6:3',
      B: 'F#5:3 | G#5:3 | E5:1.5 G#5:1.5 | A5:3 | F#5:1.5 A5:1.5 | B5:1.5 G#5:1.5 | B5:1.5 D6:1.5 | C#6:3'
    },
    CH: { A: 'F#m | D | Bm | C# | F#m | A | Bm | C#', B: 'D | E | C#m | F#m | D | E | G | C#' },
    lead: { A: { inst: 'flute', pan: -0.2, dbl: { inst: 'celesta', oct: 0, vol: 0.55, pan: 0.3 } }, B: { inst: 'choir', oct: -1, pan: 0, opts: { vowel: 'o', sex: 'f', voices: 6 }, dbl: { inst: 'vln', oct: -1, vol: 0.55 } }, A2: { inst: 'oboe', oct: -1, pan: -0.15, dbl: { inst: 'crystal', oct: 0, vol: 0.45, pan: 0.3 } } },
    rec: coreRec({
      arp: { inst: 'harp', idx: [0, 1, 2, 3, 2, 1], step: 0.5, n: 4, lo: 54, hi: 78, v: 0.4, dur: 1.5 },
      spark: { inst: 'crystal', idx: ['.', '.', '3', '.', '.', '2+'], step: 0.5, lo: 78, hi: 92, v: 0.25 },
      bass: { inst: 'cb', pat: 'R:1.5 5:1.5', base: 30, hi: 42, v: 0.5 },
      amb: 'cosmos', ambVol: 0.5,
      combat: { drums: [{ inst: 'frame', grid: 'x.-o.-x.-o-o', step: 0.5, p: 100, v: 0.6 }, { inst: 'triangle', grid: '...x.....x..', step: 0.5, v: 0.3, pan: 0.5 }], ost: { inst: 'vla', pat: [0, 7, 12, 7, 15, 12], base: 54, step: 0.5, v: 0.42 } },
      intense: { drums: [{ inst: 'taiko', grid: 'x..o..x..o.o', step: 0.5, p: 60, v: 0.75 }], stabs: { inst: 'tbn', beats: [0, 1.5], lo: 46, hi: 62, n: 3 }, double: { inst: 'horn', oct: -1 }, timpGrid: 'x.....o.....', timpStep: 0.5, crash: true },
      climax: { choir: [{ vowel: 'a', sex: 'f', lo: 64, hi: 81, n: 3, v: 0.55 }, { vowel: 'o', sex: 'm', lo: 42, hi: 57, n: 3, v: 0.55 }], double: { inst: 'vln', oct: 0, max: 100 } }
    })
  });

  /* ── 星門守門者(兩階段):C# 小調、每分鐘 142 拍。宇宙感:玻璃和聲墊、水晶琶音、合唱;法國號與小號 C#–G#–C#–E–G#;第二階段升到 D 小調。 */
  boss('starwarden', {
    phases: 2, up: 1,
    def: { name: '星門守門者', bpm: 142, bar: 4, key: 'C# 小調 → D 小調', desc: '法國號與小號的星門主題 C#→G#→C#→E→G#;玻璃和聲墊、水晶琶音、合唱;B 段合唱;第二階段升半音、全合唱唱主題。', space: { t60: 3.6, size: 1.6, damp: 0.3, pre: 0.04, mod: 1.2, er: [[29, 0.1, -0.6], [61, 0.09, 0.6]], lp: 11000 } },
    MEL: {
      A: 'C#5:1 G#4:.5 C#5:.5 E5:1 G#5:1 | A5:2 E5:2 | G#5:1 E5:.5 B4:.5 E5:2 | D#5:2 F#5:2 | E5:1 C#5:.5 E5:.5 G#5:1 C#6:1 | A5:2 F#5:2 | F#5:1 A5:1 D6:2 | C6:2 G#5:2',
      B: 'C#5:2 E5:2 | B4:4 | A4:2 C#5:1 F#5:1 | F5:4 | E5:2 A5:2 | G#5:2 B5:2 | A5:1 F#5:1 D5:2 | D#5:2 C5:2'
    },
    CH: { A: 'C#m | A | E | B | C#m | F#m | D | G#', B: 'A | E/G# | F#m | C# | A | E/G# | D | G#7' },
    lead: { A: { inst: 'horn', pan: -0.15, opts: { brass: { V: 3 } }, dbl: { inst: 'tpt', oct: 0, vol: 0.55, pan: 0.2 } }, B: { inst: 'choir', pan: 0, opts: { vowel: 'a', sex: 'f', voices: 6 }, dbl: { inst: 'vln', oct: 0, vol: 0.5 } }, A2: { inst: 'vln', pan: -0.3, dbl: { inst: 'crystal', oct: 0, vol: 0.4, pan: 0.4 } } },
    rec: coreRec({
      bed: [{ inst: 'glasspad', n: 3, lo: 56, hi: 70, v: 0.36, send: 0.6, every: 4 }, { inst: 'vc', n: 2, lo: 41, hi: 53, v: 0.45, pan: 0.3, send: 0.3, every: 2 }],
      arp: { inst: 'crystal', idx: [0, 2, 1, 3, 2, '0+', 3, 1], step: 0.5, n: 4, lo: 68, hi: 86, v: 0.32, dur: 0.5 },
      amb: 'cosmos', ambVol: 0.5,
      combat: { drums: [{ inst: 'snare', grid: '..-.x..-..-.x.--', v: 0.55 }, { inst: 'tom', grid: 'x.....x...x.....', p: 92, v: 0.6 }], ost: { inst: 'vln', pat: [12, 0, 7, 0, 10, 0, 7, 0], base: 61, v: 0.45 } },
      intense: { drums: [{ inst: 'taiko', grid: 'x..x..x.x...x.o.', p: 58, v: 0.8 }, { inst: 'bassdrum', grid: 'x.......x.......', v: 0.6 }], stabs: { inst: 'tbn', beats: [0, 1.5, 3], lo: 41, hi: 58, n: 3 }, double: { inst: 'tpt', oct: 0, max: 86 }, timpGrid: 'x...o...x.o.o...', crash: true },
      climax: { choir: [{ vowel: 'a', sex: 'f', lo: 61, hi: 80, n: 3, v: 0.55 }, { vowel: 'o', sex: 'm', lo: 42, hi: 57, n: 3, v: 0.6 }], double: { inst: 'vln', oct: 1, max: 98 } }
    }),
    rec2: { combat: { drums: [{ inst: 'snare', grid: 'x.-.x.-.x.-.x-xx', v: 0.6 }, { inst: 'tom', grid: 'x...x.x...x.x...', p: 92, v: 0.65 }] } }
  });

  /* ── 曙光稜龍:F 小調轉 Ab 大調的光、每分鐘 136 拍。法國號的龍吼 F–C–Ab–F,鐘琴與水晶的稜光;B 段合唱和小號在 Db 大調上發光。 */
  boss('prismdragon', {
    def: { name: '曙光稜龍', bpm: 136, bar: 4, key: 'F 小調 / Ab 大調', desc: '法國號的龍吼 F→C→Ab→F,往上衝到 Ab 大調的光;鐘琴與水晶的稜光;B 段合唱與小號在 Db 大調上發亮。', space: { t60: 3.0, size: 1.45, damp: 0.32, pre: 0.03, mod: 0.6, er: [[21, 0.12, -0.5], [45, 0.1, 0.5]], lp: 11000 } },
    MEL: {
      A: 'F4:1.5 C5:.5 Ab4:1 F4:1 | Db5:2 Ab4:2 | C5:1.5 Eb5:.5 Ab5:2 | G5:2 Eb5:2 | F5:1 Ab5:1 C6:1.5 Bb5:.5 | Ab5:2 F5:2 | Db5:1 F5:1 Bb5:2 | E5:2 G5:2',
      B: 'Ab5:2 F5:2 | Eb5:2 C5:2 | Bb4:2 Eb5:2 | C5:4 | Db5:2 F5:2 | Eb5:2 Ab5:2 | Bb5:1 Ab5:1 F5:2 | E5:2 G5:2'
    },
    CH: { A: 'Fm | Db | Ab | Eb | Fm | Db | Bbm | C', B: 'Db | Ab | Eb | Fm | Db | Ab/C | Bbm | C7' },
    lead: { A: { inst: 'horn', pan: -0.15, opts: { brass: { V: 3 } }, dbl: { inst: 'tbn', oct: -1, vol: 0.6, pan: 0.2 } }, B: { inst: 'choir', pan: 0, opts: { vowel: 'a', sex: 'f', voices: 6 }, dbl: { inst: 'tpt', oct: 0, vol: 0.5, pan: 0.2 } }, A2: { inst: 'tpt', pan: 0.2, dbl: { inst: 'horn', oct: -1, vol: 0.7 } } },
    rec: coreRec({
      arp: { inst: 'glock', idx: ['.', 3, '.', 2, '.', 3, '.', '1+'], step: 0.5, n: 4, lo: 72, hi: 90, v: 0.28, dur: 0.5 },
      combat: { drums: [{ inst: 'snare', grid: '..-.x..-..-.x.-x', v: 0.55 }, { inst: 'tom', grid: 'x.....x...x.....', p: 95, v: 0.6 }], ost: { inst: 'vln', pat: [12, 0, 7, 0, 12, 0, 15, 12], base: 60, v: 0.45 } },
      intense: { drums: [{ inst: 'taiko', grid: 'x..x..x.x...x.o.', p: 60, v: 0.8 }, { inst: 'bassdrum', grid: 'x.......x.......', v: 0.6 }], stabs: { inst: 'tbn', beats: [0, 1.5, 3], lo: 41, hi: 58, n: 3 }, double: { inst: 'tpt', oct: 0, max: 88 }, timpGrid: 'x...o...x.o.o...', crash: true },
      climax: { choir: [{ vowel: 'a', sex: 'f', lo: 63, hi: 81, n: 3, v: 0.55 }, { vowel: 'a', sex: 'm', lo: 44, hi: 60, n: 3, v: 0.55 }], double: { inst: 'vln', oct: 1, max: 100 } }
    }),
    extra(S, b) { if (b === 'A' || b === 'A2') { const r = S.tr('L2', 'horn', { key: 'roar', pan: 0.3, send: 0.6, vol: 0.6 }); r.note(0, 1.5, 53, 0.95, { from: 48, art: 'sfz' }); } }
  });
})(typeof self !== 'undefined' ? self : globalThis);
