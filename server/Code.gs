/**
 * Kho chung của app "Sổ của bé".
 *
 * Dữ liệu nằm trong Script Properties của chính dự án này, tức là trong tài khoản Google của gia đình.
 * Ai có mã gia đình mới đọc và ghi được. Ở đây chỉ lưu dấu băm của mã, không lưu mã.
 * Script không đụng tới Drive, Gmail hay thứ gì khác nên Google không hỏi cấp quyền.
 *
 * Mỗi bản ghi là một thuộc tính: "r:" + id → JSON [số thứ tự, lúc sửa, máy, người, đã xóa, nội dung]
 * _k dấu băm của mã, _i số hiệu kho, _c số thứ tự mới nhất, _d các máy đang dùng
 */
const TICK_DAYS = 70;
const MAX_RECORD = 8800; // Google giới hạn 9 KB mỗi thuộc tính
const CODE = /^[A-Z2-9]{16}$/;

function doGet() {
  return reply({ ok: 1, app: "so-cua-be", v: 1, used: !!PropertiesService.getScriptProperties().getProperty("_k") });
}

function doPost(e) {
  let q;
  try { q = JSON.parse(e.postData.contents); } catch (err) { return reply({ ok: 0, e: "bad" }); }
  if (!q || !CODE.test(q.k || "")) return reply({ ok: 0, e: "key" });
  try {
    return reply(handle(q));
  } catch (err) {
    return reply({ ok: 0, e: /quota|storage|too large|too much|exceeded/i.test(String(err)) ? "full" : "err", m: String(err).slice(0, 200) });
  }
}

function handle(q) {
  const cache = CacheService.getScriptCache(), changes = q.ch || [], device = q.dv || {};
  const hash = digest(q.k), seen = "d:" + device.id, face = device.n + "|" + device.os;

  // Phần lớn lượt hỏi chỉ là "có gì mới không": trả lời từ bộ nhớ đệm, khỏi đọc cả kho.
  const head = JSON.parse(cache.get("head") || "null");
  if (head && head.k === hash && head.i === q.i && head.c === q.c && !changes.length && !q.nk && cache.get(seen) === face) return { ok: 1, i: head.i, c: head.c, dv: head.dv };

  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return { ok: 0, e: "busy" };
  try {
    const props = PropertiesService.getScriptProperties(), all = props.getProperties(), set = {}, mine = {};
    if (!all._k) {
      if (!q.claim) return { ok: 0, e: "new" };
      Object.assign(all, { _k: hash, _i: Utilities.getUuid().slice(0, 8), _c: "0" });
      Object.assign(set, { _k: all._k, _i: all._i, _c: all._c });
    }
    if (all._k !== hash) return { ok: 0, e: "key" };
    if (q.nk) {
      if (!CODE.test(q.nk)) return { ok: 0, e: "bad" };
      set._k = all._k = digest(q.nk);
    }

    let seq = Number(all._c) || 0;
    for (const r of changes) {
      const key = "r:" + r.id, old = all[key] && JSON.parse(all[key]);
      if (old && (old[1] > r.u || (old[1] === r.u && old[2] >= r.n))) continue; // bản trong kho mới hơn
      const value = JSON.stringify([seq + 1, r.u, r.n, r.b, r.x ? 1 : 0, r.x ? null : r.d]);
      if (Utilities.newBlob(value).getBytes().length > MAX_RECORD) return { ok: 0, e: "big", id: r.id };
      seq++;
      set[key] = all[key] = value;
      mine[key] = true;
    }
    if (Object.keys(mine).length) set._c = String(seq);

    const devices = JSON.parse(all._d || "{}"), now = Date.now();
    if (device.id && cache.get(seen) !== face) {
      devices[device.id] = [device.n, device.os, now];
      set._d = JSON.stringify(devices);
      cache.put(seen, face, 600);
    }
    if (Object.keys(set).length) {
      cache.remove("head"); // lỡ dừng giữa chừng thì lượt sau đọc lại từ kho
      props.setProperties(set);
    }
    if (Object.keys(mine).length) forgetOldTicks(props, all, now);

    const from = q.i === all._i ? q.c || 0 : 0, out = [];
    for (const key in all) {
      if (key.slice(0, 2) !== "r:" || mine[key]) continue;
      const v = JSON.parse(all[key]);
      if (v[0] > from) out.push({ id: key.slice(2), u: v[1], n: v[2], b: v[3], x: v[4], d: v[5] });
    }
    const dv = Object.keys(devices).map((id) => ({ id: id, n: devices[id][0], os: devices[id][1], at: devices[id][2] }));
    cache.put("head", JSON.stringify({ k: all._k, i: all._i, c: seq, dv: dv }), 21600);
    return { ok: 1, i: all._i, c: seq, ch: out, dv: dv };
  } finally {
    lock.releaseLock();
  }
}

// Dấu "đã uống hôm nay" chỉ giữ khoảng hai tháng, app cũng tự bỏ phần cũ hơn.
function forgetOldTicks(props, all, now) {
  const limit = new Date(now - TICK_DAYS * 864e5).toISOString().slice(0, 10);
  Object.keys(all).filter((k) => k.slice(0, 5) === "r:tk:" && k.slice(-10) < limit).slice(0, 20).forEach((k) => { props.deleteProperty(k); delete all[k]; });
}

function digest(text) {
  return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, text));
}

function reply(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
