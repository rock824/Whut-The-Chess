import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
const readText = name => readFileSync(name, "utf8").replaceAll("\r\n","\n");
const source = readText("sw.js");
const files = JSON.parse(source.match(/const assets = (\[[^;]+\]);/)[1]);
const hash = createHash("sha256");
for (const name of files) {
  hash.update(name);
  hash.update(name.endsWith(".png") ? readFileSync(name) : readText(name));
}
const revised = source.replace(/const revision = "[^"]+";/, 'const revision = "' + hash.digest("hex").slice(0,20) + '";');
if (source !== revised) {
  if (!process.argv.includes("--write")) throw Error("Refresh the offline revision with npm run offline:refresh");
  writeFileSync("sw.js", revised);
}
