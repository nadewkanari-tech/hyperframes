// The duel ground: a trodden clearing on the Damot border at night. Fires in front light the fighters, a bonfire
// behind rims them, a Shewan village burns in the distance; warriors of both sides watch from the edges.
import * as THREE from "three";
import { h2, ground, billboard, glow, mulberry } from "./px.js";
import { mat, mesh, mats, fire, ridge } from "./kit.js";
import { sky, stars, particles, flick } from "./fx.js";
import { tukul, brazier, treeTex, smokeFn, pmats } from "./props.js";
import { makeChar } from "./chars.js";
import { makeFighter, poseMeta, spriteToWorld, shieldTex, shardTex } from "./fighters.js";
import { A, B, Z, HITS, DUST, DISARM, SNAP, tauOf, tOf, fxOf, HOLD } from "./story.js";
import { clamp, seg, ss, eo, ei, eio, lerp, track } from "/core/lib.js";

const EASE = { l: (u) => u, o: eo, i: ei, io: eio };
// choreography state at action time τ
function stateAt(keys, tau) {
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
    // air: up eases out to the apex, down eases in
    const a0 = k[4] ?? 0,
      a1 = n[4] ?? 0;
    air = lerp(a0, a1, a1 > a0 ? eo(u) : ei(u));
  }
  let pose = k[1];
  if (pose === "run") pose = ["r0", "r1", "r2", "r3"][Math.floor(tau * 13) % 4];
  if (pose === "breath") pose = Math.floor(tau * 1.7) % 2 ? "guard2" : "guard";
  return { pose, x, air };
}
// the point where a hit lands (weapon tips from the pose metadata)
function tipAt(who, tau) {
  const off = who.startsWith("off"),
    w = off ? who.slice(3) : who,
    S = stateAt(w === "A" ? A : B, tau),
    m = poseMeta(w === "A" ? "damot" : "shewa")[S.pose],
    q = off ? [m.off[0] + 2, m.off[1]] : m.tip;
  return spriteToWorld(q[0], q[1], S.x, S.air, w === "B", Z[w] + 0.1);
}

export function buildArena() {
  const scene = new THREE.Scene();
  pmats();
  scene.fog = new THREE.FogExp2("#151a30", 0.018);
  const SK = sky({
    moonDir: new THREE.Vector3(-1, 0.55, -0.35),
    top: "#03050e",
    mid: "#0c1530",
    hor: "#2a3050",
    moonI: 0.6,
  });
  scene.add(SK.mesh);
  const ST = stars(900, 11);
  scene.add(ST);
  const moon = new THREE.DirectionalLight("#8aa0dc", 0.8);
  moon.position.set(-20, 26, -24);
  moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048);
  Object.assign(moon.shadow.camera, {
    left: -16,
    right: 16,
    top: 16,
    bottom: -16,
    near: 1,
    far: 90,
  });
  moon.shadow.bias = -0.0006;
  moon.shadow.normalBias = 0.02;
  scene.add(moon, moon.target);
  const hemi = new THREE.HemisphereLight("#33426c", "#0c0a10", 0.7);
  scene.add(hemi);

  // —— ground ——
  const gnd = mesh(
    new THREE.PlaneGeometry(120, 120).rotateX(-Math.PI / 2),
    mat(
      ground(256, 256, {
        seed: 44,
        mask: (u, v) => clamp(Math.hypot(u - 0.5, (v - 0.52) * 1.3) * 3.4 - 0.25),
      }),
    ),
    { cast: false },
  );
  scene.add(gnd);
  [
    [-90, -150, 380, 40, "#10182c", 4],
    [70, -190, 460, 62, "#0d1528", 9],
    [-20, -250, 640, 90, "#0a1222", 13],
  ].forEach(([x, z, w, h, c, s]) => {
    const r = ridge(w, h, c, s, { ppm: 1.6 });
    r.position.set(x, -1, z);
    scene.add(r);
  });

  // —— the burning village behind ——
  const R = mulberry(17),
    vfires = [];
  [
    [-14, -22, 2.2, 1],
    [-7, -28, 2.0, 0],
    [3, -26, 2.4, 1],
    [11, -21, 2.1, 0],
    [18, -30, 2.2, 1],
    [-21, -33, 2.0, 0],
    [-1, -38, 2.6, 1],
    [9, -40, 2.0, 0],
  ].forEach(([x, z, r, burn], i) => {
    const t = tukul(r, { mud2: i % 2 === 1, ry: R() * 6, dark: !burn });
    t.position.set(x, 0, z);
    t.rotation.y = R() * 6;
    scene.add(t);
    if (burn) {
      const f = [0, 1, 2].map((j) => {
        const ff = fire(1.6 + j * 0.3, { seed: i * 3 + j });
        ff.position.set(x + (j - 1) * 0.9, r * 1.4 + j * 0.3, z + 0.6);
        scene.add(ff);
        return ff;
      });
      const L = new THREE.PointLight("#ff6a22", 30, 22, 2);
      L.position.set(x, r * 2.2, z + 2);
      scene.add(L);
      const gG = glow("#ff7a30", 9, 0.9);
      gG.position.set(x, r * 2, z);
      scene.add(gG);
      const sm = particles(
        26,
        smokeFn(x, r * 2.6, z, { rise: 9, drift: 0.9, w: 1.6, s0: 0.8, s1: 3.4, a: 0.3, c: 0.12 }),
        {
          soft: 1,
          blend: THREE.NormalBlending,
        },
      );
      scene.add(sm);
      vfires.push({ f, L, gG, sm, i });
    }
  });
  const TT = [treeTex(0), treeTex(1)],
    trees = [];
  [
    [-11, -9, 1],
    [12, -11, 1],
    [-18, -14, 0],
    [16, -16, 0],
    [24, -10, 1],
    [-26, -8, 1],
    [6, -15, 0],
  ].forEach(([x, z, k]) => {
    const tt = TT[k],
      s = (k ? 0.28 : 0.24) * (0.9 + R() * 0.3),
      m = billboard(tt.t, tt.w * s, tt.h * s);
    m.position.set(x, 0, z);
    scene.add(m);
    trees.push(m);
  });
  for (let i = 0; i < 26; i++) {
    const r = 0.08 + R() * 0.2,
      a = R() * 6.28,
      d = 6 + R() * 6,
      s = mesh(new THREE.DodecahedronGeometry(r, 0).translate(0, r * 0.5, 0), pmats().stone);
    s.position.set(Math.cos(a) * d * 1.3, 0, Math.sin(a) * d * 0.6 - 1);
    scene.add(s);
  }

  // —— fires: two braziers in front (key light), a bonfire behind (rim) ——
  const brz = [
    [-4.8, 2.4, 1],
    [5.0, 2.0, 2],
  ].map(([x, z, s]) => {
    const b = brazier({ s: 1.15, seed: s, i: 26, range: 16, shadow: s === 1 });
    b.position.set(x, 0, z);
    scene.add(b);
    return b;
  });
  const bon = new THREE.Group();
  bon.position.set(0.8, 0, -7.2);
  scene.add(bon);
  for (let i = 0; i < 7; i++) {
    const l = mesh(new THREE.CylinderGeometry(0.1, 0.12, 1.9, 6), mats().beam);
    const a = (i / 7) * Math.PI * 2;
    l.position.set(Math.cos(a) * 0.35, 0.7, Math.sin(a) * 0.35);
    l.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5);
    bon.add(l);
  }
  const bonF = [
    [0, 0.2, 0, 2.8, 0],
    [-0.5, 0.1, 0.2, 2.0, 1],
    [0.5, 0.1, -0.1, 2.2, 2],
    [0, 1.1, 0.1, 1.6, 3],
  ].map(([x, y, z, s, i]) => {
    const f = fire(s, { seed: i * 5, i: 2.2 });
    f.position.set(x, y, z);
    bon.add(f);
    return f;
  });
  const bonL = new THREE.PointLight("#ff7a2a", 45, 26, 1.8);
  bonL.position.set(0, 2.2, 0.6);
  bonL.castShadow = true;
  bonL.shadow.mapSize.set(1024, 1024);
  bonL.shadow.bias = -0.004;
  bon.add(bonL);
  const bonG = glow("#ff8a3a", 8, 1.0);
  bonG.position.set(0, 1.6, 0);
  bon.add(bonG);
  const bonSmoke = particles(
    30,
    smokeFn(0.8, 3.2, -7.4, { rise: 8, drift: 0.5, w: 1.2, s0: 0.6, s1: 2.6, a: 0.28, c: 0.13 }),
    {
      soft: 1,
      blend: THREE.NormalBlending,
    },
  );
  scene.add(bonSmoke);
  const embers = particles(90, (i, t, o) => {
    const ph = (t * 0.32 + h2(i, 1, 4)) % 1;
    o.x = 0.8 + (h2(i, 2, 4) - 0.5) * 2 + Math.sin(t * 1.3 + i) * 0.5 * ph + ph * 3.2;
    o.y = 1.2 + ph * 7;
    o.z = -7.2 + (h2(i, 3, 4) - 0.5) * 2 + ph * 2.5;
    o.a = (1 - ph) * 1.6;
    o.s = 0.05;
    o.r = 3;
    o.g = 1.3;
    o.b = 0.35;
  });
  scene.add(embers);

  // —— the onlookers ——
  const crowd = [
    ["raider", "raider", -6.6, -3.8, "idle"],
    ["raider", "raider2", -5.4, -4.6, "spear"],
    ["raider", "raider", -4.3, -3.9, "spear"],
    ["raider", "raider2", -7.6, -5.2, "idle"],
    ["guard", "guard", 4.6, -3.9, "idle"],
    ["guard", "guard", 5.9, -4.5, "idle"],
    ["guard", "guard", 7.1, -3.7, "idle"],
    ["guard", "guard", 8.0, -5.0, "idle"],
    ["raider", "raider2", -5.9, 3.6, "spear"], // foreground, out of focus
    ["guard", "guard", 6.4, 3.4, "idle"],
  ].map(([k, c, x, z, f], i) => {
    const ch = makeChar(k, c);
    ch.root.position.set(x, 0, z);
    ch.root.scale.setScalar(1.05);
    scene.add(ch.root);
    return { ch, k, x, z, f, i, side: x < 0 ? "A" : "B" };
  });

  // —— the fighters ——
  const FA = makeFighter("damot"),
    FAn = makeFighter("damot", { noShield: true }),
    FB = makeFighter("shewa");
  scene.add(FA.root, FAn.root, FB.root);
  const fill = new THREE.PointLight("#ffc89a", 5, 10, 1.6);
  scene.add(fill);

  // —— loose shield and the shotel shard ——
  const shM = billboard(shieldTex(), 0.62, 0.62, { ax: 0.5, ay: 0.5 });
  scene.add(shM);
  const sdM = billboard(shardTex(), 0.54, 0.54, { ax: 0.5, ay: 0.5 });
  scene.add(sdM);
  const shield0 = spriteToWorld(
    ...[poseMeta("damot").stumble.off[0] + 2, poseMeta("damot").stumble.off[1]],
    -1.36,
    0,
    false,
    Z.A + 0.1,
  );
  const shard0 = tipAt("B", SNAP);

  // —— impacts: positions, film times ——
  const hits = HITS.map((h) => {
    const pos =
      h.at === "mid"
        ? tipAt("A", h.tau).add(tipAt("B", h.tau)).multiplyScalar(0.5)
        : tipAt(h.at, h.tau);
    if (h.kind === "ground") pos.set(stateAt(B, h.tau).x - 0.65, 0.05, Z.B);
    const t0 = tOf(h.tau);
    return { ...h, pos, t0, hold: HOLD[h.tau] || 0, fx0: fxOf(t0) };
  });
  const flashK = (h, t) =>
    t < h.t0 ? 0 : t < h.t0 + h.hold ? 1 : Math.exp(-(t - h.t0 - h.hold) / 0.07);
  // sparks: 3 points per spark (head + two tail samples) → streaks
  const SP = [],
    DB = [];
  hits.forEach((h, e) => {
    const n = { clash: 40, shield: 10, hook: 18, ground: 8, final: 110, whiff: 0 }[h.kind],
      nd = { shield: 16, ground: 34, final: 20 }[h.kind] || 0;
    for (let j = 0; j < n; j++) {
      const a = h2(e, j, 1) * Math.PI * 2,
        el = (h2(e, j, 2) - 0.25) * 1.6,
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
  });
  let FX = 0;
  const sparks = particles(SP.length * 3, (i, t, o) => {
    const s = SP[Math.floor(i / 3)],
      sub = i % 3,
      age = FX - s.h.fx0 - sub * 0.012;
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
      const age = FX - s.h.fx0;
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
  // dust puffs at footfalls and impacts
  const DU = [];
  const dustEv = [
    ...DUST.map(([tau, who]) => ({
      tau,
      x: stateAt(who === "A" ? A : B, tau).x,
      z: Z[who],
      k: 0.8,
    })),
    ...hits
      .filter((h) => h.kind === "ground" || h.kind === "final")
      .map((h) => ({ tau: h.tau, x: h.pos.x, z: h.pos.z, k: h.kind === "final" ? 1.6 : 1.2 })),
  ];
  dustEv.forEach((d, e) => {
    for (let j = 0; j < 10; j++)
      DU.push({
        ...d,
        fx0: fxOf(tOf(d.tau)),
        dir: (h2(e, j, 9) - 0.5) * 2,
        dz: h2(e, j, 10) - 0.5,
        r: h2(e, j, 11),
      });
  });
  const dust = particles(
    DU.length,
    (i, t, o) => {
      const d = DU[i],
        age = FX - d.fx0;
      if (age < 0 || age > 1.1) return void (o.a = 0);
      const u = eo(age / 1.1);
      o.x = d.x + d.dir * u * 1.1 * d.k;
      o.y = 0.12 + u * (0.3 + d.r * 0.5) * d.k;
      o.z = d.z + d.dz * u * 0.8;
      o.a = Math.sin(Math.PI * Math.sqrt(age / 1.1)) * 0.3 * Math.min(1, d.k);
      o.s = (0.3 + u * 0.8) * d.k;
      o.r = 0.3;
      o.g = 0.25;
      o.b = 0.2;
    },
    { soft: 1, blend: THREE.NormalBlending },
  );
  scene.add(dust);
  const flashG = hits.map((h) => {
    const g = glow("#fff0c8", 1, 1.0);
    g.position.copy(h.pos);
    scene.add(g);
    return g;
  });
  const flare = glow("#ffd8a0", 1, 1.2); // anamorphic streak for the final cross
  flare.position.copy(hits[hits.length - 1].pos);
  scene.add(flare);
  const hitL = new THREE.PointLight("#ffe6c0", 0, 9, 1.6);
  scene.add(hitL);

  // —— cameras (film time) ——
  const T = tOf;
  const cams = {
    est: {
      p: track([
        [0, [-1.6, 1.05, 11.0]],
        [T(2.2), [-0.6, 1.15, 9.0]],
      ]),
      l: track([
        [0, [0, 1.35, 0]],
        [T(2.2), [0, 1.25, 0]],
      ]),
      fov: 34,
    },
    charge: {
      p: track([
        [T(2.2), [0, 1.5, 8.2]],
        [T(3.1), [0.1, 1.25, 5.8]],
        [T(3.42), [0.15, 1.2, 5.4]],
      ]),
      l: track([
        [T(2.2), [0, 1.2, 0]],
        [T(3.42), [0.05, 1.25, 0]],
      ]),
      fov: 36,
    },
    flurry: {
      p: track([
        [T(3.42), [-2.0, 0.95, 4.6]],
        [T(4.6), [-1.3, 1.05, 4.2]],
      ]),
      l: track([
        [T(3.42), [-0.2, 1.25, 0]],
        [T(4.6), [-0.3, 1.2, 0]],
      ]),
      fov: 38,
    },
    disarm: {
      p: track([
        [T(4.6), [2.4, 1.3, 5.3]],
        [T(5.95), [1.5, 1.15, 5.0]],
      ]),
      l: track([
        [T(4.6), [-0.4, 1.05, 0]],
        [T(5.95), [-0.4, 1.0, 0]],
      ]),
      fov: 38,
    },
    standoff: {
      p: track([
        [T(5.95), [-3.6, 0.55, 6.8]],
        [T(8.0), [2.4, 0.75, 7.0]],
      ]),
      l: track([
        [T(5.95), [0, 1.4, 0]],
        [T(8.0), [0, 1.35, 0]],
      ]),
      fov: 32,
    },
    pass: {
      p: track([
        [T(8.0), [0, 0.75, 8.2]],
        [T(8.6), [0, 0.7, 7.2]],
        [T(9.3), [0, 0.85, 6.6]],
      ]),
      l: track([
        [T(8.0), [0, 1.4, 0]],
        [T(9.3), [0, 1.45, 0]],
      ]),
      fov: 40,
    },
    after: {
      p: track([
        [T(9.3), [0.4, 0.85, 8.2]],
        [T(10.9), [0.2, 0.95, 7.4]],
      ]),
      l: track([
        [T(9.3), [0, 1.05, 0]],
        [T(10.9), [0, 1.05, 0]],
      ]),
      fov: 36,
    },
    crane: {
      p: track([
        [T(10.9), [0.2, 0.95, 7.4]],
        [T(10.9) + 4.2, [0.4, 6.2, 14.5]],
      ]),
      l: track([
        [T(10.9), [0, 1.1, 0]],
        [T(10.9) + 4.2, [0, 0.6, -8]],
      ]),
      fov: 36,
      ease: true,
    },
  };
  const hv = new THREE.Vector3();
  let mid = new THREE.Vector3();
  function update(t, shot, cam, post, renderer) {
    const tau = tauOf(t);
    FX = fxOf(t);
    const C = cams[shot.id];
    let tc = t;
    if (C.ease) tc = shot.a + eio(seg(t, shot.a, shot.a + 4.2)) * 4.2;
    cam.position.set(...C.p(tc));
    const L = C.l(tc);
    // camera shake: decaying noise after each impact
    let sh = 0;
    for (const h of hits)
      if (t >= h.t0 && h.kind !== "whiff") sh += h.p * 0.05 * Math.exp(-(t - h.t0) / 0.2);
    if (sh > 0.0005) {
      const n = (s) => Math.sin(t * 91.3 + s) * 0.6 + Math.sin(t * 57.1 + s * 2) * 0.4;
      cam.position.x += n(1) * sh;
      cam.position.y += n(2) * sh;
      L[0] += n(3) * sh * 0.6;
      L[1] += n(4) * sh * 0.6;
    }
    cam.fov = C.fov - (shot.id === "pass" ? 3 * ss(seg(t, T(8.6), T(8.8))) : 0);
    cam.updateProjectionMatrix();
    cam.lookAt(...L);
    ST.material.uniforms.t.value = t;
    trees.forEach(
      (m) =>
        (m.rotation.y = Math.atan2(cam.position.x - m.position.x, cam.position.z - m.position.z)),
    );

    // fires
    brz.forEach((b, i) => {
      b.userData.f.userData.update(t, cam, 1);
      b.userData.L.intensity = b.userData.i0 * flick(t, i * 4);
      b.userData.G.material.opacity = 0.8 * flick(t, i * 2 + 1);
    });
    bonF.forEach((f, i) => f.userData.update(t, cam, 1 + 0.08 * Math.sin(t * 3 + i)));
    bonL.intensity = 45 * flick(t, 9);
    bonG.material.opacity = 0.45 * flick(t, 3);
    bonSmoke.userData.update(t);
    embers.userData.update(t);
    vfires.forEach(({ f, L, gG, sm, i }) => {
      f.forEach((ff, j) => ff.userData.update(t, cam, 1 + 0.1 * Math.sin(t * 2.3 + i + j)));
      L.intensity = 30 * flick(t, i * 5);
      gG.material.opacity = 0.6 * flick(t, i);
      sm.userData.update(t);
    });

    // fighters
    const sa = stateAt(A, tau),
      sb = stateAt(B, tau);
    const armed = tau < DISARM;
    FA.root.visible = armed;
    FAn.root.visible = !armed;
    (armed ? FA : FAn).set(sa.pose, sa.x, Z.A, sa.air, false, cam);
    FB.set(sb.pose, sb.x, Z.B, sb.air, true, cam);
    mid.set((sa.x + sb.x) / 2, 1.15, 0);
    fill.position
      .copy(mid)
      .add(hv.copy(cam.position).sub(mid).setY(0).normalize().multiplyScalar(2.6));
    fill.position.y = 2.0;
    fill.intensity = 5;

    // crowd: idle sway; cheer (arms up) on big hits, the Damot side on the final blow
    const tf = hits[hits.length - 1].t0;
    crowd.forEach((c) => {
      let f =
        c.f === "spear"
          ? Math.floor(t * 1.5 + c.i) % 2
            ? "spear1"
            : "spear"
          : Math.floor(t * 1.4 + c.i) % 2
            ? "idle1"
            : "idle";
      if (c.k === "raider") {
        const cheer =
          hits.some((h) => h.p >= 0.8 && t > h.t0 + 0.15 + c.i * 0.03 && t < h.t0 + 0.9) ||
          t > tf + 1.6 + c.i * 0.1;
        if (cheer) f = "fear";
      } else if (t > tf + 2.2 + c.i * 0.12 && c.k === "guard") f = "kneel";
      c.ch.frame(f);
      c.ch.face(cam, c.x > 0);
    });

    // the shield flies off at DISARM: up and back-right, bounces once, settles flat on the ground
    {
      const tt = tau - DISARM,
        on = tt >= 0;
      shM.visible = on;
      if (on) {
        const t1 = 0.6,
          u = Math.min(tt, t1);
        let x = shield0.x + 3.2 * u,
          z = shield0.z - 2.2 * u,
          y = shield0.y + 3.4 * u - 4.9 * u * u * 1.45,
          spin = -tt * 16,
          flat = 0;
        if (tt > t1) {
          const v = Math.min(tt - t1, 0.36);
          x += 0.9 * v;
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
    // the broken shotel tip
    {
      const tt = tau - SNAP;
      sdM.visible = tt >= 0;
      if (tt >= 0) {
        const u = Math.min(tt, 0.42);
        sdM.position.set(
          shard0.x - 0.6 * u,
          Math.max(0.12, shard0.y + 1.2 * u - 9.8 * u * u * 0.8),
          shard0.z + 0.3 * u,
        );
        sdM.rotation.set(
          0,
          Math.atan2(cam.position.x - sdM.position.x, cam.position.z - sdM.position.z),
          u * 18,
        );
      }
    }

    // impact light, flashes, particles
    let hl = 0;
    hits.forEach((h, i) => {
      const k = h.kind === "whiff" ? 0 : flashK(h, t);
      flashG[i].visible = k > 0.01;
      flashG[i].material.opacity = k * Math.min(1, h.p) * 0.55;
      flashG[i].scale.setScalar((0.35 + h.p * 0.45) * (1 + (1 - k) * 0.6));
      if (k * h.p > hl) {
        hl = k * h.p;
        hitL.position
          .copy(h.pos)
          .add(hv.copy(cam.position).sub(h.pos).normalize().multiplyScalar(1.2));
      }
    });
    hitL.intensity = hl * 6;
    {
      const h = hits[hits.length - 1],
        k = flashK(h, t);
      flare.visible = k > 0.01;
      flare.material.opacity = k;
      flare.scale.set(7 * k + 0.5, 0.12 + 0.1 * k, 1);
      flare.material.opacity = k * 0.7;
    }
    sparks.userData.update(t);
    debris.userData.update(t);
    dust.userData.update(t);

    // grade: the final pass goes cool and quiet in slow motion
    const slow =
      shot.id === "pass" ? ss(seg(t, T(8.6), T(8.66))) * (1 - ss(seg(t, T(8.95), T(9.3)))) : 0;
    const V = post.vig.uniforms;
    V.sat.value = 1.05 - slow * 0.3;
    V.amt.value = 0.62 + slow * 0.25;
    V.warm.value = 0.12 - slow * 0.1;
    renderer.toneMappingExposure = 1.15 - slow * 0.15 + hl * 0.05;
    post.bloom.strength = 0.55 + hl * 0.12;
    post.dof.focus = cam.position.distanceTo(mid);
    post.dof.aper = 130;
    post.dof.maxCoc = 20;
    return { hits, mid, tau };
  }
  const hero = () => mid;
  const tilt = (shot) => ({ w: shot.id === "crane" ? 0.12 : 0.16 });
  return { scene, update, hero, tilt, hits };
}
