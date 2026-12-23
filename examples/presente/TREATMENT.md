# Presente

An original ghost story. Vertical 1080×1920, 24 fps, about two minutes.

## Story

Ethiopia, the rains of 1945. The Italian occupation ended four years ago, but the fort the Italians built on the ridge
above the (invented) village of Dur Amba is still standing, and no one goes near it. Dawit is a young clerk who can read
Italian. The new governor sends him up the mountain with a lantern, a can of kerosene and one order: burn the records.

At the gate, the old watchman Gebre will not take one step further. "Do not read the names aloud," he says. "They built
the road for the Italians. They are still waiting to be paid."

In the commandant's office there is a single ledger: 412 forced labourers, each with a date and one word, _morto_,
dead. Dawit means to burn it, but a clerk reads. He reads the first name aloud, and something knocks once. At the next
name, two knocks. Fog fills the courtyard, and thin men stand in it in rows. With every name he reads, someone in the
yard answers: _presente_.

At dawn Gebre climbs up. The office is empty, the lantern is cold, and the ledger lies open. It now holds 413 names,
and the last one, in fresh ink, is Dawit's. Beside it is one word: _presente_. The roll is still called on the ridge
when the rains come, and the ledger is waiting for a new clerk.

The film is fiction. Its setting is real: during the occupation (1936–41), the Italian administration built roads
across the highlands, often with forced and badly paid local labour.

## Look

Everything on screen is made in code; no image model is used anywhere.

**The world is a Blender set built by a Python script** (`blender/world.py` and `blender/kit.py`): the flat-topped
mountain (an _amba_) rising out of the highlands, a switchback path up its south face, the fort on the rim with curtain
walls, towers, an arched gate and an iron grille, the commandant's block with a real interior (the office, with its
desk, shelves of files, a ledger, a portrait, a map and a stopped clock), and a village of thatched round houses at the
foot. Terrain is noise, materials are procedural (stone courses, strata, grass on the flats and rock on the cliffs),
and the fog is volumetric. Each shot is one still rendered by EEVEE with a depth pass, plus a list of anchors: where on
the image a person can stand, and how many pixels a metre is there. For shots where someone stands behind something
(the desk, the window frame, the grille) it also renders the foreground objects alone, on transparency.

**The people are drawn in code** (`scripts/cast.js`): jointed bodies of shaped parts (coat, scarf, shawl, rags, heads in
profile or from the front), painted in three depth layers, inflated into a height map and lit in WebGL like sculpture,
with a lantern or candle as the key light, a cold rim light and fog. They are placed and scaled from the Blender
anchors, so they stand on the set at the right size.

The film is a HyperFrames composition driven by one GSAP clock. Each frame:

- the plate is drawn in WebGL with a camera move: zoom, pan, and depth parallax from the depth pass;
- fog drifts through the far depths, the lantern breathes, lightning raises the exposure, and each knock shakes the
  frame;
- the cast is drawn over it, then the foreground layer over the cast;
- a 2D canvas draws the rain;
- the ledger rows are HTML text in a handwriting font, pinned to the page of the book on the desk. The last entry
  writes itself.

## Sound

No melody to lean on. Low strings and an organ pedal hold a drone on D, and tremolo violin clusters rise under the
fear. A far, flat, muted bugle plays an assembly call, which is the Italian roll call: it opens the film, comes back
when the dead stand in rows, and closes it.

The sound effects are synthesised:

- rain and thunder;
- the lantern, boots on rock and the iron gate;
- paper and pen;
- three knocks, a heartbeat and whispers.

The dead answer in a chorus of Kokoro voices (the Italian voice im_nicola plus several English voices), pitched down
and drenched in reverb. The narrator is Kokoro bm_lewis.
