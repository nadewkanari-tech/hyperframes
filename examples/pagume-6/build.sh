#!/bin/sh
# Rebuild Pagume 6 from scratch. Needs the Lemo-Opuscar library (core, voice and music tiers) and ffmpeg.
set -e
LIB=${LIB:-/home/user/lemo-opuscar}
P=$(cd "$(dirname "$0")" && pwd)
cd "$LIB"
sh "$P/tools/fonts.sh"
.venv/bin/python core/tts/tts.py "$P/lines.json" "$P/voices"                     # 1. voices (Kokoro)
node core/render/events.mjs "$P"                                                  # 2. timeline → events.json
LIB="$LIB" .venv/bin/python "$P/mix.py"                                           # 3. sound: rain, hum, radio, foley, phone, drone → mix.wav
.venv/bin/python core/tts/asr_check.py "$P/lines.json" "$P/voices_fx" --lang en   # 4. speech check (Amharic names are expected to differ)
node core/render/video.mjs "$P" --fps 24 --workers 3 --out "$P/out/master.mp4"    # 5. render (3312 frames)
# 6. mux at about -14 LUFS, true peak under -1 dB. The mix has stretches of digital silence, so a fixed gain and two limiters
#    (the second at 4x sample rate, low enough that the AAC encode stays under -1 dBTP) are used instead of loudnorm.
AF="volume=10.6dB,alimiter=limit=0.6:attack=0.5:release=50:level=false,aresample=192000,alimiter=limit=0.66:attack=0.1:release=20:level=false,aresample=48000"
ffmpeg -v error -y -i "$P/out/master.mp4" -i "$P/mix.wav" -map 0:v -map 1:a -c:v libx264 -preset medium -crf 24 -pix_fmt yuv420p \
  -af "$AF" -c:a aac -b:a 256k -shortest -movflags +faststart "$P/pagume-6.mp4"
ffmpeg -hide_banner -nostats -i "$P/pagume-6.mp4" -af ebur128=peak=true -f null - 2>&1 | grep -E "^\s+(I|Peak):"
