# Yekuno Amlak — the rise of a king (cartoon remake)

A two-minute vertical film (1080×1920, 24 fps) on how Yekuno Amlak took the Ethiopian throne in 1270, and on the
royal descent that was claimed for him afterwards. It is the same narration (Kokoro, voice bm_lewis) and the same history as the
painted-manuscript version, rebuilt as a cel-shaded storybook cartoon in the style of _The Ninth Eye_.

## Look

- Cel-shaded figures with ink outlines, curved terminator shading, rim light and paper texture. One rig (`scripts/rig.js`)
  draws every person, so a costume looks the same in every shot and under every light (`tone()` colours each costume by the scene's light).
- Costumes: Yekuno — white kemis with a red-green-gold tibeb hem, green cloak with a gold border, red sash, natural hair, short beard;
  crowned from the coronation on. The Zagwe king — purple robe with gold crosses, domed gold crown, grey beard. The abbot — ochre habit and cap.
  Priests — white turban and gabi with a blue hem. Men of Shewa — indigo robe, white turban. Soldiers wear their side on the sash (green / purple).
- Parallax camera on every shot; light rigs (multiply + screen) for torch, candle, moon, dawn, dusk.

## Tools used

- HyperFrames + GSAP: one paused timeline per scene drives `render(t)`; 23 scene compositions on one track, subtitles, grain, vignette.
- rough.js: the faceless parents sketched in the smoke; the strike through "Roha"; the "a claim, not a fact" stamp.
- perfect-freehand: the abbot's ornament, the scribe's ink figures, the plan drawn in the dirt, the genealogy vine.
- flubber: the rock block in Lalibela's hands becoming the cross church; the Aksum→Yekuno link breaking into pieces.
- Lemo-Opuscar audio: the score (72 bpm, D aeolian; harp, fiddles, recorder, frame drums, bells on real gold) played from CC0 sample
  libraries, and synthesised foley (chisels, sistrums, rope, hooves, blades, the door, the crown on the steps).

## Shots

| film time  | shot                                                                                |
| ---------- | ----------------------------------------------------------------------------------- |
| 0–4.6      | Dawn over the ambas; the title is written in gold                                   |
| 4.6–8.6    | Roha from above: the cross church in its pit, pilgrims circling                     |
| 8.6–13.0   | In the trench: masons cut the rock; crane up the facade                             |
| 13.0–18.2  | The Zagwe court: the old king enthroned, sistrums, incense                          |
| 18.2–22.8  | A wall painting: Lalibela's church takes shape; "Roha" struck, "Lalibela" written   |
| 22.8–29.8  | Lake Hayq at golden hour; the island church of Saint Stephen                        |
| 29.8–34.0  | The young Yekuno arrives; the abbot waits; his name is written in                   |
| 34.0–38.9  | Candlelight: the abbot Iyasus Mo'a teaches him                                      |
| 38.9–42.7  | A night fire; two faceless figures in the smoke drift apart                         |
| 42.7–47.8  | A later scribe draws them on his page — "written down long after"                   |
| 47.8–50.9  | The Zagwe king's eyes narrow                                                        |
| 50.9–56.0  | Mount Malot by moonlight: the rope, the drop, the run                               |
| 56.0–60.0  | Dawn council: the plan drawn in the dirt with a sword                               |
| 60.0–64.4  | Shewan riders come over the ridge; Yekuno raises his sword                          |
| 64.4–68.7  | Ansata, 1270: the armies meet; the duel                                             |
| 68.7–73.6  | The Zagwe king runs into a church; his crown rolls down the steps; the doors shut   |
| 73.6–78.0  | The crowning                                                                        |
| 78.0–81.5  | On the throne; courtiers whisper                                                    |
| 81.5–92.4  | The genealogy as a vine: Yekuno → the kings of Aksum → Solomon & the Queen of Sheba |
| 92.4–97.4  | The Kebra Nagast, written c. 1320 — after his death in 1285                         |
| 97.4–103.5 | The Aksum link breaks; "a claim, not a fact"                                        |
| 103.5–110  | A road of crowns, 1270 → 1974                                                       |
| 110–120    | The old king at the lake at dusk; end card with sources                             |

## History (as told)

- The Zagwe ruled from Roha (later Lalibela), with its rock-hewn churches; the city's later name comes from King Lalibela.
- Yekuno Amlak was a local lord of Amhara near Lake Hayq. Traditions link him to the monastery of Saint Stephen and its abbot Iyasus Mo'a.
- His parents are not known from any contemporary source; the names in traditions were written down long after.
- Tradition says the Zagwe king imprisoned him on Mount Malot and that he escaped.
- He won support in Amhara and Shewa, including from the Muslim Sultanate of Shewa, and defeated the Zagwe at Ansata in 1270; the Zagwe king was killed in a church.
- The descent from Aksum and from Solomon and the Queen of Sheba is set out in the Kebra Nagast (c. 1314–1322), about forty years after his death.
  There is no contemporary evidence for it; historians treat it as legitimation for the new dynasty. His real origins are unknown.

Sources: Taddesse Tamrat, _Church and State in Ethiopia, 1270–1527_ (1972); G. W. B. Huntingford, _The Glorious Victories of Amda Seyon_ (1965);
Harold G. Marcus, _A History of Ethiopia_ (1994).
