// Máy chủ tĩnh nhỏ để thử app: node tests/site.mjs <thư mục> [cổng]
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".png": "image/png", ".webmanifest": "application/manifest+json", ".woff2": "font/woff2", ".json": "application/json" };
export function site(dir, { port = 0, base = "/so-cua-be/" } = {}) {
  const srv = http.createServer((req, res) => {
    const p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (!p.startsWith(base)) { res.writeHead(404); return res.end(); }
    const f = path.join(dir, p.slice(base.length) || "index.html");
    if (!f.startsWith(path.resolve(dir)) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end("404"); }
    res.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream", "Cache-Control": "max-age=600" });
    fs.createReadStream(f).pipe(res);
  });
  return new Promise((ok) => srv.listen(port, "127.0.0.1", () => ok({ url: `http://localhost:${srv.address().port}${base}`, close: () => new Promise((r) => { srv.closeAllConnections(); srv.close(r); }) })));
}
if (process.argv[1] === new URL(import.meta.url).pathname) site(path.resolve(process.argv[2]), { port: +process.argv[3] || 8080 }).then((s) => console.log(s.url));
