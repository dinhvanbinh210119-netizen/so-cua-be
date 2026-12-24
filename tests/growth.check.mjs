// So kết quả với bảng ngày gốc của WHO: node tests/growth.check.mjs <bảng WHO đã đổi sang json bằng tools/make_who.py>
import assert from "node:assert";
import fs from "node:fs";
import { zFor, valueAt, zWeightForHeight, judge } from "../src/lib/growth.js";
import { age, ageText, ageFull, addMonths, ageFrac } from "../src/lib/date.js";
const T = JSON.parse(fs.readFileSync(process.argv[2]));
let worst = 0, n = 0;
for (const [sex, s] of [["male", "boys"], ["female", "girls"]]) {
  for (const [kind, name] of [["w", "wfa"], ["l", "lhfa"], ["h", "hcfa"]])
    for (const [x, ...sd] of T[`${name}_${s}`])
      sd.forEach((v, i) => { const e = Math.abs(zFor(kind, sex, x, v) - (i - 3)); worst = Math.max(worst, e); n++; assert(e < 0.03, `${sex} ${kind} ngày ${x} SD${i - 3}: lệch ${e}`); });
  for (const [name, day] of [["wfl", 300], ["wfh", 900]])
    for (const [x, ...sd] of T[`${name}_${s}`])
      sd.forEach((v, i) => { const e = Math.abs(zWeightForHeight(sex, day, x, v) - (i - 3)); worst = Math.max(worst, e); n++; assert(e < 0.03, `${sex} ${name} ${x}cm SD${i - 3}: lệch ${e}`); });
}
console.log(`Z-score: ${n} điểm, lệch nhiều nhất ${worst.toFixed(4)}`);
assert.equal(judge("w", -2.1).ok, false); assert.equal(judge("w", 0).ok, true);
assert.equal(addMonths("2026-01-31", 1), "2026-02-28");
assert.deepEqual(age("2026-01-20", "2026-12-23"), { m: 11, d: 3 });
assert.equal(ageText("2026-01-31", "2026-03-01"), "1 tháng 1 ngày");
assert.equal(ageText("2026-01-20", "2028-01-20"), "2 tuổi");
assert.deepEqual([["2026-01-20", "2026-01-20"], ["2026-01-31", "2026-03-01"], ["2026-01-20", "2026-12-20"], ["2026-01-20", "2028-05-25"]].map((x) => ageFull(...x)), ["0 ngày tuổi", "1 tháng 1 ngày tuổi", "11 tháng tuổi", "28 tháng 5 ngày tuổi"]);
assert(Math.abs(ageFrac("2026-01-20", "2026-12-25") - 11.16) < .02);
assert(valueAt("w", "male", 365, 0) > 9.6 && valueAt("w", "male", 365, 0) < 9.7);
console.log("Ngày tháng: đạt");
