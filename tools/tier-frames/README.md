# 成就等級外框產生器(3.44.0)

程式畫的 2D 外框,輸出到 `assets/frames/`(遊戲讀的檔案)。不是付費美術,放公開倉庫沒問題。

重新產生(要 Python 3,不用裝別的套件):

```
python3 -I tools/tier-frames/frames12.py assets/frames
```

檢查用的縮圖表(要 cairosvg 和 Pillow):`python3 -I tools/tier-frames/check10.py assets/frames 輸出.jpg t1 t2 t3 t4 L-f100 …`

- `frames9.py` 銅銀金鑽石(t1~t4)與共用零件:學園卷軸、六派刻印、星塵卡牌、守門者傳送門
- `frames10.py` 傳說專屬框(起源之光 f100、深淵、SSS、閃卡、學園守護獸、全班戰役)
- `frames12.py` 3.44.0 新增的無盡之塔 tower120、雙冊收藏家 cgSet2,並輸出全部
- `frames11.py` 統一的左上方打光

尺寸規則:240 的畫布中心在 120,120,中間的洞半徑 66;輸出裁成 ±96(洞占 68.75%),所有裝飾不能超過半徑 94(徽章的 1.4 倍)。
每款分層 back/base/magic/body/fx/blink,另有 `-all.svg` 是疊好的一張。遊戲端怎麼用見 `js/feature-tier-frames.js` 檔頭,之後換手繪插畫也寫在那裡。
