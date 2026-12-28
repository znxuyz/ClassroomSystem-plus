# sound-kit

從私人倉庫 `znxuyz/sfx-library` 的 `player/` 複製過來(commit 2c062db,0.3.0)。
要改聲音請先在 sfx-library 改、用試聽頁聽過、跑 `npm run check` 量過音量,再把兩支檔案複製過來。
地下城怎麼用這兩支:`js/arcade/08-audio.js`。

## 招式音效專業版(3.63.0,sfx-library 1.1)

`pro/`(dsp、voices、designs、designs-<流派>、timeline-data、render、worker)和 `sound-kit-pro.js` 也是從 sfx-library 的 `player/` 複製過來。
227 招每一招自己的聲音,地下城用 `js/arcade/08b-audio-pro.js` 接線(第一次進地下城才載)。
改聲音先在 sfx-library 改、用 `studio.html` 聽、`npm run pro:qa` 量,再把 `player/pro/*.js`、`player/sound-kit-pro.js`、`player/sound-kit.js` 複製過來。
