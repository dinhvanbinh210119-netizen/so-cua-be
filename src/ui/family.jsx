// Sổ chung: mời người nhà, xem máy nào đang dùng, đổi mã.
import { useEffect, useState } from "preact/hooks";
import qrcode from "qrcode-generator";
import { store, sync, toast, useWatch, go, openSheet, closeSheet } from "../app.js";
import { SERVER, APP_URL } from "../config.js";
import { randomCode } from "../store.js";
import { inviteUrl, readInvite } from "../sync.js";
import { whenText } from "../lib/date.js";
import { copyText, leaveCode } from "../platform.js";
import { Btn, Icon, Line, Note, Page, Section, Sheet, TextField, confirmSheet, useForm } from "./base.jsx";

export const baseUrl = () => (location.hostname === "localhost" || location.hostname === "127.0.0.1" || !APP_URL ? location.origin + location.pathname : APP_URL);
export const myInvite = () => (store.meta.code ? inviteUrl(baseUrl(), store.meta.code, store.meta.srv, SERVER) : baseUrl());
export const keepCode = () => leaveCode(store.meta.code + (store.meta.srv ? `&s=${store.meta.srv}` : ""));

export function Qr({ text }) {
  const q = qrcode(0, "M"); q.addData(text); q.make();
  const n = q.getModuleCount(); let d = "";
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
  return <div class="qr"><svg viewBox={`0 0 ${n} ${n}`} role="img" aria-label="Mã QR để mở app trên điện thoại khác" shape-rendering="crispEdges"><path d={d} fill="#000" /></svg></div>;
}

export const SYNC_ERROR = {
  net: "Chưa kết nối được. Kiểm tra mạng rồi thử lại.", busy: "Kho chung đang bận, thử lại sau vài giây.",
  key: "Link hoặc mã này không còn dùng được. Xin lại link mới từ người đã mời.", new: "Kho chung này chưa có sổ nào.",
  srv: "App chưa được nối với kho chung.", html: "Kho chung trả lời không đúng. Xem lại link kho chung đã dán.", full: "Kho chung đã đầy. Dữ liệu mới vẫn nằm trong máy này.",
  big: "Có một ghi chú quá dài, hãy rút ngắn lại.",
};
export const syncErrorText = (e) => SYNC_ERROR[e] || "Có trục trặc khi đồng bộ, app sẽ tự thử lại.";

export function SyncPill() {
  useWatch(sync.subscribe);
  const { status, busy } = sync.state, { last, code } = store.meta, wait = store.pending().length;
  const bad = ["key", "new", "error", "full"].includes(status);
  const [icon, text] = !code ? ["users", "Dùng chung"] : bad ? ["alert", "Lỗi đồng bộ"] : status === "offline" ? ["cloudOff", "Chưa có mạng"] : busy && (wait || !last) ? ["refresh", "Đang gửi"] : last ? ["cloudCheck", "Đã đồng bộ"] : ["refresh", "Đang kết nối"];
  return <button type="button" class={`pill ${code && bad ? "bad" : ""}`} onClick={() => go("family")}><Icon n={icon} size={20} />{text}</button>;
}

export async function shareInvite() {
  const text = "Mở link này để dùng chung sổ theo dõi của bé. Link riêng của nhà mình, đừng gửi cho người khác.", url = myInvite();
  if (navigator.share) { try { await navigator.share({ text, url }); return; } catch (e) { if (e.name === "AbortError") return; } }
  if (await copyText(url)) toast("Đã chép link mời. Dán vào Zalo để gửi.");
}

export function FamilyPage() {
  useWatch(sync.subscribe);
  const { meta } = store;
  useEffect(() => { sync.run(); }, []);
  return <Page title="Gia đình">{meta.code ? <Shared /> : <Alone />}</Page>;
}
function Shared() {
  const { meta } = store, { status, devices, error } = sync.state, wait = store.pending().length, bad = ["key", "new", "error", "full"].includes(status);
  const change = async () => { const c = randomCode(16), e = await sync.changeCode(c); toast(e ? syncErrorText(e) : "Đã đổi mã. Gửi lại link mới cho người nhà."); if (!e) { keepCode(); sync.run(); } };
  return (
    <>
      <div class="body">
        <p class="lead">Hai máy ghi chung một sổ. Máy này ghi thì khoảng 15 giây sau máy kia thấy.</p>
        {bad && <Note tone="red" icon="alert"><p>{syncErrorText(error)}</p>{error === "new" && <Btn kind="soft small gap-t" onClick={async () => { const e = await sync.join(meta.code, meta.srv, true); toast(e ? syncErrorText(e) : "Đã đưa sổ trong máy lên kho chung"); }}>Đưa sổ trong máy này lên</Btn>}{error === "key" && <Btn kind="soft small gap-t" onClick={openJoin}>Dán link mới</Btn>}</Note>}
        {status === "offline" && <Note icon="cloudOff">Đang mất mạng. Cứ ghi bình thường, có mạng app sẽ tự gửi.</Note>}
        <Line label="Đồng bộ lần cuối">{meta.last ? whenText(meta.last) : "chưa lần nào"}</Line>
        {wait > 0 && <Line label="Đang chờ gửi">{wait} mục</Line>}
        <Btn kind="soft wide" icon="refresh" onClick={async () => { const ok = await sync.run(); toast(ok ? "Đã đồng bộ" : syncErrorText(sync.state.error)); }}>Đồng bộ ngay</Btn>
      </div>
      <Section title="Mời vợ, chồng, ông bà">
        <p>Gửi link này qua Zalo, hoặc cho quét mã. Mở link là vào thẳng sổ, không cần tài khoản.</p>
        <Btn kind="main wide" icon="share" onClick={shareInvite}>Gửi link mời</Btn>
        <Qr text={myInvite()} />
        <p class="soft">Ai có link này đều xem và sửa được sổ của bé, nên chỉ gửi cho người nhà.</p>
      </Section>
      {devices.length > 0 && <Section title="Các máy đang dùng">{[...devices].sort((a, b) => b.at - a.at).map((d) => <div class="row" key={d.id}><Icon n="phone" /><div>{d.n || "Chưa ghi tên"}{d.id === meta.dev ? " (máy này)" : ""}<small>{d.os}, dùng {whenText(d.at)}</small></div></div>)}</Section>}
      <Section title="Lỡ gửi nhầm link?">
        <p class="soft">Đổi mã thì link cũ hết tác dụng. Các máy khác phải mở lại link mới.</p>
        <button type="button" class="link" onClick={() => confirmSheet({ title: "Đổi mã mời", text: "Mọi máy khác sẽ bị ngắt cho đến khi mở link mới. Dữ liệu vẫn giữ nguyên.", yes: "Đổi mã", danger: false, onYes: change })}>Đổi mã mời</button><br />
        <button type="button" class="link quiet" onClick={() => confirmSheet({ title: "Thôi dùng chung", text: "Máy này ngừng đồng bộ. Sổ trong máy và sổ chung đều được giữ nguyên.", yes: "Thôi dùng chung", onYes: () => { sync.leave(); toast("Máy này đã thôi dùng chung"); } })}>Thôi dùng chung trên máy này</button>
      </Section>
    </>
  );
}
function Alone() {
  const [busy, setBusy] = useState(false), has = !!SERVER;
  const create = async () => { setBusy(true); const e = await sync.join(randomCode(16), undefined, true); setBusy(false); toast(e === "key" ? "Kho chung này đã có sổ. Hãy mở link mời của sổ đó." : e ? syncErrorText(e) : "Đã lập sổ chung"); if (!e) keepCode(); };
  return (
    <div class="body">
      <p class="lead">Sổ đang chỉ nằm trong máy này. Dùng chung để cả hai vợ chồng cùng ghi, mất máy cũng không mất sổ.</p>
      {has && <Btn kind="main wide" disabled={busy} onClick={create}>{busy ? "Đang lập…" : "Lập sổ chung"}</Btn>}
      <Btn kind={has ? "soft wide" : "main wide"} icon="link" onClick={openJoin}>Vào sổ chung bằng link mời</Btn>
      <button type="button" class="link" onClick={openServer}>Nối kho chung của riêng gia đình</button>
    </div>
  );
}

export const openJoin = () => openSheet(<JoinForm />);
export function JoinForm() {
  const f = useForm({ t: "" }), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const paste = async () => { try { f.set("t")(await navigator.clipboard.readText()); setErr(""); } catch { setErr("Máy không cho đọc bộ nhớ tạm. Chạm giữ vào ô bên trên rồi chọn Dán."); } };
  const join = async () => {
    const i = readInvite(f.v.t);
    if (!i) { setErr("Chưa đúng link mời. Link có đoạn #gd= kèm 16 chữ và số."); return; }
    setBusy(true); const e = await sync.join(i.code, i.srv); setBusy(false);
    if (e && e !== "net") setErr(syncErrorText(e)); else { keepCode(); closeAndSay(e ? "Chưa có mạng, app sẽ tự vào sổ khi có mạng" : "Đã vào sổ chung"); }
  };
  return (
    <Sheet title="Vào sổ chung">
      <TextField label="Link mời hoặc mã 16 ký tự" area value={f.v.t} onChange={(v) => { f.set("t")(v); setErr(""); }} error={err} autocapitalize="none" spellcheck={false} />
      <div class="two"><Btn kind="soft" onClick={paste}>Dán</Btn><Btn kind="main" disabled={busy || !f.v.t.trim()} onClick={join}>{busy ? "Đang vào…" : "Vào sổ"}</Btn></div>
    </Sheet>
  );
}
const closeAndSay = (t) => { closeSheet(); toast(t); };

// Kho chung riêng: dán link web app của Apps Script vừa triển khai
export const openServer = () => openSheet(<ServerForm />);
function ServerForm() {
  const f = useForm({ t: store.meta.srv || "" }), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const connect = async () => {
    const t = f.v.t.trim(), id = /\/macros\/(?:u\/\d+\/)?s\/([\w-]{20,})/.exec(t)?.[1] || (/^AKfyc[\w-]{20,}$/.test(t) ? t : "") || (/^http:\/\/(127\.0\.0\.1|localhost)/.test(t) ? t : "");
    if (!id) { setErr("Link kho chung có dạng https://script.google.com/macros/s/…/exec"); return; }
    setBusy(true); const e = await sync.join(store.meta.code || randomCode(16), id, true); setBusy(false);
    if (e) setErr(e === "key" ? "Kho này đã có sổ khác. Mở link mời của sổ đó." : syncErrorText(e)); else { keepCode(); closeAndSay("Đã nối kho chung"); }
  };
  return (
    <Sheet title="Nối kho chung riêng">
      <p style="margin-bottom:16px">Dành cho người tự lập kho bằng Google Apps Script. Dán link ứng dụng web vừa triển khai.</p>
      <TextField label="Link kho chung" area value={f.v.t} onChange={(v) => { f.set("t")(v); setErr(""); }} error={err} autocapitalize="none" spellcheck={false} />
      <Btn kind="main wide" disabled={busy || !f.v.t.trim()} onClick={connect}>{busy ? "Đang nối…" : "Nối"}</Btn>
    </Sheet>
  );
}
