// Biểu đồ tăng trưởng: dải xanh là khoảng bình thường của WHO (−2 đến +2), nét mực là số đo của bé.
import { useLayoutEffect, useRef, useState } from "preact/hooks";
import { KINDS, MAX_DAY, valueAt, judge, percentText } from "../lib/growth.js";
import { WHO } from "../data/who.js";
import { MONTH_DAYS, ageFrac, ageText, fmt } from "../lib/date.js";
import { num } from "../lib/num.js";

const H = 346, M = { l: 34, r: 30, t: 16, b: 46 };
const lmsAt = (table, x, z) => {
  const seg = table.find((s) => x >= s[0][0] && x <= s[s.length - 1][0]);
  if (!seg) return null;
  let i = 1; while (i < seg.length - 1 && seg[i][0] < x) i++;
  const a = seg[i - 1], b = seg[i], f = (x - a[0]) / (b[0] - a[0]), [L, Me, S] = [1, 2, 3].map((k) => a[k] + (b[k] - a[k]) * f);
  return Me * Math.pow(1 + L * S * z, 1 / L);
};
const niceStep = (span, want) => { const raw = span / want, p = 10 ** Math.floor(Math.log10(raw)); return [1, 2, 5, 10].map((k) => k * p).find((s) => s >= raw); };

// Trục ngang và hàm tính đường chuẩn của từng loại biểu đồ
export function frame(kind, sex, range) {
  if (kind === "wl") {
    const old = range === "wh", x = old ? [65, 120] : [45, 100];
    return { x, step: 10, unit: "cm", at: (v, z) => lmsAt(WHO[sex][old ? "wh" : "wl"], v, z) };
  }
  return { x: [0, range], step: range <= 12 ? 2 : range <= 24 ? 3 : 12, unit: "tháng", at: (v, z) => valueAt(kind, sex, Math.min(MAX_DAY, v * MONTH_DAYS), z) };
}
export function points(kind, m, range) {
  if (kind === "wl") return m.growth.filter((g) => g.w && g.l && (range === "wh") === g.day > 730).map((g) => ({ g, x: g.l, y: g.w, z: g.z.wl })).sort((a, b) => a.g.date < b.g.date ? -1 : 1);
  return m.growth.filter((g) => g[kind] && g.day >= 0).map((g) => ({ g, x: ageFrac(m.baby.dob, g.date), y: g[kind], z: g.z[kind] })).filter((p) => p.x <= range + 0.5);
}

export function drawing({ kind, sex, range, pts, w, h = H, m = M }) {
  const fr = frame(kind, sex, range), [x0, x1] = fr.x, n = 96;
  const xs = Array.from({ length: n + 1 }, (_, i) => x0 + ((x1 - x0) * i) / n);
  const curve = (z) => xs.map((x) => [x, fr.at(x, z)]).filter((p) => p[1] != null);
  const c = { "-3": curve(-3), "-2": curve(-2), 0: curve(0), 2: curve(2), 3: curve(3) };
  const all = [...c["-3"], ...c[3]].map((p) => p[1]).concat(pts.map((p) => p.y));
  const step = niceStep(Math.max(...all) - Math.min(...all), 6), y0 = Math.floor(Math.min(...all) / step) * step, y1 = Math.ceil(Math.max(...all) / step) * step;
  const X = (v) => m.l + ((v - x0) / (x1 - x0)) * (w - m.l - m.r), Y = (v) => h - m.b - ((v - y0) / (y1 - y0)) * (h - m.t - m.b);
  const path = (l) => l.map((p, i) => `${i ? "L" : "M"}${X(p[0]).toFixed(1)} ${Y(p[1]).toFixed(1)}`).join("");
  const yt = [], xt = [];
  for (let v = y0; v <= y1 + 1e-9; v += step) yt.push(+v.toFixed(4));
  for (let v = Math.ceil(x0 / fr.step) * fr.step; v <= x1; v += fr.step) xt.push(v);
  return { ...fr, X, Y, yt, xt, path, c, w, h, m, x0, x1, band: path(c[2]) + path([...c["-2"]].reverse()).replace("M", "L") + "Z", kid: path(pts.map((p) => [p.x, p.y])) };
}

export function Chart({ kind, range, m }) {
  const box = useRef(), [w, setW] = useState(0), [pick, setPick] = useState(null);
  useLayoutEffect(() => {
    const el = box.current, fit = () => setW(el.clientWidth), ro = new ResizeObserver(fit);
    fit(); ro.observe(el); return () => ro.disconnect();
  }, []);
  const { sex, dob } = m.baby, K = kind === "wl" ? { ...KINDS.w, t: "Cân nặng theo chiều cao" } : KINDS[kind];
  const pts = points(kind, m, range), d = w > 0 && drawing({ kind, sex, range, pts, w });
  const last = pts[pts.length - 1];

  const seek = (e) => {
    const x = e.clientX - box.current.getBoundingClientRect().left, near = pts.map((p) => ({ p, d: Math.abs(d.X(p.x) - x) })).sort((a, b) => a.d - b.d)[0];
    if (near && near.d < 16) setPick({ g: near.p.g.id });
    else { const v = Math.max(d.x0, Math.min(d.x1, d.x0 + ((x - M.l) / (w - M.l - M.r)) * (d.x1 - d.x0))); setPick({ x: kind === "wl" ? Math.round(v) : Math.round(v * 2) / 2 }); }
  };
  const step = (e) => {
    const go = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!go || !pts.length) return;
    e.preventDefault();
    const i = pts.findIndex((p) => p.g.id === pick?.g), j = Math.max(0, Math.min(pts.length - 1, (i < 0 ? pts.length - 1 : i) + (i < 0 ? 0 : go)));
    setPick({ g: pts[j].g.id });
  };
  const sel = pick?.g ? pts.find((p) => p.g.id === pick.g) : pick?.x == null ? last : null;
  const at = sel ? sel.x : pick?.x;
  const read = sel
    ? <><b>{num(sel.y, K.dec)} {K.unit}</b><p>{sel.g.date === dob ? "Lúc sinh" : `Lúc ${ageText(dob, sel.g.date)}`}, ngày {fmt(sel.g.date)}{kind === "wl" ? `, cao ${num(sel.x, 1)} cm` : ""}</p>{sel.z != null && <p class={judge(kind, sel.z).ok ? "" : "red"}>{judge(kind, sel.z).t}. {percentText(kind, sel.z, sex)}.</p>}</>
    : at != null && d?.at(at, -2) ? <><b>{num(d.at(at, -2), 1)}–{num(d.at(at, 2), 1)} {K.unit}</b><p>Khoảng bình thường {kind === "wl" ? `khi cao ${num(at, 0)} cm` : `lúc ${num(at, 1)} tháng tuổi`}, trung bình {num(d.at(at, 0), 1)} {K.unit}</p></>
      : <p>Chưa có số đo. Chạm vào biểu đồ để xem khoảng bình thường theo tuổi.</p>;
  return (
    <>
      <div class="read" aria-live="polite">{read}</div>
      <div ref={box}>
        {d && (
          <svg class="chart" width={w} height={H} viewBox={`0 0 ${w} ${H}`} role="img" tabIndex={0} aria-label={`Biểu đồ ${K.t.toLowerCase()} của bé so với chuẩn WHO. Dùng phím mũi tên để xem từng lần đo.`} onKeyDown={step}
            onPointerDown={seek} onPointerMove={(e) => (e.pointerType === "mouse" || e.buttons) && seek(e)} onPointerLeave={(e) => e.pointerType === "mouse" && setPick(null)}>
            {d.yt.map((v) => <g key={v}><line class="grid" x1={M.l} x2={w - M.r} y1={d.Y(v)} y2={d.Y(v)} /><text x={M.l - 7} y={d.Y(v) + 5} text-anchor="end">{num(v, 1)}</text></g>)}
            {d.xt.map((v) => <text key={v} x={d.X(v)} y={H - 26} text-anchor="middle">{v}</text>)}
            <text x={(M.l + w - M.r) / 2} y={H - 6} text-anchor="middle">{kind === "wl" ? "chiều cao (cm)" : "tháng tuổi"}</text>
            <path class="band" d={d.band} />
            {[-3, 3].map((z) => <path key={z} class="far" d={d.path(d.c[z])} />)}
            {[-2, 2].map((z) => <path key={z} class="edge" d={d.path(d.c[z])} />)}
            <path class="mid" d={d.path(d.c[0])} />
            {[[-3, "−3"], [-2, "−2"], [0, "TB"], [2, "+2"], [3, "+3"]].map(([z, t]) => { const e = d.c[z][d.c[z].length - 1]; return <text key={z} x={w - M.r + 5} y={d.Y(e[1]) + 5}>{t}</text>; })}
            {at != null && (pick || sel) && <line class="cross" x1={d.X(at)} x2={d.X(at)} y1={M.t} y2={H - M.b} opacity={pick ? 0.7 : 0} />}
            {pts.length > 1 && <path class="kid" d={d.kid} />}
            {pts.map((p) => <circle key={p.g.id} class={`pt${sel === p && pick ? " on" : ""}`} cx={d.X(p.x)} cy={d.Y(p.y)} r={sel === p && pick ? 6.5 : 5} />)}
            {last && !pick && <text class="last" x={Math.min(d.X(last.x), w - M.r - 4)} y={d.Y(last.y) - 13} text-anchor={d.X(last.x) > w - 80 ? "end" : "middle"}>{num(last.y, K.dec)}</text>}
          </svg>
        )}
      </div>
      <div class="legend"><span><i style="background:var(--ink-soft);box-shadow:inset 0 0 0 1px var(--dots)" />Khoảng bình thường (−2 đến +2)</span><span><i style="height:2.5px;background:var(--ink)" />Bé</span><span><svg width="26" height="4" aria-hidden="true"><line x2="26" y1="2" y2="2" stroke="var(--soft)" stroke-width="1.6" stroke-dasharray="5 4" /></svg>Trung bình (TB)</span></div>
    </>
  );
}
