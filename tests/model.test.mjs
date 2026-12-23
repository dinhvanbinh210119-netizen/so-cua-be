import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createStore } from "../src/store.js";
import { model, monthPage, vitaminA, deworm, sinceText } from "../src/model.js";
import { readBackup, makeBackup } from "../src/lib/backup.js";
import { addDays, addMonths } from "../src/lib/date.js";

const DOB = "2026-01-20", DAY = "2026-12-23";
const book = (extra = {}, mode = "dv") => {
  const m = new Map(), s = createStore({ getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) });
  s.load(); s.write({ baby: { name: "Bé Thử", dob: DOB, sex: "male", mode }, ...extra });
  return s;
};
const dose = (m, k) => m.groups.flatMap((g) => g.doses).find((x) => x.k === k);

test("tuổi và khoảng ngày của tháng tuổi", () => {
  const m = model(book(), DAY);
  assert.deepEqual(m.age, { m: 11, d: 3 });
  assert.deepEqual(m.span(11), ["2026-12-20", "2027-01-19"]);
});

test("sổ mới: gom mũi cũ thành một việc, không báo trễ từng mũi", () => {
  const m = model(book(), DAY), k = m.tasks.map((x) => x.k);
  assert.ok(k.includes("fill")); assert.ok(!k.includes("vax")); assert.ok(k.includes("grow")); assert.ok(k.includes("vita"));
});

test("khoảng cách giữa hai mũi tính từ ngày tiêm thật", () => {
  const m = model(book({ "vax:s6_1": { s: "done", date: "2026-03-20" }, "vax:s6_2": { s: "done", date: "2026-04-25" } }), "2026-05-01");
  assert.equal(dose(m, "s6_3").due, "2026-05-23");
  assert.equal(dose(m, "s6_3").st, "soon");
  assert.equal(dose(m, "s6_4").st, "wait");
});

test("trạng thái mũi: trễ, đến lịch, hẹn, bỏ, quá tuổi", () => {
  const m = model(book({ "vax:bcg": { s: "skip" }, "vax:cum1": { s: "plan", date: "2026-12-28" } }), DAY);
  assert.equal(dose(m, "s6_1").st, "late"); assert.equal(dose(m, "s6_2").st, "wait");
  assert.equal(dose(m, "bcg").st, "skip"); assert.equal(dose(m, "cum1").st, "plan"); assert.equal(dose(m, "cum1").due, "2026-12-28");
  assert.equal(dose(m, "rota1").st, "over"); assert.equal(dose(m, "soi1").st, "late");
  assert.equal(dose(m, "acyw1").st, "due", "Menactra 9–12 tháng: đang trong khoảng nên tiêm");
  assert.equal(dose(m, "tdau1").st, "soon"); assert.equal(dose(m, "vga2").st, "wait");
  assert.equal(dose(m, "ev1").st, "open"); assert.equal(m.groups.find((g) => g.k === "tcm").on, false);
});

test("trạm y tế: chỉ hiện nhóm miễn phí, ghi mũi dịch vụ thì nhóm đó tự hiện", () => {
  const on = (s) => model(s, DAY).groups.filter((g) => g.on).map((g) => g.k);
  assert.ok(!on(book({}, "mr")).includes("cum"));
  assert.ok(on(book({ "vax:cum1": { s: "done", date: "2026-08-01" } }, "mr")).includes("cum"));
});

test("ghi mũi 5 trong 1 thì phác đồ tự chuyển, mũi khác phác đồ vẫn hiện", () => {
  const m = model(book({ "vax:q5_1": { s: "done", date: "2026-03-12" }, "vax:q5_2": { s: "done", date: "2026-04-12" }, "vax:s6_3": { s: "done", date: "2026-05-15" } }), DAY);
  const g = m.groups.find((x) => x.k === "combo");
  assert.equal(g.plan.k, "5"); assert.ok(g.doses.some((x) => x.k === "s6_3" && x.extra)); assert.equal(g.done, 3);
});

test("vitamin A và tẩy giun", () => {
  const m = model(book(), DAY), r = vitaminA(m);
  assert.deepEqual(r.map((x) => x.id), ["2026-12", "2027-06", "2027-12", "2028-06", "2028-12"]);
  assert.equal(r[0].st, "due"); assert.equal(deworm(m).st, "soon"); assert.equal(deworm(m).due, "2027-01-20");
  assert.equal(vitaminA(model(book({ "rnd:vita:2026-12": { date: "2026-12-02" } }), DAY))[0].st, "done");
});

test("vitamin D đang uống thì nhắc hằng ngày, tích rồi thì thôi", () => {
  const s = book({ "sup:vitd": { on: true, dose: "2 giọt" } });
  assert.ok(model(s, DAY).tasks.some((x) => x.k === "tick" && x.s === "2 giọt"));
  s.write({ [`tk:vitd:${model(s).day}`]: {} });
  assert.ok(!model(s).tasks.some((x) => x.k === "tick"));
});

test("trang tháng gom đúng những gì xảy ra trong tháng đó", () => {
  const s = book({ "gro:1": { date: "2026-10-22", w: 8.7, l: 72 }, "ill:1": { name: "Sốt", start: "2026-10-15", end: "2026-10-21" }, "mot:w_crawl": { date: "2026-10-30" }, "fod:chuoi": { r: "like", date: "2026-10-25" }, "vax:soi1": { s: "done", date: "2026-10-28" } });
  const p = monthPage(model(s, DAY), 9);
  assert.equal(p.growth.length, 1); assert.equal(p.ills.length, 1); assert.equal(p.stones[0].t, "Bò bằng tay và đầu gối"); assert.equal(p.foods[0].name, "Chuối"); assert.equal(p.shots[0].k, "soi1");
  assert.ok(p.growth[0].z.w > -1 && p.growth[0].z.w < 0.2);
  assert.equal(monthPage(model(s, DAY), 8).ills.length, 1, "ốm vắt qua hai tháng thì hiện ở cả hai");
  assert.ok(monthPage(model(s, DAY), 12).doses.length > 0);
});

test("sinh 31/1, năm nhuận, trước ngày sinh nhật", () => {
  const s = book(); s.write({ baby: { name: "A", dob: "2024-01-31", sex: "female" } });
  for (let n = 0; n <= 60; n++) { const m = model(s, DAY), [a, b] = m.span(n), c = m.span(n + 1)[0]; assert.equal(addDays(b, 1), c); assert.ok(a <= b); }
  assert.equal(model(s, "2024-02-29").age.m, 1); assert.equal(model(s, "2024-02-28").age.m, 0);
});

test("file sao lưu bản cũ vào đủ", () => {
  const old = { v: 1, baby: { name: "Bé Thử", dob: DOB, sex: "female" }, growth: [{ id: "g1", date: "2026-10-10", weight: "8,6", length: 71.5, head: "", note: "đo ở trạm" }, { id: "g2", date: "", weight: 9 }], motor: { w_sit: "2026-07-20", w_walk: "" }, ms: { m9f: "2026-10-01", m6a: "2026-06-15" }, vax: { bcg: { s: "done", date: "2026-01-11" }, rota1: { s: "skip" }, saimã: { s: "done" } }, customVax: [{ id: "c1", name: "Cúm Trung tâm A", date: "2026-08-01" }], ill: [{ id: "i1", name: "Sốt mọc răng", start: "2026-08-10", end: "", temp: "38,5", meds: "hạ sốt" }], foods: [{ id: "f1", food: "Cháo cá", date: "2026-07-20", react: "allergy" }], supps: { vitd: { on: true, note: "2 giọt" }, iron: { on: false } } };
  const d = readBackup(JSON.stringify(old)), s = book(d);
  assert.equal(Object.keys(d).length, 11);
  assert.deepEqual(d["gro:g1"].w, 8.6); assert.equal(d["mot:c9a"].date, "2026-10-01"); assert.equal(d["mst:m6a"].t, "Lật từ ngửa sang sấp"); assert.equal(d["ill:i1"].temp, 38.5); assert.equal(d["ill:i1"].end, "2026-08-10");
  const again = readBackup(makeBackup(s)); assert.deepEqual(Object.keys(again).sort(), s.raw().map((r) => r.id).sort());
  assert.throws(() => readBackup("xin chào"), /không phải/); assert.throws(() => readBackup("{\"a\":1}"), /không có dữ liệu/);
});

test("thuốc uống cách đây bao lâu", () => {
  const now = Date.UTC(2026, 11, 23, 15, 0); // 22:00 giờ VN
  assert.equal(sinceText("2026-12-23T17:40", now), "4 giờ 20 phút trước"); assert.equal(sinceText("2026-12-23T21:59", now), "1 phút trước");
});

test("mọi tháng tuổi từ 0 đến 60 đều dựng được trang", () => {
  for (const mode of ["mr", "dv"]) { const s = book({}, mode); for (let n = 0; n <= 60; n++) { const m = model(s, addDays(addMonths(DOB, n), 3)); m.tasks; monthPage(m, n); vitaminA(m); } }
});

test("mốc trùng ở hai bộ: đánh dấu một bên thì cả hai bên đều có, chỉ đếm một lần", () => {
  const m = model(book({ "mot:c9m": { date: "2026-07-20" }, "mot:c12g": {} }), DAY);
  assert.equal(m.milestones.get("w_sit").date, "2026-07-20"); assert.equal(m.stones.length, 2);
  assert.deepEqual(monthPage(m, 6).stones.map((x) => x.t), ["Ngồi vững không cần đỡ"]);
});
