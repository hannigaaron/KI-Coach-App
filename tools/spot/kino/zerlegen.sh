#!/bin/bash
# Schneidet jede Szene in Einzelbilder, 1080x1920, mit ihrer Farbgebung.
cd "$(dirname "$0")/../aus/kino"; mkdir -p b
farbe(){ case $1 in
  c-hantel) echo "colorbalance=bs=-.06:bm=-.08:bh=-.04:rm=.03,eq=saturation=.72:contrast=1.06";;
  c-bahn|c-kueche|c-sofa|c-kuehlschrank) echo "eq=saturation=.86:contrast=1.05";;
  *) echo "eq=saturation=.95:contrast=1.06";; esac; }
for f in ${@:-c-*.mp4}; do n=${f%.mp4}; n=${n##*/}; [ -d b/$n ] && continue; mkdir -p b/$n
  ffmpeg -v error -i $n.mp4 -vf "fps=24,scale=1080:1920:flags=lanczos,$(farbe $n),noise=alls=5:allf=t" -q:v 2 b/$n/%04d.jpg & done; wait
{ echo -n "window.KINO_LAENGE={"; for d in b/*/; do n=$(basename $d); echo -n "\"$n\":$(ls $d | wc -l),"; done; echo "};"; } > laenge.js; cat laenge.js
