#!/usr/bin/env bash
# 把「學生端遊戲世界 DEMO」組成一個可以發布成 claude.ai 頁面的資料夾(build/student-world-v2/)
# ─────────────────────────────────────────────
# 保留倉庫裡的路徑(js/…、css/…、assets/frames/…),拿掉 index.html 的 <base>,
# 報告(docs/遊戲設計/學生端遊戲世界-分析與計畫.md)轉成 HTML 放進 report.js。
# 圖不在這個倉庫:
#   demo/student-world-v2/art/{pets,badges,skill}/  從 guardian-art 複製來的 webp(.gitignore 擋著)
#   REPORT_IMG=<資料夾>                             報告用的截圖(有付費美術,不進倉庫)
# 用法:REPORT_IMG=/path/to/shots bash tools/build-demo-world.sh
set -euo pipefail
cd "$(dirname "$0")/.."
OUT=build/student-world-v2
D=demo/student-world-v2
[ -d "$D/art/pets" ] || { echo "缺少 $D/art/(從 guardian-art 複製守護獸、徽章、技能圖,轉成 webp)"; exit 1; }
rm -rf "$OUT" && mkdir -p "$OUT"
copy() { for f in "$@"; do mkdir -p "$OUT/$(dirname "$f")"; cp "$f" "$OUT/$f"; done; }
copy css/base.css css/game-shell.css css/tier-frames.css css/island.css \
     assets/room/items-data.js assets/room/shells-data.js js/feature-tier-frames.js \
     js/student/12a-island-kit.js js/student/12b-island-nature.js js/student/12c-island-builds.js \
     js/student/12d-island-world.js js/student/12e-island-check.js js/student/12-island.js \
     $D/data.js $D/mock.js $D/stubs.js $D/ui.js $D/screens.js $D/stage-a.js $D/stage-b.js $D/app.js $D/demo.css
copy assets/frames/*.svg
mkdir -p "$OUT/$D/art" && cp -r "$D/art/." "$OUT/$D/art/"
# index.html 放在最上層:拿掉 <base>,其他路徑都已經是從根目錄寫的
# three.js 用官方 npm 套件的同一版(r147),從 jsDelivr 讀(claude.ai 頁面允許的 CDN)
sed -e '/<base href=/d' -e 's#<script src="vendor/three/three.min.js"></script>#<script src="https://cdn.jsdelivr.net/npm/three@0.147.0/build/three.min.js"></script>#' -e '/tools\/build-demo-world.sh/d' -e 's#<html lang="zh-Hant">#<html lang="zh-Hant" data-build="1">#' "$D/index.html" > "$OUT/index.html"
# 報告
python3 - "$OUT/$D/report.js" <<'PY'
import sys, json, re, markdown
src = open('docs/遊戲設計/學生端遊戲世界-分析與計畫.md', encoding='utf-8').read()
html = markdown.markdown(src, extensions=['tables'])
html = html.replace('<p><img', '<img').replace('" /></p>', '" />')
open(sys.argv[1], 'w', encoding='utf-8').write('window.REPORT_HTML = ' + json.dumps(html, ensure_ascii=False) + ';\n')
PY
if [ -n "${REPORT_IMG:-}" ]; then mkdir -p "$OUT/report" && cp "$REPORT_IMG"/*.jpg "$OUT/report/"; fi
find "$OUT" -type f | wc -l | xargs echo "檔案數:"
du -sh "$OUT"
