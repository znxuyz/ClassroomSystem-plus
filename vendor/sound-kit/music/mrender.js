/* ============================================
   music/mrender.js:把一個樂段算成四層音軌(sfx-library 2.0 配樂)
   ────────────────────────────────────────────
   一首曲子分成好幾個樂段(8 小節左右),每個樂段算成四層:
     L0 探索:主旋律、和聲、環境音(單獨聽就是完整的音樂)
     L1 戰鬥:頑固音型、低音線、輕打擊、對位
     L2 激烈:大鼓、銅管、鈸
     L3 高潮:合唱全開、高音弦八度(Boss 第二階段、終章)
   每一層各自帶這首曲子的空間殘響(殘響是線性的,四層加起來 = 整首一起算)。
   樂段結尾多算幾秒「尾巴」(殘響、延音),播放時跟下一段重疊,接起來不會斷。
   樂段開頭可以有「弱起」(pre 拍,例如上揚、弱起拍),播放時往前提早開始。
============================================ */
(function (root) {
  'use strict';
  const M = (typeof SfxMDSP !== 'undefined') ? SfxMDSP : require('./mdsp.js');
  const I = (typeof SfxMInst !== 'undefined') ? SfxMInst : require('./minst.js');
  const SC = (typeof SfxMScore !== 'undefined') ? SfxMScore : require('./mscore.js');
  const SONGS = (typeof SfxMSongs !== 'undefined') ? SfxMSongs : (typeof require !== 'undefined' ? require('./songs.js') : null);
  if (typeof SfxMLevels === 'undefined' && typeof require !== 'undefined') { try { require('./levels.js'); } catch (e) { } }
  const QUAL = { high: { sr: 32000, Q: 1 }, mid: { sr: 24000, Q: 0.6 }, low: { sr: 22050, Q: 0.35 } };
  const LAYERS = ['L0', 'L1', 'L2', 'L3'];
  // 分軌試聽用的「聲部」
  const PART = { bowed: 'strings', pluck: 'plucked', modal: 'mallets', brass: 'brass', wind: 'winds', reed: 'winds', organ: 'keys', choir: 'choir', drum: 'perc', amb: 'amb', fx: 'perc' };
  const PART_NAME = { lead: '主旋律', strings: '弦樂', brass: '銅管', winds: '木管', choir: '合唱', plucked: '撥弦', mallets: '敲擊旋律', keys: '管風琴與和聲墊', perc: '打擊樂', amb: '環境音', solo: '獨奏' };

  function render(songId, blockId, o) {
    o = o || {};
    const t0 = Date.now();
    const song = SONGS.get(songId); if (!song) throw new Error('沒有這首:' + songId);
    const blk = song.blocks[blockId]; if (!blk) throw new Error(songId + ' 沒有樂段 ' + blockId);
    const q = QUAL[o.q || 'high'] || QUAL.high, sr = o.sr || q.sr;
    const R = M.rng(M.hash(songId + '/' + blockId + '/' + (o.seed || 0)));
    const C = { sr, Q: q.Q, R };
    const S = SC.block(song, blk, C);
    blk.arr(S, C);
    const spb = S.spb, beats = S.beats;
    const preB = blk.pre || 0, pre = Math.round(preB * spb * sr);
    const len = Math.round(beats * spb * sr);
    const space = Object.assign({}, song.space || {}, blk.space || {});
    if (q.Q < 0.5) space.t60 = (space.t60 || 2.2) * 0.8;
    const tail = Math.ceil(Math.min(5, (space.t60 || 2.2) * 1.05 + 0.6) * sr);
    const total = pre + len + tail;
    const out = {}, parts = o.parts ? {} : null, wantPart = o.part || null;
    const sends = {};
    const lv = song.lv || 1;
    const H = o.noHuman ? 0 : 1;
    for (const tr of S.tracks.values()) {
      if (!tr.notes.length) continue;
      if (o.layer && tr.layer !== o.layer) continue;
      const kind = I.KIND[tr.inst] || 'bowed';
      const part = tr.part || (tr.o.lead ? 'lead' : PART[kind]);
      if (wantPart && part !== wantPart) continue;
      tr.buf = M.stereo(sr, total);
      for (const n of tr.notes) {
        const perc = kind === 'drum' || kind === 'amb';
        const jitter = H * (perc ? 0.0025 : 0.006) * (R() * 2 - 1);
        const d = n.d * spb;
        const v = Math.max(0.05, Math.min(1, n.v * (1 + H * (R() * 2 - 1) * (perc ? 0.05 : 0.06))));
        const i0 = pre + Math.round((n.b * spb + jitter + (tr.o.delay || 0)) * sr);
        const pan = n.pan != null ? n.pan : (tr.o.pan || 0) + (tr.o.spread ? (R() * 2 - 1) * tr.o.spread : 0);
        const nn = Object.assign({}, n, { i0, d, v, pan });
        if (n.roll || n.swell) nn.d = d;
        if (n.amb) nn.d = d;
        if (tr.first == null || i0 < tr.first) tr.first = i0;
        try { I.play(tr, nn, C); } catch (e) { throw new Error(`${songId}/${blockId} ${tr.id} 第 ${n.b} 拍:${e.message}`); }
      }
      I.postTrack(tr);
      const LV = !o.raw && root.SfxMLevels && root.SfxMLevels[songId];
      const g = (tr.o.vol == null ? 1 : tr.o.vol) * lv * (LV ? (LV.gain || 1) * ((LV.parts && LV.parts[tr.layer + ':' + part]) || 1) : 1);
      const L = tr.layer;
      const tgt = parts ? (parts[L] = parts[L] || {})[part] = parts[L][part] || M.stereo(sr, total) : null;
      const dst = out[L] = out[L] || M.stereo(sr, total);
      const snd = sends[L] = sends[L] || M.stereo(sr, total);
      const sg = tr.o.send == null ? 0.25 : tr.o.send;
      const B = tr.buf;
      for (let i = 0; i < total; i++) {
        const a = B.L[i] * g, b = B.R[i] * g;
        dst.L[i] += a; dst.R[i] += b;
        if (sg) { snd.L[i] += a * sg; snd.R[i] += b * sg; }
        if (tgt) { tgt.L[i] += a; tgt.R[i] += b; }
      }
      // 分軌:殘響也要跟著(每個聲部自己算一次殘響,只在試聽台分軌時)
      if (tgt && sg) {
        const sb = M.stereo(sr, total); for (let i = 0; i < total; i++) { sb.L[i] = B.L[i] * g * sg; sb.R[i] = B.R[i] * g * sg; }
        const w = M.reverb(sb, space, 0);
        for (let i = 0; i < total && i < w.n; i++) { tgt.L[i] += w.L[i]; tgt.R[i] += w.R[i]; }
      }
      tr.buf = null;
    }
    // 每一層的殘響
    for (const L of Object.keys(out)) {
      const s = sends[L];
      const w = M.reverb(s, space, 0);
      const d = out[L];
      for (let i = 0; i < total && i < w.n; i++) { d.L[i] += w.L[i]; d.R[i] += w.R[i]; }
      // 母帶等化:中低頻(糊的地方)收一點、高頻的空氣感補一點
      M.eqChain(d, song.master || [['peak', 260, 0.8, -1.5], ['highshelf', 5000, 0.7, 2]]);
      // 安全:極端的峰值圓滑地壓住(正常不會碰到)
      for (const ch of [d.L, d.R]) for (let i = 0; i < total; i++) { const x = ch[i]; if (x > 0.9 || x < -0.9) ch[i] = Math.sign(x) * (0.9 + 0.1 * Math.tanh((Math.abs(x) - 0.9) / 0.1)); }
    }
    // 開頭、結尾淡入淡出(避免「喀」)
    for (const L of Object.keys(out)) { const d = out[L]; const f = Math.min(64, total); for (let i = 0; i < f; i++) { const k = i / f; d.L[i] *= k; d.R[i] *= k; d.L[total - 1 - i] *= k; d.R[total - 1 - i] *= k; } }
    return { song: songId, block: blockId, q: o.q || 'high', sr, pre, len, tail, total, bpm: S.bpm, bar: S.barLen, bars: S.bars, layers: out, parts, ms: Date.now() - t0 };
  }

  // 一首曲子的播放順序:intro 先一次,之後 loop(每一格可以是陣列 = 隨機挑一個)
  function plan(song, mode) {
    const f = (song.form && (song.form[mode] || song.form.loop)) || Object.keys(song.blocks);
    return f;
  }
  // 整首(給 QA、離線測試):依順序把每個樂段疊起來(尾巴跟下一段重疊)
  function renderSeq(songId, seq, o) {
    o = o || {};
    const parts = seq.map(b => render(songId, b, o));
    const sr = parts[0].sr;
    let t = 0; const starts = [];
    for (const p of parts) { starts.push(t); t += p.len; }
    const total = t + parts[parts.length - 1].tail + parts[0].pre;
    const off = parts[0].pre;
    const mixK = o.mix || { L0: 1, L1: 1, L2: 1, L3: 1 };
    const out = M.stereo(sr, total);
    parts.forEach((p, k) => {
      const at = off + starts[k] - p.pre;
      const mk = typeof mixK === 'function' ? mixK(k, p) : mixK;
      for (const L of Object.keys(p.layers)) {
        const g = mk[L] == null ? 0 : mk[L]; if (!g) continue;
        const s = p.layers[L];
        for (let i = 0; i < p.total && at + i < total; i++) { if (at + i < 0) continue; out.L[at + i] += s.L[i] * g; out.R[at + i] += s.R[i] * g; }
      }
    });
    return { sr, out, starts: starts.map(x => x + off), parts, total };
  }

  const API = { render, renderSeq, plan, QUAL, LAYERS, PART, PART_NAME };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.SfxMRender = API;
})(typeof self !== 'undefined' ? self : globalThis);
