#!/bin/sh
# Rebuild The Guest from source. Needs the Lemo-Opuscar library with its core deps and music tier,
# plus ffmpeg. The narration and the three ElevenLabs effects are already in audio/; this does not regenerate them.
set -e
LIB=/home/user/lemo-opuscar
P=$(cd "$(dirname "$0")" && pwd)
python3 "$P/tools/timeline.py"                                   # timeline.json + subtitles_en.srt
(cd "$LIB" && .venv/bin/python "$P/tools/mix.py" "$P")           # audio/mix.wav at −14 LUFS
(cd "$LIB" && node core/render/video.mjs "$P" --fps 30 --workers 3 --size 1080x1920 --out "$P/out/video.mp4")
# mux: copy the picture, AAC audio 0.5 dB down so the true peak stays under −1 dBTP (core/render/mux.sh does the same with ffmpeg 7+)
ffmpeg -y -v error -i "$P/out/video.mp4" -i "$P/audio/mix.wav" -map 0:v -map 1:a -c:v copy -af volume=-0.5dB -c:a aac -b:a 256k \
  -movflags +faststart -shortest "$P/the-guest.mp4"
(cd "$LIB" && node core/render/still.mjs "$P" 60.5 --size 1080x1920 --q 'nosub=1') && cp "$P/stills/t_60.5.jpg" "$P/poster.jpg"
echo "$P/the-guest.mp4"
