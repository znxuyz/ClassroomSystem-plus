/* ============================================
   卡牌收藏 · 星藏 24 個月主題演出 CardFilm(3.92.0 起,功能開關「cards.film」預設關著)
   ────────────────────────────────────────────
   素材全部在私人美術庫 guardian-art 的 site/cards/(不進這個公開倉庫),經 ART_BASE 載入:
     cards/themes/index.json → 每月 cards/themes/<月>.json(layers、traverse、pack、cores、rig、effects、bgm、sfx、title、scene、loop)
   只載當月,換月先放掉上一個月(單張 4096² 圖集解碼約 64 MiB)。
   平板小圖(3.93.0):清單的 small 把原圖對到 cards/sm/ 底下先縮好的一份(照中畫質的寬,圖集格子整除),
   畫質低、中(平板、手機)只抓小的,高(電腦)只抓原圖,同一台不會兩份都下載;小的讀不到才退回原圖,
   原圖也不行就退回舊場景。配樂的 small 是剪成 62 秒的同一首(演出只用前 60 秒);
   aac 是同一段的 .m4a,瀏覽器不會播 OGG(舊版 iPhone、iPad)就直接抓它。

   演出照 GPT 素材庫的分鏡腳本移植(ClassroomSystem-GPT-Assets integration/y1-y2):
     第一年 videos/Y1/render.py 的 cine();第二年 videos/Y2/story.cjs 的 action(f)
   時間(秒):        穿越        落包   拆封   核心   爆發   揭曉
     第一年        1.68–3.38   2.90   4.18   4.50   7.22   7.96
     第二年        1.50–3.17   2.92   4.08   4.46   6.50   7.38
   揭曉時間一到就交回 09-cards.js 的正式攤牌(伺服器早就決定好的卡,不會再抽一次);
   分鏡影片裡的示意卡不用。爆發圖集與背景繼續在後面演完、轉成待機。

   畫法:Canvas 2D,虛擬畫面 1920×1080(cover 到螢幕)。四層場景 sky → far → mid → near 依序疊,
   鏡頭推近時每一層放大的比例不一樣(視差),mid 跟著主鏡頭(含反射的中景不亂動)。
   圖集照每張的 columns、rows、fps、loop 逐格播(列優先)。畫質低中高決定圖的解析度與粒子數。

   聲音:bgm 的 base、energy、reveal 三軌同一個時間起播,一開始只開 base,能量聚集漸開 energy,
   爆發漸開 reveal;音效照每月的尾碼在正式事件點響(第一年每月不同,第二年 open gather rank1–5 burst reveal-ssr/ur form)。
   缺少的事件不拿別的音效頂替(交接文件:不要把 enter、dive 映成 open)。
   跳過、換月、關掉:停掉單次音效、淡出三軌、釋放節點。

   回傳的控制器和 CardCine 一樣(09-cards.js 與驗收台共用):
     skip() idle() pulse(tier) form() setSpeed(x) pause(p) seek(t) stats gfx setQuality(q) dispose()
============================================ */

const CardFilm = (() => {
  const VW = 1920, VH = 1080, TAU = Math.PI * 2;
  /* 畫質:layer 四層圖寬、trav 穿越特寫寬、core 核心分件寬、atlas 圖集最大邊、dpr 上限、n 粒子倍數 */
  const Q = {
    low:  { layer: 1600, trav: 1280, core: 640,  atlas: 1024, dpr: 1,    n: 0.35, par: 0 },
    mid:  { layer: 2400, trav: 1920, core: 1024, atlas: 2048, dpr: 1.25, n: 0.7,  par: 1 },
    high: { layer: 4096, trav: 2560, core: 1536, atlas: 4096, dpr: 1.75, n: 1,    par: 1 }
  };
  const YEAR = {
    1: { trav: [1.68, 3.38], drop: 2.90, open: 4.18, core: 4.50, charge: [5.05, 7.0], burst: 7.22, reveal: 7.96 },
    2: { trav: [1.50, 3.17], drop: 2.92, open: 4.08, core: 4.46, charge: [5.1, 6.35], burst: 6.50, reveal: 7.38 }
  };
  const ease = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const base = () => (typeof ART_BASE === 'string' ? ART_BASE : 'assets/');
  const url = p => { try { return new URL(base() + p, location.href).href; } catch (e) { return base() + p; } };

  /* ---------- 第一年每月(render.py 的 themes、widths 與 cine 裡的核心動作) ---------- */
  const Y1 = {
    1:  { trav: 'gate',       cores: ['dial', 'dial-ring'],       w: [390, 513],      burst: 'cloudburst', hi: 'dragonribbon', amb: 'motes',     target: 290, dx: -140, halo: '#fff4bb' },
    2:  { trav: 'sky-wide',   cores: ['shell'],                   w: [284],           burst: 'peony',      hi: 'dragon', mid: 'willow',             target: 170, dx: 125,  halo: '#ffd9a0' },
    3:  { trav: 'tunnel',     cores: ['bud', 'bloom', 'petal'],   w: [375, 463, 62],  burst: 'vortex',                                          target: 426, dx: -135, halo: '#ffe0ef' },
    4:  { trav: 'gate',       cores: ['swirl', 'ring'],           w: [363, 510],      burst: 'cream',      hi: 'confetti', amb: 'sugarstar',      target: 300, dx: -240, halo: '#fff0f6' },
    5:  { trav: 'launch',     cores: ['reactor', 'plate'],        w: [335, 156],      burst: 'shock',      extra: ['shards', 240],               target: 287, dx: 80,   halo: '#bfe6ff', shake: true },
    6:  { trav: 'portal',     cores: ['compass', 'needle'],       w: [435, 179],      burst: 'cyclone',    extra: ['feather', 70],               target: 290, dx: 260,  halo: '#e8f6ff' },
    7:  { trav: 'cave',       cores: ['pearl', 'wave'],           w: [246, 464],      burst: 'splash',     extra: ['bubble', 60],                target: 264, dx: 0,    halo: '#d6fbff' },
    8:  { trav: 'wormhole',   cores: ['ring', 'beam', 'paw'],     w: [470, 250, 186], burst: 'stardust',   extra: ['star', 60],                  target: 252, dx: -150, halo: '#d8d0ff' },
    9:  { trav: 'moon',       cores: ['mortar', 'pestle'],        w: [332, 149],      burst: 'fireflies',  extra: ['flower', 56],                target: 210, dx: 68,   halo: '#fff6cf' },
    10: { trav: 'door',       cores: ['lantern', 'lid', 'ghost'], w: [267, 181, 140], burst: 'ghost',                                           target: 240, dx: -160, halo: '#c9ffe6', shake: true },
    11: { trav: 'door',       cores: ['book', 'circle', 'page'],  w: [366, 531, 91],  burst: 'runes',                                           target: 320, dx: -245, halo: '#e3d4ff' },
    12: { trav: 'star-close', cores: ['gift', 'bow'],             w: [378, 292],      burst: 'snow',       extra: ['star', 90],                  target: 111, dx: 170,  halo: '#e6f6ff' }
  };
  /* 第一年每月的事件音效(QA.md 的尾碼;沒有的事件就不響) */
  const Y1SFX = {
    1:  { open: 'open', gather: 'gather', burst: 'burst', rank: 'rank', ssr: 'reveal-ssr', ur: 'reveal-ur', form: 'form' },
    2:  { open: 'open', trav: ['fuse', 'rocket'], fw: ['small', 'medium', 'small'], core: 'rocket', gather: 'gather', burst: ['large', 'crackers'], reveal: 'reveal' },
    3:  { open: 'open', core: 'grow', beat: [[5.67, 'bud'], [6.2, 'petal'], [6.55, 'wind']], gather: 'gather', burst: 'burst', reveal: 'reveal', land: 'fairy' },
    4:  { enter: 'enter', trav: 'dive', open: 'open', gather: 'gather', rank1: 'rank', burst: 'burst', ssr: 'reveal-ssr', ur: 'reveal-ur', form: 'form' },
    5:  { enter: 'mboost', trav: 'mrails', open: 'mopen', core: 'mlock', beat: [[5.67, 'mplate'], [6.2, 'mreactor']], gather: 'mcharge', burst: 'mburst', reveal: 'mreveal' },
    6:  { enter: 'wwhale', trav: 'wwind', open: 'wopen', core: 'wturn', beat: [[5.67, 'wneedle'], [6.25, 'wfeather']], gather: 'wgather', burst: 'wburst', reveal: 'wreveal' },
    7:  { trav: 'sdive', open: 'sopen', core: 'swave', beat: [[5.0, 'sbubble'], [5.6, 'sshell'], [6.1, 'spearl']], gather: 'sgather', burst: 'sburst', reveal: 'sreveal' },
    8:  { trav: 'gportal', open: 'gopen', core: 'gscan', beat: [[5.0, 'gbeam'], [5.67, 'gpet'], [6.2, 'gorbit']], gather: 'ggather', burst: 'gburst', reveal: 'greveal' },
    9:  { enter: 'llake', trav: 'lmoon', open: 'lopen', core: 'lglow', beat: [[5.2, 'lstrike'], [5.83, 'lstrike'], [6.3, 'lrabbit']], gather: 'lgather', burst: 'lburst', reveal: 'lreveal' },
    10: { enter: 'hchair', trav: 'hcreak', open: 'hopen', core: 'hcandle', beat: [[5.67, 'hghost'], [6.2, 'hflap']], gather: 'hgather', burst: 'hburst', reveal: 'hreveal' },
    11: { enter: 'apotion', trav: 'arune', open: 'aopen', core: 'abook', beat: [[5.2, 'apage'], [5.67, 'acircle']], gather: 'agather', burst: 'aburst', reveal: 'areveal' },
    12: { enter: 'xbell', trav: 'xsnow', open: 'xopen', core: 'xgift', beat: [[5.67, 'xribbon'], [6.3, 'xspark']], gather: 'xgather', burst: 'xburst', reveal: 'xreveal' }
  };
  /* 第二年每月(story.cjs):核心縮放、主題光色、爆發發射點 */
  const Y2 = {
    scale: [0, 800, 875, 770, 720, 790, 800, 1040, 862, 895, 880, 880, 799],
    color: [0, '#ffc967', '#6affe8', '#ff91bc', '#9edefe', '#96faff', '#ffd677', '#56edff', '#ff638d', '#ffce76', '#ff9b3c', '#ffc160', '#96ffed'],
    emit: { 1: [1052, 1231], 2: [1019, 1130], 3: [1024, 1278], 4: [1024, 1192], 6: [1095, 1286], 10: [1020, 1220], 11: [1416, 1090] }
  };

  /* ---------- 索引與當月素材 ---------- */
  let INDEX = null, INDEX_P = null;
  const MAN = {}, MANR = {};   // MANR:已經拿到的清單(同步讀,抽卡頁的場景、卡包、標題用)
  function loadIndex() {
    if (INDEX_P) return INDEX_P;
    if (typeof location !== 'undefined' && location.protocol === 'file:') return (INDEX_P = Promise.resolve(null));
    INDEX_P = fetch(url('cards/themes/index.json'), { cache: 'no-cache' })
      .then(r => (r.ok ? r.json() : null)).then(j => { INDEX = Array.isArray(j) ? j : null; return INDEX; })
      .catch(() => (INDEX = null));
    return INDEX_P;
  }
  const inIndex = id => !!(INDEX && INDEX.some(x => x.id === id));
  function manifest(id) {
    if (MAN[id]) return MAN[id];
    const row = INDEX && INDEX.find(x => x.id === id);
    if (!row) return Promise.resolve(null);
    MAN[id] = fetch(url(row.manifest), { cache: 'no-cache' }).then(r => (r.ok ? r.json() : null)).catch(() => null)
      .then(j => { if (j) MANR[id] = j; return j; });
    return MAN[id];
  }

  /* 平板小圖:畫質不是高就用清單 small 對到的那一份 */
  const smallOk = gfx => gfx !== 'high';
  const pick = (man, p, gfx) => (p && smallOk(gfx) && man && man.small && man.small[p]) || p;
  /* 先抓 pick 出來的那張,讀不到再抓原圖(只有小的壞了才會兩張都抓) */
  function bitmap2(man, p, maxW, gfx, rec, k) {
    const a = pick(man, p, gfx);
    return bitmap(a, maxW).then(b => { if (rec && k) (rec.src || (rec.src = {}))[k] = a; return b; }, e => {
      if (a === p) throw e;
      if (rec) rec.smallMiss = (rec.smallMiss || []).concat(k || p);
      return bitmap(p, maxW).then(b => { if (rec && k) (rec.src || (rec.src = {}))[k] = p; return b; });
    });
  }
  /* 一張圖:解碼後照畫質縮小(ImageBitmap;舊瀏覽器退回 <img> + canvas) */
  async function bitmap(path, maxW) {
    const res = await fetch(url(path));
    if (!res.ok) throw new Error('art ' + res.status);
    const blob = await res.blob();
    let src;
    try { src = await createImageBitmap(blob); }
    catch (e) {
      src = await new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = URL.createObjectURL(blob); });
    }
    const w = src.width, h = src.height;
    if (!maxW || w <= maxW) return src;
    const nh = Math.round(h * maxW / w);
    try {
      const b2 = await createImageBitmap(src, { resizeWidth: maxW, resizeHeight: nh, resizeQuality: 'high' });
      if (src.close) src.close();
      return b2;
    } catch (e) {
      const c = document.createElement('canvas'); c.width = maxW; c.height = nh;
      c.getContext('2d').drawImage(src, 0, 0, maxW, nh);
      if (src.close) src.close();
      return c;
    }
  }
  const free = b => { try { if (b && b.close) b.close(); else if (b && b.getContext) { b.width = b.height = 0; } } catch (e) { /* 已經放掉 */ } };

  /* 當月快取:一次只留一個月 */
  let CUR = null;   // { id, gfx, man, img:{}, fx:{}, snd:{}, rig, ready, full, err, loading }
  function maxTex() {
    try {
      const gl = document.createElement('canvas').getContext('webgl');
      return gl ? gl.getParameter(gl.MAX_TEXTURE_SIZE) : 4096;
    } catch (e) { return 4096; }
  }
  let MAXTEX = 0;
  function release() {
    if (!CUR) return;
    if (CUR.sceneUrl) { try { URL.revokeObjectURL(CUR.sceneUrl); } catch (e) { } }
    Object.values(CUR.img).forEach(free);
    Object.values(CUR.fx).forEach(f => free(f && f.im));
    CUR.img = {}; CUR.fx = {}; CUR.snd = {};
    CUR = null;
  }
  function load(id, gfx) {
    if (CUR && CUR.id === id && CUR.gfx === gfx && !(CUR.err && Date.now() - (CUR.errAt || 0) > 20000)) return CUR.loading;
    release();
    const q = Q[gfx] || Q.mid;
    const rec = CUR = { id, gfx, man: null, img: {}, fx: {}, snd: {}, rig: null, ready: false, full: false, err: null, y: id[1] === '2' ? 2 : 1, m: +id.slice(3) };
    const mine = () => CUR === rec;
    const put = (k, p, w) => p ? bitmap2(rec.man, p, w, gfx, rec, k).then(b => { if (mine()) rec.img[k] = b; else free(b); }).catch(e => { rec.miss = (rec.miss || []).concat(k); }) : null;
    rec.loading = (async () => {
      await loadIndex();
      const man = await manifest(id);
      if (!man || !mine()) { rec.err = 'no-manifest'; return false; }
      rec.man = man;
      if (!MAXTEX) MAXTEX = maxTex();
      /* 第一批:開演一定要有的(四層、穿越特寫、卡包、標題) */
      const L = man.layers || {}, T = man.traverse || {}, P = man.pack || {};
      await Promise.all([
        ...Object.keys(L).map(k => put('L:' + k, L[k], q.layer)),
        ...Object.keys(T).map(k => put('T:' + k, T[k], q.trav)),
        /* 有印好的整包就只讀那一張(和反光遮罩),讀不到才退回分開的封口、包身 */
        P.print ? Promise.all([put('pack-print', P.print, 1000), gfx === 'low' ? null : put('pack-sheen', P.sheen, 500)])
          .then(() => (!mine() || rec.img['pack-print'] ? null : Promise.all([put('pack-top', P.top, 1000), put('pack-body', P.body, 1000)])))
          : Promise.all([put('pack-top', P.top, 1000), put('pack-body', P.body, 1000)]),
        put('title', man.title, 1600),
        put('scene', man.scene, q.layer)
      ]);
      if (!mine()) return false;
      /* 抽卡頁的場景:低畫質(多半是手機)用已經縮好的那張轉成小圖,不讓頁面再下載、解碼 4096 的原圖 */
      if (gfx === 'low' && rec.img.scene) {
        try {
          const im = rec.img.scene, cv = document.createElement('canvas');
          cv.width = im.width; cv.height = im.height; cv.getContext('2d').drawImage(im, 0, 0);
          cv.toBlob(b => { if (b && mine()) { rec.sceneUrl = URL.createObjectURL(b); if (typeof CardGame !== 'undefined' && CardGame.redraw) CardGame.redraw(); } }, 'image/webp', 0.86);
        } catch (e) { /* 轉不成就用原圖 */ }
      }
      /* 第二批:核心分件、分件座標、圖集、聲音 */
      const C = man.cores || {};
      const coreW = rec.y === 2 ? q.core : Math.min(1024, q.core);
      const rig = man.rig ? fetch(url(man.rig)).then(r => r.json()).then(j => { rec.rig = j; }).catch(() => { rec.rig = {}; }) : null;
      const fx = Object.entries(man.effects || {}).map(([k, f]) => {
        const lim = Math.min(q.atlas, MAXTEX || 4096);
        return bitmap2(man, f.url, lim, gfx, rec, 'fx:' + k).then(b => {
          if (!mine()) { free(b); return; }
          rec.fx[k] = { ...f, im: b, fw: b.width / f.columns, fh: b.height / f.rows };
        }).catch(() => { rec.miss = (rec.miss || []).concat('fx:' + k); });
      });
      await Promise.all([...Object.keys(C).map(k => put('C:' + k, C[k], coreW)), rig, ...fx, loadSound(rec)]);
      if (!mine()) return false;
      rec.ready = !!(rec.img['L:mid'] || rec.img.scene) && !!(rec.img['pack-print'] || rec.img['pack-top']);
      rec.full = true;
      return rec.ready;
    })().catch(e => { rec.err = e.message; return false; });
    rec.loading.then(() => { if (rec.err) rec.errAt = Date.now(); });
    return rec.loading;
  }

  /* ---------- 聲音 ---------- */
  const kit = () => (typeof SoundKit !== 'undefined' ? SoundKit : null);
  function audioOut() { const K = kit(); if (!K || !K.isOn || !K.isOn() || !K.out) return null; try { return K.out(); } catch (e) { return null; } }
  async function loadSound(rec) {
    const o = audioOut(); if (!o || !o.ctx) return;          // 聲音關著就不下載(之後打開聲音,下一次開包前補下載)
    if (rec.sndJob) return rec.sndJob;
    rec.sndJob = loadSound2(rec, o);
    return rec.sndJob;
  }
  let OGG = null;
  function oggOk() {
    if (OGG == null) { try { OGG = !!document.createElement('audio').canPlayType('audio/ogg; codecs="vorbis"'); } catch (e) { OGG = true; } }
    return OGG;
  }
  async function loadSound2(rec, o) {
    const man = rec.man, jobs = [];
    const one = p => fetch(url(p)).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
      .then(ab => new Promise((ok, no) => o.ctx.decodeAudioData(ab, ok, no)));
    /* 舊版 iPhone、iPad 的 Safari 可能解不開 OGG:解不開就試同一個名字的 .m4a(美術庫有放才會用到),都不行這一軌就不放,演出照跑 */
    const aac = p => (man.aac && man.aac[p]) || p.replace(/\.ogg$/i, '.m4a');
    const src = p => (/\.ogg$/i.test(p) && !oggOk() ? aac(p) : pick(man, p, rec.gfx));
    const dec = (k, p) => one(src(p)).catch(e => (src(p) !== pick(man, p, rec.gfx) ? one(p) : /\.ogg$/i.test(p) ? one(aac(p)).catch(() => one(p)) : Promise.reject(e)))
      .then(b => { rec.snd[k] = /^bgm:/.test(k) ? trim(b, rec.gfx === 'low' ? 36 : 60) : b; }).catch(() => { rec.sndMiss = (rec.sndMiss || []).concat(k); });
    /* 三軌配樂各約 183 秒,整首解開要 200 多 MB:只留前面一段(演出加上看卡夠用),播到尾巴前慢慢收掉 */
    function trim(b, sec) {
      const len = Math.min(b.length, Math.round(sec * b.sampleRate));
      if (len >= b.length) return b;
      const nb = o.ctx.createBuffer(b.numberOfChannels, len, b.sampleRate);
      for (let ch = 0; ch < b.numberOfChannels; ch++) nb.copyToChannel(b.getChannelData(ch).subarray(0, len), ch);
      return nb;
    }
    Object.entries(man.bgm || {}).forEach(([k, p]) => jobs.push(dec('bgm:' + k, p)));
    Object.entries(man.sfx || {}).forEach(([k, p]) => jobs.push(dec(k, p)));
    await Promise.all(jobs);
  }

  /* ---------- 給 09-cards.js 與驗收台 ---------- */
  /* 3.93.3 使用者 1/2:「不要那麼多開關,跑得動就用星藏,跑不動再用簡化版,以星藏為主」。
     功能開關 cards.film 拿掉了,以前存過的關閉值也不看;只有驗收台的 A、B(原本的演出)會關掉它 */
  function enabled() {
    if (typeof CardGame !== 'undefined' && CardGame.benchMode && CardGame.benchMode.film != null) return !!CardGame.benchMode.film;
    return true;
  }

  /* ---------- 三級:完整版 → 簡化版 → 舊場景 ----------
     完整版:畫質中(觸控)或高(電腦),所有粒子、視差、特效。
     簡化版:同一套當月場景、卡包、標題、核心物件,畫質低(粒子 35%、圖集 1024、四層 1600、不做視差、畫布 1 倍)。
     舊場景:當月素材真的讀不到才用;不記下來,下次打開再試星藏。
     起始級別看裝置(地下城那邊選了省電、記憶體 ≤ 2 GB、核心 ≤ 2、省流量 → 簡化版);
     播放時持續太慢會在鏡頭交接處降級,降到簡化版就記在這台裝置(7 天或改版後重新評估)。 */
  const TIER_KEY = 'cg-film-tier', TIER_DAYS = 7;
  const appVer = () => (typeof APP_INFO !== 'undefined' && APP_INFO.version) || '';
  function tierSaved() {
    try {
      const j = JSON.parse(localStorage.getItem(TIER_KEY) || 'null');
      if (j && j.t === 'lite' && j.v === appVer() && Date.now() - j.at < TIER_DAYS * 864e5) return j;
    } catch (e) { /* 無痕模式 */ }
    return null;
  }
  function tier() {
    const B = typeof CardGame !== 'undefined' && CardGame.benchMode;
    if (B && B.tier) return { t: B.tier, why: '驗收台指定', gfx: B.tier === 'lite' ? 'low' : (B.gfx || (touch() ? 'mid' : 'high')) };
    const coarse = touch();
    const full = { t: 'full', why: coarse ? '觸控裝置,完整版(中畫質)' : '電腦,完整版(高畫質)', gfx: coarse ? 'mid' : 'high' };
    const lite = why => ({ t: 'lite', why, gfx: 'low' });
    const sv = tierSaved(); if (sv) return lite('這台裝置上次播放太慢(' + (sv.why || '') + '),' + new Date(sv.at).toLocaleDateString() + ' 起用簡化版');
    let o = null; try { o = localStorage.getItem('arc-gfx'); } catch (e) { }
    if (o === 'low') return lite('畫質選了省電');
    if (o === 'mid' || o === 'high') return { ...full, gfx: o, why: '完整版(畫質設定 ' + o + ')' };
    try { if (typeof PetRoom !== 'undefined' && PetRoom.savedLow && PetRoom.savedLow()) return lite('這台裝置量過比較慢'); } catch (e) { }
    const nv = typeof navigator !== 'undefined' ? navigator : {};
    if (nv.deviceMemory && nv.deviceMemory <= 2) return lite('記憶體 ' + nv.deviceMemory + ' GB');
    if (nv.hardwareConcurrency && nv.hardwareConcurrency <= 2) return lite('處理器 ' + nv.hardwareConcurrency + ' 核');
    if (nv.connection && nv.connection.saveData) return lite('開著省流量');
    return full;
  }
  function touch() { try { return typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches; } catch (e) { return false; } }
  function noteSlow(why) {
    const B = typeof CardGame !== 'undefined' && CardGame.benchMode;
    if (B) return;                                       // 驗收台上的試播不記
    try { localStorage.setItem(TIER_KEY, JSON.stringify({ t: 'lite', why, v: appVer(), at: Date.now() })); } catch (e) { }
  }
  let LAST = null;   // 最近一次演出用的級別與原因(驗收台顯示)
  const has = id => enabled() && inIndex(id);
  function warm(id, gfx) {
    if (!enabled()) return Promise.resolve(false);
    return loadIndex().then(() => (inIndex(id) ? load(id, gfx || CUR && CUR.gfx || 'mid') : false))
      .then(r => { if (r && CUR && CUR.id === id && !CUR.sndJob) loadSound(CUR); return r; });
  }
  const ready = id => enabled() && !!(CUR && CUR.id === id && CUR.ready);

  /* ---------- 畫圖的小工具 ---------- */
  function glow(c, x, y, r, a, col) {
    if (a <= 0.003 || r <= 0) return;
    c.save(); c.globalCompositeOperation = 'screen'; c.globalAlpha = Math.min(1, a);
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col); g.addColorStop(0.36, col + '77'); g.addColorStop(1, col + '00');
    c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.restore();
  }
  /* 把一張圖畫在 (x,y) 為中心、寬 w;ang 是度(順時針) */
  function put(c, im, x, y, w, a, ang) {
    if (!im || a <= 0.003) return;
    const h = w * im.height / im.width;
    c.save(); c.globalAlpha *= Math.min(1, a == null ? 1 : a);
    c.translate(x, y); if (ang) c.rotate(ang * Math.PI / 180);
    c.drawImage(im, -w / 2, -h / 2, w, h); c.restore();
  }
  /* 圖集第 f 格,中心 (x,y)、寬 size */
  function frame(c, fx, f, x, y, size, a) {
    if (!fx || f < 0) return;
    let i = Math.floor(f);
    if (fx.loop) i %= fx.frames; else if (i >= fx.frames) return;
    const sx = (i % fx.columns) * fx.fw, sy = Math.floor(i / fx.columns) * fx.fh;
    const h = size * fx.fh / fx.fw, px = (fx.pivot || [0.5, 0.5]);
    c.save(); c.globalAlpha *= a == null ? 1 : Math.min(1, a);
    if (fx.blend === 'add') c.globalCompositeOperation = 'lighter';
    c.drawImage(fx.im, sx, sy, fx.fw, fx.fh, x - size * px[0], y - h * px[1], size, h); c.restore();
  }
  /* 第一年的鏡頭:從 4096×2048 裁一塊 16:9(render.py 的 camera) */
  function camRect(iw, ih, z, x, y) {
    const w = Math.min(iw, ih * 16 / 9) / z, h = w * 9 / 16;
    const l = Math.max(0, Math.min(iw - w, x - w / 2)), u = Math.max(0, Math.min(ih - h, y - h / 2));
    return [l, u, w, h];
  }

  /* ---------- 演出 ---------- */
  function play(o) {
    const rec = CUR;
    if (!rec || rec.id !== o.pack || !rec.ready) throw new Error('film-not-ready');
    const Y = YEAR[rec.y], m = rec.m, man = rec.man, IM = rec.img, FX = rec.fx;
    let gfx = o.gfx && Q[o.gfx] ? o.gfx : rec.gfx, q = Q[gfx];
    const host = o.layer;
    const cv = document.createElement('canvas');
    cv.className = 'cg-film'; cv.setAttribute('aria-hidden', 'true');
    host.insertBefore(cv, host.firstChild);
    const c = cv.getContext('2d', { alpha: false });
    if (!c) { cv.remove(); throw new Error('no-2d'); }
    const still = !!o.still;
    const Y1c = rec.y === 1 ? Y1[m] : null, Ys = rec.y === 1 ? Y1SFX[m] : null;
    const col2 = rec.y === 2 ? Y2.color[m] : (Y1c.halo || '#fff4bb');
    const chain = o.chain && o.chain.length ? o.chain : [1];
    const cols = o.cols || [];
    const best = o.best || 0;
    const stats = { ms: 0, worst: 0, fps: 0, parts: 0, calls: 0, frames: 0, year: rec.y, month: m, tier: gfx === 'low' ? 'lite' : 'full', why: o.why || '' };
    LAST = stats;
    let t = 0, mode = 'play', idleT = 0, speed = o.speed || 1, paused = false, disposed = false, landed = false, raf = 0;
    let last = performance.now(), slow = 0, pulses = [], wantQ = null, prevT = 0;
    const CUTS = [Y.trav[0], Y.trav[1], Y.open, Y.core, Y.burst, Y.reveal];
    /* 卡包中央 700×1036 放插圖(交接文件:空白包只用在分鏡):用抽卡頁同一張封面卡圖 */
    /* 印好的整包(3.94.0):有這一張就只畫它 —— 落下、撕開、沉下去都是同一個印刷,和抽卡頁一模一樣;撕開時照切線分成上下兩段 */
    const PR = IM['pack-print'] || null, CUTK = 192 / 1480;
    function printPart(top, cx, cy, w, a, ang) {   // cx,cy = 那一段自己的中心
      if (a <= 0.003) return;
      const ih = PR.height, cut = Math.round(ih * CUTK), sy = top ? 0 : cut, sh = top ? cut : ih - cut, h = w * sh / PR.width;
      c.save(); c.globalAlpha *= Math.min(1, a); c.translate(cx, cy); if (ang) c.rotate(ang);
      c.drawImage(PR, 0, sy, PR.width, sh, -w / 2, -h / 2, w, h); calls++; c.restore();
    }
    /* 金屬反光掃過:先在小畫布上用反光遮罩裁好(只在卡包輪廓裡、亮的地方亮),再疊上去。簡化版不做 */
    let gloss = null;
    function printGloss(cx, cy, w, k, a, ang) {
      const ms = IM['pack-sheen']; if (!PR || !ms || gfx === 'low' || a <= 0.01 || k <= 0 || k >= 1) return;
      if (!gloss) { gloss = document.createElement('canvas'); gloss.width = 250; gloss.height = 370; }
      const g = gloss.getContext('2d'), x = -190 + 630 * k;
      g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, 250, 370);
      const lg = g.createLinearGradient(x - 70, 0, x + 70, 64);
      [[0, 0], [0.34, 0.08], [0.5, 0.46], [0.6, 0.12], [1, 0]].forEach(([p, v]) => lg.addColorStop(p, `rgba(255,248,222,${v})`));
      g.fillStyle = lg; g.fillRect(0, 0, 250, 370);
      g.globalCompositeOperation = 'destination-in'; g.drawImage(ms, 0, 0, 250, 370);
      const h = w * 1.48; c.save(); c.globalCompositeOperation = 'screen'; c.globalAlpha *= a; c.translate(cx, cy); if (ang) c.rotate(ang);
      c.drawImage(gloss, -w / 2, -h / 2, w, h); calls++; c.restore();
    }
    let cover = null;
    if (o.cover && !PR) { const im = new Image(); im.decoding = 'async'; im.onload = () => { if (!disposed) cover = im; }; im.src = o.cover; }
    function packArt(x, y, w, a) {     // x,y = 包身左上角,w = 包身寬(包身是 1000×1288,窗在 150,30 起 700×1036)
      if (!cover || a <= 0.01) return;
      const k = w / 1000, wx = x + 150 * k, wy = y + 30 * k, ww = 700 * k, wh = 1036 * k;
      const r = Math.max(ww / cover.width, wh / cover.height), sw = ww / r, sh = wh / r;
      c.save(); c.globalAlpha *= Math.min(1, a); c.beginPath(); c.rect(wx, wy, ww, wh); c.clip();
      c.drawImage(cover, (cover.width - sw) / 2, (cover.height - sh) / 2, sw, sh, wx, wy, ww, wh); calls++;
      const g = c.createLinearGradient(0, wy, 0, wy + wh);           // 上下壓暗一點,像印在包膜底下
      g.addColorStop(0, 'rgba(0,0,0,.28)'); g.addColorStop(0.18, 'rgba(0,0,0,0)'); g.addColorStop(0.8, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.34)');
      c.fillStyle = g; c.fillRect(wx, wy, ww, wh); c.restore();
    }
    const END = Y.reveal, DUR = Y.reveal + 0.05;

    /* 四層:畫的順序固定 sky → far → mid → near(Y2-12:sky aurora ridge mid near) */
    const order = (m === 12 && rec.y === 2) ? ['sky', 'aurora', 'ridge', 'mid', 'near'] : ['sky', 'far', 'mid', 'near'];
    const layers = order.map(k => IM['L:' + k]).filter(Boolean);
    const PAR = { sky: 0.78, aurora: 0.86, far: 0.9, ridge: 0.95, mid: 1, near: 1.1 };
    const lk = order.filter(k => IM['L:' + k]).map(k => PAR[k]);
    const trav = rec.y === 1 ? IM['T:' + Y1c.trav] : ([3, 9].includes(m) ? IM['T:traverse-back'] : IM['T:traverse']) || IM['T:traverse'];
    const stageImg = IM.scene;

    /* 視窗大小:虛擬 1920×1080 cover 到畫布 */
    let W = 0, H = 0, S = 1, OX = 0, OY = 0, dpr = 1;
    function fit() {
      const w = host.clientWidth || innerWidth, h = host.clientHeight || innerHeight;
      dpr = Math.min(q.dpr, devicePixelRatio || 1);
      if (w === W && h === H && cv.width === Math.round(w * dpr)) return;
      W = w; H = h; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      S = Math.max(w / VW, h / VH); OX = (w - VW * S) / 2; OY = (h - VH * S) / 2;
    }
    fit();

    /* ---- 聲音:三軌同一個起點;單次音效各自記著,跳過時停掉 ---- */
    const au = audioOut(), shots = [];
    let stems = null;
    const sfxGain = 0.85, musGain = 0.65;
    let lead = 0;
    function sfx(key, delay) {
      if (!au || !key) return;
      delay = (delay || 0) + lead;
      const b = rec.snd[key]; if (!b) return;
      try {
        const s = au.ctx.createBufferSource(), g = au.ctx.createGain();
        s.buffer = b; g.gain.value = sfxGain; s.connect(g).connect(au.sfx);
        s.start(au.ctx.currentTime + (delay || 0)); shots.push(s);
        s.onended = () => { const i = shots.indexOf(s); if (i >= 0) shots.splice(i, 1); try { g.disconnect(); } catch (e) { } };
      } catch (e) { /* 聲音壞了演出照跑 */ }
      if (o.onCue) o.onCue('♪' + key + (delay ? '+' + delay.toFixed(2) : ''));   // +秒數 = 提早排、再等這麼久才響
    }
    function startStems() {
      if (!au || still) return;
      const keys = ['base', 'energy', 'reveal'].filter(k => rec.snd['bgm:' + k]);
      if (!keys.length) return;
      const K = kit(); if (K && K.stopMusic) { try { K.stopMusic(0.5); } catch (e) { } }
      const at = au.ctx.currentTime + 0.06;
      stems = {};
      keys.forEach(k => {
        const s = au.ctx.createBufferSource(), g = au.ctx.createGain();
        const b = rec.snd['bgm:' + k]; s.buffer = b;
        g.gain.value = k === 'base' ? musGain : 0.0001;
        s.connect(g).connect(au.music); s.start(at);
        const end = at + b.duration;                                  // 剪短的配樂:最後 5 秒淡出,不會在半句突然停
        try { g.gain.setValueAtTime(k === 'base' ? musGain : 0.0001, Math.max(at, end - 5)); g.gain.linearRampToValueAtTime(0.0001, end); } catch (e) { }
        stems[k] = { s, g, end };
      });
    }
    function stem(k, v, sec) {
      if (!stems || !stems[k]) return;
      const g = stems[k].g.gain, now = au.ctx.currentTime;
      const to = Math.max(0.0001, v * musGain), end = stems[k].end, done = now + (sec || 0.8);
      try {
        g.cancelScheduledValues(now); g.setValueAtTime(g.value, now); g.linearRampToValueAtTime(to, done);
        if (end && end - 5 > done) { g.setValueAtTime(to, end - 5); g.linearRampToValueAtTime(0.0001, end); }   // 還是要在尾巴淡出
      } catch (e) { }
    }
    function stopAudio(fade) {
      shots.splice(0).forEach(s => { try { s.stop(); } catch (e) { } });
      if (stems) {
        const now = au.ctx.currentTime;
        Object.values(stems).forEach(({ s, g }) => {
          try { g.gain.cancelScheduledValues(now); g.gain.setValueAtTime(g.gain.value, now); g.gain.linearRampToValueAtTime(0.0001, now + (fade || 0.6)); s.stop(now + (fade || 0.6) + 0.05); } catch (e) { }
        });
        stems = null;
      }
    }

    /* ---- 事件表:時間 → 一次 ----
       畫面的事件(鏡頭震、光環、onCue)到點才做;聲音的事件(atA)提早 0.15 秒排進 AudioContext 的時鐘,
       所以畫面偶爾卡一格,音效還是準時(聲畫同步看的是音效有沒有照分鏡的秒數響) */
    const ev = [], LA = 0.15;
    const at = (time, fn) => ev.push({ time, fn, done: false });
    const atA = (time, fn) => ev.push({ time, fn, done: false, audio: true });
    const n = chain.length;
    const rankAt = i => Y.charge[0] + (Y.charge[1] - Y.charge[0]) * (n <= 1 ? 0.5 : i / (n - 1));
    if (!still) {
      at(0, () => { startStems(); if (o.onCue) o.onCue('enter'); });
      if (rec.y === 1 && Ys.enter) atA(0, () => sfx(Ys.enter));
      at(Y.trav[0], () => { if (o.onCue) o.onCue('dive'); });
      if (rec.y === 1) [].concat(Ys.trav || []).forEach((k, i) => atA(Y.trav[0] + i * 0.12, () => sfx(k)));
      if (rec.y === 1 && Ys.fw) [1.47, 1.92, 2.17].forEach((tt, i) => atA(tt, () => sfx(Ys.fw[i])));
      atA(Y.open, () => sfx(rec.y === 1 ? Ys.open : 'open'));
      at(Y.core, () => { stem('energy', 1, 1.6); if (o.onCue) o.onCue('gather'); });
      atA(Y.core, () => { if (rec.y === 1 && Ys.core) sfx(Ys.core); if (rec.y === 2) sfx('gather'); });
      if (rec.y === 1) {
        (Ys.beat || []).forEach(([tt, k]) => atA(tt, () => sfx(k)));
        if (Ys.gather) atA(6.6, () => sfx(Ys.gather));
      }
      chain.forEach((rk, i) => {
        at(rankAt(i), () => { if (o.onStep) o.onStep(i); pulses.push({ t0: t, col: cols[i] || col2, big: false }); });
        atA(rankAt(i), () => {
          if (rec.y === 2 || Ys.rank) sfx('rank' + Math.max(1, Math.min(5, rk)));
          else if (Ys.rank1 && i === n - 1) sfx(Ys.rank1);
        });
      });
      at(Y.burst, () => { if (o.onCue) o.onCue('burst'); stem('reveal', 1, 0.5); stem('energy', 0.6, 1.2); });
      [].concat(rec.y === 2 ? 'burst' : Ys.burst).forEach((k, i) => atA(Y.burst + i * 0.14, () => sfx(k)));
    }

    /* ---- 一格 ---- */
    let calls = 0;
    const V = (im, ...a) => { c.drawImage(im, ...a); calls++; };
    function drawLayersY1(z, x, y, a) {
      /* render.py 的 camera(full,z,x,y);每一層照自己的視差係數放大 */
      layers.forEach((im, i) => {
        const k = q.par ? lk[i] : 1, zz = 1 + (z - 1) * k;
        const fx = im.width / 4096;
        const [l, u, w, h] = camRect(im.width, im.height, zz, (2048 + (x - 2048) * k) * fx, y * fx);
        c.globalAlpha = a; V(im, l, u, w, h, 0, 0, VW, VH);
      });
      c.globalAlpha = 1;
    }
    function drawClose(z, a) {
      if (!trav || a <= 0) return;
      const [l, u, w, h] = camRect(trav.width, trav.height, z, trav.width / 2, trav.height / 2);
      c.globalAlpha = a; V(trav, l, u, w, h, 0, 0, VW, VH); c.globalAlpha = 1;
    }
    function stageY1(a) {
      /* 台座那一格:camera(full,1.08,2048,1120),暗到 0.61 */
      drawLayersY1(1.08, 2048, 1120, a);
      c.fillStyle = `rgba(0,0,0,${0.39 * a})`; c.fillRect(0, 0, VW, VH);
    }
    function drawY1(tt) {
      const C = Y1c;
      if (tt < 2.85) {
        const v = ease(tt / 2.56), z = 1.08 + v * 2.05;
        let dx = C.dx * Math.sin(Math.PI * v);
        if (C.shake) dx += Math.sin(28 * tt) * v * 14;
        let y = 1024 * (1 - v) + C.target * 2.133 * v;
        if (m === 12) y -= 380 * Math.sin(v * Math.PI);
        drawLayersY1(z, 2048 + dx, y, 1);
        if (tt > 1.68) {
          const u = ease((tt - 1.68) / 1.12), a = ease((tt - 2.2) / 0.36);   // 兩張門不要重疊太久(會看到兩個拱門錯開)
          if (a > 0) drawClose(1 + u * 0.55, a);
          glow(c, 960, 500, 760, 0.42 * Math.sin(Math.PI * Math.max(0, Math.min(1, (tt - 2.08) / 0.6))), C.halo);
        }
      } else {
        stageY1(1);
        if (tt < 3.38) drawClose(1.55 + (tt - 2.85) * 0.92, 1 - ease((tt - 2.85) / 0.53));
      }
      /* 02:穿越途中夜空三發牡丹煙火 */
      if (m === 2 && tt > 1.47 && tt < 3.42 && FX[C.burst]) {
        [[1.47, 506, 447], [1.92, 1420, 351], [2.17, 960, 540]].forEach(([d, x, y]) => {
          const k = 42 * (tt - d); if (k >= 0 && k < 64) frame(c, FX[C.burst], k, x, y, 512, ease((3.42 - tt) / 0.5));
        });
      }
      if (tt < 1.72 && IM.title) put(c, IM.title, 960, 853 - 37 * ease(tt), 800, ease(tt / 0.34) * ease((1.72 - tt) / 0.55));
      /* 卡包:落下、撕開封口(上 top 下 body,切線 192),包身沉下去 */
      if (tt > 2.9 && tt < 5.68) {
        const u = ease((tt - 2.9) / 0.94), v = ease((tt - 4.18) / 0.72), w = ease((tt - 4.75) / 0.93);
        const top = IM['pack-top'], body = IM['pack-body'], pw = 419, th = 81, bh = body ? pw * body.height / body.width : 0;
        const y = 505 - 710 * (1 - u) + 341 * w + 12 * Math.sin(5 * tt);
        glow(c, 960, y, 300, 0.6 * u, C.halo);
        if (PR) {
          if (v <= 0 && w <= 0) { const a0 = Math.min(1, u / 0.12); put(c, PR, 960, y, pw, a0); printGloss(960, y, pw, (tt - 3.3) / 0.9, a0); }   // 還沒撕:整包一張,中間沒有接縫;從畫面上緣外掉進來,是實心的商品,不用半透明淡入
          else {
            const H2 = pw * PR.height / PR.width, t2 = H2 * CUTK, y0 = y - H2 / 2;
            printPart(false, 960, y0 + t2 + (H2 - t2) / 2, pw, u * (1 - w) * (1 - w));
            printPart(true, 960 + 378 * v, y0 + t2 / 2 - 341 * v, pw, u * (1 - v * v), 47 * v * Math.PI / 180);
          }
        } else {
        put(c, body, 960, y + th / 2, pw, u * (1 - w) * (1 - w));   // 沉下去時淡得快,核心物件出來時不要疊著半透明的包身
        packArt(960 - pw / 2, y + th / 2 - bh / 2, pw, u * (1 - w) * (1 - w));
        put(c, top, 960 + 378 * v, y - bh / 2 - 341 * v, pw, u * (1 - v * v), 47 * v);
        }
      }
      if (tt > 4.5 && tt < 8.6) coreY1(tt);
      if (tt >= Y.burst && FX[C.burst]) frame(c, FX[C.burst], (tt - Y.burst) * (FX[C.burst].fps || 24), 960, 523, 1024);
      if (m === 2 && FX[C.mid] && tt >= Y.burst + 0.2) frame(c, FX[C.mid], (tt - Y.burst - 0.2) * 24, 960, 380, 900, 0.9);
      if (C.hi && best >= 3 && FX[C.hi] && tt >= Y.burst + 0.3) {
        const f = FX[C.hi], size = f.columns > 8 ? 1600 : 900;
        frame(c, f, (tt - Y.burst - 0.3) * (f.fps || 24), 960, f.columns > 8 ? 560 : 500, size, 0.95);
      }
    }
    function coreY1(tt) {
      const C = Y1c, u = ease((tt - 4.5) / 1.2), v = ease((tt - 5.67) / 1.58), r = tt - 5;
      const y = 509 + 133 * (1 - u) + 15 * Math.sin(4 * r), op = u * ease((8.15 - tt) / 0.67);
      glow(c, 960, y, 300, op * 0.86, C.halo);
      const ob = C.cores.map(k => IM['C:' + k]);
      const obj = (i, x = 0, dy = 0, ang = 0, a = 1) => put(c, ob[i], 960 + x, y + dy, C.w[i], op * a, -ang);
      if (m === 1 || m === 4 || m === 6) { obj(0, 0, 0, m === 1 ? -62 * v : m === 4 ? 220 * v : 0); obj(1, 0, 0, 440 * v); }
      if (m === 2) {
        obj(0, 0, -260 * v * v, -9 + 18 * v);
        const lan = IM['C:lantern'];
        if (lan) for (let j = 0; j < 7; j++) {
          const k = (Math.floor(tt * 7) + j) % 8, sx = (k % 4) * lan.width / 4, sy = Math.floor(k / 4) * lan.height / 2;
          const yy = 850 - (r * 127 + j * 79) % 740;
          c.save(); c.globalAlpha = op; c.drawImage(lan, sx, sy, lan.width / 4, lan.height / 2, 400 + j * 183 - 26, yy - 26, 53, 53); c.restore();
        }
      }
      if (m === 3) { obj(0, 0, 0, 0, 1 - v); obj(1, 0, 0, 0, v); for (let j = 0; j < 9 * q.n + 1; j++) obj(2, 276 * v * Math.cos(j * 2.4 + r), 220 * v * Math.sin(j * 2.4 + r), j * 33 + 180 * v, v); }
      if (m === 5) { obj(0, 0, 0, 98 * v); [-1, 1].forEach(s => obj(1, s * (143 + 357 * (1 - v)), 0, s * 40 * (1 - v))); }
      if (m === 7) { obj(1, 0, 99, 16 * Math.sin(5 * r)); obj(0, 0, -146 * v); }
      if (m === 8) { obj(1); obj(0, 0, 109 * Math.cos(4 * r)); obj(2, 0, -54); }
      if (m === 9) { obj(1, 32, -148 - 90 * Math.cos(10 * r), -22); obj(0, 0, 94); }
      if (m === 10) { obj(0, 0, 85); obj(1, 201 * v, -87 - 180 * v, 60 * v); obj(2, 257 * v * Math.cos(6 * r), -164 + 94 * Math.sin(6 * r), 0, v); }
      if (m === 11) { obj(1, 0, 136); obj(0, 0, -61); for (let j = 0; j < 5; j++) obj(2, 301 * Math.cos(j * 1.257 + 5 * r), 161 * Math.sin(j * 1.257 + 5 * r), 30 * Math.sin(r + j), v); }
      if (m === 12) { obj(0); obj(1, 325 * v, -127 - 150 * v, 118 * v, 1 - v * v); }
      /* 分鏡沒用到、但那個月交了的小分件:繞著核心飄(機甲碎片、羽毛、泡泡、星星、桂花) */
      if (C.extra && IM['C:' + C.extra[0]]) {
        const im = IM['C:' + C.extra[0]], k = Math.round(8 * q.n) + 2;
        for (let j = 0; j < k; j++) {
          const a = j * 2.399 + r * (m === 7 ? 0.6 : 1.4), rr = 180 + 160 * v + 40 * Math.sin(j + r * 2);
          const yy = m === 7 ? y + 260 - ((r * 160 + j * 97) % 560) : y + rr * 0.55 * Math.sin(a);
          put(c, im, 960 + rr * Math.cos(a), yy, C.extra[1] * (0.6 + 0.4 * ((j * 7) % 5) / 4), op * v * 0.9, (r * 40 + j * 30) % 360);
        }
      }
      swirl(960, y + 40, r * 3, 235 + 122 * v, Math.round(86 * op * (q.n + 0.3)));
    }
    function swirl(x, y, tt, r, k) {
      c.save(); c.strokeStyle = 'rgba(255,239,160,.7)'; c.lineWidth = 3; c.beginPath();
      for (let i = 0; i < k; i++) {
        const a = tt * 2 + i * 2.4, u = r * (0.35 + 0.65 * i / k), qx = x + u * Math.cos(a), qy = y + 0.34 * u * Math.sin(a);
        c.moveTo(qx, qy); c.lineTo(qx - 12 * Math.sin(a), qy + 4 * Math.cos(a));
      }
      c.stroke(); c.restore();
    }

    /* ---- 第二年(story.cjs) ---- */
    const rig = rec.rig || {};
    const piv = {}; (rig.layers || []).forEach(l => { piv[l.n] = l.pivot; });
    function part(n, a = 1, dx = 0, dy = 0, r = 0, s = 1, p) {
      const im = IM['C:' + n]; if (!im || a <= 0.003 || s <= 0) return;
      const [x, y] = p || piv[n] || [1024, 1024];
      c.save(); c.globalAlpha *= Math.min(1, a); c.translate(x + dx, y + dy); c.rotate(r); c.scale(s, s);
      c.drawImage(im, -x, -y, 2048, 2048); calls++; c.restore();
    }
    function action(f) {
      const e = (a, b) => ease((f - a) / (b - a)), lit = e(137, 155), bang = e(155, 176);
      const PI = Math.PI, sin = Math.sin, cos = Math.cos;
      switch (m) {
        case 1:
          if (f < 156) { const r = 0.052 * sin(f * 0.64) * (1 - e(149, 156)); part('egg', 1, 0, 0, r, 1, rig.pivot); part('egg-cracks', lit, 0, 0, r, 1, rig.pivot); }
          else (rig.offsets || []).forEach(([x, y], i) => part('egg-' + (i + 1), 1, x * bang * 5, y * bang * 5 + 480 * bang ** 2, (i - 2) * bang * 0.4, 1, rig.impact));
          break;
        case 2:
          part('mixer'); part('mixer-glow', lit); part('mixer-rotor', 1, 0, 0, 0.012 * (f - 110) ** 2, 1, rig.pivot);
          ['orange', 'pencil', 'gear'].forEach((k, i) => { const v = e(112 + i * 9, 130 + i * 9); part('mixer-' + k, sin(v * PI) ** 0.35, (i - 1) * 510 * (1 - v), -1010 + 606 * v, v * 4, 0.26); });
          part('mixer-lip'); break;
        case 3:
          part('vine'); part('petal-left', 1, 0, 0, -1.012 * e(124, 153)); part('petal-right', 1, 0, 0, 1.012 * e(124, 153)); part('bud'); part('pollen-glow', lit); break;
        case 4:
          for (const k of [-1, 1]) part('bank-' + (k < 0 ? 'left' : 'right'), 1, k * 55 * (1 - e(115, 140)));
          part('stormcloud'); part('weather-vane'); part('branches', e(143, 150)); part('lightning-core', e(146, 151)); part('contact', e(150, 155)); break;
        case 5:
          part('bedrock'); for (let i = 0; i < 7; i++) part('point-' + i, 1, 0, 0, 0, e(114 + i * 3, 135 + i * 3)); part('facet-glow', lit); break;
        case 6: {
          const th = 0.14 * (1 - e(130, 149) + e(149, 168)), dx = 999 * sin(th), dy = 999 * (cos(th) - 1);
          part('stand'); part('bell', 1, 0, 0, 0.0698 * sin(PI * e(149, 173)));
          for (const x of (rig.ropeAnchors || [])) for (const [w, col] of [[19, '#592b0c'], [10, '#e89b40'], [3, '#ffe49c']]) {
            c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x, 249); c.lineTo(x + dx, 1248 + dy); c.stroke();
          }
          c.save(); c.beginPath(); c.rect(0, 1195 + dy, 2048, 850); c.clip(); part('bell-striker', 1, dx, dy); c.restore();
          part('pin'); part('qi-ring', e(149, 152), 0, 0, 0, e(149, 162)); break;
        }
        case 7: {
          /* 滑板翻轉:分鏡用 flip.blend 算的 49 格(第 114–162 格,沒有交付成圖);這裡用正面、底面、輪子三張分件沿長軸翻一圈,
             發光層跟著同一個變形走(不再留在原地),第 156 格落地、壓一下再彈回 */
          const k = e(114, 156), land = e(156, 160) * (1 - e(160, 168)), gl = lit * (1 - bang);
          if (k <= 0 || k >= 1) {
            c.save(); c.translate(1024, 1324); c.scale(1 + 0.05 * land, 1 - 0.09 * land); c.translate(-1024, -1324);
            part('normal'); part('glow', gl); c.restore(); break;
          }
          const flip = k * TAU, sy = cos(flip), hop = -520 * sin(PI * k), tilt = 0.32 * sin(PI * k);
          c.save(); c.translate(1024, 1024 + hop); c.rotate(tilt); c.scale(1, Math.max(0.05, Math.abs(sy))); c.translate(-1024, -1024);
          if (sy >= 0) { part('skateboard'); part('skateboard-wheels'); } else part('underside');
          part('glow', gl * Math.abs(sy)); c.restore(); break;
        }
        case 8:
          part('neon-sign'); part('steamer'); for (let i = 1; i <= 3; i++) part('tube-' + i, e(115 + i * 7, 120 + i * 7));
          part('steam', lit, 0, -180 * bang); break;
        case 9:
          for (const l of (rig.layers || []).filter(l => l.offset)) { const qq = 1 - e(115, 143) + bang * 3; part(l.n, 1, l.offset[0] * qq, l.offset[1] * qq); }
          part('fracture', lit * (1 - bang)); part('rune-light', lit * (1 - bang)); break;
        case 10:
          part('pumpkin'); part('light-left', e(119, 126)); part('light-right', e(126, 133)); part('light-mouth', e(133, 141));
          for (let j = 0; j < 2; j++) {
            for (let i = 0; i < 4; i++) { const v = e(136 + i * 4, 161 + i * 4); if ((v > 0.14) === !!j) part('candy-' + i, e(136 + i * 4, 141 + i * 4), -4 + (i - 1.5) * 740 * v, 180 - 900 * sin(v * 2.3) + 460 * v * v, 6 * v, 0.18 + 0.43 * v); }
            if (!j) part('rim');
          }
          break;
        case 11:
          for (const l of (rig.layers || []).filter(l => l.phase)) { const v = e(110 + l.phase * 3, 121 + l.phase * 3); part(l.n, v, 0, (l.phase > 5 ? 440 : -520) * (1 - v)); }
          part('spindle', e(140, 145)); for (const k of ['tenon', 'windup-key']) part(k, e(141, 146), 0, 0, e(145, 158) * PI); break;
        case 12:
          part('root'); part('ribbon-back', e(128, 152)); part('cold-light', lit); part('ice-crystal', 1, 0, 0, 0, e(116, 147)); part('ribbon-front', e(132, 155)); break;
      }
    }
    function drawY2(tt) {
      const f = tt * 24, e = (a, b) => ease((f - a) / (b - a));
      const push = e(14, 56), land = e(55, 80), z = 1 + 2.6 * push - 2.53 * land;
      const fy = m === 1 ? 0.19 : 0.22, y = Math.min(0, 540 - 1080 * z * (0.5 + (fy - 0.5) * push + (0.5 - fy) * land));
      /* 四層:一樣的框,再照視差係數在焦點附近多放大一點 */
      const bx = 960 - 1080 * z, bw = 2160 * z, bh = 1080 * z;
      const fxp = 960, fyp = y + bh * (0.5 + (fy - 0.5) * push + (0.5 - fy) * land);
      layers.forEach((im, i) => {
        const k = q.par ? 1 + (z - 1) * (lk[i] - 1) * 0.55 : 1;
        V(im, fxp + (bx - fxp) * k, fyp + (y - fyp) * k, bw * k, bh * k);
      });
      if (f > 36 && f < 76 && trav) {
        const g = 0.75 + 0.63 * e(40, 77), v = e(44, 63);
        c.save(); c.globalAlpha = e(36, 50) * (1 - e(62, 76)); c.translate(960, 540); c.scale(g * 2560 / trav.width, g * 2560 / trav.width); c.translate(-trav.width / 2, -trav.height / 2);
        V(trav, 0, 0);
        c.fillStyle = 'rgba(24,16,10,.2)'; c.fillRect(0, 0, trav.width, trav.height);   // 很亮的特寫(Y2-01 艙門)壓一點,低閃光
        const sc = trav.width / 2560;
        if (m === 3 && IM['T:traverse-left']) { V(IM['T:traverse-left'], -724 * v * sc, 0, 724 * sc, trav.height); V(IM['T:traverse-right'], (1836 + 724 * v) * sc, 0, 724 * sc, trav.height); }   // 03:左右葉片滑開
        if (m === 9 && IM['C:door-left']) {
          c.save(); c.beginPath(); c.rect(1002 * sc, 384 * sc, 556 * sc, 645 * sc); c.clip();
          const dl = IM['C:door-left'], dr = IM['C:door-right'], dw = 278 * sc, dh = 645 * sc;
          V(dl, (1002 - 278 * v) * sc, 384 * sc, dw, dh); V(dr, (1280 + 278 * v) * sc, 384 * sc, dw, dh); c.restore();
          if (IM['T:traverse-frame']) V(IM['T:traverse-frame'], 0, 0, trav.width, trav.height);
        }
        c.restore();
      }
      glow(c, 960, 510, 980, 0.42 * Math.sin(Math.PI * e(55, 81)), col2);   // 低閃光:不要整片白
      const dim = 0.44 * e(69, 89) + 0.14 * (1 - e(18, 36));
      c.fillStyle = `rgba(9,12,36,${dim})`; c.fillRect(0, 0, VW, VH);
      if (f < 35 && IM.title) { c.globalAlpha = 1 - e(16, 35); V(IM.title, 460, 660 - 60 * e(0, 34), 1000, 300); c.globalAlpha = 1; }
      if (f >= 70 && f < 126) {
        const d = e(70, 91), tear = e(98, 114), exit = e(108, 126), top = IM['pack-top'], body = IM['pack-body'];
        c.save(); c.translate(960, -500 + d * 1000 - 37 * Math.sin(Math.PI * e(91, 98))); c.rotate((1 - d) * -0.27);
        glow(c, 0, -264, 480, tear * (1 - exit), col2);
        if (PR) {
          if (tear <= 0 && exit <= 0) { V(PR, -250, -370, 500, 740); printGloss(0, 0, 500, e(86, 100), 1); }
          else {
            printPart(false, 0, -274 + 322 + 750 * exit, 500, (1 - exit) * (1 - exit));
            printPart(true, 755 * tear, -322 - 470 * tear, 500, 1 - tear, 1.4 * tear);
          }
        } else {
        c.globalAlpha = (1 - exit) * (1 - exit); V(body, -250, -274 + 750 * exit, 500, 500 * body.height / body.width);   // 包身往下退時淡得快一點,不要在核心物件底下留一塊半透明
        packArt(-250, -274 + 750 * exit, 500, (1 - exit) * (1 - exit));
        c.save(); c.globalAlpha = 1 - tear; c.translate(755 * tear, -470 * tear); c.rotate(1.4 * tear); V(top, -250, -370, 500, 96); c.restore();
        }
        c.restore();
      }
      const enter = e(107, 124), leave = e(159, 179);
      if (f >= 107) {
        const s = Y2.scale[m] / 2048, cy = m === 7 ? 445 : 510;
        glow(c, 960, cy, 660, enter * (1 - leave) * 0.65, col2);
        if (f < 179) {
          c.save(); c.globalAlpha = enter * (1 - leave); c.translate(960, cy + 230 * (1 - enter)); c.scale(s * (0.56 + 0.44 * enter), s * (0.56 + 0.44 * enter)); c.translate(-1024, -1024);
          action(f); c.restore(); c.globalAlpha = 1;
        }
        const k = Math.round(44 * q.n);
        for (let i = 0; i < k; i++) {
          const uu = ((f - 107) / 46 + i * 0.618) % 1, a = i * 2.4 + uu * 0.9, r = 140 + 420 * uu;
          glow(c, 960 + r * Math.cos(a), cy + r * Math.sin(a) * 0.76, 5 + 12 * (i % 3), 0.8 * Math.sin(Math.PI * uu) * enter, col2);
        }
        const burst = Object.keys(FX).find(k2 => k2 !== 'rare' && k2 !== 'ambient');
        const [ex, ey] = Y2.emit[m] || [1024, 1024];
        if (burst) {
          const B = FX[burst];
          if (m === 7 || m === 8) {
            /* 交接文件:07、08 主爆發的 pivot 有偏移,發射點要對齊輪子著地(07)與蒸籠口(08)。
               分鏡把 08 放在 (1004,328),會衝出畫面上緣;這裡從分件座標算發射點,大小再照這台裝置看得到的上緣收,整團留在畫面裡 */
            const [ax, ay] = m === 7 ? [1024, 1324] : [956, 1060];                 // 07 輪子底、08 蒸籠口(核心畫布 2048 座標)
            const x = 960 + (ax - 1024) * s, y = cy + (ay - 1024) * s, py = (B.pivot || [0.5, 0.5])[1];
            const top = Math.max(0, -OY / S) + 28;                                  // 這台裝置畫面上緣在分鏡座標的位置
            frame(c, B, f - 156, x, y, Math.max(360, Math.min(m === 7 ? 1110 : 800, (y - top) / py)));
          } else frame(c, B, f - 156, 960 + (ex - 1024) * s, cy + (ey - 1024) * s, 1110);
        }
        if (best >= 3 && FX.rare && f >= 176) frame(c, FX.rare, f - 176, 960, 540, 1130);
      }
    }
    /* 待機:台座那一格、圖集演完、環境粒子循環 */
    function drawIdle(tt) {
      if (rec.y === 1) {
        stageY1(1);
        const C = Y1c;
        if (tt < 8.6) coreY1(tt);
        if (FX[C.burst]) frame(c, FX[C.burst], (tt - Y.burst) * 24, 960, 523, 1024);
        if (C.hi && best >= 3 && FX[C.hi]) frame(c, FX[C.hi], (tt - Y.burst - 0.3) * (FX[C.hi].fps || 24), 960, FX[C.hi].columns > 8 ? 560 : 500, FX[C.hi].columns > 8 ? 1600 : 900, 0.95);
        if (C.amb && FX[C.amb]) for (const side of [-1, 1]) frame(c, FX[C.amb], idleT * 12 + (side > 0 ? 7 : 0), 960 + side * 560, 470, 380, 0.7);
      } else {
        drawY2(Math.min(tt, 8.6));
        if (FX.ambient) for (const side of [-1, 1]) {
          const x = 960 + side * (550 + 34 * Math.cos(idleT)), y = 468 + 50 * Math.sin(idleT + side);
          glow(c, x, y, 346, 0.22 + 0.11 * Math.sin(2 * idleT + side), col2);
          frame(c, FX.ambient, idleT * 12 + (side > 0 ? 8 : 0), x, y, 330, 0.64);
        }
      }
    }
    function drawStill() {
      if (stageImg) { const [l, u, w, h] = camRect(stageImg.width, stageImg.height, 1.08, stageImg.width / 2, stageImg.height * 0.55); V(stageImg, l, u, w, h, 0, 0, VW, VH); }
      else drawLayersY1(1.08, 2048, 1120, 1);
      c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(0, 0, VW, VH);
    }
    /* 特寫亮起來:高稀有光環 + 揭曉音效(SSR、UR 二選一) */
    function drawPulses() {
      pulses = pulses.filter(p => t - p.t0 < (p.big ? 3 : 0.9));
      pulses.forEach(p => {
        const k = t - p.t0;
        glow(c, 960, 520, p.big ? 760 : 620, (p.big ? 0.42 : 0.3) * (1 - k / (p.big ? 3 : 0.9)), p.col);   // 低閃光:揭曉的光不蓋滿畫面
        if (p.big && p.fx) frame(c, p.fx, k * (p.fx.fps || 24), 960, 540, p.fx.columns > 8 ? 1600 : 1130);
      });
    }

    function drawFrame(dt) {
      fit();
      const t0 = performance.now();
      calls = 0;
      c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#05060a'; c.fillRect(0, 0, cv.width, cv.height);
      c.setTransform(S * dpr, 0, 0, S * dpr, OX * dpr, OY * dpr);
      try {
        if (still) drawStill();
        else if (mode === 'idle') drawIdle(t);
        else if (rec.y === 1) drawY1(t); else drawY2(t);
        drawPulses();
      } catch (e) { stats.err = e.message; }
      const ms = performance.now() - t0;
      stats.frames++; stats.ms = stats.ms * 0.9 + ms * 0.1; stats.worst = Math.max(stats.worst * 0.995, ms); stats.calls = calls;
      stats.fps = dt > 0 ? stats.fps * 0.9 + (1 / dt) * 0.1 : stats.fps;
      /* 太慢就自己降一級(高 → 中 → 低):只降畫布解析度與粒子,不重新下載 */
      /* 3.93.3:開演前 0.6 秒不算(第一格解碼);量到持續太慢先記著,等下一個鏡頭交接(穿越、拆封、核心、爆發、揭曉)才換 */
      if (!paused && dt > 0.045 && mode === 'play' && t > 0.6) slow += dt; else slow = Math.max(0, slow - dt * 0.5);
      if (slow > 1.2 && gfx !== 'low' && !o.noAuto && !wantQ) { wantQ = gfx === 'high' ? 'mid' : 'low'; slow = 0; stats.slowMs = Math.round(stats.ms); }
      if (wantQ && (mode !== 'play' || CUTS.some(x => prevT < x && t >= x))) {
        stats.downgraded = gfx; stats.to = wantQ; setQuality(wantQ);
        if (wantQ === 'low') { stats.tier = 'lite'; noteSlow('每格約 ' + (stats.slowMs || Math.round(stats.ms)) + ' 毫秒'); }
        wantQ = null;
      }
      prevT = t;
    }
    function step(dt, silent) {
      if (mode === 'play') {
        t += dt;
        ev.forEach(x => {
          if (x.done || t + (x.audio ? LA * speed : 0) < x.time) return;
          x.done = true; if (silent) return;
          lead = x.audio ? Math.max(0, (x.time - t) / speed) : 0;                  // 音效照分鏡的秒數排進聲音時鐘
          if (x.audio) stats.alag = Math.max(stats.alag || 0, t - x.time);          // 晚於分鏡才排到(> 0 才算晚)
          else stats.lag = Math.max(stats.lag || 0, t - x.time);                    // 畫面事件比分鏡晚多少(約一格)
          try { x.fn(); } catch (e) { } lead = 0;
        });   // 快轉(驗收台跳段)時不放聲音
        if (t >= END) toIdle();
      } else { t += dt; idleT += dt; }
    }
    function toIdle() {
      if (mode === 'idle') return;
      mode = 'idle';
      if (!landed) {
        landed = true;
        if (rec.y === 1 && Ys.reveal) sfx(Ys.reveal);
        if (rec.y === 1 && Ys.land) sfx(Ys.land, 0.4);
        stem('energy', 0.35, 1.5); stem('reveal', 0.8, 1.5);
        if (o.onLand) { try { o.onLand(); } catch (e) { } }
      }
    }
    let first = true;
    function loop(now) {
      if (disposed) return;
      const dt = first ? 0 : Math.min(0.1, (now - last) / 1000); last = now; first = false;   // 第一格常常很慢(圖剛上傳),不算進時間   // 慢的裝置跳格、不放慢(音效照演出的時間點,配樂照真實時間)
      if (!paused) step(dt * speed);
      drawFrame(dt);
      raf = requestAnimationFrame(loop);
    }
    if (still) { mode = 'idle'; drawFrame(0); setTimeout(() => { if (!disposed && o.onLand) { landed = true; o.onLand(); } }, 60); }
    else { step(0); raf = requestAnimationFrame(loop); }   // 0 秒的事件(配樂、開場音效)現在就排好,不等第一格

    function setQuality(g) { if (!Q[g]) return; gfx = g; q = Q[g]; W = 0; }   // 下一格畫之前才換畫布大小(換大小會清空畫布,當場換會閃一格黑)
    function dispose() {
      if (disposed) return;
      disposed = true; cancelAnimationFrame(raf); stopAudio(0.5); cv.remove();
    }
    return {
      get t() { return t; }, get duration() { return DUR; }, get mode() { return mode; }, get gfx() { return gfx; },
      marks: { enter: 0, dive: Y.trav[0], gather: Y.core, rank: Y.charge[0], burst: Y.burst, end: Y.reveal },
      year: rec.y, month: m, film: true,
      /* 跳過:單次音效停掉、三軌只留 base,直接待機(結果照舊,不會再抽) */
      skip() {
        if (mode === 'play') {
          shots.splice(0).forEach(s => { try { s.stop(); } catch (e) { } });
          stem('energy', 0, 0.4); stem('reveal', 0.5, 0.6);
          t = Math.max(t, Y.burst + 2.5); toIdle();
        }
      },
      idle() { toIdle(); },
      pulse(tier) {
        if (disposed || still) return;
        const i = typeof CARD_TIER_ORDER !== 'undefined' ? CARD_TIER_ORDER.indexOf(tier) : 2;
        const col = (o.allCols || [])[i] || col2, big = i >= 3;
        let fx = null;
        if (big) fx = rec.y === 2 ? FX.rare : (Y1c.hi && FX[Y1c.hi]) || null;
        pulses.push({ t0: t, col, big, fx });
        if (big) {
          if (rec.y === 2) sfx(i >= 4 ? 'reveal-ur' : 'reveal-ssr');
          else if (Ys.ssr) sfx(i >= 4 ? Ys.ur : Ys.ssr);
        }
      },
      /* 覺醒(第二型態)才響 form */
      form() { if (!disposed) sfx(rec.y === 2 ? 'form' : Ys.form); },
      setSpeed(x) { speed = x; },
      pause(p) { paused = !!p; },
      seek(x) { while (t < x - 1e-6 && mode === 'play') step(Math.min(0.033, x - t), true); drawFrame(0); },
      stats, setQuality, dispose
    };
  }

  /* 抽卡頁用(同步,拿不到就回空字串):場景、卡包上下兩段、標題、背景循環影片 */
  const LOOKQ = new Set(); let IDX_FAIL = 0, HOOKED = null;
  function look(id) {
    if (!enabled()) return null;
    /* 3.93.3 開關打開後沒有別的地方會去讀索引(只有驗收台和測試會先讀),正式頁面一直停在舊場景:
       這裡第一次就去讀,讀到了重畫抽卡頁;讀不到 30 秒後下一次重畫再試 */
    if (!INDEX) {
      const P = loadIndex();                       // 抽卡頁可能已經先叫過(卡冊還在讀的時候);每一個讀取只掛一次重畫
      if (HOOKED !== P) (HOOKED = P).then(j => {
        if (!j) { IDX_FAIL = Date.now(); setTimeout(() => { if (!INDEX) INDEX_P = null; }, 30000); }
        if (typeof CardGame !== 'undefined' && CardGame.redraw) CardGame.redraw();   // 讀到 → 星藏場景;讀不到 → 退回舊場景
      });
      return IDX_FAIL && Date.now() - IDX_FAIL < 30000 ? null : { pending: true, scene: '', top: '', body: '', title: '', loop: '', name: '' };
    }
    if (!inIndex(id)) return null;
    const row = INDEX.find(x => x.id === id), man = MANR[id];
    if (!man && !LOOKQ.has(id)) { LOOKQ.add(id); manifest(id).then(j => { if (j && typeof CardGame !== 'undefined' && CardGame.redraw) CardGame.redraw(); }); }
    const u = p => (p ? url(p) : '');
    const mineNow = CUR && CUR.id === id;
    /* 場景:新場景讀不到(當月素材失敗)就不給,抽卡頁退回原本的主題場景(三個樣板月份的舊圖)。
       低畫質:等縮好的小圖;iPad、筆電照原圖(4096)。 */
    const failed = mineNow && (CUR.err || (CUR.miss || []).includes('scene'));
    const g = typeof CardGame !== 'undefined' && CardGame.filmGfx ? CardGame.filmGfx() : 'mid', low = g === 'low';
    const sm = smallOk(g) && row.small ? row.small : row.scene;          // 平板小場景;演出載過就用真的讀到的那一張
    const got = mineNow && CUR.src && CUR.src.scene;
    /* 簡化版:有小場景就直接用;沒有就等演出縮好的那張(不下載 4096 原圖),等的時候是星藏等待畫面,不是舊場景 */
    const waitLow = !failed && low && !(mineNow && CUR.sceneUrl) && !got && !row.small;
    const scene = failed || waitLow ? '' : mineNow && CUR.sceneUrl ? CUR.sceneUrl : u(got || sm);
    const pk = k => man && man.pack && man.pack[k] ? (mineNow && CUR.src && CUR.src['pack-' + k]) || pick(man, man.pack[k], g) : '';
    /* 印好的整包:抽卡頁和演出讀同一張;演出那邊讀失敗過就退回分開的兩段 */
    const noPrint = mineNow && (CUR.miss || []).includes('pack-print');
    return { scene, waitScene: waitLow, print: noPrint ? '' : u(pk('print')), sheen: noPrint || !man || !man.pack ? '' : u(man.pack.sheen), top: u(pk('top')), body: u(pk('body')),
      title: u(man && man.title), loop: u(man && man.loop), name: row.name };
  }
  function indexReady(cb) { loadIndex().then(cb); }

  return { look, indexReady, Q, YEAR, Y1, Y1SFX, Y2, warm, ready, has, enabled, play, release, loadIndex, tier, get last() { return LAST; }, get cur() { return CUR; }, _url: url, _tierKey: TIER_KEY };
})();
