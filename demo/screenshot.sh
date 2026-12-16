#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")/.."

for mode in before after; do
  src="demo/$mode.png"
  size=$(magick identify -format '%wx%h' "$src")
  top=1214
  if [[ $mode == after ]]; then
    top=1249
  fi
  regions="roundrectangle 406,563 1478,661 14,14 roundrectangle 121,$top 2029,1338 14,14"

  magick "$src" -channel RGB -evaluate multiply 0.62 +channel -depth 8 \
    "$src" \( -size "$size" xc:black -fill white -draw "$regions" -alpha off -depth 8 \) -composite \
    -fill 'rgba(107,159,255,0.07)' -stroke '#84b3ff' -strokewidth 3 -draw "$regions" \
    -chop 0x384+0+806 +repage -strip -define png:exclude-chunk=all "$mode.png"
done
