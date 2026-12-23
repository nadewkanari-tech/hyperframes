// node tools/sheet.cjs out.png "js using g (ctx 1080x1920)" ; loads the engine and runs the snippet once
const { chromium } = require("playwright"),
  fs = require("fs"),
  path = require("path");
(async () => {
  const [out, code] = process.argv.slice(2),
    dir = path.join(__dirname, "../engine"),
    b = await chromium.launch(),
    p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on("pageerror", (e) => console.log("ERR", e.message, (e.stack || "").split("\n")[1]));
  p.on("console", (m) => console.log(m.text()));
  await p.setContent('<body style="margin:0"><canvas id=c width=1080 height=1920></canvas>');
  for (const f of ["core", "horse", "human", "env"])
    if (fs.existsSync(`${dir}/${f}.js`))
      await p.addScriptTag({ content: fs.readFileSync(`${dir}/${f}.js`, "utf8") });
  await p.addScriptTag({
    content: `{const g=c.getContext("2d");${fs.existsSync(code) ? fs.readFileSync(code, "utf8") : code}}`,
  });
  await p.screenshot({ path: out });
  await b.close();
})();
