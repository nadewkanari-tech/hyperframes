// Writes music/story.json (the timeline T and the voice cues) from story.js, for the Python score and mix
import fs from "node:fs";
const D = new URL("..", import.meta.url).pathname;
const m = await import(
  "data:text/javascript," + encodeURIComponent(fs.readFileSync(D + "story.js", "utf8"))
);
fs.writeFileSync(D + "music/story.json", JSON.stringify({ ...m.T, VO: m.VO, DUR: m.DUR }, null, 1));
console.log("music/story.json");
