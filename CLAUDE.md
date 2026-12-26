# 給接手這個 repo 的 Claude

守護獸學園:彰化某國小五個班正在上課用的班級經營系統。純前端、沒有 build step。
**先讀 `HANDOVER.md`**(交接、踩過的坑、檔案地圖);改畫面先讀 `.claude/skills/ui-design/SKILL.md`。
回覆使用者一律用繁體中文、簡短。

## ⚠️ 美術圖與 3D 模型不在這個倉庫(使用者 2026-12-22 要求寫在這裡)

程式碼和付費美術分成兩個倉庫(2026-12-17 起,細節見 `docs/倉庫分家.md`):

| 倉庫 | 公開/私人 | 放什麼 |
|---|---|---|
| `znxuyz/ClassroomSystem-plus`(這裡) | **公開** | 只放程式碼、文件和免費小圖。學生網站從 `main` 發布 |
| `znxuyz/guardian-art` | 私人 | 所有付費的圖與 3D:`site/` 網站在用的圖與 3D、`raw/` 卡牌收藏的卡圖、`originals/` Midjourney 原圖、`models/` 3D 原檔 |

- **付費的圖、卡圖、3D 模型一律不准 commit 進這個倉庫**,包括縮圖、webp、去背後的版本。
  `.gitignore` 擋著 `/art/` 和 `assets/` 底下的 `arcade`、`arcade3d`、`badges`、`pets`、`pets3d`、`skill`,不要拿掉,也不要用 `git add -f`。
- 程式怎麼讀圖:網站用的圖與 3D 都要用 `ART_BASE`(`js/01-constants.js`)組路徑,例如 `` `${ART_BASE}pets/xxx.png` ``。
  正式網站上 `ART_BASE` 是 Cloudflare 的 `ART_CDN`(guardian-art 的 `site/` 推上去自動部署);其他地方是 `assets/`。
  卡牌收藏的卡圖不走 `ART_BASE`:guardian-art 的 `raw/` 推上去會轉 webp 上傳到 R2,由 `cards-worker/` 提供。
- 新的圖放哪:網站用的圖與 3D → guardian-art 的 `site/`(路徑跟 `assets/` 底下一樣);卡圖 → guardian-art 的 `raw/<卡包>/<卡號>.png`;
  原圖 → `originals/`;3D 原檔 → `models/`。這個倉庫只改程式(例如登記新的物種或圖名)。
- 自己電腦上跑網站或測試要看到圖:把 guardian-art clone 在旁邊(`../guardian-art`),執行 `bash tools/link-art.sh`。
  在雲端工作時要先把 `znxuyz/guardian-art` 加進來才讀得到它。

## 新功能上線一律預設關閉(使用者 2026-12-25 指示)

- 新功能上線時**預設都是關閉**,要老師到「設定 → 功能開關」手動打開,學生才用得到。不可以一上線就自己出現在學生端。
- 關著的時候學生看到「維護中」,不是消失(`js/feature-toggles.js` 檔頭)。
- 遊戲大廳的新遊戲:把 id 加進 `ARCADE_DEFAULT_OFF`(`js/01-constants.js`)。一個遊戲裡新加的一款也要,id 寫「遊戲.款」(例:`puzzle.tile`)。
- 其他新功能:在 `FEATURE_LIST`(`js/feature-toggles.js`)加一個開關。⚠️ 那裡的舊功能是「沒設定 = 開著」,
  新功能要自己做成「沒設定 = 關著」,老師端的開關和學生端的判斷兩邊都要改到。
- 已經在用的功能不要改它的預設,正在上課的班級會突然不能用。
- 更新紀錄(`js/00c-app-info.js`)要寫一行給老師:預設關著、去哪裡打開。

## 遊戲:改之前先讀文件,改完一起更新(使用者 2026-12-19 指示)

設計文件在 `docs/遊戲設計/`:

| 遊戲 | 程式 | 設計文件 |
|---|---|---|
| 守護神獸 · 秘儀地城 | `js/arcade/01~08*`、`css/arcade.css` | `docs/遊戲設計/秘儀地城.md` |
| 守護獸卡牌收藏 | `js/arcade/09*`、`css/cards.css`、`cards-worker/` | `docs/遊戲設計/卡牌收藏.md` |
| 拼圖指揮隊 | `js/arcade/10*`、`css/puz.css` | `docs/遊戲設計/拼圖指揮隊.md` |
| 蜂巢戰紀 | `js/territory/`、`js/student/04-war.js`、`css/territory.css` | `docs/遊戲設計/蜂巢戰紀.md` |
| 積木冒險 | `js/blocks/`、`js/student/06-blocks.js`、`css/blocks.css` | `docs/遊戲設計/積木冒險.md` |
| 邏輯挑戰 | `logic/`、`js/student/11-logic.js`、`js/feature-logic.js`、`css/logic.css` | `docs/遊戲設計/邏輯挑戰.md` |
| 我的島(守護獸島) | `js/student/12*-island*.js`、`css/island.css` | `docs/遊戲設計/守護獸島.md` |

1. **動到上面任何一款遊戲的程式之前,先讀它的設計文件**(至少第 0 節「改之前先知道」和要改的那一節),
   再讀 `docs/遊戲設計/遊戲畫面規範.md`。
2. **改完,在同一個 commit / PR 裡更新那份設計文件**:改到的規則、數字、檔案地圖,並在「版本紀錄」加一行。
   沒更新文件的遊戲改動算沒做完。文件和程式對不上時以程式為準,把文件改對。
3. **新增遊戲**(遊戲大廳 `ARC_GAMES` 加一筆,或任何新的遊戲畫面):
   - 先複製 `docs/遊戲設計/_範本.md` 開一份設計文件,加進 `docs/遊戲設計/README.md`;
   - 畫面一律照 `docs/遊戲設計/遊戲畫面規範.md`:全螢幕沉浸式、功能選單收在左上角一顆鈕、
     上市遊戲水準的結構、演出、特效與音效;
   - 上線前過那份規範最後的檢查清單。
4. 改了共用做法(例如抽出共用外殼、統一稀有度色),同一次改動裡把 `遊戲畫面規範.md` 也改掉。
5. **生圖提示詞放 `docs/美術提示詞/`,一類一份**(目錄在那裡的 `README.md`,2026-12-26 整理)。
   新增卡牌、遺物、怪物、成就、徽章時,在對應那一份加一段(小標題 → 檔名 → 灰框),不要寫進設計文件。
