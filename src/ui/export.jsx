import { useState } from "preact/hooks";
import { book, go, openSheet, toast, useRoute } from "../app.js";
import { SECTIONS, buildReport, fileName } from "../export/report.js";
import { xlsx } from "../export/xlsx.js";
import { docx } from "../export/docx.js";
import { chartPng } from "../export/png.js";
import { giveFile, isIOS } from "../platform.js";
import { Btn, Check, Choice, Page, Section, Sheet } from "./base.jsx";

export const openExport = (k) => go("export", { only: k });

export function ExportPage() {
  const m = book(), r = useRoute(), keys = Object.keys(SECTIONS);
  const [on, setOn] = useState(() => new Set(r.p.only ? [r.p.only] : keys)), [ext, setExt] = useState("xlsx"), [busy, setBusy] = useState(false);
  const flip = (k) => (v) => setOn((o) => { const n = new Set(o); if (v) n.add(k); else n.delete(k); return n; });
  const run = async () => {
    setBusy(true);
    try {
      const pick = keys.filter((k) => on.has(k)), report = buildReport(m, pick), images = {};
      if (on.has("growth")) for (const k of ["w", "l"]) { const p = await chartPng(k, m); if (p) images[k] = p; }
      const blob = (ext === "xlsx" ? xlsx : docx)(report, images), name = fileName(m, pick, ext), res = await giveFile(blob, name);
      if (res === "download") toast(`Đã tải ${name}. Mở trong thư mục Tải xuống.`, { ms: 6000 });
      if (res === "blocked") openSheet(<Sheet title="File đã sẵn sàng"><p class="lead">{name}</p><Btn kind="main wide" onClick={() => giveFile(blob, name)}>Lưu hoặc gửi file</Btn></Sheet>);
    } catch (e) { console.error(e); toast("Không tạo được file. Thử chọn ít mục hơn."); } finally { setBusy(false); }
  };
  return (
    <Page title="Xuất Word, Excel">
      <Section title="Chọn mục" act={on.size === keys.length ? "Bỏ hết" : "Chọn hết"} onAct={() => setOn(new Set(on.size === keys.length ? [] : keys))}>
        {keys.map((k) => { const n = SECTIONS[k].n(m); return <div class="row stone" key={k}><Check on={on.has(k)} onChange={flip(k)} label={SECTIONS[k].t} sub={n ? `${n} ${SECTIONS[k].unit}` : "Chưa có dữ liệu"} /></div>; })}
      </Section>
      <div class="body">
        <Choice label="Loại file" value={ext} onChange={setExt} items={[["xlsx", "Excel", "Lọc, sắp xếp, tính toán"], ["docx", "Word", "In ra, đưa bác sĩ xem"]]} />
        <Btn kind="main wide" icon="fileDown" disabled={busy || !on.size} onClick={run}>{busy ? "Đang tạo file…" : `Xuất ${on.size === keys.length ? "cả sổ" : `${on.size} mục`} ra ${ext === "xlsx" ? "Excel" : "Word"}`}</Btn>
        <p class="hint">{isIOS ? "iPhone sẽ hỏi lưu vào Tệp hay gửi qua Zalo, Mail." : "File nằm trong thư mục Tải xuống của máy."} Mục cân đo có kèm biểu đồ.</p>
      </div>
    </Page>
  );
}
