#!/bin/sh
# tests/tours.sh kitchen:5 forest:7 ... : по одному листу кадров на каждый мир и петлю
for a in "$@"; do timeout 58 node tests/tour.mjs ${a%%:*} ${a##*:} & done; wait
cd shots; for a in "$@"; do b=t-${a%%:*}-${a##*:}
ffmpeg -v error -y -i $b-0.png -i $b-1.png -i $b-2.png -i $b-3.png -i $b-4.png -filter_complex "[0]scale=390:-1[a];[1]scale=390:-1[b];[2]scale=390:-1[c];[3]scale=390:-1[d];[4]scale=390:-1[e];[a][b][c][d][e]hstack=5" T-${a%%:*}-${a##*:}.jpg; done; ls T-*
