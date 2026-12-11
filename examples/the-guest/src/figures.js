// The cast: jointed paper silhouettes (Reiniger grammar). Each part is drawn about its own joint at (0, 0), metres, y up;
// a part's mesh origin is its joint, so posing is rotation only. Lace (tibeb) is cut as holes so the lit wall glows through.
import { sheet } from "./paper.js";
import { PAPER, cut, stroke, curve, tibeb } from "./motifs.js";
import { TAU } from "./lib.js";

// one part: box (bx0, by0)–(bx1, by1) in joint coordinates
function part(U, b, draw, o = {}) {
  const [bx0, by0, bx1, by1] = b,
    w = bx1 - bx0,
    h = by1 - by0,
    cx = (bx0 + bx1) / 2,
    cy = (by0 + by1) / 2;
  return sheet({
    U,
    w,
    h,
    ax: -cx,
    ay: -cy,
    trans: o.trans ?? 0.04,
    ppm: o.ppm ?? 30000,
    finish: { rim: o.rim ?? 0.25, under: 0.3, rimPx: 2, underPx: 2 },
    glow: o.glow,
    glowCol: o.glowCol,
    glowDraw: o.glowDraw
      ? (g) => {
          g.translate(-cx, -cy);
          o.glowDraw(g);
        }
      : undefined,
    shadow: o.shadow,
    recv: o.recv,
    draw: (x) => {
      x.translate(-cx, -cy);
      x.fillStyle = PAPER;
      draw(x);
    },
  });
}
const P = (x, pts) => {
  x.beginPath();
  x.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i];
    if (p.length === 6) x.bezierCurveTo(...p);
    else if (p.length === 4) x.quadraticCurveTo(...p);
    else x.lineTo(p[0], p[1]);
  }
  x.closePath();
  x.fill();
};
const at = (m, parent, x, y, dz = 0.0004) => {
  m.position.set(x, y, dz);
  parent.add(m);
  return m;
};
// long thin fingers, each a tapered cut
function fingers(x, px, py, dir, len, n = 4, spread = 0.5, w = 0.0007) {
  for (let i = 0; i < n; i++) {
    const a = dir + ((i - (n - 1) / 2) * spread) / n,
      l = len * (1 - Math.abs(i - (n - 1) / 2) * 0.12);
    stroke(
      x,
      curve(
        (u) => [px + Math.cos(a) * l * u, py + Math.sin(a) * l * u - l * 0.12 * u * u],
        6,
        (u) => 1 - u * 0.8,
      ),
      w,
      { thinning: 0.5, taperStart: 0 },
    );
  }
}

// —— the guest, seated, facing left; joint = hip on the stool ——
export function guestSeated(U) {
  const body = part(U, [-0.03, -0.026, 0.02, 0.046], (x) => {
    P(x, [
      [0.009, -0.002],
      [0.011, 0.016, 0.009, 0.026, 0.006, 0.031],
      [0.002, 0.0345],
      [-0.005, 0.032, -0.007, 0.026, -0.008, 0.018],
      [-0.008, 0.006],
      [-0.016, 0.007, -0.021, 0.006, -0.023, 0.002],
      [-0.022, -0.012],
      [-0.0215, -0.0215],
      [-0.028, -0.022],
      [-0.028, -0.0235],
      [-0.017, -0.0235],
      [-0.0175, -0.012],
      [-0.016, -0.004],
      [-0.006, -0.008],
      [0.004, -0.012, 0.009, -0.007, 0.009, -0.002],
    ]);
    for (let i = 0; i < 9; i++) {
      const px = -0.0105 + i * 0.0021;
      stroke(
        x,
        [
          [px, -0.0072 - i * 0.0005, 0.8],
          [px - 0.0004, -0.0128 - i * 0.0005, 0.1],
        ],
        0.0006,
        { taperStart: 0 },
      );
    } // gabi fringe
  });
  const stool = part(
    U,
    [-0.012, -0.024, 0.014, 0.002],
    (x) => {
      x.fillRect(-0.009, -0.002, 0.02, 0.0028);
      x.fillRect(-0.008, -0.022, 0.0024, 0.02);
      x.fillRect(0.0066, -0.022, 0.0024, 0.02);
      x.fillRect(-0.003, -0.016, 0.009, 0.0016);
    },
    { trans: 0.03 },
  );
  const head = part(U, [-0.013, -0.007, 0.012, 0.024], (x) => {
    P(x, [
      [0.006, -0.004],
      [0.01, 0.006, 0.01, 0.014, 0.006, 0.019],
      [0.0, 0.023, -0.005, 0.021, -0.0075, 0.016],
      [-0.0076, 0.0118],
      [-0.0099, 0.0079],
      [-0.0086, 0.0071],
      [-0.009, 0.0059],
      [-0.0083, 0.0049],
      [-0.0082, 0.0034],
      [-0.0062, 0.0012],
      [-0.004, -0.0006],
      [0.0, -0.004],
    ]);
    cut(x, () => {
      x.lineWidth = 0.00045;
      x.beginPath();
      x.moveTo(-0.0072, 0.0172);
      x.quadraticCurveTo(-0.0028, 0.0215, 0.0035, 0.0196);
      x.stroke();
    }); // the hood's seam
  });
  const upper = part(U, [-0.006, -0.017, 0.006, 0.003], (x) => {
    stroke(
      x,
      curve(
        (u) => [-0.0012 * u, -0.0145 * u],
        8,
        (u) => 1 - 0.3 * u,
      ),
      0.0068,
      { thinning: 0.3, taperStart: 0, taperEnd: 0 },
    );
  });
  const fore = part(U, [-0.024, -0.01, 0.004, 0.008], (x) => {
    stroke(
      x,
      curve(
        (u) => [-0.012 * u, 0.002 * u],
        8,
        (u) => 1 - 0.35 * u,
      ),
      0.0052,
      { thinning: 0.4, taperStart: 0, taperEnd: 0 },
    );
    fingers(x, -0.0125, 0.0018, Math.PI + 0.25, 0.0075, 4, 0.9, 0.0007);
    x.beginPath();
    x.ellipse(-0.017, 0.0045, 0.0048, 0.0026, -0.25, 0, TAU);
    x.fill(); // the torn bread (injera, folded)
    cut(x, () => {
      x.lineWidth = 0.0003;
      for (let k = 0; k < 9; k++) {
        x.beginPath();
        x.arc(
          -0.017 + ((k % 3) - 1) * 0.0016,
          0.0045 + (Math.floor(k / 3) - 1) * 0.0011,
          0.00022,
          0,
          TAU,
        );
        x.fill();
      }
    });
  });
  at(head, body, 0.0015, 0.0335);
  at(upper, body, -0.0025, 0.0285, -0.0004);
  at(fore, upper, -0.0012, -0.0145, 0.0006);
  return { body, stool, head, upper, fore };
}

// —— the guest, standing in the doorway, facing right; joint = feet ——
export function guestStanding(U) {
  const legs = part(
    U,
    [-0.012, -0.002, 0.012, 0.04],
    (x) => {
      P(x, [
        [-0.0075, 0.036],
        [-0.0085, 0.02, -0.0095, 0.006, -0.0085, 0.0025],
        [-0.0035, 0.0025],
        [-0.003, 0.0],
        [0.008, 0.0],
        [0.0085, 0.0016],
        [0.0035, 0.0026],
        [0.0045, 0.015, 0.006, 0.028, 0.0065, 0.036],
      ]);
      for (let i = 0; i < 8; i++)
        stroke(
          x,
          [
            [-0.007 + i * 0.0018, 0.0062, 0.8],
            [-0.0072 + i * 0.0018, 0.0022, 0.1],
          ],
          0.0005,
          { taperStart: 0 },
        );
    },
    { trans: 0.02 },
  );
  const torso = part(
    U,
    [-0.013, -0.004, 0.013, 0.042],
    (x) => {
      P(x, [
        [-0.0078, 0.0],
        [-0.0085, 0.02, -0.008, 0.033, -0.004, 0.039],
        [0.004, 0.04],
        [0.008, 0.035, 0.0085, 0.022, 0.0072, 0.0],
      ]);
    },
    { trans: 0.02 },
  );
  const head = part(
    U,
    [-0.012, -0.006, 0.013, 0.026],
    (x) => {
      P(x, [
        [-0.006, -0.004],
        [-0.01, 0.006, -0.0105, 0.015, -0.006, 0.0205],
        [0.0, 0.0245, 0.005, 0.0225, 0.0076, 0.017],
        [0.0077, 0.0125],
        [0.0101, 0.0084],
        [0.0087, 0.0075],
        [0.0091, 0.0062],
        [0.0084, 0.0052],
        [0.0083, 0.0036],
        [0.0062, 0.0013],
        [0.004, -0.0006],
        [0.0, -0.004],
      ]);
    },
    { trans: 0.02 },
  );
  const arm = part(
    U,
    [-0.006, -0.06, 0.02, 0.006],
    (x) => {
      stroke(
        x,
        curve(
          (u) => [0.007 * u, -0.018 * u],
          8,
          (u) => 1 - 0.3 * u,
        ),
        0.0055,
        { thinning: 0.3, taperStart: 0, taperEnd: 0 },
      );
      fingers(x, 0.0072, -0.0185, -0.2, 0.0062, 4, 0.7, 0.0007);
      x.fillRect(0.0098, -0.058, 0.0011, 0.062); // the dula, a long stick
      x.beginPath();
      x.arc(0.0104, 0.0045, 0.0014, 0, TAU);
      x.fill();
    },
    { trans: 0.02 },
  );
  at(torso, legs, -0.0005, 0.036);
  at(head, torso, 0.0, 0.0395);
  at(arm, torso, 0.002, 0.034, 0.0005);
  return { legs, torso, head, arm };
}

// —— the grandmother, seated on a low stool, facing right; netela with a lace tibeb border; joint = hip ——
export function grandmother(U) {
  const body = part(U, [-0.02, -0.022, 0.028, 0.04], (x) => {
    P(x, [
      [-0.009, -0.016],
      [-0.012, 0.0, -0.011, 0.016, -0.007, 0.027],
      [0.0, 0.031, 0.006, 0.03, 0.0075, 0.024],
      [0.009, 0.012],
      [0.012, 0.006],
      [0.022, 0.006],
      [0.024, 0.0],
      [0.023, -0.016],
      [0.026, -0.0175],
      [0.026, -0.019],
      [0.018, -0.019],
      [0.0178, -0.004],
      [0.008, -0.008],
      [0.002, -0.016],
    ]);
    tibeb(
      x,
      [
        [-0.0098, 0.002],
        [-0.0115, 0.015],
        [-0.008, 0.025],
      ],
      0.0026,
    );
    tibeb(
      x,
      [
        [0.009, 0.0105],
        [0.013, 0.0058],
        [0.021, 0.0058],
      ],
      0.0024,
    );
  });
  const stool = part(
    U,
    [-0.012, -0.024, 0.012, 0.0],
    (x) => {
      x.fillRect(-0.009, -0.004, 0.017, 0.0028);
      x.fillRect(-0.007, -0.022, 0.0022, 0.019);
      x.fillRect(0.0045, -0.022, 0.0022, 0.019);
    },
    { trans: 0.03 },
  );
  const head = part(U, [-0.011, -0.006, 0.012, 0.022], (x) => {
    P(x, [
      [-0.007, -0.004],
      [-0.0095, 0.006, -0.009, 0.015, -0.004, 0.019],
      [0.002, 0.0215, 0.006, 0.018, 0.0071, 0.0135],
      [0.0073, 0.011],
      [0.0093, 0.0078],
      [0.0079, 0.0072],
      [0.0083, 0.0061],
      [0.0076, 0.0052],
      [0.0074, 0.0039],
      [0.0054, 0.0016],
      [0.003, -0.0006],
    ]);
    tibeb(
      x,
      [
        [-0.0072, -0.0028],
        [-0.0092, 0.008],
        [-0.006, 0.0165],
        [0.0015, 0.0195],
      ],
      0.0022,
    );
    cut(x, () => {
      x.beginPath();
      x.ellipse(0.0049, 0.0101, 0.0007, 0.0004, 0.2, 0, TAU);
      x.fill();
    }); // an eye
  });
  const arm = part(U, [-0.004, -0.014, 0.02, 0.006], (x) => {
    stroke(
      x,
      curve(
        (u) => [0.004 * u + 0.006 * u * u, -0.011 * u + 0.006 * u * u],
        10,
        (u) => 1 - 0.4 * u,
      ),
      0.0042,
      { thinning: 0.3, taperStart: 0, taperEnd: 0 },
    );
    fingers(x, 0.0102, -0.0048, 0.35, 0.0052, 4, 0.8, 0.00065);
  });
  at(head, body, 0.0, 0.0295);
  at(arm, body, 0.002, 0.025, 0.0005);
  return { body, stool, head, arm };
}

// —— the girl, seated on the floor hugging her knees, facing right; braided hair; joint = hip ——
export function girl(U) {
  const body = part(U, [-0.012, -0.004, 0.024, 0.026], (x) => {
    P(x, [
      [-0.007, 0.0],
      [-0.009, 0.01, -0.007, 0.019, -0.002, 0.022],
      [0.003, 0.022],
      [0.006, 0.019],
      [0.012, 0.019, 0.016, 0.016, 0.017, 0.011],
      [0.0175, 0.0],
      [0.021, 0.0],
      [0.021, -0.0012],
      [-0.007, -0.0012],
    ]);
    stroke(
      x,
      curve(
        (u) => [0.004 + 0.009 * u, 0.016 - 0.004 * u],
        8,
        () => 0.8,
      ),
      0.0028,
      { thinning: 0.2, taperStart: 0, taperEnd: 0 },
    ); // arms round the knees
  });
  const head = part(U, [-0.012, -0.004, 0.011, 0.02], (x) => {
    P(x, [
      [-0.004, -0.003],
      [-0.0085, 0.004, -0.0085, 0.0135, -0.0035, 0.0168],
      [0.002, 0.0185, 0.0055, 0.0155, 0.0062, 0.0115],
      [0.0063, 0.009],
      [0.0078, 0.0067],
      [0.0066, 0.006],
      [0.0069, 0.0051],
      [0.0063, 0.0043],
      [0.0061, 0.0031],
      [0.0043, 0.0012],
      [0.002, -0.0004],
      [0.0, -0.003],
    ]);
    cut(x, () => {
      x.lineWidth = 0.00028;
      for (let k = 0; k < 5; k++) {
        x.beginPath();
        x.moveTo(0.0035 - k * 0.0018, 0.0158 - k * 0.0002);
        x.quadraticCurveTo(-0.0005 - k * 0.0016, 0.0095, -0.002 - k * 0.0012, 0.0045);
        x.stroke();
      } // cornrows
      x.beginPath();
      x.ellipse(0.0037, 0.0086, 0.0006, 0.00035, 0.2, 0, TAU);
      x.fill();
    });
    for (let k = 0; k < 4; k++)
      stroke(
        x,
        curve(
          (u) => [-0.0055 - k * 0.0009 + 0.001 * Math.sin(u * 3), 0.006 - 0.009 * u],
          8,
          () => 0.7,
        ),
        0.00085,
        { thinning: 0.2, taperStart: 0 },
      ); // braids
  });
  at(head, body, 0.0005, 0.0215);
  return { body, head };
}

// —— the kuraz: a little tin oil lamp; joint = its base; the flame is its own emissive sheet ——
export function kuraz(U) {
  const lamp = part(
    U,
    [-0.006, -0.0005, 0.006, 0.012],
    (x) => {
      x.fillRect(-0.0035, 0.0, 0.007, 0.006);
      x.beginPath();
      x.ellipse(0, 0.006, 0.0035, 0.0008, 0, 0, TAU);
      x.fill();
      x.fillRect(-0.0006, 0.006, 0.0012, 0.0034);
      x.fillRect(-0.0048, 0.0028, 0.0016, 0.001); // wick tube, a handle
    },
    { trans: 0.05, rim: 0.5 },
  );
  const flame = sheet({
    U,
    w: 0.006,
    h: 0.01,
    ay: -0.004,
    trans: 1,
    glow: 3.4,
    glowCol: "#ffb24e",
    shadow: false,
    recv: false,
    ppm: 60000,
    finish: { rim: 0, under: 0 },
    draw: (x) => {
      x.fillStyle = "#ffcf88";
      x.beginPath();
      x.moveTo(0, -0.0042);
      x.bezierCurveTo(0.0022, -0.003, 0.0016, 0.0005, 0, 0.0048);
      x.bezierCurveTo(-0.0016, 0.0005, -0.0022, -0.003, 0, -0.0042);
      x.fill();
    },
    glowDraw: (g) => {
      const r = g.createRadialGradient(0, -0.0015, 0, 0, -0.0015, 0.005);
      r.addColorStop(0, "#fff");
      r.addColorStop(0.55, "#ffd9a0");
      r.addColorStop(1, "#000");
      g.fillStyle = "#000";
      g.fillRect(-0.003, -0.005, 0.006, 0.01);
      g.fillStyle = r;
      g.beginPath();
      g.moveTo(0, -0.0042);
      g.bezierCurveTo(0.0022, -0.003, 0.0016, 0.0005, 0, 0.0048);
      g.bezierCurveTo(-0.0016, 0.0005, -0.0022, -0.003, 0, -0.0042);
      g.fill();
    },
  });
  flame.position.set(0, 0.0096 + 0.0004, 0.0005);
  lamp.add(flame);
  return { lamp, flame };
}
