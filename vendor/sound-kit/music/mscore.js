/* ============================================
   music/mscore.js:譜面與編曲工具(sfx-library 2.0 配樂)
   ────────────────────────────────────────────
   作曲的人(歌曲檔)寫:旋律(音名:拍數)、和弦(Dm7 | Bb | F/A …)、節奏型,
   這裡負責把它們變成一個個音:
     · 旋律:'D5:1.5 E5:.5 F5:1 | A5:3'(| 是小節線,會檢查拍數),r = 休止、^ 重音、_ 輕、' 斷奏、~ 連到下一個同音
     · 和弦聲部:每一個和弦找「離上一個和弦最近」的排法(聲部進行),不會一直平行跳
     · 琶音、頑固音型、低音線(R 根音、3、5、7、8 八度、b 和弦低音)、鼓譜('x..o..x.')
     · 對位旋律:跟著和弦、跟主旋律反向走
     · 每個音的時間與力道都有一點點人味(不會像機器)
============================================ */
(function (root) {
  'use strict';
  const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  function noteNum(s) {
    const m = /^([A-Ga-g])([#b]*)(-?\d)$/.exec(s.trim()); if (!m) throw new Error('看不懂的音名:' + s);
    let pc = PC[m[1].toUpperCase()]; for (const c of m[2]) pc += c === '#' ? 1 : -1;
    return pc + 12 * (+m[3] + 1);
  }
  const pcOf = s => { const m = /^([A-G])([#b]?)/.exec(s); let p = PC[m[1]]; if (m[2] === '#') p++; if (m[2] === 'b') p--; return ((p % 12) + 12) % 12; };

  /* ---------- 和弦 ---------- */
  // 回傳 { root, bass, pcs(由重要到不重要), tones(相對根音) }
  const QUAL = [
    ['maj9', [0, 4, 7, 11, 14]], ['maj7', [0, 4, 7, 11]], ['m7b5', [0, 3, 6, 10]], ['mMaj7', [0, 3, 7, 11]], ['m11', [0, 3, 7, 10, 14, 17]], ['m9', [0, 3, 7, 10, 14]], ['m7', [0, 3, 7, 10]], ['m6', [0, 3, 7, 9]], ['madd9', [0, 3, 7, 14]],
    ['dim7', [0, 3, 6, 9]], ['dim', [0, 3, 6]], ['aug', [0, 4, 8]], ['+', [0, 4, 8]], ['sus2', [0, 2, 7]], ['sus4', [0, 5, 7]], ['7sus4', [0, 5, 7, 10]], ['add9', [0, 4, 7, 14]], ['6', [0, 4, 7, 9]],
    ['7b9', [0, 4, 7, 10, 13]], ['9', [0, 4, 7, 10, 14]], ['7', [0, 4, 7, 10]], ['5', [0, 7]], ['m', [0, 3, 7]], ['', [0, 4, 7]]
  ];
  const chordCache = {};
  function chord(sym) {
    if (chordCache[sym]) return chordCache[sym];
    const [main, slash] = sym.split('/');
    const m = /^([A-G][#b]?)(.*)$/.exec(main); if (!m) throw new Error('看不懂的和弦:' + sym);
    const r = pcOf(m[1]); let q = m[2];
    let tones = null; for (const [k, iv] of QUAL) if (q === k) { tones = iv; break; }
    if (!tones) throw new Error('看不懂的和弦性質:' + sym);
    // 重要程度:3 度 / 7 度 > 根音 > 延伸音 > 5 度
    const rank = iv => { const x = iv % 12; if (x === 3 || x === 4) return 0; if (x === 10 || x === 11) return 1; if (x === 0) return 2; if (x === 2 || x === 5 || x === 9 || x === 1 || x === 6 || x === 8) return 3; return 4; };
    const pcs = tones.slice().sort((a, b) => rank(a) - rank(b)).map(iv => (r + iv) % 12);
    const c = { sym, root: r, bass: slash ? pcOf(slash) : r, pcs: [...new Set(pcs)], tones, third: tones.find(x => x === 3 || x === 4), seventh: tones.find(x => x === 10 || x === 11) };
    return chordCache[sym] = c;
  }
  // 和弦內最接近 m 的音(方向 dir:0 最近、1 往上、-1 往下)
  function nearestTone(c, m, dir) {
    let best = null, bd = 99;
    for (let d = -12; d <= 12; d++) {
      if (dir > 0 && d <= 0) continue; if (dir < 0 && d >= 0) continue;
      const x = m + d; if (c.pcs.includes(((x % 12) + 12) % 12) && Math.abs(d) < bd) { bd = Math.abs(d); best = x; }
    }
    return best == null ? m : best;
  }
  // 聲部進行:在 [lo, hi] 裡選 n 個和弦音,離上一個排法最近、每個重要的音都有、間隔不擠
  function voicing(c, prev, lo, hi, n, o) {
    o = o || {};
    const cand = []; for (let x = lo; x <= hi; x++) if (c.pcs.includes(x % 12)) cand.push(x);
    if (cand.length <= n) return cand.slice();
    const need = c.pcs.slice(0, Math.min(n, o.noRoot ? c.pcs.length : c.pcs.length)).filter(p => !(o.noRoot && p === c.root && c.pcs.length > 2));
    let best = null, bs = 1e9;
    const pick = [], P = prev && prev.length ? prev.slice().sort((a, b) => a - b) : null;
    const center = o.center || (lo + hi) / 2;
    const rec = (start) => {
      if (pick.length === n) {
        let s = 0;
        const pcsHere = pick.map(x => x % 12);
        for (let i = 0; i < Math.min(need.length, 3); i++) if (!pcsHere.includes(need[i])) s += i === 0 ? 40 : 12;
        // 三度重複不好聽
        if (c.third != null) { const t = (c.root + c.third) % 12; if (pcsHere.filter(p => p === t).length > 1) s += 8; }
        for (let i = 1; i < n; i++) { const g = pick[i] - pick[i - 1]; if (g < (o.close ? 1 : 3)) s += o.close ? 2 : 9; if (g > 9 && i >= n - 2) s += (g - 9) * 1.5; }
        if (P) { for (let i = 0; i < n; i++) s += Math.abs(pick[i] - P[Math.min(i, P.length - 1)]) * 1.1; }
        else s += Math.abs(pick.reduce((a, b) => a + b, 0) / n - center) * 0.5;
        if (o.top != null) s += Math.abs(pick[n - 1] - o.top) * 0.6;
        if (s < bs) { bs = s; best = pick.slice(); }
        return;
      }
      for (let i = start; i < cand.length; i++) { pick.push(cand[i]); rec(i + 1); pick.pop(); }
    };
    rec(0);
    return best;
  }

  /* ---------- 旋律文字 ---------- */
  // 'D5:1.5 E5:.5^ r:1 F5:2~ F5:1' → [{ b, d, m, v, art }]
  function mel(str, o) {
    o = o || {}; const out = []; let b = 0, barStart = 0, bar = 0;
    const toks = str.replace(/\n/g, ' ').split(/\s+/).filter(Boolean);
    let tie = null;
    for (const tk of toks) {
      if (tk === '|') { if (o.barLen && Math.abs(b - barStart - o.barLen) > 1e-6) throw new Error(`第 ${bar + 1} 小節是 ${b - barStart} 拍(應該 ${o.barLen}):${str.slice(0, 60)}`); bar++; barStart = b; continue; }
      const m = /^([A-Ga-gr][#b]*-?\d?|\[[^\]]+\]):([\d.\/]+)([\^_'~>]*)$/.exec(tk);
      if (!m) throw new Error('看不懂的旋律記號:' + tk);
      let d = m[2].includes('/') ? m[2].split('/').reduce((a, x, i) => i ? a / +x : +x, 0) : +m[2];
      const mod = m[3] || '';
      if (m[1] === 'r') { b += d; tie = null; continue; }
      let v = o.v == null ? 0.7 : o.v;
      if (mod.includes('^')) v = Math.min(1, v + 0.17); if (mod.includes('>')) v = Math.min(1, v + 0.1); if (mod.includes('_')) v = Math.max(0.1, v - 0.18);
      const art = mod.includes("'") ? 'stac' : (o.art || null);
      const pitches = m[1].startsWith('[') ? m[1].slice(1, -1).split(',').map(noteNum) : [noteNum(m[1])];
      if (tie && tie.ms.length === pitches.length && tie.ms.every((x, i) => x === pitches[i] + (o.tp || 0))) {
        tie.notes.forEach(n => n.d += d);
      } else {
        const notes = pitches.map(p => ({ b: b + (o.at || 0), d, m: p + (o.tp || 0), v, art }));
        notes.forEach(n => out.push(n));
        tie = { ms: notes.map(n => n.m), notes };
      }
      if (!mod.includes('~')) tie = null;
      b += d;
    }
    if (o.barLen && b > barStart + 1e-6 && Math.abs(b - barStart - o.barLen) > 1e-6) throw new Error(`最後一小節是 ${b - barStart} 拍(應該 ${o.barLen}):${str.slice(0, 60)}`);
    out.total = b;
    return out;
  }

  /* ---------- 和弦進行 ---------- */
  // 'Dm | Bb C | F/A:2 C:1' → [{ b, d, c }]
  function prog(str, barLen) {
    const bars = str.split('|').map(s => s.trim()), out = [];
    bars.forEach((bs, i) => {
      const parts = bs.split(/\s+/).filter(Boolean); if (!parts.length) return;
      const withD = parts.map(p => { const [s, d] = p.split(':'); return { s, d: d ? +d : null }; });
      const fixed = withD.reduce((a, x) => a + (x.d || 0), 0), free = withD.filter(x => !x.d).length;
      let b = i * barLen;
      for (const x of withD) { const d = x.d || (barLen - fixed) / free; out.push({ b, d, c: chord(x.s), sym: x.s }); b += d; }
    });
    return out;
  }

  /* ---------- 一個樂段的編曲工具 ---------- */
  // S = block(song, blk, ctx):給歌曲檔的 arr(S) 用
  function block(song, blk, C) {
    const barLen = blk.bar || song.bar || 4, bars = blk.bars, bpm = blk.bpm || song.bpm, spb = 60 / bpm;
    const chords = blk.chords ? prog(blk.chords, barLen) : [];
    const tracks = new Map();
    const R = C.R;
    const S = {
      song, blk, barLen, bars, bpm, spb, beats: bars * barLen, chords, C, R,
      sec: b => b * spb,
      chordAt(b) { let c = chords[0]; for (const x of chords) if (x.b <= b + 1e-6) c = x; return c; },
      tr(layer, inst, o) {
        o = o || {}; const id = o.id || layer + ':' + inst + (o.key ? ':' + o.key : '');
        if (tracks.has(id)) return tracks.get(id);
        const t = makeTrack(S, id, layer, inst, o); tracks.set(id, t); return t;
      },
      tracks,
      mel: (s, o) => mel(s, Object.assign({ barLen }, o || {})),
      // 和弦聲部:每個和弦一組長音(art 預設 sus);every:每幾拍重新拉一次(長和弦也可以每小節換弓)
      pad(t, o) {
        o = o || {}; let prev = o.prev || null; const n = o.n || 3, lo = o.lo || 55, hi = o.hi || 74;
        const list = o.chords ? prog(o.chords, barLen) : chords;
        for (const x of list) {
          if (o.from != null && x.b < o.from) continue; if (o.to != null && x.b >= o.to) continue;
          const vc = voicing(x.c, prev, lo, hi, n, o); prev = vc;
          const ev = o.every || x.d;
          for (let b = x.b; b < x.b + x.d - 1e-6; b += ev) {
            const d = Math.min(ev, x.b + x.d - b);
            vc.forEach((m, k) => t.note(b + (o.stagger ? k * o.stagger : 0), d * (o.legato || 1.02), m, (o.v || 0.5) * (k === n - 1 ? (o.topV || 1) : 1), { art: o.art || 'sus' }));
          }
        }
        return prev;
      },
      // 低音線:pat = 'R:1 5:.5 8:.5 …'(每個和弦重複,或用 bar:true 照小節重複)
      bass(t, pat, o) {
        o = o || {}; const list = o.chords ? prog(o.chords, barLen) : chords;
        const toks = pat.split(/\s+/).filter(Boolean).map(s => { const [deg, d, mod] = s.split(':'); return { deg, d: +d, mod: mod || '' }; });
        const plen = toks.reduce((a, x) => a + x.d, 0);
        const lo = o.lo || 28, hi = o.hi || 50, base = o.base || 36;
        for (const x of list) {
          if (o.from != null && x.b < o.from) continue; if (o.to != null && x.b >= o.to) continue;
          const rootM = (() => { let m = base + ((x.c.bass - base) % 12 + 12) % 12; if (m > hi - 5) m -= 12; return m; })();
          for (let b = 0, k = 0; b < x.d - 1e-6; k++) {
            const tk = toks[k % toks.length]; const d = Math.min(tk.d, x.d - b);
            if (tk.deg !== 'r') {
              let m = rootM;
              const iv = { R: 0, b: 0, 3: x.c.third != null ? x.c.third : 4, 5: x.c.tones.includes(6) ? 6 : x.c.tones.includes(8) ? 8 : 7, 7: x.c.seventh != null ? x.c.seventh : 10, 8: 12, '-5': -5, '-4': -7 + 2, '2': 2, '4': 5, '6': 9, 'b7': 10, '-1': -1, '-2': -2 }[tk.deg];
              if (tk.deg === 'R') m = base + ((x.c.root - base) % 12 + 12) % 12, m = m > hi - 5 ? m - 12 : m;
              else m = rootM + (iv || 0);
              t.note(x.b + b, d * (tk.mod.includes("'") ? 0.5 : o.legato || 0.95), m + (o.tp || 0), (o.v || 0.7) * (tk.mod.includes('^') ? 1.15 : 1) * (k % (toks.length) === 0 ? 1 : 0.9), { art: tk.mod.includes("'") ? 'stac' : o.art });
            }
            b += tk.d;
          }
          void plen;
        }
      },
      // 琶音 / 頑固音型:idx = [0,1,2,1] 是和弦排法裡第幾個音(可以 + 7 代表高八度,寫 '0+')
      arp(t, idx, o) {
        o = o || {}; const step = o.step || 0.5, n = o.n || 4, lo = o.lo || 55, hi = o.hi || 79; let prev = null;
        const list = o.chords ? prog(o.chords, barLen) : chords;
        let k = o.phase || 0;
        for (const x of list) {
          if (o.from != null && x.b < o.from) continue; if (o.to != null && x.b >= o.to) continue;
          const vc = voicing(x.c, prev, lo, hi, n, o); prev = vc;
          for (let b = x.b; b < x.b + x.d - 1e-6; b += step, k++) {
            const ix = idx[k % idx.length]; if (ix == null || ix === '.') continue;
            const up = typeof ix === 'string' && ix.endsWith('+'), i = parseInt(ix, 10);
            const m = vc[Math.min(vc.length - 1, i)] + (up ? 12 : 0);
            const acc = o.acc ? o.acc[k % o.acc.length] : 1;
            t.note(b, (o.dur || step) * (o.legato || 1), m, (o.v || 0.5) * acc * (o.dyn ? o.dyn((b - x.b) / x.d, b) : 1), { art: o.art });
          }
        }
      },
      // 鼓譜:'x..o..x.'(每格 step 拍,整段重複);x 1、X 1.15、o 0.7、- 0.4;p 給音高(定音鼓)
      grid(t, pat, o) {
        o = o || {}; const step = o.step || 0.25, P = pat.replace(/\s|\|/g, ''); const from = o.from || 0, to = o.to == null ? S.beats : o.to;
        for (let k = 0, b = from; b < to - 1e-6; k++, b += step) {
          const ch = P[k % P.length]; const v = { x: 1, X: 1.15, o: 0.72, '-': 0.42, g: 0.3 }[ch]; if (!v) continue;
          const pv = o.vel ? o.vel(b) : 1;
          t.hit(b, (o.v || 0.8) * v * pv, { p: typeof o.p === 'function' ? o.p(b, S.chordAt(b)) : o.p, drum: o.drum, pan: o.pan });
        }
      },
      // 對位:用和弦音、半音或全音級進為主,跟主旋律反方向
      counter(t, melody, o) {
        o = o || {}; const step = o.step || 2, lo = o.lo || 60, hi = o.hi || 76; let cur = o.start || Math.round((lo + hi) / 2), lastMel = null;
        const pat = o.rhythm || null; let k = 0;
        for (let b = o.from || 0; b < (o.to == null ? S.beats : o.to) - 1e-6; k++) {
          const d = pat ? pat[k % pat.length] : step;
          const x = S.chordAt(b), mm = melody ? melody.filter(n => n.b <= b + 1e-6 && n.b + n.d > b).map(n => n.m)[0] : null;
          let dir = 0; if (mm != null && lastMel != null) dir = mm > lastMel ? -1 : mm < lastMel ? 1 : 0;
          let nx = nearestTone(x.c, cur + dir * 2, dir);
          if (nx > hi) nx -= 12; if (nx < lo) nx += 12;
          if (mm != null && Math.abs(nx - mm) < 3) nx = nearestTone(x.c, nx - 3, -1);
          t.note(b, d * 0.98, nx, (o.v || 0.5) * (k % 2 ? 0.92 : 1), { art: o.art });
          cur = nx; if (mm != null) lastMel = mm; b += d;
        }
      }
    };
    return S;
  }

  function makeTrack(S, id, layer, inst, o) {
    const notes = [];
    const t = {
      id, layer, inst, o, notes, part: o.part || null,
      note(b, d, m, v, x) { notes.push(Object.assign({ b, d, m, v: Math.max(0.05, Math.min(1, v == null ? 0.7 : v)) }, x || {})); return t; },
      hit(b, v, x) { notes.push(Object.assign({ b, d: 0.25, m: 60, v: Math.max(0.05, Math.min(1, v == null ? 0.8 : v)) }, x || {})); return t; },
      roll(b, d, v, x) { notes.push(Object.assign({ b, d, m: 60, v: v == null ? 0.7 : v, roll: true, cresc: true }, x || {})); return t; },
      swell(b, d, v, kind) { notes.push({ b, d, m: 60, v: v == null ? 0.6 : v, swell: true, kind: kind || 'swell' }); return t; },
      // 旋律:接受 mel() 的結果或文字;legato:同一條線上相連的音用滑音接(獨奏弦、二胡、尺八)
      mel(src, mo) {
        mo = mo || {}; const list = typeof src === 'string' ? S.mel(src, mo) : src;
        let last = null;
        for (const n of list) {
          if (mo.from != null && n.b < mo.from) continue; if (mo.to != null && n.b >= mo.to) continue;
          const x = { art: n.art || mo.art };
          if (mo.glide && last && Math.abs(last.b + last.d - n.b) < 0.05 && Math.abs(last.m - n.m) <= (mo.glide === true ? 5 : mo.glide) && last.m !== n.m) x.from = last.m + (mo.tp || 0) * 0;
          const m = n.m + (typeof src === 'string' ? 0 : (mo.tp || 0));
          notes.push(Object.assign({ b: n.b + (typeof src === 'string' ? 0 : (mo.at || 0)), d: n.d * (mo.legato || (x.art === 'stac' ? 1 : 1.0)), m, v: Math.max(0.05, Math.min(1, n.v * (mo.vk || 1))) }, x, mo.extra || {}));
          last = n;
        }
        return t;
      },
      amb(b, d, type, v) { notes.push({ b, d, m: 60, v: v == null ? 0.5 : v, amb: type }); return t; }
    };
    return t;
  }

  const SCORE = { noteNum, pcOf, chord, voicing, nearestTone, mel, prog, block };
  if (typeof module !== 'undefined' && module.exports) module.exports = SCORE;
  else root.SfxMScore = SCORE;
})(typeof self !== 'undefined' ? self : this);
