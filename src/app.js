// Sổ, đồng bộ, điều hướng, bảng nhập và thông báo dùng chung cho mọi màn hình.
import { useEffect, useState } from "preact/hooks";
import { createStore } from "./store.js";
import { createSync } from "./sync.js";
import { model } from "./model.js";
import { today } from "./lib/date.js";
import { deviceName } from "./platform.js";
import { SERVER } from "./config.js";

export const store = createStore(localStorage);
store.load();

/* ---------- Thông báo ---------- */
const bell = channel(null);
let gone;
export function toast(text, o = {}) { clearTimeout(gone); bell.set({ text, ...o, id: Math.random() }); gone = setTimeout(() => bell.set(null), o.ms || (o.undo || o.act ? 7000 : 3500)); }
export const hideToast = () => bell.set(null);
export const useToast = () => bell.use();

const KIND = { gro: "cân đo", vax: "tiêm chủng", cvx: "tiêm chủng", vg: "tiêm chủng", mot: "mốc phát triển", mst: "mốc phát triển", ill: "ốm đau", ilg: "ốm đau", fod: "ăn uống", diet: "ăn uống", sup: "vitamin", tk: "vitamin", rnd: "vitamin", baby: "thông tin của bé" };
export const sync = createSync({
  store, server: SERVER, device: deviceName,
  onNews(list) {
    const others = list.filter((r) => r.n !== store.meta.dev);
    const who = [...new Set(others.map((r) => r.b || "Máy kia"))], what = [...new Set(others.map((r) => KIND[r.id.split(":")[0]]).filter(Boolean))];
    if (what.length) toast(`${who.join(", ")} vừa ghi ${what.slice(0, 3).join(", ")}`);
  },
});

/* ---------- Ghi sổ ---------- */
export function save(changes, text = "Đã lưu") {
  const undo = store.write(changes);
  sync.soon();
  if (store.error) toast("Điện thoại hết chỗ lưu. Hãy xóa bớt ảnh hoặc ứng dụng rồi thử lại.", { ms: 8000 });
  else if (text) toast(text, { undo: () => { undo(); sync.soon(0); } });
}

let cache = { v: -1, day: "", m: null };
export function book() {
  const day = today();
  if (cache.v !== store.version || cache.day !== day) cache = { v: store.version, day, m: model(store, day) };
  return cache.m;
}

/* ---------- Điều hướng: nút Back của điện thoại đi lùi đúng một màn hình ---------- */
const read = () => history.state?.so || { page: "home", p: {}, i: 0 };
const nav = channel(read());
const places = {};
export const useRoute = () => nav.use();
export const route = () => nav.get();
export function go(page, p = {}, replace) {
  const now = nav.get();
  places[now.i] = scrollY;
  const next = { page, p, i: replace ? now.i : now.i + 1 };
  history[replace ? "replaceState" : "pushState"]({ so: next }, "");
  nav.set(next); scrollTo(0, 0);
}
export const back = () => (nav.get().i > 0 ? history.back() : go("home", {}, true));
let then = null;
addEventListener("popstate", () => {
  places[nav.get().i] = scrollY;
  const r = read(), f = then;
  then = null;
  nav.set(r);
  if (f) f(); else requestAnimationFrame(() => scrollTo(0, places[r.i] || 0));
});
// Bấm thanh dưới: các trang chính luôn nằm ngay sau trang chủ, nên nút Back luôn về trang chủ rồi mới thoát.
export function tab(page) {
  const { page: now, i } = nav.get();
  if (page === now) return scrollTo({ top: 0, behavior: "smooth" });
  if (page === "home") return i > 0 ? ((places[0] = 0), history.go(-i)) : go("home", {}, true);
  if (i <= 1) return go(page, {}, i === 1);
  then = () => go(page, {}, true);
  history.go(1 - i);
}
if ("scrollRestoration" in history) history.scrollRestoration = "manual";

/* ---------- Bảng nhập ---------- */
const sheets = channel([]);
let n = 0;
export const useSheets = () => sheets.use();
export const openSheet = (el) => sheets.set([...sheets.get(), { id: ++n, el }]);
export const closeSheet = () => sheets.set(sheets.get().slice(0, -1));

/* ---------- Tiện ích ---------- */
export function channel(value) {
  const subs = new Set();
  return {
    get: () => value,
    set(v) { value = v; for (const f of [...subs]) f(); },
    use() { const [, tick] = useState(0); useEffect(() => { const f = () => tick((x) => x + 1); subs.add(f); return () => subs.delete(f); }, []); return value; },
  };
}
export function useWatch(subscribe) {
  const [, tick] = useState(0);
  useEffect(() => subscribe(() => tick((x) => x + 1)), []);
}
// Tháng tuổi đang xem trên thước dây, giữ nguyên khi chuyển trang
export const monthPick = channel(null);
