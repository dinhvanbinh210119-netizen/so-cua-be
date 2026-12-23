// Giữ toàn bộ app trong máy để mở được khi mất mạng. Có bản mới thì tải nền rồi thay.
const CACHE = "so-cua-be-c79f8555", FILES = ["./","app-f0966971.js","app-2b4b9480.css","manifest.webmanifest","fonts/barlow-condensed-latin-600.woff2","fonts/barlow-condensed-vietnamese-600.woff2","fonts/barlow-latin-400.woff2","fonts/barlow-latin-500.woff2","fonts/barlow-latin-600.woff2","fonts/barlow-vietnamese-400.woff2","fonts/barlow-vietnamese-500.woff2","fonts/barlow-vietnamese-600.woff2","fonts/playwrite-vn-400.woff2","icons/apple-180.png","icons/icon-192.png","icons/icon-512.png","icons/maskable-512.png"];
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
