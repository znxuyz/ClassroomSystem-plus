# 拼圖指揮隊 — 美術 Prompt 表

**現在不缺圖就能玩**:背景用地下城開場的 `intro-gate.webp`,封面與棋盤是程式畫的。下面 11 張是加分用,可以分批交,沒交的照現在的樣子。

1. 每個灰框是一張圖的完整 prompt,整段貼進 Midjourney。
2. 先做主畫面背景。滿意之後把它當 Style reference(`--sref`)生其他張,整組才像同一套。
3. 檔名照標示,原圖直接丟給 Claude。縮圖、轉檔、接上程式都由它做。
4. **圖只放私人倉庫 `znxuyz/guardian-art`**(`site/arcade/puz/`),不能進這個公開倉庫。

| 優先 | 圖 | 張數 | 比例 | 原圖至少 |
|---|---|---|---|---|
| 1 | 主畫面背景 | 1 | 16:9 | 1920 × 1080 |
| 2 | 大廳卡片封面 | 1 | 16:9 | 1280 × 720 |
| 3 | 九款遊戲封面 | 9 | 1:1 | 1024 × 1024 |

箭頭、數字、拼圖上的圖示不要讓 AI 畫(常常畫錯方向),由程式疊上去。

## 1. 主畫面背景

中間會被九張卡片蓋住,所以重點放在上方和兩側,中間要暗、要簡單。

**`puz-home.png`**

```
a grand moonlit underground puzzle hall, giant interlocking jigsaw-shaped stone blocks built into the walls on both sides, a tall arched stone door at the back with soft blue moonlight, floor of dark violet stone tiles with a faint glowing magic circle, the center area dark simple and empty, wide symmetrical view, dark violet night atmosphere, small gold sparkles, painterly fantasy game background, cute but mysterious, no characters, no text, no letters, no numbers, no symbols --niji 8 --ar 16:9
```

## 2. 大廳卡片封面

左下角會疊遊戲名字,那一塊留暗。

**`puz-cover.png`**

```
a cute leopard cat with orange brown spotted fur and white forehead stripes standing proudly in front of a row of floating glowing jigsaw puzzle pieces in blue, gold, pink and coral, moonlit violet stone hall behind, main subject slightly above center, bottom left area dark and empty, soft purple glow, small gold sparkles, painterly fantasy game cover art, cute but mysterious, no text, no letters, no numbers, no arrows --niji 8 --ar 16:9
```

## 3. 九款遊戲封面

手機上只有大約 120 像素寬,主角要大、背景要簡單。

**`puz-push.png`** 石虎搬運隊

```
a cute leopard cat pushing a glowing teal wooden crate across moonlit purple stone tiles toward a softly glowing green dashed frame on the floor, dark violet night atmosphere, soft purple glow from below, small gold sparkles, painterly fantasy game art, cute but mysterious, single clear subject centered, dark empty edges, no text, no letters, no numbers, no arrows --niji 8 --ar 1:1
```

**`puz-duel.png`** 守護獸對戰

```
a cute leopard cat hero facing a shadowy armored knight monster on a round stone arena, a glowing cyan shield between them, dark violet night atmosphere, soft purple glow from below, small gold sparkles, painterly fantasy game art, cute but mysterious, single clear subject centered, dark empty edges, no text, no letters, no numbers, no arrows --niji 8 --ar 1:1
```

**`puz-pen.png`** 畫圖機

```
a cute leopard cat walking on dark stone floor leaving a glowing cyan light trail that forms a large snowflake pattern, dark violet night atmosphere, soft purple glow from below, small gold sparkles, painterly fantasy game art, cute but mysterious, single clear subject centered, dark empty edges, no text, no letters, no numbers, no arrows --niji 8 --ar 1:1
```

**`puz-tile.png`** 花磚工廠

```
an enchanted workshop bench with floating blue and cream square ceramic tiles being pressed and rotated by a small brass magic machine, dark violet night atmosphere, soft purple glow from below, small gold sparkles, painterly fantasy game art, cute but mysterious, single clear subject centered, dark empty edges, no text, no letters, no numbers, no arrows --niji 8 --ar 1:1
```

**`puz-music.png`** 音樂盒

```
an ornate open brass music box with glowing cyan sound bars rising like stairs, tiny golden sparkles, a cute leopard cat listening, dark violet night atmosphere, soft purple glow from below, small gold sparkles, painterly fantasy game art, cute but mysterious, single clear subject centered, dark empty edges, no text, no letters, no numbers, no arrows --niji 8 --ar 1:1
```

**`puz-guard.png`** 躲守衛

```
a cute leopard cat sneaking behind a stone wall holding a golden key, a guard in blue uniform with a lantern casting a yellow light cone in a purple stone corridor, dark violet night atmosphere, soft purple glow from below, small gold sparkles, painterly fantasy game art, cute but mysterious, single clear subject centered, dark empty edges, no text, no letters, no numbers, no arrows --niji 8 --ar 1:1
```

**`puz-farm.png`** 小農場

```
a cute leopard cat with a small watering can in a magical moonlit garden, neat square soil plots with carrots and green sprouts, dark green hedges, dark violet night atmosphere, soft purple glow from below, small gold sparkles, painterly fantasy game art, cute but mysterious, single clear subject centered, dark empty edges, no text, no letters, no numbers, no arrows --niji 8 --ar 1:1
```

**`puz-sort.png`** 排隊小隊長

```
five cute fantasy animals of different heights standing in a line from short to tall on a stone stage, a leopard cat captain pointing at two of them, dark violet night atmosphere, soft purple glow from below, small gold sparkles, painterly fantasy game art, cute but mysterious, single clear subject centered, dark empty edges, no text, no letters, no numbers, no arrows --niji 8 --ar 1:1
```

**`puz-race.png`** 賽車棋

```
two small toy racing cars, one orange and one blue, side by side on a moonlit stone race track with a checkered finish line, dark green hedges, dark violet night atmosphere, soft purple glow from below, small gold sparkles, painterly fantasy game art, cute but mysterious, single clear subject centered, dark empty edges, no text, no letters, no numbers, no arrows --niji 8 --ar 1:1
```
