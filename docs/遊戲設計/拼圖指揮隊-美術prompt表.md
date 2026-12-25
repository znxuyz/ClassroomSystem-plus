# 拼圖指揮隊 — 美術 Prompt 表

背景與封面 11 張(第 1~3 節)**已經到齊並接進遊戲**(3.40.2),第 4 節的主角(3.40.3)、第 5 節的守衛和賽車(3.40.4)也都到齊。

1. 每個灰框是一張圖的完整 prompt,整段貼進 Midjourney。
2. 先做主畫面背景。滿意之後把它當 Style reference(`--sref`)生其他張,整組才像同一套。
3. 檔名照標示,原圖直接丟給 Claude。縮圖、轉檔、接上程式都由它做。
4. **圖只放私人倉庫 `znxuyz/guardian-art`**(`site/arcade/puz/`),不能進這個公開倉庫。

| 優先 | 圖 | 張數 | 比例 | 原圖至少 |
|---|---|---|---|---|
| 1 | 主畫面背景 | 1 | 16:9 | 1920 × 1080 |
| 2 | 大廳卡片封面 | 1 | 16:9 | 1280 × 720 |
| 3 | 九款遊戲封面 | 9 | 1:1 | 1024 × 1024 |
| 4 | 主角石虎(正面、背面、側面) | 3 | 1:1 | 1024 × 1024 |
| 5 | 守衛(正面、背面、側面)、賽車(橘、藍) | 5 | 1:1 | 1024 × 1024 |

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

## 4. 主角石虎(3 張)

往下走用正面、往上走用背面、往左右走用側面(往左由程式翻面),腳邊再由程式加一個小箭頭標方向。

- 三張要像**同一隻**:先做正面,滿意後把它和大廳封面那隻一起當參考圖,再生背面和側面。
- 棋盤上只有 40~60 像素大,線條要粗、顏色要亮、身體不要被切到。
- 背景要素色,去背才乾淨。

**`puz-cat-front.png`** 正面(往下走)

```
full body chibi leopard cat game character, orange brown fur with dark spots, two white vertical stripes on the forehead, small rounded ears with a white spot on the back, thick ringed tail, big head and small body, walking on four legs, seen from the front, facing the viewer, slightly high angle, clean bold outline, bright flat cel shading, plain solid light grey background, no shadow on the ground, no props, single character centered, no text --niji 8 --ar 1:1
```

**`puz-cat-back.png`** 背面(往上走)

```
full body chibi leopard cat game character, orange brown fur with dark spots, two white vertical stripes on the forehead, small rounded ears with a white spot on the back, thick ringed tail, big head and small body, walking on four legs, seen from directly behind, back of the head and tail visible, face not visible, slightly high angle, clean bold outline, bright flat cel shading, plain solid light grey background, no shadow on the ground, no props, single character centered, no text --niji 8 --ar 1:1
```

**`puz-cat-side.png`** 側面(往右走)

```
full body chibi leopard cat game character, orange brown fur with dark spots, two white vertical stripes on the forehead, small rounded ears with a white spot on the back, thick ringed tail, big head and small body, walking on four legs, strict side profile facing right, slightly high angle, clean bold outline, bright flat cel shading, plain solid light grey background, no shadow on the ground, no props, single character centered, no text --niji 8 --ar 1:1
```

## 5. 守衛(3 張)、賽車(2 張)

守衛的燈籠不要發光(看得到的範圍由程式畫成黃色格子)。賽車一定要正上方俯視,一張圖由程式轉四個方向。

**`puz-guard-down`** 守衛正面

```
full body chibi night guard game character, deep blue uniform and blue cap with a small gold badge, round friendly face with sleepy eyes, holding a small unlit brass lantern close to the body, big head and small body, walking pose, seen from the front, facing the viewer, slightly high angle, upright and centered, clean bold outline, bright flat cel shading, plain solid light grey background, no shadow on the ground, no light beam, single character, no text --niji 8 --ar 1:1
```

**`puz-guard-up`** 守衛背面

```
full body chibi night guard game character, deep blue uniform and blue cap, holding a small unlit brass lantern close to the body, big head and small body, walking pose, seen from directly behind, back of the cap and uniform visible, face not visible, slightly high angle, upright and centered, clean bold outline, bright flat cel shading, plain solid light grey background, no shadow on the ground, no light beam, single character, no text --niji 8 --ar 1:1
```

**`puz-guard-right`** 守衛側面

```
full body chibi night guard game character, deep blue uniform and blue cap with a small gold badge, holding a small unlit brass lantern close to the body, big head and small body, walking pose, strict side profile facing right, slightly high angle, upright and centered, clean bold outline, bright flat cel shading, plain solid light grey background, no shadow on the ground, no light beam, single character, no text --niji 8 --ar 1:1
```

**`puz-car-0`** 橘車(1 號)

```
cute chibi toy racing car, bright orange body with a white stripe down the middle, dark windshield, four chunky black wheels visible, strict top-down view from directly above, front of the car pointing straight up, perfectly symmetrical, clean bold outline, bright flat cel shading, plain solid light grey background, no shadow, no driver, no road, single car centered, no text, no numbers --niji 8 --ar 1:1
```

**`puz-car-1`** 藍車(2 號)

```
cute chibi toy racing car, bright blue body with a white stripe down the middle, dark windshield, four chunky black wheels visible, strict top-down view from directly above, front of the car pointing straight up, perfectly symmetrical, clean bold outline, bright flat cel shading, plain solid light grey background, no shadow, no driver, no road, single car centered, no text, no numbers --niji 8 --ar 1:1
```
