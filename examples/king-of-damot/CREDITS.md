# King of Damot — credits and sources

A 99-second narrated 2.5D pixel-diorama film about Motalami, the title of the kings of Damot. Everything on screen
(sets, characters, the archangel, the map) is drawn in code; the score and sound effects are synthesized.

## Third-party material

| What                                                                                                                            | Where it is used                                                        | Licence                                                                                            |
| ------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| **Kokoro-82M** text-to-speech (voices `bm_fable` narration, `am_onyx` Motalami, `bm_daniel` Tekle Haymanot), run locally        | `voices/*.wav`                                                          | Apache-2.0 (hexgrad/Kokoro-82M)                                                                    |
| **Cinzel** (Natasha Raissa)                                                                                                     | titles, chapter labels, name plates                                     | SIL OFL 1.1, `fonts/OFL-Cinzel.txt`                                                                |
| **Cormorant Garamond** (Christian Thalmann)                                                                                     | subtitles, dialogue                                                     | SIL OFL 1.1, `fonts/OFL-CormorantGaramond.txt`                                                     |
| **Noto Serif Ethiopic** (Google)                                                                                                | ሞተለሚ on the title card                                                  | SIL OFL 1.1, `fonts/OFL-NotoSerifEthiopic.txt`                                                     |
| **three.js** r170                                                                                                               | 3D rendering (loaded from the library's node_modules, not bundled here) | MIT                                                                                                |
| Rendering engine pieces `px.js`, `kit.js`, `fx.js`, `post_ts.js`, adapted from the HD-2D style demo of the Lemo-Opuscar library | sets, sprites, light, tilt-shift                                        | MIT — Copyright (c) 2026 SecondFirst Pty Ltd (github.com/lemomo-ai/lemo-opuscar, LICENSES/MIT.txt) |
| Render, TTS, mux and sound-effect tools (`core/`) of the same library, used at build time                                       | `build.sh`                                                              | MIT, as above                                                                                      |

No samples, stock footage, photographs or recorded music are used. The score (`tools/score.py`) is synthesized:
a bowed masenqo-like tone, a plucked krar-like lyre (the library's `pluck` physical model), frame drums, bells.

## History and legend

The film tells the **traditions** about Motalami and frames them as such ("Legend says", "The saint's Acts say", "They say").

- Damot was a kingdom south of the Abay (Blue Nile), in present-day western Shewa / Wällägä; it was the dominant
  power on the Shewan plateau in the 13th century, took tribute from Shewa and defeated armies sent against it.
- _Motalami_ was a royal title rather than a personal name, and it is still attested in the 15th century.
- The raid, the capture of Egzi'e Haraya and her rescue by the Archangel Michael, Tekle Haymanot's mission, the freeing
  of captive priests with their tabot, and Motalami's baptism come from the hagiography (Gädlä Täklä Haymanot).
  Historians treat them as pious tradition, not as a record; the old cults (the deity Däsk, the sanctuary on Mount
  Bilat) continued in Damot into the 15th–16th centuries.
- Amda Seyon conquered Damot around 1316/17 (the date is given as "around 1317" in the narration).
- The proposed link between Motalami and the Wolaita ruler Motolomi Sato is not settled; the film does not make it.

Sources consulted: Encyclopaedia Aethiopica entries on Damot and Motalami (via Sewasew), Wikipedia "Damot (kingdom)"
and "Motalami", the Dictionary of African Christian Biography on Tekle Haymanot.

Costumes, buildings and banners are imagined for a 13th-century highland setting; they are not reconstructions.

You are responsible for the materials you add or publish with this film.
