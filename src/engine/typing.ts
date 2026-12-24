// Two hands typing on a keyboard, built in 3D and lit by the screen.
// The hands in the photo are flat, so their fingers can't bend. These have a knuckle,
// two joints and a tip each, and are drawn on a fixed grid of dots on every frame.
// Positions are in photo pixels (640 wide): x right, y down, z towards you.
import { ease } from "./pen";

type V = [number, number, number];
interface Finger { knuckle: V; tip: V; r: number }
interface Hand { wrist: V; thick: number; fingers: Finger[]; thumb: number }

export const AREA = { x: 0, y: 502, w: 392, h: 146, cell: 2.15 };
export const WIDE = Math.floor(AREA.w / AREA.cell), HIGH = Math.floor(AREA.h / AREA.cell);

/** The keyboard is a sloping plane. */
const plane = (x: number, z: number) => 541 + z * 0.5 + x * 0.06;
const on = (x: number, z: number): V => [x, plane(x, z) - 5, z];

const HANDS: Hand[] = [
  { wrist: [190, 484, -26], thick: 15, thumb: 4, fingers: [
    { knuckle: [153, 524, 0], tip: on(134, 12), r: 6.4 }, { knuckle: [169, 517, 6], tip: on(157, 27), r: 7.2 },
    { knuckle: [186, 514, 8], tip: on(180, 34), r: 7.6 }, { knuckle: [203, 518, 5], tip: on(203, 26), r: 7.4 },
    { knuckle: [210, 526, -8], tip: on(228, 12), r: 7.6 } ] },
  { wrist: [404, 566, 0], thick: 17, thumb: 4, fingers: [
    { knuckle: [325, 556, 30], tip: on(287, 46), r: 6.4 }, { knuckle: [321, 547, 22], tip: on(270, 34), r: 7.2 },
    { knuckle: [321, 541, 13], tip: on(262, 21), r: 7.5 }, { knuckle: [326, 537, 3], tip: on(265, 8), r: 7.3 },
    { knuckle: [350, 548, -8], tip: on(296, -4), r: 7.6 } ] },
];

export interface Strike { at: number; hand: number; finger: number }

const PITCH = 20, ROW = 17; // size of a key
const keyAt = (x: number, z: number) => { const row = Math.floor((z + 22) / ROW); return { row, col: Math.floor((x - row * 6 + 200) / PITCH) }; };

const depth = new Float32Array(WIDE * HIGH), light = new Float32Array(WIDE * HIGH);
const SUN: V = [-0.52, -0.62, 0.59]; // the monitor is up on the left

function ball(x: number, y: number, z: number, r: number, tint = 1) {
  const cx = (x - AREA.x) / AREA.cell, cy = (y - AREA.y) / AREA.cell, k = r / AREA.cell;
  const x0 = Math.max(0, Math.ceil(cx - k)), x1 = Math.min(WIDE - 1, Math.floor(cx + k)), y0 = Math.max(0, Math.ceil(cy - k)), y1 = Math.min(HIGH - 1, Math.floor(cy + k));
  for (let v = y0; v <= y1; v++) for (let u = x0; u <= x1; u++) {
    const nx = (u - cx) / k, ny = (v - cy) / k, q = 1 - nx * nx - ny * ny;
    if (q <= 0) continue;
    const nz = Math.sqrt(q), i = v * WIDE + u, d = z + nz * r;
    if (d <= depth[i]) continue;
    depth[i] = d;
    light[i] = tint * (0.26 + 0.74 * Math.max(0, nx * SUN[0] + ny * SUN[1] + nz * SUN[2])) * (0.62 + 0.38 * Math.min(1, nz * 1.9));
  }
}

const mix = (a: V, b: V, k: number): V => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const far = (a: V, b: V) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** A finger keeps its length: when the tip comes closer, the joints rise. */
function finger(from: V, tip: V, long: number, r: number) {
  const d = far(from, tip), rise = Math.sqrt(Math.max(4, long * long - d * d)) * 0.5;
  const lift = (p: V, k: number): V => [p[0], p[1] - rise * k, p[2] + rise * k * 0.35];
  const joints = [from, lift(mix(from, tip, 0.42), 1), lift(mix(from, tip, 0.8), 0.72), tip];
  const many = Math.ceil(long / 1.6);
  for (let n = 0; n <= many; n++) { // a smooth curve through the four joints
    const u = (n / many) * 3, s = Math.min(2, Math.floor(u)), k = u - s, a = joints[Math.max(0, s - 1)], b = joints[s], c = joints[s + 1], e = joints[Math.min(3, s + 2)];
    const p = [0, 1, 2].map((i) => 0.5 * (2 * b[i] + (c[i] - a[i]) * k + (2 * a[i] - 5 * b[i] + 4 * c[i] - e[i]) * k * k + (3 * b[i] - a[i] - 3 * c[i] + e[i]) * k * k * k));
    const knob = 1 + 0.07 * Math.max(0, 1 - Math.abs(u - 1) * 3) + 0.05 * Math.max(0, 1 - Math.abs(u - 2) * 3); // joints are a little wider
    ball(p[0], p[1], p[2], r * (1.08 - (n / many) * 0.26) * knob);
  }
  ball(tip[0], tip[1] - 1.5, tip[2] + r * 0.42, r * 0.56, 1.22); // nail
}

/** How far one finger is from resting: up before the key, down on it, then back. */
function press(d: number) {
  if (d < -0.17 || d > 0.24) return 0;
  if (d < -0.05) return -5.2 * ease(d, -0.17, -0.05);
  if (d < 0) return -5.2 + 9.4 * ease(d, -0.05, 0);
  return 4.2 * (1 - ease(d, 0.05, 0.24));
}

/** Draws one moment. `rest` goes to 1 when nobody is typing. */
export function drawTyping(t: number, now: number, strikes: Strike[], rest: number, out: (i: number, bright: number, covered: boolean) => void) {
  depth.fill(-999);
  const hits: { row: number; col: number; k: number }[] = [];
  HANDS.forEach((hand, h) => {
    const move = hand.fingers.map(() => 0);
    let reach = 0, near = 0;
    for (const s of strikes) {
      if (s.hand !== h) continue;
      const d = now - s.at;
      if (d < -0.6 || d > 0.6) continue;
      move[s.finger] += press(d);
      const w = Math.max(0, 1 - Math.abs(d) / 0.6); // the hand leans towards the finger in use
      reach += (s.finger - 1.6) * w;
      near += w;
      if (d > -0.01 && d < 0.35) { const tip = hand.fingers[s.finger].tip; hits.push({ ...keyAt(tip[0], tip[2]), k: 1 - Math.max(0, d) / 0.35 }); }
    }
    const lean = near ? (reach / (near + 0.6)) * (h ? 0.9 : 1.3) : 0, busy = Math.min(1, near);
    const dx = lean + Math.sin(t * 0.8 + h * 2) * 0.7, dy = -1.2 * (1 - busy) + Math.sin(t * 1.15 + h) * 0.5 + Math.min(0, ...move) * 0.1, dz = Math.sin(t * 0.6 + h) * 0.8;
    const shift = (p: V, k: number): V => [p[0] + dx * k, p[1] + dy * k, p[2] + dz * k];

    const wrist = shift(hand.wrist, 0.35);
    hand.fingers.forEach((q, n) => {
      const knuckle = shift(q.knuckle, 0.8), tip = shift(q.tip, 1);
      const follow = 0.16 * ((move[n - 1] ?? 0) + (move[n + 1] ?? 0)) * (n === hand.thumb ? 0 : 1); // neighbours never stay still
      knuckle[1] += (move[n] + follow) * 0.13;
      tip[1] += Math.min(4.4, move[n] + follow - 2.6 + rest * 1.6 + Math.sin(t * 1.7 + n * 1.3 + h) * 0.35);
      // the back of the hand
      const steps = 16;
      for (let i = 0; i <= steps; i++) { const k = i / steps, p = mix(wrist, knuckle, k); ball(p[0], p[1], p[2], hand.thick + (q.r * (n === hand.thumb ? 1.15 : 1.3) - hand.thick) * k ** 0.8, 0.96); }
      finger(knuckle, tip, far(q.knuckle, q.tip) * (n === hand.thumb ? 1.06 : 1.17), q.r);
    });
  });

  for (let v = 0; v < HIGH; v++) for (let u = 0; u < WIDE; u++) {
    const i = v * WIDE + u;
    if (depth[i] > -999) { out(i, Math.min(1, light[i]), true); continue; }
    // no hand here: the keyboard
    const x = AREA.x + u * AREA.cell, y = AREA.y + v * AREA.cell, z = (y - 541 - x * 0.06) / 0.5;
    if (z < -22 || z > 62) { out(i, 0, false); continue; }
    const { row, col } = keyAt(x, z), inX = (((x - row * 6 + 200) % PITCH) + PITCH) % PITCH, inZ = (((z + 22) % ROW) + ROW) % ROW;
    if (inX < 3 || inZ < 5.5) { out(i, 0, false); continue; }
    let b = 0.2 + (inZ < 9 ? 0.16 : 0); // the back edge of a key catches the light
    for (const q of hits) if (q.row === row && q.col === col) b = Math.max(b, 0.35 + 0.65 * q.k);
    out(i, b * Math.min(1, (x + 6) / 40), false);
  }
}
