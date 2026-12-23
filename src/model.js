// Từ các bản ghi trong sổ tính ra thứ giao diện cần: tuổi, số đo kèm chỉ số WHO, trạng thái từng mũi tiêm, việc cần làm.
import { today, addDays, addMonths, diffDays, age, clock, fmtShort } from "./lib/date.js";
import { assess } from "./lib/growth.js";
import { GROUPS, DOSE, defaultPlan, defaultOn } from "./data/vaccines.js";
import { MILESTONES, MILESTONE, MOTOR, TWIN } from "./data/milestones.js";
import { SUPPS, vitaRounds, stageAt, FOOD } from "./data/care.js";

const later = (a, b) => (a > b ? a : b);
const byDate = (a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : (a.u || 0) - (b.u || 0));
export const LAST_MONTH = 60;

export function model(store, day = today()) {
  const memo = {}, once = (k, f) => (k in memo ? memo[k] : (memo[k] = f()));
  const baby = store.get("baby");
  const m = {
    day, baby, store,
    get age() { return once("age", () => age(baby.dob, day)); },
    get month() { return Math.max(0, Math.min(LAST_MONTH, m.age.m)); },
    // [ngày đầu, ngày cuối] của tháng tuổi n
    span: (n) => [addMonths(baby.dob, n), addDays(addMonths(baby.dob, n + 1), -1)],
    inMonth: (n, date) => { if (!date) return false; const [a, b] = m.span(n); return date >= a && date <= b; },

    get growth() { return once("growth", () => store.list("gro").filter((g) => g.date).sort(byDate).map((g) => assess(baby, g))); },
    get groups() { return once("groups", () => vaccineGroups(m)); },
    get doses() { return once("doses", () => m.groups.filter((g) => g.on).flatMap((g) => g.doses)); },
    get customVax() { return once("cvx", () => store.list("cvx").sort(byDate)); },
    // Mọi mũi đã tiêm, mới nhất trước
    get shots() {
      return once("shots", () => [...m.groups.flatMap((g) => g.doses.filter((x) => x.st === "done")), ...m.customVax.filter((x) => x.s !== "plan").map((x) => ({ ...x, custom: true, t: x.name, st: "done" }))]
        .sort((a, b) => (a.date === b.date ? 0 : (a.date || "") < (b.date || "") ? 1 : -1)));
    },
    get milestones() {
      return once("ms", () => {
        const all = new Map(store.list("mot").map((x) => [x.key, x]));
        for (const [a, b] of Object.entries(TWIN)) { const x = all.get(a), y = all.get(b), r = y?.date || !x ? y : x; if (r) { all.set(a, { ...r, key: a }); all.set(b, { ...r, key: b }); } }
        return all;
      });
    },
    get stones() { return [...this.milestones.values()].filter((x) => !TWIN[x.key]); },
    get ownMilestones() { return once("mst", () => store.list("mst").sort(byDate)); },
    get ills() {
      return once("ills", () => {
        const logs = {};
        for (const l of store.list("ilg")) (logs[l.ill] ||= []).push(l);
        for (const k in logs) logs[k].sort((a, b) => (a.at < b.at ? 1 : -1));
        return store.list("ill").map((x) => { const l = logs[x.key] || [], t = l.map((y) => y.temp).concat(x.temp).filter(Boolean); return { ...x, logs: l, max: t.length ? Math.max(...t) : null }; })
          .sort((a, b) => (a.start < b.start ? 1 : a.start > b.start ? -1 : b.u - a.u));
      });
    },
    get sick() { return m.ills.filter((x) => !x.end); },
    get foods() { return once("foods", () => store.list("fod").map((x) => ({ ...x, name: x.name || FOOD[x.key]?.t || x.key, g: x.g ?? FOOD[x.key]?.g, al: FOOD[x.key]?.al })).sort((a, b) => ((a.date || "") < (b.date || "") ? 1 : -1))); },
    diet: (n) => store.get("diet:" + n),
    get supps() { return once("supps", () => supplements(m)); },
    rounds: (kind) => store.list("rnd").filter((x) => x.key.startsWith(kind + ":")).sort(byDate),
    ticked: (key, date = day) => !!store.rec(`tk:${key}:${date}`),
    get tasks() { return once("tasks", () => tasks(m)); },
    get unfilled() { return once("unfilled", () => m.doses.filter((x) => !x.st0 && x.st !== "open" && x.by <= day).sort((a, b) => (a.by < b.by ? -1 : 1))); },
  };
  return m;
}

/* ---------- Tiêm chủng ---------- */
// st: done đã tiêm, skip không tiêm, plan đã hẹn ngày, over quá tuổi tiêm, late trễ, due đến lịch, open tiêm được bất cứ lúc nào,
//     soon còn dưới 30 ngày, wait đợi mũi trước, later còn lâu
function vaccineGroups(m) {
  const { baby, store, day } = m, mode = baby.mode || "mr";
  return GROUPS.map((g) => {
    const cfg = store.get("vg:" + g.k) || {};
    const has = (p) => p.doses.filter((x) => store.get("vax:" + x.k)).length;
    const most = Math.max(...g.plans.map(has));
    const base = defaultPlan(g, mode);
    const plan = g.plans.find((p) => p.k === cfg.plan) || (most && has(base) < most ? g.plans.find((p) => has(p) === most) : base);
    const seen = {};
    const doses = plan.doses.map((x) => (seen[x.k] = { ...x, ...doseState(m, x, store.get("vax:" + x.k), seen), src: plan.src, g: g.k }));
    // Mũi đã ghi theo cách tiêm khác vẫn phải hiện
    for (const p of g.plans) for (const x of p.doses) if (!seen[x.k]) { const r = store.get("vax:" + x.k); if (r?.s === "done") doses.push((seen[x.k] = { ...x, ...doseState(m, x, r, seen), src: p.src, g: g.k, extra: true })); }
    const recorded = doses.some((x) => x.st0);
    return { ...g, plan, doses, on: cfg.on ?? (defaultOn(g, mode) || recorded), done: doses.filter((x) => x.st === "done").length };
  });
}
function doseState(m, x, r, seen) {
  const { baby, day } = m, prev = x.a && seen[x.a[0]];
  const by = addMonths(baby.dob, x.m);
  let due = by, wait = false;
  if (prev) {
    if (prev.st === "done" && prev.date) due = later(due, addDays(prev.date, x.a[1]));
    else if (prev.st !== "skip" && prev.st !== "done") { due = later(due, addDays(later(prev.date || prev.due, day), x.a[1])); wait = true; }
  }
  const out = { by, due, st0: r?.s, ...(r || {}) };
  const last = x.x && addMonths(baby.dob, x.x);
  if (r?.s === "done" || r?.s === "skip") out.st = r.s;
  else if (r?.s === "plan" && r.date) { out.st = "plan"; out.due = r.date; }
  else if (last && day >= last) out.st = "over";
  else if (wait) out.st = "wait";
  else if (x.flex) out.st = day >= due ? "open" : diffDays(day, due) <= 30 ? "soon" : "later";
  else if (day >= later(addMonths(baby.dob, x.e), addDays(due, 30))) out.st = "late";
  else if (day >= due) out.st = "due";
  else out.st = diffDays(day, due) <= 30 ? "soon" : "later";
  if (last) out.last = last;
  return out;
}
export const doseName = (k) => DOSE[k]?.t || k;

/* ---------- Vi chất ---------- */
function supplements(m) {
  const { store, baby, month, day } = m;
  const known = SUPPS.map((s) => ({ ...s, need: s.by(Math.max(month, s.a)), fits: month >= s.a && month < s.b, rec: store.get("sup:" + s.k) }));
  const own = store.list("sup").filter((x) => !SUPPS.some((s) => s.k === x.key)).map((x) => ({ k: x.key, t: x.name, own: true, kind: "daily", fits: true, need: "", rec: x }));
  const all = [...known, ...own].map((s) => ({ ...s, on: !!s.rec?.on && (!s.rec.to || s.rec.to >= day) && (!s.rec.from || s.rec.from <= day) }));
  return all;
}
// Đợt vitamin A gần nhất và sắp tới
export function vitaminA(m) {
  const done = new Map(m.rounds("vita").map((x) => [x.key.slice(5), x]));
  return vitaRounds(m.baby.dob, m.baby.dob, addMonths(m.baby.dob, 37), (d, x) => age(d, x).m).map((r) => ({ ...r, rec: done.get(r.id), st: done.get(r.id) ? "done" : r.date > m.day ? "later" : diffDays(r.date, m.day) <= 60 ? "due" : "past" }));
}
export function deworm(m) {
  const list = m.rounds("worm"), last = list[list.length - 1], first = addMonths(m.baby.dob, 12);
  const due = last ? later(addMonths(last.date, 12), first) : first;
  return { list, last, due, st: m.day >= due ? "due" : diffDays(m.day, due) <= 30 ? "soon" : "later" };
}

/* ---------- Việc cần làm ---------- */
function tasks(m) {
  const { month, day, store } = m, out = [];
  for (const x of m.sick) out.push({ k: "sick", id: x.id, t: `Bé đang ốm: ${x.name}`, s: x.logs[0]?.temp ? `Lần đo gần nhất ${String(x.logs[0].temp).replace(".", ",")}°C lúc ${x.logs[0].at.slice(11)}` : "Ghi nhiệt độ và thuốc đã uống", x });
  // Vừa lập sổ: gom các mũi cũ chưa ghi thành một việc
  const old = m.unfilled.filter((x) => diffDays(x.by, day) > 20);
  const none = !m.doses.some((x) => x.st0);
  if (none && old.length > 2) out.push({ k: "fill", t: "Ghi lại các mũi đã tiêm từ trước", s: `${old.length} mũi trong lịch từ lúc sinh đến nay chưa ghi` });
  else {
    const late = m.doses.filter((x) => x.st === "late"), due = m.doses.filter((x) => x.st === "due" || (x.st === "plan" && diffDays(day, x.due) <= 7));
    if (late.length) out.push({ k: "vax", late: true, t: late.length === 1 ? late[0].t : `${late.length} mũi đã trễ`, s: late.length === 1 ? "Đã trễ, hỏi nơi tiêm lịch tiêm bù" : late.slice(0, 3).map((x) => x.t).join(", ") + (late.length > 3 ? "…" : ""), doses: late });
    if (due.length) out.push({ k: "vax", t: due.length === 1 ? due[0].t : `${due.length} mũi đến lịch`, s: due.length === 1 ? (due[0].st === "plan" ? `Hẹn ngày ${fmtShort(due[0].due)}${due[0].place ? ` ở ${due[0].place}` : ""}` : "Đến lịch tiêm") : due.slice(0, 3).map((x) => x.t).join(", ") + (due.length > 3 ? "…" : ""), doses: due });
  }
  if (!m.growth.some((g) => m.inMonth(month, g.date))) out.push({ k: "grow", t: "Cân đo tháng này", s: `Chưa có số đo lúc ${month} tháng tuổi` });
  for (const s of m.supps) if (s.on && s.kind === "daily" && !m.ticked(s.k)) out.push({ k: "tick", key: s.k, t: s.rec.name && !s.own ? `${s.t} (${s.rec.name})` : s.t, s: s.rec.dose || s.need });
  const a = vitaminA(m).find((r) => r.st === "due");
  if (a) out.push({ k: "vita", id: a.id, t: `Uống vitamin A đợt tháng ${+a.id.slice(5)}`, s: "Miễn phí tại trạm y tế, lỡ ngày thì hỏi uống bù" });
  if (month < LAST_MONTH && deworm(m).st === "due") out.push({ k: "worm", t: "Tẩy giun", s: "Hỏi trạm y tế hoặc bác sĩ liều cho bé" });
  return out;
}

/* ---------- Mốc phát triển ---------- */
// Nhóm mốc nên xem ở tháng tuổi n: nhóm lớn nhất đã tới, và nhóm kế tiếp
export function milestoneGroups(m, n) {
  const i = MILESTONES.findIndex((g) => g.m >= n), next = i < 0 ? null : MILESTONES[i], now = i < 0 ? MILESTONES[MILESTONES.length - 1] : MILESTONES[i - 1] || null;
  const count = (g) => g && { ...g, done: g.items.filter((x) => m.milestones.has(x.k)).length };
  return { now: count(now), next: count(next) };
}
export const milestoneName = (k) => MILESTONE[k]?.t || k;
export function motorState(m, x) {
  const r = m.milestones.get(x.k), n = m.age.m + m.age.d / 30.4;
  return { ...x, rec: r, st: r ? "done" : n > x.b ? "late" : n >= x.a ? "now" : "later" };
}

/* ---------- Trang của một tháng tuổi ---------- */
export function monthPage(m, n) {
  const inside = (d) => m.inMonth(n, d);
  return {
    n, span: m.span(n), stage: stageAt(n), diet: m.diet(n),
    growth: m.growth.filter((g) => inside(g.date)),
    shots: m.shots.filter((x) => inside(x.date)),
    // Mũi rơi vào tháng này mà chưa tiêm
    doses: m.doses.filter((x) => !["done", "skip", "over"].includes(x.st) && (inside(x.due) || (n === m.month && ["late", "due", "open"].includes(x.st)))),
    stones: m.stones.filter((x) => inside(x.date)).map((x) => ({ ...x, t: milestoneName(x.key) })).concat(m.ownMilestones.filter((x) => inside(x.date))).sort(byDate),
    ills: m.ills.filter((x) => x.start <= m.span(n)[1] && (x.end || m.day) >= m.span(n)[0]),
    foods: m.foods.filter((x) => inside(x.date)),
  };
}
export const MOTOR_LIST = MOTOR;

// Khoảng cách từ lần uống thuốc gần nhất
export function sinceText(at, now = Date.now()) {
  const t = Date.UTC(+at.slice(0, 4), +at.slice(5, 7) - 1, +at.slice(8, 10), +at.slice(11, 13), +at.slice(14, 16)) - 7 * 36e5, n = Math.round((now - t) / 6e4);
  if (n < 1) return "vừa xong";
  if (n < 60) return `${n} phút trước`;
  if (n < 48 * 60) return `${Math.floor(n / 60)} giờ${n % 60 ? ` ${n % 60} phút` : ""} trước`;
  return `${Math.floor(n / 1440)} ngày trước`;
}
export const nowStamp = () => `${today()}T${clock()}`;
