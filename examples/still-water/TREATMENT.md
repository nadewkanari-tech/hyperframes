# Still Water · ጸጥ ያለ ውሃ

A 2-minute vertical horror reel (1080×1920, 120 s) in the hand-drawn ink style of The Fourth Cup.

**The rule.** On Lake Tana, when the island bell rings for the last time, you do not look down at the water.

| Time    | Scene | What happens                                                                                                                                                | Camera                                                                 |
| ------- | ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| 0–12    | hook  | The night lake. A pale face lies under the surface. On "look down at the water" its eyes open.                                                              | Slow tilt from the moon down into the water                            |
| 12–26   | lake  | Dusk. Tesfaye rows his papyrus tankwa and laughs at the rule. The net snags on something heavy and the boat jerks to a stop.                                | Slow push in, with a jolt on the snag                                  |
| 26–40   | fog   | Mist takes the shore and the village lamps. The bell rings: once, twice, the last time. He keeps his eyes on the sky.                                       | Drifts to the island for the bell, then pushes in to his face          |
| 40–54   | look  | He hauls the net and looks down. In the water his own face looks back up, afraid as he is, until it smiles first. The ripples stop.                         | Side view, then straight down into the water; a cut to his frozen face |
| 54–64   | pull  | Grey arms come up and take his hand. The splash. Then only the empty boat, rocking.                                                                         | Close on the hands, then a long pull back                              |
| 64–80   | door  | Wet footprints come up from the lake on their own. Inside, the door opens on Tesfaye, grey and dripping. He does not blink.                                 | Push to the door; in the hut, a slow push to his face                  |
| 80–92   | fire  | He sits by the fire and smiles at his daughter, then the smile grows too wide. His shadow on the wall is not a man's.                                       | In to his face for "too wide", then back to her                        |
| 92–110  | jar   | Hiwot goes to the water jar. In it, her father's real face screams under the water. Behind her, the man by the fire stands up, too tall. Scare, then black. | Follows her; straight down into the jar; rises toward him              |
| 110–120 | end   | The lake again. Title, the rule, "Do not look down." Under the water, eyes open, and it comes up at you.                                                    | Tilt down to the water                                                 |

**Look.**

- Ink outlines with line boil, as in The Fourth Cup. Each outline gets a perfect-freehand brush twin, and the ruled hatching becomes Rough.js hachure.
- Cold blue night against warm firelight. Dusk on the lake is the only warm exterior.
- People wear white gabi and netela. What came back from the lake is grey.

**Sound.**

- A masenqo-like drone and a krar carry the score. The krar plays warm on the lake and an out-of-tune lullaby by the fire.
- A synthesized church bell marks the rule.
- The scares come out of sucked-out silence: before "smiled first", before "too wide", before each scare, and the black after the jar.
- The mix is at −14 LUFS.

**Build.**

```
python3 scripts/build.py && python3 scripts/assemble.py
node <hyperframes>/.claude/skills/motion-doctrine/scripts/seam-stamp.mjs --ledger ledger.json --write index.html
cd "$LIB" && .venv/bin/python <project>/tools/mix.py <project>   # lemo-opuscar, writes assets/music/still-water-mix.wav
ffmpeg -i assets/music/still-water-mix.wav -b:a 192k assets/music/still-water-mix.mp3
npx hyperframes render --output renders/still-water.mp4
```
