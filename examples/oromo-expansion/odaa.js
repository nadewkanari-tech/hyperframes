// The odaa: a great sycamore fig on a highland meadow, where the gadaa assembly meets. At dawn the Abba Gadaa raises
// the bokkuu and the new age-set lifts its spears; at dusk (the end) Oromo and Abyssinian figures share its shade.
import * as THREE from "three";
import { PX, ramp, h2, fbm, texOf, ground, billboard, glow, mulberry } from "./px.js";
import { mat, mesh, ridge, fire } from "./kit.js";
import { sky, particles, flick } from "./fx.js";
import { tukul, smokeFn, pmats } from "./props.js";
import { makeFighter } from "./fighters.js";
import { clamp, seg, eio, track } from "/core/lib.js";

function leafTex(seed) {
  const w = 56,
    h = 44,
    P = new PX(w, h),
    L = ramp(["#16240e", "#24381a", "#34501e", "#486a26", "#62862e", "#80a03a"]);
  P.fill((x, y) => {
    const dx = (x - w / 2) / (w / 2),
      dy = (y - h * 0.55) / (h * 0.5),
      r = dx * dx + dy * dy,
      n = fbm(x * 0.35, y * 0.35, seed);
    if (r > 1 - (n - 0.5) * 0.9 || h2(x, y, seed) > 0.97) return null;
    return L(
      0.85 - (dy + 1) * 0.32 - dx * 0.1 + (fbm(x * 0.9, y * 0.9, seed + 3) - 0.5) * 0.5,
      x,
      y,
    );
  });
  P.outline(0.25, [8, 14, 6]);
  return texOf(P.done());
}
function barkMat() {
  const P = new PX(48, 96),
    R = ramp(["#1a120c", "#2a1e14", "#3e2c1e", "#54402a", "#6a5236"]);
  P.fill((x, y) =>
    R(0.4 + (fbm(x * 0.4, y * 0.05, 4) - 0.5) * 0.9 + (x % 7 === 0 ? -0.15 : 0), x, y),
  );
  return mat(P.done());
}

export function buildOdaa() {
  const scene = new THREE.Scene();
  pmats();
  scene.fog = new THREE.FogExp2("#c08a70", 0.014);
  const sunDir = new THREE.Vector3(-0.8, 0.12, -1).normalize();
  const SK = sky({
    top: "#1c2850",
    mid: "#7a6a8a",
    hor: "#f2a868",
    moonDir: sunDir,
    moonCol: "#ffd8a0",
    moonI: 1.4,
  });
  scene.add(SK.mesh);
  const sun = new THREE.DirectionalLight("#ffb878", 2.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {
    left: -18,
    right: 18,
    top: 18,
    bottom: -18,
    near: 1,
    far: 120,
  });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.02;
  scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight("#8a96c4", "#3a2618", 1.0);
  scene.add(hemi);
  const fillL = new THREE.DirectionalLight("#9fb0e0", 0.35);
  fillL.position.set(6, 6, 12);
  scene.add(fillL);

  // meadow
  const gnd = mesh(
    new THREE.PlaneGeometry(160, 160).rotateX(-Math.PI / 2),
    mat(
      ground(256, 256, {
        seed: 21,
        grass: ["#1a2410", "#2a3a16", "#3e5220", "#58682a", "#7a8038"],
        dirt: ["#2a1e12", "#43321e", "#5e4a2c", "#7a6440"],
        mask: (u, v) => 1 - clamp(1 - Math.hypot(u - 0.5, v - 0.5) * 9) * 0.9,
      }),
    ),
    { cast: false },
  );
  scene.add(gnd);
  [
    [-60, -90, 300, 26, "#3a2a40", 3],
    [50, -130, 380, 40, "#2e2238", 8],
    [-10, -190, 520, 60, "#241c30", 12],
  ].forEach(([x, z, w, h, c, s]) => {
    const r = ridge(w, h, c, s, { ppm: 1.6 });
    r.position.set(x, -1, z);
    scene.add(r);
  });

  // —— the odaa tree ——
  const tree = new THREE.Group();
  tree.position.set(0, 0, -2.6);
  scene.add(tree);
  const bark = barkMat();
  const trunk = mesh(new THREE.CylinderGeometry(0.75, 1.25, 3.6, 10, 3).translate(0, 1.8, 0), bark);
  tree.add(trunk);
  const R = mulberry(5);
  const limbs = [];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + R() * 0.5,
      len = 3.2 + R() * 1.8,
      tilt = 0.75 + R() * 0.35;
    const l = mesh(new THREE.CylinderGeometry(0.1, 0.3, len, 6).translate(0, len / 2, 0), bark);
    l.position.set(0, 3.2, 0);
    l.rotation.set(Math.sin(a) * tilt, 0, -Math.cos(a) * tilt, "XZY");
    tree.add(l);
    limbs.push(l);
  }
  // roots flaring at the foot
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3,
      r = mesh(new THREE.CylinderGeometry(0.08, 0.35, 1.8, 6).translate(0, 0.9, 0), bark);
    r.position.set(Math.cos(a) * 0.9, 0, Math.sin(a) * 0.9);
    r.rotation.set(Math.sin(a) * 1.2, 0, -Math.cos(a) * 1.2, "XZY");
    tree.add(r);
  }
  const LT = [leafTex(1), leafTex(2), leafTex(3)],
    leaves = [];
  for (let i = 0; i < 46; i++) {
    const a = R() * Math.PI * 2,
      r = Math.sqrt(R()),
      x = Math.cos(a) * r * 6.4,
      z = Math.sin(a) * r * 4.2,
      y = 6.0 + (1 - r * r) * 2.4 + (R() - 0.5) * 0.8,
      s = 2.4 + R() * 1.4;
    const m = billboard(LT[i % 3], s * 1.27, s, { ax: 0.5, ay: 0.5 });
    m.position.set(x, y, z);
    tree.add(m);
    leaves.push({ m, ph: R() * 6 });
  }

  // a homestead behind: tukuls, a cooking fire
  [
    [-13, -18, 2.0, 0],
    [-8, -22, 1.8, 1],
    [11, -20, 2.1, 0],
    [16, -26, 1.9, 1],
  ].forEach(([x, z, r, k]) => {
    const t = tukul(r, { mud2: k === 1, lit: true });
    t.position.set(x, 0, z);
    t.rotation.y = Math.atan2(-x, 20 - z);
    scene.add(t);
  });
  const smoke = particles(
    24,
    smokeFn(-10.5, 0.6, -15, { rise: 7, drift: 0.4, w: 0.6, s0: 0.4, s1: 2.2, a: 0.22, c: 0.4 }),
    {
      soft: 1,
      blend: THREE.NormalBlending,
    },
  );
  scene.add(smoke);
  const camp = fire(0.9, { seed: 4, i: 2.4 });
  camp.position.set(-10.5, 0, -15);
  scene.add(camp);
  const campL = new THREE.PointLight("#ff8a3a", 0, 12, 1.8);
  campL.position.set(-10.5, 1.2, -14.4);
  scene.add(campL);
  // pollen / dust motes in the light
  const motes = particles(80, (i, t, o) => {
    o.x = (h2(i, 1, 6) - 0.5) * 16 + Math.sin(t * 0.3 + i) * 0.6;
    o.y = 0.4 + h2(i, 2, 6) * 6 + Math.sin(t * 0.4 + i * 2) * 0.3;
    o.z = (h2(i, 3, 6) - 0.5) * 10 + 1;
    o.a = (0.4 + 0.4 * Math.sin(t * 1.3 + i)) * 0.5;
    o.s = 0.03;
    o.r = 1.6;
    o.g = 1.25;
    o.b = 0.8;
  });
  scene.add(motes);
  const sunG = glow("#ffcf8a", 60, 0.7);
  scene.add(sunG);

  // —— the assembly (dawn) ——
  const people = [];
  const add = (kind, x, z, pose, flip, o = {}) => {
    const f = makeFighter(kind);
    scene.add(f.root);
    const p = { f, kind, x, z, pose, flip, ...o };
    people.push(p);
    return p;
  };
  add("elder", 0.0, 0.6, "stand", false, { who: "gadaa", scene: "odaa" });
  [
    [-1.6, 1.3, false, "elderB"],
    [-2.8, 0.4, false, "elder"],
    [-3.6, -0.8, false, "elderB"],
    [1.6, 1.3, true, "elder"],
    [2.8, 0.4, true, "elderB"],
    [3.6, -0.8, true, "elder"],
  ].forEach(([x, z, flip, k], i) => add(k, x, z, "sit", flip, { scene: "odaa", i }));
  for (let i = 0; i < 12; i++) {
    const x = -5.4 + i * 0.98 + (h2(i, 1, 8) - 0.5) * 0.3,
      z = -4.6 - Math.abs(x) * 0.3 - (i % 2) * 0.7;
    add(i === 5 ? "duula" : "oromo", x, z, "stand", x > 0, { scene: "odaa", warrior: true, i });
  }
  // —— the shared shade (dusk, the end) ——
  [
    ["elder", -1.4, 0.8, "sit", false],
    ["elderB", 1.4, 0.8, "sit", true],
    ["oromo", -2.5, -0.2, "stand", false],
    ["aby", 2.5, -0.2, "stand", true],
    ["monk", 0.2, -0.6, "stand", false],
    ["oromo", -3.8, -1.6, "stand", false],
    ["aby", 3.6, -1.8, "stand", true],
    ["duula", -0.9, -3.4, "stand", false],
    ["gunner", 1.2, -3.6, "stand", true],
    ["elder", 0, 1.8, "sit", false],
  ].forEach(([k, x, z, pose, flip], i) => add(k, x, z, pose, flip, { scene: "end", i }));

  // —— cameras ——
  const cams = {
    odaa: {
      p: track([
        [19.6, [1.2, 0.9, 22.0]],
        [23.2, [0.4, 1.3, 12.6]],
        [27.0, [-0.6, 1.8, 10.6]],
      ]),
      l: track([
        [19.6, [0, 5.0, -2]],
        [23.2, [0, 2.7, -1]],
        [27.0, [0, 2.3, -1.5]],
      ]),
      fov: 46,
    },
    end: {
      p: track([
        [71.0, [0.6, 1.2, 7.6]],
        [78.0, [0.0, 1.6, 10.5]],
        [86.0, [0.0, 7.5, 24.0]],
      ]),
      l: track([
        [71.0, [0, 1.6, -0.6]],
        [78.0, [0, 2.6, -1.2]],
        [86.0, [0, 4.6, -3]],
      ]),
      fov: 46,
    },
  };
  const look = new THREE.Vector3(),
    hv = new THREE.Vector3();
  function update(t, shot, cam, post, renderer) {
    const C = cams[shot.id],
      dusk = shot.id === "end";
    const tc = shot.a + eio(seg(t, shot.a, shot.b)) * (shot.b - shot.a);
    cam.position.set(...C.p(tc));
    look.set(...C.l(tc));
    cam.fov = C.fov;
    cam.updateProjectionMatrix();
    cam.lookAt(look);

    // light: dawn sun low behind-left; dusk sun low behind-right, redder
    sunDir.set(dusk ? 0.6 : -0.5, dusk ? 0.07 : 0.1 + seg(t, 19.6, 27) * 0.04, -1).normalize(); // the glow in the sky
    sun.position.set(dusk ? 40 : -40, dusk ? 14 : 18, 34); // the light on the figures, from the side
    sun.color.set(dusk ? "#ff9a60" : "#ffb878");
    sun.intensity = dusk ? 2.2 : 2.6;
    SK.u.moonDir.value.copy(sunDir);
    SK.u.top.value.set(dusk ? "#141a3a" : "#1c2850");
    SK.u.mid.value.set(dusk ? "#5a3a5e" : "#7a6a8a");
    SK.u.hor.value.set(dusk ? "#e8784a" : "#f2a868");
    scene.fog.color.set(dusk ? "#8a5a5a" : "#c08a70");
    sunG.position.copy(cam.position).add(hv.copy(sunDir).multiplyScalar(300));
    hemi.intensity = dusk ? 0.8 : 1.0;
    campL.intensity = dusk ? 14 * flick(t, 2) : 0;
    camp.visible = dusk;
    camp.userData.update(t, cam, 1);
    smoke.userData.update(t);
    motes.userData.update(t);
    leaves.forEach(({ m, ph }) => {
      m.rotation.y = Math.atan2(
        cam.position.x - m.position.x,
        cam.position.z - (m.position.z - 2.6),
      );
      m.rotation.z = Math.sin(t * 0.8 + ph) * 0.03;
    });

    // people
    const raise = 21.6, // Abba Gadaa lifts the bokkuu
      spears = 23.9; // the age-set answers
    people.forEach((p) => {
      const on = p.scene === shot.id;
      p.f.root.visible = on;
      if (!on) return;
      let pose = p.pose;
      if (p.who === "gadaa")
        pose =
          t > raise ? (t > 25.6 ? "bless" : "raise") : Math.floor(t * 1.2) % 2 ? "stand2" : "stand";
      else if (p.warrior) {
        const tr = spears + p.i * 0.06;
        pose = t > tr ? "raise" : Math.floor(t * 1.3 + p.i) % 2 ? "stand2" : "stand";
      } else if (pose === "stand") pose = Math.floor(t * 1.2 + (p.i ?? 0)) % 2 ? "stand2" : "stand";
      if (!p.f.has(pose)) pose = p.pose;
      p.f.set(pose, p.x, p.z, 0, p.flip, cam);
    });

    const Vg = post.vig.uniforms;
    Vg.sat.value = 1.05;
    Vg.amt.value = 0.6;
    Vg.warm.value = dusk ? 0.3 : 0.22;
    renderer.toneMappingExposure = dusk ? 1.0 : 1.1;
    post.bloom.strength = 0.5;
    post.dof.focus = cam.position.distanceTo(look);
    post.dof.aper = 90;
    post.dof.maxCoc = 16;
    const tags = [];
    return { tags, hits: [] };
  }
  return { scene, update, hero: () => look, tilt: () => ({ w: 0.22 }) };
}
