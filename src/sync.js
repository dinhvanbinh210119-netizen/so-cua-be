// Đồng bộ với kho chung (server/Code.gs). Mỗi lượt gửi các bản ghi chưa gửi và nhận những gì đổi từ lần trước.
export const CODE = /^[A-HJ-NP-Z2-9]{16}$/;
export const cleanCode = (s) => String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
export const showCode = (c) => (c || "").replace(/(.{4})(?=.)/g, "$1-");
export const execUrl = (id) => (/^https?:/.test(id) ? id : `https://script.google.com/macros/s/${id}/exec`);

// Link mời: https://…/#gd=MÃ, thêm &s=… khi kho chung không phải kho ghi sẵn trong app.
export function readInvite(text) {
  const m = /[#?&]gd=([A-Za-z0-9-]+)/.exec(text || ""), s = /[#?&]s=([\w-]{20,})/.exec(text || "");
  const code = cleanCode(m ? m[1] : text);
  return CODE.test(code) ? { code, srv: s ? s[1] : undefined } : null;
}
export const inviteUrl = (base, code, srv, own) => `${base}#gd=${showCode(code)}${srv && srv !== own ? `&s=${srv}` : ""}`;

const TIMEOUT = 25000;

export function createSync({ store, server, device, onNews = () => {}, fetchFn = (...a) => fetch(...a), wait = (f, ms) => setTimeout(f, ms), cancel = (t) => clearTimeout(t) }) {
  let running = null, again = false, timer = null, fails = 0, touched = Date.now();
  const state = { status: "idle", devices: [], error: "" };
  const subs = new Set();
  const set = (patch) => { Object.assign(state, patch); for (const f of [...subs]) f(); };
  const target = () => store.meta.srv || server;
  const ready = () => !!(store.meta.code && target());

  async function call(body) {
    const stop = new AbortController(), t = setTimeout(() => stop.abort(), TIMEOUT);
    try {
      // text/plain để trình duyệt không hỏi trước (Apps Script không trả lời OPTIONS)
      const res = await fetchFn(execUrl(target()), { method: "POST", body: JSON.stringify(body), headers: { "Content-Type": "text/plain;charset=utf-8" }, credentials: "omit", redirect: "follow", signal: stop.signal, ...(typeof document !== "undefined" && document.hidden && !body.nk ? { keepalive: true } : {}) });
      const text = await res.text();
      try { return JSON.parse(text); } catch { return { ok: 0, e: "html" }; }
    } catch { return { ok: 0, e: "net" }; } finally { clearTimeout(t); }
  }
  const hello = (extra) => ({ v: 1, k: store.meta.code, i: store.meta.inst || "", c: store.meta.cur || 0, dv: { id: store.meta.dev, n: store.meta.who || "", os: device || "" }, ...extra });

  async function pass() {
    const out = store.pending(), known = store.meta.inst || "", code = store.meta.code;
    const res = await call(hello({ ch: out.map(({ id, d, u, b, n, x }) => ({ id, d, u, b, n, x: x ? 1 : 0 })) }));
    if (code !== store.meta.code) return true; // vừa đổi sang sổ khác, bỏ kết quả này
    if (!res.ok) { fails++; set({ status: { net: "offline", key: "key", new: "new", full: "full", busy: "offline" }[res.e] || "error", error: res.e || "" }); return false; }
    fails = 0;
    const list = res.ch || [];
    let fresh = [];
    store.batch(() => {
      store.sent(out);
      fresh = store.merge(list);
      if (known !== res.i) store.pendAllExcept([...out, ...list]);
      store.setMeta({ inst: res.i, cur: res.c, last: Date.now() });
    });
    set({ status: "ok", error: "", ...(res.dv ? { devices: res.dv } : {}) });
    if (fresh.length && known) onNews(fresh);
    if (store.pending().length) again = true;
    return true;
  }

  function run() {
    if (!ready()) return Promise.resolve(false);
    if (running) { again = true; return running; }
    cancel(timer);
    set({ busy: true });
    running = (async () => {
      let ok, rounds = 0;
      do { again = false; ok = await pass(); } while (ok && again && ++rounds < 20);
      return ok;
    })().finally(() => { running = null; set({ busy: false }); plan(again); });
    return running;
  }
  // Đang mở app thì hỏi 12 giây một lần, để yên lâu thì thưa dần, mất mạng thì lùi dần.
  // now: có tín hiệu mới (vừa ghi, vừa có mạng lại) đúng lúc lượt trước đang hỏng thì thử lại ngay.
  function plan(now) {
    cancel(timer);
    if (!ready() || (typeof document !== "undefined" && document.hidden) || ["key", "new"].includes(state.status)) return;
    const idle = Date.now() - touched;
    timer = wait(run, now ? 1000 : fails ? Math.min(15000 * fails, 120000) : idle < 180000 ? 12000 : idle < 900000 ? 30000 : 120000);
  }
  const soon = (ms = 700) => { if (!ready() || running) { again = !!running; return; } cancel(timer); timer = wait(run, ms); };

  return {
    state, run, soon, ready, call,
    subscribe(f) { subs.add(f); return () => subs.delete(f); },
    active() { const was = touched; touched = Date.now(); if (touched - was > 180000) soon(0); },
    pause() { cancel(timer); },
    // Vào sổ chung bằng mã. claim: lập kho mới với mã này.
    async join(code, srv, claim) {
      const { code: c0, srv: s0, inst, cur } = store.meta;
      const undo = () => store.setMeta({ code: c0, srv: s0, inst, cur });
      store.setMeta({ code, srv, inst: undefined, cur: undefined });
      if (!target()) { undo(); return "srv"; }
      fails = 0;
      if (claim) {
        const res = await call(hello({ claim: 1 }));
        if (!res.ok) { undo(); return res.e; }
      }
      if (await run()) return "";
      // Sai mã thì trở về như cũ. Mất mạng thì giữ mã, lát nữa tự thử lại.
      if (["key", "new"].includes(state.error)) undo();
      return state.error || "net";
    },
    // Đổi mã: máy nào còn dùng mã cũ sẽ không vào được nữa.
    async changeCode(nk) {
      const res = await call(hello({ nk }));
      if (res.ok) store.setMeta({ code: nk });
      return res.ok ? "" : res.e;
    },
    leave() { cancel(timer); store.setMeta({ left: store.meta.code, code: undefined, srv: undefined, inst: undefined, cur: undefined, last: undefined }); set({ status: "idle", devices: [] }); },
  };
}
