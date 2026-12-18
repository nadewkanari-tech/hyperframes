#!/bin/sh
# Loudness-finish the mix: two-pass loudnorm to -14 LUFS / -1 dBTP, then MP3 for the composition.
cd "$(dirname "$0")/.."
FF=/home/user/hyperframes/node_modules/.bun/ffmpeg-static@5.3.0/node_modules/ffmpeg-static/ffmpeg
IN=assets/audio/presente-mix.wav
M=$($FF -hide_banner -i $IN -af loudnorm=I=-14:TP=-1:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
v() { echo "$M" | grep "\"$1\"" | sed 's/.*: "\(.*\)".*/\1/'; }
$FF -y -hide_banner -loglevel error -i $IN -af "loudnorm=I=-14:TP=-1:LRA=11:measured_I=$(v input_i):measured_TP=$(v input_tp):measured_LRA=$(v input_lra):measured_thresh=$(v input_thresh):offset=$(v target_offset):linear=true" -ar 48000 -c:a libmp3lame -b:a 192k assets/audio/presente-mix.mp3
$FF -hide_banner -i assets/audio/presente-mix.mp3 -af ebur128 -f null - 2>&1 | grep -E "^\s+I:|Peak" | tail -2
