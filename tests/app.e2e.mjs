// Thử app như người dùng: hai điện thoại, kho chung giả lập đúng cách Google trả lời.
//   SO_ENGINE=webkit SO_PORT=8801 SO_OUT=/tmp/thu node tests/app.e2e.mjs [tên bài thử]
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { appsScript, serve } from "./apps-script.mjs";
import { site } from "./site.mjs";
import { fromV1 } from "../src/lib/backup.js";
import { addDays, addMonths, ageFull, today } from "../src/lib/date.js";

const pw = createRequire(process.env.SO_TOOLS || "/opt/node-tools/")("playwright");
const ENGINE = process.env.SO_ENGINE || "chromium", only = process.argv[2], OUT = process.env.SO_OUT || `/tmp/so-e2e-${ENGINE}`;
fs.mkdirSync(OUT, { recursive: true });
const root = path.resolve(import.meta.dirname, ".."), dist = path.join(OUT, "site"), port = +process.env.SO_PORT || (ENGINE === "webkit" ? 8792 : 8791), KHO = `http://127.0.0.1:${port}/exec`;
execFileSync("node", [path.join(root, "tools/build.mjs"), "--out", dist], { env: { ...process.env, SO_SERVER: KHO }, stdio: "inherit" });
const script = appsScript(), kho = await serve(script, { port, delay: 120 }), web = await site(dist), browser = await pw[ENGINE].launch();
const IPHONE = pw.devices["iPhone 14"], ANDROID = pw.devices["Pixel 7"], errs = [];

// Ngày sinh bịa, luôn để bé tròn 11 tháng và vài ngày vào hôm chạy thử
const DOB = addDays(addMonths(today(), -11), -3), AGE = ageFull(DOB, today());

async function phone(who, { device = ENGINE === "webkit" ? IPHONE : ANDROID, standalone = true, url = web.url, permissions } = {}) {
  const ctx = await browser.newContext({ locale: "vi-VN", ...device, timezoneId: "Asia/Ho_Chi_Minh", acceptDownloads: true, ...(permissions ? { permissions } : {}) });
  if (standalone) await ctx.addInitScript(() => { Object.defineProperty(navigator, "standalone", { get: () => true }); });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errs.push(`${who}: ${e.stack}`)); p.on("console", (m) => { if (m.type() === "error" && !/ERR_|Failed to load|Could not connect|access control/i.test(m.text())) errs.push(`${who}: ${m.text()}`); });
  await p.goto(url);
  p.tap2 = async (name, o = {}) => p.getByRole("button", { name, exact: true, ...o }).first().click();
  p.nav = async (name) => p.locator(".nav").getByRole("button", { name }).click();
  p.sees = async (t, ms = 5000) => { try { await p.getByText(t).first().waitFor({ state: "visible", timeout: ms }); } catch { await p.screenshot({ path: `${OUT}/loi.png` }); throw new Error(`Không thấy "${t}" (ảnh ${OUT}/loi.png)`); } };
  p.home = () => p.sees(AGE);
  p.row = async (name) => p.locator(".home .row").filter({ hasText: name }).click();
  p.data = () => p.evaluate(() => Object.fromEntries(JSON.parse(localStorage.getItem("so-cua-be") || "[]").filter((r) => !r.x).map((r) => [r.id, r.d])));
  p.meta = () => p.evaluate(() => JSON.parse(localStorage.getItem("so-cua-be:may") || "{}"));
  p.settled = async () => { for (let i = 0; i < 60; i++) { if (await p.evaluate(() => { const m = JSON.parse(localStorage.getItem("so-cua-be:may")); return m.last && !JSON.parse(localStorage.getItem("so-cua-be")).some((r) => r.p); })) return; await p.waitForTimeout(100); } throw new Error("đồng bộ không xong"); };
  return { ctx, p };
}
async function newBook(p, { mode = "Dịch vụ" } = {}) {
  await p.tap2("Lập sổ mới"); await p.getByText("Bố", { exact: true }).click(); await p.tap2("Tiếp tục");
  await p.getByLabel("Tên bé").fill("Bé Thử"); await p.getByLabel("Ngày sinh").fill(DOB); await p.getByText("Bé trai", { exact: true }).click(); await p.getByText(mode, { exact: true }).click(); await p.getByLabel("Cân lúc sinh").fill("3,2");
  await p.tap2("Tiếp tục");
}
const TESTS = {
  async "lập sổ, ghi mũi cũ, mời vợ, hai máy đồng bộ"() {
    script.clear();
    const a = await phone("Bố"), p = a.p;
    await newBook(p); await p.sees("Bé đã tiêm những mũi nào?");
    await p.getByText("BCG", { exact: true }).click(); await p.getByText("6 trong 1 mũi 1", { exact: true }).click(); await p.tap2("Ghi 2 mũi và mở sổ");
    await p.home(); await p.settled();
    const { code } = await p.meta(); assert.match(code, /^[A-Z2-9]{16}$/, "lập luôn sổ chung");
    const d = await p.data(); assert.equal(d["vax:bcg"].est, 1); assert.equal(d["vax:s6_1"].date, addMonths(DOB, 2)); assert.equal(d["gro:birth"].w, 3.2);
    const link = `${web.url}#gd=${code.replace(/(.{4})(?=.)/g, "$1-")}`;
    const b = await phone("Mẹ", { url: link }), q = b.p;
    await q.sees("Sổ của Bé Thử"); await q.getByText("Mẹ", { exact: true }).click(); await q.tap2("Mở sổ"); await q.home();
    assert.equal(new URL(q.url()).hash, "", "mã không nằm lại trên thanh địa chỉ");
    await q.getByRole("button", { name: "Chiều cao – chạm để ghi" }).click(); await q.getByLabel("Cân nặng").fill("9,4"); await q.getByLabel(/Chiều cao/).fill("74.5"); await q.tap2("Lưu"); await q.sees("Đã lưu số đo"); await q.settled();
    const t = Date.now(); await p.sees("Mẹ vừa ghi cân đo", 20000); console.log(`   máy kia thấy sau ${((Date.now() - t) / 1000).toFixed(1)} giây`);
    await p.sees("9,4 kg"); await p.sees("74,5 cm"); assert.deepEqual(Object.values(await p.data()).find((x) => x.w === 9.4), { date: (await p.evaluate(() => new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10))), w: 9.4, l: 74.5 });
    await p.row("Gia đình"); await p.sees("(máy này)"); assert.equal(await p.locator(".row", { hasText: "dùng" }).count(), 2);
    await a.ctx.close(); await b.ctx.close();
  },
  async "trang chủ: tên bé chữ hoa hẹp, tuổi, chiều cao, cân nặng mới nhất, rồi đến các mục"() {
    script.clear();
    const a = await phone("Bố"), p = a.p; await newBook(p); await p.tap2("Để sau, mở sổ"); await p.home();
    const name = p.locator("h1.name"); assert.equal(await name.innerText(), "BÉ THỬ"); assert.match(await name.evaluate((e) => getComputedStyle(e).fontFamily), /^"?So Be Narrow H/);
    // Chữ nào font thiếu thì bề rộng sẽ đổi theo font thay thế
    assert.equal(await p.evaluate(async () => {
      const font = "So Be Narrow H", text = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789ÀÁẢÃẠĂẰẮẲẴẶÂẦẤẨẪẬĐÈÉẺẼẸÊỀẾỂỄỆÌÍỈĨỊÒÓỎÕỌÔỒỐỔỖỘƠỜỚỞỠỢÙÚỦŨỤƯỪỨỬỮỰỲÝỶỸỴ", c = document.createElement("canvas").getContext("2d");
      const width = (ch, other) => { c.font = `40px "${font}", ${other}`; return c.measureText(ch).width; };
      return (await document.fonts.load(`40px "${font}"`)).length ? [...text].filter((ch) => width(ch, "monospace") !== width(ch, "serif")).join("") : "không tải được font";
    }), "");
    // Chiều cao đo sau cân nặng: mỗi số lấy lần đo mới nhất của nó
    for (const [ago, label, value] of [[35, "Cân nặng", "9,2"], [2, /Chiều cao/, "73,5"]]) { await p.tap2("Ghi thêm"); await p.getByRole("button", { name: "Cân nặng, chiều cao" }).click(); await p.getByLabel("Ngày đo").fill(addDays(today(), -ago)); await p.getByLabel(label).fill(value); await p.tap2("Lưu"); await p.sees("Đã lưu số đo"); }
    const day = (ago) => addDays(today(), -ago).split("-").reverse(), short = (ago) => day(ago).slice(0, today().startsWith(day(ago)[2]) ? 2 : 3).join("/");
    const lines = (await p.locator(".home").innerText()).split("\n").map((x) => x.trim()).filter(Boolean), order = ["BÉ THỬ", AGE, "Chiều cao", "73,5 cm", `đo ngày ${short(2)}`, "Cân nặng", "9,2 kg", `đo ngày ${short(35)}`, "Từng tháng", "Cân đo", "Mốc phát triển", "Tiêm chủng", "Ốm đau", "Ăn uống", "Vitamin và vi chất", "Xuất Word, Excel", "Gia đình", "Cài đặt", "Nguồn số liệu"];
    assert.deepEqual(lines.filter((x) => order.includes(x)), order);
    await p.getByRole("button", { name: /^Chiều cao 73,5 cm/ }).click(); assert.equal(await p.getByRole("tab", { name: "Chiều cao" }).getAttribute("aria-selected"), "true"); await p.goBack();
    for (const [row, title = row] of [["Từng tháng"], ["Cân đo"], ["Mốc phát triển"], ["Tiêm chủng"], ["Ốm đau"], ["Ăn uống"], ["Vitamin và vi chất"], ["Xuất Word, Excel"], ["Gia đình"], ["Cài đặt"], ["Nguồn số liệu"]]) { await p.home(); await p.row(row); assert.equal(await p.locator(".bar h1").innerText(), title); await p.goBack(); }
    await a.ctx.close();
  },
  async "mất mạng vẫn mở được app và ghi, có mạng lại thì tự gửi"() {
    script.clear();
    const a = await phone("Bố"), p = a.p; await newBook(p); await p.tap2("Để sau, mở sổ"); await p.settled();
    if (ENGINE === "chromium") await p.evaluate(() => navigator.serviceWorker.ready.then(() => 1));
    await p.waitForTimeout(600); kho.down(true); await a.ctx.setOffline(true);
    if (ENGINE === "chromium") { await p.reload(); await p.home(); }
    await p.tap2("Ghi thêm"); await p.getByRole("button", { name: "Lần ốm mới" }).click(); await p.getByRole("button", { name: "Sốt", exact: true }).click(); await p.tap2("Lưu"); await p.sees("Đang ốm: Sốt"); await p.sees("Chưa có mạng", 30000);
    kho.down(false); await a.ctx.setOffline(false); await p.evaluate(() => dispatchEvent(new Event("online"))); await p.settled(); await p.sees("Đã đồng bộ");
    assert.ok([...script.props.keys()].some((k) => k.startsWith("r:ill:"))); await a.ctx.close();
  },
  async "nút Back về đúng trang, xóa rồi hoàn tác"() {
    script.clear();
    const a = await phone("Bố"), p = a.p; await newBook(p); await p.tap2("Để sau, mở sổ");
    await p.nav("Tiêm chủng"); await p.getByRole("tab", { name: "Theo bệnh" }).click(); await p.nav("Từng tháng"); await p.sees("Tháng này, bé 11 tháng"); await p.goBack(); await p.home(); await p.row("Ăn uống"); await p.getByRole("tab", { name: "Món đã thử" }).click();
    await p.getByRole("button", { name: "Chuối", exact: true }).click(); await p.getByText("Thích", { exact: true }).click(); await p.tap2("Lưu"); await p.sees("Bé đã thử 1 món");
    await p.getByRole("button", { name: "Chuối", exact: true }).click(); await p.tap2("Xóa"); await p.sees("Bé đã thử 0 món"); await p.tap2("Hoàn tác"); await p.sees("Bé đã thử 1 món");
    await p.goBack(); await p.home(); await p.sees("Đã thử 1 món");
    await p.row("Cài đặt"); await p.nav("Cân đo"); await p.sees("Các lần đo"); await p.goBack(); await p.home(); await a.ctx.close();
  },
  async "thước dây đổi tháng, trang tháng đổi theo"() {
    script.clear();
    const a = await phone("Bố"), p = a.p; await newBook(p); await p.tap2("Để sau, mở sổ"); await p.nav("Từng tháng"); const tape = p.getByRole("slider");
    assert.equal(await tape.getAttribute("aria-valuenow"), "11");
    await p.locator(".tick").nth(9).click(); await p.sees("Lúc bé 9 tháng"); await p.waitForTimeout(500);
    const mid = () => p.evaluate(() => { const b = document.querySelector(".tape").getBoundingClientRect(), t = [...document.querySelectorAll(".tick")].map((x) => x.getBoundingClientRect()), c = b.x + b.width / 2; const i = t.findIndex((r) => r.x <= c && r.right > c); return [i, Math.abs(t[i].x + t[i].width / 2 - c)]; });
    let [i, off] = await mid(); assert.equal(i, 9); assert.ok(off < 1.5, `lệch ${off}`);
    await p.locator(".tape-s").evaluate((e) => { e.scrollLeft = 56 * 24; }); await p.sees("Khi bé 24 tháng"); await p.sees("Chạy"); await p.waitForTimeout(400); [i, off] = await mid(); assert.equal(i, 24); assert.ok(off < 1.5);
    await p.tap2("Về tháng này"); await p.sees("Tháng này, bé 11 tháng"); await p.waitForTimeout(700); assert.equal((await mid())[0], 11);
    await p.locator(".tape-s").evaluate((e) => { e.scrollLeft = 99999; }); await p.sees("Khi bé 60 tháng"); await p.waitForTimeout(400); assert.equal((await mid())[0], 60);
    await p.nav("Cân đo"); await p.goBack(); await p.home(); await p.nav("Từng tháng"); await p.sees("Khi bé 60 tháng"); await a.ctx.close();
  },
  async "ghi buổi tiêm, hẹn ngày, đổi cách tiêm"() {
    script.clear();
    const a = await phone("Bố"), p = a.p; await newBook(p); await p.getByRole("button", { name: "Chọn hết" }).click(); await p.getByRole("button", { name: /^Ghi \d+ mũi và mở sổ$/ }).click(); await p.nav("Tiêm chủng");
    await p.getByRole("button", { name: /Cúm nhắc hằng năm \(lần 1\)/ }).click(); await p.getByText("Hẹn ngày", { exact: true }).click(); await p.getByLabel("Ngày hẹn tiêm").fill("2027-07-20"); await p.getByLabel("Nơi tiêm").fill("VNVC"); await p.tap2("Lưu"); await p.sees("Hẹn 20/07/2027");
    await p.tap2("Ghi buổi tiêm"); await p.getByRole("button", { name: "Lưu" }).first().click(); await p.sees("Chọn ít nhất một mũi"); await p.getByRole("button", { name: "Hiện mọi mũi khác" }).click({ timeout: 1000 }).catch(() => {});
    await p.locator("dialog").getByText("Phế cầu mũi nhắc", { exact: true }).click(); await p.getByLabel("Tên vắc xin, số lô của Phế cầu mũi nhắc").fill("Prevenar 20, lô A1"); await p.getByRole("button", { name: "Lưu" }).first().click(); await p.sees("Theo dõi sau tiêm"); await p.tap2("Đóng");
    await p.getByRole("tab", { name: "Đã tiêm" }).click(); await p.sees("Prevenar 20, lô A1");
    await p.getByRole("tab", { name: "Theo bệnh" }).click(); await p.locator("summary", { hasText: "Viêm não Nhật Bản" }).click(); await p.getByText("Jevax 3 mũi (từ 12 tháng)").click(); await p.sees("Viêm não Nhật Bản mũi 3"); assert.equal((await p.data())["vg:vnnb"].plan, "jev"); await a.ctx.close();
  },
  async "nhập file sao lưu của bản cũ, xuất Word và Excel"() {
    script.clear();
    const old = { v: 1, baby: { name: "Bé Cũ", dob: DOB, sex: "female" }, growth: [{ id: "g1", date: "2026-10-10", weight: "8.6", length: "71.5", note: "đo ở trạm <xá> & \"nhà\"" }, { id: "g2", date: "2026-11-10", weight: "8.9", length: "73" }], motor: { w_sit: "2026-07-20" }, ms: {}, vax: { bcg: { s: "done", date: "2026-01-11" } }, customVax: [], ill: [{ id: "i1", name: "Sốt mọc răng", start: "2026-08-10", end: "2026-08-12", temp: "38,5" }], foods: [{ id: "f1", food: "Cháo cá", date: "2026-07-20", react: "allergy" }], supps: { vitd: { on: true, note: "2 giọt" } } };
    const a = await phone("Bố"), p = a.p; await p.locator("input[type=file]").setInputFiles({ name: "so.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(old)) });
    await p.sees("Sổ của Bé Cũ"); await p.getByText("Bố", { exact: true }).click(); await p.tap2("Mở sổ"); await p.home(); assert.equal(Object.keys(await p.data()).length, Object.keys(fromV1(old)).length);
    await p.row("Xuất Word, Excel");
    for (const [label, ext] of [["Excel", "xlsx"], ["Word", "docx"]]) {
      await p.locator(".opts").getByText(label, { exact: true }).click();
      if (ENGINE === "webkit") await p.evaluate(() => { navigator.canShare = () => false; });
      const [f] = await Promise.all([p.waitForEvent("download"), p.getByRole("button", { name: new RegExp(`Xuất cả sổ ra ${label}`) }).click()]);
      assert.match(f.suggestedFilename(), new RegExp(`^So-cua-be-Be-Cu-\\d{4}-\\d\\d-\\d\\d\\.${ext}$`)); await f.saveAs(`${OUT}/xuat.${ext}`);
    }
    await a.ctx.close();
  },
  async "mở trên điện thoại chưa cài thì hiện cách cài"() {
    script.clear();
    const link = `${web.url}#gd=ABCD-EFGH-JKMN-PQRS`;
    const i = await phone("iPhone", { device: IPHONE, standalone: false, url: link });
    await i.p.sees("Cài Sổ của bé"); await i.p.sees(/chạm Thêm vào Màn hình chính/); assert.match(i.p.url(), /#gd=ABCD-EFGH-JKMN-PQRS$/, "giữ mã trên địa chỉ để biểu tượng mở đúng sổ");
    assert.match(await i.p.evaluate(() => document.cookie), /gd=ABCDEFGHJKMNPQRS/); assert.equal(await i.p.locator("link[rel=manifest]").count(), 0); await i.ctx.close();
    const n = await phone("Android", { device: ANDROID, standalone: false, url: link }); await n.p.sees("Cài Sổ của bé"); await n.p.sees("Chạm nút ba chấm ở góc trên bên phải Chrome"); assert.equal(await n.p.locator("link[rel=manifest]").count(), 1); await n.ctx.close();
    const z = await phone("Zalo", { device: { ...ANDROID, userAgent: ANDROID.userAgent + " Zalo android/24121 ZaloTheme/light" }, standalone: false, url: link }); await z.p.sees("Link đang mở bên trong Zalo"); assert.match(await z.p.getByRole("link", { name: "Mở bằng Chrome" }).getAttribute("href"), /^intent:\/\/.*#gd=ABCD-EFGH-JKMN-PQRS#Intent;scheme=https;package=com\.android\.chrome;end$/); await z.ctx.close();
    const c = await phone("Máy tính", { device: { viewport: { width: 1280, height: 800 } }, standalone: false }); await c.p.sees("Lập sổ mới"); await c.ctx.close();
  },
  async "hướng dẫn cài đúng với từng đời máy, đúng tiếng của máy"() {
    script.clear();
    const link = `${web.url}#gd=ABCD-EFGH-JKMN-PQRS`, ios = (v) => `Mozilla/5.0 (iPhone; CPU iPhone OS ${v > 18 ? "18_7" : v + "_5"} like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/${v}.1 Mobile/15E148 Safari/604.1`;
    const droid = (v) => `Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${v}.0.0.0 Mobile Safari/537.36`;
    for (const [device, userAgent, locale, steps] of [
      [IPHONE, ios(27), "vi-VN", ["Chạm nút ba vạch ở đầu thanh địa chỉ", "Chạm Chia sẻ", "Chạm Xem thêm", "chạm Thêm vào Màn hình chính", "Để nguyên nút gạt màu xanh, chạm Thêm"]],
      [IPHONE, ios(27), "en-US", ["Chạm nút ba vạch ở đầu thanh địa chỉ", "Chạm Share", "Chạm View More", "chạm Add to Home Screen", "chạm Add"]],
      [IPHONE, ios(26), "vi-VN", ["Chạm nút ba chấm ở góc dưới bên phải", "Chạm Chia sẻ", "Chạm Xem thêm", "chạm Thêm vào Màn hình chính", "chạm Thêm"]],
      [IPHONE, ios(18), "vi-VN", ["Chạm nút Chia sẻ ở giữa thanh dưới", "chạm Thêm vào Màn hình chính", "Chạm Thêm"]],
      [ANDROID, droid(152), "vi-VN", ["Chạm nút ba chấm ở góc trên bên phải Chrome", "chạm Cài đặt và tạo lối tắt", "Chạm Cài đặt"]],
      [ANDROID, droid(143), "vi-VN", ["Chạm nút ba chấm ở góc trên bên phải Chrome", "chạm Thêm vào màn hình chính", "Chạm Cài đặt"]],
    ]) {
      const x = await phone("Máy", { device: { ...device, userAgent, locale }, standalone: false, url: link }); await x.p.sees("Cài Sổ của bé"); await x.p.sees(steps[0]);
      const got = await x.p.locator(".steps li > p").evaluateAll((l) => l.map((p) => [...p.childNodes].filter((n) => n.nodeName !== "SMALL").map((n) => n.textContent).join("")));
      assert.equal(got.length, steps.length, got.join(" / ")); steps.forEach((t, i) => assert.ok(got[i].includes(t), `${userAgent}: bước ${i + 1} là "${got[i]}"`)); await x.ctx.close();
    }
    const z = await phone("Zalo iPhone", { device: { ...IPHONE, userAgent: ios(27).replace(/Version\/\S+ /, "") + " Zalo iOS/650" }, standalone: false, url: link }); await z.p.sees("Link đang mở bên trong Zalo");
    assert.match(await z.p.getByRole("link", { name: "Mở bằng Safari" }).getAttribute("href"), /^x-safari-https:\/\/.*#gd=ABCD-EFGH-JKMN-PQRS$/); await z.ctx.close();
  },
  async "Android cho cài thì hiện một nút, bấm là gọi bảng cài của máy"() {
    script.clear();
    const { ctx, p } = await phone("Android", { device: ANDROID, standalone: false, url: `${web.url}#gd=ABCD-EFGH-JKMN-PQRS` }); await p.getByRole("button", { name: "Đang chuẩn bị…" }).waitFor();
    await p.evaluate(() => { const e = new Event("beforeinstallprompt", { cancelable: true }); e.prompt = () => { window.hoi = 1; }; e.userChoice = Promise.resolve({ outcome: "accepted" }); dispatchEvent(e); });
    await p.tap2("Cài app"); assert.equal(await p.evaluate(() => window.hoi), 1); await p.evaluate(() => dispatchEvent(new Event("appinstalled"))); await p.sees("Đã cài xong."); await ctx.close();
  },
  async "app trên màn hình chính iPhone lấy mã từ cookie"() {
    script.clear();
    const a = await phone("Bố"); await newBook(a.p); await a.p.tap2("Để sau, mở sổ"); await a.p.settled(); const { code } = await a.p.meta();
    const b = await phone("Mẹ", { device: IPHONE, url: "about:blank" }); await b.ctx.addCookies([{ name: "gd", value: code, url: web.url }]); await b.p.goto(web.url); await b.p.sees("Sổ của Bé Thử"); await a.ctx.close(); await b.ctx.close();
  },
  async "iPhone đổi mã rồi mở lại từ biểu tượng cũ thì không hỏi lại"() {
    script.clear();
    const a = await phone("Bố", { device: IPHONE }), p = a.p; await newBook(p); await p.tap2("Để sau, mở sổ"); await p.settled(); const { code } = await p.meta(), icon = `${web.url}#gd=${code}`;
    await p.row("Gia đình"); await p.tap2("Đổi mã mời"); await p.locator("dialog").getByRole("button", { name: "Đổi mã" }).click(); await p.sees("Đã đổi mã");
    const now = (await p.meta()).code; assert.notEqual(now, code);
    await p.goto("about:blank"); await p.goto(icon); await p.home(); await p.waitForTimeout(700); assert.equal(await p.locator("dialog").count(), 0); assert.equal((await p.meta()).code, now);
    await p.row("Gia đình"); await p.tap2("Thôi dùng chung trên máy này"); await p.locator("dialog").getByRole("button", { name: "Thôi dùng chung" }).click(); await p.sees("Máy này đã thôi dùng chung");
    await p.goto("about:blank"); await p.goto(`${web.url}#gd=${now}`); await p.home(); await p.waitForTimeout(700); assert.equal(await p.locator("dialog").count(), 0); assert.equal((await p.meta()).code, undefined); await a.ctx.close();
  },
  async "link sai mã thì báo rõ và cho quay lại"() {
    script.clear();
    const a = await phone("Bố"); await newBook(a.p); await a.p.tap2("Để sau, mở sổ"); await a.p.settled(); await a.ctx.close();
    const b = await phone("Lạ", { url: `${web.url}#gd=ABCD-EFGH-JKMN-PQRS` }); await b.p.sees("Link hoặc mã này không còn dùng được"); await b.p.tap2("Quay lại"); await b.p.sees("Lập sổ mới"); await b.ctx.close();
  },
};
let bad = 0;
for (const [name, run] of Object.entries(TESTS)) {
  if (only && !new RegExp(only).test(name)) continue;
  const t = Date.now();
  try { await run(); console.log(`✓ ${name} (${((Date.now() - t) / 1000).toFixed(1)}s)`); } catch (e) { bad++; console.log(`✗ ${name}\n   ${e.message.split("\n").slice(0, 6).join("\n   ")}`); }
}
if (errs.length) { bad++; console.log("Lỗi trong trang:\n" + [...new Set(errs)].slice(0, 6).join("\n")); }
await browser.close(); await web.close(); await kho.close();
console.log(bad ? `${bad} bài hỏng` : "Đạt hết"); process.exit(bad ? 1 : 0);
