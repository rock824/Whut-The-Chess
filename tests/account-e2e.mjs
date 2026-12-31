// Only the disposable PostgreSQL service in PR Validation is used here.
import assert from "node:assert/strict";
import { spawn, execFileSync } from "node:child_process";
import { chmodSync, mkdtempSync, readFileSync, unlinkSync, rmdirSync } from "node:fs";
import { createInterface } from "node:readline";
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
const inbox = spawn("python", ["tests/inbox.py",cert,key,origin], {stdio:["ignore","pipe","inherit"]});
const messages = [];
createInterface({input:inbox.stdout}).on("line",line=>messages.push(line));
// The container's unprivileged user reads only two file mounts. The host
// directory remains private (0700) and the key expires after this rehearsal.
chmodSync(key,0o644);
const config = {
  DATABASE_URL:"postgresql://chess:test-only@127.0.0.1:5432/chess_test",
  SESSION_SECRET:secret.repeat(2), REGISTRATION_CODE:secret, ALLOWED_ORIGINS:origin, APP_BASE_URL:origin,
  SMTP_HOST:"127.0.0.1", SMTP_PORT:"18025", SMTP_USERNAME:"qa", SMTP_PASSWORD:"fixture",
  SMTP_FROM:"coach@example.invalid", SSL_CERT_FILE:"/cert.pem"
};
const backend = spawn("docker", ["run","--rm","--network=host","--read-only","--cap-drop=ALL",
  "--security-opt=no-new-privileges","-v",key+":/key.pem:ro","-v",cert+":/cert.pem:ro",
  ...Object.entries(config).flatMap(([name,value])=>["-e",name+"="+value]),
  "chess-api:rehearsal","uvicorn","app.main:app","--host","127.0.0.1","--port","18765",
  "--ssl-keyfile","/key.pem","--ssl-certfile","/cert.pem","--no-access-log"], {stdio:"inherit"});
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
async function raceSaves(page) {
  const client=page.context().request;
  const endpoint=api+"/api/progress";
  const {progress}=await (await client.get(endpoint)).json();
  assert.ok(progress.updatedAt);
  const start=performance.now();
  const results=await Promise.all(Array.from({length:10},async (_,index)=>{
    const reply=await client.put(endpoint,{data:{...progress,baseUpdatedAt:progress.updatedAt,xp:100+index}});
    assert.equal(reply.headers()["cache-control"],"no-store");
    return {status:reply.status(),xp:(await reply.json()).progress.xp,index};
  }));
  const winners=results.filter(r=>r.status===200);
  assert.equal(winners.length,1);
  assert.equal(results.filter(r=>r.status===409).length,9);
  const xp=100+winners[0].index;
  assert.ok(results.every(r=>r.xp===xp));
  assert.equal((await (await client.get(endpoint)).json()).progress.xp,xp);
  console.log("10 simultaneous writes, one winner and nine conflicts in",Math.round(performance.now()-start),"ms");
  return xp;
}
async function recover(player,other) {
  const email="player@example.invalid";
  const client=player.context().request;
  const submit=async (form,path)=>{
    const [res]=await Promise.all([
      player.waitForResponse(r=>r.url()===api+path && r.request().method()!=="OPTIONS"),
      player.click("#"+form+' button[type="submit"]')
    ]);
    assert.ok(res.ok(),form+" failed "+res.status());
    await res.finished();
  };
  async function follow(action) {
    for(let i=0;i<30&&!messages.length;i++) await wait(100);
    const link=messages.shift();
    assert.ok(link?.startsWith(url+"#"+action+"="),"Missing "+action+" message");
    await player.goto("about:blank");
    await player.goto(link,{waitUntil:"networkidle"});
    return new URLSearchParams(new URL(link).hash.slice(1)).get(action);
  }
  await player.click("#profileButton");
  await player.fill("#profileEmail",email);
  await submit("profileForm","/api/profile");
  await follow("verify-email");
  assert.ok(!new URL(player.url()).hash);
  await player.click("#signoutButton");
  await player.waitForSelector("#loginForm");
  await player.click("#forgotPanel summary");
  await player.fill('#resetRequestForm [name=username]',account);
  await player.fill('#resetRequestForm [name=email]',email);
  await submit("resetRequestForm","/auth/request-pin-reset");
  const token=await follow("reset-pin");
  const pin="826394";
  await player.fill('#resetPinForm [name=pin]',pin);
  await player.fill('#resetPinForm [name=confirmPin]',pin);
  await submit("resetPinForm","/auth/reset-pin");
  await player.waitForSelector("#loginForm");
  assert.ok(!new URL(player.url()).hash);
  assert.equal((await other.context().request.get(api+"/api/me")).status(),401);
  assert.equal((await client.post(api+"/auth/reset-pin",{data:{token,pin}})).status(),400);
  await player.fill("#loginUsername",account);
  await player.fill("#loginPin",pin);
  await submit("loginForm","/auth/login");
  await player.waitForSelector("#signoutButton");
  await synced(player);
  console.log("STARTTLS verification, PIN recovery, token reuse rejection and session invalidation passed.");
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
  await recover(first,second);
  await raceSaves(first);
  assert.deepEqual(errors,[]);
  console.log("Two isolated browsers, real API, stale save conflict, retry, reload and logout passed.");
} finally {
  backend.kill();
  inbox.kill();
  server.close();
  await probe.dispose();
  unlinkSync(key);
  unlinkSync(cert);
  rmdirSync(scratch);
  await browser?.close();
}
