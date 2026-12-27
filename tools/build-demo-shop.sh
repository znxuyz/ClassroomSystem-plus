#!/usr/bin/env bash
# 把「技能果實、家具裝飾 DEMO」(demo/shop-scenes/)組成可以發布成 claude.ai 頁面的資料夾(build/shop-scenes/)
# 技能圖不在這個倉庫:用 demo/student-world-v2/art/skill/(從 guardian-art 複製來的 webp,.gitignore 擋著)
set -euo pipefail
cd "$(dirname "$0")/.."
OUT=build/shop-scenes
D=demo/shop-scenes
[ -d demo/student-world-v2/art/skill ] || { echo "缺少 demo/student-world-v2/art/skill/(從 guardian-art 複製技能圖,轉成 webp)"; exit 1; }
rm -rf "$OUT" && mkdir -p "$OUT"
copy() { for f in "$@"; do mkdir -p "$OUT/$(dirname "$f")"; cp "$f" "$OUT/$f"; done; }
copy css/base.css css/scenes.css $D/demo.css $D/stubs.js $D/demo.js \
     assets/room/items-data.js assets/room/shells-data.js js/skills/01-defs.js js/feature-room-shop.js \
     js/feature-petroom.js js/feature-petroom-themes.js js/student/02-tabs.js js/student/12a-island-kit.js \
     js/student/13b-scene-3d.js js/student/13d-scene-shop.js
mkdir -p "$OUT/demo/student-world-v2/art/skill" && cp demo/student-world-v2/art/skill/*.webp "$OUT/demo/student-world-v2/art/skill/"
sed -e '/<base href=/d' -e '/build-demo-shop.sh/d' \
    -e 's#<script src="vendor/three/three.min.js"></script>#<script src="https://cdn.jsdelivr.net/npm/three@0.147.0/build/three.min.js"></script>#' "$D/index.html" > "$OUT/index.html"
find "$OUT" -type f | wc -l | xargs echo "檔案數:"
du -sh "$OUT"
