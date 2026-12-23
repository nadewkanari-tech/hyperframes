# Motalami · ሞተለሚ: credits

A 63-second reel about Motalami, the king of Damot in the 13th century. It is told in captions over
cel-shaded, anime-style stills that are brought to life in code. The edit is a "living illustration":
a camera that pushes in and cuts on the beat, eyes that blink and glow, embers, ash, feathers and god
rays, and flashes. It follows the general approach of a reference clip the film-maker shared. It uses
none of that clip's pictures, sound or characters.

## History and legend

- The kingdom of Damot, south of the Abay (Blue Nile), was a major power in the 13th century. Traditions
  say it raided Shewa and took tribute from it.
- Most of the story comes from the hagiography of Saint Tekle Haymanot (his Acts, or Gädl). In it:
  - Damot raiders under Motalami carry off his mother, Egzi'e Haraya;
  - the Archangel Michael returns her home;
  - years later, the grown monk goes to Damot, the sacred groves fall, and Motalami is baptized.
- These are church tradition, not an eyewitness record, so the reel presents the miracle as legend
  ("Legend says…", "The Acts of Tekle Haymanot say…").
- "Motalami" (also Motolomi) was a royal title of the kings of Damot as well as a name. Later rulers
  used it too, for example Motolomi Sato.
- Sources:
  - [Kingdom of Damot](https://en.wikipedia.org/wiki/Kingdom_of_Damot)
  - [Tekle Haymanot](https://en.wikipedia.org/wiki/Tekle_Haymanot)
  - [Motolomi Sato](https://en.wikipedia.org/wiki/Motolomi_Sato)
  - [Sewasew: ሞተለሚ](<https://en.sewasew.com/p/mota-la-mi-(%E1%88%9E%E1%89%B0%E1%88%88%E1%88%9A)>)
  - [DACB: Takla Haymanot](https://dacb.org/stories/ethiopia/takla-haymanot/)
  - [Beta maṣāḥǝft: Motalami](https://betamasaheft.eu/persons/PRS7188Motalami)
- Dress, crowns and settings are imagined. They are not reconstructions.

## Pictures

- The 14 stills in `assets/img/` are ElevenLabs image generations (gpt-image-2.5-sunburst), made with the
  film-maker's own ElevenLabs account. Use is subject to the ElevenLabs terms of that account.
- The eyelids, the blink and the glowing irises in the close-ups are drawn in code over the still.

## Music

- Synthesized in code (`tools/music.py`) at 90 BPM in D tizita minor. It uses the lemo-opuscar audio
  tools and the instrument functions from Still Water, The Guest and Anbessa:
  - a krar motif and masenqo drones;
  - a frame drum, hats, kick, clap and 808 for the two drops;
  - booms, scrapes and risers;
  - a D major turn for the angel and the baptism.
- The silences before each drop and before the last hit are half a beat long. The script writes the beat
  times to `tools/beats.json`, and the picture is cut to them.

## Fonts

- Noto Serif Ethiopic, by Google, SIL Open Font License 1.1: `assets/fonts/OFL-NotoSerifEthiopic.txt`.
- EB Garamond, by The EB Garamond Project Authors, SIL Open Font License 1.1: `assets/fonts/OFL-EBGaramond.txt`.

## Code libraries (MIT, licences in `scripts/vendor/LICENSES.txt`)

- perfect-freehand, by Steve Ruiz: the falling feathers and the anime speed lines on the drops.
- flubber, by Noah Veltman: the sun that morphs into a cross when the groves fall.
- Rough.js, by Preet Shihn: the hand-drawn ring around that cross, and the rules beside the end title.
  Its random source is replaced by a seeded one, so renders match.

## Tools

- Built with HyperFrames (this repository): `check`, `snapshot` and `render`. `scripts/build.py` inlines
  the libraries into `index.html`.
- Reviewed with claude-video (`/watch`).
