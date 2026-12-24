// node tools/build.mjs [--dev] [--out thư-mục]   (đọc site.config.json để lấy địa chỉ app và mã kho chung)
import { build } from "esbuild";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const args = process.argv.slice(2), dev = args.includes("--dev"), out = args.includes("--out") ? args[args.indexOf("--out") + 1] : "docs";
const root = path.resolve(import.meta.dirname, ".."), dist = path.resolve(root, out), at = (...p) => path.join(root, ...p);
const site = { server: "", url: "", ...JSON.parse(fs.readFileSync(at("site.config.json"), "utf8")), ...(process.env.SO_SERVER ? { server: process.env.SO_SERVER } : {}) };
const stamp = new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 16).replace("T", " ").replace(/-/g, ".");

fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(path.join(dist, "fonts"), { recursive: true });
fs.cpSync(at("static", "icons"), path.join(dist, "icons"), { recursive: true });
if (fs.existsSync(at("static", "shots"))) fs.cpSync(at("static", "shots"), path.join(dist, "shots"), { recursive: true });
const font = (pkg, file, to) => fs.copyFileSync(at("node_modules", "@fontsource", pkg, "files", file), path.join(dist, "fonts", to));
for (const w of [400, 500, 600]) for (const s of ["latin", "vietnamese"]) font("barlow", `barlow-${s}-${w}-normal.woff2`, `barlow-${s}-${w}.woff2`);
for (const s of ["latin", "vietnamese"]) font("barlow-condensed", `barlow-condensed-${s}-600-normal.woff2`, `barlow-condensed-${s}-600.woff2`);
fs.cpSync(at("static", "fonts"), path.join(dist, "fonts"), { recursive: true });

const target = ["es2020", "safari15.4", "chrome100"];
const js = await build({ entryPoints: [at("src", "main.jsx")], bundle: true, write: false, format: "esm", minify: !dev, target, jsx: "automatic", jsxImportSource: "preact", loader: { ".svg": "text" }, legalComments: "none", define: { __SERVER__: JSON.stringify(site.server), __APP_URL__: JSON.stringify(site.url), __BUILD__: JSON.stringify(stamp), __DEV__: String(dev) } });
const css = await build({ stdin: { contents: fs.readFileSync(at("src", "fonts.css"), "utf8") + fs.readFileSync(at("src", "ui", "style.css"), "utf8"), loader: "css", resolveDir: root }, write: false, minify: !dev, target, bundle: false });

const hash = (s) => crypto.createHash("sha256").update(s).digest("hex").slice(0, 8);
const code = js.outputFiles[0].text, style = css.outputFiles[0].text, jsName = `app-${hash(code)}.js`, cssName = `app-${hash(style)}.css`;
fs.writeFileSync(path.join(dist, jsName), code);
fs.writeFileSync(path.join(dist, cssName), style);
const html = fs.readFileSync(at("static", "index.html"), "utf8").replace("%CSS%", cssName).replace("%JS%", jsName).replace("%CONNECT%", dev || process.env.SO_SERVER ? " http://127.0.0.1:* http://localhost:*" : "");
fs.writeFileSync(path.join(dist, "index.html"), html);
fs.copyFileSync(at("static", "manifest.webmanifest"), path.join(dist, "manifest.webmanifest"));
fs.writeFileSync(path.join(dist, ".nojekyll"), "");
const files = ["./", jsName, cssName, "manifest.webmanifest", ...fs.readdirSync(path.join(dist, "fonts")).filter((f) => f.endsWith(".woff2")).map((f) => `fonts/${f}`), ...fs.readdirSync(path.join(dist, "icons")).map((f) => `icons/${f}`)];
fs.writeFileSync(path.join(dist, "sw.js"), fs.readFileSync(at("static", "sw.js"), "utf8").replace("%BUILD%", hash(code + style + html)).replace("%FILES%", JSON.stringify(files)));
console.log(`${out}: ${jsName} ${(code.length / 1024).toFixed(0)} KB, ${cssName} ${(style.length / 1024).toFixed(0)} KB, ${files.length} tệp ngoại tuyến`);
