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

  /* ── 塔羅:大阿爾克那,紫金與星光,實體多是權杖、聖徽、羽翼與星 ── */
  Object.assign(C, {
    fool:        { shape: 'wing',  c: 0x40d0ff, h: 0xf0fcff, move: 'dash', fl: ['glyphs'] },
    magician:    { shape: 'blade', c: 0xc050ff, h: 0xf4e0ff, fl: ['glyphs', 'bloom'] },
    priestess:   { shape: 'crest', c: 0x6a7cff, h: 0xe8ecff, move: 'self' },
    empress:     { shape: 'wing',  c: 0x58d070, h: 0xfff0c0, cell: 'leaf', move: 'self' },
    emperor:     { shape: 'crest', c: 0xe0a030, h: 0xfff0c0, fl: ['pillar', 'crown'] },
    hierophant:  { shape: 'crest', c: GOLD,     h: GOLDH,    move: 'self', fl: ['pillars'] },
    lovers:      { shape: 'star',  c: 0xff5aa8, h: 0xffe0f0, cell: 'heart', move: 'orbit', n: 2, dur: 1.4 },
    chariot:     { shape: 'bird',  c: 0xe08a30, h: 0xfff0c8, move: 'dash', fl: ['spikes'] },
    strength:    { shape: 'flame', c: 0xff7a20, h: 0xffe8b0, move: 'self', big: true },
    hermit:      { shape: 'star',  c: 0xffc860, h: 0xfff8e0, move: 'self' },
    wheel:       { shape: 'star',  c: 0xd0a030, h: 0xfff0c0, move: 'orbit', n: 4, dur: 1.6 },
    justice:     { shape: 'blade', c: 0xffb830, h: 0xfff6d8, fl: ['pillar', 'chains'] },
    hanged:      { shape: 'crest', c: 0x7a50ff, h: 0xe8e0ff, fl: ['chains'] },
    death:       { shape: 'blade', c: 0x9a30ff, h: 0xe0c8ff, fl: ['wings', 'glyphs'] },
    temperance:  { shape: 'wing',  c: 0x48c0e0, h: 0xfff0c0, move: 'self', fl: ['bloom'] },
    devil:       { shape: 'flame', c: 0xe02050, h: 0xffc0d0, fl: ['chains', 'vortex'] },
    tower:       { shape: 'blade', c: 0x5a70ff, h: 0xe8ecff, fl: ['pillar', 'pillars', 'spikes'] },
    moon:        { shape: 'crest', c: 0x6a50e0, h: 0xe0e0ff, fl: ['vortex', 'glyphs'] },
    sun:         { shape: 'star',  c: 0xff8a10, h: 0xfff4c0, fl: ['bloom', 'crown', 'pillars'] },
    judgement:   { shape: 'wing',  c: GOLD,     h: GOLDH,    fl: ['pillar', 'wings'] },
    world:       { shape: 'star',  c: 0xb070ff, h: 0xfff0c0, fl: ['vortex', 'crown', 'bloom'] },
    tBabel:      { shape: 'blade', c: 0x6a5aff, h: 0xfff0c0, fl: ['pillars', 'spikes', 'chains', 'pillar'] },
    tBalance:    { shape: 'crest', c: 0x48b8e0, h: 0xfff0c0, fl: ['pillar', 'bloom'] },
    tCrown:      { shape: 'crest', c: GOLD,     h: GOLDH,    fl: ['crown', 'pillars', 'wings'] },
    tDoom:       { shape: 'blade', c: 0x7a40ff, h: 0xfff0c0, fl: ['vortex', 'pillar', 'wings'] },
    tEclipse:    { shape: 'star',  c: 0xff8a30, h: 0xe0e0ff, move: 'orbit', n: 2, dur: 1.6 },
    tGallows:    { shape: 'blade', c: 0x8a30e0, h: 0xe8d0ff, fl: ['chains', 'wings'] },
    tGarden:     { shape: 'wing',  c: 0x58d070, h: 0xfff0c0, cell: 'leaf', fl: ['bloom', 'crown'] },
    tGenesis:    { shape: 'star',  c: 0x50c0ff, h: 0xfff8e0, fl: ['vortex', 'glyphs', 'crown', 'pillars'] },
    tHidden:     { shape: 'star',  c: 0xd0a040, h: 0xfff4d8, move: 'orbit', n: 3, dur: 1.6 },
    tIron:       { shape: 'bird',  c: 0xe07a20, h: 0xfff0c8, move: 'dash', fl: ['spikes', 'pillar'] },
    tKarma:      { shape: 'blade', c: 0xffb030, h: 0xfff6d8, fl: ['chains', 'pillars', 'wings'] },
    tReaper:     { shape: 'blade', c: 0xb020c0, h: 0xffc8f0, fl: ['vortex', 'wings'] },
    tRevelation: { shape: 'wing',  c: 0x7a8aff, h: 0xf4f6ff, fl: ['glyphs', 'bloom'] },
    tReverse:    { shape: 'star',  c: 0xe0a030, h: 0xfff0c0, move: 'orbit', n: 5, dur: 2, fl: ['crown'] },
    tScepter:    { shape: 'blade', c: 0xd060ff, h: 0xfff0c0, fl: ['pillar', 'crown'] },
    tStarJudge:  { shape: 'star',  c: 0xffc040, h: 0xfff8e0, fl: ['pillars', 'wings'] },
    tSupernova:  { shape: 'star',  c: 0xff6a20, h: 0xfff8e0, fl: ['bloom', 'pillars', 'crown', 'vortex'] },
    tVow:        { shape: 'star',  c: 0xff5aa8, h: 0xfff0c0, cell: 'heart', fl: ['chains', 'bloom'] }
  });

  /* ── 易經:八卦與太極,墨色配玉色,實體多是卦印、太極球、山石與水火 ── */
  Object.assign(C, {
    qian:      { shape: 'crest',  c: GOLD,     h: GOLDH,    fl: ['pillar', 'glyphs'] },
    kun:       { shape: 'crest',  c: 0xb08040, h: 0xfff0d0, fl: ['spikes'] },
    zhen:      { shape: 'blade',  c: 0x5a6cff, h: 0xe8ecff, fl: ['pillar', 'chains'] },
    xun:       { shape: 'wing',   c: 0x30c890, h: 0xd8fff0, fl: ['vortex'] },
    kan:       { shape: 'fish',   c: 0x1a80e8, h: 0xd8f0ff, fl: ['bloom'] },
    li:        { shape: 'bird',   c: 0xff5010, h: 0xffe8a0, fl: ['pillars'] },
    gen:       { shape: 'crest',  c: 0x9a7a50, h: 0xf0e0c8, fl: ['spikes', 'pillar'] },
    dui:       { shape: 'liquid', c: 0x60c040, h: 0xe8ffc0, fl: ['bloom'] },
    taiji:     { shape: 'sphere', c: 0x40c8b0, h: 0xffffff, move: 'orbit', n: 2, dur: 1.6 },
    iDaguo:    { shape: 'wing',   c: 0x40b890, h: 0xe8fff0, fl: ['vortex', 'bloom'] },
    iDaxu:     { shape: 'crest',  c: 0xd0a040, h: 0xfff0c8, fl: ['spikes', 'crown'] },
    iDayou:    { shape: 'star',   c: 0xff8a20, h: 0xfff4c8, fl: ['bloom', 'crown'] },
    iDual:     { shape: 'sphere', c: 0xff6020, h: 0xc8e8ff, fl: ['pillars', 'vortex', 'spikes'] },
    iFeng:     { shape: 'blade',  c: 0xff8a30, h: 0xe8ecff, fl: ['pillar', 'bloom'] },
    iFengyu:   { shape: 'wing',   c: 0x30b8a0, h: 0xd8f8ff, fl: ['vortex', 'pillars', 'wings'] },
    iGravity:  { shape: 'sphere', c: 0x8a30d0, h: 0xe8c8ff, fl: ['vortex', 'chains'] },
    iJing:     { shape: 'fish',   c: 0x2a9ad0, h: 0xe0f8ff, fl: ['pillar', 'bloom'] },
    iLiangyi:  { shape: 'sphere', c: 0x40c8b0, h: 0xffffff, fl: ['vortex', 'glyphs', 'crown', 'pillars'] },
    iRush:     { shape: 'wing',   c: 0x4a8cff, h: 0xe8f4ff, move: 'dash', fl: ['chains'] },
    iShi:      { shape: 'blade',  c: 0x3a80c0, h: 0xe0f0ff, fl: ['spikes', 'pillars'] },
    iShift:    { shape: 'sphere', c: 0x6a50e0, h: 0xfff0c0, fl: ['vortex', 'glyphs', 'wings', 'pillar'] },
    iSplit:    { shape: 'blade',  c: 0xc08030, h: 0xfff0c8, fl: ['spikes', 'pillar', 'pillars'] },
    iSteam:    { shape: 'flame',  c: 0xff7040, h: 0xf0f8ff, fl: ['bloom', 'pillars'] },
    iSwamp:    { shape: 'crest',  c: 0x70a040, h: 0xf0ffc8, fl: ['spikes', 'vortex', 'pillars'] },
    iTaishan:  { shape: 'crest',  c: 0xa08050, h: 0xfff0d0, fl: ['spikes', 'pillar', 'crown', 'pillars'] },
    iThunder:  { shape: 'blade',  c: 0x5a60ff, h: 0xf0f0ff, fl: ['vortex', 'pillar', 'pillars', 'chains'] }
  });

  /* ── 占星:星座與行星,深藍夜空配星光,實體多是星晶、行星球與星座生物 ── */
  Object.assign(C, {
    aries:       { shape: 'flame',  c: 0xff4a20, h: 0xffe0b0, move: 'dash', fl: ['spikes'] },
    taurus:      { shape: 'crest',  c: 0xc08a40, h: 0xfff0d0, fl: ['spikes', 'pillar'] },
    gemini:      { shape: 'star',   c: 0x40d0c0, h: 0xe8fff8, move: 'orbit', n: 2, dur: 1.4 },
    cancer:      { shape: 'crest',  c: 0x3a90e0, h: 0xe0f0ff, move: 'self' },
    leo:         { shape: 'flame',  c: 0xff9020, h: 0xfff0b0, fl: ['crown', 'bloom'] },
    virgo:       { shape: 'wing',   c: 0xd0b060, h: 0xfff8e0, cell: 'leaf', move: 'self' },
    libra:       { shape: 'blade',  c: 0x60c8e0, h: 0xf0fcff, fl: ['chains', 'pillar'] },
    scorpio:     { shape: 'blade',  c: 0x8a30d0, h: 0xe8c8ff, fl: ['spikes', 'vortex'] },
    sagittarius: { shape: 'blade',  c: 0xff6a30, h: 0xffe8c0, fl: ['pillars'] },
    capricorn:   { shape: 'crest',  c: 0x8a7a60, h: 0xf0e8d8, fl: ['spikes'] },
    aquarius:    { shape: 'liquid', c: 0x30b0e0, h: 0xe8f8ff, fl: ['vortex', 'bloom'] },
    pisces:      { shape: 'fish',   c: 0x3a80ff, h: 0xe0f0ff, move: 'orbit', n: 2, dur: 1.5 },
    pSun:        { shape: 'sphere', c: 0xff8a10, h: 0xfff8d0, fl: ['bloom', 'crown', 'pillar'] },
    pMoon:       { shape: 'sphere', c: 0x8a90ff, h: 0xf0f0ff, fl: ['glyphs', 'bloom'] },
    pMercury:    { shape: 'sphere', c: 0x50b8ff, h: 0xe8f8ff, move: 'orbit', n: 3, dur: 1.4 },
    pVenus:      { shape: 'sphere', c: 0xff80b8, h: 0xfff0f6, cell: 'heart', fl: ['bloom'] },
    pMars:       { shape: 'sphere', c: 0xff3a20, h: 0xffd8c0, fl: ['spikes', 'pillar'] },
    pJupiter:    { shape: 'sphere', c: 0xe0a060, h: 0xfff4e0, fl: ['vortex', 'crown'] },
    pSaturn:     { shape: 'sphere', c: 0xc0a070, h: 0xfff0d8, fl: ['chains', 'vortex'] },
    pUranus:     { shape: 'sphere', c: 0x40d8e0, h: 0xe8ffff, fl: ['pillar', 'glyphs'] },
    pNeptune:    { shape: 'sphere', c: 0x2a60ff, h: 0xd8e8ff, fl: ['vortex', 'pillars'] },
    pPluto:      { shape: 'sphere', c: 0x6a2ab0, h: 0xe0c8ff, fl: ['vortex', 'chains'] },
    aGreatConj:  { shape: 'sphere', c: 0xd09a50, h: 0xfff4e0, fl: ['vortex', 'pillars', 'crown'] },
    aMercGemini: { shape: 'star',   c: 0x40d0e0, h: 0xf0ffff, move: 'orbit', n: 4, dur: 1.6 },
    aMoonTide:   { shape: 'sphere', c: 0x7a80ff, h: 0xf4f4ff, fl: ['vortex', 'pillars', 'wings', 'glyphs'] },
    aNine:       { shape: 'star',   c: 0xffc040, h: 0xfff8e0, fl: ['pillars', 'pillar', 'crown', 'glyphs'] },
    aNova:       { shape: 'star',   c: 0xb050ff, h: 0xfff0ff, fl: ['vortex', 'bloom', 'pillar'] },
    aPlutoScorp: { shape: 'blade',  c: 0x7a20c0, h: 0xe8c8ff, fl: ['vortex', 'spikes', 'chains'] },
    aRealmAir:   { shape: 'wing',   c: 0x30c8a0, h: 0xe0fff4, fl: ['vortex', 'pillars', 'wings'] },
    aRealmEarth: { shape: 'crest',  c: 0xb08040, h: 0xfff0d0, fl: ['spikes', 'pillars', 'pillar'] },
    aRealmFire:  { shape: 'flame',  c: 0xff4a10, h: 0xffe8a0, fl: ['pillars', 'bloom', 'pillar'] },
    aRealmWater: { shape: 'fish',   c: 0x2a80e8, h: 0xe0f0ff, fl: ['vortex', 'pillars', 'bloom'] },
    aResAir:     { shape: 'wing',   c: 0x30c8a0, h: 0xe0fff4, fl: ['vortex'] },
    aResEarth:   { shape: 'crest',  c: 0xb08040, h: 0xfff0d0, fl: ['spikes'] },
    aResFire:    { shape: 'flame',  c: 0xff5010, h: 0xffe8a0, fl: ['bloom'] },
    aResWater:   { shape: 'fish',   c: 0x2a80e8, h: 0xe0f0ff, fl: ['bloom'] },
    aSunMoon:    { shape: 'sphere', c: 0xffa030, h: 0xe8ecff, move: 'orbit', n: 2, dur: 1.6, fl: ['crown'] },
    aTide:       { shape: 'blade',  c: 0x3a90ff, h: 0xf0f8ff, fl: ['pillar', 'vortex'] },
    aVenusMars:  { shape: 'sphere', c: 0xff5a80, h: 0xffe8f0, move: 'orbit', n: 2, dur: 1.4, fl: ['bloom'] }
  });

  ArcVfx.luxInstall();
})();
