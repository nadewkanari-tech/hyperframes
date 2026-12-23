// The battlefield: a dry highland plain in late gold light. The imperial camp (tents, banners, processional
// crosses) lies to the east, the Oromo gather on a ridge to the west; between them the charge, the melee and the
// duel of the two leaders. Hits carry the full fight kit: hit-stops, streak sparks, debris, dust, flashes, shake.
import * as THREE from "three";
import { PX, ramp, h2, fbm, texOf, ground, billboard, glow, mulberry } from "./px.js";
import { mat, mesh, ridge, fire } from "./kit.js";
import { sky, particles, flick } from "./fx.js";
import { treeTex, smokeFn, pmats } from "./props.js";
import {
  makeFighter,
  poseMeta,
  spriteToWorld,
  shieldTex,
  spearHeadTex,
  shotelTex,
} from "./fighters.js";
import {
  A,
  B,
  Z,
  HITS,
  DUST,
  DISARM,
  BREAK,
  tauOf,
  tOf,
  fxOf,
  HOLD,
  DUEL_T0,
  DUEL_T1,
  PAIRS,
  LOOP,
  LOOP_A,
  LOOP_B,
  GUNS,
  meleeEvents,
} from "./story.js";
import { clamp, seg, ss, eo, ei, eio, lerp, track } from "/core/lib.js";

const fail = (m) => {
  throw new Error("no pose " + m);
};
const EASE = { l: (u) => u, o: eo, i: ei, io: eio };
const BREATH = {
  breath: ["guard", "guard2"],
  broken: ["brokenGuard", "brokenGuard2"],
  empty: ["emptyGuard", "emptyGuard2"],
};
// duel state at action time τ
function stateAt(keys, tau, who) {
  let i = 0;
  while (i + 1 < keys.length && keys[i + 1][0] <= tau) i++;
  const k = keys[i],
    n = keys[i + 1];
  let x = k[2],
    air = k[4] ?? 0;
  if (n) {
    const u = clamp((tau - k[0]) / (n[0] - k[0])),
      e = (EASE[n[3]] || EASE.l)(u);
    x = lerp(k[2], n[2], e);
    const a0 = k[4] ?? 0,
      a1 = n[4] ?? 0;
    air = lerp(a0, a1, a1 > a0 ? eo(u) : ei(u));
  }
  let pose = k[1];
  if (pose === "run") pose = ["r0", "r1", "r2", "r3"][Math.floor(tau * 13) % 4];
  if (BREATH[pose]) pose = BREATH[pose][Math.floor(tau * 1.7) % 2];
  if (tau > BREAK + 0.001) {
    if (who === "A" && (pose === "strike" || pose === "strikeH")) pose += "B";
    if (who === "B" && (pose === "upper" || pose === "upperH")) pose += "E";
  }
  const turned = !!k[5];
  return { pose, x, air, flip: who === "A" ? turned : !turned };
}
// melee loop state: pose of the last key, x eased into the next
function loopAt(keys, u) {
  let i = 0;
  while (i + 1 < keys.length && keys[i + 1][0] <= u) i++;
  const k = keys[i],
    n = keys[i + 1];
  const x = n ? lerp(k[2], n[2], eo(clamp((u - k[0]) / (n[0] - k[0])))) : k[2];
  return { pose: k[1], x };
}
// hill for the ridge
const HILL = { x: -40, z: -9, h: 4.4, rx: 10, rz: 6.5 };
const hillH = (x, z) =>
  HILL.h * Math.exp(-(((x - HILL.x) / HILL.rx) ** 2 + ((z - HILL.z) / HILL.rz) ** 2));
const CAMP = { x: 34, z: -2 };

function tentTex(seed, band) {
  const P = new PX(64, 32),
    Wc = ramp(["#8a8070", "#b8ae98", "#d8cfb8", "#efe6d0"]),
    Bc = ramp(band);
  P.fill((x, y) => {
    if (y > 25) return Bc(0.5 + (x % 8 < 4 ? 0.15 : 0), x, y);
    if (y === 24 || y === 22) return Bc(0.75, x, y);
    return Wc(0.55 + (fbm(x * 0.2, y * 0.2, seed) - 0.5) * 0.4 + (x % 8 === 0 ? -0.2 : 0), x, y);
  });
  const t = texOf(P.done());
  t.wrapS = THREE.RepeatWrapping;
  t.repeat.set(3, 1);
  return t;
}
function crossTex() {
  // an Ethiopian processional cross: a lattice of interlaced squares on a short shaft
  const P = new PX(26, 34),
    G = ramp(["#4a3208", "#8a6214", "#c99a2e", "#f2d06a"]);
  const on = (x, y) => {
    const cx = 13,
      cy = 12,
      dx = Math.abs(x - cx),
      dy = Math.abs(y - cy);
    if (y > 22) return dx <= 1;
    const ring = Math.abs(Math.max(dx, dy) - 9) <= 1 || Math.abs(dx + dy - 10) <= 1;
    const arms = (dx <= 1 && dy <= 11) || (dy <= 1 && dx <= 11);
    const knots = (dx === 11 && dy <= 2) || (dy === 11 && dx <= 2);
    const lattice = Math.max(dx, dy) < 9 && (x + y) % 4 === 0 && (x - y + 40) % 4 === 0;
    return ring || arms || knots || lattice;
  };
  P.fill((x, y) => (on(x, y) ? G(0.75 - (y / 34) * 0.4 + (h2(x, y, 3) - 0.5) * 0.3, x, y) : null));
  P.outline(0.3, [30, 18, 6]);
  return texOf(P.done());
}

export function buildBattle() {
  const scene = new THREE.Scene();
  const PM = pmats();
  scene.fog = new THREE.FogExp2("#b88a68", 0.011);
  const glowDir = new THREE.Vector3(0.3, 0.1, -1).normalize();
  const SK = sky({
    top: "#283a6c",
    mid: "#9a7c78",
    hor: "#f0b070",
    moonDir: glowDir,
    moonCol: "#ffe0a8",
    moonI: 1.3,
  });
  scene.add(SK.mesh);
  const sun = new THREE.DirectionalLight("#ffc888", 2.7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {
    left: -18,
    right: 18,
    top: 18,
    bottom: -18,
    near: 1,
    far: 140,
  });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.02;
  scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight("#8a9cc8", "#3a2a1a", 0.9);
  scene.add(hemi);

  // —— ground, hill, ridges, trees ——
  const gmat = mat(
    ground(256, 256, {
      seed: 31,
      grass: ["#2a2812", "#46401a", "#645a26", "#857636", "#a8964a"],
      dirt: ["#2a1e12", "#45321e", "#64492c", "#82653e"],
      mask: (u, v) => clamp(Math.hypot(u - 0.5, v - 0.5) * 2.6 - 0.1),
    }),
  );
  const gnd = mesh(new THREE.PlaneGeometry(220, 220).rotateX(-Math.PI / 2), gmat, { cast: false });
  scene.add(gnd);
  {
    const g = new THREE.PlaneGeometry(HILL.rx * 4, HILL.rz * 4, 80, 60).rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++)
      p.setY(
        i,
        hillH(p.getX(i) + HILL.x, p.getZ(i) + HILL.z) -
          0.04 +
          fbm(p.getX(i) * 0.3, p.getZ(i) * 0.3, 4) * 0.12,
      );
    g.translate(HILL.x, 0, HILL.z);
    scene.add(mesh(g, gmat));
  }
  [
    [-80, -110, 360, 34, "#5a4a5a", 3],
    [60, -150, 420, 52, "#4a3c50", 8],
    [-10, -210, 600, 80, "#3a3044", 12],
  ].forEach(([x, z, w, h, c, s]) => {
    const r = ridge(w, h, c, s, { ppm: 1.6 });
    r.position.set(x, -1, z);
    scene.add(r);
  });
  const R = mulberry(23),
    TT = [treeTex(0), treeTex(1)],
    trees = [];
  [
    [-12, -16, 1],
    [9, -18, 1],
    [-22, -12, 1],
    [18, -24, 0],
    [26, -14, 1],
    [-30, -20, 0],
    [5, -30, 1],
    [-50, -14, 1],
    [-34, -2, 1],
    [44, -10, 1],
    [40, 8, 0],
    [-16, 10, 1],
  ].forEach(([x, z, k]) => {
    const tt = TT[k],
      s = (k ? 0.3 : 0.24) * (0.9 + R() * 0.3),
      m = billboard(tt.t, tt.w * s, tt.h * s);
    m.position.set(x, 0, z);
    scene.add(m);
    trees.push(m);
  });
  for (let i = 0; i < 40; i++) {
    const r = 0.08 + R() * 0.22,
      s = mesh(new THREE.DodecahedronGeometry(r, 0).translate(0, r * 0.4, 0), PM.stone);
    s.position.set((R() - 0.5) * 40, 0, (R() - 0.5) * 26 - 3);
    scene.add(s);
  }

  // —— the imperial camp ——
  const camp = new THREE.Group();
  camp.position.set(CAMP.x, 0, CAMP.z);
  scene.add(camp);
  const TX = [
    tentTex(1, ["#3a0a0c", "#6a1416", "#981f1c", "#c2352a"]),
    tentTex(2, ["#4a3208", "#8a6214", "#c99a2e", "#f2d06a"]),
  ];
  [
    [-4.5, -3.5, 1.7, 0],
    [0.5, -5.5, 2.0, 1],
    [4.8, -3.8, 1.6, 0],
    [-6.5, 1.2, 1.5, 1],
    [6.2, 1.8, 1.7, 0],
    [-1.8, -9.5, 1.8, 0],
    [3.4, -9.8, 1.6, 1],
    [-7.8, -6.5, 1.6, 0],
    [8.4, -6.8, 1.5, 1],
  ].forEach(([x, z, r, k]) => {
    const m = new THREE.Mesh(
      new THREE.ConeGeometry(r, r * 1.55, 12, 1, true).translate(0, (r * 1.55) / 2, 0),
      new THREE.MeshStandardMaterial({ map: TX[k], roughness: 0.9, side: THREE.DoubleSide }),
    );
    m.position.set(x, 0, z);
    m.castShadow = m.receiveShadow = true;
    camp.add(m);
    const fin = mesh(
      new THREE.CylinderGeometry(0.03, 0.05, 0.6, 5).translate(0, r * 1.55 + 0.2, 0),
      PM.stake,
    );
    fin.position.set(x, 0, z);
    camp.add(fin);
  });
  {
    // the commander's pavilion: red walls, a white roof
    const w = mesh(
      new THREE.CylinderGeometry(2.6, 2.6, 1.7, 16, 1, true).translate(0, 0.85, 0),
      PM.cloth,
    );
    w.position.set(1.2, 0, -1.2);
    camp.add(w);
    const r = new THREE.Mesh(
      new THREE.ConeGeometry(3.1, 2.3, 16, 1, true).translate(0, 1.7 + 1.15, 0),
      new THREE.MeshStandardMaterial({ map: TX[1], roughness: 0.9, side: THREE.DoubleSide }),
    );
    r.position.copy(w.position);
    r.castShadow = r.receiveShadow = true;
    camp.add(r);
  }
  // banners on poles
  const flags = [];
  [
    [-2.6, 1.8, 0],
    [3.8, 2.4, 1],
    [-5.2, -1.6, 1],
    [6.8, -1.0, 0],
    [0.2, 3.6, 0],
  ].forEach(([x, z, k]) => {
    const pole = mesh(
      new THREE.CylinderGeometry(0.035, 0.045, 4.2, 5).translate(0, 2.1, 0),
      PM.stake,
    );
    pole.position.set(x, 0, z);
    camp.add(pole);
    const g = new THREE.PlaneGeometry(1.5, 0.75, 14, 1).translate(0.75, 0, 0);
    const f = new THREE.Mesh(
      g,
      k
        ? PM.cloth
        : new THREE.MeshStandardMaterial({
            color: "#c99a2e",
            roughness: 0.8,
            side: THREE.DoubleSide,
          }),
    );
    f.position.set(x + 0.04, 3.75, z);
    f.castShadow = true;
    camp.add(f);
    flags.push({ f, base: g.attributes.position.array.slice(), ph: x * 0.7 });
  });
  // processional crosses
  const CT = crossTex(),
    crosses = [];
  [
    [-3.4, 2.0],
    [2.6, 3.0],
    [-0.4, -4.0],
  ].forEach(([x, z]) => {
    const pole = mesh(
      new THREE.CylinderGeometry(0.03, 0.04, 2.6, 5).translate(0, 1.3, 0),
      PM.stake,
    );
    pole.position.set(x, 0, z);
    camp.add(pole);
    const c = billboard(CT, 0.62, 0.81, { ax: 0.5, ay: 0 });
    c.position.set(x, 2.45, z);
    camp.add(c);
    crosses.push(c);
  });
  // campfires
  const cfires = [
    [-0.6, 2.9],
    [5.2, -0.6],
    [-4.6, -1.0],
  ].map(([x, z], i) => {
    const f = fire(0.8, { seed: i * 5, i: 2.6 }),
      g = new THREE.Group();
    g.position.set(x, 0, z);
    g.add(f);
    const L = new THREE.PointLight("#ff8a3a", 10, 9, 1.8);
    L.position.y = 0.9;
    g.add(L);
    const gl = glow("#ff8a3a", 2.4, 0.8);
    gl.position.y = 0.5;
    g.add(gl);
    camp.add(g);
    return { f, L, gl, i };
  });
  const campSmoke = particles(
    30,
    smokeFn(CAMP.x - 0.6, 1.0, CAMP.z + 2.9, {
      rise: 6,
      drift: 0.5,
      w: 0.5,
      s0: 0.4,
      s1: 2.0,
      a: 0.22,
      c: 0.35,
    }),
    {
      soft: 1,
      blend: THREE.NormalBlending,
    },
  );
  scene.add(campSmoke);

  // —— people ——
  const all = [];
  const F = (kind, o = {}) => {
    const f = makeFighter(kind, o);
    scene.add(f.root);
    all.push(f);
    return f;
  };
  // camp
  const campPeople = [
    ["cmdr", 1.4, 1.8, "stand", false],
    ["aby", -2.2, 0.6, "stand", false],
    ["abyS", -3.4, 2.2, "stand", false],
    ["gunner", 3.0, 0.8, "stand", true],
    ["aby", 4.2, 3.0, "stand", true],
    ["abyS", -5.6, 3.4, "stand", false],
    ["aby", 6.8, 3.6, "stand", true],
    ["gunner", -6.8, -0.2, "stand", false],
    ["monk", -1.6, 3.6, "stand", false, "monk"],
  ].map(([k, x, z, pose, flip, who], i) => ({
    f: F(k),
    x: CAMP.x + x,
    z: CAMP.z + z,
    pose,
    flip,
    who,
    i,
  }));
  const monk = campPeople.find((p) => p.who === "monk");
  // the ridge line
  const ridgeLine = [];
  for (let i = 0; i < 15; i++) {
    const x = HILL.x - 7 + i * 1.0 + (h2(i, 1, 5) - 0.5) * 0.3,
      z = HILL.z + 1.2 - (i % 3) * 0.9 + (h2(i, 2, 5) - 0.5) * 0.4;
    ridgeLine.push({ f: F(i === 7 ? "duula" : "oromo"), x, z, i, lead: i === 7 });
  }
  // the melee pairs (also the charge)
  const pairs = PAIRS.map((pr, i) => ({
    ...pr,
    i,
    FA: F(pr.a),
    FB: F(pr.b),
    x0: pr.x - 0.62 - 12 - h2(i, 3, 9) * 4,
  }));
  // extra runners in the charge: two far back, two near the camera
  const extras = [
    { z: -13.5, x0: -18, x1: -2.6, f: F("oromo") },
    { z: -12.6, x0: -17, x1: 0.8, f: F("oromo") },
    { z: 3.4, x0: -15, x1: 26, f: F("oromo") },
    { z: 4.4, x0: -19, x1: 22, f: F("oromo") },
  ];
  const gunners = GUNS.map((g) => ({ ...g, f: F("gunner") }));
  // the duel
  const FA = F("duula"),
    FAn = F("duula", { noShield: true }),
    FB = F("cmdr");
  // the runners who part the duellists at the end
  const parters = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => ({
    f: F(i % 2 ? "aby" : "oromo"),
    z: 2.2 + (i % 4) * 0.55,
    t0: 60.15 + i * 0.16 + h2(i, 1, 4) * 0.1,
    dir: i % 3 === 2 ? -1 : 1,
  }));
  const fill = new THREE.PointLight("#ffd2a8", 0, 10, 1.6);
  scene.add(fill);

  // —— loose props: Duula's shield, the spear head, the commander's shotel ——
  const shM = billboard(shieldTex("duula"), 0.62, 0.62, { ax: 0.5, ay: 0.5 });
  const headM = billboard(spearHeadTex(), 0.9, 0.18, { ax: 0.5, ay: 0.5 });
  const shoM = billboard(shotelTex(), 0.95, 1.05, { ax: 0.5, ay: 0.5 });
  scene.add(shM, headM, shoM);

  // —— where hits land ——
  const DK = { A: "duula", B: "cmdr" };
  function duelTip(who, tau) {
    const off = who.startsWith("off"),
      w = off ? who.slice(3) : who,
      S = stateAt(w === "A" ? A : B, tau, w),
      m = poseMeta(DK[w])[S.pose] || fail(DK[w] + ":" + S.pose),
      q = off ? [m.off[0] + 2, m.off[1]] : m.tip;
    return spriteToWorld(q[0], q[1], S.x, S.air, S.flip, Z[w] + 0.1);
  }
  const shield0 = duelTip("offA", DISARM),
    head0 = duelTip("A", BREAK),
    shotel0 = duelTip("B", BREAK);
  const ALIAS = { slash: "thrust", raise: "windup", thrust: "slash", windup: "raise" };
  const pz = (kind, pose) => (poseMeta(kind)[pose] ? pose : ALIAS[pose] || "guard");
  function pairState(pr, t) {
    // before arrival: A runs in, B holds; after: the loop; a man down falls and stays
    const L = t - pr.arrive + pr.ph * LOOP,
      u = ((L % LOOP) + LOOP) % LOOP;
    let a, b;
    if (t < pr.arrive) {
      const k = clamp((t - 37.4) / (pr.arrive - 37.4)),
        x = lerp(pr.x0, pr.x - 0.62, 1 - (1 - k) * (1 - k) * 0.25 - 0.75 * (1 - k));
      a = { pose: t < 37.4 ? "guard" : ["r0", "r1", "r2", "r3"][Math.floor(t * 13 + pr.i) % 4], x };
      b = { pose: Math.floor(t * 1.6 + pr.i) % 2 ? "guard2" : "guard", x: pr.x + 0.62 };
    } else {
      const sa = loopAt(LOOP_A, u),
        sb = loopAt(LOOP_B, u);
      a = { pose: sa.pose, x: pr.x + sa.x };
      b = { pose: sb.pose, x: pr.x + sb.x };
    }
    if (pr.downB && t > pr.downB) {
      b = {
        pose: t < pr.downB + 0.22 ? "hit" : "fall",
        x: pr.x + 0.75 + eo(seg(t, pr.downB, pr.downB + 0.3)) * 0.35,
      };
      a = {
        pose: t < pr.downB + 0.3 ? "thrust" : Math.floor(t * 1.6) % 2 ? "guard2" : "guard",
        x: pr.x - 0.45,
      };
    }
    if (pr.downA && t > pr.downA) {
      a = {
        pose: t < pr.downA + 0.22 ? "hit" : "fall",
        x: pr.x - 0.75 - eo(seg(t, pr.downA, pr.downA + 0.3)) * 0.35,
      };
      b = {
        pose: t < pr.downA + 0.3 ? "slash" : Math.floor(t * 1.6) % 2 ? "guard2" : "guard",
        x: pr.x + 0.45,
      };
    }
    a.pose = pz(pr.a, a.pose);
    b.pose = pz(pr.b, b.pose);
    return { a, b };
  }
  const v3 = (p) => new THREE.Vector3(p.x, p.y, p.z);
  const EV = [];
  HITS.forEach((h) => {
    const pos =
      h.at === "mid"
        ? duelTip("A", h.tau).add(duelTip("B", h.tau)).multiplyScalar(0.5)
        : duelTip(h.at, h.tau);
    if (h.kind === "ground") pos.set(stateAt(B, h.tau, "B").x - 0.42, 0.05, Z.B);
    const t0 = tOf(h.tau);
    EV.push({ ...h, pos, t0, hold: HOLD[h.tau] || 0, fx0: fxOf(t0), duel: true });
  });
  meleeEvents().forEach((e) => {
    const pr = pairs[e.pair],
      st = pairState(pr, e.t),
      side = e.at.endsWith("B") ? "B" : "A",
      s = side === "B" ? st.b : st.a,
      m = poseMeta(side === "B" ? pr.b : pr.a)[s.pose] || fail(pr.b + ":" + s.pose + ":" + side),
      q = e.at.startsWith("off") ? [m.off[0] + 2, m.off[1]] : m.tip;
    EV.push({
      ...e,
      tau: e.t,
      t0: e.t,
      fx0: e.t,
      hold: 0,
      pair: e.pair,
      pos: v3(spriteToWorld(q[0], q[1], s.x, 0, side === "B", pr.z + 0.1)),
    });
  });
  const gm = poseMeta("gunner").fire.tip;
  gunners.forEach((g) =>
    g.fire.forEach((tf) =>
      EV.push({
        kind: "gun",
        p: 0.5,
        tau: tf,
        t0: tf,
        fx0: tf,
        hold: 0,
        pos: v3(spriteToWorld(gm[0], gm[1], g.x, 0, true, g.z + 0.1)),
      }),
    ),
  );
  const flashK = (h, t) =>
    t < h.t0
      ? 0
      : t < h.t0 + h.hold
        ? 1
        : Math.exp(-(t - h.t0 - h.hold) / (h.kind === "gun" ? 0.05 : 0.07));
  // sparks (streaks of 3 points), debris, gun smoke
  const SP = [],
    DB = [],
    SM = [];
  EV.forEach((h, e) => {
    const n = {
        clash: h.duel ? 40 : 14,
        shield: h.duel ? 10 : 5,
        hook: 18,
        ground: 8,
        final: 110,
        whiff: 0,
        gun: 10,
      }[h.kind],
      nd = { shield: h.duel ? 16 : 5, ground: 34, final: 20 }[h.kind] || 0;
    for (let j = 0; j < n; j++) {
      const a = h.kind === "gun" ? Math.PI + (h2(e, j, 1) - 0.5) * 0.6 : h2(e, j, 1) * Math.PI * 2,
        el = (h2(e, j, 2) - 0.25) * (h.kind === "gun" ? 0.4 : 1.6),
        sp = (2.4 + h2(e, j, 3) * 5) * Math.sqrt(h.p);
      SP.push({
        h,
        v: [
          Math.cos(a) * Math.cos(el) * sp,
          Math.sin(el) * sp + 1.5,
          Math.sin(a) * Math.cos(el) * sp * 0.6,
        ],
        life: 0.22 + h2(e, j, 4) * 0.4,
      });
    }
    for (let j = 0; j < nd; j++) {
      const a = h2(e, j, 5) * Math.PI * 2,
        sp = 1.5 + h2(e, j, 6) * 3.5;
      DB.push({
        h,
        v: [Math.cos(a) * sp, 2 + h2(e, j, 7) * 4, Math.sin(a) * sp * 0.6],
        life: 0.5 + h2(e, j, 8) * 0.4,
        c: h.kind === "shield" ? [0.32, 0.2, 0.1] : [0.16, 0.12, 0.09],
      });
    }
    if (h.kind === "gun")
      for (let j = 0; j < 12; j++) SM.push({ h, j, r: h2(e, j, 9), q: h2(e, j, 10) });
  });
  let FXd = 0,
    TT0 = 0;
  const ageOf = (h) => (h.duel ? FXd : TT0) - h.fx0;
  const sparks = particles(SP.length * 3, (i, t, o) => {
    const s = SP[Math.floor(i / 3)],
      sub = i % 3,
      age = ageOf(s.h) - sub * 0.012;
    if (age < 0 || age > s.life) return void (o.a = 0);
    o.x = s.h.pos.x + s.v[0] * age;
    o.y = Math.max(0.02, s.h.pos.y + s.v[1] * age - 4.9 * age * age);
    o.z = s.h.pos.z + s.v[2] * age;
    const k = 1 - age / s.life;
    o.a = k * (1 - sub * 0.35) * 2;
    o.s = 0.045 - sub * 0.01;
    o.r = 3.2;
    o.g = 1.4 + 1.4 * k;
    o.b = 0.3 + 0.9 * k * k;
  });
  scene.add(sparks);
  const debris = particles(
    Math.max(1, DB.length),
    (i, t, o) => {
      const s = DB[i];
      if (!s) return void (o.a = 0);
      const age = ageOf(s.h);
      if (age < 0 || age > s.life + 0.6) return void (o.a = 0);
      const ta = Math.min(age, s.life);
      o.x = s.h.pos.x + s.v[0] * ta;
      o.y = Math.max(0.03, s.h.pos.y + s.v[1] * ta - 9.8 * ta * ta);
      o.z = s.h.pos.z + s.v[2] * ta;
      o.a = 1 - seg(age, s.life, s.life + 0.6);
      o.s = 0.05;
      [o.r, o.g, o.b] = s.c;
    },
    { blend: THREE.NormalBlending },
  );
  scene.add(debris);
  const gunSmoke = particles(
    Math.max(1, SM.length),
    (i, t, o) => {
      const s = SM[i];
      if (!s) return void (o.a = 0);
      const age = TT0 - s.h.fx0;
      if (age < 0 || age > 2.6) return void (o.a = 0);
      const u = eo(age / 2.6);
      o.x = s.h.pos.x - (0.4 + s.r * 1.4) * u - 0.1;
      o.y = s.h.pos.y + u * (0.4 + s.q * 0.8);
      o.z = s.h.pos.z + (s.q - 0.5) * u;
      o.a = 0.42 * (1 - age / 2.6) * Math.min(1, age * 12);
      o.s = 0.25 + u * 1.3;
      o.r = o.g = o.b = 0.8;
    },
    { soft: 1, blend: THREE.NormalBlending },
  );
  scene.add(gunSmoke);
  // dust: duel footfalls and impacts, melee arrivals, falls, the parting runners
  const DUE = [
    ...DUST.map(([tau, who]) => ({
      t0: tOf(tau),
      duel: true,
      fx0: fxOf(tOf(tau)),
      x: stateAt(who === "A" ? A : B, tau, who).x,
      z: Z[who],
      k: 0.8,
    })),
    ...EV.filter((h) => h.kind === "ground" || h.kind === "final").map((h) => ({
      duel: true,
      fx0: h.fx0,
      x: h.pos.x,
      z: h.pos.z,
      k: h.kind === "final" ? 1.6 : 1.2,
    })),
    ...pairs.map((pr) => ({ fx0: pr.arrive, x: pr.x - 0.62, z: pr.z, k: 1.0 })),
    ...pairs
      .filter((pr) => pr.downA || pr.downB)
      .map((pr) => ({
        fx0: (pr.downA || pr.downB) + 0.25,
        x: pr.x + (pr.downB ? 0.9 : -0.9),
        z: pr.z,
        k: 1.1,
      })),
    ...parters.flatMap((p) =>
      [0, 0.35, 0.7, 1.05, 1.4].map((d) => ({
        fx0: p.t0 + d,
        x: parterX(p, p.t0 + d),
        z: p.z,
        k: 1.4,
      })),
    ),
  ];
  function parterX(p, t) {
    return p.dir > 0 ? -7 + (t - p.t0) * 9 : 7 - (t - p.t0) * 9;
  }
  const DU = [];
  DUE.forEach((d, e) => {
    for (let j = 0; j < 10; j++)
      DU.push({ ...d, dir: (h2(e, j, 9) - 0.5) * 2, dz: h2(e, j, 10) - 0.5, r: h2(e, j, 11) });
  });
  const dust = particles(
    DU.length,
    (i, t, o) => {
      const d = DU[i],
        age = (d.duel ? FXd : TT0) - d.fx0;
      if (age < 0 || age > 1.1) return void (o.a = 0);
      const u = eo(age / 1.1);
      o.x = d.x + d.dir * u * 1.1 * d.k;
      o.y = 0.12 + u * (0.3 + d.r * 0.5) * d.k;
      o.z = d.z + d.dz * u * 0.8;
      o.a = Math.sin(Math.PI * Math.sqrt(age / 1.1)) * 0.34 * Math.min(1, d.k);
      o.s = (0.3 + u * 0.8) * d.k;
      o.r = 0.42;
      o.g = 0.34;
      o.b = 0.26;
    },
    { soft: 1, blend: THREE.NormalBlending },
  );
  scene.add(dust);
  // the charge kicks up a trail behind each runner
  const RUNNERS = [
    ...pairs.map((pr) => ({
      pos: (t) => pairState(pr, t).a.x,
      z: pr.z,
      until: (t) => t < pr.arrive,
    })),
    ...extras.map((x) => ({
      pos: (t) => extraX(x, t),
      z: x.z,
      until: (t) => t < 41.6 + (x.x1 > 5 ? 2 : 0),
    })),
  ];
  function extraX(x, t) {
    return lerp(x.x0, x.x1, eo(clamp((t - 37.4) / (x.x1 > 5 ? 6.2 : 4.4))));
  }
  const TRAIL = 8;
  const trail = particles(
    RUNNERS.length * TRAIL,
    (i, t, o) => {
      const r = RUNNERS[Math.floor(i / TRAIL)],
        k = i % TRAIL,
        age = (t * 1.0 + k * (1.2 / TRAIL) + h2(i, 1, 2) * 0.1) % 1.2,
        te = t - age;
      if (te < 37.4 || !r.until(te) || t > 49) return void (o.a = 0);
      const u = age / 1.2;
      o.x = r.pos(te) - 0.2 - u * 0.4;
      o.y = 0.1 + u * 0.5;
      o.z = r.z + (h2(i, 2, 2) - 0.5) * 0.5;
      o.a = Math.sin(Math.PI * Math.sqrt(u)) * 0.26;
      o.s = 0.3 + u * 0.9;
      o.r = 0.44;
      o.g = 0.36;
      o.b = 0.27;
    },
    { soft: 1, blend: THREE.NormalBlending },
  );
  scene.add(trail);
  // haze motes in the low sun
  const motes = particles(90, (i, t, o) => {
    o.x = (h2(i, 1, 6) - 0.5) * 18 + Math.sin(t * 0.3 + i) * 0.6 + camX;
    o.y = 0.3 + h2(i, 2, 6) * 4;
    o.z = (h2(i, 3, 6) - 0.5) * 14 - 2;
    o.a = (0.4 + 0.4 * Math.sin(t * 1.3 + i)) * 0.4;
    o.s = 0.03;
    o.r = 1.6;
    o.g = 1.25;
    o.b = 0.8;
  });
  let camX = 0;
  scene.add(motes);
  const flashG = EV.map((h) => {
    const g = glow(h.kind === "gun" ? "#ffb060" : "#fff0c8", 1, 1.0);
    g.position.copy(h.pos);
    g.visible = false;
    scene.add(g);
    return g;
  });
  const FIN = EV.find((h) => h.kind === "final");
  const flare = glow("#ffd8a0", 1, 1.2);
  flare.position.copy(FIN.pos);
  scene.add(flare);
  const hitL = new THREE.PointLight("#ffe6c0", 0, 9, 1.6);
  scene.add(hitL);

  // —— cameras ——
  const T = tOf;
  const cams = {
    camp: {
      p: track([
        [27.0, [CAMP.x - 7.0, 1.9, CAMP.z + 11.5]],
        [32.2, [CAMP.x - 3.4, 1.25, CAMP.z + 7.4]],
      ]),
      l: track([
        [27.0, [CAMP.x - 0.6, 2.2, CAMP.z]],
        [32.2, [CAMP.x - 1.6, 1.1, CAMP.z + 3.4]],
      ]),
      fov: 46,
      glow: [0.6, 0.1, -1],
    },
    ridge: {
      p: track([
        [32.2, [HILL.x + 1.5, 0.7, HILL.z + 15]],
        [37.4, [HILL.x + 0.6, 0.9, HILL.z + 11.5]],
      ]),
      l: track([
        [32.2, [HILL.x, 4.9, HILL.z]],
        [37.4, [HILL.x, 5.4, HILL.z]],
      ]),
      fov: 46,
      glow: [0.1, 0.06, -1],
    },
    charge: {
      p: track([
        [37.4, [-9.5, 3.4, 9.5]],
        [41.6, [-2.8, 3.0, 9.0]],
      ]),
      l: track([
        [37.4, [-7.0, 0.6, -4.0]],
        [41.6, [0.2, 0.7, -3.6]],
      ]),
      fov: 48,
      glow: [0.4, 0.08, -1],
    },
    melee: {
      p: track([
        [41.6, [0.6, 7.8, 9.5]],
        [48.0, [-1.6, 1.6, 3.6]],
      ]),
      l: track([
        [41.6, [0.2, 0.4, -5.2]],
        [48.0, [-2.5, 1.15, -2.2]],
      ]),
      fov: 46,
      ease: true,
      glow: [0.3, 0.08, -1],
    },
    dEst: {
      p: track([
        [DUEL_T0, [0.3, 1.4, 9.4]],
        [T(2.2), [0.15, 1.3, 8.2]],
      ]),
      l: track([
        [DUEL_T0, [0, 1.15, 0]],
        [T(2.2), [0, 1.1, 0]],
      ]),
      fov: 46,
    },
    dCharge: {
      p: track([
        [T(2.2), [0, 1.5, 7.6]],
        [T(3.1), [0.05, 1.25, 5.6]],
        [T(3.42), [0.1, 1.2, 5.3]],
      ]),
      l: track([
        [T(2.2), [0, 1.3, 0]],
        [T(3.42), [-0.1, 1.25, 0]],
      ]),
      fov: 46,
    },
    dFlurry: {
      p: track([
        [T(3.42), [-1.6, 0.95, 4.9]],
        [T(4.6), [-1.1, 1.05, 4.6]],
      ]),
      l: track([
        [T(3.42), [-0.6, 1.25, 0]],
        [T(4.6), [-0.6, 1.2, 0]],
      ]),
      fov: 46,
    },
    dDisarm: {
      p: track([
        [T(4.6), [1.6, 1.3, 5.2]],
        [T(5.95), [1.0, 1.15, 5.0]],
      ]),
      l: track([
        [T(4.6), [-0.5, 1.05, 0]],
        [T(5.95), [-0.3, 1.0, 0]],
      ]),
      fov: 46,
    },
    dStand: {
      p: track([
        [T(5.95), [-2.4, 0.6, 6.8]],
        [T(7.2), [1.4, 0.75, 7.0]],
      ]),
      l: track([
        [T(5.95), [0, 1.45, 0]],
        [T(7.2), [0, 1.4, 0]],
      ]),
      fov: 44,
    },
    dPass: {
      p: track([
        [T(7.2), [0, 0.8, 8.2]],
        [T(7.8), [0, 0.75, 7.2]],
        [T(8.5), [0, 0.85, 6.8]],
      ]),
      l: track([
        [T(7.2), [0, 1.45, 0]],
        [T(8.5), [0, 1.45, 0]],
      ]),
      fov: 46,
    },
    dAfter: {
      p: track([
        [T(8.5), [0.4, 1.1, 8.0]],
        [60.2, [0.1, 1.15, 6.9]],
        [62.0, [0.0, 2.2, 8.8]],
      ]),
      l: track([
        [T(8.5), [0, 1.1, 0]],
        [60.2, [0, 1.15, 0]],
        [62.0, [0, 1.1, 0]],
      ]),
      fov: 46,
    },
  };
  const hv = new THREE.Vector3(),
    focus = new THREE.Vector3(),
    mid = new THREE.Vector3();
  function update(t, shot, cam, post, renderer) {
    const duelOn = t >= DUEL_T0 && t < DUEL_T1,
      tau = duelOn ? tauOf(t) : t < DUEL_T0 ? 0 : 99;
    FXd = fxOf(t);
    TT0 = t;
    const C = cams[shot.id];
    const tc = C.ease ? shot.a + eio(seg(t, shot.a, shot.b)) * (shot.b - shot.a) : t;
    cam.position.set(...C.p(tc));
    const L = C.l(tc);
    focus.set(...L);
    // shake after impacts and shots
    let sh = 0;
    for (const h of EV)
      if (t >= h.t0 && t < h.t0 + 1 && h.kind !== "whiff")
        sh +=
          (h.duel ? h.p * 0.05 : h.kind === "gun" ? 0.012 : 0.004) * Math.exp(-(t - h.t0) / 0.2);
    if (sh > 0.0005) {
      const n = (s) => Math.sin(t * 91.3 + s) * 0.6 + Math.sin(t * 57.1 + s * 2) * 0.4;
      cam.position.x += n(1) * sh;
      cam.position.y += n(2) * sh;
      L[0] += n(3) * sh * 0.6;
      L[1] += n(4) * sh * 0.6;
    }
    cam.fov = C.fov - (shot.id === "dPass" ? 3 * ss(seg(t, T(7.8), T(8.0))) : 0);
    cam.updateProjectionMatrix();
    cam.lookAt(...L);
    camX = focus.x;

    // light follows the action
    sun.target.position.copy(focus).setY(0);
    sun.position.copy(focus).add(hv.set(-22, 20, 24));
    const gd = C.glow || [0.3, 0.1, -1];
    glowDir.set(...gd).normalize();
    SK.u.moonDir.value.copy(glowDir);
    trees.forEach(
      (m) =>
        (m.rotation.y = Math.atan2(cam.position.x - m.position.x, cam.position.z - m.position.z)),
    );
    crosses.forEach(
      (m) =>
        (m.rotation.y = Math.atan2(
          cam.position.x - m.position.x - CAMP.x,
          cam.position.z - m.position.z - CAMP.z,
        )),
    );
    flags.forEach(({ f, base, ph }) => {
      const p = f.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = base[i * 3];
        p.setZ(i, Math.sin(t * 5 + x * 3 + ph) * 0.12 * x);
        p.setY(i, base[i * 3 + 1] - x * 0.08 + Math.sin(t * 4 + x * 2 + ph) * 0.03 * x);
      }
      p.needsUpdate = true;
      f.geometry.computeVertexNormals();
    });
    cfires.forEach(({ f, L: l, gl, i }) => {
      f.userData.update(t, cam, 1);
      l.intensity = 10 * flick(t, i * 3);
      gl.material.opacity = 0.7 * flick(t, i);
    });
    campSmoke.userData.update(t);

    all.forEach((f) => (f.root.visible = false));
    const show = (f, pose, x, z, air, flip, y = 0) => {
      f.root.visible = true;
      f.set(f.has(pose) ? pose : "guard", x, z, air, flip, cam);
      if (y) f.root.position.y = y;
    };
    const breathe = (f, i, a = "stand", b = "stand2") =>
      f.has(b) && Math.floor(t * 1.3 + i) % 2 ? b : a;

    if (shot.id === "camp")
      campPeople.forEach((p) =>
        show(p.f, p.pose === "stand" ? breathe(p.f, p.i) : p.pose, p.x, p.z, 0, p.flip),
      );
    if (shot.id === "ridge")
      ridgeLine.forEach((r) => {
        const tr = 35.0 + Math.abs(r.i - 7) * 0.07;
        show(r.f, t > tr ? "raise" : breathe(r.f, r.i), r.x, r.z, 0, false, hillH(r.x, r.z));
      });
    if (shot.id === "charge" || shot.id === "melee" || duelOn) {
      pairs.forEach((pr) => {
        if (duelOn && pr.z > -5) return;
        const st = pairState(pr, t);
        show(pr.FA, st.a.pose, st.a.x, pr.z, 0, false);
        show(pr.FB, st.b.pose, st.b.x, pr.z, 0, true);
      });
      if (!duelOn)
        extras.forEach((x, i) => {
          const px = extraX(x, t),
            moving = t < 37.4 + (x.x1 > 5 ? 6.2 : 4.4) - 0.3;
          show(
            x.f,
            moving
              ? ["r0", "r1", "r2", "r3"][Math.floor(t * 13 + i * 2) % 4]
              : breathe(x.f, i, "guard", "guard2"),
            px,
            x.z,
            0,
            false,
          );
        });
      gunners.forEach((g) => {
        const firing = g.fire.some((tf) => t >= tf && t < tf + 0.14),
          pose = t < 38.0 ? "stand" : firing ? "fire" : "aim";
        show(g.f, pose, g.x, g.z, 0, true);
      });
    }
    // the duel
    let hl = 0;
    if (duelOn) {
      const sa = stateAt(A, tau, "A"),
        sb = stateAt(B, tau, "B");
      const armed = tau < DISARM;
      show(armed ? FA : FAn, sa.pose, sa.x, Z.A, sa.air, sa.flip);
      show(FB, sb.pose, sb.x, Z.B, sb.air, sb.flip);
      mid.set((sa.x + sb.x) / 2, 1.15, 0);
      fill.position
        .copy(mid)
        .add(hv.copy(cam.position).sub(mid).setY(0).normalize().multiplyScalar(2.6));
      fill.position.y = 2.0;
      fill.intensity = 4;
      parters.forEach((p) => {
        if (t < p.t0 || t > p.t0 + 2.2) return;
        show(
          p.f,
          ["r0", "r1", "r2", "r3"][Math.floor(t * 13 + p.z * 5) % 4],
          parterX(p, t),
          p.z,
          0,
          p.dir < 0,
        );
      });
    } else fill.intensity = 0;

    // the shield torn away at DISARM: up and back, one bounce, settles flat
    {
      const tt = tau - DISARM,
        on = duelOn && tt >= 0;
      shM.visible = on;
      if (on) {
        const t1 = 0.6,
          u = Math.min(tt, t1);
        let x = shield0.x + 2.0 * u,
          z = shield0.z - 2.2 * u,
          y = shield0.y + 3.4 * u - 4.9 * u * u * 1.45,
          spin = -tt * 16,
          flat = 0;
        if (tt > t1) {
          const v = Math.min(tt - t1, 0.36);
          x += 0.6 * v;
          z -= 0.5 * v;
          y = 0.32 + 1.2 * v - 4.9 * v * v * 0.95;
          spin = -t1 * 16 - v * 8;
          flat = ss(seg(tt, t1 + 0.2, t1 + 0.42));
        }
        y = Math.max(0.32 - flat * 0.28, y);
        shM.position.set(x, y, z);
        const yaw = Math.atan2(cam.position.x - x, cam.position.z - z);
        shM.rotation.set((-flat * Math.PI) / 2, yaw * (1 - flat), spin * (1 - flat), "YXZ");
      }
    }
    // the spear head and the shotel leave at BREAK; both end stuck in the ground
    {
      const tt = tau - BREAK,
        on = duelOn && tt > 0.001;
      headM.visible = shoM.visible = on;
      if (on) {
        const u1 = Math.min(tt, 0.5),
          yaw = (m) => Math.atan2(cam.position.x - m.position.x, cam.position.z - m.position.z);
        headM.position.set(
          head0.x + 1.6 * u1,
          Math.max(0.12, head0.y + 2.6 * u1 - 9.8 * u1 * u1 * 0.9),
          head0.z - 0.8 * u1,
        );
        headM.rotation.set(0, yaw(headM), tt < 0.5 ? -u1 * 22 : -0.9);
        const u2 = Math.min(tt, 0.62);
        shoM.position.set(
          shotel0.x - 2.2 * u2,
          Math.max(0.32, shotel0.y + 3.2 * u2 - 9.8 * u2 * u2 * 0.85),
          shotel0.z - 1.0 * u2,
        );
        shoM.rotation.set(0, yaw(shoM), tt < 0.62 ? u2 * 26 : 2.6);
      }
    }
    // flashes and the impact light
    EV.forEach((h, i) => {
      const live = h.duel ? duelOn : Math.abs(t - h.t0) < 1;
      const k = !live || h.kind === "whiff" ? 0 : flashK(h, t);
      flashG[i].visible = k > 0.01;
      if (k <= 0.01) return;
      const pw = h.kind === "gun" ? 0.9 : Math.min(1, h.p);
      flashG[i].material.opacity = k * pw * 0.55;
      flashG[i].scale.setScalar((h.kind === "gun" ? 0.9 : 0.35 + h.p * 0.45) * (1 + (1 - k) * 0.6));
      if (k * pw > hl) {
        hl = k * pw;
        hitL.position
          .copy(h.pos)
          .add(hv.copy(cam.position).sub(h.pos).normalize().multiplyScalar(1.2));
      }
    });
    hitL.intensity = hl * 6;
    {
      const k = duelOn ? flashK(FIN, t) : 0;
      flare.visible = k > 0.01;
      flare.scale.set(7 * k + 0.5, 0.12 + 0.1 * k, 1);
      flare.material.opacity = k * 0.7;
    }
    sparks.userData.update(t);
    debris.userData.update(t);
    gunSmoke.userData.update(t);
    dust.userData.update(t);
    trail.userData.update(t);
    motes.userData.update(t);

    // grade: the final pass goes cool and quiet in slow motion
    const slow =
      shot.id === "dPass" ? ss(seg(t, T(7.8), T(7.86))) * (1 - ss(seg(t, T(8.15), T(8.5)))) : 0;
    const V = post.vig.uniforms;
    V.sat.value = 1.02 - slow * 0.3;
    V.amt.value = 0.6 + slow * 0.25;
    V.warm.value = 0.2 - slow * 0.12;
    renderer.toneMappingExposure = 1.12 - slow * 0.15 + hl * 0.05;
    post.bloom.strength = 0.5 + hl * 0.12;
    const fp = duelOn ? mid : shot.id === "camp" && t > 28.6 ? hv.set(monk.x, 1.0, monk.z) : focus;
    post.dof.focus = cam.position.distanceTo(fp);
    post.dof.aper = 110;
    post.dof.maxCoc = 18;
    hero.copy(fp);

    // name plates and the Bahrey tag
    const tags = [];
    if (shot.id === "dEst") {
      const sa = stateAt(A, tau, "A"),
        sb = stateAt(B, tau, "B"),
        ka = ss(seg(t, 48.4, 48.9)) * (1 - ss(seg(t, shot.b - 0.25, shot.b))),
        kb = ss(seg(t, 48.8, 49.3)) * (1 - ss(seg(t, shot.b - 0.25, shot.b)));
      tags.push({
        text: "ABBA DUULA",
        sub: "Oromo war leader",
        pos: new THREE.Vector3(sa.x, 2.0, Z.A),
        k: ka,
        tx: 300,
        ty: 420,
        col: "#f2a46a",
      });
      tags.push({
        text: "THE COMMANDER",
        sub: "Abyssinian army",
        pos: new THREE.Vector3(sb.x, 2.05, Z.B),
        k: kb,
        tx: 760,
        ty: 600,
      });
    }
    if (shot.id === "camp") {
      const k = ss(seg(t, 28.7, 29.3)) * (1 - ss(seg(t, 31.8, 32.2)));
      tags.push({
        text: "BAHREY",
        sub: "monk and chronicler, 1593",
        pos: new THREE.Vector3(monk.x + 0.1, 1.45, monk.z),
        k,
        tx: 540,
        ty: 520,
      });
    }
    return { hits: duelOn ? EV.filter((h) => h.duel) : [], tags };
  }
  const hero = new THREE.Vector3();
  return {
    scene,
    update,
    hero: () => hero,
    tilt: (shot) => ({ w: shot.id === "melee" ? 0.16 : 0.2 }),
    EV,
  };
}
