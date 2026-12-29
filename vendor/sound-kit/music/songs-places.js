/* ============================================
   商店、營火、混沌守門者·真身、短樂句
============================================ */
(function (root) {
  'use strict';
  const D = root.SfxMSongs || require('./songs.js'), K = D.kit || require('./songs-00-kit.js');

  /* ═══ 商店:輕鬆、溫暖、奇幻市集 ═══  F 大調、6/8、每分鐘 120 拍。
     哨笛的市集小調 C–A–C–F(跳著走),手風琴接 B 段;魯特琴撥弦、鈴鼓、撥奏低音。 */
  K.region('shop', {
    kind: 'place',
    def: { name: '商店', bpm: 120, bar: 3, key: 'F 大調(6/8)', desc: '哨笛的市集小調 C→A→C→F 跳著走,手風琴唱 B 段;魯特琴、鈴鼓、撥奏低音;C 段音樂盒。', space: { t60: 1.8, size: 1.0, damp: 0.45, pre: 0.015, er: [[9, 0.15, -0.5], [19, 0.12, 0.5]], warm: 1 } },
    MEL: {
      A: 'C5:1 A4:.5 C5:1 F5:.5 | E5:1 G5:.5 C5:1.5 | D5:1 F5:.5 A5:1 F5:.5 | D5:1.5 Bb4:1.5 | A4:1 C5:.5 F5:1 A5:.5 | G5:1 F5:.5 E5:1 D5:.5 | C5:1 E5:.5 G5:1 Bb5:.5 | A5:1.5 F5:1.5',
      B: 'D5:1 F5:.5 Bb5:1.5 | A5:1 F5:.5 C5:1.5 | Bb4:1 D5:.5 G5:1 F5:.5 | E5:3 | E5:1 A5:.5 C6:1.5 | A5:1 F5:.5 D5:1.5 | B4:1 D5:.5 F5:1 G5:.5 | E5:1.5 G5:1 Bb5:.5',
      C: 'A5:1.5 F5:1.5 | E5:1.5 C5:1.5 | D5:1 F5:.5 Bb5:1.5 | A5:3 | G5:1.5 Bb5:1.5 | A5:1 F5:.5 D5:1.5 | F5:1 A5:.5 D6:1.5 | C6:1.5 E5:1.5'
    },
    CH: { A: 'F | C/E | Dm | Bb | F/A | Gm7 | C7 | F', B: 'Bb | F | Gm | C | Am | Dm | G7 | C7', C: 'Dm | Am | Bb | F | Gm | Dm | Bbmaj7 | C' },
    lead: { A: { inst: 'whistle', pan: -0.15 }, B: { inst: 'accordion', pan: 0.15 }, C: { inst: 'musicbox', pan: 0.25, dbl: { inst: 'lute', oct: -1, vol: 0.5, pan: -0.3 } }, A2: { inst: 'flute', oct: 0, pan: -0.2, counter: { inst: 'clar', lo: 60, hi: 72, step: 1.5 } } },
    rec: {
      bed: [{ inst: 'vla', n: 3, lo: 57, hi: 69, v: 0.3, pan: 0.15, send: 0.35 }],
      bass: { inst: 'pizz', pat: 'R:1.5 5:1.5', base: 36, hi: 48, v: 0.55 },
      arp: { inst: 'lute', idx: [0, 2, 1, 3, 2, 1], step: 0.5, n: 4, lo: 53, hi: 72, v: 0.45, dur: 0.5 },
      spark: { inst: 'glock', idx: ['.', '.', '.', '3', '.', '.'], step: 0.5, lo: 77, hi: 89, v: 0.22 },
      amb: 'room', ambVol: 0.5,
      combat: { drums: [{ inst: 'tamb', grid: 'x.-x.-x.-x--', step: 0.25, v: 0.45, pan: 0.4 }, { inst: 'frame', grid: 'x.....x.....', step: 0.25, p: 120, v: 0.45 }], ost: { inst: 'guitar', pat: [12, 16, 19, 16, 12, 16], base: 53, step: 0.5, v: 0.38, art: 'stac' } },
      intense: { drums: [{ inst: 'shaker', grid: 'x.x.x.', step: 0.5, v: 0.35, pan: -0.4 }], double: { inst: 'clar', oct: -1 }, crash: false },
      climax: { double: { inst: 'vln', oct: 0, max: 96 } }
    },
    intro: { bars: 2, chords: 'F | C7', mel: 'r:3 | r:1.5 C5:.5 D5:.5 E5:.5' },
    extra(S, b) { if (b === 'I') { const c = S.tr('L0', 'triangle', { send: 0.5, vol: 0.4 }); c.hit(0, 0.5, { drum: 'triangle' }); } }
  });

  /* ═══ 營火:放鬆、療癒、冒險休憩 ═══  G 大調、3/4、每分鐘 72 拍。
     獨奏大提琴像坐在火邊說故事(D–B–A–F#),吉他分解和弦、豎琴;B 段長笛;營火劈啪。 */
  K.region('camp', {
    kind: 'place',
    def: { name: '營火', bpm: 72, bar: 3, key: 'G 大調', desc: '獨奏大提琴在火邊說故事 D→B→A→F#,吉他分解和弦、豎琴;B 段長笛往上;C 段豎琴搖籃曲;營火劈啪。', space: { t60: 2.6, size: 1.2, damp: 0.5, pre: 0.025, er: [[19, 0.1, -0.5], [37, 0.08, 0.5]], warm: 1.5 } },
    MEL: {
      A: 'D4:2 B3:1 | A3:2 F#3:1 | G3:1.5 B3:.5 E4:1 | E4:2 D4:1 | D4:1.5 B3:.5 G3:1 | C4:2 A3:1 | D4:1 C4:1 A3:1 | B3:3',
      B: 'E5:1.5 G5:1.5 | D5:2 B4:1 | C5:1 E5:1 A5:1 | F#5:3 | G5:1.5 E5:1.5 | F#5:1.5 D5:1.5 | E5:1 G5:1 C6:1 | A5:3',
      C: 'B4:2 G4:1 | E5:2 C5:1 | D5:1 B4:1 G4:1 | A4:3 | B4:1 E5:1 G5:1 | E5:2 C5:1 | C5:1 E5:1 A5:1 | F#5:3'
    },
    CH: { A: 'G | D/F# | Em | Cmaj7 | G/B | Am7 | D7sus4:1.5 D7:1.5 | G', B: 'C | G/B | Am7 | D | Em | Bm/D | C | D', C: 'Em | C | G | D | Em | C | Am | D' },
    lead: { A: { inst: 'solovc', pan: 0.1, glide: 3 }, B: { inst: 'flute', pan: -0.2 }, C: { inst: 'harp', pan: -0.1, dbl: { inst: 'celesta', oct: 0, vol: 0.4, pan: 0.3 } }, A2: { inst: 'solo', oct: 1, pan: 0.05, glide: 3, counter: { inst: 'altoflute', lo: 62, hi: 74, step: 1.5 } } },
    rec: {
      bed: [{ inst: 'padwarm', n: 3, lo: 52, hi: 66, v: 0.32, send: 0.5 }, { inst: 'vla', n: 2, lo: 55, hi: 67, v: 0.28, pan: 0.2, send: 0.45 }],
      bass: { inst: 'cb', pat: 'b:3', base: 31, hi: 43, v: 0.38 },
      arp: { inst: 'guitar', idx: [0, 2, 1, 3, 2, 1], step: 0.5, n: 4, lo: 43, hi: 67, v: 0.45, dur: 1.5 },
      amb: 'fire', ambVol: 0.9,
      combat: { drums: [{ inst: 'frame', grid: 'x.....', step: 0.5, p: 95, v: 0.35 }], ost: { inst: 'harp', pat: [12, 19, 24, 19, 16, 19], base: 55, step: 0.5, v: 0.3, art: 'sus' } },
      intense: { double: { inst: 'vla', oct: 0 }, crash: false },
      climax: { choir: [{ vowel: 'u', sex: 'f', lo: 62, hi: 76, n: 3, v: 0.35 }] }
    },
    dbl: { A: 1 },
    intro: { bars: 2, chords: 'G | D/F#', mel: 'r:3 | r:3' }
  });

  /* ═══ 混沌守門者·真身(第 100 層,三階段) ═══
     第一階段:守門者的主題回來(F 小調,每分鐘 150 拍);
     第二階段:升到 F# 小調,大廳的冒險主題變成小調、由小號唱出來 —— 你一路走來的那首歌被混沌吞掉;
     第三階段:升到 G 小調,合唱唱守門者主題、銅管同時唱大廳主題,兩個主題疊在一起(終局)。 */
  const WM = {
    A: 'F4:1.5^ C5:.5 Db5:1 C5:1 | Bb4:.75 Ab4:.75 G4:.5 C5:2 | F4:1.5 C5:.5 Db5:1 Eb5:1 | E5:2^ Db5:1 C5:1 | F5:1.5 Eb5:.5 Db5:1 C5:1 | Bb4:1 Db5:1 C5:1 Bb4:.5 Ab4:.5 | G4:1 Ab4:1 B4:1 C5:1 | C5:4',
    B: 'C4:1 F4:1.5 G4:.5 Ab4:1 | C5:3 Bb4:1 | Ab4:1 G4:.5 F4:.5 Eb4:1 G4:1 | F4:4 | Db4:1 F4:1.5 Ab4:.5 Db5:1 | Db5:2 C5:1 Bb4:1 | Bb4:1 Ab4:.5 G4:.5 C5:1 Db5:1 | C5:4',
    C: 'Db5:2 C5:2 | Ab4:4 | Bb4:2 Db5:2 | C5:4 | Db5:2 F5:2 | Eb5:2 C5:2 | Db5:2 Bb4:2 | C5:4'
  };
  K.boss('chaostrue', {
    phases: 3, up: 1, bpm2: 156, bpm3: 162, singOct: { B: 0 },
    def: { name: '混沌守門者·真身', bpm: 150, bar: 4, key: 'F 小調 → F# 小調 → G 小調', desc: '第一階段守門者主題回來;第二階段大廳的冒險主題被改成小調由小號唱(你一路走來的歌被混沌吞掉);第三階段合唱唱守門者主題、銅管同時唱大廳主題,兩個主題疊在一起。', space: { t60: 3.0, size: 1.5, damp: 0.36, pre: 0.03, mod: 0.6, er: [[19, 0.13, -0.5], [37, 0.11, 0.5]] } },
    MEL: WM,
    CH: { A: 'Fm | Db | Fm | C7b9/E | Db | Bbm | Db:2 Bdim7:2 | C', B: 'Fm | Bbm/F | Eb/F | Fm | Db | Bbm | Bbm:2 C:2 | C', C: 'Bbm | Fm/Ab | Gb | C7 | Bbm | Fm/Ab | Db | C7sus4:2 C7:2' },
    lead: { A: { inst: 'horn', pan: -0.15, opts: { brass: { V: 3 } } }, B: { inst: 'tpt', pan: 0.15, dbl: { inst: 'horn', oct: 0, vol: 0.7, pan: -0.15 } }, C: { inst: 'choir', pan: 0, opts: { vowel: 'a', sex: 'f', voices: 6 }, dbl: { inst: 'horn', oct: -1, vol: 0.6 } }, A2: { inst: 'tpt', pan: 0.15, dbl: { inst: 'horn', oct: 0, vol: 0.8 } },
      D: { inst: 'horn', pan: -0.15, opts: { brass: { V: 3 } }, dbl: { inst: 'tpt', oct: 0, vol: 0.6 } }, E: { inst: 'tpt', pan: 0.15, dbl: { inst: 'horn', oct: -1, vol: 0.8 } },
      F: { inst: 'choir', pan: 0, opts: { vowel: 'a', sex: 'm', voices: 6 }, dbl: { inst: 'tpt', oct: 0, vol: 0.7 } }, G: { inst: 'horn', pan: -0.1, opts: { brass: { V: 3 } }, dbl: { inst: 'tpt', oct: 1, vol: 0.55 } } },
    rec: {
      bed: [{ inst: 'vla', n: 3, lo: 53, hi: 67, v: 0.42, pan: 0.15, send: 0.35, every: 2 }, { inst: 'organ', n: 3, lo: 41, hi: 57, v: 0.3, send: 0.5, every: 4 }],
      bass: { inst: 'cb', pat: 'R:.5:^ R:.5 R:.5 R:.5 R:.5:^ R:.5 R:.5 R:.5', base: 29, hi: 41, v: 0.52, art: 'stac' },
      combat: { drums: [{ inst: 'snare', grid: 'x.-.x.-.x.-.x-xx', v: 0.6 }, { inst: 'tom', grid: 'x.....x...x.....', p: 95, v: 0.6 }], ost: { inst: 'vln', pat: [12, 0, 7, 0, 8, 0, 7, 0, 12, 0, 7, 0, 13, 12, 8, 7], base: 65, v: 0.48 } },
      intense: { drums: [{ inst: 'taiko', grid: 'x.x.x..xx.x.x.oo', p: 58, v: 0.8 }, { inst: 'bassdrum', grid: 'x.......x.......', v: 0.65 }], stabs: { inst: 'tbn', beats: [0, 1.5, 3], lo: 41, hi: 58, n: 3 }, double: { inst: 'tpt', oct: 0, max: 88 }, timpGrid: 'x...o...x.o.o...', crash: true },
      climax: { choir: [{ vowel: 'a', sex: 'f', lo: 63, hi: 81, n: 3, v: 0.55 }, { vowel: 'a', sex: 'm', lo: 43, hi: 60, n: 3, v: 0.6 }], double: { inst: 'vln', oct: 1, max: 98 } }
    },
    rec2: { intense: { drums: [{ inst: 'taiko', grid: 'xxx.x.x.xxx.x.oo', p: 58, v: 0.8 }, { inst: 'odaiko', grid: 'x.......x.......', v: 0.8 }], stabs: { inst: 'tbn', beats: [0, 1.5, 3], lo: 41, hi: 58, n: 3 }, double: { inst: 'tpt', oct: 0, max: 88 }, timpGrid: 'x.x.o...x.o.o.xx', crash: true } },
    extra(S, b, m) {
      // 第三階段:銅管同時唱大廳主題(跟合唱的守門者主題疊在一起)
      if (b === 'F') { const t = S.tr('L2', 'tpt', { key: 'lobby', pan: 0.25, send: 0.45, vol: 0.75 }); t.mel(S.mel(WM.B, { v: 0.85, tp: 2 })); }
      if (b === 'T3') { const bl = S.tr('L0', 'bigbell', { send: 0.7, vol: 0.6 }); bl.note(0, 6, 43, 0.8); }
    }
  });

  /* ═══ 短樂句 ═══ */
  const sting = (id, name, bpm, bar, bars, chords, arr, desc) => D.def(id, { name, kind: 'sting', bpm, bar, desc, space: { t60: 2.6, size: 1.3, damp: 0.35, pre: 0.02, er: [[19, 0.1, -0.5], [37, 0.08, 0.5]] }, blocks: { S: { bars, chords, arr } } });
  // 清完一波:豎琴與鐘琴往上跑,法國號在第三拍落一個明亮的大三和弦(2 秒內結束)
  sting('waveClear', '清完一波', 120, 4, 1, 'D', S => {
    const hp = S.tr('L0', 'harp', { send: 0.5, vol: 0.9 }), gl = S.tr('L0', 'glock', { send: 0.6, vol: 0.6, pan: 0.3 });
    [62, 66, 69, 74, 78, 81].forEach((m, k) => { hp.note(k * 0.25, 1.5, m, 0.6); if (k > 2) gl.note(k * 0.25, 1, m + 12, 0.5); });
    const hn = S.tr('L0', 'horn', { send: 0.5, vol: 0.9, lead: true }); [62, 66, 69].forEach(m => hn.note(2, 2, m, 0.75));
    S.tr('L0', 'vln', { send: 0.5, vol: 0.6 }).note(2, 2, 78, 0.55);
    S.tr('L0', 'triangle', { send: 0.5, vol: 0.4 }).hit(2, 0.5, { drum: 'triangle' });
  }, '豎琴與鐘琴往上跑,法國號在第三拍落一個明亮的 D 大三和弦。');
  // 通關:小號三連音號角 D-D-D-A,全團 D 大調和弦、定音鼓、鈸、合唱
  sting('floorClear', '通關', 112, 4, 3, 'D | G/D | D', S => {
    const tp = S.tr('L0', 'tpt', { send: 0.45, vol: 1, lead: true, pan: 0.1 });
    tp.mel(S.mel('D5:1/3 D5:1/3 D5:1/3 A5:1.5 F#5:.5 A5:1 | B5:1/3 A5:1/3 G5:1/3 B5:1 D6:2 | D6:4', { v: 0.85 }));
    const hn = S.tr('L0', 'horn', { send: 0.45, vol: 0.85, pan: -0.15 }); [[0, 4, [62, 66, 69]], [4, 4, [62, 67, 71]], [8, 4, [62, 66, 69, 74]]].forEach(([b, d, ms]) => ms.forEach(m => hn.note(b, d, m - 12, 0.75)));
    const vn = S.tr('L0', 'vln', { send: 0.5, vol: 0.7, pan: -0.3 }); vn.note(8, 4, 78, 0.6); vn.note(8, 4, 81, 0.55);
    const ch = S.tr('L0', 'choir', { send: 0.6, vol: 0.7, vowel: 'a', sex: 'f' }); [66, 69, 74].forEach(m => ch.note(8, 4, m, 0.6));
    S.tr('L0', 'cb', { send: 0.3, vol: 0.7 }).note(0, 12, 38, 0.6);
    const ti = S.tr('L0', 'timp', { send: 0.4, vol: 0.8, hit: 0.7 }); [0, 1].forEach(b => ti.hit(b, 0.8, { drum: 'timp', p: 38 })); ti.roll(6, 2, 0.8, { drum: 'timp', m: 45 }); ti.hit(8, 1, { drum: 'timp', p: 38 });
    S.tr('L0', 'crash', { send: 0.4, vol: 0.5 }).hit(8, 0.8, { drum: 'crash' });
    S.tr('L0', 'glock', { send: 0.6, vol: 0.5, pan: 0.4 }).mel(S.mel('r:4 | r:4 | D6:.25 F#6:.25 A6:.25 D7:3.25', { v: 0.5 }));
  }, '小號三連音號角 D-D-D-A,全團 D 大調和弦、定音鼓滾奏、鈸與合唱。');
  // 失敗:弦樂慢慢往下的小調(D–C#–C–B 半音下行)、低音合唱、最後一聲大鑼
  sting('defeat', '失敗', 60, 4, 2, 'Dm/A:2 Gm/Bb:2 | A7:4', S => {
    const vn = S.tr('L0', 'vln', { send: 0.6, vol: 0.9, lead: true, pan: -0.25 });
    vn.mel(S.mel('D5:1 C#5:1 C5:1 B4:1 | Bb4:2 A4:2', { v: 0.6 }), { art: 'sus' });
    const vc = S.tr('L0', 'vc', { send: 0.5, vol: 0.8, pan: 0.3 }); vc.mel(S.mel('F3:2 G3:2 | E3:4', { v: 0.55 }));
    S.tr('L0', 'cb', { send: 0.4, vol: 0.7 }).mel(S.mel('A2:2 Bb2:2 | A2:4', { v: 0.55 }));
    const ch = S.tr('L0', 'choir', { send: 0.7, vol: 0.8, vowel: 'o', sex: 'm' }); [45, 52, 57, 61].forEach(m => ch.note(4, 4, m, 0.55, { art: 'swell' }));
    S.tr('L0', 'tamtam', { send: 0.6, vol: 0.6 }).hit(4, 0.7, { drum: 'tamtam' });
  }, '小提琴 D→C#→C→B 半音慢慢往下,大提琴與低音提琴撐住,男聲合唱漸強,最後一聲大鑼。');
  // 破紀錄:鋼片琴與豎琴閃亮往上、銅管 E 大調和弦、合唱「啊」、鈸
  sting('record', '破紀錄', 116, 4, 2, 'B | E', S => {
    const ce = S.tr('L0', 'celesta', { send: 0.6, vol: 0.8, pan: 0.3 }), hp = S.tr('L0', 'harp', { send: 0.5, vol: 0.8, pan: -0.3 });
    [71, 75, 78, 80, 83, 87, 90, 92].forEach((m, k) => { ce.note(k * 0.25, 1, m, 0.6); hp.note(k * 0.25, 1.5, m - 12, 0.6); });
    const tp = S.tr('L0', 'tpt', { send: 0.45, vol: 0.9, lead: true }); tp.mel(S.mel('r:2 B4:1/3 B4:1/3 B4:1/3 E5:1 | G#5:4', { v: 0.85 }));
    const hn = S.tr('L0', 'horn', { send: 0.45, vol: 0.8 }); [56, 59, 64].forEach(m => hn.note(4, 4, m, 0.75));
    const ch = S.tr('L0', 'choir', { send: 0.6, vol: 0.7, vowel: 'a', sex: 'f' }); [68, 71, 76].forEach(m => ch.note(4, 4, m, 0.6));
    S.tr('L0', 'cb', { send: 0.3, vol: 0.6 }).note(4, 4, 40, 0.6);
    S.tr('L0', 'crash', { send: 0.4, vol: 0.5 }).hit(4, 0.8, { drum: 'crash' });
    S.tr('L0', 'timp', { send: 0.4, vol: 0.7, hit: 0.6 }).hit(4, 0.9, { drum: 'timp', p: 40 });
  }, '鋼片琴與豎琴閃亮往上,小號 B-B-B-E 號角,銅管與合唱落在 E 大調。');
  // 打倒 Boss:大廳主題的勝利版(D 大調,全團)
  sting('bossClear', '打倒 Boss', 100, 4, 3, 'D | G/D | D', S => {
    const hn = S.tr('L0', 'horn', { send: 0.45, vol: 1, lead: true, opts: {} });
    hn.mel(S.mel('A4:1 D5:1.5 E5:.5 F#5:1 | A5:3 G5:1 | F#5:4', { v: 0.85 }));
    S.tr('L0', 'tpt', { send: 0.45, vol: 0.6, pan: 0.2 }).mel(S.mel('A4:1 D5:1.5 E5:.5 F#5:1 | A5:3 G5:1 | F#5:4', { v: 0.8 }));
    const vn = S.tr('L0', 'vln', { send: 0.5, vol: 0.7, pan: -0.3 }); S.arp(vn, [0, 1, 2, 3], { step: 0.25, n: 4, lo: 74, hi: 90, v: 0.45, art: 'stac', to: 8 }); vn.note(8, 4, 86, 0.6);
    const ch = S.tr('L0', 'choir', { send: 0.6, vol: 0.75, vowel: 'a', sex: 'f' }); S.pad(ch, { n: 3, lo: 62, hi: 78, v: 0.55 });
    const lb = S.tr('L0', 'tbn', { send: 0.4, vol: 0.7 }); S.pad(lb, { n: 3, lo: 45, hi: 60, v: 0.6 });
    S.tr('L0', 'cb', { send: 0.3, vol: 0.7 }).note(0, 12, 38, 0.6);
    const ti = S.tr('L0', 'timp', { send: 0.4, vol: 0.8, hit: 0.7 }); ti.hit(0, 1, { drum: 'timp', p: 38 }); ti.roll(6, 2, 0.8, { drum: 'timp', m: 45 }); ti.hit(8, 1, { drum: 'timp', p: 38 });
    S.tr('L0', 'crash', { send: 0.4, vol: 0.5 }).hit(0, 0.8, { drum: 'crash' }); S.tr('L0', 'crash', { key: 'b', send: 0.4, vol: 0.5 }).hit(8, 0.85, { drum: 'crash' });
  }, '大廳主題的勝利版:法國號與小號唱 A→D→E→F#→A,弦樂往上跑,合唱、長號、定音鼓、鈸。');
})(typeof self !== 'undefined' ? self : globalThis);
