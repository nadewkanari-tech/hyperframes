#!/bin/sh
# Rebuild THE RECORD · PART 6 from source. Needs the Lemo-Opuscar library (core tools, .venv) and ffmpeg.
set -e
LIB=/home/user/lemo-opuscar
P=$(cd "$(dirname "$0")" && pwd)
# 1. voice (Kokoro) and word times; skip if voices/ already exists
[ -f "$P/voices/dur.json" ] || "$LIB/.venv/bin/python" "$LIB/core/tts/tts.py" "$P/lines.json" "$P/voices"
[ -f "$P/voices/words.json" ] || "$LIB/.venv/bin/python" "$LIB/core/tts/asr_check.py" "$P/lines.json" "$P/voices" --lang en
# 2. timeline (line starts, word times, subtitle cues)
python3 "$P/tools/timeline.py" "$P"
# film.js = shared engine (from ../../oromo-record/film.js) + tools/part.js + tools/part_overlay.js
python3 "$P/tools/assemble.py"
# 3. sound events from the page, then the mix
(cd "$LIB" && node core/render/events.mjs "$P")
LIB=$LIB "$LIB/.venv/bin/python" "$P/mix.py"
# 4. picture
(cd "$LIB" && node core/render/video.mjs "$P" --fps 24 --workers 3 --out "$P/out/video.mp4")
# 5. mux at about -14 LUFS (manual: the library's mux.sh needs ffmpeg 7)
AF="volume=${GAIN:--4.3}dB,alimiter=limit=0.6:attack=0.5:release=50:level=false,aresample=192000,alimiter=limit=0.66:attack=0.1:release=20:level=false,aresample=48000"
ffmpeg -y -i "$P/out/video.mp4" -i "$P/mix.wav" -map 0:v -map 1:a -af "$AF" \
  -c:v libx264 -preset medium -crf 24 -pix_fmt yuv420p -c:a aac -b:a 256k -shortest "$P/oromo-part6-federation.mp4"
"$LIB/.venv/bin/python" "$LIB/core/render/srt.py" "$P/out/cues.json" "$P/subtitles_en.srt"
(cd "$LIB" && node core/render/still.mjs "$P" 290 --q 'nosubs=1' --out "$P/out/poster")
