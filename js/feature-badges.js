/* ============================================
   學園徽章(成就頁的「學園」那一類 + 房間的徽章牆)
   ────────────────────────────────────────────
   遊戲大廳的成就(ARC_ACHIEVEMENTS,3.42.0 起 57 個)在 js/arcade/,這裡是**跟上課有關**的那一類。
   獎勵只有徽章:不送積分、不送星塵 —— 積分是老師在管的,
   成就不該繞過老師替孩子加分。

   ── 誰來算 ──
   · 跟班級資料有關的(加分、出席、作業、測驗……)由**老師端**算:
     每次存檔前跑一次 Badges.sync(),結果記在 student.badges,
     再跟著 mine/{學號} 送到學生那邊(Roster.privateEntry)。
     學生自己改不了 mine,所以這些徽章改不出來。
   · 只跟自己房間有關的(擺家具、換風格、摸守護獸、早起)由**學生端**算,
     記在 rooms/{uid}(本來就只有本人寫得了)。

   ── 為什麼要在當下記,不能事後重算 ──
   主文件每人只留最近 50 筆加分紀錄(HistoryArchive),
   舊的出席與測驗也可能被老師封存掉。所以「累計 20 次」這種成就
   不能每次從紀錄重數 —— 數字要在看到的那一刻累加起來,
   拿到的徽章也要永久記住(不會因為紀錄被封存就消失)。

   加分紀錄用「處理到哪個時間」當書籤(state.badgeLog.t):
   每次只看比書籤新的那幾筆,所以第一次上線時會把現有紀錄全部補算一次。

   ── 新增一個徽章 ──
   在 SCHOOL_BADGES 最後加一筆。key 是下面 facts 的哪一個數字、
   need 是門檻。id 一經使用就不能改(拿到的人是用 id 記的)。
============================================ */

/* 3.44.0 起五級,名字和外框都在 js/feature-tier-frames.js(TIER_NAMES / TierFrame) */
const BADGE_TIER = TIER_NAMES;

/* 已經放進 assets/badges/ 的徽章圖(badge-<id>.png)。prompt 在 docs/美術提示詞/學園/學園徽章.md。
   沒列在這裡的照樣用 emoji —— 圖可以分批交,收到一張就把 id 加進來。 */
const BADGE_ART = [
  'att20', 'blk1', 'blk10', 'day10', 'early', 'exp300', 'exp600', 'first', 'full1', 'full5',
  'fullm1', 'fullm3', 'furn5', 'grown', 'guardian', 'hand20', 'hatch', 'help10', 'help30', 'hw1',
  'hw20', 'hwrun10', 'kinds5', 'named', 'pat50', 'quiz1', 'save100', 'shop1', 'skill1', 'streak20',
  'streak5', 'style', 'team1', 'team5', 'war1', 'war5'
];

const BADGE_GROUPS = [
  { id: 'pet',    name: '守護獸成長' },
  { id: 'class',  name: '課堂表現' },
  { id: 'att',    name: '出席' },
  { id: 'hw',     name: '作業' },
  { id: 'quiz',   name: '測驗' },
  { id: 'play',   name: '蜂巢戰紀與積木冒險' },
  { id: 'room',   name: '兌換與房間' },
  { id: 'team',   name: '班級合作' },
  { id: 'secret', name: '隱藏徽章' }
];

/* by:'t' 老師端算(班級資料)、's' 學生端算(自己的房間) */
const SCHOOL_BADGES = [
  { id: 'hatch',    g: 'pet',   tier: 1, icon: '🐣', name: '破殼而出',   text: '守護獸進化到幼獸',            key: 'stage', need: 1, by: 't' },
  { id: 'grown',    g: 'pet',   tier: 2, icon: '🌿', name: '長大了',     text: '守護獸進化到成獸',            key: 'stage', need: 2, by: 't' },
  { id: 'guardian', g: 'pet',   tier: 3, icon: '🛡️', name: '守護神獸',   text: '守護獸進化到守護神獸',        key: 'stage', need: 3, by: 't' },
  { id: 'named',    g: 'pet',   tier: 1, icon: '🏷️', name: '取個好名字', text: '幫守護獸取名字',              key: 'named', need: 1, by: 't' },
  { id: 'exp300',   g: 'pet',   tier: 2, icon: '📈', name: '經驗老手',   text: '累積經驗 300',                key: 'exp',   need: 300, by: 't' },
  { id: 'exp600',   g: 'pet',   tier: 5, icon: '🌟', name: '傳說之獸',   text: '累積經驗 600',                key: 'exp',   need: 600, by: 't' },

  { id: 'first',    g: 'class', tier: 1, icon: '⭐', name: '第一顆星',   text: '第一次被加分',                key: 'pos',   need: 1, by: 't' },
  { id: 'hand20',   g: 'class', tier: 2, icon: '✋', name: '舉手達人',   text: '「舉手發言」累計 20 次',       key: 'hand',  need: 20, by: 't' },
  { id: 'help10',   g: 'class', tier: 3, icon: '🤝', name: '熱心助人',   text: '「主動幫助同學」累計 10 次',   key: 'help',  need: 10, by: 't' },
  { id: 'kinds5',   g: 'class', tier: 2, icon: '🎨', name: '十項全能',   text: '拿過 5 種不同原因的加分',      key: 'kinds', need: 5, by: 't' },
  { id: 'day10',    g: 'class', tier: 2, icon: '☀️', name: '今天好棒',   text: '同一天拿到 10 分',            key: 'dmax',  need: 10, by: 't' },
  { id: 'streak5',  g: 'class', tier: 2, icon: '🔥', name: '天天有進步', text: '連續 5 個上課日都有被加分',    key: 'sb',    need: 5, by: 't' },
  { id: 'streak20', g: 'class', tier: 4, icon: '💫', name: '恆心之星',   text: '連續 20 個上課日都有被加分',   key: 'sb',    need: 20, by: 't' },

  { id: 'att20',    g: 'att',   tier: 2, icon: '📅', name: '準時報到',   text: '累計出席 20 天',              key: 'ad',    need: 20, by: 't' },
  { id: 'fullm1',   g: 'att',   tier: 3, icon: '🗓️', name: '全勤之月',   text: '一個月全勤(點名 8 天以上)',  key: 'fm',    need: 1, by: 't' },
  { id: 'fullm3',   g: 'att',   tier: 4, icon: '🏅', name: '全勤達人',   text: '三個月全勤',                  key: 'fm',    need: 3, by: 't' },

  { id: 'hw1',      g: 'hw',    tier: 1, icon: '📝', name: '交出第一份', text: '第一次交作業',                key: 'hw',    need: 1, by: 't' },
  { id: 'hw20',     g: 'hw',    tier: 2, icon: '📚', name: '作業小幫手', text: '累計交 20 份作業',            key: 'hw',    need: 20, by: 't' },
  { id: 'hwrun10',  g: 'hw',    tier: 4, icon: '🎯', name: '使命必達',   text: '連續 10 份作業都有交',        key: 'hrun',  need: 10, by: 't' },

  { id: 'quiz1',    g: 'quiz',  tier: 1, icon: '✏️', name: '初試身手',   text: '完成第一份測驗',              key: 'qz',    need: 1, by: 't' },
  { id: 'full1',    g: 'quiz',  tier: 3, icon: '💯', name: '滿分!',     text: '測驗拿一次滿分',              key: 'qf',    need: 1, by: 't' },
  { id: 'full5',    g: 'quiz',  tier: 4, icon: '🏆', name: '滿分收藏家', text: '累計 5 次滿分',               key: 'qf',    need: 5, by: 't' },

  { id: 'war1',     g: 'play',  tier: 3, icon: '🐝', name: '戰紀勇士',   text: '蜂巢戰紀週結算拿到名次',      key: 'war',   need: 1, by: 't' },
  { id: 'war5',     g: 'play',  tier: 5, icon: '👑', name: '戰紀名將',   text: '蜂巢戰紀週結算拿到名次 5 次', key: 'war',   need: 5, by: 't' },
  { id: 'blk1',     g: 'play',  tier: 1, icon: '🧩', name: '小小工程師', text: '完成第一個積木冒險任務',      key: 'blk',   need: 1, by: 't' },
  { id: 'blk10',    g: 'play',  tier: 2, icon: '🤖', name: '程式高手',   text: '完成 10 個積木冒險任務',      key: 'blk',   need: 10, by: 't' },

  { id: 'shop1',    g: 'room',  tier: 1, icon: '🛍️', name: '第一次兌換', text: '在商店兌換一次',              key: 'shop',  need: 1, by: 't' },
  { id: 'save100',  g: 'room',  tier: 2, icon: '🐷', name: '精打細算',   text: '存到 100 可用積分',           key: 'save',  need: 100, by: 't' },
  { id: 'skill1',   g: 'room',  tier: 1, icon: '🍎', name: '技能果實',   text: '第一次使用技能',              key: 'skill', need: 1, by: 't' },
  { id: 'furn5',    g: 'room',  tier: 1, icon: '🛋️', name: '小窩成形',   text: '房間擺 5 件家具',             key: 'furn',  need: 5, by: 's' },
  { id: 'style',    g: 'room',  tier: 1, icon: '🖌️', name: '室內設計師', text: '換過房間風格',                key: 'style', need: 1, by: 's' },

  { id: 'team1',    g: 'team',  tier: 1, icon: '🎉', name: '同心協力',   text: '班級任務完成一次',            key: 'team',  need: 1, by: 't' },
  { id: 'team5',    g: 'team',  tier: 2, icon: '🌈', name: '團隊之光',   text: '班級任務完成 5 次',           key: 'team',  need: 5, by: 't' },

  { id: 'pat50',    g: 'secret', tier: 1, icon: '🫶', name: '摸摸頭',    text: '在房間點守護獸 50 次',        key: 'taps',  need: 50, by: 's', hidden: true },
  { id: 'early',    g: 'secret', tier: 1, icon: '🐦', name: '早起的鳥',  text: '早上 7:30 前打開學生端',      key: 'early', need: 1, by: 's', hidden: true },
  /* 3.44.0 新增 */
  { id: 'help30',   g: 'class', tier: 4, icon: '🫂', name: '班上的小天使', text: '「主動幫助同學」累計 30 次', key: 'help', need: 30, by: 't' }
];

const Badges = {
  WALL_MAX: 6,

  byId(id) {
    if (id && id.indexOf('a:') === 0) {
      const a = (typeof ARC_ACHIEVEMENTS !== 'undefined') && ARC_ACHIEVEMENTS.find(x => x.id === id.slice(2));
      return a ? { id, tier: a.tier || 1, icon: a.icon, name: a.name, text: a.text, arcade: true } : null;
    }
    return SCHOOL_BADGES.find(b => b.id === id) || null;
  },

  /* 徽章圖的路徑;還沒有圖就是空字串(用 emoji) */
  art(b) {
    if (!b) return '';
    if (b.arcade) {
      const raw = b.id.slice(2);
      return (typeof ARC_ACH_ART !== 'undefined' && ARC_ACH_ART.includes(raw)) ? `${ART_BASE}arcade/ach-${raw}.png` : '';
    }
    return BADGE_ART.includes(b.id) ? `${ART_BASE}badges/badge-${b.id}.png` : '';
  },

  /* 圓形徽章裡面那一塊:有圖放圖,沒圖放 emoji */
  faceHtml(b, secret) {
    if (secret) return '<span>?</span>';
    const src = this.art(b);
    return src ? `<img src="${src}" alt="" loading="lazy">` : `<span>${b.icon}</span>`;
  },

  /* 本地日期 YYYY-MM-DD(跟點名用的日期同一種寫法) */
  day(ts) {
    const d = new Date(ts);
    const p = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  },

  /* 出席分是全班一起拿的,不算「被加分」的連續天數 */
  isAttendanceReason(r) {
    return typeof r === 'string' && (r.indexOf('出席分(') === 0 || r.indexOf('遲到出席分(') === 0);
  },

  blank() {
    return { got: {}, f: {}, c: { r: {} } };
  },

  of(s) {
    if (!s.badges || typeof s.badges !== 'object') s.badges = this.blank();
    const b = s.badges;
    if (!b.got) b.got = {};
    if (!b.f) b.f = {};
    if (!b.c) b.c = {};
    if (!b.c.r) b.c.r = {};
    return b;
  },

  /* ================= 老師端:每次存檔前跑一次 =================
     回傳這一次新拿到徽章的 [{ student, badge }],沒有就是空陣列。 */
  sync(st) {
    st = st || state;
    if (!st || !Array.isArray(st.students)) return [];
    if (!st.badgeLog || typeof st.badgeLog !== 'object') st.badgeLog = { t: 0, day: '', prev: '', at: '' };
    const L = st.badgeLog;
    const rules = new Set((st.rules || []).map(r => r.name));
    const fresh = [];

    /* ---- 1. 新的加分紀錄:照時間順序一筆一筆看 ---- */
    const entries = [];
    st.students.forEach(s => {
      const h = s.history || [];
      for (let i = h.length - 1; i >= 0; i--) {
        const e = h[i];
        if (!e || !(e.time > L.t)) break;      // 紀錄是照時間排的,看到舊的就停
        if (e.points > 0) entries.push({ s, e });
      }
    });
    entries.sort((a, b) => a.e.time - b.e.time);
    entries.forEach(({ s, e }) => {
      const b = this.of(s), f = b.f, c = b.c;
      const D = this.day(e.time), reason = e.reason || '';
      if (D !== L.day) {
        if (L.day && D > L.day) L.prev = L.day;
        if (!L.day || D > L.day) L.day = D;
      }
      f.pos = (f.pos || 0) + 1;
      if (rules.has(reason)) {
        c.r[reason] = (c.r[reason] || 0) + 1;
        if (reason.indexOf('舉手') >= 0) f.hand = (f.hand || 0) + 1;
        if (reason.indexOf('幫助') >= 0 || reason.indexOf('幫忙') >= 0) f.help = (f.help || 0) + 1;
        f.kinds = Object.keys(c.r).length;
      }
      if (reason.indexOf('積木冒險「') === 0) f.blk = (f.blk || 0) + 1;
      if (reason.indexOf('蜂巢戰紀週結算') === 0) f.war = (f.war || 0) + 1;
      // 同一天拿了幾分
      if (c.dd === D) c.dp = (c.dp || 0) + e.points; else { c.dd = D; c.dp = e.points; }
      f.dmax = Math.max(f.dmax || 0, c.dp);
      // 連續上課日:上一個「有人被加分的日子」他也有被加,就接下去
      if (!this.isAttendanceReason(reason) && c.ld !== D) {
        c.sk = (c.ld && c.ld === L.prev) ? (c.sk || 0) + 1 : 1;
        c.ld = D;
        f.sb = Math.max(f.sb || 0, c.sk);
      }
      L.t = Math.max(L.t, e.time);
    });

    /* ---- 2. 出席:只算今天以前的(今天的可能還在改) ---- */
    const today = this.day(Date.now());
    const dates = Object.keys(st.attendance || {}).filter(d => d > (L.at || '') && d < today).sort();
    dates.forEach(d => {
      const rec = st.attendance[d] || {};
      const m = d.slice(0, 7);
      st.students.forEach(s => {
        const v = rec[s.id];
        if (!v) return;
        const b = this.of(s), f = b.f, c = b.c;
        if (c.mo !== m) {
          if (c.mo && (c.mn || 0) >= 8 && !c.mab) f.fm = (f.fm || 0) + 1;
          c.mo = m; c.mn = 0; c.mab = 0;
        }
        c.mn++;
        if (v === 'absent') c.mab = 1;
        else f.ad = (f.ad || 0) + 1;
      });
      L.at = d;
    });

    /* ---- 3. 其餘的直接看現在的資料 ---- */
    const hws = (st.homework || []).slice().sort((a, b) => String(a.id).localeCompare(String(b.id)));
    const shopBy = {};
    (st.shopHistory || []).forEach(r => { if (r && r.studentId) shopBy[r.studentId] = (shopBy[r.studentId] || 0) + 1; });
    const skillBy = {};
    const uses = (typeof SkillAdmin !== 'undefined' && Array.isArray(SkillAdmin.uses)) ? SkillAdmin.uses : [];
    uses.forEach(u => { if (u && u.studentId) skillBy[u.studentId] = 1; });
    const team = (st.classTasks || []).filter(t => t && t.completed).length;

    st.students.forEach(s => {
      const b = this.of(s), f = b.f, c = b.c;
      if (s.pet && typeof PetEngine !== 'undefined') f.stage = Math.max(f.stage || 0, PetEngine.getStage(s.totalPoints || 0));
      f.exp = Math.max(f.exp || 0, s.totalPoints || 0);
      if (s.petName) f.named = 1;
      f.save = Math.max(f.save || 0, s.currentPoints || 0);
      f.shop = Math.max(f.shop || 0, shopBy[s.id] || 0);
      if (skillBy[s.id]) f.skill = 1;
      f.team = Math.max(f.team || 0, team);

      // 作業:交過的記下來(之後作業被刪也還算數);連續有交取最長的一段
      if (!c.hs) c.hs = {};
      let run = 0;
      hws.forEach(hw => {
        const sub = (hw.submissions || {})[s.id];
        const stt = sub && sub.status;
        if (stt === 'submitted' || stt === 'late') { c.hs[hw.id] = 1; run++; f.hrun = Math.max(f.hrun || 0, run); }
        else if (stt === 'missing') run = 0;
      });
      f.hw = Object.keys(c.hs).length;

      // 測驗:作答過的記下來,滿分的標 1
      if (!c.qz) c.qz = {};
      Object.entries(s.quizResults || {}).forEach(([qid, r]) => {
        if (!r) return;
        const full = r.total > 0 && r.score >= r.total ? 1 : 0;
        c.qz[qid] = Math.max(c.qz[qid] || 0, full);
      });
      f.qz = Object.keys(c.qz).length;
      f.qf = Object.values(c.qz).reduce((t, v) => t + v, 0);

      const now = Date.now();
      SCHOOL_BADGES.forEach(def => {
        if (def.by !== 't' || b.got[def.id]) return;
        if ((f[def.key] || 0) >= def.need) {
          b.got[def.id] = now;
          fresh.push({ student: s, badge: def });
        }
      });
    });
    return fresh;
  },

  /* ================= 學生端 ================= */

  /* 房間那一類的數字 → 拿到哪些。回傳新拿到的 id */
  syncLocal(got, facts) {
    const out = [];
    SCHOOL_BADGES.forEach(def => {
      if (def.by !== 's' || got[def.id]) return;
      if ((facts[def.key] || 0) >= def.need) { got[def.id] = Date.now(); out.push(def.id); }
    });
    return out;
  },

  /* 一位學生全部拿到的:{ id: 時間 }(學園 + 房間 + 遊戲大廳的成就加 a: 前綴) */
  allGot(teacherBadges, localGot, arcadeIds) {
    const out = Object.assign({}, (teacherBadges && teacherBadges.got) || {}, localGot || {});
    (arcadeIds || []).forEach(id => { out['a:' + id] = out['a:' + id] || 1; });
    return out;
  },

  /* 徽章牆上真的要畫的那幾個:只留拿到的、去掉重複、最多 WALL_MAX 個 */
  cleanWall(wall, got) {
    const seen = new Set();
    return (Array.isArray(wall) ? wall : []).filter(id => {
      if (typeof id !== 'string' || seen.has(id) || !got[id] || !this.byId(id)) return false;
      seen.add(id);
      return true;
    }).slice(0, this.WALL_MAX);
  }
};

/* ============================================
   老師端 · 徽章總覽(數據成果 → 徽章)
   ────────────────────────────────────────────
   兩種看法:
     · 依徽章:每一個徽章幾個人拿到,點開看是誰
     · 依學生:每個人拿到幾個、最近拿到什麼
   學園那一類的大部分在班級資料裡(老師端自己算的);
   房間那一類與遊戲大廳的成就在學生自己的文件(rooms / arcade),
   打開這一頁才去讀一次,一分鐘內不重讀。
============================================ */
let _badgeView = 'badge';       // 'badge' | 'student'
const _badgeExtra = { at: 0, classId: '', rooms: {}, arcade: {}, loading: false, failed: false };

function setTeacherBadgeView(v) {
  _badgeView = v;
  renderTeacherBadges();
}

async function loadTeacherBadgeExtra() {
  if (typeof isCloudMode !== 'function' || !isCloudMode() || _badgeExtra.loading) return;
  if (_badgeExtra.classId === state.classId && Date.now() - _badgeExtra.at < 60000) return;
  _badgeExtra.loading = true;
  try {
    const [rooms, arcade] = await Promise.all([
      Cloud.listRooms(state.classId).catch(() => []),
      (state.arcade && state.arcade.enabled) ? Cloud.listArcade(state.classId).catch(() => []) : []
    ]);
    _badgeExtra.rooms = {};
    _badgeExtra.arcade = {};
    rooms.forEach(r => { if (r && r.studentId) _badgeExtra.rooms[r.studentId] = r; });
    arcade.forEach(r => { if (r && r.studentId) _badgeExtra.arcade[r.studentId] = r; });
    _badgeExtra.classId = state.classId;
    _badgeExtra.at = Date.now();
    _badgeExtra.failed = false;
  } catch (e) {
    _badgeExtra.failed = true;
  }
  _badgeExtra.loading = false;
  const v = document.getElementById('badgesSubView');
  if (v && v.classList.contains('active')) renderTeacherBadges(true);
}

/* 一位學生全部拿到的(學園 + 房間 + 遊戲大廳) */
function teacherBadgesOf(s) {
  const same = _badgeExtra.classId === state.classId;
  const room = same ? _badgeExtra.rooms[s.id] : null;
  const arc = same ? _badgeExtra.arcade[s.id] : null;
  return Badges.allGot(s.badges, room && room.badgeGot, arc && arc.achievements);
}

function renderTeacherBadges(fromLoad) {
  const el = document.getElementById('teacherBadgesBody');
  if (!el) return;
  if (!fromLoad) loadTeacherBadgeExtra();
  const students = (state.students || []).slice()
    .sort((a, b) => (Number(a.seatNumber) || 999) - (Number(b.seatNumber) || 999));
  if (!students.length) {
    el.innerHTML = '<div class="empty-state"><div class="empty-state-icon">🏅</div><div>還沒有學生</div></div>';
    return;
  }
  const N = students.length;
  const gotBy = {};
  students.forEach(s => { gotBy[s.id] = teacherBadgesOf(s); });
  const arcadeOn = !!(state.arcade && state.arcade.enabled) && typeof ARC_ACHIEVEMENTS !== 'undefined';
  const defs = SCHOOL_BADGES.concat(arcadeOn
    ? ARC_ACHIEVEMENTS.map(a => Badges.byId('a:' + a.id)).filter(Boolean) : []);
  const total = students.reduce((t, s) => t + defs.filter(d => gotBy[s.id][d.id]).length, 0);
  const who = s => escapeHtml((s.seatNumber ? s.seatNumber + ' ' : '') + s.name);

  const note = _badgeExtra.loading ? '正在讀取房間與遊戲大廳的徽章…'
    : _badgeExtra.failed ? '房間與遊戲大廳的徽章暫時讀不到,下面只算班級資料裡的。'
    : '房間那一類(家具、風格、隱藏徽章)要學生打開過新版學生端才看得到。';

  const head = `
    <div class="rank-toolbar">
      <div class="pet-series-tabs ach-cat-tabs tb-switch" role="tablist" aria-label="徽章總覽的看法">
        <button class="pet-series-tab ${_badgeView === 'badge' ? 'active' : ''}" role="tab"
                aria-selected="${_badgeView === 'badge'}" onclick="setTeacherBadgeView('badge')">依徽章</button>
        <button class="pet-series-tab ${_badgeView === 'student' ? 'active' : ''}" role="tab"
                aria-selected="${_badgeView === 'student'}" onclick="setTeacherBadgeView('student')">依學生</button>
      </div>
      <span class="tb-sum">全班共 <b>${total}</b> 個 · 平均每人 <b>${(total / N).toFixed(1)}</b> 個</span>
    </div>
    <p class="tb-note">${note}</p>`;

  let body;
  if (_badgeView === 'student') {
    const rows = students.map(s => {
      const g = gotBy[s.id];
      const school = SCHOOL_BADGES.filter(d => g[d.id]);
      const arc = arcadeOn ? defs.filter(d => d.arcade && g[d.id]) : [];
      const last = school.filter(d => typeof g[d.id] === 'number' && g[d.id] > 1)
        .sort((a, b) => g[b.id] - g[a.id])[0];
      return `<tr>
        <td>${escapeHtml(s.seatNumber || '')}</td>
        <td>${escapeHtml(s.name)}</td>
        <td class="rank-score">${school.length}<span class="rank-avg">/ ${SCHOOL_BADGES.length}</span></td>
        ${arcadeOn ? `<td class="rank-score">${arc.length}</td>` : ''}
        <td class="tb-icons">${school.map(d =>
          TierFrame.html(d.tier, Badges.faceHtml(d), { id: d.id, tag: 'span', cls: 'tb-icon', flat: true, attrs: `title="${escapeHtml(d.name)}"` })).join('') || '<span class="tb-none">還沒有</span>'}</td>
        <td class="tb-last">${last ? `${last.icon} ${escapeHtml(last.name)}<small>${
          new Date(g[last.id]).toLocaleDateString('zh-TW')}</small>` : ''}</td>
      </tr>`;
    }).join('');
    body = `
      <div class="panel-card tb-scroll">
        <table class="rank-table tb-table">
          <thead><tr><th>座號</th><th>姓名</th><th>學園</th>${arcadeOn ? '<th>遊戲大廳</th>' : ''}
            <th>拿到的學園徽章</th><th>最近拿到</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>`;
  } else {
    const card = d => {
      const have = students.filter(s => gotBy[s.id][d.id]);
      const pct = Math.round(have.length / N * 100);
      return `
        <details class="ach-card tb-card ${have.length ? 'is-got' : ''}">
          <summary>
            ${TierFrame.html(d.tier, Badges.faceHtml(d), { id: d.id })}
            <div class="ach-body">
              <b>${escapeHtml(d.name)}${d.hidden ? '(隱藏徽章)' : ''}</b>
              <span class="ach-how">${escapeHtml(d.text)}</span>
              <div class="ach-prog" role="progressbar" aria-valuemin="0" aria-valuemax="${N}" aria-valuenow="${have.length}">
                <i style="width:${pct}%"></i></div>
              <small class="ach-prog-num">${have.length} / ${N} 人</small>
            </div>
          </summary>
          <div class="tb-who">${have.length ? have.map(who).join('、') : '還沒有人拿到'}</div>
        </details>`;
    };
    const groups = BADGE_GROUPS.map(g => ({ name: g.name, list: SCHOOL_BADGES.filter(d => d.g === g.id) }));
    if (arcadeOn) groups.push({ name: '遊戲大廳', list: defs.filter(d => d.arcade) });
    body = groups.filter(g => g.list.length).map(g => `
      <section class="tb-group">
        <div class="panel-title">${escapeHtml(g.name)}</div>
        <div class="ach-grid">${g.list.map(card).join('')}</div>
      </section>`).join('');
  }
  el.innerHTML = head + body;
}
