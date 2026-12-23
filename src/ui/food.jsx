import { useState } from "preact/hooks";
import { book, save, openSheet, store, go, useRoute } from "../app.js";
import { uid } from "../store.js";
import { ageText, fmtShort } from "../lib/date.js";
import { num, parseNum } from "../lib/num.js";
import { ALLERGY_HELP, AVOID, FOODS, FOOD, FOOD_GROUPS, REACT, stageAt } from "../data/care.js";
import { Btn, Choice, DateField, Facts, Icon, Line, Note, NumField, Page, Section, Sheet, Tabs, TextField, dateError, numError, useForm } from "./base.jsx";
import { openExport } from "./export.jsx";

/* ---------- Bữa ăn của một tháng ---------- */
export const editDiet = (n) => openSheet(<DietForm n={n} />);
function DietForm({ n }) {
  const s = stageAt(n), old = store.get("diet:" + n) || {};
  const f = useForm({ meals: num(old.meals, 0), snacks: num(old.snacks, 0), milk: num(old.milk, 0), tex: old.tex || "", note: old.note || "" });
  const submit = () => {
    const v = f.v;
    if (f.check({ meals: numError(v.meals, 0, 10, "bữa"), snacks: numError(v.snacks, 0, 10, "bữa"), milk: numError(v.milk, 0, 2000, "ml") })) return true;
    save({ ["diet:" + n]: { meals: parseNum(v.meals), snacks: parseNum(v.snacks), milk: parseNum(v.milk), tex: v.tex, note: v.note } }, "Đã lưu chế độ ăn");
  };
  const tip = Object.fromEntries(s.rows);
  return (
    <Sheet title={`Chế độ ăn lúc ${n} tháng`} onSave={submit} onDelete={store.get("diet:" + n) && (() => save({ ["diet:" + n]: null }, "Đã xóa"))}>
      {s.meals && <NumField label="Bữa chính mỗi ngày" unit="bữa" value={f.v.meals} onChange={f.set("meals")} error={f.err.meals} hint={`Khuyến nghị: ${tip["Bữa chính"]}`} inputMode="numeric" />}
      {s.meals && <NumField label="Bữa phụ mỗi ngày" unit="bữa" value={f.v.snacks} onChange={f.set("snacks")} error={f.err.snacks} hint={`Khuyến nghị: ${tip["Bữa phụ"]}`} inputMode="numeric" />}
      <NumField label="Sữa công thức, sữa tươi mỗi ngày" unit="ml" value={f.v.milk} onChange={f.set("milk")} error={f.err.milk} hint={tip["Sữa"] ? `Khuyến nghị: ${tip["Sữa"]}` : "Bé bú mẹ trực tiếp thì để trống"} inputMode="numeric" />
      {s.meals && <Choice label="Độ thô" value={f.v.tex} onChange={f.set("tex")} items={["Bột, nghiền mịn", "Cháo lợn cợn", "Cháo đặc, băm nhỏ", "Cơm nát, cắt nhỏ", "Cơm như người lớn"].map((t) => [t, t])} />}
      <TextField label="Ghi chú" area value={f.v.note} onChange={f.set("note")} placeholder="Giờ ăn, món bé hay ăn, bé biếng ăn…" />
    </Sheet>
  );
}
const cmp = (v, r) => (v == null || !r ? "" : v < r[0] ? "Ít hơn khuyến nghị" : v > r[1] ? "Nhiều hơn khuyến nghị" : "Đúng khuyến nghị");
export function DietLines({ d, s }) {
  return (
    <>
      {d.meals != null && <Line label="Bữa chính" sub={cmp(d.meals, s.meals)}>{num(d.meals)} bữa mỗi ngày</Line>}
      {d.snacks != null && <Line label="Bữa phụ" sub={cmp(d.snacks, s.snacks)}>{num(d.snacks)} bữa mỗi ngày</Line>}
      {d.milk != null && <Line label="Sữa">{num(d.milk)} ml mỗi ngày</Line>}
      {d.tex && <Line label="Độ thô">{d.tex}</Line>}
      {d.note && <p class="pre gap-t">{d.note}</p>}
    </>
  );
}

/* ---------- Món ăn ---------- */
export const editFood = (key) => openSheet(<FoodForm k={key} />);
function FoodForm({ k }) {
  const m = book(), def = FOOD[k], old = k ? store.get("fod:" + k) : null;
  const f = useForm({ name: old?.name || def?.t || "", r: old?.r || "", date: old ? old.date || "" : m.day, note: old?.note || "", g: old?.g ?? def?.g ?? 1 });
  const submit = () => {
    const v = f.v;
    if (f.check({ name: v.name.trim() ? "" : "Ghi tên món", date: dateError(v.date, { min: m.baby.dob, need: false }) })) return true;
    save({ ["fod:" + (k || uid())]: { ...(def ? {} : { name: v.name, g: v.g }), r: v.r || "ok", date: v.date, note: v.note } }, `Đã ghi món ${v.name.trim().toLowerCase()}`);
  };
  return (
    <Sheet title={def?.t || old?.name || "Thêm món khác"} onSave={submit} onDelete={old && (() => save({ ["fod:" + k]: null }, "Đã xóa món này"))}>
      {def?.al && <Note>Món này trong nhóm dễ gây dị ứng. Lần đầu cho ăn một ít vào buổi sáng, theo dõi 2–3 ngày rồi mới thêm món mới.</Note>}
      {!def && <TextField label="Tên món" value={f.v.name} onChange={f.set("name")} error={f.err.name} />}
      {!def && <Choice label="Nhóm" value={f.v.g} onChange={f.set("g")} items={FOOD_GROUPS.map((t, i) => [i, t])} />}
      <Choice label="Bé ăn thế nào" value={f.v.r} onChange={f.set("r")} items={Object.entries(REACT)} />
      {f.v.r === "allergy" && <Note tone="red" icon="alert">{ALLERGY_HELP}</Note>}
      <DateField label="Ăn lần đầu ngày" value={f.v.date} onChange={f.set("date")} min={m.baby.dob} error={f.err.date} hint={f.v.date >= m.baby.dob ? `Lúc ${ageText(m.baby.dob, f.v.date)}` : "Để trống nếu không nhớ"} />
      <TextField label="Ghi chú" value={f.v.note} onChange={f.set("note")} placeholder="Cách nấu, phản ứng…" />
    </Sheet>
  );
}

export function FoodSection({ m, page }) {
  const { stage: s, diet: d, n, foods } = page, future = page.span[0] > m.day, now = n === m.month;
  return (
    <Section title="Ăn uống" act={now ? "Món đã thử" : null} onAct={() => go("food", { tab: "tried" })}>
      <p>{s.t}</p>
      {d && Object.keys(d).length ? <DietLines d={d} s={s} /> : s.rows.slice(0, 3).map(([a, b]) => <Line key={a} label={a}><span class="soft">{b}</span></Line>)}
      {foods.length > 0 && <Line label="Món mới" onClick={() => go("food", { tab: "tried" })}>{foods.map((x) => x.name).join(", ")}</Line>}
      {!future && <button type="button" class="link" onClick={() => editDiet(n)}>{d ? "Sửa chế độ ăn tháng này" : "Ghi bé ăn tháng này"}</button>}
    </Section>
  );
}

export function FoodPage() {
  const m = book(), r = useRoute(), [tab, setTab] = useState(r.p.tab || "meal");
  return (
    <Page title="Ăn uống" act="Xuất file" onAct={() => openExport("food")}>
      <Tabs label="Phần" value={tab} onChange={setTab} items={[["meal", "Bữa ăn"], ["tried", "Món đã thử"], ["avoid", "Cần tránh"]]} />
      {tab === "meal" ? <Meals m={m} /> : tab === "tried" ? <Tried m={m} /> : <Avoid m={m} />}
    </Page>
  );
}
function Meals({ m }) {
  const n = m.month, s = stageAt(n), d = m.diet(n), old = store.list("diet").map((x) => ({ ...x, n: +x.key })).filter((x) => x.n !== n).sort((a, b) => b.n - a.n);
  return (
    <>
      <Section title={`Bé ${n} tháng`} act={d ? "Sửa" : null} onAct={() => editDiet(n)}>
        {d ? <DietLines d={d} s={s} /> : <Btn kind="main wide" icon="pencil" onClick={() => editDiet(n)}>Ghi bé ăn tháng này</Btn>}
      </Section>
      <Section title={s.t}><p class="soft">Khuyến nghị cho bé {s.age}</p><Facts rows={s.rows} /><ul class="bul gap-t">{s.tips.map((t) => <li key={t}>{t}</li>)}</ul></Section>
      {s.menu && <Section title="Thực đơn mẫu một ngày"><Facts rows={s.menu} /></Section>}
      {old.length > 0 && <Section title="Các tháng trước">{old.map((x) => <button type="button" class="row" key={x.key} onClick={() => editDiet(x.n)}><div>{x.n} tháng<small>{[x.meals != null && `${num(x.meals)} bữa chính`, x.snacks != null && `${num(x.snacks)} bữa phụ`, x.milk != null && `${num(x.milk)} ml sữa`, x.tex?.toLowerCase()].filter(Boolean).join(", ") || x.note}</small></div><span class="go"><Icon n="right" size={20} /></span></button>)}</Section>}
    </>
  );
}
function Tried({ m }) {
  const got = new Map(m.foods.map((x) => [x.key, x])), bad = m.foods.filter((x) => x.r === "allergy"), own = m.foods.filter((x) => !FOOD[x.key]);
  const chip = (x) => { const r = got.get(x.k || x.key); return <button type="button" key={x.k || x.key} class={`chip ${r ? (r.r === "allergy" ? "red" : "on") : ""}`} onClick={() => editFood(x.k || x.key)}>{r && <Icon n={r.r === "allergy" ? "alert" : "check"} size={18} />}{x.t || x.name}</button>; };
  return (
    <>
      <div class="body">
        <p class="lead">Bé đã thử {m.foods.length} món. Chạm vào món để ghi lần đầu bé ăn.</p>
        {bad.length > 0 && <Note tone="red" icon="alert"><b>Nghi dị ứng:</b> {bad.map((x) => x.name).join(", ")}. {ALLERGY_HELP}</Note>}
        {m.age.m < 6 && <Note>Bé chưa tròn 6 tháng, thường chưa cần ăn dặm.</Note>}
      </div>
      {FOOD_GROUPS.map((t, i) => <Section key={t} title={t}><div class="chips">{FOODS.filter((x) => x.g === i).map(chip)}{own.filter((x) => (x.g ?? 1) === i).map(chip)}</div></Section>)}
      <div class="body"><Btn kind="soft wide" icon="plus" onClick={() => editFood()}>Thêm món khác</Btn></div>
      {m.foods.length > 0 && <Section title="Gần đây">{m.foods.slice(0, 8).map((x) => <button type="button" class="row" key={x.key} onClick={() => editFood(x.key)}><div>{x.name}<small class={x.r === "allergy" ? "red" : ""}>{REACT[x.r]}{x.note ? `. ${x.note}` : ""}</small></div><span class="r quiet">{x.date ? fmtShort(x.date) : ""}</span></button>)}</Section>}
    </>
  );
}
function Avoid({ m }) {
  const l = AVOID.filter((x) => m.age.m < x.u);
  return (
    <>
      <Section title={`Chưa cho bé ${m.month} tháng ăn`}>{l.map((x) => <div class="row" key={x.t}><div>{x.t}<small>{x.w}{x.u >= 60 ? "" : ` Đợi đến ${x.u} tháng tuổi.`}</small></div></div>)}</Section>
      <Section title="Khi nghi dị ứng"><p>{ALLERGY_HELP}</p><p class="gap-t">Nhóm dễ gây dị ứng: trứng, sữa bò, lạc, các loại hạt, cá, hải sản, đậu nành, lúa mì, vừng. Không cần kiêng sẵn. Cho thử từng món một, lượng nhỏ, vào buổi sáng.</p></Section>
      <Section title="Khi bé hóc"><p>Bé không khóc, không ho ra tiếng, tím tái: gọi 115 ngay. Bé dưới 1 tuổi thì đặt nằm sấp dọc cẳng tay, đầu thấp, vỗ 5 cái giữa hai bả vai, lật ngửa ấn 5 cái giữa ngực, lặp lại đến khi dị vật ra.</p></Section>
    </>
  );
}

