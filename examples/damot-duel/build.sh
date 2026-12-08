#!/bin/sh
# Damot Duel — rebuild the film from source. Needs the lemo-opuscar library (github.com/lemomo-ai/lemo-opuscar)
# with its core deps installed (setup.sh deps). No voice tier: the film has no speech.
set -e
LIB=${LIB:-/home/user/lemo-opuscar}
P=$(cd "$(dirname "$0")" && pwd)
# 1. sound cues from the choreography (film times of every hit, swing and footfall)
node "$P/tools/cues.mjs"
# 2. score + foley + ambience → mix.wav (score alone → music/score.wav)
cd "$LIB"
.venv/bin/python "$P/tools/score.py" "$P"
# 3. picture: 1920×1080, 60 fps, tilt-shift on
node core/render/video.mjs "$P" --fps 60 --workers 3 --q 'ss=1&tilt=1' --out "$P/out/video.mp4"
# 4. mux at −14 LUFS, no extra grain (mux.sh needs ffmpeg 7 or newer)
sh core/render/mux.sh "$P/out/video.mp4" "$P/mix.wav" "$P/damot-duel.mp4" 60 0
