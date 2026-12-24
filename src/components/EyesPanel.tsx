import { useEffect, useRef, useState } from "react";
import { Eyes, type EyeState } from "../engine/eyes";
import { Mirror } from "../engine/mirror";

const HINTS: Record<EyeState, string> = {
  loading: "Getting ready to see your eyes",
  none: "Look at the screen, with your face in the picture",
  learning: "Learning your eyes",
  on: "Look at anything on the page. It moves when you do. Clicking makes me more precise.",
  weak: "I can't read your eyes well enough. Put a light in front of you, sit closer, and try again.",
  failed: "Eye tracking doesn't work in this browser.",
};

/** Shows visitors that their eyes are followed: first a dot to look at, then a ring where they look. */
export function EyesPanel({ onOff }: { onOff: () => void }) {
  const frame = useRef<HTMLDivElement>(null), lines = useRef<HTMLCanvasElement>(null), ring = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<EyeState>("loading"), [place, setPlace] = useState(0);

  useEffect(() => {
    frame.current!.prepend(Mirror.video);
    Mirror.video.play().catch(() => {});
    void Eyes.start(lines.current!, ring.current!, setState, setPlace);
    return () => Eyes.stop();
  }, []);

  useEffect(() => {
    const leave = (e: KeyboardEvent) => { if (e.key === "Escape") onOff(); };
    addEventListener("keydown", leave);
    return () => removeEventListener("keydown", leave);
  }, [onOff]);

  const [x, y] = Eyes.places[place];
  return (
    <>
      <div className="gaze" ref={ring} aria-hidden="true" />
      {state === "learning" && (
        <div className="learning">
          <p>Keep your head still and follow the dot with your eyes. It takes about 12 seconds.</p>
          <i style={{ left: `${x * 100}%`, top: `${y * 100}%` }}><b key={place} /></i>
          <button type="button" onClick={onOff}>Stop</button>
        </div>
      )}
      <aside className="camera" data-eyes={state} aria-label="Your camera">
        <div className="frame" ref={frame}><canvas ref={lines} aria-hidden="true" /></div>
        <p role="status">{HINTS[state]}</p>
        <div>
          {(state === "on" || state === "weak") && <button type="button" onClick={Eyes.again}>{state === "on" ? "Learn again" : "Try again"}</button>}
          <button type="button" onClick={onOff}>Turn off camera</button>
        </div>
      </aside>
    </>
  );
}
