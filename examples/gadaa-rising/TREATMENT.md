# Gadaa Rising

A one-minute vertical reel (1080×1920, 24 fps) in a shonen anime style: how the Oromo armies beat the bigger Abyssinian armies in the 1500s.

## The argument (balanced, from the sources)

- **Abyssinia had the bigger army.** The empire had armoured nobles, curved shotel swords and, from the 1540s, a few matchlock guns.
- **The Oromo had a system.** In 1593 the monk Bahrey, writing at the royal court, asked why the Oromo kept winning. His answer was that every Oromo man was trained to fight under Gadaa, while much of Abyssinian society (clergy, scribes, farmers) did not fight.
- **War came every eight years.** Each Gadaa class opened its eight-year term with a war expedition (buttaa), so every generation went to war young and together.
- **Speed and cavalry.** The Oromo fought light and fast, and by the late 1500s they had strong cavalry. They struck, withdrew and struck again.
- **Man to man it was even.** Armour and reach against speed and endurance. The reel shows both sides as capable. The duel is a draw, and nobody is a villain.
- **The outcome.** Within a century Oromo communities lived across much of the land. Gadaa was inscribed by UNESCO as intangible cultural heritage in 2016.

## How it is made (every repository in the workspace)

| Part                                                            | Tool                                                                                                              |
| --------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Six 10-second animated blocks, five hard cuts each              | Seedance 2.5 on Higgsfield, the user's free unlimited generations, 720p, 9:16                                     |
| The reel: captions, chapter tags, history cards, flashes, grain | **HyperFrames** + **GSAP** (`scripts/build.py`, `scripts/index.template.html`)                                    |
| Narration                                                       | **Lemo-Opuscar** Kokoro TTS (bm_george), word timings from faster-whisper                                         |
| Score and sound                                                 | **Lemo-Opuscar** sampler: ambassel mode in a 6/8 war feel; hooves, musket volley, cut whooshes (`scripts/mix.py`) |
| Cut-pacing study                                                | the user's reference compilation of anime fights, studied with the `watch` skill                                  |

## Running order

| Block | Time  | Chapter    | Picture                                                                                                                                                                               |
| ----- | ----- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1     | 0–10  | The rise   | Sunrise, Oromo warriors over the ridge, riders down into the valley                                                                                                                   |
| 2     | 10–20 | The empire | Imperial camp, the Ras, matchlocks, shields and drums                                                                                                                                 |
| 3     | 20–30 | Gadaa      | Assembly under the sycamore, the Gadaa leader's staff, the young ride out                                                                                                             |
| 4     | 30–40 | Speed      | Cavalry waves hit the flank, the volley, a spear on a hide shield, the line breaks (second take: the first drew tall rectangular shields with crosses, which this army did not carry) |
| 5     | 40–50 | Man to man | The duel on the hilltop, a draw                                                                                                                                                       |
| 6     | 50–60 | The system | Riders over the valleys, homesteads and herds, end card                                                                                                                               |

## Rebuild

```bash
cd ~/lemo-opuscar && .venv/bin/python core/tts/tts.py <proj>/lines.json <proj>/voices
python3 scripts/build.py
LIB=~/lemo-opuscar ~/lemo-opuscar/.venv/bin/python scripts/mix.py
npx hyperframes render . --fps 24 -o renders/gadaa-rising.mp4
```

The clips (`clips/b1.mp4`–`b6.mp4`) and the mix are not in git (size). The prompts are in `scripts/prompts.json`; regenerate a block with the same settings and drop it in `clips/`. After a new clip, update its cut times in `scripts/cuts.json` (ffmpeg scene detection) before re-running the mix.

The mix is normalized in two loudnorm passes to -14 LUFS, true peak -1.5 dB, 192k mp3.
