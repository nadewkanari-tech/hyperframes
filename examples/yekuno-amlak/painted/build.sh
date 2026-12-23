#!/bin/sh
# One command: Yekuno Amlak (Gilded Illumination), 120 s, 1080x1920 at 30 fps
#   sh build.sh                  events, mix, subtitles, picture, master (-14 LUFS), readcheck, poster
#   VOICE=1 sh build.sh          record the narration again first (Kokoro bm_lewis, from lines.json)
#   WORKERS=3 sh build.sh        more render workers (default 2)
# Needs the Lemo-Opuscar library (LIB), its voice tier (Kokoro) and the VSCO 2 CE + VCSL sample libraries.
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
LIB=${LIB:-/home/user/lemo-opuscar}
export LIB
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the Lemo-Opuscar library folder"; exit 1; }
PY=${PY:-"$LIB/.venv/bin/python"}
NAME=yekuno-amlak
WORKERS=${WORKERS:-2}
[ -n "${FFDIR:-}" ] && PATH="$FFDIR:$PATH"   # a folder holding ffmpeg 7+ (mux.sh refuses older ffmpeg)
cd "$LIB"
mkdir -p "$HERE/out"

# voice: one clip per line, then word timings for the subtitles
if [ "${VOICE:-0}" = "1" ] || [ ! -f "$HERE/voices/v12.wav" ]; then
  "$PY" core/tts/tts.py "$HERE/lines.json" "$HERE/voices"
fi

# subtitles (subs.js for the page, subtitles_en.srt beside the film) → events → score, foley, voice → picture → master
python3 "$HERE/make_subs.py"
node core/render/events.mjs "$HERE"
"$PY" "$HERE/audio.py"
node core/render/video.mjs "$HERE" --fps 30 --workers "$WORKERS" --size 1080x1920 --out "$HERE/out/video.mp4"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/$NAME.mp4" 30 1

# checks and poster (91.6 s: the whole family tree, gold vine complete, before the light tests it)
node core/render/readcheck.mjs "$HERE" --size 1080x1920 --step 0.2 > "$HERE/out/readcheck.txt" && echo "readcheck ok" || { tail -20 "$HERE/out/readcheck.txt"; echo "readcheck: see out/readcheck.txt"; }
ffmpeg -v error -y -ss 91.6 -i "$HERE/$NAME.mp4" -frames:v 1 -q:v 3 "$HERE/poster.jpg"
echo "done: $HERE/$NAME.mp4"
