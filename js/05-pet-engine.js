/* ============================================
   寵物養成核心邏輯
============================================ */
const PetEngine = {
  // 計算寵物當前階段
  getStage(totalPoints) {
    for (let i = STAGE_THRESHOLDS.length - 1; i >= 0; i--) {
      if (totalPoints >= STAGE_THRESHOLDS[i]) return i;
    }
    return 0;
  },
  
  // 計算下一階段所需積分
  getNextStageInfo(totalPoints) {
    const stage = this.getStage(totalPoints);
    if (stage >= STAGE_THRESHOLDS.length - 1) {
      return { isMax: true, current: totalPoints, needed: 0 };
    }
    const currentThreshold = STAGE_THRESHOLDS[stage];
    const nextThreshold = STAGE_THRESHOLDS[stage + 1];
    return {
      isMax: false,
      stage,
      nextStage: stage + 1,
      currentInStage: totalPoints - currentThreshold,
      neededInStage: nextThreshold - currentThreshold,
      progress: ((totalPoints - currentThreshold) / (nextThreshold - currentThreshold)) * 100
    };
  },
  
  // 計算健康狀態:基於最近被發分的天數
  getHealth(student) {
    if (!student.lastPointTime) return 'healthy';
    const daysSince = (Date.now() - student.lastPointTime) / (1000 * 60 * 60 * 24);
    if (daysSince > 7) return 'sick';
    if (daysSince > 3) return 'mild';
    return 'healthy';
  },
  
  // 取得當前圖示。
  // assets/pets/ 有對應的 PNG 就用圖,沒有就退回 emoji。
  // 用 onerror 判斷而不是預先檢查檔案,因為前端無法同步得知檔案存不存在,
  // 這樣老師也可以一次只上傳幾張,沒上傳的維持 emoji。
  getIcon(student) {
    if (!student.pet) return '❓';
    const stage = this.getStage(student.totalPoints);
    const emoji = STAGE_ICONS[student.pet][stage];
    const src = `${ART_BASE}pets/${student.pet}-${STAGE_KEYS[stage]}.png`;
    return `<img class="pet-img" src="${src}" alt="${emoji}" loading="lazy"
      onerror="this.outerHTML='<span class=&quot;pet-emoji&quot;>${emoji}</span>'">`;
  },

  // 圖片的路徑(房間那邊要的是路徑,不是一整段 HTML)
  getImageSrc(student) {
    if (!student.pet) return '';
    return `${ART_BASE}pets/${student.pet}-${STAGE_KEYS[this.getStage(student.totalPoints)]}.png`;
  },

  /* 選守護獸的畫面(老師幫學生選的彈窗、學生自己選,兩邊共用)。
     一次擺 120 隻太多,所以先選系列(上面一排分頁)、再選這個系列裡的一隻。
     卡片放守護神獸那一階的圖 —— 讓孩子看到牠最後會長成什麼樣子;圖載不到就用 emoji。
     pickFn / seriesFn 是點下去要呼叫的函式名稱(字串),例如 'StudentApp.pickPet' */
  pickerHtml(selectedId, seriesId, pickFn, seriesFn) {
    const sel = PET_SPECIES.find(p => p.id === selectedId);
    const series = PET_SERIES.filter(s => PET_SPECIES.some(p => p.series === s.id));
    const info = series.find(s => s.id === seriesId) ||
                 series.find(s => sel && s.id === sel.series) || series[0];
    const tabs = series.map(s => {
      const on = s.id === info.id;
      const n = PET_SPECIES.filter(p => p.series === s.id).length;
      return `<button type="button" class="pet-series-tab ${on ? 'active' : ''}" role="tab"
                aria-selected="${on}" data-series="${s.id}" onclick="${seriesFn}('${s.id}')">
                ${escapeHtml(s.name)}<span class="pet-series-count">${n}</span></button>`;
    }).join('');
    const cards = PET_SPECIES.filter(p => p.series === info.id).map(p => `
      <div class="pet-choice ${p.id === selectedId ? 'selected' : ''}" data-pet-id="${p.id}"
           onclick="${pickFn}('${p.id}')">
        <div class="pet-choice-icon"><img src="${ART_BASE}pets/${p.id}-guardian.png" alt="" loading="lazy"
             onerror="this.replaceWith(document.createTextNode('${p.icon}'))"></div>
        <div class="pet-choice-name">${escapeHtml(p.name)}</div>
        <div class="pet-choice-desc">${escapeHtml(p.desc)}</div>
      </div>`).join('');
    /* 這個班有開遊戲大廳,才說明系列在遊戲裡的加成(沒開的班講了只會讓人困惑) */
    const gb = this.arcadeOn() && PET_SERIES_GAME[info.id];
    const game = gb ? `<div class="pet-series-game">🎮 在遊戲大廳「${escapeHtml(gb.game)}」裡,${escapeHtml(info.name)}系列有
      <strong>${escapeHtml(gb.name)}</strong>:${escapeHtml(gb.text)}</div>` : '';
    return `<div class="pet-series-tabs" role="tablist">${tabs}</div>
      <div class="pet-series-desc">${escapeHtml(info.desc)}</div>${game}
      <div class="pet-choice-grid">${cards}</div>`;
  },

  /* 學生端讀的是公開名單帶來的設定(StudentApp.arcadeCfg),老師端讀 state.arcade */
  arcadeOn() {
    if (typeof StudentApp !== 'undefined' && StudentApp.arcadeCfg) return !!StudentApp.arcadeCfg.enabled;
    return typeof state !== 'undefined' && !!(state.arcade && state.arcade.enabled);
  },

  // 純 emoji 版本,用於無法放圖片的場合(例如 alert、匯出的文字報表)
  getEmoji(student) {
    if (!student.pet) return '❓';
    return STAGE_ICONS[student.pet][this.getStage(student.totalPoints)];
  },
  
};
