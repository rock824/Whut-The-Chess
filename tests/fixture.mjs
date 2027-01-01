import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join } from "node:path";
const root = process.env.CHESS_ROOT || process.cwd();
const mime = {".html":"text/html",".js":"text/javascript",".css":"text/css",".svg":"image/svg+xml",".json":"application/json",".webmanifest":"application/manifest+json",".png":"image/png"};
const server = createServer(async (req,res)=>{
  const pathname = new URL(req.url,"http://localhost").pathname;
  // Serve a signed-out fixture to the page and service worker. Never contact
  // the production profile API, even when the shell is reloaded from cache.
  if (pathname === "/config.js") {
    res.writeHead(200, {"Content-Type":"text/javascript"});
    res.end("window.WHIT_CHESS_CONFIG = Object.freeze({apiBase:location.origin});");
    return;
  }
  if (pathname === "/api/me") {
    res.writeHead(401, {"Content-Type":"application/json"});
    res.end('{"detail":"Local test session"}');
    return;
  }
  if (!/^\/[\w.-]+\.(?:html|css|js|svg|webmanifest|png)$/.test(pathname) && pathname !== "/") {
    res.writeHead(404); res.end(); return;
  }
  const path = join(root, pathname === "/" ? "index.html" : pathname.slice(1));
  try {const body=await readFile(path);res.writeHead(200,{"Content-Type":mime[extname(path)]||"application/octet-stream"});res.end(body);}
  catch {res.writeHead(404);res.end();}
});
await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
const url = "http://127.0.0.1:"+server.address().port+"/";
export {url,server};
