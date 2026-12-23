# Still Water · ጸጥ ያለ ውሃ: credits

A made-up story. Tesfaye, Almaz, Hiwot, the rule and what is in the lake are all fictional. Lake Tana and its island
churches are real places; nothing in this film is a real custom or legend of them.

## Voice and sound effects

- Narration: ElevenLabs text-to-speech, voice "Alan Ace", made with the film-maker's own ElevenLabs account.
- Splash ("plunge") and the scream under water ("drowned"): ElevenLabs sound effects, made with the same account.
- Boom, door creak, fire, heartbeat and the scare: reused from The Fourth Cup (`examples/fourth-cup/assets/sfx`).
- Use is subject to the ElevenLabs terms of the account that made them.

## Music and other sound

- The score and most of the foley are synthesized in code (`tools/mix.py`), using the instrument and foley functions written for The Guest:
  - a krar (lyre), physically modelled;
  - a bowed drone like a masenqo;
  - a frame drum;
  - the island bell, built from the partials of a church bell;
  - water lapping, drops, frogs, wind, creaks and steps.
- These use the lemo-opuscar audio tools (`core/audio`).

## Fonts

- Noto Serif Ethiopic, by Google, SIL Open Font License 1.1: `assets/fonts/OFL-NotoSerifEthiopic.txt`.
- Captions and the Latin title use EB Garamond, as in The Fourth Cup.

## Code libraries (MIT, licences in `scripts/vendor/LICENSES.txt`)

- perfect-freehand, by Steve Ruiz: the brush outlines (ink pass), the ripples, papyrus and the reaching arms.
- Rough.js, by Preet Shihn: hand-drawn hachure in place of the ruled hatching. Its random source is replaced by a seeded one, so renders match.
- flubber, by Noah Veltman: the mouths. The reflection's smile, the grin that is too wide, and the scream in the jar are all shape morphs.

## Tools

- Built with HyperFrames (this repository): the composition runtime, `check`, `snapshot` and `render`.
- The drawing kit is The Fourth Cup's (`common.js`, `human.js`, `cast.js`, `horror.js`). The camera and the ink pass come from Four Bad Years (`examples/minas`).
- Reviewed with claude-video (`/watch`).
