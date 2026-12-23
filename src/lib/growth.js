// Tính chỉ số Z theo phương pháp LMS của WHO.
import { WHO } from "../data/who.js";
import { diffDays, age } from "./date.js";

export const KINDS = {
  w: { t: "Cân nặng", unit: "kg", dec: 2, f: "w" },
  l: { t: "Chiều cao", unit: "cm", dec: 1, f: "l" },
  h: { t: "Vòng đầu", unit: "cm", dec: 1, f: "h" },
};
export const MAX_DAY = 1856;

function lms(segs, x) {
  const seg = segs.find((s) => x >= s[0][0] && x <= s[s.length - 1][0]);
  if (!seg) return null;
  let i = 1;
  while (i < seg.length - 1 && seg[i][0] < x) i++;
  const a = seg[i - 1], b = seg[i], f = (x - a[0]) / (b[0] - a[0]);
  return [1, 2, 3].map((k) => a[k] + (b[k] - a[k]) * f);
}
const at = ([L, M, S], z) => M * Math.pow(1 + L * S * z, 1 / L);

function zscore(p, y, weight) {
  const [L, M, S] = p, z = (Math.pow(y / M, L) - 1) / (L * S);
  // Chỉ số có cân nặng: ngoài ±3 thì WHO tính tiếp theo khoảng cách giữa SD2 và SD3
  if (weight && z > 3) return 3 + (y - at(p, 3)) / (at(p, 3) - at(p, 2));
  if (weight && z < -3) return -3 + (y - at(p, -3)) / (at(p, -2) - at(p, -3));
  return z;
}
export function zFor(kind, sex, day, y) {
  const p = y ? lms(WHO[sex][kind], day) : null;
  return p ? zscore(p, y, kind === "w") : null;
}
export function valueAt(kind, sex, day, z) {
  const p = lms(WHO[sex][kind], day);
  return p ? at(p, z) : null;
}
export function zWeightForHeight(sex, day, cm, kg) {
  if (!cm || !kg) return null;
  const p = lms(WHO[sex][day < 731 ? "wl" : "wh"], Math.round(cm * 10) / 10);
  return p ? zscore(p, kg, true) : null;
}

// Cách gọi theo phân loại của WHO và Bộ Y tế cho trẻ dưới 5 tuổi.
export function judge(kind, z) {
  if (z == null) return null;
  const T = {
    w: ["Nhẹ cân nặng", "Nhẹ cân", "Nặng cân hơn chuẩn", "Nặng cân hơn chuẩn nhiều"],
    l: ["Thấp còi nặng", "Thấp còi", "Cao hơn chuẩn", "Cao hơn chuẩn nhiều"],
    h: ["Đầu nhỏ hơn chuẩn nhiều", "Đầu nhỏ hơn chuẩn", "Đầu to hơn chuẩn", "Đầu to hơn chuẩn nhiều"],
    wl: ["Gầy còm nặng", "Gầy còm", "Thừa cân", "Béo phì"],
  }[kind];
  if (z < -3) return { ok: false, t: T[0] };
  if (z < -2) return { ok: false, t: T[1] };
  if (z > 3) return { ok: false, t: T[3] };
  if (z > 2) return { ok: false, t: T[2] };
  return { ok: true, t: "Trong khoảng bình thường" };
}

// Một lần đo kèm mọi chỉ số
export function assess(baby, g) {
  const day = diffDays(baby.dob, g.date);
  const z = { w: zFor("w", baby.sex, day, g.w), l: zFor("l", baby.sex, day, g.l), h: zFor("h", baby.sex, day, g.h), wl: zWeightForHeight(baby.sex, day, g.l, g.w) };
  return { ...g, day, months: age(baby.dob, g.date).m, z };
}
// Số đo lệch quá xa thường là gõ nhầm (91 thay vì 9,1)
export function suspicious(kind, sex, day, y) {
  const z = zFor(kind, sex, day, y);
  return z != null && Math.abs(z) > 5;
}
export const normalRange = (kind, sex, day) => [valueAt(kind, sex, day, -2), valueAt(kind, sex, day, 2)];
// Trong 100 bé cùng tuổi thì hơn được khoảng bao nhiêu bé
export function percent(z) {
  const t = 1 / (1 + 0.2316419 * Math.abs(z)), p = 1 - 0.3989423 * Math.exp((-z * z) / 2) * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return Math.round((z >= 0 ? p : 1 - p) * 100);
}
export function percentText(kind, z, sex) {
  const p = percent(z), who = sex === "female" ? "bé gái" : "bé trai", verb = { w: "Nặng hơn", l: "Cao hơn", h: "Vòng đầu lớn hơn", wl: "Nặng hơn" }[kind], same = kind === "wl" ? "cùng chiều cao" : "cùng tuổi";
  if (p <= 0) return `Thuộc nhóm thấp nhất trong 100 ${who} ${same}`;
  if (p >= 100) return `Thuộc nhóm cao nhất trong 100 ${who} ${same}`;
  return `${verb} khoảng ${p} trong 100 ${who} ${same}`;
}
