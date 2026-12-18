# The Ninth Eye (ዘጠነኛው ዓይን)

An original Ethiopian horror short, about 2 minutes, 1920×1080, 24 fps.

## The story

In the highlands, when a child falls sick, the family sends for a _debtera_: a church-trained scribe who paints healing scrolls. A scroll is a net. Its painted eyes watch the eight watches of the night and keep the sickness out.

Debtera Haile is painting a scroll for a sick girl, Amata Maryam. He paints eight eyes in a ring around an empty centre. The rule is old: the ninth eye, the one in the middle, is painted at dawn and never before. Before dawn the ninth eye is not an eye; it is a door.

He works by one candle, and he finishes the eighth eye. Outside, the hyenas stop laughing. The pen lies on the table, but ink moves on the parchment on its own, and the ninth eye opens.

Out in the fog, between the eucalyptus trees, something tall opens its eyes one by one. On the wall of the hut, a second shadow rises behind the scribe's, and the candle goes out.

At dawn the girl is well. The scroll lies unrolled on the floor. The ninth eye is painted in the centre, and the angel's face at the top of the scroll has become Haile's face.

> A scroll always keeps what it catches.

The healing scroll is treated as a real protective tradition. The horror comes from breaking its rule, not from the tradition itself. No real group or person is the monster.

## How it is made (every repository in the workspace)

The film is a cel-shaded storybook cartoon: flat colour with hard light and shadow edges, dark ink outlines, paper grain, and one warm candle against blue night. Everything is drawn in code as SVG; there is no 3D. An early Blender version was dropped because the models looked stiff.

| Part                                                                                                                                                                 | Tool                                                                                                                                                                                     |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Characters (Haile, Amata, the many-eyed thing), the hut, the night landscape and the scroll, all drawn as SVG with cel-shaded gradients, rim light and paper texture | `scripts/kit.js`, `scripts/cast.js`, `scripts/sets.js`                                                                                                                                   |
| The film itself, with parallax camera moves, subtitles, grain and vignette                                                                                           | **HyperFrames** composition (`index.html`, `compositions/`) on paused **GSAP** timelines, following the `gsap-skills` patterns; `scripts/build.py` builds the scene files from `scenes/` |
| Brush strokes of ink on parchment                                                                                                                                    | **perfect-freehand**                                                                                                                                                                     |
| Sketchy halo and hatching                                                                                                                                            | **rough.js** (seeded)                                                                                                                                                                    |
| The ninth eye opening, and the angel's face turning into the scribe's                                                                                                | **flubber** shape morphs                                                                                                                                                                 |
| Narration (local, offline), score and sound design                                                                                                                   | **Lemo-Opuscar**: Kokoro TTS, the `sampler` instruments, `pluck` and `sfx` (`scripts/mix.py`)                                                                                            |
| Frame review of the render                                                                                                                                           | HyperFrames snapshot / check                                                                                                                                                             |

## Running order (seconds)

| #   | From | Length | Shot                                                                                                    |
| --- | ---- | ------ | ------------------------------------------------------------------------------------------------------- |
| 1   | 0    | 7      | Title: an inked eye opens, looks, and closes; the title in Ge'ez, then in English                       |
| 2   | 7    | 13     | Highland night: a tukul with a lit door among eucalyptus; hyena eyes in the grass; the camera pushes in |
| 3   | 20   | 12     | Inside: Haile writes by one candle; Amata sleeps with a fever                                           |
| 4   | 32   | 15     | From above: eight eyes painted one by one, then a push into the empty centre                            |
| 5   | 47   | 9      | The hush: Haile looks up; the hyena eyes in the doorway go out                                          |
| 6   | 56   | 12     | The ink crawls by itself; the ninth eye opens, and the other eight turn to look at it                   |
| 7   | 68   | 14     | Through the door: a hooded thing in the trees opens its eyes one by one, then it is close               |
| 8   | 82   | 11     | On the wall, a second shadow rises behind Haile's; the candle dies                                      |
| 9   | 93   | 7      | Black: the eyes, a heartbeat, then a grey line of dawn                                                  |
| 10  | 100  | 8      | Dawn: Amata wakes, well; Haile's empty gabi, turban and pen                                             |
| 11  | 108  | 10     | The scroll with nine eyes; the angel's face becomes Haile's                                             |
| 12  | 118  | 6      | End title and credits                                                                                   |

## Rebuild

```bash
python3 scripts/build.py                     # scenes/ -> compositions/ + index.html
LIB=~/lemo-opuscar ~/lemo-opuscar/.venv/bin/python scripts/mix.py   # sound mix (wav)
npx hyperframes render . --fps 24 -o renders/ninth-eye-master.mp4
```
