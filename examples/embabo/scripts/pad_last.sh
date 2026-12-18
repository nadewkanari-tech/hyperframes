#!/bin/sh
# Hold the last frame of block 6 for 2 s so the closing line and end card can be read.
# Usage: sh scripts/pad_last.sh clips/b6_src.mp4 clips/b6.mp4
set -e
ffmpeg -hide_banner -loglevel error -y -i "$1" -vf "tpad=stop_mode=clone:stop_duration=2" -an -c:v libx264 -crf 14 -preset medium -pix_fmt yuv420p "$2"
