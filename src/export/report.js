// Nội dung xuất ra file: mỗi mục gồm một hoặc nhiều bảng. Cột: t tên, w bề rộng, k kiểu (date | num), x = 1 chỉ có trong Excel.
import { addDays, ageText, diffDays, fmt } from "../lib/date.js";
import { judge } from "../lib/growth.js";
import { AREAS, MILESTONE, MOTOR, TWIN, groupName } from "../data/milestones.js";
import { FOOD_GROUPS, REACT } from "../data/care.js";
import { milestoneGroups, vitaminA } from "../model.js";
import { num, plain } from "../lib/num.js";

export const SECTIONS = {
  growth: { t: "Cân đo", n: (m) => m.growth.length, unit: "lần đo" },
  vaccine: { t: "Tiêm chủng", n: (m) => m.shots.length, unit: "mũi đã tiêm" },
  milestone: { t: "Mốc phát triển", n: (m) => m.stones.length + m.ownMilestones.length, unit: "mốc" },
  illness: { t: "Ốm đau", n: (m) => m.ills.length, unit: "lần ốm" },
  food: { t: "Ăn uống", n: (m) => m.foods.length + m.store.list("diet").length, unit: "mục" },
  supplement: { t: "Vitamin và vi chất", n: (m) => m.supps.filter((s) => s.rec).length + m.store.list("rnd").length, unit: "mục" },
};
const at = (dob, d) => (d === dob ? "Lúc sinh" : ageText(dob, d));
const STATUS = { late: "Trễ", due: "Đến lịch", plan: "Đã hẹn", soon: "Sắp đến", later: "Chưa đến", wait: "Đợi mũi trước", open: "Tiêm được" };

const make = {
  growth(m) {
    const { dob } = m.baby, say = (g) => ["w", "l", "h", "wl"].map((k) => g.z[k] != null && judge(k, g.z[k])).filter((j) => j && !j.ok).map((j) => j.t).join(", ") || (Object.values(g.z).some((z) => z != null) ? "Bình thường" : "");
    return {
      charts: ["w", "l"],
      tables: [{ t: "Cân đo", cols: [{ t: "Ngày đo", w: 12, k: "date" }, { t: "Tuổi", w: 17 }, { t: "Cân nặng (kg)", w: 10, k: "num" }, { t: "Chiều cao (cm)", w: 10, k: "num" }, { t: "Vòng đầu (cm)", w: 10, k: "num" }, { t: "Cân theo tuổi (SD)", w: 11, k: "num", x: 1 }, { t: "Cao theo tuổi (SD)", w: 11, k: "num", x: 1 }, { t: "Vòng đầu theo tuổi (SD)", w: 12, k: "num", x: 1 }, { t: "Cân theo chiều cao (SD)", w: 12, k: "num", x: 1 }, { t: "So với chuẩn WHO", w: 22 }, { t: "Ghi chú", w: 26 }, { t: "Người ghi", w: 10, x: 1 }],
        rows: m.growth.map((g) => [g.date, at(dob, g.date), g.w, g.l, g.h, ...["w", "l", "h", "wl"].map((k) => (g.z[k] == null ? null : +g.z[k].toFixed(2))), say(g), g.note, g.by]) }],
      note: "SD là độ lệch chuẩn theo chuẩn tăng trưởng WHO 2006. Từ −2 đến +2 là bình thường.",
    };
  },
  vaccine(m) {
    const { dob } = m.baby, name = Object.fromEntries(m.groups.map((g) => [g.k, g.t])), todo = m.doses.filter((x) => STATUS[x.st]).sort((a, b) => (a.due < b.due ? -1 : 1));
    return { tables: [
      { t: "Đã tiêm", cols: [{ t: "Ngày tiêm", w: 12, k: "date" }, { t: "Tuổi", w: 16 }, { t: "Mũi tiêm", w: 26 }, { t: "Phòng bệnh", w: 28 }, { t: "Tên vắc xin, số lô", w: 22 }, { t: "Nơi tiêm", w: 18 }, { t: "Ghi chú", w: 24 }], rows: [...m.shots].reverse().map((x) => [x.date || null, x.date ? at(dob, x.date) : "", x.t, x.custom ? "" : name[x.g], x.brand, x.place, [x.est && "Ngày ước lượng theo lịch", x.note].filter(Boolean).join(". ")]) },
      { t: "Chưa tiêm", cols: [{ t: "Ngày nên tiêm", w: 14, k: "date" }, { t: "Mũi tiêm", w: 30 }, { t: "Phòng bệnh", w: 34 }, { t: "Tình trạng", w: 16 }], rows: todo.map((x) => [x.due, x.t, name[x.g], STATUS[x.st]]) }],
      note: "Ngày nên tiêm tính theo ngày sinh và mũi trước. Nơi tiêm quyết định lịch thật sau khi khám." };
  },
  milestone(m) {
    const { dob } = m.baby, std = (x) => (x.a ? `${num(x.a, 1)}–${num(x.b, 1)} tháng` : groupName(x.m)), area = (x) => AREAS[x.area] || AREAS.v;
    const got = m.stones.filter((r) => MILESTONE[r.key]).sort((a, b) => ((a.date || "9") < (b.date || "9") ? -1 : 1));
    // Chưa ghi: chỉ nhóm tuổi vừa qua và nhóm sắp tới, liệt kê hết thì dài mà không giúp gì
    const near = milestoneGroups(m, m.age.m), left = [...MOTOR, ...[near.now, near.next].filter(Boolean).flatMap((g) => g.items.map((x) => MILESTONE[x.k]))].filter((x) => !m.milestones.has(x.k) && !TWIN[x.k]);
    return { tables: [
      { t: "Mốc đã đạt", cols: [{ t: "Ngày", w: 12, k: "date" }, { t: "Tuổi của bé", w: 17 }, { t: "Mốc", w: 42 }, { t: "Lĩnh vực", w: 20 }, { t: "Tuổi thường đạt", w: 16 }], rows: got.map((r) => { const x = MILESTONE[r.key]; return [r.date || null, r.date ? at(dob, r.date) : "Không rõ ngày", x.t, area(x), std(x)]; }) },
      { t: "Mốc chưa ghi", cols: [{ t: "Mốc", w: 46 }, { t: "Lĩnh vực", w: 20 }, { t: "Tuổi thường đạt", w: 16 }], rows: left.map((x) => [x.t, area(x), std(x)]) },
      { t: "Kỷ niệm", cols: [{ t: "Ngày", w: 12, k: "date" }, { t: "Tuổi", w: 17 }, { t: "Việc", w: 36 }, { t: "Ghi chú", w: 40 }], rows: m.ownMilestones.map((x) => [x.date || null, x.date ? at(dob, x.date) : "", x.t, x.note]) }],
      note: "Tuổi thường đạt: sáu mốc vận động theo WHO, các mốc khác theo CDC (từ 75% bé trở lên làm được khi tròn tuổi đó). Phần chưa ghi chỉ gồm nhóm tuổi vừa qua và sắp tới." };
  },
  illness(m) {
    return { tables: [
      { t: "Các lần ốm", cols: [{ t: "Bệnh", w: 20 }, { t: "Từ ngày", w: 12, k: "date" }, { t: "Đến ngày", w: 12, k: "date" }, { t: "Số ngày", w: 8, k: "num" }, { t: "Sốt cao nhất (°C)", w: 10, k: "num" }, { t: "Triệu chứng", w: 26 }, { t: "Khám ở đâu", w: 22 }, { t: "Thuốc", w: 26 }, { t: "Ghi chú", w: 24, x: 1 }], rows: [...m.ills].reverse().map((x) => [x.name, x.start, x.end || null, diffDays(x.start, x.end || m.day) + 1, x.max, x.sym, x.place, x.meds, x.note]) },
      { t: "Diễn biến", cols: [{ t: "Ngày", w: 12, k: "date" }, { t: "Giờ", w: 8 }, { t: "Lần ốm", w: 20 }, { t: "Nhiệt độ (°C)", w: 10, k: "num" }, { t: "Thuốc", w: 28 }, { t: "Ghi chú", w: 30 }, { t: "Người ghi", w: 10 }], rows: m.ills.flatMap((x) => x.logs.map((l) => ({ x, l }))).sort((a, b) => (a.l.at < b.l.at ? -1 : 1)).map(({ x, l }) => [l.at.slice(0, 10), l.at.slice(11), x.name, l.temp, l.med, l.note, l.by]) }] };
  },
  food(m) {
    return { tables: [
      { t: "Bữa ăn theo tháng", cols: [{ t: "Tháng tuổi", w: 10, k: "num" }, { t: "Bữa chính mỗi ngày", w: 12, k: "num" }, { t: "Bữa phụ mỗi ngày", w: 12, k: "num" }, { t: "Sữa mỗi ngày (ml)", w: 12, k: "num" }, { t: "Độ thô", w: 24 }, { t: "Ghi chú", w: 40 }], rows: m.store.list("diet").map((x) => ({ ...x, n: +x.key })).sort((a, b) => a.n - b.n).map((x) => [x.n, x.meals, x.snacks, x.milk, x.tex, x.note]) },
      { t: "Món đã thử", cols: [{ t: "Món", w: 24 }, { t: "Nhóm", w: 14 }, { t: "Ăn lần đầu", w: 12, k: "date" }, { t: "Bé ăn thế nào", w: 16 }, { t: "Dễ dị ứng", w: 12 }, { t: "Ghi chú", w: 36 }], rows: [...m.foods].reverse().map((x) => [x.name, FOOD_GROUPS[x.g] || "", x.date || null, REACT[x.r], x.al || "", x.note]) }] };
  },
  supplement(m) {
    const days = Array.from({ length: 30 }, (_, i) => addDays(m.day, -i)), a = vitaminA(m).filter((r) => r.rec), worm = m.rounds("worm");
    return { tables: [
      { t: "Vitamin và vi chất", cols: [{ t: "Loại", w: 26 }, { t: "Nhãn hiệu", w: 22 }, { t: "Liều", w: 24 }, { t: "Bắt đầu", w: 12, k: "date" }, { t: "Dừng", w: 12, k: "date" }, { t: "Số ngày uống trong 30 ngày qua", w: 16, k: "num" }, { t: "Ghi chú", w: 30 }], rows: m.supps.filter((s) => s.rec).map((s) => [s.t, s.own ? "" : s.rec.name, s.rec.dose, s.rec.from || null, s.rec.to || null, days.filter((d) => m.ticked(s.k, d)).length, s.rec.note]) },
      { t: "Vitamin A và tẩy giun", cols: [{ t: "Loại", w: 30 }, { t: "Ngày uống", w: 12, k: "date" }, { t: "Tuổi", w: 17 }, { t: "Ghi chú", w: 40 }], rows: [...a.map((r) => [`Vitamin A đợt tháng ${+r.id.slice(5)}/${r.id.slice(0, 4)}`, r.rec.date, ageText(m.baby.dob, r.rec.date), r.rec.note]), ...worm.map((x) => ["Tẩy giun", x.date, ageText(m.baby.dob, x.date), x.note])].sort((x, y) => (x[1] < y[1] ? -1 : 1)) }] };
  },
};
export function buildReport(m, keys) {
  const b = m.baby;
  return {
    name: b.name, day: m.day,
    info: [["Tên bé", b.name], ["Ngày sinh", fmt(b.dob)], ["Giới tính", b.sex === "female" ? "Nữ" : "Nam"], ["Tuổi", ageText(b.dob, m.day)], ["Ngày xuất", fmt(m.day)]],
    parts: keys.map((k) => ({ k, title: SECTIONS[k].t, ...make[k](m) })),
  };
}
export const fileName = (m, keys, ext) => {
  return `So-cua-be-${[plain(m.baby.name), keys.length === 1 ? plain(SECTIONS[keys[0]].t).toLowerCase() : "", m.day].filter(Boolean).join("-")}.${ext}`;
};
