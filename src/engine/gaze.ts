// Turns a face into a point on the screen. A webcam can't measure where someone looks,
// but it can learn it: the visitor follows a dot, and we find which eye position goes with which place.

export interface Spot { x: number; y: number }
/** What the eyes and the head are doing, as a few plain numbers. */
export type Look = number[];
export interface Sample { look: Look; x: number; y: number } // x and y go from 0 to 1 across the window

const EYES = [
  { left: 33, right: 133, top: 159, bottom: 145, iris: 468 },
  { left: 362, right: 263, top: 386, bottom: 374, iris: 473 },
];
const NOSE = 1;

/** Returns null when the eyes are shut or too small to read. */
export function read(face: Spot[], aspect: number): Look | null {
  const at = (i: number) => ({ x: face[i].x * aspect, y: face[i].y });
  let across = 0, down = 0, open = 0;
  const middles: Spot[] = [];
  for (const e of EYES) {
    const a = at(e.left), b = at(e.right), iris = at(e.iris), top = at(e.top), bottom = at(e.bottom);
    const wide = Math.hypot(b.x - a.x, b.y - a.y);
    if (wide < 0.02) return null;
    const ux = (b.x - a.x) / wide, uy = (b.y - a.y) / wide, m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    across += ((iris.x - m.x) * ux + (iris.y - m.y) * uy) / wide / 2;
    down += ((iris.y - m.y) * ux - (iris.x - m.x) * uy) / wide / 2;
    open += Math.hypot(top.x - bottom.x, top.y - bottom.y) / wide / 2;
    middles.push(m);
  }
  if (open < 0.1) return null;
  const [l, r] = middles, apart = Math.hypot(r.x - l.x, r.y - l.y), ux = (r.x - l.x) / apart, uy = (r.y - l.y) / apart;
  const mid = { x: (l.x + r.x) / 2, y: (l.y + r.y) / 2 }, nose = at(NOSE), nx = nose.x - mid.x, ny = nose.y - mid.y;
  // Each number is divided by about how much it changes in real life, so they weigh the same
  return [across / 0.08, down / 0.04, open / 0.08, (nx * ux + ny * uy) / apart / 0.15, (ny * ux - nx * uy) / apart / 0.12, mid.x / 0.12, mid.y / 0.12];
}

export type Model = (look: Look) => Spot;

/** Ridge regression: the straight-line rule that fits the samples best without trusting any number too much. */
export function learn(samples: Sample[], careful = 0.02): Model {
  const size = samples[0].look.length, count = samples.length;
  const mean = Array.from({ length: size }, (_, i) => samples.reduce((s, p) => s + p.look[i], 0) / count);
  const mx = samples.reduce((s, p) => s + p.x, 0) / count, my = samples.reduce((s, p) => s + p.y, 0) / count;
  const rows = Array.from({ length: size }, () => new Array<number>(size + 2).fill(0));
  for (const p of samples) {
    const d = p.look.map((v, i) => v - mean[i]);
    for (let i = 0; i < size; i++) {
      for (let j = 0; j < size; j++) rows[i][j] += d[i] * d[j];
      rows[i][size] += d[i] * (p.x - mx);
      rows[i][size + 1] += d[i] * (p.y - my);
    }
  }
  for (let i = 0; i < size; i++) rows[i][i] += careful * count;
  for (let c = 0; c < size; c++) { // solve it by elimination
    let best = c;
    for (let r = c + 1; r < size; r++) if (Math.abs(rows[r][c]) > Math.abs(rows[best][c])) best = r;
    [rows[c], rows[best]] = [rows[best], rows[c]];
    for (let r = 0; r < size; r++) {
      if (r === c) continue;
      const k = rows[r][c] / rows[c][c];
      for (let j = c; j < size + 2; j++) rows[r][j] -= k * rows[c][j];
    }
  }
  const wx = rows.map((r, i) => r[size] / r[i]), wy = rows.map((r, i) => r[size + 1] / r[i]);
  return (look) => look.reduce((o, v, i) => ({ x: o.x + (v - mean[i]) * wx[i], y: o.y + (v - mean[i]) * wy[i] }), { x: mx, y: my });
}

/** Hides one place at a time and checks how far off the rule is there. The honest way to know if it works. */
export function mistake(samples: Sample[]): Spot {
  const places = [...new Set(samples.map((p) => `${p.x},${p.y}`))];
  let x = 0, y = 0;
  for (const place of places) {
    const here = samples.filter((p) => `${p.x},${p.y}` === place), model = learn(samples.filter((p) => `${p.x},${p.y}` !== place));
    const seen = here.map((p) => model(p.look));
    x += Math.abs(seen.reduce((s, p) => s + p.x, 0) / seen.length - here[0].x) / places.length;
    y += Math.abs(seen.reduce((s, p) => s + p.y, 0) / seen.length - here[0].y) / places.length;
  }
  return { x, y };
}
