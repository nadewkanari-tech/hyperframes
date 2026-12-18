#!/bin/sh
# Wayna Daga — rebuild the reel from source. Needs the lemo-opuscar library (github.com/lemomo-ai/lemo-opuscar)
# with its core and voice deps installed (setup.sh deps voice).
set -e
LIB=${LIB:-/home/user/lemo-opuscar}
P=$(cd "$(dirname "$0")" && pwd)
cd "$LIB"
# 1. narration (Kokoro) → voices/*.wav and voices/dur.json; ASR check → voices/words.json
.venv/bin/python core/tts/tts.py "$P/lines.json" "$P/voices"
.venv/bin/python core/tts/asr_check.py "$P/lines.json" "$P/voices" --lang en || true
# 2. sound cues from story.js, then score + foley + narration → mix.wav
node "$P/tools/cues.mjs"
.venv/bin/python "$P/tools/score.py" "$P"
# 3. picture: 1080×1920, 60 fps, tilt-shift on
node core/render/video.mjs "$P" --fps 60 --workers 3 --q 'ss=1&tilt=1' --size 1080x1920 --out "$P/out/video.mp4"
# 4. mux at about −14 LUFS (core/render/mux.sh needs ffmpeg 7 or newer; this works with older ones)
ffmpeg -y -i "$P/out/video.mp4" -i "$P/mix.wav" -map 0:v -map 1:a -c:v copy \
  -af "aresample=192000,volume=5.0dB,alimiter=limit=0.8:attack=1:release=60:level=disabled,aresample=48000" \
  -c:a aac -b:a 256k -movflags +faststart -shortest "$P/wayna-daga.mp4"
