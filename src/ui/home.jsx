import { book, go, openSheet, closeSheet, store } from "../app.js";
import { ageFull, fmtShort } from "../lib/date.js";
import { KINDS } from "../lib/growth.js";
import { num } from "../lib/num.js";
import { installed } from "../platform.js";
import { Icon, Sheet } from "./base.jsx";
import { SyncPill } from "./family.jsx";
import { addGrowth } from "./growth.jsx";
import { addVisit } from "./vaccines.jsx";
import { addMemory } from "./milestones.jsx";
import { addIll, addLog } from "./illness.jsx";
import { useBarColor } from "./settings.jsx";

export function Home() {
  const m = book(), { baby, tasks } = m;
  useBarColor("--head");
  const row = (icon, t, s, page, tone) => <button type="button" class="row big" key={page} onClick={() => go(page)}><Icon n={icon} size={24} /><div>{t}<small class={tone}>{s}</small></div><span class="go"><Icon n="right" size={20} /></span></button>;
  const vax = tasks.filter((x) => x.k === "vax"), sup = m.supps.filter((s) => s.on).length;
  return (
    <main class="home">
      <header class="head">
        <h1 class="name">{baby.name.normalize("NFC")}</h1>
        <div class="head-age"><p>{ageFull(baby.dob, m.day)}</p><SyncPill /></div>
        <div class="head-now"><Latest m={m} k="l" /><Latest m={m} k="w" /></div>
      </header>
      <div class="body">
        {row("days", "Từng tháng", tasks.length ? `Tháng này còn ${tasks.length} việc cần làm` : "Hôm nay không còn việc gì", "month")}
        {row("ruler", "Cân đo", m.growth.length ? `Đã ghi ${m.growth.length} lần` : "Chưa có số đo", "growth")}
        {row("footprints", "Mốc phát triển", `Đã ghi ${m.stones.length + m.ownMilestones.length} mốc`, "milestones")}
        {row("syringe", "Tiêm chủng", tasks.some((x) => x.k === "fill") ? "Chưa ghi các mũi đã tiêm" : vax.map((x) => `${x.doses.length} mũi ${x.late ? "đã trễ" : "đến lịch"}`).join(", ") || `Đã tiêm ${m.shots.length} mũi`, "vaccines", vax.some((x) => x.late) && "red")}
        {row("thermometer", "Ốm đau", m.sick.length ? `Đang ốm: ${m.sick[0].name}` : `Đã ghi ${m.ills.length} lần`, "ills", m.sick.length > 0 && "red")}
        {row("utensils", "Ăn uống", `Đã thử ${m.foods.length} món`, "food")}
        {row("pill", "Vitamin và vi chất", sup ? `Đang theo dõi ${sup} loại` : "Chưa theo dõi loại nào", "supps")}
        {row("fileDown", "Xuất Word, Excel", "Từng mục hoặc cả sổ", "export")}
        {row("users", "Gia đình", store.meta.code ? "Đang dùng chung" : "Mời vợ hoặc chồng cùng ghi", "family")}
        {!installed() && row("phone", "Cài app lên điện thoại", "Hướng dẫn theo từng loại máy", "install")}
        {row("settings", "Cài đặt", "Thông tin bé, sao lưu, màu nền", "settings")}
        {row("info", "Nguồn số liệu", "WHO, Bộ Y tế, CDC", "sources")}
      </div>
    </main>
  );
}

// Số đo mới nhất. Chiều cao và cân nặng có thể thuộc hai lần đo khác ngày.
function Latest({ m, k }) {
  const { t, unit, dec } = KINDS[k], g = [...m.growth].reverse().find((x) => x[k]);
  return (
    <button type="button" onClick={() => (g ? go("growth", { kind: k }) : addGrowth())}>
      <span>{t}</span>
      <b>{g ? <>{num(g[k], dec)}<i> {unit}</i></> : "–"}</b>
      <span>{!g ? "chạm để ghi" : g.date === m.baby.dob ? "lúc sinh" : `đo ngày ${fmtShort(g.date)}`}</span>
    </button>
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
