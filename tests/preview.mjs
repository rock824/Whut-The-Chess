import {preview} from "../ops/preview.mjs";
import {chromium} from "playwright";
import {createServer} from "node:http";
import {execFileSync} from "node:child_process";
import {mkdtempSync,readFileSync,unlinkSync,rmdirSync,mkdirSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {once} from "node:events";
import {pathToFileURL} from "node:url";
import {createHash,X509Certificate} from "node:crypto";
import assert from "node:assert/strict";

function temporaryTLS() {
if(process.platform==="win32") {
  const pfx=execFileSync("pwsh",["-NoProfile","-Command",`
    $ErrorActionPreference='Stop'
    $rsa=[Security.Cryptography.RSA]::Create(2048)
    $req=[Security.Cryptography.X509Certificates.CertificateRequest]::new('CN=127.0.0.1',$rsa,'SHA256',[Security.Cryptography.RSASignaturePadding]::Pkcs1)
    $san=[Security.Cryptography.X509Certificates.SubjectAlternativeNameBuilder]::new()
    $san.AddIpAddress([ipaddress]::Loopback)
    $req.CertificateExtensions.Add($san.Build())
    $cert=$req.CreateSelfSigned([DateTimeOffset]::UtcNow.AddMinutes(-1),[DateTimeOffset]::UtcNow.AddHours(1))
    [Convert]::ToBase64String($rsa.ExportSubjectPublicKeyInfo())
    [Convert]::ToBase64String($cert.Export([Security.Cryptography.X509Certificates.X509ContentType]::Pfx,'fixture'))
  `],{encoding:"utf8"});
  const [pub,data]=pfx.trim().split(/\r?\n/);
  return {spki:Buffer.from(pub,"base64"),pfx:Buffer.from(data,"base64"),passphrase:"fixture"};
}
const dir=mkdtempSync(join(tmpdir(),"whit-preview-"));
const key=join(dir,"key.pem"),cert=join(dir,"cert.pem");
execFileSync("openssl",["req","-x509","-newkey","rsa:2048","-nodes","-days","1","-subj","/CN=127.0.0.1",
  "-addext","subjectAltName=IP:127.0.0.1","-keyout",key,"-out",cert],{stdio:"ignore"});
const tls={key:readFileSync(key),cert:readFileSync(cert)};
tls.spki=new X509Certificate(tls.cert).publicKey.export({type:"spki",format:"der"});
unlinkSync(key);unlinkSync(cert);rmdirSync(dir);
return tls;
}
const url="https://127.0.0.1:18443";
const {spki,...tls}=temporaryTLS();
const pin=createHash("sha256").update(spki).digest("base64");
const proxy=preview(tls);
const received=[];
const api=createServer((req,res)=>{
  received.push(req.url);
  res.writeHead(req.url==="/api/me"?401:200,{"Content-Type":"application/json"});
  res.end('{"status":"ok"}');
});
let browser;
try {
  api.listen(18880,"127.0.0.1");await once(api,"listening");
  proxy.listen(18443,"127.0.0.1");await once(proxy,"listening");
  browser=await chromium.launch({channel:"chrome",args:["--ignore-certificate-errors-spki-list="+pin]});
  const disk=await browser.newPage();
  disk.setDefaultTimeout(10000);
  const requests=[];
  disk.on("request",req=>{if(/^https?:/.test(req.url())) requests.push(req.url())});
  await disk.context().setOffline(true);
  await disk.goto(pathToFileURL("ops/arcade.html").href);
  assert.ok(await disk.locator("article img").evaluate(img=>img.naturalWidth>0),"Local knight artwork missing");
  await disk.getByRole("link",{name:/Play chess/}).click();
  assert.equal(disk.url(),pathToFileURL("index.html").href);
  await disk.waitForSelector("#playBoard .square");
  assert.equal(await disk.locator("#playBoard .square").count(),64);
  await disk.click('#playBoard [data-index="52"]');
  await disk.click('#playBoard [data-index="36"]');
  await disk.waitForFunction(()=>document.querySelectorAll("#moveLog .move-number").length===2);
  assert.deepEqual(requests,[]);
  await disk.close();
  console.log("Direct Arcade file, artwork, board and coach reply passed offline");
  const page=await browser.newPage({ignoreHTTPSErrors:true});
  page.setDefaultTimeout(10000);
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.route("**/*",route=>{
    if(route.request().url().startsWith(url+"/")) return route.continue();
    errors.push("External request");return route.abort();
  });
  mkdirSync("dist",{recursive:true});
  for(const width of [390,1280]) {
    await page.setViewportSize({width,height:820});
    await page.goto(url);
    assert.ok(await page.locator("article img").evaluate(img=>img.naturalWidth>0),"Hosted knight artwork missing");
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await page.screenshot({path:"dist/arcade-"+width+".png"});
  }
  await page.getByRole("link",{name:/Play chess/}).click();
  await page.waitForSelector("#playBoard .square");
  assert.equal(await page.locator("#playBoard .square").count(),64);
  await page.waitForFunction(()=>navigator.serviceWorker.controller);
  assert.ok(received.includes("/api/me"));
  assert.equal(await page.evaluate(async()=> (await navigator.serviceWorker.ready).scope),url+"/chess/");
  assert.equal((await page.request.get(url+"/ops/staging.py")).status(),404);
  assert.equal((await page.request.post(url+"/auth/login",{headers:{Origin:"https://example.invalid"}})).status(),403);
  assert.equal((await page.request.get(url+"/health")).status(),200);
  await page.context().setOffline(true);
  await page.reload({waitUntil:"domcontentloaded"});
  await page.waitForSelector("#playBoard .square");
  assert.equal(await page.locator("#playBoard .square").count(),64);
  assert.deepEqual(errors,[]);
  console.log("Arcade to /chess/, loopback API, isolated cache and offline reload passed");
} finally {
  await browser?.close();
  proxy.close();api.close();
}
