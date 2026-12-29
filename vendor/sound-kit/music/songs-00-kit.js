/* ============================================
   music/songs-00-kit.js:曲子共用的編曲手法(sfx-library 2.0 配樂)
   每一首的主題、和聲、節奏都是自己寫的;這裡只放「怎麼把它編給樂團」的共用手法,
   例如過門、鈸、弦樂十六分音符頑固音型、銅管和弦重擊。
============================================ */
(function (root) {
  'use strict';
  const D = root.SfxMSongs || (typeof require !== 'undefined' ? require('./songs.js') : null);
  const SC = root.SfxMScore || (typeof require !== 'undefined' ? require('./mscore.js') : null);
  const K = {
    // 頑固音型:每個和弦用相對根音的半音數 pat(例如 [0,0,7,0,8,0,7,0]),step 拍一格
    ost(S, t, pat, o) {
      o = o || {}; const step = o.step || 0.25, base = o.base || 48;
      for (const x of S.chords) {
        if (o.from != null && x.b < o.from) continue; if (o.to != null && x.b >= o.to) continue;
        let r = base + ((x.c.root - base) % 12 + 12) % 12; if (r > (o.hi || base + 7)) r -= 12;
        let k = 0;
        for (let b = x.b; b < x.b + x.d - 1e-6; b += step, k++) {
          const iv = pat[k % pat.length]; if (iv == null) continue;
          const acc = o.acc ? o.acc[k % o.acc.length] : (k % 4 === 0 ? 1.12 : 0.9);
          t.note(b, step * (o.legato || 0.9), r + iv, (o.v || 0.6) * acc, { art: o.art || 'stac' });
        }
      }
    },
    // 小節最後的過門(小鼓 / 通鼓漸強),bars 從第幾小節開始(0 起)
    fill(S, t, bar, o) {
      o = o || {}; const b0 = bar * S.barLen + (o.at == null ? S.barLen - (o.len || 1) : o.at), len = o.len || 1, step = o.step || 0.25;
      for (let b = b0, k = 0; b < b0 + len - 1e-6; b += step, k++) t.hit(b, (o.v || 0.7) * (0.6 + 0.4 * (b - b0) / len), { p: o.p ? o.p[k % o.p.length] : undefined });
    },
    // 銅管和弦重擊(和弦的排法、在哪幾拍)
    stabs(S, t, beats, o) {
      o = o || {};
      let prev = null;
      for (const b of beats) {
        const x = S.chordAt(b); const vc = SC.voicing(x.c, prev, o.lo || 53, o.hi || 72, o.n || 4, o); prev = vc;
        vc.forEach(m => t.note(b, o.d || 0.5, m, o.v || 0.85, { art: o.art || 'marc' }));
      }
    },
    // 和弦每個音的長音給合唱(母音在軌道上)
    choirPad(S, t, o) { return S.pad(t, Object.assign({ n: 4, lo: 55, hi: 76, v: 0.45, art: 'sus' }, o || {})); },
    // 主題的旋律在一段裡重複出現時,讓它一次比一次有變化:換八度、加裝飾
    octave: (mel, k) => mel.map(n => Object.assign({}, n, { m: n.m + 12 * k })),
    shift: (mel, b) => mel.map(n => Object.assign({}, n, { b: n.b + b })),
    vel: (mel, k) => mel.map(n => Object.assign({}, n, { v: Math.min(1, n.v * k) }))
  };
  /* ════ 通用的「樂團配器」:每首曲子給自己的配器單(rec),旋律與和聲照那一首自己的 ════
     rec = {
       bed:   [{ inst, layer, n, lo, hi, v, art, every, vol, pan, send, eq }],   和聲長音
       bass:  { inst, pat, base, hi, v, art, layer },                            低音線
       arp:   { inst, idx, step, n, lo, hi, v, dur, layer },                     琶音
       spark: { inst, idx, step, lo, hi, v },                                    高音點綴
       haze:  { vowel, sex, lo, hi, v, n },                                      很輕的合唱和聲(探索層)
       amb:   'forest',                                                          環境音
       combat: { drums: [{ inst, grid, step, v, p, pan, hit }], ost: { inst, pat, base, step, v, art }, bass: {…}, counter: { inst, step, lo, hi, v } },
       intense: { drums: [...], double: { inst, oct, art, vol }, stabs: { inst, beats(每小節的第幾拍), lo, hi, n }, crash: true, fill: { inst, len, p } },
       climax: { double: { inst, oct }, choir: [{ vowel, sex, lo, hi, n, v }] }
     } */
  const tr = (S, L, x, key, extra) => S.tr(L, x.inst, Object.assign({ key, pan: x.pan, send: x.send, vol: x.vol, eq: x.eq, hit: x.hit, drum: x.drum, vowel: x.vowel, sex: x.sex, voices: x.voices, part: x.part }, extra || {}));
  function drums(S, L, list, o) {
    (list || []).forEach((d, i) => {
      const t = tr(S, L, d, 'd' + i);
      S.grid(t, d.grid, { step: d.step || 0.25, v: d.v || 0.75, drum: d.drum || d.inst, p: d.p, from: d.from, to: d.to, vel: d.vel });
    });
  }
  function doubles(S, L, x, mel, key) {
    if (!x || !mel) return;
    const t = tr(S, L, x, key || 'dbl');
    t.mel(K.octave(mel, x.oct || 0).filter(n => n.m >= (x.min || 24) && n.m <= (x.max || 100)), { art: x.art, glide: x.glide });
  }
  K.layers = function (S, rec, mel, o) {
    o = o || {};
    const L0 = o.L0 === false ? null : 'L0';
    if (L0) {
      (rec.bed || []).forEach((b, i) => S.pad(tr(S, b.layer || 'L0', b, 'bed' + i), { n: b.n || 3, lo: b.lo, hi: b.hi, v: (b.v || 0.4) * (o.bedV || 1), art: b.art || 'sus', every: b.every, noRoot: b.noRoot, close: b.close }));
      if (rec.bass) S.bass(tr(S, rec.bass.layer || 'L0', rec.bass, 'bass'), rec.bass.pat || 'b:' + S.barLen, { base: rec.bass.base || 36, hi: rec.bass.hi || 48, v: rec.bass.v || 0.5, art: rec.bass.art, legato: rec.bass.legato || 1.0 });
      if (rec.arp && o.arp !== false) { const a = Object.assign({}, rec.arp, o.arp || {}); S.arp(tr(S, a.layer || 'L0', a, 'arp'), a.idx, { step: a.step || 0.5, n: a.n || 4, lo: a.lo, hi: a.hi, v: a.v || 0.4, dur: a.dur, art: a.art, acc: a.acc }); }
      if (rec.spark && o.spark !== false) { const a = rec.spark; S.arp(tr(S, 'L0', a, 'spark'), a.idx, { step: a.step || 0.5, n: 4, lo: a.lo, hi: a.hi, v: a.v || 0.3, dur: a.dur || 1 }); }
      if (rec.haze && o.haze !== false) { const h = rec.haze; S.pad(tr(S, 'L0', Object.assign({ inst: 'choir' }, h), 'haze'), { n: h.n || 3, lo: h.lo || 60, hi: h.hi || 76, v: h.v || 0.3, art: 'sus', every: h.every }); }
      if (rec.amb) tr(S, 'L0', { inst: 'amb', vol: rec.ambVol || 0.6, send: 0.15 }, 'amb').amb(0, S.beats + 1, rec.amb, 0.5);
    }
    const cb = rec.combat; if (cb && o.combat !== false) {
      drums(S, 'L1', cb.drums);
      if (cb.ost) K.ost(S, tr(S, 'L1', cb.ost, 'ost'), cb.ost.pat, { base: cb.ost.base, hi: cb.ost.hi, step: cb.ost.step || 0.25, v: cb.ost.v || 0.5, art: cb.ost.art || 'stac', acc: cb.ost.acc });
      if (cb.arp) S.arp(tr(S, 'L1', cb.arp, 'arp'), cb.arp.idx, { step: cb.arp.step || 0.5, n: cb.arp.n || 3, lo: cb.arp.lo, hi: cb.arp.hi, v: cb.arp.v || 0.45, art: cb.arp.art || 'stac', acc: cb.arp.acc });
      if (cb.bass) S.bass(tr(S, 'L1', cb.bass, 'bass'), cb.bass.pat, { base: cb.bass.base || 36, hi: cb.bass.hi || 48, v: cb.bass.v || 0.6, art: cb.bass.art });
      if (cb.counter && mel) S.counter(tr(S, 'L1', cb.counter, 'ctr'), mel, { step: cb.counter.step || 2, lo: cb.counter.lo, hi: cb.counter.hi, v: cb.counter.v || 0.42, art: cb.counter.art, rhythm: cb.counter.rhythm });
    }
    const it = rec.intense; if (it && o.intense !== false) {
      drums(S, 'L2', it.drums);
      doubles(S, 'L2', it.double, o.dblMel || mel);
      if (it.stabs) { const st = it.stabs, beats = []; for (let bar = 0; bar < S.bars; bar++) (st.beats || [0]).forEach(b => beats.push(bar * S.barLen + b)); K.stabs(S, tr(S, 'L2', st, 'stab'), beats.filter(b => b < S.beats), { lo: st.lo || 48, hi: st.hi || 67, n: st.n || 3, d: st.d || 0.5, v: st.v || 0.8, art: st.art }); }
      if (it.crash !== false && o.crash !== false) tr(S, 'L2', { inst: 'crash', send: 0.35, vol: it.crashVol || 0.45 }, 'cy').hit(0, 0.75, { drum: 'crash' });
      if (it.fill) { const f = it.fill; K.fill(S, tr(S, 'L2', f, 'fill'), S.bars - 1, { at: S.barLen - (f.len || 1), len: f.len || 1, step: f.step || 0.25, v: f.v || 0.8, p: f.p }); }
      if (it.timp !== false && it.timpGrid) { const ti = tr(S, 'L2', { inst: 'timp', send: 0.4, vol: it.timpVol || 0.7, hit: 0.6 }, 'timp'); S.grid(ti, it.timpGrid, { step: it.timpStep || 0.25, v: 0.75, drum: 'timp', p: (b, x) => { const r = ((x.c.root - 40) % 12 + 12) % 12; return 40 + (r > 7 ? r - 12 : r); } }); }
    }
    const cx = rec.climax; if (cx && o.climax !== false) {
      doubles(S, 'L3', cx.double, o.dblMel || mel, 'cdbl');
      (cx.choir || []).forEach((c, i) => S.pad(tr(S, 'L3', Object.assign({ inst: 'choir' }, c), 'ch' + i), { n: c.n || 3, lo: c.lo || 60, hi: c.hi || 79, v: c.v || 0.5, art: 'sus', every: c.every }));
      if (cx.drums) drums(S, 'L3', cx.drums);
    }
  };
  // 主旋律:一首曲子在一段裡的「獨唱者」
  K.lead = (S, inst, mel, o) => { o = o || {}; const t = S.tr(o.layer || 'L0', inst, Object.assign({ key: 'lead' + (o.key || ''), lead: true, pan: o.pan == null ? -0.1 : o.pan, send: o.send == null ? 0.5 : o.send, vol: o.vol }, o.opts || {})); t.mel(mel, { glide: o.glide, art: o.art }); return t; };
  // 調性移動(和弦文字整段移 n 個半音)
  K.tpChords = (s, n) => s.replace(/([A-G])(#|b)?/g, (m, l, a) => { const pcs = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']; const P = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }; const p = P[l] + (a === '#' ? 1 : a === 'b' ? -1 : 0) + n; return pcs[((p % 12) + 12) % 12]; });

  // 共用的曲子骨架:序奏 I、A、B、C、A2;每段的主奏與伴奏照這一首的設定
  K.region = function region(id, meta) {
    const { MEL, CH, rec, lead } = meta;
    const intro = meta.intro || {};
    const L = (S, which, m) => { const x = lead[which]; if (!x) return; K.lead(S, x.inst, K.octave(m, x.oct || 0), { pan: x.pan, vol: x.vol, glide: x.glide, art: x.art, send: x.send, opts: x.opts }); if (x.dbl) K.lead(S, x.dbl.inst, K.octave(m, x.dbl.oct || 0), { key: 'd', pan: x.dbl.pan, vol: x.dbl.vol || 0.6, art: x.dbl.art, opts: x.dbl.opts }); };
    const blocks = {
      I: {
        bars: intro.bars || 4, chords: intro.chords || CH.A.split('|').slice(0, intro.bars || 4).join('|'), arr(S) {
          K.layers(S, rec, null, { combat: false, intense: false, climax: false, bedV: 0.8, spark: intro.spark });
          if (intro.mel) K.lead(S, (lead.I || lead.A).inst, S.mel(intro.mel, { v: 0.55 }), { pan: (lead.I || lead.A).pan, vol: 0.9, glide: (lead.A || {}).glide, opts: (lead.I || lead.A).opts });
          tr0(S).swell(Math.max(0, S.beats - 4 * (S.barLen / 4) * 2), Math.min(S.beats, 2 * S.barLen), 0.45, 'swell');
          if (meta.extra) meta.extra(S, 'I');
        }
      }
    };
    for (const b of ['A', 'B', 'C', 'A2']) {
      const src = b === 'A2' ? 'A' : b;
      blocks[b] = {
        bars: meta.bars || 8, chords: CH[src], arr(S) {
          const m = S.mel(MEL[src], { v: 0.7 });
          L(S, b, m);
          const o = Object.assign({}, (meta.blockOpt || {})[b] || {});
          if (b === 'A2' && lead.A2 && lead.A2.counter) { const c = lead.A2.counter; S.counter(S.tr('L0', c.inst, { key: 'ctr0', pan: c.pan || 0.3, send: 0.5, vol: c.vol || 0.6 }), K.octave(m, lead.A2.oct || 0), { step: c.step || S.barLen / 2, lo: c.lo, hi: c.hi, v: c.v || 0.42 }); }
          K.layers(S, rec, m, Object.assign({ dblMel: meta.dbl ? K.octave(m, meta.dbl[b] || 0) : m }, o));
          if (meta.extra) meta.extra(S, b, m);
        }
      };
    }
    D.def(id, Object.assign({ kind: meta.kind || 'region', form: { intro: 'I', loop: ['A', 'B', ['A2', 'A'], 'C', ['B', 'A2']] }, blocks }, meta.def));
  };
  const tr0 = S => S.tr('L0', 'fx', { send: 0.6, vol: 0.35 });

  /* ════ Boss 曲的骨架 ════
     I 開場(重擊 + 低音銅管 + 定音鼓滾奏 + 上揚)→ 第一階段 loop:A、B、A2、C
     有第二階段的(守門者):T2 過場(鑼、合唱漸強、全團重擊)→ D(A 主題升調、合唱全開)、E(B 主題)、D2
     第三階段(真身):T3 → F、G
     meta: { MEL: {A,B,C}, CH: {A,B,C}, lead: {A,B,C,A2,D,E}, rec, rec2(第二階段加強), up(第二階段升幾個半音), bpm2 } */
  K.boss = function boss(id, meta) {
    const { MEL, CH, rec, lead } = meta;
    const bars = meta.bars || 8;
    const L = (S, x, m) => { if (!x) return; K.lead(S, x.inst, K.octave(m, x.oct || 0), { pan: x.pan, vol: x.vol, glide: x.glide, art: x.art, send: x.send, opts: x.opts }); if (x.dbl) K.lead(S, x.dbl.inst, K.octave(m, x.dbl.oct || 0), { key: 'd', pan: x.dbl.pan, vol: x.dbl.vol || 0.6, art: x.dbl.art, opts: x.dbl.opts }); };
    const merge = (a, b) => { const o = Object.assign({}, a); for (const k of Object.keys(b || {})) o[k] = (a[k] && typeof a[k] === 'object' && !Array.isArray(a[k])) ? Object.assign({}, a[k], b[k]) : b[k]; return o; };
    const blocks = {};
    const first = CH.A.split('|')[0].trim().split(/[\s:]/)[0];
    const dom = meta.dom || CH.A.split('|')[bars - 1].trim().split(/[\s:]/)[0];
    blocks.I = {
      bars: 2, chords: first + ' | ' + dom, arr(S) {
        const c0 = S.chords[0].c, root = 36 + ((c0.root - 36) % 12 + 12) % 12;
        S.tr('L0', 'boom', { send: 0.4, vol: 0.9, hit: 0.8 }).hit(0, 1, { drum: 'boom' });
        const lb = S.tr('L0', 'tbn', { send: 0.4, vol: 0.9 });
        (meta.introHits || [0, 1.5, 3]).forEach(x => { lb.note(x, 0.6, root - 12, 0.9, { art: 'marc' }); lb.note(x, 0.6, root, 0.9, { art: 'marc' }); });
        S.tr('L0', 'timp', { send: 0.4, vol: 0.8, hit: 0.7 }).roll(S.barLen, S.barLen - 0.2, 0.9, { drum: 'timp', m: root });
        S.tr('L0', 'fx', { send: 0.5, vol: 0.6 }).swell(S.barLen, S.barLen, 0.8, 'riser');
        const d = S.chords[1].c, ch = S.tr('L3', 'choir', { send: 0.6, vol: 0.9, vowel: 'a', sex: 'm', voices: 6 });
        SC.voicing(d, null, 48, 67, 4).forEach(m => ch.note(S.barLen, S.barLen, m, 0.7, { art: 'swell' }));
        if (meta.extra) meta.extra(S, 'I');
      }
    };
    const mk = (name, src, o) => {
      blocks[name] = {
        bars, bpm: o.bpm, chords: o.tp ? K.tpChords(CH[src], o.tp) : CH[src], arr(S) {
          const m = S.mel(MEL[src], { v: 0.8, tp: o.tp || 0 });
          L(S, lead[name] || lead[src], m);
          const r = o.p2 ? merge(rec, meta.rec2 || {}) : rec;
          K.layers(S, r, m, Object.assign({ dblMel: m }, o.lay || {}));
          if (o.p2 && meta.choirSing !== false) { const w = S.tr('L3', 'choir', { key: 'sing', vowel: 'a', sex: 'f', voices: 6, send: 0.55, vol: 0.85 }); w.mel(K.octave(m, (meta.singOct || {})[src] || 0).filter(n => n.m >= 57 && n.m <= 84), { art: 'sus' }); }
          if (meta.extra) meta.extra(S, name, m);
        }
      };
    };
    mk('A', 'A', {}); mk('B', 'B', {}); mk('A2', 'A', { lay: { crash: false } });
    if (MEL.C) mk('C', 'C', {});
    const form = { intro: 'I', loop: MEL.C ? ['A', 'B', ['A2', 'A'], 'C'] : ['A', 'B', ['A2', 'A']] };
    const transition = (name, tp, bpm) => {
      blocks[name] = {
        bars: 2, bpm, chords: K.tpChords(dom, tp) + ' | ' + K.tpChords(dom, tp), arr(S) {
          const c = S.chords[0].c, root = 36 + ((c.root - 36) % 12 + 12) % 12;
          S.tr('L0', 'tamtam', { send: 0.5, vol: 0.9, hit: 0.8 }).hit(0, 1, { drum: 'tamtam' });
          S.tr('L0', 'boom', { send: 0.4, vol: 0.9, hit: 0.8 }).hit(0, 1, { drum: 'boom' });
          const ch = S.tr('L0', 'choir', { send: 0.6, vol: 1.0, vowel: 'a', sex: 'f', voices: 6 });
          SC.voicing(c, null, 60, 79, 5).forEach(m => ch.note(0, S.barLen, m, 0.75, { art: 'swell' }));
          S.tr('L0', 'fx', { send: 0.5, vol: 0.6 }).swell(0, S.barLen, 0.8, 'riser');
          const all = S.tr('L0', 'tbn', { send: 0.4, vol: 1.0 }), hn = S.tr('L0', 'horn', { send: 0.4, vol: 0.9 }), tk = S.tr('L0', 'taiko', { send: 0.35, vol: 0.9, hit: 0.8 });
          const hits = meta.tHits || [0, 1.5, 3].map(x => S.barLen + x * S.barLen / 4);
          const up = SC.voicing(c, null, 57, 74, 3);
          hits.forEach(b => { [root - 12, root].forEach(m => all.note(b, 0.5, m, 0.95, { art: 'marc' })); up.forEach(m => hn.note(b, 0.5, m, 0.95, { art: 'marc' })); tk.hit(b, 1, { drum: 'taiko', p: 55 }); });
          S.tr('L0', 'snare', { send: 0.3, vol: 0.6, hit: 0.5 }).roll(S.beats - S.barLen / 4, S.barLen / 4, 0.8, { drum: 'snare' });
          if (meta.extra) meta.extra(S, name);
        }
      };
    };
    if (meta.phases >= 2) {
      const tp = meta.up == null ? 1 : meta.up, bpm2 = meta.bpm2 || Math.round(meta.def.bpm * 1.04);
      transition('T2', tp, bpm2);
      mk('D', 'A', { tp, bpm: bpm2, p2: true }); mk('E', 'B', { tp, bpm: bpm2, p2: true }); mk('D2', 'A', { tp, bpm: bpm2, p2: true, lay: { crash: false } });
      form.t2 = 'T2'; form.p2 = ['D', 'E', ['D2', 'D']];
      if (MEL.C) { mk('E2', 'C', { tp, bpm: bpm2, p2: true }); form.p2 = ['D', 'E', ['D2', 'D'], 'E2']; }
    }
    if (meta.phases >= 3) {
      const tp = (meta.up == null ? 1 : meta.up) * 2, bpm3 = meta.bpm3 || Math.round(meta.def.bpm * 1.08);
      transition('T3', tp, bpm3);
      mk('F', 'A', { tp, bpm: bpm3, p2: true }); mk('G', 'B', { tp, bpm: bpm3, p2: true });
      form.t3 = 'T3'; form.p3 = ['F', 'G', 'F'];
    }
    D.def(id, Object.assign({ kind: 'boss', phases: meta.phases || 1, form, blocks }, meta.def));
  };

  if (D) D.kit = K;
  if (typeof module !== 'undefined' && module.exports) module.exports = K;
})(typeof self !== 'undefined' ? self : globalThis);
