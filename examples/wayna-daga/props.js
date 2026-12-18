// Ethiopian highland pieces: tukuls (round mud-walled houses with conical thatch), palisades, the royal canopy and throne,
// braziers, candles, a stone basin, smoke. All share the pixel-texture pipeline of px.js/kit.js.
import * as THREE from "three";
import { PX, ramp, h2, fbm, texOf, plaster, woodPlanks, rock, glow } from "./px.js";
import { mat, mesh, box, mats, fire } from "./kit.js";

const M = {};
export function pmats() {
  if (M.ok) return M;
  const thatch = (seed, cols) => {
    const P = new PX(96, 96),
      R = ramp(cols);
    P.fill((x, y) => {
      const row = Math.floor(y / 6),
        yy = y % 6,
        st = fbm(x * 0.9, y * 0.08 + row, seed);
      let v = 0.3 + st * 0.6 + (yy / 6) * 0.2;
      if (yy === 5) v -= 0.3;
      if (h2(x, y, seed) > 0.94) v += 0.25;
      return R(v, x, y);
    });
    return P.done();
  };
  M.thatch = mat(thatch(3, ["#1e150a", "#3c2a12", "#64461e", "#8c6a32", "#b4904a"]));
  M.thatchDk = mat(thatch(7, ["#17110a", "#2e2112", "#4a361c", "#6a5028", "#8a6c3a"]));
  M.mud = mat(
    plaster(96, 96, {
      seed: 5,
      wall: ["#3e2a1a", "#5a3e26", "#7a5636", "#94704a"],
      beams: [{ t: "h", y: 90 }],
      beam: ["#24160e", "#33200f", "#45301c"],
    }),
  );
  M.mud2 = mat(
    plaster(96, 96, { seed: 9, wall: ["#4a3422", "#6a4a30", "#8a6642", "#a8845a"], beams: [] }),
  );
  M.stake = mat(
    woodPlanks(48, 96, {
      pw: 6,
      len: 96,
      seed: 11,
      nails: false,
      cols: ["#140c08", "#24160e", "#3a2416", "#52351f", "#6a4628"],
    }),
  );
  M.stone = mat(
    rock(96, 96, { seed: 4, cols: ["#1a1714", "#2e2822", "#463d33", "#5e5244", "#786a58"] }),
  );
  M.red = new THREE.MeshStandardMaterial({
    color: "#7a1414",
    roughness: 0.85,
    side: THREE.DoubleSide,
  });
  M.gold = new THREE.MeshStandardMaterial({
    color: "#c99a2e",
    roughness: 0.4,
    metalness: 0.6,
    emissive: "#3a2400",
    emissiveIntensity: 0.4,
  });
  M.cloth = (() => {
    const P = new PX(48, 48),
      Rr = ramp(["#3a0a0c", "#6a1416", "#981f1c", "#c2352a"]),
      G = ramp(["#5a3a08", "#a07818", "#e2b84a"]);
    P.fill((x, y) => {
      const b = y % 24;
      if (b < 3) return G(0.5 + (x % 4 === 0 ? 0.4 : 0), x, y);
      if (b === 4 && x % 6 < 3) return G(0.7, x, y);
      return Rr(0.45 + (fbm(x * 0.2, y * 0.2, 2) - 0.5) * 0.4, x, y);
    });
    const m = mat(P.done(), { rough: 0.9 });
    m.side = THREE.DoubleSide;
    return m;
  })();
  M.ok = true;
  return M;
}

// —— Tukul: r = wall radius ——
export function tukul(r = 2.2, o = {}) {
  const PM = pmats(),
    g = new THREE.Group(),
    wh = o.wh ?? r * 0.85,
    rr = r * 1.32,
    rh = o.rh ?? r * 1.25;
  g.add(
    mesh(
      new THREE.CylinderGeometry(r, r * 1.03, wh, 14, 1).translate(0, wh / 2, 0),
      o.mud2 ? PM.mud2 : PM.mud,
    ),
  );
  const cone = mesh(
    new THREE.ConeGeometry(rr, rh, 14, 3).translate(0, wh + rh / 2 - 0.05, 0),
    o.dark ? PM.thatchDk : PM.thatch,
  );
  g.add(cone);
  const fin = mesh(
    new THREE.CylinderGeometry(0.04, 0.07, 0.7, 5).translate(0, wh + rh + 0.25, 0),
    mats().beam,
  );
  g.add(fin);
  if (o.cross) {
    const c = box(0.06, 0.5, 0.06, PM.gold);
    c.position.y = wh + rh + 0.55;
    g.add(c);
    const c2 = box(0.34, 0.06, 0.06, PM.gold);
    c2.position.y = wh + rh + 0.78;
    g.add(c2);
  }
  if (o.door !== false) {
    const d = new THREE.Mesh(
      new THREE.PlaneGeometry(0.9, 1.45),
      new THREE.MeshStandardMaterial({
        color: "#0b0705",
        roughness: 1,
        emissive: o.lit ? "#6a2408" : "#000",
        emissiveIntensity: o.lit ? 0.35 : 0,
      }),
    );
    d.position.set(0, 0.73, r * 1.035 + 0.01);
    g.add(d);
    g.userData.door = d;
  }
  g.userData.top = wh + rh;
  g.userData.r = r;
  return g;
}

// —— Palisade ring of stakes (arc from a0 to a1) ——
export function palisade(R, h = 2.4, a0 = 0, a1 = Math.PI * 2, gap = 0.32, seed = 1) {
  const PM = pmats(),
    g = new THREE.Group(),
    n = Math.round((R * (a1 - a0)) / gap);
  const geo = new THREE.BoxGeometry(1, 1, 1);
  for (let i = 0; i < n; i++) {
    const a = a0 + ((a1 - a0) * i) / n,
      hh = h * (0.88 + h2(i, 3, seed) * 0.2),
      w = 0.26;
    const s = mesh(
      new THREE.CylinderGeometry(w * 0.45, w * 0.5, hh, 5).translate(0, hh / 2, 0),
      PM.stake,
    );
    s.position.set(Math.cos(a) * R, 0, Math.sin(a) * R);
    g.add(s);
    const tip = mesh(
      new THREE.ConeGeometry(w * 0.45, 0.35, 5).translate(0, hh + 0.17, 0),
      PM.stake,
    );
    tip.position.copy(s.position);
    g.add(tip);
  }
  geo.dispose();
  return g;
}

// —— Brazier (iron bowl on three legs) with a pixel fire, a light and a halo ——
export function brazier(o = {}) {
  const g = new THREE.Group(),
    s = o.s ?? 1;
  const bowl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.34 * s, 0.2 * s, 0.26 * s, 10, 1, true),
    new THREE.MeshStandardMaterial({
      color: "#2a2a30",
      roughness: 0.6,
      metalness: 0.5,
      side: THREE.DoubleSide,
    }),
  );
  bowl.position.y = 0.78 * s;
  g.add(bowl);
  for (let i = 0; i < 3; i++) {
    const l = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025 * s, 0.025 * s, 0.8 * s, 5),
      bowl.material,
    );
    const a = (i / 3) * Math.PI * 2;
    l.position.set(Math.cos(a) * 0.17 * s, 0.4 * s, Math.sin(a) * 0.17 * s);
    l.rotation.set(Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25);
    g.add(l);
  }
  const coals = new THREE.Mesh(
    new THREE.CylinderGeometry(0.3 * s, 0.3 * s, 0.05, 10),
    new THREE.MeshBasicMaterial({ color: new THREE.Color("#ff5a1a").multiplyScalar(2.2) }),
  );
  coals.position.y = 0.88 * s;
  g.add(coals);
  const f = fire(0.75 * s, { seed: o.seed ?? 2 });
  f.position.y = 0.86 * s;
  g.add(f);
  const L = new THREE.PointLight("#ff8c3a", o.i ?? 14, o.range ?? 14, 2);
  L.position.set(0, 1.35 * s, 0.15);
  if (o.shadow) {
    L.castShadow = true;
    L.shadow.mapSize.set(1024, 1024);
    L.shadow.bias = -0.004;
    L.shadow.camera.near = 0.1;
  }
  g.add(L);
  const G = glow("#ff9a4a", 2.4 * s, 1.1);
  G.position.y = 1.15 * s;
  g.add(G);
  g.userData = { f, L, G, coals, i0: o.i ?? 14 };
  return g;
}

// —— Candle (thin wax stick + pixel flame + tiny light), off until lit ——
export function candle(h = 0.45) {
  const g = new THREE.Group();
  const w = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.04, h, 6).translate(0, h / 2, 0),
    new THREE.MeshStandardMaterial({
      color: "#e8dcb8",
      roughness: 0.7,
      emissive: "#ffb050",
      emissiveIntensity: 0,
    }),
  );
  g.add(w);
  const f = fire(0.2, { seed: (h * 100) | 0 });
  f.position.y = h;
  g.add(f);
  const G = glow("#ffc070", 0.7, 1.2);
  G.position.y = h + 0.1;
  g.add(G);
  g.userData = { f, G, w, h };
  return g;
}

// —— Royal dais: stepped platform, four posts, a red-and-gold canopy, the throne ——
export function dais() {
  const PM = pmats(),
    MM = mats(),
    g = new THREE.Group();
  const s1 = box(5.6, 0.3, 4.2, PM.stone);
  g.add(s1);
  const s2 = box(4.4, 0.3, 3.2, PM.stone);
  s2.position.y = 0.3;
  g.add(s2);
  for (const [x, z] of [
    [-2.4, -1.7],
    [2.4, -1.7],
    [-2.4, 1.7],
    [2.4, 1.7],
  ]) {
    const p = box(0.18, 3.9, 0.18, MM.beam);
    p.position.set(x, 0, z);
    g.add(p);
    const k = box(0.28, 0.2, 0.28, PM.gold);
    k.position.set(x, 3.9, z);
    g.add(k);
  }
  const roof = mesh(new THREE.BoxGeometry(5.3, 0.12, 3.9).translate(0, 4.05, 0), PM.cloth);
  g.add(roof);
  // scalloped valance
  for (const side of [-1, 1])
    for (let i = 0; i < 11; i++) {
      const v = mesh(
        new THREE.BoxGeometry(0.48, 0.42, 0.03).translate(-2.4 + i * 0.48, 3.78, side * 1.95),
        PM.cloth,
        { cast: false },
      );
      g.add(v);
    }
  // throne: carved wood with a high back and gold finials
  const th = new THREE.Group();
  const seat = box(1.1, 0.55, 0.9, MM.plankDark);
  th.add(seat);
  const back = box(1.1, 1.5, 0.14, MM.plankDark);
  back.position.set(0, 0.55, -0.42);
  th.add(back);
  for (const x of [-0.5, 0.5]) {
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), PM.gold);
    f.position.set(x, 2.13, -0.42);
    th.add(f);
    const a = box(0.12, 0.35, 0.8, MM.plankDark);
    a.position.set(x, 0.55, 0);
    th.add(a);
  }
  const disc = new THREE.Mesh(new THREE.CircleGeometry(0.24, 16), PM.gold);
  disc.position.set(0, 1.72, -0.34);
  th.add(disc);
  // leopard pelt thrown over the seat
  const pel = (() => {
    const P = new PX(32, 40),
      L = ramp(["#5a3812", "#946020", "#c9902e", "#e8bc5a"], 0.22);
    P.fill((x, y) => {
      const cx = Math.floor(x / 3),
        cy = Math.floor((y + (cx % 2) * 1.5) / 3),
        hh = ((cx * 73856093) ^ (cy * 19349663)) >>> 0;
      const sp = hh % 5 < 3 && (x - cx * 3 + y + hh) % 3 !== 0;
      return sp ? [34, 18, 10] : L(0.6 + (fbm(x * 0.2, y * 0.2, 4) - 0.5) * 0.5, x, y);
    });
    const m = mat(P.done());
    m.side = THREE.DoubleSide;
    return m;
  })();
  const pelt = mesh(new THREE.BoxGeometry(0.9, 0.03, 1.3).translate(0, 0.57, 0.15), pel);
  th.add(pelt);
  const drape = mesh(new THREE.BoxGeometry(0.9, 0.9, 0.03).translate(0, 0.55, -0.33), pel);
  th.add(drape);
  th.position.set(0, 0.6, -0.4);
  g.add(th);
  g.userData.throne = th;
  return g;
}

// —— Smoke puffs (alpha-blended particles), deterministic from t ——
export function smokeFn(cx, cy, cz, o = {}) {
  const rate = o.rate ?? 1,
    life = o.life ?? 3.5;
  return (i, t, p) => {
    const ph = ((t * rate) / life + h2(i, 7, 3)) % 1,
      k = ph;
    p.x =
      cx +
      (h2(i, 1, 3) - 0.5) * (o.w ?? 0.6) +
      Math.sin(t * 0.7 + i) * 0.3 * k +
      (o.drift ?? 0.5) * k * life;
    p.y = cy + k * (o.rise ?? 4);
    p.z = cz + (h2(i, 2, 3) - 0.5) * (o.w ?? 0.6);
    p.a = Math.sin(k * Math.PI) * (o.a ?? 0.35);
    p.s = (o.s0 ?? 0.3) + k * (o.s1 ?? 1.4);
    const c = o.c ?? 0.35;
    p.r = c;
    p.g = c * 0.95;
    p.b = c * 0.92;
  };
}

// —— Trees: acacia (kind 1, flat crown) and juniper (kind 0, dark spire) ——
export function treeTex(kind) {
  const w = kind ? 24 : 14,
    h = kind ? 18 : 28,
    P = new PX(w, h),
    L = ramp(
      kind
        ? ["#1e2a10", "#34461a", "#4e6224", "#6e7e30"]
        : ["#0e1a10", "#1a2c18", "#284020", "#365228"],
    ),
    Tr = ramp(["#1a120a", "#2e2014", "#44301c"]);
  if (kind) {
    P.line(12, 17, 12, 9, Tr(0.5, 0, 0));
    P.line(12, 11, 8, 7, Tr(0.4, 0, 0));
    P.line(12, 11, 16, 6, Tr(0.4, 0, 0));
    P.fill((x, y) => {
      const dx = (x - 12) / 11.5,
        dy = (y - 5) / 3.2;
      return dx * dx + dy * dy < 1 && fbm(x * 0.5, y * 0.7, 3) > 0.3
        ? L(0.75 - dy * 0.3 + (fbm(x * 0.7, y, 5) - 0.5) * 0.5, x, y)
        : null;
    });
  } else {
    P.line(7, 27, 7, 22, Tr(0.5, 0, 0));
    P.fill((x, y) => {
      const w2 = (y / 24) * 6.5;
      return Math.abs(x - 7) < w2 && y < 24 && fbm(x * 0.6, y * 0.4, 9) > 0.25
        ? L(0.75 - Math.abs(x - 7) / 8 - y * 0.01 + (h2(x, y, 3) - 0.5) * 0.4, x, y)
        : null;
    });
  }
  return { t: texOf(P.done()), w, h };
}
