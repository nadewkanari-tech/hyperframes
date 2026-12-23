// Set 1 — the map diorama: the Shewan plateau as a table model. The Abay gorge across the north, Damot and Mount Bilat
// in the west, Shewa in the east. Opens in golden afternoon light (0–18); returns at morning for the epilogue (75–87).
import * as THREE from "three";
import { PX, ramp, h2, fbm, texOf, billboard, glow, mulberry } from "./px.js";
import { fire } from "./kit.js";
import { sky, sea, particles, flick } from "./fx.js";
import { tukul, palisade, smokeFn, treeTex } from "./props.js";
import { bearerTex, BW, BH, SPX } from "./chars.js";
import { T } from "./story.js";
import { clamp, seg, ss, lerp, track } from "/core/lib.js";

const X0 = -70,
  X1 = 70,
  Z0 = -45,
  Z1 = 45,
  RIVER_Y = -3.4;
export const riverZ = (x) => -21 + 6.5 * Math.sin(x * 0.042 + 0.6) + 2.6 * Math.sin(x * 0.13 + 1.7);
const sst = (a, b, x) => {
  const u = clamp((x - a) / (b - a));
  return u * u * (3 - 2 * u);
};
export const DAMOT = [-22, 9],
  SHEWA = [33, 13],
  BILAT = [-46, 2];
const FLAT = [
  [...DAMOT, 13, 4.4],
  [...SHEWA, 10, 3.9],
  [8, 24, 5, 3.6],
  [-52, 28, 5, 4.2],
  [24, -36, 5, 6.2],
  [-28, -37, 5, 6.6],
  [50, -6, 5, 4.6],
];
function rawH(x, z) {
  let b =
    3 +
    fbm(x * 0.028 + 9, z * 0.028, 4, 4) * 4.2 +
    (z < riverZ(x) ? 2.2 * sst(0, 14, riverZ(x) - z) : 0);
  for (const [fx, fz, r, fh] of FLAT)
    b = lerp(b, fh, 1 - sst(r * 0.6, r * 1.15, Math.hypot(x - fx, z - fz)));
  const d = Math.abs(z - riverZ(x)),
    g = 1 - sst(2.6, 10.5, d + fbm(x * 0.2, z * 0.2, 8) * 2);
  b = b - (b + 6) * g;
  const bd = Math.hypot(x - BILAT[0], z - BILAT[1]);
  b += 12.5 * Math.pow(Math.max(0, 1 - bd / 11), 1.15);
  return b;
}
export function H(x, z) {
  const h = rawH(x, z);
  return Math.round(h / 0.55) * 0.55;
}

export function buildMap() {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2("#a9b2b0", 0.0024);
  const SK = sky({
    top: "#1e3660",
    mid: "#5c7aa4",
    hor: "#e2b27a",
    moonDir: new THREE.Vector3(-0.8, 0.25, 0.5),
    moonCol: "#ffd9a0",
    moonI: 0.6,
  });
  scene.add(SK.mesh);
  const sun = new THREE.DirectionalLight("#ffd6a0", 2.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  Object.assign(sun.shadow.camera, {
    left: -85,
    right: 85,
    top: 85,
    bottom: -85,
    near: 1,
    far: 300,
  });
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.04;
  scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight("#8aa6d0", "#3a2a1a", 0.9);
  scene.add(hemi);

  // —— Terrain block ——
  const NX = 280,
    NZ = 180,
    geo = new THREE.PlaneGeometry(X1 - X0, Z1 - Z0, NX, NZ);
  geo.rotateX(-Math.PI / 2);
  const pa = geo.attributes.position;
  for (let i = 0; i < pa.count; i++) pa.setY(i, H(pa.getX(i), pa.getZ(i)));
  geo.computeVertexNormals();
  const TW = 560,
    TH = 360,
    P = new PX(TW, TH);
  const G = ramp(["#1e3a1a", "#2e5222", "#46702a", "#6a8a34", "#8ea446"]),
    DRY = ramp(["#4a3a1e", "#6a5428", "#8c7036", "#ae9048"]),
    RK = ramp(["#2a2420", "#463c32", "#645646", "#86745e", "#a8967a"]);
  const FIELD = [
    ramp(["#6a5420", "#94762c", "#c09c44", "#dcc060"]),
    ramp(["#2e4218", "#466020", "#5e7a2a"]),
    ramp(["#3a2414", "#5a3820", "#7a5030"]),
    ramp(["#5a6a24", "#7a8a30", "#9aa640"]),
  ];
  const near = (x, z, p, r) => Math.hypot(x - p[0], z - p[1]) < r;
  const pathD = (x, z) => {
    let m = 1e9;
    const segs = [
      [DAMOT, SHEWA],
      [DAMOT, BILAT],
      [SHEWA, [8, 24]],
      [DAMOT, [-52, 28]],
      [
        [2, riverZ(2) + 9],
        [-8, -2],
      ],
      [
        [2, riverZ(2) - 9],
        [6, -44],
      ],
    ];
    for (const [a, b] of segs) {
      const dx = b[0] - a[0],
        dz = b[1] - a[1],
        L2 = dx * dx + dz * dz,
        u = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / L2);
      const w = Math.sin(u * Math.PI * 3) * 2.2;
      m = Math.min(m, Math.hypot(x - a[0] - dx * u, z - a[1] - dz * u - w));
    }
    return m;
  };
  P.fill((px, py) => {
    const x = X0 + ((px + 0.5) / TW) * (X1 - X0),
      z = Z0 + ((py + 0.5) / TH) * (Z1 - Z0),
      h = H(x, z),
      sx = H(x + 0.5, z) - H(x - 0.5, z),
      sz = H(x, z + 0.5) - H(x, z - 0.5),
      sl = Math.hypot(sx, sz);
    const n = fbm(x * 0.15, z * 0.15, 2),
      lit = clamp(0.5 - sx * 0.3 + sz * 0.15);
    if (h < RIVER_Y + 0.6) return RK(0.25 + n * 0.3, px, py);
    if (sl > 0.45)
      return RK(0.3 + lit * 0.45 + n * 0.2 + (Math.round(h / 0.55) % 2) * 0.12, px, py);
    if (pathD(x, z) < 0.55) return DRY(0.75 + n * 0.2, px, py);
    const fz =
      near(x, z, DAMOT, 26) ||
      near(x, z, SHEWA, 20) ||
      near(x, z, [8, 24], 9) ||
      near(x, z, [-52, 28], 9);
    if (fz && !near(x, z, DAMOT, 8.5) && !near(x, z, SHEWA, 6.5)) {
      const u = x * 0.8 + z * 0.35,
        v = z * 0.8 - x * 0.3,
        cx = Math.floor(u / 5.5),
        cz = Math.floor(v / 4.2),
        id = h2(cx, cz, 5);
      if (id > 0.15) {
        const F = FIELD[Math.floor(id * 4.99) % 4],
          stripe = Math.floor((u + v * 0.1) * 2.2) % 2;
        const edge = u / 5.5 - cx < 0.07 || v / 4.2 - cz < 0.09;
        return edge ? G(0.15, px, py) : F(0.35 + stripe * 0.22 + n * 0.25 + lit * 0.15, px, py);
      }
    }
    if (near(x, z, DAMOT, 8.5) || near(x, z, SHEWA, 6.5)) return DRY(0.45 + n * 0.35, px, py);
    const dry = fbm(x * 0.05 + 3, z * 0.05, 6);
    return dry > 0.58
      ? DRY(0.35 + n * 0.4 + lit * 0.2, px, py)
      : G(0.25 + n * 0.45 + lit * 0.3 + (h - 3) * 0.03, px, py);
  });
  const tm = new THREE.MeshStandardMaterial({ map: texOf(P.done()), roughness: 0.95 }),
    land = new THREE.Mesh(geo, tm);
  land.receiveShadow = land.castShadow = true;
  scene.add(land);
  // Skirt: the block's cut edges (soil strata)
  const SC = new PX(64, 96),
    ST = ramp(["#1a120c", "#2e2016", "#46301e", "#5e4228", "#7a5a36"]);
  SC.fill((x, y) => {
    const band = Math.sin(y * 0.45 + fbm(x * 0.1, y * 0.05, 3) * 4);
    let v = 0.35 + band * 0.18 + (fbm(x * 0.2, y * 0.2, 5) - 0.5) * 0.3 - (y / 96) * 0.25;
    if (h2(x, y, 4) > 0.97) v += 0.3;
    return ST(v, x, y);
  });
  const stx = texOf(SC.done(), { repeat: [1, 1] }),
    skM = new THREE.MeshStandardMaterial({ map: stx, roughness: 1 });
  const skirt = (pts) => {
    const pos = [],
      uv = [],
      idx = [];
    pts.forEach(([x, z], i) => {
      const h = H(x, z);
      pos.push(x, h, z, x, -14, z);
      const s =
        (i * (pts.length > 1 ? Math.hypot(x - pts[0][0], z - pts[0][1]) / Math.max(1, i) : 0)) / 8;
      uv.push(s, (h + 14) / 12, s, 0);
      if (i) {
        const a = (i - 1) * 2;
        idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, skM);
    m.material.side = THREE.DoubleSide;
    m.receiveShadow = true;
    scene.add(m);
  };
  const edge = (a, b, n) =>
    [...Array(n + 1)].map((_, i) => [
      a[0] + ((b[0] - a[0]) * i) / n,
      a[1] + ((b[1] - a[1]) * i) / n,
    ]);
  stx.wrapS = stx.wrapT = THREE.RepeatWrapping;
  skirt(edge([X0, Z1], [X1, Z1], NX));
  skirt(edge([X1, Z1], [X1, Z0], NZ));
  skirt(edge([X1, Z0], [X0, Z0], NX));
  skirt(edge([X0, Z0], [X0, Z1], NZ));
  // Table beneath the model
  const table = new THREE.Mesh(
    new THREE.PlaneGeometry(900, 900),
    new THREE.MeshStandardMaterial({ color: "#2a1c12", roughness: 1 }),
  );
  table.rotation.x = -Math.PI / 2;
  table.position.y = -14;
  table.receiveShadow = true;
  scene.add(table);

  // —— The Abay ——
  const W = sea(X1 - X0, { ppm: 2.2, deep: "#1c2a26", shallow: "#2e3e32", crest: "#6a7a5a" });
  W.mesh.scale.y = (Z1 - Z0) / (X1 - X0);
  W.mesh.position.set(0, RIVER_Y, 0);
  scene.add(W.mesh);

  // —— Settlements ——
  const R = mulberry(41),
    huts = [];
  const place = (x, z, r, o = {}) => {
    const t = tukul(r, o);
    t.position.set(x, H(x, z), z);
    t.rotation.y = R() * 6;
    scene.add(t);
    huts.push(t);
    return t;
  };
  // Damot: royal compound (palisade + great house) and the town around it
  {
    const [cx, cz] = DAMOT,
      y = H(cx, cz);
    const pal = palisade(7.2, 2.2, 0, Math.PI * 2, 0.55, 3);
    pal.position.set(cx, y, cz);
    scene.add(pal);
    place(cx, cz - 1, 3.2, { dark: true });
    place(cx - 3.6, cz + 2.6, 1.6);
    place(cx + 3.8, cz + 2, 1.6);
    place(cx + 3, cz - 4, 1.4);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * 6.283 + R() * 0.3,
        d = 10 + R() * 3.5;
      place(cx + Math.cos(a) * d, cz + Math.sin(a) * d * 0.9, 1.35 + R() * 0.5, {
        mud2: R() > 0.5,
      });
    }
  }
  {
    const [cx, cz] = SHEWA;
    place(cx, cz, 2.3, { cross: true, mud2: true });
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * 6.283 + R() * 0.4,
        d = 4.5 + R() * 2.5;
      place(cx + Math.cos(a) * d, cz + Math.sin(a) * d, 1.2 + R() * 0.4);
    }
  }
  for (const [hx, hz] of FLAT.slice(2))
    for (let i = 0; i < 4; i++) {
      const a = i * 1.7 + R(),
        d = 1.8 + R() * 2.2;
      place(hx + Math.cos(a) * d, hz + Math.sin(a) * d, 1.1 + R() * 0.3);
    }
  // Mount Bilat's sacred fire
  const bilY = H(BILAT[0], BILAT[1]);
  const bf = fire(3.2, { seed: 4 });
  bf.position.set(BILAT[0], bilY, BILAT[1]);
  scene.add(bf);
  const bfL = new THREE.PointLight("#ff8a3a", 60, 30, 2);
  bfL.position.set(BILAT[0], bilY + 2.5, BILAT[1]);
  scene.add(bfL);
  const bfG = glow("#ff9a4a", 9, 1.1);
  bfG.position.set(BILAT[0], bilY + 1.8, BILAT[1]);
  scene.add(bfG);
  const ring = palisade(2.2, 0.9, 0, 6.283, 0.5, 9);
  ring.position.set(BILAT[0], bilY, BILAT[1]);
  scene.add(ring);
  const bSmoke = particles(
    40,
    smokeFn(BILAT[0], bilY + 3, BILAT[1], {
      rise: 9,
      drift: 1.2,
      w: 1,
      s0: 0.8,
      s1: 3.5,
      a: 0.3,
      c: 0.28,
    }),
    { soft: 1, blend: THREE.NormalBlending },
  );
  scene.add(bSmoke);
  // Burning Shewan hamlets (Damot's raids, 11.8–18)
  const raidSmoke = [
    [8, 24],
    [SHEWA[0] + 6, SHEWA[1] + 3],
  ].map(([x, z], k) => {
    const p = particles(
      36,
      smokeFn(x, H(x, z) + 4, z, {
        rise: 10,
        drift: 1.6,
        w: 2,
        s0: 1,
        s1: 4,
        a: 0.32,
        c: 0.22,
        rate: 1,
      }),
      { soft: 1, blend: THREE.NormalBlending },
    );
    scene.add(p);
    const f = fire(2.4, { seed: k });
    f.position.set(x, H(x, z) + 2.5, z);
    scene.add(f);
    const L = new THREE.PointLight("#ff7a2a", 0, 20, 2);
    L.position.set(x, H(x, z) + 4, z);
    scene.add(L);
    return { p, f, L };
  });

  // —— Trees: acacia (flat crown) and juniper (dark spire), cut-out sprites ——
  const TT = [treeTex(0), treeTex(1)],
    trees = [];
  for (let i = 0; i < 520 && trees.length < 230; i++) {
    const x = X0 + 3 + R() * (X1 - X0 - 6),
      z = Z0 + 3 + R() * (Z1 - Z0 - 6),
      h = H(x, z);
    if (
      h < RIVER_Y + 1.2 ||
      Math.abs(H(x + 0.6, z) - H(x - 0.6, z)) > 0.6 ||
      Math.hypot(x - DAMOT[0], z - DAMOT[1]) < 26 ||
      Math.hypot(x - SHEWA[0], z - SHEWA[1]) < 18 ||
      Math.hypot(x - BILAT[0], z - BILAT[1]) < 5
    )
      continue;
    if (FLAT.some(([fx, fz, r]) => Math.hypot(x - fx, z - fz) < r)) continue;
    const k = fbm(x * 0.04, z * 0.04, 12) > 0.5 ? 0 : 1,
      tt = TT[k],
      s = (k ? 0.2 : 0.17) * (0.8 + R() * 0.5),
      m = billboard(tt.t, tt.w * s, tt.h * s);
    m.position.set(x, h - 0.05, z);
    scene.add(m);
    trees.push(m);
  }

  // —— Marching columns: Damot's warband (11.8–18) and the emperor's host (75–87) ——
  const BT = bearerTex();
  const column = (n, tint, scale) =>
    [...Array(n)].map(() => {
      const t2 = BT.tex.clone();
      t2.needsUpdate = true;
      const e2 = BT.em.clone();
      e2.needsUpdate = true;
      const m = billboard(t2, BW * SPX * scale, BH * SPX * scale, {
        em: e2,
        emI: 0.4,
        color: tint,
      });
      scene.add(m);
      m.visible = false;
      return { m, t2, e2 };
    });
  const band = column(14, "#ffb8a0", 3.2),
    host = column(44, "#ffffff", 3.2);
  const pathPt = (pts, s) => {
    let i = 0;
    while (i < pts.length - 2 && s > pts[i + 1][2]) i++;
    const a = pts[i],
      b = pts[i + 1],
      u = clamp((s - a[2]) / (b[2] - a[2]));
    return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
  };
  const withLen = (pts) => {
    let s = 0;
    return pts.map((p, i) => {
      if (i) s += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]);
      return [p[0], p[1], s];
    });
  };
  const BAND_P = withLen([
    [DAMOT[0] + 8, DAMOT[1]],
    [-2, 12],
    [14, 16],
    [26, 15],
  ]);
  const HOST_P = withLen([
    [5, -45],
    [4, riverZ(4) - 8],
    [2, riverZ(2)],
    [0, riverZ(0) + 8],
    [-8, -4],
    [-14, 2],
  ]);
  const march = (col, P2, t, t0, speed, cam, rows = 2) => {
    const L = P2[P2.length - 1][2];
    col.forEach((c, i) => {
      const s = (t - t0) * speed - Math.floor(i / rows) * 1.5;
      c.m.visible = s > 0 && s < L;
      if (!c.m.visible) return;
      const [x, z] = pathPt(P2, s),
        [x2, z2] = pathPt(P2, s + 0.5),
        dx = x2 - x,
        dz = z2 - z,
        nl = Math.hypot(dx, dz) || 1,
        off = ((i % rows) - (rows - 1) / 2) * 1.1;
      const px = x - (dz / nl) * off,
        pz = z + (dx / nl) * off;
      c.m.position.set(px, H(px, pz), pz);
      c.m.rotation.y = Math.atan2(cam.position.x - px, cam.position.z - pz);
      const right = new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion);
      c.m.scale.x = dx * right.x + dz * right.z < 0 ? -1 : 1;
      c.t2.offset.x = c.e2.offset.x = (Math.floor(t * 6 + i * 0.5) % 2) / 2;
    });
  };

  // —— Labels (projected by the overlay) ——
  const L3 = (x, z, dy) => new THREE.Vector3(x, H(x, z) + dy, z);
  const labels = [
    { text: "DAMOT", pos: L3(DAMOT[0], DAMOT[1], 9), a: T.labels[0], b: 17.4, big: 1 },
    { text: "SHEWA", pos: L3(SHEWA[0], SHEWA[1], 7), a: T.labels[1], b: 17.4 },
    {
      text: "ABAY",
      sub: "the Blue Nile",
      pos: new THREE.Vector3(8, RIVER_Y + 2, riverZ(8)),
      a: T.labels[2],
      b: 13.2,
      river: 1,
    },
    { text: "Mount Bilat", pos: L3(BILAT[0], BILAT[1], 5.5), a: 13.6, b: 17.4, small: 1 },
    { text: "DAMOT", pos: L3(DAMOT[0], DAMOT[1], 6), a: 82.6, b: 86.6, big: 1 },
    { text: "Amda Seyon’s army", pos: new THREE.Vector3(), a: 77.4, b: 84, small: 1, follow: 1 },
  ];

  // —— Camera ——
  const cams = {
    mapTop: {
      p: track([
        [0, [2, 128, 26]],
        [6, [-4, 104, 30]],
      ]),
      l: track([
        [0, [0, 0, -2]],
        [6, [-4, 0, 0]],
      ]),
      fov: 34,
    },
    mapPush: {
      p: track([
        [6, [-4, 104, 30]],
        [11.5, [2, 66, 62]],
        [18, [-2, 30, 48]],
      ]),
      l: track([
        [6, [-4, 0, 0]],
        [11.5, [4, 0, 2]],
        [18, [-14, 2, 4]],
      ]),
      fov: 34,
    },
    after: {
      p: track([
        [75, [40, 36, -66]],
        [81, [20, 27, -54]],
        [87, [-4, 44, -44]],
      ]),
      l: track([
        [75, [4, -1, -22]],
        [81, [-4, 0, -14]],
        [87, [-24, 2, 4]],
      ]),
      fov: 36,
    },
  };
  const tmpV = new THREE.Vector3();
  function update(t, shot, cam, post, renderer) {
    const C = cams[shot.id] || cams.mapPush;
    cam.position.set(...C.p(t));
    cam.fov = C.fov;
    cam.updateProjectionMatrix();
    cam.lookAt(...C.l(t));
    const dawn = shot.id === "after";
    // light: golden afternoon (west) vs cool-gold morning (east)
    if (dawn) {
      sun.position.set(70, 34, -20);
      sun.color.set("#fff0d8");
      sun.intensity = 2.4;
      hemi.color.set("#a6bcdc");
      hemi.intensity = 1.0;
      scene.fog.color.set("#b4bcc0");
      SK.u.top.value.set("#3a5a8a");
      SK.u.mid.value.set("#86a2c4");
      SK.u.hor.value.set("#f0d2a8");
      SK.u.moonDir.value.set(0.8, 0.2, -0.3).normalize();
    } else {
      sun.position.set(-70, 40, 26);
      sun.color.set("#ffe0b4");
      sun.intensity = 2.7;
      hemi.color.set("#9ab4dc");
      hemi.intensity = 1;
      scene.fog.color.set("#a9b2b0");
      SK.u.top.value.set("#1e3660");
      SK.u.mid.value.set("#5c7aa4");
      SK.u.hor.value.set("#e8c49a");
      SK.u.moonDir.value.set(-0.8, 0.25, 0.5).normalize();
    }
    sun.target.position.set(0, 0, 0);
    renderer.toneMappingExposure = dawn ? 1.0 : 0.95;
    W.u.t.value = t * 0.6;
    W.u.camPos.value.copy(cam.position);
    W.u.fogColor.value.copy(scene.fog.color);
    W.u.fogDensity.value = scene.fog.density;
    W.setLights([
      {
        p: sun.position.clone().normalize().multiplyScalar(60),
        c: new THREE.Color(sun.color),
        i: 0.5,
      },
    ]);
    const fk = flick(t, 3);
    bf.userData.update(t, cam);
    bfL.intensity = 60 * fk;
    bfG.material.opacity = 0.9 * fk;
    bSmoke.userData.update(t);
    const burn = dawn ? 0 : ss(seg(t, 12.4, 14.5));
    raidSmoke.forEach((r, k) => {
      r.p.visible = burn > 0;
      r.p.userData.update(t);
      r.f.userData.update(t, cam, burn * (1 + 0.1 * Math.sin(t * 3 + k)));
      r.f.visible = burn > 0.01;
      r.L.intensity = burn * 50 * flick(t, k);
    });
    trees.forEach((m) => {
      m.rotation.y = Math.atan2(cam.position.x - m.position.x, cam.position.z - m.position.z);
    });
    band.forEach((c) => (c.m.visible = false));
    host.forEach((c) => (c.m.visible = false));
    if (shot.id === "mapPush") march(band, BAND_P, t, 11.6, 3.2, cam);
    if (dawn) march(host, HOST_P, t, 74.4, 5.0, cam, 3);
    // labels
    const lead = host.find((c) => c.m.visible);
    if (lead) labels[5].pos.copy(lead.m.position).add(tmpV.set(0, 4.5, 0));
    post.dof.focus = cam.position.distanceTo(new THREE.Vector3(...C.l(t)));
    post.dof.aper = 220;
    post.dof.maxCoc = 18;
    post.bloom.strength = 0.35;
    post.bloom.threshold = 0.92;
    const V = post.vig.uniforms;
    V.warm.value = dawn ? 0.02 : 0.07;
    V.amt.value = 0.66;
    V.sat.value = 1.12;
  }
  const tilt = () => ({ w: 0.14 });
  return { scene, update, labels, tilt };
}
