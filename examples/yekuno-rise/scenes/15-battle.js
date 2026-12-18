// @scene id=battle start=64.4 dur=4.3 bg=#c8b090
/* eslint-disable no-unused-vars -- a scene body: scripts/build.py wraps it and the wrapper calls render(t) */
// Ansata, 1270: Yekuno's men (green sashes) charge from the left, the Zagwe (purple) from the right; they meet in dust.
// Yekuno and a Zagwe captain clash, sword on shield; sparks. A title card names the place and the year.
const L = LIGHTS.day;
const [lSky, lFar, lBack, lMid, lFront, lFx] = stage(svg, [0.05, 0.25, 0.55, 0.8, 1, 1.15]);
sky(lSky.g, defs, "day", { y0: -400, y1: 1250 });
ambas(lFar.g, defs, 61, -1200, 2400, 1220, 280, "#7a84a8", "#c8d0e0", 0.2, L);
const gc = tone("#a08a5a", L);
const gD = "M-1500,1240 H2600 V3200 H-1500 Z";
el(
  "path",
  {
    d: gD,
    fill: lin(
      defs,
      [
        [0, gc[0]],
        [0.2, gc[1]],
        [1, mixHex(gc[1], "#000", 0.3)],
      ],
      0,
      0,
      0,
      1,
    ),
  },
  lBack.g,
);
texture(lBack.g, gD, "mottle", 0.5);
// two lines of soldiers, back row small
const R = rng(15);
const army = [];
const rows = [
  [lBack.g, 1330, 0.42],
  [lMid.g, 1480, 0.62],
];
rows.forEach(([g, y, s], row) => {
  for (let i = 0; i < 7; i++) {
    const side = i % 2 ? 1 : -1;
    const p = person(g, defs, L, side < 0 ? "solG" : "solP", {
      near: R() < 0.5 ? "spear" : "sword",
      shield: "far",
      shieldCol: side < 0 ? "#6a4a2a" : "#3a2a3a",
      lite: true,
    });
    army.push({
      p,
      side,
      x0: side < 0 ? -200 - i * 90 : 1280 + i * 90,
      y: y + (R() - 0.5) * 30,
      s,
      ph: R(),
      stop: 540 + side * (90 + i * 60 + R() * 30),
    });
  }
});
const yek = person(lFront.g, defs, L, "yek", {
  near: "sword",
  shield: "far",
  shieldCol: "#6a4a2a",
  sheath: false,
});
const foe = person(lFront.g, defs, L, "solP", {
  near: "sword",
  shield: "far",
  shieldCol: "#3a2a3a",
});
const sparks = particles(lFx.g, 12, 18, [500, 1240, 120, 120], {
  r: 3,
  col: "#fff2a0",
  vy: -200,
  wob: 60,
  glow: true,
});
const dust = [];
for (let i = 0; i < 14; i++)
  dust.push(
    puff(lFx.g, 200 + (i % 7) * 120, 1600 + (i % 3) * 60, 0.6 + i * 0.12, {
      n: 7,
      col: "#d8c4a0",
      life: 1.8,
      s: 1.8,
      op: 0.45,
    }),
  );
const card = grp(svg);
el("rect", { x: 0, y: 260, width: 1080, height: 190, fill: "#1a1210", opacity: 0.6 }, card);
const c1 = textLine(card, defs, "ANSATA · 1270", 540, 380, 96, {
  weight: 700,
  fill: "#f6e2b0",
  ls: 8,
  w: 760,
});
const gr = grade(svg, defs, "#fff6e8", 0.55);
const layers = [lSky, lFar, lBack, lMid, lFront, lFx];
function render(t) {
  const shake = t > 1.6 && t < 2.2 ? Math.sin(t * 70) * 6 * (2.2 - t) : 0;
  camApply(
    layers,
    camKeys(
      [
        [0, 540, 1300, 1.0],
        [1.6, 540, 1340, 1.08],
        [4.3, 560, 1360, 1.22],
      ],
      t,
    ),
  );
  layers.forEach((l) =>
    l.g.setAttribute(
      "transform",
      l.g.getAttribute("transform") + ` translate(${shake.toFixed(1)},0)`,
    ),
  );
  army.forEach((a) => {
    const run = Math.min(1, t / 1.6);
    const x = lerp(a.x0, a.stop, smooth(run));
    const P = run < 1 ? POSE.run(t * 1.6 + a.ph, 1) : POSE.stand(t + a.ph);
    const hit = run >= 1 ? Math.max(0, Math.sin((t + a.ph * 3) * 6)) : 0;
    a.p.set(
      mergeP(P, {
        x,
        y: a.y,
        s: a.s,
        dir: -a.side,
        t,
        nArm: run < 1 ? [80, 40] : [60 + hit * 90, 20 + hit * 30],
        nPropA: -20,
        lean: 10,
        mouth: 0.4,
      }),
    );
  });
  // the duel: wind-up, strike at 2.0 s, recoil; a second strike at 3.3 s
  const s1 = sramp(t, 1.2, 1.95) - sramp(t, 2.0, 2.4) + sramp(t, 2.8, 3.25) - sramp(t, 3.3, 3.7);
  yek.set(
    mergeP(POSE.stand(t), {
      x: 380,
      y: 1880,
      s: 1.25,
      t,
      legs: { n: [26, 20], f: [-22, 14] },
      nArm: [20 + s1 * 150, 20 + s1 * 30],
      nPropA: lerp(-10, -120, s1),
      fArm: [60, 50],
      lean: 8 + s1 * 6,
      wind: 0.6,
      mouth: s1 > 0.6 ? 0.7 : 0.2,
      brow: -0.8,
    }),
  );
  foe.set(
    mergeP(POSE.stand(t), {
      x: 720,
      y: 1880,
      s: 1.25,
      dir: -1,
      t,
      legs: { n: [20, 16], f: [-24, 18] },
      nArm: [60, 60],
      fArm: [80, 60],
      lean: -4 + (t > 2 && t < 2.4 ? -10 : 0),
      mouth: 0.5,
      brow: -0.6,
    }),
  );
  sparks.g.setAttribute("opacity", (t > 1.95 && t < 2.5) || (t > 3.25 && t < 3.8) ? 1 : 0);
  sparks.set((t % 1.3) * 0.6, 1);
  dust.forEach((f) => f(t));
  c1.reveal(sramp(t, 0.2, 1.0));
  card.setAttribute("opacity", (1 - sramp(t, 3.6, 4.2)).toFixed(3));
}
