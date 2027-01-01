// Private Arcade preview. Run from the repository root with a loopback certificate.
import {createServer} from "node:https";
import {request} from "node:http";
import {readFileSync} from "node:fs";
import {extname} from "node:path";
import {createHash} from "node:crypto";
import {pathToFileURL} from "node:url";

const origin="https://127.0.0.1:18443";
const mime={".js":"text/javascript",".html":"text/html",".css":"text/css",".webmanifest":"application/manifest+json",".png":"image/png",".svg":"image/svg+xml"};
function assets() {
  // The double-clickable launcher sits under ops/ on disk. Only the
  // HTTPS preview mounts the launcher at / and the game under /chess/.
  const arcade=readFileSync("ops/arcade.html","utf8")
    .replace('href="../index.html"', 'href="/chess/"')
    .replace('src="../whit-knight.svg"', 'src="/chess/whit-knight.svg"');
  const files=new Map([["/",arcade]]);
  const sw=readFileSync("sw.js","utf8");
  const hash=createHash("sha256");
  for(const file of JSON.parse(sw.match(/const assets = (\[[^;]+\]);/)[1])) {
    if(!/^[\w-]+\.(js|css|html|svg|png|webmanifest)$/.test(file)) throw Error("Unexpected asset");
    const body=file==="config.js" ? Buffer.from("window.WHIT_CHESS_CONFIG={apiBase:location.origin};") : readFileSync(file);
    files.set("/chess/"+file,body);
    hash.update(file).update(body);
  }
  files.set("/chess/",files.get("/chess/index.html"));
  files.set("/chess/sw.js",Buffer.from(sw.replace(/const revision = "[^"]+";/,
    'const revision = "' + hash.digest("hex").slice(0,20) + '";')));
  return files;
}
export function preview(tls) {
  const files=assets();
  return createServer(tls,(req,res)=>{
    const fail=status=>{res.writeHead(status);res.end()};
    if(req.headers.host!=="127.0.0.1:18443" || (req.headers.origin && req.headers.origin!==origin)) return fail(403);
    const path=req.url.split("?")[0];
    res.setHeader("Cache-Control","no-store");
    res.setHeader("X-Content-Type-Options","nosniff");
    res.setHeader("Referrer-Policy","no-referrer");
    res.setHeader("Content-Security-Policy","default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
    if(/^\/(?:health|(?:auth|api)\/[a-z-]+(?:\/[a-z-]+)?)$/.test(path)) {
      if(req.method!=="GET" && req.headers.origin!==origin) return fail(403);
      const headers={};
      for(const key of ["cookie","content-type","origin"]) if(req.headers[key]) headers[key]=req.headers[key];
      const upstream=request({hostname:"127.0.0.1",port:18880,method:req.method,path,headers},reply=>{
        for(const key of ["set-cookie","content-type","retry-after"]) if(reply.headers[key]) res.setHeader(key,reply.headers[key]);
        res.writeHead(reply.statusCode);
        reply.pipe(res);
      });
      upstream.setTimeout(16000,()=>upstream.destroy());
      upstream.on("error",()=>res.headersSent?res.destroy():fail(502));
      req.pipe(upstream);
      return;
    }
    if(req.method!=="GET" || !files.has(path)) return fail(404);
    res.writeHead(200,{"Content-Type":mime[extname(path)] || "text/html; charset=utf-8"});
    res.end(files.get(path));
  });
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  preview({key:readFileSync(process.argv[2]),cert:readFileSync(process.argv[3])})
    .listen(18443,"127.0.0.1",()=>console.log(origin));
}
