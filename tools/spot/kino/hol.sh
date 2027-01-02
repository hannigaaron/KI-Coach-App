#!/bin/bash
# Laedt das Filmmaterial aus material.txt nach ../aus/kino. Was da ist, bleibt.
cd "$(dirname "$0")"; Z=../aus/kino; mkdir -p $Z
U=https://d8j0ntlcm91z4.cloudfront.net/user_3K34EhZZXWc3IrD6erkG6qh8Fsx
while read n d; do [ -n "$d" ] && [ "$n" != "#" ] && [ ! -s $Z/$n ] && { curl -sf -o $Z/$n $U/hf_$d || echo "FEHLT $n"; } & done < <(grep -v '^#' material.txt); wait
