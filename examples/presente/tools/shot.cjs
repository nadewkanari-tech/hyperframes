const { chromium } = require("playwright");
(async () => {
  const [, , url, out] = process.argv;
  const b = await chromium.launch({ args: ["--allow-file-access-from-files"] });
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on("console", (m) => console.log("console:", m.text()));
  p.on("pageerror", (e) => console.log("ERR", e.message));
  await p.goto(url);
  await p.waitForFunction(() => document.title === "done", null, { timeout: 30000 });
  await p.screenshot({ path: out, type: "jpeg", quality: 85 });
  await b.close();
})();
