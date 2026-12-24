import { useEffect, useRef, useState } from "react";
import { BREAK, EYE, NAMED, WELCOME, playOpening } from "../engine/opening";
import { Sound } from "../engine/sound";

/** Browsers only allow sound after a click, so the dark screen waits for one. */
export function Opening({ onReveal, onDone }: { onReveal: () => void; onDone: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null), first = useRef<HTMLButtonElement>(null), stop = useRef(() => {});
  const [playing, setPlaying] = useState(false);

  useEffect(() => { first.current?.focus({ preventScroll: true }); return () => stop.current(); }, []);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") finish(); };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  });

  function enter(sound: boolean) {
    Sound.set(sound);
    setPlaying(true);
    const quiet = Sound.opening({ eye: EYE, welcome: WELCOME, named: NAMED, end: BREAK });
    const end = playOpening(canvas.current!, onReveal, onDone);
    stop.current = () => { quiet(); end(); };
  }
  function finish() { stop.current(); onReveal(); onDone(); }

  return (
    <div className="opening" data-playing={playing}>
      <canvas ref={canvas} aria-hidden="true" />
      {playing ? (
        <button type="button" className="skip-opening" data-quiet onClick={finish}>Skip</button>
      ) : (
        <div className="gate">
          <span className="standby" aria-hidden="true" />
          <button ref={first} type="button" data-quiet onClick={() => enter(true)}>Turn on the screen</button>
          <button type="button" data-quiet className="plain" onClick={() => enter(false)}>Turn it on without sound</button>
        </div>
      )}
    </div>
  );
}
