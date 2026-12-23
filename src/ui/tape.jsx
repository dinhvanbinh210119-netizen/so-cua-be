// Thước dây chọn tháng tuổi: kéo ngang, vạch ở giữa là tháng đang xem.
import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import { LAST_MONTH } from "../model.js";

const W = 56, H = 74;
const clamp = (n) => Math.max(0, Math.min(LAST_MONTH, n));
// Vạch chia: giữa ô là vạch dài của tháng, hai bên là vạch tuần
const ticks = Array.from({ length: 4 }, (_, i) => { const x = (i * W) / 4 + W / 8, h = 9; return `M${x} 0v${h}M${x} ${H}v${-h}`; }).join("") + `M${W / 2} 0v17M${W / 2} ${H}v-13`;

export function Tape({ value, now, marks, onChange }) {
  const box = useRef(), timer = useRef(), moved = useRef(false), [near, setNear] = useState(value);
  useLayoutEffect(() => {
    const el = box.current, to = value * W;
    setNear(value);
    if (Math.abs(el.scrollLeft - to) > 2) el.scrollTo({ left: to, behavior: moved.current && !matchMedia("(prefers-reduced-motion: reduce)").matches ? "smooth" : "instant" });
    moved.current = true;
  }, [value]);
  useEffect(() => () => clearTimeout(timer.current), []);
  const settle = () => { const n = clamp(Math.round(box.current.scrollLeft / W)); if (n !== value) onChange(n); };
  const onScroll = () => { setNear(clamp(Math.round(box.current.scrollLeft / W))); clearTimeout(timer.current); timer.current = setTimeout(settle, 140); };
  const onKey = (e) => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 12, PageDown: -12 }[e.key]; if (d) { e.preventDefault(); onChange(clamp(value + d)); } };
  return (
    <div class="tape">
      <div class="tape-s" ref={box} onScroll={onScroll} onKeyDown={onKey} tabIndex={0} role="slider" aria-label="Tháng tuổi đang xem" aria-valuemin={0} aria-valuemax={LAST_MONTH} aria-valuenow={value} aria-valuetext={`${value} tháng tuổi`}>
        <div class="tape-t" style={`width:${(LAST_MONTH + 1) * W}px`}>
          <svg class="tape-k" width="100%" height={H} aria-hidden="true"><defs><pattern id="vach" width={W} height={H} patternUnits="userSpaceOnUse"><path d={ticks} /></pattern></defs><rect width="100%" height={H} fill="url(#vach)" /></svg>
          {Array.from({ length: LAST_MONTH + 1 }, (_, i) => (
            <span key={i} class={`tick${i && i % 12 === 0 ? " year" : ""}${i === near ? " on" : ""}${i > now ? " ahead" : ""}`} onClick={() => onChange(i)}>
              <b>{i}</b>{i > 0 && i % 12 === 0 && <small>{i / 12} tuổi</small>}{marks.has(i) && <i class="dot" />}{i === now && <i class="now" />}
            </span>
          ))}
        </div>
      </div>
      <span class="tape-c" aria-hidden="true" />
    </div>
  );
}
