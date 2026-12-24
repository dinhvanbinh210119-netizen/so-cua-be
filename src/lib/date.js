// Ngày tháng lưu dạng "YYYY-MM-DD", luôn tính theo giờ Việt Nam (UTC+7).
const DAY = 864e5;
export const MONTH_DAYS = 30.4375;
const vn = (t = Date.now()) => new Date(t + 7 * 36e5).toISOString();

export const today = () => vn().slice(0, 10);
export const clock = (t) => vn(t).slice(11, 16);
export const dateOf = (t) => vn(t).slice(0, 10);

export const dayNo = (iso) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) / DAY;
export const fromDayNo = (n) => new Date(n * DAY).toISOString().slice(0, 10);
export const addDays = (iso, n) => fromDayNo(dayNo(iso) + n);
export const diffDays = (a, b) => dayNo(b) - dayNo(a);
export const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || "") && fromDayNo(dayNo(s)) === s;

// Cộng tháng theo lịch: sinh 31/1 thì tròn 1 tháng vào ngày cuối tháng 2.
export function addMonths(iso, months) {
  const whole = Math.floor(months), y = +iso.slice(0, 4), m = +iso.slice(5, 7) - 1 + whole;
  const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return fromDayNo(Date.UTC(y, m, Math.min(+iso.slice(8, 10), last)) / DAY + Math.round((months - whole) * MONTH_DAYS));
}

export function age(dob, iso) {
  let m = (+iso.slice(0, 4) - +dob.slice(0, 4)) * 12 + (+iso.slice(5, 7) - +dob.slice(5, 7));
  if (addMonths(dob, m) > iso) m--;
  return { m, d: diffDays(addMonths(dob, m), iso) };
}
export function ageText(dob, iso) {
  if (iso < dob) return "chưa sinh";
  const { m, d } = age(dob, iso);
  if (m < 1) return `${d} ngày`;
  if (m < 24) return d ? `${m} tháng ${d} ngày` : `${m} tháng`;
  return m % 12 ? `${Math.floor(m / 12)} tuổi ${m % 12} tháng` : `${m / 12} tuổi`;
}
// "11 tháng 14 ngày tuổi", dùng ở đầu trang chủ
export function ageFull(dob, iso) {
  if (iso < dob) return "chưa sinh";
  const { m, d } = age(dob, iso);
  return `${[m && `${m} tháng`, (d || !m) && `${d} ngày`].filter(Boolean).join(" ")} tuổi`;
}
// Tuổi lẻ theo tháng, dùng cho trục biểu đồ
export const ageFrac = (dob, iso) => {
  const { m, d } = age(dob, iso);
  return m + d / diffDays(addMonths(dob, m), addMonths(dob, m + 1));
};

export const fmt = (iso) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : "");
export const fmtShort = (iso) => (iso.slice(0, 4) === today().slice(0, 4) ? fmt(iso).slice(0, 5) : fmt(iso));

export function relative(iso) {
  const n = diffDays(today(), iso);
  if (n === 0) return "hôm nay";
  if (n === 1) return "ngày mai";
  if (n === -1) return "hôm qua";
  const a = Math.abs(n), t = a < 45 ? `${a} ngày` : `${Math.round(a / MONTH_DAYS)} tháng`;
  return n > 0 ? `còn ${t}` : `${t} trước`;
}
// "lúc 20:15" nếu trong hôm nay, còn lại "20:15 ngày 22/12"
export const whenText = (t) => (dateOf(t) === today() ? `lúc ${clock(t)}` : `${clock(t)} ngày ${fmtShort(dateOf(t))}`);
