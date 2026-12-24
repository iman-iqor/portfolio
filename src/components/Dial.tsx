import { useEffect, useRef, useState } from "react";
import { PROJECTS } from "../data/projects";
import { Sound } from "../engine/sound";

const STOPS = [{ id: "coding", name: "Start" }, ...PROJECTS.map((p) => ({ id: p.id, name: p.name })), { id: "portrait", name: "About" }, { id: "hand", name: "Contact" }];
const PART = 360 / STOPS.length;
const point = (r: number, deg: number) => { const a = ((deg - 90) * Math.PI) / 180; return `${(Math.cos(a) * r).toFixed(2)} ${(Math.sin(a) * r).toFixed(2)}`; };
const slice = (n: number) => {
  const a = n * PART + 2, b = (n + 1) * PART - 2;
  return `M${point(66, a)}A66 66 0 0 1 ${point(66, b)}L${point(50, b)}A50 50 0 0 0 ${point(50, a)}Z`;
};

/** The site as a ring of memories. The clock in the middle: how long you have been here. */
export function Dial({ section, still }: { section: string; still: boolean }) {
  const [over, setOver] = useState(-1), [time, setTime] = useState(0), ring = useRef<HTMLElement>(null);
  const now = Math.max(0, STOPS.findIndex((s) => s.id === section));

  useEffect(() => {
    const start = Date.now(), tick = setInterval(() => setTime(Math.floor((Date.now() - start) / 1000)), 1000);
    return () => clearInterval(tick);
  }, []);
  useEffect(() => {
    if (still) return;
    const lean = (e: PointerEvent) => {
      ring.current?.style.setProperty("--x", ((e.clientX / innerWidth - 0.5) * 2).toFixed(3));
      ring.current?.style.setProperty("--y", ((e.clientY / innerHeight - 0.5) * 2).toFixed(3));
    };
    addEventListener("pointermove", lean, { passive: true });
    return () => removeEventListener("pointermove", lean);
  }, [still]);

  return (
    <nav className="dial" ref={ring} aria-label="Memory dial">
      <div className="orbit">
        <svg viewBox="-80 -80 160 160">
          <g className="ticks" aria-hidden="true">
            {Array.from({ length: 90 }, (_, i) => <line key={i} y1="-76" y2={i % 9 ? -73 : -70} transform={`rotate(${i * 4})`} />)}
          </g>
          {STOPS.map((s, n) => (
            <a key={s.id} href={`#${s.id === "coding" ? "top" : s.id === "portrait" ? "about" : s.id === "hand" ? "contact" : `at-${s.id}`}`} aria-label={s.name} aria-current={n === now || undefined}
              onPointerEnter={() => setOver(n)} onPointerLeave={() => setOver(-1)} onFocus={() => setOver(n)} onBlur={() => setOver(-1)} onClick={() => Sound.rewind()} data-quiet>
              <path d={slice(n)} />
            </a>
          ))}
          <circle className="inner" r="43" aria-hidden="true" />
          <g className="hand" style={{ transform: `rotate(${(now + 0.5) * PART}deg)` }} aria-hidden="true"><line y1="-49" y2="-38" /></g>
          <text y="-4" className="where" aria-hidden="true">{STOPS[over < 0 ? now : over].name}</text>
          <text y="14" aria-hidden="true">{String(Math.floor(time / 60)).padStart(2, "0")}:{String(time % 60).padStart(2, "0")}</text>
        </svg>
      </div>
    </nav>
  );
}
