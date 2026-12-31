// Only the disposable PostgreSQL service in PR Validation is used here.
import assert from "node:assert/strict";
import { spawn, execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, unlinkSync, rmdirSync } from "node:fs";
import { createServer } from "node:https";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import { chromium, request } from "playwright";

assert.equal(process.env.GITHUB_ACTIONS, "true");
const scratch = mkdtempSync(join(tmpdir(),"chess-https-"));
const key = join(scratch,"key.pem"), cert = join(scratch,"cert.pem");
execFileSync("openssl",["req","-x509","-newkey","rsa:2048","-nodes","-days","1",
  "-subj","/CN=127.0.0.1","-addext","subjectAltName=IP:127.0.0.1","-keyout",key,"-out",cert],{stdio:"ignore"});
const {server:fixture} = await import("./fixture.mjs");
const server = createServer({key:readFileSync(key),cert:readFileSync(cert)},fixture.listeners("request")[0]);
fixture.close();
await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
const url="https://127.0.0.1:"+server.address().port+"/";
const origin = new URL(url).origin;
const api = "https://127.0.0.1:18765";
const secret = "temporary-local-test-only";
const backend = spawn("python", ["-m","uvicorn","app.main:app","--host","127.0.0.1","--port","18765",
  "--ssl-keyfile",key,"--ssl-certfile",cert], {
  cwd:"backend", stdio:"inherit",
  env:{ PATH:process.env.PATH, DATABASE_URL:"postgresql://chess:test-only@localhost:5432/chess_test",
    SESSION_SECRET:secret.repeat(2), REGISTRATION_CODE:secret, ALLOWED_ORIGINS:origin, APP_BASE_URL:origin }
});
let browser;
const errors = [];
const account = "TwinBoardQA";
async function openPlayer(mode) {
  const page = await browser.newPage({serviceWorkers:"block",ignoreHTTPSErrors:true});
  page.setDefaultTimeout(10000);
  page.on("pageerror",e=>errors.push(e.message));
  await page.route("**/*",route=>{
    const target = route.request().url();
    if (target === url+"config.js") return route.fulfill({contentType:"text/javascript",
      body:"window.WHIT_CHESS_CONFIG={apiBase:"+JSON.stringify(api)+"};"});
    return target.startsWith(url) || target.startsWith(api+"/") ? route.continue() : route.abort();
  });
  await page.goto(url,{waitUntil:"networkidle"});
  await page.click("#profileButton");
  if (mode === "register") {
    await page.click("#registerPanel summary");
    await page.fill("#inviteCode",secret);
  }
  await page.fill("#"+mode+"Username",account);
  await page.fill("#"+mode+"Pin","123456");
  await page.click("#"+mode+'Form button[type="submit"]');
  await page.waitForSelector("#signoutButton");
  await page.click(".profile-close");
  const cookie = (await page.context().cookies(api)).find(c=>c.name==="whit_chess_session");
  assert.ok(cookie?.secure && cookie.httpOnly);
  return page;
}
async function synced(page) {
  await page.waitForFunction(()=>{
    const save=JSON.parse(localStorage.getItem("whutTheChessProgress"));
    return save?.account?.owner && !save.account.dirty;
  });
}
const probe = await request.newContext({ignoreHTTPSErrors:true,baseURL:api});
try {
  for (let attempt=0;attempt<50;attempt++) {
    if (backend.exitCode !== null) throw Error("Local API stopped");
    if (await probe.get("/health").then(r=>r.ok()).catch(()=>false)) break;
    await wait(200);
  }
  assert.deepEqual(await (await probe.get("/health")).json(),{status:"ok"});
  browser=await chromium.launch({channel:"chrome"});
  const first=await openPlayer("register");
  await synced(first);
  const second=await openPlayer("login");
  await synced(second);
  await first.click("#soundToggle");
  await synced(first);
  await second.click('#playBoard [data-index="52"]');
  await second.click('#playBoard [data-index="36"]');
  await second.click("#profileButton");
  await second.waitForSelector("#saveConflict");
  await second.click("#keepLocal");
  await synced(second);
  await first.reload({waitUntil:"networkidle"});
  await synced(first);
  const save=await first.evaluate(()=>JSON.parse(localStorage.getItem("whutTheChessProgress")));
  assert.equal(save.xp,1);
  assert.equal(save.soundEnabled,true);
  await first.click("#profileButton");
  await first.click("#signoutButton");
  await first.waitForSelector("#loginForm");
  assert.deepEqual(errors,[]);
  console.log("Two isolated browsers, real API, stale save conflict, retry, reload and logout passed.");
} finally {
  backend.kill();
  server.close();
  await probe.dispose();
  unlinkSync(key);
  unlinkSync(cert);
  rmdirSync(scratch);
  await browser?.close();
}
