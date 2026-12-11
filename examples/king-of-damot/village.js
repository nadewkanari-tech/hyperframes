// Set 2 — a Shewan village at night (18–39): Damot's warriors burst in with torches, take a priest's wife captive;
// the hush; the archangel comes down on the downbeat at 30.0, the raiders scatter, she is freed.
import * as THREE from "three";
import { h2, ground, billboard, glow, mulberry } from "./px.js";
import { mat, mesh, mats, fire, ridge } from "./kit.js";
import { sky, stars, particles, beamCard, flick } from "./fx.js";
import { tukul, pmats, treeTex, smokeFn } from "./props.js";
import { makeChar, makeAngel } from "./chars.js";
import { T } from "./story.js";
import { clamp, seg, ss, eo, eio, lerp, track } from "/core/lib.js";

export function buildVillage() {
  const scene = new THREE.Scene(),
    PM = pmats();
  scene.fog = new THREE.FogExp2("#141c34", 0.022);
  const SK = sky({
    moonDir: new THREE.Vector3(0.5, 0.32, -1),
    top: "#040612",
    mid: "#0e1a38",
    hor: "#253a5c",
  });
  scene.add(SK.mesh);
  const ST = stars(900, 8);
  scene.add(ST);
  const moon = new THREE.DirectionalLight("#8aa4e0", 1.0);
  moon.position.set(24, 30, -30);
  moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048);
  Object.assign(moon.shadow.camera, {
    left: -30,
    right: 30,
    top: 30,
    bottom: -30,
    near: 1,
    far: 120,
  });
  moon.shadow.bias = -0.0006;
  moon.shadow.normalBias = 0.02;
  scene.add(moon, moon.target);
  const hemi = new THREE.HemisphereLight("#3a4c7a", "#0c0a10", 0.85);
  scene.add(hemi);

  // —— Ground: trodden earth in the village, grass beyond ——
  const gm = mat(
    ground(192, 192, { seed: 21, mask: (u, v) => Math.min(1, Math.hypot(u - 0.5, v - 0.5) * 1.6) }),
  );
  const gnd = mesh(new THREE.PlaneGeometry(90, 90, 1, 1).rotateX(-Math.PI / 2), gm, {
    cast: false,
  });
  scene.add(gnd);
  // a low rise behind the village
  const hill = mesh(
    new THREE.SphereGeometry(30, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2)
      .scale(1.6, 0.22, 1)
      .translate(0, -1.2, -34),
    mat(ground(192, 192, { seed: 5, mask: () => 1 })),
    { cast: false },
  );
  scene.add(hill);
  [
    [-120, -170, 420, 46, "#121c32", 4],
    [60, -210, 520, 70, "#0e172b", 9],
    [-10, -260, 700, 96, "#0b1324", 13],
  ].forEach(([x, z, w, h, c, s]) => {
    const r = ridge(w, h, c, s, { ppm: 1.6 });
    r.position.set(x, -1, z);
    scene.add(r);
  });

  // —— Tukuls, the church, fences, trees ——
  const R = mulberry(5);
  const put = (x, z, r, o = {}) => {
    const t = tukul(r, o);
    t.position.set(x, 0, z);
    t.rotation.y = o.ry ?? 0;
    scene.add(t);
    return t;
  };
  put(4.5, -2.4, 2.0, { lit: true });
  put(-2.6, -4.2, 2.2, { lit: true, ry: 0.4 });
  put(-9.2, -3.6, 1.9, { mud2: true, ry: -0.3 });
  put(11, -5.2, 2.1, { ry: 0.2 });
  put(-6, -11, 2, { dark: true });
  put(8, -12.5, 1.8, { mud2: true });
  put(1.5, -15, 2.8, { cross: true, mud2: true, lit: true });
  const doorL = [
    [4.5, 1.0, 0.2],
    [-2.6, 1.0, -1.6],
  ].map(([x, y, z]) => {
    const L = new THREE.PointLight("#ff9a4a", 4, 6, 2);
    L.position.set(x, y, z);
    scene.add(L);
    return L;
  });
  // brush fences
  const fence = (x0, z0, x1, z1) => {
    const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.22);
    for (let i = 0; i < n; i++) {
      const u = i / n,
        h = 0.7 + h2(i, 1, 3) * 0.4,
        s = mesh(new THREE.CylinderGeometry(0.03, 0.05, h, 4).translate(0, h / 2, 0), mats().beam);
      s.position.set(lerp(x0, x1, u), 0, lerp(z0, z1, u));
      s.rotation.z = (h2(i, 2, 3) - 0.5) * 0.5;
      scene.add(s);
    }
  };
  fence(-14, -7, -11, -1.5);
  fence(7.5, -0.6, 13.5, -1.4);
  fence(13.5, -1.4, 15, -8);
  const TT = [treeTex(0), treeTex(1)],
    trees = [];
  [
    [-17, -9, 1],
    [16, -10, 1],
    [-13, -18, 0],
    [12, -20, 0],
    [19, -15, 1],
    [-21, -14, 1],
    [-4, -22, 0],
    [24, -6, 0],
    [-24, -4, 1],
  ].forEach(([x, z, k]) => {
    const tt = TT[k],
      s = (k ? 0.26 : 0.22) * (0.9 + R() * 0.3),
      m = billboard(tt.t, tt.w * s, tt.h * s);
    m.position.set(x, 0, z);
    scene.add(m);
    trees.push(m);
  });
  // stones and pots by the doors
  for (let i = 0; i < 12; i++) {
    const r = 0.1 + R() * 0.18,
      s = mesh(new THREE.DodecahedronGeometry(r, 0).translate(0, r * 0.6, 0), PM.stone);
    s.position.set(-12 + R() * 26, 0, -1.6 + R() * 1.2);
    scene.add(s);
  }
  const pot = (x, z, s) => {
    const g = new THREE.SphereGeometry(0.28 * s, 10, 8);
    g.scale(1, 1.15, 1);
    g.translate(0, 0.3 * s, 0);
    const m = mesh(g, PM.mud2);
    m.position.set(x, 0, z);
    scene.add(m);
  };
  pot(6.6, -0.6, 1);
  pot(7.1, -0.3, 0.75);
  pot(-0.6, -1.8, 0.9);

  // —— Roof fire on the burning hut ——
  const roofF = [
    [-2.6, 3.1, -3.1, 1.6, 0],
    [-3.4, 2.7, -3.6, 1.2, 1],
    [-1.8, 2.6, -3.4, 1.3, 2],
    [-2.6, 3.7, -4.0, 1.0, 3],
  ].map(([x, y, z, s, i]) => {
    const f = fire(s, { seed: i * 2 });
    f.position.set(x, y, z);
    scene.add(f);
    return f;
  });
  const roofL = new THREE.PointLight("#ff7a2a", 0, 18, 2);
  roofL.position.set(-2.4, 4.2, -1.8);
  roofL.castShadow = true;
  roofL.shadow.mapSize.set(1024, 1024);
  roofL.shadow.bias = -0.004;
  scene.add(roofL);
  const roofG = glow("#ff8a3a", 7, 1.1);
  roofG.position.set(-2.6, 3.6, -3.4);
  scene.add(roofG);
  const smoke = particles(
    40,
    smokeFn(-2.6, 4.4, -4.2, { rise: 7, drift: 0.6, w: 1.4, s0: 0.5, s1: 2.6, a: 0.4, c: 0.14 }),
    { soft: 1, blend: THREE.NormalBlending },
  );
  scene.add(smoke);
  const embers = particles(50, (i, t, o) => {
    const ph = (t * 0.45 + h2(i, 1, 2)) % 1;
    o.x = -2.6 + (h2(i, 2, 2) - 0.5) * 2.4 + Math.sin(t * 2 + i) * 0.3 * ph;
    o.y = 3 + ph * 5;
    o.z = -3.6 + (h2(i, 3, 2) - 0.5) * 1.6;
    o.a = (1 - ph) * 1.5;
    o.s = 0.045;
    o.r = 3;
    o.g = 1.3;
    o.b = 0.35;
  });
  scene.add(embers);

  // —— People ——
  const woman = makeChar("woman");
  scene.add(woman.root);
  const raiders = [
    ["raider", "raider", -14.5, 1.0, 18.3, 3.4, "run", 3.4],
    ["raider", "raider2", -15.5, 1.9, 18.6, 3.1, "run", -1.6],
    ["raider", "raider2", -15, 0.5, 19.0, 2.4, "walk", 1.3],
    ["raider", "raider", -16.5, 2.3, 19.4, 3.2, "run", -4.4],
    ["raider", "raider", -16, 1.3, 19.8, 2.4, "walk", -0.6],
  ].map(([k, c, x0, z, t0, sp, gait, xs], i) => ({
    ch: makeChar(k, c),
    x0,
    z,
    t0,
    sp,
    gait,
    xs,
    i,
  }));
  raiders.forEach((r) => scene.add(r.ch.root));
  const torchL = raiders
    .filter((r) => r.gait === "run")
    .map((r, i) => {
      const L = new THREE.PointLight("#ff8a3a", 0, 9, 2);
      if (i === 0) {
        L.castShadow = true;
        L.shadow.mapSize.set(1024, 1024);
        L.shadow.bias = -0.004;
        L.shadow.camera.near = 0.05;
      }
      scene.add(L);
      return { r, L };
    });

  // —— The archangel ——
  const ANG = makeAngel();
  scene.add(ANG.root);
  const angL = new THREE.PointLight("#ffe2a0", 0, 22, 1.6);
  angL.castShadow = true;
  angL.shadow.mapSize.set(1024, 1024);
  angL.shadow.bias = -0.004;
  scene.add(angL);
  const angG = glow("#fff0c0", 7, 1.2);
  scene.add(angG);
  const halo2 = glow("#ffd890", 16, 0.6);
  scene.add(halo2);
  const beams = [0, 1, 2].map((i) => {
    const b = beamCard(46, 1.4 + i * 0.8, 4 + i * 2.5, "#ffe6b0", { k: 0.5, fall: 1.4 });
    scene.add(b);
    return b;
  });
  const ringG = glow("#ffd890", 6, 0.8);
  ringG.material.depthTest = true;
  scene.add(ringG);
  const feathers = particles(36, (i, t, o) => {
    const t0 = T.angel + 0.2 + h2(i, 4, 6) * 2.5,
      u = t - t0;
    o.a = u > 0 ? clamp(1 - u / 5) * 1.4 : 0;
    o.x = 2.2 + (h2(i, 1, 6) - 0.5) * 5 + Math.sin(u * 1.6 + i) * 0.5;
    o.y = Math.max(0.05, 4.6 - u * 0.75 + Math.sin(u * 2.3 + i) * 0.15);
    o.z = -0.6 + (h2(i, 2, 6) - 0.5) * 3;
    o.s = 0.05;
    o.r = 1.6;
    o.g = 1.5;
    o.b = 1.3;
  });
  scene.add(feathers);
  const motes = particles(
    80,
    (i, t, o) => {
      const ph = (t * 0.12 + h2(i, 5, 7)) % 1;
      o.x = 2.2 + (h2(i, 1, 7) - 0.5) * 7;
      o.y = ph * 7;
      o.z = -0.8 + (h2(i, 2, 7) - 0.5) * 5;
      o.a = Math.sin(ph * Math.PI) * 0.7;
      o.s = 0.04;
      o.r = 1.6;
      o.g = 1.3;
      o.b = 0.7;
    },
    { soft: 1 },
  );
  scene.add(motes);
  const fill = new THREE.PointLight("#ffc89a", 4, 9, 1.6);
  scene.add(fill);

  const W0 = new THREE.Vector3(4.7, 0, 1.0);
  const cams = {
    raid: {
      p: track([
        [18, [-12.5, 2.6, 8.6]],
        [22, [-4.6, 2.4, 8.2]],
        [26, [2.2, 2.2, 7.4]],
        [30, [3.0, 2.1, 6.8]],
      ]),
      l: track([
        [18, [-11.5, 1.2, 0.6]],
        [22, [-3, 1.15, 0.6]],
        [26, [3.4, 1.1, 0.6]],
        [30, [3.8, 1.15, 0.6]],
      ]),
      fov: 34,
    },
    angel: {
      p: track([
        [30, [8.0, 0.8, 7.6]],
        [34, [7.4, 0.9, 6.8]],
        [39, [6.8, 1.4, 6.0]],
      ]),
      l: track([
        [30, [3.0, 2.7, -0.4]],
        [34, [3.1, 2.7, -0.4]],
        [39, [2.6, 4.2, -0.6]],
      ]),
      fov: 40,
    },
  };
  const hv = new THREE.Vector3();
  let heroP = null;
  function update(t, shot, cam, post, renderer) {
    const C = cams[shot.id] || cams.raid;
    cam.position.set(...C.p(t));
    cam.fov = C.fov;
    cam.updateProjectionMatrix();
    cam.lookAt(...C.l(t));
    ST.material.uniforms.t.value = t;
    trees.forEach(
      (m) =>
        (m.rotation.y = Math.atan2(cam.position.x - m.position.x, cam.position.z - m.position.z)),
    );
    const hush = ss(seg(t, T.hush, T.angel)) * (1 - ss(seg(t, T.angel, T.angel + 0.6))),
      angelOn = t >= T.angel;
    // roof fire: catches at 21.3, grows; dims in the hush
    const burn = ss(seg(t, 21.3, 24.5)) * (1 - hush * 0.55) * (angelOn ? 0.75 : 1);
    roofF.forEach((f, i) => {
      f.visible = burn > 0.02;
      f.userData.update(t, cam, burn * (1 + 0.12 * Math.sin(t * 4 + i)));
    });
    roofL.intensity = burn * 70 * flick(t, 2);
    roofG.material.opacity = burn * 0.9 * flick(t, 5);
    smoke.visible = embers.visible = burn > 0.05;
    smoke.userData.update(t);
    embers.userData.update(t);
    doorL.forEach((L, i) => (L.intensity = (angelOn ? 2 : 4) * flick(t, i * 3)));
    // raiders
    const step10 = Math.floor(t * 10),
      fear = t >= T.angel + 0.35,
      flee = t >= T.flee;
    raiders.forEach((r) => {
      const { ch } = r;
      let x = r.x0,
        f,
        flip = false,
        z = r.z;
      const stopX = r.i === 0 ? 3.0 : r.xs,
        runT = (stopX - r.x0) / r.sp;
      const u = t - r.t0;
      x = r.x0 + clamp(u, 0, runT) * r.sp;
      const moving = u > 0 && u < runT;
      if (r.gait === "run")
        f = moving
          ? ["r0", "r1", "r2", "r3"][(step10 + r.i) % 4]
          : Math.floor(t * 1.6 + r.i) % 2
            ? "idle1"
            : "idle";
      else
        f = moving
          ? ["w0", "w1", "w2", "w3"][(Math.floor(t * 8) + r.i) % 4]
          : Math.floor(t * 1.4 + r.i) % 2
            ? "spear1"
            : "spear";
      if (r.i === 0 && t >= T.grab && !fear) {
        f = Math.floor(t * 1.6) % 2 ? "spear1" : "spear";
      }
      if (r.gait === "run" && !moving && r.i !== 0 && t > 22) flip = r.i % 2 === 1;
      if (fear) {
        f = "fear";
        flip = false;
      }
      if (flee) {
        const v = t - T.flee - r.i * 0.12;
        if (v > 0) {
          flip = true;
          x = stopX - v * (5.5 + r.i * 0.4) - v * v * 0.6;
          f = ["r0", "r1", "r2", "r3"][(Math.floor(t * 13) + r.i) % 4];
        }
      }
      ch.root.visible = u > -0.2 && x > -26;
      ch.root.position.set(x, 0, z);
      ch.frame(f);
      ch.face(cam, flip);
    });
    torchL.forEach(({ r, L }, i) => {
      const ch = r.ch,
        f = ch.mesh;
      void f;
      const p = ch.at(31, 6, false);
      L.position.copy(p).add(hv.copy(cam.position).sub(p).setY(0).normalize().multiplyScalar(0.5));
      L.intensity = ch.root.visible ? 3.2 * flick(t, i * 7) * (1 - hush * 0.5) : 0;
    });
    // the woman
    let wf = Math.floor(t * 23) % 37 === 0 ? "blink" : Math.floor(t * 1.2) % 2 ? "idle1" : "idle",
      wflip = t > 21.5;
    if (t >= T.kneel) {
      wf = "kneel";
      wflip = true;
    }
    if (t >= T.angel + 0.2) wf = "kneelUp";
    if (t >= T.free) wf = "freed";
    if (t >= T.free + 2.2) wf = "stand";
    woman.root.position.copy(W0);
    woman.frame(wf);
    woman.face(cam, wflip);
    // the angel: descends 30.0 → 31.0, hovers, rises 36.6 →
    const land = eo(seg(t, T.angel, T.angel + 1.0)),
      rise = eio(seg(t, 36.6, 39));
    const ay = lerp(16, 2.0, land) + Math.sin(t * 1.7) * 0.1 * land + rise * 11,
      ax = 1.9,
      az = -0.9,
      on = angelOn ? 1 - rise * 0.6 : 0;
    ANG.root.visible = angelOn;
    ANG.root.position.set(ax, ay, az);
    ANG.face(cam);
    ANG.frame(Math.floor(t * (t < T.angel + 1.2 ? 6 : 2.6)) % 2 ? "up" : "down");
    const ac = new THREE.Vector3(ax, ay + 2.0, az);
    angL.position.copy(ac).add(hv.set(0.6, 0.3, 1.2));
    angL.intensity = on * 26 * (1 + 1.5 * Math.pow(1 - land, 3));
    angG.position.copy(ac);
    angG.material.opacity = on * 0.2;
    angG.scale.setScalar(4.5);
    halo2.position.copy(ac);
    halo2.material.opacity = on * 0.12;
    beams.forEach((b, i) => {
      const side = b.userData.aim(
        new THREE.Vector3(ax + (i - 1) * 0.5, 44, az - 6),
        new THREE.Vector3(-(i - 1) * 0.01, -1, 0.14).normalize(),
        cam,
      );
      b.visible = on > 0;
      b.material.uniforms.k.value = on * (0.12 - i * 0.03) * Math.pow(side, 1.2);
      b.material.uniforms.t.value = t;
    });
    ringG.position.set(ax + 0.6, 0.05, az + 0.9);
    ringG.material.opacity = on * land * 0.35;
    ringG.scale.setScalar(6 + 2 * Math.sin(t * 2));
    feathers.visible = motes.visible = angelOn;
    feathers.userData.update(t);
    motes.userData.update(t);
    // grade
    moon.intensity = 1.0 - hush * 0.5;
    hemi.intensity = 0.85 - hush * 0.35 + (angelOn ? 0.25 * on : 0);
    renderer.toneMappingExposure = 1.15 - hush * 0.3;
    {
      const fp0 = shot.id === "raid" && t < T.grab - 1 ? raiders[0].ch.root.position : W0;
      fill.position
        .copy(fp0)
        .add(hv.copy(cam.position).sub(fp0).setY(0).normalize().multiplyScalar(2.4));
      fill.position.y = 1.9;
      fill.intensity = shot.id === "raid" ? 4 : 2.5;
    }
    post.bloom.strength = angelOn ? 0.45 : 0.5;
    post.bloom.threshold = 0.88;
    const V = post.vig.uniforms;
    V.warm.value = angelOn ? 0.14 : 0.08;
    V.amt.value = 0.66 + hush * 0.2;
    heroP =
      shot.id === "raid"
        ? t < T.grab - 1
          ? raiders[0].ch.root.position.clone().setY(1.4)
          : W0.clone().setY(1.2)
        : null;
    const fp = shot.id === "raid" ? heroP : new THREE.Vector3(3.4, 2.4, -0.4);
    post.dof.focus = cam.position.distanceTo(fp);
    post.dof.aper = 260;
    post.dof.maxCoc = 22;
  }
  const hero = (shot) => (shot.id === "raid" ? heroP : null);
  const tilt = (shot) => (shot.id === "angel" ? { w: 0.2 } : null);
  return { scene, update, hero, tilt };
}
