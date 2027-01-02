#!/bin/bash
# Schneidet jede Szene in Einzelbilder, 1080x1920, mit ihrer Farbgebung. 48 je Sekunde:
# der Film laeuft mit 24, die Bilder dazwischen halten Zeitlupen ruhig.
cd "$(dirname "$0")/../aus/kino"; mkdir -p b
farbe(){ case $1 in
  c-hantel) echo "colorbalance=bs=-.06:bm=-.08:bh=-.04:rm=.03,eq=saturation=.72:contrast=1.06";;
  c-bahn|c-kueche|c-sofa) echo "eq=saturation=.88:contrast=1.04:gamma=1.16";;
  c-schuh) echo "eq=saturation=.9:contrast=1.04:gamma=1.1";;
  *) echo "eq=saturation=.95:contrast=1.06";; esac; }
eine(){ n=$1; mkdir -p b/$n; ffmpeg -v error -i $n.mp4 -vf "fps=24,scale=1080:1920:flags=lanczos,$(farbe $n)" -q:v 2 b/$n/r%04d.jpg && uv run --no-project --with opencv-python-headless --with numpy python ../../kino/zwischen.py b/$n 2>/dev/null; }
for f in ${@:-$(ls c-*.mp4 | grep -v -e c-lauf.mp4 -e c-hantel2)}; do n=${f%.mp4}; [ -d b/$n ] && continue
  while [ $(jobs -rp | wc -l) -ge 4 ]; do sleep .3; done; eine $n & done; wait
# Der Familienfilm braucht die Kueche viermal so langsam: dieselben Bilder noch einmal verdoppelt
[ -d b/c-kueche ] && [ ! -d b/c-kueche2 ] && { mkdir b/c-kueche2; for i in b/c-kueche/*.jpg; do cp $i b/c-kueche2/r$(basename $i); done; uv run --no-project --with opencv-python-headless --with numpy python ../../kino/zwischen.py b/c-kueche2 2>/dev/null; }
{ echo -n "window.KINO_LAENGE={"; for d in b/*/; do n=$(basename $d); echo -n "\"$n\":$(ls $d | wc -l),"; done; echo "};"; } > laenge.js; cat laenge.js
