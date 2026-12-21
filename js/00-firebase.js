/* ============================================
   Firebase 設定與初始化
   ────────────────────────────────────────────
   使用 compat 版 SDK,因為本專案沒有 build 步驟,
   compat 版會掛上全域的 firebase.*,可直接用 <script> 引入。

   如果你要換成自己的 Firebase 專案,只需要改下面這一段。
   這段設定可以公開,安全性是由 firestore.rules 控管。
============================================ */

const FIREBASE_CONFIG = {
  apiKey: "AIzaSyBXyQ4OwD2f_dxDmb6X32i4CQw_Dc_q3k4",
  authDomain: "classroom-management-sys-26f97.firebaseapp.com",
  projectId: "classroom-management-sys-26f97",
  storageBucket: "classroom-management-sys-26f97.firebasestorage.app",
  messagingSenderId: "584347256149",
  appId: "1:584347256149:web:1439f46ff4dd7e908cdbdc"
};

/* 雲端模組 - 所有 Firebase 操作的單一入口 */
const Cloud = {
  ready: false,
  db: null,
  auth: null,

  /* 初始化。SDK 沒載入成功時回傳 false,系統會退回單機模式 */
  init() {
    if (typeof firebase === 'undefined') {
      console.warn('[Cloud] Firebase SDK 未載入,退回單機模式');
      return false;
    }
    try {
      /* 一個班一個 Firebase 專案時,用網址上那一班的設定
         (見 js/00a-projects.js)。沒設定多專案就是原本這一份。 */
      const cfg = (typeof Projects !== 'undefined' && Projects.config())
        || FIREBASE_CONFIG;
      firebase.initializeApp(cfg);
      this.auth = firebase.auth();
      this.db = firebase.firestore();
      // 離線快取:網路斷線時仍可讀取先前資料
      this.db.enablePersistence({ synchronizeTabs: true }).catch(err => {
        console.warn('[Cloud] 離線快取無法啟用:', err.code);
      });
      this.ready = true;
      return true;
    } catch (e) {
      console.error('[Cloud] 初始化失敗:', e);
      return false;
    }
  },

  /* ---------- 身份驗證 ---------- */

  signInWithGoogle() {
    const provider = new firebase.auth.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    return this.auth.signInWithPopup(provider);
  },

  signOut() {
    return this.auth.signOut();
  },

  onAuthChanged(callback) {
    return this.auth.onAuthStateChanged(callback);
  },

  get uid() {
    return this.auth && this.auth.currentUser ? this.auth.currentUser.uid : null;
  },

  /* ---------- 使用者檔案 ---------- */

  /* 取得使用者資料;第一次登入會自動建立。role 預設為 student,
     老師身份由「建立班級」這個動作升級,或由既有班級的 teacherUid 認定 */
  async getOrCreateUser(user) {
    const ref = this.db.collection('users').doc(user.uid);
    const snap = await ref.get();
    if (snap.exists) {
      // 每次登入更新顯示名稱,老師改暱稱時才不會卡在舊的
      await ref.update({
        displayName: user.displayName || '',
        photoURL: user.photoURL || '',
        lastLogin: Date.now()
      });
      return { uid: user.uid, ...snap.data() };
    }
    const profile = {
      email: (user.email || '').toLowerCase(),
      displayName: user.displayName || '',
      photoURL: user.photoURL || '',
      role: 'student',
      createdAt: Date.now(),
      lastLogin: Date.now()
    };
    await ref.set(profile);
    return { uid: user.uid, ...profile };
  },

  /* ---------- 班級 ---------- */

  /* 列出這位老師的所有班級(不含 blob,只取清單需要的欄位) */
  async listTeacherClasses(uid) {
    const snap = await this.db.collection('classes')
      .where('teacherUid', '==', uid)
      .get();
    return snap.docs
      .map(d => ({
        id: d.id,
        className: d.data().className,
        teacherName: d.data().teacherName,
        joinCode: d.data().joinCode,
        studentCount: (d.data().blob && d.data().blob.students || []).length,
        updatedAt: d.data().updatedAt || 0
      }))
      .sort((a, b) => a.className.localeCompare(b.className, 'zh-Hant'));
  },

  async createClass(uid, className, teacherName, blob) {
    const joinCode = this.generateJoinCode();
    const ref = await this.db.collection('classes').add({
      teacherUid: uid,
      className,
      teacherName,
      joinCode,
      blob,
      createdAt: Date.now(),
      updatedAt: Date.now()
    });
    return { id: ref.id, joinCode };
  },

  async loadClass(classId) {
    const snap = await this.db.collection('classes').doc(classId).get();
    if (!snap.exists) return null;
    return { id: snap.id, ...snap.data() };
  },

  /* 只有老師寫這份文件,所以直接覆寫即可,不需要 transaction。
     學生的作答寫在 submissions 子集合,不會和這裡衝突。 */
  async saveClassBlob(classId, blob, meta) {
    const payload = { blob, updatedAt: Date.now() };
    if (meta && meta.className) payload.className = meta.className;
    if (meta && meta.teacherName) payload.teacherName = meta.teacherName;
    await this.db.collection('classes').doc(classId).update(payload);
  },

  /* ---------- 每日備份 ----------
     班級資料是一份文件、存檔是整份覆蓋,所以只要有一次寫壞就沒了。
     每天第一次開班時留一份當天的快照 —— 刻意「只在不存在時才寫」:
     如果今天已經弄壞了又重開班,不能讓壞掉的狀態蓋掉今天的備份。 */
  async saveDailyBackup(classId, blob) {
    const day = new Date();
    const id = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;
    const ref = this.db.collection('classes').doc(classId).collection('backups').doc(id);

    const snap = await ref.get();
    if (snap.exists) return false;

    await ref.set({
      blob,
      at: Date.now(),
      studentCount: (blob && blob.students || []).length
    });
    return true;
  },

  /* 指定 id 的備份。還原前先存一份現況用的,id 不能和每日快照撞在一起。 */
  async saveBackup(classId, backupId, blob) {
    await this.db.collection('classes').doc(classId)
      .collection('backups').doc(backupId)
      .set({ blob, at: Date.now(), studentCount: (blob && blob.students || []).length });
  },

  async listBackups(classId, limit = 20) {
    const snap = await this.db.collection('classes').doc(classId)
      .collection('backups').orderBy('at', 'desc').limit(limit).get();
    return snap.docs.map(d => ({ id: d.id, at: d.data().at, studentCount: d.data().studentCount || 0 }));
  },

  async loadBackup(classId, backupId) {
    const snap = await this.db.collection('classes').doc(classId)
      .collection('backups').doc(backupId).get();
    return snap.exists ? snap.data().blob : null;
  },

  /* 只留最近幾份,免得一學年累積出幾百份 */
  async pruneBackups(classId, keep = 30) {
    const snap = await this.db.collection('classes').doc(classId)
      .collection('backups').orderBy('at', 'desc').get();
    const old = snap.docs.slice(keep);
    if (old.length === 0) return 0;
    const batch = this.db.batch();
    old.forEach(d => batch.delete(d.ref));
    await batch.commit();
    return old.length;
  },

  /* 刪除班級。必須連同名冊索引一起清掉,否則學生登入時
     還會看到已經不存在的班級。 */
  async deleteClass(classId) {
    const doc = await this.loadClass(classId);
    const students = (doc && doc.blob && doc.blob.students) || [];
    /* 子集合要先刪:Firestore 刪掉一份文件**不會**連帶刪掉它底下的子集合,
       只刪主文件的話,學生的私有資料、作答、房間、封存的扣分原因都會留在資料庫裡。
       而且一定要在主文件還在的時候刪 —— 安全規則是靠主文件的 teacherUid
       認出「這是導師」,主文件先沒了就再也刪不掉。
       中途失敗會直接丟出錯誤、主文件留著,老師再按一次就能接著刪。 */
    await this.deleteClassSubcollections(classId);
    await this.removeFromRosterIndex(classId, students.map(s => s.email));
    await this.db.collection('classes').doc(classId).delete();
  },

  /* 班級底下所有的子集合。新增子集合時(firestore.rules 多一個 match)
     要加進來,不然刪除班級時會留下那一份。tests/00-static.mjs 會比對。 */
  CLASS_SUBCOLLECTIONS: [
    'mine', 'public', 'history', 'archives', 'backups',
    'quizzes', 'qanswers', 'submissions', 'homework', 'hwsubs',
    'petChoices', 'rooms', 'arcade', 'arcadeBoard', 'arcadeStats', 'blockWork', 'purchases',
    'territory', 'tqbank', 'tattempts', 'tfails', 'tevents',
    'skills', 'skilluses'
  ],

  async deleteClassSubcollections(classId) {
    const cls = this.db.collection('classes').doc(classId);
    let total = 0;
    for (const name of this.CLASS_SUBCOLLECTIONS) {
      // 一次 400 份,刪到空為止(蜂巢戰紀的作答紀錄可能有好幾千份)
      for (;;) {
        const snap = await cls.collection(name).limit(400).get();
        if (snap.empty) break;
        const batch = this.db.batch();
        snap.docs.forEach(d => batch.delete(d.ref));
        await batch.commit();
        total += snap.size;
        if (snap.size < 400) break;
      }
    }
    return total;
  },

  /* 一批文件參照,400 份一批刪掉。刪除一位學生的資料時用。 */
  async deleteRefs(refs) {
    const list = Array.from(refs || []);
    for (let i = 0; i < list.length; i += 400) {
      const batch = this.db.batch();
      list.slice(i, i + 400).forEach(r => batch.delete(r));
      await batch.commit();
    }
    return list.length;
  },

  /* 把某個班級從這些 email 的索引中移除 */
  async removeFromRosterIndex(classId, emails) {
    const list = (emails || []).filter(Boolean);
    if (list.length === 0) return;

    const del = firebase.firestore.FieldValue.delete();
    // 一次批次上限 500 筆,班級規模不會超過,但還是切一下比較保險
    for (let i = 0; i < list.length; i += 400) {
      const batch = this.db.batch();
      list.slice(i, i + 400).forEach(email => {
        const ref = this.db.collection('rosterIndex').doc(this.emailKey(email));
        // update 才支援用點號指定巢狀欄位;文件不存在時會拋錯,所以個別容錯
        batch.update(ref, { [`classes.${classId}`]: del, byClass: classId });   // byClass:見 firestore.rules 名冊索引
      });
      await batch.commit().catch(e => {
        console.warn('[Cloud] 清理名冊索引時有部分失敗:', e.message);
      });
    }
  },

  /* 六碼班級代碼,排除容易看錯的 0/O/1/I */
  generateJoinCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    return code;
  },

  /* ---------- 學生名冊索引 ----------
     學生用 Google 登入後,靠 email 找到自己屬於哪些班級。
     老師匯入名單時會同步寫入這份索引。 */

  emailKey(email) {
    return (email || '').trim().toLowerCase();
  },

  /* 老師端:把整班的 email 索引寫進去。
     同時比對上次同步的名單,把已經不在這個班的學生索引清掉 ——
     重新匯入名單換掉整批學生時,舊學生才不會還看得到這個班。 */
  async syncRosterIndex(classId, className, students) {
    const withEmail = students.filter(s => s.email);
    const currentEmails = withEmail.map(s => this.emailKey(s.email));

    const classRef = this.db.collection('classes').doc(classId);
    const snap = await classRef.get();
    const previousEmails = (snap.exists && snap.data().rosterEmails) || [];
    const removed = previousEmails.filter(e => !currentEmails.includes(e));
    if (removed.length > 0) {
      await this.removeFromRosterIndex(classId, removed);
    }

    if (withEmail.length === 0) {
      await classRef.update({ rosterEmails: [] });
      return 0;
    }

    const batch = this.db.batch();
    withEmail.forEach(s => {
      const ref = this.db.collection('rosterIndex').doc(this.emailKey(s.email));
      // merge:true 對 map 欄位是深層合併,學生同時在多個班也不會互相蓋掉
      batch.set(ref, {
        byClass: classId,   // 安全規則靠這一欄確認寫入者是這個班的導師(見 firestore.rules 名冊索引)
        classes: {
          [classId]: {
            classId,
            className,
            studentId: s.id,
            name: s.name,
            seatNumber: s.seatNumber || ''
          }
        }
      }, { merge: true });
    });
    await batch.commit();
    // 記下這次的名單,下次同步時才知道誰被移除了
    await classRef.update({ rosterEmails: currentEmails });
    return withEmail.length;
  },

  /* 學生端:用自己的 email 查出所屬班級。
     索引可能殘留已刪除的班級,所以逐一確認班級真的還在,
     並順手把失效的索引清掉(學生有權限改自己那一筆)。 */
  async findMyClasses(email) {
    const key = this.emailKey(email);
    const snap = await this.db.collection('rosterIndex').doc(key).get();
    if (!snap.exists) return [];

    /* 這裡原本會逐個去讀班級文件,確認那個班還在不在,順手把失效的索引刪掉。
       兩個理由拿掉了:

       · 主文件已經收成「只有導師讀得到」(它含有不該給學生看的欄位),
         所以學生在這裡一定讀不到 —— 原本的程式會因此把每個班都當成
         「讀不到就當作還在」,那個檢查等於永遠不會生效,只是白花讀取。

       · 班級被刪除時 deleteClass() 本來就會清掉名冊索引,那裡的資訊是
         確定的。這裡的檢查只是備援,而備援在證據不確定的時候刪東西
         是最糟的組合 —— 誤刪的話學生會無聲失去一個真實班級的存取權,
         比留下一筆失效索引糟得多。

       萬一真的留下失效索引,學生進去會看到「這個班級還沒準備好,
       請老師開一下系統」(見 js/student/01-app.js),看得懂也問得出來。 */
    return Object.values(snap.data().classes || {});
  },

  /* ---------- 測驗 ----------
     題目放在 classes/{classId}/quizzes/{quizId},學生只能讀不能寫。
     注意:發布給學生的版本會抽掉正確答案,避免學生從開發者工具偷看。
     批改在老師端做,學生只送出自己的答案。 */

  /* ---------- 作業 ----------
     發下去的只有「要交什麼、交到哪個雲端資料夾」。
     誰交了誰沒交是老師端的資料,不寫進這裡 ——
     寫進去的話全班都讀得到同學的繳交狀況。 */
  async publishHomework(classId, hw) {
    await this.db.collection('classes').doc(classId)
      .collection('homework').doc(hw.id)
      .set(Object.assign({ publishedAt: Date.now() }, hw));
  },

  async listHomework(classId) {
    const snap = await this.db.collection('classes').doc(classId)
      .collection('homework').get();
    return snap.docs.map(d => d.data()).filter(h => !h.closed);
  },

  /* 學生交完之後寫一筆「我交了,檔案在這裡」。
     檔案本身在雲端硬碟,這裡只記得到它的 id 與連結 ——
     Firestore 不碰檔案,容量就不會是問題(這整件事的起點)。 */
  async submitHomework(classId, hwId, row) {
    const uid = this.auth.currentUser.uid;
    await this.db.collection('classes').doc(classId)
      .collection('hwsubs').doc(hwId + '__' + uid)
      .set(Object.assign({
        uid, hwId, at: Date.now(),
        email: (this.auth.currentUser.email || '').toLowerCase()
      }, row));
  },

  async listHomeworkSubs(classId) {
    const snap = await this.db.collection('classes').doc(classId)
      .collection('hwsubs').get();
    return snap.docs.map(d => d.data());
  },

  async publishQuiz(classId, quiz) {
    const forStudents = {
      id: quiz.id,
      title: quiz.title,
      dueDate: quiz.dueDate || '',
      pointsPerQuestion: quiz.pointsPerQuestion,
      scoreMode: quiz.scoreMode || 'all',
      topN: quiz.topN || 0,
      /* 結算時間也要給學生 —— 少了它,學生交完卷只看到「已交卷」,
         不知道什麼時候會公布,就會一直來問老師。 */
      settleAt: quiz.settleAt || 0,
      status: 'open',
      publishedAt: Date.now(),
      questions: quiz.questions.map(q => ({
        id: q.id,
        type: q.type,
        text: q.text,
        options: q.type === 'choice' ? q.options : []
        // answer 刻意不寫進來
      }))
    };
    await this.db.collection('classes').doc(classId)
      .collection('quizzes').doc(quiz.id).set(forStudents);
  },

  /* 改測驗的設定(名稱、截止日、每題分數、統一結算時間)。
     **只動這幾個欄位** —— 題目與答案不從這裡走,
     免得一個改設定的動作不小心把整份題目覆寫掉。
     課堂進度調整時最常改的就是結算時間。 */
  async updateQuizMeta(classId, quizId, patch) {
    const allow = ['title', 'dueDate', 'pointsPerQuestion', 'settleAt'];
    const out = {};
    allow.forEach(k => { if (patch[k] !== undefined) out[k] = patch[k]; });
    if (!Object.keys(out).length) return;
    await this.db.collection('classes').doc(classId)
      .collection('quizzes').doc(quizId).update(out);
  },

  async setQuizStatus(classId, quizId, status) {
    await this.db.collection('classes').doc(classId)
      .collection('quizzes').doc(quizId).update({ status });
  },

  async listOpenQuizzes(classId) {
    const snap = await this.db.collection('classes').doc(classId)
      .collection('quizzes').where('status', '==', 'open').get();
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  },

  /* 學生端要的不只是開放中的測驗 —— 已結束的也要看得到自己的成績,
     否則老師一按「結束」,學生的答題結果就從畫面上消失了。
     只取最近幾份,免得一整個學期的測驗全部撈回來。 */
  async listQuizzesForStudent(classId, recent = 5) {
    const col = this.db.collection('classes').doc(classId).collection('quizzes');
    const [openSnap, closedSnap] = await Promise.all([
      col.where('status', '==', 'open').get(),
      // 這裡刻意不加 where('status','==','closed') —— 等值加排序要另外建
      // 複合索引,老師得去 Console 點一次。改成只依時間取最近幾份再自己篩。
      col.orderBy('createdAt', 'desc').limit(recent).get()
    ]);
    const map = new Map();
    [...openSnap.docs, ...closedSnap.docs]
      .filter(d => ['open', 'closed'].includes(d.data().status))
      .forEach(d => map.set(d.id, { id: d.id, ...d.data() }));
    return [...map.values()].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  },

  /* ---------- 逐題搶答 ----------
     每一題各自是一份文件,id 固定為 {quizId}__{uid}__{題目id},
     時間戳由伺服器蓋(規則會驗 at == request.time),而且只能建立不能修改。

     為什麼不寫進同一份作答文件?因為「每題誰最快」要比的是每一題各自的
     時間。時間如果放在同一份文件裡由學生更新,學生就能把時間改早;
     一題一份、只准建立,順序才偽造不了。 */
  async sendQuizAnswer(classId, quizId, uid, payload) {
    await this.db.collection('classes').doc(classId)
      .collection('qanswers').doc(`${quizId}__${uid}__${payload.questionId}`)
      .set({
        ...payload,
        quizId,
        uid,
        at: firebase.firestore.FieldValue.serverTimestamp()
      });
  },

  /* 學生自己答過哪幾題(重新整理、換裝置都算數) */
  async listMyQuizAnswers(classId, quizId, uid) {
    const snap = await this.db.collection('classes').doc(classId)
      .collection('qanswers')
      .where('quizId', '==', quizId).where('uid', '==', uid).get();
    const out = {};
    snap.docs.forEach(d => { out[d.data().questionId] = d.data(); });
    return out;
  },

  /* 老師端結算與即時人數用。依伺服器時間排序,先後由伺服器認定。 */
  watchQuizAnswers(classId, quizId, cb, onError) {
    return this.db.collection('classes').doc(classId)
      .collection('qanswers').where('quizId', '==', quizId)
      .onSnapshot(snap => {
        const list = [];
        snap.docs.forEach(d => {
          const data = d.data();
          if (!data.at || typeof data.at.toMillis !== 'function') return;
          list.push({ id: d.id, ...data, at: data.at.toMillis() });
        });
        list.sort((a, b) => a.at - b.at);
        cb(list);
      }, err => {
        console.warn('[測驗] 逐題作答監聽中斷:', err.message);
        if (onError) onError(err);
      });
  },

  async listQuizAnswers(classId, quizId) {
    const snap = await this.db.collection('classes').doc(classId)
      .collection('qanswers').where('quizId', '==', quizId).get();
    return snap.docs
      .map(d => ({ id: d.id, ...d.data() }))
      .filter(a => a.at && typeof a.at.toMillis === 'function')
      .map(a => ({ ...a, at: a.at.toMillis() }))
      .sort((a, b) => a.at - b.at);
  },

  /* 學生交卷。文件 id 固定為 quizId__uid,
     所以同一位學生重交也只會蓋掉自己那一份,不影響別人。

     serverAt 用伺服器時間戳。搶答模式要比誰先交卷,不能用學生裝置的
     時鐘 —— 手機時間各自偏差幾秒甚至幾分鐘,名次會判錯。
     submittedAt 仍然保留,只作為伺服器時間拿不到時的備援。 */
  async submitAnswers(classId, quizId, uid, payload) {
    await this.db.collection('classes').doc(classId)
      .collection('submissions').doc(`${quizId}__${uid}`)
      .set({
        ...payload,
        quizId,
        uid,
        submittedAt: Date.now(),
        serverAt: firebase.firestore.FieldValue.serverTimestamp()
      });
  },

  /* 🔁 重來:改掉已經交出去的那幾題。
     answersFirst 一定要原樣帶回去 —— 那是第一次交卷的答案,
     老師結算時要靠它比「哪一次比較好」。安全規則也會驗這一條,
     所以把它拿掉的那種更新會被擋下來。 */
  async redoAnswers(classId, quizId, uid, payload) {
    await this.db.collection('classes').doc(classId)
      .collection('submissions').doc(`${quizId}__${uid}`)
      .update({
        answers: payload.answers,
        answersFirst: payload.answersFirst,
        redoUse: payload.useId,
        redoAt: Date.now()
      });
  },

  async getMySubmission(classId, quizId, uid) {
    const snap = await this.db.collection('classes').doc(classId)
      .collection('submissions').doc(`${quizId}__${uid}`).get();
    return snap.exists ? snap.data() : null;
  },

  /* ---------- 學生自選守護獸 ----------
     學生沒有權限改班級資料,所以改寫成「選擇單」:
     學生寫自己那一份,老師端開班時自動收進班級資料。
     和交卷用同一套模式,同樣不會有寫入衝突。 */

  async savePetChoice(classId, uid, choice) {
    await this.db.collection('classes').doc(classId)
      .collection('petChoices').doc(uid)
      .set({ ...choice, uid, at: Date.now() });
  },

  async getMyPetChoice(classId, uid) {
    const snap = await this.db.collection('classes').doc(classId)
      .collection('petChoices').doc(uid).get();
    return snap.exists ? snap.data() : null;
  },

  /* ---------- 守護獸的房間 ----------
     學生把家具擺在哪裡,一人一份文件(id 就是 uid),所以只動得了自己的。
     這是純粹的裝飾資料 —— 寫壞了最糟就是房間要重擺,不影響積分或任何紀錄,
     所以規則可以比照選守護獸那一份,不必像兌換那樣嚴。 */
  async saveRoomLayout(classId, uid, layout) {
    await this.db.collection('classes').doc(classId)
      .collection('rooms').doc(uid)
      .set({ uid, placed: (layout && layout.placed) || [],
             style: (layout && layout.style) || '', at: Date.now() }, { merge: true });
  },

  /* 徽章牆與房間那一類徽章,和擺設存在同一份 rooms/{uid}。
     一律 merge —— 擺家具的存檔不能把徽章洗掉,反過來也一樣。 */
  async saveRoomBadges(classId, uid, data) {
    const d = { uid, at: Date.now() };
    ['studentId', 'badgeWall', 'badgeGot', 'taps', 'early'].forEach(k => { if (k in (data || {})) d[k] = data[k]; });
    await this.db.collection('classes').doc(classId)
      .collection('rooms').doc(uid).set(d, { merge: true });
  },

  /* 遊戲大廳的局外資料(星塵、天賦、成就、最佳紀錄)。
     文件 id 是 uid,只有本人寫得了;和班級積分完全分開。 */
  async saveArcade(classId, uid, data) {
    await this.db.collection('classes').doc(classId)
      .collection('arcade').doc(uid)
      .set(Object.assign({}, data, { uid, at: Date.now() },
        // 學號:老師端的徽章總覽靠它對到是哪一位(uid 對不到學生)
        (typeof StudentApp !== 'undefined' && StudentApp.classInfo && StudentApp.classInfo.studentId)
          ? { studentId: StudentApp.classInfo.studentId } : {}));
  },

  /* 老師端的徽章總覽:全班的房間與遊戲大廳文件(只有導師讀得到) */
  async listRooms(classId) {
    const snap = await this.db.collection('classes').doc(classId).collection('rooms').get();
    return snap.docs.map(d => d.data());
  },
  async listArcade(classId) {
    const snap = await this.db.collection('classes').doc(classId).collection('arcade').get();
    return snap.docs.map(d => d.data());
  },

  /* 地下城排行榜(同班同學讀得到):一位學生一份,文件 id 是 uid。
     只放學號和幾個數字(通過層數、無傷波數、各流派層數與單次最高傷害),
     名字由學生端的公開名冊對回來 —— 所以別班的人看不到是誰。 */
  async saveArcadeBoard(classId, uid, studentId, b) {
    await this.db.collection('classes').doc(classId)
      .collection('arcadeBoard').doc(uid)
      .set({ uid, studentId, at: Date.now(), total: b.total || 0, clean: b.clean || 0, sch: b.sch || {} });
  },

  async listArcadeBoard(classId) {
    const snap = await this.db.collection('classes').doc(classId).collection('arcadeBoard').get();
    return snap.docs.map(d => d.data());
  },

  /* 地下城流派數據的全校合計(學生端大廳看得到):老師端算好寫進每一班的 arcadeStats/pub,
     只有合計的數字(ArcStats.pubSummary),沒有任何一位學生的名字或數字 */
  async saveArcadeStatsPub(classId, sum) {
    await this.db.collection('classes').doc(classId).collection('arcadeStats').doc('pub')
      .set({ ep: sum.ep, at: sum.at, total: sum.total, minN: sum.minN, s: sum.s });
  },

  /* 地下城的全校排行榜(3.14.0):老師端把所有班的 arcadeBoard 合起來,寫進每一班的 arcadeStats/board。
     別班的名字只放「遮一個字」的樣子(ArcBoardPub.mask),同班的名字學生端用自己班的名冊對回來 */
  async saveArcadeSchoolBoard(classId, rows) {
    await this.db.collection('classes').doc(classId).collection('arcadeStats').doc('board')
      .set({ at: Date.now(), rows });
  },

  async loadArcadeSchoolBoard(classId) {
    const snap = await this.db.collection('classes').doc(classId).collection('arcadeStats').doc('board').get();
    return snap.exists ? snap.data() : null;
  },

  async loadArcadeStatsPub(classId) {
    const snap = await this.db.collection('classes').doc(classId).collection('arcadeStats').doc('pub').get();
    return snap.exists ? snap.data() : null;
  },

  async loadArcade(classId, uid) {
    const snap = await this.db.collection('classes').doc(classId)
      .collection('arcade').doc(uid).get();
    return snap.exists ? snap.data() : null;
  },

  async getMyRoomLayout(classId, uid) {
    const snap = await this.db.collection('classes').doc(classId)
      .collection('rooms').doc(uid).get();
    const d = snap.exists ? snap.data() : {};
    return { placed: d.placed || [], style: d.style || '',
             badgeWall: Array.isArray(d.badgeWall) ? d.badgeWall : [],
             badgeGot: (d.badgeGot && typeof d.badgeGot === 'object') ? d.badgeGot : {},
             taps: d.taps || 0, early: d.early || 0, studentId: d.studentId || '' };
  },

  /* 送出改名請求。
     用 merge 而不是整份覆蓋 —— savePetChoice 是 set(),直接沿用的話
     會把「選了哪一隻守護獸」洗掉。 */
  async requestPetRename(classId, uid, studentId, name) {
    await this.db.collection('classes').doc(classId)
      .collection('petChoices').doc(uid)
      .set({ uid, studentId, rename: name, renameAt: Date.now() }, { merge: true });
  },

  /* 守護獸的選擇與改名請求都寫在同一份文件裡。
     老師端開著的時候即時套用 —— 不然學生改完名字要等老師下次開班才會變。 */
  watchPetChoices(classId, cb) {
    return this.db.collection('classes').doc(classId)
      .collection('petChoices')
      .onSnapshot(snap => cb(snap.docs.map(d => ({ uid: d.id, ...d.data() }))),
        err => { Quota.note(err); console.warn('[守護獸] 選擇監聽中斷:', err.message); });
  },

  async listPetChoices(classId) {
    const snap = await this.db.collection('classes').doc(classId)
      .collection('petChoices').get();
    return snap.docs.map(d => d.data());
  },

  async listSubmissions(classId, quizId) {
    const snap = await this.db.collection('classes').doc(classId)
      .collection('submissions').where('quizId', '==', quizId).get();
    return snap.docs.map(d => this.normalizeSubmission(d.data()));
  },

  /* 把伺服器時間戳轉成毫秒。伺服器還沒回填時退回本機時間。 */
  normalizeSubmission(data) {
    const server = data.serverAt && typeof data.serverAt.toMillis === 'function'
      ? data.serverAt.toMillis()
      : null;
    return { ...data, orderAt: server || data.submittedAt || 0 };
  },

  /* ---------- 獎品兌換 ----------
     學生只能建立自己的兌換申請,不能自己扣點數 ——
     扣點與庫存都由老師端執行,學生改前端也動不了分數。 */

  async createPurchase(classId, uid, payload) {
    const ref = await this.db.collection('classes').doc(classId)
      .collection('purchases').add({
        ...payload,
        uid,
        status: 'pending',
        at: firebase.firestore.FieldValue.serverTimestamp(),
        createdAt: Date.now()
      });
    return ref.id;
  },

  async updatePurchase(classId, purchaseId, patch) {
    await this.db.collection('classes').doc(classId)
      .collection('purchases').doc(purchaseId).update(patch);
  },

  /* 老師端要的只有:還沒結算的、還沒發放的、最近處理完的幾筆。
     以前整個集合一起訂,一學期下來幾千筆,每開一次商店就全部讀一遍 ——
     家具、房間風格改成免確認之後,紀錄長得更快。
     改成兩條:「pending / paid 全部」+「最近 40 筆」,合併後交出去。 */
  watchPurchases(classId, cb) {
    const col = this.db.collection('classes').doc(classId).collection('purchases');
    let open = [], recent = [];
    const emit = () => {
      const map = new Map();
      recent.concat(open).forEach(p => map.set(p.id, p));
      cb([...map.values()]);
    };
    const onErr = err => { Quota.note(err); console.warn('[Cloud] 兌換監聽中斷:', err.message); };
    const docs = snap => snap.docs.map(d => ({ id: d.id, ...d.data() }));
    const u1 = col.where('status', 'in', ['pending', 'paid'])
      .onSnapshot(snap => { open = docs(snap); emit(); }, onErr);
    const u2 = col.orderBy('createdAt', 'desc').limit(40)
      .onSnapshot(snap => { recent = docs(snap); emit(); }, onErr);
    return () => { u1(); u2(); };
  },

  /* 每一種商品成立過幾次(老師看果實統計用)。itemIds 最多 30 個(Firestore 的 in 上限) */
  async countPurchasesByItem(classId, itemIds) {
    const snap = await this.db.collection('classes').doc(classId)
      .collection('purchases').where('itemId', 'in', itemIds.slice(0, 30)).get();
    const out = {};
    snap.docs.forEach(d => {
      const p = d.data();
      if (p.status === 'delivered' || p.status === 'paid') out[p.itemId] = (out[p.itemId] || 0) + 1;
    });
    return out;
  },

  watchMyPurchases(classId, uid, cb) {
    return this.db.collection('classes').doc(classId)
      .collection('purchases').where('uid', '==', uid)
      .onSnapshot(snap => {
        cb(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      }, err => { Quota.note(err); console.warn('[Cloud] 兌換監聽中斷:', err.message); });
  },

  /* ---------- 蜂巢戰紀 ----------
     地圖不存在任何地方 —— 它是由 tevents 重播出來的。
     所以這裡只有三種資料:設定、題目、作答事件。

     答案存在 territory/answers,學生讀不到,但安全規則讀得到,
     用來擋掉答錯的事件。 */

  async saveTerritoryConfig(classId, config) {
    await this.db.collection('classes').doc(classId)
      .collection('territory').doc('config').set(config);
  },

  watchTerritoryConfig(classId, cb) {
    return this.db.collection('classes').doc(classId)
      .collection('territory').doc('config')
      .onSnapshot(snap => cb(snap.exists ? snap.data() : null),
        err => { Quota.note(err); console.warn('[蜂巢戰紀] 設定監聽中斷:', err.message); });
  },

  /* 一次寫兩份:給學生看的(不含答案)與給規則核對的(含答案) */
  async publishTerritoryQuestions(classId, questions) {
    const forStudents = questions.map(q => ({
      id: q.id, text: q.text, options: q.options, difficulty: q.difficulty
    }));
    const key = {};
    questions.forEach(q => {
      key[q.id] = { a: q.answer, p: DIFFICULTY[q.difficulty].points };
    });

    const batch = this.db.batch();
    const base = this.db.collection('classes').doc(classId).collection('territory');
    batch.set(base.doc('questions'), { questions: forStudents, updatedAt: Date.now() });
    batch.set(base.doc('answers'), { key, updatedAt: Date.now() });
    await batch.commit();
  },

  /* ============================================
     公開名冊與個人私有資料
     ────────────────────────────────────────────
     學生原本直接讀整份班級文件,也就是說同班同學的**扣分原因**
     (「未帶課本」「與同學爭執」)、每一科的測驗分數、Google 帳號信箱,
     打開開發者工具就全部看得到。積分互相看得到是刻意的(排行榜、投影),
     但那些不是。

     Firestore 的安全規則是「整份文件」的粒度,擋不了個別欄位,
     所以要分成兩份:
       · public/roster  —— 別人該看得到的:姓名、累積經驗、守護獸
       · mine/{學號}    —— 只有本人(和導師)看得到的:加分明細、測驗成績、
                            可用積分、背包
  ============================================ */
  async savePublicRoster(classId, roster) {
    await this.db.collection('classes').doc(classId)
      .collection('public').doc('roster').set(roster);
  },

  /* ---------- 積木冒險 ----------
     發出去的是「考卷」(題目敘述 + 劇本 + 預期畫面),
     **不含參考解答** —— 送了就等於把答案附在題目裡(見 js/blocks/03-judge.js)。
     放在 public/ 底下,所以學生讀得到、只有導師寫得進去。 */
  async publishBlockTasks(classId, payload) {
    await this.db.collection('classes').doc(classId)
      .collection('public').doc('blockTasks').set(payload);
  },

  watchBlockTasks(classId, cb) {
    return this.db.collection('classes').doc(classId)
      .collection('public').doc('blockTasks')
      .onSnapshot(snap => cb(snap.exists ? snap.data() : null),
        err => { Quota.note(err); console.warn('[積木] 題目監聽中斷:', err.message); });
  },

  /* 學生交出來的作品。一位學生一份文件(id 就是他的 uid),
     裡面是 { 題號: 程式 } —— 和守護獸選擇同一個做法,
     所以他只寫得了自己那一份。 */
  async saveBlockWork(classId, uid, data) {
    await this.db.collection('classes').doc(classId)
      .collection('blockWork').doc(uid)
      .set(data, { merge: true });
  },

  async getMyBlockWork(classId, uid) {
    const d = await this.db.collection('classes').doc(classId)
      .collection('blockWork').doc(uid).get();
    return d.exists ? d.data() : null;
  },

  watchBlockWork(classId, cb) {
    return this.db.collection('classes').doc(classId)
      .collection('blockWork')
      .onSnapshot(snap => cb(snap.docs.map(d => ({ uid: d.id, ...d.data() }))),
        err => { Quota.note(err); console.warn('[積木] 作品監聽中斷:', err.message); });
  },

  watchPublicRoster(classId, cb, onErr) {
    return this.db.collection('classes').doc(classId)
      .collection('public').doc('roster')
      .onSnapshot(snap => cb(snap.exists ? snap.data() : null),
        err => {
          console.warn('[名冊] 監聽中斷:', err.message);
          if (onErr) onErr(err);
        });
  },

  async loadPublicRoster(classId) {
    const snap = await this.db.collection('classes').doc(classId)
      .collection('public').doc('roster').get();
    return snap.exists ? snap.data() : null;
  },

  /* docs = { 學號: {...} }。只傳內容真的變了的那幾位。
     批次上限 500,一個班不可能有那麼多人,所以一次寫完。 */
  async saveStudentPrivate(classId, docs) {
    const ids = Object.keys(docs);
    if (ids.length === 0) return 0;
    const base = this.db.collection('classes').doc(classId).collection('mine');
    const batch = this.db.batch();
    ids.forEach(id => batch.set(base.doc(id), docs[id]));
    await batch.commit();
    return ids.length;
  },

  async loadMyPrivate(classId, studentId) {
    const snap = await this.db.collection('classes').doc(classId)
      .collection('mine').doc(studentId).get();
    return snap.exists ? snap.data() : null;
  },

  /* 名冊索引是以「自己的信箱」為鍵、而且只有自己讀得到,
     所以學生可以用它查出自己的學號 —— 不必為了找自己而讀全班的信箱。 */
  async myStudentId(classId) {
    const mail = (this.auth.currentUser && this.auth.currentUser.email || '')
      .trim().toLowerCase();
    if (!mail) return null;
    const snap = await this.db.collection('rosterIndex').doc(mail).get();
    if (!snap.exists) return null;
    const entry = (snap.data().classes || {})[classId];
    return entry ? entry.studentId : null;
  },

  /* ---------- 老師端的題庫本體(含答案),分片存放 ----------
     學生端不碰這裡 —— 他們讀的是上面那份不含答案的 territory/questions。
     為什麼要搬出主文件、為什麼依題號雜湊分片,見 js/03c-question-bank.js。 */
  async loadQuestionBank(classId) {
    const snap = await this.db.collection('classes').doc(classId)
      .collection('tqbank').get();
    const out = [];
    snap.docs.forEach(d => out.push(...(d.data().questions || [])));
    return out;
  },

  /* shards = { s0: [...], s3: [...] } —— 只傳要改的那幾片 */
  async saveQuestionShards(classId, shards) {
    const keys = Object.keys(shards);
    if (keys.length === 0) return 0;
    const base = this.db.collection('classes').doc(classId).collection('tqbank');
    const batch = this.db.batch();
    keys.forEach(k => {
      batch.set(base.doc(k), { questions: shards[k], at: Date.now() });
    });
    await batch.commit();
    return keys.length;
  },

  watchTerritoryQuestions(classId, cb) {
    return this.db.collection('classes').doc(classId)
      .collection('territory').doc('questions')
      .onSnapshot(snap => cb(snap.exists ? (snap.data().questions || []) : []),
        err => { Quota.note(err); console.warn('[蜂巢戰紀] 題庫監聽中斷:', err.message); });
  },

  /* 送出一次攻擊。答錯的話會被安全規則擋下來,
     丟出 permission-denied,呼叫端據此判定答錯。 */
  /* 點開題目就先登記一筆,由伺服器蓋時間。
     文件 id 和作答事件用同一組,規則才對得起來。
     已經登記過會被規則擋下(already-exists / permission-denied),
     呼叫端據此判定「這題你已經用掉機會了」。 */
  async startTerritoryAttempt(classId, uid, payload) {
    /* 每次點開都是新的一筆(id 帶時間),所以同一題答錯後可以再試 ——
       題庫小的班級不會因為錯幾題就無題可答。
       防刷分不是靠這裡,是靠 tevents:它的 id 是 {uid}_{題號},
       同一題只能「答對」一次,背答案也刷不了分。
       回傳 id 給呼叫端,送出答案時要附上,規則才查得到這次的開始時間。 */
    /* 文件 id 是 {uid}_{seq}。seq 是這個學生的第幾筆嘗試,放進 id 裡,
       再加上「不准修改」,同一個 seq 就只會存在一份 —— 連錯冷卻要靠
       這條不能分岔的鏈才擋得住(見 Territory.cooldownUntil)。
       同一題可以再試:再試就是新的 seq,不是改舊的那一筆。
       號碼必須連號(規則會查 prev 是不是 {uid}_{seq-1}),所以不在這裡
       自動挪號 —— 撞號只會發生在同一個學生開兩個分頁的時候,
       那時該做的是重新接鏈,由呼叫端處理。 */
    const attemptId = `${uid}_${payload.seq}`;
    await this.db.collection('classes').doc(classId)
      .collection('tattempts').doc(attemptId)
      .set({
        ...payload,
        uid,
        at: firebase.firestore.FieldValue.serverTimestamp()
      });
    return attemptId;
  },

  /* ---------- 加分歷程的封存 ----------
     每個學生的加分紀錄原本全部塞在班級那一份文件裡,而 Firestore
     單一文件上限是 1 MiB。實測 28 人、每天加分 3 次的話,
     **165 個上課日就會超過上限**,之後整份寫入會被拒絕 ——
     也就是老師按加分會存不進去。

     所以主文件只留最近幾筆(畫面上本來就只顯示「最近的」),
     其餘搬到這個子集合。一份文件裝一批,不是一筆一份 ——
     幾千筆各自一份文件的話,讀取量和費用都划不來。

     順序很重要:先寫封存、成功了才從主文件刪掉。
     反過來做的話,封存失敗就等於資料被吃掉。 */

  async archiveHistory(classId, chunks) {
    if (!chunks.length) return 0;
    const base = this.db.collection('classes').doc(classId).collection('history');
    // 批次上限 500,一次最多寫 400 份保留餘裕
    for (let i = 0; i < chunks.length; i += 400) {
      const batch = this.db.batch();
      chunks.slice(i, i + 400).forEach(c => {
        batch.set(base.doc(c.id), {
          studentId: c.studentId,
          entries: c.entries,
          from: c.entries[0] ? c.entries[0].time : 0,
          to: c.entries[c.entries.length - 1] ? c.entries[c.entries.length - 1].time : 0,
          at: Date.now()
        });
      });
      await batch.commit();
    }
    return chunks.length;
  },

  /* 某位學生的完整封存紀錄。學期成長報表要用時才讀,平常不花這個讀取。 */
  async loadStudentHistory(classId, studentId) {
    const snap = await this.db.collection('classes').doc(classId)
      .collection('history').where('studentId', '==', studentId).get();
    const out = [];
    snap.docs.forEach(d => out.push(...(d.data().entries || [])));
    out.sort((a, b) => (a.time || 0) - (b.time || 0));
    return out;
  },

  /* 全班的封存紀錄(匯出整班報表時用),回傳 { studentId: [紀錄...] } */
  async loadAllHistory(classId) {
    const snap = await this.db.collection('classes').doc(classId)
      .collection('history').get();
    const out = {};
    snap.docs.forEach(d => {
      const v = d.data();
      (out[v.studentId] = out[v.studentId] || []).push(...(v.entries || []));
    });
    Object.values(out).forEach(a => a.sort((x, y) => (x.time || 0) - (y.time || 0)));
    return out;
  },

  /* 這個班已經封存了幾筆、佔多少空間(設定頁顯示用) */
  async historyStats(classId) {
    const snap = await this.db.collection('classes').doc(classId)
      .collection('history').get();
    let entries = 0;
    snap.docs.forEach(d => { entries += (d.data().entries || []).length; });
    return { docs: snap.size, entries };
  },

  /* 封存區:舊學期的點名與測驗結果。只有老師讀得到、寫得了。 */
  async saveArchive(classId, label, payload) {
    await this.db.collection('classes').doc(classId)
      .collection('archives').doc(label).set(payload);
  },

  async listArchives(classId) {
    const snap = await this.db.collection('classes').doc(classId)
      .collection('archives').get();
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  },

  /* ---------- 守護獸技能 ----------
     授權表(誰這一季各技能幾次)由老師端算好寫一份,安全規則照它驗。
     使用紀錄的文件 id 含「第幾次」,id 唯一 + 不准修改 = 用不超過上限。 */

  watchSkillGrants(classId, cb) {
    return this.db.collection('classes').doc(classId)
      .collection('skills').doc('grants')
      .onSnapshot(snap => cb(snap.exists ? snap.data() : null),
        err => { Quota.note(err); console.warn('[技能] 授權監聽中斷:', err.message); });
  },

  async saveSkillGrants(classId, grants) {
    await this.db.collection('classes').doc(classId)
      .collection('skills').doc('grants').set(grants);
  },

  /* 我這一季用過哪些技能。只查自己的,量很小(一季個位數)。 */
  async listMySkillUses(classId, uid, season) {
    const snap = await this.db.collection('classes').doc(classId)
      .collection('skilluses')
      .where('uid', '==', uid).where('season', '==', season).get();
    return snap.docs.map(d => {
      const v = d.data();
      return { id: d.id, ...v,
               at: v.at && v.at.toMillis ? v.at.toMillis() : (v.at || Date.now()) };
    });
  },

  /* 全班的技能使用。老師端看得到誰用了什麼;蜂巢戰紀的護盾也要靠它重播,
     所以學生端在有人用過護盾時也需要 —— 一季的量很小。 */
  watchSkillUses(classId, season, cb) {
    return this.db.collection('classes').doc(classId)
      .collection('skilluses').where('season', '==', season)
      /* at 是伺服器蓋的 Timestamp,不是數字 —— 轉成毫秒再交出去,
         呼叫端(例如成長的 24 小時)才能直接拿來比。
         剛寫進去的那一瞬間 at 會是 null(伺服器還沒回填),用本機時間頂著。 */
      .onSnapshot(snap => cb(snap.docs.map(d => {
        const v = d.data();
        return { id: d.id, ...v,
                 at: v.at && v.at.toMillis ? v.at.toMillis() : (v.at || Date.now()) };
      })),
        err => { Quota.note(err); console.warn('[技能] 使用紀錄監聽中斷:', err.message); });
  },

  /* 用掉一次技能。n 是「這一季的第幾次」,由呼叫端算好 ——
     撞號代表同一次被送了兩遍,規則會擋下來(不准修改既有文件)。
     回傳文件 id,蜂巢戰紀的事件要附上它,規則才查得到這次加成。 */
  async useSkill(classId, uid, payload) {
    const id = `${uid}_${payload.season}_${payload.skillId}_${payload.n}`;
    await this.db.collection('classes').doc(classId)
      .collection('skilluses').doc(id).set({
        ...payload,
        uid,
        at: firebase.firestore.FieldValue.serverTimestamp()
      });
    return id;
  },

  /* 失手回報:學生答錯/超時/作廢/放棄的當下自己寫一筆,id 就是那次嘗試的 id。
     有了這一筆,倒扣就發生在「他真正答錯的那一刻、他正在打的那一格」,
     不必等期限到,也不會波及他同時點開過的別的格子。
     寫不進去不要緊 —— 重播還有期限兜底,所以呼叫端可以安心忽略失敗。 */
  async sendTerritoryFail(classId, uid, attemptId, payload) {
    await this.db.collection('classes').doc(classId)
      .collection('tfails').doc(attemptId)
      .set({
        ...(payload || {}),
        uid,
        at: firebase.firestore.FieldValue.serverTimestamp()
      });
  },

  watchTerritoryFails(classId, cb, since) {
    let q = this.db.collection('classes').doc(classId).collection('tfails');
    if (since > 0) q = q.where('at', '>', new Date(since));
    return q.onSnapshot(snap => {
        const out = {};
        snap.docs.forEach(d => {
          const data = d.data();
          // serverTimestamp 還沒回填就先跳過,下一次快照就會有了
          if (!data.at || typeof data.at.toMillis !== 'function') return;
          out[d.id] = { id: d.id, ...data, at: data.at.toMillis() };
        });
        cb(out);
      }, err => { Quota.note(err); console.warn('[蜂巢戰紀] 失手監聽中斷:', err.message); });
  },

  /* 連錯冷卻只需要「我最後一筆嘗試」,不需要整串。
     文件 id 是 {uid}_{seq} 而且號碼連號,所以可以用「這一號存不存在」
     直接找出最後一號 —— 先用上次記住的號碼驗兩筆,猜中就只花 2 次讀取;
     沒猜中才往上探再二分,500 筆也只要二十幾次,不必整串抓回來。 */
  async getMyChainTip(classId, uid, hint) {
    const col = this.db.collection('classes').doc(classId).collection('tattempts');
    const read = async seq => {
      if (seq < 1) return null;
      const d = await col.doc(`${uid}_${seq}`).get();
      if (!d.exists) return null;
      const data = d.data();
      return {
        id: d.id, ...data,
        at: data.at && typeof data.at.toMillis === 'function' ? data.at.toMillis() : 0
      };
    };

    // 上次記住的號碼還是最後一號嗎(它在、下一號不在)
    if (hint > 0 && !(await read(hint + 1))) {
      const cur = await read(hint);
      if (cur) return cur;
    }

    // 往上探到不存在為止,再二分找最後一號
    let lo = 0, hi = 1;
    while (await read(hi)) { lo = hi; hi *= 2; if (hi > 100000) break; }
    while (hi - lo > 1) {
      const mid = Math.floor((lo + hi) / 2);
      if (await read(mid)) lo = mid; else hi = mid;
    }
    return lo > 0 ? read(lo) : null;
  },



  /* 我已經「答對」過哪幾題 —— 那些不會再出現。
     答錯過的不算,可以再試。 */
  async listMySolvedQuestions(classId, uid) {
    const snap = await this.db.collection('classes').doc(classId)
      .collection('tevents').where('uid', '==', uid).get();
    const out = {};
    /* 值是「答對過幾次」,不是 true ——
       題庫答完之後還要再跑第二輪,得知道下一次是第幾輪。
       舊資料沒有 round 欄位,當成第 1 輪。 */
    snap.docs.forEach(d => {
      const v = d.data();
      const n = Math.max(1, Number(v.round) || 1);
      out[v.questionId] = Math.max(out[v.questionId] || 0, n);
    });
    return out;
  },

  /* 老師端重播要用:失手的嘗試會扣佔領分 */
  watchTerritoryAttempts(classId, cb, since) {
    let q = this.db.collection('classes').doc(classId).collection('tattempts');
    if (since > 0) q = q.where('at', '>', new Date(since));
    return q.onSnapshot(snap => {
        const list = [];
        snap.docs.forEach(d => {
          const data = d.data();
          if (!data.at || typeof data.at.toMillis !== 'function') return;
          list.push({ id: d.id, ...data, at: data.at.toMillis() });
        });
        list.sort((a, b) => a.at - b.at);
        cb(list);
      }, err => { Quota.note(err); console.warn('[蜂巢戰紀] 嘗試監聽中斷:', err.message); });
  },

  /* 文件 id 固定為 {uid}_{題目id}:同一題每個人只能答一次。
     用隨機 id 的話,學生記住答案後可以對同一題重複作答刷分,
     而且規則擋不住(每一次送出看起來都是合法的新事件)。 */
  /* payload 必須含 attemptId,規則要靠它查這次作答的開始時間。

     round:第幾次答這一題。沒帶或 1 就是第一次,文件 id 照舊;
     第二次以後 id 變成 {uid}_{題號}__r2、__r3…,而且只拿一半的分。
     題庫被某個學生答完之後,他才走得到這條路(見 unusedQuestions)。
     規則會逐輪往前查上一輪在不在,所以輪數跳不過去,也偽造不了。 */
  async sendTerritoryEvent(classId, uid, payload) {
    const round = Math.max(1, Number(payload.round) || 1);
    const suffix = round > 1 ? `__r${round}` : '';
    await this.db.collection('classes').doc(classId)
      .collection('tevents').doc(`${uid}_${payload.questionId}${suffix}`).set({
        ...payload,
        round,
        uid,
        at: firebase.firestore.FieldValue.serverTimestamp()
      });
  },

  /* 依伺服器時間排序 —— 先後由伺服器認定,不受學生裝置時鐘影響。

     since:壓縮點。壓縮之後,那個時間以前的戰況已經存進設定檔的快照裡,
     重播不需要再看那些事件 —— 但文件要留著,因為「誰答過哪一題」就是
     靠它們擋的(tevents 的 id 是 {uid}_{題號})。所以壓縮不刪資料,
     只是不再讀 —— 一局打久了,新進來的人只要讀壓縮點之後那幾筆。 */
  watchTerritoryEvents(classId, cb, since) {
    let q = this.db.collection('classes').doc(classId).collection('tevents');
    if (since > 0) q = q.where('at', '>', new Date(since));
    return q.orderBy('at')
      .onSnapshot(snap => {
        const list = [];
        snap.docs.forEach(d => {
          const data = d.data();
          // serverTimestamp 尚未回填時先跳過,下一次快照就會有了
          if (!data.at || typeof data.at.toMillis !== 'function') return;
          list.push({ id: d.id, ...data, at: data.at.toMillis() });
        });
        cb(list);
      }, err => { Quota.note(err); console.warn('[蜂巢戰紀] 事件監聽中斷:', err.message); });
  },

  /* 重新開局時清掉上一局的事件與作答嘗試 */
  async clearTerritoryEvents(classId) {
    await this._clearSub(classId, 'tattempts');
    await this._clearSub(classId, 'tfails');
    await this._clearSub(classId, 'tevents');
  },

  async _clearSub(classId, name) {
    const snap = await this.db.collection('classes').doc(classId)
      .collection(name).get();
    for (let i = 0; i < snap.docs.length; i += 400) {
      const batch = this.db.batch();
      snap.docs.slice(i, i + 400).forEach(d => batch.delete(d.ref));
      await batch.commit();
    }
  },

  /* ---------- 即時監聽 ----------
     回傳 unsubscribe 函式,切換班級或登出時要記得呼叫。 */

  watchClass(classId, cb) {
    return this.db.collection('classes').doc(classId).onSnapshot(snap => {
      if (!snap.exists) return;
      // 自己剛送出、還沒被伺服器確認的寫入不用理會,否則會自己蓋自己
      if (snap.metadata.hasPendingWrites) return;
      cb({ id: snap.id, ...snap.data() });
    }, err => { Quota.note(err); console.warn('[Cloud] 班級監聽中斷:', err.message); });
  },

  watchSubmissions(classId, quizId, cb, onError) {
    return this.db.collection('classes').doc(classId)
      .collection('submissions').where('quizId', '==', quizId)
      .onSnapshot(snap => {
        cb(snap.docs.map(d => this.normalizeSubmission(d.data())));
      }, err => {
        console.warn('[Cloud] 作答監聽中斷:', err.message);
        if (onError) onError(err);
      });
  }
};
