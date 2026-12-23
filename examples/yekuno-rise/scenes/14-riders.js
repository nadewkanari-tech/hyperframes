// @scene id=riders start=60 dur=4.4 bg=#3d6fb0
/* eslint-disable no-unused-vars -- a scene body: scripts/build.py wraps it and the wrapper calls render(t) */
// Riders from the Muslim sultanate of Shewa come over the ridge at a gallop, dust behind them; Yekuno, in the foreground, raises his sword.
const L = LIGHTS.day;
const [lSky, lFar, lRidge, lRide, lFront] = stage(svg, [0.05, 0.25, 0.6, 0.6, 1]);
sky(lSky.g, defs, "day", { y0: -400, y1: 1300 });
cloudBank(lSky.g, defs, 2, -900, 2000, 420, 8, "#ffffff", 0.8, 1);
ambas(lFar.g, defs, 52, -1200, 2400, 1250, 300, "#6a7aa0", "#b8c8e0", 0.2, L);
const rc = tone("#9a8a5a", L);
const ridgeD =
  "M-1500,1200 C-600,1120 200,1060 700,1080 C1200,1100 1800,1180 2600,1220 V3200 H-1500 Z";
shape(
  lRidge.g,
  ridgeD,
  lin(
    defs,
    [
      [0, rc[0]],
      [0.3, rc[1]],
      [1, mixHex(rc[1], "#000", 0.3)],
    ],
    0,
    0,
    0,
    1,
  ),
  { w: 3 },
);
texture(lRidge.g, ridgeD, "mottle", 0.5);
grassTufts(lRidge.g, 7, -1000, 2200, 1150, 90, "#6a6a3a", 26, 2.2);
const ridgeY = (x) => 1200 - 120 * Math.exp(-(((x - 700) / 900) ** 2)) + 20;
// five riders and their dust
const riders = [0, 1, 2, 3, 4].map((i) => {
  const h = horse(lRide.g, defs, L, ["#5b3a25", "#c9b8a0", "#2a1e18", "#7a5030", "#b08a60"][i], {
    cloth: "#2e3f6e",
  });
  const r = person(lRide.g, defs, L, "shewa", { far: "spear", lite: i > 1 });
  return { h, r, x0: 1900 + i * 230 + (i % 2) * 80, ph: i * 0.23, s: 0.5 - (i % 3) * 0.03 };
});
const dust = [];
for (let i = 0; i < 18; i++)
  dust.push(
    puff(lRide.g, 1600 - i * 90, ridgeY(1600 - i * 90) - 10, 0.3 + i * 0.18, {
      n: 6,
      col: "#d8c4a0",
      life: 1.6,
      s: 1.4,
      op: 0.5,
    }),
  );
// Yekuno in the foreground, from behind his shoulder
const yek = person(lFront.g, defs, L, "yek", { near: "sword", sheath: true });
const gr = grade(svg, defs, "#fffaf0", 0.5);
const layers = [lSky, lFar, lRidge, lRide, lFront];
function render(t) {
  camApply(
    layers,
    camKeys(
      [
        [0, 700, 1200, 1.1],
        [4.4, 560, 1260, 1.15],
      ],
      t,
    ),
  );
  dust.forEach((f) => f(t));
  riders.forEach((q) => {
    const x = q.x0 - t * 420,
      P = { x, y: ridgeY(x) + 10, s: q.s, dir: -1, gait: "gallop", ph: (t * 2.1 + q.ph) % 1, t };
    q.h.set(P);
    const st = q.h.seat(P);
    q.r.set(
      mergeP(POSE.ride(), {
        seat: true,
        x: st[0],
        y: st[1],
        s: q.s,
        dir: -1,
        t,
        wind: 0.8,
        fArm: [70, 10],
        fPropA: -6,
        lean: 14,
      }),
    );
  });
  const raise = sramp(t, 2.0, 2.8);
  yek.set(
    mergeP(POSE.stand(t), {
      x: 230,
      y: 2080,
      s: 1.9,
      t,
      wind: 0.6,
      nArm: [20 + raise * 140, 30 - raise * 10],
      nPropA: lerp(60, -30, raise),
      look: 0.3,
      lookUp: 0.2 + raise * 0.3,
      mouth: raise > 0.5 ? 0.6 : 0,
      brow: -raise * 0.5,
    }),
  );
}
