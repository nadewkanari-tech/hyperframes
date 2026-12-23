// The battlefield: one highland plain that plays every land scene of the reel under a different sky — Ahmad's
// camp in Adal, Shimbra Kure at noon (1529), the Portuguese march, Wofla at dusk (1542), da Gama's capture, and
// Wayna Daga in the morning by Lake Tana (1543), where the imam duels an imperial warrior and falls to a musket ball.
// Hits carry the full fight kit: hit-stops, streak sparks, debris, dust, flashes, shake.
import * as THREE from "three";
import { PX, ramp, h2, fbm, texOf, ground, billboard, glow, mulberry } from "./px.js";
import { mat, mesh, ridge, fire } from "./kit.js";
import { sky, particles, flick } from "./fx.js";
import { treeTex, smokeFn, pmats } from "./props.js";
import { makeFighter, poseMeta, spriteToWorld, shieldTex, swordTex } from "./fighters.js";
import {
  A,
  B,
  Z,
  HITS,
  DUST,
  DISARM,
  SHOT,
  MUSK,
  tauOf,
  tOf,
  fxOf,
  HOLD,
  DUEL_T0,
  DUEL_T1,
  BATTLES,
  LOOP,
  LOOP_A,
  LOOP_B,
  VOLLEY,
  MARCH,
  meleeEvents,
} from "./story.js";
import { clamp, seg, ss, eo, ei, eio, lerp, track } from "/core/lib.js";

const fail = (m) => {
  throw new Error("no pose " + m);
};
const EASE = { l: (u) => u, o: eo, i: ei, io: eio };
const RUNC = ["r0", "r1", "r2", "r3"];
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
  if (pose === "run") pose = RUNC[Math.floor(tau * 13) % 4];
  if (pose === "breath") pose = ["guard", "guard2"][Math.floor(tau * 1.7) % 2];
  return { pose, x, air, flip: who !== "A" };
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
// hill for the ridges
const HILL = { x: -40, z: -9, h: 4.4, rx: 10, rz: 6.5 };
const hillH = (x, z) =>
  HILL.h * Math.exp(-(((x - HILL.x) / HILL.rx) ** 2 + ((z - HILL.z) / HILL.rz) ** 2));
const CAMP = { x: 34, z: -2 };
const ROUT = tOf(10.6) - 0.5; // the Adal line breaks

// —— skies and light, per scene ——
const LOOK = {
  camp: {
    top: "#283a6c",
    mid: "#9a7c78",
    hor: "#f0b070",
    sun: "#ffc888",
    si: 2.7,
    fog: "#b88a68",
    fd: 0.011,
    glow: "#ffe0a8",
  },
  sk: {
    top: "#2e4a7e",
    mid: "#a8988a",
    hor: "#f2c890",
    sun: "#ffe2b4",
    si: 3.0,
    fog: "#c29c78",
    fd: 0.014,
    glow: "#fff0c8",
  },
  march: {
    top: "#24508e",
    mid: "#8aa6c4",
    hor: "#ead6b2",
    sun: "#fff0d4",
    si: 3.0,
    fog: "#a8b0b6",
    fd: 0.009,
    glow: "#fff4dc",
  },
  wof: {
    top: "#22264a",
    mid: "#80566c",
    hor: "#f08a52",
    sun: "#ffa060",
    si: 2.9,
    fog: "#8a5a58",
    fd: 0.009,
    glow: "#ffb070",
  },
  cap: {
    top: "#181a3a",
    mid: "#5a3a5a",
    hor: "#d06a44",
    sun: "#ff8a4a",
    si: 2.4,
    fog: "#5a3a48",
    fd: 0.011,
    glow: "#ff9a60",
  },
  wd: {
    top: "#2a4a7a",
    mid: "#98a8ba",
    hor: "#f4d8a8",
    sun: "#ffe6c0",
    si: 2.9,
    fog: "#a6a49e",
    fd: 0.01,
    glow: "#fff2d0",
  },
  end: {
    top: "#1c1c40",
    mid: "#785a76",
    hor: "#f2a462",
    sun: "#ffb072",
    si: 2.1,
    fog: "#8a6a6c",
    fd: 0.012,
    glow: "#ffc890",
  },
};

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
// the Portuguese banner: white, the red cross of the Order of Christ
function bannerTex() {
  const P = new PX(32, 20),
    Wc = ramp(["#b8b0a0", "#ddd6c4", "#f2ecdc"]),
    Rc = ramp(["#5a0a0c", "#8e1416", "#c0241e"]);
  P.fill((x, y) => {
    const dx = Math.abs(x - 11.5),
      dy = Math.abs(y - 9.5),
      arm = (dx <= 1.5 && dy <= 7.5) || (dy <= 1.5 && dx <= 7.5),
      flare = (dx <= 3 && dy >= 6 && dy <= 7.5) || (dy <= 3 && dx >= 6 && dx <= 7.5);
    if (arm && dx <= 0.5 && dy <= 6.5 && !(dy <= 0.5)) return Wc(0.9, x, y);
    if (arm && dy <= 0.5 && dx <= 6.5) return Wc(0.9, x, y);
    if (arm || flare) return Rc(0.7 - (y / 20) * 0.3, x, y);
    return Wc(0.6 + (fbm(x * 0.3, y * 0.3, 7) - 0.5) * 0.3, x, y);
  });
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

  // —— ground, hill, lake, ridges, trees ——
  const gmat = mat(
    ground(256, 256, {
      seed: 31,
      grass: ["#2a2812", "#46401a", "#645a26", "#857636", "#a8964a"],
      dirt: ["#2a1e12", "#45321e", "#64492c", "#82653e"],
      mask: (u, v) => clamp(Math.hypot(u - 0.5, v - 0.5) * 2.6 - 0.1),
    }),
  );
  scene.add(mesh(new THREE.PlaneGeometry(220, 220).rotateX(-Math.PI / 2), gmat, { cast: false }));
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
  // Lake Tana, far behind the field of Wayna Daga
  const lake = new THREE.Mesh(
    new THREE.PlaneGeometry(420, 70).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: "#7894b0", roughness: 0.18, metalness: 0.25 }),
  );
  lake.position.set(0, 0.04, -78);
  lake.receiveShadow = true;
  scene.add(lake);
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

  // —— Ahmad's camp in Adal: tents banded indigo and green, banners, cooking fires ——
  const camp = new THREE.Group();
  camp.position.set(CAMP.x, 0, CAMP.z);
  scene.add(camp);
  const TX = [
    tentTex(1, ["#0c0e1e", "#1a1e3a", "#2a3058", "#3c4678"]),
    tentTex(2, ["#0a1e12", "#143a22", "#1f5a32", "#2e7a44"]),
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
  // banners on poles (camp: green, white, black; the imperial army at Wayna Daga: red and gold)
  const flags = [];
  const flagMat = (c) =>
    new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, side: THREE.DoubleSide });
  const addFlag = (parent, x, z, m, h = 4.2, w = 1.5) => {
    const pole = mesh(
      new THREE.CylinderGeometry(0.035, 0.045, h, 5).translate(0, h / 2, 0),
      PM.stake,
    );
    pole.position.set(x, 0, z);
    parent.add(pole);
    const g = new THREE.PlaneGeometry(w, w / 2, 14, 1).translate(w / 2, 0, 0);
    const f = new THREE.Mesh(g, m);
    f.position.set(x + 0.04, h - 0.45, z);
    f.castShadow = true;
    parent.add(f);
    const F = { f, pole, base: g.attributes.position.array.slice(), ph: x * 0.7 + z };
    flags.push(F);
    return F;
  };
  [
    [-2.6, 1.8, "#1f5a32"],
    [3.8, 2.4, "#e8e0cc"],
    [-5.2, -1.6, "#1a1618"],
    [6.8, -1.0, "#1f5a32"],
    [0.2, 3.6, "#e8e0cc"],
  ].forEach(([x, z, c]) => addFlag(camp, x, z, flagMat(c)));
  const wdFlags = new THREE.Group();
  scene.add(wdFlags);
  [
    [HILL.x - 4.2, HILL.z - 0.8, "#981f1c"],
    [HILL.x + 0.6, HILL.z - 1.4, "#c99a2e"],
    [HILL.x + 4.4, HILL.z - 0.6, "#981f1c"],
  ].forEach(([x, z, c]) => {
    const F = addFlag(wdFlags, x, z, flagMat(c), 3.6, 1.2);
    F.pole.position.y = hillH(x, z) - 0.1;
    F.f.position.y = hillH(x, z) - 0.1 + 3.15;
  });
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
    { soft: 1, blend: THREE.NormalBlending },
  );
  scene.add(campSmoke);
  // the Portuguese banner, carried on the march
  const banner = new THREE.Group();
  {
    const pole = mesh(
      new THREE.CylinderGeometry(0.025, 0.035, 3.0, 5).translate(0, 1.5, 0),
      PM.stake,
    );
    banner.add(pole);
    const g = new THREE.PlaneGeometry(1.1, 0.7, 14, 1).translate(0.55, 0, 0);
    const f = new THREE.Mesh(
      g,
      new THREE.MeshStandardMaterial({ map: bannerTex(), roughness: 0.85, side: THREE.DoubleSide }),
    );
    f.position.set(0.03, 2.62, 0);
    f.castShadow = true;
    banner.add(f);
    flags.push({ f, base: g.attributes.position.array.slice(), ph: 3 });
  }
  scene.add(banner);

  // —— people ——
  const all = [];
  const F = (kind, o = {}) => {
    const f = makeFighter(kind, o);
    scene.add(f.root);
    all.push(f);
    return f;
  };
  const campPeople = [
    ["ahmad", 2.6, 4.4, false, "ahmad"],
    ["adal", -2.2, 0.6, false],
    ["adalS", -3.4, 2.2, false],
    ["adal", 3.0, 0.8, true],
    ["adalS", 4.2, 3.0, true],
    ["adal", -5.6, 3.4, false],
    ["adalS", 6.8, 3.6, true],
    ["adal", -6.8, -0.2, false],
    ["adal", 0.4, 4.6, true],
  ].map(([k, x, z, flip, who], i) => ({ f: F(k), x: CAMP.x + x, z: CAMP.z + z, flip, who, i }));
  const ahmadC = campPeople[0];
  // the ridge lines: the Adal army at Shimbra Kure, the imperial army and the Portuguese at Wayna Daga
  const ridgeOf = (kinds, lead) =>
    Array.from({ length: 15 }, (_, i) => {
      const x = HILL.x - 7 + i * 1.0 + (h2(i, 1, 5) - 0.5) * 0.3,
        z = HILL.z + 1.2 - (i % 3) * 0.9 + (h2(i, 2, 5) - 0.5) * 0.4;
      return { f: F(i === 7 ? lead : kinds[i % kinds.length]), x, z, i, lead: i === 7 };
    });
  const ridges = {
    sk: { line: ridgeOf(["adal", "adalS", "adal", "adalS", "adal"], "ahmad"), raise: 24.0 },
    wd: { line: ridgeOf(["aby", "portu", "abyS", "aby", "portu"], "gelaw"), raise: 78.8 },
  };
  // the battles' melee pairs and the runners of their charges
  const battles = Object.fromEntries(
    Object.entries(BATTLES).map(([bt, Bt]) => [
      bt,
      {
        ...Bt,
        bt,
        pairs: Bt.pairs.map((pr, i) => ({ ...pr, i, bt, FA: F(pr.a), FB: F(pr.b) })),
        guns: Bt.guns.map((g) => ({ ...g, f: F(g.kind) })),
        extras:
          bt === "wof"
            ? []
            : [
                { z: -13.5, x0: -18, x1: -2.6 },
                { z: -12.6, x0: -17, x1: 0.8 },
                { z: 3.4, x0: -15, x1: 26 },
                { z: 4.4, x0: -19, x1: 22 },
              ].map((x, i) => ({
                ...x,
                f: F(bt === "sk" ? ["adal", "adalS"][i % 2] : ["aby", "portuS"][i % 2]),
              })),
      },
    ]),
  );
  // Wofla: the volley lines
  const volley = {
    turk: VOLLEY.turk.map((g) => ({ ...g, f: F("turk") })),
    portu: VOLLEY.portu.map((g) => ({ ...g, f: F("portu") })),
  };
  // the march: da Gama at the head, three files of four behind him, the banner in the second rank
  const marchers = [{ f: F("gama"), dx: 0, z: -1.2, gama: true }];
  for (let r = 1; r <= 4; r++)
    for (let c = 0; c < 3; c++)
      marchers.push({
        f: F((r + c) % 3 === 0 ? "portuS" : "portu"),
        dx: -r * 1.05 + (h2(r, c, 3) - 0.5) * 0.2,
        z: -0.4 - c * 0.85,
        ph: r * 0.37 + c * 0.21,
        flag: r === 1 && c === 2,
      });
  const gamaM = marchers[0];
  // the capture at dusk
  const capture = [
    { f: F("gama"), x: -0.1, z: 0, pose: "kneelE", flip: false },
    { f: F("adalS"), x: -1.0, z: -0.55, pose: "stand", flip: false },
    { f: F("adalS"), x: -1.25, z: 0.5, pose: "stand", flip: false },
    { f: F("ahmad"), x: 1.35, z: 0.1, pose: "stand", flip: true },
    { f: F("turk"), x: 2.5, z: -1.0, pose: "stand", flip: true },
    { f: F("adal"), x: 2.9, z: 0.4, pose: "stand", flip: true },
  ];
  // the duel at Wayna Daga
  const FA = F("champ"),
    FAn = F("champ", { noShield: true }),
    FB = F("ahmad"),
    FM = F("portu");
  // the rout: Adal soldiers flee east, imperial soldiers chase
  const fleeing = Array.from({ length: 12 }, (_, i) => ({
    f: F(i < 8 ? ["adal", "adalS"][i % 2] : ["aby", "portuS"][i % 2]),
    chaser: i >= 8,
    z: [-2.2, 1.6, -3.4, 2.4, -1.4, -4.4, 0.9, -2.9, -1.8, 1.2, -3.8, 2.0][i],
    x0: i < 8 ? 1.6 + (i % 4) * 0.9 : -4.5 - (i % 2) * 1.1,
    t0: ROUT + (i < 8 ? i * 0.13 : 0.6 + (i - 8) * 0.2),
    v: i < 8 ? 5.2 + h2(i, 1, 7) : 4.2,
  }));
  // the end: the imperial army stands on the empty field at dusk
  const endPeople = [
    ["gelaw", -2.6, -6.6],
    ["aby", -3.5, -7.1],
    ["portu", -1.6, -7.4],
    ["abyS", -4.4, -6.2],
  ].map(([k, x, z]) => ({ f: F(k), x, z }));
  const fill = new THREE.PointLight("#ffd2a8", 0, 10, 1.6);
  scene.add(fill);

  // —— loose props: the warrior's shield, the imam's sword ——
  const shM = billboard(shieldTex("champ"), 0.62, 0.62, { ax: 0.5, ay: 0.5 });
  const swM = billboard(swordTex(), 1.2, 0.36, { ax: 0.5, ay: 0.5 });
  scene.add(shM, swM);

  // —— where hits land ——
  const DK = { A: "champ", B: "ahmad" };
  function duelTip(who, tau) {
    if (who === "chestB") {
      const S = stateAt(B, tau, "B");
      return spriteToWorld(1, 60, S.x, S.air, S.flip, Z.B + 0.1);
    }
    const off = who.startsWith("off"),
      w = off ? who.slice(3) : who,
      S = stateAt(w === "A" ? A : B, tau, w),
      m = poseMeta(DK[w])[S.pose] || fail(DK[w] + ":" + S.pose),
      q = off ? [m.off[0] + 2, m.off[1]] : m.tip;
    return spriteToWorld(q[0], q[1], S.x, S.air, S.flip, Z[w] + 0.1);
  }
  const shield0 = duelTip("offA", DISARM),
    sword0 = duelTip("B", SHOT);
  const ALIAS = { slash: "thrust", raise: "windup", thrust: "slash", windup: "raise" };
  const pz = (kind, pose) => (poseMeta(kind)[pose] ? pose : ALIAS[pose] || "guard");
  const runOff = (pr, Bt) => (pr.arrive - Bt.ch0) * 3.3 + 0.6;
  function pairState(pr, t) {
    const Bt = BATTLES[pr.bt];
    const L = t - pr.arrive + pr.ph * LOOP,
      u = ((L % LOOP) + LOOP) % LOOP;
    let a, b;
    const fa = { flip: false },
      fb = { flip: true };
    if (t < pr.arrive) {
      // the charging side runs in; the other holds its ground
      const k = clamp((t - Bt.ch0) / (pr.arrive - Bt.ch0)),
        e = 1 - (1 - k) * (1 - k) * 0.25 - 0.75 * (1 - k),
        run = RUNC[Math.floor(t * 13 + pr.i) % 4],
        hold = Math.floor(t * 1.6 + pr.i) % 2 ? "guard2" : "guard";
      if (Bt.charger === "A") {
        a = {
          pose: t < Bt.ch0 ? "guard" : run,
          x: lerp(pr.x - 0.62 - runOff(pr, Bt), pr.x - 0.62, e),
        };
        b = { pose: hold, x: pr.x + 0.62 };
      } else {
        a = { pose: hold, x: pr.x - 0.62 };
        b = {
          pose: t < Bt.ch0 ? "guard" : run,
          x: lerp(pr.x + 0.62 + runOff(pr, Bt), pr.x + 0.62, e),
        };
      }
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
    // Wayna Daga: when the imam falls, the Adal line breaks and runs east; the imperial side gives chase
    if (pr.bt === "wd" && !pr.front) {
      const tr = ROUT + 0.4 + pr.i * 0.11;
      if (t > tr && !(pr.downB && t > pr.downB)) {
        b = {
          pose: RUNC[Math.floor(t * 13 + pr.i) % 4],
          x: pr.x + 0.62 + ei(Math.min(1, (t - tr) / 0.5)) * 0.4 + Math.max(0, t - tr - 0.3) * 5.4,
        };
        fb.flip = false;
        if (!(pr.downA && t > pr.downA)) {
          const tc = tr + 0.45;
          if (t > tc)
            a = { pose: RUNC[Math.floor(t * 13 + pr.i * 2) % 4], x: pr.x - 0.62 + (t - tc) * 4.0 };
        }
      }
    }
    a.pose = pz(pr.a, a.pose);
    b.pose = pz(pr.b, b.pose);
    return { a: { ...a, ...fa }, b: { ...b, ...fb } };
  }
  const v3 = (p) => new THREE.Vector3(p.x, p.y, p.z);
  const EV = [];
  HITS.forEach((h) => {
    const pos = duelTip(h.at, h.tau);
    if (h.kind === "ground") pos.set(stateAt(B, h.tau, "B").x - 0.42, 0.05, Z.B);
    const t0 = tOf(h.tau);
    EV.push({ ...h, pos, t0, hold: HOLD[h.tau] || 0, fx0: fxOf(t0), duel: true });
  });
  meleeEvents().forEach((e) => {
    const pr = battles[e.bt].pairs[e.pair],
      st = pairState(pr, e.t),
      side = e.at.endsWith("B") ? "B" : "A",
      s = side === "B" ? st.b : st.a,
      kind = side === "B" ? pr.b : pr.a,
      m = poseMeta(kind)[s.pose] || fail(kind + ":" + s.pose + ":" + side),
      q = e.at.startsWith("off") ? [m.off[0] + 2, m.off[1]] : m.tip;
    EV.push({
      ...e,
      tau: e.t,
      t0: e.t,
      fx0: e.t,
      hold: 0,
      pos: v3(spriteToWorld(q[0], q[1], s.x, 0, side === "B", pr.z + 0.1)),
    });
  });
  const gunEv = (kind, pose, x, z, flip, tf, extra = {}) => {
    const m = poseMeta(kind)[pose].tip;
    EV.push({
      kind: "gun",
      p: 0.5,
      tau: tf,
      t0: tf,
      fx0: tf,
      hold: 0,
      flip,
      pos: v3(spriteToWorld(m[0], m[1], x, 0, flip, z + 0.1)),
      ...extra,
    });
  };
  Object.values(battles).forEach((Bt) =>
    Bt.guns.forEach((g) =>
      g.fire.forEach((tf) => gunEv(g.kind, "fire", g.x, g.z, g.flip, tf, { bt: Bt.bt })),
    ),
  );
  volley.turk.forEach((g) =>
    g.fire.forEach((tf) => gunEv("turk", "fire", g.x, g.z, true, tf, { bt: "wof" })),
  );
  volley.portu.forEach((g) =>
    g.fire.forEach((tf) =>
      g.down && tf > g.down ? 0 : gunEv("portu", "fire", g.x, g.z, false, tf, { bt: "wof" }),
    ),
  );
  // the musket shot that kills the imam
  const muzzle = (() => {
    const m = poseMeta("portu").kfire.tip;
    return spriteToWorld(m[0], m[1], MUSK.x, 0, false, MUSK.z + 0.1);
  })();
  {
    const t0 = tOf(MUSK.fire);
    EV.push({
      kind: "gun",
      p: 1.0,
      tau: MUSK.fire,
      t0,
      fx0: fxOf(t0),
      hold: 0,
      duel: true,
      musket: true,
      pos: v3(muzzle),
      flip: false,
    });
  }
  const chest = EV.find((h) => h.kind === "shot").pos;
  const flashK = (h, t) =>
    t < h.t0
      ? 0
      : t < h.t0 + h.hold
        ? 1
        : Math.exp(-(t - h.t0 - h.hold) / (h.kind === "gun" ? (h.musket ? 0.16 : 0.05) : 0.07));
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
        shot: 26,
        whiff: 0,
        gun: h.musket ? 22 : 10,
      }[h.kind],
      nd = { shield: h.duel ? 16 : 5, ground: 34, shot: 16 }[h.kind] || 0,
      dir = h.flip ? -1 : 1;
    for (let j = 0; j < n; j++) {
      const a =
          h.kind === "gun"
            ? (dir > 0 ? 0 : Math.PI) + (h2(e, j, 1) - 0.5) * 0.6
            : h.kind === "shot"
              ? Math.PI + (h2(e, j, 1) - 0.5) * 1.6
              : h2(e, j, 1) * Math.PI * 2,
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
        c:
          h.kind === "shield"
            ? [0.32, 0.2, 0.1]
            : h.kind === "shot"
              ? [0.85, 0.82, 0.74]
              : [0.16, 0.12, 0.09],
      });
    }
    if (h.kind === "gun")
      for (let j = 0; j < (h.musket ? 18 : 12); j++)
        SM.push({ h, j, r: h2(e, j, 9), q: h2(e, j, 10) });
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
      o.s = s.h.kind === "shot" ? 0.03 : 0.05;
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
      const age = ageOf(s.h),
        life = s.h.musket ? 3.4 : 2.6;
      if (age < 0 || age > life) return void (o.a = 0);
      const u = eo(age / life),
        dir = s.h.flip ? -1 : 1;
      o.x = s.h.pos.x + dir * ((0.3 + s.r * 1.2) * u + 0.1);
      o.y = s.h.pos.y + u * (0.4 + s.q * 0.8);
      o.z = s.h.pos.z + (s.q - 0.5) * u;
      o.a = 0.42 * (1 - age / life) * Math.min(1, age * 12);
      o.s = 0.25 + u * 1.3;
      o.r = o.g = o.b = 0.8;
    },
    { soft: 1, blend: THREE.NormalBlending },
  );
  scene.add(gunSmoke);
  // the musket ball: a short bright streak from the muzzle to the imam, seen in slow motion
  const ball = particles(10, (i, t, o) => {
    const tau = tauOf(t),
      u = (tau - MUSK.fire) / (SHOT - MUSK.fire) - i * 0.035;
    if (!(t >= DUEL_T0 && t < DUEL_T1) || u < 0 || u > 1 || tau > SHOT) return void (o.a = 0);
    o.x = lerp(muzzle.x, chest.x, u);
    o.y = lerp(muzzle.y, chest.y, u);
    o.z = lerp(muzzle.z, chest.z, u);
    o.a = (1 - i / 10) * 1.6;
    o.s = 0.04 - i * 0.002;
    o.r = 3;
    o.g = 2.3;
    o.b = 1.2;
  });
  scene.add(ball);
  // dust: duel footfalls and impacts, melee arrivals, falls, the rout
  const DUE = [
    ...DUST.map(([tau, who]) => ({
      t0: tOf(tau),
      duel: true,
      fx0: fxOf(tOf(tau)),
      x: stateAt(who === "A" ? A : B, tau, who).x,
      z: Z[who],
      k: 0.8,
    })),
    ...EV.filter((h) => h.kind === "ground").map((h) => ({
      duel: true,
      fx0: h.fx0,
      x: h.pos.x,
      z: h.pos.z,
      k: 1.2,
    })),
    ...Object.values(battles).flatMap((Bt) => [
      ...Bt.pairs.map((pr) => ({
        fx0: pr.arrive,
        x: pr.x + (Bt.charger === "A" ? -0.62 : 0.62),
        z: pr.z,
        k: 1.0,
      })),
      ...Bt.pairs
        .filter((pr) => pr.downA || pr.downB)
        .map((pr) => ({
          fx0: (pr.downA || pr.downB) + 0.25,
          x: pr.x + (pr.downB ? 0.9 : -0.9),
          z: pr.z,
          k: 1.1,
        })),
    ]),
    ...volley.portu
      .filter((g) => g.down)
      .map((g) => ({ fx0: g.down + 0.3, x: g.x - 0.5, z: g.z, k: 0.9 })),
    ...fleeing.flatMap((p) =>
      [0, 0.35, 0.7, 1.05, 1.4].map((d) => ({
        fx0: p.t0 + d,
        x: fleeX(p, p.t0 + d),
        z: p.z,
        k: 1.3,
      })),
    ),
  ];
  function fleeX(p, t) {
    return p.x0 + Math.max(0, t - p.t0) * p.v;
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
  // the charges kick up a trail behind each runner
  const RUNNERS = Object.values(battles).flatMap((Bt) => [
    ...Bt.pairs.map((pr) => ({
      pos: (t) => (Bt.charger === "A" ? pairState(pr, t).a.x : pairState(pr, t).b.x),
      z: pr.z,
      live: (t) => t >= (Bt.bt === "wof" ? 60.2 : Bt.ch0) && t < pr.arrive,
      back: Bt.charger === "A" ? -1 : 1,
    })),
    ...Bt.extras.map((x) => ({
      pos: (t) => extraX(Bt, x, t),
      z: x.z,
      live: (t) => t >= Bt.ch0 && t < Bt.ch0 + (x.x1 > 5 ? 6.2 : 4.4) - 0.3,
      back: -1,
    })),
  ]);
  function extraX(Bt, x, t) {
    return lerp(x.x0, x.x1, eo(clamp((t - Bt.ch0) / (x.x1 > 5 ? 6.2 : 4.4))));
  }
  const TRAIL = 8;
  const trail = particles(
    RUNNERS.length * TRAIL,
    (i, t, o) => {
      const r = RUNNERS[Math.floor(i / TRAIL)],
        k = i % TRAIL,
        age = (t * 1.0 + k * (1.2 / TRAIL) + h2(i, 1, 2) * 0.1) % 1.2,
        te = t - age;
      if (!r.live(te)) return void (o.a = 0);
      const u = age / 1.2;
      o.x = r.pos(te) + r.back * (0.2 + u * 0.4);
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
  let camX = 0;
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
  scene.add(motes);
  const flashG = EV.map((h) => {
    const g = glow(h.kind === "gun" ? "#ffb060" : "#fff0c8", 1, 1.0);
    g.position.copy(h.pos);
    g.visible = false;
    scene.add(g);
    return g;
  });
  const MSK = EV.find((h) => h.musket);
  const flare = glow("#ffd8a0", 1, 1.2);
  flare.position.copy(MSK.pos);
  scene.add(flare);
  const hitL = new THREE.PointLight("#ffe6c0", 0, 9, 1.6);
  scene.add(hitL);

  // —— cameras: p/l are tracks over film time (or functions of it) ——
  const T = tOf;
  const headX = (t) => -6 + (t - MARCH.t0) * MARCH.speed;
  const ahm = { x: ahmadC.x, z: ahmadC.z };
  const ridgeCam = (t0, t1) => ({
    p: track([
      [t0, [HILL.x + 1.5, 0.7, HILL.z + 15]],
      [t1, [HILL.x + 0.6, 0.9, HILL.z + 11.5]],
    ]),
    l: track([
      [t0, [HILL.x, 4.9, HILL.z]],
      [t1, [HILL.x, 5.4, HILL.z]],
    ]),
    fov: 46,
    glow: [0.1, 0.06, -1],
  });
  const chargeCam = (t0, t1) => ({
    p: track([
      [t0, [-9.5, 3.4, 9.5]],
      [t1, [-2.8, 3.0, 9.0]],
    ]),
    l: track([
      [t0, [-7.0, 0.6, -4.0]],
      [t1, [0.2, 0.7, -3.6]],
    ]),
    fov: 48,
    glow: [0.4, 0.08, -1],
  });
  const meleeCam = (t0, t1) => ({
    p: track([
      [t0, [0.6, 7.8, 9.5]],
      [t1, [-1.6, 1.6, 3.6]],
    ]),
    l: track([
      [t0, [0.2, 0.4, -5.2]],
      [t1, [-2.5, 1.15, -2.2]],
    ]),
    fov: 46,
    ease: true,
    glow: [0.3, 0.08, -1],
  });
  const cams = {
    camp: {
      p: track([
        [11.0, [CAMP.x - 7.0, 1.9, CAMP.z + 11.5]],
        [16.0, [ahm.x - 1.6, 1.5, ahm.z + 8.0]],
        [21.8, [ahm.x - 0.5, 1.25, ahm.z + 5.6]],
      ]),
      l: track([
        [11.0, [CAMP.x - 0.6, 2.0, CAMP.z]],
        [16.0, [ahm.x - 0.3, 1.25, ahm.z]],
        [21.8, [ahm.x, 1.2, ahm.z]],
      ]),
      fov: 46,
      glow: [0.6, 0.1, -1],
    },
    skRidge: ridgeCam(21.8, 25.6),
    skCharge: chargeCam(25.6, 29.4),
    skMelee: meleeCam(29.4, 36.0),
    march: {
      p: (t) => {
        const u = eio(seg(t, 46.8, 55.4)),
          h = headX(t);
        return [h - lerp(3.0, 1.2, u), lerp(2.6, 1.25, u), lerp(10.5, 5.8, u)];
      },
      l: (t) => {
        const u = eio(seg(t, 46.8, 55.4)),
          h = headX(t);
        return [h - lerp(1.4, 0.1, u), lerp(0.9, 1.15, u), lerp(-1.8, -1.2, u)];
      },
      fov: 46,
      glow: [0.5, 0.12, -1],
    },
    // over the Ottoman gunners' shoulders at the Portuguese line, then the reverse
    wVolley1: {
      p: track([
        [55.4, [10.2, 1.6, 0.6]],
        [57.8, [9.2, 1.45, 0.2]],
      ]),
      l: track([
        [55.4, [-3.8, 0.9, -2.0]],
        [57.8, [-3.8, 0.85, -2.0]],
      ]),
      fov: 46,
      glow: [0.2, 0.05, -1],
    },
    wVolley2: {
      p: track([
        [57.8, [-10.2, 1.55, 0.7]],
        [60.2, [-9.2, 1.4, 0.3]],
      ]),
      l: track([
        [57.8, [3.8, 0.9, -2.0]],
        [60.2, [3.8, 0.85, -2.0]],
      ]),
      fov: 46,
      glow: [-0.3, 0.05, -1],
    },
    wMelee: {
      p: track([
        [60.2, [1.6, 4.4, 9.5]],
        [64.2, [-1.2, 1.5, 4.4]],
      ]),
      l: track([
        [60.2, [0.4, 0.4, -4.4]],
        [64.2, [-2.4, 1.05, -2.0]],
      ]),
      fov: 46,
      ease: true,
      glow: [0.2, 0.05, -1],
    },
    wCapture: {
      p: track([
        [64.2, [0.2, 1.35, 7.4]],
        [68.6, [0.4, 1.0, 5.6]],
      ]),
      l: track([
        [64.2, [0.6, 1.0, 0]],
        [68.6, [0.45, 0.85, 0]],
      ]),
      fov: 44,
      glow: [0.15, 0.04, -1],
    },
    wdRidge: ridgeCam(76.4, 80.6),
    wdCharge: chargeCam(80.6, 84.2),
    wdMelee: meleeCam(84.2, DUEL_T0),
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
        [T(5.95), [0.2, 0.75, 7.0]],
        [T(6.7), [-0.6, 0.85, 7.4]],
        [T(7.55), [-2.0, 0.95, 7.6]],
      ]),
      l: track([
        [T(5.95), [0.1, 1.4, 0]],
        [T(6.7), [-0.5, 1.3, -0.2]],
        [T(7.55), [-1.7, 1.05, -0.5]],
      ]),
      fov: 44,
    },
    dRun: {
      p: track([
        [T(7.55), [0.2, 0.7, 6.8]],
        [T(8.2), [0.25, 0.8, 5.6]],
      ]),
      l: track([
        [T(7.55), [0.1, 1.35, 0]],
        [T(8.2), [0.15, 1.3, 0]],
      ]),
      fov: 46,
    },
    dShot: {
      p: track([
        [T(8.2), [MUSK.x + 1.1, 0.75, MUSK.z + 3.4]],
        [T(SHOT), [MUSK.x + 1.25, 0.7, MUSK.z + 3.0]],
      ]),
      l: track([
        [T(8.2), [MUSK.x + 0.35, 0.78, MUSK.z]],
        [T(SHOT), [MUSK.x + 0.5, 0.75, MUSK.z]],
      ]),
      fov: 44,
    },
    dFall: {
      p: track([
        [T(SHOT), [1.55, 1.05, 3.7]],
        [T(9.2), [1.3, 0.9, 3.1]],
        [T(10.6), [1.2, 0.7, 2.9]],
      ]),
      l: track([
        [T(SHOT), [0.65, 1.05, -0.1]],
        [T(9.2), [0.8, 0.8, -0.1]],
        [T(10.6), [0.9, 0.5, -0.1]],
      ]),
      fov: 44,
    },
    dRout: {
      p: track([
        [T(10.6), [0.8, 1.0, 4.8]],
        [DUEL_T1, [2.2, 4.6, 12.5]],
      ]),
      l: track([
        [T(10.6), [0.9, 0.6, -0.1]],
        [DUEL_T1, [3.6, 0.8, -5.0]],
      ]),
      fov: 46,
      ease: true,
    },
    end: {
      p: track([
        [DUEL_T1 + 8.6, [1.9, 0.42, 1.9]],
        [DUEL_T1 + 13, [1.4, 0.9, 4.2]],
        [DUEL_T1 + 21.4, [0.2, 6.2, 17]],
      ]),
      l: track([
        [DUEL_T1 + 8.6, [1.15, 0.12, 0]],
        [DUEL_T1 + 13, [0.2, 0.6, -2.4]],
        [DUEL_T1 + 21.4, [-1.0, 2.4, -30]],
      ]),
      fov: 46,
      glow: [0.1, 0.04, -1],
    },
  };
  const hv = new THREE.Vector3(),
    focus = new THREE.Vector3(),
    mid = new THREE.Vector3(),
    _c = new THREE.Color(),
    _up = new THREE.Vector3(0, 1, 0);
  let lastBt = "";
  function setLook(bt) {
    if (bt === lastBt) return;
    lastBt = bt;
    const L = LOOK[bt] || LOOK.wd;
    SK.u.top.value.set(L.top);
    SK.u.mid.value.set(L.mid);
    SK.u.hor.value.set(L.hor);
    SK.u.moonCol.value.set(L.glow);
    sun.color.set(L.sun);
    sun.intensity = L.si;
    scene.fog.color.set(L.fog);
    scene.fog.density = L.fd;
    hemi.intensity = bt === "cap" ? 0.6 : bt === "wof" || bt === "end" ? 0.75 : 0.9;
    hemi.color.copy(_c.set(L.top).lerp(new THREE.Color("#c8d4f0"), 0.5));
    lake.visible = bt === "wd" || bt === "end";
    camp.visible = bt === "camp";
    wdFlags.visible = bt === "wd";
  }
  function update(t, shot, cam, post, renderer) {
    const duelOn = t >= DUEL_T0 && t < DUEL_T1,
      tau = duelOn ? tauOf(t) : t < DUEL_T0 ? 0 : 99;
    FXd = fxOf(t);
    TT0 = t;
    setLook(shot.bt);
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
    cam.fov = C.fov - (shot.id === "dShot" ? 3 * ss(seg(t, T(8.3), T(SHOT))) : 0);
    cam.updateProjectionMatrix();
    cam.lookAt(...L);
    camX = focus.x;

    // light follows the action
    sun.target.position.copy(focus).setY(0);
    const low = shot.bt === "wof" || shot.bt === "cap" || shot.bt === "end";
    // the sun stays on the camera's side, a little to its left, so faces are lit whichever way the camera looks
    hv.copy(cam.position)
      .sub(focus)
      .setY(0)
      .normalize()
      .applyAxisAngle(_up, -0.7)
      .multiplyScalar(30);
    sun.position
      .copy(focus)
      .add(hv)
      .setY(low ? 11 : 20);
    glowDir.set(...(C.glow || [0.3, 0.1, -1])).normalize();
    SK.u.moonDir.value.copy(glowDir);
    trees.forEach(
      (m) =>
        (m.rotation.y = Math.atan2(cam.position.x - m.position.x, cam.position.z - m.position.z)),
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
    if (camp.visible) {
      cfires.forEach(({ f, L: l, gl, i }) => {
        f.userData.update(t, cam, 1);
        l.intensity = 10 * flick(t, i * 3);
        gl.material.opacity = 0.7 * flick(t, i);
      });
    }
    campSmoke.visible = camp.visible;
    campSmoke.userData.update(t);

    all.forEach((f) => (f.root.visible = false));
    banner.visible = false;
    const show = (f, pose, x, z, air, flip, y = 0) => {
      f.root.visible = true;
      f.set(f.has(pose) ? pose : "guard", x, z, air, flip, cam);
      if (y) f.root.position.y = y;
    };
    const breathe = (f, i, a = "stand", b = "stand2") =>
      f.has(b) && Math.floor(t * 1.3 + i) % 2 ? b : a;
    const sid = shot.id;

    if (sid === "camp")
      campPeople.forEach((p) => {
        let pose = breathe(p.f, p.i);
        if (p.who === "ahmad" && t > 19.75) pose = "raise";
        show(p.f, pose, p.x, p.z, 0, p.flip);
      });
    if (sid === "skRidge" || sid === "wdRidge") {
      const Rd = ridges[shot.bt];
      Rd.line.forEach((r) => {
        const tr = Rd.raise + Math.abs(r.i - 7) * 0.07,
          up = r.f.has("raise") ? "raise" : "aim";
        show(r.f, t > tr ? up : breathe(r.f, r.i), r.x, r.z, 0, false, hillH(r.x, r.z));
      });
    }
    const Bt = battles[shot.bt];
    if (Bt && (/Charge|Melee/.test(sid) || (duelOn && shot.bt === "wd"))) {
      Bt.pairs.forEach((pr) => {
        if (duelOn && pr.z > -5) return;
        const st = pairState(pr, t);
        show(pr.FA, st.a.pose, st.a.x, pr.z, 0, st.a.flip);
        show(pr.FB, st.b.pose, st.b.x, pr.z, 0, st.b.flip);
      });
      if (!duelOn)
        Bt.extras.forEach((x, i) => {
          const px = extraX(Bt, x, t),
            moving = t < Bt.ch0 + (x.x1 > 5 ? 6.2 : 4.4) - 0.3;
          show(
            x.f,
            moving ? RUNC[Math.floor(t * 13 + i * 2) % 4] : breathe(x.f, i, "guard", "guard2"),
            px,
            x.z,
            0,
            false,
          );
        });
      Bt.guns.forEach((g) => {
        const firing = g.fire.some((tf) => t >= tf && t < tf + 0.14),
          gone = duelOn && t > ROUT;
        if (gone && g.kind === "turk") return;
        show(g.f, t < Bt.ch0 + 0.6 ? "stand" : firing ? "fire" : "aim", g.x, g.z, 0, g.flip);
      });
    }
    if (sid === "wVolley1" || sid === "wVolley2") {
      const fireOf = (g) => g.fire.some((tf) => t >= tf && t < tf + 0.14);
      volley.turk.forEach((g) => show(g.f, fireOf(g) ? "fire" : "aim", g.x, g.z, 0, true));
      volley.portu.forEach((g) => {
        if (g.down && t > g.down)
          show(
            g.f,
            t < g.down + 0.22 ? "hit" : "fall",
            g.x - eo(seg(t, g.down, g.down + 0.3)) * 0.4,
            g.z,
            0,
            false,
          );
        else show(g.f, fireOf(g) ? "fire" : "aim", g.x, g.z, 0, false);
      });
    }
    if (sid === "march") {
      const h = headX(t);
      marchers.forEach((m, i) => {
        const x = h + m.dx,
          pose = RUNC[Math.floor(t * 5.2 + (m.ph || 0) * 4) % 4];
        show(m.f, pose, x, m.z, 0, false);
        if (m.flag) {
          banner.visible = true;
          banner.position.set(
            x + 0.18,
            Math.abs(Math.sin(t * 5.2 * Math.PI * 0.5 + i)) * 0.03,
            m.z - 0.05,
          );
          banner.rotation.y = 0;
        }
      });
    }
    if (sid === "wCapture")
      capture.forEach((p, i) =>
        show(p.f, p.pose === "stand" ? breathe(p.f, i) : p.pose, p.x, p.z, 0, p.flip),
      );
    // the duel
    let hl = 0;
    if (duelOn) {
      const sa = stateAt(A, tau, "A"),
        sb = stateAt(B, tau, "B");
      show(tau < DISARM ? FA : FAn, sa.pose, sa.x, Z.A, sa.air, sa.flip);
      show(FB, sb.pose, sb.x, Z.B, sb.air, sb.flip);
      // the musketeer: runs in, kneels, aims, fires, then stands
      {
        const [r0, r1] = MUSK.run;
        if (tau > r0) {
          const x = lerp(MUSK.x0, MUSK.x, eo(clamp((tau - r0) / (r1 - r0))));
          const pose =
            tau < r1
              ? RUNC[Math.floor(tau * 13) % 4]
              : tau >= MUSK.fire && tau < MUSK.fire + 0.06
                ? "kfire"
                : tau > 9.7
                  ? "stand"
                  : "kaim";
          show(FM, pose, x, MUSK.z, 0, false);
        }
      }
      mid.set((sa.x + sb.x) / 2, 1.15, 0);
      fill.position
        .copy(mid)
        .add(hv.copy(cam.position).sub(mid).setY(0).normalize().multiplyScalar(2.6));
      fill.position.y = 2.0;
      fill.intensity = 4;
      fleeing.forEach((p) => {
        if (t < p.t0 || t > p.t0 + 4.5) return;
        show(p.f, RUNC[Math.floor(t * 13 + p.z * 5) % 4], fleeX(p, t), p.z, 0, false);
      });
    } else fill.intensity = 0;
    if (sid === "end") endPeople.forEach((p, i) => show(p.f, breathe(p.f, i), p.x, p.z, 0, false));

    // the warrior's shield torn away at DISARM: up and back, one bounce, settles flat
    const yaw = (m) => Math.atan2(cam.position.x - m.position.x, cam.position.z - m.position.z);
    {
      const tt = tau - DISARM,
        on = (duelOn && tt >= 0) || sid === "end";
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
        const yw = Math.atan2(cam.position.x - x, cam.position.z - z);
        shM.rotation.set((-flat * Math.PI) / 2, yw * (1 - flat), spin * (1 - flat), "YXZ");
      }
    }
    // the imam's sword leaves his hand as the ball strikes; it lands in the grass
    {
      const tt = tau - SHOT - 0.04,
        on = (duelOn && tt > 0) || sid === "end";
      swM.visible = on;
      if (on) {
        const u = Math.min(tt, 0.7);
        swM.position.set(
          sword0.x + 1.5 * u,
          Math.max(0.06, sword0.y + 2.4 * u - 9.8 * u * u * 0.8),
          sword0.z - 0.3 * u,
        );
        swM.rotation.set(0, yaw(swM), tt < 0.7 ? u * 14 : 0.12);
      }
    }
    // flashes and the impact light
    EV.forEach((h, i) => {
      const live = h.duel ? duelOn : Math.abs(t - h.t0) < 1 && (!h.bt || h.bt === shot.bt);
      const k = !live || h.kind === "whiff" ? 0 : flashK(h, t);
      flashG[i].visible = k > 0.01;
      if (k <= 0.01) return;
      const pw = h.kind === "gun" ? 0.9 : Math.min(1, h.p);
      flashG[i].material.opacity = k * pw * 0.55;
      flashG[i].scale.setScalar(
        (h.kind === "gun" ? (h.musket ? 1.3 : 0.9) : 0.35 + h.p * 0.45) * (1 + (1 - k) * 0.6),
      );
      if (k * pw > hl) {
        hl = k * pw;
        hitL.position
          .copy(h.pos)
          .add(hv.copy(cam.position).sub(h.pos).normalize().multiplyScalar(1.2));
      }
    });
    hitL.intensity = hl * 6;
    {
      const k = duelOn ? flashK(MSK, t) : 0;
      flare.visible = k > 0.01;
      flare.scale.set(5 * k + 0.4, 0.1 + 0.08 * k, 1);
      flare.material.opacity = k * 0.7;
    }
    sparks.userData.update(t);
    debris.userData.update(t);
    gunSmoke.userData.update(t);
    ball.userData.update(t);
    dust.userData.update(t);
    trail.userData.update(t);
    motes.userData.update(t);

    // grade: the musket shot goes cool and quiet in slow motion
    const slow = duelOn ? ss(seg(t, T(8.3), T(8.34))) * (1 - ss(seg(t, T(8.9), T(9.7)))) : 0;
    const warm = { wof: 0.3, cap: 0.34, end: 0.28, wd: 0.12, march: 0.1 }[shot.bt] ?? 0.2;
    const V = post.vig.uniforms;
    V.sat.value = 1.02 - slow * 0.32;
    V.amt.value = (shot.bt === "cap" ? 0.75 : 0.6) + slow * 0.25;
    V.warm.value = warm - slow * 0.14;
    renderer.toneMappingExposure = (shot.bt === "cap" ? 1.06 : 1.12) - slow * 0.15 + hl * 0.05;
    post.bloom.strength = 0.5 + hl * 0.12 + (shot.bt === "cap" ? 0.15 : 0);
    let fp = focus;
    if (duelOn)
      fp = sid === "dShot" ? hv.set(MUSK.x + 0.3, 0.8, MUSK.z) : sid === "dRout" ? focus : mid;
    if (sid === "camp" && t > 15.4) fp = hv.set(ahm.x, 1.1, ahm.z);
    if (sid === "wVolley1") fp = hv.set(3.9, 1.0, -1.6);
    if (sid === "wVolley2") fp = hv.set(-3.9, 1.0, -1.6);
    if (sid === "march") fp = hv.set(headX(t), 1.0, gamaM.z);
    post.dof.focus = cam.position.distanceTo(fp);
    post.dof.aper = 110;
    post.dof.maxCoc = 18;
    hero.copy(fp);

    // name plates
    const tags = [];
    const tag = (text, sub, pos, a, b, tx, ty, col) =>
      tags.push({
        text,
        sub,
        pos,
        k: ss(seg(t, a, a + 0.5)) * (1 - ss(seg(t, b - 0.4, b))),
        tx,
        ty,
        col,
      });
    if (sid === "camp")
      tag(
        "AHMAD IBN IBRAHIM",
        "imam of Adal",
        new THREE.Vector3(ahm.x + 0.1, 1.95, ahm.z),
        12.2,
        15.9,
        540,
        470,
        "#9ad0a0",
      );
    if (sid === "march")
      tag(
        "CRISTÓVÃO DA GAMA",
        "Portuguese captain",
        new THREE.Vector3(headX(t), 2.0, gamaM.z),
        49.8,
        53.8,
        560,
        520,
      );
    if (sid === "wdRidge") {
      const g = ridges.wd.line[7];
      tag(
        "GELAWDEWOS",
        "emperor of Ethiopia",
        new THREE.Vector3(g.x, hillH(g.x, g.z) + 2.0, g.z),
        77.3,
        80.4,
        540,
        520,
        "#f2c46a",
      );
    }
    if (sid === "dEst") {
      const sa = stateAt(A, tau, "A"),
        sb = stateAt(B, tau, "B");
      tag(
        "AN IMPERIAL WARRIOR",
        "Gelawdewos's army",
        new THREE.Vector3(sa.x, 2.0, Z.A),
        90.0,
        shot.b,
        300,
        420,
        "#f2a46a",
      );
      tag(
        "IMAM AHMAD",
        "Gurey · Gragn",
        new THREE.Vector3(sb.x, 2.05, Z.B),
        90.4,
        shot.b,
        760,
        600,
        "#9ad0a0",
      );
    }
    if (sid === "wCapture")
      tag("WOFLA, 1542", "", new THREE.Vector3(-0.1, 1.2, 0), 64.6, 66.6, 540, 470);
    return { hits: duelOn ? EV.filter((h) => h.duel) : [], tags };
  }
  const hero = new THREE.Vector3();
  return {
    scene,
    update,
    hero: () => hero,
    tilt: (shot) => ({ w: /Melee|Volley/.test(shot.id) ? 0.16 : 0.2 }),
    EV,
  };
}
