# Embabo, 1882

A 62-second vertical anime reel (six 10-second blocks, then a 2-second hold on the last frame) about the Battle of Embabo (6 June 1882), told from both sides.

## The argument

Two kings, Menelik of Shewa and Tekle Haymanot of Gojjam, both vassals of Emperor Yohannes IV,
fought for the rich south-west: Wollega, the Gibe Oromo kingdoms and Kaffa. Shewa won, largely
through the cavalry of Ras Gobena Dachi, an Oromo general. The reel does not pick a hero. Embabo
was won by Oromo horsemen for a Shewan king, and it opened the way to the conquest of much of the
Oromo country. Gobena is remembered both as a great general and as a collaborator; the reel ends
on that question.

Facts follow R. A. Caulk's 1975 article in the Journal of Ethiopian Studies, as summarised in
secondary sources. Casualty figures are given as "by one count". A tradition that Tekle Haymanot
was captured by a man who did not recognise him is left out, because it could not be checked.

## Tools

| Part                                               | Tool                                                                                                                               |
| -------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Character and army reference sheets                | Nano Banana 2.1 on Higgsfield, the user's free generations (`refs/`)                                                               |
| Six 10-second animated blocks with their own sound | Seedance 2.5 on Higgsfield, free generations, 720p, 9:16, the character sheets plus one frame of block 1 as an art-style reference |
| Narration                                          | **Lemo-Opuscar** Kokoro TTS (bm_lewis), names spelled phonetically for the voice, word timings from faster-whisper                 |
| Score                                              | **Lemo-Opuscar** sampler in the anchihoye mode (C Db F Gb A), 72 bpm (`scripts/mix.py`)                                            |
| Recorded effects                                   | Epidemic Sound catalog through Higgsfield: rifles, cannon, cavalry, clashes, crowd (`scripts/sfx.json`)                            |
| Composition, captions, cards                       | HyperFrames (`scripts/build.py`, `scripts/index.template.html`)                                                                    |

## Running order

| Block | Time  | Chapter     | Picture                                                                                    | Score                                                  |
| ----- | ----- | ----------- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------ |
| 1     | 0–10  | The prize   | Abay gorge, coffee forest, Gibe market with gold and ivory, the valley                     | Masenqo-like viola, krar plucks, drone                 |
| 2     | 10–20 | Two kings   | Menelik, Tekle Haymanot, Gojjam fords a river, a Remington loaded                          | Shewa's horn answered by Gojjam's trombone             |
| 3     | 20–30 | The general | Menelik hands Gobena a spear, Gobena on the ridge, his horsemen ride south-west            | The horse lope on kebero-like drums                    |
| 4     | 30–40 | Embabo      | The lines, a volley, a cannon, the melee, the smoke                                        | Full war ostinato, kept low under the guns             |
| 5     | 40–50 | The charge  | The Gojjam centre breaks, Gobena's charge, the king is thrown from his horse and taken     | Strings rise, theme peaks, a gong as he lands, silence |
| 6     | 50–62 | The cost    | The empty field, a letter for Menelik, an Oromo family watches the army pass, Gobena alone | Lament, a heartbeat drum, an open chord                |

## Consistency passes

Every block was checked against the character sheets and the other blocks before it was kept, and
regenerated or locally fixed when it failed:

- Menelik wears a black silk head wrap and Gobena his natural white hair (the first sheets gave
  both lion manes, which was wrong).
- Shewa wears red sashes and Gojjam blue. Where Seedance put a soldier in the other army's colour
  (the Gojjam river crossing, one of Tekle Haymanot's captors) or dressed the Oromo farming family
  in army red, the sash was recoloured inside that shot only, with a box, a time window and a hue
  band (`scripts/recolor.py`, rules in `scripts/recolor.json`). The free Seedance queue held the
  regenerations for over an hour, and the art is flat colour, so this was the cleaner fix.
- No blood: a take that showed a wound on Tekle Haymanot was replaced.
- One painterly look: blocks 2 to 6 carry a frame of block 1 as a style reference.
- Rifles are Remington breech-loaders with brass cartridges, not flintlocks.

Earlier takes are kept beside the clips as `*_take1.mp4` for comparison.

## Rebuild

```bash
cd ~/lemo-opuscar && .venv/bin/python core/tts/tts.py <proj>/lines.json <proj>/voices
python scripts/recolor.py clips/b2_take1.mp4 clips/b2.mp4 scripts/recolor.json b2   # likewise b5, b6
sh scripts/pad_last.sh clips/b6_src.mp4 clips/b6.mp4   # hold the last frame 2 s
python3 scripts/build.py
LIB=~/lemo-opuscar ~/lemo-opuscar/.venv/bin/python scripts/mix.py
npx hyperframes render . --fps 24 -o renders/embabo.mp4
```

The clips, reference sheets, effect files and the mix are not in git (size and licence). The
prompts and reference job ids are in `scripts/prompts.json`; the effect placements name their
Epidemic Sound titles in `scripts/sfx.json`.
