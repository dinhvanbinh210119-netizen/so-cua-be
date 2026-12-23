// Sao lưu ra file JSON và đọc lại, kể cả file sao lưu của bản cũ.
import { uid } from "../store.js";
import { isDate } from "./date.js";
import { OLD_MILESTONES, OLD_MILESTONE_NAMES, MILESTONE } from "../data/milestones.js";
import { DOSE } from "../data/vaccines.js";
import { SUPPS } from "../data/care.js";

export const makeBackup = (store) => JSON.stringify({ app: "so-cua-be", v: 2, at: new Date().toISOString(), data: Object.fromEntries(store.raw().filter((r) => !r.x).map((r) => [r.id, r.d])) });

// Trả về { id: nội dung } để ghi vào sổ, ném lỗi nếu không phải file sao lưu.
export function readBackup(text) {
  let o;
  try { o = JSON.parse(text); } catch { throw new Error("Đây không phải file sao lưu của app."); }
  if (o?.app === "so-cua-be" && o.v === 2 && o.data) return Object.fromEntries(Object.entries(o.data).filter(([id, d]) => /^[a-z]+(:.+)?$/.test(id) && d && typeof d === "object"));
  // Bản cũ bọc sổ trong nhiều lớp khác nhau
  for (const x of [o, o?.data, o?.state, o?.so]) if (x && typeof x === "object" && (x.growth || x.vax || x.baby || x.motor)) return fromV1(x);
  throw new Error("File này không có dữ liệu sổ của bé.");
}

const n = (v) => { const x = parseFloat(String(v ?? "").replace(",", ".")); return x > 0 ? x : undefined; };
const day = (v) => (isDate(String(v ?? "").slice(0, 10)) ? String(v).slice(0, 10) : undefined);
const rows = (v) => (Array.isArray(v) ? v : v && typeof v === "object" ? Object.values(v) : []).filter((x) => x && typeof x === "object");

export function fromV1(o) {
  const out = {}, put = (id, d) => { out[id] = d; };
  if (o.baby && day(o.baby.dob)) put("baby", { name: o.baby.name || "Bé", dob: day(o.baby.dob), sex: o.baby.sex === "female" ? "female" : "male" });
  for (const g of rows(o.growth)) if (day(g.date)) put("gro:" + (g.id || uid()), { date: day(g.date), w: n(g.weight), l: n(g.length), h: n(g.head), note: g.note });
  for (const [k, v] of Object.entries(o.motor || {})) if (v && MILESTONE[k]) put("mot:" + k, { date: day(v) });
  for (const [k, v] of Object.entries(o.ms || {})) {
    if (!v) continue;
    const to = OLD_MILESTONES[k];
    if (to) put("mot:" + to, { date: day(v) });
    else if (OLD_MILESTONE_NAMES[k]) put("mst:" + k, { t: OLD_MILESTONE_NAMES[k], date: day(v) });
  }
  for (const [k, v] of Object.entries(o.vax || {})) if (v && DOSE[k] && ["done", "skip"].includes(v.s)) put("vax:" + k, { s: v.s, date: day(v.date), note: v.note });
  for (const x of rows(o.customVax)) if (x.name) put("cvx:" + (x.id || uid()), { name: x.name, date: day(x.date), note: x.note });
  for (const x of rows(o.ill)) if (x.name || day(x.start)) put("ill:" + (x.id || uid()), { name: x.name || "Ốm", start: day(x.start), end: day(x.end) || day(x.start), temp: n(x.temp), place: x.place, sym: x.sym, meds: x.meds, note: x.note });
  for (const x of rows(o.foods)) if (x.food) put("fod:" + (x.id || uid()), { name: x.food, date: day(x.date), r: ["like", "ok", "dislike", "allergy"].includes(x.react) ? x.react : "ok", note: x.note });
  for (const [k, v] of Object.entries(o.supps || {})) if (v && (v.on || v.note)) put("sup:" + (SUPPS.some((s) => s.k === k) ? k : "x" + k), { on: !!v.on, note: v.note });
  return out;
}
