#!/bin/sh
# King of Damot — rebuild the film from source. Needs the lemo-opuscar library (github.com/lemomo-ai/lemo-opuscar) with its
# core deps and the voice tier installed (setup.sh deps voice).
set -e
LIB=${LIB:-/home/user/lemo-opuscar}
P=$(cd "$(dirname "$0")" && pwd)
cd "$LIB"
# 1. narration and dialogue (Kokoro, local) + speech check
.venv/bin/python core/tts/tts.py "$P/lines.json" "$P/voices"
.venv/bin/python core/tts/asr_check.py "$P/lines.json" "$P/voices"
# 2. score + ambience + foley + voices → mix.wav (music alone → music/score.wav)
.venv/bin/python "$P/tools/score.py" "$P"
# 3. picture: 1920×1080, 30 fps, tilt-shift on
node core/render/video.mjs "$P" --fps 30 --workers 2 --q 'ss=1&tilt=1' --out "$P/out/video.mp4"
# 4. mux at −14 LUFS, no extra grain
sh core/render/mux.sh "$P/out/video.mp4" "$P/mix.wav" "$P/king-of-damot.mp4" 30 0
# 5. subtitles from the same cue list the overlay uses
python3 core/render/srt.py "$P/tools/cues.json" "$P/subtitles_en.srt"
