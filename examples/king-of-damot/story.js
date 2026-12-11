// Timeline (seconds): shots, narration, events. 80 BPM → one bar = 3.0 s; chapter changes land on bar lines.
export const DUR = 99;
export const BAR = 3.0;
export const SHOTS = [
  { id: "mapTop", a: 0, b: 6 },
  { id: "mapPush", a: 6, b: 18 },
  { id: "raid", a: 18, b: 30 },
  { id: "angel", a: 30, b: 39 },
  { id: "walk", a: 39, b: 48 },
  { id: "court", a: 48, b: 54 },
  { id: "captives", a: 54, b: 60 },
  { id: "baptism", a: 60, b: 75 },
  { id: "after", a: 75, b: 87 },
  { id: "throne", a: 87, b: 99 },
];
export const SET_OF = {
  mapTop: "map",
  mapPush: "map",
  after: "map",
  raid: "village",
  angel: "village",
  walk: "court",
  court: "court",
  captives: "court",
  baptism: "court",
  throne: "court",
};
export const CHAPTERS = [
  { t: 0.6, n: "I", name: "The Kingdom south of the Abay" },
  { t: 18.3, n: "II", name: "The Raid" },
  { t: 39.3, n: "III", name: "The Monk" },
  { t: 60.3, n: "IV", name: "The Sacred Fire" },
  { t: 75.3, n: "V", name: "After" },
];
export const T = {
  labels: [8.2, 9.0, 9.8], // DAMOT, SHEWA, ABAY plates pop
  raiders: 18.6,
  grab: 24.4,
  kneel: 25.2,
  hush: 28.5,
  angel: 30.0,
  flee: 31.4,
  free: 33.2,
  monkIn: 39.0,
  monkStop: 47.6,
  dlg1: [48.4, 51.3],
  dlg2: [51.4, 54.2],
  release: 55.0,
  fireOut: 60.75,
  candles: 62.0,
  kneel2: 64.4,
  dawn: 66.0,
  host: 76.5,
};
// Narration (t = start; dur from voices/dur.json). dlg = dialogue box with a name plate.
export const VO = [
  {
    id: "n1",
    t: 1.6,
    sub: "South of the Abay river, in the 13th century, lay the kingdom of Damot.",
  },
  {
    id: "n2",
    t: 7.4,
    sub: "Its kings carried a title, more than a name. They were called Motalami.",
  },
  {
    id: "n3",
    t: 11.8,
    sub: "Damot ruled the plateau. Shewa paid it tribute, and the armies sent against it were destroyed.",
  },
  {
    id: "n4",
    t: 19.4,
    sub: "Its warriors struck deep into Shewa, burning villages and taking captives.",
  },
  { id: "n5", t: 25.0, sub: "Among them was a priest’s wife, Egzi’e Haraya." },
  { id: "n6", t: 31.0, sub: "Legend says the Archangel Michael came down, and brought her home." },
  { id: "n7", t: 40.0, sub: "Her son grew up to become a monk: Tekle Haymanot." },
  {
    id: "n8",
    t: 43.6,
    sub: "Years later, he walked into Damot, where the people worshipped the deity Däsk.",
  },
  { id: "k1", t: 48.6, dlg: true, who: "Motalami", sub: "Who walks into my kingdom without fear?" },
  { id: "k2", t: 51.6, dlg: true, who: "Tekle Haymanot", sub: "One who fears only God." },
  {
    id: "n9",
    t: 54.6,
    sub: "The saint’s Acts say he freed priests held captive for years, and brought home their tabot.",
  },
  {
    id: "n10",
    t: 61.4,
    sub: "They say the sacred fires went out, and Motalami was baptized with his people.",
  },
  {
    id: "n11",
    t: 67.6,
    sub: "Historians are more careful. The old faith lived on in Damot for centuries.",
  },
  {
    id: "n12",
    t: 75.8,
    sub: "Around 1317, the emperor Amda Seyon marched in, and conquered Damot.",
  },
  { id: "n13", t: 81.8, sub: "But the title Motalami lived on, into the 15th century." },
  {
    id: "n14",
    t: 88.6,
    sub: "Half history, half legend. The king south of the Abay.",
    title: true,
  },
];
export const shotAt = (t) => SHOTS.find((s) => t >= s.a && t < s.b) || SHOTS[SHOTS.length - 1];
