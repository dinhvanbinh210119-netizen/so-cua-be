import { useState } from "preact/hooks";
import { book, save, openSheet, store, go } from "../app.js";
import { uid } from "../store.js";
import { ageText, fmt, fmtShort } from "../lib/date.js";
import { num } from "../lib/num.js";
import { AREAS, MILESTONES, MILESTONE, MOTOR, TWIN, groupName } from "../data/milestones.js";
import { milestoneGroups, motorState } from "../model.js";
import { Check, Chips, DateField, Icon, Line, Note, Page, Section, Sheet, TextField, dateError, useForm } from "./base.jsx";
import { openExport } from "./export.jsx";

const MEMORIES = ["Mọc răng đầu tiên", "Lần đầu gọi mẹ", "Lần đầu gọi ba", "Cắt tóc lần đầu", "Đi chơi xa lần đầu", "Ngủ xuyên đêm"];

const mark = (k, v) => { const main = TWIN[k] || k; return { ["mot:" + main]: v, ...Object.fromEntries(Object.keys(TWIN).filter((a) => TWIN[a] === main && store.get("mot:" + a)).map((a) => ["mot:" + a, null])) }; };
export const editMilestone = (k) => openSheet(<StoneSheet k={k} />);
function StoneSheet({ k }) {
  const m = book(), old = m.milestones.get(k), x = MILESTONE[TWIN[k] || k], f = useForm({ date: old ? old.date || "" : m.day }), [unknown, setUnknown] = useState(!!old && !old.date);
  const submit = () => { if (!unknown && f.check({ date: dateError(f.v.date, { min: m.baby.dob }) })) return true; save(mark(k, { date: unknown ? "" : f.v.date }), "Đã ghi mốc của bé"); };
  return (
    <Sheet title={x.t} onSave={submit} onDelete={old && (() => save(mark(k, null), "Đã bỏ đánh dấu"))}>
      {x.a && <p class="soft" style="margin-bottom:16px">Bé khỏe mạnh thường làm được lúc {num(x.a, 1)}–{num(x.b, 1)} tháng tuổi.</p>}
      {!unknown && <DateField label="Ngày bé làm được lần đầu" value={f.v.date} onChange={f.set("date")} min={m.baby.dob} error={f.err.date} hint={f.v.date >= m.baby.dob ? `Lúc ${ageText(m.baby.dob, f.v.date)}` : ""} />}
      <Check on={unknown} onChange={setUnknown} label="Không nhớ ngày" />
    </Sheet>
  );
}
export const addMemory = (id, date) => openSheet(<MemorySheet id={id} date={date} />);
function MemorySheet({ id, date }) {
  const m = book(), old = id ? store.get(id) : null, f = useForm({ t: old?.t || "", date: old ? old.date || "" : date || m.day, note: old?.note || "" });
  const submit = () => { if (f.check({ t: f.v.t.trim() ? "" : "Ghi tên mốc", date: dateError(f.v.date, { min: m.baby.dob, need: false }) })) return true; save({ [id || "mst:" + uid()]: f.v }, "Đã ghi kỷ niệm"); };
  return (
    <Sheet title={id ? "Sửa kỷ niệm" : "Thêm kỷ niệm"} onSave={submit} onDelete={id && (() => save({ [id]: null }, "Đã xóa"))}>
      <TextField label="Việc gì" value={f.v.t} onChange={f.set("t")} error={f.err.t} placeholder="Mọc răng đầu tiên" />
      {!id && <div class="field"><Chips items={MEMORIES} value={f.v.t} onPick={f.set("t")} /></div>}
      <DateField label="Ngày" value={f.v.date} onChange={f.set("date")} min={m.baby.dob} error={f.err.date} />
      <TextField label="Ghi chú" area value={f.v.note} onChange={f.set("note")} />
    </Sheet>
  );
}

// Đánh dấu nhanh. Mốc của tuổi đã qua lâu thì để trống ngày, không đoán là hôm nay.
function StoneRow({ x, m, past }) {
  const r = m.milestones.get(x.k);
  return (
    <div class="row stone">
      <Check on={!!r} label={x.t} onChange={(v) => save(mark(x.k, v ? { date: past ? "" : m.day } : null), v ? `Đã ghi: ${x.t}` : "Đã bỏ đánh dấu")} />
      {r && <button type="button" class="link" aria-label={`Sửa ngày: ${x.t}`} onClick={() => editMilestone(x.k)}>{r.date ? fmtShort(r.date) : "Thêm ngày"}</button>}
    </div>
  );
}

export function MotorList({ m }) {
  const X = (v) => `${((v - 3) / 15) * 100}%`, n = m.age.m + m.age.d / 30.4;
  return (
    <div class="motor">
      {MOTOR.map((x) => motorState(m, x)).map((x) => {
        const done = x.rec?.date && (() => { const a = ageText(m.baby.dob, x.rec.date), v = (new Date(x.rec.date) - new Date(m.baby.dob)) / 864e5 / 30.4375; return { a, v }; })();
        return (
          <button type="button" key={x.k} onClick={() => editMilestone(x.k)}>
            <span class="m-h"><span>{x.t}</span><span class={x.st === "done" ? "" : x.st === "late" ? "red" : "soft"}>{x.st === "done" ? (done ? done.a : "Đã làm được") : `${num(x.a, 1)}–${num(x.b, 1)} tháng`}</span></span>
            <svg aria-hidden="true">
              <line x1="0" x2="100%" y1="13" y2="13" stroke="var(--line)" stroke-width="2" />
              <rect x={X(x.a)} width={`${((x.b - x.a) / 15) * 100}%`} y="7" height="12" rx="6" fill={x.st === "late" ? "var(--red-soft)" : "var(--ink-soft)"} stroke={x.st === "late" ? "var(--red)" : "var(--dots)"} stroke-width="1" />
              {n > 3 && n < 18 && <line x1={X(n)} x2={X(n)} y1="1" y2="25" stroke="var(--text)" stroke-width="1.6" />}
              {done && <circle cx={X(Math.max(3.2, Math.min(17.8, done.v)))} cy="13" r="7" fill="var(--ink)" stroke="var(--paper)" stroke-width="2" />}
            </svg>
          </button>
        );
      })}
    </div>
  );
}

export function MilestoneSection({ m, page }) {
  const { n, stones } = page, now = n === m.month, future = page.span[0] > m.day, { now: cur, next } = milestoneGroups(m, n), g = next || cur;
  const left = g.items.filter((x) => !m.milestones.has(x.k)).slice(0, now ? 4 : 5);
  return (
    <Section title="Mốc phát triển" act="Xem tất cả" onAct={() => go("milestones")}>
      {stones.map((x) => <button type="button" class="row" key={x.key} onClick={() => (x.id.startsWith("mst") ? addMemory(x.id) : editMilestone(x.key))}><div>{x.t}{x.note && <small>{x.note}</small>}</div><span class="r">{fmtShort(x.date)}</span></button>)}
      {!now && !future && !stones.length && <p class="soft">Không ghi mốc nào trong tháng này.</p>}
      {(now || future) && (left.length ? <><p class="soft">{now ? `Đa số bé tròn ${groupName(g.m)} làm được những việc này, chạm vào khi bé làm được:` : `Khi tròn ${groupName(g.m)}, đa số bé làm được:`}</p>{now ? left.map((x) => <StoneRow key={x.k} x={x} m={m} />) : <ul class="bul gap-t">{left.map((x) => <li key={x.k}>{x.t}</li>)}</ul>}</> : <p>Bé đã làm được mọi mốc {groupName(g.m)}.</p>)}
    </Section>
  );
}

export function MilestonesPage() {
  const m = book(), n = m.age.m, { now, next } = milestoneGroups(m, n), focus = (next || now).m;
  const missed = now && n - now.m <= 3 ? now.items.filter((x) => !m.milestones.has(x.k)) : [];
  return (
    <Page title="Mốc phát triển" act="Xuất file" onAct={() => openExport("milestone")}>
      <Section title="Vận động"><p class="soft">Dải xanh là khoảng tuổi bé khỏe mạnh đạt được, vạch đứng là hôm nay.</p><MotorList m={m} /><div class="axis" aria-hidden="true"><span>3 tháng</span><span>18 tháng</span></div>
        <p class="soft gap-t">Ca dao nói “chín tháng lò dò biết đi”, nhưng bé khỏe mạnh có thể tự đi lúc 8 đến 17 tháng.</p></Section>
      <Section title="Theo từng tuổi">
        <p class="soft">Mỗi nhóm là những việc từ 75% bé trở lên làm được khi tròn tuổi đó.</p>
        {MILESTONES.map((g) => {
          const done = g.items.filter((x) => m.milestones.has(x.k)).length, past = g.m < n - 1;
          return (
            <details class="fold" key={g.m} open={g.m === focus}>
              <summary><div>{groupName(g.m)}<small>{g.m > n + 3 ? `${g.items.length} mốc` : `${done} trên ${g.items.length} mốc`}</small></div><span class="go"><Icon n="right" size={20} /></span></summary>
              <div class="in-f">{Object.entries(AREAS).map(([a, t]) => { const l = g.items.filter((x) => x.area === a); return l.length > 0 && <div key={a}><h3 class="sub">{t}</h3>{l.map((x) => <StoneRow key={x.k} x={x} m={m} past={past} />)}</div>; })}
                {past && done < g.items.length && <button type="button" class="link" onClick={() => save(Object.assign({}, ...g.items.filter((x) => !m.milestones.has(x.k)).map((x) => mark(x.k, {}))), `Đã đánh dấu hết nhóm ${groupName(g.m)}`)}>Bé làm được hết nhóm này</button>}</div>
            </details>
          );
        })}
        {missed.length > 0 && <Note>Còn {missed.length} mốc {groupName(now.m)} chưa đánh dấu. Nếu bé thật sự chưa làm được, hoặc mất đi kỹ năng đã có, hãy nói với bác sĩ ở lần khám tới.</Note>}
      </Section>
      <Section title="Kỷ niệm" act="Thêm" onAct={() => addMemory()}>
        {m.ownMilestones.length ? m.ownMilestones.map((x) => <Line key={x.id} label={x.t} sub={x.note} onClick={() => addMemory(x.id)}>{fmt(x.date) || "Không rõ ngày"}</Line>) : <p class="soft">Chiếc răng đầu tiên, lần đầu gọi mẹ, lần cắt tóc đầu tiên…</p>}
      </Section>
    </Page>
  );
}

