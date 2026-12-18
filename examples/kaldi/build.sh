#!/bin/sh
# Rebuild Kaldi and the Dancing Goats from scratch. Needs the Lemo-Opuscar library (core, voice and music tiers) and ffmpeg.
set -e
LIB=${LIB:-/home/user/lemo-opuscar}
P=$(cd "$(dirname "$0")" && pwd)
cd "$LIB"
sh "$P/tools/fonts.sh"
.venv/bin/python core/tts/tts.py "$P/lines.json" "$P/voices"                     # 1. voices (Kokoro; captions use "show" where it differs from the spoken "text")
.venv/bin/python core/tts/asr_check.py "$P/lines.json" "$P/voices" --lang en      # 2. speech check (the ASR spells the name Kaldi as Khaldi: expected)
node "$P/tools/story-json.mjs"                                                    # 3. timings → music/story.json
node core/render/events.mjs "$P"                                                  # 4. timeline → events.json
.venv/bin/python "$P/music/score.py"                                              # 5. score → music/score.wav
LIB="$LIB" .venv/bin/python "$P/mix.py"                                           # 6. foley, ambience, voice, ducked score → mix.wav
node core/render/video.mjs "$P" --fps 24 --workers 3 --out "$P/out/video.mp4"     # 7. render (1524 frames)
# 8. mux at about -14 LUFS, true peak under -1 dB (mux.sh needs ffmpeg 7; this works with older ffmpeg too)
ffmpeg -v error -y -i "$P/out/video.mp4" -i "$P/mix.wav" -map 0:v -map 1:a -c:v libx264 -preset slow -crf 20 -pix_fmt yuv420p \
  -af "volume=2.9dB,alimiter=limit=0.8:attack=2:release=60:level=false,aresample=48000" -c:a aac -b:a 256k -shortest -movflags +faststart "$P/kaldi.mp4"
