# Damot Duel — treatment

A 17.5-second fight test in the 2.5D pixel-diorama style (the look of _King of Damot_): hand-placed pixel sprites
standing in a lit 3D miniature set, tilt-shift focus, firelight. 1920×1080, 60 fps, no dialogue.

**Premise.** Night on the Damot border, thirteenth century. A Damot warrior (spear, leopard pelt, hide shield) and a
Shewan soldier (the sickle-bladed shotel, lion-mane headdress, red studded shield) fight in a ring of fires while
warriors of both sides watch. A Shewan village burns in the distance. The costumes and weapons are stylized; this
is an invented scene, not a recorded event.

## How the fight is built

- **Fighters** (`fighters.js`) are drawn from a small skeleton per pose — hip, shoulder, head, knees, feet, elbows,
  hands, weapon angle, shield position — about twenty poses each, packed into an atlas. Fast strikes get
  pixel _smear frames_ (a pale arc or speed lines baked into the pose) rather than motion blur.
- **Choreography** (`story.js`) is written in _action time_ τ as key poses with positions and easing. A time map
  turns it into film time: **hit-stops** freeze the fighters for 3–6 frames on every impact while the camera
  shakes and sparks keep flying, and the final pass runs at **0.2× slow motion**. Sounds are cued from the same map.
- **Impacts** (`arena.js`) sit at the weapon tip or the shield of the pose that lands the hit: streaking sparks,
  hide chips, dirt, dust puffs, a short flash and light, and in the overlay (`ui.js`) anime impact lines held
  through the hit-stop.

## Shots (film time)

| s         | shot                 | action                                                                                                                                               |
| --------- | -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0–2.2     | wide, slow push      | the standoff; fires, onlookers; "The Damot border · thirteenth century"                                                                              |
| 2.2–3.5   | tracking rush-in     | both charge; spear thrust meets shotel — clang, sparks, hit-stop                                                                                     |
| 3.5–4.8   | low 3/4, close       | the shotel bites the hide shield; a low slash, the spearman leaps it; thrust onto the red shield; a second thrust misses as the Shewan ducks away    |
| 4.8–6.3   | from the Shewan side | the shotel hooks around the shield and tears it away — it spins off and lands; an overhead cut into the dirt; a low spear sweep, the Shewan jumps it |
| 6.3–8.3   | low orbit            | second standoff, the drums stop; heartbeat, wind, embers                                                                                             |
| 8.3–11.4  | wide, low            | the last charge with speed lines; slow motion as the spearman leaps; the two cross in the air — white flash, a long ring                             |
| 11.4–13.0 | medium               | back to back, held; the shotel blade snaps and falls; the Shewan drops to one knee; the Damot side cheers                                            |
| 13.0–17.5 | crane up and back    | the ring, the fires, the burning village; title _Blade of Damot_                                                                                     |

## Sound

All synthesized (`tools/score.py`): a masenqo-like drone and krar figures, kebero-style frame drums at 150 BPM for
the fight, cut dead for the standoff; heartbeat and a slowed whoosh in the slow motion; metal clangs, hide thuds,
a hook scrape, dirt hits, whooshes and footsteps placed from `tools/cues.json`; wind and fire throughout.
