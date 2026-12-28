/* Lets the app open without internet. Online, the newest version is always fetched first. */
const CACHE = "sms-offline-v1";
const LIB = "https://www.gstatic.com/firebasejs/";
self.addEventListener("install", e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    const res = await fetch("./index.html", { cache: "no-store" });
    const html = await res.clone().text();
    await c.put("./index.html", res);
    const libs = html.match(/https:\/\/www\.gstatic\.com\/firebasejs\/[^"']+\.js/g) || [];
    await Promise.all(libs.map(u => fetch(u).then(r => r.ok || r.type === "opaque" ? c.put(u, r) : 0).catch(() => 0)));
    self.skipWaiting();
  })());
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (req.url.startsWith(LIB)) {
    e.respondWith(caches.match(req.url).then(hit => hit || fetch(req).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(req.url, copy)); return r; })));
    return;
  }
  if (url.origin !== location.origin || url.pathname.endsWith("parent.html")) return;
  const page = req.mode === "navigate";
  const key = page ? "./index.html" : req;
  e.respondWith(fetch(req).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(key, copy)); }
    return r;
  }).catch(() => caches.match(key).then(hit => hit || Response.error())));
});
