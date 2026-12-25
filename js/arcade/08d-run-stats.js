/* ============================================
   地下城 · 這一層的戰鬥數據(結算動畫用,3.18.0)
   ────────────────────────────────────────────
   結算畫面要秀「這一層打得怎樣」:小怪 / 精英、Boss 花幾秒、造成與承受的傷害、
   回復、護盾、出牌、最高一擊,以及每件遺物是在第幾間拿的(畫在路線下面)。

   和 08c-stats.js 同一招:把 ArcGame 的方法包一層,原方法跑完再記,
   不改任何戰鬥結果;每個掛勾包 try/catch,記錄壞了遊戲照跑。
   數字放在 ArcGame.run.st,跟著快照存(snapshot 包一層),
   所以關分頁、回存檔點也接得上;每一層 blankRun 重新開始。
============================================ */

const ArcRunStats = (() => {
  const safe = fn => { try { return fn(); } catch (e) { return undefined; } };

  const blank = () => ({
    mob: 0, elite: 0, boss: 0, bossT0: 0,          // 擊敗小怪 / 精英;Boss 從出場到倒下幾秒
    dmg: 0, taken: 0, heal: 0, shield: 0,          // 造成傷害、承受(扣血 + 扣盾)、回復生命、得到護盾
    casts: 0, cards: 0, combos: 0, best: 0, bestKey: '', gold: 0,
    play: 0,                                       // 真的在玩的秒數(遊戲時間;關掉分頁、暫停不算)
    hpLost: 0, light: 0, roomLost: 0, maxHp: 0,    // 3.20.0:真的扣到的血(護盾擋掉的不算)、輕傷房間數、這一間扣了多少、最大生命
    picks: []                                      // [{ id, lv, room }]:room 0 = 出發前,1~10 = 那一間打完拿的
  });

  /* 一份一定有齊欄位的數據(舊存檔沒有 st) */
  function of(run) {
    const st = run && run.st && typeof run.st === 'object' ? run.st : {};
    const b = blank();
    Object.keys(b).forEach(k => { if (st[k] == null) st[k] = b[k]; });
    if (!Array.isArray(st.picks)) st.picks = [];
    return st;
  }

  /* 最高一擊算誰的:和 08c-stats 的 dmgKey 同一套 key,名字交給 ArcStats.keyName */
  function hitKey(G, info) {
    const src = info.src || 'card';
    if (src === 'relic') return 'r:' + (G._statRid || '?');
    if (typeof ArcStats !== 'undefined' && ArcStats.MECH && ArcStats.MECH[src]) return 'm:' + src;
    const cx = G.liveCast ? G.liveCast() : null;
    if (cx && cx.def && cx.def.id) return ({ single: 'c:', combo: 'k:', ult: 'u:' }[cx.kind] || 'c:') + cx.def.id;
    if (info.card) return 'c:' + info.card;
    return '';
  }
  function hitName(key, school) {
    if (!key) return '';
    return safe(() => ArcStats.keyName(key, school)) || '';
  }

  function install(G) {
    if (!G || G.__runStatsOn) return;
    G.__runStatsOn = true;
    const st = () => G.run ? of(G.run) : null;
    const wrap = (name, after, before) => {
      const orig = G[name];
      if (typeof orig !== 'function') return;
      G[name] = function () {
        const pre = before ? safe(() => before.apply(this, arguments)) : undefined;
        const r = orig.apply(this, arguments);
        if (after) safe(() => after.call(this, arguments, pre, r));
        return r;
      };
    };
    const hs = p => p ? Math.max(0, p.hp) + Math.max(0, p.shield || 0) : 0;

    wrap('blankRun', (a, pre, r) => { if (r) r.st = blank(); });
    wrap('snapshot', function (a, pre, sv) {
      if (sv && sv.run && this.run) sv.run.st = JSON.parse(JSON.stringify(of(this.run)));
    });

    /* 擊敗:kill 裡 run.kills 有加才算(自爆的不算);Boss 另外記時間 */
    wrap('kill', function (args, pre) {
      const S = st(), e = args[0];
      if (!S || !e || !pre) return;
      if (e.boss) {
        if (S.bossT0) S.boss = Math.max(1, Math.round(this.time - S.bossT0));
        return;
      }
      if (this.run.kills > pre.k) { if (e.elite) S.elite++; else S.mob++; }
    }, function (e) { return this.enemies.includes(e) ? { k: this.run.kills } : null; });

    /* 每一幀:Boss 出場就開始算時間;撿到的金幣;玩了幾秒 */
    wrap('update', function (a, gold0) {
      const S = st();
      if (!S) return;
      const dt = +a[0];
      if (dt > 0 && dt < 1 && this.phase !== 'done' && this.phase !== 'dead') S.play += dt;
      if (this.boss && !S.bossT0) S.bossT0 = this.time || 0.001;
      if (this.p && gold0 != null && this.p.gold > gold0) S.gold += this.p.gold - gold0;
    }, function () { return this.p ? this.p.gold : null; });

    wrap('hurt', function (a, before) {
      const S = st();
      if (!S || !before) return;
      S.taken += Math.max(0, Math.round(before.hs - hs(this.p)));
      /* 真的扣到的血:只看生命(護盾擋掉的不算);倒下時生命是 0 以下,用 0 算 */
      const lost = Math.max(0, before.hp - Math.max(0, this.p.hp));
      S.hpLost += lost; S.roomLost += lost;
    }, function () { return this.p ? { hs: hs(this.p), hp: Math.max(0, this.p.hp) } : null; });

    /* 輕傷房間:一間打完時,這一間扣的血不到最大生命的 15% 就算 */
    wrap('startWave', function () { const S = st(); if (S) S.roomLost = 0; });
    wrap('waveCleared', function () {
      const S = st();
      if (!S || !this.p) return;
      const max = this.stat('Max_HP') || 100;
      S.maxHp = Math.max(S.maxHp || 0, Math.round(max));
      if (S.roomLost <= max * LIGHT_ROOM) S.light++;
      S.roomLost = 0;
    });

    wrap('heal', function (a, before) {
      const S = st();
      if (S && this.p && before != null) S.heal += Math.max(0, Math.round(this.p.hp - before));
    }, function () { return this.p ? this.p.hp : null; });

    /* 護盾:addShield,以及每進一間戰鬥房的 Room_Shield(在 startWave 裡直接加) */
    ['addShield', 'startWave'].forEach(name => wrap(name, function (a, before) {
      const S = st();
      if (S && this.p && before != null) S.shield += Math.max(0, Math.round(this.p.shield - before));
    }, function () { return this.p ? this.p.shield : null; }));

    /* 傷害:damage 最後一定 emit('onHit'),每一下剛好一次;出牌 emit('onCast') */
    const emit = G.emit;
    G.emit = function (hook, a, b) {
      /* 出牌:cast 成功放完招一定 emit('onCast', ctx),一次出牌剛好一次 */
      if (hook === 'onCast') safe(() => {
        const S = st();
        if (!S || !a) return;
        S.casts++;
        S.cards += (a.cards || []).length || 1;
        /* 3.42.3:大招不算組合技(評價的「招式」另外有大招每次 2 分,以前同一招算兩次) */
        if (a.kind === 'combo' && !(a.def && a.def.ult)) S.combos++;
      });
      if (hook === 'onHit') safe(() => {
        const S = st();
        if (!S || !b || !(b.amt > 0)) return;
        const v = Math.round(b.amt);
        S.dmg += v;
        if (v > S.best) { S.best = v; S.bestKey = hitKey(this, b); }
      });
      return emit.apply(this, arguments);
    };

    /* 遺物:記第幾間拿的。打完一間的獎勵在 roomDone 之前,所以要 +1 */
    wrap('addRelic', function (args, room) {
      const S = st(), id = args[0];
      if (!S || !id) return;
      const R = (this.relics || []).find(x => x.def && x.def.id === id);
      S.picks.push({ id, lv: R ? R.lv : 0, room: Math.max(0, Math.min(10, room || 0)) });
    }, function () {
      const n = this.mz && this.mz.done ? this.mz.done.size : 0;
      return this.phase === 'reward' ? n + 1 : n;
    });
  }

  /* ---------- 評價(3.20.0,使用者 12/22 選的「六項、最高 SSS」;滿分 120)----------
     舊的(3.18.0)四項滿分 100:受傷少用「造成 ÷ 承受」要 160 倍,承受連護盾擋掉的都算、越深越難;
     無傷房間要一下都沒被打到。使用者打得很好只拿 B,所以改成下面六項,各 20 分:
       推進     每打完一間 2 分(通關 = 20)
       少扣血   真的扣到的血(護盾擋掉不算)≤ 1 條最大生命滿分,每多 1 條 −5;每倒下一次 −5
       輕傷房間 一間扣血 ≤ 最大生命 15% 就算,每間 2 分
       速度     每間平均秒數 ÷ 標準(60 + 1.2 × 層):≤ 0.7 滿分,≥ 1.6 是 0,中間線性
       招式     組合技(不含大招,3.42.3)佔出牌 35% 以上 10 分(照比例)+ 大招每次 2 分(最多 10)
       殲滅     精英每 2 隻 1 分(最多 10)+ Boss 擊敗時間 40 秒內 10、150 秒以上 0;
                沒有 Boss 的層,通關(清完精英大波)就是 10
     SSS ≥ 110、SS ≥ 100、S ≥ 90、A ≥ 75、B ≥ 60、C ≥ 40,其餘 D。 */
  const LIGHT_ROOM = 0.15;
  const GRADES = [[110, 'SSS'], [100, 'SS'], [90, 'S'], [75, 'A'], [60, 'B'], [40, 'C'], [0, 'D']];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const par = floor => 60 + 1.2 * Math.max(1, floor || 1);
  function grade(o) {
    const rooms = clamp(o.rooms || 0, 0, 10);
    const maxHp = Math.max(1, o.maxHp || 100);
    const bars = (o.hpLost || 0) / maxHp;
    const perRoom = rooms ? (o.secs || 0) / rooms : 0;
    const parts = [
      { k: 'push', name: '推進', v: o.cleared ? 20 : rooms * 2 },
      { k: 'hp', name: '少扣血', v: clamp(Math.round(20 - Math.max(0, bars - 1) * 5 - (o.falls || 0) * 5), 0, 20) },
      { k: 'light', name: '輕傷房間', v: clamp((o.light || 0) * 2, 0, 20) },
      { k: 'speed', name: '速度', v: rooms && perRoom > 0 ? clamp(Math.round((1.6 - perRoom / par(o.floor)) / 0.9 * 20), 0, 20) : 0 },
      { k: 'skill', name: '招式', v: clamp(Math.round(Math.min(1, (o.combos || 0) / Math.max(1, o.casts || 0) / 0.35) * 10), 0, 10) + clamp((o.ults || 0) * 2, 0, 10) },
      { k: 'slay', name: '殲滅', v: clamp(Math.floor((o.elite || 0) / 2), 0, 10) +
          (o.bossFloor ? (o.boss > 0 ? clamp(Math.round((150 - o.boss) / 110 * 10), 0, 10) : 0) : (o.cleared ? 10 : 0)) }
    ];
    parts.forEach(p => { p.max = 20; });
    const pts = parts.reduce((a, x) => a + x.v, 0);
    return { pts, max: 120, g: GRADES.find(x => pts >= x[0])[1], parts };
  }

  if (typeof ArcGame !== 'undefined') install(ArcGame);
  return { install, of, blank, grade, hitName };
})();
