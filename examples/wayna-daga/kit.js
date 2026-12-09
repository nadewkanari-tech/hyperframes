// Scene-building pieces: world-space UVs, pixel materials, houses, crates, barrels, flames, windows, lamp posts, distant hill silhouettes
import * as THREE from "three";
import { PX, PPM, ramp, hex, h2, fbm, texOf, woodPlanks, plaster, shingles } from "./px.js";

// Planar-projected UVs by normal (metres / tile): keeps pixel density the same on any geometry
export function worldUV(geo, tile, o = {}) {
  geo = geo.index ? geo.toNonIndexed() : geo;
  geo.computeVertexNormals();
  const p = geo.attributes.position,
    n = geo.attributes.normal,
    uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      ax = Math.abs(n.getX(i)),
      ay = Math.abs(n.getY(i)),
      az = Math.abs(n.getZ(i));
    let u, v;
    if (ay >= ax && ay >= az) {
      u = o.swap ? z : x;
      v = o.swap ? x : z;
    } else if (ax >= az) {
      u = z * Math.sign(n.getX(i) || 1);
      v = y;
    } else {
      u = x * Math.sign(n.getZ(i) || 1);
      v = y;
    }
    uv[i * 2] = (u + (o.ou ?? 0)) / tile;
    uv[i * 2 + 1] = (v + (o.ov ?? 0)) / tile;
  }
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return geo;
}
export function mat(canvas, o = {}) {
  const t = texOf(canvas, { repeat: [1, 1], mip: o.mip });
  const m = new THREE.MeshStandardMaterial({
    map: t,
    roughness: o.rough ?? 0.92,
    metalness: 0,
    color: o.color ?? "#ffffff",
  });
  if (o.em) {
    m.emissiveMap = texOf(o.em, { repeat: [1, 1] });
    m.emissive = new THREE.Color(o.emCol ?? "#ffffff");
    m.emissiveIntensity = o.emI ?? 1;
  }
  m.userData.tile = canvas.width / PPM;
  return m;
}
// Mesh with world UVs
export function mesh(geo, m, o = {}) {
  const g = worldUV(geo, m.userData.tile ?? 4, o);
  const me = new THREE.Mesh(g, m);
  me.castShadow = o.cast ?? true;
  me.receiveShadow = o.recv ?? true;
  return me;
}
export const box = (w, h, d, m, o) => {
  const g = new THREE.BoxGeometry(w, h, d);
  g.translate(0, h / 2, 0);
  return mesh(g, m, o);
};

// —— Common materials (cached) ——
const M = {};
export function mats() {
  if (M.ok) return M;
  M.plank = mat(woodPlanks(96, 96, { pw: 6, len: 48, seed: 2 }));
  M.plankDark = mat(
    woodPlanks(96, 96, {
      pw: 5,
      len: 32,
      seed: 4,
      cols: ["#1a100c", "#2e1d14", "#452a1b", "#5c3a24", "#74492b"],
    }),
  );
  M.beam = mat(
    woodPlanks(48, 48, {
      pw: 48,
      len: 96,
      seed: 6,
      nails: false,
      cols: ["#1a0f0b", "#2a1a12", "#3e2618", "#533420"],
    }),
  );
  M.wall = mat(
    plaster(96, 96, {
      seed: 3,
      beams: [
        { t: "h", y: 0 },
        { t: "v", x: 0 },
        { t: "v", x: 48 },
        { t: "d", x: 3, y: 3, k: 1, h: 45 },
        { t: "d", x: 93, y: 3, k: -1, h: 45 },
      ],
    }),
  );
  M.wall2 = mat(
    plaster(96, 96, {
      seed: 8,
      wall: ["#5d6068", "#767a82", "#90949a", "#a9acb0"],
      beams: [
        { t: "h", y: 0 },
        { t: "h", y: 48 },
        { t: "v", x: 0 },
        { t: "v", x: 32 },
        { t: "v", x: 64 },
      ],
    }),
  );
  M.wall3 = mat(
    plaster(96, 96, {
      seed: 12,
      wall: ["#6c5646", "#8a6f58", "#a4886c", "#bda283"],
      beams: [
        { t: "h", y: 0 },
        { t: "v", x: 0 },
        { t: "v", x: 48 },
      ],
    }),
  );
  M.roof = mat(shingles(96, 96, { seed: 1 }));
  M.roof2 = mat(
    shingles(96, 96, { seed: 5, cols: ["#12161c", "#1f2a33", "#2d3b47", "#3e4f5c", "#546676"] }),
  );
  M.roof3 = mat(
    shingles(96, 96, { seed: 9, cols: ["#1a140e", "#2e2418", "#4a3b25", "#645034", "#7d6746"] }),
  );
  M.ok = true;
  return M;
}

// —— Windows: pixel panes, adjustable warm light (emissive) ——
let _win = null;
export function windowMat() {
  if (_win) return _win;
  const P = new PX(12, 16),
    E = new PX(12, 16),
    F = ramp(["#1a0f0b", "#33200f", "#4d3219"]),
    G = ramp(["#8a3e14", "#e0822c", "#ffc05a", "#ffe6a4"]);
  P.fill((x, y) => {
    const fr = x === 0 || x === 11 || y === 0 || y === 15 || x === 5 || x === 6 || y === 7;
    if (fr) return F(y === 0 || x === 0 ? 0.9 : 0.4, x, y);
    const v = 0.55 + (1 - y / 16) * 0.2 + (h2(x, y, 3) - 0.5) * 0.25 - (x > 6 && y > 8 ? 0.3 : 0);
    const c = G(v, x, y);
    E.set(x, y, c);
    return c;
  });
  // Sill
  const t = texOf(P.done()),
    e = texOf(E.done());
  _win = new THREE.MeshStandardMaterial({
    map: t,
    emissiveMap: e,
    emissive: new THREE.Color("#ffffff"),
    emissiveIntensity: 2.2,
    roughness: 0.6,
  });
  return _win;
}
export function windowQuad(w = 0.8, h = 1.05) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), windowMat());
  return m;
}

// —— House: walls + gabled roof + windows + door + chimney ——
export function house(o) {
  const MM = mats(),
    g = new THREE.Group(),
    { w, d, h } = o,
    rh = o.rh ?? w * 0.45,
    wm = MM[o.wall ?? "wall"],
    rm = MM[o.roof ?? "roof"];
  const body = box(w, h, d, wm);
  g.add(body);
  // Gable triangles (the two ends along x)
  const tri = new THREE.Shape([
    new THREE.Vector2(-d / 2, 0),
    new THREE.Vector2(d / 2, 0),
    new THREE.Vector2(0, rh),
  ]);
  for (const s of [-1, 1]) {
    const tg = new THREE.ShapeGeometry(tri);
    tg.rotateY((Math.PI / 2) * s);
    tg.translate((s * w) / 2, h, 0);
    const m = mesh(tg, wm);
    g.add(m);
  }
  // Two roof slopes (slight eave overhang)
  const ov = 0.35,
    sl = Math.hypot(d / 2 + ov, rh + (ov * rh) / (d / 2));
  for (const s of [-1, 1]) {
    const pg = new THREE.BoxGeometry(w + ov * 2, 0.14, sl);
    pg.translate(0, 0, (s * sl) / 2);
    const m = mesh(pg, rm);
    m.rotation.x = s * Math.atan2(rh, d / 2);
    m.position.set(0, h + rh + 0.06, 0);
    g.add(m);
  }
  // Ridge
  const ridge = box(w + ov * 2 + 0.1, 0.16, 0.22, MM.beam);
  ridge.position.set(0, h + rh, 0);
  g.add(ridge);
  // Chimney
  if (o.chimney !== false) {
    const c = box(0.6, rh + 1.2, 0.6, MM.wall2);
    c.position.set(w * 0.25, h, -d * 0.15);
    g.add(c);
  }
  // Windows: front (+z) and side
  const wins = [];
  (
    o.windows ?? [
      [-w * 0.25, h * 0.55],
      [w * 0.25, h * 0.55],
    ]
  ).forEach(([x, y]) => {
    const q = windowQuad();
    q.position.set(x, y, d / 2 + 0.02);
    g.add(q);
    wins.push(q);
    const sill = box(0.95, 0.08, 0.18, MM.beam, { cast: false });
    sill.position.set(x, y - 0.6, d / 2 + 0.06);
    g.add(sill);
  });
  if (o.upper)
    o.upper.forEach(([x, y]) => {
      const q = windowQuad(0.7, 0.9);
      q.position.set(x, y, d / 2 + 0.02);
      g.add(q);
      wins.push(q);
    });
  if (o.side)
    o.side.forEach(([z, y, s]) => {
      const q = windowQuad(0.7, 0.95);
      q.rotation.y = (Math.PI / 2) * s;
      q.position.set(s * (w / 2 + 0.02), y, z);
      g.add(q);
      wins.push(q);
    });
  // Door
  if (o.door) {
    const dm = box(1.0, 1.9, 0.12, MM.plankDark);
    dm.position.set(o.door, 0, d / 2 + 0.02);
    g.add(dm);
  }
  g.position.set(o.x, o.y ?? 0, o.z);
  g.rotation.y = o.ry ?? 0;
  g.userData.windows = wins;
  return g;
}

export function crate(s = 0.8) {
  const P = new PX(20, 20),
    R = ramp(["#2a180e", "#4a2e18", "#6e4826", "#8c6034"]);
  P.fill((x, y) => {
    const edge = x < 2 || y < 2 || x > 17 || y > 17,
      diag = Math.abs(x - y) < 1.5;
    let v = edge || diag ? 0.75 : 0.45 + (h2(x >> 2, y, 5) - 0.5) * 0.3;
    if (y % 5 === 0 && !edge) v -= 0.2;
    return R(v, x, y);
  });
  const m = new THREE.MeshStandardMaterial({ map: texOf(P.done()), roughness: 0.95 });
  const b = new THREE.Mesh(new THREE.BoxGeometry(s, s, s).translate(0, s / 2, 0), m);
  b.castShadow = b.receiveShadow = true;
  return b;
}
export function barrel(r = 0.35, h = 0.9) {
  const P = new PX(24, 24),
    R = ramp(["#24140c", "#43281a", "#654028", "#7f5634"]);
  P.fill((x, y) => {
    const hoop = y === 3 || y === 4 || y === 19 || y === 20;
    if (hoop) return ramp(["#1a1a20", "#3a3a44", "#5a5a66"])(y % 2 ? 0.3 : 0.8, x, y);
    let v = 0.5 + (x % 4 === 0 ? -0.25 : 0) + (h2(x >> 2, 0, 3) - 0.5) * 0.3;
    return R(v, x, y);
  });
  const g = new THREE.CylinderGeometry(r * 0.92, r * 0.92, h, 12, 3);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) / h,
      k = 1 + 0.09 * (1 - 4 * y * y);
    pos.setX(i, pos.getX(i) * k);
    pos.setZ(i, pos.getZ(i) * k);
  }
  g.translate(0, h / 2, 0);
  g.computeVertexNormals();
  const m = new THREE.Mesh(
    g,
    new THREE.MeshStandardMaterial({ map: texOf(P.done()), roughness: 0.9 }),
  );
  m.castShadow = m.receiveShadow = true;
  return m;
}

// —— Pixel flame: 4-frame atlas, billboard, emissive ——
let _fire = null;
function fireAtlas() {
  if (_fire) return _fire;
  const FWp = 16,
    FHp = 22,
    n = 6,
    P = new PX(FWp * n, FHp),
    G = ramp(["#b3260e", "#f0561a", "#ff9a2a", "#ffd35a", "#fff6c8"], 0.3);
  for (let f = 0; f < n; f++)
    for (let y = 0; y < FHp; y++)
      for (let x = 0; x < FWp; x++) {
        const u = (x + 0.5 - FWp / 2) / (FWp / 2),
          v = 1 - (y + 0.5) / FHp; // v: 0 bottom → 1 top
        const wob =
          Math.sin(v * 7 + f * 1.05) * 0.12 * v +
          (fbm(x * 0.3, y * 0.25 - f * 1.4, 7) - 0.5) * 0.5 * v;
        const wid = Math.pow(1 - v, 0.7) * (1 - v * 0.15),
          d = Math.abs(u - wob) / Math.max(0.05, wid);
        const heat = 1 - d - v * 0.55 + (fbm(x * 0.5 + f, y * 0.4 - f * 2, 3) - 0.5) * 0.5;
        if (heat > 0.05) P.set(f * FWp + x, y, G(Math.min(0.99, heat * 1.25), x, y));
      }
  const t = texOf(P.done());
  t.repeat.set(1 / n, 1);
  _fire = { t, n };
  return _fire;
}
export function fire(size = 0.8, o = {}) {
  const A = fireAtlas(),
    t = A.t.clone();
  t.needsUpdate = true;
  t.repeat.set(1 / A.n, 1);
  const m = new THREE.MeshBasicMaterial({
    map: t,
    transparent: true,
    alphaTest: 0.3,
    depthWrite: false,
    color: new THREE.Color(1, 1, 1).multiplyScalar(o.i ?? 3.2),
    fog: false,
  });
  const geo = new THREE.PlaneGeometry(size * 0.73, size);
  geo.translate(0, size / 2, 0);
  const me = new THREE.Mesh(geo, m);
  me.renderOrder = 3;
  me.userData.update = (tt, cam, k = 1) => {
    t.offset.x = (Math.floor(tt * 10 + (o.seed ?? 0)) % A.n) / A.n;
    if (cam)
      me.rotation.y = Math.atan2(
        cam.position.x - me.parent.position.x - me.position.x,
        cam.position.z - me.parent.position.z - me.position.z,
      );
    me.scale.setScalar(Math.max(0.001, k));
  };
  return me;
}

// —— Distant hill silhouette (pixel ridgeline billboard) ——
export function ridge(wM, hM, col, seed, o = {}) {
  const W = Math.round(wM * (o.ppm ?? 3)),
    H = Math.round(hM * (o.ppm ?? 3)),
    P = new PX(W, H),
    c = hex(col);
  for (let x = 0; x < W; x++) {
    const top = H * (1 - (0.35 + 0.6 * fbm(x * (o.f ?? 0.012), 0, seed, 4)));
    for (let y = Math.floor(top); y < H; y++)
      P.set(x, y, y - top < 2 ? [c[0] + 14, c[1] + 16, c[2] + 20] : c);
  }
  const m = new THREE.MeshBasicMaterial({
    map: texOf(P.done()),
    transparent: true,
    alphaTest: 0.5,
    fog: true,
  });
  const me = new THREE.Mesh(new THREE.PlaneGeometry(wM, hM).translate(0, hM / 2, 0), m);
  return me;
}
