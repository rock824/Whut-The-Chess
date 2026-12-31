// Offline play uses only this scope's public static game files.
const revision = "e47790fdf20360928f46";
const assets = ["index.html","styles.css","config.js","app.js","engine.js","search-worker.js","match.js","positions.js","effects.js","practice.js",
  "strategy-data.js","coach-whit.js","whit-knight.svg","manifest.webmanifest","knight-192.png","knight-512.png"];
const scope = self.registration.scope;
const prefix = "whit-chess:" + scope + ":";
const bucket = prefix + revision;
const urls = new Set(assets.map(path => new URL(path, scope).href));
self.addEventListener("install", event => {
  event.waitUntil(caches.open(bucket).then(cache => cache.addAll(
    [...urls].map(url => new Request(url, { cache: "reload", credentials: "omit", redirect: "error" }))
  )));
});
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith(prefix) && name !== bucket) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", event => {
  const { method, url } = event.request;
  if (method !== "GET") return;
  const key = url === scope ? new URL("index.html", scope).href : url;
  if (!urls.has(key)) return;
  event.respondWith(caches.open(bucket).then(async cache =>
    (await cache.match(key)) || fetch(event.request)));
});
