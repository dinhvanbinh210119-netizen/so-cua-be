// Sổ là một tập bản ghi { id, d, u, b, n, x, p }:
//   id "loại:khóa", d nội dung, u lúc sửa (ms, luôn tăng), b người ghi, n máy ghi, x = 1 đã xóa, p = 1 chưa gửi lên kho chung.
// Hai máy cùng sửa một bản ghi thì bản sửa sau thắng.
import { today, addDays } from "./lib/date.js";

const DATA = "so-cua-be", META = "so-cua-be:may";
export const TICK_DAYS = 60;

export const newer = (a, b) => !b || a.u > b.u || (a.u === b.u && a.n > b.n);
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const randomCode = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((x) => ALPHABET[x % 32]).join("");
export const uid = () => randomCode(10).toLowerCase();

// Dấu "đã uống hôm nay" chỉ giữ 60 ngày để sổ không phình ra.
const stale = (id) => id.startsWith("tk:") && id.slice(-10) < addDays(today(), -TICK_DAYS);

export function createStore(storage) {
  let all = new Map(), meta = {}, last = 0, version = 0, holding = 0, held = false;
  const subs = new Set();

  const read = (key, empty) => { try { return JSON.parse(storage.getItem(key)) || empty; } catch { return empty; } };
  const keep = (r) => {
    const old = all.get(r.id);
    last = Math.max(last, r.u);
    if (stale(r.id)) return false;
    if (old && old.u === r.u && old.n === r.n) { if (old.p && !r.p) delete old.p; return false; }
    if (!newer(r, old)) return false;
    all.set(r.id, r);
    return true;
  };
  function save() {
    // Tab khác có thể vừa ghi: gộp vào trước rồi mới ghi đè.
    for (const r of read(DATA, [])) keep(r);
    try { storage.setItem(DATA, JSON.stringify([...all.values()])); store.error = null; } catch (e) { store.error = e; }
  }
  function emit() {
    if (holding) { held = true; return; }
    version++;
    for (const f of [...subs]) f();
  }
  const saveMeta = () => { try { storage.setItem(META, JSON.stringify(meta)); } catch (e) { store.error = e; } };

  const store = {
    error: null,
    get version() { return version; },
    get meta() { return meta; },
    load() {
      all = new Map(); meta = read(META, {});
      for (const r of read(DATA, [])) keep(r);
      if (!meta.dev) { meta.dev = uid(); saveMeta(); }
      emit();
    },
    subscribe(f) { subs.add(f); return () => subs.delete(f); },
    // Tab khác vừa ghi
    absorb(key, value) {
      let list; try { list = JSON.parse(value || "null"); } catch { return; }
      if (key === META && list) { meta = list; emit(); }
      if (key === DATA && list) { let n = 0; for (const r of list) n += keep(r); if (n) emit(); }
      if (key === DATA && !list) { all = new Map(); emit(); }
    },

    get(id) { const r = all.get(id); return r && !r.x ? r.d : null; },
    rec(id) { const r = all.get(id); return r && !r.x ? r : null; },
    list(type) {
      const head = type + ":", out = [];
      for (const r of all.values()) if (!r.x && r.id.startsWith(head)) out.push({ ...r.d, id: r.id, key: r.id.slice(head.length), by: r.b, u: r.u });
      return out;
    },
    raw() { return [...all.values()]; },
    size() { let n = 0; for (const r of all.values()) n += !r.x; return n; },

    // Ghi một hoặc nhiều bản ghi: { id: nội dung | null }. Trả về hàm hoàn tác.
    write(changes) {
      const before = {};
      for (const [id, d] of Object.entries(changes)) {
        const old = all.get(id);
        before[id] = old && !old.x ? old.d : null;
        if (d == null && (!old || old.x)) continue;
        last = Math.max(Date.now(), last + 1);
        const r = { id, d: d == null ? null : clean(d), u: last, b: meta.who || "", n: meta.dev, p: 1 };
        if (d == null) r.x = 1;
        all.set(id, r);
      }
      save(); emit();
      return () => store.write(before);
    },

    // Nhận bản ghi từ kho chung. Trả về các bản ghi thật sự mới.
    merge(list) {
      const fresh = list.filter((r) => keep({ ...r, p: undefined }));
      if (fresh.length) { save(); emit(); }
      return fresh;
    },
    pending() { return [...all.values()].filter((r) => r.p); },
    sent(list) {
      let n = 0;
      for (const s of list) { const r = all.get(s.id); if (r && r.p && r.u === s.u) { delete r.p; n++; } }
      if (n) { save(); emit(); }
    },
    // Kho chung mới lập hoặc bị mất dữ liệu: mọi thứ kho chưa có đều phải gửi lại.
    pendAllExcept(list) {
      const have = new Map(list.map((r) => [r.id, r]));
      for (const r of all.values()) { const h = have.get(r.id); if (!h || newer(r, h)) r.p = 1; }
      // Ghi thẳng: gộp với bản cũ trong máy sẽ xóa mất dấu "chưa gửi" vừa đặt.
      try { storage.setItem(DATA, JSON.stringify([...all.values()])); } catch (e) { store.error = e; }
      emit();
    },

    setMeta(patch) { meta = { ...read(META, meta), ...patch }; for (const k in meta) if (meta[k] === undefined) delete meta[k]; saveMeta(); emit(); },
    // Gộp nhiều thay đổi vào một lần vẽ lại
    batch(f) { holding++; try { f(); } finally { holding--; if (!holding && held) { held = false; emit(); } } },
    wipe() { all = new Map(); meta = { dev: uid() }; storage.removeItem(DATA); saveMeta(); emit(); },
  };
  return store;
}

// Bỏ ô trống để bản ghi gọn
function clean(d) {
  const o = {};
  for (const [k, v] of Object.entries(d)) if (v !== undefined && v !== null && v !== "") o[k] = typeof v === "string" ? v.trim() : v;
  return o;
}
