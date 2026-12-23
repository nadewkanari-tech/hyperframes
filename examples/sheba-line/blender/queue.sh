#!/bin/bash
# Render shots in order at full size, then encode each plate to plates/<shot>.mp4
cd "$(dirname "$0")/.."
FF=/home/user/hyperframes/node_modules/.bun/ffmpeg-static@5.3.0/node_modules/ffmpeg-static/ffmpeg
for s in "$@"; do
  xvfb-run -a -s "-screen 0 1280x1024x24" blender -b --python blender/render.py -- "$s" 2>&1 | grep -E "Error|Traceback|done|frame [0-9]*0/" 
  $FF -y -loglevel error -framerate 24 -i "plates/$s/f_%04d.jpg" -c:v libx264 -pix_fmt yuv420p -crf 16 -preset medium -g 24 "plates/$s.mp4" && echo "[$s] encoded"
done
