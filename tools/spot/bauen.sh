#!/bin/sh
# Rechnet einen Film, Bild und Ton, nach tools/spot/aus: bauen.sh <film>
# ARTEN=hoch rechnet nur hochkant, so die Anzeigen aus format.js
# satz (der erste, auch für die Website), zeit, montag, apps, balance
# Vorher: npm run build:demo und node tools/spot/aufnehmen.cjs
set -e
cd "$(dirname "$0")"
f=${1:-satz}
if [ "$f" = satz ]; then
  [ -f aus/ton-satz.wav ] || node ton.mjs
  ton="treble=g=2.5:f=5000,loudnorm=I=-15.2:TP=-1.2:LRA=9"
else
  case $f in episch*) [ -f "aus/ton-$f.wav" ] || node stuecke5.mjs "$f";; esac
  [ -f "aus/ton-$f.wav" ] || { grep -q "^  $f[:(]" stuecke4.mjs && node stuecke4.mjs "$f"; } || { grep -q "^  $f:" stuecke3.mjs && node stuecke3.mjs "$f"; } || { grep -q "^  $f()" stuecke2.mjs && node stuecke2.mjs "$f" || node stuecke.mjs "$f"; }
  # Auf -14 LUFS mit fester Verstärkung: ein regelnder Pegel würde den Unterschied vor und nach dem Einsatz wegbügeln
  hell="treble=g=3:f=4500"
  ist=$(ffmpeg -hide_banner -nostats -i "aus/ton-$f.wav" -af "$hell,ebur128" -f null - 2>&1 | awk '/I:/{v=$2} END{print v}')
  ton="$hell,volume=$(node -p "(-14 - ($ist)).toFixed(2)")dB,aresample=192000,alimiter=limit=0.7:level=false:attack=2:release=60,aresample=48000"
fi
for art in ${ARTEN:-quer hoch}; do
  node rechnen.cjs "$f" $art
  # Feines Korn gegen Streifen in den dunklen Verläufen
  ffmpeg -loglevel error -y -f concat -i "aus/$f-$art.txt" -i "aus/ton-$f.wav" -shortest \
    -vf "noise=c0s=3:c0f=t+u,format=yuv420p" -af "$ton" -ar 48000 \
    -c:v libx264 -preset medium -crf 17 -maxrate 24M -bufsize 48M -profile:v high -c:a aac -b:a 256k -movflags +faststart "aus/daevo-$f-$art.mp4"
  rm -f "aus/$f-$art-"[0-3].mp4 "aus/$f-$art.txt"
  [ "$f" = satz ] || continue
  # Fassung für die Website: halbe Bildrate, ohne Korn, wenige Megabyte
  [ $art = quer ] && n=daevo-spot || n=daevo-spot-hoch
  mkdir -p ../../landing/video
  ffmpeg -loglevel error -y -i "aus/daevo-$f-$art.mp4" -vf "hqdn3d=2:2:3:3,fps=30" -c:v libx264 -preset medium -crf 25 -profile:v high -pix_fmt yuv420p -c:a aac -b:a 160k -movflags +faststart ../../landing/video/$n.mp4
done
