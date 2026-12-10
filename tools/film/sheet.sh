#!/bin/bash
# Contact sheets of a folder of shots: four frames of each (first, a third, two thirds, last), nine shots a sheet.
#   tools/film/sheet.sh <folder of shots> <out prefix> [shot ...]
dir="$1"; out="$2"; shift 2
tmp=$(mktemp -d)
if [ $# -gt 0 ]; then list="$@"; else list=$(cd "$dir" && ls *.mp4 | sed 's/\.mp4$//'); fi
n=0
for s in $list; do
  f=$(ffprobe -v error -count_packets -select_streams v -show_entries stream=nb_read_packets -of default=nk=1:nw=1 "$dir/$s.mp4" | head -1 | tr -dc 0-9)
  a=$(( (f-1)/3 )); b=$(( 2*(f-1)/3 )); c=$(( f-1 ))
  ffmpeg -v error -y -i "$dir/$s.mp4" -vf "select='eq(n,1)+eq(n,$a)+eq(n,$b)+eq(n,$c)',scale=640:-2,tile=4x1:padding=4,drawtext=text='$s':x=8:y=8:fontsize=20:fontcolor=yellow:box=1:boxcolor=black@0.6" -frames:v 1 "$tmp/$(printf %03d $n).png"
  n=$((n+1))
done
i=0; k=0
set -- "$tmp"/*.png
while [ $# -gt 0 ]; do
  batch=(); for j in 1 2 3 4 5 6 7 8 9; do [ $# -gt 0 ] && batch+=("$1") && shift; done
  args=(); for b in "${batch[@]}"; do args+=(-i "$b"); done
  if [ ${#batch[@]} -gt 1 ]; then ffmpeg -v error -y "${args[@]}" -filter_complex "vstack=inputs=${#batch[@]}" -q:v 3 "$out-$k.jpg"; else ffmpeg -v error -y -i "${batch[0]}" -q:v 3 "$out-$k.jpg"; fi
  k=$((k+1))
done
rm -rf "$tmp"; ls "$out"-*.jpg
