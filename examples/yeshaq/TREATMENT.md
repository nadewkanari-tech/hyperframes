# Lord of the Sea

A two-minute vertical film about Yeshaq, Bahr Negus of the Ethiopian coast lands, from the arrival of the Portuguese in 1541 to his death in 1578.

## Idea

One man on one white horse, the same blue cloak in every reign. He ages, the emperors change around him, and the film ends where it began: the cliff over the Red Sea, with the horse and without the rider.

## How it is made

Everything on screen is drawn by code, live, on one canvas. No generated images and no video clips.

- `engine/core.js`: perspective camera in centimetres, figure lighting (shade, rim light, fog, cast shadow), cloth
- `engine/horse.js`, `engine/human.js`: jointed horse and people; feet are driven by distance covered so they do not slide
- `engine/env.js`: skies, ground, sea, ships, halls, armies, dust, fire, rain
- `engine/scenes.js`: the shots and the cuts
- `scripts/`: narration, subtitles, score and mix, page build

GSAP holds the clock, the titles and the subtitles. Every frame is a function of time, so renders repeat exactly.

## Build

```bash
uv run -q --with kokoro-onnx --with soundfile python scripts/tts.py
python3 scripts/build.py
uv run -q --with faster-whisper --with "av<14" python scripts/subs.py
python3 scripts/build.py
/path/to/lemo-opuscar/.venv/bin/python scripts/mix.py && sh scripts/finish.sh
npx hyperframes render . --fps 24 -o renders/yeshaq.mp4
```

## History

Sources: Wikipedia, "Yeshaq (Bahr Negus)" and "Ottoman-Ethiopian War (1557-1589)".

- Sources disagree on the year his revolt against Menas began, the terms of his deal with the Ottomans, and when they left Debarwa. The narration avoids fixing those points.
- His wounding, escape and return to die in battle come from a single account, so the narration says "it is said".
- No description of his appearance is known to us. His face, clothes, horse and the key on the table are invented.
