# 守護獸插畫 — Midjourney Prompt

**每一段直接整段複製、貼進 Midjourney 就能用**(格式和最早那 32 張一樣:`--niji 6`、1:1、貼紙風)。
每一隻四段:靈卵 → 幼獸 → 成獸 → 守護神獸,下面標的是存檔要用的檔名。

## 怎麼用

1. 複製一段 → 貼進 Midjourney → 挑一張滿意的存下來,**檔名照標示**(例如 `bear-egg.png`)。
2. 不用自己去背。一系做完,把原圖整包丟給 Claude,它會去背、縮成 512×512、放進 `assets/pets/`、接上系統。
3. 想要跟舊圖更像:把同一階的舊圖(例如 `assets/pets/bear-guardian.png`)拖進 Midjourney 當 Style reference。

## 寫 prompt 的規則(改之前先看)

每一段 = **主角描述**(每一階不同)+ **該階段固定結尾**(同一階全部一樣)。

| 階段 | 主角描述只能寫 | 不可以寫 |
|---|---|---|
| 靈卵 | 蛋殼的顏色、花紋、漸層(物種的代表色與花紋) | 眼睛、嘴、臉、四肢、尾巴、角、長大後的任何身體特徵 |
| 幼獸 | 剛出生的小小一隻:毛茸茸、坐著、特徵剛冒出來 | 盔甲、特效 |
| 成獸 | 長大、變高變俐落,特徵完整 | 魔法特效 |
| 守護神獸 | **進化後**的樣子:更大更威風,加上專屬的能量、光、符文 | 成獸那一階的結尾(`game mascot sticker style` 等) |

靈卵的結尾有 `--no face eyes mouth smile creature limbs tail`,把五官和身體擋掉。

**一隻角色 = 一個頭、一個身體。** Midjourney 畫不出指定數量的頭或腳(三頭犬畫不出三顆頭),3D 骨架也綁不了,所以:
- 不要寫多顆頭(三頭犬、九頭蛇)、八隻腳(斯雷普尼爾)這種要「數」的特徵 → 改成一顆頭,用花紋、符文、配件表現。
- 不要「兩隻當一隻」(胡金與穆寧、雙子、雙魚、芙蕾雅的兩隻貓)→ 改成一隻,用左右兩色、兩個符文表現「兩個」。
- 身上長出第二顆頭(奇美拉背上的山羊頭、尾巴的蛇頭)也一樣 → 改成羊角、蛇紋尾巴。
- 原本的地獄三頭犬換成**雅典娜的貓頭鷹** `owl`、九頭蛇換成**厄律曼托斯野豬** `boar`(都是希臘神話)。
- 鯤鵬每一階分開寫:幼獸是鯤(鯨魚)、成獸長出鰭翅、守護神獸變成鵬(大鳥)。
四階之間要看得出「一階比一階進化」,不要把前一格整段複製過來。

## 背景顏色

預設白底。**白色或很淺的角色**(白虎、獨角獸、白鴿、北極熊…)在白底上去背會把身體一起吃掉,
這些改成**深藍底**(`plain solid deep navy blue background`),標題後面有 🟦 的就是。共 19 隻:
黑面琵鷺、台灣白海豚、九尾狐、白澤、白虎、天馬、金羊、獨角獸、索爾的山羊、埃克休尼爾、奧德姆拉、風精靈、冰精靈、光精靈、處女座、天秤座、櫻花兔、梅花鶴、百合天鵝。

## 原本那 8 隻

幼獸、成獸是老師 Excel 的原文(現有的圖就是用它畫的)。靈卵與守護神獸照上面的規則重寫:
靈卵拿掉了混進來的成獸特徵(藍鵲的黑頭紅嘴長尾、獼猴與穿山甲的眼睛、山羌的小鹿角…),
守護神獸拿掉重複的配色句子、加上「進化後更大更威風」的描述;
石虎、山羌的靈卵原本是 `--v 7`,統一改成 `--niji 6`。

## 目錄(十系,每系 12 隻,共 120 隻)

甜點精靈那一系生成效果不好,2026-12-14 整系拿掉了。

- 台灣特有種:台灣黑熊、石虎、櫻花鉤吻鮭、帝雉、台灣藍鵲、穿山甲、山羌、台灣獼猴、台灣雲豹、台灣長鬃山羊、黑面琵鷺、台灣白海豚
- 中國神話:麒麟、鳳凰、貔貅、九尾狐、白澤、獬豸、年獸、玄武、青龍、白虎、朱雀、鯤鵬
- 希臘神話:天馬、雅典娜的貓頭鷹、獅鷲、海馬駒、奇美拉、斯芬克斯、厄律曼托斯野豬、金羊、涅墨亞獅、刻律涅亞金角鹿、斯廷法利斯銅鳥、赫拉的孔雀
- 歐美神話/傳說:獨角獸、西方龍、克拉肯、鹿角兔、尼斯水怪、卡邦克爾、大腳怪、雞蛇、精靈龍、塞爾凱、石像鬼、凱爾派
- 克蘇魯神話:克蘇魯、修格斯、深潛者、米戈、古老者、夜魘、伊斯人、烏撒之貓、哈斯塔、拜亞基、廷達羅斯獵犬、祖格
- 北歐神話:芬里爾、斯雷普尼爾、耶夢加得、拉塔托斯克、奧丁的渡鴉、索爾的山羊、尼德霍格、埃克休尼爾、古林博斯帝、芙蕾雅的貓、奧德姆拉、維德佛尼爾
- 古生物:暴龍、三角龍、劍龍、無齒翼龍、甲龍、長毛象、劍齒虎、菊石、腕龍、迅猛龍、巨齒鯊、渡渡鳥
- 元素精靈:火精靈、水精靈、風精靈、土精靈、雷精靈、冰精靈、光精靈、闇精靈、鋼精靈、星精靈、夢精靈、毒精靈
- 星座守護獸:牡羊座、金牛座、雙子座、巨蟹座、獅子座、處女座、天秤座、天蠍座、射手座、摩羯座、水瓶座、雙魚座
- 花之精靈:櫻花兔、桔梗貓、向日葵倉鼠、薰衣草羊、玫瑰狐、睡蓮鴨、繡球蝸牛、梅花鶴、鬱金香刺蝟、百合天鵝、蒲公英小雞、牽牛花蜂鳥

相關文件:3D 建模用的乾淨版圖 → `docs/3D模型/3D建模用圖-prompt.md`;技能圖示 → `docs/美術prompt/技能圖示生成prompt.md`;學園徽章 → `docs/美術prompt/學園徽章生成prompt.md`。

---

## 台灣特有種

### 台灣黑熊 `bear` (已在系統裡)

**靈卵** → `bear-egg.png`

```
shiny rounded egg, jet black base, bold cream-white V-shaped pattern on shell surface, tiny golden speckles, warm honey-brown gradient near the bottom, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `bear-baby.png`

```
tiny baby black bear cub, jet black fluffy fur, cream V-shaped patch on round little chest, sitting with paws up, jet black with cream-white V-chest mark, warm honey-brown accents, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `bear-adult.png`

```
chibi Formosan black bear, muscular but round, glossy black fur, prominent cream V-chest marking, standing proudly, jet black with cream-white V-chest mark, warm honey-brown accents, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `bear-guardian.png`

```
chibi mythical Formosan black bear guardian, larger majestic evolved form, glossy jet black fur, cream V-chest mark blazing with golden light, golden crescent emblem glowing on forehead, amber energy vortex swirling, tiny floating mountain rocks orbit around it, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 石虎 `cat` (已在系統裡)

**靈卵** → `cat-egg.png`

```
shiny rounded egg, warm tawny golden base, dark brown rosette spots pattern across shell, two darker stripes near the top, soft cream gradient at the bottom, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `cat-baby.png`

```
tiny baby leopard cat kitten, tawny golden fur with dark spot markings, huge bright green sparkling eyes, white whiskers, curled fluffy tail, warm tawny golden fur, dark brown rosette spots, bright emerald green eyes, cream belly, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `cat-adult.png`

```
chibi leopard cat, tawny golden coat with rosette spots, vivid emerald eyes, two forehead stripes, alert playful stance, warm tawny golden fur, dark brown rosette spots, bright emerald green eyes, cream belly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `cat-guardian.png`

```
chibi mystical leopard cat spirit, larger graceful evolved form, tawny golden fur with rosette spots glowing jade-green, emerald energy flames surrounding body, phantom cat silhouette made of moonlight behind it, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 櫻花鉤吻鮭 `salmon` (已在系統裡)

**靈卵** → `salmon-egg.png`

```
shiny spherical salmon roe egg, soft pearlescent pink-silver gradient surface, faint pink-coral oval spots, gentle dewdrop sparkle, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `salmon-baby.png`

```
tiny chibi salmon fish, silver-blue body, row of pink-coral oval spots on sides, big round eye, little forked tail, cute swimming pose, silver-blue body, soft pink coral oval parr marks along sides, pearl-white belly, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `salmon-adult.png`

```
chibi Formosan salmon, streamlined silver-blue body, glowing pink parr marks, determined expression, elegant swimming pose, silver-blue body, soft pink coral oval parr marks along sides, pearl-white belly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `salmon-guardian.png`

```
chibi sacred salmon river deity, larger radiant evolved form, body shimmering silver-pink, parr marks sparkling like gems, cherry blossom petals made of light swirling, starlight water current trails behind tail, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 帝雉 `pheasant` (已在系統裡)

**靈卵** → `pheasant-egg.png`

```
shiny elongated egg, deep midnight purple-blue base, fine pale speckles, crisp white bar stripes, subtle iridescent shimmer across surface, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `pheasant-baby.png`

```
tiny fluffy pheasant chick, soft purple-blue down feathers, small red face patch, hint of white wing markings, big curious eyes, deep midnight purple-blue iridescent plumage, crisp white wing bars, crimson red face patch, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `pheasant-adult.png`

```
chibi mikado pheasant, stunning purple-blue iridescent plumage, bold white wing bars, crimson face, long elegant tail, regal cute pose, deep midnight purple-blue iridescent plumage, crisp white wing bars, crimson red face patch, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `pheasant-guardian.png`

```
chibi mythical pheasant emperor, larger regal evolved form, plumage exploding into stars and purple cosmic energy, tail feathers expanding into a glowing celestial fan with white bars, crimson face blazing, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 台灣藍鵲 `magpie` (已在系統裡)

**靈卵** → `magpie-egg.png`

```
shiny oval egg, vivid cobalt blue base, small darker blue speckles scattered across glossy surface, soft white gradient band near the bottom, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `magpie-baby.png`

```
tiny fledgling blue magpie chick, vibrant cobalt feathers, jet black little head, tiny orange-red beak, comically long tail already growing, perched cutely, vivid cobalt blue body, jet black head, bright crimson-red beak and legs, long sweeping blue-white tail, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `magpie-adult.png`

```
chibi Taiwan blue magpie, brilliant cobalt blue body, black head, bright red beak, dramatically long sweeping tail, proud perched pose, vivid cobalt blue body, jet black head, bright crimson-red beak and legs, long sweeping blue-white tail, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `magpie-guardian.png`

```
chibi sacred blue magpie celestial messenger, larger majestic evolved form, cobalt body crackling with electric-blue lightning, long tail stretching into an infinite aurora ribbon, crimson beak glowing like a star, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 穿山甲 `pangolin` (已在系統裡)

**靈卵** → `pangolin-egg.png`

```
shiny rounded egg with embossed overlapping scale pattern across entire surface, warm tan-bronze tones, darker brown gradient at the bottom, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `pangolin-baby.png`

```
tiny baby pangolin curled into a round ball shape, soft tan-bronze scales just hardening, one big dark eye peeking out, tiny pink snout visible, warm tan-bronze overlapping armor scales, darker brown underside, small gentle dark eyes, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `pangolin-adult.png`

```
chibi pangolin walking upright on hind legs, full warm tan-bronze overlapping scale armor, long scaled tail, gentle dark eyes, curious expression, warm tan-bronze overlapping armor scales, darker brown underside, small gentle dark eyes, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `pangolin-guardian.png`

```
chibi pangolin earth titan, larger armored evolved form, scales glowing bronze and gold, ancient glowing runes on each scale, earth energy erupting around it, golden ore and crystal fragments orbit it, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 山羌 `deer` (已在系統裡)

**靈卵** → `deer-egg.png`

```
shiny oval egg, warm chestnut-red base, dark chocolate V-shaped marking on the wide end, soft white gradient at the bottom, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `deer-baby.png`

```
tiny fawn chibi muntjac, chestnut-red fur with small white flank dots, dark V face marking, huge dark liquid eyes, long wobbly legs, sitting in grass, rich chestnut-red fur, dark chocolate V-shaped face markings, white belly and throat, small antlers, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `deer-adult.png`

```
chibi Reeves's muntjac deer, sleek chestnut coat, dark V face markings, small upright antlers, big gentle eyes, graceful alert stance, rich chestnut-red fur, dark chocolate V-shaped face markings, white belly and throat, small antlers, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `deer-guardian.png`

```
chibi forest spirit muntjac, larger graceful evolved form, antlers grown into a glowing golden branch crown, chestnut fur shimmering amber, fireflies and flowers bloom around hooves, golden energy streams trail behind, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 台灣獼猴 `macaque` (已在系統裡)

**靈卵** → `macaque-egg.png`

```
shiny rounded egg, warm grey-brown base, soft salmon-pink blush on top half, gentle speckle pattern, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `macaque-baby.png`

```
tiny infant macaque chibi, grey-brown fluffy fur, big distinctive pink face, huge sparkling dark eyes, tiny grasping pink hands, clinging pose, warm grey-brown fur, distinctive soft salmon-pink face and ears, intelligent dark brown eyes, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `macaque-adult.png`

```
chibi Formosan macaque, compact round build, warm grey-brown fur, unmistakable pink face, bright intelligent eyes, seated thoughtful pose holding a little fruit, warm grey-brown fur, distinctive soft salmon-pink face and ears, intelligent dark brown eyes, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `macaque-guardian.png`

```
chibi sage monkey deity, larger wise evolved form, fur glowing silver-gold, pink face radiating warm light, third eye opening on forehead with white light, sacred peaches and scroll orbit it, flower storm surrounds body, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 台灣雲豹 `leopard` (已在系統裡)

**靈卵** → `leopard-egg.png`

```
shiny rounded egg, pale grey shell with dark cloud-shaped blotches, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `leopard-baby.png`

```
tiny newborn baby Formosan clouded leopard, pale tawny-grey fur with large dark cloud-shaped blotches, very long thick tail, long upper fangs that look cute, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `leopard-adult.png`

```
chibi young adult Formosan clouded leopard, pale tawny-grey fur with large dark cloud-shaped blotches, very long thick tail, long upper fangs that look cute, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `leopard-guardian.png`

```
chibi mythical evolved Formosan clouded leopard, pale tawny-grey fur with large dark cloud-shaped blotches, very long thick tail, long upper fangs that look cute, larger majestic legendary form, silver moon collar, misty mountain cloud energy, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 台灣長鬃山羊 `serow` (已在系統裡)

**靈卵** → `serow-egg.png`

```
shiny rounded egg, dark brown shell with a rocky cliff pattern, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `serow-baby.png`

```
tiny newborn baby Formosan serow, dark brown goat with short pointed black horns, shaggy mane on the neck, pale throat patch, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `serow-adult.png`

```
chibi young adult Formosan serow, dark brown goat with short pointed black horns, shaggy mane on the neck, pale throat patch, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `serow-guardian.png`

```
chibi mythical evolved Formosan serow, dark brown goat with short pointed black horns, shaggy mane on the neck, pale throat patch, larger majestic legendary form, golden horn caps, rocky cliff crystals and mountain wind, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 黑面琵鷺 `spoonbill` (已在系統裡) 🟦深藍底

**靈卵** → `spoonbill-egg.png`

```
shiny rounded egg, white shell with a black spoon-bill mark, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, plain solid deep navy blue background, no gradient, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `spoonbill-baby.png`

```
tiny newborn baby black-faced spoonbill, white feathers, black spoon-shaped bill and black face, golden-yellow crest in breeding season, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, plain solid deep navy blue background, no gradient, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `spoonbill-adult.png`

```
chibi young adult black-faced spoonbill, white feathers, black spoon-shaped bill and black face, golden-yellow crest in breeding season, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, plain solid deep navy blue background, no gradient, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `spoonbill-guardian.png`

```
chibi mythical evolved black-faced spoonbill, white feathers, black spoon-shaped bill and black face, golden-yellow crest in breeding season, larger majestic legendary form, golden crest crown, wetland water ripples and sunset glow, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, plain solid deep navy blue background, no gradient, --ar 1:1 --niji 6
```

### 台灣白海豚 `dolphin` (已在系統裡) 🟦深藍底

**靈卵** → `dolphin-egg.png`

```
shiny rounded egg, pink pearl shell with speckles, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, plain solid deep navy blue background, no gradient, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `dolphin-baby.png`

```
tiny newborn baby Taiwanese humpback dolphin, pastel pink and white skin with small grey speckles, friendly smile, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, plain solid deep navy blue background, no gradient, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `dolphin-adult.png`

```
chibi young adult Taiwanese humpback dolphin, pastel pink and white skin with small grey speckles, friendly smile, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, plain solid deep navy blue background, no gradient, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `dolphin-guardian.png`

```
chibi mythical evolved Taiwanese humpback dolphin, pastel pink and white skin with small grey speckles, friendly smile, larger majestic legendary form, pearl tiara, sparkling ocean wave splash, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, plain solid deep navy blue background, no gradient, --ar 1:1 --niji 6
```

---

## 中國神話

### 麒麟 `qilin` (已在系統裡)

**靈卵** → `qilin-egg.png`

```
shiny rounded egg, ivory shell with gold auspicious-cloud (xiangyun) bands, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `qilin-baby.png`

```
tiny newborn baby Chinese qilin, deer-like body covered in small golden-orange scales, one short antler-horn, flowing cream mane, flame-tipped tail, small hooves, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `qilin-adult.png`

```
chibi young adult Chinese qilin, deer-like body covered in small golden-orange scales, one short antler-horn, flowing cream mane, flame-tipped tail, small hooves, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `qilin-guardian.png`

```
chibi mythical evolved Chinese qilin, deer-like body covered in small golden-orange scales, one short antler-horn, flowing cream mane, flame-tipped tail, small hooves, larger majestic legendary form, red-and-gold ceremonial armor, holy golden clouds and soft flames, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 鳳凰 `fenghuang` (已在系統裡)

**靈卵** → `fenghuang-egg.png`

```
shiny rounded egg, red lacquer shell with gold flame-feather pattern, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `fenghuang-baby.png`

```
tiny newborn baby Chinese fenghuang phoenix chick, crimson and gold plumage, three-feather crest, long tail feathers with orange and violet eye-spots, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `fenghuang-adult.png`

```
chibi young adult Chinese fenghuang phoenix chick, crimson and gold plumage, three-feather crest, long tail feathers with orange and violet eye-spots, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `fenghuang-guardian.png`

```
chibi mythical evolved Chinese fenghuang phoenix chick, crimson and gold plumage, three-feather crest, long tail feathers with orange and violet eye-spots, larger majestic legendary form, golden feather crown, rising sunfire wings, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 貔貅 `pixiu` (已在系統裡)

**靈卵** → `pixiu-egg.png`

```
shiny rounded egg, black shell with a gold ancient-coin pattern, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `pixiu-baby.png`

```
tiny newborn baby Chinese pixiu, plump lion-like body, two small curled horns, curly mane, stubby wings on the back, round belly, deep indigo fur with gold accents, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `pixiu-adult.png`

```
chibi young adult Chinese pixiu, plump lion-like body, two small curled horns, curly mane, stubby wings on the back, round belly, deep indigo fur with gold accents, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `pixiu-guardian.png`

```
chibi mythical evolved Chinese pixiu, plump lion-like body, two small curled horns, curly mane, stubby wings on the back, round belly, deep indigo fur with gold accents, larger majestic legendary form, gold coins orbiting around it, gold chest armor, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 九尾狐 `ninetail` (已在系統裡) 🟦深藍底

**靈卵** → `ninetail-egg.png`

```
shiny rounded egg, pearl-white shell with violet fox-fire pattern, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, plain solid deep navy blue background, no gradient, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `ninetail-baby.png`

```
tiny newborn baby Chinese nine-tailed fox, snow-white fur with pink-violet tips, 3 fluffy tails, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, plain solid deep navy blue background, no gradient, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `ninetail-adult.png`

```
chibi young adult Chinese nine-tailed fox, snow-white fur with pink-violet tips, 6 fluffy tails, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, plain solid deep navy blue background, no gradient, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `ninetail-guardian.png`

```
chibi mythical evolved Chinese nine-tailed fox, snow-white fur with pink-violet tips, 9 fluffy tails, larger majestic legendary form, nine fanned-out tails, floating blue-violet foxfire orbs, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, plain solid deep navy blue background, no gradient, --ar 1:1 --niji 6
```

### 白澤 `baize` (已在系統裡) 🟦深藍底

**靈卵** → `baize-egg.png`

```
shiny rounded egg, white jade-like shell with a gold cloud scroll pattern, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, plain solid deep navy blue background, no gradient, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `baize-baby.png`

```
tiny newborn baby Chinese baize, wise white lion-goat creature, two curled pale-gold horns, flowing white mane, a small third-eye mark on the forehead, gentle scholarly look, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, plain solid deep navy blue background, no gradient, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `baize-adult.png`

```
chibi young adult Chinese baize, wise white lion-goat creature, two curled pale-gold horns, flowing white mane, a small third-eye mark on the forehead, gentle scholarly look, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, plain solid deep navy blue background, no gradient, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `baize-guardian.png`

```
chibi mythical evolved Chinese baize, wise white lion-goat creature, two curled pale-gold horns, flowing white mane, a small third-eye mark on the forehead, gentle scholarly look, larger majestic legendary form, floating ancient bamboo scrolls, golden wisdom light, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, plain solid deep navy blue background, no gradient, --ar 1:1 --niji 6
```

### 獬豸 `xiezhi` (已在系統裡)

**靈卵** → `xiezhi-egg.png`

```
shiny rounded egg, dark blue shell with a gold scales-of-justice emblem, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `xiezhi-baby.png`

```
tiny newborn baby Chinese xiezhi, goat-like beast of justice, single straight horn, dark blue fur, cream beard and belly, determined eyes, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `xiezhi-adult.png`

```
chibi young adult Chinese xiezhi, goat-like beast of justice, single straight horn, dark blue fur, cream beard and belly, determined eyes, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `xiezhi-guardian.png`

```
chibi mythical evolved Chinese xiezhi, goat-like beast of justice, single straight horn, dark blue fur, cream beard and belly, determined eyes, larger majestic legendary form, golden judge's breastplate, shining horn, scales-of-justice light, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 年獸 `nian` (已在系統裡)

**靈卵** → `nian-egg.png`

```
shiny rounded egg, red shell with gold paper-cut pattern, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `nian-baby.png`

```
tiny newborn baby Chinese Nian beast, round red lion-like body, single short horn, fluffy golden mane, big toothy grin, not scary, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `nian-adult.png`

```
chibi young adult Chinese Nian beast, round red lion-like body, single short horn, fluffy golden mane, big toothy grin, not scary, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `nian-guardian.png`

```
chibi mythical evolved Chinese Nian beast, round red lion-like body, single short horn, fluffy golden mane, big toothy grin, not scary, larger majestic legendary form, gold Lunar New Year ornaments, red lanterns and firecracker sparkles, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 玄武 `xuanwu` (已在系統裡)

**靈卵** → `xuanwu-egg.png`

```
shiny rounded egg, dark navy shell with a gold hexagon tortoise-shell pattern, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `xuanwu-baby.png`

```
tiny newborn baby Chinese xuanwu, small black-tortoise with a dark navy shell carved with gold patterns, a little friendly blue snake coiled around the shell, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `xuanwu-adult.png`

```
chibi young adult Chinese xuanwu, small black-tortoise with a dark navy shell carved with gold patterns, a little friendly blue snake coiled around the shell, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `xuanwu-guardian.png`

```
chibi mythical evolved Chinese xuanwu, small black-tortoise with a dark navy shell carved with gold patterns, a little friendly blue snake coiled around the shell, larger majestic legendary form, golden shell armor, swirling dark-blue water and rune circle, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 青龍 `qinglong` (已在系統裡)

**靈卵** → `qinglong-egg.png`

```
shiny rounded egg, azure shell with gold cloud scrolls, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `qinglong-baby.png`

```
tiny newborn baby Chinese azure dragon, long serpentine body with sky-blue and deep-blue scales, cream belly, small antlers, flowing white whiskers and mane, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `qinglong-adult.png`

```
chibi young adult Chinese azure dragon, long serpentine body with sky-blue and deep-blue scales, cream belly, small antlers, flowing white whiskers and mane, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `qinglong-guardian.png`

```
chibi mythical evolved Chinese azure dragon, long serpentine body with sky-blue and deep-blue scales, cream belly, small antlers, flowing white whiskers and mane, larger majestic legendary form, gold dragon pearl, swirling azure clouds and rain, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 白虎 `baihu` (已在系統裡) 🟦深藍底

**靈卵** → `baihu-egg.png`

```
shiny rounded egg, white shell with grey tiger stripes, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, plain solid deep navy blue background, no gradient, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `baihu-baby.png`

```
tiny newborn baby Chinese white tiger cub, snow-white fur with soft grey stripes, the character 王 shaped stripes on the forehead, sky-blue eyes, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, plain solid deep navy blue background, no gradient, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `baihu-adult.png`

```
chibi young adult Chinese white tiger cub, snow-white fur with soft grey stripes, the character 王 shaped stripes on the forehead, sky-blue eyes, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, plain solid deep navy blue background, no gradient, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `baihu-guardian.png`

```
chibi mythical evolved Chinese white tiger cub, snow-white fur with soft grey stripes, the character 王 shaped stripes on the forehead, sky-blue eyes, larger majestic legendary form, silver-gold general's armor, autumn west-wind and metal glints, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, plain solid deep navy blue background, no gradient, --ar 1:1 --niji 6
```

### 朱雀 `zhuque` (已在系統裡)

**靈卵** → `zhuque-egg.png`

```
shiny rounded egg, vermilion shell with gold flame and star pattern, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `zhuque-baby.png`

```
tiny newborn baby Chinese vermilion bird, sleek vermilion-red plumage, golden flame-shaped tail plumes, a small star mark on the forehead, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `zhuque-adult.png`

```
chibi young adult Chinese vermilion bird, sleek vermilion-red plumage, golden flame-shaped tail plumes, a small star mark on the forehead, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `zhuque-guardian.png`

```
chibi mythical evolved Chinese vermilion bird, sleek vermilion-red plumage, golden flame-shaped tail plumes, a small star mark on the forehead, larger majestic legendary form, southern star constellation, blazing vermilion flames, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 鯤鵬 `kunpeng` (已在系統裡)

**靈卵** → `kunpeng-egg.png`

```
shiny rounded egg, deep-ocean blue shell with wave pattern, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `kunpeng-baby.png`

```
tiny newborn baby Chinese kun, a small round deep-blue whale fish, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `kunpeng-adult.png`

```
chibi young adult Chinese kun, a deep-blue whale fish starting to grow small bird-like fin-wings, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `kunpeng-guardian.png`

```
chibi mythical evolved Chinese peng, the kun whale transformed into a giant blue-gold roc bird with a whale-like tail fin, larger majestic legendary form, huge blue-gold roc wings, sea and sky splitting wind, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

---

## 希臘神話

### 天馬 `pegasus` (已在系統裡) 🟦深藍底

**靈卵** → `pegasus-egg.png`

```
shiny rounded egg, sky-blue shell with white feather pattern and a gold laurel band, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, plain solid deep navy blue background, no gradient, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `pegasus-baby.png`

```
tiny newborn baby Pegasus, white pony with feathered wings, sky-blue mane and tail, golden hooves, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, plain solid deep navy blue background, no gradient, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `pegasus-adult.png`

```
chibi young adult Pegasus, white pony with feathered wings, sky-blue mane and tail, golden hooves, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, plain solid deep navy blue background, no gradient, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `pegasus-guardian.png`

```
chibi mythical evolved Pegasus, white pony with feathered wings, sky-blue mane and tail, golden hooves, larger majestic legendary form, Greek golden laurel crown, bronze chest plate, wind and starlight, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, plain solid deep navy blue background, no gradient, --ar 1:1 --niji 6
```

### 雅典娜的貓頭鷹 `owl` (已在系統裡)

**靈卵** → `owl-egg.png`

```
shiny rounded egg, cocoa-brown shell with cream spots and a small gold olive-branch pattern, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `owl-baby.png`

```
tiny newborn baby Athena's little owl, one single owl, soft cocoa-brown feathers with cream spots, big round golden eyes, small ear tufts, tiny olive leaf on its head, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `owl-adult.png`

```
chibi young adult Athena's little owl, one single owl, soft cocoa-brown feathers with cream spots, big round golden eyes, small ear tufts, olive-leaf crown, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `owl-guardian.png`

```
chibi mythical evolved Athena's little owl, one single owl, soft cocoa-brown feathers with cream spots, big round golden eyes, small ear tufts, small bronze Greek helmet with a crest, golden olive branch, glowing moon and wisdom runes, larger majestic legendary form, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 獅鷲 `griffin` (已在系統裡)

**靈卵** → `griffin-egg.png`

```
shiny rounded egg, golden-brown shell with a Greek meander key band, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `griffin-baby.png`

```
tiny newborn baby Griffin, eagle head and wings with golden-brown feathers, lion body with sandy fur, white feathered chest, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `griffin-adult.png`

```
chibi young adult Griffin, eagle head and wings with golden-brown feathers, lion body with sandy fur, white feathered chest, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `griffin-guardian.png`

```
chibi mythical evolved Griffin, eagle head and wings with golden-brown feathers, lion body with sandy fur, white feathered chest, larger majestic legendary form, bronze Greek armor, golden sun-ray energy, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 海馬駒 `hippocampus` (已在系統裡)

**靈卵** → `hippocampus-egg.png`

```
shiny rounded egg, pearlescent blue shell with a wave pattern, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `hippocampus-baby.png`

```
tiny newborn baby Hippocampus, pony front half with fin-shaped mane, curled fish tail with deep-blue scales, coral-pink fins, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `hippocampus-adult.png`

```
chibi young adult Hippocampus, pony front half with fin-shaped mane, curled fish tail with deep-blue scales, coral-pink fins, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `hippocampus-guardian.png`

```
chibi mythical evolved Hippocampus, pony front half with fin-shaped mane, curled fish tail with deep-blue scales, coral-pink fins, larger majestic legendary form, Poseidon trident emblem, swirling water and bubbles, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 奇美拉 `chimera` (已在系統裡)

**靈卵** → `chimera-egg.png`

```
shiny rounded egg, orange shell with three small colored star marks, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `chimera-baby.png`

```
tiny newborn baby Chimera, cute lion cub with an orange mane and only one head, small curled goat horns on its head, a purple scaly snake-patterned tail with an arrow-shaped tip, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `chimera-adult.png`

```
chibi young adult Chimera, cute lion cub with an orange mane and only one head, small curled goat horns on its head, a purple scaly snake-patterned tail with an arrow-shaped tip, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `chimera-guardian.png`

```
chibi mythical evolved Chimera, cute lion cub with an orange mane and only one head, small curled goat horns on its head, a purple scaly snake-patterned tail with an arrow-shaped tip, larger majestic legendary form, bronze Greek armor, three-colored flame aura (orange, white, purple), cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 斯芬克斯 `sphinx` (已在系統裡)

**靈卵** → `sphinx-egg.png`

```
shiny rounded egg, sandy gold shell with a blue riddle-glyph band, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `sphinx-baby.png`

```
tiny newborn baby Sphinx as a sandy lion-cat with eagle wings, blue-and-gold striped headdress, calm clever eyes, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `sphinx-adult.png`

```
chibi young adult Sphinx as a sandy lion-cat with eagle wings, blue-and-gold striped headdress, calm clever eyes, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `sphinx-guardian.png`

```
chibi mythical evolved Sphinx as a sandy lion-cat with eagle wings, blue-and-gold striped headdress, calm clever eyes, larger majestic legendary form, golden headdress and collar, floating riddle runes, desert sun glow, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 厄律曼托斯野豬 `boar` (已在系統裡)

**靈卵** → `boar-egg.png`

```
shiny rounded egg, chestnut-brown shell with a white snowy mountain-peak pattern, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `boar-baby.png`

```
tiny newborn baby Erymanthian boar as a cute round little boar, one single head, chestnut-brown bristly fur, white snow-cap patch on its forehead and white socks, tiny tusk nubs, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `boar-adult.png`

```
chibi young adult Erymanthian boar as a cute round little boar, one single head, chestnut-brown bristly fur, white snow-cap patch on its forehead and white socks, small ivory tusks, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `boar-guardian.png`

```
chibi mythical evolved Erymanthian boar as a cute round little boar, one single head, chestnut-brown bristly fur, white snow-cap patch on its forehead and white socks, big ivory tusks, bronze Greek armor plates, swirling snowflakes and mountain wind, larger majestic legendary form, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 金羊 `goldenram` (已在系統裡) 🟦深藍底

**靈卵** → `goldenram-egg.png`

```
shiny rounded egg, shimmering gold fleece-textured shell, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, plain solid deep navy blue background, no gradient, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `goldenram-baby.png`

```
tiny newborn baby Chrysomallos the golden ram, fluffy shimmering golden fleece, curled horns, small white feathered wings, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, plain solid deep navy blue background, no gradient, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `goldenram-adult.png`

```
chibi young adult Chrysomallos the golden ram, fluffy shimmering golden fleece, curled horns, small white feathered wings, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, plain solid deep navy blue background, no gradient, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `goldenram-guardian.png`

```
chibi mythical evolved Chrysomallos the golden ram, fluffy shimmering golden fleece, curled horns, small white feathered wings, larger majestic legendary form, Greek laurel crown, radiant golden fleece light, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, plain solid deep navy blue background, no gradient, --ar 1:1 --niji 6
```

### 涅墨亞獅 `nemean` (已在系統裡)

**靈卵** → `nemean-egg.png`

```
shiny rounded egg, gleaming golden shell, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `nemean-baby.png`

```
tiny newborn baby Nemean lion cub, golden fur that shines like metal, thick fluffy mane, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `nemean-adult.png`

```
chibi young adult Nemean lion cub, golden fur that shines like metal, thick fluffy mane, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `nemean-guardian.png`

```
chibi mythical evolved Nemean lion cub, golden fur that shines like metal, thick fluffy mane, larger majestic legendary form, invincible golden pelt cloak, sun-bronze aura, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 刻律涅亞金角鹿 `hind` (已在系統裡)

**靈卵** → `hind-egg.png`

```
shiny rounded egg, fawn shell with golden leaf-vine pattern, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `hind-baby.png`

```
tiny newborn baby Ceryneian hind, graceful fawn with golden antlers and bronze hooves, soft fawn coat with white spots, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `hind-adult.png`

```
chibi young adult Ceryneian hind, graceful fawn with golden antlers and bronze hooves, soft fawn coat with white spots, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `hind-guardian.png`

```
chibi mythical evolved Ceryneian hind, graceful fawn with golden antlers and bronze hooves, soft fawn coat with white spots, larger majestic legendary form, Artemis silver moon bow emblem, moonlight and wind, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 斯廷法利斯銅鳥 `stymphalian` (已在系統裡)

**靈卵** → `stymphalian-egg.png`

```
shiny rounded egg, bronze metallic shell with feather pattern, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `stymphalian-baby.png`

```
tiny newborn baby Stymphalian bird as a cute bronze-feathered bird, shiny metallic bronze plumage, sharp feather tips, friendly, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `stymphalian-adult.png`

```
chibi young adult Stymphalian bird as a cute bronze-feathered bird, shiny metallic bronze plumage, sharp feather tips, friendly, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `stymphalian-guardian.png`

```
chibi mythical evolved Stymphalian bird as a cute bronze-feathered bird, shiny metallic bronze plumage, sharp feather tips, friendly, larger majestic legendary form, bronze feather storm, metal sparks, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 赫拉的孔雀 `argus` (已在系統裡)

**靈卵** → `argus-egg.png`

```
shiny rounded egg, royal blue shell with violet and gold peacock-feather ring pattern, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `argus-baby.png`

```
tiny newborn baby Hera's peacock chick, royal blue body, long tail with eye-spots in violet, gold and blue (no green), soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `argus-adult.png`

```
chibi young adult Hera's peacock chick, royal blue body, long tail with eye-spots in violet, gold and blue (no green), grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `argus-guardian.png`

```
chibi mythical evolved Hera's peacock chick, royal blue body, long tail with eye-spots in violet, gold and blue (no green), larger majestic legendary form, fanned peacock tail with glowing eyes, Hera's gold diadem, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

---

## 歐美神話/傳說

### 獨角獸 `unicorn` (已在系統裡) 🟦深藍底

**靈卵** → `unicorn-egg.png`

```
shiny rounded egg, pearl shell with a pastel rainbow swirl, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, plain solid deep navy blue background, no gradient, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `unicorn-baby.png`

```
tiny newborn baby Unicorn, white pony, spiral golden horn, pastel rainbow mane in pink, lavender and sky blue, golden hooves, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, plain solid deep navy blue background, no gradient, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `unicorn-adult.png`

```
chibi young adult Unicorn, white pony, spiral golden horn, pastel rainbow mane in pink, lavender and sky blue, golden hooves, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, plain solid deep navy blue background, no gradient, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `unicorn-guardian.png`

```
chibi mythical evolved Unicorn, white pony, spiral golden horn, pastel rainbow mane in pink, lavender and sky blue, golden hooves, larger majestic legendary form, silver knight barding, rainbow starlight, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, plain solid deep navy blue background, no gradient, --ar 1:1 --niji 6
```

### 西方龍 `dragon` (已在系統裡)

**靈卵** → `dragon-egg.png`

```
shiny rounded egg, crimson shell with a dark red scale texture, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `dragon-baby.png`

```
tiny newborn baby European dragon, red scales, cream belly plates, bat-like wings, two small horns, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `dragon-adult.png`

```
chibi young adult European dragon, red scales, cream belly plates, bat-like wings, two small horns, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `dragon-guardian.png`

```
chibi mythical evolved European dragon, red scales, cream belly plates, bat-like wings, two small horns, larger majestic legendary form, gold-trimmed knight armor, fire breath, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 克拉肯 `kraken` (已在系統裡)

**靈卵** → `kraken-egg.png`

```
shiny rounded egg, deep-sea indigo shell with glowing blue dots, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `kraken-baby.png`

```
tiny newborn baby Kraken as a cute round octopus, deep violet skin, pink suckers, eight curly tentacles, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `kraken-adult.png`

```
chibi young adult Kraken as a cute round octopus, deep violet skin, pink suckers, eight curly tentacles, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `kraken-guardian.png`

```
chibi mythical evolved Kraken as a cute round octopus, deep violet skin, pink suckers, eight curly tentacles, larger majestic legendary form, gold anchor emblem, swirling ocean whirlpool, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 鹿角兔 `jackalope` (已在系統裡)

**靈卵** → `jackalope-egg.png`

```
shiny rounded egg, sandy shell with a branching twig pattern, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `jackalope-baby.png`

```
tiny newborn baby Jackalope, fluffy tan rabbit with small antelope antlers, white cotton tail, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `jackalope-adult.png`

```
chibi young adult Jackalope, fluffy tan rabbit with small antelope antlers, white cotton tail, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `jackalope-guardian.png`

```
chibi mythical evolved Jackalope, fluffy tan rabbit with small antelope antlers, white cotton tail, larger majestic legendary form, glowing silver antlers, moonlight and stardust, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 尼斯水怪 `nessie` (已在系統裡)

**靈卵** → `nessie-egg.png`

```
shiny rounded egg, misty blue-grey shell with lake ripple lines, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `nessie-baby.png`

```
tiny newborn baby Loch Ness monster, cute plesiosaur with long neck, dusty blue-grey skin, lighter belly, little flippers, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `nessie-adult.png`

```
chibi young adult Loch Ness monster, cute plesiosaur with long neck, dusty blue-grey skin, lighter belly, little flippers, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `nessie-guardian.png`

```
chibi mythical evolved Loch Ness monster, cute plesiosaur with long neck, dusty blue-grey skin, lighter belly, little flippers, larger majestic legendary form, tartan sash with gold brooch, swirling misty lake water, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 卡邦克爾 `carbuncle` (已在系統裡)

**靈卵** → `carbuncle-egg.png`

```
shiny rounded egg, cream shell with a red gem set in the middle, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `carbuncle-baby.png`

```
tiny newborn baby Carbuncle, small fox-squirrel creature with lavender-cream fur, long fluffy tail, a bright red gem on its forehead, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `carbuncle-adult.png`

```
chibi young adult Carbuncle, small fox-squirrel creature with lavender-cream fur, long fluffy tail, a bright red gem on its forehead, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `carbuncle-guardian.png`

```
chibi mythical evolved Carbuncle, small fox-squirrel creature with lavender-cream fur, long fluffy tail, a bright red gem on its forehead, larger majestic legendary form, the forehead gem glowing, ruby light and floating crystal shards, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 大腳怪 `bigfoot` (已在系統裡)

**靈卵** → `bigfoot-egg.png`

```
shiny rounded egg, brown shell with a pine-forest silhouette band, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `bigfoot-baby.png`

```
tiny newborn baby Bigfoot (Sasquatch), shaggy brown fur, huge furry feet, gentle shy smile, empty hands, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `bigfoot-adult.png`

```
chibi young adult Bigfoot (Sasquatch), shaggy brown fur, huge furry feet, gentle shy smile, empty hands, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `bigfoot-guardian.png`

```
chibi mythical evolved Bigfoot (Sasquatch), shaggy brown fur, huge furry feet, gentle shy smile, empty hands, larger majestic legendary form, gold leaf-shaped (not green) forest ornaments, autumn leaves swirling in orange and gold, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 雞蛇 `cockatrice` (已在系統裡)

**靈卵** → `cockatrice-egg.png`

```
shiny rounded egg, orange shell with red flame pattern, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `cockatrice-baby.png`

```
tiny newborn baby Cockatrice, rooster chick with red comb, orange-gold feathers, small bat-like wings, curly purple serpent tail, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `cockatrice-adult.png`

```
chibi young adult Cockatrice, rooster chick with red comb, orange-gold feathers, small bat-like wings, curly purple serpent tail, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `cockatrice-guardian.png`

```
chibi mythical evolved Cockatrice, rooster chick with red comb, orange-gold feathers, small bat-like wings, curly purple serpent tail, larger majestic legendary form, knight crest helmet, sunrise light and feather sparks, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 精靈龍 `faerie` (已在系統裡)

**靈卵** → `faerie-egg.png`

```
shiny rounded egg, lilac shell with shimmering pastel swirl pattern, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `faerie-baby.png`

```
tiny newborn baby faerie dragon, tiny pastel lilac dragon with butterfly wings, sparkly antennae, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `faerie-adult.png`

```
chibi young adult faerie dragon, tiny pastel lilac dragon with butterfly wings, sparkly antennae, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `faerie-guardian.png`

```
chibi mythical evolved faerie dragon, tiny pastel lilac dragon with butterfly wings, sparkly antennae, larger majestic legendary form, glittering fairy dust and a flower-petal crown, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 塞爾凱 `selkie` (已在系統裡)

**靈卵** → `selkie-egg.png`

```
shiny rounded egg, grey shell with sea-foam pattern, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `selkie-baby.png`

```
tiny newborn baby selkie, cute grey seal pup with big dark eyes, a shimmering silver seal-skin cape, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `selkie-adult.png`

```
chibi young adult selkie, cute grey seal pup with big dark eyes, a shimmering silver seal-skin cape, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `selkie-guardian.png`

```
chibi mythical evolved selkie, cute grey seal pup with big dark eyes, a shimmering silver seal-skin cape, larger majestic legendary form, moonlit sea, silver seal-skin cape glowing, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 石像鬼 `gargoyle` (已在系統裡)

**靈卵** → `gargoyle-egg.png`

```
shiny rounded egg, stone-grey shell with carved cathedral pattern, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `gargoyle-baby.png`

```
tiny newborn baby gargoyle, cute small stone-grey winged imp with tiny horns, perched like a statue, friendly, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `gargoyle-adult.png`

```
chibi young adult gargoyle, cute small stone-grey winged imp with tiny horns, perched like a statue, friendly, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `gargoyle-guardian.png`

```
chibi mythical evolved gargoyle, cute small stone-grey winged imp with tiny horns, perched like a statue, friendly, larger majestic legendary form, stained-glass light rays, stone wings opening, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 凱爾派 `kelpie` (已在系統裡)

**靈卵** → `kelpie-egg.png`

```
shiny rounded egg, indigo shell with water ripple, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `kelpie-baby.png`

```
tiny newborn baby kelpie, water horse with deep indigo coat, flowing water-like mane in blue and white, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `kelpie-adult.png`

```
chibi young adult kelpie, water horse with deep indigo coat, flowing water-like mane in blue and white, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `kelpie-guardian.png`

```
chibi mythical evolved kelpie, water horse with deep indigo coat, flowing water-like mane in blue and white, larger majestic legendary form, rushing loch water and mist, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

---

## 克蘇魯神話

### 克蘇魯 `cthulhu` (已在系統裡)

**靈卵** → `cthulhu-egg.png`

```
shiny rounded egg, deep teal shell with a small gold spiral sigil, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `cthulhu-baby.png`

```
tiny newborn baby baby Cthulhu, cute and friendly not scary, round teal-blue head with short face tentacles, tiny bat-like purple wings, chubby body, big sparkly eyes, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `cthulhu-adult.png`

```
chibi young adult baby Cthulhu, cute and friendly not scary, round teal-blue head with short face tentacles, tiny bat-like purple wings, chubby body, big sparkly eyes, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `cthulhu-guardian.png`

```
chibi mythical evolved baby Cthulhu, cute and friendly not scary, round teal-blue head with short face tentacles, tiny bat-like purple wings, chubby body, big sparkly eyes, larger majestic legendary form, ancient gold crown and runic ornaments, deep-sea whirlpool and starry abyss glow, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 修格斯 `shoggoth` (已在系統裡)

**靈卵** → `shoggoth-egg.png`

```
shiny rounded egg, glossy black shell with rainbow oil-slick swirl, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `shoggoth-baby.png`

```
tiny newborn baby Shoggoth as a cute friendly blob slime, iridescent black-purple jelly body with rainbow sheen, many little round blinking eyes, happy, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `shoggoth-adult.png`

```
chibi young adult Shoggoth as a cute friendly blob slime, iridescent black-purple jelly body with rainbow sheen, many little round blinking eyes, happy, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `shoggoth-guardian.png`

```
chibi mythical evolved Shoggoth as a cute friendly blob slime, iridescent black-purple jelly body with rainbow sheen, many little round blinking eyes, happy, larger majestic legendary form, gold rings floating around it, rainbow bubble energy, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 深潛者 `deepone` (已在系統裡)

**靈卵** → `deepone-egg.png`

```
shiny rounded egg, pearly blue shell with scale pattern, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `deepone-baby.png`

```
tiny newborn baby Deep One as a cute friendly little fish-folk, blue-grey scales, big round fish eyes, fin ears, webbed hands, gill frills, not scary, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `deepone-adult.png`

```
chibi young adult Deep One as a cute friendly little fish-folk, blue-grey scales, big round fish eyes, fin ears, webbed hands, gill frills, not scary, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `deepone-guardian.png`

```
chibi mythical evolved Deep One as a cute friendly little fish-folk, blue-grey scales, big round fish eyes, fin ears, webbed hands, gill frills, not scary, larger majestic legendary form, coral-gold tiara and shell armor, rising bubbles and ocean light, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 米戈 `migo` (已在系統裡)

**靈卵** → `migo-egg.png`

```
shiny rounded egg, pink speckled shell with a mushroom spot pattern, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `migo-baby.png`

```
tiny newborn baby Mi-Go as a cute friendly fungus-crab alien, pink-coral shell body, mushroom-cap head that glows softly, translucent membrane wings, small pincers, not scary, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `migo-adult.png`

```
chibi young adult Mi-Go as a cute friendly fungus-crab alien, pink-coral shell body, mushroom-cap head that glows softly, translucent membrane wings, small pincers, not scary, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `migo-guardian.png`

```
chibi mythical evolved Mi-Go as a cute friendly fungus-crab alien, pink-coral shell body, mushroom-cap head that glows softly, translucent membrane wings, small pincers, not scary, larger majestic legendary form, silver space gear, floating crystal cylinders, cosmic glow, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 古老者 `elderthing` (已在系統裡)

**靈卵** → `elderthing-egg.png`

```
shiny rounded egg, lavender shell with a five-pointed star crest, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `elderthing-baby.png`

```
tiny newborn baby Elder Thing as a cute friendly barrel-shaped creature, lavender-grey ridged body, starfish-shaped head with little eyes on each tip, folded fan wings, not scary, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `elderthing-adult.png`

```
chibi young adult Elder Thing as a cute friendly barrel-shaped creature, lavender-grey ridged body, starfish-shaped head with little eyes on each tip, folded fan wings, not scary, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `elderthing-guardian.png`

```
chibi mythical evolved Elder Thing as a cute friendly barrel-shaped creature, lavender-grey ridged body, starfish-shaped head with little eyes on each tip, folded fan wings, not scary, larger majestic legendary form, Antarctic ice-crystal armor, aurora light in blue and violet, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 夜魘 `nightgaunt` (已在系統裡)

**靈卵** → `nightgaunt-egg.png`

```
shiny rounded egg, matte black shell with two tiny glowing violet star dots, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `nightgaunt-baby.png`

```
tiny newborn baby Nightgaunt as a cute friendly shadow bat-imp, smooth black body, small curved horns, bat wings, tail, a smiling face with two glowing round eyes (not faceless), not scary, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `nightgaunt-adult.png`

```
chibi young adult Nightgaunt as a cute friendly shadow bat-imp, smooth black body, small curved horns, bat wings, tail, a smiling face with two glowing round eyes (not faceless), not scary, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `nightgaunt-guardian.png`

```
chibi mythical evolved Nightgaunt as a cute friendly shadow bat-imp, smooth black body, small curved horns, bat wings, tail, a smiling face with two glowing round eyes (not faceless), not scary, larger majestic legendary form, silver crescent moon emblem, night clouds and starlight, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 伊斯人 `yith` (已在系統裡)

**靈卵** → `yith-egg.png`

```
shiny rounded egg, cream cone-striped shell, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `yith-baby.png`

```
tiny newborn baby Great Race of Yith as a cute friendly cone-shaped creature, cream ridged cone body, two little claw arms, one stalk with a big round eye, a small trumpet-flower tail stalk, not scary, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `yith-adult.png`

```
chibi young adult Great Race of Yith as a cute friendly cone-shaped creature, cream ridged cone body, two little claw arms, one stalk with a big round eye, a small trumpet-flower tail stalk, not scary, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `yith-guardian.png`

```
chibi mythical evolved Great Race of Yith as a cute friendly cone-shaped creature, cream ridged cone body, two little claw arms, one stalk with a big round eye, a small trumpet-flower tail stalk, not scary, larger majestic legendary form, floating golden clocks and time-spiral runes, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 烏撒之貓 `ulthar` (已在系統裡)

**靈卵** → `ulthar-egg.png`

```
shiny rounded egg, black shell with a white star and moon pattern, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `ulthar-baby.png`

```
tiny newborn baby Cat of Ulthar, mysterious elegant black cat with a white star on the chest, glowing amber eyes, cute and friendly, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `ulthar-adult.png`

```
chibi young adult Cat of Ulthar, mysterious elegant black cat with a white star on the chest, glowing amber eyes, cute and friendly, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `ulthar-guardian.png`

```
chibi mythical evolved Cat of Ulthar, mysterious elegant black cat with a white star on the chest, glowing amber eyes, cute and friendly, larger majestic legendary form, moonlit dreamlands aura, floating star lanterns, silver collar with a moonstone, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 哈斯塔 `hastur` (已在系統裡)

**靈卵** → `hastur-egg.png`

```
shiny rounded egg, yellow shell with the yellow sign symbol, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `hastur-baby.png`

```
tiny newborn baby Hastur as a cute little creature wearing a big tattered yellow hooded cloak, only two glowing eyes and small tentacles peeking out, friendly not scary, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `hastur-adult.png`

```
chibi young adult Hastur as a cute little creature wearing a big tattered yellow hooded cloak, only two glowing eyes and small tentacles peeking out, friendly not scary, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `hastur-guardian.png`

```
chibi mythical evolved Hastur as a cute little creature wearing a big tattered yellow hooded cloak, only two glowing eyes and small tentacles peeking out, friendly not scary, larger majestic legendary form, golden yellow cloak flowing, mysterious star Aldebaran glow, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 拜亞基 `byakhee` (已在系統裡)

**靈卵** → `byakhee-egg.png`

```
shiny rounded egg, purple-grey shell with star dots, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `byakhee-baby.png`

```
tiny newborn baby Byakhee as a cute friendly winged star creature, mix of bat and bird, purple-grey body, star-shaped wing tips, not scary, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `byakhee-adult.png`

```
chibi young adult Byakhee as a cute friendly winged star creature, mix of bat and bird, purple-grey body, star-shaped wing tips, not scary, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `byakhee-guardian.png`

```
chibi mythical evolved Byakhee as a cute friendly winged star creature, mix of bat and bird, purple-grey body, star-shaped wing tips, not scary, larger majestic legendary form, flying across a starry void, cosmic wind, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 廷達羅斯獵犬 `tindalos` (已在系統裡)

**靈卵** → `tindalos-egg.png`

```
shiny rounded egg, angular crystal shell, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `tindalos-baby.png`

```
tiny newborn baby Hound of Tindalos as a cute angular crystal puppy, sharp geometric body made of blue-violet crystal facets, friendly, not scary, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `tindalos-adult.png`

```
chibi young adult Hound of Tindalos as a cute angular crystal puppy, sharp geometric body made of blue-violet crystal facets, friendly, not scary, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `tindalos-guardian.png`

```
chibi mythical evolved Hound of Tindalos as a cute angular crystal puppy, sharp geometric body made of blue-violet crystal facets, friendly, not scary, larger majestic legendary form, time-angle portal and geometric light, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 祖格 `zoog` (已在系統裡)

**靈卵** → `zoog-egg.png`

```
shiny rounded egg, small brown shell with a tree-hollow pattern, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `zoog-baby.png`

```
tiny newborn baby Zoog, tiny brown mouse-like dreamlands creature with a little tentacle snout, big curious eyes, lives in hollow trees, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `zoog-adult.png`

```
chibi young adult Zoog, tiny brown mouse-like dreamlands creature with a little tentacle snout, big curious eyes, lives in hollow trees, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `zoog-guardian.png`

```
chibi mythical evolved Zoog, tiny brown mouse-like dreamlands creature with a little tentacle snout, big curious eyes, lives in hollow trees, larger majestic legendary form, enchanted dream forest mushrooms (not green) and moonlight, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

---

## 北歐神話

### 芬里爾 `fenrir` (已在系統裡)

**靈卵** → `fenrir-egg.png`

```
shiny rounded egg, silver-grey shell with a Norse rune band, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `fenrir-baby.png`

```
tiny newborn baby Fenrir as a fluffy wolf pup, silver-grey fur, icy blue eyes, a broken rune-chain bracelet on one paw, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `fenrir-adult.png`

```
chibi young adult Fenrir as a fluffy wolf pup, silver-grey fur, icy blue eyes, a broken rune-chain bracelet on one paw, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `fenrir-guardian.png`

```
chibi mythical evolved Fenrir as a fluffy wolf pup, silver-grey fur, icy blue eyes, a broken rune-chain bracelet on one paw, larger majestic legendary form, Viking gold armor with knotwork, icy blue rune energy, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 斯雷普尼爾 `sleipnir` (已在系統裡)

**靈卵** → `sleipnir-egg.png`

```
shiny rounded egg, dapple-grey shell with an eight-spoke rune wheel, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `sleipnir-baby.png`

```
tiny newborn baby Sleipnir, Odin's pony with four sturdy legs and fluffy feathered hooves, a gold eight-spoke rune mark on its flank, dapple-grey coat, braided white mane with gold beads, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `sleipnir-adult.png`

```
chibi young adult Sleipnir, Odin's pony with four sturdy legs and fluffy feathered hooves, a gold eight-spoke rune mark on its flank, dapple-grey coat, braided white mane with gold beads, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `sleipnir-guardian.png`

```
chibi mythical evolved Sleipnir, Odin's pony with four sturdy legs and fluffy feathered hooves, a gold eight-spoke rune mark on its flank, dapple-grey coat, braided white mane with gold beads, larger majestic legendary form, gold Viking barding, storm-cloud and lightning speed lines, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 耶夢加得 `jormungandr` (已在系統裡)

**靈卵** → `jormungandr-egg.png`

```
shiny rounded egg, deep blue shell with a ring knotwork pattern, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `jormungandr-baby.png`

```
tiny newborn baby Jörmungandr as a cute sea serpent, deep blue scales, light-blue belly, small fin crest, coiled into a ring biting its own tail playfully, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `jormungandr-adult.png`

```
chibi young adult Jörmungandr as a cute sea serpent, deep blue scales, light-blue belly, small fin crest, coiled into a ring biting its own tail playfully, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `jormungandr-guardian.png`

```
chibi mythical evolved Jörmungandr as a cute sea serpent, deep blue scales, light-blue belly, small fin crest, coiled into a ring biting its own tail playfully, larger majestic legendary form, gold knotwork crown, giant ocean wave ring around it, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 拉塔托斯克 `ratatoskr` (已在系統裡)

**靈卵** → `ratatoskr-egg.png`

```
shiny rounded egg, red-brown shell with a tiny acorn and branch pattern, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `ratatoskr-baby.png`

```
tiny newborn baby Ratatoskr, energetic red squirrel, huge fluffy tail, a tiny rune scroll satchel, mischievous grin, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `ratatoskr-adult.png`

```
chibi young adult Ratatoskr, energetic red squirrel, huge fluffy tail, a tiny rune scroll satchel, mischievous grin, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `ratatoskr-guardian.png`

```
chibi mythical evolved Ratatoskr, energetic red squirrel, huge fluffy tail, a tiny rune scroll satchel, mischievous grin, larger majestic legendary form, glowing golden world-tree branch emblem (not green), message runes flying around, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 奧丁的渡鴉 `huginn` (已在系統裡)

**靈卵** → `huginn-egg.png`

```
shiny rounded egg, glossy black shell with two gold rune marks, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `huginn-baby.png`

```
tiny newborn baby Huginn, Odin's raven, one single chubby black raven, glossy blue-black feathers, a gold thought rune on its forehead and a silver memory rune on its chest, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `huginn-adult.png`

```
chibi young adult Huginn, Odin's raven, one single chubby black raven, glossy blue-black feathers, a gold thought rune on its forehead and a silver memory rune on its chest, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `huginn-guardian.png`

```
chibi mythical evolved Huginn, Odin's raven, one single chubby black raven, glossy blue-black feathers, a gold thought rune on its forehead and a silver memory rune on its chest, larger majestic legendary form, gold Viking helmets, swirling rune circle and silver light, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 索爾的山羊 `tanngrisnir` (已在系統裡) 🟦深藍底

**靈卵** → `tanngrisnir-egg.png`

```
shiny rounded egg, white shell with a small hammer emblem, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, plain solid deep navy blue background, no gradient, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `tanngrisnir-baby.png`

```
tiny newborn baby Thor's goat, fluffy white goat kid, curled bronze horns, a tiny hammer pendant, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, plain solid deep navy blue background, no gradient, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `tanngrisnir-adult.png`

```
chibi young adult Thor's goat, fluffy white goat kid, curled bronze horns, a tiny hammer pendant, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, plain solid deep navy blue background, no gradient, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `tanngrisnir-guardian.png`

```
chibi mythical evolved Thor's goat, fluffy white goat kid, curled bronze horns, a tiny hammer pendant, larger majestic legendary form, Thor-style winged helmet, crackling blue lightning, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, plain solid deep navy blue background, no gradient, --ar 1:1 --niji 6
```

### 尼德霍格 `nidhogg` (已在系統裡)

**靈卵** → `nidhogg-egg.png`

```
shiny rounded egg, dark purple shell with a root pattern, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `nidhogg-baby.png`

```
tiny newborn baby Níðhöggr as a cute dark dragon, deep purple scales, small curved horns, bat wings, gnawing a root playfully, not scary, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `nidhogg-adult.png`

```
chibi young adult Níðhöggr as a cute dark dragon, deep purple scales, small curved horns, bat wings, gnawing a root playfully, not scary, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `nidhogg-guardian.png`

```
chibi mythical evolved Níðhöggr as a cute dark dragon, deep purple scales, small curved horns, bat wings, gnawing a root playfully, not scary, larger majestic legendary form, gold knotwork armor, purple underworld mist, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 埃克休尼爾 `eikthyrnir` (已在系統裡) 🟦深藍底

**靈卵** → `eikthyrnir-egg.png`

```
shiny rounded egg, white shell with water-drop pattern, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, plain solid deep navy blue background, no gradient, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `eikthyrnir-baby.png`

```
tiny newborn baby Eikþyrnir, majestic white stag fawn, branching antlers with little water droplets dripping from the tips, soft blue spots, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, plain solid deep navy blue background, no gradient, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `eikthyrnir-adult.png`

```
chibi young adult Eikþyrnir, majestic white stag fawn, branching antlers with little water droplets dripping from the tips, soft blue spots, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, plain solid deep navy blue background, no gradient, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `eikthyrnir-guardian.png`

```
chibi mythical evolved Eikþyrnir, majestic white stag fawn, branching antlers with little water droplets dripping from the tips, soft blue spots, larger majestic legendary form, glowing silver antlers, flowing waterfall streams from the antlers, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, plain solid deep navy blue background, no gradient, --ar 1:1 --niji 6
```

### 古林博斯帝 `gullinbursti` (已在系統裡)

**靈卵** → `gullinbursti-egg.png`

```
shiny rounded egg, shining golden bristle-textured shell, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `gullinbursti-baby.png`

```
tiny newborn baby Gullinbursti, cute golden boar piglet with glowing golden bristles, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `gullinbursti-adult.png`

```
chibi young adult Gullinbursti, cute golden boar piglet with glowing golden bristles, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `gullinbursti-guardian.png`

```
chibi mythical evolved Gullinbursti, cute golden boar piglet with glowing golden bristles, larger majestic legendary form, golden bristles lighting the night, Viking gold harness, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 芙蕾雅的貓 `freyjacats` (已在系統裡)

**靈卵** → `freyjacats-egg.png`

```
shiny rounded egg, fluffy cream shell with two paw prints, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `freyjacats-baby.png`

```
tiny newborn baby Freyja's fluffy forest cat, one single cat, grey-blue fur with a cream face and chest, lynx-tufted ears, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `freyjacats-adult.png`

```
chibi young adult Freyja's fluffy forest cat, one single cat, grey-blue fur with a cream face and chest, lynx-tufted ears, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `freyjacats-guardian.png`

```
chibi mythical evolved Freyja's fluffy forest cat, one single cat, grey-blue fur with a cream face and chest, lynx-tufted ears, larger majestic legendary form, Freyja's golden chariot harness, amber and gold sparkles, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 奧德姆拉 `audhumla` (已在系統裡) 🟦深藍底

**靈卵** → `audhumla-egg.png`

```
shiny rounded egg, icy white shell with pale blue spots, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, plain solid deep navy blue background, no gradient, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `audhumla-baby.png`

```
tiny newborn baby Auðumbla, the primordial cow as a cute calf, white with pale blue patches, licking a block of salt ice, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, plain solid deep navy blue background, no gradient, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `audhumla-adult.png`

```
chibi young adult Auðumbla, the primordial cow as a cute calf, white with pale blue patches, licking a block of salt ice, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, plain solid deep navy blue background, no gradient, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `audhumla-guardian.png`

```
chibi mythical evolved Auðumbla, the primordial cow as a cute calf, white with pale blue patches, licking a block of salt ice, larger majestic legendary form, glacier ice and milky rivers of light, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, plain solid deep navy blue background, no gradient, --ar 1:1 --niji 6
```

### 維德佛尼爾 `vidofnir` (已在系統裡)

**靈卵** → `vidofnir-egg.png`

```
shiny rounded egg, golden shell with a branch pattern, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `vidofnir-baby.png`

```
tiny newborn baby Víðópnir, golden rooster chick on the world tree, gleaming gold feathers, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `vidofnir-adult.png`

```
chibi young adult Víðópnir, golden rooster chick on the world tree, gleaming gold feathers, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `vidofnir-guardian.png`

```
chibi mythical evolved Víðópnir, golden rooster chick on the world tree, gleaming gold feathers, larger majestic legendary form, radiant golden feathers lighting the sky, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

---

## 古生物

### 暴龍 `trex` (已在系統裡)

**靈卵** → `trex-egg.png`

```
shiny rounded egg, orange shell with dark stripe pattern, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `trex-baby.png`

```
tiny newborn baby baby Tyrannosaurus rex, orange-red with darker stripes, cream belly, tiny arms, big head, toothy happy grin, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `trex-adult.png`

```
chibi young adult baby Tyrannosaurus rex, orange-red with darker stripes, cream belly, tiny arms, big head, toothy happy grin, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `trex-guardian.png`

```
chibi mythical evolved baby Tyrannosaurus rex, orange-red with darker stripes, cream belly, tiny arms, big head, toothy happy grin, larger majestic legendary form, gold armored plates, volcanic fire and roaring shockwave, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 三角龍 `triceratops` (已在系統裡)

**靈卵** → `triceratops-egg.png`

```
shiny rounded egg, sky-blue shell with cream spot pattern, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `triceratops-baby.png`

```
tiny newborn baby baby Triceratops, sky-blue skin, cream frill with pink spots, three short horns, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `triceratops-adult.png`

```
chibi young adult baby Triceratops, sky-blue skin, cream frill with pink spots, three short horns, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `triceratops-guardian.png`

```
chibi mythical evolved baby Triceratops, sky-blue skin, cream frill with pink spots, three short horns, larger majestic legendary form, gold-rimmed frill, ground-shaking dust and crystal shards, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 劍龍 `stegosaurus` (已在系統裡)

**靈卵** → `stegosaurus-egg.png`

```
shiny rounded egg, lavender shell with plate-ridge pattern, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `stegosaurus-baby.png`

```
tiny newborn baby baby Stegosaurus, lavender-purple skin, rows of pink and orange back plates, spiky tail, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `stegosaurus-adult.png`

```
chibi young adult baby Stegosaurus, lavender-purple skin, rows of pink and orange back plates, spiky tail, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `stegosaurus-guardian.png`

```
chibi mythical evolved baby Stegosaurus, lavender-purple skin, rows of pink and orange back plates, spiky tail, larger majestic legendary form, glowing back plates, gold tail spikes, energy pulse, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 無齒翼龍 `pteranodon` (已在系統裡)

**靈卵** → `pteranodon-egg.png`

```
shiny rounded egg, coral shell with a pale yellow zigzag band, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `pteranodon-baby.png`

```
tiny newborn baby baby Pteranodon, coral-orange wings, long head crest, pale yellow belly, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `pteranodon-adult.png`

```
chibi young adult baby Pteranodon, coral-orange wings, long head crest, pale yellow belly, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `pteranodon-guardian.png`

```
chibi mythical evolved baby Pteranodon, coral-orange wings, long head crest, pale yellow belly, larger majestic legendary form, gold crest ornament, sky wind streaks and clouds, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 甲龍 `ankylosaurus` (已在系統裡)

**靈卵** → `ankylosaurus-egg.png`

```
shiny rounded egg, sandy shell with armor stud pattern, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `ankylosaurus-baby.png`

```
tiny newborn baby baby Ankylosaurus, sandy-brown armored back with round studs, club tail, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `ankylosaurus-adult.png`

```
chibi young adult baby Ankylosaurus, sandy-brown armored back with round studs, club tail, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `ankylosaurus-guardian.png`

```
chibi mythical evolved baby Ankylosaurus, sandy-brown armored back with round studs, club tail, larger majestic legendary form, gold armor shell, mighty tail club with rock shockwave, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 長毛象 `mammoth` (已在系統裡)

**靈卵** → `mammoth-egg.png`

```
shiny rounded egg, brown shaggy-textured shell with ice frost, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `mammoth-baby.png`

```
tiny newborn baby baby woolly mammoth, shaggy reddish-brown fur, small curled ivory tusks, fluffy ears, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `mammoth-adult.png`

```
chibi young adult baby woolly mammoth, shaggy reddish-brown fur, small curled ivory tusks, fluffy ears, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `mammoth-guardian.png`

```
chibi mythical evolved baby woolly mammoth, shaggy reddish-brown fur, small curled ivory tusks, fluffy ears, larger majestic legendary form, gold tusk caps, ice-age snowstorm and frost crystals, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 劍齒虎 `smilodon` (已在系統裡)

**靈卵** → `smilodon-egg.png`

```
shiny rounded egg, tawny shell with dark stripe pattern, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `smilodon-baby.png`

```
tiny newborn baby baby Smilodon, tawny fur, two long cute saber teeth, short tail, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `smilodon-adult.png`

```
chibi young adult baby Smilodon, tawny fur, two long cute saber teeth, short tail, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `smilodon-guardian.png`

```
chibi mythical evolved baby Smilodon, tawny fur, two long cute saber teeth, short tail, larger majestic legendary form, gold collar, amber ice-age energy, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 菊石 `ammonite` (已在系統裡)

**靈卵** → `ammonite-egg.png`

```
shiny rounded egg, pearl spiral-patterned shell, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `ammonite-baby.png`

```
tiny newborn baby cute ammonite, spiral shell in pearly pink and gold, little squid face with tentacles peeking out, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `ammonite-adult.png`

```
chibi young adult cute ammonite, spiral shell in pearly pink and gold, little squid face with tentacles peeking out, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `ammonite-guardian.png`

```
chibi mythical evolved cute ammonite, spiral shell in pearly pink and gold, little squid face with tentacles peeking out, larger majestic legendary form, glowing golden spiral, ancient sea bubbles, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 腕龍 `brachiosaurus` (已在系統裡)

**靈卵** → `brachiosaurus-egg.png`

```
shiny rounded egg, sky-blue shell with pale cloud pattern, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `brachiosaurus-baby.png`

```
tiny newborn baby baby Brachiosaurus, long neck, soft sky-blue skin with cream spots, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `brachiosaurus-adult.png`

```
chibi young adult baby Brachiosaurus, long neck, soft sky-blue skin with cream spots, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `brachiosaurus-guardian.png`

```
chibi mythical evolved baby Brachiosaurus, long neck, soft sky-blue skin with cream spots, larger majestic legendary form, towering cloud-high neck, gold armor bands, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 迅猛龍 `velociraptor` (已在系統裡)

**靈卵** → `velociraptor-egg.png`

```
shiny rounded egg, orange shell with cream speckles, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `velociraptor-baby.png`

```
tiny newborn baby baby Velociraptor with fluffy feathers, orange and cream plumage, sickle claw, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `velociraptor-adult.png`

```
chibi young adult baby Velociraptor with fluffy feathers, orange and cream plumage, sickle claw, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `velociraptor-guardian.png`

```
chibi mythical evolved baby Velociraptor with fluffy feathers, orange and cream plumage, sickle claw, larger majestic legendary form, speed lines and gold feather armor, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 巨齒鯊 `megalodon` (已在系統裡)

**靈卵** → `megalodon-egg.png`

```
shiny rounded egg, steel-blue shell with a white wave band, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `megalodon-baby.png`

```
tiny newborn baby baby Megalodon, round chubby shark, steel-blue body, white belly, big toothy grin, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `megalodon-adult.png`

```
chibi young adult baby Megalodon, round chubby shark, steel-blue body, white belly, big toothy grin, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `megalodon-guardian.png`

```
chibi mythical evolved baby Megalodon, round chubby shark, steel-blue body, white belly, big toothy grin, larger majestic legendary form, giant ocean wave, gold fin armor, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 渡渡鳥 `dodo` (已在系統裡)

**靈卵** → `dodo-egg.png`

```
shiny rounded egg, grey-blue shell with pale speckles, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `dodo-baby.png`

```
tiny newborn baby dodo, round grey-blue bird, big hooked yellow beak, tiny wings, curly tail feathers, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `dodo-adult.png`

```
chibi young adult dodo, round grey-blue bird, big hooked yellow beak, tiny wings, curly tail feathers, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `dodo-guardian.png`

```
chibi mythical evolved dodo, round grey-blue bird, big hooked yellow beak, tiny wings, curly tail feathers, larger majestic legendary form, island sunrise and golden feather crown, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

---

## 元素精靈

### 火精靈 `salamander` (已在系統裡)

**靈卵** → `salamander-egg.png`

```
shiny rounded egg, red-orange shell with a flame crest, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `salamander-baby.png`

```
tiny newborn baby fire spirit salamander, orange-red lizard, flame-shaped mane and tail tip, warm yellow eyes, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `salamander-adult.png`

```
chibi young adult fire spirit salamander, orange-red lizard, flame-shaped mane and tail tip, warm yellow eyes, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `salamander-guardian.png`

```
chibi mythical evolved fire spirit salamander, orange-red lizard, flame-shaped mane and tail tip, warm yellow eyes, larger majestic legendary form, blazing fire crown, swirling flame ring, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 水精靈 `undine` (已在系統裡)

**靈卵** → `undine-egg.png`

```
shiny rounded egg, clear blue water-drop shaped shell, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `undine-baby.png`

```
tiny newborn baby water spirit, translucent blue water-jelly seal pup, fin ears, bubbles inside its body, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `undine-adult.png`

```
chibi young adult water spirit, translucent blue water-jelly seal pup, fin ears, bubbles inside its body, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `undine-guardian.png`

```
chibi mythical evolved water spirit, translucent blue water-jelly seal pup, fin ears, bubbles inside its body, larger majestic legendary form, pearl tiara, spiraling water streams, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 風精靈 `sylph` (已在系統裡) 🟦深藍底

**靈卵** → `sylph-egg.png`

```
shiny rounded egg, white shell with sky-blue swirl, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, plain solid deep navy blue background, no gradient, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `sylph-baby.png`

```
tiny newborn baby wind spirit, fluffy white flying ferret, long cloud-like tail, sky-blue swirl markings, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, plain solid deep navy blue background, no gradient, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `sylph-adult.png`

```
chibi young adult wind spirit, fluffy white flying ferret, long cloud-like tail, sky-blue swirl markings, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, plain solid deep navy blue background, no gradient, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `sylph-guardian.png`

```
chibi mythical evolved wind spirit, fluffy white flying ferret, long cloud-like tail, sky-blue swirl markings, larger majestic legendary form, feather-wing cape, whirlwind and floating feathers, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, plain solid deep navy blue background, no gradient, --ar 1:1 --niji 6
```

### 土精靈 `gnome` (已在系統裡)

**靈卵** → `gnome-egg.png`

```
shiny rounded egg, brown stone shell with amber crystal, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `gnome-baby.png`

```
tiny newborn baby earth spirit, small round rock armadillo, warm brown stone shell, glowing amber crystals on its back, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `gnome-adult.png`

```
chibi young adult earth spirit, small round rock armadillo, warm brown stone shell, glowing amber crystals on its back, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `gnome-guardian.png`

```
chibi mythical evolved earth spirit, small round rock armadillo, warm brown stone shell, glowing amber crystals on its back, larger majestic legendary form, gold rock armor, rising crystal pillars, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 雷精靈 `raiju` (已在系統裡)

**靈卵** → `raiju-egg.png`

```
shiny rounded egg, yellow shell with purple lightning cracks, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `raiju-baby.png`

```
tiny newborn baby thunder spirit, yellow-and-purple electric wolf pup, lightning-bolt tail, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `raiju-adult.png`

```
chibi young adult thunder spirit, yellow-and-purple electric wolf pup, lightning-bolt tail, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `raiju-guardian.png`

```
chibi mythical evolved thunder spirit, yellow-and-purple electric wolf pup, lightning-bolt tail, larger majestic legendary form, crackling lightning mane, thunder clouds, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 冰精靈 `frost` (已在系統裡) 🟦深藍底

**靈卵** → `frost-egg.png`

```
shiny rounded egg, icy translucent shell with snowflake pattern, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, plain solid deep navy blue background, no gradient, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `frost-baby.png`

```
tiny newborn baby ice spirit, snow-white arctic fox, ice crystal antlers, pale blue eyes, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, plain solid deep navy blue background, no gradient, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `frost-adult.png`

```
chibi young adult ice spirit, snow-white arctic fox, ice crystal antlers, pale blue eyes, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, plain solid deep navy blue background, no gradient, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `frost-guardian.png`

```
chibi mythical evolved ice spirit, snow-white arctic fox, ice crystal antlers, pale blue eyes, larger majestic legendary form, ice crystal crown, snowstorm and glittering frost, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, plain solid deep navy blue background, no gradient, --ar 1:1 --niji 6
```

### 光精靈 `lumen` (已在系統裡) 🟦深藍底

**靈卵** → `lumen-egg.png`

```
shiny rounded egg, glowing white-gold shell with a sun mark, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, plain solid deep navy blue background, no gradient, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `lumen-baby.png`

```
tiny newborn baby light spirit, fluffy golden-white owl chick, small halo above the head, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, plain solid deep navy blue background, no gradient, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `lumen-adult.png`

```
chibi young adult light spirit, fluffy golden-white owl chick, small halo above the head, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, plain solid deep navy blue background, no gradient, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `lumen-guardian.png`

```
chibi mythical evolved light spirit, fluffy golden-white owl chick, small halo above the head, larger majestic legendary form, radiant halo wings, beams of holy light, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, plain solid deep navy blue background, no gradient, --ar 1:1 --niji 6
```

### 闇精靈 `umbra` (已在系統裡)

**靈卵** → `umbra-egg.png`

```
shiny rounded egg, matte purple-black shell with a crescent moon, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `umbra-baby.png`

```
tiny newborn baby dark spirit, sleek purple-black shadow cat, crescent moon marks, violet eyes, friendly, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `umbra-adult.png`

```
chibi young adult dark spirit, sleek purple-black shadow cat, crescent moon marks, violet eyes, friendly, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `umbra-guardian.png`

```
chibi mythical evolved dark spirit, sleek purple-black shadow cat, crescent moon marks, violet eyes, friendly, larger majestic legendary form, shadow cape, floating violet moons and stars, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 鋼精靈 `steel` (已在系統裡)

**靈卵** → `steel-egg.png`

```
shiny rounded egg, silver metallic shell with gear pattern, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `steel-baby.png`

```
tiny newborn baby steel spirit, silver metallic hedgehog with shiny metal quills, gear-shaped pupils, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `steel-adult.png`

```
chibi young adult steel spirit, silver metallic hedgehog with shiny metal quills, gear-shaped pupils, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `steel-guardian.png`

```
chibi mythical evolved steel spirit, silver metallic hedgehog with shiny metal quills, gear-shaped pupils, larger majestic legendary form, steel armor, spinning gears and metal sparks, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 星精靈 `cosmo` (已在系統裡)

**靈卵** → `cosmo-egg.png`

```
shiny rounded egg, galaxy shell, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `cosmo-baby.png`

```
tiny newborn baby star spirit, baby whale floating in the air, dark navy body full of galaxies and stars, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `cosmo-adult.png`

```
chibi young adult star spirit, baby whale floating in the air, dark navy body full of galaxies and stars, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `cosmo-guardian.png`

```
chibi mythical evolved star spirit, baby whale floating in the air, dark navy body full of galaxies and stars, larger majestic legendary form, swirling galaxy and shooting stars, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 夢精靈 `dream` (已在系統裡)

**靈卵** → `dream-egg.png`

```
shiny rounded egg, pastel cloud-patterned shell, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `dream-baby.png`

```
tiny newborn baby dream spirit, pastel pink-and-lilac baby tapir (baku), sleepy eyes, floating on a small cloud, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `dream-adult.png`

```
chibi young adult dream spirit, pastel pink-and-lilac baby tapir (baku), sleepy eyes, floating on a small cloud, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `dream-guardian.png`

```
chibi mythical evolved dream spirit, pastel pink-and-lilac baby tapir (baku), sleepy eyes, floating on a small cloud, larger majestic legendary form, floating dream bubbles and moon, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 毒精靈 `venom` (已在系統裡)

**靈卵** → `venom-egg.png`

```
shiny rounded egg, violet shell with blue spots, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `venom-baby.png`

```
tiny newborn baby poison spirit, cute violet poison dart frog with bright blue spots, friendly, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `venom-adult.png`

```
chibi young adult poison spirit, cute violet poison dart frog with bright blue spots, friendly, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `venom-guardian.png`

```
chibi mythical evolved poison spirit, cute violet poison dart frog with bright blue spots, friendly, larger majestic legendary form, bubbling violet potion mist, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

---

## 星座守護獸

### 牡羊座 `aries` (已在系統裡)

**靈卵** → `aries-egg.png`

```
shiny rounded egg, navy shell with the Aries constellation in gold dots, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `aries-baby.png`

```
tiny newborn baby Aries lamb, fluffy cream wool, golden curly horns, dreamy starry-night palette of navy, violet and gold, tiny gold constellation stars dotted on its body, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `aries-adult.png`

```
chibi young adult Aries lamb, fluffy cream wool, golden curly horns, dreamy starry-night palette of navy, violet and gold, tiny gold constellation stars dotted on its body, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `aries-guardian.png`

```
chibi mythical evolved Aries lamb, fluffy cream wool, golden curly horns, dreamy starry-night palette of navy, violet and gold, tiny gold constellation stars dotted on its body, larger majestic legendary form, gold ram-horn spirals, zodiac constellation circle glowing behind, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 金牛座 `taurus` (已在系統裡)

**靈卵** → `taurus-egg.png`

```
shiny rounded egg, navy shell with the Taurus constellation in gold dots, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `taurus-baby.png`

```
tiny newborn baby Taurus calf, soft white-and-lilac coat, small gold horns, flower-shaped nose ring of stars, dreamy starry-night palette of navy, violet and gold, tiny gold constellation stars dotted on its body, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `taurus-adult.png`

```
chibi young adult Taurus calf, soft white-and-lilac coat, small gold horns, flower-shaped nose ring of stars, dreamy starry-night palette of navy, violet and gold, tiny gold constellation stars dotted on its body, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `taurus-guardian.png`

```
chibi mythical evolved Taurus calf, soft white-and-lilac coat, small gold horns, flower-shaped nose ring of stars, dreamy starry-night palette of navy, violet and gold, tiny gold constellation stars dotted on its body, larger majestic legendary form, a gold bull-horn crown, zodiac constellation circle glowing behind, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 雙子座 `gemini` (已在系統裡)

**靈卵** → `gemini-egg.png`

```
shiny rounded egg, navy shell with the Gemini constellation in gold dots, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `gemini-baby.png`

```
tiny newborn baby Gemini kitten, one single kitten whose fur is split down the middle, left half silver-white and right half gold, one silver eye and one gold eye, dreamy starry-night palette of navy, violet and gold, tiny gold constellation stars dotted on its body, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `gemini-adult.png`

```
chibi young adult Gemini kitten, one single kitten whose fur is split down the middle, left half silver-white and right half gold, one silver eye and one gold eye, dreamy starry-night palette of navy, violet and gold, tiny gold constellation stars dotted on its body, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `gemini-guardian.png`

```
chibi mythical evolved Gemini kitten, one single kitten whose fur is split down the middle, left half silver-white and right half gold, one silver eye and one gold eye, dreamy starry-night palette of navy, violet and gold, tiny gold constellation stars dotted on its body, larger majestic legendary form, twin star halos, zodiac constellation circle glowing behind, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 巨蟹座 `cancer` (已在系統裡)

**靈卵** → `cancer-egg.png`

```
shiny rounded egg, navy shell with the Cancer constellation in gold dots, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `cancer-baby.png`

```
tiny newborn baby Cancer crab, pearly coral-pink shell, big round eyes on stalks, small claws, dreamy starry-night palette of navy, violet and gold, tiny gold constellation stars dotted on its body, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `cancer-adult.png`

```
chibi young adult Cancer crab, pearly coral-pink shell, big round eyes on stalks, small claws, dreamy starry-night palette of navy, violet and gold, tiny gold constellation stars dotted on its body, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `cancer-guardian.png`

```
chibi mythical evolved Cancer crab, pearly coral-pink shell, big round eyes on stalks, small claws, dreamy starry-night palette of navy, violet and gold, tiny gold constellation stars dotted on its body, larger majestic legendary form, a silver moon-shell armor, zodiac constellation circle glowing behind, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 獅子座 `leo` (已在系統裡)

**靈卵** → `leo-egg.png`

```
shiny rounded egg, navy shell with the Leo constellation in gold dots, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `leo-baby.png`

```
tiny newborn baby Leo lion cub, golden fur, fluffy sun-like mane, dreamy starry-night palette of navy, violet and gold, tiny gold constellation stars dotted on its body, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `leo-adult.png`

```
chibi young adult Leo lion cub, golden fur, fluffy sun-like mane, dreamy starry-night palette of navy, violet and gold, tiny gold constellation stars dotted on its body, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `leo-guardian.png`

```
chibi mythical evolved Leo lion cub, golden fur, fluffy sun-like mane, dreamy starry-night palette of navy, violet and gold, tiny gold constellation stars dotted on its body, larger majestic legendary form, a radiant sun-gold mane crown, zodiac constellation circle glowing behind, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 處女座 `virgo` (已在系統裡) 🟦深藍底

**靈卵** → `virgo-egg.png`

```
shiny rounded egg, navy shell with the Virgo constellation in gold dots, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, plain solid deep navy blue background, no gradient, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `virgo-baby.png`

```
tiny newborn baby Virgo white dove, soft white feathers, a little crown of golden wheat, dreamy starry-night palette of navy, violet and gold, tiny gold constellation stars dotted on its body, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, plain solid deep navy blue background, no gradient, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `virgo-adult.png`

```
chibi young adult Virgo white dove, soft white feathers, a little crown of golden wheat, dreamy starry-night palette of navy, violet and gold, tiny gold constellation stars dotted on its body, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, plain solid deep navy blue background, no gradient, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `virgo-guardian.png`

```
chibi mythical evolved Virgo white dove, soft white feathers, a little crown of golden wheat, dreamy starry-night palette of navy, violet and gold, tiny gold constellation stars dotted on its body, larger majestic legendary form, golden wheat-ear wings, zodiac constellation circle glowing behind, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, plain solid deep navy blue background, no gradient, --ar 1:1 --niji 6
```

### 天秤座 `libra` (已在系統裡) 🟦深藍底

**靈卵** → `libra-egg.png`

```
shiny rounded egg, navy shell with the Libra constellation in gold dots, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, plain solid deep navy blue background, no gradient, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `libra-baby.png`

```
tiny newborn baby Libra snowy owl, round fluffy white body, a tiny golden balance-scale pendant, dreamy starry-night palette of navy, violet and gold, tiny gold constellation stars dotted on its body, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, plain solid deep navy blue background, no gradient, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `libra-adult.png`

```
chibi young adult Libra snowy owl, round fluffy white body, a tiny golden balance-scale pendant, dreamy starry-night palette of navy, violet and gold, tiny gold constellation stars dotted on its body, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, plain solid deep navy blue background, no gradient, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `libra-guardian.png`

```
chibi mythical evolved Libra snowy owl, round fluffy white body, a tiny golden balance-scale pendant, dreamy starry-night palette of navy, violet and gold, tiny gold constellation stars dotted on its body, larger majestic legendary form, floating golden balance scales, zodiac constellation circle glowing behind, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, plain solid deep navy blue background, no gradient, --ar 1:1 --niji 6
```

### 天蠍座 `scorpio` (已在系統裡)

**靈卵** → `scorpio-egg.png`

```
shiny rounded egg, navy shell with the Scorpio constellation in gold dots, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `scorpio-baby.png`

```
tiny newborn baby Scorpio as a cute round scorpion, glossy deep-violet shell, heart-shaped tail tip, friendly, dreamy starry-night palette of navy, violet and gold, tiny gold constellation stars dotted on its body, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `scorpio-adult.png`

```
chibi young adult Scorpio as a cute round scorpion, glossy deep-violet shell, heart-shaped tail tip, friendly, dreamy starry-night palette of navy, violet and gold, tiny gold constellation stars dotted on its body, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `scorpio-guardian.png`

```
chibi mythical evolved Scorpio as a cute round scorpion, glossy deep-violet shell, heart-shaped tail tip, friendly, dreamy starry-night palette of navy, violet and gold, tiny gold constellation stars dotted on its body, larger majestic legendary form, a ruby star heart and violet star trail, zodiac constellation circle glowing behind, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 射手座 `sagittarius` (已在系統裡)

**靈卵** → `sagittarius-egg.png`

```
shiny rounded egg, navy shell with the Sagittarius constellation in gold dots, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `sagittarius-baby.png`

```
tiny newborn baby Sagittarius foal, chestnut pony with a tiny star bow and arrow quiver on its back, dreamy starry-night palette of navy, violet and gold, tiny gold constellation stars dotted on its body, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `sagittarius-adult.png`

```
chibi young adult Sagittarius foal, chestnut pony with a tiny star bow and arrow quiver on its back, dreamy starry-night palette of navy, violet and gold, tiny gold constellation stars dotted on its body, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `sagittarius-guardian.png`

```
chibi mythical evolved Sagittarius foal, chestnut pony with a tiny star bow and arrow quiver on its back, dreamy starry-night palette of navy, violet and gold, tiny gold constellation stars dotted on its body, larger majestic legendary form, a gold star bow shooting a comet arrow, zodiac constellation circle glowing behind, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 摩羯座 `capricorn` (已在系統裡)

**靈卵** → `capricorn-egg.png`

```
shiny rounded egg, navy shell with the Capricorn constellation in gold dots, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `capricorn-baby.png`

```
tiny newborn baby Capricorn sea-goat, goat front with small curled horns and a curled fish tail, steel-blue and silver, dreamy starry-night palette of navy, violet and gold, tiny gold constellation stars dotted on its body, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `capricorn-adult.png`

```
chibi young adult Capricorn sea-goat, goat front with small curled horns and a curled fish tail, steel-blue and silver, dreamy starry-night palette of navy, violet and gold, tiny gold constellation stars dotted on its body, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `capricorn-guardian.png`

```
chibi mythical evolved Capricorn sea-goat, goat front with small curled horns and a curled fish tail, steel-blue and silver, dreamy starry-night palette of navy, violet and gold, tiny gold constellation stars dotted on its body, larger majestic legendary form, a sea-foam and starlight crown, zodiac constellation circle glowing behind, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 水瓶座 `aquarius` (已在系統裡)

**靈卵** → `aquarius-egg.png`

```
shiny rounded egg, navy shell with the Aquarius constellation in gold dots, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `aquarius-baby.png`

```
tiny newborn baby Aquarius sea otter, holding a small starry water jar pouring sparkling water, dreamy starry-night palette of navy, violet and gold, tiny gold constellation stars dotted on its body, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `aquarius-adult.png`

```
chibi young adult Aquarius sea otter, holding a small starry water jar pouring sparkling water, dreamy starry-night palette of navy, violet and gold, tiny gold constellation stars dotted on its body, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `aquarius-guardian.png`

```
chibi mythical evolved Aquarius sea otter, holding a small starry water jar pouring sparkling water, dreamy starry-night palette of navy, violet and gold, tiny gold constellation stars dotted on its body, larger majestic legendary form, a flowing starry water stream circle, zodiac constellation circle glowing behind, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 雙魚座 `pisces` (已在系統裡)

**靈卵** → `pisces-egg.png`

```
shiny rounded egg, navy shell with the Pisces constellation in gold dots, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `pisces-baby.png`

```
tiny newborn baby Pisces little koi-like fish, one single fish, coral-pink body fading into sky-blue fins, a ribbon of stars trailing from its tail, dreamy starry-night palette of navy, violet and gold, tiny gold constellation stars dotted on its body, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `pisces-adult.png`

```
chibi young adult Pisces little koi-like fish, one single fish, coral-pink body fading into sky-blue fins, a ribbon of stars trailing from its tail, dreamy starry-night palette of navy, violet and gold, tiny gold constellation stars dotted on its body, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `pisces-guardian.png`

```
chibi mythical evolved Pisces little koi-like fish, one single fish, coral-pink body fading into sky-blue fins, a ribbon of stars trailing from its tail, dreamy starry-night palette of navy, violet and gold, tiny gold constellation stars dotted on its body, larger majestic legendary form, a swirling starry water ring, zodiac constellation circle glowing behind, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

---

## 花之精靈

### 櫻花兔 `blossom` (已在系統裡) 🟦深藍底

**靈卵** → `blossom-egg.png`

```
shiny rounded egg, pale pink shell with cherry blossom petals, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, plain solid deep navy blue background, no gradient, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `blossom-baby.png`

```
tiny newborn baby cherry blossom bunny, white fur with pale pink ears, a crown of pink cherry blossoms, petals on its tail, no leaves, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, plain solid deep navy blue background, no gradient, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `blossom-adult.png`

```
chibi young adult cherry blossom bunny, white fur with pale pink ears, a crown of pink cherry blossoms, petals on its tail, no leaves, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, plain solid deep navy blue background, no gradient, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `blossom-guardian.png`

```
chibi mythical evolved cherry blossom bunny, white fur with pale pink ears, a crown of pink cherry blossoms, petals on its tail, no leaves, larger majestic legendary form, pink cherry blossom storm, golden flower ornaments, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, plain solid deep navy blue background, no gradient, --ar 1:1 --niji 6
```

### 桔梗貓 `bellflower` (已在系統裡)

**靈卵** → `bellflower-egg.png`

```
shiny rounded egg, lilac shell with a star-shaped bellflower, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `bellflower-baby.png`

```
tiny newborn baby bellflower kitten, lilac-blue fur, star-shaped violet-blue bellflowers as ear decorations, no leaves, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `bellflower-adult.png`

```
chibi young adult bellflower kitten, lilac-blue fur, star-shaped violet-blue bellflowers as ear decorations, no leaves, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `bellflower-guardian.png`

```
chibi mythical evolved bellflower kitten, lilac-blue fur, star-shaped violet-blue bellflowers as ear decorations, no leaves, larger majestic legendary form, floating bellflower lanterns, golden flower ornaments, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 向日葵倉鼠 `sunflower` (已在系統裡)

**靈卵** → `sunflower-egg.png`

```
shiny rounded egg, yellow shell with sunflower petal pattern, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `sunflower-baby.png`

```
tiny newborn baby sunflower hamster, golden-orange fur, a sunflower blossom on its head, round cheeks full of seeds, no leaves, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `sunflower-adult.png`

```
chibi young adult sunflower hamster, golden-orange fur, a sunflower blossom on its head, round cheeks full of seeds, no leaves, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `sunflower-guardian.png`

```
chibi mythical evolved sunflower hamster, golden-orange fur, a sunflower blossom on its head, round cheeks full of seeds, no leaves, larger majestic legendary form, giant sunflower halo and warm sunshine, golden flower ornaments, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 薰衣草羊 `lavender` (已在系統裡)

**靈卵** → `lavender-egg.png`

```
shiny rounded egg, pale purple shell with lavender sprig pattern, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `lavender-baby.png`

```
tiny newborn baby lavender lamb, fluffy pale purple wool, sprigs of lavender flowers tucked in the wool, no leaves, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `lavender-adult.png`

```
chibi young adult lavender lamb, fluffy pale purple wool, sprigs of lavender flowers tucked in the wool, no leaves, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `lavender-guardian.png`

```
chibi mythical evolved lavender lamb, fluffy pale purple wool, sprigs of lavender flowers tucked in the wool, no leaves, larger majestic legendary form, drifting lavender petals and soft purple mist, golden flower ornaments, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 玫瑰狐 `rose` (已在系統裡)

**靈卵** → `rose-egg.png`

```
shiny rounded egg, soft pink shell with a rose spiral, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `rose-baby.png`

```
tiny newborn baby rose fox, soft pastel pink fur, a pink rose behind one ear, tail tip like rose petals, no leaves, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `rose-adult.png`

```
chibi young adult rose fox, soft pastel pink fur, a pink rose behind one ear, tail tip like rose petals, no leaves, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `rose-guardian.png`

```
chibi mythical evolved rose fox, soft pastel pink fur, a pink rose behind one ear, tail tip like rose petals, no leaves, larger majestic legendary form, swirling rose petals and a rose-gold tiara, golden flower ornaments, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 睡蓮鴨 `lotus` (已在系統裡)

**靈卵** → `lotus-egg.png`

```
shiny rounded egg, pale pink lotus-bud shaped egg, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `lotus-baby.png`

```
tiny newborn baby lotus duckling, white fluffy duckling sitting inside a pale pink lotus flower, no leaves, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `lotus-adult.png`

```
chibi young adult lotus duckling, white fluffy duckling sitting inside a pale pink lotus flower, no leaves, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `lotus-guardian.png`

```
chibi mythical evolved lotus duckling, white fluffy duckling sitting inside a pale pink lotus flower, no leaves, larger majestic legendary form, blooming lotus throne on rippling water, golden flower ornaments, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 繡球蝸牛 `hydrangea` (已在系統裡)

**靈卵** → `hydrangea-egg.png`

```
shiny rounded egg, blue-lilac shell like a hydrangea ball, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `hydrangea-baby.png`

```
tiny newborn baby hydrangea snail, cute snail whose shell is a ball of blue and lilac hydrangea flowers, raindrops, no leaves, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `hydrangea-adult.png`

```
chibi young adult hydrangea snail, cute snail whose shell is a ball of blue and lilac hydrangea flowers, raindrops, no leaves, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `hydrangea-guardian.png`

```
chibi mythical evolved hydrangea snail, cute snail whose shell is a ball of blue and lilac hydrangea flowers, raindrops, no leaves, larger majestic legendary form, gentle rain sparkles and a rainbow, golden flower ornaments, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 梅花鶴 `plum` (已在系統裡) 🟦深藍底

**靈卵** → `plum-egg.png`

```
shiny rounded egg, white shell with red plum blossom pattern, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, plain solid deep navy blue background, no gradient, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `plum-baby.png`

```
tiny newborn baby plum blossom crane chick, white feathers, red crown, a sprig of red-and-white plum blossoms, no leaves, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, plain solid deep navy blue background, no gradient, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `plum-adult.png`

```
chibi young adult plum blossom crane chick, white feathers, red crown, a sprig of red-and-white plum blossoms, no leaves, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, plain solid deep navy blue background, no gradient, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `plum-guardian.png`

```
chibi mythical evolved plum blossom crane chick, white feathers, red crown, a sprig of red-and-white plum blossoms, no leaves, larger majestic legendary form, plum blossoms and falling snowflakes, golden flower ornaments, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, plain solid deep navy blue background, no gradient, --ar 1:1 --niji 6
```

### 鬱金香刺蝟 `tulip` (已在系統裡)

**靈卵** → `tulip-egg.png`

```
shiny rounded egg, pink shell with tulip petals, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `tulip-baby.png`

```
tiny newborn baby tulip hedgehog, soft pink spines shaped like tulip petals, a red tulip on its back, no leaves, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `tulip-adult.png`

```
chibi young adult tulip hedgehog, soft pink spines shaped like tulip petals, a red tulip on its back, no leaves, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `tulip-guardian.png`

```
chibi mythical evolved tulip hedgehog, soft pink spines shaped like tulip petals, a red tulip on its back, no leaves, larger majestic legendary form, tulip field of red pink and yellow, golden flower ornaments, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 百合天鵝 `lily` (已在系統裡) 🟦深藍底

**靈卵** → `lily-egg.png`

```
shiny rounded egg, white shell with lily petal pattern, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, plain solid deep navy blue background, no gradient, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `lily-baby.png`

```
tiny newborn baby lily cygnet, white fluffy baby swan with a white lily on its head, no leaves, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, plain solid deep navy blue background, no gradient, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `lily-adult.png`

```
chibi young adult lily cygnet, white fluffy baby swan with a white lily on its head, no leaves, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, plain solid deep navy blue background, no gradient, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `lily-guardian.png`

```
chibi mythical evolved lily cygnet, white fluffy baby swan with a white lily on its head, no leaves, larger majestic legendary form, lily blossoms and a glowing lake, golden flower ornaments, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, plain solid deep navy blue background, no gradient, --ar 1:1 --niji 6
```

### 蒲公英小雞 `dandelion` (已在系統裡)

**靈卵** → `dandelion-egg.png`

```
shiny rounded egg, yellow shell with dandelion seed puffs, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `dandelion-baby.png`

```
tiny newborn baby dandelion chick, round yellow chick with a fluffy white dandelion-seed puff on its head, no leaves, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `dandelion-adult.png`

```
chibi young adult dandelion chick, round yellow chick with a fluffy white dandelion-seed puff on its head, no leaves, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `dandelion-guardian.png`

```
chibi mythical evolved dandelion chick, round yellow chick with a fluffy white dandelion-seed puff on its head, no leaves, larger majestic legendary form, dandelion seeds floating in the wind, golden flower ornaments, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

### 牽牛花蜂鳥 `morningglory` (已在系統裡)

**靈卵** → `morningglory-egg.png`

```
shiny rounded egg, blue-violet shell with morning glory pattern, cute kawaii decorative egg, NO face NO eyes NO mouth NO expression, glossy shiny smooth surface with species-pattern markings, soft pastel gradient colors, rounded bottom, tiny sparkle highlight on top, clean white background, sticker art style, --no face eyes mouth smile creature limbs tail --ar 1:1 --niji 6
```

**幼獸** → `morningglory-baby.png`

```
tiny newborn baby morning glory hummingbird, violet and blue feathers (no green), a blue-violet morning glory flower hat, no leaves, soft and fluffy, sitting, super cute chibi baby animal, oversized round head, tiny chubby body, stubby little limbs, huge sparkling round eyes, happy gentle smile, soft fluffy pastel-colored fur or feathers, simple cheerful pose, clean white background, kawaii sticker art style, --ar 1:1 --niji 6
```

**成獸** → `morningglory-adult.png`

```
chibi young adult morning glory hummingbird, violet and blue feathers (no green), a blue-violet morning glory flower hat, no leaves, grown taller and sleeker than the baby, standing proudly, cute chibi animal character design, big expressive shiny eyes, round friendly proportions, confident cheerful pose, vibrant clean flat colors with soft shading, clean white background, game mascot sticker style, --ar 1:1 --niji 6
```

**守護神獸** → `morningglory-guardian.png`

```
chibi mythical evolved morning glory hummingbird, violet and blue feathers (no green), a blue-violet morning glory flower hat, no leaves, larger majestic legendary form, morning glory blooms and dawn light, golden flower ornaments, cute chibi legendary guardian spirit, big sparkling eyes, adorable expression despite epic power, colorful magical aura glowing around body, rainbow energy particles and star sparkles swirling, dramatic light beams shooting outward, floating sacred symbols and elemental effects, pokemon legendary style but chibi and cute, clean white background, --ar 1:1 --niji 6
```

---

## 加進系統要改的地方(給 Claude)

老師把原圖上傳到 `inbox/` → `python3 tools/clean-pet.py inbox/ -o assets/pets/` 去背
(步驟與注意事項見 `assets/pets/README.md`)→ `js/01-constants.js` 的 `PET_SPECIES` 加上新物種(`series` 指定系列;
新的系列要先加進 `PET_SERIES`)→ 原圖搬到 `guardian-art/originals/pets/`。選守護獸的畫面會自動多出新的系列分頁。
