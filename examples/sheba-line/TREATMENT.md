# The Queen, the King and the Ark

A 100-second vertical film (1080×1920, 24 fps) on the Ethiopian legend of King Solomon, Makeda, Queen of Sheba,
and their son Menelik, as the Kebra Nagast tells it, and on the Solomonic line that the legend kept on the throne
from 1270 to 1974. It ends on what history can and cannot say: the line is a legend, but it held a throne for seven centuries.

## How it is made

- **Blender** builds and renders every place as a cel-shaded 3D plate (`blender/sets/*.py`, `blender/shots.py`,
  `blender/render.py`). Materials are toon ramps with ink outlines (inverted hull), painted skies seen only by the camera,
  one hard sun. Each shot has an eased camera move. `render.py` also writes `track.json`: for each frame, the screen position,
  scale (pixels per metre) and depth of named anchors in the set (a terrace, a throne step, the Ark's poles, each crown).
- **HyperFrames + GSAP** draw the cast over the plates (`scenes/*.js`). The characters are the 2D cartoon rig from the
  Yekuno Amlak film (`scripts/rig.js`), so they keep their look. Each one stands on a tracked anchor and is scaled by its
  pixels per metre, so they stay on the floor and keep their size as the camera moves. On the dunes they walk the skyline
  found in the plate (`scripts/skyline.py`).
- **rough.js**: the city that Tamrin's story sketches in the torch smoke; the CLAIMED and LEGEND stamps; the timeline from Solomon to Aksum.
- **perfect-freehand**: the title flourish, the question marks, the underline on the 1955 constitution, the golden line that breaks.
- **flubber**: Makeda's three questions turning into stars as Solomon answers them.
- **Lemo-Opuscar audio**: the score is 66 bpm in D dorian, with harp for the begena, recorder for the washint,
  violin for the masenqo, frame drums for the kebero and organ and strings underneath. It is played from CC0 sample libraries.
  The foley is synthesised: torch fire, wind, camel bells, hooves, the Ark's hum, the censer chain, quills and paper.
- **Voice**: Kokoro, voice bm_lewis (`scripts/tts.py`). Subtitles are timed to the words with faster-whisper (`scripts/subs.py`).

## Costumes

- Makeda: dark brown skin, white kemis, tibeb hem in purple, gold and green, crimson cloak, shuruba braids, a gold diadem.
- Solomon: blue robe, crimson mantle, dark beard, a seven-pointed crown tipped with pearls.
- Menelik: white kemis with a red-green-gold tibeb, blue cloak, natural hair, short beard.
- Tamrin: ochre travelling robe and turban. The sons of the priests: white turban and gabi.
  The guardian monk: ochre habit and cap.

## Shots

| film time | plate (Blender)                    | scene                                                                  |
| --------- | ---------------------------------- | ---------------------------------------------------------------------- |
| 0–9.6     | Aksum stelae at dawn, rising crane | title in gold; ክብረ ነገሥት · Kebra Nagast                                 |
| 9.6–17    | Makeda's terrace by torchlight     | Tamrin tells of Solomon; Jerusalem sketches itself in the smoke        |
| 17–22.8   | dunes at sunset                    | the caravan on the crest: camels, the queen under a parasol            |
| 22.8–26   | Jerusalem at dusk, aerial          | the temple, swallows, a glint                                          |
| 26–32     | Solomon's throne hall by day       | three questions fly to the king and come back as stars; she bows       |
| 32–35.4   | palace balcony by moonlight        | the ring passes from his hand to hers                                  |
| 35.4–38.6 | the terrace at dawn                | Makeda holds Menelik                                                   |
| 38.6–44.2 | the throne hall by lamplight       | Menelik shows the ring; the king knows him                             |
| 44.2–47.4 | dunes at night                     | the procession south with torches; nothing is shown of what it carries |
| 47.4–52.6 | the inner sanctum                  | two sons of the priests take the Ark's poles and lift it               |
| 52.6–62.4 | Mary of Zion, Aksum, at dusk       | light at the door; the guardian monk raises his cross                  |
| 62.4–74.4 | a hall of crowns                   | one crown per ruler; Yekuno Amlak's is stamped CLAIMED                 |
| 74.4–84.6 | the end of the hall                | the 1955 constitution, Article 2; Haile Selassie's lamp goes out       |
| 84.6–100  | Aksum at dusk, pulling away        | the line breaks; 1 Kings 10; ≈1,000 years; LEGEND; 1270–1974; end card |

## Honesty

The film says "the book says" and "it says" wherever it tells the legend. The last line sets out what is known:
the Bible never names the queen, Aksum rose about a thousand years after Solomon, and no historian can trace the line.
The Ark is never shown leaving Jerusalem in the open, and at Aksum we see only the light at the door, as the tradition holds.

## Build

```bash
blender/queue.sh s01_aksum_dawn …            # render plates (xvfb-run blender -b) and encode plates/<shot>.mp4
python3 scripts/skyline.py s03_dunes_sunset  # skyline for the dune shots (also s10_dunes_night)
/home/user/lemo-opuscar/.venv/bin/python scripts/mix.py && sh scripts/finish.sh   # score + voice, -14 LUFS
python3 scripts/build.py                     # index.html: plates, scenes, track, subtitles, audio
npx hyperframes lint && npx hyperframes check && npx hyperframes render . --fps 24 -o renders/sheba-line.mp4
```
