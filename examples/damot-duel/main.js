// Damot Duel — a fight test in the 2.5D pixel-diorama style (lemo-opuscar hd-2d): pixel sprites in a lit 3D set
import * as THREE from "three";
import { makePost } from "./post_ts.js";
import { DUR, shotAt } from "./story.js";
import { makeFighter, FW, FH } from "./fighters.js";
import { drawOverlay, overlayReady } from "./ui.js";

const W = 1920,
  H = 1080,
  Q = new URLSearchParams(location.search);
if (Q.has("sheet")) {
  const cv = document.getElementById("ov"),
    g = cv.getContext("2d");
  g.imageSmoothingEnabled = false;
  g.fillStyle = "#4a4250";
  g.fillRect(0, 0, W, H);
  const f = makeFighter(Q.get("sheet") || "damot"),
    sc = 2,
    per = 6;
  f.names.forEach((n, i) => {
    const r = Math.floor(i / per),
      c = i % per;
    g.drawImage(f.canvas, i * FW, 0, FW, FH, c * FW * sc, r * FH * sc, FW * sc, FH * sc);
    g.fillStyle = "#fff";
    g.font = "14px monospace";
    g.fillText(n, c * FW * sc + 4, r * FH * sc + 14);
  });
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
  const camera = new THREE.PerspectiveCamera(34, W / H, 0.3, 2000);
  const S = (await import("./arena.js")).buildArena();
  const post = makePost(renderer, S.scene, camera, W, H, { ssaa: SS });
  const V = post.vig.uniforms;
  renderer.domElement.style.width = W + "px";
  renderer.domElement.style.height = H + "px";
  await overlayReady();
  const TILT = Q.has("tilt");
  const _v = new THREE.Vector3();
  const proj = (p) => {
    _v.copy(p).project(camera);
    return { x: (_v.x * 0.5 + 0.5) * W, y: (-_v.y * 0.5 + 0.5) * H, z: _v.z };
  };
  window.DUR = DUR;
  window.render = (t) => {
    const shot = shotAt(t);
    V.fade.value = 1;
    post.bloom.radius = 0.75;
    post.bloom.threshold = 0.85;
    V.contrast.value = 0.2;
    const st = S.update(t, shot, camera, post, renderer);
    camera.updateMatrixWorld();
    if (TILT) {
      post.dof.tiltAmt = 10;
      const c = proj(S.hero());
      post.dof.tiltC = Math.min(0.8, Math.max(0.2, 1 - c.y / H));
      post.dof.tiltW = S.tilt(shot).w;
      post.dof.tiltF = 0.3;
      V.sat.value *= 1.12;
      V.contrast.value = 0.26;
    }
    if (Q.has("nodof")) post.dof.maxCoc = 0;
    post.composer.render();
    drawOverlay(
      t,
      shot,
      st.hits.map((h) => ({ ...h, screen: proj(h.pos) })),
    );
  };
  window.READY = true;
}
