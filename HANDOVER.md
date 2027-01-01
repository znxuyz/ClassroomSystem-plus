# 交接:接手這個專案要知道的事

> 給下一個聊天視窗。最後更新 2026-12-07。

## 0. 請遵守的事

- **回覆一律用繁體中文,而且簡短**(老師要求,為了省 token)。
- 老師的話:「整個 github 專案都給你維護 你都直接推入更新就好」
  —— 直接 commit 並 push 到 `main`,不必每次問。
- 改畫面之前先讀 `ui-design` skill;改完照它最後的清單跑測試。
- **改遊戲之前先讀 `docs/遊戲設計/<遊戲>.md`,改完在同一個 commit 更新它**;新遊戲畫面照 `docs/遊戲設計/遊戲畫面規範.md`(使用者 2026-12-19 指示,規則在 `CLAUDE.md`)。
- **版權(3.38.1)**:頁尾版權列的字在 `AppInfo.copyrightLine()`(`js/00c-app-info.js`),登入頁(`.gate-copy`)和說明頁最下面(`.help-copy`)共用,署名「蔡忠宏老師 開發設計」;說明頁在 `copyright.html`。**3.40.1 起程式碼改成保留所有權利(`LICENSE`),非營利教學使用要註明出處並先取得授權**;付費的圖與 3D 只授權在本站使用、不在任何授權範圍。改條款要一起改 `LICENSE`、這頁、README「授權」那段和 `copyrightLine`。
- 測試:`bash tests/run.sh`(49 套,約十幾分鐘)+ `bash tools/check-css-vars.sh`。**不要只跑單一套就說沒問題。**

## 1. 這是什麼

彰化某國小的班級經營系統「守護獸學園」,**正在上課用**:
五個班、約 143 位學生(601–605)。

- 純前端,沒有 build step。`index.html` 用 `<script>` 一支一支載。
- Firebase compat SDK(走 CDN),部署在 GitHub Pages:
  `znxuyz.github.io/ClassroomSystem-plus/`
- repo:`znxuyz/ClassroomSystem-plus`(2026-12-17 從 `ClassroomManagementSystem2.0` 改名;更早叫 `znxuyz/class`)。
- 改了 js/css 要把所有 `?v=` 一起換新:`bash tools/bump-version.sh 新版號`(會換 `index.html` 和 `logic/`;目前 `20270102b`)。

改任何東西都要記得:**這是正在跑的系統,不是玩具。**

- **合併方式(使用者 2026-12-17 指示):做完直接合併到 `main` 並推上去,不用開 PR。**

## 1.1.0 成就等級外框(2026-12-26,3.44.0)

- 所有成就(遊戲大廳 60 + 學園徽章 36)照難度分 1 銅 / 2 銀 / 3 金 / 4 鑽石 / 5 傳說,**使用者 12/26:成就系統裡的成就都要套用等級外框,請記住**。新成就也要給 tier(1~5)。
- 外框元件 `js/feature-tier-frames.js`(`TierFrame.html(tier, 中間, { id })`)、`css/tier-frames.css`;圖 `assets/frames/*.svg` 是程式畫的(`tools/tier-frames/`),不是付費美術,可以放這個倉庫。傳說級各有專屬框,新的傳說成就要在 `TierFrame.LEGEND` 與產生器加一款(沒加就用起源之光)。
- 之後換手繪插畫:`TierFrame.PAINTED` 登記(檔頭有寫法),prompt 在 `docs/美術提示詞/成就/成就等級外框.md`。設計與分級見 `docs/遊戲設計/秘儀地城.md` 第 10 節。測試 `tests/00v-tier-frames.mjs`。

## 1.1.1 我的島(2026-12-26,3.43.0,預設關著)

- 學生從守護獸房間點門出去是自己的一座 3D 島(`js/student/12-island.js`、`css/island.css`),設施就是原本的功能,進去還是原本的 2D 頁面。
  島的形狀跟著守護獸的系列(十種),設施位置每座島都一樣。設計文件 `docs/遊戲設計/守護獸島.md`。
- 功能開關「我的島」是第一個「沒設定 = 關著」的一般功能:`FEATURE_DEFAULT_OFF`(`js/feature-toggles.js`),打開存 `off.island = false`。
- 房間的門:`PetRoom.door`(themes 裡門那一面標 `userData.door`)、`PetRoom.doorRect()`,熱區 `#roomDoor`(`roomDoorHtml`)。
- 測試 `tests/64-island.mjs`;載具 `tests/60-device-layout.mjs` 的 `ISL_SCREENS`;美術截圖與效能預算 `tests/65-island-shots.mjs`。
- 3.45.0 美術重製:模型全是程式產生的(`js/student/12a~12d-island-*.js`),島的 renderer 用 sRGB + ACES,顏色一律經 `IslandKit.lin()`;不要動全站的 `ColorManagement`。

## 1.1.1b 島上的建築內部(2026-12-27,3.46.0,預設關著)

- 從島上進建築,原本的功能畫面外面是那棟建築的場景:測驗、積木冒險、蜂巢戰紀、作業是 2.5D 插畫(`js/student/13a-scene-paint.js`),成就、家具裝飾、技能果實、獎品、排行榜、遊戲大廳、說明是 3D 室內(`13b-scene-3d.js`),外殼 `13-scenes.js`、`css/scenes.css`。
- **只換外觀和進入路徑,功能的規則和設定一個都不動**(使用者 12/27 要求);裡面那一頁是原本 render 的同一份 HTML,`tests/66-scenes.mjs` 會比對。名稱一律用原本的功能名稱(島上的名牌也是)。
- 3.47.0 場景裡可以點的東西(`13c-scene-spots.js`):從那一頁的卡片長出來,**只替學生按「打開」**(`SceneSpots.SAFE`),兌換/送出只帶到那張卡。
- 3.50.0 遊戲大廳是傳送門大廳(`js/student/13g-scene-arcade.js`):一個遊戲一道門,狀態讀 `ArcHub.state()`,點門的卡片是 `ArcHub.cardHtml()`。新遊戲要一道自己樣子的門:在 `gate()` 加一種(沒有就用石砌拱門)。
- 3.51.0 成就是典藏展示館(`js/student/13h-scene-achieve.js`):資料 `StudentApp.achData()`,和原本那一頁(`renderSchoolAchieve` / `renderArcadeAchieve`)共用 `schoolAch()` / `arcadeAch()`。新的成就加進 `SCHOOL_BADGES` 或 `ARC_ACHIEVEMENTS` 就會多一個框,不用改場景。
- 3.52.0 說明是冒險手冊(`look: 'book'`):只有 CSS(`body.scene-book`),內容還是 `renderHelpFull`。說明新增分類會自動多一章。
- 3.53.0 測驗是學習塔(`js/student/13i-scene-quiz.js`,2.5D):資料 `StudentApp.quizData()`,和原本那一頁共用 `quizItem()`。測驗卡上新加按鈕,改 `quizItem()` 就好,塔不用動。
- 3.54.0 作業是作品佈告欄(`js/student/13j-scene-homework.js`,2.5D):資料 `StudentApp.homeworkData()`,卡片是原本的 `homeworkCard()`。
- 3.55.0 積木冒險的關卡地圖在島上是冒險地圖(`js/student/13k-scene-blocks.js`,2.5D):資料 `StudentApp.blocksData()`,和原本那一頁共用。
- 3.56.0 蜂巢戰紀在島上是作戰桌:只有 css(`css/scenes.css` 的 `body.scene-wartable`),原本那一頁和地圖程式都沒動。
- 3.57.0 三間店(`js/student/13d-scene-shop.js`)變成完整的房間、貨架加高;兌換規則沒動。
- 3.58.0 排行榜精修:立牌、真金獎盃、手機頒獎台放大(`js/student/13f-scene-rank.js`)。
- 3.59.0 其他八棟第二輪精修(細節見 `docs/遊戲設計/守護獸島.md` 版本紀錄);功能和規則沒動。
- 3.61.2 三間店手機橫拿:積分移到上排、名牌照自己那格的寬度。
- 3.61.0 第四輪(成就手機直拿的展示台、蜂巢戰紀平板直拿的桌面道具、排行榜手機橫拿拉近頒獎台)。
- 3.60.0 第三輪精修(排行榜、說明、遊戲大廳、三間店、測驗的版面細節)。
- 3.49.0 排行榜是榮耀廣場(`js/student/13f-scene-rank.js`):場景本身就是排行榜,資料讀 `StudentApp.rankData()`;名牌、石碑上的字是投影到 3D 位置的 HTML。使用者要每一棟都這樣(遊戲大廳、成就、說明接著做),不要再有右邊的文字框。
- 3.48.0 照使用者點頭的混合版 DEMO:場景鋪滿,原本那一頁在右邊的木框面板裡(`css/scenes.css` 改設計變數換配色,不要一個一個元件改);技能果實、家具裝飾、獎品整間店就是那一頁(`13d-scene-shop.js`,狀態和兌換鈕都讀 `StudentApp.prizeCard()`)。
- 3.47.1 起沒有另外的開關,跟著「我的島」(使用者 12/27 要求合併)。設計見 `docs/遊戲設計/守護獸島.md` 3.1.1;DEMO 原始碼 `demo/student-world-v2/`、分析報告 `docs/遊戲設計/學生端遊戲世界-分析與計畫.md`。

## 1.1.2 卡牌收藏伺服器(2026-12-17,第 1 步)

抽卡、買賣卡牌要用點數,所以**結果由伺服器決定**(`cards-worker/`,Cloudflare Workers + D1),
學生的瀏覽器只送「我要抽」。設計見 `docs/卡牌收藏/系統設計.md`,部署見 `docs/卡牌收藏/部署.md`。

- 伺服器用學生自己的 Firebase 憑證讀 Firestore(名冊、`mine/{學號}`、待處理兌換),照原本的安全規則。
- 可用積分 = `mine.currentPoints` + 帳本裡 `cardSeq` 之後的加總 − 待處理兌換。
- 老師端 `js/feature-card-sync.js` 每 5 分鐘入帳:加總加進 `currentPoints`、`cardSeq` 改成最後一筆
  (`Roster.privateEntry` 帶著 `cardSeq`)。**這兩個欄位要一起存**,否則會重複扣或漏扣。
- `CARDS_API`(`js/01-constants.js`)空著時入帳不跑;部署後填上 workers.dev 的網址。
- 卡包要列進 `wrangler.toml` 的 `READY_PACKS` 才會開。
- 測試:`cd cards-worker && npm test`(Miniflare,假的 Google 登入與 Firestore)、`tests/53-card-sync.mjs`。
- 學生端畫面:`js/arcade/09-cards.js`(抽卡、圖鑑、看卡;學生模擬裡是示範模式 `CardDemo`)、`css/cards.css`,
  測試 `tests/54-cards-ui.mjs`。**卡牌收藏預設關著**(`ARCADE_DEFAULT_OFF`),功能開關打開才會
  `arcade.off.cards = false`,伺服器也只認這個值。
- 卡圖放私人倉庫 `znxuyz/guardian-art` 的 `raw/`(推上去自動轉 webp 上傳 R2),範本在 `docs/卡牌收藏/卡圖倉庫範本/`。
- **開包時程(2027-01-01 使用者改)**:`wrangler.toml` 的 `START = 2027-01`、`ORDER = ""`(不指定,照編號),`READY_PACKS` 列 24 包。2027/1/1 Y1-01 生肖瑞獸第一包,之後每月照編號開一包(2 月 Y1-02、3 月 Y1-03、4 月 Y1-04 …)、每包開 3 個月,24 包輪完再從 Y1-01 開始。只看日期,老師有沒有開抽卡功能都照月份輪。前端 `js/arcade/09-cards-schedule.js` 的 `CARD_SCHEDULE` 要一樣(`cards-worker/test/unit.test.mjs` 比對)。(2026-12-18 到 12-31 用過 `START = 2026-12`、`ORDER = Y1-01,Y1-04,Y1-02` 先開測試。)
- **倉庫分家(2026-12-17)**:開發在公開的 `znxuyz/ClassroomSystem-plus`(這裡),Pages 從 main 發布;
  `ClassroomManagementSystem2.0` 是老師演講分享用的,不要動。見 `docs/倉庫分家.md`。
  網站用的圖與 3D 都走 `ART_BASE`(`js/01-constants.js`),來源是 guardian-art 的 `site/`;本機用 `tools/link-art.sh`。
- **原圖與 3D 原檔一律放 `znxuyz/guardian-art`**(`originals/`、`models/`),2026-12-17 已把 `art/` 整個搬過去並從這裡刪掉(`.gitignore` 擋著)。
  舊的 git 紀錄裡還有 `art/`;要清掉得改寫 main 的歷史,**先問使用者**。網站在用的圖也已搬到 guardian-art 的 `site/`,這裡的 `assets/` 只剩免費小檔(規則寫在 `CLAUDE.md` 最上面)。
- 卡牌商店(收購/販售/交換/拍賣):伺服器 `cards-worker/src/market.js`(共用的登入與錢包在 `src/core.js`),
  學生端 `js/arcade/09b-cards-shop.js`,測試 `tests/55-cards-shop.mjs`、`tests/56-cards-auction.mjs`。
  一筆交易的檢查都放在同一批寫入裡(`asserts` 表),不要拆成先查再寫。
  拍賣出價會先從帳本扣(凍結),被超過就退回;到期由排程(每 10 分鐘)與 `/v1/state` 順手結算。
- 老師的卡牌交易紀錄與撤銷:設定 → 功能開關(`js/feature-card-deals.js`,測試 `tests/57-card-deals.mjs`),
  伺服器 `/v1/teacher/deals`、`/v1/teacher/revoke`。撤銷照原路退卡退點,卡不在對方手上就拒絕。
- **卡牌收藏畫面(2026-12-19,3.12.0)**:`.cg-app` 是全螢幕的典藏展示間(`position: fixed; z-index: 45`;左邊選單和秘儀地城一樣收起來,左上角 `#cgRailBtn` 切換 `.cg-app.is-rail`,CSS 用 `body:has(.cg-app)` 藏/顯示 `.side-rail`),
  圖鑑、商店放在 `.cg-panel` 深色玻璃面板裡。抽卡頁中間是燙金卡包(`packHtml`,class 是 `.cg-pk*`,**不要叫 `.cg-foil`:那是看卡的彩虹箔,opacity 0**;正面 `PACK_SHOW` 輪播 027–030),機率與保底收在左下角 `.cg-rates-pop`。
  抽卡演出在 `showResult` → `beam` → `showCard` → `endShow`:卡包下沉撕口 → canvas 光束(每升一階停 `SHOW_STAGE` 480ms、頓 80ms、衝擊環)→
  逐張揭曉(史詩以上先剪影)→ 總覽 `.cg-res`(點一張走 `view3d(..., { back: true })`)。光色在 CSS 的 `--cg-glow-*`。
  交換「想換哪幾張」對話框只開一次,`toggleWant` 原地切換(以前整個重開會閃)。
- **卡牌收藏的聲音(3.12.2)**:`js/arcade/09d-cards-audio.js`(`CardAudio`),和地下城共用 SoundKit 的 `arc_audio` 開關;右上角喇叭鈕 `#cgSoundBtn`。聲音對照表在 `docs/遊戲設計/卡牌收藏.md` 6.6,測試 `tests/00h-cards-audio.mjs`。
- 看卡的 WebGL 光效:`js/arcade/09c-cards-holo.js`(包住 `CardGame.view3d`),測試 `tests/58-cards-holo.mjs`。
  沒有 WebGL2 就退回 09-cards.js 的 CSS 傾斜;`tests/54` 刻意關掉光效驗 CSS 版。正面一律霓光終端、卡背一律電路晶片(使用者決定)。

## 1.1.3 功能開關(2026-12-16)

設定 → **功能開關**(`js/feature-toggles.js`)。老師可以一個一個關掉:
蜂巢戰紀、積木冒險、邏輯挑戰、商店、家具、遊戲大廳、遊戲大廳裡的每一個遊戲,
以及每個領域的技能果實(蜂巢戰紀／測驗／積木冒險／商店／守護獸)。

- **關掉 ≠ 消失**:學生端選單上那一格照樣在(圖示淡掉),點進去是
  「XX 正在維護中」的圖(`StudentApp.maintPage`)。遊戲大廳以前沒開是整格看不到,現在也改成維護中。
- 資料放哪裡:`state.features.off`(新欄位,war/blocks/shop/room)、
  `state.arcade.enabled` 與 `state.arcade.off[遊戲 id]`、`state.skills.off[領域]`。
  都跟著主文件與公開名冊走,學生端是 `featureCfg / arcadeCfg / classSkills`。
- 技能果實關掉的領域:果實卡寫「維護中」、買過的技能暫時用不了,
  **授權表也不發**(`SkillEngine.grantsFor` 被包了一層),伺服器那端一起擋。
- 測試:`tests/52-feature-toggles.mjs`。
- **3.9.1**:遊戲大廳的開關只在功能開關;每個遊戲的開啟價(`renderArcadeSettings`,`#arcadePanel`)也搬到
  功能開關那一頁下面。「遊戲設定」只剩守護獸技能,四階效果表與果實售價改放在使用說明(`skillTableForHelp('teacher')`)。
- **使用說明跟著開關走**(`js/feature-help.js` 的 `helpFeatureOn` / `helpResolve`):段落或單一條目標 `need`
  (`war`、`blocks`、`shop`、`room`、`arcade`、`skills`、`fruit:<領域>`,`a|b` 表示任一個)。
  老師端全部顯示,學生端(含老師的「學生端」預覽)只顯示開著的。新增段落有 need 的話,記得也放進 `HELP_GROUPS`。

## 1.1.4 遊戲大廳(2026-12-11,試玩版)

- 系統設定 → 功能開關 → 「遊戲大廳」:**每個班各自開關**(預設關),**每個遊戲各訂一個價錢**(`state.arcade.prices[遊戲id]`,沒訂的用舊的 `price`;0 = 免費)。開了才會上架每個遊戲各一件兌換品 `arcade_game_{id}`(系統商品,自動交付;`ArcadeShop.syncShelf`,讀班級資料時也會自動補上架)。大廳本身不用買,學生進來就是選遊戲畫面,沒開的遊戲卡片顯示鎖與「用 N 點開啟」。舊的 `arcade_pass` 已停賣,買過的人算擁有秘儀地城(`ArcadeShop.owns`)。
- 第一款:守護神獸 · 秘儀地城(俯瞰 roguelike × 牌組)。程式在 `js/arcade/01~07`,樣式 `css/arcade.css`。
  - 01 資料(屬性、盧恩 22 張、組合 15、敵人/Boss、遺物子集、成就、天賦)/ 02 存檔(`arcade/{uid}` + localStorage)/ 03 引擎 / 04 卡片與遺物效果 / 05 遊戲內介面 / 06 大廳與設定
  - 六派都能玩:前四派的牌組在 `01b-decks.js`(ARC_DECKS,引擎只認這個),三派效果在 `04b-schools-fx.js`。易經牌庫有重複牌(組合要乾×2+坤),占星把四象卡拆成 12 星座。**表三 290 項遺物全部都做了**(110 件固定 + 60 組可升級 × 3 階 = 170 組,`code` 對回 xlsx):前 71 組在 01/01b、04/04b,補完的 99 組在 `01c-relics.js` + `04c-relics-fx.js`。可升級遺物每階附帶的屬性(表三「屬性字典變數連動」欄)在 `ARC_RELIC_SMOD`,由 `ArcGame.relicStatMod` 套用。遺物 id 不能重複(`Object.assign(ArcRelicFx, …)` 會蓋掉前面同名的效果)。
  - 第五、六派:天干地支(`ganzhi`)、煉金術(`alchemy`),資料在 `01d-decks2.js`(直接掛進 ARC_DECKS、ARC_SCHOOLS),效果在 `04d-schools2-fx.js`。天干地支的「五行相生」在 `gzFlow()`(每張牌的效果開頭呼叫,用 `G._gzLast` 記上一次的五行);煉金術的錫盾(下一招範圍 +30%,`G._tinBoost`)與不死鳥(`p.phoenix`,擋一次致命傷)寫在引擎裡。兩派的專屬遺物(每派 20 固定 + 10 可升級,code `天干地_*`、`煉金術_*`)資料也在 `01d-decks2.js`、效果在 `04d-schools2-fx.js` 最後;天干地支的遺物看 ctx 上的 `wx`(這次的五行)、`prevWx`、`flow`(有沒有相生),由 `gzFlow` 寫入。遺物總數 230 組 / 390 項。
  - 遺物掛勾(`emit`):tick / onRoom / preCast / onCast / onHit / onKill / onHurt(第 3 個參數是 o,有 elem) / onLethal / onDraw(o) / onDash / onPickup / onZone / onZoneEnd / onCC / onShoot / onAoe / onKnock / onDodge / onShieldAbsorb,加上 dmgMod / hurtMod。遺物自己打的傷害一律 `src:'relic'`;`emitCard` 只在不是遺物觸發時才發(防連鎖)。`G.addBoost({dmg,range,dur})` 是「這一次施法」0.8 秒內的倍率。
  - **遺物發動提示(3.9.3)**:`emit` 在每件遺物的掛勾前後比 `G.relicSig()`(血、盾、能量、金幣、增益、地形、子彈、later、遺物打的傷害/控制次數 `_relicAct`),有變就 `G.relicFired(id)`;只改 `R.mod` 的被動開始生效時、`dmgMod`/`hurtMod` 有改到數字時也會叫(前者與 dmgMod 用 quiet)。寫在別支的遺物(03b 的陽爻燃魂、陰爻藏鋒、無極、黃道星盤、彗星弓、太陽耀斑、獅牙、天秤、倒吊、輪軸、汞瓶、坩堝、銜尾蛇;04p 冰雹核、冰之刻痕、野牛角;04b 離火核、火星徽章;04d 相剋玉環;04c 坎瓶)要自己呼叫 `G.relicFired(id[, quiet])`,傷害帶 `relic:'id'` 也會自動叫。畫面在 `ArcUI.relicPing`(05b):HUD 那格(`data-relic`)加 `.is-fired` 閃一下、頭上飄「✦ 名字」;同一件圖示 0.5 秒、名字 3 秒一次,名字全部合計 0.6 秒一個,quiet 只閃不飄字。HUD 遺物列現在內容有變才重畫(`_relicHtml`),不然閃光會被洗掉。測試 `tests/00d-arcade-relic-ping.mjs`。
  - **易經陰陽記在怪身上(3.9.3,使用者 12/18 指定)**:打中怪(`ArcCombat.after` → `touchYao`,同一招同一隻只算一次)就在那隻的 `e.hex` 記一爻,陰陽各最多 3(3+3 上限保留),第一爻起 7 秒(`ARC_HEX_TIME`)在牠身上爆、只打牠自己;湊滿三陰三陽 0.25 秒後立刻爆;怪死了卦就散;擊破那隻 +2 秒;巽停住所有倒數。不打傷害的牌(坤牆、巽風、艮、太極)碰到的怪也記爻。`ArcCombat.hexed` 是身上有卦的怪,`hexFocus` 是 HUD 顯示的那隻。測試 `tests/00c-arcade-iching.mjs`。
  - **施法提示對實際(3.9.3)**:`tools/build-cast-shapes.mjs` 現在會模擬子彈轉向、會動的地形、衝刺落點、地形結束爆炸、延遲動作與 4 秒增益,另有 `['o',半徑,寬]` 繞身環、`['a']` 全場兩種形狀(`05c-aim.js` 會畫)。`node tools/audit-cast-shapes.mjs` 擺一圈不會動的怪真的施放每一招,比對打到的怪和提示範圍,列出不一致的(目前 202 招 0 招)。
  - 深層新怪:霜翼蝠(11 層起)、熔岩蛞蝓(21 層起,留岩漿 hazard)、影刺客(31 層起,瞬移斬)。
  - 修正過的企劃表:`docs/遊戲設計/基礎設定_修正版.xlsx`。
- **爬塔(2026-12-12 改版)**:沒有「一局」了。`ArcMeta.data.tower = { floor, save, cp }`:floor 是正在打的那層,save 是最近一波開頭的快照(`ArcGame.snapshot()`:生命、遺物含 st、金幣、流派、run 統計),cp 是第 5 波開頭的存檔點。引擎流程 `beginFloor → (schoolPick) → startWave(1..10) → waveCleared → floorCleared / die → fell`,每波開頭 `opt.onSave` 寫檔;`ArcGame.leave()` 是暫停選單的「先離開」。通關/力竭由 `opt.onFloorEnd` → `ArcMeta.settleFloor` 結算星塵與成就。遺物、金幣、營火加的生命只在一層內有效。流派:`data.schools`(第一個是自選的起始流派)+ 每通關 10 層一張解鎖券(`ArcMeta.tickets()`),每層開頭才能換(`ArcGame.setSchool`)。**天賦樹(3.11.0)**:基礎修練併進天賦樹。資料在 `js/arcade/01g-talent-tree.js`:`ARC_TREE`(小天賦 small / 大天賦 big / 核心 core / 終點 end,id 如 `s{段}{路}{i}`、`b{段}{路}`、`c{段}`;每段 `gate = 段×10` 層,總通關層數 `data.cleared` 到了才開,要先點 `need` / `needAny`)。**流派覺醒(3.13.0)**:`ARC_SCHOOL_TALENTS` 六派各 4 格(`tier` 0~3),備戰另一頁 `awakenTab`;`data.awaken` 是點了幾階,看總通關層數 `ARC_AWAKEN_GATE`(10 / 30 / 60 / 90),一階點一次六派一起學會(`ArcMeta.buyAwaken`),`talMods` 把六派前幾階的 `T_` 屬性都加上(名字帶流派,只有那一派讀)。`talV < 3` 的存檔把 3.11.0 每派分開點的 `x_` 流派天賦退星塵(`data.awakenRefund`)。等級存在 `data.tal`,`ArcMeta.talMods()` 加進 `startStats`;玩法效果都是 `T_` 開頭的屬性,引擎用 `G.stat('T_…')` 讀(03-engine、03b-combat、04d)。`data.talV < 2` 的舊存檔在 `migrate` 把舊 `talents` / `train` 花的星塵全部退回(`ARC_OLD_TALENT_COST`、`ARC_OLD_TRAIN`),記在 `data.talRefund` 給天賦頁顯示一次。**後段平衡(3.11.0)**:`scale()` 血量平方項 0.0005、傷害每層 +4%;`ARC_RELIC_DEEP_KEYS` 的遺物屬性與遺物傷害 × `relicK()`(每層 +1%)。測試 `tests/00g-arcade-talents.mjs`。舊存檔由 `ArcMeta.migrate` 轉成 v2(最深層 = 塔的進度,盧恩當起始流派)。
- **遊戲大廳 = 放很多遊戲的地方**:`遊戲大廳` 這一頁先是選遊戲的畫面(`ArcHub.html()`,遊戲清單在 `ARC_GAMES`,一筆有 id、name、tags、blurb、`cover()`、`progress()`、`open()`;`ready:false` 不顯示)。選了才設 `StudentApp.arcadeGame`,秘儀地城是 `'dungeon'` → 全螢幕主畫面。`setTab('arcade')`(選單上點「遊戲大廳」)會清掉 `arcadeGame`,回到選遊戲。加新遊戲:在 `ARC_GAMES` 加一筆,`open()` 裡設 `arcadeGame` 並在 `StudentApp.render` 加它自己的全螢幕判斷。每個遊戲要不要買看 `StudentApp.gameOwned(id)`;新遊戲加進 `ARC_GAMES` 後,老師設定頁自動多一個價錢欄。
- **主畫面的 3D 守護神獸**:守護獸已經是第四階、而且這一種有 `assets/pets3d` 模型(`ArcLobby.pet3dKey()`)時,祭壇上換成 3D 模型 —— `ArcLobbyScene.setPet3d` 和遊戲裡一樣用 `Object.create(PetRoom)` 當替身,載不到就留 2D 立牌。
- **大廳主畫面(2026-12-12)**:開啟之後的遊戲大廳是全螢幕頁(和守護獸房間一樣,`StudentApp.renderArcadePage`,條件 `arcadeFullPage()`)。背景是 `js/arcade/06b-lobby-scene.js` 的 `ArcLobbyScene`:圓形地下大廳 + 塔井 + 火把 + 浮空符文,鏡頭自己繞;色調跟層數(`ArcGame.BANDS`)、地上符文跟流派。**renderer 和遊戲共用**(`ArcGame.ensureRenderer()`),進遊戲前 `ArcLobbyScene.stop()`,回來時重畫會再 `mount`。介面刻意只留三樣:上中層數與「出發」、左下「備戰」鈕(開 `ArcLobby.prepHtml` 視窗:流派/天賦樹/流派覺醒/操作/聲音/玩法,`ArcLobby.prep` 記開在哪頁,Esc 或點外面關)、左上一顆選單鈕(`toggleRail`,只切 class 不重畫;左邊選單在這一頁平常是 `display:none`)。流派一層打到一半鎖住。大廳的石柱與祭壇是 Meshy 生成的模型(`assets/arcade3d/pillar.js`、`altar.js`,base64 GLB,各約 2000 面、1024 webp 貼圖,共約 0.7MB),`ArcLobbyScene.loadModels()` 載好才把程式畫的柱子換掉;模型大小與火把方向是量出來的(`measure`),換模型不用改座標。重做:Meshy `text-to-3d` preview(`should_remesh`、`target_polycount 6000`)→ refine 2k → `gltf-transform optimize --compress quantize --texture-compress webp --texture-size 1024` → 包成 js。備戰每一頁都是遊戲畫面:`schoolTab`(法陣圖鑑,`schoolView` 是正在看的那一派,看≠選)、`talentTab`(3.11.0:往下捲的長樹,一段一塊底板、三條路各一欄、核心在中間,上面有跳到各段的按鈕;節點狀態 `talState`,`talSel` 是右邊說明卡顯示的節點,手機上說明卡貼在畫面下方)、`awakenTab`(流派覺醒:上面四階卡片、下面六派各四格)、`controlTab`(操作方式,一種一張卡,資料在 `ARC_CONTROLS`(01-data.js):走路/選牌/放招三步各畫一張小圖 `ctrlPic`,點卡片就換、存在 `ArcMeta.data.control`;暫停 → 遊戲設定也從同一份清單列)。**暫停畫面(3.7.1)**只有繼續遊戲 / 遊戲設定 / 先離開;`ArcUI.settings()` 放操作方式、出牌提示、聲音、組合表,Esc 一層一層退(組合表 → 設定 → 暫停 → 戰鬥)。**出牌提示**:`ArcMeta.data.hint`(沒設 = 開),`ArcUI.comboFits()` 找出能和已選的牌湊成 2~3 張組合的手牌,加 `.is-fit`(3.7.2 起:浮起 8px + 一閃一閃的金白光)。**手牌卡面(3.7.3)**:只留插畫、右上屬性、效果數值、最下面的技能名色條(底色 = 分類,分類名放在 title);符號只在沒插畫或插畫載不到時露出來,英文名不顯示。**遺物卡稀有度(3.7.3)**:選遺物與商店的 `.arc-choice` 加 `is-rar rar-N`(`ArcUI.relicRar`),底色、框線、內線跟著銅/銀/金/幻彩。稀有度一律用 `arcRelicTier(def, lv)`(01-data.js)算:固定遺物看 `rarity`;可升級的 I 銅、II 銀、III 金,表三把 III 標成幻彩級的加 `peak: 4`。**稀有度比例(3.10.2)**:通用和六派都一樣,固定遺物 銅 10% / 銀 50% / 金 30% / 幻彩 10%(每派 20 件 = 2/10/6/2,通用 30 件 = 3/15/9/3),可升級家族 10% 的 III 階是幻彩(每派 1 組、通用 2 組);冒煙測試 2e 會擋比例。新增或改遺物等級時要維持比例,強度跟著等級調。出現機率:幻彩 0.7(金 1.6、銀 3.5、銅 6),商店幻彩 200 金幣。**施放範圍提示(3.7.2)**:`js/arcade/05c-aim.js` 的 `ArcAim` 包住 `ArcGame.draw`,選好牌時在地上畫灰色範圍、跟著 `G.aim()` 轉;開關 `ArcMeta.data.aimHint`(沒設 = 開)。形狀表 `js/arcade/01e-cast-shapes.js` 是產生的:改了招式效果就跑 `node tools/build-cast-shapes.mjs` 重產(`--check` 只檢查是否過期,冒煙測試也會擋)。第一次按出發:開場動畫 → 操作說明視窗(`ctrlHelpHtml`,`ArcMeta.data.seenControls`,按確認才 `launch`;✕/Esc/點外面 = 先不出發)、`guideHtml`。從大廳進第一層帶 `opt.picked`,遊戲裡就不再跳選流派的視窗;同一次遊玩打完一層進下一層時照樣在遊戲裡選。手機上備戰視窗佔滿畫面。
- 遊戲結果**不影響**班級積分、守護獸經驗、兌換;只有自己的星塵/天賦/成就。
- 守護獸系列的開局加成在 `PET_SERIES_GAME`(01-constants.js);選守護獸的畫面只有在該班開了遊戲大廳時才顯示。
- **成就 57 個(`ARC_ACHIEVEMENTS`;3.42.0 起秘儀地城 46、卡牌收藏 6、拼圖指揮隊 5,判斷都走 `ArcMeta.checkAch`,細節在 `docs/遊戲設計/秘儀地城.md` 第 10 節)不在遊戲裡顯示**:學生端左邊選單「成就」(`js/arcade/07-achievements.js`,tab key `achieve`,和遊戲大廳同一個開關)。遊戲只在結算時說解鎖了什麼。成就只能加在陣列最後(已拿到的用 id 記)。徽章圖放 `assets/arcade/ach-<id>.png` 後把 id 加進 `ARC_ACH_ART`。
- 美術 prompt 表:`docs/美術提示詞/秘儀地城/`(2026-12-26 起一類一份,總表在那裡的 `README.md`;成就徽章與等級外框在 `docs/美術提示詞/成就/`。全遊戲 471 張:卡牌 119、大招 42、遺物 230、流派徽章 6、成就徽章 30 …;每張圖一整段,直接複製;改卡牌、遺物、怪物時要一起改對應那一份。做好後放 `assets/arcade/`,找不到圖要退回程式畫的)。
  - **卡牌插畫 119 張已接(2026-12-15)**:縮成 240×360 webp 放 `assets/arcade/cards/card-<流派>-<卡id>.webp`,原圖在 `guardian-art/originals/arcade/cards/`。`ArcUI.cardArt(id)` 依 `ArcGame.opt.school` 找圖,流派要列在 `ARC_CARD_ART`(05-ui.js 開頭);手牌加 `has-art`,符號疊在插畫上方留白處。易經 9 張插畫給 22 張牌共用(同卦同 id)。
  - 對檔名:Midjourney 的原檔名是 prompt 開頭 + uuid,把 prompt 正規化(非英數→`_`)後比前綴就能一張不差地對回 prompt 表的檔名。遺物 230、流派徽章 6 也接了(2026-12-16),**美術表全部到齊**(之後缺圖的遺物 id 列進 `ARC_RELIC_NOART` 就會退回 emoji)。
  - 遺物/流派徽章:綠幕去背用 `tools/clean-relic.py`(邊緣估背景色 → 四邊 flood → 清內部小塊背景 → 去溢色 → 裁切置中);輸出縮成遺物 128、流派 192 的透明 webp,放 `assets/arcade/relics/`、`assets/arcade/schools/`,原圖在 `guardian-art/originals/arcade/relics|schools/`。顯示用 `ArcUI.relicIcon(def)`、`ArcUI.schoolIcon(s)`(`.arc-ico` 跟著外框字級縮放;載不到退回 emoji)。`CIRCLE` 留著給背景跟主體分不開的圖用(裁成圓形)。
  - **其他已接的圖(2026-12-15)**,原圖都在 `guardian-art/originals/arcade/<類>/`:
    - 大招特寫 42 張 → `assets/arcade/ults/ult-<組合id>.webp`(960×540)。`ArcUI.castName` 放大招時在 `#arcUltCut` 斜切橫幅閃 1.1 秒;`ARC_ULT_ART` 直接從 `ARC_DECKS` 的 ult 組合算出來,新增大招要記得補圖。
    - 地板 4 張 → `assets/arcade/floors/floor-<1~4>.webp`(512),`ArcGame.floorImg(n)` 載一次快取;`buildFloor` 用 pattern 鋪(一格 340px)再壓暗 50%,圖沒載好先畫程式石磚、載好後重畫貼圖。
    - 開場 6 張 + 大廳 → `assets/arcade/intro/`(1280×720)。`ArcUI.intro` 每幕用 `intro-<s>.webp` 當 16:9 背景、守護獸站下方;有圖時不疊程式的裂縫與符文圈。`lobby.webp` 是遊戲大廳選遊戲那頁的地城封面。`ARC_INTRO_ART` 一個開關。
    - 遊戲成就 30 張 → `assets/arcade/ach-<id>.png`(256),已登記 `ARC_ACH_ART`。
    - **怪物 11 隻 3D 模型(2026-12-16)**:老師在 Meshy 用圖生 3D,分享連結 → `meshy-cli api GET /image-to-3d/<id>` 拿 GLB(原檔 35~170MB、88 萬~480 萬面,太大沒進 repo)→ `gltf-transform weld / simplify(一般 5000 面、Boss 9000;樹妖減不下去停在 2.3 萬)/ resize 512 / webp / quantize` → base64 包成 `assets/arcade3d/mon-<type>.js`(180KB~1.2MB)。
    - **有骨架的怪(3.6.3)**:骨弓手、咒術師、影刺客、霧影騎士、深淵樹妖、混沌守門者換成 Meshy 綁骨版(分享連結指向 rigging 任務 → `api GET /rigging/<id>` 的 `basic_animations.walking_glb_url`,模型 + 走路動作一起;原本就 1 萬面,只 resize/webp/quantize,三隻小怪再減到 5000)。引擎:`modelBox` 用骨頭姿勢算外框(綁骨網格的頂點量出來會差上百倍)、`cloneSkinned` 重新綁骨、每隻一個 `e.mixer`,在 `poseEnemy` 裡推進(凍住停格、緩速變慢、不再上下彈)。
    - **琥珀金改旋轉光束(3.6.2)**:`arcSpinBeam`(04b)是跟著人、`dur` 秒轉一圈的光束,每幀用目前角度判定,同一道光對同一隻怪只打一次;角度公式 `arcSpinAng` 特效(04k `acElectrum`)也用同一條,畫面和判定才對得上。
      `ArcGame.loadMonsters()`(`buildFloor` 呼叫)只載這一層會出現的怪與這一層的 Boss,解析好的放 `ArcGame._mon[type]`;`buildEnemyMesh` 照舊先畫幾何體,有模型就 `useMonModel` 量幾何體大小換掉(高 1.4 倍、寬上限 1.6 倍,Boss 有最低身高),所以碰撞不變、載不到也不會開天窗。模型正面是 +z,和程式畫的一樣。材質每隻複製一份(閃白、冰凍各自變色),自發光墊 0x16141f 讓暗色怪看得到。動作只有原本的上下彈跳,沒有骨架動畫。
- **敵方子彈(3.7.4)**:`ArcGame.enemyShot(..., extra)` 的 `extra.kind` 決定長相(`ebMesh`):arrow 骨弓手、hex 咒術師、blade 霧影騎士、thorn 深淵樹妖、chaos 混沌守門者、shard 反射彈、沒寫是 orb。小怪的 kind/顏色寫在 `ARC_ENEMIES[type].bullet`,Boss 的在 `bossAI` 的 `shotKind`。`children[0]` 一定是光暈(閃避會調淡它)。同時最多 `EB_CAP` 70 顆(省電 45):滿了小怪不射,Boss 擠掉最舊的小怪子彈;小怪子彈 `reach` = 射程 + 4 格,最後 0.25 秒縮小消失。新增會射的怪要給 `bullet.kind`,沒有就退回圓球。
- **房間美術(3.9.2)**:牆、門、終點傳送門的樣子在 `js/arcade/03d-room-art.js`(`ArcRoomArt.walls / door / portal`),03c 的 `buildRoom / buildDoor / buildProp` 只決定擺哪裡;碰撞、門開關都沒動。牆磚、城垛、扶壁用 InstancedMesh(一種一次畫完)。會動的東西(水晶閃、火盆、箭頭、鐵柵光幕、漩渦)放進 `this._roomAnim`,`draw()` 每格叫一次。省電畫質不畫傳送門的碎晶、光柱、光點和符文貼圖。
- **迷宮地圖(3.8.0)**:一層 = 一座迷宮(`js/arcade/03c-maze.js` 的 `ArcMaze.gen(floor, seed)`,9×7 格):起點 → 10 間戰鬥房一路連下去 → 傳送門;商店、事件(和機率出現的營火/事件)是掛在戰鬥房旁邊的死路分支。房間 `ArcGame.W/H` 26×17(52×34 公尺,舊地圖的四倍),鏡頭跟著主角。進戰鬥房 → 門關上(紅柵欄)→ `startWave(d)` 打 1~3 波(`room.cnt`,前面的房多半 1 波、後面多半 3 波,怪數依房間與波次)→ `waveCleared` 選遺物 → `roomDone` 開門;第 10 間 Boss 層是 Boss 房。`this.wave` 現在是「第幾間戰鬥房」、`this.sub/subN` 是房內第幾波,舊的方法名(startWave / waveCleared / betweenWaves)保留,因為 03b、08-audio 有包它們。分支房第一次走進去才開商店/事件(`betweenWaves(go, kind)`),用過就只是空房。十間打完傳送門才開,走進去 `floorCleared`。存檔多一個 `maze`({seed, cur, done, used, seen},`mazeState/loadMaze`);沒有 maze 的舊存檔會把前面幾間當打完、從第 wave 間接著打。存檔點 cp = 第 5 間打完選好遺物那一刻。小地圖 `ArcUI.minimap()`(`#arcMap`,右下角 SVG,只畫走過和看得到的房間);換房間黑幕 `ArcUI.fade()`。預覽頁(之前給老師看的)已經不用。
- **場景插畫(3.8.1)**:商店、營火、事件視窗頂端用 `ArcUI.sceneArt(name, emoji)` → `assets/arcade/scenes/<shop|camp|event-<id>>.webp`(960×540,原圖 `guardian-art/originals/arcade/scenes/` 先切掉 MJ 的黑邊再裁 16:9);新增事件要補一張 `event-<id>`,沒有圖會自動退回 emoji。怪物肖像原圖在 `guardian-art/originals/arcade/mon-icons/`,用 `tools/clean-relic.py` 去背(樹妖是洋紅底,一樣能去)。
- **圖鑑(3.8.0)**:大廳左下「備戰」上面的「圖鑑」鈕,`js/arcade/06c-codex.js`(`Object.assign(ArcLobby, …)`):卡牌(六派切換,每類先列牌、再列組合技)/ 怪物(小怪 + Boss,怪物圓章用 `assets/arcade/monsters/mon-<type>.webp`(3.8.1,192px 去背;載不到退回 `DEX_MON_ICON` 的 emoji))/ 遺物(通用 + 各派,固定與可升級分開,可升級三階一行一階)。沿用備戰視窗外框,`redraw` 用 body 的 `data-key` 判斷要不要保留捲動位置。**組合技一律用卡牌插畫說明**:`ArcUI.comboRowHtml(school, combo)`(遊戲中的組合表 `showRecipes` 和圖鑑共用),圖在上、字在圖外面,窄的時候說明換到下一行;同類任選的組合顯示「X 任選 N 張」加那一類的小卡。新增怪物要補 `DEX_MON_ICON`、`DEX_MON_AI` 或 `DEX_BOSS` 的說明。
- 學生模擬裡有「老師試玩(預覽限定)」,只存本機不寫雲端。
- **流派數據與排行榜(3.10.0)**:`js/arcade/08c-stats.js`(ArcStats)包住 ArcGame 的方法記數字,不改戰鬥邏輯,存在 `ArcMeta.data.stats`(`by[期別][流派]` 的 die/clr 每層陣亡與通過、wv/wt 波數與秒數、clean 無傷波、hit 最高單擊、dmg 傷害來源、rpick 選了哪些遺物;`best`、`tot` 給排行榜)。傷害來源 key:`c:/k:/u:<id>` 單張/組合/大招、`m:<src>` 擊破等機制、`r:<遺物id>`,寫在招式程式裡用 `ownedRelic` 判斷的遺物分不出來,記成 `r:?`(其他遺物)。
  - **調了流派強弱就在 `js/arcade/01f-tune-log.js` 的 `ARC_TUNE_LOG` 最上面加一筆**(id、version、date、school、text):新的一筆就是新的期別,之後的數字分開算,老師頁可以對照前一期。只留最近 3 期。
  - 老師端原本有「數據成果 → 流派數據」頁(分班、對照上一期、老師自己記的調整筆記),**3.10.5 照使用者意思拿掉了,流派數據只放遊戲裡**。`js/feature-arc-stats.js` 只剩 `ArcStatsPub`。老師以前記的筆記還在 `users/{uid}.arcTuneNotes`,只是沒有畫面讀。
  - 排行榜:大廳左下角(`js/arcade/06d-board.js`)。`ArcMeta.saveBoard()` 把四個數字寫到 `classes/{班}/arcadeBoard/{uid}`(只有 uid、學號、時間、總層數、無傷波數、各流派層數與最高單擊),規則只讓同班學生讀、只能寫自己的;名字由畫面用全班名冊換,別班看不到。
- **繞身技能的轉法(3.10.6)**:`ArcGame.orbitAdd` 多了 `path`(ring 原本的轉法 / in 由外往內收網 / out 由內往外再收回 / breathe 交錯呼吸 / dual 雙層反轉 / seek 待命追擊)和 `knock`(打到推開,Boss 不吃),寫在 `03-engine.js` 的 `orbitRing`、`orbitSeek`;施放提示範圍用 `orbitSpan`。起因:怪走過固定半徑的環只要 0.6 秒,常常貼到主角身上,只加大半徑反而更糟。測試 `tests/00f-arcade-orbit.mjs`。3.19.2:繞身技能推開時 `knockStun` 讓怪停住腳步(`e.knock.stun`,`updateEnemies` 在 stun 期間不跑 enemyAI),力道 0.8 → 1.2;新轉法 bounce(愚者陀螺)、chain(巨蟒鱗片)、guard(黃金磚)、eight(化學婚禮),`hitR` 可放大碰撞半徑;巽・風改成繞身轉的地形、水風井改成往外擴的水波、青銅巨人改成兩顆齒輪(`bronzeGear`)。地形可以寫 `hint` 指定施法提示。其他擊退(衝刺等)沒有 stun。
  - 學生看的流派數據(3.10.1):大廳左下角「流派數據」(`js/arcade/06e-school-stats.js`),讀 `classes/{班}/arcadeStats/pub`。這份只有合計數字(`ArcStats.pubSummary`,不含名字和 uid),3.35.0 起主要由卡牌收藏的伺服器整理(`cards-worker/src/arcade-stats.js`,學生自己送這一期的數字,不用老師開著);老師端 `ArcStatsPub`(`js/feature-arc-stats.js`)留著當補位,在老師開著系統時每小時整理一次:把老師所有班的地下城資料合起來、少於 5 人的流派只放人數,寫進每一班的 pub;規則只讓導師寫、只能叫 pub、欄位只能是 ep/at/total/minN/s。學生端的調整紀錄只列 `ARC_TUNE_LOG`,老師自己記的不給學生看。期別不符(調過流派還沒重新整理)就顯示「還沒整理出來」。
  - 學生模擬裡的流派數據也讀雲端的 pub(老師讀得到),老師在預覽看到的就是學生看到的。
  - 左下角四顆鈕(出發準備、圖鑑、排行榜、流派數據)都加 `arc-home-dock-btn` 和 `--dock-i:0~3`,位置和大小由 `css/arcade.css` 的 `--dock-w/--dock-h/--dock-gap` 決定(電腦 188×56、寬 ≤760px 164×48、高 ≤500px 150×40)。要再加一顆就給它下一個 `--dock-i`,**而且那顆自己的 class 要有底色和 `position: absolute`**(`.arc-home-dock-btn` 只管位置大小;3.10.1 的流派數據鈕就是少了這段被 3D 場景蓋住,`tests/00-static.mjs` 會檢查)。

### 技能特效(ArcVfx,2026-12-12)
- `js/arcade/04e-vfx.js` 是特效引擎,**全部程式畫,沒有用圖**:4×4 粒子圖集(火花、餘燼、冰晶、煙、金幣、葉子、愛心…,canvas 畫的)+ GPU 點精靈(最多 3000 顆,加亮/一般兩組)、流派法陣(`circleTex(school)`:盧恩字、羅馬數字、八卦、黃道、干支、煉金符號,會一筆一筆畫出來)、弧形斬擊 shader、光柱、閃電、護盾泡泡、4 盞共用點光源(開場就放進場景,不要中途加燈,會讓整個場景重編 shader)。
- 引擎的 `puff / shock / zone / bolt / spikeFx / arcFx`、子彈、命中、死亡都改走 ArcVfx,所以六派一起變好看;`cast()` 每一招都叫 `ArcVfx.castMark`(腳下法陣 + 牌字,大招再加光柱)。
- 專屬特效:`ArcVfxSkill[fx](G, ctx, made)`,在 `castFx` 做完牌效果之後叫,`made` 是這一招新生的子彈/地形/預告圈/分身。只加長相(`b.vfxTrail`、`b.vfxEnd`、`z.vfxTick`),不碰判定。盧恩在 `04f-vfx-rune.js`,其他五派照同樣的方式各加一個檔。
- 太慢(連 2 秒每格 > 28ms)自動 `q = 0.5`:粒子減半、關光源。
- **六派各一個檔、各一種調性**(圖集已擴成 8×4,16–31 格是流派形狀:牌、墨、濺墨、陽爻、陰爻、符、雲、泡泡、齒輪、水滴、月、玫瑰、行星、漩渦、羽毛、六角):
  `04f` 盧恩、`04g` 塔羅(翻牌、星光)、`04h` 易經(水墨:墨用**一般混合**會讓地板變暗,底下先墊一層淡宣紙光才看得出來;朱紅卦印、太極、八卦、水墨山)、
  `04i` 占星(地上一片夜空、星座連線、行星 Sprite、黑洞)、`04j` 天干地支(黃符、生肖大字光影、五行盤、三合三角)、`04k` 煉金術(燒瓶、齒輪、泡泡池、鳥)。
  每派在 `ArcVfx.THEMES[school]` 登記 `cast / hit / trail / zone`(出手、命中、子彈拖尾、地形環境),再加各招的 `ArcVfxSkill[fx]`。
  畫貼圖用 `V.paint(key, w, h, fn)`(同 key 只畫一次),會動的圖用 `V.sprite`。
- **特效不能拖垮遊戲**:引擎會叫的入口(castMark/hit/trail/zoneTick/update…)在 04e 最後統一包 try/catch;各派要「晚一點做」一律用 `V.later(t, fn)` / `V.soon({t, fn})`(也包好了),不要直接 `G.later.push`。

### 背景音樂與音效(ArcAudio,2026-12-16,3.7.0)
- 聲音全部是 Web Audio **當場合成,沒有音檔**。合成器在 `vendor/sound-kit/`,是從私人倉庫 `znxuyz/sfx-library` 的 `player/` 複製過來的(那邊有試聽頁和量音量的工具)。**要改聲音先改 sfx-library,量過再複製過來**,不要只改這邊的副本。
- `js/arcade/08-audio.js`(ArcAudio)只管「什麼時候響什麼」:把 `ArcGame`、`ArcCombat`、`ArcUI`、`ArcLobbyScene` 的方法包一層,原方法跑完再出聲,每個掛勾都包 try/catch。組合技直接 `SoundKit.sfx(組合 id)`,新增組合技要在 sfx-library 的 `sound-kit-schools.js` 補一行,不然只會響通用的 comboFire。
- 預設老師端開、學生端關(跟 `SFX.defaultOn()`),存在 `localStorage['arc_audio']`;關著時完全不建立 AudioContext。第一次 pointerdown/keydown 才開始放;分頁到背景會暫停。開關和兩個音量在備戰視窗「聲音」分頁,暫停選單也有開關。
- 04q 大招原本的幾聲(跟著領地戰的 SFX 開關)在 ArcAudio 開著時會讓開,避免疊兩次。
- 測試:`node tests/00b-arcade-smoke.mjs` 的假環境不會點畫面,所以不會真的出聲;要驗掛勾,照那支的做法先呼叫 `ArcAudio.setOn(true)` 再打一層。

## 1.1.5 3D 守護獸(2026-12-09)

- 房間裡**有 3D 模型的守護獸用模型**,其餘照舊 2D 立牌。目前有 `bear-guardian`(Meshy 雙足骨架版 4db264eb…,站姿手放下)、`cat-guardian`(石虎守護神獸,老師叫牠雲豹;Meshy 四足骨架 9783e63f…,只有 walk/run 沒有待機動作,用 `--soft-head` 打包)、`salmon-guardian`(櫻花鉤吻鮭守護神獸,Meshy c7015831…,**沒有骨架**:`pack.mjs model.glb - - out.glb`,房間裡用頂點著色器擺尾 `addSwim()`,頭要在模型 +z;`float` 浮空高度、`face` 停下時斜對學生)、`pheasant-guardian`(帝雉守護神獸,Meshy 1988f563…,**Meshy 通用自動骨架 SmartRig**:骨頭只有編號、沒有動作,`MODELS[key].bird` 寫哪幾根是翅膀/腳,`setupBird`/`driveBird` 每幀轉骨頭:停著收翅、移動時起飛拍翅、腳往後收、身體前傾;翅膀角度依骨頭方向自動算:飛時翅面轉平 85°、收時往後往下貼身)、`magpie-guardian`(台灣藍鵲守護神獸,Meshy 3ea42437…,**Meshy 沒綁成功,骨架是我們自己做的**:`tools/pet3d/rig-bird.mjs` + `rigs/magpie-guardian.json`(骨頭位置用手量),骨頭有名字 wingR1…;打包要 `--soft-head`(翅尖比頭骨高,不然會被算成頭))、`pangolin-guardian`(穿山甲守護神獸,Meshy bdba9bca…,原檔 218 萬面 98MB,**先用 meshoptimizer 簡化到 1.5 萬面**再用 `rig-quad.mjs` + `rigs/pangolin-guardian.json` 自己綁四足骨架,`MODELS[key].quad` + `setupQuad`/`driveQuad` 程式走路:對角腳一起擺、往前擺時彎膝)、`deer-guardian`(山羌守護神獸,Meshy 四足骨架 d5c1e82d…,有 walk/run,跟石虎一樣用 `--soft-head` 打包)、`macaque-guardian`(台灣獼猴守護神獸,Meshy 雙足骨架 65966704…,有 walk/run,跟黑熊一樣用預設硬頭打包)、`leopard-guardian`(台灣雲豹守護神獸,Meshy 四足骨架 15578350…,有 walk/run,`--soft-head`;**原檔每個面的法線各自獨立**,頂點 10.7 萬合不起來,打包後 `simplify.mjs … 15000 --smooth`(拿掉法線→合併→簡化→算平滑法線),5MB → 1.3MB;特效 `iceGuardian`;**Meshy 把雲豹的骨架綁反了**:骨架的頭在模型屁股那端,模型真正的頭(在 -x)綁在 tail 骨頭上。所以 `MODELS` 寫三項:`yaw: Math.PI / 2`(把頭轉到 +z;寫成 -90° 會屁股對著學生)、`still: /^tail/`(真正的頭不跟動作,不然走路垂到地上;3.23.1 凍成 neck/head 是凍到尾巴,沒用)、`backwards: true`(動作倒著播,不然腳往後踩)。重綁骨架後拿掉這三項)、`serow-guardian`(台灣長鬃山羊守護神獸,Meshy 四足骨架 85eab1ed…,有 walk/run,原檔就是 1.5 萬面、頭朝 +z、骨架沒綁反,`--soft-head` 打包就好;特效 `cliffGuardian`)、`spoonbill-guardian`(黑面琵鷺守護神獸,Meshy 1bc60153…,**沒有骨架**,跟藍鵲一樣自己綁:先 `simplify.mjs … 15000 --smooth`,再 `rig-bird.mjs` + `rigs/spoonbill-guardian.json`(捲捲的頭冠比肩膀寬用 `headMaxX`、長嘴垂到胸前用 `beakMinY/beakMinZ` 歸到頭),`--soft-head` 打包;`bird.legFly` 讓長腳飛的時候往後伸直;特效 `rainbowGuardian`)、`dolphin-guardian`(台灣白海豚守護神獸,老師直接給 GLB:**Meshy 通用骨架**,骨頭只有編號、沒有動作,打包 `pack.mjs x.glb - - out.glb --soft-head`;`MODELS[key].dolphin` 寫哪幾根是背到尾巴、胸鰭、尾鰭,`setupDolphin`/`driveDolphin` 轉骨頭:尾巴**上下**擺(魚才是左右擺)、點牠抬頭躍起再入水;特效 `oceanGuardian`)、`qilin-guardian`(麒麟守護神獸,老師直接給 GLB:Meshy 四足骨架、骨頭有名字,但**檔案沒有走路動作**,打包 `pack.mjs x.glb - - out.glb --soft-head`,用 `MODELS[key].quad` 程式走路;骨頭名字裡的點 three.js 會拿掉(`frontUpr.R` → `frontUprR`);特效 `fireGuardian`)、`fenghuang-guardian`(鳳凰守護神獸,老師直接給 GLB:Meshy 通用骨架,跟帝雉一樣用 `MODELS[key].bird` 寫翅膀、腳的骨頭編號;`pack.mjs x.glb - - out.glb --soft-head`;`fold` 收翅方向改直一點才貼身;特效 `phoenixGuardian`)、`pixiu-guardian`(貔貅守護神獸,老師直接給 GLB:Meshy 四足骨架,`Walking`、`Running` 就在同一個檔裡,`pack.mjs x.glb - - out.glb --soft-head` 會自動改名成 walk、run;特效 `pearlGuardian`,水晶珠是新零件 `orbs`)、`ninetail-guardian`(九尾狐守護神獸,老師直接給 GLB:Meshy 四足骨架,但**後腳被認成尾巴**(左後 `spine_05/04/03`、右後 `spine_08/07/06`),附的走路後腳不動,所以 `pack.mjs … --soft-head --no-anim` 丟掉動作,用 `quad` 走路;尾巴五串寫在 `quad.fan`;特效 `foxfireGuardian`)、`xiezhi-guardian`(獬豸守護神獸,老師直接給 GLB,打包同貔貅;特效 `justiceGuardian`)、2026-12-31 一次六隻(老師直接給 GLB):`nian`(年獸)、`xuanwu`(玄武)、`baihu`(白虎)打包同貔貅;`zhuque`(朱雀)同鳳凰;`kunpeng`(鯤鵬)用 `bird.hover` 一直浮著、`bird.tail` 擺尾;`qinglong`(青龍)8 萬面先 `simplify.mjs in.glb out.glb 22000 --smooth` 再 `pack.mjs`,新的 `dragon` 程式:停著尾巴盤起來(`curl` 每節轉幾度)、移動時蛇行。特效 `festivalGuardian`(紅燈籠是 `orbs` 的 `lantern: true`)、`tideGuardian`、`galeGuardian`、`emberGuardian`、`skyseaGuardian`、`azureGuardian`、`baize-guardian`(白澤守護神獸,同麒麟:四足骨架沒動作、用 `quad` 走路;特效 `wisdomGuardian`,金色長卷是 `swirl` 的 `scroll: true`)、希臘神話十二隻(3.90.0;四足獸用 `quad`,有翅膀的加 `wings`、會離地的加 `fly`;三隻鳥用 `bird`;飄在身邊的泡泡、雪花、羽毛是 `orbs` 的 `art: '名字'`,腳下魔法陣是 `circle`;海馬駒、斯芬克斯、涅墨亞獅的模型先用 `tools/pet3d/rig-fix.mjs` 修過)。有模型的守護獸**載好之前不顯示 2D 圖**(`_modelWait`),載失敗才 `petRevealSprite()` 退回 2D。
- `tools/pet3d/pack.mjs` 會讓頭變硬(頭骨原點以上 100% Head,下面 10% 過渡):Meshy 黑熊的頭原本有 10–60% 權重在肩膀/手臂上。**四隻腳的不要用**(頭在前面不在上面,「頭骨以上」會吃到背),打包加 `--soft-head`。
- 建模提示詞(人形、四足、有翅膀、長條、沒有四肢,整段複製):`docs/美術提示詞/3D建模/3D建模通用提示詞.md`。只管「綁骨架後不變形」——Meshy 不能拆配件、不能調權重,所以提示詞只規範形狀與姿勢(四肢分開、有脖子、配件不跨關節)。**特效不在 Meshy 做,用 three.js 畫**:`js/feature-petroom-fx.js`(`PetFx`),零件 swirl / stars / gem / drops 組合成 `PetFx.PRESETS` 裡的一套,`PetRoom.MODELS[key].fx` 指定用哪套;寶石黏在 spine 骨頭上。水流用一般疊色(淺色房間用疊加會變白),省電畫質不畫光點、星芒減半。
- Meshy 有的骨架單位是公分、外面縮 0.01:量大小要用 `skinnedBox()`(套骨架後的頂點),不能用 Box3.setFromObject。
- 模型:`assets/pets3d/<key>.js`(GLB 的 base64,約 1MB,用到才載);載入器 `vendor/three/GLTFLoader.js`(r147 UMD,用到才載)。
- 程式:`js/feature-petroom.js` 的 `MODELS`、`modelKey()`(從 2D 圖檔名認)、`setPetModel / usePetModel / drawPetModel`。
  走路播 `walk`、停下淡出回站姿 + 呼吸;面向:走路看前進方向、停下轉向學生;點牠跳(pick 認 `userData.petPart`)。
- 從 Meshy 到房間的整套步驟:`tools/pet3d/README.md`。雲端環境 `ClassroomManagementSystem2.0` 已開放 api/www/assets.meshy.ai;
  老師的 Meshy 是**免費方案,API 不能建立工作**(remesh、綁骨架會 402),只能下載老師在網頁上做好的(給模型頁網址)。
- 測試:`tests/46-room-page.mjs` 最後一段(模型載入、立牌收起、真滑鼠點牠會跳、走路時播 walk、沒模型的照舊 2D)。

## 1.2 最新:版本更新、意見回饋、交件與設定說明(2026-12-08)

- **版本資訊在 `js/00c-app-info.js`**:`APP_INFO.version/date` + `CHANGELOG`。
  **每次推上新功能或修 bug,都要在 CHANGELOG 最上面加一筆**(寫法見 `docs/意見回饋/意見回饋表單.md` 最後)。
  學生端、老師端「說明」第一類是「版本更新」;有新版本時學生的「說明」亮 1。
- **意見回饋**:`APP_INFO.feedbackUrl` 已填(https://forms.gle/V7ZScqb4i3tvd9iC8)。有網址才會出現:
  房間前牆上、門和布告欄中間的 3D 信箱,**跟著房間風格換樣子**(`RoomThemes.SPEC.*.mailbox`:
  postbox 紅郵筒 / birdhouse 青苔樹屋 / kotobako 和風木箱 / porthole 舷窗 / capsule 發光太空艙;
  `RoomThemes.mailbox`;熱區同電腦,`PetRoom.mailRect()` 投影、`StudentApp.placeHot` 擺)。
  老師要求選單裡**不放**意見回饋按鈕,只留房間裡這一個(說明頁的「意見回饋」段落仍有連結)。
  表單題目在 `docs/意見回饋/意見回饋表單.md`。
- 新文件:`docs/3D模型/3D模型交件說明.md`(老師要給什麼 3D 檔)、`docs/雲端設定/Firebase設定-新手版.md`。

## 1.3 最新:省讀寫、省電畫質(2026-12-07)

- **老師存檔等 3 秒合併**(`CLOUD_SAVE_DELAY`,`js/03-storage.js`,原本 0.8 秒)。
  每存一次公開名冊就重寫一次,全班在線學生各讀一次;連點加分現在只算一次。
  切分頁/關分頁仍會立刻寫。
- **老師端兌換紀錄不再整個集合一起訂**(`Cloud.watchPurchases`):
  改成「pending/paid 全部」+「最近 40 筆」兩條監聽合併。畫面本來就只顯示最近 30 筆已處理的。
- **3D 房間省電畫質**(`PetRoom.setLowQuality` / `watchSpeed`):進房間後量速度,
  平均一幀超過 45 毫秒就關影子、像素比降到 1,記在 localStorage `petroom-low`,
  之後一進來就是省電畫質。還沒有手動切回高畫質的按鈕(清 localStorage 才會回來)。
- **家具、房間風格、技能果實不列兌換紀錄**(老師說不需要):老師端兌換頁只列實體獎品
  (含改名卡);最下面是「技能果實兌換統計」長條(`FruitStats`,進頁時 `get()` 一次,
  `Cloud.countPurchasesByItem`)。學生端這兩類只顯示「未成立」的(點數不夠時要知道原因)。
  兌換單本身照樣寫 —— 扣點靠它,不能省。

## 1.4 最新:房間風格整套換裝、兌換分類、免確認(2026-12-03)

老師看過即時 3D 版之後的三個要求,加上一個順手修掉的 bug:

1. **換風格 = 整間房間換一套**,不是換牆的顏色。全部在
   `js/feature-petroom-themes.js`(`RoomThemes`),都用 canvas 畫,不載圖檔:
   | 風格 | 牆 / 地板 | 窗 / 窗外 | 燈 | 電腦桌 | 地毯 |
   |---|---|---|---|---|---|
   | 原木 wood | 米色粉刷 / 淺色木紋 | 方窗 / 藍天白雲(雲會飄) | 圓錐吊燈 | 木書桌 | 圓地毯 |
   | 森林 forest | 原木橫條(有凹凸) / 石板+草 | 粗木框 / 樹林 | 提燈 | 樹幹桌+小盆栽 | 葉子形 |
   | 和室 sakura | 木格柵和紙 / 榻榻米(布邊) | 和風圓窗 / 櫻花樹(花瓣飄落) | 和紙方燈 | 矮桌+坐墊+筆電 | 竹蓆 |
   | 海底 ocean | 水波光紋(會流動) / 沙紋 | 潛水艇舷窗 / 魚、海草、氣泡 | 水母(會漂) | 貝殼桌+珍珠螢幕 | 海星 |
   | 星空 night | 銀河(星星會閃) / 發光幾何線 | 霓虹框 / 彎月星空 | 星球+星環 | 懸浮控制台(全像螢幕) | 星象魔法陣(會轉) |
   - **家具也跟著換外型**(`RoomThemes.item()` / `FURNITURE`;原木維持
     `PetRoom.buildItem()` 裡那一套)。擺好的位置、方向不動,只換長相;
     每一件都蓋在原點、大小和原木那件差不多,所以 `RADIUS` 不用改:
     | 家具 | 森林 | 和室 | 海底 | 星空 |
     |---|---|---|---|---|
     | 睡墊 | 乾草窩 | 櫻花蒲團 | 半開大貝殼+珍珠 | 浮空月亮(會飄) |
     | 飯碗/水盆 | 木碗 | 漆器碗 | 貝殼碗 | 金屬碗+發光邊 |
     | 立燈 | 樹枝燈 | 和紙行燈 | 珊瑚燈 | 火箭(火焰會閃) |
     | 盆栽 | 蘑菇 | 盆景松 | 海草(會搖) | 發光水晶 |
     | 皮球 | 毛線球 | 手鞠 | 海灘球 | 小行星(會轉) |
     | 玩具箱 | 樹墩 | 漆盒 | 寶箱 | 太空貨櫃 |
     | 書櫃 | 樹枝架 | 和式矮櫃 | 沉船木架 | 全息書架 |
     會動的用 `g.userData.tick`。碗裡的飯/水面要比碗口高一點,不然會閃出放射條紋。
     `tests/42` 檢查每一件在五種風格都長得不一樣、換風格位置不變。
   - 牆是 `ExtrudeGeometry` 挖洞,窗洞可以是圓的,地上的光斑就是窗的形狀。
   - 換風格會**拆掉整個 roomGroup 重蓋**,舊的貼圖/形狀要 `dispose()`
     (`userData.own` 標記的才放;共用的家具材質不放)。
   - 電腦螢幕一律叫 `PetRoom.screen`(name `'screen'`),熱區照舊投影出來。
     `tests/46` 會用真的滑鼠把五種風格的電腦都點開一次。
   - **效能**:海底原本疊兩層全螢幕透明水波,量起來慢將近一倍 →
     牆的水波改成畫進牆的貼圖、整張貼圖流動,只有地板疊一層。
     加新效果之前先想「這是不是又一層全螢幕的透明」。
   - 「海邊」改名「海底」(`shells-data.js`)。老師架上那一筆的名字是舊的,
     學生端顯示時改讀型錄的名字。
2. **家具、房間風格不用老師確認**:`isSystemShopItem` 加上 `RoomShop.isRoomThing`
   (老師端自動扣點、自動發放,不進待發放)。學生端在老師端結算之前就
   **先當作已經有了**(`StudentApp.roomStudent()` 把 pending 的申請算進背包),
   餘額先扣掉還在路上的那幾筆(`pendingCost`)。點數其實不夠的話,
   老師端會判「未成立」,自然就不算他有。**扣點仍然只在老師端** —— 安全規則沒動。
3. **兌換分類**:左側選單的「兌換」變成和學習挑戰一樣的下拉
   (`store` → `shopRoom` 家具裝飾 / `shopFruit` 技能果實 / `shop` 獎品)。
   `shop` 這個 key 仍然是「獎品」那一頁,舊的 `setTab('shop')` 不會壞。
4. **左邊兩塊卡片的灰底**:`.side-rail` 是 `overflow-y: auto`,卡片的陰影被切成
   一塊方的灰底。拿掉陰影(`tests/46` 會檢查)。
5. **「這些功能暫時讀不到:作答紀錄(權限不足)」**:學生查「我交過這張考卷沒」時,
   沒交的那一份文件不存在,規則去讀 `resource.data.uid` 就直接判權限不足。
   `submissions` 與 `hwsubs` 的讀取改成「不存在時看文件 id 是不是自己的」。
   `tests/09-rules` 有補(本機要 `npm i -g firebase-tools` 才跑得了,
   CI 會在推上 main 時跑完再發布規則)。

## 1.5 最新:房間改成即時 3D(2026-12-02 晚上)

經過:先做了「照片版 + 五個站點」(9 公尺、450 張 Cycles 圖、算了 6 小時),
老師問「為何只能固定幾個點、轉視角是固定角度」—— 說明之後老師選了
**改成真的即時 3D,房間可以再大**。照片版與 Blender 的 room.py 都刪了。

- **three.js r147 的 `<script>` 版**,放在 `vendor/three/three.min.js`。
  **進房間才載**(`PetRoom.loadThree()`),老師端不多載 600KB。
  不用 ES module / 不載模型檔:file:// 下都會被擋。房間用程式蓋(`RoomThemes.build`)。
- **房間 12 公尺**(`PetRoom.ROOM`,改一個數字就好),後牆三扇窗、
  太陽從窗戶照進來有影子、天花板五盞燈。換風格見上面 1.4(`LOOKS` 只剩光與家具配色)。
- **走路**:拖曳看四周、WASD/方向鍵走、**點一下地板 = 守護獸走過去、
  點兩下 = 自己走過去**(手機靠這個)。穿不過牆、書桌、家具、守護獸。
  走遠了守護獸會跟上來。
- **守護獸**是一張 Sprite(那 32 張插畫),在 3D 場景裡,家具擋得住牠。
  **file:// 下瀏覽器不准把圖片放進 WebGL**,所以雙擊打開時退到一張蓋在
  畫面上的 `<img>`(`.room-pet-dom`)。測試是 file:// 開的,所以:
  `tests/42` 測 file:// 那條、`tests/46` 用 `openApp(..., { http: true })` 測正式那條。
- **擺設**:拖曳搬、點一下轉 45 度(存在 `placed[].r`)。
- **renderer 只建一次**:學生端每次重畫都換掉 HTML,WebGL context 一個分頁
  只能開十幾個,所以 canvas 是搬到新容器裡,不是重開。
- **電腦熱區**:每一幀把 3D 螢幕投影到畫面上(`PetRoom.deskRect()`)。
- 舊筆電的坑:一幀可能好幾百毫秒 → 走路的 dt 上限 0.12 秒(不然變慢動作)、
  點兩下用 `e.timeStamp` 判斷(不然永遠點不成兩下)。
- **老師端預覽**有「全螢幕」。

**老師還沒看過即時 3D 版。** 最該注意的是舊筆電跑不跑得動。

## 2. 照片版房間(已被 1.5 取代,只剩歷史)

`52f9d21`、`c0f6d65` 那兩次是照片版。要找回:`git log -- tools/blender/room.py`。

## 3. 這一輪已經做完並推上去的

| commit | 做了什麼 |
|---|---|
| `bdabe9a` | 判題:學生按「檢查看看」時老師的設定被丟掉(剪刀石頭布那個卡關的 bug) |
| `b7f9706` | 左側直式選單 + 房間改成站在裡面環顧四周 + 移除 Blockly |
| `37cdc2e` | 文件與學生說明跟著改 |
| `1d47356` | 學習挑戰變成下拉、拿掉橫的第二排、修蜂巢戰紀那一頁的重疊 |

### 導覽(全站一條)

- 上面那條深色橫向分頁列、頁首,**都拿掉了**。班級姓名進左上角毛玻璃卡,
  重新整理／登出固定在右上角。
- 左邊一條直的選單,固定在資訊卡正下方,每一頁都一樣。
  第一顆:房間裡是「擺設」,其他頁是「回房間」。
- 其餘:**學習挑戰**(下拉:測驗／蜂巢戰紀／積木冒險／邏輯挑戰)、作業(老師有開放才出現)、
  兌換、排行榜、說明。
- 內容區要留 `padding-left`(選單是 `position: fixed`,不佔位置)。
  **踩過兩次重疊**:`.student-main.is-war` 曾經把 padding-left 蓋回 12px。
- 手機(≤760px)縮成只有圖示的 58px 細條。

### 房間

已經改成即時 3D,見上面 1.5。相關檔案:`js/feature-petroom.js`、
`js/student/09-room-hud.js`(電腦熱區)、`css/room.css`、`css/room-page.css`、
`assets/room/items-data.js` / `shells-data.js`(型錄)、`vendor/three/`。

### Blockly 已整套移除

`vendor/blockly/`、`js/blocks/12-blockly.js`、系統設定裡的切換、
`tests/47-blockly-bridge.mjs` 都刪了。`BlockEdit` 這個門面也收掉,
呼叫端直接用 `BlockEditor`。老師說「我覺得算了」—— 不要再加回來。

## 4. 還沒做 / 老師知道但還沒動的

- **Google Drive 作業繳交**:程式做好了,老師還沒去設 Google OAuth。
- **一個班一個 Firebase 專案**:`js/00a-projects.js` 已經支援 `?c=601`,
  五個專案的建置步驟寫在文件裡,老師打算下學期再弄。
- **領地戰資料**:老師說下學期重開新的,**不用搬資料**。
- 老師還沒看過五種風格整套換裝的版本(1.4)。舊筆電跑不跑得動仍是最大的風險。
- **守護獸擴充**:老師要把守護獸擴成十系、每系 12 隻(台灣、中國、希臘、歐美、
  克蘇魯、北歐、古生物、元素精靈、星座、花之精靈;甜點精靈效果不好已拿掉)。prompt 全在
  `docs/美術提示詞/守護獸/`(每系一份),老師用 Midjourney 畫,**一系一系**交原圖。
  **2026-12-14 十系 120 隻全部收進系統**(甜點精靈拿掉了)。12-14 那批 76 隻的原圖沒進 repo(約 290 MB),在老師電腦裡,見 `guardian-art/originals/README.md`。
  每個系列在遊戲大廳有一種開局加成(`PET_SERIES_GAME`),新系列要一起補。
  老師把原圖上傳到 `inbox/`(GitHub 網頁上傳曾經整包跑到最外層,要先點進資料夾再上傳)。
  收到圖之後:`python3 tools/clean-pet.py inbox/ -o assets/pets/`(邊緣連通法去背、保留光效;
  有 rembg 會用 AI 補回被吃掉的白毛;畫了整片場景背景的用 `--ai-only`;pngquant 壓到每張約 80KB)
  → 淺色、深色兩種底都要看過 → `js/01-constants.js` 的 `PET_SPECIES` 加一行(`series` 指定系列,
  `STAGE_ICONS` 會自動用物種的 emoji 補)→ 原圖搬到 `guardian-art/originals/pets/` → 重產 `assets/pets/README.md` 的清單。
  選守護獸(老師的彈窗、學生自選)共用 `PetEngine.pickerHtml()`:**先選系列分頁、再選物種**,卡片放守護神獸那一階的圖。
- **學園徽章 / 徽章牆**(2.8.0):定義與老師端計算在 `js/feature-badges.js`(`SCHOOL_BADGES`,
  新增只能加在後面,id 不能改)。班級相關的由**老師端 `save()` 前的 `Badges.sync()`** 算,
  結果在 `student.badges = { got, f, c }`,`got`/`f` 經 `Roster.privateEntry` 送到 mine;
  加分紀錄用 `state.badgeLog.t` 當書籤只看新的(主文件只留 50 筆,所以要當下累加)。
  房間類(家具、風格、摸摸頭、早起)由學生端算,和徽章牆 `badgeWall` 一起存 `rooms/{uid}`
  (`saveRoomLayout` 已改成 merge,不能再改回整份覆蓋)。學生端在 `js/student/10-badges.js`;
  牆在 `RoomThemes.badgeBoard`(左牆矮櫃上方,畫布貼圖)。遊戲大廳的成就也能掛,id 加 `a:` 前綴。
  老師端「數據成果 → 徽章總覽」(`renderTeacherBadges`)看全班:房間與遊戲大廳的部分讀 rooms/arcade 集合,
  靠學生端寫進去的 `studentId` 對到人(uid 對不到學生)。門檻老師說先照現在這樣。測試:`tests/51-badges.mjs`。
  徽章插畫:prompt 在 `docs/美術提示詞/學園/學園徽章.md`,老師上傳到 `inbox/badges/` → 裁圓縮 256 放 `assets/badges/badge-<id>.png`
  → id 加進 `BADGE_ART`(沒登記的用 emoji)。**35 張已全部到齊(2026-12-15)**,原圖在 `guardian-art/originals/badges/`。
- **3D 守護獸**:目前房間裡守護獸還是 2D 圖。老師可能自己用 Meshy/Tripo 做 `.glb`。
  收到後用 three.js GLTFLoader 接;注意 `file://` 讀不到外部檔,要轉成 base64 的 .js
  (像 `assets/room/*-data.js` 那樣),每個模型壓在 1–2 MB 內。建模用圖的 prompt
  在 `docs/美術提示詞/3D建模/3D建模用圖.md`(目前只寫了黑熊)。

## 5. 踩過的坑(不要再踩一次)

- **測錯層。** 剪刀石頭布那個 bug 活了四天,因為測試直接呼叫
  `BlockJudge.runCompiled`,而學生走的是 `StudentApp.bkCheck()`,
  中間那一層把老師的設定(`drawFree`/`expectAll`/`seeds`)丟掉了。
  **要從學生真的會按的那顆按鈕開始測。**
- **不要懷疑老師的瀏覽器快取。** 我這樣猜過一次,是錯的,老師很生氣。
  他每次都有 Ctrl+F5。先查自己的程式。
- 新增 `.panel-card` 要記得給 `margin-bottom`(版面測試會抓)。
- `filter:` 不可以是空字串(不會形成堆疊脈絡,家具會畫到視窗上面)。

## 6. 檔案地圖(常動的)

```
js/01-constants.js            守護獸物種、進化門檻、預設加分規則
js/student/01-app.js          學生端主畫面、render()、房間頁
js/student/02-tabs.js         NAV 分類與 tabState、兌換商店(家具/果實/獎品)
js/student/09-room-hud.js     左側選單 + 資訊卡 + 房間裡那台電腦
js/feature-petroom.js         房間的互動(走路、擺設、燈光、原木那一套家具)
js/feature-petroom-themes.js  五種風格長什麼樣子(牆、窗、燈、書桌、地毯、每一件家具)
js/feature-shop.js            商店;家具/風格/果實免老師確認(isSystemShopItem)
logic/                        邏輯挑戰(獨立一頁,iframe;接點 js/student/11-logic.js、js/feature-logic.js)
js/blocks/                    積木冒險(01 定義 / 02 直譯 / 03 判對錯 / 04 編輯器)
assets/pets/                  守護獸插畫 {物種}-{egg|baby|adult|guardian}.png
assets/room/                  家具與房間風格型錄(items-data.js / shells-data.js)
docs/README.md                         文件索引(每份文件在哪個資料夾、做什麼用)
docs/美術提示詞/README.md            全部美術提示詞的目錄(秘儀地城、成就、守護獸、學園、卡牌、拼圖、3D 建模)
docs/美術提示詞/守護獸/           守護獸 Midjourney prompt,十系各一份(各 12 隻)
docs/美術提示詞/3D建模/3D建模用圖.md   給 image-to-3D 用的乾淨版圖
docs/3D模型/3D模型交件說明.md          老師要交哪些 3D 檔、骨架怎麼分工
docs/雲端設定/Firebase設定-新手版.md   Firebase 單專案 / 一班一專案,新手照做版
docs/意見回饋/意見回饋表單.md          Google 表單題目、圖示 prompt、版本更新寫法
js/00c-app-info.js            版本號、更新紀錄、意見回饋網址
assets/pets3d/                3D 守護獸模型(base64 GLB);整理工具 tools/pet3d/
firestore.rules               安全規則(改了要跑 tests/09-rules.mjs,用 emulator)
tests/                        49 套,檔名就是在測什麼
```
