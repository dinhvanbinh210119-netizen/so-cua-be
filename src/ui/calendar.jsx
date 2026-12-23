// Đưa ngày hẹn vào lịch của điện thoại: Google Lịch hoặc tệp .ics (Lịch của iPhone).
import { openSheet, toast } from "../app.js";
import { addDays, fmt, today } from "../lib/date.js";
import { plain } from "../lib/num.js";
import { giveFile, isIOS } from "../platform.js";
import { uid } from "../store.js";
import { Btn, DateField, Sheet, dateError, useForm } from "./base.jsx";

const flat = (d) => d.replaceAll("-", "");
const esc = (s) => s.replace(/[\\;,]/g, "\\$&").replace(/\n/g, "\\n");
// Dòng dài hơn 75 byte phải ngắt theo chuẩn iCalendar
export function fold(line) {
  const out = []; let cur = "", n = 0;
  for (const ch of line) { const b = new TextEncoder().encode(ch).length; if (n + b > 73) { out.push(cur); cur = " "; n = 1; } cur += ch; n += b; }
  return [...out, cur].join("\r\n");
}
export const icsText = ({ date, title, note }) => ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//So cua be//VI", "CALSCALE:GREGORIAN", "BEGIN:VEVENT", `UID:${uid()}@so-cua-be`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, "")}`,
  `DTSTART;VALUE=DATE:${flat(date)}`, `DTEND;VALUE=DATE:${flat(addDays(date, 1))}`, `SUMMARY:${esc(title)}`, `DESCRIPTION:${esc(note || "")}`,
  "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${esc(title)}`, "TRIGGER:-PT15H", "END:VALARM", "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${esc(title)}`, "TRIGGER:PT7H", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].map(fold).join("\r\n") + "\r\n";
export const googleUrl = ({ date, title, note }) => `https://calendar.google.com/calendar/render?${new URLSearchParams({ action: "TEMPLATE", text: title, dates: `${flat(date)}/${flat(addDays(date, 1))}`, details: note || "" })}`;

export const calendarSheet = (e) => openSheet(<CalendarSheet e={e} />);
function CalendarSheet({ e }) {
  const f = useForm({ date: e.date }), now = today(), ev = { ...e, date: f.v.date };
  const bad = () => f.check({ date: dateError(f.v.date, { min: now, max: null }) });
  const file = async () => { if (bad()) return; const r = await giveFile(new Blob([icsText(ev)], { type: "text/calendar;charset=utf-8" }), `${plain(e.title).slice(0, 40)}.ics`); if (r === "download") toast("Đã tải tệp lịch. Mở tệp đó để thêm vào lịch."); };
  return (
    <Sheet title="Nhắc trong lịch">
      <p class="lead"><b>{e.title}</b></p>
      <DateField label="Ngày" value={f.v.date} onChange={f.set("date")} min={now} max={null} error={f.err.date} hint={`Lịch báo lúc 9 giờ sáng hôm trước và 7 giờ sáng ngày ${fmt(f.v.date).slice(0, 5)}.`} />
      <a class="btn main wide" href={googleUrl(ev)} target="_blank" rel="noopener" onClick={(x) => { if (bad()) x.preventDefault(); }}>Thêm vào Google Lịch</a>
      <Btn kind="soft wide" onClick={file}>{isIOS ? "Tệp lịch cho iPhone (.ics)" : "Tải tệp lịch (.ics)"}</Btn>
      <p class="hint">Google Lịch nhắc theo cài đặt có sẵn trong ứng dụng đó. {isIOS ? "Tệp lịch: chọn Lưu vào Tệp, rồi mở ứng dụng Tệp và chạm vào tệp để thêm vào Lịch." : "Tệp lịch: mở tệp vừa tải để thêm vào lịch của máy."}</p>
    </Sheet>
  );
}
