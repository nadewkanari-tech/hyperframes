// A scene over its plate at film-local time t: node tools/frame.cjs scenes/<x>.js <t> <out.jpg> [plateDir]
// The plate frame comes from plates/<plate>/f_NNNN.jpg (or plateDir), the track from that folder's track.json.
const { chromium } = require("playwright");
const fs = require("fs"),
  path = require("path");
const root = path.resolve(__dirname, "..");
const V = path.join(root, "scripts/vendor");
const rough = fs
  .readFileSync(path.join(V, "rough-4.6.6.iife.txt"), "utf8")
  .replace(/Math\.random\(\)/g, "0.5");
const pf =
  "const PF=(function(){var module={exports:{}},exports=module.exports;" +
  fs.readFileSync(path.join(V, "perfect-freehand-1.2.2.cjs.txt"), "utf8") +
  "\nreturn module.exports;})();";
const fl =
  "const FLUBBER=(function(){var module={exports:{}},exports=module.exports;" +
  fs.readFileSync(path.join(V, "flubber-0.4.2.umd.txt"), "utf8") +
  "\nreturn module.exports;})();";
const kit = ["kit.js", "rig.js", "sets.js", "cast.js"]
  .map((f) => fs.readFileSync(path.join(root, "scripts", f), "utf8"))
  .join("\n");
const [scene, tStr, out, dirArg] = process.argv.slice(2);
const body = fs.readFileSync(scene, "utf8");
const meta = Object.fromEntries(
  [...body.split("\n")[0].matchAll(/(\w+)=(\S+)/g)].map((m) => [m[1], m[2]]),
);
const t = parseFloat(tStr);
let plateImg = "",
  track = "null";
if (meta.plate) {
  const dir = dirArg || path.join(root, "plates", meta.plate);
  const tj = path.join(dir, "track.json");
  if (fs.existsSync(tj)) {
    const T = JSON.parse(fs.readFileSync(tj, "utf8"));
    const sj = path.join(dir, "skyline.json");
    if (fs.existsSync(sj)) T.sky = JSON.parse(fs.readFileSync(sj, "utf8"));
    track = JSON.stringify(T);
    const n = T.frames;
    const want = Math.min(n, Math.max(1, Math.round(t * 24) + 1));
    // nearest rendered frame
    const have = fs
      .readdirSync(dir)
      .filter((f) => /^f_\d+\.jpg$/.test(f))
      .map((f) => parseInt(f.slice(2, 6)));
    if (have.length) {
      const best = have.reduce((a, b) => (Math.abs(b - want) < Math.abs(a - want) ? b : a));
      plateImg = "file://" + path.join(dir, `f_${String(best).padStart(4, "0")}.jpg`);
    }
  }
}
const html = `<!doctype html><html><head><style>@font-face{font-family:"EB Garamond";src:url("file://${root}/assets/fonts/EBGaramond-400.woff2")}@font-face{font-family:"EB Garamond";font-weight:700;src:url("file://${root}/assets/fonts/EBGaramond-700.woff2")}@font-face{font-family:"Noto Serif Ethiopic";font-weight:700;src:url("file://${root}/assets/fonts/noto-serif-ethiopic-700.woff2")}
body{margin:0;background:#000}#pl{position:absolute;left:0;top:0;width:1080px;height:1920px}#s{position:absolute;left:0;top:0}</style></head><body>
${plateImg ? `<img id="pl" src="${plateImg}">` : ""}<svg id="s" width="1080" height="1920" viewBox="0 0 1080 1920"></svg>
<script>${rough}\nconst ROUGH=(function(){return rough;})();</script><script>const FX="t";${pf}${fl}${kit}
const TRACK=${track}; const DUR=${meta.dur};
const svg=document.getElementById("s"); stdDefs(svg); const defs=defsOf(svg);
${body}
render(${t});</script></body></html>`;
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on("pageerror", (e) => console.log("ERR", e.message));
  p.on("console", (m) => console.log("LOG", m.text()));
  fs.mkdirSync(path.join(root, "out"), { recursive: true });
  const f = path.join(root, "out", "_frame.html");
  fs.writeFileSync(f, html);
  await p.goto("file://" + f);
  await p.waitForTimeout(500);
  await p.screenshot({ path: out, type: out.endsWith(".png") ? "png" : "jpeg", quality: 85 });
  await b.close();
})();
