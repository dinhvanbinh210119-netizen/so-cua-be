// Chạy server/Code.gs ngoài Google: giả lập các dịch vụ của Apps Script và cách Google trả lời (302 sang địa chỉ khác).
import http from "node:http";
import vm from "node:vm";
import fs from "node:fs";
import crypto from "node:crypto";

export function appsScript({ quota = 500 * 1024, code = fs.readFileSync(new URL("../server/Code.gs", import.meta.url), "utf8") } = {}) {
  const props = new Map(), cache = new Map(), count = { read: 0, write: 0, calls: 0 };
  const size = (k, v) => Buffer.byteLength(k) + Buffer.byteLength(v);
  const check = (next) => {
    let n = 0;
    for (const [k, v] of next) { if (Buffer.byteLength(v) > 9216) throw new Error("Argument too large: value"); n += size(k, v); }
    if (n > quota) throw new Error("You have exceeded the property storage quota. Please remove some properties and try again.");
  };
  const store = {
    getProperty: (k) => { count.read++; return props.get(k) ?? null; },
    getProperties: () => { count.read++; return Object.fromEntries(props); },
    setProperties: (o) => { for (const v of Object.values(o)) if (typeof v !== "string") throw new Error("giá trị phải là chuỗi"); const next = new Map([...props, ...Object.entries(o)]); check(next); count.write++; for (const [k, v] of next) props.set(k, v); },
    deleteProperty: (k) => { count.write++; props.delete(k); },
  };
  const ctx = vm.createContext({
    console,
    PropertiesService: { getScriptProperties: () => store },
    CacheService: { getScriptCache: () => ({ get: (k) => (cache.get(k)?.until > Date.now() ? cache.get(k).v : null), put: (k, v, s) => { if (Buffer.byteLength(v) > 100 * 1024) throw new Error("Argument too large: value"); cache.set(k, { v, until: Date.now() + Math.min(s, 21600) * 1000 }); }, remove: (k) => cache.delete(k) }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }) },
    Utilities: {
      DigestAlgorithm: { SHA_256: "sha256" },
      computeDigest: (a, t) => [...crypto.createHash(a).update(t).digest()].map((b) => (b > 127 ? b - 256 : b)),
      base64Encode: (bytes) => Buffer.from(bytes.map((b) => b & 255)).toString("base64"),
      getUuid: () => crypto.randomUUID(),
      newBlob: (t) => ({ getBytes: () => [...Buffer.from(t)] }),
    },
    ContentService: { MimeType: { JSON: "json" }, createTextOutput: (t) => ({ t, setMimeType() { return this; } }) },
  });
  vm.runInContext(code, ctx);
  const post = (body) => { count.calls++; return ctx.doPost({ postData: { contents: body } }).t; };
  return { post, get: () => ctx.doGet().t, props, cache, count, clear() { props.clear(); cache.clear(); } };
}

// Máy chủ HTTP: POST trả 302 sang /echo như Google, có CORS mở như bản "Bất kỳ ai".
export function serve(script, { port = 0, delay = 0 } = {}) {
  const waiting = new Map(), log = [];
  let down = false;
  const srv = http.createServer((req, res) => {
    const cors = { "Access-Control-Allow-Origin": "*" };
    if (down) { req.socket.destroy(); return; }
    if (req.method === "OPTIONS") { log.push("OPTIONS"); res.writeHead(405); res.end(); return; } // Google không trả lời preflight
    const url = new URL(req.url, "http://x");
    if (url.pathname === "/echo") { const t = waiting.get(url.search); waiting.delete(url.search); res.writeHead(200, { ...cors, "Content-Type": "application/json; charset=utf-8" }); res.end(t ?? "hết hạn"); return; }
    if (req.method === "GET") { res.writeHead(200, { ...cors, "Content-Type": "application/json" }); res.end(script.get()); return; }
    const parts = [];
    req.on("data", (c) => parts.push(c));
    req.on("end", () => setTimeout(() => {
      log.push(req.headers["content-type"]);
      const key = "?user_content_key=" + crypto.randomUUID();
      waiting.set(key, script.post(Buffer.concat(parts).toString("utf8")));
      res.writeHead(302, { ...cors, Location: `http://${req.headers.host}/echo${key}` });
      res.end();
    }, delay));
  });
  return new Promise((ok) => srv.listen(port, "127.0.0.1", () => ok({ url: `http://127.0.0.1:${srv.address().port}/exec`, log, down: (v) => (down = v), close: () => new Promise((r) => { srv.closeAllConnections(); srv.close(r); }) })));
}
