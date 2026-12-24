import { createContext } from "preact";
import { useContext, useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import { ICONS } from "./icons.js";
import { useSheets, closeSheet, openSheet, useToast, hideToast, back, useRoute } from "../app.js";
import { today, fmt, isDate } from "../lib/date.js";
import { parseNum } from "../lib/num.js";

export const Icon = ({ n, size = 22 }) => <span class="ic" style={`width:${size}px;height:${size}px`} aria-hidden="true" dangerouslySetInnerHTML={{ __html: ICONS[n] }} />;

export const Btn = ({ kind = "", icon, children, ...p }) => <button type="button" class={`btn ${kind}`} {...p}>{icon && <Icon n={icon} size={20} />}<span>{children}</span></button>;

// Dòng kẻ chấm như tờ khai: nhãn ........ giá trị
export const Line = ({ label, sub, children, onClick, tone }) => {
  const body = <><span class="line-l">{label}</span><span class="dots" /><span class={`line-v ${tone || ""}`}>{children}</span>{sub && <span class={`line-s ${tone || ""}`}>{sub}</span>}</>;
  return onClick ? <button type="button" class="line tap" onClick={onClick}>{body}</button> : <div class="line">{body}</div>;
};

// Bảng thông tin tra cứu: nhãn bên trái, nội dung bên phải
export const Facts = ({ rows }) => <dl class="facts">{rows.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}</dl>;

export const Section = ({ title, act, onAct, children, id }) => (
  <section class="sec" id={id}>
    <div class="sec-h"><h2>{title}</h2>{act && <button type="button" class="link" onClick={onAct}>{act}</button>}</div>
    {children}
  </section>
);

// Trang con có nút quay lại
export function Page({ title, act, onAct, children }) {
  const r = useRoute();
  return (
    <main class="page">
      <header class="bar">
        {r.i > 0 || !["month", "growth", "vaccines"].includes(r.page) ? <button type="button" class="ib" aria-label="Quay lại" onClick={back}><Icon n="left" size={26} /></button> : <span class="ib-gap" />}
        <h1>{title}</h1>
        {act ? <button type="button" class="link" onClick={onAct}>{act}</button> : <span class="ib" />}
      </header>
      {children}
    </main>
  );
}

export const Empty = ({ children, act, onAct }) => <div class="empty"><p>{children}</p>{act && <Btn kind="soft" onClick={onAct}>{act}</Btn>}</div>;
export const Note = ({ children, tone = "", icon = "info" }) => <div class={`note ${tone}`}><Icon n={icon} size={20} /><div>{children}</div></div>;

export const Tabs = ({ value, items, onChange, label }) => (
  <div class="tabs" role="tablist" aria-label={label}>
    {items.map(([k, t]) => <button type="button" role="tab" key={k} aria-selected={k === value} onClick={() => onChange(k)}>{t}</button>)}
  </div>
);

export function Check({ on, onChange, label, sub, disabled }) {
  return (
    <label class="check">
      <input type="checkbox" checked={on} disabled={disabled} onChange={(e) => onChange(e.currentTarget.checked)} />
      <span class="box"><Icon n="check" size={18} /></span>
      <span class="check-t"><b>{label}</b>{sub && <small>{sub}</small>}</span>
    </label>
  );
}

// Dấu mộc
export const Stamp = ({ children, date }) => <span class="stamp">{children}{date && <i>{date}</i>}</span>;

/* ---------- Bảng nhập ---------- */
const SheetLeave = createContext(() => {});
export function Sheets() {
  const list = useSheets();
  useEffect(() => { document.documentElement.classList.toggle("locked", list.length > 0); }, [list.length]);
  return list.map((s) => <Dialog key={s.id}>{s.el}</Dialog>);
}
function Dialog({ children }) {
  const ref = useRef(), dirty = useRef(false);
  useLayoutEffect(() => { const d = ref.current; d.showModal(); return () => { if (d.open) d.close(); }; }, []);
  const [ask, setAsk] = useState(false);
  const leave = () => { if (dirty.current && !ask) setAsk(true); else closeSheet(); };
  return (
    <dialog ref={ref} class="sheet" onInput={() => { dirty.current = true; }} onCancel={(e) => { e.preventDefault(); leave(); }} onClose={() => { if (ref.current) closeSheet(); }}
      onClick={(e) => { if (e.target === e.currentTarget) leave(); }}>
      <SheetLeave.Provider value={leave}>{children}</SheetLeave.Provider>
      {ask && <div class="leave" role="alertdialog" aria-label="Bỏ những gì vừa nhập?"><p>Bỏ những gì vừa nhập?</p><Btn onClick={() => setAsk(false)}>Nhập tiếp</Btn><Btn kind="danger" onClick={closeSheet}>Bỏ</Btn></div>}
    </dialog>
  );
}
export function Sheet({ title, onSave, saveText = "Lưu", onDelete, children }) {
  const leave = useContext(SheetLeave), body = useRef();
  const submit = (e) => { e.preventDefault(); const bad = onSave?.(); if (bad) { const el = body.current.querySelector("[aria-invalid=true]"); el?.focus(); el?.scrollIntoView({ block: "center" }); return; } closeSheet(); };
  return (
    <form class="sheet-in" onSubmit={submit} noValidate>
      <header class="sheet-h">
        <button type="button" class="link quiet" onClick={leave}>{onSave ? "Hủy" : "Đóng"}</button>
        <h2 tabIndex={-1} autoFocus>{title}</h2>
        {onSave ? <button class="link strong">{saveText}</button> : <span class="gap" />}
      </header>
      <div class="sheet-b" ref={body}>
        {children}
        {onSave && <button class="btn main wide"><span>{saveText}</span></button>}
        {onDelete && <Btn kind="danger wide" icon="trash" onClick={() => { onDelete(); closeSheet(); }}>Xóa</Btn>}
      </div>
    </form>
  );
}
export function confirmSheet({ title, text, yes, onYes, danger = true }) {
  openSheet(<Sheet title={title}><p class="lead">{text}</p><Btn kind={danger ? "danger solid wide" : "main wide"} onClick={() => { closeSheet(); onYes(); }}>{yes}</Btn></Sheet>);
}

/* ---------- Ô nhập ---------- */
let fid = 0;
export const useId = () => useState(() => `f${++fid}`)[0];

export function Field({ label, hint, error, children, id }) {
  return <div class="field"><label for={id}>{label}</label>{children}{error ? <p class="err" id={`${id}-e`}>{error}</p> : hint && <p class="hint">{hint}</p>}</div>;
}
export function TextField({ label, value, onChange, hint, error, list, area, ...p }) {
  const id = useId(), T = area ? "textarea" : "input";
  return (
    <Field label={label} hint={hint} error={error} id={id}>
      <T id={id} class="in" value={value ?? ""} maxLength={area ? 1500 : 160} rows={area ? 3 : undefined} autocomplete="off" aria-invalid={!!error} aria-describedby={error ? `${id}-e` : undefined} list={list?.length ? `${id}-l` : undefined} onInput={(e) => onChange(e.currentTarget.value)} {...p} />
      {list?.length > 0 && <datalist id={`${id}-l`}>{list.map((x) => <option key={x} value={x} />)}</datalist>}
    </Field>
  );
}
export function NumField({ label, value, onChange, unit, hint, error, ...p }) {
  const id = useId();
  return (
    <Field label={label} hint={hint} error={error} id={id}>
      <span class="in-u"><input id={id} class="in num" inputMode="decimal" autocomplete="off" maxLength={7} value={value ?? ""} aria-invalid={!!error} aria-describedby={error ? `${id}-e` : undefined} onInput={(e) => onChange(e.currentTarget.value)} {...p} /><span class="unit">{unit}</span></span>
    </Field>
  );
}
// Máy để tiếng Anh Mỹ hiện tháng trước ngày sau, dễ nhầm nên ghi thêm ngày kiểu Việt Nam
const MONTH_FIRST = new Date(2000, 11, 31).toLocaleDateString().startsWith("12");
export function DateField({ label, value, onChange, hint, error, min, max = today(), ...p }) {
  const id = useId(), say = MONTH_FIRST && isDate(value) ? `Ngày ${fmt(value)}` : "";
  return (
    <Field label={label} hint={[say, hint].filter(Boolean).join(". ")} error={error} id={id}>
      <input id={id} type="date" class="in" value={value || ""} min={min} max={max || undefined} aria-invalid={!!error} aria-describedby={error ? `${id}-e` : undefined} onInput={(e) => onChange(e.currentTarget.value)} {...p} />
    </Field>
  );
}
export function Choice({ label, value, items, onChange, hint }) {
  const id = useId();
  return (
    <fieldset class="field choice"><legend>{label}</legend>
      <div class={`opts${items.length === 3 && items.every((x) => !x[2] && x[1].length < 12) ? " three" : ""}`}>{items.map(([k, t, d]) => <label key={k} class={value === k ? "on" : ""}><input type="radio" name={id} checked={value === k} onChange={() => onChange(k)} /><b>{t}</b>{d && <small>{d}</small>}</label>)}</div>
      {hint && <p class="hint">{hint}</p>}
    </fieldset>
  );
}
export const Chips = ({ items, value, onPick }) => <div class="chips">{items.map((x) => <button type="button" key={x} class={value === x ? "chip on" : "chip"} aria-pressed={value === x} onClick={() => onPick(x)}>{x}</button>)}</div>;

// Trạng thái biểu mẫu: giá trị, hàm đổi, báo lỗi
export function useForm(init) {
  const [v, setV] = useState(init), [err, setErr] = useState({});
  const set = (k) => (x) => { setV((o) => ({ ...o, [k]: x })); setErr((e) => (e[k] ? { ...e, [k]: null } : e)); };
  // rules: { trường: câu báo lỗi hoặc rỗng }. Trả về true nếu có lỗi.
  const check = (rules) => { const bad = Object.fromEntries(Object.entries(rules).filter(([, t]) => t)); setErr(bad); return Object.keys(bad).length > 0; };
  return { v, set, err, check, setV };
}
export const dateError = (d, { min, max = today(), need = true } = {}) => (!d ? (need ? "Chọn ngày" : "") : !isDate(d) ? "Ngày chưa đúng" : min && d < min ? `Phải từ ngày ${fmt(min)} trở đi` : max && d > max ? `Ngày này chưa tới` : "");
export const numError = (s, lo, hi, unit) => { if (s === "" || s == null) return ""; const n = parseNum(s); return n == null ? "Chỉ nhập số, ví dụ 8,9" : n < lo || n > hi ? `Phải trong khoảng ${lo}–${hi} ${unit}` : ""; };

export function Toast() {
  const t = useToast();
  return <div class="toast-w" role="status" aria-live="polite">{t && <div class="toast" key={t.id}><span>{t.text}</span>{t.undo && <button type="button" onClick={() => { hideToast(); t.undo(); }}>Hoàn tác</button>}{t.act && <button type="button" onClick={() => { hideToast(); t.act[1](); }}>{t.act[0]}</button>}</div>}</div>;
}
