// Vẽ biểu đồ tăng trưởng ra ảnh để chèn vào Word và Excel.
import { drawing, points } from "../ui/chart.jsx";
import { KINDS } from "../lib/growth.js";
import { num } from "../lib/num.js";

export async function chartPng(kind, m) {
  const months = m.age.m, range = months < 12 ? 12 : months < 24 ? 24 : 60, pts = points(kind, m, range);
  if (!pts.length) return null;
  const w = 720, h = 420, k = 2, d = drawing({ kind, sex: m.baby.sex, range, pts, w, h, m: { l: 46, r: 40, t: 46, b: 54 } });
  const c = Object.assign(document.createElement("canvas"), { width: w * k, height: h * k }), g = c.getContext("2d");
  await Promise.all(["400 15px Barlow", "600 18px Barlow"].map((f) => document.fonts.load(f, "Cân nặng của bé ạ").catch(() => {})));
  g.scale(k, k); g.fillStyle = "#fff"; g.fillRect(0, 0, w, h);
  const text = (t, x, y, a = "left", f = "400 15px Barlow, Arial", col = "#5a6478") => { g.font = f; g.fillStyle = col; g.textAlign = a; g.fillText(t, x, y); };
  const line = (p, col, lw, dash = []) => { g.strokeStyle = col; g.lineWidth = lw; g.setLineDash(dash); g.lineJoin = "round"; g.stroke(new Path2D(p)); g.setLineDash([]); };
  const K = KINDS[kind];
  text(`${K.t} theo tuổi (${K.unit})`, 14, 26, "left", "600 18px Barlow, Arial", "#1a2133");
  text("Dải xanh: khoảng bình thường theo WHO", w - 14, 26, "right");
  for (const v of d.yt) { line(`M${d.m.l} ${d.Y(v)}H${w - d.m.r}`, "#d9dee9", 1); text(num(v, 1), d.m.l - 8, d.Y(v) + 5, "right"); }
  g.fillStyle = "#e4e9fb"; g.fill(new Path2D(d.band));
  for (const z of [-3, 3]) line(d.path(d.c[z]), "#e08a97", 1);
  for (const z of [-2, 2]) line(d.path(d.c[z]), "#a9b3c9", 1.2);
  line(d.path(d.c[0]), "#5a6478", 1.2, [5, 4]);
  for (const [z, t] of [[-3, "−3"], [-2, "−2"], [0, "TB"], [2, "+2"], [3, "+3"]]) { const e = d.c[z][d.c[z].length - 1]; text(t, w - d.m.r + 7, d.Y(e[1]) + 5); }
  for (const v of d.xt) text(String(v), d.X(v), h - 32, "center");
  text("tháng tuổi", (d.m.l + w - d.m.r) / 2, h - 10, "center");
  if (pts.length > 1) line(d.kid, "#2340c4", 2.6);
  for (const p of pts) { g.beginPath(); g.arc(d.X(p.x), d.Y(p.y), 5, 0, 7); g.fillStyle = "#2340c4"; g.fill(); g.strokeStyle = "#fff"; g.lineWidth = 2; g.stroke(); }
  const last = pts[pts.length - 1];
  text(num(last.y), d.X(last.x), d.Y(last.y) - 13, d.X(last.x) > w - 90 ? "right" : "center", "600 17px Barlow, Arial", "#2340c4");
  const blob = await new Promise((ok) => c.toBlob(ok, "image/png"));
  return { data: new Uint8Array(await blob.arrayBuffer()), w: w * k, h: h * k, alt: `Biểu đồ ${K.t.toLowerCase()} của bé so với chuẩn WHO` };
}
