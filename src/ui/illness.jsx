import { useState } from "preact/hooks";
import { book, save, openSheet, store, go, route, useRoute, back } from "../app.js";
import { uid } from "../store.js";
import { ageText, clock, diffDays, fmt, fmtShort, isDate } from "../lib/date.js";
import { num, parseNum } from "../lib/num.js";
import { DANGER, ILLNESSES } from "../data/care.js";
import { sinceText } from "../model.js";
import { Btn, Check, Chips, DateField, Empty, Field, Icon, Line, Note, NumField, Page, Section, Sheet, TextField, dateError, numError, useForm, useId } from "./base.jsx";
import { openExport } from "./export.jsx";

const daysOf = (x, now) => diffDays(x.start, x.end || now) + 1;
const stampText = (at) => `${at.slice(11)} ngày ${fmtShort(at.slice(0, 10))}`;
const used = (m, k) => [...new Set(m.ills.flatMap((x) => [x[k], ...x.logs.map((l) => l[k])]).filter(Boolean))].slice(0, 12);

export const addIll = (date) => openSheet(<IllForm date={date} />);
export const editIll = (id) => openSheet(<IllForm id={id} />);
function IllForm({ id, date }) {
  const m = book(), old = id ? store.get(id) : null, past = date && date < m.day;
  const f = useForm({ name: old?.name || "", start: old?.start || date || m.day, end: old?.end || (past ? date : ""), temp: num(old?.temp, 1), sym: old?.sym || "", place: old?.place || "", meds: old?.meds || "", note: old?.note || "" });
  const [over, setOver] = useState(old ? !!old.end : !!past);
  const submit = () => {
    const v = f.v, bad = f.check({ name: v.name.trim() ? "" : "Ghi tên bệnh hoặc triệu chứng chính", start: dateError(v.start, { min: m.baby.dob }), end: over ? dateError(v.end, { min: isDate(v.start) ? v.start : m.baby.dob }) : "", temp: numError(v.temp, 34, 43, "°C") });
    if (bad) return true;
    const key = id || "ill:" + uid();
    save({ [key]: { ...v, end: over ? v.end : "", temp: parseNum(v.temp) } }, "Đã lưu");
  };
  return (
    <Sheet title={id ? "Sửa lần ốm" : "Ghi lần ốm"} onSave={submit} onDelete={id && (() => { const logs = Object.fromEntries(store.list("ilg").filter((l) => l.ill === id.slice(4)).map((l) => [l.id, null])); save({ [id]: null, ...logs }, "Đã xóa lần ốm"); if (route().page === "ill") back(); })}>
      <TextField label="Bé bị gì" value={f.v.name} onChange={f.set("name")} error={f.err.name} placeholder="Sốt, ho, tiêu chảy…" />
      {!id && <div class="field"><Chips items={ILLNESSES} value={f.v.name} onPick={f.set("name")} /></div>}
      <DateField label="Bắt đầu ngày" value={f.v.start} onChange={f.set("start")} min={m.baby.dob} error={f.err.start} />
      <div class="field"><Check on={over} onChange={(v) => { setOver(v); if (v && !f.v.end) f.set("end")(m.day); }} label="Bé đã khỏi" /></div>
      {over && <DateField label="Khỏi ngày" value={f.v.end} onChange={f.set("end")} min={f.v.start} error={f.err.end} />}
      <NumField label="Nhiệt độ cao nhất" unit="°C" value={f.v.temp} onChange={f.set("temp")} error={f.err.temp} placeholder="ví dụ 38,5" />
      <TextField label="Triệu chứng" area value={f.v.sym} onChange={f.set("sym")} />
      <TextField label="Khám ở đâu, bác sĩ nói gì" value={f.v.place} onChange={f.set("place")} list={used(m, "place")} />
      <TextField label="Thuốc đã dùng" area value={f.v.meds} onChange={f.set("meds")} placeholder="Tên thuốc, liều, số ngày" />
      <TextField label="Ghi chú" area value={f.v.note} onChange={f.set("note")} />
    </Sheet>
  );
}

export const addLog = (ill, id) => openSheet(<LogForm ill={ill} id={id} />);
function LogForm({ ill, id }) {
  const m = book(), old = id ? store.get(id) : null, tid = useId(), sick = m.ills.find((x) => x.key === ill);
  const f = useForm({ date: old?.at.slice(0, 10) || m.day, time: old?.at.slice(11) || clock(), temp: num(old?.temp, 1), med: old?.med || "", note: old?.note || "" });
  const t = parseNum(f.v.temp), last = sick?.logs.find((l) => l.med && l.id !== id);
  const submit = () => {
    const v = f.v, bad = f.check({ date: dateError(v.date, { min: m.baby.dob }), time: /^\d\d:\d\d$/.test(v.time) ? "" : "Chọn giờ", temp: numError(v.temp, 34, 43, "°C") || (!v.temp && !v.med.trim() && !v.note.trim() ? "Nhập nhiệt độ, thuốc hoặc ghi chú" : "") });
    if (bad) return true;
    save({ [id || "ilg:" + uid()]: { ill, at: `${v.date}T${v.time}`, temp: t, med: v.med, note: v.note } }, "Đã ghi diễn biến");
  };
  return (
    <Sheet title="Ghi diễn biến" onSave={submit} onDelete={id && (() => save({ [id]: null }, "Đã xóa"))}>
      <NumField label="Nhiệt độ" unit="°C" value={f.v.temp} onChange={f.set("temp")} error={f.err.temp} placeholder="ví dụ 38,5" />
      {t >= 38 && m.age.m < 3 && <Note tone="red" icon="alert">Bé dưới 3 tháng tuổi sốt từ 38°C cần đi khám ngay.</Note>}
      {t >= 39 && m.age.m >= 3 && <Note tone="red" icon="alert">Bé sốt cao. Đưa đi khám nếu uống hạ sốt mà không đỡ, sốt quá 2 ngày hoặc có dấu hiệu nguy hiểm.</Note>}
      <TextField label="Thuốc vừa uống" value={f.v.med} onChange={f.set("med")} list={used(m, "med")} placeholder="Tên thuốc, liều" hint={last ? `Lần trước: ${last.med}, ${sinceText(last.at)}` : ""} />
      <div class="two"><DateField label="Ngày" value={f.v.date} onChange={f.set("date")} min={m.baby.dob} error={f.err.date} />
        <Field label="Giờ" id={tid} error={f.err.time}><input id={tid} type="time" class="in" value={f.v.time} onInput={(e) => f.set("time")(e.currentTarget.value)} /></Field></div>
      <TextField label="Ghi chú" area value={f.v.note} onChange={f.set("note")} placeholder="Ăn, ngủ, nôn, đi ngoài…" />
    </Sheet>
  );
}

const IllRow = ({ x, m }) => (
  <button type="button" class="row" onClick={() => go("ill", { id: x.id })}>
    <div>{x.name}<small>{x.end ? `${fmtShort(x.start)}${x.end !== x.start ? ` đến ${fmtShort(x.end)}` : ""}, ${daysOf(x, m.day)} ngày` : `Từ ${fmtShort(x.start)}, ngày thứ ${daysOf(x, m.day)}`}</small></div>
    <span class={`r ${x.max >= 39 ? "red" : ""}`}>{x.max ? `${num(x.max, 1)}°C` : ""}</span><span class="go"><Icon n="right" size={20} /></span>
  </button>
);
export function IllSection({ m, page }) {
  const future = page.span[0] > m.day;
  if (future) return null;
  return (
    <Section title="Ốm đau" act="Ghi lần ốm" onAct={() => addIll(page.n === m.month ? m.day : page.span[0])}>
      {page.ills.length ? page.ills.map((x) => <IllRow key={x.id} x={x} m={m} />) : <p class="soft">{page.n === m.month ? "Tháng này bé chưa ốm lần nào." : "Không ghi lần ốm nào."}</p>}
    </Section>
  );
}

const Danger = () => <details class="fold"><summary><Icon n="alert" /><div>Khi nào phải đi viện ngay</div><span class="go"><Icon n="right" size={20} /></span></summary><div class="in-f"><ul class="bul">{DANGER.map((t) => <li key={t}>{t}</li>)}</ul><a class="btn danger solid wide" href="tel:115">Gọi cấp cứu 115</a></div></details>;

export function IllsPage() {
  const m = book(), year = m.day.slice(0, 4), here = m.ills.filter((x) => x.start.slice(0, 4) === year), days = here.reduce((n, x) => n + daysOf(x, m.day), 0);
  return (
    <Page title="Ốm đau" act="Xuất file" onAct={() => openExport("illness")}>
      <div class="body"><Btn kind="main wide" icon="plus" onClick={() => addIll()}>Ghi lần ốm</Btn></div>
      {m.sick.length > 0 && <Section title="Đang ốm">{m.sick.map((x) => <div key={x.id}><IllRow x={x} m={m} /><div class="two gap-t"><Btn kind="soft" icon="thermometer" onClick={() => addLog(x.key)}>Ghi nhiệt độ</Btn><Btn onClick={() => heal(x, m)}>Bé đã khỏi</Btn></div></div>)}</Section>}
      <div class="body"><Danger /></div>
      <Section title="Các lần ốm">
        {here.length > 0 && <p class="soft">Năm {year}: {here.length} lần, tổng cộng {days} ngày.</p>}
        {m.ills.filter((x) => x.end).length ? m.ills.filter((x) => x.end).map((x) => <IllRow key={x.id} x={x} m={m} />) : <Empty>Khi bé ốm, ghi lại ngày, nhiệt độ và thuốc. Đi khám chỉ cần mở ra cho bác sĩ xem.</Empty>}
      </Section>
    </Page>
  );
}
const heal = (x, m) => save({ [x.id]: { ...store.get(x.id), end: m.day } }, "Mừng bé đã khỏe lại");

export function IllPage() {
  const m = book(), r = useRoute(), x = m.ills.find((y) => y.id === r.p.id);
  if (!x) return <Page title="Ốm đau"><div class="body"><Empty>Lần ốm này đã bị xóa.</Empty></div></Page>;
  const w = [...m.growth].reverse().find((g) => g.w), med = x.logs.find((l) => l.med);
  return (
    <Page title={x.name} act="Sửa" onAct={() => editIll(x.id)}>
      <div class="body">
        <Line label="Bắt đầu" sub={`Bé ${ageText(m.baby.dob, x.start)}`}>{fmt(x.start)}</Line>
        <Line label={x.end ? "Khỏi ngày" : "Tình trạng"}>{x.end ? fmt(x.end) : `Đang ốm, ngày thứ ${daysOf(x, m.day)}`}</Line>
        {x.max && <Line label="Nhiệt độ cao nhất">{num(x.max, 1)}°C</Line>}
        {med && !x.end && <Line label="Thuốc uống gần nhất" sub={sinceText(med.at)}>{med.med}</Line>}
        {!x.end && w && <Line label="Cân nặng gần nhất" sub={`Đo ngày ${fmt(w.date)}, để hỏi liều thuốc`}>{num(w.w)} kg</Line>}
        {[["Triệu chứng", x.sym], ["Khám ở", x.place], ["Thuốc", x.meds], ["Ghi chú", x.note]].map(([t, v]) => v && <div key={t}><h3 class="sub">{t}</h3><p class="pre">{v}</p></div>)}
        {!x.end && <div class="two gap-t"><Btn kind="main" icon="thermometer" onClick={() => addLog(x.key)}>Ghi diễn biến</Btn><Btn kind="soft" onClick={() => heal(x, m)}>Bé đã khỏi</Btn></div>}
        {!x.end && <Danger />}
      </div>
      <Section title="Diễn biến" act={x.end ? "Ghi thêm" : null} onAct={() => addLog(x.key)}>
        <TempChart logs={x.logs} />
        {x.logs.length ? x.logs.map((l) => <button type="button" class="row" key={l.id} onClick={() => addLog(x.key, l.id)}><div>{l.med || l.note || "Đo nhiệt độ"}<small>{stampText(l.at)}{l.by ? `, ${l.by} ghi` : ""}{l.med && l.note ? `. ${l.note}` : ""}</small></div><span class={`r ${l.temp >= 39 ? "red" : ""}`}>{l.temp ? `${num(l.temp, 1)}°C` : ""}</span></button>) : <p class="soft">Mỗi lần đo nhiệt độ hoặc cho uống thuốc, ghi vào đây để cả nhà cùng thấy, khỏi cho uống trùng.</p>}
      </Section>
    </Page>
  );
}
function TempChart({ logs }) {
  const l = logs.filter((x) => x.temp).reverse();
  if (l.length < 3) return null;
  const T = (x) => Date.parse(x.at + "Z"), a = T(l[0]), b = T(l[l.length - 1]) || 1, lo = Math.min(36, ...l.map((x) => x.temp)), hi = Math.max(40, ...l.map((x) => x.temp));
  const X = (x) => 34 + ((T(x) - a) / Math.max(1, b - a)) * 280, Y = (v) => 118 - ((v - lo) / (hi - lo)) * 100;
  return (
    <svg class="chart temp" viewBox="0 0 330 130" role="img" aria-label={`Nhiệt độ từ ${num(l[0].temp, 1)} đến ${num(l[l.length - 1].temp, 1)} độ, cao nhất ${num(Math.max(...l.map((x) => x.temp)), 1)} độ`}>
      {[37, 38, 39, 40].map((v) => <g key={v}><line class="grid" x1="30" x2="326" y1={Y(v)} y2={Y(v)} /><text x="24" y={Y(v) + 5} text-anchor="end">{v}</text></g>)}
      <polyline class="kid" points={l.map((x) => `${X(x)},${Y(x.temp)}`).join(" ")} />
      {l.map((x) => <circle key={x.id} class="pt" cx={X(x)} cy={Y(x.temp)} r="4.5" />)}
    </svg>
  );
}
