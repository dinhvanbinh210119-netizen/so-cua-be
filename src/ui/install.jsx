// Hướng dẫn cài theo đúng máy và trình duyệt đang mở, có hình từng nút cần chạm.
import { useEffect, useState } from "preact/hooks";
import { store, toast, useWatch } from "../app.js";
import { browser, canInstall, copyText, inApp, install, iosVersion, isAndroid, isIOS, isIPad, isPhone, installed, justInstalled, onInstallChange } from "../platform.js";
import { ICONS } from "./icons.js";
import { Btn, Note, Page } from "./base.jsx";
import { Qr, keepCode, myInvite } from "./family.jsx";

const glyph = (n) => ICONS[n].replace(/<svg[\s\S]*?>/, "").replace("</svg>", "").replace(/<!--.*?-->/, "");
const G = ({ n, x, y, s = 1, c = "var(--text)" }) => <g transform={`translate(${x} ${y}) scale(${s})`} fill="none" stroke={c} stroke-width="2" stroke-linecap="round" stroke-linejoin="round" dangerouslySetInnerHTML={{ __html: glyph(n) }} />;
const Ring = ({ x, y, w, h, r = 14 }) => <rect x={x} y={y} width={w} height={h} rx={r} fill="none" stroke="var(--red)" stroke-width="3" />;
const T = ({ x, y, children, b, a = "start", c = "var(--text)" }) => <text x={x} y={y} font-size="15" font-weight={b ? 600 : 400} text-anchor={a} fill={c}>{children}</text>;
const SITE = location.hostname.split(".").slice(-2).join(".");
const Fig = ({ h, label, children }) => <svg class="fig" viewBox={`0 0 320 ${h}`} role="img" aria-label={label}>{children}</svg>;

const FIG = {
  // Safari iOS 26 trở lên: thanh dưới gọn, nút ba chấm ở góc phải
  bar26: <Fig h={76} label="Thanh dưới của Safari, nút ba chấm ở góc phải"><rect x="14" y="18" width="40" height="40" rx="20" fill="var(--paper)" /><G n="left" x="22" y="26" /><rect x="62" y="18" width="196" height="40" rx="20" fill="var(--paper)" /><T x="160" y="43" a="middle" c="var(--soft)">{SITE}</T><rect x="266" y="18" width="40" height="40" rx="20" fill="var(--paper)" /><G n="more" x="274" y="26" /><Ring x="262" y="14" w="48" h="48" r={24} /></Fig>,
  menu26: <Fig h={118} label="Bảng hiện ra, chạm dòng Chia sẻ"><rect x="70" y="10" width="236" height="98" rx="18" fill="var(--paper)" /><G n="share" x="86" y="24" /><T x="122" y="41" b>Chia sẻ</T><line x1="86" x2="290" y1="60" y2="60" stroke="var(--line)" /><G n="book" x="86" y="72" /><T x="122" y="89" c="var(--soft)">Thêm dấu trang</T><Ring x="76" y="15" w="224" h="42" /></Fig>,
  bar18: <Fig h={70} label="Thanh dưới của Safari, nút Chia sẻ ở giữa"><rect width="320" height="70" fill="var(--paper)" opacity=".6" /><G n="left" x="24" y="23" c="var(--soft)" /><G n="right" x="86" y="23" c="var(--soft)" /><G n="share" x="148" y="23" c="var(--ink)" /><G n="book" x="210" y="23" c="var(--soft)" /><G n="copy" x="272" y="23" c="var(--soft)" /><Ring x="136" y="11" w="48" h="48" r={24} /></Fig>,
  sheet: (t) => <Fig h={118} label={`Bảng chia sẻ, kéo lên và chạm ${t}`}><rect x="14" y="10" width="292" height="98" rx="16" fill="var(--paper)" /><T x="30" y="37" c="var(--soft)">Thêm vào Mục ưa thích</T><line x1="30" x2="290" y1="52" y2="52" stroke="var(--line)" /><T x="30" y="85" b>{t}</T><G n="squarePlus" x="268" y="68" /><Ring x="20" y="58" w="280" h="44" /></Fig>,
  add: (t, web) => <Fig h={web ? 128 : 84} label="Chạm Thêm ở góc trên bên phải"><rect x="14" y="10" width="292" height={web ? 108 : 64} rx="16" fill="var(--paper)" /><T x="30" y="47" c="var(--soft)">Hủy</T><T x="152" y="47" a="middle" b>{t}</T><T x="290" y="47" a="end" b c="var(--ink)">Thêm</T><Ring x="246" y="22" w="54" h="40" />{web && <><line x1="30" x2="290" y1="72" y2="72" stroke="var(--line)" /><T x="30" y="101">Mở dưới dạng ứng dụng web</T><rect x="246" y="82" width="44" height="26" rx="13" fill="#30b455" /><circle cx="277" cy="95" r="11" fill="#fff" /></>}</Fig>,
  chrome: <Fig h={64} label="Góc trên bên phải của Chrome có nút ba chấm dọc"><rect width="320" height="64" fill="var(--paper)" opacity=".6" /><rect x="16" y="12" width="236" height="40" rx="20" fill="var(--paper)" /><T x="34" y="37" c="var(--soft)">{SITE}</T><G n="moreV" x="276" y="20" /><Ring x="265" y="9" w="46" h="46" r={23} /></Fig>,
  chromeMenu: <Fig h={112} label="Chạm Thêm vào màn hình chính hoặc Cài đặt ứng dụng"><rect x="60" y="8" width="246" height="96" rx="8" fill="var(--paper)" /><G n="install" x="74" y="22" /><T x="110" y="39" b>Thêm vào màn hình chính</T><G n="list" x="74" y="66" c="var(--soft)" /><T x="110" y="83" c="var(--soft)">Trang web cho máy tính</T><Ring x="65" y="13" w="236" h="42" /></Fig>,
};

const Steps = ({ items }) => <ol class="steps">{items.map(([t, s, fig], i) => <li key={i}><p>{t}{s && <small>{s}</small>}</p>{fig && <figure>{fig}</figure>}</li>)}</ol>;

function SafariSteps() {
  const v = iosVersion, main = "Thêm vào Màn hình chính", pull = <>Kéo bảng lên, chạm <b>{main}</b></>, tap = <>Chạm <b>Thêm</b></>;
  const find = <>Không thấy thì kéo xuống cuối, chạm <b>Sửa tác vụ</b> rồi thêm dòng đó.</>, miss = <>Có máy ghi là <b>Thêm vào MH chính</b>. {find}</>;
  if (isIPad) return <Steps items={[["Chạm nút Chia sẻ ở góc trên bên phải Safari", "Hình vuông có mũi tên đi lên."], [pull, miss, FIG.sheet(main)], [tap, "", FIG.add(main, v >= 26)]]} />;
  if (v >= 26) return <Steps items={[
    ["Chạm nút ba chấm ở góc dưới bên phải", "Nếu thấy sẵn nút Chia sẻ (hình vuông có mũi tên đi lên) thì chạm nút đó và bỏ qua bước 2.", FIG.bar26],
    [<>Chạm <b>Chia sẻ</b></>, "", FIG.menu26],
    [pull, find, FIG.sheet(main)],
    [<>Để nguyên nút gạt màu xanh, chạm <b>Thêm</b></>, "", FIG.add(main, true)]]} />;
  return <Steps items={[
    [<>Chạm nút <b>Chia sẻ</b> ở giữa thanh dưới</>, "Hình vuông có mũi tên đi lên. Không thấy thanh dưới thì kéo nhẹ trang xuống.", FIG.bar18],
    [pull, miss, FIG.sheet(main)],
    [tap, "", FIG.add(main, false)]]} />;
}
const CopyLink = ({ kind = "soft wide" }) => <Btn kind={kind} icon="copy" onClick={async () => toast((await copyText(myInvite())) ? "Đã chép link" : "Không chép được, hãy chép ở thanh địa chỉ")}>Chép link</Btn>;

function Guide() {
  useWatch(onInstallChange);
  const url = myInvite();
  if (installed()) return <Note icon="check">App đã được cài trên máy này. Muốn cài cho máy khác, vào mục Gia đình rồi gửi link mời.</Note>;
  if (!isPhone) return <><p class="lead">Mở camera điện thoại, quét mã này rồi chạm vào link hiện ra.</p><Qr text={url} /><p class="soft">App này làm cho điện thoại. Trên máy tính vẫn xem và ghi được bình thường.</p><CopyLink /></>;
  if (inApp) {
    const bare = url.replace(/^https?:\/\//, "");
    return <>
      <p class="lead">Link đang mở bên trong {inApp}, ở đây không cài app được. Hãy mở bằng {isIOS ? "Safari" : "Chrome"}.</p>
      {isAndroid ? <><a class="btn main wide" href={`intent://${bare}#Intent;scheme=https;package=com.android.chrome;end`}>Mở bằng Chrome</a><p class="soft gap-t">Nếu bấm mà không chuyển: chạm nút ba chấm ở góc trên, chọn <b>Mở bằng trình duyệt</b>.</p></>
        : <Steps items={[["Chạm nút ba chấm ở góc trên bên phải"], [<>Chọn <b>Mở bằng trình duyệt</b>, hoặc <b>Mở trong Safari</b></>], ["Không có dòng đó thì chép link ở dưới, mở Safari rồi dán vào thanh địa chỉ"]]} />}
      <CopyLink />
    </>;
  }
  if (isIOS && browser !== "safari") return <><p class="lead">Trên iPhone, cài bằng Safari là chắc nhất.</p><Steps items={[["Chép link ở dưới"], [<>Mở Safari, chạm giữ thanh địa chỉ, chọn <b>Dán và tìm</b></>], ["Làm theo hướng dẫn hiện ra trong Safari"]]} /><CopyLink kind="main wide" /></>;
  if (isIOS) return <><SafariSteps />{store.meta.code && <div class="aside"><p>Đã cài rồi mà app hỏi link? Chạm nút này, mở app, chọn <b>Vào sổ đã có</b> rồi chạm <b>Dán</b>.</p><CopyLink /></div>}</>;
  if (justInstalled) return <Note icon="check"><b>Đã cài xong.</b> Về màn hình chính, tìm biểu tượng màu vàng tên “Sổ của bé”. Chưa thấy thì đợi vài giây hoặc vuốt lên xem danh sách ứng dụng.</Note>;
  if (canInstall()) return <><p class="lead">Chạm nút dưới, rồi chạm <b>Cài đặt</b> trong bảng hiện ra.</p><Btn kind="main wide" icon="install" onClick={install}>Cài app</Btn></>;
  if (browser === "samsung") return <Steps items={[["Chạm nút ba gạch ở góc dưới bên phải"], [<>Chạm <b>Thêm trang vào</b>, rồi chọn <b>Màn hình chính</b></>], [<>Chạm <b>Thêm</b></>]]} />;
  return <Steps items={[["Chạm nút ba chấm ở góc trên bên phải Chrome", "", FIG.chrome], [<>Chạm <b>Thêm vào màn hình chính</b>, hoặc <b>Cài đặt ứng dụng</b></>, <>Không thấy dòng nào như vậy thì chạm <b>Mở trong Chrome</b> trước.</>, FIG.chromeMenu], [<>Chạm <b>Cài đặt</b></>]]} />;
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

