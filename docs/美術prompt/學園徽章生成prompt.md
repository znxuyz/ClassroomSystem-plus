# 學園徽章 — Midjourney Prompt

學生端「成就 → 學園」與房間的**徽章牆**用的 36 張徽章圖(3.44.0 加了 `help30`,在最後)。等級改成五級(銅、銀、金、鑽石、傳說),外框由程式畫,見 `docs/遊戲大廳/美術prompt表.md` H3。
遊戲大廳那 30 個成就的 prompt 在 `docs/遊戲大廳/美術prompt表.md` 的 H 段(同一種格式)。

現在每個徽章用的是 emoji。**圖可以分批交**:有圖的換成圖,還沒有的照樣用 emoji,不會壞。

## 怎麼用

1. 每一個灰框就是一張圖的完整 prompt:按灰框右上角的複製鈕,整段貼進 Midjourney。結尾已經寫好 `--niji 8 --ar 1:1`,不用再另外加。
2. 挑滿意的存下來,**檔名照標示**(例如 `badge-hatch.png`),原圖上傳到 `inbox/badges/`。
3. 跟 Claude 說「徽章圖上傳好了」:它會裁成圓形、縮圖、放進 `assets/badges/`、在 `BADGE_ART` 登記。
4. **先做一張滿意的**,再把它拖進 Midjourney 當 Style reference(`--sref`)生其他張,35 張才會像同一套。

## 畫的時候注意

- 圖會被裁成**圓形**,外圈的顏色由程式畫(入門橘、進階藍、傳說金),**圖裡不要畫框**。
- 沒拿到的時候程式會把它轉成灰色,不用另外做「上鎖版」。
- 顯示時只有 26～56px(房間的牆上更小),所以**一個大主角就好**,不要塞細節。
- **不能有字或數字**:Midjourney 寫中文會變亂碼,數字也常畫錯。prompt 結尾已經擋了 `no text, no letters, no numbers`;
  「累計 20 次」這種用畫面表現(一疊、一排、很多),不要畫出數字。
- 不要畫某一隻特定的守護獸:每個孩子的守護獸不同,徽章裡的小獸用「毛茸茸的靈獸」帶過就好。
- 和遊戲大廳的成就分得出來:遊戲大廳是**地城、暗色、魔法**;學園徽章是**教室、明亮、溫暖**。

## 共用結尾(每一段都已經含在裡面)

```
round achievement medal artwork filling the whole circle, one bold centered emblem, bright warm colors, soft golden glow, cute painterly game badge for elementary school children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

---

## 守護獸成長(6 張)

**`badge-hatch.png`** 🐣 破殼而出 · 守護獸進化到幼獸 · 入門

```
a glowing spirit egg cracking open with a tiny fluffy paw peeking out and little sparkles, round achievement medal artwork filling the whole circle, one bold centered emblem, bright warm colors, soft golden glow, cute painterly game badge for elementary school children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`badge-grown.png`** 🌿 長大了 · 守護獸進化到成獸 · 入門

```
a small fluffy spirit creature standing proudly on a grassy hilltop at sunrise, round achievement medal artwork filling the whole circle, one bold centered emblem, bright warm colors, soft golden glow, cute painterly game badge for elementary school children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`badge-guardian.png`** 🛡️ 守護神獸 · 守護獸進化到守護神獸 · 進階

```
a majestic guardian spirit beast silhouette with a radiant shield of light rising behind it, round achievement medal artwork filling the whole circle, one bold centered emblem, bright warm colors, soft golden glow, cute painterly game badge for elementary school children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`badge-named.png`** 🏷️ 取個好名字 · 幫守護獸取名字 · 入門

```
a cute wooden name tag tied with a red ribbon to a little paw-print charm, the tag is blank, round achievement medal artwork filling the whole circle, one bold centered emblem, bright warm colors, soft golden glow, cute painterly game badge for elementary school children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`badge-exp300.png`** 📈 經驗老手 · 累積經驗 300 · 進階

```
a glowing blue experience crystal floating above a short staircase of light, round achievement medal artwork filling the whole circle, one bold centered emblem, bright warm colors, soft golden glow, cute painterly game badge for elementary school children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`badge-exp600.png`** 🌟 傳說之獸 · 累積經驗 600 · 傳說

```
a legendary golden spirit beast head emblem surrounded by swirling starlight, round achievement medal artwork filling the whole circle, one bold centered emblem, bright warm colors, soft golden glow, cute painterly game badge for elementary school children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

---

## 課堂表現(7 張)

**`badge-first.png`** ⭐ 第一顆星 · 第一次被加分 · 入門

```
a single bright golden star falling softly into an open small hand, round achievement medal artwork filling the whole circle, one bold centered emblem, bright warm colors, soft golden glow, cute painterly game badge for elementary school children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`badge-hand20.png`** ✋ 舉手達人 · 「舉手發言」累計 20 次 · 進階

```
a raised child hand glowing with light, surrounded by small sparkles, eager to answer, round achievement medal artwork filling the whole circle, one bold centered emblem, bright warm colors, soft golden glow, cute painterly game badge for elementary school children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`badge-help10.png`** 🤝 熱心助人 · 「主動幫助同學」累計 10 次 · 進階

```
two small hands holding each other with a warm glowing heart between them, round achievement medal artwork filling the whole circle, one bold centered emblem, bright warm colors, soft golden glow, cute painterly game badge for elementary school children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`badge-kinds5.png`** 🎨 十項全能 · 拿過 5 種不同原因的加分 · 進階

```
a colorful painter palette with many different glowing paint drops in rainbow colors, round achievement medal artwork filling the whole circle, one bold centered emblem, bright warm colors, soft golden glow, cute painterly game badge for elementary school children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`badge-day10.png`** ☀️ 今天好棒 · 同一天拿到 10 分 · 入門

```
a big cheerful smiling sun shining over an open school notebook, round achievement medal artwork filling the whole circle, one bold centered emblem, bright warm colors, soft golden glow, cute painterly game badge for elementary school children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`badge-streak5.png`** 🔥 天天有進步 · 連續 5 個上課日都有被加分 · 進階

```
a row of little lit candle flames growing taller from left to right, round achievement medal artwork filling the whole circle, one bold centered emblem, bright warm colors, soft golden glow, cute painterly game badge for elementary school children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`badge-streak20.png`** 💫 恆心之星 · 連續 20 個上課日都有被加分 · 傳說

```
a shooting star leaving one long unbroken glowing trail across a deep blue night sky, round achievement medal artwork filling the whole circle, one bold centered emblem, bright warm colors, soft golden glow, cute painterly game badge for elementary school children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

---

## 出席(3 張)

**`badge-att20.png`** 📅 準時報到 · 累計出席 20 天 · 入門

```
a cheerful golden school bell ringing in front of a morning sunrise, round achievement medal artwork filling the whole circle, one bold centered emblem, bright warm colors, soft golden glow, cute painterly game badge for elementary school children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`badge-fullm1.png`** 🗓️ 全勤之月 · 一個月全勤(點名 8 天以上) · 進階

```
a little wall calendar where every square is filled with a tiny gold star sticker, blank squares with no numbers, round achievement medal artwork filling the whole circle, one bold centered emblem, bright warm colors, soft golden glow, cute painterly game badge for elementary school children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`badge-fullm3.png`** 🏅 全勤達人 · 三個月全勤 · 傳說

```
a shining golden laurel wreath around a polished school bell, triumphant, round achievement medal artwork filling the whole circle, one bold centered emblem, bright warm colors, soft golden glow, cute painterly game badge for elementary school children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

---

## 作業(3 張)

**`badge-hw1.png`** 📝 交出第一份 · 第一次交作業 · 入門

```
a freshly finished homework sheet with a pencil beside it and a big red teacher check mark, round achievement medal artwork filling the whole circle, one bold centered emblem, bright warm colors, soft golden glow, cute painterly game badge for elementary school children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`badge-hw20.png`** 📚 作業小幫手 · 累計交 20 份作業 · 進階

```
a tall neat stack of colorful notebooks tied with a ribbon, softly glowing, round achievement medal artwork filling the whole circle, one bold centered emblem, bright warm colors, soft golden glow, cute painterly game badge for elementary school children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`badge-hwrun10.png`** 🎯 使命必達 · 連續 10 份作業都有交 · 傳說

```
an arrow hitting the exact center of a round target made of folded paper, round achievement medal artwork filling the whole circle, one bold centered emblem, bright warm colors, soft golden glow, cute painterly game badge for elementary school children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

---

## 測驗(3 張)

**`badge-quiz1.png`** ✏️ 初試身手 · 完成第一份測驗 · 入門

```
a sharpened pencil writing on a quiz sheet with small sparkles flying from the tip, round achievement medal artwork filling the whole circle, one bold centered emblem, bright warm colors, soft golden glow, cute painterly game badge for elementary school children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`badge-full1.png`** 💯 滿分! · 測驗拿一次滿分 · 進階

```
a test paper stamped with a big shiny golden star and a red double circle mark, round achievement medal artwork filling the whole circle, one bold centered emblem, bright warm colors, soft golden glow, cute painterly game badge for elementary school children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`badge-full5.png`** 🏆 滿分收藏家 · 累計 5 次滿分 · 傳說

```
a small treasure chest overflowing with golden star stamps and red circle stamps, round achievement medal artwork filling the whole circle, one bold centered emblem, bright warm colors, soft golden glow, cute painterly game badge for elementary school children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

---

## 蜂巢戰紀與積木冒險(4 張)

**`badge-war1.png`** 🐝 戰紀勇士 · 蜂巢戰紀週結算拿到名次 · 進階

```
a brave little bee warrior holding a tiny shield, standing on a hexagon honeycomb tile, round achievement medal artwork filling the whole circle, one bold centered emblem, bright warm colors, soft golden glow, cute painterly game badge for elementary school children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`badge-war5.png`** 👑 戰紀名將 · 蜂巢戰紀週結算拿到名次 5 次 · 傳說

```
a golden crown resting on top of glowing hexagon honeycomb tiles, round achievement medal artwork filling the whole circle, one bold centered emblem, bright warm colors, soft golden glow, cute painterly game badge for elementary school children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`badge-blk1.png`** 🧩 小小工程師 · 完成第一個積木冒險任務 · 入門

```
colorful toy code blocks snapping together like puzzle pieces with a little spark, round achievement medal artwork filling the whole circle, one bold centered emblem, bright warm colors, soft golden glow, cute painterly game badge for elementary school children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`badge-blk10.png`** 🤖 程式高手 · 完成 10 個積木冒險任務 · 進階

```
a cute little robot built from colorful code blocks, waving hello, round achievement medal artwork filling the whole circle, one bold centered emblem, bright warm colors, soft golden glow, cute painterly game badge for elementary school children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

---

## 兌換與房間(5 張)

**`badge-shop1.png`** 🛍️ 第一次兌換 · 在商店兌換一次 · 入門

```
a small wrapped gift box with a ribbon placed on a wooden shop counter, round achievement medal artwork filling the whole circle, one bold centered emblem, bright warm colors, soft golden glow, cute painterly game badge for elementary school children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`badge-save100.png`** 🐷 精打細算 · 存到 100 可用積分 · 進階

```
a cute ceramic piggy bank with glowing gold coins spilling around it, round achievement medal artwork filling the whole circle, one bold centered emblem, bright warm colors, soft golden glow, cute painterly game badge for elementary school children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`badge-skill1.png`** 🍎 技能果實 · 第一次使用技能 · 入門

```
a magical glowing purple fruit with swirling energy leaves, floating, round achievement medal artwork filling the whole circle, one bold centered emblem, bright warm colors, soft golden glow, cute painterly game badge for elementary school children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`badge-furn5.png`** 🛋️ 小窩成形 · 房間擺 5 件家具 · 入門

```
a cozy miniature bedroom corner with a little sofa, a lamp and a potted plant, round achievement medal artwork filling the whole circle, one bold centered emblem, bright warm colors, soft golden glow, cute painterly game badge for elementary school children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`badge-style.png`** 🖌️ 室內設計師 · 換過房間風格 · 入門

```
a paint roller painting a wall in bright rainbow colors, round achievement medal artwork filling the whole circle, one bold centered emblem, bright warm colors, soft golden glow, cute painterly game badge for elementary school children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

---

## 班級合作(2 張)

**`badge-team1.png`** 🎉 同心協力 · 班級任務完成一次 · 入門

```
confetti bursting above many small hands raised together, round achievement medal artwork filling the whole circle, one bold centered emblem, bright warm colors, soft golden glow, cute painterly game badge for elementary school children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`badge-team5.png`** 🌈 團隊之光 · 班級任務完成 5 次 · 進階

```
a rainbow arching over a ring of children silhouettes holding hands, round achievement medal artwork filling the whole circle, one bold centered emblem, bright warm colors, soft golden glow, cute painterly game badge for elementary school children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

---

## 隱藏徽章(2 張)

**`badge-pat50.png`** 🫶 摸摸頭 · 在房間點守護獸 50 次 · 入門 · 隱藏徽章

```
a hand gently patting a fluffy spirit creature on the head with little floating hearts, round achievement medal artwork filling the whole circle, one bold centered emblem, bright warm colors, soft golden glow, cute painterly game badge for elementary school children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

**`badge-early.png`** 🐦 早起的鳥 · 早上 7:30 前打開學生端 · 入門 · 隱藏徽章

```
a cute little songbird singing on a branch at dawn with the sun rising behind, round achievement medal artwork filling the whole circle, one bold centered emblem, bright warm colors, soft golden glow, cute painterly game badge for elementary school children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```

---

## 3.44.0 新增(1 張)

**`badge-help30.png`** 🫂 班上的小天使 · 「主動幫助同學」累計 30 次 · 鑽石

```
a small fluffy guardian spirit with tiny angel wings holding hands with a friend, warm sunlight and floating hearts, bright cozy classroom feeling, round achievement medal artwork filling the whole circle, one bold centered emblem, rich warm colors, soft glow, painterly storybook badge for children, no frame, no ring border, no text, no letters, no numbers --niji 8 --ar 1:1
```
