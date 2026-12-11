# The Record — a series

A longer, part-by-part treatment of the material behind _The Record_ (`../oromo-record`), in the same
Archive Light Table style. Each part is a standalone film of about six to eight minutes, built only from
the supplied works of Deribie Mekonnen Demmeksa (all CC BY 4.0) and the witnesses quoted in them.
The author's own arguments are attributed on screen, and contested ones are marked as disputed.

| Part | Title                 | Covers                                                                                                                                  | Main source                                                   | Folder   |
| ---- | --------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- | -------- |
| 1    | The Ladder            | Age-sets and Gadaa grades, the five parties, the sixteen-year election, the handover, outside witnesses, limits                         | Age-sets and Gadaa-grades; Gadaa System in Practice           | `part1/` |
| 2    | The Law               | Heera Gadaa (the principles and laws), the Caffee, the pyramid of assemblies, separation of powers, the Boorana/Baarentuu confederation | Gadaa Constitution; Gadaa System: Republican and Federal      | `part2/` |
| 3    | The Campaigns         | Duula Galaa luba by luba, 1522–1618, as listed by Bahrey; the laws of war; Gadaa centres. The "reclaiming" thesis, flagged              | Duula Galaa                                                   | `part3/` |
| 4    | The Myths             | Absorption (moggaasaa, guddifachaa, gabbaro); the Mongol comparison; the Christian kingdom's own expansion; the Adal war                | Duula Galaa; Background to Self-determination                 | `part4/` |
| 5    | Kingdoms and Conquest | The Gibe monarchies, the Yejju at Gondar, Menelik's conquest, Gadaa suppressed, Gadaa today                                             | Duula Galaa; Gadaa System in Practice                         | `part5/` |
| 6    | The Federation        | The 1991–95 transition, the Charter, the 1995 constitution, its features and its challenges                                             | The Ethiopian Federation chapters (author's views attributed) | `part6/` |

Each part folder holds its own `CREDITS`, `FACTS.md` (every claim → page) and `build.sh`.
Each part's `tools/assemble.py` builds `film.js` from the shared light-table engine in
`../oromo-record/film.js` plus that part's `tools/part.js` and `tools/part_overlay.js`.

From Part 4 on, the light table also carries archive prints (public-domain or CC0 pictures from the
Library of Congress, the Cleveland Museum of Art and the Art Institute of Chicago) and a schematic map
sheet of the Horn drawn in code; each part's `CREDITS` lists them.
