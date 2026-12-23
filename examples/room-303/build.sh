#!/bin/sh
# Rebuild Room 303 from scratch. Needs the Lemo-Opuscar library (core, voice and music tiers) and ffmpeg.
set -e
LIB=${LIB:-/home/user/lemo-opuscar}
P=$(cd "$(dirname "$0")" && pwd)
cd "$LIB"
sh "$P/tools/fonts.sh"
.venv/bin/python core/tts/tts.py "$P/lines.json" "$P/voices"                     # 1. voices (Kokoro)
node core/render/events.mjs "$P"                                                  # 2. timeline → events.json
LIB="$LIB" .venv/bin/python "$P/mix.py"                                           # 3. sound: room tone, foley, PA, radio, drone → mix.wav
.venv/bin/python core/tts/asr_check.py "$P/lines.json" "$P/voices_fx" --lang en   # 4. speech check on the processed voices
node core/render/video.mjs "$P" --fps 24 --workers 3 --out "$P/out/master.mp4"    # 5. render (about 1565 frames)
# 6. mux at about -14 LUFS, true peak under -1 dB (mux.sh needs ffmpeg 7; this works with older ffmpeg too)
ffmpeg -v error -y -i "$P/out/master.mp4" -i "$P/mix.wav" -map 0:v -map 1:a -c:v libx264 -preset medium -crf 21 -pix_fmt yuv420p \
  -af "volume=6dB,alimiter=limit=0.78:attack=2:release=60:level=false,aresample=48000" -c:a aac -b:a 256k -shortest -movflags +faststart "$P/room-303.mp4"
