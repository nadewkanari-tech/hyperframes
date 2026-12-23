# Anbessa · አንበሳ: credits

A 13-second test of a "living illustration" edit: one painted still brought to life with code, cut to music.
The warrior is an original, made-up character. The edit borrows the general look of a reference clip
the film-maker shared (an extreme close-up of glowing eyes, slow push, blink, beat-cut drop). It uses
none of that clip's pictures, sound or characters.

## Pictures

- The painted still (`assets/img/open.jpg`): ElevenLabs image generation (gpt-image-2.5-sunburst), made with the film-maker's own ElevenLabs account.
- The eyes-closed twin (`assets/img/shut.jpg`): an ElevenLabs edit of that still (Seedream 5.5). It was aligned to the original in code, and only the lids were blended in, so the blink is seamless.
- Use is subject to the ElevenLabs terms of the account that made them.

## Music

- Synthesized in code (`tools/music.py`) at 90 BPM, using the instrument functions from Still Water and The Guest:
  - a krar motif and a bowed masenqo drone;
  - a sub boom and a string scrape;
  - a new half-time kick, clap, hats and 808 for the drop.
- The silences before the drop and the last hit are half a beat long.
- These use the lemo-opuscar audio tools. The script writes the beat times to `tools/beats.json`, and the picture is cut to them.

## Fonts

- Noto Serif Ethiopic, by Google, SIL Open Font License 1.1: `assets/fonts/OFL-NotoSerifEthiopic.txt`.
- EB Garamond, by The EB Garamond Project Authors, SIL Open Font License 1.1: `assets/fonts/OFL-EBGaramond.txt`.

## Code libraries (MIT, licences in `scripts/vendor/LICENSES.txt`)

- perfect-freehand, by Steve Ruiz: the ochre drips running down the cheeks, and the lion-mane strands swaying in front of the face.
- flubber, by Noah Veltman: the pupils, which morph from round to a slit on the drop.
- Rough.js, by Preet Shihn: the hand-drawn rules beside the title. Its random source is replaced by a seeded one, so renders match.

## Tools

- Built with HyperFrames (this repository): `check`, `snapshot` and `render`. `scripts/build.py` inlines the libraries into `index.html`.
- Reviewed with claude-video (`/watch`).
