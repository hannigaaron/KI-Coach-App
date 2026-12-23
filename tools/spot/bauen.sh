#!/bin/sh
# Rechnet den ganzen Film, Bild und Ton, nach tools/spot/aus. Vorher: npm run build:demo und aufnehmen.cjs.
set -e
cd "$(dirname "$0")"
[ -f aus/ton.wav ] || node ton.mjs
for art in quer hoch; do
  node rechnen.cjs $art
  # Feines Korn gegen Streifen in den dunklen Verläufen, Ton auf -14 LUFS wie bei den grossen Plattformen
  ffmpeg -loglevel error -y -f concat -i aus/$art.txt -i aus/ton.wav -t 30 \
    -vf "noise=c0s=3:c0f=t+u,format=yuv420p" -af "treble=g=2.5:f=5000,loudnorm=I=-15.2:TP=-1.2:LRA=9" -ar 48000 \
    -c:v libx264 -preset slow -crf 17 -profile:v high -c:a aac -b:a 256k -movflags +faststart aus/daevo-spot-$art.mp4
  # Fassung für die Website: halbe Bildrate, ohne Korn, wenige Megabyte
  [ $art = quer ] && n=daevo-spot || n=daevo-spot-hoch
  mkdir -p ../../landing/video
  ffmpeg -loglevel error -y -i aus/daevo-spot-$art.mp4 -vf "hqdn3d=2:2:3:3,fps=30" -c:v libx264 -preset medium -crf 25 -profile:v high -pix_fmt yuv420p -c:a aac -b:a 160k -movflags +faststart ../../landing/video/$n.mp4
done
