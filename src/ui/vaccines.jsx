import { useMemo, useState } from "preact/hooks";
import { book, save, openSheet, store, useRoute, go } from "../app.js";
import { uid } from "../store.js";
import { addDays, ageText, diffDays, fmt, fmtShort, relative } from "../lib/date.js";
import { AFTER_SHOT } from "../data/vaccines.js";
import { doseName } from "../model.js";
import { calendarSheet } from "./calendar.jsx";
import { Btn, Check, Choice, DateField, Empty, Icon, Note, Page, Section, Sheet, Stamp, Tabs, TextField, dateError, useForm } from "./base.jsx";
import { openExport } from "./export.jsx";

const SRC = { mr: "Miễn phí ở trạm y tế", dv: "Dịch vụ" };
const monthText = (d) => `tháng ${+d.slice(5, 7)}/${d.slice(0, 4)}`;
// Chữ ngắn ở bên phải mỗi mũi
export function doseBadge(x, day) {
  switch (x.st) {
    case "done": return { t: x.date ? `${x.est ? "~ " : ""}${fmtShort(x.date)}` : "Đã tiêm" };
    case "skip": return { t: "Không tiêm", c: "quiet" };
    case "plan": return x.due < day ? { t: `Hẹn ${fmtShort(x.due)}`, c: "red" } : { t: `Hẹn ${fmtShort(x.due)}` };
    case "over": return { t: "Quá tuổi", c: "quiet" };
    case "late": return { t: "Trễ", s: `từ ${fmtShort(x.due)}`, c: "red" };
    case "due": return { t: "Đến lịch", s: `từ ${fmtShort(x.due)}` };
    case "open": return { t: "Tiêm được", c: "quiet" };
    case "soon": return { t: fmtShort(x.due), s: relative(x.due) };
    case "wait": return { t: `khoảng ${monthText(x.due)}`, c: "quiet" };
    default: return { t: monthText(x.due), c: "quiet" };
  }
}
// Tên thương mại như Imojev, MMR thì ghi thêm phòng bệnh gì
export function disease(x, m) {
  const t = m.groups.find((g) => g.k === x.g)?.t || "", first = t.split(/[ ,]/)[0].toLowerCase();
  return !t || x.t.toLowerCase().includes(first) || x.t.startsWith("Bại liệt") ? "" : t;
}
export function DoseRow({ x, m }) {
  const b = doseBadge(x, m.day), d = disease(x, m), sub = x.st === "done" ? [x.brand, x.place].filter(Boolean).join(", ") : d;
  return (
    <button type="button" class="row" onClick={() => openDose(x.k)}>
      <div>{x.t}{sub && <small>{sub}</small>}</div>
      <span class={`r ${b.c || ""}`}>{b.t}{b.s && <small>{b.s}</small>}</span>
    </button>
  );
}

const places = (m) => [...new Set([...m.shots.map((x) => x.place)].filter(Boolean))];

/* ---------- Một mũi ---------- */
export const openDose = (k) => openSheet(<DoseSheet k={k} />);
function DoseSheet({ k }) {
  const m = book(), x = m.groups.flatMap((g) => g.doses).find((d) => d.k === k), old = store.get("vax:" + k), g = m.groups.find((y) => y.k === x.g), { dob } = m.baby;
  const [s, setS] = useState(old?.s || (["soon", "later", "wait"].includes(x.st) ? "plan" : "done"));
  const f = useForm({ date: old?.date || (s === "done" ? m.day : x.due), place: old?.place || "", brand: old?.brand || "", note: old?.note || "" });
  const submit = () => {
    if (s !== "skip" && f.check({ date: dateError(f.v.date, s === "plan" ? { min: m.day, max: null } : { min: dob }) })) return true;
    const same = old?.est && old.date === f.v.date;
    save({ ["vax:" + k]: s === "skip" ? { s, note: f.v.note } : { s, ...f.v, est: same ? 1 : undefined } }, s === "done" ? `Đã ghi ${x.t}` : s === "plan" ? "Đã lưu ngày hẹn" : "Đã đánh dấu không tiêm");
    if (s === "done" && f.v.date === m.day) setTimeout(afterShot, 60);
  };
  const facts = [
    x.m < 1 ? "Nên tiêm ngay sau sinh" : `Nên tiêm từ ${x.m} tháng tuổi (${fmt(x.by)})`,
    x.a && `Cách ${doseName(x.a[0])} ít nhất ${x.a[1] % 30 === 0 && x.a[1] >= 60 ? `${x.a[1] / 30} tháng` : `${x.a[1]} ngày`}`,
    x.x && `Chỉ tiêm trước ${String(x.x).replace(".", ",")} tháng tuổi`, x.n,
  ].filter(Boolean);
  const early = s === "done" && f.v.date && x.a && (() => { const p = store.get("vax:" + x.a[0]); return p?.s === "done" && p.date && diffDays(p.date, f.v.date) < x.a[1] && f.v.date >= p.date ? `Mới cách mũi trước ${diffDays(p.date, f.v.date)} ngày, lịch cần ít nhất ${x.a[1]} ngày. Hỏi lại nơi tiêm.` : f.v.date < p?.date ? "Ngày này trước cả mũi trước, xem lại." : ""; })();
  return (
    <Sheet title={x.t} onSave={submit} onDelete={old && (() => save({ ["vax:" + k]: null }, "Đã xóa ghi chép của mũi này"))}>
      <p class="soft">{g.t}. {SRC[x.src]}.</p>
      <ul class="bul" style="margin:10px 0 18px">{facts.map((t) => <li key={t}>{t}</li>)}</ul>
      <Choice label="Mũi này" value={s} onChange={(v) => { setS(v); if (v === "done" && !f.v.date) f.set("date")(m.day); if (v === "plan" && f.v.date <= m.day) f.set("date")(x.due > m.day ? x.due : addDays(m.day, 1)); }} items={[["done", "Đã tiêm"], ["plan", "Hẹn ngày"], ["skip", "Không tiêm"]]} />
      {s !== "skip" && <DateField label={s === "plan" ? "Ngày hẹn tiêm" : "Ngày tiêm"} value={f.v.date} onChange={f.set("date")} min={s === "plan" ? m.day : dob} max={s === "plan" ? null : m.day} error={f.err.date} hint={early || (old?.est && old.date === f.v.date ? "Ngày ước lượng theo lịch, sửa lại nếu nhớ ngày thật." : f.v.date >= dob && s === "done" ? `Lúc ${ageText(dob, f.v.date)}` : "")} />}
      {s !== "skip" && <TextField label="Nơi tiêm" value={f.v.place} onChange={f.set("place")} list={places(m)} placeholder="Trạm y tế, VNVC…" />}
      {s === "done" && <TextField label="Tên vắc xin, số lô" value={f.v.brand} onChange={f.set("brand")} placeholder="Ghi theo phiếu tiêm nếu có" />}
      <TextField label="Ghi chú" value={f.v.note} onChange={f.set("note")} placeholder={s === "done" ? "Phản ứng sau tiêm: sốt, sưng…" : ""} area />
      {x.st !== "done" && x.st !== "skip" && x.st !== "over" && <Btn kind="soft wide" icon="calendar" onClick={() => calendarSheet({ date: s === "plan" && f.v.date ? f.v.date : x.due > m.day ? x.due : addDays(m.day, 1), title: `Tiêm ${x.t}`, note: g.t })}>Nhắc trong lịch điện thoại</Btn>}
    </Sheet>
  );
}
const afterShot = () => openSheet(<Sheet title="Theo dõi sau tiêm"><ul class="bul">{AFTER_SHOT.map((t) => <li key={t}>{t}</li>)}</ul></Sheet>);

/* ---------- Ghi cả buổi tiêm ---------- */
export const addVisit = (date, keys = []) => openSheet(<VisitForm date={date} keys={keys} />);
function VisitForm({ date, keys }) {
  const m = book(), f = useForm({ date: date || m.day, place: places(m)[0] || "", note: "" });
  const [on, setOn] = useState(() => Object.fromEntries(keys.map((k) => [k, { brand: "" }]))), [other, setOther] = useState(""), [all, setAll] = useState(false), [none, setNone] = useState("");
  const free = m.groups.flatMap((g) => (g.on || all ? g.doses : [])).filter((x) => x.st !== "done" && x.st !== "over");
  const near = free.filter((x) => ["late", "due", "plan", "open"].includes(x.st) || (x.st === "soon" && x.due <= f.v.date)), rest = free.filter((x) => !near.includes(x));
  const pick = (k) => (v) => { setNone(""); setOn((o) => { const n = { ...o }; if (v) n[k] = { brand: "" }; else delete n[k]; return n; }); };
  const submit = () => {
    const ks = Object.keys(on);
    if (f.check({ date: dateError(f.v.date, { min: m.baby.dob }) })) return true;
    if (!ks.length && !other.trim()) { setNone("Chọn ít nhất một mũi, hoặc ghi tên ở ô vắc xin khác."); return true; }
    const d = { date: f.v.date, place: f.v.place, note: f.v.note };
    save({ ...Object.fromEntries(ks.map((k) => ["vax:" + k, { s: "done", ...d, brand: on[k].brand }])), ...(other.trim() ? { ["cvx:" + uid()]: { name: other, ...d } } : {}) }, `Đã ghi ${ks.length + (other.trim() ? 1 : 0)} mũi`);
    if (f.v.date === m.day) setTimeout(afterShot, 60);
  };
  const item = (x) => (
    <li key={x.k}>
      <Check on={!!on[x.k]} onChange={pick(x.k)} label={x.t} sub={x.st === "late" ? "Trễ" : x.st === "due" ? "Đến lịch" : x.st === "plan" ? `Hẹn ${fmtShort(x.due)}` : ""} />
      {on[x.k] && <input class="in" aria-label={`Tên vắc xin, số lô của ${x.t}`} placeholder="Tên vắc xin, số lô (nếu có)" maxLength={120} value={on[x.k].brand} onInput={(e) => { const brand = e.currentTarget.value; setOn((o) => ({ ...o, [x.k]: { brand } })); }} />}
    </li>
  );
  return (
    <Sheet title="Ghi buổi tiêm" onSave={submit}>
      <DateField label="Ngày tiêm" value={f.v.date} onChange={f.set("date")} min={m.baby.dob} error={f.err.date} />
      <TextField label="Nơi tiêm" value={f.v.place} onChange={f.set("place")} list={places(m)} placeholder="Trạm y tế, VNVC…" />
      <fieldset class="field"><legend>Các mũi đã tiêm hôm đó</legend>
        {near.length > 0 && <ul class="picks">{near.map(item)}</ul>}
        {all || !near.length ? <ul class="picks">{rest.map(item)}</ul> : <button type="button" class="link" onClick={() => setAll(true)}>Hiện mọi mũi khác</button>}
        {none && <p class="err" role="alert">{none}</p>}
      </fieldset>
      <TextField label="Vắc xin khác không có trong danh sách" value={other} onChange={(v) => { setNone(""); setOther(v); }} />
      <TextField label="Ghi chú" area value={f.v.note} onChange={f.set("note")} placeholder="Phản ứng sau tiêm, lời dặn của bác sĩ…" />
    </Sheet>
  );
}

/* ---------- Ghi nhanh các mũi cũ ---------- */
export const openFill = () => openSheet(<FillForm />);
export function FillList({ m, on, setOn }) {
  const list = useMemo(() => m.unfilled, []);
  const all = list.every((x) => on[x.k]);
  const toggle = (x, v) => setOn((o) => { const n = { ...o }; if (v) n[x.k] = { date: x.by, est: 1 }; else delete n[x.k]; return n; });
  return (
    <>
      <button type="button" class="link" onClick={() => setOn(all ? {} : Object.fromEntries(list.map((x) => [x.k, on[x.k] || { date: x.by, est: 1 }])))}>{all ? "Bỏ chọn hết" : "Chọn hết"}</button>
      <ul class="picks">{list.map((x) => (
        <li key={x.k}>
          <Check on={!!on[x.k]} onChange={(v) => toggle(x, v)} label={x.t} sub={on[x.k] ? "" : `Lịch: ${x.m < 1 ? "sau sinh" : `${Math.floor(x.m)} tháng`}`} />
          {on[x.k] && <input type="date" class="in" aria-label={`Ngày tiêm ${x.t}`} min={m.baby.dob} max={m.day} value={on[x.k].date} onInput={(e) => { const date = e.currentTarget.value; setOn((o) => ({ ...o, [x.k]: { date, est: date === x.by ? o[x.k].est : undefined } })); }} />}
        </li>
      ))}</ul>
    </>
  );
}
export const fillChanges = (on, m) => Object.fromEntries(Object.entries(on).filter(([, v]) => !v.date || (v.date >= m.baby.dob && v.date <= m.day)).map(([k, v]) => ["vax:" + k, { s: "done", date: v.date, est: v.date ? v.est : undefined }]));
function FillForm() {
  const m = book(), [on, setOn] = useState({}), n = Object.keys(on).length;
  return (
    <Sheet title="Các mũi đã tiêm" saveText={n ? `Lưu ${n} mũi` : "Lưu"} onSave={() => { if (n) save(fillChanges(on, m), `Đã ghi ${n} mũi`); }}>
      <p class="lead">Mở phiếu hoặc sổ tiêm ra, đánh dấu những mũi bé đã tiêm.</p>
      <p class="soft">Ngày điền sẵn là ngày theo lịch, sửa lại cho đúng nếu có phiếu.</p>
      <FillList m={m} on={on} setOn={setOn} />
    </Sheet>
  );
}

/* ---------- Trên trang tháng ---------- */
export function VaccineSection({ m, page }) {
  const { doses, shots } = page, now = page.n === m.month, future = page.span[0] > m.day;
  const old = m.tasks.some((x) => x.k === "fill");
  const list = now && old ? doses.filter((x) => !["late"].includes(x.st)) : doses;
  if (!list.length && !shots.length) return <Section title="Tiêm chủng" act="Xem lịch" onAct={() => go("vaccines")}><p class="soft">{future || now ? "Không có mũi nào đến lịch." : "Không ghi mũi nào trong tháng này."}</p></Section>;
  return (
    <Section title="Tiêm chủng" act={future ? "Xem lịch" : "Ghi buổi tiêm"} onAct={() => (future ? go("vaccines") : addVisit(page.span[1] < m.day ? page.span[0] : m.day))}>
      {shots.map((x) => <ShotRow key={x.id || x.k} x={x} />)}
      {list.map((x) => <DoseRow key={x.k} x={x} m={m} />)}
    </Section>
  );
}
function ShotRow({ x, plain }) {
  return (
    <button type="button" class="row" onClick={() => openSheet(x.custom ? <CustomSheet id={x.id} /> : <DoseSheet k={x.k} />)}>
      <div>{x.t}{(x.brand || x.place) && <small>{[x.brand, x.place].filter(Boolean).join(", ")}</small>}</div>
      <Stamp date={plain ? (x.est ? "ước lượng" : "") : x.date ? `${x.est ? "~" : ""}${fmt(x.date)}` : ""}>Đã tiêm</Stamp>
    </button>
  );
}
function CustomSheet({ id }) {
  const m = book(), old = store.get(id), f = useForm({ name: old.name, date: old.date || m.day, place: old.place || "", note: old.note || "" });
  const submit = () => { if (f.check({ name: f.v.name.trim() ? "" : "Ghi tên vắc xin", date: dateError(f.v.date, { min: m.baby.dob }) })) return true; save({ [id]: f.v }); };
  return (
    <Sheet title="Vắc xin khác" onSave={submit} onDelete={() => save({ [id]: null }, "Đã xóa")}>
      <TextField label="Tên vắc xin" value={f.v.name} onChange={f.set("name")} error={f.err.name} />
      <DateField label="Ngày tiêm" value={f.v.date} onChange={f.set("date")} min={m.baby.dob} error={f.err.date} />
      <TextField label="Nơi tiêm" value={f.v.place} onChange={f.set("place")} list={places(m)} />
      <TextField label="Ghi chú" area value={f.v.note} onChange={f.set("note")} />
    </Sheet>
  );
}

/* ---------- Trang tiêm chủng ---------- */
export function VaccinesPage() {
  const m = book(), r = useRoute(), [tab, setTab] = useState(r.p.tab || "next");
  return (
    <Page title="Tiêm chủng" act="Xuất file" onAct={() => openExport("vaccine")}>
      <Tabs label="Cách xem" value={tab} onChange={setTab} items={[["next", "Sắp tới"], ["group", "Theo bệnh"], ["done", "Đã tiêm"]]} />
      {tab === "next" ? <Upcoming m={m} /> : tab === "group" ? <Groups m={m} /> : <Done m={m} />}
    </Page>
  );
}
function Upcoming({ m }) {
  const old = m.tasks.some((x) => x.k === "fill"), list = m.doses.filter((x) => !["done", "skip", "over", "open"].includes(x.st));
  const late = list.filter((x) => x.st === "late"), now = list.filter((x) => x.st === "due" || x.st === "plan"), rest = list.filter((x) => ["soon", "later", "wait"].includes(x.st) && x.due > m.day).sort((a, b) => (a.due < b.due ? -1 : 1));
  const near = rest.filter((x) => diffDays(m.day, x.due) <= 60), far = rest.filter((x) => !near.includes(x)), open = m.doses.filter((x) => x.st === "open"), over = m.doses.filter((x) => x.st === "over");
  return (
    <>
      <div class="body"><Btn kind="main wide" icon="plus" onClick={() => addVisit()}>Ghi buổi tiêm</Btn>
        {old && <Note icon="syringe"><p>Sổ mới nên chưa biết bé đã tiêm những gì. Đánh dấu một lượt để lịch tính đúng.</p><Btn kind="soft small gap-t" onClick={openFill}>Đánh dấu mũi đã tiêm</Btn></Note>}</div>
      {!old && late.length > 0 && <Section title="Đã trễ"><p class="soft">Tiêm trễ vẫn tiêm bù được, phần lớn không phải tiêm lại từ đầu.</p>{late.map((x) => <DoseRow key={x.k} x={x} m={m} />)}</Section>}
      {now.length > 0 && <Section title={now.some((x) => x.st === "plan") ? "Đến lịch, đã hẹn" : "Đến lịch"}>{now.map((x) => <DoseRow key={x.k} x={x} m={m} />)}</Section>}
      {near.length > 0 && <Section title="Hai tháng tới">{near.map((x) => <DoseRow key={x.k} x={x} m={m} />)}</Section>}
      {far.length > 0 && <Section title="Sau này">{far.map((x) => <DoseRow key={x.k} x={x} m={m} />)}</Section>}
      {open.length > 0 && <Section title="Tiêm lúc nào cũng được">{open.map((x) => <DoseRow key={x.k} x={x} m={m} />)}</Section>}
      {over.length > 0 && <Section title="Đã quá tuổi tiêm"><p class="soft">Bé lớn hơn tuổi cho phép nên không cần tiêm nữa. Nếu bé đã tiêm rồi thì chạm vào để ghi lại.</p>{over.map((x) => <DoseRow key={x.k} x={x} m={m} />)}</Section>}
      <p class="body soft">Ngày tính từ ngày sinh và ngày tiêm mũi trước. Lịch thật do nơi tiêm quyết định sau khi khám cho bé.</p>
    </>
  );
}
function Groups({ m }) {
  const on = m.groups.filter((g) => g.on), off = m.groups.filter((g) => !g.on);
  return (
    <>
      <div class="body">{on.map((g) => <Group key={g.k} g={g} m={m} />)}</div>
      {off.length > 0 && <Section title="Chưa theo dõi"><p class="soft">Bật nếu gia đình định tiêm cho bé.</p>{off.map((g) => <div class="row" key={g.k}><div>{g.t}<small>{g.plan.t}{g.plan.src === "dv" ? "" : ", miễn phí"}</small></div><Btn kind="soft small" onClick={() => save({ ["vg:" + g.k]: { ...store.get("vg:" + g.k), on: true } }, `Đã thêm ${g.t}`)}>Theo dõi</Btn></div>)}</Section>}
    </>
  );
}
function Group({ g, m }) {
  const pip = (x) => ({ done: "done", late: "late", skip: "skip", over: "skip" }[x.st] || "");
  return (
    <details class="fold">
      <summary><div>{g.t}<small>{g.s || g.plan.t}</small></div><span class="pips" role="img" aria-label={`Đã tiêm ${g.done} trên ${g.doses.length} mũi`}>{g.doses.map((x) => <i key={x.k} class={pip(x)} />)}</span><span class="go"><Icon n="right" size={20} /></span></summary>
      <div class="in-f">
        {g.plans.length > 1 && <Choice label="Cách tiêm" value={g.plan.k} onChange={(plan) => save({ ["vg:" + g.k]: { ...store.get("vg:" + g.k), plan } }, "Đã đổi cách tiêm")} items={g.plans.map((p) => [p.k, p.t, SRC[p.src]])} />}
        {g.doses.map((x) => <DoseRow key={x.k} x={x} m={m} />)}
        {g.note && <p class="soft gap-t">{g.note}</p>}
        {!g.doses.some((x) => x.st0) && <button type="button" class="link quiet" onClick={() => save({ ["vg:" + g.k]: { ...store.get("vg:" + g.k), on: false } }, `Đã bỏ theo dõi ${g.t}`)}>Không theo dõi nhóm này</button>}
      </div>
    </details>
  );
}
function Done({ m }) {
  const days = {};
  for (const x of m.shots) (days[x.date || ""] ||= []).push(x);
  const keys = Object.keys(days);
  return (
    <>
      <div class="body"><div class="two"><Btn kind="main" icon="plus" onClick={() => addVisit()}>Ghi buổi tiêm</Btn><Btn kind="soft" onClick={openFill}>Ghi nhiều mũi cũ</Btn></div></div>
      {!keys.length && <div class="body"><Empty>Chưa ghi mũi nào.</Empty></div>}
      {keys.map((d) => <Section key={d} title={d ? fmt(d) : "Không rõ ngày"}>{d && <p class="soft">{d === m.baby.dob ? "Lúc sinh" : `Bé ${ageText(m.baby.dob, d)}`}</p>}{days[d].map((x) => <ShotRow key={x.id || x.k} x={x} plain />)}</Section>)}
    </>
  );
}

