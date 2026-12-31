# sound-kit

從私人倉庫 `znxuyz/sfx-library` 的 `player/` 複製過來(commit b21e57e,2.2.0)。
要改聲音請先在 sfx-library 改、用試聽頁聽過、跑 `npm run check` 量過音量,再把兩支檔案複製過來。
地下城怎麼用這兩支:`js/arcade/08-audio.js`。

## 招式音效專業版(3.63.0,sfx-library 1.1)

`pro/`(dsp、voices、designs、designs-<流派>、timeline-data、render、worker)和 `sound-kit-pro.js` 也是從 sfx-library 的 `player/` 複製過來。
227 招每一招自己的聲音,地下城用 `js/arcade/08b-audio-pro.js` 接線(第一次進地下城才載)。
改聲音先在 sfx-library 改、用 `studio.html` 聽、`npm run pro:qa` 量,再把 `player/pro/*.js`、`player/sound-kit-pro.js`、`player/sound-kit.js` 複製過來。

## 背景音樂 2.0(3.66.0,sfx-library 2.0)

`music/`(mdsp、minst、mscore、mrender、songs*、levels、worker)和 `sound-kit-music.js` 從 sfx-library 的 `player/` 複製過來。
33 首新配樂(每個地區、商店、營火、15 位 Boss、短樂句),每段四層動態配樂,在背景執行緒先算好再播。
地下城用 `js/arcade/08b2-audio-music.js` 接線(第一次進地下城才載);`sound-kit.js` 的 `out()` 多給 `music`(音樂匯流排)。
改曲子先在 sfx-library 改、用 `studio.html` 的「背景音樂 2.0」聽、`node tools/music/calibrate.mjs` 混音、`node tools/music/qa.mjs` 量,再把 `player/music/*.js`、`player/sound-kit-music.js`、`player/sound-kit.js` 複製過來。
