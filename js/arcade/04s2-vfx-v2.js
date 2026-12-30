/* ============================================
   地下城 · 技能特效 2.0 開關(特效庫 vfx-library 0.86.1,3.68.0)
   ────────────────────────────────────────────
   新版技能特效 = 導演層(04t*:每張牌照牌名做的實體主體)+ 典藏層(04u*:HDR 泛光、GPU 粒子、
   建模的神獸與道具、命中收尾)。原本的特效一層都沒拿掉,新版是疊上去 / 接手畫。

   這支檔案要在 04t、04u 之前載:它決定這一次要不要開新版。
   · 預設開。學生可以在備戰 →「操作」分頁最下面換回「原本的」(記在這台裝置,localStorage 'arc_vfx_v2' = '0')。
   · 新版在這台裝置出過錯(04uY 自動退回時記下 'arc_vfx_v2_auto' = 版號),之後就用原本的;
     特效版號換新(修好了)會再試一次。學生自己在設定裡選「新版」也會清掉這個記號。
   · 網址 ?vfx2=0 / ?vfx2=1 可以臨時指定(測試用)。
============================================ */
var ARC_VFX2_VER = '0.90.0';  // 3.73.0:換新版號,之前因為魔術師 + 遺物出錯退回原本的裝置會再試一次新版
var ARC_VFX2 = (function () {
  var on = true, why = '';
  try {
    var q = (typeof location !== 'undefined' && location.search) || '';
    var m = q.match(/[?&]vfx2=([01])/);
    if (m) { on = m[1] === '1'; why = 'url'; }
    else if (typeof localStorage !== 'undefined') {
      if (localStorage.getItem('arc_vfx_v2') === '0') { on = false; why = 'user'; }
      else if (localStorage.getItem('arc_vfx_v2_auto') === ARC_VFX2_VER) { on = false; why = 'auto'; }
    }
  } catch (e) { /* 無痕模式讀不到就照預設 */ }
  return { on: on, why: why };
})();
/* 04t-vfx-director.js 讀 ARC_DIR_DEFAULT、04u-vfx-legend.js 讀 ARC_LEGEND */
var ARC_DIR_DEFAULT = ARC_VFX2.on;
var ARC_LEGEND = ARC_VFX2.on;
