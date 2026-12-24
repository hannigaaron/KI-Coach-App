#!/bin/sh
# Setzt nur die Tonspur fertiger Filme neu: tonspur.sh kater ausreden ...
# Der Begrenzer läuft vierfach überabgetastet, sonst entstehen beim Wandeln nach
# AAC Spitzen über 0 dB, die kleine Lautsprecher als Knacken wiedergeben.
cd "$(dirname "$0")/aus"
miss() { ffmpeg -hide_banner -nostats -i "$1" -vn -af "$2" -f null - 2>&1 | awk '/I:/{v=$2} END{print v}'; }
for f in "$@"; do
  h="treble=g=3:f=4500"; g=$(node -p "(-14 - ($(miss ton-$f.wav "$h,ebur128"))).toFixed(2)")
  for i in 1 2 3; do
    k="$h,volume=${g}dB,aresample=192000,alimiter=limit=0.7:level=false:attack=3:release=80,aresample=48000"
    ist=$(miss ton-$f.wav "$k,ebur128"); g=$(node -p "Math.min($g + 3, $g + (-14 - ($ist))).toFixed(2)")
  done
  k="$h,volume=${g}dB,aresample=192000,alimiter=limit=0.7:level=false:attack=3:release=80,aresample=48000"
  for a in quer hoch; do [ -f daevo-$f-$a.mp4 ] || continue
    ffmpeg -loglevel error -y -i daevo-$f-$a.mp4 -i ton-$f.wav -map 0:v -map 1:a -c:v copy -af "$k" -ar 48000 -c:a aac -b:a 256k -shortest -movflags +faststart neu-$f-$a.mp4 && mv neu-$f-$a.mp4 daevo-$f-$a.mp4; done
done
