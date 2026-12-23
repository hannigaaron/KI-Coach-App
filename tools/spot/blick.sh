#!/bin/sh
# Kontaktbogen zur Ansicht: blick.sh <film> <bpm> <schläge ...>, ergibt aus/k-<film>-quer.jpg und -hoch.jpg
cd "$(dirname "$0")"; f=$1; bpm=$2; shift 2; P=""; n=0; for b in "$@"; do P="$P $(node -p "($b*60/$bpm).toFixed(2)")"; n=$((n+1)); done
rm -f aus/v-$f-*.jpg
node rechnen.cjs $f quer $P & node rechnen.cjs $f hoch $P & wait
ffmpeg -loglevel error -y -pattern_type glob -i "aus/v-$f-quer-*.jpg" -vf "scale=640:-1,tile=3x$(((n+2)/3))" -frames:v 1 aus/k-$f-quer.jpg
ffmpeg -loglevel error -y -pattern_type glob -i "aus/v-$f-hoch-*.jpg" -vf "scale=320:-1,tile=6x$(((n+5)/6))" -frames:v 1 aus/k-$f-hoch.jpg
