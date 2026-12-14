// Render a test page for a kit drawing: node tools/still.mjs <test.js> <out.png> [t]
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
const kit = ["kit.js", "cast.js", "sets.js"]
  .filter((f) => fs.existsSync(path.join(root, "scripts", f)))
  .map((f) => fs.readFileSync(path.join(root, "scripts", f), "utf8"))
  .join("\n");
const [test, out, t = "0"] = process.argv.slice(2);
const body = fs.readFileSync(test, "utf8");
const html = `<!doctype html><html><body style="margin:0;background:#000"><svg id="s" width="1920" height="1080" viewBox="0 0 1920 1080"></svg>
<script>${rough}\nconst ROUGH=rough;</script><script>const FX="t";${pf}${fl}${kit}
const svg=document.getElementById("s"); stdDefs(svg); const defs=defsOf(svg); const T=${t};
${body}</script></body></html>`;
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  p.on("pageerror", (e) => console.log("ERR", e.message));
  p.on("console", (m) => console.log("LOG", m.text()));
  await p.setContent(html);
  await p.waitForTimeout(300);
  await p.screenshot({ path: out });
  await b.close();
})();
