// The map table: the Horn of Africa as a pixel relief model (stylized, not a survey), lit like a diorama. Region
// washes drape over the terrain; tiny warriors march north on it; tukuls rise where the Oromo settle.
import * as THREE from "three";
import { PX, ramp, h2, fbm, texOf, glow } from "./px.js";
import { particles } from "./fx.js";
import { tukul, smokeFn } from "./props.js";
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
const SETTLED = [
  [35.0, 8.0],
  [35.4, 9.8],
  [36.8, 10.3],
  [38.5, 10.1],
  [39.3, 10.6],
  [39.6, 11.9],
  [40.2, 11.8],
  [40.3, 10.1],
  [41.0, 9.7],
  [42.5, 9.5],
  [42.9, 8.4],
  [41.8, 7.2],
  [41.1, 5.4],
  [40.1, 4.1],
  [38.6, 3.7],
  [37.5, 4.6],
  [36.6, 6.1],
  [35.3, 6.8],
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
  // the table's wooden rim beneath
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
    adal: layer(ADAL, [176, 196, 120], { dir: -1 }),
    oromo: layer(OROMO, [214, 96, 60]),
    settled: layer(SETTLED, [214, 96, 60], { gap: 4 }),
  };

  // light: late warm sun from the north-west, a cool fill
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

  // smoke over the war-worn north-east, and a few fires
  const warFires = [
    [40.2, 10.6],
    [40.7, 9.9],
    [39.8, 11.6],
  ].map(([lon, lat], i) => {
    const p = LL(lon, lat),
      f = fire(0.9, { seed: i * 3, i: 2.6 }),
      g = new THREE.Group();
    g.position.copy(p);
    g.add(f);
    const gl = glow("#ff7a30", 2.2, 0.9);
    gl.position.y = 0.4;
    g.add(gl);
    scene.add(g);
    return { g, f, gl, p };
  });
  const warSmoke = particles(
    60,
    (i, t, o) => {
      const w = warFires[i % 3].p;
      smokeFn(w.x, w.y + 0.6, w.z, {
        rise: 5,
        drift: 0.6,
        w: 0.8,
        s0: 0.6,
        s1: 3.0,
        a: 0.32,
        c: 0.16,
      })(i, t, o);
    },
    { soft: 1, blend: THREE.NormalBlending },
  );
  scene.add(warSmoke);
  // drifting cloud puffs high over the table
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

  // the marchers: three columns heading north, north-west, north-east
  const COLS = [
    {
      path: [
        [39.4, 5.2],
        [39.0, 7.4],
        [38.9, 9.1],
        [39.5, 10.9],
      ],
      n: 6,
      t0: 10.2,
      sp: 0.36,
    },
    {
      path: [
        [38.7, 5.0],
        [37.6, 6.9],
        [36.5, 8.3],
        [35.8, 9.3],
      ],
      n: 5,
      t0: 11.0,
      sp: 0.34,
    },
    {
      path: [
        [39.9, 5.5],
        [40.9, 7.1],
        [41.9, 8.6],
      ],
      n: 5,
      t0: 11.6,
      sp: 0.3,
    },
  ];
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
  const SC = 1.0;
  const marchers = [];
  COLS.forEach((c, ci) => {
    c.len = plen(c.path);
    for (let j = 0; j < c.n; j++) {
      const f = makeFighter(j === 0 && ci === 0 ? "duula" : "oromo");
      f.root.scale.setScalar(SC);
      f.root.visible = false;
      scene.add(f.root);
      marchers.push({ f, c, j, side: (h2(ci, j, 3) - 0.5) * 0.35 });
    }
  });
  // settlements that rise in map3, and the Oromo who stand at them
  const SETTLE = [
    { lon: 35.9, lat: 9.0, name: "WELLEGA", at: 63.4 },
    { lon: 38.9, lat: 9.35, name: "SHEWA", at: 64.2 },
    { lon: 39.75, lat: 11.3, name: "WOLLO", at: 65.0 },
    { lon: 36.9, lat: 7.7, name: "GIBE", at: 65.8 },
    { lon: 39.6, lat: 7.6, name: "ARSI", at: 66.6 },
    { lon: 41.9, lat: 8.95, name: "HARARGHE", at: 67.4 },
    { lon: 39.7, lat: 6.3, name: "BALE", at: 68.2 },
  ];
  SETTLE.forEach((s, i) => {
    s.p = LL(s.lon, s.lat);
    s.huts = [0, 1, 2].map((k) => {
      const tk = tukul(0.42 + 0.06 * k, { mud2: k % 2 === 1, door: false, dark: k === 1 });
      const a = i * 2 + k * 2.1;
      tk.position.copy(LL(s.lon + Math.cos(a) * 0.22, s.lat + Math.sin(a) * 0.18));
      scene.add(tk);
      return tk;
    });
    s.man = makeFighter(i % 3 === 0 ? "elder" : "oromo");
    s.man.root.scale.setScalar(SC);
    scene.add(s.man.root);
  });

  // —— cameras ——
  const V = (lon, lat, h) => [wx(lon), h, wz(lat)];
  const cams = {
    map1: {
      p: track([
        [0, V(39.2, -3.0, 54)],
        [9.6, V(39.5, 0.2, 40)],
      ]),
      l: track([
        [0, V(39.2, 10.2, 0.6)],
        [9.6, V(39.6, 9.4, 0.6)],
      ]),
      fov: 44,
    },
    map2: {
      p: track([
        [9.6, V(39.3, -0.6, 24)],
        [19.6, V(38.9, 1.8, 25)],
      ]),
      l: track([
        [9.6, V(39.2, 6.8, 0.6)],
        [19.6, V(38.8, 8.8, 0.6)],
      ]),
      fov: 44,
    },
    map3: {
      p: track([
        [62, V(38.9, -3.2, 52)],
        [71, V(38.9, -0.6, 42)],
      ]),
      l: track([
        [62, V(38.9, 8.6, 0.6)],
        [71, V(38.9, 8.8, 0.6)],
      ]),
      fov: 44,
    },
  };
  const look = new THREE.Vector3();
  function update(t, shot, cam, post, renderer) {
    const C = cams[shot.id],
      tc = shot.a + eio(seg(t, shot.a, shot.b)) * (shot.b - shot.a);
    cam.position.set(...C.p(tc));
    look.set(...C.l(tc));
    cam.fov = C.fov;
    cam.updateProjectionMatrix();
    cam.lookAt(look);

    // region washes
    const m1 = shot.id === "map1",
      m2 = shot.id === "map2",
      m3 = shot.id === "map3";
    LY.empire.material.opacity = m1 ? ss(seg(t, 2.0, 3.2)) : m2 ? 0.7 : 0;
    LY.adal.material.opacity = m1 ? ss(seg(t, 5.6, 6.8)) : m2 ? 0.7 : 0;
    LY.oromo.material.opacity = m1 ? ss(seg(t, 7.4, 8.4)) : m2 ? 1 : 0;
    LY.settled.material.opacity = m3 ? 0.3 + 0.7 * ss(seg(t, 62.6, 66)) : 0;
    if (m3) LY.empire.material.opacity = 0.5;

    // fires and smoke burn in map1 and map2
    const fk = m3 ? 0 : 1;
    warFires.forEach((w, i) => {
      w.g.visible = fk > 0;
      w.f.userData.update(t, cam, 1 + 0.1 * Math.sin(t * 3 + i));
      w.gl.material.opacity = 0.6;
    });
    warSmoke.visible = fk > 0;
    warSmoke.userData.update(t);
    clouds.userData.update(t);

    // marchers
    marchers.forEach(({ f, c, j, side }) => {
      const d = (t - c.t0 - j * 0.55) * c.sp;
      const on = m2 && d > -0.05;
      f.root.visible = on;
      if (!on) return;
      const dd = clamp(d, 0, c.len - j * 0.25),
        [lon, lat, dir] = along(c.path, dd),
        p = LL(lon + side, lat - j * 0.0),
        moving = d < c.len - j * 0.25;
      const pose = moving
        ? ["r0", "r1", "r2", "r3"][Math.floor(t * 11 + j * 1.7) % 4]
        : Math.floor(t * 1.5 + j) % 2
          ? "guard2"
          : "guard";
      f.set(pose, p.x, p.z, 0, dir < 0, cam);
      f.root.position.y = p.y;
    });
    // settlements
    SETTLE.forEach((s, i) => {
      const k = m3 ? eo(seg(t, s.at, s.at + 0.5)) : 0;
      s.huts.forEach((h, j) => {
        const kk = m3 ? clamp(eo(seg(t, s.at + j * 0.12, s.at + j * 0.12 + 0.45)) * 1.08) : 0;
        h.visible = kk > 0.01;
        h.scale.setScalar(Math.max(0.001, kk));
      });
      s.man.root.visible = k > 0.01;
      if (k > 0.01) {
        s.man.set(
          i % 3 === 0 ? "stand" : Math.floor(t * 1.3 + i) % 2 ? "guard2" : "guard",
          s.p.x + 0.5,
          s.p.z + 0.5,
          0,
          false,
          cam,
        );
        s.man.root.position.y = s.p.y + (1 - k) * 1.5;
        s.man.root.scale.setScalar(SC * k);
      }
    });

    // grade
    const Vg = post.vig.uniforms;
    Vg.sat.value = m3 ? 1.08 : 1.0;
    Vg.amt.value = 0.7;
    Vg.warm.value = 0.25;
    renderer.toneMappingExposure = 1.0;
    post.bloom.strength = 0.35;
    post.dof.focus = cam.position.distanceTo(look);
    post.dof.aper = 40;
    post.dof.maxCoc = 14;

    // labels for the overlay
    const L = [];
    const lab = (text, lon, lat, k, style = "region") =>
      k > 0.01 && L.push({ text, pos: LL(lon, lat).add(new THREE.Vector3(0, 0.6, 0)), k, style });
    if (m1 || m2) {
      lab("CHRISTIAN EMPIRE", 38.5, 10.9, m1 ? ss(seg(t, 2.4, 3.2)) : 1);
      lab("ADAL", 42.4, 10.4, m1 ? ss(seg(t, 6.0, 6.8)) : 1);
      lab("OROMO", 39.2, 5.4, m1 ? ss(seg(t, 7.6, 8.4)) : 1, "oromo");
      lab("Lake Tana", 37.3, 12.7, m1 ? ss(seg(t, 1.4, 2.2)) : 1, "small");
      lab("Red Sea", 40.9, 15.6, m1 ? ss(seg(t, 1.4, 2.2)) : 1, "small");
      lab("Harar", 42.1, 9.3, m1 ? ss(seg(t, 6.4, 7.2)) : 1, "small");
    }
    if (m3) {
      lab("CHRISTIAN EMPIRE", 38.0, 13.2, 0.8);
      SETTLE.forEach((s) =>
        lab(s.name, s.lon, s.lat - 0.42, ss(seg(t, s.at + 0.2, s.at + 0.7)), "oromo"),
      );
    }
    return { labels: L, hits: [] };
  }
  return { scene, update, hero: () => look, tilt: () => ({ w: 0.2 }) };
}
