// node tools/frames.cjs outdir scale t1 t2 ... : draws film frames straight from the engine, fast, for review
const { chromium } = require("playwright"),
  fs = require("fs"),
  path = require("path");
(async () => {
  const [out, sc, ...ts] = process.argv.slice(2),
    dir = path.join(__dirname, "../engine"),
    b = await chromium.launch(),
    p = await b.newPage({ viewport: { width: 400, height: 400 } });
  fs.mkdirSync(out, { recursive: true });
  p.on("pageerror", (e) =>
    console.log("ERR", e.message, (e.stack || "").split("\n").slice(1, 3).join("|")),
  );
  await p.setContent("<canvas id=c width=1080 height=1920></canvas><canvas id=d></canvas>");
  for (const f of ["core", "horse", "human", "env", "scenes"])
    await p.addScriptTag({ content: fs.readFileSync(`${dir}/${f}.js`, "utf8") });
  for (const t of ts) {
    const r = await p.evaluate(
      ([t, sc]) => {
        const a = performance.now();
        try {
          FILM.film(c.getContext("2d"), t);
        } catch (e) {
          return [e.stack.slice(0, 400)];
        }
        d.width = 1080 * sc;
        d.height = 1920 * sc;
        const q = d.getContext("2d");
        q.imageSmoothingQuality = "high";
        q.drawImage(c, 0, 0, d.width, d.height);
        const u = d.toDataURL("image/jpeg", 0.88);
        return [Math.round(performance.now() - a), u];
      },
      [+t, +sc],
    );
    if (!r[1]) console.log(t, r[0]);
    else {
      fs.writeFileSync(
        `${out}/f${(+t).toFixed(2).padStart(6, "0")}.jpg`,
        Buffer.from(r[1].split(",")[1], "base64"),
      );
      if (process.env.V) console.log(t, r[0], "ms");
    }
  }
  await b.close();
})();
