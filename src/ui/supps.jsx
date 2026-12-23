import { book, save, openSheet, store, go } from "../app.js";
import { uid } from "../store.js";
import { addDays, fmt, fmtShort, relative } from "../lib/date.js";
import { LEVEL, SUPP_TIMELINE } from "../data/care.js";
import { deworm, vitaminA } from "../model.js";
import { Btn, Check, DateField, Facts, Icon, Line, Note, Page, Section, Sheet, TextField, dateError, useForm } from "./base.jsx";
import { openExport } from "./export.jsx";
import { calendarSheet } from "./calendar.jsx";

export const tick = (k, date, on, name) => save({ [`tk:${k}:${date}`]: on ? {} : null }, on ? `Đã uống ${name}` : "Đã bỏ đánh dấu");

export const editSupp = (k) => openSheet(<SuppForm k={k} />);
function SuppForm({ k }) {
  const m = book(), s = m.supps.find((x) => x.k === k), own = !s || s.own, old = k ? store.get("sup:" + k) : null;
  const f = useForm({ name: old?.name || "", dose: old?.dose || "", from: old?.from || (old ? "" : m.day), to: old?.to >= m.day ? old.to : "", note: old?.note || "" });
  const submit = () => {
    const v = f.v;
    if (f.check({ name: own && !v.name.trim() ? "Ghi tên loại đang dùng" : "", from: dateError(v.from, { min: m.baby.dob, need: false }), to: dateError(v.to, { min: v.from || m.baby.dob, max: null, need: false }) })) return true;
    save({ ["sup:" + (k || uid())]: { on: true, ...v } }, "Đã lưu");
  };
  return (
    <Sheet title={own ? (k ? old?.name : "Thêm loại khác") : s.t} onSave={submit} onDelete={old && (() => save({ ["sup:" + k]: null }, "Đã xóa"))}>
      {!own && <p class="soft" style="margin-bottom:16px">{s.need}. {s.d}</p>}
      <TextField label={own ? "Tên thuốc hoặc thực phẩm bổ sung" : "Nhãn hiệu"} value={f.v.name} onChange={f.set("name")} error={f.err.name} placeholder={own ? "" : "Theo tên trên hộp"} />
      <TextField label="Liều bé đang dùng" value={f.v.dose} onChange={f.set("dose")} placeholder="1 giọt mỗi sáng" hint="Mỗi nhãn hiệu một khác, làm theo tờ hướng dẫn hoặc bác sĩ." />
      <DateField label="Bắt đầu ngày" value={f.v.from} onChange={f.set("from")} min={m.baby.dob} error={f.err.from} />
      <DateField label="Dừng ngày" value={f.v.to} onChange={f.set("to")} min={f.v.from} max={null} error={f.err.to} hint="Để trống nếu chưa biết. Sau ngày này app thôi nhắc." />
      <TextField label="Ghi chú" area value={f.v.note} onChange={f.set("note")} />
    </Sheet>
  );
}

export const addRound = (kind, id) => openSheet(<RoundForm kind={kind} id={id} />);
function RoundForm({ kind, id }) {
  const m = book(), vita = kind === "vita", key = `rnd:${kind}:${id || ""}`, old = id ? store.get(key) : null;
  const guess = vita && id && !old && `${id}-01` < addDays(m.day, -31) ? `${id}-02` : m.day;
  const f = useForm({ date: old?.date || guess, note: old?.note || "" });
  const submit = () => { if (f.check({ date: dateError(f.v.date, { min: m.baby.dob }) })) return true; save({ [id ? key : `rnd:${kind}:${uid()}`]: f.v }, vita ? "Đã ghi đợt vitamin A" : "Đã ghi lần tẩy giun"); };
  return (
    <Sheet title={vita ? `Vitamin A đợt tháng ${+id.slice(5)}/${id.slice(0, 4)}` : "Tẩy giun"} onSave={submit} onDelete={old && (() => save({ [key]: null }, "Đã xóa"))}>
      <DateField label="Ngày uống" value={f.v.date} onChange={f.set("date")} min={m.baby.dob} error={f.err.date} />
      <TextField label="Ghi chú" value={f.v.note} onChange={f.set("note")} placeholder={vita ? "Uống ở trạm y tế nào" : "Tên thuốc, liều"} />
    </Sheet>
  );
}

const label = (s) => (s.own ? s.t : s.rec?.name ? `${s.t} (${s.rec.name})` : s.t);
function Daily({ s, m }) {
  const days = Array.from({ length: 14 }, (_, i) => addDays(m.day, i - 13)), n = days.filter((d) => m.ticked(s.k, d)).length;
  return (
    <div class="supp">
      <div class="row"><Check on={m.ticked(s.k)} label={label(s)} sub={s.rec.dose || s.need} onChange={(v) => tick(s.k, m.day, v, s.t)} /><button type="button" class="ib" aria-label={`Sửa ${s.t}`} onClick={() => editSupp(s.k)}><Icon n="pencil" size={20} /></button></div>
      <div class="days" role="img" aria-label={`Đã uống ${n} trên 14 ngày gần đây`}>{days.map((d) => <i key={d} class={m.ticked(s.k, d) ? "on" : ""} />)}</div><small class="soft">{n} trên 14 ngày gần đây</small>
    </div>
  );
}
function Rounds({ m }) {
  const list = vitaminA(m), w = deworm(m), shown = list.filter((r) => r.st !== "past" || r.date > addDays(m.day, -400)).slice(0, 4);
  const text = { done: (r) => `Đã uống ${fmtShort(r.rec.date)}`, due: () => "Đang trong đợt", later: (r) => relative(r.date), past: () => "Chưa ghi" };
  return (
    <>
      {shown.map((r) => <button type="button" class="row" key={r.id} onClick={() => (r.st === "later" ? calendarSheet({ date: r.date, title: "Cho bé uống vitamin A ở trạm y tế", note: "" }) : addRound("vita", r.id))}><div>Vitamin A đợt tháng {+r.id.slice(5)}/{r.id.slice(0, 4)}<small>{r.m < 12 ? "Liều 100.000 IU" : "Liều 200.000 IU"}</small></div><span class={`r ${r.st === "later" || r.st === "past" ? "quiet" : ""}`}>{text[r.st](r)}</span></button>)}
      <button type="button" class="row" onClick={() => (w.st === "later" ? calendarSheet({ date: w.due, title: "Tẩy giun cho bé", note: "" }) : addRound("worm"))}><div>Tẩy giun<small>{w.last ? `Lần gần nhất ${fmt(w.last.date)}` : "Lần đầu từ 12 tháng tuổi"}</small></div><span class={`r ${w.st === "due" ? "" : "quiet"}`}>{w.st === "due" ? "Đến lịch" : relative(w.due)}</span></button>
      {w.list.map((x) => <Line key={x.id} label="Đã tẩy giun" sub={x.note} onClick={() => addRound("worm", x.key.slice(5))}>{fmt(x.date)}</Line>)}
    </>
  );
}
export function SuppSection({ m, page }) {
  const on = m.supps.filter((s) => s.on && s.kind === "daily"), now = page.n === m.month, tl = SUPP_TIMELINE.filter((x) => x.m === page.n);
  if (!now) return tl.length ? <Section title="Vitamin">{tl.map((x) => <p key={x.t}>{x.t}</p>)}</Section> : null;
  const d = m.supps.find((s) => s.k === "vitd");
  return (
    <Section title="Vitamin và vi chất" act="Xem tất cả" onAct={() => go("supps")}>
      {on.map((s) => <div class="row" key={s.k}><Check on={m.ticked(s.k)} label={label(s)} sub={s.rec.dose || s.need} onChange={(v) => tick(s.k, m.day, v, s.t)} /></div>)}
      {!on.length && <><p>{d.t}: {d.need}</p><p class="soft">Bật theo dõi để app nhắc mỗi ngày, cả nhà cùng thấy hôm nay bé uống chưa.</p><Btn kind="soft gap-t" onClick={() => editSupp("vitd")}>Theo dõi vitamin D3</Btn></>}
    </Section>
  );
}

export function SuppsPage() {
  const m = book(), on = m.supps.filter((s) => s.on && s.kind === "daily"), off = m.supps.filter((s) => s.kind === "daily" && !s.on), n = m.age.m;
  const tl = SUPP_TIMELINE.filter((x) => x.m > n - 3);
  return (
    <Page title="Vitamin và vi chất" act="Xuất file" onAct={() => openExport("supplement")}>
      <Section title="Uống hằng ngày" act="Thêm loại khác" onAct={() => editSupp()}>
        {on.length ? on.map((s) => <Daily key={s.k} s={s} m={m} />) : <p class="soft">Chưa theo dõi loại nào. Chọn ở danh sách bên dưới.</p>}
      </Section>
      <Section title="Uống theo đợt"><Rounds m={m} /></Section>
      <Section title={`Bé ${m.month} tháng cần gì`}>
        {off.map((s) => (
          <details class="fold" key={s.k}>
            <summary><div>{s.own ? s.rec.name : s.t}<small>{s.own ? "Đã dừng" : `${LEVEL[s.lv]}${s.fits ? "" : ", chưa đúng tuổi"}`}</small></div><span class="go"><Icon n="right" size={20} /></span></summary>
            <div class="in-f">{!s.own && <><p>{s.need}</p><p class="soft gap-t">{s.d}</p></>}<Btn kind="soft gap-t" onClick={() => editSupp(s.k)}>{s.own ? "Dùng lại" : "Bé đang dùng, theo dõi"}</Btn></div>
          </details>
        ))}
        {on.filter((s) => !s.own).map((s) => <details class="fold" key={s.k}><summary><div>{s.t}<small>Đang theo dõi</small></div><span class="go"><Icon n="right" size={20} /></span></summary><div class="in-f"><p>{s.need}</p><p class="soft gap-t">{s.d}</p></div></details>)}
        <Note icon="alert">Mọi loại bổ sung chỉ dùng đúng liều trên nhãn hoặc theo bác sĩ. Uống thừa vitamin A, D, sắt có thể gây ngộ độc. Để xa tầm tay bé.</Note>
      </Section>
      {tl.length > 0 && <Section title="Theo mốc tháng"><Facts rows={tl.map((x) => [x.m === 0 ? "Sơ sinh" : `${x.m} tháng`, x.t])} /></Section>}
    </Page>
  );
}

