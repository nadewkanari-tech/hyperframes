// HUT (14.4 – 63.2 s): one continuous set. Inside the box: a lamplit tukul, the grandmother, the girl, the kuraz, a doorway
// to the night. The guest knocks, enters, eats, laughs; his shadow on the wall becomes a hyena's. The lamp is blown out;
// it relights by itself on an empty seat. Then the lens pulls out of the box: it is a lamp on a table in a dark room,
// and on the real wall behind it a hyena's shadow lifts its head.
import * as THREE from "three";
import { sheet, skyPanel, moon, burst, paint, tex } from "./paper.js";
import { stage, aim } from "./stage.js";
import { mulberry, lerp, seg, ss, eio, eo, clamp, TAU, track, env } from "./lib.js";
import {
  PAPER,
  tint,
  cut,
  ridge,
  eucalyptus,
  roughCut,
  stroke,
  curve,
  shadowPath,
  SH,
} from "./motifs.js";
import { guestSeated, guestStanding, grandmother, girl, kuraz } from "./figures.js";

const FY = -0.12; // the floor line inside the box
const DOOR = { x0: -0.015, x1: 0.021, y0: FY, y1: FY + 0.088 };
const BOX = { w: 0.2, h: 0.3, d: 0.17, fw: 0.016 }; // cavity, depth, frame width

export function hut(E) {
  const H = E.H;
  const LX = 0.0,
    LY = FY + 0.0002; // the kuraz
  const S = stage({
    light: [LX, LY + 0.012, -0.09],
    lightR: 0.085,
    lightCol: "#ffb062",
    floor: 0.1,
    key: 0.28,
    keyCol: "#ffd9a8",
    amb: 0.035,
    ambCol: "#8a6a50",
    keyPos: [0, 0.22, 0.32],
    keyTarget: [0, -0.06, -0.14],
    fov: 32,
    shadowR: 14,
  });
  const { U, cam } = S;
  const fl = (t) => 1 + 0.07 * Math.sin(t * 7.3) * Math.sin(t * 3.1) + 0.03 * Math.sin(t * 17.1);

  // —— the night outside, seen through the doorway ——
  const sky = S.add(
    skyPanel({
      w: 0.2,
      h: 0.3,
      z: -0.166,
      stops: [
        [0, "#04060f"],
        [0.5, "#0e1430"],
        [1, "#26305a"],
      ],
      stars: 60,
      seed: 3,
      gain: 1,
    }),
  );
  const outM = moon({
    x: 0.03,
    y: -0.05,
    z: -0.165,
    r: 0.006,
    gain: 0.9,
    haloGain: 0.08,
    halo: 6,
    core: "#e8e6dc",
    mid: "#d4d0c2",
    edge: "#b8b2a0",
  });
  S.scene.add(outM);
  outM.userData.halo.material.color.set("#7f8fc8").multiplyScalar(0.1);
  const outside = S.add(
    sheet({
      U,
      w: 0.2,
      h: 0.12,
      y: FY + 0.0,
      z: -0.162,
      trans: 0.3,
      ppm: 9000,
      draw: (x) => {
        x.fillStyle = PAPER;
        ridge(x, {
          x0: -0.1,
          x1: 0.1,
          base: 0.02,
          h: (u) => 0.006 * Math.sin(u * 60 + 1) + 0.003 * Math.sin(u * 140),
          bottom: -0.06,
        });
        eucalyptus(x, 0.028, 0.02, 0.06, 4, { branches: 4 });
      },
    }),
  );
  // —— the guest in the doorway (outside the wall) ——
  const gs = guestStanding(U);
  gs.legs.position.set(0.003, FY, -0.153);
  S.add(gs.legs);
  // —— the back wall with its doorway, a hanging basket, a post ——
  const wall = S.add(
    sheet({
      U,
      w: 0.2,
      h: 0.3,
      z: -0.145,
      trans: 0.72,
      ppm: 7000,
      finish: { rim: 0.1, grainA: 1 },
      draw: (x) => {
        x.fillStyle = PAPER;
        x.fillRect(-0.1, -0.15, 0.2, 0.3);
        cut(x, () => {
          x.fillRect(DOOR.x0, DOOR.y0 - 0.001, DOOR.x1 - DOOR.x0, DOOR.y1 - DOOR.y0 + 0.001);
        });
        x.save();
        x.globalAlpha = 0.12;
        x.fillStyle = "#000";
        const R = mulberry(5); // mud: faint daub marks (not holes)
        for (let i = 0; i < 220; i++) {
          const px = (R() - 0.5) * 0.2,
            py = (R() - 0.5) * 0.3;
          stroke(
            x,
            [
              [px, py, 0.4],
              [px + (R() - 0.5) * 0.012, py + (R() - 0.5) * 0.004, 0.1],
            ],
            0.0012 + R() * 0.0016,
            { thinning: 0.6 },
          );
        }
        x.restore();
      },
    }),
  );
  const lintel = S.add(
    sheet({
      U,
      w: 0.05,
      h: 0.1,
      x: (DOOR.x0 + DOOR.x1) / 2,
      y: (DOOR.y0 + DOOR.y1) / 2,
      z: -0.1442,
      trans: 0.1,
      ppm: 16000,
      draw: (x) => {
        x.fillStyle = PAPER;
        const hw = (DOOR.x1 - DOOR.x0) / 2,
          hh = (DOOR.y1 - DOOR.y0) / 2;
        x.fillRect(-hw - 0.004, hh - 0.0005, hw * 2 + 0.008, 0.0045);
        x.fillRect(-hw - 0.004, -hh - 0.02, 0.004, hh * 2 + 0.02);
        x.fillRect(hw, -hh - 0.02, 0.004, hh * 2 + 0.02);
      },
    }),
  );
  const door = S.add(
    sheet({
      U,
      w: DOOR.x1 - DOOR.x0,
      h: DOOR.y1 - DOOR.y0,
      x: (DOOR.x0 + DOOR.x1) / 2,
      y: (DOOR.y0 + DOOR.y1) / 2,
      ax: -(DOOR.x1 - DOOR.x0) / 2,
      ay: -(DOOR.y1 - DOOR.y0) / 2,
      z: -0.1446,
      trans: 0.25,
      ppm: 16000,
      draw: (x) => {
        x.fillStyle = PAPER;
        const w = DOOR.x1 - DOOR.x0,
          h = DOOR.y1 - DOOR.y0;
        x.fillRect(-w / 2, -h / 2, w, h);
        cut(x, () => {
          x.lineWidth = 0.0005;
          for (let i = 1; i < 5; i++) {
            x.beginPath();
            x.moveTo(-w / 2 + (w * i) / 5, -h / 2 + 0.002);
            x.lineTo(-w / 2 + (w * i) / 5, h / 2 - 0.002);
            x.stroke();
          }
        });
      },
    }),
  );
  const basket = S.add(
    sheet({
      U,
      w: 0.03,
      h: 0.04,
      x: -0.068,
      y: 0.03,
      z: -0.1435,
      trans: 0.2,
      ppm: 16000,
      draw: (x) => {
        x.fillStyle = PAPER;
        x.fillRect(-0.0003, 0.006, 0.0006, 0.014);
        x.beginPath();
        x.ellipse(0, -0.002, 0.011, 0.0085, 0, 0, TAU);
        x.fill();
        x.beginPath();
        x.moveTo(-0.006, 0.006);
        x.lineTo(0, 0.019);
        x.lineTo(0.006, 0.006);
        x.closePath();
        x.fill();
        cut(x, () =>
          roughCut(
            x,
            [
              [-0.009, -0.008],
              [-0.009, 0.003],
              [0.009, 0.003],
              [0.009, -0.008],
            ],
            { seed: 8, gap: 0.9, weight: 0.18, angle: 20, roughness: 0.6, style: "cross-hatch" },
          ),
        );
      },
    }),
  );
  const post = S.add(
    sheet({
      U,
      w: 0.01,
      h: 0.3,
      x: 0.084,
      z: -0.1,
      trans: 0.05,
      ppm: 6000,
      draw: (x) => {
        x.fillStyle = PAPER;
        stroke(
          x,
          curve(
            (u) => [0.0006 * Math.sin(u * 9), -0.15 + 0.3 * u],
            24,
            () => 0.8,
          ),
          0.0055,
          { thinning: 0.1, taperStart: 0, taperEnd: 0 },
        );
      },
    }),
  );
  // —— the guest's shadow on the wall: a canvas redrawn only when its shape changes ——
  const SHW = 0.18,
    SX = 0.042,
    SY = FY + 0.125;
  const sc = document.createElement("canvas");
  sc.width = sc.height = 640;
  const sx = sc.getContext("2d");
  const stex = new THREE.CanvasTexture(sc);
  stex.colorSpace = THREE.SRGBColorSpace;
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(SHW, SHW),
    new THREE.MeshBasicMaterial({ map: stex, transparent: true, depthWrite: false, color: "#000" }),
  );
  shadow.position.set(SX, SY, -0.1443);
  shadow.renderOrder = 2;
  S.scene.add(shadow);
  let lastKey = "";
  function drawShadow(u, v, bob) {
    const key = `${u.toFixed(3)}|${v.toFixed(3)}|${bob.toFixed(4)}`;
    if (key === lastKey) return;
    lastKey = key;
    sx.setTransform(1, 0, 0, 1, 0, 0);
    sx.clearRect(0, 0, 640, 640);
    sx.filter = "blur(3px)";
    sx.fillStyle = "rgba(0,0,0,1)";
    sx.setTransform(0.64, 0, 0, 0.64, 0, (bob * 640) / SHW);
    sx.fill(new Path2D(shadowPath(u, v)));
    stex.needsUpdate = true;
  }
  // its eyes, for the dark (two: it has turned to us)
  const wallEyes = S.add(
    sheet({
      U,
      w: 0.014,
      h: 0.004,
      x: SX + 0.0102,
      y: SY + 0.0171,
      z: -0.1436,
      trans: 0,
      glow: 5,
      glowCol: "#c9f59a",
      shadow: false,
      recv: false,
      ppm: 60000,
      finish: { rim: 0, under: 0 },
      draw: (x) => {
        x.fillStyle = "#101808";
        for (const s of [-1, 1]) {
          x.beginPath();
          x.ellipse(s * 0.0034, 0, 0.0012, 0.0005, -s * 0.4, 0, TAU);
          x.fill();
        }
      },
      glowDraw: (g) => {
        g.fillStyle = "#000";
        g.fillRect(-0.007, -0.002, 0.014, 0.004);
        for (const s of [-1, 1]) {
          const r = g.createRadialGradient(s * 0.0034, 0, 0, s * 0.0034, 0, 0.0012);
          r.addColorStop(0, "#fff");
          r.addColorStop(0.6, "#d8ffc0");
          r.addColorStop(1, "#203010");
          g.fillStyle = r;
          g.beginPath();
          g.ellipse(s * 0.0034, 0, 0.0012, 0.0005, -s * 0.4, 0, TAU);
          g.fill();
        }
      },
    }),
  );
  // —— the people ——
  const G = guestSeated(U);
  G.body.position.set(0.042, FY + 0.0226, -0.12);
  G.stool.position.set(0.042, FY + 0.0226, -0.1205);
  S.add(G.body, G.stool);
  const M = grandmother(U);
  M.body.position.set(-0.05, FY + 0.0215, -0.105);
  M.stool.position.set(-0.05, FY + 0.0215, -0.1055);
  S.add(M.body, M.stool);
  const C = girl(U);
  C.body.position.set(-0.027, FY + 0.0006, -0.082);
  S.add(C.body);
  const K = kuraz(U);
  K.lamp.position.set(LX, LY, -0.09);
  S.add(K.lamp);
  const lampGlow = burst(0.09, 0.07, "#ffb062");
  lampGlow.position.set(LX, LY + 0.006, -0.0895);
  S.scene.add(lampGlow);
  // floor band and the dark foreground: a clay jebena, a mesob, stacked wood
  const floor = S.add(
    sheet({
      U,
      w: 0.2,
      h: 0.05,
      y: FY - 0.023,
      z: -0.06,
      trans: 0.1,
      ppm: 9000,
      draw: (x) => {
        x.fillStyle = PAPER;
        ridge(x, {
          x0: -0.1,
          x1: 0.1,
          base: 0.0222,
          h: (u) => 0.0004 * Math.sin(u * 200),
          bottom: -0.03,
        });
      },
    }),
  );
  const front = S.add(
    sheet({
      U,
      w: 0.2,
      h: 0.08,
      y: FY - 0.03,
      z: -0.03,
      trans: 0.02,
      ppm: 9000,
      finish: { rim: 0.3 },
      draw: (x) => {
        x.fillStyle = PAPER;
        ridge(x, {
          x0: -0.1,
          x1: 0.1,
          base: 0.002,
          h: (u) => 0.0015 * Math.sin(u * 70),
          bottom: -0.04,
        });
        x.save();
        x.translate(-0.07, 0.002);
        x.beginPath();
        x.ellipse(0, 0.008, 0.009, 0.0085, 0, 0, TAU);
        x.fill();
        x.fillRect(-0.0018, 0.015, 0.0036, 0.012);
        stroke(
          x,
          curve(
            (u) => [0.007 + 0.006 * u, 0.012 + 0.01 * u],
            6,
            () => 0.6,
          ),
          0.0018,
          { taperStart: 0 },
        );
        x.beginPath();
        x.ellipse(0, 0.027, 0.003, 0.0012, 0, 0, TAU);
        x.fill();
        x.restore();
        x.save();
        x.translate(0.066, 0.002);
        x.beginPath();
        x.moveTo(-0.01, 0);
        x.lineTo(-0.006, 0.016);
        x.lineTo(0.006, 0.016);
        x.lineTo(0.01, 0);
        x.closePath();
        x.fill();
        x.beginPath();
        x.ellipse(0, 0.022, 0.011, 0.007, 0, Math.PI, 0, true);
        x.fill();
        cut(x, () =>
          roughCut(
            x,
            [
              [-0.007, 0.002],
              [-0.005, 0.014],
              [0.005, 0.014],
              [0.007, 0.002],
            ],
            { seed: 4, gap: 0.8, weight: 0.16, angle: 70, roughness: 0.5 },
          ),
        );
        x.restore();
      },
    }),
  );
  // the title: a cut paper strip at the top of the box, grown from its left edge
  const TW = 0.25,
    TH = 0.05;
  const title = S.add(
    sheet({
      U,
      w: TW,
      h: TH,
      x: 0,
      y: -0.118,
      ax: -TW / 2,
      z: 0.03,
      trans: 0.5,
      shadow: false,
      recv: false,
      ppm: 14000,
      finish: { rim: 0.5, under: 0.2 },
      draw: (x) => {
        x.fillStyle = "#e9d3a4";
        x.beginPath();
        x.moveTo(-TW / 2, -TH / 2);
        x.lineTo(TW / 2 - TH * 0.25, -TH / 2);
        x.lineTo(TW / 2, 0);
        x.lineTo(TW / 2 - TH * 0.25, TH / 2);
        x.lineTo(-TW / 2, TH / 2);
        x.closePath();
        x.fill();
        const txt = (s, px, py, size, font) => {
          x.save();
          x.translate(px, py);
          x.scale(0.001, -0.001);
          x.font = `700 ${size * 1000}px ${font}`;
          x.textAlign = "center";
          x.textBaseline = "middle";
          x.fillStyle = "#1e140e";
          x.fillText(s, 0, 0);
          x.restore();
        };
        txt("እንግዳ", -0.058, 0.001, 0.024, "Ethiopic");
        txt("THE GUEST", 0.045, -0.0005, 0.019, "Cormorant");
        x.fillStyle = "#1e140e";
        x.fillRect(-0.0035, -0.014, 0.001, 0.028);
      },
    }),
  );
  title.userData.reveal = (k) => {
    k = clamp(k, 0.0001, 1);
    title.scale.x = k;
    title.material.map.repeat.x = k;
    title.visible = k > 0.002;
  };

  tint(outside, "#141c3c");
  tint(wall, "#c98a52");
  tint(lintel, "#3a2414");
  tint(door, "#4a2e18");
  tint(basket, "#5a3a1e");
  tint(post, "#2a170c");
  for (const m of Object.values(gs)) tint(m, "#06070c");
  for (const m of [G.body, G.head, G.upper, G.fore, G.stool]) tint(m, "#160c07");
  for (const m of [M.body, M.head, M.arm]) tint(m, "#1c0f08");
  tint(M.stool, "#160c07");
  for (const m of [C.body, C.head]) tint(m, "#1a0e07");
  tint(K.lamp, "#2a2018");
  tint(floor, "#2a170c");
  tint(front, "#0b0604");

  // —— the box as an object, and the room around it ——
  const wood = new THREE.MeshStandardMaterial({ color: "#2b1a10", roughness: 0.8 });
  const fw = BOX.fw,
    ow = BOX.w / 2 + fw,
    oh = BOX.h / 2 + fw;
  const fr = new THREE.Shape([
    new THREE.Vector2(-ow, -oh),
    new THREE.Vector2(ow, -oh),
    new THREE.Vector2(ow, oh),
    new THREE.Vector2(-ow, oh),
  ]);
  fr.holes.push(
    new THREE.Path([
      new THREE.Vector2(-BOX.w / 2, -BOX.h / 2),
      new THREE.Vector2(-BOX.w / 2, BOX.h / 2),
      new THREE.Vector2(BOX.w / 2, BOX.h / 2),
      new THREE.Vector2(BOX.w / 2, -BOX.h / 2),
    ]),
  );
  const frame = new THREE.Mesh(
    new THREE.ExtrudeGeometry(fr, {
      depth: 0.012,
      bevelEnabled: true,
      bevelSize: 0.002,
      bevelThickness: 0.002,
      bevelSegments: 2,
    }),
    wood,
  );
  frame.position.z = -0.004;
  frame.castShadow = true;
  S.scene.add(frame);
  const shell = new THREE.Mesh(new THREE.BoxGeometry(ow * 2, oh * 2, BOX.d), wood);
  shell.position.z = -BOX.d / 2 - 0.006;
  S.scene.add(shell);
  shell.geometry.groups.forEach((g) => {
    if (g.materialIndex === 4) g.materialIndex = 6;
  }); // no front face: the box is open where the frame is
  shell.material = [
    wood,
    wood,
    wood,
    wood,
    wood,
    wood,
    new THREE.MeshBasicMaterial({ visible: false }),
  ];
  const TY = -oh; // the table top
  const grainC = paint(
    1.6,
    1.4,
    (x, k) => {
      x.fillStyle = "#3a2416";
      x.fillRect(-0.8, -0.7, 1.6, 1.4);
      const R = mulberry(9);
      x.lineCap = "round";
      for (let i = 0; i < 260; i++) {
        const y = (R() - 0.5) * 1.4;
        x.strokeStyle = `rgba(${R() < 0.5 ? "20,10,5" : "90,60,40"},${0.15 + R() * 0.2})`;
        x.lineWidth = (0.6 + R() * 2) / k;
        x.beginPath();
        x.moveTo(-0.8, y);
        for (let u = -0.8; u <= 0.8; u += 0.05) x.lineTo(u, y + 0.004 * Math.sin(u * 7 + i));
        x.stroke();
      }
    },
    900,
  );
  const table = new THREE.Mesh(
    new THREE.PlaneGeometry(1.6, 1.4),
    new THREE.MeshStandardMaterial({ map: tex(grainC), roughness: 0.6 }),
  );
  table.rotation.x = -Math.PI / 2;
  table.position.set(0, TY, 0.1);
  table.receiveShadow = true;
  S.scene.add(table);
  const roomWall = new THREE.Mesh(
    new THREE.PlaneGeometry(3, 2),
    new THREE.MeshStandardMaterial({ color: "#141010", roughness: 0.95 }),
  );
  roomWall.position.set(0, 0.5, -0.62);
  roomWall.receiveShadow = true;
  S.scene.add(roomWall);
  const spill = new THREE.Mesh(
    new THREE.PlaneGeometry(1.4, 1.1),
    new THREE.ShaderMaterial({
      uniforms: { k: { value: 0 }, col: { value: new THREE.Color("#ff9a4a") } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader:
        "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
      fragmentShader:
        "varying vec2 vUv; uniform vec3 col; uniform float k; void main(){ vec2 d = (vUv - vec2(.5, .4)) * vec2(1., 1.05); float a = exp(-dot(d, d) * 11.); gl_FragColor = vec4(col * a * k, 1.); }",
    }),
  );
  spill.position.set(0, 0.2, -0.618);
  S.scene.add(spill);
  const room = new THREE.PointLight("#ffae66", 0, 2.2, 1.6);
  room.position.set(0, -0.02, 0.16);
  S.scene.add(room);
  // the shadow on the real wall: a hyena's head, rising behind the lamp
  const rc = paint(
    0.6,
    0.6,
    (x) => {
      x.fillStyle = "#000";
      x.save();
      x.translate(-0.3, 0.3);
      x.scale(0.0006, -0.0006);
      x.fill(new Path2D(SH.hyena));
      x.restore();
    },
    900,
  );
  const blurred = document.createElement("canvas");
  blurred.width = rc.width;
  blurred.height = rc.height;
  const bx = blurred.getContext("2d");
  bx.filter = "blur(10px)";
  bx.drawImage(rc, 0, 0);
  const roomShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.6, 0.6),
    new THREE.MeshBasicMaterial({
      map: tex(blurred),
      transparent: true,
      depthWrite: false,
      color: "#000",
      opacity: 0.92,
    }),
  );
  roomShadow.position.set(0.02, 0.0, -0.616);
  roomShadow.renderOrder = 3;
  S.scene.add(roomShadow);
  const roomEyes = new THREE.Mesh(
    new THREE.CircleGeometry(0.011, 24),
    new THREE.MeshBasicMaterial({ color: new THREE.Color("#c9f59a").multiplyScalar(4.5) }),
  );
  roomEyes.position.z = -0.6155;
  S.scene.add(roomEyes);
  const roomEye2 = roomEyes.clone();
  S.scene.add(roomEye2);

  // —— camera: one path through the whole set ——
  const C0 = H.toGirl,
    P0 = H.pull;
  const camT = track([
    [14.4, [0, -0.06, 0.33, 0, -0.062, -0.145]],
    [21.5, [-0.004, -0.064, 0.26, -0.002, -0.066, -0.145]],
    [24.2, [0.002, -0.062, 0.225, 0.003, -0.066, -0.15]],
    [28.6, [0.004, -0.06, 0.215, 0.006, -0.064, -0.15]],
    [30.0, [0.03, -0.048, 0.2, 0.034, -0.042, -0.145]],
    [36.0, [0.036, -0.022, 0.13, 0.038, -0.012, -0.145]],
    [40.6, [0.04, 0.006, 0.075, 0.041, 0.012, -0.145]],
    [C0[0], [0.04, 0.006, 0.075, 0.041, 0.012, -0.145]],
    [C0[1], [-0.012, -0.098, 0.03, -0.011, -0.1, -0.085]],
    [H.out + 0.2, [-0.012, -0.098, 0.026, -0.011, -0.1, -0.085]],
    [H.out + 0.5, [0.046, 0.012, 0.13, 0.048, 0.018, -0.145]],
    [H.relight + 0.3, [0.046, 0.012, 0.128, 0.048, 0.018, -0.145]],
    [H.relight + 2.6, [0.0, -0.058, 0.31, 0.0, -0.062, -0.145]],
    [P0[0], [0.0, -0.058, 0.3, 0.0, -0.062, -0.145]],
    [P0[1], [0.0, 0.035, 1.2, 0.0, 0.015, -0.1]],
    [63.2, [0.0, 0.03, 1.1, 0.0, 0.02, -0.1]],
  ]);
  let focus = 0.3,
    aper = 6;
  return {
    S,
    texts(t) {
      const k = seg(t, H.title, H.title + 0.9);
      return k > 0.99
        ? [{ id: "title", text: "እንግዳ THE GUEST", x0: 160, y0: 1250, x1: 920, y1: 1420 }]
        : [];
    },
    update(t) {
      // —— light: the lamp, the gutter, the blow, the dark, the relight ——
      const gut =
        t > H.gutter[0] && t < H.gutter[1]
          ? 1 - 0.85 * Math.sin(Math.PI * seg(t, H.gutter[0], H.gutter[1]))
          : 1;
      const blown = ss(seg(t, H.blow + 0.15, H.out));
      const relit = ss(seg(t, H.relight, H.relight + 0.35));
      const lampK = (t < H.out ? 1 - blown : relit) * gut;
      const f = fl(t) * (t > H.blow - 0.3 && t < H.out ? 1 + 0.25 * Math.sin(t * 40) : 1);
      const layersK =
        t < H.out
          ? 1 - ss(seg(t, H.blow + 0.1, H.out))
          : ss(seg(t, H.relight + 0.15, H.relight + 0.7));
      sky.material.color.setScalar(0.15 + 0.85 * layersK);
      outM.visible = layersK > 0.3;
      U.uLit.value = 0.95 * f * Math.min(layersK, 0.25 + 0.75 * gut) * (t < H.out ? 1 : 1);
      S.key.intensity =
        0.28 * (t < H.out ? layersK * gut : ss(seg(t, H.relight + 0.3, H.relight + 1)));
      S.amb.intensity = 0.035 * (t < H.out ? layersK : ss(seg(t, H.relight + 0.3, H.relight + 1)));
      K.flame.visible = lampK > 0.02;
      K.flame.scale.set(
        0.9 + 0.1 * f,
        (0.75 + 0.25 * f) *
          (0.4 + 0.6 * lampK) *
          (t > H.blow && t < H.out ? 1 - 0.6 * seg(t, H.blow, H.blow + 0.3) : 1),
        1,
      );
      K.flame.rotation.z =
        0.08 * Math.sin(t * 3.3) +
        (t > H.blow && t < H.out ? -0.5 * seg(t, H.blow, H.blow + 0.25) : 0) +
        (t > H.gutter[0] && t < H.gutter[1] ? -0.6 * (1 - gut) : 0);
      K.flame.material.userData.u.uGlowLit.value = lampK * f;
      lampGlow.userData.set(0.55 * lampK * f);
      // —— the doorway: knocks, the door opens, the guest, he bows and steps in; the door shuts in the gutter; open and swinging after ——
      const open =
        t < H.seated
          ? ss(seg(t, H.door[0], H.door[1]))
          : t < H.relight
            ? 0
            : 0.78 + 0.14 * Math.sin((t - H.relight) * 2.1) * Math.exp(-(t - H.relight) * 0.15);
      const knockShake = H.knock.reduce(
        (a, k) =>
          a + (t > k && t < k + 0.12 ? 0.0003 * Math.sin((t - k) * 260) * (1 - (t - k) / 0.12) : 0),
        0,
      );
      door.scale.x = Math.max(0.08, 1 - 0.9 * open);
      door.position.x = DOOR.x0 + knockShake;
      door.material.map.repeat.x = 1;
      const inDoor = t > H.door[0] && t < H.seated;
      gs.legs.visible = inDoor;
      const bow =
        ss(seg(t, H.bow[0], H.bow[0] + 0.5)) * (1 - ss(seg(t, H.bow[1] + 0.2, H.bow[1] + 0.8)));
      const step = eio(seg(t, H.step[0], H.step[1]));
      gs.legs.position.x = 0.003 + 0.05 * step;
      gs.legs.position.y = FY + 0.0006 * Math.abs(Math.sin(step * Math.PI * 3));
      gs.torso.rotation.z = -0.38 * bow;
      gs.head.rotation.z = -0.3 * bow - 0.04 * Math.sin(t * 0.8);
      gs.arm.rotation.z = 0.05 * Math.sin(t * 1.3);
      // —— the seated guest: eats, laughs; gone after the dark ——
      const seated = t >= H.seated && t < H.out + 0.6;
      G.body.visible = seated;
      G.stool.visible = t >= H.seated;
      const eat = env(t, H.bread - 0.5, H.bread + 1.6, 0.5, 0.7);
      const laugh =
        t > H.laugh[0] && t < H.laugh[1] ? Math.sin(Math.PI * seg(t, H.laugh[0], H.laugh[1])) : 0;
      const shake = laugh * Math.sin(t * 26) * 0.02;
      G.upper.rotation.z = -0.35 * eat + 0.1 * laugh;
      G.fore.rotation.z = -1.1 * eat - 0.2 * laugh + 0.04 * Math.sin(t * 1.1);
      G.head.rotation.z = 0.16 * laugh + 0.05 * eat + shake * 2;
      G.body.rotation.z = shake * 0.6;
      G.body.position.y = FY + 0.0226 + Math.abs(shake) * 0.006;
      // —— the shadow: a man, then the head stretches into a muzzle, then the jaws open ——
      const u = eio(seg(t, H.morph[0], H.morph[1])),
        v = eio(seg(t, H.jaws[0], H.jaws[1]));
      shadow.visible = seated && lampK > 0.02;
      drawShadow(u, v, 0, 0);
      shadow.scale.setScalar(1 + 0.02 * (f - 1) * 3);
      shadow.position.y = SY + Math.abs(shake) * 0.01 + 0.002 * (f - 1);
      shadow.material.opacity = 0.62 * Math.min(1, lampK);
      shadow.rotation.z = G.body.rotation.z * 0.5;
      // the eyes in the dark
      const eyesK = env(t, H.eyes[0], H.eyes[1] + 0.2, 0.12, 0.25);
      wallEyes.visible = eyesK > 0.01;
      wallEyes.material.userData.u.uGlowLit.value = eyesK;
      wallEyes.scale.y = Math.max(0.05, eyesK);
      // —— grandmother: turns to the door, beckons; the girl watches, then blows ——
      const turn = ss(seg(t, H.knock[0] + 0.2, H.knock[0] + 0.8));
      M.head.rotation.z = 0.08 * turn + 0.02 * Math.sin(t * 0.7);
      const bk =
        t > H.beckon[0] && t < H.beckon[1]
          ? Math.sin(Math.PI * seg(t, H.beckon[0], H.beckon[1]))
          : 0;
      M.arm.rotation.z = 0.9 * bk + 0.25 * bk * Math.sin(t * 9);
      const look =
        ss(seg(t, H.door[0] + 0.3, H.door[0] + 1)) *
        (1 - ss(seg(t, H.seated + 0.5, H.seated + 1.2)));
      const lean = ss(seg(t, H.blow - 0.5, H.blow)) * (1 - ss(seg(t, H.out + 0.2, H.out + 0.6)));
      C.head.rotation.z =
        0.12 * look -
        0.02 +
        0.14 * ss(seg(t, H.morph[0], H.morph[0] + 1)) * (1 - lean) -
        0.28 * lean;
      C.body.rotation.z = -0.06 * lean;
      // —— the room: spill on the wall and table, the risen shadow, its eyes, the title ——
      const out = seg(t, P0[0] + 1, P0[1]);
      spill.material.uniforms.k.value = 0.26 * ss(out) * f;
      room.intensity = 0.05 * ss(out) * f;
      S.key.intensity *= 1 - ss(seg(t, P0[0] + 0.3, P0[0] + 2.2));
      S.amb.intensity *= 1 - ss(seg(t, P0[0] + 0.3, P0[0] + 2.2));
      const rise = eo(seg(t, H.rise[0], H.rise[1]));
      roomShadow.position.y = -0.06 + 0.29 * rise;
      roomShadow.visible = t > H.rise[0];
      roomShadow.rotation.z = -0.12 * (1 - rise) + 0.04 * Math.sin(t * 0.6);
      const re = ss(seg(t, H.roomEyes, H.roomEyes + 0.2));
      for (const [m, ex, ey] of [
        [roomEyes, 535, 405],
        [roomEye2, 572, 398],
      ]) {
        m.visible = re > 0.01;
        m.scale.set(1, Math.max(0.05, re) * 0.45, 1);
        m.position.set(
          roomShadow.position.x - 0.3 + 0.0006 * ex,
          roomShadow.position.y + 0.3 - 0.0006 * ey,
          -0.6152,
        );
      }
      title.userData.reveal(eo(seg(t, H.title, H.title + 0.9)));
      // —— camera and focus ——
      const p = camT(t);
      aim(cam, p, t, { hand: t > P0[0] ? 0.0012 : 0.0005 });
      const dWall = p[2] + 0.145,
        dGirl = p[2] + 0.082,
        dDoor = p[2] + 0.153,
        dGuest = p[2] + 0.12;
      if (t < H.rack[0]) focus = p[2] + 0.1;
      else if (t < H.seated) focus = lerp(p[2] + 0.1, dDoor, ss(seg(t, H.rack[0], H.rack[1])));
      else if (t < 34) focus = dGuest;
      else if (t < C0[0]) focus = lerp(dGuest, dWall, ss(seg(t, 34, 36.5)));
      else if (t < H.out + 0.3) focus = dGirl;
      else if (t < P0[0]) focus = p[2] + 0.12;
      else focus = lerp(p[2] + 0.12, p[2] + 0.0, ss(seg(t, P0[0], P0[1])));
      aper = t > P0[0] ? lerp(6, 2.2, ss(seg(t, P0[0], P0[1]))) : 6;
      this._fade = 1 - ss(seg(t, H.fade[0], H.fade[1]));
      this._dark = layersK;
    },
    post() {
      return { focus, aper, maxCoc: 10, bloom: { strength: 0.38, radius: 0.55, threshold: 1.05 } };
    },
    grade() {
      const d = this._dark;
      return {
        expo: 1.0,
        vig: 0.55,
        sat: 0.92,
        contrast: 0.18,
        lift: [0.006 * d, 0.002 * d, 0],
        gain: [1.04, 0.99, 0.92],
        fade: this._fade,
      };
    },
  };
}
