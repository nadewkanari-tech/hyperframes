// King of Damot — 2.5D pixel diorama (lemo-opuscar hd-2d style)
import * as THREE from "three";
import { makePost } from "./post_ts.js";
import { DUR, SET_OF, shotAt } from "./story.js";
import { makeChar, makeAngel, FH } from "./chars.js";
import { drawOverlay, overlayReady } from "./ui.js";

const W = 1920,
  H = 1080,
  Q = new URLSearchParams(location.search);
if (Q.has("sheet")) {
  const cv = document.getElementById("ov"),
    g = cv.getContext("2d");
  g.imageSmoothingEnabled = false;
  g.fillStyle = "#2a2430";
  g.fillRect(0, 0, W, H);
  const rows = [
    ["king", "king"],
    ["raider", "raider"],
    ["raider", "raider2"],
    ["woman", "woman"],
    ["monk", "monk"],
    ["priest", "priest"],
    ["guard", "guard"],
  ];
  let y = 8;
  for (const [k, c] of rows) {
    const ch = makeChar(k, c);
    const img = ch.mesh.material.map.image;
    g.drawImage(img, 8, y, img.width * 2.4, img.height * 2.4);
    y += FH * 2.4 + 4;
  }
  const an = makeAngel();
  const ai = an.mesh.material.map.image;
  g.drawImage(ai, 1500, 20, ai.width * 2.4, ai.height * 2.4);
  window.DUR = 1;
  window.render = () => {};
  window.READY = true;
} else {
  const SS = +(Q.get("ss") ?? 2);
  const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(W, H);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  document.getElementById("stage").appendChild(renderer.domElement);
  const camera = new THREE.PerspectiveCamera(32, W / H, 0.3, 2000);
  const ONLY = Q.get("only"),
    sets = {};
  const want = (id) => !ONLY || ONLY === id;
  if (want("map")) sets.map = (await import("./map.js")).buildMap();
  if (want("village")) sets.village = (await import("./village.js")).buildVillage();
  if (want("court")) sets.court = (await import("./court.js")).buildCourt();
  const post = makePost(renderer, Object.values(sets)[0].scene, camera, W, H, { ssaa: SS });
  const V = post.vig.uniforms;
  renderer.domElement.style.width = W + "px";
  renderer.domElement.style.height = H + "px";
  await overlayReady();
  const TILT = Q.has("tilt"),
    TILT_C = { mapTop: 0.5, mapPush: 0.5, after: 0.48, angel: 0.52, throne: 0.5 };
  const _v = new THREE.Vector3();
  function tiltCenter(S, shot) {
    if (TILT_C[shot.id] != null) return TILT_C[shot.id];
    const h = S.hero && S.hero(shot);
    if (!h) return 0.45;
    camera.updateMatrixWorld();
    _v.copy(h).project(camera);
    return Math.min(0.8, Math.max(0.2, _v.y * 0.5 + 0.5));
  }
  window.DUR = DUR;
  window.render = (t) => {
    const shot = shotAt(t),
      sid = SET_OF[shot.id];
    let L = [];
    if (sid && sets[sid]) {
      const S = sets[sid];
      post.dof.scene = S.scene;
      if (post.dof.ao) post.dof.ao.scene = S.scene;
      V.fade.value = 1;
      post.bloom.strength = 0.55;
      post.bloom.radius = 0.75;
      post.bloom.threshold = 0.85;
      renderer.toneMappingExposure = 1.15;
      V.warm.value = 0.1;
      V.sat.value = 1.05;
      V.amt.value = 0.62;
      V.contrast.value = 0.2;
      S.update(t, shot, camera, post, renderer);
      if (TILT) {
        post.dof.tiltAmt = 17;
        post.dof.tiltC = tiltCenter(S, shot);
        post.dof.tiltW = (S.tilt && S.tilt(shot) && S.tilt(shot).w) || 0.075;
        post.dof.tiltF = 0.3;
        post.dof.maxCoc = Math.max(post.dof.maxCoc, 24);
        V.sat.value *= 1.16;
        V.contrast.value = 0.28;
      }
      if (Q.has("nodof")) post.dof.maxCoc = 0;
      post.composer.render();
      if (S.labels) {
        camera.updateMatrixWorld();
        L = S.labels.map((l) => {
          _v.copy(l.pos).project(camera);
          return {
            ...l,
            screen: { x: (_v.x * 0.5 + 0.5) * W, y: (-_v.y * 0.5 + 0.5) * H, z: _v.z },
          };
        });
      }
    } else {
      renderer.setRenderTarget(null);
      renderer.setClearColor("#000");
      renderer.clear();
    }
    drawOverlay(t, shot, L);
  };
  window.READY = true;
}
