/* ============================================
   場景曲(地下城大廳、冰原、熔岩、影域、沉沒水殿、齒輪鐘樓、菇菇毒沼、雷霆天階、星界書庫、起源聖殿)
   每一首:自己的調式、拍子、速度、主奏樂器、配器與環境音;A / B / C 三段主題都是原創,
   A2 是 A 主題換一個樂器、換一種伴奏再出現一次(長時間聽不會只是同一段一直重複)。
   四層:L0 探索(完整的音樂)/ L1 戰鬥 / L2 激烈 / L3 高潮(精英、小 Boss 前)
============================================ */
(function (root) {
  'use strict';
  const D = root.SfxMSongs || require('./songs.js'), K = D.kit || require('./songs-00-kit.js');

  const region = K.region;

  /* ═══ 地下城大廳:神秘、壯麗、冒險序曲 ═══
     D 大調混合利底亞(C 還原 = 冒險的遠方),每分鐘 92 拍。
     主題(全遊戲的主題):法國號 A–D–E–F# 往上推、停在 A;第三小節 C 大調和弦壓在 D 上、F# 變成 #11 —— 神秘的光。 */
  region('lobby', {
    kind: 'place',
    def: { name: '地下城大廳', bpm: 92, bar: 4, key: 'D 混合利底亞', desc: '全遊戲的主題:法國號 A→D→E→F# 往上推再停在 A;B 段轉到 F 大調,小提琴群往高處唱開;C 段全團。', space: { t60: 3.0, size: 1.3, damp: 0.38, pre: 0.03, mod: 0.6, er: [[19, 0.12, -0.5], [37, 0.1, 0.5]], warm: 1 } },
    MEL: {
      A: 'A3:1 D4:1.5 E4:.5 F#4:1 | A4:3 G4:1 | F#4:1 E4:.5 D4:.5 C4:1 E4:1 | D4:4 | B3:1 D4:1.5 F#4:.5 B4:1 | B4:2 A4:1 G4:1 | G4:1 F#4:.5 E4:.5 A4:1 B4:1 | A4:4',
      B: 'F5:2 G5:1 A5:1 | C6:3 Bb5:1 | A5:1 G5:1 F5:1 D5:1 | E5:4 | F5:2 G5:1 A5:1 | D6:3 C6:1 | Bb5:1 A5:1 G5:1 E5:1 | A5:4',
      C: 'A4:1 D5:1.5 E5:.5 F#5:1 | A5:3 G5:1 | F#5:1 E5:.5 D5:.5 C5:1 E5:1 | D5:4 | B4:1 D5:1.5 F#5:.5 B5:1 | B5:2 A5:1 G5:1 | G5:1 F#5:.5 E5:.5 A5:1 C#6:1 | D6:4'
    },
    CH: { A: 'D | G/D | C/D | D | Bm | G | Em7 | Asus4:2 A:2', B: 'Bb | F/A | Gm7 | C | Bb | F/A | Gm7 | Asus4:2 A:2', C: 'D | G/D | C/D | D | Bm | G | Em7:2 A:2 | D' },
    lead: { A: { inst: 'soloHorn', pan: -0.15 }, B: { inst: 'vln', pan: -0.3 }, C: { inst: 'horn', pan: -0.1, opts: { brass: { V: 3 } }, dbl: { inst: 'tpt', oct: 0, vol: 0.55, pan: 0.2 } }, A2: { inst: 'altoflute', oct: 1, pan: -0.2, counter: { inst: 'clar', lo: 57, hi: 69 } } },
    rec: {
      bed: [{ inst: 'vla', n: 3, lo: 55, hi: 69, v: 0.4, pan: 0.15, send: 0.45 }, { inst: 'vc', n: 2, lo: 43, hi: 55, v: 0.42, pan: 0.3, send: 0.4 }],
      bass: { inst: 'cb', pat: 'b:4', base: 38, hi: 45, v: 0.45 },
      arp: { inst: 'harp', idx: [0, 1, 2, 3, '0+', 3, 2, 1], step: 0.5, n: 4, lo: 50, hi: 76, v: 0.42, dur: 2 },
      spark: { inst: 'celesta', idx: ['.', '.', '.', '3', '.', '.', '2+', '.'], step: 0.5, lo: 74, hi: 90, v: 0.3 },
      haze: { vowel: 'o', sex: 'f', lo: 62, hi: 76, v: 0.28 },
      amb: 'room',
      combat: { drums: [{ inst: 'timp', grid: 'x.......o.......', drum: 'timp', p: 38, v: 0.55, send: 0.4 }], ost: { inst: 'vla', pat: [0, 7, 12, 7], base: 50, step: 0.5, v: 0.38 }, counter: { inst: 'bassoon', step: 2, lo: 45, hi: 57 } },
      intense: { drums: [{ inst: 'bassdrum', grid: 'x.......x.......', v: 0.7, send: 0.4 }, { inst: 'snareSoft', grid: '....x.......x.-x', v: 0.55, send: 0.3 }], double: { inst: 'tbn', oct: -1 }, crash: true },
      climax: { double: { inst: 'vln', oct: 1, max: 96 }, choir: [{ vowel: 'a', sex: 'f', lo: 62, hi: 79, n: 3, v: 0.5 }, { vowel: 'o', sex: 'm', lo: 45, hi: 57, n: 2, v: 0.5 }] }
    },
    intro: { bars: 4, chords: 'D | C/D | D | Asus4', mel: 'r:4 | r:4 | A3:1 D4:1.5 E4:.5 F#4:1 | A4:4' },
    blockOpt: { A: { combat: true }, C: { crash: true } }
  });

  /* ═══ 冰原:冷冽弦樂、冰晶共鳴 ═══  B 小調,3/4 拍、每分鐘 72 拍。
     獨奏小提琴的冷主題(F#→E–D→B),B 段到 D 大調高處、G 和弦上碰 C#(利底亞的冰光);
     C 段大提琴在 B 小調裡走到 C 大調(拿坡里和弦)—— 冰層底下的暗。 */
  region('frost', {
    bars: 8,
    def: { name: '冰原', bpm: 72, bar: 3, key: 'B 小調', desc: '獨奏小提琴的冷主題 F#→E→D→B;冰晶琶音、小提琴泛音長音、冷風;C 段大提琴走到拿坡里和弦 C 大調。', space: { t60: 4.2, size: 1.5, damp: 0.25, pre: 0.04, mod: 1.0, er: [[31, 0.1, -0.7], [53, 0.09, 0.7]], lp: 10000 } },
    MEL: {
      A: 'F#5:2 E5:.5 D5:.5 | B4:2 D5:1 | A4:1.5 B4:.5 D5:1 | E5:3 | F#5:1 G5:1 F#5:1 | E5:1.5 C#5:.5 A4:1 | B4:1 D5:1 F#5:1 | E5:2 C#5:1',
      B: 'B5:2 A5:1 | F#5:2 D5:1 | E5:1.5 F#5:.5 A5:1 | B5:3 | D6:2 C#6:1 | A5:2 F#5:1 | G5:1 F#5:1 E5:1 | F#5:2 E5:.5 A#4:.5',
      C: 'B3:3 | C#4:1.5 D4:1.5 | F#4:2 E4:1 | G4:3 | F#4:1 E4:1 D4:1 | E4:1.5 G4:1.5 | F#4:3 | A#3:1.5 C#4:1.5'
    },
    CH: { A: 'Bm | G | D/F# | Em | Bm/D | A/C# | Gmaj7 | F#sus4:1.5 F#:1.5', B: 'G | D | A | Bm | G | D/F# | Em7 | F#7', C: 'Bm | Bm/A | Gmaj7 | Em | Bm | C | F# | F#' },
    lead: { A: { inst: 'solo', pan: 0.05, glide: 3 }, B: { inst: 'vln', pan: -0.3 }, C: { inst: 'solovc', pan: 0.15, glide: 3 }, A2: { inst: 'flute', pan: -0.2, counter: { inst: 'crystal', lo: 76, hi: 88, step: 1.5 } } },
    rec: {
      bed: [{ inst: 'vln', n: 2, lo: 74, hi: 88, v: 0.32, art: 'flaut', pan: -0.4, send: 0.6 }, { inst: 'vc', n: 2, lo: 43, hi: 55, v: 0.38, pan: 0.3, send: 0.5 }, { inst: 'glasspad', n: 3, lo: 59, hi: 71, v: 0.3, send: 0.6, layer: 'L0' }],
      bass: { inst: 'cb', pat: 'b:3', base: 35, hi: 42, v: 0.4 },
      arp: { inst: 'crystal', idx: [0, 2, 1, 3, 2, '0+'], step: 0.5, n: 4, lo: 71, hi: 86, v: 0.36, dur: 1.5 },
      amb: 'ice', ambVol: 0.7,
      combat: { drums: [{ inst: 'woodblock', grid: 'x.o.o.', step: 0.5, p: 1600, v: 0.5, pan: -0.3 }, { inst: 'tom', grid: 'x.....x.-...', step: 0.25, p: 85, v: 0.6 }], ost: { inst: 'vln', pat: [12, 7, 3, 7, 12, 14], base: 59, step: 0.5, v: 0.4 }, bass: { inst: 'pizz', pat: 'R:1 5:1 8:1', base: 35, hi: 47, v: 0.55 } },
      intense: { drums: [{ inst: 'taiko', grid: 'x.....x.o...', step: 0.25, v: 0.7, p: 58 }, { inst: 'triangle', grid: 'x.....', step: 0.5, v: 0.35, pan: 0.5 }], double: { inst: 'horn', oct: -1 }, timpGrid: 'x.....o.....', crash: true },
      climax: { double: { inst: 'vln', oct: 1, max: 98, art: 'trem' }, choir: [{ vowel: 'u', sex: 'f', lo: 64, hi: 81, n: 3, v: 0.5 }] }
    },
    dbl: { B: -1 },
    intro: { bars: 4, chords: 'Bm | G | Em | F#sus4', mel: 'r:3 | r:3 | F#5:2 E5:.5 D5:.5 | B4:3' }
  });

  /* ═══ 熔岩:重型打擊樂、磅礴低音 ═══  C 小調(Db 弗里吉亞的重),每分鐘 108 拍。
     主題在低音銅管:C–Eb–G–Ab 往上頂、Db 壓回來;太鼓群一直在;C 段是打擊樂獨奏 + 低音頑固音型。 */
  region('lava', {
    def: { name: '熔岩', bpm: 108, bar: 4, key: 'C 小調(弗里吉亞)', desc: '低音銅管主題 C→Eb→G→Ab 往上頂、Db 壓回來;太鼓群、鐵砧、低音提琴與低音號的頑固低音;熔岩冒泡。', space: { t60: 2.4, size: 1.2, damp: 0.5, pre: 0.02, mod: 0.4, er: [[13, 0.15, -0.4], [27, 0.12, 0.5]], warm: 1.5 }, mixT: { 'L0:perc': -6, 'L1:perc': -3, 'L2:perc': -2 }, master: [['lowshelf', 100, 0.7, -3], ['peak', 260, 0.8, -2], ['peak', 1500, 0.9, 1.5], ['highshelf', 5000, 0.7, 2.5]] },
    MEL: {
      A: 'C4:1.5 Eb4:.5 G4:1 Ab4:1 | G4:2 F4:1 Db4:1 | C4:1.5 Eb4:.5 G4:1 C5:1 | Bb4:2 Ab4:1 F4:1 | Ab4:1.5 G4:.5 F4:1 Eb4:1 | F4:2 Db4:2 | B3:1 D4:1 F4:1 Ab4:1 | G4:2 Eb4:1 C4:1',
      B: 'Eb5:2 C5:2 | D5:2 F5:2 | G5:3 F5:1 | Eb5:4 | C5:2 Eb5:2 | F5:2 D5:2 | Ab5:2 F5:1 Db5:1 | D5:2 B4:2',
      C: 'C3:1 C3:.5 Eb3:.5 F3:1 Gb3:1 | G3:2 C3:2 | Db3:1 Db3:.5 F3:.5 Ab3:1 G3:1 | F3:2 Db3:2 | C3:1 C3:.5 Eb3:.5 F3:1 Gb3:1 | G3:2 Eb3:2 | F3:1 D3:1 Bb2:1 D3:1 | G2:4'
    },
    CH: { A: 'Cm | Db | Cm | Bb | Ab | Db | G7b9 | Cm', B: 'Ab | Bb | Gm | Cm | Ab | Bb | Db | G', C: 'Cm | Cm | Db | Db | Cm | Cm | Bb | G' },
    lead: { A: { inst: 'horn', pan: -0.1, opts: { brass: { V: 3 } }, dbl: { inst: 'tbn', oct: -1, vol: 0.7, pan: 0.2 } }, B: { inst: 'choir', pan: 0, opts: { vowel: 'a', sex: 'm', voices: 6 }, dbl: { inst: 'tpt', oct: 0, vol: 0.5 } }, C: { inst: 'tbn', pan: 0.1, dbl: { inst: 'tuba', oct: -1, vol: 0.8 } }, A2: { inst: 'tpt', oct: 0, pan: 0.15, opts: { brass: { V: 2 } }, dbl: { inst: 'horn', oct: -1, vol: 0.7 } } },
    rec: {
      bed: [{ inst: 'vc', n: 2, lo: 43, hi: 55, v: 0.45, pan: 0.3, send: 0.35, every: 2 }, { inst: 'drone', n: 1, lo: 31, hi: 38, v: 0.4, send: 0.2 }],
      bass: { inst: 'cb', pat: 'R:.5:^ R:.5 R:.5 R:.5 R:.5:^ R:.5 b7:.5 R:.5', base: 31, hi: 40, v: 0.55, art: 'stac' },
      amb: 'lava', ambVol: 0.8,
      combat: { drums: [{ inst: 'taiko', grid: 'x..x..x.x...x...', p: 60, v: 0.75 }, { inst: 'taikoKa', grid: '..x...x...x...x.', v: 0.45 }, { inst: 'anvil', grid: '....x.......x...', p: 820, v: 0.4, pan: 0.4 }], ost: { inst: 'vla', pat: [0, 0, 1, 0, 0, 0, 7, 0], base: 60, v: 0.45 }, bass: { inst: 'tuba', pat: 'R:1 R:1 R:1 b7:.5 R:.5', base: 28, hi: 40, v: 0.6 } },
      intense: { drums: [{ inst: 'odaiko', grid: 'x...............', v: 0.85 }, { inst: 'tom', grid: '......x.......xx', p: 100, v: 0.7 }], stabs: { inst: 'tbn', beats: [0, 1.5, 3], lo: 43, hi: 60, n: 3 }, double: { inst: 'tpt', oct: 1, max: 86 }, crash: true },
      climax: { choir: [{ vowel: 'a', sex: 'm', lo: 43, hi: 60, n: 3, v: 0.6 }, { vowel: 'a', sex: 'f', lo: 60, hi: 76, n: 3, v: 0.5 }], double: { inst: 'horn', oct: 0 } }
    },
    intro: { bars: 2, chords: 'Cm | Db', mel: 'r:4 | r:4' },
    extra(S, b) { if (b === 'I' || b === 'C') { const t = S.tr('L0', 'boom', { send: 0.4, vol: 0.6 }); t.hit(0, 0.9, { drum: 'boom' }); } }
  });

  /* ═══ 影域:黑暗奇幻、神秘低吟 ═══  F# 小調(G 還原的陰影),每分鐘 66 拍。
     低音單簧管在黑暗裡唱;B 段是走音的音樂盒搖籃曲;C 段男聲低吟(哼「嗯」)+ 獨奏大提琴。 */
  region('shadow', {
    def: { name: '影域', bpm: 66, bar: 4, key: 'F# 小調', desc: '低音單簧管在 F# 上爬到 A 再落到 G 還原(陰影);B 段音樂盒搖籃曲;男聲低吟與獨奏大提琴;心跳鼓。', space: { t60: 4.5, size: 1.6, damp: 0.55, pre: 0.05, mod: 1.2, er: [[41, 0.1, -0.6], [77, 0.08, 0.6]], lp: 6000, warm: 2 } },
    MEL: {
      A: 'F#3:2 A3:1 G3:1 | F#3:3 C#3:1 | D3:1 E3:1 F#3:1 A3:1 | G3:4 | A3:2 C#4:1 B3:1 | F#3:2 G#3:2 | D4:2 C#4:1 B3:1 | C#4:2 F3:2',
      B: 'D6:1 C#6:1 B5:1 F#5:1 | A5:2 C#6:2 | B5:1 G5:1 D5:2 | F5:3 G#5:1 | D6:1 C#6:1 B5:1 F#5:1 | E5:2 A5:2 | G5:1 F#5:1 D5:2 | C#5:4',
      C: 'F#3:4 | G3:2 B3:2 | A3:2 F#3:2 | G3:4 | E3:2 G3:1 B3:1 | A3:3 C#4:1 | B3:2 D4:2 | C#4:4'
    },
    CH: { A: 'F#m | Gmaj7/F# | F#m | Em/F# | Dmaj7 | C#sus4 | Bm/D | C#7', B: 'Bm | F#m/A | G | C#7 | Bm | F#m/A | Gmaj7 | C#', C: 'F#m | G | F#m | G | Em | F#m | G | C#' },
    lead: { A: { inst: 'bassclar', oct: 0, pan: -0.1 }, B: { inst: 'musicbox', pan: 0.2, opts: { modal: { t: [2.4, 0.4, 0.15] } } }, C: { inst: 'solovc', pan: 0.1, glide: 3 }, A2: { inst: 'solovc', oct: 0, pan: 0.1, glide: 3, counter: { inst: 'celesta', lo: 74, hi: 86, step: 2 } } },
    rec: {
      bed: [{ inst: 'padwarm', n: 3, lo: 50, hi: 64, v: 0.4, send: 0.6 }, { inst: 'vc', n: 2, lo: 38, hi: 50, v: 0.35, pan: 0.3, send: 0.5, art: 'flaut' }],
      bass: { inst: 'cb', pat: 'b:4', base: 30, hi: 37, v: 0.4 },
      haze: { vowel: 'm', sex: 'm', lo: 45, hi: 57, v: 0.4, n: 3 },
      spark: { inst: 'celesta', idx: ['.', '.', '.', '.', '3', '.', '.', '.'], step: 0.5, lo: 78, hi: 90, v: 0.22 },
      amb: 'shadow', ambVol: 0.8,
      combat: { drums: [{ inst: 'bassdrum', grid: 'x..x............', v: 0.6 }, { inst: 'frame', grid: '........x.....x.', p: 90, v: 0.5 }], ost: { inst: 'vc', pat: [0, 1, 0, 6], base: 42, step: 0.5, v: 0.45, art: 'stac' }, counter: { inst: 'bassoon', step: 4, lo: 42, hi: 54 } },
      intense: { drums: [{ inst: 'taiko', grid: 'x.....x.x.......', p: 55, v: 0.75 }, { inst: 'tom', grid: '............x.xx', p: 80, v: 0.6 }], stabs: { inst: 'muted', beats: [0, 2.5], lo: 54, hi: 66, n: 3, v: 0.75 }, double: { inst: 'horn', oct: 1, max: 74 }, crash: true },
      climax: { choir: [{ vowel: 'o', sex: 'm', lo: 42, hi: 57, n: 3, v: 0.6 }, { vowel: 'u', sex: 'f', lo: 62, hi: 74, n: 2, v: 0.45 }], double: { inst: 'vla', oct: 1 } }
    },
    intro: { bars: 2, chords: 'F#m | C#7', mel: 'r:4 | r:4' },
    extra(S, b) { if (b === 'B' || b === 'I') { const bl = S.tr('L0', 'tubular', { pan: -0.5, send: 0.8, vol: 0.4 }); bl.note(0, 4, 42, 0.4); } }
  });

  /* ═══ 沉沒水殿(海潮):深海氛圍、流動旋律 ═══  Eb 利底亞(A 還原),6/8、每分鐘 96 拍。
     小提琴群的長旋律像水流,豎琴與鋼片琴十六分音符波動;B 段法國號像鯨魚在遠處叫。 */
  region('tide', {
    def: { name: '沉沒水殿', bpm: 96, bar: 3, key: 'Eb 利底亞', desc: '小提琴群像水流一樣的長旋律(Bb→C→D→F,A 還原的利底亞光);豎琴、鋼片琴波動;B 段法國號像遠處的鯨。', space: { t60: 4.0, size: 1.5, damp: 0.45, pre: 0.04, mod: 1.6, modRate: 0.3, er: [[29, 0.1, -0.5], [47, 0.1, 0.5], [83, 0.06, 0]] } },
    MEL: {
      A: 'Bb4:1.5 C5:.5 D5:1 | F5:2 Eb5:.5 D5:.5 | C5:1.5 Bb4:1 G4:.5 | A4:3 | G4:1 Bb4:.5 Eb5:1.5 | C5:1.5 Eb5:1 Ab5:.5 | G5:1.5 F5:1 D5:.5 | F5:3',
      B: 'D4:1.5 Bb3:1.5 | C4:2 Eb4:1 | Eb4:1.5 C4:1 Ab3:.5 | Bb3:3 | G4:1.5 F4:1 D4:.5 | Eb4:2 G4:1 | Ab4:1.5 F4:1 C4:.5 | D4:3',
      C: 'G5:1 Bb5:.5 D6:1.5 | C6:1.5 A5:1.5 | G5:1 Bb5:.5 Eb6:1.5 | D6:3 | C6:1 Eb6:.5 G6:1.5 | F6:1.5 D6:1.5 | Eb6:1 C6:.5 Ab5:1.5 | A5:3'
    },
    CH: { A: 'Ebmaj7 | F/Eb | Ebmaj7 | F/Eb | Cm7 | Abmaj7 | Bb | Bbsus4:1.5 Bb:1.5', B: 'Gm | Cm | Abmaj7 | Bb | Gm | Cm7 | Fm7 | Bb7', C: 'Ebmaj7 | Dm7 | Cm7 | Bb | Abmaj7 | Gm7 | Fm7 | F/Bb' },
    lead: { A: { inst: 'vln', pan: -0.25 }, B: { inst: 'soloHorn', pan: 0.1, glide: 2 }, C: { inst: 'celesta', pan: 0.3, dbl: { inst: 'harp', oct: 0, vol: 0.6, pan: -0.3 } }, A2: { inst: 'altoflute', oct: 0, pan: -0.15, counter: { inst: 'vla', lo: 58, hi: 70, step: 1.5 } } },
    rec: {
      bed: [{ inst: 'pad', n: 3, lo: 55, hi: 69, v: 0.38, send: 0.65 }, { inst: 'vc', n: 2, lo: 43, hi: 55, v: 0.35, pan: 0.3, send: 0.5 }],
      bass: { inst: 'cb', pat: 'b:3', base: 39, hi: 46, v: 0.42 },
      arp: { inst: 'harp', idx: [0, 1, 2, 3, 2, 1], step: 0.5, n: 4, lo: 51, hi: 75, v: 0.4, dur: 1.5 },
      spark: { inst: 'vibes', idx: ['.', '.', '3', '.', '.', '2+'], step: 0.5, lo: 72, hi: 86, v: 0.26 },
      haze: { vowel: 'o', sex: 'f', lo: 63, hi: 77, v: 0.3 },
      amb: 'water', ambVol: 0.8,
      combat: { drums: [{ inst: 'tom', grid: 'x.-o.-x.-o-o', step: 0.5, p: 95, v: 0.6 }, { inst: 'shaker', grid: '.x.x.x', step: 0.5, v: 0.35, pan: 0.4 }], ost: { inst: 'vc', pat: [0, 7, 12, 7, 15, 12], base: 39, step: 0.5, v: 0.45, art: 'stac' }, counter: { inst: 'clar', step: 1.5, lo: 58, hi: 70 } },
      intense: { drums: [{ inst: 'taiko', grid: 'x..o..x..o.o', step: 0.5, p: 62, v: 0.7 }], double: { inst: 'horn', oct: -1 }, timpGrid: 'x.....o.....', timpStep: 0.5, crash: true },
      climax: { double: { inst: 'vln', oct: 1, max: 96 }, choir: [{ vowel: 'a', sex: 'f', lo: 63, hi: 79, n: 3, v: 0.5 }, { vowel: 'o', sex: 'm', lo: 46, hi: 58, n: 2, v: 0.5 }] }
    },
    dbl: { B: 1, C: -1 },
    intro: { bars: 4, chords: 'Ebmaj7 | F/Eb | Cm7 | Bbsus4', mel: 'r:3 | r:3 | Bb4:1.5 C5:.5 D5:1 | F5:3' },
    extra(S, b) { if (b === 'B') { const w = S.tr('L0', 'horn', { key: 'whale', pan: 0.6, send: 0.85, vol: 0.4 }); w.note(9, 3, 51, 0.5, { from: 46, art: 'swell' }); w.note(21, 3, 46, 0.45, { from: 51, art: 'swell' }); } }
  });

  /* ═══ 齒輪鐘樓(機械):齒輪節奏、機械管弦樂 ═══  G 小調,每分鐘 116 拍。
     低音管的斷奏主題像發條(G–D–G–D 往下轉);B 段小號進行曲;C 段木琴在高處像齒輪咬合。 */
  region('clock', {
    def: { name: '齒輪鐘樓', bpm: 116, bar: 4, key: 'G 小調', desc: '低音管斷奏的發條主題,撥奏弦樂十六分音符、馬林巴頑固音型、時鐘滴答與齒輪聲;B 段小號進行曲、C 段木琴齒輪咬合。', space: { t60: 2.2, size: 1.1, damp: 0.4, pre: 0.02, er: [[11, 0.15, -0.5], [23, 0.12, 0.5]] } },
    MEL: {
      A: "G3:.5' D4:.5' G4:.5' D4:.5' Bb3:1 A3:1 | F#3:.5' A3:.5' D4:.5' A3:.5' C4:1 Bb3:1 | F3:.5' Bb3:.5' D4:.5' F4:.5' Eb4:1 D4:1 | E3:.5' G3:.5' C4:.5' E4:.5' G4:2 | Eb4:1 D4:.5 C4:.5 Bb3:1 G3:1 | F4:1 D4:.5 Bb3:.5 F3:2 | Eb4:.5 D4:.5 C4:.5 A3:.5 F#3:1 A3:1 | D4:2 r:2",
      B: 'D5:1.5 C5:.5 Bb4:1 F4:1 | C5:2 A4:1 F4:1 | Bb4:1 D5:1 G5:1 F5:1 | Eb5:3 G4:1 | F5:1.5 Eb5:.5 D5:1 Bb4:1 | C5:1.5 A4:.5 F4:1 A4:1 | Bb4:1 D5:1 G5:1 Bb5:1 | A5:2 F#5:2',
      C: "G5:.5' C6:.5' Eb6:.5' C6:.5' G5:.5' C6:.5' Eb6:.5' G6:.5' | Ab6:1 G6:.5 F6:.5 Eb6:1 C6:1 | G5:.5' Bb5:.5' Eb6:.5' Bb5:.5' G5:.5' Bb5:.5' Eb6:.5' G6:.5' | F6:1 Eb6:.5 D6:.5 Bb5:2 | G5:.5' C6:.5' Eb6:.5' C6:.5' G5:.5' C6:.5' Eb6:.5' G6:.5' | Ab6:1 C7:1 Ab6:1 Eb6:1 | F6:1 A5:.5 C6:.5 F6:2 | F#6:2 D6:2"
    },
    CH: { A: 'Gm | D/F# | Gm/F | C/E | Eb | Bb/D | Cm6 | D7', B: 'Bb | F | Gm | Eb | Bb | F/A | Gm | D', C: 'Cm | Ab | Eb | Bb | Cm | Ab | F | D' },
    lead: { A: { inst: 'bassoon', oct: 0, pan: -0.15, dbl: { inst: 'clar', oct: 1, vol: 0.5, pan: 0.2 } }, B: { inst: 'tpt', pan: 0.15 }, C: { inst: 'xylo', oct: -1, pan: 0.25, dbl: { inst: 'glock', oct: -1, vol: 0.5, pan: -0.3 } }, A2: { inst: 'oboe', oct: 1, pan: -0.2 } },
    rec: {
      bed: [{ inst: 'vla', n: 3, lo: 55, hi: 67, v: 0.36, pan: 0.15, send: 0.35, every: 2 }],
      bass: { inst: 'pizz', pat: "R:1 5:1 8:1 5:1", base: 31, hi: 43, v: 0.55 },
      arp: { inst: 'marimba', idx: [0, 2, 1, 3, 0, 2, 1, 3], step: 0.25, n: 4, lo: 55, hi: 74, v: 0.3, dur: 0.25 },
      amb: 'clock', ambVol: 0.55,
      combat: { drums: [{ inst: 'snare', grid: 'x.-.x.--x.-.x-x-', v: 0.55 }, { inst: 'gear', grid: '......x.......x.', v: 0.45, pan: 0.5 }, { inst: 'woodblock', grid: 'x...x...x...x...', p: 900, v: 0.45, pan: -0.4 }], ost: { inst: 'vln', pat: [12, 7, 3, 7], base: 55, v: 0.38, art: 'pizz' }, counter: { inst: 'clar', step: 1, lo: 58, hi: 70, art: 'stac' } },
      intense: { drums: [{ inst: 'bassdrum', grid: 'x...x...x...x...', v: 0.6 }, { inst: 'anvil', grid: 'x.......x.....x.', p: 1100, v: 0.45, pan: 0.3 }], stabs: { inst: 'tbn', beats: [0, 2], lo: 46, hi: 62, n: 3, art: 'stac' }, double: { inst: 'horn', oct: 0, art: 'stac' }, timpGrid: 'x.......x.......', crash: true },
      climax: { double: { inst: 'tpt', oct: 1, max: 84 }, choir: [{ vowel: 'a', sex: 'm', lo: 45, hi: 60, n: 3, v: 0.5 }] }
    },
    dbl: { C: -1 },
    intro: { bars: 2, chords: 'Gm | D7', mel: 'r:4 | r:4' },
    extra(S, b) { if (b === 'I') { const g = S.tr('L0', 'gear', { send: 0.3, vol: 0.6 }); [0, 1.5, 3, 4.5, 6].forEach(x => g.hit(x, 0.6, { drum: 'gear' })); } }
  });

  /* ═══ 菇菇毒沼:詭譎、潮濕、神秘自然 ═══  A 小調(加 Bb、G#、全音音階),3/4 歪歪的圓舞曲、每分鐘 100 拍。
     杜杜克(雙簧笛)唱 E–F–E 的半音嘆息;B 段弱音小號與低音管一問一答;C 段卡林巴在增和弦上做夢。 */
  region('marsh', {
    def: { name: '菇菇毒沼', bpm: 100, bar: 3, key: 'A 小調(弗里吉亞、全音)', desc: '杜杜克唱 E→F→E 的半音嘆息,歪歪的圓舞曲;B 段弱音小號與低音管一問一答;C 段卡林巴在增和弦上;冒泡、手鼓。', space: { t60: 2.8, size: 1.2, damp: 0.6, pre: 0.03, mod: 1.4, er: [[17, 0.12, -0.6], [35, 0.1, 0.4]], lp: 6500, warm: 1.5 } },
    MEL: {
      A: 'E4:1.5 F4:.5 E4:1 | D4:1 F4:1 Bb4:1 | A4:2 E4:1 | G#4:1 B4:1 D5:1 | C5:1.5 A4:.5 F4:1 | Ab4:1 F4:1 D4:1 | E4:2 C4:1 | B3:1 D4:1 G#4:1',
      B: 'D5:.5 F5:.5 A5:1 G#5:1 | A5:1 E5:1 C5:1 | D5:.5 F5:.5 Bb5:1 A5:1 | G#5:2 E5:1 | F5:.5 E5:.5 D5:1 F5:1 | E5:1 C5:1 A4:1 | C5:.5 D5:.5 F5:1 A5:1 | G#5:3',
      C: 'A5:1 C#6:1 F6:1 | E6:2 C#6:1 | C6:1 A5:1 E5:1 | F5:2 C#5:1 | D5:1 F5:1 C6:1 | Bb5:2 D5:1 | C5:1 E5:1 A5:1 | G#5:3'
    },
    CH: { A: 'Am | Bb/A | Am | E7/G# | Dm/F | Bb7 | Am/E | E7', B: 'Dm | Am | Bb | E | Dm | Am | F | E7', C: 'Am | Faug | Am | Faug | Dm7 | Bb | Am | E7' },
    lead: { A: { inst: 'duduk', pan: -0.1, glide: 2 }, B: { inst: 'muted', pan: 0.2 }, C: { inst: 'kalimba', pan: 0.25, dbl: { inst: 'celesta', oct: 0, vol: 0.5, pan: -0.25 } }, A2: { inst: 'bassoon', oct: 0, pan: -0.15, counter: { inst: 'muted', lo: 64, hi: 76, step: 1.5 } } },
    rec: {
      bed: [{ inst: 'vla', n: 2, lo: 55, hi: 67, v: 0.32, art: 'trem', pan: 0.2, send: 0.5 }, { inst: 'reedorgan', n: 3, lo: 52, hi: 64, v: 0.3, send: 0.5 }],
      bass: { inst: 'pizz', pat: 'R:1 r:2', base: 33, hi: 45, v: 0.55 },
      arp: { inst: 'marimba', idx: ['.', 1, 2, '.', 1, 2], step: 0.5, n: 3, lo: 57, hi: 72, v: 0.34, dur: 0.5 },
      amb: 'marsh', ambVol: 0.9,
      combat: { drums: [{ inst: 'dum', grid: 'x.....x.-...', step: 0.25, v: 0.65 }, { inst: 'tek', grid: '..x.x...x.xx', step: 0.25, v: 0.45 }, { inst: 'frameSlap', grid: '....x.......', step: 0.25, v: 0.4, pan: 0.4 }], ost: { inst: 'bassclar', pat: [0, 3, 6, 3, 0, -1], base: 45, step: 0.5, v: 0.45, art: 'stac' }, counter: { inst: 'oboe', step: 1.5, lo: 64, hi: 76 } },
      intense: { drums: [{ inst: 'tom', grid: 'x..x..x.....', step: 0.25, p: 105, v: 0.7 }, { inst: 'taiko', grid: 'x.....', step: 0.5, p: 60, v: 0.6 }], double: { inst: 'horn', oct: 0 }, stabs: { inst: 'tbn', beats: [0], lo: 45, hi: 60, n: 3, art: 'marc' }, crash: true },
      climax: { choir: [{ vowel: 'u', sex: 'f', lo: 64, hi: 79, n: 3, v: 0.45 }, { vowel: 'o', sex: 'm', lo: 45, hi: 57, n: 2, v: 0.5 }], double: { inst: 'vln', oct: 1, max: 94 } }
    },
    intro: { bars: 2, chords: 'Am | E7', mel: 'r:3 | r:3' },
    extra(S, b) { if (b === 'C') { const g = S.tr('L0', 'vln', { key: 'gliss', pan: -0.4, send: 0.6, vol: 0.4 }); g.note(9, 3, 76, 0.35, { from: 72, art: 'flaut' }); g.note(21, 3, 72, 0.35, { from: 76, art: 'flaut' }); } }
  });

  /* ═══ 雷霆天階(風暴):激昂弦樂、雷鳴戰鼓 ═══  D 小調,每分鐘 138 拍。
     探索層就已經有弦樂八分音符在奔跑(風一直在吹);主題 D–E–F–A–Bb 往上衝;B 段法國號英雄調;C 段是風暴眼(安靜)。 */
  region('storm', {
    def: { name: '雷霆天階', bpm: 138, bar: 4, key: 'D 小調', desc: '小提琴與法國號一起唱 D→E→F→A→Bb 往上衝的主題,弦樂一直奔跑;B 段法國號英雄調;C 段風暴眼裡的獨奏小提琴;雷聲與戰鼓。', space: { t60: 2.6, size: 1.35, damp: 0.35, pre: 0.025, er: [[21, 0.12, -0.5], [43, 0.1, 0.5]] } },
    MEL: {
      A: 'D5:1.5 E5:.5 F5:1 A5:1 | Bb5:2 A5:1 F5:1 | C6:1.5 A5:.5 F5:1 C5:1 | E5:2 G5:2 | F5:1.5 E5:.5 D5:1 A5:1 | D6:2 Bb5:1 G5:1 | Bb5:1 A5:1 G5:1 E5:1 | A5:2 C#5:2',
      B: 'G4:2 Bb4:1 D5:1 | F5:3 D5:1 | Eb5:2 G5:1 Eb5:1 | D5:4 | G4:1.5 A4:.5 Bb4:1 D5:1 | A5:3 F5:1 | G5:1.5 F5:.5 Eb5:1 Bb4:1 | C#5:2 E5:2',
      C: 'A5:4 | G5:2 E5:2 | F5:2 D5:2 | E5:4 | F5:1 A5:1 D6:2 | C6:2 A5:2 | Bb5:2 F5:2 | E5:2 C#5:2'
    },
    CH: { A: 'Dm | Bb | F | C | Dm | Bb | Gm | A', B: 'Gm | Dm/F | Eb | Bb | Gm | Dm/F | Eb | A7', C: 'Dm | C/D | Bb/D | C/D | Dm | Am/C | Bbmaj7 | A' },
    lead: { A: { inst: 'vln', pan: -0.3, dbl: { inst: 'horn', oct: -1, vol: 0.6, pan: 0.15 } }, B: { inst: 'horn', pan: -0.1, opts: { brass: { V: 3 } } }, C: { inst: 'solo', pan: 0.05, glide: 3 }, A2: { inst: 'tpt', oct: 0, pan: 0.2, dbl: { inst: 'vln', oct: 0, vol: 0.6, pan: -0.3 } } },
    rec: {
      bed: [{ inst: 'vla', n: 3, lo: 55, hi: 67, v: 0.38, pan: 0.15, send: 0.35, every: 2 }, { inst: 'vc', n: 2, lo: 43, hi: 55, v: 0.4, pan: 0.3, send: 0.35, every: 2 }],
      bass: { inst: 'cb', pat: 'R:.5 R:.5 R:.5 R:.5 R:.5 R:.5 R:.5 R:.5', base: 33, hi: 41, v: 0.45, art: 'stac' },
      arp: { inst: 'vln', idx: [0, 1, 2, 1, 0, 1, 2, 3], step: 0.5, n: 4, lo: 62, hi: 77, v: 0.33, art: 'stac', dur: 0.5 },
      amb: 'storm', ambVol: 0.7,
      combat: { drums: [{ inst: 'taiko', grid: 'x..x..x.x.......', p: 62, v: 0.7 }, { inst: 'snare', grid: '....x.......x.-x', v: 0.5 }], ost: { inst: 'vla', pat: [0, 0, 12, 0, 7, 0, 12, 0], base: 50, v: 0.42 }, bass: { inst: 'vc', pat: 'R:.5:^ R:.5 R:.5 R:.5 8:.5 R:.5 5:.5 R:.5', base: 38, hi: 50, v: 0.55, art: 'stac' } },
      intense: { drums: [{ inst: 'odaiko', grid: 'x.......x.......', v: 0.75 }, { inst: 'tom', grid: '..........x.x.xx', p: 95, v: 0.7 }], stabs: { inst: 'tbn', beats: [0, 1.5, 3], lo: 46, hi: 62, n: 3 }, double: { inst: 'tpt', oct: 0, max: 86 }, timpGrid: 'x.....x.x.......', crash: true },
      climax: { choir: [{ vowel: 'a', sex: 'f', lo: 62, hi: 81, n: 3, v: 0.55 }, { vowel: 'a', sex: 'm', lo: 45, hi: 60, n: 3, v: 0.55 }], double: { inst: 'vln', oct: 1, max: 98 } }
    },
    dbl: { B: 0, C: -1 },
    blockOpt: { C: { arp: { idx: [0, '.', 1, '.', 2, '.', 1, '.'], v: 0.28 } } },
    intro: { bars: 2, chords: 'Dm | A', mel: 'r:4 | r:4' },
    extra(S, b) { if (b === 'I' || b === 'A' || b === 'C') { const t = S.tr('L0', 'thunder', { pan: 0.4, send: 0.6, vol: 0.55 }); t.hit(b === 'C' ? 8 : 0, 0.8, { drum: 'thunder' }); } }
  });

  /* ═══ 星界書庫(古籍):古老文明、神秘知識 ═══  A 多利亞,每分鐘 84 拍。
     雙簧管像古老的頌歌(A–B–C–E,F# 是多利亞的光);B 段男聲平行五度唱經;C 段長笛與揚琴(桑圖爾)像書頁上的星光。 */
  region('archive', {
    def: { name: '星界書庫', bpm: 84, bar: 4, key: 'A 多利亞', desc: '雙簧管古老頌歌 A→B→C→E(F# 是多利亞的光);管風琴、揚琴琶音;B 段男聲平行五度唱經;書頁沙沙。', space: { t60: 3.6, size: 1.45, damp: 0.45, pre: 0.04, mod: 0.6, er: [[27, 0.12, -0.5], [59, 0.1, 0.5]], warm: 1 } },
    MEL: {
      A: 'A4:1.5 B4:.5 C5:1 E5:1 | D5:2 B4:1 G4:1 | A4:1 C5:1 E5:1 F#5:1 | E5:3 r:1 | F5:1.5 E5:.5 D5:1 C5:1 | B4:1 D5:1 G5:2 | E5:1 D5:.5 C5:.5 B4:1 A4:1 | G#4:2 B4:2',
      B: 'D4:2 F4:2 | E4:2 C4:2 | G4:2 E4:1 C4:1 | D4:4 | F4:2 A4:2 | G4:1 E4:1 C4:2 | D4:2 F4:2 | E4:4',
      C: 'C6:1 A5:1 F5:1 C5:1 | E5:1.5 G5:.5 C6:2 | D6:1 A5:1 F5:2 | E5:4 | F5:1 Bb5:1 D6:2 | C6:1.5 A5:.5 F5:2 | G5:1 B5:1 D6:2 | B5:2 G#5:2'
    },
    CH: { A: 'Am | G | Am | Em | F | G | Am | E', B: 'Dm | Am | C | G | Dm | Am | Bb | E', C: 'F | C/E | Dm | Am | Bb | F/A | G | E7' },
    lead: { A: { inst: 'oboe', pan: -0.1 }, B: { inst: 'choir', pan: 0, opts: { vowel: 'o', sex: 'm', voices: 6 }, dbl: { inst: 'choir', oct: 0, vol: 0.8, opts: { vowel: 'o', sex: 'm', voices: 5 }, pan: 0.1 } }, C: { inst: 'flute', pan: -0.2, dbl: { inst: 'santur', oct: -1, vol: 0.5, pan: 0.3 } }, A2: { inst: 'erhu', pan: 0.1, glide: 3 } },
    rec: {
      bed: [{ inst: 'flueorgan', n: 3, lo: 52, hi: 67, v: 0.36, send: 0.6 }, { inst: 'vc', n: 2, lo: 43, hi: 55, v: 0.35, pan: 0.3, send: 0.45 }],
      bass: { inst: 'cb', pat: 'b:4', base: 33, hi: 40, v: 0.42 },
      arp: { inst: 'santur', idx: [0, 2, 1, 3, 2, 1, 0, 3], step: 0.5, n: 4, lo: 57, hi: 76, v: 0.32, dur: 1 },
      amb: 'archive', ambVol: 0.8,
      combat: { drums: [{ inst: 'dum', grid: 'x..x..x.....x...', v: 0.6 }, { inst: 'tek', grid: '..x...x.x.x...xx', v: 0.42 }], ost: { inst: 'harpsi', pat: [0, 7, 12, 7, 3, 7, 12, 7], base: 57, step: 0.5, v: 0.4, art: 'stac' }, counter: { inst: 'bassoon', step: 2, lo: 43, hi: 55 } },
      intense: { drums: [{ inst: 'taiko', grid: 'x.....x.x.......', p: 60, v: 0.7 }, { inst: 'frame', grid: '....x.......x.x.', p: 110, v: 0.55 }], double: { inst: 'horn', oct: -1 }, timpGrid: 'x.......x.......', crash: true },
      climax: { choir: [{ vowel: 'a', sex: 'f', lo: 62, hi: 79, n: 3, v: 0.5 }, { vowel: 'o', sex: 'm', lo: 43, hi: 57, n: 3, v: 0.55 }], double: { inst: 'vln', oct: 1, max: 96 } }
    },
    dbl: { B: 1 },
    intro: { bars: 2, chords: 'Am | E', mel: 'r:4 | r:4' },
    extra(S, b) { if (b === 'I' || b === 'C') { const bl = S.tr('L0', 'tubular', { pan: 0.4, send: 0.7, vol: 0.4 }); bl.note(0, 4, 57, 0.4); } }
  });

  /* ═══ 起源聖殿:神聖、宇宙、終章史詩感 ═══  E 大調(A# 的利底亞、C 大調與 D 大調的借用),每分鐘 70 拍(寬廣)。
     女聲合唱在 E 上唱大廳主題的「回聲」(B–E–F#–G#),A# 讓它往天上飄;B 段借 C、D 大調和弦(bVI、bVII)走向終章。 */
  region('origin', {
    def: { name: '起源聖殿', bpm: 70, bar: 4, key: 'E 大調(利底亞)', desc: '女聲合唱唱大廳主題的回聲 B→E→F#→G#,A# 往天上飄;管風琴低音、教堂鐘、宇宙星光;B 段借 C、D 大調走向終章。', space: { t60: 5.0, size: 1.8, damp: 0.3, pre: 0.06, mod: 1.0, er: [[37, 0.1, -0.6], [71, 0.09, 0.6], [113, 0.06, 0]], lp: 10000 } },
    MEL: {
      A: 'B4:1 E5:1.5 F#5:.5 G#5:1 | A#5:3 G#5:1 | G#5:1 F#5:.5 E5:.5 C#5:1 E5:1 | E5:2 G#5:2 | B5:1.5 G#5:.5 E5:1 G#5:1 | A5:2 F#5:1 C#5:1 | E5:1 F#5:1 A5:1 B5:1 | B5:4',
      B: 'E5:2 G#5:1 C#6:1 | B5:3 A5:1 | G#5:2 E5:1 B4:1 | D#5:4 | C#5:1 E5:1 G#5:1 C#6:1 | E6:3 C#6:1 | E6:2 C6:1 G5:1 | F#5:2 A5:2',
      C: 'B4:4 | E5:2 B4:2 | G5:4 | E5:2 G5:2 | F#5:4 | A5:2 F#5:2 | G#5:4 | B5:4'
    },
    CH: { A: 'E | F#/E | C#m7 | Amaj7 | E/G# | F#m7 | Bsus4:2 B:2 | B', B: 'C#m | A | E | B | C#m | A | C | D', C: 'E | E | Cmaj7/E | Cmaj7/E | D/E | D/E | E | E' },
    lead: { A: { inst: 'choir', pan: 0, opts: { vowel: 'a', sex: 'f', voices: 6 }, dbl: { inst: 'vln', oct: 0, vol: 0.55, pan: -0.3 } }, B: { inst: 'vln', pan: -0.25, dbl: { inst: 'horn', oct: -1, vol: 0.6, pan: 0.15 } }, C: { inst: 'choir', pan: 0, opts: { vowel: 'o', sex: 'f', voices: 6 } }, A2: { inst: 'soloHorn', oct: -1, pan: -0.1, counter: { inst: 'celesta', lo: 76, hi: 88, step: 2 } } },
    rec: {
      bed: [{ inst: 'organ', n: 3, lo: 52, hi: 68, v: 0.33, send: 0.6 }, { inst: 'vla', n: 3, lo: 56, hi: 68, v: 0.35, pan: 0.15, send: 0.55 }, { inst: 'drone', n: 1, lo: 28, hi: 40, v: 0.35, send: 0.4 }],
      bass: { inst: 'cb', pat: 'b:4', base: 28, hi: 40, v: 0.45 },
      arp: { inst: 'harp', idx: [0, 1, 2, 3, '0+', '1+', '2+', 3], step: 0.5, n: 4, lo: 52, hi: 78, v: 0.38, dur: 2 },
      spark: { inst: 'crystal', idx: ['.', '.', '.', '3', '.', '.', '.', '2+'], step: 0.5, lo: 76, hi: 92, v: 0.28 },
      amb: 'cosmos', ambVol: 0.8,
      combat: { drums: [{ inst: 'timp', grid: 'x.......x...o...', p: 40, v: 0.6 }, { inst: 'frame', grid: '....x.......x...', p: 100, v: 0.45 }], ost: { inst: 'vln', pat: [0, 7, 12, 7], base: 64, step: 0.5, v: 0.38 }, counter: { inst: 'horn', step: 2, lo: 52, hi: 64 } },
      intense: { drums: [{ inst: 'taiko', grid: 'x.....x.x.......', p: 58, v: 0.75 }, { inst: 'bassdrum', grid: 'x.......x.......', v: 0.6 }], stabs: { inst: 'tbn', beats: [0, 2], lo: 46, hi: 62, n: 3 }, double: { inst: 'tpt', oct: 0, max: 86 }, crash: true },
      climax: { choir: [{ vowel: 'a', sex: 'm', lo: 43, hi: 60, n: 3, v: 0.6 }, { vowel: 'a', sex: 'f', lo: 64, hi: 84, n: 3, v: 0.5 }], double: { inst: 'vln', oct: 1, max: 100 } }
    },
    dbl: { A: -1, C: -1 },
    intro: { bars: 4, chords: 'E | F#/E | Cmaj7/E | Bsus4', mel: 'r:4 | r:4 | B4:1 E5:1.5 F#5:.5 G#5:1 | A#5:4' },
    extra(S, b) { if (b === 'I' || b === 'C' || b === 'A') { const bl = S.tr('L0', 'bigbell', { pan: -0.3, send: 0.8, vol: 0.35 }); bl.note(0, 6, 40, 0.45); } }
  });
})(typeof self !== 'undefined' ? self : globalThis);
