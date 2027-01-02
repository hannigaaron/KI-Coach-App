#!/bin/bash
# kino/bauen.sh <film> [stimme]: Bild, Ton, fertig nach aus/daevo-kino-<film>.mp4. NURTON=1 tauscht nur den Ton.
# Stimme `ohne`: nur Musik und Effekte, leiser, damit eine Stimme darueber passt.
set -e; cd "$(dirname "$0")/.."; f=$1; st=${2:-ohne}; ziel=-13.5; [ $st = ohne ] && ziel=-16; node kino/pruefen.cjs
uv run --no-project --with numpy --with scipy python kino/ton.py $f $st 2>/dev/null
[ -n "$NURTON" ] || FPS=24 node rechnen.cjs kino$f hoch
ist=$(ffmpeg -hide_banner -nostats -i aus/kino/ton-$f.wav -af ebur128 -f null - 2>&1 | awk '/I:/{v=$2} END{print v}')
cd aus; printf "file '%s'\n" kino$f-hoch-{0,1,2,3}.mp4 > kino$f.txt
ffmpeg -loglevel error -y -f concat -i kino$f.txt -i kino/ton-$f.wav -shortest -vf "format=yuv420p" \
  -af "volume=$(node -p "($ziel - ($ist)).toFixed(2)")dB,aresample=192000,alimiter=limit=0.84:level=false:attack=3:release=80,aresample=48000" \
  -c:v libx264 -preset medium -crf 17 -maxrate 22M -bufsize 44M -profile:v high -c:a aac -b:a 256k -movflags +faststart daevo-kino-$f.mp4
ffprobe -v error -show_entries format=duration,size -of csv=p=0 daevo-kino-$f.mp4
