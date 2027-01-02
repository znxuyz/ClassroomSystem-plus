/* ============================================
   地下城 · 流派數據(記錄)與排行榜資料(12/18)
   ────────────────────────────────────────────
   老師要調流派強度,得先知道學生實際打成怎樣。這一支只「記」,
   不改任何戰鬥結果:把 ArcGame 的幾個方法包一層(和 08-audio.js 同一招),
   原本的方法照常跑完,再把數字加進 ArcMeta.data.stats。
   每一個掛勾都包在 try/catch 裡:記錄壞掉也不能讓遊戲壞掉。

   記什麼(只有這些,沒有任何個人資料以外的東西):
   · 用哪個流派、到過第幾層、每一層是通關還是力竭
   · 每一小波花幾秒、有沒有受傷(無傷波數)
   · 每張牌 / 組合技 / 大招 / 流派機制 / 遺物各打了多少傷害、單次最高傷害
   · 選了哪些遺物

   存法:stats = { ep, by: { 期: { 流派: 一包數字 } }, best: {...}, tot: {...} }
   · 期 = ARC_TUNE_EPOCH(01f-tune-log.js 最上面那一筆)。調過強度就換一期,
     老師端用「上一期 vs 這一期」比調整前後。只留最近 3 期。
   · best / tot 不分期:排行榜用(單次最高傷害、到過最深、無傷波數總數)。

   排行榜另外存一小份 classes/{班}/arcadeBoard/{uid}(同班同學讀得到):
   只有學號和這幾個數字,名字由名單對回來,所以只看得到同班。
============================================ */

const ArcStats = (() => {
  const safe = fn => { try { return fn(); } catch (e) { return undefined; } };
  const KEEP_EPOCHS = 3;
  const MAX_WAVE_SECS = 600;     // 掛著不動的那一波不算進平均

  /* 流派機制的傷害(不是哪一張牌直接打的):照 src 分 */
  const MECH = { break: '擊破', super: '超擊破', dot: '持續傷害', det: '引爆', hex: '卦象', follow: '追加攻擊' };

  const blankSchool = () => ({ die: {}, clr: {}, wv: 0, wt: 0, clean: 0, hit: 0, dmg: {}, rpick: {} });

  function ensure(d) {
    if (!d) return null;
    const s = d.stats && typeof d.stats === 'object' ? d.stats : {};
    s.by = s.by && typeof s.by === 'object' ? s.by : {};
    s.best = Object.assign({ hit: {}, reach: {} }, s.best || {});
    s.tot = Object.assign({ clean: 0, waves: 0 }, s.tot || {});
    if (s.ep !== ARC_TUNE_EPOCH) {
      s.ep = ARC_TUNE_EPOCH;
      if (!s.by[s.ep]) s.by[s.ep] = {};
      /* 只留最近幾期(照紀錄表的順序) */
      const order = ARC_TUNE_LOG.map(t => t.id);
      Object.keys(s.by).forEach(k => {
        const i = order.indexOf(k);
        if (i < 0 || i >= KEEP_EPOCHS) delete s.by[k];
      });
    }
    if (!s.by[s.ep]) s.by[s.ep] = {};
    d.stats = s;
    return s;
  }

  function cur(school) {
    const d = typeof ArcMeta !== 'undefined' ? ArcMeta.data : null;
    const s = ensure(d);
    if (!s || !school) return null;
    const e = s.by[s.ep];
    return e[school] || (e[school] = blankSchool());
  }

  const add = (o, k, n) => { o[k] = (o[k] || 0) + n; };

  /* ---------- 傷害算誰的 ---------- */
  function dmgKey(G, info) {
    const src = info.src || 'card';
    if (src === 'relic') return 'r:' + (G._statRid || '?');
    if (MECH[src]) return 'm:' + src;
    const cx = G.liveCast ? G.liveCast() : null;
    if (cx && cx.def && cx.def.id) return ({ single: 'c:', combo: 'k:', ult: 'u:' }[cx.kind] || 'c:') + cx.def.id;
    if (info.card) return 'c:' + info.card;
    return 'c:?';
  }

  function onHit(G, info) {
    const S = cur(G.opt && G.opt.school);
    if (!S || !info || !(info.amt > 0)) return;
    const v = Math.round(info.amt);
    add(S.dmg, dmgKey(G, info), v);
    if (info.src !== 'relic') {
      if (v > S.hit) S.hit = v;
      const b = ensure(ArcMeta.data).best;
      if (v > (b.hit[G.opt.school] || 0)) b.hit[G.opt.school] = v;
    }
  }

  /* ---------- 遺物的傷害要知道是哪一件 ----------
     遺物的效果都在 ArcRelicFx[id] 的幾個函式裡。把每個函式包一層:
     跑的時候記著「現在是哪一件」;它當下生出來的子彈、地形、延遲動作也記上,
     之後它們打到人時(updateBullets 的 vcx、updateZone、later)再換回那一件。 */
  function wrapRelics(G) {
    if (typeof ArcRelicFx === 'undefined') return;
    Object.keys(ArcRelicFx).forEach(key => {
      const h = ArcRelicFx[key];
      /* 合成遺物(3.95.0)額外加成的傷害算在第一件素材頭上:統計的代碼維持原本那一份,不送新代碼上去 */
      const fu = typeof ARC_FUSION_BY !== 'undefined' && ARC_FUSION_BY[key], id = fu ? fu.of[0] : key;
      if (!h || typeof h !== 'object' || h.__stat) return;
      Object.defineProperty(h, '__stat', { value: true, enumerable: false });
      Object.keys(h).forEach(k => {
        const fn = h[k];
        if (typeof fn !== 'function') return;
        h[k] = function () {
          const g = arguments[0] && arguments[0].relics ? arguments[0] : G;
          const was = g._statRid;
          const nb = (g.bullets || []).length, nz = (g.zones || []).length, nl = (g.later || []).length,
                no = (g.orbit || []).length;
          g._statRid = id;
          try { return fn.apply(this, arguments); }
          finally {
            g._statRid = was;
            safe(() => tagNew(g, id, nb, nz, nl, no));
          }
        };
      });
    });
  }

  function tagNew(g, id, nb, nz, nl, no) {
    for (let i = no; i < (g.orbit || []).length; i++) if (g.orbit[i] && !g.orbit[i]._srid) g.orbit[i]._srid = id;
    for (let i = nb; i < (g.bullets || []).length; i++) if (g.bullets[i] && !g.bullets[i]._srid) g.bullets[i]._srid = id;
    for (let i = nz; i < (g.zones || []).length; i++) if (g.zones[i] && !g.zones[i]._srid) g.zones[i]._srid = id;
    for (let i = nl; i < (g.later || []).length; i++) {
      const l = g.later[i];
      if (!l || l._srid || typeof l.fn !== 'function') continue;
      l._srid = id;
      const fn = l.fn;
      l.fn = function () { return withRid(g, id, () => fn.apply(this, arguments)); };
    }
  }

  function withRid(g, id, fn) {
    const was = g._statRid;
    g._statRid = id;
    try { return fn(); } finally { g._statRid = was; }
  }

  /* ---------- 掛上去 ---------- */
  function install(G) {
    if (!G || G.__statsOn) return;
    G.__statsOn = true;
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

    wrap('newRun', null, function () { wrapRelics(this); this._statWave = null; });

    /* 進一間戰鬥房:記到過的最深層 */
    wrap('startWave', function () {
      const sch = this.opt && this.opt.school;
      const b = ensure(ArcMeta.data).best;
      if (sch && this.floor > (b.reach[sch] || 0)) b.reach[sch] = this.floor;
      this._statWave = null;
    });

    /* 每一小波:出怪那一刻開始算,打光(fight → gap)結束 */
    wrap('nextStep', function () {
      this._statWave = this.phase === 'fight' ? { t0: this.time, hurt: false } : null;
    });
    wrap('update', function (args, pre) {
      const w = this._statWave;
      if (!w || pre !== 'fight' || this.phase !== 'gap') return;
      this._statWave = null;
      const S = cur(this.opt && this.opt.school);
      if (!S) return;
      const secs = this.time - w.t0;
      if (secs > 0 && secs < MAX_WAVE_SECS) { S.wv++; S.wt = Math.round((S.wt + secs) * 10) / 10; }
      const tot = ensure(ArcMeta.data).tot;
      tot.waves++;
      if (!w.hurt) { S.clean++; tot.clean++; }
    }, function () { return this.phase; });

    /* 受傷:hurt 裡真的扣到血才會把 waveHurt 設成 true,用這個判斷「這一小波有沒有受傷」 */
    const hurt = G.hurt;
    G.hurt = function () {
      const before = this.waveHurt;
      this.waveHurt = false;
      try { return hurt.apply(this, arguments); }
      finally {
        if (this.waveHurt && this._statWave) this._statWave.hurt = true;
        this.waveHurt = before || this.waveHurt;
      }
    };

    wrap('die', function () {
      this._statWave = null;
      const S = cur(this.opt && this.opt.school);
      if (S) add(S.die, this.floor, 1);
    });
    wrap('floorCleared', function (args, pre) {
      if (pre) return;    // 已經結算過(重複呼叫)
      const S = cur(this.opt && this.opt.school);
      if (S) add(S.clr, this.floor, 1);
    }, function () { return !!this._settled; });

    wrap('addRelic', function (args) {
      const S = cur(this.opt && this.opt.school);
      if (S && args[0]) add(S.rpick, args[0], 1);
      wrapRelics(this);
    });

    /* 傷害:damage 最後一定 emit('onHit'),每一下(含塔羅的每一段)剛好一次 */
    const emit = G.emit;
    G.emit = function (hook, a, b) {
      if (hook === 'onHit') safe(() => onHit(this, b));
      return emit.apply(this, arguments);
    };

    /* 遺物正在跑時生出來的子彈、地形,當下就記上是哪一件(巢狀呼叫、陣列被重排也不會漏) */
    ['shoot', 'zone'].forEach(name => wrap(name, function (args, pre, made) {
      if (made && typeof made === 'object' && this._statRid && !made._srid) made._srid = this._statRid;
    }));

    /* 遺物生出來的子彈打到人(updateBullets 一律經過 vcx,ent 就是那顆子彈) */
    const vcx = G.vcx;
    G.vcx = function (cx, fn, ent) {
      if (ent && ent._srid) return withRid(this, ent._srid, () => vcx.apply(this, arguments));
      return vcx.apply(this, arguments);
    };
    /* 繞身的東西:有 onTouch 的走 vcx(上面那一層);直接打 dmg 的那幾顆,
       全部是同一件遺物生的才算得出是哪一件 */
    const updateOrbit = G.updateOrbit;
    G.updateOrbit = function () {
      let rid = null, mixed = false;
      for (const o of this.orbit || []) {
        if (!o || !o.dmg || o.onTouch) continue;
        if (rid == null) rid = o._srid || '?'; else if (rid !== (o._srid || '?')) mixed = true;
      }
      if (rid && rid !== '?' && !mixed) return withRid(this, rid, () => updateOrbit.apply(this, arguments));
      return updateOrbit.apply(this, arguments);
    };
    const updateZone = G.updateZone;
    G.updateZone = function (z) {
      if (z && z._srid) return withRid(this, z._srid, () => updateZone.apply(this, arguments));
      return updateZone.apply(this, arguments);
    };
  }

  if (typeof ArcGame !== 'undefined') install(ArcGame);

  /* ============================================
     下面是「讀」:學生端的流派數據、排行榜都用這些(純函式,測試也用)
  ============================================ */

  const schools = () => (typeof ARC_SCHOOLS !== 'undefined' ? ARC_SCHOOLS : []);
  const schoolName = id => (schools().find(s => s.id === id) || {}).name || id;

  /* 傷害項目的名字:c/k/u = 牌 / 組合技 / 大招,m = 流派機制,r = 遺物 */
  function keyName(key, school) {
    const [p, id] = [key.slice(0, 1), key.slice(2)];
    if (p === 'm') return MECH[id] || id;
    if (p === 'r') {
      if (id === '?') return '其他遺物(寫在招式裡的)';
      const r = (typeof ARC_RELICS !== 'undefined' ? ARC_RELICS : []).find(x => x.id === id);
      return r ? r.name : id;
    }
    if (id === '?') return '其他';
    const D = typeof arcDeck === 'function' ? arcDeck(school) : null;
    const d = D && ([].concat(D.cards || [], D.combos || []).find(x => x.id === id));
    const nm = d ? (d.zh || d.name) : id;
    return p === 'u' ? nm + '(大招)' : p === 'k' ? nm + '(組合技)' : nm;
  }

  /* 中位數 */
  function median(arr) {
    const a = arr.filter(x => typeof x === 'number' && isFinite(x)).sort((x, y) => x - y);
    if (!a.length) return null;
    const m = Math.floor(a.length / 2);
    return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
  }

  /* 把好幾位學生的存檔(arcade 文件)彙整成一期的流派數據。
     docs:[{ studentId, stats, schoolFloors, ... }];ep:哪一期(沒給就是現在這一期)
     回傳 { total, bySchool: { 流派: {...} } }。
     minN:一個流派至少要有幾位學生的資料才算數(太少看不出什麼,也認得出是誰) */
  /* 3.42.3:一位學生最多能把合計推多少(數字是學生的遊戲自己記的,伺服器只擋得了明顯不合理的):
       每一層的陣亡/通過、每一件遺物的次數,每人最多算 CAP_FLOOR / CAP_PICK;無傷波數不超過波數;
       單次最高取「第一名」和「第二名的 3 倍」比較小的那個(一個人亂填的大數字不會變成大家看到的最高)。
       改這裡要連 cards-worker/src/arcade-stats.js 的 aggregate 一起改(unit.test.mjs 會比對兩邊)。 */
  const CAP_FLOOR = 30, CAP_PICK = 30;
  function capMap(o, cap) { const r = {}; for (const k in (o || {})) { const n = Math.min(cap, +o[k] || 0); if (n > 0) r[k] = n; } return r; }
  function robustMax(hits) { const h = hits.slice().sort((a, b) => b - a); return h.length >= 2 ? Math.min(h[0], h[1] * 3) : (h[0] || 0); }
  function aggregate(docs, ep, minN) {
    ep = ep || ARC_TUNE_EPOCH;
    minN = minN == null ? 5 : minN;
    const out = {};
    let total = 0;
    schools().forEach(sc => {
      out[sc.id] = { id: sc.id, name: sc.name, students: 0, outcomes: 0, die: {}, clr: {}, wv: 0, wt: 0,
                     clean: 0, dmg: {}, rpick: {}, reach: [], hit: 0, hits: [] };
    });
    (docs || []).forEach(doc => {
      const st = doc && doc.stats;
      const E = st && st.by && st.by[ep];
      if (!E) return;
      Object.keys(E).forEach(sid => {
        const A = out[sid], S = E[sid];
        if (!A || !S) return;
        const die = capMap(S.die, CAP_FLOOR), clr = capMap(S.clr, CAP_FLOOR);
        const outs = sum(die) + sum(clr);
        if (!outs && !S.wv) return;
        A.students++;
        A.outcomes += outs;
        total += outs;
        merge(A.die, die); merge(A.clr, clr); merge(A.dmg, S.dmg); merge(A.rpick, capMap(S.rpick, CAP_PICK));
        A.wv += S.wv || 0; A.wt += S.wt || 0; A.clean += Math.min(+S.clean || 0, +S.wv || 0);
        if ((S.hit || 0) > 0) A.hits.push(+S.hit);
        /* 到達層數:這一期打過的最深一層 */
        const fl = Object.keys(S.die || {}).concat(Object.keys(S.clr || {})).map(Number).filter(isFinite);
        if (fl.length) A.reach.push(Math.max.apply(null, fl));
      });
    });
    Object.values(out).forEach(A => {
      A.hit = robustMax(A.hits); delete A.hits;
      A.enough = A.students >= minN;
      A.pick = total ? A.outcomes / total : 0;
      A.medianFloor = median(A.reach);
      A.waveSecs = A.wv ? A.wt / A.wv : null;
      A.cleanRate = A.wv ? A.clean / A.wv : null;
      const floors = Array.from(new Set(Object.keys(A.die).concat(Object.keys(A.clr)))).map(Number).sort((a, b) => a - b);
      A.floors = floors.map(f => {
        const d = A.die[f] || 0, c = A.clr[f] || 0;
        return { floor: f, die: d, clr: c, n: d + c, rate: d + c ? d / (d + c) : 0 };
      });
      const dsum = sum(A.dmg);
      A.dmgTotal = dsum;
      A.share = Object.keys(A.dmg).map(k => ({ key: k, name: keyName(k, A.id), kind: k.slice(0, 1) === 'r' ? 'relic' : 'card',
                                                 v: A.dmg[k], p: dsum ? A.dmg[k] / dsum : 0 }))
        .sort((a, b) => b.v - a.v);
      A.relics = Object.keys(A.rpick).map(k => ({ id: k, name: keyName('r:' + k, A.id), n: A.rpick[k] }))
        .sort((a, b) => b.n - a.n);
    });
    return { ep, total, minN, bySchool: out };
  }

  function sum(o) { let n = 0; for (const k in (o || {})) n += +o[k] || 0; return n; }
  function merge(a, b) { for (const k in (b || {})) a[k] = (a[k] || 0) + (+b[k] || 0); }

  /* 一位學生的排行榜數字(存到 arcadeBoard/{uid}) */
  function boardOf(d) {
    if (!d) return null;
    const st = ensure(d) || {};
    const sch = {};
    schools().forEach(s => {
      const f = (d.schoolFloors || {})[s.id] || 0, h = (st.best && st.best.hit || {})[s.id] || 0;
      if (f || h) sch[s.id] = { f, h };
    });
    return { total: d.cleared || 0, clean: (st.tot && st.tot.clean) || 0, sch };
  }

  /* 排行榜:rows = [{ studentId, total, clean, sch }];kind = total | clean | floor | hit;school 給 floor / hit 用。
     names:{ 學號: 名字 }(只有同班的名單,對不到的就不列) */
  function rank(rows, kind, school, names) {
    const val = r => kind === 'total' ? r.total : kind === 'clean' ? r.clean
      : ((r.sch || {})[school] || {})[kind === 'hit' ? 'h' : 'f'] || 0;
    const list = (rows || [])
      .filter(r => r && r.studentId && (!names || names[r.studentId]))
      .map(r => ({ studentId: r.studentId, name: names ? names[r.studentId] : r.studentId, v: val(r) || 0 }))
      .filter(r => r.v > 0)
      .sort((a, b) => b.v - a.v || String(a.name).localeCompare(String(b.name), 'zh-Hant'));
    /* 同分同名次 */
    let last = null, place = 0;
    list.forEach((r, i) => { if (r.v !== last) { place = i + 1; last = r.v; } r.place = place; });
    return list;
  }

  /* 給學生看的全校合計(老師端算好寫到 classes/{班}/arcadeStats/pub,學生端大廳「流派數據」讀)。
     只有合計的數字,沒有名字、學號或任何一位學生自己的數字;不到 minN 位學生的流派只給人數。
     每一層的陣亡率也一樣,那一層不到 minN 次挑戰就不放。r = 小數兩位的比例 */
  function pubSummary(A, at) {
    const r2 = v => v == null ? null : Math.round(v * 1000) / 1000;
    const s = {};
    Object.values((A && A.bySchool) || {}).forEach(S => {
      if (!S.enough) { s[S.id] = { n: S.students }; return; }
      s[S.id] = {
        n: S.students, pick: r2(S.pick), med: S.medianFloor,
        ws: S.waveSecs == null ? null : Math.round(S.waveSecs * 10) / 10,
        cr: r2(S.cleanRate), hit: S.hit || 0,
        fl: S.floors.filter(f => f.n >= A.minN).map(f => [f.floor, r2(f.rate), f.n]),
        sh: S.share.slice(0, 10).map(x => [x.key, r2(x.p)]),
        rp: S.relics.slice(0, 6).map(x => [x.id, x.n])
      };
    });
    return { ep: (A && A.ep) || ARC_TUNE_EPOCH, at: at || Date.now(), total: (A && A.total) || 0,
             minN: (A && A.minN) || 5, s };
  }

  return { install, ensure, aggregate, boardOf, rank, keyName, median, schoolName, pubSummary, MECH, _cur: cur };
})();
