import { book, go, monthPick, openSheet, closeSheet, store } from "../app.js";
import { ageText, dateOf, fmt, fmtShort, diffDays } from "../lib/date.js";
import { monthPage } from "../model.js";
import { installed, isPhone } from "../platform.js";
import { Btn, Icon, Section, Sheet } from "./base.jsx";
import { Tape } from "./tape.jsx";
import { SyncPill } from "./family.jsx";
import { GrowthSection, addGrowth } from "./growth.jsx";
import { VaccineSection, addVisit, openDose, openFill } from "./vaccines.jsx";
import { MilestoneSection, addMemory } from "./milestones.jsx";
import { IllSection, addIll, addLog } from "./illness.jsx";
import { FoodSection, editFood } from "./food.jsx";
import { SuppSection, addRound, tick } from "./supps.jsx";

export function Home() {
  const m = book(), pick = monthPick.use(), n = pick ?? m.month, now = n === m.month, page = monthPage(m, n);
  const setMonth = (x) => monthPick.set(x === m.month ? null : x);
  const marks = new Set(m.growth.map((g) => g.months)), future = page.span[0] > m.day;
  return (
    <main class="home">
      <header class="head"><div><h1 class="name">{m.baby.name}</h1><p>{ageText(m.baby.dob, m.day)}</p></div><SyncPill /></header>
      <Tape value={n} now={m.month} marks={marks} onChange={setMonth} />
      <div class="month"><h2>{n === 0 ? "Tháng đầu tiên" : `${now ? "Tháng này, bé" : future ? "Khi bé" : "Lúc bé"} ${n} tháng`}</h2>{!now && <button type="button" class="link" onClick={() => setMonth(m.month)}>Về tháng này</button>}<p>Từ {fmtShort(page.span[0])} đến {fmt(page.span[1])}</p></div>
      {now && <Todo m={m} />}
      <GrowthSection m={m} page={page} />
      <VaccineSection m={m} page={page} />
      <MilestoneSection m={m} page={page} />
      <FoodSection m={m} page={page} />
      <SuppSection m={m} page={page} />
      <IllSection m={m} page={page} />
    </main>
  );
}

function Todo({ m }) {
  const list = m.tasks, act = {
    sick: (x) => <Btn kind="soft small" onClick={() => addLog(x.x.key)}>Ghi</Btn>,
    fill: () => <Btn kind="soft small" onClick={openFill}>Ghi</Btn>,
    vax: (x) => (x.doses.every((d) => d.st === "plan" && d.due > m.day) ? <Btn kind="soft small" onClick={() => openDose(x.doses[0].k)}>Xem</Btn> : <Btn kind="soft small" onClick={() => addVisit(m.day, x.doses.length === 1 ? [x.doses[0].k] : [])}>Đã tiêm</Btn>),
    grow: () => <Btn kind="soft small" onClick={() => addGrowth()}>Ghi</Btn>,
    tick: (x) => <Btn kind="soft small" onClick={() => tick(x.key, m.day, true, x.t)}>Đã uống</Btn>,
    vita: (x) => <Btn kind="soft small" onClick={() => addRound("vita", x.id)}>Đã uống</Btn>,
    worm: () => <Btn kind="soft small" onClick={() => addRound("worm")}>Đã uống</Btn>,
  }, open = { sick: (x) => go("ill", { id: x.id }), vax: () => go("vaccines"), fill: openFill, grow: () => addGrowth(), tick: () => go("supps"), vita: () => go("supps"), worm: () => go("supps") };
  const alone = !store.meta.code && !store.meta.hideShare, saved = store.meta.backup && diffDays(dateOf(store.meta.backup), m.day) < 45;
  return (
    <Section title="Cần làm">
      {list.map((x) => <div class="row todo" key={x.k + (x.key || x.id || x.late || "")}><button type="button" class="grow" onClick={() => open[x.k](x)}>{x.t}<small class={x.late ? "red" : ""}>{x.s}</small></button>{act[x.k](x)}</div>)}
      {isPhone && !installed() && <div class="row todo"><button type="button" class="grow" onClick={() => go("install")}>Đưa sổ ra màn hình chính<small>Mở như một ứng dụng, dùng cả khi mất mạng</small></button><Btn kind="soft small" onClick={() => go("install")}>Cài</Btn></div>}
      {alone && <div class="row todo"><button type="button" class="grow" onClick={() => go("family")}>Mời vợ hoặc chồng cùng ghi<small>{saved ? "Hai máy chung một sổ" : "Sổ đang chỉ nằm trong máy này"}</small></button><Btn kind="soft small" onClick={() => go("family")}>Mời</Btn></div>}
      {!list.length && !alone && <p class="soft">Hôm nay không còn việc gì.</p>}
    </Section>
  );
}

/* ---------- Nút cộng ---------- */
export const quickAdd = () => openSheet(<QuickAdd />);
function QuickAdd() {
  const m = book(), sick = m.sick[0], then = (f) => () => { closeSheet(); setTimeout(f, 0); };
  const items = [
    ...(sick ? [["thermometer", "Nhiệt độ, thuốc vừa uống", () => addLog(sick.key), `Đang ốm: ${sick.name}`]] : []),
    ["ruler", "Cân nặng, chiều cao", () => addGrowth()], ["syringe", "Buổi tiêm", () => addVisit()], ["footprints", "Mốc phát triển", () => go("milestones")], ["heart", "Kỷ niệm", () => addMemory()],
    ["thermometer", "Lần ốm mới", () => addIll()], ["utensils", "Món bé vừa ăn thử", () => go("food", { tab: "tried" })], ["pill", "Vitamin, thuốc bổ", () => go("supps")],
  ];
  return <Sheet title="Ghi gì hôm nay?">{items.map(([i, t, f, s]) => <button type="button" class="row" key={t} onClick={then(f)}><Icon n={i} size={24} /><div>{t}{s && <small>{s}</small>}</div><span class="go"><Icon n="right" size={20} /></span></button>)}</Sheet>;
}

/* ---------- Mục lục ---------- */
export function MenuPage() {
  const m = book(), row = (icon, t, s, page) => <button type="button" class="row big" key={page} onClick={() => go(page)}><Icon n={icon} size={24} /><div>{t}<small>{s}</small></div><span class="go"><Icon n="right" size={20} /></span></button>;
  const sup = m.supps.filter((s) => s.on).length;
  return (
    <main class="page">
      <header class="bar"><span class="ib-gap" /><h1>Mục lục</h1></header>
      <div class="body">
        {row("footprints", "Mốc phát triển", `Đã ghi ${m.stones.length + m.ownMilestones.length} mốc`, "milestones")}
        {row("thermometer", "Ốm đau", m.sick.length ? `Đang ốm: ${m.sick[0].name}` : `Đã ghi ${m.ills.length} lần`, "ills")}
        {row("utensils", "Ăn uống", `Đã thử ${m.foods.length} món`, "food")}
        {row("pill", "Vitamin và vi chất", sup ? `Đang theo dõi ${sup} loại` : "Chưa theo dõi loại nào", "supps")}
        {row("fileDown", "Xuất Word, Excel", "Từng mục hoặc cả sổ", "export")}
        {row("users", "Gia đình", store.meta.code ? "Đang dùng chung" : "Chưa dùng chung", "family")}
        {!installed() && row("phone", "Cài app lên điện thoại", "Hướng dẫn theo từng loại máy", "install")}
        {row("settings", "Cài đặt", "Thông tin bé, sao lưu, màu nền", "settings")}
        {row("info", "Nguồn số liệu", "WHO, Bộ Y tế, CDC", "sources")}
      </div>
    </main>
  );
}

