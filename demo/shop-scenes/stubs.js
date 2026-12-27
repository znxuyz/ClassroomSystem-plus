/* ============================================
   技能果實、家具裝飾 DEMO:讓正式程式跑起來的最小外殼(假資料,不連任何資料庫)
   ────────────────────────────────────────────
   兌換頁的規則全部用正式程式:
     js/student/02-tabs.js   prizeCard(那張卡的狀態、價錢、按鈕)、pendingCost、myStars
     js/skills/01-defs.js     技能果實的價錢、說明、各階段效果
     js/feature-room-shop.js  家具、房間風格
     js/feature-petroom*.js   房間與家具的 3D 模型
   這裡只給它們需要的常數與一位假學生。
============================================ */
const ART_BASE = 'demo/student-world-v2/art/';      // 技能圖在 guardian-art,DEMO 打包時放進來(.gitignore 擋著)
const STAGE_NAMES = ['靈卵', '幼獸', '成獸', '守護神獸'];
const STAGE_THRESHOLDS = [0, 15, 50, 150];
const RENAME_CARD_ID = 'rename_card';
const PetEngine = { getStage(p) { for (let i = STAGE_THRESHOLDS.length - 1; i >= 0; i--) if (p >= STAGE_THRESHOLDS[i]) return i; return 0; } };
function escapeHtml(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function toast(msg) { if (window.Demo) Demo.toast(msg); }
const StudentApp = {};
