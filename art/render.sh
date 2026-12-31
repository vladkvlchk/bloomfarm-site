#!/bin/zsh
# art/render.sh [far] [near] [hill]: renders the pictures one after another and puts them into src/pictures.
# Needs Blender 5, uv and avifenc (brew install libavif). Each picture takes under a minute and about 4 GB on an M4.
set -e
cd "${0:h}"
mkdir -p out
blender=${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}
width=2160

typeset -A height=(far 960 near 1140 hill 1080)
typeset -A grade=(
  far "--fog 0.5 --exposure 0.4 --small out/far-small.png"
  near "--exposure 0.45 --small out/near-small.png"
  hill "--exposure 0.35"
)

for shot in ${@:-far near hill}; do
  nice -n 15 $blender -b --factory-startup -P farm.py -- \
    --shot $shot --out out/$shot.exr --width $width --height $height[$shot] --samples 64 > out/$shot.log 2>&1
  uv run --quiet --python 3.12 --with numpy --with pillow --with OpenEXR python -I grade.py \
    out/$shot.exr out/$shot.png ${=grade[$shot]}
  for png in out/$shot.png out/$shot-small.png(N); do
    avifenc -q 45 --qalpha 80 -s 6 -j 4 $png ../src/pictures/${png:t:r}.avif > /dev/null
    ls -l ../src/pictures/${png:t:r}.avif
  done
done
