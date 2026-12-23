// Render a kit test page: node tools/still.cjs <test.js> <out.png> [t] [w] [h]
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
  .filter((f) => fs.existsSync(path.join(root, "scripts", f)))
  .map((f) => fs.readFileSync(path.join(root, "scripts", f), "utf8"))
  .join("\n");
const [test, out, t = "0", w = "1080", h = "1920"] = process.argv.slice(2);
const body = fs.readFileSync(test, "utf8");
const html = `<!doctype html><html><head><style>@font-face{font-family:"Noto Serif Ethiopic";src:url("file://${root}/assets/fonts/noto-serif-ethiopic-700.woff2");font-weight:700}@font-face{font-family:"EB Garamond";src:url("file://${root}/assets/fonts/EBGaramond-400.woff2")}</style></head><body style="margin:0;background:#000"><svg id="s" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"></svg>
<script>${rough}\nconst ROUGH=rough;</script><script>const FX="t";${pf}${fl}${kit}
const svg=document.getElementById("s"); stdDefs(svg); const defs=defsOf(svg); const T=${t};
${body}</script></body></html>`;
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: +w, height: +h } });
  p.on("pageerror", (e) => console.log("ERR", e.message));
  p.on("console", (m) => console.log("LOG", m.text()));
  const f = path.join(root, "out", "_still.html");
  fs.writeFileSync(f, html);
  await p.goto("file://" + f);
  await p.waitForTimeout(400);
  await p.screenshot({ path: out });
  await b.close();
})();
