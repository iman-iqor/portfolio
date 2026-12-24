// Shows what the mirror does before asking for the camera: a hand moves, and a page moves with it.
const HAND = [[0, 26], [-11, 20], [-18, 11], [-23, 3], [-28, -4], [-8, 0], [-10, -12], [-11, -20], [-12, -28], [0, -2], [0, -16], [0, -25], [0, -34], [7, 0], [9, -12], [10, -21], [11, -29], [13, 5], [17, -4], [20, -11], [22, -18]];
const PALM = [[0, 1, 2, 3, 4], [0, 5, 9, 13, 17, 0]], FINGERS = [[5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]];
const line = (b: number[]) => b.map((j) => HAND[j].join()).join(" ");

export function Invite({ on, asking, note, onToggle }: { on: "hand" | "eyes" | null; asking: boolean; note: string; onToggle: (what: "hand" | "eyes") => void }) {
  return (
    <div className="invite" data-on={on !== null}>
      <svg viewBox="0 0 210 124" aria-hidden="true">
        <defs>
          <clipPath id="lens"><rect x="1" y="1" width="118" height="122" /></clipPath>
          <clipPath id="page"><rect x="141" y="1" width="68" height="122" /></clipPath>
        </defs>
        <rect x="1" y="1" width="118" height="122" className="box" />
        <circle cx="12" cy="12" r="3.5" className="rec" />
        <g clipPath="url(#lens)"><g transform="translate(60 64)"><g className="demo-hand">
          {PALM.map((b, i) => <polyline key={i} points={line(b)} />)}
          <g className="demo-fingers">
            {FINGERS.map((b, i) => <polyline key={i} points={line(b)} />)}
            {[8, 12, 16, 20].map((j) => <path key={j} className="tip" d={`M${HAND[j].join(" ")}h.01`} />)}
          </g>
          <path className="tip" d={`M${HAND[4].join(" ")}h.01`} />
        </g></g></g>
        <path d="M124 62h12m-4-4 4 4-4 4" className="arrow" />
        <rect x="141" y="1" width="68" height="122" className="box" />
        <g clipPath="url(#page)"><g className="demo-page">
          {[0, 1, 2, 3].map((n) => <g key={n} transform={`translate(149 ${n * 62 - 52})`}><rect width="30" height="7" className={n === 2 ? "red" : "strong"} /><rect y="14" width="52" height="4" /><rect y="23" width="44" height="4" /><rect y="32" width="49" height="4" /></g>)}
        </g></g>
      </svg>
      <div>
        <p className="big">Scroll with your hand</p>
        <p>Open your fist to see the next page. Flick your open hand down to go back.</p>
        <p className="eyes-too">Or use your eyes: what you look at moves.</p>
        <div className="choices">
          <button type="button" className="primary" data-quiet disabled={asking} onClick={() => onToggle("hand")}>{on === "hand" ? "Turn off the mirror" : "Turn on the mirror"}</button>
          <button type="button" className="eyes-too" data-quiet disabled={asking} onClick={() => onToggle("eyes")}>{on === "eyes" ? "Stop tracking" : "Track my eyes"}</button>
        </div>
      </div>
      <p className="note" role="status">{note}</p>
    </div>
  );
}
