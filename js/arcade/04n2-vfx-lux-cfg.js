/* ============================================
   秘儀地城 · 樣品級演出層的每招設定(v3.0.1)
   ────────────────────────────────────────────
   共用演出層(04n)照這張表替每一招換顏色、主角實體的造型、出手動作,
   以及命中時疊上的收尾招式,讓同一套手法在每一招長得不一樣。
   照卡牌 id 寫;沒寫到的招照元素自動挑。只改畫面。
============================================ */

(() => {
  if (typeof ArcVfx === 'undefined' || !ArcVfx.luxInstall) return;
  const C = ArcVfx.luxCfg;
  const GOLD = 0xffb020, GOLDH = 0xfff0b0;

  /* ── 盧恩:北歐符文,金色與餘燼,實體多是刻著符文的劍、盾、冠 ── */
  Object.assign(C, {
    fehu:        { shape: 'star',  c: GOLD,     h: GOLDH,    fl: ['coins', 'crown'] },
    jera:        { shape: 'crest', c: 0x5ab838, h: 0xe0ffb0, cell: 'leaf', fl: ['spikes', 'bloom'] },
    othala:      { shape: 'crest', c: 0xffb040, h: 0xfff0c0, move: 'self' },
    hagalaz:     { shape: 'star',  c: 0x3a9cff, h: 0xd8f0ff, cell: 'snow', fl: ['bloom', 'pillars'] },
    isa:         { shape: 'crest', c: 0x48b8ff, h: 0xe0f6ff, cell: 'snow', fl: ['spikes'] },
    nauthiz:     { shape: 'crest', c: 0x8a40ff, h: 0xe8d0ff, fl: ['chains', 'glyphs'] },
    thurisaz:    { shape: 'blade', c: 0xd0802a, h: 0xffe0b0, fl: ['spikes', 'pillar'] },
    perthro:     { move: 'none' },
    uruz:        { shape: 'crest', c: 0xd07a28, h: 0xffe0b0, move: 'dash', fl: ['spikes'] },
    kenaz:       { shape: 'flame', c: 0xff5a10, h: 0xffe0a0, fl: ['bloom', 'pillars'] },
    algiz:       { shape: 'crest', c: 0x48c0ff, h: 0xe0f8ff, move: 'self' },
    sowilo:      { shape: 'star',  c: 0xff7a10, h: 0xfff0b0, move: 'orbit', n: 3, dur: 1.6 },
    ansuz:       { shape: 'wing',  c: 0x20c890, h: 0xc8fff0, fl: ['vortex', 'wings'] },
    raidho:      { shape: 'wing',  c: 0x30d8c0, h: 0xd8fff8, move: 'self' },
    gebo:        { shape: 'blade', c: 0xe09040, h: 0xfff0c8, fl: ['chains'] },
    wunjo:       { shape: 'star',  c: 0xff5ab0, h: 0xffe0f0, cell: 'heart', fl: ['crown', 'bloom'] },
    mannaz:      { shape: 'crest', c: 0x8aa8ff, h: 0xe8eeff, move: 'self' },
    eihwaz:      { shape: 'flame', c: 0xff2a48, h: 0xffd0d8, move: 'self' },
    ehwaz:       { shape: 'wing',  c: 0x9ab8ff, h: 0xf0f4ff, move: 'dash' },
    berkano:     { shape: 'wing',  c: 0x48d070, h: 0xf0ffd0, cell: 'leaf', move: 'self' },
    dagaz:       { shape: 'star',  c: 0xffb840, h: 0xfff6d8, move: 'self' },
    goldRain:    { shape: 'star',  c: GOLD,     h: GOLDH,    fl: ['coins', 'pillars'] },
    wealthField: { shape: 'star',  c: GOLD,     h: GOLDH,    fl: ['coins', 'crown'] },
    earthDomain: { shape: 'crest', c: 0xd08a30, h: 0xfff0c0, fl: ['spikes', 'pillars', 'wings'] },
    absZero:     { shape: 'star',  c: 0x3aa0ff, h: 0xe0f6ff, cell: 'snow', fl: ['spikes', 'bloom', 'crown'] },
    frostSpike:  { shape: 'crest', c: 0x48b0ff, h: 0xe0f6ff, cell: 'snow', fl: ['spikes'] },
    blizzard:    { shape: 'star',  c: 0x3a90ff, h: 0xe0f6ff, cell: 'snow', fl: ['vortex', 'pillars'] },
    fateSpikes:  { shape: 'blade', c: 0xb060ff, h: 0xf0e0ff, fl: ['spikes', 'glyphs'] },
    fireChariot: { shape: 'bird',  c: 0xff5010, h: 0xffe0a0, move: 'dash', fl: ['pillar', 'bloom'] },
    sunShield:   { shape: 'crest', c: GOLD,     h: GOLDH,    move: 'self' },
    ragnarok:    { shape: 'blade', c: 0xff4a10, h: 0xffe8a0, fl: ['pillar', 'wings', 'pillars'] },
    berserk:     { shape: 'blade', c: 0xff2a2a, h: 0xffd8c0, move: 'self', big: true },
    windTrail:   { shape: 'wing',  c: 0x20c890, h: 0xc8fff0, move: 'self' },
    stormSym:    { shape: 'blade', c: 0x5a70ff, h: 0xe0e8ff, fl: ['pillar', 'chains'] },
    giantChain:  { shape: 'crest', c: 0xb07a40, h: 0xffe8c8, fl: ['chains', 'spikes'] },
    joyGift:     { shape: 'wing',  c: 0xff6ab8, h: 0xffe0f0, cell: 'heart', fl: ['vortex', 'crown'] },
    dawnCycle:   { shape: 'star',  c: 0xffa040, h: 0xfff4d8, move: 'self' },
    whiteHorse:  { shape: 'wing',  c: 0x90b0ff, h: 0xf4f8ff, move: 'dash', fl: ['wings'] },
    nirvana:     { shape: 'wing',  c: 0x48d080, h: 0xfff0b0, cell: 'leaf', move: 'self', fl: ['pillars', 'crown'] }
  });

  ArcVfx.luxInstall();
})();
