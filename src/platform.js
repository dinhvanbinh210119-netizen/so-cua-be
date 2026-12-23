// Nhận biết máy và trình duyệt để chỉ đúng cách cài.
const ua = navigator.userAgent;
export const isIPad = /iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
export const isIOS = /iPhone|iPod/.test(ua) || isIPad;
export const isAndroid = /Android/.test(ua);
export const isPhone = isIOS || isAndroid;
export const deviceName = isIPad ? "iPad" : isIOS ? "iPhone" : isAndroid ? "Android" : "Máy tính";

// Trình duyệt nằm trong Zalo, Facebook… không cài app được
export const inApp = /Zalo/i.test(ua) ? "Zalo" : /FBAN|FBAV|FB_IAB/.test(ua) ? (/Messenger|MESSENGER|Orca/i.test(ua) ? "Messenger" : "Facebook") : /Instagram/.test(ua) ? "Instagram" : /TikTok|musical_ly|BytedanceWebview/i.test(ua) ? "TikTok" : /\bLine\//.test(ua) ? "Line" : isAndroid && /; wv\)/.test(ua) ? "ứng dụng này" : "";
export const browser = /CriOS/.test(ua) ? "chrome-ios" : /FxiOS|EdgiOS|OPiOS|OPT\//.test(ua) ? "other-ios" : isIOS ? "safari" : /SamsungBrowser/.test(ua) ? "samsung" : /Firefox/.test(ua) ? "firefox" : /EdgA?\//.test(ua) ? "edge" : /Chrome/.test(ua) ? "chrome" : "other";
// Từ iOS 26 Safari ghi "Version/26", còn phần "OS 18_" thì đứng yên.
export const iosVersion = +(/Version\/(\d+)/.exec(ua)?.[1] || /OS (\d+)_/.exec(ua)?.[1] || 0);

export const chromeVersion = +(/Chrome\/(\d+)/.exec(ua)?.[1] || 0);
// Tên nút trong hướng dẫn phải khớp chữ trên máy: điện thoại để tiếng Việt thì ghi tiếng Việt, còn lại ghi tiếng Anh.
export const phoneVi = /^vi/i.test(navigator.language || "vi");

export const installed = () => matchMedia("(display-mode: standalone)").matches || matchMedia("(display-mode: fullscreen)").matches || navigator.standalone === true;

// Android báo khi có thể cài bằng một nút
let ask = null;
const subs = new Set();
const tell = () => { for (const f of subs) f(); };
addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); ask = e; tell(); });
export let justInstalled = false;
addEventListener("appinstalled", () => { ask = null; justInstalled = true; tell(); });
export const canInstall = () => !!ask;
export const onInstallChange = (f) => { subs.add(f); return () => subs.delete(f); };
export async function install() {
  if (!ask) return false;
  const e = ask; ask = null;
  e.prompt();
  const { outcome } = await e.userChoice;
  if (outcome !== "accepted") ask = null;
  tell();
  return outcome === "accepted";
}

// iPhone: app ngoài màn hình chính không thấy bộ nhớ của Safari, nhưng cookie thì được chép sang lúc thêm (iOS 17.2 trở lên).
const NAME = "gd";
export const leaveCode = (v) => { document.cookie = `${NAME}=${encodeURIComponent(v)}; path=${location.pathname.replace(/[^/]*$/, "")}; max-age=31536000; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}`; };
export const foundCode = () => decodeURIComponent(/(?:^|; )gd=([^;]+)/.exec(document.cookie)?.[1] || "");

export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch {
    const t = Object.assign(document.createElement("textarea"), { value: text, readOnly: true, style: "position:fixed;opacity:0" });
    document.body.append(t); t.select(); const ok = document.execCommand("copy"); t.remove(); return ok;
  }
}
// Giao file cho người dùng: iPhone dùng bảng chia sẻ (lưu vào Tệp, gửi Zalo…), máy khác tải về thư mục Tải xuống.
export async function giveFile(blob, name) {
  const file = new File([blob], name, { type: blob.type });
  if (isIOS && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return "share"; } catch (e) { if (e.name === "AbortError") return "cancel"; if (e.name === "NotAllowedError") return "blocked"; }
  }
  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  return "download";
}
