// EXT (0 – 15.3 s): two green eyes in the black; the lens pulls back through tall grass to a highland village under the moon;
// the eyes close; the lens pushes forward, through the grass, to the one lit doorway, whose light becomes the hut inside.
import { sheet, skyPanel, moon } from "./paper.js";
import { stage, aim } from "./stage.js";
import { mulberry, lerp, seg, ss, eio, TAU, track } from "./lib.js";
import {
  PAPER,
  tint,
  cut,
  ridge,
  amba,
  eucalyptus,
  grass,
  tukul,
  hyenaFront,
  stroke,
  curve,
} from "./motifs.js";

export function ext(E) {
  const H = E.H;
  const S = stage({
    light: [-0.035, 0.11, -0.39],
    lightR: 0.16,
    lightCol: "#8fa2d8",
    key: 0.75,
    keyCol: "#b8c6ee",
    amb: 0.1,
    ambCol: "#5a6cb0",
    floor: 0.2,
    keyPos: [0, 0.3, 0.35],
    keyTarget: [0, -0.05, -0.15],
  });
  const { U } = S;
  // sky and moon (the moon is the backlight of the far paper)
  S.add(
    skyPanel({
      w: 0.5,
      h: 0.7,
      y: 0.05,
      z: -0.42,
      stops: [
        [0, "#04060f"],
        [0.45, "#0b1024"],
        [0.78, "#1b2650"],
        [1, "#2a3458"],
      ],
      stars: 420,
      starMinY: -0.05,
      seed: 7,
      gain: 1,
    }),
  );
  const mn = moon({
    x: -0.035,
    y: 0.11,
    z: -0.41,
    r: 0.011,
    gain: 1.05,
    haloGain: 0.16,
    halo: 7,
    haloCol: "#aab8e8",
    core: "#e8e6dc",
    mid: "#d4d0c2",
    edge: "#b8b2a0",
  });
  S.scene.add(mn);
  mn.userData.halo.material.color.set("#7f8fc8").multiplyScalar(0.16);
  const cloud = S.add(
    sheet({
      U,
      w: 0.34,
      h: 0.08,
      y: 0.105,
      z: -0.36,
      trans: 0.7,
      shadow: false,
      ppm: 4000,
      finish: { rim: 0.15 },
      draw: (x) => {
        x.fillStyle = PAPER;
        const R = mulberry(4);
        for (let i = 0; i < 9; i++) {
          const cx = -0.15 + i * 0.036 + R() * 0.01,
            w = 0.03 + R() * 0.03,
            y = (R() - 0.5) * 0.02;
          stroke(
            x,
            curve(
              (u) => [cx - w / 2 + w * u, y + 0.002 * Math.sin(u * 6 + i)],
              16,
              (u) => Math.sin(u * Math.PI),
            ),
            0.0045,
            { thinning: 0.8 },
          );
        }
      },
    }),
  );
  // far ridges with the amba and its church
  const far = S.add(
    sheet({
      U,
      w: 0.36,
      h: 0.24,
      y: -0.06,
      z: -0.3,
      trans: 0.55,
      ppm: 6000,
      draw: (x) => {
        x.fillStyle = PAPER;
        ridge(x, {
          x0: -0.18,
          x1: 0.18,
          base: 0.02,
          h: (u) => 0.022 * Math.sin(u * 22 + 1) + 0.012 * Math.sin(u * 61) + 0.008,
          bottom: -0.12,
        });
        amba(x, 0.03, 0.028, 0.038, 0.05, { church: 0.03, shoulder: 0.1 });
        amba(x, -0.07, 0.02, 0.03, 0.03, {});
      },
    }),
  );
  // mid hills with eucalyptus
  const mid = S.add(
    sheet({
      U,
      w: 0.3,
      h: 0.22,
      y: -0.06,
      z: -0.22,
      trans: 0.3,
      ppm: 7000,
      draw: (x) => {
        x.fillStyle = PAPER;
        ridge(x, {
          x0: -0.15,
          x1: 0.15,
          base: -0.005,
          h: (u) => 0.012 * Math.sin(u * 30 + 2) + 0.006 * Math.sin(u * 83),
          bottom: -0.11,
        });
        eucalyptus(x, -0.062, 0.0, 0.085, 3);
        eucalyptus(x, -0.047, -0.004, 0.07, 5);
        eucalyptus(x, 0.06, -0.003, 0.08, 8);
        eucalyptus(x, 0.074, 0.0, 0.06, 9);
      },
    }),
  );
  // the village: dark tukuls, stick fences, the lit tukul separately (it gets the push-in)
  const vil = S.add(
    sheet({
      U,
      w: 0.22,
      h: 0.12,
      y: -0.06,
      z: -0.15,
      trans: 0.15,
      ppm: 11000,
      draw: (x) => {
        x.fillStyle = PAPER;
        ridge(x, {
          x0: -0.11,
          x1: 0.11,
          base: 0.0,
          h: (u) => 0.003 * Math.sin(u * 40),
          bottom: -0.06,
        });
        tukul(x, -0.036, 0.001, 0.0095, { seed: 3 });
        tukul(x, 0.046, 0.0, 0.0085, { seed: 5 });
        tukul(x, -0.068, 0.0, 0.007, { seed: 6 });
        for (let i = 0; i < 26; i++) {
          const px = -0.09 + i * 0.0035;
          x.fillRect(px, 0.0, 0.0005, 0.0045 + 0.0012 * Math.sin(i * 2.3));
        }
        x.fillRect(-0.09, 0.0028, 0.088, 0.0004);
      },
    }),
  );
  const VX = 0.012,
    VY = -0.06 + 0.0006; // the lit tukul: base point in world space
  const lit = S.add(
    sheet({
      U,
      w: 0.034,
      h: 0.036,
      x: VX,
      y: VY + 0.016,
      z: -0.1495,
      trans: 0.12,
      glow: 3.2,
      glowCol: "#ffb25a",
      ppm: 42000,
      glowRes: 0.6,
      draw: (x) => {
        x.fillStyle = PAPER;
        const d = tukul(x, 0, -0.016, 0.0105, { seed: 2, doorX: -0.1, gap: 1, weight: 0.18 });
        cut(x, () => x.fillRect(d.x, d.y, d.w, d.h));
      },
      glowDraw: (g) => {
        g.fillStyle = "#000";
        g.fillRect(-0.017, -0.018, 0.034, 0.036);
        const d = { x: -0.001 - 0.0023, y: -0.016, w: 0.0046, h: 0.0078 };
        const gr = g.createLinearGradient(0, d.y, 0, d.y + d.h);
        gr.addColorStop(0, "#fff");
        gr.addColorStop(1, "#ffe0b0");
        g.fillStyle = gr;
        g.fillRect(d.x, d.y, d.w, d.h);
      },
    }),
  );
  const doorLight = S.add(
    sheet({
      U,
      w: 0.01,
      h: 0.009,
      x: VX - 0.0011,
      y: VY + 0.0039,
      z: -0.1502,
      trans: 1,
      glow: 1.5,
      glowCol: "#ff8a38",
      shadow: false,
      recv: false,
      ppm: 30000,
      finish: { rim: 0, under: 0 },
      draw: (x) => {
        x.fillStyle = "#5a3a20";
        x.fillRect(-0.0024, -0.0039, 0.0048, 0.0078);
      },
      glowDraw: (g) => {
        g.fillStyle = "#fff";
        g.fillRect(-0.005, -0.0045, 0.01, 0.009);
      },
    }),
  );
  // near: candelabra euphorbia and a fence
  const near = S.add(
    sheet({
      U,
      w: 0.2,
      h: 0.14,
      y: -0.08,
      z: -0.085,
      trans: 0.06,
      ppm: 9000,
      draw: (x) => {
        x.fillStyle = PAPER;
        const R = mulberry(12);
        for (const [cx, h] of [
          [-0.05, 0.05],
          [0.052, 0.042],
        ]) {
          stroke(
            x,
            curve(
              (u) => [cx, -0.035 + h * u],
              10,
              () => 0.9,
            ),
            0.004,
            { thinning: 0.1, taperStart: 0, taperEnd: 0 },
          );
          for (let k = 0; k < 7; k++) {
            const by = -0.035 + h * (0.35 + R() * 0.3),
              s = k % 2 ? 1 : -1,
              r = 0.006 + R() * 0.012;
            stroke(
              x,
              curve(
                (u) => [cx + s * r * Math.sin((u * Math.PI) / 2), by + h * 0.55 * u * u + 0.002],
                14,
                () => 0.85,
              ),
              0.0026,
              { thinning: 0.1, taperStart: 0, taperEnd: 0.0026 * 10000 },
            );
          }
        }
        ridge(x, {
          x0: -0.1,
          x1: 0.1,
          base: -0.035,
          h: (u) => 0.002 * Math.sin(u * 50),
          bottom: -0.08,
        });
      },
    }),
  );
  // ground mist: pale moonlit wisps the black grass stands against
  const mist = S.add(
    sheet({
      U,
      w: 0.26,
      h: 0.05,
      y: -0.088,
      z: -0.05,
      trans: 0.9,
      shadow: false,
      recv: false,
      ppm: 6000,
      finish: { rim: 0, under: 0, grainA: 0.5 },
      draw: (x) => {
        x.fillStyle = PAPER;
        const R = mulberry(31);
        for (let i = 0; i < 40; i++) {
          const cx = (R() - 0.5) * 0.26,
            y = (R() - 0.5) * 0.03,
            w = 0.02 + R() * 0.05;
          stroke(
            x,
            curve(
              (u) => [cx - w / 2 + w * u, y + 0.0015 * Math.sin(u * 5 + i)],
              14,
              (u) => Math.sin(u * Math.PI),
            ),
            0.0015 + R() * 0.002,
            { thinning: 0.85 },
          );
        }
      },
    }),
  );
  Object.assign(mist.material, {
    transparent: true,
    opacity: 0.18,
    alphaTest: 0.01,
    alphaToCoverage: false,
    depthWrite: false,
  });
  mist.material.needsUpdate = true;
  // the hyena in the grass: a dark frontal head, its eyes on their own tiny sheet, tall grass in front
  const HX = 0,
    HY = -0.066;
  const head = S.add(
    sheet({
      U,
      w: 0.04,
      h: 0.046,
      x: HX,
      y: HY - 0.004,
      z: -0.0322,
      trans: 0.02,
      ppm: 36000,
      finish: { rim: 0.12 },
      draw: (x) => {
        x.fillStyle = PAPER;
        x.translate(0, 0.004);
        hyenaFront(x, 0.0074);
      },
    }),
  );
  const eyes = S.add(
    sheet({
      U,
      w: 0.011,
      h: 0.0034,
      x: HX,
      y: HY + 0.0006,
      z: -0.0318,
      trans: 0.0,
      glow: 5,
      glowCol: "#c9f59a",
      shadow: false,
      recv: false,
      ppm: 90000,
      ay: 0,
      finish: { rim: 0, under: 0 },
      draw: (x) => {
        x.fillStyle = "#1a2410";
        for (const s of [-1, 1]) {
          x.beginPath();
          x.ellipse(s * 0.0034, 0, 0.0011, 0.00045, -s * 0.42, 0, TAU);
          x.fill();
        }
      },
      glowDraw: (g) => {
        g.fillStyle = "#000";
        g.fillRect(-0.0055, -0.0017, 0.011, 0.0034);
        for (const s of [-1, 1]) {
          const r = g.createRadialGradient(s * 0.0034, 0, 0, s * 0.0034, 0, 0.0011);
          r.addColorStop(0, "#fff");
          r.addColorStop(0.6, "#d8ffc0");
          r.addColorStop(1, "#203010");
          g.fillStyle = r;
          g.beginPath();
          g.ellipse(s * 0.0034, 0, 0.0011, 0.00045, -s * 0.42, 0, TAU);
          g.fill();
        }
      },
    }),
  );
  const grassS = S.add(
    sheet({
      U,
      w: 0.2,
      h: 0.12,
      y: -0.1,
      z: -0.03,
      trans: 0.03,
      ppm: 9000,
      finish: { rim: 0.18 },
      draw: (x) => {
        x.fillStyle = PAPER;
        grass(x, -0.1, 0.1, -0.04, 0.05, 21, { gap: 0.0011, w: 0.0009 });
        grass(x, -0.018, 0.018, -0.04, 0.058, 44, { gap: 0.0008, w: 0.0008 });
      },
    }),
  );
  const grass2 = S.add(
    sheet({
      U,
      w: 0.2,
      h: 0.12,
      y: -0.1,
      z: -0.012,
      trans: 0.02,
      ppm: 7000,
      finish: { rim: 0.12 },
      draw: (x) => {
        x.fillStyle = PAPER;
        grass(x, -0.1, -0.012, -0.045, 0.035, 33, { gap: 0.0022, w: 0.0013 });
        grass(x, 0.014, 0.1, -0.045, 0.03, 34, { gap: 0.0022, w: 0.0013 });
      },
    }),
  );
  tint(cloud, "#1c2448");
  tint(far, "#34426e");
  tint(mid, "#1c2850");
  tint(vil, "#0d1330");
  tint(lit, "#0d1330");
  tint(near, "#070b1c");
  tint(mist, "#3c4c84");
  tint(head, "#020204");
  tint(grassS, "#030409");
  tint(grass2, "#020306");

  // camera: close on the eyes → pull back to the wide → hold → push in to the lit door
  const DX = VX - 0.0011,
    DY = VY + 0.0039;
  const cam = track([
    [0, [HX, HY + 0.0006, 0.004, HX, HY + 0.0006, -0.034]],
    [1.2, [HX, HY + 0.0008, 0.012, HX, HY + 0.001, -0.04]],
    [6.2, [0, -0.028, 0.36, 0, -0.008, -0.15]],
    [H.push[0], [0.002, -0.03, 0.35, 0.002, -0.012, -0.15]],
    [H.push[0] + 3.8, [DX * 0.5, -0.04, 0.13, DX * 0.8, -0.05, -0.15]],
    [H.push[1], [DX, DY + 0.0003, -0.128, DX, DY, -0.16]],
  ]);
  const ease = (t) =>
    t < 1.2
      ? t
      : t < 6.2
        ? 1.2 + 5 * eio(seg(t, 1.2, 6.2))
        : t < H.push[0]
          ? t
          : H.push[0] + (H.push[1] - H.push[0]) * eio(seg(t, H.push[0], H.push[1]));
  let focus = 0.07;
  return {
    S,
    update(t) {
      const fl = 1 + 0.06 * Math.sin(t * 7.3) * Math.sin(t * 3.1);
      U.uLit.value = 0.9;
      cloud.position.x = -0.05 + t * 0.003;
      mist.position.x = 0.01 - t * 0.0012;
      // the eyes open on the first call, close as the lens settles wide
      const open =
        ss(seg(t, H.eyesOpen, H.eyesOpen + 0.25)) * (1 - ss(seg(t, H.eyesShut, H.eyesShut + 0.14)));
      eyes.scale.y = Math.max(0.02, open);
      eyes.material.userData.u.uGlowLit.value = open * (1 + 0.1 * Math.sin(t * 2.1));
      eyes.visible = open > 0.01;
      const sink = 0.016 * eio(seg(t, H.eyesShut + 0.2, H.eyesShut + 1.4)); // it lowers itself into the grass
      head.position.y = HY - 0.004 - sink;
      eyes.position.y = HY + 0.0006 - sink;
      lit.material.userData.u.uGlowLit.value = fl;
      doorLight.material.userData.u.uGlowLit.value = fl * (1 + 0.3 * ss(seg(t, 12, 15)));
      const p = cam(ease(t));
      aim(S.cam, p, t, { hand: 0.0004 });
      // focus: on the eyes, then rack to the village as the wide opens, then ride the push to the door
      const dEyes = p[2] + 0.032,
        dVil = p[2] + 0.15;
      focus = t < 3 ? dEyes : t < 6.2 ? lerp(dEyes, dVil, ss(seg(t, 3, 6.2))) : dVil;
    },
    post() {
      return {
        focus,
        aper: 7,
        maxCoc: 9,
        bloom: { strength: 0.42, radius: 0.55, threshold: 1.05 },
      };
    },
    grade() {
      return {
        expo: 1.0,
        vig: 0.6,
        sat: 0.85,
        contrast: 0.22,
        lift: [0, 0.002, 0.01],
        gain: [0.95, 1.0, 1.05],
      };
    },
  };
}
