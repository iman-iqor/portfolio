// Understands two movements, the way people flick a page on a phone:
//   a fist that springs open  -> the next page
//   an open hand thrown down  -> the page before
// Coming back from a movement must never count as a movement, and neither must
// putting your hand away. That is most of the work here.
interface Spot { x: number; y: number }
export type Flick = "next" | "back";

export function createFlicks() {
  let open = 0, seen = -9;        // the last picture with a hand in it: 1 = fingers up, 0 = fist
  let empty = 0, emptyAt = -9;    // pictures without a hand since then
  let highest = 0, highAt = -9;   // when the fingers were last up
  let fist = 0, fistAt = -9;      // how long a fist was visible, and when
  let last: Flick | "" = "", lastAt = -9;

  /** t in seconds, wide = width / height of the picture. Returns a flick at the moment it is certain. */
  return function feed(t: number, hand: Spot[] | null, wide: number): Flick | null {
    if (!hand) { if (!empty++) emptyAt = t; return null; }
    const mean = (js: number[]) => js.reduce((sum, j) => sum + hand[j].y, 0) / js.length;
    const far = (a: number, b: number) => Math.hypot((hand[a].x - hand[b].x) * wide, hand[a].y - hand[b].y);
    const size = Math.max(far(0, 9), far(5, 17) * 1.2, 0.02), knuckles = mean([5, 9, 13]);
    const now = (knuckles - mean([8, 12, 16])) / size, upright = hand[0].y - knuckles > size * 0.4;
    const gone = t - seen, since = t - lastAt, before = open;
    const lost = emptyAt - seen < 0.2 ? empty : 0; // really vanished, not just a moment nobody looked
    open = now; seen = t; empty = 0;

    const found = (f: Flick) => { last = f; lastAt = t; fist = 0; highAt = -9; return f; };
    if (gone > 0.9) { fist = 0; highAt = -9; } // the hand was away: start again

    // Down. The camera often loses a thrown hand, so an open hand that vanishes and comes right back counts.
    // A hand that stays away was only put down.
    if (since > 0.45 && gone < 0.9) {
      const vanished = before > 0.55 && (lost > 1 && gone > 0.15 || (lost > 0 && now < 0.5));
      const fell = t - highAt < 0.22 && (now < -0.7 || !upright);      // hanging from the wrist
      const dropped = t - highAt < 0.17 && highest - now > 1.05;       // a hand that closes is slower
      if (vanished || fell || dropped) { const f = found("back"); if (now > 0.55) { highest = now; highAt = t; } return f; }
    }

    if (now > 0.55) {
      highest = now; highAt = t;
      const held = t - fistAt < 0.25 ? fist : 0;
      fist = 0;
      if (last === "back" && since < 0.6) return null;                 // only coming back up
      if (last === "back" && since < 1.7 && held > 0 && held < 0.36) return found("back"); // too short for a fist: still throwing down
      if (held > 0.14 && since > 0.3) return found("next");
    } else if (now < 0.25 && now > -0.7 && upright) {
      fist = t - fistAt < 0.25 ? fist + Math.min(t - fistAt, 0.12) : 0.03;
      fistAt = t;
    }
    return null;
  };
}
