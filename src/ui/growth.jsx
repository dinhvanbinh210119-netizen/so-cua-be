import { useState } from "preact/hooks";
import { book, route, save, openSheet, store } from "../app.js";
import { uid } from "../store.js";
import { addDays, ageText, diffDays, fmt, fmtShort, isDate } from "../lib/date.js";
import { num, parseNum, signed } from "../lib/num.js";
import { KINDS, MAX_DAY, judge, normalRange, percentText, zFor } from "../lib/growth.js";
import { Btn, DateField, Empty, Line, Note, NumField, Page, Section, Sheet, Tabs, TextField, dateError, numError, useForm } from "./base.jsx";
import { Chart } from "./chart.jsx";
import { openExport } from "./export.jsx";

const LIMIT = { w: [0.5, 40], l: [30, 130], h: [20, 65] };
export const addGrowth = (date) => openSheet(<GrowthForm date={date} />);
export const editGrowth = (id) => openSheet(<GrowthForm id={id} />);

function GrowthForm({ id, date }) {
  const { baby, day: now } = book(), old = id ? store.get(id) : null;
  const f = useForm({ date: old?.date || date || now, w: num(old?.w), l: num(old?.l, 1), h: num(old?.h, 1), note: old?.note || "" });
  const day = isDate(f.v.date) ? diffDays(baby.dob, f.v.date) : -1, inside = day >= 0 && day <= MAX_DAY;
  const hint = (k) => {
    if (!inside) return "";
    const y = parseNum(f.v[k]), [a, b] = normalRange(k, baby.sex, day), range = `${num(a, 1)}–${num(b, 1)} ${KINDS[k].unit}`, z = y == null ? null : zFor(k, baby.sex, day, y);
    if (z == null) return `Bình thường ở tuổi này: ${range}`;
    if (Math.abs(z) > 5) return `Lệch rất xa mức bình thường (${range}), xem lại có gõ nhầm không`;
    return judge(k, z).ok ? `Trong khoảng bình thường (${range})` : `${judge(k, z).t}, mức bình thường là ${range}`;
  };
  const submit = () => {
    const v = f.v, bad = f.check({ date: dateError(v.date, { min: baby.dob }), ...Object.fromEntries(["w", "l", "h"].map((k) => [k, numError(v[k], ...LIMIT[k], KINDS[k].unit)])), ...(!v.w && !v.l && !v.h ? { w: "Nhập ít nhất một số đo" } : {}) });
    if (bad) return true;
    save({ [id || "gro:" + uid()]: { date: v.date, w: parseNum(v.w), l: parseNum(v.l), h: parseNum(v.h), note: v.note } }, "Đã lưu số đo");
  };
  return (
    <Sheet title={id ? "Sửa số đo" : "Ghi số đo"} onSave={submit} onDelete={id && (() => save({ [id]: null }, "Đã xóa số đo"))}>
      <DateField label="Ngày đo" value={f.v.date} onChange={f.set("date")} min={baby.dob} error={f.err.date} hint={inside ? `Bé ${ageText(baby.dob, f.v.date)}` : ""} />
      <NumField label="Cân nặng" unit="kg" value={f.v.w} onChange={f.set("w")} hint={hint("w")} error={f.err.w} placeholder="ví dụ 8,9" />
      <NumField label={day > 730 ? "Chiều cao (đo đứng)" : "Chiều cao (đo nằm)"} unit="cm" value={f.v.l} onChange={f.set("l")} hint={hint("l")} error={f.err.l} placeholder="ví dụ 72,5" />
      <NumField label="Vòng đầu" unit="cm" value={f.v.h} onChange={f.set("h")} hint={hint("h")} error={f.err.h} placeholder="ví dụ 45" />
      <TextField label="Ghi chú" value={f.v.note} onChange={f.set("note")} placeholder="Đo ở đâu, mặc đồ dày hay mỏng…" />
    </Sheet>
  );
}

// Các dòng số đo của một lần cân đo, kèm nhận xét
export function GrowthLines({ g, m }) {
  const { sex } = m.baby, i = m.growth.findIndex((x) => x.id === g.id);
  const before = (k) => { for (let j = i - 1; j >= 0; j--) if (m.growth[j][k]) return m.growth[j]; };
  return ["w", "l", "h"].filter((k) => g[k]).map((k) => {
    const p = before(k), z = g.z[k], j = z != null && judge(k, z), days = p && diffDays(p.date, g.date);
    const diff = p && days > 0 ? `${signed(g[k] - p[k], KINDS[k].dec)}\u00a0${KINDS[k].unit} sau ${days} ngày` : "";
    return <Line key={k} label={KINDS[k].t} sub={[j && (j.ok ? percentText(k, z, sex) : j.t), diff].filter(Boolean).join(". ")} tone={j && !j.ok ? "red" : ""} onClick={() => editGrowth(g.id)}>{num(g[k], KINDS[k].dec)} {KINDS[k].unit}</Line>;
  });
}

export function GrowthSection({ m, page }) {
  const g = page.growth[page.growth.length - 1], { baby } = m, [a, b] = page.span, future = a > m.day;
  const mid = addDays(a, 15), range = (k) => normalRange(k, baby.sex, Math.min(MAX_DAY, diffDays(baby.dob, mid))).map((x) => num(x, 1)).join("–");
  return (
    <Section title="Cân đo" act={future ? null : g ? "Đo lần nữa" : "Ghi số đo"} onAct={() => addGrowth(b < m.day ? a : m.day)}>
      {g ? <><p class="soft">Ngày {fmt(g.date)}, bé {ageText(baby.dob, g.date)}</p><GrowthLines g={g} m={m} /></> : <p class="soft">{future ? "Khoảng bình thường của bé khi đó:" : "Tháng này chưa có số đo. Khoảng bình thường:"}</p>}
      {!g && <><Line label="Cân nặng"><span class="soft">{range("w")} kg</span></Line><Line label="Chiều cao"><span class="soft">{range("l")} cm</span></Line></>}
    </Section>
  );
}

export function GrowthPage() {
  const m = book(), [kind, setKind] = useState(route().p.kind || "w"), months = m.age.m;
  const [range, setRange] = useState(months < 12 ? 12 : months < 24 ? 24 : 60), [wl, setWl] = useState(m.age.m < 24 ? "wl" : "wh");
  const list = [...m.growth].reverse(), last = list.find((g) => g.w && g.l), z = last && last.z.wl, j = z != null && judge("wl", z);
  const twoWeeks = list[0] && diffDays(list[0].date, m.day);
  return (
    <Page title="Cân đo" act="Xuất file" onAct={() => openExport("growth")}>
      <Tabs label="Loại số đo" value={kind} onChange={setKind} items={[["w", "Cân nặng"], ["l", "Chiều cao"], ["h", "Vòng đầu"], ["wl", "Cân / cao"]]} />
      <Chart kind={kind} range={kind === "wl" ? wl : range} m={m} key={kind} />
      {kind === "wl" ? <Tabs label="Lứa tuổi" value={wl} onChange={setWl} items={[["wl", "Dưới 2 tuổi"], ["wh", "2 đến 5 tuổi"]]} /> : <Tabs label="Khoảng tuổi" value={range} onChange={setRange} items={[[12, "1 năm đầu"], [24, "2 năm"], [60, "5 năm"]]} />}
      <div class="body">
        <Btn kind="main wide" icon="plus" onClick={() => addGrowth()}>Ghi số đo</Btn>
        {twoWeeks > 45 && <Note>Lần đo gần nhất cách đây {twoWeeks} ngày. Bé dưới 1 tuổi nên cân đo mỗi tháng một lần, từ 1 đến 2 tuổi thì 2–3 tháng một lần.</Note>}
        {j && !j.ok && <Note tone="red" icon="alert">So cân nặng với chiều cao, bé đang ở mức <b>{j.t.toLowerCase()}</b> theo phân loại của WHO. Nên cho bé khám dinh dưỡng, đừng tự đổi chế độ ăn.</Note>}
      </div>
      <Section title="Các lần đo">
        {list.length ? (
          <table class="tb">
            <thead><tr><th>Ngày</th><th class="r">Cân (kg)</th><th class="r">Cao (cm)</th><th class="r">Đầu (cm)</th></tr></thead>
            <tbody>{list.map((g, i) => {
              const cell = (k) => { if (!g[k]) return <td class="r soft">–</td>; const p = list.slice(i + 1).find((x) => x[k]); return <td class={`r${g.z[k] != null && !judge(k, g.z[k]).ok ? " red" : ""}`}>{num(g[k], KINDS[k].dec)}{p && <small>{signed(g[k] - p[k], KINDS[k].dec) || "0"}</small>}</td>; };
              return <tr key={g.id}><td><button type="button" onClick={() => editGrowth(g.id)}>{fmtShort(g.date)}<small>{g.date === m.baby.dob ? "Lúc sinh" : ageText(m.baby.dob, g.date)}</small></button></td>{cell("w")}{cell("l")}{cell("h")}</tr>;
            })}</tbody>
          </table>
        ) : <Empty act="Ghi số đo đầu tiên" onAct={() => addGrowth()}>Mỗi tháng cân đo một lần, ghi lại để thấy bé lớn thế nào so với chuẩn của WHO.</Empty>}
      </Section>
      <Section title="Cách đo cho đúng">
        <ul class="bul"><li>Cân lúc bé mặc đồ mỏng, cùng một chiếc cân, cùng giờ trong ngày.</li><li>Dưới 2 tuổi đo nằm: đầu chạm thành thước, gối duỗi thẳng, bàn chân vuông góc.</li><li>Vòng đầu đo chỗ to nhất, ngang trên lông mày và chỗ nhô phía sau đầu.</li></ul>
        <p class="soft gap-t">Nằm trong dải xanh là bình thường. Quan trọng nhất là đường của bé đi lên đều theo dải. Đi ngang hoặc đi xuống qua hai lần đo thì nên cho bé khám.</p>
      </Section>
    </Page>
  );
}
