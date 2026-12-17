# 上傳區

新畫好的守護獸原圖(Midjourney 的原圖就好,**不用自己去背、不用縮圖**)上傳到這個資料夾,然後跟 Claude 說一聲。

GitHub 網頁上傳:進到這個資料夾 → 右上 `Add file` → `Upload files` → 把圖拖進去 → `Commit changes`。
(要先點進 `inbox` 資料夾再按 Upload,不然圖會跑到最外層。)

檔名照 `docs/美術prompt/守護獸生成prompt.md` 標的,例如 `owl-egg.png`、`owl-guardian.png`。

Claude 收到之後會:用 `tools/clean-pet.py` 去背、縮成 512 → 放進 `assets/pets/` →
在 `js/01-constants.js` 的 `PET_SPECIES` 加上物種 → 原圖搬到 `guardian-art/originals/pets/` 留存。
