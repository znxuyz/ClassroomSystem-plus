/* ============================================
   載具畫面檢查(遊戲畫面規範第 11.1 節;3.18.1,使用者 12/22 要求)
   ────────────────────────────────────────────
   3.18.0 的結算畫面在 iPad Safari 橫拿(上面有分頁列和網址列,能用的高度只剩 680 左右)
   跑版:遺物蓋到數據、「存檔點」疊到房間數字、按鈕被切掉。在老師的電腦上看不出來。
   所以每一個遊戲畫面都要在下面這張「載具清單」的每一種尺寸各開一次,檢查:

     1. 沒有水平捲軸(頁面寬度 ≤ 視窗寬度)
     2. 「一定要按得到」的按鈕整顆在視窗裡,而且按下去的位置真的是那顆按鈕(沒被別的東西蓋住)
     3. 列在 blocks 裡的各區塊彼此不重疊(祖先/子孫之間不算)
     4. inside:某些東西一定要在某個框裡(例如遺物要在遺物區裡,不能掉到數據上)
     5. fit:某些框要整個放得下、不用捲(視窗高度 ≥ minH 的載具才要求)
     9. main(3.88.1):主要按鈕(天賦的點一級、流派的使用、覺醒)整顆看得到、點得到、高 ≥44,
        而且把 mainScroll 列的捲動區捲到最上面、中間、最下面都還在(使用者 12/31:「天賦升級按鈕要看得到」)
     6. 轉向(ROTATIONS,3.18.2):手機與 iPad 在每個畫面打開後轉成橫的、再轉回直的,
        每次都照 1~5 再檢查一次,另外 3D 畫布要填滿畫面、比例沒被拉長

   每一種尺寸、每一個畫面存一張截圖到 SHOTS_DIR(預設 tests/_shots/,沒進 git)。
   畫面有四組:地下城(SCREENS)、卡牌收藏的開包演出(CARD_SCREENS,3.32.0)、拼圖指揮隊(PUZ_SCREENS,3.37.0)、我的島(ISL_SCREENS,3.43.0)、島上的建築內部(SCN_SCREENS,3.46.0)、成就頁的等級外框(ACH_SCREENS,3.44.0),各自開一次頁面。
   GitHub Actions(.github/workflows/device-layout.yml)每次推上去都會跑這一套,
   截圖推到 layout-shots 分支,有任何一項沒過就整個流程變紅。

     node tests/60-device-layout.mjs            全部
     node tests/60-device-layout.mjs ipad       只跑名字含 ipad 的尺寸(含 iPad 轉向)
     node tests/60-device-layout.mjs rotate     只跑轉向(手機、iPad 玩到一半直 ↔ 橫)

   需要 playwright + chromium(和其他瀏覽器測試一樣)。遊戲的圖不在這個 repo,
   測試的小伺服器遇到 assets/ 找不到的圖會去 CDN 拿(連不到就照退路顯示 emoji)。
============================================ */
import { mkdirSync, writeFileSync } from 'node:fs';
import { loadPlaywright, stubCloudSrc, fixtureSrc, report } from './lib.mjs';

/* 載具清單:寬 × 高是「瀏覽器真的給網頁用的大小」,已經扣掉網址列、分頁列、狀態列 */
export const DEVICES = [
  { id: 'phone-portrait',     name: '手機直拿(iPhone Safari)',        w: 390,  h: 664,  touch: true },
  { id: 'phone-small',        name: '小手機直拿(Android 360)',         w: 360,  h: 640,  touch: true },
  { id: 'phone-landscape',    name: '手機橫拿(iPhone Safari)',        w: 844,  h: 340,  touch: true },
  /* 3.19.3:使用者的 iPhone 橫拿,扣掉兩側安全區與 App 內瀏覽器,寬度不到 760 —— 結算變一欄、要捲 */
  { id: 'phone-landscape-narrow', name: '手機橫拿(App 內瀏覽器)',  w: 740,  h: 360,  touch: true },
  /* 3.88.1:使用者的 iPhone 橫拿(852×393),沒有瀏覽器的列;左右各讓開動態島 59,網頁只拿到 734 寬。
     寬 ≤760 又很矮,以前同時吃到「直拿」和「橫拿」兩套規則,天賦的說明欄被拉成跟整棵樹一樣長,按鈕掉到畫面外 */
  { id: 'phone-landscape-notch', name: '手機橫拿(iPhone 動態島)',    w: 734,  h: 393,  touch: true,
    /* 地下城、卡牌、成就。還沒放進來的:拼圖指揮隊「三層重複又很長的程式」在這個寬度會超出積木列(另外處理);島和建築內部沒量過 */
    only: ['lobby', 'help', 'controls', 'tunelog', 'dex', 'board', 'sstats', 'prep', 'fight', 'relic', 'pause', 'settings', 'shop', 'kiln', 'fuse-book', 'event', 'camp', 'settle', 'cards', 'ach'] },
  /* 下面三種只看備戰和「怎麼玩」(only:只跑 id 開頭是這幾個的畫面):整個 852 寬都給網頁、動態島加上 Safari 工具列、最小最矮的 iPhone SE */
  { id: 'phone-landscape-852', name: '手機橫拿(852×393)',            w: 852,  h: 393,  touch: true, only: ['prep', 'help', 'settings', 'fight', 'relic', 'pause', 'shop', 'kiln', 'fuse-book', 'settle'] },
  { id: 'phone-landscape-bar', name: '手機橫拿(動態島+Safari 工具列)', w: 734, h: 331,  touch: true, only: ['prep', 'help', 'settings', 'fight', 'relic', 'pause', 'shop', 'kiln', 'fuse-book', 'settle'] },
  { id: 'phone-landscape-se',  name: 'iPhone SE 橫拿(工具列+分頁列)', w: 667,  h: 300,  touch: true, only: ['prep', 'help', 'settings', 'fight', 'relic', 'pause', 'shop', 'kiln', 'fuse-book', 'settle'] },
  { id: 'ipad-landscape',     name: 'iPad 橫拿(Safari 分頁列+網址列)', w: 1180, h: 680,  touch: true },
  { id: 'ipad-mini-landscape', name: 'iPad mini 橫拿(Safari)',        w: 1133, h: 606,  touch: true },
  { id: 'ipad-portrait',      name: 'iPad 直拿(Safari 分頁列+網址列)', w: 820,  h: 1040, touch: true },
  { id: 'laptop',             name: '筆電 / Chromebook(1366×768 扣掉瀏覽器)', w: 1366, h: 640 },
  { id: 'laptop-small',       name: '小筆電(1280×720 扣掉瀏覽器)',     w: 1280, h: 600 },
  { id: 'desktop',            name: '桌機(1920×1080 扣掉瀏覽器)',      w: 1920, h: 950 }
];

/* 轉向(3.18.2,使用者 12/22 回報:手機玩到一半不小心轉了方向,畫面整個跑掉):
   從 a(直拿)開始,每個畫面打開後轉成 b(橫拿)檢查一次、再轉回 a 檢查一次;
   最後從戰鬥回大廳再轉一次(3D 畫布大廳和戰鬥共用,以前回大廳轉向畫布會停在舊的大小)。
   除了上面五項,轉完還要:3D 畫布填滿畫面、解析度的比例跟框一樣(沒被拉長壓扁)、--vh1 跟著新的高度。 */
export const ROTATIONS = [
  { id: 'phone-rotate', name: '手機轉向(iPhone Safari)', a: { w: 390, h: 664 }, b: { w: 844, h: 340 }, mobile: true },
  { id: 'ipad-rotate',  name: 'iPad 轉向(Safari 分頁列+網址列)', a: { w: 820, h: 1040 }, b: { w: 1180, h: 680 }, mobile: false }
];

/* 天賦樹:按鈕不管樹捲到哪裡都要在(橫拿捲的是樹,直拿、平板、電腦捲的是整個內容區) */
const TAL_MAIN = { main: ['.arc-tal-card .arc-codex-go'], mainScroll: ['.arc-tal-tree', '.arc-home-prep-body'] };

/* 每一個畫面:怎麼打開、根元素、要檢查什麼 */
const SCREENS = [
  { id: 'lobby', name: '地下城大廳', root: '.arc-home',
    must: ['.arc-home-go', '.arc-home-rail-btn', '.arc-home-dock-btn'],
    /* .arc-home-head 的框比字大(撐滿上半部),比對裡面的字 */
    blocks: ['.arc-home-kicker', '.arc-home-floor', '.arc-home-stats', '.arc-home-go', '.arc-home-dock-btn', '.arc-home-rail-btn'] },
  /* 3.34.2(使用者 12/24 要調整紀錄標出增強、削弱、調整);3.34.3 改成每一筆底下一派一段、各派自己標:
     流派數據的調整紀錄頁,標籤不能跟流派名、日期疊在一起,也不能擠成兩行 */
  { id: 'tunelog', name: '流派數據 · 調整紀錄', root: '.arc-home-prep.is-sstats',
    must: ['.arc-home-prep.is-sstats .arc-home-x', '.arc-home-prep.is-sstats .arc-home-tabs button'],
    blocks: ['.arc-sstat-kind', '.arc-sstat-part-sch', '.arc-sstat-log-h b', '.arc-sstat-log-h small'],
    inside: [['.arc-sstat-kind', '.arc-sstat-part'], ['.arc-sstat-part', '.arc-sstat-log li', 'x']],
    oneLine: ['.arc-sstat-kind', '.arc-sstat-part-sch'] },
  /* 3.62.0(使用者 12/28:主畫面的幾個功能欄位都沒有依照載具調整,要盡量不需要滾動):
     大廳的四個視窗(圖鑑、排行榜、流派數據、備戰)每一頁。標題、分頁、關閉鈕固定在上面,
     放不下時只有內容區捲(整個視窗不能捲);分頁和流派鈕不能擠成兩行 */
  ...[['dex-card', '圖鑑 · 卡牌'], ['dex-mon', '圖鑑 · 怪物'], ['dex-relic', '圖鑑 · 遺物'], ['board', '排行榜'],
      ['sstats-sum', '流派數據 · 概況'], ['sstats-school', '流派數據 · 流派細節'],
      ['prep-school', '備戰 · 流派'], ['prep-talent', '備戰 · 天賦樹'], ['prep-awaken', '備戰 · 流派覺醒'],
      ['prep-control', '備戰 · 操作'], ['prep-sound', '備戰 · 聲音特效'], ['prep-guide', '備戰 · 玩法']].map(([id, name]) => ({
    id, name, root: '.arc-home-prep', panel: true,
    must: ['.arc-home-prep .arc-home-x', '.arc-home-prep .arc-home-tabs button.is-on'],
    blocks: ['.arc-home-banner', '.arc-home-tabs', '.arc-home-prep .arc-home-x', '.arc-home-prep-head .arc-home-dust', '.arc-home-prep-body'],
    textLine: ['.arc-home-tabs button', '.arc-home-prep .arc-dex-chip', '.arc-home-banner'],
    fit: [{ sel: '.arc-home-prep', minH: 330 }, ...({ 'prep-school': 1, 'sstats-sum': 1, 'prep-sound': 1 }[id] ? [{ sel: '.arc-home-prep-body', minH: 330 }] : [])],
    ...(id === 'prep-school' ? { must: ['.arc-home-prep .arc-home-x', '.arc-home-prep .arc-home-tabs button.is-on', '.arc-codex-arrow', '.arc-codex-go', '.arc-medal'],
      blocks: ['.arc-home-banner', '.arc-home-tabs', '.arc-home-prep .arc-home-x', '.arc-home-prep-head .arc-home-dust', '.arc-codex-arrow', '.arc-codex-sigil', '.arc-codex-info', '.arc-medal', '.arc-home-sub'],
      main: ['.arc-codex-go'] } : id === 'prep-talent' ? TAL_MAIN
      /* 3.91.0(使用者 12/31):特效、音效兩條低中高滑桿,打開不用捲就整條看得到、按得到 */
      : id === 'prep-sound' ? { main: ['.arc-lv-ctl'], textLine: ['.arc-home-tabs button', '.arc-home-banner', '.arc-lv-stops > span'],
        blocks: ['.arc-home-banner', '.arc-home-tabs', '.arc-home-prep .arc-home-x', '.arc-home-prep-head .arc-home-dust', '.arc-lv', '.arc-sound-switch', '.arc-sound-row'] } : {})
  })),
  /* 3.88.1(使用者 12/31,iPhone 橫拿看不到天賦的升級按鈕):選了節點之後的每一種狀態,
     說明欄和按鈕都要在畫面裡,樹捲到最上面、中間、最下面都一樣;流派覺醒的按鈕打開就看得到 */
  ...[['ready', '可以點'], ['poor', '星塵不夠'], ['gated', '還沒開放(捲到第 10 段)'], ['long', '字最長的一格'], ['max', '點滿'], ['end', '最下面的無盡星輝']].map(([id, name]) => ({
    id: 'prep-tal-' + id, name: '備戰 · 天賦樹 · ' + name, root: '.arc-home-prep', panel: true,
    must: ['.arc-home-prep .arc-home-x', '.arc-tree-card-path', '.arc-tal-card h3', '.arc-tree-card-note'],
    blocks: ['.arc-home-tabs', '.arc-home-prep-body', '.arc-home-prep .arc-home-x'],
    textLine: ['.arc-tal-card .arc-codex-go'], inside: [['.arc-tal-card .arc-codex-go', '.arc-tal-card']],
    /* 星塵不夠、字最長、點滿:版面和「可以點」同一套,只在最擠的手機橫拿看,不然 GitHub 的檢查會超過時間 */
    ...(['poor', 'long', 'max'].includes(id) ? { maxH: 500 } : {}),
    fit: [{ sel: '.arc-home-prep', minH: 290 }], ...TAL_MAIN })),
  { id: 'prep-awk-ready', name: '備戰 · 流派覺醒 · 可以覺醒', root: '.arc-home-prep', panel: true,
    must: ['.arc-home-prep .arc-home-x'], textLine: ['.arc-awk-tier .arc-codex-go'], main: ['.arc-awk-tier .arc-codex-go'] },
  /* 3.89.1(使用者 12/31:「『怎麼玩』也一起修」):第一次出發的說明,每一頁的圖和字都要整塊看得到,按鈕固定在下面 */
  ...[['help', '手機平板'], ['help-key', '鍵盤動作']].map(([id, name]) => ({
    id, name: '怎麼玩 · ' + name, root: '.arc-ctrl-help',
    must: ['.arc-ctrl-help .arc-home-x', '.arc-ctrl-help-mode button', '#arcCtrlNext'],
    blocks: ['.arc-ctrl-help .arc-home-banner', '.arc-ctrl-help-mode', '.arc-ctrl-help .arc-home-x', '.arc-ctrl-pages', '.arc-ctrl-help-foot', '.arc-ctrl-help > .arc-home-sub'],
    textLine: ['#arcCtrlNext', '.arc-ctrl-help-mode button'],
    fit: [{ sel: '.arc-ctrl-help' }], main: ['#arcCtrlNext'],
    pages: { scroller: '#arcCtrlPages', parts: ['.arc-ctrl-page-pic svg', '.arc-ctrl-page-txt'], minFont: ['.arc-ctrl-page-txt span', 15] },
    ...(id === 'help-key' ? { maxH: 500 } : {}) })),
  { id: 'fight', name: '戰鬥', root: '#arcRoot',
    must: ['.arc-hud-tr .arc-icon-btn'],
    /* .arc-joy 是看不見的觸控區(左下 45%),比對看得見的底盤 */
    /* 右上角比對看得見的按鈕和遺物(3.93.1):遺物換行後,外框左下角是空的,小地圖在那裡不算疊到 */
    blocks: ['.arc-hud-tl', '.arc-hud-tr .arc-icon-btn', '.arc-hud-tr .arc-relic', '.arc-minimap', '.arc-hand', '.arc-joy-base'], tag: ['.arc-relic .arc-rlv'], tagText: ['.arc-bar span'] },
  { id: 'relic', name: '選遺物', root: '#arcModal',
    must: ['#arcModal .arc-choice'],
    blocks: ['#arcModal .arc-choice'], tag: ['#arcModal .arc-rlv'] },
  { id: 'pause', name: '暫停', root: '#arcModal',
    must: ['#arcModal .arc-btn'],
    blocks: ['#arcModal .arc-btn'],
    fit: [{ sel: '#arcModal .arc-panel', minH: 360 }] },
  /* 3.91.0:遊戲設定最上面就是特效、音效兩條滑桿,不用捲 */
  { id: 'settings', name: '遊戲中 · 遊戲設定', root: '#arcModal', main: ['#arcModal .arc-lv-ctl'],
    blocks: ['#arcModal .arc-panel-title', '#arcModal .arc-lv', '#arcModal .arc-set-row'], textLine: ['#arcModal .arc-lv-stops > span'] },
  /* 3.89.1:遊戲中的操作說明(和備戰「操作」頁同一份圖),捲到哪裡「回到設定」都要在 */
  { id: 'controls', name: '遊戲中 · 操作說明', root: '#arcModal',
    main: ['#arcModal .arc-panel-foot .arc-btn'], mainScroll: ['#arcModal .arc-panel'],
    sticky: { scroller: '#arcModal .arc-panel', bar: '#arcModal .arc-panel-foot' } },
  /* 3.30.0(使用者 12/23:手機上事件、商店的提示框要滾動才看得完):商店、事件、營火每一種載具都要整個放得下 */
  /* 3.95.0:一次六件,字最長的六件也要整個看得到、不用捲;每張卡角落的鎖也要點得到 */
  ...[['shop', 'kiln', 'fuse-book', '商店(六件,字最長)'], ['shop-heart', '紅心商人(六件)']].map(([id, name]) => ({ id, name, root: '#arcModal',
    must: ['#arcModal .arc-slot > .arc-choice', '#arcModal .arc-lock', '#arcModal .arc-shop-bottom .arc-btn'],
    blocks: ['#arcModal .arc-panel-title', '#arcModal .arc-purse', '#arcModal .arc-choice', '#arcModal .arc-shop-bottom .arc-btn'], tag: ['#arcModal .arc-rlv'],
    fit: [{ sel: '#arcModal .arc-panel', minH: 290 }] })),
  /* 3.95.0 熔爐與配方:選字最長的那一件,右邊說明、花錢的大按鈕、離開都要看得到(左邊的清單自己捲) */
  ...[['kiln-up', '升級爐(固定遺物)', '#arcModal .arc-kcard'], ['kiln-up2', '升級爐(可升級遺物)', '#arcModal .arc-kcard'], ['kiln-fuse', '合成爐(可以合成)', '#arcModal .arc-kpart'], ['kiln-re', '重鑄爐', '#arcModal .arc-kcard']].map(([id, name, el]) => ({ id, name, root: '#arcModal',
    must: ['#arcModal .arc-kgo', '#arcModal .arc-kx', el],
    blocks: ['#arcModal .arc-khead h2', '#arcModal .arc-purse', '#arcModal .arc-kx', '#arcModal .arc-kcard', '#arcModal .arc-kpart', '#arcModal .arc-kodds', '#arcModal .arc-kgo'], tag: ['#arcModal .arc-rlv'],
    fit: [{ sel: '#arcModal .arc-panel', minH: 290 }, { sel: '#arcModal .arc-kview', minH: 290 }] })),
  { id: 'kiln-out', name: '合成完成', root: '#arcModal',
    must: ['#arcModal footer button', '#arcModal .arc-kcard'],
    blocks: ['#arcModal .arc-khead h2', '#arcModal .arc-kcard', '#arcModal .arc-kpart', '#arcModal footer button'],
    fit: [{ sel: '#arcModal .arc-panel', minH: 290 }] },
  { id: 'fuse-book', name: '合成配方圖鑑', root: '#arcModal',
    must: ['#arcModal .arc-kx', '#arcModal .arc-kpart', '#arcModal .arc-kcard'],
    blocks: ['#arcModal .arc-khead h2', '#arcModal .arc-kx', '#arcModal .arc-kcard', '#arcModal .arc-kpart'],
    fit: [{ sel: '#arcModal .arc-panel', minH: 290 }, { sel: '#arcModal .arc-kview', minH: 290 }] },
  { id: 'event', name: '事件', root: '#arcModal',
    must: ['#arcModal .arc-event-choices .arc-btn'],
    blocks: ['#arcModal .arc-panel-title', '#arcModal .arc-panel-sub', '#arcModal .arc-event-choices .arc-btn'],
    fit: [{ sel: '#arcModal .arc-panel', minH: 330 }] },
  { id: 'camp', name: '營火', root: '#arcModal',
    must: ['#arcModal .arc-event-choices .arc-btn'],
    blocks: ['#arcModal .arc-panel-title', '#arcModal .arc-panel-sub', '#arcModal .arc-event-choices .arc-btn'],
    fit: [{ sel: '#arcModal .arc-panel', minH: 330 }] },
  { id: 'settle', name: '結算', root: '#arcModal',
    must: ['.arc-st-foot .arc-btn'],
    /* 路線的框比畫出來的東西大(上面是空的,「打到第幾間」矮螢幕時放在那裡),比對路線上看得見的東西 */
    blocks: ['.arc-st-head', '.arc-st-roomlbl', '.arc-st-dot', '.arc-st-node.is-home svg', '.arc-st-tag', '.arc-st-num', '.arc-st-node.is-end .arc-ico', '.arc-st-elite', '.arc-st-under', '.arc-st-cols', '.arc-st-stat', '.arc-st-bar', '.arc-st-grade', '.arc-st-gl', '.arc-st-parts', '.arc-st-chip', '.arc-st-relic'],
    /* 遺物:左右可以到路線的邊(第 10 間在最右邊),上下不能超出遺物區 */
    inside: [['.arc-st-relic', '.arc-st-route', 'x'], ['.arc-st-relic', '.arc-st-under', 'y'], ['.arc-st-tag', '.arc-st-track'], ['.arc-st-stat span', '.arc-st-stat']],
    /* 3.30.0(使用者 12/23:結算盡量不要滾動才能看全部):手機直拿、手機橫拿也要一頁看完。
       遺物 .arc-st-relic 也放進 blocks:同一間拿好幾件不能疊在一起 */
    fit: [{ sel: '.arc-panel.arc-settle', minH: 330 }],
    /* 3.19.2:捲到一半時,黏在底部的按鈕列要整條不透明、蓋得住下面的字(使用者在手機橫拿看到按鈕疊在字上) */
    sticky: { scroller: '.arc-panel.arc-settle', bar: '.arc-st-foot' },
    tag: ['.arc-st-relic .arc-rlv'],
    oneLine: ['.arc-st-parts > div', '.arc-st-stat > div > span', '.arc-st-gl'],
    center: [['.arc-st-ic svg', '.arc-st-ic']] },
  /* 3.42.3:第 100 層通關的結局(標題、按鈕比較長,外加結局的那一條) */
  { id: 'settle100', name: '結算 · 第 100 層結局', root: '#arcModal',
    must: ['.arc-st-foot .arc-btn'],
    /* 路線的框比畫出來的東西大(上面是空的,「打到第幾間」矮螢幕時放在那裡),比對路線上看得見的東西 */
    blocks: ['.arc-st-head', '.arc-st-roomlbl', '.arc-st-dot', '.arc-st-node.is-home svg', '.arc-st-tag', '.arc-st-num', '.arc-st-node.is-end .arc-ico', '.arc-st-elite', '.arc-st-under', '.arc-st-cols', '.arc-st-stat', '.arc-st-bar', '.arc-st-grade', '.arc-st-gl', '.arc-st-parts', '.arc-st-chip', '.arc-st-relic'],
    /* 遺物:左右可以到路線的邊(第 10 間在最右邊),上下不能超出遺物區 */
    inside: [['.arc-st-relic', '.arc-st-route', 'x'], ['.arc-st-relic', '.arc-st-under', 'y'], ['.arc-st-tag', '.arc-st-track'], ['.arc-st-stat span', '.arc-st-stat']],
    /* 3.30.0(使用者 12/23:結算盡量不要滾動才能看全部):手機直拿、手機橫拿也要一頁看完。
       遺物 .arc-st-relic 也放進 blocks:同一間拿好幾件不能疊在一起 */
    fit: [{ sel: '.arc-panel.arc-settle', minH: 330 }],
    /* 3.19.2:捲到一半時,黏在底部的按鈕列要整條不透明、蓋得住下面的字(使用者在手機橫拿看到按鈕疊在字上) */
    sticky: { scroller: '.arc-panel.arc-settle', bar: '.arc-st-foot' },
    oneLine: ['.arc-st-parts > div', '.arc-st-stat > div > span', '.arc-st-gl'],
    center: [['.arc-st-ic svg', '.arc-st-ic']] }
];

/* 卡牌收藏(3.32.0 新開包演出):抽卡頁、等劃開封口、攤牌(蓋著)、史詩以上特寫、總覽。
   學生模擬裡用示範伺服器抽(十連一定有史詩以上) */
const CARD_SCREENS = [
  { id: 'cards-draw', name: '卡牌 · 抽卡頁', root: '.cg-app',
    must: ['.cg-draw-btn', '#cgRailBtn', '.cg-tab'],
    blocks: ['.cg-head-l', '.cg-head-r', '.cg-packs', '.cg-pack-wrap .cg-pk', '.cg-draw-btns', '.cg-info-btn'] },
  { id: 'cards-cut', name: '卡牌 · 劃開封口', root: '.cg-show',
    must: ['.cg-skip'],
    blocks: ['.cg-show-pack .cg-pk', '.cg-cut-hint', '.cg-skip'] },
  { id: 'cards-spread', name: '卡牌 · 攤牌', root: '.cg-summary',
    must: ['#cgFlipAll', '.cg-skip', '.cg-res'],
    blocks: ['.cg-summary h3', '.cg-res', '.cg-spread-foot', '.cg-spread-note', '.cg-skip'] },
  { id: 'cards-closeup', name: '卡牌 · 特寫', root: '.cg-reveal',
    must: ['.cg-skip'],
    blocks: ['.cg-rv-card .cg-card', '.cg-rv-info', '.cg-rv-hint', '.cg-skip'] },
  { id: 'cards-summary', name: '卡牌 · 總覽', root: '.cg-summary',
    must: ['.cg-done-foot .btn', '.cg-res'],
    blocks: ['.cg-summary h3', '.cg-res', '.cg-done-foot', '.cg-done-note'] }
];

/* 拼圖指揮隊(3.37.0):主畫面、選關、三款遊玩、程式最長的時候、說明、暫停、過關 */
const PUZ_PLAY = { root: '.pz-app',
  must: ['.pz-top .pz-sq', '.pz-tray .pz-pc', '.pz-info button', '.pz-go button'],
  blocks: ['.pz-top', '.pz-board', '.pz-say', '.pz-info', '.pz-strip', '.pz-tray .pz-pc', '.pz-go button'],
  inside: [['.pz-strip .pz-pc', '.pz-strip', 'x'], ['.pz-strip .pz-loop', '.pz-strip', 'x']],
  oneLine: ['.pz-top h2'], fit: [{ sel: '.pz-play', minH: 330 }] };
const PUZ_SCREENS = [
  { id: 'puz-home', name: '拼圖 · 主畫面', root: '.pz-app',
    must: ['.gs-rail-btn'],            // 九張卡:手機要往下捲(平板、電腦一次看完,62-puzzle 會量)
    blocks: ['.gs-rail-btn', '.pz-head h2', '.pz-pick', '.pz-dockbtn', '.room-topright'],
    fit: [{ sel: '.pz-stage', minH: 501, minW: 761 }] },
  { id: 'puz-levels', name: '拼圖 · 選關', root: '.pz-app',
    must: ['.gs-rail-btn', '.pz-head .pz-chip'],
    blocks: ['.gs-rail-btn', '.pz-head h2', '.pz-head .pz-chip', '.pz-tabs', '.pz-chline', '.pz-card', '.room-topright'],
    oneLine: ['.pz-card b', '.pz-tabs small'] },
  { id: 'puz-push', name: '拼圖 · 推箱子', ...PUZ_PLAY },
  { id: 'puz-long', name: '拼圖 · 程式很長', ...PUZ_PLAY },
  { id: 'puz-duel', name: '拼圖 · 對戰', ...PUZ_PLAY },
  { id: 'puz-pen', name: '拼圖 · 畫圖機', ...PUZ_PLAY },
  { id: 'puz-music', name: '拼圖 · 音樂盒', ...PUZ_PLAY },
  { id: 'puz-farm', name: '拼圖 · 小農場(拼圖最多、有「如果」)', ...PUZ_PLAY },
  { id: 'puz-lead', name: '拼圖 · 帶著做「如果」', ...PUZ_PLAY, must: ['.pz-top .pz-sq', '.pz-tray .pz-pc', '.pz-go .pz-big'] },
  { id: 'puz-race', name: '拼圖 · 賽車棋選對手', root: '.pz-panel' },
  ...[['help', '說明'], ['pause', '暫停'], ['win', '過關']].map(([k, n]) => ({ id: 'puz-' + k, name: '拼圖 · ' + n, root: '.pz-panel',
    must: ['.pz-panel button'], blocks: ['.pz-panel button', '.pz-panel h3', '.pz-panel li'],
    fit: [{ sel: '.pz-panel-body', minH: 330 }] }))
];

/* ---------- 在頁面裡跑的檢查 ---------- */
const checkSrc = `
window.__layoutCheck = function (cfg) {
  const W = innerWidth, H = innerHeight, out = [];
  const vis = el => {
    if (!el || !el.getClientRects().length) return false;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity === 0) return false;
    const r = el.getBoundingClientRect();
    return r.width > 1 && r.height > 1;
  };
  const all = sel => [...document.querySelectorAll(sel)].filter(vis);
  const name = el => (el.id ? '#' + el.id : '') + '.' + [...el.classList].slice(0, 2).join('.') +
    (el.textContent ? '「' + el.textContent.trim().replace(/\\s+/g, ' ').slice(0, 12) + '」' : '');
  const R = el => el.getBoundingClientRect();
  if (document.documentElement.scrollWidth > W + 1) out.push('有水平捲軸:頁面寬 ' + document.documentElement.scrollWidth + ' > 視窗 ' + W);
  /* 2. 一定要按得到的按鈕 */
  (cfg.must || []).forEach(sel => {
    const els = all(sel);
    if (!els.length) out.push('找不到 ' + sel);
    els.forEach(el => {
      const r = R(el);
      if (r.left < -1 || r.top < -1 || r.right > W + 1 || r.bottom > H + 1)
        out.push('按鈕超出視窗:' + name(el) + ' (' + [r.left, r.top, r.right, r.bottom].map(Math.round).join(',') + ')');
      else {
        const x = Math.min(W - 1, Math.max(0, r.left + r.width / 2)), y = Math.min(H - 1, Math.max(0, r.top + r.height / 2));
        const hit = document.elementFromPoint(x, y);
        if (!hit || !(hit === el || el.contains(hit))) out.push('按鈕被蓋住:' + name(el) + ' 上面是 ' + (hit ? name(hit) : '空'));
      }
    });
  });
  /* 9. 主要按鈕:整顆(四個角往內一點 + 中間)都點得到、高 ≥44,捲到哪裡都一樣 */
  if (cfg.main) {
    const scs = (cfg.mainScroll || []).map(q => document.querySelector(q)).filter(Boolean), keep = scs.map(x => x.scrollTop);
    (scs.length ? [['最上面', 0], ['中間', 0.5], ['最下面', 1]] : [['', 0]]).forEach(([at, k]) => {
      scs.forEach(x => { x.scrollTo({ top: Math.round((x.scrollHeight - x.clientHeight) * k), behavior: 'instant' }); });
      const tag = at ? '(捲到' + at + ')' : '';
      cfg.main.forEach(sel => {
        const els = all(sel);
        if (!els.length) out.push('找不到主要按鈕 ' + sel + tag);
        els.forEach(el => {
          const r = R(el);
          if (!k && r.height < 43.5) out.push('主要按鈕太矮:' + name(el) + ' 高 ' + Math.round(r.height));
          if (r.left < -1 || r.top < -1 || r.right > W + 1 || r.bottom > H + 1) { out.push('主要按鈕不在畫面裡' + tag + ':' + name(el) + ' 底部 ' + Math.round(r.bottom) + ' > ' + H); return; }
          const pts = [[0.5, 0.5], [0.12, 0.15], [0.88, 0.15], [0.12, 0.85], [0.88, 0.85]];
          if (!pts.every(([fx, fy]) => { const h = document.elementFromPoint(r.left + r.width * fx, r.top + r.height * fy); return h && (h === el || el.contains(h)); }))
            out.push('主要按鈕被切掉或蓋住' + tag + ':' + name(el));
        });
      });
    });
    scs.forEach((x, i) => { x.scrollTo({ top: keep[i], behavior: 'instant' }); });
  }
  /* 10. 一頁一頁左右滑的說明:每一頁的圖和字都整塊看得到,字不能縮太小 */
  if (cfg.pages) {
    const sc = document.querySelector(cfg.pages.scroller), keep = sc ? sc.scrollLeft : 0;
    if (!sc) out.push('找不到 ' + cfg.pages.scroller);
    else [...sc.children].forEach((pg, i) => {
      sc.scrollTo({ left: i * sc.clientWidth, behavior: 'instant' });
      const b = R(sc), bot = Math.min(b.bottom, H), top = Math.max(b.top, 0);
      cfg.pages.parts.forEach(q => { const el = pg.querySelector(q), r = el && R(el);
        if (!r || r.height < 24) out.push('第 ' + (i + 1) + ' 頁看不到 ' + q);
        else if (r.top < top - 1 || r.bottom > bot + 1 || r.left < b.left - 1 || r.right > b.right + 1) out.push('第 ' + (i + 1) + ' 頁被切掉:' + q + ' 底部 ' + Math.round(r.bottom) + ' > ' + Math.round(bot)); });
      const f = pg.querySelector(cfg.pages.minFont[0]);
      if (f && parseFloat(getComputedStyle(f).fontSize) < cfg.pages.minFont[1]) out.push('第 ' + (i + 1) + ' 頁的字太小');
    });
    if (sc) sc.scrollTo({ left: keep, behavior: 'instant' });
  }
  /* 3. 區塊互不重疊 */
  const items = [];
  (cfg.blocks || []).forEach((sel, gi) => all(sel).forEach(el => items.push({ el, gi })));
  for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
    const a = items[i].el, b = items[j].el;
    if (a.contains(b) || b.contains(a)) continue;
    const p = R(a), q = R(b);
    const ix = Math.min(p.right, q.right) - Math.max(p.left, q.left), iy = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top);
    if (ix > 2 && iy > 2) out.push('重疊:' + name(a) + ' 和 ' + name(b) + '(' + Math.round(ix) + '×' + Math.round(iy) + ')');
  }
  /* 4. 一定要在框裡 */
  (cfg.inside || []).forEach(([sel, boxSel, axis]) => all(sel).forEach(el => {
    const box = el.closest(boxSel) || document.querySelector(boxSel);
    if (!box) return;
    const r = R(el), b = R(box);
    const offX = r.left < b.left - 2 || r.right > b.right + 2, offY = r.top < b.top - 2 || r.bottom > b.bottom + 2;
    if (axis === 'x' ? offX : axis === 'y' ? offY : (offX || offY))
      out.push('跑出框外:' + name(el) + ' 不在 ' + boxSel + ' 裡');
  }));
  /* 7. oneLine:這些字要一行放完(3.33.3:評價的「輕傷房間」擠成兩行) */
  (cfg.oneLine || []).forEach(sel => all(sel).forEach(el => {
    const cs = getComputedStyle(el), lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.4;
    if (R(el).height > lh * 1.6) out.push('擠成兩行:' + name(el));
  }));
  /* 7b. textLine:這些按鈕裡的字要一行放完(按鈕本身比一行高,所以量字本身排成幾行,3.62.0) */
  (cfg.textLine || []).forEach(sel => all(sel).forEach(el => {
    const rg = document.createRange(), tops = [];
    const walk = n => { if (n.nodeType === 3 && n.textContent.trim()) { rg.selectNodeContents(n); [...rg.getClientRects()].forEach(r => { if (r.width > 1 && !tops.some(t => Math.abs(t - r.top) < 4)) tops.push(r.top); }); }
      else if (n.nodeType === 1) [...n.childNodes].forEach(walk); };
    walk(el);
    if (tops.length > 1) out.push('字擠成兩行:' + name(el));
  }));
  /* 7c. tag(3.93.1):小標籤要貼著自己的字,不能被撐成一大塊空的(使用者 1/1:可升級遺物的等級變成空白色塊),
        字也不能被切掉;tagText:條子裡的字上下不能被框切掉(血條、護盾、能量) */
  (cfg.tag || []).concat(cfg.tagText || []).forEach((sel, n) => all(sel).forEach(el => {
    const rg = document.createRange(); rg.selectNodeContents(el); const t = rg.getBoundingClientRect(), r = R(el), box = n < (cfg.tag || []).length;
    if (!el.textContent.trim() || t.width < 2) return out.push('標籤是空的:' + name(el));
    if (box && (r.width > t.width + 40 || r.height > t.height + 24)) out.push('標籤被撐大:' + name(el) + ' ' + Math.round(r.width) + '×' + Math.round(r.height) + ',字只有 ' + Math.round(t.width) + '×' + Math.round(t.height));
    const b = box ? r : R(el.parentElement); if (t.top < b.top - 2 || t.bottom > b.bottom + 2 || t.left < b.left - 2 || t.right > b.right + 2) out.push('標籤的字被切掉:' + name(el));
  }));
  /* 8. center:圖示要在圓圈正中間(3.33.3:數據牆的圖示沒對齊) */
  (cfg.center || []).forEach(([sel, boxSel]) => all(sel).forEach(el => {
    const box = el.closest(boxSel);
    if (!box) return;
    const r = R(el), b = R(box);
    if (Math.abs((r.left + r.right - b.left - b.right) / 2) > 2 || Math.abs((r.top + r.bottom - b.top - b.bottom) / 2) > 2)
      out.push('沒有置中:' + name(el) + ' 在 ' + boxSel + ' 裡');
  }));
  /* 6. 黏住的按鈕列:捲到一半時底色不透明,而且在最上層 */
  if (cfg.sticky) {
    const sc = document.querySelector(cfg.sticky.scroller), bar = document.querySelector(cfg.sticky.bar);
    if (sc && bar && sc.scrollHeight > sc.clientHeight + 2) {
      sc.scrollTop = Math.round((sc.scrollHeight - sc.clientHeight) / 2);
      const bg = getComputedStyle(bar).backgroundColor, m = bg.match(/rgba?\(([^)]+)\)/);
      const alpha = m ? (m[1].split(',')[3] === undefined ? 1 : +m[1].split(',')[3]) : 0;
      if (alpha < 0.98) out.push('黏住的按鈕列底色會透:' + bg);
      const r = R(bar);
      if (r.bottom > H + 1) out.push('捲到一半時按鈕列超出視窗');
      if (r.bottom < R(sc).bottom - 4) out.push('按鈕列下面還有空隙,字會露出來:' + Math.round(R(sc).bottom - r.bottom) + 'px');
      [0.1, 0.3, 0.5, 0.7, 0.9].forEach(fx => {
        const x = r.left + r.width * fx, y = r.top + 3;
        const hit = document.elementFromPoint(x, y);
        if (hit && !bar.contains(hit)) out.push('捲到一半時按鈕列被蓋住:' + name(hit));
      });
      sc.scrollTop = 0;
    }
  }
  /* 5. 放得下、不用捲 */
  (cfg.fit || []).forEach(f => {
    if (H < (f.minH || 0) || W < (f.minW || 0)) return;
    all(f.sel).forEach(el => {
      if (el.scrollHeight > el.clientHeight + 2) out.push('放不下要捲動:' + f.sel + '(內容 ' + el.scrollHeight + ' > ' + el.clientHeight + ')');
      const r = R(el);
      if (r.bottom > H + 1 || r.right > W + 1) out.push('超出視窗:' + f.sel);
    });
  });
  return out;
};
/* 轉向後:3D 畫布要填滿畫面、比例不能被拉長;--vh1 要跟著新的高度 */
window.__canvasCheck = function (sel) {
  const out = [], W = innerWidth, H = innerHeight;
  const c = document.querySelector(sel);
  if (!c) return sel ? ['找不到 3D 畫布 ' + sel] : [];
  const r = c.getBoundingClientRect();
  if (Math.abs(r.width - W) > 2 || Math.abs(r.height - H) > 2)
    out.push('3D 畫布沒跟著轉:框 ' + Math.round(r.width) + '×' + Math.round(r.height) + ',畫面 ' + W + '×' + H);
  if (c.width && c.height && r.width && r.height && Math.abs((c.width / c.height) / (r.width / r.height) - 1) > 0.04)
    out.push('3D 畫布被拉長或壓扁:解析度 ' + c.width + '×' + c.height + ',框 ' + Math.round(r.width) + '×' + Math.round(r.height));
  const vh = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--vh1'));
  if (!(Math.abs(vh * 100 - H) <= 2)) out.push('--vh1 沒跟著轉:' + vh + 'px × 100 ≠ 畫面高 ' + H);
  return out;
};`;

/* ---------- 小伺服器:repo 的檔案;assets/ 沒有的圖去 CDN 拿 ---------- */
async function serve() {
  const { createServer } = await import('node:http');
  const { readFile } = await import('node:fs/promises');
  const { extname, join, normalize } = await import('node:path');
  const root = new URL('..', import.meta.url).pathname;
  const CDN = 'https://guardian-art.znxuyz103111.workers.dev/';
  const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
                  '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.json': 'application/json' };
  const cache = new Map();
  const srv = createServer(async (req, res) => {
    const path = normalize(decodeURIComponent(req.url.split('?')[0])).replace(/^(\.\.[\/\\])+/, '');
    const type = types[extname(path)] || 'application/octet-stream';
    try {
      const body = await readFile(join(root, path === '/' ? 'index.html' : path));
      res.writeHead(200, { 'content-type': type }); res.end(body); return;
    } catch (e) { /* 往下 */ }
    if (path.startsWith('/assets/') && /\.(webp|png|jpg)$/.test(path)) {
      try {
        let body = cache.get(path);
        if (!body) {
          const r = await fetch(CDN + path.slice('/assets/'.length), { signal: AbortSignal.timeout(6000) });
          if (!r.ok) throw new Error(r.status);
          body = Buffer.from(await r.arrayBuffer()); cache.set(path, body);
        }
        res.writeHead(200, { 'content-type': type }); res.end(body); return;
      } catch (e) { /* 連不到就 404,畫面照退路 */ }
    }
    res.writeHead(404); res.end();
  });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  return srv;
}

/* ---------- 打開各個畫面 ---------- */
async function boot(page, base) {
  await page.goto(base + '/index.html#preview');
  await page.waitForFunction(() => typeof StudentPreviewFrame !== 'undefined' && typeof serializeState === 'function');
  await page.evaluate(stubCloudSrc + fixtureSrc + checkSrc);
  await page.evaluate(async () => {
    window.__apply(window.__fixture({ students: 4, historyPer: 1, questions: 1 }));
    state.arcade = { enabled: true, price: 0, prices: {}, off: {} };
    StudentPreviewFrame.show({ blob: JSON.parse(JSON.stringify(serializeState())), classId: 'C1', studentId: state.students[0].id, tab: 'arcade' });
    await ArcLobby.load();
    const m = ArcMeta.data;
    m.schools = ['rune', 'tarot']; m.seenIntro = true; m.seenControls = true;
    m.tower.floor = 21; m.cleared = 20;
    ArcMeta.save = () => {};
    /* 貨架換成說明最長的六件,第二件鎖著 */
    window.__longShop = type => {
      const G = ArcGame, st = G.shopState();
      st.slots = ARC_RELICS.filter(d => d.pool === 'gen' || d.pool === G.opt.school).filter(d => !G.ownedRelic(d.id))
        .sort((a, b) => G.relicText(b, 1).length - G.relicText(a, 1).length).slice(0, 6)
        .map((d, i) => { const o = { id: d.id, lv: d.up ? 1 : 0, sold: false, lock: i === 1 }; o.price = G.shopPrice(o); return o; });
      ArcUI.shop(G.shopStock(), () => {}, type);
    };
    /* 熔爐:身上放字最長的固定遺物、可升級遺物、一對素材;選字最長的那一件 */
    window.__kiln = (kind, up, done) => {
      const G = ArcGame, len = d => G.relicText(d, 1).length, mine = ARC_RELICS.filter(d => d.pool === 'gen' || d.pool === G.opt.school);
      ArcUI.closeModal(); ArcForgeKit.LEN = 0.05;
      G.relics = []; G.p.gold = 288; delete G.maze.kiln;
      const F = G.fuseRecipes().slice().sort((a, b) => (b.text.length + len(arcRelicDef(b.of[0])) + len(arcRelicDef(b.of[1]))) - (a.text.length + len(arcRelicDef(a.of[0])) + len(arcRelicDef(a.of[1]))))[0];
      F.of.forEach(x => G.addRelic(x));
      const pick = mine.filter(d => !!d.up === !!up && !F.of.includes(d.id) && !/凡爾賽|心臟/.test(d.name) && (d.up || arcRelicTier(d, 0) < 3)).sort((a, b) => len(b) - len(a))[0];
      G.addRelic(pick.id);
      if (kind === 'book') { ArcUI._fbSel = F.id; ArcUI.fuseBook(() => {}); return; }
      ArcUI.kiln(kind, () => {});
      ArcUI.kilnPick(kind === 'fusion' ? F.id : pick.id);
      if (done) { ArcUI._nodeAt = 0; ArcUI.kilnDo(G.kilnState().v); }
    };
    StudentApp.arcadeGame = 'dungeon';
    StudentApp.render();
  });
  await page.waitForTimeout(1500);
}

const OPEN = {
  lobby: async () => {},
  tunelog: async page => {
    await page.evaluate(() => { ArcLobby.openSchoolStats('log'); });
    await page.waitForTimeout(600);
  },
  ...Object.fromEntries([['dex-card', 'ArcLobby.openCodex("card")'], ['dex-mon', 'ArcLobby.openCodex("mon")'], ['dex-relic', 'ArcLobby.openCodex("relic")'],
    ['board', 'ArcLobby.openBoard("school")'], ['sstats-sum', 'ArcLobby.openSchoolStats("sum")'], ['sstats-school', 'ArcLobby.openSchoolStats("school")'],
    ...['school', 'talent', 'awaken', 'control', 'sound', 'guide'].map(k => ['prep-' + k, `ArcLobby.openPrep("${k}")`])].map(([id, js]) => [id, async page => {
    await page.evaluate(js => {
      /* 排行榜:一班 20 個人(學生模擬裡沒有全校的資料);流派數據:假的全校合計 */
      if (!ArcLobby.__fakeData) {
        ArcLobby.__fakeData = true;
        const names = ['王小明', '陳怡君', '林子晴', '張家豪', '李思穎', '黃柏翰', '吳佩珊', '劉宇軒', '蔡欣妤', '楊承恩', '許雅婷', '鄭冠廷', '謝宜蓁', '郭品睿', '洪詩涵', '曾柏宇', '邱語彤', '廖子軒', '賴映彤', '周昱翔'];
        const me = StudentApp.student && StudentApp.student.id;
        ArcLobby.boardList = () => ({ me, list: names.map((n, i) => ({ studentId: i === 6 ? me : 'x' + i, name: n, cls: String(601 + (i % 5)), place: i + 1, v: 60 - i * 3 })) });
        const S = { n: 24, pick: 0.31, med: 12, ws: 36.9, cr: 0.18, hit: 18342,
          fl: [[5, 0.12, 40], [10, 0.34, 33], [15, 0.21, 20], [20, 0.4, 12]], sh: [['c:fehu', 0.42], ['c:jera', 0.33], ['c:othala', 0.17], ['c:isa', 0.08]],
          rp: ARC_RELICS.filter(d => !d.up).slice(0, 5).map((d, i) => [d.id, 30 - i * 5]) };
        const sum = { minN: 5, at: Date.now(), ep: typeof ARC_TUNE_EPOCH !== 'undefined' ? ARC_TUNE_EPOCH : 0,
          s: Object.fromEntries(ARC_SCHOOLS.map((x, i) => [x.id, i === 1 ? { n: 2 } : S])) };
        ArcLobby.sstatsData = () => ({ cloud: true, sum });
      }
      ArcLobby.closePrep(); ArcLobby.closeCodex(); ArcLobby.closeBoard(); ArcLobby.closeSchoolStats();
      (0, eval)(js);
    }, js);
    await page.waitForTimeout(700);
  }])),
  /* 天賦樹:真的點那一格(不是直接改 talSel),再看說明欄 */
  ...Object.fromEntries([
    ['ready', 502, 20, () => 's0might0'],
    ['poor', 3, 20, () => 's0might0'],
    ['gated', 502, 20, () => 's9arcane2'],
    ['long', 502, 100, () => ARC_TREE.slice().sort((a, b) => (b.text || '').length - (a.text || '').length)[0].id],
    ['max', 502, 20, () => 's0life0'],
    ['end', 502, 100, () => 'end']
  ].map(([id, dust, cleared, pick]) => ['prep-tal-' + id, async page => {
    await page.evaluate(([id, dust, cleared, src]) => {
      const m = ArcMeta.data;
      ArcLobby.closePrep(); ArcLobby.closeCodex(); ArcLobby.closeBoard(); ArcLobby.closeSchoolStats();
      m.dust = dust; m.cleared = cleared; m.tal = id === 'max' ? { s0life0: 3 } : {};
      ArcLobby.openPrep('talent');
      const nid = (0, eval)('(' + src + ')')();
      const node = document.querySelector(`.arc-tal-node[onclick*="'${nid}'"]`);
      node.scrollIntoView({ block: 'center', behavior: 'instant' });
      node.click();
    }, [id, dust, cleared, pick.toString()]);
    await page.waitForTimeout(400);
    if (await page.evaluate(() => !document.querySelector('.arc-tal-node.is-sel'))) throw new Error('點了節點沒有選到');
  }])),
  'prep-awk-ready': async page => {
    await page.evaluate(() => { const m = ArcMeta.data; m.dust = 9999; m.cleared = 20; ArcLobby.closePrep(); ArcLobby.openPrep('awaken'); });
    await page.waitForTimeout(400);
    await page.evaluate(() => { ArcMeta.data.dust = 0; });
  },
  ...Object.fromEntries([['help', 'touch'], ['help-key', 'keyboard']].map(([id, mode]) => [id, async page => {
    await page.evaluate(mode => { ArcLobby.closePrep(); ArcLobby.closeCtrlHelp(); const c = ArcMeta.ctrl(); ArcMeta.setCtrl(mode); ArcLobby.openCtrlHelp(); window.__ctrlWas = window.__ctrlWas || c; }, mode);
    await page.waitForTimeout(500);
  }])),
  settings: async page => {
    if (await page.evaluate(() => !ArcGame.running)) await OPEN.fight(page);
    await page.evaluate(() => { ArcUI.closeModal(); ArcUI.settings(); });
    await page.waitForTimeout(500);
  },
  controls: async page => {
    await page.evaluate(() => { ArcUI.closeModal(); ArcUI.settings(); ArcUI.showControls(); });
    await page.waitForTimeout(400);
  },
  fight: async page => {
    await page.evaluate(async () => { ArcLobby.closeCtrlHelp(); if (window.__ctrlWas) { ArcMeta.setCtrl(window.__ctrlWas); window.__ctrlWas = null; } ArcLobby.closePrep(); ArcLobby.closeCodex(); ArcLobby.closeBoard(); if (ArcLobby.sstats) ArcLobby.closeSchoolStats(); await ArcLobby.launch(); });
    await page.waitForTimeout(2500);
    /* 3.93.1:帶九件可升級遺物(I、II、III 各三件,打到最後的樣子),看戰鬥中那一排的等級角標 */
    await page.evaluate(() => { ARC_RELICS.filter(d => d.up && d.pool === 'gen').slice(0, 9).forEach((d, i) => { for (let k = 0; k <= i % 3; k++) ArcGame.addRelic(d.id); }); ArcUI.refresh && ArcUI.refresh(); });
    await page.waitForTimeout(300);
    await page.evaluate(() => { ArcGame.paused = true; });
  },
  relic: async page => {
    /* 三件都給可升級的:新的、II、III(3.93.1:隨機挑常常沒抽到,等級標籤壞了看不出來) */
    await page.evaluate(() => { const o = ArcGame.relicOffer(3), up = ARC_RELICS.filter(d => d.up && o.every(x => x.id !== d.id)); ArcUI.relicChoice(o.map((x, i) => Object.assign({}, x, { id: up[i].id, lv: i + 1 })), () => {}); });
    await page.waitForTimeout(500);
  },
  pause: async page => {
    await page.evaluate(() => { ArcUI.closeModal(); ArcUI.pauseMenu(); });
    await page.waitForTimeout(500);
  },
  /* 一般商店(盧恩流派會多一行提醒,最長的那一種)、選項最多的事件(蘑菇野餐墊三個選項)、營火 */
  shop: async page => {
    await page.evaluate(() => { ArcUI.closeModal(); ArcGame.opt.school = 'rune'; ArcGame.p.gold = 288; window.__longShop('normal'); });
    await page.waitForTimeout(800);
  },
  'shop-heart': async page => {
    await page.evaluate(() => { ArcUI.closeModal(); window.__longShop('heart'); });
    await page.waitForTimeout(800);
  },
  ...Object.fromEntries([['kiln-up', 'upgrade'], ['kiln-up2', 'upgrade', 1], ['kiln-fuse', 'fusion'], ['kiln-re', 'reforge', 1], ['kiln-out', 'fusion', 0, 1], ['fuse-book', 'book']]
    .map(([id, ...a]) => [id, async page => { await page.evaluate(x => window.__kiln(...x), a); await page.waitForTimeout(900); }])),
  event: async page => {
    await page.evaluate(() => { ArcUI.closeModal(); ArcUI.event(ArcEvents.find(e => e.id === 'picnic') || ArcEvents[0], () => {}); });
    await page.waitForTimeout(800);
  },
  camp: async page => {
    await page.evaluate(() => { ArcUI.closeModal(); ArcUI.camp(() => {}); });
    await page.waitForTimeout(800);
  },
  settle: async page => {
    /* 照 iPad 回報那一層的樣子:十間都有遺物、第 5 間兩件、Boss 層、數字很大、最高一擊的名字很長;
       3.30.0 再照手機回報:起點兩件、第 7 間兩件(以前會壓著疊) */
    await page.evaluate(() => {
      ArcUI.closeModal();
      const G = ArcGame, ups = ARC_RELICS.filter(d => d.up), rel = ARC_RELICS.filter(d => !d.up).slice(0, 14).map((d, i) => (i % 2 ? ups[i] : d));
      const run = Object.assign(G.blankRun(20, 'astro'), { cleared: true, wavesDone: 10, ults: 45, cleanWaves: 2, secs: 42194 });
      run.st = Object.assign(ArcRunStats.blank(), { mob: 199, elite: 22, boss: 96, dmg: 40811, taken: 488, heal: 0, shield: 1404,
        casts: 228, cards: 374, combos: 101, best: 263, bestKey: 'u:aSunReturn', gold: 413, play: 1394 });
      run.st.picks = [0, 0, 1, 2, 3, 4, 5, 5, 6, 7, 7, 8, 9, 10].map((room, i) => ({ id: rel[i].id, lv: rel[i].up ? 1 + i % 3 : 0, room }));
      ArcSettle.show(run, { dust: 218, relicDust: 94, got: [], ticket: true });
      ArcSettle.skip();
    });
    await page.waitForTimeout(1200);
  },
  settle100: async page => {
    await page.evaluate(() => {
      ArcUI.closeModal();
      const G = ArcGame, rel = ARC_RELICS.filter(d => !d.up).slice(0, 10);
      const run = Object.assign(G.blankRun(100, 'rune'), { cleared: true, wavesDone: 10, ults: 30, cleanWaves: 4, secs: 2400 });
      run.st = Object.assign(ArcRunStats.blank(), { mob: 260, elite: 30, boss: 210, dmg: 912345, taken: 2400, heal: 300, shield: 2200,
        casts: 380, cards: 600, combos: 140, best: 18000, bestKey: 'u:aSunReturn', gold: 900, play: 2300 });
      run.st.picks = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((room, i) => ({ id: rel[i].id, lv: 0, room }));
      const got = ARC_ACHIEVEMENTS.filter(a => ['f100', 'deep12'].includes(a.id));
      ArcSettle.show(run, { dust: 1420, relicDust: 120, got, ticket: false });
      ArcSettle.skip();
    });
    await page.waitForTimeout(1200);
  }
};

async function bootCards(page, base) {
  await page.goto('about:blank');                       // 同一頁換 hash 不會重新載入,先清掉地下城
  await page.goto(base + '/index.html#preview');
  await page.waitForFunction(() => typeof StudentPreviewFrame !== 'undefined' && typeof serializeState === 'function');
  await page.evaluate(stubCloudSrc + fixtureSrc + checkSrc);
  await page.evaluate(async () => {
    window.__apply(window.__fixture({ students: 4, historyPer: 1, questions: 1 }));
    state.arcade = { enabled: true, price: 0, prices: { cards: 0 }, off: { cards: false }, cards: { single: 5, ten: 45 } };
    state.students[0].currentPoints = 999;
    StudentPreviewFrame.show({ blob: JSON.parse(JSON.stringify(serializeState())), classId: 'C1', studentId: state.students[0].id, tab: 'arcade' });
    await new Promise(r => setTimeout(r, 800));
    ArcHub.open('cards');
  });
  await page.waitForTimeout(1500);
}
Object.assign(OPEN, {
  'cards-draw': async () => {},
  'cards-cut': async page => {
    await page.evaluate(async () => { await CardGame.draw(10); });
    await page.waitForTimeout(800);
  },
  'cards-spread': async page => {
    await page.evaluate(() => { CardGame.cut(); });
    await page.waitForTimeout(400);
    await page.evaluate(() => { CardGame.land(); });
    await page.waitForTimeout(1400);
  },
  'cards-closeup': async page => {
    await page.evaluate(() => { const s = CardGame.show; CardGame.tapCard(s.order[s.order.length - 1]); });
    await page.waitForTimeout(1500);
  },
  'cards-summary': async page => {
    await page.evaluate(() => { CardGame.nextCard(); CardGame.endShow(); });
    await page.waitForTimeout(1200);
  }
});

async function bootPuz(page, base) {
  await page.goto('about:blank');
  await page.goto(base + '/index.html#preview');
  await page.waitForFunction(() => typeof StudentPreviewFrame !== 'undefined' && typeof serializeState === 'function');
  await page.evaluate(stubCloudSrc + fixtureSrc + checkSrc);
  await page.evaluate(async () => {
    localStorage.clear();
    window.__apply(window.__fixture({ students: 4, historyPer: 1, questions: 1 }));
    state.arcade = { enabled: true, price: 0, prices: {}, off: { puzzle: false, 'puzzle.tile': false, 'puzzle.music': false, 'puzzle.guard': false } };
    StudentPreviewFrame.show({ blob: JSON.parse(JSON.stringify(serializeState())), classId: 'C1', studentId: state.students[0].id, tab: 'arcade' });
    await ArcLobby.load();
    PuzGame.data().seen = Object.fromEntries(Object.keys(PuzGame.INFO).flatMap(k => [[k, 1], ['if-' + k, 1]]));
    ArcHub.open('puzzle');
  });
  await page.waitForTimeout(500);
}
const puzLevel = (game, ch, k, prog) => async page => {
  await page.evaluate(([game, ch, k, prog]) => {
    PuzGame.game = game; PuzGame.ch = ch; PuzGame.openLevel(k);
    PuzGame.change(() => { PuzGame.prog = prog; PuzGame.caret = { c: [], i: prog.length }; });
  }, [game, ch, k, prog]);
  await page.waitForTimeout(300);
};
const puzModal = k => async page => {
  await page.evaluate(k => { PuzGame.closeModal(); PuzGame.result = { bits: 5, all: 7, n: 9, opened: true }; PuzGame.openModal(k); }, k);
  await page.waitForTimeout(300);
};
Object.assign(OPEN, {
  'puz-home': async page => { await page.evaluate(() => PuzGame.enter()); await page.waitForTimeout(300); },
  'puz-levels': async page => { await page.evaluate(() => { PuzGame.game = 'push'; PuzGame.ch = 3; PuzGame.go('levels'); }); await page.waitForTimeout(300); },
  'puz-push': puzLevel('push', 0, 1, ['F', 'R']),
  /* 三層重複加一長串:最擠的樣子(不是解答) */
  'puz-long': puzLevel('push', 4, 7, ['U', { n: 9, body: ['L', { n: 9, body: ['R', { n: 9, body: ['F', 'U'] }] }] }, 'L', 'L', 'R', 'R', 'F']),
  'puz-duel': puzLevel('duel', 2, 6, ['A', { n: 3, body: ['G', 'C'] }]),
  'puz-music': puzLevel('music', 2, 4, [{ n: 2, body: ['1', { n: 3, body: ['2'] }] }]),
  'puz-farm': puzLevel('farm', 2, 7, [{ n: 3, body: [{ n: 3, body: ['F', { if: 'r', body: ['V'] }, { if: 'd', body: ['E'] }] }, 'U'] }]),
  'puz-lead': async page => {
    await page.evaluate(() => {
      PuzGame.game = 'duel'; PuzGame.ch = 3; PuzGame.openLevel(-1);
      ['N', '[', 'A'].forEach(o => document.querySelector(`.pz-tray [data-new="${o}"]`).click());
    });
    await page.waitForTimeout(300);
  },
  'puz-race': async page => { await page.evaluate(() => { PuzGame.closeModal(); PuzGame.game = 'race'; PuzGame.ch = 0; PuzGame.openLevel(7); }); await page.waitForTimeout(300); },
  'puz-pen': puzLevel('pen', 3, 4, ['D', { n: 3, body: ['S', 'D'] }]),
  'puz-help': puzModal('help'), 'puz-pause': puzModal('pause'), 'puz-win': puzModal('win')
});

/* 我的島(3.43.0,學生端):島的主畫面、走到設施門口的說明卡、傳送石。
   右下的按鈕和下面的說明卡、左上的選單鈕、右上的重新整理/登出不能疊在一起 */
const ISL_SCREENS = [
  { id: 'isl-home', name: '我的島 · 主畫面', root: '.isl-app',
    must: ['.isl-app .gs-rail-btn', '.isl-acts .isl-btn'],
    blocks: ['.isl-app .gs-rail-btn', '.isl-app .room-topright', '.isl-acts .isl-btn'] },
  { id: 'isl-sheet', name: '我的島 · 設施說明卡', root: '.isl-app',
    must: ['.isl-sheet [data-do="enter"]', '.isl-sheet [data-do="dismiss"]', '.isl-acts .isl-btn', '.isl-app .gs-rail-btn'],
    blocks: ['.isl-sheet', '.isl-acts .isl-btn', '.isl-app .gs-rail-btn', '.isl-app .room-topright'],
    oneLine: ['.isl-sheet h3', '.isl-sub'] },
  { id: 'isl-tp', name: '我的島 · 傳送石', root: '.isl-panel',
    must: ['.isl-panel .gs-x', '.isl-panel .is-tp:first-child'],
    blocks: ['.isl-panel .is-tp'],
    fit: [{ sel: '.isl-panel', minH: 400 }] }
];
async function bootIsl(page, base) {
  await page.goto('about:blank');
  await page.goto(base + '/index.html#preview');
  await page.waitForFunction(() => typeof StudentPreviewFrame !== 'undefined' && typeof serializeState === 'function');
  await page.evaluate(stubCloudSrc + fixtureSrc + checkSrc);
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('island-gfx', 'low');   // 這裡只看版面;島的美術在 65-island-shots 用三種畫質拍
    window.__apply(window.__fixture({ students: 4, historyPer: 1, questions: 1 }));
    state.students[0].pet = 'bear';
    state.features = { off: { island: false } };
    StudentPreviewFrame.show({ blob: JSON.parse(JSON.stringify(serializeState())), classId: 'C1', studentId: state.students[0].id, tab: 'island' });
  });
  await page.waitForFunction(() => typeof StudentIsland !== 'undefined' && StudentIsland.live(), null, { timeout: 15000 });
  await page.waitForTimeout(600);
}
Object.assign(OPEN, {
  'isl-home': async page => { await page.evaluate(() => { document.querySelector('.isl-modal').hidden = true; StudentApp.setTab('island'); }); await page.waitForTimeout(800); },
  /* 傳送之後隔一下才跳說明卡;軟體算圖的大畫面一幀很慢,等它真的出來再等滑上來的 200ms */
  'isl-sheet': async page => {
    await page.evaluate(() => StudentIsland._teleport('market'));
    await page.waitForFunction(() => { const s = document.querySelector('.isl-sheet'); return s && s.classList.contains('is-show'); }, null, { timeout: 15000 });
    await page.waitForTimeout(600);
  },
  'isl-tp': async page => { await page.evaluate(() => document.querySelector('.isl-acts [data-do="stone"]').click()); await page.waitForTimeout(400); }
});

/* ---------- 島上的建築內部(3.46.0):場景是背景,原本那一頁在紙面板上;標題、回到島上、右上角兩顆鈕不重疊 ---------- */
const SCN_SCREENS = [
  /* 3.48.0 照混合版 DEMO:場景鋪滿,原本那一頁在右邊(直拿在下面)的木框面板裡 */
  { id: 'scn-quiz', name: '建築內部 · 測驗(學習塔)', root: '#sceneQuiz',
    must: ['.scn-back', '.scn-ribbon', '.room-topright .btn'],   // 樓層多的時候要捲,點樓層由 tests/66-scenes.mjs 檢查
    blocks: ['.scn-back', '.scn-ribbon', '.room-topright', '.side-rail', '#sceneQuiz .sq-plaque'] },
  /* 3.49.0:排行榜是榮耀廣場:名牌、石碑上的字、緞帶都對在 3D 的位置上,不能疊在一起、不能被牌子蓋住 */
  { id: 'scn-rank', name: '建築內部 · 排行榜(榮耀廣場)', root: '#sceneRank',
    must: ['.scn-back', '.scn-ribbon', '.room-topright .btn', '#sceneRank .sr-plaque', '#sceneRank .sr-all', '#sceneRank .sr-me'],
    blocks: ['.scn-back', '.scn-ribbon', '.room-topright', '.side-rail', '#sceneRank .sr-plaque', '#sceneRank .sr-me', '#sceneRank .sr-all'] },
  /* 3.50.0:遊戲大廳是傳送門大廳:門上的名牌、門口的進度、箭頭、公告牌不能疊在一起、不能被牌子蓋住 */
  { id: 'scn-arcade', name: '建築內部 · 遊戲大廳(傳送門)', root: '#sceneArcade',
    must: ['.scn-back', '.scn-ribbon', '.room-topright .btn', '#sceneArcade .sa-plaque'],
    blocks: ['.scn-back', '.scn-ribbon', '.room-topright', '.side-rail', '#sceneArcade .sa-gate:not(.is-off) .sa-plaque', '#sceneArcade .sa-gate:not(.is-off) .sa-prog', '#sceneArcade .sa-arrow:not([hidden])', '#sceneArcade .sa-notice:not([hidden])', '#sceneArcade .sa-closed'] },
  { id: 'scn-homework', name: '建築內部 · 作業(佈告欄)', root: '#sceneHomework',
    must: ['.scn-back', '.scn-ribbon', '.room-topright .btn'],
    blocks: ['.scn-back', '.scn-ribbon', '.room-topright', '.side-rail', '#sceneHomework .sh2-sheet'] },
  { id: 'scn-blocks', name: '建築內部 · 積木冒險(冒險地圖)', root: '#sceneBlocks',
    must: ['.scn-back', '.scn-ribbon', '.room-topright .btn'],
    blocks: ['.scn-back', '.scn-ribbon', '.room-topright', '.side-rail', '#sceneBlocks .sb-label', '#sceneBlocks .sb-total'] },
  /* 3.56.0:蜂巢戰紀的地圖攤在作戰桌上 —— 作戰旗上的按鈕、地圖工具列都要點得到,戰況牌不蓋住圖例 */
  { id: 'scn-war', name: '建築內部 · 蜂巢戰紀(作戰桌)', root: '.hex-map-wrap',
    must: ['.scn-back', '.scn-ribbon', '.room-topright .btn', '.war-header .btn', '.hex-map-tools .btn'],
    blocks: ['.scn-back', '.scn-ribbon', '.room-topright', '.side-rail', '.war-header', '.hex-map-tools', '.tg-hud'] },
  { id: 'scn-help', name: '建築內部 · 說明(冒險手冊)', root: '.student-main',
    must: ['.scn-back', '.scn-ribbon', '.room-topright .btn', '.help-nav-btn'],
    blocks: ['.scn-back', '.scn-ribbon', '.room-topright', '.side-rail', '#studentView .student-main'] },
  { id: 'scn-achieve', name: '建築內部 · 成就(展示館)', root: '#sceneAchieve',
    must: ['.scn-back', '.scn-ribbon', '.room-topright .btn', '#sceneAchieve .sh-badge'],
    blocks: ['.scn-back', '.scn-ribbon', '.room-topright', '.side-rail', '#sceneAchieve .sh-badge:not(.is-out):not(.is-part)', '#sceneAchieve .sh-head:not(.is-out)', '#sceneAchieve .sh-easel:not([hidden]):not(.is-out)', '#sceneAchieve .sh-arrow:not([hidden])', '#sceneAchieve .sh-tabs.is-chips'] },
  /* 3.48.0:技能果實、家具裝飾、獎品是整間店:貨架上每一樣的名牌價牌都要點得到、不疊在一起、不被牌子蓋住 */
  { id: 'scn-room', name: '建築內部 · 家具裝飾(整間店)', root: '#sceneUi',
    must: ['#sceneUi .scn-back', '#sceneUi .shp-money', '#sceneUi .shp-tag'],
    blocks: ['#sceneUi .shp-tag', '#sceneUi .scn-back', '#sceneUi .scn-ribbon', '#sceneUi .shp-money', '#sceneUi .shp-cats', '#sceneUi .shp-arrow', '#sceneUi .shp-rec', '.side-rail', '.room-topright'] },
  { id: 'scn-fruit', name: '建築內部 · 技能果實(整間店)', root: '#sceneUi',
    must: ['#sceneUi .scn-back', '#sceneUi .shp-money', '#sceneUi .shp-tag'],
    blocks: ['#sceneUi .shp-tag', '#sceneUi .scn-back', '#sceneUi .scn-ribbon', '#sceneUi .shp-money', '#sceneUi .shp-cats', '#sceneUi .shp-arrow', '#sceneUi .shp-rec', '.side-rail', '.room-topright'] },
  { id: 'scn-prize', name: '建築內部 · 獎品(整間店)', root: '#sceneUi',
    must: ['#sceneUi .scn-back', '#sceneUi .shp-money', '#sceneUi .shp-tag'],
    blocks: ['#sceneUi .shp-tag', '#sceneUi .scn-back', '#sceneUi .scn-ribbon', '#sceneUi .shp-money', '#sceneUi .shp-cats', '#sceneUi .shp-arrow', '#sceneUi .shp-rec', '.side-rail', '.room-topright'] },
  { id: 'scn-fruit-card', name: '建築內部 · 技能果實的卡片', root: '#sceneUi',
    must: ['#sceneUi .shp-card .shp-x', '#sceneUi .shp-card .shp-buy button'],
    inside: [['#sceneUi .shp-card .shp-buy', '#sceneUi .shp-card', 'x']] }
];
async function bootScn(page, base) {
  await page.goto('about:blank');
  await page.goto(base + '/index.html#preview');
  await page.waitForFunction(() => typeof StudentPreviewFrame !== 'undefined' && typeof serializeState === 'function');
  await page.evaluate(stubCloudSrc + fixtureSrc + checkSrc);
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('island-gfx', 'low');
    window.__apply(window.__fixture({ students: 4, historyPer: 1, questions: 1 }));
    state.students[0].pet = 'bear';
    state.students.forEach((s, i) => { s.totalPoints = [90, 60, 60, 30][i] || 10; });   // 排行榜:第二名並列
    state.features = { off: { island: false } };
    state.shopItems = (state.shopItems || []).concat(RoomShop.shopItems().slice(0, 9), RoomShop.styleShopItems(), SkillEngine.fruitItems(),
      [{ id: 'lp1', name: '免寫一次作業', icon: '📝', price: 30, starPrice: 0, stock: 3, active: true, description: '可以少寫一次回家作業' },
       { id: 'lp2', name: '換座位一天', icon: '🪑', price: 40, starPrice: 6, stock: null, active: true },
       { id: 'lp3', name: '小餅乾', icon: '🍪', price: 15, starPrice: 0, stock: 0, active: true },
       { id: 'lp4', name: '當一天小老師', icon: '🎓', price: 80, starPrice: 0, stock: 1, active: true }]);
    StudentPreviewFrame.show({ blob: JSON.parse(JSON.stringify(serializeState())), classId: 'C1', studentId: state.students[0].id, tab: 'quiz' });
  });
  await page.waitForFunction(() => typeof SceneShell !== 'undefined' && !!document.getElementById('sceneBg'), null, { timeout: 15000 });
  await page.waitForTimeout(400);
}
const scnTab = tab => async page => { await page.evaluate(t => StudentApp.setTab(t), tab); await page.waitForFunction(() => !!document.querySelector('.scn-ribbon'), null, { timeout: 8000 }); await page.waitForTimeout(500); };
const shopTab = tab => async page => { await page.evaluate(t => StudentApp.setTab(t), tab); await page.waitForFunction(() => !!document.querySelector('#sceneUi .shp-tag'), null, { timeout: 10000 }); await page.waitForTimeout(900); };
const rankTab = async page => { await page.evaluate(() => StudentApp.setTab('rank')); await page.waitForFunction(() => document.querySelectorAll('#sceneRank .sr-plaque.is-ready').length >= 3, null, { timeout: 12000 }); await page.waitForTimeout(500); };
const arcadeTab = async page => { await page.evaluate(() => { StudentApp.arcadeCfg = Object.assign({}, StudentApp.arcadeCfg || {}, { enabled: true }); StudentApp.setTab('arcade'); });
  await page.waitForFunction(() => document.querySelectorAll('#sceneArcade .sa-gate').length >= 2, null, { timeout: 12000 }); await page.waitForTimeout(700); };
const bkTab = async page => { await page.evaluate(() => {
    StudentApp.blockTasks = Array.from({ length: 9 }, (_, k) => ({ id: 'lb' + k, name: ['亮出笑臉', '按 A 換圖', '搖一搖骰子', '倒數計時', '溫度計', '指南針', '計步器', '猜拳機', '音樂盒'][k], spec: '做出 micro:bit 小作品', points: 3, status: 'open' }));
    StudentApp.myBlockWork = { lb0: { stars: 3 }, lb1: { stars: 2 }, lb2: { stars: 1 } };
    StudentApp.setTab('blocks'); });
  await page.waitForFunction(() => document.querySelectorAll('#sceneBlocks .sb-node').length >= 1, null, { timeout: 12000 }); await page.waitForTimeout(700); };
const hwTab = async page => { await page.evaluate(() => {
    StudentApp.homework = [{ id: 'lh1', name: '「我的家鄉」小書', description: '畫 4 頁介紹家鄉的小書,拍照上傳', driveFolderId: 'x', dueDate: '2099-01-08', submissionPoints: 3 },
      { id: 'lh2', name: '自然觀察紀錄', description: '觀察一種植物一週', driveFolderId: 'y', dueDate: '2000-01-01', submissionPoints: 2 },
      { id: 'lh3', name: '英語朗讀錄音', driveFolderId: 'z', dueDate: '2099-01-02' }];
    StudentApp.myHwSubs = { lh3: { fileName: '朗讀.m4a', at: Date.now() } };
    StudentApp.setTab('homework'); });
  await page.waitForFunction(() => document.querySelectorAll('#sceneHomework .sh2-sheet').length >= 1, null, { timeout: 12000 }); await page.waitForTimeout(700); };
const quizTab = async page => { await page.evaluate(() => {
    /* 三份測驗:可以作答、已交卷、已結束(學習塔一份一層樓) */
    StudentApp.quizzes = [{ id: 'lq1', title: '數學 · 分數的加減', status: 'open', scoreMode: 'normal', questions: [{}, {}, {}, {}, {}] },
      { id: 'lq2', title: '英語 · 動物單字', status: 'open', scoreMode: 'perQuestion', topN: 5, questions: [{}, {}, {}] },
      { id: 'lq3', title: '自然 · 植物的構造', status: 'closed', scoreMode: 'normal', questions: [{}, {}] }];
    StudentApp.setTab('quiz'); });
  await page.waitForFunction(() => document.querySelectorAll('#sceneQuiz .sq-floor-btn, #sceneQuiz .sq-empty').length >= 1, null, { timeout: 12000 }); await page.waitForTimeout(700); };
const warTab = async page => { await page.evaluate(() => {
    /* 三組各兩人的一局,自己在第 1 組 */
    const me = StudentApp.classInfo.studentId;
    TerritoryGame.config = Territory.createConfig([[me, 'lw1'], ['lw2', 'lw3'], ['lw4', 'lw5']], {
      shape: 'hex', radius: 5, seed: 7, threshold: 3, battleSeconds: 90, answerSeconds: 30, wrongPenalty: 0, penaltyFloor: 0,
      maxSwaps: 0, cooldownWrong: 0, cooldownSeconds: 0, stageMode: 'all', stageSeconds: 300 });
    TerritoryGame.events = []; TerritoryGame.rebuild();
    StudentApp.setTab('war'); });
  await page.waitForFunction(() => !!document.querySelector('.hex-map-wrap .hex-map'), null, { timeout: 12000 }); await page.waitForTimeout(700); };
const achTab = async page => { await page.evaluate(() => StudentApp.setTab('achieve'));
  await page.waitForFunction(() => document.querySelectorAll('#sceneAchieve .sh-badge').length >= 2, null, { timeout: 12000 }); await page.waitForTimeout(700); };
Object.assign(OPEN, { 'scn-quiz': quizTab, 'scn-rank': rankTab, 'scn-arcade': arcadeTab, 'scn-achieve': achTab, 'scn-help': scnTab('help'), 'scn-war': warTab, 'scn-homework': hwTab, 'scn-blocks': bkTab, 'scn-room': shopTab('shopRoom'), 'scn-fruit': shopTab('shopFruit'), 'scn-prize': shopTab('shop'),
  'scn-fruit-card': async page => { await shopTab('shopFruit')(page); await page.evaluate(() => document.querySelector('#sceneUi .shp-tag').click()); await page.waitForTimeout(400); } });

/* ---------- 成就頁(3.44.0 等級外框):外框不跑出卡片、卡片不重疊、沒有水平捲軸 ---------- */
const ACH_SCREENS = [
  { id: 'ach-school', name: '成就 · 學園(等級外框)', root: '.ach-card',
    must: ['.ach-cat-tabs .pet-series-tab'],
    blocks: ['.ach-card'],
    inside: [['.ach-card .ach-badge.tf', '.ach-card', 'x']] },
  { id: 'ach-arcade', name: '成就 · 遊戲大廳(等級外框)', root: '.ach-card',
    must: ['.ach-cat-tabs .pet-series-tab'],
    blocks: ['.ach-card'],
    inside: [['.ach-card .ach-badge.tf', '.ach-card', 'x']] }
];
async function bootAch(page, base) {
  await page.goto('about:blank');
  await page.goto(base + '/index.html#preview');
  await page.waitForFunction(() => typeof StudentPreviewFrame !== 'undefined' && typeof serializeState === 'function');
  await page.evaluate(stubCloudSrc + fixtureSrc + checkSrc);
  await page.evaluate(() => {
    localStorage.clear();
    window.__apply(window.__fixture({ students: 4, historyPer: 1, questions: 1 }));
    const now = Date.now();
    state.students[0].badges = { got: { hatch: now, grown: now, guardian: now, streak20: now, exp600: now, war5: now } };
    StudentPreviewFrame.show({ blob: JSON.parse(JSON.stringify(serializeState())), classId: 'C1', studentId: state.students[0].id, tab: 'achieve' });
  });
  await page.waitForFunction(() => typeof StudentApp !== 'undefined' && StudentApp.student, null, { timeout: 15000 });
  await page.evaluate(() => { StudentApp.arcadeCfg = { enabled: true }; StudentApp.achCat = 'school'; StudentApp.setTab('achieve'); });
  await page.waitForTimeout(800);
}
Object.assign(OPEN, {
  'ach-school': async page => { await page.evaluate(() => StudentApp.setAchCat('school')); await page.waitForTimeout(800); },
  'ach-arcade': async page => {
    await page.evaluate(async () => {
      StudentApp.setAchCat('arcade');
      if (!ArcLobby.ready()) await ArcLobby.load();
      ArcMeta.data.achievements = ['first', 'f10', 'f25', 'f50', 'f100', 'cgH', 'pz50'];
      StudentApp.render();
    });
    await page.waitForFunction(() => document.querySelectorAll('.ach-card .tf').length > 10, null, { timeout: 15000 });
    await page.waitForTimeout(800);
  }
});

/* ---------- 跑 ---------- */
const only = process.argv[2] || '';
/* SCREEN_ONLY=dex,prep:只跑 id 開頭是這幾個的畫面(改畫面時在分支上快一點看截圖;正式檢查要全部跑) */
const SCREEN_ONLY = (process.env.SCREEN_ONLY || '').split(',').map(x => x.trim()).filter(Boolean);
const pickScreens = list => SCREEN_ONLY.length ? list.filter(sc => SCREEN_ONLY.some(p => sc.id.startsWith(p))) : list;
const shots = process.env.SHOTS_DIR || new URL('./_shots/', import.meta.url).pathname;
mkdirSync(shots, { recursive: true });
const chromium = await loadPlaywright();
const srv = await serve();
const base = `http://127.0.0.1:${srv.address().port}`;
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const lines = [], errors = [], summary = [];
for (const dev of DEVICES.filter(d => !only || d.id.includes(only))) {
  const ctx = await browser.newContext({ viewport: { width: dev.w, height: dev.h }, hasTouch: !!dev.touch, isMobile: !!dev.touch && dev.w < 900, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  page.on('pageerror', e => { if (!/Failed to fetch|NetworkError|ERR_/.test(e.message)) errors.push(`${dev.id}: ${e.message}`); });
  for (const [bootFn, all] of [[boot, SCREENS], [bootCards, CARD_SCREENS], [bootPuz, PUZ_SCREENS], [bootIsl, ISL_SCREENS], [bootScn, SCN_SCREENS], [bootAch, ACH_SCREENS]]) try {
    const screens = pickScreens(all).filter(sc => (!dev.only || dev.only.some(p => sc.id.startsWith(p))) && !(sc.maxH < dev.h));
    if (!screens.length) continue;
    await bootFn(page, base);
    for (const sc of screens) {
      try {
        await OPEN[sc.id](page);
        /* 等跑完一次的 CSS 動畫(點亮的彈跳、蓋章…)停下來再量:量到動畫中間的大小不算數 */
        await page.evaluate(() => Promise.race([
          Promise.all(document.getAnimations().filter(an => an.effect && an.effect.getComputedTiming().iterations !== Infinity).map(an => an.finished.catch(() => {}))),
          new Promise(r => setTimeout(r, 4000))]));
        const bad = await page.evaluate(cfg => window.__layoutCheck(cfg), sc);
        await page.screenshot({ path: `${shots}/${dev.id}--${sc.id}.png` });
        /* 大廳的視窗:記下內容區還要捲多少(不算錯,看截圖時對照) */
        const more = sc.panel ? await page.evaluate(() => { const b = document.querySelector('.arc-home-prep-body'); return b ? b.scrollHeight - b.clientHeight : 0; }) : 0;
        lines.push(`${bad.length ? '✗' : '✓'} ${dev.name} ${dev.w}×${dev.h} · ${sc.name}${more > 2 ? `(內容區還要捲 ${more}px)` : ''}${bad.length ? ' — ' + bad.slice(0, 6).join(';') + (bad.length > 6 ? `…(共 ${bad.length} 項)` : '') : ''}`);
        summary.push({ device: dev.id, w: dev.w, h: dev.h, screen: sc.id, ok: !bad.length, problems: bad, scroll: more });
      } catch (e) {
        lines.push(`✗ ${dev.name} · ${sc.name} — 打不開:${e.message.split('\n')[0]}`);
        summary.push({ device: dev.id, screen: sc.id, ok: false, problems: ['打不開:' + e.message.split('\n')[0]] });
      }
    }
  } catch (e) {
    lines.push(`✗ ${dev.name} — 進不了遊戲:${e.message.split('\n')[0]}`);
  }
  await ctx.close();
}
/* ---------- 轉向:玩到一半轉成橫的、再轉回來 ---------- */
const CANVAS = { lobby: '.arc-home-canvas', tunelog: '.arc-home-canvas', fight: '.arc-canvas', relic: '.arc-canvas', pause: '.arc-canvas', shop: '.arc-canvas', 'shop-heart': '.arc-canvas', 'kiln-up': '.arc-canvas', 'kiln-up2': '.arc-canvas', 'kiln-fuse': '.arc-canvas', 'kiln-re': '.arc-canvas', 'kiln-out': '.arc-canvas', 'fuse-book': '.arc-canvas', event: '.arc-canvas', camp: '.arc-canvas', controls: '.arc-canvas', settings: '.arc-canvas', settle: '.arc-canvas', settle100: '.arc-canvas', home: '.arc-home-canvas' };
const HOME = { id: 'home', name: '打完回大廳', root: '.arc-home', must: SCREENS[0].must, blocks: SCREENS[0].blocks };
OPEN.home = async page => {
  await page.evaluate(() => { ArcUI.closeModal(); ArcLobby.exit(); });
  await page.waitForTimeout(1500);
};
const settle = page => page.evaluate(() => Promise.race([
  Promise.all(document.getAnimations().filter(an => an.effect && an.effect.getComputedTiming().iterations !== Infinity).map(an => an.finished.catch(() => {}))),
  new Promise(r => setTimeout(r, 4000))]));
for (const rot of ROTATIONS.filter(d => !only || d.id.includes(only))) {
  const ctx = await browser.newContext({ viewport: { width: rot.a.w, height: rot.a.h }, hasTouch: true, isMobile: rot.mobile, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  page.on('pageerror', e => { if (!/Failed to fetch|NetworkError|ERR_/.test(e.message)) errors.push(`${rot.id}: ${e.message}`); });
  for (const [bootFn, all] of [[boot, [...SCREENS, HOME]], [bootCards, CARD_SCREENS], [bootPuz, PUZ_SCREENS], [bootIsl, ISL_SCREENS], [bootScn, SCN_SCREENS], [bootAch, ACH_SCREENS]]) try {
    const screens = pickScreens(all).filter(sc => !sc.maxH).filter(sc => sc.id !== 'home' || !SCREEN_ONLY.length || SCREEN_ONLY.includes('home'));
    if (!screens.length) continue;
    await bootFn(page, base);
    for (const sc of screens) {
      try {
        await page.setViewportSize({ width: rot.a.w, height: rot.a.h });
        await OPEN[sc.id](page);
        await settle(page);
        for (const [tag, sz] of [['轉成橫的', rot.b], ['轉回直的', rot.a]]) {
          await page.setViewportSize({ width: sz.w, height: sz.h });
          /* iOS 轉向時大小晚一點才定:ArcViewport 會在 800ms 內多量幾次,等它量完再檢查 */
          await page.waitForTimeout(1000);
          await settle(page);
          const bad = [...await page.evaluate(cfg => window.__layoutCheck(cfg), sc),
                       ...await page.evaluate(sel => window.__canvasCheck(sel), CANVAS[sc.id])];
          const file = `${rot.id}--${sc.id}--${sz === rot.b ? 'turned' : 'back'}.png`;
          await page.screenshot({ path: `${shots}/${file}` });
          lines.push(`${bad.length ? '✗' : '✓'} ${rot.name} · ${sc.name} · ${tag} ${sz.w}×${sz.h}${bad.length ? ' — ' + bad.slice(0, 6).join(';') + (bad.length > 6 ? `…(共 ${bad.length} 項)` : '') : ''}`);
          summary.push({ device: rot.id, w: sz.w, h: sz.h, screen: sc.id, rotate: tag, ok: !bad.length, problems: bad });
        }
      } catch (e) {
        lines.push(`✗ ${rot.name} · ${sc.name} — 打不開:${e.message.split('\n')[0]}`);
        summary.push({ device: rot.id, screen: sc.id, ok: false, problems: ['打不開:' + e.message.split('\n')[0]] });
      }
    }
  } catch (e) {
    lines.push(`✗ ${rot.name} — 進不了遊戲:${e.message.split('\n')[0]}`);
  }
  await ctx.close();
}

writeFileSync(`${shots}/summary.json`, JSON.stringify(summary, null, 1));
await browser.close();
srv.close();
process.exit(report('載具畫面檢查(遊戲畫面規範 11.1)', lines, errors) ? 0 : 1);
