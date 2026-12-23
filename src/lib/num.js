// Người Việt gõ "8,9", bàn phím nước ngoài gõ "8.9": nhận cả hai.
export function parseNum(s) {
  const t = String(s ?? "").trim().replace(/\s/g, "").replace(",", ".");
  if (!/^\d+(\.\d+)?$/.test(t)) return null;
  return +t;
}
export const num = (n, max = 2) => (n == null ? "" : String(+(+n).toFixed(max)).replace(".", ","));
export const signed = (n, max = 1) => (n > 0 ? "+" : n < 0 ? "−" : "") + num(Math.abs(n), max);
// Tên file không dấu, để máy nào cũng lưu và gửi được
export const plain = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "");
