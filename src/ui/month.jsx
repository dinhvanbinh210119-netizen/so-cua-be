import { book, go, monthPick } from "../app.js";
import { fmt, fmtShort } from "../lib/date.js";
import { monthPage } from "../model.js";
import { Btn, Page, Section } from "./base.jsx";
import { Tape } from "./tape.jsx";
import { GrowthSection, addGrowth } from "./growth.jsx";
import { VaccineSection, addVisit, openDose, openFill } from "./vaccines.jsx";
import { MilestoneSection } from "./milestones.jsx";
import { IllSection, addLog } from "./illness.jsx";
import { FoodSection } from "./food.jsx";
import { SuppSection, addRound, tick } from "./supps.jsx";

export function MonthPage() {
  const m = book(), pick = monthPick.use(), n = pick ?? m.month, now = n === m.month, page = monthPage(m, n);
  const setMonth = (x) => monthPick.set(x === m.month ? null : x);
  const marks = new Set(m.growth.map((g) => g.months)), future = page.span[0] > m.day;
  return (
    <Page title="Từng tháng">
      <Tape value={n} now={m.month} marks={marks} onChange={setMonth} />
      <div class="month"><h2>{n === 0 ? "Tháng đầu tiên" : `${now ? "Tháng này, bé" : future ? "Khi bé" : "Lúc bé"} ${n} tháng`}</h2>{!now && <button type="button" class="link" onClick={() => setMonth(m.month)}>Về tháng này</button>}<p>Từ {fmtShort(page.span[0])} đến {fmt(page.span[1])}</p></div>
      {now && <Todo m={m} />}
      <GrowthSection m={m} page={page} />
      <VaccineSection m={m} page={page} />
      <MilestoneSection m={m} page={page} />
      <FoodSection m={m} page={page} />
      <SuppSection m={m} page={page} />
      <IllSection m={m} page={page} />
    </Page>
  );
}

function Todo({ m }) {
  const act = {
    sick: (x) => <Btn kind="soft small" onClick={() => addLog(x.x.key)}>Ghi</Btn>,
    fill: () => <Btn kind="soft small" onClick={openFill}>Ghi</Btn>,
    vax: (x) => (x.doses.every((d) => d.st === "plan" && d.due > m.day) ? <Btn kind="soft small" onClick={() => openDose(x.doses[0].k)}>Xem</Btn> : <Btn kind="soft small" onClick={() => addVisit(m.day, x.doses.length === 1 ? [x.doses[0].k] : [])}>Đã tiêm</Btn>),
    grow: () => <Btn kind="soft small" onClick={() => addGrowth()}>Ghi</Btn>,
    tick: (x) => <Btn kind="soft small" onClick={() => tick(x.key, m.day, true, x.t)}>Đã uống</Btn>,
    vita: (x) => <Btn kind="soft small" onClick={() => addRound("vita", x.id)}>Đã uống</Btn>,
    worm: () => <Btn kind="soft small" onClick={() => addRound("worm")}>Đã uống</Btn>,
  }, open = { sick: (x) => go("ill", { id: x.id }), vax: () => go("vaccines"), fill: openFill, grow: () => addGrowth(), tick: () => go("supps"), vita: () => go("supps"), worm: () => go("supps") };
  return (
    <Section title="Cần làm">
      {m.tasks.map((x) => <div class="row todo" key={x.k + (x.key || x.id || x.late || "")}><button type="button" class="grow" onClick={() => open[x.k](x)}>{x.t}<small class={x.late ? "red" : ""}>{x.s}</small></button>{act[x.k](x)}</div>)}
      {!m.tasks.length && <p class="soft">Hôm nay không còn việc gì.</p>}
    </Section>
  );
}
