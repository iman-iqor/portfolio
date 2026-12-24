import { useEffect, useRef, useState } from "react";
import { HandControl, type HandState } from "../engine/hands";
import { Mirror } from "../engine/mirror";

const HINTS: Record<HandState, string> = {
  loading: "Getting ready to see your hands",
  none: "Raise your hand",
  rest: "Open your fist for the next page. Flick your hand down to go back.",
  next: "Next page",
  back: "Page before",
  wave: "Wave high to go up, low to go down",
};

interface Props { you: boolean; onYou: () => void; onOff: () => void }

/** Shows visitors themselves, with their hands traced on top. */
export function CameraPanel({ you, onYou, onOff }: Props) {
  const frame = useRef<HTMLDivElement>(null), lines = useRef<HTMLCanvasElement>(null);
  const [state, setState] = useState<HandState>("loading");

  useEffect(() => {
    frame.current!.prepend(Mirror.video);
    Mirror.video.play().catch(() => {});
    HandControl.start(lines.current!, setState);
    return () => HandControl.stop();
  }, []);

  return (
    <aside className="camera" data-hand={state} aria-label="Your camera">
      <div className="frame" ref={frame}><canvas ref={lines} aria-hidden="true" /></div>
      <p role="status">{HINTS[state]}</p>
      <div>
        <button type="button" onClick={onYou}>{you ? "Back to the page" : "See me in dots"}</button>
        <button type="button" onClick={onOff}>Turn off camera</button>
      </div>
    </aside>
  );
}
