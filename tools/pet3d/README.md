# 3D 守護獸:從 Meshy 到房間

房間裡的守護獸,有 3D 模型的用模型(會走路、會轉身),沒有的照舊用 2D 立牌。
目前有:`bear-guardian`(台灣黑熊・守護神獸)、`cat-guardian`(石虎・守護神獸,四足骨架)、`salmon-guardian`(櫻花鉤吻鮭・守護神獸,沒有骨架,程式擺尾)、`pheasant-guardian`(帝雉・守護神獸,Meshy 通用骨架,程式轉骨頭飛)、`magpie-guardian`(台灣藍鵲,自己綁)、`pangolin-guardian`(穿山甲,簡化 + 自己綁)、`deer-guardian`(山羌,Meshy 四足骨架)、`macaque-guardian`(台灣獼猴,Meshy 雙足骨架)、`leopard-guardian`(台灣雲豹,Meshy 四足骨架)、`serow-guardian`(台灣長鬃山羊,Meshy 四足骨架)、`spoonbill-guardian`(黑面琵鷺,簡化 + 自己綁)、`dolphin-guardian`(台灣白海豚,Meshy 通用骨架,程式轉骨頭游泳)、`qilin-guardian`(麒麟,Meshy 四足骨架但沒有動作,程式走路)、`fenghuang-guardian`(鳳凰,Meshy 通用骨架,程式轉骨頭飛)、`pixiu-guardian`(貔貅,Meshy 四足骨架,走路跑步在同一個檔裡)、`ninetail-guardian`(九尾狐,Meshy 四足骨架但後腳被認成尾巴,`--no-anim` 丟掉動作、程式走路)、`xiezhi-guardian`(獬豸)、`nian-guardian`(年獸)、`xuanwu-guardian`(玄武)、`baihu-guardian`(白虎)(以上都是 Meshy 四足骨架,走路跑步在同一個檔裡)、`zhuque-guardian`(朱雀)、`kunpeng-guardian`(鯤鵬,沒有腳、一直浮著)(Meshy 通用骨架,程式飛)、`qinglong-guardian`(青龍,Meshy 通用骨架,8 萬面先 `simplify.mjs … 22000 --smooth` 再打包,程式游動)、`baize-guardian`(白澤,Meshy 四足骨架、沒有動作,程式走路)、
希臘神話十二隻(`pegasus`、`owl`、`griffin`、`hippocampus`、`chimera`、`sphinx`、`boar`、`goldenram`、`nemean`、`hind`、`stymphalian`、`argus`,後面都接 `-guardian`;Meshy 骨架、沒有動作,程式走路或飛)。

Meshy 骨架綁錯的(某塊綁到別的骨頭、翅膀沒骨頭、左右腳黏住、有沒連著的碎塊):打包前先跑
`node rig-fix.mjs in.glb out.glb <名字>`,要修什麼寫在檔案裡的 `FIX`(目前有 `hippocampus`、`sphinx`、`nemean`)。

打包完檔案還是很大(雲豹 5MB):多半是 Meshy 給的法線每個面各自獨立,頂點合不起來(10 萬多個)。
用 `node simplify.mjs packed.glb out.glb 15000 --smooth`:拿掉法線、合併、簡化,再算平滑法線。

**頭要朝 +z**。Meshy 有時給的頭朝別的方向(雲豹朝 -x),房間裡就會橫著走:在 `PetRoom.MODELS[key]` 加 `yaw`(弧度,雲豹是 `Math.PI / 2`;轉錯方向會變成屁股對著學生,上線前在房間裡看一次停下來的樣子。
**先確認骨架有沒有綁反**:看模型真正的頭那端的頂點綁在哪幾根骨頭上。雲豹就是 Meshy 綁反(頭綁在 tail 骨頭上),走路頭垂到地上、腳往後踩:`MODELS[key].still` 寫不跟動作的骨頭(正規式,雲豹 `/^tail/`),`backwards: true` 讓動作倒著播)先轉正。

四腳動物但 Meshy 沒綁骨架:`rig-quad.mjs`(用法跟 rig-bird 一樣,欄位見檔案開頭),骨頭名字 legFR1/legFR2…tail1/tail2/head,
房間用 `PetRoom.MODELS[key].quad`。穿山甲就是這樣做的。
有 Meshy 四足骨架、但檔案裡沒有走路動作的(麒麟)也用 `quad`,不用重綁;骨頭名字裡的點要拿掉(`frontUpr.R` 寫成 `frontUprR`)。

面數太多(Meshy 有時給到幾百萬面、上百 MB,瀏覽器會當掉):先簡化到 1.5 萬面再綁:
`node simplify.mjs model.glb simple.glb 15000`(meshoptimizer,貼圖座標會保留)。

鳥但 Meshy 沒綁骨架(只有模型):自己綁。
1. 印出頂點的正面、側面分布圖,量出肩膀、手肘、大腿、膝蓋、尾巴根、頭的位置,寫成 `rigs/<key>.json`(欄位見 rig-bird.mjs 開頭)。
2. `node rig-bird.mjs model.glb rigs/<key>.json rigged.glb`
3. `node pack.mjs rigged.glb - - <key>.glb --soft-head`(**一定要 --soft-head**:翅尖比頭骨高,不加會被算成頭)
4. `PetRoom.MODELS[key].bird` 用固定的骨頭名字 wingR1/wingR2/wingL1/wingL2/legR1/legR2/legL1/legL2。
5. 翅膀角度程式依「肩膀→前臂」骨頭方向自己算:收翅 = 翅膀轉到往後往下、羽毛朝下貼身體;飛 = 繞翅膀長軸轉 85° 讓翅面變水平(T-pose 的翅面是朝前的,直接拍會像拿扇子)。還是不對再調 `fold` / `foldTwist` / `twist`,從前、側、上、斜四面看。

鳥(Meshy 通用骨架,骨頭只有編號):先把骨頭的階層和位置印出來,找出兩邊翅膀的肩膀、前臂和兩條腿,寫進 `PetRoom.MODELS[key].bird`(第一組翅膀是模型 +x 那邊)。

海豚、鯨魚(Meshy 通用骨架,骨頭只有編號):跟鳥一樣先印出骨頭的階層和位置,把背到尾巴、胸鰭、尾鰭寫進 `PetRoom.MODELS[key].dolphin`,尾巴會上下擺。

沒有骨架的(魚、靈卵):`node pack.mjs model.glb - - out.glb`,動作檔的位置傳 `-`。魚在 `PetRoom.MODELS` 加 `swim: true`(頭要朝模型的 +z)。

## 一隻新的要做什麼

建模時給 Meshy 的提示詞:`docs/美術提示詞/3D建模/3D建模通用提示詞.md`(分人形、四隻腳、有翅膀、長條身體、沒有四肢五種,都是整段複製不用改,貼一次;會先出三視圖,確認後再建模)。

1. **老師**:在 Meshy 網頁做好「上色 + 自動綁骨架」,把那隻模型頁的網址給 Claude
   (`https://www.meshy.ai/3d-models/<編號>?...`)。免費方案不能用 API 建立工作,
   但 Claude 可以用編號**下載**已經做好的。
2. **下載**(雲端環境要能連 api.meshy.ai、assets.meshy.ai,並登入 `meshy auth login --device`;
   Node 要加 `NODE_USE_ENV_PROXY=1`):
   ```bash
   meshy rigging get <編號> --save-json task.json --output-schema v1 --format json
   meshy download --task-json task.json --asset result.rigged_character_glb_url \
     --asset result.basic_animations.walking_glb_url --asset result.basic_animations.running_glb_url \
     --output-dir rig --output-schema v1 --format json
   ```
3. **整理**(貼圖 4096 PNG → 1024 WebP、把 walk / run 併進同一個檔,34MB → 約 0.8MB;
   **頭變硬**:Meshy 自動骨架常把頭分一部分給肩膀、手臂骨頭(黑熊的頭有 10–60%),走路時頭會歪。
   pack.mjs 會把頭骨原點以上的頂點改成 100% 跟頭骨,最下面頭高 10% 慢慢過渡。不要的話加 `--soft-head`。**四隻腳的一定要加 `--soft-head`**:頭在身體前面,「頭骨以上」會把背也算進去):
   ```bash
   cd tools/pet3d && npm install
   node pack.mjs rig/rigged_character.glb rig/walking_glb.glb rig/running_glb.glb bear-guardian.glb
   node to-js.mjs bear-guardian.glb bear-guardian
   ```
4. **登記**:`js/feature-petroom.js` 的 `MODELS` 加一筆(`h` 是在房間裡的高度,公尺)。
   key 跟 2D 圖的檔名一樣(`assets/pets/bear-guardian.png` → `bear-guardian`),
   房間會自己認出來。
5. 跑 `bash tests/run.sh`,在房間裡看一次(站著、走路、點牠會跳)。

## 非人形(龍、鳥、魚)

Meshy 的自動骨架只認人形。這些要另外用 Blender 腳本綁,動作名稱一樣叫 `walk`,
房間就會照樣播。
