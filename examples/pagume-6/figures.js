// The old woman: painted in Canvas2D (organic curves, never primitives) and shown as a billboard that turns to face the
// camera. A white netela over her head and shoulders, thin hands, a gaunt face lost in the shawl's shadow.
// Poses: 'front' (standing), 'back' (walking away, up the stairs), 'sit' (on the edge of the bed).
// She wears what an Addis grandmother wears to church: a white kemis with a tibeb border and a netela over her head.
// Canvas: 1.0 m wide × 2.0 m tall, origin = the floor between her feet.
import * as THREE from "three";
import { mulberry } from "/core/lib.js";
import { womanMat } from "./world.js";

const PX = 512; // pixels per metre
const P = (x, y) => [256 + x * PX, 1024 - y * PX];

function path(x, pts, close = true) {
  // a smooth closed curve through points (quadratic midpoints)
  const q = pts.map(([a, b]) => P(a, b));
  x.beginPath();
  const n = q.length,
    mid = (i) => [(q[i][0] + q[(i + 1) % n][0]) / 2, (q[i][1] + q[(i + 1) % n][1]) / 2];
  if (close) {
    x.moveTo(...mid(n - 1));
    for (let i = 0; i < n; i++) x.quadraticCurveTo(...q[i], ...mid(i));
    x.closePath();
  } else {
    x.moveTo(...q[0]);
    for (let i = 1; i < n - 1; i++) x.quadraticCurveTo(...q[i], ...mid(i));
    x.lineTo(...q[n - 1]);
  }
}
const NET = "#e8e4d6",
  NET_SH = "rgba(120,112,90,",
  KEMIS = "#d9d3c1",
  SKIN = "#3b2a20";

// soft vertical folds in the gauze
function folds(x, x0, x1, y0, y1, R, n = 14) {
  for (let i = 0; i < n; i++) {
    const fx = x0 + (x1 - x0) * R(),
      w = 0.006 + R() * 0.014;
    const g = x.createLinearGradient(...P(fx - w, 0), ...P(fx + w, 0));
    g.addColorStop(0, NET_SH + "0)");
    g.addColorStop(0.5, NET_SH + (0.12 + R() * 0.18) + ")");
    g.addColorStop(1, NET_SH + "0)");
    x.fillStyle = g;
    const [a, b] = P(fx - w, y1),
      [, d] = P(fx + w, y0);
    x.fillRect(a, b, w * 2 * PX, d - b);
  }
}
function tibeb(x, pts) {
  // the faded woven border along an edge of the netela
  x.save();
  x.lineCap = "round";
  path(x, pts, false);
  x.strokeStyle = "rgba(118,104,56,.7)";
  x.lineWidth = 0.012 * PX;
  x.stroke();
  path(
    x,
    pts.map(([a, b]) => [a + 0.012, b]),
    false,
  );
  x.strokeStyle = "rgba(60,82,64,.55)";
  x.lineWidth = 0.006 * PX;
  x.stroke();
  x.restore();
}
function face(x, cx, cy, R) {
  // an old face deep in the shawl's shadow: gaunt, eyes sunk to dark hollows, a thin mouth
  const [px, py] = P(cx, cy),
    rx = 0.062 * PX,
    ry = 0.084 * PX;
  x.save();
  x.beginPath();
  x.ellipse(px, py, rx, ry, 0, 0, 7);
  x.clip();
  const g = x.createRadialGradient(px, py + ry * 0.2, 2, px, py, ry * 1.1);
  g.addColorStop(0, "#5a3f2e");
  g.addColorStop(0.7, "#3a281d");
  g.addColorStop(1, "#1c130d");
  x.fillStyle = g;
  x.fillRect(px - rx, py - ry, rx * 2, ry * 2);
  // shadow cast by the netela over the brow
  const s = x.createLinearGradient(0, py - ry, 0, py);
  s.addColorStop(0, "rgba(10,7,5,.95)");
  s.addColorStop(1, "rgba(10,7,5,0)");
  x.fillStyle = s;
  x.fillRect(px - rx, py - ry, rx * 2, ry);
  // sunken eye sockets, cheek hollows, the mouth
  x.fillStyle = "rgba(6,4,3,.9)";
  for (const sd of [-1, 1]) {
    x.beginPath();
    x.ellipse(px + sd * rx * 0.42, py - ry * 0.12, rx * 0.26, ry * 0.15, sd * 0.15, 0, 7);
    x.fill();
  }
  x.fillStyle = "rgba(10,6,4,.35)";
  for (const sd of [-1, 1]) {
    x.beginPath();
    x.ellipse(px + sd * rx * 0.62, py + ry * 0.32, rx * 0.22, ry * 0.3, 0, 0, 7);
    x.fill();
  }
  x.strokeStyle = "rgba(8,5,3,.85)";
  x.lineWidth = 3;
  x.beginPath();
  x.moveTo(px - rx * 0.3, py + ry * 0.52);
  x.quadraticCurveTo(px, py + ry * 0.47, px + rx * 0.3, py + ry * 0.53);
  x.stroke();
  x.fillStyle = "rgba(150,110,80,.25)"; // the bridge of the nose catches a little light
  x.fillRect(px - 2, py - ry * 0.05, 4, ry * 0.35);
  // wet eyes deep in the hollows catch the light: two small dull glints, not quite level
  x.fillStyle = "rgba(205,195,170,.55)";
  for (const sd of [-1, 1]) {
    x.beginPath();
    x.ellipse(px + sd * rx * 0.4, py - ry * 0.1 + (sd > 0 ? 1.5 : 0), 2.2, 1.6, 0, 0, 7);
    x.fill();
  }
  // the hood's inner rim: shadow falls inward from the edge of the opening, so the face sits back in the cloth
  const rim = x.createRadialGradient(px, py + ry * 0.15, ry * 0.55, px, py, ry * 1.02);
  rim.addColorStop(0, "rgba(8,5,4,0)");
  rim.addColorStop(1, "rgba(8,5,4,.9)");
  x.fillStyle = rim;
  x.fillRect(px - rx, py - ry, rx * 2, ry * 2);
  x.restore();
  // soften the opening's edge onto the cloth
  x.save();
  x.strokeStyle = "rgba(40,32,24,.35)";
  x.lineWidth = 5;
  x.filter = "blur(2px)";
  x.beginPath();
  x.ellipse(px, py, rx + 2, ry + 2, 0, 0, 7);
  x.stroke();
  x.restore();
  void R;
}
function hand(x, wx, wy, dir, R) {
  // thin, too long fingers, curled over the cloth
  x.save();
  x.strokeStyle = SKIN;
  x.lineCap = "round";
  for (let k = 0; k < 4; k++) {
    const a = dir + (k - 1.5) * 0.16,
      L = 0.085 + 0.02 * Math.sin(k * 1.7) + R() * 0.01;
    x.lineWidth = 0.011 * PX;
    x.beginPath();
    x.moveTo(...P(wx, wy));
    const mx = wx + Math.cos(a) * L * 0.6,
      my = wy + Math.sin(a) * L * 0.6;
    x.quadraticCurveTo(
      ...P(mx, my),
      ...P(mx + Math.cos(a - 0.9) * L * 0.4, my + Math.sin(a - 0.9) * L * 0.4),
    );
    x.stroke();
  }
  x.lineWidth = 0.03 * PX;
  x.beginPath();
  x.moveTo(...P(wx - Math.cos(dir) * 0.03, wy - Math.sin(dir) * 0.03));
  x.lineTo(...P(wx, wy));
  x.stroke();
  x.restore();
}

export function drawWoman(x, pose) {
  const R = mulberry(pose.length * 7 + 1);
  x.clearRect(0, 0, 512, 1024);
  if (pose === "front" || pose === "back") {
    // kemis: a long white cotton dress, a woven tibeb band near the hem; bare thin feet
    x.fillStyle = KEMIS;
    path(x, [
      [-0.15, 1.15],
      [0.15, 1.15],
      [0.2, 0.6],
      [0.23, 0.04],
      [0, 0.03],
      [-0.23, 0.04],
      [-0.2, 0.6],
    ]);
    x.fill();
    folds(x, -0.2, 0.2, 0.04, 0.6, R, 10);
    x.fillStyle = "rgba(110,96,52,.75)";
    x.fillRect(...P(-0.225, 0.16), 0.45 * PX, 0.035 * PX);
    x.fillStyle = "rgba(60,84,66,.6)";
    x.fillRect(...P(-0.226, 0.115), 0.452 * PX, 0.016 * PX);
    x.fillStyle = SKIN;
    for (const s of [-1, 1]) {
      x.beginPath();
      x.ellipse(...P(s * 0.07, 0.018), 0.034 * PX, 0.014 * PX, 0, 0, 7);
      x.fill();
    }
    // the netela: over the head in a soft round arch, falling past the shoulders to the hips; she stoops
    x.fillStyle = NET;
    const shawl = [
      [0, 1.565],
      [0.075, 1.555],
      [0.12, 1.5],
      [0.14, 1.41],
      [0.17, 1.32],
      [0.25, 1.24],
      [0.27, 1.0],
      [0.26, 0.78],
      [0.12, 0.72],
      [0, 0.74],
      [-0.12, 0.72],
      [-0.26, 0.78],
      [-0.27, 1.0],
      [-0.25, 1.24],
      [-0.17, 1.32],
      [-0.14, 1.41],
      [-0.12, 1.5],
      [-0.075, 1.555],
    ];
    path(x, shawl);
    x.fill();
    folds(x, -0.25, 0.25, 0.74, 1.3, R);
    const sg = x.createLinearGradient(...P(-0.28, 0), ...P(0.28, 0));
    sg.addColorStop(0, "rgba(80,74,60,.4)");
    sg.addColorStop(0.3, "rgba(80,74,60,0)");
    sg.addColorStop(0.7, "rgba(80,74,60,0)");
    sg.addColorStop(1, "rgba(80,74,60,.45)");
    x.fillStyle = sg;
    path(x, shawl);
    x.fill();
    tibeb(x, [
      [-0.26, 0.79],
      [-0.12, 0.73],
      [0, 0.75],
      [0.12, 0.73],
      [0.26, 0.79],
    ]);
    if (pose === "front") {
      // the shawl parts at the front over the kemis
      x.fillStyle = KEMIS;
      path(x, [
        [-0.025, 1.3],
        [0.025, 1.3],
        [0.06, 1.0],
        [0.07, 0.74],
        [-0.07, 0.74],
        [-0.06, 1.0],
      ]);
      x.fill();
      x.fillStyle = "rgba(90,80,60,.25)";
      path(x, [
        [-0.025, 1.3],
        [0.025, 1.3],
        [0.06, 1.0],
        [0.07, 0.74],
        [-0.07, 0.74],
        [-0.06, 1.0],
      ]);
      x.fill();
      // the opening around the face, in shadow, then the face
      x.fillStyle = "#3d362c";
      x.beginPath();
      x.ellipse(...P(0, 1.43), 0.082 * PX, 0.108 * PX, 0, 0, 7);
      x.fill();
      face(x, 0, 1.42, R);
      hand(x, -0.05, 1.12, -0.4, R);
      hand(x, 0.05, 1.08, Math.PI + 0.4, R);
    } else {
      folds(x, -0.2, 0.2, 0.75, 1.5, R, 8);
    }
  } else if (pose === "sit") {
    // sitting on the edge of a bed, seen from the front: knees forward, shins down, netela over shoulders and lap
    x.fillStyle = KEMIS;
    path(x, [
      [-0.2, 0.52],
      [0.2, 0.52],
      [0.21, 0.3],
      [0.2, 0.03],
      [-0.2, 0.03],
      [-0.21, 0.3],
    ]);
    x.fill();
    x.fillStyle = SKIN;
    for (const s of [-1, 1]) {
      x.beginPath();
      x.ellipse(...P(s * 0.08, 0.02), 0.04 * PX, 0.018 * PX, 0, 0, 7);
      x.fill();
    }
    x.fillStyle = NET;
    const body = [
      [0, 1.185],
      [0.075, 1.175],
      [0.12, 1.12],
      [0.14, 1.03],
      [0.16, 0.98],
      [0.25, 0.9],
      [0.28, 0.66],
      [0.27, 0.44],
      [0.12, 0.4],
      [0, 0.42],
      [-0.12, 0.4],
      [-0.27, 0.44],
      [-0.28, 0.66],
      [-0.25, 0.9],
      [-0.16, 0.98],
      [-0.13, 1.08],
      [-0.09, 1.18],
    ];
    path(x, body);
    x.fill();
    folds(x, -0.25, 0.25, 0.42, 0.95, R);
    x.fillStyle = "#3d362c";
    x.beginPath();
    x.ellipse(...P(0, 1.05), 0.082 * PX, 0.108 * PX, 0, 0, 7);
    x.fill();
    face(x, 0, 1.04, R);
    hand(x, -0.12, 0.5, -1.2, R);
    hand(x, 0.12, 0.5, -1.9, R);
  }
}

// Billboard: a vertical plane 1 × 2 m whose bottom edge is on the floor; it turns about its vertical axis to face the camera
export function makeWoman(scene) {
  const poses = {};
  for (const p of ["front", "back", "sit"]) {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 1024;
    drawWoman(c.getContext("2d"), p);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    poses[p] = t;
  }
  const mat = womanMat(poses.front);
  const geo = new THREE.PlaneGeometry(1, 2);
  geo.translate(0, 1, 0);
  const m = new THREE.Mesh(geo, mat);
  m.visible = false;
  scene.add(m);
  m.setPose = (p) => (mat.uniforms.map.value = poses[p]);
  return m;
}
