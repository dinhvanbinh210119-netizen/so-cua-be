// Gói ZIP không nén, đủ cho file .xlsx và .docx.
const TABLE = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc32 = (b) => { let c = ~0; for (const x of b) c = TABLE[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0; };
const le = (size, v) => Array.from({ length: size }, (_, i) => Math.floor(v / 2 ** (8 * i)) & 255);

// files: { đường dẫn: chuỗi | Uint8Array }
export function zip(files, when = new Date()) {
  const time = (when.getHours() << 11) | (when.getMinutes() << 5) | (when.getSeconds() >> 1), date = ((when.getFullYear() - 1980) << 9) | ((when.getMonth() + 1) << 5) | when.getDate();
  const enc = new TextEncoder(), parts = [], central = [];
  let at = 0;
  for (const [path, body] of Object.entries(files)) {
    const name = enc.encode(path), data = typeof body === "string" ? enc.encode(body) : body, crc = crc32(data);
    const head = [...le(2, 20), ...le(2, 0x800), ...le(2, 0), ...le(2, time), ...le(2, date), ...le(4, crc), ...le(4, data.length), ...le(4, data.length), ...le(2, name.length), ...le(2, 0)];
    parts.push(Uint8Array.from([0x50, 0x4b, 3, 4, ...head]), name, data);
    central.push(Uint8Array.from([0x50, 0x4b, 1, 2, ...le(2, 20), ...head, ...le(2, 0), ...le(2, 0), ...le(2, 0), ...le(4, 0), ...le(4, at)]), name);
    at += 30 + name.length + data.length;
  }
  const size = central.reduce((n, p) => n + p.length, 0), count = Object.keys(files).length;
  return [...parts, ...central, Uint8Array.from([0x50, 0x4b, 5, 6, ...le(4, 0), ...le(2, count), ...le(2, count), ...le(4, size), ...le(4, at), ...le(2, 0)])];
}
// Ký tự điều khiển làm Word và Excel báo file hỏng nên phải bỏ
export const xml = (s) => String(s ?? "").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
export const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
