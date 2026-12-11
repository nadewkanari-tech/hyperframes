// scene temper t 10 #3a2a24
// layers: hall throne king serv lords cupL fx
/* eslint-disable no-unused-vars -- scene body: mk.py wraps it, and the template reads render() and INK */
// THE THRONE ROOM: "irritable and irascible" — a cup offered, a cup slapped away.
const INK = true;
const FLOOR = 1650;
drawCourt(L.hall, FLOOR);
el(
  "path",
  {
    d: `M120,${FLOOR - 250} L300,${FLOOR - 250} L300,${FLOOR - 200} L120,${FLOOR - 200} Z`,
    fill: "#8a2438",
    stroke: OUT,
    "stroke-width": 4,
  },
  L.throne,
);
const king = cast(L.king, "menas", 440);
const serv = cast(L.serv, "youngMan2", 400);
const lords = [cast(L.lords, "oldLord", 430), cast(L.lords, "oldLord2", 420)];
// a small coffee cup on a tray, carried by the servant, then flying
const cupG = el("g", {}, L.cupL);
const cupI = el("g", {}, cupG);
el(
  "path",
  { d: "M-60,0 L60,0 L52,10 L-52,10 Z", fill: "#b8823a", stroke: OUT, "stroke-width": 3 },
  cupI,
);
const cup = el("g", {}, cupI);
el(
  "path",
  { d: "M-20,-34 L20,-34 L14,0 L-14,0 Z", fill: "#f4efe6", stroke: OUT, "stroke-width": 3 },
  cup,
);
el("path", { d: "M-19,-26 L19,-26", stroke: "#3a5a8a", "stroke-width": 4 }, cup);
const spill = el("g", {}, L.fx);
const drops = [0, 1, 2, 3, 4, 5].map(() =>
  el("circle", { r: 7, fill: "#3a2010", stroke: OUT, "stroke-width": 2 }, spill),
);
// the coffee lands as a crown of splash and slumps into a puddle (a flubber morph between the two shapes)
const SPLASH =
  "M-70,0 L-58,-30 L-44,-8 L-30,-62 L-16,-12 L0,-80 L14,-14 L30,-58 L42,-8 L60,-34 L72,0 C40,14 -40,14 -70,0 Z";
const PUDDLE =
  "M-120,0 C-118,-14 -70,-22 -20,-18 C30,-26 96,-20 124,-6 C138,4 110,18 60,16 C10,24 -60,22 -100,14 C-130,10 -122,4 -120,0 Z";
const puddle = el("path", { fill: "#3a2010", stroke: OUT, "stroke-width": 3 }, spill);
card(
  tl,
  `<div style="font-family:'EB Garamond',serif;font-style:italic;font-weight:700;font-size:64px;line-height:1.1;color:#f1e7d2;text-shadow:0 6px 0 #120a0c">“an irritable and irascible character”</div><div style="font-family:'Playfair Display',serif;font-weight:700;font-size:30px;letter-spacing:0.12em;color:#e0b84a;margin-top:14px">ENCYCLOPAEDIA AETHIOPICA</div>`,
  2.2,
  6.4,
  "top:1480px;background:rgba(13,8,10,0.86);padding:26px 30px 30px;box-shadow:0 14px 34px rgba(0,0,0,0.6)",
);
const cam = camPath(world, {
  x: [
    [0, 620],
    [3.6, 420],
    [4.6, 380],
    [6.6, 420],
    [10, 560],
  ],
  y: [
    [0, 1220],
    [3.6, 1340],
    [4.6, 1360],
    [6.6, 1330],
    [10, 1300],
  ],
  s: [
    [0, 0.9],
    [3.6, 1.32],
    [4.6, 1.42],
    [6.6, 1.3],
    [10, 1.12],
  ],
});
function render(t) {
  boilTick(t);
  // the king on his throne, facing the room; he stands to point at "proved it"
  const up = keys(t, [
    [6.7, 0],
    [7.3, 1],
  ]);
  place(king, 210 + up * 40, FLOOR - 225 + up * 255 - Math.sin(up * Math.PI) * 30, 1, true);
  if (up < 0.5) sitPose(king);
  else king.legs.forEach((_, i) => poseLeg(king, i, 0, 0));
  const swat = keys(t, [
    [4.3, 0],
    [4.55, 1],
    [5.2, 0.6],
    [6.6, 0],
  ]);
  const point = keys(t, [
    [7.2, 0],
    [7.6, 1],
  ]);
  poseArm(king, 20 + swat * 120 - swat * swat * 50 + point * 80, -30 + swat * 10 + point * 20);
  poseArm(king, 12, -40, 0, true);
  king.face.set(
    blinkAt(t),
    "calm",
    "sad",
    keys(t, [
      [3.9, 0],
      [4.5, 1],
    ]),
  );
  king.head.setAttribute(
    "transform",
    `rotate(${(-swat * 8 + point * 4).toFixed(2)},${king.nk[0]},${king.nk[1]})`,
  );
  // the servant comes in with the cup, kneels, offers it, and cowers
  const sx = keys(t, [
    [0, 1100],
    [3.0, 560],
    [3.4, 540],
  ]);
  const kneel = keys(t, [
    [3.2, 0],
    [3.8, 1],
  ]);
  const cower = keys(t, [
    [4.55, 0],
    [4.9, 1],
  ]);
  place(serv, sx + cower * 40, FLOOR + 20 + kneel * 60);
  if (t < 3.2) walkPose(serv, t, 1, 6.5);
  else
    serv.legs.forEach((_, i) => poseLeg(serv, i, kneel * (i ? -20 : 70), kneel * (i ? -60 : -90)));
  serv.body.setAttribute(
    "transform",
    `rotate(${(-kneel * 12 + cower * 20).toFixed(2)},0,${serv.hip})`,
  );
  const offer = kneel * (1 - cower);
  poseArm(serv, 30 + offer * 60 + cower * 120, -40 - offer * 30 - cower * 60);
  poseArm(serv, 20 + cower * 130, -30 - cower * 70, 0, true);
  serv.face.set(blinkAt(t, 1), "calm", "fear", cower);
  // the cup rides on the servant's hand, then flies off and smashes on the floor
  const fly = keys(t, [
    [4.5, 0],
    [5.3, 1],
  ]);
  const [hx, hy] = worldPt(serv.hand, 0, -6, world);
  if (fly <= 0) cupG.setAttribute("transform", `translate(${hx.toFixed(1)},${hy.toFixed(1)})`);
  else {
    const x = 420 + fly * 300,
      y = 1280 - Math.sin(fly * Math.PI) * 220 + fly * 430;
    cupG.setAttribute(
      "transform",
      `translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${(fly * 540).toFixed(1)})`,
    );
  }
  cupG.setAttribute("opacity", t < 5.3 ? 1 : 0);
  drops.forEach((d, i) => {
    const u = keys(t, [
      [5.25, 0],
      [5.9, 1],
    ]);
    const a = -Math.PI * (0.15 + i * 0.14);
    d.setAttribute("cx", (720 + Math.cos(a) * u * (60 + i * 14)).toFixed(1));
    d.setAttribute("cy", (FLOOR + 60 + Math.sin(a) * u * (70 + i * 8) + u * u * 60).toFixed(1));
    d.setAttribute("opacity", t > 5.25 ? (1 - u * 0.6).toFixed(3) : 0);
  });
  const land = keys(t, [
      [5.25, 0],
      [5.45, 1],
    ]),
    slump = keys(t, [
      [5.5, 0],
      [6.4, 1],
    ]);
  puddle.setAttribute("d", morph(SPLASH, PUDDLE, slump));
  puddle.setAttribute(
    "transform",
    `translate(720,${FLOOR + 60}) scale(${(0.3 + land * 0.7).toFixed(3)})`,
  );
  puddle.setAttribute("opacity", t > 5.25 ? 1 : 0);
  // two old lords watch, and step back when he points
  lords.forEach((l, i) => {
    const back = keys(t, [
      [7.4, 0],
      [8.2, 1],
    ]);
    place(l, 800 + i * 190 + back * 70, FLOOR + 20 - i * 10);
    l.body.setAttribute("transform", `rotate(${(back * 6).toFixed(2)},0,${l.hip})`);
    poseArm(l, 10 + back * 60, -20 - back * 60);
    l.face.set(
      blinkAt(t, 2 + i),
      "calm",
      "fear",
      Math.max(
        back,
        keys(t, [
          [4.4, 0],
          [4.8, 1],
          [6.6, 1],
          [7.2, 0.4],
        ]),
      ),
    );
  });
  // a jolt on the slap
  const shake = t > 4.5 && t < 5.1 ? Math.sin(t * 90) * 10 * (5.1 - t) : 0;
  world.setAttribute("transform", world.getAttribute("transform") || "");
  cam(t);
  if (shake)
    world.setAttribute(
      "transform",
      `translate(${shake.toFixed(1)},${(shake * 0.6).toFixed(1)}) ` +
        world.getAttribute("transform"),
    );
}
