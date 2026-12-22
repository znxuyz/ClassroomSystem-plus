# 給接手這個 repo 的 Claude

守護獸學園:彰化某國小五個班正在上課用的班級經營系統。純前端、沒有 build step。
**先讀 `HANDOVER.md`**(交接、踩過的坑、檔案地圖);改畫面先讀 `.claude/skills/ui-design/SKILL.md`。
回覆使用者一律用繁體中文、簡短。

## 遊戲:改之前先讀文件,改完一起更新(使用者 2026-12-19 指示)

設計文件在 `docs/遊戲設計/`:

| 遊戲 | 程式 | 設計文件 |
|---|---|---|
| 守護神獸 · 秘儀地城 | `js/arcade/01~08*`、`css/arcade.css` | `docs/遊戲設計/秘儀地城.md` |
| 守護獸卡牌收藏 | `js/arcade/09*`、`css/cards.css`、`cards-worker/` | `docs/遊戲設計/卡牌收藏.md` |
| 蜂巢戰紀 | `js/territory/`、`js/student/04-war.js`、`css/territory.css` | `docs/遊戲設計/蜂巢戰紀.md` |
| 積木冒險 | `js/blocks/`、`js/student/06-blocks.js`、`css/blocks.css` | `docs/遊戲設計/積木冒險.md` |
| 邏輯挑戰 | `logic/`、`js/student/11-logic.js`、`js/feature-logic.js`、`css/logic.css` | `docs/遊戲設計/邏輯挑戰.md` |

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
