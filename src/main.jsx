import { render } from "preact";
import { store, sync, tab, toast, useRoute, useWatch, book, openSheet, closeSheet } from "./app.js";
import { readInvite } from "./sync.js";
import { foundCode, installed, isIOS, isPhone } from "./platform.js";
import { Icon, Sheets, Toast, confirmSheet } from "./ui/base.jsx";
import { Home, quickAdd } from "./ui/home.jsx";
import { MonthPage } from "./ui/month.jsx";
import { GrowthPage, addGrowth } from "./ui/growth.jsx";
import { VaccinesPage, addVisit } from "./ui/vaccines.jsx";
import { MilestonesPage } from "./ui/milestones.jsx";
import { IllsPage, IllPage, addIll, addLog } from "./ui/illness.jsx";
import { FoodPage } from "./ui/food.jsx";
import { SuppsPage } from "./ui/supps.jsx";
import { ExportPage } from "./ui/export.jsx";
import { FamilyPage, keepCode, syncErrorText } from "./ui/family.jsx";
import { InstallCover, InstallPage } from "./ui/install.jsx";
import { SettingsPage, SourcesPage, applyTheme } from "./ui/settings.jsx";
import { Start, ready } from "./ui/start.jsx";

const PAGES = { home: Home, month: MonthPage, growth: GrowthPage, vaccines: VaccinesPage, milestones: MilestonesPage, ills: IllsPage, ill: IllPage, food: FoodPage, supps: SuppsPage, export: ExportPage, family: FamilyPage, install: InstallPage, settings: SettingsPage, sources: SourcesPage };

function Nav({ page }) {
  const here = ["month", "growth", "vaccines"].includes(page) ? page : "home";
  const item = (k, icon, t) => <button type="button" aria-current={here === k ? "page" : undefined} onClick={() => tab(k)}><Icon n={icon} size={24} />{t}</button>;
  return <nav class="nav" aria-label="Các trang chính">{item("home", "house", "Trang chủ")}{item("month", "days", "Từng tháng")}<button type="button" class="add" aria-label="Ghi thêm" onClick={quickAdd}><span><Icon n="plus" size={28} /></span></button>{item("growth", "ruler", "Cân đo")}{item("vaccines", "syringe", "Tiêm chủng")}</nav>;
}
const covered = () => isPhone && !installed() && !store.meta.skip;

function App() {
  useWatch(store.subscribe);
  const r = useRoute(), Page = PAGES[r.page] || Home;
  const body = covered() ? <InstallCover onSkip={() => store.setMeta({ skip: 1 })} /> : !ready() ? <Start /> : <><Page key={`${r.page}${r.i}`} /><Nav page={r.page} /></>;
  return <>{body}<Sheets /><Toast /></>;
}

/* ---------- Mở app ---------- */
applyTheme();
if (!isIOS) document.head.append(Object.assign(document.createElement("link"), { rel: "manifest", href: "manifest.webmanifest" }));

// Mã gia đình đến từ link mời; trên iPhone, app ngoài màn hình chính còn lấy được từ cookie Safari chép sang.
const invite = readInvite(location.hash) || (/[?&]gd=/.test(location.search) && readInvite(location.search)) || (!store.meta.code && installed() && foundCode() && readInvite("#gd=" + foundCode())) || null;
// Địa chỉ của biểu tượng iPhone cố định từ lúc cài, nên chỉ nghe theo nó khi máy chưa vào sổ nào và cũng chưa tự rời sổ đó.
const stale = isIOS && installed() && (store.meta.code || store.meta.left === invite?.code);
if (invite && invite.code !== store.meta.code && !stale) {
  if (!store.get("baby")) store.setMeta({ ...invite, inst: undefined, cur: undefined, last: undefined });
  else setTimeout(() => confirmSheet({ title: "Vào sổ chung", text: "Link này mở một sổ chung khác với sổ đang dùng. Những gì đã ghi trên máy này sẽ được gộp vào đó.", yes: "Vào sổ này", danger: false, onYes: async () => { const e = await sync.join(invite.code, invite.srv); toast(e ? syncErrorText(e) : "Đã vào sổ chung"); } }), 300);
}
if (store.meta.code) keepCode();
if (/gd=/.test(location.hash + location.search) && !(isIOS && !installed())) history.replaceState(history.state, "", location.pathname);

render(<App />, document.getElementById("app"));

// Lối tắt khi nhấn giữ biểu tượng app
const quick = /[?&]ghi=(\w+)/.exec(location.search)?.[1];
if (quick && ready() && !covered()) { history.replaceState(history.state, "", location.pathname); ({ cando: addGrowth, tiem: () => addVisit(), om: () => { const s = book().sick[0]; s ? addLog(s.key) : addIll(); } })[quick]?.(); }

/* ---------- Giữ đồng bộ ---------- */
const wake = () => { if (!covered()) sync.soon(0); };
wake();
addEventListener("storage", (e) => store.absorb(e.key, e.newValue));
addEventListener("online", wake);
const keys = (on) => document.documentElement.classList.toggle("kb", on);
addEventListener("pointerdown", () => { keys(false); sync.active(); }, { passive: true });
addEventListener("keydown", (e) => { if (/^(Tab|Arrow|Page)/.test(e.key) && !e.target.matches?.("input, textarea") || e.key === "Tab") keys(true); });
let lastCheck = Date.now();
document.addEventListener("visibilitychange", () => {
  if (document.hidden) { if (store.pending().length) sync.run(); sync.pause(); return; }
  store.batch(() => store.setMeta({})); // vẽ lại, có thể đã sang ngày mới
  wake();
  if (Date.now() - lastCheck > 36e5) { lastCheck = Date.now(); navigator.serviceWorker?.getRegistration().then((x) => x?.update()).catch(() => {}); }
});
navigator.storage?.persist?.().catch(() => {});

if ("serviceWorker" in navigator && !__DEV__) {
  const had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register("sw.js").catch(() => {});
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (had) toast("App vừa có bản mới", { act: ["Mở lại", () => location.reload()], ms: 15000 }); });
}
Object.assign(window, __DEV__ ? { so: { store, sync, openSheet, closeSheet, book } } : {});
