// Hướng dẫn cài theo đúng máy và trình duyệt đang mở, có hình từng nút cần chạm.
import { useEffect, useState } from "preact/hooks";
import { store, toast, useWatch } from "../app.js";
import { browser, canInstall, chromeVersion, copyText, inApp, install, iosVersion, isAndroid, isIOS, isIPad, isPhone, installed, justInstalled, onInstallChange, phoneVi } from "../platform.js";
import { ICONS } from "./icons.js";
import { Btn, Note, Page } from "./base.jsx";
import { Qr, keepCode, myInvite } from "./family.jsx";

const glyph = (n) => ICONS[n].replace(/<svg[\s\S]*?>/, "").replace("</svg>", "").replace(/<!--.*?-->/, "");
const G = ({ n, x, y, s = 1, c = "var(--text)" }) => <g transform={`translate(${x} ${y}) scale(${s})`} fill="none" stroke={c} stroke-width="2" stroke-linecap="round" stroke-linejoin="round" dangerouslySetInnerHTML={{ __html: glyph(n) }} />;
const Ring = ({ x, y, w, h, r = 14 }) => <rect x={x} y={y} width={w} height={h} rx={r} fill="none" stroke="var(--red)" stroke-width="3" />;
const T = ({ x, y, children, b, a = "start", c = "var(--text)" }) => <text x={x} y={y} font-size="15" font-weight={b ? 600 : 400} text-anchor={a} fill={c}>{children}</text>;
const SITE = location.hostname.split(".").slice(-2).join(".");
const Fig = ({ h, label, children }) => <svg class="fig" viewBox={`0 0 320 ${h}`} role="img" aria-label={label}>{children}</svg>;

// Tên các nút, đúng như chữ hiện trên máy
const N = phoneVi
  ? { share: "Chia sẻ", more: "Xem thêm", home: "Thêm vào Màn hình chính", add: "Thêm", edit: "Sửa tác vụ", web: "Mở dưới dạng ứng dụng web", cancel: "Hủy", copy: "Sao chép", mark: "Dấu trang", read: "Đọc sau", mark2: "Thêm dấu trang", find: "Tìm trên trang", fav: "Thêm vào Mục ưa thích", inst: "Cài đặt", instCut: "Cài đặt và tạo lối tắt", cut: "Tạo lối tắt", toHome: "Thêm vào màn hình chính", instApp: "Cài đặt ứng dụng", desk: "Trang web cho máy tính", inChrome: "Mở trong Chrome", ssAdd: "Thêm trang vào", ssHome: "Màn hình chính" }
  : { share: "Share", more: "View More", home: "Add to Home Screen", add: "Add", edit: "Edit Actions", web: "Open as Web App", cancel: "Cancel", copy: "Copy", mark: "Bookmarks", read: "Reading List", mark2: "Add Bookmark to…", find: "Find on Page", fav: "Add to Favorites", inst: "Install", instCut: "Install and create shortcut", cut: "Create shortcut", toHome: "Add to Home screen", instApp: "Install app", desk: "Desktop site", inChrome: "Open in Chrome", ssAdd: "Add page to", ssHome: "Home screen" };

const Dot = ({ n, x, t, on }) => <><circle cx={x} cy="34" r="22" fill="var(--paper)" /><G n={n} x={x - 12} y={22} c={on ? "var(--text)" : "var(--soft)"} /><text x={x} y="74" font-size="12" font-weight={on ? 600 : 400} text-anchor="middle" fill={on ? "var(--text)" : "var(--soft)"}>{t}</text></>;
const FIG = {
  // Safari iOS 27: nút ba vạch nằm trong thanh địa chỉ, góc phải là nút các tab
  bar27: <Fig h={76} label="Thanh dưới của Safari, nút ba vạch ở đầu thanh địa chỉ"><rect x="14" y="18" width="40" height="40" rx="20" fill="var(--paper)" /><G n="left" x="22" y="26" c="var(--soft)" /><rect x="62" y="18" width="196" height="40" rx="20" fill="var(--paper)" /><G n="lines" x="76" y="26" /><T x="166" y="43" a="middle" c="var(--soft)">{SITE}</T><G n="refresh" x="228" y="29" s={.75} c="var(--soft)" /><rect x="266" y="18" width="40" height="40" rx="20" fill="var(--paper)" /><G n="copy" x="275" y="27" s={.92} c="var(--soft)" /><Ring x="64" y="14" w="48" h="48" r={24} /></Fig>,
  menu27: <Fig h={118} label={`Bảng hiện ra, chạm dòng ${N.share}`}><rect x="14" y="10" width="236" height="98" rx="18" fill="var(--paper)" /><G n="share" x="30" y="24" /><T x="66" y="41" b>{N.share}</T><line x1="30" x2="234" y1="60" y2="60" stroke="var(--line)" /><G n="book" x="30" y="72" c="var(--soft)" /><T x="66" y="89" c="var(--soft)">{N.mark2}</T><Ring x="20" y="15" w="224" h="42" /></Fig>,
  // Safari iOS 26: thanh dưới gọn, nút ba chấm ở góc phải
  bar26: <Fig h={76} label="Thanh dưới của Safari, nút ba chấm ở góc phải"><rect x="14" y="18" width="40" height="40" rx="20" fill="var(--paper)" /><G n="left" x="22" y="26" c="var(--soft)" /><rect x="62" y="18" width="196" height="40" rx="20" fill="var(--paper)" /><T x="160" y="43" a="middle" c="var(--soft)">{SITE}</T><rect x="266" y="18" width="40" height="40" rx="20" fill="var(--paper)" /><G n="more" x="274" y="26" /><Ring x="262" y="14" w="48" h="48" r={24} /></Fig>,
  menu26: <Fig h={118} label={`Bảng hiện ra, chạm dòng ${N.share}`}><rect x="70" y="10" width="236" height="98" rx="18" fill="var(--paper)" /><G n="share" x="86" y="24" /><T x="122" y="41" b>{N.share}</T><line x1="86" x2="290" y1="60" y2="60" stroke="var(--line)" /><G n="book" x="86" y="72" c="var(--soft)" /><T x="122" y="89" c="var(--soft)">{N.mark2}</T><Ring x="76" y="15" w="224" h="42" /></Fig>,
  // Từ iOS 26, bảng chia sẻ chỉ hiện một hàng nút tròn, phải mở thêm mới thấy dòng cần chạm
  more: <Fig h={90} label={`Hàng nút tròn trong bảng chia sẻ, chạm nút cuối ${N.more}`}><Dot n="copy" x={48} t={N.copy} /><Dot n="bookmark" x={123} t={N.mark} /><Dot n="glasses" x={198} t={N.read} /><Dot n="down" x={272} t={N.more} on /><Ring x="238" y="6" w="68" h="78" r={18} /></Fig>,
  bar18: <Fig h={70} label={`Thanh dưới của Safari, nút ${N.share} ở giữa`}><rect width="320" height="70" fill="var(--paper)" opacity=".6" /><G n="left" x="24" y="23" c="var(--soft)" /><G n="right" x="86" y="23" c="var(--soft)" /><G n="share" x="148" y="23" c="var(--ink)" /><G n="book" x="210" y="23" c="var(--soft)" /><G n="copy" x="272" y="23" c="var(--soft)" /><Ring x="136" y="11" w="48" h="48" r={24} /></Fig>,
  sheet: (above) => <Fig h={118} label={`Danh sách trong bảng chia sẻ, chạm ${N.home}`}><rect x="14" y="10" width="292" height="98" rx="16" fill="var(--paper)" /><T x="66" y="37" c="var(--soft)">{above}</T><line x1="30" x2="290" y1="54" y2="54" stroke="var(--line)" /><G n="squarePlus" x="30" y="68" /><T x="66" y="85" b>{N.home}</T><Ring x="20" y="58" w="280" h="44" /></Fig>,
  add26: <Fig h={132} label={`Chạm ${N.add} ở góc trên bên phải`}><rect x="14" y="10" width="292" height="112" rx="16" fill="var(--paper)" /><G n="x" x="28" y="29" c="var(--soft)" /><T x={phoneVi ? 56 : 80} y="46" b>{N.home}</T><rect x={phoneVi ? 236 : 242} y="24" width={phoneVi ? 60 : 54} height="34" rx="17" fill="#2b7bf3" /><T x={phoneVi ? 266 : 269} y="46" a="middle" b c="#fff">{N.add}</T><Ring x={phoneVi ? 231 : 237} y="19" w={phoneVi ? 70 : 64} h="44" r={22} /><line x1="30" x2="290" y1="74" y2="74" stroke="var(--line)" /><T x="30" y="104">{N.web}</T><rect x="246" y="85" width="44" height="26" rx="13" fill="#30b455" /><circle cx="277" cy="98" r="11" fill="#fff" /></Fig>,
  add18: <Fig h={84} label={`Chạm ${N.add} ở góc trên bên phải`}><rect x="14" y="10" width="292" height="64" rx="16" fill="var(--paper)" /><T x="30" y="47" c="var(--soft)">{N.cancel}</T><T x="156" y="47" a="middle" b>{N.home}</T><T x="290" y="47" a="end" b c="var(--ink)">{N.add}</T><Ring x="246" y="22" w="54" h="40" /></Fig>,
  chrome: <Fig h={64} label="Góc trên bên phải của Chrome có nút ba chấm dọc"><rect width="320" height="64" fill="var(--paper)" opacity=".6" /><rect x="16" y="12" width="236" height="40" rx="20" fill="var(--paper)" /><T x="34" y="37" c="var(--soft)">{SITE}</T><G n="moreV" x="276" y="20" /><Ring x="265" y="9" w="46" h="46" r={23} /></Fig>,
  chromeMenu: (t) => <Fig h={112} label={`Chạm ${t}`}><rect x="60" y="8" width="246" height="96" rx="8" fill="var(--paper)" /><G n="install" x="74" y="22" /><T x="110" y="39" b>{t}</T><G n="list" x="74" y="66" c="var(--soft)" /><T x="110" y="83" c="var(--soft)">{N.desk}</T><Ring x="65" y="13" w="236" h="42" /></Fig>,
};

const Steps = ({ items }) => <ol class="steps">{items.map(([t, s, fig], i) => <li key={i}><p>{t}{s && <small>{s}</small>}</p>{fig && <figure>{fig}</figure>}</li>)}</ol>;

function SafariSteps() {
  const v = iosVersion, find = <>Không có dòng đó thì kéo xuống cuối, chạm <b>{N.edit}</b> rồi thêm vào.</>;
  const old = [
    [<>Kéo bảng lên, chạm <b>{N.home}</b></>, phoneVi ? <>Có máy ghi là <b>Thêm vào MH chính</b>. {find}</> : find, FIG.sheet(N.fav)],
    [<>Chạm <b>{N.add}</b></>, "", FIG.add18]];
  const now = [
    [<>Chạm <b>{N.more}</b></>, "Nút tròn có mũi tên xuống, ở cuối hàng nút.", FIG.more],
    [<>Kéo xuống, chạm <b>{N.home}</b></>, find, FIG.sheet(N.find)],
    [<>Để nguyên nút gạt màu xanh, chạm <b>{N.add}</b></>, "", FIG.add26]];
  if (isIPad) return <Steps items={[[<>Chạm nút <b>{N.share}</b> ở góc trên bên phải Safari</>, "Hình vuông có mũi tên đi lên."], ...(v >= 26 ? now : old)]} />;
  if (v < 26) return <Steps items={[[<>Chạm nút <b>{N.share}</b> ở giữa thanh dưới</>, "Hình vuông có mũi tên đi lên. Không thấy thanh dưới thì kéo nhẹ trang xuống.", FIG.bar18], ...old]} />;
  const first = <>Không thấy nút thì chạm vào thanh địa chỉ nhỏ ở đáy màn hình cho nó hiện ra. Máy có sẵn nút {N.share} (hình vuông có mũi tên đi lên) thì chạm nút đó và bỏ qua bước 2.</>;
  return <Steps items={[
    v >= 27 ? ["Chạm nút ba vạch ở đầu thanh địa chỉ, dưới đáy màn hình", first, FIG.bar27] : ["Chạm nút ba chấm ở góc dưới bên phải", first, FIG.bar26],
    [<>Chạm <b>{N.share}</b></>, "", v >= 27 ? FIG.menu27 : FIG.menu26], ...now]} />;
}
const CopyLink = ({ kind = "soft wide" }) => <Btn kind={kind} icon="copy" onClick={async () => toast((await copyText(myInvite())) ? "Đã chép link" : "Không chép được, hãy chép ở thanh địa chỉ")}>Chép link</Btn>;

function Guide() {
  useWatch(onInstallChange);
  // Android báo "cài được" chậm vài giây sau khi mở trang: chờ một chút rồi mới chỉ cách cài bằng tay
  const [wait, setWait] = useState(isAndroid && !inApp && !installed());
  useEffect(() => { const t = setTimeout(() => setWait(false), 3500); return () => clearTimeout(t); }, []);
  const url = myInvite();
  if (installed()) return <Note icon="check">App đã được cài trên máy này. Muốn cài cho máy khác, vào mục Gia đình rồi gửi link mời.</Note>;
  if (!isPhone) return <><p class="lead">Mở camera điện thoại, quét mã này rồi chạm vào link hiện ra.</p><Qr text={url} /><p class="soft">App này làm cho điện thoại. Trên máy tính vẫn xem và ghi được bình thường.</p><CopyLink /></>;
  const bare = url.replace(/^https?:\/\//, "");
  if (inApp && isAndroid) return <>
    <p class="lead">Link đang mở bên trong {inApp}, ở đây không cài app được. Hãy mở bằng Chrome.</p>
    <a class="btn main wide" href={`intent://${bare}#Intent;scheme=https;package=com.android.chrome;end`}>Mở bằng Chrome</a>
    <p class="soft gap-t">Bấm mà không chuyển thì chạm nút ba chấm ở góc trên, chọn <b>Mở bằng trình duyệt</b>.</p>
    <CopyLink />
  </>;
  if (isIOS && (inApp || browser !== "safari")) return <>
    <p class="lead">{inApp ? `Link đang mở bên trong ${inApp}, ở đây không cài app được. Hãy mở bằng Safari.` : "Trên iPhone, cài bằng Safari là chắc nhất."}</p>
    <a class="btn main wide" href={`x-safari-https://${bare}`}>Mở bằng Safari</a>
    <p class="gap-t" style="margin-bottom:16px">Bấm mà không sang Safari thì làm thế này:</p>
    <Steps items={[["Chép link", <CopyLink />], ["Mở Safari từ màn hình chính"], [<>Chạm giữ thanh địa chỉ, chọn dòng có chữ <b>{phoneVi ? "Dán" : "Paste"}</b></>]]} />
  </>;
  if (isIOS) return <><SafariSteps />{store.meta.code && <div class="aside"><p>Đã cài rồi mà app hỏi link? Chạm nút này, mở app, chọn <b>Vào sổ đã có</b> rồi chạm <b>Dán</b>.</p><CopyLink /></div>}</>;
  if (justInstalled) return <Note icon="check"><b>Đã cài xong.</b> Về màn hình chính, tìm biểu tượng màu vàng tên “Sổ của bé”. Chưa thấy thì đợi vài giây hoặc vuốt lên xem danh sách ứng dụng.</Note>;
  if (canInstall() || wait) return <><p class="lead">Chạm nút dưới, rồi chạm <b>{N.inst}</b> trong bảng hiện ra.</p><Btn kind="main wide" icon="install" disabled={!canInstall()} onClick={install}>{canInstall() ? "Cài app" : "Đang chuẩn bị…"}</Btn></>;
  if (browser === "samsung") return <Steps items={[["Chạm nút ba gạch ở góc dưới bên phải"], [<>Chạm <b>{N.ssAdd}</b>, rồi chọn <b>{N.ssHome}</b></>], [<>Chạm <b>{N.add}</b></>]]} />;
  // Từ bản 150, Chrome gộp hai dòng cũ thành "Cài đặt và tạo lối tắt"
  const row = chromeVersion >= 150 ? N.instCut : N.toHome;
  return <Steps items={[
    ["Chạm nút ba chấm ở góc trên bên phải Chrome", <>Trong bảng có dòng <b>{N.inChrome}</b> thì chạm dòng đó trước, rồi bấm lại nút ba chấm.</>, FIG.chrome],
    [<>Kéo xuống, chạm <b>{row}</b></>, chromeVersion >= 150 ? <>Máy chưa có dòng này thì chạm <b>{N.toHome}</b>.</> : <>Có máy ghi là <b>{N.instApp}</b> hoặc <b>{N.instCut}</b>.</>, FIG.chromeMenu(row)],
    [<>Chạm <b>{N.inst}</b></>, <>Máy hỏi chọn thì lấy <b>{N.inst}</b>, đừng lấy <b>{N.cut}</b>.</>]]} />;
}

// Trên iPhone, địa chỉ trang phải còn mã để biểu tượng ngoài màn hình chính mở đúng sổ
export function readyForIcon() {
  if (!isIOS || installed() || !store.meta.code) return;
  keepCode();
  const hash = new URL(myInvite()).hash;
  if (location.hash !== hash) history.replaceState(history.state, "", hash);
}

export function InstallPage() {
  useEffect(readyForIcon, []);
  return <Page title="Cài app lên điện thoại"><div class="body"><Guide />{!installed() && isPhone && !inApp && <p class="soft gap-t">Cài xong, mở app từ biểu tượng trên màn hình chính. Sổ có sẵn trong đó.</p>}</div></Page>;
}
// Lần đầu mở link trên điện thoại
export function InstallCover({ onSkip }) {
  useWatch(onInstallChange);
  useEffect(readyForIcon, []);
  const [later] = useState(!!store.get("baby"));
  return (
    <div class="cover">
      <img class="logo" src="icons/icon-192.png" alt="" width="72" height="72" />
      <h1>{later ? "Đưa sổ ra màn hình chính" : "Cài Sổ của bé"}</h1>
      <p>{inApp ? "Còn một bước trước khi cài." : `Mất chưa tới một phút. ${isIOS ? "iPhone cài thẳng từ Safari, không qua App Store." : "Cài thẳng từ trình duyệt, không qua CH Play."}`}</p>
      <Guide />
      <div class="end">
        {justInstalled ? null : <p class="soft">Cài xong thì mở app từ biểu tượng trên màn hình chính.</p>}
        <button type="button" class="link quiet" onClick={onSkip}>Để sau, dùng luôn ở đây</button>
      </div>
    </div>
  );
}

