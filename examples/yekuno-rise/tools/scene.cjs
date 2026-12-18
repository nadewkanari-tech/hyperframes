// Preview a scene: node tools/scene.cjs scenes/02-roha.js out/prefix t1 t2 ...   (times are scene-local seconds)
const { chromium } = require("playwright");
const fs = require("fs"),
  path = require("path");
const root = path.resolve(__dirname, "..");
const V = path.join(root, "scripts/vendor");
const rough = fs.readFileSync(path.join(V, "rough-4.6.6.iife.txt"), "utf8");
const pf =
  "const PF=(function(){var module={exports:{}},exports=module.exports;" +
  fs.readFileSync(path.join(V, "perfect-freehand-1.2.2.cjs.txt"), "utf8") +
  "\nreturn module.exports;})();";
const fl =
  "const FLUBBER=(function(){var module={exports:{}},exports=module.exports;" +
  fs.readFileSync(path.join(V, "flubber-0.4.2.umd.txt"), "utf8") +
  "\nreturn module.exports;})();";
const kit = ["kit.js", "rig.js", "sets.js"]
  .map((f) => fs.readFileSync(path.join(root, "scripts", f), "utf8"))
  .join("\n");
const [scene, prefix, ...times] = process.argv.slice(2);
const body = fs.readFileSync(scene, "utf8");
const meta = Object.fromEntries(
  [...body.split("\n")[0].matchAll(/(\w+)=(\S+)/g)].map((m) => [m[1], m[2]]),
);
const html = `<!doctype html><html><head><style>@font-face{font-family:"Noto Serif Ethiopic";src:url("${root}/assets/fonts/noto-serif-ethiopic-700.woff2");font-weight:700}@font-face{font-family:"EB Garamond";src:url("${root}/assets/fonts/EBGaramond-400.woff2")}@font-face{font-family:"EB Garamond";font-weight:700;src:url("${root}/assets/fonts/EBGaramond-700.woff2")}</style></head><body style="margin:0;background:${meta.bg || "#000"}"><svg id="s" width="1080" height="1920" viewBox="0 0 1080 1920"></svg>
<script>${rough}\nconst ROUGH=rough;</script><script>const FX="${meta.id}";${pf}${fl}${kit}
const DUR=${meta.dur}; const svg=document.getElementById("s"); stdDefs(svg); const defs=defsOf(svg);
${body}
window.__render=render;</script></body></html>`;
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on("pageerror", (e) => console.log("ERR", e.message));
  p.on("console", (m) => console.log("LOG", m.text()));
  const f = path.join(root, "out", "_scene.html");
  fs.writeFileSync(f, html);
  await p.goto("file://" + f);
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(300);
  if (await p.evaluate(() => !!window.CHK))
    console.log(JSON.stringify(await p.evaluate(() => window.CHK())));
  for (const t of times) {
    // step from 0 so springs settle like the real render
    await p.evaluate((t) => {
      for (let u = Math.max(0, t - 1); u < t; u += 1 / 24) __render(u);
      __render(t);
    }, +t);
    await p.screenshot({ path: `${prefix}_${t}.jpg`, type: "jpeg", quality: 85 });
  }
  await b.close();
})();
