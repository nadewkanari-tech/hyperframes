// Set 3 — the royal court of Damot (39–75, 87–99): the monk walks in past the captive priests, faces Motalami on his
// leopard-draped throne, the priests and their tabot are freed, the sacred fire dies, candles take its place, the king
// kneels at the water as dawn comes up. Ends on the empty throne.
import * as THREE from "three";
import { h2, fbm, ground, billboard, glow, mulberry } from "./px.js";
import { mat, mesh, box, mats, fire, ridge } from "./kit.js";
import { sky, stars, sea, particles, flick } from "./fx.js";
import { tukul, palisade, pmats, dais, brazier, candle, treeTex, smokeFn } from "./props.js";
import { makeChar } from "./chars.js";
import { T } from "./story.js";
import { clamp, seg, ss, lerp, track } from "/core/lib.js";

const col = (c) => new THREE.Color(c);
export function buildCourt() {
  const scene = new THREE.Scene(),
    PM = pmats(),
    MM = mats();
  scene.fog = new THREE.FogExp2("#141a30", 0.018);
  const SK = sky({
    moonDir: new THREE.Vector3(-0.4, 0.34, -1),
    top: "#040612",
    mid: "#0e1a38",
    hor: "#253a5c",
  });
  scene.add(SK.mesh);
  const ST = stars(900, 11);
  scene.add(ST);
  const key = new THREE.DirectionalLight("#8aa4e0", 0.9);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, {
    left: -26,
    right: 26,
    top: 26,
    bottom: -26,
    near: 1,
    far: 140,
  });
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.02;
  scene.add(key, key.target);
  const hemi = new THREE.HemisphereLight("#3a4c7a", "#0c0a10", 0.8);
  scene.add(hemi);

  // —— Ground, palisade, houses of the compound ——
  const gnd = mesh(
    new THREE.PlaneGeometry(110, 110).rotateX(-Math.PI / 2),
    mat(
      ground(192, 192, {
        seed: 33,
        mask: (u, v) => Math.min(1, Math.hypot(u - 0.5, v - 0.5) * 1.9),
        dirt: ["#1d1611", "#33271c", "#4d3b28", "#6a5236"],
      }),
    ),
    { cast: false },
  );
  scene.add(gnd);
  const pal = palisade(17, 2.8, Math.PI - 0.4, Math.PI * 2 + 0.4, 0.3, 7);
  pal.position.set(0, 0, -3);
  scene.add(pal);
  const put = (x, z, r, o = {}) => {
    const t = tukul(r, o);
    t.position.set(x, 0, z);
    t.rotation.y = o.ry ?? 0;
    scene.add(t);
    return t;
  };
  put(6.5, -13.5, 3.2, { dark: true, lit: true });
  put(-8.5, -12.5, 2.4, { lit: true, ry: 0.5 });
  put(12.5, -8, 2.2, { mud2: true, ry: -0.6 });
  put(-13, -6.5, 2.1, { ry: 0.7 });
  const DAIS = dais();
  DAIS.position.set(0, 0, -8);
  scene.add(DAIS);
  // Mount Bilat in the distance with its sacred fire, ridges around
  const bg = new THREE.ConeGeometry(46, 30, 24, 6);
  {
    const p = bg.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i),
        a = Math.atan2(z, x),
        k = 1 + (fbm(a * 3 + 5, y * 0.1, 4) - 0.5) * 0.5 * (y < 14 ? 1 : 0.3);
      p.setX(i, x * k);
      p.setZ(i, z * k);
      p.setY(i, y + (h2(Math.round(a * 8), Math.round(y), 2) - 0.5) * 2);
    }
  }
  bg.translate(0, 15, 0);
  const bil = mesh(bg, PM.stone, { cast: false });
  bil.position.set(-48, -3, -170);
  scene.add(bil);
  const bilF = glow("#ff8a3a", 12, 1.4);
  bilF.position.set(-48, 28, -169);
  scene.add(bilF);
  [
    [-60, -150, 380, 30, "#111a30", 3],
    [80, -170, 420, 44, "#0e162a", 6],
    [0, -230, 700, 70, "#0b1324", 12],
  ].forEach(([x, z, w, h, c, s]) => {
    const r = ridge(w, h, c, s, { ppm: 1.6 });
    r.position.set(x, -1, z);
    scene.add(r);
  });
  const TT = [treeTex(0), treeTex(1)],
    trees = [];
  [
    [-22, -18, 1],
    [21, -19, 0],
    [-26, -8, 0],
    [27, -6, 1],
    [15, -24, 1],
    [-14, -26, 0],
  ].forEach(([x, z, k]) => {
    const tt = TT[k],
      s = k ? 0.3 : 0.26,
      m = billboard(tt.t, tt.w * s, tt.h * s);
    m.position.set(x, 0, z);
    scene.add(m);
    trees.push(m);
  });

  // —— Fires: the great fire of Däsk and two braziers ——
  const FX = new THREE.Vector3(5.2, 0, -3.4);
  const altar = new THREE.Group();
  altar.add(
    mesh(new THREE.CylinderGeometry(1.4, 1.55, 0.55, 14, 1, true).translate(0, 0.27, 0), PM.stone),
  );
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 6.283,
      s = mesh(
        new THREE.DodecahedronGeometry(0.28, 0).translate(
          Math.cos(a) * 1.45,
          0.5,
          Math.sin(a) * 1.45,
        ),
        PM.stone,
      );
    altar.add(s);
  }
  const coals = new THREE.Mesh(
    new THREE.CylinderGeometry(1.3, 1.3, 0.06, 14),
    new THREE.MeshBasicMaterial({ color: col("#ff5a1a").multiplyScalar(2) }),
  );
  coals.position.y = 0.42;
  altar.add(coals);
  const bigF = [fire(3.6, { seed: 1 }), fire(2.6, { seed: 4 }), fire(2.4, { seed: 7 })];
  bigF.forEach((f, i) => {
    f.position.set((i - 1) * 0.55, 0.4, (i % 2) * 0.3 - 0.15);
    altar.add(f);
  });
  altar.position.copy(FX);
  scene.add(altar);
  const fireL = new THREE.PointLight("#ff8a3a", 110, 30, 2);
  fireL.position.set(FX.x - 0.4, 2.4, FX.z + 1);
  fireL.castShadow = true;
  fireL.shadow.mapSize.set(1024, 1024);
  fireL.shadow.bias = -0.004;
  scene.add(fireL);
  const fireG = glow("#ff9a4a", 9, 1.0);
  fireG.position.set(FX.x, 2.2, FX.z);
  scene.add(fireG);
  const sparks = particles(70, (i, t, o) => {
    const ph = (t * 0.4 + h2(i, 1, 9)) % 1;
    o.x = FX.x + (h2(i, 2, 9) - 0.5) * 2 + Math.sin(t * 2 + i) * 0.4 * ph;
    o.y = 1 + ph * 7;
    o.z = FX.z + (h2(i, 3, 9) - 0.5) * 1.5;
    o.a = (1 - ph) * 1.6;
    o.s = 0.05;
    o.r = 3;
    o.g = 1.3;
    o.b = 0.35;
  });
  scene.add(sparks);
  const outSmoke = particles(
    60,
    (i, t, o) => {
      const u = t - T.fireOut - i * 0.035;
      if (u < 0 || u > 5) {
        o.a = 0;
        o.x = o.y = o.z = 0;
        return;
      }
      const k = u / 5;
      o.x = FX.x + (h2(i, 1, 5) - 0.5) * 1.6 + Math.sin(u + i) * 0.4 + k * 1.5;
      o.y = 0.6 + u * 1.6 - u * u * 0.06;
      o.z = FX.z + (h2(i, 2, 5) - 0.5) * 1.2;
      o.a = Math.sin((Math.min(1, u * 3) * Math.PI) / 2) * (1 - k) * 0.55;
      o.s = 0.5 + k * 3;
      o.r = o.g = o.b = 0.34;
    },
    { soft: 1, blend: THREE.NormalBlending },
  );
  scene.add(outSmoke);
  const wisp = particles(
    24,
    smokeFn(FX.x, 0.6, FX.z, {
      rise: 4,
      drift: 0.3,
      w: 0.6,
      s0: 0.3,
      s1: 1.4,
      a: 0.2,
      c: 0.5,
      life: 5,
    }),
    { soft: 1, blend: THREE.NormalBlending },
  );
  scene.add(wisp);
  const brz = [
    [-3.4, -5.3, 3],
    [3.4, -5.3, 5],
  ].map(([x, z, s]) => {
    const b = brazier({ seed: s, i: 12 });
    b.position.set(x, 0, z);
    scene.add(b);
    return b;
  });

  // —— Captive priests' pen and the tabot on its stand ——
  const PEN = new THREE.Vector3(-7, 0, -4.4),
    pen = new THREE.Group();
  const stake = (x, z, h = 1.9) => {
    const s = mesh(new THREE.CylinderGeometry(0.06, 0.07, h, 5).translate(0, h / 2, 0), PM.stake);
    s.position.set(x, 0, z);
    return s;
  };
  for (let x = -1.6; x <= 1.61; x += 0.32) pen.add(stake(x, -1.2));
  for (let z = -1.2; z <= 1.21; z += 0.32) {
    pen.add(stake(-1.6, z));
    pen.add(stake(1.6, z));
  }
  for (let x = 0.4; x <= 1.61; x += 0.32) pen.add(stake(x, 1.2));
  const gate = new THREE.Group();
  for (let x = 0; x <= 1.85; x += 0.32) gate.add(stake(x, 0));
  const rail = box(1.9, 0.08, 0.08, MM.beam);
  rail.position.set(0.95, 1.4, 0);
  gate.add(rail);
  gate.position.set(-1.6, 0, 1.2);
  pen.add(gate);
  pen.position.copy(PEN);
  scene.add(pen);
  const stand = new THREE.Group();
  stand.add(box(0.7, 0.75, 0.5, MM.plankDark));
  const tabot = new THREE.Group();
  tabot.add(box(0.5, 0.26, 0.34, PM.cloth));
  const tg = box(0.52, 0.04, 0.36, PM.gold);
  tg.position.y = 0.26;
  tabot.add(tg);
  tabot.position.y = 0.75;
  stand.add(tabot);
  stand.position.set(-5.2, 0, -2.4);
  scene.add(stand);

  // —— The water basin and the candles ——
  const BX = new THREE.Vector3(0.5, 0, 1.1),
    basin = new THREE.Group();
  [
    [0, -0.8, 2.6, 0.22],
    [0, 0.8, 2.6, 0.22],
  ].forEach(([x, z, w, d]) => {
    const b = box(w, 0.36, d, PM.stone);
    b.position.set(x, 0, z);
    basin.add(b);
  });
  [
    [-1.2, 0],
    [1.2, 0],
  ].forEach(([x, z]) => {
    const b = box(0.22, 0.36, 1.6, PM.stone);
    b.position.set(x, 0, z);
    basin.add(b);
  });
  const WAT = sea(2.2, { ppm: 18, deep: "#0a1426", shallow: "#16284a", crest: "#3a5a86" });
  WAT.mesh.scale.y = 1.4 / 2.2;
  WAT.mesh.position.y = 0.28;
  WAT.u.calm.value = 0.5;
  basin.add(WAT.mesh);
  basin.position.copy(BX);
  scene.add(basin);
  const R = mulberry(9),
    cands = [];
  for (let i = 0; i < 13; i++) {
    const a = Math.PI + 0.3 + ((Math.PI - 0.6) * i) / 12,
      c = candle(0.32 + R() * 0.25);
    c.position.set(BX.x + Math.cos(a) * 2.8, 0, BX.z - 0.4 + Math.sin(a) * 1.9);
    scene.add(c);
    cands.push(c);
  }
  for (let i = 0; i < 7; i++) {
    const c = candle(0.28 + R() * 0.2);
    c.position.set(-2.1 + i * 0.7, 0.3, -5.82);
    scene.add(c);
    cands.push(c);
  }
  const order = cands.map((_, i) => i).sort((a, b) => h2(a, 3, 1) - h2(b, 3, 1));
  const candT = [];
  order.forEach((ci, k) => (candT[ci] = T.candles + k * 0.2));
  const candL = [
    new THREE.PointLight("#ffb050", 0, 9, 2),
    new THREE.PointLight("#ffb050", 0, 9, 2),
  ];
  candL[0].position.set(BX.x - 1.8, 1, BX.z - 1.4);
  candL[1].position.set(BX.x + 1.8, 1, BX.z - 1.4);
  candL.forEach((l) => scene.add(l));
  const motes = particles(
    70,
    (i, t, o) => {
      const ph = (t * 0.05 + h2(i, 5, 8)) % 1;
      o.x = (h2(i, 1, 8) - 0.5) * 8;
      o.y = 0.4 + ph * 4.5;
      o.z = -6 + (h2(i, 2, 8) - 0.5) * 6;
      o.a = Math.sin(ph * Math.PI) * 0.6;
      o.s = 0.035;
      o.r = 1.6;
      o.g = 1.3;
      o.b = 0.9;
    },
    { soft: 1 },
  );
  scene.add(motes);

  // —— People ——
  const king = makeChar("king"),
    monk = makeChar("monk");
  const guards = [
    [-3.3, -6.2],
    [3.3, -6.2],
    [-4.7, -3.0],
    [8.2, -5.2],
  ].map(([x, z]) => {
    const g = makeChar("guard");
    g.root.position.set(x, 0, z);
    scene.add(g.root);
    return g;
  });
  const priests = [
    [-7.4, -4.8],
    [-6.5, -4.1],
    [-7.2, -3.6],
  ].map(([x, z]) => {
    const p = makeChar("priest");
    p.root.position.set(x, 0, z);
    scene.add(p.root);
    return { p, x0: x, z0: z };
  });
  scene.add(king.root, monk.root);
  const crown = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.045, 6, 14), PM.gold);
  crown.rotation.x = -Math.PI / 2 + 0.3;
  crown.position.set(0.2, 1.21, -8.1);
  scene.add(crown);
  const fill = new THREE.PointLight("#ffc89a", 6, 10, 1.6);
  scene.add(fill);
  const fill2 = new THREE.PointLight("#ffc89a", 0, 10, 1.6);
  scene.add(fill2);

  const KING_SEAT = new THREE.Vector3(0, 0.72, -7.85),
    M_STOP = -2.4,
    M_Z = 1.2;
  const monkX = (t) =>
    lerp(
      -12.5,
      M_STOP,
      Math.min(
        1,
        clamp((t - T.monkIn) / 8.6) * 1.08 - Math.pow(clamp((t - T.monkIn) / 8.6), 6) * 0.08,
      ),
    );
  const cams = {
    walk: {
      p: track([
        [39, [-11, 2.6, 9.2]],
        [44, [-6.4, 2.5, 8.8]],
        [48, [-1.8, 2.6, 8.6]],
      ]),
      l: track([
        [39, [-9.4, 1.2, -2]],
        [44, [-4.8, 1.2, -2.6]],
        [48, [-0.8, 1.4, -4]],
      ]),
      fov: 34,
    },
    court: {
      p: track([
        [48, [-1.6, 1.35, -0.6]],
        [51.39, [-1.3, 1.4, -1.6]],
        [51.4, [2.2, 1.5, 4.9]],
        [54, [1.7, 1.45, 4.3]],
      ]),
      l: track([
        [48, [0, 1.75, -7.9]],
        [51.39, [0, 1.75, -7.9]],
        [51.4, [-2.4, 1.5, 1.1]],
        [54, [-2.4, 1.5, 1.1]],
      ]),
      fov: 28,
    },
    captives: {
      p: track([
        [54, [-10.8, 3.2, 7.6]],
        [60, [-8.8, 2.9, 6.3]],
      ]),
      l: track([
        [54, [-5.8, 1.1, -2.6]],
        [60, [-4.4, 1.1, -1.4]],
      ]),
      fov: 36,
    },
    baptism: {
      p: track([
        [60, [0.6, 1.9, 7.8]],
        [64.4, [0.6, 1.65, 6.6]],
        [66, [0.6, 1.8, 6.9]],
        [75, [0.4, 9.5, 19.5]],
      ]),
      l: track([
        [60, [0.5, 1.1, 0.8]],
        [64.4, [0.6, 1.0, 0.9]],
        [66, [0.6, 1.1, 0.6]],
        [75, [0, 2.2, -8]],
      ]),
      fov: 34,
    },
    throne: {
      p: track([
        [87, [0.5, 2.3, 2.6]],
        [99, [0.1, 2.0, -2.4]],
      ]),
      l: track([
        [87, [0, 1.6, -8.4]],
        [99, [0, 1.7, -8.4]],
      ]),
      fov: 32,
    },
  };
  const NIGHT = {
      top: col("#040612"),
      mid: col("#0e1a38"),
      hor: col("#253a5c"),
      fog: col("#141a30"),
    },
    DAWN = { top: col("#22315e"), mid: col("#7a6488"), hor: col("#ffaa6a"), fog: col("#5a5266") },
    DAY = { top: col("#3a5a8a"), mid: col("#9a9cb4"), hor: col("#ffd0a0"), fog: col("#8a8078") };
  const tmp = new THREE.Color(),
    hv = new THREE.Vector3();
  let heroP = null;
  function update(t, shot, cam, post, renderer) {
    const C = cams[shot.id] || cams.walk;
    const cp = C.p(t),
      cl = C.l(t);
    if (shot.id === "court") {
      const a = t < 51.4;
      cp.splice(
        0,
        3,
        ...(a
          ? [lerp(-1.6, -1.3, seg(t, 48, 51.4)), 1.35, lerp(-0.6, -1.6, seg(t, 48, 51.4))]
          : [lerp(2.2, 1.7, seg(t, 51.4, 54)), 1.5, lerp(4.9, 4.3, seg(t, 51.4, 54))]),
      );
      cl.splice(0, 3, ...(a ? [0, 1.75, -7.9] : [-2.4, 1.5, 1.1]));
    }
    cam.position.set(...cp);
    cam.fov = C.fov;
    cam.updateProjectionMatrix();
    cam.lookAt(...cl);
    const id = shot.id,
      isT = id === "throne";
    trees.forEach(
      (m) =>
        (m.rotation.y = Math.atan2(cam.position.x - m.position.x, cam.position.z - m.position.z)),
    );
    // —— time of day ——
    const dawn = isT ? 1 : ss(seg(t, T.dawn, 74)),
      A = isT ? DAWN : NIGHT,
      B = isT ? DAY : DAWN,
      k = isT ? 0.6 : dawn;
    SK.u.top.value.copy(A.top).lerp(B.top, k);
    SK.u.mid.value.copy(A.mid).lerp(B.mid, k);
    SK.u.hor.value.copy(A.hor).lerp(B.hor, k);
    SK.u.moonI.value = 1 - dawn;
    scene.fog.color.copy(A.fog).lerp(B.fog, k);
    ST.material.uniforms.t.value = t;
    ST.material.uniforms.k.value = 1 - dawn;
    if (dawn > 0) {
      key.position.set(lerp(-20, 40, dawn), lerp(30, 14, dawn) + (isT ? 6 : 0), lerp(-30, 4, dawn));
      key.color.copy(tmp.set("#8aa4e0").lerp(col(isT ? "#ffdcb0" : "#ffb070"), dawn));
      key.intensity = lerp(0.9, isT ? 2.6 : 2.0, dawn);
    } else {
      key.position.set(-20, 30, -30);
      key.color.set("#8aa4e0");
      key.intensity = 0.9;
    }
    hemi.color.copy(tmp.set("#3a4c7a").lerp(col("#a89cb8"), dawn));
    hemi.intensity = 0.8 + dawn * 0.3;
    scene.fog.density = 0.018 - dawn * 0.008;
    // —— the sacred fire: burns until 60.75, collapses; braziers follow ——
    const out = t >= T.fireOut,
      fk = flick(t, 1),
      fl = out
        ? clamp(1 - (t - T.fireOut) / 0.45) *
          (1 + 0.4 * Math.sin(clamp((t - T.fireOut) / 0.45) * Math.PI))
        : 1;
    bigF.forEach((f, i) => {
      f.visible = fl > 0.01 && !isT;
      f.userData.update(t, cam, fl * (1 + 0.08 * Math.sin(t * 3 + i)));
    });
    fireL.intensity = isT ? 0 : 110 * fk * fl;
    fireG.material.opacity = isT ? 0 : 0.8 * fk * fl;
    sparks.visible = fl > 0.2 && !isT;
    sparks.userData.update(t);
    {
      const e = isT ? 0 : out ? Math.pow(clamp(1 - (t - T.fireOut) / 3.5), 2) : 1;
      coals.material.color.copy(col("#2a2420")).lerp(col("#ff5a1a").multiplyScalar(2), e);
    }
    outSmoke.visible = out && !isT;
    outSmoke.userData.update(t);
    wisp.visible = isT;
    wisp.userData.update(t);
    brz.forEach((b, i) => {
      const bo = isT
        ? 0
        : t < T.fireOut + 0.25 + i * 0.2
          ? 1
          : clamp(1 - (t - T.fireOut - 0.25 - i * 0.2) / 0.3);
      const U = b.userData;
      U.f.visible = bo > 0.01;
      U.f.userData.update(t, cam, bo);
      U.L.intensity = U.i0 * flick(t, i * 4) * bo;
      U.G.material.opacity = bo;
      U.coals.visible = bo > 0.01;
    });
    bilF.material.opacity = (isT ? 0.5 : 1) * flick(t, 8);
    // —— candles ——
    let nLit = 0;
    const wl = [];
    cands.forEach((c, i) => {
      const on = isT ? 0 : ss(seg(t, candT[i], candT[i] + 0.12)),
        pop = 1 + 0.8 * Math.max(0, 1 - (t - candT[i]) / 0.3) * (t > candT[i] ? 1 : 0);
      const U = c.userData;
      c.visible = !isT;
      U.f.visible = on > 0;
      U.f.userData.update(t + i * 0.13, cam, on * pop);
      U.G.material.opacity = on * 0.55 * flick(t, i);
      U.G.scale.setScalar(0.7 * pop);
      U.w.material.emissiveIntensity = on * 0.25;
      nLit += on;
      if (on > 0 && wl.length < 8 && i < 13) {
        const p = c.position.clone();
        p.y += U.h;
        wl.push({ p, c: col("#ffb050"), i: 0.14 * on });
      }
    });
    candL.forEach((l) => (l.intensity = (nLit / 20) * 9 * flick(t, 2)));
    WAT.u.t.value = t;
    WAT.u.camPos.value.copy(cam.position);
    WAT.u.fogColor.value.copy(scene.fog.color);
    WAT.u.fogDensity.value = scene.fog.density;
    WAT.u.bright.value = 0.6 + dawn * 0.3;
    if (!out) wl.push({ p: new THREE.Vector3(FX.x, 2, FX.z), c: col("#ff8a3a"), i: 0.35 });
    if (dawn > 0)
      wl.push({
        p: key.position.clone().normalize().multiplyScalar(40),
        c: col("#ffb070"),
        i: dawn * 0.25,
      });
    WAT.setLights(wl);
    motes.visible = isT || dawn > 0;
    motes.userData.update(t);
    // —— people ——
    const blinkK = (s) => Math.floor(t * 9 + s * 7) % 41 === 0;
    king.root.visible = !isT;
    if (t < 60 || isT) {
      king.root.position.copy(KING_SEAT);
      let kf = blinkK(1) ? "sitBlink" : Math.floor(t * 1.2) % 2 ? "sit1" : "sit";
      if (t > 45.6) kf = "sitAngry";
      if (t >= 48.6 && t < 48.6 + 2.28) kf = Math.floor(t * 7) % 2 ? "sitTalk" : "sitAngry";
      if (t >= 54.4) kf = blinkK(1) ? "sitBlink" : "sit";
      king.frame(kf);
      king.face(cam, true);
    } else {
      king.root.position.set(BX.x + 1.75, 0, BX.z + 0.15);
      king.frame(t < T.kneel2 ? "stand" : t < 67 ? "kneel" : "kneelUp");
      king.face(cam, true);
    }
    // monk
    monk.root.visible = !isT;
    let mf = "idle",
      mflip = false;
    if (t < 60) {
      const mx = monkX(t),
        walking = t < T.monkStop && t >= T.monkIn;
      monk.root.position.set(mx, 0, M_Z);
      mf = walking
        ? ["w0", "w1", "w2", "w3"][Math.floor(t * 6) % 4]
        : blinkK(2)
          ? "blink"
          : Math.floor(t * 1.1) % 2
            ? "idle1"
            : "idle";
      if (t >= T.dlg2[0] + 0.2 && t < 53.8) mf = Math.floor(t * 6.5) % 2 ? "talk" : "idle";
      if (t >= T.release + 0.4) mflip = true;
      if (t >= 57.8) mf = Math.floor(t * 1.2) % 2 ? "cross1" : "cross";
    } else {
      monk.root.position.set(BX.x - 1.75, 0, BX.z + 0.15);
      mf = Math.floor(t * 1.1) % 2 ? "cross1" : "cross";
    }
    monk.frame(mf);
    monk.face(cam, mflip);
    // guards
    guards.forEach((g, i) => {
      g.root.visible = !isT;
      let f = blinkK(3 + i) ? "blink" : Math.floor(t * 1.1 + i * 0.5) % 2 ? "idle1" : "idle";
      if (t >= 65.2 + i * 0.35 && t < 87) f = "kneel";
      g.frame(f);
      g.face(cam, i === 1 || i === 3);
    });
    // pen gate, priests, tabot
    const gOpen = ss(seg(t, T.release, T.release + 0.8)) * (t < 87 ? 1 : 0);
    gate.rotation.y = gOpen * 1.6;
    priests.forEach((P, i) => {
      const { p } = P;
      p.root.visible = !isT;
      let x = P.x0,
        z = P.z0,
        f = Math.floor(t * 1 + i) % 2 ? "sad" : "idle",
        flip = false;
      if (t < 60) {
        const u = t - T.release - 0.6 - i * 0.5;
        if (u > 0) {
          const pts =
            i === 0
              ? [
                  [P.x0, P.z0],
                  [-7, -2.9],
                  [-5.6, -2.3],
                  [-3.9, -0.6],
                ]
              : [
                  [P.x0, P.z0],
                  [-7, -2.9],
                  [-6.2 + i * 0.3, -1.4 + i * 0.5],
                  [-5.4 + i * 0.2, -0.2 + i * 0.4],
                ];
          let s = u * 1.1,
            j = 0;
          const L = pts.slice(1).map((q, k) => Math.hypot(q[0] - pts[k][0], q[1] - pts[k][1]));
          while (j < L.length && s > L[j]) {
            s -= L[j];
            j++;
          }
          const moving = j < L.length;
          if (moving) {
            const a = pts[j],
              b = pts[j + 1],
              w = s / L[j];
            x = lerp(a[0], b[0], w);
            z = lerp(a[1], b[1], w);
          } else {
            x = pts[pts.length - 1][0];
            z = pts[pts.length - 1][1];
          }
          const carrying = i === 0 && (j >= 2 || !moving);
          f = moving
            ? (carrying ? ["w0", "w1", "w2", "w3"] : ["p0", "p1", "p2", "p3"])[
                Math.floor(t * 6 + i) % 4
              ]
            : carrying
              ? "carry"
              : "idle";
          flip = false;
        }
      } else {
        const bp = [
          [-3.6, -1.3],
          [3.9, -1.0],
          [-2.6, -2.4],
        ][i];
        x = bp[0];
        z = bp[1];
        f = t > 65.5 + i * 0.3 ? "sad" : "idle";
        flip = i === 1;
      }
      p.root.position.set(x, 0, z);
      p.frame(f);
      p.face(cam, flip);
    });
    tabot.visible =
      !(
        t > T.release &&
        t < 60 &&
        priests[0].p.root.position.x > -5.7 &&
        priests[0].p.root.position.z > -2.5
      ) && !(t >= 60 && t < 87);
    crown.visible = isT;
    const aim = (L, p, d, i) => {
      L.position.copy(p).add(hv.copy(cam.position).sub(p).setY(0).normalize().multiplyScalar(d));
      L.position.y = p.y + 0.9;
      L.intensity = i;
    };
    if (id === "walk" || id === "captives") {
      aim(fill, monk.root.position.clone().setY(1), 2.6, 5);
      aim(
        fill2,
        (id === "walk" ? KING_SEAT : priests[0].p.root.position).clone().setY(1),
        3,
        id === "walk" ? 4 : 5,
      );
    } else if (id === "court") {
      aim(fill, monk.root.position.clone().setY(1), 1.6, 3);
      aim(fill2, KING_SEAT.clone().setY(1.3), 2.5, 7);
    } else if (id === "baptism") {
      fill.position.set(BX.x, 2.0, BX.z + 3.4);
      fill.intensity = 9 * (1 - dawn * 0.5);
      fill2.intensity = 0;
    } else {
      fill.position.set(1.2, 2.6, -5.2);
      fill.intensity = 7;
      fill2.position.set(-1.5, 2.2, -4.6);
      fill2.intensity = 4;
    }
    // —— grade + focus ——
    renderer.toneMappingExposure = isT ? 1.05 : 1.12 - (out && !isT ? 0.12 * (1 - dawn) : 0);
    const V = post.vig.uniforms;
    V.warm.value = isT ? 0.12 : 0.1;
    V.amt.value = 0.64;
    const kh = KING_SEAT.clone().setY(1.5),
      mh = monk.root.position.clone().setY(1.2);
    heroP =
      id === "walk"
        ? mh
        : id === "court"
          ? t < T.dlg1[1] + 0.2
            ? kh
            : mh
          : id === "captives"
            ? priests[0].p.root.position.clone().setY(1.1)
            : id === "baptism"
              ? t < 66
                ? king.root.position.clone().setY(1)
                : null
              : null;
    let fp = heroP || (isT ? new THREE.Vector3(0, 1.6, -8.4) : new THREE.Vector3(0.5, 1, 0.5));
    if (id === "court") fp = t < 51.4 ? kh : mh;
    post.dof.focus = cam.position.distanceTo(fp);
    post.dof.aper = id === "court" ? 340 : 260;
    post.dof.maxCoc = 22;
  }
  const hero = () => heroP;
  const tilt = (shot) =>
    shot.id === "throne" ? { w: 0.2 } : shot.id === "baptism" ? { w: 0.12 } : null;
  return { scene, update, hero, tilt };
}
