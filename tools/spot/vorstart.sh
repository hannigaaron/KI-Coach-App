#!/bin/sh
# Fassung für die Zeit vor dem Start im App Store: vorstart.sh zeit satz ...
# Derselbe Film, nur der Knopf am Ende sagt "Jetzt folgen". Gerechnet wird nur das Ende.
cd "$(dirname "$0")"; mkdir -p aus/vorstart
for f in "$@"; do
  alt=$f; [ $f = satz ] && alt=spot
  ab=$(CTA="${CTA:-Jetzt folgen}" node rechnen.cjs $f hoch | tail -1); echo "$f ab $ab"
  ffmpeg -loglevel error -y -i aus/daevo-$alt-hoch.mp4 -f concat -i aus/$f-hoch.txt -filter_complex "[0:v]trim=0:$ab,setpts=PTS-STARTPTS,format=yuv420p,setsar=1[a];[1:v]noise=c0s=3:c0f=t+u,format=yuv420p,setsar=1,setpts=PTS-STARTPTS[b];[a][b]concat=n=2:v=1[v]" -map "[v]" -map 0:a -c:a copy -r 60 -c:v libx264 -preset medium -crf 17 -maxrate 24M -bufsize 48M -profile:v high -movflags +faststart aus/vorstart/daevo-$f.mp4
  rm -f aus/$f-hoch-[0-3].mp4 aus/$f-hoch.txt
done
