#!/usr/bin/env bash
# 改了 js / css 之後,把所有 ?v= 快取版號一起換新(index.html 和 logic/)。
#   bash tools/bump-version.sh 20261222d
set -e
cd "$(dirname "$0")/.."
[[ "$1" =~ ^[0-9]{8}[a-z]*$ ]] || { echo "用法:bash tools/bump-version.sh 年月日+字母,例如 20261222d" >&2; exit 1; }
sed -i -E "s/\?v=[0-9]{8}[a-z]*/?v=$1/g" index.html logic/index.html logic/js/*.js
echo "版號改成 $1"
