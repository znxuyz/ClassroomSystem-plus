# 徽章圖上傳區

學園徽章的原圖(Midjourney 的原圖就好,不用裁圓、不用縮圖)上傳到這個資料夾,然後跟 Claude 說一聲。

檔名照 `docs/美術prompt/學園徽章生成prompt.md` 標的,例如 `badge-hatch.png`。可以分批上傳。

Claude 收到之後會:裁成圓形、縮成 256 → 放進 `assets/badges/` →
在 `js/feature-badges.js` 的 `BADGE_ART` 登記 id → 原圖搬到 `guardian-art/originals/badges/` 留存。
