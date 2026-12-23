// Grab frames of the built page: node tools/frames.cjs <outdir> <t> [<t> ...]
// Serves the project over http (WebGL needs same-origin images), seeks the root timeline (with events, so the
// render callback runs) and screenshots each time; progress goes to <outdir>/log.txt.
const { chromium } = require("playwright");
const http = require("http"),
  fs = require("fs"),
  path = require("path");
const root = path.resolve(__dirname, "..");
const srv = http.createServer((q, r) => {
  const f = path.join(root, decodeURIComponent(q.url.split("?")[0]));
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) {
    r.writeHead(404);
    return r.end();
  }
  r.writeHead(200);
  fs.createReadStream(f).pipe(r);
});
(async () => {
  const [out, ...ts] = process.argv.slice(2);
  fs.mkdirSync(out, { recursive: true });
  const log = (m) => fs.appendFileSync(path.join(out, "log.txt"), m + "\n");
  await new Promise((ok) => srv.listen(0, ok));
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on("pageerror", (e) => log("ERR " + e.message));
  p.on("crash", () => log("CRASH"));
  await p.addInitScript(() => {
    window.__timelines = {};
  });
  await p.goto(`http://127.0.0.1:${srv.address().port}/index.html`, {
    waitUntil: "domcontentloaded",
  });
  await new Promise((r) => setTimeout(r, 5000));
  for (const t of ts) {
    const ms = await p.evaluate((t) => {
      const a = performance.now();
      window.__timelines.main.seek(+t, false);
      return performance.now() - a;
    }, t);
    await p.screenshot({
      path: path.join(out, `f${String(t).padStart(6, "0")}.jpg`),
      type: "jpeg",
      quality: 80,
    });
    log(`t=${t} ${ms.toFixed(0)}ms`);
  }
  await b.close();
  srv.close();
  process.exit(0);
})();
