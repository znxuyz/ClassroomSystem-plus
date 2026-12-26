# 秘儀地城 — 全遊戲美術 Prompt 表

這一份是**整個遊戲要的圖一次列完**(六個流派、全部的怪物與 Boss、遺物、場景)。照表生完就不用再補。

現在遊戲裡的東西都是程式畫的(怪物是幾何體、卡牌只有符號、遺物是 emoji),**沒有一張是「不做就不能玩」**。
圖丟回來之後,找不到圖的地方會自動退回現在的樣子,所以可以分批交。

## 總表

| A. 卡牌插畫 | 119 | 手牌、組合表(盧恩 22、塔羅 22、易經 9、占星 22、天干地支 22、煉金術 22) |
| B. 大招特寫 | 42 | 放大招時閃過畫面 |
| C. 怪物與 Boss(3D 建模用圖) | 11 隻 × 3 視角 = 33 | 地城裡的敵人 |
| D. 遺物圖示 | 230 | 三選一、商店、畫面上方的遺物列(390 項:可升級的 I/II/III 共用一張) |
| E. 流派徽章 | 6 | 大廳選流派 |
| F. 開場動畫與大廳 | 7 | 第一次進遊戲的故事、大廳主視覺 |
| G. 地板材質 | 4 | 每 10 層換一組 |
| H. 成就徽章 | 30 | 學生端左邊的「成就」頁 |
| I. 怪物肖像 | 11 | 大廳圖鑑的怪物圓章(3.8.0 加的) |
| J. 地城場景 | 7 | 迷宮岔路的商店、營火、事件橫幅(3.8.0 加的) |
| K. 41~60 層 | 39 | 地板 2、3D 建模用圖 8 隻 × 3、肖像 8、場景 5(3.28.0 加的) |
| K2. 61~80 層 | 38 | 地板 2、3D 建模用圖 8 隻 × 3、肖像 8、場景 4(3.29.0 加的) |
| K3. 81~100 層 | 37 | 地板 2、3D 建模用圖 8 隻 × 3、肖像 8、場景 3(3.30.0 加的) |
| H2. 新成就徽章 | 27 | 地城 16、卡牌收藏 6、拼圖指揮隊 5(3.42.0 加的) |
| H3. 等級外框與新成就徽章 | 16 | 外框插畫 12(銅銀金鑽石 + 8 款傳說)、新成就徽章 4(3.44.0 加的) |
| **合計** | **646** | |

> 易經只有 9 張插畫:牌庫 22 張裡同一張卦會重複出現(組合要「乾 ×2 + 坤」這種),重複的牌共用同一張圖。

## 怎麼用

1. **每一個灰框就是一張圖的完整 prompt**:在 GitHub 上按灰框右上角的複製鈕,整段貼進 Midjourney。每一段結尾已經寫好模型和比例(一般用 `--niji 8`,地板那一組用 `--v 6 --tile`),不用再另外加,也不用再到網站設定裡選比例。
2. 挑滿意的存下來,**檔名照標示**,原圖整包丟給 Claude —— 去背、縮圖、放進 `assets/arcade/`、接上程式都由它做。
3. **同一類先做一張滿意的**,再把它拖進 Midjourney 當 Style reference(`--sref`)生同類的其他張,整組才會像同一套。
4. 生不出來或不滿意的先跳過,不會卡住遊戲。

---

## A. 卡牌插畫(119 張,直式 2:3)

**符號不要讓 AI 畫** —— Midjourney 畫不準盧恩字、羅馬數字、卦象、星座符號,畫錯了會像錯字。
程式會把正確的符號疊在卡片上方中間,所以每一段都要求「上半部中間留空、不要任何文字符號」。

卡片的光暈顏色跟著「分類」走(和遊戲裡卡片底部那條色帶同色),孩子看顏色就知道哪幾張是一類。


### A1. 盧恩符文(22 張)

| 物質豐盛 | warm gold |
| 環境挑戰 | icy cyan blue |
| 行動力量 | fiery orange red |
| 人際溝通 | fresh spring green |
| 靈性循環 | soft lavender purple |


**`card-rune-fehu.png`** ᚠ 財富

```
a cascade of ancient glowing gold coins pouring around the horns of a sacred cattle, mystical occult card illustration, dark indigo night background with warm gold magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-rune-jera.png`** ᛃ 收穫

```
a golden wheat field under a huge harvest moon, thorny vines curling at the edges, mystical occult card illustration, dark indigo night background with warm gold magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-rune-othala.png`** ᛟ 領土

```
an ancient ancestral stone hall protected by a shimmering dome of light, mystical occult card illustration, dark indigo night background with warm gold magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-rune-hagalaz.png`** ᚺ 冰雹

```
huge crystal hailstones crashing down from a dark swirling storm cloud, mystical occult card illustration, dark indigo night background with icy cyan blue magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-rune-isa.png`** ᛁ 冰

```
a single tall spear of clear ice rising from a frozen lake, frost spreading outward, mystical occult card illustration, dark indigo night background with icy cyan blue magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-rune-nauthiz.png`** ᚾ 匱乏

```
rusty chains and a withered branch sinking into purple shadow mist, mystical occult card illustration, dark indigo night background with icy cyan blue magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-rune-thurisaz.png`** ᚦ 巨人

```
giant jagged stone spikes erupting from cracked ground in a line, mystical occult card illustration, dark indigo night background with icy cyan blue magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-rune-perthro.png`** ᛈ 命運之杯

```
a mysterious wooden dice cup tipping over, spilling glowing polished stones and stars, mystical occult card illustration, dark indigo night background with icy cyan blue magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-rune-uruz.png`** ᚢ 野牛

```
a mighty aurochs wild ox charging forward with huge curved horns, dust trailing behind, mystical occult card illustration, dark indigo night background with fiery orange red magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-rune-kenaz.png`** ᚲ 火炬

```
a blazing ancient torch launching a roaring fireball, mystical occult card illustration, dark indigo night background with fiery orange red magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-rune-algiz.png`** ᛉ 保護

```
majestic elk antlers forming a round protective shield of light, mystical occult card illustration, dark indigo night background with fiery orange red magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-rune-tiwaz.png`** ᛏ 戰神

```
a war spear pointing upward with a bright crescent sword slash arc behind it, mystical occult card illustration, dark indigo night background with fiery orange red magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-rune-sowilo.png`** ᛋ 太陽

```
a radiant sun disc with a burning halo shining over dark clouds, mystical occult card illustration, dark indigo night background with fiery orange red magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-rune-ansuz.png`** ᚨ 信使

```
a messenger raven riding a spiral of strong wind, feathers swirling, mystical occult card illustration, dark indigo night background with fresh spring green magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-rune-raidho.png`** ᚱ 旅行

```
an old wooden cart wheel rolling fast along a winding road with speed lines, mystical occult card illustration, dark indigo night background with fresh spring green magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-rune-gebo.png`** ᚷ 禮物

```
a glowing golden hook and chain pulling a wrapped gift box closer, mystical occult card illustration, dark indigo night background with fresh spring green magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-rune-wunjo.png`** ᚹ 快樂

```
a joyful little banner fluttering in the breeze with heart shaped petals floating around, mystical occult card illustration, dark indigo night background with fresh spring green magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-rune-mannaz.png`** ᛗ 人類

```
a magic standing mirror reflecting a shadowy twin silhouette, mystical occult card illustration, dark indigo night background with fresh spring green magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-rune-eihwaz.png`** ᛇ 紅豆杉

```
an ancient yew tree with bright red berries and glowing crimson sap, mystical occult card illustration, dark indigo night background with soft lavender purple magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-rune-ehwaz.png`** ᛖ 馬

```
a spectral white horse leaping through a round glowing portal, mystical occult card illustration, dark indigo night background with soft lavender purple magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-rune-berkano.png`** ᛒ 樺樹

```
a young white birch tree surrounded by soft healing green and white light, mystical occult card illustration, dark indigo night background with soft lavender purple magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-rune-dagaz.png`** ᛞ 黎明

```
the first sunrise breaking through darkness over mountains, purifying beams of dawn light, mystical occult card illustration, dark indigo night background with soft lavender purple magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

### A2. 大阿爾克納(22 張)

| 生命歷程 Ⅰ | warm gold |
| 生命歷程 Ⅱ | coral red |
| 生命歷程 Ⅲ | deep violet |
| 生命歷程 Ⅳ | sky blue |


**`card-tarot-fool.png`** 0 愚者

```
a carefree young traveler silhouette stepping off a cliff edge with a small white dog and a bundle on a stick, mystical occult card illustration, dark indigo night background with warm gold magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-tarot-magician.png`** I 魔術師

```
a magic wand pointing up over a table with a cup, a sword, a pentacle coin and three floating orbs of fire, ice and lightning, mystical occult card illustration, dark indigo night background with warm gold magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-tarot-priestess.png`** II 女祭司

```
a veiled priestess silhouette between a black pillar and a white pillar, a crescent moon at her feet, arrows of light piercing through, mystical occult card illustration, dark indigo night background with warm gold magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-tarot-empress.png`** III 皇后

```
a lush garden throne with a giant sunflower and small glowing hearts floating up, mystical occult card illustration, dark indigo night background with warm gold magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-tarot-emperor.png`** IV 皇帝

```
a stone throne carved with ram heads, a heavy scepter slamming the ground with a shockwave, mystical occult card illustration, dark indigo night background with warm gold magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-tarot-hierophant.png`** V 教皇

```
two crossed golden keys and a glowing paper talisman seal, mystical occult card illustration, dark indigo night background with warm gold magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-tarot-lovers.png`** VI 戀人

```
two pink hearts orbiting each other under an angel wing silhouette, mystical occult card illustration, dark indigo night background with coral red magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-tarot-chariot.png`** VII 戰車

```
an armored war chariot charging forward pulled by a black and a white sphinx, mystical occult card illustration, dark indigo night background with coral red magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-tarot-justice.png`** VIII 正義

```
a golden balance scale and an upright sword reflecting a beam of light, mystical occult card illustration, dark indigo night background with coral red magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-tarot-hermit.png`** IX 隱士

```
a hooded hermit holding a lantern with a star inside, mist all around, mystical occult card illustration, dark indigo night background with coral red magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-tarot-wheel.png`** X 命運之輪

```
a giant spinning wheel of fortune engraved with symbols, clouds at the corners, mystical occult card illustration, dark indigo night background with coral red magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-tarot-strength.png`** XI 力量

```
a gentle hand resting on a roaring lion head, an infinity sign glowing above, mystical occult card illustration, dark indigo night background with coral red magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-tarot-hanged.png`** XII 倒吊人

```
a figure hanging upside down from a living tree, a calm halo around the head, mystical occult card illustration, dark indigo night background with deep violet magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-tarot-death.png`** XIII 死神

```
a long dark scythe sweeping across with white rose petals scattering, mystical occult card illustration, dark indigo night background with deep violet magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-tarot-temperance.png`** XIV 節制

```
an angel pouring water between two cups, one foot on land and one in water, mystical occult card illustration, dark indigo night background with deep violet magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-tarot-devil.png`** XV 惡魔

```
two loose chains hanging from a horned dark pedestal, red eyes glowing in shadow, mystical occult card illustration, dark indigo night background with deep violet magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-tarot-tower.png`** XVI 塔

```
a tall stone tower struck by a huge lightning bolt, the crown on top blown off, mystical occult card illustration, dark indigo night background with deep violet magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-tarot-star.png`** XVII 星星

```
a falling star meteor streaking down over a quiet pool, seven small stars in the sky, mystical occult card illustration, dark indigo night background with sky blue magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-tarot-moon.png`** XVIII 月亮

```
a full moon over a misty path between two towers, a wolf and a dog howling, mystical occult card illustration, dark indigo night background with sky blue magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-tarot-sun.png`** XIX 太陽

```
a blazing sun with a smiling face sending a straight beam of light, sunflowers below, mystical occult card illustration, dark indigo night background with sky blue magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-tarot-judgement.png`** XX 審判

```
an angel trumpet blasting a beam of judgement light from the clouds, mystical occult card illustration, dark indigo night background with sky blue magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-tarot-world.png`** XXI 世界

```
a laurel wreath circle with a frozen hourglass in the center, time stopped, mystical occult card illustration, dark indigo night background with sky blue magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

### A3. 易經卜卦(9 張)

| 乾天坤地 | pale gold |
| 離火坎水 | orange red |
| 震雷巽風 | light electric blue |
| 艮山兌澤 | jade green |
| 太極 | silver white |


**`card-iching-qian.png`** ☰ 陽爻

```
a golden palm strike releasing a wave of qi energy, the heaven trigram of three solid lines floating as glowing bars, mystical occult card illustration, dark indigo night background with pale gold magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-iching-kun.png`** ☷ 陰爻

```
a sturdy wall of yellow earth rising from the ground like a shield, the earth trigram of three broken lines, mystical occult card illustration, dark indigo night background with pale gold magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-iching-li.png`** ☲ 陽爻

```
a pillar of fire erupting from the ground, the fire trigram floating in the flames, mystical occult card illustration, dark indigo night background with orange red magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-iching-kan.png`** ☵ 陰爻

```
a whip of rushing water lashing forward, the water trigram floating in the spray, mystical occult card illustration, dark indigo night background with orange red magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-iching-zhen.png`** ☳ 陽爻

```
a bolt of lightning dashing forward like a spear, the thunder trigram crackling, mystical occult card illustration, dark indigo night background with light electric blue magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-iching-xun.png`** ☴ 陰爻

```
a small spinning whirlwind of leaves deflecting arrows, the wind trigram swirling, mystical occult card illustration, dark indigo night background with light electric blue magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-iching-gen.png`** ☶ 陽爻

```
a heavy round mountain stone pressing down with gravity ripples, the mountain trigram, mystical occult card illustration, dark indigo night background with jade green magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-iching-dui.png`** ☱ 陰爻

```
a bubbling green marsh swamp with lotus leaves, the lake trigram, mystical occult card illustration, dark indigo night background with jade green magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-iching-taiji.png`** ☯ 陰陽

```
a balanced black and white yin yang symbol made of two koi fish swimming in a circle, mystical occult card illustration, dark indigo night background with silver white magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

### A4. 西洋占星(22 張)

| 火象 | fiery orange red |
| 水象 | ocean blue |
| 風象 | mint green |
| 土象 | sandy ochre |
| 行星 | lavender purple |


**`card-astro-aries.png`** ♈ 牡羊

```
a fiery ram with spiral horns charging, flames trailing, mystical occult card illustration, dark indigo night background with fiery orange red magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-astro-leo.png`** ♌ 獅子

```
a majestic lion with a mane of fire standing proudly, mystical occult card illustration, dark indigo night background with fiery orange red magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-astro-sagittarius.png`** ♐ 射手

```
a flaming arrow shot from a centaur bow toward the stars, mystical occult card illustration, dark indigo night background with fiery orange red magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-astro-cancer.png`** ♋ 巨蟹

```
a moonlit crab with a pearly shell guarding the shore, mystical occult card illustration, dark indigo night background with ocean blue magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-astro-scorpio.png`** ♏ 天蠍

```
a dark blue scorpion with a glowing poison stinger under water ripples, mystical occult card illustration, dark indigo night background with ocean blue magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-astro-pisces.png`** ♓ 雙魚

```
two fish swimming in a circle in a starry ocean, mystical occult card illustration, dark indigo night background with ocean blue magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-astro-gemini.png`** ♊ 雙子

```
two mirrored twin silhouettes made of starlight back to back, mystical occult card illustration, dark indigo night background with mint green magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-astro-libra.png`** ♎ 天秤

```
a floating silver balance scale among clouds, mystical occult card illustration, dark indigo night background with mint green magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-astro-aquarius.png`** ♒ 水瓶

```
a water bearer jar pouring a river of stars, mystical occult card illustration, dark indigo night background with mint green magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-astro-taurus.png`** ♉ 金牛

```
a sturdy bull made of stone and moss stamping the ground, mystical occult card illustration, dark indigo night background with sandy ochre magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-astro-virgo.png`** ♍ 處女

```
a maiden holding a sheaf of golden wheat in a calm field, mystical occult card illustration, dark indigo night background with sandy ochre magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-astro-capricorn.png`** ♑ 摩羯

```
a mountain goat with a fish tail climbing a rocky peak, mystical occult card illustration, dark indigo night background with sandy ochre magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-astro-pSun.png`** ☉ 太陽

```
a giant blazing sun planet with swirling solar flares, mystical occult card illustration, dark indigo night background with lavender purple magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-astro-pMoon.png`** ☽ 月亮

```
a silver crescent moon spinning like a blade, mystical occult card illustration, dark indigo night background with lavender purple magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-astro-pMercury.png`** ☿ 水星

```
a small icy grey planet with winged speed trails, mystical occult card illustration, dark indigo night background with lavender purple magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-astro-pVenus.png`** ♀ 金星

```
a glowing pink planet shaped softly like a heart with a love ray, mystical occult card illustration, dark indigo night background with lavender purple magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-astro-pMars.png`** ♂ 火星

```
a red rocky planet launching small rockets, mystical occult card illustration, dark indigo night background with lavender purple magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-astro-pJupiter.png`** ♃ 木星

```
a huge striped gas giant planet with a great red storm, mystical occult card illustration, dark indigo night background with lavender purple magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-astro-pSaturn.png`** ♄ 土星

```
a golden ringed planet with small meteors orbiting, mystical occult card illustration, dark indigo night background with lavender purple magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-astro-pUranus.png`** ♅ 天王星

```
a pale cyan planet tilted sideways with a small black hole beside it, mystical occult card illustration, dark indigo night background with lavender purple magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-astro-pNeptune.png`** ♆ 海王星

```
a deep blue planet with a giant ocean wave swirling around it, mystical occult card illustration, dark indigo night background with lavender purple magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-astro-pPluto.png`** ♇ 冥王星

```
a tiny dark purple planet emitting a thin death ray, mystical occult card illustration, dark indigo night background with lavender purple magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

### A5. 天干地支(22 張)

| 木 | fresh jade green |
| 火 | vermilion red orange |
| 土 | warm ochre yellow |
| 金 | silver white |
| 水 | deep ocean blue |


**`card-ganzhi-jia.png`** 甲 建木

```
the giant world tree Jianmu rising from the ground up into the clouds, roots bursting through stone tiles, mystical occult card illustration, dark indigo night background with fresh jade green magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-ganzhi-yi.png`** 乙 纏龍藤

```
glowing green vines coiling like a small dragon around the ground, catching shadows, mystical occult card illustration, dark indigo night background with fresh jade green magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-ganzhi-bing.png`** 丙 金烏

```
a three-legged golden crow made of sunlight flying with blazing wings, mystical occult card illustration, dark indigo night background with vermilion red orange magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-ganzhi-ding.png`** 丁 燭龍

```
the torch dragon Zhulong, a long red serpent dragon holding a candle flame in its mouth, one big glowing eye opening in the dark, mystical occult card illustration, dark indigo night background with vermilion red orange magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-ganzhi-wu.png`** 戊 不周山

```
the broken heavenly pillar mountain Buzhou falling from the sky, huge rock column with cracks, mystical occult card illustration, dark indigo night background with warm ochre yellow magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-ganzhi-ji.png`** 己 息壤

```
a magic lump of self-growing soil sprouting little green leaves, glowing warm earth, mystical occult card illustration, dark indigo night background with warm ochre yellow magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-ganzhi-geng.png`** 庚 干將

```
the legendary male sword Ganjiang, a broad ancient Chinese bronze sword slicing a crescent arc of silver light, mystical occult card illustration, dark indigo night background with silver white magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-ganzhi-xin.png`** 辛 莫邪

```
the legendary female sword Moye, a slender elegant ancient Chinese sword surrounded by a jade-white shield glow, mystical occult card illustration, dark indigo night background with silver white magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-ganzhi-ren.png`** 壬 北冥

```
a towering wave from the northern dark sea Beiming with a giant whale shadow underneath, mystical occult card illustration, dark indigo night background with deep ocean blue magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-ganzhi-gui.png`** 癸 甘霖

```
gentle magic rain falling from a small cloud onto blooming plants, sparkling raindrops, mystical occult card illustration, dark indigo night background with deep ocean blue magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-ganzhi-rat.png`** 子 靈鼠

```
three cute little spirit mice running fast carrying gold coins, mystical occult card illustration, dark indigo night background with deep ocean blue magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-ganzhi-ox.png`** 丑 鐵牛

```
a sturdy iron armored ox charging forward with dust behind it, mystical occult card illustration, dark indigo night background with warm ochre yellow magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-ganzhi-tiger.png`** 寅 嘯虎

```
a fierce cute white-and-orange tiger roaring with visible sound waves, mystical occult card illustration, dark indigo night background with fresh jade green magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-ganzhi-rabbit.png`** 卯 月兔

```
a white moon rabbit hopping in front of a big full moon with a mochi pestle, mystical occult card illustration, dark indigo night background with fresh jade green magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-ganzhi-dragon.png`** 辰 蒼龍

```
a long azure Chinese dragon coiling with lightning crackling along its body, mystical occult card illustration, dark indigo night background with warm ochre yellow magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-ganzhi-snake.png`** 巳 騰蛇

```
a flying winged serpent Tengshe with soft green poison mist trailing, mystical occult card illustration, dark indigo night background with vermilion red orange magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-ganzhi-horse.png`** 午 天馬

```
a heavenly winged horse galloping with flaming hooves, mystical occult card illustration, dark indigo night background with vermilion red orange magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-ganzhi-goat.png`** 未 祥羊

```
a fluffy auspicious sheep with a gentle golden halo and floating flower petals, mystical occult card illustration, dark indigo night background with warm ochre yellow magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-ganzhi-monkey.png`** 申 靈猴

```
a clever monkey plucking a hair that turns into copies of itself, holding a peach, mystical occult card illustration, dark indigo night background with silver white magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-ganzhi-rooster.png`** 酉 金雞

```
a golden rooster crowing on a rooftop at sunrise, rays of dawn light, mystical occult card illustration, dark indigo night background with silver white magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-ganzhi-dog.png`** 戌 天狗

```
the heavenly dog Tiangou leaping to bite a glowing moon, mystical occult card illustration, dark indigo night background with warm ochre yellow magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-ganzhi-pig.png`** 亥 福豬

```
a round lucky pig wearing a small golden shield charm, happy and sturdy, mystical occult card illustration, dark indigo night background with deep ocean blue magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

### A6. 煉金術(22 張)

| 三原質 | bright sulfur gold |
| 七金屬 | cool steel blue grey |
| 黑化 | dark violet |
| 白化 | pearl white |
| 黃化 | golden yellow |
| 紅化 | crimson red |


**`card-alchemy-sulfur.png`** 硫 焚魂硫

```
a burning yellow sulfur crystal cluster with dancing flames, alchemist flask nearby, mystical occult card illustration, dark indigo night background with bright sulfur gold magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-alchemy-azoth.png`** 汞 靈汞

```
floating silvery liquid mercury droplets swirling out of a glass flask, mystical occult card illustration, dark indigo night background with bright sulfur gold magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-alchemy-salt.png`** 鹽 結晶鹽

```
a large white salt crystal cube with glittering facets forming a protective shell, mystical occult card illustration, dark indigo night background with bright sulfur gold magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-alchemy-lead.png`** ♄︎ 沉鉛

```
a heavy dull grey lead ball on a stone floor with a faint Saturn ring shadow, mystical occult card illustration, dark indigo night background with cool steel blue grey magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-alchemy-tin.png`** ♃︎ 錫盾

```
a polished tin round shield with a soft blue shine, mystical occult card illustration, dark indigo night background with cool steel blue grey magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-alchemy-iron.png`** ♂︎ 鐵屑

```
iron filings and nails flying out like a spray from a blacksmith anvil, mystical occult card illustration, dark indigo night background with cool steel blue grey magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-alchemy-copper.png`** ♀︎ 赤銅

```
a warm copper heart-shaped mirror glowing pink, mystical occult card illustration, dark indigo night background with cool steel blue grey magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-alchemy-quick.png`** ☿︎ 流銀

```
a silver liquid quicksilver serpent bouncing between droplets, mystical occult card illustration, dark indigo night background with cool steel blue grey magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-alchemy-silver.png`** ☽︎ 月銀

```
a crescent moon made of pure silver with frost crystals, mystical occult card illustration, dark indigo night background with cool steel blue grey magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-alchemy-gold.png`** ☉︎ 太陽金

```
a radiant gold sun disc ingot shining bright beams, mystical occult card illustration, dark indigo night background with cool steel blue grey magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-alchemy-calcine.png`** 煅 煅燒

```
an alchemy crucible in roaring fire turning things to white ash, mystical occult card illustration, dark indigo night background with dark violet magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-alchemy-dissolve.png`** 溶 溶解

```
a bubbling green acid bath dissolving a metal bar in a glass basin, mystical occult card illustration, dark indigo night background with dark violet magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-alchemy-putrefy.png`** 腐 腐化

```
a black raven over a dark rotting cauldron releasing purple mist, mystical occult card illustration, dark indigo night background with dark violet magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-alchemy-separate.png`** 離 分離

```
a glass funnel splitting a liquid into two bright separate streams, light and dark, mystical occult card illustration, dark indigo night background with pearl white magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-alchemy-distill.png`** 餾 蒸餾

```
an alembic distillation apparatus dripping pure clear drops with rising steam, mystical occult card illustration, dark indigo night background with pearl white magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-alchemy-sublime.png`** 昇 昇華

```
white solid crystals turning directly into rising white vapor like a ghost, mystical occult card illustration, dark indigo night background with pearl white magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-alchemy-conjoin.png`** 合 結合

```
a sun and a moon merging together inside a glass vessel, golden glow, mystical occult card illustration, dark indigo night background with golden yellow magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-alchemy-ferment.png`** 酵 發酵

```
a round flask full of swelling golden bubbles about to overflow, mystical occult card illustration, dark indigo night background with golden yellow magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-alchemy-coagulate.png`** 凝 凝結

```
golden liquid freezing into a solid crystal shape mid-splash, mystical occult card illustration, dark indigo night background with golden yellow magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-alchemy-fixate.png`** 固 固定

```
a red alchemy circle pinning a floating stone in place with chains of light, mystical occult card illustration, dark indigo night background with crimson red magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-alchemy-multiply.png`** 殖 增殖

```
one red elixir drop splitting into many glowing red pills, mystical occult card illustration, dark indigo night background with crimson red magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

**`card-alchemy-project.png`** 投 投射

```
a hand-less glass vial of red tincture thrown through the air leaving a fiery trail, mystical occult card illustration, dark indigo night background with crimson red magical glow, ornate thin gold card frame, the upper center area left clean and empty, painterly fantasy game card art, cute but mysterious, no text, no letters, no numbers, no symbols --niji 8 --ar 2:3
```

---

## B. 大招特寫(42 張,16:9)

放大招時從畫面中間閃過約 1 秒,所以構圖要**集中、一眼看懂**。畫面裡不要角色(守護獸由程式疊上去)。


### 盧恩符文


**`ult-earthDomain.png`** 大地的絕對領地

```
a vast golden magic circle spreading over the earth, gold coins and stone walls rising, dramatic magic spell splash art, centered composition, bold shapes, glowing energy, dark background, fantasy anime game ultimate skill cut-in, no characters, no text --niji 8 --ar 16:9
```

**`ult-blizzard.png`** 末日寒冬暴風雪

```
a colossal ice blue blizzard vortex freezing everything, dramatic magic spell splash art, centered composition, bold shapes, glowing energy, dark background, fantasy anime game ultimate skill cut-in, no characters, no text --niji 8 --ar 16:9
```

**`ult-fateSpikes.png`** 命運突刺暴劫

```
countless crystal spikes erupting in a spiral, dice and stars flying, dramatic magic spell splash art, centered composition, bold shapes, glowing energy, dark background, fantasy anime game ultimate skill cut-in, no characters, no text --niji 8 --ar 16:9
```

**`ult-ragnarok.png`** 諸神黃昏‧曜日斬

```
a giant flaming sun sword slash cutting across the sky, dramatic magic spell splash art, centered composition, bold shapes, glowing energy, dark background, fantasy anime game ultimate skill cut-in, no characters, no text --niji 8 --ar 16:9
```

**`ult-berserk.png`** 戰神狂暴怒火

```
a roaring aura of crimson fire and spear shapes, raw battle fury, dramatic magic spell splash art, centered composition, bold shapes, glowing energy, dark background, fantasy anime game ultimate skill cut-in, no characters, no text --niji 8 --ar 16:9
```

**`ult-stormSym.png`** 連鎖風暴交響曲

```
green wind tornadoes linked by chains of lightning like music notes, dramatic magic spell splash art, centered composition, bold shapes, glowing energy, dark background, fantasy anime game ultimate skill cut-in, no characters, no text --niji 8 --ar 16:9
```

**`ult-nirvana.png`** 世界樹之涅槃

```
a giant glowing world tree blooming with healing light and petals, dramatic magic spell splash art, centered composition, bold shapes, glowing energy, dark background, fantasy anime game ultimate skill cut-in, no characters, no text --niji 8 --ar 16:9
```

### 大阿爾克納


**`ult-tGenesis.png`** 愚者創世物語

```
an endless waterfall of glowing tarot cards bursting from a bright portal, dramatic magic spell splash art, centered composition, bold shapes, glowing energy, dark background, fantasy anime game ultimate skill cut-in, no characters, no text --niji 8 --ar 16:9
```

**`ult-tKarma.png`** 審判日的因果報應

```
a colossal golden balance scale crashing down, a chariot of light and hearts exploding outward, dramatic magic spell splash art, centered composition, bold shapes, glowing energy, dark background, fantasy anime game ultimate skill cut-in, no characters, no text --niji 8 --ar 16:9
```

**`ult-tBabel.png`** 巴別塔之大崩壞

```
a tall tower collapsing into black and purple hellfire covering the whole ground, dramatic magic spell splash art, centered composition, bold shapes, glowing energy, dark background, fantasy anime game ultimate skill cut-in, no characters, no text --niji 8 --ar 16:9
```

**`ult-tSupernova.png`** 宇宙超新星大爆炸

```
a frozen clock in space then a giant star exploding into a white supernova, dramatic magic spell splash art, centered composition, bold shapes, glowing energy, dark background, fantasy anime game ultimate skill cut-in, no characters, no text --niji 8 --ar 16:9
```

**`ult-tCrown.png`** 三位一體‧聖王加冕

```
three radiant golden crowns descending in a triangle, a holy throne of light and a heavenly key shining above, dramatic magic spell splash art, centered composition, bold shapes, glowing energy, dark background, fantasy anime game ultimate skill cut-in, no characters, no text --niji 8 --ar 16:9
```

**`ult-tReverse.png`** 命運逆轉‧王者之輪

```
a giant golden wheel of fortune spinning backwards, a lantern of light and a lion of golden strength bursting from it, dramatic magic spell splash art, centered composition, bold shapes, glowing energy, dark background, fantasy anime game ultimate skill cut-in, no characters, no text --niji 8 --ar 16:9
```

**`ult-tDoom.png`** 末日審判‧月蝕

```
a blood red lunar eclipse over the world, trumpets of judgement and a cosmic wreath shattering in purple light, dramatic magic spell splash art, centered composition, bold shapes, glowing energy, dark background, fantasy anime game ultimate skill cut-in, no characters, no text --niji 8 --ar 16:9
```

### 易經卜卦


**`ult-iShift.png`** 宇宙混沌‧乾坤挪移

```
a gigantic spinning yin yang taiji diagram sucking everything into its center, dramatic magic spell splash art, centered composition, bold shapes, glowing energy, dark background, fantasy anime game ultimate skill cut-in, no characters, no text --niji 8 --ar 16:9
```

**`ult-iDual.png`** 水火既濟‧冰火兩重天

```
falling ice hail and erupting ground fire at the same time, half blue half red, dramatic magic spell splash art, centered composition, bold shapes, glowing energy, dark background, fantasy anime game ultimate skill cut-in, no characters, no text --niji 8 --ar 16:9
```

**`ult-iThunder.png`** 九天玄雷巨捲風

```
a towering tornado reaching the sky with many lightning bolts striking into it, dramatic magic spell splash art, centered composition, bold shapes, glowing energy, dark background, fantasy anime game ultimate skill cut-in, no characters, no text --niji 8 --ar 16:9
```

**`ult-iSwamp.png`** 澤山咸‧大地萬劫陣

```
the ground turning into a vast green poison swamp with muddy hands rising, dramatic magic spell splash art, centered composition, bold shapes, glowing energy, dark background, fantasy anime game ultimate skill cut-in, no characters, no text --niji 8 --ar 16:9
```

**`ult-iLiangyi.png`** 無極生太極‧兩儀陣

```
a giant spinning black and white taiji diagram on the ground, heaven and earth trigrams glowing around it, ink wash style, dramatic magic spell splash art, centered composition, bold shapes, glowing energy, dark background, fantasy anime game ultimate skill cut-in, no characters, no text --niji 8 --ar 16:9
```

**`ult-iTaishan.png`** 重艮‧泰山壓頂

```
a colossal ink painted mountain falling from the sky and crushing the earth, stone seals cracking, ink wash style, dramatic magic spell splash art, centered composition, bold shapes, glowing energy, dark background, fantasy anime game ultimate skill cut-in, no characters, no text --niji 8 --ar 16:9
```

**`ult-iFengyu.png`** 重巽‧風雨大作

```
a raging storm of green wind spirals and heavy rain sweeping across the land, ink wash style, dramatic magic spell splash art, centered composition, bold shapes, glowing energy, dark background, fantasy anime game ultimate skill cut-in, no characters, no text --niji 8 --ar 16:9
```

### 西洋占星


**`ult-aRealmFire.png`** 星河結界・熔岩煉獄

```
the whole arena becoming a lava hell with fire geysers erupting, dramatic magic spell splash art, centered composition, bold shapes, glowing energy, dark background, fantasy anime game ultimate skill cut-in, no characters, no text --niji 8 --ar 16:9
```

**`ult-aRealmWater.png`** 星河結界・深海漩渦

```
a huge deep ocean whirlpool swallowing the whole arena, dramatic magic spell splash art, centered composition, bold shapes, glowing energy, dark background, fantasy anime game ultimate skill cut-in, no characters, no text --niji 8 --ar 16:9
```

**`ult-aRealmAir.png`** 星河結界・天穹風暴

```
a sky storm dome with wind spirals and lightning strikes everywhere, dramatic magic spell splash art, centered composition, bold shapes, glowing energy, dark background, fantasy anime game ultimate skill cut-in, no characters, no text --niji 8 --ar 16:9
```

**`ult-aRealmEarth.png`** 星河結界・大地震怒

```
an earthquake splitting the arena with rock pillars bursting up, dramatic magic spell splash art, centered composition, bold shapes, glowing energy, dark background, fantasy anime game ultimate skill cut-in, no characters, no text --niji 8 --ar 16:9
```

**`ult-aNine.png`** 九星連珠‧黃道天罰

```
nine planets aligned in a straight line firing one massive golden zodiac beam, dramatic magic spell splash art, centered composition, bold shapes, glowing energy, dark background, fantasy anime game ultimate skill cut-in, no characters, no text --niji 8 --ar 16:9
```

**`ult-aSunThrone.png`** 烈日王座‧太陽歸位

```
a blazing sun on a golden throne, the lion and ram constellations burning in solar flames, dramatic magic spell splash art, centered composition, bold shapes, glowing energy, dark background, fantasy anime game ultimate skill cut-in, no characters, no text --niji 8 --ar 16:9
```

**`ult-aMoonTide.png`** 滿月潮汐‧月神降臨

```
a huge silver full moon raising glowing ocean tides, crab and bull constellations shining in moonlight, dramatic magic spell splash art, centered composition, bold shapes, glowing energy, dark background, fantasy anime game ultimate skill cut-in, no characters, no text --niji 8 --ar 16:9
```

### 天干地支


**`ult-gzSanWater.png`** 申子辰・三合水局 · 北冥大潮

```
a colossal tide from the dark northern sea flooding the whole arena with a whale shadow beneath, dramatic magic spell splash art, centered composition, bold shapes, glowing energy, dark background, fantasy anime game ultimate skill cut-in, no characters, no text --niji 8 --ar 16:9
```

**`ult-gzSanWood.png`** 亥卯未・三合木局 · 建木森羅

```
a forest of giant wooden spikes and the world tree erupting across the whole arena, dramatic magic spell splash art, centered composition, bold shapes, glowing energy, dark background, fantasy anime game ultimate skill cut-in, no characters, no text --niji 8 --ar 16:9
```

**`ult-gzSanFire.png`** 寅午戌・三合火局 · 金烏焚天

```
ten three-legged golden sun crows diving from the sky like burning meteors, dramatic magic spell splash art, centered composition, bold shapes, glowing energy, dark background, fantasy anime game ultimate skill cut-in, no characters, no text --niji 8 --ar 16:9
```

**`ult-gzSanMetal.png`** 巳酉丑・三合金局 · 干將莫邪劍陣

```
a ring of twelve ancient Chinese swords spinning in a circle then firing outward, dramatic magic spell splash art, centered composition, bold shapes, glowing energy, dark background, fantasy anime game ultimate skill cut-in, no characters, no text --niji 8 --ar 16:9
```

**`ult-gzQiHeaven.png`** 甲戊庚・天上三奇 · 開天闢地

```
three golden Chinese talisman glyphs splitting the sky open with a metal sword of light, oriental mystic style, dramatic magic spell splash art, centered composition, bold shapes, glowing energy, dark background, fantasy anime game ultimate skill cut-in, no characters, no text --niji 8 --ar 16:9
```

**`ult-gzQiEarth.png`** 乙丙丁・地下三奇 · 燭照九幽

```
three red talisman glyphs lighting candle flames that burn through an underworld darkness, oriental mystic style, dramatic magic spell splash art, centered composition, bold shapes, glowing energy, dark background, fantasy anime game ultimate skill cut-in, no characters, no text --niji 8 --ar 16:9
```

**`ult-gzQiHuman.png`** 壬癸辛・人中三奇 · 鯤鵬化劍

```
a giant whale rising from deep blue water and turning into a great bird made of swords, oriental mystic style, dramatic magic spell splash art, centered composition, bold shapes, glowing energy, dark background, fantasy anime game ultimate skill cut-in, no characters, no text --niji 8 --ar 16:9
```

### 煉金術


**`ult-alStone.png`** 賢者之石

```
the red philosopher stone glowing inside a golden alchemy circle, releasing a golden nova, dramatic magic spell splash art, centered composition, bold shapes, glowing energy, dark background, fantasy anime game ultimate skill cut-in, no characters, no text --niji 8 --ar 16:9
```

**`ult-alNigredo3.png`** 黑化大成 · 渡鴉之夜

```
a giant black raven spreading wings over a purple poison night sky, dramatic magic spell splash art, centered composition, bold shapes, glowing energy, dark background, fantasy anime game ultimate skill cut-in, no characters, no text --niji 8 --ar 16:9
```

**`ult-alAlbedo3.png`** 白化大成 · 白鴿聖光

```
a white dove made of pure light with blinding white rays and ice sparkles, dramatic magic spell splash art, centered composition, bold shapes, glowing energy, dark background, fantasy anime game ultimate skill cut-in, no characters, no text --niji 8 --ar 16:9
```

**`ult-alCitrin3.png`** 黃化大成 · 黃金日輪

```
a giant golden sun wheel with eight blades spinning, gold coins scattering, dramatic magic spell splash art, centered composition, bold shapes, glowing energy, dark background, fantasy anime game ultimate skill cut-in, no characters, no text --niji 8 --ar 16:9
```

**`ult-alRubedo3.png`** 紅化大成 · 不死鳥

```
a blazing red phoenix rising from flames and sweeping across the screen, dramatic magic spell splash art, centered composition, bold shapes, glowing energy, dark background, fantasy anime game ultimate skill cut-in, no characters, no text --niji 8 --ar 16:9
```

**`ult-alOpus.png`** 大業 · 鉛化黃金

```
a heavy grey lead sphere transmuting into molten shining gold inside a giant alchemical circle, dramatic magic spell splash art, centered composition, bold shapes, glowing energy, dark background, fantasy anime game ultimate skill cut-in, no characters, no text --niji 8 --ar 16:9
```

**`ult-alWedding.png`** 化學婚禮 · 雌雄同體

```
a golden sun king and a silver moon queen circling each other in an alchemical wedding, red fire and blue frost spiralling, dramatic magic spell splash art, centered composition, bold shapes, glowing energy, dark background, fantasy anime game ultimate skill cut-in, no characters, no text --niji 8 --ar 16:9
```

---

## C. 怪物與 Boss(3D 建模用圖,每隻正面/側面/背面)

和守護獸一樣要做成 3D,所以照 `docs/3D模型/3D建模用圖-prompt.md` 的規矩:**純白底、平均打光、全身入鏡、沒有任何特效**
(特效會被 image-to-3D 做成實心的尖刺和球)。發光、霧氣、精英怪的金光、Boss 第二階段的裂光都由程式加。

風格是 **Q 版、可愛帶一點兇**(給國小生打的,不要恐怖)。武器一律**背在背上或掛在腰間**,拿在手上會擋住身體。

每隻三張(正面、側面、背面),下面已經把「角色描述 + 視角 + 固定結尾」組好了,一個灰框就是一張。

### 霧魂(`wisp`,第 1 層起)

**`wisp-front.png`**(正面)

```
一隻小小的霧魂怪物,身體像一顆倒過來的水滴,上面是圓圓的頭,下面收成一條捲起來的尾巴,沒有手腳。身體是淺薰衣草紫的實心色塊,尾巴尖端漸深成深紫色。一對白色的橢圓大眼睛,沒有嘴巴,表情調皮。正面視角,角色面向鏡頭。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

**`wisp-side.png`**(側面)

```
一隻小小的霧魂怪物,身體像一顆倒過來的水滴,上面是圓圓的頭,下面收成一條捲起來的尾巴,沒有手腳。身體是淺薰衣草紫的實心色塊,尾巴尖端漸深成深紫色。一對白色的橢圓大眼睛,沒有嘴巴,表情調皮。正側面視角,角色面向畫面左邊。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

**`wisp-back.png`**(背面)

```
一隻小小的霧魂怪物,身體像一顆倒過來的水滴,上面是圓圓的頭,下面收成一條捲起來的尾巴,沒有手腳。身體是淺薰衣草紫的實心色塊,尾巴尖端漸深成深紫色。一對白色的橢圓大眼睛,沒有嘴巴,表情調皮。背面視角,角色背對鏡頭。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

### 骨弓手(`archer`,第 1 層起)

**`archer-front.png`**(正面)

```
一個Q版的小骷髏弓箭手,三頭身,大圓頭骨,米白色骨頭。披著一件破舊的深褐色短斗篷,腰間繫皮帶。一把短木弓和箭筒背在背上。直立站姿,手往兩側斜下。眼窩裡是兩點小小的紅色。正面視角,角色面向鏡頭。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

**`archer-side.png`**(側面)

```
一個Q版的小骷髏弓箭手,三頭身,大圓頭骨,米白色骨頭。披著一件破舊的深褐色短斗篷,腰間繫皮帶。一把短木弓和箭筒背在背上。直立站姿,手往兩側斜下。眼窩裡是兩點小小的紅色。正側面視角,角色面向畫面左邊。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

**`archer-back.png`**(背面)

```
一個Q版的小骷髏弓箭手,三頭身,大圓頭骨,米白色骨頭。披著一件破舊的深褐色短斗篷,腰間繫皮帶。一把短木弓和箭筒背在背上。直立站姿,手往兩側斜下。眼窩裡是兩點小小的紅色。背面視角,角色背對鏡頭。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

### 爆裂菇(`bomber`,第 2 層起)

**`bomber-front.png`**(正面)

```
一隻蘑菇怪物,橘紅色的大傘蓋上有白色圓點,傘蓋邊緣有幾道裂縫。米白色短胖的菇柄當身體,兩隻小短腳,沒有手。傘蓋下方是一張生氣的臉:皺眉、鼓起臉頰。正面視角,角色面向鏡頭。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

**`bomber-side.png`**(側面)

```
一隻蘑菇怪物,橘紅色的大傘蓋上有白色圓點,傘蓋邊緣有幾道裂縫。米白色短胖的菇柄當身體,兩隻小短腳,沒有手。傘蓋下方是一張生氣的臉:皺眉、鼓起臉頰。正側面視角,角色面向畫面左邊。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

**`bomber-back.png`**(背面)

```
一隻蘑菇怪物,橘紅色的大傘蓋上有白色圓點,傘蓋邊緣有幾道裂縫。米白色短胖的菇柄當身體,兩隻小短腳,沒有手。傘蓋下方是一張生氣的臉:皺眉、鼓起臉頰。背面視角,角色背對鏡頭。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

### 岩甲蟲(`brute`,第 3 層起)

**`brute-front.png`**(正面)

```
一隻大型甲蟲怪物,四隻腳低低地趴著,身體比例寬又矮。背上是一整片像岩石一樣粗糙的棕灰色甲殼,上面有裂紋和小塊青苔。頭前方有一對粗壯的弧形大顎,一對小小的黃色眼睛。正面視角,角色面向鏡頭。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

**`brute-side.png`**(側面)

```
一隻大型甲蟲怪物,四隻腳低低地趴著,身體比例寬又矮。背上是一整片像岩石一樣粗糙的棕灰色甲殼,上面有裂紋和小塊青苔。頭前方有一對粗壯的弧形大顎,一對小小的黃色眼睛。正側面視角,角色面向畫面左邊。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

**`brute-back.png`**(背面)

```
一隻大型甲蟲怪物,四隻腳低低地趴著,身體比例寬又矮。背上是一整片像岩石一樣粗糙的棕灰色甲殼,上面有裂紋和小塊青苔。頭前方有一對粗壯的弧形大顎,一對小小的黃色眼睛。背面視角,角色背對鏡頭。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

### 咒術師(`caster`,第 4 層起)

**`caster-front.png`**(正面)

```
一個戴大兜帽的小咒術師,三頭身,穿著拖到地上的青綠色長袍,袖口和下擺有金色滾邊。兜帽裡的臉是一片深色陰影,只露出兩點青色眼睛(畫成實色色塊,不發光)。腰間掛著一本皮革封面的厚書。正面視角,角色面向鏡頭。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

**`caster-side.png`**(側面)

```
一個戴大兜帽的小咒術師,三頭身,穿著拖到地上的青綠色長袍,袖口和下擺有金色滾邊。兜帽裡的臉是一片深色陰影,只露出兩點青色眼睛(畫成實色色塊,不發光)。腰間掛著一本皮革封面的厚書。正側面視角,角色面向畫面左邊。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

**`caster-back.png`**(背面)

```
一個戴大兜帽的小咒術師,三頭身,穿著拖到地上的青綠色長袍,袖口和下擺有金色滾邊。兜帽裡的臉是一片深色陰影,只露出兩點青色眼睛(畫成實色色塊,不發光)。腰間掛著一本皮革封面的厚書。背面視角,角色背對鏡頭。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

### 霜翼蝠(`frostbat`,第 11 層起(寒霜區))

**`frostbat-front.png`**(正面)

```
一隻圓滾滾的小蝙蝠怪物,身體是冰藍色的一顆圓球,一對張開的大翅膀是半透明感的淺藍色(畫成實色),翅膀邊緣像冰晶一樣有鋸齒。頭頂兩隻尖耳朵,兩顆小小的白色尖牙,一對紅色圓眼睛。正面視角,角色面向鏡頭。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

**`frostbat-side.png`**(側面)

```
一隻圓滾滾的小蝙蝠怪物,身體是冰藍色的一顆圓球,一對張開的大翅膀是半透明感的淺藍色(畫成實色),翅膀邊緣像冰晶一樣有鋸齒。頭頂兩隻尖耳朵,兩顆小小的白色尖牙,一對紅色圓眼睛。正側面視角,角色面向畫面左邊。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

**`frostbat-back.png`**(背面)

```
一隻圓滾滾的小蝙蝠怪物,身體是冰藍色的一顆圓球,一對張開的大翅膀是半透明感的淺藍色(畫成實色),翅膀邊緣像冰晶一樣有鋸齒。頭頂兩隻尖耳朵,兩顆小小的白色尖牙,一對紅色圓眼睛。背面視角,角色背對鏡頭。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

### 熔岩蛞蝓(`lavaslug`,第 21 層起(熔岩區))

**`lavaslug-front.png`**(正面)

```
一隻胖胖的熔岩蛞蝓,身體低低地貼著地面、前寬後窄。表皮是深黑褐色的冷卻岩石,背上有幾道橘紅色的岩漿裂紋(畫成實色,不發光)。頭上兩根短短的觸角,觸角頂端是黃色眼睛。正面視角,角色面向鏡頭。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

**`lavaslug-side.png`**(側面)

```
一隻胖胖的熔岩蛞蝓,身體低低地貼著地面、前寬後窄。表皮是深黑褐色的冷卻岩石,背上有幾道橘紅色的岩漿裂紋(畫成實色,不發光)。頭上兩根短短的觸角,觸角頂端是黃色眼睛。正側面視角,角色面向畫面左邊。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

**`lavaslug-back.png`**(背面)

```
一隻胖胖的熔岩蛞蝓,身體低低地貼著地面、前寬後窄。表皮是深黑褐色的冷卻岩石,背上有幾道橘紅色的岩漿裂紋(畫成實色,不發光)。頭上兩根短短的觸角,觸角頂端是黃色眼睛。背面視角,角色背對鏡頭。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

### 影刺客(`shade`,第 31 層起(血月區))

**`shade-front.png`**(正面)

```
一個Q版的影子刺客,三頭身,全身裹在深紫黑色的斗篷裡,斗篷下擺像煙霧一樣分成幾條尖角(畫成實心布料)。臉藏在面罩後,只露出一對細長的紅色眼睛。腰間左右各掛一把短彎刀。正面視角,角色面向鏡頭。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

**`shade-side.png`**(側面)

```
一個Q版的影子刺客,三頭身,全身裹在深紫黑色的斗篷裡,斗篷下擺像煙霧一樣分成幾條尖角(畫成實心布料)。臉藏在面罩後,只露出一對細長的紅色眼睛。腰間左右各掛一把短彎刀。正側面視角,角色面向畫面左邊。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

**`shade-back.png`**(背面)

```
一個Q版的影子刺客,三頭身,全身裹在深紫黑色的斗篷裡,斗篷下擺像煙霧一樣分成幾條尖角(畫成實心布料)。臉藏在面罩後,只露出一對細長的紅色眼睛。腰間左右各掛一把短彎刀。背面視角,角色背對鏡頭。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

### 霧影騎士(`knight`,小 Boss(3、8、13… 層))

**`knight-front.png`**(正面)

```
一位Q版的騎士,兩頭半身,全身紫黑色的厚重盔甲,肩甲很大。頭盔是密閉的,只有一道橫向細縫。背後一件破爛的深紫色披風。一把比身體還長的大劍背在背上。站姿穩重。正面視角,角色面向鏡頭。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

**`knight-side.png`**(側面)

```
一位Q版的騎士,兩頭半身,全身紫黑色的厚重盔甲,肩甲很大。頭盔是密閉的,只有一道橫向細縫。背後一件破爛的深紫色披風。一把比身體還長的大劍背在背上。站姿穩重。正側面視角,角色面向畫面左邊。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

**`knight-back.png`**(背面)

```
一位Q版的騎士,兩頭半身,全身紫黑色的厚重盔甲,肩甲很大。頭盔是密閉的,只有一道橫向細縫。背後一件破爛的深紫色披風。一把比身體還長的大劍背在背上。站姿穩重。背面視角,角色背對鏡頭。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

### 深淵樹妖(`treant`,大 Boss(5、15、25… 層))

**`treant-front.png`**(正面)

```
一隻巨大的樹妖,身體是一棵粗壯的老樹,樹皮是深褐色帶苔綠色斑塊。頭頂是一團茂密的深綠色樹冠。兩條粗樹枝當手臂,往兩側伸開。腳是盤根錯節的樹根。樹幹正中央有一張由樹洞形成的臉:兩個深色眼洞、一張彎彎的嘴。正面視角,角色面向鏡頭。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

**`treant-side.png`**(側面)

```
一隻巨大的樹妖,身體是一棵粗壯的老樹,樹皮是深褐色帶苔綠色斑塊。頭頂是一團茂密的深綠色樹冠。兩條粗樹枝當手臂,往兩側伸開。腳是盤根錯節的樹根。樹幹正中央有一張由樹洞形成的臉:兩個深色眼洞、一張彎彎的嘴。正側面視角,角色面向畫面左邊。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

**`treant-back.png`**(背面)

```
一隻巨大的樹妖,身體是一棵粗壯的老樹,樹皮是深褐色帶苔綠色斑塊。頭頂是一團茂密的深綠色樹冠。兩條粗樹枝當手臂,往兩側伸開。腳是盤根錯節的樹根。樹幹正中央有一張由樹洞形成的臉:兩個深色眼洞、一張彎彎的嘴。背面視角,角色背對鏡頭。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

### 混沌守門者(`warden`,每 10 層兩階段 Boss)

**`warden-front.png`**(正面)

```
一尊古老的石像巨人,身體由灰紫色的方塊石頭組成,石頭之間有細細的縫。胸口正中央鑲著一顆大大的紫色水晶。背後有一圈半圓形的石造拱門框架,像一扇門。頭是一塊方正的石頭,眼睛是兩道橫向的紫色刻痕。雙手是巨大的石拳。正面視角,角色面向鏡頭。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

**`warden-side.png`**(側面)

```
一尊古老的石像巨人,身體由灰紫色的方塊石頭組成,石頭之間有細細的縫。胸口正中央鑲著一顆大大的紫色水晶。背後有一圈半圓形的石造拱門框架,像一扇門。頭是一塊方正的石頭,眼睛是兩道橫向的紫色刻痕。雙手是巨大的石拳。正側面視角,角色面向畫面左邊。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

**`warden-back.png`**(背面)

```
一尊古老的石像巨人,身體由灰紫色的方塊石頭組成,石頭之間有細細的縫。胸口正中央鑲著一顆大大的紫色水晶。背後有一圈半圓形的石造拱門框架,像一扇門。頭是一塊方正的石頭,眼睛是兩道橫向的紫色刻痕。雙手是巨大的石拳。背面視角,角色背對鏡頭。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

> 精英怪、Boss 第二階段、每十層換的色調,都用同一個模型由程式變色,不用另外畫。

---

## D. 遺物圖示(230 張,綠幕 1:1)

照 `docs/美術prompt/技能圖示生成prompt.md` 的綠幕做法(純綠 `#00FF00` 背景,去背是用算的)。
稀有度的外框(銅/銀/金/幻彩)由程式畫,**圖裡不要畫框**。

表三的 290 項加上天干地支、煉金術各 30 組(每派 20 件固定 + 10 組可升級),一共 390 項。
可升級遺物各有 I/II/III 三階 —— **同一組三階共用一張圖**,
階級由程式在圖示上加 I/II/III 與銅/銀/金外框,所以 150 件固定 + 80 組可升級 = 230 張。

**12/15 改版:遺物加上特效**(原本的圖太素,學生會覺得遺物很弱)

- 每一派有自己的特效:通用是金色星光、盧恩是冰藍符文和霜晶、塔羅是環繞的小塔羅牌和紫金光、易經是黑白太極氣流和金色卦爻、占星是環繞的小行星和星座、天干地支是紅金五行彩帶、煉金是紫橘色煉金蒸氣和金色符號。
- 稀有度越高特效越強:金色遺物多了向外放射的光芒,其他遺物是一般強度。
- 加了「物品放大占畫面八成」,避免像之前生出來小小一顆。
- 特效要畫成有黑邊的卡通形狀,不能是糊糊的光暈噴到背景,也不能有綠色,不然去背會吃掉。原本有綠色的遺物(例如玄武龜甲、翡翠石板)都改成別的顏色。
- 結尾多了 `--no gradient, vignette, plate, badge, frame, text`,減少背景出現漸層綠或深色底。


### 通用(50 張)


**`relic-dawnStone.png`** 破曉生命石

```
a rose pink crystal heart-shaped gemstone glowing like dawn, surrounded by swirling golden sparkles and tiny four-point stars, bright inner glow, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-turtle.png`** 玄武龜甲

```
a dark bronze turtle shell plate with gold hexagon engravings, surrounded by swirling golden sparkles and tiny four-point stars, bright inner glow, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-eclipse.png`** 月蝕鏡片

```
a round dark lens showing a crescent eclipse, silver rim, surrounded by swirling golden sparkles and tiny four-point stars, bright inner glow, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-echoFlute.png`** 回聲骨笛

```
a carved white bone flute with small holes and a blue ribbon, surrounded by swirling golden sparkles and tiny four-point stars, bright inner glow, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-ashHeart.png`** 灰燼心臟

```
a charcoal black heart with glowing orange ember cracks, surrounded by swirling golden sparkles and tiny four-point stars, bright inner glow, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-dreamNet.png`** 琥珀捕夢網

```
a dreamcatcher with an amber bead center and feathers, surrounded by swirling golden sparkles and tiny four-point stars, bright inner glow, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-quiver.png`** 獵星者箭袋

```
a leather quiver with star-tipped arrows, surrounded by swirling golden sparkles and tiny four-point stars, bright inner glow, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-bell.png`** 銅鐘碎片

```
a broken piece of an ancient bronze bell with engraved lines, surrounded by swirling golden sparkles and tiny four-point stars, bright inner glow, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-mask.png`** 靜默面具

```
a plain white porcelain mask with a single finger-to-lips mark, surrounded by swirling golden sparkles and tiny four-point stars, bright inner glow, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-thunderRing.png`** 雷鳴指環

```
a silver ring set with a yellow lightning-shaped gem, surrounded by swirling golden sparkles and tiny four-point stars, bright inner glow, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-mirror.png`** 鏡面甲片

```
a polished mirror-like armor plate reflecting light, surrounded by swirling golden sparkles and tiny four-point stars, bright inner glow, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-frostCompass.png`** 寒霜羅盤

```
an icy blue compass with frost covering its edges, surrounded by swirling golden sparkles and tiny four-point stars, bright inner glow, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-greedPurse.png`** 貪婪錢袋

```
a bulging purple coin purse with gold coins spilling out, surrounded by swirling golden sparkles and tiny four-point stars, bright inner glow, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-warHorn.png`** 戰場號角

```
a curved horn war trumpet wrapped in red cloth, surrounded by swirling golden sparkles and tiny four-point stars, bright inner glow, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-candle.png`** 守夜燭台

```
a small brass candlestick holder with a calm blue flame, surrounded by swirling golden sparkles and tiny four-point stars, bright inner glow, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-odinEye.png`** 奧丁的殘缺眼罩(可升級 I/II/III)

```
a worn leather eyepatch with a tiny golden rune stud, surrounded by swirling golden sparkles and tiny four-point stars, bright inner glow, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-norns.png`** 命運的三女神之線(可升級 I/II/III)

```
a spindle wound with three threads of gold, silver and red, surrounded by swirling golden sparkles and tiny four-point stars, bright inner glow, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-ouroboros.png`** 銜尾蛇之環(可升級 I/II/III)

```
a golden serpent biting its own tail forming a perfect ring, surrounded by swirling golden sparkles and tiny four-point stars, bright inner glow, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-yggFruit.png`** 世界樹之果(可升級 I/II/III)

```
a glowing golden apple with a small golden leaf, sacred tree fruit, surrounded by swirling golden sparkles and tiny four-point stars, bright inner glow, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-drum.png`** 英靈殿的戰鼓(可升級 I/II/III)

```
a viking war drum with leather top and iron studs, surrounded by swirling golden sparkles and tiny four-point stars, bright inner glow, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-thorBelt.png`** 雷神索爾的腰帶(可升級 I/II/III)

```
a thick leather belt with a big gold buckle and lightning marks, surrounded by swirling golden sparkles and tiny four-point stars, bright inner glow, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-freyaRobe.png`** 芙蕾雅的羽衣(可升級 I/II/III)

```
a folded feather cloak in soft white and gold feathers, surrounded by swirling golden sparkles and tiny four-point stars, bright inner glow, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-cyclops.png`** 獨眼巨人的鍛錘(可升級 I/II/III)

```
a heavy blacksmith hammer with a single eye carved on the head, surrounded by swirling golden sparkles and tiny four-point stars, bright inner glow, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-hourglass.png`** 命運之神的時間沙漏(可升級 I/II/III)

```
an ornate gold hourglass with glowing blue sand, surrounded by swirling golden sparkles and tiny four-point stars, bright inner glow, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-urdWell.png`** 命運泉水的容器(可升級 I/II/III)

```
a clay amphora vase with water shimmering at the top, surrounded by swirling golden sparkles and tiny four-point stars, bright inner glow, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-serpent.png`** 塵世巨蟒的鱗片(可升級 I/II/III)

```
a single large deep blue sea serpent scale with iridescent sheen, surrounded by swirling golden sparkles and tiny four-point stars, bright inner glow, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-helVeil.png`** 死之國的黑紗(可升級 I/II/III)

```
a floating translucent black veil with silver embroidered edges, surrounded by swirling golden sparkles and tiny four-point stars, bright inner glow, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-compass.png`** 旅者羅盤

```
an old brass travel compass with a red needle pointing at a tiny skull mark, surrounded by swirling golden sparkles and tiny four-point stars, bright inner glow, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-brokenCrown.png`** 破碎王冠

```
a cracked golden crown with three small glowing gems, surrounded by swirling golden sparkles and tiny four-point stars, bright inner glow, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-deepLung.png`** 深海肺囊

```
a translucent blue air bladder with bubbles inside, tied with seaweed, surrounded by swirling golden sparkles and tiny four-point stars, bright inner glow, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-shadowCloak.png`** 影縫披肩

```
a dark purple hooded cloak with a stitched shadow silhouette, surrounded by swirling golden sparkles and tiny four-point stars, bright inner glow, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-copperDice.png`** 赤銅骰子

```
a single chunky copper six sided die with glowing pips, surrounded by swirling golden sparkles and tiny four-point stars, bright inner glow, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-boneCup.png`** 白骨骰盅

```
a white bone dice cup with two bone dice spilling out, surrounded by swirling golden sparkles and tiny four-point stars, bright inner glow, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-lavaCharm.png`** 熔岩護符

```
a round black stone amulet with glowing orange lava cracks, surrounded by swirling golden sparkles and tiny four-point stars, bright inner glow, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-frostPin.png`** 霜羽胸針

```
a silver brooch shaped like an icy white feather, surrounded by swirling golden sparkles and tiny four-point stars, bright inner glow, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-inkDrop.png`** 深淵墨滴

```
a single large drop of shiny black ink with purple swirls inside, surrounded by swirling golden sparkles and tiny four-point stars, bright inner glow, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-silverNeedle.png`** 銀線縫針

```
a long silver sewing needle with a glowing silver thread looped around, surrounded by swirling golden sparkles and tiny four-point stars, bright inner glow, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-windBoots.png`** 風行者羽靴

```
a pair of light blue boots with small white wings at the ankles, surrounded by swirling golden sparkles and tiny four-point stars, bright inner glow, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-styxCoin.png`** 冥河渡幣

```
an ancient dark bronze coin with a small boat engraved, faint ghost glow, surrounded by swirling golden sparkles and tiny four-point stars, bright inner glow, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-emberSeed.png`** 赤曜火種

```
a glowing red seed with a tiny flame sprouting from the top, surrounded by swirling golden sparkles and tiny four-point stars, bright inner glow, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-foldPage.png`** 空間折頁

```
a folded paper page with a glowing purple tear opening in the middle, surrounded by swirling golden sparkles and tiny four-point stars, bright inner glow, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-fateShard.png`** 命運碎片

```
a jagged shard of violet crystal reflecting a tiny card inside, surrounded by swirling golden sparkles and tiny four-point stars, bright inner glow, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-bottomless.png`** 無底的布袋(可升級 I/II/III)

```
a small drawstring cloth pouch with playing cards spilling out endlessly, surrounded by swirling golden sparkles and tiny four-point stars, bright inner glow, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-nibelung.png`** 尼伯龍根的指環(可升級 I/II/III)

```
a heavy gold ring with a dragon engraved around it, surrounded by swirling golden sparkles and tiny four-point stars, bright inner glow, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-lokiMask.png`** 洛基的欺詐假面(可升級 I/II/III)

```
a purple and gold trickster mask with a sly grin and curled horns, surrounded by swirling golden sparkles and tiny four-point stars, bright inner glow, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-valkyrie.png`** 瓦爾基里之翼(可升級 I/II/III)

```
a pair of white feathered wings on a small silver helmet, surrounded by swirling golden sparkles and tiny four-point stars, bright inner glow, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-tyrBandage.png`** 提爾的斷臂繃帶(可升級 I/II/III)

```
a rolled linen bandage with a red rune stitch and a small sword pin, surrounded by swirling golden sparkles and tiny four-point stars, bright inner glow, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-bifrost.png`** 彩虹橋的碎片(可升級 I/II/III)

```
a shard of rainbow crystal with all seven colors glowing inside, surrounded by swirling golden sparkles and tiny four-point stars, bright inner glow, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-goldBrick.png`** 金宮的黃金磚(可升級 I/II/III)

```
a shiny stack of three golden bricks, surrounded by swirling golden sparkles and tiny four-point stars, bright inner glow, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-fenrir.png`** 巨狼芬里爾的鎖鏈(可升級 I/II/III)

```
a heavy dark chain with a broken wolf head shaped link, surrounded by swirling golden sparkles and tiny four-point stars, bright inner glow, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

### 盧恩專用(30 張)


**`relic-fehuCoin.png`** Fehu 豐饒金幣

```
a large gold coin engraved with cattle horns, glowing icy blue Norse runes etched into it, floating rune shards and white frost sparkles around it, crackling pale blue energy, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-isaNotch.png`** Isa 永凍刻痕

```
an ice shard with a single deep straight notch carved in it, glowing icy blue Norse runes etched into it, floating rune shards and white frost sparkles around it, crackling pale blue energy, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-hailCore.png`** Hagalaz 冰雹核心

```
a round hailstone with a glowing white core inside, glowing icy blue Norse runes etched into it, floating rune shards and white frost sparkles around it, crackling pale blue energy, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-kenazWick.png`** Kenaz 火炬芯

```
a thick braided torch wick burning with a bright orange flame, glowing icy blue Norse runes etched into it, floating rune shards and white frost sparkles around it, crackling pale blue energy, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-uruzHorn.png`** Uruz 野牛角

```
a single big curved wild ox horn with leather wrap, glowing icy blue Norse runes etched into it, floating rune shards and white frost sparkles around it, crackling pale blue energy, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-iceFire.png`** 冰火雙生環

```
a ring half blue ice and half red fire swirling together, glowing icy blue Norse runes etched into it, floating rune shards and white frost sparkles around it, crackling pale blue energy, intense radiant magical effects with sharp light rays bursting outward, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-stag.png`** 雷霆鹿角

```
a pair of deer antlers crackling with yellow lightning, glowing icy blue Norse runes etched into it, floating rune shards and white frost sparkles around it, crackling pale blue energy, intense radiant magical effects with sharp light rays bursting outward, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-warBanner.png`** 諸神戰旗

```
a tattered war banner on a pole with a gold sun emblem, glowing icy blue Norse runes etched into it, floating rune shards and white frost sparkles around it, crackling pale blue energy, intense radiant magical effects with sharp light rays bursting outward, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-raven.png`** 奧丁渡鴉羽

```
a single glossy black raven feather with a blue sheen, glowing icy blue Norse runes etched into it, floating rune shards and white frost sparkles around it, crackling pale blue energy, intense radiant magical effects with sharp light rays bursting outward, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-cornucopia.png`** 豐饒之角(可升級 I/II/III)

```
a horn of plenty overflowing with fruit and gold coins, glowing icy blue Norse runes etched into it, floating rune shards and white frost sparkles around it, crackling pale blue energy, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-thorHammer.png`** 索爾的風暴雷錘(可升級 I/II/III)

```
a short stout war hammer surrounded by small storm clouds, glowing icy blue Norse runes etched into it, floating rune shards and white frost sparkles around it, crackling pale blue energy, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-runeStele.png`** 奧丁的盧恩石碑(可升級 I/II/III)

```
an upright grey standing stone with carved glowing lines, glowing icy blue Norse runes etched into it, floating rune shards and white frost sparkles around it, crackling pale blue energy, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-fimbul.png`** 芬布爾之冬的寒流(可升級 I/II/III)

```
a swirling snowflake tornado in a small orb, glowing icy blue Norse runes etched into it, floating rune shards and white frost sparkles around it, crackling pale blue energy, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-surtr.png`** 蘇爾特的烈焰巨劍(可升級 I/II/III)

```
a huge flaming sword with a black blade and lava edge, glowing icy blue Norse runes etched into it, floating rune shards and white frost sparkles around it, crackling pale blue energy, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-jeraRing.png`** Jera 四季荊環

```
a ring woven from thorny brown vines and golden wheat stalks, glowing icy blue Norse runes etched into it, floating rune shards and white frost sparkles around it, crackling pale blue energy, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-othalaStone.png`** Othala 家園石

```
a small flat home stone with a tiny house carved and warm light, glowing icy blue Norse runes etched into it, floating rune shards and white frost sparkles around it, crackling pale blue energy, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-nauthizNail.png`** Nauthiz 匱乏符釘

```
a rusty iron rune nail wrapped with a thin purple curse wisp, glowing icy blue Norse runes etched into it, floating rune shards and white frost sparkles around it, crackling pale blue energy, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-tiwazSheath.png`** Tiwaz 戰神刃鞘

```
a leather sword sheath with a red upward arrow emblem, glowing icy blue Norse runes etched into it, floating rune shards and white frost sparkles around it, crackling pale blue energy, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-sowiloBadge.png`** Sowilo 日輪徽章

```
a round golden sun disc badge with flame rays, glowing icy blue Norse runes etched into it, floating rune shards and white frost sparkles around it, crackling pale blue energy, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-runeStone.png`** 符文共鳴石

```
a smooth grey resonance stone with three glowing blue rune lines, glowing icy blue Norse runes etched into it, floating rune shards and white frost sparkles around it, crackling pale blue energy, intense radiant magical effects with sharp light rays bursting outward, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-northKnife.png`** 北境刻刀

```
a small carving knife with a bone handle and frost on the blade, glowing icy blue Norse runes etched into it, floating rune shards and white frost sparkles around it, crackling pale blue energy, intense radiant magical effects with sharp light rays bursting outward, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-goldScroll.png`** 黃金羊皮卷

```
a rolled scroll of golden fleece tied with a red ribbon, glowing icy blue Norse runes etched into it, floating rune shards and white frost sparkles around it, crackling pale blue energy, intense radiant magical effects with sharp light rays bursting outward, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-yggResin.png`** 世界樹樹脂

```
a drop of amber tree resin with a tiny golden world tree leaf trapped inside, glowing icy blue Norse runes etched into it, floating rune shards and white frost sparkles around it, crackling pale blue energy, intense radiant magical effects with sharp light rays bursting outward, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-winterHorn.png`** 寒冬號角

```
a white frosty drinking horn with icicles hanging from the rim, glowing icy blue Norse runes etched into it, floating rune shards and white frost sparkles around it, crackling pale blue energy, intense radiant magical effects with sharp light rays bursting outward, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-hunterEye.png`** 符文獵手之眼

```
a glowing amber eye inside a rune carved stone ring, glowing icy blue Norse runes etched into it, floating rune shards and white frost sparkles around it, crackling pale blue energy, intense radiant magical effects with sharp light rays bursting outward, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-deadBranch.png`** 世界樹的枯枝(可升級 I/II/III)

```
a twisted dead branch with a few sharp thorns and pale pink buds, glowing icy blue Norse runes etched into it, floating rune shards and white frost sparkles around it, crackling pale blue energy, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-goldBoar.png`** 弗雷的黃金野豬(可升級 I/II/III)

```
a small charging golden boar figurine with bristles of gold, glowing icy blue Norse runes etched into it, floating rune shards and white frost sparkles around it, crackling pale blue energy, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-heimdall.png`** 海姆達爾的號角(可升級 I/II/III)

```
a curved white horn with gold bands and a tiny lightning spark, glowing icy blue Norse runes etched into it, floating rune shards and white frost sparkles around it, crackling pale blue energy, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-gungnir.png`** 岡尼爾長槍碎片(可升級 I/II/III)

```
the broken metal tip of an ancient spear glowing with blue runes, glowing icy blue Norse runes etched into it, floating rune shards and white frost sparkles around it, crackling pale blue energy, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-bragiHarp.png`** 布拉基的詩歌豎琴(可升級 I/II/III)

```
a small wooden lyre harp with golden strings and musical notes floating, glowing icy blue Norse runes etched into it, floating rune shards and white frost sparkles around it, crackling pale blue energy, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

### 塔羅專用(30 張)


**`relic-wandMagi.png`** 魔術師的萬用權杖

```
a slim magician wand with a star tip and three tiny elemental sparks, tiny glowing tarot cards and golden stars orbiting it, purple and gold mystical light, sparkling magic dust, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-vowSeal.png`** 教皇的誓約徽記

```
a round golden seal medallion with two crossed keys, tiny glowing tarot cards and golden stars orbiting it, purple and gold mystical light, sparkling magic dust, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-lionFang.png`** 力量的獅牙

```
a single large lion fang on a leather cord, tiny glowing tarot cards and golden stars orbiting it, purple and gold mystical light, sparkling magic dust, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-scales.png`** 正義的天秤

```
a small golden balance scale charm, tiny glowing tarot cards and golden stars orbiting it, purple and gold mystical light, sparkling magic dust, intense radiant magical effects with sharp light rays bursting outward, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-towerStone.png`** 高塔的裂縫石

```
a cracked grey tower stone with a tiny lightning crack glowing, tiny glowing tarot cards and golden stars orbiting it, purple and gold mystical light, sparkling magic dust, intense radiant magical effects with sharp light rays bursting outward, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-moonMask.png`** 月亮的幻象面具

```
a silver crescent moon masquerade mask, tiny glowing tarot cards and golden stars orbiting it, purple and gold mystical light, sparkling magic dust, intense radiant magical effects with sharp light rays bursting outward, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-empressRod.png`** 女皇的豐盛權杖(可升級 I/II/III)

```
a golden scepter topped with a blooming flower, tiny glowing tarot cards and golden stars orbiting it, purple and gold mystical light, sparkling magic dust, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-foolTop.png`** 愚者的顛倒陀螺(可升級 I/II/III)

```
a colorful spinning top with stars around it, tiny glowing tarot cards and golden stars orbiting it, purple and gold mystical light, sparkling magic dust, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-reaperCloak.png`** 死神的破舊斗篷(可升級 I/II/III)

```
a tattered dark grey hooded cloak folded, tiny glowing tarot cards and golden stars orbiting it, purple and gold mystical light, sparkling magic dust, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-judgeScale.png`** 審判的黃金天平(可升級 I/II/III)

```
a golden trumpet with a beam of light, tiny glowing tarot cards and golden stars orbiting it, purple and gold mystical light, sparkling magic dust, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-blankCard.png`** 愚者的空白牌

```
a single blank white tarot card with a golden border and a tiny star, tiny glowing tarot cards and golden stars orbiting it, purple and gold mystical light, sparkling magic dust, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-moonVeil.png`** 女祭司的月相面紗

```
a sheer silver veil with crescent moon phases embroidered, tiny glowing tarot cards and golden stars orbiting it, purple and gold mystical light, sparkling magic dust, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-empressCup.png`** 女皇的豐饒聖杯

```
a golden chalice overflowing with flowers and a small heart, tiny glowing tarot cards and golden stars orbiting it, purple and gold mystical light, sparkling magic dust, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-emperorRod.png`** 皇帝的命令權杖

```
a short royal scepter with a ram head on top, tiny glowing tarot cards and golden stars orbiting it, purple and gold mystical light, sparkling magic dust, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-twinRing.png`** 戀人的雙生戒

```
two interlocked pink rings with a tiny heart between them, tiny glowing tarot cards and golden stars orbiting it, purple and gold mystical light, sparkling magic dust, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-chariotWheel.png`** 戰車的破陣輪

```
a sturdy wooden war chariot wheel with golden spokes, tiny glowing tarot cards and golden stars orbiting it, purple and gold mystical light, sparkling magic dust, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-hermitLamp.png`** 隱者的提燈

```
an old iron lantern with a bright star glowing inside, tiny glowing tarot cards and golden stars orbiting it, purple and gold mystical light, sparkling magic dust, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-wheelAxle.png`** 命運之輪輪軸

```
a brass wheel axle gear with zodiac marks around the rim, tiny glowing tarot cards and golden stars orbiting it, purple and gold mystical light, sparkling magic dust, intense radiant magical effects with sharp light rays bursting outward, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-hangedKnot.png`** 倒吊人的繩結

```
a coiled rope tied in a neat upside down knot with a small halo, tiny glowing tarot cards and golden stars orbiting it, purple and gold mystical light, sparkling magic dust, intense radiant magical effects with sharp light rays bursting outward, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-obsidianScythe.png`** 死神的黑曜鐮

```
a small black obsidian scythe blade with a white rose, tiny glowing tarot cards and golden stars orbiting it, purple and gold mystical light, sparkling magic dust, intense radiant magical effects with sharp light rays bursting outward, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-twoVials.png`** 節制的雙色瓶

```
two small potion bottles, one red and one blue, connected by a pouring stream, tiny glowing tarot cards and golden stars orbiting it, purple and gold mystical light, sparkling magic dust, intense radiant magical effects with sharp light rays bursting outward, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-devilChain.png`** 惡魔的鎖鏈契約

```
a dark red chain with a sealed wax contract tag hanging, tiny glowing tarot cards and golden stars orbiting it, purple and gold mystical light, sparkling magic dust, intense radiant magical effects with sharp light rays bursting outward, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-wishBottle.png`** 星星的許願瓶

```
a little glass bottle filled with tiny glowing stars and a cork, tiny glowing tarot cards and golden stars orbiting it, purple and gold mystical light, sparkling magic dust, intense radiant magical effects with sharp light rays bursting outward, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-sunFeather.png`** 太陽的金羽

```
a single golden feather glowing like the sun, tiny glowing tarot cards and golden stars orbiting it, purple and gold mystical light, sparkling magic dust, intense radiant magical effects with sharp light rays bursting outward, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-wheelHub.png`** 命運之輪的軸心(可升級 I/II/III)

```
a spinning wheel of fortune hub with a small arrow pointer, tiny glowing tarot cards and golden stars orbiting it, purple and gold mystical light, sparkling magic dust, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-magicHat.png`** 魔術師的發光高帽(可升級 I/II/III)

```
a tall purple top hat with sparkling light coming out of the top, tiny glowing tarot cards and golden stars orbiting it, purple and gold mystical light, sparkling magic dust, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-chronosGlass.png`** 時間之神的沙漏(可升級 I/II/III)

```
an ornate bronze hourglass with frozen sand floating in the middle, tiny glowing tarot cards and golden stars orbiting it, purple and gold mystical light, sparkling magic dust, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-ironCrown.png`** 皇帝的鐵血皇冠(可升級 I/II/III)

```
a heavy dark iron crown with red gems and spikes, tiny glowing tarot cards and golden stars orbiting it, purple and gold mystical light, sparkling magic dust, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-devilScroll.png`** 惡魔的契約羊皮紙(可升級 I/II/III)

```
an old parchment contract with a red wax seal and a small horn mark, tiny glowing tarot cards and golden stars orbiting it, purple and gold mystical light, sparkling magic dust, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-stardust.png`** 星星的永恆星塵(可升級 I/II/III)

```
a small pile of glowing blue star dust with tiny shooting stars, tiny glowing tarot cards and golden stars orbiting it, purple and gold mystical light, sparkling magic dust, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

### 易經專用(30 張)


**`relic-fishPair.png`** 太極兩儀吸血魚

```
two small koi fish, one black one white, chasing each other, a black and white yin-yang energy swirl wrapping around it, floating golden trigram bars, ink brush-stroke energy wisps, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-yinYangJade.png`** 陰陽魚玉佩

```
a round white jade pendant carved with yin yang, a black and white yin-yang energy swirl wrapping around it, floating golden trigram bars, ink brush-stroke energy wisps, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-thunderWood.png`** 震卦雷木

```
a piece of dark wood with lightning scorch lines, a black and white yin-yang energy swirl wrapping around it, floating golden trigram bars, ink brush-stroke energy wisps, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-mountSeal.png`** 艮卦鎮山印

```
a square stone seal stamp with a mountain carved on top, a black and white yin-yang energy swirl wrapping around it, floating golden trigram bars, ink brush-stroke energy wisps, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-wuji.png`** 無極歸元珠

```
a pure white glowing pearl orb in a small stand, a black and white yin-yang energy swirl wrapping around it, floating golden trigram bars, ink brush-stroke energy wisps, intense radiant magical effects with sharp light rays bursting outward, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-cuplots.png`** 文王筊杯

```
a pair of red crescent shaped divination moon blocks, a black and white yin-yang energy swirl wrapping around it, floating golden trigram bars, ink brush-stroke energy wisps, intense radiant magical effects with sharp light rays bursting outward, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-liCore.png`** 離火內丹(可升級 I/II/III)

```
a glowing red elixir pill with a tiny flame inside, a black and white yin-yang energy swirl wrapping around it, floating golden trigram bars, ink brush-stroke energy wisps, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-zhenWhisk.png`** 震雷拂塵(可升級 I/II/III)

```
a horsetail fly whisk crackling with blue lightning, a black and white yin-yang energy swirl wrapping around it, floating golden trigram bars, ink brush-stroke energy wisps, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-xunFan.png`** 巽風羽扇(可升級 I/II/III)

```
a white feather fan with pale blue wind swirls, a black and white yin-yang energy swirl wrapping around it, floating golden trigram bars, ink brush-stroke energy wisps, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-kunStele.png`** 坤地石碑(可升級 I/II/III)

```
a small upright stone tablet with earth trigram lines, a black and white yin-yang energy swirl wrapping around it, floating golden trigram bars, ink brush-stroke energy wisps, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-qianPivot.png`** 乾卦天樞

```
a white jade plaque engraved with three solid lines glowing gold, a black and white yin-yang energy swirl wrapping around it, floating golden trigram bars, ink brush-stroke energy wisps, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-kunPillar.png`** 坤卦地脈石

```
a short square earth stone pillar with three broken lines carved, a black and white yin-yang energy swirl wrapping around it, floating golden trigram bars, ink brush-stroke energy wisps, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-xunCharm.png`** 巽卦風符

```
a paper talisman fluttering in a small pale blue whirlwind, a black and white yin-yang energy swirl wrapping around it, floating golden trigram bars, ink brush-stroke energy wisps, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-kanMirror.png`** 坎卦水鏡

```
a round bronze mirror with flowing water inside the glass, a black and white yin-yang energy swirl wrapping around it, floating golden trigram bars, ink brush-stroke energy wisps, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-liSpark.png`** 離卦火種

```
a tiny red ember stone with three sparks jumping off, a black and white yin-yang energy swirl wrapping around it, floating golden trigram bars, ink brush-stroke energy wisps, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-duiBell.png`** 兌卦澤音鈴

```
a small bronze bell with a lotus pattern and sound ripples, a black and white yin-yang energy swirl wrapping around it, floating golden trigram bars, ink brush-stroke energy wisps, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-baguaCompass.png`** 先天八卦羅盤

```
a round wooden feng shui compass with the eight trigrams around it, a black and white yin-yang energy swirl wrapping around it, floating golden trigram bars, ink brush-stroke energy wisps, intense radiant magical effects with sharp light rays bursting outward, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-hetuScroll.png`** 河圖洛書卷

```
an ancient bamboo scroll with dot patterns of the river chart, a black and white yin-yang energy swirl wrapping around it, floating golden trigram bars, ink brush-stroke energy wisps, intense radiant magical effects with sharp light rays bursting outward, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-fuxiKnot.png`** 伏羲結繩

```
a knotted red string with small white jade beads tied in a pattern, a black and white yin-yang energy swirl wrapping around it, floating golden trigram bars, ink brush-stroke energy wisps, intense radiant magical effects with sharp light rays bursting outward, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-heartMirror.png`** 兩儀護心鏡

```
a round polished bronze chest mirror with a yin yang in the center, a black and white yin-yang energy swirl wrapping around it, floating golden trigram bars, ink brush-stroke energy wisps, intense radiant magical effects with sharp light rays bursting outward, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-baguaChain.png`** 八卦鎖妖鏈

```
a golden chain with small bagua plates as links, a black and white yin-yang energy swirl wrapping around it, floating golden trigram bars, ink brush-stroke energy wisps, intense radiant magical effects with sharp light rays bursting outward, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-yinBlade.png`** 陰爻藏鋒

```
a slim dark blue dagger with a broken line pattern on the blade, a black and white yin-yang energy swirl wrapping around it, floating golden trigram bars, ink brush-stroke energy wisps, intense radiant magical effects with sharp light rays bursting outward, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-yangSoul.png`** 陽爻燃魂

```
a bright orange flame shaped like a soul with a solid line symbol, a black and white yin-yang energy swirl wrapping around it, floating golden trigram bars, ink brush-stroke energy wisps, intense radiant magical effects with sharp light rays bursting outward, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-taijiFlow.png`** 太極回流盤

```
a round black and white swirling disc with water flowing around it, a black and white yin-yang energy swirl wrapping around it, floating golden trigram bars, ink brush-stroke energy wisps, intense radiant magical effects with sharp light rays bursting outward, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-taijiSeal.png`** 兩儀太極印(可升級 I/II/III)

```
a square white jade seal stamp with a yin yang carved on the bottom, a black and white yin-yang energy swirl wrapping around it, floating golden trigram bars, ink brush-stroke energy wisps, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-wenCup.png`** 文王筶杯(可升級 I/II/III)

```
a pair of crescent shaped wooden divination blocks on a red cloth, a black and white yin-yang energy swirl wrapping around it, floating golden trigram bars, ink brush-stroke energy wisps, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-fuxiMirror.png`** 伏羲先天八卦鏡(可升級 I/II/III)

```
an octagonal bronze mirror with the eight trigrams on its frame, a black and white yin-yang energy swirl wrapping around it, floating golden trigram bars, ink brush-stroke energy wisps, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-qianJade.png`** 乾天玉符(可升級 I/II/III)

```
a white jade token with three solid lines and a golden glow, a black and white yin-yang energy swirl wrapping around it, floating golden trigram bars, ink brush-stroke energy wisps, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-kanVase.png`** 坎水淨瓶(可升級 I/II/III)

```
a slender white porcelain vase with water swirling out, a black and white yin-yang energy swirl wrapping around it, floating golden trigram bars, ink brush-stroke energy wisps, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-genRing.png`** 艮山重力戒(可升級 I/II/III)

```
a heavy stone ring with a mountain carved on top and gravity ripples, a black and white yin-yang energy swirl wrapping around it, floating golden trigram bars, ink brush-stroke energy wisps, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

### 占星專用(30 張)


**`relic-marsBadge.png`** 火星赤紅徽章

```
a red round badge with the planet mars and a tiny rocket, tiny glowing planets and constellation stars orbiting it, deep blue and gold starlight, small orange solar flares, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-venusMirror.png`** 金星晨昏鏡

```
a pink hand mirror with a heart shaped frame, tiny glowing planets and constellation stars orbiting it, deep blue and gold starlight, small orange solar flares, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-plutoGem.png`** 冥王星冥火晶

```
a dark purple crystal with a ghostly flame inside, tiny glowing planets and constellation stars orbiting it, deep blue and gold starlight, small orange solar flares, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-twinStar.png`** 雙子座鏡像星

```
two small stars linked by a thread of light, tiny glowing planets and constellation stars orbiting it, deep blue and gold starlight, small orange solar flares, intense radiant magical effects with sharp light rays bursting outward, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-crabShell.png`** 巨蟹座月殼

```
a pearly white crab shell glowing with moonlight, tiny glowing planets and constellation stars orbiting it, deep blue and gold starlight, small orange solar flares, intense radiant magical effects with sharp light rays bursting outward, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-cometBow.png`** 射手座彗星弓

```
a slim bow with a comet arrow nocked, tiny glowing planets and constellation stars orbiting it, deep blue and gold starlight, small orange solar flares, intense radiant magical effects with sharp light rays bursting outward, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-gravCore.png`** 星體引力核心(可升級 I/II/III)

```
a small black orb with a swirling purple gravity ring, tiny glowing planets and constellation stars orbiting it, deep blue and gold starlight, small orange solar flares, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-zodiacMap.png`** 黃道守護星圖(可升級 I/II/III)

```
a rolled star map scroll with the zodiac wheel, tiny glowing planets and constellation stars orbiting it, deep blue and gold starlight, small orange solar flares, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-saturnShard.png`** 土星的隕石碎片(可升級 I/II/III)

```
a golden rock shard from saturn rings, tiny glowing planets and constellation stars orbiting it, deep blue and gold starlight, small orange solar flares, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-lionMane.png`** 獅子座的曜日鬃毛(可升級 I/II/III)

```
a tuft of fiery golden lion mane tied with a ribbon, tiny glowing planets and constellation stars orbiting it, deep blue and gold starlight, small orange solar flares, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-mercuryRetro.png`** 水星逆行羅盤

```
a small silver compass with the needle spinning backward and a winged mark, tiny glowing planets and constellation stars orbiting it, deep blue and gold starlight, small orange solar flares, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-jupiterCore.png`** 木星擴張核心

```
a swirling orange striped planet core orb with a glowing aura, tiny glowing planets and constellation stars orbiting it, deep blue and gold starlight, small orange solar flares, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-saturnRing.png`** 土星環帶碎片

```
a golden ring band fragment from saturn with tiny stones orbiting, tiny glowing planets and constellation stars orbiting it, deep blue and gold starlight, small orange solar flares, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-uranusStone.png`** 天王星磁暴石

```
a cyan magnetic stone with small lightning arcs around it, tiny glowing planets and constellation stars orbiting it, deep blue and gold starlight, small orange solar flares, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-neptuneVial.png`** 海王星潮汐瓶

```
a glass vial with a tiny ocean wave and a trident inside, tiny glowing planets and constellation stars orbiting it, deep blue and gold starlight, small orange solar flares, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-moonTide.png`** 月球潮汐護符

```
a silver full moon amulet with a wave pattern below it, tiny glowing planets and constellation stars orbiting it, deep blue and gold starlight, small orange solar flares, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-sunFlare.png`** 太陽耀斑核心

```
a glowing orange sun core orb with a solar flare arc, tiny glowing planets and constellation stars orbiting it, deep blue and gold starlight, small orange solar flares, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-zodiacDisk.png`** 黃道十二宮星盤

```
a golden astrolabe disc with the twelve zodiac signs engraved, tiny glowing planets and constellation stars orbiting it, deep blue and gold starlight, small orange solar flares, intense radiant magical effects with sharp light rays bursting outward, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-virgoBroom.png`** 處女座星塵掃帚

```
a small witch broom made of glowing star dust bristles, tiny glowing planets and constellation stars orbiting it, deep blue and gold starlight, small orange solar flares, intense radiant magical effects with sharp light rays bursting outward, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-libraStar.png`** 天秤座平衡星

```
a small silver balance scale with a star on each plate, tiny glowing planets and constellation stars orbiting it, deep blue and gold starlight, small orange solar flares, intense radiant magical effects with sharp light rays bursting outward, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-scorpioTail.png`** 天蠍座毒尾

```
a curved dark blue scorpion tail with a glowing purple stinger, tiny glowing planets and constellation stars orbiting it, deep blue and gold starlight, small orange solar flares, intense radiant magical effects with sharp light rays bursting outward, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-capricornHorn.png`** 摩羯座山羊角

```
a spiral goat horn with small stars embedded, tiny glowing planets and constellation stars orbiting it, deep blue and gold starlight, small orange solar flares, intense radiant magical effects with sharp light rays bursting outward, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-aquaSpring.png`** 水瓶座星泉

```
a small stone fountain bowl pouring a stream of stars, tiny glowing planets and constellation stars orbiting it, deep blue and gold starlight, small orange solar flares, intense radiant magical effects with sharp light rays bursting outward, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-piscesBubble.png`** 雙魚座夢境泡

```
a big shiny soap bubble with two little fish inside, tiny glowing planets and constellation stars orbiting it, deep blue and gold starlight, small orange solar flares, intense radiant magical effects with sharp light rays bursting outward, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-nineOrbit.png`** 九星連珠的軌道(可升級 I/II/III)

```
nine small planets lined up on a golden orbit ring, tiny glowing planets and constellation stars orbiting it, deep blue and gold starlight, small orange solar flares, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-ariesSpark.png`** 牡羊座的戰火火種(可升級 I/II/III)

```
a tiny red ram horn shaped flint sparking fire, tiny glowing planets and constellation stars orbiting it, deep blue and gold starlight, small orange solar flares, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-scorpioNeedle.png`** 天蠍座的致命毒針(可升級 I/II/III)

```
a long thin poison needle dripping purple venom, tiny glowing planets and constellation stars orbiting it, deep blue and gold starlight, small orange solar flares, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-blackHole.png`** 天王星的黑洞核心(可升級 I/II/III)

```
a small black orb with a swirling purple accretion ring, tiny glowing planets and constellation stars orbiting it, deep blue and gold starlight, small orange solar flares, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-neptuneCharm.png`** 海王星的潮汐御守(可升級 I/II/III)

```
a blue japanese style omamori charm with wave patterns, tiny glowing planets and constellation stars orbiting it, deep blue and gold starlight, small orange solar flares, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-plutoSoul.png`** 冥王星的冥府魂晶(可升級 I/II/III)

```
a dark violet crystal skull gem with a ghostly flame, tiny glowing planets and constellation stars orbiting it, deep blue and gold starlight, small orange solar flares, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

### 天干地支專用(30 張)


**`relic-gzWheel.png`** 五行輪盤

```
a round spinning wheel divided into five colored segments blue red yellow white black, red and gold five-elements energy ribbons coiling around it, floating golden seal sparks, small fire petals, intense radiant magical effects with sharp light rays bursting outward, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-gzKeRing.png`** 相剋玉環

```
a white jade ring with five small colored gems chasing each other in a circle, red and gold five-elements energy ribbons coiling around it, floating golden seal sparks, small fire petals, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-gzSeed.png`** 建木種子

```
a glowing golden seed sprouting a tiny world tree with pink blossoms, red and gold five-elements energy ribbons coiling around it, floating golden seal sparks, small fire petals, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-gzCrowFeather.png`** 金烏之羽

```
a single golden sun crow feather with a flame tip, red and gold five-elements energy ribbons coiling around it, floating golden seal sparks, small fire petals, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-gzSoilJar.png`** 息壤陶罐

```
a small clay jar overflowing with glowing brown magic soil, red and gold five-elements energy ribbons coiling around it, floating golden seal sparks, small fire petals, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-gzHilt.png`** 干將劍柄

```
an ancient Chinese bronze sword hilt with a red tassel, red and gold five-elements energy ribbons coiling around it, floating golden seal sparks, small fire petals, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-gzKunScale.png`** 北冥鯤鱗

```
a large shimmering blue fish scale from a giant whale, red and gold five-elements energy ribbons coiling around it, floating golden seal sparks, small fire petals, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-gzBell.png`** 生肖銅鈴

```
a small bronze bell engraved with a zodiac animal, red and gold five-elements energy ribbons coiling around it, floating golden seal sparks, small fire petals, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-gzBrush.png`** 天干硃筆

```
a Chinese calligraphy brush with a bright red vermilion tip, red and gold five-elements energy ribbons coiling around it, floating golden seal sparks, small fire petals, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-gzRedCord.png`** 六合紅繩

```
a braided red string knot with two charms, red and gold five-elements energy ribbons coiling around it, floating golden seal sparks, small fire petals, intense radiant magical effects with sharp light rays bursting outward, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-gzLock.png`** 五合同心鎖

```
a golden longevity lock pendant shaped like a heart, red and gold five-elements energy ribbons coiling around it, floating golden seal sparks, small fire petals, intense radiant magical effects with sharp light rays bursting outward, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-gzLuopan.png`** 三合羅盤

```
a feng shui luopan compass with rings and a needle, red and gold five-elements energy ribbons coiling around it, floating golden seal sparks, small fire petals, intense radiant magical effects with sharp light rays bursting outward, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-gzRatPurse.png`** 靈鼠錢袋

```
a small cloth coin purse with mouse ears, red and gold five-elements energy ribbons coiling around it, floating golden seal sparks, small fire petals, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-gzYoke.png`** 鐵牛軛

```
a heavy iron ox yoke, red and gold five-elements energy ribbons coiling around it, floating golden seal sparks, small fire petals, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-gzTiger.png`** 兵符虎符

```
a bronze tiger-shaped military tally split in two halves, red and gold five-elements energy ribbons coiling around it, floating golden seal sparks, small fire petals, intense radiant magical effects with sharp light rays bursting outward, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-gzPestle.png`** 月兔搗藥杵

```
a white jade mortar and pestle with a moon rabbit carving, red and gold five-elements energy ribbons coiling around it, floating golden seal sparks, small fire petals, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-gzCollar.png`** 天狗項圈

```
a dark purple dog collar with a crescent moon tag, red and gold five-elements energy ribbons coiling around it, floating golden seal sparks, small fire petals, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-gzCrest.png`** 金雞冠

```
a bright red rooster crest comb shaped ornament, red and gold five-elements energy ribbons coiling around it, floating golden seal sparks, small fire petals, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-gzPiggy.png`** 福豬撲滿

```
a round pink lucky piggy bank with gold coins, red and gold five-elements energy ribbons coiling around it, floating golden seal sparks, small fire petals, intense radiant magical effects with sharp light rays bursting outward, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-gzCandle.png`** 燭龍之眼

```
a red dragon eye inside a candle flame, red and gold five-elements energy ribbons coiling around it, floating golden seal sparks, small fire petals, intense radiant magical effects with sharp light rays bursting outward, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-gzSpringBud.png`** 青帝春芽(可升級 I/II/III)

```
a fresh pink spring bud with dew glowing, red and gold five-elements energy ribbons coiling around it, floating golden seal sparks, small fire petals, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-gzVermilion.png`** 朱雀羽扇(可升級 I/II/III)

```
a vermilion bird feather fan with flames, red and gold five-elements energy ribbons coiling around it, floating golden seal sparks, small fire petals, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-gzYellowSeal.png`** 黃龍土印(可升級 I/II/III)

```
a square yellow jade seal with a dragon handle, red and gold five-elements energy ribbons coiling around it, floating golden seal sparks, small fire petals, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-gzWhiteFang.png`** 白虎金牙(可升級 I/II/III)

```
a large white tiger fang with a gold cap, red and gold five-elements energy ribbons coiling around it, floating golden seal sparks, small fire petals, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-gzTortoise.png`** 玄武水甲(可升級 I/II/III)

```
a dark tortoise shell shield with a snake coiled around it, red and gold five-elements energy ribbons coiling around it, floating golden seal sparks, small fire petals, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-gzJiazi.png`** 甲子輪迴(可升級 I/II/III)

```
a circular disc of sixty little symbol tiles forming a loop, red and gold five-elements energy ribbons coiling around it, floating golden seal sparks, small fire petals, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-gzZodiac.png`** 十二生肖符(可升級 I/II/III)

```
a paper talisman with twelve tiny zodiac animal silhouettes, red and gold five-elements energy ribbons coiling around it, floating golden seal sparks, small fire petals, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-gzStemCrown.png`** 十干冠(可升級 I/II/III)

```
a golden crown with ten points, red and gold five-elements energy ribbons coiling around it, floating golden seal sparks, small fire petals, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-gzTaisui.png`** 太歲令(可升級 I/II/III)

```
an imperial command token plaque with a stern face carving, red and gold five-elements energy ribbons coiling around it, floating golden seal sparks, small fire petals, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-gzJupiterStaff.png`** 歲星木杖(可升級 I/II/III)

```
a wooden staff topped with a glowing golden star, red and gold five-elements energy ribbons coiling around it, floating golden seal sparks, small fire petals, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

### 煉金術專用(30 張)


**`relic-arCrucible.png`** 煉金坩堝

```
a black iron alchemy crucible glowing red inside, bubbling purple and orange alchemical vapor swirling around it, small floating golden alchemy symbols, sparkling droplets, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-arAlembic.png`** 蒸餾器

```
a glass alembic distillation flask with a dripping spout, bubbling purple and orange alchemical vapor swirling around it, small floating golden alchemy symbols, sparkling droplets, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-arAthanor.png`** 賢者爐

```
a small round alchemist furnace tower with fire inside, bubbling purple and orange alchemical vapor swirling around it, small floating golden alchemy symbols, sparkling droplets, intense radiant magical effects with sharp light rays bursting outward, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-arOuroboros.png`** 銜尾蛇環

```
a golden snake ring biting its own tail, bubbling purple and orange alchemical vapor swirling around it, small floating golden alchemy symbols, sparkling droplets, intense radiant magical effects with sharp light rays bursting outward, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-arTablet.png`** 翡翠石板

```
a glowing ice-blue crystal stone tablet with engraved lines, bubbling purple and orange alchemical vapor swirling around it, small floating golden alchemy symbols, sparkling droplets, intense radiant magical effects with sharp light rays bursting outward, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-arMercFlask.png`** 汞瓶

```
a round flask of shiny silver liquid mercury, bubbling purple and orange alchemical vapor swirling around it, small floating golden alchemy symbols, sparkling droplets, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-arMatch.png`** 硫磺火柴

```
a big sulfur match head burning yellow, bubbling purple and orange alchemical vapor swirling around it, small floating golden alchemy symbols, sparkling droplets, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-arSaltRing.png`** 鹽之結界

```
a circle of white salt crystals on the ground, bubbling purple and orange alchemical vapor swirling around it, small floating golden alchemy symbols, sparkling droplets, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-arLeadBoots.png`** 鉛靴

```
a pair of heavy dull grey lead boots, bubbling purple and orange alchemical vapor swirling around it, small floating golden alchemy symbols, sparkling droplets, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-arTinCrown.png`** 錫冠

```
a simple shiny tin crown, bubbling purple and orange alchemical vapor swirling around it, small floating golden alchemy symbols, sparkling droplets, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-arIronSand.png`** 鐵砂袋

```
a leather pouch spilling black iron sand and a horseshoe magnet, bubbling purple and orange alchemical vapor swirling around it, small floating golden alchemy symbols, sparkling droplets, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-arCopperBell.png`** 赤銅鈴

```
a warm copper hand bell, bubbling purple and orange alchemical vapor swirling around it, small floating golden alchemy symbols, sparkling droplets, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-arSilverMirror.png`** 銀鏡

```
a round silver hand mirror with frost on its edge, bubbling purple and orange alchemical vapor swirling around it, small floating golden alchemy symbols, sparkling droplets, intense radiant magical effects with sharp light rays bursting outward, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-arGoldLeaf.png`** 金箔

```
a thin sheet of gold leaf floating and sparkling, bubbling purple and orange alchemical vapor swirling around it, small floating golden alchemy symbols, sparkling droplets, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-arRaven.png`** 渡鴉羽

```
a black raven feather with purple sheen, bubbling purple and orange alchemical vapor swirling around it, small floating golden alchemy symbols, sparkling droplets, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-arDove.png`** 白鴿羽

```
a pure white dove feather glowing softly, bubbling purple and orange alchemical vapor swirling around it, small floating golden alchemy symbols, sparkling droplets, intense radiant magical effects with sharp light rays bursting outward, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-arPelican.png`** 鵜鶘之血

```
a pelican-shaped glass vessel with red liquid, bubbling purple and orange alchemical vapor swirling around it, small floating golden alchemy symbols, sparkling droplets, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-arAsh.png`** 鳳凰灰燼

```
a pile of glowing red phoenix ash with an ember feather, bubbling purple and orange alchemical vapor swirling around it, small floating golden alchemy symbols, sparkling droplets, intense radiant magical effects with sharp light rays bursting outward, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-arDust.png`** 賢者之塵

```
a small vial of sparkling golden dust, bubbling purple and orange alchemical vapor swirling around it, small floating golden alchemy symbols, sparkling droplets, intense radiant magical effects with sharp light rays bursting outward, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-arHomunculus.png`** 燒瓶小人

```
a tiny cute little creature living inside a glass flask, bubbling purple and orange alchemical vapor swirling around it, small floating golden alchemy symbols, sparkling droplets, intense radiant magical effects with sharp light rays bursting outward, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-arNigredoUrn.png`** 黑化之甕(可升級 I/II/III)

```
a black clay urn with purple smoke, bubbling purple and orange alchemical vapor swirling around it, small floating golden alchemy symbols, sparkling droplets, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-arAlbedoVeil.png`** 白化紗巾(可升級 I/II/III)

```
a folded white silk veil shining softly, bubbling purple and orange alchemical vapor swirling around it, small floating golden alchemy symbols, sparkling droplets, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-arCitrinLens.png`** 黃化透鏡(可升級 I/II/III)

```
a round golden magnifying lens, bubbling purple and orange alchemical vapor swirling around it, small floating golden alchemy symbols, sparkling droplets, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-arRubedoDrop.png`** 紅化之滴(可升級 I/II/III)

```
a single large crimson red liquid drop, bubbling purple and orange alchemical vapor swirling around it, small floating golden alchemy symbols, sparkling droplets, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-arTriad.png`** 三原質天秤(可升級 I/II/III)

```
a golden balance scale holding three small bowls of yellow, silver and white, bubbling purple and orange alchemical vapor swirling around it, small floating golden alchemy symbols, sparkling droplets, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-arLadder.png`** 七金屬階梯(可升級 I/II/III)

```
a small ladder with seven rungs each a different metal color, bubbling purple and orange alchemical vapor swirling around it, small floating golden alchemy symbols, sparkling droplets, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-arWheel.png`** 嬗變之輪(可升級 I/II/III)

```
a brass gear wheel with alchemy symbols, bubbling purple and orange alchemical vapor swirling around it, small floating golden alchemy symbols, sparkling droplets, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-arAquaRegia.png`** 王水瓶(可升級 I/II/III)

```
a glass bottle of bubbling yellow orange acid, bubbling purple and orange alchemical vapor swirling around it, small floating golden alchemy symbols, sparkling droplets, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-arStoneShard.png`** 賢者之石碎片(可升級 I/II/III)

```
a sharp shard of glowing red philosopher stone, bubbling purple and orange alchemical vapor swirling around it, small floating golden alchemy symbols, sparkling droplets, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

**`relic-arGoldRatio.png`** 黃金比例尺(可升級 I/II/III)

```
a golden ruler and compass forming a spiral, bubbling purple and orange alchemical vapor swirling around it, small floating golden alchemy symbols, sparkling droplets, strong magical effects, magic effects drawn as bold cel-shaded shapes with dark outlines hugging the item, close-up fantasy game relic icon, the item is large and fills about 80% of the frame, centered, chunky simple shape readable at small size, thick dark outline, vivid saturated colors, soft cel shading, slight top-left light, the item and its effects contain no green or lime colors, no frame, no border, no text, solid flat pure green #00FF00 background, perfectly uniform, no glow or shadow spilling onto the background --niji 8 --ar 1:1 --no gradient, vignette, plate, badge, frame, text
```

> 390 項遺物全部都在遊戲裡了,上面 230 張就是全部的遺物圖。

---

## E. 流派徽章(6 張,綠幕 1:1)

大廳選流派的卡片上用。結尾是遺物 12/15 加特效以前的那一組。


**`school-rune.png`** 盧恩符文

```
a round grey runestone medallion with carved lines and a blue glow, single fantasy game item icon centered, chunky simple shape readable at small size, thick dark outline, soft cel shading, slight top-left light, no frame, no border, no text, solid flat pure green #00FF00 background, no gradient, no shadow on background --niji 8 --ar 1:1
```

**`school-tarot.png`** 大阿爾克納

```
a single ornate tarot card standing upright with a golden star, single fantasy game item icon centered, chunky simple shape readable at small size, thick dark outline, soft cel shading, slight top-left light, no frame, no border, no text, solid flat pure green #00FF00 background, no gradient, no shadow on background --niji 8 --ar 1:1
```

**`school-iching.png`** 易經卜卦

```
a bronze bagua disc with yin yang in the middle, single fantasy game item icon centered, chunky simple shape readable at small size, thick dark outline, soft cel shading, slight top-left light, no frame, no border, no text, solid flat pure green #00FF00 background, no gradient, no shadow on background --niji 8 --ar 1:1
```

**`school-astro.png`** 西洋占星

```
a golden astrolabe with zodiac rings and a small sun, single fantasy game item icon centered, chunky simple shape readable at small size, thick dark outline, soft cel shading, slight top-left light, no frame, no border, no text, solid flat pure green #00FF00 background, no gradient, no shadow on background --niji 8 --ar 1:1
```

**`school-ganzhi.png`** 天干地支

```
a round jade disc carved with a ring of the twelve zodiac animals and five colored gems, single fantasy game item icon centered, chunky simple shape readable at small size, thick dark outline, soft cel shading, slight top-left light, no frame, no border, no text, solid flat pure green #00FF00 background, no gradient, no shadow on background --niji 8 --ar 1:1
```

**`school-alchemy.png`** 煉金術

```
a glass alchemy flask with a red philosopher stone inside and a golden ouroboros snake around it, single fantasy game item icon centered, chunky simple shape readable at small size, thick dark outline, soft cel shading, slight top-left light, no frame, no border, no text, solid flat pure green #00FF00 background, no gradient, no shadow on background --niji 8 --ar 1:1
```

---

## F. 開場動畫與大廳(7 張,16:9)

守護獸用的是孩子**自己那一隻**的圖,程式會疊上去,所以背景裡**不要畫任何角色**,中間下方留給守護獸站。


**`intro-dark.png`** 第 1 張:地下室震動

```
a quiet school basement at night, old stone stairs going down, a faint purple glow shaking the dust, cinematic storybook illustration, no characters, no people, no animals, empty space at the lower center, soft painterly fantasy style for children, mysterious but not scary, no text --niji 8 --ar 16:9
```

**`intro-rift.png`** 第 2 張:裂縫打開

```
a huge glowing purple crack splitting the basement floor, dark mist pouring out, cinematic storybook illustration, no characters, no people, no animals, empty space at the lower center, soft painterly fantasy style for children, mysterious but not scary, no text --niji 8 --ar 16:9
```

**`intro-pet.png`** 第 3 張:守護獸擋在前面

```
a dark basement with a bright warm spotlight in the center, mist being pushed back to the edges, cinematic storybook illustration, no characters, no people, no animals, empty space at the lower center, soft painterly fantasy style for children, mysterious but not scary, no text --niji 8 --ar 16:9
```

**`intro-transform.png`** 第 4 張(還不是守護神獸):變身

```
a burst of golden and blue light rays exploding from the center, magic circles floating in the air, cinematic storybook illustration, no characters, no people, no animals, empty space at the lower center, soft painterly fantasy style for children, mysterious but not scary, no text --niji 8 --ar 16:9
```

**`intro-rune.png`** 第 4 張(已是守護神獸):借力量

```
ancient runestones, tarot cards, bagua discs and star charts floating in a circle in the air, glowing softly, dark basement behind, cinematic storybook illustration, no characters, no people, no animals, empty space at the lower center, soft painterly fantasy style for children, mysterious but not scary, no text --niji 8 --ar 16:9
```

**`intro-gate.png`** 第 5 張:地城開門

```
a giant ancient stone dungeon gate slowly opening, light and mist spilling out, magic circle on the floor, cinematic storybook illustration, no characters, no people, no animals, empty space at the lower center, soft painterly fantasy style for children, mysterious but not scary, no text --niji 8 --ar 16:9
```

**`lobby.png`** 大廳主視覺

```
an ancient underground dungeon entrance seen from the top of the stairs, glowing magic circle at the door, night sky and stars above, cinematic storybook illustration, no characters, no people, no animals, empty space at the lower center, soft painterly fantasy style for children, mysterious but not scary, no text --niji 8 --ar 16:9
```

---

## G. 地板材質(4 張,無縫拼接 1:1)

每 10 層換一組。要拼起來不留縫,所以用 `--tile`,而且一定是**正上方俯視、沒有陰影**(陰影由 3D 光源算)。


**`floor-1.png`** 1–10 層(紫晶石磚)

```
ancient dungeon floor of worn dusky purple stone tiles with thin lavender grout lines, seamless tileable texture, straight top-down view, flat even lighting, no shadows, no objects, no perspective, game floor texture --v 6 --tile --ar 1:1
```

**`floor-2.png`** 11–20 層(寒霜區)

```
frozen dungeon floor of teal grey stone tiles covered with light frost patterns, seamless tileable texture, straight top-down view, flat even lighting, no shadows, no objects, no perspective, game floor texture --v 6 --tile --ar 1:1
```

**`floor-3.png`** 21–30 層(熔岩區)

```
scorched dungeon floor of dark brown clay bricks with faint orange cracks, seamless tileable texture, straight top-down view, flat even lighting, no shadows, no objects, no perspective, game floor texture --v 6 --tile --ar 1:1
```

**`floor-4.png`** 31–40 層(血月區)

```
blood moon dungeon floor of deep crimson stone slabs with dark red grout, seamless tileable texture, straight top-down view, flat even lighting, no shadows, no objects, no perspective, game floor texture --v 6 --tile --ar 1:1
```

---

## H. 成就徽章(30 張,圓形 1:1)

學生端左邊「成就」那一頁用。圖會被裁成圓形,**外圈的顏色由程式畫**(入門銅色、進階藍色、傳說金色),
圖裡不要畫框。沒解鎖時程式會把它轉成灰色,所以不用另外做「上鎖版」。


**`ach-first.png`** 踏入地城 · 完成第一次挑戰(通關或力竭都算)

```
an old wooden dungeon door slightly open with warm light inside, round achievement medal artwork filling the whole circle, one bold centered emblem, rich colors, soft magical glow, painterly fantasy game badge for children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`ach-f3.png`** 騎士殞落 · 通關第 3 層(擊敗霧影騎士)

```
a broken purple knight helmet lying on a stone floor, round achievement medal artwork filling the whole circle, one bold centered emblem, rich colors, soft magical glow, painterly fantasy game badge for children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`ach-f5.png`** 伐倒樹妖 · 通關第 5 層(擊敗深淵樹妖)

```
a giant fallen tree stump with an axe mark and a green glow, round achievement medal artwork filling the whole circle, one bold centered emblem, rich colors, soft magical glow, painterly fantasy game badge for children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`ach-f10.png`** 守門者之死 · 通關第 10 層(擊敗混沌守門者)

```
a cracked stone golem eye with a fading purple crystal, round achievement medal artwork filling the whole circle, one bold centered emblem, rich colors, soft magical glow, painterly fantasy game badge for children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`ach-f15.png`** 深淵行者 · 通關第 15 層

```
a deep spiral abyss hole with stairs going down into darkness, round achievement medal artwork filling the whole circle, one bold centered emblem, rich colors, soft magical glow, painterly fantasy game badge for children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`ach-kill100.png`** 百鬼退散 · 一層裡擊敗 100 隻

```
one hundred tiny ghost wisps fleeing away from a beam of light, round achievement medal artwork filling the whole circle, one bold centered emblem, rich colors, soft magical glow, painterly fantasy game badge for children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`ach-kill1k.png`** 千鬼退散 · 累計擊敗 1000 隻

```
a golden trophy cup surrounded by many tiny fleeing ghosts, round achievement medal artwork filling the whole circle, one bold centered emblem, rich colors, soft magical glow, painterly fantasy game badge for children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`ach-ult10.png`** 大招連發 · 一層裡施放 10 次大招

```
a big bright eight pointed star burst with smaller stars, round achievement medal artwork filling the whole circle, one bold centered emblem, rich colors, soft magical glow, painterly fantasy game badge for children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`ach-relic8.png`** 收藏家 · 一層裡同時帶著 8 件遺物

```
an adventurer backpack overflowing with small magic items, round achievement medal artwork filling the whole circle, one bold centered emblem, rich colors, soft magical glow, painterly fantasy game badge for children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`ach-rich.png`** 北境富豪 · 一層裡身上同時有 300 金幣

```
a big heap of gold coins with a viking helmet on top, round achievement medal artwork filling the whole circle, one bold centered emblem, rich colors, soft magical glow, painterly fantasy game badge for children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`ach-noHit.png`** 毫髮無傷 · 一層裡有 3 波完全沒受傷

```
a shining round shield without a single scratch, round achievement medal artwork filling the whole circle, one bold centered emblem, rich colors, soft magical glow, painterly fantasy game badge for children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`ach-combo15.png`** 組合大師 · 一層裡用過該流派全部的組合

```
a glowing chain of linked magic cards in a circle, round achievement medal artwork filling the whole circle, one bold centered emblem, rich colors, soft magical glow, painterly fantasy game badge for children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`ach-tarot1.png`** 命運翻開 · 用大阿爾克納累計通關 10 層

```
a tarot card flipping over revealing a bright star, round achievement medal artwork filling the whole circle, one bold centered emblem, rich colors, soft magical glow, painterly fantasy game badge for children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`ach-iching1.png`** 卦象成陣 · 用易經卜卦累計通關 10 層

```
a glowing bagua formation circle on the ground, round achievement medal artwork filling the whole circle, one bold centered emblem, rich colors, soft magical glow, painterly fantasy game badge for children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`ach-astro1.png`** 星河行者 · 用西洋占星累計通關 10 層

```
a comet trail running across a field of zodiac stars, round achievement medal artwork filling the whole circle, one bold centered emblem, rich colors, soft magical glow, painterly fantasy game badge for children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`ach-rune1.png`** 符文刻印師 · 用盧恩符文累計通關 10 層

```
a runestone being carved with a glowing chisel, round achievement medal artwork filling the whole circle, one bold centered emblem, rich colors, soft magical glow, painterly fantasy game badge for children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`ach-allFour.png`** 四象歸一 · 盧恩、塔羅、易經、占星各通關 10 層

```
a runestone, a tarot card, a bagua disc and an astrolabe joined in a circle of light, round achievement medal artwork filling the whole circle, one bold centered emblem, rich colors, soft magical glow, painterly fantasy game badge for children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`ach-f25.png`** 深淵之心 · 通關第 25 層

```
a glowing lava heart crystal deep in a volcanic cavern, round achievement medal artwork filling the whole circle, one bold centered emblem, rich colors, soft magical glow, painterly fantasy game badge for children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`ach-gate3.png`** 守門者剋星 · 擊敗守門者 3 次(每 10 層的最後一關,41 層以後的也算)

```
three broken stone keys crossed together, round achievement medal artwork filling the whole circle, one bold centered emblem, rich colors, soft magical glow, painterly fantasy game badge for children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`ach-kill300.png`** 萬鬼辟易 · 一層裡擊敗 200 隻

```
a skull shaped dark cloud being blasted apart by light, round achievement medal artwork filling the whole circle, one bold centered emblem, rich colors, soft magical glow, painterly fantasy game badge for children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`ach-relic15.png`** 遺物獵人 · 一層裡同時帶著 12 件遺物

```
an open treasure chest full of glowing relics, round achievement medal artwork filling the whole circle, one bold centered emblem, rich colors, soft magical glow, painterly fantasy game badge for children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`ach-forge3.png`** 鍛造大師 · 一層裡把一件可升級遺物升到 III

```
an anvil and hammer with a glowing upgraded gem and three sparks, round achievement medal artwork filling the whole circle, one bold centered emblem, rich colors, soft magical glow, painterly fantasy game badge for children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`ach-clean3.png`** 無瑕之舞 · 一整層 10 波完全沒受傷就通關

```
a graceful dancer silhouette made of blue light leaving no marks, round achievement medal artwork filling the whole circle, one bold centered emblem, rich colors, soft magical glow, painterly fantasy game badge for children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`ach-runs10.png`** 地城常客 · 累計挑戰 20 次

```
a stack of ten golden dungeon admission tickets, round achievement medal artwork filling the whole circle, one bold centered emblem, rich colors, soft magical glow, painterly fantasy game badge for children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`ach-dust1k.png`** 星塵收藏家 · 累計獲得 1000 星塵

```
a large crystal jar filled with swirling star dust, round achievement medal artwork filling the whole circle, one bold centered emblem, rich colors, soft magical glow, painterly fantasy game badge for children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`ach-ganzhi1.png`** 干支通曉 · 用天干地支累計通關 10 層

```
a jade disc with a ring of twelve zodiac animals glowing, round achievement medal artwork filling the whole circle, one bold centered emblem, rich colors, soft magical glow, painterly fantasy game badge for children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`ach-alchemy1.png`** 煉金學徒 · 用煉金術累計通關 10 層

```
an alchemist flask bubbling with golden light, round achievement medal artwork filling the whole circle, one bold centered emblem, rich colors, soft magical glow, painterly fantasy game badge for children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`ach-wuxing.png`** 五行流轉 · 一層裡觸發 30 次五行相生

```
five colored orbs green red yellow white blue circling each other, round achievement medal artwork filling the whole circle, one bold centered emblem, rich colors, soft magical glow, painterly fantasy game badge for children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`ach-stone3.png`** 賢者之石 · 一層裡煉成 3 次賢者之石

```
a glowing red philosopher stone on a golden stand, round achievement medal artwork filling the whole circle, one bold centered emblem, rich colors, soft magical glow, painterly fantasy game badge for children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`ach-allSix.png`** 六道歸一 · 六個流派各通關 10 層

```
six different magic emblems arranged in a circle around a galaxy, round achievement medal artwork filling the whole circle, one bold centered emblem, rich colors, soft magical glow, painterly fantasy game badge for children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

---

## H2. 新成就徽章(27 張,圓形 1:1,3.42.0 加的)

跟 H 一樣:圖會被裁成圓形、外框由程式畫(3.44.0 起是五級外框,見 H3)、不用做上鎖版、圖裡不要有字。
前 16 張是秘儀地城(41~100 層、流派覺醒、評價、六派招牌機制、試煉與以物易物),
`cg` 開頭 6 張是卡牌收藏,`pz` 開頭 5 張是拼圖指揮隊。**圖還沒到之前成就頁照樣用 emoji**,收到一張接一張。
做好之後檔名照標示,一樣丟給 Claude:裁圓縮成 256 放 guardian-art 的 `site/arcade/ach-<id>.png`,再把 id 加進 `ARC_ACH_ART`(`js/arcade/07-achievements.js`)。

**`ach-f50.png`** 沉鐘之底 · 通關第 50 層(擊敗沉鐘守門者)

```
a huge cracked bronze bell resting at the bottom of a sunken underwater temple, teal light rays and rising bubbles, round achievement medal artwork filling the whole circle, one bold centered emblem, rich colors, soft magical glow, painterly fantasy game badge for children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`ach-f70.png`** 孢林淨化 · 通關第 70 層(擊敗孢林守門者)

```
a glowing purple mushroom forest being cleansed by a beam of white light, poison spores turning into golden sparkles, round achievement medal artwork filling the whole circle, one bold centered emblem, rich colors, soft magical glow, painterly fantasy game badge for children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`ach-f90.png`** 星門彼岸 · 通關第 90 層(擊敗星門守門者)

```
an ancient stone star gate archway opening onto a swirling starry galaxy, golden light pouring through, round achievement medal artwork filling the whole circle, one bold centered emblem, rich colors, soft magical glow, painterly fantasy game badge for children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`ach-f100.png`** 起源之光 · 通關第 100 層(擊敗混沌守門者·真身)

```
a radiant white gold sunrise bursting out of a shattered dark chaos crystal, temple pillars glowing in the light, round achievement medal artwork filling the whole circle, one bold centered emblem, rich colors, soft magical glow, painterly fantasy game badge for children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`ach-deep12.png`** 深淵獵首 · 41~100 層的 12 位新頭目各擊敗一次

```
a ring of small glowing monster trophies, a whale tail, a clockwork gear, a mushroom crown, a thunder drum, an owl feather and a prism dragon scale, around a crossed spear and sword, round achievement medal artwork filling the whole circle, one bold centered emblem, rich colors, soft magical glow, painterly fantasy game badge for children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`ach-awaken1.png`** 覺醒之始 · 點亮流派覺醒第一階

```
a small sprout of light growing out of a mossy stone with six tiny colored magic sparks circling it, round achievement medal artwork filling the whole circle, one bold centered emblem, rich colors, soft magical glow, painterly fantasy game badge for children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`ach-awaken4.png`** 六派全覺醒 · 流派覺醒四階全部點亮

```
six interlocking rings of colored magic light, red gold violet blue green and silver, around a blazing golden sun, round achievement medal artwork filling the whole circle, one bold centered emblem, rich colors, soft magical glow, painterly fantasy game badge for children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`ach-gradeS.png`** 漂亮的一層 · 一層的結算評價拿到 S 以上

```
a shining silver ribbon rosette medal with a sparkling star burst in the middle, round achievement medal artwork filling the whole circle, one bold centered emblem, rich colors, soft magical glow, painterly fantasy game badge for children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`ach-gradeSSS.png`** 完美評價 · 一層的結算評價拿到 SSS

```
a golden crown with three brilliant stars floating above it and rainbow light rays behind, round achievement medal artwork filling the whole circle, one bold centered emblem, rich colors, soft magical glow, painterly fantasy game badge for children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`ach-super30.png`** 金裂超擊破 · 盧恩符文:一層裡打出 40 次超擊破

```
a heavy stone armor plate shattering with glowing golden cross shaped cracks and flying stone shards, round achievement medal artwork filling the whole circle, one bold centered emblem, rich colors, soft magical glow, painterly fantasy game badge for children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`ach-det30.png`** 煉成引爆 · 煉金術:一層裡引爆 40 次

```
a round alchemy flask exploding in a colorful burst of green poison, orange fire and icy blue bubbles, round achievement medal artwork filling the whole circle, one bold centered emblem, rich colors, soft magical glow, painterly fantasy game badge for children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`ach-hex5.png`** 六爻成卦 · 易經卜卦:一層裡湊滿 3 次三陰三陽

```
six stacked glowing bars, three solid gold bars and three broken silver bars, floating above a yin yang disc, round achievement medal artwork filling the whole circle, one bold centered emblem, rich colors, soft magical glow, painterly fantasy game badge for children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`ach-star50.png`** 星芒追擊 · 西洋占星:一層裡追加攻擊 150 次

```
a volley of small shooting stars streaking from a crescent moon across a violet night sky, round achievement medal artwork filling the whole circle, one bold centered emblem, rich colors, soft magical glow, painterly fantasy game badge for children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`ach-fate40.png`** 命運連斬 · 大阿爾克納:一層裡爆擊 80 次

```
a blank tarot card flying through the air leaving several bright crescent slash trails in purple and gold, round achievement medal artwork filling the whole circle, one bold centered emblem, rich colors, soft magical glow, painterly fantasy game badge for children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`ach-trial1.png`** 試煉之門 · 在時間內打倒試煉之門的全部精英

```
a golden hourglass standing in front of a glowing carved stone gate with two broken elite monster helmets on the ground, round achievement medal artwork filling the whole circle, one bold centered emblem, rich colors, soft magical glow, painterly fantasy game badge for children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`ach-trade1.png`** 以物易物 · 在以物易物攤換一次遺物

```
two hands exchanging two glowing magic relics under a small striped market stall awning, round achievement medal artwork filling the whole circle, one bold centered emblem, rich colors, soft magical glow, painterly fantasy game badge for children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`ach-cg10.png`** 收藏起步 · 卡牌收藏:收集 10 種不同的卡

```
a small fan of colorful collectible cards with glowing neon circuit board card backs, round achievement medal artwork filling the whole circle, one bold centered emblem, rich colors, soft magical glow, painterly fantasy game badge for children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`ach-cg50.png`** 卡冊滿滿 · 卡牌收藏:收集 50 種不同的卡

```
a thick open card album overflowing with shining collectible cards and sparkles, round achievement medal artwork filling the whole circle, one bold centered emblem, rich colors, soft magical glow, painterly fantasy game badge for children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`ach-cgSSR.png`** 傳說降臨 · 卡牌收藏:擁有一張傳說卡

```
a single collectible card rising out of a torn open foil pack on a beam of golden light, round achievement medal artwork filling the whole circle, one bold centered emblem, rich colors, soft magical glow, painterly fantasy game badge for children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`ach-cgUR.png`** 神話之證 · 卡牌收藏:擁有一張神話卡

```
one mythic collectible card floating in rainbow holographic light with a radiant halo behind it, round achievement medal artwork filling the whole circle, one bold centered emblem, rich colors, soft magical glow, painterly fantasy game badge for children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`ach-cgH.png`** 隱藏真身 · 卡牌收藏:擁有一張隱藏卡

```
a mysterious collectible card half covered by a dark shadow veil, revealing the glowing silhouette of a guardian beast, round achievement medal artwork filling the whole circle, one bold centered emblem, rich colors, soft magical glow, painterly fantasy game badge for children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`ach-cgSet.png`** 整包集滿 · 卡牌收藏:一個卡包的 30 張編號卡全部收齊

```
a complete neat grid of shining collectible cards in a glass display case with a golden seal, round achievement medal artwork filling the whole circle, one bold centered emblem, rich colors, soft magical glow, painterly fantasy game badge for children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`ach-pz1.png`** 第一道指令 · 拼圖指揮隊:第一次過關

```
a cute Taiwanese leopard cat cub pushing a wooden arrow puzzle block forward on a small grid board, round achievement medal artwork filling the whole circle, one bold centered emblem, rich colors, soft magical glow, painterly fantasy game badge for children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`ach-pz50.png`** 小小指揮官 · 拼圖指揮隊:累計過 50 關

```
a cute leopard cat wearing a tiny captain hat, waving a baton over a row of colorful puzzle command blocks, round achievement medal artwork filling the whole circle, one bold centered emblem, rich colors, soft magical glow, painterly fantasy game badge for children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`ach-pzStar.png`** 三星指揮 · 拼圖指揮隊:10 關拿滿三顆星

```
three golden stars rising above a finished puzzle board made of interlocking command blocks, round achievement medal artwork filling the whole circle, one bold centered emblem, rich colors, soft magical glow, painterly fantasy game badge for children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`ach-pzRace.png`** 賽車冠軍 · 拼圖指揮隊:賽車棋贏過電腦一次

```
a tiny toy race car crossing a checkered finish line on a board game track, a small winner flag waving, round achievement medal artwork filling the whole circle, one bold centered emblem, rich colors, soft magical glow, painterly fantasy game badge for children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`ach-pzAll.png`** 九款全制霸 · 拼圖指揮隊:九款遊戲各至少過一關

```
nine small jigsaw puzzle pieces with different icons, a box, a monster, a pencil, a flower tile, a music note, a key, a sprout, height bars and a race car, fitted together into one golden badge, round achievement medal artwork filling the whole circle, one bold centered emblem, rich colors, soft magical glow, painterly fantasy game badge for children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```


---

## H3. 成就等級外框與新成就徽章(16 張,3.44.0 加的)

3.44.0 起成就分五級(銅、銀、金、鑽石、傳說),每一級有外框,傳說級每個成就各一款。**現在遊戲裡的外框是程式畫的,已經可以用**;要到手繪的質感,就照下面生外框插畫,收到後去背、切層,在 `TierFrame.PAINTED`(`js/feature-tier-frames.js`)登記就換上,動畫和三檔畫質照舊。

### 新成就徽章(4 張,圓形 1:1)

跟 H 一樣:圖會被裁成圓形、外框由程式畫、不用做上鎖版、圖裡不要有字。前 3 張放 guardian-art `site/arcade/ach-<id>.png` 並加進 `ARC_ACH_ART`;最後一張是學園徽章,放 `site/badges/badge-help30.png` 並加進 `BADGE_ART`(`js/feature-badges.js`)。圖到之前用 emoji。

**`ach-pz150.png`** 百關總指揮 · 拼圖指揮隊:累計過 150 關 · 金
理由：拼圖目前最高只到銀，補一個要練很久的

```
a huge glowing treasure map spread out with many puzzle pieces snapping together into a path, a tiny commander flag on top, round achievement medal artwork filling the whole circle, one bold centered emblem, rich colors, soft magical glow, painterly fantasy game badge for children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`ach-cgSet2.png`** 雙冊收藏家 · 卡牌收藏:兩個卡包的 30 張編號卡都收齊 · 傳說
理由：兩包全收齊含神話，比一包難很多

```
two thick ornate card albums standing side by side, glowing cards fanning out of both, gold stars bursting behind, round achievement medal artwork filling the whole circle, one bold centered emblem, rich colors, soft magical glow, painterly fantasy game badge for children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`ach-tower120.png`** 無盡之塔 · 秘儀地城:通關第 120 層 · 傳說
理由：第 100 層之後的無盡之塔，給最強的人一個新目標

```
an endless spiral tower rising into a starry sky above clouds, glowing portal at the top, round achievement medal artwork filling the whole circle, one bold centered emblem, rich colors, soft magical glow, painterly fantasy game badge for children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`badge-help30.png`** 班上的小天使 · 「主動幫助同學」累計 30 次 · 鑽石
理由：熱心助人的下一階，鼓勵一直幫忙

```
a small fluffy guardian spirit with tiny angel wings holding hands with a friend, warm sunlight and floating hearts, bright cozy classroom feeling, round achievement medal artwork filling the whole circle, one bold centered emblem, rich warm colors, soft glow, painterly storybook badge for children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

### 外框插畫(12 張,綠幕 1:1)

每張出 4 張挑 1 張，背景和中間的洞都是純綠色，我會去背。檔名照標示。

**`frame-t1.png`** 銅 學園卷軸

```
a warm bronze metal ring with small rivets, a rolled parchment scroll wrapping the lower half with curled ends, a small blue school crest shield with a white paw print at the bottom, a white quill pen tucked at the upper right, circular avatar frame for a mobile fantasy game, a thick ornamented ring with an empty round hole in the center, the decorations hug the ring and stay close to it, overall frame no wider than 1.4 times the hole, thick dark outline, vivid saturated colors, soft cel shading with painted highlights, slight top-left light, cute fantasy style for children, centered, front view, the hole in the center and the whole background are solid flat pure green #00FF00, perfectly uniform, no green inside the frame itself, no glow spilling onto the background, no text, no letters, no numbers --niji 8 --ar 1:1 --no gradient background, vignette, text
```

**`frame-t2.png`** 銀 六派刻印

```
a polished silver ring engraved with runic chevrons, six small round dark-blue inset plates evenly spaced around it each holding a glowing magic school sigil (rune letter, six-point star, yin-yang, sun circle, chinese character jia, mercury alchemy symbol), each plate with a thin colored glow, a tiny rune stone pendant hanging at the lower right, circular avatar frame for a mobile fantasy game, a thick ornamented ring with an empty round hole in the center, the decorations hug the ring and stay close to it, overall frame no wider than 1.4 times the hole, thick dark outline, vivid saturated colors, soft cel shading with painted highlights, slight top-left light, cute fantasy style for children, centered, front view, the hole in the center and the whole background are solid flat pure green #00FF00, perfectly uniform, no green inside the frame itself, no glow spilling onto the background, no text, no letters, no numbers --niji 8 --ar 1:1 --no gradient background, vignette, text
```

**`frame-t3.png`** 金 星塵卡牌

```
a shining gold ring with engraved dots, a sweeping trail of golden stardust and tiny stars over the upper left, three small fanned collectible cards with star backs tucked at the lower right, a gold star coin at the lower left, small gold filigree curls, circular avatar frame for a mobile fantasy game, a thick ornamented ring with an empty round hole in the center, the decorations hug the ring and stay close to it, overall frame no wider than 1.4 times the hole, thick dark outline, vivid saturated colors, soft cel shading with painted highlights, slight top-left light, cute fantasy style for children, centered, front view, the hole in the center and the whole background are solid flat pure green #00FF00, perfectly uniform, no green inside the frame itself, no glow spilling onto the background, no text, no letters, no numbers --niji 8 --ar 1:1 --no gradient background, vignette, text
```

**`frame-t4.png`** 鑽石 守門者傳送門

```
a swirling violet and cyan dungeon portal ring with spiral light streaks, four carved stone keystones at top bottom left right each with a small glowing sigil, six colored gems between them, a crown of ice crystals on the top keystone, soft blue glow, circular avatar frame for a mobile fantasy game, a thick ornamented ring with an empty round hole in the center, the decorations hug the ring and stay close to it, overall frame no wider than 1.4 times the hole, thick dark outline, vivid saturated colors, soft cel shading with painted highlights, slight top-left light, cute fantasy style for children, centered, front view, the hole in the center and the whole background are solid flat pure green #00FF00, perfectly uniform, no green inside the frame itself, no glow spilling onto the background, no text, no letters, no numbers --niji 8 --ar 1:1 --no gradient background, vignette, text
```

**`frame-L-f100.png`** 傳說 起源之光

```
a radiant dawn-gold ring with short sun rays, two twisting rainbow ribbons wrapping it, a glowing sun gem crown at the top, a faint golden magic circle with six sigils around it, a small pink cloud at the lower left, a cute cream-colored guardian spirit with tiny golden horns peeking over the lower right edge with its paws on the ring, circular avatar frame for a mobile fantasy game, a thick ornamented ring with an empty round hole in the center, the decorations hug the ring and stay close to it, overall frame no wider than 1.4 times the hole, thick dark outline, vivid saturated colors, soft cel shading with painted highlights, slight top-left light, cute fantasy style for children, centered, front view, the hole in the center and the whole background are solid flat pure green #00FF00, perfectly uniform, no green inside the frame itself, no glow spilling onto the background, no text, no letters, no numbers --niji 8 --ar 1:1 --no gradient background, vignette, text
```

**`frame-L-deep12.png`** 傳說 深淵龍

```
a deep abyss teal ring with twelve small glowing marks, a sleek teal sea dragon coiling around the ring from lower left to upper right with its head resting on the top right, glowing yellow eye, small fin spikes, faint cyan magic circle with sigils, circular avatar frame for a mobile fantasy game, a thick ornamented ring with an empty round hole in the center, the decorations hug the ring and stay close to it, overall frame no wider than 1.4 times the hole, thick dark outline, vivid saturated colors, soft cel shading with painted highlights, slight top-left light, cute fantasy style for children, centered, front view, the hole in the center and the whole background are solid flat pure green #00FF00, perfectly uniform, no green inside the frame itself, no glow spilling onto the background, no text, no letters, no numbers --niji 8 --ar 1:1 --no gradient background, vignette, text
```

**`frame-L-gradeSSS.png`** 傳說 桂冠王冠

```
a gleaming gold ring with two golden laurel branches rising from the bottom, a small jeweled crown on top, six little stars along the top, a red ribbon banner at the bottom (leave the banner blank), short golden sunburst rays behind, circular avatar frame for a mobile fantasy game, a thick ornamented ring with an empty round hole in the center, the decorations hug the ring and stay close to it, overall frame no wider than 1.4 times the hole, thick dark outline, vivid saturated colors, soft cel shading with painted highlights, slight top-left light, cute fantasy style for children, centered, front view, the hole in the center and the whole background are solid flat pure green #00FF00, perfectly uniform, no green inside the frame itself, no glow spilling onto the background, no text, no letters, no numbers --niji 8 --ar 1:1 --no gradient background, vignette, text
```

**`frame-L-cgH.png`** 傳說 暗影之眼

```
a dark violet shadow ring with an iridescent cyan thread, wisps of purple smoke on the left, a mysterious glowing eye ornament on top, two hidden face-down cards with a question-mark motif at the lower right (no letters), faint lilac magic circle, circular avatar frame for a mobile fantasy game, a thick ornamented ring with an empty round hole in the center, the decorations hug the ring and stay close to it, overall frame no wider than 1.4 times the hole, thick dark outline, vivid saturated colors, soft cel shading with painted highlights, slight top-left light, cute fantasy style for children, centered, front view, the hole in the center and the whole background are solid flat pure green #00FF00, perfectly uniform, no green inside the frame itself, no glow spilling onto the background, no text, no letters, no numbers --niji 8 --ar 1:1 --no gradient background, vignette, text
```

**`frame-L-exp600.png`** 傳說 守護獸

```
a warm honey-gold ring crowned with green leaves and small pink berries across the top, a cute cream-colored guardian spirit with tiny golden horns hugging the bottom of the ring with both paws, a ring of tiny paw prints and stars around it, circular avatar frame for a mobile fantasy game, a thick ornamented ring with an empty round hole in the center, the decorations hug the ring and stay close to it, overall frame no wider than 1.4 times the hole, thick dark outline, vivid saturated colors, soft cel shading with painted highlights, slight top-left light, cute fantasy style for children, centered, front view, the hole in the center and the whole background are solid flat pure green #00FF00, perfectly uniform, no green inside the frame itself, no glow spilling onto the background, no text, no letters, no numbers --niji 8 --ar 1:1 --no gradient background, vignette, text
```

**`frame-L-war5.png`** 傳說 蜂巢將軍

```
a golden honeycomb ring made of hexagon cells, honey drips at the bottom, a small blue general's banner flag at the upper left, a small gold crown on top, a cute round bee mascot at the right, circular avatar frame for a mobile fantasy game, a thick ornamented ring with an empty round hole in the center, the decorations hug the ring and stay close to it, overall frame no wider than 1.4 times the hole, thick dark outline, vivid saturated colors, soft cel shading with painted highlights, slight top-left light, cute fantasy style for children, centered, front view, the hole in the center and the whole background are solid flat pure green #00FF00, perfectly uniform, no green inside the frame itself, no glow spilling onto the background, no text, no letters, no numbers --niji 8 --ar 1:1 --no gradient background, vignette, text
```

**`frame-L-tower120.png`** 傳說 無盡之塔

```
a deep indigo night-sky ring full of tiny stars, a slender spiral stone tower rising from the top of the ring with a glowing portal at its tip, soft clouds wrapping the lower half, small floating stone steps circling the ring, circular avatar frame for a mobile fantasy game, a thick ornamented ring with an empty round hole in the center, the decorations hug the ring and stay close to it, overall frame no wider than 1.4 times the hole, thick dark outline, vivid saturated colors, soft cel shading with painted highlights, slight top-left light, cute fantasy style for children, centered, front view, the hole in the center and the whole background are solid flat pure green #00FF00, perfectly uniform, no green inside the frame itself, no glow spilling onto the background, no text, no letters, no numbers --niji 8 --ar 1:1 --no gradient background, vignette, text
```

**`frame-L-cgSet2.png`** 傳說 雙冊收藏家

```
a rich gold and royal purple ring, two small ornate open card albums resting on the lower left and lower right, three glowing collectible cards fanning above the top of the ring, little gold stars and sparkles around it, circular avatar frame for a mobile fantasy game, a thick ornamented ring with an empty round hole in the center, the decorations hug the ring and stay close to it, overall frame no wider than 1.4 times the hole, thick dark outline, vivid saturated colors, soft cel shading with painted highlights, slight top-left light, cute fantasy style for children, centered, front view, the hole in the center and the whole background are solid flat pure green #00FF00, perfectly uniform, no green inside the frame itself, no glow spilling onto the background, no text, no letters, no numbers --niji 8 --ar 1:1 --no gradient background, vignette, text
```


---

## I. 怪物肖像(11 張,綠幕 1:1)

大廳「圖鑑 → 怪物」的圓章用(現在先用 emoji 代替,有圖就換)。半身像,和 C 的 3D 模型同一個長相。
做好的原圖放 **`guardian-art/originals/arcade/mon-icons/`**,檔名照下面標示;去背、縮圖、接程式由 Claude 做(和遺物一樣用 `tools/clean-relic.py`)。

**`mon-wisp.png`** 霧魂

```
a small mist ghost monster shaped like an upside-down water drop, round head tapering into a curled tail, no arms or legs, pale lavender purple body darkening to deep purple at the tail tip, big white oval eyes, no mouth, mischievous look, chibi game monster bust portrait, cute but a little fierce, single fantasy game icon centered, chunky simple shape readable at small size, thick dark outline, soft cel shading, slight top-left light, no frame, no border, no text, solid flat pure green #00FF00 background, no gradient, no shadow on background --niji 8 --ar 1:1
```

**`mon-archer.png`** 骨弓手

```
a chibi skeleton archer, big round skull, off-white bones, tattered dark brown short cloak, short wooden bow and quiver on its back, two small red dots in the eye sockets, chibi game monster bust portrait, cute but a little fierce, single fantasy game icon centered, chunky simple shape readable at small size, thick dark outline, soft cel shading, slight top-left light, no frame, no border, no text, solid flat pure green #00FF00 background, no gradient, no shadow on background --niji 8 --ar 1:1
```

**`mon-bomber.png`** 爆裂菇

```
a mushroom monster with a big orange-red cap with white spots and a few cracks on the rim, short chubby cream stalk body, tiny feet, no arms, angry face under the cap with frowning brows and puffed cheeks, chibi game monster bust portrait, cute but a little fierce, single fantasy game icon centered, chunky simple shape readable at small size, thick dark outline, soft cel shading, slight top-left light, no frame, no border, no text, solid flat pure green #00FF00 background, no gradient, no shadow on background --niji 8 --ar 1:1
```

**`mon-brute.png`** 岩甲蟲

```
a big beetle monster, wide and low body, rough brown-grey rock-like shell with cracks and small moss patches, a pair of thick curved mandibles, small yellow eyes, chibi game monster bust portrait, cute but a little fierce, single fantasy game icon centered, chunky simple shape readable at small size, thick dark outline, soft cel shading, slight top-left light, no frame, no border, no text, solid flat pure green #00FF00 background, no gradient, no shadow on background --niji 8 --ar 1:1
```

**`mon-caster.png`** 咒術師

```
a small hooded sorcerer in a long teal robe with gold trim, face hidden in dark shadow inside the hood with two small teal dot eyes, a leather-bound book hanging at the waist, chibi game monster bust portrait, cute but a little fierce, single fantasy game icon centered, chunky simple shape readable at small size, thick dark outline, soft cel shading, slight top-left light, no frame, no border, no text, solid flat pure green #00FF00 background, no gradient, no shadow on background --niji 8 --ar 1:1
```

**`mon-frostbat.png`** 霜翼蝠

```
a round little bat monster with an ice-blue ball body, big spread pale blue wings with jagged ice-crystal edges, pointy ears, two tiny white fangs, round red eyes, chibi game monster bust portrait, cute but a little fierce, single fantasy game icon centered, chunky simple shape readable at small size, thick dark outline, soft cel shading, slight top-left light, no frame, no border, no text, solid flat pure green #00FF00 background, no gradient, no shadow on background --niji 8 --ar 1:1
```

**`mon-lavaslug.png`** 熔岩蛞蝓

```
a chubby lava slug, low body wide at the front, dark blackish-brown cooled rock skin with orange-red lava cracks on its back, two short antennae with yellow eyes on the tips, chibi game monster bust portrait, cute but a little fierce, single fantasy game icon centered, chunky simple shape readable at small size, thick dark outline, soft cel shading, slight top-left light, no frame, no border, no text, solid flat pure green #00FF00 background, no gradient, no shadow on background --niji 8 --ar 1:1
```

**`mon-shade.png`** 影刺客

```
a chibi shadow assassin wrapped in a dark purple-black cloak whose hem splits into pointed smoke-like tails, face hidden behind a mask showing only narrow red eyes, two short curved daggers at the waist, chibi game monster bust portrait, cute but a little fierce, single fantasy game icon centered, chunky simple shape readable at small size, thick dark outline, soft cel shading, slight top-left light, no frame, no border, no text, solid flat pure green #00FF00 background, no gradient, no shadow on background --niji 8 --ar 1:1
```

**`mon-knight.png`** 霧影騎士(Boss)

```
a chibi knight boss in heavy purple-black armor with huge shoulder plates, closed helmet with one thin horizontal slit, tattered dark purple cape, a greatsword longer than its body strapped on its back, chibi game boss bust portrait, cute but fierce, single fantasy game icon centered, chunky simple shape readable at small size, thick dark outline, soft cel shading, slight top-left light, no frame, no border, no text, solid flat pure green #00FF00 background, no gradient, no shadow on background --niji 8 --ar 1:1
```

**`mon-treant.png`** 深淵樹妖(Boss) —— 樹冠是綠色,這張改用洋紅底

```
a giant tree monster boss, thick old trunk with dark brown bark and moss-green patches, dense dark green leafy crown on top, a face made of tree hollows in the middle of the trunk with two dark eye holes and a curved mouth, chibi game boss bust portrait, cute but fierce, single fantasy game icon centered, chunky simple shape readable at small size, thick dark outline, soft cel shading, slight top-left light, no frame, no border, no text, solid flat pure magenta #FF00FF background, no gradient, no shadow on background --niji 8 --ar 1:1
```

**`mon-warden.png`** 混沌守門者(Boss)

```
an ancient stone golem boss made of grey-purple square stone blocks, a big purple crystal in the center of its chest, a half-circle stone archway frame behind it like a gate, square stone head with two horizontal purple carved eyes, chibi game boss bust portrait, cute but fierce, single fantasy game icon centered, chunky simple shape readable at small size, thick dark outline, soft cel shading, slight top-left light, no frame, no border, no text, solid flat pure green #00FF00 background, no gradient, no shadow on background --niji 8 --ar 1:1
```

## J. 地城場景(7 張,16:9)

迷宮岔路上的商店、營火和事件,視窗最上面的橫幅用(現在是一個 emoji)。
做好的原圖放 **`guardian-art/originals/arcade/scenes/`**,檔名照下面標示。

**`shop.png`** 地城商人(商店視窗)

```
a cozy merchant stall inside a stone dungeon room, a short friendly hooded traveling merchant with a huge backpack standing behind a wooden table full of glowing relics, small potion bottles and gold coins, hanging lanterns with warm orange light, cinematic storybook illustration, soft painterly fantasy style for children, inviting and safe, no text --niji 8 --ar 16:9
```

**`camp.png`** 守護營火

```
a small campfire of crossed logs in a quiet stone dungeon room, warm orange light flickering on the walls, a few logs to sit on, peaceful and safe resting place, no characters, no people, no animals, cinematic storybook illustration, soft painterly fantasy style for children, no text --niji 8 --ar 16:9
```

**`event-altar.png`** 事件:古老祭壇

```
an ancient stone altar covered in faded carved patterns in a dark dungeon room, an empty offering bowl on top, a dim purple light hovering above it, no characters, no people, no animals, cinematic storybook illustration, soft painterly fantasy style for children, mysterious but not scary, no text, no letters --niji 8 --ar 16:9
```

**`event-sprite.png`** 事件:迷路的小精靈

```
a tiny lost fairy with translucent wings sitting on a mossy rock in a dark dungeon corridor, holding an empty unlit lantern, looking up hopefully, soft blue ambient light, cinematic storybook illustration, soft painterly fantasy style for children, cute and gentle, no text --niji 8 --ar 16:9
```

**`event-spring.png`** 事件:符文泉水

```
a small round stone fountain spring in a dungeon room, the water glowing with strange blue and purple light, tiny sparkles floating above the surface, no characters, no people, no animals, cinematic storybook illustration, soft painterly fantasy style for children, mysterious but not scary, no text, no letters --niji 8 --ar 16:9
```

**`event-chest.png`** 事件:上鎖的寶箱

```
a rusty locked wooden treasure chest with an old iron padlock on a stone dungeon floor, a faint golden glow leaking from the gap of the lid, scattered pebbles and dust, no characters, no people, no animals, cinematic storybook illustration, soft painterly fantasy style for children, no text --niji 8 --ar 16:9
```

**`event-wheel.png`** 事件:命運之輪

```
a large mysterious wheel of fortune made of bronze and stone standing in a dungeon room, spinning by itself, decorated with simple star and moon shapes, soft golden light, no characters, no people, no animals, cinematic storybook illustration, soft painterly fantasy style for children, mysterious but not scary, no text, no letters, no numbers --niji 8 --ar 16:9
```

---

---

## K. 41~60 層(沉沒水殿、齒輪鐘樓)

3.28.0 做進遊戲的 41 層以後內容(規劃在 `docs/遊戲設計/秘儀地城-41到100層規劃.md`)。寫法跟上面同一段完全一樣,圖沒交之前遊戲用程式畫的或 emoji。

### G. 地板材質

**`floor-5.png`** 41–50 層(沉沒水殿)

```
sunken temple dungeon floor of pale aqua blue marble tiles with a thin layer of shallow water in the grout lines, small seashell fossils embedded in the stone, seamless tileable texture, straight top-down view, flat even lighting, no shadows, no objects, no perspective, game floor texture --v 6 --tile --ar 1:1
```

**`floor-6.png`** 51–60 層(齒輪鐘樓)

```
clockwork tower floor of brass plates and dark wooden planks with rows of rivets and engraved gear patterns, seamless tileable texture, straight top-down view, flat even lighting, no shadows, no objects, no perspective, game floor texture --v 6 --tile --ar 1:1
```

### C. 怪物與 Boss(3D 建模用圖,正面/側面/背面)

守門者背後都有一座拱門框架(跟混沌守門者一樣)。括號裡是 `docs/3D模型/3D建模通用提示詞.md` 用哪一段。

#### 泡泡水母(`jelly`,小怪、沉沒水殿)— 五、沒有四肢

**`jelly-front.png`**(正面)

```
一隻Q版的小水母怪物,身體是半圓形的果凍傘蓋,顏色是淺水藍色(畫成不透明的實心色塊),傘蓋上有幾顆白色圓點花紋。傘蓋下面垂著四條短短粗粗的捲曲觸手。一對黑色圓眼睛和一張噘起來的小嘴,臉頰鼓鼓的像在吹泡泡。沒有手腳。正面視角,角色面向鏡頭。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

**`jelly-side.png`**(側面)

```
一隻Q版的小水母怪物,身體是半圓形的果凍傘蓋,顏色是淺水藍色(畫成不透明的實心色塊),傘蓋上有幾顆白色圓點花紋。傘蓋下面垂著四條短短粗粗的捲曲觸手。一對黑色圓眼睛和一張噘起來的小嘴,臉頰鼓鼓的像在吹泡泡。沒有手腳。正側面視角,角色面向畫面左邊。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

**`jelly-back.png`**(背面)

```
一隻Q版的小水母怪物,身體是半圓形的果凍傘蓋,顏色是淺水藍色(畫成不透明的實心色塊),傘蓋上有幾顆白色圓點花紋。傘蓋下面垂著四條短短粗粗的捲曲觸手。一對黑色圓眼睛和一張噘起來的小嘴,臉頰鼓鼓的像在吹泡泡。沒有手腳。背面視角,角色背對鏡頭。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

#### 螺殼鐵蟹(`hermit`,精英、沉沒水殿)— 二、四隻腳(腳多的照這段)

**`hermit-front.png`**(正面)

```
一隻Q版的寄居蟹,背著一個比身體還大的螺旋海螺殼,殼是珊瑚粉紅色帶奶油白條紋,殼上黏著幾顆小藤壺。身體和兩隻螯是橘紅色,右邊的螯特別大。一對長在短柄上的圓眼睛,表情倔強。六隻短短的腳。正面視角,角色面向鏡頭。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

**`hermit-side.png`**(側面)

```
一隻Q版的寄居蟹,背著一個比身體還大的螺旋海螺殼,殼是珊瑚粉紅色帶奶油白條紋,殼上黏著幾顆小藤壺。身體和兩隻螯是橘紅色,右邊的螯特別大。一對長在短柄上的圓眼睛,表情倔強。六隻短短的腳。正側面視角,角色面向畫面左邊。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

**`hermit-back.png`**(背面)

```
一隻Q版的寄居蟹,背著一個比身體還大的螺旋海螺殼,殼是珊瑚粉紅色帶奶油白條紋,殼上黏著幾顆小藤壺。身體和兩隻螯是橘紅色,右邊的螯特別大。一對長在短柄上的圓眼睛,表情倔強。六隻短短的腳。背面視角,角色背對鏡頭。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

#### 潮汐鯨王(`whale`,大 Boss、沉沒水殿)— 四、長條身體

**`whale-front.png`**(正面)

```
一隻Q版的鯨魚國王,圓滾滾的深藍色身體,肚子是奶油白色的橫條紋,用尾巴直立站著,兩片胸鰭像短短的手臂往兩側斜下張開。頭上戴一頂珊瑚做成的粉紅色小王冠,噴水孔在頭頂。一對半瞇的大眼睛,嘴角往下撇,看起來很威嚴。一支金色的三叉戟背在背上。正面視角,角色面向鏡頭。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

**`whale-side.png`**(側面)

```
一隻Q版的鯨魚國王,圓滾滾的深藍色身體,肚子是奶油白色的橫條紋,用尾巴直立站著,兩片胸鰭像短短的手臂往兩側斜下張開。頭上戴一頂珊瑚做成的粉紅色小王冠,噴水孔在頭頂。一對半瞇的大眼睛,嘴角往下撇,看起來很威嚴。一支金色的三叉戟背在背上。正側面視角,角色面向畫面左邊。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

**`whale-back.png`**(背面)

```
一隻Q版的鯨魚國王,圓滾滾的深藍色身體,肚子是奶油白色的橫條紋,用尾巴直立站著,兩片胸鰭像短短的手臂往兩側斜下張開。頭上戴一頂珊瑚做成的粉紅色小王冠,噴水孔在頭頂。一對半瞇的大眼睛,嘴角往下撇,看起來很威嚴。一支金色的三叉戟背在背上。背面視角,角色背對鏡頭。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

#### 沉鐘守門者(`bellwarden`,守門者(50 層)、沉沒水殿)— 一、人形

**`bellwarden-front.png`**(正面)

```
一尊巨大的古鐘守門者,身體就是一口倒扣的大鐘,鐘身是古銅金色帶一點深棕色的鏽斑。鐘身上長著幾叢粉紅色珊瑚和幾個白色貝殼。鐘的下緣伸出兩條粗短的石腿,兩側各一條石頭手臂,雙手是巨大的石拳。鐘的正面有兩個圓形的窗洞當眼睛,裡面是一對水藍色的圓點(實心色塊)。背後有一圈半圓形的石造拱門框架,像一扇門。正面視角,角色面向鏡頭。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

**`bellwarden-side.png`**(側面)

```
一尊巨大的古鐘守門者,身體就是一口倒扣的大鐘,鐘身是古銅金色帶一點深棕色的鏽斑。鐘身上長著幾叢粉紅色珊瑚和幾個白色貝殼。鐘的下緣伸出兩條粗短的石腿,兩側各一條石頭手臂,雙手是巨大的石拳。鐘的正面有兩個圓形的窗洞當眼睛,裡面是一對水藍色的圓點(實心色塊)。背後有一圈半圓形的石造拱門框架,像一扇門。正側面視角,角色面向畫面左邊。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

**`bellwarden-back.png`**(背面)

```
一尊巨大的古鐘守門者,身體就是一口倒扣的大鐘,鐘身是古銅金色帶一點深棕色的鏽斑。鐘身上長著幾叢粉紅色珊瑚和幾個白色貝殼。鐘的下緣伸出兩條粗短的石腿,兩側各一條石頭手臂,雙手是巨大的石拳。鐘的正面有兩個圓形的窗洞當眼睛,裡面是一對水藍色的圓點(實心色塊)。背後有一圈半圓形的石造拱門框架,像一扇門。背面視角,角色背對鏡頭。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

#### 發條兵(`windup`,小怪、齒輪鐘樓)— 一、人形

**`windup-front.png`**(正面)

```
一個Q版的發條玩具士兵,圓筒形的身體像錫鐵玩具,紅色上衣、白色交叉背帶、深藍色褲子,頭戴一頂高高的黑色毛帽。臉是圓圓的錫灰色,兩頰各一個紅圓點,一對黑豆眼。背後插著一把大大的黃銅發條鑰匙。一把小小的玩具軟木塞槍掛在腰間。正面視角,角色面向鏡頭。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

**`windup-side.png`**(側面)

```
一個Q版的發條玩具士兵,圓筒形的身體像錫鐵玩具,紅色上衣、白色交叉背帶、深藍色褲子,頭戴一頂高高的黑色毛帽。臉是圓圓的錫灰色,兩頰各一個紅圓點,一對黑豆眼。背後插著一把大大的黃銅發條鑰匙。一把小小的玩具軟木塞槍掛在腰間。正側面視角,角色面向畫面左邊。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

**`windup-back.png`**(背面)

```
一個Q版的發條玩具士兵,圓筒形的身體像錫鐵玩具,紅色上衣、白色交叉背帶、深藍色褲子,頭戴一頂高高的黑色毛帽。臉是圓圓的錫灰色,兩頰各一個紅圓點,一對黑豆眼。背後插著一把大大的黃銅發條鑰匙。一把小小的玩具軟木塞槍掛在腰間。背面視角,角色背對鏡頭。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

#### 齒輪砲蛛(`gearspider`,精英、齒輪鐘樓)— 二、四隻腳(腳多的照這段)

**`gearspider-front.png`**(正面)

```
一隻Q版的機械蜘蛛,圓圓的黃銅身體像一只懷錶,身上有一排排鉚釘和小齒輪。背上裝著一座小小的雙管砲塔。六隻細細的銅腳。正面一顆大大的紅色玻璃獨眼(畫成實心紅色圓,不發光)。正面視角,角色面向鏡頭。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

**`gearspider-side.png`**(側面)

```
一隻Q版的機械蜘蛛,圓圓的黃銅身體像一只懷錶,身上有一排排鉚釘和小齒輪。背上裝著一座小小的雙管砲塔。六隻細細的銅腳。正面一顆大大的紅色玻璃獨眼(畫成實心紅色圓,不發光)。正側面視角,角色面向畫面左邊。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

**`gearspider-back.png`**(背面)

```
一隻Q版的機械蜘蛛,圓圓的黃銅身體像一只懷錶,身上有一排排鉚釘和小齒輪。背上裝著一座小小的雙管砲塔。六隻細細的銅腳。正面一顆大大的紅色玻璃獨眼(畫成實心紅色圓,不發光)。背面視角,角色背對鏡頭。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

#### 大鐘匠(`clockmaster`,大 Boss、齒輪鐘樓)— 一、人形

**`clockmaster-front.png`**(正面)

```
一尊Q版的時鐘魔像,身體是一座圓胖的落地老爺鐘,深棕色木頭外殼、黃銅邊框。胸口是一面大大的白色鐘面,只畫刻度短線和兩根黃銅指針,不要任何文字或數字。頭是一顆小小的銅球,上面一對圓圓的眼鏡片眼睛。兩條粗粗的銅管手臂往兩側斜下,雙手是扳手形狀的大爪子。身體下方掛著一個擺錘,兩條短短的木頭腿。一把大大的發條鑰匙背在背上。正面視角,角色面向鏡頭。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

**`clockmaster-side.png`**(側面)

```
一尊Q版的時鐘魔像,身體是一座圓胖的落地老爺鐘,深棕色木頭外殼、黃銅邊框。胸口是一面大大的白色鐘面,只畫刻度短線和兩根黃銅指針,不要任何文字或數字。頭是一顆小小的銅球,上面一對圓圓的眼鏡片眼睛。兩條粗粗的銅管手臂往兩側斜下,雙手是扳手形狀的大爪子。身體下方掛著一個擺錘,兩條短短的木頭腿。一把大大的發條鑰匙背在背上。正側面視角,角色面向畫面左邊。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

**`clockmaster-back.png`**(背面)

```
一尊Q版的時鐘魔像,身體是一座圓胖的落地老爺鐘,深棕色木頭外殼、黃銅邊框。胸口是一面大大的白色鐘面,只畫刻度短線和兩根黃銅指針,不要任何文字或數字。頭是一顆小小的銅球,上面一對圓圓的眼鏡片眼睛。兩條粗粗的銅管手臂往兩側斜下,雙手是扳手形狀的大爪子。身體下方掛著一個擺錘,兩條短短的木頭腿。一把大大的發條鑰匙背在背上。背面視角,角色背對鏡頭。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

#### 萬機守門者(`mechwarden`,守門者(60 層)、齒輪鐘樓)— 一、人形

**`mechwarden-front.png`**(正面)

```
一尊巨大的黃銅機甲守門者,方正的身體由黃銅板和深灰色鐵板拼成,上面有一排一排的鉚釘。胸口嵌著一個大大的齒輪(靜止的)。頭是一個圓頂的銅頭盔,一條橫向的藍色玻璃視窗當眼睛(實心藍色色塊)。兩條粗壯的機械手臂往兩側斜下,雙手是大鉗子。背後有一圈半圓形的拱門框架,框上排著一圈齒輪,像一扇門。正面視角,角色面向鏡頭。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

**`mechwarden-side.png`**(側面)

```
一尊巨大的黃銅機甲守門者,方正的身體由黃銅板和深灰色鐵板拼成,上面有一排一排的鉚釘。胸口嵌著一個大大的齒輪(靜止的)。頭是一個圓頂的銅頭盔,一條橫向的藍色玻璃視窗當眼睛(實心藍色色塊)。兩條粗壯的機械手臂往兩側斜下,雙手是大鉗子。背後有一圈半圓形的拱門框架,框上排著一圈齒輪,像一扇門。正側面視角,角色面向畫面左邊。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

**`mechwarden-back.png`**(背面)

```
一尊巨大的黃銅機甲守門者,方正的身體由黃銅板和深灰色鐵板拼成,上面有一排一排的鉚釘。胸口嵌著一個大大的齒輪(靜止的)。頭是一個圓頂的銅頭盔,一條橫向的藍色玻璃視窗當眼睛(實心藍色色塊)。兩條粗壯的機械手臂往兩側斜下,雙手是大鉗子。背後有一圈半圓形的拱門框架,框上排著一圈齒輪,像一扇門。背面視角,角色背對鏡頭。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

### I. 怪物肖像(去背 1:1)

**`mon-jelly.png`** 泡泡水母 —— 這張用洋紅底

```
a chibi jellyfish monster with a round half-dome jelly bell in solid pale aqua blue, a few white polka dots on the bell, four short thick curled tentacles hanging below, round black eyes and a puckered little mouth with puffed cheeks as if blowing a bubble, chibi game monster bust portrait, cute but a little fierce, single fantasy game icon centered, chunky simple shape readable at small size, thick dark outline, soft cel shading, slight top-left light, no frame, no border, no text, solid flat pure magenta #FF00FF background, no gradient, no shadow on background --niji 8 --ar 1:1
```

**`mon-hermit.png`** 螺殼鐵蟹

```
a chibi hermit crab carrying a big spiral sea snail shell, coral pink shell with cream white stripes and a few tiny barnacles, orange-red body and claws with the right claw much bigger, round eyes on short stalks, stubborn look, chibi game monster bust portrait, cute but a little fierce, single fantasy game icon centered, chunky simple shape readable at small size, thick dark outline, soft cel shading, slight top-left light, no frame, no border, no text, solid flat pure green #00FF00 background, no gradient, no shadow on background --niji 8 --ar 1:1
```

**`mon-whale.png`** 潮汐鯨王

```
a chibi whale king boss, chubby deep blue body with cream white striped belly, standing upright on its tail, short flipper arms, a small pink coral crown on its head, blowhole on top, half-closed big eyes and a stern downturned mouth, a golden trident strapped on its back, chibi game boss bust portrait, cute but fierce, single fantasy game icon centered, chunky simple shape readable at small size, thick dark outline, soft cel shading, slight top-left light, no frame, no border, no text, solid flat pure green #00FF00 background, no gradient, no shadow on background --niji 8 --ar 1:1
```

**`mon-bellwarden.png`** 沉鐘守門者

```
a giant bell golem gatekeeper boss, its body is a huge upside-down antique bronze-gold bell with dark brown rust spots, pink coral clusters and white seashells growing on it, two stubby stone legs, big stone fists, two round window holes as eyes with aqua dots, a half-circle stone archway frame behind it like a gate, chibi game boss bust portrait, cute but fierce, single fantasy game icon centered, chunky simple shape readable at small size, thick dark outline, soft cel shading, slight top-left light, no frame, no border, no text, solid flat pure green #00FF00 background, no gradient, no shadow on background --niji 8 --ar 1:1
```

**`mon-windup.png`** 發條兵

```
a chibi wind-up toy soldier made of tin, cylinder body, red jacket with white cross straps, dark blue trousers, tall black bearskin hat, round tin-grey face with red cheek dots and black bead eyes, a big brass wind-up key in its back, a tiny toy cork gun at the waist, chibi game monster bust portrait, cute but a little fierce, single fantasy game icon centered, chunky simple shape readable at small size, thick dark outline, soft cel shading, slight top-left light, no frame, no border, no text, solid flat pure green #00FF00 background, no gradient, no shadow on background --niji 8 --ar 1:1
```

**`mon-gearspider.png`** 齒輪砲蛛

```
a chibi mechanical spider with a round brass pocket-watch body, rivets and small gears, a tiny twin-barrel turret on its back, six thin copper legs, one big red glass eye drawn as a solid red circle, chibi game monster bust portrait, cute but a little fierce, single fantasy game icon centered, chunky simple shape readable at small size, thick dark outline, soft cel shading, slight top-left light, no frame, no border, no text, solid flat pure green #00FF00 background, no gradient, no shadow on background --niji 8 --ar 1:1
```

**`mon-clockmaster.png`** 大鐘匠

```
a chibi grandfather clock golem boss, chubby dark brown wooden clock body with brass trim, a big white clock face on its chest with only tick marks and two brass hands, no numbers, a small copper ball head with round spectacle-lens eyes, thick copper pipe arms with wrench-shaped claws, a pendulum under the body, short wooden legs, a big wind-up key on its back, chibi game boss bust portrait, cute but fierce, single fantasy game icon centered, chunky simple shape readable at small size, thick dark outline, soft cel shading, slight top-left light, no frame, no border, no text, solid flat pure green #00FF00 background, no gradient, no shadow on background --niji 8 --ar 1:1
```

**`mon-mechwarden.png`** 萬機守門者

```
a giant brass mecha gatekeeper boss, boxy body of brass and dark grey iron plates with rows of rivets, a big gear set in its chest, a domed copper helmet with one horizontal blue glass visor, thick mechanical arms with big pincers, a half-circle archway frame lined with gears behind it like a gate, chibi game boss bust portrait, cute but fierce, single fantasy game icon centered, chunky simple shape readable at small size, thick dark outline, soft cel shading, slight top-left light, no frame, no border, no text, solid flat pure green #00FF00 background, no gradient, no shadow on background --niji 8 --ar 1:1
```

### J. 地城場景(16:9)

**`event-pact.png`** 事件:生命契約石碑

```
an ancient stone tablet carved with a big heart shape in a dim dungeon room, a small red crystal heart floating above it, soft red and gold light, no characters, no people, no animals, cinematic storybook illustration, soft painterly fantasy style for children, mysterious but not scary, no text, no letters --niji 8 --ar 16:9
```

**`event-hourglass.png`** 事件:倒轉沙漏

```
a giant brass hourglass on a gear pedestal in a clockwork tower room, glowing golden sand flowing upward, gears on the walls, no characters, no people, no animals, cinematic storybook illustration, soft painterly fantasy style for children, mysterious but not scary, no text, no letters --niji 8 --ar 16:9
```

**`event-otter.png`** 事件:受傷的小水獺

```
a cute small otter with a bandaged paw sitting on a flat rock in a flooded temple corridor, holding an empty seashell bowl and looking up hopefully, soft aqua light, cinematic storybook illustration, soft painterly fantasy style for children, cute and gentle, no text --niji 8 --ar 16:9
```

**`shop-heart.png`** 商店:紅心商人(用生命換遺物)

```
a cozy dungeon merchant stall with a red canopy, a friendly fox merchant in a red hood standing behind the counter, shelves full of glowing heart-shaped bottles and relics, warm red and gold lanterns, cinematic storybook illustration, soft painterly fantasy style for children, inviting and safe, no text, no letters --niji 8 --ar 16:9
```

**`shop-forge.png`** 商店:鐵匠鋪

```
a small blacksmith forge in a stone dungeon room, a friendly rhino blacksmith in a leather apron and goggles beside an anvil, glowing orange furnace, hammers and tongs on the wall, cinematic storybook illustration, soft painterly fantasy style for children, inviting and safe, no text, no letters --niji 8 --ar 16:9
```

---

## K2. 61~80 層(菇菇毒沼、雷霆天階)

3.29.0 做進遊戲的 61~80 層內容(規劃在 `docs/遊戲設計/秘儀地城-41到100層規劃.md`)。寫法跟上面同一段完全一樣,圖沒交之前遊戲用程式畫的或 emoji。

### G. 地板材質

**`floor-7.png`** 61–70 層(菇菇毒沼)

```
swamp dungeon floor of dark violet mud with flat grey stepping stones and tiny glowing pale lime mushroom dots, seamless tileable texture, straight top-down view, flat even lighting, no shadows, no objects, no perspective, game floor texture --v 6 --tile --ar 1:1
```

**`floor-8.png`** 71–80 層(雷霆天階)

```
sky temple floor of white marble slabs with thin gold lightning-shaped inlays and fine grey-blue cracks, seamless tileable texture, straight top-down view, flat even lighting, no shadows, no objects, no perspective, game floor texture --v 6 --tile --ar 1:1
```

### C. 怪物與 Boss(3D 建模用圖,正面/側面/背面)

守門者背後都有一座拱門框架(跟混沌守門者一樣)。括號裡是 `docs/3D模型/3D建模通用提示詞.md` 用哪一段。

#### 孢子蟾蜍(`sporetoad`,小怪、菇菇毒沼)— 二、四隻腳

**`sporetoad-front.png`**(正面)

```
一隻Q版的胖蟾蜍,圓滾滾的身體是紫色帶淺紫色斑點,肚子是奶油黃色。頭頂長著一朵紅色帶白點的小蘑菇當帽子。一對大大的金色眼睛,嘴巴很寬,表情有點睏。四條短短的腳,後腳比較粗。正面視角,角色面向鏡頭。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

**`sporetoad-side.png`**(側面)

```
一隻Q版的胖蟾蜍,圓滾滾的身體是紫色帶淺紫色斑點,肚子是奶油黃色。頭頂長著一朵紅色帶白點的小蘑菇當帽子。一對大大的金色眼睛,嘴巴很寬,表情有點睏。四條短短的腳,後腳比較粗。正側面視角,角色面向畫面左邊。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

**`sporetoad-back.png`**(背面)

```
一隻Q版的胖蟾蜍,圓滾滾的身體是紫色帶淺紫色斑點,肚子是奶油黃色。頭頂長著一朵紅色帶白點的小蘑菇當帽子。一對大大的金色眼睛,嘴巴很寬,表情有點睏。四條短短的腳,後腳比較粗。背面視角,角色背對鏡頭。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

#### 紫藤食人花(`chomper`,精英、菇菇毒沼)— 五、沒有四肢

**`chomper-front.png`**(正面)

```
一株Q版的食人花怪,頭是一朵大大的紫紅色花,花瓣邊緣是淺粉色,花心是一張圓圓的嘴,嘴裡有一排白色的小圓牙(不要尖牙)。莖是深紫色的粗藤,兩片紫色的葉子像手臂往兩側張開。底部是一團紫褐色的根,像短短的腳。全身沒有綠色。正面視角,角色面向鏡頭。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

**`chomper-side.png`**(側面)

```
一株Q版的食人花怪,頭是一朵大大的紫紅色花,花瓣邊緣是淺粉色,花心是一張圓圓的嘴,嘴裡有一排白色的小圓牙(不要尖牙)。莖是深紫色的粗藤,兩片紫色的葉子像手臂往兩側張開。底部是一團紫褐色的根,像短短的腳。全身沒有綠色。正側面視角,角色面向畫面左邊。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

**`chomper-back.png`**(背面)

```
一株Q版的食人花怪,頭是一朵大大的紫紅色花,花瓣邊緣是淺粉色,花心是一張圓圓的嘴,嘴裡有一排白色的小圓牙(不要尖牙)。莖是深紫色的粗藤,兩片紫色的葉子像手臂往兩側張開。底部是一團紫褐色的根,像短短的腳。全身沒有綠色。背面視角,角色背對鏡頭。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

#### 菌菇女王(`mushqueen`,大 Boss、菇菇毒沼)— 一、人形

**`mushqueen-front.png`**(正面)

```
一位Q版的蘑菇女王,頭頂是一頂超大的紅色蘑菇傘,傘上有白色圓點,傘緣捲捲的往下垂像頭髮。臉是奶油色的圓臉,一對細長的紫色眼睛,微笑但有點驕傲。身體是像蓬蓬裙一樣的淺紫色菇柄,裙擺有一圈白色的菌褶花邊。兩條細細的手臂往兩側斜下,手上沒有拿東西。一支頂端是小蘑菇的權杖背在背上。正面視角,角色面向鏡頭。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

**`mushqueen-side.png`**(側面)

```
一位Q版的蘑菇女王,頭頂是一頂超大的紅色蘑菇傘,傘上有白色圓點,傘緣捲捲的往下垂像頭髮。臉是奶油色的圓臉,一對細長的紫色眼睛,微笑但有點驕傲。身體是像蓬蓬裙一樣的淺紫色菇柄,裙擺有一圈白色的菌褶花邊。兩條細細的手臂往兩側斜下,手上沒有拿東西。一支頂端是小蘑菇的權杖背在背上。正側面視角,角色面向畫面左邊。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

**`mushqueen-back.png`**(背面)

```
一位Q版的蘑菇女王,頭頂是一頂超大的紅色蘑菇傘,傘上有白色圓點,傘緣捲捲的往下垂像頭髮。臉是奶油色的圓臉,一對細長的紫色眼睛,微笑但有點驕傲。身體是像蓬蓬裙一樣的淺紫色菇柄,裙擺有一圈白色的菌褶花邊。兩條細細的手臂往兩側斜下,手上沒有拿東西。一支頂端是小蘑菇的權杖背在背上。背面視角,角色背對鏡頭。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

#### 孢林守門者(`sporewarden`,守門者(70 層)、菇菇毒沼)— 一、人形

**`sporewarden-front.png`**(正面)

```
一尊古老的石頭守門者巨人,身體是深灰色的大石塊,石縫裡長滿一叢一叢紫色和橘色的大蘑菇。頭是一塊圓頂的石頭,頂上長著一朵特別大的紫色蘑菇像帽子。眼睛是兩道橫向的橘色刻痕。雙手是巨大的石拳,手背上也長著小蘑菇。背後有一圈半圓形的石造拱門框架,拱門上爬滿紫色藤蔓和蘑菇,像一扇門。正面視角,角色面向鏡頭。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

**`sporewarden-side.png`**(側面)

```
一尊古老的石頭守門者巨人,身體是深灰色的大石塊,石縫裡長滿一叢一叢紫色和橘色的大蘑菇。頭是一塊圓頂的石頭,頂上長著一朵特別大的紫色蘑菇像帽子。眼睛是兩道橫向的橘色刻痕。雙手是巨大的石拳,手背上也長著小蘑菇。背後有一圈半圓形的石造拱門框架,拱門上爬滿紫色藤蔓和蘑菇,像一扇門。正側面視角,角色面向畫面左邊。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

**`sporewarden-back.png`**(背面)

```
一尊古老的石頭守門者巨人,身體是深灰色的大石塊,石縫裡長滿一叢一叢紫色和橘色的大蘑菇。頭是一塊圓頂的石頭,頂上長著一朵特別大的紫色蘑菇像帽子。眼睛是兩道橫向的橘色刻痕。雙手是巨大的石拳,手背上也長著小蘑菇。背後有一圈半圓形的石造拱門框架,拱門上爬滿紫色藤蔓和蘑菇,像一扇門。背面視角,角色背對鏡頭。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

#### 雷雲寶寶(`thundercloud`,小怪、雷霆天階)— 五、沒有四肢

**`thundercloud-front.png`**(正面)

```
一朵Q版的小雷雲怪,身體是一團圓圓蓬蓬的灰白色雲朵(實心、不透明),底部顏色比較深灰。一對生氣的黃色三角眼睛和一張鼓起來的嘴。雲的兩側伸出兩隻短短的雲朵小手。頭頂翹起一根黃色的閃電形狀呆毛(扁平的實心色塊,不發光)。沒有腳。正面視角,角色面向鏡頭。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

**`thundercloud-side.png`**(側面)

```
一朵Q版的小雷雲怪,身體是一團圓圓蓬蓬的灰白色雲朵(實心、不透明),底部顏色比較深灰。一對生氣的黃色三角眼睛和一張鼓起來的嘴。雲的兩側伸出兩隻短短的雲朵小手。頭頂翹起一根黃色的閃電形狀呆毛(扁平的實心色塊,不發光)。沒有腳。正側面視角,角色面向畫面左邊。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

**`thundercloud-back.png`**(背面)

```
一朵Q版的小雷雲怪,身體是一團圓圓蓬蓬的灰白色雲朵(實心、不透明),底部顏色比較深灰。一對生氣的黃色三角眼睛和一張鼓起來的嘴。雲的兩側伸出兩隻短短的雲朵小手。頭頂翹起一根黃色的閃電形狀呆毛(扁平的實心色塊,不發光)。沒有腳。背面視角,角色背對鏡頭。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

#### 疾風隼(`galefalcon`,精英、雷霆天階)— 三、有翅膀

**`galefalcon-front.png`**(正面)

```
一隻Q版的獵隼,身體是灰藍色的羽毛,胸口是白色帶灰色細紋,翅膀尖端是深灰色。頭上戴著一頂小小的金色頭盔,一對銳利的金色眼睛。黃色的鉤嘴和腳爪。翅膀往兩側展開,展開的寬度至少和身高一樣。正面視角,角色面向鏡頭。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

**`galefalcon-side.png`**(側面)

```
一隻Q版的獵隼,身體是灰藍色的羽毛,胸口是白色帶灰色細紋,翅膀尖端是深灰色。頭上戴著一頂小小的金色頭盔,一對銳利的金色眼睛。黃色的鉤嘴和腳爪。翅膀往兩側展開,展開的寬度至少和身高一樣。正側面視角,角色面向畫面左邊。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

**`galefalcon-back.png`**(背面)

```
一隻Q版的獵隼,身體是灰藍色的羽毛,胸口是白色帶灰色細紋,翅膀尖端是深灰色。頭上戴著一頂小小的金色頭盔,一對銳利的金色眼睛。黃色的鉤嘴和腳爪。翅膀往兩側展開,展開的寬度至少和身高一樣。背面視角,角色背對鏡頭。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

#### 雷鼓獸(`drumbeast`,大 Boss、雷霆天階)— 二、四隻腳

**`drumbeast-front.png`**(正面)

```
一隻Q版的雷鼓神獸,體型圓胖,全身是蓬鬆的白色長毛,毛尖帶一點淡藍色。臉像獅子和小狗的混合,一對大大的金色眼睛、粗粗的眉毛,咧嘴笑露出兩顆小虎牙。頭頂有兩隻短短的金色角。背後背著一圈像光環一樣排列的六面紅色小太鼓,用金色的圓環連在一起,緊貼著背。四條粗短的腿著地站著。正面視角,角色面向鏡頭。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

**`drumbeast-side.png`**(側面)

```
一隻Q版的雷鼓神獸,體型圓胖,全身是蓬鬆的白色長毛,毛尖帶一點淡藍色。臉像獅子和小狗的混合,一對大大的金色眼睛、粗粗的眉毛,咧嘴笑露出兩顆小虎牙。頭頂有兩隻短短的金色角。背後背著一圈像光環一樣排列的六面紅色小太鼓,用金色的圓環連在一起,緊貼著背。四條粗短的腿著地站著。正側面視角,角色面向畫面左邊。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

**`drumbeast-back.png`**(背面)

```
一隻Q版的雷鼓神獸,體型圓胖,全身是蓬鬆的白色長毛,毛尖帶一點淡藍色。臉像獅子和小狗的混合,一對大大的金色眼睛、粗粗的眉毛,咧嘴笑露出兩顆小虎牙。頭頂有兩隻短短的金色角。背後背著一圈像光環一樣排列的六面紅色小太鼓,用金色的圓環連在一起,緊貼著背。四條粗短的腿著地站著。背面視角,角色背對鏡頭。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

#### 天穹守門者(`skywarden`,守門者(80 層)、雷霆天階)— 一、人形

**`skywarden-front.png`**(正面)

```
一尊巨大的白色大理石守門者石像,身體由光滑的白色石塊組成,石塊之間有金色的鑲邊。背上收著一對石頭翅膀,緊貼在背上。頭是一個圓頂的白石頭盔,臉部是一片平滑的石面,一條橫向的金色刻痕當眼睛。雙手是巨大的石拳,手腕套著金色的環。背後有一圈半圓形的白石拱門框架,拱頂有一個扁平的金色閃電紋章,像一扇門。正面視角,角色面向鏡頭。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

**`skywarden-side.png`**(側面)

```
一尊巨大的白色大理石守門者石像,身體由光滑的白色石塊組成,石塊之間有金色的鑲邊。背上收著一對石頭翅膀,緊貼在背上。頭是一個圓頂的白石頭盔,臉部是一片平滑的石面,一條橫向的金色刻痕當眼睛。雙手是巨大的石拳,手腕套著金色的環。背後有一圈半圓形的白石拱門框架,拱頂有一個扁平的金色閃電紋章,像一扇門。正側面視角,角色面向畫面左邊。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

**`skywarden-back.png`**(背面)

```
一尊巨大的白色大理石守門者石像,身體由光滑的白色石塊組成,石塊之間有金色的鑲邊。背上收著一對石頭翅膀,緊貼在背上。頭是一個圓頂的白石頭盔,臉部是一片平滑的石面,一條橫向的金色刻痕當眼睛。雙手是巨大的石拳,手腕套著金色的環。背後有一圈半圓形的白石拱門框架,拱頂有一個扁平的金色閃電紋章,像一扇門。背面視角,角色背對鏡頭。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

### I. 怪物肖像(去背 1:1)

**`mon-sporetoad.png`** 孢子蟾蜍

```
a chibi chubby toad, round purple body with light purple spots, cream yellow belly, a small red mushroom with white dots growing on its head like a hat, big golden eyes, wide mouth, sleepy look, chibi game monster bust portrait, cute but a little fierce, single fantasy game icon centered, chunky simple shape readable at small size, thick dark outline, soft cel shading, slight top-left light, no frame, no border, no text, solid flat pure green #00FF00 background, no gradient, no shadow on background --niji 8 --ar 1:1
```

**`mon-chomper.png`** 紫藤食人花

```
a chibi man-eating flower monster, a big magenta-purple flower head with light pink petal edges, a round mouth in the center with small round white teeth, thick dark purple vine stem, two purple leaves like arms, purple-brown roots as stubby feet, no green anywhere, chibi game monster bust portrait, cute but a little fierce, single fantasy game icon centered, chunky simple shape readable at small size, thick dark outline, soft cel shading, slight top-left light, no frame, no border, no text, solid flat pure green #00FF00 background, no gradient, no shadow on background --niji 8 --ar 1:1
```

**`mon-mushqueen.png`** 菌菇女王

```
a chibi mushroom queen boss, a huge red mushroom cap with white dots as her hair and crown, cap rim curling down, round cream face with narrow purple eyes and a proud smile, light purple stalk body shaped like a puffy skirt with white gill frills, thin arms, a mushroom-topped scepter on her back, chibi game boss bust portrait, cute but fierce, single fantasy game icon centered, chunky simple shape readable at small size, thick dark outline, soft cel shading, slight top-left light, no frame, no border, no text, solid flat pure green #00FF00 background, no gradient, no shadow on background --niji 8 --ar 1:1
```

**`mon-sporewarden.png`** 孢林守門者

```
an ancient stone golem gatekeeper boss of dark grey boulders, clusters of big purple and orange mushrooms growing between the stones, a domed stone head topped with a huge purple mushroom like a hat, two horizontal orange carved eyes, big stone fists with tiny mushrooms, a half-circle stone archway frame covered in purple vines and mushrooms behind it like a gate, chibi game boss bust portrait, cute but fierce, single fantasy game icon centered, chunky simple shape readable at small size, thick dark outline, soft cel shading, slight top-left light, no frame, no border, no text, solid flat pure green #00FF00 background, no gradient, no shadow on background --niji 8 --ar 1:1
```

**`mon-thundercloud.png`** 雷雲寶寶

```
a chibi little thundercloud monster, a round fluffy solid grey-white cloud body with a darker grey bottom, angry yellow triangle eyes and puffed cheeks, two tiny cloud hands, one yellow lightning-bolt shaped hair tuft on top drawn as a flat solid shape, chibi game monster bust portrait, cute but a little fierce, single fantasy game icon centered, chunky simple shape readable at small size, thick dark outline, soft cel shading, slight top-left light, no frame, no border, no text, solid flat pure green #00FF00 background, no gradient, no shadow on background --niji 8 --ar 1:1
```

**`mon-galefalcon.png`** 疾風隼

```
a chibi falcon with grey-blue feathers, white chest with thin grey stripes, dark grey wing tips, a small golden helmet, sharp golden eyes, yellow hooked beak and talons, wings spread wide, chibi game monster bust portrait, cute but a little fierce, single fantasy game icon centered, chunky simple shape readable at small size, thick dark outline, soft cel shading, slight top-left light, no frame, no border, no text, solid flat pure green #00FF00 background, no gradient, no shadow on background --niji 8 --ar 1:1
```

**`mon-drumbeast.png`** 雷鼓獸

```
a chibi thunder drum beast boss, chubby body of fluffy white fur with pale blue tips, a face like a mix of lion and puppy, big golden eyes, thick brows, a wide grin with two tiny fangs, two short golden horns, a ring of six small red drums joined by a golden hoop worn on its back, four stubby legs, chibi game boss bust portrait, cute but fierce, single fantasy game icon centered, chunky simple shape readable at small size, thick dark outline, soft cel shading, slight top-left light, no frame, no border, no text, solid flat pure green #00FF00 background, no gradient, no shadow on background --niji 8 --ar 1:1
```

**`mon-skywarden.png`** 天穹守門者

```
a giant white marble statue gatekeeper boss, smooth white stone blocks with gold trim, a pair of folded stone wings on its back, a domed white stone helmet with one horizontal gold carved eye line, big stone fists with gold wrist rings, a half-circle white stone archway frame with a flat gold lightning emblem behind it like a gate, chibi game boss bust portrait, cute but fierce, single fantasy game icon centered, chunky simple shape readable at small size, thick dark outline, soft cel shading, slight top-left light, no frame, no border, no text, solid flat pure green #00FF00 background, no gradient, no shadow on background --niji 8 --ar 1:1
```

### J. 地城場景(16:9)

**`event-picnic.png`** 事件:菇菇野餐

```
a picnic cloth spread on a mossless stone in a purple mushroom swamp, three different mushrooms on a plate (one red, one blue, one spotted orange), glowing spores floating, no characters, no people, no animals, cinematic storybook illustration, soft painterly fantasy style for children, mysterious but not scary, no text, no letters --niji 8 --ar 16:9
```

**`event-storm.png`** 事件:雷雲祭壇

```
a white marble altar on a floating sky platform under a small dark storm cloud, a single gentle lightning bolt touching the altar, gold trim, no characters, no people, no animals, cinematic storybook illustration, soft painterly fantasy style for children, mysterious but not scary, no text, no letters --niji 8 --ar 16:9
```

**`shop-trade.png`** 商店:以物易物

```
a wooden barter stall in a dungeon room with a big brass balance scale on the counter, a friendly raccoon merchant with round glasses holding a relic in each hand, piles of curious trinkets, warm lantern light, cinematic storybook illustration, soft painterly fantasy style for children, inviting and safe, no text, no letters --niji 8 --ar 16:9
```

**`shop-bless.png`** 商店:祝福攤

```
a gentle blessing stall with white and blue cloth in a dungeon room, a kind old tortoise in a soft blue robe behind small glowing potion bowls of different colors, floating sparkles, cinematic storybook illustration, soft painterly fantasy style for children, inviting and safe, no text, no letters --niji 8 --ar 16:9
```

---

## K3. 81~100 層(星界書庫、起源聖殿)

3.30.0 做進遊戲的 81~100 層內容(試煉之門 41 層起每一區都有)(規劃在 `docs/遊戲設計/秘儀地城-41到100層規劃.md`)。寫法跟上面同一段完全一樣,圖沒交之前遊戲用程式畫的或 emoji。

### G. 地板材質

**`floor-9.png`** 81–90 層(星界書庫)

```
ancient library floor of deep navy blue wooden parquet with thin gold inlaid constellation lines and stars, seamless tileable texture, straight top-down view, flat even lighting, no shadows, no objects, no perspective, game floor texture --v 6 --tile --ar 1:1
```

**`floor-10.png`** 91–100 層(起源聖殿)

```
sacred crystal temple floor of pearl white marble tiles with thin soft rainbow light lines in the grout, seamless tileable texture, straight top-down view, flat even lighting, no shadows, no objects, no perspective, game floor texture --v 6 --tile --ar 1:1
```

### C. 怪物與 Boss(3D 建模用圖,正面/側面/背面)

守門者背後都有一座拱門框架(跟混沌守門者一樣)。括號裡是 `docs/3D模型/3D建模通用提示詞.md` 用哪一段。

#### 飛書怪(`bookmon`,小怪、星界書庫)— 五、沒有四肢

**`bookmon-front.png`**(正面)

```
一本Q版的飛書怪,一本打開的厚書,封面是深藍色皮革帶金色角飾,書頁是米黃色。書翻開的地方像一張嘴,上下各有一排白色的方形小牙(書頁形狀,不要尖牙)。封面上方有一對圓圓的大眼睛。書的兩側伸出兩片像翅膀的書頁(扁平的紙張形狀)。沒有手腳。正面視角,角色面向鏡頭。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

**`bookmon-side.png`**(側面)

```
一本Q版的飛書怪,一本打開的厚書,封面是深藍色皮革帶金色角飾,書頁是米黃色。書翻開的地方像一張嘴,上下各有一排白色的方形小牙(書頁形狀,不要尖牙)。封面上方有一對圓圓的大眼睛。書的兩側伸出兩片像翅膀的書頁(扁平的紙張形狀)。沒有手腳。正側面視角,角色面向畫面左邊。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

**`bookmon-back.png`**(背面)

```
一本Q版的飛書怪,一本打開的厚書,封面是深藍色皮革帶金色角飾,書頁是米黃色。書翻開的地方像一張嘴,上下各有一排白色的方形小牙(書頁形狀,不要尖牙)。封面上方有一對圓圓的大眼睛。書的兩側伸出兩片像翅膀的書頁(扁平的紙張形狀)。沒有手腳。背面視角,角色背對鏡頭。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

#### 墨水羽筆偶(`inkquill`,精英、星界書庫)— 一、人形

**`inkquill-front.png`**(正面)

```
一個Q版的墨水瓶魔偶,身體是一個圓胖的深藍色玻璃墨水瓶(畫成不透明的深藍色),瓶口的軟木塞上插著一支大大的白色羽毛筆,羽毛尾端是金色。瓶身上有一張可愛的臉:一對白色圓眼睛和一張小嘴。兩條細細的黑色墨水手臂(實心),兩隻短短的金色小腳。正面視角,角色面向鏡頭。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

**`inkquill-side.png`**(側面)

```
一個Q版的墨水瓶魔偶,身體是一個圓胖的深藍色玻璃墨水瓶(畫成不透明的深藍色),瓶口的軟木塞上插著一支大大的白色羽毛筆,羽毛尾端是金色。瓶身上有一張可愛的臉:一對白色圓眼睛和一張小嘴。兩條細細的黑色墨水手臂(實心),兩隻短短的金色小腳。正側面視角,角色面向畫面左邊。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

**`inkquill-back.png`**(背面)

```
一個Q版的墨水瓶魔偶,身體是一個圓胖的深藍色玻璃墨水瓶(畫成不透明的深藍色),瓶口的軟木塞上插著一支大大的白色羽毛筆,羽毛尾端是金色。瓶身上有一張可愛的臉:一對白色圓眼睛和一張小嘴。兩條細細的黑色墨水手臂(實心),兩隻短短的金色小腳。背面視角,角色背對鏡頭。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

#### 星辰鴞賢者(`owlsage`,大 Boss、星界書庫)— 三、有翅膀

**`owlsage-front.png`**(正面)

```
一隻Q版的貓頭鷹賢者,圓滾滾的身體是深靛藍色的羽毛,肚子是米白色帶細細的花紋。披著一件深藍色的長袍,袍子上用金線繡著星星和星座連線的圖案(扁平的刺繡)。頭上一對豎起的耳羽,臉是一圈淺灰色的圓盤,一對大大的金色眼睛,戴著一副圓圓的小眼鏡。一本厚厚的大書和一根捲軸背在背上。翅膀收在身體兩側,站姿。正面視角,角色面向鏡頭。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

**`owlsage-side.png`**(側面)

```
一隻Q版的貓頭鷹賢者,圓滾滾的身體是深靛藍色的羽毛,肚子是米白色帶細細的花紋。披著一件深藍色的長袍,袍子上用金線繡著星星和星座連線的圖案(扁平的刺繡)。頭上一對豎起的耳羽,臉是一圈淺灰色的圓盤,一對大大的金色眼睛,戴著一副圓圓的小眼鏡。一本厚厚的大書和一根捲軸背在背上。翅膀收在身體兩側,站姿。正側面視角,角色面向畫面左邊。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

**`owlsage-back.png`**(背面)

```
一隻Q版的貓頭鷹賢者,圓滾滾的身體是深靛藍色的羽毛,肚子是米白色帶細細的花紋。披著一件深藍色的長袍,袍子上用金線繡著星星和星座連線的圖案(扁平的刺繡)。頭上一對豎起的耳羽,臉是一圈淺灰色的圓盤,一對大大的金色眼睛,戴著一副圓圓的小眼鏡。一本厚厚的大書和一根捲軸背在背上。翅膀收在身體兩側,站姿。背面視角,角色背對鏡頭。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

#### 星門守門者(`starwarden`,守門者(90 層)、星界書庫)— 一、人形

**`starwarden-front.png`**(正面)

```
一尊巨大的天球儀守門者,身體是一顆深藍色的大石球,上面刻著扁平的金色星座線。石球外面套著兩圈交叉的金色圓環,圓環緊貼著石球表面。石球下方是兩條粗短的石腿,兩側各一條石臂,雙手是巨大的石拳。球的正面有兩個圓形的金色窗洞當眼睛。背後有一圈半圓形的石造拱門框架,框上嵌著一圈小小的金色星星,像一扇門。正面視角,角色面向鏡頭。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

**`starwarden-side.png`**(側面)

```
一尊巨大的天球儀守門者,身體是一顆深藍色的大石球,上面刻著扁平的金色星座線。石球外面套著兩圈交叉的金色圓環,圓環緊貼著石球表面。石球下方是兩條粗短的石腿,兩側各一條石臂,雙手是巨大的石拳。球的正面有兩個圓形的金色窗洞當眼睛。背後有一圈半圓形的石造拱門框架,框上嵌著一圈小小的金色星星,像一扇門。正側面視角,角色面向畫面左邊。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

**`starwarden-back.png`**(背面)

```
一尊巨大的天球儀守門者,身體是一顆深藍色的大石球,上面刻著扁平的金色星座線。石球外面套著兩圈交叉的金色圓環,圓環緊貼著石球表面。石球下方是兩條粗短的石腿,兩側各一條石臂,雙手是巨大的石拳。球的正面有兩個圓形的金色窗洞當眼睛。背後有一圈半圓形的石造拱門框架,框上嵌著一圈小小的金色星星,像一扇門。背面視角,角色背對鏡頭。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

#### 稜鏡精靈(`prismling`,小怪、起源聖殿)— 五、沒有四肢

**`prismling-front.png`**(正面)

```
一隻Q版的水晶精靈,身體是一顆上下尖、中間寬的八面體水晶,畫成不透明的淺白色,每一面帶一點淡淡的不同顏色(淺粉、淺藍、淺黃)。水晶中間有一張小小的臉:一對黑色圓眼睛和一張小嘴。兩顆小水晶碎塊當手,緊貼在身體兩側。沒有腳。正面視角,角色面向鏡頭。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

**`prismling-side.png`**(側面)

```
一隻Q版的水晶精靈,身體是一顆上下尖、中間寬的八面體水晶,畫成不透明的淺白色,每一面帶一點淡淡的不同顏色(淺粉、淺藍、淺黃)。水晶中間有一張小小的臉:一對黑色圓眼睛和一張小嘴。兩顆小水晶碎塊當手,緊貼在身體兩側。沒有腳。正側面視角,角色面向畫面左邊。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

**`prismling-back.png`**(背面)

```
一隻Q版的水晶精靈,身體是一顆上下尖、中間寬的八面體水晶,畫成不透明的淺白色,每一面帶一點淡淡的不同顏色(淺粉、淺藍、淺黃)。水晶中間有一張小小的臉:一對黑色圓眼睛和一張小嘴。兩顆小水晶碎塊當手,緊貼在身體兩側。沒有腳。背面視角,角色背對鏡頭。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

#### 光影雙子(`twins`,精英(兩隻一組)、起源聖殿)— 一、人形

**`twins-front.png`**(正面)

```
一個Q版的光之小精靈,三頭身,圓圓的大頭,白色短髮,頭上一個扁平的金色太陽形髮飾。穿著一件白色帶金邊的短斗篷,金色的眼睛,表情開朗。直立站姿,雙手往兩側斜下張開,手上沒有拿東西。正面視角,角色面向鏡頭。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

**`twins-side.png`**(側面)

```
一個Q版的光之小精靈,三頭身,圓圓的大頭,白色短髮,頭上一個扁平的金色太陽形髮飾。穿著一件白色帶金邊的短斗篷,金色的眼睛,表情開朗。直立站姿,雙手往兩側斜下張開,手上沒有拿東西。正側面視角,角色面向畫面左邊。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

**`twins-back.png`**(背面)

```
一個Q版的光之小精靈,三頭身,圓圓的大頭,白色短髮,頭上一個扁平的金色太陽形髮飾。穿著一件白色帶金邊的短斗篷,金色的眼睛,表情開朗。直立站姿,雙手往兩側斜下張開,手上沒有拿東西。背面視角,角色背對鏡頭。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

#### 曙光稜龍(`prismdragon`,大 Boss、起源聖殿)— 二、四隻腳(翅膀照第三段補兩行)

**`prismdragon-front.png`**(正面)

```
一隻Q版的水晶小龍,四隻腳站著,圓胖的身體是珍珠白色,背上沿著脊椎長著一排稜柱形的水晶,顏色是淺粉、淺藍、淺黃、淺紫輪流(扁平的實心色塊)。一對小小的白色翅膀收在背上。頭圓圓的,一對大大的天藍色眼睛,頭上兩隻短短的水晶角。尾巴末端是一顆菱形水晶。表情驕傲。正面視角,角色面向鏡頭。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

**`prismdragon-side.png`**(側面)

```
一隻Q版的水晶小龍,四隻腳站著,圓胖的身體是珍珠白色,背上沿著脊椎長著一排稜柱形的水晶,顏色是淺粉、淺藍、淺黃、淺紫輪流(扁平的實心色塊)。一對小小的白色翅膀收在背上。頭圓圓的,一對大大的天藍色眼睛,頭上兩隻短短的水晶角。尾巴末端是一顆菱形水晶。表情驕傲。正側面視角,角色面向畫面左邊。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

**`prismdragon-back.png`**(背面)

```
一隻Q版的水晶小龍,四隻腳站著,圓胖的身體是珍珠白色,背上沿著脊椎長著一排稜柱形的水晶,顏色是淺粉、淺藍、淺黃、淺紫輪流(扁平的實心色塊)。一對小小的白色翅膀收在背上。頭圓圓的,一對大大的天藍色眼睛,頭上兩隻短短的水晶角。尾巴末端是一顆菱形水晶。表情驕傲。背面視角,角色背對鏡頭。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

#### 混沌守門者·真身(`chaostrue`,最終守門者(100 層)、起源聖殿)— 一、人形

**`chaostrue-front.png`**(正面)

```
一尊巨大的石像守門者真身,身體由黑紫色和白色兩種方塊石頭交錯組成,石塊之間有扁平的彩色細線(不發光)。胸口鑲著一顆大大的菱形水晶,一半紫色、一半白色。頭是方正的石頭,頭頂戴著一頂由六塊小石碑組成的王冠,六塊各刻一個簡單的圖案(圓、三角、方、星、月、波浪)。雙手是巨大的石拳。背後有一座完整的圓形石造拱門,拱門上嵌著六顆不同顏色的寶石(紅、橙、黃、藍、紫、白),像一扇門。正面視角,角色面向鏡頭。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

**`chaostrue-side.png`**(側面)

```
一尊巨大的石像守門者真身,身體由黑紫色和白色兩種方塊石頭交錯組成,石塊之間有扁平的彩色細線(不發光)。胸口鑲著一顆大大的菱形水晶,一半紫色、一半白色。頭是方正的石頭,頭頂戴著一頂由六塊小石碑組成的王冠,六塊各刻一個簡單的圖案(圓、三角、方、星、月、波浪)。雙手是巨大的石拳。背後有一座完整的圓形石造拱門,拱門上嵌著六顆不同顏色的寶石(紅、橙、黃、藍、紫、白),像一扇門。正側面視角,角色面向畫面左邊。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

**`chaostrue-back.png`**(背面)

```
一尊巨大的石像守門者真身,身體由黑紫色和白色兩種方塊石頭交錯組成,石塊之間有扁平的彩色細線(不發光)。胸口鑲著一顆大大的菱形水晶,一半紫色、一半白色。頭是方正的石頭,頭頂戴著一頂由六塊小石碑組成的王冠,六塊各刻一個簡單的圖案(圓、三角、方、星、月、波浪)。雙手是巨大的石拳。背後有一座完整的圓形石造拱門,拱門上嵌著六顆不同顏色的寶石(紅、橙、黃、藍、紫、白),像一扇門。背面視角,角色背對鏡頭。畫法:乾淨的賽璐璐上色,色塊分明,沒有筆觸質感。Q版遊戲怪物,可愛但帶一點兇。 打光是平均的棚拍光,沒有方向性陰影,沒有輪廓光。沒有發光、煙霧、粒子或任何特效。 純白色背景。全身入鏡,頭頂和腳底都不要碰到畫面邊緣。
```

### I. 怪物肖像(去背 1:1)

**`mon-bookmon.png`** 飛書怪

```
a chibi flying book monster, a thick open book with a dark blue leather cover and gold corner pieces, cream pages, the open pages form a mouth with square white page-shaped teeth, big round eyes on the cover, two paper pages sticking out like wings, chibi game monster bust portrait, cute but a little fierce, single fantasy game icon centered, chunky simple shape readable at small size, thick dark outline, soft cel shading, slight top-left light, no frame, no border, no text, solid flat pure green #00FF00 background, no gradient, no shadow on background --niji 8 --ar 1:1
```

**`mon-inkquill.png`** 墨水羽筆偶

```
a chibi ink bottle golem, a chubby opaque dark blue glass ink bottle body, a big white quill pen with a gold tip stuck in the cork on top, a cute face with white round eyes and a small mouth on the bottle, thin solid black ink arms, short golden feet, chibi game monster bust portrait, cute but a little fierce, single fantasy game icon centered, chunky simple shape readable at small size, thick dark outline, soft cel shading, slight top-left light, no frame, no border, no text, solid flat pure green #00FF00 background, no gradient, no shadow on background --niji 8 --ar 1:1
```

**`mon-owlsage.png`** 星辰鴞賢者

```
a chibi owl sage boss, round body of deep indigo feathers with a cream patterned belly, a dark blue robe embroidered with gold stars and constellation lines, upright ear tufts, a light grey facial disc, big golden eyes behind small round glasses, a thick big book and a scroll strapped on its back, chibi game boss bust portrait, cute but fierce, single fantasy game icon centered, chunky simple shape readable at small size, thick dark outline, soft cel shading, slight top-left light, no frame, no border, no text, solid flat pure green #00FF00 background, no gradient, no shadow on background --niji 8 --ar 1:1
```

**`mon-starwarden.png`** 星門守門者

```
a giant armillary sphere gatekeeper boss, a big deep blue stone ball body carved with flat gold constellation lines, two crossing golden rings hugging the ball, stubby stone legs, stone arms with big fists, two round golden window eyes, a half-circle stone archway frame set with small gold stars behind it like a gate, chibi game boss bust portrait, cute but fierce, single fantasy game icon centered, chunky simple shape readable at small size, thick dark outline, soft cel shading, slight top-left light, no frame, no border, no text, solid flat pure green #00FF00 background, no gradient, no shadow on background --niji 8 --ar 1:1
```

**`mon-prismling.png`** 稜鏡精靈

```
a chibi crystal sprite, an octahedron crystal body in opaque pale white with soft pastel pink, blue and yellow facets, a tiny face in the middle with round black eyes and a small mouth, two small crystal chunks as hands close to the body, chibi game monster bust portrait, cute but a little fierce, single fantasy game icon centered, chunky simple shape readable at small size, thick dark outline, soft cel shading, slight top-left light, no frame, no border, no text, solid flat pure green #00FF00 background, no gradient, no shadow on background --niji 8 --ar 1:1
```

**`mon-twins.png`** 光影雙子

```
a chibi light sprite child, big round head with short white hair, a flat golden sun-shaped hair ornament, a short white cloak with gold trim, golden eyes, cheerful look, chibi game monster bust portrait, cute but a little fierce, single fantasy game icon centered, chunky simple shape readable at small size, thick dark outline, soft cel shading, slight top-left light, no frame, no border, no text, solid flat pure green #00FF00 background, no gradient, no shadow on background --niji 8 --ar 1:1
```

**`mon-prismdragon.png`** 曙光稜龍

```
a chibi crystal dragon boss standing on four legs, chubby pearl white body, a row of prism crystals along its spine in alternating pastel pink, blue, yellow and lilac, small folded white wings, round head with big sky blue eyes and two short crystal horns, a diamond-shaped crystal at the tail tip, proud look, chibi game boss bust portrait, cute but fierce, single fantasy game icon centered, chunky simple shape readable at small size, thick dark outline, soft cel shading, slight top-left light, no frame, no border, no text, solid flat pure green #00FF00 background, no gradient, no shadow on background --niji 8 --ar 1:1
```

**`mon-chaostrue.png`** 混沌守門者·真身

```
the true form of an ancient stone golem final boss, made of alternating black-purple and white square stone blocks with thin flat rainbow lines between them, a big diamond crystal in the chest half purple half white, square stone head wearing a crown of six small stone tablets carved with simple shapes, huge stone fists, a full round stone archway behind it set with six gems in red, orange, yellow, blue, purple and white like a grand gate, chibi game boss bust portrait, cute but fierce, single fantasy game icon centered, chunky simple shape readable at small size, thick dark outline, soft cel shading, slight top-left light, no frame, no border, no text, solid flat pure green #00FF00 background, no gradient, no shadow on background --niji 8 --ar 1:1
```

### J. 地城場景(16:9)

**`event-trial.png`** 事件:試煉之門

```
a tall stone double door with glowing golden cracks standing alone in a dungeon room, two empty stone pedestals beside it, dramatic but safe golden light, no characters, no people, no animals, cinematic storybook illustration, soft painterly fantasy style for children, mysterious but not scary, no text, no letters --niji 8 --ar 16:9
```

**`event-book.png`** 事件:會說話的書

```
a big friendly open book floating above a reading desk in an endless magical library, pages glowing softly gold, a pair of round cute eyes on the cover, candles and tall bookshelves, cinematic storybook illustration, soft painterly fantasy style for children, cute and gentle, no text, no letters --niji 8 --ar 16:9
```

**`event-wish.png`** 事件:許願水晶

```
a tall rainbow prism crystal on a white stone pedestal in a bright crystal temple, rainbow light beams spreading softly on the floor, no characters, no people, no animals, cinematic storybook illustration, soft painterly fantasy style for children, mysterious but not scary, no text, no letters --niji 8 --ar 16:9
```

---

## 不用做圖的

- 子彈、爆炸、冰霜、雷電、地刺、光束這些技能特效:程式即時算的粒子與光,換成圖反而會卡。
- HUD、血條、按鈕、組合表:介面用程式畫,文字才清楚。
- 卡牌上的符號(盧恩字、羅馬數字、卦象、星座與行星符號):程式疊上去,保證寫對。

