// The colours of the dots, and one small timing helper.
export const COLOURS = ["#465159", "#87949c", "#c3cdd2", "#ffffff", "#ff3b30"];
export const STEEL = 0, GREY = 1, SILVER = 2, WHITE = 3, RED = 4;

export function colourFor(brightness: number) {
  return brightness < 0.3 ? STEEL : brightness < 0.58 ? GREY : brightness < 0.83 ? SILVER : WHITE;
}

/** 0 before `from`, 1 after `to`, smooth in between. */
export function ease(t: number, from: number, to: number) {
  const k = Math.min(1, Math.max(0, (t - from) / (to - from)));
  return k * k * (3 - 2 * k);
}
