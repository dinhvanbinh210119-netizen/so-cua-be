import { useLayoutEffect, useRef, useState } from "preact/hooks";
import { book, save, openSheet, store, sync, toast, go } from "../app.js";
import { ageText, dateOf, fmt, today } from "../lib/date.js";
import { num, parseNum } from "../lib/num.js";
import { makeBackup, readBackup } from "../lib/backup.js";
import { MODES } from "../data/vaccines.js";
import { SOURCES } from "../data/care.js";
import { giveFile, installed, isPhone } from "../platform.js";
import { BUILD } from "../config.js";
import { Btn, Choice, DateField, Icon, Line, NumField, Page, Section, Sheet, TextField, confirmSheet, dateError, numError, useForm } from "./base.jsx";

/* ---------- Thông tin bé ---------- */
export function useBabyForm() {
  const old = store.get("baby"), birth = store.get("gro:birth");
  const f = useForm({ name: old?.name || "", dob: old?.dob || "", sex: old?.sex || "", mode: old?.mode || "", w: num(birth?.w), l: num(birth?.l, 1) });
  const check = () => f.check({ name: f.v.name.trim() ? "" : "Ghi tên ở nhà hoặc tên khai sinh của bé", dob: dateError(f.v.dob, { min: "2015-01-01" }), sex: f.v.sex ? "" : "Chọn bé trai hoặc bé gái để so đúng chuẩn", mode: f.v.mode ? "" : "Chọn một nơi, đổi lại lúc nào cũng được", w: numError(f.v.w, 0.5, 7, "kg"), l: numError(f.v.l, 25, 65, "cm") });
  const changes = () => { const w = parseNum(f.v.w), l = parseNum(f.v.l); return { baby: { name: f.v.name, dob: f.v.dob, sex: f.v.sex, mode: f.v.mode }, ...(w || l || birth ? { "gro:birth": w || l ? { ...birth, date: f.v.dob, w, l } : null } : {}) }; };
  return { f, check, changes };
}
export function BabyFields({ f }) {
  return (
    <>
      <TextField label="Tên bé" value={f.v.name} onChange={f.set("name")} error={f.err.name} maxLength={40} autocapitalize="words" />
      <DateField label="Ngày sinh" value={f.v.dob} onChange={f.set("dob")} min="2015-01-01" error={f.err.dob} hint={f.v.dob && f.v.dob <= today() ? `Hôm nay bé ${ageText(f.v.dob, today())}` : ""} />
      <Choice label="Bé là" value={f.v.sex} onChange={f.set("sex")} items={[["male", "Bé trai"], ["female", "Bé gái"]]} />
      {f.err.sex && <p class="err up">{f.err.sex}</p>}
      <Choice label="Tiêm chủng chủ yếu ở đâu" value={f.v.mode} onChange={f.set("mode")} items={Object.entries(MODES).map(([k, v]) => [k, v.t, v.d])} hint="Để app dựng sẵn lịch. Nhà tiêm cả hai nơi thì chọn nơi tiêm nhiều hơn, từng mũi vẫn đổi được." />
      {f.err.mode && <p class="err up">{f.err.mode}</p>}
      <div class="two"><NumField label="Cân lúc sinh" unit="kg" value={f.v.w} onChange={f.set("w")} error={f.err.w} placeholder="ví dụ 3,2" /><NumField label="Dài lúc sinh" unit="cm" value={f.v.l} onChange={f.set("l")} error={f.err.l} placeholder="ví dụ 50" /></div>
    </>
  );
}
function BabySheet() {
  const { f, check, changes } = useBabyForm();
  return <Sheet title="Thông tin bé" onSave={() => { if (check()) return true; save(changes(), "Đã lưu thông tin bé"); }}><BabyFields f={f} /></Sheet>;
}
export const editBaby = () => openSheet(<BabySheet />);

/* ---------- Người ghi ---------- */
export function WhoPick({ value, onPick }) {
  const known = ["Bố", "Mẹ"], [other, setOther] = useState(value && !known.includes(value) ? value : null);
  return (
    <>
      <Choice label="Ai dùng máy này?" value={other != null ? "x" : value} onChange={(v) => { if (v === "x") { setOther(""); onPick(""); } else { setOther(null); onPick(v); } }} items={[["Bố", "Bố"], ["Mẹ", "Mẹ"], ["x", "Người khác"]]} hint="Mỗi mục ghi trong sổ sẽ kèm tên người ghi." />
      {other != null && <TextField label="Tên gọi" value={other} onChange={(v) => { setOther(v); onPick(v.trim()); }} maxLength={20} placeholder="Bà ngoại" />}
    </>
  );
}
function WhoSheet() {
  const [who, setWho] = useState(store.meta.who || "");
  return <Sheet title="Người ghi" onSave={() => { if (!who) return true; store.setMeta({ who }); sync.run(); toast("Đã lưu"); }}><WhoPick value={who} onPick={setWho} /></Sheet>;
}

/* ---------- Giao diện ---------- */
let bar = "--paper";
export function applyTheme() {
  const t = store.meta.theme || "auto", dark = t === "dark" || (t === "auto" && matchMedia("(prefers-color-scheme: dark)").matches), root = document.documentElement;
  root.dataset.theme = dark ? "dark" : "light";
  document.querySelector("meta[name=theme-color]").content = getComputedStyle(root).getPropertyValue(bar).trim();
}
// Thanh giờ và pin của điện thoại ăn theo màu ở đầu trang đang mở
export const useBarColor = (name) => useLayoutEffect(() => { bar = name; applyTheme(); return () => { bar = "--paper"; applyTheme(); }; }, []);
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", applyTheme);

/* ---------- Sao lưu ---------- */
export async function backup() {
  const r = await giveFile(new Blob([makeBackup(store)], { type: "application/json" }), `so-cua-be-sao-luu-${today()}.json`);
  if (r === "cancel") return;
  store.setMeta({ backup: Date.now() });
  toast(r === "download" ? "Đã tải file sao lưu về máy" : "Đã xuất file sao lưu");
}
export function RestoreButton({ kind = "soft wide", children = "Khôi phục từ file sao lưu", onDone }) {
  const input = useRef();
  const read = async (e) => {
    const file = e.currentTarget.files[0]; e.currentTarget.value = "";
    if (!file) return;
    try {
      const data = readBackup(await file.text()), n = Object.keys(data).length;
      const apply = () => { save(data, `Đã nhập ${n} mục từ file`); onDone?.(); };
      if (store.size() > 1) confirmSheet({ title: "Khôi phục", text: `File có ${n} mục. Mục trùng sẽ lấy theo file, các mục khác trong sổ giữ nguyên.`, yes: "Khôi phục", danger: false, onYes: apply }); else apply();
    } catch (x) { toast(x.message, { ms: 6000 }); }
  };
  return <><Btn kind={kind} icon="refresh" onClick={() => input.current.click()}>{children}</Btn><input ref={input} type="file" accept=".json,application/json,text/plain" hidden onChange={read} /></>;
}

export function SettingsPage() {
  const m = book(), { meta } = store, b = m.baby;
  const [theme, setTheme] = useState(meta.theme || "auto");
  return (
    <Page title="Cài đặt">
      <Section title="Bé" act="Sửa" onAct={editBaby}>
        <Line label="Tên">{b.name}</Line><Line label="Ngày sinh">{fmt(b.dob)}</Line><Line label="Giới tính">{b.sex === "female" ? "Bé gái" : "Bé trai"}</Line><Line label="Tiêm chủ yếu ở">{MODES[b.mode || "mr"].t}</Line>
      </Section>
      <Section title="Máy này">
        <Line label="Người ghi" onClick={() => openSheet(<WhoSheet />)}>{meta.who || "Chưa chọn"}</Line>
        {isPhone && !installed() && <button type="button" class="link" onClick={() => go("install")}>Cài app lên màn hình chính</button>}
        <div class="gap-t"><Choice label="Màu nền" value={theme} onChange={(t) => { setTheme(t); store.setMeta({ theme: t }); applyTheme(); }} items={[["auto", "Theo máy"], ["light", "Sáng"], ["dark", "Tối"]]} /></div>
      </Section>
      <Section title="Sao lưu">
        <p class="soft">{meta.code ? "Sổ chung đã là một bản sao lưu. Muốn chắc hơn thì vài tháng lưu thêm một file." : "Sổ chỉ nằm trong máy này. Nên lưu file mỗi tháng, hoặc bật dùng chung ở mục Gia đình."}</p>
        <Btn kind="soft wide" icon="fileDown" onClick={backup}>Lưu file sao lưu</Btn>
        {meta.backup && <p class="hint">Lần gần nhất: {fmt(dateOf(meta.backup))}</p>}
        <RestoreButton />
        <p class="hint">Nhận cả file sao lưu của bản app cũ.</p>
      </Section>
      <Section title="Xóa">
        <p class="soft">{meta.code ? "Chỉ xóa trên máy này, sổ chung vẫn còn. Mở lại link mời là có lại." : "Sổ chưa dùng chung nên xóa là mất hẳn. Hãy lưu file sao lưu trước."}</p>
        <button type="button" class="link" style="color:var(--red)" onClick={() => confirmSheet({ title: "Xóa sổ trên máy này", text: meta.code ? "Máy này sẽ quên sổ và mã gia đình. Sổ chung không bị ảnh hưởng." : `Toàn bộ ${store.size()} mục sẽ mất và không lấy lại được nếu chưa có file sao lưu.`, yes: "Xóa", onYes: () => { const left = meta.code; sync.leave(); store.wipe(); store.setMeta({ left }); document.cookie = `gd=; path=${location.pathname}; max-age=0`; history.replaceState(null, "", location.pathname); location.reload(); } })}>Xóa sổ trên máy này</button>
      </Section>
      <p class="body soft">Phiên bản {BUILD}</p>
    </Page>
  );
}

export function SourcesPage() {
  return (
    <Page title="Nguồn số liệu">
      <div class="body"><p class="lead">App giúp ghi chép và nhắc lịch, không thay lời bác sĩ. Bé có gì lạ, hãy cho bé đi khám.</p></div>
      <Section title="Lấy từ đâu">{SOURCES.map(([t, d, u]) => <a class="row plain" key={t} href={u} target="_blank" rel="noopener"><div>{t}<small>{d}</small></div><span class="go"><Icon n="right" size={20} /></span></a>)}</Section>
      <Section title="Dữ liệu của bé nằm ở đâu"><ul class="bul"><li>Trong điện thoại của gia đình.</li><li>Nếu dùng chung: trong một kho riêng thuộc tài khoản Google của gia đình, mở bằng mã trong link mời.</li><li>App không có quảng cáo, không theo dõi, không gửi dữ liệu đi nơi nào khác.</li></ul></Section>
    </Page>
  );
}
