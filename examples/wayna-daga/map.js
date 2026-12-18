// The map table: the Horn of Africa as a pixel relief model (stylized, not a survey), lit like a diorama. Region
// washes drape over the terrain; tiny armies march across it; fires spread where the war passes.
import * as THREE from "three";
import { PX, ramp, h2, fbm, texOf, glow } from "./px.js";
import { particles } from "./fx.js";
import { smokeFn } from "./props.js";
import { fire } from "./kit.js";
import { makeFighter } from "./fighters.js";
import { clamp, seg, ss, eo, eio, lerp, track } from "/core/lib.js";

// —— geography: lon/lat → world. 4 m per degree, north is −z ——
const S = 4,
  LON0 = 40,
  LAT0 = 9.5,
  LON_A = 33,
  LON_B = 47,
  LAT_A = 2,
  LAT_B = 17,
  ZK = 1.6; // vertical exaggeration
const wx = (lon) => (lon - LON0) * S,
  wz = (lat) => -(lat - LAT0) * S;
const gauss = (lon, lat, cx, cy, rx, ry) =>
  Math.exp(-(((lon - cx) / rx) ** 2 + ((lat - cy) / ry) ** 2));
// signed distance-ish to a segment, in degrees
function segD(px, py, ax, ay, bx, by) {
  const dx = bx - ax,
    dy = by - ay,
    u = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy));
  return Math.hypot(px - ax - dx * u, py - ay - dy * u);
}
function isSea(lon, lat) {
  // Red Sea coast (38.6,17)→(43.3,12.6); Gulf of Aden north of ~11.6; Indian Ocean south-east
  const red = lat > 17 - (lon - 38.6) * 0.936 && lon < 44;
  const aden = lon > 43.3 && lat > 11.5 + (lon - 43.3) * 0.06;
  const ocean = lat < (lon - 42) * 1.222;
  const n = (fbm(lon * 3, lat * 3, 5) - 0.5) * 0.35;
  return (
    red ||
    aden ||
    ocean ||
    (lat + n > 17 - (lon - 38.6) * 0.936 && lon < 44) ||
    (lon > 43.3 && lat + n > 11.5 + (lon - 43.3) * 0.06)
  );
}
const LAKES = [
  [37.3, 12.0, 0.36, 0.32], // Tana
  [38.8, 7.95, 0.14, 0.18], // Ziway
  [38.62, 7.55, 0.12, 0.14],
  [38.45, 7.05, 0.1, 0.1],
  [37.85, 6.35, 0.16, 0.36], // Abaya
  [37.55, 5.85, 0.13, 0.17], // Chamo
  [36.05, 3.6, 0.26, 1.2], // Turkana
];
const inLake = (lon, lat) =>
  LAKES.some(([x, y, rx, ry]) => ((lon - x) / rx) ** 2 + ((lat - y) / ry) ** 2 < 1);
function elev(lon, lat) {
  if (isSea(lon, lat)) return -0.04;
  const lk = LAKES.reduce(
    (m, [x, y, rx, ry]) => Math.min(m, Math.hypot((lon - x) / rx, (lat - y) / ry)),
    9,
  );
  return Math.max(0.03, land(lon, lat) - 0.05 * clamp((1.6 - lk) / 0.6));
}
function land(lon, lat) {
  let h =
    0.12 +
    1.0 * gauss(lon, lat, 38.3, 11.2, 2.3, 3.6) +
    0.8 * gauss(lon, lat, 36.5, 7.9, 1.8, 2.3) +
    0.95 * gauss(lon, lat, 39.8, 7.2, 1.5, 1.3) +
    0.6 * gauss(lon, lat, 41.8, 9.0, 1.8, 0.6) +
    0.7 * gauss(lon, lat, 39.0, 15.0, 0.9, 1.4) +
    0.45 * gauss(lon, lat, 38.4, 5.6, 1.0, 1.0);
  // the Rift: a trough from Afar down to Turkana
  const d = segD(lon, lat, 41.6, 11.6, 36.3, 4.2);
  h -= 0.62 * Math.exp(-((d / 0.55) ** 2));
  h -= 0.35 * gauss(lon, lat, 41.6, 12.6, 1.2, 1.0);
  h = Math.max(0.04, h);
  h += (fbm(lon * 2.2, lat * 2.2, 11, 5) - 0.5) * 0.5 * clamp(h * 1.4);
  h += (fbm(lon * 9, lat * 9, 3, 3) - 0.5) * 0.08 * clamp(h * 2);
  return Math.max(0.03, h);
}
const RIVERS = [
  [
    [37.4, 11.6],
    [37.9, 11.0],
    [38.2, 10.5],
    [38.3, 10.0],
    [37.5, 9.85],
    [36.3, 10.2],
    [35.1, 10.9],
    [34.0, 11.3],
  ], // Abay
  [
    [38.0, 8.9],
    [39.4, 8.75],
    [40.3, 9.4],
    [40.9, 10.6],
    [41.6, 11.5],
  ], // Awash
  [
    [39.6, 7.2],
    [40.6, 6.9],
    [41.8, 6.2],
    [43.4, 5.0],
    [45.4, 3.0],
  ], // Wabe Shebelle
  [
    [39.2, 6.1],
    [40.4, 5.2],
    [41.5, 4.2],
    [42.4, 3.0],
  ], // Genale
  [
    [37.1, 8.6],
    [36.8, 7.6],
    [36.4, 6.4],
    [36.0, 5.0],
  ], // Omo
];
export const LL = (lon, lat) => new THREE.Vector3(wx(lon), elev(lon, lat) * ZK, wz(lat));

// regions (lon, lat polygons)
const EMPIRE = [
  [36.6, 13.8],
  [37.0, 15.3],
  [39.4, 15.6],
  [40.0, 14.4],
  [39.9, 12.6],
  [40.1, 11.0],
  [40.0, 9.6],
  [39.3, 8.6],
  [38.0, 8.5],
  [37.0, 9.6],
  [36.4, 10.8],
  [36.2, 12.4],
];
const ADAL = [
  [40.6, 11.6],
  [42.6, 12.3],
  [43.9, 11.2],
  [44.2, 9.6],
  [42.6, 8.5],
  [41.0, 8.6],
  [40.3, 9.7],
];
const OROMO = [
  [37.4, 4.6],
  [37.9, 6.2],
  [39.0, 6.9],
  [40.5, 7.0],
  [40.9, 5.6],
  [40.1, 4.1],
  [38.6, 3.7],
];
const inPoly = (pts, x, y) => {
  let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i],
      [xj, yj] = pts[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
};
const polyDist = (pts, x, y) => {
  let d = 1e9;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++)
    d = Math.min(d, segD(x, y, pts[j][0], pts[j][1], pts[i][0], pts[i][1]));
  return d;
};

const PPD = 40; // texture pixels per degree
const TW = (LON_B - LON_A) * PPD,
  TH = (LAT_B - LAT_A) * PPD;
const pxLL = (x, y) => [LON_A + (x + 0.5) / PPD, LAT_B - (y + 0.5) / PPD];

function paintTerrain() {
  const Hm = new Float32Array(TW * TH);
  for (let y = 0; y < TH; y++)
    for (let x = 0; x < TW; x++) {
      const [lon, lat] = pxLL(x, y);
      Hm[y * TW + x] = elev(lon, lat);
    }
  const P = new PX(TW, TH);
  const SEA = ramp(["#0c1c30", "#13294a", "#1c3a5e", "#2a5274"]),
    LAKE = ramp(["#1c4466", "#2a5e84", "#3c789c"]),
    LOW = ramp(["#5a4628", "#7a6038", "#9c7e4c", "#b89a62", "#ccb27a"]),
    MID = ramp(["#2e3a1a", "#3e5024", "#52662e", "#6a7a3a", "#86904a"]),
    HIGH = ramp(["#2a2a1c", "#4a4630", "#6a6248", "#8a8064", "#aaa084"]);
  P.fill((x, y) => {
    const [lon, lat] = pxLL(x, y),
      h = Hm[y * TW + x];
    const hx = Hm[y * TW + Math.min(TW - 1, x + 1)] - Hm[y * TW + Math.max(0, x - 1)],
      hy = Hm[Math.min(TH - 1, y + 1) * TW + x] - Hm[Math.max(0, y - 1) * TW + x];
    const shade = clamp(0.55 + (-hx * 0.9 - hy * 0.7) * 9, 0, 1); // light from the north-west
    if (isSea(lon, lat)) {
      let d = 9;
      for (let k = 1; k < 5; k++)
        if (
          !isSea(lon + k * 0.06, lat) ||
          !isSea(lon - k * 0.06, lat) ||
          !isSea(lon, lat - k * 0.06)
        )
          d = Math.min(d, k);
      return SEA(
        0.25 + (d < 9 ? (5 - d) * 0.12 : 0) + (fbm(lon * 6, lat * 6, 2) - 0.5) * 0.25,
        x,
        y,
      );
    }
    if (inLake(lon, lat)) return LAKE(0.5 + (fbm(lon * 9, lat * 9, 4) - 0.5) * 0.5, x, y);
    const v = shade + (h2(x, y, 7) - 0.5) * 0.12;
    if (h < 0.42) return LOW(v * 0.85 + 0.1 - (h - 0.2) * 0.3, x, y);
    if (h < 1.05) return MID(v * 0.9 + 0.05, x, y);
    return HIGH(v, x, y);
  });
  // rivers
  const RV = [52, 108, 150];
  for (const r of RIVERS)
    for (let i = 0; i + 1 < r.length; i++) {
      const [a, b] = [r[i], r[i + 1]],
        n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * PPD * 1.5);
      for (let k = 0; k <= n; k++) {
        const u = k / n,
          lon = a[0] + (b[0] - a[0]) * u + (fbm(k * 0.2 + i, 3, 8) - 0.5) * 0.12,
          lat = a[1] + (b[1] - a[1]) * u + (fbm(k * 0.2 + i, 7, 8) - 0.5) * 0.12;
        if (isSea(lon, lat)) continue;
        P.set(Math.floor((lon - LON_A) * PPD), Math.floor((LAT_B - lat) * PPD), RV);
      }
    }
  return P.done();
}
// a region wash: hatched fill + dotted edge, transparent elsewhere
function paintRegion(poly, col, o = {}) {
  const P = new PX(TW, TH),
    edge = col.map((v) => Math.min(255, v + 40));
  for (let y = 0; y < TH; y++)
    for (let x = 0; x < TW; x++) {
      const [lon, lat] = pxLL(x, y),
        d = polyDist(poly, lon, lat);
      if (d < 0.04) {
        if ((x + y) % 6 < 4) P.set(x, y, edge, 255);
        continue;
      }
      if (!inPoly(poly, lon, lat) || isSea(lon, lat)) continue;
      const hatch = (x + y * (o.dir ?? 1)) % (o.gap ?? 9) === 0;
      P.set(x, y, col, hatch ? 120 : d < 0.12 ? 110 : 46);
    }
  return P.done();
}

// —— places (lon, lat) ——
const PL = {
  harar: [42.12, 9.31],
  zeila: [43.47, 11.35],
  shimbra: [39.0, 8.85],
  debreDamo: [39.29, 14.37],
  massawa: [39.45, 15.61],
  wofla: [39.55, 12.7],
  waynaDaga: [37.8, 11.95],
};
// war fires that spread across the empire in map2 (lon, lat, appear)
const FIRES = [
  [39.0, 8.85, 36.4],
  [39.6, 9.9, 37.3],
  [38.4, 10.6, 38.0],
  [39.9, 11.6, 38.7],
  [37.8, 11.2, 39.3],
  [39.2, 12.8, 39.9],
  [38.0, 9.6, 40.5],
  [39.5, 13.8, 41.1],
];
// columns on the map: path (lon, lat), kinds (head first), start, speed (degrees per second), the shot they belong to
const COLS = [
  {
    shot: "map2",
    path: [PL.harar, [40.6, 9.3], PL.shimbra, [38.9, 10.6], [39.3, 12.4]],
    kinds: ["ahmad", "adalS", "adal", "adal", "adalS", "adal"],
    t0: 36.2,
    sp: 0.62,
  },
  {
    shot: "map3",
    path: [PL.wofla, [38.7, 12.4], [38.05, 12.05]],
    kinds: ["portu", "portu", "portuS", "portu"],
    t0: 69.0,
    sp: 0.36,
  },
  {
    shot: "map3",
    path: [
      [38.5, 10.6],
      [38.1, 11.3],
      [37.95, 11.85],
    ],
    kinds: ["gelaw", "aby", "abyS", "aby"],
    t0: 69.8,
    sp: 0.32,
  },
  {
    shot: "map3",
    path: [
      [39.9, 10.9],
      [38.9, 11.4],
      [38.25, 11.75],
    ],
    kinds: ["ahmad", "adal", "adalS", "adal"],
    t0: 71.4,
    sp: 0.4,
  },
  {
    shot: "map4",
    path: [
      [39.4, 5.2],
      [39.0, 7.4],
      [38.9, 9.1],
      [39.5, 10.9],
    ],
    kinds: ["duula", "oromo", "oromo", "oromo", "oromo"],
    t0: 109.6,
    sp: 0.5,
  },
  {
    shot: "map4",
    path: [
      [38.7, 5.0],
      [37.6, 6.9],
      [36.5, 8.3],
      [35.8, 9.3],
    ],
    kinds: ["oromo", "oromo", "oromo", "oromo"],
    t0: 110.2,
    sp: 0.46,
  },
  {
    shot: "map4",
    path: [
      [39.9, 5.5],
      [40.9, 7.1],
      [41.9, 8.6],
    ],
    kinds: ["oromo", "oromo", "oromo", "oromo"],
    t0: 110.6,
    sp: 0.42,
  },
];

export function buildMap() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#0a0806");
  scene.fog = new THREE.Fog("#0a0806", 70, 140);

  // table + relief
  const geo = new THREE.PlaneGeometry((LON_B - LON_A) * S, (LAT_B - LAT_A) * S, 280, 300);
  geo.rotateX(-Math.PI / 2);
  geo.translate(wx((LON_A + LON_B) / 2), 0, wz((LAT_A + LAT_B) / 2));
  {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const lon = p.getX(i) / S + LON0,
        lat = -p.getZ(i) / S + LAT0;
      p.setY(i, elev(lon, lat) * ZK);
    }
    geo.computeVertexNormals();
  }
  const terr = new THREE.Mesh(
    geo,
    new THREE.MeshStandardMaterial({ map: texOf(paintTerrain()), roughness: 0.95 }),
  );
  terr.receiveShadow = true;
  terr.castShadow = true;
  scene.add(terr);
  const rim = new THREE.Mesh(
    new THREE.BoxGeometry((LON_B - LON_A) * S + 3, 2, (LAT_B - LAT_A) * S + 3),
    new THREE.MeshStandardMaterial({ color: "#2a1a10", roughness: 0.9 }),
  );
  rim.position.set(wx((LON_A + LON_B) / 2), -1.08, wz((LAT_A + LAT_B) / 2));
  scene.add(rim);
  const table = new THREE.Mesh(
    new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: "#1e140c", roughness: 0.85 }),
  );
  table.position.y = -0.09;
  table.receiveShadow = true;
  scene.add(table);

  const layer = (poly, col, o) => {
    const m = new THREE.MeshBasicMaterial({
      map: texOf(paintRegion(poly, col, o)),
      transparent: true,
      opacity: 0,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      fog: false,
    });
    const me = new THREE.Mesh(geo, m);
    me.position.y = 0.04;
    me.renderOrder = 2;
    scene.add(me);
    return me;
  };
  const LY = {
    empire: layer(EMPIRE, [214, 176, 84]),
    adal: layer(ADAL, [120, 190, 130], { dir: -1 }),
    conquest: layer(EMPIRE, [120, 190, 130], { dir: -1, gap: 5 }),
    oromo: layer(OROMO, [214, 96, 60]),
  };

  const sun = new THREE.DirectionalLight("#ffe2b0", 2.4);
  sun.position.set(-34, 60, 40);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {
    left: -40,
    right: 40,
    top: 40,
    bottom: -40,
    near: 1,
    far: 160,
  });
  sun.shadow.bias = -0.0008;
  scene.add(sun, sun.target);
  scene.add(new THREE.HemisphereLight("#8aa4c8", "#2a1c10", 0.9));

  // fires that spread with the conquest
  const fires = FIRES.map(([lon, lat, at], i) => {
    const p = LL(lon, lat),
      f = fire(0.9, { seed: i * 3, i: 2.6 }),
      g = new THREE.Group();
    g.position.copy(p);
    g.add(f);
    const gl = glow("#ff7a30", 2.2, 0.9);
    gl.position.y = 0.4;
    g.add(gl);
    scene.add(g);
    return { g, f, gl, p, at };
  });
  let fireK = [];
  const smoke = particles(
    FIRES.length * 10,
    (i, t, o) => {
      const w = fires[i % FIRES.length];
      if (!(fireK[i % FIRES.length] > 0.01)) return void (o.a = 0);
      smokeFn(w.p.x, w.p.y + 0.6, w.p.z, {
        rise: 5,
        drift: 0.6,
        w: 0.8,
        s0: 0.6,
        s1: 3.0,
        a: 0.32,
        c: 0.16,
      })(Math.floor(i / FIRES.length), t, o);
      o.a *= fireK[i % FIRES.length];
    },
    { soft: 1, blend: THREE.NormalBlending },
  );
  scene.add(smoke);
  const clouds = particles(
    22,
    (i, t, o) => {
      o.x = wx(33) + ((h2(i, 1, 2) * 60 + t * (0.5 + h2(i, 2, 2) * 0.5)) % 60);
      o.z = wz(16.5) + h2(i, 3, 2) * 58;
      o.y = 9 + h2(i, 4, 2) * 4;
      o.s = 6 + h2(i, 5, 2) * 6;
      o.a = 0.16;
      o.r = o.g = o.b = 0.9;
    },
    { soft: 1, blend: THREE.NormalBlending },
  );
  scene.add(clouds);
  // battle markers: a pulsing glow where a battle is named
  const marks = {
    shimbra: { at: [36.6, 46.8], p: LL(...PL.shimbra), col: "#ffd27a" },
    wofla: { at: [69.4, 76.4], p: LL(...PL.wofla), col: "#ff9a6a" },
    waynaDaga: { at: [73.4, 76.4], p: LL(...PL.waynaDaga), col: "#fff0c0" },
  };
  Object.values(marks).forEach((m) => {
    m.g = glow(m.col, 1.6, 1.0);
    m.g.position.copy(m.p).add(new THREE.Vector3(0, 0.3, 0));
    scene.add(m.g);
  });

  // the columns
  const plen = (p) =>
    p.slice(1).reduce((a, q, i) => a + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0);
  function along(p, d) {
    for (let i = 0; i + 1 < p.length; i++) {
      const l = Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]);
      if (d <= l || i + 2 === p.length) {
        const u = clamp(d / l);
        return [
          lerp(p[i][0], p[i + 1][0], u),
          lerp(p[i][1], p[i + 1][1], u),
          p[i + 1][0] - p[i][0],
        ];
      }
      d -= l;
    }
  }
  const marchers = [];
  COLS.forEach((c, ci) => {
    c.len = plen(c.path);
    c.kinds.forEach((kind, j) => {
      const f = makeFighter(kind);
      f.root.visible = false;
      scene.add(f.root);
      marchers.push({ f, c, j, side: (h2(ci, j, 3) - 0.5) * 0.3 });
    });
  });
  // Lebna Dengel, a fugitive on the cliffs of Debre Damo
  const lebna = makeFighter("cmdr");
  scene.add(lebna.root);

  // —— cameras ——
  const V = (lon, lat, h) => [wx(lon), h, wz(lat)];
  const cams = {
    map1: {
      p: track([
        [0, V(39.2, -3.0, 54)],
        [11.0, V(39.6, 0.4, 40)],
      ]),
      l: track([
        [0, V(39.2, 10.2, 0.6)],
        [11.0, V(39.8, 9.8, 0.6)],
      ]),
    },
    map2: {
      p: track([
        [36.0, V(39.7, 3.2, 27)],
        [46.8, V(39.3, 6.8, 26)],
      ]),
      l: track([
        [36.0, V(39.6, 10.2, 0.6)],
        [46.8, V(39.2, 13.2, 0.6)],
      ]),
    },
    map3: {
      p: track([
        [68.6, V(38.9, 6.0, 25)],
        [76.4, V(38.4, 6.6, 22)],
      ]),
      l: track([
        [68.6, V(38.9, 13.1, 0.6)],
        [76.4, V(38.3, 12.6, 0.6)],
      ]),
    },
    map4: {
      p: track([
        [106.7, V(39.4, -1.0, 48)],
        [115.3, V(39.2, 0.6, 43)],
      ]),
      l: track([
        [106.7, V(39.3, 9.8, 0.6)],
        [115.3, V(39.2, 9.2, 0.6)],
      ]),
    },
  };
  const look = new THREE.Vector3();
  function update(t, shot, cam, post, renderer) {
    const C = cams[shot.id],
      tc = shot.a + eio(seg(t, shot.a, shot.b)) * (shot.b - shot.a),
      id = shot.id;
    cam.position.set(...C.p(tc));
    look.set(...C.l(tc));
    cam.fov = 44;
    cam.updateProjectionMatrix();
    cam.lookAt(look);

    // region washes
    const m1 = id === "map1",
      m2 = id === "map2",
      m3 = id === "map3",
      m4 = id === "map4";
    const conq = m2
      ? ss(seg(t, 37.0, 41.6))
      : m3
        ? 0.55
        : m4
          ? 0.55 * (1 - ss(seg(t, 107.0, 108.8)))
          : 0;
    LY.empire.material.opacity = m1 ? ss(seg(t, 4.9, 5.8)) : 0.75 - conq * 0.45;
    LY.adal.material.opacity = m1 ? ss(seg(t, 7.6, 8.5)) : 0.75;
    LY.conquest.material.opacity = conq;
    LY.oromo.material.opacity = m4 ? ss(seg(t, 109.4, 110.6)) : 0;

    // fires
    fireK = fires.map((w) => (m2 ? eo(seg(t, w.at, w.at + 0.5)) : m3 && w.at < 39 ? 0.8 : 0));
    fires.forEach((w, i) => {
      const k = fireK[i];
      w.g.visible = k > 0.01;
      if (k <= 0.01) return;
      w.g.scale.setScalar(k);
      w.f.userData.update(t, cam, 1 + 0.1 * Math.sin(t * 3 + i));
      w.gl.material.opacity = 0.6 * k;
    });
    smoke.userData.update(t);
    clouds.userData.update(t);
    for (const [key, m] of Object.entries(marks)) {
      const k = t >= m.at[0] && t < m.at[1] ? ss(seg(t, m.at[0], m.at[0] + 0.5)) : 0;
      m.g.visible = k > 0.01;
      m.g.material.opacity = k * (0.55 + 0.3 * Math.sin(t * 4 + key.length));
    }

    // columns
    marchers.forEach(({ f, c, j, side }) => {
      const d = (t - c.t0 - j * 0.5) * c.sp;
      const on = id === c.shot && d > -0.05;
      f.root.visible = on;
      if (!on) return;
      const end = c.len - j * 0.16,
        dd = clamp(d, 0, end),
        [lon, lat, dir] = along(c.path, dd),
        p = LL(lon + side * (j ? 1 : 0), lat),
        moving = d < end;
      const pose = moving
        ? ["r0", "r1", "r2", "r3"][Math.floor(t * 11 + j * 1.7) % 4]
        : f.has("guard2") && Math.floor(t * 1.5 + j) % 2
          ? "guard2"
          : "guard";
      f.set(pose, p.x, p.z, 0, dir < 0, cam);
      f.root.position.y = p.y;
    });
    {
      const k = m2 ? eo(seg(t, 43.6, 44.2)) : 0;
      lebna.root.visible = k > 0.01;
      if (k > 0.01) {
        const p = LL(...PL.debreDamo);
        lebna.set(Math.floor(t * 1.3) % 2 ? "stand2" : "stand", p.x, p.z, 0, false, cam);
        lebna.root.position.y = p.y + (1 - k) * 1.2;
      }
    }

    // grade
    const Vg = post.vig.uniforms;
    Vg.sat.value = m4 ? 1.06 : 1.0;
    Vg.amt.value = 0.7;
    Vg.warm.value = m2 ? 0.32 : 0.25;
    renderer.toneMappingExposure = 1.0;
    post.bloom.strength = m2 ? 0.45 : 0.35;
    post.dof.focus = cam.position.distanceTo(look);
    post.dof.aper = 40;
    post.dof.maxCoc = 14;

    // labels for the overlay
    const L = [];
    const lab = (text, ll, k, style = "region", dy = 0.6) =>
      k > 0.01 && L.push({ text, pos: LL(...ll).add(new THREE.Vector3(0, dy, 0)), k, style });
    const at = (a) => ss(seg(t, a, a + 0.8));
    if (m1) {
      lab("CHRISTIAN EMPIRE", [38.5, 10.9], at(5.0));
      lab("ADAL", [42.6, 10.4], at(7.9));
      lab("Harar", [42.1, 9.0], at(8.5), "small");
      lab("Zeila", [43.3, 11.6], at(8.8), "small");
      lab("Lake Tana", [37.3, 12.7], at(1.4), "small");
      lab("Red Sea", [40.9, 15.6], at(1.4), "small");
    }
    if (m2) {
      lab("ADAL", [42.6, 10.4], 1);
      lab("Shimbra Kure, 1529", [39.0, 8.4], at(36.6), "small");
      lab("Debre Damo", [39.29, 14.0], at(43.7), "small");
      lab("Lebna Dengel, d. 1540", [39.29, 14.0], at(44.6), "small", 1.6);
    }
    if (m3) {
      lab("Massawa", [39.45, 15.3], at(68.8), "small");
      lab("Wofla, 1542", [39.55, 12.3], at(69.4), "small");
      lab("Lake Tana", [37.3, 12.6], at(70.6), "small");
      lab("WAYNA DAGA", [37.8, 11.4], at(73.5));
    }
    if (m4) {
      lab("CHRISTIAN EMPIRE", [38.5, 10.9], 1);
      lab("ADAL", [42.6, 10.4], 1);
      lab("OROMO", [39.2, 5.4], at(110.2), "oromo");
    }
    return { labels: L, hits: [] };
  }
  return { scene, update, hero: () => look, tilt: () => ({ w: 0.2 }) };
}
