import test from "node:test";
import assert from "node:assert/strict";
import { createStore, randomCode } from "../src/store.js";
import { createSync, readInvite, inviteUrl, CODE, showCode } from "../src/sync.js";
import { appsScript, serve } from "./apps-script.mjs";
import { today, addDays } from "../src/lib/date.js";

const memory = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), m }; };
function phone(url, who) {
  const disk = memory(), store = createStore(disk), news = [];
  store.load(); store.setMeta({ who });
  const sync = createSync({ store, server: url, device: who === "Bố" ? "Android" : "iPhone", onNews: (l) => news.push(...l), wait: () => 0, cancel: () => {} });
  return { disk, store, sync, news };
}
const world = async (t, o) => { const script = appsScript(o), net = await serve(script); t.after(() => net.close()); return { script, net }; };

test("hai máy ghi, cả hai thấy như nhau", async (t) => {
  const { net, script } = await world(t);
  const a = phone(net.url, "Bố"), b = phone(net.url, "Mẹ"), code = randomCode(16);
  assert.match(code, CODE);
  assert.equal(await b.sync.join(code), "new", "kho chưa lập thì chưa vào được");
  assert.equal(b.store.meta.code, undefined, "không vào được thì không giữ mã");
  a.store.write({ baby: { name: "Bé Thử", dob: "2026-01-20", sex: "male" } });
  assert.equal(await a.sync.join(code, undefined, true), "");
  assert.equal(await b.sync.join(code), "");
  assert.equal(b.store.get("baby").name, "Bé Thử");
  b.store.write({ "gro:1": { date: "2026-12-20", w: 9.1, l: 74 } });
  await b.sync.run(); await a.sync.run();
  assert.deepEqual(a.store.get("gro:1"), { date: "2026-12-20", w: 9.1, l: 74 });
  assert.equal(a.store.rec("gro:1").b, "Mẹ");
  assert.deepEqual(a.news.map((r) => r.id), ["gro:1"], "chỉ báo tin của người kia");
  assert.equal(a.store.pending().length + b.store.pending().length, 0);
  assert.equal(net.log.includes("OPTIONS"), false, "không gây preflight");
  assert.equal(b.sync.state.devices.length, 2);
  assert.ok(![...script.props.values()].some((v) => v.includes(code)), "kho không giữ mã gốc");
});

test("sửa cùng một chỗ thì bản sau thắng, xóa cũng đồng bộ", async (t) => {
  const { net } = await world(t);
  const a = phone(net.url, "Bố"), b = phone(net.url, "Mẹ"), code = randomCode(16);
  a.store.write({ "gro:1": { date: "2026-12-20", w: 9 } });
  await a.sync.join(code, undefined, true); await b.sync.join(code);
  a.store.write({ "gro:1": { date: "2026-12-20", w: 9.2 } });
  await new Promise((r) => setTimeout(r, 5));
  b.store.write({ "gro:1": { date: "2026-12-20", w: 9.3 } });
  await b.sync.run(); await a.sync.run(); await b.sync.run();
  assert.equal(a.store.get("gro:1").w, 9.3); assert.equal(b.store.get("gro:1").w, 9.3);
  const undo = a.store.write({ "gro:1": null });
  await a.sync.run(); await b.sync.run();
  assert.equal(b.store.get("gro:1"), null);
  undo(); await a.sync.run(); await b.sync.run();
  assert.equal(b.store.get("gro:1").w, 9.3, "hoàn tác cũng sang máy kia");
});

test("đồng hồ một máy chạy sai vẫn sửa được tiếp", async (t) => {
  const { net } = await world(t);
  const a = phone(net.url, "Bố"), b = phone(net.url, "Mẹ"), code = randomCode(16), real = Date.now;
  await a.sync.join(code, undefined, true); await b.sync.join(code);
  Date.now = () => real() + 864e5; a.store.write({ "diet:11": { meals: 3 } }); Date.now = real;
  await a.sync.run(); await b.sync.run();
  b.store.write({ "diet:11": { meals: 4 } });
  await b.sync.run(); await a.sync.run();
  assert.equal(a.store.get("diet:11").meals, 4);
});

test("mất mạng vẫn ghi, có mạng thì gửi đủ", async (t) => {
  const { net } = await world(t);
  const a = phone(net.url, "Bố"), b = phone(net.url, "Mẹ"), code = randomCode(16);
  await a.sync.join(code, undefined, true); await b.sync.join(code);
  net.down(true);
  a.store.write({ "ill:1": { name: "Sốt", start: "2026-12-01" } }); b.store.write({ "fod:chuoi": { r: "like" } });
  assert.equal(await a.sync.run(), false); assert.equal(a.sync.state.status, "offline");
  assert.equal(a.store.pending().length, 1);
  net.down(false);
  await a.sync.run(); await b.sync.run(); await a.sync.run();
  assert.equal(b.store.get("ill:1").name, "Sốt"); assert.equal(a.store.get("fod:chuoi").r, "like");
  assert.equal(a.sync.state.status, "ok");
});

test("có mạng lại đúng lúc lượt gửi trước đang hỏng thì gửi lại ngay, không chờ hết giờ nghỉ", async () => {
  const waits = [], store = createStore(memory()); let fail;
  store.load(); store.setMeta({ who: "Bố", code: randomCode(16) });
  const sync = createSync({ store, server: "http://kho", device: "Android", wait: (f, ms) => waits.push(ms), cancel: () => {}, fetchFn: () => new Promise((ok, no) => { fail = () => no(new Error("mất mạng")); }) });
  const first = sync.run(); sync.soon(0); fail(); await first;
  assert.ok(waits.at(-1) <= 2000, `chờ ${waits.at(-1)} ms`);
  const second = sync.run(); fail(); await second;
  assert.ok(waits.at(-1) >= 15000, "không có tín hiệu gì mới thì vẫn nghỉ như thường");
});

test("tắt app khi chưa gửi thì mở lại vẫn gửi", async (t) => {
  const { net } = await world(t);
  const a = phone(net.url, "Bố"), code = randomCode(16);
  await a.sync.join(code, undefined, true);
  a.store.write({ "vax:bcg": { s: "done", date: "2026-01-11" } });
  const again = createStore(a.disk); again.load();
  assert.equal(again.pending().length, 1);
});

test("kho chung bị lập lại thì máy tự gửi lại toàn bộ", async (t) => {
  const { net, script } = await world(t);
  const a = phone(net.url, "Bố"), b = phone(net.url, "Mẹ"), code = randomCode(16);
  a.store.write({ baby: { name: "X", dob: "2026-01-20", sex: "male" }, "gro:1": { date: "2026-02-10", w: 4 } });
  await a.sync.join(code, undefined, true); await b.sync.join(code);
  script.clear();
  assert.equal(await b.sync.run(), false); assert.equal(b.sync.state.status, "new");
  assert.equal(await b.sync.join(code, undefined, true), "");
  assert.equal(await a.sync.run(), true);
  assert.equal([...script.props.keys()].filter((k) => k.startsWith("r:")).length, 2);
});

test("sai mã không vào được, đổi mã thì mã cũ hết tác dụng", async (t) => {
  const { net } = await world(t);
  const a = phone(net.url, "Bố"), b = phone(net.url, "Mẹ"), code = randomCode(16), next = randomCode(16);
  await a.sync.join(code, undefined, true); await b.sync.join(code);
  assert.equal(await phone(net.url, "Lạ").sync.join(randomCode(16)), "key");
  assert.equal(await phone(net.url, "Lạ").sync.join(randomCode(16), undefined, true), "key", "kho đã có chủ thì không chiếm được");
  assert.equal(await a.sync.changeCode(next), "");
  assert.equal(await a.sync.run(), true);
  assert.equal(await b.sync.run(), false); assert.equal(b.sync.state.status, "key");
  assert.equal(await b.sync.join(next), "");
});

test("hai bên đã ghi sẵn trước khi vào chung thì gộp cả hai", async (t) => {
  const { net } = await world(t);
  const a = phone(net.url, "Bố"), b = phone(net.url, "Mẹ"), code = randomCode(16);
  a.store.write({ "gro:a": { date: "2026-11-10", w: 8.6 } }); b.store.write({ "gro:b": { date: "2026-12-10", w: 9 } });
  await a.sync.join(code, undefined, true); await b.sync.join(code); await a.sync.run();
  assert.equal(a.store.list("gro").length, 2); assert.equal(b.store.list("gro").length, 2);
});

test("lượt hỏi không có gì mới thì không đọc kho", async (t) => {
  const { net, script } = await world(t);
  const a = phone(net.url, "Bố"), code = randomCode(16);
  await a.sync.join(code, undefined, true); await a.sync.run();
  const { read, write } = script.count;
  for (let i = 0; i < 5; i++) assert.equal(await a.sync.run(), true);
  assert.deepEqual([script.count.read, script.count.write], [read, write]);
});

test("kho đầy thì báo, không mất dữ liệu trong máy", async (t) => {
  const { net } = await world(t, { quota: 3000 });
  const a = phone(net.url, "Bố"), code = randomCode(16);
  await a.sync.join(code, undefined, true);
  a.store.write(Object.fromEntries(Array.from({ length: 40 }, (_, i) => [`ilg:${i}`, { note: "ghi chú dài ".repeat(10) }])));
  assert.equal(await a.sync.run(), false); assert.equal(a.sync.state.status, "full");
  assert.equal(a.store.list("ilg").length, 40);
});

test("hai tab trên một máy không ghi đè nhau", () => {
  const disk = memory(), a = createStore(disk), b = createStore(disk);
  a.load(); b.load();
  a.write({ "gro:1": { w: 1 } }); b.write({ "gro:2": { w: 2 } });
  const c = createStore(disk); c.load();
  assert.equal(c.list("gro").length, 2);
  a.absorb("so-cua-be", disk.getItem("so-cua-be")); assert.equal(a.list("gro").length, 2);
});

test("dấu uống hằng ngày quá 60 ngày tự bỏ", () => {
  const disk = memory(), a = createStore(disk); a.load();
  a.write({ [`tk:vitd:${addDays(today(), -61)}`]: {}, [`tk:vitd:${today()}`]: {} });
  const c = createStore(disk); c.load(); assert.equal(c.list("tk").length, 1);
});

test("đọc link mời", () => {
  const code = randomCode(16), base = "https://vidu.test/so/";
  assert.deepEqual(readInvite(inviteUrl(base, code)), { code, srv: undefined });
  const id = "AKfycb" + "x".repeat(40);
  assert.deepEqual(readInvite(inviteUrl(base, code, id, "khac")), { code, srv: id });
  assert.equal(inviteUrl(base, code, id, id).includes("&s="), false);
  assert.equal(readInvite(" " + showCode(code).toLowerCase() + " ").code, code);
  assert.equal(readInvite("https://vidu.test/"), null); assert.equal(readInvite(""), null);
});
