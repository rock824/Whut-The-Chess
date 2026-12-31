import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { chromium, firefox, webkit } from "playwright";
const root = process.cwd();
const mime = {".html":"text/html",".js":"text/javascript",".css":"text/css",".svg":"image/svg+xml",".json":"application/json"};
const server = createServer(async (req,res)=>{
  const pathname = new URL(req.url,"http://localhost").pathname;
  if (!/^\/[\w.-]+\.(?:html|css|js|svg)$/.test(pathname) && pathname !== "/") {
    res.writeHead(404); res.end(); return;
  }
  const path = join(root, pathname === "/" ? "index.html" : pathname.slice(1));
  try {const body=await readFile(path);res.writeHead(200,{"Content-Type":mime[extname(path)]||"application/octet-stream"});res.end(body);}
  catch {res.writeHead(404);res.end();}
});
await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
const url = "http://127.0.0.1:"+server.address().port+"/";
try {
const channel = process.env.CHESS_BROWSER;
for (const engine of channel ? [chromium] : [chromium, firefox, webkit]) {
let browser;
try {
  browser = await engine.launch({headless:true,channel});
  const page = await browser.newPage({viewport:{width:375,height:812}});
  await page.route("**/*", route => route.request().url().startsWith(url) ? route.continue() : route.abort());
  page.setDefaultTimeout(8000);
  console.log("Browser smoke: loading game");
  const errors=[];
  page.on("pageerror",error=>errors.push(error.message));
  await page.goto(url,{waitUntil:"networkidle"});
  assert.equal(await page.locator("#playBoard .square").count(),64);
  console.log("Browser smoke: board loaded");
  assert.match(await page.locator('#playBoard [data-index="40"]').getAttribute("aria-label"),/empty/);
  assert.equal(await page.locator("#whit-coach-panel").isHidden(),true);
  await page.locator(".whit-coach-toggle").click();
  assert.equal(await page.locator("#whit-coach-panel").isVisible(),true);
  await page.locator("#whit-reactions-enabled").uncheck();
  assert.equal(await page.evaluate(()=>localStorage.getItem("whitChessCinematicReactions")),"off");
  await page.locator(".whit-coach-toggle").click();
  await page.locator('#playBoard [data-index="52"]').click();
  await page.locator('#playBoard [data-index="36"]').click();
  await page.waitForTimeout(750);
  assert.ok((await page.locator("#moveLog").innerText()).includes("e2"));
  await page.locator("#newGameButton").click();
  assert.equal((await page.locator("#moveLog").innerText()).includes("e2"),false);
  await page.locator('#playBoard [data-index="60"]').focus();
  await page.keyboard.press("ArrowLeft");
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.index),"59");
  await page.reload({waitUntil:"networkidle"});
  await page.locator(".whit-coach-toggle").click();
  assert.equal(await page.locator("#whit-reactions-enabled").isChecked(),false);
  console.log("Browser smoke: responsive layouts");
  // Test the entire responsive range and keyboard board semantics.
  for (const width of [320,375,768,1024,1440]) {
    await page.setViewportSize({width,height:900});
    await page.waitForTimeout(50);
    assert.equal(await page.locator("#playBoard .square").count(),64,"64 squares at "+width);
    assert.equal(await page.locator("#playBoard [tabindex='0']").count(),1,"one board tab stop at "+width);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 2);
    if (overflow) console.log(await page.evaluate(() => [...document.querySelectorAll("body *")]
      .filter(el => el.getBoundingClientRect().right > innerWidth + 2)
      .map(el => [el.className, Math.round(el.getBoundingClientRect().right)]).slice(0,15)));
    assert.equal(overflow,false,"no horizontal page overflow at "+width);
  }
  // A restarted match must not be mutated by the previous match's pending AI timer.
  await page.setViewportSize({width:375,height:812});
  await page.locator('#playBoard [data-index="52"]').click();
  await page.locator('#playBoard [data-index="36"]').click();
  await page.locator("#newGameButton").click();
  await page.waitForTimeout(700);
  assert.equal((await page.locator("#moveLog").innerText()).includes("e2"),false,"old AI callback ignored");
  await page.locator("#playBoard").evaluate(element => element.scrollIntoView({block:"center"}));
  const selected = page.locator('#playBoard [data-index="52"]');
  await selected.click();
  assert.match(await page.locator('#playBoard [data-index="52"]').getAttribute("aria-label"), /selected/);
  assert.match(await page.locator('#playBoard [data-index="36"]').getAttribute("aria-label"), /legal destination/);
  assert.deepEqual(errors,[],"no browser runtime exceptions");
  console.log((channel || engine.name())+" mobile smoke test passed.");
} finally {await browser?.close(); }
}
} finally { server.close(); }
