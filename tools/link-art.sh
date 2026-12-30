#!/usr/bin/env bash
# 網站用的圖與 3D 放在私人倉庫 guardian-art 的 site/。自己電腦上跑網站或測試時,
# 用這支把 assets/ 底下的資料夾連過去:
#   1. 把 guardian-art clone 在這個倉庫旁邊(../guardian-art),或用 ART_DIR 指定位置
#   2. bash tools/link-art.sh
set -e
cd "$(dirname "$0")/.."
SRC="${ART_DIR:-../guardian-art}/site"
if [ ! -d "$SRC" ]; then
  echo "找不到 $SRC。先把私人倉庫 guardian-art clone 到旁邊,或用 ART_DIR=路徑 指定。" >&2
  exit 1
fi
SRC="$(cd "$SRC" && pwd)"
mkdir -p assets
for d in arcade arcade3d badges pets pets3d skill cards; do
  if [ -L "assets/$d" ]; then rm "assets/$d"
  elif [ -e "assets/$d" ]; then echo "assets/$d 已經有真的資料夾,略過"; continue; fi
  ln -s "$SRC/$d" "assets/$d"
done
echo "assets/ 已經連到 $SRC"
