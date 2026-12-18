#!/bin/bash
# first and last frame of each shot at half size -> /tmp/claude-0/prev/<shot>
cd "$(dirname "$0")/.."
for s in "$@"; do
  n=$(python3 -c "import sys; sys.path.insert(0,'blender'); from shots import SHOTS; a,b=SHOTS['$s']['t']; print(max(2,round((b-a)*24)))")
  xvfb-run -a -s "-screen 0 1280x1024x24" blender -b --python blender/render.py -- "$s" --still 1,$n --res 540x960 --out /tmp/claude-0/prev/$s 2>&1 | grep -E "Error|Traceback|done|line [0-9]+" | head -8
done
