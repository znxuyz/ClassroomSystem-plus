# 卡圖倉庫（私人）

這個資料夾是**私人倉庫的範本**：把裡面的東西整個複製到你的私人 GitHub 倉庫（例如 `guardian-card-art`），
卡圖就只放在那裡，公開的網站倉庫裡沒有圖。

## 放圖的規則

```
raw/Y1-01/001.png   … 030.png     每張卡的正面
raw/Y1-01/027b.png  028b 029b 030b  傳說與神話的第二型態
raw/Y1-01/X.png     Xb.png        隱藏卡與它的真身
packs/Y1-01.json                  卡名（用 tools/build_packs.py 產生）
```

- 檔名就是卡號，**一定要改成這樣**，伺服器才找得到。png、jpg、webp 都可以。
- 推上去之後，GitHub Actions 會自動轉成 webp（寬 900 像素）上傳到 Cloudflare R2。
- 一包全部放好、看過沒問題之後，把卡包代號加進主倉庫 `cards-worker/wrangler.toml` 的 `READY_PACKS`，那一包才會開。

## 第一次設定

1. 在 GitHub 建一個**私人**倉庫，把這個資料夾的內容複製進去（包含 `.github/` 和 `tools/`）。
2. 倉庫的 Settings → Secrets → Actions，加 `CLOUDFLARE_API_TOKEN`、`CLOUDFLARE_ACCOUNT_ID`（跟主倉庫同一組）。
3. 產生卡包資料：

   ```bash
   python3 tools/build_packs.py 路徑/第1年1-3月.json
   ```

## 換圖

同一個檔名重新放上去就好。學生的瀏覽器會留著舊圖最多 7 天；
想馬上換掉，把 `packs/Y1-01.json` 裡的 `ver` 加 1 一起推上去。

## 卡背

卡包資料的 `back` 決定翻到背面時的卡背:`crest`(學園紋章)、`star`(星圖羅盤)、`cloud`(祥雲國風)、
`wave`(青海波)、`circuit`(電路晶片)、`magic`(魔法陣)、`candy`(萌萌糖果)、`gears`(機關齒輪)。
`tools/build_packs.py` 會照畫風自動帶;想換就改 json 裡的 `back`,不用動卡圖。
