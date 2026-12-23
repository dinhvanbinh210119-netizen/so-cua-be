// Giữ toàn bộ app trong máy để mở được khi mất mạng. Có bản mới thì tải nền rồi thay.
const CACHE = "so-cua-be-%BUILD%", FILES = %FILES%;
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith("so-cua-be-") && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url), root = new URL("./", self.location).pathname;
  if (e.request.method !== "GET" || url.origin !== self.location.origin) return;
  const home = e.request.mode === "navigate" && (url.pathname === root || url.pathname === root + "index.html");
  e.respondWith(caches.open(CACHE).then((c) => c.match(home ? "./" : e.request, { ignoreSearch: true })).then((hit) => hit || fetch(e.request)));
});
