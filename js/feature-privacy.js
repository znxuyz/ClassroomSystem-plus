/* ============================================
   隱私:刪除一位學生的資料
   ────────────────────────────────────────────
   學生轉出、畢業或家長要求時用。隱私說明(privacy.html)向家長說
   「導師可以把資料整個刪掉」,這裡就是那句話的實作 —— 兩邊要一起改。

   為什麼不能只靠「從名單拿掉」:
   名單只改得到班級主文件。學生自己寫的東西(房間、遊戲進度、作答、
   兌換、積木作品)和老師端衍生出來的(mine/{學號}、封存的加分歷程、
   每日快照)都在別的地方,從名單拿掉之後它們全部還在。
   而名單貼錯格式時,那些東西留著反而是救命的 —— 所以名單維持原樣,
   真正的刪除另外做成一顆要打名字確認的按鈕。

   ── 刪掉的 ──
   · 班級主文件裡的這位學生,以及出缺席、聯絡簿個別備註、作業繳交、
     兌換紀錄、分組、座位表裡指向他的那一格
   · mine/{學號}、封存的加分歷程(history)
   · 學生自己寫的:petChoices、rooms、arcade、arcadeBoard、blockWork、hwsubs、
     purchases、submissions、qanswers、skilluses
   · 每日快照(backups)和舊學期封存(archives)裡的他
   · 名冊索引(rosterIndex)—— 刪完之後他就登不進這個班

   ── 刻意留著的(隱私說明裡有寫)──
   · 蜂巢戰紀的作答紀錄(tattempts / tevents / tfails):地圖是由它們
     重播出來的,刪了別組佔的格子會跟著變。老師重開一輪戰局時一起清。
     這裡只「讀」它們,用來找出這位學生的帳號 uid。
   · users/{uid}:安全規則不准任何人從網頁刪,要在 Firebase 後台刪。
   · 作業檔在老師的雲端硬碟。

   順序:先刪雲端上的、再改主文件。中途失敗的話學生還在名單上,
   老師再按一次就會接著刪;反過來的話名單先沒了,剩下的就找不到入口。
============================================ */

/* ---------- 隱私說明頁上的聯絡信箱 ----------
   隱私說明是全站共用的一頁(privacy.html),但「有問題找誰」每個班不一樣,
   所以由導師自己填,存在班級資料(privacyContact)並跟著公開名冊給學生端。
   連結帶 ?c=信箱,privacy.html 讀到才顯示;沒填就寫「請告訴班級導師」。
   登入畫面還不知道是哪個班,那裡的連結不帶信箱。 */
function privacyContactOk(v) {
  return typeof v === 'string' && v.length <= 120 &&
    /^[^\s@<>"'&]+@[^\s@<>"'&]+\.[^\s@<>"'&]+$/.test(v);
}

function privacyHref() {
  const c = (typeof StudentApp !== 'undefined' && StudentApp.student && StudentApp.privacyContact) ||
            (typeof state !== 'undefined' && state.privacyContact) || '';
  return 'privacy.html' + (privacyContactOk(c) ? '?c=' + encodeURIComponent(c) : '');
}

/* 說明頁的條目是寫死的 HTML 字串,畫的時候再把連結換成帶信箱的那一個 */
function withPrivacyContact(html) {
  return String(html).split('href="privacy.html"').join('href="' + privacyHref() + '"');
}

const Privacy = {
  busy: false,

  /* 學生自己寫、而且帶 studentId 欄位的集合 */
  BY_STUDENT_ID: ['history', 'petChoices', 'rooms', 'arcade', 'arcadeBoard', 'blockWork',
                  'hwsubs', 'purchases', 'submissions', 'qanswers', 'skilluses'],
  /* 文件 id 就是 uid 的集合 */
  BY_UID_DOC: ['petChoices', 'rooms', 'arcade', 'arcadeBoard', 'blockWork'],
  /* 帶 uid 欄位的集合(有些舊文件沒有 studentId,靠 uid 補找) */
  BY_UID_FIELD: ['hwsubs', 'purchases', 'submissions', 'qanswers', 'skilluses'],
  /* 只用來找 uid,不刪 */
  UID_HINTS: ['tevents', 'tattempts'],

  /* 把一份班級資料(state,或存檔格式的 blob)裡關於這位學生的東西拿掉。
     兩種格式只差在分組:state 是 [[id…]],blob 是 [{ members: [id…] }]。
     回傳有沒有改到東西。 */
  scrub(o, sid) {
    if (!o || !sid) return false;
    let changed = false;
    const dropKey = obj => {
      if (obj && typeof obj === 'object' && Object.prototype.hasOwnProperty.call(obj, sid)) {
        delete obj[sid];
        changed = true;
      }
    };
    const filterArr = (key, keep) => {
      if (!Array.isArray(o[key])) return;
      const before = o[key].length;
      o[key] = o[key].filter(keep);
      if (o[key].length !== before) changed = true;
    };

    filterArr('students', s => !(s && s.id === sid));
    Object.values(o.attendance || {}).forEach(dropKey);
    Object.values(o.contactBook || {}).forEach(e => dropKey(e && e.studentNotes));
    (o.homework || []).forEach(hw => { dropKey(hw && hw.submissions); dropKey(hw && hw.paid); });
    filterArr('shopHistory', h => !(h && h.studentId === sid));
    filterArr('pickerHistory', id => id !== sid);
    filterArr('pickerLastResult', x => !(x === sid || (x && x.id === sid)));
    dropKey(o.quizResults);   // 封存區(archives)的格式:{ 學號: {...} }

    const fixGroups = list => (list || []).forEach(g => {
      const arr = Array.isArray(g) ? g : (g && g.members);
      if (!Array.isArray(arr)) return;
      for (let i = arr.length - 1; i >= 0; i--) {
        if (arr[i] === sid) { arr.splice(i, 1); changed = true; }
      }
    });
    fixGroups(o.currentGroups);
    (o.groupSets || []).forEach(gs => fixGroups(gs && gs.groups));

    const fixGrid = l => {
      if (!l || !l.grid) return;
      Object.keys(l.grid).forEach(k => {
        if (l.grid[k] === sid) { delete l.grid[k]; changed = true; }
      });
    };
    (o.seatingLayouts || []).forEach(fixGrid);
    fixGrid(o.currentLayout);

    return changed;
  },

  /* 雲端上要刪的文件。回傳 { refs: Map(path → ref), uids: Set } */
  async collectCloud(classId, sid) {
    const cls = Cloud.db.collection('classes').doc(classId);
    const refs = new Map();
    const uids = new Set();
    const add = ref => refs.set(ref.path, ref);

    add(cls.collection('mine').doc(sid));

    for (const name of this.BY_STUDENT_ID) {
      const snap = await cls.collection(name).where('studentId', '==', sid).get();
      snap.docs.forEach(d => {
        add(d.ref);
        const u = d.data().uid;
        if (u) uids.add(u);
      });
    }
    for (const name of this.UID_HINTS) {
      const snap = await cls.collection(name).where('studentId', '==', sid).limit(20).get();
      snap.docs.forEach(d => { const u = d.data().uid; if (u) uids.add(u); });
    }

    for (const uid of uids) {
      this.BY_UID_DOC.forEach(name => add(cls.collection(name).doc(uid)));
      for (const name of this.BY_UID_FIELD) {
        const snap = await cls.collection(name).where('uid', '==', uid).get();
        snap.docs.forEach(d => add(d.ref));
      }
    }
    return { refs, uids };
  },

  /* 每日快照與舊學期封存裡的他。只改真的有他的那幾份。 */
  async scrubBackups(classId, sid) {
    const cls = Cloud.db.collection('classes').doc(classId);
    let n = 0;

    const backups = await cls.collection('backups').get();
    for (const d of backups.docs) {
      const blob = d.data().blob;
      if (!this.scrub(blob, sid)) continue;
      await d.ref.update({ blob, studentCount: (blob.students || []).length });
      n++;
    }

    const archives = await cls.collection('archives').get();
    for (const d of archives.docs) {
      const data = d.data();
      if (!this.scrub(data, sid)) continue;
      await d.ref.set(data);
      n++;
    }
    return n;
  },

  /* ---------- 畫面 ---------- */

  renderPanel() {
    const box = document.getElementById('privacyBox');
    if (!box) return;
    const list = (state.students || []).slice().sort((a, b) =>
      (Number(a.seatNumber) || 999) - (Number(b.seatNumber) || 999));
    box.innerHTML = `
      <div style="display:flex; gap:10px; flex-wrap:wrap; align-items:center; margin-bottom: 8px;">
        <label for="privacyContactInput" style="font-size: 13px;">家長聯絡信箱</label>
        <input id="privacyContactInput" type="email" class="ai-form-select" style="max-width: 260px;"
               placeholder="例如 teacher@school.edu.tw"
               value="${escapeHtml(state.privacyContact || '')}" />
        <button class="btn btn-ghost btn-small" onclick="Privacy.saveContact()">儲存</button>
        <button class="btn btn-ghost btn-small" onclick="Privacy.copyLink()">複製給家長的連結</button>
      </div>
      <div class="text-muted" style="font-size: 12px; line-height: 1.9; margin-bottom: 12px;">
        ✦ 給家長看的說明:<a href="${privacyHref()}" target="_blank" rel="noopener">隱私說明</a>
          (存了哪些資料、誰看得到、怎麼刪除)。上面填的信箱會顯示在這個班的隱私說明裡,
          家長和學生要問或要求刪資料時就寫信給你;不填的話會寫「請告訴班級導師」。<br>
        ✦ 學生轉出、畢業或家長要求時,用下面這顆把他的資料整個刪掉,也會從每日快照和封存裡拿掉。
          刪掉之後救不回來。<br>
        ✦ 只從名單拿掉的話,他的守護獸房間、遊戲進度、作答等資料還會留在雲端。
      </div>
      <div style="display:flex; gap:10px; flex-wrap:wrap; align-items:center;">
        <span>要刪資料的學生</span>
        <select id="privacyStudent" class="ai-form-select" style="max-width: 240px;">
          <option value="">— 選擇學生 —</option>
          ${list.map(s => `<option value="${escapeHtml(s.id)}">${
            escapeHtml((s.seatNumber ? s.seatNumber + ' ' : '') + s.name)}</option>`).join('')}
        </select>
        <button class="btn btn-ghost btn-small" onclick="Privacy.eraseSelected()"
                style="border-color: var(--sick-ink); color: var(--sick-ink);"
                ${this.busy ? 'disabled' : ''}>刪除這位學生的所有資料</button>
      </div>
    `;
  },

  saveContact() {
    const el = document.getElementById('privacyContactInput');
    const v = (el && el.value || '').trim();
    if (v && !privacyContactOk(v)) { toast('信箱格式不對,再檢查一下'); return; }
    state.privacyContact = v;
    save();   // 存檔後會跟著更新公開名冊,學生端的隱私說明連結就會帶上這個信箱
    toast(v ? '已儲存聯絡信箱' : '已清除聯絡信箱');
    this.renderPanel();
  },

  async copyLink() {
    const href = new URL(privacyHref(), location.href).href;
    try {
      await navigator.clipboard.writeText(href);
      toast('已複製隱私說明的連結');
    } catch (e) {
      prompt('複製這個連結給家長:', href);
    }
  },

  eraseSelected() {
    const sel = document.getElementById('privacyStudent');
    const id = sel && sel.value;
    if (!id) { toast('先選一位學生'); return; }
    this.erase(id);
  },

  async erase(sid) {
    if (this.busy) return;
    const s = (state.students || []).find(x => x.id === sid);
    if (!s) { toast('找不到這位學生'); return; }

    if (!confirm(
      `要刪除「${s.name}」的所有資料嗎?\n\n` +
      `會刪掉:名單、積分與歷程、測驗與作答、作業繳交紀錄、出缺席與聯絡簿備註、` +
      `守護獸與房間、徽章、遊戲進度、積木作品、兌換紀錄,也會從每日快照和封存裡拿掉。` +
      `刪完之後他就登不進這個班。\n\n` +
      `不會刪:蜂巢戰紀這一輪的作答紀錄(重開戰局時清)、雲端硬碟裡的作業檔、` +
      `他的 Google 登入檔(要到 Firebase 後台刪)。\n\n` +
      `刪掉之後救不回來。`
    )) return;

    const typed = prompt(`請輸入學生的姓名「${s.name}」確認刪除:`);
    if (typed === null) return;
    if (typed.trim() !== String(s.name).trim()) { toast('姓名不一樣,沒有刪除'); return; }

    this.busy = true;
    this.renderPanel();
    try {
      let cloudDocs = 0, scrubbed = 0;
      if (isCloudMode() && state.classId) {
        toast('刪除中…');
        const classId = state.classId;
        // 1. 先把還沒送出的存檔送出去,免得等一下被舊的那一份蓋回來
        await flushCloudSave();
        // 2. 雲端上的個別文件
        const { refs } = await this.collectCloud(classId, sid);
        cloudDocs = await Cloud.deleteRefs(refs.values());
        // 3. 每日快照與封存
        scrubbed = await this.scrubBackups(classId, sid);
      }

      // 4. 主文件(最後才動,中途失敗的話學生還在名單上,可以再按一次)
      const email = s.email;
      this.scrub(state, sid);
      if (state.selectedStudentId === sid) state.selectedStudentId = null;
      save();
      renderAll();

      if (isCloudMode() && state.classId) {
        await flushCloudSave();
        // 5. 名冊索引:不清的話他登入還會看到這個班
        if (email) await Cloud.removeFromRosterIndex(state.classId, [email]);
        await Cloud.syncRosterIndex(state.classId, state.className, state.students);
        /* 剛剛那次存檔之前如果有別的存檔插隊(老師同時在加分),
           mine/{學號} 可能又被寫回來一份。名單上已經沒有他了,再刪一次就不會再回來。 */
        await Cloud.deleteRefs([Cloud.db.collection('classes').doc(state.classId)
          .collection('mine').doc(sid)]);
      }

      toast(`✦ 已刪除「${s.name}」的資料` +
            (cloudDocs || scrubbed ? `(雲端 ${cloudDocs} 份、快照與封存 ${scrubbed} 份)` : ''));
    } catch (e) {
      console.error('[隱私] 刪除學生資料失敗:', e);
      toast('刪到一半失敗了:' + (e.message || e.code) + ' —— 學生還在名單上,可以再按一次接著刪');
    } finally {
      this.busy = false;
      this.renderPanel();
    }
  }
};
