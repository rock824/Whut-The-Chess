import { execFileSync } from "node:child_process";
import { gzipSync } from "node:zlib";
import { createHash } from "node:crypto";
import { writeFileSync, mkdirSync, mkdtempSync } from "node:fs";
import { join } from "node:path";

// Only export the reviewed web files from one immutable revision.
const assets = ["index.html","404.html","styles.css","config.js","app.js","engine.js","search-worker.js","match.js","positions.js","effects.js",
  "strategy-data.js","practice.js","coach-whit.js","sw.js","manifest.webmanifest",
  "local-game.js","knight-192.png","knight-512.png","whit-knight.svg"];
const git = (...args) => execFileSync("git", ["-c", "core.autocrlf=false", ...args]);
const commit = git("rev-parse","HEAD").toString().trim();
const files = assets.map(name => [name, git("show",commit + ":" + name)]);
// The disk-only script is never requested by the web client.
const size = files.reduce((n,[name,content]) => n + (name === "local-game.js" ? 0 : gzipSync(content).length), 0);
console.log("Compressed disk-only script (bytes)",gzipSync(new Map(files).get("local-game.js")).length);
console.log("Compressed web payload (bytes)",size);
if (size > 100 * 1024) throw Error("Static payload exceeds 100 KiB gzip budget");
if (/<(?:image|script|foreignObject)|href\s*=|data:/i.test(files.at(-1)[1].toString()))
  throw Error("The knight badge must remain self-contained vector geometry");
mkdirSync("dist",{recursive:true});
const stage = mkdtempSync("dist/rc-");
for (const [name,data] of files) writeFileSync(join(stage,name),data);
// A single downloadable HTML file for players who don't want to unpack a ZIP.
const source = new Map(files);
const standalone = "Whit-the-Chess-" + commit.slice(0,12) + ".html";
const html = source.get("index.html").toString()
  .replace(/<script>\s*if \(location\.protocol[\s\S]*?<\/script>/,"")
  .replace(/<link rel="apple-touch-icon"[^>]+>/,"")
  .replace('<link rel="stylesheet" href="styles.css">',()=>"<style>"+source.get("styles.css")+"</style>")
  .replace(/<script src="config.js"[\s\S]*?<\/body>/,()=>"<script>"+source.get("local-game.js")+"</script>\n</body>")
  .replaceAll('src="whit-knight.svg"','src="data:image/svg+xml;base64,'+source.get("whit-knight.svg").toString("base64")+'"');
if (/<\/(script|style)>/i.test(source.get("local-game.js").toString()) ||
    /<(?:script|img|link)[^>]+(?:src|href)="(?!data:)/i.test(html))
  throw Error("Check standalone HTML dependencies");
writeFileSync(join(stage,standalone),html);
process.env.CHESS_STANDALONE = join(stage,standalone);
process.env.CHESS_ROOT = stage;
await import("./tests/browser-smoke.mjs");
writeFileSync(join("dist",standalone),html);
const archive = "Whit-the-Chess-" + commit.slice(0,12) + ".zip";
const zip = git("archive","--format=zip",commit,"--",...assets);
const digest = createHash("sha256").update(zip).digest("hex");
writeFileSync(join("dist",archive),zip);
writeFileSync(join("dist",archive + ".sha256"),digest + "  " + archive + "\n");
console.log(archive,digest);
