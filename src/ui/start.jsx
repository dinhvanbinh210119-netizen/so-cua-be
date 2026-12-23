// Lần đầu mở app: vào sổ chung bằng link mời, hoặc lập sổ mới.
import { useEffect, useState } from "preact/hooks";
import { store, sync, save, book, useWatch, openSheet } from "../app.js";
import { SERVER } from "../config.js";
import { randomCode } from "../store.js";
import { Btn, Note } from "./base.jsx";
import { JoinForm, keepCode, syncErrorText } from "./family.jsx";
import { BabyFields, RestoreButton, WhoPick, useBabyForm } from "./settings.jsx";
import { FillList, fillChanges } from "./vaccines.jsx";
import { installed, isIOS } from "../platform.js";

const Logo = () => <img class="logo" src="icons/icon-192.png" alt="" width="72" height="72" />;

export function Start() {
  useWatch(sync.subscribe);
  const { code, who, last } = store.meta, baby = store.get("baby"), [fresh, setFresh] = useState(false);
  if (code && !baby && !last) return <Joining />;
  if (!baby && !code && !fresh) return <Welcome onNew={() => setFresh(true)} />;
  if (!who) return <Who hasBaby={!!baby} name={baby?.name} />;
  if (!baby) return <NewBaby />;
  return <Fill onDone={() => store.setMeta({ step: undefined })} />;
}
// Đủ thông tin để mở sổ chưa
export const ready = () => !!(store.get("baby") && store.meta.who && store.meta.step !== "fill");

function Joining() {
  const { status, error, busy } = sync.state, bad = ["key", "new", "error"].includes(status);
  useEffect(() => { sync.run(); }, []);
  return (
    <main class="cover">
      <Logo /><h1>Đang mở sổ chung</h1><p>{status === "offline" ? "Chưa có mạng. App sẽ tự vào sổ khi có mạng." : bad ? syncErrorText(error) : "Chờ vài giây để tải sổ về máy."}</p>
      {(bad || status === "offline") && <Btn kind="main wide" disabled={busy} onClick={() => sync.run()}>{busy ? "Đang thử…" : "Thử lại"}</Btn>}
      {bad && <Btn kind="wide" onClick={() => sync.leave()}>Quay lại</Btn>}
    </main>
  );
}
function Welcome({ onNew }) {
  return (
    <main class="cover">
      <Logo /><h1>Sổ của bé</h1>
      <p>Chiều cao, cân nặng, tiêm chủng, mốc phát triển, lần ốm, bữa ăn và vitamin của bé, hai vợ chồng cùng ghi một sổ.</p>
      {isIOS && installed() && <Note>Đã có link mời thì mở lại link đó trong Safari, chạm <b>Chép link</b>, rồi quay lại đây chọn <b>Vào sổ đã có</b>.</Note>}
      <Btn kind="main wide" onClick={onNew}>Lập sổ mới</Btn>
      <Btn kind="soft wide" icon="link" onClick={() => openSheet(<JoinForm />)}>Vào sổ đã có</Btn>
      <div class="end"><RestoreButton kind="wide">Mở file sao lưu</RestoreButton></div>
    </main>
  );
}
function Who({ hasBaby, name }) {
  const [who, setWho] = useState("");
  return (
    <main class="cover">
      <Logo /><h1>{hasBaby ? `Sổ của ${name}` : "Lập sổ cho bé"}</h1><p>{hasBaby ? "Đã vào sổ chung. Còn một câu nữa là xong." : "Vài câu ngắn để app tính đúng tuổi và lịch của bé."}</p>
      <WhoPick value={who} onPick={setWho} />
      <Btn kind="main wide" disabled={!who} onClick={() => { store.setMeta({ who }); sync.soon(0); }}>{hasBaby ? "Mở sổ" : "Tiếp tục"}</Btn>
    </main>
  );
}
function NewBaby() {
  const { f, check, changes } = useBabyForm(), [busy, setBusy] = useState(false);
  const go = async () => {
    if (check()) { requestAnimationFrame(() => document.querySelector(".err")?.scrollIntoView({ block: "center" })); return; }
    setBusy(true);
    store.setMeta({ step: "fill" });
    save(changes(), "");
    // App có kho chung sẵn mà chưa ai dùng thì lập luôn sổ chung
    if (!store.meta.code && SERVER) { const e = await sync.join(randomCode(16), undefined, true); if (!e) keepCode(); }
  };
  return (
    <main class="cover"><h1>Thông tin của bé</h1><p>Sửa lại được trong Cài đặt.</p><BabyFields f={f} /><Btn kind="main wide" disabled={busy} onClick={go}>{busy ? "Đang lập sổ…" : "Tiếp tục"}</Btn></main>
  );
}
function Fill({ onDone }) {
  const m = book(), [on, setOn] = useState({}), n = Object.keys(on).length;
  useEffect(() => { scrollTo(0, 0); if (!m.unfilled.length) onDone(); }, []);
  return (
    <main class="cover">
      <h1>Bé đã tiêm những mũi nào?</h1><p>Mở phiếu hoặc sổ tiêm ra và đánh dấu. Ngày điền sẵn là theo lịch, sửa lại nếu khác. Không có phiếu ở đây thì để sau.</p>
      <FillList m={m} on={on} setOn={setOn} />
      <div class="sticky"><Btn kind="main wide" onClick={() => { if (n) save(fillChanges(on, m), `Đã ghi ${n} mũi`); onDone(); }}>{n ? `Ghi ${n} mũi và mở sổ` : "Để sau, mở sổ"}</Btn></div>
    </main>
  );
}
